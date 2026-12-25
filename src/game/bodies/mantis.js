// mantis.js — THE MANTIS: tall, jade, patient.
//
// The third of the five kinds (../kinds.js); its five choices are antennae,
// shell, wings, build and wear. On the two-legged rig (./biped.js), with long
// legs whose knees bend backward; two taking arms held up and folded, two
// small hands below them; wings that lie down its back and open when it
// leaves the ground; antennae that lean with its speed.
//
// The picture it was drawn from is ../art/v2/mantis.webp. Ancient: the pleated
// sash. Now: the bands of alloy. To come: a people who are not us. Made again
// on 25 Dec 2026, by the hand that made the people (../figures/): plates that
// lie over plates, an eye that finds whoever looks at it, thorns, a net of
// veins in its wings, and under them clear ones that open when it flies.
import * as THREE from 'three';
import { SHELL, THREAD } from '../kinds.js';
import { loft, limb, ball, hoop, placed, kit, pipe, through, panel, on, mirrored } from '../shape.js';
import { chitinStuff, facetStuff, wingStuff, clothStuff, plateStuff, threadStuff } from '../figures/stuffs.js';
import { skin, sheet, told, thorn } from '../figures/forms.js';
import { hanger } from '../figures/garb.js';
import { createBiped } from './biped.js';
import { bodyOf, node, wide, sided, oval } from './common.js';

const PI = Math.PI, sat = (x) => Math.min(1, Math.max(0, x));
// how a build differs from the slender one: its height, its width, its depth, how thick its limbs are
const BUILDS = { slender: [1, 1, 1, 1], stick: [1.06, 0.8, 0.8, 0.72], shield: [0.97, 1.32, 1.1, 1.1], small: [0.8, 0.96, 0.96, 0.96], great: [1.18, 1.1, 1.1, 1.16] };
const LEGS = { thigh: 0.48, shin: 0.52, ankle: 0.06, ball: 0.08, hip: 0.088, stand: 1.0, pivot: 1.0, knee: -1 };

const PELVIS = [[-0.085, 0.05, 0.05], [-0.01, 0.108, [0.07, 0.076]], [0.06, 0.092, [0.06, 0.066]], [0.1, 0.066, [0.052, 0.056]]];
// a chest that is a shield: a narrow waist under wide shoulders
const THORAX = [[-0.03, 0.06, [0.05, 0.054]], [0.07, 0.052, [0.046, 0.05]], [0.17, 0.074, [0.06, 0.056]], [0.27, 0.11, [0.074, 0.064]], [0.345, 0.128, [0.07, 0.064]], [0.395, 0.11, [0.054, 0.056]], [0.43, 0.05, [0.034, 0.036], -0.002]];
// a head that is a wedge: wide across the eyes, its mouth a point, low and forward
const HEAD = [[-0.028, 0.014, [0.022, 0.014], 0.07], [0.014, 0.036, [0.042, 0.025], 0.053], [0.063, 0.067, [0.059, 0.042], 0.028], [0.112, 0.092, [0.064, 0.053], 0.008], [0.147, 0.09, [0.056, 0.05], 0]];
const THIGH = [[0, 0.064, 0.07], [0.3, 0.068, 0.076], [0.75, 0.044, 0.048], [1, 0.03, 0.032]];
const SHIN = [[0, 0.028, 0.03], [0.15, 0.031, 0.035], [0.5, 0.021, 0.023], [1, 0.016, 0.017]];
// the wings: how long, how wide, and their outline down their length
const WINGS = {
  folded: [0.76, 0.09, [[0, 0.3, 0.01], [0.12, 0.8, 0.016], [0.45, 1, 0.018], [0.8, 0.72, 0.014], [1, 0.12, 0.006]]],
  short: [0.44, 0.08, [[0, 0.3, 0.01], [0.15, 0.85, 0.016], [0.5, 1, 0.017], [0.85, 0.7, 0.012], [1, 0.15, 0.006]]],
  fan: [0.54, 0.17, [[0, 0.12, 0.008], [0.2, 0.55, 0.012], [0.6, 1, 0.012], [0.9, 0.8, 0.01], [1, 0.3, 0.006]]],
  leaf: [0.7, 0.1, [[0, 0.08, 0.006], [0.2, 0.7, 0.012], [0.45, 1, 0.013], [0.8, 0.5, 0.01], [1, 0.03, 0.003]]],
};
// an antenna (the left one), from its root: the points it passes through, how thick it is at each end
const ANTENNAE = {
  arcs: [[[0, 0, 0], [0.03, 0.14, 0.005], [0.055, 0.27, -0.04], [0.065, 0.36, -0.13], [0.06, 0.4, -0.25], [0.05, 0.39, -0.36]], 0.005, 0.0014],
  whips: [[[0, 0, 0], [0.03, 0.12, -0.01], [0.07, 0.22, -0.1], [0.1, 0.27, -0.28], [0.12, 0.26, -0.5], [0.13, 0.2, -0.72]], 0.0045, 0.001],
  plumes: [[[0, 0, 0], [0.03, 0.12, 0], [0.06, 0.23, -0.05], [0.075, 0.3, -0.13]], 0.006, 0.003],
  curls: [[[0, 0, 0], [0.03, 0.15, 0], [0.05, 0.28, -0.03], ...Array.from({ length: 14 }, (_, i) => { const a = 0.45 * i - 1.2, r = 0.07 - 0.0042 * i; return [0.05 + 0.001 * i, 0.34 + r * Math.sin(a), -0.09 - r * Math.cos(a) + 0.02]; })], 0.005, 0.002],
  horns: [[[0, 0, 0], [0.02, 0.07, 0.01], [0.035, 0.13, 0], [0.04, 0.18, -0.03]], 0.011, 0.0015],
};

