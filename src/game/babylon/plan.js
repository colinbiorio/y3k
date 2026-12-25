// plan.js — BABYLON IN 974 BC, AS NUMBERS: the river through the middle of it, the double wall, the old tower, the ways and the ground.
// Pure and light: the ground's own worker reads it (../earth/cities.mjs). Its houses are town.js's. BABYLON.md says what is known.
//
// Two frames. The ground's own, moved: x east, z south, metres, from the middle of the tower; y 0 is the river's water (the country is
// let down to it: `lift`). And the city's, as its streets run, a sixth of a right angle west of north: u along its east, v its south.
export const TURN = 16 * Math.PI / 180;
export const BABYLON = { id: 'babylon', name: 'Babylon', lat: 32.5363, lon: 44.4211, reach: 3400, level: 25 };
const C = Math.cos(TURN), S = Math.sin(TURN), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const xz = (u, v) => [u * C + v * S, -u * S + v * C], uv = (x, z) => [x * C - z * S, x * S + z * C];
export const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const H = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** a smooth chance, 0..1 */
export const chance = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), p = H(i, j), q = H(i + 1, j), r = H(i, j + 1), s = H(i + 1, j + 1); return p + (q - p) * a + (r - p) * b + (p - q - r + s) * a * b; };

// ---- the water. The Euphrates ran through the middle of the city then; its bed has moved since
export const RIVER = { half: 62, deep: 3.6 };
export const riverAt = (v) => { const a = Math.abs(v), far = ss(900, 2600, a); return -395 + 16 * Math.sin(v / 420) + far * 260 * Math.sin((a - 900) / 1500) * Math.sign(v) + ss(3000, 9000, a) * 1500 * Math.sin(v / 5200); };
/** metres out of the river (less than nought: in it) */
export const offRiver = (u, v) => Math.abs(u - riverAt(v)) - RIVER.half - 26 * ss(1500, 4000, Math.abs(v));
export const CANAL = { half: 5.2, deep: 1.7 };
/** the canals, [u, v] from corner to corner: one leaves the river in the north and goes east through the wall, one goes west */
export const CANALS = [[[-350, -560], [220, -556], [700, -566], [1180, -560], [1800, -566], [2900, -590]], [[-440, 330], [-760, 336], [-1180, 330], [-1900, 336], [-2900, 360]]];
export const WALL = { w: -1180, e: 1180, n: -800, s: 720, thick: 6.5, tall: 11, gap: 7.2, outer: 3.7, low: 7.6, step: 19 };
const off = (u, v, l) => { let b = Infinity; for (let i = 0; i + 1 < l.length; i++) { const [p, q] = l[i], [r, s] = l[i + 1], du = r - p, dv = s - q, k = clamp(((u - p) * du + (v - q) * dv) / (du * du + dv * dv), 0, 1); b = Math.min(b, Math.hypot(u - p - du * k, v - q - dv * k)); } return b; };
export const offCanal = (u, v) => Math.min(...CANALS.map((l) => off(u, v, l))) - CANAL.half;
// the eight gates, by the names the city's own list gives them: which wall, and where along it
export const GATES = [['ishtar', 'n', 230], ['king', 'n', -760], ['marduk', 'e', -250], ['zababa', 'e', 330], ['urash', 's', 230], ['enlil', 's', 760], ['shamash', 's', -760], ['adad', 'w', 145]].map(([id, side, at]) => ({ id, side, at, u: side === 'e' ? WALL.e : side === 'w' ? WALL.w : at, v: side === 'n' ? WALL.n : side === 's' ? WALL.s : at }));
/** metres outside the great wall's line (less than nought: within) */
export const outside = (u, v) => Math.max(WALL.w - u, u - WALL.e, WALL.n - v, v - WALL.s);
const moat = (u, v) => { const d = outside(u, v); if (d < 24 || d > 50) return 99; for (const g of GATES) if (g.side === 'n' || g.side === 's' ? Math.abs(u - g.at) < 9 && (g.side === 'n') === (v < 0) : Math.abs(v - g.at) < 9 && (g.side === 'e') === (u > 0)) return 99; return Math.abs(d - 37) - 9; };
/** metres out of any water */
export const offWater = (u, v) => Math.min(offRiver(u, v), offCanal(u, v), moat(u, v));

