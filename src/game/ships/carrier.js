// ships/carrier.js — THE CARRIER, DRAWN (three.js), from ../ships.js's numbers: four hundred metres of floating stepped
// temple. Made again on 24 Dec 2026: five terraces, their walls laid out in bays between ribs: storeys of small windows set
// back, plates, vents, machinery, and along the lowest two the hangar mouths, twelve metres deep and lit at the back, with a
// small craft hovering beside each of the lowest's, for scale; the terraces' tops paved, with gardens along them; four slender
// towers with lanterns; two masts on the top terrace with two enormous sails of solar foil, furled up to their yards while it
// waits and let down when someone takes the helm; the helm in a pavilion at the front of the top terrace; a pair of great
// blades at its quarters; astern, a row of five ring engines, and under it eight more that hold it up.
//
// Its frame is the ship's: its middle at the origin, +Z ahead (the prow), +X its left.
import * as THREE from 'three';
import { CARRIER as S } from '../ships.js';
import { jetPivot, aimJets } from './jets.js';
import { createGear } from './gear.js';
import { GEAR } from '../ships.js';
import { shipKit, helm, foil } from './hull.js';
import { STUFF, part, normalOf } from './forge.js';
import { FINS } from './looks.js';

const { plate: PLATE, second: SECOND, trim: TRIM, frame: FRAME, lamp: LAMP, own: OWN, panes: PANES } = STUFF, EN = S.engines, TAU = 2 * Math.PI;
// a terrace's left edge (x, z) from its stern to its prow: a straight side, then the last BOW metres narrowing
const edge = (T, off = 0) => [[T.hw + off, T.z0 - off], [T.hw + off, T.z1 - S.bow], [T.hw * S.bowNarrow + off * 0.6, T.z1 + off]];
const GREENS = [[0.06, 0.13, 0.04], [0.09, 0.17, 0.05], [0.05, 0.11, 0.045]];

