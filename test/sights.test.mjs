// THE GREAT SIGHTS (2026-12-25; src/game/sights/): where each one is and how it moves, how a black hole bends light, the nebula's
// shape, the way there and through it, what its AI is told. What is drawn is looked at in a browser.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { bend, bentTo, edgeOf, image } from '../src/game/sights/lens.mjs';
import { createSight, isSight, PC, PLACES_IN, readSight, SIGHTS, sight } from '../src/game/sights/sights.mjs';
import { face, far, gas, makeCloud, row } from '../src/game/sights/cloud.mjs';
import { grains } from '../src/game/sights/cloud-worker.js';
import { createCross, crossAt, stepCross } from '../src/game/stars/cross.mjs';
import { known } from '../src/game/stars/star.mjs';
import { cleanFlight, createFlight, keepFlight, looking, standOff, stepFlight } from '../src/game/space/flight.mjs';
import { AU } from '../src/game/space/sol.mjs';
import { when } from '../src/game/solar/clock.js';
import { thereFrom, THERE_HINT } from '../src/there.mjs';

let passed = 0; const ok = async (name, f) => { await f(); passed += 1; console.log('  ✓ ' + name); }, near = (a, b, k) => assert.ok(Math.abs(a - b) <= k * Math.abs(b), `${a} is not near ${b}`);
const len = (a) => Math.hypot(...a), sub = (a, b) => a.map((x, i) => x - b[i]), ms = when(), DAY = 86400000;

