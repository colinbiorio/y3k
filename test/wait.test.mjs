// COMING BACK BY ITSELF (2026-12-23; src/wait.mjs, tags.mjs parseWait).
//
// Asked to come back in five minutes, a presence said yes and nothing ever
// woke it. Here: the block a reply asks with, in every way of saying how long a
// presence is likely to write, and what is never read as a length; how long is
// said back; the page's clock (one wait at a time, what is kept over a reload,
// when it may speak and when it waits, what happens when its turn does not
// reach its mind, where it stops by itself); the small card; the breath; and the
// page's own wiring, run as it is written. (What the site makes of a wait is in
// talk-read.test.mjs, and what the page's brain does in client-audit.test.mjs.)
// Nothing here touches the network or a real clock.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseWait, stripWait, scrubTags, makeLeadStreamParser, WAIT_MIN_MS, WAIT_MAX_MS, WAIT_WHY_MAX } from '../src/tags.mjs';
import { createWaits, lengthWords, waitCue, waitNote, WAITS_IN_A_ROW, WAIT_AGAIN_MS, WAIT_SEEN_MS, WAIT_OLD_MS, WAIT_KEY } from '../src/wait.mjs';
import { createWaitChip } from '../src/wait-chip.js';
import { createBreath, BREATH_SECONDS } from '../src/breath.js';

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

