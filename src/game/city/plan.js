// plan.js — KARNAK, IN NUMBERS: the temple of Amun at Thebes as it stood in 974 BC, from the river to the great hall; what
// it asks of a body, of the eye and of whatever flies. No page, no three: the suite runs it, stage.js draws it, and the
// baker of the hall's light (scripts/city/light.mjs) walks the same walls. Asked for on 25 December 2026:
// an ancient city whole and in use, not a ruin, whose beings, the animals too, are AI gods that nobody can kill. CITY.md says what is known here, what is likely, and what is only made.
//
// The frame: `a` runs along the temple's axis, inward from the front of its gate, `y` up, `c` across it, to the right of
// whoever walks in (south). The axis points 27 degrees south of east, to where the Sun rises at midwinter. In the world
// (x east, z south) the origin is the middle of the gate's front, on the ground.
import { BODY, STEP_UP } from '../world.js';
import { solveBoxes, inBox, rayBox } from '../solids.js';

export const CITY = { name: 'Karnak', lat: 25.7188, lon: 32.6573, site: 'sol/earth/25.7188,32.6573' };
export const AXIS = (27 * Math.PI) / 180;                                  // south of east
const UA = Math.cos(AXIS), UC = Math.sin(AXIS);
export const toWorld = (a, c) => [a * UA - c * UC, a * UC + c * UA];
export const toCity = (x, z) => [x * UA + z * UC, -x * UC + z * UA];
// the way a body faces (body.js: forward is sin yaw, cos yaw) from a way in the city's frame
export const yawOf = (da, dc) => { const [x, z] = toWorld(da, dc); return Math.atan2(x, z); };

// ---- the numbers. Known: the hall's size, its columns' number and rows, the twelve great ones' height, the gate's place,
// the flagstaffs in their notches, the shrine and the temple in the court. Likely: how high the towers stood, the roof's
// windows' bars, how many rams.
export const PYLON = { a0: 0, a1: 14.6, c0: 3.3, c1: 49.7, tall: 34, batter: 0.07, gate: 20, gateTop: 26.5, cornice: 2.2, out: 1.1, masts: [13.5, 22, 32, 40.5], mastTall: 42, groove: [2.2, 1.6, 24] };
export const HALL = { a0: 14.6, a1: 66.6, c: 51.5, wall: 2, mid: 40.6 };
export const GREAT = { r: 1.72, foot: 2.35, plinth: 0.55, tall: 16.3, top: 19.5, rim: 2.7, abacus: 20.9, beam: 22.8, roof: 23.9, rows: [-5.6, 5.6], step: 7.6 };
export const SMALL = { r: 1.36, foot: 1.95, plinth: 0.45, tall: 9.7, top: 11.9, rim: 1.62, abacus: 13.1, beam: 14.6, roof: 15.7, rows: [12, 17.3, 22.6, 27.9, 33.2, 38.5, 43.8], step: 5.5 };
export const RIVER = { shore: -186, level: -4.2, bed: -9 };
export const QUAY = { a0: -186, a1: -170, c: 8, top: 0.9 };
export const AVENUE = { a0: -166, a1: -10, c: 9, step: 4.3, long: 4.4, wide: 1.5, plinth: 1.35 };
export const SETI = { a0: -72, a1: -51, c0: -40.5, c1: -24, tall: 7.1 };
export const RAMESSES = { a0: -38, a1: -10.5, c0: 24, c1: 84.5, tall: 14 };
export const TOWN = { a0: -128, a1: 286, c0: -150, c1: 303, tall: 11, thick: 7 };        // the temple's own great wall of brick
// what stood behind and beside, as near as we could place it (known: that each was there, their order, the lake's size; likely:
// just where): the four gates of the way that goes south to Mut's temple, one behind another; the lake; Khonsu's temple, new then
export const SOUTH = [{ a: 96, c: 92, wide: 63, thick: 10, tall: 24 }, { a: 99, c: 152, wide: 48, thick: 9, tall: 25 }, { a: 104, c: 226, wide: 64, thick: 10, tall: 27 }, { a: 110, c: 306, wide: 60, thick: 10, tall: 26 }];
export const LAKE = { a0: 146, a1: 270, c0: 74, c1: 154, level: -1.5, bed: -4.2, steps: 6 };
export const KHONSU = { a0: -77, a1: -47, c0: 214, c1: 286, tall: 9.5, gate: { half: 17.2, thick: 7, tall: 18 } };
export const GIRDLE = { a0: 112, a1: 262, c: 45, thick: 2.4, tall: 9 };                     // Thutmose III's wall of stone round the back of the temple

