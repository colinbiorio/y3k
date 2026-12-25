// ships/ark.js — THE ARK, DRAWN (three.js), from ../ships.js's numbers: an exploring ship eighty metres long. Made again on
// 24 Dec 2026: a long spine of plated drums and bare machinery turn about, a walk with rails along its crest, tanks and
// docking ports on its sides; round its middle, on four spokes from a hub, the ring habitat, turning once a minute: its
// outside plated, a window set deep in every bay, the rest glass in ribs over a garden with a path through it and trees that
// all grow toward the spine; two radiators of slats behind it, their lights red to the left and green to the right; a
// faceted prow, and on it the observatory dome with the helm inside and a telescope; a star of fins; at the stern four
// plasma engines in a cross, each in its own nacelle.
//
// Its frame is the ship's: its middle at the origin, +Z ahead (the prow), +X its left.
import * as THREE from 'three';
import { ARK as S } from '../ships.js';
import { jetPivot, aimJets } from './jets.js';
import { createGear } from './gear.js';
import { GEAR } from '../ships.js';
import { shipKit, helm } from './hull.js';
import { STUFF, part } from './forge.js';
import { FINS } from './looks.js';

const { plate: PLATE, second: SECOND, trim: TRIM, frame: FRAME, lamp: LAMP, own: OWN } = STUFF;
const RG = S.ring, DM = S.dome, EN = S.engines, TAU = 2 * Math.PI, WOOD = [0.24, 0.135, 0.07];
// a ring of n corners about the ship's length, a flat to the top; [x, y] squeezed by sx, sy
const round = (n, r, z, { sx = 1, sy = 1, y = 0 } = {}) => Array.from({ length: n }, (_, k) => { const a = ((k + 0.5) / n) * TAU + Math.PI / 2; return [r * sx * Math.cos(a), y + r * sy * Math.sin(a), z]; });

