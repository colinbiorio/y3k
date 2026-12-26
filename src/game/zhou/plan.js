// plan.js — THE CITY ON THE PLAIN OF ZHOU IN 974 BC, AS NUMBERS: two walls of rammed earth as they were measured, a moat, the ways, the courts
// and the ground. Pure and light: the ground's own worker reads it (../earth/cities.mjs). What stands on it is town.js's. ZHOU.md says what is known.
//
// Two frames, as at Babylon. The ground's own, moved: x east, z south, metres, from the middle of the smaller city; y 0 is the water in its moat
// (the country is let down to it: `level`). And the city's, as its walls run, eight degrees west of north: u along its east, v its south.
export const TURN = 8 * Math.PI / 180;
export const ZHOU = { id: 'zhou', name: 'Zhouyuan', lat: 34.487, lon: 107.87, reach: 2600, level: 750 };
const C = Math.cos(TURN), S = Math.sin(TURN), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const xz = (u, v) => [u * C + v * S, -u * S + v * C], uv = (x, z) => [x * C - z * S, x * S + z * C];
export const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const H = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** a smooth chance, 0..1 */
export const chance = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), p = H(i, j), q = H(i + 1, j), r = H(i, j + 1), s = H(i + 1, j + 1); return p + (q - p) * a + (r - p) * b + (p - q - r + s) * a * b; };
const off = (u, v, l) => { let b = Infinity; for (let i = 0; i + 1 < l.length; i++) { const [p, q] = l[i], [r, s] = l[i + 1], du = r - p, dv = s - q, k = clamp(((u - p) * du + (v - q) * dv) / (du * du + dv * dv), 0, 1); b = Math.min(b, Math.hypot(u - p - du * k, v - q - dv * k)); } return b; };

// ---- the walls, as measured: 1480 by 1065 metres, and the palace city, 800 by 600, in the middle of its northern half, with the north wall in common.
// (How tall they stood nobody can say: 8 and 6 metres are ours.)
export const WALL = { w: -740, e: 740, n: -532, s: 533, thick: 10, tall: 8 }, PALACE = { w: -400, e: 400, n: -532, s: 68, thick: 6.5, tall: 6.2 };
/** the ways in: `half` as wide as the passage is */
export const GATES = [{ id: 'south', side: 's', at: 0, half: 4.5 }, { id: 'east', side: 'e', at: 160, half: 4 }, { id: 'west', side: 'w', at: 160, half: 4 }].map((g) => ({ ...g, u: g.side === 'e' ? WALL.e : g.side === 'w' ? WALL.w : g.at, v: g.side === 's' ? WALL.s : g.at }));
/** the palace's gate: a passage fifty-five metres deep between two walls, narrow in its waist, as it was dug */
export const DEEP = { u: 0, v0: 13, v1: 68, half: 5, waist: 3.2 };
export const outside = (u, v) => Math.max(WALL.w - u, u - WALL.e, WALL.n - v, v - WALL.s), inPalace = (u, v) => Math.min(u - PALACE.w, PALACE.e - u, v - PALACE.n, PALACE.s - v);

// ---- the water. The moat was measured on the east: fifteen metres out from the wall, twenty-one wide, near four deep. In the west a gully did for it
export const MOAT = { off: 15, wide: 21, deep: 3.75 };
/** metres from the moat's edge (less than nought: in it). There was none on the north, where the ground is higher */
export function offMoat(u, v) {
  if (v < WALL.n - 40) return 99; const d = outside(u, v); if (d < MOAT.off - 30 || d > MOAT.off + MOAT.wide + 90) return 99; const west = WALL.w - u > Math.max(u - WALL.e, v - WALL.s), wob = west ? 9 * (chance(v / 70, 3) - 0.3) : 0;
  let k = Math.abs(d - MOAT.off - MOAT.wide / 2 - wob) - MOAT.wide / 2 - wob * 0.6; for (const g of GATES) if (g.side === 's' ? v > 0 && Math.abs(u) < 600 : (g.side === 'e') === (u > 0) && Math.abs(v) < 500) k = Math.max(k, g.side === 's' ? 9 - Math.abs(u - g.at) : 8 - Math.abs(v - g.at)); return k;
}
export const POOLS = [{ u: 625, v: 445, ru: 62, rv: 44 }, { u: 905, v: 610, ru: 120, rv: 72 }];
export const offPool = (u, v) => Math.min(...POOLS.map((p) => { const a = Math.hypot((u - p.u) / p.ru, (v - p.v) / p.rv) || 1e-6; return (a - 1 - 0.12 * (chance(u / 24, v / 24) - 0.5)) * Math.min(p.ru, p.rv); }));
export const offWater = (u, v) => Math.min(offMoat(u, v), offPool(u, v));

