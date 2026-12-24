// THE TOWN IT LIVES IN, IN THE GAME (2026-12-24; src/game/town.js, GAME.md): the places a life has lived in, standing in
// the still water, its streets laid as they are walked. The drawing (town-art.js) is looked at in a real browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTown, townThere, crosses, APART, NEAR, PICTURES } from '../src/game/town.js';
import { cleanPlace, loadState } from '../src/game/state.js';
let passed = 0;
const ok = async (name, fn) => { await fn(); passed++; console.log(`  ✓ ${name}`); };
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const settle = () => new Promise((r) => setTimeout(r, 0));
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// a town of rows and columns, asked for as y3kode answers (y3k-code/walk.mjs): five ways at the most, the way back first
const W = 7, H = 6, id = (x, y) => `p${y * W + x + 1}`;
function made({ version = '0.3.52', gone = new Set() } = {}) {
  const asked = [];
  const cmd = async (c) => {
    asked.push(c);
    if (c.cmd === 'engine.hello') return { ok: true, version };
    if (c.cmd === 'life.place') return { ok: true, id: c.place, frame: 'F' + c.place };
    if (c.cmd !== 'life.walk') throw new Error('asked for ' + c.cmd);
    const k = c.to ? +c.to.slice(1) - 1 : 0, x = k % W, y = (k / W) | 0;
    if (gone.has(c.to)) return { ok: true, place: { id: 'p1', name: 'elsewhere' }, ways: [], moments: [] };
    const ways = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([a, b]) => [x + a, y + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < W && b < H).map(([a, b]) => ({ id: id(a, b), name: `place ${id(a, b)}` }));
    return { ok: true, place: { id: id(x, y), name: `place ${id(x, y)}` }, ways, moments: [{ n: k * 2 + 1, when: 'Sunday, morning', say: 'Good morning.', answer: 'Ann: “Morning.”' }, { n: k * 2, when: 'Friday, dusk', say: 'Good evening.', answer: '' }] };
  };
  return { cmd, asked };
}

