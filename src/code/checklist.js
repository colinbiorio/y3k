// THE CHECKLIST, in kode: what is planned, in the order it should be done, and
// both of you edit it (y3klay, 23 Dec 2026). What opens is only what is left;
// what is over lies above it, and scrolling up brings it.
//
// The list lives on the site (checklist.mjs). What you do here is shown at once
// and goes to the site as one small change about one item, by its number, so
// two tabs, or you and the presence at the same moment, never write over each
// other. Each answer is the list as it stands, and what is drawn is that list
// with the changes still on their way laid over it (../checklist-ops.mjs, the
// same changes on both sides). What the site did not take is not lost: it stays
// in its line, or in a line of its own at the end, to try again.
import { h, icon, swap } from './dom.js';
import { change, oneLine, TEXT_MAX } from '../checklist-ops.mjs';

const DAY = 86_400_000;
// today · yesterday · Mon 21 Dec (with its year once that is another one)
export function dayOf(t, now = Date.now()) {
  const d = new Date(t), n = new Date(now), start = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((start(n) - start(d)) / DAY);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', ...(d.getFullYear() === n.getFullYear() ? {} : { year: 'numeric' }) }).replace(',', '');
}
// where a dragged one lands: before the first of the others whose middle is below the hand
export const landing = (y, others) => others.find((o) => y < o.mid)?.n ?? 'end';

const WHY = {
  long: `That is over ${TEXT_MAX} characters. Two smaller ones?`, full: 'A hundred are open already. Something has to end first.',
  none: 'That one has moved on: here is the list as it stands.', nowhere: 'That place has moved: here is the list as it stands.',
  secret: 'That looks like a key or a password, and the list goes with each conversation. Say it without it.',
  disk: 'The site could not write that down. Try again in a moment.',
};
const SILENT = 'The site did not answer. What it did not take is still here, to try again.';
// why a change of the presence's own was not made, in the words its tool is answered with
export const WHY_AI = {
  none: 'no such number is open there (an ended one can only be put back, with undo)', nowhere: 'there is no such place on it', empty: 'it had no words',
  long: `it is over ${TEXT_MAX} characters`, full: 'a hundred are open already: something has to end first', cap: 'that is all the changes for today',
  yours: 'only the person erases', what: 'it does not know that change', disk: 'the site could not write it down', secret: 'it looks like a key or a password, and those are never kept',
};
const ERASE_MS = 500;   // the second half of a double press is not a second press

