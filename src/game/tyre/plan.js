// plan.js — TYRE IN 974 BC, AS NUMBERS: an island of tall houses off the coast of Lebanon, its two harbours, its wall. Pure: the
// ground's own worker reads it (../earth/cities.mjs), the suite runs it, build.js draws it. TYRE.md says what of it is known.
//
// The frame is the ground's own, moved: x east, y up, z south, in metres, from the island's middle. Nothing here is turned: what
// stands at a slant carries its own `yaw` (a box's own x runs along [cos yaw, -sin yaw], as three turns things about y).
export const TYRE = { id: 'tyre', name: 'Tyre', lat: 33.2705, lon: 35.1955, reach: 2900 };
const PI = Math.PI, D = PI / 180, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrap = (v) => v - 2 * PI * Math.round(v / (2 * PI));
/** a small run of numbers that is always the same */
export const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---- the island's edge: one distance from its middle for every way, so a way out crosses it once. The two harbours are bitten out of it
export const HARBOUR = { north: { at: -60 * D, half: 27 * D, deep: 88, gap: [-64.5 * D, -55.5 * D] }, south: { at: 60 * D, half: 23 * D, deep: 72, gap: [55 * D, 64.5 * D] } };
const HB = Object.values(HARBOUR), whole = (t) => (1 + 0.035 * Math.sin(3 * t + 1) + 0.022 * Math.sin(5 * t + 2.2) + 0.008 * Math.sin(13 * t)) / Math.hypot(Math.cos(t) / 188, Math.sin(t) / 285);
/** how much of a harbour lies that way: 0 none, 1 its quay */
export const bite = (t) => { let k = 0; for (const h of HB) k = Math.max(k, 1 - ss(h.half * 0.72, h.half, Math.abs(wrap(t - h.at)))); return k; };
const depthThere = (t) => { let k = 0; for (const h of HB) k += h.deep * (1 - ss(h.half * 0.72, h.half, Math.abs(wrap(t - h.at)))); return k; };
export const edgeAt = (t) => whole(t) - depthThere(t);
/** the edge as it would be with no harbour: where the moles run */
export const outerAt = (t) => whole(t);
export const at = (t, r) => [Math.cos(t) * r, Math.sin(t) * r];
/** metres in from the edge (less than nought: out in the water) */
export const inland = (x, z) => edgeAt(Math.atan2(z, x)) - Math.hypot(x, z);

// the slips, where ships are drawn up and a swimmer walks out: [way, half its width (m)]
export const SLIPS = [[-74 * D, 7], [72 * D, 6]];
// the scribes' court is cut level into the hill: [its middle, its turn, half its size, its height, how far the cut runs out]
const COURT = { x: 40, z: -78, yaw: -0.05, hx: 13.5, hz: 12.5, y: 4.45, out: 9 };
function cutAt(x, z, h) { const c = Math.cos(COURT.yaw), s = Math.sin(COURT.yaw), dx = x - COURT.x, dz = z - COURT.z, d = Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - COURT.hx), Math.max(0, Math.abs(dx * s + dz * c) - COURT.hz)); return d >= COURT.out ? h : COURT.y + (h - COURT.y) * ss(0, COURT.out, d); }
/** the ground of the island: a low hill, down to the quays */
export function landAt(x, z) {
  const t = Math.atan2(z, x), r = Math.hypot(x, z), d = edgeAt(t) - r, edge = 3.1 - 1.45 * bite(t);
  if (d >= 0) return cutAt(x, z, edge + (8.2 - edge) * ss(4, 150, d));
  for (const [s, w] of SLIPS) if (Math.abs(wrap(t - s)) * r < w && d > -13) return edge + d * 0.27;
  return -5;
}
/** on the island's own ground (or a slip of it) */
export const onLand = (x, z) => landAt(x, z) > -4.9;

// ---- the country round it: no neck of sand joins it to the shore yet (Alexander's causeway made that), so what the survey has there
// today is taken away: open water, the old shore 600 m off, a plain behind it. Past `reach` the survey's own heights go on
export const SHORE = (z) => 800 + 34 * Math.sin(z / 260 + 0.6) + 16 * Math.sin(z / 97);
export function layOver(x, z, h) {
  const far = Math.hypot(x - 300, z) / TYRE.reach; if (far >= 1) return h;
  const s = x - SHORE(z), d = inland(x, z), out = Math.min(-0.5, Math.max(-24, x > 0 ? -7 : -7 + (x + 150) * 0.018)) , near = s > 0 ? 0.25 + Math.min(7.5, s * 0.022) + 0.5 * Math.sin(x / 41) * Math.sin(z / 57) * ss(30, 120, s) : Math.max(out, s * 0.03 - 0.1);
  const y = d > -3 ? -6 : near, k = 1 - ss(0.62, 1, far); return h + (y - h) * k;
}

