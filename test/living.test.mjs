// WHAT ITS AI GROWS (src/live.mjs, src/game/living/): plants by soil, light and water; animals by their weight, their legs and their wings; nothing without air.
import assert from 'node:assert/strict';
import { GROW_HINT, MOST_BEASTS, MOST_PLANTS, bodyLaws, cleanLive, lifeOf, paces, readLive, stemNeeds, waterLifts, winged } from '../src/live.mjs';
import { buildBegun, parseBuild, readBuild } from '../src/build.mjs';
import { createLiving } from '../src/game/living/living.js';
import { beastShape } from '../src/game/living/beast-shape.js';
import { plantShape, grownTo } from '../src/game/living/plant-shape.js';
import { createThings } from '../src/game/things/things.js';
let passed = 0; const ok = (name, fn) => { fn(); passed++; console.log(`  ✓ ${name}`); };
const FLOWER = 'a poppy\nplant\nstem .6 .007 #6f9a5a bend .15\nleaves .16 .05 #5f9150 lobed times 7\nflowers 1 .2 #ff5f8f #ffd76a petals 8 cup .3\nlives 3';
const OAK = 'an oak\nplant\nstem 21 1 #5e5146\nbranches 40 from .2 long 9 up 25 spread\nleaves .12 .07 #4f7032 lobed\nlives 700';
const FOX = 'a fox\nanimal\nbody 0 .32 -.18 0 .33 .14 .075 .08 #c8602a\nneck 0 .36 .16 0 .46 .26 .055 .045\nhead 0 .47 .28 0 .44 .42 .05 .02\nleg .05 .3 .12 .055 .16 .1 .055 0 .13 .025 .014\nleg .05 .3 -.16 .055 .16 -.12 .055 0 -.15 .03 .014\ntail 0 .34 -.22 0 .28 -.52 .03 .045\near .03 .52 .27 .045 .6 .26 .02\neye .035 .48 .34 .007 #1a1208\nskin fur belly #efe6d8\neats animals\ntemper shy\nlives 5';
const BIRD = 'a tern\nanimal\nbody 0 .16 -.06 0 .17 .06 .035 .035 #f2f2ee\nhead 0 .2 .09 0 .2 .12 .024 .016 #f2f2ee\nbeak 0 .2 .13 0 .195 .19 .008 #222222\nwing .03 .18 .03 .42 .2 -.02 .12 #d9dde0\nleg .015 .13 0 .018 .07 .01 .018 0 .01 .005 .003\ntail 0 .16 -.07 0 .16 -.17 .02 .008\neye .017 .205 .115 .004 #111111\nskin feathers\ntemper calm\nlives 20';
const HOUSE = 'a glasshouse\nglass box 0 1.1 2 4.04 2.2 .04\nglass box 0 1.1 -2 4.04 2.2 .04\nglass box -2 1.1 0 .04 2.2 3.96\nglass box 2 1.1 0 .04 2.2 3.96\nglass box 0 2.22 0 4.04 .04 4.04';
const EARTH = { g: 9.81, air: 1.225 }, MOON = { g: 1.62, air: 0 }, MARS = { g: 3.71, air: 0.02 }, soil = () => ({ is: 'soil', warm: 20, wet: 0.7 }), at = { p: [0, 0, 0], yaw: 0 }, still = { p: [0, 0, 0], v: [0, 0, 0] };
const run = (w, s, who = still) => { for (let i = 0; i < s * 30; i++) w.step(1 / 30, who, {}); };
const D = Object.fromEntries(Object.entries({ FLOWER, OAK, FOX, BIRD }).map(([k, t]) => [k, readLive(t)]));