export function createCarrierArt({ lite = false, look = null } = {}) {
  const K = shipKit('carrier', S, { lite, look, unit: 1.5, seed: 61, size: { grain: 46, seam: 4.2, pane: 0.85 }, half: [60, 21, 200] }), { body, mesh } = K, fin = FINS[K.look.fins], F = K.forge(), T = S.terraces, top = T[T.length - 1];
  const wall = (a, b, y0, y1) => [[a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], [b[0], y0, b[1]]], up = (q) => (normalOf(q)[1] > 0 ? q : [q[1], q[0], q[3], q[2]]);
  // which of the lowest two's bays are hangars (by the middle of the bay, z)
  const mouth = (i, z) => (i === 0 ? [-140, -80, -20, 40, 100] : i === 1 ? [-110, -50, 10, 70] : []).some((m) => Math.abs(m - z) < 7.4);
  const bay = (q, i, k, n, z, hall) => {
    const p = (a, b) => part(q, a, b, 0, 1);                                   // (a wall's first side goes up it)
    if (hall) {
      F.window(q, { frame: 1.5, cut: 2.6, depth: 12, rise: 0.7, glass: PANES });
      return;
    }
    F.panels(p(0, 0.24), { size: 9, stuff: SECOND, rise: 0.75 });
    const m = p(0.24, 0.84), w = (k * 7 + i * 3) % 6;
    if (w === 1) F.works(m, { many: 12, high: 1.5 });
    else if (w === 4) F.vent(m, { slats: 6, along: false, frame: 0.9, depth: 1.4 });
    else if (w === 5) F.panels(m, { size: 8, rise: 0.6, seconds: 0.15 });
    else F.window(m, { frame: 0.55, cut: 0.35, depth: 1.5, rise: 0.6, glass: PANES });
    F.plate(p(0.84, 1), { rise: 0.9, stuff: PLATE });
  };
  T.forEach((t, i) => {
    const h = t.y1 - t.y0;
    F.both(() => {
      const e = edge(t); let kk = 0;
      for (let s = 0; s < 2; s++) {
        const [a, b] = [e[s], e[s + 1]], long = b[1] - a[1], n = Math.round(long / (s ? 14 : 15)), at = (k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + (long * k) / n];
        for (let k = 0; k < n; k++, kk++) {
          const z = (at(k)[1] + at(k + 1)[1]) / 2; bay(wall(at(k), at(k + 1), t.y0, t.y1), i, kk, n, z, s === 0 && mouth(i, z));
          const r = at(k); F.bar([r[0] + 0.25, t.y0 + 0.1, r[1]], [r[0] + 0.1, t.y1 + 1.1, r[1]], 1.15, 0.7, { n: 4, stuff: k % 2 ? PLATE : SECOND });
          if (k % 2 === 0) F.box([r[0] + 0.7, t.y1 - 2.3, r[1] - 0.35], [r[0] + 1.25, t.y1 - 0.9, r[1] + 0.35], { stuff: LAMP, skip: 'right' });
        }
        F.bar([a[0] + 0.3, t.y1 + 0.35, a[1]], [b[0] + 0.3, t.y1 + 0.35, b[1]], 0.75, 0.75, { n: 4, stuff: TRIM, edge: 0.7 });
        F.bar([a[0] + 0.5, t.y0 + h * 0.23, a[1]], [b[0] + 0.5, t.y0 + h * 0.23, b[1]], 0.32, 0.32, { n: 4, stuff: TRIM });
      }
      // its prow's front (half of it on this side) and its stern's wall
      const f = e[2], half = wall(f, [0, f[1]], t.y0, t.y1); F.panels(part(half, 0, 0.3, 0, 1), { size: 7, stuff: SECOND }); F.window(part(half, 0.3, 0.84, 0, 1), { frame: 0.8, cut: 0.8, depth: 1.6, glass: PANES }); F.plate(part(half, 0.84, 1, 0, 1), { rise: 0.9 });
      const g = e[0], back = [[0, t.y0, g[1]], [0, t.y1, g[1]], [g[0], t.y1, g[1]], [g[0], t.y0, g[1]]], n = Math.round(g[0] / 11);
      for (let k = 0; k < n; k++) { const q = part(back, 0, 1, k / n, (k + 1) / n); if (i === 0) F.works(q, { many: 16, high: 1.8 }); else if (k % 3 === 1) F.vent(q, { slats: 7, frame: 1 }); else F.window(q, { frame: 1, cut: 0.8, depth: 1.5, glass: PANES }); }
      F.bar([0, t.y1 + 0.35, g[1] - 0.2], [g[0] + 0.3, t.y1 + 0.35, g[1] - 0.2], 0.75, 0.75, { n: 4, stuff: TRIM, edge: 0.7 }); F.bar([0, t.y1 + 0.35, f[1] + 0.2], [f[0] + 0.3, t.y1 + 0.35, f[1] + 0.2], 0.75, 0.75, { n: 4, stuff: TRIM, edge: 0.7 });
      // its top, from this terrace's edge in to the next one's foot (the last's, to its middle), paved
      const nx = T[i + 1], inn = nx ? [[0, nx.z0], ...edge(nx), [0, nx.z1]] : [[0, t.z0 + 0.01], [0, t.z0 + 0.01], [0, t.z1 - S.bow], [0, t.z1 - 0.01], [0, t.z1 - 0.01]], out = [[0, t.z0], ...e, [0, t.z1]], y = t.y1 - 0.14;
      for (let s = 0; s < 4; s++) { const v = (p) => [p[0], y, p[1]], q = up([v(out[s]), v(out[s + 1]), v(inn[s + 1]), v(inn[s])]); if (Math.abs(out[s + 1][1] - out[s][1]) + Math.abs(out[s + 1][0] - out[s][0]) < 0.5) continue; F.panels(q, { size: 13, rise: 0.14, stuff: s % 2 ? SECOND : PLATE, seconds: 0.25, vary: 0 }); }
      // the gardens: a bed along each side with hedges, and trees in it
      if (i > 0 || !lite) { const x = nx ? (t.hw + nx.hw) / 2 : t.hw - 2.6, z0 = t.z0 + 14, z1 = t.z1 - S.bow - 6, n2 = Math.round((z1 - z0) / 26);
        for (let k = 0; k < n2; k++) { const a = z0 + ((z1 - z0) * (k + 0.12)) / n2, b = z0 + ((z1 - z0) * (k + 0.88)) / n2, w = nx ? 1.7 : 0.8;
          F.box([x - w - 0.3, t.y1 - 0.05, a - 0.3], [x + w + 0.3, t.y1 + 0.4, b + 0.3], { stuff: SECOND, skip: 'bottom' });
          F.tinted(GREENS[k % 3], () => F.bar([x, t.y1 + 0.9 - w, a], [x, t.y1 + 0.9 - w, b], w * 1.35, w * 1.35, { n: 4, stuff: OWN }));
          for (let c = 0, m = lite ? 3 : 6; c < m; c++) { const z = a + ((b - a) * (c + 0.5)) / m, tall = 2.6 + 2.2 * F.rnd(); F.tinted(GREENS[(c + k) % 3], () => { if ((c + k) % 3) F.bar([x, t.y1 + 0.6, z], [x, t.y1 + tall, z], 0.6, 0.04, { n: 6, stuff: OWN, ends: false }); else { const g3 = new THREE.IcosahedronGeometry(1.1 + 0.5 * F.rnd(), 0); g3.translate(x + F.rnd() - 0.5, t.y1 + 2, z); F.add(g3, OWN); } }); } } }
    });
  });
  // ---- its underside: great plates round a keel of machinery, and the eight thrusters let into it
  F.both(() => {
    const t = T[0], e = edge(t), y = t.y0, down = (q) => (normalOf(q)[1] < 0 ? q : [q[1], q[0], q[3], q[2]]), at = (x, z) => [x, y, z], bx = 7;
    for (const [a, b] of [[e[0], e[1]], [e[1], e[2]]]) { const n = Math.round((b[1] - a[1]) / 33); for (let k = 0; k < n; k++) { const l = (s) => [a[0] + ((b[0] - a[0]) * s) / n, a[1] + ((b[1] - a[1]) * s) / n], p = l(k), r = l(k + 1); F.panels(down([at(bx, p[1]), at(bx, r[1]), at(...r), at(...p)]), { size: 19, stuff: SECOND, rise: 0.4, seconds: 0 }); F.works(down([at(0, p[1]), at(0, r[1]), at(bx, r[1]), at(bx, p[1])]), { many: 10, high: 0.8 }); } }
  });
  const flat = (r, y, x, z, n = 32) => Array.from({ length: n }, (_, k) => [x + r * Math.cos((k / n) * TAU), y, z + r * Math.sin((k / n) * TAU)]), liftMat = K.keep(K.swirl.clone()), liftU = liftMat.uniforms, lifts = [];
  liftU.uDrive = K.U.uDrive;
  for (const [x, z] of S.under) {
    const y = T[0].y0, r = S.underR, rows = [flat(r + 1.3, y - 0.1, x, z), flat(r + 0.9, y - 0.9, x, z), flat(r, y - 0.9, x, z), flat(r - 0.25, y - 0.45, x, z)];
    F.loft(rows, (q, i) => F.quad(q, i ? TRIM : PLATE, [0.7, 0.7, 0.7, 0.7]), { closed: true, from: (i) => (i < 2 ? [x, y + 6, z] : [x, y + 6, z]) });
    const g = new THREE.CircleGeometry(r * 0.96, 32); g.rotateX(Math.PI / 2); g.translate(x, y - 0.55, z); mesh(g, liftMat); lifts.push(K.glow(body, [x, y - 1.6, z], 9));
  }
  // ---- the towers: eight-sided, storeys of windows between plates, a balcony, a lantern, a spire
  for (const t of S.towers) {
    const h = t.y1 - t.y0 - 9, n = 6, ring = (r, y) => Array.from({ length: 8 }, (_, k) => { const a = ((k + 0.5) / 8) * TAU; return [t.x + r * Math.cos(a), y, t.z + r * Math.sin(a)]; }), r = (k) => 2.75 - (1.15 * k) / n;
    F.loft([ring(3.6, t.y0), ring(3.1, t.y0 + 2.4)], (q) => F.plate(q, { rise: 0.3, stuff: SECOND }), { closed: true });
    for (let k = 0; k < n; k++) { const y = t.y0 + (h * k) / n; F.loft([ring(r(k), y), ring(r(k + 1), y + h / n)], (q, _, j) => (k % 2 ? F.window(q, { frame: 0.3, cut: 0.3, depth: 0.45, rise: 0.18, glass: PANES }) : F.plate(q, { rise: 0.2, bevel: 0.1, wear: 0.4, stuff: j % 2 ? SECOND : PLATE })), { closed: true }); F.loft([ring(r(k + 1) + 0.35, y + h / n - 0.25), ring(r(k + 1) + 0.35, y + h / n + 0.25)], (q) => F.quad(q, TRIM, [0.8, 0.8, 0.8, 0.8]), { closed: true }); }
    const y = t.y1 - 9; F.bar([t.x, y, t.z], [t.x, y + 0.6, t.z], 1.8, 3.0, { n: 12, stuff: PLATE }); F.bar([t.x, y + 1.6, t.z], [t.x, y + 1.75, t.z], 2.9, 2.9, { n: 12, stuff: TRIM });
    F.bar([t.x, y + 0.6, t.z], [t.x, y + 4, t.z], 1.15, 1.15, { n: 8, stuff: LAMP }); for (const p of ring(1.5, 0)) F.bar([p[0], y + 0.6, p[2]], [p[0], y + 4.1, p[2]], 0.14, 0.14, { n: 4, stuff: TRIM, ends: false });
    F.bar([t.x, y + 4, t.z], [t.x, y + 4.6, t.z], 2.1, 1.9, { n: 8, stuff: PLATE }); F.bar([t.x, y + 4.6, t.z], [t.x, t.y1, t.z], 1.7, 0.03, { n: 8, stuff: TRIM });
    K.glow(body, [t.x, y + 2.3, t.z], 9, [1, 0.76, 0.45], 0).userData.lamp = 1;
  }
  // ---- the masts, their yards and booms, their stays
  for (const m of S.masts) {
    F.bar([0, m.foot, m.z], [0, m.foot + 3, m.z], 3.6, 2.4, { n: 8, stuff: PLATE }); F.bar([0, m.foot, m.z], [0, m.top, m.z], 1.6, 0.8, { n: 10, stuff: SECOND }); F.bar([0, m.top, m.z], [0, m.top + 8, m.z], 0.5, 0.03, { n: 6, stuff: TRIM });
    for (let k = 1; k < 9; k++) { const y = m.foot + ((m.top - m.foot) * k) / 9, r = 1.75 - (0.8 * k) / 9; F.bar([0, y, m.z], [0, y + 1.2, m.z], r, r, { n: 10, stuff: TRIM }); }
    for (const [w, y, r] of [[m.wide + 1, m.yard, 0.85], [m.narrow + 1, m.boom, 0.7]]) for (const s of [-1, 1]) { F.bar([0, y, m.z], [s * w, y, m.z], r, r * 0.6, { n: 6, stuff: PLATE }); F.bar([s * w, y, m.z], [s * (w + 4), y + 0.8, m.z], r * 0.6, 0.03, { n: 6, stuff: TRIM }); F.bar([0, y + (y > 100 ? 4 : -7), m.z], [s * w * 0.6, y, m.z], 0.22, 0.22, { n: 4, stuff: TRIM, ends: false }); }
    for (const [x, z] of [[top.hw - 2, m.z - 30], [-(top.hw - 2), m.z - 30], [0, m.z + 40]]) F.bar([0, m.top - 2, m.z], [x, top.y1, z], 0.14, 0.14, { n: 4, stuff: FRAME, ends: false });
  }
  // ---- the great blades at its quarters, and the two at its prow, low, like a pair of tusks
  F.both(() => {
    for (let k = 0; k < (fin.twin ? 2 : 1); k++) { const z = -92 - k * 46, c = 74 * fin.chord * (fin.twin ? 0.6 : 1), out = 58 + 46 * fin.len - k * 8, y = -13 + k * 4; F.blade({ root: [[58, y, z], [58, y, z - c]], tip: [[out, y + 5 + 22 * fin.rise, z - 34 - 62 * fin.sweep], [out - 1, y + 5 + 22 * fin.rise, z - 46 - 62 * fin.sweep - 8 * fin.chord]], thick: 6.5, tipThick: 0.7, side: [-0.2, 1, 0], strips: 9, rise: 0.6, inlay: 1 }); }
    F.blade({ root: [[13, -12, 196], [15, -12, 172]], tip: [[5, -14, 236], [6, -14, 229]], thick: 5, tipThick: 0.5, side: [0, 1, 0], strips: 5, rise: 0.4 });
  });
  // ---- astern, the row of five great engines: a drum of plates let into its stern, and what turns in it
  const jets = [];
  for (const x of EN.xs) {
    const ring = (r, z) => Array.from({ length: 16 }, (_, k) => { const a = ((k + 0.5) / 16) * TAU; return [x + r * Math.cos(a), EN.y + r * Math.sin(a), z]; });
    F.loft([ring(EN.r + 0.9, T[0].z0 + 0.5), ring(EN.r + 0.5, EN.z + 1.6)], (q, _, j) => (j % 4 === 1 ? F.vent(q, { slats: 5, frame: 0.4, rise: 0.4 }) : F.plate(q, { rise: 0.45, stuff: j % 2 ? SECOND : PLATE })), { closed: true });
    F.turned([[EN.r + 0.5, EN.z + 1.7], [EN.r + 1, EN.z + 1.2], [EN.r + 1, EN.z + 0.2], [EN.r + 0.2, EN.z - 0.4], [EN.r - 0.4, EN.z + 0.4], [EN.r - 0.4, EN.z + 3]], { at: [x, EN.y, 0], n: 40, stuff: TRIM, edge: 0.7 });
    F.turned([[EN.r, EN.z + 3], [0.01, EN.z + 3]], { at: [x, EN.y, 0], n: 24, stuff: FRAME, smooth: false });
    const jet = jetPivot(body, x, EN.y, EN.z + 0.6); jets.push(jet); K.nozzle(jet, EN.r * 0.84, { long: 9, petals: 16 });
  }
  // the small craft beside the lowest mouths, for scale
  const crafts = []; for (const z of [-140, -80, -20, 40, 100]) for (const s of [-1, 1]) crafts.push([s * (T[0].hw + 9), -15.5, z + 13]);
  for (const [x, y, z] of crafts) {
    const sec = (w, h, d, u = 0) => [[1, 0], [0.5, 0.8], [-0.5, 0.8], [-1, 0], [-0.5, -1], [0.5, -1]].map(([a, b]) => [x + a * w, y + u + b * h, z + d]);
    F.loft([sec(0.08, 0.05, 3.6, -0.1), sec(0.75, 0.5, 1.2), sec(0.9, 0.62, -1.2), sec(0.5, 0.4, -2.8)], (q, i, j) => F.quad(q, i === 1 && j === 1 ? STUFF.glass : j > 2 ? SECOND : PLATE, [0.4, 0.4, 0.4, 0.4]), { closed: true });
    for (const s of [-1, 1]) { const q = [[x + s * 0.7, y, z + 0.6], [x + s * 2.6, y - 0.1, z - 2.4], [x + s * 2.5, y - 0.1, z - 3], [x + s * 0.7, y, z - 2]]; F.quad(q, PLATE); F.quad([q[1], q[0], q[3], q[2]], SECOND); }
    K.glow(body, [x, y, z - 3.1], 2.2);
  }
  mesh(F.geometry());
  // ---- the helm: an open pavilion at the front of the top terrace, its seat looking out over the prow
  const P = K.forge({ unit: 0.2, seed: 67 }), [, , sz] = S.seat, y = top.y1;
  for (const x of [-3, 3]) for (const dz of [-3, 0, 3]) { if (!dz && lite) continue; P.bar([x, y, sz + dz], [x, y + 0.5, sz + dz], 0.55, 0.42, { n: 8, stuff: SECOND }); P.bar([x, y + 0.5, sz + dz], [x, y + 4.3, sz + dz], 0.27, 0.2, { n: 8, stuff: PLATE }); P.bar([x, y + 4.05, sz + dz], [x, y + 4.4, sz + dz], 0.24, 0.5, { n: 8, stuff: TRIM }); }
  { const r = (k, h) => [[k, y + h, sz + k], [-k, y + h, sz + k], [-k, y + h, sz - k], [k, y + h, sz - k]]; P.loft([r(4.1, 4.4), r(4.1, 4.75), r(3.2, 5.2), r(2.2, 6.0), r(0.25, 7.6)], (q, i) => (i === 0 ? P.quad(q, TRIM, [1, 1, 1, 1]) : P.panels(q, { size: 1.9, rise: 0.08, stuff: i === 2 ? SECOND : PLATE })), { closed: true, from: () => [0, y + 3, sz] }); P.quad([...r(4.1, 4.4)].reverse(), SECOND); P.quad(r(4.1, 4.4), SECOND); P.bar([0, y + 7.5, sz], [0, y + 9.6, sz], 0.16, 0.01, { n: 6, stuff: TRIM });
    for (const x of [-1, 1]) P.box([x * 2.2 - 0.3, y + 4.25, sz - 1.4], [x * 2.2 + 0.3, y + 4.38, sz + 1.4], { stuff: LAMP }); }
  P.tinted([0.24, 0.135, 0.07], () => { for (let k = 0; k < 8; k++) P.plate([[-2.6 + k * 0.65, y - 0.01, sz + 2.6], [-1.95 + k * 0.65, y - 0.01, sz + 2.6], [-1.95 + k * 0.65, y - 0.01, sz - 2.6], [-2.6 + k * 0.65, y - 0.01, sz - 2.6]], { stuff: OWN, rise: 0.03, gap: 0.012, bevel: 0.012, wear: 0.08 }); });
  helm(K, P, S.seat, y + 0.02); mesh(P.geometry());
  // by night: a lamp in the pavilion, and the light that comes out of the hangar mouths
  const lamps = body.children.filter((o) => o.userData.lamp); lamps.push(K.glow(body, [0, y + 3.6, sz], 5, [1, 0.78, 0.48], 0));
  for (const [i, zs, h] of [[0, [-140, -80, -20, 40, 100], -14], [1, [-110, -50, 10, 70], -3]]) for (const z of zs) for (const s of [-1, 1]) lamps.push(K.glow(body, [s * (T[i].hw + 0.8), h, z], 13, [1, 0.72, 0.4], 0));
  // ---- the sails of solar foil
  const NU = lite ? 10 : 18, NV = lite ? 8 : 14, cloth = foil(K, [16, 14]);
  const sails = S.masts.map((m) => { const g = new THREE.PlaneGeometry(1, 1, NU, NV), o = mesh(g, cloth); o.frustumCulled = false; return { m, g }; });
  const setSails = (down, t) => {
    for (const { m, g } of sails) {
      const p = g.attributes.position, fall = (m.yard - m.boom) * Math.max(0.035, down);
      for (let i = 0; i <= NV; i++) for (let j = 0; j <= NU; j++) {
        const u = j / NU, v = i / NV, y = m.yard - 0.8 - fall * v, half = m.wide + (m.narrow - m.wide) * v * down;
        const belly = 11 * down * Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * 1.05)) * (1 + 0.03 * Math.sin(t * 0.8 + u * 4));
        p.setXYZ(i * (NU + 1) + j, (u * 2 - 1) * half, y, m.z + 1.7 + belly);   // before the mast, bellied forward, the wind astern
      }
      p.needsUpdate = true; g.computeVertexNormals();
    }
  };
  let down = 0;
  setSails(down, 0);
  // its landing gear (./gear.js): down when it is slow and low, folded away in flight
  const gear = createGear(body, GEAR.carrier, S.keel, K.hull); gear.geos.forEach(K.geo);
  return {
    group: K.group, body, wear: K.wear, within: K.within, look: () => K.look, triangles: F.count + P.count,
    update(s, { t = 0, dt = 0, aboard = false, night = 0 } = {}) {
      K.place(s, t, night);
      gear.update(s.gear ?? 1);
      aimJets(jets, s.jet);                                                // its nozzles point the way it is driven, as far as they turn
      // the sails come down when someone takes the helm, and are furled up to their yards when it is let be
      const want = aboard ? 1 : 0;
      if (Math.abs(want - down) > 0.002 || aboard) { down += (want - down) * (1 - Math.exp(-0.8 * dt)); setSails(down, t); }
      const up = Math.min(1.4, s.lift || 0);                                // those under it, as hard as they hold it up
      liftU.uTime.value = t; liftU.uOn.value = Math.min(1, up);
      for (const g of lifts) { g.scale.setScalar(9 + 16 * up); g.material.opacity = 0.12 + 0.55 * Math.min(1, up); }
      for (const l of lamps) { l.material.opacity = 0.8 * night; l.visible = night > 0.01; }
    },
    dispose: K.dispose,
  };
}
