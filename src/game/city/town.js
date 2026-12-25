// town.js — THE TOWN ROUND THE TEMPLE, AS A LIST: each house's lot, how high it goes, what it is washed with, which way its
// door looks; the storehouses inside the wall; and the trees. Every one of them is made, not known: a town of mud brick lay
// round this temple then, its lanes are under the village of today, and what is here is after the houses dug up elsewhere in
// Egypt (rooms round a yard, two floors or three, a flat roof that is lived on, clay stores for grain). No page, no three:
// the suite walks it, world.js stands it in a body's way, around.js draws it.
import { RIVER, TOWN, SOUTH, LAKE, KHONSU, GIRDLE, SETI, RAMESSES, bend, stand } from './plan.js';

const rnd = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const T = TOWN, out = T.thick + 1.7;                                  // the wall's outer face, its piers with it
// a quarter of the town, cut in two and in two again until what is left is a house's lot; the early cuts are streets, the
// middle ones lanes, and the last often no more than a wall two houses share
function cut(x0, x1, z0, z1, r, list, deep = 0) {
  const w = x1 - x0, d = z1 - z0, most = Math.max(w, d);
  if (most < 13 || (most < 18 && r() < 0.4)) { if (Math.min(w, d) > 4.5) list.push([x0, x1, z0, z1]); return; }
  const at = 0.36 + r() * 0.28, lane = most > 60 ? 4.4 + r() * 2 : most > 30 ? 2.3 + r() * 0.9 : r() < 0.6 ? 0 : 1.5 + r() * 0.6;
  if (w > d * (0.82 + r() * 0.36)) { const m = x0 + w * at; cut(x0, m - lane / 2, z0, z1, r, list, deep + 1); cut(m + lane / 2, x1, z0, z1, r, list, deep + 1); }
  else { const m = z0 + d * at; cut(x0, x1, z0, m - lane / 2, r, list, deep + 1); cut(x0, x1, m + lane / 2, z1, r, list, deep + 1); }
}
// the quarters [a0, a1, c0, c1]: along the bank either side of the landing; north, east and south of the wall. The way south
// to Mut's temple goes on through the last
const S = SOUTH[3], QUARTERS = [[RIVER.shore + 9, T.a0 - out - 5, 17, 300], [RIVER.shore + 9, T.a0 - out - 5, -300, -17], [RIVER.shore + 12, T.a1 + 40, T.c0 - out - 170, T.c0 - out - 5], [T.a1 + out + 5, T.a1 + out + 130, T.c0 - 120, T.c1 + 90], [RIVER.shore + 12, S.a - 9, T.c1 + out + 5, T.c1 + out + 190], [S.a + 9, T.a1 + 30, T.c1 + out + 5, T.c1 + out + 190]];
// how much of it is built up: all, near the temple; less and less toward the fields
const near = (a, c) => { const da = Math.max(0, T.a0 - out - a, a - T.a1 - out) * (a < T.a0 ? 0.15 : 1), dc = Math.max(0, T.c0 - out - c, c - T.c1 - out); return Math.hypot(da, dc) + (a < T.a0 ? Math.max(0, Math.abs(c) - 170) * 0.6 : 0); };

