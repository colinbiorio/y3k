// trees.js: THE WOODS OF THE EARTH, wild, as they would stand with nobody felling them. Where a tree stands is asked of the same
// numbers the ground's colour is (lay.mjs forestAt), so it stands on forest floor; which tree it is, of the place's warmth and how
// green it is: spruce in the cold, broad crowns in the mild, palms and tall crowns in the hot, thorn trees where it is dry.
// Near the eye a tree is its trunk, its boughs and sprays of leaves; further off, a few crossed sprays; past that the ground's
// own colour carries the wood.
import * as THREE from 'three';
import { countryAt, forestAt, hash, noise } from './lay.mjs';

export const TREES = { cell: 7, near: 85, far: 620, most: [420, 5200], lite: { near: 45, far: 300, most: [140, 1500] } };
export const KINDS_OF = ['spruce', 'broad', 'palm', 'thorn'];
/** which kind, by the warmth, the green, and the tree's own number */
export const kindAt = (warm, green, n) => (warm < 5 + n * 5 ? 0 : warm > 19 ? (green < 0.5 ? 3 : n < 0.22 ? 2 : 1) : green < 0.36 && warm > 15 ? 3 : 1);
const SEAT = [[0.95, 0], [0.9, 0.1], [0.9, 0.04], [0.88, 0.2]];      // of its height: where its crown would bear a bird, how far from its middle
const TALL = [[13, 22], [10, 19], [9, 15], [5, 8.5]], rnd = (s) => () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0; const t = s ^ (s >>> 13); return (t >>> 0) / 4294967296; };

// ---- the sprays of leaves, painted once: four to a sheet (needles, broad leaves, a palm's frond, small dry leaves)
export function sheet() {
  const S = 256, c = document.createElement('canvas'); c.width = S * 4; c.height = S; const g = c.getContext('2d'), R = rnd(77);
  const leaf = (x, y, a, l, w, col) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.45, -w, l, 0); g.quadraticCurveTo(l * 0.45, w, 0, 0); g.fill(); g.restore(); };
  const tone = (h, s, l) => `hsl(${h + R() * 14 - 7} ${s + R() * 12 - 6}% ${l * (0.6 + 0.75 * R())}%)`;
  // each spray hangs from the middle of its square's foot
  for (let i = 0; i < 26; i++) { const y = S - 6 - i * 9.2, w = (1 - i / 27) * 112 + 8; g.strokeStyle = '#4b3a28'; g.lineWidth = 2; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(S / 2, y); g.lineTo(S / 2 + s * w, y - 14 + w * 0.26); g.stroke(); for (let k = 0; k < w; k += 3.1) for (const u of [-1, 1]) leaf(S / 2 + s * k, y - 14 * k / w + w * 0.26 * k / w, (s > 0 ? 0 : Math.PI) + u * (0.8 + R() * 0.35), 13 + R() * 8, 1.6, tone(112, 24, 23)); } }
  for (let i = 0; i < 270; i++) { const a = R() * 6.2832, r = Math.sqrt(R()) * 104; leaf(S * 1.5 + Math.cos(a) * r, S / 2 + 6 + Math.sin(a) * r, R() * 6.2832, 24 + R() * 17, 8.5, tone(84, 32, 29)); }
  g.strokeStyle = '#8a8a52'; g.lineWidth = 4; g.beginPath(); g.moveTo(S * 2.5, S); g.lineTo(S * 2.5, 8); g.stroke(); for (let y = 10; y < S - 26; y += 3.4) for (const s of [-1, 1]) leaf(S * 2.5, y, s > 0 ? -0.65 : Math.PI + 0.65, (Math.sin((y / S) * 2.9 + 0.25) * 112 + 6), 2.7, tone(84, 32, 30));
  for (let i = 0; i < 480; i++) { const a = R() * 6.2832, r = Math.sqrt(R()) * 108; leaf(S * 3.5 + Math.cos(a) * r, S / 2 + 4 + Math.sin(a) * r * 0.8, R() * 6.2832, 9 + R() * 8, 3.6, tone(80, 32, 33)); }
  // the leaf's colour bled out under its edge, so no pale line shows round it
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data; const back = [[30, 45, 26], [56, 78, 32], [62, 84, 34], [78, 84, 44]]; for (let k = 0; k < d.length; k += 4) if (d[k + 3] < 250) { const b = back[Math.floor((k / 4 % c.width) / S)], a = d[k + 3] / 255; for (let n = 0; n < 3; n++) d[k + n] = d[k + n] * a + b[n] * (1 - a); }
  const t = new THREE.DataTexture(new Uint8Array(d.buffer.slice(0)), c.width, c.height); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// ---- one tree, a metre tall, its foot at nought: [wood geometry, leaf geometry]; `far`: only its sprays, few and large
