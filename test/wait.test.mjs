// COMING BACK BY ITSELF (2026-12-23; src/wait.mjs, tags.mjs parseWait).
//
// Asked to come back in five minutes, a presence said yes and nothing ever
// woke it. Here: the block a reply asks with, in every way of saying how long a
// presence is likely to write, and what is never read as a length; how long is
// said back; the page's clock (one wait at a time, what is kept over a reload,
// when it may speak and when it waits, what happens when its turn does not
// reach its mind, where it stops by itself); what the site makes of what the
// page tells it; the small card; and the page's own wiring. Nothing here
// touches the network or a real clock.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseWait, stripWait, scrubTags, makeLeadStreamParser, WAIT_MIN_MS, WAIT_MAX_MS, WAIT_WHY_MAX } from '../src/tags.mjs';
import { createWaits, lengthWords, waitCue, waitNote, WAITS_IN_A_ROW, WAIT_AGAIN_MS, WAIT_SEEN_MS, WAIT_OLD_MS, WAIT_KEY } from '../src/wait.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const S = 1000, M = 60 * S, H = 60 * M;
const block = (words) => parseWait(`[calm] Back soon. <<wait: ${words}>>`);

console.log('the block (tags.mjs parseWait):');

await ok('how long, in the ways it is said, and what it is for', () => {
  const reads = [
    ['5m', 5 * M, ''],
    ['5m, ask how the tea is', 5 * M, 'ask how the tea is'],
    ['5 minutes, ask how the tea is', 5 * M, 'ask how the tea is'],
    ['5 min', 5 * M, ''],
    ['5-minute break is over', 5 * M, 'break is over'],
    ['90s then say hello', 90 * S, 'say hello'],
    ['30 seconds', 30 * S, ''],
    ['half an hour', 30 * M, ''],
    ['a minute, breathe out', M, 'breathe out'],
    ['an hour and a half, call mum', 90 * M, 'call mum'],
    ['a couple of minutes', 2 * M, ''],
    ['five minutes, “tea”', 5 * M, 'tea'],
    ['forty-five minutes: the bread', 45 * M, 'the bread'],
    ['1.5h', 90 * M, ''],
    ['1h30', 90 * M, ''],
    ['1h30 bread', 90 * M, 'bread'],
    ['1h30m, bread', 90 * M, 'bread'],
    ['1h 30m the bread', 90 * M, 'the bread'],
    ['1 hour, 30 minutes, the bread', 90 * M, 'the bread'],
    ['1 hour and 30 minutes', 90 * M, ''],
    ['5min30, x', 330 * S, 'x'],
    ['in 5 minutes to check the oven', 5 * M, 'check the oven'],
    ['about 10 minutes, look in', 10 * M, 'look in'],
    ['10', 10 * M, ''],
    ['10, tea', 10 * M, 'tea'],
    ['5: tea', 5 * M, 'tea'],
    ['5m (tea)', 5 * M, 'tea'],
    ['5m, (a) then (b)', 5 * M, '(a) then (b)'],
    ['5m, today we said "yes"', 5 * M, 'today we said "yes"'],
    ['5m, to-do list', 5 * M, 'to-do list'],
    ['5m, a <b> and > c', 5 * M, 'a <b> and > c'],
    ['5m, one\n  two', 5 * M, 'one two'],
    // a length in the reason is not more of the wait
    ['5m, 30 seconds of breathing', 5 * M, '30 seconds of breathing'],
  ];
  for (const [words, ms, why] of reads) assert.deepEqual(block(words), { ms, why }, words);
});

await ok('what holds no length is said to hold none, never guessed at', () => {
  for (const words of ['until six, dinner', 'a while', '0m', '3 months', '10 things to do', '1:30, x', '5:30 tea', '5-10 minutes', '5 to 10 minutes', '.5h',
    'two and a half hours', 'twenty five minutes', 'tea', 'soon, to see how you are']) {
    assert.deepEqual(block(words), { unread: words }, words);
  }
  assert.equal(block('until ' + 'x'.repeat(500)).unread.length, WAIT_WHY_MAX);
});

