// The doorstep (src/doorstep.js): the sign-in card before the rest of the site, and only for someone the site has said is
// nobody; a press made too early is kept and made again, once.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { staticImports, moduleGraph, injectPreloads } from '../delivery.mjs';

const root = new URL('../', import.meta.url).pathname, read = (f) => readFileSync(root + f, 'utf8');
const SRC = read('src/doorstep.js');
let passed = 0; const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ok  ' + name); };
const settle = () => new Promise((r) => setImmediate(() => setImmediate(() => setImmediate(r))));

// the module run on a made-up page: its one import and its exports made plain
async function page({ user = null, status = 200, search = '', fails = false, lost = false, decode = async () => {}, nofeel = false, hang = false, at = 100 } = {}) {
  const log2 = [], later = [{ rel: 'y3k-later' }, { rel: 'y3k-later' }];
  const listeners = [], timers = [], classes = new Set(['gated', 'entering']), log = [];
  const el = (id, more = {}) => ({ id, textContent: '', hidden: false, dataset: {}, value: '', type: '', setAttribute() {}, addEventListener() {}, click() { log.push('click ' + id); }, closest(s) { return s === 'button' && more.button ? this : null; }, ...more });
  const els = { 'login-form': el('login-form', { requestSubmit() { log.push('submit'); } }), 'login-error': el('login-error'), 'login-tag': el('login-tag'), 'login-email': el('login-email'), 'login-pass': el('login-pass'), 'login-toggle': el('login-toggle', { button: true, type: 'button' }), 'login-agree': el('login-agree'), 'login-wait': el('login-wait'), 'login-skip': el('login-skip', { button: true, type: 'button' }), enter: el('enter', { button: true, type: 'submit' }), curtain: el('curtain', { remove() { log.push('curtain gone'); } }),
    login: el('login', { addEventListener: (t, f) => listeners.push([t, f]), removeEventListener: (t, f) => { const i = listeners.findIndex((l) => l[0] === t && l[1] === f); if (i >= 0) listeners.splice(i, 1); } }) };
  const plain = [], doc = { createElement: () => ({}), head: { append(x) { assert.equal(log2.length, 0, 'before the house is called'); plain.push(x.src); if (hang) return; (nofeel ? x.onerror : x.onload)(); } }, getElementById: (id) => els[id] || null, querySelector: (q) => (q === '#login .login-logo' ? { decode } : null), querySelectorAll: () => later, body: { classList: { add: (...c) => c.forEach((x) => classes.add(x)), remove: (...c) => c.forEach((x) => classes.delete(x)), contains: (c) => classes.has(c) } } };
  const asked = []; const fetch = async (u) => { asked.push(u); if (fails) throw new TypeError('offline'); return { status, json: async () => ({ user }) }; };
  const src = SRC.replace(/^import .*$/m, '').replace("import('./main.js')", 'importHouse()').replace(/^export (let|const|function|async function)/gm, '$1');
  const m = new Function('document', 'location', 'fetch', 'localStorage', 'setTimeout', 'matchMedia', 'mountAppMercury', 'importHouse', 'performance', 'requestAnimationFrame', 'console', src + '\nreturn { arrived, open, lift, setAuthMode, NEAR_MS, COMING_LINE, LOST_LINE, CARD_MS, SOON_MS, get sdf() { return sdfMercury; } };')(doc, { search }, fetch, { getItem: () => null, setItem() {} }, (f, ms) => timers.push([f, ms]), () => ({ matches: false }), () => true, async () => { log2.push(later.map((l) => l.rel).join()); if (lost) throw new Error('lost'); }, { now: () => at }, (f) => f(), console);
  await settle();
  const near = async () => { timers.filter((t) => t[1] === m.NEAR_MS).forEach((t) => t[0]()); await settle(); };
  const press = (id, type = 'click') => { const e = { type, target: els[id], stopped: false, preventDefault() {}, stopImmediatePropagation() { this.stopped = true; } }; listeners.filter((l) => l[0] === type).forEach((l) => l[1](e)); return e.stopped; };
  return { m, els, classes, near, press, log, asked, log2, timers, plain };
}

