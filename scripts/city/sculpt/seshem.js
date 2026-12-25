// seshem.js — SESHEM, THE HOUND: a hound of the old kind of Egypt, long in the leg and narrow, deep in the chest and drawn up at the
// belly, with ears that stand and a tail that curls over his back. Standing, looking along +z, 0.66 m at the shoulder; his tail is told
// straight and is curled by its bones. His bones are named here and moved in src/game/city/seshem.js, where his coat is painted and his
// eyes and his collar are put on. In two pieces that share the neck: the head is much the finer.
import { clay, egg, ball, cone, tube, loft, box, norm, mix, step01, clamp } from './clay.js';

export const HEAD = [0, 0.842, 0.332], ROOT_TAIL = -0.33, LONG = 0.42, JOINTS = 14;
const TAIL = []; for (let i = 0; i <= JOINTS; i++) TAIL.push([0, 0.598, ROOT_TAIL - LONG * (i / JOINTS)]);
function bones(M) {
  const b = {}, bone = (n, at, p = null) => (b[n] = M.bone(n, at, p));
  bone('root', [0, 0.6, -0.25]); bone('spine1', [0, 0.625, -0.13], 'root'); bone('spine2', [0, 0.625, 0], 'spine1'); bone('chest', [0, 0.6, 0.13], 'spine2'); bone('neck', [0, 0.645, 0.235], 'chest'); bone('neck2', [0, 0.75, 0.292], 'neck'); bone('head', HEAD, 'neck2'); bone('jaw', [0, 0.834, 0.372], 'head');
  for (const [s, n] of [[1, 'L'], [-1, 'R']]) {
    bone('ear' + n, [s * 0.036, 0.905, 0.322], 'head'); bone('scap' + n, [s * 0.04, 0.635, 0.17], 'chest'); bone('arm' + n, [s * 0.066, 0.485, 0.262], 'scap' + n); bone('fore' + n, [s * 0.068, 0.372, 0.165], 'arm' + n); bone('hand' + n, [s * 0.066, 0.145, 0.192], 'fore' + n);
    bone('thigh' + n, [s * 0.052, 0.555, -0.262], 'root'); bone('shin' + n, [s * 0.075, 0.372, -0.165], 'thigh' + n); bone('meta' + n, [s * 0.07, 0.19, -0.352], 'shin' + n); bone('foot' + n, [s * 0.07, 0.042, -0.318], 'meta' + n);
  }
  for (let i = 0; i < JOINTS; i++) bone('tail' + i, TAIL[i], i ? 'tail' + (i - 1) : 'root'); return b;
}
const fur = (l, k = 0) => (x, y, z, q) => { q.groove = typeof l === 'function' ? l(x, y, z) : l; q.kind = k; return [1, 1, 1]; };
const neck = (M, b) => M.put(loft([[0, 0.585, 0.205, 0.066, 0.092], [0, 0.655, 0.246, 0.053, 0.072], [0, 0.735, 0.288, 0.0425, 0.055], [0, 0.805, 0.318, 0.0395, 0.0475], [0, 0.85, 0.335, 0.038, 0.043]], { up: [0, 0, 1] }), { col: fur(0.3), k: 0.045, weigh: (x, y) => { const t = clamp((y - 0.63) / 0.19, 0, 1) * 2; return t < 1 ? [[b.neck, 1 - t], [b.neck2, t]] : [[b.neck2, 2 - t], [b.head, t - 1]]; } });