export const columns = (() => {
  const out = [];
  for (const c of GREAT.rows) for (let i = 0; i < 6; i++) out.push({ a: HALL.mid + (i - 2.5) * GREAT.step, c, great: true, i, row: c < 0 ? -1 : 1 });
  for (const side of [-1, 1]) SMALL.rows.forEach((c, k) => { for (let j = 0; j < 9; j++) if (k || (j > 0 && j < 8)) out.push({ a: HALL.mid + (j - 4) * SMALL.step, c: side * c, great: false, i: j, row: side * (k + 2) }); });
  return out;
})();
// the rams along the way: each lies on its block, its head toward the way
export const rams = (() => { const out = [], n = Math.floor((AVENUE.a1 - AVENUE.a0) / AVENUE.step); for (const s of [-1, 1]) for (let i = 0; i <= n; i++) { const a = AVENUE.a0 + 2 + i * AVENUE.step; if (a < AVENUE.a1 - 2) out.push({ a, c: s * AVENUE.c, s }); } return out; })();
// the standing kings before the gate, and those before the temple of Ramesses III
export const kings = [{ a: -4.2, c: -6.9, tall: 11, seat: 1.2 }, { a: -4.2, c: 6.9, tall: 11, seat: 1.2 }, { a: -33, c: 21.2, tall: 6.6, seat: 0.8, turn: 1 }, { a: -15.6, c: 21.2, tall: 6.6, seat: 0.8, turn: 1 }];
// fires, lit at night: [a, height, c]
export const fires = [[-6.6, 1.5, -11.2], [-6.6, 1.5, 11.2], [18.2, 1.5, -3.2], [18.2, 1.5, 3.2], [40.6, 1.5, -9.3], [40.6, 1.5, 9.3], [62.6, 1.5, -3.2], [62.6, 1.5, 3.2], [40.6, 1.5, -25.2], [40.6, 1.5, 25.2],
  // along the way, each between two rams, and on the landing
  ...[-153.25, -123.15, -93.05, -62.95, -32.85].flatMap((a) => [[a, 1.5, -7.7], [a, 1.5, 7.7]]), [-175.4, 2.4, -4.4], [-175.4, 2.4, 4.4]];

