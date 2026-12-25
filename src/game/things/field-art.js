// field-art.js — WATER ON THE GROUND, DRAWN (field.js): the earth dark where it is wet, a ditch between its two low banks, and the
// water that runs in it or finds its own way, narrower as the ground drinks it. The land itself is not cut: the banks stand on it.
import * as THREE from 'three';

const PTS = 900, CELLS = 2600, FAR = 90;
const V = `attribute vec3 aQ; varying vec3 vQ; void main() { vQ = aQ; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`;
const N = `float h(vec2 p) { p = fract(p * vec2(0.1031, 0.11369)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
float n(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }`;
const WATER = `varying vec3 vQ; uniform float uTime, uDay; ${N}
void main() { float x = vQ.x, s = vQ.y * 3.0 - uTime * 1.6, a = n(vec2(x * 3.0 + s * 0.15, s * 0.8)) * 0.55 + n(vec2(x * 8.0, s * 1.6)) * 0.45, e = 1.0 - abs(x), body = smoothstep(0.0, 0.35, e + (a - 0.5) * 0.3);
  float glint = smoothstep(0.66, 0.92, a); vec3 c = mix(vec3(0.07, 0.10, 0.10), vec3(0.50, 0.60, 0.64), 0.16 + 0.22 * a + glint * 0.35) * mix(0.14, 1.0, uDay); float al = body * mix(0.62, 0.9, glint) * vQ.z; if (al < 0.01) discard; gl_FragColor = vec4(c, al);
  #include <colorspace_fragment>
}`;
const WET = `varying vec3 vQ; ${N} void main() { float a = smoothstep(0.04, 0.75, vQ.z + (n(vQ.xy * 1.7) - 0.5) * 0.35 * step(0.01, vQ.z)) * 0.5; if (a < 0.01) discard; gl_FragColor = vec4(0.028, 0.019, 0.011, a); }`;
// a ditch from side to side: how far from its middle, how high over the ground there, how light its earth is
const CUT = [[-0.66, -0.03, 0.9], [-0.44, 0.12, 1.15], [-0.27, 0.035, 0.5], [0.27, 0.035, 0.5], [0.44, 0.12, 1.15], [0.66, -0.03, 0.9]];