console.log('the town it lives in, in the game (src/game/town.js):');
await ok('it is offered only where a life has lived and y3kode knows the way', async () => {
  assert.equal(await townThere(made().cmd), true);
  const old = made({ version: '0.3.51' }); assert.equal(await townThere(old.cmd), false); assert.ok(!old.asked.some((c) => c.cmd === 'life.walk'), 'an older y3kode is not asked what it does not know');
  assert.equal(await townThere(async () => ({ ok: false, code: 'unpaired' })), false);
  assert.equal(await townThere(async () => { throw new Error('off'); }), false);
  assert.equal(await townThere(async (c) => (c.cmd === 'engine.hello' ? { ok: true, version: '0.3.52' } : { ok: true, place: null })), false);
  assert.equal(await createTown({ cmd: async () => ({ ok: true, place: null }) }).begin(), false);
});
await ok('the first place stands ahead of the body; coming to one lays its ways, and only then', async () => {
  const m = made(), t = createTown({ cmd: m.cmd, light: () => 'day' }); assert.equal(await t.begin(), true);
  assert.equal(t.panes.size, 3); assert.ok(t.at.z < -5 && t.at.x === 0);
  t.step(0.1, 0, 0); await settle(); assert.equal(t.panes.size, 3, 'nobody has gone anywhere');
  const p = t.panes.get('p2'); t.step(0.1, p.x, p.z + NEAR - 0.5); await settle();
  assert.equal(t.at.id, 'p2'); assert.ok(t.panes.size > 3); assert.deepEqual(m.asked.filter((c) => c.cmd === 'life.walk').at(-1), { cmd: 'life.walk', to: 'p2', from: 'p1' });
  const n = m.asked.filter((c) => c.cmd === 'life.walk').length, a = t.panes.get('p1');
  t.step(0.1, a.x, a.z); await settle(); assert.equal(t.at.id, 'p1'); assert.equal(m.asked.filter((c) => c.cmd === 'life.walk').length, n, 'a place already come to is remembered');
});
await ok('walked whole, every place stands clear of every other, where it was first laid, and no street is laid twice', async () => {
  const m = made(), t = createTown({ cmd: m.cmd }); await t.begin(); const first = new Map();
  for (let k = 0; k < 400; k++) { const p = [...t.panes.values()].find((x) => !x.been); if (!p) break; t.step(0.1, p.x, p.z); await settle(); for (const q of t.panes.values()) { if (!first.has(q.id)) first.set(q.id, [q.x, q.z]); assert.deepEqual([q.x, q.z], first.get(q.id), 'a place moved'); } }
  const all = [...t.panes.values()]; assert.equal(all.length, W * H, 'a place that cannot be come to'); assert.ok(all.every((p) => p.been));
  for (const a of all) for (const b of all) if (a !== b) assert.ok(dist(a, b) >= APART, `${a.id} and ${b.id} stand ${dist(a, b)} m apart`);
  assert.equal(new Set(t.streets.map(([a, b]) => [a.id, b.id].sort().join())).size, t.streets.length, 'a street laid twice');
  assert.ok(all.filter((p) => p.pic).length <= PICTURES + 4, 'every picture is held');
});
await ok('what was said there is heard near it, a thing at a time; away from it, nothing', async () => {
  const t = createTown({ cmd: made().cmd }); await t.begin();
  t.step(0.1, 0, -6); assert.equal(t.line.place, 'place p1'); assert.equal(t.line.say, 'Good morning.');
  t.step(3, 0, -6); assert.equal(t.line.say, 'Good morning.'); t.step(20, 0, -6); assert.equal(t.line.say, 'Good evening.'); t.step(20, 0, -6); assert.equal(t.line.say, 'Good morning.');
  t.step(0.1, 0, 400); assert.equal(t.line, null);
});
await ok('a place that is gone, or y3kode shut, leaves the town standing; the origin moving moves it whole', async () => {
  const m = made({ gone: new Set(['p2']) }), t = createTown({ cmd: m.cmd }); await t.begin();
  const p = t.panes.get('p2'); for (let i = 0; i < 4; i++) { t.step(0.1, p.x, p.z); await settle(); }
  assert.equal(t.at.id, 'p1'); assert.equal(m.asked.filter((c) => c.to === 'p2').length, 1, 'asked again and again');
  const was = [p.x, p.z]; t.shift(1500, -10); assert.deepEqual([p.x, p.z], [was[0] - 1500, was[1] + 10]);
  assert.equal(crosses({ x: 0, z: 0 }, { x: 2, z: 2 }, { x: 0, z: 2 }, { x: 2, z: 0 }), true); assert.equal(crosses({ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 0, z: 2 }, { x: 1, z: 2 }), false);
});
await ok('in the game: a place of the map, kept for the next visit; nothing is fought or carried there; it asks y3kode only to read', () => {
  assert.equal(cleanPlace('town'), 'town'); assert.equal(cleanPlace('elsewhere'), 'void');
  assert.equal(loadState({ getItem: () => '{"place":"town"}' }).place, 'town');
  const view = read('src/game/view.js'), town = read('src/game/town.js');
  assert.match(view, /if \(K\.place === 'town'\) \{ say\('not here: people live in these streets'/);
  assert.match(view, /hands: down \|\| K\.aboard \|\| body\.light \|\| K\.place === 'town' \? \{\}/); assert.match(view, /K\.fight\.away\(name === 'town'\)/);
  assert.deepEqual([...new Set([...town.matchAll(/cmd: '([a-z.]+)'/g)].map((m) => m[1]))].sort(), ['engine.hello', 'life.place', 'life.walk']);
  assert.ok(!/fetch\(|localStorage|sessionStorage|speak/.test(town + read('src/game/town-art.js')), 'the town is kept, sent or said aloud');
});
console.log(`\n${passed} checks passed.`);
