// cloud.mjs: THE ORION NEBULA'S SHAPE, as numbers. Pure; cloud-worker.js makes it off the page's thread.
//
// What is known (O'Dell and others 2009): a dark cold cloud behind; in its near face a hollow, burnt out by one star, Theta 1 Orionis
// C, that stands a fifth of a parsec before its back; the Bright Bar, where that face turns up edge on, a quarter of a parsec to the
// south-east; a thin veil across the front; a dark bay reaching in from the north-east. That is laid here, and the rest is grown:
// the star's light is followed outward through the gas, and gas glows as it takes that light up. So each edge that faces the star
// has a bright skin, and shadows fall behind what stands in the way, without anyone painting them. The small folds are made up.
//
// Parsecs, from the star: x east, y north, z toward the Sun. The grid is fine by the star and wide far out (`far`, `row`).
export const BOX = 4, KNEE = 0.45; const S = Math.asinh(BOX / KNEE);
export const far = (u) => KNEE * Math.sinh((u * 2 - 1) * S), row = (x) => (Math.asinh(x / KNEE) / S + 1) / 2;
export const GLOW = { k: 60, most: 40 }, DARK = 26;          // how the bytes are read: glow = (exp(b ln(1 + most k)) - 1) / k; darkness a parsec = DARK a^2
const hash = (x, y, z) => { let n = Math.imul(x, 1597334673) ^ Math.imul(y, 3812015801 | 0) ^ Math.imul(z, 2798796415 | 0); n = Math.imul(n ^ (n >>> 15), 2246822519 | 0); n ^= n >>> 13; return (n >>> 0) / 4294967295; };
export function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * t * (t * (t * 6 - 15) + 10), u = f(x - i), v = f(y - j), w = f(z - k), L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hash(i, j, k), hash(i + 1, j, k), u), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v), L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w) * 2 - 1;
}
export const folds = (x, y, z, n = 4) => { let s = 0, a = 0.5; [x, y, z] = [0.36 * x + 0.48 * y - 0.8 * z, -0.8 * x + 0.6 * y, 0.48 * x + 0.64 * y + 0.6 * z];          // (turned, so that no fold runs along the grid)
  for (let i = 0; i < n; i++) { s += a * noise(x, y, z); [x, y, z] = [y * 2.03 + 17.1, z * 2.03 - 4.7, x * 2.03 + 9.2]; a *= 0.5; } return s; };
