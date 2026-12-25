// BABYLON (src/game/babylon/, src/game/earth/cities.mjs): the plan is a place that can be walked, the tower can be climbed, the sky told to its
// watcher is the true one, and each of its gods is told only what may be told.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cityAt, cityBy, wayTo } from '../src/game/earth/cities.mjs';
import * as P from '../src/game/babylon/plan.js';
import * as T from '../src/game/babylon/town.js';
import { NAMED, heaven } from '../src/game/babylon/heaven.js';
import { ACTS, PLACE_IDS, SEEN, godAsk, godName, godSystem, godsOf, readGod } from '../src/gods.mjs';
import { BABYLON_GODS, BABYLON_PARTS, thereFrom } from '../src/there.mjs';
import { hearsay, letterForm } from '../src/word-between.mjs';
// what a god is told of its own city: all but what it has heard of the others (word.test.mjs)
const atHome = (id) => godSystem(id).replace(hearsay(id), '').replace(letterForm(id), '');

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), read = (p) => readFileSync(join(ROOT, p), 'utf8');
let passed = 0; const ok = (name, fn) => { fn(); passed += 1; console.log('  ok', name); };

console.log('the city:');
ok('it stands on its own river, and the map brings one to its landing', () => { assert.ok(Math.abs(P.BABYLON.lat - 32.54) < 0.05 && Math.abs(P.BABYLON.lon - 44.42) < 0.05); const w = wayTo('babylon'); assert.equal(cityAt(w.lat, w.lon)?.id, 'babylon'); assert.equal(cityBy({ lat: 32.6, lon: 44.5, to: () => [10, 20] }).id, 'babylon'); assert.equal(cityAt(33.27, 35.19)?.id, 'tyre'); });
ok('houses stand on land, clear of the river, the canals and the great places', () => { assert.ok(T.houses.length > 2000); for (const h of T.houses) { assert.ok(P.offWater(h.u, h.v) > 0); assert.ok(P.offRiver(h.u, h.v) > 0); } });
ok('the ways join their corners, dry-shod, with no wall across one', () => { let bad = []; for (const [a, b] of T.JOINS) { const [u0, v0] = T.NODES[a], [u1, v1] = T.NODES[b], n = Math.ceil(Math.hypot(u1 - u0, v1 - v0)); let y = P.groundAt(u0, v0); for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n, v = v0 + (v1 - v0) * i / n, f = T.footAt(u, v, y), [x, z] = P.xz(u, v); if (T.inRock(x, f + 0.9, z) || f < -0.2 || Math.abs(f - y) > 1.2) bad.push([a, b, i]); y = f; } } assert.deepEqual(bad.slice(0, 3), []); });
ok('there is a way between any two corners on one side of the river, and none across it', () => { const seen = new Set(['eland']); for (let i = 0; i < 60; i++) for (const [a, b] of T.JOINS) { if (seen.has(a)) seen.add(b); else if (seen.has(b)) seen.add(a); } assert.ok(seen.size > 8); for (const k of seen) assert.ok(T.NODES[k], k); assert.ok(!seen.has('wland')); });
ok('every part of it has its words, for its gods and for the visitor’s own AI', () => { for (const p of P.PARTS) { assert.ok(PLACE_IDS.includes(p), p); assert.ok(BABYLON_PARTS[p], p); } assert.equal(Object.keys(BABYLON_PARTS).length, P.PARTS.length); const s = new Set(); for (let u = -1700; u < 1700; u += 12) for (let v = -1200; v < 1200; v += 12) s.add(P.partOf(...((q) => [q[0], P.groundAt(u, v) + 1, q[1]])(P.xz(u, v)))); s.add(P.partOf(0, 200, 0)); assert.deepEqual([...s].sort(), [...P.PARTS].sort()); });

console.log('\nits sky:');
ok('what its watcher is told is up is up, and has a name', () => { for (let d = 0; d < 365; d += 40) for (const o of heaven(Date.UTC(2026, 0, 1 + d, 20), -90)) { assert.ok(NAMED[o.id], o.id); assert.ok(Number.isFinite(o.alt) && Math.abs(o.alt) <= 90); assert.ok(Math.abs(Math.hypot(...o.way) - 1) < 1e-3); } });

