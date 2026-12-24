// The checklist (checklist.mjs): what is planned, in order, edited by both.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const DATA = mkdtempSync(join(tmpdir(), 'y3k-checklist-'));
process.env.DATA_DIR = DATA;
const { changeList, listFor, listAsText, forget } = await import('../checklist.mjs');
const { change, listText, itemText, OPEN_MAX, PAST_MAX, TEXT_MAX } = await import('../src/checklist-ops.mjs');

let n = 0;
const row = async (name, f) => { await f(); n++; console.log(`  ✓ ${name}`); };
const T = 1_800_000_000_000;
const texts = (l) => l.open.map((x) => x.text);
const run = (ops, from = { next: 1, v: 0, open: [], past: [] }) => ops.reduce((l, [op, who = 'you', t = T]) => {
  const r = change(l, op, who, t);
  assert.equal(r.ok, true, `${op.do}: ${r.why}`);
  return r.list;
}, from);
const three = () => run([[{ do: 'add', text: 'one' }], [{ do: 'add', text: 'two' }, 'ai'], [{ do: 'add', text: 'three' }]]);

try {
  await row('an item goes to the end, to the top or before another, and keeps its number for good', () => {
    let l = run([[{ do: 'add', text: '  a   b ' }], [{ do: 'add', text: 'top', at: 'top' }, 'ai'], [{ do: 'add', text: 'mid', at: 1 }], [{ do: 'add', text: 'last', at: 'end' }]]);
    assert.deepEqual(texts(l), ['top', 'mid', 'a b', 'last']);
    assert.deepEqual(l.open.map((x) => x.n), [2, 3, 1, 4]);
    assert.deepEqual(l.open[0], { n: 2, text: 'top', by: 'ai', t: T });
    l = run([[{ do: 'done', n: 4 }], [{ do: 'add', text: 'new' }]], l);
    assert.equal(l.open.at(-1).n, 5, 'a number is never given twice');
    assert.equal(l.v, 6);
  });
  await row('what is done goes to the past with its day and who did it, and comes back to the top', () => {
    const l = run([[{ do: 'done', n: 2 }, 'ai', T + 5]], three());
    assert.deepEqual(texts(l), ['one', 'three']);
    assert.deepEqual(l.past, [{ n: 2, text: 'two', by: 'ai', t: T, done: T + 5, who: 'ai' }]);
    const back = run([[{ do: 'undo', n: 2 }]], l);
    assert.deepEqual(back.open[0], { n: 2, text: 'two', by: 'ai', t: T });
    assert.deepEqual(back.past, []);
  });
  await row('what one lets go of is kept in the past, and only the person erases it', () => {
    const l = run([[{ do: 'remove', n: 1 }, 'ai', T + 9]], three());
    assert.deepEqual(l.past, [{ n: 1, text: 'one', by: 'you', t: T, gone: T + 9, who: 'ai' }]);
    assert.deepEqual(change(l, { do: 'forget', n: 1 }, 'ai'), { ok: false, why: 'yours' });
    assert.deepEqual(run([[{ do: 'forget', n: 1 }]], l).past, []);
    assert.deepEqual(change(l, { do: 'forget', n: 2 }, 'you'), { ok: false, why: 'none' }, 'an open one is not erased');
  });
  await row('the person\'s own words are kept when the presence rewrites them', () => {
    let l = run([[{ do: 'edit', n: 1, text: 'one, better' }, 'ai'], [{ do: 'edit', n: 1, text: 'one, best' }, 'ai']], three());
    assert.equal(l.open[0].text, 'one, best');
    assert.equal(l.open[0].was, 'one', 'the first words, not the last');
    l = run([[{ do: 'edit', n: 1, text: 'mine again' }]], l);
    assert.equal(l.open[0].was, undefined);
    const own = run([[{ do: 'edit', n: 2, text: 'its own' }, 'ai']], three());
    assert.equal(own.open[1].was, undefined);
    const same = run([[{ do: 'edit', n: 1, text: 'one' }, 'ai']], three());
    assert.equal(same.open[0].was, undefined);
  });
  await row('an item moves to the top, to the end or before another; to its own place changes nothing', () => {
    assert.deepEqual(texts(run([[{ do: 'move', n: 3, at: 'top' }]], three())), ['three', 'one', 'two']);
    assert.deepEqual(texts(run([[{ do: 'move', n: 1, at: 'end' }]], three())), ['two', 'three', 'one']);
    assert.deepEqual(texts(run([[{ do: 'move', n: 1, at: 3 }]], three())), ['two', 'one', 'three']);
    assert.deepEqual(texts(run([[{ do: 'move', n: 3, at: 2 }]], three())), ['one', 'three', 'two']);
    assert.deepEqual(texts(run([[{ do: 'move', n: 2, at: 2 }]], three())), ['one', 'two', 'three']);
  });
  await row('what cannot be done says why, and leaves the list as it was', () => {
    const l = three(), before = JSON.stringify(l);
    const why = (op, who = 'you') => change(l, op, who).why;
    assert.equal(why({ do: 'add', text: '  ' }), 'empty');
    assert.equal(why({ do: 'edit', n: 1, text: '' }), 'empty');
    assert.equal(why({ do: 'add', text: 'x'.repeat(TEXT_MAX + 1) }), 'long');
    assert.equal(why({ do: 'edit', n: 1, text: 'x'.repeat(TEXT_MAX + 1) }), 'long');
    assert.equal(change(l, { do: 'add', text: '🌱'.repeat(TEXT_MAX) }, 'you').ok, true, 'counted as a person counts');
    for (const d of ['edit', 'move', 'done', 'remove', 'undo', 'forget']) assert.equal(why({ do: d, n: 99, text: 'x', at: 'top' }), 'none', d);
    assert.equal(why({ do: 'add', text: 'x', at: 99 }), 'nowhere');
    assert.equal(why({ do: 'move', n: 1, at: 99 }), 'nowhere');
    for (const op of [null, {}, { do: 'burn' }, { do: 'constructor' }]) assert.equal(why(op), 'what');
    assert.equal(JSON.stringify(l), before);
    let full = l;
    while (full.open.length < OPEN_MAX) full = change(full, { do: 'add', text: 'x' }, 'ai').list;
    assert.equal(change(full, { do: 'add', text: 'x' }, 'you').why, 'full');
    const past = { ...full, past: [{ n: 9999, text: 'old', by: 'you', t: T, done: T, who: 'you' }] };
    assert.equal(change(past, { do: 'undo', n: 9999 }, 'you').why, 'full');
  });
  await row('the past keeps the newest, up to its most', () => {
    let l = { next: 1, v: 0, open: [], past: [] };
    for (let i = 0; i < PAST_MAX + 3; i++) l = run([[{ do: 'add', text: `t${i}` }], [{ do: 'done', n: i + 1 }]], l);
    assert.equal(l.past.length, PAST_MAX);
    assert.equal(l.past[0].text, 't3');
  });
  await row('each presence has its own list, kept on the disk, and gone when it is forgotten', () => {
    assert.equal(changeList('p1', { do: 'add', text: 'mine' }, 'you', T).ok, true);
    assert.equal(changeList('p2', { do: 'add', text: 'other' }, 'ai', T).ok, true);
    assert.equal(changeList('p1', { do: 'done', n: 9 }, 'you', T).why, 'none');
    assert.equal(changeList(null, { do: 'add', text: 'x' }, 'you', T).ok, false);
    assert.deepEqual(texts(listFor('p1')), ['mine']);
    const disk = () => JSON.parse(readFileSync(join(DATA, '.checklist.json'), 'utf8'));
    assert.deepEqual(Object.keys(disk()), ['p1', 'p2']);
    const mine = listFor('p1'); mine.open.push('not kept');
    assert.equal(listFor('p1').open.length, 1, 'what is handed out is a copy');
    assert.deepEqual(listFor('toString').open, []);
    assert.equal(forget(['p1']), true);
    assert.deepEqual(Object.keys(disk()), ['p2']);
    assert.deepEqual(listFor('p1').open, []);
  });
  await row('the presence reads the open ones in order, by number, and how many did not fit', () => {
    changeList('p3', { do: 'add', text: 'first' }, 'you', T); changeList('p3', { do: 'add', text: 'second' }, 'ai', T);
    assert.equal(listAsText('p3'), '#1 first (theirs)\n#2 second');
    // too many to say whole: each is cut and none is left out, however many, and what is said never runs over
    const many = { open: Array.from({ length: OPEN_MAX }, (_, i) => ({ n: i + 900, text: 'write it down, '.repeat(6).trim(), by: i % 2 ? 'ai' : 'you' })), past: [] };
    const said = listText(many, 2900).split('\n');
    assert.deepEqual([said.length, said.join('\n').length <= 2900, said.every((l, i) => l.startsWith(`#${i + 900} writ`)), said[0].endsWith('… (theirs)')], [OPEN_MAX, true, true, true]);
    // …and one is read whole by its number, open or past
    assert.deepEqual([itemText(many, 901), itemText(many, 1)], [`#901 ${'write it down, '.repeat(6).trim()}`, '']);
    changeList('p3', { do: 'edit', n: 1, text: 'the first' }, 'ai', T); changeList('p3', { do: 'done', n: 1 }, 'ai', T);
    assert.equal(itemText(listFor('p3'), 1), '#1 the first (theirs) (they wrote: first), done by you');
    assert.equal(listAsText('nobody'), '');
  });

  await row('what the person writes over one of the presence\'s is the person\'s from then on, and kept when it is written over again', () => {
    const l = run([[{ do: 'add', text: 'tidy the css' }, 'ai'], [{ do: 'edit', n: 1, text: 'tidy the css, but leave the drawer' }], [{ do: 'edit', n: 1, text: 'tidy the css' }, 'ai']]);
    assert.deepEqual([l.open[0].by, l.open[0].was], ['you', 'tidy the css, but leave the drawer']);
    assert.equal(run([[{ do: 'add', text: 'x' }, 'ai'], [{ do: 'edit', n: 1, text: 'x' }]]).open[0].by, 'ai', 'the same words are nobody\'s change');
  });

  await row('when the past is full the presence\'s oldest makes room before anything the person wrote', () => {
    let l = run([[{ do: 'add', text: 'mine' }], [{ do: 'done', n: 1 }, 'ai']]);
    for (let i = 0; i < PAST_MAX; i++) { l = run([[{ do: 'add', text: `its ${i}` }, 'ai'], [{ do: 'done', n: l.next }, 'ai']], l); }
    assert.deepEqual([l.past.length, l.past[0].text, l.past[1].text, l.past.at(-1).text], [PAST_MAX, 'mine', 'its 1', `its ${PAST_MAX - 1}`]);
  });

  await row('a key or a password is never kept: the list goes with each conversation', () => {
    for (const who of ['you', 'ai']) assert.deepEqual(changeList('p7', { do: 'add', text: 'rotate sk-ant-api03-abcdefghijklmnopqrstuvwxyz0123456789' }, who, T), { ok: false, why: 'secret' });
    changeList('p7', { do: 'add', text: 'rotate the key' }, 'you', T);
    assert.equal(changeList('p7', { do: 'edit', n: 1, text: 'it is sk-ant-api03-abcdefghijklmnopqrstuvwxyz0123456789' }, 'ai', T).why, 'secret');
    assert.deepEqual(texts(listFor('p7')), ['rotate the key']);
  });

await row('a change the disk refused is not a change', async () => {
  const { chmodSync } = await import('node:fs');
  changeList('p9', { do: 'add', text: 'kept' }, 'you', T);
  chmodSync(DATA, 0o500);                                   // nothing can be written there
  try { assert.deepEqual(changeList('p9', { do: 'done', n: 1 }, 'ai', T), { ok: false, why: 'disk' }); } finally { chmodSync(DATA, 0o700); }
  assert.deepEqual([texts(listFor('p9')), listFor('p9').past], [['kept'], []]);
});

// ------------------------------------------------------------------ the drawer in kode (src/code/checklist.js)
console.log('\nthe drawer in kode (src/code/checklist.js):');
const { installDom } = await import('./fakes/mini-dom.mjs');
installDom();
const { createChecklist, dayOf, landing, WHY_AI } = await import('../src/code/checklist.js');
const rest = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r, 0)); };