/** Every lot: { a0, a1, c0, c1, tall, kind: 'house' | 'yard', tone: [r, g, b], door: 'wens', near: true by the landing, k: its own number }. */
export const lots = (() => {
  const r = rnd(4021), list = [], all = [];
  for (const q of QUARTERS) cut(...q, r, list);
  list.forEach(([x0, x1, z0, z1], i) => {
    const a = (x0 + x1) / 2, c = (z0 + z1) / 2, far = near(a, c), keep = 1 - Math.max(0, (far - 45) / 115) ** 1.4 - 0.06; if (r() > keep) return;
    const yard = r() < 0.13, f = r(), floors = far > 90 ? (f < 0.8 ? 1 : 2) : f < 0.38 ? 1 : f < 0.84 ? 2 : 3, wash = r(), k = 0.86 + r() * 0.26;
    // most are the brown of the river's mud; one in four has been limewashed, some lately
    const tone = wash < 0.74 ? [0.44 * k, (0.315 + 0.02 * r()) * k, (0.2 + 0.025 * r()) * k] : ((w) => [w, w * 0.9, w * 0.735])((0.60 + 0.2 * r()) * (0.92 + 0.16 * r()));
    all.push({ a0: x0 + 0.05, a1: x1 - 0.05, c0: z0 + 0.05, c1: z1 - 0.05, tall: yard ? 1.9 + r() * 0.7 : 0.7 + floors * 2.95 + r() * 0.7, kind: yard ? 'yard' : 'house', floors, tone, door: 'wens'[Math.floor(r() * 4)], near: a < T.a0 - 3 && Math.abs(c) < 95, k: i });
  });
  return all;
})();
// the temple's storehouses: long rooms side by side, each under a barrel of brick. { a0, a1, c0, c1: one row; n rooms along `by` }
export const stores = [{ a0: -20, a1: 58, c0: -128, c1: -92, n: 13, by: 'a' }, { a0: 82, a1: 178, c0: -132, c1: -96, n: 16, by: 'a' }, { a0: 196, a1: 268, c0: 184, c1: 214, n: 12, by: 'a' }, { a0: 196, a1: 268, c0: 222, c1: 256, n: 12, by: 'a' }];
stand(lots.map((h) => ({ x0: h.a0, x1: h.a1, z0: h.c0, z1: h.c1, y0: 0, y1: h.tall, k: 'house' })));
stand(stores.map((s) => ({ x0: s.a0, x1: s.a1, z0: s.c0, z1: s.c1, y0: 0, y1: 4.6, k: 'store' })));

