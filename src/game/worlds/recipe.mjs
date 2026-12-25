// recipe.mjs: A WORLD'S GROUND FROM A FEW NUMBERS. Pure: the page, its worker and the suite read it.
//
// What a survey knows of a world is kept whole (heights/, a point every eighth of a degree). What is finer than that is this
// recipe's: rises and hollows, and craters of every size from kilometres to metres, as many of each as such a ground has. Every
// one is worked out from where it is on the globe, never from who looks or from where they set out, so it is the same crater
// for everyone, always, and nothing of it is ever stored.
//
// Craters. A ground long under the rain of stones comes to a balance: as many are worn away as are made, and there are then
// about 0.08 / D^2 wider than D in a square metre (Trask 1966; Gault 1970). Above a width that depends on the ground's age there
// are fewer. The globe is cut in cells, of twice the width at each step; a cell holds one crater at most, a quarter to a half of
// the cell wide, somewhere in it.
const D = Math.PI / 180, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** the worlds one may come down on: R (m); file: its survey; rough: how broken it is finer than that; old, deep, many: its craters
 *  (the width up to which they are in balance on smooth and on broken ground, how deep, what share of them); rocks: how strewn;
 *  air: 0 none, else how much light it scatters; sky, dusk: its colours by day and about a low sun */
