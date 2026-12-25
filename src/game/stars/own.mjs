// own.mjs: WHAT A WORLD HAS OF ITS OWN: one thing that is there and on few others, so that coming down on it is a discovery. Pure: the
// server chooses it when the system forms (settle.mjs keeps the one word on the world's page), the page and its worker find each piece
// of it from where it is on the globe. ../worlds/ground.js lets a body walk among them, own-art.js draws them.
//
// Four are alive. That is made up, and said so: nobody knows of life round any star. So a world that astronomers have measured never
// has any here. What they are like follows from the place: the lower the pull the taller; round a cool red star the leaves are nearly
// black, to take in what little light there is, and round a hot one pale, to turn some away; a crown faces its star, so on a world that
// never turns, a whole country leans one way; and only an air as heavy as the Earth's or heavier carries what drifts.
import { hash3, noise3 } from '../worlds/recipe.mjs';
import { dice } from './making.mjs';

const D = Math.PI / 180, TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** alive; what one stands among; what is to be seen of it from the ship */
export const OWN = {
  leaves: { alive: 1, words: 'a forest whose crowns turn to face its star', far: 'a colour on the land that no rock has' },
  lamps: { alive: 1, words: 'a meadow of living lamps, that brighten when somebody comes near', far: 'faint lights on its night side' },
  drift: { alive: 1, words: 'living bells that drift in the heavy air', far: 'something moves in its air' },
  under: { alive: 1, words: 'living light under the ice, that runs along its cracks', far: 'a glow in its ice' },
  crystal: { words: 'crystals taller than a person', far: 'a glitter on its ground' },
  arch: { words: 'arches and pillars of stone, worn by the wind', far: 'long thin shadows on its ground' },
  columns: { words: 'six-sided columns of stone, as lava leaves them when it cools slowly', far: 'cliffs with an edge like a comb' },
  blades: { words: 'blades of ice, cut by its star\'s light, all leaning to where it stands highest', far: 'ice that is bright from one side only' },
  plume: { words: 'plumes of vapour and ice, thrown far up out of cracks', far: 'thin bright threads standing off its edge' },
};
export const isOwn = (k) => typeof k === 'string' && Object.hasOwn(OWN, k);
// what may be where, and how often beside the others: [kind, share]
const MAY = {
  sea: [['leaves', 5], ['lamps', 3], ['arch', 1], ['columns', 1.4]], cloud: [['drift', 5], ['crystal', 3], ['columns', 2]], haze: [['drift', 4], ['lamps', 4], ['crystal', 2]],
  dust: [['arch', 5], ['crystal', 2.5], ['columns', 2.5]], bare: [['crystal', 5], ['columns', 4]], ember: [['columns', 5], ['crystal', 3]], ice: [['blades', 3], ['plume', 3], ['under', 3], ['crystal', 1]],
};
/** what each world of a system has of its own: the word is put on its page. Nearly all with seas have something, of the rest two in three, and one at least in a system with ground */
export function giveOwn(list) {
  const pick = (o) => { const d = dice((o.s ^ 0x6a09e667) >>> 0), all = MAY[o.t]?.filter(([k]) => !(o.real && OWN[k].alive) && !(k === 'drift' && !(o.p >= 1))).map(([k, n]) => [k, k === 'plume' && o.parent !== 'sun' ? n * 2.5 : n]); if (!all?.length) return null; const has = d() < (o.t === 'sea' ? 0.92 : 0.66); let v = d() * all.reduce((a, x) => a + x[1], 0); return { k: (all.find((x) => (v -= x[1]) < 0) || all[0])[0], has }; };
  const got = list.map(pick); if (got.some(Boolean) && !got.some((g) => g?.has)) { let best = -1; list.forEach((o, i) => { if (got[i] && (best < 0 || o.r > list[best].r)) best = i; }); got[best].has = true; }
  list.forEach((o, i) => { if (got[i]?.has) o.own = got[i].k; }); return list;
}

