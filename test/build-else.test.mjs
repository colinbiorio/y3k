// WHAT A NEWCOMER ASKS FOR, AND BUILDING ON THE MOON AND MARS (2026-12-25; src/build.mjs, src/game/things/; GAME.md "Fifty
// things asked for", "Building on the Moon and Mars").
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readBuild, BUILD_HINT, HIGH } from '../src/build.mjs';
import { createThings } from '../src/game/things/things.js';
import { straighten, wake } from '../src/game/things/physics.js';
import { siteName, siteOf } from '../src/game/space/site.mjs';
import { THERE_HINT, thereFrom, thereOf } from '../src/there.mjs';
let passed = 0;
const ok = (name, fn) => { fn(); passed++; console.log(`  ✓ ${name}`); };
const run = (T, s, person = null) => { const got = []; for (let i = 0; i < s * 60; i++) { T.step(1 / 60, person, {}); got.push(...T.events.splice(0)); } return got; };
const land = (o = {}) => createThings({ floor: () => 0, ...o }), up = (T, d) => { const r = T.build(readBuild(d), { p: [0, 0, 0], yaw: 0 }); assert.equal(r.did, 'up', d.slice(0, 20)); return r.t; };
const FIRE = 'a campfire\nloose\nthatch ball 0 .1 0 .14 lit\npine log -.35 .03 -.05 .35 .03 -.05 .02 times 3 0 .045 .05\npine log -.4 .05 .16 .4 .05 .16 .05 times 2 0 0 -.32\npine log -.16 .16 -.4 -.16 .16 .4 .05 times 2 .32 0 0';
const MILL = 'a mill\nbrick log 0 0 0 0 6 0 1.8 1.3\nturning about z at 0 5 2.1\niron log 0 5 1 0 5 2.4 .1\npine beam 0 1 2.1 0 9 2.1 .15 .1\npine beam -4 5 2.1 4 5 2.1 .15 .1\ncanvas box .75 7 2.1 1.4 3.2 .02 20 0 0\ncanvas box -.75 3 2.1 1.4 3.2 .02 -20 0 0\ncanvas box 2.4 4.3 2.1 3.2 1.4 .02 0 20 0\ncanvas box -2.4 5.7 2.1 3.2 1.4 .02 0 -20 0';
const BRIDGE = 'a footbridge\nsandstone wedge 0 .425 -2.5 1.4 .85 2\nsandstone wedge 0 .425 -11.5 1.4 .85 2 180\noak post -.6 0 -3.5 -.6 .75 -3.5 .15 .15 times 5 0 0 -1.75\noak post .6 0 -3.5 .6 .75 -3.5 .15 .15 times 5 0 0 -1.75\noak beam -.6 .6 -3.5 .6 .6 -3.5 .1 .1 times 5 0 0 -1.75\noak beam -.6 .75 -3.5 -.6 .75 -10.5 .12 .12\noak beam .6 .75 -3.5 .6 .75 -10.5 .12 .12\npine plank -.7 .83 -3.6 .7 .83 -3.6 .2 .04 times 34 0 0 -.205';
const HERE = { moon: { ...siteOf(siteName('sol', 'moon', 0.7, 23.5)), burns: false }, mars: { ...siteOf(siteName('sol', 'mars', -4.6, 137.4)), burns: false } };

