// Used by .github/workflows/village-android.yml: does the app hand its counting to Google's part, and only when it may? Needs PKG.
// The Google setup in this test build is invented, so nothing arrives in our real numbers; the phone's own log shows what Google's part took.
import { execSync } from 'node:child_process';
const sh = (c) => execSync(`${process.env.ANDROID_HOME}/platform-tools/adb ${c}`, { encoding: 'utf8', maxBuffer: 1e8 }), wait = (s) => new Promise((r) => setTimeout(r, s * 1000)), PKG = process.env.PKG;
const must = (ok, what) => { console.log(ok ? 'ok   ' : 'WRONG', what); if (!ok) process.exitCode = 1; };
for (const c of ['wm size 540x1200', 'wm density 210', 'setprop log.tag.FA VERBOSE', 'setprop log.tag.FA-SVC VERBOSE']) sh('shell ' + c);
sh('install -r /tmp/app-test.apk'); sh('logcat -G 16M'); sh('logcat -c'); sh(`shell am start -W -n ${PKG}/.MainActivity`); await wait(25);
const sock = sh('shell cat /proc/net/unix').match(/webview_devtools_remote_\d+/)[0]; sh(`forward tcp:9334 localabstract:${sock}`);
const page = (await (await fetch('http://127.0.0.1:9334/json')).json()).find((p) => p.type === 'page'), ws = new WebSocket(page.webSocketDebuggerUrl), open = new Map(); let n = 0;
ws.onmessage = (m) => { const d = JSON.parse(m.data); open.get(d.id)?.(d); }; await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
const cdp = (method, params = {}) => new Promise((r) => { const id = ++n; open.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (c) => { const d = await cdp('Runtime.evaluate', { expression: c, awaitPromise: true, returnByValue: true }); if (d.result?.exceptionDetails) throw Error(JSON.stringify(d.result.exceptionDetails).slice(0, 300)); return d.result?.result?.value; };
const until = async (c, s) => { for (let i = 0; i < s; i++) { if (await js(c).catch(() => false)) return true; await wait(1); } return false; };
const log = () => sh('logcat -d -s FA:V FA-SVC:V'), took = (name) => log().split('\n').filter((l) => /Logging event/i.test(l) && l.includes(name));
const ready = `!!document.getElementById('load')?.classList.contains('gone')`, look = `dispatchEvent(new CustomEvent('boardview', { detail: { place: 'left', brand: 'test-brand' } }))`, hit = `dispatchEvent(new CustomEvent('ball', { detail: { runs: 6, sixes: 1 } }))`;
await cdp('Page.enable'); let was;
const fresh = async (country) => { if (was) await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: was }); was = (await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `window.GA_COUNTRY='${country}'` })).result.identifier; await js('localStorage.clear()'); sh('logcat -c'); await cdp('Page.reload'); await wait(5); must(await until(ready, 90), 'the game is ready, ' + country); await wait(6); };

await fresh('LK'); await js(look); await js(hit); for (let i = 0; i < 20 && !took('six_hit').length; i++) await wait(1); await wait(1); must(took('board_seen').some((l) => /-L/.test(l) && /test-brand/.test(l)), 'Sri Lanka: a board view is counted without asking'); must(took('six_hit').length, 'a six is counted'); must(took('runs_hit').some((l) => /runs=6/.test(l)), 'with its runs as a number');
console.log(took('board_seen')[0]); must(!await js(`!!document.getElementById('gaAsk')`), 'nobody was asked'); must(await until(`!!document.getElementById('gaSet')`, 10), 'the switch is under About');
await js(`document.getElementById('gaSet').click()`); await wait(2); sh('logcat -c'); await js(look); await wait(12); must(!took('board_seen').length, 'switched off: nothing more');
await fresh('DE'); await js(look); await wait(12); must(!took('board_seen').length, 'Germany: nothing before a yes'); must(await until(`document.getElementById('gaAsk')?.hidden === false`, 15), 'Germany: the question is there'); execSync(`mkdir -p shots; ${process.env.ANDROID_HOME}/platform-tools/adb exec-out screencap -p > shots/google-question.png`);
await js(`document.querySelector('#gaAsk [data-a=yes]')?.click()`); await wait(2); await js(look); for (let i = 0; i < 20 && !took('board_seen').length; i++) await wait(1); must(took('board_seen').length, 'Germany: counted after the yes');
if (process.exitCode) console.log(log().split('\n').slice(-60).join('\n')); console.log('crashes:', sh('logcat -d -b crash').trim().slice(0, 2000) || 'none'); must(sh(`shell pidof ${PKG} || true`).trim(), 'the app is still running'); ws.close();