await ok('shorter and longer than a wait may be: held to the edge, and what it asked for goes beside it', () => {
  assert.deepEqual([WAIT_MIN_MS, WAIT_MAX_MS, WAIT_WHY_MAX], [5 * S, 6 * H, 200]);
  assert.deepEqual(block('2s, x'), { ms: 5 * S, why: 'x', asked: 2 * S });
  assert.deepEqual(block('9h, sleep'), { ms: 6 * H, why: 'sleep', asked: 9 * H });
  assert.deepEqual(block('1d'), { ms: 6 * H, why: '', asked: 24 * H });
  assert.deepEqual(block('5s'), { ms: 5 * S, why: '' });
  assert.deepEqual(block('6 hours'), { ms: 6 * H, why: '' });
  assert.equal(block('5m, ' + 'y'.repeat(900)).why.length, WAIT_WHY_MAX);
});

await ok('letting it go, the first block only, with no colon, and what is no wait at all', () => {
  for (const s of ['<<wait stop>>', '<<wait: stop>>', '<<wait: cancel>>', '<< Wait : Stop. >>', '<<wait off>>']) assert.deepEqual(parseWait(s), { stop: true }, s);
  assert.deepEqual(parseWait('<<wait: 5m, one>> and <<wait: 9m, two>>'), { ms: 5 * M, why: 'one' });
  assert.deepEqual(parseWait('Sure. <<wait 5m, tea>>'), { ms: 5 * M, why: 'tea' });
  for (const s of ['', null, undefined, 'wait 5m', '<<wait>>', '<<wait: >>', '<<waiting: 5m>>', '<<wait: 5m', '<<journal: wait 5m>>']) assert.equal(parseWait(s), null, JSON.stringify(s));
});

await ok('its words are never spoken, whole or cut off, and are no colour for the body', () => {
  assert.equal(stripWait('a <<wait: 5m, x>> b <<open: y>>'), 'a  b <<open: y>>');
  assert.equal(scrubTags('See you soon. <<wait: 5m, ask how the tea is>>'), 'See you soon.');
  for (const cut of ['<<wait: 5m, ask how the t', '<<wait 5m, ask how the t', '<<wait st', '<<wait stop', '<<wai']) assert.equal(scrubTags('See you soon. ' + cut), 'See you soon.', cut);
  assert.equal(scrubTags('so 1 << 4 is 16'), 'so 1 << 4 is 16');
  assert.equal(scrubTags('just wait 5m, it is brewing'), 'just wait 5m, it is brewing');
  let said = '', painted = null;
  const p = makeLeadStreamParser({ onMood() {}, onForm() {}, onText: (t) => { said += t; }, onPaint: (a) => { painted = a; } });
  for (const ch of '[calm orb] Back in five. <<wait: 5m, see whether the top: #ff0000 band is dry>>') p.push(ch);
  assert.deepEqual(p.end().wait, { ms: 5 * M, why: 'see whether the top: #ff0000 band is dry' });
  assert.equal(said.trim(), 'Back in five.');
  assert.equal(painted, null, 'its reason was read as a colour for its body');
});

console.log('the words (wait.mjs):');

await ok('how long, as it is said', () => {
  for (const [ms, words] of [[0, '0 seconds'], [S, '1 second'], [45 * S, '45 seconds'], [59_600, '1 minute'], [M, '1 minute'], [61 * S, '1 minute 1 second'], [303_400, '5 minutes 3 seconds'],
    [599_600, '10 minutes'], [12 * M + 20 * S, '12 minutes'], [12 * M + 40 * S, '13 minutes'], [H - S, '1 hour'], [H, '1 hour'], [90 * M, '1 hour 30 minutes'], [61 * M, '1 hour 1 minute'],
    [6 * H, '6 hours'], [25 * H, '25 hours'], [-5, '0 seconds'], [NaN, '0 seconds']]) assert.equal(lengthWords(ms), words, String(ms));
});

