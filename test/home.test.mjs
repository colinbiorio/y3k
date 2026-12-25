// a house that is lived in (things/home.js, things/room-light.js): its door, its seats and its bed, a shelf, the light in it, its maker's own place
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BUILD_HINT, changed, cleanBuild, readBuild, readChange, writeBuild } from '../src/build.mjs';
import { DOING } from '../src/there.mjs';
import { createThings } from '../src/game/things/things.js';
import { angleOf } from '../src/game/things/home.js';
import { createRoom } from '../src/game/things/room-light.js';
let passed = 0; const ok = (name, f) => { f(); passed += 1; console.log('  ✓ ' + name); };
const WALL = 'pine box -2.1 1.35 0 .1 2.5 4.2', PANE = 'pine box -2.1 .5 0 .1 .8 4.2\npine box -2.1 2.3 0 .1 .6 4.2\npine box -2.1 1.45 -1.4 .1 1.1 1.4\npine box -2.1 1.45 1.4 .1 1.1 1.4\nglass box -2.1 1.45 0 .02 1.1 1.4';
const HOUSE = `a small house\noak box 0 .05 0 4.4 .1 4.4\n${WALL}\npine box 2.1 1.35 0 .1 2.5 4.2\npine box 0 1.35 -2.1 4.3 2.5 .1\npine box -1.3 1.35 2.1 1.6 2.5 .1\npine box 1.3 1.35 2.1 1.6 2.5 .1\npine box 0 2.4 2.1 1 .4 .1\noak box 0 2.65 0 4.6 .1 4.6\noak box -1.5 .35 -.9 .9 .5 2\ncanvas box -1.5 .66 -1.7 .6 .1 .35\noak box 1.3 .5 -1 .45 .06 .45\noak box 1.3 .3 -1 .3 .4 .3\noak box 1.3 .85 -1.2 .45 .7 .05\noak box 1.9 1.3 .6 .3 .04 1.2\nturning about y at -.48 1.1 2.1\noak box 0 1.14 2.1 .92 2 .05\nfixed\nnook 1 0.1 0.4`;
const at = (design, { floor = () => 2, wind = [0, 0, 0] } = {}) => {
  const T = createThings({ site: 'farm', here: { g: 9.81, air: 1.225, burns: true }, floor, sea: -9, wind }), r = T.build(readBuild(design), { p: [0, 2, 0], yaw: 0 }), me = { p: [0, floor(0, 0), 0], v: [0, 0, 0], yaw: 0, grounded: true }, go = (s, hands = {}) => { for (let i = 0; i < s * 60; i++) T.step(1 / 60, me, { yaw: me.yaw, ...hands }); }; go(4);
  const m = T.bodies(r.t).reduce((a, x) => (x.m > a.m ? x : a)), W = (q) => { const v = q.map((x, k) => x - m.came[k]); return [0, 1, 2].map((i) => m.p[i] + m.R[i * 3] * v[0] + m.R[i * 3 + 1] * v[1] + m.R[i * 3 + 2] * v[2]); }, be = (q, to) => { me.p = W(q); const b = W(to); me.yaw = Math.atan2(b[0] - me.p[0], b[2] - me.p[2]); };
  return { T, t: r.t, me, go, W, be, door: T.physics.hinges[0] };
};

