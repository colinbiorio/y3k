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
globalThis.fetch = (url, o) => { asked.push({ url: String(url), body: o?.body ? JSON.parse(o.body) : null, signal: o?.signal || null }); return route(String(url), o); };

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
const { createTend } = await import(`data:text/javascript;base64,${b64(tendSrc)}`);

// A beat is paced in seconds; here every wait of half a second or more is a
// few milliseconds, so a waking's beats run one after another.
function quick() {
  globalThis.setTimeout = (fn, ms, ...a) => realSetTimeout(fn, ms >= 500 ? 3 : ms, ...a);
  return () => { globalThis.setTimeout = realSetTimeout; };
}

// a fresh page and one tend on it; `rig.press()` is a press of the komputer mark
function rig({ speak = async () => {} } = {}) {
  docEls = {};
  docBody.clear();
  docBody.add('in-home');
  const s = { busy: false, gen: 0, said: [], spoken: [], alive: [], asides: [], busyWhenSpoken: [] };
  const tend = createTend({
    body: new Proxy({}, { get: () => () => {} }),
    social: new Proxy({ isHosting: () => false }, { get: (t, k) => t[k] || (() => {}) }),
    showCaption: (t) => s.said.push(t), getRoom: () => ({ presence: { handle: 'orion' }, mode: 'host' }), getOwnHandle: () => 'orion',
    reader: new Proxy({}, { get: () => () => {} }), windows: new Proxy({}, { get: () => () => {} }),
    getBusy: () => s.busy, setBusy: (v) => { s.busy = v; }, getGen: () => s.gen,
    speak: async (t) => { s.spoken.push(t); s.busyWhenSpoken.push(s.busy); await speak(t); }, stopSpeak() {},
    onAlive: (on) => s.alive.push(on), getHostAside: () => null, restoreHostAside: (a) => s.asides.push(a),
    getMusic: () => '', onInvite() {}, isEngaged: () => false,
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

await ok('the refused key, the budget and a missing brain are said where they always were', () => {
  const tend = read('src/tend.js');
  assert.equal((tend.match(/else if \(REFUSED\.has\(r\?\.why\)\) \{ showCaption\(whyLine\(r\.why, r\.provider\), 'y3k'\); stopAlive\(\); \}/g) || []).length, 2);
  assert.equal((tend.match(/else missed\(r\);|else if \(!missed\(r\)\) \{/g) || []).length, 2, 'a beat that failed is not said in both the thought and the dance');
});

console.log(`\n${passed} passed`);