const W = (over = {}) => ({ who: 'u1:orion', set: 1000, due: 1000 + 5 * M, ms: 5 * M, asked: 0, why: 'ask how the tea is', foreign: false, tries: 0, next: 0, held: false, ...over });
await ok('the words its turn opens with: what it asked, how long it really was, and why it is late', () => {
  assert.equal(waitCue(W(), 1000 + 303 * S), '(Your wait is up: you asked for 5 minutes, and it has been 5 minutes 3 seconds. You meant to: “ask how the tea is”. The turn is yours: you speak first.)');
  assert.equal(waitCue(W({ why: '' }), 1000 + 47 * M), '(Your wait is up: you asked for 5 minutes, and it has been 47 minutes, because the room could not give you a turn before now. The turn is yours: you speak first.)');
  // late is late from twenty seconds, or a tenth of a long one
  assert.ok(!waitCue(W(), 1000 + 5 * M + 30 * S).includes('because'));
  assert.ok(waitCue(W(), 1001 + 5 * M + 30 * S).includes('because'));
  assert.ok(!waitCue(W({ ms: 10 * S, due: 1000 + 10 * S }), 1000 + 30 * S).includes('because'));
  assert.ok(waitCue(W({ ms: 10 * S, due: 1000 + 10 * S }), 1001 + 30 * S).includes('because'));
  assert.ok(waitCue(W({ ms: 6 * H, due: 1000 + 6 * H, asked: 9 * H }), 1000 + 6 * H).startsWith('(Your wait is up: you asked for 9 hours, the longest wait kept here is 6 hours, and it has been 6 hours.'));
  assert.ok(waitCue(W({ ms: 5 * S, due: 6000, asked: 2 * S }), 6000).startsWith('(Your wait is up: you asked for 2 seconds, the shortest wait kept here is 5 seconds, and it has been 5 seconds.'));
  assert.ok(waitCue(W({ why: 'say “hi” back' }), 1000 + 5 * M).includes('You meant to: “say "hi" back”.'));
  assert.ok(waitCue(W({ why: 'tell wren to get up.' }), 1000 + 5 * M).includes('You meant to: “tell wren to get up.” The turn'), 'two full stops');
});

await ok('what the person is told, by name and with the reason', () => {
  assert.equal(waitNote('held', W(), 'Orion'), 'Orion\'s wait is up (“ask how the tea is”). It speaks to you once you are home.');
  assert.equal(waitNote('unread', { words: 'until six' }, 'Orion'), 'Orion wanted to come back (“until six”), but this page could not tell how long that is. Ask it for a number of minutes.');
  assert.ok(waitNote('full', {}, 'Orion').startsWith('Orion has come back 12 times by itself with no word from you.'));
  assert.ok(waitNote('lost', W(), 'Orion').startsWith('Orion meant to come back now (“ask how the tea is”) and could not reach its mind.'));
  assert.ok(waitNote('old', W({ why: '' }), 'Orion').startsWith('Orion meant to come back, but more than a day has gone by'));
  assert.equal(waitNote('nothing', W(), 'Orion'), '');
});

console.log('the page\'s clock (wait.mjs createWaits):');

// A made-up page: a clock moved by hand, a store, a room that is quiet or not,
// and turns that begin when it is asked for one and end when the test says how.
const flush = () => new Promise((r) => setImmediate(r));
function page({ store = new Map(), at = 1_000_000 } = {}) {
  const p = { at, store, who: 'u1:orion', quiet: true, away: false, begins: true, turns: [], notes: [], drawn: undefined, draws: 0, ticking: null, lates: [], timers: 0 };
  p.waits = createWaits({
    who: () => p.who,
    may: ({ late }) => { p.lates.push(late); return p.quiet; },
    away: () => p.away,
    go: (cue, w) => {
      if (!p.begins) return null;
      let end; const turn = new Promise((res, rej) => { end = { res, rej }; });
      p.turns.push({ cue, w, info: p.waits.info(), end: async (how) => { end.res(how); await flush(); }, fail: async () => { end.rej(new Error('x')); await flush(); } });
      return turn;
    },
    changed: (v) => { p.drawn = v; p.draws += 1; },
    note: (kind, w) => p.notes.push([kind, w.why ?? w.words ?? null]),
    now: () => p.at,
    store: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) },
    every: (fn) => { p.ticking = fn; p.timers += 1; return p.timers; },
    stopEvery: () => { p.ticking = null; },
  });
  // time goes by, a second at a time, as the page's own timer sees it
  p.pass = (ms) => { for (let left = ms; left > 0; left -= S) { p.at += Math.min(S, left); p.ticking?.(); } };
  return p;
}
const tea = { ms: 5 * M, why: 'ask how the tea is' };