ok('a door opens away from whoever opens it, stays, and shuts again; the wind does not move it', () => {
  const o = at(HOUSE, { wind: [9, 0, 6] }); assert.ok(Math.abs(angleOf(o.door)) < 0.05); o.be([0, 0, 3.2], [0, 0, 0]); assert.equal(o.T.useDoor(o.me.p, o.me.yaw), 'open'); o.go(3); const a = angleOf(o.door); assert.ok(Math.abs(a) > 1.4); o.go(3); assert.ok(Math.abs(angleOf(o.door) - a) < 0.15);
  const leaf = o.door.B.p, mid = o.W([0, 0, 2.1]), out = o.W([0, 0, 3.2]); assert.ok((leaf[0] - mid[0]) * (out[0] - mid[0]) + (leaf[2] - mid[2]) * (out[2] - mid[2]) < 0);
  o.be([0.5, 0.1, 0.7], [0, 0, 3]); assert.equal(o.T.useDoor(o.me.p, o.me.yaw), 'shut'); o.go(3); assert.ok(Math.abs(angleOf(o.door)) < 0.05); assert.equal(o.T.how(o.t), 'standing');
  o.be([0, 0.1, -1], [0, 0, -3]); assert.equal(o.T.useDoor(o.me.p, o.me.yaw), null);
});
ok('walked into, it gives', () => { const o = at(HOUSE); o.be([0, 0, 3], [0, 0, 0]); const f = [Math.sin(o.me.yaw), Math.cos(o.me.yaw)]; for (let i = 0; i < 90; i++) { o.me.was = [...o.me.p]; o.me.p[0] += f[0] * 0.02; o.me.p[2] += f[1] * 0.02; o.T.solve(o.me, 2); o.T.step(1 / 60, o.me, { yaw: o.me.yaw, push: f }); } o.go(2.5); assert.ok(Math.abs(angleOf(o.door)) > 1.2); });
ok('one lies down on a bed, the head at its pillow, sits on a chair with the back to its back, and gets up where one was', () => {
  const o = at(HOUSE); o.be([-0.6, 0.1, -0.9], [-2, 0, -0.9]); const was = [...o.me.p]; assert.equal(o.T.rest(o.me.p, o.me.yaw), 'lie'); o.go(0.5); const foot = o.W([-1.5, 0.6, 0]), f = o.T.resting().face; assert.ok(Math.hypot(o.me.p[0] - foot[0], o.me.p[2] - foot[2]) < 0.3); const pillow = o.W([-1.5, 0, -1.7]); assert.ok((pillow[0] - o.me.p[0]) * -Math.sin(f) + (pillow[2] - o.me.p[2]) * -Math.cos(f) > 1);
  assert.equal(o.T.seated(), undefined); assert.equal(o.T.swing(), null); o.T.rise(o.me); assert.ok(Math.hypot(o.me.p[0] - was[0], o.me.p[2] - was[2]) < 0.05); assert.equal(o.T.resting(), null);
  o.be([1.3, 0.1, -0.1], [1.3, 0, -2]); assert.equal(o.T.rest(o.me.p, o.me.yaw), 'sit'); const g = o.T.resting().face, back = o.W([1.3, 0, -1.2]), seat = o.W([1.3, 0, -1]); assert.ok((seat[0] - back[0]) * Math.sin(g) + (seat[2] - back[2]) * Math.cos(g) > 0.15); o.T.rise(o.me); o.be([0, 0.1, 1.5], [0, 0, 3]); assert.equal(o.T.rest(o.me.p, o.me.yaw), null);
});
ok('what is carried is set down on a shelf, and stands there', () => {
  const o = at(HOUSE), c = o.T.build(readBuild('a cup\noak log 0 0 0 0 .1 0 .05'), { p: o.W([0, 0.1, 4]), yaw: 0 }).t; o.go(3); const b = o.T.bodies(c)[0]; o.me.p = [b.p[0] - 0.5, 2, b.p[2]]; assert.ok(o.T.grab(o.me.p)?.carry); o.be([1.1, 0.1, 0.6], [2, 0, 0.6]); o.go(1); assert.equal(o.T.putDown(o.me.p, o.me.yaw, -0.15), true); o.go(3); const y = o.T.bodies(c)[0].p[1] - o.W([0, 1.32, 0])[1]; assert.ok(y > 0 && y < 0.12, String(y)); assert.equal(o.T.held(), null);
});
ok('a room is as light as its windows and its door let it be', () => {
  const light = (design, open) => { const o = at(design); if (open) { o.be([0, 0, 3.2], [0, 0, 0]); o.T.useDoor(o.me.p, o.me.yaw); o.go(3); } const s = [], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const b of o.T.bodies(o.t)) b.at.forEach((x, i) => { for (const v of x.v) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], v[k]); hi[k] = Math.max(hi[k], v[k]); } if (b.parts[i].of !== 'glass') s.push([x, b.parts[i].thin]); }); const R = createRoom(s, lo, hi); while (!R.step(20)); return [R.at(o.W([0, 1.2, 0])), R.at([lo[0] - 3, 3, lo[2]])]; };
  const [shut, out] = light(HOUSE), [open] = light(HOUSE, true), [pane] = light(HOUSE.replace(WALL, PANE)); assert.equal(out, 1); assert.ok(shut < 0.02, String(shut)); assert.ok(open > 0.08, String(open)); assert.ok(pane > 0.1 && pane < 0.9, String(pane));
});
ok('its maker has a place of its own there: read, kept, changed, and found only by who is at home', () => {
  const d = cleanBuild(readBuild(HOUSE)); assert.deepEqual(d.nook, [1, 0.1, 0.4]); assert.deepEqual(readBuild(writeBuild(d)).nook, d.nook); assert.deepEqual(changed(d, readChange('a small house\nnook 0 0.1 -1')).design.nook, [0, 0.1, -1]); assert.equal(cleanBuild({ ...d, nook: [1, NaN, 2] }).nook, undefined);
  const o = at(HOUSE), n = o.T.nook(o.W([0, 0.1, 0])), w = o.W([1, 0.1, 0.4]); assert.ok(n.every((v, k) => Math.abs(v - w[k]) < 0.01)); assert.equal(o.T.nook(o.W([0, 0, 9])), null);
});
ok('on a slope there are steps up to the door, and on level ground none', () => { const flat = at(HOUSE).t.design.pieces.length, o = at(HOUSE, { floor: (x, z) => 5 + 0.12 * z }), more = o.t.design.pieces.slice(flat); assert.ok(more.length >= 1 && more.every((p) => p.of === 'granite')); assert.equal(o.T.how(o.t), 'standing'); });
ok('a hearth and a lamp in it are not a house on fire', () => { const o = at(HOUSE + '\nwax log 1.9 1.32 .6 1.9 1.47 .6 .02 lit'); o.go(30); assert.equal(o.T.how(o.t), 'standing'); assert.equal(o.T.flames().length, 1); });
ok('its AI is told how, and how its person rests', () => { assert.match(BUILD_HINT('Ann'), /A HOUSE is lived in: Ann opens/); assert.match(BUILD_HINT('Ann'), /"nook /); assert.ok(DOING.sit && DOING.lie); const v = readFileSync(new URL('../src/game/view.js', import.meta.url), 'utf8'); assert.match(v, /T\.useDoor\(p, y\)/); assert.match(v, /body\.lies/); });
console.log(`home: ${passed} passed`);
