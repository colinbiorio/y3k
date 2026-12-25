// WHAT TURNS, BENDS AND BURNS (2026-12-25; src/build.mjs, src/game/things/hinge.js, bend.js, fire.js; GAME.md "What turns, bends
// and burns"), and what a person may take hold of.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readBuild, cleanBuild, parseBuild, buildFrom, BUILD_HINT, MATTER, MAX_TURNS } from '../src/build.mjs';
import { createThings } from '../src/game/things/things.js';
import { spinOf } from '../src/game/things/hinge.js';
import { scrubTags } from '../src/tags.mjs';
let passed = 0;
const ok = (name, fn) => { fn(); passed++; console.log(`  ✓ ${name}`); };
const run = (T, s, hz = 60, person = null, hands = {}) => { const got = []; for (let i = 0; i < s * hz; i++) { T.step(1 / hz, person, hands); got.push(...T.events.splice(0)); } return got; };
const land = (o = {}) => createThings({ floor: () => 0, ...o }), up = (T, d) => { const r = T.build(readBuild(d), { p: [0, 0, 0], yaw: 0 }); assert.equal(r.did, 'up', d.slice(0, 20)); return r.t; };
const CART = 'a cart\noak box 0 .62 0 1.1 .06 2\noak beam -.62 .5 -.7 .62 .5 -.7 .1 .1 times 2 0 0 1.4\noak wheel -.72 .5 -.7 -.62 .5 -.7 .45 times 2 1.34 0 0\noak wheel -.72 .5 .7 -.62 .5 .7 .45 times 2 1.34 0 0';
const HUT = 'a hut\noak post -1.5 0 -1.5 -1.5 2.2 -1.5 .16 .16 times 2 3 0 0\noak post -1.5 0 1.5 -1.5 2.2 1.5 .16 .16 times 2 3 0 0\npine beam -1.8 2.3 -1.5 1.8 2.3 -1.5 .2 .2 times 2 0 0 3\nthatch box 0 2.55 0 3.8 .3 3.8\npine box 0 1.1 -1.5 2.8 2.2 .06';
const FIRE = 'a campfire\nloose\ngranite ball .55 .08 0 .1\nthatch ball 0 .1 0 .14 lit\npine log -.35 .03 -.05 .35 .03 -.05 .02 times 3 0 .045 .05\npine log -.4 .05 .16 .4 .05 .16 .05 times 2 0 0 -.32\npine log -.16 .16 -.4 -.16 .16 .4 .05 times 2 .32 0 0\npine log -.4 .27 .14 .4 .27 .14 .05 times 2 0 0 -.28';
const MILL = 'a mill\nbrick log 0 0 0 0 6 0 1.8 1.3\nturning about z at 0 5 2.1\niron log 0 5 1 0 5 2.4 .1\npine beam 0 1 2.1 0 9 2.1 .15 .1\npine beam -4 5 2.1 4 5 2.1 .15 .1\ncanvas box .75 7 2.1 1.4 3.2 .02 20 0 0\ncanvas box -.75 3 2.1 1.4 3.2 .02 -20 0 0\ncanvas box 2.4 4.3 2.1 3.2 1.4 .02 0 20 0\ncanvas box -2.4 5.7 2.1 3.2 1.4 .02 0 -20 0';
const main = (T, t) => T.bodies(t).reduce((a, b) => (b.m > a.m ? b : a));

