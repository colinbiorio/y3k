// person.js — a person (first look)
import * as THREE from 'three';
import { shapeOf, normalsOf, sat, ss, BONES, ID } from './flesh-read.js';
import { createBones, measures, geometryOf } from './bones.js';
import { overLine, hairOf, tress, scalpOf } from './hair.js';
import { lively } from './life.js';
import { tailor } from './garb.js';
import { dress } from './wear.js';
import { threadStuff, clothStuff, skinStuff, eyeStuff, hairStuff, lashStuff } from './stuffs.js';
import { SKIN, DYE, EYES, TINT, LINEN, THREAD, OWN } from '../kinds.js';
import { createBiped } from '../bodies/biped.js';
import { bodyOf } from '../bodies/common.js';
import { helmet } from './helmet.js';
import { kit, cloth } from '../shape.js';

export function createPerson({ who = {}, tone = '#c08a63', hair = '#1c1310', iris = '#4a3020', scale = 1, lite = false, bare = 1, style = 'crop', wear = 'coat', dye = '#8f4a2c', linen = null, gleam = '#ffcf7a', as = null, seed = 1, brows = 1, beard = 0, freckle = 0, hat = null, sealed = false, eye: eyeAt = null } = {}) {
  const shape = shapeOf(who), rig = createBiped({ scale, ...measures(shape) }), K = kit(), B = createBones(rig, shape), body = shape.body, nor = normalsOf(body), e = shape.eyes[0], k = e[3] / 0.0145;
  shape.bodyNormals = nor;
  const thread = K.mat(threadStuff({ color: gleam, lite })), T = tailor({ rig, K, B, shape, lite, scale }), after = dress(T, wear, { sealed, rig, K, lite, dye, linen, thread, shape, as }), seen = T.sew(); for (const f of after) f();
  const skin = new Float32Array(4 * body.n);
  for (let v = 0; v < body.n; v++) {
    const x = Math.abs(body.pos[3 * v]), y = body.pos[3 * v + 1], z = body.pos[3 * v + 2], q = [x - e[0], y - e[1], z - e[2]].map((c) => c / k); let head = 0, fing = 0; for (let j = 0; j < 4; j++) { const n = BONES[body.bi[4 * v + j]][0]; if (/^(head|jaw|lid|under|brow)/.test(n)) head += body.bw[4 * v + j]; if (/^f\db/.test(n)) fing += body.bw[4 * v + j]; }
    const g = (a, b, c, r) => Math.exp(-((q[0] - a) ** 2 + (q[1] - b) ** 2 + (q[2] - c) ** 2) / (r * r)), ear = head * ss(0.036, 0.046, q[0]) * ss(-0.12, -0.09, q[2]) * ss(-0.055, -0.075, q[2]);
    skin[4 * v] = body.shut[v]; skin[4 * v + 1] = head > 0.5 ? sat((body.lip[v] - 0.5) / 0.35) ** 1.5 : 0;
    skin[4 * v + 2] = sat(0.42 * g(0.016, -0.036, 0.0, 0.024) * head + 0.6 * g(-0.032, -0.042, 0.03, 0.016) * head + 0.6 * ear + 0.4 * fing + 0.12);
    skin[4 * v + 3] = head > 0.3 && bare ? Math.max(-0.05, Math.min(0.05, overLine(shape, body.pos[3 * v], y, z))) - 0.05 * ear : -0.05;
  }
  const g = geometryOf(body, body.pos, nor, seen, { aSkin: [skin, 4] }), m = skinStuff({ tone, lip: new THREE.Color(tone).multiply(new THREE.Color(0.86, 0.5, 0.48)), brow: hair, hair, eyes: [e[0], e[1], e[2], k], brows, beard, freckle, age: shape.who.age, liner: as ? 0 : 0.6, lite }); K.mat(m); B.skin(g, m);
  const eye = K.mat(eyeStuff({ iris, lite })), eg = new THREE.SphereGeometry(1, 28, 20), eyes = shape.eyes.map((c) => { const o = K.own(rig.head, eg, eye), h = shape.at('head'); o.position.set(c[0] - h[0], c[1] - h[1], c[2] - h[2]); o.scale.setScalar(c[3] * 0.965); return o; });
  B.node.jaw.rotation.x = -0.035;
  const cloths = T.cloths, H = shape.at('head'), hm = K.mat(hairStuff({ color: hair, tip: new THREE.Color(hair).lerp(new THREE.Color('#8a5a34'), 0.25), lite })), lays = [];
  const lashes = shape.lashes, lg = geometryOf(lashes, lashes.pos, normalsOf(lashes), () => true); B.skin(lg, K.mat(lashStuff({ eyes: [e[0], e[1], e[2], k] })));
  if (style !== 'shaved') {
    const h = hairOf(shape, style, { lite }); h.geo.translate(-H[0], -H[1], -H[2]); K.own(rig.head, h.geo, hm);
    if (style === 'tail' || style === 'braid') {
      const pl = style === 'braid', rows = pl ? 10 : 8, len = pl ? 0.046 : 0.05, c = cloth({ anchor: rig.head, cols: 1, rows, top: [[h.tie.x - H[0], h.tie.y - H[1], h.tie.z - H[2]]], len, scale, gravity: 6, dir: (_, r) => [0, -1, -(pl ? 0.5 : 1.1) * Math.max(0, 1 - (r - 1) / 3)] });
      const t = tress({ rows, seg: lite ? 2 : 4, count: lite ? 12 : 22, plait: pl, len: rows * len, scale, thick: pl ? (u) => 0.0165 * k * (1 - 0.45 * u) * (u > 0.93 ? 0.7 : 1) : (u) => k * (0.012 + 0.014 * Math.sin(Math.PI * Math.min(1, u * 1.5 + 0.12)) - 0.006 * u) }); c.geo.dispose(); K.own(rig.group, t.geo, hm, { cull: false }); cloths.push({ cloth: c, stiff: 0.22 }); lays.push((f) => t.set(c.points, f)); rig.capsule(rig.torso, [0, 0.14, 0], rig.torso, [0, 0.44, -0.004], 0.115);
    }
  }
  if (hat) { const felt = K.mat(clothStuff({ color: hat, second: hat, weave: 'wool', edge: false, lite })), S = scalpOf(shape), g = hatOf(S, H); K.own(rig.head, g, felt); }
  if (sealed) helmet({ rig, K, shape, thread, lite });
  const L = lively({ rig, B, eyes, scale, seed, stoop: as?.stoop || 0 });
  // the thread of light: from the corner of the eye over the cheek to the turn of the jaw, down the neck and under the collar
  const X = (a, b, c) => [e[0] + a * k, e[1] + b * k, e[2] + c * k], N = shape.at('neck');
  if (!as) T.cord([T.onto([X(0.0185, -0.002, 0.005), X(0.025, -0.010, 0.0), X(0.032, -0.024, -0.008), X(0.036, -0.042, -0.022), X(0.036, -0.060, -0.040), X(0.033, -0.078, -0.052), [0.058, N[1] + 0.02, N[2] + 0.02], [0.07, N[1] - 0.02, N[2] + 0.02]], { lift: 0.0011 })], thread, { r: 0.0009, flat: 0.8, run: true });
  const front = [0, 0, 1];
  const made = bodyOf(rig, K, { eye: eyeAt ?? e[1], cloths, grip: [0.034, -0.062, 0.004], fist: (on) => L.fist(on), frame: () => { const q = rig.head.matrixWorld.elements; front[0] = q[8]; front[1] = q[9]; front[2] = q[10]; for (const l of lays) l(front); for (const d of T.draw) d(); } });
  const drop = made.dispose; made.dispose = () => { drop.call(made); B.dispose(); }; return made;
}