export function createMantis(look, { lite = false } = {}) {
  const [s, kw, kd, kl] = BUILDS[look.build] || BUILDS.slender, kx = 0.4 + 0.6 * kw;
  const rig = createBiped({ scale: s, build: LEGS, waist: 0.06, shoulder: [0.146 * kx, 0.365, 0.006], upper: 0.2, fore: 0.3, neck: [0, 0.5, 0] });
  const { hips, torso, head, legs, arms, build: B } = rig, K = kit(), cloths = [], draw = [], hang = hanger({ rig, K, lite, scale: s, cloths, draw });
  const [main, second] = SHELL[look.shell] || SHELL.jade, wear = look.wear, banded = wear !== 'bare', col = new THREE.Color(main), two = new THREE.Color(second), night = look.shell === 'night', mix = (a, b, k) => a.clone().lerp(new THREE.Color(b), k);
  const M = {
    shell: K.mat(chitinStuff({ color: mix(col, look.shell === 'orchid' ? '#8c2f66' : look.shell === 'ghost' ? '#5d6a58' : '#0f4a2c', night ? 0 : 0.34), second: two, lite })), pale: K.mat(chitinStuff({ color: mix(col, second, night ? 0.35 : 0.62), second: mix(two, '#ffffff', 0.3), lite, joint: 0.6 })), dark: K.mat(chitinStuff({ color: mix(col, '#120c0a', 0.78), second: two, lite, joint: 0 })),
    eye: K.mat(facetStuff({ color: mix(col, '#7a4a12', night ? 0.05 : 0.62), glow: mix(two, night ? '#7fd0ff' : '#ffb648', 0.6), lite })), alloy: K.mat(plateStuff({ color: '#d2a24c', metalness: 1, roughness: 0.3, crackle: 0, lite })),
  };
  const q = lite ? 0.55 : 1, sg = (n) => Math.max(5, Math.round(n * q)), piece = (bone, mat, len, shape, seg = 22, sub = 6, sd = 0) => { const g = told(limb(len, shape, { seg: sg(seg), sub: Math.max(2, Math.round(sub * q)) })); return K.put(bone, mat, sd < 0 ? mirrored(g) : g); };
  const body = wide(THORAX, kw, kd), many = wear === 'bands';
  const band = (bone, r, y, squash = [1, 1]) => { for (const d of many ? [-0.007, 0.007] : [0]) K.put(bone, M.alloy, placed(hoop(r, many ? 0.0034 : 0.0044, squash, sg(32)), [0, y + d, 0])); };
  const thorns = (bone, mat, list, sd = 1) => { for (const [at, d, l, r, bend] of list) { const g = thorn(at, d, l, r, bend, lite ? 4 : 6); K.put(bone, mat, sd < 0 ? mirrored(g) : g); } };

  // the thread of light that runs through everything made here: in them it is a line round the face, down the breast and along the wings
  const gold = K.mat(threadStuff({ color: THREAD[look.thread] || THREAD.gold, lite })), thread = (bone, pts, r = 0.0011) => { const g = pipe(pts, { radius: () => r, seg: lite ? 4 : 6 }), P = g.attributes.position, m = P.count / pts.length, A = new Float32Array(2 * P.count); let d = 0; for (let i = 0; i < pts.length; i++) { if (i) d += Math.hypot(...pts[i].map((c, k) => c - pts[i - 1][k])); for (let j = 0; j < m; j++) A.set([d, r * s], 2 * (i * m + j)); } g.setAttribute('aRun', new THREE.BufferAttribute(A, 2)); return K.own(bone, g, gold); };
  // ── the legs: a thigh that swells and thins, a shin of thorns, a foot of beads with two claws
  K.put(hips, M.shell, told(loft(wide(PELVIS, kw, kd), { seg: sg(32), sub: 5, cap: [0.8, 0.5] })));
  for (const l of legs) {
    piece(l.hip, M.shell, B.thigh, wide([[0, 0.052, 0.058], [0.10, 0.066, 0.074], [0.32, 0.066, 0.075, -0.004], [0.62, 0.046, 0.052, -0.006], [0.86, 0.030, 0.033], [0.95, 0.029, 0.032], [1, 0.024, 0.026]], kl), 26, 6);
    for (const sd of [1, -1]) K.put(l.knee, M.pale, placed(ball([0.012 * kl, 0.034 * kl, 0.035 * kl], sg(18)), [sd * 0.024 * kl, 0, 0]));                                  // the hinge: a lobe to each side
    K.put(l.knee, M.dark, ball([0.024 * kl, 0.027 * kl, 0.028 * kl], sg(16)));
    piece(l.knee, M.shell, B.shin - 0.015, wide([[0, 0.022, 0.024], [0.08, 0.028, 0.031], [0.2, 0.029, 0.034, 0.002], [0.55, 0.020, 0.023], [0.93, 0.0155, 0.017], [1, 0.019, 0.020]], kl), 20, 6);
    thorns(l.knee, M.dark, Array.from({ length: lite ? 8 : 16 }, (_, i, n = lite ? 4 : 8) => { const e = i % 2 ? 1 : -1, t = 0.16 + 0.66 * (Math.floor(i / 2) / n); return [[e * 0.010 * kl, -t * B.shin, 0.022 * kl * (1.2 - 0.5 * t)], [e * 0.35, -0.75, 0.65], 0.030 - 0.012 * t, 0.0036, [0, -0.2, 0]]; }));
    for (const y of [0.42, -0.42]) { const c = Math.cos(y), z = Math.sin(y), P = through([[0, 0.012, 0], [0.024 * z, -0.016, 0.030 * c], [0.075 * z, -0.040, 0.085 * c], [0.110 * z, -0.049, 0.125 * c]], 7); K.put(l.ankle, M.shell, pipe(P, { radius: (t) => 0.0135 * (1 - 0.42 * t) * (0.80 + 0.26 * Math.abs(Math.sin(PI * 3 * t))), seg: sg(12) })); for (const e of [1, -1]) thorns(l.ankle, M.dark, [[[0.110 * z + e * 0.004, -0.049, 0.125 * c], [z + e * 0.35, 0.1, c], 0.026, 0.0045, [0, -0.38, 0]]]); }
    K.put(l.ankle, M.shell, pipe(through([[0, 0.01, 0], [0, -0.022, -0.026], [0, -0.048, -0.062]], 6), { radius: (t) => 0.0125 * (1 - 0.5 * t), seg: sg(10) })); thorns(l.ankle, M.dark, [[[0, -0.048, -0.062], [0, -0.1, -1], 0.018, 0.0055, [0, -0.3, 0]]]);
    if (banded) band(l.hip, 0.052 * kl, -0.29, [1, 1.12]);
    if (many) { band(l.hip, 0.061 * kl, -0.22, [1, 1.12]); band(l.knee, 0.0215 * kl, -0.4); band(l.knee, 0.0205 * kl, -0.44); }
    rig.capsule(l.hip, [0, 0, 0], l.knee, [0, 0, 0], 0.075 * kl); rig.capsule(l.knee, [0, 0, 0], l.ankle, [0, 0, 0], 0.036 * kl);
  }
  rig.capsule(hips, [-0.04, -0.01, 0], hips, [0.04, -0.01, 0], 0.095 * Math.max(kw, kd));

  // ── the body: plates that lie over one another in front, a long shield down its back with a comb of thorns at its rim
  K.put(torso, M.shell, told(loft(body, { seg: sg(44), sub: 5 }))); const flesh = on(body);
  const rows = 6; for (let i = 0; i < rows; i++) { const y0 = 0.005 + i * 0.066, y1 = y0 + 0.078, w = 0.50 + 0.085 * i; K.put(torso, M.pale, told(skin(sg(26), sg(10), (u, v) => { const a = (2 * u - 1), y = y0 + 0.020 * Math.abs(a) ** 2.2 + (y1 - y0 - 0.020 * Math.abs(a) ** 2.2) * v, lip = Math.min(1, Math.min(1 - Math.abs(a), v * 1.0 + 0.0, 1) * 8); return flesh(Math.min(0.425, y), PI / 2 - a * w * (0.75 + 0.25 * oval(0.5 + 0.5 * v, 0.5)), 0.0035 + 0.0065 * Math.sqrt(Math.max(0, 1 - (1 - lip) ** 2)) * (1 - 0.7 * v) - (v < 0.001 ? 0.006 : 0)); }, { round: false }))); }
  const back = (u, v) => { const a = 2 * u - 1, y = 0.060 + 0.372 * v, w = 1.45 * (0.52 + 0.48 * Math.sin(PI * Math.min(1, 0.22 + 0.62 * v))), rim = Math.min(1, Math.min(1 - Math.abs(a), v * 1.4, (1 - v) * 3) * 9), p = flesh(Math.min(0.428, y), 1.5 * PI + a * w, -0.002 + 0.015 * Math.sqrt(Math.max(0, 1 - (1 - rim) ** 2)) + 0.009 * Math.exp(-((a / 0.07) ** 2)) * Math.sin(PI * v)); return p; };
  K.put(torso, M.shell, told(skin(sg(44), sg(30), back, { round: false }))); for (const e of [0, 1]) for (let i = 1; i < (lite ? 8 : 15); i++) { const p = back(e, i / (lite ? 8 : 15)); thorns(torso, M.dark, [[p, [e ? 1 : -1, -0.35, 0.1], 0.011, 0.0032, [0, -0.3, 0]]]); }
  // a neck of rings
  for (let i = 0; i < 6; i++) K.put(torso, i % 2 ? M.pale : M.shell, placed(ball([0.0290 - 0.0008 * i, 0.0125, 0.0305 - 0.0008 * i], sg(22)), [0, 0.432 + i * 0.0165, 0.001 * i]));
  if (banded) { band(torso, 0.0325, 0.440); band(torso, 0.0300, 0.473); }
  if (many) { band(torso, 0.0290, 0.506); band(torso, 0.066 * kw, 0.07, [1, 0.90 * kd / kw]); }

  // ── the head: a wedge, a face laid on it, jaws and their feelers, three small eyes in a triangle between two great ones
  K.put(head, M.shell, told(loft(HEAD, { seg: sg(44), sub: 7, cap: [0.6, 0.6] }))); const face = on(HEAD);
  K.put(head, M.pale, told(skin(sg(24), sg(16), (u, v) => { const a = 2 * u - 1, w = 0.62 - 0.12 * v + 0.10 * Math.sin(PI * v), rim = Math.min(1, Math.min(1 - Math.abs(a), v, 1 - v) * 7); return face(0.012 + 0.092 * v, PI / 2 + a * -w, 0.0005 + 0.0045 * Math.sqrt(Math.max(0, 1 - (1 - rim) ** 2))); }, { round: false })));
  K.put(head, M.shell, placed(ball([0.0165, 0.0135, 0.010], sg(18)), [0, 0.002, 0.092])); K.put(head, M.pale, placed(ball([0.011, 0.013, 0.007], sg(16)), [0, -0.016, 0.090]));
  thread(head, Array.from({ length: 49 }, (_, i) => { const a = (i / 48) * 2 * PI, c = Math.cos(a), e = Math.sin(a), v = 0.5 - 0.5 * Math.sign(c) * Math.abs(c) ** 0.45, w = 0.62 - 0.12 * v + 0.10 * Math.sin(PI * v); return face(0.0115 + 0.093 * v, PI / 2 - Math.sign(e) * Math.abs(e) ** 0.45 * (w + 0.02), 0.0016); }));
  for (const [x, y, z] of [[0, 0.142, 0.056], [0.0125, 0.158, 0.046], [-0.0125, 0.158, 0.046]]) { K.put(head, M.alloy, placed(ball([0.0058, 0.0058, 0.0045], sg(12)), [x, y, z - 0.0015])); K.put(head, M.eye, placed(ball([0.0046, 0.0046, 0.0046], sg(12)), [x, y, z])); }
  const feelers = [], talk = [], eyes = [];
  for (const sd of [1, -1]) {
    // (each eye is its own shape, so that its point looks from its own middle)
    const eg = ball([0.037, 0.061, 0.045], lite ? 24 : 40), eye = K.own(head, eg, M.eye); eye.position.set(sd * 0.076, 0.118, 0.026); eye.rotation.set(0.25, 0, -sd * 0.55); eyes.push(eye); K.put(head, M.dark, placed(placed(ball([0.0375, 0.0635, 0.036], sg(28)), [0, 0, -0.004]), [sd * 0.0725, 0.117, 0.024], [0.25, 0, -sd * 0.55]));
    K.put(head, M.dark, sided(sd, pipe(through([[0.012, 0.004, 0.086], [0.017, -0.016, 0.090], [0.004, -0.030, 0.092]], 5), { radius: (t) => 0.0065 * (1 - 0.75 * t), seg: sg(10) })));
    const jaw = node(head, [sd * 0.014, -0.004, 0.078]); for (const [k, r] of [[1, 0.0030], [0.66, 0.0024]]) K.put(jaw, M.pale, sided(sd, pipe(through([[0, 0, 0], [0.012 * k, -0.020 * k, 0.006], [0.010 * k, -0.040 * k, 0.010], [0.001, -0.054 * k, 0.012 * k]], 5), { radius: (t) => r * (1 - 0.35 * t) * (0.85 + 0.3 * Math.abs(Math.sin(PI * 3 * t))), seg: sg(8) }))); talk.push({ n: jaw, sd });
    const n = node(head, [sd * 0.030, 0.163, 0.018]), [line, r0, r1] = ANTENNAE[look.antennae] || ANTENNAE.arcs, pts = through(line, lite ? 4 : line.length > 8 ? 4 : 12), beads = look.antennae === 'horns' ? 9 : 26; K.put(n, M.pale, ball([0.0088, 0.0075, 0.0088], sg(14)));
    K.put(n, look.antennae === 'horns' ? M.dark : M.shell, sided(sd, pipe(pts, { radius: (t) => (r0 + (r1 - r0) * t) * (lite ? 1 : 0.86 + 0.22 * Math.abs(Math.sin(PI * beads * t))), seg: sg(9) })));
    if (look.antennae === 'plumes') { const m = pts.length; for (let i = Math.round(m * 0.18); i < m; i++) for (const o of [1, -1]) { const p = pts[i], l = 0.056 * Math.sin(PI * (0.16 + 0.80 * i / m)); K.put(n, M.pale, sided(sd, pipe(through([p, [p[0] + o * l * 0.6, p[1] + 0.012, p[2] - 0.008], [p[0] + o * l, p[1] + 0.030, p[2] - 0.022]], 3), { radius: (t) => 0.0016 * (1 - 0.7 * t), seg: 4 }))); } }
    feelers.push({ n, sd });
  }

  // ── the taking arms (on the rig's arms), and the two small ones under them
  const spot = new THREE.CircleGeometry(1, sg(24));
  for (const a of arms) {
    const sd = a.side;
    K.put(a.shoulder, M.pale, ball([0.036 * kl, 0.036 * kl, 0.038 * kl], sg(22)));
    piece(a.shoulder, M.shell, 0.2, wide([[0, 0.027, 0.031], [0.3, 0.029, 0.034], [0.8, 0.021, 0.024], [1, 0.019, 0.021]], kl), 20, 5);
    for (const [r, m, z] of [[0.0165, M.dark, 0.0300], [0.0105, M.alloy, 0.0318], [0.0055, M.eye, 0.0335]]) K.put(a.shoulder, m, placed(ball([r * kl, r * 1.25 * kl, 0.0045], sg(18)), [-sd * 0.006 * kl, -0.068, z * kl], [0.04, 0, 0]));           // an eye that is no eye, where it shows when the arm is raised
    if (banded) band(a.shoulder, 0.0245 * kl, -0.150, [1, 1.12]);
    if (many) band(a.shoulder, 0.0275 * kl, -0.120, [1, 1.14]);
    K.put(a.elbow, M.dark, ball([0.021 * kl, 0.022 * kl, 0.024 * kl], sg(14)));
    piece(a.elbow, M.shell, 0.3, wide([[0, 0.019, 0.021], [0.10, 0.028, 0.040], [0.30, 0.033, 0.051], [0.66, 0.028, 0.043], [0.92, 0.018, 0.026], [1, 0.016, 0.021]], kl), 26, 6);
    K.put(a.elbow, M.pale, sided(sd, placed(told(limb(0.25, wide([[0, 0.006, 0.012], [0.3, 0.012, 0.036], [0.7, 0.010, 0.030], [1, 0.004, 0.010]], kl), { seg: sg(16), sub: 5 })), [-0.0235 * kl, -0.024, 0])));             // its inner side, a groove the blade shuts in
    thorns(a.elbow, M.dark, Array.from({ length: lite ? 12 : 22 }, (_, i, n = lite ? 6 : 11) => { const j = Math.floor(i / 2), t = 0.16 + 0.76 * (j / n), e = i % 2 ? 1 : -1, w = 1 - ((t - 0.35) / 0.8) ** 2; return [[-0.022 * kl * w, -0.3 * t, e * 0.031 * kl * w], [-1, -0.25, e * 0.40], j % 2 ? 0.016 : 0.030, 0.0042, [0, -0.25, 0]]; }), sd);
    // the blade: it curves in at its point, with a row of thorns down each edge that closes on the arm
    K.put(a.hand, M.dark, ball([0.0165 * kl, 0.0165 * kl, 0.0185 * kl], sg(14)));
    piece(a.hand, M.pale, 0.25, wide([[0, 0.013, 0.018], [0.3, 0.0145, 0.026, 0, 2, -0.002], [0.8, 0.0095, 0.0165, 0, 2, -0.010], [1, 0.006, 0.0085, 0, 2, -0.018]], kl), 18, 6, sd);
    thorns(a.hand, M.dark, [[[-0.017 * kl, -0.244, 0], [-0.30, -1, 0], 0.074, 0.0080, [-0.42, 0.10, 0]], ...Array.from({ length: lite ? 12 : 22 }, (_, i, n = lite ? 6 : 11) => { const j = Math.floor(i / 2), t = 0.10 + 0.88 * (j / n), e = i % 2 ? 1 : -1; return [[(-0.009 - 0.010 * t * t) * kl, -0.25 * t, e * 0.0135 * kl * (1.15 - 0.55 * t)], [-1, -0.45, e * 0.30], 0.014 + 0.010 * t, 0.0032, [0, -0.35, 0]]; })], sd);
  }
  void spot; const small = [1, -1].map((sd) => {
    const sh = node(torso, [sd * 0.082 * kx, 0.2, 0.016]), el = node(sh, [0, -0.22, 0]), hd = node(el, [0, -0.22, 0]);
    K.put(sh, M.pale, ball([0.0225 * kl, 0.0225 * kl, 0.0225 * kl], sg(18)));
    piece(sh, M.shell, 0.215, wide([[0, 0.016], [0.25, 0.0205], [0.8, 0.0135], [1, 0.013]], kl), 16, 5);
    K.put(el, M.pale, ball([0.0155 * kl, 0.0165 * kl, 0.0155 * kl], sg(14)));
    piece(el, M.shell, 0.215, wide([[0, 0.0115], [0.25, 0.0155], [0.85, 0.0095], [1, 0.0100]], kl), 14, 5);
    if (banded) band(el, 0.0115 * kl, -0.180);
    if (many) band(el, 0.0130 * kl, -0.145);
    K.put(hd, M.pale, told(limb(0.045, [[0, 0.0095, 0.0115], [0.6, 0.0105, 0.0165], [1, 0.0075, 0.0150]], { seg: sg(14), sub: 4 })));
    const fingers = [-0.0125, 0, 0.0125].map((z, i) => { const f = node(hd, [0, -0.042, z]); K.put(f, M.shell, sided(sd, pipe(through([[0, 0.004, 0], [-0.003, -0.018, z * 0.25], [-0.011, -0.036, z * 0.35], [-0.024, -0.052 - (i === 1 ? 0.004 : 0), z * 0.3]], 5), { radius: (t) => 0.0052 * (1 - 0.55 * t) * (0.86 + 0.2 * Math.abs(Math.sin(PI * 3 * t))), seg: sg(9) }))); return f; });
    return { sh, el, sd, fingers };
  });

  // ── the abdomen: plate over plate to its end; the wings lying on it, and the clear ones folded under them
  const belly = node(hips, [0, 0.03, -0.05 * kd]), wings = [], NB = 8;
  K.put(belly, M.shell, skin(sg(36), lite ? 32 : 72, (u, v) => { const t = v * NB, f = t - Math.floor(Math.min(NB - 1e-6, t)), a = u * 2 * PI, r = (0.030 + 0.030 * Math.sin(PI * Math.min(1, 0.10 + 0.86 * v)) ** 0.8) * (1 - 0.80 * v ** 5) * (0.93 + 0.10 * f ** 0.6 - (f > 0.93 ? 0.09 * (f - 0.93) / 0.07 : 0)) * (v === 1 ? 0.05 : 1); return [Math.cos(a) * r * kw, -0.52 * v, -Math.sin(a) * r * 0.80 * kd]; }));
  for (const sd of [1, -1]) K.put(belly, M.pale, sided(sd, pipe(through([[0.008, -0.49, 0], [0.026, -0.53, 0.004], [0.040, -0.565, 0.016]], 5), { radius: (t) => 0.0044 * (1 - 0.7 * t), seg: sg(8) })));
  let clear = null; if (WINGS[look.wings]) {
    const [len, w, line] = WINGS[look.wings], shape = line.map(([t, k, d]) => [t, k * w, d]), leaf = look.wings === 'leaf', fan = look.wings === 'fan';
    clear = K.mat(wingStuff({ color: mix(two, '#ffffff', 0.35), second: mix(col, second, 0.5), vein: mix(new THREE.Color('#c08a3a'), second, 0.25), clear: true, lite, long: len * 1.02, wide: fan ? 2.0 : 1.55 }));
    for (const sd of [1, -1]) {
      const n = node(hips, [sd * 0.04 * kw, 0.08, -0.062 * kd]), g = told(limb(len, shape, { seg: sg(30), sub: 7 })), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) / w, y = -P.getY(i) / len; P.setZ(i, P.getZ(i) * 0.42 - 0.026 * (1 - x * x) * Math.sin(PI * Math.min(1, y * 1.05)) - (leaf ? 0.010 * Math.cos(y * 38) * Math.abs(x) ** 3 : 0)); if (leaf) P.setX(i, P.getX(i) * (1 + 0.05 * Math.sin(y * 38))); } g.computeVertexNormals();
      const o = placed(g, [sd * 0.4 * w, 0, 0]), wm = K.mat(wingStuff({ color: mix(col, '#17301a', night ? 0 : 0.22), second: two, vein: mix(two, '#fff6da', 0.35), lite, long: len, wide: w, mid: sd * 0.4 * w })); K.own(n, o, wm);
      const cm = sd > 0 ? clear : K.mat(wingStuff({ color: mix(two, '#ffffff', 0.35), second: mix(col, second, 0.5), vein: mix(new THREE.Color('#c08a3a'), second, 0.25), clear: true, lite, long: len * 1.02, wide: fan ? 2.0 : 1.55 })); cm.userData.figure.uSize.value.z = -sd; const f = K.own(n, skin(sg(60), sg(12), (u, v) => { const a = u * (fan ? 2.0 : 1.55); return [-sd * Math.sin(a) * v * len, -Math.cos(a) * v * len, 0]; }, { round: false }), cm, { cull: false }); f.position.set(0, -0.01, 0.012); f.renderOrder = 2;
      thread(n, Array.from({ length: 30 }, (_, i) => { const y = 0.03 + 0.94 * i / 29; let k = 1; while (k < shape.length - 1 && shape[k][0] < y) k++; const [a, b] = [shape[k - 1], shape[k]], f = (y - a[0]) / (b[0] - a[0]), e = f * f * (3 - 2 * f), x = (a[1] + (b[1] - a[1]) * e) * 1.0; return [sd * (0.4 * w + x), -y * len, -0.003]; }), 0.0012);
      wings.push({ n, sd, f, open: cm.userData.figure.uOpen });
    }
  }

  // ── what it wears: pleated linen and a thread of gold, or beads of blue glaze and carnelian
  const linen = (o = {}) => K.mat(clothStuff({ color: night ? '#cfd6de' : '#e4d9c2', second: night ? '#8f9db0' : '#c9b48c', weave: 'linen', side: THREE.DoubleSide, lite, band: 0.005, bandColor: '#a8492b', ...o }));
  const strip = (top, rows, dir) => hang({ on: hips, at: [0, 0, 0], top, rows, len: 0.085, mat: linen({ pleat: 1 }), gather: 0.006, count: 3, stiff: 0.16, pleat: 170, dir: () => dir, out: () => (Math.abs(dir[0]) > Math.abs(dir[2]) ? [Math.sign(dir[0]), 0, 0] : [0, 0, 1]) });
  const roll = () => { const at = on(wide([[0.0, 0.106, [0.073, 0.078]], [0.055, 0.109, [0.079, 0.082]], [0.11, 0.086, [0.066, 0.07]]], kw, kd)); K.own(hips, sheet(sg(60), sg(14), (u, v) => { const a = -u * 2 * PI + PI / 2, y = 0.002 + 0.092 * v + 0.006 * Math.cos(u * 2 * PI); const p = at(Math.min(0.105, Math.max(0.001, y)), a, 0.004 + 0.012 * Math.sin(PI * v)), k = 1 - 0.46 * sat((v - 0.70) / 0.30) ** 2; return [p[0] * k, p[1], p[2] * k]; }, { round: true, pleat: 7 }), linen({ pleat: 1, band: 0 })); const c = placed(hoop(0.018, 0.0036, [1, 1], sg(30)), [0, 0, 0]); c.rotateX(PI / 2); K.put(hips, M.alloy, placed(c, [0, 0.046, 0.094 * kd])); K.put(hips, M.alloy, placed(ball([0.0075, 0.0075, 0.005], sg(14)), [0, 0.046, 0.096 * kd])); };
  const front = [-0.075, -0.05, -0.025, 0, 0.025, 0.05, 0.075].map((x) => [x * kw, 0.03, (0.090 - 1.2 * x * x) * kd]);
  if (wear === 'sash') {
    // from the left shoulder across the chest to the waist, in front and behind; a roll at the waist, a length in front
    const across = (c0, c1) => { const f = (u, v) => { const y = -0.025 + 0.437 * v, c = c0 + (c1 - c0) * v, w = 0.40 - 0.10 * v; return flesh(y, c + (2 * u - 1) * -w, 0.0165 + 0.004 * Math.sin(PI * u)); }; K.own(torso, sheet(sg(22), sg(36), f, { pleat: 0 }), linen({ band: 0 })); for (const e of [0, 1]) thread(torso, Array.from({ length: 30 }, (_, i) => f(e, i / 29))); };
    across(PI - 0.6, 0.45); across(PI + 0.6, 2 * PI - 0.45); K.own(torso, sheet(sg(16), sg(10), (u, v) => { const a = flesh(0.410, 0.45 + (1 - 2 * u) * 0.30, 0.0165), b = flesh(0.410, -0.45 - (1 - 2 * u) * 0.30, 0.0165), k = v; return [a[0] + (b[0] - a[0]) * k, a[1] + 0.012 * Math.sin(PI * k), a[2] + (b[2] - a[2]) * k]; }), linen({ band: 0 })); roll(); strip(front, 5, [0, -1, 0.08]);
  } else if (wear === 'wrap') {
    // a roll at the waist, a length in front and one at each side
    roll(); strip(front, 6, [0, -1, 0.08]);
    for (const sd of [1, -1]) strip([0.05, 0.025, 0, -0.025, -0.05].map((z) => [sd * (0.116 - 4 * z * z) * kw, 0.03, sd * z * kd]), 5, [sd * 0.1, -1, 0]);
  } else if (wear === 'beads') {
    // three strings round the neck, down onto the chest
    const glaze = ['#2f7f8c', '#b3482a', '#e9e0cc'].map((c) => K.mat(plateStuff({ color: c, lite })));
    [[0.335, 1.15, 0.0062], [0.27, 1.28, 0.0075], [0.19, 1.40, 0.0090]].forEach(([low, spread, r], k) => { const at = (u) => flesh(0.422 - (0.422 - low) * (0.5 + 0.5 * Math.cos(u * PI)) ** (2.6 - spread), PI / 2 + u * PI, r + 0.011 + 0.004 * k), n = [43, 47, 51][k]; K.put(torso, M.alloy, pipe(Array.from({ length: 61 }, (_, i) => at(i / 30 - 1)), { radius: () => 0.0014, seg: 5 })); for (let i = 1; i < n; i++) { const mid = i === (n - 1) / 2 + 0.5; K.put(torso, i % 4 === 0 ? M.alloy : glaze[(i + k) % 3], placed(ball(mid ? [r * 1.5, r * 1.9, r] : [r, r, r], sg(12)), at((2 * i) / n - 1))); } });
  }

  // ── how it holds itself: the arms up and folded, the wings down its back until it leaves the ground. Standing, it rocks
  // as they do, a leaf in no wind, to see how far away a thing is; and it turns its whole head to look
  let open = 0, strike = 0, t = 0, still = 1, turn = 0, say = 0, tilt = 0, gaze = 0, next = 1, ga = 0, gb = 0;
  rig.after = (p, b, dt) => {
    t += dt;
    const run = sat(p.speed / 6), k = Math.min(1, dt * 9), calm = b.grounded && !b.flying && !(b.dashT > 0) && p.speed < 0.15, br = Math.sin(1.5 * t);
    open += ((b.flying || !b.grounded || b.dashT > 0 ? 1 : 0) - open) * k; strike += ((b.dashT > 0 ? 1 : 0) - strike) * Math.min(1, dt * 14); still += ((calm ? 1 : 0) - still) * Math.min(1, dt * 3); turn += ((b.look || 0) - turn) * Math.min(1, dt * 7); say += ((b.speaks || 0) - say) * Math.min(1, dt * 8);
    if (t > next) { next = t + 1.2 + 2.6 * Math.abs(Math.sin(t * 9.1)); ga = b.look ? 0 : 0.45 * Math.sin(t * 5.3); gb = 0.24 * Math.sin(t * 3.7); } gaze += (ga - gaze) * Math.min(1, dt * 11); tilt += (gb - tilt) * Math.min(1, dt * 9);
    for (const a of arms) {
      const m = a.side > 0 ? p.armL : p.armR, tl = say * 0.16 * Math.sin(2.1 * t + a.side);
      a.shoulder.rotation.set(-0.55 + 0.25 * run - 0.7 * strike - 0.2 * m.swing + 0.02 * br - tl, 0, a.side * (0.6 - 0.25 * strike));
      a.elbow.rotation.set(0, 0, a.side * (2.15 - 0.95 * strike));
      a.hand.rotation.set(0, 0, -a.side * (2.55 - 1.5 * strike + 0.03 * br));
    }
    for (const a of small) { const m = a.sd > 0 ? p.armL : p.armR; a.sh.rotation.set(0.1 - 0.5 * m.swing + 0.05 * Math.sin(0.8 * t + a.sd) * still, 0, a.sd * 0.36); a.el.rotation.set(-0.55 - 0.4 * m.elbow - 0.25 * say * (1 + Math.sin(2.6 * t + a.sd)), 0, -a.sd * 0.3); a.fingers.forEach((f, i) => { f.rotation.z = -a.sd * (0.12 + 0.18 * Math.max(0, Math.sin(0.9 * t + i * 0.9 + a.sd)) * still); }); }
    const rock = still * Math.sin(1.15 * t) * (0.5 + 0.5 * Math.sin(0.23 * t)); torso.rotation.x += 0.1; torso.rotation.z += 0.035 * rock; torso.scale.set(1 + 0.006 * br, 1, 1 + 0.010 * br);
    head.rotation.x -= 0.04 - 0.05 * say * Math.sin(3.1 * t); head.rotation.z += -0.035 * rock + tilt * still * 0.9; head.rotation.y += turn + gaze * still;
    const lift = 0.66 + 0.34 * run + 0.2 * open;
    belly.rotation.x = lift - 0.1 + 0.012 * br;
    for (const w of wings) { w.n.rotation.set(lift + 0.2 * open, 0, w.sd * (0.04 + (1.6 + (b.flying ? 0.22 * Math.sin(38 * t + w.sd) : 0)) * open)); w.f.visible = open > 0.04; w.open.value = 0.04 + 0.96 * open; }
    for (const f of feelers) f.n.rotation.set(-0.06 - 0.4 * run + 0.05 * Math.sin(1.3 * t + f.sd) + 0.10 * still * Math.max(0, Math.sin(0.7 * t + 2 * f.sd)) ** 3, 0, f.sd * 0.03 * Math.sin(0.9 * t));
    for (const j of talk) j.n.rotation.set(0.06 * Math.sin(1.7 * t + j.sd) + 0.25 * say * Math.sin(12 * t + j.sd), 0, j.sd * (0.05 * br + 0.22 * say * Math.sin(9 * t)));
  };

  K.build();
  return bodyOf(rig, K, { eye: 1.62, cloths, grip: [0.012, -0.16, 0], frame() { for (const d of draw) d(); } });                        // held in the claw, which closes by itself
}