// ---- walls and floors, as boxes in the city's frame ({ x0, x1: a; z0, z1: c; y0, y1 }): all a body meets
const box = (x0, x1, z0, z1, y0, y1, k = '') => ({ x0, x1, z0, z1, y0, y1, k });
const B = [];
// the gate's two towers (their lean is `lean`, below), the lintel over the way
for (const s of [-1, 1]) B.push(box(PYLON.a0, PYLON.a1, Math.min(s * PYLON.c0, s * PYLON.c1), Math.max(s * PYLON.c0, s * PYLON.c1), 0, PYLON.tall + PYLON.cornice, 'tower'));
B.push(box(PYLON.a0 + 1.2, PYLON.a1 - 1.2, -PYLON.c0, PYLON.c0, PYLON.gate, PYLON.gateTop, 'lintel'));
// the hall: its side walls, each with a door, and the third gate behind it, its great doors shut
export const DOORS = { a: 40.6, half: 1.7, tall: 6 };
for (const s of [-1, 1]) {
  const c0 = s > 0 ? HALL.c : -HALL.c - HALL.wall, c1 = c0 + HALL.wall;
  B.push(box(HALL.a0, DOORS.a - DOORS.half, c0, c1, 0, SMALL.roof, 'side'), box(DOORS.a + DOORS.half, HALL.a1, c0, c1, 0, SMALL.roof, 'side'), box(DOORS.a - DOORS.half, DOORS.a + DOORS.half, c0, c1, DOORS.tall, SMALL.roof, 'side'));
}
B.push(box(DOORS.a - DOORS.half, DOORS.a + DOORS.half, -HALL.c - HALL.wall + 0.5, -HALL.c - 0.8, 0, DOORS.tall, 'door'));      // the north door is shut, the south one open
B.push(box(HALL.a1, HALL.a1 + 13, -52, 52, 0, 31, 'east'));
// the hall's roofs: the low one each side, the high one over the nave, and the wall of windows between
for (const s of [-1, 1]) B.push(box(HALL.a0, HALL.a1, s > 0 ? 10.9 : -HALL.c - HALL.wall, s > 0 ? HALL.c + HALL.wall : -10.9, SMALL.beam, SMALL.roof, 'roof'), box(HALL.a0, HALL.a1, s > 0 ? 11.1 : -12.9, s > 0 ? 12.9 : -11.1, SMALL.roof, GREAT.beam, 'windows'));
B.push(box(HALL.a0, HALL.a1, -12.9, 12.9, GREAT.beam, GREAT.roof, 'high'));
// the court
B.push(box(SETI.a0, SETI.a1, SETI.c0, SETI.c1, 0, SETI.tall, 'seti'));
B.push(box(RAMESSES.a0, RAMESSES.a1, RAMESSES.c0, RAMESSES.c1, 0, RAMESSES.tall, 'ramesses'));
for (const r of rams) B.push(box(r.a - AVENUE.wide / 2, r.a + AVENUE.wide / 2, r.c - AVENUE.long / 2, r.c + AVENUE.long / 2, 0, AVENUE.plinth, 'ram'), box(r.a - 0.5, r.a + 0.5, r.c - 1.7, r.c + 1.7, AVENUE.plinth, AVENUE.plinth + 1.25, 'ram'));
for (const k of kings) B.push(box(k.a - 1.6 * k.seat, k.a + 1.6 * k.seat, k.c - 1.3 * k.seat, k.c + 1.3 * k.seat, 0, k.tall, 'king'));
// the landing: a platform over the river with two small obelisks, a ramp's worth of steps down to the way, stairs to the water
B.push(box(QUAY.a0, QUAY.a1, -QUAY.c, QUAY.c, RIVER.bed, QUAY.top, 'quay'));
for (let i = 1; i < 3; i++) B.push(box(QUAY.a1, QUAY.a1 + i * 0.9, -3, 3, 0, QUAY.top - i * 0.3, 'step'));
for (const s of [-1, 1]) B.push(box(QUAY.a1 - 3.2, QUAY.a1 - 1.8, s * 6 - 0.7, s * 6 + 0.7, QUAY.top, QUAY.top + 4.2, 'needle'));
for (let i = 0; i < 16; i++) B.push(box(RIVER.shore - 0.45 * (i + 1), RIVER.shore - 0.45 * i, QUAY.c, QUAY.c + 5, RIVER.bed, -0.33 * (i + 1), 'stair'));
// the temple's own wall
{ const T = TOWN, h = T.tall, t = T.thick; const S = SOUTH[3], out = 1.7; B.push(box(T.a0, T.a1, T.c0 - t, T.c0, 0, h, 'brick'), box(T.a0, S.a - S.wide / 2 + 1, T.c1, T.c1 + t, 0, h, 'brick'), box(S.a + S.wide / 2 - 1, T.a1, T.c1, T.c1 + t, 0, h, 'brick'), box(T.a1, T.a1 + t, T.c0 - t, T.c1 + t, 0, h, 'brick'), box(T.a0 - t, T.a0, T.c0 - t, -16, 0, h, 'brick'), box(T.a0 - t, T.a0, 16, T.c1 + t, 0, h, 'brick'), box(T.a0 - t - 2, T.a0 + 1.5, -27, -15, 0, h + 3.2, 'brick'), box(T.a0 - t - 2, T.a0 + 1.5, 15, 27, 0, h + 3.2, 'brick'));
  // (its outer face went in and out: broad piers of brick, a stone's throw apart)
  for (let c = T.c0 + 6; c < T.c1 - 6; c += 23) { if (Math.abs(c + 4) > 34) B.push(box(T.a0 - t - out, T.a0 - t + 1, c, c + 8, 0, h, 'pier')); B.push(box(T.a1 + t - 1, T.a1 + t + out, c, c + 8, 0, h, 'pier')); }
  for (let a = T.a0 + 8; a < T.a1 - 8; a += 23) { B.push(box(a, a + 8, T.c0 - t - out, T.c0 - t + 1, 0, h, 'pier')); if (Math.abs(a + 4 - S.a) > S.wide / 2 + 6) B.push(box(a, a + 8, T.c1 + t - 1, T.c1 + t + out, 0, h, 'pier')); } }
