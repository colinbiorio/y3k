// many buildings: a street, a harbour, a castle, asked for at once and laid over the land (things.js lay), how many can stand, and how they are kept
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BUILD_HINT, buildFrom, parseBuild } from '../src/build.mjs';
import { createThings, MOST } from '../src/game/things/things.js';
import { loadThings, saveThings, THINGS_KEY } from '../src/game/things/kept.js';
import { THERE_HINT, thereFrom, thereOf } from '../src/there.mjs';
let passed = 0; const ok = (name, f) => { f(); passed += 1; console.log('  ✓ ' + name); };
const read = (text) => buildFrom(parseBuild(text));
const COTTAGE = 'pine box 0 .05 0 4 .1 4\npine box -1.95 1.3 0 .1 2.4 4\npine box 1.95 1.3 0 .1 2.4 4\npine box 0 1.3 -1.95 3.8 2.4 .1\npine box 0 2.55 0 4.2 .1 4.2';
// a beach that goes down toward +x: the sea begins at x 40
const beach = (x, z) => 2.4 - 0.06 * x + 0.1 * Math.sin(z * 0.2), ground = (floor = beach, more = {}) => createThings({ site: 'farm', here: { g: 9.81, air: 1.225, burns: true }, floor, sea: 0, wind: [0, 0, 0], ...more });
const run = (T, s) => { for (let i = 0; i < s * 60; i++) T.step(1 / 60); }, main = (T, t) => T.bodies(t).reduce((a, b) => (b.m > a.m ? b : a));
const put = (T, b, at = { p: [0, 2.4, 0], yaw: 0 }) => T.lay([b.build, ...(b.more || [])], at).map((j) => T.build(j.design, j.at)), store = (most = Infinity) => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { if (String(v).length > most) throw new Error('QuotaExceededError'); m.set(k, String(v)); }, removeItem: (k) => m.delete(k) }; };

