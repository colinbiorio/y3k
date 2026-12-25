// relief.mjs: THE LIE OF A WORLD, as it is seen from space. A picture sent home by a probe says how light its ground is, and for
// many a moon only of the half that was in the light when the probe went by. The rest is a flat grey. Here the same ground one can
// stand on there (../worlds/moons.mjs) is read all round the world: its slopes, so that the low Sun finds its craters, and how
// light it is where no picture was ever taken. True: the pictures, and the great landmarks. Made: what lies between them, and all
// of the dark halves; the same for everyone, and the same ground when one comes down.
import { WORLDS, createRecipe, noise3 } from '../worlds/recipe.mjs';
import { moonRecipe } from '../worlds/moons.mjs';

/** has it a lie of its ground to be asked for (Mars from its survey; not under thick air) */
export const lies = (id) => Object.hasOwn(WORLDS, id) && !['moon', 'venus', 'titan'].includes(id);

// the mean over a box of (2r+1)^2 texels, round the world sideways and stopping at its poles
function boxed(a, w, h, r) {
  const t = new Float32Array(w * h), o = new Float32Array(w * h);
  for (let j = 0; j < h; j++) { let s = 0; for (let i = -r; i <= r; i++) s += a[j * w + ((i + w) % w)]; for (let i = 0; i < w; i++) { t[j * w + i] = s / (2 * r + 1); s += a[j * w + ((i + r + 1) % w)] - a[j * w + ((i - r + w) % w)]; } }
  for (let i = 0; i < w; i++) { let s = 0, n = 0; for (let j = 0; j <= Math.min(r, h - 1); j++) { s += t[j * w + i]; n++; } for (let j = 0; j < h; j++) { o[j * w + i] = s / n; if (j + r + 1 < h) { s += t[(j + r + 1) * w + i]; n++; } if (j - r >= 0) { s -= t[(j - r) * w + i]; n--; } } }
  return o;
}
/** what a picture knows of its world: b is 1 where it is sharp, a half where it was taken from far off and is a blur, 0 where it is
 *  one flat grey, each edge made soft; rough: how much its sharp part differs from place to place. g: how light each texel is, 0..255 */
export function known(g, w, h) {
  const N = w * h, m = boxed(g, w, h, 1), v = new Float32Array(N), y = (i, j) => g[Math.min(h - 1, Math.max(0, j)) * w + ((i + w) % w)];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) v[j * w + i] = (y(i, j) - (y(i - 1, j) + y(i + 1, j) + y(i, j - 1) + y(i, j + 1)) / 4) ** 2;          // (what is finer than a slope: a blur has none)
  const V = boxed(v, w, h, Math.round(w / 100)), on = (a, r) => boxed(boxed(Float32Array.from(a, (x) => (x > 0.55 ? 1 : 0)), w, h, 2), w, h, r), best = Float32Array.from(V).sort()[Math.floor(N * 0.85)], line = Math.max(0.5, best * 0.16);
  const flat = V.map((x) => (x < 0.12 ? 1 : 0)), dull = V.map((x) => (x < line ? 1 : 0)), part = (a) => a.reduce((s, x) => s + x, 0) / N, R = Math.round(w / 80), wide = (a) => { const k = on(boxed(a, w, h, 3), R).map((x) => Math.min(1, x * 1.6)); return boxed(k, w, h, Math.round(R / 2)); };
  const F = part(flat) > 0.004 ? wide(flat) : null, D = part(dull) > 0.02 ? wide(dull) : null, b = new Float32Array(N); let sum = 0, n = 0, light = 0;
  for (let k = 0; k < N; k++) { b[k] = 0.5 * (1 - (F ? F[k] : 0)) + 0.5 * (1 - Math.max(D ? D[k] : 0, F ? F[k] : 0)); if (b[k] > 0.95) { sum += (g[k] - m[k]) ** 2 + v[k]; light += g[k]; n++; } }
  return { b, rough: n ? 2.2 * Math.sqrt(sum / n) / Math.max(20, light / n) : 0.06 };
}
const RAD = Math.PI / 180;
/** the picture of it, a row at a time (it yields how far it is): red and green its slopes east and north, blue what its own
 *  picture knows there (known, above), alpha how light the made ground is (a half: as light as the rest), or on Io what glows */
