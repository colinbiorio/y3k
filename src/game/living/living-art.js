// living-art.js — WHAT LIVES HERE, DRAWN (living.js). A plant is its own numbers made points (plant-shape.js), written again as it
// grows; a field of them is one drawing, each its own size, turn and health. Bark, leaf and petal are a few lines of arithmetic, as
// everything here is; leaves let the light through, and move with the wind where there is wind.
import * as THREE from 'three';
import { createBeastArt } from './beast-art.js';
import { grown } from './plant.js';
import { grownTo, plantShape } from './plant-shape.js';

const NOISE = 'float ln(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 h = fract(sin(vec4(0.0, 57.0, 113.0, 170.0) + dot(i, vec3(1.0, 57.0, 113.0))) * 43758.5453), k = fract(sin(vec4(1.0, 58.0, 114.0, 171.0) + dot(i, vec3(1.0, 57.0, 113.0))) * 43758.5453); vec4 m = mix(h, k, f.x); return mix(mix(m.x, m.y, f.y), mix(m.z, m.w, f.y), f.z); }';
const time = { value: 0 }, wind = { value: new THREE.Vector3() }, night = { value: 0 };
// what a card of leaf keeps: x across (-1..1), y along (0..1)
const CUT = /* glsl */ `
float oval1(vec2 p, vec2 c, float a, float l, float w) { p -= c; float s = sin(a), k = cos(a); p = vec2(p.x * k - p.y * s, p.x * s + p.y * k); float v = p.y / l; if (v < 0.0 || v > 1.0) return -1.0; return w * sin(3.1416 * pow(v, 0.8)) - abs(p.x); }
float leafCut(vec2 q, float kind, float seed, out float vein, out float dark) {
  vein = 0.0; dark = 1.0; float x = abs(q.x), y = q.y;
  if (kind < 0.5) return 1.0;
  if (kind > 7.5 && kind < 8.5) { float best = -1.0; vec2 p = vec2(q.x * 0.5, y); for (int i = 0; i < 11; i++) { float f = float(i), h = fract(seed * 7.3 + f * 0.618), s = mod(f, 2.0) < 0.5 ? 1.0 : -1.0, at = 0.04 + f * 0.066; float o = oval1(p, vec2(0.0, at), i == 10 ? 0.0 : s * (0.75 + 0.5 * h - f * 0.03), 0.27 + 0.08 * h, 0.062 + 0.016 * h); if (o > best) { best = o; dark = 0.72 + 0.5 * h; } } float t = 0.008 - abs(p.x); if (y < 0.72 && t > 0.0 && best < 0.0) { dark = 0.45; best = t; } return best; }
  if (kind > 10.5) { float best = -1.0; vec2 p = vec2(q.x * 0.5, y - 0.5); for (int i = 0; i < 8; i++) { float f = float(i), a = f * 2.4 + seed * 6.0, rr = 0.36 * sqrt((f + 0.3) / 8.0); vec2 d = p - vec2(cos(a), sin(a)) * rr; float l = length(d), w = 0.115 + 0.035 * cos(5.0 * atan(d.y, d.x) + f), o = w - l; if (o > 0.0 && o > best * 0.4) { best = o; dark = (0.8 + 0.28 * fract(f * 0.618 + seed)) * mix(0.62, 1.0, smoothstep(0.012, 0.035, l)); } } return best; }
  if (kind > 8.5 && kind < 9.5) { float f = y * 26.0 - x * 9.0, n = abs(fract(f) - 0.5); dark = 0.75 + 0.5 * fract(floor(f) * 0.618 + seed); return x < 0.045 ? 1.0 : (x < sin(3.1416 * min(1.0, y * 0.9 + 0.12)) * 0.95 ? 0.28 - n : -1.0); }
  if (kind > 5.5 && kind < 6.5) { float w = sin(3.1416 * pow(clamp(y * 0.94 + 0.05, 0.0, 1.0), 0.72)), f = y * 30.0 - x * 5.0, n = abs(fract(f) - 0.5); dark = 0.8 + 0.4 * fract(floor(f) * 0.618); return x < 0.03 ? 1.0 : min(w - x, 0.40 - n - x * 0.16); }
  if (kind > 6.5 && kind < 7.5) { vein = 1.0; float w = sin(3.1416 * pow(clamp(y * 0.96 + 0.03, 0.0, 1.0), 0.85)); w *= 0.62 + 0.38 * cos(y * 25.0); return w - x; }
  if (kind > 9.5) { vein = 0.25; dark = 0.82 + 0.22 * y; return 1.0; }
  vein = kind < 1.5 || kind > 2.5 ? 1.0 : 0.3; return 1.0;
}`;
function stuff(leafy, lite) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: leafy ? 0.62 : 0.86, metalness: 0, side: leafy ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uLT: time, uLW: wind, uLN: night, uGlow: m.userData.glow });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aL; attribute vec2 aT; uniform float uLT; uniform vec3 uLW;\n#ifdef MIXED\nattribute vec3 aPet;\n#endif\nvarying vec4 vL; varying float vGl; varying vec3 vLp;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vL = aL; vGl = aT.y; vLp = position;
#ifdef MIXED
if (aL.z > 9.5) vColor.rgb = aPet;
#endif

      { vec3 at = vec3(0.0); 
      #ifdef USE_INSTANCING
        at = instanceMatrix[3].xyz; float sc = length(instanceMatrix[0].xyz);
      #else
        float sc = 1.0;
      #endif
      float w = length(uLW.xz), ph = dot(at.xz, vec2(0.31, 0.27)) - uLT * (0.9 + 0.12 * w), gust = 0.55 + 0.45 * sin(ph) + 0.22 * sin(ph * 2.7 + 1.3), high = position.y;
      vec3 push = vec3(uLW.x, 0.0, uLW.z) * 0.0042 * gust * aT.x * min(high, 3.0 + high * 0.15) ;
      #ifdef USE_INSTANCING
        push = (vec4(push, 0.0) * instanceMatrix).xyz / (sc * sc);
      #endif
      transformed += push; ${leafy ? 'transformed += normal * sin(uLT * (5.0 + 3.0 * aL.w) + aL.w * 40.0 + position.x * 3.0) * w * 0.0022 * aL.y * min(1.0, high + 0.3);' : ''} }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vL; varying float vGl; varying vec3 vLp; uniform float uLN; uniform vec3 uGlow; ${NOISE} ${leafy ? CUT : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${leafy ? `float vein, dark; float cut = leafCut(vL.xy, floor(vL.z + 0.5), vL.w, vein, dark); if (cut < 0.0) discard;
        float mid = exp(-abs(vL.x) * 26.0) * vein, side = vein * 0.5 * smoothstep(0.75, 1.0, sin((vL.y * 13.0 - abs(vL.x) * 5.0) * 6.2832)) * clamp(1.4 - fwidth(vL.y * 13.0) * 3.0, 0.0, 1.0); diffuseColor.rgb *= dark * (0.92 + 0.3 * mid + 0.12 * side) * (0.82 + 0.3 * ln(vLp * 9.0)); if (!gl_FrontFacing) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.33))), 0.18) * 1.12;`
        : `float kd = floor(vL.z + 0.5); if (kd > 0.5 && kd < 1.5) { vec3 b = vec3(vL.x * 9.0, vL.y * 2.2, vL.w * 7.0); float r = ln(b * vec3(3.0, 1.0, 1.0) + ln(b * 2.0) * 1.5), f = ln(vLp * 60.0); diffuseColor.rgb *= 0.5 + 0.62 * smoothstep(0.25, 0.7, r) + 0.18 * f; } else { diffuseColor.rgb *= 0.86 + 0.26 * ln(vLp * 40.0); if (kd > 3.5) { float rb = abs(fract(vL.x * 13.0) - 0.5) * 2.0; diffuseColor.rgb *= 0.55 + 0.6 * smoothstep(0.0, 0.7, rb); vec2 sp = vec2(rb, fract(vL.y * 16.0) - 0.5); if (length(vec2((1.0 - sp.x) * 1.3, sp.y)) < 0.28) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.75, 0.68, 0.5), 0.6); } }`}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uGlow * vGl * (0.12 + 0.9 * uLN);');
    if (leafy) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
        { float thru = pow(clamp(dot(-directionalLights[0].direction, geometryNormal), 0.0, 1.0), 0.8) * 0.5; reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * vec3(1.05, 1.2, 0.5) * thru * 0.32; }
      #endif`);
  };
  m.userData.glow = { value: new THREE.Color(0, 0, 0) }; m.customProgramCacheKey = () => 'living' + leafy + lite; return m;
}
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
// what a leaf goes to as it dries, and as it goes short
const DRY = new THREE.Color(0.32, 0.19, 0.08), WHITE = new THREE.Color(1, 1, 1), PALE = new THREE.Color(1.25, 1.12, 0.5);