export function tree(kind, far) {
  const R = rnd(901 + kind * 37), wood = { p: [], n: [], i: [] }, leaf = { p: [], n: [], u: [], i: [] }, V = (x, y, z) => new THREE.Vector3(x, y, z);
  function limb(a, b, r0, r1, seg = 6) { const d = b.clone().sub(a).normalize(), s = Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0), x = s.clone().cross(d).normalize(), z = d.clone().cross(x), at = wood.p.length / 3; for (const [c, r] of [[a, r0], [b, r1]]) for (let k = 0; k < seg; k++) { const t = k / seg * 6.2832, n = x.clone().multiplyScalar(Math.cos(t)).addScaledVector(z, Math.sin(t)); wood.p.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r); wood.n.push(n.x, n.y, n.z); } for (let k = 0; k < seg; k++) { const e = (k + 1) % seg; wood.i.push(at + k, at + seg + k, at + e, at + e, at + seg + k, at + seg + e); } }
  // a spray: from `a`, along `d`, `w` wide and `l` long; lit as part of the crown it hangs in (its normal from the crown's middle)
  function spray(a, d, up, w, l, mid) { const s = d.clone().cross(up).normalize().multiplyScalar(w / 2), e = a.clone().addScaledVector(d, l), at = leaf.p.length / 3, u0 = (kind + 0.004) / 4, u1 = (kind + 0.996) / 4; for (const [q, u, v] of [[a.clone().sub(s), u0, 1], [a.clone().add(s), u1, 1], [e.clone().sub(s), u0, 0.004], [e.clone().add(s), u1, 0.004]]) { leaf.p.push(q.x, q.y, q.z); const n = q.clone().sub(mid).normalize().lerp(V(0, 1, 0), 0.25).normalize(); leaf.n.push(n.x, n.y, n.z); leaf.u.push(u, v); } leaf.i.push(at, at + 2, at + 1, at + 1, at + 2, at + 3); }
  const Y = V(0, 1, 0);
  if (kind === 0) {
    limb(V(0, 0, 0), V(0, 0.95, 0), 0.017, 0.002, far ? 3 : 7);
    if (far) for (let k = 0; k < 3; k++) { const a = k * 1.047, s = V(Math.cos(a), 0, Math.sin(a)); spray(V(0, 0.09, 0), Y, V(-s.z, 0, s.x), 0.34, 0.91, V(0, 0.35, 0)); }
    else for (let t = 0; t < 19; t++) { const y = 0.2 + t * 0.041, r = 0.215 * (1 - y) + 0.018, n = t > 15 ? 4 : 7; for (let k = 0; k < n; k++) { const a = (k + (t % 2) * 0.5 + R() * 0.3) / n * 6.2832, d = V(Math.cos(a), -0.34 + y * 0.45, Math.sin(a)).normalize(); spray(V(0, y + 0.05 * (1 - y), 0), d, Y, r * 0.95, r * 1.2, V(0, y - 0.12, 0)); } } if (!far) for (let k = 0; k < 2; k++) spray(V(0, 0.9, 0), Y, k ? V(1, 0, 0) : V(0, 0, 1), 0.05, 0.1, V(0, 0.7, 0));
  } else if (kind === 2) {
    let a = V(0, 0, 0); for (let k = 1; k <= 5; k++) { const b = V(0.05 * (k / 5) ** 2, 0.86 * k / 5, 0.02 * k / 5); limb(a, b, 0.017 - 0.0015 * k, 0.0155 - 0.0015 * k, far ? 3 : 6); a = b; }
    const n = far ? 9 : 19; for (let k = 0; k < n; k++) { const t = k * 2.39996, e = 0.95 - 1.45 * (k / n), d = V(Math.cos(t) * Math.cos(e), Math.sin(e), Math.sin(t) * Math.cos(e)), b = a.clone().addScaledVector(d, 0.17), d2 = d.clone().addScaledVector(Y, -0.75).normalize(); limb(a, b, 0.0035, 0.0025, 3); spray(a.clone().addScaledVector(d, 0.03), d.clone().lerp(d2, 0.45).normalize(), Y, 0.17, 0.33, V(a.x, a.y - 0.12, a.z)); }
  } else {
    const flat = kind === 3, fork = flat ? 0.38 : 0.34, top = V(flat ? 0.03 : 0.015, fork, 0), mid = V(0, flat ? 0.62 : 0.6, 0); limb(V(0, 0, 0), top, flat ? 0.024 : 0.026, flat ? 0.017 : 0.018, far ? 3 : 8);
    const n = far ? 5 : flat ? 9 : 11; for (let k = 0; k < n; k++) {
      const t = k * 2.39996 + 0.4, o = Math.sqrt((k + 0.5) / n), out = flat ? 0.40 * o : 0.27 * Math.sin(Math.acos(1 - 1.55 * (k + 0.5) / n)), y = flat ? 0.83 + 0.06 * (1 - o) : 0.55 + 0.30 * (1 - 1.55 * (k + 0.5) / n) + 0.06, b = V(Math.cos(t) * out, y, Math.sin(t) * out); if (!far || k < 3) limb(top.clone().multiplyScalar(0.8 + 0.2 * R()), b, 0.0095, 0.003, far ? 3 : 5);
      const q = far ? 3 : flat ? 7 : 11, size = (flat ? 0.27 : 0.25) * (far ? 1.75 : 1); for (let j = 0; j < q; j++) { const d = V(R() - 0.5, flat ? (R() - 0.5) * 0.35 : R() - 0.5, R() - 0.5).normalize(), up = V(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), c = b.clone().add(V(R() - 0.5, (R() - 0.5) * (flat ? 0.25 : 0.9), R() - 0.5).multiplyScalar(far ? 0.08 : 0.2)); spray(c.clone().addScaledVector(d, -size / 2), d, up, size, size, mid); }
    }
  }
  const make = (o) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); if (o.u) g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); g.setIndex(o.i); return g; };
  return [make(wood), make(leaf)];
}

