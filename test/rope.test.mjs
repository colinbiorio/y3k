// a cord holds two places no further apart than it is long (things/rope.js): a swing, a mooring, a guy, a kite on a line
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BUILD_HINT, changed, cleanBuild, parseBuild, readBuild, writeBuild } from '../src/build.mjs';
import { createThings } from '../src/game/things/things.js';
let passed = 0; const ok = (name, f) => { f(); passed += 1; console.log('  ✓ ' + name); };
const here = { g: 9.81, air: 1.225, burns: true }, at = { p: [0, 0, 0], yaw: 0 }, dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const SWING = 'a swing\noak post -1.5 0 -.9 -1.5 2.8 0 .12 .12 times 2 3 0 0\noak post -1.5 0 .9 -1.5 2.8 0 .12 .12 times 2 3 0 0\noak log -1.7 2.8 0 1.7 2.8 0 .07\npine box 0 .5 0 .6 .04 .3\ncord -.25 2.75 0 to -.25 .52 0 times 2 .5 0 0';
const KITE = 'a kite\nbamboo log 0 0 0 0 1.1 0 .01\nbamboo log -.45 .7 0 .45 .7 0 .01\ncanvas box 0 .6 0 .75 .85 .02\ncord 0 .65 -.3 to hand 40';
const BOAT = 'a boat\non water\npine box 0 .2 0 1.3 .4 4 hollow .03\npine box 0 .8 0 .05 1 1\ncord 0 .4 2 to ground 9';
const run = (T, s, person, hands, each) => { for (let i = 0; i < s * 60; i++) { if (person) T.solve(person, 0); T.step(1 / 60, person || null, hands || {}); each?.(i / 60); } };
const make = (s, o = {}) => { const T = createThings({ here, floor: () => 0, ...o }); return { T, t: T.build(readBuild(s), at).t }; };
const seatOf = (T, t) => T.bodies(t).reduce((a, b) => (b.m < a.m ? b : a)), stand = () => ({ p: [0, 0, 0], was: [0, 0, 0], v: [0, 0, 0], yaw: 0, grounded: true });

