// sights.mjs: THE GREAT SIGHTS, places among the stars that are no star's system: two black holes, a pulsar, two dead stars in seven
// minutes, a nebula. Pure. Each is a real one, where it is and as far as it is, with the sizes, masses and ways round that were
// measured. What nobody knows of it is chosen, and `made` says what. Nothing here is lit by who comes first: it was always there.
//
// createSight answers what ../space/ asks of a system (../stars/system.mjs, ../space/sol.mjs). Its light is called 'sun' there.
//   Gaia BH1        El-Badry and others 2023 (the orbit from the star's place and its speed together)
//   Sagittarius A*  GRAVITY 2022 for its mass and how far; the stars round it: Gillessen and others 2017, table 3
//   B1919+21        Hewish, Bell and others 1968; the ATNF catalogue. How far: 300 pc, known to a factor of two at best
//   J1539+5027      Burdge and others 2019
//   Orion Nebula    Menten and others 2007 for how far; its shape: O'Dell and others 2009 (cloud.mjs)
import { skyWay, sunSeen, AU, C } from '../space/sol.mjs';
import { hueOf } from '../stars/look.mjs';

export const RS = 2.95325, SUN = 695700, PC = 3.0856775814914e13; const GM = 1.32712440018e11, TAU = Math.PI * 2, DAY = 86400, YEAR = 31557600, DEG = Math.PI / 180;        // RS: how wide a black hole is for each Sun it weighs (km, from its middle)
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sum = (...t) => [0, 1, 2].map((i) => t.reduce((s, [k, v]) => s + k * v[i], 0));

export const SIGHTS = {
  'gaia-bh1': { name: 'Gaia BH1', far: 480, ra: 262.17121, dec: -0.58109, what: 'the nearest black hole known', row: 'a black hole, the nearest known', kind: 'hole',
    say: 'a black hole of 9.6 Suns, 57 km across. It gives no light: you see it by the sky it bends, and by its star behind it',
    star: { T: 5850, L: 1.06, R: 0.99, m: 0.93, M: 4.8, bv: 0.6 } },
  'sagittarius-a': { name: 'Sagittarius A*', far: 8277, ra: 266.41684, dec: -29.00781, what: 'the black hole at the middle of our Galaxy', row: 'the black hole at the middle of the Galaxy', kind: 'hole',
    say: 'four million Suns in one black hole, and the thin hot gas that falls round it, coloured in as radio telescopes see it',
    star: { T: 5200, L: 300, R: 1, m: 4.30e6, M: 40, bv: 0.9 } },
  b1919: { name: 'B1919+21', far: 300, ra: 290.43673, dec: 21.88394, what: 'the first pulsar ever found', row: 'the first pulsar ever found', kind: 'pulsar',
    say: 'a dead star some 24 km across that weighs more than the Sun and turns once in 1.34 seconds. Its two beams are radio: no eye sees them, so they are coloured in',
    star: { T: 100000, L: 2.7e-5, R: 12 / SUN, m: 1.4, M: 16, bv: -0.33 } },
  j1539: { name: 'J1539+5027', far: 2340, ra: 234.88401, dec: 50.46078, what: 'two white dwarfs that go round each other in seven minutes', row: 'two dead stars, once round in seven minutes', kind: 'pair',
    say: 'two white dwarfs, nearer to each other than the Moon is to the Earth, once round in 6 minutes and 55 seconds. Stay and watch',
    star: { T: 48900, L: 1.26, R: 0.0156, m: 0.61, M: 8.6, bv: -0.31 } },
  'orion-nebula': { name: 'the Orion Nebula', far: 412, ra: 83.81860, dec: -5.38968, what: 'a cloud where stars are being born', row: 'a cloud where stars are being born', kind: 'cloud',
    say: 'a hollow in a dark cloud, lit by one young star. Its colours are as a camera gathers them in a long look: to the eye it is a grey-green glow',
    star: { T: 39000, L: 2.04e5, R: 10.6, m: 33, M: -4.9, bv: -0.32 } },
};
export const isSight = (id) => typeof id === 'string' && Object.hasOwn(SIGHTS, id);
/** what there is to go to inside one, by itself: { name, at: [east, north, toward the Sun] in parsecs from its light } */
export const PLACES_IN = { 'orion-nebula': { whole: { name: 'all of it, from before it', at: [0.9, -0.7, 5.4] }, heart: { name: 'the Trapezium, four young stars', at: [0.10, -0.16, 0.55] }, bar: { name: 'over the stars to the Bright Bar', at: [-0.30, 0.36, 0.42], look: [0.34, -0.36, -0.05] }, wall: { name: 'low over the wall of the cloud', at: [-1.2, -0.25, 0.27], look: [0.3, 0.12, 0.02] } } };
/** 'id' or 'id:place' */
export const readSight = (t) => { const [id, spot] = String(t || '').split(':'); return isSight(id) && (spot === undefined || Object.hasOwn(PLACES_IN[id] || {}, spot)) ? { id, spot: spot || '' } : null; };

