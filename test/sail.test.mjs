// a boat goes where it is pointed (things/sail.js): by the shape of its hull and the set of its sail, in the wind there is
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BUILD_HINT, readBuild } from '../src/build.mjs';
import { createThings } from '../src/game/things/things.js';
import { hullOf, SWING, trim } from '../src/game/things/sail.js';
let passed = 0; const ok = (name, f) => { f(); passed += 1; console.log('  ✓ ' + name); };
const here = { g: 9.81, air: 1.225, burns: true };
const HULL = '\non water\npine box 0 .2 0 1.3 .4 4.2 hollow .03\npine wedge 0 .2 2.5 1.3 .4 .8', BOARD = '\noak box 0 -.4 0 .06 .8 1.4', MAST = '\noak log 0 .4 .5 0 4.4 .5 .06', SQUARE = '\ncanvas box 0 2.7 .57 2.6 2.4 .02\npine log -1.3 3.9 .57 1.3 3.9 .57 .03', AFT = '\ncanvas box 0 2.9 -.4 .02 2.6 1.7';
const main = (T, t) => T.bodies(t).reduce((a, b) => (b.m > a.m ? b : a)), clean = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** sail for `s` seconds on a steady course, the wind `deg` round from behind; how fast it went ahead and to the side */
function sail(design, deg, s, W = 6, back = 0) {
  const T = createThings({ floor: () => -8, sea: 0, here }), t = T.build(readBuild(design), { p: [0, 0, 0], yaw: 0 }).t; for (let i = 0; i < 240; i++) T.step(1 / 60);
  let b = main(T, t); const H = hullOf(b), way = () => { const c = H.k; return Math.atan2(b.R[c], b.R[6 + c]); }, yaw = way(), w = yaw + deg * Math.PI / 180; T.physics.wind = [Math.sin(w) * W, 0, Math.cos(w) * W];
  const me = { p: [b.p[0] + 0.3 * Math.cos(yaw), 0.7, b.p[2] - 0.3 * Math.sin(yaw)], v: [0, 0, 0], yaw, grounded: false }, go = (hands) => { me.was = [...me.p]; me.v[1] -= 9.81 / 60; me.p[1] += me.v[1] / 60; const r = T.solve(me, -8); if (me.p[1] <= r.floor) { me.p[1] = r.floor; me.v[1] = 0; me.grounded = true; } T.step(1 / 60, me, hands); };
  for (let i = 0; i < 40; i++) go({}); const helm = T.paddle(true, yaw); const from = [...b.p]; let most = 0;
  for (let i = 0; i < s * 60; i++) { b = main(T, t); go({ yaw, paddle: [Math.max(-1, Math.min(1, clean(way() - yaw) * 4 + b.w[1] * 3)), back] }); most = Math.max(most, Math.acos(Math.min(1, b.R[4])) * 180 / Math.PI); }
  const d = [b.p[0] - from[0], b.p[2] - from[2]]; return { T, t, helm, most, ahead: (d[0] * Math.sin(yaw) + d[1] * Math.cos(yaw)) / s, side: Math.abs(d[0] * Math.cos(yaw) - d[1] * Math.sin(yaw)) / s, says: T.sailing() };
}
ok('the best set of a sail halves the angle between the wind and the way ahead, and there is none straight into the wind', () => {
  const at = (deg) => { const w = deg * Math.PI / 180; return trim([0, 0, 1], [0, 0, 1], [Math.sin(w) * 6, 0, Math.cos(w) * 6]); };
  assert.ok(Math.abs(at(0).at) < 0.1); assert.ok(Math.abs(at(90).at * 180 / Math.PI - 45) < 8); assert.ok(at(60).drive > at(120).drive && at(120).drive > 0); assert.equal(at(180).drive, 0); assert.ok(Math.abs(at(130).at) <= SWING);
});
ok('it sails with the wind, across it and a little toward it, and is held to its course by its board', () => {
  for (const cut of [SQUARE, AFT]) { const go = [0, 90, 130].map((a) => sail('a boat' + HULL + BOARD + MAST + cut, a, 25)); assert.ok(go.every((g) => g.helm)); assert.ok(go[0].ahead > 0.8, String(go[0].ahead)); assert.ok(go[1].ahead > 0.6 && go[1].side < go[1].ahead * 0.3); assert.ok(go[2].ahead > 0.2, String(go[2].ahead)); assert.ok(go.every((g) => g.most < 25 && g.t.broke === 0)); }
  const bare = sail('a boat' + HULL + MAST + SQUARE, 90, 25), board = sail('a boat' + HULL + BOARD + MAST + SQUARE, 90, 25); assert.ok(bare.side > board.side * 1.4, `${bare.side} ${board.side}`);
  assert.ok(sail('a boat' + HULL + BOARD + MAST + SQUARE, 180, 20).ahead < 0, 'straight into the wind it is only blown back');
});
ok('in a gale there is less of the sail up, and it stays upright and whole', () => { const g = sail('a boat' + HULL + BOARD + MAST + SQUARE, 60, 25, 20); assert.ok(g.ahead > 1 && g.ahead < 4, String(g.ahead)); assert.ok(g.most < 30, String(g.most)); assert.equal(g.t.broke, 0); assert.equal(g.T.how(g.t), 'floating'); });
ok('let go, or with nobody at the helm, a sail flies loose and hardly pushes', () => { const go = sail('a boat' + HULL + BOARD + MAST + SQUARE, 45, 20), eased = sail('a boat' + HULL + BOARD + MAST + SQUARE, 45, 20, 6, -1); assert.ok(eased.says.loose); assert.ok(eased.ahead < go.ahead * 0.4, `${eased.ahead} ${go.ahead}`); });
ok('a sail drawn fixed turns about its mast with its yard, the mast is stepped, and a foot that would foul a rail is cut short', () => {
  const up = (s) => { const T = createThings({ floor: () => -8, sea: 0, here }), t = T.build(readBuild(s), { p: [0, 0, 0], yaw: 0 }).t; return { T, t, of: t.design.pieces }; };
  const a = up('a boat' + HULL + MAST + SQUARE); assert.equal(a.t.design.turns.length, 1); assert.deepEqual(a.of.filter((p) => p.turn).map((p) => p.of), ['canvas', 'pine']); assert.equal(a.of.length, 6); assert.equal(a.T.bodies(a.t).length, 2);
  const r = up('a ship' + HULL + MAST + '\noak beam -.6 .7 -2 -.6 .7 2 .05 .05 times 2 1.2 0 0\noak beam -.6 .4 0 -.6 .7 0 .05 .05 times 2 1.2 0 0\ncanvas box 0 1.9 .5 2.6 2.6 .02'), s = r.of.find((p) => p.of === 'canvas'); assert.ok(s.turn); assert.ok(s.n[1] - s.n[4] / 2 > 0.78); assert.ok(Math.abs(s.n[1] + s.n[4] / 2 - 3.2) < 0.01);
  // on land a cloth between posts is a wall, and stays one
  const T = createThings({ floor: () => 0, here }), t = T.build(readBuild('a screen\noak post -1 0 0 -1 2 0 .1 .1 times 2 2 0 0\noak box 0 .05 0 2.4 .1 1\ncanvas box 0 1.1 0 2 1.7 .02'), { p: [0, 0, 0], yaw: 0 }).t; assert.equal(t.design.turns, undefined);
});
ok('a boat is set afloat, not dropped: it lies where the water bears it from the first', () => { const T = createThings({ floor: () => -8, sea: 0, here }), t = T.build(readBuild('a boat' + HULL + BOARD), { p: [0, 0, 0], yaw: 0 }).t, y = main(T, t).p[1]; for (let i = 0; i < 480; i++) T.step(1 / 60); assert.ok(Math.abs(main(T, t).p[1] - y) < 0.06, String(main(T, t).p[1] - y)); });
ok('its AI is told how a boat that sails is made', () => assert.match(BUILD_HINT('Ann'), /A boat that sails: .*board let down under its middle/));
ok('the key that takes the helm looks where the eye looks: outside a frame there is only K.eye', () => { const V = readFileSync(new URL('../src/game/view.js', import.meta.url), 'utf8'), f = V.slice(V.indexOf('  function boardOrLeave() {')), body = f.slice(0, f.indexOf('\n  }')); assert.match(body, /T\.paddle\(!T\.paddling\(\), K\.eye\.yaw/); assert.doesNotMatch(body, /(?<![\w.])eye\./); });
console.log(`sail: ${passed} passed`);
