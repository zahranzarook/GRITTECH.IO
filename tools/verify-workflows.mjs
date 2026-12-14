// Verifies the AI Workflows packs in a real n8n install, in three steps:
//   1. Parameter check: every node is checked against n8n's own node definitions (same checks as the
//      warning triangles in the editor), plus unknown parameters and invalid option values.
//   2. Import: every shipped file (OpenAI and Ollama versions) is imported with `n8n import:workflow`.
//   3. Execute: a test copy of each workflow runs with `n8n execute`, from its Manual Trigger on the sample
//      data. Nodes that need an account (Google, Twilio, Slack, AI models...) are swapped for Code nodes
//      that return realistic mock output, so every expression and Code node in between runs for real.
// Usage:
//   mkdir /tmp/n8n && cd /tmp/n8n && npm init -y && npm i n8n   (if a CDN tarball is blocked: add "overrides": {"xlsx": "0.18.5"})
//   N8N_DIR=/tmp/n8n node tools/verify-workflows.mjs [pack-id ...]
// Writes docs/ai-workflows-verification.md (only when every pack is verified).
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildAll } from './build-workflows.mjs';

const N8N_DIR = resolve(process.env.N8N_DIR || '');
if (!process.env.N8N_DIR) { console.error('Set N8N_DIR to a folder where n8n is installed (see the top of this file).'); process.exit(1); }
const req = createRequire(`${N8N_DIR}/package.json`);
const { NodeHelpers } = req('n8n-workflow');
const only = process.argv.slice(2);
// VERIFY_WORK: a separate folder (and n8n database) per run, so several runs can go at once.
const WORK = resolve(process.env.VERIFY_WORK || `${N8N_DIR}/verify`);
const env = () => ({ ...process.env, N8N_USER_FOLDER: `${WORK}/home`, N8N_ENFORCE_SETTINGS_FILE_PERMISSIONS: 'false', N8N_DIAGNOSTICS_ENABLED: 'false' });
// stdout + stderr together: n8n prints some results on either.
const n8n = (...args) => { const r = spawnSync(`${N8N_DIR}/node_modules/.bin/n8n`, args, { env: env(), encoding: 'utf8', maxBuffer: 64 << 20 }); return `${r.stdout}\n${r.stderr}`; };

// ---- 1. parameter check -------------------------------------------------------------------------
const types = {};
for (const pkg of ['n8n-nodes-base', '@n8n/n8n-nodes-langchain']) {
  const dir = req.resolve(`${pkg}/package.json`).replace(/package\.json$/, '');
  for (const f of req(`${pkg}/package.json`).n8n.nodes) {
    const name = f.split('/').pop().replace('.node.js', '');
    types[`${pkg}.${name[0].toLowerCase()}${name.slice(1)}`] = `${dir}${f}`;
  }
}
const descCache = {};
function description(type, version) {
  const key = `${type}@${version}`;
  if (descCache[key]) return descCache[key];
  // Class file names don't always match the type name, so fall back to scanning the package.
  let file = types[type];
  const load = f => { const m = req(f); const C = Object.values(m).find(v => typeof v === 'function'); return new C(); };
  let inst = file && load(file);
  const name = i => (i.description || i.baseDescription).name;
  if (!inst || `${type.split('.').slice(0, -1).join('.')}.${name(inst)}` !== type) {
    const pkgPrefix = type.split('.').slice(0, -1).join('.');
    for (const [k, f] of Object.entries(types)) if (k.startsWith(pkgPrefix + '.')) { try { const i = load(f); if (`${pkgPrefix}.${name(i)}` === type) { inst = i; break; } } catch { /* skip */ } }
  }
  if (!inst) throw new Error(`unknown node type ${type}`);
  const d = inst.nodeVersions ? inst.nodeVersions[version]?.description : inst.description;
  if (!d) throw new Error(`${type} has no version ${version}`);
  return (descCache[key] = d);
}
function paramIssues(node) {
  if (node.type.endsWith('stickyNote')) return [];
  const d = description(node.type, node.typeVersion);
  const out = [];
  const resolved = NodeHelpers.getNodeParameters(d.properties, node.parameters, true, false, node, d);
  const issues = NodeHelpers.getNodeParametersIssues(d.properties, { ...node, parameters: resolved }, d);
  for (const [p, list] of Object.entries(issues?.parameters || {})) out.push(`${p}: ${list.join('; ')}`);
  // Parameters n8n would ignore (wrong name, or not shown for this operation).
  const shown = NodeHelpers.getNodeParameters(d.properties, node.parameters, false, false, node, d) || {};
  for (const k of Object.keys(node.parameters)) if (!(k in shown) && !(k in resolved)) out.push(`${k}: not a parameter here (ignored by n8n)`);
  // Option values that aren't in the list.
  for (const p of d.properties) {
    const v = resolved[p.name];
    if (p.type === 'options' && typeof v === 'string' && !v.startsWith('=') && p.options && !p.options.some(o => o.value === v) && NodeHelpers.displayParameter(resolved, p, node, d)) out.push(`${p.name}: "${v}" is not an allowed value`);
  }
  return out;
}

