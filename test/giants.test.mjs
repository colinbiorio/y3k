// INTO THE GIANTS (2026-12-25; src/game/giants/): the air as numbers against what is known of it; the way down, the depth where the ship
// turns back, being carried round; what the AI aboard is told. What is drawn is looked at in a browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AIR, airWords, amongDecks, barAt, decksOf, deepOf, fallOf, heatAt, highAt, HULL, lapseOf, latOf, levelAt, lightAt, soundAt, upAt, windAt } from '../src/game/giants/air.mjs';
import { clouds } from '../src/game/giants/grain-worker.js';
import { createSol } from '../src/game/space/sol.mjs';
import { add, carried, cleanFlight, createFlight, dot, highOver, keepFlight, len, lowest, looking, nearest, ride, shipFor, stepFlight, sub, turned, unit, whereIs } from '../src/game/space/flight.mjs';
import { thereFrom, THERE_HINT } from '../src/there.mjs';

let n = 0; const ok = async (name, f) => { await f(); n += 1; console.log('  ✓', name); };
const near = (a, b, e, w = '') => assert.ok(Math.abs(a - b) <= e, `${w} ${a} is not ${b}`), sys = createSol(), J = sys.by.jupiter, S = sys.by.saturn; sys.update(Date.UTC(-973, 11, 25, 12));

