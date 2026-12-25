// ships/dhow.js — THE DHOW, DRAWN (three.js), from ../ships.js's numbers: a cargo ship twenty-eight metres long. Made again
// on 24 Dec 2026: a wide belly laid in heavy lapped strakes, its lower ones dark, a row of ports set deep along its side; a
// long raked stem that ends in a blade; a planked deck with its cargo lashed down; a stern cabin of facets with its windows
// down in their walls, and on its roof the helm; two masts with long lateen yards and tall sails of solar foil in panes,
// that fold up along their yards while it waits; two great fins swept back from its quarters; under the stern one ring of
// plasma with eight coils round it.
//
// Its frame is the ship's: its middle at the origin, +Z ahead (the prow), +X its left.
import * as THREE from 'three';
import { DHOW as S, DHOW_HULL } from '../ships.js';
import { jetPivot, aimJets } from './jets.js';
import { createGear } from './gear.js';
import { GEAR } from '../ships.js';
import { shipKit, helm, foil } from './hull.js';
import { STUFF, part } from './forge.js';
import { FINS } from './looks.js';

const { plate: PLATE, second: SECOND, trim: TRIM, frame: FRAME, lamp: LAMP, own: OWN } = STUFF;
const L = S.length, U0 = -L / 2, { halfW, sheer, depth, deck: DECK } = DHOW_HULL;   // (ships.js: what a body stands on is the same hull)
const rake = (u) => 3.2 * Math.max(0, (u - 0.7) / 0.3) ** 2, pw = (v, e) => Math.sign(v) * Math.abs(v) ** e;
const hullAt = (u, th, out = 0) => [(halfW(u) + out) * pw(Math.sin(th), 0.8), sheer(u) - (depth(u) + out) * Math.abs(Math.cos(th)) ** 0.8, U0 + u * L - rake(u) * Math.cos(th) ** 2];
const uAt = (z) => (z - U0) / L, WOOD = [0.24, 0.135, 0.07], DARKWOOD = [0.12, 0.065, 0.035], CLAY = [0.36, 0.16, 0.08], ROPE = [0.2, 0.15, 0.09];

