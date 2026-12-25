// NOTIFICATIONS (notices.mjs, src/notice-words.mjs, src/code/away.mjs): what one may hold, how it is kept, how it is
// said, and when kode's page sends one.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const DIR = mkdtempSync(join(tmpdir(), 'y3k-notices-'));
process.env.DATA_DIR = DIR;   // (the site's own store is made when the file is read: it must not look at a real one)
const { createNotices, KEEP, LASTS, A_DAY, SAME_MS, TELLS_A_DAY } = await import('../notices.mjs');
const { checkTell, TELL_BOUNDS } = await import('../code-handoff.mjs');
const { tidy, sayOf, fromOf, inKode, clock, plain, KINDS, FROM_PAGE, WHERE_MAX, TEXT_MAX, KODE_TELLS, kodeTells, setKodeTells, FROM_CODER, CODER_TELLS, coderTells, setCoderTells } = await import('../src/notice-words.mjs');
const { createAway, ASK_MS, IDLE_MS } = await import('../src/code/away.mjs');

const ROOT = new URL('../', import.meta.url);
const read = (f) => readFileSync(new URL(f, ROOT), 'utf8');
let passed = 0; const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ok  ' + name); };
const T0 = new Date(2026, 11, 24, 18, 41).getTime();   // (this computer's own clock, as a reader's would be)
const RLO = String.fromCodePoint(0x202e), ZW = String.fromCodePoint(0x200b);

// --- what one may hold -----------------------------------------------------------------------------------------------
await ok('a notice from kode is a kind and a few facts: there is no field a conversation\'s words could travel in', () => {
  assert.deepEqual(tidy('kode.ask', { where: 'p-vs-np', text: 'WORDS OF THE CONVERSATION', said: 'x', title: 'y', kind: 'word' }), { where: 'p-vs-np' });
  assert.deepEqual(tidy('kode.limit', { where: 'a', until: T0, auto: true, why: 'errors' }), { where: 'a', until: T0, auto: true });
  assert.deepEqual(tidy('kode.done', { ok: false, where: 7 }), { where: '7', ok: false });
  assert.deepEqual(tidy('kode.done', { ok: 'no' }), {});
  for (const k of FROM_PAGE) assert.ok(!KINDS[k].includes('text') && !KINDS[k].includes('name'), k + ' could carry words');
  assert.deepEqual(FROM_PAGE.slice().sort(), Object.keys(KINDS).filter((k) => k !== 'word' && k !== 'kode.tell').sort());
  assert.deepEqual(FROM_CODER, ['kode.tell']); assert.ok(!FROM_PAGE.includes('kode.tell'), 'a page could add the coder\'s words by itself');
});
await ok('what is not a notice is refused, and a fact that is not one is dropped', () => {
  for (const k of ['kode.other', 'constructor', '__proto__', '', null, 7]) assert.equal(tidy(k, {}), null);
  for (const f of [null, 'x', 7]) assert.equal(tidy('kode.ask', f), null);
  assert.equal(tidy('kode.paused', { why: 'because' }), null);
  assert.deepEqual(tidy('kode.paused', { why: 'ended' }), { why: 'ended' });
  assert.deepEqual(tidy('kode.net', { until: 5 }), {});               // not a time
  assert.deepEqual(tidy('kode.net', { until: '1798000000000' }), {}); // nor a string
  assert.deepEqual(tidy('kode.slept', { from: T0, to: T0 - 1 }), {});   // its two times, or neither
  assert.deepEqual(tidy('kode.slept', { from: T0 }), {});
  assert.deepEqual(tidy('kode.slept', { from: T0, to: T0 + 60000.4 }), { from: T0, to: T0 + 60000 });
  assert.equal(tidy('word', { name: 'Nova' }), null);                 // a word with no words
});
await ok('a folder\'s name is one short line of plain characters', () => {
  assert.equal(plain(`a${RLO}b${ZW}\n\tc   d`, 60), 'a b c d');
  assert.equal(tidy('kode.ask', { where: 'x'.repeat(200) }).where.length, WHERE_MAX);
  assert.equal(tidy('word', { text: 'y'.repeat(999) }).text.length, TEXT_MAX);
  assert.deepEqual(tidy('kode.ask', { where: ` ${RLO} ` }), {});
  const HIDDEN = new RegExp('[' + [[0x202a, 0x202e], [0x2066, 0x2069], [0x200b, 0x200f]].map(([a, b]) => String.fromCodePoint(a) + '-' + String.fromCodePoint(b)).join('') + ']');
  for (const f of ['src/notice-words.mjs', 'notices.mjs', 'src/notices.js', 'src/code/away.mjs', 'test/notices.test.mjs']) assert.ok(!HIDDEN.test(read(f)), f + ' holds a hidden character');
});

