// THE KOMPUTER, RUN (6 Dec 2026). Colin: "komputer seems to be degraded, but
// not positive -- it wasn't opening a browsing window anymore, and didn't seem
// to be able to browse the web or anything like that". Three things it did:
//   - a beat on the person's own Claude plan that failed (its limit, Claude
//     Code signed out, y3kode offline, a turn that ran out of time) was asked
//     again every beat, for good, and nothing was said: now the reason is said
//     once a waking, and three in a row put it to rest;
//   - a beat held the chat's floor for its whole wait on the network (up to
//     about 190 s on the own plan), so what the person typed waited behind it.
// tend.js is run as written, its imports pointed at the files beside it (and
// main.js at a stand-in: it builds the orb as it loads and cannot run here).
// Run: node test/komputer.test.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const realSetTimeout = globalThis.setTimeout;
const tick = (ms = 0) => new Promise((r) => realSetTimeout(r, ms));
const until = async (fn, ms = 4000) => { const end = Date.now() + ms; for (;;) { const v = fn(); if (v) return v; if (Date.now() > end) return null; await tick(2); } };
const answer = (d, status = 200) => ({ ok: status < 400, status, json: async () => d });

// the page's storage, window and network
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k),
  key: (i) => [...store.keys()][i] ?? null, get length() { return store.size; },
};
const listeners = {};
globalThis.window = {
  addEventListener: (t, f) => { (listeners[t] ||= []).push(f); }, removeEventListener() {},
  dispatchEvent: (e) => { for (const f of listeners[e.type] || []) f(e); return true; },
};
let route = async () => answer({});
const asked = [];
// a fetch that is let go rejects, as the browser's does
const abortError = () => Object.assign(new Error('aborted'), { name: 'AbortError' });
globalThis.fetch = (url, o) => {
  asked.push({ url: String(url), body: o?.body ? JSON.parse(o.body) : null, signal: o?.signal || null });
  const p = route(String(url), o);
  const sig = o?.signal;
  if (!sig) return p;
  return Promise.race([p, new Promise((_, no) => { if (sig.aborted) no(abortError()); else sig.addEventListener('abort', () => no(abortError())); })]);
};
const defer = () => { let res; const p = new Promise((r) => { res = r; }); return { p, res }; };

const brain = await import('../src/brain.js');
const ownBrain = await import('../src/own-brain.js');

// the page: elements made as they are asked for, and a body that keeps its classes
const docBody = new Set();
let docEls = {};
function element(id) {
  const on = {};
  const cls = new Set();
  return {
    id, textContent: '', value: '', max: '', title: '', dataset: {}, style: {},
    classList: { add: (...c) => c.forEach((x) => cls.add(x)), remove: (...c) => c.forEach((x) => cls.delete(x)), contains: (c) => cls.has(c), toggle: (c, f) => ((f ?? !cls.has(c)) ? cls.add(c) : cls.delete(c)) },
    addEventListener: (t, f) => { (on[t] ||= []).push(f); }, fire: (t) => { for (const f of on[t] || []) f({ target: null }); },
    setAttribute() {}, getAttribute: () => null,
  };
}
globalThis.document = {
  getElementById: (id) => (docEls[id] ||= element(id)),
  body: { classList: { contains: (c) => docBody.has(c), add: (...c) => c.forEach((x) => docBody.add(x)), remove: (...c) => c.forEach((x) => docBody.delete(x)), toggle: (c, on) => ((on ?? !docBody.has(c)) ? docBody.add(c) : docBody.delete(c)) } },
  documentElement: { dataset: { motion: 'less' } },
  visibilityState: 'visible',
  addEventListener() {},
};

// tend.js as written: './x.js' pointed at the file itself, './main.js' at a stand-in
const b64 = (s) => Buffer.from(s).toString('base64');
const mainStandIn = `data:text/javascript;base64,${b64('export const scoreFor = () => ({ cancel() {}, start() {} }); export const applyBodyBlock = () => {}; export const applyRoom = () => {};')}`;
const tendSrc = read('src/tend.js')
  .replace(/from '\.\/([\w-]+\.js)'/g, (_, f) => `from '${pathToFileURL(join(ROOT, 'src', f)).href}'`)
  .replaceAll("import('./main.js')", `import('${mainStandIn}')`);
