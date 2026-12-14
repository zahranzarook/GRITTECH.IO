// Small builder for n8n workflow JSON, used by every pack in workflows/packs/.
// One source per workflow builds two files: the OpenAI version and the local Ollama version.
// Each external node (Google, Twilio, Slack, AI...) carries a `mock` used only by tools/verify-workflows.mjs,
// which swaps it for a Code node so the whole workflow can be executed in n8n without accounts.
// Nothing here holds credentials: buyers pick their own accounts in n8n after importing.
import { createHash } from 'node:crypto';

export const NODE = {
  manual: ['n8n-nodes-base.manualTrigger', 1],
  webhook: ['n8n-nodes-base.webhook', 2],
  respond: ['n8n-nodes-base.respondToWebhook', 1.1],
  schedule: ['n8n-nodes-base.scheduleTrigger', 1.2],
  set: ['n8n-nodes-base.set', 3.4],
  code: ['n8n-nodes-base.code', 2],
  if: ['n8n-nodes-base.if', 2.2],
  sheets: ['n8n-nodes-base.googleSheets', 4.5],
  gmail: ['n8n-nodes-base.gmail', 2.1],
  gmailTrigger: ['n8n-nodes-base.gmailTrigger', 1.2],
  calendar: ['n8n-nodes-base.googleCalendar', 1.3],
  twilio: ['n8n-nodes-base.twilio', 1],
  slack: ['n8n-nodes-base.slack', 2.3],
  telegram: ['n8n-nodes-base.telegram', 1.2],
  http: ['n8n-nodes-base.httpRequest', 4.2],
  rss: ['n8n-nodes-base.rssFeedRead', 1.1],
  extract: ['n8n-nodes-base.extractFromFile', 1],
  sticky: ['n8n-nodes-base.stickyNote', 1],
  chain: ['@n8n/n8n-nodes-langchain.chainLlm', 1.5],
  openai: ['@n8n/n8n-nodes-langchain.lmChatOpenAi', 1.2],
  ollama: ['@n8n/n8n-nodes-langchain.lmChatOllama', 1],
};
// Node types that need an account (or the internet) and are mocked when verifying.
export const EXTERNAL = new Set(['sheets', 'gmail', 'gmailTrigger', 'calendar', 'twilio', 'slack', 'telegram', 'http', 'rss', 'chain', 'extract', 'external']);

export const AI_MODELS = { openai: 'gpt-4.1-mini', ollama: 'llama3.1:8b' };

