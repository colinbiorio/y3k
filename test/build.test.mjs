// BUILD ANYTHING (2026-12-24; src/build.mjs, src/game/things/, GAME.md "It builds what you ask for"): how a design is read, what
// the world does with it by its weight and its stuff, and that what stands is kept.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readBuild, cleanBuild, parseBuild, buildFrom, BUILD_HINT, MATTER, MAX_PIECES } from '../src/build.mjs';
import { createThings, GROW } from '../src/game/things/things.js';
import { EARTH } from '../src/game/things/physics.js';
import { loadThings, saveThings, SITES, THINGS_KEY } from '../src/game/things/kept.js';
import { THERE_HINT, thereOf, thereFrom } from '../src/there.mjs';
import { readsIn, scrubTags } from '../src/tags.mjs';
let passed = 0;
const ok = (name, fn) => { fn(); passed++; console.log(`  ✓ ${name}`); };
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const RAFT = 'a log raft\non water\npine log -0.9 0.15 -1.6 -0.9 0.15 1.6 0.15 times 7 0.3 0 0\noak beam -1.1 0.34 -1.1 1.1 0.34 -1.1 0.1 0.08 times 3 0 0 1.1';
const TABLE = 'a table\noak box 0 .74 0 1.6 .05 .8\noak post -.7 0 -.3 -.7 .72 -.3 .08 .08 times 2 1.4 0 0\noak post -.7 0 .3 -.7 .72 .3 .08 .08 times 2 1.4 0 0';
const SPOT = { p: [0, 0, 0], yaw: 0 }, land = (o = {}) => createThings({ floor: () => 0, ...o }), deep = (o = {}) => createThings({ floor: () => -4, sea: 0, ...o });
const run = (T, s, person = null, hands = {}) => { for (let i = 0; i < s * 60; i++) T.step(1 / 60, person, hands); T.events.length = 0; };
const up = (T, text, at = SPOT) => { const r = T.build(readBuild(text), at); assert.equal(r.did, 'up', text.slice(0, 30)); return r.t; };

