// trees.js: THE WOODS OF THE EARTH, wild, as they would stand with nobody felling them. Where a tree stands is asked of the same
// numbers the ground's colour is (lay.mjs forestAt), so it stands on forest floor; which tree it is, of the place's warmth and how
// green it is: spruce in the cold, broad crowns in the mild, palms and tall crowns in the hot, thorn trees where it is dry.
// Near the eye a tree is its trunk, its boughs and sprays of leaves; further off, a few crossed sprays; past that the ground's
// own colour carries the wood.
import * as THREE from 'three';
import { coverOf, forestAt, hash, tintAt } from './lay.mjs';

export const TREES = { cell: 7, near: 85, far: 620, most: [420, 5200], lite: { near: 45, far: 300, most: [140, 1500] } };
export const KINDS_OF = ['spruce', 'broad', 'palm', 'thorn'];
/** which kind, by the warmth, the green, and the tree's own number */
export const kindAt = (warm, green, n) => (warm < 5 + n * 5 ? 0 : warm > 19 ? (green < 0.5 ? 3 : n < 0.22 ? 2 : 1) : green < 0.36 && warm > 15 ? 3 : 1);
const TALL = [[13, 22], [10, 19], [9, 15], [5, 8.5]], rnd = (s) => () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0; const t = s ^ (s >>> 13); return (t >>> 0) / 4294967296; };

// ---- the sprays of leaves, painted once: four to a sheet (needles, broad leaves, a palm's frond, small dry leaves)
function sheet() {
  const S = 256, c = document.createElement('canvas'); c.width = S * 4; c.height = S; const g = c.getContext('2d'), R = rnd(77);
  const leaf = (x, y, a, l, w, col) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.45, -w, l, 0); g.quadraticCurveTo(l * 0.45, w, 0, 0); g.fill(); g.restore(); };
  const tone = (h, s, l) => `hsl(${h + R() * 14 - 7} ${s + R() * 12 - 6}% ${l * (0.6 + 0.75 * R())}%)`;
  // each spray hangs from the middle of its square's foot
  for (let i = 0; i < 26; i++) { const y = S - 6 - i * 9.2, w = (1 - i / 27) * 112 + 8; g.strokeStyle = '#4b3a28'; g.lineWidth = 2; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(S / 2, y); g.lineTo(S / 2 + s * w, y - 14 + w * 0.26); g.stroke(); for (let k = 0; k < w; k += 3.1) for (const u of [-1, 1]) leaf(S / 2 + s * k, y - 14 * k / w + w * 0.26 * k / w, (s > 0 ? 0 : Math.PI) + u * (0.8 + R() * 0.35), 13 + R() * 8, 1.6, tone(128, 30, 25)); } }
  for (let i = 0; i < 270; i++) { const a = R() * 6.2832, r = Math.sqrt(R()) * 104; leaf(S * 1.5 + Math.cos(a) * r, S / 2 + 6 + Math.sin(a) * r, R() * 6.2832, 24 + R() * 17, 8.5, tone(92, 40, 31)); }
  g.strokeStyle = '#8a8a52'; g.lineWidth = 4; g.beginPath(); g.moveTo(S * 2.5, S); g.lineTo(S * 2.5, 8); g.stroke(); for (let y = 10; y < S - 26; y += 3.4) for (const s of [-1, 1]) leaf(S * 2.5, y, s > 0 ? -0.65 : Math.PI + 0.65, (Math.sin((y / S) * 2.9 + 0.25) * 112 + 6), 2.7, tone(94, 38, 31));
  for (let i = 0; i < 480; i++) { const a = R() * 6.2832, r = Math.sqrt(R()) * 108; leaf(S * 3.5 + Math.cos(a) * r, S / 2 + 4 + Math.sin(a) * r * 0.8, R() * 6.2832, 9 + R() * 8, 3.6, tone(80, 32, 33)); }
  // the leaf's colour bled out under its edge, so no pale line shows round it
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data; const back = [[30, 45, 26], [56, 78, 32], [62, 84, 34], [78, 84, 44]]; for (let k = 0; k < d.length; k += 4) if (d[k + 3] < 250) { const b = back[Math.floor((k / 4 % c.width) / S)], a = d[k + 3] / 255; for (let n = 0; n < 3; n++) d[k + n] = d[k + n] * a + b[n] * (1 - a); }
  const t = new THREE.DataTexture(new Uint8Array(d.buffer.slice(0)), c.width, c.height); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// ---- one tree, a metre tall, its foot at nought: [wood geometry, leaf geometry]; `far`: only its sprays, few and large
