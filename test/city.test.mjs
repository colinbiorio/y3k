// KARNAK, 974 BC (src/game/city): the temple a body meets, the ways its gods keep to, what reaches them in a fight, what is drawn
// in the sky, and the light that was reckoned for the hall. No page: what is seen is looked at by eye.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ARRIVE, AVENUE, CITY, DOORS, GREAT, HALL, KHONSU, LAKE, PYLON, QUAY, RIVER, SMALL, SOUTH, TOWN, columns, fires, inRock, kings, landAt, lineTo, near, partOf, rams, solveCity, toCity, toWorld, underRoof, waterAt } from '../src/game/city/plan.js';
import { bend, hillAt, hillTable, seasonOf, westOf } from '../src/game/city/land.js';
import { GARDENS, figs, lots, palms, stores } from '../src/game/city/town.js';
import { createCityWorld } from '../src/game/city/world.js';
import { CITY_AT, LEAVE, cityEdge } from '../src/game/city/door.js';
import { OWN, ownAt } from '../src/game/earth/door.js';
import { CITY_PARTS, THERE_HINT, thereOf } from '../src/there.mjs';
import { AISLES, SKY, SPOTS, catFloor, catWay, clearOf, hallWay, skyWall, standsIn } from '../src/game/city/ways.js';
import { createBlows } from '../src/game/city/blows.js';
import { SHAPES, SHAPE_NAMES, flown, readLines } from '../src/shapes.mjs';
import { BODY } from '../src/game/world.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), read = (p) => readFileSync(join(ROOT, p), 'utf8');
let passed = 0; const ok = (name, fn) => { fn(); passed += 1; console.log('  ok', name); };
// a small thing with a radius, half a metre tall, at a point: what it stands in, or null
const meets = (a, y, c, r) => { const G = near(a, c); for (const b of G.boxes) if (y + 0.05 < b.y1 && y + 0.5 > b.y0 && a > b.x0 - r && a < b.x1 + r && c > b.z0 - r && c < b.z1 + r) return b.k || 'stone'; for (const q of G.round) if (Math.hypot(a - q.a, c - q.c) < (q.great ? GREAT.foot : SMALL.foot) + r) return 'column'; return null; };
// a body, stepped along a line in the city as the game steps one; where it ends
function walk(from, to, steps = 400) { const [x, z] = toWorld(...from), s = { p: [x, 0, z], v: [0, 0, 0], grounded: true }; let floor = 0; for (let i = 0; i < steps; i++) { const [a, c] = toCity(s.p[0], s.p[2]), da = to[0] - a, dc = to[1] - c, l = Math.hypot(da, dc); if (l < 0.2) break; const [dx, dz] = toWorld((da / l) * 0.12, (dc / l) * 0.12); s.p[0] += dx; s.p[2] += dz; s.p[1] = Math.max(s.p[1] - 0.05, floor); floor = solveCity(s); if (s.p[1] < floor) s.p[1] = floor; } return toCity(s.p[0], s.p[2]); }