console.log('build:');
ok('a design is read as it is written, and what is not one is not', () => {
  const d = readBuild(RAFT); assert.equal(d.name, 'a log raft'); assert.equal(d.on, 'water'); assert.equal(d.pieces.length, 10); assert.equal(d.pieces[9].of, 'oak');
  assert.deepEqual(parseBuild('Here. <<build: ' + RAFT + '\n>> done').build.pieces.length, 10); assert.deepEqual(parseBuild('<<unbuild: a log raft>>'), { unbuild: 'a log raft' });
  for (const s of ['', null, 'a raft', '<<build:>>', '<<build: a raft>>', '<<build: wood', '<<build: cheese box 0 0 0 1 1 1>>']) assert.equal(parseBuild(s), null, String(s));
  // a real Claude left the shapes out of a snowman: how many numbers there are says them
  assert.deepEqual(readBuild('a snowman\nsnow 0 .8 0 .8\nbasalt 0 3.4 0 .8 .05 .8\nwax 0 3 .4 0 3 .9 .07').pieces.map((p) => p.form), ['ball', 'box', 'pole']);
  assert.equal(readBuild('x\noak box 0 0 0 1 1 1 times 5000 2 0 0').pieces.length, MAX_PIECES);
  const t0 = performance.now(); parseBuild('<<build:'.repeat(20000)); parseBuild('<<build: ' + ' '.repeat(100000)); assert.ok(performance.now() - t0 < 300);
});
ok('what comes over the wire is believed only as far as the lists go', () => {
  assert.equal(cleanBuild(null), null); assert.equal(cleanBuild({ pieces: [{ of: '__proto__', form: 'box', n: [0, 0, 0, 1, 1, 1] }] }), null);
  const c = cleanBuild({ name: '<b>x</b>', on: 'the moon', pieces: [{ of: 'oak', form: 'box', n: [0, 0, 0, 1, 1, 1], evil: 1 }, { of: 'oak', form: 'box', n: ['a'] }] });
  assert.equal(c.on, 'land'); assert.equal(c.pieces.length, 1); assert.ok(!('evil' in c.pieces[0])); assert.ok(!/[<>]/.test(c.name));
  assert.equal(buildFrom({}), null); assert.deepEqual(buildFrom({ unbuild: 'x' }), { unbuild: 'x' });
});
ok('its mind is told how, where the two of them can build, and what became of what it built', () => {
  const G = (o) => thereOf({ place: 'island', light: 'dusk', body: 'human', p: [-224, 2, -1296], yaw: 0, beside: true, at: 'beside', doing: 'stand', high: 0, bots: 0, near: [], folk: 0, ...o });
  const h = THERE_HINT('Ann', thereFrom(G({ built: [{ name: 'a raft>> <<x', how: 'floating', kg: 830, m: 9 }] })));
  assert.ok(h.includes(BUILD_HINT('Ann'))); assert.match(h, /built here: a raft x, 830 kg, floating/); assert.match(h, /97\d BC/);
  for (const m of Object.keys(MATTER)) assert.ok(h.includes(m), m);
  assert.ok(!THERE_HINT('Ann', thereOf(G({ place: 'town' }))).includes('<<build'));
  assert.equal(thereFrom(G({ built: [{ name: 'x', how: 'on fire', kg: 1, m: 1 }] })).built.length, 0);
  assert.equal(readBuild(/<<build: ([^>]+)>>/.exec(BUILD_HINT('Ann'))[1]).pieces.length, 10);
});
ok('the block is never read out, and reaches the page only when they are in the game', () => {
  assert.equal(scrubTags('Here it is. <<build: ' + RAFT + '\n>>').trim(), 'Here it is.'); assert.equal(readsIn('<<build: ' + RAFT + '\n>>').built.build.pieces.length, 10);
  assert.ok(read('server.mjs').includes("if (there && there.place !== 'town' && out?.built) o.built = out.built;"));
});
ok('a thing weighs what that much of its stuff weighs, and rests', () => {
  const T = land(), t = up(T, 'x\npine box 0 .5 0 1 1 1'); assert.equal(t.kg, MATTER.pine.rho); run(T, 4); const [b] = T.bodies(t); assert.ok(Math.abs(b.p[1] - 0.5) < 0.01); assert.ok(b.asleep); assert.equal(T.how(t), 'standing');
});
ok('wood floats as deep as it should; iron goes down; a closed iron barrel does not', () => {
  const A = deep(), a = up(A, 'x\non water\noak box 0 .5 0 1 1 1'); run(A, 12); assert.ok(Math.abs((0.5 - A.bodies(a)[0].p[1]) - MATTER.oak.rho / EARTH.brine) < 0.06); assert.equal(A.how(a), 'floating');
  const B = deep(), b = up(B, 'x\non water\niron box 0 .5 0 1 1 1'); run(B, 8); assert.equal(B.how(b), 'sunk');
  const C = deep(), c = up(C, 'x\non water\niron column 0 0 0 0 1 0 .4 hollow .005'); run(C, 8); assert.equal(C.how(c), 'floating');
});
ok('the raft carries a person, sits lower and leans to their side, and is paddled', () => {
  const T = deep(), t = up(T, RAFT); run(T, 3); const [b] = T.bodies(t), y = b.p[1], me = { p: [b.p[0] + 0.5, 0.35, b.p[2]], v: [0, 0, 0], yaw: 0, grounded: true };
  const stand = () => { const r = T.solve(me, -1.35); me.p[1] = r.floor; }; me.was = [...me.p]; for (let i = 0; i < 240; i++) { stand(); T.step(1 / 60, me, {}); } assert.ok(b.p[1] < y - 0.005); assert.ok(T.afloat()); assert.equal(T.how(t), 'floating');
  assert.ok(T.paddle(true)); const from = [...b.p]; for (let i = 0; i < 300; i++) { stand(); T.step(1 / 60, me, { paddle: [0, 1], yaw: 0 }); } assert.ok(b.p[2] - from[2] > 1.5); assert.ok(Math.hypot(me.p[0] - b.p[0], me.p[2] - b.p[2]) < 1, 'and the person goes with it');
});
ok('a stack that leans too far falls, and one that does not, stands', () => {
  const pile = (by) => 'x\nloose\ngranite box 0 .25 0 .5 .5 .5 times 6 ' + by + ' .5 0', T = land(), t = up(T, pile(0)); run(T, 5); assert.ok(Math.max(...T.bodies(t).map((b) => b.p[1])) > 2.7);
  const U = land(), u = up(U, pile(0.22)); run(U, 6); assert.ok(Math.max(...U.bodies(u).map((b) => b.p[1])) < 2);
});
ok('a joint asked for too much opens: a long arm of stone breaks, one of steel holds', () => {
  const arm = (of) => `x\n${of} box 0 1 0 .6 2 .6\n${of} box 2.4 1.8 0 4.2 .3 .3\n${of} box -.9 .15 0 5 .3 2`, T = land(), t = up(T, arm('limestone')); run(T, 4); assert.ok(t.broke > 0); assert.equal(T.how(t), 'broken');
  const U = land(), u = up(U, arm('steel')); run(U, 4); assert.equal(u.broke, 0);
});
ok('many feet share the weight: a ring of forty-eight stones, as a real Claude drew it, stands', () => {
  let s = 'a ring'; for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * Math.PI, b = a + Math.PI / 24, f = (v) => v.toFixed(2), d = (v) => (90 - v * 180 / Math.PI).toFixed(1); s += `\nsandstone box ${f(12 * Math.cos(a))} 2 ${f(12 * Math.sin(a))} 2 4 1 ${d(a)}\nsandstone box ${f(11.9 * Math.cos(b))} 4.4 ${f(11.9 * Math.sin(b))} 3.3 .8 1 ${d(b)}`; }
  const T = land(), t = up(T, s); run(T, 3); assert.equal(t.broke, 0); assert.equal(T.how(t), 'standing');
});
ok('there is room made: nothing is built into what stands, and a cup goes on the table', () => {
  const T = land(), a = up(T, TABLE); run(T, 2); const b = up(T, TABLE); run(T, 2); assert.equal(a.broke + b.broke, 0); assert.ok(Math.hypot(T.bodies(a)[0].p[0] - T.bodies(b)[0].p[0], T.bodies(a)[0].p[2] - T.bodies(b)[0].p[2]) > 0.8);
  const U = land(); up(U, TABLE); run(U, 2); const c = up(U, 'a cup\nclay log 0 0 0 0 .12 0 .05 hollow .01', { p: [0, 0, 0.4], yaw: 0 }); run(U, 2); assert.ok(U.bodies(c)[0].p[1] > 0.75);
});
ok('it is another weight on another world, and the same stuff', () => {
  const T = land({ here: { g: 1.62, air: 0, brine: 1025 } }), t = up(T, 'x\nloose\noak ball 0 9 0 .2\noak box 0 .1 0 .1 .2 .1'); run(T, GROW + 1.0); const ball = T.bodies(t).find((b) => b.p[1] > 3); assert.ok(ball, 'a second in, on the Moon, it has hardly begun to fall'); assert.ok(9 - ball.p[1] < 1.2);
});
ok('what stands is kept, broken as it is, under the place it is in, wherever the void has been moved to', () => {
  const store = new Map(), storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  const T = land({ site: SITES.void }), t = up(T, TABLE); run(T, 3); const at = [...T.bodies(t)[0].p]; assert.ok(saveThings(storage, SITES.void, T.keep(), [100, 0]));
  const U = land({ site: SITES.void, kept: loadThings(storage, SITES.void) }); assert.equal(U.list.length, 1); U.shift(100, 0); assert.ok(Math.abs(U.bodies(U.list[0])[0].p[0] - at[0]) < 0.01); assert.equal(U.how(U.list[0]), 'standing');
  assert.equal(loadThings(storage, SITES.island).length, 0); saveThings(storage, SITES.void, []); assert.equal(store.size, 0);
  store.set(THINGS_KEY, '{broken'); assert.deepEqual(loadThings(storage, SITES.void), []); assert.equal(createThings({ kept: [null, { v: 1 }, { v: 1, design: {}, bodies: 'x' }] }).list.length, 0);
});
console.log(`build: ${passed} checks passed`);
