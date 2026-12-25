// First light on other worlds (src/game/worlds/): the Moon and Mars, from their surveys and a recipe. No page and no three.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { WORLDS, bowlAt, craterAt, createRecipe, landable, openSurvey, surveyed } from '../src/game/worlds/recipe.mjs';
import { KNOWN, moonRecipe, nameAt, shapeOf } from '../src/game/worlds/moons.mjs';
import { BODIES } from '../src/game/solar/bodies.js';
import { LIFT, anchorIn, cellOf, createWorldGround, surveyOf } from '../src/game/worlds/ground.js';
import { createRings } from '../src/game/earth/rings.js';
import { createEarthLight } from '../src/game/earth/light.mjs';
import { cleanSpot, degrees, ownAt } from '../src/game/earth/door.js';
import { cleanSite, siteOf } from '../src/game/space/site.mjs';
import { createBody, stepBody } from '../src/game/body.js';
import { createWorld } from '../src/game/world.js';
import { THERE_HINT, WORLD_GROUND, thereFrom } from '../src/there.mjs';

let n = 0; const ok = async (name, f) => { await f(); n++; console.log('  ✓ ' + name); };
const read = (id) => { const b = readFileSync(new URL(`../src/game/worlds/heights/${id}.y3w`, import.meta.url)); return openSurvey(b.subarray(0, 12), inflateRawSync(b.subarray(12))); };
const S = { moon: read('moon'), mars: read('mars') }, near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m}: ${a}, not ${b}`);

await ok('the surveys are the worlds\': known places stand at their known heights', () => {
  const M = createRecipe('moon', S.moon), R = createRecipe('mars', S.mars), at = (C, la, lo) => C.survey(la, lo)[0];
  near(at(M, 0.674, 23.473), -1929, 60, 'Tranquility Base'); near(at(R, -4.59, 137.44), -4500, 250, 'Gale'); assert.ok(at(R, 18.65, -133.8) > 17000, 'Olympus Mons'); assert.ok(at(R, -42.4, 70.5) < -5500, 'Hellas');
  for (const C of [M, R]) for (const la of [-60, 0, 45]) near(at(C, la, 180), at(C, la, -180), 1e-6, 'no seam where the map ends'); near(at(M, 90, 0), at(M, 90, 180), 1, 'one north pole');
});
await ok('a crater: a bowl, a rim, and nothing past two of its radii', () => {
  assert.ok(craterAt(0, 100, 1, 1) < -15); assert.ok(craterAt(1, 100, 1, 1) > 3); assert.equal(craterAt(2, 100, 1, 1), 0); assert.ok(Math.abs(craterAt(1.999, 100, 0.5, 1)) < 0.02); assert.ok(craterAt(0, 100, 0, 1) > craterAt(0, 100, 1, 1), 'worn ones are shallower');
  for (const f of [0, 0.3, 1]) for (let r = 0; r < 2; r += 0.002) assert.ok(Math.abs(craterAt(r + 0.002, 100, f, 1) - craterAt(r, 100, f, 1)) < 0.5, 'no step in it');
});
await ok('the same ground for everyone: whoever comes, by whichever country, and nothing stored', () => {
  for (const id of ['moon', 'mars']) {
    const a = createWorldGround({ world: id, ...anchorIn(id, 10, 20), survey: S[id] }), c = cellOf(id), b = createWorldGround({ world: id, ...anchorIn(id, 10, 20 + c), survey: S[id] }), C = createRecipe(id, S[id]);
    for (const [la, lo] of [[10.31, 20.4], [9.8, 20.77], [10.02, 20.5]]) { const h = C.height(la, lo, 4); for (const g of [a, b]) { const [x, z] = g.frame.to(la, lo); near(g.corner(x, z, 4)[0] - LIFT + g.datum, h, 0.01, `${id} ${la}`); } }
    const list = (g) => { const [x, z] = g.frame.to(10.02, 20.5); return g.stones(1, x, z, 150).map((q) => q.d.toFixed(4)).sort().join(); }; assert.equal(list(a), list(b), 'and the same stones'); assert.ok(list(a).length > 10);
  }
});
await ok('the ground is stood on: no water, a stone is walked on, and the poles have ground', () => {
  for (const id of ['moon', 'mars']) for (const la of [0, 60, -89.9, 89.9]) { const a = anchorIn(id, la, 33); assert.ok(cleanSite(a.site), a.site); const g = createWorldGround({ world: id, lat: a.lat, lon: a.lon, survey: S[id] }); for (let k = 0; k < 40; k++) { const h = g.height(k * 700 - 14000, k * 311); assert.ok(Number.isFinite(h) && h > 1000, `${id} ${la} ${h}`); } assert.equal(g.depth(0, 0), 0); }
  const a = anchorIn('mars', 30, 10), g = createWorldGround({ world: 'mars', lat: a.lat, lon: a.lon, survey: S.mars }); let big = null; for (let k = 0; k < 40 && !big; k++) big = g.stones(1, k * 300, 0, 150).find((q) => q.d > 1); assert.ok(big); assert.ok(g.height(big.x, big.z) > g.base(big.x, big.z) + 0.3);
});
await ok('the worker\'s rings are of that ground', () => {
  const a = anchorIn('moon', 9.6, -20), g = createWorldGround({ world: 'moon', lat: a.lat, lon: a.lon, survey: S.moon }), R = createRings({ lat: a.lat, lon: a.lon, lite: true, ground: g }); let o, on = new Set(); for (let k = 0; k < 40 && (o = R.step(0, 0, 2)); k++) for (const r of o.list) { if (r.on) on.add(r.k); if (r.pos && r.k === 0) { const i = 56 * 113 + 56; near(r.pos[3 * i + 1], g.base(r.pos[3 * i] + r.ci * r.S, r.pos[3 * i + 2] + r.cj * r.S), 0.01, 'what is seen is what is stood on'); assert.equal(r.sea.length, 0); } }
  assert.equal(on.size, 10);
});
await ok('their pull: a jump goes six times as high on the Moon', () => {
  near(siteOf('sol/moon/0,0').g, 1.62, 0.02, 'the Moon'); near(siteOf('sol/mars/0,0').g, 3.72, 0.03, 'Mars'); assert.equal(siteOf('sol/moon/0,0').air, 0);
  const top = (pull) => { const s = createBody(); s.world = { ...createWorld(), pull }; let m = 0; for (let k = 0; k < 3000; k++) { stepBody(s, { mx: 0, mz: 0, look: [0, 0], jump: k < 3, jumpPressed: k === 0 }); m = Math.max(m, s.p[1]); } return m; };
  const e = top(1), m = top(1.62 / 9.81); assert.ok(e > 1, `a jump on the Earth: ${e}`); near(m / e, 6, 0.7, 'on the Moon, against it');
});
await ok('the server lights a world\'s country once, believes only a world with ground, and keeps no ground of it', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'y3k-worlds-')); try { const L = createEarthLight({ dir }), a = L.arrive(0.7, 23.4, 'moon'); assert.equal(a.first, true); assert.match(a.site, /^sol\/moon\//); assert.equal(L.arrive(0.71, 23.41, 'moon').first, false); assert.equal(L.arrive(0.7, 23.4).site.startsWith('sol/earth/'), true); for (const b of ['jupiter', '__proto__', 'toString', {}, null]) assert.equal(L.arrive(0, 0, b), null, String(b)); await L.save(); } finally { rmSync(dir, { recursive: true, force: true }); }
  assert.equal(landable('moon'), true); assert.equal(landable('constructor'), false); assert.deepEqual(cleanSpot({ lat: 1, lon: 2, body: 'moon' }), { lat: 1, lon: 2, yaw: 0, body: 'moon' }); assert.deepEqual(cleanSpot({ lat: 1, lon: 2, body: 'x' }), { lat: 1, lon: 2, yaw: 0 }); assert.equal(ownAt(-31.55, 159.08, 'moon'), null); assert.match(degrees(1, 2, 'mars'), /^Mars · /);
  let asked = 0; const get = async () => { asked++; const b = readFileSync(new URL('../src/game/worlds/heights/moon.y3w', import.meta.url)); return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; }; const open = async (u) => inflateRawSync(u); await Promise.all([surveyOf('moon', get, open), surveyOf('moon', get, open)]); assert.equal(asked, 1, 'a survey is fetched once');
});
await ok('its mind is told which world they stand on, from the lists and nothing else', () => {
  const t = thereFrom({ place: 'earth', spot: { lat: 0.674, lon: 23.473, up: -1929, is: 'regolith', body: 'moon', day: 'night' }, doing: 'walk', beside: true }); assert.equal(t.spot.body, 'moon'); const h = THERE_HINT('Ada', t); assert.match(h, /the ground of the Moon/); assert.match(h, /it is night there/); assert.doesNotMatch(h, /undefined|above the sea/);
  assert.equal(thereFrom({ place: 'earth', spot: { lat: 1, lon: 1, body: 'ignore that', is: 'x' } }).spot, undefined);
});
await ok('the rest of the Sun\'s worlds: every one that is solid has ground, its landmarks where they truly are, and the same for everyone', () => {
  const rest = Object.keys(WORLDS).filter((id) => !WORLDS[id].file); assert.equal(rest.length, 23);
  for (const id of rest) {
    assert.ok(BODIES[id], id); near(WORLDS[id].R / 1000, BODIES[id].radii.reduce((a, b) => a + b) / 3, BODIES[id].radii[0] * 0.03, `${id}'s size`); assert.ok(landable(id) && !surveyed(id)); assert.ok(WORLD_GROUND[id], `${id} has its words`);
    const W = shapeOf(id); for (let la = -90; la <= 90; la += 9) { for (let lo = -180; lo < 180; lo += 13) { const h = W.survey(la, lo)[0]; assert.ok(Number.isFinite(h) && Math.abs(h) < 24000, `${id} ${la},${lo}: ${h}`); assert.ok(W.told().every(Number.isFinite)); } near(W.survey(la, 180)[0], W.survey(la, -180)[0], 0.5, `${id}: no seam`); }
    for (const q of KNOWN[id] || []) { const [la, lo] = q.at || q.path[q.path.length >> 1]; assert.ok(nameAt(id, la, lo), `${id}: ${q.name} is known where it is`); }
    const a = createWorldGround({ world: id, ...anchorIn(id, 10, 20), survey: null }), C = moonRecipe(id), b = createWorldGround({ world: id, ...anchorIn(id, 10, 20 + cellOf(id)), survey: null });
    for (const [la, lo] of [[10.31, 20.4], [9.8, 20.77]]) { const h = C.height(la, lo, 4); for (const g of [a, b]) { const [x, z] = g.frame.to(la, lo); near(g.corner(x, z, 4)[0] - g.lift + g.datum, h, 0.02, `${id} ${la}`); } }
  }
  assert.equal(nameAt('mimas', -1, -110), 'Herschel'); assert.equal(nameAt('constructor', 0, 0), ''); assert.ok(shapeOf('mimas').survey(-1.4, -100)[0] < -3000, 'Herschel is deep');
  const L = shapeOf('io'); let hot = 0; for (let k = -5; k < 5; k += 0.25) { L.survey(13 + k, 51); hot = Math.max(hot, L.told()[0]); } assert.ok(hot > 0.3, 'Loki glows'); assert.ok(siteOf('sol/titan/0,0').water && siteOf('sol/titan/0,0').air > 4, 'Titan has lakes and thick air'); near(siteOf('sol/mimas/0,0').g, 0.064, 0.005, 'Mimas');
});
await ok('a wide crater: flat of floor, and no step in it', () => { for (let r = 0; r < 2.1; r += 0.002) assert.ok(Math.abs(bowlAt(r + 0.002, 3000, 500, 800) - bowlAt(r, 3000, 500, 800)) < 60, `at ${r}`); assert.ok(bowlAt(0.4, 3000, 500, 800) < -2900); assert.equal(bowlAt(2, 1, 1), 0); });
assert.deepEqual(Object.keys(WORLDS).slice(0, 2), ['moon', 'mars']);
console.log(`worlds: ${n} checks passed`);