// --- how it is kept --------------------------------------------------------------------------------------------------
let now = T0;
const FILE = join(DIR, 'n.json');
const make = () => createNotices({ file: FILE, now: () => now });
await ok('an account\'s notices are its own: newest first, counted until seen, kept across a restart', () => {
  const s = make();
  const a = s.add('u-wren', 'kode.ask', { where: 'p-vs-np' }, { page: true });
  assert.match(a.id, /^[A-Za-z0-9_-]{12}$/); assert.equal(a.t, T0);
  now += 60000; s.add('u-wren', 'kode.done', { where: 'p-vs-np' }, { page: true });
  s.add('u-moss', 'kode.ask', { where: 'NOT-YOURS' }, { page: true });
  assert.deepEqual(s.list('u-wren').map((n) => n.kind), ['kode.done', 'kode.ask']);
  assert.equal(s.unread('u-wren'), 2); assert.equal(s.unread('u-moss'), 1); assert.equal(s.unread('u-nobody'), 0);
  assert.ok(!JSON.stringify(s.list('u-wren')).includes('NOT-YOURS'));
  assert.equal(statSync(FILE).mode & 0o777, 0o600);
  const again = make();
  assert.deepEqual(again.list('u-wren'), s.list('u-wren'));
  s.list('u-wren')[0].kind = 'changed'; assert.equal(s.list('u-wren')[0].kind, 'kode.done');   // a copy is given, not the store's own
});
await ok('seen up to a moment, one removed, all cleared', () => {
  const s = make();
  assert.equal(s.seen('u-wren', T0), 1);
  assert.deepEqual(s.list('u-wren').map((n) => !!n.seen), [false, true]);
  assert.equal(s.unread('u-wren'), 1);
  assert.equal(s.seen('u-wren'), 1); assert.equal(s.seen('u-wren'), 0); assert.equal(s.unread('u-wren'), 0);
  const id = s.list('u-wren')[0].id;
  assert.equal(s.remove('u-wren', 'no-such'), false); assert.equal(s.remove('u-moss', id), false);
  assert.equal(s.remove('u-wren', id), true); assert.equal(s.list('u-wren').length, 1);
  assert.equal(s.clear('u-wren'), true); assert.deepEqual(s.list('u-wren'), []); assert.equal(s.unread('u-moss'), 1);
});
await ok('a page may add only what kode\'s page sees; a word is the site\'s own to add', () => {
  const s = make();
  assert.equal(s.add('u-wren', 'word', { text: 'I was thinking of you.' }, { page: true }), null);
  assert.equal(s.add('u-wren', 'kode.other', {}, { page: true }), null);
  for (const u of ['', null, undefined, 7, '__proto__']) assert.equal(s.add(u, 'kode.ask', {}), null);
  const w = s.add('u-wren', 'word', { text: 'I was thinking of you.', name: 'Nova', foreign: true });
  assert.deepEqual([w.text, w.name, w.foreign], ['I was thinking of you.', 'Nova', true]);
  s.clear('u-wren');
});
await ok('the same thing said again within ten minutes is the same notice, with its newest facts', () => {
  const s = make();
  const a = s.add('u-wren', 'kode.limit', { where: 'p', until: T0 + 3600000 }, { page: true });
  now += SAME_MS - 1;
  const b = s.add('u-wren', 'kode.limit', { where: 'p', until: T0 + 7200000, auto: true }, { page: true });
  assert.deepEqual([b.id, b.t, b.until, b.auto], [a.id, a.t, T0 + 7200000, true]);
  assert.equal(s.list('u-wren').length, 1);
  s.add('u-wren', 'kode.limit', { where: 'another folder' }, { page: true });   // another folder is another notice
  s.add('u-wren', 'kode.ask', { where: 'p' }, { page: true });                  // and another kind
  assert.equal(s.list('u-wren').length, 3);
  now += 2;
  s.add('u-wren', 'kode.limit', { where: 'p' }, { page: true });                // and so is one after the ten minutes
  assert.equal(s.list('u-wren').length, 4);
  s.seen('u-wren'); s.add('u-wren', 'kode.limit', { where: 'p' }, { page: true });   // and one after they looked
  assert.equal(s.list('u-wren').length, 5); assert.equal(s.unread('u-wren'), 1);
  s.clear('u-wren');
});
await ok('bounded: the newest hundred, a month, and so many a day from a page', () => {
  const s = make();
  for (let i = 0; i < KEEP + 5; i++) { now += SAME_MS + 1; s.add('u-wren', 'kode.done', { where: 'f' + i }); }
  assert.equal(s.list('u-wren').length, KEEP); assert.equal(s.list('u-wren')[0].where, 'f' + (KEEP + 4)); assert.equal(s.list('u-wren').at(-1).where, 'f5');
  s.clear('u-wren');
  s.add('u-wren', 'kode.ask', { where: 'old' }); now += LASTS - 5; s.add('u-wren', 'kode.ask', { where: 'new' });
  now += 10; assert.deepEqual(s.list('u-wren').map((n) => n.where), ['new']);
  now += LASTS + 1; assert.deepEqual(s.list('u-wren'), []); assert.equal(s.unread('u-wren'), 0);
  now = Math.ceil(now / 86400000) * 86400000;   // the start of a day
  let kept = 0;
  for (let i = 0; i < A_DAY + 20; i++) if (s.add('u-wren', 'kode.ask', { where: 'w' + i }, { page: true })) kept += 1;
  assert.equal(kept, A_DAY);
  assert.ok(s.add('u-moss', 'kode.ask', {}, { page: true }), 'one account\'s day is not another\'s');
  assert.ok(s.add('u-wren', 'kode.ask', { where: 'the site itself' }), 'the site\'s own are not counted as a page\'s');
  now += 86400000; assert.ok(s.add('u-wren', 'kode.ask', { where: 'tomorrow' }, { page: true }));
  s.forget('u-wren'); assert.deepEqual(s.list('u-wren'), []); assert.equal(make().unread('u-wren'), 0); assert.ok(make().unread('u-moss') > 0);
});

