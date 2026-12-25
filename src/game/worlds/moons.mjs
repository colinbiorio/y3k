// moons.mjs: THE GROUND OF THE SUN'S OTHER WORLDS, whose heights nobody has put in one free file. Pure: the page, its worker and the
// suite read it. recipe.mjs makes what is finer, ground.js stands on it, land.js draws it.
//
// What is true here: each world's size and pull; its colour, from the pictures sent home (../solar/maps), where there are any; and its
// great landmarks, KNOWN below, at the place, the width and as near as is known the height they have (the names, places and widths are
// the International Astronomical Union's, from the USGS Gazetteer of Planetary Nomenclature; heights from the papers on each, rounded).
// What is made: everything between them. It is made in the manner of that world (grooves on Ganymede, twin ridges on Europa, the
// melon's skin of Triton, dunes on Titan), out of the place itself, so it is the same for everyone; but no such hill was ever measured.
// Half of the moons of Uranus, and much of Triton, Pluto and Charon, has never been seen well by anybody. Eris and Makemake never have.
import { createRecipe, noise3, WORLDS } from './recipe.mjs';

const D = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], to = (lat, lon) => { const c = Math.cos(lat * D); return [c * Math.cos(lon * D), c * Math.sin(lon * D), Math.sin(lat * D)]; };

