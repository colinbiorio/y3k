// THE DOOR WHEN THE SITE HAS NOT SAID WHO THIS IS (2026-12-22; src/door.js).
// Colin, 20 Dec 2026, in the room: "let's work on getting a desktop application
// and also a mobile application that work really smoothly as much as possible
// on your own machine".
//
// Until now every way of not hearing who is signed in (a failed network, a 502
// while a deploy turned over, an error page, silence past two and a half
// seconds) put the sign-in card up as if the person were signed out, and
// nothing asked again; and a press on the guest's door then forgot what the
// browser kept for their account. Here: what one answer from the session route
// says; the first ask; what the card's line says and when; how the door asks
// again and when it stops; what a press on the guest's door does with no
// answer, and after "nobody"; what the door does with a "someone" the page
// cannot take yet (a sign-in by hand is on its way); what entering and
// stopping leave behind;
// the door on the browser's own names, which are what the page runs it on;
// and that the page (src/main.js) hands all of this to the door, with the
// page's own text run. Nothing here touches the network or a real clock (the
// fetch, the time and the timers are made up), but for the one check that gives
// the door nothing at all, which says so.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  answerOf, askWho, createDoor, SILENT_MS, ASK_LIMIT_MS, WAITS_MS, THEN_EVERY_MS, GIVE_UP_MS, PRESS_MIN_MS, PRESS_MAX_MS,
  SOMEONE, NOBODY, NO_ANSWER, WAITING_LINE, STOPPED_LINE, WARNING_LINE, NOT_SIGNED_IN_LINE, SIGNING_IN_LINE,
} from '../src/door.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const count = (s, part) => s.split(part).length - 1;

// one turn of the loop: every promise chain waiting on what just happened has run
const flush = () => new Promise((r) => setImmediate(r));
const NOT_JSON = Symbol('not json');
const T0 = 1_000_000;
const U = { id: 'u1', username: 'ada' };

// A MADE-UP WORLD for one door: a clock that moves only when told, timers that
// fire in their order, a window and a document that only keep listeners, and a
// fetch whose every ask is answered by hand (or by `auto`).
function world({ keeps = false, hidden = false, abort = true, over = {}, build = (deps) => createDoor(deps) } = {}) {
  const w = { t: T0, calls: [], said: [], cautions: [], order: [], cameIn: [], nobodies: 0, keeps, keptAsked: 0, auto: null };
  const timers = new Map();
  let seq = 0;
  w.timers = timers;
  const target = () => {
    const ls = new Map();
    return {
      addEventListener(n, f) { if (!ls.has(n)) ls.set(n, []); ls.get(n).push(f); },
      removeEventListener(n, f) { const a = ls.get(n) || []; const i = a.indexOf(f); if (i >= 0) a.splice(i, 1); },
      fire(n) { for (const f of [...(ls.get(n) || [])]) f({ type: n }); },
      count(n) { return (ls.get(n) || []).length; },
    };
  };
  w.win = target();
  w.doc = Object.assign(target(), { visibilityState: hidden ? 'hidden' : 'visible' });
  const fetchFn = (url, opts) => {
    const c = { url, opts, at: w.t, hidden: w.doc.visibilityState === 'hidden', aborted: false, done: false, read: 0 };
    c.promise = new Promise((res, rej) => {
      c.answer = (status, body) => {
        c.done = true;
        res({ status, ok: status >= 200 && status < 300, json: async () => { c.read += 1; if (body === NOT_JSON) throw new SyntaxError('Unexpected token <'); return body; } });
      };
      c.fail = () => { c.done = true; rej(new TypeError('Failed to fetch')); };
      // as in a browser: cutting an ask that has already ended does nothing, so `aborted` means cut while on its way
      opts?.signal?.addEventListener('abort', () => {
        if (c.done) return;
        c.aborted = true; c.done = true;
        const e = new Error('The operation was aborted.'); e.name = 'AbortError'; rej(e);
      });
    });
    w.calls.push(c);
    if (w.auto) w.auto(c);
    return c.promise;
  };
  w.door = build({
    fetchFn,
    now: () => w.t,
    setTimer: (fn, ms) => { seq += 1; timers.set(seq, { at: w.t + ms, fn }); return seq; },
    clearTimer: (id) => { timers.delete(id); },
    win: w.win,
    doc: w.doc,
    abortable: abort ? () => new AbortController() : () => null,
    kept: () => { w.keptAsked += 1; if (w.keeps === 'throws') throw new Error('storage'); return w.keeps; },
    busy: () => !!w.busy,                  // a sign-in by hand is on its way (set by the checks that need one)
    say: (l, caution) => { w.said.push(l); w.cautions.push(caution); w.order.push('say'); },
    someone: (who) => { w.cameIn.push(who); w.order.push('someone'); },
    nobody: () => { w.nobodies += 1; w.order.push('nobody'); },
    ...over,
  });
  // time passes: every timer due by then fires in its order, with a full flush after each
  w.pass = async (ms) => {
    const end = w.t + ms;
    let fired = 0;
    await flush();
    for (;;) {
      let next = null;
      for (const [id, x] of timers) if (x.at <= end && (!next || x.at < next.x.at || (x.at === next.x.at && id < next.id))) next = { id, x };
      if (!next) break;
      timers.delete(next.id);
      fired += 1;
      assert.ok(fired <= 1_000, 'a thousand timers fired in one stretch of time: something sets them without end');
      w.t = Math.max(w.t, next.x.at);
      next.x.fn();
      await flush();
    }
    w.t = end;
    await flush();
  };
  w.last = () => w.calls[w.calls.length - 1];
  return w;
}
const quiet = (w, why = '') => {
  assert.equal(w.timers.size, 0, `a timer is left ${why}`);
  assert.equal(w.win.count('online'), 0, `still listening for the network ${why}`);
  assert.equal(w.doc.count('visibilitychange'), 0, `still listening for the tab ${why}`);
};
const listening = (w) => { assert.equal(w.win.count('online'), 1); assert.equal(w.doc.count('visibilitychange'), 1); };
// The first ask failed, the card is up, the line is said and the first wait (1.5 s) runs. The clock stands at T0.
const failed = async (opts) => { const w = world(opts); w.door.ask(); w.calls[0].fail(); await flush(); w.door.watch(); return w; };
// …and ten minutes of asking have gone by with every ask failing: the page has stopped asking.
const stoppedWorld = async (opts) => {
  const w = await failed(opts);
  w.auto = (c) => c.fail();
  await w.pass(602_500);
  w.auto = null;
  assert.equal(w.door.stopped, true);
  return w;
};

console.log('\nwhat one answer says (answerOf):');

await ok('someone is a 200 whose body says who, handed on as it came', () => {
  const a = answerOf(200, { user: U });
  assert.deepEqual(a, { is: SOMEONE, who: U });
  assert.equal(a.who, U);
  assert.deepEqual(answerOf(200, { user: { id: 7 } }), { is: SOMEONE, who: { id: 7 } });
});
await ok('nobody is a 200 whose body says user: null, exactly', () => {
  assert.deepEqual(answerOf(200, { user: null }), { is: NOBODY });
  assert.deepEqual(answerOf(200, { user: null, more: 1 }), { is: NOBODY });
});
await ok('any other status is no answer, whatever its body says', () => {
  for (const status of [0, 201, 204, 206, 304, 401, 403, 404, 429, 500, 502, 503, '200', undefined, null]) {
    for (const body of [{ user: U }, { user: null }]) assert.deepEqual(answerOf(status, body), { is: NO_ANSWER }, `${String(status)} ${JSON.stringify(body)}`);
  }
});
await ok('a 200 that does not say who is no answer', () => {
  const listWithId = Object.assign([], { id: 'u1' }), listWithUser = Object.assign([], { user: null });
  const bodies = [undefined, null, '', 'ok', 0, 1, true, false, [], [{ user: null }], listWithUser, {}, { ok: true }, { user: undefined }, { user: {} },
    { user: { username: 'ada' } }, { user: { id: '' } }, { user: { id: 0 } }, { user: { id: null } }, { user: 'u1' }, { user: [] }, { user: [U] },
    { user: listWithId }, { user: false }, { user: 0 }, { user: '' }, { user: true }, { user: 7 }];
  for (const body of bodies) assert.deepEqual(answerOf(200, body), { is: NO_ANSWER }, String(JSON.stringify(body)));
});

console.log('\none ask for a place that is not a door (askWho: Settings, the phone\'s page):');

await ok('it says who the site says this is; every way of not hearing is no answer, and it never rejects', async () => {
  const asks = [];
  const site = (status, body) => async (url, opts) => {
    asks.push({ url, opts });
    return { status, ok: status >= 200 && status < 300, json: async () => { if (body === NOT_JSON) throw new SyntaxError('Unexpected token <'); return body; } };
  };
  assert.deepEqual(await askWho(site(200, { user: U })), { is: SOMEONE, who: U });
  assert.deepEqual(await askWho(site(200, { user: null })), { is: NOBODY });
  const unheard = {
    'a 502 with a user in it': site(502, { user: U }), 'a 503': site(503, { error: 'busy' }), 'a 401': site(401, { user: null }),
    'a page': site(200, NOT_JSON), 'nothing in it': site(200, {}),
    'a fetch that throws': () => { throw new TypeError('no fetch'); }, 'a network that failed': async () => { throw new TypeError('Failed to fetch'); },
  };
  for (const [name, way] of Object.entries(unheard)) assert.deepEqual(await askWho(way), { is: NO_ANSWER }, name);
  assert.equal(asks.length, 7);
  for (const a of asks) {
    assert.equal(a.url, '/api/auth/me');
    assert.equal(a.opts.cache, 'no-store');
    assert.ok(a.opts.signal instanceof AbortSignal, 'an ask with nothing to end it');
  }
});
await ok('…and silence ends: it is cut after the same ten seconds as the door\'s own asks, where the browser can end a request', async () => {
  const had = Object.getOwnPropertyDescriptor(AbortSignal, 'timeout');
  const limits = [], ctl = new AbortController();
  const hung = (url, o) => new Promise((res, rej) => { o.signal.addEventListener('abort', () => rej(new Error('timed out'))); });
  try {
    Object.defineProperty(AbortSignal, 'timeout', { configurable: true, writable: true, value: (ms) => { limits.push(ms); return ctl.signal; } });
    const asked = askWho(hung);
    await flush();
    ctl.abort();
    assert.deepEqual(await asked, { is: NO_ANSWER });
    assert.deepEqual(limits, [ASK_LIMIT_MS]);
    Object.defineProperty(AbortSignal, 'timeout', { configurable: true, writable: true, value: undefined });
    let opts = null;
    assert.deepEqual(await askWho(async (url, o) => { opts = o; return { status: 200, json: async () => ({ user: null }) }; }), { is: NOBODY });
    assert.deepEqual(opts, { cache: 'no-store' });
  } finally { Object.defineProperty(AbortSignal, 'timeout', had); }
});

console.log('\nthe first ask:');

await ok('it asks the session route once, uncached, with nothing that could cut it short', async () => {
  const w = world();
  const p = w.door.ask();
  assert.equal(w.calls.length, 1);
  assert.equal(w.calls[0].url, '/api/auth/me');
  assert.deepEqual(w.calls[0].opts, { cache: 'no-store' });
  assert.equal(w.door.ask(), p, 'a second ask() is not the same promise');
  assert.equal(w.calls.length, 1);
  assert.equal(w.door.answer, null);
  w.calls[0].answer(200, { user: U });
  assert.equal(await p, U);
  assert.equal(w.door.answer, SOMEONE);
  assert.equal(w.door.ask(), p);
  assert.equal(w.calls.length, 1, 'asked again after its answer');
  assert.deepEqual(w.said, []);
});
await ok('nobody is handed back as null, and the door knows the site said so', async () => {
  const w = world();
  const p = w.door.ask();
  w.calls[0].answer(200, { user: null });
  assert.equal(await p, null);
  assert.equal(w.door.answer, NOBODY);
});
await ok('a 502, a 401, a page that is not JSON, a body that does not say, a failed network: null, and nothing is known', async () => {
  const ways = {
    'a 502 that names someone': (c) => c.answer(502, { user: U }),
    'a 401 that says nobody': (c) => c.answer(401, { user: null }),
    'a 200 that is not JSON': (c) => c.answer(200, NOT_JSON),
    'a 200 that does not say': (c) => c.answer(200, {}),
    'a network that failed': (c) => c.fail(),
  };
  for (const [name, way] of Object.entries(ways)) {
    const w = world();
    const p = w.door.ask();
    way(w.calls[0]);
    assert.equal(await p, null, name);
    assert.equal(w.door.answer, null, name);
  }
});
await ok('only a 200 is read at all', async () => {
  const w = world();
  const p = w.door.ask();
  w.calls[0].answer(502, { user: U });
  await p;
  assert.equal(w.calls[0].read, 0, 'an error page was read');
  const v = world();
  const q = v.door.ask();
  v.calls[0].answer(200, { user: U });
  await q;
  assert.equal(v.calls[0].read, 1);
});
await ok('a fetch that throws at once, or hands back what is no response, is no answer and never an error', async () => {
  const ways = {
    'throws at once': () => { throw new Error('no network'); },
    'rejects': () => Promise.reject(new TypeError('Failed to fetch')),
    'undefined': () => undefined,
    'null': () => null,
    'a number': () => 7,
    'a response with no json()': () => ({ status: 200 }),
    'a json() that throws': () => ({ status: 200, json: () => { throw new SyntaxError('x'); } }),
    'a json() that rejects': () => ({ status: 200, json: async () => { throw new SyntaxError('x'); } }),
  };
  for (const [name, fetchFn] of Object.entries(ways)) {
    const w = world({ over: { fetchFn } });
    assert.equal(await w.door.ask(), null, name);
    assert.equal(w.door.answer, null, name);
  }
  // and a response whose json() answers at once is read like any other
  const w = world({ over: { fetchFn: () => ({ status: 200, json: () => ({ user: U }) }) } });
  assert.equal(await w.door.ask(), U);
  assert.equal(w.door.answer, SOMEONE);
});
await ok('with nothing given at all it does not throw (in Node the ask fails on the address, before any network)', async () => {
  const d = createDoor();
  assert.equal(await d.ask(), null);
  assert.equal(d.answer, null);
  d.watch();
  assert.equal(d.line, WAITING_LINE);
  assert.equal(d.press(), true, 'by default nothing is kept, so the guest goes in');
  d.stop();                                // and no real timer is left behind: this file ends by itself
  assert.equal(d.line, '');
});
await ok('with no window, no document and nothing of the page\'s, it still asks again and hears either answer', async () => {
  // (a page that gives the door nothing: an error in what stands in for it would end this file, unhandled)
  for (const [body, is] of [[{ user: U }, SOMEONE], [{ user: null }, NOBODY]]) {
    const w = world({ over: { win: null, doc: null, kept: undefined, busy: undefined, say: undefined, someone: undefined, nobody: undefined } });
    w.door.ask(); w.calls[0].fail(); await flush();
    w.door.watch();
    assert.equal(w.door.line, WAITING_LINE);
    await w.pass(1_500);
    assert.equal(w.calls.length, 2, 'without a document it took itself for hidden');
    w.last().answer(200, body);
    await flush(); await flush();
    assert.equal(w.door.answer, is);
    assert.equal(w.door.line, '');
    quiet(w);
  }
});
await ok('a card whose line breaks leaves the door whole: the line is the door\'s already, and the next ask is on its way', async () => {
  const got = [];
  const w = world({ over: { say: (l) => { got.push([l, w.door.line]); throw new Error('page broke'); } } });
  w.door.ask(); w.calls[0].fail(); await flush();
  assert.throws(() => w.door.watch(), /page broke/);
  assert.deepEqual(got, [[WAITING_LINE, WAITING_LINE]]);
  await w.pass(1_500);
  assert.equal(w.calls.length, 2, 'the card broke and the door asked nothing more');
});
await ok('a way in that breaks is the page\'s to hear of; the answer handed back still stands', async () => {
  const seen = [];
  const on = (e) => { seen.push(e); };
  process.on('unhandledRejection', on);
  try {
    const w = world({ over: { someone: () => { throw new Error('page broke'); } } });
    const p = w.door.ask();
    w.door.watch();
    w.calls[0].answer(200, { user: U });
    assert.equal(await p, U);
    await flush(); await flush();
    assert.equal(seen.length, 1, 'the page\'s error was swallowed, or said twice');
    assert.equal(seen[0].message, 'page broke');
    assert.equal(w.door.answer, SOMEONE);
    quiet(w);
  } finally { process.off('unhandledRejection', on); }
});

console.log('\nbefore the card comes up:');

await ok('with no card up, a failed ask says nothing, asks nothing again and leaves nothing running', async () => {
  const w = world({ keeps: true });
  w.door.ask();
  w.calls[0].fail();
  await w.pass(60_000);
  assert.deepEqual(w.said, []);
  assert.deepEqual(w.cameIn, []);
  assert.equal(w.nobodies, 0);
  quiet(w);
  assert.equal(w.calls.length, 1);
  assert.equal(w.door.asking, false);
  assert.equal(w.door.line, '');
});
await ok('the remembered way: the site says who, the page takes them in itself, and the door has nothing left to do', async () => {
  const w = world({ keeps: true });
  const p = w.door.ask();
  w.calls[0].answer(200, { user: U });
  assert.equal(await p, U);
  w.door.entered();
  await w.pass(60_000);
  assert.deepEqual(w.said, []);
  assert.deepEqual(w.cameIn, [], 'the page was told to take in someone it had already taken in');
  assert.equal(w.nobodies, 0);
  quiet(w);
  assert.equal(w.calls.length, 1);
  w.door.entered();
  assert.deepEqual(w.said, []);
});

