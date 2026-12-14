// Builds the AI Workflows packs (GRIT Market) from workflows/packs/*.mjs.
//   node tools/build-workflows.mjs [pack-id ...]
//   -> downloads/packages/<product-id>/          (the unzipped pack)
//   -> downloads/packages/<product-id>-v1.0.zip  (uploaded by tools/publish-files.mjs)
// Each workflow ships as two n8n files: workflow.json (OpenAI) and workflow-local-ollama.json (local model).
// The build stops if a workflow is broken (bad links, duplicate names) or if anything looks like a secret.
// Verify in a real n8n with tools/verify-workflows.mjs.
import { mkdirSync, rmSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { Flow, AI_MODELS } from '../workflows/lib/n8n.mjs';
import { WORKFLOW_PACKS, WORKFLOW_BUNDLE, packProductId, NOT_ADVICE } from '../src/ai-workflows.js';

const OUT = 'downloads/packages';
const VERSION = '1.0';
const only = process.argv.slice(2);

export async function loadPacks() {
  const files = readdirSync('workflows/packs').filter(f => f.endsWith('.mjs'));
  const mods = await Promise.all(files.map(f => import(`../workflows/packs/${f}`)));
  return Object.fromEntries(mods.map(m => [m.default.id, m.default]));
}

/** Build one workflow for a provider; adds the "Start here" sticky note. */
export function buildFlow(pack, wf, provider) {
  const f = new Flow(`${pack.name} · ${wf.name}`, { provider });
  wf.build(f);
  const local = provider === 'ollama';
  f.note(`## Start here: ${wf.name}
${wf.summary}

**1.** Open **Settings** and fill in your details (sheet ID, emails, numbers).
**2.** Connect your accounts in the nodes marked with a warning: ${wf.accounts.join(', ')}.
**3.** Click **Test workflow** to run it on the sample data.
**4.** Turn the workflow **Active**.

Full guide: README.md in this folder.`, { width: 420, height: 380, color: 5 });
  if (wf.nodesUseAi !== false && f.nodes.some(n => n.kind === 'chain')) f.note(local
    ? `## Local AI (Ollama)\nRuns on your own machine: no data leaves your network.\nModel: **${AI_MODELS.ollama}** (\`ollama pull ${AI_MODELS.ollama}\`). Any chat model works; larger models follow the JSON format more reliably.\nConnect the Ollama credential (default URL http://localhost:11434).`
    : `## AI model\nUses OpenAI **${AI_MODELS.openai}**. To use Claude or Gemini instead, delete the model under each AI step and attach an **Anthropic Chat Model** or **Google Gemini Chat Model** node. Nothing else changes.\nWant it fully local? Import **workflow-local-ollama.json** instead.`, { width: 380, height: 300, color: 4 });
  return f;
}

// ---- checks --------------------------------------------------------------------------------------
const SECRET = /(sk-[A-Za-z0-9_-]{16,}|sk-ant-[A-Za-z0-9_-]{10,}|AIza[0-9A-Za-z_-]{30,}|AKIA[0-9A-Z]{16}|xox[abpr]-[0-9A-Za-z-]{10,}|ghp_[0-9A-Za-z]{30,}|AC[0-9a-f]{32}|\d{8,10}:AA[0-9A-Za-z_-]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY)/;
export function check(json, where) {
  const errs = [];
  const names = new Set();
  for (const n of json.nodes) { if (names.has(n.name)) errs.push(`duplicate node "${n.name}"`); names.add(n.name); if (n.credentials) errs.push(`"${n.name}" carries credentials`); }
  for (const [from, c] of Object.entries(json.connections)) {
    if (!names.has(from)) errs.push(`connection from unknown "${from}"`);
    for (const l of Object.values(c).flat(2)) if (!names.has(l.node)) errs.push(`connection to unknown "${l.node}"`);
  }
  const linked = new Set([...Object.keys(json.connections), ...Object.values(json.connections).flatMap(c => Object.values(c).flat(2).map(l => l.node))]);
  for (const n of json.nodes) if (!n.type.endsWith('stickyNote') && !linked.has(n.name)) errs.push(`"${n.name}" is not connected`);
  const text = JSON.stringify(json);
  const s = text.match(SECRET); if (s) errs.push(`looks like a secret: ${s[0].slice(0, 8)}…`);
  for (const e of text.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) || []) if (!/@example\.(com|org)$/.test(e)) errs.push(`real-looking email address: ${e}`);
  if (errs.length) throw new Error(`${where}:\n  - ${errs.join('\n  - ')}`);
}

