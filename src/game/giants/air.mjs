// air.mjs: THE AIR OF THE GIANTS, as numbers (README.md). No page, no three. Heights are km over the level where the air weighs
// one bar, which is what a giant's radius is measured to; there is no ground under it at all.
//
// How it is reckoned: up to about a quarter of a bar the air is stirred, and grows warmer downward by a steady share (an adiabat);
// above that it is as cold as it gets. From the heat, the pull and what it is made of, the weight at every height follows.
// Checked against the one probe that fell into a giant (Galileo's, 7 December 1995): 22 bars at 132 km down, and some 153 degrees.
export const R = 8.314, HULL = 22;                       // bars: as deep as this ship goes. The probe spoke to us down to there
const f = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// T1: how warm at one bar (K), cold: at the coldest; mu: what a mole weighs (kg); k: how fast it warms as it is pressed together;
// g: the pull (m/s2); spin: degrees in a day; wind: by latitude, m/s eastward at the clouds' tops; more: how much faster further down;
// decks: from the top down. bar: where its base and its top are; cover: how much of the sky it takes; tau: how thick; col: what it throws back
export const AIR = {
  jupiter: {
    T1: 166, cold: 110, mu: 0.0023, k: 0.305, g: 23.6, spin: 870.536, flash: 1, grain: 1,
    wind: [[-90, 0], [-60, 15], [-43, 30], [-33, -15], [-27, 45], [-17, -55], [-7, 130], [0, 85], [7, 110], [17, -25], [23.7, 150], [31, -25], [40, 20], [60, 15], [90, 0]], more: 1.5,
    sip: 0.24, blue: 1, mist: [0.007, [1.0, 0.86, 0.66]],
    decks: [{ id: 'ammonia', bar: [0.78, 0.38], cover: 0.62, tau: 9, col: [0.97, 0.88, 0.74] }, { id: 'sulphur', bar: [2.3, 1.45], cover: 0.55, tau: 10, col: [0.72, 0.47, 0.27] }, { id: 'water', bar: [5.4, 3.2], cover: 0.60, tau: 34, col: [0.80, 0.82, 0.86] }],
  },
  saturn: {
    T1: 134, cold: 85, mu: 0.0022, k: 0.305, g: 9.6, spin: 810.7939, flash: 0.3, grain: 1.35,
    wind: [[-90, 0], [-70, 80], [-55, 0], [-45, 90], [-35, -10], [-20, 250], [-8, 370], [0, 390], [8, 370], [20, 250], [35, -10], [45, 110], [55, 0], [65, 90], [70, 0], [77, 100], [90, 30]], more: 1.1,
    sip: 0.22, blue: 1, mist: [0.010, [1.0, 0.82, 0.48]],
    decks: [{ id: 'ammonia', bar: [1.7, 0.75], cover: 0.70, tau: 10, col: [0.96, 0.83, 0.58] }, { id: 'sulphur', bar: [5.2, 3.4], cover: 0.58, tau: 12, col: [0.68, 0.46, 0.27] }, { id: 'water', bar: [12, 7.4], cover: 0.60, tau: 40, col: [0.80, 0.82, 0.86] }],
  },
  uranus: {
    T1: 76, cold: 53, mu: 0.0026, k: 0.30, g: 8.87, spin: -501.1600928, flash: 0.06, grain: 1.2,
    wind: [[-90, 0], [-60, 220], [-40, 120], [-20, 0], [0, -60], [20, 0], [40, 120], [60, 230], [90, 0]], more: 1,
    sip: 0.20, blue: 1.4, mist: [0.010, [0.74, 0.95, 1.0]], drink: [0.55, 0.05, 0.0],
    decks: [{ id: 'methane', bar: [1.3, 0.95], cover: 0.22, tau: 3, col: [0.94, 0.98, 1.0] }, { id: 'egg', bar: [4.0, 2.4], cover: 0.80, tau: 14, col: [0.66, 0.78, 0.74] }],
  },
  neptune: {
    T1: 72, cold: 52, mu: 0.0026, k: 0.30, g: 11.15, spin: 536.3128492, flash: 0.06, grain: 1.2,
    wind: [[-90, 0], [-70, 250], [-50, 0], [-25, -300], [0, -400], [25, -300], [50, 0], [70, 250], [90, 0]], more: 1,
    sip: 0.20, blue: 1.5, mist: [0.008, [0.62, 0.84, 1.0]], drink: [0.75, 0.09, 0.0],
    decks: [{ id: 'methane', bar: [1.5, 0.7], cover: 0.36, tau: 3, col: [0.95, 0.98, 1.0] }, { id: 'egg', bar: [4.2, 2.5], cover: 0.80, tau: 14, col: [0.58, 0.72, 0.78] }],
  },
};
export const DECK_WORDS = {
  ammonia: 'white ammonia ice', sulphur: 'brown cloud, ammonia bound with sulphur', water: 'clouds of water, as at home', methane: 'thin white methane ice', egg: 'cloud of hydrogen sulphide, what bad eggs smell of',
};
export const airOf = (id) => (Object.hasOwn(AIR, id) ? AIR[id] : null);
/** how much it warms with each km down (K) */
export const lapseOf = (A) => A.k * A.mu * A.g / R * 1000;
/** km over the one-bar level where it turns as cold as it gets */
const topOf = (A) => (A.T1 - A.cold) / lapseOf(A);
export const heatAt = (A, z) => Math.max(A.cold, A.T1 - lapseOf(A) * z);
export function barAt(A, z) {
  const t = topOf(A); if (z <= t) return (heatAt(A, z) / A.T1) ** (1 / A.k);
  return (A.cold / A.T1) ** (1 / A.k) * Math.exp(-(z - t) * 1000 * A.mu * A.g / (R * A.cold));
}
export function highAt(A, bar) {
  const at = (A.cold / A.T1) ** (1 / A.k); if (bar >= at) return (A.T1 - A.T1 * bar ** A.k) / lapseOf(A);
  return topOf(A) + Math.log(at / bar) * R * A.cold / (A.mu * A.g * 1000);
}
/** km under the one-bar level where the ship turns back */
export const deepOf = (id) => -highAt(AIR[id], HULL);
/** how thick the air is, against its own at one bar */
export const thickAt = (A, z) => barAt(A, z) * A.T1 / heatAt(A, z);
/** how many km a second a sound goes there */
export const soundAt = (A, z) => Math.sqrt(1.42 * R * heatAt(A, z) / A.mu) / 1000;
export function windAt(A, lat, z) {
  const w = A.wind; let i = 1; while (i < w.length - 1 && w[i][0] < lat) i++; const [a, u] = w[i - 1], [b, v] = w[i];
  return (u + (v - u) * f(lat, a, b)) * (1 + (A.more - 1) * f(barAt(A, z), 1, 4));
}
export const decksOf = (A) => A.decks.map((d) => ({ ...d, base: highAt(A, d.bar[0]), top: highAt(A, d.bar[1]) }));
/** which cloud a height is in, or between which: { in, over, under } (ids or '') */
export function amongDecks(A, z) { const D = decksOf(A), i = D.find((d) => z <= d.top && z >= d.base); return { in: i?.id || '', over: D.filter((d) => d.base > z).at(-1)?.id || '', under: D.find((d) => d.top < z)?.id || '' }; }