console.log('\nthe card comes up (watch):');

await ok('the site had already said nobody: the page hears it in a moment, once, and the card says nothing until the guest\'s door is pressed', async () => {
  const w = world({ keeps: true });
  w.door.ask();
  w.calls[0].answer(200, { user: null });
  await flush();
  w.door.watch();
  assert.equal(w.nobodies, 0, 'told inside watch(), before the card is up');
  await flush();
  assert.equal(w.nobodies, 1);
  w.door.watch();
  await flush();
  assert.equal(w.nobodies, 1, 'told twice');
  assert.deepEqual(w.said, []);
  quiet(w);
  assert.equal(w.keptAsked, 0, 'what the browser keeps was looked at before any press');
  await w.pass(60_000);
  assert.equal(w.calls.length, 1, 'the site was asked again, by itself, though it had said nobody');
  assert.equal(w.door.press(), false, 'a guest went in without hearing what it forgets');
  assert.deepEqual(w.said, [NOT_SIGNED_IN_LINE]);
  assert.equal(w.calls.length, 2, 'the press did not ask the site once more');
  await w.pass(PRESS_MIN_MS);
  assert.equal(w.door.press(), true);
  w.door.entered();
  await w.pass(60_000);
  assert.equal(w.calls.length, 2, 'the site was asked again after they went in');
  assert.equal(w.nobodies, 1);
  quiet(w);
});
await ok('the site had said who, too late for the remembered way: they come in a moment after the card', async () => {
  const w = world();
  w.door.ask();
  await w.pass(3_000);
  w.calls[0].answer(200, { user: U });
  await flush();
  assert.deepEqual(w.cameIn, [], 'taken in before the page said the card was its to give');
  w.door.watch();
  assert.deepEqual(w.cameIn, [], 'taken in inside watch()');
  await flush();
  assert.deepEqual(w.cameIn, [U]);
  assert.equal(w.cameIn[0], U);
  assert.deepEqual(w.said, []);
  quiet(w);
});
await ok('the first ask still on its way: silence for eight seconds from when it was made, then the line and a second ask beside it', async () => {
  const w = world();
  w.door.ask();
  await w.pass(1_000);
  w.door.watch();
  listening(w);
  assert.equal(w.timers.size, 1);
  await w.pass(6_999);                     // 7,999 ms from the ask
  assert.deepEqual(w.said, []);
  assert.equal(w.calls.length, 1);
  assert.equal(w.door.asking, false);
  await w.pass(1);
  assert.deepEqual(w.said, [WAITING_LINE]);
  assert.deepEqual(w.cautions, [false]);
  assert.equal(w.calls.length, 2);
  assert.equal(w.calls[1].url, '/api/auth/me');
  assert.equal(w.calls[1].opts.cache, 'no-store');
  assert.ok(w.calls[1].opts.signal instanceof AbortSignal, 'an ask-again cannot be cut short');
  assert.deepEqual(Object.keys(w.calls[1].opts).sort(), ['cache', 'signal']);
  assert.equal(w.door.asking, true);
  assert.equal(w.timers.size, 1, 'more than the new ask\'s limit is running');
  assert.equal(w.door.line, WAITING_LINE);
  assert.equal(SILENT_MS, 8_000);
});
await ok('a card that comes up after those eight seconds says so in a moment, not inside watch()', async () => {
  const w = world();
  w.door.ask();
  await w.pass(9_000);
  w.door.watch();
  assert.deepEqual(w.said, []);
  assert.equal(w.calls.length, 1);
  await w.pass(0);
  assert.deepEqual(w.said, [WAITING_LINE]);
  assert.equal(w.calls.length, 2);
});
await ok('the first ask answering while the card waits in silence: someone comes in, nobody is told, and nothing was ever said', async () => {
  const a = world();
  a.door.ask(); a.door.watch();
  await a.pass(3_000);
  a.calls[0].answer(200, { user: U });
  await flush();
  assert.deepEqual(a.cameIn, [U]);
  assert.deepEqual(a.said, []);
  quiet(a);
  await a.pass(60_000);
  assert.equal(a.calls.length, 1);

  const b = world();
  b.door.ask(); b.door.watch();
  await b.pass(3_000);
  b.calls[0].answer(200, { user: null });
  await flush();
  assert.equal(b.nobodies, 1);
  assert.deepEqual(b.cameIn, []);
  assert.deepEqual(b.said, []);
  quiet(b);
  await b.pass(60_000);
  assert.equal(b.calls.length, 1);
});
await ok('the first ask had ended without an answer: the card says so at once, and asks again a second and a half later', async () => {
  const w = await failed();
  assert.deepEqual(w.said, [WAITING_LINE], 'not said as the card came up');
  assert.deepEqual(w.cautions, [false]);
  assert.equal(w.calls.length, 1);
  assert.equal(w.timers.size, 1);
  listening(w);
  assert.equal(w.door.asking, true);
  await w.pass(1_499);
  assert.equal(w.calls.length, 1);
  await w.pass(1);
  assert.equal(w.calls.length, 2);
});
await ok('the first ask failing while the card waits in silence: said at once, the silence is over, one ask a second and a half later', async () => {
  const w = world();
  w.door.ask(); w.door.watch();
  await w.pass(2_000);
  assert.equal(w.timers.size, 1);
  w.calls[0].fail();
  await flush();
  assert.deepEqual(w.said, [WAITING_LINE]);
  assert.equal(w.timers.size, 1, 'the silence is still being timed beside the wait');
  assert.equal(w.calls.length, 1);
  await w.pass(1_499);
  assert.equal(w.calls.length, 1);
  await w.pass(1);                         // 3.5 s
  assert.equal(w.calls.length, 2);
  await w.pass(4_500);                     // 8 s, the second ask still on its way
  assert.equal(w.calls.length, 2, 'the eight seconds asked beside an ask already made');
  assert.deepEqual(w.said, [WAITING_LINE]);
  assert.equal(w.timers.size, 1);
});
await ok('the first ask failing after the door began to ask beside it changes nothing', async () => {
  const w = world();
  w.door.ask(); w.door.watch();
  await w.pass(8_000);
  assert.equal(w.calls.length, 2);
  w.calls[0].fail();
  await flush();
  assert.deepEqual(w.said, [WAITING_LINE]);
  assert.equal(w.calls.length, 2);
  assert.equal(w.timers.size, 1);
  assert.equal(w.calls[1].aborted, false);
});
await ok('a card that comes up in a tab nobody sees says its line and asks nothing until the tab is seen', async () => {
  const w = world({ hidden: true });
  w.door.ask(); w.door.watch();
  await w.pass(60_000);
  assert.equal(w.calls.length, 1);
  assert.deepEqual(w.said, [WAITING_LINE]);
  assert.equal(w.door.parked, true);
  assert.equal(w.timers.size, 0);
  w.doc.visibilityState = 'visible';
  w.doc.fire('visibilitychange');
  assert.equal(w.calls.length, 2);
  assert.equal(w.door.parked, false);
});

console.log('\nasking again:');

await ok('a deploy turning over: three answers that are no answer, then the site says who, and they come in', async () => {
  const w = world({ keeps: true });
  w.door.ask();
  w.calls[0].answer(502, {});
  await flush();
  w.door.watch();
  await w.pass(1_500);
  w.last().answer(502, NOT_JSON);
  await flush();
  await w.pass(3_000);
  w.last().answer(503, { user: null });
  await flush();
  assert.equal(w.nobodies, 0, 'an error page that says user: null was taken for the site saying nobody');
  await w.pass(6_000);
  assert.equal(w.calls.length, 4);
  w.last().answer(200, { user: U });
  await flush();
  assert.deepEqual(w.cameIn, [U]);
  assert.deepEqual(w.said, [WAITING_LINE, '']);
  quiet(w);
});
await ok('the waits between asks grow (1.5 s, 3 s, 6 s, 12 s), then hold at twenty seconds', async () => {
  const w = await failed();
  w.auto = (c) => c.fail();
  let n = 1;
  for (const ms of [1_500, 3_000, 6_000, 12_000, 20_000, 20_000, 20_000, 20_000]) {
    await w.pass(ms - 1);
    assert.equal(w.calls.length, n, `an ask came before its ${ms} ms were up`);
    await w.pass(1);
    n += 1;
    assert.equal(w.calls.length, n, `no ask after ${ms} ms`);
  }
  assert.deepEqual(WAITS_MS, [1_500, 3_000, 6_000, 12_000]);
  assert.equal(THEN_EVERY_MS, 20_000);
  assert.deepEqual(w.said, [WAITING_LINE], 'the line was said again, or changed, while nothing had changed');
});
await ok('an answer that is no answer is counted as one: nothing is told, and the next ask waits its turn', async () => {
  const ways = [(c) => c.answer(502, { user: U }), (c) => c.answer(401, { user: null }), (c) => c.answer(200, NOT_JSON), (c) => c.answer(200, { user: {} }), (c) => c.fail()];
  for (const [i, way] of ways.entries()) {
    const w = await failed();
    await w.pass(1_500);
    way(w.last());
    await flush();
    assert.deepEqual(w.cameIn, [], `way ${i}`);
    assert.equal(w.nobodies, 0, `way ${i}`);
    assert.equal(w.door.answer, null, `way ${i}`);
    assert.deepEqual(w.said, [WAITING_LINE], `way ${i}`);
    assert.equal(w.timers.size, 1, `way ${i}`);
    await w.pass(2_999);
    assert.equal(w.calls.length, 2, `way ${i}`);
    await w.pass(1);
    assert.equal(w.calls.length, 3, `way ${i}`);
  }
});
await ok('one ask at a time; one that says nothing is cut at ten seconds and counted once', async () => {
  const w = await failed();
  await w.pass(1_500);
  assert.equal(w.calls.length, 2);
  assert.equal(w.timers.size, 1);
  await w.pass(9_999);
  assert.equal(w.calls[1].aborted, false);
  assert.equal(w.calls.length, 2, 'a second ask went out beside one still on its way');
  await w.pass(1);
  assert.equal(w.calls[1].aborted, true, 'not cut at its limit');
  assert.equal(w.timers.size, 1, 'the cut ask was counted twice: two waits run');
  assert.equal(w.calls.length, 2);
  await w.pass(2_999);
  assert.equal(w.calls.length, 2);
  await w.pass(1);
  assert.equal(w.calls.length, 3);
  w.last().fail();
  await flush();
  await w.pass(5_999);
  assert.equal(w.calls.length, 3);
  await w.pass(1);
  assert.equal(w.calls.length, 4);
  assert.equal(ASK_LIMIT_MS, 10_000);
});
await ok('ten minutes with no answer and the page stops asking, says so, and asks nothing more by itself', async () => {
  const w = await failed();
  w.auto = (c) => c.fail();
  await w.pass(599_999);
  assert.equal(w.door.stopped, false);
  assert.deepEqual(w.said, [WAITING_LINE]);
  await w.pass(2_500);                     // 602,499: the ask that will find the ten minutes over is a millisecond away
  assert.equal(w.door.stopped, false);
  await w.pass(1);
  assert.equal(w.door.stopped, true);
  assert.equal(w.door.asking, false);
  assert.deepEqual(w.said, [WAITING_LINE, STOPPED_LINE]);
  assert.deepEqual(w.cautions, [false, false]);
  assert.equal(w.timers.size, 0);
  assert.equal(w.calls.length, 34, 'the first ask, four at the growing waits, twenty-nine at twenty seconds');
  await w.pass(3_600_000);
  assert.equal(w.calls.length, 34, 'asked again after it said it had stopped');
  listening(w);                            // the network coming back, or the tab seen again, can still start it
  assert.equal(GIVE_UP_MS, 600_000);
  assert.match(STOPPED_LINE, /for ten minutes/);
});
await ok('the ten minutes are over at exactly ten minutes, looked at when an ask ends without an answer', async () => {
  // an ask goes out at 590.0 s and is still on its way
  const edge = async () => {
    const w = await failed();
    w.auto = (c) => c.fail();
    await w.pass(562_499);
    w.auto = null;
    await w.pass(1);                       // the ask at 562.5 s stays on its way
    await w.pass(7_500);
    w.last().fail();                       // ended at 570.0 s: the next one is twenty seconds on
    await flush();
    await w.pass(20_000);
    assert.equal(w.last().at - T0, 590_000);
    assert.equal(w.last().done, false);
    return w;
  };
  const a = await edge();
  await a.pass(9_999);
  a.last().fail();                         // at 599,999 ms
  await flush();
  assert.equal(a.door.stopped, false);
  assert.equal(a.timers.size, 1);
  assert.deepEqual(a.said, [WAITING_LINE]);

  const b = await edge();
  await b.pass(9_999);
  assert.equal(b.door.stopped, false);
  await b.pass(1);                         // its limit, at 600,000 ms exactly
  assert.equal(b.door.stopped, true);
  assert.equal(b.last().aborted, true);
  assert.deepEqual(b.said, [WAITING_LINE, STOPPED_LINE]);
  assert.equal(b.timers.size, 0);
});
await ok('an ask-again that hears who this is: the line goes, then they come in, and nothing is left running', async () => {
  const w = await failed();
  await w.pass(1_500);
  w.last().answer(200, { user: U });
  await flush();
  assert.deepEqual(w.cameIn, [U]);
  assert.equal(w.cameIn[0], U);
  assert.deepEqual(w.said, [WAITING_LINE, '']);
  assert.deepEqual(w.cautions, [false, false]);
  assert.deepEqual(w.order, ['say', 'say', 'someone'], 'taken in before the line was taken away');
  quiet(w);
  assert.equal(w.door.asking, false);
  assert.equal(w.door.answer, SOMEONE);
  assert.equal(w.door.line, '');
  assert.equal(w.calls[1].aborted, false);
  await w.pass(60_000);
  assert.equal(w.calls.length, 2);
});
await ok('an ask-again that hears nobody is signed in: the line goes and the page is told; a press is then told what a guest\'s entry forgets', async () => {
  const w = await failed({ keeps: true });
  await w.pass(1_500);
  w.last().answer(200, { user: null });
  await flush();
  assert.equal(w.nobodies, 1);
  assert.deepEqual(w.cameIn, []);
  assert.deepEqual(w.said, [WAITING_LINE, '']);
  assert.deepEqual(w.order, ['say', 'say', 'nobody']);
  quiet(w);
  assert.equal(w.door.answer, NOBODY);
  assert.equal(w.keptAsked, 0);
  assert.equal(w.door.press(), false);
  assert.deepEqual(w.said, [WAITING_LINE, '', NOT_SIGNED_IN_LINE]);
  await w.pass(60_000);
  assert.equal(w.calls.length, 3, 'the press asked more than once more, or not at all');
  assert.equal(w.last().aborted, true);    // (that ask had its own limit)
  quiet(w);
});
await ok('the first real answer wins, whichever ask it came from; an ask still on its way is cut', async () => {
  const w = world();
  w.door.ask(); w.door.watch();
  await w.pass(8_000);
  assert.equal(w.calls.length, 2);
  w.calls[0].answer(200, { user: U });     // the first ask, late
  await flush();
  assert.deepEqual(w.cameIn, [U]);
  assert.equal(w.calls[1].aborted, true);
  quiet(w);

  // (with nothing to cut an ask with, both can answer: only the first counts)
  const a = world({ abort: false });
  a.door.ask(); a.door.watch();
  await a.pass(8_000);
  a.calls[1].answer(200, { user: null });
  await flush();
  a.calls[0].answer(200, { user: U });
  await flush();
  assert.equal(a.nobodies, 1);
  assert.deepEqual(a.cameIn, []);
  assert.equal(a.door.answer, NOBODY);

  const b = world({ abort: false });
  b.door.ask(); b.door.watch();
  await b.pass(8_000);
  b.calls[0].answer(200, { user: U });
  await flush();
  b.calls[1].answer(200, { user: null });
  await flush();
  assert.deepEqual(b.cameIn, [U]);
  assert.equal(b.nobodies, 0);
  assert.equal(b.door.answer, SOMEONE);
});
await ok('a real answer counts whenever it comes, past its limit too', async () => {
  const w = await failed({ abort: false });
  await w.pass(1_500);
  assert.deepEqual(w.calls[1].opts, { cache: 'no-store' });
  await w.pass(10_000);
  assert.equal(w.timers.size, 1);          // its limit passed: counted as no answer, the next wait runs
  assert.equal(w.calls.length, 2);
  w.calls[1].answer(200, { user: U });
  await flush();
  assert.deepEqual(w.cameIn, [U]);
  quiet(w);
  await w.pass(60_000);
  assert.equal(w.calls.length, 2);
});
await ok('a tab nobody sees asks nothing; seen again, it asks at once and its ten minutes begin afresh', async () => {
  const w = await failed();
  w.doc.visibilityState = 'hidden';
  w.doc.fire('visibilitychange');
  await w.pass(3_600_000);
  assert.equal(w.calls.length, 1);
  assert.equal(w.door.parked, true);
  assert.equal(w.timers.size, 0);
  assert.deepEqual(w.said, [WAITING_LINE]);
  assert.equal(w.door.stopped, false);
  assert.equal(w.door.asking, true);
  w.doc.fire('visibilitychange');          // still hidden
  assert.equal(w.calls.length, 1);
  w.doc.visibilityState = 'visible';
  w.doc.fire('visibilitychange');
  assert.equal(w.calls.length, 2, 'not asked the moment it was seen');
  assert.equal(w.door.parked, false);
  w.last().fail();
  await flush();
  assert.equal(w.door.stopped, false, 'the hour unseen was counted against the ten minutes');
  await w.pass(1_499);
  assert.equal(w.calls.length, 2);
  await w.pass(1);
  assert.equal(w.calls.length, 3);
});
await ok('the network coming back asks at once, drops the wait under way, and the waits begin again', async () => {
  const w = await failed();
  w.auto = (c) => c.fail();
  await w.pass(30_000);                    // asks at 1.5, 4.5, 10.5 and 22.5 s; the next would be at 42.5 s
  w.auto = null;
  assert.equal(w.calls.length, 5);
  w.win.fire('online');
  assert.equal(w.calls.length, 6);
  assert.equal(w.timers.size, 1, 'the wait under way was left running beside the new ask');
  w.win.fire('online');
  w.doc.fire('visibilitychange');
  assert.equal(w.calls.length, 6, 'a second ask went out beside one on its way');
  assert.deepEqual(w.said, [WAITING_LINE]);
  w.last().fail();
  await flush();
  await w.pass(1_499);
  assert.equal(w.calls.length, 6);
  await w.pass(1);
  assert.equal(w.calls.length, 7);
});
await ok('the network coming back while an ask is on its way asks nothing more, and the waits still begin again', async () => {
  const w = await failed();
  w.auto = (c) => c.fail();
  await w.pass(30_000);
  w.auto = null;
  await w.pass(12_500);                    // the ask at 42.5 s, on its way
  assert.equal(w.calls.length, 6);
  await w.pass(2_500);
  w.win.fire('online');
  assert.equal(w.calls.length, 6);
  w.last().fail();
  await flush();
  await w.pass(1_499);
  assert.equal(w.calls.length, 6);
  await w.pass(1);
  assert.equal(w.calls.length, 7, 'the next ask kept the long wait');
});
await ok('the network coming back in a tab nobody sees asks nothing', async () => {
  const w = await failed();
  w.doc.visibilityState = 'hidden';
  w.win.fire('online');
  assert.equal(w.calls.length, 1);
  await w.pass(60_000);
  assert.equal(w.calls.length, 1);
});
await ok('after the page stopped asking, the network coming back or the tab being seen starts it again, and the line says so', async () => {
  const w = await stoppedWorld();
  assert.equal(w.calls.length, 34);
  w.win.fire('online');
  assert.equal(w.calls.length, 35);
  assert.deepEqual(w.said, [WAITING_LINE, STOPPED_LINE, WAITING_LINE]);
  assert.equal(w.door.stopped, false);
  assert.equal(w.door.asking, true);
  w.last().answer(200, { user: U });
  await flush();
  assert.deepEqual(w.cameIn, [U]);
  assert.deepEqual(w.said, [WAITING_LINE, STOPPED_LINE, WAITING_LINE, '']);
  quiet(w);

  const v = await stoppedWorld();
  v.doc.visibilityState = 'hidden';
  v.doc.fire('visibilitychange');
  assert.equal(v.calls.length, 34);
  assert.equal(v.door.stopped, true);
  v.doc.visibilityState = 'visible';
  v.doc.fire('visibilitychange');
  assert.equal(v.calls.length, 35);
  assert.deepEqual(v.said, [WAITING_LINE, STOPPED_LINE, WAITING_LINE]);
  v.last().fail();                         // and its ten minutes are new: one failure does not stop it again
  await flush();
  assert.equal(v.door.stopped, false);
});
await ok('before the door has begun to ask again, the network and the tab change nothing', async () => {
  const w = world();
  w.door.ask(); w.door.watch();
  await w.pass(1_000);
  w.win.fire('online');
  w.doc.fire('visibilitychange');
  assert.equal(w.calls.length, 1);
  assert.deepEqual(w.said, []);
  assert.equal(w.timers.size, 1);
});

