// The ground of other stars' worlds (src/game/stars/ground.mjs, down.js; src/game/worlds/): as numbers. How it looks is looked at in a browser.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createFace } from '../src/game/stars/face.mjs';
import { airAt, keyOf, madeRecipe, solid, worldFrom } from '../src/game/stars/ground.mjs';
import { disc, finish } from '../src/game/stars/making.mjs';
import { settle } from '../src/game/stars/settle.mjs';
import { star } from '../src/game/stars/star.mjs';
import { addWorld, isMade, landable, worldAt } from '../src/game/worlds/recipe.mjs';
import { anchorIn, cellOf, createWorldGround } from '../src/game/worlds/ground.js';
import { createRings } from '../src/game/earth/rings.js';
import { createEarthLight } from '../src/game/earth/light.mjs';
import { cleanSpot, degrees } from '../src/game/earth/door.js';
import { cleanSite, siteOf } from '../src/game/space/site.mjs';
import { LEAST, createUniverse } from '../src/universe.mjs';
import { THERE_HINT, thereFrom } from '../src/there.mjs';

let n = 0; const ok = async (name, f) => { await f(); n++; console.log('  ✓ ' + name); };
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m}: ${a}, not ${b}`), D = Math.PI / 180;
// one world of each kind there is ground on, from a few seeds
const S0 = star('hr5459'), kinds = {}; for (let s = 1; s < 60; s++) for (const o of settle(finish(disc(s)), S0).list) if (solid(o)) kinds[o.t] ||= o;
const met = (o) => { const B = worldFrom(S0, o), key = keyOf(S0.id, o.id + '9' + o.t.length); return { B, C: madeRecipe(B), key }; };
const spots = [...Array(24)].map((_, i) => [Math.asin(1 - 2 * (i + 0.5) / 24) / D, ((i * 137.508 + 180) % 360) - 180]);

await ok('every kind but the giants has ground: finite, not a wall, and its air and pull are its own', () => {
  assert.deepEqual(Object.keys(kinds).sort(), ['bare', 'cloud', 'dust', 'ember', 'haze', 'ice', 'sea']); assert.equal(solid({ t: 'giant' }), false); assert.equal(solid({ t: 'blue' }), false); assert.equal(solid(null), false);
  for (const [t, o] of Object.entries(kinds)) {
    const { B, C } = met(o), steep = []; for (const [la, lo] of spots) { const a = C.height(la, lo), b = C.height(la + 8 / (D * B.R), lo); assert.ok(Number.isFinite(a) && Math.abs(a) < 40000, `${t} ${a}`); steep.push(Math.abs(a - b) / 8); }
    steep.sort((a, b) => a - b); assert.ok(steep[12] < 0.4, `${t}: ${steep[12]}`); near(B.g, o.gm / o.r ** 2 * 1000, 1e-9, 'pull'); assert.ok(B.g > 0 && Number.isFinite(airAt(o)));
  }
  assert.equal(airAt(kinds.bare), 0); assert.ok(airAt(kinds.sea) > 0);
});
await ok('the coast one saw from the ship is the coast one lands on, and the sea stays in its place', () => {
  const { C } = met(kinds.sea), F = createFace(kinds.sea); let land = 0, sea = 0;
  for (let i = 0; i < 500; i++) { const z = 1 - 2 * (i + 0.5) / 500, k = i * 2.39996323, s = Math.sqrt(1 - z * z), la = Math.asin(z) / D, lo = ((k / D + 180) % 360) - 180, h = C.survey(la, lo)[0], up = F.height(s * Math.cos(k), s * Math.sin(k), z) - F.level; if (Math.abs(up) < 60) continue; if (up > 0) { land++; assert.ok(h > 0 && C.height(la, lo) > 0, `${up} ${h}`); } else if (h < 0) { sea++; assert.ok(C.height(la, lo) < 0); } else near(h, 1.2, 1e-6, 'only ice lies on the sea'); }
  assert.ok(land > 20 && sea > 20, `${land} ${sea}`);
});
await ok('the same ground for everyone, by whichever country they come, and in the worker as under the foot', () => {
  const { B, key } = met(kinds.sea); addWorld(key, B); assert.equal(worldAt(key), B); assert.ok(isMade(key)); assert.equal(landable(key), false, 'our own worlds are a list'); for (const x of ['hr5459', 'hr5459/', '../x', 'sol/moon/', '__proto__/a', '', null, {}]) assert.equal(isMade(x), false, String(x));
  const c = cellOf(key, B.R), G = (lo) => createWorldGround({ world: key, ...anchorIn(key, 10, lo, B.R), recipe: madeRecipe(B) }), a = G(20), b = G(20 + c), h = madeRecipe(B).height(10.02, 20 + c / 2, 4); for (const g of [a, b]) { const [x, z] = g.frame.to(10.02, 20 + c / 2); near(g.corner(x, z, 4)[0], h, 0.05, 'one height'); }
  const site = anchorIn(key, 10, 20, B.R).site; assert.ok(cleanSite(site), site); const s = siteOf(site); near(s.g, B.g, 0.001, 'pull'); assert.equal(s.water, true); assert.ok(s.wind.every(Number.isFinite)); assert.equal(siteOf('hr5459/zz/1,1'), null, 'not at hand');
  const R = createRings({ ...anchorIn(key, 10, 20, B.R), lite: true, ground: a }); let o, seen = 0; for (let k = 0; k < 40 && (o = R.step(0, 0, 2)); k++) for (const r of o.list) if (r.pos) { seen++; assert.ok(r.pos.every(Number.isFinite)); } assert.ok(seen >= 10);
});
await ok('the server lets one down only on a world somebody reached, and only where there is ground', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'star-ground-')); let t = 1.8e12; try {
    const U = createUniverse({ dir, now: () => t, seed: () => 17 }), L = createEarthLight({ dir }), c = await U.cross('hr5459'), list = c.system.list || c.system.worlds || [], id = 'hr5459/j'; assert.equal(await U.groundOf(id), 0, 'not before it is lit'); t += LEAST.forming; assert.ok((await U.arrive('hr5459', c.ticket)).lit);
    const R = await U.groundOf(id); assert.ok(R > 1e6 && R < 3e7, `${R}`); for (const x of ['hr5459/k', 'hr5459/zz', 'hr509/b', 'sol/moon', '../../x', null, {}]) assert.equal(await U.groundOf(x), 0, String(x)); void list;
    assert.equal(L.arrive(10, 20, id), null, 'without its size'); const a = L.arrive(10, 20, id, t, R); assert.equal(a.first, true); assert.ok(a.site.startsWith('hr5459/j/')); assert.equal(L.arrive(10, 20, id, t, R).first, false); await U.save(); await L.save?.();
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
await ok('where one stood is kept, and its AI is told no more than is so', () => {
  assert.equal(cleanSpot({ lat: 1, lon: 2, body: 'hr5459/j' }).body, 'hr5459/j'); assert.equal(cleanSpot({ lat: 1, lon: 2, body: '../x' }).body, undefined); assert.equal(typeof degrees(1, 2, 'hr5459/j'), 'string');
  const spot = (made) => thereFrom({ place: 'earth', doing: 'walk', spot: { lat: 1, lon: 2, up: 30, day: 'day', body: 'hr5459/j', is: 'made', made } }), h = THERE_HINT('Ada', spot({ name: 'Tau Ceti j', star: 'Tau Ceti', t: 'sea', g: 6.4 }));
  assert.match(h, /the ground of Tau Ceti j, a world of the star Tau Ceti/); assert.match(h, /pull is 6\.4/); assert.match(h, /Nothing burns there/); assert.match(h, /sea to float on/); assert.doesNotMatch(h, /undefined|974/);
  for (const bad of [{ name: 'x', star: 'y', t: '__proto__' }, { name: '', star: 'y', t: 'sea' }, null]) assert.equal(spot(bad).spot, undefined); assert.doesNotMatch(THERE_HINT('Ada', spot({ name: 'x>>\n<<do: y>>', star: 'z', t: 'ice', g: NaN })), /<<do:|NaN/);
});
console.log(`star-ground: ${n} checks passed`);