// --- the coder's own line ----------------------------------------------------------------------------------------------
await ok('the coder\'s own line has one way in, a few a day, and is said as it was written', () => {
  now = Math.ceil(now / 86400000) * 86400000 + 86400000;   // the start of a day nobody has used
  const s = make(); s.clear('u-wren');
  const line = 'The release is ready to land. Shall I queue it for tonight, or wait for you?';
  assert.equal(s.add('u-wren', 'kode.tell', { text: line }, { page: true }), null, 'a page added the coder\'s words by itself');
  assert.equal(s.add('u-wren', 'kode.tell', { text: line }), null, 'the site\'s general way in took the coder\'s words');
  const r = s.tell('u-wren', line, 'p-vs-np');
  assert.equal(r.ok, true); assert.deepEqual([r.notice.kind, r.notice.text, r.notice.where], ['kode.tell', line, 'p-vs-np']);
  assert.deepEqual([sayOf(r.notice, now), fromOf(r.notice), inKode(r.notice)], [line, 'kode · p-vs-np', true]);
  assert.deepEqual(s.tell('u-wren', '   ', 'p'), { ok: false, why: 'empty' }); assert.deepEqual(s.tell('', line), { ok: false, why: 'empty' });
  assert.equal(s.tell('u-wren', line, 'p-vs-np').notice.id, r.notice.id, 'said twice within ten minutes, kept once');
  assert.equal(s.list('u-wren').length, 1);
  let kept = 2;   // (the two above count: each is a write)
  for (let i = 0; i < TELLS_A_DAY + 5; i++) if (s.tell('u-wren', `line number ${i} of the day`, 'p').ok) kept += 1;
  assert.equal(kept, TELLS_A_DAY); assert.deepEqual(s.tell('u-wren', 'one more for today', 'p'), { ok: false, why: 'cap' });
  assert.equal(s.tell('u-moss', 'theirs is their own day', 'p').ok, true);
  now += 86400000; assert.equal(s.tell('u-wren', 'tomorrow is another day', 'p').ok, true);
  s.clear('u-wren'); s.clear('u-moss');
});
await ok('a line for them is a sentence, with no key, no password and no path in it', () => {
  assert.deepEqual(checkTell('  The tests   pass:\nshall I land it?  '), { text: 'The tests pass: shall I land it?' });
  assert.equal(checkTell('ok').why, 'too short'); assert.equal(checkTell('').why, 'too short'); assert.equal(checkTell(null).why, 'too short');
  assert.equal(checkTell('x'.repeat(TELL_BOUNDS[1]) ).text.length, TELL_BOUNDS[1]); assert.equal(checkTell('y '.repeat(TELL_BOUNDS[1])).why, 'too long');
  assert.equal(checkTell('The key is sk-ant-' + 'a1B2'.repeat(12) + ' if you need it').why, 'looks like a secret');
  assert.equal(checkTell('I left the notes in /Users/someone/notes.md for you').why, 'a path');
  assert.equal(checkTell('It is in ~/work/plan.md, have a look').why, 'a path');
  // the switch for it is its own, off until they turn it on
  const kept = new Map(), store = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
  assert.equal(coderTells(store), false); setKodeTells(true, store); assert.equal(coderTells(store), false, 'the first switch turned on the second');
  assert.equal(setCoderTells(true, store), true); assert.equal(kept.get(CODER_TELLS), 'on'); assert.equal(coderTells(store), true);
  setCoderTells(false, store); assert.equal(coderTells(store), false); assert.equal(kodeTells(store), true); assert.notEqual(CODER_TELLS, KODE_TELLS);
});

