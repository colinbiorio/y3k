// the weather of a place, and what rain and wind do to what is built and what lives there (src/game/weather.js, things/rain.js)
import assert from 'node:assert/strict';
import { buildFrom, parseBuild, readBuild } from '../src/build.mjs';
import { KINDS, createWeather, kindOf, skyOf, under } from '../src/game/weather.js';
import { createThings } from '../src/game/things/things.js';
import { BOILS, createRain, drains, levelOf } from '../src/game/things/rain.js';
import { createLiving } from '../src/game/living/living.js';
import { readFileSync } from 'node:fs';
import { readLive } from '../src/live.mjs';
import { weatherOf } from '../src/game/sound.js';
import { thereFrom, THERE_HINT } from '../src/there.mjs';
import { seatsNear } from '../src/game/island/life.js';

// the island's lights, read out of its file: the file itself needs the drawing library
const src = readFileSync(new URL('../src/game/island/island.js', import.meta.url), 'utf8'), from = src.indexOf('export const ISLAND_LIGHTS = '), ISLAND_LIGHTS = new Function('return ' + src.slice(from + 29, src.indexOf('\n};', from) + 2))();
let passed = 0; const ok = (name, f) => { f(); passed += 1; console.log('  ✓ ' + name); };
const EARTH = { g: 9.81, air: 1.225, burns: true }, on = { p: [0, 0, 0], yaw: 0, round: [0, 0] };
const place = () => { const T = createThings({ here: EARTH }), R = createRain(T, { floor: () => 0 }); return { T, R, go: (s, o, f) => { for (let i = 0; i < s * 30; i++) { T.step(1 / 30); R.step(1 / 30, o); f?.(i / 30); } } }; };
const TUB = 'pine box 0 .03 0 .8 .06 .8\npine box 0 .4 .385 .8 .7 .03\npine box 0 .4 -.385 .8 .7 .03\npine box .385 .4 0 .03 .7 .8\npine box -.385 .4 0 .03 .7 .8';
const ROOF = [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]].map(([x, z]) => `steel post ${x} 0 ${z} ${x} 3 ${z} .1 .1`).join('\n') + '\nsteel box 0 3.02 0 3.4 .04 3.4';
const FIRE = 'pine log -.4 .08 -.1 .4 .08 -.1 .07 lit\npine log -.4 .08 .1 .4 .08 .1 .07 lit\npine log -.1 .2 -.4 -.1 .2 .4 .06 lit\npine log .1 .2 -.4 .1 .2 .4 .06 lit';