export function createFieldArt(scene) {
  const time = { value: 0 }, day = { value: 1 }, group = new THREE.Group(); scene.add(group); const flat = (fragmentShader, k) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader, uniforms: { uTime: time, uDay: day }, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k * 2 });
  const sheet = (n, tris, m, order) => { const G = new THREE.BufferGeometry(); for (const k of ['position', 'aQ']) G.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); G.setIndex(new THREE.BufferAttribute(new Uint16Array(tris * 3), 1).setUsage(THREE.DynamicDrawUsage)); const o = new THREE.Mesh(G, m); o.frustumCulled = false; o.visible = false; o.renderOrder = order; o.userData.isleShadow = false; group.add(o); return o; };
  const wet = sheet(CELLS * 4, CELLS * 2, flat(WET, 1), 2), water = sheet(PTS * 2, PTS * 2, flat(WATER, 3), 13), earth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), cuts = new Map(), ys = new Map(); let seen = -1, lit = null;
  const side = (pts, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [(b[2] - a[2]) / l, -(b[0] - a[0]) / l]; };
  function banks(D, floor) {
    const pos = [], col = [], idx = [], w = CUT.length; D.pts.forEach((p, i) => { const s = side(D.pts, i), end = Math.min(1, (i + 0.4) / 2, (D.pts.length - 0.6 - i) / 2); CUT.forEach(([o, up, k], j) => { const r = 1 + 0.12 * Math.sin(i * 1.7 + j * 2.1), x = p[0] + s[0] * o * r, z = p[2] + s[1] * o * r, t = k * (0.82 + 0.36 * Math.abs(Math.sin(i * 12.9 + j * 78.2) * 43758.5 % 1)); pos.push(x, floor(x, z) + (up > 0.05 ? up * (0.75 + 0.35 * Math.sin(i * 0.9 + j) ** 2) * end : up), z); col.push(0.062 * t, 0.043 * t, 0.026 * t); if (i && j) { const a = (i - 1) * w + j - 1, b = i * w + j - 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } }); });
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G.setIndex(idx); G.computeVertexNormals(); const N = G.attributes.normal; if (N.getY(0) + N.getY(2) + N.getY(w + 3) < 0) { G.setIndex(idx.map((_, i) => idx[i - i % 3 + [0, 2, 1][i % 3]])); G.computeVertexNormals(); } const o = new THREE.Mesh(G, earth); o.receiveShadow = true; group.add(o); return o;
  }
  return {
    scene,
    update(F, ditches, floor, { dt = 0, eye, pale = true }) {
      time.value += dt; day.value = pale ? 1 : 0.3; const now = new Set(ditches);
      for (const D of ditches) if (!cuts.has(D) && D.pts.length > 1) cuts.set(D, banks(D, floor)); for (const [D, o] of cuts) if (!now.has(D)) { group.remove(o); o.geometry.dispose(); cuts.delete(D); }
      if (F.runs !== lit) { lit = F.runs; const P = water.geometry.attributes.position, Q = water.geometry.attributes.aQ, I = water.geometry.index; let n = 0, k = 0;
        for (const r of F.runs) { if (r.pts.length < 2) continue; let long = 0; r.pts.forEach((p, i) => { if (n >= PTS) return; if (i) long += Math.hypot(p[0] - r.pts[i - 1][0], p[2] - r.pts[i - 1][2]); const s = side(r.pts, i), w = Math.min(r.cut ? 0.29 : 1.2, (r.cut ? 0.13 : 0.1) + Math.sqrt(p[3]) * (r.cut ? 0.1 : 0.12)) * (r.cut ? 1 : 0.8 + 0.3 * Math.sin(i * 1.3)); for (const u of [-1, 1]) { const x = p[0] + s[0] * w * u, z = p[2] + s[1] * w * u; P.setXYZ(n * 2 + (u + 1) / 2, x, floor(x, z) + 0.06, z); Q.setXYZ(n * 2 + (u + 1) / 2, u, long, Math.min(1, p[3] * 4 + 0.15)); } if (i) { const a = (n - 1) * 2, b = n * 2; for (const v of [a, a + 1, b, b, a + 1, b + 1]) I.setX(k++, v); } n += 1; }); }
        water.geometry.setDrawRange(0, k); water.visible = k > 0; P.needsUpdate = Q.needsUpdate = I.needsUpdate = true; }
      if (F.seen !== seen && (F.seen % 2 === 0 || seen < 0 || !F.cells.size)) { seen = F.seen; const P = wet.geometry.attributes.position, Q = wet.geometry.attributes.aQ, I = wet.geometry.index; let n = 0; if (ys.size > 12000) ys.clear();
        const high = (i, j) => { const k = i + ',' + j; let y = ys.get(k); if (y === undefined) ys.set(k, y = floor(i, j) + 0.03); return y; }, m = (i, j) => F.cells.get(i + ',' + j) || 0, all = new Set(); for (const k of F.cells.keys()) { const [i, j] = k.split(',').map(Number); if (Math.hypot(i - eye.x, j - eye.z) < FAR) for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) all.add((i + a) + ',' + (j + b)); }
        for (const k of all) { if (n >= CELLS) break; const [i, j] = k.split(',').map(Number); [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b], c) => { const x = i + a, z = j + b; P.setXYZ(n * 4 + c, x, high(x, z), z); Q.setXYZ(n * 4 + c, x, z, (m(x, z) + m(x - 1, z) + m(x, z - 1) + m(x - 1, z - 1)) / 4); }); [0, 2, 1, 1, 2, 3].forEach((v, c) => I.setX(n * 6 + c, n * 4 + v)); n += 1; }
        wet.geometry.setDrawRange(0, n * 6); wet.visible = n > 0; P.needsUpdate = Q.needsUpdate = I.needsUpdate = true; }
    },
    dispose() { scene.remove(group); for (const o of [wet, water, ...cuts.values()]) o.geometry.dispose(); wet.material.dispose(); water.material.dispose(); earth.dispose(); },
  };
}