console.log('build-more:');
ok('a wheel, a part that turns, and what is lit are read, and believed only as far as the lists go', () => {
  const d = readBuild(MILL); assert.equal(d.turns.length, 1); assert.deepEqual(d.turns[0], { way: 'z', at: [0, 5, 2.1] }); assert.equal(d.pieces[0].turn, undefined); assert.equal(d.pieces[3].turn, 1);
  assert.equal(readBuild(CART).pieces.filter((p) => p.wheel).length, 4); assert.equal(readBuild(FIRE).pieces.filter((p) => p.lit).length, 1);
  assert.deepEqual(cleanBuild(JSON.parse(JSON.stringify(d))).turns, d.turns);
  const bad = cleanBuild({ ...d, turns: [{ way: 'constructor', at: ['x', NaN, 1e99] }], pieces: d.pieces.map((p) => ({ ...p, turn: 99, lit: 'yes' })) }); assert.ok(bad.pieces.every((p) => !(p.turn > 1) && p.lit !== 'yes')); land().build(bad, { p: [0, 0, 0], yaw: 0 });
  assert.ok((cleanBuild({ ...d, turns: Array(500).fill(d.turns[0]) }).turns || []).length <= MAX_TURNS);
  assert.deepEqual(parseBuild('There. <<kindle: the bonfire>>'), { kindle: 'the bonfire' }); assert.deepEqual(buildFrom({ douse: 'the bonfire' }), { douse: 'the bonfire' }); assert.equal(scrubTags('There. <<kindle: the bonfire>>').trim(), 'There.');
  const t0 = performance.now(); parseBuild('<<kindle:'.repeat(20000)); readBuild('x\nturning about y at ' + '1 '.repeat(50000)); assert.ok(performance.now() - t0 < 400);
});
ok('its AI is told how, and told the angles as they are read (about y, x, z)', () => {
  for (const s of ['wheel', 'turning about y at', '"fixed"', '"lit"', '<<kindle:', '<<douse:', 'degrees about y, x, z', 'the one up its arm ends 20 0 0', 'right 0 20 0']) assert.ok(BUILD_HINT.includes ? BUILD_HINT.includes(s) : BUILD_HINT('Ann').includes(s), s);
});
ok('a cart stands, rolls when pushed and slows, and rolls down a slope by itself', () => {
  const T = land(), t = up(T, CART); run(T, 3); const b = main(T, t); assert.equal(T.how(t), 'standing'); assert.equal(T.physics.hinges.length, 4);
  for (const k of T.bodies(t)) { k.v = [0, 0, 2]; k.asleep = false; } run(T, 1); const v = b.v[2]; run(T, 2); assert.ok(v > 1.2 && b.v[2] < v - 0.2, `${v} ${b.v[2]}`); assert.equal(t.broke, 0);
  const D = land({ floor: (x, z) => -0.07 * z }), s = up(D, CART), z = main(D, s).p[2]; run(D, 5); assert.ok(main(D, s).p[2] > z + 1);
});
ok('the wind turns a mill, whichever way its builder faced, and a mill in still air does not go round', () => {
  const round = (wind) => { const T = land({ wind }), t = up(T, MILL); let a = 0; for (let i = 0; i < 2100; i++) { T.step(1 / 60); const h = T.physics.hinges[0]; if (h.A) a += spinOf(h) / 60; } assert.equal(t.broke, 0); return Math.abs(a); };
  const blown = round([2.6, 0, 4.2]), still = round([0, 0, 0]); assert.ok(blown > 6.3, `blown ${blown}`); assert.ok(still < 2, `still ${still}`);
});
ok('legs reach down to ground that is not level, and it is so when it is kept and come back to', () => {
  for (const floor of [(x, z) => -0.6 * z, (x, z) => Math.sin(x * 1.3) * 0.4 + Math.cos(z * 0.9) * 0.5]) { const T = land({ floor }), t = up(T, HUT); run(T, 5); assert.equal(t.broke, 0); assert.equal(T.how(t), 'standing'); const U = land({ floor, kept: T.keep() }); run(U, 2); assert.equal(U.how(U.list[0]), 'standing'); }
});
ok('a thing is not built round a tree that stands there, and posts set in a steep hillside hold', () => {
  const tree = { x: 0, z: 3.4, r: 0.3 }, T = land({ trunks: (x, z) => (Math.hypot(x - tree.x, z - tree.z) < 2.5 ? [tree] : []) }), t = up(T, HUT), b = main(T, t); assert.ok(Math.max(Math.abs(b.p[0] - tree.x), Math.abs(b.p[2] - tree.z)) > 1.9);
  const H = land({ floor: (x, z) => -0.95 * z }), h = up(H, HUT), p = [...main(H, h).p]; run(H, 6); assert.ok(Math.hypot(...main(H, h).p.map((v, i) => v - p[i])) < 0.15, 'it slid'); assert.equal(h.broke, 0);
});
ok('what is light is carried, what has wheels is pulled, and what is too heavy stays', () => {
  const pull = (d) => { const T = land(), t = up(T, d); run(T, 2); const b = main(T, t), z = b.p[2], me = { p: [b.p[0], 0, 0], v: [0, 0, 0], yaw: 0, grounded: true }; while (!T.reach(me.p) && me.p[2] < 5) me.p[2] += 0.05; const h = T.grab(me.p); assert.ok(h); for (let i = 0; i < 300; i++) { me.was = [...me.p]; me.p[2] -= 1.6 / 60; T.solve(me, 0); T.step(1 / 60, me, { push: [0, -1], yaw: Math.PI }); } assert.equal(t.broke, 0); return [h.carry, z - main(T, t).p[2]]; };
  const [c0, stool] = pull('a stool\noak box 0 .45 0 .4 .05 .4\noak post -.15 0 -.15 -.15 .45 -.15 .05 .05 times 2 .3 0 0\noak post -.15 0 .15 -.15 .45 .15 .05 .05 times 2 .3 0 0'); assert.ok(c0 && stool > 4);
  const [c1, cart] = pull(CART); assert.ok(!c1 && cart > 1.5, String(cart)); const [c2, stone] = pull('a stone\ngranite box 0 .5 0 1 1 1'); assert.ok(!c2 && stone < 0.05);
});
ok('a plank gives under a person as its stuff and thickness say, and one too thin snaps in two', () => {
  const on = (of, th) => { const T = land(), t = up(T, `a plank\noak box -2 .3 0 .3 .6 .6\noak box 2 .3 0 .3 .6 .6\n${of} plank -2 ${0.6 + th / 2} 0 2 ${0.6 + th / 2} 0 .3 ${th}`); run(T, 3); const b = T.bodies(t).find((b) => b.parts.some((x) => x.of === of && x.slim)), i = b.parts.findLastIndex((x) => x.slim), c = b.at[i].p, me = { p: [c[0], c[1] + 0.05, c[2]], v: [0, 0, 0], yaw: 0, grounded: true }; let first = null, low = 9; const seen = [];
    for (let k = 0; k < 180; k++) { me.was = [...me.p]; me.p[1] = T.solve(me, 0).floor; first ??= me.p[1]; low = Math.min(low, me.p[1]); T.step(1 / 60, me, {}); seen.push(...T.events.splice(0)); } return { gave: first - low, snapped: seen.some((e) => e.snap) }; };
  const oak = on('oak', 0.05), steel = on('steel', 0.03), balsa = on('balsa', 0.03); assert.ok(!oak.snapped && oak.gave > 0.01 && oak.gave < 0.12, JSON.stringify(oak)); assert.ok(!steel.snapped && steel.gave < oak.gave); assert.ok(balsa.snapped);
});
ok('a log alone goes out; a fire laid well burns on, also when it is come back to; stone does not burn', () => {
  const T = land(), t = up(T, 'a log\npine log -.5 .1 0 .5 .1 0 .1 lit'); run(T, 240, 30); assert.equal(T.how(t) === 'burning', false); assert.ok(T.at(t.id));
  const F = land(), f = up(F, FIRE); run(F, 480, 30); assert.equal(F.how(f), 'burning'); const kept = land({ kept: F.keep() }); run(kept, 2); assert.equal(kept.how(kept.list[0]), 'burning'); assert.ok(F.bodies(f).some((b) => b.parts[0].of === 'granite'));
  const S = land(), s = up(S, 'a stone\ngranite box 0 .5 0 1 1 1'); run(S, 2); assert.ok(!S.kindle(s)); assert.ok(Object.values(MATTER).every((m) => !m.burn || (m.burn[0] > 0 && m.burn[1] > 0)));
});
ok('a hut set alight burns down, and can be put out', () => {
  const T = land(), t = up(T, HUT); run(T, 2); const kg = () => T.bodies(t).reduce((n, b) => n + b.m, 0), was = kg(); assert.ok(T.kindle(t)); run(T, 30, 30); assert.equal(T.how(t), 'burning'); assert.ok(T.flames().length); assert.ok(T.douse(t)); run(T, 5, 30); assert.equal(T.flames().length, 0); const mid = kg(); assert.ok(mid < was);
  assert.ok(!T.kindle(t) && T.wet(t), 'just put out, it is wet'); run(T, 25, 30); assert.ok(T.kindle(t)); run(T, 420, 30); assert.ok(kg() < was * 0.6, String(kg()));
});
ok('nothing here asks a server or spends: the flames are drawn by arithmetic, by the one light there already is', () => {
  const s = readFileSync(new URL('../src/game/things/fire-art.js', import.meta.url), 'utf8'); assert.ok(!/fetch\(|PointLight|TextureLoader/.test(s));
});
console.log(`build-more: ${passed} checks passed`);