await row('a day is named as one would, and a dragged one lands before the first whose middle is below the hand', () => {
  const now = new Date(2026, 11, 23, 9, 0).getTime();
  assert.equal(dayOf(new Date(2026, 11, 23, 0, 1).getTime(), now), 'today');
  assert.equal(dayOf(new Date(2026, 11, 22, 23, 59).getTime(), now), 'yesterday');
  assert.equal(dayOf(new Date(2026, 11, 21, 12, 0).getTime(), now), 'Mon 21 Dec');
  assert.equal(dayOf(new Date(2025, 11, 21, 12, 0).getTime(), now), 'Sun 21 Dec 2025');
  const others = [{ n: 4, mid: 10 }, { n: 7, mid: 30 }, { n: 2, mid: 50 }];
  assert.deepEqual([landing(5, others), landing(10, others), landing(29, others), landing(51, others), landing(0, [])], [4, 7, 7, 'end', 'end']);
});

// the site, as it answers (server.mjs /api/code/list), with the store's own changes. `down`: no answer. `held`: an answer
// waits until it is let go of (s.answer())
function site(items = []) {
  const s = { list: { next: 1, v: 0, open: [], past: [] }, asked: [], said: [], reads: 0, changed: 0, closed: 0, at: T, down: false, held: false, waiting: [], word: '' };
  s.make = (op, who = 'you') => { const r = change(s.list, op, who, s.at); if (r.ok) s.list = r.list; return r; };
  for (const [text, who] of items) s.make({ do: 'add', text }, who);
  s.answer = async () => { for (const go of s.waiting.splice(0)) go(); await rest(); };
  s.ask = async (op) => {
    if (op) s.asked.push(op); else s.reads += 1;
    if (s.held) await new Promise((go) => s.waiting.push(go));
    if (s.down) return null;
    if (!op) return { ok: true, list: structuredClone(s.list) };
    const r = s.make(op);
    if (s.lost) return null;                               // made, and the answer never came
    return r.ok ? { ok: true, item: r.item, list: structuredClone(s.list) } : { ok: false, why: r.why, list: structuredClone(s.list) };
  };
  s.drawer = createChecklist({ ask: s.ask, name: () => 'Orion', say: (m) => s.said.push(m), note: () => s.word, changed: () => { s.changed += 1; }, close: () => { s.closed += 1; }, now: () => s.at });
  document.body.append(s.drawer.el);
  s.q = (sel) => [...s.drawer.el.querySelectorAll(sel)];
  s.lines = () => s.q('.ck-open .ck-text');
  s.open = () => s.lines().map((t) => t.value);
  s.past = () => s.q('.ck-past .ck-said').map((t) => t.textContent);
  s.mine = () => s.q('.ck-mine .ck-item').map((li) => [li.querySelector('.ck-said').textContent, li.querySelector('.ck-by').textContent]);
  s.key = async (el, key, extra = {}) => { el.dispatch('keydown', { key, ...extra }); await rest(); };
  s.leave = async (el) => { el.blur(); el.dispatch('blur'); await rest(); };
  s.write = async (el, value) => { el.focus(); el.value = value; el.dispatch('input'); await s.leave(el); };
  s.add = async (value) => { const f = s.q('.ck-new')[0]; f.focus(); f.value = value; await s.key(f, 'Enter'); return f; };
  return s;
}