// ---- diagram (SVG drawn from the workflow itself) -----------------------------------------------
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function diagram(json, title) {
  const nodes = json.nodes.filter(n => !n.type.endsWith('stickyNote'));
  const W = 200, H = 64;
  const xs = nodes.map(n => n.position[0]), ys = nodes.map(n => n.position[1]);
  const minX = Math.min(...xs), minY = Math.min(...ys);
  const P = { x: 40, y: 90 };
  const at = n => [n.position[0] - minX + P.x, n.position[1] - minY + P.y];
  const kind = n => /Trigger|webhook|manualTrigger/i.test(n.type) ? 'trigger' : /langchain/.test(n.type) ? 'ai' : /\.(code|set|if)$/.test(n.type) ? 'logic' : 'app';
  const fill = { trigger: '#83a94b', ai: '#e8742e', logic: '#2a302b', app: '#3e9a8c' };
  const by = Object.fromEntries(nodes.map(n => [n.name, n]));
  const width = Math.max(...xs) - minX + W + P.x * 2, height = Math.max(...ys) - minY + H + P.y + 40;
  let edges = '';
  for (const [from, c] of Object.entries(json.connections)) for (const [type, outs] of Object.entries(c)) outs.forEach((list, oi) => list.forEach(l => {
    const a = by[from], b = by[l.node]; if (!a || !b) return;
    const [ax, ay] = at(a), [bx, by2] = at(b);
    if (type !== 'main') { edges += `<path d="M${ax + W / 2},${ay + H} L${bx + W / 2},${by2 + H}" stroke="#e8742e" stroke-dasharray="5 5" stroke-width="2" fill="none"/>`; return; }
    const sx = ax + W, sy = ay + H / 2 + (outs.length > 1 ? (oi === 0 ? -12 : 12) : 0), tx = bx, ty = by2 + H / 2;
    const mx = (sx + tx) / 2;
    edges += `<path d="M${sx},${sy} C${mx},${sy} ${mx},${ty} ${tx},${ty}" stroke="#788078" stroke-width="2" fill="none" marker-end="url(#a)"/>`;
    if (outs.length > 1) edges += `<text x="${sx + 6}" y="${sy - 4}" font-size="11" fill="#788078" font-family="monospace">${oi === 0 ? 'yes' : 'no'}</text>`;
  }));
  const boxes = nodes.map(n => {
    const [x, y] = at(n), k = kind(n);
    const label = n.name.length > 26 ? n.name.slice(0, 25) + '…' : n.name;
    return `<g><rect x="${x}" y="${y}" width="${W}" height="${H}" rx="8" fill="${k === 'logic' ? '#1b201c' : '#171c18'}" stroke="${fill[k]}" stroke-width="2"/>
<rect x="${x}" y="${y}" width="8" height="${H}" rx="3" fill="${fill[k]}"/>
<text x="${x + 20}" y="${y + 27}" font-size="14" font-weight="700" fill="#e9ece7" font-family="Helvetica, Arial, sans-serif">${esc(label)}</text>
<text x="${x + 20}" y="${y + 47}" font-size="11" fill="#9aa39b" font-family="monospace">${esc(n.type.split('.').pop())}</text></g>`;
  }).join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
<defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#788078"/></marker></defs>
<rect width="100%" height="100%" fill="#101211"/>
<text x="${P.x}" y="44" font-size="20" font-weight="700" fill="#e9ece7" font-family="Helvetica, Arial, sans-serif">${esc(title)}</text>
<text x="${P.x}" y="66" font-size="12" fill="#83a94b" font-family="monospace">GRIT AI WORKFLOWS · trigger · logic · app · AI</text>
${edges}
${boxes}
</svg>`;
}

// ---- docs ----------------------------------------------------------------------------------------
const csv = rows => rows.map(r => r.map(v => /[",\n]/.test(String(v ?? '')) ? `"${String(v).replace(/"/g, '""')}"` : (v ?? '')).join(',')).join('\n') + '\n';

function workflowReadme(pack, meta, wf) {
  return `# ${wf.name}

${wf.summary}

**Pack:** ${meta.name} · GRIT AI Workflows v${VERSION}
**Runs:** ${wf.trigger}
**Accounts to connect:** ${wf.accounts.join(', ')}
${meta.advice ? `\n> ${NOT_ADVICE}\n` : ''}
## Files
- \`workflow.json\`: the workflow with an OpenAI model (swap in Claude or Gemini in one click, see below).
- \`workflow-local-ollama.json\`: the same workflow with a local model through Ollama.${wf.noAi ? ' (This workflow has no AI step, so both files are the same.)' : ''}
- \`sample-input.json\`: the test data used by **Test workflow**.
- \`diagram.svg\`: the flow at a glance.

## Set up (about 10 minutes)
1. In n8n, open **Workflows → Import from File** and pick \`workflow.json\` (or the local version).
2. Open the **Settings** node (the first node after the triggers) and fill in your details. Every ID, address and option lives there.
${pack.sheets ? `3. Make a Google Sheet with the tabs from \`../sheet-template/\` (import each CSV into a tab with the same name), then paste its ID into **sheetId**. The ID is the long part of the sheet URL between \`/d/\` and \`/edit\`.\n` : ''}${wf.setup.map((s, i) => `${i + (pack.sheets ? 4 : 3)}. ${s}`).join('\n')}
${wf.setup.length + (pack.sheets ? 4 : 3)}. Open each node with a warning triangle and choose or create its credential (${wf.accounts.join(', ')}). n8n walks you through each sign-in. No keys are stored in these files.

