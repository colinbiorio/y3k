// face.mjs: THE FACE OF A WORLD, from its page of numbers (settle.mjs): how high its ground is anywhere, and the pictures it is seen
// by from space. Pure; paint-worker.js runs it off the page's thread. The same numbers give the same face to everyone.
import { noise3, craterAt } from '../worlds/recipe.mjs';
import { dice } from './making.mjs';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
/** a colour by hue (0..1), strength and light, linear */
function hue(h, s, l) { const f = (n) => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0) ** 2.2, f(8) ** 2.2, f(4) ** 2.2]; }
const toByte = (v) => { v = clamp(v, 0, 1); return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)); };
export const SHAPE = { 'ember': 0, 'bare': 0, 'dust': 0, 'sea': 0, 'ice': 0 };
export const rocky = (o) => Object.prototype.hasOwnProperty.call(SHAPE, o.t);

export function createFace(o) {
  const d = dice(o.s), off = Array.from({ length: 8 }, () => [d() * 200 - 100, d() * 200 - 100, d() * 200 - 100]), N = (k, x, y, z, f) => 2.3 * noise3(x * f + off[k][0], y * f + off[k][1], z * f + off[k][2]) - 1.15;
  const fbm = (k, x, y, z, f, n, r = 0.52) => { let s = 0, a = 1, m = 0; for (let i = 0; i < n; i++) { s += a * N(k, x, y, z, f); m += a; a *= r; f *= 2.13; } return s / m; };
  const ridge = (k, x, y, z, f, n) => { let s = 0, a = 1, m = 0, w = 1; for (let i = 0; i < n; i++) { let v = 1 - Math.abs(N(k, x, y, z, f)); v *= v; s += a * v * w; m += a; w = clamp(v * 1.6, 0, 1); a *= 0.5; f *= 2.2; } return s / m; };
  const grand = 1 + 1.6 * d(), high = clamp(9000 * (6371 / o.r) ** 0.6, 2500, 22000), worn = o.t === 'sea' ? 0 : o.t === 'dust' ? 0.35 : o.t === 'bare' ? 1 : o.t === 'ice' ? 0.35 * d() : 0.12;
  // the large craters, each a place on the globe
  const pits = []; for (let i = 0, m = Math.round((o.t === 'bare' ? 520 : o.t === 'sea' ? 0 : 190) * (0.4 + d()) * worn ** 0.5); i < m; i++) { const z = d() * 2 - 1, a = d() * 6.2832, s = Math.sqrt(1 - z * z), R = 0.012 + 0.2 * d() ** 5; pits.push({ x: s * Math.cos(a), y: s * Math.sin(a), z, R, fresh: d() ** 2, ray: d() < (o.t === 'bare' ? 0.1 : o.t === 'ice' ? 0.04 : 0) && R < 0.06 }); }
  const CELLS = 24, grid = new Map(); for (const p of pits) { const w = 2.1 * p.R + (p.ray ? p.R * 7 : 0), lo = [p.x, p.y, p.z].map((v) => Math.floor((v - w + 1) / 2 * CELLS)), hi = [p.x, p.y, p.z].map((v) => Math.floor((v + w + 1) / 2 * CELLS)); for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) { const q = i * 4096 + j * 64 + k; (grid.get(q) || grid.set(q, []).get(q)).push(p); } }
  let bright = 0, rug = 0;
  /** the ground there over the middle of its heights (m), before any sea. n: how fine */
  function height(x, y, z, n = 7) {
    const wx = 0.35 * N(1, x, y, z, 1.7), wy = 0.35 * N(2, x, y, z, 1.7), wz = 0.35 * N(3, x, y, z, 1.7), a = x + wx, b = y + wy, c = z + wz;
    let h = fbm(0, a, b, c, grand, n, 0.5) * 1.15; bright = 0; rug = smooth(-0.35, 0.5, h);
    if (worn < 0.9) { const belt = smooth(0.12, 0.62, 0.5 + 0.5 * N(4, a, b, c, 1.4)) * smooth(-0.3, 0.25, h); rug = belt; h += belt * (ridge(5, a, b, c, 2.6, Math.max(3, n - 1)) - 0.35) * 0.62; }
    h *= high * (1 - 0.35 * worn);
    const near = grid.get(Math.floor((x + 1) / 2 * CELLS) * 4096 + Math.floor((y + 1) / 2 * CELLS) * 64 + Math.floor((z + 1) / 2 * CELLS));
    if (near) for (const p of near) { const l = Math.hypot(x - p.x, y - p.y, z - p.z), t = l / p.R; if (t < 2) { const km = p.R * o.r; h += craterAt(t, clamp(km * 0.08, 0.2, 4) * 1000 * 5, p.fresh, 1) * 0.9; } if (p.ray && t < 7) bright = Math.max(bright, (1 - t / 7) ** 1.5 * (0.35 + 0.65 * smooth(-0.1, 0.5, N(6, (x - p.x) / l * 5, (y - p.y) / l * 5, (z - p.z) / l * 5, 2.2)))); }
    return h;
  }
  // where the sea stands: as much of the ground under it as its numbers say
  let level = -Infinity; if (o.t === 'sea') { const all = []; for (let i = 0; i < 3000; i++) { const z = 1 - 2 * (i + 0.5) / 3000, a = i * 2.39996323, s = Math.sqrt(1 - z * z); all.push(height(s * Math.cos(a), s * Math.sin(a), z, 4)); } all.sort((p, q) => p - q); level = all[Math.floor(clamp(o.sea, 0, 0.999) * 3000)]; }
  const c = o.c / 256, K = {
    bare: { lo: hue(0.06 + 0.05 * c, 0.05 + 0.16 * d(), 0.2 + 0.1 * d()), hi: hue(0.07 + 0.06 * d(), 0.04 + 0.12 * d(), 0.46 + 0.12 * d()) },
    dust: { lo: hue(0.03 + 0.05 * c, 0.3 + 0.25 * d(), 0.24), hi: hue(0.05 + 0.06 * c, 0.4 + 0.3 * d(), 0.56) },
    ice: { lo: hue(c < 0.5 ? 0.57 : 0.06, 0.2 + 0.2 * d(), 0.55), hi: hue(0.56 + 0.04 * d(), 0.15, 0.88) },
    ember: { lo: [0.012, 0.01, 0.01], hi: hue(0.05, 0.14, 0.24) },
    sea: { sand: hue(0.08 + 0.05 * c, 0.3 + 0.2 * d(), 0.6), rock: hue(0.05 + 0.07 * d(), 0.12, 0.36), cover: hue([0.27, 0.33, 0.19, 0.08, 0.93, 0.5][Math.floor(d() * 6)], 0.3 + 0.2 * d(), 0.2 + 0.07 * d()) },
  }[o.t];
  const cracks = 2 + 3 * d(), warm = o.t === 'sea' ? 283 + 0.4 * ((o.T || 255) - 255) + 4 * Math.log(Math.max(0.3, o.p || 1)) : o.T || 250;     // where there are seas the air holds warmth, and more of it where less comes
  /** its colour there: [r, g, b, more], linear. `more`: how much it glows (a molten world) */
  function tint(x, y, z, h, slope) {
    const n = 0.5 + 0.5 * fbm(7, x, y, z, 5, 4), lat = Math.abs(z);
    if (o.t === 'sea') {
      const over = h - level, T = warm + 14 - 48 * lat * lat - Math.max(0, over) * 0.0062, ice = smooth(266, 256, T + 10 * (n - 0.5)); if (over < 0) return [...mix3([0.02, 0.05, 0.08], [0.7, 0.78, 0.84], smooth(262, 254, T + 8 * (n - 0.5))), ice > 0.5 ? 0 : 1];
      const wet = clamp(0.5 + 0.9 * N(6, x, y, z, 2.1) + 0.55 * Math.cos(lat * 7.5) - over / 9000, 0, 1), green = smooth(0.42, 0.72, wet) * smooth(262, 279, T) * (1 - smooth(0.25, 0.6, slope));
      let q = mix3(K.sand, K.rock, clamp(over / 4200 + slope * 1.4 + (n - 0.5) * 0.7, 0, 1)); q = mix3(q, K.cover, green * (0.75 + 0.25 * n)); return [...mix3(q, [0.72, 0.77, 0.82], ice), 0];
    }
    if (o.t === 'ember') { const w = 1 - Math.abs(fbm(6, x, y, z, 3.1, 5)), run = smooth(0.93, 0.995, w) * (0.35 + 0.65 * n) + smooth(-0.1, -0.5, h / high) * 0.8; return [...mix3(K.lo, K.hi, clamp(0.4 + h / high + 0.5 * (n - 0.5), 0, 1)), clamp(run, 0, 1)]; }
    if (o.t === 'ice') { const w = 1 - Math.abs(fbm(6, x, y, z, cracks, 5, 0.6)), line = smooth(0.95, 0.99, w) * 0.65; let q = mix3(K.hi, K.lo, clamp(0.25 + 0.9 * (n - 0.45) - h / high * 0.35, 0, 1)); q = mix3(q, c < 0.6 ? [0.2, 0.09, 0.045] : [0.12, 0.2, 0.3], line); return [...mix3(q, [0.9, 0.93, 0.96], bright), 0]; }
    let q = mix3(K.lo, K.hi, clamp(0.5 + 0.75 * h / high + 1.1 * (n - 0.5) + 0.5 * N(6, x, y, z, 1.6), 0, 1)); q = mix3(q, [0.62, 0.6, 0.57], bright * 0.55);
    if (o.t === 'dust') { const T = o.T + 12 - 62 * lat * lat, cap = smooth(178, 168, T + 9 * (n - 0.5) - Math.max(0, h) * 0.001) * (0.6 + 0.4 * n); q = mix3(q, [0.8, 0.82, 0.84], cap); }
    return [...q, 0];
  }
  /** the clouds over a world with seas: 0..1 */
  function cloud(x, y, z) { const lat = Math.asin(clamp(z, -1, 1)), tw = 0.6 * N(1, x, y, z, 2.3), a = x + tw * y * 0.6, b = y - tw * x * 0.6, n = 0.5 + 0.5 * fbm(4, a, b, z * 1.7, 2.6, 6, 0.6), belt = 0.5 + 0.34 * Math.cos(6 * lat) + 0.1 * N(2, 0, 0, z, 4); return smooth(0.42, 0.86, n * 0.75 + belt * 0.42 * (0.6 + 0.3 * clamp(o.p || 1, 0.3, 2))); }
  // a giant, or a world under cloud: bands, by how warm it is
  const T = o.T, pal = o.t === 'giant' || o.t === 'blue' ? (T > 900 ? [hue(0.02, 0.4, 0.14), hue(0.03, 0.45, 0.26)] : T > 330 ? [hue(0.6, 0.5, 0.26), hue(0.58, 0.4, 0.42)] : T > 160 ? [hue(0.09, 0.12, 0.62), hue(0.58, 0.12, 0.84)] : o.t === 'blue' ? [hue(0.5 + 0.12 * c, 0.42, 0.5), hue(0.5 + 0.1 * c, 0.34, 0.68)] : [[hue(0.03 + 0.04 * c, 0.42, 0.36), hue(0.1, 0.4, 0.84)], [hue(0.07, 0.5, 0.46), hue(0.13, 0.34, 0.86)], [hue(0.98, 0.26, 0.4), hue(0.07, 0.3, 0.8)], [hue(0.55, 0.22, 0.46), hue(0.12, 0.2, 0.84)]][Math.floor(d() * 4)]) : o.t === 'haze' ? [hue(0.08 + 0.02 * c, 0.6, 0.42), hue(0.1, 0.6, 0.55)] : [hue(0.09 + 0.07 * c, 0.3 + 0.2 * d(), 0.62), hue(0.12, 0.2, 0.84)];
  const wild = o.t === 'giant' ? 0.5 + 0.7 * d() : 0.25 * d(), many = o.t === 'giant' ? 5 + 6 * d() : 2 + 2 * d(), eyes = o.t === 'giant' || o.t === 'blue' ? Array.from({ length: 1 + Math.floor(5 * d()) }, () => { const z = (d() * 1.3 - 0.65), a = d() * 6.2832, s = Math.sqrt(1 - z * z); return { x: s * Math.cos(a), y: s * Math.sin(a), z, R: 0.03 + 0.15 * d() ** 3, k: d() }; }) : [];
  function bands(x, y, z) {
    let sx = x, sy = y, sz = z, spot = 0, sk = 0; for (const e of eyes) { const dx = x - e.x, dy = y - e.y, dz = (z - e.z) * 1.9, l = Math.hypot(dx, dy, dz) / e.R; if (l < 2.4) { const w = Math.exp(-l * l * 0.9), a = 2.6 * w, cs = Math.cos(a), sn = Math.sin(a), tx = -e.y, ty = e.x, u = (dx * tx + dy * ty) / Math.max(0.2, Math.hypot(tx, ty)); sz += (u * sn * 0.6 - (z - e.z) * (1 - cs)) * w; if (w > spot) { spot = w; sk = e.k; } } }
    const tear = wild * (0.05 * fbm(1, sx, sy, sz * 3.2, 5, 5, 0.6) + 0.02 * N(2, sx, sy, sz * 5, 14)), l = sz + tear, a = 0.5 + 0.5 * N(3, 0, 0, l, many) , b = 0.5 + 0.5 * N(4, 0, 0, l, many * 3.7), f = 0.5 + 0.5 * fbm(5, sx, sy, sz * 6, 7, 4, 0.6);
    let q = mix3(pal[0], pal[1], smooth(0.08, 0.92, 0.58 * a + 0.3 * b + 0.2 * f * (0.4 + wild) - 0.04)); if (spot > 0.3) q = mix3(q, sk < 0.5 ? mix3(pal[1], [0.9, 0.88, 0.84], 0.4) : mix3(pal[0], [0.4, 0.12, 0.05], T < 160 ? 0.5 : 0.1), smooth(0.35, 0.8, spot) * 0.85); return q;
  }
  return { height, tint, cloud, bands, level, high, get bright() { return bright; }, /** how broken the ground is where height() was last asked, 0..1 */ get belt() { return rug; } };
}