await ok('a second length joins the first only when it is smaller, and a fence in the words is taken out', () => {
  assert.deepEqual(block('5m 2h walk'), { ms: 5 * M, why: '2h walk' });
  assert.deepEqual(block('1h 30m, the bread'), { ms: 90 * M, why: 'the bread' });
  assert.deepEqual(block('5m, see """ the ``` notes'), { ms: 5 * M, why: 'see the notes' });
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
  const p = { at, store, who: 'u1:orion', quiet: true, away: false, speaking: false, begins: true, turns: [], notes: [], drawn: undefined, draws: 0, ticking: null, lates: [], timers: 0 };
  p.waits = createWaits({
    who: () => p.who,
    may: ({ late }) => { p.lates.push(late); return p.quiet; },
    away: () => p.away,
    speaking: () => p.speaking,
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

await ok('one turn at a time: a wait that is up while another\'s turn still runs goes after it', async () => {
  const p = page();
  p.waits.take(tea);
  p.pass(5 * M);
  p.waits.take({ ms: M, why: 'the jam' });
  p.pass(2 * M);
  assert.equal(p.turns.length, 1, 'two turns at once');
  assert.equal(p.waits.view().state, 'due');
  await p.turns[0].end('told');
  p.pass(S);
  assert.deepEqual(p.turns.map((t) => t.w.why), [tea.why, 'the jam']);
});

await ok('a turn that never began is not counted toward the twelve', () => {
  const p = page();
  p.waits.take(tea);
  p.begins = false;
  p.pass(5 * M + 20 * S);
  assert.equal(p.turns.length, 0);
  assert.equal(p.waits.take(tea), 'set');
  assert.equal(JSON.parse(p.store.get(WAIT_KEY)).row, 0);
});

await ok('its turn failed while things changed: a newer wait stands, their word is not undone, and nobody known is no reason to drop it', async () => {
  const p = page();
  p.waits.take(tea);
  p.pass(5 * M);
  p.waits.take({ ms: 9 * M, why: 'the bread' });
  await p.turns[0].end('again');
  assert.deepEqual([p.waits.view().why, p.waits.view().left], ['the bread', 9 * M], 'the one that failed took the new one\'s place');
  const q = page();
  q.waits.take(tea);
  q.pass(5 * M);
  q.waits.heard();                 // they spoke while its turn was out
  await q.turns[0].end('again');
  assert.equal(JSON.parse(q.store.get(WAIT_KEY)).row, 0, 'counted below none');
  const r = page();
  r.waits.take(tea);
  r.pass(5 * M);
  r.who = null;                    // the page lost sight of who is here as it failed
  await r.turns[0].end('again');
  assert.equal(r.waits.view()?.why, tea.why);
});

await ok('one held to the edge: its turn is told what it asked for, and what it got', () => {
  const p = page();
  p.waits.take({ ms: 5 * S, why: '', asked: 2 * S });
  p.pass(5 * S);
  assert.match(p.turns[0].cue, /^\(Your wait is up: you asked for 2 seconds, the shortest wait kept here is 5 seconds, and it has been 5 seconds\./);
});

await ok('the person is somewhere else on the page: they are told once that it is up', () => {
  const p = page();
  p.waits.take(tea);
  p.quiet = false; p.away = true;
  p.pass(5 * M - S);
  assert.deepEqual(p.notes, [], 'not before its time');
  p.pass(3 * M);
  assert.deepEqual(p.notes, [['held', tea.why]]);
  assert.equal(JSON.parse(p.store.get(WAIT_KEY)).wait.held, true, 'a reload would say it again');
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
  // a word while one is under way: the count a reload brings back begins again too
  p.pass(M); await p.turns.at(-1).end('told');
  p.waits.take({ ms: M, why: 'and more' });
  assert.equal(JSON.parse(p.store.get(WAIT_KEY)).row, 1);
  p.waits.heard();
  assert.equal(JSON.parse(p.store.get(WAIT_KEY)).row, 0);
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

await ok('every mark comes along over a reload, and what is under way is not written over', () => {
  const kept = { who: 'u1:orion', set: 400_000, due: 405_000, ms: 5 * S, why: 'x', asked: 2 * S, foreign: true, tries: 1, next: 1_020_000, held: true };
  const p = page({ store: new Map([[WAIT_KEY, JSON.stringify({ v: 1, row: 3, wait: kept })]]) });
  assert.equal(p.waits.resume(), true);
  assert.deepEqual(JSON.parse(p.store.get(WAIT_KEY)), { v: 1, row: 3, wait: kept });
  const q = page();
  q.speaking = true;
  q.waits.take(tea);
  assert.equal(q.waits.resume(), false);
  q.pass(10 * S);
  assert.equal(q.waits.view().left, 5 * M, 'what the store held took the place of the one under way');
});

await ok('what the store holds is believed only whole', () => {
  const w = { who: 'u1:orion', set: 999_000, due: 999_000 + 5 * M, ms: 5 * M, asked: 0, why: 'x', foreign: false, tries: 0, next: 0, held: false };
  const back = (text) => { const p = page({ store: new Map([[WAIT_KEY, text]]) }); return p.waits.resume(); };
  assert.equal(back(JSON.stringify({ v: 1, row: 0, wait: w })), true);
  for (const bad of ['', '{', 'null', '7', JSON.stringify({ v: 2, row: 0, wait: w }), JSON.stringify({ v: 1, row: 0 }), JSON.stringify({ v: 1, wait: { ...w, due: w.due + 1 } }),
    JSON.stringify({ v: 1, wait: { ...w, ms: 1000, due: w.set + 1000 } }), JSON.stringify({ v: 1, wait: { ...w, ms: 7 * H, due: w.set + 7 * H } }), JSON.stringify({ v: 1, wait: { ...w, why: 7 } }),
    JSON.stringify({ v: 1, wait: { ...w, set: 'now' } }), JSON.stringify({ v: 1, wait: { ...w, set: null, due: 5 * M } }), JSON.stringify({ v: 1, wait: { ...w, set: 2_000_000, due: 2_000_000 + 5 * M } })]) assert.equal(back(bad), false, bad);
  // what is no number, or runs too long, is put right as it is read
  const mended = page({ store: new Map([[WAIT_KEY, JSON.stringify({ v: 1, row: -4, wait: { ...w, why: 'y'.repeat(300), asked: 'x', tries: -5, next: 'later' } })]]) });
  assert.equal(mended.waits.resume(), true);
  assert.deepEqual(JSON.parse(mended.store.get(WAIT_KEY)), { v: 1, row: 0, wait: { ...w, why: 'y'.repeat(200) } });
  // a browser that keeps nothing at all: the wait lasts as long as the page
  let v = null;
  const bare = createWaits({ who: () => 'a', may: () => true, go: () => null, changed: (x) => { v = x; }, now: () => 5, every: () => 1, stopEvery() {},
    store: { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); }, removeItem() { throw new Error('no'); } } });
  assert.equal(bare.resume(), false);
  assert.equal(bare.take(tea), 'set');
  assert.equal(v.left, 5 * M);
});

await ok('whose it is: another account or presence never hears of it, and no one at all is no reason to drop it', async () => {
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
  // …and the times it came back in a row are not another presence's either
  const r = page();
  r.waits.take(tea); r.pass(5 * M); await r.turns[0].end('told');
  r.waits.take(tea);
  r.who = 'u1:nova';
  r.pass(S);
  assert.equal(r.waits.take(tea), 'set');
  assert.equal(JSON.parse(r.store.get(WAIT_KEY)).row, 0);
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
  p.quiet = true; p.at += 1;
  assert.equal(p.waits.tryNow(), false, 'nor does a quiet moment of the room\'s tell it');
  p.ticking();
  assert.equal(p.turns.length, 0);
  assert.deepEqual(p.notes, [['old', tea.why]]);
  assert.equal(p.drawn, null);
  assert.deepEqual([WAIT_SEEN_MS, WAIT_OLD_MS], [10 * M, 24 * H]);
});

await ok('its clock starts when its words have been said, so a short wait is not over before they are', () => {
  const p = page();
  p.speaking = true;                                    // the reply that sets it is still being said
  p.waits.take({ ms: 5 * S, why: 'hold' });
  p.pass(12 * S);
  assert.deepEqual(p.drawn, { left: 5 * S, ms: 5 * S, why: 'hold', state: 'waiting' }, 'it counted while its own words went on');
  assert.deepEqual(p.waits.info(), { left: 5 * S, why: 'hold' });
  assert.equal(p.waits.tryNow(), false);
  p.speaking = false;
  assert.equal(p.waits.tryNow(), false, 'the end of its words is where it begins, and not its turn');
  p.pass(4 * S);
  assert.equal(p.turns.length, 0);
  p.pass(S);
  assert.equal(p.turns.length, 1);
  assert.match(p.turns[0].cue, /you asked for 5 seconds, and it has been 5 seconds\./);
  // the page's own second notices too, when nothing else does
  const q = page();
  q.speaking = true; q.waits.take({ ms: 10 * S, why: '' }); q.pass(7 * S);
  q.speaking = false; q.pass(S);
  assert.equal(q.drawn.left, 10 * S);
  q.pass(9 * S);
  assert.equal(q.turns.length, 0);
  q.pass(S);
  assert.equal(q.turns.length, 1);
  // a reload in the middle of its words counts from when it was set
  const r = page();
  r.speaking = true; r.waits.take(tea); r.pass(10 * S);
  const again = page({ store: r.store, at: r.at });
  assert.equal(again.waits.resume(), true);
  assert.equal(again.waits.view().left, 5 * M - 10 * S);
});

await ok('left to the browser\'s own clock it ticks once a second, and stops when there is nothing to count', () => {
  const own = [globalThis.setInterval, globalThis.clearInterval], set = [], cleared = [];
  globalThis.setInterval = (fn, ms) => { set.push(ms); return 7; };
  globalThis.clearInterval = (t) => { cleared.push(t); };
  try {
    const kept = new Map();
    const w = createWaits({ who: () => 'me', may: () => false, go: () => null,
      store: { getItem: () => null, setItem: (k, v) => kept.set(k, v), removeItem: (k) => kept.delete(k) } });
    assert.equal(w.take(tea), 'set');
    assert.ok(Math.abs(JSON.parse(kept.get(WAIT_KEY)).wait.set - Date.now()) < 10 * S, 'left to itself it reads the real clock');
    assert.deepEqual([set, cleared], [[S], []]);
    assert.ok(w.view().left > 5 * M - 10 * S && w.view().left <= 5 * M, `it began at ${w.view().left}`);
    assert.ok(w.letGo());
    assert.deepEqual([set, cleared], [[S], [7]]);
  } finally { [globalThis.setInterval, globalThis.clearInterval] = own; }
});

console.log('the small card (wait-chip.js) and the breath (breath.js):');

// just as much of a page as the card touches
function madeUpPage() {
  const made = [];
  const el = (tag) => {
    const n = { tag, className: '', textContent: '', title: '', hidden: false, dataset: {}, attrs: {}, kids: [], vars: {}, on: {} };
    n.style = { setProperty: (k, v) => { n.vars[k] = v; } };
    n.setAttribute = (k, v) => { n.attrs[k] = v; };
    n.append = (...kids) => n.kids.push(...kids);
    n.addEventListener = (k, fn) => { n.on[k] = fn; };
    return n;
  };
  return { made, body: el('body'), createElement: (tag) => { const n = el(tag); made.push(n); return n; } };
}

await ok('the card: how long is left, what it is for, and one press lets it go', () => {
  const doc = madeUpPage();
  let gone = 0;
  const chip = createWaitChip({ letGo: () => { gone += 1; }, name: () => 'Orion', doc });
  chip.draw(null);
  assert.equal(doc.made.length, 0, 'nothing is made before there is something to count');
  const why = 'ask how <b>the tea</b> is';
  chip.draw({ left: 5 * M, ms: 5 * M, why, state: 'waiting' });
  assert.deepEqual(doc.body.kids.map((n) => n.className), ['wait-chip']);
  const box = doc.body.kids[0], [ring, time, reason, x] = box.kids;
  assert.deepEqual([time.textContent, reason.textContent, ring.vars['--left'], box.hidden], ['5:00', why, '1', false], 'its words are text, and never markup');
  assert.equal(box.title, `Orion comes back by itself: ${why}`, 'the whole reason, when the card cuts it short');
  assert.deepEqual([time.attrs.role, ring.attrs['aria-hidden'], x.attrs['aria-label'], x.type], ['timer', 'true', 'Let this wait go', 'button']);
  assert.deepEqual([box.attrs.role, box.attrs['aria-label']], ['group', 'Orion comes back by itself']);
  chip.draw({ left: 4 * M + 400, ms: 5 * M, why, state: 'waiting' });
  assert.equal(time.textContent, '4:01', 'a second that has begun is still to come, so it ends on 0:01 and never sits on 0:00');
  assert.ok(Math.abs(ring.vars['--left'] - 0.8) < 0.01);
  chip.draw({ left: 0, ms: 5 * M, why, state: 'due' });
  assert.deepEqual([time.textContent, reason.textContent, ring.vars['--left'], box.dataset.state], ['', 'back as soon as it can', '0', 'due']);
  chip.draw(null);
  assert.equal(box.hidden, true);
  chip.draw({ left: 90 * M, ms: 90 * M, why: '', state: 'waiting' });
  assert.deepEqual([time.textContent, reason.textContent, box.title, box.hidden], ['1:30:00', 'until Orion is back', 'Orion comes back by itself', false]);
  assert.equal(doc.body.kids.length, 1, 'one card, used again');
  x.on.click();
  assert.equal(gone, 1);
});

await ok('the breath: six to the minute, in over a few seconds and out the same way, never in a step', () => {
  const breath = createBreath(), dt = 1 / 60;
  let last = 0, before = 0, far = 0, tops = 0, most = 0;
  const run = (seconds, on) => {
    for (let i = 0; i < seconds * 60; i++) {
      const v = breath(dt, on);
      far = Math.max(far, Math.abs(v - last)); most = Math.max(most, v);
      if (last > before && last >= v) tops += 1;
      before = last; last = v;
    }
  };
  run(5, false);
  assert.equal(most, 0, 'none at rest');
  run(60, true);
  assert.deepEqual([tops, BREATH_SECONDS], [6, 10]);
  assert.ok(most > 0.99 && most <= 1, `at its fullest it was ${most}`);
  run(5, true);                                         // let go at the fullest of a breath
  assert.ok(last > 0.9, 'the check lets go where it would show the most');
  run(30, false);
  assert.equal(last, 0, 'wholly gone');
  assert.ok(far < 0.015, `one frame moved it by ${far}`);
});

await ok('on the body: laid over the posture and taken off again, never part of it, beats and all', () => {
  const src = read('src/body.js');
  const from = src.indexOf('    // THE BREATH COMES OFF FIRST'), to = src.indexOf('    // THE PHASES MOVE AT THE SPEEDS JUST EASED');
  assert.ok(from > 0 && to > from, 'the ease loop is not where it was');
  const frame = new Function('d', `with (d) { ${src.slice(from, to)} }`);
  const BREATH = new Function(`return ${/const BREATH = (\{[^}]+\});/.exec(src)[1]}`)();
  assert.deepEqual(BREATH, { radius: 0.035, amp: 0.012, val: 0.04 }, 'a breath is a small thing: it moves the light, not the body');
  const hold = { radius: 1.1, amp: 0.2, val: 0.9, sat: 0.5 };
  const d = { EASE_KEYS: Object.keys(hold), EASE_U: Object.fromEntries(Object.entries(hold).map(([k, value]) => [k, { value }])), target: hold, swell: 1,
    beatOff: {}, beatPeak: {}, breathOff: Object.fromEntries(Object.keys(BREATH).map((k) => [k, 0])), BREATH, breath: createBreath(), breathing: true, step: 1 / 60, lerp: (a, b, k) => a + (b - a) * k, k: 0.045, kAtk: 0.35, kRel: 0.045 };
  const high = { ...hold }, low = { ...hold };
  const run = (seconds) => { for (let i = 0; i < seconds * 60; i++) { frame(d); for (const k in hold) { high[k] = Math.max(high[k], d.EASE_U[k].value); low[k] = Math.min(low[k], d.EASE_U[k].value); } } };
  run(120);
  for (const k in BREATH) assert.ok(high[k] - hold[k] > BREATH[k] * 0.98 && high[k] - hold[k] < BREATH[k] * 1.001, `${k} went up by ${high[k] - hold[k]}`);
  for (const k in hold) assert.ok(low[k] > hold[k] - 1e-9, `${k} sank below what it holds`);
  assert.equal(d.EASE_U.sat.value, 0.5, 'what the breath does not touch stays still');
  d.beatPeak.radius = 0.2;                              // a beat in the middle of a breath
  run(1);
  assert.ok(high.radius - hold.radius > BREATH.radius * 1.5, 'the beat was lost in the breath');
  d.breathing = false;
  run(40);
  for (const k in hold) assert.ok(Math.abs(d.EASE_U[k].value - hold[k]) < 1e-9, `${k} kept some of it: ${d.EASE_U[k].value}`);
  assert.match(src, /breathe\(on\) \{ breathing = !!on && !reducedMotion\(\); \}/, 'a person who asked for less movement sees no breath');
});

console.log('the page (main.js), run as it is written:');

const MAIN = read('src/main.js');
const part = (from, to) => {
  const a = MAIN.indexOf(from);
  assert.ok(a > 0 && MAIN.indexOf(from, a + 1) < 0, `once in main.js: ${from}`);
  return MAIN.slice(a, MAIN.indexOf(to, a) + to.length);
};
const WIRING = [part('const waitChip = createWaitChip(', '\n});\n'), part('function untold(r) {', '\n}\n'), part('function howItWent(r) {', '\n}\n')].join('');
const REFUSED = new Set(/export const REFUSED = new Set\(\[([^\]]+)\]\)/.exec(read('src/tend.js'))[1].match(/\w+/g));

// a room of the person's own, signed in and quiet, with that wiring in it. An ordinary visit: no opening line was said
// in it, and there is nothing here for the wiring to ask about one (it did, and no wait ever got its turn)
function room({ begins = true } = {}) {
  const r = { at: 1_000_000, drawn: [], breaths: [], toasts: [], asked: [], homes: 0, tick: null, end: null, kept: new Map() };
  const d = r.d = {
    account: { id: 'u1' }, myPresence: { handle: 'orion' }, presenceName: () => 'Orion', waits: null,
    busy: false, currentSpeak: null, micHeld: () => false, queued: [], browsesHere: () => true,
    social: { isHosting: () => false }, navigator: { onLine: true }, document: { hidden: false },
    sessionStorage: { getItem: (k) => r.kept.get(k) ?? null, setItem: (k, v) => r.kept.set(k, v), removeItem: (k) => r.kept.delete(k) },
    handle: (said, picture, how) => {
      r.asked.push([said, picture, how]);
      if (!begins) return Promise.resolve();
      d.busy = true;
      return new Promise((res) => { r.end = async (result) => { d.busy = false; res(result); await flush(); }; });
    },
    body: { breathe: (on) => r.breaths.push(on) },
    toast: (words, ms) => r.toasts.push([words, ms]), toastTo: (words, ms, go) => r.toasts.push([words, ms, go]), showHome: () => { r.homes += 1; },
    createWaits: (o) => { r.opts = o; return createWaits({ ...o, now: () => r.at, every: (fn) => { r.tick = fn; return 1; }, stopEvery: () => { r.tick = null; } }); },
    createWaitChip: (o) => { r.chip = o; return { draw: (v) => r.drawn.push(v) }; },
    waitNote, WAIT_SEEN_MS, REFUSED,
  };
  Object.assign(r, new Function('d', `with (d) { ${WIRING}\nreturn { howItWent }; }`)(d));
  r.pass = (ms) => { for (let left = ms; left > 0; left -= S) { r.at += Math.min(S, left); r.tick?.(); } };
  return r;
}

await ok('a wait, from the reply that sets it to the turn it leads to', async () => {
  const r = room();
  assert.equal(r.d.waits.take(tea, { foreign: true }), 'set');
  assert.ok(r.kept.has(WAIT_KEY), 'a reload would lose it');
  r.pass(5 * M - S);
  assert.deepEqual([r.asked.length, r.drawn.at(-1).left, r.breaths.at(-1)], [0, S, true], 'it breathes while it waits');
  r.pass(S);
  assert.equal(r.asked.length, 1);
  const [said, picture, how] = r.asked[0];
  assert.deepEqual([said, picture, how.foreign], ['', null, true], 'nothing is put in the person\'s mouth, and whose words led here goes with it');
  assert.match(how.page.cue, /^\(Your wait is up: you asked for 5 minutes, and it has been 5 minutes\. You meant to: “ask how the tea is”\./);
  assert.deepEqual([r.drawn.at(-1), r.breaths.at(-1)], [null, false], 'the card and the breath go as its turn begins');
  await r.end({ speech: 'how is the tea?' });
  r.pass(10 * M);
  assert.equal(r.asked.length, 1, 'said once');
  // a turn that did not begin (the box was open, a sheet stood) is asked for again
  const no = room({ begins: false });
  no.d.waits.take(tea);
  no.pass(5 * M + 3 * S);
  assert.equal(no.asked.length, 4);
  assert.equal(no.drawn.at(-1).state, 'due', 'and the card goes on saying it is coming');
  assert.equal(no.breaths.at(-1), false);
  // ✕ on the card
  const x = room();
  x.d.waits.take(tea);
  x.chip.letGo();
  x.pass(6 * M);
  assert.deepEqual([x.asked.length, x.drawn.at(-1), x.breaths.at(-1), x.kept.size], [0, null, false, 0]);
  assert.equal(x.chip.name(), 'Orion');
});

await ok('what holds its turn back, each on its own', () => {
  const holds = {
    'a turn is running': (d) => { d.busy = true; },
    'something is being said': (d) => { d.currentSpeak = {}; },
    'somebody is at the microphone': (d) => { d.micHeld = () => true; },
    'words of the person\'s wait to be sent': (d) => { d.queued = ['and another thing']; },
    'they are somewhere else on the page': (d) => { d.browsesHere = () => false; },
    'the room is live': (d) => { d.social = { isHosting: () => true }; },
    'there is no network': (d) => { d.navigator = { onLine: false }; },
  };
  assert.equal(room().opts.may({ late: 0 }), true, 'a quiet room of their own');
  for (const [why, hold] of Object.entries(holds)) {
    const r = room();
    hold(r.d);
    assert.equal(r.opts.may({ late: 0 }), false, why);
  }
  const hidden = room();
  hidden.d.document = { hidden: true };
  assert.equal(hidden.opts.may({ late: WAIT_SEEN_MS - S }), true, 'a tab behind another still hears it');
  assert.equal(hidden.opts.may({ late: WAIT_SEEN_MS }), false, 'ten minutes late, it waits to be looked at');
  assert.equal(room().opts.may({ late: WAIT_SEEN_MS * 9 }), true);
  // it counts from the end of its words: nothing thought about, nothing said
  const still = room();
  assert.equal(still.opts.speaking(), false);
  still.d.currentSpeak = {}; assert.equal(still.opts.speaking(), true);
  still.d.currentSpeak = null; still.d.busy = true; assert.equal(still.opts.speaking(), true);
  // whose it is: nobody's, until both the account and its presence are known
  const who = room();
  assert.equal(who.opts.who(), 'u1:orion');
  who.d.myPresence = null; assert.equal(who.opts.who(), null);
  who.d.account = null; assert.equal(who.opts.who(), null);
});

await ok('how its turn went, from what the reply was', () => {
  const { howItWent } = room();
  const went = [
    [null, 'again'], [undefined, 'again'], [{}, 'again'], [{ local: true, speech: 'I lost my words.' }, 'again'],
    [{ why: 'offline', local: true, speech: 'You are offline.' }, 'offline'],
    [{ nobrain: true, seeded: true, speech: 'Choose what I think on.' }, 'never'],
    ...[...REFUSED].map((why) => [{ why, local: true, speech: 'No.' }, 'never']),
    [{ why: 'reload', local: true }, 'told'],
    [{ speech: 'how is the tea?' }, 'told'], [{ seeded: true, speech: '' }, 'told'], [{ hands: { text: 'x' } }, 'told'],
    [{ wait: { ms: 5 * M }, speech: '' }, 'told'],
  ];
  assert.equal(REFUSED.size, 4);
  for (const [reply, how] of went) assert.equal(howItWent(reply), how, JSON.stringify(reply));
});

await ok('what the person is told: once if they are elsewhere, with the way home', () => {
  const r = room();
  r.d.waits.take(tea);
  r.d.browsesHere = () => false;
  r.pass(6 * M);
  assert.equal(r.toasts.length, 1);
  const [words, , go] = r.toasts[0];
  assert.equal(words, waitNote('held', tea, 'Orion'));
  go();
  assert.equal(r.homes, 1);
  r.d.waits.take({ unread: 'until six' });
  assert.deepEqual([r.toasts.length, r.toasts[1][0], r.toasts[1].length], [2, waitNote('unread', { words: 'until six' }, 'Orion'), 2]);
  r.opts.note('nothing to say', {});
  assert.equal(r.toasts.length, 2);
});

await ok('where the page asks for its turn, and where it is picked up after a reload', async () => {
  // after the person's own words and its hands' news, and before it listens again: at the end of a reply, and between two listens
  assert.match(MAIN, /if \(flushQueued\(\)\) return;[\s\S]{0,400}?\n    if \(tryHandsBack\(\)\) return;\n[^\n]*\n    if \(waits\?\.tryNow\(\)\) return;\n[\s\S]{0,300}?voice/);
  assert.match(MAIN, /\n  if \(!voiceMode\) \{ if \(!busy && !heardThisListen && !flushQueued\(\) && !tryHandsBack\(\)\) waits\?\.tryNow\(\); return; \}\n/);
  assert.match(MAIN, /\n  if \(tryHandsBack\(\)\) return;[^\n]*\n  if \(waits\?\.tryNow\(\)\) return;/);
  // (what a turn tells the site and which replies set one: room-hands.test.mjs, run beside the hands' own reach)
  assert.ok(MAIN.includes('hands: result?.hands || null, wait: result?.wait || null, '), 'runReply does not hand on the wait a reply set');
  // after a reload it is picked up once the person and their presence are known, and the room is seen: never behind the intro
  const pickUp = part('(veil ? veil.opened : Promise.resolve()).then(() => waits', ';\n');
  const known = MAIN.indexOf('await loadMyPresence();'), home = MAIN.indexOf('\n    showHome();\n', known);
  assert.ok(known > 0 && home > known && MAIN.indexOf(pickUp) > home);
  let open, picked = 0;
  const enter = (veil) => new Function('veil', 'waits', pickUp)(veil, { resume: () => { picked += 1; } });
  enter({ opened: new Promise((r) => { open = r; }) });
  await flush();
  assert.equal(picked, 0, 'picked up behind the intro');
  open();
  await flush();
  assert.equal(picked, 1);
  enter(null);
  await flush();
  assert.equal(picked, 2, 'with no intro it is picked up at once');
});

await ok('signing out lets go of the one this tab was keeping', () => {
  const brain = read('src/brain.js'), at = brain.indexOf('export function forgetAccount(');
  assert.ok(at > 0);
  assert.ok(brain.slice(at, brain.indexOf('\n}\n', at)).includes(`sessionStorage.removeItem('${WAIT_KEY}')`));
});

// (the rows above hand the wiring its names. In the page they have to be brought in, from files that give them.)
await ok('the names the wiring leans on are brought in, each from a file that gives it', () => {
  for (const [name, from] of [['REFUSED', 'tend.js'], ['createWaits', 'wait.mjs'], ['waitNote', 'wait.mjs'], ['WAIT_SEEN_MS', 'wait.mjs'], ['createWaitChip', 'wait-chip.js']]) {
    assert.match(MAIN, new RegExp(`\nimport \\{[^}]*\\b${name}\\b[^}]*\\} from '\\./${from.replace('.', '\\.')}';`), `${name} is not brought in from ${from}`);
    assert.match(read(`src/${from}`), new RegExp(`\nexport (?:const|function) ${name}\\b`), `${from} does not give ${name}`);
  }
});

console.log('what goes with it (styles.css, legal.html, package.json):');

await ok('the card is drawn only beside the orb, the terms say what the code does, and this file is in the chain', () => {
  assert.ok(read('styles.css').includes('.wait-chip[hidden], body:is(.panel-open, .gated, .viewing) .wait-chip { display: none; }'));
  const terms = /<li id="terms-waits">.*?<\/li>/s.exec(read('legal.html'))?.[0] || '';
  assert.deepEqual([WAIT_MIN_MS, WAIT_MAX_MS, WAITS_IN_A_ROW], [5 * S, 6 * H, 12]);
  for (const words of ['on your own home screen', 'from five seconds to six hours', 'one press lets it go', 'After twelve in a row with no word from you', 'closing the tab or signing out ends it']) {
    assert.ok(terms.includes(words), `the terms do not say: ${words}`);
  }
  assert.match(read('package.json'), / && node test\/wait\.test\.mjs"/, 'this file is not in npm test');
});

console.log(`\n${passed} checks passed.`);