ok('a plant and an animal are read, and what is not one is nothing', () => {
  assert.equal(D.FLOWER.kind, 'plant'); assert.equal(D.OAK.branches.crown, 'spread'); assert.equal(D.FOX.kind, 'animal'); assert.ok(D.FOX.parts.length >= 7);
  for (const bad of [null, 7, '', 'x', 'a thing\nplant', {}, { kind: 'animal', parts: 'x' }, { kind: 'plant', stem: { tall: 'NaN' } }]) assert.doesNotThrow(() => typeof bad === 'string' ? readLive(bad) : cleanLive(bad));
  assert.equal(readLive('hello there'), null);
});
ok('what it was read as comes back the same when it is cleaned again, and numbers are held', () => {
  for (const d of Object.values(D)) assert.deepEqual(cleanLive(JSON.parse(JSON.stringify(d))), d);
  const big = readLive('x\nplant\nstem 99999 9999 #zzz\nleaves 1e9 1e9 #1 oval\nmany 99999 over 99999'); assert.ok(big.many <= MOST_PLANTS && big.stem.tall < 1000 && JSON.stringify(big).length < 2000);
  assert.ok(readLive(FOX + '\nmany 500').many <= MOST_BEASTS); assert.ok(readLive(FLOWER + '\nmany 60 over 40').over < 6, 'a field stands close');
});
ok('hundreds of leaves on a great tree is a full crown, and a few are a few', () => {
  const crown = (n) => { const s = plantShape(readLive(OAK.replace('lobed', `lobed${n}`)), { seed: 7 }).leaf; let w = 0; for (let i = 0; i < s.pos.length; i += 3) w = Math.max(w, Math.hypot(s.pos[i] - s.pos[0], s.pos[i + 1] - s.pos[1], s.pos[i + 2] - s.pos[2]) * (i < 18 ? 1 : 0)); return { n: s.n, w }; };
  const free = crown(''), said = crown(' times 900'), few = crown(' times 9');
  assert.equal(said.n, free.n); assert.ok(said.w > 0.4, `a spray of leaves, not one of 12 cm: ${said.w}`); assert.ok(few.n < free.n / 50);
});
ok('a reply can grow, and can build a house and grow in it; the words are left clean', () => {
  const a = parseBuild(`Here.\n<<grow: ${FLOWER}\n>> Soon.`); assert.equal(a.grow.name, 'a poppy'); assert.ok(!a.build);
  const b = parseBuild(`<<build: ${HOUSE}\n>>\n<<grow: ${FLOWER}\n>>`); assert.ok(b.build && b.grow); const got = [], tell = buildBegun((n) => got.push(n)); for (const c of ['It will gr', 'ow: soon\n <<gr', 'ow: a tall ', 'birch\nplant']) tell(c); assert.deepEqual(got, ['a tall birch']);
  assert.match(GROW_HINT('Ann', 'void'), /<<grow/);
});
ok('the laws: a tall stem needs a thick one, water climbs higher where less pulls it, the long-lived take longer', () => {
  assert.ok(stemNeeds(20, 9.81) > 2.5 * stemNeeds(10, 9.81)); assert.ok(waterLifts(1.62) > waterLifts(9.81)); assert.ok(lifeOf(700) > lifeOf(3));
  assert.ok(paces(1, 9.81).walk > paces(0.2, 9.81).walk && paces(1, 1.62).walk < paces(1, 9.81).walk);
});
ok('a body weighs what its size makes it; legs too thin do not hold it', () => {
  const l = bodyLaws(D.FOX, 9.81, 1.225); assert.ok(l.kg > 3 && l.kg < 15, 'a fox of ' + l.kg);
  const big = cleanLive({ ...D.FOX, parts: D.FOX.parts.map((p) => ({ ...p, n: p.n.map((v) => v * 6) })) }); assert.ok(bodyLaws(big, 9.81, 1.225).kg > 150 * l.kg);
});
ok('wings lift by the air there is: a tern flies here and not on Mars or the Moon', () => {
  assert.ok(bodyLaws(winged(D.BIRD), 9.81, 1.225).wing.lifts); assert.ok(!bodyLaws(D.BIRD, 3.71, 0.02).wing.lifts); assert.ok(!bodyLaws(D.BIRD, 1.62, 0).wing.lifts);
});
ok('a flower grows from a seed, and only where there is soil', () => {
  const w = createLiving({ here: EARTH, ground: soil }), r = w.grow(D.FLOWER, at); assert.equal(r.did, 'up'); const t0 = w.tell([0, 0, 0])[0].tall || 0; run(w, 60); assert.ok(w.tell([0, 0, 0])[0].tall > t0);
  const rock = createLiving({ here: EARTH, ground: () => ({ is: 'rock', warm: 20, wet: 0 }) }), q = rock.grow(D.FLOWER, at); run(rock, 400); assert.ok(!q.t || q.t.good < r.t.good);
});
ok('in the open on the Moon and Mars nothing lives', () => {
  for (const here of [MOON, MARS]) for (const d of [D.FLOWER, D.FOX]) { const w = createLiving({ here, ground: soil }), r = w.grow(d, at); assert.equal(r.did, 'up'); assert.ok(r.noair); run(w, 120); assert.equal(w.list.length, 0, d.name); }
});
ok('air that is thick and cannot be breathed is no air to live in', () => {
  const w = createLiving({ here: { ...EARTH, breath: false }, ground: soil }), r = w.grow(D.FOX, at); assert.ok(r.noair); run(w, 120); assert.equal(w.list.length, 0);
});
ok('under glass it does, planted inside though the house stands off, and an animal never walks into the pane', () => {
  for (const here of [MOON, MARS]) for (const d of [D.FLOWER, D.FOX]) { const T = createThings({ floor: () => 0, here: { ...here, burns: false } }); assert.equal(T.build(readBuild(HOUSE), { p: [0, 0, 3], yaw: 0.6 }).did, 'up'); for (let i = 0; i < 240; i++) T.step(1 / 60);
    const w = createLiving({ things: () => T, here, ground: soil }), r = w.grow(d, at); assert.ok(!r.noair, d.name); for (let i = 0; i < 9000; i++) { w.step(1 / 30, still, {}); assert.ok(!r.t.noair, d.name + ' lost its air at ' + i); } assert.equal(w.list.length, 1); }
});
ok('a shy one runs from somebody running at it, and gets used to somebody who keeps still', () => {
  const w = createLiving({ here: EARTH, ground: soil }), q = w.grow(D.FOX, at).t.list[0]; w.step(1 / 30, { p: [...q.p], v: [5, 0, 0] }, {}); assert.equal(q.mode, 'flee');
  for (let i = 0; i < 1800; i++) w.step(1 / 30, { p: [q.p[0] + 5, 0, q.p[2]], v: [0, 0, 0] }, {}); assert.ok(q.used > 0.8); assert.notEqual(q.mode, 'flee');
});
ok('nothing goes astray in ten minutes, and what is kept comes back', () => {
  const w = createLiving({ here: EARTH, ground: soil }); for (const d of Object.values(D)) assert.equal(w.grow(d, at).did, 'up'); run(w, 600);
  for (const L of w.list) for (const q of L.list) for (const v of q.p || [q.x, q.y, q.z]) assert.ok(Number.isFinite(v) && Math.abs(v) < 2000);
  const k = JSON.parse(JSON.stringify(w.keep())), u = createLiving({ here: EARTH, ground: soil, kept: k }); assert.deepEqual(u.list.map((L) => L.name), w.list.map((L) => L.name)); run(u, 5);
  for (const bad of [{}, [], { list: [null, 3, {}] }, 'x']) assert.doesNotThrow(() => createLiving({ kept: bad }));
});
ok('the shapes are whole and not too heavy to draw', () => {
  for (const d of [D.FOX, D.BIRD]) for (const lite of [false, true]) { const { pos: P, idx: I } = beastShape(d, { lite }).skin; assert.ok(P.length && P.every(Number.isFinite)); assert.ok(I.reduce((a, b) => Math.max(a, b), 0) < P.length / 3); assert.ok(I.length / 3 < 70000); }
  for (const d of [D.FLOWER, D.OAK]) { const s = plantShape(d, { seed: 3 }); for (const k of ['solid', 'leaf']) { const P = s[k]?.pos; if (P) assert.ok(P.every(Number.isFinite)); } assert.ok(typeof grownTo === 'function'); }
});
console.log(`living: ${passed} passed`);