// ---- 3. test copy with mocks --------------------------------------------------------------------
const TRIGGER_KINDS = new Set(['webhook', 'schedule', 'gmailTrigger', 'trigger']);
function testCopy(flow, id) {
  const json = flow.toJSON();
  const kinds = Object.fromEntries(flow.nodes.map(n => [n.name, n.kind]));
  const mocks = flow.mocks();
  const drop = new Set([...flow.subs(), ...json.nodes.filter(n => TRIGGER_KINDS.has(kinds[n.name]) || n.type.endsWith('stickyNote')).map(n => n.name)]);
  const nodes = json.nodes.filter(n => !drop.has(n.name)).map(n => {
    const kind = kinds[n.name];
    let code = null;
    if (kind === 'respond') code = 'return $input.all();';
    else if (mocks[n.name]) {
      const m = mocks[n.name];
      if (m.rows) code = `return ${JSON.stringify(m.rows)}.map(json => ({ json }));`;
      else if (m.text !== undefined) code = `return $input.all().map((it, i) => ({ json: { text: ${JSON.stringify(m.text)} }, pairedItem: i }));`;
      else if (m.output) code = `return $input.all().map((it, i) => ({ json: ${JSON.stringify(m.output)}, pairedItem: i }));`;
      else {
        // Message / write nodes: a Set node that evaluates every expression the real node would
        // (recipients, subjects, message text...), so broken templates fail the run or get flagged.
        const exprs = [];
        const walk = (v, path) => { if (typeof v === 'string' && v.startsWith('=')) exprs.push([path, v]); else if (v && typeof v === 'object' && !v.__rl) for (const [k, x] of Object.entries(v)) walk(x, path ? `${path}.${k}` : k); else if (v?.__rl) walk(v.value, path); };
        walk(n.parameters, '');
        return { ...n, type: 'n8n-nodes-base.set', typeVersion: 3.4, parameters: { mode: 'manual', includeOtherFields: true, options: {},
          assignments: { assignments: exprs.map(([path, v], i) => ({ id: `e${i}`, name: `__eval_${path.replace(/\./g, '_')}`, value: v, type: 'string' })) } } };
      }
    }
    if (code === null) return n;
    return { ...n, type: 'n8n-nodes-base.code', typeVersion: 2, parameters: { jsCode: `// MOCK of ${n.type}\n${code}` } };
  });
  const connections = {};
  for (const [from, c] of Object.entries(json.connections)) {
    if (drop.has(from)) continue;
    const main = (c.main || []).map(list => list.filter(l => !drop.has(l.node)));
    connections[from] = { main };
  }
  return { ...json, id, name: `TEST ${json.name}`, nodes, connections, active: false };
}

