// bones.js — ONE SKIN ON THE STRIDE'S BONES. The two-legged rig (../bodies/biped.js) has eleven joints and knows how to
// walk. A body has a back that bends along its length, shoulders that rise, a neck, wrists that turn, fingers, lids and a
// jaw: those are here, hung on the rig's own joints, and the skin follows them all.
import * as THREE from 'three';
import { BONES, ID } from './flesh-read.js';

// the measures of a shape, as the rig is told them
export function measures(shape) {
  const a = shape.at, sp = a('spine')[1], arm = a('armL'), hd = a('head');
  return { build: { thigh: 0.96 - a('shinL')[1], shin: a('shinL')[1] - 0.08, hip: a('thighL')[0], ball: a('toeL')[2] * 0.94 }, waist: sp - 0.96, shoulder: [arm[0], arm[1] - sp, arm[2]], upper: arm[1] - a('foreL')[1], fore: a('foreL')[1] - a('handL')[1], neck: [0, hd[1] - sp, hd[2]] };
}
export function createBones(rig, shape) {
  const bones = [], node = {}, held = {}, sp = shape.at('spine')[1], [L, R] = [0, 1];
  // which joint of the rig carries a bone, and where that joint is on the resting body
  const joint = (n) => { const s = n.endsWith('L') ? L : R, m = n.slice(0, -1), l = rig.legs[s], a = rig.arms[s], A = shape.at('arm' + 'LR'[s]);
    if (n === 'pelvis' || n === 'spine') return [rig.hips, [0, 0.96, 0]]; if (n === 'chest' || n === 'neck' || m === 'clav') return [rig.torso, [0, sp, 0]]; if (n === 'head' || n === 'jaw' || /^(lid|under|brow)/.test(m)) return [rig.head, shape.at('head')];
    if (m === 'arm') return [a.shoulder, A]; if (m === 'fore' || m === 'turn') return [a.elbow, shape.at('fore' + 'LR'[s])]; if (m === 'hand' || /^f\d/.test(m)) return [a.hand, shape.at('hand' + 'LR'[s])];
    if (m === 'thigh') return [l.hip, shape.at(n)]; if (m === 'shin') return [l.knee, shape.at(n)]; const f = shape.at('foot' + 'LR'[s]); return [l.ankle, [f[0], f[1], 0]]; };
  BONES.forEach(([n], i) => {
    const b = new THREE.Bone(), J = shape.J[i]; let [par, at] = joint(n); const over = n.match(/^f(\d)b([LR])$/);
    if (over) { par = node[`f${over[1]}a${over[2]}`]; at = shape.at(`f${over[1]}a${over[2]}`); }
    b.name = n; b.position.set(J[0] - at[0], J[1] - at[1], J[2] - at[2]); par.add(b); bones.push(b); node[n] = b; held[n] = b.position.clone();
  });
  const skeleton = new THREE.Skeleton(bones, shape.J.map((J) => new THREE.Matrix4().makeTranslation(-J[0], -J[1], -J[2])));
  return { skeleton, node, rest: held, id: ID,
    // a surface that follows them (its corners carry skinIndex and skinWeight); it hangs in the rig, so it is where the body is
    skin(geo, mat) { const m = new THREE.SkinnedMesh(geo, mat); m.bindMode = 'attached'; rig.rig.add(m); m.bind(skeleton, new THREE.Matrix4()); m.frustumCulled = false; return m; },
    dispose() { skeleton.dispose(); } };
}
// corners of a mesh, chosen, as a geometry: `use(v)` says which corners may be drawn (a face needs all four), `more` its own attributes
export function geometryOf(m, pos, nor, quadsKept, more = {}) {
  const at = new Int32Array(m.n).fill(-1), idx = [], list = []; const id = (v) => (at[v] < 0 ? (list.push(v), (at[v] = list.length - 1)) : at[v]);
  for (let f = 0; f < m.quads.length; f += 4) { if (!quadsKept(f)) continue; const a = id(m.quads[f]), b = id(m.quads[f + 1]), c = id(m.quads[f + 2]), d = id(m.quads[f + 3]); idx.push(a, b, c); if (d !== c) idx.push(a, c, d); }
  const n = list.length, g = new THREE.BufferGeometry(), pick = (A, w, T = Float32Array) => { const o = new T(n * w); for (let i = 0; i < n; i++) for (let k = 0; k < w; k++) o[i * w + k] = A[list[i] * w + k]; return o; };
  g.setAttribute('position', new THREE.BufferAttribute(pick(pos, 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(pick(nor, 3), 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(pick(m.bi, 4, Uint8Array), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(pick(m.bw, 4), 4));
  for (const [k, [A, w]] of Object.entries(more)) g.setAttribute(k, new THREE.BufferAttribute(pick(A, w), w));
  g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1)); return g;
}
