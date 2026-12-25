// rig.js — A SCULPTED BODY'S BONES, MOVED: each bone is told which way it lies in the body's own space, and its place in
// its parent's is worked out; a leg or an arm is told where its end must be, and bends to it. For Nedjem and Medjat.
import * as THREE from 'three';

const V = () => new THREE.Vector3(), Qn = () => new THREE.Quaternion(), M4 = new THREE.Matrix4(), va = V(), vb = V(), vc = V(), vd = V(), qa = Qn(), qb = Qn();
export const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
// a turning that carries one line and the side it bends to onto another line and side
export function frame(d, n, out) { va.copy(d).normalize(); vb.copy(n).addScaledVector(va, -n.dot(va)).normalize(); vc.crossVectors(va, vb); return out.setFromRotationMatrix(M4.makeBasis(va, vb, vc)); }

export function createRig(list) {
  const bones = list.map((b) => { const o = new THREE.Bone(); o.name = b.n; return o; }), id = Object.fromEntries(list.map((b, i) => [b.n, i])), at = list.map((b) => new THREE.Vector3(...b.at)), up = list.map((b) => b.p), P = at.map((v) => v.clone()), W = list.map(() => Qn()), off = list.map(() => V());
  list.forEach((b, i) => { if (b.p >= 0) bones[b.p].add(bones[i]); bones[i].position.copy(at[i]).sub(b.p >= 0 ? at[b.p] : V()); });
  const skeleton = new THREE.Skeleton(bones, at.map((v) => new THREE.Matrix4().makeTranslation(-v.x, -v.y, -v.z)));
  const R = {
    bones, id, at, P, W, skeleton,
    // where a bone's joint is now, once those over it are told
    place(i) { const p = up[i]; if (p < 0) return P[i]; return P[i].copy(at[i]).sub(at[p]).add(off[i]).applyQuaternion(W[p]).add(P[p]); },
    root(i, pos, q) { P[i].copy(pos); W[i].copy(q); },
    // a bone lies turned by q in the body's own space; or by q from how its parent lies
    turn(name, q) { const i = id[name]; R.place(i); W[i].copy(q); return R; },
    bend(name, q) { const i = id[name], p = up[i]; R.place(i); W[i].copy(p < 0 ? qa.identity() : W[p]).multiply(q); return R; },
    keep(name) { return R.bend(name, qb.identity()); },
    slide(name, x, y, z) { off[id[name]].set(x, y, z); return R; },
    // two bones reach for a place with the joint between them toward `pole`; true if it was near enough
    reach(a, b, end, target, pole) {
      const ia = id[a], ib = id[b], ie = id[end], S = R.place(ia), r1 = vd.copy(at[ib]).sub(at[ia]), l1 = r1.length(), l2 = at[ie].distanceTo(at[ib]), dir = V().copy(target).sub(S), full = dir.length(), d = Math.min(l1 + l2 - 1e-4, Math.max(Math.abs(l1 - l2) + 1e-4, full)); dir.normalize();
      const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), side = V().copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize(), E = V().copy(S).addScaledVector(dir, k).addScaledVector(side, h), T = V().copy(S).addScaledVector(dir, d);
      const restA = V().copy(at[ib]).sub(at[ia]), restB = V().copy(at[ie]).sub(at[ib]), restN = V().crossVectors(restA, restB); if (restN.lengthSq() < 1e-10) restN.crossVectors(pole, restA); const newA = V().copy(E).sub(S), newB = V().copy(T).sub(E), newN = V().crossVectors(newA, newB); if (newN.lengthSq() < 1e-12) newN.crossVectors(newA, side);
      frame(newA, newN, qa); frame(restA, restN, qb); W[ia].copy(qa).multiply(qb.invert()); R.place(ib); frame(newB, newN, qa); frame(restB, restN, qb); W[ib].copy(qa).multiply(qb.invert()); R.place(ie); return full <= l1 + l2;
    },
    // where a place that lay at `v` on the resting body, and belongs to a bone, is now
    carried(name, v, out) { const i = id[name]; return out.copy(v).sub(at[i]).applyQuaternion(W[i]).add(P[i]); },
    // the bones as three.js wants them
    set() { for (let i = 0; i < bones.length; i++) { const p = up[i]; if (p < 0) { bones[i].position.copy(P[i]); bones[i].quaternion.copy(W[i]); } else { bones[i].position.copy(at[i]).sub(at[p]).add(off[i]); bones[i].quaternion.copy(qa.copy(W[p]).invert()).multiply(W[i]); } } },
  };
  return R;
}
export const ease = (dt, s) => 1 - Math.exp(-dt / Math.max(1e-4, s));
export const toward = (a, b, dt, s) => a + (b - a) * ease(dt, s);
export const wrap = (a) => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };
export const smooth01 = (t) => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
