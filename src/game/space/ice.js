// ice.js: AMONG THE RINGS. A ring is not a sheet: it is blocks of ice, from grains to the size of a house, in a layer a few tens of
// metres thick. Close by, they are here: each cell of the ring's plane has its own, the same each time, as many as that part of the
// ring lets little light through. True: the sizes, the thinness, where the rings are full and where they are open. Chosen: the
// blocks stand still about the ship (they would pass it at many kilometres a second unless it went round with them), and there are
// fewer than in the thickest ring, so that one can fly between them.
import * as THREE from 'three';
import { hash3, noise3 } from '../worlds/recipe.mjs';
const L = 16, THICK = 14;
export function createIce(scene, { lite = false } = {}) {
  const N = lite ? 1400 : 5200, REACH = lite ? 230 : 430, group = new THREE.Group(), gone = []; let key = '', shown = 0;
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0, flatShading: true }); gone.push(m);
  const BIG = lite ? 60 : 200, room = (k) => (k === 3 ? BIG : Math.ceil(N / 3));          // the last kind: the great blocks, fewer and far finer
  const kinds = [0, 1, 2, 3].map((s) => {
    const g = new THREE.IcosahedronGeometry(0.5, s === 3 ? (lite ? 7 : 13) : 1), p = g.attributes.position; gone.push(g);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = (s === 3 ? 0.12 * noise3(x * 19 + 60, y * 19 + 60, z * 19 + 60) + 0.06 * noise3(x * 47 + 60, y * 47 + 60, z * 47 + 60) : 0) + 0.62 + 0.55 * noise3(x * 3.1 + s * 7 + 20, y * 3.1 + 20, z * 3.1 + 20) + 0.3 * noise3(x * 8 + 40, y * 8 + s * 3 + 40, z * 8 + 40); p.setXYZ(i, x * k * (1 + 0.25 * s), y * k, z * k * (1 - 0.12 * s)); }
    g.computeVertexNormals(); const o = new THREE.InstancedMesh(g, m, room(s)); o.frustumCulled = false; o.count = 0; o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3 * room(s)), 3); group.add(o); return o;
  });
  group.visible = false; scene.add(group);
  const held = [];
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), X = new THREE.Vector3(), B = new THREE.Matrix4(), O = [0, 0];
  /** at: the eye from the planet's middle (km); F: the planet's own axes; full(r km): how full the ring is there, 0..1; hue */
  function update(at, F, ring, full, hue) {
    const q = [0, 1, 2].map((k) => (F[3 * k] * at[0] + F[3 * k + 1] * at[1] + F[3 * k + 2] * at[2]) * 1000), r = Math.hypot(q[0], q[1]) / 1000;
    if (Math.abs(q[2]) > REACH * 3 || r < ring[0] - 1 || r > ring[1] + 1) { group.visible = false; key = ''; return false; }
    group.visible = true; const ci = Math.floor(q[0] / (2 * L)), cj = Math.floor(q[1] / (2 * L)), now = `${ci},${cj}`;
    if (now !== key) {
      key = now; O[0] = (ci + 0.5) * 2 * L; O[1] = (cj + 0.5) * 2 * L; held.length = 0; const n = [0, 0, 0, 0], i0 = Math.floor(O[0] / L), j0 = Math.floor(O[1] / L), w = Math.ceil(REACH / L), f = Math.min(1, Math.max(0, full(r)));
      for (let ring_ = 0; ring_ <= w; ring_++) for (let e = -ring_; e <= ring_; e++) for (const [a, b] of ring_ ? [[e, -ring_], [e, ring_], ...(Math.abs(e) < ring_ ? [[-ring_, e], [ring_, e]] : [])] : [[0, 0]]) {
        const i = i0 + a, j = j0 + b, h = (k) => hash3(i | 0, j | 0, 900 + k); if (h(0) > f * 0.95) continue;
        const x = (i + h(1)) * L - O[0], y = (j + h(2)) * L - O[1], d = Math.hypot(x, y); if (d > REACH) continue; const s = Math.min(11, 0.9 * (1 - h(3)) ** -0.72) * Math.min(1, (REACH - d) / (REACH * 0.35)), k = s > 3.2 && n[3] < BIG ? 3 : Math.floor(h(4) * 3) % 3; if (n[k] >= room(k) || s < 0.05) continue;
        P.set(x, y, (h(5) + h(6) - 1) * THICK); Q.set(h(7) - 0.5, h(8) - 0.5, h(9) - 0.5, h(10) - 0.5).normalize(); S.setScalar(s * 1.5); if (s > 0.8 && d < 160) held.push([P.x, P.y, P.z, s * 0.78]); kinds[k].setMatrixAt(n[k], M.compose(P, Q, S)); const v = 0.62 + 0.38 * h(11); kinds[k].instanceColor.setXYZ(n[k]++, hue[0] * v, hue[1] * v, hue[2] * v);
      }
      shown = 0; kinds.forEach((o, k) => { o.count = n[k]; shown += n[k]; o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; });
    }
    B.set(F[0], F[3], F[6], 0, F[1], F[4], F[7], 0, F[2], F[5], F[8], 0, 0, 0, 0, 1); group.quaternion.setFromRotationMatrix(B); X.set(O[0] - q[0], O[1] - q[1], -q[2]).applyQuaternion(group.quaternion); group.position.copy(X); return true;
  }
  /** a ship among them is turned aside by the larger ones: how far (metres, on the sky's own axes) it must move to be clear, or null.
   *  `ship`: where it is about the eye; `half`: how large it is */
  function push(ship, half) {
    if (!group.visible) return null; X.set(...ship).sub(group.position); Q.copy(group.quaternion).invert(); X.applyQuaternion(Q); let out = null;
    for (const h of held) { const dx = X.x - h[0], dy = X.y - h[1], dz = X.z - h[2], r = h[3] + half, l = Math.sqrt(dx * dx + dy * dy + dz * dz); if (l < r) { out ||= [0, 0, 0]; const k = (r - l) / Math.max(l, 0.01); out[0] += dx * k; out[1] += dy * k; out[2] += dz * k; } }
    return out && P.set(...out).applyQuaternion(group.quaternion).toArray();
  }
  return { update, push, hide() { group.visible = false; key = ''; }, read: () => (group.visible ? shown : 0), dispose() { scene.remove(group); for (const o of kinds) o.dispose(); for (const g of gone) g.dispose(); } };
}