// ---- the landmarks. at: [latitude, longitude east]; d, wide: km across; deep, high, rim, peak: m; path: the line of a chasm or a ridge
export const KNOWN = {
  mercury: [
    { k: 'crater', name: 'Caloris', at: [30.5, 161.2], d: 1550, deep: 2000, rim: 1800, peak: 0 }, { k: 'crater', name: 'Rembrandt', at: [-32.9, 87.9], d: 716, deep: 2500, rim: 900, peak: 0 },
    { k: 'crater', name: 'Beethoven', at: [-20.8, -123.6], d: 630, deep: 2200, rim: 500, peak: 0 }, { k: 'cliff', name: 'Discovery Rupes', path: [[-49, -41], [-54.7, -37.2], [-59, -30]], high: 1700, wide: 6, far: 90 },
  ],
  venus: [
    { k: 'plateau', name: 'Lakshmi Planum', at: [68.6, -20.7], d: 1700, high: 3800 }, { k: 'mount', name: 'Maxwell Montes', at: [65.2, 3.3], d: 800, high: 7200, rough: 1 }, { k: 'mount', name: 'Maat Mons', at: [0.5, -165.4], d: 395, high: 8000, pit: [28, 1200] },
    { k: 'mount', name: 'Theia Mons', at: [22.7, -79], d: 226, high: 4000, pit: [50, 800] },
  ],
  io: [
    { k: 'caldera', name: 'Loki Patera', at: [13, 51.2], d: 202, deep: 900, glow: 0.8, isle: 0.42 }, { k: 'caldera', name: 'Pele', at: [-18.7, 104.7], d: 30, deep: 1200, glow: 1 }, { k: 'caldera', name: 'Tupan Patera', at: [-18.73, -141.1], d: 79, deep: 900, glow: 0.75, isle: 0.4 },
    { k: 'mount', name: 'Boösaule Montes', at: [-9.6, 90.5], d: 150, high: 17500, rough: 1, lean: 1 }, { k: 'mount', name: 'Boösaule Montes', at: [-3.7, 90.9], d: 190, high: 7500, rough: 1 },
  ],
  europa: [{ k: 'crater', name: 'Pwyll', at: [-25.2, 88.6], d: 45, deep: 250, rim: 400, peak: 500 }, { k: 'rings', name: 'Tyre', at: [33.6, -146.6], d: 140, deep: 60, from: 22, step: 8, high: 110 }, { k: 'crater', name: 'Taliesin', at: [-22.8, -138], d: 50, deep: 200, rim: 220, peak: 0 }],
  ganymede: [{ k: 'crater', name: 'Gilgamesh', at: [-62.8, -124.8], d: 590, deep: 2000, rim: 1200, peak: 0 }, { k: 'crater', name: 'Osiris', at: [-38, -166.4], d: 107, deep: 1000, rim: 500, peak: 300 }],
  callisto: [{ k: 'rings', name: 'Valhalla', at: [14.7, -56], d: 3000, deep: 600, from: 190, step: 55, high: 900 }, { k: 'rings', name: 'Asgard', at: [32.2, 139.9], d: 1400, deep: 500, from: 110, step: 50, high: 700 }],
  mimas: [{ k: 'crater', name: 'Herschel', at: [-1.4, -111.8], d: 139, deep: 10500, rim: 5000, peak: 7000 }],
  enceladus: [
    // (their places are worked out from their spacing and the way they run: four of them side by side across the south pole)
    { k: 'chasm', name: 'Baghdad Sulcus', path: [[-79, -38], [-89, -38], [-81, 142]], wide: 2, deep: 500, rim: 100, vent: 1 }, { k: 'chasm', name: 'Damascus Sulcus', path: [[-77.5, -73], [-81.5, -128], [-74.5, 158 - 360 + 10]], wide: 2, deep: 500, rim: 100, vent: 1 },
    { k: 'chasm', name: 'Cairo Sulcus', path: [[-76.5, -8], [-81.5, 52], [-75, 110]], wide: 2, deep: 500, rim: 100, vent: 1 }, { k: 'chasm', name: 'Alexandria Sulcus', path: [[-69, 8], [-73.4, 52], [-69, 95]], wide: 2, deep: 500, rim: 100, vent: 1 },
  ],
  tethys: [
    { k: 'crater', name: 'Odysseus', at: [32.8, -128.9], d: 445, deep: 7500, rim: 3000, peak: 2500 }, { k: 'crater', name: 'Melanthius', at: [-58.5, 167.4], d: 250, deep: 5000, rim: 1800, peak: 3500 }, { k: 'crater', name: 'Penelope', at: [-10.8, 110.8], d: 208, deep: 5000, rim: 1500, peak: 1500 },
    { k: 'chasm', name: 'Ithaca Chasma', path: [[63, 78], [45, 40], [20, 18], [0, 3], [-20, -18], [-42, -31], [-58, -42]], wide: 90, deep: 3500, rim: 500 },
  ],
  dione: [
    { k: 'crater', name: 'Evander', at: [-57, -145], d: 350, deep: 3500, rim: 1200, peak: 2000 }, { k: 'crater', name: 'Aeneas', at: [25.9, -46.3], d: 161, deep: 3500, rim: 1100, peak: 1800 }, { k: 'chasm', name: 'Padua Chasmata', path: [[42, 92], [17.7, 112.8], [-8, 118], [-30, 121]], wide: 28, deep: 1500, rim: 250 },
    { k: 'chasm', name: 'Eurotas Chasmata', path: [[26, 78], [5, 58.7], [-12, 40], [-30, 25]], wide: 26, deep: 1500, rim: 250 }, { k: 'chasm', name: 'Palatine Chasmata', path: [[-38, 62], [-48, 44], [-58, 22], [-64, -20]], wide: 24, deep: 1800, rim: 300 },
  ],
  rhea: [{ k: 'crater', name: 'Tirawa', at: [34.2, -151.7], d: 350, deep: 5500, rim: 1800, peak: 2800 }, { k: 'crater', name: 'Mamaldi', at: [14, 176], d: 480, deep: 4500, rim: 900, peak: 0 }, { k: 'crater', name: 'Inktomi', at: [-14.1, -112.1], d: 48, deep: 3000, rim: 900, peak: 900 }],
  titan: [
    { k: 'lake', name: 'Kraken Mare', at: [68, 50], d: 1050, deep: 160, seed: 3 }, { k: 'lake', name: 'Ligeia Mare', at: [79, 112], d: 430, deep: 170, seed: 5 }, { k: 'lake', name: 'Punga Mare', at: [85, 20], d: 350, deep: 110, seed: 9 }, { k: 'lake', name: 'Ontario Lacus', at: [-72, 177], d: 215, deep: 50, seed: 12 },
    { k: 'crater', name: 'Menrva', at: [20.1, -87.2], d: 392, deep: 700, rim: 500, peak: 0 }, { k: 'crater', name: 'Selk', at: [7, 161], d: 80, deep: 500, rim: 400, peak: 0 }, { k: 'mount', name: 'Mithrim Montes', at: [-2, -127], d: 147, high: 3300, rough: 1 }, { k: 'mount', name: 'Doom Mons', at: [-14.65, -40.4], d: 70, high: 1450, pit: [16, 1000] },
  ],
  iapetus: [
    { k: 'chasm', name: 'the equatorial ridge', path: [[0, -45], [0.5, -80], [-0.4, -115], [0.3, -150]], wide: 22, deep: -13000, rim: 0, broken: 0.35 }, { k: 'mount', name: 'the equatorial ridge', at: [0, -163], d: 60, high: 10000, rough: 1 }, { k: 'mount', name: 'the equatorial ridge', at: [0.6, -176], d: 55, high: 9000, rough: 1 },
    { k: 'crater', name: 'Turgis', at: [16.9, -28.4], d: 580, deep: 6000, rim: 2500, peak: 0 }, { k: 'crater', name: 'Engelier', at: [-40.5, 95.3], d: 504, deep: 7000, rim: 2500, peak: 1500 }, { k: 'crater', name: 'Gerin', at: [-45.6, 127], d: 445, deep: 6000, rim: 1800, peak: 0 }, { k: 'crater', name: 'Falsaron', at: [33.8, -82.6], d: 424, deep: 7000, rim: 2200, peak: 1500 },
  ],
  miranda: [
    { k: 'cliff', name: 'Verona Rupes', path: [[-10, -9], [-18.3, -12.2], [-26, -14]], high: 20000, wide: 16, far: 70 }, { k: 'corona', name: 'Inverness Corona', at: [-66.9, -34.3], d: 234, high: 1600, step: 9, square: 1 }, { k: 'corona', name: 'Arden Corona', at: [-29, 74], d: 320, high: 1800, step: 11 }, { k: 'corona', name: 'Elsinore Corona', at: [-25, -103], d: 320, high: 1500, step: 10 },
  ],
  ariel: [
    { k: 'chasm', name: 'Kachina Chasma', path: [[-20, -138], [-33.7, -114], [-36, -80]], wide: 50, deep: 4000, rim: 500 }, { k: 'chasm', name: 'Brownie Chasma', path: [[-6, 24], [-16, 37.6], [-25, 52]], wide: 35, deep: 3500, rim: 400 }, { k: 'chasm', name: 'Korrigan Chasma', path: [[-29, -30], [-27.6, -12.5], [-25, 6]], wide: 32, deep: 3500, rim: 400 },
    { k: 'chasm', name: 'Pixie Chasma', path: [[-32, -7], [-20.4, 5.1], [-9, 14]], wide: 32, deep: 4000, rim: 400 }, { k: 'chasm', name: 'Kewpie Chasma', path: [[-24, -56], [-28.3, -33.1], [-28, -10]], wide: 36, deep: 3500, rim: 400 }, { k: 'chasm', name: 'Sylph Chasma', path: [[-50, -30], [-48.6, -7], [-46, 14]], wide: 30, deep: 3000, rim: 300 },
  ],
  umbriel: [{ k: 'crater', name: 'Wunda', at: [-7.9, -86.4], d: 131, deep: 3500, rim: 1000, peak: 0 }],
  titania: [{ k: 'chasm', name: 'Messina Chasmata', path: [[-8, -11], [-22, -18], [-33.3, -25], [-46, -30], [-60, -62]], wide: 60, deep: 4000, rim: 600 }, { k: 'crater', name: 'Gertrude', at: [-15.8, -72.9], d: 326, deep: 2000, rim: 1200, peak: 1500 }],
  oberon: [{ k: 'crater', name: 'Hamlet', at: [-46.1, 44.4], d: 206, deep: 4500, rim: 1500, peak: 2000 }],
  triton: [{ k: 'plain', name: 'Ruach Planitia', at: [28, 24], d: 175, deep: 300 }, { k: 'mount', name: 'Leviathan Patera', at: [17, 28.5], d: 170, high: 900, pit: [80, 700] }],
  pluto: [
    { k: 'plain', name: 'Sputnik Planitia', at: [20, 180], d: 1250, deep: 3000, cells: 28 }, { k: 'blocks', name: 'Tenzing Montes', at: [-15.6, 177.4], d: 190, high: 6000 }, { k: 'blocks', name: 'Hillary Montes', at: [5, 170], d: 180, high: 3500 }, { k: 'mount', name: 'Wright Mons', at: [-21.4, 173.2], d: 150, high: 4500, pit: [56, 5000] },
  ],
  charon: [{ k: 'chasm', name: 'Serenity Chasma', path: [[24, -28], [19, -5], [12, 15]], wide: 45, deep: 6000, rim: 900 }, { k: 'chasm', name: 'Mandjet Chasma', path: [[8, -84], [4.8, -65.6], [2, -48]], wide: 30, deep: 6000, rim: 700 }, { k: 'mount', name: 'Kubrick Mons', at: [3.6, 30.8], d: 40, high: 3500, moat: 2000 }],
};