await row('what opens is what is left, in order; a line written goes to the end; a tick ends it, and it lies above', async () => {
  const s = site();
  await s.drawer.show();
  assert.equal(s.q('.ck-none')[0].textContent, 'Nothing yet. Write what is to be done, in order.');
  const f = await s.add('  make the header  red ');
  await s.add('run the tests');
  assert.deepEqual([s.open(), f.value, s.asked[0], s.mine(), s.changed], [['make the header red', 'run the tests'], '', { do: 'add', text: 'make the header red' }, [], 2]);
  assert.ok(s.q('.ck-none')[0].hidden);
  s.held = true;
  s.q('.ck-tick')[0].click();
  assert.deepEqual([s.open(), s.past()], [['run the tests'], ['make the header red']], 'it is not shown before the site has answered');
  await rest(); s.held = false; await s.answer();
  assert.deepEqual([s.open(), s.past(), s.asked.at(-1)], [['run the tests'], ['make the header red'], { do: 'done', n: 1 }]);
  assert.deepEqual([s.q('.ck-past .ck-by')[0].textContent, s.q('.ck-up')[0].textContent], ['done by you', 'One earlier, above']);
  s.q('.ck-back')[0].click(); await rest();
  assert.deepEqual([s.open(), s.past()], [['make the header red', 'run the tests'], []]);
  s.word = 'Orion has this list too.'; await s.drawer.show();
  assert.deepEqual([s.q('.ck-note')[0].textContent, s.q('.ck-note')[0].hidden], ['Orion has this list too.', false]);
});