/** what it is like on one world: { k, hue... } from its numbers. T: its star's warmth; g: its pull */
export function likeOf(o, T, g) {
  const d = dice((o.s ^ 0x3c6ef372) >>> 0), light = clamp((9.8 / Math.max(0.05, g)) ** 0.6, 0.62, 4), pick = (l) => l[Math.floor(d() * l.length)];
  const leaf = T < 4300 ? pick([[0.045, 0.012, 0.03], [0.03, 0.02, 0.05], [0.07, 0.014, 0.012]]) : T > 7600 ? pick([[0.42, 0.55, 0.6], [0.6, 0.55, 0.42], [0.5, 0.44, 0.6]]) : pick([[0.03, 0.22, 0.19], [0.34, 0.16, 0.02], [0.17, 0.045, 0.22], [0.09, 0.2, 0.03], [0.3, 0.045, 0.06]]);
  return { k: o.own, light, leaf, stem: pick([[0.16, 0.11, 0.08], [0.3, 0.27, 0.23], [0.09, 0.08, 0.1]]), glow: pick([[0.1, 0.9, 0.75], [0.25, 0.5, 1], [0.95, 0.55, 0.12], [0.75, 0.25, 0.95], [0.45, 1, 0.3]]), stone: pick([[0.75, 0.85, 0.95], [0.62, 0.35, 0.85], [0.95, 0.62, 0.25], [0.25, 0.75, 0.6], [0.95, 0.5, 0.55]]),
    blades: 3 + Math.floor(d() * 8), broad: 0.12 + 0.5 * d(), cup: -0.25 + 1.0 * d(), tiers: 1 + Math.floor(d() * 4), bend: 0.05 + 0.25 * d(), seed: (o.s ^ 0x1f83d9ab) >>> 0, held: !o.d };
}
// the sizes a thing comes in, from the many small to the few great: L the cell (m, one at most in each), reach (m) how far off it is drawn,
// size (m, least and most, before the pull), share: how many of the cells are full where it is thick; wide: how far its foot reaches, by its height
const SIZES = {
  leaves: [{ L: 5, reach: 60, size: [0.5, 1.8], share: 0.5, wide: 0 }, { L: 15, reach: 280, size: [5, 13], share: 0.8, wide: 0.05 }, { L: 95, reach: 1300, size: [16, 30], share: 0.8, wide: 0.05 }],
  lamps: [{ L: 3.2, reach: 55, size: [0.4, 1.5], share: 0.62, wide: 0 }, { L: 15, reach: 260, size: [2.4, 6], share: 0.6, wide: 0 }, { L: 80, reach: 1000, size: [9, 17], share: 0.7, wide: 0.05 }],
  drift: [{ L: 17, reach: 210, size: [0.7, 3], share: 0.6, wide: 0 }, { L: 85, reach: 950, size: [6, 20], share: 0.65, wide: 0 }],
  crystal: [{ L: 6, reach: 80, size: [0.3, 1.5], share: 0.45, wide: 0.45 }, { L: 28, reach: 420, size: [2.2, 7], share: 0.6, wide: 0.45 }, { L: 150, reach: 1900, size: [10, 24], share: 0.7, wide: 0.45 }],
  arch: [{ L: 120, reach: 1500, size: [9, 24], share: 0.5, wide: 1 }, { L: 460, reach: 5200, size: [38, 95], share: 0.7, wide: 1 }],
  columns: [{ L: 13, reach: 300, size: [1.2, 4], share: 0.85, wide: 1.6 }, { L: 120, reach: 1300, size: [9, 24], share: 0.75, wide: 1.2 }],
  blades: [{ L: 2.6, reach: 48, size: [0.5, 1.6], share: 0.85, wide: 0.3 }, { L: 9, reach: 200, size: [1.8, 4.2], share: 0.8, wide: 0.3 }, { L: 55, reach: 800, size: [5, 10], share: 0.7, wide: 0.3 }],
  plume: [{ L: 2600, reach: 14000, size: [500, 2600], share: 0.8, wide: 0 }],
  under: [],
};
export const sizesOf = (k) => SIZES[k] || [];
/** three shapes of each, as what of them is solid: discs [x, z, r, how high], by the thing's own height. -1: a trunk, only to walk round */
export const SHAPES = 3;
const solids = {
  leaves: () => [[0, 0, 0.034, -1]], lamps: () => [[0, 0, 0.02, -1]],
  crystal: (d, c, k) => { const l = [[0, 0, 0.10 + 0.05 * d(), 1, 0.3 * (d() - 0.5) * k, 0.3 * (d() - 0.5) * k]], n = [7, 4, 9][k]; for (let i = 0; i < n; i++) { const a = (i + 0.7 * d()) / n * TAU, r = 0.13 + 0.1 * d(), h = 0.3 + 0.5 * d(); l.push([Math.cos(a) * r, Math.sin(a) * r, 0.05 + 0.055 * d(), h, Math.cos(a) * (0.25 + 0.4 * d()), Math.sin(a) * (0.25 + 0.4 * d())]); } return l; },
  arch: (d, c, i) => (i === 2 ? [[0, 0, 0.17, 0.8]] : [[-0.66, 0, 0.2, 0.3], [0.66, 0, 0.17, 0.3]]),
  columns: (d, c) => { const l = [], r = c ? 0.09 : 0.16, m = c ? 8 : 4, off = d() * 9; for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) { const x = (i + (j & 1) / 2) * r * 1.732, z = j * r * 1.5, q = Math.hypot(x, z); if (q > 1.02) continue; const h = clamp(1.12 - q * (0.8 + 0.25 * noise3(x * 2 + off, z * 2, 3)) + 0.55 * (noise3(x * 9 + off, 7, z * 9) - 0.5), 0.05, 1); l.push([x, z, r, Math.round(h * 14) / 14]); } return l; },
  blades: (d) => [-0.16, 0.02, 0.2].map((z, i) => [0.12 * (d() - 0.5), z, 0.07, 0.55 + 0.2 * i % 0.4]), drift: () => [], plume: () => [], under: () => [],
};
export function shapesOf(k, seed, c = 0) { return Array.from({ length: SHAPES }, (_, i) => solids[k](dice((seed + i * 7717) >>> 0), c, i)); }

