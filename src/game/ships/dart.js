// ships/dart.js — THE DART, DRAWN (three.js), from ../ships.js's numbers: a fast two-seater eleven metres long, shaped like
// a spearpoint. Made again on 24 Dec 2026 (Colin: "let's upgrade those 5 ships we've got so far"): a low hull of facets,
// plated over a dark frame, a sharp strake along each side from the point to the wing, wings like blades, square intakes
// beside the cockpit feeding two long engines, a pair of raked fins on them; a faceted canopy in a metal frame over two
// seats in tandem, which lifts as a body comes and shuts over the pilot.
//
// Its frame is the ship's: its middle at the origin, +Z ahead, +X its left.
import * as THREE from 'three';
import { DART as S } from '../ships.js';
import { jetPivot, aimJets } from './jets.js';
import { createGear } from './gear.js';
import { GEAR } from '../ships.js';
import { shipKit, helm, LEATHER } from './hull.js';
import { STUFF, mix3 } from './forge.js';
import { FINS } from './looks.js';

const { plate: PLATE, second: SECOND, trim: TRIM, frame: FRAME, lamp: LAMP } = STUFF;
// along it: z, half its width at the chine, how high its shoulder and its crest are, how deep its keel, half the cockpit's
// opening there (0: none)
const LINES = [
  [-5.5, 0.40, 0.15, 0.20, -0.20, 0], [-4.6, 0.52, 0.24, 0.31, -0.29, 0], [-3.6, 0.62, 0.30, 0.38, -0.36, 0], [-2.6, 0.70, 0.33, 0.43, -0.41, 0], [-1.7, 0.75, 0.33, 0.45, -0.44, 0],
  [-0.95, 0.76, 0.32, 0.42, -0.45, 0.16], [0, 0.75, 0.31, 0.36, -0.45, 0.36], [1.2, 0.70, 0.29, 0.34, -0.43, 0.42], [2.2, 0.60, 0.26, 0.31, -0.38, 0.33], [2.95, 0.51, 0.22, 0.28, -0.33, 0.10],
  [3.8, 0.38, 0.15, 0.20, -0.25, 0], [4.7, 0.21, 0.07, 0.10, -0.15, 0], [5.5, 0.02, 0.0, 0.01, -0.02, 0],
];
const RIM = 0.32, RISE = 0.36;                                     // the canopy: its foot, its height over that