## Test run
${wf.test}

Check the result in each node’s output panel. When it looks right, switch the workflow to **Active**.

## AI model
${wf.noAi ? 'No AI step in this workflow.' : `The OpenAI version uses **${AI_MODELS.openai}** (needs an OpenAI API key in n8n). To use **Anthropic Claude** or **Google Gemini**, delete the model node under each AI step and attach an **Anthropic Chat Model** or **Google Gemini Chat Model** node instead. The prompts work unchanged.

The local version uses **Ollama** with \`${AI_MODELS.ollama}\`: install Ollama, run \`ollama pull ${AI_MODELS.ollama}\` and connect the Ollama credential (http://localhost:11434). Nothing leaves your machine.`}

## Good to know
- Credentials are never in the file. You connect your own accounts in n8n.
- Edit any prompt in the AI step to match your voice. Keep the “Reply ONLY with a JSON object” line and the key names.
- Stuck? Our AI & automation team can set it up for you: https://grittech.io/services/ai-automation/

Made by GRIT Technologies · https://grittech.io/market/ai-workflows/
`;
}

function packReadme(pack, meta, product) {
  return `# ${meta.name}: GRIT AI Workflows

${meta.hook}

${meta.advice ? `> ${NOT_ADVICE}\n\n` : ''}## What’s inside
| # | Workflow | What it does |
| --- | --- | --- |
${pack.workflows.map((w, i) => `| ${i + 1} | [${w.name}](./${w.slug}/README.md) | ${w.summary} |`).join('\n')}

Every workflow comes as two n8n files: \`workflow.json\` (OpenAI, swappable for Claude or Gemini) and \`workflow-local-ollama.json\` (a local model through Ollama), plus a setup guide, sample data and a diagram.

## You need
- **n8n** (n8n Cloud, or self-hosted ${'v1.60'} or newer).
- The accounts listed in each workflow’s README. Credentials are never included: you connect your own in n8n.
${pack.sheets ? `- One **Google Sheet** shared by the workflows. Create a tab for each file in \`sheet-template/\` (File → Import → Upload, “Insert new sheet”), named exactly like the file. \`sheet-template/examples/\` has the same tabs with example rows, to see how they look; don't import those into your live sheet.\n` : ''}
## Quick start
1. n8n → **Workflows → Import from File** → pick a \`workflow.json\`.
2. Fill in the **Settings** node.
3. Connect the accounts flagged in the workflow.
4. Click **Test workflow** (it runs on sample data), then switch it **Active**.

Start with **${pack.workflows[0].name}**: it is the quickest win.

## Licence
See LICENCE.txt. Use the workflows in your own business and for your clients. Please don’t resell or share the files themselves.

${product.title} v${VERSION} · GRIT Technologies · https://grittech.io
`;
}

const LICENCE = p => `GRIT Market licence · ${p.title} v${VERSION}

You may use these workflows in unlimited personal and commercial projects, for yourself or for clients,
and change them however you like. You may not resell or share the files themselves (as they are, or as a
template pack), or claim them as your own product.

The workflows are provided as they are. Test them with your own data before relying on them, and check
any AI-written message before it goes to a customer until you are happy with the results.
Full terms: https://grittech.io/licence/
Questions and updates: hello@grittech.io · My Purchases at https://grittech.io/account/
`;