// ---- the ways: [half its width, from, to]. None was paved yet
export const WAYS = [[8, [230, -860], [230, 145]], [6, [230, 145], [230, 780]], [7, [230, 145], [-326, 145]], [4.5, [230, 218], [118, 218]], [5, [230, -250], [1240, -250]], [5, [230, 330], [1240, 330]], [4.5, [760, 330], [760, 780]], [6, [-464, 145], [-1240, 145]], [4.5, [-760, 145], [-760, -860]], [4.5, [-760, 145], [-760, 780]]];
export const offWay = (u, v) => Math.min(...WAYS.map(([w, a, b]) => off(u, v, [a, b]) - w));
// ---- the great places, in the city's frame: { u, v, hu, hv } (its middle, half its size)
export const PLACES = {
  ziggurat: { u: -4, v: -28, hu: 186, hv: 153 }, esagil: { u: -20, v: 218, hu: 43, hv: 39 }, court: { u: 74, v: 218, hu: 48, hv: 46 }, ferry: { u: -318, v: 145, hu: 16, hv: 17 }, westferry: { u: -472, v: 145, hu: 16, hv: 17 }, brickyard: { u: 330, v: -505, hu: 78, hv: 30 },
  t1: { u: 452, v: -168, hu: 19, hv: 16, temple: true }, t2: { u: 268, v: -330, hu: 21, hv: 17, temple: true }, t3: { u: 330, v: 430, hu: 26, hv: 20, temple: true }, t4: { u: 640, v: 160, hu: 18, hv: 16, temple: true }, t5: { u: -640, v: 80, hu: 20, hv: 17, temple: true },
};
export const inPlace = (u, v, m = 0) => { for (const [k, b] of Object.entries(PLACES)) if (Math.abs(u - b.u) < b.hu + m && Math.abs(v - b.v) < b.hv + m) return k; return null; };
/** how close the houses stand: over a half there are houses. Round the temples and along the ways, and the rest of the ground within the walls in gardens, groves and old heaps: these were lean years */
export function lived(u, v) {
  if (outside(u, v) > -16 || offRiver(u, v) < 15) return 0; const n = 0.34 * (chance(u / 130 + 7.3, v / 130 + 2.9) - 0.5) + 0.2 * (chance(u / 47, v / 47) - 0.5);
  const e = Math.max(1 - Math.hypot((u - 430) / 470, (v + 40) / 420), 1 - Math.hypot((u - 380) / 420, (v - 430) / 280), 1 - Math.hypot((u - 40) / 360, (v + 330) / 190)), w = 1 - Math.hypot((u + 730) / 330, (v - 110) / 330); return clamp(0.42 + 1.1 * Math.max(u > -330 ? e : -1, u < -450 ? w : -1) + n, 0, 1);
}

