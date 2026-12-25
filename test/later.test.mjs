// The rooms that come when they are opened (src/later.mjs), and that the first visit is without them.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { later } from '../src/later.mjs';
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
console.log(`\n${passed} checks passed.`);
