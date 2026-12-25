// land.js — THE LAND ROUND THE CITY, IN NUMBERS: the Nile and its two banks, the lake, and the hills of the west. What is
// drawn (around.js) and what a body, a ship or the eye meets (plan.js, world.js) are read off the same tables, so that nobody stands in
// the ground or over it: before, whoever set a ship down on the far bank sank into the fields and swam there. No page, no three.
//
// Known: that the river ran nearer the temple than it does today; the hills' bearing and height, and the peak shaped like a pyramid that the
// kings' valley lies behind (el-Qurn, 6.4 km off at 286 degrees). Likely: the river's way past here, after the one it has now, out of
// the south-west and off to the north-east. The frame is plan.js's: `a` along the temple's axis, inward; `c` across it, to the south.
export const AXIS = (27 * Math.PI) / 180;                                  // south of east
const UA = Math.cos(AXIS), UC = Math.sin(AXIS), S = -186, W = -640, BED = -9;
export const RIVER = { shore: S, far: W, level: -4.2, bed: BED };
export const SLIDE = 75;          // where, along the near bank, Geru comes up out of the river to lie: the reeds are pressed down there
export const LAKE = { a0: 146, a1: 270, c0: 74, c1: 154, level: -1.5, bed: -4.2, steps: 6 };

// ---- the river's bends: how far it has gone over from its line before the temple, at each `c` (none within 900 m of the axis). A table,
// straight from row to row, because that is how the ground is drawn
const swing = (c) => { const s = Math.max(0, Math.abs(c) - 900), k = s / (s + 2500); return c < 0 ? (0.16 * s * s) / (s + 3500) + 250 * Math.sin(s / 1700) * k : -(0.13 * s * s) / (s + 3500) - 210 * Math.sin(s / 2100) * k; };
const OFF = [900, 1100, 1350, 1700, 2100, 2500, 3000, 3500, 4100, 4700, 5400, 6200, 7100, 8000, 9000, 10200, 11500, 13000, 15000, 18000, 22000, 30000];
export const ROWS = [...OFF.map((v) => -v).reverse(), -300, -60, LAKE.c0, LAKE.c1, 300, ...OFF], BENDS = ROWS.map(swing);
export function bend(c) {
  if (c > -900 && c < 900) return 0; const n = ROWS.length; if (c <= ROWS[0]) return BENDS[0]; if (c >= ROWS[n - 1]) return BENDS[n - 1];
  let i = c < 0 ? 0 : n - OFF.length; while (ROWS[i + 1] < c) i++; return BENDS[i] + ((BENDS[i + 1] - BENDS[i]) * (c - ROWS[i])) / (ROWS[i + 1] - ROWS[i]);
}
// the ground across the river's line, from the east: [how far along the axis, how high]
export const STRIPS = [[30000, 0], [6000, 0], [900, 0], [LAKE.a1, 0], [LAKE.a0, 0], [-60, 0], [S, 0], [S - 9, BED], [W + 14, BED], [W, 0.4], [W - 300, 0.6], [-4200, 1], [-30000, 1]];