ok('a cord is read, repeated, cleaned and written again; a rope that is a piece stays a piece', () => {
  const d = readBuild(SWING + '\ncord 0 1 0 to hand 40\nrope 1 1 1 to ground 6\nrope log 0 0 0 0 1 0 .02'); assert.equal(d.cords.length, 4); assert.deepEqual(d.cords[1].a, [0.25, 2.75, 0]); assert.equal(d.cords[2].to, 'hand'); assert.equal(d.cords[3].to, 'ground'); assert.equal(d.pieces.at(-1).of, 'rope');
  assert.deepEqual(readBuild(writeBuild(cleanBuild(d))).cords, cleanBuild(d).cords); assert.deepEqual(cleanBuild({ ...d, cords: [{ a: [NaN, 0, 0], to: 'hand' }, { a: [0, 0, 0], b: [0, 0, 0] }, null] }).cords, undefined);
});
ok('a change that writes a cord writes them all, and one that writes none keeps them', () => {
  const d = cleanBuild(readBuild(SWING)); assert.equal(changed(d, parseBuild('<<change: a swing\noak box 0 3.2 0 .2 .2 .2>>').change).design.cords.length, 2); assert.equal(changed(d, parseBuild('<<change: a swing\ncord -.25 2.75 0 to -.25 .52 0>>').change).design.cords.length, 1);
});
ok('a swing hangs still by its two cords, each bearing half of it', () => { const { T, t } = make(SWING); run(T, 5); const s = seatOf(T, t), F = T.physics.cords.map((k) => k.F); assert.equal(T.how(t), 'standing'); assert.ok(Math.abs(s.p[1] - 0.5) < 0.05, String(s.p)); for (const f of F) assert.ok(Math.abs(f / (s.m * 9.81 / 2) - 1) < 0.1, String(F)); });
ok('who sits on it is carried, faces across its cords, goes higher as they lean, and never so high that it breaks', () => {
  const { T, t } = make(SWING); run(T, 5); const s = seatOf(T, t), me = { ...stand(), p: [s.p[0], s.hi + 0.01, s.p[2]] }; me.was = [...me.p]; T.solve(me, 0); T.step(1 / 60, me, { yaw: 0 }); assert.ok(T.swing()); assert.ok(T.paddle(true, 0)); assert.ok(Math.abs(Math.sin(T.seated())) < 0.05, String(T.seated()));
  let hi = 0, lo = 9, off = 0; run(T, 40, me, { paddle: [0, 1], yaw: 0 }, () => { hi = Math.max(hi, s.p[1]); lo = Math.min(lo, s.p[1]); off = Math.max(off, Math.hypot(me.p[0] - s.p[0], me.p[2] - s.p[2])); });
  assert.ok(hi > lo + 0.3 && hi < 1.4, `${lo} ${hi}`); assert.ok(off < 0.1, String(off)); assert.equal(t.broke, 0); T.paddle(false); assert.equal(T.seated(), undefined);
});
ok('a moored boat rides downwind of its stake, and no further than its cord', () => { const { T, t } = make(BOAT, { floor: () => -5, sea: 0, wind: [5, 0, 0] }), b = T.bodies(t)[0], x = b.p[0]; run(T, 100); const k = T.physics.cords[0]; assert.ok(b.p[0] > x + 4, String(b.p)); assert.ok(dist(k.xa, k.g) < 9.1, String(dist(k.xa, k.g))); assert.ok(Math.hypot(...b.v) < 0.1); });
ok('on land the stake of a guy stands out from the thing', () => { const { T, t } = make('a mast\npine log 0 0 0 0 3 0 .05\npine box 0 .05 0 .6 .1 .6\npine log 0 2.9 0 1 2.9 0 .03\ncord 1 2.9 0 to ground 4'), k = T.physics.cords[0]; assert.ok(Math.abs(k.g[0] - T.bodies(t)[0].p[0]) > 3, String(k.g)); assert.equal(k.g[1], 0); });
ok('a kite flies in a wind of five metres a second at the end of its line, not in still air, and falls when it is let go', () => {
  for (const [W, up] of [[0, false], [5, true], [9, true]]) { const { T, t } = make(KITE, { wind: [0, 0, W] }), me = stand(); assert.equal(T.line(), t); let far = 0; run(T, 45, me, { yaw: 0 }, () => { const k = T.physics.cords[0]; if (k.xa && T.physics.hand) far = Math.max(far, dist(k.xa, T.physics.hand)); }); const b = T.bodies(t)[0]; assert.ok(b.m < 0.6, String(b.m)); assert.equal(T.how(t) === 'flying', up, `${W} ${T.how(t)}`); if (up) { assert.ok(b.p[1] > 15, String(b.p)); assert.ok(far < 41, String(far)); T.letLine(); run(T, 25, me, {}); assert.ok(b.p[1] < 1, String(b.p)); assert.ok(T.takeLine(t)); } }
});
ok('what is tied stays tied when it is kept, and is gone with the thing', () => { const { T, t } = make(BOAT, { floor: () => -5, sea: 0 }); run(T, 2); const K = createThings({ here, floor: () => -5, sea: 0, kept: JSON.parse(JSON.stringify(T.keep())) }); K.step(1 / 60); assert.equal(K.physics.cords.length, 1); assert.deepEqual(K.physics.cords[0].g.map((v) => Math.round(v)), T.physics.cords[0].g.map((v) => Math.round(v))); T.remove(t); assert.equal(T.physics.cords.length, 0); });
ok('a cloth on sloping ground lies along it, and is not made into a block', () => { const { t } = make('a tent\ncanvas box 0 .01 0 2.4 .02 3\nbamboo log 0 0 1.5 0 1.5 1.5 .025 times 2 0 0 -3\nbamboo log 0 1.5 -1.5 0 1.5 1.5 .02', { floor: (x) => x * 0.12 }); assert.ok(t.kg < 40, String(t.kg)); assert.equal(t.design.pieces[0].n[4], 0.02); assert.ok(Math.abs(Math.abs(t.design.pieces[0].n[8]) - 6.84) < 0.1); });
ok('its AI is told of cords, and the key of a swing and a kite', () => { assert.match(BUILD_HINT('Ann'), /A cord ties two places/); assert.match(BUILD_HINT('Ann'), /to hand 40" to Ann's hand/); const V = readFileSync(new URL('../src/game/view.js', import.meta.url), 'utf8'); assert.match(V, /T\?\.swing\(\)\) \{ paddles = T\.paddle/); assert.match(V, /T\?\.line\(\)\) \{ T\.letLine\(\)/); });
console.log(`rope: ${passed} passed`);