// ---- the ground: a plain a little over the water, and under the city what a thousand years of mud brick leave: a mound
/** the heaps old walls have become: [u, v, how wide, how tall] */
export const HEAPS = (() => { const R = dice(41), l = []; for (let i = 0; i < 400 && l.length < 26; i++) { const u = -1120 + R() * 2240, v = -740 + R() * 1400; if (lived(u, v) > 0.34 || offWater(u, v) < 45 || offWay(u, v) < 30 || inPlace(u, v, 40)) continue; l.push([u, v, 18 + R() * 26, 1.6 + R() * 3.4]); } return l; })();
const mound = (u, v) => 3.6 * ss(1, 0, Math.hypot((u - 330) / 640, (v - 40) / 640)) + 2.2 * ss(1, 0, Math.hypot((u + 730) / 360, (v - 110) / 360));
export function groundAt(u, v) {
  const r = offRiver(u, v), k = Math.min(offCanal(u, v), moat(u, v));
  let h = 2.5 + mound(u, v) * ss(6, 90, r) + 0.5 * (chance(u / 70, v / 70 + 5) - 0.5);
  if (outside(u, v) < 0) for (const [a, b, q, t] of HEAPS) { const d = Math.hypot(u - a, v - b) / q; if (d < 1) h += t * ss(1, 0.1, d) * (0.8 + 0.4 * chance(u / 6, v / 6)); }
  // level where something great stands on it
  for (const b of Object.values(PLACES)) { const d = Math.max(Math.abs(u - b.u) - b.hu, Math.abs(v - b.v) - b.hv); if (d < 22) h += (levelAt(b) - h) * ss(22, 2, d); }
  h = r < 9 ? Math.min(h, r < 0 ? Math.max(-RIVER.deep, r * 0.24) : r * 0.29) : h; if (r >= 9 && r < 20) h = 2.61 + (h - 2.61) * ss(9, 20, r);
  if (k < 5) h = Math.min(h, k < 0 ? Math.max(-CANAL.deep, k * 0.62) : Math.min(h, k * 0.72)); return h;
}
const levels = new Map(), levelAt = (b) => { if (!levels.has(b)) levels.set(b, b.hu === 16 ? 2.6 : b === PLACES.brickyard ? 3.4 : 2.5 + mound(b.u, b.v)); return levels.get(b); };
export const levelOf = (k) => levelAt(PLACES[k]);
export const landAt = (x, z) => groundAt(...uv(x, z));

// ---- in the country: this ground is drawn by ./build.js within SHEET; round it the country's own is levelled into the same plain,
// the river goes on through it both ways, and past `reach` the survey's heights go on, but nowhere under the water
export const SHEET = { u: 1700, n: -1300, s: 1220 };
const inSheet = (u, v) => Math.min(SHEET.u - Math.abs(u), v - SHEET.n, SHEET.s - v);
export const onLand = (x, z) => inSheet(...uv(x, z)) > 0;
export function layOver(x, z, h) {
  const [u, v] = uv(x, z), L = BABYLON.level, far = Math.hypot(u, v) / BABYLON.reach, q = inSheet(u, v); if (q > 0) return L + groundAt(u, v) - 0.75 * ss(0, 14, q);
  let y = far < 1 ? groundAt(u, v) : 0; if (far > 0.6) { const own = Math.max(h - L, 1.9 + 0.8 * chance(u / 240, v / 240)), k = ss(0.6, 1, far), r = offRiver(u, v); y += (own - y) * k; if (r < 40) y = r < 0 ? Math.max(-RIVER.deep, r * 0.24) : Math.min(y, 0.29 * r); } return L + y;
}
/** where nothing of the country's own grows */
export const inLot = (x, z) => x * x + z * z < 6500 * 6500;

// ---- who comes, and where they stand: on the west bank, the water before them, and over it the tower
export const ARRIVE = (() => { const [x, z] = xz(-474, 141), [a, b] = xz(-120, 60); return { x, z, y: 2.6, yaw: Math.atan2(a - x, b - z) }; })();
export const PARTS = ['ferry', 'euphrates', 'ziggurat', 'esagil', 'festival', 'gates', 'merkes', 'brickyard', 'groves', 'ramparts', 'canal', 'plain', 'over'];
/** which part of the city a place is in (../../there.mjs BABYLON_PARTS; gods.mjs has the same names) */
export function partOf(x, y, z) {
  const [u, v] = uv(x, z), g = groundAt(u, v), d = outside(u, v), k = inPlace(u, v, 3); if (k === 'ziggurat') return y > g + 75 ? 'over' : 'ziggurat'; if (y > g + 30) return 'over'; if (k === 'ferry' || k === 'westferry') return 'ferry'; if (offRiver(u, v) < 0) return 'euphrates';
  if (k === 'court' || k === 'esagil') return 'esagil'; if (k === 'brickyard') return k; if (GATES.some((q) => Math.hypot(u - q.u, v - q.v) < 26)) return 'gates'; if (Math.abs(d) < 22) return 'ramparts'; if (d > 0) return 'plain'; if (off(u, v, [[230, -800], [230, 145], [-326, 145]]) < 10) return 'festival';
  return offCanal(u, v) < 6 ? 'canal' : lived(u, v) > 0.5 ? 'merkes' : 'groves';
}
