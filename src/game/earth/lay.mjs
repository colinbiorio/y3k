// lay.mjs: HOW THE EARTH IS LAID OUT FOR WALKING, as numbers. Pure: the server, the page and the suite read it.
//
// The Earth is cut into anchors, half a degree apart. A place on it is laid flat about its anchor (x east, z south, metres:
// distances and ways from the anchor are the sphere's own), so two people who come to the same country stand in the same numbers
// and what one builds is where the other finds it. The heights come in squares of the web map (z/x/y, 256 to a side).
export const RE = 6371008.8, SIDE = 256, CELL = 0.5, DEEPEST = 14;
const D = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const round = (v) => Math.round(v * 1000) / 1000 + 0;

/** the anchor of a point: { lat, lon, site } */
export function anchorOf(lat, lon, body = 'earth', cell = CELL) {
  const la = clamp(Math.round(lat / cell) * cell, cell - 90, 90 - cell), n = Math.max(6, Math.round(360 / cell * Math.cos(la * D))), step = 360 / n;
  let lo = Math.round((((lon + 540) % 360) - 180) / step) * step; if (lo >= 180 - 1e-9) lo -= 360;
  return { lat: round(la), lon: round(lo), site: `${body.includes('/') ? '' : 'sol/'}${body}/${round(la)},${round(lo)}` };
}
/** a frame about (lat0, lon0): to(lat, lon) -> [x, z]; from(x, z) -> [lat, lon] */
export function frameOf(lat0, lon0, R = RE) {
  const s0 = Math.sin(lat0 * D), c0 = Math.cos(lat0 * D);
  return {
    lat: lat0, lon: lon0,
    to(lat, lon) {
      const s = Math.sin(lat * D), c = Math.cos(lat * D), dl = (lon - lon0) * D, cd = Math.cos(dl), e = c * Math.sin(dl), n = c0 * s - s0 * c * cd, m = Math.hypot(e, n), a = Math.atan2(m, s0 * s + c0 * c * cd), k = m < 1e-12 ? R : R * a / m;
      return [e * k, -n * k];
    },
    from(x, z, out = [0, 0]) {
      const d = Math.sqrt(x * x + z * z); if (d < 1e-6) { out[0] = lat0; out[1] = lon0; return out; }
      const a = d / R, sa = Math.sin(a), ca = Math.cos(a), e = x / d, n = -z / d, s = clamp(ca * s0 + sa * c0 * n, -1, 1);
      out[0] = Math.asin(s) / D; const l = lon0 + Math.atan2(e * sa, c0 * ca - s0 * sa * n) / D; out[1] = l > 180 ? l - 360 : l < -180 ? l + 360 : l; return out;
    },
  };
}
/** where a point is on the web map at a depth, in its pixels */
export const pxOf = (z, lon) => (lon + 180) / 360 * SIDE * 2 ** z;
export const pyOf = (z, lat) => { const s = Math.sin(clamp(lat, -85.05, 85.05) * D); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * SIDE * 2 ** z; };
/** a square's name, if it is one */
export function cleanSquare(z, x, y) { const ok = (v, m) => Number.isInteger(v) && v >= 0 && v < m; return ok(z, DEEPEST + 1) && ok(x, 2 ** z) && ok(y, 2 ** z) ? `${z}/${x}/${y}` : null; }

// ---- a square as it is sent and kept: 'Y3E1', the step its heights are rounded to (m, float32), a spare word; then, deflated, 256 x 256
// int16 (each what it is less what its neighbours foretell), and one bit a height: is it still water, a lake or a wide river
export const HEAD = 12;
export const stepAt = (z) => (z >= 13 ? 0.25 : z >= 11 ? 0.5 : z >= 9 ? 1 : 4);
export function packRaw(h, lake, step) {
  const n = SIDE * SIDE, d = new Int16Array(n), q = new Int16Array(n), out = new Uint8Array(n * 2 + n / 8);
  for (let k = 0; k < n; k++) q[k] = clamp(Math.round(h[k] / step), -32768, 32767);
  for (let j = 0, k = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++, k++) d[k] = q[k] - (i && j ? q[k - 1] + q[k - SIDE] - q[k - SIDE - 1] : i ? q[k - 1] : j ? q[k - SIDE] : 0);
  // (low bytes, then high: they press smaller apart)
  for (let k = 0; k < n; k++) { out[k] = d[k] & 255; out[n + k] = (d[k] >> 8) & 255; if (lake[k]) out[2 * n + (k >> 3)] |= 1 << (k & 7); }
  return out;
}
export function unpackRaw(u, step) {
  const n = SIDE * SIDE; if (u.length < n * 2 + n / 8) throw new Error('a square of the Earth is cut short');
  const q = new Int16Array(n), h = new Float32Array(n), lake = new Uint8Array(n);
  for (let j = 0, k = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++, k++) { q[k] = (u[k] | u[n + k] << 8) + (i && j ? q[k - 1] + q[k - SIDE] - q[k - SIDE - 1] : i ? q[k - 1] : j ? q[k - SIDE] : 0); h[k] = q[k] * step; lake[k] = u[2 * n + (k >> 3)] >> (k & 7) & 1; }
  return { h, lake };
}