await row('a line is changed where it stands: kept on leaving it, put back by Escape, let go of when emptied', async () => {
  const s = site([['one', 'you'], ['two', 'ai'], ['three', 'you']]);
  await s.drawer.show();
  await s.write(s.lines()[0], 'one, but red');
  assert.deepEqual(s.asked, [{ do: 'edit', n: 1, text: 'one, but red' }]);
  s.lines()[1].focus(); s.lines()[1].value = 'nonsense'; await s.key(s.lines()[1], 'Escape');
  assert.deepEqual([s.open()[1], s.asked.length], ['two', 1]);
  await s.write(s.lines()[1], 'two');                       // nothing changed, nothing asked
  s.lines()[1].focus(); s.lines()[1].value = ''; s.lines()[1].dispatch('blur'); await rest();
  assert.equal(s.asked.length, 1, 'another window came in front of a line being written anew, and it was let go of');
  await s.write(s.lines()[1], '   ');
  assert.deepEqual([s.asked.at(-1), s.open(), s.q('.ck-past .ck-by')[0].textContent], [{ do: 'remove', n: 2 }, ['one, but red', 'three'], 'let go by you']);
  // the only thing that cannot be taken back is asked in place, and the second half of a double press is no answer
  const x = s.q('.ck-past .ck-x')[0];
  x.click(); s.at += 200; x.click(); await rest();
  assert.deepEqual([s.asked.at(-1).do, x.textContent, x.getAttribute('aria-label')], ['remove', 'erase?', 'Press again to erase for good: two']);
  s.at += 400; x.click(); await rest();
  assert.deepEqual([s.asked.at(-1), s.past()], [{ do: 'forget', n: 2 }, []]);
});

