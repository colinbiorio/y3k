// automaton.js — THE ROBOT (../bodies/robot.js; ../kinds.js says what may be chosen of it). Its brief was bronze and pale
// ceramic, cut like an old instrument. Made again on 25 Dec 2026 by the hand that made the people (Colin: "can we make the
// characters much higher quality too?"): the same bones and the same tailor (./garb.js), so it stands, breathes and closes
// its hand as they do, but there is nobody inside. Shells of glaze lie over a frame of ribbed dark cable; where a body
// would bend there is no skin, only what bends: a column of bronze discs for a waist, a ring in a ring at each elbow and knee,
// and the light it runs on, seen through all of them. The face is the oldest there is, from the islands north of Egypt and a
// thousand years before the first of these ships: a leaning oval with nothing on it but a nose.
import * as THREE from 'three';
import { shapeOf, normalsOf, ss, sat, BONES } from './flesh-read.js';
import { createBones, measures, geometryOf } from './bones.js';
import { lively } from './life.js';
import { tailor } from './garb.js';
import { dress } from './wear.js';
import { degrees, irisStuff } from './bot.js';
import { threadStuff, plateStuff, shellStuff, clothStuff } from './stuffs.js';
import { FINISH, GLOW } from '../kinds.js';
import { createBiped } from '../bodies/biped.js';
import { bodyOf } from '../bodies/common.js';
import { kit, placed, pipe } from '../shape.js';

const PI = Math.PI;
// a frame: its height, and what it does to the shape (./flesh-read.js)
const FRAMES = { even: [1, { man: 0.5, wide: 1.0, limb: 0.96 }], slender: [1.03, { man: -0.5, wide: 0.93, limb: 0.86 }], compact: [0.88, { man: 0.6, wide: 1.06, deep: 1.04, limb: 1.04 }], heavy: [1, { man: 1, wide: 1.14, deep: 1.16, limb: 1.2 }], tall: [1.13, { man: 0.5, wide: 0.97, limb: 0.92 }] };

// the head: how far out it goes at an angle round (0 ahead) and up (−1 under the chin … 1 the crown), from its middle
function headAt(th, v) {
  const la = v * PI / 2, c = Math.cos(la) ** 0.82, y = Math.sin(la), low = Math.max(0, -y), sx = Math.sin(th), cz = Math.cos(th), front = Math.max(0, cz);
  let x = 0.080 * c * Math.sign(sx) * Math.abs(sx) ** 0.92 * (1 - 0.34 * low ** 1.5), z = (cz > 0 ? 0.093 : 0.108) * c * cz * (1 + 0.10 * low * front) - 0.012 * y * front + (cz < 0 ? -0.014 * Math.max(0, y) : 0.022 * low * front); const Y = 0.128 * y;
  // the face leans back and is nearly flat; a ridge for a nose, two shallow places where eyes would be
  if (cz > 0) { const f = ss(0.1, 0.7, cz); z -= f * 0.007 * (Math.exp(-(((Math.abs(x) - 0.032) / 0.018) ** 2) - (((Y - 0.012) / 0.020) ** 2))); z += f * 0.0165 * Math.exp(-((x / 0.0085) ** 2)) * ss(0.032, -0.022, Y) * ss(-0.040, -0.030, Y); z += f * 0.0035 * Math.exp(-(((Y - 0.034) / 0.012) ** 2)) * ss(0.06, 0.02, Math.abs(x)); }
  return [x, Y, z];
}
// a piece of the head, `lift` proud of it, where edge(x, y, z) > 0; it carries what shellStuff reads
function shellOf(edge, lift, lite) {
  const N = lite ? 48 : 96, M = lite ? 34 : 68, pos = [], ca = [], ed = [], idx = []; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const p = headAt((i / N) * 2 * PI + PI, -1 + (2 * j) / M), l = Math.hypot(...p) || 1; ca.push(p[0], p[1], 0.7 + 0.3 * sat(p[1] * 6 + 0.7), 0); ed.push(edge(...p)); pos.push(...p.map((c) => c * (1 + lift / l))); }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, q = [a, a + 1, a + N + 2, a + N + 1]; if (q.every((v) => ed[v] < 0)) continue; idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
  const g = new THREE.BufferGeometry(), f = (n, a, w) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, w)); f('position', pos, 3); f('aCloth', ca, 4); f('aEdge', ed, 1); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; for (let j = 0; j <= M; j++) { const a = j * (N + 1), b = a + N, v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } return g;
}
// where that edge runs on the face, for a line of light: points found along each ray from `c`
const lineOn = (x, y, n, lift) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * 2 * PI, tx = x(a), ty = y(a), v = Math.asin(Math.max(-1, Math.min(1, ty / 0.128))) / (PI / 2); let lo = 0, hi = PI / 2; for (let k = 0; k < 22; k++) { const m = (lo + hi) / 2; if (Math.abs(headAt(m, v)[0]) < Math.abs(tx)) lo = m; else hi = m; } const p = headAt(Math.sign(tx) * lo, v), l = Math.hypot(...p); return p.map((c) => c * (1 + lift / l)); });