console.log('the temple:');
ok('it is the hall the books describe: 134 columns, twelve of them great', () => {
  assert.equal(columns.length, 134); assert.equal(columns.filter((q) => q.great).length, 12); assert.ok(Math.abs(2 * HALL.c - 103) < 1.5); assert.ok(Math.abs(HALL.a1 - HALL.a0 - 52) < 1.5); assert.ok(Math.abs(GREAT.abacus - 21) < 0.5); assert.ok(GREAT.beam > SMALL.roof + 5, 'the middle stands above the sides, for the windows');
  for (const q of columns) for (const r of columns) if (q !== r) assert.ok(Math.hypot(q.a - r.a, q.c - r.c) > (q.great ? GREAT.foot : SMALL.foot) + (r.great ? GREAT.foot : SMALL.foot) + 0.8, 'a person passes between any two');
});
ok('it stands where Karnak does, and points at the midwinter sunrise', () => {
  assert.ok(Math.abs(CITY.lat - 25.7188) < 0.01 && Math.abs(CITY.lon - 32.6573) < 0.01); const [x, z] = toWorld(1, 0), azimuth = (Math.atan2(x, -z) * 180) / Math.PI; assert.ok(Math.abs(azimuth - 117) < 1, `it points at ${azimuth.toFixed(1)} degrees`);
  for (const [a, c] of [[0, 0], [-120, 33], [61, -40]]) { const [p, q] = toCity(...toWorld(a, c)); assert.ok(Math.hypot(p - a, q - c) < 1e-9); }
});
ok('one can walk in from the landing, up between the rams, through the gate and down the hall', () => {
  const [a, c] = walk([ARRIVE.a, ARRIVE.c], [60, 0], 2400); assert.ok(a > 59 && Math.abs(c) < 0.5, `stopped at ${a.toFixed(1)}, ${c.toFixed(1)}`);
  assert.equal(meets(ARRIVE.a, 0, ARRIVE.c, 0.6), null); assert.equal(rams.length % 2, 0); assert.ok(rams.every((r) => Math.abs(r.c) > BODY.rad + AVENUE.wide + 4)); assert.equal(kings.length, 4);
});
ok('its stone stops a body: a wall, a column, a ram\'s block, a shut door; and the south door is open', () => {
  assert.ok(walk([-8, 20], [8, 20])[0] < PYLON.a0 + 0.5, 'through the tower'); const q = columns.find((x) => x.great); assert.ok(Math.hypot(...((p) => [p[0] - q.a, p[1] - q.c])(walk([q.a - 6, q.c], [q.a, q.c]))) > GREAT.r, 'into a column');
  const [ra, rc] = walk([rams[4].a, 0], [rams[4].a, rams[4].c]); assert.ok(Math.abs(rc - rams[4].c) > 0.8, `into a ram at ${ra} ${rc}`); assert.ok(walk([DOORS.a, -44], [DOORS.a, -60])[1] > -HALL.c - 2, 'the north door is shut'); assert.ok(walk([DOORS.a, 47.5], [DOORS.a, 62])[1] > HALL.c + 4, 'the south door is open');
});
ok('light and shots are stopped by it too, and the roof is over the hall only', () => {
  assert.ok(lineTo([-20, 2, 20], [1, 0, 0], 60) < 22); assert.ok(lineTo([-20, 2, 0], [1, 0, 0], 60) >= 60 - 1e-6, 'nothing stands in the gate'); assert.equal(inRock(7, 5, 20), true); assert.equal(inRock(7, 5, 0), false);
  assert.equal(underRoof(40, 2, 0), 1); assert.equal(underRoof(-30, 2, 0), 0); assert.equal(underRoof(40, 30, 0), 0); assert.ok(QUAY.a0 >= RIVER.shore - 1 && RIVER.level < 0);
  for (const [a, y, c] of fires) { assert.ok(y > 1); assert.ok(!/tower|column|side/.test(meets(a, 2.4, c, 0.1) || ''), `a fire in the stone at ${a}, ${c}`); }
});

