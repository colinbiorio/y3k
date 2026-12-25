// ships/skiff.js — THE SKIFF, DRAWN (three.js), from ../ships.js's numbers: a one-seat open craft five metres long. Made
// again on 24 Dec 2026: still a slim reed canoe rising to a point at bow and stern, now cut in facets and plated; a long
// closed foredeck like a folded leaf, a cowl with a low windscreen of three flat panes, the open seat behind it and a
// headrest fairing behind that; a blade of an outrigger on two struts at each side; at the stern, on two arms, one ring with
// the plasma in it.
//
// Its frame is the ship's: its middle at the origin, +Z ahead, +X its left.
import * as THREE from 'three';
import { SKIFF as S } from '../ships.js';
import { jetPivot, aimJets } from './jets.js';
import { createGear } from './gear.js';
import { GEAR } from '../ships.js';
import { shipKit, helm } from './hull.js';
import { STUFF } from './forge.js';
import { FINS } from './looks.js';

const { plate: PLATE, second: SECOND, trim: TRIM, frame: FRAME, lamp: LAMP } = STUFF;
const L = S.length, halfW = (u) => (S.beam / 2) * Math.sin(Math.PI * Math.min(1, Math.max(0, u))) ** 0.72;
const sheer = (u) => 0.15 + 0.34 * Math.abs(2 * u - 1) ** 2.6, depth = (u) => (0.15 + S.keel) * Math.sin(Math.PI * Math.min(1, Math.max(0, u))) ** 0.5;
const COCKPIT = [-1.25, 0.42];                                      // the open part, from its back to its cowl