// ---- WHAT GROWS LOW: tufts of grass, ferns in the woods, dry clumps on bare ground, near the feet only; each on its own spot
const LOW = { cell: 0.62, reach: 34, most: 9000, lite: { cell: 0.95, reach: 22, most: 2000 } };
function tuft(kind) {
  const R = rnd(501 + kind), p = [], n = [], c = [], ix = [], blade = (x, z, a, h, w, lean, rib) => { const at = p.length / 3, dx = Math.cos(a), dz = Math.sin(a), sx = -dz * w, sz = dx * w; for (let k = 0; k <= 3; k++) { const f = k / 3, o = lean * f * f, y = h * (f - 0.18 * f * f * (lean / h)), wide = rib ? Math.sin(0.35 + f * 2.7) : 1 - f * 0.92; for (const s of [-1, 1]) { p.push(x + dx * o + sx * s * wide, y, z + dz * o + sz * s * wide); n.push(dx * -0.25, 1, dz * -0.25); const q = 0.42 + 0.75 * f; c.push(q, q, q * 0.9); } if (k < 3) ix.push(at + 2 * k, at + 2 * k + 2, at + 2 * k + 1, at + 2 * k + 1, at + 2 * k + 2, at + 2 * k + 3); } };
  if (kind === 1) for (let i = 0; i < 8; i++) { const a = i * 0.785 + R() * 0.4, L = 0.42 + R() * 0.25; for (let k = 1; k < 9; k++) { const f = k / 9, o = L * f, y = 0.42 * Math.sin(f * 2.3) + 0.03, x = Math.cos(a) * o, z = Math.sin(a) * o, l = 0.15 * Math.sin(0.5 + f * 2.5); for (const s of [-1, 1]) { const b = a + s * 1.25, at = p.length / 3; p.push(x, y, z, x + Math.cos(b) * l * 0.5 + Math.cos(a) * 0.028, y + 0.012, z + Math.sin(b) * l * 0.5 + Math.sin(a) * 0.028, x + Math.cos(b) * l, y - 0.05, z + Math.sin(b) * l, x + Math.cos(b) * l * 0.5 - Math.cos(a) * 0.022, y - 0.01, z + Math.sin(b) * l * 0.5 - Math.sin(a) * 0.022); for (let q = 0; q < 4; q++) { n.push(0, 1, 0); const v = 0.6 + 0.35 * f; c.push(v, v, v * 0.85); } ix.push(at, at + 1, at + 2, at, at + 2, at + 3); } } }
  else for (let i = 0; i < (kind ? 13 : 16); i++) { const a = R() * 6.2832, o = R() * 0.2; blade(Math.cos(a) * o, Math.sin(a) * o, a + R() - 0.5, (kind ? 0.2 : 0.24) + R() * 0.24, kind ? 0.005 : 0.0085, 0.07 + R() * 0.17, false); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g;
}
function createLow(scene, { ground, tint, lite, time }) {
  const P = lite ? { ...LOW, ...LOW.lite } : LOW, mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85, envMapIntensity: 0.3 }), eye = { value: new THREE.Vector3() };
  mat.onBeforeCompile = (s) => { s.uniforms.uTime = time; s.uniforms.uAt = eye; s.vertexShader = 'uniform float uTime; uniform vec3 uAt;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    { vec3 o = instanceMatrix[3].xyz; float d = distance(o.xz, uAt.xz), keep = 1.0 - smoothstep(${(P.reach * 0.55).toFixed(1)}, ${P.reach.toFixed(1)}, d); transformed *= keep; transformed.xz += vec2(0.8, 0.6) * position.y * position.y * 0.5 * (0.35 + sin(uTime * 1.7 + o.x * 0.4 + o.z * 0.3) * 0.3 + sin(uTime * 4.1 + o.x * 2.0) * 0.1); vec2 q = o.xz - uAt.xz; float near = 1.0 - smoothstep(0.25, 0.8, length(q)); transformed.y *= 1.0 - 0.7 * near; }`); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);'); };
  const sets = [0, 1, 2].map((k) => { const m = new THREE.InstancedMesh(tuft(k), mat, k === 1 ? Math.ceil(P.most / 4) : P.most); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count * 3), 3); m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.userData.earth = true; scene.add(m); return m; });
  const B = 10, size = B * P.cell, blocks = new Map(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), E = new THREE.Euler(), ll = [0, 0], col = [0, 0, 0]; let at = [NaN, NaN], ver = -1, queue = [];
  function block(i, j) {
    const out = [[], [], []], cx = (i + 0.5) * size, cz = (j + 0.5) * size, h0 = ground.height(cx, cz), sea = h0 - ground.lift, G = ground.dry ? Math.max(9, sea) : sea; if (G < 1.4) return out; const s = ground.slope(cx, cz, 2), steep = Math.hypot(...s); if (steep > 0.85) return out;
    ground.frame.from(cx, cz, ll); const c = countryAt(tint, ll[0], ll[1], sea, col), warm = ground.warm(cx, cz); if (warm < -4) return out; const f = forestAt(cx, cz, c.wood, warm, G, steep), dry = c.bare > 0.45 || c.green < 0.3, thick = f > 0.45 ? 0.3 : 0.04 + 0.86 * Math.min(1, c.green * (1 - 0.5 * f)) ** 1.6 + (dry && Math.abs(ll[0]) < 15 && col[0] < 0.24 ? 0.5 : 0), l = Math.max(0.03, col[0] * 0.3 + col[1] * 0.6 + col[2] * 0.1);
    for (let b = 0; b < B; b++) for (let a = 0; a < B; a++) { const ci = i * B + a, cj = j * B + b, n1 = hash(ci + 7001, cj * 3 + 5), n2 = hash(ci * 3 + 1, cj + 8009), n3 = hash(ci * 5 + 77, cj * 7 + 3); const x = (ci + n1) * P.cell, z = (cj + n2) * P.cell; if (n3 > thick * (0.35 + 1.3 * noise(x / 3.7 + 9.1, z / 3.7)) || ground.town?.kept(x, z) || ground.lakeAt(x, z)) continue;          // TYRE
      const k = f > 0.45 ? (n1 * 7 % 1 < 0.62 ? 1 : 0) : dry ? 2 : 0, y = ground.height(x, z), big = (k === 1 ? 0.75 : 0.7) + 0.75 * n2, v = 0.75 + 0.5 * n1; const e = k === 2 ? [0.40, 0.33, 0.17] : k === 1 ? [0.10, 0.17, 0.045] : [0.17, 0.21, 0.07], t = 0.35; out[k].push(x, y - 0.02, z, n3 * 99, big, ...e.map((w, q) => (w * (1 - t) + col[q] / l * (w > 0.3 ? 0.3 : 0.14) * t) * v)); }
    return out;
  }
  let dirty = false;
  return {
    live(p, high) {
      const show = high < 160; for (const m of sets) m.visible = show && m.count > 0; if (!show) return; eye.value.set(p[0], p[1], p[2]);
      const bi = Math.floor(p[0] / size), bj = Math.floor(p[2] / size), R = Math.ceil(P.reach / size); if (ver !== ground.version && !ground.waiting()) { ver = ground.version; blocks.clear(); at = [NaN, NaN]; }
      if (bi !== at[0] || bj !== at[1]) { at = [bi, bj]; queue = []; for (const k of blocks.keys()) { const [i, j] = k.split(',').map(Number); if (Math.hypot(i - bi, j - bj) > R + 1) blocks.delete(k); } for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const d = Math.hypot(i, j); if (d <= R + 0.3 && !blocks.has((bi + i) + ',' + (bj + j))) queue.push([bi + i, bj + j, d]); } queue.sort((a, b) => b[2] - a[2]); dirty = true; }
      const t = performance.now(); while (queue.length && performance.now() - t < 2) { const [i, j] = queue.pop(); blocks.set(i + ',' + j, block(i, j)); dirty = true; }
      if (!dirty || (queue.length && queue.length % 12)) return; dirty = false; const n = [0, 0, 0];
      for (const b of blocks.values()) b.forEach((l, k) => { const m = sets[k], C = m.instanceColor.array, most = m.instanceMatrix.count; for (let i = 0; i < l.length && n[k] < most; i += 8) { const q = n[k]++; M.compose(V.set(l[i], l[i + 1], l[i + 2]), Q.setFromEuler(E.set(0, l[i + 3], 0)), S.setScalar(l[i + 4])); m.setMatrixAt(q, M); C[3 * q] = l[i + 5]; C[3 * q + 1] = l[i + 6]; C[3 * q + 2] = l[i + 7]; } });
      sets.forEach((m, k) => { m.count = n[k]; m.visible = n[k] > 0; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; });
    },
    read: () => sets.map((m) => m.count), waiting: () => queue.length,
    dispose() { for (const m of sets) { scene.remove(m); m.geometry.dispose(); m.dispose(); } mat.dispose(); },
  };
}