// ---- the hills: a table of limestone cut into by dry valleys, cliffs over slopes of their own rubble. By bearing and distance
export const hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
export const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
export const ease = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const ridge = (x, y) => { let s = 0, k = 0.5, f = 1, w = 1; for (let o = 0; o < 5; o++) { const v = 1 - Math.abs(2 * n2(x * f + o * 7.3, y * f - o * 3.1) - 1), q = v * v * w; s += q * k; w = Math.min(1, q * 1.6); k *= 0.5; f *= 2.1; } return s; };
const by = (az, m, w) => Math.exp(-(((az - m) / w) ** 2)), QURN = [Math.sin(4.9917) * 6400, -Math.cos(4.9917) * 6400];
const LOW = [[297, 4750, 78, 330], [292, 4900, 95, 260], [285.5, 4820, 88, 240], [280, 5050, 74, 300], [303, 4700, 64, 380], [272, 5350, 90, 420], [311, 4900, 70, 420]].map(([az, R, h, w]) => { const t = (az * Math.PI) / 180; return [Math.sin(t) * R, -Math.cos(t) * R, h, w]; });
function high(az, R) {
  const t = (az * Math.PI) / 180, x = Math.sin(t) * R, z = -Math.cos(t) * R, off = bend(-x * UC + z * UA) - (x * UA + z * UC);
  // `k`: they end toward the north and the south, well short of the river wherever it has got to, and fall away behind
  const k = ease(205, 226, az) * ease(352, 330, az) * ease(1000, 2500, off) * ease(8900, 7500, R), wx = x + 420 * (n2(x / 700, z / 700) - 0.5), wz = z + 420 * (n2(x / 700 + 40, z / 700) - 0.5), g = ridge(wx / 1150, wz / 1150), f = ridge(wx / 300 + 9, wz / 300);
  // the table's edge wanders in and out by the width of a valley; its top is higher in some places than others
  const edge = 5350 - 420 * by(az, 305, 9) + 430 * by(az, 294, 4.5) + 300 * by(az, 264, 12) + 700 * by(az, 236, 14) + 620 * by(az, 338, 14) + 900 * (n2(az * 0.23, 4) - 0.5), d = R - edge + 760 * (g - 0.42) + 120 * (f - 0.4), T = k * (150 + 105 * by(az, 294, 12) + 70 * by(az, 280, 9) - 40 * by(az, 262, 9) + 60 * by(az, 318, 9) + 120 * (n2(wx / 1700, wz / 1700) - 0.5));
  // rubble, a first cliff, a ledge of rubble again, the great cliff, and the table rising on behind it
  const h = T * (0.30 * ease(-620, 60, d) + 0.17 * ease(40, 110, d) + 0.13 * ease(100, 330, d) + 0.40 * ease(310, 420, d)) + k * Math.max(0, d - 420) * 0.03 + k * 30 * (f - 0.42) * ease(-420, 120, d), p = Math.hypot(x - QURN[0], z - QURN[1]), peak = 345 * k - p * (0.40 + 0.16 * f) - 0.00006 * p * p;
  let y = Math.max(h, peak); for (const [lx, lz, lh, lw] of LOW) { const q = Math.hypot(x - lx, z - lz) / lw; if (q < 1.6) y = Math.max(y, lh * (1 - q * q * 0.75) * (0.72 + 0.6 * f)); }
  // (where there is no hill the mesh lies under the river's bed: level with the fields, it hid the river 5 km to the south from whoever flew)
  return [y < 3 ? Math.max(NONE, NONE + ((3 - NONE) * y) / 3) : y, 0.35 * g + 0.65 * f];
}
export const NONE = -16;
const A0 = 205, A1 = 352, N = 520, RS = (() => { const out = []; for (let R = 4250; R < 9400; R *= R < 6700 ? 1.0125 : 1.05) out.push(R); return out; })();
let table = null;
/** The hills as they are drawn: heights `H` and how deep in a gully each part lies `G`, by bearing (n + 1 of them, from A0 to A1 degrees) and by distance (`rows`, m). Reckoned once, when first asked for. */
export function hillTable() {
  if (table) return table; const w = RS.length, H = new Float32Array((N + 1) * w), G = new Float32Array((N + 1) * w);
  for (let i = 0; i <= N; i++) for (let j = 0; j < w; j++) { const [y, g] = high(A0 + ((A1 - A0) * i) / N, RS[j]); H[i * w + j] = y; G[i * w + j] = g; }
  return (table = { A0, A1, n: N, rows: RS, H, G });
}
/** How high the hills are at a place of the world (x east, z south): on the very triangles they are drawn with. NONE where there are none. */
export function hillAt(x, z) {
  const R = Math.hypot(x, z), w = RS.length; if (R <= RS[0] || R >= RS[w - 1]) return NONE; let az = (Math.atan2(x, -z) * 180) / Math.PI; if (az < 0) az += 360; if (az <= A0 || az >= A1) return NONE;
  const { H } = hillTable(), u = ((az - A0) / (A1 - A0)) * N, i = Math.min(N - 1, Math.floor(u)), fu = u - i; let j = 0; while (RS[j + 1] < R) j++; const fv = (R - RS[j]) / (RS[j + 1] - RS[j]), h = (p, q) => H[(i + p) * w + j + q];
  return fu + fv <= 1 ? h(0, 0) + (h(1, 0) - h(0, 0)) * fu + (h(0, 1) - h(0, 0)) * fv : h(1, 1) + (h(0, 1) - h(1, 1)) * (1 - fu) + (h(1, 0) - h(1, 1)) * (1 - fv);
}

// ---- the land itself, and how high the water stands where there is any
export const inLake = (a, c) => a > LAKE.a0 && a < LAKE.a1 && c > LAKE.c0 && c < LAKE.c1;
export const waterAt = (a, c = 0) => (inLake(a, c) ? LAKE.level : RIVER.level);
/** How far west of the river's near shore a place is (m; less than nothing: on the city's own bank). */
export const westOf = (a, c = 0) => S - a + bend(c);
export function landAt(a, c = 0) {
  if (inLake(a, c)) return LAKE.bed; const b = a - bend(c); if (b >= S) return 0;
  if (b > W) return b > S - 9 ? ((S - b) / 9) * BED : b > W + 14 ? BED : BED + ((0.4 - BED) * (W + 14 - b)) / 14;
  return Math.max(b > W - 300 ? 0.4 + (0.2 * (W - b)) / 300 : b > -4200 ? 0.6 + (0.4 * (W - 300 - b)) / (4200 + W - 300) : 1, a > -3000 && c < 4000 && c > -4000 ? NONE : hillAt(a * UA - c * UC, a * UC + c * UA));
}

// ---- the year in the fields: [day of the year, how high the crops stand, how ripe, how much is cut, how much of the flax is in flower]
const YEAR = [[0, 0.40, 0, 0, 0], [31, 0.66, 0, 0, 0.5], [50, 0.86, 0, 0, 1], [70, 1, 0.2, 0, 0.3], [88, 1, 0.95, 0, 0], [100, 1, 1, 0.1, 0], [118, 0.9, 1, 1, 0], [200, 0.5, 1, 1, 0], [290, 0, 0, 1, 0], [312, 0.02, 0, 0.4, 0], [330, 0.16, 0, 0, 0], [366, 0.40, 0, 0, 0]];
export function seasonOf(ms) {
  const d = new Date(ms), day = (Date.UTC(2001, d.getUTCMonth(), d.getUTCDate()) - Date.UTC(2001, 0, 1)) / 86400000; let i = 0; while (YEAR[i + 1][0] <= day) i++;
  const A = YEAR[i], B = YEAR[i + 1], k = (day - A[0]) / (B[0] - A[0]); return A.slice(1).map((v, j) => v + (B[j + 1] - v) * k);
}
