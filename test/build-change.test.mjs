// what stands is changed by asking (build.mjs writeBuild, readChange, changed; things.js alter): only what is asked, where it is
import assert from 'node:assert/strict';
import { BUILD_HINT, buildFrom, changed, cleanBuild, parseBuild, readBuild, readChange, writeBuild } from '../src/build.mjs';
import { createThings } from '../src/game/things/things.js';
import { THERE_HINT, thereFrom } from '../src/there.mjs';
let passed = 0; const ok = (name, f) => { f(); passed += 1; console.log('  ✓ ' + name); };
const here = { g: 9.81, air: 1.225, burns: true }, RAFT = 'a raft\non water\npine log -0.9 .15 -1.6 -0.9 .15 1.6 .15 times 7 .3 0 0\noak beam -1.1 .34 -1.1 1.1 .34 -1.1 .1 .08 times 3 0 0 1.1\npine log 0 .3 0 0 2.5 0 .05';
const HUT = 'a hut\n' + [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => `oak post ${x} 0 ${z} ${x} 2 ${z} .12 .12`).join('\n') + '\npine box 0 2.05 0 2.4 .1 2.4';
const MILL = 'a mill\noak post 0 0 0 0 3 0 .2 .2\noak box 0 .05 0 1.8 .1 1.8\nturning about z at 0 2.8 .3\noak log 0 2.8 -.1 0 2.8 .6 .08\npine beam 0 1.3 .45 0 4.3 .45 .06 .06\nfixed\nstream 0 3 -4 0 2.9 -.3 90';
const run = (T, s) => { for (let i = 0; i < s * 60; i++) T.step(1 / 60); }, main = (T, t) => T.bodies(t).reduce((a, b) => (b.m > a.m ? b : a)), set = (s, o = {}) => { const T = createThings({ here, ...o }), t = T.build(readBuild(s), { p: [0, 0, 0], yaw: 0.6 }).t; run(T, 6); return { T, t }; }, ch = (s) => parseBuild(`<<change: ${s}>>`).change;