// ---- what the town is made of. A box: { x, z, yaw, hx, hz, y0, y1 } (its middle, half its size)
export const PLACES = {
  market: { x: 92, z: 8, yaw: 0.06, hx: 27, hz: 33 }, temple: { x: -14, z: -34, yaw: -0.05, hx: 30, hz: 21 }, palace: { x: -58, z: 116, yaw: 0.16, hx: 20, hz: 25 }, purple: { x: -8, z: 236, yaw: 0.05, hx: 34, hz: 21 }, scribes: { x: 40, z: -78, yaw: -0.05, hx: 13, hz: 12 },
};
export const inBoxed = (b, x, z, m = 0) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = x - b.x, dz = z - b.z; return Math.abs(dx * c - dz * s) < b.hx + m && Math.abs(dx * s + dz * c) < b.hz + m; };
export const from = (b, u, v) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw); return [b.x + u * c + v * s, b.z - u * s + v * c]; };
export const into = (b, x, z) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = x - b.x, dz = z - b.z; return [dx * c - dz * s, dx * s + dz * c]; };
// the wide streets: [half its width, its corners]
export const STREETS = [[2.6, [[82, -138], [62, -96], [60, -52], [66, -20], [78, 6]]], [2.6, [[92, 36], [84, 78], [70, 118], [80, 156]]], [2.2, [[66, -8], [14, -4], [-60, 2], [-158, -10]]], [2.1, [[-14, -14], [-20, 40], [-24, 88], [-22, 150], [-10, 214]]], [1.9, [[70, 118], [20, 128], [-24, 140]]], [1.8, [[62, -96], [10, -106], [-52, -120], [-60, -176]]]];
const offLine = (x, z, l) => { let best = Infinity; for (let i = 0; i + 1 < l.length; i++) { const [ax, az] = l[i], [bx, bz] = l[i + 1], dx = bx - ax, dz = bz - az, k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); best = Math.min(best, Math.hypot(x - ax - dx * k, z - az - dz * k)); } return best; };
export const inStreet = (x, z, m = 0) => STREETS.some(([w, l]) => offLine(x, z, l) < w + m);
const QUARTERS = [{ yaw: -0.12, has: (x, z) => x < 6 && z < -2, seed: 11 }, { yaw: 0.17, has: (x, z) => x >= 6 && z < 0, seed: 23 }, { yaw: 0.13, has: (x, z) => x < -20 && z >= -2, seed: 37 }, { yaw: -0.09, has: (x, z) => x >= -20 && z >= 0, seed: 51 }];
const free = (x, z) => { const t = Math.atan2(z, x), d = edgeAt(t) - Math.hypot(x, z); return d > 7.5 + 11 * bite(t) && !inStreet(x, z, 0.25) && !Object.values(PLACES).some((b) => inBoxed(b, x, z, 2.2)); };
export const STOREY = 2.9;
/** the houses, in rows back to back, a lane between one pair of rows and the next: { x, z, yaw, w, d, n: storeys, y: the street's height, i, front: 1 or -1 (which way its door looks), own: 0..1 } */
export const houses = (() => {
  const out = [];
  for (const q of QUARTERS) {
    const R = dice(q.seed), c = Math.cos(q.yaw), s = Math.sin(q.yaw), go = (u, v) => [u * c + v * s, -u * s + v * c];
    for (let row = -18; row <= 18; row++) {
      const v0 = row * 20.2; for (const side of [-1, 1]) { let u = -330 + R() * 9;
        while (u < 330) {
          const w = 6.6 + R() * 4.4, d = 7.4 + R() * 1.1, v = v0 + side * (d / 2 + 0.02), um = u + w / 2, [x, z] = go(um, v), own = R(), tall = R(), gap = R(); u += w + (gap < 0.17 ? 2.7 : 0.03);
          if (!q.has(x, z)) continue; let ok = true; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const [px, pz] = go(um + a * w / 2, v + b * d / 2); if (!free(px, pz) || !q.has(px, pz)) ok = false; } if (!ok) continue;
          // the nearer the middle, the taller: ground was dear on an island
          const deep = clamp(inland(x, z) / 120, 0, 1), n = clamp(Math.round(1.7 + 1.5 * deep + (tall - 0.4) * 2.6), 1, 5); out.push({ x, z, yaw: q.yaw, w, d, n, y: landAt(x, z), i: out.length, front: side, own });
        } }
    }
  }
  return out;
})();
/** the village on the shore across the water, where the fresh water was: Ushu */
export const USHU = { x: 905, z: 190 };
export const village = (() => { const R = dice(7), out = []; for (let i = 0; i < 260 && out.length < 46; i++) { const a = R() * 2 * PI, r = 12 + 118 * Math.sqrt(R()), x = USHU.x + Math.cos(a) * r * 0.62, z = USHU.z + Math.sin(a) * r, w = 6 + R() * 4.5, d = 5.5 + R() * 3; if (x < SHORE(z) + 26 || Math.abs(z - USHU.z - 0.05 * (x - USHU.x)) < 5 || out.some((o) => Math.hypot(o.x - x, o.z - z) < 10.5)) continue; out.push({ x, z, yaw: (R() - 0.5) * 0.7, w, d, n: R() < 0.22 ? 2 : 1, y: layOver(x, z, 0), i: 5000 + out.length, front: R() < 0.5 ? 1 : -1, own: R() }); } return out; })();

