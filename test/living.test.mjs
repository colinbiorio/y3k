// WHAT ITS AI GROWS (src/live.mjs, src/game/living/): plants by soil, light and water; animals by their weight, their legs and their wings; nothing without air.
import assert from 'node:assert/strict';
import { GROW_HINT, MOST_BEASTS, MOST_PLANTS, bodyLaws, cleanLive, lifeOf, paces, readLive, stemNeeds, waterLifts, winged } from '../src/live.mjs';
import { buildBegun, parseBuild, readBuild } from '../src/build.mjs';
import { createLiving } from '../src/game/living/living.js';
import { beastShape } from '../src/game/living/beast-shape.js';
import { hotTo, leapOf } from '../src/game/living/built.js';
import { hunts, spared } from '../src/game/living/together.js';
import { callOf, throatOf } from '../src/game/living/voice.js';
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
// ---- together (src/game/living/together.js, voice.js)
const RABBIT = 'a rabbit\nanimal\nbody 0 .13 -.1 0 .135 .08 .07 .06 #9a7b5c\nneck 0 .15 .1 0 .19 .145 .04 .035\nhead 0 .2 .15 0 .185 .21 .038 .02\nleg .035 .12 .09 .038 .065 .075 .036 0 .1 .017 .009\nleg .05 .12 -.09 .06 .06 -.03 .055 0 -.08 .036 .013\neats plants\ntemper shy\nhops\nlives 9';
const HARE = readLive(RABBIT + '\nmany 5'), PAIR = cleanLive({ ...D.FOX, eats: 'meat', many: 2 }), all = (w, d) => w.list.find((L) => L.name === d.name), up = (L) => L.list.filter((q) => !q.dying);
const seedy = (s, fn) => { const was = Math.random; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; try { return fn(); } finally { Math.random = was; } };
ok('a fox hunts a rabbit, never the other way, nor its own kind, nor what is far too big for it', () => {
  const w = createLiving({ here: EARTH, ground: soil }); for (const d of [HARE, PAIR]) w.grow(d, at); const r = all(w, HARE), f = all(w, PAIR); assert.ok(hunts(f, r)); assert.ok(!hunts(r, f)); assert.ok(!hunts(f, f));
  const big = w.grow(cleanLive({ ...D.FOX, name: 'a great beast', eats: 'plants', parts: D.FOX.parts.map((p) => ({ ...p, n: p.n.map((v) => v * 6) })) }), at).t; assert.ok(!hunts(f, big));
});
ok('for six hours a small world holds: none dies out, none fills the place, and the last few are never taken', () => seedy(7, () => {
  const w = createLiving({ here: EARTH, ground: soil }); for (const d of [HARE, PAIR]) w.grow(d, at); let taken = 0; const seen = new Set();
  for (let i = 0; i < 6 * 3600 * 20; i++) { w.step(1 / 20, null, {}); w.events.length = 0; if (i % 200) continue; const r = all(w, HARE), f = all(w, PAIR); assert.ok(r && f, 'one kind is gone after ' + i / 20 + ' s'); assert.ok(up(r).length <= 11 && up(f).length <= 11); for (const q of r.list) if (q.taken && !seen.has(q)) { seen.add(q); taken++; } }
  assert.ok(taken > 2, 'they hunt: ' + taken); assert.equal(spared(all(w, HARE)), 3); for (const L of w.list) for (const q of L.list) assert.ok(Math.hypot(q.p[0], q.p[2]) < 400);
}));
ok('what is caught lies down and is gone in a minute; a bird comes down before it rests', () => seedy(3, () => {
  const w = createLiving({ here: EARTH, ground: soil }), L = w.grow({ ...HARE }, at).t; L.list[0].taken = true; run(w, 60); assert.ok(L.list.length <= 5 && !L.list.some((q) => q.taken));
  const b = createLiving({ here: EARTH, ground: soil }), B = b.grow({ ...D.BIRD, many: 5 }, at).t; let flew = 0; for (let i = 0; i < 1200 * 30; i++) { b.step(1 / 30, null, {}); for (const q of B.list) { if (q.alt > 1.5) { flew++; assert.ok(!['lie', 'sleep', 'eat'].includes(q.mode), q.mode + ' at ' + q.alt); } } } assert.ok(flew > 300);
}));
ok('a herd that is kept comes back with its young still young', () => {
  const w = createLiving({ here: EARTH, ground: soil }), L = w.grow(HARE, at).t; L.t = 5000; L.list[1].at = 4900; const u = createLiving({ here: EARTH, ground: soil, kept: JSON.parse(JSON.stringify(w.keep())) }); assert.equal(u.list[0].list[1].at, 4900);
  const old = JSON.parse(JSON.stringify(w.keep())); for (const k of old) k.at = k.at.map((a) => a.slice(0, 4)); assert.equal(createLiving({ here: EARTH, ground: soil, kept: old }).list.length, 1, 'and one kept before this does too');
});
ok('the heavier the lower; a kind has its own tune, its young a higher one; fish are silent', () => {
  const v = (d) => throatOf(createLiving({ here: EARTH, ground: soil }).grow(d, at).t), fox = v(PAIR), big = v(cleanLive({ ...PAIR, name: 'x', parts: PAIR.parts.map((p) => ({ ...p, n: p.n.map((n) => n * 3) })) })); assert.ok(big.hz < fox.hz * 0.6); assert.deepEqual(v(PAIR), fox); assert.equal(v(D.BIRD).way, 'whistle');
  assert.ok(callOf(fox, { young: 1 })[0][1] > callOf(fox)[0][1]); for (const w of [fox, big, v(D.BIRD)]) for (const why of ['call', 'alarm']) { const p = callOf(w, { why }); assert.ok(p.length && p.length <= 10); for (const x of p) assert.ok(x[1] > 20 && x[2] > 20 && x[1] < 16000 && x[3] > 0 && x[3] < 3 && x[4] < 1.3); }
  const fish = readLive('a fish\nanimal\nbody 0 .1 -.1 0 .1 .1 .04 .04\ntail 0 .1 -.1 0 .1 -.2 .03 .01\nfin 0 .14 0 0 .2 -.05 .05\nskin scales\nswims'), s = createLiving({ floor: () => -20, sea: 0, here: EARTH }).grow(fish, at).t; assert.equal(throatOf(s), null);
});
// ---- with what is built (src/game/living/built.js)
const walls = (h, name = 'a fence') => `${name}\naround the rabbit\n${[[0, 2.5, 5, 0.04], [0, -2.5, 5, 0.04], [-2.5, 0, 0.04, 5], [2.5, 0, 0.04, 5]].map(([x, z, w, d]) => `pine box ${x} ${h / 2} ${z} ${w} ${h} ${d}`).join('\n')}`;
const place = (o = {}) => { const T = createThings({ floor: o.floor || (() => 0), sea: o.sea ?? null, here: { ...EARTH, burns: true } }), w = createLiving({ floor: o.floor, sea: o.sea ?? null, here: EARTH, ground: soil, things: () => T }); return { T, w, go: (s, fn, hour = {}) => { for (let i = 0; i < s * 30; i++) { T.step(1 / 60); T.step(1 / 60); w.step(1 / 30, null, hour); w.events.length = 0; fn?.(i); } } }; };
ok('"around" sets a fence round what bears that name, and is kept in the design', () => {
  const d = readBuild(walls(1.3)); assert.equal(d.round, 'the rabbit'); assert.equal(readBuild('a hut\npine box 0 1 0 1 2 1').round, undefined); assert.equal(d.pieces.length, 4);
  const o = place(), R = o.w.grow(HARE, { p: [9, 0, 4], yaw: 0 }).t, mid = o.w.middle('the rabbit'); assert.equal(o.w.middle('a whale'), null); assert.equal(o.T.build(d, { p: [0, 0, 0], yaw: 0.4, round: mid }).did, 'up'); const b = o.T.physics.bodies[0]; assert.ok(Math.hypot(b.p[0] - mid[0], b.p[2] - mid[1]) < 0.7); assert.ok(o.w.tell([0, 0, 0]).find((t) => t.id === R.id).leaps < 1);
});
ok('a fence keeps a fox out when it cannot leap it, and not when it can', () => seedy(5, () => {
  for (const [h, kept] of [[1.4, true], [0.5, false]]) { const o = place(), R = o.w.grow(HARE, at).t, c = o.w.middle('a rabbit'); for (const q of R.list) { q.p[0] = c[0] + Math.random() - 0.5; q.p[2] = c[1] + Math.random() - 0.5; } R.t = 400; assert.equal(o.T.build(readBuild(walls(h)), { p: [0, 0, 0], yaw: 0, round: c }).did, 'up'); o.go(1.5);
    const F = o.w.grow(PAIR, { p: [c[0] + 6, 0, c[1]], yaw: 0 }).t; F.t = 400; for (const q of F.list) q.fed = 0.3; const m = o.T.physics.bodies[0].p, within = (q) => Math.abs(q.p[0] - m[0]) < 2.4 && Math.abs(q.p[2] - m[2]) < 2.4; let got = 0, out = 0; o.go(400, () => { got += F.list.some(within); out += R.list.some((q) => !within(q)); }); if (kept) { assert.equal(got, 0); assert.equal(out, 0); } else assert.ok(got > 0, 'it leapt in'); }
  const N = createLiving({ here: EARTH, ground: soil }).grow(PAIR, at).t.nature; assert.ok(leapOf(N, 1.62) > leapOf(N, 9.81) * 5, 'higher where less pulls it'); assert.equal(leapOf({ ...N, laws: { ...N.laws, kg: 5000 } }, 9.81), 0, 'an elephant leaps nothing');
}));
const ROOF = 'a hut\n' + [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]].map(([x, z]) => `oak post ${x} 0 ${z} ${x} 2 ${z} .14 .14`).join('\n') + '\npine box 0 2.05 0 3.6 .1 3.6';
ok('birds settle on a roof, stand on it, and fly up when it is taken down; others sleep under it', () => seedy(2, () => {
  const o = place(); o.T.build(readBuild(ROOF), { p: [0, 0, 0], yaw: 0 }); o.go(2); const c = o.T.physics.bodies[0].p, B = o.w.grow({ ...D.BIRD, many: 5 }, { p: [c[0] + 4, 0, c[2]], yaw: 0 }).t, R = o.w.grow(HARE, { p: [c[0] - 4, 0, c[2]], yaw: 0 }).t; let sat = 0;
  for (let i = 0; i < 60 && !B.list.some((q) => q.perch?.on); i++) o.go(10); o.go(5, () => { for (const q of B.list) if (q.perch?.on) { sat++; assert.ok(Math.abs(q.p[1] - 2.1) < 0.06, 'its feet on the roof: ' + q.p[1]); } }); assert.ok(sat > 0);
  o.go(240, null, { night: true }); let under = 0, all = 0; o.go(30, () => { for (const q of R.list) if (q.mode === 'sleep') { all++; under += o.w.W.roof(q.p[0], 0.4, q.p[2]) < 3; } }, { night: true }); assert.ok(under > all * 0.5, `${under} of ${all}`);
  o.T.remove(o.T.list[0]); o.go(1); for (const q of B.list) assert.ok(!q.perch?.on); o.go(90); for (const q of B.list) if (q.alt === 0) assert.ok(q.p[1] < 0.05, 'nothing holds it up now');
}));
ok('a fire is kept away from, the hotter the further, and out again it is not', () => seedy(4, () => {
  assert.ok(hotTo(400) > hotTo(100) * 1.9 && hotTo(100) < 4); const o = place(); o.T.build(readBuild('a campfire\npine log -.4 .08 -.1 .4 .08 -.1 .07 lit\npine log -.4 .08 .1 .4 .08 .1 .07 lit\npine log -.1 .2 -.4 -.1 .2 .4 .06 lit\npine log .1 .2 -.4 .1 .2 .4 .06 lit'), { p: [0, 0, 0], yaw: 0 }); o.go(12); const f = o.w.W.built.fires()[0]; assert.ok(f.kw > 1);
  const R = o.w.grow(HARE, { p: [f.p[0], 0, f.p[2] - 1], yaw: 0 }).t; o.go(12); let near = 99; o.go(60, () => { const F = o.w.fires[0]; if (F) for (const q of R.list) near = Math.min(near, Math.hypot(q.p[0] - F.p[0], q.p[2] - F.p[2]) / F.r); }); assert.ok(near > 1.5, 'nearest ' + near); o.T.douse(o.T.list[0]); o.go(1); assert.equal(o.w.fires.length, 0);
}));
ok('a bridge is walked over, and its water is not walked into', () => {
  const o = place({ floor: (x) => (Math.abs(x) < 2 ? -1.5 : 0.1), sea: 0 }); assert.equal(o.T.build(readBuild('a bridge\npine box 0 .22 0 7 .06 1.6\npine wedge -4.2 .125 0 1.6 .25 1.4 -90\npine wedge 4.2 .125 0 1.6 .25 1.4 90\noak post -3.2 0 0 -3.2 .19 0 .2 1.4\noak post 3.2 0 0 3.2 .19 0 .2 1.4'), { p: [0, 0, 0], yaw: 0, round: [0, 0] }).did, 'up'); o.go(2);
  const L = o.w.grow({ ...D.FOX, many: 1 }, { p: [-7, 0, -2], yaw: 0 }).t, q = L.list[0], cross = (z) => { q.p = [-7, 0.1, z]; let far = -9, low = 9; o.go(45, () => { q.mode = 'go'; q.to = [7, 0, z]; q.left = 9; q.fed = 1; far = Math.max(far, q.p[0]); low = Math.min(low, q.p[1]); }); return [far, low]; }; const [far, low] = cross(0); assert.ok(far > 5 && low > 0, `${far} ${low}`); assert.ok(cross(6)[0] < 0, 'beside it there is only water');
});
ok('what is sown is grazed and comes up again; behind a fence it is left', () => seedy(6, () => {
  for (const fenced of [false, true]) { const o = place(), P = o.w.grow({ ...D.FLOWER, many: 30, over: 1.5 }, at).t; P.grow = 1e4; const c = o.w.middle('poppy'); if (fenced) { o.T.build(readBuild(walls(1.2)), { p: [0, 0, 0], yaw: 0, round: c }); o.go(1.5); } const R = o.w.grow(HARE, { p: [c[0] + 5, 0, c[1]], yaw: 0 }).t; for (const q of R.list) q.fed = 0.3; R.t = 300; o.go(400); const cut = P.list.reduce((a, q) => a + (q.cut || 0), 0); if (fenced) assert.equal(cut, 0); else { assert.ok(cut > 1, 'eaten: ' + cut); o.w.remove(R); o.go(120); assert.ok(P.list.reduce((a, q) => a + (q.cut || 0), 0) < cut * 0.8); } }
}));
console.log(`living: ${passed} passed`);