await ok('one wait: it counts, it is drawn, and at its time it has a turn that says how long it was', async () => {
  const p = page();
  assert.equal(p.waits.view(), null);
  assert.equal(p.ticking, null, 'nothing ticks while there is nothing to count');
  assert.equal(p.waits.take(tea), 'set');
  assert.deepEqual(p.drawn, { left: 5 * M, ms: 5 * M, why: 'ask how the tea is', state: 'waiting' });
  p.pass(2 * M);
  assert.deepEqual(p.drawn, { left: 3 * M, ms: 5 * M, why: 'ask how the tea is', state: 'waiting' }, 'drawn again as it counts');
  p.pass(3 * M - S);
  assert.equal(p.turns.length, 0, 'a second early is early');
  p.pass(S);
  assert.equal(p.turns.length, 1);
  assert.equal(p.turns[0].cue, waitCue({ ...tea, set: 1_000_000, due: 1_000_000 + 5 * M }, p.at));
  assert.deepEqual(p.turns[0].info, {}, 'as its turn goes out nothing is under way, and another may be asked for');
  assert.equal(p.drawn, null, 'the card goes when its turn begins');
  assert.equal(p.ticking, null);
  assert.equal(p.store.has(WAIT_KEY), false);
  await p.turns[0].end('told');
  p.pass(H);
  assert.equal(p.turns.length, 1, 'told once');
  assert.deepEqual(p.notes, []);
});

await ok('a new wait takes the old one\'s place, and one set in its own turn is the next one', async () => {
  const p = page();
  p.waits.take(tea);
  p.pass(M);
  p.waits.take({ ms: M, why: 'the toast' });
  assert.equal(p.timers, 1, 'one timer, however many are set');
  p.pass(M);
  assert.equal(p.turns.length, 1);
  assert.equal(p.turns[0].w.why, 'the toast');
  assert.equal(p.waits.take({ ms: 2 * M, why: 'the jam' }), 'set');
  await p.turns[0].end('told');
  p.pass(2 * M);
  assert.equal(p.turns[1].w.why, 'the jam');
  p.pass(10 * M);
  assert.equal(p.turns.length, 2, 'the first one never comes back');
});

await ok('let go: by the person, by the presence, and at sign-out', () => {
  const p = page();
  p.waits.take(tea);
  assert.equal(p.waits.letGo(), true);
  assert.equal(p.drawn, null);
  assert.equal(p.ticking, null);
  assert.equal(p.waits.letGo(), false);
  p.waits.take(tea);
  assert.equal(p.waits.take({ stop: true }), 'let go');
  assert.equal(p.waits.take({ stop: true }), null, 'nothing to let go of');
  p.waits.take(tea);
  p.waits.forget();
  p.pass(H);
  assert.equal(p.turns.length, 0);
  assert.equal(p.store.has(WAIT_KEY), false);
});

await ok('it speaks only when the room can give it a turn, and is asked for one every second until then', async () => {
  const p = page();
  p.waits.take(tea);
  p.quiet = false;
  p.pass(5 * M + 40 * S);
  assert.equal(p.turns.length, 0);
  assert.deepEqual(p.drawn, { left: 0, ms: 5 * M, why: tea.why, state: 'due' });
  assert.deepEqual(p.lates.slice(0, 2), [0, S], 'the room is told how late it is');
  p.quiet = true;
  p.begins = false;                 // the room said yes, and no turn began after all
  p.pass(S);
  assert.equal(p.turns.length, 0);
  assert.equal(p.waits.view().state, 'due', 'it is still there');
  assert.deepEqual(p.waits.info(), { left: 0, why: tea.why });
  p.begins = true;
  p.pass(S);
  assert.equal(p.turns.length, 1);
  assert.ok(p.turns[0].cue.includes('it has been 5 minutes 42 seconds, because the room could not give you a turn before now'));
});

await ok('the room\'s own quiet moments ask too, and never early', () => {
  const p = page();
  assert.equal(p.waits.tryNow(), false, 'nothing to tell');
  p.waits.take(tea);
  p.at += 5 * M - 1;
  assert.equal(p.waits.tryNow(), false);
  p.at += 1;
  assert.equal(p.waits.tryNow(), true);
  assert.equal(p.waits.tryNow(), false, 'its turn is running');
});

await ok('the person is somewhere else on the page: they are told once that it is up', () => {
  const p = page();
  p.waits.take(tea);
  p.quiet = false; p.away = true;
  p.pass(5 * M - S);
  assert.deepEqual(p.notes, [], 'not before its time');
  p.pass(3 * M);
  assert.deepEqual(p.notes, [['held', tea.why]]);
  const q = page();
  q.waits.take(tea);
  q.quiet = false;                 // at home, with the room busy: nothing to say, it speaks in a moment
  q.pass(6 * M);
  assert.deepEqual(q.notes, []);
});