/** a wide crater's shape: r in its own radii (nothing past 2). Flat of floor, its wall in steps, a peak in the middle; m */
export function bowlAt(r, deep, rim, peak = 0) {
  if (r >= 2) return 0; if (r >= 1) return rim / (r * r * r) * Math.min(1, (1 - r / 2) * 2);
  const w = clamp((r - 0.64) / 0.36, 0, 1), step = w * w * (3 - 2 * w) + 0.045 * Math.sin(w * Math.PI * 6) * (1 - w) * w * 4, m = clamp(1 - r / 0.22, 0, 1);
  return -deep + (deep + rim) * clamp(step, 0, 1) + peak * m * m * (3 - 2 * m);
}

// what each is made of between its landmarks. land: the height of its broad swells, as a share of its width of them; and its own manner
const shapes = new Map();
/** the broad shape of a world: { survey(lat, lon) -> [m, how broken 0..1], px, wide, name(lat, lon), glow(lat, lon) } */
export function shapeOf(id) {
  let S = shapes.get(id); if (S) return S; const B = WORLDS[id], km = B.R / 1000, seed = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 11) % 9973, out = [0, 0], v = [0, 0, 0];
  const n3 = (w, k = 0) => noise3(v[0] * km / w + seed + k * 17.3, v[1] * km / w - k * 9.1, v[2] * km / w + k * 5.7) - 0.5;          // a noise of w km
  const marks = (KNOWN[id] || []).map((q) => {
    if (q.at) { const c = to(...q.at), reach = (q.k === 'crater' ? q.d : q.k === 'corona' ? q.d * 0.62 : q.k === 'rings' ? q.d * 0.6 : q.d * 0.75) / km; return { ...q, c, near: Math.cos(Math.min(Math.PI, reach)) }; }
    const p = q.path.map((x) => to(...x)), seg = p.slice(1).map((b, i) => { const a = p[i], x = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...x); return { a, b, n: x.map((t) => t / l), long: Math.acos(clamp(dot(a, b), -1, 1)) }; }), m = p[p.length >> 1], reach = Math.max(...p.map((x) => Math.acos(clamp(dot(x, m), -1, 1)))) + (q.far || q.wide * 1.6) / km + 0.02;
    return { ...q, seg, c: m, near: Math.cos(Math.min(Math.PI, reach)) };
  });
  // how far from a line (km), which side of it (+ on the left as it runs), and how far past its ends
  const line = [0, 0, 0];
  function off(q) {
    let best = Infinity; line[0] = 1e9; for (const s of q.seg) { const y = dot(v, s.n), a = Math.acos(clamp(dot(v, s.a), -1, 1)), b = Math.acos(clamp(dot(v, s.b), -1, 1)), past = Math.max(0, Math.max(a, b) - s.long) , d = past > 1e-3 && Math.max(a, b) ** 2 > s.long ** 2 + Math.min(a, b) ** 2 ? Math.min(a, b) : Math.abs(Math.asin(clamp(y, -1, 1))); if (d < best) { best = d; line[0] = d * km; line[1] = y; line[2] = d === Math.min(a, b) ? 1 : 0; } }
    // toward its two ends it dies away
    const A = q.seg[0].a, Z = q.seg[q.seg.length - 1].b, e = Math.min(Math.acos(clamp(dot(v, A), -1, 1)), Math.acos(clamp(dot(v, Z), -1, 1))) * km; line[2] = ease(0, Math.min(q.wide * 1.5, q.seg[0].long * km * 0.6), e); return line;
  }
  let glow = 0, name = '', flat = 0, best = 0; const say = (q, w) => { if (w > best) { best = w; name = q.name; } };
  function mark(q, h, rough) {
    const c = dot(v, q.c); if (c < q.near) return h; const d = Math.acos(clamp(c, -1, 1)) * km;
    if (q.k === 'crater') { const r = d / (q.d / 2) * (1 + 0.10 * n3(q.d * 0.16, 1) + 0.12 * n3(q.d * 0.5, 2)), b = bowlAt(r, q.deep, q.rim, q.peak); if (r < 1.02) say(q, 2 - r); flat = Math.max(flat, 0.75 * (1 - ease(0.5, 0.7, r)) * ease(0.2, 0.3, r)); rough[0] = Math.max(rough[0], 0.85 * ease(0.62, 0.8, r) * (1 - ease(1.05, 1.5, r))); return h * (r < 1 ? 0.25 + 0.75 * ease(0.6, 1, r) : 1) + b; }
    if (q.k === 'rings') { const r = d + 5 * n3(40, 3), out = q.d / 2, k = 1 - ease(out * 0.75, out, r); if (r < out) say(q, 1.5 - r / out); if (r < q.from) return h * 0.5 - q.deep * (1 - ease(q.from * 0.8, q.from, r)); const p = (r - q.from) / q.step, f = p - Math.floor(p), up = f < 0.16 ? ease(0, 0.16, f) : 1 - ease(0.16, 0.62, f); rough[0] = Math.max(rough[0], 0.5 * up * k); return h + q.high * k * (up - 0.35) * (0.5 + 1.1 * (n3(90, 4) + 0.5)); }
    if (q.k === 'mount') {
      const w = q.d / 2, r = d / w * (1 + (q.rough ? 0.55 : 0.14) * n3(q.d * 0.35, 5)); if (r >= 1.45) return h; if (r < 1.1) say(q, 2 - r); let u = clamp(1 - r / 1.1, 0, 1), up = q.rough ? u ** 0.8 : u * u * (3 - 2 * u); if (q.rough) { up *= 1 + 0.5 * n3(q.d * 0.09, 6) + 0.3 * n3(q.d * 0.03, 7); rough[0] = Math.max(rough[0], 0.95 * ease(0, 0.12, u)); } else rough[0] = Math.max(rough[0], 0.35 * ease(0, 0.2, u));
      if (q.lean) up *= 0.75 + 0.5 * ease(-0.25, 0.35, dot(v, to(0, q.at[1] + 90)) * km / w);
      let y = h + q.high * up; if (q.moat) y -= q.moat * ease(1.4, 1.05, r) * ease(0.75, 1.0, r); if (q.pit) { const p = d / (q.pit[0] / 2) * (1 + 0.2 * n3(q.pit[0] * 0.5, 8)); if (p < 1.15) { y -= q.pit[1] * (1 - ease(0.62, 1.05, p)); rough[0] = Math.max(rough[0], 0.8 * ease(0.5, 0.8, p)); } } return y;
    }
    if (q.k === 'plateau') { const r = d / (q.d / 2) * (1 + 0.4 * n3(q.d * 0.3, 5)); if (r < 1) say(q, 1 - r / 2); return h + q.high * (1 - ease(0.78, 1.05, r)); }
    if (q.k === 'caldera') { const w = q.d / 2, r = d / w * (1 + 0.3 * n3(q.d * 0.45, 5) + 0.12 * n3(q.d * 0.12, 6)); if (r >= 1.3) return h; if (r < 1.1) say(q, 2 - r); const down = 1 - ease(1, 1 + Math.min(0.25, 2.2 / w), r), isle = q.isle ? ease(q.isle, q.isle - 0.05, r + 0.25 * n3(q.d * 0.2, 9)) : 0; glow = Math.max(glow, q.glow * down * (1 - isle) * (0.42 + 0.58 * ease(0.62, 0.98, r)) * (r < 1 ? 1 : 0)); flat = Math.max(flat, down); return h * (1 - down) + down * (isle * 260 - q.deep) ; }
    if (q.k === 'corona') { const e = Math.max(Math.abs(dot(v, to(0, q.at[1] + 90))), 0) * km, y = Math.sqrt(Math.max(0, d * d - e * e)), m = q.square ? Math.max(e, y) * 0.82 + d * 0.22 : d * (0.9 + 0.2 * Math.abs(e) / Math.max(d, 1)), w = q.d / 2, k = 1 - ease(w * 0.88, w, m + 6 * n3(40, 3)); if (k <= 0) return h; say(q, 1.4 - m / w); const f = (m + 1.6 * n3(14, 4)) / q.step, s = f - Math.floor(f), up = s < 0.7 ? s / 0.7 : (1 - s) / 0.3; rough[0] = Math.max(rough[0], 0.45 * k * (1 - ease(0.7, 1, up))); return h * (1 - 0.8 * k) + k * (q.high * (up - 0.5) * ease(w * 0.12, w * 0.35, m) - 700); }
    if (q.k === 'plain') {          // ice that flows, so it lies level; where it is warmed from under, it turns over in cells with a furrow between them
      const w = q.d / 2, r = d / w * (1 + 0.42 * n3(w * 0.9, 5) + 0.16 * n3(w * 0.2, 6)), k = 1 - ease(0.92, 1.0, r); if (k <= 0) return h; say(q, 1.5 - r); flat = Math.max(flat, k); let y = -q.deep; if (q.cells) y += 45 - 110 * ease(0.86, 1, cellEdge(q.cells)); return h + (y - h) * k; }
    if (q.k === 'blocks') { const w = q.d / 2, r = d / w * (1 + 0.5 * n3(q.d * 0.4, 5)), k = 1 - ease(0.55, 1, r); if (k <= 0) return h; say(q, 1.6 - r); const e = cellEdge(17), u = ease(0.95, 0.55, e), top = 0.25 + 0.75 * cellSaid; rough[0] = Math.max(rough[0], 0.9 * k); return h + k * q.high * u * top * (0.85 + 0.5 * n3(6, 6)); }
    if (q.k === 'lake') { const w = q.d / 2, r = d / w * (1 + 1.15 * n3(w * 0.75, q.seed) + 0.6 * n3(w * 0.22, q.seed + 1) + 0.25 * n3(w * 0.07, q.seed + 2)), t = ease(1.25, 0.55, r); if (r < 1.02) say(q, 2 - r); return h * (1 - ease(1.3, 0.95, r)) + ease(1.3, 0.95, r) * (90 * ease(0.88, 1.3, r) - q.deep * t * ease(0.93, 0.6, r) - 6 * ease(0.95, 0.85, r)); }
    // the lines: a chasm (a ridge, where it is deep upward), a cliff
    const o = off(q), w = q.wide / 2;
    if (q.k === 'cliff') { const x = o[0] * Math.sign(o[1]) + 0.8 * w * 2 * n3(q.wide * 2.2, 5) + 0.3 * w * n3(q.wide * 0.4, 6), t = clamp((x + w) / (2 * w), 0, 1), k = o[2] * (1 - ease(w, q.far, Math.abs(x))); if (Math.abs(x) < q.far * 0.5) say(q, 1.4); rough[0] = Math.max(rough[0], 0.9 * k * (t > 0 && t < 1 ? 1 : 0)); return h + q.high * k * (t < 0.12 ? t * 0.8 : t > 0.88 ? 1 - (1 - t) * 0.8 : 0.096 + (t - 0.12) * 1.0632) - (x < 0 ? 0 : 0) - q.high * 0.35 * k; }
    const x = o[0] * (1 + 0.45 * n3(q.wide * 0.8, 5) + 0.2 * n3(q.wide * 0.2, 6)), r = x / w; if (r >= 2) return h; if (r < 1.1) say(q, 1.5 - r / 2); const edge = q.deep < 0 ? 0.12 : 0.55, cut = 1 - ease(edge, 1, r); let y = q.deep * cut; if (q.broken) y *= 1 - q.broken + 2 * q.broken * clamp(n3(q.wide * 0.9, 7) + 0.6, 0, 1) + 0.22 * n3(3, 8); if (q.deep > 0 && q.wide > 15) y -= 0.22 * q.deep * clamp(1 - Math.abs(r - 0.28) / 0.14, 0, 1);
    rough[0] = Math.max(rough[0], 0.85 * o[2] * ease(edge * 0.8, edge + 0.15, r) * (1 - ease(1, 1.4, r))); if (q.vent) glowIce = Math.max(glowIce, o[2] * (1 - ease(0.1, 0.9, r))); return h - o[2] * (y - q.rim * ease(0.95, 1.12, r) * (1 - ease(1.12, 2, r)));
  }
  // the edges of a skin of cells w km wide: 0 in the middle of one .. 1 on the line between two; cellSaid: that cell's own number
  let cellSaid = 0, glowIce = 0;
  function cellEdge(w) {
    const x = v[0] * km / w + seed, y = v[1] * km / w, z = v[2] * km / w, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let a = 9, b = 9;
    for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) { const h = cellHash(i + p, j + q, k + r), d = Math.hypot(i + p + 0.15 + 0.7 * h[0] - x, j + q + 0.15 + 0.7 * h[1] - y, k + r + 0.15 + 0.7 * h[2] - z); if (d < a) { b = a; a = d; cellSaid = h[3]; } else if (d < b) b = d; }
    return clamp(1 - (b - a) * 2, 0, 1);
  }
  const ch = [0, 0, 0, 0], cellHash = (i, j, k) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1440662683) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 15; ch[0] = (h & 255) / 255; ch[1] = (h >>> 8 & 255) / 255; ch[2] = (h >>> 16 & 255) / 255; ch[3] = (h >>> 24) / 255; return ch; };
  // a world's own manner
  const WAYS = {
    // twin ridges with a furrow between them, long and crossing one another, over ice broken and frozen again
    europa(rough) { let h = 0; for (let k = 0; k < 4; k++) { const w = [210, 120, 65, 34][k], x = Math.abs(n3(w, 10 + k) + 0.10 * n3(w * 0.12, 14 + k)) * w * 0.9, a = [1.9, 1.5, 1.1, 0.7][k]; if (x < a * 2.2) { const p = x / a; h += [260, 210, 150, 90][k] * (ease(0.12, 0.6, p) - ease(0.9, 2.1, p) - 0.35 * (1 - ease(0, 0.3, p))); rough[0] = Math.max(rough[0], 0.5 * (1 - ease(1, 2, p))); } } const c = ease(0.06, 0.16, n3(260, 20)); if (c > 0) { const e = cellEdge(7); h = h * (1 - 0.8 * c) + c * (cellSaid * 260 - 130) * ease(0.96, 0.8, e); rough[0] = Math.max(rough[0], 0.6 * c); } return h; },
    // two grounds: the old, dark and cratered; and the bright, ploughed in long grooves
    ganymede(rough) { const g = ease(-0.05, 0.03, n3(620, 10)); if (g <= 0) return 220 * n3(60, 13); let h = 0; const e = cellEdge(240), t = cellSaid * 6.283, ax = [Math.cos(t), Math.sin(t) * 0.8, Math.sin(t * 2.3)], x = dot(v, ax) * km / Math.hypot(...ax) + 9 * n3(70, 11); h += 330 * Math.sin(x / 9 * 6.2832) + 130 * Math.sin(x / 3.7 * 6.2832 + 1); h *= ease(1, 0.9, e) * (0.6 + 0.8 * (n3(120, 12) + 0.5)); rough[0] = Math.max(rough[0], 0.35 * g); return g * (h - 350) + (1 - g) * 220 * n3(60, 13); },
    // smooth plains of frost and lava, tables with steep sides, and small calderas, many of them hot
    io() { const e = ease(0.10, 0.125, n3(170, 10)); let h = 650 * e + 260 * ease(0.16, 0.18, n3(90, 11)); const c = cellEdge(210); if (cellSaid > 0.45) { const r = (1 - c); void r; } return h; },
    // the melon's skin: hollows thirty and forty km wide, each with a ridge about it; in the east it is smoother
    triton(rough) { const k = ease(0.10, -0.10, v[1] - 0.15 + 0.3 * n3(700, 10)), e = cellEdge(38); rough[0] = Math.max(rough[0], 0.35 * k); return k * (420 * ease(0.62, 0.96, e) - 210 + 90 * n3(8, 11)) + (1 - k) * 160 * n3(60, 12); },
    // sand of tar and ice: long dunes about its middle, running east, a hundred metres high and two or three km apart; rivers cut the high ground
    titan(rough) { const la = Math.asin(clamp(v[2], -1, 1)) / D, sand = ease(30, 22, Math.abs(la)) * ease(-0.12, 0.02, n3(900, 10)); let h = 200; const run = la * D * km + 1.3 * n3(16, 11) + 5 * n3(90, 12), f = run / 2.7, s = f - Math.floor(f); h += sand * 95 * (s < 0.6 ? s / 0.6 : (1 - s) / 0.4) ** 1.3; const r1 = Math.abs(n3(60, 13) + 0.2 * n3(9, 14)); h += (1 - sand) * (160 * n3(120, 15) + 90 * n3(25, 16) - 85 * (1 - ease(0.004, 0.03, r1))); rough[0] = Math.max(rough[0], (1 - sand) * 0.35); dune = sand; return h; },
    // most of the north and the far side old and cratered, the rest ploughed and split
    enceladus(rough) { const la = Math.asin(clamp(v[2], -1, 1)) / D, g = clamp(ease(35, -20, la + 40 * n3(160, 10)), 0, 1); let h = 0; for (let k = 0; k < 3; k++) { const w = [60, 26, 11][k]; h -= [420, 260, 120][k] * (1 - ease(0, [0.05, 0.06, 0.08][k], Math.abs(n3(w, 11 + k)))); } rough[0] = Math.max(rough[0], 0.45 * g); const s = ease(-64, -70, la); return g * (h + 140 * n3(5, 15)) - 500 * s; },
    pluto(rough) { const w = Math.asin(clamp(v[2], -1, 1)) / D; rough[0] = Math.max(rough[0], 0.25); return 420 * n3(70, 11) + (Math.abs(w) < 35 ? 260 * ease(-0.05, 0.1, n3(240, 12)) : 0); },
    charon() { const la = v[2] + 0.12 * n3(200, 10); return 1000 * ease(-0.06, 0.10, la) - 500 + 700 * n3(110, 11) * ease(-0.06, 0.1, la); },
    // plains of lava with wrinkles across them, and here and there old high ground folded two ways
    venus(rough) { const t = ease(0.11, 0.17, n3(1500, 10)); let h = 60 * (1 - ease(0, 0.05, Math.abs(n3(24, 11)))); if (t > 0) { h = h * (1 - t) + t * (1100 + 420 * Math.sin((v[0] - v[1]) * km / 14 + 3 * n3(40, 12)) * 0.6 + 380 * Math.sin((v[2] + v[0] * 0.4) * km / 9 + 3 * n3(30, 13)) * 0.6); rough[0] = Math.max(rough[0], 0.7 * t); } return h; },
  };
  let dune = 0; const way = WAYS[id], rough = [0], pats = id === 'io' ? 190 : 0;
  function survey(lat, lon) {
    const c = Math.cos(lat * D); v[0] = c * Math.cos(lon * D); v[1] = c * Math.sin(lon * D); v[2] = Math.sin(lat * D); glow = glowIce = flat = best = dune = 0; name = '';
    const w = km * 0.8; rough[0] = B.broken + 0.5 * Math.max(0, n3(km * 0.13, 30)); let h = (n3(w, 31) * 2 + n3(w * 0.37, 32) + n3(w * 0.15, 33) * 0.5) * B.land; if (way) h += way(rough);
    // (Io's lesser calderas: where two of a skin of points lie, one in three is open)
    if (pats) { const e = cellNear(pats); if (e < 26 && cellSaid > 0.5) { const R0 = 8 + 18 * (cellSaid - 0.5) * 2, r = e / R0 * (1 + 0.5 * n3(20, 21)), dn = 1 - ease(0.95, 1.1, r); h -= dn * (500 + 500 * cellSaid); flat = Math.max(flat, dn); if (cellSaid > 0.72) glow = Math.max(glow, dn * (0.35 + 0.5 * cellSaid) * ease(0.3, 0.95, r)); } }
    for (const q of marks) h = mark(q, h, rough);
    out[0] = h; out[1] = clamp(rough[0], 0, 1) * (1 - 0.95 * flat); return out;
  }
  // how far (km) the nearest of a scatter of points is, one to every w km
  function cellNear(w) { const x = v[0] * km / w + seed, y = v[1] * km / w, z = v[2] * km / w, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let a = 9, s = 0; for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) { const h = cellHash(i + p, j + q, k + r), d = Math.hypot(i + p + 0.15 + 0.7 * h[0] - x, j + q + 0.15 + 0.7 * h[1] - y, k + r + 0.15 + 0.7 * h[2] - z); if (d < a) { a = d; s = h[3]; } } cellSaid = s; return a * w; }
  S = { survey, px: Math.min(9000, B.R / 40), wide: Math.min(60000, B.R / 5), name: (lat, lon) => { survey(lat, lon); return name; }, /** after survey(): how it glows, how new its ice, how much of it is sand, how level */ told: () => [glow, glowIce, dune, flat] };
  shapes.set(id, S); return S;
}

