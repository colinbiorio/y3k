// stage.js — TYRE, STANDING: the island put up in the country it stood in (../earth/land.js), under that country's own sky and
// light. It is one group, set down at the island's middle; `on.js` puts it there when somebody comes near.
import * as THREE from 'three';
import { FIRES, SHIPS } from './plan.js';
import { great, ground, lived, ship, shoreTown, town, wares, works } from './build.js';
import { createStuff, NEAR_FIRES } from './stuff.js';
import { flames } from '../city/flames.js';
import { createGulls } from './gulls.js';

const breath = () => new Promise((r) => setTimeout(r, 0));
/** `at`: [x, z] of the island's middle in the country's numbers; `alive()`: is it still wanted? → null when it is not */
export async function createStage({ scene, renderer, at, lite = false, alive = () => true }) {
  const root = new THREE.Group(), geos = [], mats = [], time = { value: 0 }, parts = {}; root.position.set(at[0], 0, at[1]); root.updateMatrixWorld(true);
  const S = createStuff({ time, lite }), stuff = S.dress(S.material()); mats.push(stuff); S.U.uFrom.value.copy(root.position);
  const put = async (name, K, shadow = true) => { const g = K.geometry(), o = new THREE.Mesh(g, stuff); geos.push(g); o.castShadow = shadow; o.receiveShadow = true; o.matrixAutoUpdate = false; o.updateMatrix(); root.add(o); parts[name] = o; await breath(); return alive(); };
  const bowls = FIRES.filter((f) => f[1] < 12 && f[3] !== 1.5 && f[3] !== 1.35), stop = () => { for (const g of geos) g.dispose(); for (const m of mats) m.dispose(); return null; };
  if (!await put('ground', ground(lite))) return stop(); if (!await put('works', works(lite))) return stop(); if (!await put('great', great(lite))) return stop();
  const Q = town(lite); for (let i = 0; i < Q.length; i++) if (!await put('town' + i, Q[i])) return stop(); if (!await put('shore', shoreTown(lite))) return stop(); if (!await put('wares', wares(lite, bowls))) return stop(); if (!await put('lived', lived(lite))) return stop();
  // the ships at their moorings: three kinds, each a little its own
  const fleet = [0, 1, 2].map((k) => { const g = ship(k, lite).geometry(), list = SHIPS.filter((s) => (s.k % 5 === 4 ? 2 : s.k % 2) === k), o = new THREE.InstancedMesh(g, stuff, list.length); geos.push(g); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; root.add(o); return { o, list }; }), M = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), P = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const rock = (t) => { for (const { o, list } of fleet) { list.forEach((s, i) => { const a = s.k * 1.7; E.set(0.012 * Math.sin(t * 0.8 + a), s.yaw + 0.012 * Math.sin(t * 0.23 + a), 0.03 * Math.sin(t * 0.63 + a * 2)); o.setMatrixAt(i, M.compose(P.set(s.x, 0.07 * Math.sin(t * 0.7 + a), s.z), q.setFromEuler(E), one)); }); o.instanceMatrix.needsUpdate = true; } }; rock(0);
  const glow = { value: 0 }, fire = flames(time, glow, FIRES); fire.frustumCulled = false; fire.userData.earth = true; geos.push(fire.geometry); mats.push(fire.material); root.add(fire);
  const gulls = createGulls({ root, time, lite }); scene.add(root);
  const eye = new THREE.Vector3(), order = FIRES.map((f) => ({ f, d: 0 })); let turn = 0;
  return {
    root, parts, S, gulls, time, glow, place: root.position,
    /** `night`: 0 by day, 1 at night (dusk between) */
    update(t, camera, night) {
      time.value = t; S.U.uEye3.value.copy(camera.position); S.U.uLamp.value = night * 0.95; S.U.uGlow.value = night; glow.value = night * 2.4; fire.visible = night > 0.01; rock(t); eye.copy(camera.position).sub(root.position); gulls.update(t, eye, night);
      if (night > 0.01 && turn++ % 12 === 0) { for (const o of order) o.d = Math.hypot(o.f[0] - eye.x, o.f[1] - eye.y, o.f[2] - eye.z); order.sort((a, b) => a.d - b.d); for (let i = 0; i < NEAR_FIRES; i++) { const [x, y, z, k] = order[i].f; S.U.uFire.value[i].set(x, y, z, 7.5 * k); } }
    },
    read: () => ({ tris: Object.fromEntries(Object.entries(parts).map(([k, o]) => [k, o.geometry.index.count / 3])) }),
    dispose() { scene.remove(root); gulls.dispose(); for (const { o } of fleet) o.dispose(); stop(); },
  };
}