console.log('\nthe guest\'s door while there is no answer (press):');

await ok('a browser that keeps nothing for an account: the guest goes in, and the door goes on asking until told', async () => {
  const w = await failed({ keeps: false });
  assert.equal(w.door.press(), true);
  assert.equal(w.keptAsked, 1);
  assert.deepEqual(w.said, [WAITING_LINE]);
  assert.equal(w.door.warning, false);
  assert.equal(w.door.asking, true);
});
await ok('before anything was asked a press goes in, and what the browser keeps is not looked at', () => {
  const w = world({ keeps: true });
  assert.equal(w.door.press(), true);
  assert.equal(w.keptAsked, 0);
  assert.equal(w.calls.length, 0);
});
await ok('a browser that keeps something for an account: the first press is answered with what going in would forget', async () => {
  const w = await failed({ keeps: true });
  assert.equal(w.door.press(), false);
  assert.deepEqual(w.said, [WAITING_LINE, WARNING_LINE]);
  assert.deepEqual(w.cautions, [false, true]);
  assert.equal(w.door.warning, true);
  assert.equal(w.door.line, WARNING_LINE);
  assert.equal(w.keptAsked, 1);
  await w.pass(500);
  assert.equal(w.door.press(), false, 'a second press half a second later went in');
  assert.deepEqual(w.said, [WAITING_LINE, WARNING_LINE]);
});
await ok('a key held down never becomes a yes (four hundred presses, forty seconds)', async () => {
  const w = await failed({ keeps: true });
  w.auto = (c) => c.fail();
  assert.equal(w.door.press(), false);
  for (let i = 1; i < 400; i++) {
    await w.pass(100);
    assert.equal(w.door.press(), false, `press ${i + 1} went in`);
  }
  assert.deepEqual(w.said, [WAITING_LINE, WARNING_LINE, WAITING_LINE, WARNING_LINE]);
});
await ok('the second press counts from the last press, not from the warning', async () => {
  const w = await failed({ keeps: true });
  assert.equal(w.door.press(), false);
  await w.pass(1_499);
  assert.equal(w.door.press(), false);
  await w.pass(1_499);
  assert.equal(w.door.press(), false, 'a press 1,499 ms after the last one went in');
  await w.pass(1_500);
  assert.equal(w.door.press(), true);
  assert.equal(PRESS_MIN_MS, 1_500);
});
await ok('a second press a second and a half after the warning goes in, and so does one just under thirty seconds after', async () => {
  const a = await failed({ keeps: true });
  assert.equal(a.door.press(), false);
  await a.pass(1_500);
  assert.equal(a.door.press(), true);

  const b = await failed({ keeps: true });
  assert.equal(b.door.press(), false);
  await b.pass(29_999);
  assert.equal(b.door.press(), true);
});
await ok('at thirty seconds exactly a press still goes in; a millisecond later it is warned again, and the old take-back is dropped', async () => {
  const a = await failed({ keeps: true });
  assert.equal(a.door.press(), false);
  a.t += 30_000;                           // the clock alone: no timer has run
  assert.equal(a.door.press(), true);

  const b = await failed({ keeps: true });
  assert.equal(b.door.press(), false);
  assert.equal(b.timers.size, 2);          // the limit of the ask the press made, and the take-back
  b.t += 30_001;
  assert.equal(b.door.press(), false);
  assert.deepEqual(b.said, [WAITING_LINE, WARNING_LINE], 'the same warning was said twice');
  assert.equal(b.timers.size, 2, 'two take-backs run');
  b.t += 1_500;
  assert.equal(b.door.press(), true);

  // the thirty seconds count from the warning, not from the last press
  const c = await failed({ keeps: true });
  assert.equal(c.door.press(), false);
  c.t += 1_000;
  assert.equal(c.door.press(), false);
  c.t += 29_500;
  assert.equal(c.door.press(), false, 'a press thirty seconds and a half after the warning went in');
  assert.equal(PRESS_MAX_MS, 30_000);
});
await ok('after thirty seconds the warning is taken back, so the card never says "press again" when a press would warn', async () => {
  const w = await failed({ keeps: true });
  w.auto = (c) => c.fail();
  assert.equal(w.door.press(), false);
  await w.pass(29_999);
  assert.equal(w.door.warning, true);
  await w.pass(1);
  assert.equal(w.door.warning, false);
  assert.deepEqual(w.said, [WAITING_LINE, WARNING_LINE, WAITING_LINE]);
  assert.deepEqual(w.cautions, [false, true, false]);
  assert.equal(w.door.press(), false);
  assert.deepEqual(w.said, [WAITING_LINE, WARNING_LINE, WAITING_LINE, WARNING_LINE]);
  await w.pass(1_500);
  assert.equal(w.door.press(), true);
});
await ok('a press after the page stopped asking is warned, and the site is asked at once: the ten minutes begin afresh', async () => {
  const w = await stoppedWorld({ keeps: true });
  assert.equal(w.calls.length, 34);
  assert.equal(w.door.press(), false);
  assert.equal(w.calls.length, 35, 'the card said the site has not said yet, and nothing asked it');
  assert.deepEqual(w.said, [WAITING_LINE, STOPPED_LINE, WARNING_LINE]);
  assert.equal(w.door.stopped, false);
  assert.equal(w.door.asking, true);
  w.auto = (c) => c.fail();
  w.last().fail();
  await w.pass(PRESS_MAX_MS);
  assert.deepEqual(w.said, [WAITING_LINE, STOPPED_LINE, WARNING_LINE, WAITING_LINE]);
  // and when the site is back by then, they come in as themselves before a second press could count
  const b = await stoppedWorld({ keeps: true });
  assert.equal(b.door.press(), false);
  await b.pass(300);
  b.last().answer(200, { user: U });
  await flush();
  assert.deepEqual(b.cameIn, [U]);
  assert.deepEqual(b.said, [WAITING_LINE, STOPPED_LINE, WARNING_LINE, '']);
  quiet(b);
});
await ok('a press that warns in the middle of a long wait asks at once; one that goes in asks nothing', async () => {
  for (const keeps of [true, false]) {
    const w = await failed({ keeps });
    w.auto = (c) => c.fail();
    await w.pass(30_000);                    // asked at 1.5, 4.5, 10.5 and 22.5 s; the next is due at 42.5 s
    w.auto = null;
    assert.equal(w.calls.length, 5);
    assert.equal(w.door.press(), !keeps);
    assert.equal(w.calls.length, keeps ? 6 : 5);
    if (!keeps) continue;
    assert.equal(w.timers.size, 2);          // the limit of that ask, and the take-back
    w.last().answer(200, { user: U });
    await flush();
    assert.deepEqual(w.cameIn, [U]);
    quiet(w);
  }
});
await ok('a press in the first silent seconds is warned too, and the warning holds when the door begins to ask', async () => {
  const w = world({ keeps: true });
  w.door.ask(); w.door.watch();
  await w.pass(1_000);
  assert.equal(w.door.press(), false);
  assert.deepEqual(w.said, [WARNING_LINE]);
  assert.equal(w.calls.length, 1, 'a press asked beside the first ask');
  await w.pass(7_000);                     // 8 s: the door asks beside the first ask
  assert.equal(w.calls.length, 2);
  assert.deepEqual(w.said, [WARNING_LINE]);
  await w.pass(23_000);                    // 31 s: the take-back
  assert.deepEqual(w.said, [WARNING_LINE, WAITING_LINE]);
});
await ok('warned, and then the site says nobody is signed in: the words follow, with their own half minute, and the second press goes in', async () => {
  const w = await failed({ keeps: true });
  await w.pass(1_500);
  assert.equal(w.door.press(), false);
  await w.pass(100);
  w.last().answer(200, { user: null });
  await flush();
  assert.deepEqual(w.said, [WAITING_LINE, WARNING_LINE, NOT_SIGNED_IN_LINE]);
  assert.deepEqual(w.cautions, [false, true, true]);
  assert.equal(w.nobodies, 1);
  assert.deepEqual(w.order, ['say', 'say', 'say', 'nobody']);
  assert.equal(w.door.warning, true);
  assert.equal(w.door.asking, false);
  assert.equal(w.timers.size, 1);          // the take-back, and nothing else
  assert.equal(w.win.count('online') + w.doc.count('visibilitychange'), 0);
  assert.equal(w.calls.length, 2);
  // the two presses are counted from each other, whatever the site said between them
  await w.pass(PRESS_MIN_MS - 101);
  assert.equal(w.door.press(), false, 'a double click past the answer went in');
  assert.equal(w.door.line, NOT_SIGNED_IN_LINE);
  await w.pass(PRESS_MIN_MS);
  assert.equal(w.door.press(), true);
  w.door.entered();
  assert.deepEqual(w.said, [WAITING_LINE, WARNING_LINE, NOT_SIGNED_IN_LINE, '']);
  quiet(w);
});
await ok('…not pressed again, those words are taken back half a minute after the answer, and the next press is a first one', async () => {
  const w = await failed({ keeps: true });
  await w.pass(1_500);
  assert.equal(w.door.press(), false);
  await w.pass(5_000);
  w.last().answer(200, { user: null });
  await flush();
  await w.pass(PRESS_MAX_MS - 1);
  assert.equal(w.door.line, NOT_SIGNED_IN_LINE);
  await w.pass(1);
  assert.equal(w.door.line, '');
  assert.equal(w.door.warning, false);
  quiet(w);
  assert.equal(w.door.press(), false);
  assert.deepEqual(w.said, [WAITING_LINE, WARNING_LINE, NOT_SIGNED_IN_LINE, '', NOT_SIGNED_IN_LINE]);
  assert.equal(w.timers.size, 2);          // the take-back, and the limit of the ask made once more
});
await ok('warned, and then the site says who this is: the warning goes and they come in with everything kept', async () => {
  const w = await failed({ keeps: true });
  await w.pass(1_500);
  assert.equal(w.door.press(), false);
  w.last().answer(200, { user: U });
  await flush();
  assert.deepEqual(w.said, [WAITING_LINE, WARNING_LINE, '']);
  assert.deepEqual(w.cautions, [false, true, false]);
  assert.deepEqual(w.cameIn, [U]);
  assert.equal(w.door.warning, false);
  quiet(w);
});
await ok('warned and answered before the card was the door\'s: the words follow the answer, and the page is told when the card comes', async () => {
  const w = world({ keeps: true });
  w.door.ask();
  assert.equal(w.door.press(), false);
  assert.deepEqual(w.said, [WARNING_LINE]);
  w.calls[0].answer(200, { user: null });
  await flush();
  assert.deepEqual(w.said, [WARNING_LINE, NOT_SIGNED_IN_LINE]);
  assert.equal(w.nobodies, 0);
  assert.equal(w.timers.size, 1);          // the take-back, and nothing else
  w.door.watch();
  await flush();
  assert.equal(w.nobodies, 1);
  assert.deepEqual(w.said, [WARNING_LINE, NOT_SIGNED_IN_LINE]);
  await w.pass(PRESS_MAX_MS);
  assert.deepEqual(w.said, [WARNING_LINE, NOT_SIGNED_IN_LINE, '']);
  quiet(w);
});
await ok('a browser whose storage cannot be read keeps nothing: the guest goes in', async () => {
  const w = await failed({ keeps: 'throws' });
  assert.equal(w.door.press(), true);
  assert.equal(w.keptAsked, 1);
  assert.deepEqual(w.said, [WAITING_LINE]);
});

console.log('\nthe site says who this is while the page is busy (owed, offer):');

// A page that can be busy: a sign-in by hand is on its way, and "someone" is answered with "not now" (false).
// `offered` counts how many times the door asked the page.
const busyWorld = (opts = {}) => {
  let w = null;
  w = world({ ...opts, over: { someone: (who) => {
    w.offered += 1;
    if (w.busy) return false;
    w.cameIn.push(who); w.order.push('someone');
    if (w.entersOnTake) w.door.entered();
    return w.takes;
  } } });
  w.offered = 0; w.busy = true; w.takes = true; w.entersOnTake = false;
  return w;
};
// The first ask failed, the card is up, and the second ask is on its way (the clock stands at T0 + 1.5 s)…
const secondAsk = async (opts) => {
  const w = busyWorld(opts);
  w.door.ask(); w.calls[0].fail(); await flush(); w.door.watch();
  await w.pass(1_500);
  assert.equal(w.calls.length, 2);
  return w;
};
// …and it says someone, while the page is busy: the answer is owed.
const owedWorld = async (opts) => { const w = await secondAsk(opts); w.last().answer(200, { user: U }); await flush(); return w; };

