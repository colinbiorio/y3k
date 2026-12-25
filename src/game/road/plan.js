// plan.js — THE SEA ROAD, AS NUMBERS: the way a ship goes from Tyre to Thebes, some twelve hundred kilometres and a few weeks, drawn
// together to five and to six minutes. What stands along it stands in its true order and on its true side, at its true size, with the
// empty stretches between left out (ROAD.md). x is east, z is south, in metres; `u` counts the way points below, `s` metres sailed.
// Pure: the ground is made of it, the body stands on it, the suite checks it.
const TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const dice = (n) => { let r = (n * 2654435761) >>> 0; return () => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return r / 4294967296; }; };

// each way point: x, z; then for the left bank and the right: how far off the water ends, how wide the green land is, how high the
// land goes behind it, and in how many metres it gets there
const POINTS = [
  [0, 0, [230, 120, 180, 520], [5000, 0, 0, 1]],              // 0 out of Tyre
  [-15, 300, [165, 40, 210, 300], [5000, 0, 0, 1]],           // 1 the white cape
  [-50, 620, [105, 6, 190, 190], [5000, 0, 0, 1]],            // 2 Carmel
  [-170, 900, [125, 190, 80, 520], [5000, 0, 0, 1]],          // 3 Dor
  [-400, 1130, [120, 30, 16, 90], [4000, 0, 0, 1]],           // 4 the coast of the Philistines
  [-700, 1270, [105, 0, 13, 90], [2400, 0, 0, 1]],            // 5 the sand shore
  [-1000, 1330, [100, 60, 4, 200], [900, 30, 3, 200]],        // 6 the low shore of the Delta
  [-1200, 1480, [62, 420, 2, 300], [66, 420, 2, 300]],        // 7 the mouth
  [-1240, 1760, [44, 420, 2, 300], [44, 420, 2, 300]],        // 8 the papyrus
  [-1290, 2060, [46, 420, 3, 300], [46, 420, 3, 300]],        // 9 Tanis
  [-1240, 2380, [44, 420, 3, 300], [44, 420, 3, 300]],        // 10 the fields
  [-1290, 2700, [48, 170, 70, 260], [46, 120, 34, 70]],       // 11 Memphis, the pyramids
  [-1235, 3000, [46, 130, 90, 160], [46, 140, 60, 160]],      // 12 the valley
  [-1290, 3300, [46, 24, 130, 60], [46, 230, 55, 260]],       // 13 the cliffs
  [-1240, 3600, [46, 34, 115, 520], [46, 190, 60, 260]],      // 14 Akhetaten
  [-1270, 3880, [46, 70, 120, 170], [46, 120, 110, 330]],     // 15 Abydos
  [-1080, 4090, [46, 80, 130, 200], [46, 80, 130, 200]],      // 16 the great bend
  [-890, 4240, [46, 90, 120, 240], [46, 90, 130, 220]],       // 17
  [-900, 4460, [48, 260, 50, 700], [48, 95, 190, 300]],       // 18
  [-960, 4720, [52, 300, 50, 700], [52, 100, 210, 300]],      // 19 Thebes
];
const LAST = POINTS.length - 1, at4 = (k) => POINTS[clamp(k, 0, LAST)];
const cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const spline = (u, k) => { const i = Math.min(LAST - 1, Math.floor(u)), t = u - i, p = (j) => (i + j < 0 ? 2 * POINTS[0][k] - POINTS[1][k] : i + j > LAST ? 2 * POINTS[LAST][k] - POINTS[LAST - 1][k] : POINTS[i + j][k]); return cat(p(-1), p(0), p(1), p(2), t); };