function tree(kind, far) {
  const R = rnd(901 + kind * 37), wood = { p: [], n: [], i: [] }, leaf = { p: [], n: [], u: [], i: [] }, V = (x, y, z) => new THREE.Vector3(x, y, z);
  function limb(a, b, r0, r1, seg = 6) { const d = b.clone().sub(a).normalize(), s = Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0), x = s.clone().cross(d).normalize(), z = d.clone().cross(x), at = wood.p.length / 3; for (const [c, r] of [[a, r0], [b, r1]]) for (let k = 0; k < seg; k++) { const t = k / seg * 6.2832, n = x.clone().multiplyScalar(Math.cos(t)).addScaledVector(z, Math.sin(t)); wood.p.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r); wood.n.push(n.x, n.y, n.z); } for (let k = 0; k < seg; k++) { const e = (k + 1) % seg; wood.i.push(at + k, at + seg + k, at + e, at + e, at + seg + k, at + seg + e); } }
  // a spray: from `a`, along `d`, `w` wide and `l` long; lit as part of the crown it hangs in (its normal from the crown's middle)
  function spray(a, d, up, w, l, mid) { const s = d.clone().cross(up).normalize().multiplyScalar(w / 2), e = a.clone().addScaledVector(d, l), at = leaf.p.length / 3, u0 = (kind + 0.004) / 4, u1 = (kind + 0.996) / 4; for (const [q, u, v] of [[a.clone().sub(s), u0, 1], [a.clone().add(s), u1, 1], [e.clone().sub(s), u0, 0.004], [e.clone().add(s), u1, 0.004]]) { leaf.p.push(q.x, q.y, q.z); const n = q.clone().sub(mid).normalize().lerp(V(0, 1, 0), 0.25).normalize(); leaf.n.push(n.x, n.y, n.z); leaf.u.push(u, v); } leaf.i.push(at, at + 2, at + 1, at + 1, at + 2, at + 3); }
  const Y = V(0, 1, 0);
  if (kind === 0) {
    limb(V(0, 0, 0), V(0, 0.95, 0), 0.017, 0.002, far ? 3 : 7);
    if (far) for (let k = 0; k < 3; k++) { const a = k * 1.047, s = V(Math.cos(a), 0, Math.sin(a)); spray(V(0, 0.09, 0), Y, V(-s.z, 0, s.x), 0.34, 0.91, V(0, 0.35, 0)); }
    else for (let t = 0; t < 15; t++) { const y = 0.13 + t * 0.057, r = 0.205 * (1 - y) + 0.018, n = t > 11 ? 4 : 6; for (let k = 0; k < n; k++) { const a = (k + (t % 2) * 0.5 + R() * 0.3) / n * 6.2832, d = V(Math.cos(a), -0.34 + y * 0.45, Math.sin(a)).normalize(); spray(V(0, y + 0.05 * (1 - y), 0), d, Y, r * 1.15, r * 1.2, V(0, y - 0.12, 0)); } } if (!far) for (let k = 0; k < 2; k++) spray(V(0, 0.9, 0), Y, k ? V(1, 0, 0) : V(0, 0, 1), 0.05, 0.1, V(0, 0.7, 0));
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

export function createTrees(scene, { ground, tint, lite = false, sun, time }) {
  const P = lite ? { ...TREES, ...TREES.lite } : TREES, tex = sheet(), ll = [0, 0], col = [0, 0, 0], wind = `float ph = instanceMatrix[3].x * 0.13 + instanceMatrix[3].z * 0.17, gust = 0.6 + 0.4 * sin(uTime * 0.37 + ph * 0.21); transformed.xz += vec2(0.8, 0.6) * position.y * position.y * 0.012 * gust * (0.7 + sin(uTime * 1.3 + ph));`;
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x4a3a2b, roughness: 0.95, envMapIntensity: 0.3 }), leafMat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.75, envMapIntensity: 0.3 });
  const sway = (m, leafy) => { m.onBeforeCompile = (s) => { s.uniforms.uTime = time; s.uniforms.uSunW = { value: sun }; s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${wind}${leafy ? ' transformed += normal * 0.0025 * sin(uTime * 5.0 + ph * 7.0 + position.x * 60.0 + position.y * 40.0);' : ''}`);
    if (leafy) s.fragmentShader = 'uniform vec3 uSunW;\n' + s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);').replace('#include <opaque_fragment>', `{ float through = pow(max(dot(-normalize(vViewPosition), normalize((viewMatrix * vec4(uSunW, 0.0)).xyz)), 0.0), 3.0); outgoingLight += diffuseColor.rgb * vec3(1.1, 1.25, 0.5) * through * reflectedLight.directDiffuse * 1.2; }\n#include <opaque_fragment>`); }; };
  sway(woodMat, false); sway(leafMat, true);
  const shadeMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.42, side: THREE.DoubleSide }); shadeMat.onBeforeCompile = (s) => { s.uniforms.uTime = time; s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${wind}`); };
  const sets = KINDS_OF.map((_, k) => [false, true].map((far) => { const [w, l] = tree(k, far), n = P.most[far ? 1 : 0], W = new THREE.InstancedMesh(w, woodMat, n), F = new THREE.InstancedMesh(l, leafMat, n); for (const m of [W, F]) { m.count = 0; m.frustumCulled = false; m.userData.earth = true; m.castShadow = !far; m.receiveShadow = true; scene.add(m); } F.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); F.customDepthMaterial = shadeMat; return { W, F, far }; }));
  // ---- where they stand: the country in blocks of cells, each worked out once and kept while the body is near it
  const B = 8, blocks = new Map(), size = B * P.cell; let queue = [], at = [NaN, NaN], count = 0, dirty = true, placedAt = [NaN, NaN], ver = -1, high = 0;
  function block(i, j) {
    const list = []; const x0 = i * size, z0 = j * size, h0 = ground.height(x0 + size / 2, z0 + size / 2); if (h0 < -20 + ground.lift * 0) return list;
    for (let b = 0; b < B; b++) for (let a = 0; a < B; a++) {
      const ci = i * B + a, cj = j * B + b, n1 = hash(ci * 3 + 11, cj * 5 + 7), n2 = hash(ci * 7 + 3, cj * 3 + 19), x = x0 + (a + 0.12 + 0.76 * n1) * P.cell, z = z0 + (b + 0.12 + 0.76 * n2) * P.cell; ground.frame.from(x, z, ll); tintAt(tint, ll[0], ll[1], col);
      const c = coverOf(...col), h = ground.height(x, z), sea = h - ground.lift; if (sea < 1.6 && !ground.dry) continue; const s = ground.slope(x, z, 2), warm = ground.warm(x, z), f = forestAt(x, z, c.green, warm, ground.dry ? Math.max(9, sea) : sea, Math.hypot(...s)), n3 = hash(ci + 977, cj + 313);
      // a close wood where the ground says wood; here and there one by itself on green land
      if (n3 > f * 0.92 + (c.green > 0.3 && warm > -3 ? 0.012 : 0) * (Math.hypot(...s) < 0.7 ? 1 : 0) || ground.lakeAt(x, z)) continue;
      const n4 = hash(ci + 41, cj + 5077), k = kindAt(warm, c.green, hash(ci + 5, cj + 9001)), [t0, t1] = TALL[k], tall = (t0 + (t1 - t0) * n4) * (0.62 + 0.38 * Math.min(1, f * 1.6 + 0.2)) * (warm < 0 ? Math.max(0.35, 1 + warm * 0.16) : 1);
      list.push({ x, y: h - 0.12, z, k, tall, turn: n1 * 6.2832, own: n2 });
    }
    return list;
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), PV = new THREE.Vector3(), SV = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
  function place(x, z) {
    const n = sets.map(() => [0, 0]); count = 0; placedAt = [x, z]; dirty = false;
    for (const l of blocks.values()) for (const t of l) { const d = Math.hypot(t.x - x, t.z - z), f = d > P.near ? 1 : 0; if (d > P.far || n[t.k][f] >= P.most[f]) continue; const i = n[t.k][f]++, s = sets[t.k][f], edge = d > P.far * 0.82 ? 1 - (d - P.far * 0.82) / (P.far * 0.18) : 1; Q.setFromAxisAngle(UP, t.turn); const w = t.tall * (0.85 + 0.3 * t.own); M.compose(PV.set(t.x, t.y, t.z), Q, SV.set(w, t.tall * Math.max(0.05, edge), w)); s.W.setMatrixAt(i, M); s.F.setMatrixAt(i, M); C.setRGB(0.8 + 0.35 * t.own, 0.82 + 0.3 * t.own, 0.78 + 0.2 * (1 - t.own)); s.F.setColorAt(i, C); count++; }
    sets.forEach((p, k) => p.forEach((s, f) => { for (const m of [s.W, s.F]) { m.count = n[k][f]; m.visible = n[k][f] > 0; m.instanceMatrix.needsUpdate = true; } s.F.instanceColor.needsUpdate = true; }));
  }
  return {
    /** the trunks near a point (world.js: a body goes round them) */
    near(x, z) { const o = [], bi = Math.floor(x / size), bj = Math.floor(z / size); for (let j = bj - (z - bj * size < 3 ? 1 : 0); j <= bj + (z - bj * size > size - 3 ? 1 : 0); j++) for (let i = bi - (x - bi * size < 3 ? 1 : 0); i <= bi + (x - bi * size > size - 3 ? 1 : 0); i++) for (const t of blocks.get(i + ',' + j) || []) if (Math.hypot(t.x - x, t.z - z) < 2.5) o.push({ x: t.x, z: t.z, y: t.y, h: t.tall * 0.4 }); return o; },
    live(p, up) {
      high = up; const x = p[0], z = p[2], show = up < 1400; for (const s of sets.flat()) for (const m of [s.W, s.F]) m.visible = show && m.count > 0; if (!show) return;
      const bi = Math.floor(x / size), bj = Math.floor(z / size), R = Math.ceil(P.far / size);
      // the ground sharpened under them: they are set on it again
      if (ground.version !== ver && !ground.waiting()) { ver = ground.version; blocks.clear(); at = [NaN, NaN]; }
      if (bi !== at[0] || bj !== at[1]) { at = [bi, bj]; queue = []; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const d = Math.hypot(i, j); if (d <= R + 0.5 && !blocks.has((bi + i) + ',' + (bj + j))) queue.push([bi + i, bj + j, d]); } queue.sort((a, b) => b[2] - a[2]); for (const k of blocks.keys()) { const [i, j] = k.split(',').map(Number); if (Math.hypot(i - bi, j - bj) > R + 3) blocks.delete(k); } }
      const t = performance.now(); while (queue.length && performance.now() - t < 3) { const [i, j] = queue.pop(); blocks.set(i + ',' + j, block(i, j)); dirty = true; }
      if (Math.hypot(x - placedAt[0], z - placedAt[1]) > 9 || (dirty && (!queue.length || queue.length % 24 === 0)) || !(placedAt[0] === placedAt[0])) place(x, z);
    },
    frame() {}, read: () => ({ trees: count, blocks: blocks.size, waiting: queue.length }),
    dispose() { for (const s of sets.flat()) for (const m of [s.W, s.F]) { scene.remove(m); m.geometry.dispose(); m.dispose(); } woodMat.dispose(); leafMat.dispose(); shadeMat.dispose(); tex.dispose(); },
  };
}
