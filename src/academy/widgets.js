// Shared learning widgets: cards, flip cards, single-choice questions, typed recall and the activities.
// Each widget returns HTML; events are handled by the screen through data-act attributes.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const icon = (id, cls = '') => `<svg class="ac-ico ${cls}" viewBox="0 0 24 24" aria-hidden="true"><use href="#${id}"/></svg>`;
export const fmtTime = s => { if ((s || 0) < 60) return '<1m'; const m = Math.round(s / 60); return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`; };

// Options are shuffled once per session and tracked by value, never by position.
const orders = new Map();
export function shuffled(id, options) {
  if (!orders.has(id)) {
    const a = options.map((text, i) => ({ text, i }));
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    orders.set(id, a);
  }
  return orders.get(id);
}

// ---- learning card -----------------------------------------------------------------------------
export function cardHTML(c) {
  const paras = a => (a || []).map(p => `<p>${esc(p)}</p>`).join('');
  const list = c.list?.length ? `<${c.ordered ? 'ol' : 'ul'} class="ac-list">${c.list.map(x => `<li>${esc(x)}</li>`).join('')}</${c.ordered ? 'ol' : 'ul'}>` : '';
  const cols = c.columns ? `<div class="ac-compare">${c.columns.map(col => `<div class="ac-compare__side ${col.good ? 'is-good' : ''}"><span class="ac-eyebrow">${esc(col.label)}</span><${col.ordered ? 'ol' : 'ul'} class="ac-list">${col.items.map(x => `<li>${esc(x)}</li>`).join('')}</${col.ordered ? 'ol' : 'ul'}></div>`).join('')}</div>` : '';
  const table = c.table ? `<div class="ac-table-wrap"><table class="ac-table"><thead><tr>${c.table.head.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${c.table.rows.map(r => `<tr>${r.map((v, i) => i ? `<td>${esc(v)}</td>` : `<th scope="row">${esc(v)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>` : '';
  const links = c.links?.length ? `<p class="ac-links">${c.links.map(l => `<a href="${esc(l.href)}" target="_blank" rel="noopener">${esc(l.text)} ${icon('i-arrow')}</a>`).join('')}</p>` : '';
  const compare = c.compare ? `<div class="ac-compare">${c.compare.map((x, i) => `<div class="ac-compare__side ${i ? 'is-good' : ''}"><span class="ac-eyebrow">${i ? 'Better' : 'Vague'}</span><p>${esc(x)}</p></div>`).join('')}</div>` : '';
  const takeaway = c.tone === 'takeaway';
  // Optional illustration; hidden until the image file exists.
  const img = c.image ? `<img class="ac-card__img" src="${esc(c.image)}" alt="${esc(c.imageAlt || '')}" loading="lazy" onerror="this.remove()">` : '';
  return `<article class="ac-card ${c.tone === 'warning' ? 'ac-card--warn' : ''} ${takeaway ? 'ac-card--take' : ''}">${img}
    ${c.tone === 'warning' ? `<span class="ac-eyebrow ac-warn">${icon('i-alert')} Watch out</span>` : ''}
    ${takeaway ? `<span class="ac-eyebrow">${icon('i-star')} ${esc(c.label || 'Chapter takeaway')}</span>` : c.title ? `<h3 class="ac-card__title">${esc(c.title)}</h3>` : ''}
    <div class="ac-card__body">${paras(c.body)}${list}${cols}${table}${compare}${links}${paras(c.after)}</div>
  </article>`;
}
export const objectivesCard = (objs, mins, unit = 'chapter') => `<article class="ac-card ac-card--obj">
  <span class="ac-eyebrow">In this ${unit} · about ${mins} min</span>
  <h3 class="ac-card__title">You will learn to…</h3>
  <ul class="ac-checks">${objs.map(o => `<li>${icon('i-check')}<span>${esc(o)}</span></li>`).join('')}</ul>
</article>`;

// ---- flip card ---------------------------------------------------------------------------------
export const flipHTML = (t, flipped, extra = '') => `<div class="ac-flipwrap">
  <button type="button" class="ac-flip ${flipped ? 'is-flipped' : ''}" data-act="flip" aria-pressed="${flipped}" aria-label="${esc(t.term)}. ${flipped ? 'Showing definition' : 'Press to show the definition'}">
    <span class="ac-flip__face ac-flip__front" aria-hidden="${flipped}"><span class="ac-eyebrow">Term</span><strong>${esc(t.term)}</strong><span class="ac-hint">Tap or press Enter to flip</span></span>
    <span class="ac-flip__face ac-flip__back" aria-hidden="${!flipped}"><span class="ac-eyebrow">${esc(t.term)}</span><span>${esc(t.definition)}</span></span>
  </button>
  <p class="sr-only" aria-live="polite">${flipped ? esc(`${t.term}: ${t.definition}`) : ''}</p>
  ${extra}
</div>`;

// ---- single choice -----------------------------------------------------------------------------
// state: undefined (unanswered) or { choice, correct }
export function questionHTML(q, state, { n, of } = {}) {
  const opts = shuffled(q.id, q.options);
  const right = q.options[q.correctIndex];
  return `<div class="ac-q" data-q="${esc(q.id)}">
    ${n ? `<span class="ac-eyebrow">Question ${n} of ${of}</span>` : ''}
    <h3 class="ac-q__title">${esc(q.q)}</h3>
    <div class="ac-opts" role="group" aria-label="Answers">
      ${opts.map((o, k) => {
        const picked = state && state.choice === o.text, isRight = o.text === right;
        const cls = state ? (isRight ? 'is-right' : picked ? 'is-wrong' : 'is-dim') : '';
        return `<button type="button" class="ac-opt ${cls}" data-act="answer" data-value="${esc(o.text)}" ${state ? 'disabled' : ''}>
          <span class="ac-opt__key" aria-hidden="true">${k + 1}</span><span class="ac-opt__text">${esc(o.text)}</span>
          ${state && isRight ? `<span class="ac-opt__tag">${icon('i-check')} Correct answer</span>` : ''}${state && picked && !isRight ? `<span class="ac-opt__tag">${icon('i-close')} Your answer</span>` : ''}
        </button>`;
      }).join('')}
    </div>
    ${state ? feedback(state.correct, q.explanation) : ''}
  </div>`;
}
export const feedback = (ok, text) => `<div class="ac-fb ${ok ? 'is-right' : 'is-wrong'}" role="status">${icon(ok ? 'i-check' : 'i-close')}<div><strong>${ok ? 'Correct.' : 'Not quite.'}</strong> ${esc(text || '')}</div></div>`;

// ---- typed recall ------------------------------------------------------------------------------
// state: undefined, or { text, correct, shown }
export function recallHTML(r, state, { n, of } = {}) {
  const done = state && (state.correct || state.shown);
  return `<form class="ac-q" data-recall="${esc(r.id)}" autocomplete="off">
    ${n ? `<span class="ac-eyebrow">Type your answer · ${n} of ${of}</span>` : ''}
    <label class="ac-q__title" for="in-${esc(r.id)}">${esc(r.prompt)}</label>
    <div class="ac-recall">
      <input id="in-${esc(r.id)}" class="mt-input ac-input" name="answer" value="${esc(state?.text || '')}" ${done ? 'readonly' : ''} autocapitalize="off" spellcheck="false" placeholder="Your answer" />
      ${done ? '' : '<button class="mt-btn mt-btn--primary" type="submit">Check</button>'}
    </div>
    ${state && state.correct ? feedback(true, `The answer is “${r.answer}”.`) : ''}
    ${state && !state.correct && !state.shown ? `<div class="ac-fb is-wrong" role="status">${icon('i-close')}<div><strong>Not quite.</strong> Try again, or reveal the answer.
      <div class="ac-fb__acts"><button type="button" class="mt-btn mt-btn--sm" data-act="retry">Try again</button><button type="button" class="mt-btn mt-btn--sm" data-act="show">Show answer</button></div></div></div>` : ''}
    ${state && state.shown && !state.correct ? `<div class="ac-fb is-info" role="status">${icon('i-learn')}<div><strong>Answer:</strong> ${esc(r.answer)}. It's added to your review.</div></div>` : ''}
  </form>`;
}

// ---- activities --------------------------------------------------------------------------------
// state shapes: sort {picks:{i:bucket}, checked}; multi {picks:[], checked}; tokens {split}; compare {choice};
// order {seq:[i...]}; scenarios {picks:{s:[...]}, checked}
export function activityHTML(a, st = {}) {
  const head = `<span class="ac-eyebrow">Activity</span><h3 class="ac-q__title">${esc(a.title)}</h3>${a.prompt ? `<p class="ac-sub">${esc(a.prompt)}</p>` : ''}`;
  if (a.type === 'sort') {
    const picks = st.picks || {}, all = a.items.every((_, i) => picks[i] !== undefined);
    return `<div class="ac-act" data-activity="${a.id}">${head}
      <ul class="ac-sort">${a.items.map((it, i) => {
        const ok = st.checked ? picks[i] === it.bucket : null;
        return `<li class="ac-sort__row ${ok === true ? 'is-right' : ok === false ? 'is-wrong' : ''}">
          <span class="ac-sort__text">${esc(it.text)}</span>
          <span class="ac-seg" role="group" aria-label="Choose a category">${a.buckets.map((b, k) => `<button type="button" data-act="sort" data-i="${i}" data-b="${k}" aria-pressed="${picks[i] === k}" ${st.checked ? 'disabled' : ''}>${esc(b)}</button>`).join('')}</span>
          ${st.checked ? `<span class="ac-sort__why">${icon(ok ? 'i-check' : 'i-close')} ${ok ? '' : `It's ${esc(a.buckets[it.bucket])}. `}${esc(it.why || '')}</span>` : ''}
        </li>`; }).join('')}</ul>
      ${st.checked ? `<p class="ac-score">${a.items.filter((it, i) => picks[i] === it.bucket).length} of ${a.items.length} right</p><button type="button" class="mt-btn mt-btn--sm" data-act="reset">Try again</button>`
        : `<button type="button" class="mt-btn mt-btn--primary" data-act="check" ${all ? '' : 'disabled'}>Check my answers</button>`}
    </div>`;
  }
  if (a.type === 'multi') {
    const picks = st.picks || [];
    return `<div class="ac-act" data-activity="${a.id}">${head}
      <div class="ac-chips">${a.options.map((o, i) => {
        const on = picks.includes(i), cls = st.checked ? (a.open ? (on ? 'is-right' : 'is-dim') : o.correct ? 'is-right' : on ? 'is-wrong' : 'is-dim') : '';
        return `<button type="button" class="ac-chip ${cls}" data-act="pick" data-i="${i}" aria-pressed="${on}" ${st.checked ? 'disabled' : ''}>${on ? icon('i-check') : ''}${esc(o.text)}</button>`; }).join('')}</div>
      ${st.checked ? `${a.open ? `<div class="ac-fb is-right" role="status">${icon('i-check')}<div><strong>${picks.length} feature${picks.length === 1 ? '' : 's'} selected.</strong> ${esc(a.explanation || '')}</div></div>` : feedback(a.options.every((o, i) => o.correct === picks.includes(i)), a.explanation)}<button type="button" class="mt-btn mt-btn--sm" data-act="reset">Try again</button>`
        : `<button type="button" class="mt-btn mt-btn--primary" data-act="check" ${picks.length ? '' : 'disabled'}>Check</button>`}
    </div>`;
  }
  if (a.type === 'tokens') {
    return `<div class="ac-act" data-activity="${a.id}">${head}
      <div class="ac-tokens ${st.split ? 'is-split' : ''}" aria-live="polite">${st.split
        ? a.pieces.map((p, i) => `<span class="ac-token" style="--i:${i}">${esc(p).replace(/ /g, '·')}</span>`).join('')
        : `<span class="ac-sentence">${esc(a.sentence)}</span>`}</div>
      ${st.split ? `<p class="ac-score">${a.pieces.length} tokens · <span class="ac-sub">· marks a space</span></p><p class="ac-sub">${esc(a.note)}</p><button type="button" class="mt-btn mt-btn--sm" data-act="reset">Join it back</button>`
        : '<button type="button" class="mt-btn mt-btn--primary" data-act="split">Split into tokens</button>'}
    </div>`;
  }
  if (a.type === 'compare') {
    const done = st.choice !== undefined;
    return `<div class="ac-act" data-activity="${a.id}">${head}
      <div class="ac-compare">${a.sides.map(s => `<div class="ac-compare__side"><span class="ac-eyebrow">${esc(s.label)}</span><p>${esc(s.text)}</p></div>`).join('')}</div>
      <p class="ac-q__title ac-q__title--sm">${esc(a.q)}</p>
      <div class="ac-opts ac-opts--row">${a.options.map((o, i) => `<button type="button" class="ac-opt ${done ? (i === a.correctIndex ? 'is-right' : st.choice === i ? 'is-wrong' : 'is-dim') : ''}" data-act="choose" data-i="${i}" ${done ? 'disabled' : ''}><span class="ac-opt__text">${esc(o)}</span></button>`).join('')}</div>
      ${done ? feedback(st.choice === a.correctIndex, a.explanation) : ''}
    </div>`;
  }
  if (a.type === 'order') {
    const seq = st.seq || [], done = seq.length === a.steps.length;
    const right = done && seq.every((v, i) => v === i);
    // Shown in a fixed scrambled order so the answer isn't the list order.
    const pool = shuffled(a.id, a.steps.map((_, i) => i)).map(o => o.text);
    return `<div class="ac-act" data-activity="${a.id}">${head}
      <ol class="ac-order">${seq.map((v, k) => `<li class="${done ? (v === k ? 'is-right' : 'is-wrong') : ''}"><span class="ac-order__n">${k + 1}</span><span><strong>${esc(a.steps[v].text)}</strong>${done ? `<span class="ac-sub">${esc(a.steps[v].why)}</span>` : ''}</span></li>`).join('')}
        ${done ? '' : `<li class="ac-order__slot"><span class="ac-order__n">${seq.length + 1}</span><span class="ac-sub">Tap the next step below</span></li>`}</ol>
      ${done ? '' : `<div class="ac-chips">${pool.filter(i => !seq.includes(i)).map(i => `<button type="button" class="ac-chip" data-act="step" data-i="${i}">${esc(a.steps[i].text)}</button>`).join('')}</div>`}
      ${done ? feedback(right, right ? 'That is how an agent plans and works through the task.' : `The right order is: ${a.steps.map(s => s.text.replace(/\.$/, '')).join(' → ')}.`) : ''}
      ${seq.length ? '<button type="button" class="mt-btn mt-btn--sm" data-act="reset">Start again</button>' : ''}
    </div>`;
  }
  if (a.type === 'scenarios') {
    const picks = st.picks || {}, all = a.scenarios.every((_, i) => (picks[i] || []).length);
    return `<div class="ac-act" data-activity="${a.id}">${head}
      ${a.scenarios.map((s, i) => {
        const mine = picks[i] || [], ok = st.checked ? s.answer.length === mine.length && s.answer.every(x => mine.includes(x)) : null;
        return `<div class="ac-scn ${ok === true ? 'is-right' : ok === false ? 'is-wrong' : ''}"><p class="ac-scn__text"><span class="ac-order__n">${i + 1}</span>${esc(s.text)}</p>
          <div class="ac-chips">${a.choices.map(c => { const on = mine.includes(c), cls = st.checked ? (s.answer.includes(c) ? 'is-right' : on ? 'is-wrong' : 'is-dim') : '';
            return `<button type="button" class="ac-chip ac-chip--sm ${cls}" data-act="scn" data-i="${i}" data-c="${esc(c)}" aria-pressed="${on}" ${st.checked ? 'disabled' : ''}>${esc(c)}</button>`; }).join('')}</div>
          ${st.checked ? `<p class="ac-sort__why">${icon(ok ? 'i-check' : 'i-close')} ${esc(s.why)}</p>` : ''}</div>`; }).join('')}
      ${st.checked ? '<button type="button" class="mt-btn mt-btn--sm" data-act="reset">Try again</button>' : `<button type="button" class="mt-btn mt-btn--primary" data-act="check" ${all ? '' : 'disabled'}>Check my answers</button>`}
    </div>`;
  }
  if (a.type === 'write') {
    return `<div class="ac-act" data-activity="${a.id}">${head}
      ${a.tips ? `<div class="ac-chips">${a.tips.map(t => `<span class="ac-chip ac-chip--sm ac-chip--tip">${icon('i-check')}${esc(t)}</span>`).join('')}</div>` : ''}
      <label class="sr-only" for="w-${a.id}">Your instruction</label>
      <textarea id="w-${a.id}" class="mt-input ac-write" data-write="${a.id}" rows="4" placeholder="${esc(a.placeholder || '')}">${esc(st.text || '')}</textarea>
      <div class="ac-chips"><button type="button" class="mt-btn mt-btn--primary" data-act="save">${st.saved ? 'Saved ✓' : 'Save my answer'}</button><button type="button" class="mt-btn" data-act="example">${st.shown ? 'Hide example' : 'Show an example answer'}</button></div>
      ${st.shown ? `<div class="ac-fb is-info" role="status">${icon('i-learn')}<div><strong>Example:</strong> ${esc(a.example)}</div></div>` : ''}
    </div>`;
  }
  if (a.type === 'pick') {
    const o = st.choice !== undefined ? a.options[st.choice] : null;
    return `<div class="ac-act" data-activity="${a.id}">${head}
      <div class="ac-opts ac-opts--grid">${a.options.map((x, i) => `<button type="button" class="ac-opt ${st.choice === i ? 'is-picked' : ''}" data-act="choose" data-i="${i}" aria-pressed="${st.choice === i}"><span class="ac-opt__text">${esc(x.text)}</span></button>`).join('')}</div>
      ${o ? `<div class="ac-pick" role="status"><span class="ac-eyebrow">${esc(o.label)}</span><p>${esc(o.summary)}</p><span class="ac-eyebrow">Your possible starting steps</span><ol class="ac-list">${o.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>` : ''}
    </div>`;
  }
  return '';
}

// Applies one activity event to its state; returns { st, done, correct } where done means first completion is possible.
export function activityEvent(a, st, act, ds) {
  st = structuredClone(st || {});
  if (act === 'reset') { const keep = { done: st.done, correct: st.correct }; return { st: keep }; }
  if (a.type === 'sort') {
    if (act === 'sort') st.picks = { ...(st.picks || {}), [ds.i]: Number(ds.b) };
    if (act === 'check') { st.checked = true; st.done = true; st.correct = a.items.every((it, i) => st.picks[i] === it.bucket); }
  } else if (a.type === 'multi') {
    if (act === 'pick') { const i = Number(ds.i), p = new Set(st.picks || []); p.has(i) ? p.delete(i) : p.add(i); st.picks = [...p]; }
    if (act === 'check') { st.checked = true; st.done = true; st.correct = a.open ? true : a.options.every((o, i) => !!o.correct === st.picks.includes(i)); }
  } else if (a.type === 'tokens') {
    if (act === 'split') { st.split = true; st.done = true; st.correct = true; }
  } else if (a.type === 'compare') {
    if (act === 'choose') { st.choice = Number(ds.i); st.done = true; st.correct = st.choice === a.correctIndex; }
  } else if (a.type === 'order') {
    if (act === 'step') { st.seq = [...(st.seq || []), Number(ds.i)]; if (st.seq.length === a.steps.length) { st.done = true; st.correct = st.seq.every((v, i) => v === i); } }
  } else if (a.type === 'write') {
    if (act === 'save') { st.text = ds.text ?? st.text; st.saved = !!(st.text || '').trim(); if (st.saved) { st.done = true; st.correct = true; } }
    if (act === 'example') { st.text = ds.text ?? st.text; st.shown = !st.shown; st.done = true; st.correct ??= false; }
  } else if (a.type === 'pick') {
    if (act === 'choose') { st.choice = Number(ds.i); st.done = true; st.correct = true; }
  } else if (a.type === 'scenarios') {
    if (act === 'scn') { const p = new Set((st.picks || {})[ds.i] || []); p.has(ds.c) ? p.delete(ds.c) : p.add(ds.c); st.picks = { ...(st.picks || {}), [ds.i]: [...p] }; }
    if (act === 'check') { st.checked = true; st.done = true; st.correct = a.scenarios.every((s, i) => { const m = st.picks[i] || []; return s.answer.length === m.length && s.answer.every(x => m.includes(x)); }); }
  }
  return { st };
}
