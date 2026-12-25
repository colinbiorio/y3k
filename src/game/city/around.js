// around.js — WHAT LIES ROUND THE TEMPLE: the river (directly before it then: it has moved half a kilometre west since),
// boats at the landing, the town's houses in their lanes, the temple's storehouses, its lake, palms and figs, green fields
// (it is midwinter: the flood has gone down and the wheat is up), and the hills of the west bank with their peak, where they
// stand. Houses, trees, boats and fields are made, after what such places were (town.js); the hills' place and height are known.
import * as THREE from 'three';
import { RIVER, QUAY, PYLON, AXIS, LAKE, toCity } from './plan.js';
import { lots, stores } from './town.js';
import { kit } from './build.js';

const rnd = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const WOOD = [0.3, 0.19, 0.11], DARK = [0.1, 0.075, 0.055], REED = [0.62, 0.5, 0.3];

// one house: walls that lean in a little, a wall round its flat roof, a room up there with a stair, a door, a few small high
// windows, a mat on poles for the afternoon; or a yard with the clay stores its grain is kept in
function house(K, h, r) {
  const { a0, a1, c0, c1, tall, tone, near } = h, w = a1 - a0, d = c1 - c0, mud = { s: 'mud', tint: tone }, lean = 0.028, q = lean * tall, t = 0.34, y = tall - 0.72, X0 = a0 + q, X1 = a1 - q, Z0 = c0 + q, Z1 = c1 - q;
  K.block(a0, a1, c0, c1, -0.1, tall, { faces: 'wesn', lean, paint: mud });
  // the roof's rim, its inner side and the roof
  const rim = [[X0, X1, Z0, Z0 + t], [X0, X1, Z1 - t, Z1], [X0, X0 + t, Z0 + t, Z1 - t], [X1 - t, X1, Z0 + t, Z1 - t]]; for (const [x0, x1, z0, z1] of rim) K.panel([x0, tall, z1], [1, 0, 0], [0, 0, -1], x1 - x0, z1 - z0, mud);
  const ix = X1 - X0 - 2 * t, iz = Z1 - Z0 - 2 * t, floor = h.kind === 'yard' ? 0.03 : y; K.panel([X0 + t, floor, Z1 - t], [1, 0, 0], [0, 0, -1], ix, iz, { s: 'mud', tint: tone.map((v) => v * 0.9) });
  K.panel([X0 + t, floor, Z0 + t], [1, 0, 0], [0, 1, 0], ix, tall - floor, mud); K.panel([X1 - t, floor, Z1 - t], [-1, 0, 0], [0, 1, 0], ix, tall - floor, mud); K.panel([X0 + t, floor, Z1 - t], [0, 0, -1], [0, 1, 0], iz, tall - floor, mud); K.panel([X1 - t, floor, Z0 + t], [0, 0, 1], [0, 1, 0], iz, tall - floor, mud);
  // what is on each face: [its left end seen from without, which way is right, how long it is]
  const face = { s: [[a0, c1], [1, 0], w], n: [[a1, c0], [-1, 0], w], e: [[a1, c1], [0, -1], d], w: [[a0, c0], [0, 1], d] }, put = (f, u, v, ww, hh, paint, out = 0.03) => { const [[x, z], [rx, rz]] = face[f], m = lean * (v + hh / 2) - out; K.panel([x + rx * u - (rz ? (f === 'w' ? -m : m) : 0), v, z + rz * u - (rx ? (f === 'n' ? -m : m) : 0)], [rx, 0, rz], [0, 1, 0], ww, hh, paint); };
  const L = face[h.door][2], du = L * (0.22 + 0.5 * r()); put(h.door, du, 0, 0.95, 1.95, { s: 'stone', tint: WOOD }); put(h.door, du - 0.16, 1.95, 1.27, 0.2, { s: 'stone', tint: WOOD.map((v) => v * 1.5) }, 0.07);
  if (h.kind === 'yard') { for (let i = 0; i < (near ? 3 : 2); i++) { const R = 0.85 + r() * 0.4, H = R * 2.1; if (ix > 2 * R + 1) K.turned(X0 + t + R + 0.3 + i * (2 * R + 0.25) > X1 - t - R ? X1 - t - R - 0.2 : X0 + t + R + 0.3 + i * (2 * R + 0.25), Z0 + t + R + 0.3, [[0, R, 0], [H * 0.45, R * 0.98, 1], [H * 0.75, R * 0.72, 2], [H * 0.95, R * 0.3, 3], [H, 0.02, 3.3]], { seg: 9, s: 'mud', tint: tone, around: 6 }); } return; }
  for (const f of 'wens') { const n = Math.floor(face[f][2] / (near ? 2.5 : 3.6)); for (let k = 0; k < h.floors; k++) for (let i = 0; i < n; i++) if (r() < (near ? 0.62 : 0.42)) put(f, (i + 0.35 + 0.3 * r()) * (face[f][2] / n), k * 2.95 + 2.15, 0.42, 0.52, { s: r() < 0.34 ? 'lamp' : 'stone', tint: DARK }); }
  if (ix > 5 && iz > 5 && r() < 0.62) { const pw = 2.4 + r() * 1.6, pd = 2.2 + r() * 1.8, px = r() < 0.5 ? X0 + 0.02 : X1 - pw - 0.02, pz = r() < 0.5 ? Z0 + 0.02 : Z1 - pd - 0.02, ph = tall + 1.5 + r() * 0.5; K.block(px, px + pw, pz, pz + pd, y, ph, { faces: 'wesnt', lean: 0.02, paint: mud, t: { ...mud, flat: true } }); K.panel(px < (X0 + X1) / 2 ? [px + pw + 0.02, y, pz + pd * 0.62] : [px - 0.02, y, pz + pd * 0.3], px < (X0 + X1) / 2 ? [0, 0, -1] : [0, 0, 1], [0, 1, 0], 0.8, 1.7, { s: 'stone', tint: DARK });
    if (r() < 0.55) { const mx = px < (X0 + X1) / 2 ? px + pw + 0.1 : px - 2.7, mz = Math.min(Z1 - t - 2.6, Math.max(Z0 + t, pz)); if (mx > X0 + t && mx + 2.6 < X1 - t) { const m = { s: 'stone', tint: REED.map((v) => v * (0.8 + 0.4 * r())) }; K.panel([mx, tall + 1.05, mz + 2.5], [1, 0, 0], [0, 0, -1], 2.6, 2.5, m); K.panel([mx, tall + 1.03, mz], [1, 0, 0], [0, 0, 1], 2.6, 2.5, m); for (const [ex, ez] of [[0.06, 0.06], [2.5, 0.06], [0.06, 2.4], [2.5, 2.4]]) K.panel([mx + ex - 0.05, y, mz + ez], [1, 0, 0], [0, 1, 0], 0.1, tall + 1.04 - y, { s: 'stone', tint: WOOD }); } } }
  if (near) for (let i = 0; i < 2; i++) { const e = face[h.door], u = du + (i ? 1.5 : -0.9) + r() * 0.3, x = e[0][0] + e[1][0] * u + (e[1][1] ? (h.door === 'w' ? -0.45 : 0.45) : 0), z = e[0][1] + e[1][1] * u + (e[1][0] ? (h.door === 'n' ? -0.45 : 0.45) : 0); K.turned(x, z, [[0, 0.12, 0], [0.25, 0.27, 0.3], [0.6, 0.24, 0.6], [0.78, 0.12, 0.8], [0.86, 0.16, 0.9]], { seg: 9, tint: [0.85, 0.5, 0.34] }); }
}
/** The town in a few pieces, so that what is behind one is not drawn: [kit, …]. `lite`: only what is near the temple. */
export function town(lite = false) {
  const r = rnd(7), parts = new Map(); for (const h of lots) { const a = (h.a0 + h.a1) / 2, c = (h.c0 + h.c1) / 2; if (lite && !(a < -136 && Math.abs(c) < 170) && h.k % 2) continue; const k = a < -136 ? (c < 0 ? 'nw' : 'sw') : c < -150 ? (a < 90 ? 'n1' : 'n2') : c > 300 ? (a < 100 ? 's1' : 's2') : 'e'; if (!parts.has(k)) parts.set(k, kit()); house(parts.get(k), h, r); }
  return [...parts.values()];
}
// the storehouses: barrels of brick side by side, a low wall across their ends, a door to each
export function storehouses() {
  const K = kit(), r = rnd(5); for (const s of stores) { const w = (s.a1 - s.a0) / s.n; for (let i = 0; i < s.n; i++) { const x0 = s.a0 + i * w, R = w / 2, k = 0.92 + r() * 0.16, tint = [0.46 * k, 0.335 * k, 0.215 * k], n = 8, base = 2.1; let last = null; for (let j = 0; j <= n; j++) { const t = Math.PI * (1 - j / n), p = [x0 + R + Math.cos(t) * R * 0.98, base + Math.sin(t) * 2.3]; if (last) { const m = Math.PI * (1 - (j - 0.5) / n); K.quad([[last[0], last[1], s.c1 - 1], [p[0], p[1], s.c1 - 1], [p[0], p[1], s.c0 + 1], [last[0], last[1], s.c0 + 1]], [[0, 0], [1, 0], [1, 30], [0, 30]], { s: 'mud', tint, n: [Math.cos(m), Math.sin(m), 0] }); } last = p; }
      for (const [z, q] of [[s.c0, -1], [s.c1, 1]]) K.panel(q > 0 ? [x0 + R - 0.6, 0, z + 0.03] : [x0 + R + 0.6, 0, z - 0.03], [q, 0, 0], [0, 1, 0], 1.2, 2.2, { s: 'stone', tint: WOOD }); }
    const tint = [0.45, 0.325, 0.21]; for (const z of [s.c0, s.c1 - 1]) K.block(s.a0, s.a1, z, z + 1, -0.1, 4.6, { faces: 'wesnt', paint: { s: 'mud', tint }, t: { s: 'mud', tint, flat: true } }); for (const x of [s.a0, s.a1]) K.panel(x === s.a0 ? [x, 0, s.c0] : [x, 0, s.c1], x === s.a0 ? [0, 0, 1] : [0, 0, -1], [0, 1, 0], s.c1 - s.c0, 2.2, { s: 'mud', tint }); }
  return K;
}
// a date palm, 10 m to its crown. `lod` 0: seen from beside it; 1: over a wall, from the air; 2: from a long way, a few leaves
export function palmKit(lod = 0) {
  const K = kit(), r = rnd(11), st = [], few = lod > 0; if (lod > 1) return farPalm(K, r); for (let i = 0; i <= 9; i++) { const t = i / 9; st.push([[0.5 * t * t, 10 * t, 0], 0.27 - 0.09 * t + (i % 2) * 0.02, 0.27 - 0.09 * t + (i % 2) * 0.02]); } K.body(st, { seg: 7, tint: [0.62, 0.5, 0.38], up: [0, 0, 1] });
  const top = [0.5, 10, 0], leaf = (yaw, rise, len, tint) => { const cy = Math.cos(yaw), sy = Math.sin(yaw), at = []; let x = 0, y = 0, a = rise; const n = few ? 5 : 11; for (let i = 0; i <= n; i++) { at.push([x, y]); x += Math.cos(a) * len / n; y += Math.sin(a) * len / n; a -= (0.17 + 0.05 * i / n) * (11 / n); }
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const w = (k) => 0.62 * Math.sin(Math.min(1, (k * 11 / n + 0.6) / 3) * Math.PI / 2) * (1 - 0.72 * (k / n) ** 2), P = (k, e, dn) => { const [u, v] = at[k], z = s * e; return [top[0] + cy * u - sy * z, top[1] + v - dn, top[2] + sy * u + cy * z]; }; const p = [P(i, 0.015, 0), P(i + 1, 0.015, 0), P(i + 1, w(i + 1) * 0.55, 0.12 + 0.25 * w(i + 1)), P(i, w(i), 0.1 + 0.4 * w(i))], nrm = [-sy * s * 0.45, 0.89, cy * s * 0.45]; const f = s > 0 ? [p[3], p[2], p[1], p[0]] : p; K.quad(f, [[0, 0], [1, 0], [1, 1], [0, 1]], { s: 'leaf', tint: tint.map((v) => v * 0.62), n: nrm }); } };
  for (let i = 0, m = few ? 17 : 26; i < m; i++) { const k = i / m; leaf(i * 2.39996, 1.25 - k * 1.55, 3.3 + r() * 0.9, [0.42 + 0.1 * r(), 0.55 + 0.12 * r(), 0.3]); } for (let i = 0; i < 7; i++) leaf(i * 0.9 + 0.3, -0.5 - r() * 0.3, 2.6, [0.72, 0.58, 0.38]);
  for (let i = 0; i < 5; i++) K.ball([0.5 + Math.cos(i * 1.3) * 0.5, 9.5, Math.sin(i * 1.3) * 0.5], [0.16, 0.34, 0.16], { tint: [0.62, 0.3, 0.16], seg: 6 });
  return K;
}
function farPalm(K, r) {
  K.body([[[0, 0, 0], 0.3, 0.3], [[0.2, 5, 0], 0.22, 0.22], [[0.5, 10, 0], 0.18, 0.18]], { seg: 4, tint: [0.62, 0.5, 0.38], up: [0, 0, 1] });
  for (let i = 0; i < 11; i++) { const yaw = i * 2.39996, C = Math.cos(yaw), S = Math.sin(yaw), up = 1.0 - (i / 11) * 1.5, tint = [0.42 + 0.1 * r(), 0.55 + 0.12 * r(), 0.3], P = (d, y, e) => [0.5 + C * d - S * e, 10 + y, S * d + C * e]; for (const s of [1, -1]) { const p = [P(0, 0, 0.1), P(0, 0, -0.1), P(2, up * 1.5, -0.5), P(2, up * 1.5, 0.5)], q = [p[3], p[2], P(3.4, up * 1.3 - 1.3, -0.12), P(3.4, up * 1.3 - 1.3, 0.12)]; for (const f of [p, q]) K.quad(s > 0 ? f : [...f].reverse(), [[0, 0], [1, 0], [1, 1], [0, 1]], { tint, n: [0, 0.9 , 0] }); } }
  return K;
}
// a sycamore fig: a short thick trunk that forks low, a wide dark crown of many tufts, no two alike
export function figKit(far = false) {
  const K = kit(), r = rnd(19), n = far ? 7 : 22, bark = { seg: far ? 5 : 8, tint: [0.42, 0.35, 0.27], up: [0, 0, 1] }; K.body([[[0, 0, 0], 0.62, 0.62], [[0.08, 0.9, 0], 0.42, 0.42], [[0.2, 2.0, 0.1], 0.46, 0.46]], bark);
  if (!far) for (let i = 0; i < 5; i++) { const t = i * 1.2566 + 0.4, C = Math.cos(t), S = Math.sin(t); K.body([[[0.2, 1.8, 0.1], 0.3, 0.3], [[0.2 + C * 1.1, 2.9, 0.1 + S * 1.1], 0.2, 0.2], [[0.2 + C * 2.4, 4.1, 0.1 + S * 2.4], 0.09, 0.09]], bark); }
  for (let i = 0; i < n; i++) { const t = i * 2.39996 + r(), q = Math.sqrt((i + 0.4) / n), d = 3.5 * q, y = 4.2 + 1.9 * (1 - q * q) + (r() - 0.5) * 0.9, R = (far ? 1.9 : 1.05) + r() * (far ? 0.6 : 0.75), k = 0.72 + r() * 0.5; tuft(K, [0.2 + Math.cos(t) * d, y, Math.sin(t) * d], R, far ? 5 : 7, r, [0.165 * k, 0.225 * k, 0.082 * k]); }
  return K;
}
// a round of leaves, its skin pushed in and out so that it has no smooth edge; lighter above than below
function tuft(K, [x, y, z], R, seg, r, tint) {
  const rows = 4, P = [], at = (i, j) => P[i][j % seg]; for (let i = 0; i <= rows; i++) { const v = -1.35 + (i / rows) * 2.92, row = []; for (let j = 0; j < seg; j++) { const u = ((j + (i % 2) * 0.5) / seg) * Math.PI * 2, k = R * (0.78 + 0.44 * r()), C = Math.cos(v); row.push([x + Math.cos(u) * C * k, y + Math.sin(v) * k * 0.74, z + Math.sin(u) * C * k]); } P.push(row); }
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { const p = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], m = [0, 1, 2].map((q) => (p[0][q] + p[1][q] + p[2][q] + p[3][q]) / 4 - [x, y, z][q]), l = Math.hypot(...m) || 1, k = 0.62 + 0.5 * (i / rows); K.quad(p, [[0, 0], [0, 1], [1, 1], [1, 0]], { s: 'leaf', tint: tint.map((c) => c * k), n: [m[0] / l, (m[1] / l) * 0.8 + 0.35, m[2] / l] }); }
}
// a river boat: a hull of planks, high at both ends, a cabin, a mast with its sail furled, two great oars at the stern
export function boatKit(len = 17) {
  const K = kit(), W = [0.72, 0.5, 0.32], h = len / 2, st = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * 2 - 1, w = Math.max(0.05, 2.3 * Math.sqrt(1 - Math.abs(t) ** 2.4)), y = 0.35 + 2.1 * Math.abs(t) ** 3.4; st.push([[t * h, y, 0], w, 0.8 - 0.45 * Math.abs(t) ** 2]); } K.body(st, { seg: 12, tint: W });
  for (const s of [-1, 1]) { const g = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * 2 - 1; g.push([[t * h, 1.0 + 2.2 * Math.abs(t) ** 3.4, s * 2.2 * Math.sqrt(1 - Math.abs(t) ** 2.4)], 0.09, 0.12]); } K.body(g, { seg: 6, tint: [0.75, 0.3, 0.2] }); K.body([[[h * 0.99, 2.9, 0], 0.1, 0.3], [[h * 1.06, 3.7, 0], 0.12, 0.34], [[h * 1.02, 4.2, 0], 0.3, 0.12]], { seg: 7, tint: [0.35, 0.55, 0.42], up: [0, 0, 1] }); K.body([[[-h * 0.62, 2.3, s * 1.5], 0.07, 0.07], [[-h * 1.02, -0.6, s * 1.9], 0.07, 0.07], [[-h * 1.12, -1.4, s * 2.0], 0.05, 0.42]], { seg: 6, tint: W }); }
  K.block(-3.4, 0.4, -1.35, 1.35, 1.0, 3.0, { faces: 'wesnt', paint: { s: 'wall', u: 3, v: 0.9, k: 0.7 } }); K.turned(2.1, 0, [[0.9, 0.14, 0], [9.6, 0.09, 6]], { seg: 8, tint: W }); K.body([[[2.1, 2.2, -4.4], 0.08, 0.08], [[2.1, 2.5, -2], 0.26, 0.26], [[2.1, 2.5, 2], 0.26, 0.26], [[2.1, 2.2, 4.4], 0.08, 0.08]], { seg: 8, tint: [1.04, 0.98, 0.86], up: [1, 0, 0] });
  for (const x of [-h * 0.94, h * 0.94]) K.body([[[2.1, 9.4, 0], 0.02, 0.02], [[x, 3.0, 0], 0.02, 0.02]], { seg: 4, tint: [0.6, 0.5, 0.38], up: [0, 0, 1] });
  return K;
}
// the flagstaffs and their cloth: [the poles' kit, where each streamer hangs]
export function staffs() {
  const K = kit(), at = []; for (const s of [-1, 1]) for (const c of PYLON.masts) { K.turned(0.3, s * c, [[-0.1, 0.62, 0], [2.2, 0.62, 2], [2.21, 0.56, 2.2, true]], { seg: 12, tint: [1.0, 0.62, 0.34] }); K.turned(0.3, s * c, [[2.2, 0.55, 0], [PYLON.mastTall - 1.6, 0.25, 6]], { seg: 12, tint: [0.66, 0.3, 0.19] }); K.turned(0.3, s * c, [[PYLON.mastTall - 1.6, 0.27, 0], [PYLON.mastTall - 0.4, 0.26, 1], [PYLON.mastTall, 0.02, 1.6]], { seg: 12, tint: [1.9, 1.45, 0.72] }); at.push([0.3, PYLON.mastTall - 1.9, s * c]); K.block(-0.5, 1.6, s * c - 0.75, s * c + 0.75, 25.2, 25.9, { faces: 'wesntb', paint: { tint: [0.6, 0.4, 0.26] } }); }
  return { K, at };
}
// the hills of the west, by their bearing, as they stand seen from here: a table of limestone cut into by dry valleys, cliffs
// over slopes of their own rubble, and the peak shaped like a pyramid that the kings' valley lies behind (el-Qurn, 6.4 km off
// at 286 degrees, some 340 m over the plain). Coloured by what each part is: bare cliff, rubble, a gully's shade
export function hills() {
  const hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); }, n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
  const ridge = (x, y) => { let s = 0, k = 0.5, f = 1, w = 1; for (let o = 0; o < 5; o++) { const v = 1 - Math.abs(2 * n2(x * f + o * 7.3, y * f - o * 3.1) - 1), q = v * v * w; s += q * k; w = Math.min(1, q * 1.6); k *= 0.5; f *= 2.1; } return s; };
  const near = (az, m, w) => Math.exp(-(((az - m) / w) ** 2)), ease = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const QURN = [Math.sin(4.9917) * 6400, -Math.cos(4.9917) * 6400], low = [[297, 4750, 78, 330], [292, 4900, 95, 260], [285.5, 4820, 88, 240], [280, 5050, 74, 300], [303, 4700, 64, 380], [272, 5350, 90, 420], [311, 4900, 70, 420]].map(([az, R, h, w]) => { const t = (az * Math.PI) / 180; return [Math.sin(t) * R, -Math.cos(t) * R, h, w]; });
  const high = (az, R) => {
    const t = (az * Math.PI) / 180, x = Math.sin(t) * R, z = -Math.cos(t) * R, k = ease(205, 226, az) * ease(352, 330, az), wx = x + 420 * (n2(x / 700, z / 700) - 0.5), wz = z + 420 * (n2(x / 700 + 40, z / 700) - 0.5), g = ridge(wx / 1150, wz / 1150), f = ridge(wx / 300 + 9, wz / 300);
    // the table's edge wanders in and out by the width of a valley; its top is higher in some places than others
    const edge = 5350 - 420 * near(az, 305, 9) + 430 * near(az, 294, 4.5) + 300 * near(az, 264, 12) + 700 * near(az, 236, 14) + 620 * near(az, 338, 14) + 900 * (n2(az * 0.23, 4) - 0.5), d = R - edge + 760 * (g - 0.42) + 120 * (f - 0.4), T = k * (150 + 105 * near(az, 294, 12) + 70 * near(az, 280, 9) - 40 * near(az, 262, 9) + 60 * near(az, 318, 9) + 120 * (n2(wx / 1700, wz / 1700) - 0.5));
    // rubble, a first cliff, a ledge of rubble again, the great cliff, and the table rising on behind it
    const h = T * (0.30 * ease(-620, 60, d) + 0.17 * ease(40, 110, d) + 0.13 * ease(100, 330, d) + 0.40 * ease(310, 420, d)) + k * Math.max(0, d - 420) * 0.03 + k * 30 * (f - 0.42) * ease(-420, 120, d), p = Math.hypot(x - QURN[0], z - QURN[1]), peak = 345 * k - p * (0.40 + 0.16 * f) - 0.00006 * p * p;
    let y = Math.max(h, peak); for (const [lx, lz, lh, lw] of low) { const q = Math.hypot(x - lx, z - lz) / lw; if (q < 1.6) y = Math.max(y, lh * (1 - q * q * 0.75) * (0.72 + 0.6 * f)); }
    return [Math.max(-3, y), 0.35 * g + 0.65 * f];
  };
  const A0 = 205, A1 = 352, n = 520, rows = []; for (let R = 4250; R < 9400; R *= R < 6700 ? 1.0125 : 1.05) rows.push(R); const pos = [], col = [], idx = [], w = rows.length, H = new Float32Array((n + 1) * w), G = new Float32Array((n + 1) * w);
  for (let i = 0; i <= n; i++) { const az = A0 + ((A1 - A0) * i) / n, t = (az * Math.PI) / 180; rows.forEach((R, j) => { const [y, g] = high(az, R); H[i * w + j] = y; G[i * w + j] = g; pos.push(Math.sin(t) * R, y, -Math.cos(t) * R); }); }
  for (let i = 0; i <= n; i++) for (let j = 0; j < w; j++) {
    const at = i * w + j, y = H[at], dj = (H[i * w + Math.min(w - 1, j + 1)] - H[i * w + Math.max(0, j - 1)]) / (rows[Math.min(w - 1, j + 1)] - rows[Math.max(0, j - 1)]), di = (H[Math.min(n, i + 1) * w + j] - H[Math.max(0, i - 1) * w + j]) / ((2 * rows[j] * (A1 - A0) * Math.PI) / 180 / n), steep = ease(0.45, 1.25, Math.hypot(di, dj)), bed = 0.5 + 0.5 * Math.sin(y * 0.19 + 2.2 * n2(i * 0.05, j * 0.3)), deep = ease(0.12, 0.55, G[at]);
    const rub = [0.47, 0.325, 0.195], rock = [0.60 + 0.08 * bed, 0.435 + 0.075 * bed, 0.27 + 0.065 * bed]; for (let c = 0; c < 3; c++) col.push((rub[c] * (1 - steep) + rock[c] * steep) * (0.66 + 0.34 * deep) * (0.93 + 0.14 * hash(i, j)));
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < w - 1; j++) { const a = i * w + j, b = a + 1, c = a + w, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}
// the ground, both banks and their slopes to the water, with the lake's place left open, in the city's frame
export function ground() {
  const g = new THREE.BufferGeometry(), p = [], S = RIVER.shore, F = S - 9, W = -640, far = 30000, y = -0.03, strips = [[far, y], [6000, y], [900, y], [LAKE.a1, y], [LAKE.a0, y], [-60, y], [S - 0.2, y], [F, RIVER.bed], [W + 14, RIVER.bed], [W, 0.4], [W - 300, 0.6], [-4200, 1], [-12000, 1]], C = [-30000, -6000, -1500, -300, -60, LAKE.c0, LAKE.c1, 300, 1500, 6000, 30000], idx = [];
  for (const [a, h] of strips) for (const c of C) p.push(a, h, c);
  for (let i = 0; i < strips.length - 1; i++) for (let j = 0; j < C.length - 1; j++) { if (strips[i][0] === LAKE.a1 && C[j] === LAKE.c0) continue; const a = i * C.length + j, b = a + 1, c = a + C.length, d = c + 1; idx.push(a, c, b, b, c, d); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}
export const NOISE_GLSL = `
float cH( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
float cN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( cH( i ), cH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( cH( i + vec2( 0.0, 1.0 ) ), cH( i + 1.0 ), f.x ), f.y ); }
float cF( vec2 p ) { return cN( p ) * 0.5 + cN( p * 2.03 + 7.1 ) * 0.25 + cN( p * 4.1 + 3.3 ) * 0.125 + cN( p * 8.3 + 1.7 ) * 0.0625; }
`;
void AXIS; void toCity; void QUAY;
