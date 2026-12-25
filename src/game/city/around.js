// around.js — WHAT LIES ROUND THE TEMPLE: the river (directly before it then: it has moved half a kilometre west since),
// boats at the landing, the town's white houses, palms, green fields (it is midwinter: the flood has gone down and the
// wheat is up), and the hills of the west bank with their peak, where they stand. Houses, palms, boats and fields are made,
// after what such places were; the hills' place and height are known.
import * as THREE from 'three';
import { RIVER, TOWN, QUAY, PYLON, AXIS, toCity } from './plan.js';
import { kit } from './build.js';

const rnd = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const LIME = [1, 0.985, 0.95], DOOR = [0.4, 0.26, 0.17], DARK = [0.16, 0.13, 0.12];

// the town: houses in lanes on the bank, north and south of the landing, and beyond the great wall
export function houses() {
  const K = kit(), r = rnd(7), one = (a, c, w, d, h, near) => {
    const x0 = a - w / 2, x1 = a + w / 2, z0 = c - d / 2, z1 = c + d / 2, t = [0.9 + r() * 0.16, 0.87 + r() * 0.15, 0.8 + r() * 0.14], tint = LIME.map((v, i) => v * t[i]);
    K.block(x0, x1, z0, z1, -0.1, h, { faces: 'wesn', lean: 0.03, paint: { s: 'lime', tint, u: Math.floor(r() * 6) } }); const q = 0.03 * h; K.panel([x0 + q, h - 0.55, z1 - q], [1, 0, 0], [0, 0, -1], w - 2 * q, d - 2 * q, { s: 'lime', tint: tint.map((v) => v * 0.92) });
    const e = c < 0 ? 1 : -1, zf = e > 0 ? z1 : z0, dir = e > 0 ? [1, 0, 0] : [-1, 0, 0], off = (u) => (e > 0 ? x0 + u : x1 - u), put = (u, y, ww, hh, tn) => K.panel([off(u), y, zf - e * (0.03 * (y + hh / 2)) + e * 0.05], dir, [0, 1, 0], ww, hh, { tint: tn });
    put(w * 0.3, 0, 1.0, 2.1, DOOR); put(w * 0.3 - 0.14, 2.1, 1.28, 0.2, [0.85, 0.4, 0.28]); for (let u = 0.8; u < w - 0.9; u += 1.9) put(u, h > 4.6 ? 3.6 : 2.55, 0.5, 0.6, DARK);
    if (h > 4.6 && near) { K.block(x0 + 0.4, x1 - 0.4, e > 0 ? z0 + 0.6 : z1 - 2.6, e > 0 ? z0 + 2.6 : z1 - 0.6, h - 0.5, h + 1.8, { faces: 'wesnt', paint: { s: 'lime', tint } }); }
    if (near) for (let i = 0; i < 3; i++) K.turned(x0 - 0.5 - r() * 0.5, c + (r() - 0.5) * d, [[0, 0.12, 0], [0.25, 0.27, 0.3], [0.6, 0.24, 0.6], [0.78, 0.12, 0.8], [0.86, 0.16, 0.9]], { seg: 9, tint: [0.85, 0.5, 0.34] });
  };
  for (const s of [-1, 1]) for (let row = 0; row < 3; row++) for (let c = 24 + r() * 4; c < 210; ) { const w = 8 + r() * 5, d = 7 + r() * 6; if (r() > 0.12) one(-146 - row * 14 - r() * 2, s * (c + d / 2), w, d, 3.4 + (r() > 0.55 ? 2.8 : 0) + r(), c < 90); c += d + 1.6 + r() * 3; }
  for (let i = 0; i < 90; i++) { const a = -130 + r() * 280, s = r() > 0.5 ? 1 : -1, c = s > 0 ? TOWN.c1 + 14 + r() * 180 : TOWN.c0 - 14 - r() * 180; one(a, c, 9 + r() * 7, 8 + r() * 6, 3.4 + (r() > 0.6 ? 2.8 : 0) + r(), false); }
  return K;
}
// a date palm, 10 m to its crown, and where they grow
export function palmKit() {
  const K = kit(), r = rnd(11), st = []; for (let i = 0; i <= 9; i++) { const t = i / 9; st.push([[0.5 * t * t, 10 * t, 0], 0.27 - 0.09 * t + (i % 2) * 0.02, 0.27 - 0.09 * t + (i % 2) * 0.02]); } K.body(st, { seg: 7, tint: [0.62, 0.5, 0.38], up: [0, 0, 1] });
  const top = [0.5, 10, 0], leaf = (yaw, rise, len, tint) => { const cy = Math.cos(yaw), sy = Math.sin(yaw), at = []; let x = 0, y = 0, a = rise; const n = 11; for (let i = 0; i <= n; i++) { at.push([x, y]); x += Math.cos(a) * len / n; y += Math.sin(a) * len / n; a -= 0.17 + 0.05 * i / n; }
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const w = (k) => 0.62 * Math.sin(Math.min(1, (k + 0.6) / 3) * Math.PI / 2) * (1 - 0.72 * (k / n) ** 2), P = (k, e, dn) => { const [u, v] = at[k], z = s * e; return [top[0] + cy * u - sy * z, top[1] + v - dn, top[2] + sy * u + cy * z]; }; const p = [P(i, 0.015, 0), P(i + 1, 0.015, 0), P(i + 1, w(i + 1) * 0.55, 0.12 + 0.25 * w(i + 1)), P(i, w(i), 0.1 + 0.4 * w(i))], nrm = [-sy * s * 0.45, 0.89, cy * s * 0.45]; const f = s > 0 ? [p[3], p[2], p[1], p[0]] : p; K.quad(f, [[0, 0], [1, 0], [1, 1], [0, 1]], { tint, n: nrm }); } };
  for (let i = 0; i < 26; i++) { const k = i / 26; leaf(i * 2.39996, 1.25 - k * 1.55, 3.3 + r() * 0.9, [0.42 + 0.1 * r(), 0.55 + 0.12 * r(), 0.3]); } for (let i = 0; i < 7; i++) leaf(i * 0.9 + 0.3, -0.5 - r() * 0.3, 2.6, [0.72, 0.58, 0.38]);
  for (let i = 0; i < 5; i++) K.ball([0.5 + Math.cos(i * 1.3) * 0.5, 9.5, Math.sin(i * 1.3) * 0.5], [0.16, 0.34, 0.16], { tint: [0.62, 0.3, 0.16], seg: 6 });
  return K;
}
export function palms() {
  const r = rnd(23), out = []; for (const s of [-1, 1]) { for (let a = -118; a < -84; a += 8.5) for (const c of [24, 33]) out.push([a + r() * 1.5, s * (c + r() * 1.5)]); for (let c = 20; c < 250; c += 9 + r() * 9) out.push([-183 + r() * 3, s * c]); for (let i = 0; i < 13; i++) out.push([-60 + r() * 40 - (s > 0 ? 52 : 0), s * (48 + r() * 70)]); }
  for (let i = 0; i < 70; i++) out.push([-720 - r() * 500, (r() - 0.5) * 1500]); for (let i = 0; i < 50; i++) out.push([-170 + r() * 400, (r() > 0.5 ? 1 : -1) * (400 + r() * 700)]);
  return out.filter(([a, c]) => !(a > -78 && a < -46 && c > -46 && c < -18) && !(a > -44 && a < -6 && c > 18 && c < 90)).map(([a, c]) => ({ a, c, k: 0.75 + r() * 0.55, yaw: r() * 6.28 }));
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
// the hills of the west: a ridge by its bearing, its height as it stands seen from here
export function hills() {
  const pos = [], idx = [], n = (x, s) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f), h = (k) => { const v = Math.sin((k + s) * 127.1) * 43758.5453; return v - Math.floor(v); }; return h(i) * (1 - u) + h(i + 1) * u; };
  const crest = (az) => { const g = (m, w, h) => h * Math.exp(-(((az - m) / w) ** 2)); return 60 + g(288, 7.5, 235) + g(296, 11, 150) + g(276, 13, 130) + g(262, 16, 105) + g(312, 14, 120) + g(243, 18, 60) + 46 * (n(az / 3.1, 3) - 0.5) + 26 * (n(az / 1.1, 9) - 0.5); };
  const rows = [[3900, 0], [4350, 0.1], [4700, 0.24], [4960, 0.42], [5120, 0.74], [5260, 0.86], [5700, 0.93], [6300, 1.0], [7600, 0.8], [9500, 0.25]], A0 = 205, A1 = 350, steps = 290;
  for (let i = 0; i <= steps; i++) { const az = A0 + ((A1 - A0) * i) / steps, c = crest(az) * Math.min(1, (az - A0) / 18, (A1 - az) / 22), t = (az * Math.PI) / 180; rows.forEach(([r, k], j) => { const wob = j && j < 9 ? (n(az / 1.7 + j * 7, 31) - 0.5) * 520 + (n(az / 0.55, 5 + j) - 0.5) * 170 : 0, R = r + wob; pos.push(Math.sin(t) * R, Math.max(-2, c * k * (0.9 + 0.2 * n(az / 0.8 + j * 3, 13))), -Math.cos(t) * R); }); }
  const w = rows.length; for (let i = 0; i < steps; i++) for (let j = 0; j < w - 1; j++) { const a = i * w + j, b = a + 1, c = a + w, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}