const uuid = s => { const h = createHash('sha1').update(s).digest('hex'); return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`; };

// Expression helpers. S('sheetId') reads a value from the Settings node.
export const S = key => `$('Settings').first().json.${key}`;
export const ex = js => `={{ ${js} }}`;

/** A workflow under construction. */
export class Flow {
  constructor(name, { provider = 'openai' } = {}) {
    this.name = name; this.provider = provider; this.nodes = []; this.conns = {}; this.notes = [];
  }
  _push(kind, name, parameters, extra = {}) {
    if (this.nodes.some(n => n.name === name)) throw new Error(`${this.name}: duplicate node name "${name}"`);
    const [type, typeVersion] = extra.type ? [extra.type, extra.typeVersion] : NODE[kind];
    delete extra.type; delete extra.typeVersion;
    this.nodes.push({ kind, name, type, typeVersion, parameters, ...extra });
    return name;
  }
  link(from, to, { out = 0, type = 'main', input = 0 } = {}) {
    for (const n of [from, to]) if (!this.nodes.some(x => x.name === n)) throw new Error(`${this.name}: link to unknown node "${n}"`);
    const c = (this.conns[from] ||= {});
    const list = (c[type] ||= []);
    while (list.length <= out) list.push([]);
    list[out].push({ node: to, type, index: input });
    return to;
  }
  /** Link a run of nodes in order: chain('A', 'B', 'C'). */
  chain(...names) { for (let i = 1; i < names.length; i++) this.link(names[i - 1], names[i]); return names.at(-1); }
  /** A sticky note shown on the canvas (setup help for buyers). */
  note(content, { width = 380, height = 300, color = 5 } = {}) { this.notes.push({ content, width, height, color }); }

  // ---- triggers ---------------------------------------------------------------------------------
  manual(name = 'Test with sample data') { return this._push('manual', name, {}); }
  /** Sample input for the test run. `items` are plain objects; webhook flows wrap them as { body }. */
  sample(items, name = 'Sample data') {
    return this._push('code', name, { jsCode: `// Example input, so you can test before connecting the real trigger.\nreturn ${JSON.stringify(items.map(json => ({ json })), null, 2)};` });
  }
  webhook(name, path, { respond = false } = {}) {
    return this._push('webhook', name, { httpMethod: 'POST', path, responseMode: respond ? 'responseNode' : 'onReceived', options: {} }, { webhookId: uuid(`${this.name}/${path}`) });
  }
  respond(name, body, { contentType = 'text/xml' } = {}) {
    return this._push('respond', name, { respondWith: 'text', responseBody: body, options: { responseHeaders: { entries: [{ name: 'Content-Type', value: contentType }] } } });
  }
  /** cron: 5-field cron expression, e.g. '0 8 * * 1' (Mondays 08:00). */
  schedule(name, cron) { return this._push('schedule', name, { rule: { interval: [{ field: 'cronExpression', expression: cron }] } }); }
  gmailTrigger(name, { q = '', mock }) {
    // n8n adds the polling schedule itself (every minute by default), so it isn't set here.
    return this._push('gmailTrigger', name, { simple: false, filters: { q, readStatus: 'unread' }, options: { downloadAttachments: true } }, { mock });
  }

  // ---- logic ------------------------------------------------------------------------------------
  /** The one node buyers edit: every address, ID and option lives here. fields: [[name, value, type?]] */
  settings(fields, name = 'Settings') {
    return this._push('set', name, {
      mode: 'manual',
      assignments: { assignments: fields.map(([n, v, t]) => ({ id: uuid(`${this.name}/settings/${n}`), name: n, value: v, type: t || (typeof v === 'number' ? 'number' : typeof v === 'boolean' ? 'boolean' : 'string') })) },
      includeOtherFields: true, options: {},
    });
  }
  /** Code node. each=true runs once per item (keeps item links for later nodes). */
  code(name, jsCode, { each = false } = {}) { return this._push('code', name, { ...(each ? { mode: 'runOnceForEachItem' } : {}), jsCode }); }
  /** IF node. conds: [[leftExpression, operator, right?]], operator like 'boolean:true', 'string:notEmpty', 'number:gte'. */
  if(name, conds, { any = false } = {}) {
    return this._push('if', name, {
      conditions: {
        options: { caseSensitive: false, leftValue: '', typeValidation: 'loose', version: 2 },
        conditions: conds.map(([left, op, right], i) => {
          const [type, operation] = op.split(':');
          const unary = ['true', 'false', 'empty', 'notEmpty', 'exists', 'notExists'].includes(operation);
          return { id: uuid(`${this.name}/${name}/${i}`), leftValue: left, rightValue: unary ? '' : right, operator: { type, operation, ...(unary ? { singleValue: true } : {}) } };
        }),
        combinator: any ? 'or' : 'and',
      },
      looseTypeValidation: true, options: {},
    });
  }

  // ---- Google -----------------------------------------------------------------------------------
  _sheet(tab) { return { documentId: { __rl: true, value: ex(S('sheetId')), mode: 'id' }, sheetName: { __rl: true, value: tab, mode: 'name' } }; }
  /** Append rows: the input item's keys must match the column headers. */
  sheetAppend(name, tab, { mock } = {}) {
    return this._push('sheets', name, { operation: 'append', ...this._sheet(tab), columns: { mappingMode: 'autoMapInputData', value: {}, matchingColumns: [], schema: [] }, options: {} }, { mock });
  }
  /** Update rows matched on one column (the input item must contain it). */
  sheetUpdate(name, tab, match, { mock } = {}) {
    return this._push('sheets', name, { operation: 'update', ...this._sheet(tab), columns: { mappingMode: 'autoMapInputData', value: {}, matchingColumns: [match], schema: [] }, options: {} }, { mock });
  }
  /** Read every row of a tab, once. mock: the rows to return when verifying. */
  sheetRead(name, tab, { mock } = {}) {
    return this._push('sheets', name, { ...this._sheet(tab), options: {} }, { executeOnce: true, alwaysOutputData: true, mock: mock && { rows: mock } });
  }
  gmailSend(name, { to, subject, message, html = false, mock }) {
    return this._push('gmail', name, { sendTo: to, subject, emailType: html ? 'html' : 'text', message, options: { appendAttribution: false } }, { mock });
  }
  gmailDraft(name, { to, subject, message, mock }) {
    return this._push('gmail', name, { resource: 'draft', subject, emailType: 'text', message, options: { sendTo: to } }, { mock });
  }
  /** Gmail: add a label / mark read etc. are left to buyers; this reads one message by id. */
  calendarEvents(name, { calendar, after, before, mock }) {
    return this._push('calendar', name, { operation: 'getAll', calendar: { __rl: true, value: calendar, mode: 'id' }, returnAll: true, timeMin: after, timeMax: before, options: { singleEvents: true, orderBy: 'startTime' } }, { executeOnce: true, alwaysOutputData: true, mock: mock && { rows: mock } });
  }

  // ---- messaging --------------------------------------------------------------------------------
  sms(name, { to, message, mock }) { return this._push('twilio', name, { from: ex(S('twilioNumber')), to, message, options: {} }, { mock }); }
  slack(name, text, { mock } = {}) {
    return this._push('slack', name, { select: 'channel', channelId: { __rl: true, value: ex(S('slackChannel')), mode: 'name' }, text, otherOptions: {} }, { mock });
  }
  telegram(name, text, { mock } = {}) { return this._push('telegram', name, { chatId: ex(S('telegramChatId')), text, additionalFields: { appendAttribution: false } }, { mock }); }

  // ---- web --------------------------------------------------------------------------------------
  /** HTTP request. body: an expression string for a JSON body (POST/PUT). */
  http(name, { url, method = 'GET', json = true, body, mock }) {
    return this._push('http', name, { method, url, ...(body ? { sendBody: true, specifyBody: 'json', jsonBody: body } : {}), options: json ? {} : { response: { response: { responseFormat: 'text' } } } }, { mock });
  }
  /**
   * Any other n8n node, e.g. raw('New order', 'n8n-nodes-base.shopifyTrigger', 1, {...}).
   * external: true when it needs an account or the internet (it is then mocked when verifying; give a mock).
   * trigger: true for trigger nodes (removed when verifying; the Manual Trigger + Sample data path is used).
   */
  raw(name, type, typeVersion, parameters, { mock, external = false, trigger = false, ...extra } = {}) {
    return this._push(trigger ? 'trigger' : external ? 'external' : 'raw', name, parameters, { type, typeVersion, ...(mock ? { mock } : {}), ...extra });
  }
  rss(name, url, { mock } = {}) { return this._push('rss', name, { url, options: {} }, { mock: mock && { rows: mock } }); }
  /** Text out of a PDF attachment. mock: the text to return when verifying (no file there). Output: { text }. */
  extractPdf(name, { binary = 'attachment_0', mock } = {}) { return this._push('extract', name, { operation: 'pdf', binaryPropertyName: binary, options: {} }, { mock: mock && { output: { text: mock } } }); }

  // ---- AI ---------------------------------------------------------------------------------------
  /**
   * An AI step: a Basic LLM Chain with a chat model under it (OpenAI, or Ollama in the local version).
   * Output: { text }. Ask for JSON in the prompt and read it with parseAi().
   * mock: the text a model would return, used only when verifying.
   */
  ai(name, { system, prompt, mock }) {
    if (!mock) throw new Error(`${this.name}: AI step "${name}" needs a mock reply`);
    this._push('chain', name, { promptType: 'define', text: prompt, messages: { messageValues: [{ message: system }] } }, { mock: { text: mock } });
    const model = this.provider === 'ollama'
      ? this._push('ollama', `${name} · model`, { model: AI_MODELS.ollama, options: { temperature: 0.4 } }, { sub: name })
      : this._push('openai', `${name} · model`, { model: { __rl: true, value: AI_MODELS.openai, mode: 'list', cachedResultName: AI_MODELS.openai }, options: { temperature: 0.4 } }, { sub: name });
    this.link(model, name, { type: 'ai_languageModel' });
    return name;
  }

  // ---- output -----------------------------------------------------------------------------------
  /** The n8n JSON (positions laid out left to right, sticky notes on top). */
  toJSON() {
    const depth = {};
    const parents = {};
    for (const [from, c] of Object.entries(this.conns)) for (const l of (c.main || []).flat()) (parents[l.node] ||= []).push(from);
    const d = n => depth[n] ?? (depth[n] = parents[n] ? Math.max(...parents[n].map(p => d(p) + 1)) : 0);
    // Each node sits on its first parent's row (branches drop to the next free row), so lines don't cross boxes.
    const taken = {};
    const rowOf = {};
    const pos = {};
    const main = this.nodes.filter(n => !n.sub).sort((a, b) => d(a.name) - d(b.name));
    for (const n of main) {
      const col = d(n.name);
      const ps = (parents[n.name] || []).filter(p => rowOf[p] !== undefined);
      let row = ps.length ? Math.min(...ps.map(p => rowOf[p])) : 0;
      // A no-branch (output 2) starts one row lower than its IF node.
      for (const p of ps) { const outs = this.conns[p]?.main || []; if (outs.length > 1 && outs.slice(1).flat().some(l => l.node === n.name) && !outs[0].some(l => l.node === n.name)) row = Math.max(row, rowOf[p] + 1); }
      const used = (taken[col] ||= new Set());
      const hasModel = x => this.nodes.some(s => s.sub === x);
      while (used.has(row) || (hasModel(n.name) && used.has(row + 1))) row++;
      used.add(row); if (hasModel(n.name)) used.add(row + 1);
      rowOf[n.name] = row; pos[n.name] = [col * 260, row * 200];
    }
    for (const n of this.nodes.filter(n => n.sub)) pos[n.name] = [pos[n.sub][0], pos[n.sub][1] + 180];
    const nodes = this.nodes.map(n => ({
      parameters: n.parameters, id: uuid(`${this.name}/${n.name}`), name: n.name, type: n.type, typeVersion: n.typeVersion, position: pos[n.name],
      ...(n.webhookId ? { webhookId: n.webhookId } : {}), ...(n.executeOnce ? { executeOnce: true } : {}), ...(n.alwaysOutputData ? { alwaysOutputData: true } : {}),
    }));
    let x = 0;
    for (const [i, s] of this.notes.entries()) {
      nodes.push({ parameters: { content: s.content, height: s.height, width: s.width, color: s.color }, id: uuid(`${this.name}/note/${i}`), name: `Note ${i + 1}`, type: NODE.sticky[0], typeVersion: NODE.sticky[1], position: [x - 40, -s.height - 60] });
      x += s.width + 40;
    }
    return { name: this.name, nodes, connections: this.conns, settings: { executionOrder: 'v1' }, pinData: {}, meta: { templateCredsSetupCompleted: false }, tags: [] };
  }
  /** Mock instructions for the verifier: node name -> mock. */
  mocks() { return Object.fromEntries(this.nodes.filter(n => EXTERNAL.has(n.kind)).map(n => [n.name, { kind: n.kind, ...(n.mock || {}) }])); }
  /** Subnode names (AI models), removed when verifying. */
  subs() { return this.nodes.filter(n => n.sub).map(n => n.name); }
}

