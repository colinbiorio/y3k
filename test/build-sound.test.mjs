// WATER THAT RUNS, THINGS THAT SOUND, AND A LANTERN THAT DOES NOT BURN ITS POST (src/game/things/stream.js, voice.js, fire.js).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BUILD_HINT, BUILD_LAST, buildBegun, cleanBuild, readBuild } from '../src/build.mjs';
import { createThings } from '../src/game/things/things.js';
import { spinOf } from '../src/game/things/hinge.js';
import { partsOf, voiceOf } from '../src/game/things/voice.js';
let passed = 0; const ok = (name, fn) => { fn(); passed++; console.log(`  ✓ ${name}`); };
const hill = (x, z) => Math.max(0, Math.hypot(x, z) - 40) * 0.1, up = (T, d) => { const r = T.build(readBuild(d), { p: [0, 0, 0], yaw: 0 }); assert.equal(r.did, 'up'); return r.t; };
const run = (T, s) => { const got = []; for (let i = 0; i < s * 60; i++) { T.step(1 / 60); got.push(...T.events.splice(0)); } return got; }, note = (l) => voiceOf({ of: l.split(' ')[0], d: readBuild('x\n' + l).pieces[0] });
const WHEEL = ['a water wheel', 'oak post -.8 0 0 -.8 1.7 0 .2 .2 times 2 1.6 0 0', 'oak post -.6 0 -1.6 -.6 3.1 -1.6 .14 .14 times 2 1.2 0 0', 'oak post -.6 0 -4 -.6 3.2 -4 .14 .14 times 2 1.2 0 0', 'pine plank 0 3.15 -4.3 0 3.05 -.25 1 .05', 'stream 0 3.25 -4.2 0 3.15 -.1 90', 'turning about x at 0 1.6 0', 'oak log -.95 1.6 0 .95 1.6 0 .07',
  ...Array.from({ length: 8 }, (_, i) => { const c = Math.cos(i * Math.PI / 4), s = Math.sin(i * Math.PI / 4), f = (v) => v.toFixed(3); return `oak beam 0 1.6 0 0 ${f(1.6 + 1.2 * c)} ${f(1.2 * s)} .1 .06\noak beam 0 ${f(1.6 + .75 * c)} ${f(.75 * s)} 0 ${f(1.6 + 1.3 * c)} ${f(1.3 * s)} .9 .04`; })].join('\n');
const CHIME = 'wind chimes\noak post -.6 0 0 -.6 2.2 0 .1 .1 times 2 1.2 0 0\noak beam -.7 2.2 0 .7 2.2 0 .1 .1\noak beam -.6 .05 -.5 -.6 .05 .5 .1 .1 times 2 1.2 0 0\n' + [-.16, -.08, .08, .16].map((x, i) => `turning about z at ${x} 2.15 0\ncopper pole ${x} 2.15 0 ${x} ${(1.55 + i * .06).toFixed(2)} 0 .02 hollow .002`).join('\n') + '\nturning about z at 0 2.15 0\noak pole 0 2.15 0 0 1.2 0 .006\noak ball 0 1.75 0 .035\ncanvas box 0 1.15 0 .02 .2 .2';
const LANTERN = 'a lantern on a post\noak post 0 0 0 0 2 0 .1 .1\noak beam 0 .05 -.6 0 .05 .6 .1 .1\noak beam -.6 .05 0 .6 .05 0 .1 .1\noak beam 0 1.95 0 .4 1.95 0 .06 .06\niron box .35 1.9 0 .24 .04 .24\nglass box .35 1.73 0 .2 .3 .2 hollow .01\nwax log .35 1.58 0 .35 1.73 0 .04 lit';