const made = new Map();
/** which way is east, north and away on the sky there, as three directions of these axes */
export function skyAt(ra, dec) { const away = skyWay(ra, dec), n = skyWay(ra, dec + 0.01), north = unit(sum([1, n], [-n[0] * away[0] - n[1] * away[1] - n[2] * away[2], away])), e = skyWay(ra + 0.01, dec), east = unit(sum([1, e], [-e[0] * away[0] - e[1] * away[1] - e[2] * away[2], away])); return { east, north, away }; }
/** one of them, with what the sky asks of a star: where it stands (pc from the Sun), its light */
export function sight(t) {
  const r = readSight(t); if (!r) return null; const key = r.spot ? `${r.id}:${r.spot}` : r.id; if (made.has(key)) return made.get(key);
  const S = SIGHTS[r.id], at = skyAt(S.ra, S.dec), in9 = PLACES_IN[r.id], spot = r.spot || (in9 ? Object.keys(in9)[0] : ''), o = spot ? in9[spot].at : [0, 0, 0], there = (v) => sum([v[0], at.east], [v[1], at.north], [-v[2], at.away]), off = there(o);
  const mid = at.away.map((x) => x * S.far), k = S.star, s = { id: r.id, key, spot, name: S.name, what: S.what, sight: S.kind, p: mid.map((x, i) => x + off[i]), mid, off, look: spot && in9[spot].look ? there(in9[spot].look) : null, sky: at, far: S.far, T: k.T, L: k.L, r: k.R * SUN, m: k.m, M: k.M, bv: k.bv, kind: S.what, known: [], sure: true };
  made.set(key, s); return s;
}

/** where one that goes round another is (km), by its elements on the sky: the way astronomers give them */
export function onOrbit(o, sky, t, out = [0, 0, 0]) {
  const M = ((o.M || 0) + TAU * (t / o.P % 1)) % TAU; let E = M; for (let k = 0; k < 12; k++) E -= (E - o.e * Math.sin(E) - M) / (1 - o.e * Math.cos(E));
  const x = o.a * (Math.cos(E) - o.e), y = o.a * Math.sqrt(1 - o.e * o.e) * Math.sin(E), cw = Math.cos(o.w * DEG), sw = Math.sin(o.w * DEG), cW = Math.cos(o.W * DEG), sW = Math.sin(o.W * DEG), ci = Math.cos(o.i * DEG), si = Math.sin(o.i * DEG), u = x * cw - y * sw, v = x * sw + y * cw;
  const N = cW * u - sW * v * ci, E9 = sW * u + cW * v * ci, Z = v * si; for (let k = 0; k < 3; k++) out[k] = N * sky.north[k] + E9 * sky.east[k] + Z * sky.away[k]; return out;
}
// the stars round Sagittarius A*: [name, half its long way (arcseconds), e, i, W, w, once round (years), early or late]
const ROUND = [['S2', 0.1255, 0.8839, 134.18, 226.94, 65.51, 16.0, 1], ['S55', 0.1078, 0.7209, 150.1, 325.5, 331.5, 12.8, 1], ['S38', 0.1416, 0.8201, 171.1, 101.06, 17.99, 19.2, 0], ['S21', 0.219, 0.764, 58.8, 259.64, 166.4, 37, 0], ['S18', 0.2379, 0.471, 110.67, 49.11, 349.46, 41.9, 1], ['S13', 0.2641, 0.425, 24.7, 74.5, 245.2, 49, 1], ['S9', 0.2724, 0.644, 82.41, 156.6, 150.6, 51.3, 1],
  ['S14', 0.2863, 0.9761, 100.59, 226.38, 334.59, 55.3, 1], ['S12', 0.2987, 0.8883, 33.56, 230.1, 317.9, 58.9, 1], ['S17', 0.3559, 0.397, 96.83, 191.62, 326, 76.6, 0], ['S4', 0.357, 0.3905, 80.33, 258.84, 290.8, 77, 1], ['S1', 0.595, 0.556, 119.14, 342.04, 122.3, 166, 1]];