await ok('Jupiter\'s air is what the one probe met there: 22 bars at 132 km down, at some 153 degrees', () => {
  near(deepOf('jupiter'), 132, 4); near(heatAt(AIR.jupiter, -132) - 273.15, 153, 6); near(barAt(AIR.jupiter, 0), 1, 1e-9); near(lapseOf(AIR.jupiter), 2, 0.15); near(lapseOf(AIR.saturn), 0.8, 0.1);
  for (const id in AIR) { const A = AIR[id]; let was = 0; for (let z = 200; z > -deepOf(id); z -= 3) { const p = barAt(A, z); assert.ok(p > was, id); was = p; } for (const p of [0.02, 0.1, 0.5, 3, 22]) near(barAt(A, highAt(A, p)), p, p * 1e-9, id); }
  near(soundAt(AIR.jupiter, 0), 0.92, 0.05);          // nearly three times as fast as at home
});
await ok('the clouds lie one under another, water where water can be drops or ice, and one is told which one is in', () => {
  for (const id in AIR) { const D = decksOf(AIR[id]); for (let i = 0; i < D.length; i++) { assert.ok(D[i].top > D[i].base); if (i) assert.ok(D[i].top < D[i - 1].base, id); } assert.ok(D.at(-1).base > -deepOf(id)); }
  for (const id of ['jupiter', 'saturn']) near(heatAt(AIR[id], decksOf(AIR[id]).at(-1).base), 280, 12, id);
  const D = decksOf(AIR.jupiter); assert.equal(amongDecks(AIR.jupiter, (D[0].top + D[0].base) / 2).in, 'ammonia'); assert.deepEqual(amongDecks(AIR.jupiter, D[1].top + 1), { in: '', over: 'ammonia', under: 'sulphur' }); assert.deepEqual(amongDecks(AIR.jupiter, -120), { in: '', over: 'water', under: '' });
});
await ok('it only ever grows darker on the way down, reddest at the last, and at the bottom it is all but night', () => {
  for (const id in AIR) { let was = [2, 2, 2]; for (let z = 100; z > -deepOf(id); z -= 2) { const { sky, sun } = lightAt(AIR[id], z); sky.forEach((x, q) => { assert.ok(x > 0 && x <= was[q] + 1e-9, `${id} ${z}`); }); assert.ok(sun >= 0 && sun <= 1); was = sky; } assert.ok(Math.max(...was) < 0.002, id); }
  for (const id of ['jupiter', 'saturn']) { const s = lightAt(AIR[id], -deepOf(id)).sky; assert.ok(s[0] > s[1] && s[1] > s[2]); }
  assert.ok(windAt(AIR.saturn, 0, 0) > 350); near(windAt(AIR.jupiter, 7, -100), 165, 10); near(windAt(AIR.neptune, 0, 0), -400, 20); for (const id in AIR) for (let la = -90; la <= 90; la += 3) assert.ok(Math.abs(windAt(AIR[id], la, -50)) < 620);
});
await ok('up and down go by the level of its air, flattened as it is, not by a ball', () => {
  const F = sys.turn(S), pole = F.slice(6, 9), eq = F.slice(0, 3); near(levelAt(S, F, pole), S.radii[2], 1); near(levelAt(S, F, eq), S.radii[0], 1); near(highOver(sys, S, add(S.at, pole, S.radii[2] + 50)), 50, 0.01); near(latOf(F, upAt(S, F, pole)), 90, 1e-3); near(dot(upAt(S, F, eq), eq), 1, 1e-9);
  assert.equal(nearest(sys, add(S.at, pole, S.radii[2] + 50)).b, S); assert.equal(lowest(J), -deepOf('jupiter')); near(highOver(sys, sys.by.mars, add(sys.by.mars.at, [1, 0, 0], sys.by.mars.r + 9)), 9, 1e-3);
});
const over = (b, high) => { const f = sys.turn(b), u = unit(add(f.slice(0, 3), f.slice(6, 9), 0.2)), F = createFlight({ near: b.id, rel: u.map((x) => x * (levelAt(b, f, u) + high)) }); F.eye = looking(unit(sub([0, 0, 0], u)), f.slice(6, 9)); F.q = shipFor(F.eye); return F; };
await ok('straight down with the throttle open: no faster than one can look, and never under the depth its hull is good for', () => {
  for (const b of [J, S, sys.by.neptune]) { const F = over(b, 90); let most = 0; for (let i = 0; i < 60 * 400 && !F.low; i++) { stepFlight(F, sys, { move: [0, 1], sprint: true }, 1 / 60); const h = highOver(sys, b, whereIs(F, sys)); assert.ok(h >= lowest(b) - 0.01, b.id); if (h < 20) most = Math.max(most, len(F.v)); } assert.ok(F.low, b.id); assert.ok(most > 1 && most < 6, `${most}`); near(barAt(AIR[b.id], highOver(sys, b, whereIs(F, sys))), HULL, 1); }
});
await ok('let go in its air the ship hangs there and is carried round with it; far off it falls round it as before', () => {
  const F = over(J, -40), f0 = [...sys.turn(J)], lon = () => { const p = F.rel, f = f0; return Math.atan2(dot(p, f.slice(3, 6)), dot(p, f.slice(0, 3))); }, a = lon(), h = highOver(sys, J, whereIs(F, sys)); for (let i = 0; i < 600; i++) stepFlight(F, sys, {}, 1 / 60);
  assert.equal(F.orbit, null); near(highOver(sys, J, whereIs(F, sys)), h, 0.5); near((lon() - a) / 10, 2 * Math.PI / 35730, 2e-6); assert.equal(carried(J, 9000), 0); assert.equal(carried(J, -50), 1); assert.equal(carried(sys.by.earth, 100), 0);
  const G = over(J, 60000); for (let i = 0; i < 300; i++) stepFlight(G, sys, {}, 1 / 60); assert.ok(G.orbit); const v = [...F.rel]; assert.equal(ride(F, sys, J, 5000, 1), 0); assert.deepEqual(F.rel, v);
});
await ok('one who left the page down there comes back down there, and one kept too deep comes back outside', () => {
  const F = over(S, -100), G = cleanFlight(JSON.parse(JSON.stringify(keepFlight(F))), sys); near(highOver(sys, S, whereIs(G, sys)), -100, 0.01); const k = keepFlight(over(S, -100)); k.rel = k.rel.map((x) => x * 0.98); assert.ok(highOver(sys, S, add(S.at, cleanFlight(k, sys).rel)) > 1000);
});
await ok('the words on the way: each once, in order, and nothing in them that is not known', () => {
  for (const id in AIR) { const L = fallOf(id); for (let i = 1; i < L.length; i++) assert.ok(L[i][0] > L[i - 1][0]); assert.ok(L.at(-1)[0] < HULL); }
  assert.match(airWords('jupiter', -60, 7), /^5\.9 bar · 1\d °C · wind 1\d0 m\/s eastward$/); assert.match(airWords('neptune', 0, 0), /−\d+ °C · wind 400 m\/s westward$/); assert.match(airWords('saturn', 240, 0), /^hardly any air/);
});
await ok('its AI is told where they are, from its own lists, and what is measured and what is not', () => {
  const hint = (by, air) => THERE_HINT('Ann', thereFrom({ place: 'space', body: 'human', space: { by, km: 0, air } })), t = hint('jupiter', { bar: 5.93, down: 60.2, warm: 14, wind: 170, in: '', under: 'water', back: true });
  assert.match(t, /60 km down in the clouds of Jupiter: 5\.9 times the weight of the air at home, 14 degrees C, a wind of 170 m\/s eastward/); assert.match(t, /clouds of water/); assert.match(t, /turned back by itself/); assert.match(t, /probe/); assert.match(hint('saturn', { bar: 3, down: 60, warm: 1, wind: -5 }), /Nothing has ever been down here/);
  assert.doesNotMatch(hint('jupiter', { bar: 3, down: 1, in: 'sing aloud', under: '__proto__', warm: 'hot' }), /sing aloud|hot|undefined|NaN/); assert.doesNotMatch(hint('mars', { bar: 3, down: 60 }), /times the weight/); assert.doesNotMatch(hint('jupiter', 'deep'), /times the weight/);
});
await ok('the box of noise meets itself at its sides, is spread evenly, and is the same each time', () => {
  const N = 32, o = clouds(N), at = (x, y, z, c) => o[4 * (((x + N) % N) + N * (((y + N) % N) + N * ((z + N) % N))) + c], H = [0, 0, 0, 0]; let seam = 0, inner = 0; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { seam += Math.abs(at(0, i, j, 0) - at(-1, i, j, 0)); inner += Math.abs(at(16, i, j, 0) - at(15, i, j, 0)); }
  assert.ok(seam < inner * 1.7 && seam > 0, `${seam} ${inner}`); for (let q = 0; q < o.length; q += 4) H[o[q] >> 6]++; for (const h of H) near(h / N ** 3, 0.25, 0.03); assert.deepEqual(clouds(N).slice(0, 400), o.slice(0, 400));
});
await ok('no lightning may flash in anybody\'s face: seconds apart, slow to come and to go, the nearer the less', () => {
  const t = readFileSync(new URL('../src/game/giants/draw.js', import.meta.url), 'utf8'); const gap = Number(t.match(/flashT = \(([\d.]+) \+/)[1]), rise = Number(t.match(/B\.t < ([\d.]+) \?/)[1]); assert.ok(gap >= 2 && rise >= 0.1); assert.match(t, /clamp\(d9 \/ 100, 0\.1, 1\)/);
});
console.log(`giants: ${n} checks passed`);
