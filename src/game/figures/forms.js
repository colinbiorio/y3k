// forms.js — SHAPES FOR THOSE WHO ARE NOT SHAPED LIKE US (the mantis, the octopus): a skin over any surface that can be
// written down, a sheet of cloth cut from one, and a limb whose surface knows how far along itself it is.
import * as THREE from 'three';

// what a geometry's seam (its first and last columns are one place) looks like when it is lit as one
function seamless(g, w, h) { const n = g.attributes.normal, v = new THREE.Vector3(); for (let j = 0; j < h; j++) { const a = j * w, b = a + w - 1; v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } return g; }
/** A skin: f(u, v) → [x, y, z], u and v 0..1; `round` when u comes back to where it began. Its uv is (u, v). */
export function skin(nu, nv, f, { round = true } = {}) {
  const pos = [], uv = [], idx = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...f(i / nu, j / nv)); uv.push(i / nu, j / nv); if (i && j) { const d = j * (nu + 1) + i, c = d - 1, b = d - nu - 1, a = b - 1; idx.push(a, b, c, b, d, c); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return round ? seamless(g, nu + 1, nv + 1) : g;
}
/** A piece of cloth (./stuffs.js clothStuff) laid on f(u, v): it knows its own metres, its edges and its pleats (`pleat` across it). */
export function sheet(nu, nv, f, { round = false, pleat = 0, shut = 0.95 } = {}) {
  const g = skin(nu, nv, f, { round }), P = g.attributes.position, w = nu + 1, n = P.count, C = new Float32Array(4 * n), E = new Float32Array(n), D = (a, b) => Math.hypot(P.getX(a) - P.getX(b), P.getY(a) - P.getY(b), P.getZ(a) - P.getZ(b)), X = new Float32Array(n), Y = new Float32Array(n);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const o = j * w + i; if (i) X[o] = X[o - 1] + D(o, o - 1); if (j) Y[o] = Y[o - w] + D(o, o - w); }
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const o = j * w + i, wide = X[j * w + nu], tall = Y[nv * w + i]; C.set([X[o], Y[o], shut, (j / nv) * pleat], 4 * o); E[o] = Math.min(round ? 9 : Math.min(X[o], wide - X[o]), Y[o], tall - Y[o]); }
  g.setAttribute('aCloth', new THREE.BufferAttribute(C, 4)); g.setAttribute('aEdge', new THREE.BufferAttribute(E, 1)); return g;
}
/** Any shape, told how far it is up itself (uv.y, 0 at `from` and 1 at `to`; its own lowest and highest when nothing is said) and round itself (uv.x). */
export function told(g, from = null, to = null) {
  const P = g.attributes.position, U = g.attributes.uv; g.computeBoundingBox(); const a = from ?? g.boundingBox.min.y, b = to ?? g.boundingBox.max.y; let m = 0; for (let i = 0; i < U.count; i++) m = Math.max(m, U.getX(i)); for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) / (m || 1), (P.getY(i) - a) / (b - a || 1)); return g;
}
/** A thorn from `at`, along `d`, `l` long and `r` thick at its root, bent a little toward `bend`. */
export function thorn(at, d, l, r, bend = [0, 0, 0], seg = 6) {
  const L = Math.hypot(...d) || 1, D = d.map((c) => c / L), s = Math.abs(D[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], X = [D[1] * s[2] - D[2] * s[1], D[2] * s[0] - D[0] * s[2], D[0] * s[1] - D[1] * s[0]], xl = Math.hypot(...X), A = X.map((c) => c / xl), B = [D[1] * A[2] - D[2] * A[1], D[2] * A[0] - D[0] * A[2], D[0] * A[1] - D[1] * A[0]];
  return skin(seg, 5, (u, v) => { const t = u * 2 * Math.PI, k = r * (1 - v) ** 0.8 * (v === 1 ? 0.02 : 1), c = Math.cos(t) * k, e = Math.sin(t) * k; return [0, 1, 2].map((i) => at[i] + D[i] * l * v + bend[i] * v * v * l + A[i] * c + B[i] * e); });
}