// ---- build ---------------------------------------------------------------------------------------
export async function buildAll() {
  const packs = await loadPacks();
  const metaIds = WORKFLOW_PACKS.map(m => m.id);
  for (const id of Object.keys(packs)) if (!metaIds.includes(id)) throw new Error(`workflows/packs/${id}.mjs has no entry in src/ai-workflows.js`);
  const built = {};
  for (const meta of WORKFLOW_PACKS) {
    const pack = packs[meta.id];
    if (!pack) { console.warn(`skip ${meta.id}: no workflows yet`); continue; }
    pack.name = meta.name;
    const names = pack.workflows.map(w => w.name);
    if (JSON.stringify(names) !== JSON.stringify(meta.workflows)) throw new Error(`${meta.id}: workflow names in src/ai-workflows.js don’t match the pack:\n  site: ${meta.workflows.join(' | ')}\n  pack: ${names.join(' | ')}`);
    built[meta.id] = { meta, pack, flows: pack.workflows.map(wf => {
      const files = {};
      for (const provider of ['openai', 'ollama']) {
        const f = buildFlow(pack, wf, provider);
        wf.noAi = !f.nodes.some(n => n.kind === 'chain');
        const json = f.toJSON();
        check(json, `${meta.id}/${wf.slug} (${provider})`);
        files[provider] = { flow: f, json };
      }
      return { wf, files };
    }) };
  }
  return built;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const built = await buildAll();
  mkdirSync(OUT, { recursive: true });
  const zipped = [];
  const write = (dir, meta, product, pack, flows) => {
    rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    writeFileSync(`${dir}/README.md`, packReadme(pack, meta, product));
    writeFileSync(`${dir}/LICENCE.txt`, LICENCE(product));
    if (pack.sheets) {
      mkdirSync(`${dir}/sheet-template`, { recursive: true });
      // Tabs ship with headers only; example rows go in a separate folder, so they never trigger real messages.
      for (const [tab, cols] of Object.entries(pack.sheets)) {
        writeFileSync(`${dir}/sheet-template/${tab}.csv`, csv([cols]));
        const ex = (pack.examples || {})[tab];
        if (ex?.length) { mkdirSync(`${dir}/sheet-template/examples`, { recursive: true }); writeFileSync(`${dir}/sheet-template/examples/${tab}.csv`, csv([cols, ...ex.map(r => cols.map(c => r[c]))])); }
      }
    }
    for (const { wf, files } of flows) {
      const d = `${dir}/${wf.slug}`;
      mkdirSync(d, { recursive: true });
      writeFileSync(`${d}/workflow.json`, JSON.stringify(files.openai.json, null, 2));
      writeFileSync(`${d}/workflow-local-ollama.json`, JSON.stringify(files.ollama.json, null, 2));
      writeFileSync(`${d}/README.md`, workflowReadme(pack, meta, wf));
      const sample = files.openai.flow.nodes.find(n => n.name === 'Sample data');
      const mocks = files.openai.flow.mocks();
      const reads = Object.fromEntries(Object.entries(mocks).filter(([, m]) => m.rows).map(([k, m]) => [k, m.rows]));
      writeFileSync(`${d}/sample-input.json`, JSON.stringify(sample ? JSON.parse(sample.parameters.jsCode.replace(/^[\s\S]*?return /, '').replace(/;\s*$/, '')).map(i => i.json) : { note: 'This workflow starts from a schedule and reads your data. Example rows it works with:', ...reads }, null, 2));
      writeFileSync(`${d}/diagram.svg`, diagram(files.openai.json, wf.name));
    }
  };
  for (const [id, { meta, pack, flows }] of Object.entries(built)) {
    if (only.length && !only.includes(id)) continue;
    const pid = packProductId(id);
    const product = { title: `${meta.name} AI Workflows` };
    write(`${OUT}/${pid}`, meta, product, pack, flows);
    const file = `${pid}-v${VERSION}.zip`;
    rmSync(`${OUT}/${file}`, { force: true });
    execSync(`cd ${OUT} && zip -qr -X ${file} ${pid} -x '*.DS_Store'`);
    zipped.push(file);
    console.log(`built ${file}: ${flows.length} workflows`);
  }
  // The complete collection: every pack in one zip, each in its own folder.
  if (!only.length && Object.keys(built).length) {
    const dir = `${OUT}/${WORKFLOW_BUNDLE.id}`;
    rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    for (const id of Object.keys(built)) execSync(`cp -r ${OUT}/${packProductId(id)} ${dir}/${id}`);
    const total = Object.values(built).reduce((n, b) => n + b.flows.length, 0);
    writeFileSync(`${dir}/README.md`, `# Complete AI Workflows Collection\n\n${total} ready-to-run n8n workflows across ${Object.keys(built).length} industries. Each folder is one industry pack with its own README.\n\n${Object.values(built).map(b => `- [${b.meta.name}](./${b.meta.id}/README.md): ${b.flows.length} workflows`).join('\n')}\n\nGRIT Technologies · https://grittech.io/market/ai-workflows/\n`);
    writeFileSync(`${dir}/LICENCE.txt`, LICENCE({ title: 'Complete AI Workflows Collection' }));
    const file = `${WORKFLOW_BUNDLE.id}-v${VERSION}.zip`;
    rmSync(`${OUT}/${file}`, { force: true });
    execSync(`cd ${OUT} && zip -qr -X ${file} ${WORKFLOW_BUNDLE.id} -x '*.DS_Store'`);
    console.log(`built ${file}: ${total} workflows`);
  }
  if (!existsSync(OUT)) process.exit(1);
}
