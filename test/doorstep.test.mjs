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
async function page({ user = null, status = 200, search = '', fails = false } = {}) {
  const listeners = [], timers = [], classes = new Set(['gated', 'entering']), log = [];
  const el = (id, more = {}) => ({ id, textContent: '', hidden: false, dataset: {}, value: '', type: '', setAttribute() {}, addEventListener() {}, click() { log.push('click ' + id); }, closest(s) { return s === 'button' && more.button ? this : null; }, ...more });
  const els = { 'login-form': el('login-form', { requestSubmit() { log.push('submit'); } }), 'login-error': el('login-error'), 'login-tag': el('login-tag'), 'login-email': el('login-email'), 'login-pass': el('login-pass'), 'login-toggle': el('login-toggle', { button: true, type: 'button' }), 'login-agree': el('login-agree'), 'login-wait': el('login-wait'), 'login-skip': el('login-skip', { button: true, type: 'button' }), enter: el('enter', { button: true, type: 'submit' }), curtain: el('curtain', { remove() { log.push('curtain gone'); } }),
    login: el('login', { addEventListener: (t, f) => listeners.push([t, f]), removeEventListener: (t, f) => { const i = listeners.findIndex((l) => l[0] === t && l[1] === f); if (i >= 0) listeners.splice(i, 1); } }) };
  const doc = { getElementById: (id) => els[id] || null, querySelector: () => null, body: { classList: { add: (...c) => c.forEach((x) => classes.add(x)), remove: (...c) => c.forEach((x) => classes.delete(x)), contains: (c) => classes.has(c) } } };
  const asked = []; const fetch = async (u) => { asked.push(u); if (fails) throw new TypeError('offline'); return { status, json: async () => ({ user }) }; };
  const src = SRC.replace(/^import .*$/m, '').replace(/^export (let|const|function|async function)/gm, '$1');
  const m = new Function('document', 'location', 'fetch', 'localStorage', 'setTimeout', 'matchMedia', 'mountAppMercury', 'console', src + '\nreturn { arrived, open, lift, setAuthMode, NEAR_MS, COMING_LINE, get sdf() { return sdfMercury; } };')(doc, { search }, fetch, { getItem: () => null, setItem() {} }, (f, ms) => timers.push([f, ms]), () => ({ matches: false }), () => true, console);
  await settle();
  const near = async () => { timers.filter((t) => t[1] === m.NEAR_MS).forEach((t) => t[0]()); await settle(); };
  const press = (id, type = 'click') => { const e = { type, target: els[id], stopped: false, preventDefault() {}, stopImmediatePropagation() { this.stopped = true; } }; listeners.filter((l) => l[0] === type).forEach((l) => l[1](e)); return e.stopped; };
  return { m, els, classes, near, press, log, asked };
}

await ok('nobody is signed in and the house is far behind: the card is lifted, once', async () => {
  const p = await page(); assert.deepEqual(p.asked, ['/api/auth/me']); assert.ok(p.classes.has('entering'), 'before it knows the house is far'); await p.near();
  assert.ok(!p.classes.has('entering') && p.classes.has('early') && p.classes.has('surfacing')); assert.equal(p.m.arrived(), true); p.m.lift(); assert.equal(p.els['login-form'].dataset.mode, 'signup');
});
await ok('someone, no answer, an error page, a shared link, or a house close behind: the door is main.js\'s, as it was', async () => {
  for (const o of [{ user: { id: 'a' } }, { user: undefined }, { fails: true }, { status: 502 }, { search: '?h=00000000-0000-4000-8000-000000000000' }]) { const p = await page(o); await p.near(); assert.ok(p.classes.has('entering') && !p.classes.has('early'), JSON.stringify(o)); assert.equal(p.m.arrived(), false); }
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
  const links = injectPreloads(html, g.paths, g.first).match(/<link rel="modulepreload"[^>]*>/g); assert.ok(links.slice(0, g.first).every((l) => !/fetchpriority/.test(l)) && links.slice(g.first).every((l) => /fetchpriority="low"/.test(l)));
  assert.ok(html.indexOf('src="src/doorstep.js"') < html.indexOf('src="src/main.js"'));
});
await ok('main.js stands on it: it says it has come, opens the card if nobody has, and makes the kept press after its buttons are wired', () => {
  const m = read('src/main.js'); assert.match(m, /const cardUp = doorstep\.arrived\(\);/); assert.match(m, /if \(cardUp && who\) \{ account = who; enterApp\(\); return; \}/);
  assert.match(m, /doorstep\.lift\(\);[^\n]*\n  doorstep\.open\(\);/); assert.ok(m.indexOf("loginForm?.addEventListener('submit'") < m.indexOf('doorstep.open();')); assert.ok(!/mountAppMercury/.test(m));
});
console.log(`\n${passed} checks passed.`);