// the other bright young stars of the Trapezium and by it: [name, arcseconds east and north of the brightest, warmth, how big (Suns), how bright]
const YOUNG = [['Theta 1 Orionis A', -9.6, 8.5, 30000, 6.3, -3.4], ['Theta 1 Orionis B', -4.9, 16.1, 20000, 4, -1.6], ['Theta 1 Orionis D', 11.9, 6.3, 32000, 5.6, -3.4], ['Theta 2 Orionis A', 96, -95, 34600, 8, -4.3]];

export function createSight(id) {
  const s = sight(id); if (!s) return null; const S = SIGHTS[s.id], k = S.star, sky = s.sky, I = () => [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const glow = (o) => ({ kind: 'star', radii: [o.r, o.r, o.r], solid: false, giant: false, albedo: 1, at: [0, 0, 0], frame: I(), reach: 0, sun: 1, hue: o.T > 12000 ? [0.62, 0.77, 1] : hueOf(o.T), ...o });
  const names = { 'gaia-bh1': "Gaia BH1's star", 'orion-nebula': 'Theta 1 Orionis C', j1539: 'the hot one' }, hot = glow({ id: 'sun', name: names[s.id] || S.name, parent: null, r: k.R * SUN, gm: GM * k.m, T: k.T, L: k.L, M: k.M, bv: k.bv, reach: Infinity });
  const list = [hot], way = {}; let first = 'sun', up = null, come = () => [0, 0, 1], hole = null, cap = null;
  const round = (b, o) => { way[b.id] = o; list.push(b); return b; };
  if (s.id === 'gaia-bh1') {
    const rs = RS * 9.62; first = 'b'; round({ ...glow({ id: 'b', name: 'the black hole', parent: 'sun', r: rs, gm: GM * 9.62, T: 1 }), kind: 'hole', dark: true, still: true, floor: 2 * rs, stand: 36 * rs, reach: 0.9 * AU }, { a: -1.40 * AU, e: 0.451, i: 126.6, W: 97.8, w: 12.8, P: 185.59 * DAY });
    hole = { id: 'b', rs, disc: null };
    // it comes in with the star behind the hole, a little to its side
    come = (by) => { const u = unit(by.b.at), side = unit(cross(u, [0, 1, 0.2])); return sum([36 * rs * Math.cos(0.1), u], [36 * rs * Math.sin(0.1), side]); };
  } else if (s.id === 'sagittarius-a') {
    const rs = RS * k.m, n = unit(sum([-Math.cos(38 * DEG), sky.away], [Math.sin(38 * DEG), sky.north])); Object.assign(hot, { r: rs, radii: [rs, rs, rs], dark: true, still: true, floor: 2 * rs, stand: 36 * rs, kind: 'hole' }); up = n; hole = { id: 'sun', rs, disc: { axis: n, in: 2.2, out: 13 } };
    for (const [name, a, e, i, W, w, P, young] of ROUND) round(glow({ id: name.toLowerCase(), name, parent: 'sun', r: (young ? 4.6 : 11) * SUN, gm: GM * (young ? 9 : 1.5), T: young ? 24000 : 4300, L: young ? 6000 : 40, M: young ? -2.4 : 0.4, bv: young ? -0.24 : 1.3, reach: 2e8 }), { a: a * S.far * AU, e, i, W, w, P: P * YEAR, M: (a * 7919 % 1) * TAU });
    come = () => { const side = unit(cross(n, sky.away)); return sum([36 * rs * Math.cos(0.24), side], [36 * rs * Math.sin(0.24), n]); };
  } else if (s.id === 'b1919') {
    // how it leans to us is not known: its axis stands across the way one comes, its beams 40 degrees from that
    const Z = unit(sum([1, sky.north], [0.25, sky.away])), X = unit(cross(Z, sky.away)), Y = cross(Z, X); cap = { Z, X, Y, P: 1.3373021601895, lean: 40 * DEG }; Object.assign(hot, { floor: 4, plain: true, hue: [0.66, 0.80, 1], stand: 420 }); up = Z; come = () => sum([420, unit(sum([-0.82, sky.away], [0.34, sky.north], [0.46, sky.east]))]);
  } else if (s.id === 'j1539') {
    Object.assign(hot, { plain: true, stand: 120000, hue: [0.60, 0.77, 1] }); const cool = round(glow({ id: 'b', name: 'the cool one', parent: 'sun', plain: true, heat: [0.30, 1.25], hue: [0.86, 0.91, 1], stand: 160000, r: 0.0314 * SUN, gm: GM * 0.21, T: 8500, L: 0.0046, M: 10.6, bv: 0.2, heat: 1 }), { a: 0.11218 * SUN, e: 0, i: 84.15, W: 90, w: 0, P: 414.7915 }); cool.radii = [1.07, 0.97, 0.96].map((x) => x * cool.r); const n = unit(sum([Math.cos(84.15 * DEG), sky.away], [Math.sin(84.15 * DEG), sky.north]));
    up = n; come = () => sum([230000, unit(sum([-1, sky.away], [0.38, n]))]);
  } else for (const [name, e, nn, T, R, M] of YOUNG) { const b = glow({ id: name.split(' ').slice(1).join('').toLowerCase(), name, parent: 'sun', r: R * SUN, gm: GM * 12, T, L: R * R * (T / 5772) ** 4, M, bv: -0.28, reach: 1e9 }); b.at = sum([e * S.far * AU, sky.east], [nn * S.far * AU, sky.north]); list.push(b); }
  const by = Object.fromEntries(list.map((b) => [b.id, b]));
  function update(ms) { for (const b of list) { const o = way[b.id]; if (o) onOrbit(o, sky, ms / 1000 % (o.P * 1e6), b.at); b.then = ms; } }
  // (the cool one of the pair is pulled a little long toward the other, and has one face always to it)
  function turn(b) {
    const F = b.frame; if (b.heat) { const X = unit(b.at.map((x) => -x)), Z = unit(cross(X, sky.east)), Y = cross(Z, X); for (let q = 0; q < 3; q++) { F[q] = X[q]; F[3 + q] = Y[q]; F[6 + q] = Z[q]; } return F; }
    if (cap && b === hot) { const a = (b.then || 0) / 1000 / cap.P % 1 * TAU, c = Math.cos(a), n = Math.sin(a); for (let q = 0; q < 3; q++) { F[q] = cap.X[q] * c + cap.Y[q] * n; F[3 + q] = cap.Y[q] * c - cap.X[q] * n; F[6 + q] = cap.Z[q]; } }
    else if (hole?.disc && b.id === hole.id) { const Z = hole.disc.axis, X = unit(cross(Z, sky.away)), Y = cross(Z, X); for (let q = 0; q < 3; q++) { F[q] = X[q]; F[3 + q] = Y[q]; F[6 + q] = Z[q]; } } return F;
  }
  return { id: s.id, name: S.name, sight: S.kind, place: s.mid, sky, star: hot, list, by, update, turn, first, hole, cap, up: up || (S.kind === 'cloud' ? sky.north : null),
    /** where a ship comes to: which body, and how it stands to it (km) */
    come: (at = s) => ({ id: first, rel: at.spot ? at.off.map((x) => x * PC) : come(by), look: unit(at.look ? at.look.map((x, i) => x - at.off[i]) : at.spot ? at.off.map((x) => -x) : come(by).map((x) => -x)) }),
    sunSeen: (p, not = null) => { let x = 1; for (const b of list) if (b !== hot && b !== not && !b.dark && way[b.id]) x = Math.min(x, sunSeen([p[0], p[1], p[2]], b, 0, hot.r)); return x; } };
}
export { C };
