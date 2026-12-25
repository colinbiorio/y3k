// THE FIRST JOURNEY (2026-12-25; src/game/journey.js, GAME.md "The first journey"): four sleeping lights, each of which takes two.
import assert from 'node:assert/strict';
import { createJourney, LAMPS, KINDS, WORDS, litWords, alongPath, lengthOf, cleanLit, FORGETS } from '../src/game/journey.js';
let passed = 0;
const ok = (name, fn) => { fn(); passed++; console.log(`  ✓ ${name}`); };
const run = (j, s, o) => { const got = []; for (let i = 0; i < s * 60; i++) { j.step(1 / 60, typeof o === 'function' ? o(i / 60) : o); got.push(...j.events.splice(0).map((e) => e.type)); } return got; };
const lamp = (id) => LAMPS.find((l) => l.id === id), join = (j, place, more = {}) => { const [a, b] = j.rings; return run(j, 4, { place, them: [...a], mate: [...b], ...more }); };

console.log('journey:');
ok('every kind of light is there once, in the order they are met, and has its words', () => {
  assert.deepEqual(LAMPS.map((l) => l.kind), KINDS); assert.deepEqual(cleanLit(['watch', 'x', 'first']), ['first', 'watch']); assert.deepEqual(cleanLit('no'), []);
  for (const w of ['far', 'back', 'alone', ...KINDS, 'free', 'sight']) assert.ok(WORDS[w]); for (let n = 1; n <= 4; n++) assert.ok(litWords(LAMPS[n - 1].id, n)); assert.ok(lengthOf(lamp('strand').path) > 50); assert.deepEqual(alongPath([[0, 0], [10, 0]], 4), [4, 0]);
});
ok('the first: nobody wakes it alone; two rings, held together, do, and it opens on the island', () => {
  const j = createJourney(), [x, z] = lamp('first').at; assert.ok(run(j, 9, { place: 'void', them: [0, 0], mate: [1, 0] }).includes('call'));
  assert.ok(run(j, 6, { place: 'void', them: [x, z + 1], mate: null }).includes('alone')); assert.equal(j.lit.length, 0);
  run(j, 0.1, { place: 'void', them: [x, z + 4], mate: [x, z + 5] }); assert.equal(j.rings.length, 2); run(j, 5, { place: 'void', them: [...j.rings[0]], mate: [x, z + 5] }); assert.equal(j.lit.length, 0, 'one ring is not enough');
  const mine = [...j.rings[0]]; assert.ok(join(j, 'void').includes('lit')); assert.deepEqual(j.lit, ['first']);
  assert.ok(!run(j, 1, { place: 'void', them: mine }).includes('through'), 'not under whoever stands in their ring as it wakes');
  // told to walk into it, they do, straight from the ring (it used to ask for three metres first, and nothing happened)
  const go = run(j, 1, (t) => ({ place: 'void', them: [mine[0] + (x - mine[0]) * Math.min(1, t * 1.5), z] })); assert.equal(go.filter((e) => e === 'through').length, 1);
  assert.ok(!run(j, 1, { place: 'void', them: [x, z] }).includes('through'), 'come back to where it stands, they are not sent on again');
  run(j, 0.1, { place: 'void', them: [x, z + 6] }); assert.ok(run(j, 0.1, { place: 'void', them: [x, z] }).includes('through'));
});
ok('a void moved under a body gone far keeps the light where it was', () => { const j = createJourney(); run(j, 0.1, { place: 'void', them: [0, 0], mate: [1, 0] }); j.shift(100, 0); assert.equal(j.where(lamp('first'))[0], lamp('first').at[0] - 100); });
ok('the second goes along the beach only while both keep by it', () => {
  const j = createJourney(['first']), at = () => [...j.where(lamp('strand'))]; run(j, 0.1, { place: 'island', them: at(), mate: at() }); const from = at();
  run(j, 2, () => ({ place: 'island', them: at(), mate: [at()[0] + 20, at()[1]] })); assert.deepEqual(at(), from); run(j, 40, () => ({ place: 'island', them: at(), mate: at() })); assert.deepEqual(j.lit, ['first', 'strand']);
});
ok('the third is guarded: the rings come when the machines are gone, and they lie down if it is left', () => {
  const j = createJourney(['first', 'strand']), [x, z] = lamp('watch').at, o = { place: 'island', them: [x, z + 3], mate: [x, z + 4] };
  assert.ok(run(j, 1, { ...o, foes: 2 }).includes('guard')); assert.ok(j.guarding()); run(j, 5, { ...o, foes: 1 }); assert.equal(j.rings.length, 0);
  assert.ok(run(j, 0.2, { ...o, foes: 1, them: [x, z + FORGETS + 5] }).includes('leave')); run(j, 1, { ...o, foes: 2 }); assert.ok(run(j, 3, { ...o, foes: 0 }).includes('free')); join(j, 'island'); assert.equal(j.lit.length, 3);
});
ok('the last: one on the sand, one on the water, and it wakes only while they are in sight; then it is whole', () => {
  const j = createJourney(['first', 'strand', 'watch']), l = lamp('between'), yaw = Math.atan2(l.there[0] - l.here[0], l.there[1] - l.here[1]), o = { place: 'island', them: [...l.here], mate: [...l.there] };
  run(j, 7, { ...o, yaw: yaw + 1 }); assert.equal(j.lit.length, 3); const got = run(j, 6, { ...o, yaw }); assert.ok(got.includes('whole')); assert.ok(j.whole()); assert.deepEqual(j.tell(), { lit: 4 }); j.again(); assert.equal(j.lit.length, 0);
});
ok('nothing is lost by stopping: what is half held comes back down and waits, and a ship wakes nothing', () => {
  const j = createJourney(), [x, z] = lamp('first').at; run(j, 0.1, { place: 'void', them: [x, z + 4], mate: [x, z + 5] }); const [a, b] = j.rings.map((r) => [...r]);
  run(j, 1.5, { place: 'void', them: a, mate: b }); assert.ok(j.k > 0.3); run(j, 3, { place: 'void', them: [x, z + 6], mate: b }); assert.equal(j.k, 0); run(j, 6, { place: 'void', them: a, mate: b, able: false }); assert.equal(j.lit.length, 0);
});
console.log(`journey: ${passed} checks passed`);