// the ground, both banks and their slopes to the water, in the city's frame
export function ground() {
  const g = new THREE.BufferGeometry(), p = [], S = RIVER.shore, F = S - 9, W = -640, far = 9000, y = -0.03, strips = [[far, y], [600, y], [160, y], [-60, y], [S - 0.2, y], [F, RIVER.bed], [W + 14, RIVER.bed], [W, 0.4], [W - 300, 0.6], [-4200, 1]], C = [-9000, -1500, -300, -60, 60, 300, 1500, 9000], idx = [];
  for (const [a, h] of strips) for (const c of C) p.push(a, h, c);
  for (let i = 0; i < strips.length - 1; i++) for (let j = 0; j < C.length - 1; j++) { const a = i * C.length + j, b = a + 1, c = a + C.length, d = c + 1; idx.push(a, c, b, b, c, d); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}
export const NOISE_GLSL = `
float cH( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
float cN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( cH( i ), cH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( cH( i + vec2( 0.0, 1.0 ) ), cH( i + 1.0 ), f.x ), f.y ); }
float cF( vec2 p ) { return cN( p ) * 0.5 + cN( p * 2.03 + 7.1 ) * 0.25 + cN( p * 4.1 + 3.3 ) * 0.125 + cN( p * 8.3 + 1.7 ) * 0.0625; }
`;
void AXIS; void toCity; void QUAY;
