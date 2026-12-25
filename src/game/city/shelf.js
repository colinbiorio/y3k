// shelf.js — WHERE LETTERS LIE ONCE THEY HAVE BEEN BROUGHT: a low bench of the city's own stuff, and on it every letter somebody has
// handed to a god there (post.mjs), as the thing it was written on. It is not there before the first. For their eyes only, as the letters are.
import * as THREE from 'three';
import { LETTERS } from '../../word-between.mjs';

const BENCH = { karnak: [0.60, 0.49, 0.33], tyre: [0.55, 0.51, 0.43], babylon: [0.43, 0.33, 0.21], zhou: [0.50, 0.40, 0.25] }, MANY = 10;
// one body of several: each piece a geometry, where it lies, its colour
function join(list) {
  const P = [], N = [], C = []; for (const [g0, m, tint] of list) { const g = g0.index ? g0.toNonIndexed() : g0; g.applyMatrix4(m); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) C.push(...tint); g.dispose(); if (g !== g0) g0.dispose(); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return o;
}
const M = (x, y, z, turn = 0, tip = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, turn, tip, 'YXZ')), new THREE.Vector3(1, 1, 1)), dim = (c, k) => c.map((v) => v * k);
/** a flat thing with soft edges: `w` by `d`, `h` thick */
function pillow(w, h, d, hard = 4) { const g = new THREE.SphereGeometry(1, 18, 10), p = g.attributes.position, sq = (v, n) => Math.sign(v) * Math.abs(v) ** (1 / n); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z) || 1e-6, m = Math.max(Math.abs(x), Math.abs(z)) / r || 1, k = (1 / m) ** (1 - 1 / hard); p.setXYZ(i, x * k * w / 2, sq(y, 2.2) * h / 2, z * k * d / 2); } g.computeVertexNormals(); return g; }
function thing(from, x, y, z, turn) {
  const L = LETTERS[from], t = L.tint, put = (gx, gy, gz, tip = 0) => new THREE.Matrix4().multiplyMatrices(M(x, y, z, turn), M(gx, gy, gz, 0, tip));
  if (L.kind === 'roll') return [[new THREE.CylinderGeometry(0.036, 0.036, 0.30, 14, 1), put(0, 0.036, 0, Math.PI / 2), t], [new THREE.CylinderGeometry(0.026, 0.026, 0.304, 12), put(0, 0.036, 0, Math.PI / 2), dim(t, 0.55)], [new THREE.CylinderGeometry(0.0385, 0.0385, 0.012, 14, 1), put(0, 0.036, 0, Math.PI / 2), dim(t, 0.4)], [pillow(0.034, 0.016, 0.03), put(0, 0.076, 0), [0.16, 0.08, 0.04]]];
  if (L.kind === 'packet') return [[pillow(0.24, 0.07, 0.17), put(0, 0.035, 0), t], [new THREE.BoxGeometry(0.245, 0.004, 0.007), put(0, 0.071, 0), [0.62, 0.52, 0.32]], [new THREE.BoxGeometry(0.007, 0.004, 0.172), put(0.01, 0.071, 0), [0.62, 0.52, 0.32]], [pillow(0.03, 0.02, 0.03), put(0.01, 0.075, 0), [0.62, 0.52, 0.32]]];
  const out = [[pillow(0.17, 0.05, 0.22), put(0, 0.025, 0), t]];
  if (from === 'umamu') for (const [a, b, r] of [[0, 0.03, 0.05], [-0.045, -0.025, 0.02], [-0.016, -0.045, 0.02], [0.016, -0.045, 0.02], [0.045, -0.025, 0.02]]) out.push([new THREE.CylinderGeometry(r / 1.2, r / 1.2, 0.003, 10), put(a, 0.0495, b), dim(t, 0.45)]);
  else for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) if ((i * 7 + j * 5 + from.length) % 6) out.push([new THREE.BoxGeometry(0.014 + ((i + j) % 3) * 0.004, 0.003, 0.007), put(-0.05 + j * 0.025, 0.0495, -0.07 + i * 0.027), dim(t, 0.4)]);
  return out;
}

/** `at`: [x, y, z, yaw] in the frame of `root`; `material`: what the city's other things are made of; `post`: the letters (post.mjs) */
export function createShelf({ root, at, home, post, material = null, again = () => {} }) {
  const mat = material || new THREE.MeshLambertMaterial({ vertexColors: true }); const plain = material ? new THREE.MeshLambertMaterial({ vertexColors: true }) : mat; let mesh = null, had = '', t = 0;          // (what is small is plain: a city's own stuff has a grain as large as a letter)
  const clear = () => { if (!mesh) return; root.remove(mesh); mesh.traverse((o) => o.geometry?.dispose()); mesh = null; };
  function build() {
    const l = post.left(home).slice(-MANY), key = l.map((x) => `${x.from}>${x.to}${x.at}`).join(); if (key === had) return; had = key; clear(); if (!l.length) return;
    const b = BENCH[home], h = 0.5, list = [[new THREE.BoxGeometry(2.3, 0.1, 0.72), M(0, h - 0.05, 0), b], [new THREE.BoxGeometry(0.34, h + 0.2, 0.56), M(-0.8, h / 2 - 0.2, 0), dim(b, 0.88)], [new THREE.BoxGeometry(0.34, h + 0.2, 0.56), M(0.8, h / 2 - 0.2, 0), dim(b, 0.88)], [new THREE.BoxGeometry(2.06, 0.012, 0.6), M(0, h + 0.006, 0, 0.012), [0.50, 0.40, 0.23]]];
    const lie = []; l.forEach((x, i) => lie.push(...thing(x.from, -0.84 + (i % 5) * 0.42, h + 0.012, i < 5 ? 0.13 : -0.16, ((i * 2.399) % 0.7) - 0.35)));
    mesh = new THREE.Mesh(join(list), mat); const small = new THREE.Mesh(join(lie), plain); small.castShadow = true; mesh.add(small);          // (too small for the shadows' grain: they throw one and take none)
    mesh.position.set(at[0], at[1], at[2]); mesh.rotation.y = at[3] || 0; mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'letters'; root.add(mesh); again();
  }
  build();
  return { step(dt) { if ((t += dt) > 0.5) { t = 0; build(); } }, get mesh() { return mesh; }, at, dispose() { clear(); plain.dispose(); } };
}