export function createArkArt({ lite = false, look = null } = {}) {
  const K = shipKit('ark', S, { lite, look, unit: 0.3, seed: 41, size: { grain: 11, seam: 1.15, pane: 0.62 }, half: [14, 14, 40] }), { body, mesh } = K, fin = FINS[K.look.fins], ringG = new THREE.Group(), F = K.forge();
  body.add(ringG);
  // ---- the spine, from the stern to the prow in drums
  const R = S.spine, N = 12, drum = [];   // [z0, z1, what it is]
  for (let z = -31, k = 0; z < 24.9; z += 4, k++) drum.push([z, z + 4, ['plates', 'waist', 'plates', 'rooms', 'waist', 'plates', 'hub', 'plates', 'rooms', 'waist', 'plates', 'rooms', 'waist', 'plates'][k]]);
  for (const [z0, z1, what] of drum) {
    if (what === 'waist') {
      F.loft([round(N, R * 0.8, z0), round(N, R * 0.8, z1)], (q) => F.works(q, { many: 7, high: 0.42 }), { closed: true });
      for (let k = 0; k < 8; k++) { const a = ((k + 0.5) / 8) * TAU, x = R * 0.93 * Math.cos(a), y = R * 0.93 * Math.sin(a); if (y < R * 0.8) F.bar([x, y, z0], [x, y, z1], 0.1, 0.1, { n: 6, stuff: k % 2 ? TRIM : FRAME, ends: false }); }
    } else F.loft([round(N, R, z0 + 0.12), round(N, R, z1 - 0.12)], (q, i, j) => {
      if (what === 'rooms' && j !== 0 && j !== N - 1 && j % 6 !== 5 && Math.abs(j - N / 2) > 1) for (const [a, b] of [[0, 0.5], [0.5, 1]]) F.window(part(q, a, b, 0, 1), { frame: 0.34, cut: 0.2, depth: 0.32 });
      else F.panels(q, { size: 2.6, rise: 0.11, seconds: 0.2 });
    }, { closed: true });
    F.turned([[R + 0.13, z1 + 0.13], [R + 0.13, z1 - 0.13], [R * 0.78, z1 - 0.15]], { n: 24, stuff: TRIM, smooth: false, edge: 0.8 }); F.turned([[R * 0.78, z1 + 0.15], [R + 0.13, z1 + 0.13]], { n: 24, stuff: TRIM, edge: 0.8 });
  }
  // the walk along its crest, and its rails
  for (const [a, b] of [[-30.5, -6.6], [-1.4, 25.4]]) {
    const n = Math.round((b - a) / 2.4);
    for (let k = 0; k < n; k++) { const z0 = a + ((b - a) * k) / n, z1 = a + ((b - a) * (k + 1)) / n; F.box([-0.8, R - 0.2, z0], [0.8, R - 0.03, z1], { stuff: SECOND, skip: 'bottom' }); for (const x of [-0.95, 0.95]) F.bar([x, R - 0.3, z0], [x, R + 0.85, z0], 0.035, 0.03, { n: 4, stuff: FRAME, ends: false }); }
    for (const x of [-0.95, 0.95]) for (const h of [0.45, 0.88]) F.bar([x, R + h, a], [x, R + h, b], 0.035, 0.035, { n: 4, stuff: TRIM });
  }
  F.both(() => {
    // tanks behind the ring, docking ports before it, pods along the fore part
    for (const y of [1.55, -0.15, -1.85]) { const x = Math.sqrt(3.45 ** 2 - y * y); F.turned([[0.01, -8.0], [0.5, -8.15], [0.86, -8.6], [0.95, -9.1], [0.95, -12.3], [0.86, -12.8], [0.5, -13.25], [0.01, -13.4]], { at: [x, y, 0], n: 14, stuff: PLATE }); for (const z of [-9.3, -12.1]) F.turned([[0.95, z + 0.12], [1.01, z + 0.1], [1.01, z - 0.1], [0.95, z - 0.12]], { at: [x, y, 0], n: 14, stuff: TRIM, edge: 0.7 }); }
    for (const z of [5, 17]) { F.bar([R - 0.3, 0, z], [R + 0.75, 0, z], 1.05, 0.95, { n: 12, stuff: PLATE }); F.bar([R + 0.7, 0, z], [R + 0.95, 0, z], 1.05, 1.05, { n: 12, stuff: TRIM, edge: 0.8 }); F.bar([R + 0.9, 0, z], [R + 0.98, 0, z], 0.72, 0.72, { n: 12, stuff: FRAME }); F.box([R + 0.55, 1.12, z - 0.25], [R + 0.8, 1.26, z + 0.25], { stuff: LAMP }); }
    for (const z of [8, 11.4]) F.box([R * 0.86, -1.7, z], [R + 1.15, -0.1, z + 2.9], { plated: true, rise: 0.1, stuff: z > 10 ? SECOND : PLATE });
    // the radiators: a spar out from the spine, slats between bright ribs, swept as its fins are
    const x0 = R + 0.1, x1 = R + 5.1, sw = 3.4 * fin.sweep, z0 = -14, ln = 11.5, n = 6, ht = 0.14;
    for (let k = 0; k < n; k++) {
      const a = z0 - (ln * k) / n, b = z0 - (ln * (k + 1)) / n, q = [[x0, ht, a], [x1, ht, a - sw], [x1, ht, b - sw], [x0, ht, b]];
      F.vent(q, { slats: 7, along: false, frame: 0.16, depth: 0.2, rise: 0.08, slat: k % 2 ? SECOND : FRAME }); F.vent([q[1], q[0], q[3], q[2]].map(([x, , z]) => [x, -ht, z]), { slats: 7, frame: 0.16, depth: 0.2, rise: 0.08 });
      F.bar([x0 - 0.3, 0, a], [x1 + 0.05, 0, a - sw], 0.2, 0.15, { n: 4, stuff: TRIM });
    }
    F.bar([x0 - 0.3, 0, z0 - ln], [x1 + 0.05, 0, z0 - ln - sw], 0.2, 0.15, { n: 4, stuff: TRIM }); F.bar([x1, 0, z0 - sw + 0.6], [x1, 0, z0 - ln - sw - 0.6], 0.24, 0.24, { n: 6, stuff: PLATE }); F.box([x1 - 0.16, -0.16, z0 - sw + 0.6], [x1 + 0.16, 0.16, z0 - sw + 0.95], { stuff: LAMP });
    // the star of fins at the stern, between the engines
    for (const up of [1, -1]) for (let k = 0; k < (fin.twin ? 2 : 1); k++) {
      const a = Math.PI / 4 * up, c = Math.cos(a), s = Math.sin(a), z = -24.6 + k * 5, l = 3.2 + 4.2 * fin.len - k * 1.2, ch = 5 * fin.chord * (fin.twin ? 0.75 : 1);
      F.blade({ root: [[c * R * 0.9, s * R * 0.9, z], [c * R * 0.9, s * R * 0.9, z - ch]], tip: [[c * (R + l), s * (R + l) + (fin.rise - 0.3) * up * 0.8, z - 6.5 * fin.sweep], [c * (R + l), s * (R + l) + (fin.rise - 0.3) * up * 0.8, z - 6.5 * fin.sweep - ch * 0.3]], thick: 0.55, tipThick: 0.08, side: [-s, c, 0], strips: 6, rise: 0.08, inlay: 1 });
    }
  });
  // ---- the stern: a dish of machinery the engines stand round
  F.loft([round(N, R, -31), round(N, R * 0.93, -32.2), round(N, R * 0.6, -32.9)], (q, i) => (i ? F.works(q, { many: 6, high: 0.4 }) : F.plate(q, { rise: 0.1 })), { closed: true, from: () => [0, 0, -30] });
  F.turned([[R * 0.62, -32.7], [R * 0.62, -33.3], [R * 0.4, -33.3], [R * 0.36, -32.8], [0.01, -32.8]], { n: 24, stuff: TRIM, smooth: false, edge: 0.6 });
  // ---- the prow: facets drawn out to a low chin, a band of windows round it, and on it the observatory
  const prow = [[24.9, 2.6, 1], [26, 3.35, 0.96], [28.6, 3.5, 0.92], [31, 2.95, 0.86], [32.8, 1.95, 0.8], [33.9, 0.7, 0.8]].map(([z, r, sy], i) => round(16, r, z, { sx: 1.04, sy, y: [0, -0.05, -0.15, -0.35, -0.6, -0.8][i] }));
  F.loft(prow, (q, i, j) => {
    const side = j >= 3 && j <= 4 || j >= 11 && j <= 12;
    if (side && i >= 1 && i <= 3) { for (const [a, b] of [[0, 0.5], [0.5, 1]]) F.window(part(q, a, b, 0, 1), { frame: 0.24, cut: 0.2, depth: 0.32 }); return; }
    F.panels(q, { size: 2.4, rise: 0.12, stuff: j > 5 && j < 10 ? SECOND : PLATE, seconds: 0.1 });
  }, { closed: true });
  F.turned([[0.01, 34.25], [0.42, 34.1], [0.62, 33.8], [0.62, 33.6]], { at: [0, -0.8, 0], n: 16, stuff: TRIM });
  for (const x of [-1, 1]) F.bar([x * 0.9, -1.6, 32.6], [x * 0.55, -1.9, 37.2], 0.07, 0.02, { n: 6, stuff: TRIM });
  const [dx, dy, dz] = DM.at, n = 16, dome = (e, r = DM.r) => Array.from({ length: n }, (_, k) => { const a = ((k + 0.5) / n) * TAU; return [dx + r * Math.cos(e) * Math.cos(a), dy + r * Math.sin(e), dz + r * Math.cos(e) * Math.sin(a)]; });
  { const at = (r, y) => dome(0, r).map((p) => [p[0], y, p[2]]);
    F.loft([at(3.15, dy - 1.9), at(3.0, dy - 0.32)], (q, i, j) => (j % 4 === 1 ? F.vent(q, { slats: 4 }) : F.plate(q, { rise: 0.1, stuff: SECOND })), { closed: true });
    F.loft([at(3.12, dy - 0.32), at(3.12, dy - 0.02), at(2.76, dy + 0.08)], (q) => F.quad(q, TRIM, [0.9, 0.9, 0.9, 0.9]), { closed: true, from: () => [dx, dy - 1, dz] });
    F.tinted(WOOD, () => { for (let k = 0; k < 9; k++) { const a = -2.75 + (5.5 * k) / 9, b = -2.75 + (5.5 * (k + 1)) / 9, h = (x) => Math.sqrt(Math.max(0.05, 2.78 ** 2 - x * x)); F.plate([[a, dy - 0.03, dz + h(a)], [b, dy - 0.03, dz + h(b)], [b, dy - 0.03, dz - h(b)], [a, dy - 0.03, dz - h(a)]], { stuff: OWN, rise: 0.03, gap: 0.012, bevel: 0.012, wear: 0.08 }); } });
    // its ribs, and its glass in facets between them
    const es = [0.03, 0.42, 0.82, 1.2], rows = es.map((e) => dome(e)); for (let i = 0; i < 3; i++) for (let k = 0; k < n; k++) { if (k % 2 === 0) F.bar(rows[i][k], rows[i + 1][k], 0.055, 0.05, { n: 6, stuff: TRIM, ends: false }); F.bar(rows[i + 1][k], rows[i + 1][(k + 1) % n], 0.045, 0.045, { n: 4, stuff: TRIM, ends: false }); }
    F.bar([dx, dy + 2.62, dz], [dx, dy + 2.8, dz], 1.06, 0.7, { n: 16, stuff: PLATE }); F.bar([dx, dy + 2.8, dz], [dx, dy + 4.6, dz], 0.06, 0.02, { n: 6, stuff: TRIM });
    const G = K.forge(); G.loft(rows, (q) => G.quad(q, 0), { closed: true, from: () => [dx, dy, dz] }); const g = mesh(G.geometry({ shade: 0 }), K.clear([0.75, 0.88, 0.95], 0.17)); g.renderOrder = 3; }
  helm(K, F, S.seat, dy);
  { const f = [-1.55, dy, dz - 0.5]; for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; F.bar([f[0] + 0.42 * Math.cos(a), dy, f[2] + 0.42 * Math.sin(a)], [f[0], dy + 0.8, f[2]], 0.025, 0.025, { n: 4, stuff: FRAME }); }
    F.bar([f[0] - 0.1, dy + 0.62, f[2] - 0.5], [f[0] + 0.05, dy + 1.45, f[2] + 0.45], 0.09, 0.12, { n: 12, stuff: TRIM }); F.bar([f[0] + 0.05, dy + 1.45, f[2] + 0.45], [f[0] + 0.1, dy + 1.72, f[2] + 0.75], 0.15, 0.16, { n: 12, stuff: PLATE }); }
  // a mast behind the prow with its dish, and the hub's two collars, which stand still as the ring turns between them
  F.bar([0, -2.3, 14], [0, -5.6, 14], 0.16, 0.09, { n: 6, stuff: TRIM }); F.turned([[0.01, 0.1], [0.7, 0.25], [1.35, 0.75], [1.4, 0.7], [0.75, 0.12], [0.01, -0.06]], { at: [0, -5.7, 14], n: 20, stuff: SECOND });
  for (const e of [-1, 1]) F.turned([[R, RG.z + e * 2.9 + 0.35], [3.3, RG.z + e * 2.75 + 0.3], [3.55, RG.z + e * 2.5 + 0.2], [3.55, RG.z + e * 2.5 - 0.2], [3.3, RG.z + e * 2.75 - 0.3], [R, RG.z + e * 2.9 - 0.35]], { n: 32, stuff: TRIM, edge: 0.5 });
  // ---- the four engines: a nacelle on a pylon each, a dark intake before, its nozzle behind
  const jets = [];
  for (const [ux, uy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const cx = ux * EN.off, cy = uy * EN.off, ring = (z, r) => round(10, r, z).map(([x, y]) => [x + cx, y + cy, z]);
    F.loft([[EN.z1, 0.98], [EN.z1 - 1.2, 1.12], [EN.z1 - 4.6, 1.12], [EN.z0 + 0.7, 1.05], [EN.z0, 0.84]].map(([z, r]) => ring(z, EN.r * r)), (q, i, j) => (i === 1 && j % 5 === 2 ? F.vent(q, { slats: 9, along: true }) : i === 3 ? F.plate(q, { stuff: FRAME, rise: 0.05 }) : F.panels(q, { size: 2.6, rise: 0.09, stuff: i === 2 ? SECOND : PLATE })), { closed: true, from: () => [cx, cy, (EN.z0 + EN.z1) / 2] });
    F.turned([[EN.r * 0.98, EN.z1 - 0.1], [EN.r * 1.05, EN.z1 + 0.05], [EN.r * 0.95, EN.z1 + 0.25], [EN.r * 0.8, EN.z1 + 0.05]].reverse(), { at: [cx, cy, 0], n: 28, stuff: TRIM, edge: 0.7 }); F.turned([[0.01, EN.z1 + 0.35], [0.28, EN.z1 - 0.1], [0.4, EN.z1 - 0.7], [EN.r * 0.84, EN.z1 - 0.7]], { at: [cx, cy, 0], n: 20, stuff: FRAME });
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; F.bar([cx + 0.3 * Math.cos(a), cy + 0.3 * Math.sin(a), EN.z1 - 0.3], [cx + EN.r * 0.85 * Math.cos(a), cy + EN.r * 0.85 * Math.sin(a), EN.z1 - 0.2], 0.05, 0.05, { n: 4, stuff: SECOND, ends: false }); }
    F.blade({ root: [[ux * R * 0.8, uy * R * 0.8, -26.2], [ux * R * 0.8, uy * R * 0.8, -31]], tip: [[ux * (EN.off - EN.r * 0.95), uy * (EN.off - EN.r * 0.95), -30], [ux * (EN.off - EN.r * 0.95), uy * (EN.off - EN.r * 0.95), -34.6]], thick: 0.95, tipThick: 0.7, side: [uy, ux, 0], strips: 3, rise: 0.08, under: PLATE });
    const jet = jetPivot(body, cx, cy, EN.z0 - 0.15); jets.push(jet); K.nozzle(jet, EN.r * 0.86, { long: 7 });
  }
  mesh(F.geometry());
  // ---- the ring habitat, drawn in bays round the spine; it turns, and all that is on it with it
  const G = K.forge({ seed: 43 }), bays = lite ? 36 : 48, T = RG.tube, rf = RG.r + 0.55 * T, w = T * Math.sqrt(1 - 0.55 * 0.55);
  const at = (a, r, z) => [r * Math.cos(a), r * Math.sin(a), RG.z + z], tube = (a, d, k = 1) => at(a, RG.r + T * k * Math.cos(d), T * k * Math.sin(d)), th = (k) => (k / bays) * TAU, ds = [-1.32, -0.86, -0.32, 0.32, 0.86, 1.32];
  G.loft(Array.from({ length: bays + 1 }, (_, k) => ds.map((d) => tube(th(k), d))), (q, i, j) => {
    if (j === 2) G.window(q, { frame: 0.3, cut: 0.26, depth: 0.34, rise: 0.12 });
    else if ((j === 1 || j === 3) && i % 12 === 5) G.vent(q, { slats: 6, along: true });
    else G.plate(q, { rise: j === 0 || j === 4 ? 0.07 : 0.13, stuff: (j === 0 || j === 4) !== (i % 12 < 2) ? SECOND : PLATE });
  }, { from: (i) => at(th(i + 0.5), RG.r, 0) });
  const GREEN = [[0.1, 0.2, 0.05], [0.13, 0.25, 0.07], [0.08, 0.17, 0.05]], glassD = [1.32, 1.85, 2.45, Math.PI, 2 * Math.PI - 2.45, 2 * Math.PI - 1.85, 2 * Math.PI - 1.32];
  const pane = K.forge({ seed: 47 });
  for (let k = 0; k < bays; k++) {
    const a = th(k), b = th(k + 1), inn = (z0, z1, r = rf) => [at(b, r, z0), at(a, r, z0), at(a, r, z1), at(b, r, z1)];
    // the garden: grass either side of a path, a bed of flowers here and there, a kerb
    const face = (q, st) => { const n = [q[0][0] + q[2][0], q[0][1] + q[2][1]]; const m = [(q[1][1] - q[0][1]) * (q[2][2] - q[0][2]) - (q[1][2] - q[0][2]) * (q[2][1] - q[0][1]), (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2])]; G.quad(m[0] * n[0] + m[1] * n[1] > 0 ? [q[1], q[0], q[3], q[2]] : q, st); };
    G.tinted([0.42, 0.34, 0.23], () => face(inn(-0.36, 0.36), OWN));
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const z0 = 0.36 + (w - 0.36) * (i / 2), z1 = 0.36 + (w - 0.36) * ((i + 1) / 2), c = G.rnd() < 0.16 ? [[0.62, 0.2, 0.3], [0.75, 0.55, 0.12], [0.5, 0.3, 0.62]][Math.floor(G.rnd() * 3)] : GREEN[Math.floor(G.rnd() * 3)]; G.tinted(c, () => face(inn(s * z0, s * z1, rf - 0.02 * G.rnd()), OWN)); }
    // the glass, in facets, and what holds it: a rib every third bay, rails along its two edges
    pane.loft([glassD.map((d) => tube(a, d, 0.99)), glassD.map((d) => tube(b, d, 0.99))], (q) => pane.quad(q, 0), { from: () => at((a + b) / 2, RG.r, 0) });
    if (k % 3 === 0) for (let i = 0; i < 6; i++) G.bar(tube(a, glassD[i], 1), tube(a, glassD[i + 1], 1), k % 12 ? 0.07 : 0.13, k % 12 ? 0.07 : 0.13, { n: 4, stuff: TRIM, ends: false });
    for (const d of [1.32, -1.32]) G.bar(tube(a, d, 1.01), tube(b, d, 1.01), 0.11, 0.11, { n: 6, stuff: TRIM, ends: false }); G.bar(tube(a, Math.PI), tube(b, Math.PI), 0.06, 0.06, { n: 4, stuff: TRIM, ends: false });
  }
  { // the trees, growing toward the spine: cypresses and round trees, either side of the path
    const count = lite ? 30 : 72, plant = (g, a, z, r = rf) => { g.rotateZ(a + Math.PI / 2); g.translate(r * Math.cos(a), r * Math.sin(a), RG.z + z); G.add(g, OWN); };
    for (let k = 0; k < count; k++) {
      const a = (k / count) * TAU + G.rnd() * 0.05, z = (G.rnd() < 0.5 ? -1 : 1) * (0.62 + G.rnd() * (w - 1.1)), h = 1.1 + G.rnd() * 1.1;
      if (G.rnd() < 0.5) G.tinted([0.035, 0.1 + 0.03 * G.rnd(), 0.045], () => { const g = new THREE.ConeGeometry(0.24 + G.rnd() * 0.12, h, 6); g.translate(0, h / 2, 0); plant(g, a, z); });
      else { const r = 0.4 + G.rnd() * 0.24; G.tinted([0.1 + 0.08 * G.rnd(), 0.22 + 0.06 * G.rnd(), 0.05], () => { const g = new THREE.IcosahedronGeometry(r, lite ? 0 : 1); g.translate(0, 0.5 + r * 0.8, 0); plant(g, a, z); }); G.tinted([0.13, 0.08, 0.05], () => { const g = new THREE.CylinderGeometry(0.05, 0.08, 0.6, 5); g.translate(0, 0.3, 0); plant(g, a, z); }); }
    } }
  // the hub, and four spokes, each a girder with a lift in it
  { const hub = (r, z) => round(16, r, RG.z + z); G.loft([hub(3.25, -2), hub(3.75, -1.6), hub(3.75, 1.6), hub(3.25, 2)], (q, i, j) => (i !== 1 ? G.plate(q, { stuff: TRIM, rise: 0.05 }) : j % 4 === 1 ? G.works(q, { many: 6, high: 0.3 }) : j % 4 === 3 ? G.window(q, { frame: 0.36, cut: 0.3 }) : G.plate(q, { rise: 0.12, stuff: j % 2 ? SECOND : PLATE })), { closed: true, from: () => [0, 0, RG.z] });
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + (k * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a), p = (r, u, z) => [c * r - s * u, s * r + c * u, RG.z + z], r0 = 3.6, r1 = RG.r - T * 0.94;
      for (let i = 0; i < 3; i++) { const A = r0 + ((r1 - r0) * i) / 3, B = r0 + ((r1 - r0) * (i + 1)) / 3, sec = (r) => [p(r, -0.42, -0.5), p(r, 0.42, -0.5), p(r, 0.42, 0.5), p(r, -0.42, 0.5)]; G.loft([sec(A), sec(B)], (q, _, j) => (i === 1 && j % 2 === 0 ? G.window(q, { frame: 0.26, cut: 0.16, depth: 0.2, rise: 0.07 }) : G.plate(q, { rise: 0.07, stuff: i === 1 ? SECOND : PLATE })), { closed: true }); }
      for (const [u, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) G.bar(p(r0, u * 0.95, z * 1.1), p(r1 + 0.05, u * 0.55, z * 0.65), 0.07, 0.07, { n: 6, stuff: TRIM });
      G.bar(p(r1 - 0.2, 0, 0), p(r1 + 0.25, 0, 0), 0.8, 1.05, { n: 8, stuff: TRIM });
    } }
  mesh(G.geometry(), K.hull, ringG);
  { const g = mesh(pane.geometry({ shade: 0 }), K.clear([0.75, 0.9, 0.95], 0.13), ringG); g.renderOrder = 3; }
  // ---- by night: lamps along the garden's path (they turn with it), one in the dome; and its lights, red left, green right
  const lamps = []; for (let k = 0, m = lite ? 12 : 24; k < m; k++) lamps.push(K.glow(ringG, at(((k + 0.5) / m) * TAU, rf - 0.7, 0), 1.5, [1, 0.78, 0.48], 0));
  lamps.push(K.glow(body, [dx, dy + 2, dz], 3.6, [1, 0.78, 0.48], 0));
  const lights = [[1, [1, 0.2, 0.15]], [-1, [0.2, 1, 0.35]]].map(([sd, c]) => K.glow(body, [sd * (R + 5.3), 0, -13.2 - 3.4 * fin.sweep], 1.6, c, 0));
  // its landing gear (./gear.js): down when it is slow and low, folded away in flight
  const gear = createGear(body, GEAR.ark, S.keel, K.hull); gear.geos.forEach(K.geo);
  return {
    group: K.group, body, wear: K.wear, within: K.within, look: () => K.look, triangles: F.count + G.count,
    update(s, { t = 0, night = 0 } = {}) {
      K.place(s, t, night);
      gear.update(s.gear ?? 1);
      aimJets(jets, s.jet);                                                // its nozzles point the way it is driven
      ringG.rotation.z = (t * RG.turn) % TAU;                              // the ring turns, once a minute, whoever is aboard
      for (const l of lamps) { l.material.opacity = 0.8 * night; l.visible = night > 0.01; }
      const blink = (t % 1.6) < 0.25 ? 1 : 0.15; for (const l of lights) l.material.opacity = (0.25 + 0.75 * night) * blink;
    },
    dispose: K.dispose,
  };
}