// ---- the ways: [half its width, from, to]. In the palace city they were drilled for, and lay in a rough grid
export const WAYS = [[5.2, [0, 1100], [0, 68]], [6, [-1000, 160], [1000, 160]], [4, [-560, -470], [-560, 500]], [4, [560, -470], [560, 380]], [3.5, [-290, 160], [-290, 500]], [3.5, [290, 160], [290, 500]], [3.5, [-700, 335], [560, 335]], [3.5, [-700, -190], [-440, -190]], [3.5, [440, -190], [700, -190]],
  [5.5, [0, 68], [0, -318]], [4, [-350, -40], [350, -40]], [4, [-350, -280], [350, -280]], [4, [-350, -40], [-350, -280]], [4, [350, -40], [350, -280]], [3, [-230, -280], [-230, -480]], [3, [230, -280], [230, -480]]];
export const offWay = (u, v) => Math.min(...WAYS.map(([w, a, b]) => off(u, v, [a, b]) - w));
// ---- the courts, in the city's frame: { u, v, hu, hv }. `kind`: 'court', the plan dug at Fengchu; 'she', the open one with the standing stone; 'great', ours
export const PLACES = {
  great: { u: 0, v: -402, hu: 62, hv: 76, kind: 'great' }, she: { u: -148, v: -212, hu: 28, hv: 23.5, kind: 'she' }, fengchu: { u: -148, v: -342, hu: 16.25, hv: 21.6, kind: 'court' },
  c2: { u: 148, v: -342, hu: 16.25, hv: 21.6, kind: 'court' }, c3: { u: 148, v: -212, hu: 16.25, hv: 21.6, kind: 'court' }, c4: { u: -290, v: -342, hu: 16.25, hv: 21.6, kind: 'court' }, c5: { u: 290, v: -342, hu: 16.25, hv: 21.6, kind: 'court' }, c6: { u: -268, v: -152, hu: 16.25, hv: 21.6, kind: 'court' }, c7: { u: 268, v: -152, hu: 16.25, hv: 21.6, kind: 'court' }, c8: { u: -148, v: -96, hu: 16.25, hv: 21.6, kind: 'court' }, c9: { u: 148, v: -96, hu: 16.25, hv: 21.6, kind: 'court' },
  chariots: { u: 74, v: 25, hu: 34, hv: 24, kind: 'yard' }, foundry: { u: -425, v: 272, hu: 62, hv: 42, kind: 'foundry' }, bone: { u: 425, v: 262, hu: 44, hv: 30, kind: 'yard' }, millet: { u: -61, v: 658, hu: 46, hv: 40, kind: 'field' },
};
export const inPlace = (u, v, m = 0) => { for (const [k, b] of Object.entries(PLACES)) if (Math.abs(u - b.u) < b.hu + m && Math.abs(v - b.v) < b.hv + m) return k; return null; };
/** how close the houses stand: over a half there are houses. In the southern half and to both sides of the palace; none within it */
export function lived(u, v) {
  if (outside(u, v) > -20 || inPalace(u, v) > -16) return 0; const n = 0.5 * (chance(u / 95 + 7.3, v / 95 + 2.9) - 0.5) + 0.25 * (chance(u / 37, v / 37) - 0.5); return clamp(0.6 + n - 0.35 * ss(200, 480, -v), 0, 1);
}