await ok('the site says someone while a sign-in by hand is on its way: the page says not now, nobody comes in, and the door keeps the answer', async () => {
  const w = await owedWorld();
  assert.equal(w.offered, 1);
  assert.deepEqual(w.cameIn, []);
  assert.deepEqual(w.said, [WAITING_LINE, '']);
  assert.equal(w.door.answer, SOMEONE);
  quiet(w, 'with an answer owed');
  // and the door does not go on asking the page by itself, nor the site
  await w.pass(60_000);
  assert.equal(w.offered, 1);
  assert.equal(w.calls.length, 2);
  assert.deepEqual(w.said, [WAITING_LINE, '']);
});
await ok('a press on the guest\'s door is never a guest\'s entry then, whatever the browser keeps and however often: the card says what it waits for', async () => {
  for (const keeps of [true, false]) {
    const w = await owedWorld({ keeps });
    assert.equal(w.door.press(), false, `keeps ${keeps}`);
    assert.equal(w.offered, 2, 'the page was not asked again at the press');
    assert.deepEqual(w.said, [WAITING_LINE, '', SIGNING_IN_LINE]);
    assert.deepEqual(w.cautions, [false, false, false]);
    assert.equal(w.door.warning, false);
    // at once, after the moment a second press needs, and long after a warning would have been taken back
    assert.equal(w.door.press(), false);
    await w.pass(PRESS_MIN_MS);
    assert.equal(w.door.press(), false);
    await w.pass(PRESS_MAX_MS + 1);
    assert.equal(w.door.press(), false);
    assert.equal(w.offered, 5);
    assert.equal(w.said.length, 3);
    assert.deepEqual(w.cameIn, []);
    assert.equal(w.keptAsked, 0, 'what the browser keeps does not matter once the site has said who this is');
    quiet(w, 'while the answer is owed');
  }
});
await ok('when the page is free again and says so (offer), they come in as who the site said, once, and the line goes', async () => {
  for (const entersOnTake of [false, true]) {
    const w = await owedWorld({ keeps: true });
    w.entersOnTake = entersOnTake;
    assert.equal(w.door.press(), false);
    assert.equal(w.door.line, SIGNING_IN_LINE);
    w.busy = false;
    w.door.offer();
    assert.deepEqual(w.cameIn, [U], `entersOnTake ${entersOnTake}`);
    assert.deepEqual(w.said, [WAITING_LINE, '', SIGNING_IN_LINE, '']);
    assert.equal(w.offered, 3);
    w.door.offer();
    w.door.offer();
    assert.equal(w.offered, 3, 'an answer the page took was offered again');
    assert.equal(w.door.press(), true);
    assert.equal(w.said.length, 4);
    quiet(w, 'after the page took the answer');
  }
});
await ok('an offer with no press before it takes them in without a word on the card', async () => {
  const w = await owedWorld();
  w.busy = false;
  w.door.offer();
  assert.deepEqual(w.cameIn, [U]);
  assert.deepEqual(w.said, [WAITING_LINE, '']);
  assert.equal(w.offered, 2);
});
await ok('a press that finds the page free takes them in as themselves, not as a guest; the next press is the page\'s own', async () => {
  const w = await owedWorld({ keeps: true });
  w.busy = false;                 // (nobody told the door)
  assert.equal(w.door.press(), false);
  assert.deepEqual(w.cameIn, [U]);
  assert.deepEqual(w.said, [WAITING_LINE, '']);
  assert.equal(w.door.press(), true);
  assert.equal(w.keptAsked, 0);
});
await ok('before the card is the door\'s, a press with the site\'s "someone" in is swallowed, and the card coming up takes them in', async () => {
  const w = busyWorld({ keeps: true });
  w.busy = false;
  w.door.ask();
  await w.pass(3_000);
  w.calls[0].answer(200, { user: U });
  await flush();
  assert.equal(w.door.press(), false);
  assert.equal(w.offered, 0, 'the page was asked before the card was the door\'s');
  assert.deepEqual(w.said, []);
  w.door.offer();
  assert.equal(w.offered, 0);
  w.door.watch();
  assert.deepEqual(w.cameIn, []);
  await flush();
  assert.deepEqual(w.cameIn, [U]);
  assert.deepEqual(w.said, []);
  assert.equal(w.keptAsked, 0);
  quiet(w);
});
await ok('an offer with no answer yet asks the site at once; with nobody, a someone already taken, or after a stop it does nothing', async () => {
  // no answer yet
  let w = busyWorld();
  w.door.ask(); w.calls[0].fail(); await flush(); w.door.watch();
  w.door.offer();
  assert.equal(w.offered, 0);
  assert.deepEqual(w.said, [WAITING_LINE]);
  assert.equal(w.calls.length, 2, 'the sign-in by hand ended and the site was not asked');
  assert.equal(w.timers.size, 1);
  // the site says nobody
  w.last().answer(200, { user: null });
  await flush();
  assert.equal(w.nobodies, 1);
  w.door.offer();
  assert.equal(w.nobodies, 1);
  assert.equal(w.offered, 0);
  // someone, taken at once
  w = await secondAsk();
  w.busy = false;
  w.last().answer(200, { user: U });
  await flush();
  assert.deepEqual(w.cameIn, [U]);
  w.door.offer();
  assert.equal(w.offered, 1);
  assert.deepEqual(w.cameIn, [U]);
  // someone owed, and then everything ends
  w = await owedWorld({ keeps: true });
  w.door.stop();
  w.busy = false;
  w.door.offer();
  assert.equal(w.offered, 1);
  assert.deepEqual(w.cameIn, []);
  assert.equal(w.door.press(), true);
});
await ok('a sign-in that ends after the page stopped asking starts it again; before the door asks at all, in a hidden tab, or once they are in, an offer asks nothing', async () => {
  const w = await stoppedWorld();
  w.door.offer();
  assert.equal(w.calls.length, 35);
  assert.deepEqual(w.said, [WAITING_LINE, STOPPED_LINE, WAITING_LINE]);
  w.last().answer(200, { user: U });
  await flush();
  assert.deepEqual(w.cameIn, [U]);
  quiet(w);
  // before the card is the door's, and in its first silent seconds
  const early = world();
  early.door.ask();
  early.door.offer();
  early.door.watch();
  early.door.offer();
  assert.equal(early.calls.length, 1);
  assert.deepEqual(early.said, []);
  // in a tab nobody sees
  const unseen = await failed({ hidden: true });
  unseen.door.offer();
  assert.equal(unseen.calls.length, 1);
  // and once they are in, or the door has stopped
  for (const end of ['entered', 'stop']) {
    const over = await failed();
    over.door[end]();
    over.door.offer();
    assert.equal(over.calls.length, 1, end);
    quiet(over, end);
  }
});
await ok('going in takes the signing-in line away, and an answer still owed is still the page\'s to take', async () => {
  const w = await owedWorld({ keeps: true });
  assert.equal(w.door.press(), false);
  w.door.entered();
  assert.deepEqual(w.said, [WAITING_LINE, '', SIGNING_IN_LINE, '']);
  assert.equal(w.door.press(), true);
  quiet(w, 'after the entry');
  w.busy = false;
  w.door.offer();
  assert.deepEqual(w.cameIn, [U]);
  assert.equal(w.said.length, 4);
});
await ok('only an answer of exactly false is "not now": anything else the page answers is taken', async () => {
  for (const takes of [undefined, null, 0, '', true, 'yes']) {
    const w = await secondAsk();
    w.busy = false; w.takes = takes;
    w.last().answer(200, { user: U });
    await flush();
    assert.deepEqual(w.cameIn, [U], String(takes));
    w.door.offer();
    assert.equal(w.offered, 1, `the door offered again after the page answered ${String(takes)}`);
    assert.equal(w.door.press(), true);
  }
});
await ok('a page that takes the answer at a press: that press is still not a guest\'s entry, the line goes, and the next press is the page\'s own', async () => {
  let free = false, asked = 0;
  const w = world({ keeps: true, over: { someone: () => { asked += 1; return free; } } });
  w.door.ask(); w.calls[0].fail(); await flush(); w.door.watch();
  await w.pass(1_500);
  w.last().answer(200, { user: U });
  await flush();
  assert.equal(asked, 1);
  assert.equal(w.door.press(), false);
  assert.equal(w.door.line, SIGNING_IN_LINE);
  free = true;
  assert.equal(w.door.press(), false);
  assert.equal(w.door.line, '');
  assert.equal(asked, 3);
  assert.equal(w.door.press(), true);
  assert.equal(asked, 3);
});
await ok('a page that breaks while taking the answer is not asked again, and the break is not hidden', async () => {
  let asked = 0;
  const w = world({ keeps: true, over: { someone: () => { asked += 1; if (asked === 1) return false; throw new Error('page broke'); } } });
  w.door.ask(); w.calls[0].fail(); await flush(); w.door.watch();
  await w.pass(1_500);
  w.last().answer(200, { user: U });
  await flush();
  assert.throws(() => w.door.press(), /page broke/);
  assert.equal(w.door.press(), true);
  assert.equal(asked, 2);
  w.door.offer();
  assert.equal(asked, 2);
});
await ok('a warning, then the site says someone while the page is busy: "press again" is gone, and the press it asked for is not a guest\'s entry', async () => {
  const w = busyWorld({ keeps: true });
  w.door.ask(); w.calls[0].fail(); await flush(); w.door.watch();
  assert.equal(w.door.press(), false);
  assert.equal(w.door.line, WARNING_LINE);
  await w.pass(1_500);
  w.last().answer(200, { user: U });
  await flush();
  assert.deepEqual(w.said, [WAITING_LINE, WARNING_LINE, '']);
  assert.equal(w.door.warning, false);
  await w.pass(PRESS_MIN_MS);
  assert.equal(w.door.press(), false, 'the second press went in as a guest though the site had said who this is');
  assert.deepEqual(w.said, [WAITING_LINE, WARNING_LINE, '', SIGNING_IN_LINE]);
  assert.deepEqual(w.cameIn, []);
  assert.equal(w.keptAsked, 1);
});

console.log('\nthe site said nobody (the guest\'s door, and a sign-in by hand on its way):');

