// Village Life for Windows: one window around the same game files as the website and the phone apps.
const { app, BrowserWindow, ipcMain, Menu, net, protocol, session, shell } = require('electron');
const { join, normalize, sep } = require('node:path'), { pathToFileURL } = require('node:url'), { writeFileSync } = require('node:fs'), { execFile } = require('node:child_process');

const WWW = join(__dirname, 'www'), HOME = 'https://localhost/', CHECK = process.argv.find((a) => a.startsWith('--village-check='))?.slice(16);       // check.mjs starts the game with this and finds the report there
if (CHECK) { app.setPath('userData', CHECK + '-data'); app.commandLine.appendSwitch('enable-unsafe-swiftshader'); }
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

const google = [];

// the pages live inside the app under https://localhost, the address the Android app uses too, so our server knows it and saved games keep one fixed home
function serve(req) {
  const u = new URL(req.url);
  if (CHECK && /\/g\/collect$/.test(u.pathname)) { req.text().then((t) => google.push(u.search + '\n' + t)); return new Response(null, { status: 204, headers: { 'access-control-allow-origin': '*' } }); }          // the check loads Google's real tag but keeps what it wants to send, so our numbers stay true
  if (u.host !== 'localhost') {          // our server: say where the page lives, because this road leaves that out and the server then refuses to open a match
    const headers = new Headers(req.headers); headers.set('Origin', 'https://localhost');
    return net.fetch(req.url, { method: req.method, headers, body: req.body, duplex: 'half', bypassCustomProtocolHandlers: true });
  }
  const f = normalize(join(WWW, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname)));
  return f.startsWith(WWW + sep) ? net.fetch(pathToFileURL(f).href) : new Response('Not found', { status: 404 });
}
// the Microsoft Store: a small program of ours beside the game asks it for the price and opens its purchase window (store/Program.cs)
const NONE = { price: '', owned: false, status: 'none' };
const store = (what, id) => new Promise((ok) => { if (process.platform !== 'win32' || !['look', 'buy', 'new'].includes(what) || !/^villagelife_\w{1,30}$/.test(id)) return ok(NONE);
  execFile(join(process.resourcesPath, 'VillageStore.exe'), [what, id], { timeout: what === 'buy' ? 0 : 30e3 }, (e, out) => { try { ok(JSON.parse(out)); } catch { ok({ ...NONE, status: String(e?.code ?? 'no answer') }); } }); });
ipcMain.handle('store', (e, what, id) => (e.senderFrame?.url.startsWith(HOME) ? store(what, id) : NONE));

const outside = (url) => { if (/^(https|mailto|ms-windows-store):/.test(url)) shell.openExternal(url); };

let win;
function open() {
  win = new BrowserWindow({ width: 1280, height: 760, minWidth: 720, minHeight: 440, show: false, backgroundColor: '#1c4a3c', title: 'Village Life', icon: join(__dirname, 'icon.png'), webPreferences: { preload: join(__dirname, 'preload.js'), spellcheck: false, backgroundThrottling: !CHECK } });
  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => { outside(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e) => { if (!e.url.startsWith(HOME)) { e.preventDefault(); outside(e.url); } });
  win.webContents.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && (k.key === 'F11' || k.key === 'Enter' && k.alt)) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  win.loadURL(HOME); if (CHECK) check();
}

// runs in the page: opens a match as this Windows player, lets a friend join from a second line, and sends a chat message each way
async function match() {
  const { makeRoom, join } = await import('./net.js'), code = await makeRoom(1, 'village', 'village'), got = { here: [], friend: [] };
  const line = join(code, 'Windows', (m) => got.here.push(m)), until = async (f) => { for (let i = 0; i < 40 && !f(); i++) await new Promise((ok) => setTimeout(ok, 250)); return !!f(); };
  await until(() => got.here.some((m) => m.t === 'you')); const w = new WebSocket('wss://villagelife.grittech.io/room/' + code);
  w.onmessage = (e) => { if (e.data !== 'pong') got.friend.push(JSON.parse(e.data)); }; w.onopen = () => w.send(JSON.stringify({ t: 'hi', id: 'check-friend', name: 'Phone', v: 2, grounds: 1 }));
  const started = await until(() => got.here.some((m) => m.t === 'go') && got.friend.some((m) => m.t === 'go')); line.send({ t: 'txt', x: 'hello from Windows' }); w.send(JSON.stringify({ t: 'txt', x: 'hello from the phone' }));
  const chat = await until(() => got.here.some((m) => m.t === 'txt' && /phone/.test(m.x)) && got.friend.some((m) => m.t === 'txt' && /Windows/.test(m.x))); line.leave(); w.close(1000); return { started, chat };
}

async function check() {
  const errors = [], out = {}, wait = (s) => new Promise((ok) => setTimeout(ok, s * 1000)), js = (c) => win.webContents.executeJavaScript(c), ready = "!!document.getElementById('load')?.classList.contains('gone')";
  win.webContents.on('console-message', (e) => { if (e.level === 'error') errors.push(e.message); }); win.webContents.on('render-process-gone', (_, d) => errors.push('gone: ' + d.reason));
  try {
    for (const [name, page, ground] of [['village', ''], ['cricket', 'cricket.html'], ['stadium', 'cricket.html', 'capetown'], ['indoor', 'cricket.html', 'indoor'], ['test', 'cricket.html', 'test']]) {
      if (ground) await js(`window.name = 'ground:${ground}'`); if (page) await win.loadURL(HOME + page); let n = 0; while (!await js(ready) && n++ < 90) await wait(1);
      await wait(3); await js("document.querySelectorAll('.panel.show:not(#menu) .txt').forEach((b) => /Not now/.test(b.textContent) && b.click())"); await wait(1); const shot = (await win.webContents.capturePage()); writeFileSync(`${CHECK}-${name}.png`, shot.toPNG());
      const small = shot.resize({ width: 64, height: 40 }).toBitmap(), seen = new Set(); for (let i = 0; i < small.length; i += 4) seen.add(small[i] >> 4 << 8 | small[i + 1] >> 4 << 4 | small[i + 2] >> 4);
      out[name] = { ready: await js(ready), seconds: n, colours: seen.size, ground: await js('document.body.dataset.ground || null') };
    }
    await js("localStorage.setItem('lostball.google', 'yes')"); await win.loadURL(HOME + '?room=ZZZZ2'); for (let i = 0; i < 40 && !await js(ready); i++) await wait(1);        // Google's counting, said yes to
    await js("dispatchEvent(new CustomEvent('boardview', { detail: { place: 'left', brand: 'test-brand' } }))"); await wait(12);
    out.match = await js('(' + match + ')()');
    out.store = await js("window.villageStore('look', 'villagelife_all_kit')");
    out.newer = await js("window.villageStore('new', 'villagelife_app')");
    out.server = await js("fetch('https://villagelife.grittech.io/room/ABCD').then((r) => r.status, (e) => String(e))");
  } catch (e) { errors.push(String(e)); }
  out.google = google.filter((g) => /test-brand|ZZZZ2/.test(g));
  writeFileSync(CHECK + '.json', JSON.stringify({ platform: process.platform, ...out, errors })); app.exit(0);
}

protocol.registerSchemesAsPrivileged([{ scheme: 'https', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);
if (!app.requestSingleInstanceLock()) app.quit(); else {
  app.on('second-instance', () => { if (win?.isMinimized()) win.restore(); win?.focus(); });
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null); protocol.handle('https', serve);
    session.defaultSession.setPermissionRequestHandler((_, what, ok) => ok(what === 'clipboard-sanitized-write'));
    open();
  });
}
