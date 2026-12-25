// stage.js — THE CITY ON THE PLAIN OF ZHOU, STANDING: put up in the country it stood in (../earth/land.js), under that country's own sky and
// light. From afar it is walls and roofs, by squares; the few squares about somebody are built again with all that is in them, one at a time.
import * as THREE from 'three';
import { dice, xz } from './plan.js';
import { FIRES, trees as wood } from './town.js';
import { CELL, great, ground, square, squares } from './build.js';
import { createStuff } from './stuff.js';
import { NEAR_FIRES } from '../tyre/stuff.js';
import { flames } from '../city/flames.js';
import { sheet, tree } from '../earth/trees.js';
import { createHerds } from './herds.js';
import { createScrub } from './scrub.js';

const breath = () => new Promise((r) => setTimeout(r, 0));
/** `at`: [x, z] of the city's middle in the country's numbers; `alive()`: is it still wanted? → null when it is not */
export async function createStage({ scene, at, lite = false, alive = () => true }) {
  const root = new THREE.Group(), geos = new Set(), mats = [], time = { value: 0 }; root.position.set(at[0], 0, at[1]); root.updateMatrixWorld(true);
  const S = createStuff({ time, lite }), stuff = S.dress(S.material()); mats.push(stuff); S.U.uFrom.value.copy(root.position);
  const mesh = (g, shadow = true) => { const o = new THREE.Mesh(g, stuff); geos.add(g); o.castShadow = shadow; o.receiveShadow = true; o.matrixAutoUpdate = false; o.updateMatrix(); return o; }, stop = () => { for (const g of geos) g.dispose(); for (const m of mats) m.dispose(); return null; };
  root.add(mesh(ground(lite), false)); await breath(); if (!alive()) return stop(); root.add(mesh(great(lite))); await breath(); if (!alive()) return stop(); const list = squares.map((q) => ({ q, at: xz(q.u, q.v), far: null, fine: null }));
  { let t = performance.now(); for (const s of list) { root.add(s.far = mesh(square(s.q, false))); if (performance.now() - t > 24) { await breath(); if (!alive()) return stop(); t = performance.now(); } } }
  // the trees: the country's own broad ones (../earth/trees.js), whole near by and a few sprays further off
  const tex = sheet(), bark = new THREE.MeshLambertMaterial({ color: 0x6d5a48 }), leaf = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.42, side: THREE.DoubleSide }), wind = (m) => { m.onBeforeCompile = (s) => { s.uniforms.uTime = time; s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float ph = instanceMatrix[3].x * 0.13 + instanceMatrix[3].z * 0.17; transformed.xz += vec2( 0.012, 0.009 ) * position.y * position.y * ( sin( uTime * 0.9 + ph ) + 0.4 * sin( uTime * 2.3 + ph * 3.0 ) ); }'); }; }; wind(bark); wind(leaf); mats.push(bark, leaf, tex); const [wn, ln] = tree(1, false), [wf, lf] = tree(1, true); for (const g of [wn, ln, wf, lf]) geos.add(g);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Z = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), trees = wood.filter((_, i) => !lite || i % 2 === 0).map((p, i) => { const [x, z] = xz(p.u, p.v); return { ...p, x, z, i, near: false }; }), NEAR = lite ? 34 : 120, R0 = lite ? 45 : 85, inst = (g, m, n, near) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.castShadow = near; o.receiveShadow = true; root.add(o); return o; };
  const FW = inst(wf, bark, trees.length, false), FL = inst(lf, leaf, trees.length, false), NW = inst(wn, bark, NEAR, true), NL = inst(ln, leaf, NEAR, true), C = new THREE.Color(), R = dice(8); NW.count = NL.count = 0; NL.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.42, side: THREE.DoubleSide }); mats.push(NL.customDepthMaterial);
  const set = (o, l, i, p, y) => { M.compose(P.set(p.x, y, p.z), Q.setFromAxisAngle(Y, p.turn), Z.set(p.h * p.wide, p.h, p.h * p.wide)); o.setMatrixAt(i, M); l.setMatrixAt(i, M); }, plant = (p) => set(FW, FL, p.i, p, p.near ? -90 : p.y); for (const p of trees) { p.wide = 0.9 + 0.35 * R(); const k = 1.15 + 0.6 * R(), y = 0.85 + 0.35 * R(); p.c = [k * (0.95 + 0.25 * y), k, k * 0.82]; plant(p); FL.setColorAt(p.i, C.setRGB(...p.c)); } for (let i = 0; i < NEAR; i++) NL.setColorAt(i, C.setRGB(1, 1, 1));
  const grove = new THREE.Vector3(1e9, 0, 0), herds = createHerds({ root, S, lite }), scrub = createScrub({ root, S, lite });
  function groves(eye) { if (grove.distanceToSquared(eye) < 64) return; grove.copy(eye); const l = []; for (const p of trees) { p.d = (p.x - eye.x) ** 2 + (p.z - eye.z) ** 2; if (p.d < R0 * R0) l.push(p); else if (p.near) { p.near = false; plant(p); } } l.sort((a, b) => a.d - b.d); l.forEach((p, i) => { const was = p.near; p.near = i < NEAR; if (p.near) { set(NW, NL, i, p, p.y); NL.setColorAt(i, C.setRGB(...p.c)); } if (was !== p.near) plant(p); }); NW.count = NL.count = Math.min(NEAR, l.length); for (const o of [NW, NL, FW, FL]) o.instanceMatrix.needsUpdate = true; NL.instanceColor.needsUpdate = true; }
  // the Sun of this country: its shadows are drawn closer to the feet here; what it throws back up from the ground follows it
  const key = scene.children.find((o) => o.isDirectionalLight && o.castShadow), was = key && [key.shadow.bias, key.shadow.normalBias]; if (key) { key.shadow.bias = -0.00012; key.shadow.normalBias = 0.07; }
  const glow = { value: 0 }, fire = flames(time, glow, FIRES); fire.frustumCulled = false; fire.userData.earth = true; geos.add(fire.geometry); mats.push(fire.material); root.add(fire); scene.add(root);
  const eye = new THREE.Vector3(), order = FIRES.map((f) => ({ f, d: 0 })), KEEP = lite ? 7 : 16, SEE = lite ? 120 : 200; let turn = 0;
  // the nearest square not yet whole is built; those long left are let go
  function closer() {
    for (const s of list) s.d = Math.max(0, Math.hypot(s.at[0] - eye.x, s.at[1] - eye.z) - CELL * 0.55); const next = eye.y > 160 ? null : list.filter((s) => !s.fine && s.d < SEE).sort((a, b) => a.d - b.d)[0]; if (next) { next.fine = mesh(square(next.q, true)); root.add(next.fine); }
    const whole = list.filter((s) => s.fine).sort((a, b) => a.d - b.d); whole.forEach((s, i) => { const on = s.d < SEE * 1.15 && eye.y < 220; s.fine.visible = on; s.far.visible = !on; if (i >= KEEP && s.d > SEE * 1.4) { root.remove(s.fine); geos.delete(s.fine.geometry); s.fine.geometry.dispose(); s.fine = null; s.far.visible = true; } });
  }
  return {
    root, S, time, glow, herds, place: root.position,
    /** `night`: 0 by day, 1 at night (dusk between) */
    update(t, camera, night) {
      time.value = t; S.U.uBounce.value = key ? Math.min(1, key.intensity / 3) : 1 - night; S.U.uEye3.value.copy(camera.position); S.U.uLamp.value = night * 0.95; S.U.uGlow.value = night; glow.value = night * 2.4; fire.visible = night > 0.01; eye.copy(camera.position).sub(root.position); if (turn++ % 9 === 0) closer(); groves(eye); herds.update(t, eye, night); scrub.update(eye);
      if (night > 0.01 && turn % 12 === 0) { for (const o of order) o.d = Math.hypot(o.f[0] - eye.x, o.f[1] - eye.y, o.f[2] - eye.z); order.sort((a, b) => a.d - b.d); for (let i = 0; i < NEAR_FIRES; i++) { const [x, y, z, k] = order[i].f; S.U.uFire.value[i].set(x, y, z, 7.5 * k); } }
    },
    read: () => ({ sun: key?.intensity, squares: list.length, whole: list.filter((s) => s.fine).length, trees: trees.length, tris: Math.round([...geos].reduce((a, g) => a + (g.index?.count || 0) / 3, 0)) }),
    dispose() { if (key) [key.shadow.bias, key.shadow.normalBias] = was; scene.remove(root); herds.dispose(); scrub.dispose(); for (const o of [FW, FL, NW, NL]) o.dispose(); stop(); },
  };
}