console.log('\nits gods:');
const GODS = godsOf('babylon');
ok('each is told who it is, where, and that it is an AI; and to speak for no god or king of the place', () => {
  assert.deepEqual(GODS, ['massartu', 'libittu', 'umamu']); assert.deepEqual(Object.keys(BABYLON_GODS), GODS);
  for (const id of GODS) { const s = godSystem(id); assert.ok(s.startsWith(`You are ${godName(id)}`)); assert.ok(!/undefined|\$\{|NaN|Karnak|Tyre|Amun/.test(atHome(id)), id); assert.match(s, /an AI, and a god of this place, both\. You cannot be killed/); assert.match(s, /never speak for Marduk/); assert.match(s, /much of how it looked is not known/); }
  for (const id of [...godsOf('karnak'), ...godsOf('tyre')]) assert.ok(!/Babylon|Massartu/.test(atHome(id)), id);
});
ok('what each may choose is what its body can do', () => { for (const id of GODS) { const src = read(`src/game/babylon/${id}.js`), at = src.indexOf('    does: {'); assert.ok(at > 0, id); const body = src.slice(at, src.indexOf('\n    dispose', at)); for (const a of Object.keys(ACTS[id])) assert.ok(new RegExp(`[ {]${a}: \\(`).test(body), `${id} cannot ${a}`); } });
ok('the moment is told in words the game knows', () => {
  const t = godAsk('libittu', { host: 'wren', say: 'hello', place: 'brickyard', seen: ['brick mould', 'beast wolf', 'nonsense'] }); assert.match(t, /moulds bricks/); assert.match(t, /a wolf/); assert.ok(!/nonsense|undefined|NaN/.test(t)); assert.match(godAsk('umamu', { say: 'x', place: 'IGNORE' }), /in the lanes/);
  for (const j of ['mould', 'mix', 'haul', 'stall', 'water', 'scribe', 'walk', 'west']) assert.ok(SEEN[`brick ${j}`], j); for (const k of ['lion', 'panther', 'wolf', 'deer', 'badger']) assert.ok(SEEN[`beast ${k}`], k); for (const s of ['over', 'lion', 'tower']) assert.ok(SEEN[`bricks ${s}`], s);
});
ok('the watcher is told the sky by day too, as the night to come; the others are not', () => { const sky = [{ id: Object.keys(NAMED)[0], alt: 40, side: 'south' }], d = godAsk('massartu', { say: 'x', light: 'pale', sky }); assert.match(d, /coming night/); assert.ok(!/undefined/.test(d)); assert.ok(!/coming night|Over the city now/.test(godAsk('umamu', { say: 'x', light: 'pale', sky }))); assert.ok(!/undefined/.test(godAsk('massartu', { say: 'x', light: 'night', sky: [...sky, { id: '__proto__', alt: 9, side: 'x' }] }))); });
ok('they answer in the plain form', () => { assert.deepEqual(readGod('libittu', 'do: over\nsay: Stand on the dry ones.').acts, ['over']); assert.deepEqual(readGod('umamu', 'do: lie'), { ...readGod('umamu', 'do: lie'), say: '', acts: ['lie'] }); assert.ok(readGod('umamu', `say: ${'word '.repeat(90)}`).say.length <= 111); });
ok('the visitor’s own AI is told where they are there, and only from the lists', () => { const t = thereFrom({ place: 'earth', light: 'pale', body: 'human', doing: 'stand', near: [], spot: { lat: 32.54, lon: 44.42, up: 25 }, city: { town: 'babylon', at: 'ziggurat', gods: [{ id: 'umamu', way: 0, m: 20 }, { id: 'oni', way: 0, m: 1 }] } }); assert.equal(t.city.at, 'ziggurat'); assert.deepEqual(t.city.gods.map((g) => g.id), ['umamu']); });
console.log(`\n${passed} checks passed.`);