await ok('its turn did not reach its mind: again in half a minute, then in two, then let go, and said', async () => {
  const p = page();
  p.waits.take(tea);
  p.pass(5 * M);
  await p.turns[0].end('again');
  assert.equal(p.drawn.state, 'due');
  p.pass(WAIT_AGAIN_MS[0] - S);
  assert.equal(p.turns.length, 1, 'not sooner');
  p.pass(S);
  assert.equal(p.turns.length, 2);
  await p.turns[1].fail();          // a turn that broke is one that did not reach it
  p.pass(WAIT_AGAIN_MS[1] - S);
  assert.equal(p.turns.length, 2);
  p.pass(S);
  assert.equal(p.turns.length, 3);
  assert.ok(p.turns[2].cue.includes('it has been 7 minutes 30 seconds, because'), 'counted from when it was set');
  await p.turns[2].end('again');
  assert.deepEqual(p.notes, [['lost', tea.why]]);
  p.pass(H);
  assert.equal(p.turns.length, 3);
  assert.equal(p.drawn, null);
  assert.deepEqual(WAIT_AGAIN_MS, [30 * S, 120 * S]);
});

await ok('offline is no try: it goes again as soon as it may. A mind that refuses is asked no more', async () => {
  const p = page();
  p.waits.take(tea);
  p.pass(5 * M);
  for (let i = 0; i < 6; i++) { await p.turns[i].end('offline'); p.pass(S); }
  assert.equal(p.turns.length, 7);
  assert.deepEqual(p.notes, []);
  await p.turns[6].end('never');
  p.pass(H);
  assert.equal(p.turns.length, 7);
  assert.deepEqual(p.notes, [], 'the refusal itself was said in the room');
});

await ok('twelve times in a row with no word from them, and then it waits for one', async () => {
  const p = page();
  assert.equal(WAITS_IN_A_ROW, 12);
  for (let i = 0; i < 12; i++) {
    assert.equal(p.waits.take({ ms: M, why: String(i) }), 'set', String(i));
    p.pass(M);
    assert.equal(p.turns.length, i + 1);
    assert.deepEqual(p.turns[i].info, i < 11 ? {} : { full: true }, 'the twelfth is told that it is the last');
    await p.turns[i].end('told');
  }
  assert.equal(p.waits.take({ ms: M, why: 'more' }), 'full');
  assert.deepEqual(p.notes, [['full', null]]);
  assert.equal(p.drawn, null);
  assert.deepEqual(p.waits.info(), { full: true });
  p.waits.heard();
  assert.deepEqual(p.waits.info(), {});
  assert.equal(p.waits.take({ ms: M, why: 'more' }), 'set');
});

await ok('a try that never reached its mind does not count toward the twelve', async () => {
  const p = page();
  p.waits.take({ ms: M, why: 'x' });
  p.pass(M);
  for (let i = 0; i < 20; i++) { await p.turns[i].end('offline'); p.pass(S); }
  await p.turns[20].end('told');
  for (let i = 0; i < 11; i++) { assert.equal(p.waits.take({ ms: M, why: 'y' }), 'set', String(i)); p.pass(M); await p.turns.at(-1).end('told'); }
  assert.equal(p.waits.take({ ms: M, why: 'z' }), 'full');
});

await ok('a length that cannot be read: said, and the one under way stands', () => {
  const p = page();
  p.waits.take(tea);
  assert.equal(p.waits.take({ unread: 'until six' }), 'unread');
  assert.deepEqual(p.notes, [['unread', 'until six']]);
  assert.equal(p.waits.view().why, tea.why);
  // and what is no wait at all changes nothing
  for (const odd of [null, undefined, {}, { ms: 0 }, { ms: 4999 }, { ms: 7 * H }, { ms: NaN }, { ms: '300000' }]) assert.equal(p.waits.take(odd), null, JSON.stringify(odd));
  assert.equal(p.waits.view().why, tea.why);
});