ok('several kinds are read from one answer, each with the places it stands in, and believed only as far as the lists go', () => {
  const b = read(`Here. <<build: a cottage\ntoward the water\nstand -8 -14 90\nstand 8 -14 -90\n${COTTAGE}\n>> <<build: a well\nstand 0 -20\ngranite log 0 0 0 0 .8 0 .7 hollow .2\n>>`);
  assert.deepEqual(b.build.stands, [[-8, -14, 90], [8, -14, -90]]); assert.equal(b.build.toward, 'water'); assert.equal(b.more.length, 1); assert.deepEqual(b.more[0].stands, [[0, -20, 0]]); assert.deepEqual(read(JSON.stringify(b)), null); assert.deepEqual(buildFrom(b), b);
  const wild = buildFrom({ build: { ...b.build, stands: [[1e9, 0, 0], 'x', [1], ...Array(90).fill([1, 1, 1])] }, more: Array(40).fill(b.build) }); assert.ok(wild.build.stands.length <= 24 && wild.build.stands.every((s) => Math.abs(s[0]) <= 120)); assert.ok(wild.more.length <= 5);
  assert.equal(read('<<build: a chair\noak box 0 .45 0 .5 .05 .5\n>>').more, undefined);
});
ok('kinds written first and their places after, under the same names, are one', () => {
  const b = read(`<<build: a cottage\n${COTTAGE}\n>> <<build: a tower\nlimestone log 0 0 0 0 9 0 2\n>> <<build: a tower\nstand 0 -30\nstand 20 -30\n>> <<build: a cottage\nstand 9 -9\n>>`);
  assert.equal(b.build.name, 'a cottage'); assert.deepEqual(b.build.stands, [[9, -9, 0]]); assert.equal(b.more.length, 1); assert.equal(b.more[0].stands.length, 2);
});
ok('a street down to the water: each house on its own ground, facing the street, the whole of it toward the sea, and all of it stands', () => {
  const T = ground(), b = read(`<<build: a cottage\ntoward the water\nstand -6 -8 90\nstand 6 -8 -90\nstand -6 -17 90\nstand 6 -17 -90\nstand -6 -26 90\n${COTTAGE}\n>>`), up = put(T, b); assert.ok(up.every((r) => r.did === 'up')); run(T, 12);
  assert.ok(T.list.every((t) => T.how(t) === 'standing'), T.list.map((t) => T.how(t)).join()); assert.deepEqual(T.list.map((t) => t.name), [1, 2, 3, 4, 5].map((n) => `a cottage ${n}`));
  const at = T.list.map((t) => main(T, t).p); assert.ok(at[4][0] > at[0][0] + 12, 'it runs toward the water'); assert.ok(at[0][1] - at[4][1] > 0.6, 'each on its own ground'); assert.ok(T.physics.bodies.every((x) => x.asleep));
});
ok('a pier stands in the water with its near end on the sand, its posts cut to the bed, and a boat floats beyond it', () => {
  const T = ground(), b = read('<<build: a pier\ntoward the water\nstand 0 -30\npine box 0 1.1 0 3 .12 24\npine log -1.3 -3 -12 -1.3 1.05 -12 .15 times 5 0 0 6\npine log 1.3 -3 -12 1.3 1.05 -12 .15 times 5 0 0 6\n>> <<build: a boat\non water\nstand 5 -50\npine box 0 .3 0 1.4 .6 3.4 hollow .04\n>>'), up = put(T, b); assert.ok(up.every((r) => r.did === 'up')); run(T, 12);
  const [pier, boat] = T.list, m = main(T, pier), deck = m.p[1]; assert.equal(T.how(pier), 'standing'); assert.equal(pier.broke, 0); assert.equal(T.how(boat), 'floating'); assert.ok(deck > 0.2 && deck < 1.4, String(deck));
  const deep = m.at.map((o) => o.lo - beach(o.p[0], o.p[2])).filter((v) => v < 0.1); assert.ok(deep.length >= 10, 'every post reaches the bed'); const near = Math.min(...m.at.map((o) => o.p[0])); assert.ok(beach(near, 0) > -0.1 && beach(near, 0) < 1, 'one can walk on from the sand: ' + beach(near, 0));
});
ok('a long wall is as long as it was drawn', () => { const b = read('<<build: a wall\nlimestone box 0 3 0 35 6 1.5\n>>'); assert.equal(b.build.pieces[0].n[3], 35); });
ok('sixty cottages stand, asleep, at next to no cost, and all of one name are taken down with a word', () => {
  const T = ground(() => 2), b = read(`<<build: a cottage\n${[...Array(20)].map((_, i) => `stand ${(i % 5) * 9 - 18} ${-8 - Math.floor(i / 5) * 9}`).join('\n')}\n${COTTAGE}\n>>`); for (const x of [0, 60, 120]) assert.ok(put(T, b, { p: [x, 2, 0], yaw: 0 }).every((r) => r.did === 'up'));
  run(T, 10); assert.equal(T.list.length, 60); assert.ok(T.physics.bodies.every((x) => x.asleep)); assert.ok(T.list.every((t) => T.how(t) === 'standing')); assert.ok(T.mark()); const was = T.mark(); run(T, 1); assert.equal(T.mark(), was);
  const kept = JSON.parse(JSON.stringify(T.keep())), T2 = ground(() => 2, { kept }); assert.equal(T2.list.length, 60); run(T2, 0.2); assert.ok(T2.physics.bodies.every((x) => x.asleep), 'they come back at rest'); assert.ok(T2.list.every((t) => T2.how(t) === 'standing'));
  assert.equal(T.allNamed('all cottages').length, 60); assert.equal(T.allNamed('the cottage'), null); assert.equal(T.allNamed('everything'), null); assert.ok(MOST >= 100);
});
ok('a browser with no room says so and keeps what it had; what cannot be read is laid aside, not written over', () => {
  const T = ground(() => 2); put(T, read(`<<build: a cottage\n${COTTAGE}\n>>`)); run(T, 6); const l = T.keep(), s = store(JSON.stringify({ a: l }).length + 40);
  assert.equal(saveThings(s, 'a', l), true); assert.equal(saveThings(s, 'a', [...l, ...l, ...l]), false); assert.equal(loadThings(s, 'a').length, 1);
  const torn = store(); torn.setItem(THINGS_KEY, '{"a":[{"site"'); assert.equal(saveThings(torn, 'a', l), true); assert.equal(torn.getItem(THINGS_KEY + '.unread'), '{"a":[{"site"'); assert.equal(loadThings(torn, 'a').length, 1);
});
ok('a thing this page cannot read, and one kept before today, are not lost', () => {
  const T = ground(() => 2); put(T, read(`<<build: a cottage\n${COTTAGE}\n>>`)); run(T, 8); const [k] = JSON.parse(JSON.stringify(T.keep())), later = { site: 'farm', design: { name: 'of a later day', pieces: 'elsewhere' } }; for (const b of k.bodies) delete b.z;
  const T2 = ground(() => 2, { kept: [k, later] }); assert.equal(T2.list.length, 1); run(T2, 6); assert.equal(T2.how(T2.list[0]), 'standing'); assert.deepEqual(T2.keep().at(-1), later);
});
ok('its AI is told how, how many things stand here, and which way the water lies', () => {
  const h = BUILD_HINT('Ann'); for (const w of ['MORE THAN ONE BUILDING', 'stand 9 -20 90', 'toward the water', 'all cottages']) assert.ok(h.includes(w), w);
  const t = thereFrom(thereOf({ place: 'island', p: [0, 0, 0], yaw: 0, stands: 31, shore: { m: 44, way: 1 } })), said = THERE_HINT('Ann', t); assert.ok(said.includes('31 things are built here')); assert.ok(said.includes('to the left, 44 m off')); assert.equal(thereFrom({ place: 'island', stands: 'x', shore: { m: 'x', way: 'constructor' } }).shore, undefined);
});
ok('the page puts them up one after another, and says when it cannot keep them', () => { const v = readFileSync(new URL('../src/game/view.js', import.meta.url), 'utf8'); assert.ok(v.includes('laying(dt);')); assert.ok(v.includes('no room left to keep')); assert.ok(v.includes("on(window, 'pagehide', away)")); });
console.log(`big: ${passed} passed`);
