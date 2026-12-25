// person.js — a person (first look)
import * as THREE from 'three';
import { shapeOf, normalsOf, sat, ss, BONES, ID } from './flesh-read.js';
import { createBones, measures, geometryOf } from './bones.js';
import { overLine, hairOf, tress } from './hair.js';
import { tailor } from './garb.js';
import { dress } from './wear.js';
import { threadStuff, plateStuff, skinStuff, eyeStuff, hairStuff, lashStuff } from './stuffs.js';
import { createBiped } from '../bodies/biped.js';
import { bodyOf } from '../bodies/common.js';
import { kit, cloth } from '../shape.js';

export function createPerson({ who = {}, tone = '#c08a63', hair = '#1c1310', iris = '#4a3020', scale = 1, lite = false, bare = 1, style = 'crop', wear = 'coat', dye = '#8f4a2c', gleam = '#ffcf7a' } = {}) {
  const shape = shapeOf(who), rig = createBiped({ scale, ...measures(shape) }), K = kit(), B = createBones(rig, shape), body = shape.body, nor = normalsOf(body), e = shape.eyes[0], k = e[3] / 0.0145;
  shape.bodyNormals = nor;
  const thread = K.mat(threadStuff({ color: gleam, lite })), T = tailor({ rig, K, B, shape, lite, scale }), after = dress(T, wear, { rig, K, lite, dye, thread, shape }), seen = T.sew(); for (const f of after) f();
  const skin = new Float32Array(4 * body.n);
  for (let v = 0; v < body.n; v++) {
    const x = Math.abs(body.pos[3 * v]), y = body.pos[3 * v + 1], z = body.pos[3 * v + 2], q = [x - e[0], y - e[1], z - e[2]].map((c) => c / k); let head = 0, fing = 0; for (let j = 0; j < 4; j++) { const n = BONES[body.bi[4 * v + j]][0]; if (/^(head|jaw|lid|under|brow)/.test(n)) head += body.bw[4 * v + j]; if (/^f\db/.test(n)) fing += body.bw[4 * v + j]; }
    const g = (a, b, c, r) => Math.exp(-((q[0] - a) ** 2 + (q[1] - b) ** 2 + (q[2] - c) ** 2) / (r * r)), ear = head * ss(0.036, 0.046, q[0]) * ss(-0.12, -0.09, q[2]) * ss(-0.055, -0.075, q[2]);
    skin[4 * v] = body.shut[v]; skin[4 * v + 1] = head > 0.5 ? sat((body.lip[v] - 0.5) / 0.35) ** 1.5 : 0;
    skin[4 * v + 2] = sat(0.42 * g(0.016, -0.036, 0.0, 0.024) * head + 0.6 * g(-0.032, -0.042, 0.03, 0.016) * head + 0.6 * ear + 0.4 * fing + 0.12);
    skin[4 * v + 3] = head > 0.3 && bare ? Math.max(-0.05, Math.min(0.05, overLine(shape, body.pos[3 * v], y, z))) - 0.05 * ear : -0.05;
  }
  const g = geometryOf(body, body.pos, nor, seen, { aSkin: [skin, 4] }), m = skinStuff({ tone, lip: new THREE.Color(tone).multiply(new THREE.Color(0.86, 0.5, 0.48)), brow: hair, hair, eyes: [e[0], e[1], e[2], k], lite }); K.mat(m); B.skin(g, m);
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
  // the thread of light: from the corner of the eye along the temple, behind the ear and down the neck, under the collar
  const X = (a, b, c) => [e[0] + a * k, e[1] + b * k, e[2] + c * k], N = shape.at('neck');
  T.cord([T.onto([X(0.019, 0.002, 0.004), X(0.030, 0.005, -0.012), X(0.040, 0.004, -0.036), X(0.045, -0.004, -0.058), X(0.043, -0.03, -0.062), X(0.036, -0.055, -0.07), [0.058, N[1] + 0.02, N[2] + 0.02], [0.07, N[1] - 0.02, N[2] + 0.02]], { lift: 0.0004 })], thread, { r: 0.0009, flat: 0.8, run: true });
  const front = [0, 0, 1];
  return bodyOf(rig, K, { eye: e[1], cloths, frame: () => { const q = rig.head.matrixWorld.elements; front[0] = q[8]; front[1] = q[9]; front[2] = q[10]; for (const l of lays) l(front); for (const d of T.draw) d(); } });
}