// The site has said nobody is signed in here, and the page has heard it. Nothing was ever said on the card.
const nobodyWorld = async (opts) => {
  const w = world(opts);
  w.door.ask(); w.calls[0].answer(200, { user: null }); await flush(); w.door.watch(); await flush();
  assert.equal(w.nobodies, 1);
  assert.deepEqual(w.said, []);
  return w;
};
// A sign-in ends by itself after thirty days, with the account's keys still in the browser (a sign-out forgets them).
await ok('in a browser that keeps something for an account the first press says what a guest\'s entry forgets, and the second goes in', async () => {
  const w = await nobodyWorld({ keeps: true });
  assert.equal(w.door.press(), false, 'a guest\'s entry forgot an account\'s keys without a word');
  assert.deepEqual(w.said, [NOT_SIGNED_IN_LINE]);
  assert.deepEqual(w.cautions, [true]);
  assert.equal(w.door.warning, true);
  assert.equal(w.keptAsked, 1);
  assert.equal(w.calls.length, 2, 'the site was not asked once more: they may have signed in from another tab since');
  assert.equal(w.timers.size, 2);          // the take-back, and the limit of that ask
  assert.equal(w.win.count('online') + w.doc.count('visibilitychange'), 0);
  await w.pass(PRESS_MIN_MS - 1);
  assert.equal(w.door.press(), false);
  await w.pass(PRESS_MIN_MS);
  assert.equal(w.door.press(), true);
  w.door.entered();
  assert.deepEqual(w.said, [NOT_SIGNED_IN_LINE, '']);
  assert.equal(w.nobodies, 1);
  quiet(w);
  // not pressed again: the words are taken back, and the next press is a first one
  const x = await nobodyWorld({ keeps: true });
  assert.equal(x.door.press(), false);
  await x.pass(PRESS_MAX_MS - 1);
  assert.equal(x.door.line, NOT_SIGNED_IN_LINE);
  await x.pass(1);
  assert.equal(x.door.line, '');
  quiet(x);
  assert.equal(x.door.press(), false);
  // nothing kept, or a browser whose storage cannot be read: a guest goes in at the first press, and nothing is said
  for (const keeps of [false, 'throws']) {
    const p = await nobodyWorld({ keeps });
    assert.equal(p.door.press(), true, String(keeps));
    assert.deepEqual(p.said, [], String(keeps));
    quiet(p, String(keeps));
  }
});
// …and "nobody" can be old news by the time of a press: they may have signed in from another tab since.
await ok('a press that is answered with the words asks the site once more, and a "someone" then (signed in from another tab since) takes them in', async () => {
  for (const abort of [true, false]) {
    const w = await nobodyWorld({ keeps: true, abort });
    assert.equal(w.calls.length, 1);
    assert.equal(w.door.press(), false);
    assert.equal(w.calls.length, 2, `the site was not asked once more (abort ${abort})`);
    assert.deepEqual(w.said, [NOT_SIGNED_IN_LINE]);
    await w.pass(400);
    w.last().answer(200, { user: U }); await flush();
    assert.deepEqual(w.cameIn, [U]);
    assert.deepEqual(w.said, [NOT_SIGNED_IN_LINE, '']);
    assert.equal(w.door.answer, SOMEONE);
    assert.equal(w.door.warning, false);
    assert.equal(w.nobodies, 1);
    quiet(w, 'after they came in');
    await w.pass(60_000);
    assert.equal(w.calls.length, 2);
    assert.deepEqual(w.cameIn, [U]);
  }
});
await ok('…any other answer to that ask changes nothing: the words stay, and the second press goes in', async () => {
  for (const [what, how] of Object.entries({
    'nobody again': (c) => c.answer(200, { user: null }),
    'a 502': (c) => c.answer(502, { user: U }),
    'no network': (c) => c.fail(),
    'not JSON': (c) => c.answer(200, NOT_JSON),
    'an answer that says nothing': (c) => c.answer(200, {}),
  })) {
    const w = await nobodyWorld({ keeps: true });
    assert.equal(w.door.press(), false, what);
    assert.equal(w.timers.size, 2, what);  // the take-back, and that ask's limit
    how(w.last()); await flush();
    assert.equal(w.door.answer, NOBODY, what);
    assert.deepEqual(w.said, [NOT_SIGNED_IN_LINE], what);
    assert.equal(w.nobodies, 1, what);
    assert.deepEqual(w.cameIn, [], what);
    assert.equal(w.timers.size, 1, what);
    await w.pass(PRESS_MIN_MS);
    assert.equal(w.door.press(), true, what);
    assert.equal(w.calls.length, 2, what);
  }
});
await ok('…one such ask at a time, with ten seconds to answer; after the take-back a press is a first one, and asks again', async () => {
  const w = await nobodyWorld({ keeps: true });
  assert.equal(w.door.press(), false);
  const c = w.last();
  await w.pass(PRESS_MIN_MS - 1);
  assert.equal(w.door.press(), false);     // swallowed
  assert.equal(w.calls.length, 2, 'a swallowed press asked');
  w.busy = true;                           // other words now: this press is warned anew, with that ask still on its way
  assert.equal(w.door.press(), false);
  assert.equal(w.calls.length, 2, 'two asks at once');
  w.busy = false;
  await w.pass(ASK_LIMIT_MS - PRESS_MIN_MS);         // 9,999 ms after it was made
  assert.equal(c.aborted, false, 'cut before its time');
  await w.pass(1);
  assert.equal(c.aborted, true, 'it has no limit');
  assert.equal(w.timers.size, 1, 'more than the take-back is left');
  await w.pass(PRESS_MAX_MS);
  assert.equal(w.door.line, '');
  quiet(w);
  assert.equal(w.door.press(), false);
  assert.equal(w.calls.length, 3, 'a press later on does not ask');
  w.last().answer(200, { user: U }); await flush();
  assert.deepEqual(w.cameIn, [U]);
});
await ok('…in a browser that cannot cut a request: past its limit the next press asks again, an older ask frees nothing, and a late "someone" counts, once', async () => {
  const w = await nobodyWorld({ keeps: true, abort: false });
  w.door.press();
  const old = w.last();
  await w.pass(PRESS_MAX_MS);              // its limit, and the take-back
  assert.deepEqual(w.said, [NOT_SIGNED_IN_LINE, '']);
  quiet(w);
  w.door.press();
  assert.equal(w.calls.length, 3, 'past its limit it still stands in the way');
  old.answer(200, { user: null }); await flush();
  assert.equal(w.timers.size, 2);
  w.busy = true;                           // other words now: this press is warned anew
  assert.equal(w.door.press(), false);
  assert.equal(w.calls.length, 3, 'the older ask let go of the newer one');
  // two of them say someone: they come in once
  const x = await nobodyWorld({ keeps: true, abort: false });
  x.door.press();
  const first = x.last();
  await x.pass(PRESS_MAX_MS);
  x.door.press();
  first.answer(200, { user: U }); await flush();
  assert.deepEqual(x.cameIn, [U]);
  quiet(x, 'after they came in');
  x.last().answer(200, { user: U }); await flush();
  assert.deepEqual(x.cameIn, [U], 'taken in twice');
  // and after a stop a late "someone" is nothing
  const z = await nobodyWorld({ keeps: true, abort: false });
  z.door.press();
  z.door.stop();
  z.last().answer(200, { user: U }); await flush();
  assert.deepEqual(z.cameIn, []);
  assert.equal(z.door.answer, NOBODY);
});
await ok('…with a sign-in by hand on its way that "someone" is owed to the page as any other is: never a guest\'s entry, and taken in when the form is refused', async () => {
  const w = await nobodyWorld({ keeps: true, over: { someone: (who) => { if (w.busy) return false; w.cameIn.push(who); return true; } } });
  assert.equal(w.door.press(), false);
  w.busy = true; w.door.sent();
  w.last().answer(200, { user: U }); await flush();
  assert.equal(w.door.answer, SOMEONE);
  assert.deepEqual(w.cameIn, []);
  assert.equal(w.door.press(), false);
  assert.equal(w.door.line, SIGNING_IN_LINE);
  w.busy = false; w.door.offer();
  assert.deepEqual(w.cameIn, [U]);
  assert.deepEqual(w.said, [NOT_SIGNED_IN_LINE, '', SIGNING_IN_LINE, '']);
  quiet(w, 'after they came in');
});
await ok('…a "someone" that comes after they went in as a guest is still delivered; before the card is the door\'s it waits for the card; and a hidden tab asks nothing', async () => {
  const w = await nobodyWorld({ keeps: true });
  w.door.press();
  await w.pass(PRESS_MIN_MS);
  assert.equal(w.door.press(), true);
  w.door.entered();
  assert.equal(w.last().aborted, false, 'the entry cut the ask that could still say who this is');
  quiet(w, 'after they went in');
  w.last().answer(200, { user: U }); await flush();
  assert.deepEqual(w.cameIn, [U]);
  const early = world({ keeps: true });    // the remembered way in is still playing: no card yet
  early.door.ask(); early.calls[0].answer(200, { user: null }); await flush();
  assert.equal(early.door.press(), false);
  assert.equal(early.calls.length, 2);
  early.last().answer(200, { user: U }); await flush();
  assert.deepEqual(early.cameIn, []);
  early.door.watch(); await flush();
  assert.deepEqual(early.cameIn, [U]);
  assert.equal(early.nobodies, 0, 'told "nobody" though the site has said someone since');
  const unseen = await nobodyWorld({ keeps: true, hidden: true });
  assert.equal(unseen.door.press(), false);
  assert.equal(unseen.calls.length, 1, 'asked from a tab nobody sees');
  assert.deepEqual(unseen.said, [NOT_SIGNED_IN_LINE]);
});
await ok('a sign-in form that is sent takes the words back: "press again" is no longer the way in, and the next press is warned anew', async () => {
  const w = await nobodyWorld({ keeps: true });
  w.busy = true; w.door.sent();            // no words are up: nothing to take back
  assert.deepEqual(w.said, []);
  quiet(w);
  w.busy = false;
  assert.equal(w.door.press(), false);
  w.busy = true; w.door.sent();
  assert.deepEqual(w.said, [NOT_SIGNED_IN_LINE, ''], 'the card still says "press again" while the form is on its way');
  assert.equal(w.door.warning, false);
  assert.equal(w.timers.size, 1);          // the limit of the ask that press made
  assert.equal(w.door.press(), false);
  assert.deepEqual(w.said, [NOT_SIGNED_IN_LINE, '', WARNING_LINE]);
  // with no answer yet the card goes back to saying that it waits
  const x = await failed({ keeps: true });
  await x.pass(1_500);
  assert.equal(x.door.press(), false);
  x.busy = true; x.door.sent();
  assert.deepEqual(x.said, [WAITING_LINE, WARNING_LINE, WAITING_LINE]);
  assert.deepEqual(x.cautions, [false, true, false]);
});
await ok('a press counts only when the words on the card are still the right ones: a sign-in by hand sent or ended in between changes them', async () => {
  const w = await nobodyWorld({ keeps: true });
  assert.equal(w.door.press(), false);
  w.busy = true;                           // the form is sent between the two presses
  await w.pass(PRESS_MIN_MS);
  assert.equal(w.door.press(), false, 'the yes was to other words');
  assert.deepEqual(w.said, [NOT_SIGNED_IN_LINE, WARNING_LINE]);
  assert.equal(w.timers.size, 2);          // the take-back, and the limit of the ask the first press made
  assert.equal(w.calls.length, 2, 'two asks at once');
  await w.pass(PRESS_MIN_MS);
  assert.equal(w.door.press(), true);
  // and the other way round: it ended, and nobody told the door
  const x = await nobodyWorld({ keeps: true });
  x.busy = true;
  assert.equal(x.door.press(), false);
  x.busy = false;
  await x.pass(PRESS_MIN_MS);
  assert.equal(x.door.press(), false);
  assert.deepEqual(x.said, [WARNING_LINE, NOT_SIGNED_IN_LINE]);
  await x.pass(PRESS_MIN_MS);
  assert.equal(x.door.press(), true);
});
await ok('while it is on its way a press is warned, as if the site had not said, and the second press goes in', async () => {
  const w = await nobodyWorld({ keeps: true });
  w.busy = true;
  assert.equal(w.door.press(), false, 'a guest\'s entry over a sign-in by hand');
  assert.deepEqual(w.said, [WARNING_LINE]);
  assert.deepEqual(w.cautions, [true]);
  assert.equal(w.calls.length, 2);
  assert.equal(w.timers.size, 2);          // the take-back, and the limit of the ask that press made
  await w.pass(PRESS_MIN_MS - 1);
  assert.equal(w.door.press(), false);
  await w.pass(PRESS_MIN_MS);
  assert.equal(w.door.press(), true);
  w.door.entered();
  assert.deepEqual(w.said, [WARNING_LINE, '']);
  quiet(w);
});
await ok('refused: the card says nobody is signed in here, with its own half minute, and the next press goes in', async () => {
  const w = await nobodyWorld({ keeps: true });
  w.busy = true;
  assert.equal(w.door.press(), false);
  await w.pass(1_000);
  w.busy = false;
  w.door.offer();
  assert.deepEqual(w.said, [WARNING_LINE, NOT_SIGNED_IN_LINE]);
  assert.deepEqual(w.cautions, [true, true]);
  assert.equal(w.timers.size, 2);          // the take-back, and the limit of the ask that press made
  assert.equal(w.calls.length, 2);
  assert.equal(w.door.press(), false, 'a double click past the refusal went in');
  await w.pass(PRESS_MAX_MS - 1);
  assert.equal(w.door.line, NOT_SIGNED_IN_LINE, 'the words have less than their own half minute');
  assert.equal(w.door.press(), true);
  await w.pass(1);
  assert.deepEqual(w.said, [WARNING_LINE, NOT_SIGNED_IN_LINE, '']);
  quiet(w);
  assert.equal(w.nobodies, 1);
  // with no press there was nothing to take back: a refused sign-in puts no words here (the form says why itself)
  const unpressed = await nobodyWorld({ keeps: true });
  unpressed.busy = true; unpressed.busy = false;
  unpressed.door.offer();
  assert.deepEqual(unpressed.said, []);
  assert.equal(unpressed.nobodies, 1);
  quiet(unpressed);
});
await ok('that warning is taken back after its thirty seconds and by an entry or a stop; with nothing kept a press goes in, and for a page that cannot say whether a form is on its way the site\'s word stands', async () => {
  const w = await nobodyWorld({ keeps: true });
  w.busy = true;
  w.door.press();
  await w.pass(PRESS_MAX_MS);
  assert.deepEqual(w.said, [WARNING_LINE, '']);
  quiet(w);
  assert.equal(w.door.press(), false);
  for (const end of ['entered', 'stop']) {
    const x = await nobodyWorld({ keeps: true });
    x.busy = true;
    x.door.press();
    x.door[end]();
    assert.deepEqual(x.said, [WARNING_LINE, ''], end);
    quiet(x, end);
    assert.equal(x.door.press(), true, end);
  }
  const plain = await nobodyWorld({ keeps: false });
  plain.busy = true;
  assert.equal(plain.door.press(), true);
  assert.deepEqual(plain.said, []);
  const broken = await nobodyWorld({ keeps: true, over: { busy: () => { throw new Error('page broke'); } } });
  assert.equal(broken.door.press(), false);
  assert.deepEqual(broken.said, [NOT_SIGNED_IN_LINE]);
  const mute = await nobodyWorld({ keeps: true, over: { busy: undefined } });       // (a page that gives the door no word on it)
  assert.equal(mute.door.press(), false);
  assert.deepEqual(mute.said, [NOT_SIGNED_IN_LINE]);
});

console.log('\nonce the person is in (entered):');

await ok('nothing more is asked or said, and an ask already on its way is left to end by itself', async () => {
  const w = await failed({ keeps: true });
  await w.pass(1_500);
  w.door.entered();
  assert.deepEqual(w.said, [WAITING_LINE, '']);
  quiet(w);
  assert.equal(w.calls[1].aborted, false, 'the ask on its way was cut, so a late "someone" could never come');
  assert.equal(w.door.asking, false);
  assert.equal(w.door.press(), true);
  assert.equal(w.keptAsked, 0);
  w.door.entered();
  assert.deepEqual(w.said, [WAITING_LINE, '']);
  await w.pass(60_000);
  assert.equal(w.calls.length, 2);
});
await ok('that ask saying who this is still takes them in as a sign-in would; saying nobody, or nothing, changes nothing', async () => {
  const a = await failed();
  await a.pass(1_500);
  a.door.entered();
  a.last().answer(200, { user: U });
  await flush();
  assert.deepEqual(a.cameIn, [U]);
  assert.deepEqual(a.said, [WAITING_LINE, '']);
  quiet(a);
  await a.pass(60_000);
  assert.equal(a.calls.length, 2);

  const b = await failed({ keeps: true });
  await b.pass(1_500);
  assert.equal(b.door.press(), false);
  b.door.entered();
  b.last().answer(200, { user: null });
  await flush();
  assert.equal(b.nobodies, 0, 'the page was told nobody is signed in after the person had gone in');
  assert.deepEqual(b.said, [WAITING_LINE, WARNING_LINE, '']);
  assert.equal(b.door.line, '');
  quiet(b);

  const c = await failed();
  await c.pass(1_500);
  c.door.entered();
  c.last().fail();
  await flush();
  quiet(c);
  await c.pass(60_000);
  assert.equal(c.calls.length, 2);
  assert.deepEqual(c.said, [WAITING_LINE, '']);
});
await ok('in before the card was the door\'s: watch() starts nothing, and only the ask already made can still answer', async () => {
  const a = world();
  a.door.ask(); a.door.entered(); a.door.watch();
  quiet(a);
  a.calls[0].answer(200, { user: U });
  await flush();
  assert.deepEqual(a.cameIn, [U]);
  assert.deepEqual(a.said, []);

  const b = world();
  b.door.ask(); b.door.entered(); b.door.watch();
  b.calls[0].answer(200, { user: null });
  await flush();
  assert.equal(b.nobodies, 0);

  const c = world();
  c.door.ask(); c.door.entered(); c.door.watch();
  c.calls[0].fail();
  await flush();
  quiet(c);
  assert.deepEqual(c.said, []);
  await c.pass(60_000);
  assert.equal(c.calls.length, 1);

  // and if the card was never the door's, a late answer is only kept
  const d = world();
  d.door.ask(); d.door.entered();
  d.calls[0].answer(200, { user: U });
  await flush();
  assert.deepEqual(d.cameIn, []);
  assert.equal(d.door.answer, SOMEONE);
});

console.log('\nstopped (stop):');

await ok('everything ends: the ask on its way is cut, the line goes, nothing is delivered and nothing can start again', async () => {
  const w = await failed({ keeps: true });
  await w.pass(1_500);
  assert.equal(w.door.press(), false);
  w.door.stop();
  assert.equal(w.calls[1].aborted, true);
  assert.deepEqual(w.said, [WAITING_LINE, WARNING_LINE, '']);
  assert.equal(w.door.line, '');
  quiet(w);
  w.door.watch(); w.door.entered(); w.door.stop();
  w.win.fire('online');
  assert.deepEqual(w.said, [WAITING_LINE, WARNING_LINE, '']);
  quiet(w);
  assert.equal(w.door.press(), true);
  await w.pass(60_000);
  assert.equal(w.calls.length, 2);
  assert.equal(w.door.asking, false);
  assert.equal(w.door.stopped, false);
});
await ok('an answer after a stop is not the door\'s to deliver, though the promise handed back still says what the first ask heard', async () => {
  const w = world();
  const p = w.door.ask();
  w.door.watch();
  w.door.stop();
  quiet(w);
  w.calls[0].answer(200, { user: U });
  await flush();
  assert.equal(w.door.answer, null);
  assert.deepEqual(w.cameIn, []);
  assert.equal(await p, U);
  assert.deepEqual(w.said, []);
});

console.log('\non the browser\'s own names, as the page runs it (the defaults):');

// THE PAGE gives the door only five things (kept, busy, say, someone, nobody): the fetch, the clock, the timers, the
// window, the document and the cut all come from the browser's own names. Here those names are pointed at a
// made-up world for one check at a time, and put back whatever happens.
const onDefaults = async (opts, fn) => {
  const names = ['fetch', 'setTimeout', 'clearTimeout', 'window', 'document', 'AbortController'];
  const had = names.map((n) => [n, Object.getOwnPropertyDescriptor(globalThis, n)]);
  const realNow = Date.now;
  try {
    const w = world({ ...opts, build: (deps) => {
      globalThis.fetch = deps.fetchFn; Date.now = deps.now;
      globalThis.setTimeout = deps.setTimer; globalThis.clearTimeout = deps.clearTimer;
      globalThis.window = deps.win; globalThis.document = deps.doc;
      if (opts.noAbort) globalThis.AbortController = undefined;
      return createDoor({ kept: deps.kept, busy: deps.busy, say: deps.say, someone: deps.someone, nobody: deps.nobody });
    } });
    await fn(w);
  } finally {
    Date.now = realNow;
    for (const [n, d] of had) { if (d) Object.defineProperty(globalThis, n, d); else delete globalThis[n]; }
  }
};

await ok('on the browser\'s own clock and timers: the waits, the warning and the second press keep their times, and an answer leaves nothing running', async () => {
  await onDefaults({ keeps: true }, async (w) => {
    w.door.ask(); w.calls[0].fail(); await flush(); w.door.watch();
    assert.deepEqual(w.said, [WAITING_LINE]);
    await w.pass(WAITS_MS[0] - 1);
    assert.equal(w.calls.length, 1, 'asked again before the first wait was over');
    await w.pass(1);
    assert.equal(w.calls.length, 2, 'not asked again when the first wait was over');
    assert.equal(w.door.press(), false);
    assert.equal(w.door.line, WARNING_LINE);
    await w.pass(PRESS_MIN_MS - 1);
    assert.equal(w.door.press(), false, 'a second press too soon went in');
    await w.pass(PRESS_MIN_MS);
    assert.equal(w.door.press(), true, 'a second press in good time did not go in');
    w.last().answer(200, { user: U });
    await flush();
    assert.deepEqual(w.cameIn, [U]);
    quiet(w, 'after the answer');
  });
});
await ok('on the browser\'s own fetch and cut: every ask says no-store, the first carries no signal, every later one carries its own and is cut at its limit', async () => {
  await onDefaults({}, async (w) => {
    w.door.ask();
    assert.equal(w.calls[0].url, '/api/auth/me');
    assert.deepEqual(Object.keys(w.calls[0].opts), ['cache']);
    assert.equal(w.calls[0].opts.cache, 'no-store');
    w.calls[0].fail(); await flush(); w.door.watch();
    await w.pass(WAITS_MS[0]);
    assert.equal(w.calls.length, 2);
    assert.equal(w.calls[1].url, '/api/auth/me');
    assert.equal(w.calls[1].opts.cache, 'no-store');
    assert.ok(w.calls[1].opts.signal instanceof AbortSignal, 'the second ask cannot be cut');
    await w.pass(ASK_LIMIT_MS - 1);
    assert.equal(w.calls[1].aborted, false);
    await w.pass(1);
    assert.equal(w.calls[1].aborted, true, 'an ask past its limit was not cut');
    w.door.stop();
    quiet(w, 'after the stop');
  });
});
await ok('…and in a browser with no AbortController the door still asks: an ask past its limit is left alone and the next one is made', async () => {
  await onDefaults({ noAbort: true }, async (w) => {
    w.door.ask(); w.calls[0].fail(); await flush(); w.door.watch();
    await w.pass(WAITS_MS[0]);
    assert.equal(w.calls.length, 2);
    assert.deepEqual(Object.keys(w.calls[1].opts), ['cache']);
    await w.pass(ASK_LIMIT_MS);
    assert.equal(w.calls[1].aborted, false);
    assert.equal(w.calls[1].done, false);
    await w.pass(WAITS_MS[1]);
    assert.equal(w.calls.length, 3, 'the door stopped asking behind an ask it could not cut');
    w.door.stop();
    quiet(w, 'after the stop');
  });
});
await ok('on the browser\'s own window and document: the network coming back asks at once, a hidden tab asks nothing, and a tab seen again asks', async () => {
  await onDefaults({}, async (w) => {
    w.door.ask(); w.calls[0].fail(); await flush(); w.door.watch();
    listening(w);
    w.win.fire('online');
    await flush();
    assert.equal(w.calls.length, 2, 'the network came back and nothing was asked');
    w.calls[1].fail();
    await flush();
    w.doc.visibilityState = 'hidden';
    w.doc.fire('visibilitychange');
    await w.pass(60_000);
    assert.equal(w.calls.length, 2, 'a hidden tab asked');
    w.doc.visibilityState = 'visible';
    w.doc.fire('visibilitychange');
    await flush();
    assert.equal(w.calls.length, 3, 'the tab was seen again and nothing was asked');
    w.door.stop();
    quiet(w, 'after the stop');
  });
});
await ok('on the browser\'s own clock: ten minutes without an answer and the page stops asking, still listening for the network and the tab', async () => {
  await onDefaults({}, async (w) => {
    w.door.ask(); w.calls[0].fail(); await flush(); w.door.watch();
    w.auto = (c) => c.fail();
    await w.pass(GIVE_UP_MS - 1_000);
    assert.equal(w.door.stopped, false, 'the page stopped asking before ten minutes were over');
    assert.equal(w.door.line, WAITING_LINE);
    await w.pass(21_000);
    assert.equal(w.door.stopped, true, 'ten minutes without an answer and the page still asks');
    assert.equal(w.door.line, STOPPED_LINE);
    assert.equal(w.timers.size, 0);
    listening(w);
    w.door.stop();
    quiet(w, 'after the stop');
  });
});