// ---- run ----------------------------------------------------------------------------------------
const built = await buildAll();
rmSync(WORK, { recursive: true, force: true });
mkdirSync(`${WORK}/ship`, { recursive: true }); mkdirSync(`${WORK}/test`, { recursive: true });
const rows = [];
let failed = 0, n = 0;
for (const [packId, { meta, flows }] of Object.entries(built)) {
  if (only.length && !only.includes(packId)) continue;
  for (const { wf, files } of flows) {
    n++;
    const row = { pack: meta.name, slug: wf.slug, name: wf.name, params: [], imported: [], executed: '', ran: '', notes: '' };
    for (const [provider, { json }] of Object.entries(files)) {
      for (const node of json.nodes) for (const issue of paramIssues(node)) row.params.push(`${provider} · ${node.name} · ${issue}`);
      writeFileSync(`${WORK}/ship/${packId}--${wf.slug}--${provider}.json`, JSON.stringify(json));
    }
    const id = `t${String(n).padStart(15, '0')}`;
    const test = testCopy(files.openai.flow, id);
    writeFileSync(`${WORK}/test/${id}.json`, JSON.stringify(test));
    row.id = id; row.total = test.nodes.length; row.mocked = Object.keys(files.openai.flow.mocks()).length;
    rows.push(row);
  }
}
// Import everything (shipped files, then test copies).
const imp = dir => { const out = n8n('import:workflow', '--separate', `--input=${dir}`); const m = out.match(/imported (\d+)/i); return m ? Number(m[1]) : 0; };
const shippedCount = imp(`${WORK}/ship`);
console.log(`imported ${shippedCount} shipped workflow files`);
imp(`${WORK}/test`);
const listed = n8n('list:workflow');
for (const r of rows) {
  r.imported = listed.includes(`${r.name}`) ? ['openai', 'ollama'] : [];
  const out = n8n('execute', `--id=${r.id}`);
  const start = out.search(/^\{$/m);
  let res = null; try { res = JSON.parse(out.slice(start)); } catch { /* not JSON */ }
  const run = res?.data?.resultData;
  const ranNodes = Object.keys(run?.runData || {});
  const err = run?.error?.message || (!res ? out.split('\n').filter(Boolean).slice(-3).join(' ') : '');
  r.executed = res?.status === 'success' && !err ? 'yes' : 'FAILED';
  r.ran = `${ranNodes.length}/${r.total}`;
  r.notes = err ? `${run?.error?.node?.name ? run.error.node.name + ': ' : ''}${err}`.slice(0, 300) : '';
  // Items out of the last node that ran, as a sanity signal.
  const last = run?.lastNodeExecuted; const items = last ? run.runData[last]?.[0]?.data?.main?.flat().filter(Boolean).length ?? 0 : 0;
  r.last = `${last || '-'} (${items} item${items === 1 ? '' : 's'})`;
  // Evaluated templates of mocked message/write nodes: flag empty-looking or broken values.
  for (const [node, runs] of Object.entries(run?.runData || {})) for (const it of runs[0]?.data?.main?.flat().filter(Boolean) || []) for (const [k, v] of Object.entries(it.json || {})) {
    if (!k.startsWith('__eval_')) continue;
    if (/undefined|\[object Object\]|NaN|\bnull\b/.test(String(v))) r.params.push(`run · ${node} · ${k.slice(7)} evaluated to "${String(v).slice(0, 80)}"`);
  }
  if (r.executed !== 'yes' || r.params.length) failed++;
  console.log(`${r.executed === 'yes' && !r.params.length ? 'ok  ' : 'FAIL'} ${r.pack} / ${r.name}: ran ${r.ran}, last ${r.last}${r.notes ? ' · ' + r.notes : ''}`);
  for (const p of r.params) console.log(`     param: ${p}`);
}
// Every shipped file imported?
const expected = rows.length * 2;
if (shippedCount !== expected) { console.log(`FAIL imported ${shippedCount} of ${expected} shipped files`); failed++; }

if (!only.length) {
  const version = n8n('--version').trim();
  writeFileSync('docs/ai-workflows-verification.md', `# AI Workflows: verification report

Generated by \`tools/verify-workflows.mjs\` on ${new Date().toISOString().slice(0, 10)} with n8n ${version}.

- **Parameter check:** every node in both versions of every workflow, against n8n's own node definitions.
- **Imported:** ${shippedCount} of ${expected} shipped files (\`workflow.json\` + \`workflow-local-ollama.json\` for ${rows.length} workflows) with \`n8n import:workflow\`.
- **Executed:** a test copy of each workflow with \`n8n execute\`, from the Manual Trigger and the sample data. Nodes that need an account or the internet (Google Sheets, Gmail, Calendar, Twilio, Slack, Telegram, HTTP, RSS, AI models) were replaced by Code nodes returning realistic mock output, so every Code node, IF and expression between them ran for real. Real-account runs still need the buyer's own credentials.

| Pack | Workflow | Params | Imported | Executed | Nodes run | Mocked | Last node (items) | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
${rows.map(r => `| ${r.pack} | ${r.name} | ${r.params.length ? `${r.params.length} issue(s)` : 'ok'} | ${r.imported.length ? 'both' : 'NO'} | ${r.executed} | ${r.ran} | ${r.mocked} | ${r.last} | ${r.notes.replace(/\|/g, '/')} |`).join('\n')}

Nodes run below the total are branches not taken with the sample data (for example "send automatically" while autoSend is off).
`);
  console.log('wrote docs/ai-workflows-verification.md');
}
console.log(failed ? `\n${failed} problem(s)` : `\nall ${rows.length} workflows passed`);
process.exit(failed ? 1 : 0);