// --- how it is said --------------------------------------------------------------------------------------------------
await ok('every kind has its sentence, in the reader\'s own clock', () => {
  const at = new Date(2026, 11, 24, 0, 7).getTime(), later = new Date(2026, 11, 24, 1, 0).getTime();
  const say = (kind, f = {}) => sayOf({ kind, t: at, ...f }, T0);
  assert.equal(say('kode.ask'), 'The coder is waiting for your answer.');
  assert.equal(say('kode.limit', { until: later, auto: true }), 'The work reached your plan\'s limit. Keep going carries on at 1:00 AM.');
  assert.equal(say('kode.limit', { until: later }), 'The work reached your plan\'s limit, which lifts at 1:00 AM.');
  assert.equal(say('kode.limit'), 'The work reached your plan\'s limit.');
  assert.match(say('kode.paused', { why: 'errors' }), /three turns of its own failed/);
  assert.match(say('kode.paused', { why: 'ended' }), /could not be picked up/);
  assert.equal(say('kode.net', { until: later }), 'The connection dropped. Keep going tries again at 1:00 AM.');
  assert.match(say('kode.done'), /finished its turn/); assert.match(say('kode.done', { ok: false }), /ended with an error/);
  assert.equal(say('kode.slept', { from: at, to: later }), 'Your computer slept from 12:07 AM to 1:00 AM. The work waited.');
  assert.equal(say('kode.slept'), 'Your computer slept while there was work to do. The work waited.');
  assert.equal(say('word', { text: 'Come and see.' }), 'Come and see.');
  for (const k of Object.keys(KINDS)) assert.ok(sayOf({ kind: k, t: at, from: at, to: later, text: 'x' }, T0), k + ' has no sentence');
  assert.equal(sayOf({ kind: 'kode.other' }), ''); assert.equal(sayOf(null), '');
  assert.deepEqual([fromOf({ kind: 'kode.ask', where: 'p-vs-np' }), fromOf({ kind: 'kode.slept' }), fromOf({ kind: 'word', name: 'Nova' }), fromOf({ kind: 'word' })], ['kode · p-vs-np', 'kode', 'Nova', 'your AI']);
  assert.ok(inKode({ kind: 'kode.ask' })); assert.ok(!inKode({ kind: 'word' }));
});
await ok('a time is short today, has its day this week, and its date before that', () => {
  assert.equal(clock(T0, T0), '6:41 PM');
  assert.equal(clock(new Date(2026, 11, 24, 0, 0).getTime(), T0), '12:00 AM'); assert.equal(clock(new Date(2026, 11, 24, 12, 5).getTime(), T0), '12:05 PM');
  assert.equal(clock(new Date(2026, 11, 22, 9, 3).getTime(), T0), 'Tue 9:03 AM');
  assert.equal(clock(new Date(2026, 11, 3, 21, 30).getTime(), T0), 'Dec 3, 9:30 PM');
});