await ok('nobody is signed in and the house is far behind: the card is lifted, once', async () => {
  const p = await page(); assert.deepEqual(p.asked, ['/api/auth/me']); assert.ok(p.classes.has('entering'), 'before it knows the house is far'); await p.near();
  assert.ok(!p.classes.has('entering') && p.classes.has('early') && p.classes.has('surfacing')); assert.equal(p.m.arrived(), true); p.m.lift(); assert.equal(p.els['login-form'].dataset.mode, 'signup');
});
await ok('someone, no answer, an error page, a shared link, or a house close behind: the door is main.js\'s, as it was', async () => {
  for (const o of [{ user: { id: 'a' } }, { user: false }, { fails: true }, { status: 502 }, { search: '?h=00000000-0000-4000-8000-000000000000' }]) { const p = await page(o); await p.near(); assert.ok(p.classes.has('entering') && !p.classes.has('early'), JSON.stringify(o)); assert.equal(p.m.arrived(), false); }
  const q = await page(); assert.equal(q.m.arrived(), false); await q.near(); assert.ok(q.classes.has('entering'), 'lifted under main.js');
});
await ok('a press made too early is kept, said, and made once when the buttons answer; the last one counts; the switch works at once', async () => {
  const p = await page(); await p.near(); assert.ok(p.press('login-skip')); assert.equal(p.els['login-wait'].textContent, p.m.COMING_LINE); assert.ok(!p.press('login-toggle')); assert.ok(!p.press('enter'), 'it comes as the form\'s own submit');
  assert.ok(p.press('login-form', 'submit')); assert.ok(p.press('login-form', 'submit')); assert.deepEqual(p.log, []); p.m.arrived(); p.m.open(); assert.deepEqual(p.log, ['submit']); assert.equal(p.els['login-wait'].textContent, '');
  p.m.open(); assert.deepEqual(p.log, ['submit']); assert.ok(!p.press('login-skip'), 'still holding after the house is here');
});
await ok('it stays small: the liquid and nothing else, listed before the house, which is asked for less urgently', async () => {
  assert.deepEqual(staticImports(SRC), ['./mercury-mount.js']);
  const html = read('index.html'), g = await moduleGraph(root.replace(/\/$/, ''), html);
  assert.deepEqual(g.paths.slice(0, g.first).sort(), ['/src/doorstep.js', '/src/mercury-buttons.js', '/src/mercury-mount.js', '/src/pace.js']); assert.equal(g.paths[g.first], '/src/main.js'); assert.equal(new Set(g.paths).size, g.paths.length);
  const out = injectPreloads(html, g.paths, g.first); assert.equal(out.match(/<link rel="modulepreload"/g).length, g.first); assert.equal(out.match(/<link rel="y3k-later"/g).length, g.paths.length - g.first);
  assert.ok(!/<script[^>]*src="src\/main\.js"/.test(html), 'the page asks for the house itself, beside the card'); assert.match(html, /<link rel="y3k-house" href="src\/main\.js" \/>/);
});
await ok('the house is called for once the card\'s picture is in, or has taken too long; one that never comes is said', async () => {
  let done; const p = await page({ decode: () => new Promise((r) => { done = r; }) }); assert.deepEqual(p.log2, [], 'called for beside the card'); done(); await settle(); assert.deepEqual(p.log2, ['modulepreload,modulepreload']);
  const q = await page({ decode: () => new Promise(() => {}) }); q.timers.filter((t) => t[1] === q.m.CARD_MS).forEach((t) => t[0]()); await settle(); assert.equal(q.log2.length, 1);
  const err = console.error; console.error = () => {}; try { const r = await page({ lost: true }); await settle(); assert.equal(r.els['login-wait'].textContent, r.m.LOST_LINE); } finally { console.error = err; }
});
await ok('a slow page on a second visit: the card is up before the house, which is here already, takes hold of the page', async () => {
  const p = await page({ at: 1500 }); assert.equal(p.log2.length, 0, 'the house ran first'); await p.near(); assert.ok(p.classes.has('early')); p.timers.filter((t) => t[1] === undefined).forEach((t) => t[0]()); await settle(); assert.equal(p.log2.length, 1);
  assert.equal((await page({ at: 1500, user: { id: 'a' } })).log2.length, 1, 'somebody signed in waits for nothing but the answer');
  const q = await page({ at: 1500, fails: true }); assert.equal(q.log2.length, 1); assert.equal((await page({ at: 300 })).log2.length, 1, 'a quick page has one entrance');
});
await ok('the feel engine comes in behind the card, before the house runs; without it the house still comes', async () => {
  assert.ok(!/motion-13/.test(read('index.html')), 'the page itself does not wait for it');
  for (const nofeel of [false, true]) { const p = await page({ nofeel }); await settle(); assert.deepEqual(p.plain, ['src/vendor/motion-13.1.1.js']); assert.equal(p.log2.length, 1, 'the house is called'); }
  const p = await page({ hang: true }); await settle(); assert.equal(p.log2.length, 0, 'the house waits for it');
});
await ok('main.js stands on it: it says it has come, opens the card if nobody has, and makes the kept press after its buttons are wired', () => {
  const m = read('src/main.js'); assert.match(m, /const cardUp = doorstep\.arrived\(\);/); assert.match(m, /if \(cardUp && who\) \{ account = who; enterApp\(\); return; \}/);
  assert.match(m, /doorstep\.lift\(\);[^\n]*\n  doorstep\.open\(\);/); assert.ok(m.indexOf("loginForm?.addEventListener('submit'") < m.indexOf('doorstep.open();')); assert.ok(!/mountAppMercury/.test(m));
});
console.log(`\n${passed} checks passed.`);