ok('a stream is read, falls the right way, and is believed only so far', () => {
  const d = readBuild('w\npine box 0 1 0 1 1 1\nstream 0 3 0 0 4 -4 9999\nstream 1 2 3'); assert.equal(d.streams.length, 1); assert.deepEqual(d.streams[0].a, [0, 4, 0]); assert.equal(d.streams[0].q, 300);
  assert.equal(cleanBuild({ ...d, streams: [{ a: 'x' }, null, ...d.streams] }).streams.length, 1);
});
ok('water led from a hill turns a wheel, no faster than the water, and it goes on after it is kept', () => {
  const T = createThings({ floor: hill }), t = up(T, WHEEL); run(T, 12); const w = Math.abs(spinOf(T.physics.hinges[0])); assert.ok(w > 0.5 && w * 1.3 < 8, 'it turns ' + w); assert.equal(t.broke, 0);
  const U = createThings({ floor: hill, kept: JSON.parse(JSON.stringify(T.keep())) }); run(U, 8); assert.ok(Math.abs(spinOf(U.physics.hinges[0])) > 0.5);
});
ok('where there is no higher ground, or no water, none runs', () => {
  for (const o of [{ floor: () => 0 }, { floor: hill, here: { g: 1.62, air: 0, brine: 0, burns: false } }]) { const T = createThings(o), t = up(T, WHEEL); run(T, 5); assert.ok(t.noWater); assert.equal(T.water.list.length, 0); assert.ok(Math.abs(spinOf(T.physics.hinges[0])) < 0.05); }
});
ok('a bar sounds by its length and stuff, a skin by its width, a rock hardly at all', () => {
  const a = note('oak box 0 1 0 .06 .02 .4'), b = note('oak box 0 1 0 .06 .02 .2'); assert.ok(Math.abs(b.hz / a.hz - 4) < 0.05); assert.equal(note('leather log 0 1 0 0 1.02 0 .2').kind, 'skin'); assert.ok(note('leather log 0 1 0 0 1.02 0 .4').hz < note('leather log 0 1 0 0 1.02 0 .2').hz);
  assert.ok(note('bronze box 0 1 0 .06 .02 .4').ring > 3 * a.ring); assert.equal(note('rope log 0 0 0 0 1 0 .02'), null); for (const p of partsOf(a)) assert.ok(p.slice(1).every(Number.isFinite));
});
ok('what is before them is struck, and a chime above them reached up to', () => {
  const T = createThings({}); up(T, 'a drum\noak log 0 0 0 0 .75 0 .32 hollow .03\nleather log 0 .75 0 0 .77 0 .34'); run(T, 4); const b = T.physics.bodies[0]; assert.equal(T.tap([b.p[0], 0, b.p[2] - 0.9], 0, -0.4).of, 'leather'); assert.equal(T.events.at(-1).type, 'struck'); assert.equal(T.tap([50, 0, 50], 0), null);
  const U = createThings({}); up(U, CHIME); run(U, 4); const c = U.physics.bodies.find((q) => q.parts[0].of === 'copper'); assert.equal(U.tap([c.p[0], 0, c.p[2] - 0.5], 0, -0.1).of, 'copper');
});
ok('chimes ring in the gusts by themselves, and in still air do not', () => {
  const rings = (wind) => { const T = createThings({ wind }), t = up(T, CHIME); run(T, 10); const n = run(T, 30).filter((e) => e.type === 'knock' && e.x.some((x) => x?.of === 'copper')).length; assert.equal(t.broke, 0); return n; }; assert.ok(rings([2.6, 0, 4.2]) > 5); assert.equal(rings([0, 0, 0]), 0);
});
ok('a lantern lights nothing it hangs on and stays lit; lit on purpose, it burns', () => {
  const T = createThings({}), t = up(T, LANTERN); run(T, 120); assert.deepEqual(T.flames().map((f) => f.x.of), ['wax']); assert.equal(T.how(t), 'standing');
  const U = createThings({}), u = up(U, LANTERN); run(U, 4); U.kindle(u); run(U, 120); assert.ok(U.flames().some((f) => f.x.of === 'oak') || u.broke > 0, 'it burns');
});
ok('a post drawn standing alone is given a foot; a standing stone is not', () => {
  const T = createThings({}), t = up(T, 'a flagpole\npine pole 0 0 0 0 5 0 .05'); assert.ok(t.design.pieces.length > 1); run(T, 6); assert.equal(T.how(t), 'standing'); assert.equal(up(createThings({}), 'a stone\ngranite box 0 1.5 0 .3 3 .3').design.pieces.length, 1);
});
ok('its AI is told, last of all, to build there; and the page hears what it has begun', () => {
  assert.match(BUILD_HINT('Ann'), /stream 0/); assert.doesNotMatch(BUILD_HINT('Ann', 'On the Moon'), /stream 0/); assert.match(BUILD_LAST('Ann'), /<<build/);
  const got = [], b = buildBegun((n) => got.push(n)); for (const c of ['There. <<bu', 'ild: a little ', 'bridge\noak', ' log 0\n<<build: b\n']) b(c); assert.deepEqual(got, ['a little bridge']);
  const s = readFileSync(new URL('../server.mjs', import.meta.url), 'utf8'); assert.equal(s.split('BUILD_LAST(user.username)').length - 1, 2);
});
console.log(`build-sound: ${passed} checks passed`);