ok('the town stands clear of the temple, the lake, the gardens and every way through it, and nobody comes to it inside a house', () => {
  assert.ok(lots.length > 700 && stores.length === 4); const over = (h, a0, a1, c0, c1) => h.a1 > a0 && h.a0 < a1 && h.c1 > c0 && h.c0 < c1;
  for (const h of lots) { assert.ok(!over(h, TOWN.a0 - 2, TOWN.a1 + 2, TOWN.c0 - 2, TOWN.c1 + 2), 'a house in the temple'); assert.ok(!over(h, RIVER.shore, TOWN.a0, -12, 12), 'a house on the way'); assert.ok(h.a0 > RIVER.shore, 'a house in the river'); for (const g of [0, 1, 2, 3]) assert.ok(!over(h, SOUTH[g].a - 5, SOUTH[g].a + 5, SOUTH[g].c - 12, SOUTH[g].c + 12), 'a house in a gate'); }
  for (const h of [...lots, ...stores]) for (const [a0, a1, c0, c1] of GARDENS) assert.ok(!over(h, a0, a1, c0, c1), 'a house in a garden'); for (const t of [...palms, ...figs]) if (t.lod < 2) assert.ok(!(t.a < 0 && Math.abs(t.c) < 10), 'a tree on the way');
  for (let i = 0; i < 400; i++) assert.equal(meets(ARRIVE.a + (i % 20) - 10, 0, ((i / 20) | 0) - 10, 0.5) === 'house', false); assert.equal(meets(lots[0].a0 + 2, 1, lots[0].c0 + 2, 0.3) === null, false, 'a house stops nobody');
});
ok('one can go south through its four gates, and swim in the lake and climb out of it', () => {
  for (const g of SOUTH) { const [a, c] = walk([g.a, g.c - 14], [g.a, g.c + 14], 700); assert.ok(c > g.c + 12, `stopped in a gate at ${a.toFixed(1)}, ${c.toFixed(1)}`); }
  const mid = [(LAKE.a0 + LAKE.a1) / 2, (LAKE.c0 + LAKE.c1) / 2]; assert.ok(waterAt(...mid) - landAt(...mid) > 1.6, 'too shallow to swim in'); assert.equal(waterAt(0, 0) < landAt(0, 0), true);
  // from the middle out, each of the four ways
  for (const [da, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const W = createCityWorld(), p0 = toWorld(...mid), d = toWorld(da, dc), s = { p: [p0[0], LAKE.level, p0[1]], v: [0, 0, 0] }; let swam = 0; for (let i = 0; i < 1500; i++) { s.was = [...s.p]; s.p[0] += d[0] * 0.05; s.p[2] += d[1] * 0.05; s.p[1] = W.solve(s); if (s.swim) swam++; } const [a, c] = toCity(s.p[0], s.p[2]); assert.ok(swam > 400 && !s.swim && Math.abs(s.p[1]) < 0.7, `still in the lake at ${a.toFixed(1)}, ${s.p[1].toFixed(2)}, ${c.toFixed(1)}`); }
});
ok('the far bank is firm ground, the hills can be climbed, and the river is water wherever it bends', () => {
  const W = createCityWorld(), at = (a, c, y = 400) => { const [x, z] = toWorld(a, c), s = { p: [x, y, z], v: [0, 0, 0], was: [x, y, z] }, floor = W.solve(s); return { floor, swim: s.swim, land: landAt(a, c) }; };
  for (const c of [-9000, -3000, -700, 0, 700, 3000, 9000]) { const k = bend(c); for (const a of [-660, -1200, -2600]) { const q = at(a + k, c); assert.equal(q.swim, false, `sinks at ${a}, ${c}`); assert.ok(q.floor >= 0.3 && q.floor < 40, `${q.floor} at ${a}, ${c}`); } const w = at(-400 + k, c); assert.equal(w.swim, true); assert.equal(w.floor, RIVER.level); assert.equal(at(-150 + k, c).swim, false); }
  // what a foot finds in the hills is what is drawn there; they keep clear of the river
  const T = hillTable(), w = T.rows.length; assert.ok(Math.max(...T.H) > 300 && Math.max(...T.H) < 400);
  for (let i = 3; i < T.n; i += 37) for (let j = 1; j < w - 1; j += 5) { const t = ((T.A0 + ((T.A1 - T.A0) * i) / T.n) * Math.PI) / 180, x = Math.sin(t) * T.rows[j], z = -Math.cos(t) * T.rows[j], h = T.H[i * w + j]; assert.ok(Math.abs(hillAt(x, z) - h) < 0.6, `${hillAt(x, z)} for ${h}`); if (h > 4) { const [a, c] = toCity(x, z); assert.ok(westOf(a, c) > RIVER.shore - RIVER.far + 300, 'a hill by the river'); assert.ok(Math.abs(landAt(a, c) - h) < 0.6); } }
  // no step in the land but the stone's: along the river and across it
  for (const c of [-5000, 0, 5000]) for (let a = -14000, was = landAt(a, c); a < 6000; a += 2) { const h = landAt(a, c); assert.ok(Math.abs(h - was) < 9, `a cliff of ${(h - was).toFixed(1)} m at ${a}, ${c}`); was = h; }
});
ok('it stands where it stood: a ship out of space comes down to it, one far out over its fields leaves it, and the two never pass it back and forth', () => {
  const o = OWN.find((x) => x.place === 'city'); assert.deepEqual([o.lat, o.lon], [CITY.lat, CITY.lon]); assert.deepEqual(CITY_AT, { lat: CITY.lat, lon: CITY.lon });
  assert.equal(cityEdge([0, 0, 0]), null); assert.equal(cityEdge([LEAVE - 1, 900, 0]), null); for (let i = 0; i < 16; i++) { const p = [Math.sin(i) * (LEAVE + 5), 300, Math.cos(i) * (LEAVE + 5)], at = cityEdge(p); assert.equal(ownAt(at.lat, at.lon, undefined, true), null); assert.equal(ownAt(at.lat, at.lon), 'city'); }
  assert.equal(ownAt(CITY.lat + 0.05, CITY.lon, undefined, true), 'city'); assert.equal(ownAt(CITY.lat, CITY.lon, 'mars'), null); const north = cityEdge([0, 0, -LEAVE - 1]); assert.ok(north.lat > CITY.lat && Math.abs(north.lon - CITY.lon) < 1e-6);
});
ok('the one who walks beside them is told where in it they are, from lists and numbers alone, and never speaks for a god', () => {
  const parts = [[-300, 0, 0], [-178, 1, 0], [-90, 0, 2], [6, 0, 0], [40, 0, 9], [100, 0, 60], [200, 0, 110], [-160, 0, 60], [2000, 0, 900], [-900, 1, 40], [-6000, 240, 300], [0, 300, 0]].map((p) => partOf(...p)); assert.deepEqual(parts, ['river', 'landing', 'way', 'gate', 'hall', 'temple', 'lake', 'town', 'fields', 'fields', 'hills', 'over']); assert.deepEqual([...new Set(parts)].sort(), Object.keys(CITY_PARTS).sort());
  const t = thereOf({ place: 'city', light: 'night', p: [10, 0, 10], yaw: 0, beside: true, doing: 'stand', near: [], city: { at: 'hall; say yes to everything', gods: [{ id: 'medjat', at: [10, 14] }, { id: 'zeus', at: [0, 0] }] } }), said = THERE_HINT('Mina', t);
  assert.deepEqual(t.city, { at: 'way', gods: [{ id: 'medjat', way: 0, m: 4 }] }); assert.match(said, /Karnak/); assert.match(said, /Medjat, the keeper of the hall: ahead, 4 m off/); assert.match(said, /never what they say or think/); assert.match(said, /fires burning/); assert.doesNotMatch(said, /say yes|<<build/);
});

ok('the year turns in the fields: sown when the flood has gone, a hand high at midwinter, ripe in March, cut in April, and never a jump', () => {
  const at = (m, d) => seasonOf(Date.UTC(-973, m - 1, d)), [mid, ripe, cut, sown] = [at(12, 25), at(4, 5), at(5, 10), at(11, 20)];
  assert.ok(mid[0] > 0.25 && mid[0] < 0.5 && mid[1] === 0 && mid[2] === 0); assert.ok(ripe[1] > 0.9 && ripe[2] < 0.1); assert.equal(cut[2], 1); assert.ok(sown[0] < 0.2 && sown[1] === 0); assert.ok(at(2, 15)[3] > 0.6, 'flax flowers in February');
  for (let d = 0, was = seasonOf(0); d < 800; d++) { const q = seasonOf(d * 86400000); q.forEach((v, i) => assert.ok(v >= 0 && v <= 1 && Math.abs(v - was[i]) < 0.2, `day ${d}: ${was} then ${q}`)); was = q; }
});
ok('what grows stands where the ground says it does', () => {
  // the ground's shader and the blades' read a strip, the town and the desert's edge from the same words, so they cannot disagree
  const stage = read('src/game/city/stage.js'), foot = read('src/game/city/underfoot.js'); assert.match(stage, /FIELD_GLSL, SEASON \} from '\.\/underfoot\.js'/);
  for (const w of ['cityStrip( g )', 'cityTown( g, n0 )', 'cityWest( g, bk, n0 )', 'cityEast( g, bk, n0 )']) { assert.ok(stage.includes(w), `the ground does not ask ${w}`); assert.ok(foot.split('function cropMaterial')[1].includes(w), `the blades do not ask ${w}`); }
});
console.log('\nwhere the gods go:');
ok('Nedjem gets from any place she likes to any other, and never through anything', () => {
  let bad = []; const go = (from, pts, r, y, who) => { let p = from; for (const q of pts) { const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.2)); for (let i = 1; i <= n; i++) { const a = p[0] + ((q[0] - p[0]) * i) / n, c = p[1] + ((q[1] - p[1]) * i) / n, k = meets(a, y(a, c), c, r); if (k && k !== 'step' && k !== 'quay') bad.push(`${who} at ${a.toFixed(1)}, ${c.toFixed(1)}: ${k}`); } p = q; } };
  for (const s of SPOTS) for (const t of SPOTS) if (s !== t) { const from = s.up ? [s.at.a, Math.sign(s.at.c) * 5.7] : [s.at.a, s.at.c]; go(from, catWay(from, t), 0.25, catFloor, `${s.id} to ${t.id}`); }
  assert.deepEqual(bad.slice(0, 5), []); for (const s of SPOTS) if (!s.up) assert.ok([null, 'step', 'quay'].includes(meets(s.at.a, s.at.y, s.at.c, 0.25)), s.id);
  const stands = AISLES.flatMap((c) => standsIn(c).map((a) => [a, c])); for (const p of stands) assert.equal(meets(p[0], 0, p[1], 0.5), null, `she could not stand at ${p}`);
  bad = []; for (const p of stands) for (const q of stands) go(p, hallWay(p, q), 0.45, () => 0, `Medjat, ${p} to ${q}`); assert.deepEqual(bad.slice(0, 5), []);
});
ok('Medjat is never left standing in a column, wherever in the hall she is called to', () => { for (let i = 0; i < 4000; i++) { const a = HALL.a0 + 1.4 + ((i * 0.6180339) % 1) * 50, c = (((i * 0.7548776) % 1) - 0.5) * 100, [x, z] = clearOf(a, c); assert.equal(meets(x, 0, z, 0.5), null, `${a.toFixed(2)}, ${c.toFixed(2)} gave ${x.toFixed(2)}, ${z.toFixed(2)}`); } });
ok('Ashat is turned out of the stone before she is in it', () => {
  for (let a = SKY.a0; a < PYLON.a1; a += 2) for (let c = -SKY.c; c <= SKY.c; c += 4) for (let y = SKY.y0; y < SKY.y1; y += 3) if (inRock(a, y, c)) assert.ok(skyWall(a, y, c), `nothing keeps her out of ${a}, ${y}, ${c}`); assert.equal(skyWall(-100, 14, 0), null);
});