export const WORLDS = {
  moon: { R: 1737400, file: 'moon', rough: [0.012, 0.075], old: [230, 900], deep: 1, many: 0.92, rocks: 0.5, air: 0, name: 'the Moon' },
  mars: { R: 3389500, file: 'mars', rough: [0.010, 0.085], old: [30, 160], deep: 0.55, many: 0.5, rocks: 1, air: 0.62, sky: [0.46, 0.34, 0.215], zenith: [0.21, 0.155, 0.105], dusk: [0.36, 0.44, 0.56], fog: 1.1e-5, name: 'Mars' },
  // …and those that have no survey: their shape is moons.mjs's. broken: how broken their ground is; land: the height of its broad swells (m);
  // cup: the width (m) from which their craters are wide and shallow; gain: how wide the eye opens; pits, wind: land.js; col: their colour, where no picture has it
  mercury: { R: 2439700, rough: [0.012, 0.075], old: [400, 3000], deep: 1, many: 0.92, rocks: 0.45, air: 0, broken: 0.25, land: 1400, cup: 10000, gain: 1.9, name: 'Mercury' },
  venus: { R: 6051800, rough: [0.008, 0.10], old: [1, 1], deep: 0.5, many: 0, rocks: 1, ridge: 0.4, pits: 0, wind: 0, air: 1, thick: 1, sky: [0.62, 0.36, 0.13], zenith: [0.74, 0.46, 0.18], dusk: [0, 0, 0], fog: 9e-5, high: 30000, broken: 0.35, land: 900, cup: 10000, gain: 1.15, col: [0.115, 0.095, 0.08], snow: 6500, name: 'Venus' },
  io: { R: 1821600, rough: [0.006, 0.09], old: [1, 1], deep: 0.5, many: 0, rocks: 0.35, ridge: 0.3, pits: 0, wind: 0, air: 0, broken: 0.12, land: 500, cup: 10000, gain: 0.95, lift: 30000, name: 'Io' },
  europa: { R: 1560800, rough: [0.008, 0.06], old: [3, 20], deep: 0.7, many: 0.3, rocks: 0.45, ridge: 0.5, pits: 0.12, wind: 0, air: 0, broken: 0.25, land: 120, cup: 5000, gain: 0.62, name: 'Europa' },
  ganymede: { R: 2631200, rough: [0.010, 0.065], old: [150, 1500], deep: 0.8, many: 0.8, rocks: 0.4, pits: 0.8, wind: 0, air: 0, broken: 0.2, land: 400, cup: 3000, gain: .8, name: 'Ganymede' },
  callisto: { R: 2410300, rough: [0.012, 0.05], old: [500, 6000], deep: 0.8, many: 0.92, rocks: 0.35, pits: 0.7, wind: 0, air: 0, broken: 0.2, land: 400, cup: 3000, gain: 1.15, name: 'Callisto' },
  mimas: { R: 198200, rough: [0.012, 0.075], old: [900, 14000], deep: 1.1, many: 0.92, rocks: 0.4, air: 0, broken: 0.3, land: 900, cup: 20000, gain: 0.85, lift: 26000, name: 'Mimas' },
  enceladus: { R: 252100, rough: [0.012, 0.07], old: [15, 60], deep: 0.7, many: 0.4, rocks: 0.5, ridge: 0.5, pits: 0.2, wind: 0, air: 0, broken: 0.2, land: 350, cup: 15000, gain: 0.62, name: 'Enceladus' },
  tethys: { R: 531100, rough: [0.012, 0.07], old: [700, 12000], deep: 1, many: 0.92, rocks: 0.35, air: 0, broken: 0.25, land: 900, cup: 12000, gain: 0.75, lift: 20000, name: 'Tethys' },
  dione: { R: 561400, rough: [0.012, 0.07], old: [500, 8000], deep: 1, many: 0.92, rocks: 0.35, air: 0, broken: 0.25, land: 700, cup: 10000, gain: 0.82, name: 'Dione' },
  rhea: { R: 763500, rough: [0.012, 0.07], old: [700, 10000], deep: 1, many: 0.92, rocks: 0.35, air: 0, broken: 0.25, land: 900, cup: 9000, gain: 0.82, name: 'Rhea' },
  titan: { R: 2574700, rough: [0.004, 0.06], old: [1, 1], deep: 0.4, many: 0, rocks: 0.5, ridge: 0.3, pits: 0, wind: 0.6, air: 1, thick: 0.8, sky: [0.42, 0.24, 0.075], zenith: [0.33, 0.185, 0.055], dusk: [0.30, 0.13, 0.02], fog: 4.5e-5, high: 40000, sea: true, broken: 0.05, land: 0, cup: 5000, gain: 1.3, col: [0.20, 0.135, 0.07], sand: [0.085, 0.058, 0.036], name: 'Titan' },
  iapetus: { R: 734500, rough: [0.012, 0.07], old: [900, 14000], deep: 1, many: 0.92, rocks: 0.35, air: 0, broken: 0.3, land: 1500, cup: 11000, gain: 0.95, lift: 34000, name: 'Iapetus' },
  miranda: { R: 235800, rough: [0.012, 0.08], old: [400, 5000], deep: 1, many: 0.8, rocks: 0.5, air: 0, broken: 0.3, land: 700, cup: 15000, gain: 1.4, lift: 34000, name: 'Miranda' },
  ariel: { R: 578900, rough: [0.012, 0.07], old: [150, 2000], deep: 0.9, many: 0.8, rocks: 0.4, pits: 0.8, wind: 0, air: 0, broken: 0.25, land: 600, cup: 10000, gain: 1.2, name: 'Ariel' },
  umbriel: { R: 584700, rough: [0.012, 0.07], old: [900, 12000], deep: 1, many: 0.92, rocks: 0.35, air: 0, broken: 0.25, land: 700, cup: 10000, gain: 1.2, name: 'Umbriel' },
  titania: { R: 788900, rough: [0.012, 0.07], old: [300, 5000], deep: 1, many: 0.88, rocks: 0.35, air: 0, broken: 0.25, land: 600, cup: 9000, gain: 1.2, name: 'Titania' },
  oberon: { R: 761400, rough: [0.012, 0.07], old: [800, 11000], deep: 1, many: 0.92, rocks: 0.35, air: 0, broken: 0.25, land: 900, cup: 9000, gain: 1.2, name: 'Oberon' },
  triton: { R: 1352600, rough: [0.007, 0.05], old: [4, 20], deep: 0.6, many: 0.25, rocks: 0.25, pits: 0.1, wind: 0, air: 0, broken: 0.1, land: 200, cup: 6000, gain: 0.85, name: 'Triton' },
  pluto: { R: 1188300, rough: [0.008, 0.07], old: [60, 900], deep: 0.7, many: 0.6, rocks: 0.3, ridge: 0.3, pits: 0.35, wind: 0, air: 0, broken: 0.25, land: 700, cup: 5000, gain: 0.85, name: 'Pluto' },
  charon: { R: 606000, rough: [0.010, 0.07], old: [150, 2500], deep: 0.9, many: 0.8, rocks: 0.35, pits: 0.8, wind: 0, air: 0, broken: 0.25, land: 600, cup: 8000, gain: 0.95, lift: 20000, name: 'Charon' },
  eris: { R: 1200000, rough: [0.008, 0.05], old: [60, 900], deep: 0.7, many: 0.6, rocks: 0.3, pits: 0.3, wind: 0, air: 0, broken: 0.15, land: 500, cup: 5000, gain: 0.7, col: [0.80, 0.78, 0.74], name: 'Eris' },
  makemake: { R: 714000, rough: [0.008, 0.05], old: [60, 900], deep: 0.7, many: 0.6, rocks: 0.3, pits: 0.3, wind: 0, air: 0, broken: 0.15, land: 500, cup: 6000, gain: 0.8, col: [0.78, 0.66, 0.50], name: 'Makemake' },
};
/** has it a survey of its heights */
export const surveyed = (id) => landable(id) && !!WORLDS[id].file;
export const landable = (id) => Object.prototype.hasOwnProperty.call(WORLDS, id);
// …and those that were made about other stars (../stars/ground.mjs worldFrom), as they are come to: 'star/world' -> the same numbers
const MADE = new Map();
export const isMade = (id) => typeof id === 'string' && /^[a-z0-9-]{1,40}\/[a-z]\d{0,2}$/.test(id) && !id.startsWith('sol/');
export const addWorld = (id, B) => { if (isMade(id)) MADE.set(id, B); return B; };
export const worldAt = (id) => (landable(id) ? WORLDS[id] : MADE.get(id));

