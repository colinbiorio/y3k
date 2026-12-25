// machines that do a job: gears, cords over pulleys, a windlass and its catch, a pin, a clock (src/game/things/gear.js, rope.js; src/build.mjs)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BUILD_HINT, buildFrom, parseBuild } from '../src/build.mjs';
import { createThings } from '../src/game/things/things.js';
import { spinOf } from '../src/game/things/hinge.js';
import { hourAt } from '../src/there.mjs';
let passed = 0; const ok = (name, f) => { f(); passed += 1; console.log('  ✓ ' + name); };
// each as a real Claude wrote it when it was asked
const CLOCK = `<<build: a grandfather clock
turning about z at 0 1.5 0 called pendulum
iron log 0 1.5 -0.12 0 1.5 0.02 0.01
iron log 0 1.5 0 0 0.5 0 0.006
bronze log 0 0.5 -0.015 0 0.5 0.015 0.09
turning about z at 0 1.6 0 called seconds wheel
iron log 0 1.6 -0.12 0 1.6 0.01 0.006
iron log 0 1.6 -0.01 0 1.6 0.01 0.05
turning about z at 0 1.85 0 called minute hand
iron log 0 1.85 -0.12 0 1.85 0 0.005
iron beam 0 1.85 -0.02 0 2.0 -0.02 0.02 0.01
turning about z at 0 1.85 0 called hour hand
iron log 0 1.85 -0.12 0 1.85 -0.055 0.012
iron beam 0 1.85 -0.065 0 1.95 -0.065 0.03 0.01
turning about z at 0.23 1.7 0 called drum
iron log 0.23 1.7 -0.12 0.23 1.7 0.03 0.006
oak log 0.23 1.7 -0.02 0.23 1.7 0.02 0.04
fixed
granite box 0 0.05 0.05 0.8 0.1 0.4
walnut box 0.325 1.125 0 0.05 2.05 0.3
walnut box -0.325 1.125 0 0.05 2.05 0.3
walnut box 0 1.125 -0.125 0.6 2.05 0.05
walnut box 0 2.175 0 0.75 0.05 0.3
bronze ball 0 2.25 0 0.05
lead log 0.23 1.28 0 0.23 1.4 0 0.06
escapement seconds wheel to pendulum 30
train seconds wheel to minute hand 60
train minute hand to hour hand 12
train minute hand to drum 4
cord 0.23 1.4 0 winds 0.23 1.7 0
>>`;
const CRANE = `<<build: a stone crane
oak log 1.3 .3 -1 1.3 1.5 -1 .03
turning about x at 0 .9 -1 called handle
iron log -0.9 .9 -1 1.5 .9 -1 .03
iron gear .4 .9 -1 .5 .9 -1 .1 teeth 10
oak log 1.3 .3 -1 1.3 1.5 -1 .03
oak log 1.3 .9 -1.6 1.3 .9 -.4 .03
turning about x at 0 1.4 -1 called drum
iron log -0.9 1.4 -1 .9 1.4 -1 .03
oak log -.35 1.4 -1 .35 1.4 -1 .05
oak gear .4 1.4 -1 .5 1.4 -1 .4 teeth 40
fixed
oak beam -0.9 .15 -2.1 -0.9 .15 2.0 .3 .3
oak beam 0.9 .15 -2.1 0.9 .15 2.0 .3 .3
oak beam -1.05 .15 -1 1.05 .15 -1 .3 .3
oak beam -1.05 .15 -2.1 1.05 .15 -2.1 .3 .3
oak post -0.9 .3 -1 -0.9 4.3 -1 .3 .3
oak post 0.9 .3 -1 0.9 4.3 -1 .3 .3
oak beam -1.05 4.15 -1 1.05 4.15 -1 .3 .3
oak beam -0.9 4.45 -1.7 -0.9 4.45 2.8 .3 .3
oak beam 0.9 4.45 -1.7 0.9 4.45 2.8 .3 .3
oak beam -0.9 2.4 -.9 -0.9 4.3 1.8 .2 .2
oak beam 0.9 2.4 -.9 0.9 4.3 1.8 .2 .2
oak beam -0.9 4.3 -1.65 -0.9 .3 -2.1 .15 .15
oak beam 0.9 4.3 -1.65 0.9 .3 -2.1 .15 .15
granite box 0 .55 -2.1 1.6 .5 .6
iron log -0.9 4.45 2.5 0.9 4.45 2.5 .03
iron pulley -.12 4.45 2.5 .12 4.45 2.5 .2
granite box 0 .2 2.5 .4 .4 .4 loose
ratchet drum
cord 0 .4 2.5 over 0 4.45 2.5 winds 0 1.4 -1
>>`;
const GATE = `<<build: a rope gate
turning about y at -0.99 0 0 called gate
oak box -0.015 0.25 0 1.97 0.12 0.06
oak box -0.015 0.85 0 1.97 0.1 0.06
oak box -0.015 1.45 0 1.97 0.12 0.06
oak box -0.9 0.85 0.04 0.1 1.3 0.05 times 5 0.45 0 0
fixed
oak beam -1.12 0 0 -1.12 2.4 0 0.24 0.24
oak beam 1.12 0 0 1.12 2.4 0 0.24 0.24
oak beam -1.12 2.4 0 1.12 2.4 0 0.24 0.2
oak beam -1.12 0.1 -1.3 -1.12 1.9 0 0.1 0.1
oak beam 1.12 0.1 -1.3 1.12 1.9 0 0.1 0.1
cord 0.9 1.0 0.08 to hand 8
>>`;
const WELL = `<<build: a well with a bucket
limestone box -0.7 0.45 0 0.4 0.9 1.8
limestone box 0.7 0.45 0 0.4 0.9 1.8
limestone box 0 0.45 -0.7 1.0 0.9 0.4
limestone box 0 0.45 0.7 1.0 0.9 0.4
oak beam -0.7 0.9 0 -0.7 1.9 0 0.12 0.12
oak beam 0.7 0.9 0 0.7 1.9 0 0.12 0.12
turning about x at 0 1.5 0 called drum
oak log -0.72 1.5 0 1.35 1.5 0 0.04
oak log -0.4 1.5 0 0.4 1.5 0 0.1
oak log 1.3 1.0 0 1.3 2.0 0 0.03
oak log 1.3 1.5 -0.5 1.3 1.5 0.5 0.03
fixed
oak log 0 0.05 0 0 0.35 0 0.15 hollow 0.015 loose
cord 0 0.37 0 winds 0 1.5 0
ratchet drum
>>`;
const THROWER = `<<build: a catapult
pin arm
stop arm 85
turning about x at 0 3 0 called arm
oak beam 0 0.69 -2.76 0 3.64 0.77 0.2 0.2
lead box 0 3.64 0.77 0.33 0.33 0.33
iron log -0.8 3 0 0.8 3 0 0.05
pine box 0 0.85 -2.95 0.5 0.06 0.5
pine box 0 1.0 -2.68 0.5 0.24 0.04
pine box -0.23 1.0 -2.95 0.04 0.24 0.5
pine box 0.23 1.0 -2.95 0.04 0.24 0.5
granite ball 0 0.98 -2.95 0.1 loose
fixed
oak box -0.8 2 0.4 0.2 4 1.0
oak box 0.8 2 0.4 0.2 4 1.0
oak box -0.8 0.1 0 0.2 0.2 4.6
oak box 0.8 0.1 0 0.2 0.2 4.6
oak box 0 0.1 -2.2 1.4 0.2 0.2
oak box 0 0.1 2.2 1.4 0.2 0.2
oak beam -0.8 0.2 -2.0 -0.8 3.3 0 0.12 0.12
oak beam 0.8 0.2 -2.0 0.8 3.3 0 0.12 0.12
oak beam -0.8 0.2 2.0 -0.8 3.2 0.8 0.12 0.12
oak beam 0.8 0.2 2.0 0.8 3.2 0.8 0.12 0.12
oak box 0 1.95 0.75 1.4 0.2 0.2
rubber box 0 2.1 0.75 1.4 0.1 0.2
>>`;
const read = (text) => buildFrom(parseBuild(text)).build, ground = (more = {}) => { const T = createThings({ site: 'farm', here: { g: 9.81, air: 1.225, burns: true }, floor: () => 0, sea: null, wind: [0, 0, 0], ...more }); return T; };
const run = (T, s, p, h, f) => { for (let i = 0; i < s * 60; i++) { T.step(1 / 60, p, h); f?.(T.events.splice(0)); } };
const up = (text, set) => { const T = ground(); set?.(T); const r = T.build(read(text), { p: [0, 0, 0], yaw: Math.PI, spot: [0, -14, 0] }); assert.equal(r.did, 'up'); run(T, 5); assert.notEqual(T.how(r.t), 'fallen'); return { T, t: r.t, P: T.physics }; };
const part = (T, t, name) => T.bodies(t).find((b) => b.parts.some((x) => x.d.turn && t.design.turns[x.d.turn - 1].name === name)), hinge = (P, b) => P.hinges.find((h) => h.B === b), loose = (T, t) => T.bodies(t).find((b) => b.parts.some((x) => x.d.loose));
const stand = (b, take) => { for (let a = 0; a < 6.3; a += 0.2) for (const R of [0.6, 1, 1.4, 2, 2.8]) { const p = [b.p[0] + Math.sin(a) * R, 0, b.p[2] + Math.cos(a) * R]; if (take(p)) return { p, v: [0, 0, 0], yaw: 0, grounded: true }; } assert.fail('nowhere to stand'); };

