// The rooms that come when they are opened (src/later.mjs), and that the first visit is without them.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { later } from '../src/later.mjs';
import { notHere } from '../src/not-here.mjs';
import { moduleGraph } from '../delivery.mjs';

const root = new URL('../', import.meta.url).pathname;
let passed = 0; const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ok  ' + name); };
const settle = () => new Promise((r) => setImmediate(() => setImmediate(r)));
const made = () => { const log = []; return { log, open: (g) => log.push('open ' + g.id), close: () => log.push('close'), hear: (t) => t === 'yes' }; };

await ok('opened: fetched once, made once, given the grid; closed and opened again, the same room', async () => {
  const room = made(); let n = 0; const r = later(async () => { n += 1; return room; }); assert.equal(n, 0, 'fetched before it was opened');
  const g = { id: 'a', innerHTML: 'x' }; r.open(g); assert.equal(g.innerHTML, ''); assert.equal(r.hear('yes'), false); await settle(); assert.deepEqual(room.log, ['open a']); assert.equal(r.hear('yes'), true);
  r.close(); r.open(g); assert.deepEqual(room.log, ['open a', 'close', 'open a']); assert.equal(n, 1);
});
await ok('left while it was coming: it does not open over what they went to', async () => { const room = made(), r = later(async () => room); r.open({ id: 'a' }); r.close(); await settle(); assert.deepEqual(room.log, []); });
await ok('it did not come: said once, only to someone still there, and tried again the next time', async () => {
  let n = 0, said = 0; const room = made(), r = later(async () => { n += 1; if (n < 3) throw new Error('offline'); return room; }, { sorry: () => { said += 1; } });
  r.open({ id: 'a' }); await settle(); assert.equal(said, 1); r.open({ id: 'a' }); r.close(); await settle(); assert.equal(said, 1); r.open({ id: 'a' }); await settle(); assert.deepEqual(room.log, ['open a']);
});
await ok('it did not come: the page says so, asks again on a press or when the network is back, and at last for a fresh page', async () => {
  const page = () => { const on = {}, el = { isConnected: true, querySelector: () => ({ addEventListener: (k, f) => { on.press = f; } }) }, g = { innerHTML: '', querySelector: () => el }; return { on, el, g, win: { addEventListener: (k, f) => { on[k] = f; }, removeEventListener: (k) => { delete on[k]; } } }; };
  let n = 0, fresh = 0; const again = () => { n += 1; }, reload = () => { fresh += 1; };
  const a = page(); notHere(a.g, again, { win: a.win, online: () => false }); assert.match(a.g.innerHTML, /no connection/); a.on.online(); assert.equal(n, 1); assert.equal(a.on.online, undefined, 'once');
  const b = page(); notHere(b.g, again, { win: b.win, online: () => false }); b.el.isConnected = false; b.on.online(); assert.equal(n, 1, 'they went elsewhere');
  const c = page(); notHere(c.g, again, { win: c.win, online: () => true }); c.on.press(); assert.equal(n, 2); assert.equal(c.on.online, undefined);
  const d = page(); notHere(d.g, again, { times: 2, win: d.win, online: () => true, reload }); assert.match(d.g.innerHTML, /reload the page/); d.on.press(); assert.deepEqual([n, fresh], [2, 1]);
});
await ok('asked for from elsewhere (a challenge from a profile): the room itself', async () => { const room = made(); assert.equal(await later(async () => room).get(), room); });
await ok('the first visit is without them', async () => {
  const g = await moduleGraph(root.replace(/\/$/, ''), readFileSync(root + 'index.html', 'utf8'));
  for (const f of ['chess', 'chess-core', 'chess-rules', 'match-view', 'twenty', 'twenty-seal', 'life', 'frequencies']) assert.ok(!g.paths.includes(`/src/${f}.js`), f + ' is on every first visit again');
  assert.ok(!g.paths.some((p) => p.startsWith('/src/frequencies/')));
});
await ok('a shared life and the way back from lichess are what home opens on, and nothing puts the orb over them', () => {
  const main = readFileSync(root + 'src/main.js', 'utf8'), social = readFileSync(root + 'src/social.js', 'utf8');
  assert.match(main, /social\.enterHome\(\);[^\n]*\n\}/, 'something follows enterHome in showHome'); assert.match(social, /showView\(landed \? 'orb' : chessReturn\(\) \? 'chess' : lifeWatch \? 'life' : 'orb'\); landed = true;/);
});
await ok('a challenge whose game did not arrive says so and gives the button back: no name is called that the file no longer has', () => {
  const social = readFileSync(root + 'src/social.js', 'utf8');
  assert.ok(!/\bsorry\(/.test(social), 'sorry() is called but was removed with the rooms that come later');
  assert.match(social, /sendChallenge\(p\.handle\), \(\) => \{ toastOnce\('That did not load\. Reload the page and try again\.'\); return false; \}\)/);
});
console.log(`\n${passed} checks passed.`);