// the way itself, a point every six metres
const STEP = 6, W = []; { let u = 0, s = 0, x = spline(0, 0), z = spline(0, 1), left = 0; W.push({ x, z, u, s }); while (u < LAST) { u = Math.min(LAST, u + 0.0005); const nx = spline(u, 0), nz = spline(u, 1), d = Math.hypot(nx - x, nz - z); s += d; left += d; x = nx; z = nz; if (left >= STEP || u >= LAST) { left = 0; W.push({ x, z, u, s }); } } for (let i = 0; i < W.length; i++) { const a = W[Math.max(0, i - 1)], b = W[Math.min(W.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z); W[i].tx = (b.x - a.x) / l; W[i].tz = (b.z - a.z) / l; } }
export const LENGTH = W[W.length - 1].s, WAY = W;
/** the way after `s` metres of it: { x, z, yaw, u } */
export function wayAt(s) { s = clamp(s, 0, LENGTH); let a = 0, b = W.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (W[m].s <= s) a = m; else b = m; } const p = W[a], q = W[b], t = clamp((s - p.s) / (q.s - p.s || 1), 0, 1), tx = mix(p.tx, q.tx, t), tz = mix(p.tz, q.tz, t); return { x: mix(p.x, q.x, t), z: mix(p.z, q.z, t), yaw: Math.atan2(tx, tz), u: mix(p.u, q.u, t) }; }
export const sOf = (u) => { let k = 0; while (k < W.length - 1 && W[k].u < u) k++; return W[k].s; };