export function createSkiffArt({ lite = false, look = null } = {}) {
  const K = shipKit('skiff', S, { lite, look, unit: 0.055, seed: 3, size: { grain: 1.7, seam: 0.3 }, half: [0.48, 0.42, 2.5] }), { body, mesh } = K, fin = FINS[K.look.fins], F = K.forge();
  const at = [-2.5, -2.3, -1.85, -1.25, -0.7, -0.15, 0.42, 1.0, 1.55, 2.05, 2.36, 2.5], open = (z) => z >= COCKPIT[0] && z <= COCKPIT[1];
  F.both(() => {
    const rows = at.map((z) => { const u = Math.min(0.994, Math.max(0.006, z / L + 0.5)), w = halfW(u), g = sheer(u), d = depth(u), crown = open(z) ? 0 : 0.1 * Math.sin(Math.PI * u) + 0.03;
      return [[0, g - d, z], [w * 0.5, g - d * 0.86, z], [w, g - d * 0.34, z], [w * 0.97, g - 0.03, z], [w * (open(z) ? 0.76 : 0.55), g + crown * 0.6, z], [open(z) ? w * 0.76 : 0, g + crown, z]]; });
    F.loft(rows, (q, i, j) => {
      if (j === 4 && i >= 3 && i < 6) return;                                                  // the cockpit is open
      if (j === 0) { F.panels(q, { size: 0.5, stuff: SECOND, rise: 0.016 }); return; }
      if (j === 1) { F.panels(q, { size: 0.42, stuff: SECOND, rise: 0.018, bare: 0.1 }); return; }
      if (j === 2) { if (i === 3 || i === 8) F.vent(q, { slats: 7, along: true, depth: 0.035, frame: 0.03 }); else F.panels(q, { size: 0.5, rise: 0.022, seconds: 0.08, cut: 0.03 }); return; }
      if (j === 3) { F.plate(q, { stuff: open(at[i]) && open(at[i + 1]) ? TRIM : PLATE, rise: 0.018, gap: 0.003 }); return; }
      F.panels(q, { size: 0.55, rise: 0.02, seconds: 0.12, cut: 0.03 });
    }, { from: (i) => { const z = (at[i] + at[i + 1]) / 2, u = z / L + 0.5; return [0, sheer(u) - 0.35 * depth(u), z]; } });
    // the reed's ribs: a bright band round the hull every so often, as its lashings
    for (const i of [2, 3, 6, 7, 8]) for (let j = 0; j < 4; j++) { const [a, b] = [rows[i][j], rows[i][j + 1]]; F.bar(a, b, 0.013, 0.013, { n: 6, stuff: TRIM, ends: false }); }
    // the cockpit's inside
    for (let i = 3; i < 6; i++) { const A = rows[i], B = rows[i + 1], lo = (p) => [p[0] * 0.8, -0.2, p[2]]; F.quad([A[5], lo(A[5]), lo(B[5]), B[5]], FRAME, [0.6, 0, 0, 0.6]); F.quad([[0, -0.2, A[5][2]], [0, -0.2, B[5][2]], lo(B[5]), lo(A[5])], FRAME); }
    { const e = rows[3][5]; F.quad([[0, e[1] + 0.06, e[2]], [0, -0.2, e[2]], [e[0] * 0.8, -0.2, e[2]], [e[0], e[1], e[2]]], FRAME); const c = rows[6][5]; F.quad([[0, c[1] + 0.05, c[2]], [c[0], c[1], c[2]], [c[0] * 0.8, -0.2, c[2]], [0, -0.2, c[2]]], FRAME); }
    F.bar([0.22, -0.12, 1.2], [0.31, -0.3, 1.2], 0.05, 0.04, { n: 6, stuff: PLATE });            // what its fore legs hinge on
    // the headrest's fairing, running back into the sterndeck
    F.loft([[-1.24, 0.17, 0.52], [-1.5, 0.13, 0.5], [-2.0, 0.05, 0.42]].map(([z, w, y]) => [[w, 0.19, z], [w * 0.8, y - 0.06, z], [w * 0.4, y, z], [0, y, z]]), (q) => F.panels(q, { size: 0.4, rise: 0.012, stuff: PLATE }), { from: () => [0, 0.2, -1.6] });
    F.quad([[0, 0.2, -1.235], [0.17, 0.2, -1.235], [0.136, 0.46, -1.235], [0, 0.52, -1.235]], SECOND, [0, 0.5, 0.8, 0.8]);
    // the cowl before the hands
    F.loft([[0.40, 0.30, 0.31], [0.62, 0.27, 0.33], [1.1, 0.16, 0.27]].map(([z, w, y]) => [[w, 0.14, z], [w * 0.82, y, z], [0, y + 0.035, z]]), (q) => F.panels(q, { size: 0.36, rise: 0.012 }), { from: () => [0, 0.1, 0.7] });
    F.plate([[0.13, 0.30, 1.35], [0.13, 0.30, 1.5], [0.05, 0.315, 1.5], [0.05, 0.315, 1.35]].reverse(), { stuff: LAMP, rise: 0.03, gap: 0 });
    // the outrigger: two struts and a blade; as the fins are chosen it is longer, raked, or stands up at its tip
    const x = 1.3, z0 = -0.5, c = 0.95 * fin.chord, y = -0.13;
    F.bar([halfW(0.38) * 0.9, 0.0, -0.62], [x - 0.02, y, -0.75], 0.022, 0.016, { n: 6, stuff: TRIM }); F.bar([halfW(0.3) * 0.9, 0.0, -1.15], [x - 0.02, y, -1.05], 0.022, 0.016, { n: 6, stuff: TRIM });
    F.bar([halfW(0.35) * 0.8, 0.09, -0.86], [x - 0.02, y + 0.03, -0.9], 0.012, 0.01, { n: 6, stuff: FRAME });
    const pod = [[z0 + 0.5, 0.004], [z0 + 0.12, 0.05], [z0 - 0.35, 0.062], [z0 - 0.75, 0.045], [z0 - 0.98, 0.012]].map(([z, r]) => [[1, 0], [0.4, 1], [-0.4, 1], [-1, 0], [-0.4, -1], [0.4, -1]].map(([a, b]) => [x + a * r, y + b * r * 1.25, z]));
    F.loft(pod, (q) => F.plate(q, { rise: 0.008, gap: 0.003 }), { closed: true });
    for (let k = 0; k < (fin.twin ? 2 : 1); k++) for (const up of [1, -1]) F.blade({ root: [[x, y, z0 - 0.02 - k * 0.42], [x, y, z0 - c - k * 0.36]], tip: [[x + 0.13 * up * fin.len, y + up * (up > 0 ? 0.4 * fin.rise ** 0.7 : 0.18) * fin.len, z0 - 0.52 * fin.sweep - k * 0.42], [x + 0.13 * up * fin.len, y + up * (up > 0 ? 0.39 * fin.rise ** 0.7 : 0.17) * fin.len, z0 - 0.52 * fin.sweep - 0.22 * fin.chord - k * 0.36]], thick: 0.045, tipThick: 0.01, side: [1, -0.3 * up, 0], strips: 3, rise: 0.007 });
  });
  // bow and stern stand up in a bright point
  F.bar([0, 0.44, 2.4], [0, 0.62, 2.66], 0.028, 0.005, { n: 6, stuff: TRIM }); F.bar([0, 0.44, -2.4], [0, 0.66, -2.58], 0.028, 0.005, { n: 6, stuff: TRIM });
  F.bar([0, -0.05, -1.6], [0, -0.32, -1.6], 0.055, 0.045, { n: 6, stuff: PLATE });
  // ---- the seat, its levers, the dash under the glass
  helm(K, F, S.seat, -0.2, { console: false });
  F.box([-0.27, 0.05, 0.3], [0.27, 0.2, 0.42], { stuff: FRAME });
  for (const sd of [-1, 1]) { const g = new THREE.PlaneGeometry(0.18, 0.09); g.rotateY(Math.PI); g.rotateX(0.7); g.translate(sd * 0.115, 0.23, 0.31); K.screen(g); }
  // ---- the windscreen: three flat panes, raked, in a bright frame
  const foot = [[-0.33, 0.27, 0.12], [-0.17, 0.33, 0.6], [0.17, 0.33, 0.6], [0.33, 0.27, 0.12]], head = [[-0.29, 0.52, -0.06], [-0.13, 0.57, 0.3], [0.13, 0.57, 0.3], [0.29, 0.52, -0.06]], G = K.forge();
  for (let i = 0; i < 3; i++) { G.quad([foot[i], foot[i + 1], head[i + 1], head[i]], STUFF.glass); F.bar(foot[i], foot[i + 1], 0.013, 0.013, { stuff: TRIM }); F.bar(head[i], head[i + 1], 0.011, 0.011, { stuff: TRIM }); }
  for (let i = 0; i < 4; i++) F.bar(foot[i], head[i], 0.011, 0.011, { stuff: i % 3 ? FRAME : TRIM });
  // ---- the engine's ring, held on two arms behind the stern, with coils set round it
  const ER = 0.34, EZ = -L / 2 - 0.32, EY = 0.12;
  F.turned([[ER * 1.0, 0.09], [ER * 1.13, 0.06], [ER * 1.17, 0], [ER * 1.13, -0.07], [ER * 1.0, -0.1], [ER * 0.95, 0], [ER * 1.0, 0.09]], { at: [0, EY, EZ], n: 40, stuff: TRIM, edge: 0.8 });
  for (let k = 0; k < 8; k++) { const a = ((k + 0.5) / 8) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), w = 0.16, p = (t, z, r) => [r * Math.cos(a + t), EY + r * Math.sin(a + t), EZ + z]; F.plate([p(w, 0.06, ER * 1.17), p(-w, 0.06, ER * 1.17), p(-w, -0.07, ER * 1.17), p(w, -0.07, ER * 1.17)].reverse(), { stuff: k % 2 ? PLATE : FRAME, rise: 0.03, gap: 0 }); if (c === s) break; }
  F.bar([0, 0.36, -2.2], [0, EY + ER * 1.1, EZ + 0.04], 0.04, 0.026, { n: 6, stuff: PLATE }); F.bar([0, 0.08, -2.0], [0, EY - ER * 1.1, EZ + 0.04], 0.04, 0.026, { n: 6, stuff: PLATE });
  mesh(F.geometry()); mesh(G.geometry({ shade: 0 }), K.clear([0.45, 0.55, 0.6], 0.28)).renderOrder = 3;
  // what turns in the ring (./jets.js): the nozzle, a smaller ring gimballed in it, with its plasma and its flame
  const jet = jetPivot(body, 0, EY, EZ); K.nozzle(jet, ER * 0.84, { ring: true, long: 5 });

  // its landing gear (./gear.js): down when it is slow and low, folded away in flight
  const gear = createGear(body, GEAR.skiff, S.keel, K.hull); gear.geos.forEach(K.geo);
  return {
    group: K.group, body, wear: K.wear, within: K.within, look: () => K.look, triangles: F.count,
    update(s, { t = 0, night = 0 } = {}) {
      K.place(s, t, night);
      gear.update(s.gear ?? 1);
      aimJets([jet], s.jet);                                               // its nozzle points the way it is driven
    },
    dispose: K.dispose,
  };
}