// what is past the hall: seen from the air and over the walls, never walked into
export const BEYOND = [box(92, 108, -36, 36, 0, 24, 'east'), box(118, 128, -30, 30, 0, 20, 'east'), box(128, 176, -26, 26, 0, 11, 'inner'), box(200, 240, -22, 22, 0, 9, 'inner')];
export const NEEDLES = [{ a: 85.5, c: -8, tall: 19.5, w: 1.9 }, { a: 85.5, c: 8, tall: 19.5, w: 1.9 }, { a: 113, c: -8.5, tall: 29.6, w: 2.4 }, { a: 113, c: 8.5, tall: 29.6, w: 2.4 }];
// the way south: at each gate two towers and the lintel between them
for (const g of SOUTH) { const z0 = g.c - g.thick / 2, z1 = g.c + g.thick / 2; for (const s of [-1, 1]) B.push(box(Math.min(g.a + s * 3, g.a + s * g.wide / 2), Math.max(g.a + s * 3, g.a + s * g.wide / 2), z0, z1, 0, g.tall, 'south')); B.push(box(g.a - 3, g.a + 3, z0 + 1, z1 - 1, g.tall * 0.52, g.tall * 0.72, 'lintel')); }
{ const G = GIRDLE, k = KHONSU, m = (k.a0 + k.a1) / 2; B.push(box(G.a0, G.a1, -G.c - G.thick, -G.c, 0, G.tall, 'girdle'), box(G.a0, G.a1, G.c, G.c + G.thick, 0, G.tall, 'girdle'), box(G.a1 - G.thick, G.a1, -G.c, G.c, 0, G.tall, 'girdle'));
  B.push(box(k.a0, k.a1, k.c0, k.c1, 0, k.tall, 'khonsu')); for (const s of [-1, 1]) B.push(box(Math.min(m + s * 2.2, m + s * k.gate.half), Math.max(m + s * 2.2, m + s * k.gate.half), k.c1, k.c1 + k.gate.thick, 0, k.gate.tall, 'khonsu')); }
// the lake: walls of stone down to the water, and steps all along its near side
for (let i = 0; i < LAKE.steps; i++) B.push(box(LAKE.a0, LAKE.a1, LAKE.c0 + i * 0.6, LAKE.c0 + (i + 1) * 0.6, LAKE.bed, -0.32 * (i + 1), 'lake'));
for (const b of BEYOND) B.push(b); for (const n of NEEDLES) B.push(box(n.a - n.w / 2, n.a + n.w / 2, n.c - n.w / 2, n.c + n.w / 2, 0, n.tall, 'needle'));
export const boxes = B;

// ---- which boxes and columns are near a place: a grid of 8 m cells over the city
const CELL = 8, grid = new Map(), cellOf = (a, c) => Math.floor(a / CELL) * 4096 + Math.floor(c / CELL);
const into = (list, x0, x1, z0, z1, it) => { for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const k = i * 4096 + j; let g = grid.get(k); if (!g) grid.set(k, (g = { boxes: [], round: [] })); g[list].push(it); } };
for (const b of B) into('boxes', b.x0 - 1, b.x1 + 1, b.z0 - 1, b.z1 + 1, b);
for (const q of columns) { const r = (q.great ? GREAT.foot : SMALL.foot) + 1; into('round', q.a - r, q.a + r, q.c - r, q.c + r, q); }
/** More to stand in the way (town.js: the houses). They stop a body, a shot and the eye; the hall's light is reckoned without them. */
export const stand = (list) => { for (const b of list) into('boxes', b.x0 - 1, b.x1 + 1, b.z0 - 1, b.z1 + 1, b); };
const NONE = { boxes: [], round: [] };
export const near = (a, c) => grid.get(cellOf(a, c)) || NONE;

// the land itself: level ground, the bank, the river's bed, the lake's; and how high the water stands where there is any
export const inLake = (a, c) => a > LAKE.a0 && a < LAKE.a1 && c > LAKE.c0 && c < LAKE.c1;
export const waterAt = (a, c = 0) => (inLake(a, c) ? LAKE.level : RIVER.level);
export function landAt(a, c = 0) { return inLake(a, c) ? LAKE.bed : a > RIVER.shore ? 0 : a > RIVER.shore - 9 ? Math.max(RIVER.bed, ((a - RIVER.shore) / 9) * -RIVER.bed) : RIVER.bed; }
// how far a tower's face has leaned back at a height
export const lean = (y) => PYLON.batter * Math.max(0, Math.min(PYLON.tall, y));