function body() {
  const M = clay(), b = bones(M), two = (s, o) => M.both(s, o, 0), L = (n) => (s) => b[n + (s > 0 ? 'L' : 'R')], along = (v) => (x, y, z) => { const n = v.length - 1; let i = 0; while (i < n - 1 && z > v[i + 1][0]) i++; const [z0, b0] = v[i], [z1, b1] = v[i + 1], t = step01(0, 1, (z - z0) / (z1 - z0)); return [[b0, 1 - t], [b1, t]]; };
  const coat = fur(0.3), leg = fur((x, y) => mix(0.12, 0.26, step01(0.2, 0.45, y))), up = { up: [0, 0, 1] };
  // the trunk: a deep keel of a chest to the elbows, a waist one could close two hands round, a rump that falls away
  M.put(loft([[0, 0.578, -0.345, 0.03, 0.034], [0, 0.572, -0.305, 0.055, 0.068], [0, 0.575, -0.25, 0.065, 0.082], [0, 0.592, -0.17, 0.057, 0.069], [0, 0.592, -0.085, 0.058, 0.074], [0, 0.565, 0.0, 0.071, 0.108], [0, 0.535, 0.09, 0.081, 0.139], [0, 0.535, 0.165, 0.078, 0.136], [0, 0.56, 0.232, 0.064, 0.102], [0, 0.585, 0.275, 0.042, 0.06]]), { col: coat, k: 0.03, weigh: along([[-0.25, b.root], [-0.115, b.spine1], [0.015, b.spine2], [0.14, b.chest], [0.27, b.neck]]) });
  M.put(egg([0, 0.505, 0.268], [0.036, 0.06, 0.042]), { col: coat, k: 0.04, bone: b.chest }); neck(M, b);          // the breastbone, which stands out before him
  two(egg([0.043, 0.575, 0.2], [0.026, 0.108, 0.062], [1, 0, 0], [0, 0.9, -0.44]), { col: coat, k: 0.03, bone: L('scap'), skin: 0.02 });
  two(loft([[0.056, 0.52, 0.248, 0.031, 0.058], [0.065, 0.455, 0.225, 0.029, 0.052], [0.068, 0.385, 0.176, 0.022, 0.034]], up), { col: coat, k: 0.028, bone: L('arm'), skin: 0.016 }); two(ball([0.069, 0.375, 0.143], 0.0165), { col: leg, k: 0.016, bone: L('fore') });
  two(loft([[0.068, 0.385, 0.162, 0.0205, 0.0295], [0.068, 0.32, 0.17, 0.0185, 0.0245], [0.067, 0.23, 0.182, 0.0142, 0.0172], [0.066, 0.15, 0.19, 0.0148, 0.0168]], up), { col: leg, k: 0.014, bone: L('fore'), skin: 0.012 });
  two(loft([[0.066, 0.152, 0.19, 0.0148, 0.0165], [0.066, 0.1, 0.197, 0.0125, 0.0135], [0.066, 0.052, 0.208, 0.0155, 0.0162], [0.066, 0.032, 0.222, 0.0195, 0.0185]], up), { col: leg, k: 0.011, bone: L('hand'), skin: 0.012 });
  // his toes, long and close, the middle two before the others, and a nail on each
  for (let i = 0; i < 4; i++) { const u = (i - 1.5) * 0.0125, d = Math.abs(i - 1.5) * 0.0075; for (const [x, z, n] of [[0.066, 0.222, 'hand'], [0.07, -0.286, 'foot']]) { two(tube([[x + u * 0.75, 0.034, z, 0.0105], [x + u, 0.0275, z + 0.026 - d, 0.0105], [x + u * 1.05, 0.0125, z + 0.042 - d, 0.0092]], 3), { col: leg, k: 0.0035, bone: L(n) }); two(cone([x + u * 1.05, 0.0125, z + 0.047 - d], [x + u * 1.08, 0.005, z + 0.061 - d], 0.0042, 0.0018), { col: fur(0, 2), k: 0.0015, bone: L(n) }); } }
  two(loft([[0.04, 0.572, -0.285, 0.036, 0.072], [0.056, 0.505, -0.25, 0.041, 0.08], [0.068, 0.435, -0.205, 0.034, 0.062], [0.075, 0.375, -0.17, 0.0235, 0.036]], up), { col: coat, k: 0.034, bone: L('thigh'), skin: 0.022 }); two(ball([0.075, 0.375, -0.142], 0.02), { col: coat, k: 0.022, bone: L('shin') });
  two(loft([[0.075, 0.385, -0.168, 0.0225, 0.035], [0.075, 0.325, -0.212, 0.0215, 0.032], [0.073, 0.255, -0.285, 0.0145, 0.0185], [0.071, 0.2, -0.342, 0.0122, 0.0145]], up), { col: leg, k: 0.016, bone: L('shin'), skin: 0.014 }); two(ball([0.07, 0.208, -0.372], 0.0105), { col: leg, k: 0.011, bone: L('meta') });
  two(loft([[0.07, 0.2, -0.352, 0.0128, 0.0165], [0.07, 0.12, -0.338, 0.0118, 0.0135], [0.07, 0.055, -0.322, 0.0145, 0.0155]], up), { col: leg, k: 0.011, bone: L('meta'), skin: 0.012 }); two(loft([[0.07, 0.044, -0.322, 0.0148, 0.0155], [0.07, 0.034, -0.288, 0.019, 0.0165]], { n: 1 }), { col: leg, k: 0.011, bone: L('foot'), skin: 0.012 });
  // (a little thicker and thinner by turns along it, so that it keeps corners enough to be curled)
  M.put(tube(Array.from({ length: 2 * JOINTS + 1 }, (_, i) => [0, 0.598, ROOT_TAIL - (LONG * i) / (2 * JOINTS), mix(0.0215, 0.0085, i / (2 * JOINTS)) * (i % 2 ? 1.07 : 0.95)]), 2), { col: fur(0.4), k: 0.024, weigh: (x, y, z) => { const t = clamp((ROOT_TAIL - z) / LONG, 0, 0.9999) * JOINTS - 0.5, i = clamp(Math.floor(t), 0, JOINTS - 1), f = clamp(t - i, 0, 1), id = (j) => b['tail' + clamp(j, 0, JOINTS - 1)]; return t < 0 ? [[b.root, clamp(-t, 0, 1)], [b.tail0, 1 - clamp(-t, 0, 1)]] : [[id(i), 1 - f], [id(i + 1), f]]; } });
  M.cut(box([0, 1.0, 0.45], [0.3, 0.2, 0.3], 0.0005), { k: 0.0005 });
  return { M, lo: [-0.125, -0.006, -0.775], hi: [0.125, 0.83, 0.4], cell: 0.0086, tris: 9000, soft: 0.004, shut: 0.09, colourCare: 0, care: (x, y, z) => (z < ROOT_TAIL && y > 0.5 ? 14 : y < 0.06 ? 4 : y < 0.25 ? 1.6 : 1) };
}
function head() {
  const M = clay(), b = bones(M), two = (s, o) => M.both(s, o, 0), L = (n) => (s) => b[n + (s > 0 ? 'L' : 'R')], F = { col: fur((x, y, z) => mix(0.22, 0.04, step01(0.4, 0.5, z))), bone: b.head, skin: 0.01 };
  neck(M, b);
  // the skull, long and flat above; a muzzle as long as it, hardly a step between them; dry cheeks
  M.put(loft([[0, 0.868, 0.302, 0.03, 0.032], [0, 0.879, 0.337, 0.0425, 0.04], [0, 0.877, 0.378, 0.0415, 0.037], [0, 0.868, 0.418, 0.0315, 0.0305], [0, 0.86, 0.456, 0.0235, 0.0245], [0, 0.8545, 0.5, 0.0192, 0.0205], [0, 0.851, 0.54, 0.0168, 0.0178], [0, 0.85, 0.561, 0.0125, 0.0135]]), { ...F, k: 0.014 });
  two(egg([0.0275, 0.852, 0.372], [0.0165, 0.024, 0.034]), { ...F, k: 0.018 }); two(egg([0.0265, 0.8945, 0.393], [0.0105, 0.0065, 0.014], [1, 0, -0.4], [0, 1, 0.1]), { ...F, k: 0.012 });
  two(loft([[0.017, 0.846, 0.43, 0.009, 0.015], [0.0125, 0.8405, 0.49, 0.009, 0.0135], [0.0085, 0.8405, 0.541, 0.0085, 0.0115]]), { ...F, k: 0.008 });          // the lips
  M.put(loft([[0, 0.828, 0.39, 0.0225, 0.012], [0, 0.8255, 0.44, 0.0145, 0.0102], [0, 0.8265, 0.49, 0.0112, 0.0088], [0, 0.829, 0.533, 0.0092, 0.0076]]), { ...F, k: 0.007, bone: b.jaw });
  M.put(loft([[-0.0072, 0.857, 0.5625, 0.0042, 0.0062], [0, 0.858, 0.5685, 0.0056, 0.0088], [0.0072, 0.857, 0.5625, 0.0042, 0.0062]], { up: [0, 1, 0], n: 3 }), { ...F, k: 0.004 }); two(egg([0.0062, 0.8565, 0.5725], [0.0021, 0.0026, 0.0052], [1, 0, 0.5], [0, 1, 0.1]), { op: -1, k: 0.0016 }); M.cut(tube([[0, 0.8545, 0.575, 0.0012], [0, 0.8415, 0.5655, 0.0014]], 2), { k: 0.002 });
  two(tube([[0, 0.8385, 0.56, 0.0012], [0.0108, 0.8362, 0.545, 0.0015], [0.0168, 0.8335, 0.5, 0.0015], [0.0212, 0.832, 0.45, 0.0014], [0.0262, 0.8365, 0.418, 0.0008]], 3), { op: -1, k: 0.0026 });
  // the sockets, long and set aslant, and the lids round them (his eyes are put in later)
  two(egg([0.0308, 0.8835, 0.4035], [0.0125, 0.0088, 0.0125], [0.86, 0.16, -0.5], [-0.1, 1, 0]), { op: -1, k: 0.003 });
  const lid = []; for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI * 2, u = Math.cos(a) * 0.0122, v = Math.sin(a) * 0.0078; lid.push([0.031 + u * 0.72, 0.8835 + v + u * 0.22, 0.4085 - u * 0.62 - Math.abs(v) * 0.1, 0.0016]); }
  two(tube(lid.map(([x, y, z, r]) => { for (let q = 0; q < 6; q++) { const e = 4e-4, d = M.d(x, y, z), n = norm([M.d(x + e, y, z) - M.d(x - e, y, z), M.d(x, y + e, z) - M.d(x, y - e, z), M.d(x, y, z + e) - M.d(x, y, z - e)]); x -= n[0] * d; y -= n[1] * d; z -= n[2] * d; } return [x, y, z, r]; }), 3), { ...F, k: 0.0022 });
  // his ears: they stand, tall and pointed, open to the front
  const ear = (dz, w) => [[0.0305, 0.898, 0.33 + dz, 0.0225 * w, 0.0092 * w], [0.0375, 0.925, 0.33 + dz, 0.0232 * w, 0.0078 * w], [0.0465, 0.958, 0.327 + dz, 0.0182 * w, 0.0056 * w], [0.0535, 0.985, 0.322 + dz, 0.0102 * w, 0.0038 * w], [0.0572, 1.003, 0.317 + dz, 0.0024, 0.0022]];
  two(loft(ear(0, 1), { up: [0, 0.1, 1] }), { col: fur((x, y, z) => mix(0.16, 0.02, step01(0.328, 0.334, z + (y - 0.93) * 0.1))), k: 0.009, bone: L('ear'), skin: 0.006 }); two(loft(ear(0.0092, 0.84).slice(0, 4), { up: [0, 0.1, 1] }), { op: -1, k: 0.003 });
  M.cut(box([0, 0.5, 0.2], [0.3, 0.225, 0.5], 0.0005), { k: 0.0005 });
  return { M, lo: [-0.085, 0.715, 0.2], hi: [0.085, 1.012, 0.59], cell: 0.0031, tris: 9000, soft: 0.002, shut: 0.035, colourCare: 0, eps: 0.0009, care: (x, y, z) => (z > 0.385 ? 4 : y > 0.9 ? 2 : 1) };
}
export const seshem = () => [body(), head()];