export function createDhowArt({ lite = false, look = null } = {}) {
  const K = shipKit('dhow', S, { lite, look, unit: 0.17, seed: 21, size: { grain: 5.5, seam: 0.8 }, half: [3.5, 2, 14] }), { body, mesh } = K, fin = FINS[K.look.fins], F = K.forge();
  const us = [0, 0.05, 0.13, 0.22, 0.32, 0.42, 0.52, 0.62, 0.71, 0.79, 0.86, 0.92, 0.97, 0.998], ths = [0, 0.42, 0.78, 1.06, 1.3, Math.PI / 2];
  // ---- the hull, in strakes lapped one over another from the keel up
  F.both(() => {
    const rows = us.map((u) => ths.map((t) => hullAt(u, t)));
    F.loft(rows, (q, i, j) => {
      const port = j === 3 && i >= 2 && i <= 8;
      if (port) { for (const [a, b] of [[0, 0.5], [0.5, 1]]) F.window(part(q, a, b, 0, 1), { frame: 0.24, cut: 0.16, depth: 0.22, rise: 0.11 }); return; }
      F.panels(q, { size: 2.1, rise: 0.05 + 0.028 * j, vary: 0.15, stuff: j < 2 ? SECOND : PLATE, seconds: j === 2 ? 0.25 : 0.05, gap: 0.012 });
    }, { from: (i) => { const u = (us[i] + us[i + 1]) / 2; return [0, sheer(u) - depth(u) * 0.35, U0 + u * L - rake(u) * 0.5]; } });
    // the ribs outside the strakes, bright; the rail, and the inside of the bulwark
    for (const u of [0.13, 0.32, 0.52, 0.71, 0.86]) for (let k = 0; k < 6; k++) F.bar(hullAt(u, ths[Math.min(5, k)] ?? 1.57, 0.1), hullAt(u, ths[Math.min(5, k + 1)] ?? 1.57, 0.1), 0.085, 0.085, { n: 6, stuff: TRIM, ends: false });
    for (let i = 0; i < us.length - 1; i++) {
      const a = us[i], b = us[i + 1], p = (u, y, k = 1) => [halfW(u) * k, y, U0 + u * L];
      F.bar(p(a, sheer(a) + 0.09), p(b, sheer(b) + 0.09), 0.12, 0.12, { n: 6, stuff: TRIM, ends: false });
      F.quad([p(a, DECK(a), 0.95), p(b, DECK(b), 0.95), p(b, sheer(b) + 0.06, 0.985), p(a, sheer(a) + 0.06, 0.985)], SECOND);
      // the deck in planks, along the ship
      const wa = halfW(a) * 0.96, wb = halfW(b) * 0.96, n = lite ? 3 : 6;
      F.tinted(WOOD, () => { for (let k = 0; k < n; k++) F.plate([[(wa * (k + 1)) / n, DECK(a) - 0.03, U0 + a * L], [(wb * (k + 1)) / n, DECK(b) - 0.03, U0 + b * L], [(wb * k) / n, DECK(b) - 0.03, U0 + b * L], [(wa * k) / n, DECK(a) - 0.03, U0 + a * L]].reverse().map((v) => v), { stuff: OWN, rise: 0.03, gap: 0.012, bevel: 0.012, wear: 0.06 }); });
    }
    // the great fins, swept back from the quarters, and a smaller one under each
    for (let k = 0; k < (fin.twin ? 2 : 1); k++) {
      const z = -2.5 - k * 3.6, w = halfW(uAt(z)) * 0.97, c = (fin.twin ? 3.6 : 6.4) * fin.chord, tipX = 3.1 + 4.4 * fin.len, back = 7.2 * fin.sweep, ty = 0.55 + 1.5 * fin.rise - k * 0.9;
      F.blade({ root: [[w, 0.45 - k * 0.5, z], [Math.min(w, halfW(uAt(z - c)) * 0.97), 0.55 - k * 0.5, z - c]], tip: [[tipX, ty, z - back], [tipX - 0.1, ty, z - back - 0.7 * fin.chord]], thick: 0.5, tipThick: 0.05, side: [-0.18, 1, 0], strips: 7, rise: 0.05, inlay: 1 });
    }
    F.blade({ root: [[1.5, -1.15, -7], [1.2, -0.8, -10.5]], tip: [[2.9, -1.9, -11 - fin.sweep], [2.8, -1.85, -11.9 - fin.sweep]], thick: 0.24, tipThick: 0.04, side: [0.4, 1, 0], strips: 4, rise: 0.04, stuff: SECOND });
    F.bar([1.8, -0.75, 4], [1.8, -1.05, 4], 0.32, 0.22, { n: 8, stuff: PLATE }); F.bar([1.8, -0.5, -6], [1.8, -1.05, -6], 0.32, 0.22, { n: 8, stuff: PLATE });     // what its legs hinge on
  });
  // the transom: machinery over the engine, plated round it
  { const a = hullAt(0, ths[1]), b = hullAt(0, ths[3]), c = hullAt(0, ths[5]); const z = U0 - 0.02;
    F.plate([[c[0], b[1], z], [-c[0], b[1], z], [-c[0], c[1], z], [c[0], c[1], z]], { rise: 0.08 }); F.works([[b[0], a[1], z], [-b[0], a[1], z], [-b[0], b[1], z], [b[0], b[1], z]], { many: 18, high: 0.3 }); F.quad([[a[0], hullAt(0, 0)[1], z], [-a[0], hullAt(0, 0)[1], z], [-b[0], a[1], z], [b[0], a[1], z]], SECOND); }
  // ---- the stem: a bright keel band up the prow, and the blade it ends in
  for (let k = 0; k < 7; k++) { const a = 0.7 + (0.298 * k) / 7, b = 0.7 + (0.298 * (k + 1)) / 7; F.bar(hullAt(a, 0, 0.1), hullAt(b, 0, 0.1), 0.15, 0.15, { n: 6, stuff: TRIM, ends: false }); }
  F.blade({ root: [[0, 2.85, 13.9], [0, 2.9, 12.3]], tip: [[0, 5.3, 15.9], [0, 5.2, 15.5]], thick: 0.34, tipThick: 0.03, side: [1, 0, 0], strips: 4, rise: 0.04, under: PLATE });
  // ---- the cargo, lashed down between the masts
  const crate = (x, z, w, h, d, st) => { const y = DECK(uAt(z)); F.box([x - w / 2, y + 0.05, z - d / 2], [x + w / 2, y + h, z + d / 2], { stuff: st, plated: true, rise: 0.05, skip: 'bottom' }); for (const s of [-0.28, 0.28]) F.box([x - w / 2 - 0.07, y, z + s * d - 0.05], [x + w / 2 + 0.07, y + h + 0.08, z + s * d + 0.05], { stuff: TRIM, skip: 'bottom' }); };
  crate(-1.55, -1.6, 1.5, 1.1, 2.2, SECOND); crate(1.6, -2.3, 1.4, 0.95, 1.3, PLATE); crate(1.75, -0.6, 1.1, 0.8, 1.2, SECOND); crate(-1.5, 0.7, 1.0, 0.7, 1.0, PLATE);
  F.tinted(CLAY, () => { for (const [x, z] of [[0.55, -2.9], [0.2, 1.3], [0.95, 1.7], [0.5, 2.0]]) { const g = new THREE.LatheGeometry([[0.001, 0], [0.16, 0.02], [0.3, 0.3], [0.32, 0.55], [0.2, 0.85], [0.1, 0.95], [0.13, 1.05], [0.001, 1.06]].map(([r, y]) => new THREE.Vector2(r, y)), lite ? 8 : 14); g.translate(x, DECK(uAt(z)), z); F.add(g, OWN); } });
  F.tinted(ROPE, () => { const g = new THREE.TorusGeometry(0.4, 0.11, 6, 18); g.rotateX(Math.PI / 2); g.translate(-0.5, DECK(uAt(6.2)) + 0.1, 6.2); F.add(g, OWN); });
  // ---- the stern cabin: a faceted house, its walls leaning in, its windows down in them
  const c = { x: 1.95, z0: U0 + 0.75, z1: S.seat[2] + 0.75, y0: DECK(0.12) - 0.25, y1: S.seat[1] - 0.2 }, cut = 0.7, lean = 0.12;
  { const ringAt = (y, k) => { const x = c.x - lean * k, a = c.z0 + lean * k, b = c.z1 - lean * k; return [[x, y, a + cut], [x, y, b - cut], [x - cut, y, b], [-x + cut, y, b], [-x, y, b - cut], [-x, y, a + cut], [-x + cut, y, a], [x - cut, y, a]]; };
    const lo = ringAt(c.y0, 0), mid = ringAt(c.y0 + 0.75, 0.3), hi = ringAt(c.y1, 1);
    F.loft([lo, mid], (q) => F.panels(q, { size: 1.5, rise: 0.05, stuff: SECOND }), { closed: true });
    F.loft([mid, hi], (q, i, j) => { const n = [3, 1, 2, 1, 3, 1, 2, 1][j]; const wide = Math.abs(q[0][1] - q[1][1]) < 0.01; for (let k = 0; k < n; k++) { const p = wide ? part(q, k / n, (k + 1) / n, 0, 1) : part(q, 0, 1, k / n, (k + 1) / n); F.window(p, { frame: n === 1 ? 0.2 : 0.3, cut: 0.3, depth: 0.24, rise: 0.06 }); } }, { closed: true });
    // its roof: a slab with a bright edge, planked, a rail round it on posts
    const e = 0.22, r0 = ringAt(c.y1, -1.2), r1 = ringAt(c.y1 + 0.16, -1.2); F.loft([r0, r1], (q) => F.quad(q, TRIM, [0.8, 0.8, 0.8, 0.8]), { closed: true });
    for (let k = 1; k < 7; k++) { F.tri(r0[0], r0[k + 1], r0[k], FRAME, [0, 0, 0], [0, -1, 0]); }
    F.tinted(WOOD, () => { const y = c.y1 + 0.15, x1 = c.x + 0.12, n = lite ? 4 : 9; for (let k = 0; k < n; k++) { const a = -x1 + (2 * x1 * k) / n, b = -x1 + (2 * x1 * (k + 1)) / n; F.plate([[a, y, c.z1 + 0.12], [b, y, c.z1 + 0.12], [b, y, c.z0 - 0.12], [a, y, c.z0 - 0.12]], { stuff: OWN, rise: 0.03, gap: 0.012, bevel: 0.012, wear: 0.06 }); } });
    const y = c.y1 + 0.16, rail = ringAt(y + 0.85, -0.6), foot = ringAt(y, -0.6);
    for (const [a, b] of [[4, 5], [5, 6], [6, 7], [7, 0], [0, 1]]) { F.bar(rail[a], rail[b], 0.05, 0.05, { n: 6, stuff: TRIM }); const m = Math.max(1, Math.round(Math.hypot(rail[b][0] - rail[a][0], rail[b][2] - rail[a][2]) / 0.95)); for (let k = 0; k <= m; k++) { const t = k / m, p = (R) => [R[a][0] + (R[b][0] - R[a][0]) * t, R[a][1], R[a][2] + (R[b][2] - R[a][2]) * t]; F.bar(p(foot), p(rail), 0.03, 0.025, { n: 6, stuff: FRAME, ends: false }); } }
    for (const x of [-1, 1]) { F.bar([x * 1.3, y + 0.8, c.z0 - 0.05], [x * 1.9, y + 1.9, c.z0 - 0.5], 0.05, 0.03, { n: 6, stuff: TRIM }); F.box([x * 1.9 - 0.14, y + 1.9, c.z0 - 0.64], [x * 1.9 + 0.14, y + 2.3, c.z0 - 0.36], { stuff: LAMP }); F.bar([x * 1.9, y + 2.3, c.z0 - 0.5], [x * 1.9, y + 2.6, c.z0 - 0.5], 0.2, 0.01, { n: 6, stuff: TRIM }); } }
  helm(K, F, S.seat, c.y1 + 0.18);
  // ---- the masts, their yards, their stays
  const MAST = [{ z: 3.0, top: 16, A: [0.42, 5.0, 12.8], B: [0.42, 19.5, -7.5], C: [0.6, 1.7, -1.6] }, { z: -4.5, top: 11, A: [0.4, 4.6, 1.0], B: [0.4, 14.2, -12.2], C: [0.6, 4.9, -9.6] }];
  for (const m of MAST) {
    const y = DECK(uAt(m.z)); F.tinted(DARKWOOD, () => { F.bar([0, y - 0.2, m.z], [0, m.top, m.z], 0.24, 0.12, { n: 8, stuff: OWN }); F.bar(m.A, m.B, 0.17, 0.07, { n: 6, stuff: OWN }); });
    F.bar([0, y, m.z], [0, y + 0.5, m.z], 0.42, 0.32, { n: 8, stuff: PLATE }); for (const t of [0.3, 0.6, 0.97]) F.bar([0, m.top * t, m.z], [0, m.top * t + 0.18, m.z], 0.27 - 0.1 * t, 0.27 - 0.1 * t, { n: 8, stuff: TRIM });
    for (const P of [m.A, m.B]) { const d = P === m.A ? 1 : -1; F.bar(P, [P[0], P[1] + (P === m.A ? -0.35 : 0.5), P[2] + d * 0.7], 0.12, 0.01, { n: 6, stuff: TRIM }); }
    F.tinted(ROPE, () => { for (const sd of [-1, 1]) for (const dz of [-1.1, 0.5]) F.bar([0, m.top - 0.4, m.z], [sd * halfW(uAt(m.z + dz)), sheer(uAt(m.z + dz)), m.z + dz], 0.022, 0.022, { n: 4, stuff: OWN, ends: false }); });
  }
  F.tinted(ROPE, () => { F.bar([0, 16, 3], [0, 5.0, 15.5], 0.022, 0.022, { n: 4, stuff: OWN, ends: false }); F.bar([0, 11, -4.5], [0, c.y1 + 1, c.z0 + 0.3], 0.022, 0.022, { n: 4, stuff: OWN, ends: false }); });
  // ---- the engine's ring under the stern, and its coils
  const RING = { r: 1.15, y: -0.55, z: U0 - 0.45 };
  F.turned([[RING.r, 0.28], [RING.r + 0.2, 0.2], [RING.r + 0.26, 0], [RING.r + 0.2, -0.2], [RING.r, -0.28], [RING.r - 0.08, 0], [RING.r, 0.28]], { at: [0, RING.y, RING.z], n: 40, stuff: TRIM, edge: 0.8 });
  for (let k = 0; k < 8; k++) { const a = ((k + 0.5) / 8) * 2 * Math.PI, w = 0.2, p = (t, z, r) => [r * Math.cos(a + t), RING.y + r * Math.sin(a + t), RING.z + z]; F.plate([p(-w, -0.24, 1.42), p(w, -0.24, 1.42), p(w, 0.22, 1.42), p(-w, 0.22, 1.42)], { stuff: k % 2 ? PLATE : FRAME, rise: 0.13, gap: 0, bevel: 0.05 }); }
  for (const a of [0.9, 2.24, -0.7, 3.84]) F.bar([1.1 * Math.cos(a) * 0.8, Math.max(-1.3, RING.y + 1.1 * Math.sin(a)), U0 + 0.3], [1.35 * Math.cos(a), RING.y + 1.35 * Math.sin(a), RING.z + 0.1], 0.17, 0.12, { n: 6, stuff: FRAME });
  mesh(F.geometry());
  const jet = jetPivot(body, 0, RING.y, RING.z); K.nozzle(jet, RING.r * 0.9, { ring: true, long: 5.5 });
  K.glow(body, [0, c.y1 + 2.2, c.z0 - 0.5], 0.01);
  // ---- the sails: triangles of foil from each yard to a clew, bellied; they fold up along the yard
  const N = lite ? 9 : 15, sails = MAST.map((m, w) => {
    const tri = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= N - i; j++) tri.push([i / N, j / N]);
    const idx = [], at = (i, j) => { let k = 0; for (let a = 0; a < i; a++) k += N - a + 1; return k + j; };
    for (let i = 0; i < N; i++) for (let j = 0; j < N - i; j++) { idx.push(at(i, j), at(i, j + 1), at(i + 1, j)); if (j < N - i - 1) idx.push(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(tri.length * 3), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(tri.flatMap(([i, j]) => [i, j]), 2)); g.setIndex(idx);
    const o = mesh(g, foil(K, w ? [7, 9] : [9, 13])); o.frustumCulled = false; return { m, g, tri };
  });
  const setSails = (unfold, t) => {
    for (const { m, g, tri } of sails) {
      const mid = [m.A[0], (m.A[1] + m.B[1]) / 2 - 0.4, (m.A[2] + m.B[2]) / 2], C = m.C.map((v, k) => mid[k] + (v - mid[k]) * unfold), p = g.attributes.position;
      tri.forEach(([i, j], n) => {
        const lc = i, lb = j, la = 1 - i - j, belly = 2.4 * unfold * la * lb * lc * 27 * 0.33 * (1 + 0.04 * Math.sin(t * 1.3 + j * 3));
        p.setXYZ(n, m.A[0] * la + m.B[0] * lb + C[0] * lc + belly, m.A[1] * la + m.B[1] * lb + C[1] * lc, m.A[2] * la + m.B[2] * lb + C[2] * lc);
      });
      p.needsUpdate = true; g.computeVertexNormals();
    }
  };
  let open = 0.12;
  setSails(open, 0);
  // its landing gear (./gear.js): down when it is slow and low, folded away in flight
  const gear = createGear(body, GEAR.dhow, S.keel, K.hull); gear.geos.forEach(K.geo);
  return {
    group: K.group, wear: K.wear, look: () => K.look, triangles: F.count,
    update(s, { t = 0, dt = 0, aboard = false, night = 0 } = {}) {
      K.place(s, t, night);
      gear.update(s.gear ?? 1);
      aimJets([jet], s.jet);                                               // its ring points the way it is driven
      // the sails spread when someone takes the helm, and fold up along their yards when it is let be
      const want = aboard ? 1 : 0.12;
      if (Math.abs(want - open) > 0.002 || aboard) { open += (want - open) * (1 - Math.exp(-1.5 * dt)); setSails(open, t); }
    },
    dispose: K.dispose,
  };
}