// ---- a body in it (world.js `solve`): out of what it stands in, and what it stands on
export function solveCity(s) {
  let [a, c] = toCity(s.p[0], s.p[2]); const y = s.p[1], was = s.was ? s.was[1] : y, G = near(a, c); let floor = landAt(a, c), ceiling = Infinity;
  for (let k = 0; k < 2; k++) {
    const r = solveBoxes(G.boxes, a, c, y, was, BODY.rad, BODY.tall, STEP_UP); a = r.lx; c = r.lz; floor = Math.max(floor, r.floor); ceiling = Math.min(ceiling, r.ceiling);
    for (const q of G.round) {
      const D = q.great ? GREAT : SMALL, da = a - q.a, dc = c - q.c, d = Math.hypot(da, dc) || 1e-6;
      if (y > D.beam) continue;
      if (d < D.foot + BODY.rad * 0.5) { if (Math.max(y, was) + STEP_UP >= D.plinth) floor = Math.max(floor, D.plinth); else { const m = D.foot + BODY.rad; if (d < m) { a = q.a + (da / d) * m; c = q.c + (dc / d) * m; } continue; } }
      const R = (y + BODY.tall > D.top - 2.4 && y < D.abacus ? D.rim : D.r) + BODY.rad;
      if (d < R) { a = q.a + (da / d) * R; c = q.c + (dc / d) * R; }
    }
  }
  const [x, z] = toWorld(a, c); s.p[0] = x; s.p[2] = z;
  if (y + BODY.tall > ceiling) { s.p[1] = Math.max(floor, ceiling - BODY.tall); if (s.v[1] > 0) s.v[1] = 0; s.rising = false; }
  return floor;
}

// ---- a straight line in it: how far to the first thing it meets (m), up to `far`; from and to in the city's frame
export function lineTo(o, d, far, { soft = 0 } = {}) {
  let best = far; const len = Math.hypot(d[0], d[1], d[2]) || 1, u = [d[0] / len, d[1] / len, d[2] / len], seen = new Set();
  const step = CELL * 0.45, flat = Math.hypot(u[0], u[2]);
  for (let t = 0; t <= best + step; t += flat > 1e-3 ? step / flat : best + 1) {
    const G = near(o[0] + u[0] * t, o[2] + u[2] * t);
    for (const b of G.boxes) { if (seen.has(b)) continue; seen.add(b); const h = rayBox(soft ? { x0: b.x0 - soft, x1: b.x1 + soft, y0: b.y0 - soft, y1: b.y1 + soft, z0: b.z0 - soft, z1: b.z1 + soft } : b, o, u); if (h !== null && h !== undefined && h >= 0 && h < best) best = h; }
    for (const q of G.round) {
      if (seen.has(q)) continue; seen.add(q);
      const D = q.great ? GREAT : SMALL, r = D.r + soft, ox = o[0] - q.a, oz = o[2] - q.c, A = u[0] * u[0] + u[2] * u[2], H = ox * u[0] + oz * u[2], Q = ox * ox + oz * oz - r * r, k = H * H - A * Q;
      if (A < 1e-9 || k <= 0) continue;
      const h = (-H - Math.sqrt(k)) / A; if (h >= 0 && h < best) { const y = o[1] + u[1] * h; if (y >= 0 && y <= D.abacus) best = h; }
    }
  }
  if (u[1] < 0) { const h = (landAt(o[0], o[2]) + soft - o[1]) / u[1]; if (h >= 0 && h < best) best = h; }
  return best;
}
export const inRock = (a, y, c, m = 0) => { const G = near(a, c); if (y < landAt(a, c)) return true; for (const b of G.boxes) if (inBox(b, a, y, c, m)) return true; for (const q of G.round) { const D = q.great ? GREAT : SMALL; if (y < D.abacus && Math.hypot(a - q.a, c - q.c) < D.r + m) return true; } return false; };
// under the hall's roof: 1 well inside, 0 out in the open, eased through the gate
/** which part of it a place is, in one word (../../there.mjs CITY_PARTS): for the one who walks beside somebody */
export function partOf(a, y, c) {
  const inside = (b, by = 0) => a > b.a0 - by && a < b.a1 + by && c > b.c0 - by && c < b.c1 + by;
  if (y > 40) return 'over'; if (a < RIVER.shore) return 'river'; if (a < QUAY.a1 && Math.abs(c) < QUAY.c + 6) return 'landing'; if (a < PYLON.a0 && Math.abs(c) < 14) return 'way'; if (a < PYLON.a1 && Math.abs(c) < 8 && a >= PYLON.a0) return 'gate';
  if (a >= HALL.a0 && a <= HALL.a1 && Math.abs(c) < HALL.c) return 'hall'; if (inside(LAKE, 14)) return 'lake'; if (inside(TOWN)) return 'temple'; return Math.abs(a - 60) < 420 && Math.abs(c - 60) < 460 ? 'town' : 'fields';
}
export function underRoof(a, y, c) { if (y > GREAT.roof) return 0; const s = Math.min((a - 3) / 9, (HALL.a1 - a) / 0.5, (HALL.c + 1 - Math.abs(c)) / 1.5); return Math.max(0, Math.min(1, s)); }

// where a visitor first stands: off the landing, the gate ahead between the rams
export const ARRIVE = { a: -160, c: 0 };
