// gather.js: A SYSTEM GATHERING, seen from the ship on its way there: the disc of making.mjs, ring by ring, run again from the same
// number at the pace of the painting. Every grain goes round with the body that has taken it. It is a sign laid on the sky ahead,
// drawn far larger than it would be seen; what it shows forming is what will be there.
import * as THREE from 'three';
import { disc, step, STEPS, SNOW } from './making.mjs';

const GRAINS = 1500, MOST = 60;
export function createGather(layer, { seed, way, lite = false }) {
  const D = disc(seed), N = lite ? 700 : GRAINS, n = N + MOST, first = D.list.map((b) => b.a), IN = Math.log(first[0]), LONG = Math.log(first[first.length - 1]) - IN;
  const p = new Float32Array(3 * n), m = new Float32Array(n).fill(40), c = new Float32Array(3 * n), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aMag', new THREE.BufferAttribute(m, 1)); g.setAttribute('aCol', new THREE.BufferAttribute(c, 3));
  const mat = layer.mat(layer.vert, layer.frag, { ...layer.eyeU, uGain: { value: 3 } }), mesh = layer.put(mat, 5, g, THREE.Points);
  // each grain: how far out (log), its angle, a little out of the plane; a body keeps its angle as long as it lasts
  const r = new Float32Array(N), a = new Float32Array(N), z = new Float32Array(N), k = new Float32Array(N); for (let i = 0; i < N; i++) { r[i] = IN + LONG * Math.random(); a[i] = Math.random() * 6.2832; z[i] = (Math.random() + Math.random() - 1) * 0.035; k[i] = Math.random(); }
  const angle = new Map(), place = (x) => Math.pow((Math.log(x) - IN) / LONG * 0.94 + 0.06, 1.15);
  const w = new THREE.Vector3(...way).normalize(), n0 = new THREE.Vector3(0.25, 0.62, 0.15).addScaledVector(w, -0.75).normalize(), U = new THREE.Vector3().crossVectors(n0, w).normalize(), V = new THREE.Vector3().crossVectors(n0, U).normalize(), q = new THREE.Vector3();
  const put = (i, rad, ang, up, size) => { const x = rad * Math.cos(ang) * size, y = rad * Math.sin(ang) * size; q.copy(w).addScaledVector(U, x).addScaledVector(V, y).addScaledVector(n0, up * rad * size).normalize(); p[3 * i] = q.x; p[3 * i + 1] = q.y; p[3 * i + 2] = q.z; };
  let shown = 0;
  /** made: 0..1; on: 0..1 how much of it is seen */
  function frame(dt, made, on) {
    const till = Math.min(STEPS, Math.floor(made * STEPS)); for (let i = 0; i < 12 && D.t < till; i++) step(D); shown += (on - shown) * (1 - Math.exp(-2 * dt)); mesh.visible = shown > 0.01; if (!mesh.visible) return;
    const L = [...D.list].sort((x, y) => x.a - y.a), size = 0.16 + 0.3 * made, dim = -2.5 * Math.log10(Math.max(0.01, shown)); for (const b of L) { if (!angle.has(b)) angle.set(b, Math.random() * 6.2832); angle.set(b, angle.get(b) + dt * 0.55 * Math.max(0.3, b.a) ** -0.9 ); }
    let j = 0; const order = Array.from(r.keys());
    for (const i of order) {
      const at = Math.exp(r[i]); j = near(L, at); const b = L[j], big = Math.min(1, b.n / 26), hold = big * (1 - Math.exp(-dt * (0.25 + 0.9 * made))); r[i] += (Math.log(b.a) - r[i]) * hold;
      let turn = 0.55 * Math.max(0.3, Math.exp(r[i])) ** -0.9 * dt; const far = Math.atan2(Math.sin(angle.get(b) - a[i]), Math.cos(angle.get(b) - a[i])); turn += far * hold * 0.7; a[i] += turn; const got = big * Math.exp(-far * far * 60);
      put(i, place(Math.min(first[first.length - 1], Math.max(first[0], Math.exp(r[i])))), a[i], z[i] * (1 - 0.8 * big), size); const cold = Math.exp(r[i]) > SNOW; m[i] = 4.7 + 1.5 * k[i] + 5 * got * made + dim; c[3 * i] = cold ? 0.3 : 1; c[3 * i + 1] = cold ? 0.62 : 0.42; c[3 * i + 2] = cold ? 1 : 0.1;
    }
    const top = [...L].sort((x, y) => y.m - x.m).slice(0, MOST); for (let i = 0; i < MOST; i++) { const b = top[i]; if (!b || b.m < 0.02) { m[N + i] = 40; continue; } put(N + i, place(Math.min(first[first.length - 1], Math.max(first[0], b.a))), angle.get(b), 0, size); m[N + i] = 3.6 - 1.05 * Math.log10(1 + 30 * b.m) + dim; const s = b.g > 0.3 * b.m ? [1, 0.78, 0.5] : b.w > 0.1 ? [0.55, 0.82, 1] : [1, 0.6, 0.3]; c.set(s, 3 * (N + i)); }
    for (const x of ['position', 'aMag', 'aCol']) g.attributes[x].needsUpdate = true;
  }
  const near = (L, x) => { let lo = 0, hi = L.length - 1; while (hi - lo > 1) { const q_ = (lo + hi) >> 1; if (L[q_].a < x) lo = q_; else hi = q_; } return Math.abs(Math.log(L[lo].a / x)) < Math.abs(Math.log(L[hi].a / x)) ? lo : hi; };
  return { frame, dispose() { layer.off(mesh); g.dispose(); mat.dispose(); layer.gone.splice(layer.gone.indexOf(mat), 1); }, get shown() { return shown; } };
}