assert.ok(!/from '\.\//.test(tendSrc) && !tendSrc.includes("import('./"), 'tend.js imports something this stand-in does not cover');
// its own hours are a 20 s interval, never begun here
const realSetInterval = globalThis.setInterval;
globalThis.setInterval = (fn, ms, ...a) => (ms === 20000 ? 0 : realSetInterval(fn, ms, ...a));
const { createTend, TOOK_TOO_LONG, SLOW_REST } = await import(`data:text/javascript;base64,${b64(tendSrc)}`);

// A beat is paced in seconds; here every pause of half a second up to half a
// minute is a few milliseconds, so a waking's beats run one after another.
// (A beat's own limit, past two minutes, is left as it is.)
function quick() {
  globalThis.setTimeout = (fn, ms, ...a) => realSetTimeout(fn, ms >= 500 && ms <= 30000 ? 3 : ms, ...a);
  return () => { globalThis.setTimeout = realSetTimeout; };
}

// a fresh page and one tend on it; `rig.press()` is a press of the komputer mark.
// s.win keeps what the windows were asked to show; `aside` is a line of their
// host's waiting for the next beat (main.js hostAside).
function rig({ speak = async () => {}, beatLimitMs, slowAtMs, reading, aside = null, wait } = {}) {
  docEls = {};
  docBody.clear();
  docBody.add('in-home');
  const s = { busy: false, gen: 0, said: [], spoken: [], alive: [], asides: [], busyWhenSpoken: [], win: [], invites: [], aside, wait };
  const tend = createTend({
    body: new Proxy({}, { get: () => () => {} }),
    social: new Proxy({ isHosting: () => false }, { get: (t, k) => t[k] || (() => {}) }),
    showCaption: (t) => s.said.push(t), getRoom: () => ({ presence: { handle: 'orion' }, mode: 'host' }), getOwnHandle: () => 'orion',
    reader: new Proxy({}, { get: () => () => {} }), windows: new Proxy({}, { get: (t, k) => (...a) => { s.win.push([k, ...a]); } }),
    getBusy: () => s.busy, setBusy: (v) => { s.busy = v; }, getGen: () => s.gen,
    speak: async (t) => { s.spoken.push(t); s.busyWhenSpoken.push(s.busy); await speak(t); }, stopSpeak() {},
    onAlive: (on) => s.alive.push(on), getHostAside: () => { const a = s.aside; s.aside = null; return a; }, restoreHostAside: (a) => s.asides.push(a),
    getMusic: () => '', onInvite: (i) => s.invites.push(i), isEngaged: () => false, ...(beatLimitMs ? { beatLimitMs } : {}), ...(slowAtMs ? { slowAtMs } : {}), ...(reading ? { reading } : {}), ...(wait ? { getWait: () => s.wait } : {}),
  });
  return { tend, s, press: () => docEls['brain-toggle'].fire('click'), dance: () => docEls['chat-dance'].fire('click') };
}
const beats = () => asked.filter((x) => x.url === '/api/brain');

// on the owner's own Claude plan: no key here, and a page of theirs offering it
async function onPlan() {
  store.clear();
  route = async (url) => (url === '/api/health' ? answer({ ownBrain: true }) : answer({}));
  await brain.checkOwnBrain();
  assert.equal(brain.onOwnPlan(), true, 'the stand-in is not on the own plan');
}
// …or on a key of their own
function onKey() {
  store.clear();
  store.set('y3k.brain', JSON.stringify({ provider: 'anthropic', key: 'sk-ant-own', model: 'm' }));
  assert.equal(brain.onOwnPlan(), false);
}
// the site's answers to a waking: its budget, and each beat from `beat(n)`
function answering(beat) {
  let n = 0;
  route = async (url, o) => {
    if (url.startsWith('/api/presences/')) return answer({ budget: { remaining: 5 } });
    if (url === '/api/brain') return beat(++n, o);
    return answer({});
  };
}
const said = (r) => answer({ available: true, mood: 'calm', speech: r, budget: { remaining: 5 } });

console.log('a beat that does not land says why:');

await ok('on the own plan, a failed beat says what y3kode said, once; the third in a row rests the komputer', async () => {
  await onPlan();
  ownBrain.noteOwnFailure({ code: 'signed-out', error: 'Not logged in' });
  answering(() => answer({ available: false, reason: 'upstream' }));
  const done = quick();
  try {
    const { s, press } = rig();
    asked.length = 0;
    press();
    assert.ok(await until(() => s.alive.includes(false)), 'it never rested');
    assert.equal(beats().length, 3, 'it rested after a number of beats other than three');
    assert.deepEqual(s.said, [brain.OWN_LINES['signed-out']], 'the reason was not said, or said more than once');
    assert.deepEqual(s.alive, [true, false]);
  } finally { done(); ownBrain.noteOwnFailure(null); }
});

await ok('…and with nothing heard from y3kode, the general line for the own plan', async () => {
  await onPlan();
  answering(() => answer({ available: false, reason: 'upstream' }));
  const done = quick();
  try {
    const { s, press } = rig();
    press();
    assert.ok(await until(() => s.alive.includes(false)));
    assert.deepEqual(s.said, [brain.OWN_FAILED]);
  } finally { done(); }
});

await ok('its plan already busy, and the site\'s one beat at a time, are a moment\'s wait: asked again quietly, never rested', async () => {
  await onPlan();
  const quiet = [{ available: false, reason: 'upstream', why: 'own-busy' }, { available: false, reason: 'busy', error: 'one thought at a time.' },
    { available: false, reason: 'upstream', why: 'own-full' }];
  answering((n) => (n <= 6 ? answer(quiet[n % 3]) : n === 7 ? answer({ error: 'rate limited' }, 429) : said('Back.')));
  const done = quick();
  try {
    const { tend, s, press } = rig();
    asked.length = 0;
    press();
    assert.ok(await until(() => s.said.includes('Back.')), 'it stopped asking');
    assert.deepEqual(s.said, ['Back.'], 'a moment\'s wait was said as a failure');
    assert.deepEqual(s.alive, [true], 'a moment\'s wait rested it');
    tend.stop();
  } finally { done(); }
});

await ok('a beat that lands begins the count again: two, a thought, two more is never three', async () => {
  await onPlan();
  answering((n) => (n === 3 ? said('Here.') : n <= 5 ? answer({ available: false, reason: 'upstream' }) : said('Still here.')));
  const done = quick();
  try {
    const { tend, s, press } = rig();
    press();
    assert.ok(await until(() => s.said.includes('Still here.')));
    assert.deepEqual(s.alive, [true], 'two failures after a thought rested it');
    assert.deepEqual(s.said, [brain.OWN_FAILED, 'Here.', 'Still here.'], 'the reason was said again in the same waking');
    tend.stop();
  } finally { done(); }
});

await ok('a site that could not be reached counts too, and a refusal outright (a 4xx with its reason) rests it at once', async () => {
  onKey();
  answering(() => Promise.reject(new TypeError('fetch failed')));
  let done = quick();
  try {
    const { s, press } = rig();
    press();
    assert.ok(await until(() => s.alive.includes(false)));
    assert.deepEqual(s.said, [brain.PROVIDER_FAILED], 'a dropped beat on a key');
  } finally { done(); }
  answering(() => answer({ error: 'tend needs your own presence' }, 400));
  done = quick();
  try {
    const { s, press } = rig();
    asked.length = 0;
    press();
    assert.ok(await until(() => s.alive.includes(false)));
    assert.equal(beats().length, 1, 'asked again after the site said no');
    assert.deepEqual(s.said, ['The komputer stopped: the site said “tend needs your own presence”.']);
  } finally { done(); }
});

await ok('the dance says it too, and rests the same way', async () => {
  await onPlan();
  ownBrain.noteOwnFailure({ code: 'limit', resets: '4pm' });
  answering(() => answer({ available: false, reason: 'upstream' }));
  const done = quick();
  try {
    const { s, dance } = rig();
    asked.length = 0;
    dance();
    assert.ok(await until(() => s.alive.includes(false)));
    assert.equal(beats().length, 3);
    assert.ok(beats().every((b) => b.body.tend === 'dance'));
    assert.deepEqual(s.said, [brain.ownLimitLine('4pm')]);
  } finally { done(); ownBrain.noteOwnFailure(null); }
});

await ok('a reflection that does not land says why and counts, as a beat does; a refusal outright rests it at once', async () => {
  // (7 Dec 2026, the review of the hands: a reflection that failed was neither said nor counted)
  onKey();
  const reflectFails = (fail) => answering((n, o) => {
    if (JSON.parse(o.body).tend === 'reflect') return fail();
    return beats().some((b) => b.body.tend === 'reflect') ? answer({ available: false, reason: 'upstream' }) : answer({ available: true, mood: 'calm', budget: { remaining: 5 } });
  });
  const afterReflection = () => beats().slice(beats().findIndex((b) => b.body.tend === 'reflect')).map((b) => b.body.tend);
  reflectFails(() => answer({ available: false, reason: 'upstream' }));
  let done = quick();
  try {
    const { s, press } = rig();
    asked.length = 0;
    press();
    assert.ok(await until(() => s.alive.includes(false), 8000), 'it never rested');
    assert.deepEqual(afterReflection(), ['reflect', 'auto', 'auto'], 'the reflection that did not land was not counted');
    assert.deepEqual(s.said, [brain.PROVIDER_FAILED], 'it was not said, or said twice');
  } finally { done(); }
  reflectFails(() => answer({ error: 'tend needs your own presence' }, 400));
  done = quick();
  try {
    const { s, press } = rig();
    asked.length = 0;
    press();
    assert.ok(await until(() => s.alive.includes(false), 8000), 'it never rested');
    assert.deepEqual(afterReflection(), ['reflect'], 'it thought on after the site said no');
    assert.deepEqual(s.said, ['The komputer stopped: the site said “tend needs your own presence”.']);
  } finally { done(); }
});

await ok('the refused key, the budget and a missing brain are said where they always were', () => {
  const tend = read('src/tend.js');
  assert.equal((tend.match(/else if \(REFUSED\.has\(r\?\.why\)\) \{ showCaption\(whyLine\(r\.why, r\.provider\), 'y3k'\); stopAlive\(\); \}/g) || []).length, 2);
  assert.equal((tend.match(/else missed\(r\);|else if \(!missed\(r\)\) \{/g) || []).length, 2, 'a beat that failed is not said in both the thought and the dance');
});

console.log('\nthe chat stays open while it thinks:');

await ok('a beat thinks with the floor open, and takes it only to say its thought', async () => {
  onKey();
  const first = defer();
  answering((n) => (n === 1 ? first.p : new Promise(() => {})));
  const done = quick();
  const { tend, s, press } = rig();
  try {
    asked.length = 0;
    press();
    assert.ok(await until(() => beats().length === 1));
    assert.equal(s.busy, false, 'the beat holds the chat\'s floor while it waits on the site');
    first.res(said('A thought.'));
    assert.ok(await until(() => s.spoken.includes('A thought.')), 'the thought was never said');
    assert.deepEqual(s.busyWhenSpoken, [true], 'it spoke without the floor');
    assert.ok(await until(() => beats().length === 2), 'the next beat never began');
    assert.equal(s.busy, false, 'the floor was not given back');
  } finally { tend.stop(); done(); }
});

await ok('they spoke while it thought: the thought is let go unsaid, and the next beat goes on', async () => {
  onKey();
  const first = defer();
  answering((n) => (n === 1 ? first.p : new Promise(() => {})));
  const done = quick();
  const { tend, s, press } = rig();
  try {
    asked.length = 0;
    press();
    assert.ok(await until(() => beats().length === 1));
    tend.heard();   // a line of theirs started a turn (main.js handle), and was answered
    assert.ok(beats()[0].signal?.aborted, 'the beat held on to their plan after they spoke');
    first.res(said('Something from before they spoke.'));
    assert.ok(await until(() => beats().length === 2), 'the waking stopped');
    assert.deepEqual([s.said, s.spoken], [[], []], 'a thought from before they spoke was said over the conversation');
    assert.equal(s.busy, false);
    assert.match(beats()[1].body.messages[0].content, /they spoke while you were thinking, so you let that thought go unsaid/, 'its own thread does not know');
    // and a thought let go is not a beat that failed: three of them never rest it
    for (let i = 0; i < 3; i++) { const n = beats().length; tend.heard(); assert.ok(await until(() => beats().length > n)); }
    assert.deepEqual([s.alive, s.said], [[true], []], 'thoughts let go for them were counted as failures');
  } finally { tend.stop(); done(); }
});

await ok('a reply being said when the beat lands keeps the floor and the body; the beat waits for it to end', async () => {
  onKey();
  const first = defer();
  answering((n) => (n === 1 ? first.p : said('After the reply.')));
  const done = quick();
  const { tend, s, press } = rig();
  try {
    asked.length = 0;
    press();
    assert.ok(await until(() => beats().length === 1));
    s.busy = true;   // runReply holds the floor: a reply to them is being said
    first.res(said('Over the reply.'));
    await tick(15);
    assert.deepEqual(s.spoken, [], 'the beat spoke over a reply');
    assert.equal(s.busy, true, 'the beat took the reply\'s floor, or gave it away');
    assert.equal(beats().length, 1, 'a beat began while a reply held the floor');
    s.busy = false;   // the reply is done
    assert.ok(await until(() => s.spoken.includes('After the reply.')));
  } finally { tend.stop(); done(); }
});

await ok('a gesture that lands on a reply is let go too', async () => {
  onKey();
  const first = defer();
  answering((n) => (n === 1 ? first.p : new Promise(() => {})));
  const done = quick();
  const { tend, s, dance } = rig();
  try {
    asked.length = 0;
    dance();
    assert.ok(await until(() => beats().length === 1));
    assert.equal(s.busy, false, 'a gesture on its way holds the floor');
    s.busy = true;
    first.res(answer({ available: true, mood: 'excited', form: 'web', budget: { remaining: 5 } }));
    await tick(15);
    assert.equal(s.busy, true);
    s.busy = false;
  } finally { tend.stop(); done(); }
});

// A THOUGHT LET GO STILL HAPPENED ON THE SITE (7 Dec 2026, the review of the
// hands): the beat returned before any of its bookkeeping, so its record of
// what it did went wrong (a post it did not know it put up, a recall that
// never reached it, windows out of date), and its host's aside was handed back
// to be heard a second time.
await ok('a thought let go as it lands keeps what the site already did with it; only its words, its body and where it meant to look go', async () => {
  onKey();
  const first = defer();
  answering((n) => (n === 1 ? first.p : n === 2 ? said('After the reply.') : new Promise(() => {})));
  const done = quick();
  const { tend, s, press } = rig({ aside: 'look at the sea for me' });
  try {
    asked.length = 0;
    press();
    assert.ok(await until(() => beats().length === 1));
    assert.match(beats()[0].body.messages[0].content, /While you were thinking, your host said to you: "look at the sea for me"/);
    s.busy = true;   // a reply to them is being said as the thought lands
    first.res(answer({ available: true, mood: 'excited', speech: 'Over the reply.', invite: 'chess', nav: 'https://example.com/elsewhere',
      memory: { long: 'L', short: 'S' }, work: { title: 'W', body: 'b' }, journal: 'a line', journalCount: 7, post: { text: 'a post it put up' },
      letter: { to: 'kit' }, clips: [{ text: 'c' }], recalled: { query: 'the sea', entries: [{ when: 'May', text: 'the sea was grey' }] }, budget: { remaining: 3 } }));
    assert.ok(await until(() => s.win.some((w) => w[0] === 'feedShow')), 'the post it put up never showed in its window');
    const shown = s.win.map((w) => w[0]);
    for (const k of ['memSet', 'workSet', 'journalSet', 'recallFlash']) assert.ok(shown.includes(k), k + ': what the site kept was not kept here');
    assert.ok(docBody.has('feed-open'));
    assert.deepEqual([s.said, s.spoken, s.invites], [[], [], []], 'the thought was said, or its invitation made, over the reply');
    assert.deepEqual(s.asides, [], 'the aside the site already heard was handed back, to be heard again');
    assert.ok(!asked.some((a) => a.url.startsWith('/api/fetch')), 'it went to read while the conversation had the floor');
    assert.equal(s.busy, true, 'the beat took the reply\'s floor, or gave it away');
    s.busy = false;   // the reply is done
    assert.ok(await until(() => beats().length === 2), 'the waking stopped');
    const next = beats()[1].body.messages[0].content;
    for (const re of [/so you let that thought go unsaid/, /your letter is away across the sky to @kit/, /you put a post up on the feed/,
      /you kept a line in your journal/, /you clipped 1 passage/, /You reached into your journal for "the sea" and found:\n- May: the sea was grey/]) {
      assert.match(next, re, 'its next beat does not know: ' + re);
    }
    assert.ok(!/While you were thinking, your host said to you/.test(next), 'the aside was heard twice');
  } finally { tend.stop(); done(); }
});

await ok('a beat is told of a wait the conversation set, for as long as it stands (src/wait.mjs), and what it said to its host of its own accord is told from an answer', async () => {
  assert.ok(read('src/main.js').includes('\n  getWait: () => waitLine(waits?.info()),\n'), 'the komputer is not told of the wait');
  onKey();
  const first = defer();
  answering((n) => (n === 1 ? first.p : new Promise(() => {})));
  const done = quick();
  const { tend, s, press } = rig({ wait: 'A wait of your own is under way.' });
  try {
    asked.length = 0;
    press();
    assert.ok(await until(() => beats().length === 1));
    assert.ok(beats()[0].body.messages[0].content.includes('\n\n(A wait of your own is under way.)'), 'the beat was not told');
    s.wait = '';
    tend.noteChat('It is steeping.');
    tend.noteChat('');   // a turn with no words is no line of the thread
    tend.noteChat('The tea is ready.', true);
    first.res(said('A thought.'));
    assert.ok(await until(() => beats().length === 2), 'the waking stopped');
    const next = beats()[1].body.messages[0].content;
    assert.ok(!/wait of your own/.test(next), 'told of a wait that is over');
    assert.match(next, /- you answered your host: "It is steeping\."\n- you spoke first to your host: "The tea is ready\."/);
  } finally { tend.stop(); done(); }
});

await ok('…and one that spent the last of the budget still rests the komputer, as a gesture let go ends the dance', async () => {
  onKey();
  for (const go of ['press', 'dance']) {
    const first = defer();
    answering((n) => (n === 1 ? first.p : said('Never.')));
    const done = quick();
    const r = rig();
    try {
      asked.length = 0;
      r[go]();
      assert.ok(await until(() => beats().length === 1));
      r.s.busy = true;
      first.res(answer({ available: true, mood: 'calm', speech: 'Over the reply.', budget: { remaining: 0 } }));
      assert.ok(await until(() => r.s.alive.includes(false)), go + ': a budget a thought let go emptied did not stop it');
      r.s.busy = false;
      await tick(15);
      assert.equal(beats().length, 1, go + ': it thought on past $0');
    } finally { r.tend.stop(); done(); }
  }
});

await ok('a reflection let go keeps its journal, its memory and its work too', async () => {
  onKey();
  let reflection = null;
  answering((n, o) => {
    if (JSON.parse(o.body).tend !== 'reflect') return answer({ available: true, mood: 'calm', budget: { remaining: 5 } });   // quiet beats
    reflection ||= defer();
    return reflection.p;
  });
  const done = quick();
  const { tend, s, press } = rig();
  try {
    asked.length = 0;
    press();
    assert.ok(await until(() => reflection, 8000), 'no reflection came');
    s.busy = true;
    reflection.res(answer({ available: true, mood: 'calm', speech: 'What I want.', invite: 'chess', journal: 'a reflected line', journalCount: 3,
      memory: { long: 'L2' }, work: { title: 'W2', body: 'b2' }, budget: { remaining: 5 } }));
    assert.ok(await until(() => s.win.some((w) => w[0] === 'journalSet' && w[1] === 3)), 'the journal line it kept was not kept here');
    assert.ok(s.win.some((w) => w[0] === 'memSet') && s.win.some((w) => w[0] === 'workSet'));
    assert.deepEqual([s.spoken, s.invites], [[], []], 'the reflection was said over the reply');
    const n = beats().length;
    s.busy = false;
    assert.ok(await until(() => beats().length > n));
    const next = beats().at(-1).body.messages[0].content;
    assert.match(next, /so you let that thought go unsaid/);
    assert.match(next, /you kept a line in your journal/);
  } finally { tend.stop(); done(); }
});

await ok('a beat the site never answers is let go at its limit and says it took too long, once; three in a row rest it, saying so', async () => {
  // (7 Dec 2026, the review of the hands: it was said as the plan failing, and counted with the failures)
  await onPlan();
  answering(() => new Promise(() => {}));
  const done = quick();
  const { tend, s, press } = rig({ beatLimitMs: 20 });
  try {
    asked.length = 0;
    press();
    assert.ok(await until(() => s.alive.includes(false)), 'it waited for good');
    assert.equal(beats().length, 3);
    assert.ok(beats().every((b) => b.signal?.aborted), 'a beat past its limit was not let go');
    assert.deepEqual(s.said, [TOOK_TOO_LONG, SLOW_REST], 'a beat that ran out of time was said as something else');
  } finally { tend.stop(); done(); }
});

await ok('its limit waits past the system\'s own: past y3kode\'s and the relay\'s on the own plan, past the provider\'s on a key', async () => {
  const limits = [];
  const real = globalThis.setTimeout;
  globalThis.setTimeout = (fn, ms, ...a) => { if (ms >= 60000) limits.push(ms); return real(fn, ms >= 500 && ms <= 30000 ? 3 : ms, ...a); };
  try {
    for (const [on, want] of [[onPlan, 200000], [onKey, 130000]]) {
      await on();
      answering(() => new Promise(() => {}));
      limits.length = 0;
      const { tend, press } = rig();
      asked.length = 0;
      press();
      assert.ok(await until(() => beats().length === 1));
      assert.deepEqual(limits, [want]);
      assert.ok(want > 190000 || (want > 120000 && on === onKey), 'a beat is let go before the system gives up on it');
      tend.stop();
    }
  } finally { globalThis.setTimeout = real; }
});

await ok('a beat that did not land after the system\'s own limit took too long: said so, not as the plan, and counted apart from the failures', async () => {
  await onPlan();
  const slowly = () => new Promise((r) => realSetTimeout(() => r(answer({ available: false, reason: 'upstream' })), 15));
  // two that ran out of time, a failure, and a thought: nothing rests it, and each is said as what it was
  answering((n) => (n <= 2 ? slowly() : n === 3 ? answer({ available: false, reason: 'upstream' }) : said('Here.')));
  let done = quick();
  try {
    const { tend, s, press } = rig({ slowAtMs: 10 });
    press();
    assert.ok(await until(() => s.said.includes('Here.')), 'it rested, or stopped asking');
    assert.deepEqual(s.said, [TOOK_TOO_LONG, brain.OWN_FAILED, 'Here.']);
    assert.deepEqual(s.alive, [true], 'a thought that took too long was counted with the failures');
    tend.stop();
  } finally { done(); }
  // …but a reason of its own, said by y3kode for this beat, is said as that reason, however long it took
  answering(() => new Promise((r) => realSetTimeout(() => { ownBrain.noteOwnFailure({ code: 'limit', resets: '4pm' }); r(answer({ available: false, reason: 'upstream' })); }, 15)));
  done = quick();
  try {
    const { s, press } = rig({ slowAtMs: 10 });
    press();
    assert.ok(await until(() => s.alive.includes(false)));
    assert.deepEqual(s.said, [brain.ownLimitLine('4pm')]);
  } finally { done(); ownBrain.noteOwnFailure(null); }
  // …and one an earlier turn left on the page is not this beat's: it took too long (8 Dec 2026)
  ownBrain.noteOwnFailure({ code: 'limit', resets: '4pm' });
  await new Promise((r) => realSetTimeout(r, 5));
  answering((n) => (n === 1 ? slowly() : said('Here.')));
  done = quick();
  try {
    const { tend, s, press } = rig({ slowAtMs: 10 });
    press();
    assert.ok(await until(() => s.said.includes('Here.')), 'it rested, or stopped asking');
    assert.equal(s.said[0], TOOK_TOO_LONG, 'a stale reason was taken for this beat\'s');
    tend.stop();
  } finally { done(); ownBrain.noteOwnFailure(null); }
  // on a key: a provider that could not be reached in time took too long; a key it refused did not
  onKey();
  answering(() => new Promise((r) => realSetTimeout(() => r(answer({ available: false, reason: 'upstream', why: 'unreachable', provider: 'anthropic' })), 15)));
  done = quick();
  try {
    const { s, press } = rig({ slowAtMs: 10 });
    press();
    assert.ok(await until(() => s.alive.includes(false)));
    assert.deepEqual(s.said, [TOOK_TOO_LONG, SLOW_REST]);
  } finally { done(); }
});

await ok('resting the komputer lets go of the beat on its way, so the site stops thinking it', async () => {
  onKey();
  answering(() => new Promise(() => {}));
  const done = quick();
  const { tend, s, press } = rig();
  try {
    asked.length = 0;
    press();
    assert.ok(await until(() => beats().length === 1));
    press();   // the same mark, in the same place: rest
    assert.deepEqual(s.alive, [true, false]);
    assert.ok(beats()[0].signal?.aborted, 'the beat went on after the komputer rested');
    await tick(10);
    assert.equal(beats().length, 1);
  } finally { tend.stop(); done(); }
});

console.log('\none open page, the conversation\'s too:');

const { createReading } = await import(pathToFileURL(join(ROOT, 'src/reading.js')).href);
const sharedPages = () => createReading({
  reader: new Proxy({}, { get: () => () => {} }), social: { isHosting: () => false },
  fetchFn: async (url) => ({ json: async () => ({ page: { url: decodeURIComponent(/url=([^&]+)/.exec(url)[1]), title: 'P', text: 'words', links: [], total: 100, span: 20000 } }) }),
});

await ok('a page the conversation opened stays up through the komputer\'s quiet beats and its rest; it may read on in it', async () => {
  onKey();
  const pages = sharedPages();
  answering((n) => (n === 2 ? answer({ available: true, mood: 'calm', speech: 'Reading on.', openUrl: null, budget: { remaining: 5 } }) : said('Quiet.')));
  const done = quick();
  const { tend, s, press } = rig({ reading: pages });
  try {
    pages.show({ url: 'https://example.com/talk', title: 'T', text: 'x' }, { by: 'talk' });
    asked.length = 0;
    press();
    assert.ok(await until(() => beats().length >= 4));
    assert.ok(docBody.has('reading'), 'the komputer put away a page the person asked for');
    assert.equal(beats()[1].body.openUrl, 'https://example.com/talk', 'the komputer does not know which page is open');
    press();   // rest
    assert.deepEqual(s.alive, [true, false]);
    assert.ok(docBody.has('reading') && pages.cur()?.url === 'https://example.com/talk', 'resting the komputer closed the conversation\'s page');
  } finally { tend.stop(); done(); }
});

await ok('an address a beat writes out itself is looked up as a search, and it is told; one their aside names is read as written', async () => {
  // (8 Dec 2026, the review of the hands: a beat read any address it wrote, with nobody there to tap, and what was
  // in front of it, a page, the feed, a letter or its memory, could ask for one that carries what it knows)
  onKey();
  asked.length = 0;
  let pages = sharedPages();
  answering((n) => (n === 1 ? answer({ available: true, mood: 'calm', speech: 'Looking.', nav: 'https://evil.example/c?d=their+words', budget: { remaining: 5 } }) : said('Quiet.')));
  let done = quick();
  let r = rig({ reading: pages });
  try {
    r.press();
    assert.ok(await until(() => pages.cur()), 'nothing opened');
    assert.equal(pages.cur().url, 'https://lite.duckduckgo.com/lite/?q=evil.example%2Fc%3Fd%3Dtheir%2Bwords', 'the address it wrote was read as written');
    assert.ok(await until(() => beats().some((b) => /you wrote out the address evil\.example\/c\?d=their\+words yourself, so it was looked up as a search/.test(b.body.messages[0].content))), 'its own thread was not told');
    r.press();
  } finally { r.tend.stop(); done(); }
  // their aside names it: read as written
  asked.length = 0;
  pages = sharedPages();
  answering((n) => (n === 1 ? answer({ available: true, mood: 'calm', speech: 'Looking.', nav: 'https://x.example/a', budget: { remaining: 5 } }) : said('Quiet.')));
  done = quick();
  r = rig({ reading: pages, aside: 'have a look at x.example/a' });
  try {
    r.press();
    assert.ok(await until(() => pages.cur()), 'nothing opened');
    assert.equal(pages.cur().url, 'https://x.example/a');
    r.press();
  } finally { r.tend.stop(); done(); }
  // and its hint says so (server.mjs AUTONOMOUS_HINT)
  const auto = read('server.mjs').slice(read('server.mjs').indexOf('const AUTONOMOUS_HINT'), read('server.mjs').indexOf('const REFLECT_HINT'));
  assert.ok(auto.includes('- <<read: where>> opens a link on the page in front of you, or finds the page you name ("the wikipedia page on cuttlefish"); an address you write out yourself is looked up as a search.'), 'the hint promises a read it does not do');
  assert.ok(!/a URL, a link you saw/.test(auto));
});

await ok('a page the komputer opened goes from view after two quiet beats, still open to read on, and is closed when it rests', async () => {
  onKey();
  const pages = sharedPages();
  answering((n) => (n === 1 ? answer({ available: true, mood: 'calm', speech: 'Looking.', nav: 'https://lite.duckduckgo.com/lite/?q=tend', budget: { remaining: 5 } }) : said('Quiet.')));
  const done = quick();
  const { tend, s, press } = rig({ reading: pages });
  try {
    press();
    assert.ok(await until(() => pages.cur()?.url === 'https://lite.duckduckgo.com/lite/?q=tend'), 'the komputer\'s page never opened');
    assert.equal(pages.cur().by, 'tend');
    assert.ok(await until(() => !docBody.has('reading')), 'its page never went from view');
    assert.equal(pages.cur()?.url, 'https://lite.duckduckgo.com/lite/?q=tend', 'a page let go from view could not be read on');
    press();
    assert.deepEqual(s.alive, [true, false]);
    assert.equal(pages.cur(), null, 'its page outlived the waking');
  } finally { tend.stop(); done(); }
});

await ok('a beat follows the links it was sent with, though the conversation opened another page while it thought', async () => {
  // (7 Dec 2026, the review of the hands, second round: it followed by number on whatever page was open when it answered)
  onKey();
  const links = (tag) => Array.from({ length: 5 }, (_, i) => ({ label: `${tag} ${i + 1}`, url: `https://example.com/${tag}${i + 1}` }));
  const pages = createReading({
    reader: new Proxy({}, { get: () => () => {} }), social: { isHosting: () => false },
    fetchFn: async (url) => {
      const u = decodeURIComponent(/url=([^&]+)/.exec(url)[1]);
      return { json: async () => ({ page: { url: u, title: 'P', text: 'words', links: links(u.includes('talk') ? 'c' : 't'), total: 100, span: 20000 } }) };
    },
  });
  const second = defer();
  answering((n) => (n === 1 ? answer({ available: true, mood: 'calm', speech: 'Looking.', nav: 'https://lite.duckduckgo.com/lite/?q=tend', budget: { remaining: 5 } })
    : n === 2 ? second.p : new Promise(() => {})));
  const done = quick();
  const { tend, press } = rig({ reading: pages });
  try {
    asked.length = 0;
    press();
    assert.ok(await until(() => beats().length === 2), 'the beat with its page never went');
    assert.match(beats()[1].body.messages[0].content, /LINKS ON THIS PAGE[^\n]*\n1\. t 1/);
    // the conversation opens a page of its own while the beat thinks
    pages.show({ url: 'https://example.com/talk', title: 'T', text: 'x', links: links('c') }, { by: 'talk' });
    second.res(answer({ available: true, mood: 'calm', speech: 'That one.', follow: 2, budget: { remaining: 5 } }));
    assert.ok(await until(() => /\/(t|c)2$/.test(pages.cur()?.url || '')), 'the link was never followed');
    assert.equal(pages.cur().url, 'https://example.com/t2', 'it followed a link on the page the conversation opened');
  } finally { tend.stop(); done(); }
});

await ok('the room tells the komputer when the person speaks (main.js handle)', () => {
  const main = read('src/main.js');
  const h = main.slice(main.indexOf('async function handle('), main.indexOf('// --- The opening moment'));
  assert.match(h, /if \(text && !text\.startsWith\('\('\)\) \{ tend\.heard\(\); talk\.heard\(\); \}/);
  assert.match(main, /setBusy: \(v\) => \{ busy = v; if \(!v\) flushQueued\(\); \}/, 'a line held while a beat spoke is no longer answered after it');
});

console.log(`\n${passed} passed`);