export function createLivingArt(scene, { lite = false } = {}) {
  const all = new Map(), group = new THREE.Group(); scene.add(group); const beasts = createBeastArt(group, { lite, night });
  function made(L) {
    let woods = 0; for (const o of all.values()) if (o.L?.d.branches && o.L.d.stem.tall > 2) woods++;         // a wood shares out its leaves
    const s = plantShape(L.d, { seed: L.id * 13 + 5, lite: lite || L.d.many > 12, share: Math.max(0.35, Math.min(1, 4 / (1 + woods))) }), o = { s, g: -1, meshes: [], L, slow: 0 };
    for (const [k, part] of [['solid', s.solid], ['leaf', s.leaf]]) {
      if (!part.n) continue; const G = new THREE.BufferGeometry(), at = new THREE.BufferAttribute(new Float32Array(part.pos.length), 3).setUsage(THREE.DynamicDrawUsage); G.setAttribute('position', at); G.setAttribute('normal', new THREE.BufferAttribute(part.nor, 3)); G.setAttribute('color', new THREE.BufferAttribute(part.col, 3)); G.setAttribute('aL', new THREE.BufferAttribute(part.uv, 4)); G.setAttribute('aT', new THREE.BufferAttribute(part.t, 2)); G.setIndex(new THREE.BufferAttribute(part.n > 65535 ? part.idx : new Uint16Array(part.idx), 1));
      const m = stuff(k === 'leaf', lite); if (L.d.glow) m.userData.glow.value.set(L.d.glow); const I = new THREE.InstancedMesh(G, m, L.d.many); I.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(L.d.many * 3).fill(1), 3); if (k === 'leaf' && L.d.flowers?.mix) { const cs = [L.d.flowers.color, ...L.d.flowers.mix].map((c) => new THREE.Color(c)), a = new Float32Array(L.d.many * 3); for (let i = 0; i < L.d.many; i++) cs[i % cs.length].toArray(a, i * 3); G.setAttribute('aPet', new THREE.InstancedBufferAttribute(a, 3)); m.defines = { ...(m.defines || {}), MIXED: '' }; } I.count = 0; I.frustumCulled = true; group.add(I); o.meshes.push({ I, part, at, leaf: k === 'leaf' });
    }
    return o;
  }
  function plant(o, dt) {
    const L = o.L, g = grown(L), wilt = L.wilt || 0, tree = L.d.stem.tall > 2, full = 1 - Math.min(1, Math.max(0, wilt - (tree ? 0.3 : 0.8)) / (tree ? 0.4 : 0.2)) * (tree ? 0.96 : 0.5);
    o.slow -= dt; const due = o.g < 0 || L.fresh || (Math.abs(g - o.g) > 0.0004 && o.slow <= 0) || (full !== o.full && o.slow <= 0);
    if (due) { o.slow = g < 0.35 ? 0.05 : 0.12; o.g = g; o.full = full; L.fresh = false; for (const m of o.meshes) { grownTo(m.part, g, m.at.array, { full: m.leaf ? full : 1, tall: tree ? 1 : 1 - 0.45 * wilt }); m.at.needsUpdate = true; } }
    if (due || (o.tint = (o.tint || 0) - dt) <= 0) {
      o.tint = 0.6; for (const { I, leaf } of o.meshes) {
        L.list.forEach((q, i) => { const v = 0.45 + 0.55 * Math.min(1, q.v * 1.15), k = q.size * (1 - 0.8 * (q.cut || 0)) * v * (g < 0.9 ? 1 - q.lag * (1 - g) * 3 : 1) * (q.up === undefined ? 1 : 0.12 + 0.88 * q.up); q.k ??= k; q.k += (k - q.k) * (due ? 0.3 : 0.5); Q.setFromAxisAngle(UP, q.turn); M4.compose(P.set(q.x, q.y - 0.01, q.z), Q, S.setScalar(q.k)); I.setMatrixAt(i, M4); C.copy(WHITE); if (leaf) C.lerp(PALE, Math.min(0.75, Math.max(0, 0.7 - q.v) * 1.1)); if (q.dry > 0.1 && !tree) C.lerp(DRY, q.dry * 0.45); if (wilt) C.lerp(DRY, wilt * (leaf ? 0.9 : tree ? 0.4 : 0.85)); I.setColorAt(i, C); });
        I.count = L.list.length; I.instanceMatrix.needsUpdate = I.instanceColor.needsUpdate = true; if (I.boundingSphere || due) { I.computeBoundingSphere(); if (due) { I.geometry.computeBoundingSphere(); I.computeBoundingSphere(); } }
      }
    }
  }
  // where there is no soil, each stands in a bed of its own: a low mound of earth
  function bedOf(L) {
    const f = L.d, r = f.many > 1 ? f.over + 0.5 : Math.max(0.35, Math.min(2.6, f.stem.r * 5 + f.stem.tall * 0.09)), n = 40, k = 9, pos = [0, 0, 0], col = [], idx = [], nor = []; const c = f.many > 1 ? L.list.reduce((a, q) => [a[0] + q.x / L.list.length, a[1] + q.z / L.list.length], [0, 0]) : [L.list[0].x, L.list[0].z], high = Math.min(0.3, 0.08 + r * 0.07);
    pos.length = 0; for (let i = 0; i <= k; i++) for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2, u = i / k, e = r * (1 + 0.1 * Math.sin(a * 3 + L.id) + 0.05 * Math.sin(a * 7 + 1)), y = high * (1 - u ** 2.6) + 0.02 * Math.sin(a * 11 + i * 2.3) * u * (1 - u) * 3 - (i === k ? 0.06 : 0); pos.push(Math.cos(a) * e * u, y, Math.sin(a) * e * u); const t = 0.75 + 0.5 * Math.abs(Math.sin(a * 17 + i * 5.1) * Math.sin(a * 5 - i * 3.7)); col.push(0.075 * t, 0.046 * t, 0.026 * t); }
    for (let i = 0; i < k; i++) for (let j = 0; j < n; j++) { const p = i * n + j, q = i * n + (j + 1) % n; idx.push(p, q, p + n, q, q + n, p + n); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G.setIndex(idx); G.computeVertexNormals(); const m = new THREE.Mesh(G, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); m.position.set(c[0], 0, c[1]); return { m, c, high, r };
  }
  return {
    scene, group,
    update(T, { dt = 0, wind: w = [0, 0, 0], night: n = 0, eye = null } = {}) {
      time.value += dt; wind.value.set(...w); night.value = n; const seen = new Set();
      for (const L of T.list) { seen.add(L.id); let o = all.get(L.id); if (L.kind === 'plant') { if (!o) { all.set(L.id, o = made(L)); if (T.bed) { o.bed = bedOf(L); group.add(o.bed.m); for (const q of L.list) { const u = Math.min(1, Math.hypot(q.x - o.bed.c[0], q.z - o.bed.c[1]) / o.bed.r); q.y = o.bed.high * (1 - u ** 2.6); } } } if (o.bed) o.bed.m.position.set(...((c) => [c[0], 0, c[1]])(L.d.many > 1 ? L.list.reduce((a, q) => [a[0] + q.x / L.list.length, a[1] + q.z / L.list.length], [0, 0]) : [L.list[0].x, L.list[0].z])); plant(o, dt); } else { if (!o) { all.set(L.id, o = beasts.made(L)); o.beast = true; } beasts.draw(o, L, dt, T.W.floor, T.W.g, eye); } }
      for (const [id, o] of all) if (!seen.has(id)) { this.drop(o); all.delete(id); }
    },
    drop(o) { if (o.beast) return beasts.drop(o); for (const { I } of o.meshes) { group.remove(I); I.geometry.dispose(); I.material.dispose(); I.dispose?.(); } if (o.bed) { group.remove(o.bed.m); o.bed.m.geometry.dispose(); o.bed.m.material.dispose(); } },
    shapes: all,
    dispose() { for (const o of all.values()) this.drop(o); all.clear(); scene.remove(group); },
  };
}