await row('Alt and an arrow move it, press by press, before the site has answered the first; held down, it asks for the last place only', async () => {
  const s = site([['a', 'you'], ['b', 'you'], ['c', 'you'], ['d', 'you'], ['e', 'you']]);
  await s.drawer.show();
  s.held = true;
  const a = s.lines()[0], press = (key) => a.dispatch('keydown', { key, altKey: true });
  a.focus();
  press('ArrowDown'); await rest(); press('ArrowDown'); press('ArrowDown');
  assert.deepEqual([s.open(), document.activeElement === a], [['b', 'c', 'd', 'a', 'e'], true]);
  s.held = false; await s.answer();
  assert.deepEqual([s.open(), s.asked], [['b', 'c', 'd', 'a', 'e'], [{ do: 'move', n: 1, at: 3 }, { do: 'move', n: 1, at: 5 }]]);
  press('ArrowUp'); await rest();
  assert.deepEqual([s.asked.at(-1), s.open()], [{ do: 'move', n: 1, at: 4 }, ['b', 'c', 'a', 'd', 'e']]);
  s.lines()[0].dispatch('keydown', { key: 'ArrowUp', altKey: true }); s.lines()[4].dispatch('keydown', { key: 'ArrowDown', altKey: true }); await rest();
  assert.equal(s.asked.length, 3, 'it was moved past the edge');
  s.lines()[0].dispatch('keydown', { key: 'ArrowDown', altKey: true }); s.lines()[3].dispatch('keydown', { key: 'ArrowDown', altKey: true }); await rest();
  assert.deepEqual(s.open(), ['c', 'b', 'a', 'e', 'd'], 'one move took the place of another\'s');
});