const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** the near face of the dark cloud: how far toward the Sun it stands there */
export function face(x, y) {
  const r = Math.hypot(x, y), sw = r > 1e-6 ? (-x - y) / r * 0.7071 : 0, bar = (x - y) * 0.7071 + 0.05 * Math.sin((x + y) * 7) + 0.03 * noise(x * 9, y * 9, 3), along = (x + y) * 0.7071;
  return -0.2 + 0.62 * r * r / (r + 0.9) * (1 - 0.42 * sw) + 0.26 * step(0.17, 0.30, bar) * (1 - step(0.35, 0.8, Math.abs(along + 0.05))) + (0.09 + 0.24 * Math.min(1.6, r)) * folds(x * 1.7 + 3, y * 1.7, 1.3, 5) + 0.035 * folds(x * 11, y * 11, 8, 3);
}
/** how much gas and dust there is at a place (1: the dark cloud's own) */
export function gas(x, y, z, f = face(x, y)) {
  const r = Math.hypot(x, y, z), out = 1 - step(2.3, 3.8, Math.hypot(x, y, z * 1.1) + 0.7 * noise(x * 1.1 + 5, y * 1.1, z * 1.1)), n = folds(x * 2.6, y * 2.6, z * 2.6, 4);
  let g = step(0.10, -0.10, (z - f) / (0.35 + 0.65 * Math.min(1, r)) - 0.10 * n) * (0.75 + 0.6 * n);
  // the bay from the north-east, and smaller ragged pieces adrift before the wall
  { const t = Math.max(0, Math.min(1, ((x - 0.12) + (y - 0.26)) / 2.3)), dx = x - 0.12 - t * 1.15, dy = y - 0.26 - t * 1.15, dz = z - 0.30 - t * 0.5, w = 0.05 + 0.34 * t; g += 0.9 * step(1.25, 0.45, Math.hypot(dx, dy, dz * 0.8) / w + 0.8 * n); }
  { const c = folds(x * 3.3 + 40, y * 3.3, z * 3.3 - 9, 4); g += 0.7 * step(0.23, 0.36, c) * step(0.25, 0.7, r) * step(1.1, 0.2, z - f); }
  // the veil: a thin bent sheet across the front, in threads
  { const q = Math.hypot(x + 0.35, y + 0.35, z + 0.5) - 2.55 - 0.30 * folds(x * 0.9, y * 0.9, 5, 3), th = 1 - Math.abs(folds(x * 1.9, y * 1.9 + 7, z * 1.9, 4)) * 3.2; g += 0.05 * Math.exp(-q * q / 0.012) * Math.max(0, th) ** 2; }
  return Math.max(0, g * out + 0.0014 * out * (1 + 1.2 * n));
}
/** the whole of it: n x n x n places of four bytes: glow, how much of that is the green of twice-robbed oxygen, light thrown back by dust, darkness */
export function makeCloud(n = 112, told = () => {}) {
  const G = new Float32Array(n * n * n), P = Float64Array.from({ length: n }, (_, i) => far((i + 0.5) / n)), out = new Uint8Array(4 * n * n * n), at = (x, y, z) => { const c = (v) => Math.max(0, Math.min(n - 1.001, row(v) * n - 0.5)), a = c(x), b = c(y), d = c(z), i = a | 0, j = b | 0, k = d | 0, u = a - i, v = b - j, w = d - k, o = i + n * (j + n * k), m = n * n;
    return ((G[o] * (1 - u) + G[o + 1] * u) * (1 - v) + (G[o + n] * (1 - u) + G[o + n + 1] * u) * v) * (1 - w) + ((G[o + m] * (1 - u) + G[o + m + 1] * u) * (1 - v) + (G[o + m + n] * (1 - u) + G[o + m + n + 1] * u) * v) * w; };
  for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) { const f = face(P[i], P[j]); for (let k = 0; k < n; k++) G[i + n * (j + n * k)] = gas(P[i], P[j], P[k], f); } if (j % 8 === 0) told(0.7 * j / n); }
  const EAT = 34, N = 26;          // how much of the star's light a parsec of the cloud takes up
  for (let k = 0; k < n; k++) { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = P[i], y = P[j], z = P[k], d = Math.hypot(x, y, z), o = i + n * (j + n * k), g = G[o]; let t = 0, was = 0;
    for (let q = 1; q <= N; q++) { const s = (q / N) ** 1.4, m = (s + was) / 2; t += at(x * m, y * m, z * m) * (s - was) * d; was = s; }
    const T = Math.exp(-EAT * t), flux = 1.7 / (d + 0.16) ** 1.15, glow = EAT * g * flux * T * 0.030, dust = g * flux * Math.exp(-EAT * 0.16 * t) * 0.07;          // (how it dims outward is pressed together, as those who make pictures of it do: by a plain square its rim would be lost)
    out[4 * o] = 255 * Math.min(1, Math.log1p(GLOW.k * glow) / Math.log1p(GLOW.k * GLOW.most)); out[4 * o + 1] = 255 * step(0.25, 0.9, T) * step(1.9, 0.25, d); out[4 * o + 2] = 255 * Math.min(1, Math.log1p(GLOW.k * dust) / Math.log1p(GLOW.k * GLOW.most)); out[4 * o + 3] = 255 * Math.min(1, Math.sqrt(g / 1.4));
  } if (k % 8 === 0) told(0.7 + 0.3 * k / n); }
  return out;
}