await ok('each is where the real one is, and none is a star somebody could light', () => {
  assert.deepEqual(Object.keys(SIGHTS), ['gaia-bh1', 'sagittarius-a', 'b1919', 'j1539', 'orion-nebula']);
  for (const id of Object.keys(SIGHTS)) { assert.equal(known(id), false, id); near(len(sight(id).mid), SIGHTS[id].far, 1e-9); const s = createSight(id); s.update(ms); assert.ok(s.list.every((b) => b.at.every(Number.isFinite) && b.r > 0 && b.gm > 0)); }
  // the middle of the Galaxy lies in Sagittarius: under the ecliptic by five and a half degrees
  near(Math.asin(sight('sagittarius-a').mid[1] / SIGHTS['sagittarius-a'].far) * 180 / Math.PI, -5.6, 0.03);
  for (const x of ['', 'sol', 'hr1', '__proto__', 'constructor', 'gaia-bh1:x', 'orion-nebula:constructor', null, {}, 7]) { assert.equal(readSight(x), null, String(x)); assert.equal(sight(x), null); } assert.equal(isSight('toString'), false);
});
await ok('they go round as they were measured to', () => {
  const b = createSight('gaia-bh1'), d = []; for (let i = 0; i < 400; i++) { b.update(ms + i / 400 * 185.59 * DAY); d.push(len(b.by.b.at)); } near(Math.min(...d), 1.4 * (1 - 0.451) * AU, 0.002); near(Math.max(...d), 1.4 * 1.451 * AU, 0.002); b.update(ms); const a = [...b.by.b.at]; b.update(ms + 185.59 * DAY); assert.ok(len(sub(a, b.by.b.at)) < 2000);
  near(b.hole.rs, 28.4, 0.01);
  const j = createSight('j1539'); j.update(ms); const p = [...j.by.b.at]; near(len(p), 78045, 0.01); j.update(ms + 414791.5 / 2); assert.ok(len(sub(p.map((x) => -x), j.by.b.at)) < 60); j.update(ms + 414791.5); assert.ok(len(sub(p, j.by.b.at)) < 60);
  const s = createSight('sagittarius-a'), S2 = []; for (let i = 0; i < 4000; i++) { s.update(ms + i / 4000 * 16 * 365.25 * DAY); S2.push(len(s.by.s2.at) / AU); } near(Math.min(...S2), 120, 0.05); near(s.hole.rs, 12.7e6, 0.01);
  const q = createSight('b1919'); q.update(ms); const f = [...q.turn(q.star)]; q.update(ms + 1337.3021601895 / 2); assert.ok(q.turn(q.star).slice(0, 3).reduce((t, x, i) => t + x * f[i], 0) < -0.99);
});
await ok('light is bent as Einstein has it', () => {
  // far out, twice its radius over how near the light passes; the dark; the ring
  near(Math.asin(1e-2) - bentTo(1e5, Math.asin(1e-2)), 0.002, 0.004); near(edgeOf(1e4), 1.5 * Math.sqrt(3) / 1e4, 1e-3); near(edgeOf(3), Math.PI / 4, 1e-6); near(edgeOf(1.5000001), Math.PI / 2, 1e-3); assert.equal(bentTo(10, edgeOf(10) * 0.99), -Infinity);
  const L = bend(1e4); near(image(L, 1e-6).a, Math.sqrt(2 / 1e4), 0.01);
  // seen from near by: what is on one side stays there, a little farther out; its other image is within the ring and fainter
  const N = bend(36), ring = image(N, 1e-6).a; for (const b of [0.05, 0.3, 1, 2]) { const x = image(N, b), y = image(N, b, true); assert.ok(x.a > b && x.a > ring && y.a < ring && y.a > N.edge && y.more < x.more, String(b)); near(bentTo(36, x.a), b, 0.02); near(bentTo(36, y.a), -b, 0.05); }
  assert.ok(image(N, 0.01).more > 5, 'gathered, when it stands behind'); for (const r of [1.2, 1.5, 2, 3, 500]) { const T = bend(r); assert.ok(T.bend.every(Number.isFinite) && T.image.every(Number.isFinite), String(r)); }
});
await ok('the nebula: a hollow before a dark wall, the star in it, bright where its light first falls', () => {
  for (const x of [-3, -0.2, 0, 0.01, 1]) near(far(row(x)) + 10, x + 10, 1e-6); assert.ok(face(0, 0) < -0.05 && face(0, 0) > -0.4); assert.ok(gas(0, 0, -1) > 0.3 && gas(0, 0, 0.05) < 0.1);
  const n = 32, c = makeCloud(n), at = (x, y, z) => { const i = [x, y, z].map((v) => Math.min(n - 1, Math.floor(row(v) * n))); return c.subarray(4 * (i[0] + n * (i[1] + n * i[2]))); }; assert.equal(c.length, 4 * n ** 3); assert.deepEqual([...makeCloud(8)], [...makeCloud(8)], 'the same for everyone');
  let skin = 0; for (let z = 0.1; z > -1; z -= 0.02) skin = Math.max(skin, at(0, 0, z)[0]); assert.ok(skin > 4 * at(0, 0, -1.6)[0], 'dark within'); assert.ok(at(0, 0, 0.02)[1] > 200 && at(0, 0, -2)[1] < 20);
  const g = grains(16); assert.equal(g.length, 4 * 16 ** 3); assert.ok(Math.max(...g) > 170 && Math.min(...g) < 90);
  for (const k of Object.keys(PLACES_IN['orion-nebula'])) { const [x, y, z] = PLACES_IN['orion-nebula'][k].at; assert.ok(z > face(x, y) && gas(x, y, z) < 0.12, k); }
});
await ok('the way there: slow through the last of it; and from place to place inside', () => {
  const fly = (c, made = 1) => { let t = 0, last = 0; const v = []; while (stepCross(c, 1 / 60, made, true) !== 'there' && t < 90) { t += 1 / 60; assert.ok(c.gone >= last - 1e-9); v.push(c.gone - last); last = c.gone; } return { t, v }; };
  const s = sight('orion-nebula'), c = createCross([0, 0, 0], s.p, { quick: true, slow: 9 }), a = fly(c); assert.ok(a.t > 18 && a.t < 30, `${a.t}`); crossAt(c).forEach((x, i) => near(x, s.p[i], 1e-6)); assert.equal(c.last, 9);
  const g = createCross(s.p, sight('orion-nebula:heart').p, { quick: true, glide: true }), b = fly(g); assert.ok(b.t > 14 && b.t < 26, `${b.t}`); assert.ok(Math.max(...b.v) < 0.02 * g.L);
  const o = createCross([0, 0, 0], [1, 0, 0], { quick: true }); assert.equal(o.last, o.edge); assert.equal(o.Rin, o.R); assert.equal(o.calm, 1);
});
await ok('by a black hole a ship holds still, and comes no nearer than light can leave again; and it is found where it was', () => {
  for (const id of Object.keys(SIGHTS)) for (const spot of ['', ...Object.keys(PLACES_IN[id] || {}).map((k) => `:${k}`)]) {
    const sys = createSight(id); sys.update(ms); const w = sys.come(sight(id + spot)), F = createFlight({ near: w.id, rel: w.rel, eye: looking(w.look, sys.up || [0, 1, 0]) }), kept = [...F.rel]; near(len(w.look), 1, 1e-9);
    for (let i = 0; i < 240; i++) stepFlight(F, sys, {}, 1 / 60); assert.equal(F.near, w.id); assert.equal(F.orbit, null); assert.ok(len(sub(F.rel, kept)) < 1e-6 * len(kept), id + spot);
    const again = cleanFlight(JSON.parse(JSON.stringify(keepFlight(F))), sys); assert.ok(again && len(sub(again.rel, F.rel)) < 1, id + spot); for (const b of sys.list) assert.ok(standOff(b) > b.r);
  }
  const sys = createSight('gaia-bh1'); sys.update(ms); const w = sys.come(), F = createFlight({ near: w.id, rel: w.rel, eye: looking(w.look) }); F.thr = 9; for (let i = 0; i < 2400; i++) { F.eye = looking(F.rel.map((x) => -x)); stepFlight(F, sys, {}, 1 / 60); } assert.ok(len(F.rel) >= 3 * sys.hole.rs * 0.999); near(len(sight('orion-nebula').off) * PC, 1.7e14, 0.05);
});
await ok('its AI is told what is real and what is drawn in, and only from the list', () => {
  const say = (star) => THERE_HINT('Ada', thereFrom({ place: 'space', space: { by: 'sun', km: 900, star } })); for (const id of Object.keys(SIGHTS)) { const w = say({ name: SIGHTS[id].name, by: 'x', sight: id }); assert.match(w, /great sights/); assert.match(w, /made up|coloured in|All of this is measured/); assert.doesNotMatch(w, /Its worlds were made/); }
  for (const x of ['__proto__', 'nothing', {}, 7]) assert.equal(thereFrom({ place: 'space', space: { star: { name: 'A', by: 'b', sight: x } } }).space.star.sight, undefined);
  const w = say({ name: 'the Sun', by: 'the Earth', to: 'the Orion Nebula', made: 40, great: true }); assert.match(w, /on the way to the Orion Nebula/); assert.doesNotMatch(w, /nobody has been there/);
});
await ok('every file of it can be read by a browser', async () => {
  const d = new URL('../src/game/sights/', import.meta.url), one = (f) => new Promise((done) => { const c = spawn(process.execPath, ['--input-type=module', '--check'], { stdio: ['pipe', 'ignore', 'pipe'] }); let e = ''; c.stderr.on('data', (x) => { e += x; }); c.on('close', (k) => done(k ? `${f}: ${e.slice(0, 300)}` : '')); c.stdin.end(readFileSync(new URL(f, d))); });
  assert.deepEqual((await Promise.all(readdirSync(d).filter((f) => /\.m?js$/.test(f)).map(one))).filter(Boolean), []);
});
console.log(`sights: ${passed} checks passed`);