// ---- the ground: a plain of loess that rises to the north, toward the mountain
const plain = (u, v) => 6.6 - 0.0062 * clamp(v, -1500, 560) + 0.7 * (chance(u / 90, v / 90 + 5) - 0.5) + 0.25 * (chance(u / 21, v / 21) - 0.5);
const levels = new Map(), levelAt = (b) => { if (!levels.has(b)) levels.set(b, 6.6 - 0.0062 * b.v); return levels.get(b); };
export const levelOf = (k) => levelAt(PLACES[k]);
export function groundAt(u, v) {
  let h = plain(u, v), w = offWay(u, v); if (w < 3) h += (6.6 - 0.0062 * clamp(v, -1500, 560) - 0.05 - h) * ss(3, 0, w);
  for (const b of Object.values(PLACES)) { const d = Math.max(Math.abs(u - b.u) - b.hu, Math.abs(v - b.v) - b.hv); if (d < 14) h += (levelAt(b) - h) * ss(14, 1.5, d); }
  const m = offMoat(u, v), p = offPool(u, v); if (m < 3) h = Math.min(h, m < 0 ? h - MOAT.deep * ss(0, -7.6, m) : h); if (p < 26) { const deep = p < 0 ? Math.max(-2.2, p * 0.16) : p * 0.21; h = Math.min(h, deep); } return h;
}
export const landAt = (x, z) => groundAt(...uv(x, z));

// ---- in the country: this ground is drawn by ./build.js within SHEET; round it the country's own is levelled into the same plain, and past `reach`
// the survey's heights go on: the mountain in the north as it is; in the south, where the land falls away to the Wei, no lower than this plain, for
// what lies under the moat's level is under water here
export const SHEET = { u: 1100, n: -880, s: 1000 };
const inSheet = (u, v) => Math.min(SHEET.u - Math.abs(u), v - SHEET.n, SHEET.s - v);
export const onLand = (x, z) => inSheet(...uv(x, z)) > 0;
export function layOver(x, z, h) {
  const [u, v] = uv(x, z), L = ZHOU.level, far = Math.hypot(u, v) / ZHOU.reach, q = inSheet(u, v); if (q > 0) return L + groundAt(u, v) - 0.75 * ss(0, 14, q);
  const own = Math.max(h - L, 2.2 + 1.4 * chance(u / 260, v / 260)); if (far >= 1) return L + own; const y = plain(u, v), k = ss(0.45, 1, far); return L + y + (own - y) * k;
}
/** where nothing of the country's own grows */
export const inLot = (x, z) => x * x + z * z < 1650 * 1650;

// ---- who comes, and where they stand: on the way before the southern gate, the millet at their left hand, and the mountain beyond it all
export const ARRIVE = (() => { const [x, z] = xz(5, 668), [a, b] = xz(0, 0); return { x, z, y: 3.1, yaw: Math.atan2(a - x, b - z) }; })();
export const PARTS = ['zhou way', 'zhou gate', 'zhou moat', 'zhou wall', 'zhou lanes', 'foundry', 'deep gate', 'palace city', 'zhou court', 'standing stone', 'great court', 'millet', 'zhou pool', 'zhou fields', 'zhou over'];
/** which part of the city a place is in (../../there.mjs ZHOU_PARTS; gods.mjs has the same names) */
export function partOf(x, y, z) {
  const [u, v] = uv(x, z), g = groundAt(u, v), k = inPlace(u, v, 3), d = outside(u, v); if (y > g + 26) return 'zhou over'; if (k) { const q = PLACES[k].kind; if (q === 'court') return 'zhou court'; if (q === 'she') return 'standing stone'; if (q === 'great') return 'great court'; if (q === 'foundry') return 'foundry'; if (q === 'field') return 'millet'; }
  if (offPool(u, v) < 4) return 'zhou pool'; if (GATES.some((q) => Math.hypot(u - q.u, v - q.v) < 14)) return 'zhou gate'; if (Math.abs(u) < 9 && v > DEEP.v0 - 2 && v < DEEP.v1 + 4) return 'deep gate'; if (Math.abs(d) < 9) return 'zhou wall'; if (offMoat(u, v) < 0) return 'zhou moat';
  if (inPalace(u, v) > 0) return 'palace city'; if (off(u, v, [[0, 1100], [0, 68]]) < 9 || (d < 0 && Math.abs(v - 160) < 8)) return 'zhou way'; return d > 0 ? 'zhou fields' : 'zhou lanes';
}