/** a world's ground, as recipe.mjs answers, by the shape above; tone(lat, lon, up, slope, col): what the pictures do not show of its colour -> how it glows */
export function moonRecipe(id) {
  const B = WORLDS[id], S = shapeOf(id), C = createRecipe(id, S), fine = C.fine;
  // level ground stays level: what lies finer on it is less
  C.fine = (lat, lon, s, broken, h) => { const f = fine(lat, lon, s, broken); if (B.sea) { const up = h ?? S.survey(lat, lon)[0], most = Math.abs(up) * 0.85 + 0.25; f[0] = most * Math.tanh(f[0] / most); } else { S.survey(lat, lon); const t = S.told(); if (t[3] > 0) f[0] *= 1 - 0.8 * t[3]; } return f; };
  C.height = (lat, lon, s = 4) => { const q = S.survey(lat, lon), h = q[0], b = q[1]; return h + C.fine(lat, lon, s, b, h)[0]; };
  C.tone = (lat, lon, up, slope, col) => {
    S.survey(lat, lon); const [glow, ice, sand] = S.told();
    if (B.col) { const k = B.sand && sand ? sand : 0; for (let i = 0; i < 3; i++) col[i] = B.col[i] + (k ? (B.sand[i] - B.col[i]) * k : 0); if (B.high && up > B.snow) { const s = ease(B.snow, B.snow + 700, up); for (let i = 0; i < 3; i++) col[i] += (0.5 - col[i]) * s * 0.6; } if (B.sea && up < 4) { const w = ease(4, 0, up); for (let i = 0; i < 3; i++) col[i] *= 1 - 0.45 * w; } }
    if (ice > 0) { col[0] *= 1 - 0.30 * ice; col[1] *= 1 - 0.08 * ice; }          // the newest ice is blue
    if (glow > 0) for (let i = 0; i < 3; i++) col[i] *= 1 - 0.85 * Math.min(1, glow * 1.6);
    return glow;
  };
  C.name = S.name; return C;
}