/** where no tree nor bush of the country grows: on the island, in the village */
export const inLot = (x, z) => onLand(x, z) || village.some((h) => Math.hypot(x - h.x, z - h.z) < 8);

// ---- the wall, wherever there is no harbour, its towers; and the moles that close the harbours
export const WALL = { thick: 3.2, tall: 8.4, tower: 13 };
const box = (x, z, yaw, hx, hz, y0, y1, of = '') => ({ x, z, yaw, hx, hz, y0, y1, of });
const run = (p, q, hz, y0, y1, of, over = 0) => box((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, -Math.atan2(q[1] - p[1], q[0] - p[0]), Math.hypot(q[0] - p[0], q[1] - p[1]) / 2 + over, hz, y0, y1, of);
export const walls = [], towers = [], moles = [];
{ const n = 128; let since = 9; for (let i = 0; i < n; i++) { const a = -PI + (i / n) * 2 * PI, b = a + 2 * PI / n, m = (a + b) / 2, in2 = WALL.thick / 2 + 0.5; if (bite(m) > 0.02) { since = 9; continue; } const p = at(a, edgeAt(a) - in2), q = at(b, edgeAt(b) - in2); walls.push(run(p, q, WALL.thick / 2, -5, 3 + WALL.tall, 'wall', 0.35)); const last = bite(b + PI / n) > 0.02; if (++since >= 5 || last) { const e = last ? q : p; towers.push(box(e[0], e[1], -m + PI / 2, 3.7, 3.4, -5, 3 + WALL.tower + (last || since > 9 ? 2.5 : 0), 'tower')); since = 0; } } }
for (const h of HB) for (const [a, b] of [[h.at - h.half * 0.93, h.gap[0]], [h.gap[1], h.at + h.half * 0.93]]) { const n = 5; for (let i = 0; i < n; i++) { const p = a + (b - a) * i / n, q = a + (b - a) * (i + 1) / n; moles.push(run(at(p, outerAt(p) - 7), at(q, outerAt(q) - 7), 3.6, -7, 1.75, 'mole', 0.8)); } const e = Math.abs(a - h.at) > Math.abs(b - h.at) ? b : a; const [x, z] = at(e, outerAt(e) - 7); moles.push(box(x, z, -e, 4.4, 4.4, -7, 2.1, 'head')); towers.push(box(x, z, -e, 2.5, 2.5, 2.1, 8.6, 'light')); }

// ---- the great buildings, as boxes; build.js gives them their doors and colours
const part = (b, u, v, hu, hv, y0, y1, of) => { const [x, z] = from(b, u, v); return box(x, z, b.yaw, hu, hv, y0, y1, of); };
const T = PLACES.temple, P = PLACES.palace, S = PLACES.scribes, V = PLACES.purple, M = PLACES.market;
export const levelOf = Object.fromEntries(Object.entries(PLACES).map(([k, b]) => [k, landAt(b.x, b.z)]));
const tl = levelOf.temple + 0.9, pl = levelOf.palace + 0.2, sl = levelOf.scribes + 0.25;
// the temple: a court on a low terrace, open to the east, its house at the west end; two pillars before the door
export const temple = [part(T, 0, 0, 30, 21, 0, tl, 'terrace'), part(T, 31.2, 0, 1.2, 6, 0, tl - 0.45, 'step'), part(T, 32.6, 0, 1.2, 6.6, 0, tl - 0.75, 'step'), part(T, 0, -20.2, 30, 0.8, tl, tl + 4.2, 'court'), part(T, 0, 20.2, 30, 0.8, tl, tl + 4.2, 'court'), part(T, -29.2, 0, 0.8, 19.4, tl, tl + 4.2, 'court'), part(T, 29.2, -13.2, 0.8, 6.2, tl, tl + 4.2, 'court'), part(T, 29.2, 13.2, 0.8, 6.2, tl, tl + 4.2, 'court'),
  part(T, -16, -5.4, 11, 0.9, tl, tl + 10.5, 'house'), part(T, -16, 5.4, 11, 0.9, tl, tl + 10.5, 'house'), part(T, -26.1, 0, 0.9, 4.5, tl, tl + 10.5, 'house'), part(T, -16, 0, 11, 6.3, tl + 10.5, tl + 11.4, 'roof'), part(T, 10, -9, 2.2, 2.2, tl, tl + 1.5, 'altar')];
export const PILLARS = [[1.5, -4.2, 'gold'], [1.5, 4.2, 'green']].map(([u, v, of]) => { const [x, z] = from(T, u, v); return { x, z, y: tl, r: 0.72, h: 9.2, of }; });
export const palace = [part(P, 0, -17, 20, 8, 0, pl + 12.6, 'palace'), part(P, -14, 8, 6, 17, 0, pl + 9.4, 'palace'), part(P, 14, 8, 6, 17, 0, pl + 9.4, 'palace'), part(P, 0, -9.4, 8, 1.4, pl + 4.4, pl + 4.8, 'gallery')];
export const scribes = [part(S, 0, 0, 13, 12, 0, sl, 'terrace'), part(S, 0, -11.4, 13, 0.6, sl, sl + 4.6, 'slab'), part(S, -12.4, 0, 0.6, 10.8, sl, sl + 4.6, 'slab')];
// the purple works, by the rocks at the island's south end, down the wind: vats in rows, frames where the cloth dries, and the heap of shells
export const VATS = []; for (const v of [-9, -4.6, -0.2]) for (let i = 0; i < 9; i++) { const [x, z] = from(V, -26 + i * 4.3, v); VATS.push({ x, z, y: landAt(x, z), r: 1.15 + 0.2 * ((i * 7 + v) % 2 ? 1 : 0), h: 0.95, k: (i * 5 + Math.round(v)) % 4 }); }
export const FRAMES = []; for (let i = 0; i < 6; i++) { const [x, z] = from(V, -24 + i * 7.4, 9.5 + (i % 2) * 3); FRAMES.push({ x, z, yaw: V.yaw + (i % 2 ? 0.12 : -0.08), y: landAt(x, z), k: i }); }
export const HEAP = (() => { const [x, z] = from(V, 24, 4); return { x, z, y: landAt(x, z), r: 8.5, h: 3.6 }; })();
// stalls in the market: { x, z, yaw, k }
export const STALLS = []; for (const v of [-27, -20.5, -13.5, 13.5, 20.5, 27]) for (const u of [-21, -14, -7, 0.5, 7.5, 14, 21]) { if ((Math.abs(u) * 3 + Math.abs(v) * 7 | 0) % 5 === 1) continue; const [x, z] = from(M, u + (v % 5) * 0.3, v); STALLS.push({ x, z, yaw: M.yaw, y: landAt(x, z), k: STALLS.length }); }
const round2 = (o, h) => box(o.x, o.z, 0, o.r * 0.86, o.r * 0.86, o.y - 1, o.y + h, 'round');
export const FIRES = [...[[27.6, -7.4], [27.6, 7.4], [10, -9]].map(([u, v], i) => { const [x, z] = from(T, u, v); return [x, tl + (i < 2 ? 1.5 : 1.75), z, i < 2 ? 0.8 : 1.35]; }), ...moles.filter((m) => m.of === 'head').map((m) => [m.x, 9.5, m.z, 1.5]), ...[[-27, -31], [27, -31], [-27, 31], [27, 31]].map(([u, v]) => { const [x, z] = from(M, u, v); return [x, landAt(x, z) + 1.45, z, 0.8]; }), ...[-79, -46, 48, 71].map((t) => { const [x, z] = at(t * D, edgeAt(t * D) - 5); return [x, landAt(x, z) + 1.45, z, 0.8]; }), (() => { const [x, z] = from(S, 9, -7); return [x, sl + 1.45, z, 0.7]; })(), (() => { const [x, z] = from(P, 0, 12); return [x, landAt(x, z) + 1.45, z, 0.8]; })()];

/** every box in a body's way */
export const solids = [...walls, ...towers, ...moles, ...temple, ...palace, ...scribes,
  ...[...houses, ...village].map((h) => box(h.x, h.z, h.yaw, h.w / 2, h.d / 2, h.y - 3, h.y + h.n * STOREY, 'home')),
  ...PILLARS.map((p) => box(p.x, p.z, T.yaw, p.r * 0.9, p.r * 0.9, p.y, p.y + p.h, 'pillar')), ...VATS.map((v) => round2(v, v.h)), round2({ ...HEAP, r: 5 }, 1.5), ...STALLS.map((s) => box(s.x, s.z, s.yaw, 1.5, 0.55, s.y - 1, s.y + 0.85, 'stall'))];
const CELL = 14, cells = new Map(); { for (const b of solids) { const r = Math.hypot(b.hx, b.hz) + 1.2; for (let i = Math.floor((b.x - r) / CELL); i <= Math.floor((b.x + r) / CELL); i++) for (let j = Math.floor((b.z - r) / CELL); j <= Math.floor((b.z + r) / CELL); j++) { const k = i * 4096 + j; (cells.get(k) || cells.set(k, []).get(k)).push(b); } } }
const NONE = [];
/** where a foot stands there: the ground, or a terrace, step or quay it comes on at height `y` */
export const footAt = (x, z, y = 99) => { let f = landAt(x, z); for (const b of near(x, z)) if (b.y1 > f && b.y1 < Math.max(f, y) + 0.55 && inBoxed(b, x, z)) f = b.y1; return f; };
export const near = (x, z) => cells.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)) || NONE;
export const inRock = (x, y, z, m = 0) => near(x, z).some((b) => y > b.y0 && y < b.y1 + m && inBoxed(b, x, z, m));