// a cap of felt: the head's own shape made a little larger, and a peak over the brow
function hatOf(S, H) {
  const N = 40, M = 12, pos = [], nor = [], ca = [], ed = [], idx = [], k = S.k, d = new THREE.Vector3();
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const th = (i / N) * 2 * Math.PI, el = (j / M) * 1.52, front = Math.max(0, Math.cos(th)); d.set(Math.sin(th) * Math.sin(el), Math.cos(el), Math.cos(th) * Math.sin(el)); let r = S.reach(d) + k * (0.013 + 0.010 * Math.sin(el * 2)); const p = d.clone().multiplyScalar(r).add(S.C); if (j === M) { p.x *= 1 + 0.02; p.z += k * 0.055 * front ** 1.5; p.y -= k * 0.008 * front; } pos.push(p.x - H[0], p.y - H[1], p.z - H[2]); nor.push(d.x, d.y, d.z); ca.push(th * 0.09, el * 0.1, 1, 0); ed.push(0.05); if (i && j) { const a = (j - 1) * (N + 1) + i - 1; idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); } }
  const g = new THREE.BufferGeometry(), f = (n, a, w) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), w)); f('position', pos, 3); f('normal', nor, 3); f('aCloth', ca, 4); f('aEdge', ed, 1); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// THE HUMAN KIND (../kinds.js): its five choices, as a person. `as` is somebody of the town (../folk.js bodyOfWords), in clothes of their own.