// gardens: one either side of the way before the great gate, as a tomb across the river shows the place some 350 years earlier
// (Neferhotep's, TT49: the landing, the trees, the vines), and one round the lake. [a0, a1, c0, c1]
export const GARDENS = [[-121, -80, 19, 62], [-121, -80, -62, -19], [LAKE.a0 - 26, LAKE.a1 + 9, LAKE.c1 + 5, LAKE.c1 + 27], [LAKE.a0 - 26, LAKE.a0 - 5, LAKE.c0 - 8, LAKE.c1 + 5], [LAKE.a0 - 26, LAKE.a1 + 9, LAKE.c0 - 23, LAKE.c0 - 5]];
// ---- what grows: date palms and sycamore figs. { a, c, k: how big, yaw, lod: 0 seen from beside it, 1 over a wall or from the air, 2 only ever from a long way }
const built = (a, c, m) => lots.some((h) => a > h.a0 - m && a < h.a1 + m && c > h.c0 - m && c < h.c1 + m) || stores.some((h) => a > h.a0 - m && a < h.a1 + m && c > h.c0 - m && c < h.c1 + m);
const holy = (a, c) => (a > SETI.a0 - 5 && a < SETI.a1 + 5 && c > SETI.c0 - 5 && c < SETI.c1 + 5) || (a > RAMESSES.a0 - 5 && a < RAMESSES.a1 + 5 && c > RAMESSES.c0 - 5 && c < RAMESSES.c1 + 5) || (a > -16 && a < GIRDLE.a1 + 6 && Math.abs(c) < 62) || (a > KHONSU.a0 - 5 && a < KHONSU.a1 + 5 && c > KHONSU.c0 - 5 && c < KHONSU.c1 + 40) || (a > LAKE.a0 - 5 && a < LAKE.a1 + 5 && c > LAKE.c0 - 5 && c < LAKE.c1 + 5) || SOUTH.some((g) => Math.abs(a - g.a) < g.wide / 2 + 4 && Math.abs(c - g.c) < g.thick / 2 + 5) || (Math.abs(a - 102) < 9 && c > 50);
const wall = (a, c) => (Math.abs(a - T.a0 + 3.5) < 8 || Math.abs(a - T.a1 - 3.5) < 8) && c > T.c0 - 12 && c < T.c1 + 12 || (Math.abs(c - T.c0 + 3.5) < 8 || Math.abs(c - T.c1 - 3.5) < 8) && a > T.a0 - 12 && a < T.a1 + 12;
const free = (a, c, m = 1.2) => !built(a, c, m) && !holy(a, c) && !wall(a, c) && !(Math.abs(c) < 15 && a < 0);
export const palms = (() => {
  const r = rnd(23), list = [], one = (a, c, far) => { if (far) a += bend(c); if (far || free(a, c)) list.push({ a, c, k: 0.72 + r() * 0.55, yaw: r() * 6.28, lod: far ? 2 : a < -20 && Math.abs(c) < 130 ? 0 : 1 }); };
  for (const s of [-1, 1]) { for (let a = -118; a < -82; a += 7.1) for (const c of [22, 36, 49.5]) one(a + r() * 1.2, s * (c + r() * 1.2)); for (let c = 20; c < 320; c += 7 + r() * 9) one(RIVER.shore + 3 + r() * 3, s * c); for (let i = 0; i < 13; i++) one(-60 + r() * 40 - (s > 0 ? 52 : 0), s * (48 + r() * 70)); }
  // round the lake, along the storehouses, in the yards of the town
  for (let i = 0; i < 46; i++) { const t = r() * 4, u = r(), g = 7 + r() * 9, L = LAKE; one(...(t < 1 ? [L.a0 + u * (L.a1 - L.a0), L.c0 - g * 0.8] : t < 2 ? [L.a0 + u * (L.a1 - L.a0), L.c1 + g] : t < 3 ? [L.a0 - g, L.c0 + u * (L.c1 - L.c0)] : [L.a1 + g * 0.6, L.c0 + u * (L.c1 - L.c0)])); }
  for (let i = 0; i < 40; i++) one(T.a0 + 12 + r() * (T.a1 - T.a0 - 24), T.c0 + 10 + r() * (T.c1 - T.c0 - 20)); for (const h of lots) if (h.kind === 'yard' && h.k % 3 === 0 && Math.min(h.a1 - h.a0, h.c1 - h.c0) > 6) list.push({ a: h.a0 * 0.62 + h.a1 * 0.38, c: h.c0 * 0.4 + h.c1 * 0.6, k: 0.7 + r() * 0.4, yaw: r() * 6.28, lod: h.near ? 0 : 1 });
  // groves along the dikes, over the river and past the town
  for (let g = 0; g < 26; g++) { const west = g % 2 === 0, a = west ? -690 - r() ** 1.5 * 1500 : T.a1 + 170 + r() * 900, c = (r() - 0.5) * 2600, w = 0.35 + r() * 0.5, n = 5 + Math.floor(r() * 12); for (let i = 0; i < n; i++) { const t = (i - n / 2) * (7 + r() * 5); one(a + t * w + r() * 6, c + t * (1 - w) + r() * 6, true); } }
  for (let i = 0; i < 46; i++) one(-60 + r() * 420, (r() > 0.5 ? 1 : -1) * (520 + r() * 700), true);
  return list;
})();
export const figs = (() => {
  const r = rnd(77), list = [], one = (a, c, far) => { if (far) a += bend(c); if (far || free(a, c, 2.6)) list.push({ a, c, k: 0.75 + r() * 0.6, yaw: r() * 6.28, lod: far ? 2 : 1 }); };
  for (let i = 0; i < 34; i++) one(LAKE.a0 - 24 + r() * 160, r() > 0.5 ? LAKE.c1 + 8 + r() * 16 : LAKE.c0 - 7 - r() * 12); for (let i = 0; i < 44; i++) one(T.a0 + 14 + r() * (T.a1 - T.a0 - 28), T.c0 + 12 + r() * (T.c1 - T.c0 - 24)); for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) one(-104 + r() * 40, s * (70 + r() * 60)); for (let a = -117; a < -82; a += 11.3) for (const c of [28.5, 43, 56]) one(a + r() * 2, s * (c + r() * 2)); }
  for (const h of lots) if (h.kind === 'yard' && h.k % 3 === 1 && Math.min(h.a1 - h.a0, h.c1 - h.c0) > 7.5) list.push({ a: (h.a0 + h.a1) / 2, c: (h.c0 + h.c1) / 2, k: 0.6 + r() * 0.3, yaw: r() * 6.28, lod: 1 });
  for (let i = 0; i < 90; i++) one(i % 2 ? -680 - r() ** 1.4 * 1700 : T.a1 + 150 + r() * 1100, (r() - 0.5) * 2800, true); return list;
})();