// --- when kode's page sends one ----------------------------------------------------------------------------------------
// One page: its clock, whether it is shown, what it posts.
function page({ hidden = false } = {}) {
  const sent = []; let t = T0, timers = [];
  const away = createAway({
    now: () => t, hidden: () => p.hidden, post: (kind, facts) => { sent.push({ kind, ...facts }); },
    later: (fn, ms) => { const x = { fn, at: t + ms }; timers.push(x); return x; }, never: (x) => { timers = timers.filter((y) => y !== x); },
  });
  const p = { hidden, sent, away, pass(ms) { t += ms; for (const x of timers.filter((y) => y.at <= t)) { timers = timers.filter((y) => y !== x); x.fn(); } } };
  return p;
}
const S = (over = {}) => ({ where: 'p-vs-np', waiting: false, keep: null, hands: false, ...over });
await ok('a coder left waiting is told once it has waited a minute, and only while they are away', () => {
  const p = page({ hidden: true });
  p.away.heard({ type: 'permission.request' }, S({ waiting: true }));
  p.pass(ASK_MS - 1); assert.deepEqual(p.sent, []);
  p.pass(1); assert.deepEqual(p.sent, [{ kind: 'kode.ask', where: 'p-vs-np' }]);
  p.away.heard({ type: 'question.request' }, S({ waiting: true })); p.pass(ASK_MS * 3);
  assert.equal(p.sent.length, 1, 'one waiting, told once');
  // answered before the minute: nothing
  const q = page({ hidden: true });
  q.away.heard({ type: 'permission.request' }, S({ waiting: true })); q.pass(ASK_MS / 2);
  q.away.heard({ type: 'permission.resolved' }, S({ waiting: false })); q.pass(ASK_MS * 2);
  assert.deepEqual(q.sent, []);
  // and they are here, looking: nothing
  const r = page({ hidden: false });
  r.away.touched(); r.away.heard({ type: 'permission.request' }, S({ waiting: true })); r.pass(ASK_MS);
  assert.deepEqual(r.sent, []);
  // ...and then they leave it, shown and untouched (the app's window, nobody at it), and it still waits: told then, once
  r.pass(IDLE_MS); assert.deepEqual(r.sent, [{ kind: 'kode.ask', where: 'p-vs-np' }]);
  r.pass(ASK_MS * 5); assert.equal(r.sent.length, 1);
  // answered, and another one waits: that is another
  r.away.heard({ type: 'permission.resolved' }, S({ waiting: false }));
  r.away.heard({ type: 'permission.request' }, S({ waiting: true, where: 'other' })); r.pass(ASK_MS);
  assert.deepEqual(r.sent[1], { kind: 'kode.ask', where: 'other' });
});
await ok('the plan\'s limit, a dropped connection and a pause of keep going are told as they begin, once each', () => {
  const p = page({ hidden: true });
  const lim = { on: true, waiting: { reason: 'limit', until: T0 + 3600000 } };
  p.away.heard({ type: 'keep.changed' }, S({ keep: lim })); p.away.heard({ type: 'keep.changed' }, S({ keep: lim }));
  assert.deepEqual(p.sent, [{ kind: 'kode.limit', where: 'p-vs-np', until: T0 + 3600000, auto: true }]);
  p.away.heard({ type: 'keep.changed' }, S({ keep: { on: true, waiting: { reason: 'net', until: T0 + 60000 } } }));
  p.away.heard({ type: 'keep.changed' }, S({ keep: { on: true, waiting: { reason: 'net', until: T0 + 120000 } } }));
  assert.deepEqual(p.sent.slice(1), [{ kind: 'kode.net', where: 'p-vs-np', until: T0 + 60000 }]);
  p.away.heard({ type: 'keep.changed' }, S({ keep: { on: true, paused: 'errors' } }));
  p.away.heard({ type: 'keep.changed' }, S({ keep: { on: true, paused: 'stopped' } }));   // their own stop: they know
  p.away.heard({ type: 'keep.changed' }, S({ keep: { on: true, paused: 'ended' } }));
  assert.deepEqual(p.sent.slice(2), [{ kind: 'kode.paused', where: 'p-vs-np', why: 'errors' }, { kind: 'kode.paused', where: 'p-vs-np', why: 'ended' }]);
  p.away.heard({ type: 'keep.changed' }, S({ keep: { on: true, waiting: { reason: 'idle', until: T0 } } }));
  assert.equal(p.sent.length, 4, 'choosing what to do next is not news');
});
await ok('a turn that ends is told only when nothing carries on by itself; a sleep is told with its times', () => {
  const p = page({ hidden: true });
  p.away.heard({ type: 'turn.ended', status: 'success' }, S({ keep: { on: true } }));
  assert.deepEqual(p.sent, []);
  p.away.heard({ type: 'turn.ended', status: 'success' }, S());
  p.away.heard({ type: 'turn.ended', status: 'error' }, S({ where: 'other' }));
  assert.deepEqual(p.sent, [{ kind: 'kode.done', where: 'p-vs-np' }, { kind: 'kode.done', where: 'other', ok: false }]);
  p.away.heard({ type: 'turn.ended', status: 'success' }, S({ waiting: true }));   // it ended on a question: that is told as one
  assert.equal(p.sent.length, 2);
  p.away.heard({ type: 'notice', code: 'slept', from: T0 - 7200000, to: T0 - 60000 }, S());
  assert.deepEqual(p.sent[2], { kind: 'kode.slept', from: T0 - 7200000, to: T0 - 60000 });
  p.away.heard({ type: 'notice', code: 'slept' }, S()); p.away.heard({ type: 'notice', code: 'other', from: 1, to: 2 }, S());
  assert.deepEqual(p.sent.slice(3), [{ kind: 'kode.slept' }], 'an engine that does not say when is told without times; another notice is not told');
  // refused by the plan's limit with nothing to carry on: said as that, and its turn's end is not said again
  const q = page({ hidden: true });
  q.away.heard({ type: 'turn.started' }, S());
  q.away.heard({ type: 'usage.limits', status: 'rejected' }, S()); q.away.heard({ type: 'usage.limits', status: 'rejected' }, S());
  q.away.heard({ type: 'turn.ended', status: 'error' }, S());
  assert.deepEqual(q.sent, [{ kind: 'kode.limit', where: 'p-vs-np' }]);
  q.away.heard({ type: 'usage.limits', status: 'rejected' }, S({ keep: { on: true } }));   // keep going says its own, with the time
  q.away.heard({ type: 'usage.limits', status: null }, S());                               // (a reading of the windows is not a refusal)
  assert.equal(q.sent.length, 1);
});
await ok('nothing is told of what was played back, of the hands, or while they are here', () => {
  const p = page({ hidden: true });
  p.away.heard({ type: 'turn.ended', status: 'success' }, S(), { late: true });
  p.away.heard({ type: 'keep.changed' }, S({ keep: { on: true, paused: 'errors' } }), { late: true });
  p.away.heard({ type: 'turn.ended', status: 'success' }, S({ hands: true }));
  p.away.heard({ type: 'permission.request' }, S({ waiting: true, hands: true })); p.pass(ASK_MS * 2);
  assert.deepEqual(p.sent, []);
  const q = page({ hidden: false });
  q.away.touched();
  q.away.heard({ type: 'turn.ended', status: 'success' }, S());
  q.away.heard({ type: 'keep.changed' }, S({ keep: { on: true, waiting: { reason: 'limit', until: T0 + 5 } } }));
  assert.deepEqual(q.sent, []);
  // (what was not told because they were here is not told later either: they saw it)
  q.hidden = true; q.away.heard({ type: 'keep.changed' }, S({ keep: { on: true, waiting: { reason: 'limit', until: T0 + 5 } } }));
  assert.deepEqual(q.sent, []);
});