export function createDartArt({ lite = false, look = null } = {}) {
  const K = shipKit('dart', S, { lite, look, unit: 0.1, seed: 11, size: { grain: 2.6, seam: 0.42 }, half: [1.1, 0.5, 5.5] }), { body, mesh } = K, fin = FINS[K.look.fins];
  const F = K.forge();
  // ---- the hull: keel, chine, shoulder, crest, plated; open over the cockpit
  F.both(() => {
    const rows = LINES.map(([z, w, sh, top, keel, open]) => [[0, keel, z], [w * 0.52, keel * 0.9, z], [w, -0.05, z], [w * 0.93, 0.05, z], [w * 0.66, sh, z], [open, open ? RIM : top, z]]);
    F.loft(rows, (q, i, j) => {
      if (j === 2) { F.plate(q, { stuff: TRIM, rise: 0.02, gap: 0.004 }); return; }                    // the chine: one bright line from tail to point
      if (j <= 1) { F.panels(q, { size: 0.75, stuff: SECOND, rise: 0.028, bare: i < 9 && j === 0 ? 0.12 : 0 }); return; }
      if (j === 3 && i >= 1 && i <= 3) { F.vent(q, { slats: 9, along: true, depth: 0.07 }); return; }   // heat out of the engines' sides
      F.panels(q, { size: j === 4 ? 0.7 : 0.9, rise: 0.036, seconds: 0.14, bare: i < 5 ? 0.07 : 0, cut: 0.05 });
    }, { from: (i) => [0, -0.02, (LINES[i][0] + LINES[i + 1][0]) / 2] });
    // the cockpit's inside wall, from the rim down to its floor
    const inside = LINES.slice(5, 10).map(([z, , , , , o]) => [[o, RIM, z], [o * 0.94, -0.3, z]]);
    for (let i = 0; i < inside.length - 1; i++) { const [a, b] = inside[i], [c, d] = inside[i + 1]; F.quad([a, b, d, c], FRAME, [0.6, 0, 0, 0.6]); F.quad([[0, -0.3, a[2]], [0, -0.3, c[2]], d, b], FRAME); }
    { const [a, b] = inside.at(-1); F.quad([[0, RIM, a[2]], a, b, [0, -0.3, b[2]]], FRAME); }          // closed at its front: from the seat it would be seen through
    for (let i = 5; i < 9; i++) F.bar([LINES[i][5], RIM + 0.012, LINES[i][0]], [LINES[i + 1][5], RIM + 0.012, LINES[i + 1][0]], 0.022, 0.022, { n: 6, stuff: TRIM });
    // the strake: a long thin blade growing out of the nose into the wing
    F.blade({ root: [[0.36, 0.0, 3.7], [0.72, 0.0, -1.2]], tip: [[1.22, 0.02, -0.5], [1.26, 0.02, -1.2]], thick: 0.1, tipThick: 0.03, strips: 4 });
    // the engines: a square mouth beside the cockpit's back, a long eight-sided body behind it
    const eng = [[-0.7, 0.20, 0.17], [-1.0, 0.235, 0.2], [-2.4, 0.25, 0.235], [-4.2, 0.24, 0.235], [-5.35, 0.2, 0.2], [-5.95, 0.165, 0.165]].map(([z, a, b]) => {
      const cx = 0.86 - 0.02 * z * -1 * 0.4, cy = 0.17; return [[1, 0.45], [0.45, 1], [-0.45, 1], [-1, 0.45], [-1, -0.45], [-0.45, -1], [0.45, -1], [1, -0.45]].map(([x, y]) => [cx + x * a, cy + y * b, z]); });
    F.loft(eng, (q, i, j) => { if (i === 2 && (j === 0 || j === 7) ) F.vent(q, { slats: 16, along: true, depth: 0.05, frame: 0.035 }); else F.panels(q, { size: 0.85, rise: 0.026, stuff: i === 0 || i === 4 ? TRIM : PLATE, seconds: 0.12, bare: i === 3 ? 0.1 : 0 }); }, { closed: true });
    { const m = eng[0]; for (let j = 0; j < 8; j++) { const a = m[j], b = m[(j + 1) % 8], c = [eng[0].reduce((s, p) => s + p[0] / 8, 0), 0.17, -1.15]; F.quad([a, b, mix3(b, c, 0.5).map((v, k) => (k === 2 ? -1.1 : v)), mix3(a, c, 0.5).map((v, k) => (k === 2 ? -1.1 : v))], FRAME, [0.9, 0.9, 0, 0]); F.tri(mix3(a, c, 0.5).map((v, k) => (k === 2 ? -1.1 : v)), mix3(b, c, 0.5).map((v, k) => (k === 2 ? -1.1 : v)), [c[0], c[1], -0.95], TRIM, [0.2, 0.2, 1]); } }
    // the wings and the fins, as this ship's are chosen
    const many = fin.twin ? 2 : 1;
    for (let k = 0; k < many; k++) {
      const z0 = -1.5 - k * 1.55, c = (fin.twin ? 1.25 : 2.55) * fin.chord, x1 = 0.75 + 2.2 * fin.len, back = 2.15 * fin.sweep;
      F.blade({ root: [[0.72, 0.03, z0], [0.72, 0.03, z0 - c]], tip: [[x1, 0.03 + 0.09 * fin.rise, z0 - back], [x1 - 0.04, 0.03 + 0.09 * fin.rise, z0 - back - c * 0.2]], thick: 0.15, tipThick: 0.025, strips: 6, inlay: 1 });
    }
    F.blade({ root: [[0.92, 0.38, -3.5], [0.92, 0.36, -5.0]], tip: [[0.92 + 0.34 * fin.len, 0.38 + 0.62 * fin.rise, -3.5 - 1.55 * fin.sweep], [0.92 + 0.34 * fin.len, 0.38 + 0.6 * fin.rise, -3.5 - 1.55 * fin.sweep - 0.32 * fin.chord]], thick: 0.085, tipThick: 0.02, side: [0.88, -0.47, 0], strips: 4 });
    F.plate([[0.60, 0.075, 3.05], [0.44, 0.075, 3.62], [0.42, 0.115, 3.62], [0.58, 0.125, 3.05]].reverse(), { stuff: LAMP, rise: 0.012, gap: 0 });      // a lamp's slit in the cheek
  });
  // ---- down its back a raised spine, with a slot of light in it
  F.loft([[-4.9, 0.05, 0.34], [-4.2, 0.13, 0.46], [-2.2, 0.17, 0.56], [-1.15, 0.13, 0.58], [-0.98, 0.10, 0.44]].map(([z, w, y]) => [[-w * 1.7, y - 0.17, z], [-w, y, z], [w, y, z], [w * 1.7, y - 0.17, z]]), (q, i, j) => (j === 1 && i === 1 ? F.vent(q, { slats: 18, along: true, depth: 0.05, frame: 0.03 }) : F.panels(q, { size: 0.8, rise: 0.022, stuff: j === 1 ? SECOND : PLATE })), { from: (i) => [0, 0.2, -3] });
  // its tail closed: a plate of machinery between the engines
  F.works([[0.36, -0.17, -5.5], [-0.36, -0.17, -5.5], [-0.28, 0.17, -5.5], [0.28, 0.17, -5.5]], { many: 16, high: 0.12 });
  // ---- inside: the pilot's seat and the one behind it, the console under the glass
  helm(K, F, S.seat, -0.3, { console: false, cloth: LEATHER }); helm(K, F, S.rear, -0.3, { console: false, cloth: LEATHER, stick: false });
  F.box([-0.27, 0.0, 2.3], [0.27, 0.16, 2.55], { stuff: FRAME });
  for (const sd of [-1, 1]) { const g = new THREE.PlaneGeometry(0.2, 0.11); g.rotateY(Math.PI); g.rotateX(0.45); g.translate(sd * 0.125, 0.21, 2.33); K.screen(g); }
  mesh(F.geometry());
  // ---- the canopy: flat panes in a metal frame, hinged at its back
  const hinge = new THREE.Group(); hinge.position.set(0, RIM, -0.95); body.add(hinge);
  { const G = K.forge(), W = K.forge(), arch = LINES.slice(5, 10).map(([z, , , , , o], i) => { const h = [0.17, RISE * 0.96, RISE, RISE * 0.72, 0.05][i]; return [[o, 0], [o * 0.86, h * 0.62], [o * 0.36, h], [-o * 0.36, h], [-o * 0.86, h * 0.62], [-o, 0]].map(([x, y]) => [x, y + 0.015, z + 0.95]); });
    G.loft(arch, (q) => G.quad(q, STUFF.glass), { from: (i) => [0, 0, arch[i][0][2] + 0.4] });
    for (let i = 0; i < arch.length; i++) for (let j = 0; j < 5; j++) W.bar(arch[i][j], arch[i][j + 1], i === 0 || i === 4 ? 0.03 : 0.017, undefined, { n: 6, stuff: i % 2 ? TRIM : FRAME, ends: false });
    for (let j = 0; j < 6; j++) for (let i = 0; i < arch.length - 1; i++) W.bar(arch[i][j], arch[i + 1][j], j === 0 || j === 5 ? 0.028 : 0.014, undefined, { n: 6, stuff: j === 0 || j === 5 ? TRIM : FRAME, ends: false });
    mesh(G.geometry({ shade: 0 }), K.clear([0.2, 0.26, 0.3], 0.42), hinge).renderOrder = 3; mesh(W.geometry({ shade: 0 }), K.hull, hinge); }
  // ---- its nozzles, each gimballed behind its engine (./jets.js)
  const jets = [-1, 1].map((sd) => jetPivot(body, sd * 0.908, 0.17, -5.98));
  for (const j of jets) K.nozzle(j, 0.17, { long: 13, petals: 10 });
  // its landing gear (./gear.js): down when it is slow and low, folded away in flight
  const gear = createGear(body, GEAR.dart, S.keel, K.hull); gear.geos.forEach(K.geo);
  let open = 1;
  return {
    group: K.group, body, wear: K.wear, within: K.within, look: () => K.look, triangles: F.count,
    update(s, { t = 0, dt = 0, aboard = false, night = 0 } = {}) {
      K.place(s, t, night);
      gear.update(s.gear ?? 1);
      aimJets(jets, s.jet);                                                // its nozzles point the way it is driven
      open += ((aboard ? 0 : 1) - open) * (1 - Math.exp(-4 * dt));         // the canopy lifts while it waits, and shuts over a pilot
      hinge.rotation.x = -0.75 * open;
    },
    dispose: K.dispose,
  };
}