export function hash3(a, b, c) { let h = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 1440662683) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 15), 1597334677); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
/** a smooth noise 0..1 of a point in space */
export function noise3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, e = z - k, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = e * e * (3 - 2 * e);
  const a = hash3(i, j, k), b = hash3(i + 1, j, k), c = hash3(i, j + 1, k), d = hash3(i + 1, j + 1, k), a2 = hash3(i, j, k + 1), b2 = hash3(i + 1, j, k + 1), c2 = hash3(i, j + 1, k + 1), d2 = hash3(i + 1, j + 1, k + 1);
  const p = a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v, q = a2 + (b2 - a2) * u + (c2 - a2) * v + (a2 - b2 - c2 + d2) * u * v; return p + (q - p) * w;
}

/** a crater's shape: r, how far from its middle in its own radii (nothing past 2); W its width; f 0..1 how fresh. m */
export function craterAt(r, W, f, deep) {
  if (r >= 2) return 0; const depth = 0.2 * W * deep * (0.25 + 0.75 * f), rim = 0.042 * W * deep * f, end = 1 - r / 2;
  const sharp = r < 1 ? (depth + rim) * r * r - depth : rim / (r * r * r) * Math.min(1, end * 3.2), soft = -depth * 0.8 * Math.exp(-2.4 * r * r) * Math.min(1, end * 3) + rim * Math.exp(-5 * (r - 1.05) ** 2) * Math.min(1, end * 3);
  const t = clamp(f * 1.6, 0, 1); return soft + (sharp - soft) * t;
}

/** a wide crater's: r in its own radii (nothing past 2). Flat of floor, its wall in steps, a peak in the middle; deep, rim, peak in m */
export function bowlAt(r, deep, rim, peak = 0) {
  if (r >= 2) return 0; if (r >= 1) return rim / (r * r * r) * Math.min(1, (1 - r / 2) * 2);
  const w = clamp((r - 0.64) / 0.36, 0, 1), step = w * w * (3 - 2 * w) + 0.18 * Math.sin(w * Math.PI * 6) * (1 - w) * w, m = clamp(1 - r / 0.22, 0, 1);
  return -deep + (deep + rim) * clamp(step, 0, 1) + peak * m * m * (3 - 2 * m);
}

/** the survey as it is kept -> { w, h, z: Int16Array, step } ; `u` inflated, `head` its first 12 bytes */
export function openSurvey(head, u) {
  const v = new DataView(head.buffer, head.byteOffset, 12), w = v.getUint16(4, true), h = v.getUint16(6, true), step = v.getFloat32(8, true), n = w * h; if (head[0] !== 89 || head[1] !== 51 || head[2] !== 87 || u.length < n * 2) throw new Error('not a world\'s survey');
  const z = new Int16Array(n); for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) z[k] = (u[k] | u[n + k] << 8) + (i && j ? z[k - 1] + z[k - w] - z[k - w - 1] : i ? z[k - 1] : j ? z[k - w] : 0);
  return { w, h, z, step };
}