/** the pictures of a world, w across and half as high, a row at a time: { rgba, more, mean }. more: the clouds and the sea, or the lie of the ground */
export function* paint(o, w) {
  const F = createFace(o), H = w >> 1, rgba = new Uint8Array(w * H * 4), ground = rocky(o), more = ground ? new Uint8Array(w * H * 4) : null, hs = ground ? new Float32Array(w * H) : null, mean = [0, 0, 0]; let sum = 0;
  const way = (i, j) => { const a = ((i + 0.5) / w - 0.5) * 2 * Math.PI, b = (0.5 - (j + 0.5) / H) * Math.PI, c = Math.cos(b); return [c * Math.cos(a), c * Math.sin(a), Math.sin(b), c]; }, fine = Math.max(5, Math.round(Math.log2(w)) - 2), rays = ground ? new Uint8Array(w * H) : null;
  if (ground) for (let j = 0; j < H; j++) { for (let i = 0; i < w; i++) { const [x, y, z] = way(i, j); hs[j * w + i] = F.height(x, y, z, fine); rays[j * w + i] = 255 * F.bright; } yield 0.62 * (j + 1) / H; }
  const px = Math.PI * o.r * 1000 / H;
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < w; i++) {
      const [x, y, z, c] = way(i, j), k = j * w + i, q = 4 * k; let col;
      if (ground) {
        const h = hs[k], e = (hs[j * w + (i + 1) % w] - hs[j * w + (i + w - 1) % w]) / (2 * px * Math.max(0.03, c)), n = (hs[Math.max(0, j - 1) * w + i] - hs[Math.min(H - 1, j + 1) * w + i]) / (2 * px), slope = Math.min(1, Math.hypot(e, n) * 9);
        col = tinted(F, x, y, z, h, slope, rays[k] / 255);
        if (o.t === 'sea') {                       // a coast through the middle of a dot: part of it is sea
          const g = Math.max(20, Math.abs(hs[j * w + (i + 1) % w] - h), Math.abs(hs[Math.min(H - 1, j + 1) * w + i] - h)), dry = clamp(0.5 + (h - F.level) / g, 0, 1);
          if (dry > 0 && dry < 1) { const s = F.tint(x, y, z, F.level - 1, 0), l = F.tint(x, y, z, F.level + 1, 0); col = [0, 1, 2, 3].map((q) => mix(s[q], l[q], dry)); }
        }
        if (o.t === 'sea') { more[q] = 255 * F.cloud(x, y, z); more[q + 1] = 255 * col[3]; col[3] = 0; } else { const s = 5, l = Math.hypot(e * s, n * s, 1); more[q] = 127.5 - 127.5 * e * s / l; more[q + 1] = 127.5 - 127.5 * n * s / l; } more[q + 3] = 255;
        rgba[q + 3] = 255 * (1 - col[3]);      // what glows, turned round: a picture that has not come yet does not glow
      } else { col = F.bands(x, y, z); rgba[q + 3] = 255; }
      rgba[q] = toByte(col[0]); rgba[q + 1] = toByte(col[1]); rgba[q + 2] = toByte(col[2]); mean[0] += col[0] * c; mean[1] += col[1] * c; mean[2] += col[2] * c; sum += c;
    }
    yield ground ? 0.62 + 0.38 * (j + 1) / H : (j + 1) / H;
  }
  return { rgba, more, w, h: H, mean: mean.map((v) => v / sum) };
}
function tinted(F, x, y, z, h, slope, ray) { const c = F.tint(x, y, z, h, slope); if (ray > 0) for (let k = 0; k < 3; k++) c[k] = mix(c[k], [0.62, 0.6, 0.57][k], ray * 0.55); return c; }