export function* relief(id, w, { k = null, rough = 0.08, survey = null } = {}) {
  const h = w >> 1, B = WORLDS[id], C = survey ? createRecipe(id, survey) : moonRecipe(id), S = (2 * Math.PI * B.R) / w, H = new Float32Array(w * h), A = new Float32Array(w * h), F = new Float32Array(w * h), io = id === 'io', step = 180 / h, OFF = [[0.31, 0.12], [-0.12, 0.33], [-0.33, -0.14], [0.13, -0.31]];
  for (let j = 0; j < h; j++) {
    const lat = 90 - ((j + 0.5) / h) * 180; if (!(j & 3)) yield j / h * 0.95;
    for (let i = 0; i < w; i++) {
      const n = j * w + i, lon = ((i + 0.5) / w) * 360 - 180, u = k ? Math.max(0, 2 * k[n] - 1) : 0, s = C.survey(lat, lon), rough_ = s[1]; let base = s[0]; if (io) { A[n] = C.tone(lat, lon, base, 0, [1, 1, 1]); }
      if (!survey) { base *= 0.2; for (let q = 0; q < 4; q++) base += 0.2 * C.survey(Math.max(-90, Math.min(90, lat + OFF[q][0] * step)), lon + OFF[q][1] * step)[0]; }          // (furrows finer than a texel come out even, not as a pattern)
      H[n] = base; if (!survey && u < 0.98) { const f = C.fine(lat, lon, S, rough_); H[n] += (1 - u) * f[0]; F[n] = f[1]; }
    }
  }
  const out = new Uint8Array(4 * w * h), EX = new Float32Array(w * h), NY = new Float32Array(w * h), T = new Float32Array(w * h); let sum = 0, two = 0;
  const at = (i, j) => H[Math.min(h - 1, Math.max(0, j)) * w + ((i + w) % w)];
  for (let j = 0; j < h; j++) { const c = Math.max(0.06, Math.cos((90 - ((j + 0.5) / h) * 180) * RAD)); for (let i = 0; i < w; i++) { const n = j * w + i, ex = EX[n] = (at(i + 1, j) - at(i - 1, j)) / (2 * S * c), ny = NY[n] = (at(i, j - 1) - at(i, j + 1)) / (2 * S); sum += Math.min(0.09, ex * ex + ny * ny) * c; } }
  // over tens of kilometres a ground is nearly flat: it is drawn steeper than it is, up to seven times, so that a low Sun finds it
  const steep = Math.min(7, Math.max(1, 0.13 / Math.sqrt(sum / (w * h * 0.637) + 1e-9)));
  for (let j = 0; j < h; j++) {
    const lat = (90 - ((j + 0.5) / h) * 180) * RAD;
    for (let i = 0; i < w; i++) {
      const n = j * w + i, x = at(i, j), e0 = EX[n] * steep, n0 = NY[n] * steep, less = 1 / (1 + 0.9 * Math.hypot(e0, n0)), ex = e0 * less, ny = n0 * less, l = 1 / Math.hypot(ex, ny, 1);
      out[4 * n] = 127.5 - 127.5 * ex * l; out[4 * n + 1] = 127.5 - 127.5 * ny * l; out[4 * n + 2] = 255 * (k ? k[n] : 0);
      if (io) { out[4 * n + 3] = 255 * Math.min(1, A[n]); continue; }
      const lon = (((i + 0.5) / w) * 360 - 180) * RAD, p = [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)], up = x - (at(i - 1, j) + at(i + 1, j) + at(i, j - 1) + at(i, j + 1)) / 4;
      T[n] = 1.2 * noise3(p[0] * 1.9 + 7, p[1] * 1.9, p[2] * 1.9) + noise3(p[0] * 5.1, p[1] * 5.1 + 3, p[2] * 5.1) + 0.8 * noise3(p[0] * 14, p[1] * 14, p[2] * 14 + 5) + 0.6 * noise3(p[0] * 41, p[1] * 41, p[2] * 41 + 5) + 0.5 * noise3(p[0] * 120, p[1] * 120 + 9, p[2] * 120) - 2.05 + 0.4 * Math.tanh((up / S) * 30) + 1.6 * F[n]; two += T[n] * T[n];
    }
  }
  if (!io) { const as = Math.min(0.3, Math.max(0.05, rough)) / Math.sqrt(two / (w * h)); for (let n = 0; n < w * h; n++) out[4 * n + 3] = 255 * Math.min(1, Math.max(0.12, 0.5 * (1 + as * T[n]))); }          // (as uneven as the part that was photographed)
  return out;
}