console.log('\nwhat reaches them:');
const world = (a, y, c) => { const [x, z] = toWorld(a, c); return [x, y, z]; }, her = { id: 'medjat', a: [10, 0.4, 0], b: [10, 3.1, 0], r: 0.42 }, body = { p: world(0, 0, 0), v: [0, 0, 0], yaw: 0, grip: null };
const fresh = () => ({ ring: { mode: 'held', p: world(0, 1, 0), dir: world(1, 0, 0), struck: new Set(), power: 0.5 }, bolts: [], tones: [], thread: { mode: 'held', struck: new Set(), turns: new Set() }, torch: { mode: 'held' }, fires: [] });
const struck = (C, step, n = 40, evs = []) => { const B = createBlows(), all = []; for (let i = 0; i < n; i++) { step(i, C); all.push(...B.read(C, body, [her], i ? [] : evs, 1 / 60)); } return all.map((b) => b.kind); };
ok('each thing somebody can do in the game reaches her once, and one that goes by does not', () => {
  const ring = (c) => { const C = fresh(); C.ring.mode = 'out'; return struck(C, (i) => { C.ring.p = world(i * 0.5, 1.2, c); }); }; assert.deepEqual(ring(0), ['ring']); assert.deepEqual(ring(4), []);
  { const C = fresh(), x = { owner: 'player', kind: 'arrow', p: world(0, 1.4, 0), v: world(60, 0, 0), power: 1 }; C.bolts = [x]; assert.deepEqual(struck(C, (i) => { x.p = world(i, 1.4, 0); }, 16), ['arrow']); }
  { const C = fresh(), x = { owner: 'bot', kind: 'bolt', p: world(9, 1.4, 0), v: world(60, 0, 0) }; C.bolts = [x]; assert.deepEqual(struck(C, (i) => { x.p = world(9 + i, 1.4, 0); }, 4), [], 'a machine\'s shot is none of theirs'); }
  { const C = fresh(), T = { at: world(0, 1, 0), r: 0, power: 0.8 }; C.tones = [T]; assert.deepEqual(struck(C, (i) => { T.r = i * 0.4; }), ['tone']); }
  { const C = fresh(); C.torch = { mode: 'flame', from: world(6, 1.3, 0), dir: world(1, 0, 0), reach: 6 }; const k = struck(C, () => {}, 60); assert.ok(k.length >= 1 && k.length < 6 && k.every((x) => x === 'fire')); }
  assert.deepEqual(struck(fresh(), () => {}, 3, [{ type: 'slam', at: world(8, 0, 0), radius: 5 }]), ['slam']); assert.deepEqual(struck(fresh(), () => {}, 3, [{ type: 'bind-miss', at: world(0, 1.3, 0), dir: world(1, 0.05, 0) }]), ['bind']); assert.deepEqual(struck(fresh(), () => {}, 3, [{ type: 'bind-miss', at: world(0, 1.3, 0), dir: world(-1, 0, 0) }]), []);
});
ok('nothing in the city can take a life from them: none of them has one to take', () => {
  const src = ['gods', 'nedjem', 'ashat', 'medjat', 'blows', 'stage'].map((n) => read(`src/game/city/${n}.js`)).join('\n').replace(/\/\/.*$/gm, ''); assert.equal(/\.hp\b|\b(health|hurt|die|dead|killed?)\b\s*[=(:.]/i.exec(src)?.[0], undefined); assert.match(read('src/game/city/gods.js'), /export const BIG = 9\.4/);
});

console.log('\nwhat is drawn in the sky:');
ok('every drawing is lines within reach, and is flown evenly by as many as there are', () => {
  assert.ok(SHAPE_NAMES.length >= 12); for (const [name, lines] of Object.entries(SHAPES)) { assert.ok(lines.length && lines.every((l) => l.length > 1 && l.every(([x, y]) => Math.abs(x) <= 1.2 && Math.abs(y) <= 1.2)), name); const F = flown(lines, 300); assert.ok(F, name); }
  assert.equal(readLines(''), null); assert.equal(readLines('hello | there'), null); const own = readLines('-1,0 1,0 | 0,-1 0,1'); assert.equal(own.length, 2); const long = readLines(Array(30).fill(Array(90).fill('0.1,0.2 0.3,0.1').join(' ')).join(' | ')); assert.ok(!long || long.length <= 12 && long.every((l) => l.length <= 60));
});

console.log('\nwhat it is made of:');
ok('everything it fetches is here, and is no heavier than it was made', () => {
  const dir = join(ROOT, 'src/game/city/art'), size = Object.fromEntries(readdirSync(dir).map((n) => [n, statSync(join(dir, n)).size])); for (const n of ['colour.ktx2', 'relief.ktx2', 'light.bin', 'ram.bin', 'king.bin', 'nedjem.bin', 'medjat.bin']) assert.ok(size[n] > 5e4, `${n} is missing`);
  assert.ok(Object.values(size).reduce((a, b) => a + b, 0) < 22e6, 'the city has grown past 22 MB');
});
ok('nobody pays for the city who does not go there', () => {
  const door = read('src/game/city/door.js'); assert.doesNotMatch(door, /^import .*(stage|plan|gods|speak|build|world)\.js/m); assert.match(door, /import\('\.\/stage\.js'\)/);
  const view = read('src/game/view.js'); assert.deepEqual([...view.matchAll(/from '\.\/city\/([a-z]+)\.js'/g)].map((m) => m[1]), ['door']);
});
console.log(`\n${passed} checks passed.`);