// `ask(op)` → the site's answer, { ok, list, why }, or null; without an op it reads. `name()` is the presence's; `note()`
// a quiet line under the list; `changed()` is told of each change the site took; `close()` puts the drawer away (Escape,
// with nothing being written).
export function createChecklist({ ask, name = () => 'your presence', say = () => {}, note = () => '', changed = () => {}, close = () => {}, now = () => Date.now() }) {
  const past = h('ol.ck-past', { 'aria-label': 'What is over' }), open = h('ol.ck-open', { 'aria-label': 'What is left, in order' });
  const mine = h('ol.ck-mine', { 'aria-label': 'Written here, and not on the list yet' });
  const up = h('button.ck-up', { type: 'button', hidden: true });
  const none = h('p.ck-none', { hidden: true }), foot = h('p.ck-note', { hidden: true });
  const add = h('textarea.ck-text.ck-new', { rows: 1, maxlength: TEXT_MAX, placeholder: 'Add something', 'aria-label': 'Add something to the list' });
  const left = h('div.ck-left', up, none, open, mine, h('div.ck-add', h('span.ck-plus', { 'aria-hidden': 'true' }, '+'), add), foot);
  const el = h('div.ck', { tabindex: -1 }, past, left);
  const rows = new Map();   // n → an open one's row: the same element while it is open, so a caret in it stays too
  let truth = null;         // the list as the site last gave it
  let queue = [];           // changes on their way, oldest first: { op, t, sent }
  let fresh = [];           // lines written here that the list does not hold yet: { text, going, why }
  let fault = '', drag = null;

  const laid = () => queue.reduce((l, q) => { const r = change(l, q.op, 'you', q.t); return r.ok ? r.list : l; }, truth);
  const hold = (l) => { if (l && (!truth || l.v >= truth.v)) { truth = l; fault = ''; } };
  const grow = (t) => { t.style.height = 'auto'; const px = t.scrollHeight; if (px) t.style.height = px + 'px'; };   // (0 while the drawer is closed)
  const home = () => el.focus({ preventScroll: true });

  // --- to the site and back: one at a time, in order
  let chain = Promise.resolve();
  const turn = (f) => (chain = chain.then(f, f));
  async function read() {
    let r = null;
    try { r = await ask(); } catch { /* said below */ }
    if (r?.list) hold(r.list);
    else if (!truth) fault = r?.error || 'The list could not be read just now. Close this and open it again in a moment.';
    return !!r?.list;
  }
  // no answer is not a no: the list, read again, may hold it all the same
  const landed = (op, before) => {
    const o = truth?.open.find((x) => x.n === op.n);
    if (op.do === 'add') return !!truth && [...truth.open, ...truth.past].some((x) => x.n >= before && x.by === 'you' && x.text === oneLine(op.text));
    if (op.do === 'edit') return o?.text === oneLine(op.text);
    if (op.do === 'done' || op.do === 'remove') return !o;
    if (op.do === 'undo') return !!o;
    if (op.do === 'forget') return !truth?.past.some((x) => x.n === op.n);
    return false;
  };
  function send(op) {
    const q = { op, t: now(), sent: false };
    if (op.do !== 'add') { queue.push(q); draw(); }
    q.over = turn(async () => {
      q.sent = true;
      const before = truth?.next ?? 1;
      let r = null;
      try { r = await ask(q.op); } catch { /* said below */ }
      queue = queue.filter((x) => x !== q);
      if (r?.list) hold(r.list);
      const took = r ? !!r.ok : (await read()) && landed(q.op, before);
      if (took) changed(); else say(r ? WHY[r.why] || r.error || SILENT : SILENT);
      return { took, why: r?.why };
    });
    q.over.then(() => draw());
    return q.over;
  }

  // --- the open ones
  function row(n) {
    const text = h('textarea.ck-text', { rows: 1, maxlength: TEXT_MAX, 'aria-label': `Number ${n}` });
    const tick = h('button.ck-tick', { type: 'button', role: 'checkbox', 'aria-checked': 'false' });
    const grip = h('span.ck-grip', { 'aria-hidden': 'true', title: 'Drag to move' });
    const x = h('button.ck-x', { type: 'button', title: 'Let it go (it stays above, and can come back)' }, icon('close'));
    const mark = h('span.ck-by');
    const li = h('li.ck-item', { dataset: { n } }, grip, tick, h('div.ck-body', text, mark), x);
    // last: the words the list has. draft: words of yours the site has not taken yet
    const r = { n, li, text, tick, x, mark, last: '', draft: null, gone: false };
    const keep = () => {
      if (r.gone || document.activeElement === text) return;          // (another window came in front: nothing was left)
      const now = oneLine(text.value);
      if (now === r.last) { text.value = r.last; if (r.draft !== now) r.draft = null; draw(); return; }   // (one still on its way stays yours)
      if (!now) { r.draft = null; send({ do: 'remove', n }); return; }   // emptied is let go of: its words stay above
      r.draft = now;
      send({ do: 'edit', n, text: now }).then((a) => { if (a.took && r.draft === now) { r.draft = null; draw(); } });
    };
    text.addEventListener('input', () => grow(text));
    text.addEventListener('blur', keep);
    text.addEventListener('keydown', (e) => {
      if (e.isComposing) return;
      if (e.key === 'Enter') { e.preventDefault(); home(); }
      else if (e.key === 'Escape') { e.preventDefault(); r.draft = null; text.value = r.last; home(); draw(); }
      else if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); step(n, e.key === 'ArrowUp' ? -1 : 1); }
    });
    tick.addEventListener('click', () => send({ do: 'done', n }));
    x.addEventListener('click', () => send({ do: 'remove', n }));
    grip.addEventListener('pointerdown', (e) => lift(e, n, li, grip));
    return r;
  }
  function move(n, at) {
    // (held down, an arrow asks thirty times a second: one that has not gone yet takes the new place instead)
    const q = queue.at(-1);
    if (q && !q.sent && q.op.do === 'move' && q.op.n === n) { q.op = { do: 'move', n, at }; draw(); return; }
    send({ do: 'move', n, at });
  }
  // one place up or down (Alt and an arrow): before the one above it, or before the second below
  function step(n, by) {
    const o = laid().open, i = o.findIndex((x) => x.n === n), to = i + by;
    if (i < 0 || to < 0 || to >= o.length) return;
    move(n, by < 0 ? o[to].n : o[to + 1]?.n ?? 'end');
  }
  // by its grip: the row follows the hand, a line shows where it would land, and the list goes along at its edges
  function lift(e, n, li, grip) {
    if (e.button || drag) return;
    e.preventDefault();
    const y0 = e.clientY, top0 = el.scrollTop, others = () => [...open.children].filter((c) => c !== li);
    li.classList.add('ck-lifted');
    grip.setPointerCapture?.(e.pointerId);
    const clear = () => { li.style.transform = ''; li.classList.remove('ck-lifted'); open.classList.remove('ck-atend'); for (const c of others()) c.classList.remove('ck-before'); };
    const go = (m) => {
      const b = el.getBoundingClientRect();
      if (m.clientY < b.top + 36) el.scrollTop -= 9; else if (m.clientY > b.bottom - 36) el.scrollTop += 9;
      li.style.transform = `translateY(${m.clientY - y0 + el.scrollTop - top0}px)`;
      drag.at = landing(m.clientY, others().map((c) => { const q = c.getBoundingClientRect(); return { n: Number(c.dataset.n), mid: q.top + q.height / 2 }; }));
      for (const c of others()) c.classList.toggle('ck-before', Number(c.dataset.n) === drag.at);
      open.classList.toggle('ck-atend', drag.at === 'end');
    };
    const drop = (m) => {
      for (const [t, f] of [['pointermove', go], ['pointerup', drop], ['pointercancel', drop]]) grip.removeEventListener(t, f);
      const at = drag?.at ?? null; drag = null;
      clear();
      const next = li.nextElementSibling ? Number(li.nextElementSibling.dataset.n) : 'end';
      if (m?.type === 'pointerup' && at !== null && at !== next) move(n, at); else if (m) draw();
    };
    drag = { n, at: null, drop };
    grip.addEventListener('pointermove', go); grip.addEventListener('pointerup', drop); grip.addEventListener('pointercancel', drop);
  }

  // --- the lines not on the list yet
  function write(text) { const f = { text, going: true, why: '' }; fresh.push(f); go(f); }
  function go(f) {
    f.going = true; f.why = '';
    draw();
    send({ do: 'add', text: f.text }).then((a) => { if (a.took) fresh = fresh.filter((x) => x !== f); else f.going = false; draw(); el.contains(add) && add.scrollIntoView?.({ block: 'nearest' }); });
  }
  const freshRow = (f) => {
    const again = h('button.ck-again', { type: 'button' }, 'try again'), x = h('button.ck-x', { type: 'button', title: 'Drop it', 'aria-label': `Drop: ${f.text}` }, icon('close'));
    again.addEventListener('click', () => go(f));
    x.addEventListener('click', () => { fresh = fresh.filter((y) => y !== f); draw(); });
    return h('li.ck-item.ck-wait', h('div.ck-body', h('span.ck-said', f.text), h('span.ck-by', f.going ? 'on its way…' : f.why || 'not on the list yet')), ...(f.going ? [] : [again, x]));
  };

  // --- what is over
  const pastRow = (item) => {
    const back = h('button.ck-back', { type: 'button', title: 'Put it back at the top', 'aria-label': `Put back: ${item.text}` }, icon('back'));
    const x = h('button.ck-x', { type: 'button', title: 'Erase it for good', 'aria-label': `Erase for good: ${item.text}` }, icon('close'));
    back.addEventListener('click', () => send({ do: 'undo', n: item.n }));
    // the only thing here that cannot be taken back, so it is asked in place
    let asked = 0;
    x.addEventListener('click', () => {
      if (asked) { if (now() - asked >= ERASE_MS) send({ do: 'forget', n: item.n }); return; }
      asked = now();
      x.classList.add('ck-sure'); x.setAttribute('aria-label', `Press again to erase for good: ${item.text}`); swap(x, 'erase?');
      setTimeout(() => { asked = 0; x.classList.remove('ck-sure'); x.setAttribute('aria-label', `Erase for good: ${item.text}`); swap(x, icon('close')); }, 4000);
    });
    const who = item.who === 'ai' ? name() : 'you';
    return h('li.ck-item.ck-over' + (item.gone ? '.ck-gone' : ''), { dataset: { n: item.n } }, h('span.ck-box', { 'aria-hidden': 'true' }),
      h('div.ck-body', h('span.ck-said', item.text), h('span.ck-by', `${item.gone ? 'let go' : 'done'} by ${who}${item.was ? `. You wrote: ${item.was}` : ''}`)), back, x);
  };

  // --- drawn: the site's list, with what is on its way laid over it
  function draw() {
    const at = document.activeElement, held = !!at && el.contains(at);
    // THE VIEW STAYS WHERE IT IS: on the open ones, or, while the past is being read, on the row that is on top
    const stood = el.scrollTop - left.offsetTop, box = el.getBoundingClientRect();
    const seen = stood < -1 ? [...past.children].find((li) => li.dataset.n && li.getBoundingClientRect().bottom > box.top + 1) : null;
    const seenAt = seen ? [seen.dataset.n, seen.getBoundingClientRect().top] : null;
    const l = truth ? laid() : null;
    if (l) {
      for (const [n, r] of rows) if (!l.open.some((x) => x.n === n)) {
        // ended while you were writing in it: what you wrote is yours still
        const typed = oneLine(r.text.value);
        if (at === r.text && typed && typed !== r.last) fresh.push({ text: typed, going: false, why: `not on the list: ${name()} ended the one you were writing in` });
        if (drag?.n === n) drag.drop();
        r.gone = true; r.li.remove(); rows.delete(n);
      }
      l.open.forEach((item, i) => {
        const r = rows.get(item.n) || row(item.n);
        rows.set(item.n, r);
        const writing = document.activeElement === r.text && oneLine(r.text.value) !== r.last;
        if (!writing) r.text.value = r.draft ?? item.text;
        r.last = item.text;
        const unsent = r.draft !== null && r.draft !== item.text;
        r.tick.setAttribute('aria-label', `Done: ${item.text}`);
        r.x.setAttribute('aria-label', `Let go of: ${item.text}`);
        r.mark.textContent = unsent ? `not kept yet. The list says: ${item.text}` : item.was ? `${name()} changed this. You wrote: ${item.was}` : '';
        r.li.classList.toggle('ck-ai', item.by === 'ai');
        r.li.classList.toggle('ck-unsent', unsent);
        r.li.title = item.by === 'ai' ? `${name()} added this` : '';
        if (open.children[i] !== r.li) open.insertBefore(r.li, open.children[i] || null);
        grow(r.text);
      });
      let day = '';
      swap(past, ...l.past.flatMap((item) => {
        const d = dayOf(item.done || item.gone, now()), head = d === day ? [] : [h('li.ck-day', d)];
        day = d;
        return [...head, pastRow(item)];
      }));
    }
    swap(mine, ...fresh.map(freshRow));
    const over = l?.past.length || 0;
    up.hidden = !over; up.textContent = over === 1 ? 'One earlier, above' : `${over} earlier, above`;
    none.textContent = fault || (over ? 'Nothing left on the list.' : 'Nothing yet. Write what is to be done, in order.');
    none.hidden = !fault && (!l || l.open.length > 0 || fresh.length > 0);
    foot.textContent = note() || ''; foot.hidden = !foot.textContent;
    const same = seenAt && [...past.children].find((li) => li.dataset.n === seenAt[0]);
    if (same) el.scrollTop += same.getBoundingClientRect().top - seenAt[1];
    else el.scrollTop = left.offsetTop + Math.max(0, stood);
    // THE KEYS STAY HERE. A row that ends takes its button with it, and the focus fell to the page, where kode reads the
    // next Enter as a yes to the coder's card and the next Escape as a stop.
    if (held && !(el.contains(at) && document.activeElement === at)) { if (el.contains(at)) at.focus({ preventScroll: true }); else home(); }
  }

  up.addEventListener('click', () => el.scrollTo?.({ top: Math.max(0, left.offsetTop - el.clientHeight * 0.8), behavior: 'smooth' }));
  add.addEventListener('input', () => grow(add));
  add.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    if (e.key === 'Escape') { e.preventDefault(); home(); }
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const text = oneLine(add.value);
    if (!text) return;
    add.value = ''; grow(add);
    write(text);
  });
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape' && e.target === el) { e.preventDefault(); close(); } });

  // opened: only what is left is in sight, however long the past above it is; what is known already is shown while the site is asked
  const show = async () => { draw(); el.scrollTop = left.offsetTop; await turn(read); draw(); };
  // the presence changed it (its tool, code-view.js): the list as the site gave it
  const take = (l) => { hold(l); draw(); };
  return { el, show, take, get list() { return truth; } };
}
