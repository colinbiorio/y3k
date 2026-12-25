// KARNAK, 974 BC (src/game/city): the temple a body meets, the ways its gods keep to, what reaches them in a fight, what is drawn
// in the sky, and the light that was reckoned for the hall. No page: what is seen is looked at by eye.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ARRIVE, AVENUE, CITY, DOORS, GREAT, HALL, KHONSU, LAKE, PYLON, QUAY, RIVER, SMALL, SOUTH, TOWN, columns, fires, inRock, kings, landAt, lineTo, near, partOf, rams, solveCity, toCity, toWorld, underRoof, waterAt } from '../src/game/city/plan.js';
import { bend, hillAt, hillTable, seasonOf, westOf } from '../src/game/city/land.js';
import { GARDENS, figs, lots, palms, stores } from '../src/game/city/town.js';
import { createCityWorld } from '../src/game/city/world.js';
import { createBeside } from '../src/game/beside.js';
import { CITY_AT, CODE, FIRST, LEAVE, cityEdge } from '../src/game/city/door.js';
import { OWN, ownAt } from '../src/game/earth/door.js';
import { CITY_PARTS, THERE_HINT, thereOf } from '../src/there.mjs';
import { AISLES, SKY, SPOTS, catFloor, catWay, clearOf, hallWay, skyWall, standsIn } from '../src/game/city/ways.js';
import { createBlows } from '../src/game/city/blows.js';
import { SHAPES, SHAPE_NAMES, flown, readLines } from '../src/shapes.mjs';
import { LINES, PLACE, packFigures, packLight, unpackFigures, unpackLight } from '../src/game/city/pack.js';
import { AGAIN, FAST, LANES, createLine, sizes, turnOf } from '../src/game/city/arrive.js';
import { COMPRESSIBLE } from '../delivery.mjs';
import { BERTHS, createGeruLife } from '../src/game/city/geru-life.js';
import { FOLK, STALLS, createRemetLife } from '../src/game/city/remet-life.js';
import { HAUNTS, LEADS, LEAD_IDS, SWIFT, createSeshemLife } from '../src/game/city/seshem-life.js';
import { FIGURES as SKYWARD, OVERHEAD, SIDES, lookedAt, overhead, sideOf } from '../src/game/city/overhead.js';
import { findWay, footing, roomAt, straight } from '../src/game/city/paths.js';
import { advance, createBody } from '../src/game/body.js';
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

