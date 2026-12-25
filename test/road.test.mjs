// THE SEA ROAD (src/game/road/): there is water under the ship all the way, what stands along it stands in its order and out of the
// water, the days only go forward, and each god is told in words of their own where somebody has come from.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as P from '../src/game/road/plan.js';
import { cameTo, keepRoad, readRoad } from '../src/game/road/came.js';
import { PLACES, cleanPlace } from '../src/game/state.js';
import { ACTS, PLACE_IDS, SEEN, godAsk, godsOf, readGod } from '../src/gods.mjs';
import { ROAD_PARTS, THERE_HINT, thereFrom } from '../src/there.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), read = (p) => readFileSync(join(ROOT, p), 'utf8');
let passed = 0; const ok = (name, fn) => { fn(); passed += 1; console.log('  ok', name); };

console.log('the way:');
ok('there is water enough under her from one end to the other, for her whole width', () => {
  for (let s = 0; s <= P.LENGTH; s += 8) { const w = P.wayAt(s); for (const o of [-8, 0, 8]) assert.ok(P.groundAt(w.x + Math.cos(w.yaw) * o, w.z - Math.sin(w.yaw) * o).h < -1.5, `at ${s | 0}`); }
});
ok('it takes between five and eight minutes, and she never leaps or turns about', () => {
  let t = 0; for (let s = 0; s < P.LENGTH; t += 1) s += P.paceAt(P.wayAt(s).u); assert.ok(t > 300 && t < 480, String(t));
  for (let s = 0; s < P.LENGTH - 10; s += 10) { const a = P.wayAt(s), b = P.wayAt(s + 10), d = b.yaw - a.yaw; assert.ok(Math.abs(d - 2 * Math.PI * Math.round(d / (2 * Math.PI))) < 0.25); assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 10.5); }
});
ok('the stretches follow each other, on days that only go forward', () => {
  for (let i = 1; i < P.STRETCHES.length; i++) { assert.ok(P.STRETCHES[i].u > P.STRETCHES[i - 1].u); assert.ok(P.STRETCHES[i].day > P.STRETCHES[i - 1].day); }
  let nights = 0, was = P.hourAt(0); for (let u = 0; u <= 19; u += 0.01) { const h = P.hourAt(u); assert.ok(h >= 0 && h < 24); if (h < was - 12) nights++; was = h; } assert.equal(nights, 4);
});
ok('what stands there stands on land, the pyramids on the west bank and at their size, the sun rising in the east', () => {
  for (const h of P.HOUSES) assert.ok(P.groundAt(h.x, h.z).h > 1); for (const p of P.PYRAMIDS) { assert.ok(P.byWay(p.x, p.z).off < 0); assert.ok(P.groundAt(p.x, p.z).h > 20); } assert.deepEqual(P.PYRAMIDS.map((p) => p.h), [146.6, 143.5, 65]);
  assert.ok(P.sunAt(8)[0] > 0 && P.sunAt(16)[0] < 0 && P.sunAt(12)[1] > 0 && P.sunAt(0)[1] < 0);
});
ok('nobody walks through a wall or a pyramid', () => {
  const b = P.HOUSES[0], p = [b.x, P.groundAt(b.x, b.z).h, b.z]; P.push(p); assert.ok(!P.inRock(p[0], p[1] + 1, p[2])); const y = P.PYRAMIDS[0], q = [y.x + 40, y.y, y.z + 10]; P.push(q); assert.ok(Math.max(Math.abs(q[0] - y.x), Math.abs(q[2] - y.z)) > y.side / 2 - 1);
});

console.log('what is kept, and told:');
ok('how far, and from where; nonsense is nothing', () => {
  const m = new Map(), st = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; assert.deepEqual(readRoad(st), { to: 'karnak', s: 0, from: null }); assert.deepEqual(cameTo(st, 'karnak'), []);
  keepRoad(st, { from: 'tyre' }); assert.deepEqual(cameTo(st, 'karnak'), ['from tyre']); assert.deepEqual(cameTo(st, 'tyre'), []); m.set('y3k.road', '{"to":"rome","s":-4,"from":7}'); assert.deepEqual(readRoad(st), { to: 'karnak', s: 0, from: null }); m.set('y3k.road', '{'); assert.equal(readRoad(st).s, 0);
});
ok('every god of the other city has a sentence for it, each their own, and it reaches them', () => {
  for (const [k, home] of [['from tyre', 'karnak'], ['from karnak', 'tyre']]) { const l = godsOf(home).map((id) => SEEN[k][id]); assert.ok(l.every((x) => typeof x === 'string')); assert.equal(new Set(l).size, l.length); assert.ok(godAsk(godsOf(home)[0], { say: 'hello', seen: [k] }).includes(l[0])); }
});
ok('Oni knows every stretch, and may be asked for Egypt', () => {
  for (const id of P.STRETCH_IDS) { assert.ok(SEEN[`by ${id}`]?.oni, id); assert.ok(ROAD_PARTS[id], id); } assert.ok(ACTS.oni.egypt); assert.deepEqual(readGod('oni', 'do: egypt\nsay: Sit by the mast.').acts, ['egypt']); for (const p of ['aboard', 'bank']) assert.ok(PLACE_IDS.includes(p));
});
ok('their own AI is told where they two are, from the lists alone', () => {
  assert.equal(cleanPlace('road'), 'road'); assert.ok(PLACES.includes('road')); const t = thereFrom({ place: 'road', beside: true, city: { town: 'x', at: 'pyramids', to: 'tyre', gods: [{ id: 'oni', way: 0, m: 3 }, { id: 'geru', way: 0, m: 3 }] } }); assert.equal(t.city.gods.length, 1); assert.match(THERE_HINT('Wren', t), /on the way to Tyre, passing the three great pyramids/); assert.equal(thereFrom({ place: 'road', city: { at: '<<x>>' } }).city.at, 'lebanon');
});
ok('its day count is called a guess, and nothing of it is fetched before somebody sails', () => {
  assert.match(read('src/game/road/ROAD.md'), /our guess/); const v = read('src/game/view.js'); assert.ok(!/from '\.\/road\/(?!came)/.test(v)); assert.match(v, /import\('\.\/road\/door\.js'\)/);
});
console.log(`\n${passed} checks passed`);