/**
 * Code that reads the JSON an AI step returned. Missing fields fall back to `defaults`,
 * so one odd answer never stops the workflow. Runs once per item.
 */
export const parseAi = (aiNode, base, defaults) => `// Read the AI answer (JSON) and add it to the record from "${base}".
// Missing fields fall back to safe defaults, so one odd answer never stops the workflow.
const raw = String($('${aiNode}').item.json.text || '');
const found = raw.match(/\\{[\\s\\S]*\\}/);
let ai = {};
try { ai = JSON.parse(found ? found[0] : raw); } catch (e) { ai = {}; }
const defaults = ${JSON.stringify(defaults, null, 2)};
for (const k of Object.keys(ai)) if (ai[k] === null || ai[k] === '') delete ai[k];
return { json: { ...$('${base}').item.json, ...defaults, ...ai, ai_ok: Object.keys(ai).length > 0 } };`;

/** Code helper: "YYYY-MM-DD HH:mm" in the Settings time zone. Paste into Code nodes. */
export const NOW_FN = `const tz = ${S('timezone')} || 'UTC';
const stamp = (d = new Date()) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map(x => [x.type, x.value])); return \`\${p.year}-\${p.month}-\${p.day} \${p.hour}:\${p.minute}\`; };
// Accepts "YYYY-MM-DD", "YYYY-MM-DD HH:mm" or any full date; unreadable dates count as very old.
const daysSince = s => { const v = String(s || '').trim(); const t = Date.parse(/^\\d{4}-\\d{2}-\\d{2}$/.test(v) ? v + 'T00:00:00Z' : /^\\d{4}-\\d{2}-\\d{2} \\d{2}:\\d{2}$/.test(v) ? v.replace(' ', 'T') + ':00Z' : v); return isNaN(t) ? 9999 : (Date.now() - t) / 864e5; };`;