// Geru's life with a body that only keeps what it is told (his own needs a page): the visitor's is the game's, in the city's world
const V3 = (x = 0, y = 0, z = 0) => ({ x, y, z, set(a, b, c) { Object.assign(this, { x: a, y: b, z: c }); return this; } });
function geru({ at = [-160, 0, 0], see = false } = {}) {
  const S = { p: V3(), yaw: 0, size: 1, v: 0, water: 1, sunk: 0, up: 0, open: 0, slope: 0, look: V3(), blink: 0, hum: 0 }, who = { here: true, p: V3(...at), head: V3(...at), speed: 0, still: 0, yaw: 0 }, said = [], rings = []; let roll = 3;
  const L = createGeruLife({ D: { S, update() {} }, who, seen: () => see, tell: (e) => said.push(e.of), rand: (a = 1, b) => { roll = (roll * 16807) % 2147483647; const u = roll / 2147483647; return b === undefined ? u * a : a + (b - a) * u; }, water: { drop: (...a) => rings.push(a), him() {} } });
  const world = createCityWorld(), body = createBody(); world.raft = L.raft; body.world = world; const put = (a, y, c) => { const [x, z] = toWorld(a, c); body.p = [x, y, z]; body.was = [x, y, z]; body.v = [0, 0, 0]; body.grounded = true; }; put(...at); let t = 0;
  const run = (secs, each = () => {}, inp = {}) => { for (const end = t + secs; t < end; t += 1 / 60) { advance(body, { move: [0, 0], yaw: 0, pitch: 0, ...inp }, 1 / 60); const [a, c] = toCity(body.p[0], body.p[2]); who.p.set(a, body.p[1], c); who.head.set(a, body.p[1] + 1.6, c); who.speed = Math.hypot(...body.v); if (each(t, a, c) === false) return t; L.update(1 / 60, t, body, null, 0); } return t; };
  return { L, S, who, said, rings, body, put, run, world };
}
ok('Geru swims his ways clear of the landing, the boats and the banks', () => {
  const boats = [[-197, -21, 8.5], [-203, 24, 10.6], [-199, 52, 7.2]], bad = [];
  for (const [from, to] of [['stair', 'mid'], ['mid', 'stair'], ['stair', 'bank'], ['bank', 'stair'], ['bank', 'mid'], ['stair', 'far'], ['far', 'stair'], ['far', 'south'], ['south', 'far'], ['south', 'mid'], ['mid', 'south'], ['mid', 'bank'], ['lake', 'lake']]) {
    const { L, S, run } = geru({ at: [60, 0, 0] }); L.lay(from); L.g.t = 1e9; L.to(to, from === 'lake' ? 3.9 : 5.4); const secs = run(260, () => { L.g.t = 1e9; if (L.g.mode === 'lie') return false;
      for (const z of [2.4, 1, 0, -1.4, -2.8]) { const a = S.p.x + Math.sin(S.yaw) * z, c = S.p.z + Math.cos(S.yaw) * z; for (const [p, q, long] of boats) if (Math.abs(a - p) < 3.2 && Math.abs(c - q) < long) bad.push(`${from} to ${to}: in a boat at ${a.toFixed(1)}, ${c.toFixed(1)}`); const k = near(a, c).boxes.find((b) => a > b.x0 && a < b.x1 && c > b.z0 && c < b.z1 && S.p.y + 0.2 < b.y1 && !(from === 'lake' && b.k === 'lake')); if (k) bad.push(`${from} to ${to}: in ${k.k} at ${a.toFixed(1)}, ${c.toFixed(1)}`); }
      if (S.water > 0.5 && landAt(S.p.x, S.p.z) > S.p.y) bad.push(`${from} to ${to}: aground`); });
    assert.equal(L.g.mode, 'lie', `${from} to ${to} in ${Math.round(secs)} s`); assert.ok(Math.hypot(S.p.x - BERTHS[to].at[0], S.p.z - BERTHS[to].at[1]) < 0.2);
  } assert.deepEqual([...new Set(bad)].slice(0, 6), []);
});
ok('whoever stands still on his back is carried over the Nile and home, and steps off on dry land', () => {
  const G = geru({ at: [-192.75, -3.9, 10.3] }), { L, S, body, run } = G; run(1); assert.ok(L.g.on, 'stood on'); assert.ok(body.p[1] > -4.1 && body.p[1] < -3.7, `his back is out of the water: ${body.p[1]}`); assert.equal(body.swim, false);
  let off = 0, fast = 0; let secs = run(150, () => { if (!L.g.on) off++; fast = Math.max(fast, S.v); if (S.p.x < -600 && L.g.mode === 'lie') return false; }); assert.ok(off < 3, `off his back for ${off} frames`); assert.ok(secs > 60 && secs < 130, `${secs} s over the river`); assert.ok(fast > 5); assert.deepEqual(G.said.filter((x) => x === 'carry' || x === 'west'), ['carry', 'west']);
  // off, toward the west: through the shallows and up the bank
  const [wx, wz] = toWorld(-1, 0), way = Math.atan2(-wx, -wz); run(9, undefined, { move: [0, 1], yaw: way }); const [a] = toCity(body.p[0], body.p[2]); assert.ok(a < -640 && body.p[1] > 0.2 && !body.swim, `on the west bank: ${a}, ${body.p[1]}`);
  G.put(S.p.x, -3.9, S.p.z); secs = run(170, () => (S.p.x > -194 && L.g.mode === 'lie' ? false : undefined)); assert.ok(L.g.on); assert.equal(L.g.berth, 'stair'); assert.ok(G.said.includes('home')); run(9, undefined, { move: [0, 1], yaw: way + Math.PI }); assert.ok(toCity(body.p[0], body.p[2])[0] > -186 && body.p[1] > -0.4, 'up the stair');
});
ok('nobody is carried who has not stood still there, and nobody is taken under', () => {
  const A = geru({ at: [-192.75, -3.9, 10.3] }); A.run(1.5); A.L.g.still = 0; for (let i = 0; i < 9; i++) { A.L.g.still = 0; A.run(1); } assert.equal(A.L.g.mode, 'lie');
  for (let i = 0; i < 9; i++) A.L.struck({ kind: 'thread', at: [-192.7, -4, 10], dir: [0, -1, 0], power: 1, thing: {} }, A.body, { ring: {} }); A.L.does.sink(); A.run(1); assert.ok(A.S.sunk === 0 && A.L.g.on, 'with somebody on him he stays up');
});
ok('what strikes Geru goes into him: a ring comes back, he goes under and comes up behind', () => {
  const G = geru({ at: [-187, -0.9, 10.5] }), R = { mode: 'out', p: [0, 0, 0] }, c = { ring: R }, hit = (kind, thing = {}) => G.L.struck({ kind, at: [-192.7, -4, 10], dir: [-1, 0, 0], power: 0.7, thing }, G.body, c); hit('ring', R); assert.equal(R.mode, 'back'); G.run(2); assert.ok(R.p[1] < -5, 'it is in the water'); G.run(2); assert.ok(R.p[1] > -4.3 && !G.L.g.ring, 'and given back'); assert.ok(G.said.includes('gave')); assert.ok(G.rings.length > 1);
  const a = { life: 3 }; hit('arrow', a); assert.equal(a.life, 0); G.who.yaw = -Math.PI / 2; for (let i = 0; i < 4; i++) hit('whirl'); assert.equal(G.L.g.mode, 'under'); assert.equal(G.L.mark({}), null); G.run(16); assert.equal(G.L.g.mode, 'lie'); assert.equal(G.S.sunk, 0); assert.ok(G.L.mark({}).r > 0);
  const H = geru({ at: [-181, 0.9, 7] }); H.L.struck({ kind: 'bind', at: [-192.7, -4, 10], dir: [-1, 0, 0], power: 1, thing: {} }, H.body, c); H.run(1.4); assert.ok(H.L.g.on, 'who pulls at him is pulled, on to his back');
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
// Seshem's life the same way, and somebody who goes after him, along the way he went, at a walk or a run
function seshem({ at = [-160, 0, 0], pace = 4.6 } = {}) {
  const S = { p: V3(), yaw: 0, size: 1, v: 0, look: V3() }, who = { here: true, p: V3(...at), head: V3(at[0], at[1] + 1.6, at[2]), speed: 0, still: 0, yaw: 0, inHall: false }, said = [], eye = { p: V3(at[0] - 4, 2, at[2]) }; let roll = 5, t = 10, trail = [];
  const L = createSeshemLife({ D: { S }, who, eye, seen: () => true, tell: (e) => { if (e.type === 'line') said.push(e.place ? `${e.of} ${e.place}` : e.of); }, rand: (a = 1, b) => { roll = (roll * 16807) % 2147483647; const u = roll / 2147483647; return b === undefined ? u * a : a + (b - a) * u; } });
  const step = (follow) => { const dt = 1 / 30; t += dt; const p = trail[0]; who.speed = 0; if (follow && p && Math.hypot(S.p.x - who.p.x, S.p.z - who.p.z) > 3) { const d = Math.hypot(p[0] - who.p.x, p[1] - who.p.z), s = Math.min(d, pace * dt); if (d > 0.01) { who.p.x += ((p[0] - who.p.x) / d) * s; who.p.z += ((p[1] - who.p.z) / d) * s; who.speed = pace; } if (d < 0.3) trail.shift(); } who.p.y = footing(who.p.x, who.p.z, who.p.y); who.head.set(who.p.x, who.p.y + 1.6, who.p.z); { const h = Math.atan2(S.p.x - who.p.x, S.p.z - who.p.z) + 0.05; eye.p.set(who.p.x - Math.sin(h) * 4, 2, who.p.z - Math.cos(h) * 4); } L.update(dt, t, null, 0); trail.push([S.p.x, S.p.z]); };
  return { L, S, who, said, run: (secs, { follow = true, each = () => {} } = {}) => { for (let i = 0; i < secs * 30; i++) { step(follow); if (each(i / 30) === false) return i / 30; } return secs; }, clear() { trail = [[S.p.x, S.p.z]]; } };
}
ok('there is a way on foot from each of the places Seshem knows to every other, clear of walls and water', () => {
  const all = [[-160, 0], ...LEAD_IDS.map((k) => LEADS[k].at), ...HAUNTS.map((h) => h.at)]; for (const p of all) assert.ok(roomAt(...p), `no room to stand at ${p}`);
  for (const p of all) for (const q of [all[0], all[2], all[7]]) { if (p === q) continue; const w = findWay(p, q); assert.ok(w, `no way from ${p} to ${q}`); let was = p; for (const x of w) { assert.ok(straight(was, x), `${was} to ${x} is not clear`); was = x; } assert.ok(Math.hypot(was[0] - q[0], was[1] - q[1]) < 1); }
  assert.equal(findWay([-160, 0], [-900, 0]) === null || Math.abs(findWay([-160, 0], [-900, 0]).at(-1)[0]) < 200, true, 'none goes over the river');
});
ok('he leads somebody to every place he knows: ahead of them, in sight, never through a wall', () => {
  for (const id of LEAD_IDS) {
    const G = seshem({ at: [-138, 0, 2] }); G.L.g.met = true; G.run(0.1); G.clear(); assert.ok(G.L.lead(id), id); let far = 0, fast = 0, bad = null, was = [G.S.p.x, G.S.p.z], stood = 0;
    const secs = G.run(260, { each: () => { const S = G.S; if (!roomAt(S.p.x, S.p.z)) bad = [S.p.x, S.p.z]; fast = Math.max(fast, Math.hypot(S.p.x - was[0], S.p.z - was[1]) * 30); was = [S.p.x, S.p.z]; stood = S.v < 0.1 ? stood + 1 : 0; far = Math.max(far, G.who.speed ? Math.hypot(S.p.x - G.who.p.x, S.p.z - G.who.p.z) : 0); return !G.said.includes(`there ${id}`); } });
    assert.ok(secs < 250, `${id}: they never arrived; ${JSON.stringify([G.S.p, G.who.p, G.L.g.mode])}`); assert.equal(bad, null, `${id}: in a wall at ${bad}`); assert.ok(fast < SWIFT + 1.5, `${id}: ${fast} m/s`); assert.ok(far < 26, `${id}: out of sight, ${far} m`); assert.ok(Math.hypot(G.who.p.x - LEADS[id].at[0], G.who.p.z - LEADS[id].at[1]) < 14, id);
  }
});
ok('who does not follow is waited for, looked for once, and let be', () => {
  const G = seshem(); G.L.g.met = true; G.run(0.1); G.L.lead('lake'); G.run(8, { follow: false }); assert.equal(G.L.g.mode, 'lead'); const d = Math.hypot(G.S.p.x - G.who.p.x, G.S.p.z - G.who.p.z); assert.ok(d > 6 && d < 25, `he waits in sight, ${d} m off`); assert.equal(G.S.v, 0);
  let near = 99; G.run(20, { follow: false, each: () => { near = Math.min(near, Math.hypot(G.S.p.x - G.who.p.x, G.S.p.z - G.who.p.z)); } }); assert.ok(near < 4.5, `he comes back for them: ${near}`); G.run(40, { follow: false }); assert.notEqual(G.L.g.mode, 'lead');
});
ok('he comes to meet somebody once, and shows whoever stays by him the next thing', () => {
  const G = seshem(); G.run(30, { follow: false }); assert.ok(G.said.includes('meet')); assert.equal(G.said.filter((s) => s === 'meet').length, 1); assert.ok(G.said.includes('lead gate'), G.said.join());
});
ok('nothing thrown at Seshem lands on him, and he is back to play', () => {
  for (const kind of ['ring', 'arrow', 'fire', 'thread', 'whirl', 'slam', 'tone', 'bind']) {
    const G = seshem({ at: [-128, 0, 0] }); G.L.g.met = true; G.run(1, { follow: false }); const p = { ...G.S.p }, thing = { target: {} }; G.L.struck({ kind, at: [p.x, 0.5, p.z], dir: [-1, 0, 0], power: 1, thing }, null, null, []); if (kind === 'ring') assert.equal(thing.target, null);
    G.run(0.6, { follow: false }); if (!['tone', 'bind'].includes(kind)) assert.ok(Math.hypot(G.S.p.x - p.x, G.S.p.z - p.z) > 0.9, `${kind}: he is still there`); let bad = 0; G.run(14, { follow: false, each: () => { if (!roomAt(G.S.p.x, G.S.p.z)) bad++; } }); assert.equal(bad, 0, kind); assert.equal(G.L.g.act, null, `${kind}: he stops`);
  }
  const G = seshem({ at: [-137, 0, 0] }); G.L.g.met = true; G.run(1, { follow: false }); for (let i = 0; i < 4; i++) { G.L.struck({ kind: 'arrow', at: [0, 0, 0], dir: [0, 0, 1], power: 1, thing: {} }, null, null, []); G.run(0.5, { follow: false }); } assert.ok(G.said.includes('rings'));
});
// Remet's day, with bodies that are only numbers
function remet({ at = [-160, 0, 0], light = 'pale' } = {}) {
  const who = { here: true, p: V3(...at), head: V3(at[0], at[1] + 1.6, at[2]), speed: 0, still: 0, yaw: 0 }, said = []; let roll = 11, t = 5; const D = { add: (look) => ({ look, S: { p: V3(), yaw: 0, v: 0, pose: 'stand', carry: 'none', say: 0, look: null }, group: { visible: false } }) };
  const L = createRemetLife({ D, who, seen: () => true, tell: (e) => { if (e.type === 'line') said.push(e.of); }, rand: (a = 1, b) => { roll = (roll * 16807) % 2147483647; const u = roll / 2147483647; return b === undefined ? u * a : a + (b - a) * u; } });
  return { L, who, said, light, out: () => L.list.filter((p) => p.stops), run(secs, each = () => {}) { for (let i = 0; i < secs * 30; i++) { t += 1 / 30; L.update(1 / 30, t, null, this.light); each(); } return this; } };
}
ok('the people of the city are where their day has them, at every hour, and none of them walks through a wall', () => {
  const G = remet(), sizes = {}; for (const light of ['pale', 'dusk', 'night']) {
    G.light = light; let bad = null, fast = 0; const was = new Map(), carried = new Set(), trips = new Set(); G.run(1).run(150, () => { for (const p of G.out()) { const S = p.body.S, q = was.get(p); if (q) fast = Math.max(fast, Math.hypot(S.p.x - q[0], S.p.z - q[1]) * 30); was.set(p, [S.p.x, S.p.z]); if (S.carry !== 'none') carried.add(p.id); if (p.going) trips.add(p.id); if (p.stops[p.at].on === undefined && S.p.x > -184.5 && ![[0, 0], [0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]].some(([x, z]) => roomAt(S.p.x + x, S.p.z + z))) bad = `${p.id} at ${S.p.x.toFixed(1)}, ${S.p.z.toFixed(1)}`; } });
    assert.equal(bad, null, `${light}: ${bad}`); assert.ok(fast < 2, `${light}: ${fast} m/s`); sizes[light] = G.out().length; if (light === 'pale') { for (const id of ['porter1', 'loaves', 'water1', 'buyer1', 'bringer1']) assert.ok(carried.has(id), id); assert.ok(trips.size > 9); } if (light === 'night') assert.ok(carried.has('lamp'));
  }
  assert.ok(sizes.pale > 20 && sizes.dusk > 14 && sizes.night > 5 && sizes.night < 12, JSON.stringify(sizes)); for (const s of STALLS) assert.ok(roomAt(...s.at) && FOLK.some((f) => f.id === s.id && f.day[0].at === s.at), s.id);
});
ok('what is thrown at one of them is caught, and all who can see it stop and look; whoever goes on is stood round', () => {
  const G = remet({ at: [-152, 0, 13.4] }); G.L.g.met = true; G.run(2); const p = G.L.nearest().p, S = p.body.S, hit = (kind, thing = {}) => { G.L.struck({ kind, at: [S.p.x, 1, S.p.z], dir: [0, 0, 1], power: 1, thing }, null, null, []); }, ring = { mode: 'out', target: {} }, arrow = { life: 3 };
  hit('ring', ring); assert.equal(ring.mode, 'back'); assert.equal(ring.target, null); assert.ok(G.said.includes('ring caught')); G.run(1); const near = G.out().filter((q) => Math.hypot(q.body.S.p.x - G.who.p.x, q.body.S.p.z - G.who.p.z) < 12); assert.ok(near.length >= 4); for (const q of near) { assert.equal(q.body.S.look, G.who.head, q.id); assert.ok(q.body.S.v < 0.1, q.id); }
  hit('arrow', arrow); assert.equal(arrow.life, 0); G.run(1); hit('fire'); assert.ok(G.said.includes('ring'), G.said.join()); let closest = 0; G.run(12, () => { closest = Math.max(closest, G.out().filter((q) => Math.hypot(q.body.S.p.x - G.who.p.x, q.body.S.p.z - G.who.p.z) < 4.6).length); }); assert.ok(closest >= 6, `${closest} came`);
  assert.equal(G.out().length, FOLK.filter((f) => f.day || f.shop).length, 'nobody is gone'); G.run(110); assert.equal(G.L.g.ring, 0); const back = G.L.list.find((q) => q.id === 'bread'); assert.ok(Math.hypot(back.body.S.p.x - STALLS[0].at[0], back.body.S.p.z - STALLS[0].at[1]) < 0.4, 'and they go back to their work'); assert.equal(back.body.S.pose, 'sell');
});
ok('whoever is spoken to of them stops for it, and the one who answers is the nearest', () => {
  const G = remet({ at: [-155.4, 0, 14.0] }); G.run(3); assert.ok(G.said.includes('meet')); G.L.heed(20); G.run(1); assert.equal(G.L.g.with.id, 'bread'); assert.equal(G.L.doing(), 'bread'); G.L.does.bring(); assert.ok(G.said.includes('gift')); assert.ok(G.L.marks([]).length >= 3); G.L.does.go(); assert.equal(G.L.g.with, null);
});
ok('nothing in the city can take a life from them: none of them has one to take', () => {
  const src = ['gods', 'nedjem', 'ashat', 'medjat', 'geru', 'geru-life', 'seshem', 'seshem-life', 'remet', 'remet-life', 'remet-things', 'remet-town', 'hearth', 'paths', 'blows', 'night', 'overhead', 'stage'].map((n) => read(`src/game/city/${n}.js`)).join('\n').replace(/\/\/.*$/gm, ''); assert.equal(/\.hp\b|\b(health|hurt|die|dead|killed?)\b\s*[=(:.]/i.exec(src)?.[0], undefined); assert.match(read('src/game/city/gods.js'), /export const BIG = 9\.4/);
});

console.log('\nwhat is drawn in the sky:');
ok('every drawing is lines within reach, and is flown evenly by as many as there are', () => {
  assert.ok(SHAPE_NAMES.length >= 12); for (const [name, lines] of Object.entries(SHAPES)) { assert.ok(lines.length && lines.every((l) => l.length > 1 && l.every(([x, y]) => Math.abs(x) <= 1.2 && Math.abs(y) <= 1.2)), name); const F = flown(lines, 300); assert.ok(F, name); }
  assert.equal(readLines(''), null); assert.equal(readLines('hello | there'), null); const own = readLines('-1,0 1,0 | 0,-1 0,1'); assert.equal(own.length, 2); const long = readLines(Array(30).fill(Array(90).fill('0.1,0.2 0.3,0.1').join(' ')).join(' | ')); assert.ok(!long || long.length <= 12 && long.every((l) => l.length <= 60));
});

console.log('\nwhat it is made of:');
const ART = join(ROOT, 'src/game/city/art'), art = (f) => readFileSync(join(ART, f)), LIGHTS = ['in', 'out'].flatMap((b) => ['sky', 'pale', 'dusk', 'fire'].map((n) => `light-${b}-${n}.pack`)), FIGURES = ['ram', 'king', 'nedjem', 'medjat', 'geru', 'seshem', 'remet'].map((n) => n + '.pack'), SHEETS = ['colour', 'relief', 'colour-lite', 'relief-lite'].map((n) => n + '.ktx2');
ok('everything it fetches is here and nothing else, and is no heavier than it was made', () => {
  const size = Object.fromEntries(readdirSync(ART).filter((n) => !n.startsWith('.')).map((n) => [n, statSync(join(ART, n)).size])); assert.deepEqual(Object.keys(size).sort(), ['first.webp', ...LIGHTS, ...FIGURES, ...SHEETS].sort()); for (const [n, k] of Object.entries(size)) assert.ok(k > 5e4, `${n} is missing`);
  assert.ok(Object.values(size).reduce((a, b) => a + b, 0) < 17e6, 'the city has grown past 17 MB'); assert.ok(COMPRESSIBLE.has('.pack'), 'a pack is laid out to be squeezed on its way');
  for (const hour of ['pale', 'dusk', 'night']) { assert.ok(FIRST(hour).every((f) => size[f])); assert.ok(FIRST(hour).reduce((a, f) => a + size[f], 0) < 420e3, 'the first look is small'); }
});
ok('its bodies and its light, as packed: whole, and in reason', () => {
  for (const f of FIGURES) for (const m of unpackFigures(art(f))) {
    assert.equal(m.idx.length % 3, 0); let far = 0; for (const i of m.idx) far = Math.max(far, i); assert.equal(far, m.n - 1, `${m.name}: every corner is used`); for (let i = 0; i < m.n; i += 7) { const l = Math.hypot(m.nor[3 * i], m.nor[3 * i + 1], m.nor[3 * i + 2]); assert.ok(l > 118 && l < 134, `${m.name}: a way out of its skin`); }
    assert.ok(m.pos.every(Number.isFinite)); if (m.bone) for (let i = 0; i < m.n; i += 5) { let w = 0; for (let k = 0; k < 4; k++) { w += m.bone[8 * i + 4 + k]; assert.ok(m.bone[8 * i + k] < m.bones.length); } assert.ok(Math.abs(w - 255) <= 3, `${m.name}: carried by its bones, whole`); }
  }
  const seen = new Set(); for (const f of LIGHTS) for (const g of unpackLight(art(f))) for (const [name, { e, d }] of Object.entries(g.parts)) { seen.add(g.box + name); assert.equal(f, `light-${['in', 'out'][g.box]}-${name}.pack`); assert.equal(e.length, 3 * g.n[0] * g.n[1] * g.n[2]); assert.equal(d.length, e.length); assert.ok(e.some((v) => v > 100)); } assert.equal(seen.size, 8);
});
ok('what is packed comes out as it went in', () => {
  // a sheet with a seam along it (two corners at one place, told apart by their colours), a piece on its own, and one corner on a third triangle
  const P = [], idx = [], X = 9, at = (x, y, s) => (s * (X + 1) + y) * (X + 1) + x; let seed = 7; const any = (n) => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % n;
  for (let s = 0; s < 2; s++) for (let y = 0; y <= X; y++) for (let x = 0; x <= X; x++) P.push([x * 0.1 + s, y * 0.07, Math.sin(x + s) * 0.2]); for (let s = 0; s < 2; s++) for (let y = 0; y < X; y++) for (let x = 0; x < X; x++) idx.push(at(x, y, s), at(x + 1, y, s), at(x, y + 1, s), at(x + 1, y, s), at(x + 1, y + 1, s), at(x, y + 1, s)); idx.push(at(0, 0, 0), at(X, X, 1), at(3, 3, 1));
  const n = P.length, lo = [0, 1, 2].map((k) => Math.min(...P.map((p) => p[k]))), hi = [0, 1, 2].map((k) => Math.max(...P.map((p) => p[k]))), bytes = (k) => Uint8Array.from({ length: k * n }, () => any(256)), m = { name: 'x', n, lo, hi, bones: [{ n: 'a', p: -1, at: [0, 0, 0] }], idx: Uint16Array.from(idx), q: Uint16Array.from(P.flatMap((p) => p.map((v, k) => Math.round(((v - lo[k]) / (hi[k] - lo[k])) * PLACE)))), nor: Int8Array.from({ length: 3 * n }, () => any(255) - 127), t1: bytes(4), t2: bytes(4), line: Float32Array.from({ length: n }, () => any(9000) / LINES - 20), cut: bytes(2), bone: bytes(8) };
  const [b] = unpackFigures(packFigures([m]).buffer), row = (o, i) => [...o.nor.slice(3 * i, 3 * i + 3), ...o.t1.slice(4 * i, 4 * i + 4), ...o.t2.slice(4 * i, 4 * i + 4), ...o.cut.slice(2 * i, 2 * i + 2), ...o.bone.slice(8 * i, 8 * i + 8), Math.round(o.line[i] * LINES)].join(), tri = (o) => { const L = []; for (let t = 0; t < o.idx.length; t += 3) { const v = [0, 1, 2].map((k) => row(o, o.idx[t + k])); L.push([0, 1, 2].map((r) => v[r] + '|' + v[(r + 1) % 3] + '|' + v[(r + 2) % 3]).sort()[0]); } return L.sort(); };
  assert.equal(b.n, n); assert.deepEqual(tri(b), tri(m)); const where = new Map(P.map((p, i) => [row(m, i), p])); for (let i = 0; i < n; i++) where.get(row(b, i)).forEach((v, k) => assert.ok(Math.abs(v - b.pos[3 * i + k]) < 1e-3));
  const N = [5, 4, 3], g = { box: 1, n: N, o: [1, 2, 3], s: [4, 5, 6], parts: { sky: { e: Uint8Array.from({ length: 180 }, () => any(256)), d: Int8Array.from({ length: 180 }, () => any(249) - 124) } } }, [l] = unpackLight(packLight([g])); assert.deepEqual([...l.parts.sky.e], [...g.parts.sky.e]); assert.deepEqual([l.box, l.n, l.o, l.s], [1, N, [1, 2, 3], [4, 5, 6]]); l.parts.sky.d.forEach((v, i) => assert.ok(Math.abs(v - g.parts.sky.d[i]) <= 2));
});
ok('what the eye is on comes first: by the hour, and by where one stands', () => {
  const all = [...LIGHTS, ...FIGURES, 'first.webp', 'basis', ...SHEETS, 'milky-way', 'moon'], order = (N) => [...all].sort((a, b) => turnOf(a, N) - turnOf(b, N)), before = (N, ...f) => { const O = order(N); f.reduce((a, b) => { assert.ok(O.indexOf(a) < O.indexOf(b), `${JSON.stringify(N)}: ${a} before ${b}`); return b; }); };
  before({ hour: 'pale' }, 'ram.pack', 'first.webp', 'light-out-sky.pack', 'light-out-pale.pack', 'nedjem.pack', 'king.pack', 'light-in-sky.pack', 'light-in-pale.pack', 'basis', 'colour-lite.ktx2', 'relief-lite.ktx2', 'light-out-dusk.pack', 'colour.ktx2', 'relief.ktx2', 'milky-way', 'moon');
  before({ hour: 'night' }, 'first.webp', 'light-out-fire.pack', 'light-out-sky.pack', 'nedjem.pack', 'light-in-fire.pack', 'milky-way', 'basis', 'light-out-pale.pack', 'moon', 'colour.ktx2');
  before({ hour: 'dusk', inside: true }, 'first.webp', 'medjat.pack', 'light-in-sky.pack', 'light-in-dusk.pack', 'light-in-fire.pack', 'nedjem.pack', 'light-out-sky.pack', 'light-in-pale.pack');
});
{ // the line itself, with a clock of its own
  const make = (rate, over = {}) => { let t = 0; const log = [], due = [], wait = (ms) => new Promise((r) => due.push([t + ms, r])), out = new Set(); let most = 0; const go = async (n = 400) => { for (let i = 0; i < n; i++) { for (let k = 0; k < 12; k++) await null; if (!due.length) return; due.sort((a, b) => a[0] - b[0]); const [at, r] = due.shift(); t = Math.max(t, at); r(); } };
    const L = createLine({ at: (f) => f, clock: () => t, wait, get: async (f) => { log.push(f); out.add(f); most = Math.max(most, out.size); const n = f.endsWith('.ktx2') ? 2e6 : 1e5; if (over.fail?.(f, log)) { out.delete(f); throw new Error('cut off'); } await wait(100 + n / rate); out.delete(f); return { ok: true, headers: { get: () => String(n) }, arrayBuffer: async () => new ArrayBuffer(8) }; }, ...over.line }); return { L, log, go, most: () => most, out, now: () => t }; };
  const some = ['relief-lite.ktx2', 'colour-lite.ktx2', 'king.pack', 'nedjem.pack', 'light-out-sky.pack', 'light-in-sky.pack'], order = ['light-out-sky.pack', 'nedjem.pack', 'king.pack', 'light-in-sky.pack', 'colour-lite.ktx2', 'relief-lite.ktx2'];
  { const q = make(200); let both = 0; const got = some.map((f) => q.L.ask(f).then(() => { if (f === 'colour-lite.ktx2') both = q.log.includes('relief-lite.ktx2') ? 1 : 0; })); let rest = 0; q.L.rest(() => { rest += 1; }); await q.go(); await Promise.all(got); assert.deepEqual(q.log, order, 'in their order, whatever order they were asked for in'); assert.equal(q.most(), 2, 'a slow line: two small things at once'); assert.equal(both, 0, 'and a large one alone'); assert.equal(q.L.quick(), false); assert.equal(rest, 1); }
  { const q = make(40000), g0 = q.L.ask('colour-lite.ktx2'); await q.go(); await g0; assert.equal(q.L.quick(), true); assert.ok(2e6 / 150 > FAST); const got = some.map((f) => q.L.ask(f)); await q.go(); await Promise.all(got); assert.equal(q.most(), LANES, 'a quick one: several'); }
  { let n = 0; const q = make(200, { fail: (f) => f === 'nedjem.pack' && n++ < 2 }), g = q.L.ask('nedjem.pack'); await q.go(); await g; assert.equal(q.log.length, 3, 'asked for again when the connection breaks'); }
  { const q = make(200, { fail: () => true }), g = q.L.ask('king.pack').then(() => 'came', () => 'lost'), h = q.L.ask('milky-way').catch(() => 'lost'); await q.go(); assert.equal(await g, 'lost'); assert.equal(q.log.filter((f) => f === 'king.pack').length, AGAIN.length + 2, 'and given up in the end'); await h; }
  { const q = make(200, { line: { already: { 'ram.pack': Promise.resolve('here') }, by: { moon: async () => 'by the sky' } } }), a = q.L.ask('ram.pack'), m = q.L.ask('moon'); await q.go(); assert.equal(await a, 'here'); assert.equal(await m, 'by the sky'); assert.deepEqual(q.log, [], 'what was asked for before is not asked for twice'); }
  { const q = make(200), lost = []; for (const f of some) q.L.ask(f).catch(() => lost.push(f)); await q.go(1); q.L.close(); await q.go(); assert.ok(q.log.length <= 2 && lost.length >= 4, 'left: nothing more is asked for'); await assert.rejects(q.L.ask('king.pack')); assert.ok(q.L.left); }
  passed += 1; console.log('  ok it is asked for in a line: in order, two small things at once or one large, more on a quick connection, again when it breaks, and no more once the city is left');
}
ok('the walls come as fine as the line and the screen can take', () => {
  const S = (o) => sizes({ quick: false, lite: false, hand: false, save: false, ...o }).map(([k, t]) => k + t).join(' '), plain = 'colour-lite relief-lite'; assert.equal(S({ quick: true }), 'colour relief'); assert.equal(S({}), plain + ' colour relief'); assert.equal(S({ hand: true }), plain); assert.equal(S({ hand: true, quick: true }), 'colour relief-lite'); assert.equal(S({ lite: true, quick: true }), plain); assert.equal(S({ save: true, quick: true }), plain);
});
ok('its own AI stands by the river\'s water, not in the air over it: the Nile lies lower than every other water here', () => {
  const m = read('src/game/view.js').match(/B\.step\(dt, K\.body, \{ floor: (.*?), speaking: h\.speaking/), world = createCityWorld(), floor = new Function('K', `return ${m[1]};`)({ world });
  const [x, z] = toWorld(-300, 0), low = floor(x, z), b = createBeside(); assert.ok(low < -3, `the river lies at ${low}`);
  for (let i = 0; i < 120; i++) b.step(1 / 60, { p: [x, low, z], v: [0, 0, 0], yaw: 0, grounded: true, flying: false }, { floor });
  assert.ok(Math.abs(b.p[1] - low) < 0.1, `it is at ${b.p[1]}, they are at ${low}`); assert.equal(b.floorY, floor(b.p[0], b.p[2]), 'and its robe is told so');
  const sea = new Function('K', `return ${m[1]};`)({ world: { ground: { floor: () => -9 } } }); assert.equal(sea(0, 0), 0, 'and by every other water, on top of it');
});
ok('its night sky is the true one: Orion high in the south at midwinter, the Dipper never far from the pole, each by the name it had here', () => {
  const at = (iso) => Date.parse(iso), ids = (l) => l.map((o) => o.id), up = overhead(at('-000973-12-25T18:36:00Z')), o = up.find((x) => x.id === 'orion');
  assert.ok(ids(up).includes('sirius') && ids(up).includes('dipper')); assert.equal(sideOf(o.way), 'south'); assert.ok(o.alt > 45 && o.alt < 65, `Orion at ${o.alt}`); assert.ok(!ids(overhead(at('-000973-06-25T18:36:00Z'))).includes('orion'), 'and not at midsummer');
  for (const m of ['01', '04', '07', '10']) { const d = overhead(at(`-000973-${m}-25T18:36:00Z`), -90).find((x) => x.id === 'dipper'); assert.ok(d.way[2] < 0.1, `the Dipper is in the north in ${m}`); }
  for (const x of up) { const l = Math.hypot(...x.way); assert.ok(Math.abs(l - 1) < 0.02, `${x.id} ${l}`); assert.ok(OVERHEAD[x.id].god); assert.ok(SIDES.includes(sideOf(x.way))); } for (const id of Object.keys(SKYWARD)) assert.match(OVERHEAD[id].line, /in Thebes/);
  assert.equal(lookedAt(up, o.way).id, 'orion'); assert.equal(lookedAt(up, [0, -1, 0]), null); assert.deepEqual([[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]].map(sideOf), ['north', 'east', 'south', 'west']);
});
ok('all its code is asked for together, and nothing that is not its code', () => {
  const graph = (f, seen = new Set()) => { f = resolve(f); if (seen.has(f)) return seen; seen.add(f); for (const m of readFileSync(f, 'utf8').matchAll(/^\s*(?:import|export)\s[^'"]*?from\s*['"](\.[^'"]+)['"]|^\s*import\s*['"](\.[^'"]+)['"]/gm)) graph(resolve(dirname(f), m[1] || m[2]), seen); return seen; };
  const G = join(ROOT, 'src/game'), here = join(G, 'city'), have = graph(join(G, 'view.js')), all = new Set(['city/stage.js', 'city/world.js', 'sky.js'].flatMap((f) => [...graph(join(G, f))])); assert.deepEqual([...CODE].sort(), [...all].filter((f) => !have.has(f)).map((f) => relative(here, f)).map((f) => (f.startsWith('.') ? f : './' + f)).sort(), 'door.js CODE');
  assert.match(read('src/game/city/stage.js'), /import\('\.\.\/sky\.js'\)/);
});
ok('nobody pays for the city who does not go there', () => {
  const door = read('src/game/city/door.js'); assert.doesNotMatch(door, /^import .*(stage|plan|gods|speak|build|world)\.js/m); assert.match(door, /import\('\.\/stage\.js'\)/);
  const view = read('src/game/view.js'); assert.deepEqual([...view.matchAll(/from '\.\/city\/([a-z]+)\.js'/g)].map((m) => m[1]), ['door']);
});
{ // a ship that climbs out of the air goes on the way it was looking: a place's own spot says which way the BODY stood
  const m = readFileSync(new URL('../src/game/view.js', import.meta.url), 'utf8').match(/from = sh && !asked \? (\{.*?\}) : null, make/), way = (place) => new Function('K', 'sh', 'spotNow', 'CITY_AT', `return ${m[1]}`)({ place, eye: { yaw: 1, pitch: 0.2 } }, { thr: 3 }, () => ({ lat: 5, lon: 6, yaw: 1 + Math.PI }), CITY_AT);
  for (const p of ['earth', 'city', 'island']) assert.equal(way(p).yaw, 1, p); assert.equal(way('earth').lat, 5); assert.equal(way('city').lat, CITY_AT.lat); console.log('  ok out of the air, the way it was looking');
}
console.log(`\n${passed} checks passed.`);