/** M: its survey, or { survey, px } of a world that has none (../stars/ground.mjs).
 *  The ground of a world: { survey(lat, lon) m and how broken 0..1; height(lat, lon, S) m, with all that a grid of S m can show } */
export function createRecipe(id, M, B = WORLDS[id]) {
  const R = B.R, seed = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7), px = M.px || Math.PI * R / M.h, out = [0, 0, 0];
  const at = (i, j) => { if (j < 0) { j = -1 - j; i += M.w / 2; } else if (j >= M.h) { j = 2 * M.h - 1 - j; i += M.w / 2; } return M.z[j * M.w + ((i % M.w) + M.w) % M.w] * M.step; };
  /** out: [height, how broken the ground is there] */
  const survey = M.survey || function survey(lat, lon) {
    const X = (lon + 180) / 360 * M.w - 0.5, Y = (90 - lat) / 180 * M.h - 0.5, i = Math.round(X), j = Math.round(Y), f = X - i, g = Y - j;
    const a0 = 0.5 * (0.5 - f) ** 2, a2 = 0.5 * (0.5 + f) ** 2, a1 = 1 - a0 - a2, b0 = 0.5 * (0.5 - g) ** 2, b2 = 0.5 * (0.5 + g) ** 2, b1 = 1 - b0 - b2;
    const p = at(i - 1, j - 1), q = at(i, j - 1), r = at(i + 1, j - 1), s = at(i - 1, j), t = at(i, j), u = at(i + 1, j), v = at(i - 1, j + 1), w = at(i, j + 1), x = at(i + 1, j + 1);
    out[0] = b0 * (a0 * p + a1 * q + a2 * r) + b1 * (a0 * s + a1 * t + a2 * u) + b2 * (a0 * v + a1 * w + a2 * x);
    // (smoothly from square to square: the differences are weighed as the heights are)
    const e = (b0 * (a0 * Math.abs(p - t) + a1 * Math.abs(q - t) + a2 * Math.abs(r - t)) + b1 * (a0 * Math.abs(s - t) + a2 * Math.abs(u - t)) + b2 * (a0 * Math.abs(v - t) + a1 * Math.abs(w - t) + a2 * Math.abs(x - t))) / px;
    out[1] = clamp((e - 0.004) / 0.045, 0, 1); return out;
  };
  // the widest crater that is the recipe's own: what the survey cannot show (two of its squares)
  let top = 0; while (32 * 2 ** (top + 1) * 0.5 <= (M.wide || px * 1.4)) top++;
  const cell = (o, j, i, k) => hash3(seed + o * 131 + k * 7919, j, i);
  /** what lies on the survey: [m, how fresh the ground is there 0..1] */
  function fine(lat, lon, S, broken) {
    const la = lat * D, lo = lon * D, c = Math.cos(la), y = la * R, sx = R * c * Math.cos(lo), sy = R * Math.sin(la), sz = R * c * Math.sin(lo); let h = 0, fresh = 0;
    const amp = B.rough[0] + (B.rough[1] - B.rough[0]) * broken, crest = (B.ridge || 0) * broken; let a = 1;
    for (let w = px * 0.55, n = 0; w > Math.max(S * 2.2, 5); w *= 0.47, n++) { let v = noise3(sx / w + 9.1 * n, sy / w, sz / w - 4.7 * n) - 0.5; if (crest) v += crest * ((0.12 - Math.abs(v)) * 1.8 - v); h += v * w * amp * a * 2; a *= 0.96; }
    const old = B.old[0] * (B.old[1] / B.old[0]) ** broken;
    if (B.many) for (let o = top; o >= 0; o--) {
      const L = 32 * 2 ** o; if (L * 0.5 < S * 2.2) break; const j0 = Math.floor(y / L);
      for (let j = j0 - 1; j <= j0 + 1; j++) {
        const mid = (j + 0.5) * L / R; if (Math.abs(mid) > Math.PI / 2) continue; const n = Math.max(1, Math.round(TAU * R * Math.cos(mid) / L)), i0 = Math.floor((lo + Math.PI) / TAU * n);
        for (let e = -1; e <= 1; e++) {
          const i = ((i0 + e) % n + n) % n, is = cell(o, j, i, 3); if (is > B.many) continue; const size = cell(o, j, i, 0), W = L * 0.25 * 2 ** size; if (W < S * 2.2) continue;
          const dy = y - (j + cell(o, j, i, 1)) * L; if (Math.abs(dy) > W) continue; let dl = lo - ((i + cell(o, j, i, 2)) / n * TAU - Math.PI); if (dl > Math.PI) dl -= TAU; else if (dl < -Math.PI) dl += TAU; const dx = dl * R * c, r = Math.sqrt(dx * dx + dy * dy) / (W / 2); if (r >= 2) continue;
          if (is > B.many * Math.min(1, (old / W) ** (M.wide ? 0.5 : 1.1))) continue; const f = cell(o, j, i, 4) ** 2, k = Math.min(1, W / (S * 2.2) - 1 + 0.25);
          h += (B.cup && W > B.cup ? bowlAt(r, 0.2 * B.cup * B.deep * (W / B.cup) ** 0.3 * (0.25 + 0.75 * f), 0.035 * B.cup * B.deep * (W / B.cup) ** 0.4 * f, f > 0.3 ? 0.06 * B.cup * B.deep * f : 0) : craterAt(r, W, f, B.deep)) * k; if (f > 0.4) fresh = Math.max(fresh, (f - 0.4) / 0.6 * Math.max(0, 1 - r / 2) * Math.min(1, W / 60));
        }
      }
    }
    out[0] = h; out[1] = fresh; return out;
  }
  // the stones that lie about: three sizes of cell, one stone at most in each; [cell m, least m, most m]
  const LYING = [[3, 0.07, 0.42], [15, 0.4, 2.6], [70, 2, 8]], strewn = [new Map(), new Map(), new Map()];
  /** the stones of one size within `reach` m of a place, each { lat, lon, d (m across), s (its own number 0..1), a (its turn) }; the same object each time */
  function stones(k, lat, lon, reach, list = []) {
    const [L, least, most] = LYING[k], kept = strewn[k], y = lat * D * R, lo = lon * D, j1 = Math.floor((y + reach) / L); if (kept.size > 9000) kept.clear();
    for (let j = Math.floor((y - reach) / L); j <= j1; j++) {
      const mid = (j + 0.5) * L / R; if (Math.abs(mid) > Math.PI / 2) continue; const n = Math.max(1, Math.round(TAU * R * Math.cos(mid) / L)), m = Math.min(n >> 1, Math.ceil(reach / L)), i0 = Math.floor((lo + Math.PI) / TAU * n);
      for (let e = -m; e <= m; e++) {
        const i = ((i0 + e) % n + n) % n, key = j * 1e8 + i; let q = kept.get(key);
        if (q === undefined) {
          const la = (j + cell(20 + k, j, i, 1)) * L / R / D, ln = ((i + cell(20 + k, j, i, 2)) / n * TAU - Math.PI) / D, broken = survey(la, ln)[1], d = Math.min(most, least * (1 - cell(20 + k, j, i, 0)) ** -0.62);
          // more of them on broken ground, and in heaps: some stretches have hardly any
          const v = j * L / 160, u = (i / n) * TAU * R * Math.cos(mid) / 160, heap = noise3(u + 3.3, v, k * 5.5); q = cell(20 + k, j, i, 3) < B.rocks * (0.10 + 0.62 * broken + 0.25 * B.air) * Math.max(0, heap * 2.6 - 0.75) ? { lat: la, lon: ln, d, s: cell(20 + k, j, i, 4), a: cell(20 + k, j, i, 5) * TAU } : null; kept.set(key, q);
        }
        if (q) list.push(q);
      }
    }
    return list;
  }
  return { id, B, R, px, survey, fine, stones, height(lat, lon, S = 4) { const s = survey(lat, lon), h = s[0], b = s[1]; return h + fine(lat, lon, S, b)[0]; } };
}