/** where they are: near(c, lat, lon, reach) gives those of one size: { lat, lon, s (m high), v (which shape), a (its turn), q (its own number) }.
 *  fit(lat, lon): may one stand there. The same for everyone, and nothing of it is kept */
export function createOwn(key, R, like, fit = () => true) {
  const sizes = sizesOf(like.k), seed = [...key].reduce((a, c) => a * 33 + c.charCodeAt(0) | 0, 11), kept = sizes.map(() => new Map()), cell = (o, j, i, k) => hash3(seed + o * 197 + k * 6151, j, i);
  // they stand in countries of some kilometres, thick and thin by a few hundred metres
  const thick = (x, y, z) => { const a = noise3(x / 2900 + 5.5, y / 2900, z / 2900), b = noise3(x / 330 + 1.7, y / 330 - 8, z / 330); return clamp((a * 0.45 + b * 0.8 - 0.42) * 4.5, 0, 1); };
  function near(c, lat, lon, reach = sizes[c].reach, list = []) {
    const { L, size, share } = sizes[c], y = lat * D * R, lo = lon * D, keep = kept[c]; if (keep.size > 12000) keep.clear();
    for (let j = Math.floor((y - reach) / L), end = Math.floor((y + reach) / L); j <= end; j++) {
      const mid = (j + 0.5) * L / R; if (Math.abs(mid) > Math.PI / 2) continue; const n = Math.max(1, Math.round(TAU * R * Math.cos(mid) / L)), m = Math.min(n >> 1, Math.ceil(reach / L)), i0 = Math.floor((lo + Math.PI) / TAU * n);
      for (let e = -m; e <= m; e++) {
        const i = ((i0 + e) % n + n) % n, id = j * 1e8 + i; let q = keep.get(id);
        if (q === undefined) {
          const la = (j + 0.1 + 0.8 * cell(c, j, i, 1)) * L / R / D, ln = ((i + 0.1 + 0.8 * cell(c, j, i, 2)) / n * TAU - Math.PI) / D, k = Math.cos(la * D) * R; q = null;
          const full = like.k === 'plume' ? share : share * thick(k * Math.cos(ln * D), R * Math.sin(la * D), k * Math.sin(ln * D));
          if (cell(c, j, i, 3) < full && fit(la, ln)) { const u = cell(c, j, i, 0); q = { lat: la, lon: ln, s: (size[0] + (size[1] - size[0]) * u * u) * like.light, v: Math.floor(cell(c, j, i, 4) * SHAPES) % SHAPES, a: cell(c, j, i, 5) * TAU, q: cell(c, j, i, 6) }; }
          keep.set(id, q);
        }
        if (q) list.push(q);
      }
    }
    return list;
  }
  return { k: like.k, like, sizes, near, solids: sizes.map((_, c) => shapesOf(like.k, like.seed, c)) };
}
/** how high a thing stands over its foot at (dx, dz) metres from its middle, or 0 */
export function topAt(solid, q, dx, dz) {
  const c = Math.cos(q.a), s = Math.sin(q.a), x = (dx * c - dz * s) / q.s, z = (dx * s + dz * c) / q.s; let h = 0;
  for (const [px, pz, r, top] of solid) { const R = top < 0 ? Math.max(r, 0.42 / q.s) : r; if (Math.hypot(x - px, z - pz) < R) h = Math.max(h, top < 0 ? Math.min(q.s, 3.2) : top * q.s); } return h;
}
/** how strongly the light under the ice shows at a place, 0..1 */
export function veins(x, y, z, seed) { const o = seed % 97, a = noise3(x * 9 + o, y * 9, z * 9), b = noise3(x * 160 - o, y * 160, z * 160); return clamp((a * 0.55 + b * 0.75 - 0.5) * 3, 0, 1) * 0.8; }