console.log('build-else:');
ok('a cymbal is as thin as things are here, a tower may be tall, and a thing without a name says what it is of', () => {
  const d = readBuild('a cymbal\nbronze log 0 1 0 0 1.01 0 .25'); assert.equal(d.pieces.length, 1); assert.ok(Math.abs(d.pieces[0].n[4] - d.pieces[0].n[1] - 0.02) < 2e-3);
  assert.equal(readBuild('x\noak log 0 0 0 0 0 0 .1'), null); assert.equal(readBuild('a mast\nsteel log 0 0 0 0 35 0 .3').pieces[0].n[4], 35); assert.equal(readBuild('a mast\nsteel log 0 0 0 0 900 0 .3').pieces[0].n[4], HIGH);
  assert.equal(readBuild('aluminium log 0 0 0 0 4 0 .5\noak ball 0 5 0 1').name, 'a thing of aluminium');
});
ok('the rims of a water wheel turn with its paddles, and a cart’s wheels by themselves', () => {
  const d = readBuild('a water wheel\nturning about x at 0 1.5 0\noak wheel -.5 1.5 0 -.4 1.5 0 1.2\noak wheel .4 1.5 0 .5 1.5 0 1.2\noak box 0 2.6 0 .9 .5 .05\noak wheel 0 1.5 2 .1 1.5 2 .3');
  assert.deepEqual(d.pieces.map((p) => !!p.wheel), [false, false, false, true]); assert.deepEqual(d.pieces.slice(0, 3).map((p) => p.turn), [1, 1, 1]);
});
ok('a rung drawn a hand off is moved up to its ladder; what is loose, and what is far, stays', () => {
  const L = 'a ladder\npine log -.4 0 0 -.4 3 0 .04 times 2 .8 0 0\npine log -.4 1 0 .4 1 0 .03\npine log -.4 2 .2 .4 2 .2 .03\npine log -.4 2.5 2 .4 2.5 2 .03', a = readBuild(L).pieces, b = straighten(a);
  assert.ok(b[3].n[2] < 0.1 && b[3].n[5] < 0.1); assert.deepEqual(b[4].n, a[4].n); assert.deepEqual(straighten(readBuild(L.replace('0.2 .4 2 .2 .03', '')).pieces)[0].n, a[0].n);
  const T = land(), t = up(T, L.split('\n').slice(0, 4).join('\n')); assert.equal(T.bodies(t).length, 1);
});
ok('each foot bears its own: a bridge between two ramps of stone stands with no joint opened', () => {
  const T = land(), t = up(T, BRIDGE), e = run(T, 6); assert.equal(e.filter((x) => x.type === 'broke').length, 0); assert.equal(T.how(t), 'standing'); assert.ok(T.bodies(t)[0].load < 0.7);
});
ok('a swing hangs from its ropes and holds; a joint far too weak still lets go', () => {
  const T = land(), t = up(T, 'a swing\noak log -1.6 0 -.8 -1.5 2.9 0 .07\noak log -1.6 0 .8 -1.5 2.9 0 .07\noak log 1.6 0 -.8 1.5 2.9 0 .07\noak log 1.6 0 .8 1.5 2.9 0 .07\noak log -1.8 2.95 0 1.8 2.95 0 .08\nrope log -.35 2.9 0 -.35 .55 0 .015\nrope log .35 2.9 0 .35 .55 0 .015\noak box 0 .52 0 .9 .05 .3'); assert.equal(run(T, 6).filter((x) => x.type === 'broke').length, 0); assert.equal(T.how(t), 'standing');
  const S = land(); up(S, 'a shelf of stone\ngranite box 0 1.5 0 .3 3 .3\ngranite box 2.6 2.9 0 5 .8 .8\nsnow box .12 2.6 0 .1 .1 .1'); const W = land(); up(W, 'a wall\nsnow box 0 1 0 .2 2 .2\nlead box 1.05 1.5 0 2 .5 .5'); assert.ok(run(W, 5).some((x) => x.type === 'broke'));
});
ok('cloth over a frame throws back whoever comes down on it, less each time; a floor of wood does not', () => {
  const tops = (of) => { const T = land(), t = up(T, `a trampoline\nsteel log -1.5 0 -1.5 -1.5 .7 -1.5 .03 times 2 3 0 0\nsteel log -1.5 0 1.5 -1.5 .7 1.5 .03 times 2 3 0 0\nsteel log -1.5 .7 -1.5 1.5 .7 -1.5 .03 times 2 0 0 3\nsteel log -1.5 .7 -1.5 -1.5 .7 1.5 .03 times 2 3 0 0\n${of} box 0 .71 0 3 .02 3`); run(T, 3); const b = T.bodies(t)[0], me = { p: [b.p[0], 2, b.p[2]], v: [0, 0, 0], yaw: 0, grounded: false }, got = []; let was = 0;
    for (let i = 0; i < 300; i++) { me.was = [...me.p]; if (!me.grounded) { me.v[1] -= 9.81 / 60; me.p[1] += me.v[1] / 60; } const f = T.solve(me, 0).floor; if (me.p[1] <= f && me.v[1] <= 0) { me.p[1] = f; me.v[1] = 0; me.grounded = true; T.solve(me, 0); } T.step(1 / 60, me, {}); if (me.v[1] < 0 && was > 0) got.push(me.p[1]); was = me.v[1]; } return got; };
  const c = tops('canvas'); assert.ok(c.length > 2 && c[0] > 1.2 && c[0] < 2 && c[1] < c[0], c.join()); assert.equal(tops('oak').length, 0);
});
ok('what is smooth and steep is slid down, and a wooden ramp is stood on', () => {
  const slid = (of) => { const T = land(), t = up(T, `a slide\noak box 0 1.4 -2.4 1.4 2.8 .6\n${of} beam 0 2.85 -2.2 0 .2 3 1.2 .06`); run(T, 3); const b = T.bodies(t)[0], i = b.parts.findIndex((x) => x.of === of && x.d.form === 'beam'), o = b.at[i], me = { p: [o.p[0], 3.5, o.p[2]], v: [0, 0, 0], yaw: 0, grounded: true }; me.was = [...me.p]; me.p[1] = T.solve(me, 0).floor; const y0 = me.p[1]; for (let k = 0; k < 90; k++) { me.was = [...me.p]; me.p[1] = T.solve(me, 0).floor; T.step(1 / 60, me, {}); } return y0 - me.p[1]; };
  assert.ok(slid('steel') > 0.7); assert.ok(Math.abs(slid('pine')) < 0.05);
});
ok('on the Moon a thing weighs a sixth, nothing burns, and a mill stands still; on Mars nothing burns either', () => {
  assert.ok(HERE.moon.air === 0 && HERE.moon.g < 1.7 && HERE.mars.air > 0 && HERE.mars.air < 0.03);
  for (const [k, wind] of [['moon', [0, 0, 0]], ['mars', [3.7, 0, 6]]]) {
    const T = land({ here: HERE[k], wind, sea: null }), t = up(T, FIRE); run(T, 4); assert.equal(T.physics.fire.lit, 0, k); assert.equal(T.kindle(t), false); T.physics.heat([0, 0.1, 0], 3, 400); run(T, 4); assert.equal(T.physics.fire.lit, 0, k);
    const M = land({ here: HERE[k], wind, sea: null }); up(M, MILL); run(M, 12); assert.ok(M.physics.hinges.every((h) => Math.hypot(...h.B.w) < 0.02), k);
  }
  const E = land({ wind: [2.6, 0, 4.2] }); up(E, FIRE); run(E, 4); assert.ok(E.physics.fire.lit > 0);
  // it falls as slowly as things do there: 2 m in 1.57 s, and not in 0.64
  const T = land({ here: HERE.moon }), t = up(T, 'a ball\nloose\noak ball 0 .3 0 .3'); run(T, 2); const b = T.bodies(t)[0]; b.p[1] += 2; wake(b); run(T, 0.8); assert.ok(b.p[1] > 1.6); run(T, 1.2); assert.ok(b.p[1] < 0.5);
});
ok('its AI is told so, only where it is so, and what a newcomer’s words mean', () => {
  const on = (body) => THERE_HINT('Ann', thereFrom(thereOf({ place: 'earth', light: 'pale', body: 'human', doing: 'stand', high: 0, beside: true, at: 'beside', near: [], folk: 0, bots: 0, p: [0, 0, 0], yaw: 0, spot: body ? { lat: 1, lon: 23, body, day: 'day', up: 0 } : { lat: 46, lon: 8, is: 'grass', up: 500 } })));
  assert.match(on('moon'), /nothing burns, no wind turns a sail/); assert.match(on('mars'), /feeds no flame/); assert.doesNotMatch(on(null), /nothing burns/);
  assert.match(BUILD_HINT('Ann'), /build it with <<build>>/); assert.match(BUILD_HINT('Ann'), /surprise me/);
  const v = readFileSync(new URL('../src/game/view.js', import.meta.url), 'utf8'); assert.match(v, /burns: false/); assert.match(v, /no air, no sound/);
});
console.log(`build-else: ${passed} checks passed`);