await row('the keys stay in the list: out of it kode reads Enter as a yes to the coder\'s card, and Escape as a stop', async () => {
  const s = site([['one', 'you'], ['two', 'you']]);
  await s.drawer.show();
  const el = s.drawer.el;
  s.lines()[0].focus(); await s.key(s.lines()[0], 'Enter');
  assert.equal(document.activeElement, el, 'after Enter in a line');
  s.lines()[0].focus(); await s.key(s.lines()[0], 'Escape');
  assert.deepEqual([document.activeElement === el, s.closed], [true, 0], 'after Escape in a line');
  const box = s.q('.ck-tick')[0];
  box.focus(); box.click(); await rest();
  assert.equal(document.activeElement, el, 'the box went with its line, and the focus with it');
  await s.key(el, 'Escape', { target: el });
  assert.equal(s.closed, 1, 'Escape with nothing being written did not put the list away');
  document.body.focus();
  s.drawer.take(structuredClone(s.list));
  assert.equal(document.activeElement, document.body, 'a change of the presence\'s took the focus from elsewhere');
});

await row('the presence changes it at the same time: your words are kept beside its change, and a line you are writing stays yours', async () => {
  const s = site([['make the header red', 'you'], ['run the tests', 'you'], ['three', 'you']]);
  await s.drawer.show();
  const mine = s.lines()[1];
  mine.focus(); mine.value = 'run the tests twi';
  s.make({ do: 'edit', n: 1, text: 'make the header a warm red' }, 'ai'); s.make({ do: 'edit', n: 2, text: 'run every test' }, 'ai'); s.make({ do: 'add', text: 'push it', at: 'top' }, 'ai');
  s.drawer.take(structuredClone(s.list));
  assert.deepEqual([s.open(), document.activeElement === mine], [['push it', 'make the header a warm red', 'run the tests twi', 'three'], true], 'what was being written was taken away');
  assert.deepEqual(s.q('.ck-open .ck-item').map((li) => li.classList.contains('ck-ai')), [true, false, false, false]);
  assert.equal(s.q('.ck-open .ck-by')[1].textContent, 'Orion changed this. You wrote: make the header red');
  mine.value = 'run the tests twice'; await s.leave(mine);
  assert.deepEqual([s.asked, s.open()[2]], [[{ do: 'edit', n: 2, text: 'run the tests twice' }], 'run the tests twice']);
  // a line only stood in shows the change like any other
  s.lines()[3].focus();
  s.make({ do: 'edit', n: 3, text: 'three, in blue' }, 'ai'); s.drawer.take(structuredClone(s.list));
  assert.equal(s.lines()[3].value, 'three, in blue');
  // an older list that comes late is not drawn over a newer one
  s.drawer.take({ next: 9, v: 1, open: [], past: [] });
  assert.equal(s.open().length, 4);
  // it ends the one you are writing in: the words are yours still, to send as a line of their own
  s.lines()[3].value = 'three, and the half sentence';
  s.make({ do: 'done', n: 3 }, 'ai'); s.drawer.take(structuredClone(s.list));
  assert.deepEqual([s.open().length, s.mine()], [3, [['three, and the half sentence', 'not on the list: Orion ended the one you were writing in']]]);
  assert.equal(s.q('.ck-past .ck-by').at(-1).textContent, 'done by Orion. You wrote: three', 'what you had written there first is not said');
  s.q('.ck-again')[0].click(); await rest();
  assert.deepEqual([s.open().at(-1), s.mine()], ['three, and the half sentence', []]);
});

await row('the site does not answer: what was ticked stands again, and nothing written is lost, however many lines', async () => {
  const s = site([['one', 'you'], ['two', 'you']]);
  await s.drawer.show();
  const SILENT = 'The site did not answer. What it did not take is still here, to try again.';
  s.down = true;
  s.q('.ck-tick')[0].click(); await rest();
  assert.deepEqual([s.open(), s.past(), s.said.at(-1), s.changed], [['one', 'two'], [], SILENT, 0]);
  await s.write(s.lines()[1], 'two, twice');
  assert.deepEqual([s.open(), s.q('.ck-open .ck-by')[1].textContent, s.q('.ck-unsent').length], [['one', 'two, twice'], 'not kept yet. The list says: two', 1]);
  await s.add('three'); await s.add('four');
  assert.deepEqual(s.mine(), [['three', 'not on the list yet'], ['four', 'not on the list yet']]);
  s.down = false;
  await s.drawer.show();                                   // opened again, with the site back
  assert.deepEqual([s.open(), s.mine().length], [['one', 'two, twice'], 2], 'a fresh read wrote over them');
  await s.write(s.lines()[1], 'two, twice');               // Enter in it once more
  assert.deepEqual([s.asked.at(-1), s.q('.ck-unsent').length, s.list.open[1].text], [{ do: 'edit', n: 2, text: 'two, twice' }, 0, 'two, twice']);
  s.q('.ck-again')[0].click(); await rest(); s.q('.ck-mine .ck-x')[0].click(); await rest();
  assert.deepEqual([s.open(), s.mine()], [['one', 'two, twice', 'three'], []]);
  // made, and only the answer lost: not asked for twice, and nothing is said
  const before = s.said.length;
  s.lost = true; await s.add('five'); s.q('.ck-tick')[0].click(); await rest(); s.lost = false;
  assert.deepEqual([s.open(), s.mine(), s.said.length], [['two, twice', 'three', 'five'], [], before]);
});

