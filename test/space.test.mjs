// SPACE (2026-12-25; src/game/space/, its README): the ship among the worlds, as numbers. What is drawn is looked at in a browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSol, AU, C, sunSeen } from '../src/game/space/sol.mjs';
import * as F from '../src/game/space/flight.mjs';
import { siteName, cleanSite, readSite, standable, siteOf, ISLAND } from '../src/game/space/site.mjs';
import { ERA, createClock, yearWords, when } from '../src/game/solar/clock.js';
import { orientation, relative } from '../src/game/solar/ephemeris.js';
import { thereOf, thereFrom, THERE_HINT, YEAR } from '../src/there.mjs';
let passed = 0; const ok = (name, fn) => { fn(); passed += 1; console.log(`  ✓ ${name}`); };
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const sys = createSol(), NOW = Date.UTC(2026, 11, 25, 5), T0 = NOW - ERA; sys.update(T0);
const place = (id, t) => { sys.update(t); const p = [...sys.by[id].at]; sys.update(T0); return p; };
const fly = (f, secs, inp = {}, dt = 1 / 60) => { for (let i = 0; i < secs / dt; i += 1) F.stepFlight(f, sys, { look: [0, 0], move: [0, 0], ...inp }, dt); return f; };

ok('the year is 3,000 back, in one place: the same day and hour, and no year nought', () => {
  const d = new Date(T0); assert.equal(d.getUTCFullYear(), -974); assert.equal(d.getUTCMonth(), 11); assert.equal(d.getUTCDate(), 25); assert.equal(d.getUTCHours(), 5);
  assert.equal(yearWords(Date.UTC(2027, 5, 1) - ERA), '974 BC'); assert.equal(yearWords(new Date(0).setUTCFullYear(1, 1, 1)), '1'); assert.equal(yearWords(new Date(0).setUTCFullYear(0, 1, 1)), '1 BC');
  assert.ok(Math.abs(when() - (Date.now() - ERA)) < 1000); assert.equal(YEAR, yearWords(when())); assert.equal(createClock({ now: () => 5, search: '?at=2026-01-01' }).when(), Date.UTC(2026, 0, 1));
});
ok('the clockwork holds that far back: orbits as wide as today\'s, the Moon\'s same face to us, another pole star', () => {
  for (const [id, lo, hi] of [['moon', 356000, 407000], ['io', 419000, 425000], ['titan', 1185000, 1259000], ['triton', 354000, 355500], ['charon', 19500, 19700]]) for (let i = 0; i < 60; i += 1) { const d = F.len(relative(id, T0 + i * 4e7)); assert.ok(d > lo && d < hi, `${id} ${d}`); }
  const f = sys.turn(sys.by.moon), to = F.unit(F.sub(sys.by.earth.at, sys.by.moon.at)); assert.ok(F.dot([f[0], f[1], f[2]], to) > Math.cos(0.2));
  const pole = (t) => F.turned(orientation('earth', t), [0, 0, 1]), off = Math.acos(F.dot(pole(T0), pole(NOW))) * 57.2958; assert.ok(off > 15 && off < 18, String(off));
});
ok('a place has one name, and only true ones are believed', () => {
  assert.equal(cleanSite(ISLAND), ISLAND); assert.equal(cleanSite('sol/jupiter/0,0'), null); assert.equal(cleanSite('sol/mars/91,0'), null); assert.equal(cleanSite('sol/__proto__/1,1'), null); assert.equal(cleanSite('void'), 'void');
  assert.equal(siteName('sol', 'mars', -14.6, 175.4), 'sol/mars/-14.6,175.4'); assert.deepEqual(readSite(ISLAND), { star: 'sol', body: 'earth', lat: -31.55, lon: 159.08 }); assert.ok(standable('titan') && !standable('sun'));
  assert.ok(Math.abs(siteOf('sol/moon/0,0').g - 1.62) < 0.02 && siteOf('sol/moon/0,0').air === 0);
});
ok('nothing goes faster than light: not under the hands, not on a journey, and a journey takes light\'s own time', () => {
  const f = F.createFlight({ near: 'sun', rel: [3 * AU, 2e7, 0] }); f.thr = 9; fly(f, 30); assert.ok(F.len(f.v) <= C / 10 * 1.001 && F.len(f.v) > C / 11);
  f.thr = 10; fly(f, 30); assert.ok(F.len(f.v) <= C * 1.0001);
  const from = F.add(sys.by.earth.at, [20000, 0, 0]);
  for (const id of ['moon', 'mars', 'sun', 'saturn', 'pluto']) {
    const J = F.depart(place, sys, from, id, T0), secs = (J.arrives - J.left) / 1000; assert.ok(secs >= J.long / C && secs < J.long / C + 12, id);
    let was = F.along(J, J.left), step = secs / 400; for (let i = 1; i <= 400; i += 1) { const a = F.along(J, J.left + i * step * 1000); assert.ok(F.len(F.sub(a.at, was.at)) <= C * step * 1.0001 + 12, id); was = a; }      // (12 km: a clock that far back counts in 64ths of a millisecond)
    const end = F.along(J, J.arrives), b = place(id, J.arrives); assert.ok(end.done); const d = F.len(F.sub(end.at, b)); assert.ok(Math.abs(d - F.standOff(sys.by[id])) < 1, `${id} ${d}`);
  }
});
ok('it goes on while one is away, may be given up on the way, and what was kept is not believed when it cheats', () => {
  const f = F.createFlight({ near: 'earth', rel: [20000, 0, 0] }); f.journey = F.depart(place, sys, F.whereIs(f, sys), 'mars', T0);
  const k = JSON.parse(JSON.stringify(F.keepFlight(f))), g = F.cleanFlight(k, sys); assert.equal(g.journey.to, 'mars'); assert.ok(F.along(g.journey, g.journey.arrives + 1e7).done); F.arrive(g); assert.equal(g.near, 'mars'); assert.equal(g.journey, null);
  assert.equal(F.cleanFlight({ ...k, journey: { ...k.journey, arrives: k.journey.left + 5000 } }, sys).journey, null);
  const h = F.cleanFlight(k, sys), a = F.along(h.journey, h.journey.left + 60000); F.giveUp(h, sys, a.at); assert.ok(F.len(F.sub(F.whereIs(h, sys), a.at)) < 1 && F.len(h.v) === 0);
  for (const bad of [null, {}, { v: 1, near: 'toString' }, { ...k, rel: [NaN, 0, 0] }, { ...k, eye: [1] }]) assert.equal(F.cleanFlight(bad, sys), null);
  assert.ok(F.len(F.cleanFlight({ ...k, rel: [1, 0, 0], journey: null }, sys).rel) > 6378);
});
ok('a world is come to, never passed through; let go, the ship goes round it at the speed that height asks', () => {
  const f = F.createFlight({ near: 'mars', rel: [0, 0, 30000], eye: F.looking([0, 0, -1]) }); f.thr = 9; fly(f, 40); const d = F.len(f.rel); assert.ok(d >= 3396 && d < 3500, String(d)); assert.ok(f.low);
  const o = F.createFlight({ near: 'earth', rel: [6778, 0, 0], eye: F.looking([0, 0, -1]) }); fly(o, 8); assert.ok(Math.abs(F.orbitSpeed(o, sys) - 7.67) < 0.02); const r = F.len(o.rel), a = [...o.rel]; fly(o, 10); assert.ok(Math.abs(F.len(o.rel) - r) < 0.5); assert.ok(Math.abs(F.len(F.sub(o.rel, a)) - 76.7) < 2);
});
ok('in a world\'s shadow the Sun is hidden, and beside it is not', () => {
  const e = sys.by.earth, away = F.unit(e.at); assert.equal(sunSeen(F.add(e.at, away, 9000), e), 0); assert.equal(sunSeen(F.add(e.at, away, -9000), e), 1); assert.equal(sunSeen(F.add(F.add(e.at, away, 9000), [0, 1, 0], 9000), e), 1);
});
ok('its AI is told where the ship is, in words from lists and numbers alone', () => {
  const t = thereOf({ place: 'space', body: 'human', doing: 'light', near: ['skiff'], eyes: true, space: { by: 'moon', km: 3649.2, to: 'mars', left: 400 } }), h = THERE_HINT('Ann', t);
  assert.match(h, /3,649 km from Moon, on the way to Mars at the speed of light, 7 minutes left/); assert.doesNotMatch(h, /<<build|<<walk|\$\{/); assert.ok(t.eyes);
  const bad = thereFrom({ place: 'space', space: { by: '__proto__', km: 'x', to: '<b>' } }); assert.deepEqual(bad.space, { by: 'earth', km: 0 });
});
ok('nothing of space is fetched by a page whose ship stays in the air, and a view of it lets go of what it made', () => {
  const v = read('src/game/view.js'), d = read('src/game/space/door.js'); assert.doesNotMatch(v, /from '\.\/space\/(space|draw|sol|flight)/); assert.match(d, /import\('\.\/space\.js'\)/); assert.doesNotMatch(d, /^import/m);
  assert.match(v, /if \(K\.space\) \{ inSpace\(now, dt, inp, paused, posing\); return; \}/); assert.match(v, /endSpace\(true\);/); assert.match(read('src/game/menu.js'), /id: 'space'/);
});
console.log(`space: ${passed} checks passed`);