console.log('\nwhatever happens, in whatever order:');

await ok('a thousand random walks, the same every run, never break what the door promises', async () => {
  const rng = (seed) => () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const LINES = ['', WAITING_LINE, STOPPED_LINE, WARNING_LINE, NOT_SIGNED_IN_LINE, SIGNING_IN_LINE];
  const seen = { warned: 0, stopped: 0, someone: 0, nobody: 0, notSignedIn: 0, wentInPastWarning: 0, parked: 0, enteredLate: 0, held: 0, owedTaken: 0, tookAtPress: 0, warnedAfterNobody: 0, wordsWereOld: 0, replaced: 0, tookBackAtSent: 0 };
  const WALKS = 1_000;
  for (let seed = 1; seed <= WALKS; seed++) {
    const r = rng(seed);
    const pick = (list) => list[Math.floor(r() * list.length)];
    const keeps = r() < 0.7, abort = r() < 0.85, pageLike = r() < 0.5, startsHidden = r() < 0.15;
    let busy = r() < 0.5;       // a sign-in by hand is on its way: the page answers "someone" with "not now"
    let everBusy = busy;
    let w = null;
    let frozen = null;          // after entered() or stop(): the asks made and the lines said by then
    let ended = null;           // after stop(): what had been delivered by then
    let watched = false;        // the card became the door's (before any stop)
    let firstReal = null;       // the first real answer given while the door could still hear one…
    let replaced = false;       // …unless a "someone" asked for after a "nobody" took its place
    const onceMore = new Set(); // the asks a press made after "nobody"
    const onItsWay = (c) => !c.done && w.t - c.at < ASK_LIMIT_MS;
    let expectIn = 0;           // how many times the page should have taken someone in by now: none, or one
    let refused = false;        // the page has said "not now" to a "someone"
    let lastPress = -Infinity;
    let woke = null;            // when the door was last given a reason to ask afresh
    const trail = [];
    const mark = {};
    const freeze = () => { if (!frozen) frozen = { calls: Math.max(w.calls.length, 1), said: w.said.length, nobodies: w.nobodies }; };
    // THE PAGE. Busy, it answers "not now". Free, it takes them in: half the worlds do what the page does (someone
    // coming in goes through the way in, which tells the door, and the answer is true), the other half answer
    // nothing at all, which is taken too
    const over = { busy: () => busy, someone: (who) => {
      if (busy) return false;
      w.cameIn.push(who); w.order.push('someone');
      if (!pageLike) return undefined;
      w.door.entered(); freeze();
      return true;
    } };
    // THE PAGE IS ASKED to take someone in at these moments only: a "someone" heard while the card is the door's,
    // the card becoming the door's with a "someone" already in, a press on the guest's door before anyone is
    // in, and an offer. The first such moment the page is free, it takes them in, once
    const pageAsked = () => {
      if (ended || !watched || firstReal !== SOMEONE || expectIn) return;
      if (busy) { refused = true; return; }
      expectIn = 1;
      if (refused) mark.owedTaken = true;
    };
    w = world({ keeps, hidden: startsHidden, abort, over });
    for (let i = 0; i < 60; i++) {
      const k = r();
      let what = '';
      const could = w.door.asking || w.door.stopped;   // it had begun to ask again, and has no answer yet
      let event = false;          // something that has it ask at once happens in this step
      if (k < 0.07) { what = 'ask'; w.door.ask(); }
      else if (k < 0.2) {
        what = 'watch';
        const firstWatch = !watched && !ended;
        if (!ended) watched = true;
        w.door.watch();
        if (firstWatch) pageAsked();
      }
      else if (k < 0.37) {
        const ms = pick([0, 1, 499, 1_500, 3_000, 8_000, 10_000, 20_000, 30_000, 120_000, 600_000]);
        what = `pass ${ms}`;
        await w.pass(ms);
      } else if (k < 0.39) {
        // a sign-in by hand is sent; half the time the door is told, as the page tells it (submitAuth)
        what = 'a sign-in is sent';
        busy = true; everBusy = true;
        if (r() < 0.5) {
          what += ', and the door is told';
          if (w.door.warning) mark.tookBackAtSent = true;
          w.door.sent();
          assert.equal(w.door.warning, false, `seed ${seed}, step ${i}: ${trail.join(' | ')} | ${what}`);
        }
      }
      else if (k < 0.41) {
        // the sign-in by hand ends without taking anyone in, and the door is told (submitAuth, in the page)
        what = 'the sign-in fails, and the door is told';
        busy = false;
        event = w.door.answer === null;
        pageAsked();
        w.door.offer();
      } else if (k < 0.43) { what = 'the page is free, and nobody tells the door'; busy = false; }
      else if (k < 0.45) { what = 'offer'; event = w.door.answer === null; pageAsked(); w.door.offer(); }
      else if (k < 0.65) {
        const open = w.calls.filter((c) => !c.done);
        if (!open.length) what = 'nothing to answer';
        else {
          const c = pick(open), how = pick(['someone', 'nobody', '502', 'fail', 'not json']);
          what = `${how} to ask ${w.calls.indexOf(c)}`;
          const fresh = !ended && w.door.answer === null;
          // asked for after the site had said "nobody": a "someone" now is the newer word, and takes its place
          const newer = !ended && w.door.answer === NOBODY && onceMore.has(c) && how === 'someone';
          const wasIn = !!frozen;   // they had gone in already, before this answer
          if (how === 'someone') c.answer(200, { user: U });
          else if (how === 'nobody') c.answer(200, { user: null });
          else if (how === '502') c.answer(502, { user: U });
          else if (how === 'fail') c.fail();
          else c.answer(200, NOT_JSON);
          await flush();
          if (newer) { replaced = true; mark.replaced = true; }
          if (newer || (fresh && (how === 'someone' || how === 'nobody'))) {
            firstReal = how === 'someone' ? SOMEONE : NOBODY;
            if (how === 'someone') {
              pageAsked();
              // someone who had gone in already, taken in as themselves by an answer that came after
              if (wasIn && watched && expectIn) mark.enteredLate = true;
            }
          }
        }
      } else if (k < 0.8) {
        // THE GUEST'S DOOR: with no answer or after "nobody", in a browser that keeps something, a press goes in
        // only when the card said "press again" before it, in the words that are right now, and the last press was
        // at least a second and a half ago. And once the site has said who this is and the page has not taken them
        // in, a press is never a guest's entry: the page is asked again, and takes them in as themselves if it is free
        const owed = !frozen && firstReal === SOMEONE && !w.cameIn.length;
        const guarded = keeps && !frozen && w.calls.length > 0 && w.door.answer !== SOMEONE;
        // ("nobody" is old news while a sign-in by hand is on its way)
        const right = w.door.answer === NOBODY && !busy ? NOT_SIGNED_IN_LINE : WARNING_LINE;
        const before = w.door.line, t = w.t;
        const asked = w.calls.length, afterNobody = w.door.answer === NOBODY;
        if (owed) pageAsked();
        const went = w.door.press();
        if (afterNobody) for (const c of w.calls.slice(asked)) onceMore.add(c);
        what = `press: ${went}`;
        const ctx = `seed ${seed}, step ${i}: ${trail.join(' | ')} | ${what}`;
        if (owed) {
          assert.equal(went, false, ctx);
          if (watched && !busy) { assert.equal(w.cameIn.length, 1, ctx); mark.tookAtPress = true; }
          else {
            assert.equal(w.cameIn.length, 0, ctx);
            assert.equal(w.door.line, watched ? SIGNING_IN_LINE : before, ctx);
          }
        } else if (guarded) {
          assert.equal(went, before === right && t - lastPress >= PRESS_MIN_MS, ctx);
          if (!went) assert.equal(w.door.line, right, ctx);
          else mark.wentInPastWarning = true;
          lastPress = t;
          if (!went && before !== right) {
            if (w.door.answer === null) event = true;
            else {
              // after "nobody" the site is asked once more, unless an ask like that is on its way already; never from a tab nobody sees
              mark.warnedAfterNobody = true;
              if (w.doc.visibilityState === 'visible') assert.equal([...onceMore].filter(onItsWay).length, 1, ctx);
              else assert.equal(w.calls.length, asked, ctx);
            }
          } else assert.equal(w.calls.length, asked, ctx);   // (a press that goes in, or is swallowed, asks nothing)
          if (before !== right && (before === WARNING_LINE || before === NOT_SIGNED_IN_LINE)) mark.wordsWereOld = true;
        } else assert.equal(went, true, ctx);
        if (went && r() < 0.5) { w.door.entered(); freeze(); what += ', entered'; }
      } else if (k < 0.86) { what = 'online'; event = true; w.win.fire('online'); }
      else if (k < 0.95) {
        const to = w.doc.visibilityState === 'hidden' ? 'visible' : 'hidden';
        w.doc.visibilityState = to;
        w.doc.fire('visibilitychange');
        what = to;
        event = to === 'visible';
      } else if (k < 0.98) { what = 'entered'; w.door.entered(); freeze(); }
      else { what = 'stop'; w.door.stop(); freeze(); if (!ended) ended = { cameIn: w.cameIn.length }; }
      await flush();
      trail.push(what);

      const ctx = `seed ${seed}, step ${i}: ${trail.join(' | ')}`;
      const d = w.door;
      // one line at a time, said only when it changes; the caution goes with the two lines that say what a guest's entry forgets
      w.said.forEach((l, j) => {
        assert.notEqual(l, j ? w.said[j - 1] : '', ctx);
        assert.equal(w.cautions[j], l === WARNING_LINE || l === NOT_SIGNED_IN_LINE, ctx);
      });
      assert.equal(d.line, w.said.length ? w.said[w.said.length - 1] : '', ctx);
      assert.ok(LINES.includes(d.line), ctx);
      // the line says where the door stands
      assert.equal(d.warning, d.line === WARNING_LINE || d.line === NOT_SIGNED_IN_LINE, ctx);
      assert.ok(!(d.asking && d.stopped), ctx);
      if (d.asking) assert.ok(d.line === WAITING_LINE || d.line === WARNING_LINE, ctx);
      if (d.stopped) assert.ok(d.line === STOPPED_LINE || d.line === WARNING_LINE, ctx);
      if (d.line === WAITING_LINE) assert.equal(d.asking, true, ctx);
      if (d.line === STOPPED_LINE) assert.equal(d.stopped, true, ctx);
      if (d.line === NOT_SIGNED_IN_LINE) assert.equal(d.answer, NOBODY, ctx);
      // the signing-in line is said only while the site's "someone" is owed to a page that said "not now"
      if (d.line === SIGNING_IN_LINE) assert.ok(d.answer === SOMEONE && !w.cameIn.length && !frozen && watched, ctx);
      // the first real answer is the door's for good (but for a "someone" asked for after a "nobody"), and the door never makes one up
      assert.equal(d.answer, firstReal, ctx);
      // the page is told once at most: someone whenever the card was the door's and the page was free to take
      // them (asked at an answer, at the card coming up, at a press and at an offer), nobody only before the person went in
      assert.ok(w.cameIn.length <= 1 && w.nobodies <= 1 && (replaced || w.cameIn.length + w.nobodies <= 1), ctx);
      assert.equal(w.cameIn.length, expectIn, ctx);
      if (!everBusy) assert.equal(w.cameIn.length, firstReal === SOMEONE && watched ? 1 : 0, ctx);
      if (w.cameIn.length) assert.equal(w.cameIn[0], U, ctx);
      if (w.nobodies) assert.ok((firstReal === NOBODY || replaced) && watched, ctx);
      if (firstReal === NOBODY && watched && !frozen) assert.equal(w.nobodies, 1, ctx);
      // nothing is asked from a tab nobody sees, and one ask at a time
      assert.ok(w.calls.every((c) => c.url === '/api/auth/me' && c.opts.cache === 'no-store'), ctx);
      assert.ok(w.calls.slice(1).every((c) => !c.hidden), ctx);
      if (abort) assert.ok(w.calls.slice(1).filter((c) => !c.done).length <= 1, ctx);
      assert.ok(w.timers.size <= 2, ctx);
      assert.ok(w.win.count('online') <= 1 && w.doc.count('visibilitychange') <= 1, ctx);
      // while it asks, an ask or a wait is always running, with the warning's take-back beside it; only a hidden tab waits to be seen
      if (d.asking) {
        if (d.parked) assert.equal(w.doc.visibilityState, 'hidden', ctx);
        assert.equal(w.timers.size, (d.parked ? 0 : 1) + (d.warning ? 1 : 0), ctx);
      }
      // the network back, the tab seen, a press that warned, a sign-in that ended: an ask is on its way at once, and the ten minutes begin afresh
      if (event && could && w.doc.visibilityState === 'visible') {
        woke = w.t;
        assert.ok(d.asking && w.calls.slice(1).some((c) => !c.done && w.t - c.at < ASK_LIMIT_MS), ctx);
      }
      if (d.stopped && woke !== null) assert.ok(w.t - woke >= GIVE_UP_MS, ctx);
      // an answer, an entry or a stop leaves nothing running (but, after "nobody", the take-back of a warning and the limit of the ask made once more)
      if (d.answer !== null || frozen) {
        const once = d.answer === NOBODY && !frozen && [...onceMore].some(onItsWay);
        assert.equal(w.timers.size, (d.warning ? 1 : 0) + (once ? 1 : 0), ctx);
        assert.equal(w.win.count('online') + w.doc.count('visibilitychange'), 0, ctx);
        assert.equal(d.asking, false, ctx);
        assert.equal(d.stopped, false, ctx);
      }
      if (frozen) {
        assert.ok(w.calls.length <= frozen.calls, ctx);
        assert.equal(w.said.length, frozen.said, ctx);
        assert.equal(w.nobodies, frozen.nobodies, ctx);
        assert.equal(d.line, '', ctx);
        assert.equal(d.press(), true, ctx);
      }
      if (ended) assert.equal(w.cameIn.length, ended.cameIn, ctx);
      // waiting to be seen is a way of asking: over with the answer, the entry or the stop
      if (d.parked) { mark.parked = true; assert.equal(d.asking, true, ctx); }
    }
    if (w.said.includes(WARNING_LINE)) seen.warned += 1;
    if (w.said.includes(STOPPED_LINE)) seen.stopped += 1;
    if (w.said.includes(NOT_SIGNED_IN_LINE)) seen.notSignedIn += 1;
    if (w.said.includes(SIGNING_IN_LINE)) seen.held += 1;
    if (w.cameIn.length) seen.someone += 1;
    if (w.nobodies) seen.nobody += 1;
    for (const key of ['wentInPastWarning', 'parked', 'enteredLate', 'owedTaken', 'tookAtPress', 'warnedAfterNobody', 'wordsWereOld', 'replaced', 'tookBackAtSent']) if (mark[key]) seen[key] += 1;
  }
  // and the walks do go where the promises matter (counted once; the walks are the same every run)
  for (const [what, n] of Object.entries(seen)) assert.ok(n >= 3, `only ${n} of ${WALKS} walks reached "${what}": ${JSON.stringify(seen)}`);
});

console.log('\nthe words:');

await ok('each line is a plain sentence or two, and says what the door does', () => {
  for (const [name, l] of Object.entries({ WAITING_LINE, STOPPED_LINE, WARNING_LINE, NOT_SIGNED_IN_LINE, SIGNING_IN_LINE })) {
    assert.match(l, /^[A-Z]/, name);
    assert.match(l, /\.$/, name);
    assert.ok(!/[-—–!]|  /.test(l), `${name} has a dash, an exclamation mark or a double space`);
    assert.ok(l.length <= 200, `${name} is ${l.length} characters`);
  }
  const first = 'The site has not said yet whether you are signed in here.';
  assert.ok(WAITING_LINE.startsWith(first + ' ') && WARNING_LINE.startsWith(first + ' '), 'the warning does not begin as the line it replaces');
  assert.match(WARNING_LINE, / Press again to go in as a guest\.$/);
  assert.match(WARNING_LINE, / forgets the AI keys and settings the last account saved here/);
  assert.match(NOT_SIGNED_IN_LINE, /^You are not signed in here\. /);
  assert.match(NOT_SIGNED_IN_LINE, / forgets the AI keys and settings the last account saved here/);
  assert.match(STOPPED_LINE, / Reload the page to ask again\.$/);
  assert.match(SIGNING_IN_LINE, /^The site says you are signed in here\. /);
  // …and each ends with what happens next; only the two that say what a guest's entry forgets ask for a press
  assert.match(WAITING_LINE, / If you are, you will come in when it answers\.$/);
  assert.match(NOT_SIGNED_IN_LINE, /; signing in to it keeps them\. Press again to go in as a guest\.$/);
  assert.match(SIGNING_IN_LINE, / You will come in once it has answered the form you sent\.$/);
  for (const l of [WAITING_LINE, STOPPED_LINE, SIGNING_IN_LINE]) assert.ok(!/press/i.test(l), l);
  assert.equal(new Set([WAITING_LINE, STOPPED_LINE, WARNING_LINE, NOT_SIGNED_IN_LINE, SIGNING_IN_LINE, '']).size, 6);
  assert.equal(new Set([SOMEONE, NOBODY, NO_ANSWER]).size, 3);
});