await ok('kode tells nothing until its person turns it on, in the browser kode runs in', () => {
  const kept = new Map(), store = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
  assert.equal(kodeTells(store), false);
  assert.equal(setKodeTells(true, store), true); assert.equal(kept.get(KODE_TELLS), 'on'); assert.equal(kodeTells(store), true);
  assert.equal(setKodeTells(false, store), true); assert.equal(kept.has(KODE_TELLS), false); assert.equal(kodeTells(store), false);
  kept.set(KODE_TELLS, 'yes'); assert.equal(kodeTells(store), false, 'only its own word turns it on');
  const broken = { getItem() { throw new Error('no storage'); }, setItem() { throw new Error('no storage'); } };
  assert.equal(kodeTells(broken), false); assert.equal(setKodeTells(true, broken), false); assert.equal(kodeTells(null), false);
  // kode's page asks it before every one, and sends through the one road; the engine has no part in it
  const view = read('src/code/code-view.js');
  assert.match(view, /const away = createAway\(\{ post: \(kind, facts\) => \{ if \(kodeTells\(\)\) link\?\.notice\?\.\(kind, facts\); \} \}\);/);
  assert.equal(view.split('link?.notice?.(').length - 1, 1); assert.match(view, /\n    tellAway\(e, late\);\n/);
  const main = read('src/main.js'), at = main.indexOf('async notice(kind, facts = {})'), road = main.slice(at, main.indexOf('async list(', at));
  assert.ok(at > 0 && /body: JSON\.stringify\(\{ \.\.\.facts, as: account\.id, do: 'add', kind \}\)/.test(road), 'the page names its account, its kind and nothing over the facts');
  for (const f of ['engine.mjs', 'orb.mjs', 'keep.mjs', 'awake.mjs']) assert.ok(!/api\/notices/.test(read('y3k-code/' + f)), f + ' tells the site');
  // the switch says what it sends, and the terms say the same
  const page = read('src/notices.js'), terms = /<li id="terms-notices">.*?<\/li>/s.exec(read('legal.html'))?.[0] || '';
  assert.match(page, /terms\.href = '\/legal\.html#terms-notices'/); assert.match(page, /input\.checked = on\(\);/);
  assert.match(page, /aSwitch\(\{ id: 'nt-kode-on', name: 'Let kode on this computer tell you here', on: kodeTells, set: setKodeTells,/);
  assert.match(page, /aSwitch\(\{ id: 'nt-coder-on', name: 'Let the coder write to you here', on: coderTells, set: setCoderTells,/);
  for (const w of ['Let the coder write to you here', 'is separate and off until you turn it on too', 'up to 280 characters, at most twenty a day', 'a key, a password or a place on your disk is refused']) assert.ok(terms.includes(w), 'the terms do not say of the coder\'s line: ' + w);
  for (const w of ['kode sends nothing there until you turn on', 'the same switch turns it off', 'It never sends a word of a conversation', 'with the name of the folder and the time', 'gone with your account']) assert.ok(terms.includes(w), 'the terms do not say: ' + w);
});

// --- the door, as it is written ----------------------------------------------------------------------------------------
await ok('the door is its person\'s alone, says whose page asked, and lets a page add only as a page', () => {
  const s = read('server.mjs'), at = s.indexOf("reqPath === '/api/notices'"), r = s.slice(at, s.indexOf("reqPath === '/api/hours'", at));
  assert.ok(at > 0 && r.length < 4500);
  const o = ['sessionUser(req)', "return json(401, { error: 'sign in' })", 'forAnother(req, body?.as)', 'body?.as == null', "'Cache-Control': 'private, no-store'", 'notices.list(user.id)'].map((x) => r.indexOf(x));
  assert.ok(o.every((n, i) => n > 0 && (!i || n > o[i - 1])), 'the door\'s order: ' + o);
  assert.match(r, /notices\.add\(user\.id, body\.kind, body, \{ page: true \}\)/);
  assert.equal(r.split('notices.add(').length - 1, 1);
  assert.ok(!/presence|handle/.test(r.replace(/\/\/.*$/gm, '')), 'the door takes nobody\'s name from the page');
  // the one kind with words is added by the site, for the presence's owner, from the line it already keeps
  assert.match(s, /if \(out\.tell && \(away \|\| aloneExtra\)\) noteWord\(presence\);/);
  assert.match(s, /function noteWord\(presence\) \{\n  const kept = left\.waiting\(presence\.id\);\n  if \(kept && Date\.now\(\) - kept\.t < 10_000\) notices\.add\(presence\.ownerUid, 'word', \{ text: kept\.text, name: presence\.name, foreign: kept\.foreign === true \}\);\n\}/);
  assert.equal(s.split("notices.add(").length - 1, 2, 'two roads in: a page\'s own, and the site\'s for a word');
  assert.match(s, /forgetNotices\(uid\);/);
  assert.match(read('hull.mjs'), /'\.notices\.json'/);
  // the coder's own line: only where kode is open to them, vetted, then kept through its own way in
  const t = ['body.do === \'tell\'', 'if (!codeOpenTo(user)) return jsonNS(404', 'const c = checkTell(body.text);', 'if (c.error) return jsonNS(400', 'notices.tell(user.id, c.text, body.where)'].map((x) => r.indexOf(x));
  assert.ok(t.every((n, i) => n > 0 && (!i || n > t[i - 1])), 'the coder\'s door, in order: ' + t);
  const link = read('src/main.js'), la = link.indexOf('async tell(text, where = \'\')'), lr = link.slice(la, link.indexOf('async notice(kind', la));
  const lo = ['if (!account) return', 'if (!coderTells()) return { ok: false, why: \'off\' }', 'fetch(\'/api/notices\'', 'body: JSON.stringify({ as: account.id, do: \'tell\', text, where })'].map((x) => lr.indexOf(x));
  assert.ok(la > 0 && lo.every((n, i) => n > 0 && (!i || n > lo[i - 1])), 'the page asks its person\'s switch before it sends the coder\'s line: ' + lo);
  assert.match(read('my-copy.mjs'), /'\.notices\.json': \['notifications', \(d, me\) => own\(d, me\.uid\)\]/);
});

rmSync(DIR, { recursive: true, force: true });
console.log(`\n${passed} checks passed.`);