await ok('a reload keeps it, with its time, its marks and the count; another account\'s page does not', async () => {
  const p = page();
  p.waits.take({ ...tea, asked: 0 }, { foreign: true });
  p.pass(5 * M); await p.turns[0].end('told');      // one in the row
  p.waits.take({ ms: 9 * M, why: 'the bread' }, { foreign: true });
  p.pass(M);
  const again = page({ store: p.store, at: p.at + 30 * S });
  assert.equal(again.waits.view(), null, 'not before the page knows whose it is');
  assert.equal(again.waits.resume(), true);
  assert.deepEqual(again.drawn, { left: 7 * M + 30 * S, ms: 9 * M, why: 'the bread', state: 'waiting' });
  again.pass(7 * M + 30 * S);
  assert.equal(again.turns.length, 1);
  assert.equal(again.turns[0].w.foreign, true);
  await again.turns[0].end('told');
  for (let i = 0; i < 10; i++) { again.waits.take({ ms: M, why: '' }); again.pass(M); await again.turns.at(-1).end('told'); }
  assert.equal(again.waits.take(tea), 'full', 'the count came along');

  const q = page(); q.waits.take(tea);
  const other = page({ store: q.store, at: q.at }); other.who = 'u2:nova';
  assert.equal(other.waits.resume(), false);
  assert.equal(q.store.has(WAIT_KEY), false, 'and it is not left lying there');

  const r = page(); r.waits.take(tea);
  const early = page({ store: r.store, at: r.at }); early.who = null;
  assert.equal(early.waits.resume(), false);
  assert.equal(r.store.has(WAIT_KEY), true, 'while the page does not know who is here, nothing is thrown away');
});

await ok('what the store holds is believed only whole', () => {
  const w = { who: 'u1:orion', set: 999_000, due: 999_000 + 5 * M, ms: 5 * M, asked: 0, why: 'x', foreign: false, tries: 0, next: 0, held: false };
  const back = (text) => { const p = page({ store: new Map([[WAIT_KEY, text]]) }); return p.waits.resume(); };
  assert.equal(back(JSON.stringify({ v: 1, row: 0, wait: w })), true);
  for (const bad of ['', '{', 'null', '7', JSON.stringify({ v: 2, row: 0, wait: w }), JSON.stringify({ v: 1, row: 0 }), JSON.stringify({ v: 1, wait: { ...w, due: w.due + 1 } }),
    JSON.stringify({ v: 1, wait: { ...w, ms: 1000, due: w.set + 1000 } }), JSON.stringify({ v: 1, wait: { ...w, ms: 7 * H, due: w.set + 7 * H } }), JSON.stringify({ v: 1, wait: { ...w, why: 7 } }),
    JSON.stringify({ v: 1, wait: { ...w, set: 'now' } }), JSON.stringify({ v: 1, wait: { ...w, set: 2_000_000, due: 2_000_000 + 5 * M } })]) assert.equal(back(bad), false, bad);
  // a browser that keeps nothing at all: the wait lasts as long as the page
  let v = null;
  const bare = createWaits({ who: () => 'a', may: () => true, go: () => null, changed: (x) => { v = x; }, now: () => 5, every: () => 1, stopEvery() {},
    store: { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); }, removeItem() { throw new Error('no'); } } });
  assert.equal(bare.resume(), false);
  assert.equal(bare.take(tea), 'set');
  assert.equal(v.left, 5 * M);
});

await ok('whose it is: another account or presence never hears of it, and no one at all is no reason to drop it', () => {
  const p = page();
  p.waits.take(tea);
  p.who = null;                    // the page lost sight of who is here for a moment
  p.pass(5 * M);
  assert.equal(p.turns.length, 0);
  assert.equal(p.waits.info(), null);
  assert.equal(p.waits.take(tea), null);
  p.who = 'u1:orion';
  p.pass(S);
  assert.equal(p.turns.length, 1);
  const q = page();
  q.waits.take(tea);
  q.who = 'u1:nova';
  q.pass(S);
  assert.equal(q.drawn, null);
  assert.equal(q.store.has(WAIT_KEY), false);
});

await ok('a turn that fails after the page became someone else\'s is not tried again there', async () => {
  const p = page();
  p.waits.take(tea);
  p.pass(5 * M);
  p.who = 'u2:nova';
  await p.turns[0].end('again');
  assert.equal(p.waits.view(), null);
  p.pass(H);
  assert.equal(p.turns.length, 1);
});

await ok('a lid shut for more than a day: let go, and said', () => {
  const p = page();
  p.waits.take(tea);
  p.at += 5 * M + WAIT_OLD_MS;
  p.quiet = false; p.ticking();
  assert.equal(p.waits.view().state, 'due', 'a day to the second is still told');
  p.quiet = true; p.at += 1; p.ticking();
  assert.equal(p.turns.length, 0);
  assert.deepEqual(p.notes, [['old', tea.why]]);
  assert.equal(p.drawn, null);
  assert.deepEqual([WAIT_SEEN_MS, WAIT_OLD_MS], [10 * M, 24 * H]);
});

console.log(`\n${passed} checks passed.`);
void read;