console.log('\nthe page (src/main.js, src/brain.js, index.html, styles.css, package.json):');

const main = read('src/main.js');
const html = read('index.html');
const css = read('styles.css');
const brainSrc = read('src/brain.js');

await ok('the entrance asks who this is through the door, once, and nowhere else', () => {
  assert.match(main, /\nimport \{ createDoor \} from '\.\/door\.js';\n/);
  assert.equal(count(main, 'createDoor('), 1);
  assert.match(main, /import \{[^}]*\bkeptForAccount\b[^}]*\} from '\.\/brain\.js';/);
  assert.ok(main.includes('  const asked = door.ask();\n  const who = await withTimeout(asked, 2500, null);\n'), 'the entrance does not ask through the door');
  assert.equal(count(main, 'door.ask()'), 1);
  assert.deepEqual(main.split('\n').filter((l) => !l.trim().startsWith('//') && l.includes('/api/auth/me')), [], 'main.js still asks the session route by itself');
});
await ok('the card is handed to the door once, right after the remembered way and before the card shows', () => {
  assert.equal(count(main, 'door.watch()'), 1);
  const at = main.indexOf('  door.watch();\n');
  const remembered = main.indexOf('  if (who) {\n');
  assert.ok(remembered > 0 && at > remembered, 'the card is the door\'s before the remembered way is tried');
  const END = '    enterApp();\n    return;\n  }\n';
  const from = main.indexOf(END, remembered);
  assert.ok(from > 0 && from < at);
  const between = main.slice(from + END.length, at);
  assert.ok(between.split('\n').every((l) => l.trim() === '' || l.trim().startsWith('//')), 'something stands between the remembered way and the door');
  assert.ok(main.indexOf('\n  intro.dismiss();', at) > at, 'the card shows before the door has it');
});
await ok('the guest\'s door asks the door first, and whoever comes in, the door is told before anything else', () => {
  // a key held down is one press: its repeats are swallowed (Enter's only, so a held Tab still moves on)
  assert.ok(main.includes("$('login-skip')?.addEventListener('keydown', (e) => { if (e.repeat && e.key === 'Enter') e.preventDefault(); });"), 'a held Enter could press the guest\'s door twice');
  assert.ok(!/addEventListener\('click', \(\) => enterApp\(\)\)/.test(main));
  assert.equal(count(main, 'door.press()'), 1);
  const fn = main.slice(main.indexOf('function enterApp() {'), main.indexOf('enterApp.now = function'));
  const firstLine = fn.split('\n').slice(1).map((l) => l.trim()).find((l) => l && !l.startsWith('//'));
  assert.equal(firstLine, 'door.entered();');
  assert.equal(count(main, 'door.entered()'), 1);
  // the door is made before anything that can go in
  assert.ok(main.indexOf('const door = createDoor({') < main.indexOf("$('login-skip')?.addEventListener"));
  assert.ok(main.indexOf('const door = createDoor({') < main.indexOf("loginForm?.addEventListener('submit'"));
});

// THE PAGE'S OWN TEXT, RUN. The two pieces main.js gives the door are cut out of
// its source and run against a made-up page, so what is checked is what ships.
const cut = (src, from, to, keep) => {
  const a = src.indexOf(from);
  assert.ok(a >= 0, `main.js has no "${from}"`);
  assert.equal(count(src, from), 1, `main.js has "${from}" more than once`);
  const b = src.indexOf(to, a);
  assert.ok(b > a, `main.js has no "${to.trim()}" after "${from}"`);
  return src.slice(a, b + keep);
};
const fakeRow = () => {
  const r = { textContent: '', hidden: 'untouched', classes: new Set(), classList: { toggle(n, on) { if (on) r.classes.add(n); else r.classes.delete(n); } } };
  return r;
};
await ok('a press on the guest\'s door goes in on the door\'s word only; answered in words, the button stays in sight', () => {
  const src = cut(main, "$('login-skip')?.addEventListener('click', ", '\n});\n', 5);
  const press = (goesIn, over = {}) => {
    const did = [];
    const button = { scrollIntoView: (o) => { did.push(o); }, ...over, addEventListener: (type, f) => { button.pressed = f; } };
    new Function('$', 'door', 'enterApp', src)((id) => (id === 'login-skip' ? button : null), { press: () => { did.push('asked'); return goesIn; } }, () => { did.push('in'); });
    button.pressed({ currentTarget: button });
    return did;
  };
  assert.deepEqual(press(true), ['asked', 'in']);
  // the words open above the button: in a short window they would push it out of sight just as they say "Press again"
  assert.deepEqual(press(false), ['asked', { block: 'nearest' }]);
  assert.deepEqual(press(false, { scrollIntoView: undefined }), ['asked']);     // (a browser that cannot)
});
// the statement `const door = createDoor({ … });`, with stand-ins for everything it names
const wire = ({ make, loginWait, kept = () => false }) => {
  const src = cut(main, 'const door = createDoor({', '\n});\n', 4);
  const calls = { enterApp: 0, askProviders: 0 };
  const made = new Function('createDoor', 'keptForAccount', 'loginWait', 'enterApp', 'askProviders',
    `let account = null, authBusy = false;\n${src}\nreturn { door, set(a, b) { account = a; authBusy = b; }, who() { return account; } };`)(
    make, kept, loginWait, () => { calls.enterApp += 1; }, () => { calls.askProviders += 1; });
  return { made, calls };
};

await ok('what the page gives the door: what brain.js keeps, the card\'s line, the way in, and the sign-in buttons asked again', () => {
  let opts = null;
  const row = fakeRow();
  const kept = () => true;
  const { made, calls } = wire({ make: (o) => { opts = o; return { fake: true }; }, loginWait: row, kept });
  assert.deepEqual(made.door, { fake: true });
  assert.deepEqual(Object.keys(opts).sort(), ['busy', 'kept', 'nobody', 'say', 'someone']);
  assert.equal(opts.kept, kept);
  assert.equal(opts.busy(), false);
  made.set(null, true);
  assert.equal(opts.busy(), true, 'a sign-in by hand on its way is not said to the door');
  made.set(null, false);
  // the line: its words set, emptied without, never hidden (it stays in the page for a screen reader), and the caution only when asked
  opts.say('The site has not said yet.', false);
  assert.equal(row.textContent, 'The site has not said yet.');
  assert.equal(row.classes.has('caution'), false);
  opts.say('Going in forgets.', true);
  assert.equal(row.textContent, 'Going in forgets.');
  assert.equal(row.classes.has('caution'), true);
  opts.say('', false);
  assert.equal(row.textContent, '');
  assert.equal(row.classes.has('caution'), false);
  assert.equal(row.hidden, 'untouched', 'the page hides the line again: a screen reader may not read out a line that appears already filled');
  // someone: taken in as a sign-in would be (true). An account already in: nothing to do (true). A sign-in by
  // hand on its way: not now (false), and nobody comes in
  assert.equal(opts.someone(U), true);
  assert.equal(made.who(), U);
  assert.equal(calls.enterApp, 1);
  assert.equal(opts.someone({ id: 'u2' }), true);
  assert.equal(made.who(), U, 'a late answer replaced the account already in');
  assert.equal(calls.enterApp, 1);
  made.set(null, true);
  assert.equal(opts.someone(U), false, 'a late answer was not held back for a sign-in by hand');
  assert.equal(made.who(), null, 'a late answer came in over a sign-in by hand');
  assert.equal(calls.enterApp, 1);
  // an account comes first: the sign-in by hand that worked leaves authBusy set, and the answer is taken as done
  made.set(U, true);
  assert.equal(opts.someone({ id: 'u2' }), true);
  assert.equal(made.who(), U);
  assert.equal(calls.enterApp, 1);
  // nobody: the sign-in buttons are asked for again, and nothing else
  assert.equal(calls.askProviders, 0);
  opts.nobody();
  assert.equal(calls.askProviders, 1);
  assert.equal(calls.enterApp, 1);
  // a page without the row does not break the door
  let bare = null;
  wire({ make: (o) => { bare = o; return {}; }, loginWait: null });
  bare.say('x', true);
  bare.say('', false);
});
await ok('the real door under the page\'s own hands: no answer, the line, the warning, then the site says who and they come in', async () => {
  const row = fakeRow();
  let page = null;
  const w = world({ build: (deps) => { page = wire({ make: (o) => createDoor({ ...deps, ...o }), loginWait: row, kept: () => true }); return page.made.door; } });
  w.door.ask();
  w.calls[0].fail();
  await flush();
  assert.equal(row.textContent, '');
  w.door.watch();
  assert.equal(row.textContent, WAITING_LINE);
  assert.equal(row.classes.has('caution'), false);
  assert.equal(w.door.press(), false);
  assert.equal(row.textContent, WARNING_LINE);
  assert.equal(row.classes.has('caution'), true);
  await w.pass(1_500);
  w.last().answer(200, { user: U });
  await flush();
  assert.equal(row.textContent, '');
  assert.equal(row.hidden, 'untouched');
  assert.equal(row.classes.has('caution'), false);
  assert.equal(page.made.who(), U);
  assert.equal(page.calls.enterApp, 1);
  assert.equal(page.calls.askProviders, 0);
});
await ok('…and when the site says nobody after a warning: the card says so, and the sign-in buttons are asked for', async () => {
  const row = fakeRow();
  let page = null;
  const w = world({ build: (deps) => { page = wire({ make: (o) => createDoor({ ...deps, ...o }), loginWait: row, kept: () => true }); return page.made.door; } });
  w.door.ask();
  w.calls[0].answer(502, {});
  await flush();
  w.door.watch();
  assert.equal(w.door.press(), false);
  await w.pass(1_500);
  w.last().answer(200, { user: null });
  await flush();
  assert.equal(row.textContent, NOT_SIGNED_IN_LINE);
  assert.equal(row.hidden, 'untouched');
  assert.equal(row.classes.has('caution'), true);
  assert.equal(page.calls.askProviders, 1);
  assert.equal(page.calls.enterApp, 0);
  assert.equal(page.made.who(), null);
});
await ok('…and when the site says nobody at once, in a browser that keeps something: the card says nothing until the guest\'s door is pressed', async () => {
  const row = fakeRow();
  let page = null;
  const w = world({ build: (deps) => { page = wire({ make: (o) => createDoor({ ...deps, ...o }), loginWait: row, kept: () => true }); return page.made.door; } });
  w.door.ask();
  w.calls[0].answer(200, { user: null });
  await flush();
  w.door.watch();
  await flush();
  assert.equal(row.textContent, '');
  assert.equal(page.calls.askProviders, 1);
  assert.equal(w.door.press(), false);
  assert.equal(row.textContent, NOT_SIGNED_IN_LINE);
  assert.equal(row.classes.has('caution'), true);
  assert.equal(page.calls.enterApp, 0);
});

// `async function askProviders() { … }`, with a made-up fetch, page and window
const providers = () => {
  const src = cut(main, 'async function askProviders() {', '\n}\naskProviders();\n', 2);
  const el = () => { const e = { hidden: true, clicks: [], addEventListener(n, f) { if (n === 'click') e.clicks.push(f); } }; return e; };
  const p = { els: { 'login-oauth': el(), 'login-google': el(), 'login-apple': el() }, window: { location: { href: '' } }, asks: [] };
  const fetchFake = (url) => {
    const c = { url };
    c.promise = new Promise((res, rej) => { c.res = res; c.rej = rej; });
    p.asks.push(c);
    return c.promise;
  };
  p.ask = new Function('fetch', '$', 'window', `${src}\nreturn askProviders;`)(fetchFake, (id) => p.els[id] || null, p.window);
  p.src = src;
  return p;
};
const resp = (status, body) => ({ status, ok: status >= 200 && status < 300, json: async () => { if (body === NOT_JSON) throw new SyntaxError('Unexpected token <'); return body; } });

await ok('the sign-in buttons the site can honour: asked at load, one ask at a time, shown once and never asked again', async () => {
  const p = providers();
  const one = p.ask(), two = p.ask();
  assert.equal(p.asks.length, 1, 'two asks went out at once');
  assert.equal(p.asks[0].url, '/api/auth/providers');
  p.asks[0].res(resp(200, { google: true, apple: false }));
  await one; await two;
  assert.equal(p.els['login-google'].hidden, false);
  assert.equal(p.els['login-oauth'].hidden, false);
  assert.equal(p.els['login-apple'].hidden, true);
  assert.equal(p.els['login-google'].clicks.length, 1);
  assert.equal(p.els['login-apple'].clicks.length, 0);
  p.els['login-google'].clicks[0]();
  assert.equal(p.window.location.href, '/api/auth/oauth/google/start');
  await p.ask(); await p.ask();
  assert.equal(p.asks.length, 1, 'asked again though the answer was known');
  assert.equal(p.els['login-google'].clicks.length, 1, 'a button got a second listener');
});
await ok('…and when that ask is not heard (no network, an error page, not JSON, nothing in it), they can be asked for again', async () => {
  const ways = {
    'a network that failed': (c) => c.rej(new TypeError('Failed to fetch')),
    'a 502': (c) => c.res(resp(502, { google: true, apple: true })),
    'a 200 that is not JSON': (c) => c.res(resp(200, NOT_JSON)),
    'a body that is null': (c) => c.res(resp(200, null)),
    'a body that is a word': (c) => c.res(resp(200, 'ok')),
  };
  for (const [name, way] of Object.entries(ways)) {
    const p = providers();
    const first = p.ask();
    way(p.asks[0]);
    await first;
    assert.equal(p.els['login-google'].hidden, true, name);
    assert.equal(p.els['login-apple'].hidden, true, name);
    assert.equal(p.els['login-oauth'].hidden, true, name);
    assert.equal(p.els['login-google'].clicks.length, 0, name);
    const second = p.ask();
    assert.equal(p.asks.length, 2, `${name}: it cannot be asked again`);
    p.asks[1].res(resp(200, { google: true, apple: true }));
    await second;
    assert.equal(p.els['login-google'].hidden, false, name);
    assert.equal(p.els['login-apple'].hidden, false, name);
    assert.equal(p.els['login-oauth'].hidden, false, name);
    assert.equal(p.els['login-google'].clicks.length, 1, name);
    assert.equal(p.els['login-apple'].clicks.length, 1, name);
    p.els['login-apple'].clicks[0]();
    assert.equal(p.window.location.href, '/api/auth/oauth/apple/start', name);
    await p.ask();
    assert.equal(p.asks.length, 2, name);
  }
  // a site with no such sign-in at all: known, nothing shown, never asked again
  const none = providers();
  const first = none.ask();
  none.asks[0].res(resp(200, { google: false, apple: false }));
  await first;
  await none.ask();
  assert.equal(none.asks.length, 1);
  assert.equal(none.els['login-oauth'].hidden, true);
  // a button that breaks: the answer is known before any button is touched, so it is not asked for again and the
  // button already shown never gets a second listener
  const broken = providers();
  broken.els['login-apple'].addEventListener = () => { throw new Error('page broke'); };
  const heard = broken.ask();
  broken.asks[0].res(resp(200, { google: true, apple: true }));
  await heard;
  assert.equal(broken.els['login-google'].clicks.length, 1);
  broken.ask();                            // (not waited for: a second ask would never end here)
  assert.equal(broken.asks.length, 1, 'asked again though the answer was known');
  // and the error a failed round trip came back with is read at load, not behind this ask
  assert.ok(!none.src.includes('auth_error'), 'a sign-in error would wait for the providers\' answer, or be lost with it');
  assert.match(main, /new URLSearchParams\(location\.search\)\.get\('auth_error'\)/);
});