ok('the sky of a place goes by the clock: the same for everyone, mostly fair, wet a part of the time', () => {
  let wet = 0, fair = 0, desert = 0; const n = 8640; for (let i = 0; i < n; i++) { const s = skyOf('island', i * 10); wet += s.rain > 0.3; fair += s.cloud < 0.6; desert += skyOf('island', i * 10, 0.3).rain > 0.3; assert.ok(s.rain <= 40 && s.wind < 12 && s.cloud <= 1); if (s.rain) assert.ok(s.cloud > 0.8, 'it does not rain from an open sky'); }
  assert.ok(wet / n > 0.05 && wet / n < 0.3, 'wet ' + wet / n); assert.ok(fair / n > 0.4); assert.ok(desert < wet * 0.7); assert.deepEqual(skyOf('island', 777), skyOf('island', 777));
});
ok('what is asked for gathers: cloud, then rain; it stops raining before it clears; a storm never comes by itself', () => {
  const W = createWeather({ now: 1000, still: true }); assert.equal(W.cloud, 0); assert.ok(W.ask('downpour', 1000)); let t = 1000, first = 0; const go = (s) => { for (let i = 0; i < s * 10; i++) { t += 0.1; W.step(0.1, { now: t }); if (W.rain > 0) assert.ok(W.cloud > 0.7); if (W.rain > 0 && !first) first = t - 1000; } };
  go(140); assert.ok(first > 20 && first < 90, 'began after ' + first); assert.equal(W.word(), 'downpour'); go(520); go(240); assert.equal(W.word(), 'clear'); assert.equal(W.rain, 0); assert.equal(W.ask('frogs'), false);
  const N = createWeather({ site: 'island', now: 0 }); for (let i = 0; i < 40000; i++) { N.step(1, { now: i }); assert.ok(N.speed < 14 && !N.flash); }
  const M = createWeather({ dry: true, way: [0, 0, 0] }); assert.equal(M.ask('rain'), false); M.step(10, { now: 5 }); assert.equal(M.rain, 0); assert.deepEqual(M.wind, [0, 0, 0]);
});
ok('thunder is heard as long after its light as it is far off, and it snows where it is cold', () => {
  const W = createWeather({ now: 0, still: true }); W.ask('storm', 0); let at = null, m = 0, seen = 0; for (let i = 0; i < 3000 && !m; i++) { W.step(0.1, { now: i * 0.1, R: () => 0.5 }); if (W.bolts.length && at === null) { at = i * 0.1; seen = W.flash; } if (W.thunder && at !== null) { m = W.thunder; assert.ok(Math.abs(i * 0.1 - at - m / 343) < 0.3); } } assert.ok(m > 400 && seen > 0.2);
  W.step(1, { now: 300, warm: -4 }); assert.equal(W.snow, true); W.step(1, { now: 301, warm: 9 }); assert.equal(W.snow, false);
});
ok('its AI brings weather with a word, and only what there is', () => {
  assert.deepEqual(parseBuild('It will come. <<weather: rain>>'), { weather: 'rain' }); assert.deepEqual(buildFrom({ weather: 'storm' }), { weather: 'storm' }); assert.equal(buildFrom({ weather: 'constructor' }), null); assert.equal(parseBuild('<<weather: frogs>>'), null); assert.equal(kindOf('heavy rain'), 'downpour'); assert.equal(kindOf('sunshine please'), 'clear'); for (const k in KINDS) assert.equal(kindOf(k), k);
  const t = thereFrom({ place: 'island', weather: 'rain', roofed: true }); assert.equal(t.weather, 'rain'); assert.match(THERE_HINT('Ann', t), /the weather: rain; Ann is under a roof/); assert.match(THERE_HINT('Ann', t), /<<weather: clear>>/); assert.equal(thereFrom({ place: 'island', weather: 'frogs' }).weather, undefined); assert.equal(thereFrom({ place: 'town', weather: 'rain' }).weather, undefined);
});
ok('rain puts out a fire under the open sky when it is more than the fire boils away, and never one under a roof', () => {
  const out = (rain, roof) => { const o = place(); o.T.build(readBuild('a campfire\n' + FIRE + (roof ? '\n' + ROOF : '')), on); let t = null; o.go(150, { rain }, (s) => { if (s > 4 && t === null && !o.T.physics.fire.lit) t = s; }); return t; };
  assert.equal(out(BOILS * 3.6 * 0.8, false), null); const soft = out(12, false), hard = out(60, false); assert.ok(soft > hard * 3 && hard < 20, `${soft} ${hard}`); assert.equal(out(60, true), null);
  const o = place(); o.T.build(readBuild('some logs\n' + FIRE.replaceAll(' lit', '')), on); o.go(40, { rain: 30 }); assert.ok(o.T.wet(o.T.list[0])); assert.equal(o.T.kindle(o.T.list[0]), false); o.go(240, { rain: 0 }); assert.equal(o.T.kindle(o.T.list[0]), true);
});
ok('a tub fills by the litre from all that drains to it, holds no more than it can, and is kept', () => {
  const o = place(); o.T.build(readBuild('a tub\n' + TUB), on); o.go(6, { rain: 60 }); const q = o.R.pools[0]; assert.equal(o.R.pools.length, 1); assert.ok(q.cap > 300 && q.cap < 400, 'cap ' + q.cap); const was = q.L; o.go(60, { rain: 60 }); const got = o.R.pools[0].L - was; assert.ok(Math.abs(got - 60 / 60 * q.area) < 0.1, 'a litre a square metre a minute: ' + got);
  o.R.pools[0].L = 1e6; o.go(1, { rain: 60 }); assert.ok(o.R.pools[0].L <= q.cap + 1e-9); assert.ok(Math.abs(levelOf(q, q.cap) - q.top) < 1e-6 && Math.abs(levelOf(q, 0) - q.low) < 1e-9); assert.equal(o.T.how(o.T.list[0]), 'standing');
  const kept = JSON.parse(JSON.stringify(o.T.keep())), T = createThings({ here: EARTH, kept }), R = createRain(T, { floor: () => 0 }); for (let i = 0; i < 60; i++) { T.step(1 / 30); R.step(1 / 30, {}); } assert.ok(R.pools[0].L > 300);
  // a roof that leans to it sends it what runs off over it; a solid block holds nothing, and neither does a ring on the ground
  const c = readBuild(`a rain catcher\n${TUB}\noak post 2.6 0 -.6 2.6 2 -.6 .1 .1\noak post 2.6 0 .6 2.6 2 .6 .1 .1\noak post .6 0 -.6 .6 1.4 -.6 .1 .1\noak post .6 0 .6 .6 1.4 .6 .1 .1\npine box 1.6 1.75 0 2.6 .05 1.5 0 0 14`), P = place(); P.T.build(c, on); P.go(6, { rain: 30 }); assert.ok(P.R.pools[0].area > q.area * 3, 'area ' + P.R.pools[0].area);
  for (const s of ['a block\noak box 0 .5 0 1 1 1', 'a ring\n' + TUB.split('\n').slice(1).join('\n')]) { const n = place(); n.T.build(readBuild(s), on); n.go(6, { rain: 30 }); assert.equal(n.R.pools.length, 0, s); }
  const D = drains(P.T.physics.bodies, () => 0); assert.ok(D.runs.length > 0 && D.runs.every((r) => r.y > 0.2 && r.area > 0));
});
ok('a storm throws down what stands thin and alone, and leaves what is well built', () => {
  const after = (s, v, leans = 14) => { const o = place(); o.T.build(readBuild(s), on); o.go(6, {}); o.go(20, { wind: [0, 0, v], leans }); return o.T.how(o.T.list[0]); }, board = 'a wall\npine box 0 1 0 4 2 .05';
  assert.notEqual(after(board, 24), 'standing'); assert.equal(after(board, 24, 0), 'standing'); assert.equal(after(board, 10), 'standing'); assert.equal(after('a stone wall\ngranite box 0 1 0 4 2 .5', 24), 'standing');
  assert.equal(after('a hut\npine box 0 1.1 1.5 3 2.2 .06\npine box 0 1.1 -1.5 3 2.2 .06\npine box 1.5 1.1 0 .06 2.2 3\npine box -1.5 1.1 0 .06 2.2 3\npine box 0 2.25 0 3.4 .08 3.4', 24), 'standing');
});
const HARE = readLive('a rabbit\nanimal\nbody 0 .15 -.08 0 .15 .08 .07 .06 #8a6a4a\nhead 0 .22 .12 0 .22 .17 .04 .03\nleg .04 .13 .08 .042 .07 .07 .042 0 .085 .025 .014 .01\nleg .045 .13 -.07 .05 .07 -.05 .05 0 -.07 .03 .016 .012\neats plants\ntemper shy\nlives 5\nmany 4');
const BIRD = readLive('a tern\nanimal\nbody 0 .16 -.06 0 .17 .06 .035 .035 #f2f2ee\nhead 0 .2 .09 0 .2 .12 .024 .016 #f2f2ee\nbeak 0 .2 .13 0 .195 .19 .008 #222222\nwing .03 .18 .03 .42 .2 -.02 .12 #d9dde0\nleg .015 .13 0 .018 .07 .01 .018 0 .01 .005 .003\neats fish\ntemper shy\nlives 8\nmany 5');
const seeded = (n, f) => { const was = Math.random; let a = n; Math.random = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; try { f(); } finally { Math.random = was; } };
ok('animals come in out of the rain, and go out again', () => seeded(7, () => {
  assert.ok(HARE && BIRD); const T = createThings({ here: EARTH }), w = createLiving({ here: EARTH, ground: () => ({ is: 'soil', warm: 20, wet: 0.7 }), things: () => T }); T.build(readBuild('a shelter\n' + ROOF.replaceAll('3.02', '1.22').replaceAll(' 3 ', ' 1.2 ')), on); for (let i = 0; i < 90; i++) T.step(1 / 30);
  const R = w.grow(HARE, { p: [5, 0, 0], yaw: 0 }).t; R.t = 300; const share = (rain) => { let n = 0; for (let i = 0; i < 240 * 20; i++) { for (const q of R.list) { q.fed = 0.8; if (i > 1200) n += w.W.roof(q.p[0], 0.4, q.p[2]) < 3; } w.step(0.05, null, { rain }); w.events.length = 0; } return n / (R.list.length * 3600); }; const dry = share(0), wet = share(20); assert.ok(wet > 0.6 && wet > dry + 0.2, `${wet} ${dry}`);
}));
ok('birds settle in the trees, on them and not beside them', () => seeded(3, () => {
  const trees = [[8, 6], [-9, 4], [3, -12]].map(([x, z], id) => ({ x, z, y: 7, r: 0.3, id })), w = createLiving({ here: EARTH, ground: () => ({ is: 'soil', warm: 20, wet: 0.7 }), seats: (x, z, r) => trees.filter((t) => Math.hypot(t.x - x, t.z - z) < r) }), B = w.grow(BIRD, { p: [0, 0, 0], yaw: 0 }).t; B.t = 300; let sat = 0;
  for (let i = 0; i < 600 * 20; i++) { w.step(0.05, null, {}); w.events.length = 0; for (const q of B.list) { q.fed = Math.max(q.fed, 0.5); if (q.perch?.on) { sat++; assert.ok(trees.some((t) => Math.hypot(t.x - q.p[0], t.z - q.p[2]) <= 0.31) && Math.abs(q.p[1] - 7) < 0.1); } } } assert.ok(sat > 500, 'sat ' + sat);
  const flat = { height: () => 12, slope: () => [0, 0] }, s = seatsNear(flat, 0, 0, 60); assert.ok(s.length > 5 && s.every((q) => q.y > 14 && q.y < 27));
}));
ok('under cloud the light is less and greyer, the stars go out; rain is heard, and less of it under a roof', () => {
  for (const L of Object.values(ISLAND_LIGHTS)) { const d = under(L, 1, 60); assert.ok(d.sunAmt < L.sunAmt * 0.2 && d.stars === 0 && d.fog > L.fog); const s = (c) => Math.max(...c) - Math.min(...c); assert.ok(s(d.zenith) < s(L.zenith)); assert.equal(under(L, 0.1, 0), L); }
  const w = weatherOf({ place: 'island', blows: 5, rain: 60 }); assert.ok(w.rain > 0.8 && !w.night && !w.roofed); assert.equal(weatherOf({ place: 'island' }).rain, 0); assert.ok(weatherOf({ place: 'island', blows: 24, roofed: true }).wind < weatherOf({ place: 'island', blows: 24 }).wind);
});
console.log(`weather: ${passed} passed`);