ok('the words of a machine are read, believed only as far as they go, and come back the same', () => {
  const c = read(CLOCK); assert.equal(c.works.length, 4); assert.equal(c.turns.length, 5); assert.deepEqual(buildFrom({ build: c }).build, c);
  const w = read(WELL); assert.equal(w.works.length, 1); assert.equal(w.cords.length, 1); assert.ok(buildFrom({ build: { ...c, works: Array(99).fill(c.works[0]) } }).build.works.length <= 12); assert.ok(!(buildFrom({ build: { ...c, works: ['x', null, { do: 'launch' }] } }).build.works || []).length);
  assert.match(BUILD_HINT('Ann'), /A MACHINE does its work/);
});
ok('two gears turn one another, the small one faster, the other way, tooth in gap', () => {
  const { T, t, P } = up(CRANE), h = hinge(P, part(T, t, 'handle')), d = hinge(P, part(T, t, 'drum')), me = stand(h.B, (p) => T.takeWheel(p)); let far = 0, n = 0;
  run(T, 6, me, { paddle: [0, 1], yaw: 0 }, () => { const a = spinOf(h), b = spinOf(d); if (Math.abs(b) > 0.05) { n += 1; far = Math.max(far, Math.abs(a / b + 4)); } }); assert.ok(n > 60, 'it turned'); assert.ok(far < 0.05, String(far));
  assert.ok(T.bodies(t).some((b) => b.parts.some((x) => x.cog)), 'its teeth are drawn');
});
ok('a crane lifts what nobody could, holds it when the bars are let go, and lets it down', () => {
  const { T, t, P } = up(CRANE), s = loose(T, t), y = s.p[1], me = stand(hinge(P, part(T, t, 'handle')).B, (p) => T.takeWheel(p)); assert.ok(s.m > 150);
  run(T, 8, me, { paddle: [0, 1], yaw: 0 }); const top = s.p[1]; assert.ok(top > y + 0.15, String(top - y)); T.letWheel?.(); T.paddle(false); run(T, 6); assert.ok(s.p[1] > top - 0.06, 'the catch holds'); assert.equal(T.how(t) === 'fallen', false);
});
ok('a well: the bucket comes up, stops at the top without a wrench, stays, and goes down again', () => {
  const { T, t, P } = up(WELL), s = loose(T, t), me = stand(part(T, t, 'drum'), (p) => T.takeWheel(p)); const y = s.p[1]; run(T, 8, me, { paddle: [0, 1], yaw: 0 }); assert.ok(s.p[1] > y + 0.5); assert.ok(P.cords[0].l > 0.15); assert.equal(t.broke || 0, 0);
  const top = s.p[1]; run(T, 2, me, { paddle: [0, 0], yaw: 0 }); assert.ok(s.p[1] > top - 0.08); run(T, 3, me, { paddle: [0, -1], yaw: 0 }); assert.ok(s.p[1] < top - 0.4);
});
ok('a gate opens by its rope, and stays where it is left', () => {
  const { T, t, P } = up(GATE), g = part(T, t, 'gate'), c = T.cords().find((x) => x), q = c.b || c.pts.at(-1), me = { p: [q[0], 0, q[2] + 0.5], v: [0, 0, 0], yaw: 0, grounded: true }, turned = () => Math.abs(Math.atan2(g.R[2], g.R[0]) - from), from = Math.atan2(g.R[2], g.R[0]);
  assert.ok(T.takeRope(me.p)); for (let i = 0; i < 200; i++) { me.p[2] += 0.02; run(T, 1 / 60, me, {}); } assert.ok(turned() > 0.5, String(turned())); T.letLine(); const at = turned(); run(T, 3); assert.ok(Math.abs(turned() - at) < 0.3); assert.equal(T.how(t), 'standing'); assert.equal(P.cords.length, 1);
});
ok('a catapult waits for its pin, throws its stone, stands afterwards, and is kept as it is', () => {
  const { T, t, P } = up(THROWER), s = loose(T, t), was = [...s.p], pin = P.links.find((l) => l.do === 'pin'); run(T, 5); assert.ok(Math.hypot(...s.p.map((v, i) => v - was[i])) < 0.05, 'it waits');
  const me = stand(pin.a, (p) => T.pinNear(p)); T.pullPin(me.p); let hi = 0; run(T, 8, { ...me, p: [40, 0, 40] }, {}, () => { hi = Math.max(hi, s.p[1]); }); assert.ok(hi > 4, 'high ' + hi); assert.ok(Math.hypot(s.p[0] - was[0], s.p[2] - was[2]) > 5); assert.equal(T.how(t), 'standing');
  const T2 = ground({ kept: JSON.parse(JSON.stringify(T.keep())) }); run(T2, 1); assert.ok(T2.physics.links.find((l) => l.do === 'pin').out, 'the pin is still out');
});
ok('a clock keeps time from its weight and its pendulum, and is set to the hour as it goes up', () => {
  const { T, t, P } = up(CLOCK, (T) => { T.clock = () => 16.5; }), e = P.links.find((l) => l.do === 'escapement'), m = P.links.find((l) => l.do === 'train' && l.n === 60), n = e.beat, a = m.tb; let ticks = 0;
  const hand = (name) => { const b = part(T, t, name), w = b.R; return ((Math.atan2(w[1], w[4]) / (2 * Math.PI) * 12) % 12 + 12) % 12; }; assert.ok(Math.abs(hand('hour hand') - 4.5) < 0.05, String(hand('hour hand')));
  run(T, 120, null, null, (es) => { ticks += es.filter((x) => x.type === 'tick').length; }); const beats = e.beat - n; assert.ok(beats > 117 && beats < 126, 'beats in two minutes: ' + beats); assert.ok(ticks >= beats - 1); const went = Math.abs(m.tb - a) / (2 * Math.PI) * 60; assert.ok(Math.abs(went - 2) < 0.12, 'the minute hand went ' + went); assert.ok(Math.abs(e.tb) < 0.3);
});
ok('the hour is the sun\'s own where one stands', () => { const h = hourAt(0); assert.ok(h >= 0 && h < 24); assert.ok(Math.abs(((hourAt(150) - h + 24) % 24) - 10) < 0.01); assert.match(readFileSync(new URL('../src/game/view.js', import.meta.url), 'utf8'), /things\.clock = /); });
console.log(`machines: ${passed} passed`);