// THE SIGN-IN BY HAND (submitAuth), run as the page's own text with stand-ins for what it names. The door here
// only records that it was told a form is sent, and when it is offered an answer and whether the page was free by then.
const signIn = ({ mode = 'signin', fields = {} } = {}) => {
  const src = cut(main, 'async function submitAuth() {', '\n}\n', 3);
  const values = { 'login-email': 'ada@example.org', 'login-user': 'ada', 'login-pass': 'correct horse', ...fields };
  const p = { sent: [], errors: [], offers: [], formSent: 0, timers: [], entered: 0, reloads: 0 };
  const $ = (id) => (id === 'login-age' || id === 'login-terms' ? { checked: true } : { value: values[id] ?? '' });
  const fetchFake = (url, opts) => new Promise((res, rej) => { p.sent.push({ url, opts, res, rej }); });
  const made = new Function('loginForm', '$', 'fetch', 'showLoginError', 'enterApp', 'setTimeout', 'door', 'reloadPage',
    `let authBusy = false, account = null;\n${src}\nreturn { submitAuth, busy() { return authBusy; }, who() { return account; } };`)(
    { dataset: { mode }, querySelector: () => null }, $, fetchFake, (m) => { p.errors.push(m); }, () => { p.entered += 1; },
    (fn, ms) => { p.timers.push({ fn, ms }); }, { offer: () => { p.offers.push(made.busy() ? 'while busy' : 'free'); }, sent: () => { p.formSent += 1; } }, () => { p.reloads += 1; });
  return Object.assign(p, made);
};
await ok('a sign-in by hand that ends without taking anyone in tells the door, after the page is free again', async () => {
  // refused, with the site's own words
  let p = signIn();
  let sent = p.submitAuth();
  assert.equal(p.busy(), true);
  assert.equal(p.sent.length, 1);
  assert.equal(p.sent[0].url, '/api/auth/login');
  assert.deepEqual(JSON.parse(p.sent[0].opts.body), { identifier: 'ada@example.org', password: 'correct horse' });
  p.sent[0].res(resp(401, { error: 'Wrong password.' }));
  await sent;
  assert.deepEqual(p.errors, ['', 'Wrong password.']);
  assert.deepEqual(p.offers, ['free'], 'the door was not told, or was told while the page was still busy');
  assert.equal(p.formSent, 1, 'the door was not told that the form is sent');
  assert.equal(p.busy(), false);
  assert.equal(p.who(), null);
  assert.equal(p.entered, 0);
  assert.equal(p.timers.length, 0);
  // refused, with an answer that cannot be read
  p = signIn();
  sent = p.submitAuth();
  p.sent[0].res(resp(502, NOT_JSON));
  await sent;
  assert.deepEqual(p.errors, ['', 'Something went wrong. Try again.']);
  assert.deepEqual(p.offers, ['free']);
  assert.equal(p.busy(), false);
  // the sign-in never reaches the site
  p = signIn();
  sent = p.submitAuth();
  p.sent[0].rej(new TypeError('Failed to fetch'));
  await sent;
  assert.deepEqual(p.errors, ['', 'Could not reach the server.']);
  assert.deepEqual(p.offers, ['free']);
  assert.equal(p.busy(), false);
  // and after a failure another sign-in can be sent
  sent = p.submitAuth();
  assert.equal(p.sent.length, 2);
  p.sent[1].res(resp(200, { user: U }));
  await sent;
  assert.equal(p.who(), U);
  assert.deepEqual(p.offers, ['free']);
});
await ok('a sign-in by hand that works does not offer: the account it signed in comes in by its own way', async () => {
  const p = signIn();
  const sent = p.submitAuth();
  p.sent[0].res(resp(200, { user: U }));
  await sent;
  assert.equal(p.who(), U);
  assert.deepEqual(p.offers, []);
  assert.equal(p.busy(), true);
  assert.deepEqual(p.errors, ['']);
  assert.equal(p.timers.length, 1);
  assert.equal(p.timers[0].ms, 480);
  assert.equal(p.entered, 0);
  p.timers[0].fn();
  assert.equal(p.entered, 1);
  // a second submit while that one stands sends nothing
  await p.submitAuth();
  assert.equal(p.sent.length, 1);
  assert.equal(p.formSent, 1);
  // and a sign-in that is never sent (a field left empty) does not offer either
  const q = signIn({ fields: { 'login-pass': '' } });
  await q.submitAuth();
  assert.deepEqual(q.errors, ['', 'Fill in every field.']);
  assert.equal(q.sent.length, 0);
  assert.equal(q.formSent, 0, 'the door was told of a form that was never sent');
  assert.deepEqual(q.offers, []);
  assert.equal(q.busy(), false);
});

await ok('a sign-in that worked, but whose answer does not say who: the page loads again, and nobody goes in as a guest', async () => {
  for (const body of [NOT_JSON, null, {}, { user: null }]) {
    const why = body === NOT_JSON ? 'not JSON' : JSON.stringify(body);
    const p = signIn();
    const sent = p.submitAuth();
    p.sent[0].res(resp(200, body));
    await sent;
    assert.equal(p.reloads, 1, why);
    assert.equal(p.who(), null, why);
    assert.equal(p.entered, 0, why);
    assert.equal(p.timers.length, 0, why);
    assert.deepEqual(p.errors, [''], why);
    assert.deepEqual(p.offers, [], why);
    assert.equal(p.busy(), true, why);
  }
  // and a new account goes by its own address, with its two boxes
  const p = signIn({ mode: 'signup' });
  const sent = p.submitAuth();
  assert.equal(p.sent[0].url, '/api/auth/signup');
  assert.deepEqual(JSON.parse(p.sent[0].opts.body), { email: 'ada@example.org', username: 'ada', password: 'correct horse', age17: true, terms: true });
  p.sent[0].res(resp(200, { user: U }));
  await sent;
  assert.equal(p.who(), U);
  assert.equal(p.reloads, 0);
  assert.equal(p.timers.length, 1);
});

// THE DOOR AND THE SIGN-IN BY HAND TOGETHER, both as the page's own text, sharing the page's `account` and
// `authBusy`: the real door in a made-up world, the card's line, and a way in that tells the door.
const pageWith = (opts = {}) => {
  const src = `${cut(main, 'async function submitAuth() {', '\n}\n', 3)}\n${cut(main, 'const door = createDoor({', '\n});\n', 4)}`;
  const p = { row: fakeRow(), sent: [], errors: [], timers: [], entered: 0, providersAsked: 0 };
  const values = { 'login-email': 'ada@example.org', 'login-user': 'ada', 'login-pass': 'correct horse' };
  p.w = world({ ...opts, build: (deps) => {
    const made = new Function('createDoor', 'keptForAccount', 'loginWait', 'enterApp', 'askProviders', 'loginForm', '$', 'fetch', 'showLoginError', 'setTimeout',
      `let authBusy = false, account = null;\n${src}\nreturn { door, submitAuth, busy() { return authBusy; }, who() { return account; } };`)(
      (o) => createDoor({ ...deps, ...o }), () => p.w.keeps, p.row, () => { p.entered += 1; made.door.entered(); }, () => { p.providersAsked += 1; },
      { dataset: { mode: 'signin' }, querySelector: () => null }, (id) => ({ value: values[id] ?? '' }),
      (url, o) => new Promise((res, rej) => { p.sent.push({ url, opts: o, res, rej }); }), (m) => { p.errors.push(m); },
      (fn, ms) => { p.timers.push({ fn, ms }); });
    Object.assign(p, made);
    return made.door;
  } });
  return p;
};
await ok('the whole of it under the page\'s own hands: a sign-in by hand is on its way, the site says who this is, the guest\'s door waits, and the refused sign-in takes them in as who the site said', async () => {
  const p = pageWith({ keeps: true });
  const w = p.w;
  w.door.ask(); w.calls[0].fail(); await flush(); w.door.watch();
  assert.equal(p.row.textContent, WAITING_LINE);
  const sent = p.submitAuth();
  assert.equal(p.busy(), true);
  await w.pass(1_500);
  w.last().answer(200, { user: U });
  await flush();
  assert.equal(p.row.textContent, '');
  assert.equal(p.who(), null, 'the late answer came in over a sign-in by hand');
  assert.equal(p.entered, 0);
  // the guest's door, now and long after: never a guest's entry, and the card says what it waits for
  assert.equal(w.door.press(), false);
  assert.equal(p.row.textContent, SIGNING_IN_LINE);
  assert.equal(p.row.classes.has('caution'), false);
  assert.equal(p.entered, 0);
  await w.pass(PRESS_MAX_MS + 1);
  assert.equal(w.door.press(), false);
  assert.equal(p.entered, 0);
  // the sign-in is refused: the page is free, the door is told, and they come in as who the site said
  p.sent[0].res(resp(401, { error: 'Wrong password.' }));
  await sent;
  assert.deepEqual(p.errors, ['', 'Wrong password.']);
  assert.equal(p.who(), U);
  assert.equal(p.entered, 1);
  assert.equal(p.row.textContent, '');
  assert.equal(p.busy(), false);
  assert.equal(w.door.press(), true);
  assert.equal(p.row.hidden, 'untouched');
  quiet(w, 'after they came in');
});
await ok('…the same when the sign-in never reaches the site; and when it works for another account, that account comes in and the guest\'s door is the page\'s own again', async () => {
  let p = pageWith({ keeps: true });
  let w = p.w;
  w.door.ask(); w.calls[0].answer(503, {}); await flush(); w.door.watch();
  let sent = p.submitAuth();
  await w.pass(1_500);
  w.last().answer(200, { user: U });
  await flush();
  assert.equal(w.door.press(), false);
  assert.equal(p.row.textContent, SIGNING_IN_LINE);
  p.sent[0].rej(new TypeError('Failed to fetch'));
  await sent;
  assert.deepEqual(p.errors, ['', 'Could not reach the server.']);
  assert.equal(p.who(), U);
  assert.equal(p.entered, 1);
  assert.equal(p.row.textContent, '');
  quiet(w, 'after they came in');

  // the sign-in works, for another account than the one the browser is signed in as
  const V = { id: 'v2', username: 'bo' };
  p = pageWith({ keeps: true });
  w = p.w;
  w.door.ask(); w.calls[0].fail(); await flush(); w.door.watch();
  sent = p.submitAuth();
  await w.pass(1_500);
  w.last().answer(200, { user: U });
  await flush();
  assert.equal(w.door.press(), false);
  assert.equal(p.row.textContent, SIGNING_IN_LINE);
  p.sent[0].res(resp(200, { user: V }));
  await sent;
  assert.equal(p.who(), V);
  assert.equal(p.entered, 0);
  assert.equal(p.timers.length, 1);
  assert.equal(p.timers[0].ms, 480);
  // in the moment before they come in, a press is still not a guest's entry, and the signing-in line goes
  assert.equal(w.door.press(), false);
  assert.equal(p.row.textContent, '');
  assert.equal(p.who(), V);
  assert.equal(p.entered, 0);
  p.timers[0].fn();
  assert.equal(p.entered, 1);
  assert.equal(p.who(), V);
  assert.equal(w.door.press(), true);
  quiet(w, 'after they came in');
});

await ok('the site says nobody, then a sign-in by hand is sent: a press on the guest\'s door is warned while it is on its way, the words follow when it is refused, and the next press goes in', async () => {
  const p = pageWith({ keeps: true });
  const w = p.w;
  w.door.ask(); w.calls[0].answer(200, { user: null }); await flush(); w.door.watch(); await flush();
  const sent = p.submitAuth();
  assert.equal(w.door.press(), false);
  assert.equal(p.row.textContent, WARNING_LINE);
  p.sent[0].res(resp(401, { error: 'Wrong password.' }));
  await sent;
  assert.equal(p.row.textContent, NOT_SIGNED_IN_LINE);
  assert.equal(p.entered, 0);
  assert.equal(w.door.press(), false, 'a double click past the refusal went in');
  await w.pass(PRESS_MIN_MS);
  assert.equal(w.door.press(), true);
  w.door.entered();
  quiet(w);
});

await ok('the site said nobody, and they sign in from another tab: one press on the guest\'s door here, and this page takes them in as themselves', async () => {
  const p = pageWith({ keeps: true });
  const w = p.w;
  w.door.ask(); w.calls[0].answer(200, { user: null }); await flush(); w.door.watch(); await flush();
  assert.equal(w.door.press(), false);
  assert.equal(p.row.textContent, NOT_SIGNED_IN_LINE);
  assert.equal(p.row.classes.has('caution'), true);
  w.last().answer(200, { user: U }); await flush();
  assert.equal(p.who(), U);
  assert.equal(p.entered, 1);
  assert.equal(p.row.textContent, '');
  assert.equal(p.row.classes.has('caution'), false);
  quiet(w, 'after they came in');
});
await ok('the words are up and the form is sent: they go at once, a press while it is on its way is warned in the other words, and a refusal brings the first ones back', async () => {
  const p = pageWith({ keeps: true });
  const w = p.w;
  w.door.ask(); w.calls[0].answer(200, { user: null }); await flush(); w.door.watch(); await flush();
  assert.equal(w.door.press(), false);
  const sent = p.submitAuth();
  assert.equal(p.row.textContent, '', 'the card says "press again" while the form is on its way');
  assert.equal(p.row.classes.has('caution'), false);
  assert.equal(w.door.press(), false);
  assert.equal(p.row.textContent, WARNING_LINE);
  p.sent[0].res(resp(401, { error: 'Wrong password.' }));
  await sent;
  assert.equal(p.row.textContent, NOT_SIGNED_IN_LINE);
  assert.equal(p.entered, 0);
});

// THE WAY IN (enterApp), run as the page's own text with stand-ins that only write down that they were called.
const wayIn = ({ account = null, asGuest = false, terms = false } = {}) => {
  const src = cut(main, 'function enterApp() {', '\nenterApp.now = function', 1);
  const did = [];
  const note = (name) => () => { did.push(name); };
  new Function('door', 'markBeen', 'hideArrive', 'reloadPage', 'createVersionWatch', 'newVersionNote', 'needsTerms', 'askTerms', 'account', 'asGuest', 'now',
    `${src}\nenterApp.now = now; enterApp.asGuest = asGuest;\nenterApp();`)(
    { entered: note('door') }, note('been'), note('arrive'), note('reload'), () => ({ start() {} }), () => null, () => terms, note('terms'), account, asGuest, note('now'));
  return did;
};
await ok('someone who went in as a guest and turns out to be someone: the page loads again, terms owed or not; everyone else goes in as before', () => {
  for (const terms of [false, true]) assert.deepEqual(wayIn({ account: U, asGuest: true, terms }), ['door', 'been', 'arrive', 'reload'], `terms owed: ${terms}`);
  assert.deepEqual(wayIn({ account: U }), ['door', 'been', 'arrive', 'now']);
  assert.deepEqual(wayIn({ account: U, terms: true }), ['door', 'been', 'arrive', 'terms']);
  assert.deepEqual(wayIn(), ['door', 'now']);
  assert.ok(main.includes("enterApp.now = function enterAppNow() {\n  if (!loginEl || loginEl.classList.contains('gone')) return;\n  enterApp.asGuest = !account;"), 'the way in does not note whose room this is');
});

// THE ROUND TRIP'S ERROR (?auth_error=…), read at once at load: the page's own block, run with a made-up address.
const authError = (search) => {
  const src = cut(main, "  const err = new URLSearchParams(location.search).get('auth_error');", '\n  }\n', 5);
  const got = { shown: [], replaced: [] };
  new Function('location', 'showLoginError', 'window', src)(
    { search, pathname: '/room' }, (m) => { got.shown.push(m); }, { history: { replaceState: (...a) => { got.replaced.push(a); } } });
  return got;
};
await ok('a failed round trip\'s error is shown in the card and taken out of the address, and no error shows nothing', () => {
  const got = authError('?auth_error=Google%20sign-in%20failed');
  assert.deepEqual(got.shown, ['Google sign-in failed']);
  assert.deepEqual(got.replaced, [[null, '', '/room']]);
  for (const search of ['', '?other=1', '?auth_error=']) {
    const none = authError(search);
    assert.deepEqual(none.shown, [], `"${search}" showed an error`);
    assert.deepEqual(none.replaced, [], `"${search}" changed the address`);
  }
});

await ok('the card has a line of its own for the door, above the guest\'s door, always in the page and empty until there is something to say', () => {
  const ROW = '<p class="login-wait" id="login-wait" role="status"></p>';
  assert.equal(count(html, ROW), 1);
  assert.equal(count(html, 'id="login-wait"'), 1);
  const at = html.indexOf(ROW), toggle = html.indexOf('id="login-toggle"'), skip = html.indexOf('<button type="button" id="login-skip"');
  assert.ok(toggle > 0 && toggle < at && at < skip, 'the line is not between the switch and the guest\'s door');
  const between = html.slice(at + ROW.length, skip).replace(/<!--[\s\S]*?-->/g, '');
  assert.equal(between.trim(), '', 'something stands between the line and the guest\'s door');
  assert.match(main, /const loginWait = \$\('login-wait'\);/);
});
await ok('the line is quiet, brighter when it warns, takes no room while empty (and is never display: none), and comes at once after the card has risen', () => {
  assert.match(css, /\.login-wait \{[^}]*color: var\(--muted\);[^}]*\}/);
  assert.match(css, /\.login-wait:empty \{ position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip-path: inset\(50%\); animation: none; \}/);
  assert.ok(!/\.login-wait\[hidden\]/.test(css), 'the line is hidden with display: none again, so a screen reader may not read it out when it appears');
  assert.ok(!/\.login-wait[^{}]*\{[^}]*display: none/.test(css), 'the line is display: none somewhere');
  assert.match(css, /\.login-wait\.caution \{ color: var\(--ink\); \}/);
  assert.match(css, /body\.entered \.login-card > \.login-wait \{ animation-delay: 0s; animation-duration: 0\.35s; \}/);
});
await ok('what the door asks brain.js (keptForAccount) stands beside what a guest\'s entry forgets, and this file is in the chain', () => {
  const at = brainSrc.indexOf('export function keptForAccount()');
  assert.ok(at > brainSrc.indexOf("const OWNER_KEY = 'y3k.owner';"), 'keptForAccount is not after the owner\'s key');
  assert.ok(at < brainSrc.indexOf('export function forgetAccount()'));
  assert.ok(read('package.json').includes('node test/entrance.test.mjs && node test/door.test.mjs'), 'test/door.test.mjs is not in npm test');
});

console.log(`\n${passed} checks passed`);