export function createAutomaton(look, { lite = false } = {}) {
  const [tall, form] = FRAMES[look.frame] || FRAMES.even, scale = 0.965 * tall, shape = shapeOf(form), M = measures(shape), rig = createBiped({ scale, ...M, build: { ...M.build, arms: 0.7, bob: 0.6 } }), K = kit(), B = createBones(rig, shape), body = shape.body, nor = normalsOf(body), at = shape.at;
  shape.bodyNormals = nor; const { hips, torso, head, legs, arms } = rig, limb = shape.who.limb, [metal, pale] = FINISH[look.finish] || FINISH.bronze, glow = GLOW[look.light] || GLOW.amber, col = new THREE.Color(glow);
  const steel = K.mat(plateStuff({ color: metal, metalness: 1, roughness: 0.34, crackle: 0, lite })), dark = K.mat(plateStuff({ color: '#1a1b20', metalness: 1, roughness: 0.42, crackle: 0, lite })), shell = K.mat(shellStuff({ color: pale, gold: metal, lite, crackle: 0.6 })), lit = K.mat(new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(1.35) })), thread = K.mat(threadStuff({ color: glow, lite }));
  const U = { uCol: { value: col }, uT: { value: 0 }, uOpen: { value: 0.5 } }, iris = K.mat(irisStuff(U)), n1 = lite ? 20 : 36;
  const torus = (r, t, squash = 1) => new THREE.TorusGeometry(r, t, lite ? 6 : 10, n1).scale(1, squash, 1), put = (on, m, g, p = [0, 0, 0], rot = null) => K.put(on, m, placed(g, p, rot));
  const T = tailor({ rig, K, B, shape, lite, scale }), linenOf = { bronze: '#d9ccb0', verdigris: '#c9b98f', iron: '#8d3b2a', alloy: '#d8d8d2', brass: '#33405e' }[look.finish] || '#d9ccb0';

  const cut = (w) => {
    const { HIP, CHEST, arm, fore, wrist, kneeY, after } = w, waist = [1.078, 1.176], gapA = 0.026, gapK = 0.040;
    // the frame: cable, laid lengthwise. None of it at the waist, the elbows, the knees, the neck
    const cable = clothStuff({ color: '#2a2c33', second: '#15161a', weave: 'hide', pleat: 1, roughness: 0.5, lite, uneven: 0.2 });
    T.wear({ mat: cable, off: (q) => 0.001 - 0.006 * (q.arm > 0.5 ? Math.exp(-(((q.d - fore) / 0.05) ** 2)) : 0) - 0.008 * (q.leg > 0.5 ? Math.exp(-(((q.y - kneeY) / 0.06) ** 2)) : 0), soft: 4, pleat: (q) => (q.arm > 0.5 ? q.a * 9 : q.leg > 0.5 ? q.a * 11 : q.t * 26),
      edge: (q) => { if (q.head > 0.4) return -0.05; if (q.arm > 0.5) return Math.min(Math.abs(q.d - fore) - gapA, wrist + 0.006 - q.d); return Math.min(q.neck - 0.070, Math.max(waist[0] - q.y, q.y - waist[1]), Math.abs(q.y - kneeY) - gapK, q.y - 0.085); }, trim: { mat: steel, r: 0.0042 } });
    // the shells
    const lights = [], plate = (edge, off = 0.012, soft = 7) => { const l = T.wear({ mat: shell, edge, off, soft, solid: false }); lights.push(l); return l; }, sh = (q) => Math.hypot(q.x - 0, (q.y - 1.315)) - 0.041;
    plate((q) => (q.arm > 0.42 || q.z < 0 ? -0.05 : Math.min(q.neck - 0.094, 0.150 - q.ax - 0.55 * Math.max(0, 1.33 - q.y), q.y - 1.205 - 0.55 * Math.max(0, 0.055 - q.ax), sh(q), q.ax - 0.0035 + 0.03 * ss(1.38, 1.36, q.y))), 0.015, 12);            // two shells of a breast, round a light
    plate((q) => (q.arm > 0.42 || q.z > 0 ? -0.05 : Math.min(q.neck - 0.092, 0.145 - q.ax, q.y - 1.225 + 0.25 * q.ax, q.ax - 0.017)), 0.014, 12);                                                                                                        // the back, open down its spine
    for (const [a, b] of [[1.182, 1.214]]) plate((q) => (q.arm > 0.4 ? -0.05 : Math.min(q.y - a, b - q.y + 0.02 * Math.cos(q.t * 2), Math.abs(q.t - 1.62) < 0.4 ? 1 : Math.abs(Math.abs(q.t - 1.62) - 0.4) * -0.2)), 0.010, 8);                                 // the flanks
    for (const f of [1, -1]) plate((q) => (q.arm > 0.4 || q.z * f < 0 || q.leg > 0.7 ? -0.05 : Math.min(1.058 - q.y, q.y - (f > 0 ? 0.915 : 0.992) - (f > 0 ? 0.75 : 0.2) * Math.max(0, q.ax - 0.03), 0.128 - q.ax)), f > 0 ? 0.013 : 0.018, f > 0 ? 10 : 40);                                                                // the hips, before and behind
    plate((q) => (q.arm < 0.12 || q.y < 1.25 ? -0.05 : Math.min(0.118 - q.d - 0.045 * Math.cos(q.a - PI / 2), q.ax - arm[0] + 0.040 - 1.1 * Math.max(0, q.d - 0.03))), 0.020, 8);                                                                           // the shoulders
    plate((q) => (q.arm < 0.5 ? -0.05 : Math.min(q.d - 0.150, fore - 0.045 - q.d, (2.0 - q.a) * 0.045)), 0.009, 5);                                                                                                                                            // the arms: above and below the elbow
    plate((q) => (q.arm < 0.5 ? -0.05 : Math.min(q.d - fore - 0.042, wrist - 0.018 - q.d, (2.5 - q.a) * 0.045)), 0.010, 5);
    plate((q) => (q.leg < 0.5 ? -0.05 : Math.min(0.885 - q.y - 0.05 * q.a, q.y - kneeY - 0.070, (1.7 - q.a) * 0.075)), 0.012, 7);                                                                                                                                 // the legs: the same
    plate((q) => (q.leg < 0.5 ? -0.05 : Math.min(kneeY - 0.062 - q.y, q.y - 0.135, (1.95 - q.a) * 0.05)), 0.012, 6);
    T.wear({ mat: shell, off: 0.010, soft: 9, solid: false, edge: (q) => (q.leg < 0.5 ? -0.05 : Math.min(0.088 + 0.02 * Math.cos(q.a) - q.y, q.y - 0.022)), shape: (q, P, o) => { P[o + 1] = Math.max(0.018, P[o + 1]); } });                                      // a foot, and what it stands on
    T.wear({ mat: dark, off: 0.012, soft: 9, solid: false, edge: (q) => (q.leg < 0.5 ? -0.05 : 0.024 - q.y), shape: (q, P, o) => { P[o + 1] = Math.max(0, Math.min(0.022, P[o + 1])); }, trim: { mat: steel, r: 0.0032 } });
    after.push(() => { for (const l of [lights[0], lights[8], lights[6]]) if (l) T.cord(T.lines(l, -0.0065), thread, { r: 0.0014, lift: -0.006, run: true }); });
    // what it wears: linen, as they do
    const both = THREE.DoubleSide, cloth = w.linen(linenOf, { side: both, pleat: 1, band: 0.008, bandColor: metal }), belt = () => { w.sash(linenOf, 1.030, 1.082, 0.024); };
    if (look.cloth === 'wrap') { w.limbs(1.08); belt(); w.skirt({ mat: cloth, rows: 7, len: 0.085, y: 1.045, gap: 0.05, turn: 0.42, out: 0.022, count: 17, gather: 0.012, pleat: 130, flare: 0.13 }); }
    else if (look.cloth === 'sash') { T.wear({ mat: w.linen(linenOf, { pleat: 1 }), solid: false, off: 0.026, soft: 12, pleat: (q) => (q.y - 1.3 - 0.9 * q.x * (q.z > 0 ? 1 : 1)) * 60, edge: (q) => (q.arm > 0.45 ? -0.05 : Math.min(0.048 - Math.abs(q.y - 1.300 - 1.05 * q.x) * 0.70, q.neck - 0.07, q.y - 1.0)), trim: { r: 0.003 } }); w.limbs(1.05); after.push(() => { const g = T.girth(1.07, 0.03)(-1.25); for (const [k, n] of [[0, 6], [0.03, 5]]) w.ends(cloth, g[0], 1.09, g[1] - k, n, 0.066, hips, HIP, 0.05); }); }
    else if (look.cloth === 'tabard') { w.limbs(1.05); belt(); const z = T.ahead(0.03, 1.02) + 0.03; for (const f of [1, -1]) T.hang({ on: hips, at: HIP, top: Array.from({ length: 7 }, (_, i) => [f * (i - 3) * 0.028, 1.045, f * (z - 0.004 * Math.abs(i - 3))]), rows: 9, len: 0.083, mat: cloth, gather: 0.007, count: 4, stiff: 0.17, pleat: 150, dir: () => [0, -1, f * 0.07], out: () => [0, 0, f] }); }
    else if (look.cloth === 'mantle') { for (const a of arms) { rig.capsule(a.shoulder, [0, 0.004, 0], a.elbow, [0, 0.02, 0], 0.104 * limb); } rig.capsule(torso, [-arm[0], arm[1] - CHEST[1] + 0.004, 0], torso, [arm[0], arm[1] - CHEST[1] + 0.004, 0], 0.104); w.mantle(w.wool(linenOf, { side: both, band: 0.007, bandColor: metal }), 7, 0.098); }
  };
  const after = dress(T, 'made', { rig, K, lite, dye: linenOf, thread, shape, as: null, gold: steel, cut }); T.sew(); for (const f of after) f();

  // ── the hands: a hand, in metal, to the wrist
  const HAND = BONES.map(([n]) => /^(hand|f\d)/.test(n)), held = new Float32Array(body.n); for (let v = 0; v < body.n; v++) for (let j = 0; j < 4; j++) if (HAND[body.bi[4 * v + j]]) held[v] += body.bw[4 * v + j];
  B.skin(geometryOf(body, body.pos, nor, (f) => [0, 1, 2, 3].every((c) => held[body.quads[f + c]] > 0.3)), steel);

  // ── what bends. A waist: discs of bronze on a column of light, half of them the hips' and half the chest's
  const sp = at('spine')[1], g0 = T.girth(1.12), W = [Math.abs(g0(PI / 2)[0]), (g0(0)[1] - g0(PI)[1]) / 2, (g0(0)[1] + g0(PI)[1]) / 2], disc = (r, h) => { const b = h / 2, L = [[0.034, -b], [r - 0.004, -b], [r, -b + 0.003], [r, b - 0.003], [r - 0.004, b], [0.034, b]]; return new THREE.LatheGeometry(L.map(([x, y]) => new THREE.Vector2(x, y)), lite ? 28 : 56); };
  for (let i = 0; i < 6; i++) { const y = 1.066 + i * 0.0225, k = 0.80 - 0.13 * Math.sin((PI * i) / 5), on = y < sp + 0.01 ? hips : torso, base = on === hips ? 0.96 : sp; put(on, i % 2 ? dark : steel, disc(W[0] * k, i % 2 ? 0.009 : 0.013).scale(1, 1, W[1] / W[0]), [0, y - base, W[2]]); }
  put(hips, lit, new THREE.CylinderGeometry(0.033, 0.033, 0.14, 20), [0, 1.12 - 0.96, W[2]]);
  // what is under the shells at the throat and either side of the waist
  const bowl = () => new THREE.SphereGeometry(1, lite ? 20 : 36, lite ? 10 : 18); put(torso, dark, bowl().scale(0.098, 0.040, 0.082), [0, at('neck')[1] - sp - 0.048, at('neck')[2] + 0.004]);
  put(hips, dark, bowl().scale(W[0] * 0.97, 0.022, W[1] * 0.97), [0, 1.066 - 0.96, W[2]]); put(torso, dark, bowl().scale(W[0] * 0.97, 0.022, W[1] * 0.97), [0, 1.188 - sp, W[2]]);
  // a neck: a rod in three rings
  const nk = at('neck'), hd = at('head'); put(torso, dark, new THREE.CylinderGeometry(0.030, 0.036, hd[1] - nk[1] + 0.09, 20), [0, (hd[1] + nk[1]) / 2 - sp, (hd[2] + nk[2]) / 2]); for (const [k, r] of [[-0.25, 0.063], [0.12, 0.054], [0.46, 0.047], [0.80, 0.043]]) put(torso, steel, torus(r, 0.0062, 1.05), [0, nk[1] + (hd[1] - nk[1]) * k - sp, nk[2] + (hd[2] - nk[2]) * k], [PI / 2 - 0.12, 0, 0]);
  // an elbow and a knee: a lens of light in a ring in a ring
  const hinge = (upper, lower, r) => { put(lower, dark, new THREE.CylinderGeometry(r * 0.62, r * 0.62, r * 1.55, 24), [0, 0, 0], [0, 0, PI / 2]); for (const s of [1, -1]) { put(lower, steel, torus(r * 0.60, r * 0.14), [s * r * 0.78, 0, 0], [0, PI / 2, 0]); put(lower, lit, new THREE.CylinderGeometry(r * 0.36, r * 0.36, 0.004, 20), [s * r * 0.80, 0, 0], [0, 0, PI / 2]); } put(upper, steel, torus(r * 0.98, r * 0.10), lowerAt(upper, lower), [0, PI / 2, 0]); };
  const lowerAt = (u, l) => [l.position.x, l.position.y, l.position.z];
  for (const a of arms) { hinge(a.shoulder, a.elbow, 0.036 * limb); put(a.hand, steel, torus(0.030 * limb, 0.0055, 1.12), [0, 0.004, 0], [PI / 2, 0, 0]); } for (const l of legs) { hinge(l.hip, l.knee, 0.052 * limb); put(l.ankle, steel, torus(0.040 * limb, 0.006, 1.1), [0, 0.045, -0.004], [PI / 2, 0, 0]); }

  // ── the light it runs on: an iris in the breast, in a ring marked off in degrees
  const eyeG = K.put.bind(null), lens = (on, p, r, tip = 0) => { const h = new THREE.Group(); h.position.set(...p); h.rotation.x = tip; on.add(h); const e = K.own(h, new THREE.SphereGeometry(0.42, lite ? 24 : 40, lite ? 12 : 20, 0, 2 * PI, 0, PI / 2).rotateX(PI / 2).scale(1, 1, 0.62), iris); e.scale.setScalar(r / 0.42); const o = K.own(h, degrees(1.10, 0.09, 0.06, 96), steel); o.scale.setScalar(r); const c = K.own(h, new THREE.TorusGeometry(1.0, 0.07, 10, n1), dark); c.scale.setScalar(r); return { h, ring: o }; };
  void eyeG; const bz = T.ahead(0, 1.315), heart = lens(torso, [0, 1.315 - sp, bz + 0.004], 0.030, -0.10);

  // ── the head
  const C = [0, shape.eyes[0][1] - hd[1] - 0.004, shape.eyes[0][2] - hd[2] - 0.062], H = new THREE.Group(); H.position.set(...C); head.add(H); const kind = look.head, eyes = [], pts = (l, r, m = lit) => K.own(H, pipe(l, { radius: () => r, seg: 6 }), m);
  const own = (edge, lift, m) => K.own(H, shellOf(edge, lift, lite), m), oval = (ax, ay, cy) => (x, y, z) => (z < 0 ? -0.05 : (1 - Math.hypot(x / ax, (y - cy) / ay)) * ax);
  const O = [0.071, 0.108, -0.010], mask = oval(...O), gone = () => 0.05;
  const rim = (k, lift) => lineOn((a) => O[0] * k * Math.sin(a), (a) => O[2] + O[1] * k * Math.cos(a), lite ? 40 : 80, lift);
  if (kind !== 'dome') { own(gone, 0, steel); for (const s of [1, -1]) { const e = new THREE.Group(); e.position.set(s * 0.0775, 0.002, -0.018); e.rotation.y = s * PI / 2; H.add(e); const d = K.own(e, degrees(0.032, 0.004, 0.0026, 72), steel); d.position.z = 0.004; const c = K.own(e, new THREE.CylinderGeometry(0.026, 0.029, 0.010, n1).rotateX(PI / 2), dark); c.position.z = 0.002; const l = K.own(e, new THREE.TorusGeometry(0.014, 0.0016, 6, n1), lit); l.position.z = 0.0078; } own((x, y, z) => Math.min(0.0045 - Math.abs(x), y - 0.05, 0.05), 0.003, dark); }
  const blink = () => { for (const s of [1, -1]) { const p = headAt(s * 0.40, 0.055), o = K.own(H, new THREE.SphereGeometry(1, 20, 12), dark), e = K.own(H, new THREE.SphereGeometry(1, 16, 10), lit); o.position.set(p[0], p[1], p[2] + 0.0046); o.rotation.y = s * 0.34; o.scale.set(0.0150, 0.0052, 0.0022); e.position.set(p[0], p[1], p[2] + 0.0062); e.rotation.y = s * 0.34; e.scale.set(0.0105, 0.0026, 0.0022); eyes.push(e); } };
  if (kind === 'visor') { const band = (x, y, z) => (z < -0.02 ? -0.05 : Math.min(0.024 - Math.abs(y - 0.016 - 0.10 * Math.max(0, z - 0.05)), 0.0795 - Math.abs(x))); own((x, y, z) => Math.min(mask(x, y, z), Math.abs(y - 0.016) - 0.027), 0.006, shell); K.own(H, shellOf(band, 0.008, lite), K.mat(shellStuff({ color: '#0b0d12', gold: metal, roughness: 0.08, crackle: 0, lite }))); const l = [], n = 28; for (let i = 0; i <= n; i++) { const p = headAt(-1.05 + (2.1 * i) / n, 0.085), r = Math.hypot(...p); l.push(p.map((c) => c * (1 + 0.0092 / r))); } pts(l, 0.0017); }
  else if (kind === 'lens') { own((x, y, z) => Math.min(mask(x, y, z), Math.hypot(x, y - 0.010) - 0.036), 0.006, shell); const p = headAt(0, 0.05); eyes.push(lens(H, [0, 0.010, p[2] + 0.002], 0.0305).h); pts(rim(1.03, 0.0035), 0.0017); }
  else if (kind === 'dome') { own((x, y) => -0.045 - y - 0, 0.0, steel); own((x, y, z) => Math.min(-0.050 - y, z + 0.03), 0.005, shell); const glass = K.mat(new THREE.MeshPhysicalMaterial({ color: '#0d1118', roughness: 0.04, metalness: 0.2, transparent: true, opacity: 0.42, clearcoat: 1, envMapIntensity: 1.4 })), d = K.own(H, new THREE.SphereGeometry(1, lite ? 32 : 56, lite ? 22 : 36), glass); d.scale.set(0.094, 0.122, 0.108); d.position.set(0, 0.012, -0.006); d.renderOrder = 2; const c = K.own(H, new THREE.TorusGeometry(1, 0.05, 10, lite ? 36 : 72).rotateX(PI / 2), steel); c.scale.set(0.083, 0.10, 0.098); c.position.set(0, -0.046, -0.004); const s = new THREE.Group(); s.position.set(0, 0.018, -0.004); H.add(s); const e = K.own(s, new THREE.SphereGeometry(0.017, 24, 16), lit); void e; const a = K.own(s, degrees(0.040, 0.004, 0.0022, 72), steel), b = K.own(s, degrees(0.056, 0.0035, 0.002, 96), steel); eyes.push({ rotation: a.rotation, dome: [a, b] }); }
  else { own(mask, 0.006, shell); pts(rim(1.035, 0.0040), 0.0022); blink(); if (kind === 'crest') { const L = [], F = new THREE.Shape(); void L; F.moveTo(0.058, 0.092); F.bezierCurveTo(0.052, 0.185, -0.05, 0.215, -0.150, 0.120); F.bezierCurveTo(-0.128, 0.105, -0.118, 0.06, -0.112, 0.01); F.bezierCurveTo(-0.10, 0.08, -0.02, 0.118, 0.058, 0.092); const c = K.own(H, new THREE.ExtrudeGeometry(F, { depth: 0.006, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 3, curveSegments: lite ? 10 : 24 }).translate(0, 0, -0.003).rotateY(-PI / 2), K.mat(plateStuff({ color: pale, lite }))); void c; } }
  K.build();

  // ── its life: the people's (./life.js), and its own light: it opens as it speaks, and its eyes shut and open
  const face = { material: { userData: { figure: { uGaze: { value: new THREE.Vector2() } } } } }, L = lively({ rig, B, eyes: [face], scale, seed: 7 }), g = face.material.userData.figure.uGaze.value; let t = 0, wink = 2;
  const frame = (dt) => { t += dt; U.uT.value = t; const talk = 0.5 + 0.22 * Math.sin(t * 0.9) * Math.sin(t * 0.37); U.uOpen.value += (talk - U.uOpen.value) * Math.min(1, dt * 3); heart.ring.rotation.z = 0.25 * t; if (t > wink + 0.16) wink = t + 2 + 3 * Math.abs(Math.sin(t * 7)); const shut = t > wink ? Math.sin((PI * (t - wink)) / 0.16) : 0; for (const e of eyes) { if (e.dome) { e.dome[0].rotation.set(0.5, t * 0.6, 0); e.dome[1].rotation.set(1.2, -t * 0.35, 0.3); } else if (e.isMesh) e.scale.y = 0.0026 * (1 - 0.92 * shut); else e.rotation.set(-g.y * 0.8, g.x * 0.9, 0); } for (const d of T.draw) d(); };
  const made = bodyOf(rig, K, { eye: shape.eyes[0][1], cloths: T.cloths, grip: [0.034, -0.062, 0.004], fist: (on) => L.fist(on), frame }), drop = made.dispose; made.dispose = () => { drop.call(made); B.dispose(); }; return made;
}