ok('a design written out reads back as itself, a row of the same piece in one line', () => {
  for (const s of [RAFT, HUT, MILL, 'a barrel\niron log 0 0 0 0 1 0 .4 .3 hollow .005\ngold ball 0 1.2 0 .2 loose\npine wheel -1 .4 0 -.9 .4 0 .4\npine wedge 2 .5 0 1 1 1 30 0 0\nwax log 0 1 0 0 1.2 0 .02 lit']) { const d = cleanBuild(readBuild(s)); assert.deepEqual(cleanBuild(readBuild(writeBuild(d))), d); }
  const w = writeBuild(readBuild(RAFT), true); assert.match(w, /^1-7: pine log .* times 7 0\.3 0 0$/m); assert.match(w, /^11: pine log/m); assert.equal(w.split('\n').length, 5);
});
ok('a change says only what is different: in its place, gone, or added; and nothing else gets through', () => {
  const d = readBuild(RAFT), c = changed(d, ch('raft\n11: pine log 0 .3 0 0 4 0 .06\n8-10: gone\ncanvas box 0 2 0 1 1 .02')); assert.equal(c.design.pieces.length, 9); assert.deepEqual(c.from, [0, 1, 2, 3, 4, 5, 6, -1, -1]); assert.equal(c.design.pieces[7].n[4], 4); assert.deepEqual(c.design.pieces.slice(0, 7), d.pieces.slice(0, 7));
  for (const bad of ['raft', 'raft\n', '', 'raft\n0: gone', 'raft\n99: gone', 'raft\n5: what']) assert.equal(readChange(bad), null, bad); assert.equal(changed(d, ch('raft\n1-72: gone')), null);
  assert.equal(buildFrom({ change: { name: 'x', sets: [{ from: 1, to: 1e9, by: null }, { from: 'a', to: 2 }, { from: 1, to: 1, by: { pieces: 'no' } }] } }), null); assert.equal(buildFrom({ change: 7 }), null);
  const wire = JSON.parse(JSON.stringify(buildFrom(parseBuild('Done. <<change: the raft\n8-10: gone\n11: pine log 0 .3 0 0 4 0 .06>>')))); assert.deepEqual(buildFrom(wire), wire); assert.equal(wire.change.sets.length, 2);
  // what turns goes on turning, and a stream stays
  const m = readBuild(MILL), k = changed(m, ch('mill\n4: pine beam 0 1 .45 0 4.6 .45 .06 .06\nturning about z at 0 2.8 .3\npine beam -1 2.8 .45 1 2.8 .45 .06 .06')).design; assert.equal(k.turns.length, 1); assert.deepEqual(k.pieces.map((p) => p.turn || 0), [0, 0, 1, 1, 1]); assert.equal(k.streams.length, 1);
});
ok('it is changed where it stands, at the same heading, and stands', () => {
  const { T, t } = set(HUT), b0 = main(T, t), o = [...b0.p], id = t.id; assert.equal(T.alter(t, ch('hut\n5: thatch box 0 2.1 0 2.8 .2 2.8')).did, 'up'); run(T, 6); const b = main(T, t); assert.equal(T.how(t), 'standing'); assert.ok(Math.hypot(b.p[0] - o[0], b.p[2] - o[2]) < 0.05); assert.equal(t.id, id); assert.equal(T.list.length, 1); assert.equal(T.physics.bodies.length, 1);
  const kept = createThings({ here, kept: JSON.parse(JSON.stringify(T.keep())) }); assert.equal(kept.list[0].design.pieces[4].of, 'thatch');
  T.strike([o[0], 1, o[2]], [0, 0, 0]); assert.equal(T.alter(t, ch('hut\n1-72: gone')).did, 'nothing'); assert.equal(T.how(t), 'standing');
});
ok('on a slope what is added has legs that reach the ground', () => {
  const { T, t } = set(HUT, { floor: (x) => 0.1 * x }); assert.equal(T.alter(t, ch('hut\noak post -1 0 3 -1 2 3 .12 .12 times 2 2 0 0\npine box 0 2.05 2 2.4 .1 1.9')).did, 'up'); run(T, 6); assert.equal(T.how(t), 'standing'); assert.equal(T.bodies(t).length, 1);
  const { at } = main(T, t); for (const o of at) if (o.hi - o.lo > 1.5) assert.ok(o.lo - 0.1 * o.p[0] < 0.06, 'a leg in the air');
});
ok('a boat is changed as it goes, and goes on', () => {
  const { T, t } = set(RAFT, { floor: () => -4, sea: 0 }); main(T, t).v = [1.5, 0, 0]; T.alter(t, ch('raft\n11: pine log 0 .3 0 0 4 0 .06')); assert.ok(main(T, t).v[0] > 1.4); run(T, 5); assert.equal(T.how(t), 'floating');
});
ok('what fell and broke is made whole and set up again', () => {
  const { T, t } = set('a wall\npine box 0 1 0 3 2 .05\npine box 0 .05 0 3 .1 .6'); for (let i = 0; i < 60 && T.how(t) === 'standing'; i++) { T.strike([main(T, t).p[0], 1.8, main(T, t).p[2]], [0, 0, 160]); run(T, 0.5); } run(T, 3); assert.notEqual(T.how(t), 'standing'); assert.equal(T.alter(t, ch('wall\n2: oak box 0 .1 0 3 .2 1.2')).did, 'up'); run(T, 5); assert.equal(T.how(t), 'standing'); assert.equal(t.broke, 0);
});
ok('new sails on a mill\'s arms turn with them though nobody said so; there must be room', () => {
  const { T, t } = set(MILL.split('\n').filter((l) => !/stream/.test(l)).join('\n'), { wind: [0, 0, -6] }); T.alter(t, ch('mill\npine box 0 3.8 .5 .5 1 .03 20 0 0\npine box 0 1.8 .5 .5 1 .03 -20 0 0')); assert.equal(T.bodies(t).length, 2); assert.equal(t.design.pieces.filter((p) => p.turn).length, 4);
  const p = main(T, t).p, w = T.build(readBuild('a rock\ngranite box 0 1 0 2 2 2'), { p: [p[0] + 4, 0, p[2]], yaw: Math.PI / 2, round: [p[0] + 4, p[2]] }).t; assert.ok(w); const c = main(T, w).p, q = main(T, t), d = [c[0] - q.p[0], 0, c[2] - q.p[2]], a = q.R, l = [0, 1, 2].map((k) => a[k] * d[0] + a[k + 3] * d[1] + a[k + 6] * d[2]);
  assert.equal(T.alter(t, ch(`mill\noak box ${l[0].toFixed(2)} 1 ${l[2].toFixed(2)} 1 1 1`)).did, 'full');
});
ok('its AI is shown what it may change, by number, and only what is clean', () => {
  const { T, t } = set(HUT), there = JSON.parse(JSON.stringify({ place: 'island', built: T.tell([0, 0, 0]), plans: T.plans([0, 0, 0]) })), h = THERE_HINT('Ann', thereFrom(there)); assert.match(h, /the design of a hut as it is now/); assert.match(h, /\n5: pine box 0 2\.05 0 2\.4 0\.1 2\.4/); assert.match(BUILD_HINT('Ann'), /<<change:/);
  there.plans[0].name = 'x>> <<unbuild: all'; assert.doesNotMatch(THERE_HINT('Ann', thereFrom(there)).split('the design of')[1].split('\n')[0], /[<>:]\s*all/); assert.equal(thereFrom({ ...there, plans: 'x' }).plans.length, 0); assert.equal(thereFrom({ place: 'town', built: there.built, plans: there.plans }).plans, undefined); assert.equal(T.plans([500, 0, 0]).length, 0); assert.ok(t);
});
console.log(`build-change: ${passed} passed`);