await row('a change the site says no to is said, and the list is drawn as it stands', async () => {
  const s = site([['one', 'you'], ['two', 'you'], ['three', 'you']]);
  await s.drawer.show();
  s.make({ do: 'done', n: 2 }, 'ai'); s.make({ do: 'add', text: 'four' }, 'ai');
  s.lines()[2].dispatch('keydown', { key: 'ArrowUp', altKey: true }); await rest();
  assert.deepEqual([s.said, s.open(), s.past()], [['That place has moved: here is the list as it stands.'], ['one', 'three', 'four'], ['two']]);
  s.make({ do: 'done', n: 1 }, 'ai');
  s.q('.ck-tick')[0].click(); await rest();
  assert.deepEqual([s.said.at(-1), s.open()], ['That one has moved on: here is the list as it stands.', ['three', 'four']]);
  for (let i = s.list.open.length; i < OPEN_MAX; i++) s.make({ do: 'add', text: `x${i}` }, 'ai');
  await s.add('one more');
  assert.deepEqual([s.said.at(-1), s.mine()], ['A hundred are open already. Something has to end first.', [['one more', 'not on the list yet']]]);
});

await row('a list that could not be read says so, once it can be read it is there, and nothing is drawn as if it were empty', async () => {
  const s = site([['one', 'you']]);
  s.down = true;
  await s.drawer.show();
  assert.match(s.q('.ck-none')[0].textContent, /could not be read just now/);
  assert.equal(s.q('.ck-none')[0].hidden, false);
  s.down = false;
  await s.drawer.show();
  assert.deepEqual([s.open(), s.q('.ck-none')[0].hidden], [['one'], true]);
  s.q('.ck-tick')[0].click(); await rest();
  assert.equal(s.q('.ck-none')[0].textContent, 'Nothing left on the list.');
  // opened while the site is slow, what is known already is there
  s.held = true; s.make({ do: 'add', text: 'two' }, 'ai');
  const shown = s.drawer.show();
  assert.equal(s.past().length, 1);
  s.held = false; await rest(); await s.answer(); await shown;
  assert.deepEqual(s.open(), ['two']);
});

await row('one that ends while it is dragged lets go of the hand, and the next can be taken', async () => {
  const s = site([['one', 'you'], ['two', 'you']]);
  await s.drawer.show();
  const grip = () => s.q('.ck-open .ck-grip')[0], lifted = () => s.q('.ck-lifted').length;
  grip().dispatch('pointerdown', { button: 0, clientY: 0, pointerId: 1 });
  assert.equal(lifted(), 1);
  s.make({ do: 'done', n: 1 }, 'ai'); s.drawer.take(structuredClone(s.list));
  assert.deepEqual([s.open(), lifted()], [['two'], 0]);
  grip().dispatch('pointerdown', { button: 0, clientY: 0, pointerId: 1 });
  assert.equal(lifted(), 1, 'nothing can be dragged any more');
  grip().dispatch('pointerup', { type: 'pointerup', clientY: 0 }); await rest();
  assert.deepEqual([lifted(), s.asked], [0, []], 'put down where it was, and it was sent as a move');
});

await row('every reason a change is refused has its word for the presence', () => {
  for (const why of ['empty', 'long', 'full', 'none', 'nowhere', 'yours', 'what', 'disk', 'cap', 'secret']) assert.ok(WHY_AI[why], `no word for ${why}`);
});
} finally { rmSync(DATA, { recursive: true, force: true }); }
console.log(`checklist.test: ${n} checks passed`);