// ---- the ways through it, for those who walk there: one-metre squares, and from each spot the steps to it from everywhere
export const GRID = { x0: -210, z0: -300, w: 420, h: 610 };
let open = null;
export function walkable() {
  if (open) return open; const { x0, z0, w, h } = GRID; open = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = x0 + i + 0.5, z = z0 + j + 0.5; if (inland(x, z) < 1.2) continue; const y = landAt(x, z); open[j * w + i] = near(x, z).some((b) => b.y1 > y + 0.4 && b.y0 < y + 1.7 && inBoxed(b, x, z, 0.42)) ? 0 : 1; } return open;
}
const cellOf = (x, z) => { const i = Math.floor(x - GRID.x0), j = Math.floor(z - GRID.z0); return i < 0 || j < 0 || i >= GRID.w || j >= GRID.h ? -1 : j * GRID.w + i; };
/** steps to (x, z) from every square: a Uint16Array, 65535 where there is no way */
export function waysTo(x, z) {
  const O = walkable(), { w } = GRID, F = new Uint16Array(O.length).fill(65535); let s = cellOf(x, z);
  if (s < 0) return F; if (!O[s]) { let best = 1e9; for (let dj = -6; dj <= 6; dj++) for (let di = -6; di <= 6; di++) { const k = s + dj * w + di; if (O[k] && di * di + dj * dj < best) { best = di * di + dj * dj; s = k; } } if (best > 1e8) return F; }
  const q = new Int32Array(O.length); let a = 0, b = 0; q[b++] = s; F[s] = 0; while (a < b) { const k = q[a++], d = F[k] + 1; for (const n of [k - 1, k + 1, k - w, k + w]) if (O[n] && F[n] > d) { F[n] = d; q[b++] = n; } } return F;
}
/** the next step down `F` from (x, z): a point about two metres on, or null when one is there (or shut in) */
export function onward(F, x, z) { const { w, x0, z0 } = GRID; let k = cellOf(x, z); if (k < 0) return null; if (F[k] === 65535) { let b = null; for (let dj = -3; dj <= 3; dj++) for (let di = -3; di <= 3; di++) { const n = k + dj * w + di; if (F[n] < 65535 && (b === null || F[n] < F[b])) b = n; } if (b === null) return null; k = b; } if (F[k] < 2) return null; for (let i = 0; i < 3; i++) { let b = k; for (const n of [k - 1, k + 1, k - w, k + w, k - w - 1, k - w + 1, k + w - 1, k + w + 1]) if (F[n] < F[b] && (Math.abs(n - k) === 1 || Math.abs(n - k) === w || (F[k + ((n - k + w + 1) % w) - 1] < 65535 && F[k + (n - k > 0 ? w : -w)] < 65535))) b = n; if (b === k) break; k = b; } return [x0 + (k % w) + 0.5, z0 + Math.floor(k / w) + 0.5]; }