const HAIR = OWN.tint, IRIS = OWN.eyes, GLEAM = OWN.thread;           // what goes with a skin and with a dye (../kinds.js)
// a build: its height, and what it does to the shape (./flesh-read.js)
const BUILDS = { even: [1, { man: 0.1 }], slight: [0.93, { man: -0.85, wide: 0.97, limb: 0.95 }], lean: [1.05, { man: 0.35, wide: 0.95, deep: 0.93, limb: 0.9, cheek: 0.7 }], broad: [1.03, { man: 1, wide: 1.08, deep: 1.05, limb: 1.08, jaw: 0.7 }], heavy: [0.98, { man: 0.6, wide: 1.08, deep: 1.18, limb: 1.14, belly: 0.9, jaw: 0.4 }] };
const PEOPLE = { sand: { south: 0.2, nose: 0.4 }, ochre: { south: 0.35, east: 0.15, lips: 0.2 }, sienna: { south: 0.75, lips: 0.3 }, umber: { south: 1, lips: 0.4 }, pearl: { nose: 0.2, cheek: 0.2 }, honey: { south: 0.1, east: 0.8, nose: -0.2 }, clay: { south: 0.4, east: 0.4, nose: 0.5, cheek: 0.4 }, ebony: { south: 0.95, lips: 0.3, cheek: 0.4 } };
// a face, over what its people and its build made of it
const FACES = { open: { eyes: 2.2, brow: -1.2, jaw: -0.6, cheek: 0.3, smile: 1.2, lips: -0.3, nose: -0.6 }, strong: { jaw: 1.7, brow: 1.8, nose: 1.4, cheek: 0.8, smile: -0.5, lips: -0.4, eyes: -0.5 }, soft: { jaw: -1.4, cheek: -1.2, lips: 1.5, nose: -1.9, brow: -0.9, eyes: 0.9 }, fine: { cheek: 1.7, jaw: -1.5, nose: 0.2, lips: -0.6, eyes: 1.1, brow: -0.2 }, long: { nose: 2.4, cheek: 1.2, jaw: 0.6, brow: 1.0, lips: -0.6, eyes: -0.6 }, elder: { age: 1, nose: 1.4, cheek: 0.9, smile: 0.8, lips: -0.5, brow: 0.4 } };
export const TALL = 0.955;                    // these bodies are drawn so much smaller than they were measured: as high as the human always stood
export function personOf(look, { lite = false, as = null, sealed = false } = {}) {
  if (sealed) look = { ...look, clothing: 'suit', hair: ['tail', 'braid', 'long'].includes(look.hair) ? 'bun' : look.hair };          // no air: ./helmet.js
  const [tall, form] = BUILDS[look.build] || BUILDS.even, of = SKIN[look.skin] ? look.skin : 'sand', h = as ? as.seed || 1 : 1, r = (n) => { const s = Math.sin(h * 12.9898 + n * 78.233) * 43758.5453; return s - Math.floor(s); }, own = as ? { nose: r(1) * 2.4 - 0.9, jaw: r(2) * 2 - 1, brow: r(3) * 1.6 - 0.5, cheek: r(4) * 2 - 0.8, lips: r(5) * 1.8 - 1, eyes: r(6) * 2 - 1, smile: 1.7 + 1.2 * r(9), east: 0.25 * r(10), wide: 0.97 + 0.05 * r(11) } : {};
  const who = { ...PEOPLE[of], ...form, ...own, ...(as ? { man: as.woman ? -0.9 : as.child ? 0.35 : Math.max(0.55, form.man), age: as.old ? 1 : 0.15 + 0.4 * r(7), head: as.child ? 1.1 : 1, belly: (form.belly || 0) + (as.old ? 0.25 : 0) } : {}) };
  if (!as) for (const [k, v] of Object.entries(FACES[look.face] || {})) who[k] = (who[k] ?? { brow: -0.45, cheek: 0.25, smile: 2.3, lips: -0.9 }[k] ?? 0) + v;
  return createPerson({ who, tone: of === 'pearl' ? '#dfc0a8' : SKIN[of], hair: as?.hair || TINT[look.tint] || HAIR[of], iris: as ? ['#3d2918', '#4c6a72', '#55684a', '#2e1c12'][Math.floor(r(8) * 4)] : EYES[look.eyes] || IRIS[of], scale: TALL * tall * (as?.tall || 1), lite, style: as?.bun ? 'bun' : as?.long ? 'long' : look.hair, wear: as ? 'town' : look.clothing, dye: DYE[look.dye] || DYE.rust, gleam: THREAD[look.thread] || GLEAM[look.dye], linen: as ? null : LINEN[look.linen] || null, as, seed: h, beard: as?.beard || 0, hat: as?.hat || null, sealed, eye: 1.45 / TALL });
}