// ---- lands under the sea's level with no sea in them: [south, north, west, east]
export const DRY = [[29.5, 33.5, 35.2, 35.8], [36, 48, 46.2, 56], [40, 45, 57, 61.5], [42, 43.4, 88, 90.5], [35.6, 37, -117.3, -116.4], [32.4, 34, -116.5, -115], [12.8, 15, 39.8, 41.2], [28.4, 30.6, 26, 29.5], [51.4, 53.4, 4.2, 6.2], [-30, -27, 136, 138.6], [33.6, 35, 6.5, 9], [42.9, 43.9, 50.5, 52.5]];
// (asked of an anchor, whose country reaches a little past it)
export const dryAt = (lat, lon) => DRY.some(([s, n, w, e]) => lat > s - 0.05 && lat < n + 0.05 && lon > w - 0.05 && lon < e + 0.05);
/** the ground of a dry basin is raised in its numbers, so that the sea, at nought, lies under all of it */
export const LIFT = 600;

// ---- how warm a place is over the year (C), and what of the map's own colour says it is green, bare or white
export const warmth = (lat, high) => 27.5 - 0.0078 * lat * lat - 0.0062 * Math.max(0, high);
/** rgb 0..1 (linear) of the picture of the Earth -> { green, bare } 0..1 */
export function coverOf(r, g, b) {
  const sum = r + g + b + 1e-4, bright = sum / 3, green = clamp((g * 2 - r - b) / sum * 5.5 + 0.12, 0, 1) * clamp(1.5 - bright * 5, 0, 1), dark = clamp(1 - bright / 0.09, 0, 1);
  const bare = clamp((r - g) / sum * 7 + bright * 2.2 - 0.15, 0, 1) * (b < r ? 1 : 0.3);
  return { green: clamp(Math.max(green * 1.3, dark * 0.95), 0, 1) * (1 - 0.85 * ss(0.42, 0.85, bare)), bare };
}

// ---- the grain of the ground finer than the heights are known: the same for everyone, by its place in the anchor's numbers
export function hash(i, j) { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
export const clamp01 = (v) => Math.max(0, Math.min(1, v));

// ---- the picture of the Earth round an anchor (../space/maps/earth.jpg, cut by land.js), as numbers: { data (rgba 0..255), w, h, west, north, perLon, perLat }
const lin = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
/** its colour (linear) at a place, smoothly, into `out` */
export function tintAt(T, lat, lon, out) {
  let dl = lon - T.west; if (dl < 0) dl += 360; const u = clamp(dl * T.perLon - 0.5, 0, T.w - 1.001), v = clamp((T.north - lat) * T.perLat - 0.5, 0, T.h - 1.001), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = (j * T.w + i) * 4, m = k + T.w * 4, d = T.data;
  for (let c = 0; c < 3; c++) out[c] = (lin[d[k + c]] * (1 - f) + lin[d[k + 4 + c]] * f) * (1 - g) + (lin[d[m + c]] * (1 - f) + lin[d[m + 4 + c]] * f) * g;
  return out;
}
/** the wide grasslands, where trees keep to a few: [south, north, west, east] */
const GRASS = [[30, 52, -105, -93], [-39.5, -30, -66, -57], [46.5, 52.5, 28, 88], [43, 50, 105, 122], [-4, 1.5, 34, 37.5], [-30, -25.5, 25, 29.5]];
export const grassAt = (lat, lon) => GRASS.some(([s, n, w, e]) => lat > s && lat < n && lon > w && lon < e);
/** what the country is at a point, `high` m over the sea there: its colour into `col`, and { green, bare, wood }. The picture's own
 *  squares are ten km wide: a mountain's snow in one is taken off the valleys under it, which are too warm for it */
export function countryAt(T, lat, lon, high, col) {
  tintAt(T, lat, lon, col); const warm = warmth(lat, high), white = ss(0.1, 0.3, Math.min(col[0], col[2])) * (1 - ss(0.25, 0.6, (col[0] - col[2]) / (col[0] + col[2] + 1e-3))) * ss(-2.8, 0, warm) * (1 - ss(13, 17, warm)), low = [0.052, 0.066, 0.026];
  if (white > 0) for (let k = 0; k < 3; k++) col[k] += (low[k] - col[k]) * white;
  const c = coverOf(...col); c.wood = c.green * (1 - 0.5 * ss(0.032, 0.085, col[1])) * (1 - 0.7 * ss(0.2, 0.7, c.bare)) * (grassAt(lat, lon) ? 0.42 : 1); return c;
}
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** how much of a forest stands at a point: 0 none .. 1 close. `green` coverOf's; high: m over the sea; steep: rise over run */
export function forestAt(x, z, green, warm, high, steep) {
  if (high < 1.6) return 0;
  return ss(0.36, 0.78, green + (noise(x / 430 + 5.1, z / 430 + 9.7) - 0.5) * 0.62 + (noise(x / 96, z / 96 + 3.3) - 0.5) * 0.34) * ss(-7, -2.5, warm) * (1 - ss(0.62, 0.95, steep)) * ss(1.6, 4, high);
}

// ---- the rings of ground round the eye: ring k is N cells across, each 4 x 2^k m; a ring's middle is cut out for the one inside it
export const RINGS = { n: 192, lite: 112, count: 10, first: 4, move: 8, blend: 14 };
/** the web map swells toward the poles: a square there is of less ground, and as much is known from a shallower one */
export const swell = (lat) => Math.max(0, Math.floor(Math.log2(1 / Math.max(0.02, Math.cos(lat * D))) + 0.35));
export const depthOf = (k, lat = 0) => Math.max(2, (k < 3 ? DEEPEST : 16 - k) - swell(lat));