// ---- ships at their moorings, and the way of the one that lives: { x, z, yaw (the bow's way: [sin, cos]), k }
/** a place off the quay at a way t: `out` metres off its edge, and the yaws straight out from it and along it (north-about) */
export function offQuay(t, out) { const e = 0.004, a = at(t - e, edgeAt(t - e)), b = at(t + e, edgeAt(t + e)), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), n = [dz / l, -dx / l], [x, z] = at(t, edgeAt(t)); return { x: x + n[0] * out, z: z + n[1] * out, off: Math.atan2(n[0], n[1]), along: Math.atan2(-dx, -dz) }; }
export const SHIPS = []; [-70.5, -67.5, -54.5, -51.8, -49, -46.2, -43.4].forEach((t, i) => { const q = offQuay(t * D, 10); SHIPS.push({ x: q.x, z: q.z, yaw: q.off + (i % 3 - 1) * 0.06 + (i % 2 ? PI : 0), k: i }); }); [46, 50.5, 54.5, 58.5, 63].forEach((t, i) => { const q = offQuay(t * D, 10); SHIPS.push({ x: q.x, z: q.z, yaw: q.off + (i % 2 ? 0.05 : -0.07), k: i + 7 }); }); { for (const [t, o, y, k] of [[-57, 120, 1.1, 12], [80, 150, -0.7, 13]]) { const [x, z] = at(t * D, outerAt(t * D) + o); SHIPS.push({ x, z, yaw: y, k }); } }
const q0 = -61 * D;
export const BERTH = (() => { const q = offQuay(q0, 3.3); return { x: q.x, z: q.z, yaw: q.along }; })();          // (her side to the quay)
/** the ways she goes: closed lines of points, from her berth back to it */
export const COURSES = (() => {
  const mouth = -60 * D, B = [BERTH.x, BERTH.z], out = [at(-66 * D, edgeAt(q0) + 22), at(mouth, edgeAt(q0) + 48), at(mouth, outerAt(mouth) - 6), at(mouth, outerAt(mouth) + 42)], back = [at(-52 * D, outerAt(mouth) + 40), at(-58.5 * D, outerAt(mouth) - 6), at(-54 * D, edgeAt(q0) + 40), at(-53 * D, edgeAt(q0) + 16)], ring = [];
  for (let t = -75; t > -405; t -= 15) ring.push(at(t * D, outerAt(t * D) + 58));
  const s = SHORE(150); return { round: [B, ...out, ...ring, ...back], over: [B, ...out, [300, -260], [470, -120], [s - 120, 60], [s - 60, 120], [s - 46, 185], [s - 70, 235], [s - 180, 215], [470, 20], [330, -190], ...back] };
})();
export const ACROSS = 0.47;          // (how far along `over` she lies by the shore)