export function createTrees(scene, { ground, tint, lite = false, sun, time }) {
  const P = lite ? { ...TREES, ...TREES.lite } : TREES, tex = sheet(), ll = [0, 0], col = [0, 0, 0], wind = `float ph = instanceMatrix[3].x * 0.13 + instanceMatrix[3].z * 0.17, gust = 0.6 + 0.4 * sin(uTime * 0.37 + ph * 0.21); transformed.xz += vec2(0.8, 0.6) * position.y * position.y * 0.012 * gust * (0.7 + sin(uTime * 1.3 + ph));`;
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6d5a48, roughness: 0.95, envMapIntensity: 0.3 }), leafMat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.75, envMapIntensity: 0.3 });
  // a trunk's bark: furrows along it, broken, and moss on one side
  const bark = `{ float a = atan(vB.x, vB.z), f = sin(a * 19.0 + sin(vB.y * 90.0) * 0.9) * 0.5 + 0.5, g = sin(a * 7.0 + vB.y * 160.0 + sin(a * 23.0)) * 0.5 + 0.5; diffuseColor.rgb *= (0.55 + 0.6 * f) * (0.75 + 0.4 * g); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.07, 0.09, 0.03), 0.45 * smoothstep(0.2, 1.0, sin(a + 0.7)) * smoothstep(0.35, 0.0, vB.y)); }`;
  const sway = (m, leafy) => { m.onBeforeCompile = (s) => { s.uniforms.uTime = time; s.uniforms.uSunW = sun.isVector3 ? { value: sun } : sun; s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${wind}${leafy ? ' transformed += normal * 0.0025 * sin(uTime * 5.0 + ph * 7.0 + position.x * 60.0 + position.y * 40.0);' : ''}`);
    if (!leafy) { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vB = position; transformed.xz *= 1.0 + 0.9 * exp(-position.y * 55.0);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <color_fragment>', '#include <color_fragment>\n' + bark); }
    if (leafy) s.fragmentShader = 'uniform vec3 uSunW;\n' + s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);').replace('#include <opaque_fragment>', `{ float through = pow(max(dot(-normalize(vViewPosition), normalize((viewMatrix * vec4(uSunW, 0.0)).xyz)), 0.0), 3.0); { float d = length(vViewPosition); if (d < 3.2 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > (d - 1.0) / 2.2) discard; } outgoingLight += diffuseColor.rgb * vec3(1.1, 1.25, 0.5) * through * reflectedLight.directDiffuse * 1.2; }\n#include <opaque_fragment>`); }; };
  sway(woodMat, false); sway(leafMat, true);
  const shadeMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.42, side: THREE.DoubleSide }); shadeMat.onBeforeCompile = (s) => { s.uniforms.uTime = time; s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${wind}`); };
  const sets = KINDS_OF.map((_, k) => [false, true].map((far) => { const [w, l] = tree(k, far), n = P.most[far ? 1 : 0], W = new THREE.InstancedMesh(w, woodMat, n), F = new THREE.InstancedMesh(l, leafMat, n); for (const m of [W, F]) { m.count = 0; m.frustumCulled = false; m.userData.earth = true; m.castShadow = !far; m.receiveShadow = true; scene.add(m); } F.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); F.customDepthMaterial = shadeMat; return { W, F, far }; }));
  // ---- where they stand: the country in blocks of cells, each worked out once and kept while the body is near it
  const B = 8, blocks = new Map(), size = B * P.cell; let queue = [], at = [NaN, NaN], count = 0, dirty = true, placedAt = [NaN, NaN], ver = -1, high = 0;
  function block(i, j) {
    const list = []; const x0 = i * size, z0 = j * size, h0 = ground.height(x0 + size / 2, z0 + size / 2); if (h0 < -20 + ground.lift * 0) return list;
    for (let b = 0; b < B; b++) for (let a = 0; a < B; a++) {
      const ci = i * B + a, cj = j * B + b, n1 = hash(ci * 3 + 11, cj * 5 + 7), n2 = hash(ci * 7 + 3, cj * 3 + 19), x = x0 + (a + 0.12 + 0.76 * n1) * P.cell, z = z0 + (b + 0.12 + 0.76 * n2) * P.cell; if (ground.town?.kept(x, z)) continue; ground.frame.from(x, z, ll);          // TYRE
      const h = ground.height(x, z), sea = h - ground.lift; if (sea < 1.6 && !ground.dry) continue; const c = countryAt(tint, ll[0], ll[1], sea, col); const s = ground.slope(x, z, 2), warm = ground.warm(x, z), f = forestAt(x, z, c.wood, warm, ground.dry ? Math.max(9, sea) : sea, Math.hypot(...s)), n3 = hash(ci + 977, cj + 313);
      // a close wood where the ground says wood; here and there one by itself on green land
      if (n3 > f * 0.92 + (c.green > 0.3 && warm > -3 ? 0.012 : Math.abs(ll[0]) < 15 && col[0] < 0.24 ? 0.02 : 0) * (Math.hypot(...s) < 0.7 ? 1 : 0) || ground.lakeAt(x, z)) continue;
      const n4 = hash(ci + 41, cj + 5077), k = kindAt(warm, c.green, hash(ci + 5, cj + 9001)), [t0, t1] = TALL[k], tall = (t0 + (t1 - t0) * n4) * (0.62 + 0.38 * Math.min(1, f * 1.6 + 0.2)) * (warm < 0 ? Math.max(0.35, 1 + warm * 0.16) : 1);
      list.push({ x, y: h - 0.1 - Math.min(0.9, Math.hypot(...s) * 0.75), z, k, tall, turn: n1 * 6.2832, own: n2 });
    }
    return list;
  }
  const low = createLow(scene, { ground, tint, lite, time });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), PV = new THREE.Vector3(), SV = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
  // a ship that comes down among them stands in a clearing for as long as it is there
  let ships = [], stood = '';
  const under = (t) => ships.some((s) => Math.hypot(t.x - s[0], t.z - s[2]) < 9 + t.tall * 0.2 && s[1] < t.y + t.tall * 1.15 && s[1] > t.y - 5);
  function place(x, z) {
    const n = sets.map(() => [0, 0]); count = 0; placedAt = [x, z]; dirty = false;
    for (const l of blocks.values()) for (const t of l) { const d = Math.hypot(t.x - x, t.z - z), f = d > P.near ? 1 : 0; if (d > P.far || n[t.k][f] >= P.most[f] || (ships.length && d < 200 && under(t))) continue; const i = n[t.k][f]++, s = sets[t.k][f], edge = d > P.far * 0.82 ? 1 - (d - P.far * 0.82) / (P.far * 0.18) : 1; Q.setFromAxisAngle(UP, t.turn); const w = t.tall * (0.85 + 0.3 * t.own); M.compose(PV.set(t.x, t.y, t.z), Q, SV.set(w, t.tall * Math.max(0.05, edge), w)); s.W.setMatrixAt(i, M); s.F.setMatrixAt(i, M); C.setRGB(0.8 + 0.35 * t.own, 0.82 + 0.3 * t.own, 0.78 + 0.2 * (1 - t.own)); s.F.setColorAt(i, C); count++; }
    sets.forEach((p, k) => p.forEach((s, f) => { for (const m of [s.W, s.F]) { m.count = n[k][f]; m.visible = n[k][f] > 0; m.instanceMatrix.needsUpdate = true; } s.F.instanceColor.needsUpdate = true; }));
  }
  return {
    /** the trunks near a point (world.js: a body goes round them) */
    near(x, z) { const o = [], bi = Math.floor(x / size), bj = Math.floor(z / size); for (let j = bj - (z - bj * size < 3 ? 1 : 0); j <= bj + (z - bj * size > size - 3 ? 1 : 0); j++) for (let i = bi - (x - bi * size < 3 ? 1 : 0); i <= bi + (x - bi * size > size - 3 ? 1 : 0); i++) for (const t of blocks.get(i + ',' + j) || []) if (Math.hypot(t.x - x, t.z - z) < 2.5 && !under(t)) o.push({ x: t.x, z: t.z, y: t.y, h: t.tall * 0.4 }); return o; },
    /** where a bird could sit in the trees round a point: near the top of each crown, and how far out */
    seats(x, z, r) { const o = []; for (const l of blocks.values()) for (const t of l) if (Math.hypot(t.x - x, t.z - z) < r && !under(t)) o.push({ x: t.x, y: t.y + t.tall * SEAT[t.k][0], z: t.z, r: t.tall * SEAT[t.k][1], id: t.x * 31 + t.z }); return o; },
    live(p, up, list = []) {
      const now = list.map((s) => s.p.map((v) => Math.round(v / 3)).join()).join(' '); if (now !== stood) { stood = now; ships = list.map((s) => [...s.p]); if (up < 80) dirty = true; }
      high = up; low.live(p, up); const x = p[0], z = p[2], show = up < 1400; for (const s of sets.flat()) for (const m of [s.W, s.F]) m.visible = show && m.count > 0; if (!show) return;
      const bi = Math.floor(x / size), bj = Math.floor(z / size), R = Math.ceil(P.far / size);
      // the ground sharpened under them: they are set on it again
      if (ground.version !== ver && !ground.waiting()) { ver = ground.version; blocks.clear(); at = [NaN, NaN]; }
      if (bi !== at[0] || bj !== at[1]) { at = [bi, bj]; queue = []; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const d = Math.hypot(i, j); if (d <= R + 0.5 && !blocks.has((bi + i) + ',' + (bj + j))) queue.push([bi + i, bj + j, d]); } queue.sort((a, b) => b[2] - a[2]); for (const k of blocks.keys()) { const [i, j] = k.split(',').map(Number); if (Math.hypot(i - bi, j - bj) > R + 3) blocks.delete(k); } }
      const t = performance.now(); while (queue.length && performance.now() - t < 3) { const [i, j] = queue.pop(); blocks.set(i + ',' + j, block(i, j)); dirty = true; }
      if (Math.hypot(x - placedAt[0], z - placedAt[1]) > 9 || (dirty && (!queue.length || queue.length % 24 === 0)) || !(placedAt[0] === placedAt[0])) place(x, z);
    },
    frame() {}, read: () => ({ trees: count, blocks: blocks.size, waiting: queue.length + low.waiting(), low: low.read() }),
    dispose() { low.dispose(); for (const s of sets.flat()) for (const m of [s.W, s.F]) { scene.remove(m); m.geometry.dispose(); m.dispose(); } woodMat.dispose(); leafMat.dispose(); shadeMat.dispose(); tex.dispose(); },
  };
}
