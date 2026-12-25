// own-art.js: WHAT A WORLD HAS OF ITS OWN, DRAWN (three.js). own.mjs says what, where and how large; ../worlds/land.js asks for this one
// only on a world that has something. One shape stands in many places at once (instances), and what moves is moved where it is drawn.
import * as THREE from 'three';
import { NOISE } from '../earth/land.js';
import { dice } from './making.mjs';
import { OWN, SHAPES } from './own.mjs';

const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
// every shape has the same marks at each point: aM [which stuff 0..1, how much it glows, how far along, does it turn to the star], aPiv what it turns about
function marked(g, f, piv = [0, 0, 0]) { const p = g.attributes.position, n = p.count, m = new Float32Array(4 * n), q = new Float32Array(3 * n), v = V(0, 0, 0); for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i); m.set(f(v, i), 4 * i); q.set(piv, 3 * i); } g.setAttribute('aM', new THREE.BufferAttribute(m, 4)); g.setAttribute('aPiv', new THREE.BufferAttribute(q, 3)); g.deleteAttribute('uv'); return g; }
function mergeGeometries(l) {
  const out = new THREE.BufferGeometry(), idx = []; let n = 0; for (const g of l) { const N = g.attributes.position.count; if (g.index) for (const i of g.index.array) idx.push(i + n); else for (let i = 0; i < N; i++) idx.push(i + n); n += N; }
  for (const [name, w] of [['position', 3], ['normal', 3], ['aM', 4], ['aPiv', 3]]) { const a = new Float32Array(n * w); let at = 0; for (const g of l) { a.set(g.attributes[name].array, at); at += g.attributes[name].array.length; } out.setAttribute(name, new THREE.BufferAttribute(a, w)); } out.setIndex(idx); for (const g of l) g.dispose(); return out;
}
function joined(...l) { const pos = []; for (const q of l) { const g = q.index ? q.toNonIndexed() : q; pos.push(...g.attributes.position.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g; }
/** a tube along points, r(t) thick */
function tube(at, r, long, round) {
  const pos = [], idx = [], T = V(0, 0, 0), A = V(0, 0, 0), B = V(0, 0, 0), ref = V(0, 0, 1); for (let i = 0; i <= long; i++) { const t = i / long, p = at(t); T.copy(at(Math.min(1, t + 0.01))).sub(at(Math.max(0, t - 0.01))).normalize(); A.crossVectors(ref, T).normalize(); B.crossVectors(T, A); for (let k = 0; k <= round; k++) { const a = k / round * TAU, R = r(t, a); pos.push(p.x + (A.x * Math.cos(a) + B.x * Math.sin(a)) * R, p.y + (A.y * Math.cos(a) + B.y * Math.sin(a)) * R, p.z + (A.z * Math.cos(a) + B.z * Math.sin(a)) * R); if (i < long && k < round) { const q = i * (round + 1) + k; idx.push(q, q + 1, q + round + 1, q + 1, q + round + 2, q + round + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** a sheet of points f(u, v), nu by nv */
function sheet(f, nu, nv) { const pos = [], idx = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { pos.push(...f(i / nu, j / nv)); if (i < nu && j < nv) { const q = i * (nv + 1) + j; idx.push(q, q + nv + 1, q + 1, q + 1, q + nv + 1, q + nv + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }

const MAKE = {
  // a stem with crowns of blades; how many tiers, how many blades and how broad are the world's own
  leaves(L, d, small) {
    const bend = L.bend * (0.6 + 0.8 * d()), way = d() * TAU, stem = (t) => V(Math.cos(way) * bend * t * t * 0.5, t * 0.93 - 0.04, Math.sin(way) * bend * t * t * 0.5), parts = [marked(tube(stem, (t, a) => mix(0.034, 0.010, t ** 0.7) * (1 + 0.5 * Math.max(0, 1 - t * 14)) * (1 + 0.12 * Math.sin(a * 5)), small ? 5 : 11, small ? 5 : 8), (v) => [0, 0, v.y, 0])];
    const tiers = small ? 1 : L.tiers, n = L.blades + (small ? 0 : Math.floor(3 * d()));
    for (let k = 0; k < tiers; k++) {
      const t = tiers === 1 ? 1 : 0.5 + 0.5 * (k + 1) / tiers, p = stem(t), out = (tiers === 1 ? 0.42 : mix(0.36, 0.24, k / tiers)) * (0.85 + 0.3 * d()), turn = d() * TAU;
      for (let i = 0; i < n; i++) {
        const a = turn + i / n * TAU, w = Math.max(L.broad, 2.2 / n * 0.42), ca = Math.cos(a), sa = Math.sin(a), long = out * (0.86 + 0.28 * d());
        parts.push(marked(sheet((u, v) => { const s = v * 2 - 1, wide = w * long * Math.sin(Math.PI * Math.min(1, 0.06 + u * 0.94) ** 0.8) ** 0.7, r = u * long, y = L.cup * long * (u ** 1.6) * 0.75 - 0.22 * long * u ** 3 + Math.abs(s) * wide * 0.32 * (1 - u * 0.4), z = s * wide; return [p.x + ca * r - sa * z, p.y + y, p.z + sa * r + ca * z]; }, small ? 4 : 9, small ? 2 : 6), (v, q) => { const N = (small ? 2 : 6) + 1, u = Math.floor(q / N) / (small ? 4 : 9), s = Math.abs((q % N) / (N - 1) * 2 - 1); return [1, u ** 3 * 0.55 + (s < 0.1 ? 0.35 * (1 - u) : 0), u, 1]; }, [p.x, p.y, p.z]));
      }
    }
    return mergeGeometries(parts);
  },
  lamps(L, d, small) {
    const bend = 0.12 + L.bend * d(), way = d() * TAU, n = small ? 1 : 1 + Math.floor(d() * 3), parts = [];
    for (let i = 0; i < n; i++) {
      const w = way + i / n * TAU, high = i ? 0.55 + 0.3 * d() : 0.94, stem = (t) => V(Math.cos(w) * bend * (t * t) * high, high * (Math.sin(Math.min(1, t) * 1.75) / 0.984) - 0.02, Math.sin(w) * bend * (t * t) * high), p = stem(1), r = (0.05 + 0.045 * d()) * (small ? 1.35 : 1), tall = 0.8 + 1.0 * (L.cup + 0.25);
      parts.push(marked(tube(stem, (t) => mix(0.020, 0.007, t), small ? 6 : 12, small ? 4 : 6), (v) => [0, 0.10 * Math.max(0, v.y) ** 2, v.y, 0]));
      const b = new THREE.IcosahedronGeometry(1, small ? 2 : 4); b.scale(r, r * tall, r); b.translate(p.x, p.y - r * tall * 0.7, p.z); parts.push(marked(b, (v) => [1, 0.55 + 0.45 * clamp((p.y - r * tall * 0.4 - v.y) / (r * tall), 0, 1), 1, 0]));
      if (!small) parts.push(marked(sheet((u, q) => { const a = q * TAU, R = r * (0.35 + 1.5 * u ** 0.7), dip = Math.cos(a * 6) * 0.06 * u * r; return [p.x + Math.cos(a) * R, p.y + r * (0.42 - 1.25 * u * u) + dip, p.z + Math.sin(a) * R]; }, 4, 18), (v, q) => [0.6, 0.16 * (Math.floor(q / 19) / 4) ** 2, 1, 0]));
    }
    return mergeGeometries(parts);
  },
  // a bell and its threads, a little higher than one across
  drift(L, d, small) {
    const ribs = 6 + Math.floor(d() * 7), flat = 0.7 + 0.5 * d(), parts = [marked(sheet((u, q) => { const a = q * TAU, r = 0.33 * Math.sin(u * 1.95) * (1 + 0.05 * Math.cos(a * ribs) * u), y = 0.62 + 0.36 * flat * Math.cos(u * 1.95); return [Math.cos(a) * r, y, Math.sin(a) * r]; }, small ? 7 : 12, small ? 18 : 48), (v, q) => { const N = (small ? 18 : 48) + 1, u = Math.floor(q / N) / (small ? 7 : 12), a = (q % N) / (N - 1) * TAU; return [1, 0.10 + 0.55 * u ** 4 + 0.25 * Math.max(0, Math.cos(a * ribs)) ** 8 * u, u, 0]; })];
    const n = small ? 5 : 11; for (let i = 0; i < n; i++) { const a = i / n * TAU + d(), r = 0.06 + 0.22 * d(), long = 0.45 + 0.75 * d(); parts.push(marked(sheet((u, q) => { const s = (q - 0.5) * 0.02 * (1 - 0.6 * u); return [Math.cos(a) * r - Math.sin(a) * s + 0.03 * Math.sin(u * 9 + i), 0.62 - u * long, Math.sin(a) * r + Math.cos(a) * s + 0.03 * Math.cos(u * 8 + i * 2)]; }, small ? 6 : 14, 1), (v, q) => [0.5, 0.25 + 0.5 * (Math.floor(q / 2) % 5 === 0), 1 + (0.62 - v.y), 0])); }
    return mergeGeometries(parts);
  },
  crystal(L, d, small, solid) {
    const parts = solid.map(([x, z, r, h, tx, tz]) => { const n = 6, pos = [], idx = [], spin = d() * TAU, tip = 0.12 + 0.12 * d(), rs = Array.from({ length: n }, () => 0.8 + 0.4 * d()); for (const [t, k] of [[-0.08, 0.86], [1 - tip, 1], [1, 0.05]]) for (let i = 0; i < n; i++) { const a = spin + i / n * TAU, R = r * k * rs[i], y = t * h; pos.push(x + Math.cos(a) * R + tx * y, y + (t === 1 - tip ? 0.04 * h * Math.sin(i * 2.6 + spin) : 0), z + Math.sin(a) * R + tz * y); } for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; idx.push(a, a + n, b, b, a + n, b + n); } for (let i = 1; i < n - 1; i++) idx.push(2 * n, 2 * n + i + 1, 2 * n + i); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals(); return marked(f, (v) => [1, clamp(1 - v.y / h, 0, 1), v.y, 0]); });
    return mergeGeometries(parts);
  },
  columns(L, d, small, solid) {
    const parts = solid.map(([x, z, r, h]) => { const g0 = new THREE.CylinderGeometry(r * 0.985, r * 0.985, h + 0.3, 6, 1, true), p6 = new THREE.CircleGeometry(r * 0.985, 6); p6.rotateX(-Math.PI / 2); p6.rotateY(Math.PI / 2 + Math.PI / 6 * 0); p6.translate(0, (h + 0.3) / 2, 0); const g = joined(g0, p6); g.translate(x, (h - 0.3) / 2, z); g.computeVertexNormals(); const own = d(); return marked(g, (v) => [own, 0, v.y, 0]); });
    return mergeGeometries(parts);
  },
  blades(L, d, small, solid) {
    const parts = solid.map(([x, z, r, h], i) => { const wide = 0.26 + 0.14 * d(), off = d() * 9; return [1, -1].map((side) => marked(sheet((u, v) => { const s = v * 2 - 1, top = h * (1 - 0.55 * (Math.abs(s) ** 1.25)) * (0.93 + 0.07 * Math.sin(s * 13 + off)), y = u * top - 0.06 * (1 - u), thick = r * (1 - u) ** 1.25 * (1 - s * s * 0.7) * side; return [x + s * wide * (1 - 0.25 * u), y, z + thick + 0.05 * Math.sin(s * 4 + off) + 0.18 * u * u * h]; }, small ? 4 : 6, small ? 6 : 12), (v) => [1, 0, clamp(v.y / h, 0, 1), 0])); }).flat();
    return mergeGeometries(parts);
  },
  arch(L, d, small, solid) {
    const off = d() * 40, rough = (p, a) => 1 + 0.10 * Math.sin(p.y * 21 + off) + 0.10 * Math.sin(p.y * 47 + off * 2) + 0.12 * Math.sin(a * 3 + p.y * 5 + off) + 0.07 * Math.sin(a * 7 - p.x * 11); let at, r;
    if (solid.length === 1) { at = (t) => V(0.05 * Math.sin(t * 4 + off), t * 0.98 - 0.08, 0.04 * Math.cos(t * 5 + off)); r = (t, a) => (0.17 - 0.09 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.62) + (t > 0.8 ? 0.10 * Math.sin((t - 0.8) / 0.2 * Math.PI * 0.62) : 0)) * rough(at(t), a) * (t > 0.985 ? 0.2 : 1); }
    else { const lean = 0.10 * (d() - 0.5); const side = d(), peak = 0.35 + 0.3 * d(); at = (t) => { const a = Math.PI * (1 - t); return V(0.66 * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8 + 0.05 * Math.sin(t * 11 + off), -0.1 + (0.78 + 0.2 * Math.exp(-(((t - peak) / 0.16) ** 2)) + 0.03 * Math.sin(t * 17 + off)) * Math.sin(a) ** 0.62, lean * Math.sin(a) + 0.03 * Math.sin(t * 9 + off)); }; r = (t, a) => { const u = Math.abs(t - 0.5) * 2; return mix(0.085 + 0.06 * Math.sin(t * 7 + off) ** 2, (t < 0.5) === (side < 0.5) ? 0.34 : 0.2, u ** 3.2) * rough(at(t), a) * (1 - 0.22 * Math.abs(Math.sin(a))); }; }
    return marked(tube(at, r, small ? 26 : 56, small ? 10 : 18), (v) => [0, 0, v.y, 0]);
  },
};

/** U: ../worlds/land.js's (uSun, uDay, uEye, uTime, uZenith, uHorizon, uSunCol, uAir) ; ground: ../worlds/ground.js's */
export function createOwnArt({ scene, ground, U, B, bend, lite = false }) {
  const { k, like, sizes, solids } = ground.recipe.own, geos = [], mats = [], group = new THREE.Group(); group.userData.world = true; scene.add(group);
  const col = (c) => ({ value: new THREE.Color(...c) }), O = { uBody: { value: new THREE.Vector3(0, -1e4, 0) }, uLeaf: col(like.leaf), uStem: col(like.stem), uGlow: col(like.glow), uStone: col(like.stone), uOpenTo: { value: 1 }, uGain: { value: B.gain || 1.3 } }, alive = !!OWN[k].alive;
  // where a point goes: the crown to its star, all of it with the air, and down with the curve of the world
  const MOVE = `
    vec4 wQ = instanceMatrix * vec4(transformed, 1.0); vec3 foot = instanceMatrix[3].xyz; float tall = length(instanceMatrix[1].xyz), own = fract(sin(dot(floor(foot.xz * 8.0), vec2(12.9898, 78.233))) * 43758.5453), nigh = 1.0 - smoothstep(1.5, 7.0 + tall * 0.25, distance(uBody.xz, foot.xz)); vec3 nQ = normalize(mat3(instanceMatrix) * normal);
    ${k === 'leaves' ? `if (aM.w > 0.5) { vec3 piv = (instanceMatrix * vec4(aPiv, 1.0)).xyz, rel = wQ.xyz - piv, L = normalize(vec3(uSun.x, max(uSun.y, 0.0) + 0.62, uSun.z)); float day = smoothstep(-0.12, 0.05, uSun.y); L = normalize(mix(vec3(0.0, 1.0, 0.0), L, day)); vec3 x = vec3(L.z, 0.0, -L.x); float s = length(x), c = L.y; if (s > 1e-4) { x /= s; rel = rel * c + cross(x, rel) * s + x * dot(x, rel) * (1.0 - c); nQ = nQ * c + cross(x, nQ) * s + x * dot(x, nQ) * (1.0 - c); }
      float shut = (1.0 - day) * 0.5 + 0.35 * nigh * step(tall, 3.5); rel = mix(rel, L * length(rel) * 0.9 + rel * 0.35, shut * aM.z); rel += vec3(sin(uTime * 0.7 + own * 40.0 + aM.z * 2.0), 0.6 * sin(uTime * 1.1 + own * 17.0), cos(uTime * 0.6 + own * 23.0)) * 0.018 * tall * aM.z * aM.z * uAir; wQ.xyz = piv + rel; }` : ''}
    ${k === 'lamps' ? 'wQ.xz += vec2(sin(uTime * 0.8 + own * 40.0), cos(uTime * 0.63 + own * 23.0)) * 0.035 * tall * aM.z * aM.z; { vec2 off = wQ.xz - uBody.xz; wQ.xz += normalize(off + 1e-4) * 0.10 * tall * nigh * aM.z * aM.z * step(tall, 7.0); }' : ''}
    ${k === 'drift' ? 'float beat = uTime * (1.7 / sqrt(tall)) + own * 50.0, in_ = sin(beat); vec3 q = transformed; q.xz *= 1.0 - 0.13 * in_ * smoothstep(0.2, 1.0, min(aM.z, 1.0)); q.x += 0.10 * max(aM.z - 1.0, 0.0) * sin(beat * 0.6 - aM.z * 4.0); wQ = instanceMatrix * vec4(q, 1.0); float go = uTime * 0.05 + own * 60.0; wQ.xyz += vec3(sin(go), 0.35 * sin(go * 1.7) + 0.02 * cos(beat), cos(go * 0.8)) * vec3(9.0, 5.0, 9.0) * (0.4 + 0.12 * tall);' : ''}
    vec3 wS = wQ.xyz; { vec2 o = wQ.xz - uEye.xz; wQ.y -= dot(o, o) * ${bend.toExponential(6)}; }`;
  const HEAD = 'attribute vec4 aM; attribute vec3 aPiv; uniform vec3 uSun, uEye, uBody; uniform float uTime, uAir, uDay; varying vec4 vM; varying highp vec3 vP; varying vec3 vL; varying float vNigh, vOwn, vTall;';
  const moved = (s) => { Object.assign(s.uniforms, { ...U, ...O }); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${HEAD}`).replace('#include <project_vertex>', `${MOVE}\n vM = aM; vP = wS; vL = transformed; vNigh = nigh; vOwn = own; vTall = tall;\n#ifndef FLAT_SHADED\n#ifdef STANDARD\n vNormal = normalize(mat3(viewMatrix) * nQ);\n#endif\n#endif\n vec4 mvPosition = viewMatrix * wQ; gl_Position = projectionMatrix * mvPosition;`).replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n#ifdef USE_SHADOWMAP\n worldPosition = vec4(wS, 1.0);\n#endif'); };
  const LOOK = {
    leaves: { side: THREE.DoubleSide, colour: `float leaf = step(0.5, vM.x); vec3 c = mix(uStem * (0.7 + 0.5 * en(vP.xz * 5.0 + vP.y * 3.0)), uLeaf * (0.75 + 0.6 * vOwn) * (0.8 + 0.4 * en(vL.xz * 60.0)), leaf); c = mix(c, mix(uLeaf, vec3(dot(uLeaf, vec3(0.333)) * 2.6 + 0.10), 0.55), leaf * smoothstep(0.72, 1.0, vM.z) * 0.8); diffuseColor.rgb = c * uGain;`, glow: 'vec3 N = normalize(vNormal); float thru = max(-dot(normalize((viewMatrix * vec4(uSun, 0.0)).xyz), N), 0.0); totalEmissiveRadiance += leaf * diffuseColor.rgb * uSunCol * thru * 0.55 * uDay + uGlow * vM.y * leaf * (0.75 * night + 0.7 * vNigh) * (0.6 + 0.4 * sin(uTime * 0.6 + vOwn * 30.0 - vM.z * 3.0));' },
    lamps: { side: THREE.DoubleSide, rough: 0.55, colour: 'diffuseColor.rgb = mix(uStem, mix(uStem, uGlow, 0.45) * 0.8, step(0.55, vM.x)) * uGain;', glow: 'float face = abs(dot(normalize(vNormal), normalize(vViewPosition))), bulb = step(0.9, vM.x); totalEmissiveRadiance += (uGlow * (0.35 + 0.35 * pow(1.0 - face, 2.0)) + (uGlow + 0.55) * 0.9 * pow(face, 5.0) * bulb) * vM.y * (1.0 - 0.45 * bulb * smoothstep(0.35, 0.5, abs(fract(atan(vL.z, vL.x) * 1.2732 + vL.y * 20.0) - 0.5))) * (0.16 + 0.95 * night + 1.7 * vNigh) * (0.72 + 0.28 * sin(uTime * 0.9 + vP.x * 0.05 + vP.z * 0.04 + vOwn * 5.0));' },
    drift: { side: THREE.DoubleSide, rough: 0.35, clear: 1, colour: 'float edge = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 1.6); diffuseColor.rgb = mix(uLeaf + 0.12, uGlow, 0.35 + 0.3 * vOwn); diffuseColor.a = clamp(0.20 + 0.75 * edge + 0.35 * vM.y, 0.0, 0.92);', glow: 'totalEmissiveRadiance += uGlow * (vM.y + 0.25 * edge) * (0.35 + 0.9 * night) * (0.65 + 0.35 * sin(uTime * (1.7 / sqrt(vTall)) + vOwn * 50.0));' },
    crystal: { rough: 0.12, flat: true, colour: 'diffuseColor.rgb = uStone * (0.16 + 0.2 * vOwn);', glow: `vec3 N = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), E = normalize(vViewPosition); if (dot(N, E) < 0.0) N = -N; vec3 R = inverseTransformDirection(reflect(-E, N), viewMatrix), S = inverseTransformDirection(refract(-E, N, 0.65), viewMatrix); float f = 0.04 + 0.96 * pow(1.0 - max(dot(N, E), 0.0), 5.0), lit = uDay * step(0.0, uSun.y + 0.02);
      vec3 sky = mix(uHorizon, uZenith, clamp(R.y, 0.0, 1.0)) * uAir * uDay, in_ = uStone * (mix(uHorizon, uZenith, clamp(S.y, 0.0, 1.0)) * uAir * uDay * 0.7 + 0.05 + uSunCol * lit * (0.16 + 0.35 * vM.y + 1.5 * pow(max(dot(S, uSun) * 0.5 + 0.5, 0.0), 6.0)) * (0.35 + 0.85 * en(vL.xy * 23.0 + vL.z * 17.0 + S.xz * 3.0)));
      vec3 fire = 0.5 + 0.5 * cos(6.2832 * (dot(S, vec3(1.7, 2.3, 1.1)) + vec3(0.0, 0.33, 0.67))); totalEmissiveRadiance += in_ * (1.0 - f) * (0.75 + 0.5 * (1.0 - vM.y)) + sky * f + uSunCol * lit * (pow(max(dot(R, uSun), 0.0), 220.0) * 6.0 + fire * pow(max(dot(S, uSun), 0.0), 6.0) * 0.45);` },
    columns: { flat: true, colour: 'float w = en(vP.xz * 1.7 + vP.y * 0.9), band = smoothstep(0.42, 0.5, abs(fract(vP.y * (0.45 + 0.2 * vM.x) + vM.x) - 0.5)); diffuseColor.rgb *= (0.62 + 0.35 * vM.x + 0.35 * (w - 0.5)) * (1.0 - 0.35 * band) * uGain * 0.85; diffuseColor.rgb = max(diffuseColor.rgb, vec3(0.035, 0.032, 0.032) * (0.6 + 0.8 * vM.x));', glow: B.kind === 'ember' ? 'totalEmissiveRadiance += vec3(0.34, 0.065, 0.008) * exp(-max(vL.y * vTall, 0.0) / 1.6) * (0.5 + 0.7 * vM.x);' : '' },          // the light of the lava on their feet
    blades: { side: THREE.DoubleSide, rough: 0.32, colour: 'diffuseColor.rgb = mix(vec3(0.42, 0.62, 0.80), vec3(0.93, 0.96, 0.99), smoothstep(0.05, 0.85, vM.z)) * (0.85 + 0.15 * en(vP.xy * 3.0 + vP.z)) * 0.9;', glow: 'float thru = max(-dot(normalize((viewMatrix * vec4(uSun, 0.0)).xyz), normalize(vNormal)), 0.0); totalEmissiveRadiance += vec3(0.30, 0.62, 0.95) * uSunCol * thru * (0.15 + 0.5 * vM.z) * uDay;' },
    arch: { colour: 'float w = en(vP.xz * 0.5 + 3.0), lay = en(vec2(vP.y * (9.0 / vTall) + w * 0.5, 4.0 + vOwn)), fine = en(vec2(vP.y * 3.1 + w, 9.0)); diffuseColor.rgb *= mix(vec3(0.72, 0.66, 0.62), vec3(1.22, 1.12, 1.0), lay) * (0.8 + 0.4 * fine) * (0.85 + 0.3 * en(vP.xz * 2.3 + vP.y * 1.9)) * uGain * 0.8;' },
  }[k];
  const mat = (() => { const m = new THREE.MeshStandardMaterial({ roughness: LOOK?.rough ?? 1, metalness: 0, envMapIntensity: 0, side: LOOK?.side ?? THREE.FrontSide, flatShading: !!LOOK?.flat, transparent: !!LOOK?.clear, depthWrite: !LOOK?.clear }); mats.push(m); m.onBeforeCompile = (s) => { moved(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vM; varying highp vec3 vP; varying vec3 vL; varying float vNigh, vOwn, vTall; uniform vec3 uSun, uLeaf, uStem, uGlow, uStone, uZenith, uHorizon, uSunCol; uniform float uTime, uDay, uGain, uAir;\n${NOISE}`).replace('#include <color_fragment>', `#include <color_fragment>\n float night = 1.0 - smoothstep(0.08, 0.7, uDay);\n ${LOOK.colour}`).replace('#include <emissivemap_fragment>', LOOK.glow || ''); }; return m; });
  const shade = LOOK && new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); if (shade) { shade.onBeforeCompile = moved; mats.push(shade); }

  const heaps = []; let hue = [0, 0, 0, 0], cov = [0, 0, 0, 0], tmp = [0, 0, 0];
  if (LOOK) { const skin = mat(), tinted = k === 'arch' || k === 'columns'; for (const [c, z] of sizes.entries()) {
    const reach = z.reach * (lite ? 0.6 : 1), most = Math.ceil(Math.min(lite ? 260 : 900, 2.2 * Math.PI * reach * reach / (z.L * z.L) * z.share / SHAPES)) + 8;
    heaps.push({ c, z, reach, most, x: Infinity, y: 0, m: Array.from({ length: SHAPES }, (_, i) => { const g = MAKE[k](like, dice((like.seed + 977 * i) >>> 0), (c === 0 && k !== 'columns' && k !== 'arch') || lite, solids[c][i]); geos.push(g); const m = new THREE.InstancedMesh(g, skin, most); m.customDepthMaterial = shade; m.count = 0; m.frustumCulled = false; m.castShadow = !LOOK.clear && (c > 0 || sizes.length === 1 || !lite); m.receiveShadow = !LOOK.clear && k !== 'crystal'; m.userData.world = true; if (LOOK.clear) m.renderOrder = 30; group.add(m); return m; }) });
  } heaps.tinted = tinted; }
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = V(0, 1, 0), P = V(0, 0, 0), S = V(0, 0, 0), C = new THREE.Color();
  function strew(h, x, z) {
    if (h.cuts === ground.cuts && Math.hypot(x - h.x, z - h.z0) < h.reach * 0.1) return false; h.cuts = ground.cuts; h.x = x; h.z0 = z; const n = h.m.map(() => 0), l = ground.own(h.c, x, z, h.reach).filter((q) => Math.hypot(q.x - x, q.z - z) < h.reach); if (l.length > h.most) l.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
    for (const q of l) {
      const m = h.m[q.v]; if (n[q.v] >= h.most) continue; let y = q.y - (k === 'crystal' || k === 'arch' ? 0.02 * q.s : 0); if (k === 'drift') y += 1.5 + (q.s < 5 ? 34 : 90) * q.q * q.q + q.s;
      M4.compose(P.set(q.x, y, q.z), Q.setFromAxisAngle(UP, k === 'blades' ? 0.25 * (q.a / Math.PI - 1) : q.a), S.setScalar(q.s)); m.setMatrixAt(n[q.v], M4);
      if (heaps.tinted) { ground.paint(q.x, q.z, 0, 0, cov, hue, tmp); C.setRGB((hue[0] / 255) ** 2, (hue[1] / 255) ** 2, (hue[2] / 255) ** 2); m.setColorAt(n[q.v], C); } n[q.v]++;
    }
    h.m.forEach((m, i) => { m.count = n[i]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }); return true;
  }
  // a plume: every grain on its own true arc, up out of the crack and down again (with no air nothing else holds it)
  let jets = null; if (k === 'plume') {
    const N = lite ? 1100 : 3600, MOST = 7, g = new THREE.BufferGeometry(), a = new Float32Array(4 * N), d = dice(like.seed); for (let i = 0; i < 4 * N; i++) a[i] = d(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * N), 3)); g.setAttribute('aR', new THREE.BufferAttribute(a, 4)); geos.push(g);
    const water = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uEye: U.uEye, uDay: U.uDay, uSun: U.uSun, uJet: { value: new THREE.Vector4() }, uG: { value: B.g }, uPx: { value: 700 }, uHue: U.uSunCol },
      vertexShader: `attribute vec4 aR; uniform vec4 uJet; uniform vec3 uEye, uSun; uniform float uTime, uG, uPx; varying float vA; void main() { float H = uJet.w * (0.35 + 0.65 * sqrt(aR.x)), v = sqrt(2.0 * uG * H), life = 2.0 * v / uG, u = fract(uTime / life + aR.y), t = u * life; float a = aR.z * 6.2832, out_ = 0.10 * v * (0.15 + aR.w); vec3 p = uJet.xyz + vec3(cos(a) * out_ * t, v * t - 0.5 * uG * t * t, sin(a) * out_ * t);
        vec2 o = p.xz - uEye.xz; p.y -= dot(o, o) * ${bend.toExponential(6)}; vec4 q = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * q; float w = uJet.w * (0.010 + 0.13 * u) * (0.5 + aR.w); gl_PointSize = clamp(w * uPx / -q.z, 1.0, 150.0); float thin = min(1.0, w * uPx / -q.z); vA = thin * smoothstep(0.0, 0.02, u) * smoothstep(1.0, 0.6, u) * (0.13 * pow(1.0 - u, 2.5) + 0.010) * smoothstep(-0.10 - p.y * 2e-5, 0.05, uSun.y); }`,
      fragmentShader: 'uniform vec3 uHue; varying float vA; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(mix(uHue, vec3(0.8, 0.92, 1.0), 0.5), vA * exp(-r * r * 3.5) * (1.0 - r * r)); }' });
    jets = { x: Infinity, z: 0, list: Array.from({ length: MOST }, () => { const m = water(); mats.push(m); const p = new THREE.Points(g, m); p.frustumCulled = false; p.visible = false; p.renderOrder = 31; p.userData.world = true; group.add(p); return p; }) };
  }
  function vents(x, z) { if (Math.hypot(x - jets.x, z - jets.z) < 600) return; jets.x = x; jets.z = z; const l = ground.own(0, x, z, sizes[0].reach).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)); jets.list.forEach((p, i) => { const q = l[i]; p.visible = !!q; if (q) p.material.uniforms.uJet.value.set(q.x, q.y, q.z, q.s); }); }
  return {
    k, group, /** eye: where one looks from; high: over the ground */
    update(eye, body, high, px) { O.uBody.value.set(...body); if (jets) { vents(eye.x, eye.z); for (const p of jets.list) p.material.uniforms.uPx.value = px; } for (const h of heaps) { const far = high > h.reach * 1.2; for (const m of h.m) m.visible = !far; if (!far && strew(h, eye.x, eye.z)) break; } },
    read: () => ({ k, there: jets ? jets.list.filter((p) => p.visible).length : heaps.map((h) => h.m.reduce((a, m) => a + m.count, 0)) }),
    dispose() { scene.remove(group); for (const h of heaps) for (const m of h.m) m.dispose(); for (const g of geos) g.dispose(); for (const m of mats) m.dispose(); },
  };
}