// ---- who comes, and where they stand: on the north mole, the ships before them and the city behind
export const ARRIVE = (() => { const t = HARBOUR.north.at + HARBOUR.north.half * 0.62, [x, z] = at(t, outerAt(t) - 7); return { x, z, y: 1.75, yaw: Math.atan2(20 - x, -70 - z) }; })();
/** which part of the city a place is in (../../there.mjs TYRE_PARTS; gods.mjs has the same names) */
export function partOf(x, y, z) {
  const d = inland(x, z), t = Math.atan2(z, x); if (d < -420 || Math.hypot(x, z) > 900) return x > SHORE(z) - 60 ? 'shore' : 'sea'; if (y > 26) return 'above';
  for (const [k, b] of Object.entries(PLACES)) if (inBoxed(b, x, z, 2.5)) return k; if (d < 0) return bite(t) > 0.3 && Math.hypot(x, z) < outerAt(t) + 6 ? (z < 0 ? 'north' : 'south') : x > SHORE(z) ? 'shore' : 'sea'; if (bite(t) > 0.4 && d < 24) return z < 0 ? 'north' : 'south'; return d < 9 ? 'wall' : 'lanes';
}
export const PARTS = ['north', 'south', 'market', 'temple', 'palace', 'purple', 'scribes', 'lanes', 'wall', 'sea', 'shore', 'above'];