// clean hydrogen's own blue: how much of the light a km of it at one bar and 166 K throws about, red, green, blue (from its measured
// scattering, 8.14e-13 cm2 over the wavelength in angstroms to the fourth)
export const RAY = [0.0021, 0.0039, 0.0088];
export const rayOf = (A) => RAY.map((x) => x * 166 / A.T1 * A.blue);
/** the light that is left at a height, over what falls on the top: { sky: from all about, sun: how much comes straight } */
export function lightAt(A, z) {
  const P = barAt(A, z), H = R * A.T1 / (A.mu * A.g) / 1000, ray = rayOf(A), sky = [1, 1, 1]; let sun = 1;
  for (let q = 0; q < 3; q++) sky[q] = Math.exp(-(A.sip + (A.drink?.[q] || 0)) * Math.max(0, P - 0.3)) / (1 + 0.6 * ray[q] * H * P);
  for (const d of decksOf(A)) { const k = Math.min(1, Math.max(0, (d.top - z) / (d.top - d.base))); if (!k) continue; const t = 1 / (1 + 0.11 * d.tau * k); for (let q = 0; q < 3; q++) sky[q] *= 1 - d.cover + d.cover * t * (1 + (d.col[q] ** 1.5 - 1) * k); sun *= 1 - d.cover * k; }
  return { sky, sun: sun * Math.exp(-0.5 * A.sip * Math.max(0, P - 0.3)) };
}
/** how far from the middle the one-bar level is, on the way `rel` goes. F: its axes (sol.mjs turn) */
export function levelAt(b, F, rel) {
  const d = Math.hypot(...rel) || 1, s = (F[6] * rel[0] + F[7] * rel[1] + F[8] * rel[2]) / d, e = b.radii[0] / b.radii[2]; return b.radii[0] / Math.sqrt(1 + s * s * (e * e - 1));
}
/** which way is up there: straight off that level, not off the middle */
export function upAt(b, F, rel) {
  const e = (b.radii[0] / b.radii[2]) ** 2 - 1, s = F[6] * rel[0] + F[7] * rel[1] + F[8] * rel[2], u = rel.map((x, i) => x + F[6 + i] * s * e), l = Math.hypot(...u) || 1; return u.map((x) => x / l);
}
export const latOf = (F, up) => Math.asin(Math.max(-1, Math.min(1, F[6] * up[0] + F[7] * up[1] + F[8] * up[2]))) * 180 / Math.PI;
/** how much of the Sun is up: it sinks a little lower for whoever is high */
export const dayAt = (up, sun, z, r) => f(up[0] * sun[0] + up[1] * sun[1] + up[2] * sun[2] + Math.sqrt(2 * Math.max(0, z) / r), -0.02, 0.03);