// ---- the ground. (left of a way going (tx, tz) is (tz, -tx))
const COARSE = W.filter((w, i) => { w.i = i; return i % 4 === 0; });
/** the points of the way that matter within `r` metres of (x, z): for many places near each other */
export function among(x, z, r) { let d = Infinity; for (const c of COARSE) d = Math.min(d, Math.hypot(c.x - x, c.z - z)); return COARSE.filter((c) => Math.hypot(c.x - x, c.z - z) < d + 2 * r + 140); }
function nearest(x, z, list) { let best = 0, d = Infinity; for (const c of list) { const q = (c.x - x) ** 2 + (c.z - z) ** 2; if (q < d) { d = q; best = c.i; } } for (let i = Math.max(0, best - 4); i <= Math.min(W.length - 1, best + 4); i++) { const q = (W[i].x - x) ** 2 + (W[i].z - z) ** 2; if (q < d) { d = q; best = i; } } return W[best]; }
/** where a place lies by the way: { u, s, off (metres to the left of it, minus to the right) } */
export function byWay(x, z, list = COARSE) { const w = nearest(x, z, list), dx = x - w.x, dz = z - w.z, side = dx * w.tz - dz * w.tx, d = Math.hypot(dx, dz); return { u: w.u, s: w.s, off: side < 0 ? -d : d }; }
const h2 = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mix(mix(h2(i, j), h2(i + 1, j), u), mix(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
const bank = (u, side) => { const i = Math.min(LAST - 1, Math.floor(u)), t = smooth(0, 1, u - i), a = at4(i)[side], b = at4(i + 1)[side]; return [0, 1, 2, 3].map((k) => (a[k] === b[k] ? a[k] : mix(a[k], b[k], t))); };
// the height `d` metres from the way on one side of it, before its roughness: [height, how rough, how green]
const PROFILE = [0, 0, 0];
function profile(u, off) {
  const [shore, green, high, run] = bank(u, off < 0 ? 3 : 2), e = Math.abs(off) - shore; if (e < 0) { PROFILE[0] = Math.max(-9, e * (u < 6.5 ? 0.09 : 0.26)); PROFILE[1] = 0; PROFILE[2] = 0; return PROFILE; }
  const flat = Math.min(1.7, e * 0.2) + Math.min(1.2, e * 0.004), up = smooth(green, green + run, e); PROFILE[0] = flat + high * (0.35 * up + 0.65 * up * up); PROFILE[1] = up; PROFILE[2] = green > 1 ? (1 - smooth(green - 6, green + 6, e)) * smooth(2, 9, e) : 0; return PROFILE;
}
/** the ground at a place: { h, green, up, u, off } */
export function groundAt(x, z, list = COARSE) {
  const w = byWay(x, z, list), p = profile(w.u, w.off); let [h, rough, green] = p;
  // far from the way, where two stretches of it are as near as each other, the land is made of both
  if (Math.abs(w.off) > 110 && h > 0) { const d0 = Math.abs(w.off); let sum = 0, sh = 0, sr = 0, sg = 0; for (const c of list) { const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz); if (d > d0 + 130) continue; const k = Math.exp(-(d - d0) / 26), q = profile(c.u, dx * c.tz - dz * c.tx < 0 ? -d : d); sum += k; sh += k * q[0]; sr += k * q[1]; sg += k * q[2]; } const t = smooth(110, 190, d0); h = mix(h, sh / sum, t); rough = mix(rough, sr / sum, t); green = mix(green, sg / sum, t); }
  if (rough > 0.001) { const n = noise(x / 120, z / 120) * 0.6 + noise(x / 43 + 9, z / 43) * 0.28 + noise(x / 15, z / 15 + 4) * 0.12; h = Math.max(1.6, h * (1 + rough * (n - 0.5) * 1.15)); }
  for (const l of LEVELS) { const d = Math.hypot(x - l.x, z - l.z); if (d < l.r + l.soft) h = mix(l.h, h, smooth(l.r, l.r + l.soft, d)); }
  return { h, green: green * (1 - smooth(5, 11, h)), up: rough, u: w.u, off: w.off };
}
/** a place on a bank: `side` 1 left or -1 right of the way at `u`, `e` metres in from the water; its yaw looks at the river */
export function spot(u, side, e, along = 0) { const w = wayAt(sOf(u) + along), c = Math.cos(w.yaw), s = Math.sin(w.yaw), d = bank(w.u, side > 0 ? 2 : 3)[0] + e, x = w.x + side * c * d, z = w.z - side * s * d; return { x, z, yaw: Math.atan2(w.x - x, w.z - z) }; }

// ---- what stands along it. Great things are given level ground to stand on.
const LEVELS = [], lvl = (p, r, soft, h) => { LEVELS.push({ x: p.x, z: p.z, r, soft, h }); return { ...p, y: h }; };
export const PYRAMIDS = [['Khufu', 146.6, 230.3, 10.86, 250], ['Khafre', 143.5, 215.3, 11.32, 290], ['Menkaure', 65, 103.4, 11.66, 330]].map(([name, h, side, u, e]) => ({ name, h, side, ...lvl(spot(u, -1, e), side * 0.72, 60, 30) }));
export const SPHINX = lvl(spot(11.03, -1, 118), 44, 24, 9);
export const MEMPHIS = lvl(spot(10.42, -1, 92), 74, 26, 3.4), TANIS = lvl(spot(9, 1, 104), 92, 30, 4), DOR = lvl(spot(2.96, 1, 30), 58, 26, 5.5), AKHET = lvl(spot(13.95, 1, 92), 92, 40, 4.6), ABYDOS = lvl(spot(15, -1, 104), 60, 30, 5), THEBES = lvl(spot(18.93, 1, 150), 110, 40, 3.6);
// houses: `n` storeys, w wide, d deep; they are walls to a body too
export const HOUSES = []; {
  const R = dice(77); let i = 0; const free = (x, z, r) => HOUSES.every((h) => Math.hypot(h.x - x, h.z - z) > r + Math.max(h.w, h.d) * 0.62);
  const quarter = (c, n, r0, r1, tall, away = null) => { for (let t = 0, k = 0; k < n && t < n * 30; t++) { const a = R() * TAU, r = r0 + (r1 - r0) * Math.sqrt(R()), x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r, w = 5.5 + R() * 4.5, d = 5.5 + R() * 3.5, g = groundAt(x, z); if (g.h < 1.3 || g.up > 0.12 || (away && away(x, z)) || !free(x, z, Math.max(w, d) * 0.62)) continue; HOUSES.push({ i: i++, x, z, y: Math.max(1.4, g.h - 0.1), yaw: c.yaw + (R() - 0.5) * 0.3 + (R() < 0.3 ? Math.PI / 2 : 0), w, d, n: 1 + Math.floor(R() * tall), front: R() < 0.5 ? 1 : -1, own: R() }); k++; } };
  const inside = (c, hx, hz) => (x, z) => { const dx = x - c.x, dz = z - c.z, C = Math.cos(c.yaw), S = Math.sin(c.yaw); return Math.abs(dx * C - dz * S) < hx && Math.abs(dx * S + dz * C) < hz; };
  quarter(DOR, 38, 0, 56, 2.4); quarter(TANIS, 40, 60, 108, 2, inside(TANIS, 56, 64)); quarter(MEMPHIS, 44, 34, 92, 2.4, inside(MEMPHIS, 40, 44)); quarter(THEBES, 60, 70, 150, 2.4, inside(THEBES, 60, 80));
  for (const [u, side, e] of [[8.35, -1, 26], [9.6, -1, 34], [10.1, 1, 30], [11.7, 1, 34], [12.35, -1, 38], [12.8, -1, 30], [13.6, -1, 44], [15.6, 1, 26], [16.5, -1, 30], [17.3, 1, 36], [18.2, -1, 34]]) quarter(spot(u, side, e), 8, 0, 26, 1.6);
}
// walls, gates, courts: boxes [across, along the way in (+z to the river), half widths, foot, height, of]
const set = (c, list) => list.map(([x, z, hx, hz, y1, of, y0 = -1.5]) => { const C = Math.cos(c.yaw), S = Math.sin(c.yaw); return { x: c.x + x * C + z * S, z: c.z - x * S + z * C, hx, hz, y0: c.y + y0, y1: c.y + y1, yaw: c.yaw, of }; });
const wall = (hx, hz, t, h, gap, of) => [[-hx, 0, t, hz, h, of], [hx, 0, t, hz, h, of], [0, -hz, hx, t, h, of], [-(hx + gap) / 2, hz, (hx - gap) / 2, t, h, of], [(hx + gap) / 2, hz, (hx - gap) / 2, t, h, of]];
const pylon = (z, w, h) => [[-w * 0.62, z, w * 0.42, 3.2, h, 'pylon'], [w * 0.62, z, w * 0.42, 3.2, h, 'pylon'], [0, z, w * 0.2, 2.4, h * 0.7, 'lintel', h * 0.5]];
export const BOXES = [
  ...set(TANIS, [...wall(50, 58, 5, 11, 9, 'brick'), ...pylon(34, 26, 19), [0, -18, 15, 26, 10, 'temple'], [0, -34, 9, 10, 13, 'temple']]),
  ...set(MEMPHIS, [...wall(36, 40, 3, 13, 8, 'white'), ...pylon(16, 24, 20), [0, -14, 15, 20, 12, 'temple']]),
  ...set(ABYDOS, [...pylon(38, 26, 14), [-27, 5, 1.6, 34, 8, 'temple'], [27, 5, 1.6, 34, 8, 'temple'], [0, -26, 26, 14, 9.5, 'temple']]),
  ...set(THEBES, [...wall(56, 76, 4, 10, 12, 'brick'), ...pylon(40, 38, 27), [0, 2, 26, 27, 15, 'temple'], [0, -44, 17, 18, 12, 'temple']]),
  ...(() => { const R = dice(31), l = []; for (let i = 0; i < 74; i++) { const x = (Math.floor(R() * 13) - 6) * 13, z = (Math.floor(R() * 11) - 5) * 14, a = R() < 0.5; l.push([x, z, a ? 4 + R() * 3 : 0.4, a ? 0.4 : 4 + R() * 3, 0.7 + R() * R() * 4.6, 'stub']); } return set(AKHET, l); })(),
];
export const OBELISKS = [[TANIS, -9, 44, 14.5], [TANIS, 9, 44, 14.5], [TANIS, -13, 76, 11], [TANIS, 13, 76, 12.5], [TANIS, -7, 22, 9], [TANIS, 7, 22, 9], [TANIS, -20, 10, 13], [TANIS, 20, 10, 11.5], [THEBES, -4, -12, 21, 15], [THEBES, 6, -15, 28, 15]].map(([c, x, z, h, up = 0]) => { const C = Math.cos(c.yaw), S = Math.sin(c.yaw); return { x: c.x + x * C + z * S, z: c.z - x * S + z * C, y: c.y + up, yaw: c.yaw, h }; });
// doors of tombs, high in the cliff
export const TOMBS = Array.from({ length: 13 }, (_, i) => { let e = 40; const u = 12.74 + i * 0.043; for (; e < 150; e += 1) { const p = spot(u, 1, e); if (groundAt(p.x, p.z).h > 27 + 3 * Math.sin(i * 2.1)) break; } const p = spot(u, 1, e); return { ...p, y: groundAt(p.x, p.z).h - 1.2, w: 2.2 + (i % 3) * 0.7 }; });
// boats on the river and ships off Dor, each lying or going its own slow way: `v` m/s along the way
export const BOATS = [[2.8, 60, 0, 1], [2.95, 72, 0, 2], [3.08, 58, 0, 1], [8.7, -24, -0.9, 0], [9.05, 27, 0, 0], [9.5, 20, 1.1, 0], [10.3, -26, 0, 0], [10.5, -24, 0, 0], [10.9, 22, -1, 0], [11.6, -20, 1.2, 0], [12.3, 24, -0.8, 0], [13.2, -23, 1, 0], [14.6, -22, 1.2, 0], [15.3, 24, -0.9, 0], [16.4, 23, -1, 0], [17.4, -24, 1, 0], [18.4, -25, 0, 0], [18.7, 27, 0, 0], [18.85, 29, 0, 0]].map(([u, off, v, k], i) => ({ i, s: sOf(u), off, v, k }));
// what grows: [kind, x, y, z, how large, yaw]. Papyrus in the Delta, date palms on every bank, trees round the houses
export const GROWS = []; {
  const R = dice(9), clear = (x, z, r) => HOUSES.every((h) => Math.hypot(h.x - x, h.z - z) > r + Math.max(h.w, h.d) * 0.55) && BOXES.every((b) => Math.hypot(b.x - x, b.z - z) > r + Math.hypot(b.hx, b.hz) || !(Math.abs((x - b.x) * Math.cos(b.yaw) - (z - b.z) * Math.sin(b.yaw)) < b.hx + r && Math.abs((x - b.x) * Math.sin(b.yaw) + (z - b.z) * Math.cos(b.yaw)) < b.hz + r));
  const put = (kind, u, side, e, k, room = 1) => { const p = spot(u, side, e), g = groundAt(p.x, p.z); if (g.h < (kind === 'papyrus' ? -0.9 : 0.8) || g.h > 24 || !clear(p.x, p.z, room)) return; GROWS.push([kind, p.x, Math.max(kind === 'papyrus' ? -0.4 : 0, g.h) - 0.1, p.z, k, R() * TAU]); };
  for (let i = 0; i < 1500; i++) { const u = 7.05 + R() * 1.75; put('papyrus', u, R() < 0.5 ? 1 : -1, -3 + R() ** 2.2 * 60, 0.75 + R() * 0.7); }
  for (let i = 0; i < 380; i++) put('papyrus', 8.8 + R() * 2.6, R() < 0.5 ? 1 : -1, -2.5 + R() * 4, 0.5 + R() * 0.4);
  for (let i = 0; i < 95; i++) { const u = 8.7 + R() * 10.2, side = R() < 0.5 ? 1 : -1, e0 = 8 + R() * 40; for (let k = 0; k < 4 + R() * 9; k++) put('palm', u + (R() - 0.5) * 0.1, side, e0 + (R() - 0.5) * 24, 0.75 + R() * 0.55, 1.2); }
  for (let i = 0; i < 150; i++) put('tree', 8.7 + R() * 10.2, R() < 0.5 ? 1 : -1, 10 + R() * 70, 0.8 + R() * 0.9, 2.5);
  for (let i = 0; i < 260; i++) put('tree', 0.7 + R() * 2.0, 1, 12 + R() * 170, 0.7 + R() * 0.9, 2.5);
}

// ---- its days. The way takes weeks; the sun is seen to go round five times. [u, hours since the first midnight]
const HOURS = [[0, 6.9], [1.2, 11], [2, 15], [2.85, 17.6], [3.6, 24], [4.15, 29.9], [5, 33], [6.2, 37], [7.1, 40], [8, 41.7], [8.45, 48], [8.75, 55.3], [10, 61.5], [10.35, 65.9], [10.55, 76.5], [10.78, 78.3], [12, 84.3], [13, 87.2], [13.95, 88.7], [14.5, 96], [14.9, 104.6], [16, 107.5], [17.5, 111.3], [19, 113.55]];
/** the hour of the day (0 to 24) when she is at `u`; sailing home (back) the days are only counted off, one like another */
export function hourAt(u, back = false) { if (back) return (6.9 + (LAST - u) / LAST * 106.6) % 24; let i = 0; while (i < HOURS.length - 2 && HOURS[i + 1][0] < u) i++; const [a, h] = HOURS[i], [b, k] = HOURS[i + 1]; return mix(h, k, clamp((u - a) / (b - a), 0, 1)) % 24; }
const LAT = 0.52, DEC = -0.26, up3 = (h, dec) => { const H = (h - 12) / 12 * Math.PI; return [-Math.sin(H) * Math.cos(dec), Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(H), Math.cos(H) * Math.cos(dec) * Math.sin(LAT) - Math.sin(dec) * Math.cos(LAT)]; };
/** which way the sun stands at an hour, and the moon, some days short of full */
export const sunAt = (h) => up3(h, DEC), moonAt = (h) => up3(h + 14.4, 0.3), POLE = [0, Math.sin(LAT), -Math.cos(LAT)];

// ---- its stretches: from `u` on; `day`: about which day of the voyage it would be (a guess, ROAD.md)
export const STRETCHES = [
  { id: 'lebanon', u: 0, day: 1, line: 'out of Tyre, southward, with the mountains of Lebanon on the left' },
  { id: 'carmel', u: 1.55, day: 2, line: 'Carmel, a mountain that walks into the sea' },
  { id: 'dor', u: 2.5, day: 3, line: 'Dor, a harbour town · in an Egyptian story a traveller was robbed here on his way to buy cedar' },
  { id: 'coast', u: 3.4, day: 4, line: 'the coast of the Philistines · nobody lands at night' },
  { id: 'sands', u: 4.5, day: 6, line: 'the sand shore, between one country and the other · no harbour for days' },
  { id: 'mouth', u: 6.15, day: 9, line: 'the water turns brown · one of the mouths of the Nile' },
  { id: 'papyrus', u: 7.4, day: 10, line: 'papyrus on both sides, twice as tall as a person' },
  { id: 'tanis', u: 8.55, day: 11, line: 'Tanis, where the king lives now · its obelisks were brought from an older city' },
  { id: 'fields', u: 9.4, day: 13, line: 'the black land, green to the edge of the sky' },
  { id: 'memphis', u: 10.2, day: 15, line: 'Memphis, called the White Wall' },
  { id: 'pyramids', u: 10.62, day: 16, line: 'three hills that people made · already more than fifteen hundred years old' },
  { id: 'valley', u: 11.5, day: 18, line: 'the valley: water, a strip of green, and then stone' },
  { id: 'cliffs', u: 12.55, day: 20, line: 'doors in the cliff · they are tombs, and they look at the river' },
  { id: 'akhetaten', u: 13.45, day: 22, line: 'an empty city · a king built it for the sun, and it was left when he was gone' },
  { id: 'abydos', u: 14.6, day: 24, line: 'Abydos, where Egypt sends its dead to be near Osiris' },
  { id: 'bend', u: 15.5, day: 26, line: 'the great bend · for a while the river comes from the east' },
  { id: 'thebes', u: 17.6, day: 29, line: 'Thebes · gates ahead, and flags over them' },
];
export const STRETCH_IDS = STRETCHES.map((q) => q.id);
export const stretchAt = (u) => { let k = 0; while (k < STRETCHES.length - 1 && STRETCHES[k + 1].u <= u) k++; return STRETCHES[k]; };
/** the wind's share of her speed, m/s: quicker over the open water, slower among people */
export const paceAt = (u) => mix(16.5, 13, smooth(6.3, 7.2, u)) * (u > 18.6 ? mix(1, 0.45, smooth(18.6, 19, u)) : 1);

// ---- a body among it
const into = (b, x, z) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = x - b.x, dz = z - b.z; return [dx * c - dz * s, dx * s + dz * c]; };
const SOLID = [...BOXES.filter((b) => b.of !== 'lintel'), ...HOUSES.map((h) => ({ x: h.x, z: h.z, yaw: h.yaw, hx: h.w / 2, hz: h.d / 2, y0: h.y - 3, y1: h.y + h.n * 2.9 + 0.6, of: 'house' }))], GRID = new Map(), cell = (x, z) => `${Math.floor(x / 40)},${Math.floor(z / 40)}`;
for (const b of SOLID) { const r = Math.hypot(b.hx, b.hz) + 2, seen = new Set(); for (let x = b.x - r; x <= b.x + r + 39; x += 20) for (let z = b.z - r; z <= b.z + r + 39; z += 20) seen.add(cell(Math.min(x, b.x + r), Math.min(z, b.z + r))); for (const k of seen) GRID.set(k, [...(GRID.get(k) || []), b]); }
export const near = (x, z) => GRID.get(cell(x, z)) || [];
export const inRock = (x, y, z, r = 0) => near(x, z).some((b) => { if (y < b.y0 || y > b.y1) return false; const [a, c] = into(b, x, z); return Math.abs(a) < b.hx + r && Math.abs(c) < b.hz + r; }) || PYRAMIDS.some((p) => { const [a, c] = into({ ...p, yaw: 0 }, x, z), k = (p.side / 2) * (1 - (y - p.y) / p.h) + r; return y > p.y - 1 && Math.abs(a) < k && Math.abs(c) < k; });
/** a body's place put outside whatever stands there: moves p, returns the height of what is under it */
export function push(p, r = 0.34) {
  let floor = groundAt(p[0], p[2]).h; const out = (x, z, yaw, hx, hz) => { const [a, c] = into({ x, z, yaw }, p[0], p[2]), dx = hx + r - Math.abs(a), dz = hz + r - Math.abs(c); if (dx <= 0 || dz <= 0) return; const A = dx < dz ? Math.sign(a || 1) * (hx + r) : a, B = dx < dz ? c : Math.sign(c || 1) * (hz + r), C = Math.cos(yaw), S = Math.sin(yaw); p[0] = x + A * C + B * S; p[2] = z - A * S + B * C; };
  for (const b of near(p[0], p[2])) { if (p[1] > b.y1 - 0.4) { const [a, c] = into(b, p[0], p[2]); if (Math.abs(a) < b.hx && Math.abs(c) < b.hz) floor = Math.max(floor, b.y1); } else if (p[1] + 1.7 > b.y0) out(b.x, b.z, b.yaw, b.hx, b.hz); }
  for (const q of PYRAMIDS) { const k = (q.side / 2) * (1 - (p[1] - q.y) / q.h); if (k > 0) out(q.x, q.z, 0, k, k); } return floor;
}
