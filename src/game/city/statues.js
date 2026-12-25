// statues.js — THE STATUES SET DOWN: the rams along the way and the kings before the gates, sculpted beforehand
// (scripts/city/sculpt/ram.js, king.js), each drawn whole near the eye and in fewer corners far off. All of them, plainer,
// stand in the temple's own shadow map. The rams come first (arrive.js): they stand beside whoever has just come.
import * as THREE from 'three';
import { rams, kings } from './plan.js';
import { readFigures, figureMaterial } from './figure.js';
import { adopt, LAYER } from './light.js';

const NEAR = { ram: 17, king: 60 }, KEEP = { ram: 22, king: 12 };          // m within which one is drawn whole; and how many at most
// `line`: what they are asked for in (arrive.js); `warm(what)`: its programs made ready before it is seen; `on()`: some have come
export function createStatues({ root, lite = false, line, warm = async () => {}, on = () => {} }) {
  const group = new THREE.Group(), sets = [], geos = [], mats = []; group.userData.city = true; root.add(group); let gone = false, at = -1;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3();
  function put(name, figs, list, place, stuff) {
    const near = figs[name].geometry, far = figs[name + '-far'].geometry, m = figureMaterial(stuff), where = list.map((it) => { const [x, y, z, yaw, k] = place(it); return { x, y, z, M: new THREE.Matrix4().compose(P.set(x, y, z), Q.setFromAxisAngle(UP, yaw), S.set(k, k, k)) }; });
    adopt(m, 'geometryNormal'); mats.push(m); geos.push(near, far); const own = new THREE.Group(); own.userData.city = true;
    const make = (g, n) => { const o = new THREE.InstancedMesh(g, m, n); o.userData.city = true; o.frustumCulled = false; o.matrixAutoUpdate = false; own.add(o); return o; };
    const shade = make(far, list.length); where.forEach((w, i) => shade.setMatrixAt(i, w.M)); shade.layers.set(LAYER.still); shade.instanceMatrix.needsUpdate = true;
    const set = { where, near: make(near, Math.min(list.length, KEEP[name])), far: make(far, list.length), reach: NEAR[name] * (lite ? 0.5 : 1), name };
    return [own, () => { if (gone) return; group.add(own); own.updateMatrixWorld(true); sets.push(set); at = -1; on(); }];
  }
  const come = async (name, ...how) => { const f = readFigures(await line.ask(name + '.pack')); if (gone) { for (const g of Object.values(f)) g.geometry.dispose(); return; } const [own, stand] = put(name, f, ...how); await warm(own); stand(); };
  const ready = Promise.all([
    come('ram', rams, (q) => [q.a, 1.35, q.c, q.s > 0 ? Math.PI : 0, 0.98], { key: 'ram', grain: 11, deep: 0.02, roughness: 0.92, envMapIntensity: 0.3 }),
    come('king', kings, (q) => [q.a, 0, q.c, q.turn ? Math.PI / 2 : Math.PI, q.tall / 11], { key: 'king', grain: 5, deep: 0.05, roughness: 0.8, envMapIntensity: 0.4 }),
  ]);
  return {
    group, sets, ready,
    // eye: where the eye is, in the city's frame
    update(t, eye) {
      if (!sets.length || t - at < 0.2) return; at = t;
      for (const s of sets) {
        const by = s.where.map((w) => ({ w, d: Math.hypot(w.x - eye[0], w.y + 2 - eye[1], w.z - eye[2]) })).sort((p, q) => p.d - q.d); let n = 0, f = 0;
        for (const { w, d } of by) if (d < s.reach && n < s.near.instanceMatrix.count) s.near.setMatrixAt(n++, w.M); else s.far.setMatrixAt(f++, w.M);
        for (const [o, k] of [[s.near, n], [s.far, f]]) { o.count = k; o.visible = k > 0; o.instanceMatrix.needsUpdate = true; }
      }
    },
    dispose() { gone = true; root.remove(group); for (const s of sets) { s.near.dispose(); s.far.dispose(); } for (const g of geos) g.dispose(); for (const m of mats) m.dispose(); },
  };
}