const deg = (K) => { const c = Math.round(K - 273.15); return `${c < 0 ? '−' : ''}${Math.abs(c)} °C`; };
/** what the ship's glass says there */
export function airWords(id, z, lat) {
  const A = AIR[id], P = barAt(A, z), w = Math.round(windAt(A, lat, z) / 10) * 10;
  return `${P < 0.005 ? 'hardly any air' : `${P < 0.1 ? P.toFixed(2) : P < 10 ? P.toFixed(1) : Math.round(P)} bar`} · ${deg(heatAt(A, z))}${P > 0.05 && Math.abs(w) >= 20 ? ` · wind ${Math.abs(w)} m/s ${w > 0 ? 'eastward' : 'westward'}` : ''}`;
}
/** what is come to on the way down: [bar, words], each said once */
export function fallOf(id) {
  const A = AIR[id], D = decksOf(A), P = (z) => barAt(A, z), out = [];
  const SAY = { ammonia: 'into the clouds one sees from home: crystals of ammonia ice', sulphur: 'the brown clouds: ammonia bound with sulphur, whose colours nobody has quite explained', water: id === 'jupiter' ? 'clouds of water, as at home. Most of the lightning is made here, and hail half of ammonia' : 'clouds of water, as at home, far down where they are warm enough', methane: 'thin white clouds of methane ice', egg: 'thick cloud of hydrogen sulphide, what bad eggs smell of' };
  for (const [i, d] of D.entries()) { out.push([P(d.top), SAY[d.id]]); if (i < D.length - 1) out.push([P(d.base) * 1.12, `out under them: clear air, ${Math.round(d.base - D[i + 1].top)} km of it, and the next clouds below`]); }
  out.push([P(D.at(-1).base) * 1.12, 'under the last of the clouds. No ground, only air that grows thicker and hotter, for thousands of km']);
  out.push([15, id === 'jupiter' ? 'the Sun\'s light is all but gone. The one probe that ever fell here fell silent a little below' : 'the Sun\'s light is all but gone. Nothing of ours has ever been this deep here']);
  return out.sort((a, b) => a[0] - b[0]);
}
