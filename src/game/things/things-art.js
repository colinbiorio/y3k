// things-art.js — WHAT IS BUILT, DRAWN (things.js). Every piece as it is made: a pole of wood a log in its bark, its rings
// at the ends; a beam of it sawn, the grain along its length; stone broken, brick in its courses, iron rusting a little.
// Nothing is a picture: each stuff is a few lines of arithmetic over the piece's own shape, so the grain goes through a
// piece and not round it. What stands in the water is dark with it.
import * as THREE from 'three';
import { createRoom } from './room-light.js';
import { GROW } from './things.js';
import { gives } from './bend.js';
import { createFireArt } from './fire-art.js';
import { createRopeArt } from './rope-art.js';
import { createFieldArt } from './field-art.js';
import { createStreamArt } from './stream-art.js';
import { add, mv, sub } from './hull.js';
import { MATTER } from '../../build.mjs';

const lin = (h) => new THREE.Color(h);
// [its colour, a second in it, rough, metal, how fine its marks are]
const TONES = {
  pine: ['#c99a5f', '#8f5f30', 0.78, 0, 1], oak: ['#a77945', '#6b4522', 0.75, 0, 1], walnut: ['#6d4629', '#3b2314', 0.68, 0, 1], birch: ['#d9bd8c', '#a67f4c', 0.74, 0, 1], driftwood: ['#a79c8b', '#6d655a', 0.92, 0, 1.2], balsa: ['#e3cda3', '#c4a670', 0.85, 0, 1],
  bamboo: ['#b9a45a', '#7e7434', 0.5, 0, 1], cork: ['#b98a5a', '#6d4526', 0.95, 0, 1], thatch: ['#b99a55', '#6e5527', 0.98, 0, 1], rope: ['#b89a68', '#6f5836', 0.96, 0, 2.2], leather: ['#7d4a28', '#4b2a16', 0.62, 0, 1], canvas: ['#d8cdb4', '#b3a688', 0.94, 0, 1],
  granite: ['#8f8a86', '#4b4846', 0.88, 0, 1], limestone: ['#cfc3a6', '#a3967a', 0.93, 0, 1], sandstone: ['#c99f6d', '#9a6e43', 0.95, 0, 1], basalt: ['#4a4a4e', '#2a2a2e', 0.86, 0, 1], marble: ['#ebe7e0', '#8d8b90', 0.28, 0, 1], brick: ['#9c4a33', '#6b2d20', 0.94, 0, 1], concrete: ['#a6a49e', '#7b7973', 0.94, 0, 1.4], clay: ['#a5694a', '#7c4a33', 0.9, 0, 1],
  glass: ['#dcefee', '#bfe0de', 0.04, 0, 1], ice: ['#cfe8f3', '#93bfd6', 0.12, 0, 1], snow: ['#f3f7fb', '#d5e0ea', 0.95, 0, 1],
  iron: ['#6b6764', '#7a3f22', 0.62, 0.85, 1], steel: ['#a9adb2', '#80858b', 0.34, 1, 1], copper: ['#c5764c', '#4f8f7a', 0.38, 1, 1], bronze: ['#a8793f', '#5c5a34', 0.38, 1, 1], gold: ['#e9b949', '#c98f2b', 0.22, 1, 1], silver: ['#dadcde', '#a3a5a8', 0.24, 1, 1], aluminium: ['#c4c8cb', '#9da1a5', 0.4, 1, 1], lead: ['#6d7078', '#4c4f56', 0.66, 0.8, 1],
  rubber: ['#2b2a2a', '#1b1a1a', 0.86, 0, 1], plastic: ['#d6d9da', '#b9bdbf', 0.42, 0, 1], wax: ['#e8d9b0', '#cdb987', 0.45, 0, 1],
};
const KIND = { wood: 1, cane: 2, stone: 3, marble: 4, brick: 5, metal: 6, straw: 7, cloth: 8, cork: 9, hide: 9, clay: 9, ice: 10, glass: 10, rubber: 11 };

const NOISE = /* glsl */ `
float th(vec3 p) { p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float tn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(th(i), th(i + vec3(1,0,0)), f.x), mix(th(i + vec3(0,1,0)), th(i + vec3(1,1,0)), f.x), f.y), mix(mix(th(i + vec3(0,0,1)), th(i + vec3(1,0,1)), f.x), mix(th(i + vec3(0,1,1)), th(i + vec3(1,1,1)), f.x), f.y), f.z); }
float tf(vec3 p) { return tn(p) * 0.5 + tn(p * 2.03 + 7.1) * 0.27 + tn(p * 4.1 + 3.7) * 0.15 + tn(p * 8.3) * 0.08; }`;
// what a stuff looks like at a place in the piece: g (metres, its grain along y), s its own number, k: 0 sawn, 1 bark, 2 an end
const LOOK = /* glsl */ `
vec3 stuff(vec3 g, float s, float k, vec3 a, vec3 b, out float up, out float ro) {
  vec3 q = g + s * 13.7; up = 0.0; ro = 0.0;
#if KIND == 1
  float bend = tn(vec3(q.xz * 3.0, q.y * 0.6)) * 0.03, r = length(g.xz + vec2(s * 0.21 - 0.1, s * 0.13 - 0.06) * (k > 0.5 ? 0.12 : 1.0)) + bend, ring = 0.5 + 0.5 * sin(r * 520.0 + tn(q * vec3(9.0, 0.7, 9.0)) * 5.0), fibre = tn(vec3(q.xz * 260.0, q.y * 7.0));
  float t = 0.18 + 0.5 * pow(ring, 2.2) * (k > 1.5 ? 1.0 : 0.62) + 0.34 * fibre * (k > 1.5 ? 0.35 : 1.0); vec3 c = mix(a, b, clamp(t, 0.0, 1.0));
  up = -0.0009 * ring - 0.0011 * fibre; ro = 0.1 * ring;
  if (k > 1.5) { float ang = atan(g.z, g.x), crack = smoothstep(0.93, 1.0, tn(vec3(ang * 5.0 + s, 0.0, r * 7.0))); c *= 1.0 - 0.5 * crack; c = mix(c, a * 0.62, 0.25); up -= crack * 0.004; }
  else if (k < 0.5) { vec2 at = vec2(q.y * 1.3, dot(q.xz, vec2(6.0, 5.0))), cell = floor(at); float h = th(vec3(cell, s)); vec2 d = (fract(at) - 0.5 - (vec2(h, fract(h * 7.0)) - 0.5) * 0.5) * vec2(1.0 / 1.3, 1.0 / 7.8); float kn = step(0.74, h) * smoothstep(0.017, 0.006, length(d)); c = mix(c, b * 0.55, kn * 0.85); }
  else { float ang = atan(g.z, g.x), rr = max(0.05, length(g.xz)); vec3 w = vec3(ang * rr * 26.0, q.y * 5.5, s * 9.0); float pl = tf(w + tn(w * 0.7) * 1.7), fur = smoothstep(0.34, 0.66, pl); c = mix(b * 0.34, mix(b * 0.62, vec3(0.16, 0.12, 0.09), 0.4), fur) * (0.75 + 0.5 * tn(q * 40.0)); up = fur * 0.012 + tn(q * vec3(90.0, 40.0, 90.0)) * 0.0025; ro = 0.18; }
  return c;
#elif KIND == 2
  float n = fract(q.y / 0.34), node = exp(-pow((n - 0.5) * 22.0, 2.0)), f = tn(vec3(q.xz * 180.0, q.y * 4.0)); up = node * 0.004 - f * 0.0004; vec3 c = mix(a, b, 0.25 * f + 0.55 * node + 0.3 * tn(q * vec3(4.0, 1.5, 4.0))); if (k > 1.5) c = mix(vec3(0.05, 0.04, 0.02), c, smoothstep(0.55, 0.75, length(g.xz) * 14.0)); return c;
#elif KIND == 3
  float big = tf(q * 5.0), fine = tn(q * 130.0), sp = tn(q * 60.0 + 9.0); vec3 c = mix(a, b, smoothstep(0.35, 0.8, big) * 0.55); c = mix(c, a * 1.25, smoothstep(0.7, 0.85, fine) * 0.5); c = mix(c, b * 0.6, smoothstep(0.72, 0.84, sp) * 0.6); up = tf(q * 9.0) * 0.02 + tf(q * 34.0) * 0.005 + fine * 0.0012; return c * (0.8 + 0.4 * tf(q * 14.0));
#elif KIND == 4
  float w = tf(q * 2.3) * 5.0, v = pow(1.0 - abs(sin((q.x + q.y * 0.7 + q.z * 0.4) * 3.4 + w)), 9.0), v2 = pow(1.0 - abs(sin((q.x - q.z) * 7.0 + w * 1.7)), 16.0); return mix(a, b, v * 0.6 + v2 * 0.3) * (0.95 + 0.08 * tn(q * 9.0));
#elif KIND == 5
  vec3 n = abs(vNl); vec2 uv = n.y > 0.7 ? g.xz : vec2(n.x > n.z ? g.z : g.x, g.y); float row = floor(uv.y / 0.075); uv.x += mod(row, 2.0) * 0.1125; vec2 f = vec2(mod(uv.x, 0.225), mod(uv.y, 0.075)), e = min(f, vec2(0.225, 0.075) - f); float pv = n.y > 0.7 ? fwidth(g.x) + fwidth(g.z) : fwidth(g.y), ph = fwidth(g.x) + fwidth(g.z), far = smoothstep(0.018, 0.045, pv), wob = (tn(q * 90.0) - 0.5) * 0.004, away = max(far, smoothstep(0.06, 0.14, ph));
  float m = mix(smoothstep(0.003, 0.008 + pv, e.y + wob), 0.86, far) * mix(smoothstep(0.003, 0.008 + ph, e.x + wob), 0.95, smoothstep(0.06, 0.14, ph)), id = th(vec3(floor(uv.x / 0.225), row, s));
  up = m * 0.006 + tf(q * 60.0) * 0.003; return mix(vec3(0.42, 0.39, 0.34) * (0.8 + 0.3 * tn(q * 80.0)), mix(a, b, mix(id, 0.5, away) * 0.8) * (0.75 + 0.45 * tf(q * 30.0)), m);
#elif KIND == 6
  float w = tf(q * 6.0), old = smoothstep(0.5, 0.72, w) * RUST; up = tf(q * 40.0) * 0.0009 * (1.0 + 5.0 * RUST) + old * 0.0012 * tn(q * 160.0); ro = (w - 0.5) * 0.3 + old * 0.35; gMetal = 1.0 - old * 0.9; return mix(a * (0.88 + 0.2 * tn(q * 18.0)), b * (0.7 + 0.6 * tn(q * 70.0)), old);
#elif KIND == 7
  float f = tn(vec3(q.xz * 150.0, q.y * 6.0)), h = tn(vec3(q.xz * 420.0, q.y * 11.0)); up = f * 0.012 + h * 0.004; vec3 c = mix(b * 0.55, a, f * 0.7 + h * 0.4);
  #ifdef TWIST
  float tw = sin((atan(g.z, g.x) * 3.0 + g.y * 150.0)); up += tw * 0.004; c *= 0.72 + 0.35 * tw;
  #endif
  return c;
#elif KIND == 8
  vec2 uv = abs(vNl.y) > 0.6 ? g.xz : abs(vNl.x) > abs(vNl.z) ? g.zy : g.xy; float w = 0.5 + 0.25 * (sin(uv.x * 1900.0) + sin(uv.y * 1900.0)), fade = clamp(1.0 - fwidth(uv.x * 1900.0) * 0.4, 0.0, 1.0); up = w * 0.0006 * fade + tf(q * 7.0) * 0.006; return mix(a, b, (w - 0.5) * fade * 0.7 + tf(q * 3.0) * 0.5);
#elif KIND == 9
  float f = tf(q * 26.0), d = smoothstep(0.62, 0.78, tn(q * 95.0)); up = f * 0.004 - d * 0.0015; return mix(a, b, f * 0.6 + d * 0.45);
#elif KIND == 10
  float f = tf(q * 5.0); up = f * 0.002; return mix(a, b, f * 0.6);
#else
  up = tf(q * 50.0) * 0.0009; return mix(a, b, tf(q * 5.0) * 0.6);
#endif
}`;
const mats = new Map(), SEA = { value: -1e6 }, CLOCK = { value: 0 }, uses = { n: 0 };
// the light of the sky in the house they are at (room-light.js), as every piece near it is lit: cells of air, the middle of a wall being none
const ROOM = { uRoom: { value: null }, uRoomA: { value: new THREE.Vector4() }, uRoomB: { value: new THREE.Vector4() } };
const SKYLIT = `uniform highp sampler3D uRoom; uniform vec4 uRoomA, uRoomB; varying vec3 vRoom;
float skyHere(vec3 n) { if (uRoomB.w < 0.5) return 1.0; vec3 q = (vRoom + n * uRoomA.w * 0.95 - uRoomA.xyz) / uRoomB.xyz, e = min(q, 1.0 - q); if (min(e.x, min(e.y, e.z)) < 0.0) return 1.0; vec2 s = texture(uRoom, q).rg; return s.g < 0.02 ? 0.05 : max(0.045, s.r / s.g); }`;
function matOf(of) {
  let m = mats.get(of); if (m) return m;
  const [a, b, rough, metal, fine] = TONES[of], look = MATTER[of].look, kind = KIND[look], clear = look === 'glass' || of === 'ice';
  m = clear ? new THREE.MeshPhysicalMaterial({ roughness: rough, metalness: 0, transparent: true, opacity: of === 'ice' ? 0.72 : 0.26, envMapIntensity: 1.2, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide, depthWrite: of === 'ice' }) : new THREE.MeshStandardMaterial({ roughness: rough, metalness: metal, envMapIntensity: metal ? 1 : 0.55 });
  const rust = { iron: '1.0', copper: '0.45', bronze: '0.35', lead: '0.3' }[of] || '0.0', head = `#define KIND ${kind}\n#define RUST ${rust}\n${of === 'rope' ? '#define TWIST\n' : ''}${MATTER[of].burn ? '#define BURNS\n' : ''}`;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, ROOM, { uA: { value: lin(a) }, uB: { value: lin(b) }, uFine: { value: fine }, uSea: SEA, uTime: CLOCK });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aG; attribute vec3 aN; attribute vec2 aS; attribute vec2 aC; varying vec2 vC; varying vec3 vG; varying vec3 vNl; varying vec2 vS; varying float vY; varying vec3 vRoom;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = aG; vNl = aN; vS = aS; vC = aC; vRoom = (modelMatrix * vec4(transformed, 1.0)).xyz; vY = vRoom.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${head}varying vec3 vG; varying vec3 vNl; varying vec2 vS; varying vec2 vC; varying float vY; uniform vec3 uA, uB; uniform float uFine, uSea; uniform float uTime; float gMetal = 1.0; float tUp, tRo, tWet, tEmber = 0.0;\n${SKYLIT}\n${NOISE}\n${LOOK}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ntWet = smoothstep(0.06, -0.02, vY - uSea); diffuseColor.rgb = stuff(vG * uFine, vS.x, vS.y, uA, uB, tUp, tRo) * mix(1.0, 0.5, tWet * float(RUST < 0.01));\n#ifdef BURNS\nif (vC.x > 0.001) { float cr = tf(vG * 19.0 + vS.x * 9.0), k = smoothstep(0.0, 0.55, vC.x * 1.5 + (cr - 0.5) * 0.5), al = smoothstep(0.42, 0.5, abs(fract(vG.y * 26.0 + cr * 1.3) - 0.5)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.018, 0.016, 0.015) * (0.7 + 0.8 * cr) + vec3(0.16) * smoothstep(0.62, 0.8, cr) * smoothstep(0.5, 0.9, vC.x), k); tUp -= al * 0.004 * k; tRo += 0.2 * k; float br = tf(vG * 7.0 + vS.x * 5.0 + vec3(0.0, uTime * 0.12, uTime * 0.05)); tEmber = vC.y * k * (0.1 + 0.9 * smoothstep(0.45, 0.75, br)) * (0.25 + 0.75 * al * smoothstep(0.3, 0.6, cr)); }\n#endif')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += mix(vec3(0.7, 0.05, 0.004), vec3(1.0, 0.24, 0.03), tEmber) * tEmber * 0.95;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + tRo - 0.4 * tWet, 0.04, 1.0);')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n{ float sk = skyHere(inverseTransformDirection(geometryNormal, viewMatrix)); reflectedLight.indirectDiffuse *= sk; reflectedLight.indirectSpecular *= sk; }')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= gMetal;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 px = dFdx(vViewPosition), py = dFdy(vViewPosition), n = normal; vec3 r1 = cross(-py, n), r2 = cross(n, -px); float det = dot(-px, r1); vec2 d = vec2(dFdx(tUp), dFdy(tUp)); d *= min(1.0, 1.2 / (1e-6 + length(d) / (1e-6 + length(px) + length(py)))) ; vec3 g = sign(det) * (d.x * r1 + d.y * r2); normal = normalize(abs(det) * n - g); }`);
  };
  m.customProgramCacheKey = () => 'thing' + kind + rust + !!MATTER[of].burn + (of === 'rope') + clear;
  mats.set(of, m); return m;
}

// ---- a piece's own shape: finer than the solid it is to the world, and a little uneven, as such things are
const rnd = (s) => { const x = Math.sin(s * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
function poleOf(r0, r1, l, rough) {
  const N = 26, M = Math.max(1, Math.min(10, Math.round(l / 0.35))), p = [], n = [], k = [], idx = [], s = rough.s, R = (a, t) => { const r = r0 + (r1 - r0) * t; return r * (1 + rough.k * (Math.sin(a * 2 + s * 9 + t * 3) * 0.5 + Math.sin(a * 3 - s * 5 + t * 5.3) * 0.5)); };
  const bev = Math.min(0.012, Math.max(r0, r1) * 0.12, l * 0.1), slope = (r0 - r1) / l;
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const a = i / N * 2 * Math.PI, t = j / M, r = R(a, t), y = (t - 0.5) * (l - 2 * bev), q = 1 / Math.hypot(1, slope); p.push(Math.cos(a) * r, y, Math.sin(a) * r); n.push(Math.cos(a) * q, slope * q, Math.sin(a) * q); k.push(rough.bark ? 1 : 0); }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  for (const [t, up] of [[0, -1], [1, 1]]) {
    if ((t ? r1 : r0) < 0.004) continue; const y = up * l / 2, at = p.length / 3;
    for (let i = 0; i <= N; i++) { const a = i / N * 2 * Math.PI, r = R(a, t), c = Math.max(0, r - bev); p.push(Math.cos(a) * r, y - up * bev, Math.sin(a) * r, Math.cos(a) * c, y, Math.sin(a) * c, Math.cos(a) * c, y, Math.sin(a) * c); const h = Math.SQRT1_2; n.push(Math.cos(a) * h, up * h, Math.sin(a) * h, Math.cos(a) * h, up * h, Math.sin(a) * h, 0, up, 0); k.push(2, 2, 2); }
    const mid = p.length / 3; p.push(0, y, 0); n.push(0, up, 0); k.push(2);
    for (let i = 0; i < N; i++) { const a = at + i * 3, b = a + 3; if (up > 0) idx.push(a, a + 1, b, b, a + 1, b + 1, a + 2, mid, b + 2); else idx.push(a, b, a + 1, b, b + 1, a + 1, a + 2, b + 2, mid); }
  }
  return { p, n, k, idx };
}
function ballOf(r, rough) { const g = new THREE.IcosahedronGeometry(r, 4), P = g.attributes.position, p = [], n = [], k = [], idx = []; for (let i = 0; i < P.count; i++) { const v = [P.getX(i) / r, P.getY(i) / r, P.getZ(i) / r], b = 1 + rough.k * (Math.sin(v[0] * 5 + rough.s * 7) + Math.sin(v[1] * 4.3 - rough.s * 3) + Math.sin(v[2] * 6.1)) / 3; p.push(v[0] * r * b, v[1] * r * b, v[2] * r * b); n.push(...v); k.push(0); idx.push(i); } g.dispose(); return { p, n, k, idx }; }
// a flat-faced one: each face drawn in a little from its edges, and the edges and corners closed between them
function flatOf(hull, bevel, grain) {
  const p = [], n = [], k = [], idx = [], at = new Map(), put = (v, m, e) => { p.push(...v); n.push(...m); k.push(e); return p.length / 3 - 1; };
  hull.faces.forEach((f, fi) => {
    const c = f.i.reduce((s, i) => s.map((x, q) => x + hull.verts[i][q] / f.i.length), [0, 0, 0]), end = grain && Math.abs(f.n[1]) > 0.9 ? 2 : 0;
    const ids = f.i.map((i) => { const v = hull.verts[i], d = v.map((x, q) => c[q] - x), l = Math.hypot(...d) || 1, b = Math.min(bevel * 1.5, l * 0.3); const id = put(v.map((x, q) => x + d[q] / l * b), f.n, end); at.set(fi + ':' + i, id); return id; });
    for (let q = 1; q + 1 < ids.length; q++) idx.push(ids[0], ids[q], ids[q + 1]);
  });
  const dup = (id, m) => put([p[id * 3], p[id * 3 + 1], p[id * 3 + 2]], m, k[id]), unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
  hull.faces.forEach((f, fi) => f.i.forEach((a, q) => {
    const b = f.i[(q + 1) % f.i.length], g = hull.faces.findIndex((h, hi) => hi !== fi && h.i.includes(a) && h.i.includes(b)); if (g < fi) return;
    const m = unit(f.n.map((x, i) => x + hull.faces[g].n[i])), A = dup(at.get(fi + ':' + a), m), B = dup(at.get(fi + ':' + b), m), C = dup(at.get(g + ':' + b), m), D = dup(at.get(g + ':' + a), m); idx.push(A, D, B, B, D, C);
  }));
  hull.verts.forEach((v, i) => { const fs = hull.faces.map((f, fi) => fi).filter((fi) => hull.faces[fi].i.includes(i)); if (fs.length !== 3) return; const m = unit(v), ids = fs.map((fi) => dup(at.get(fi + ':' + i), m)), P = (q) => p.slice(ids[q] * 3, ids[q] * 3 + 3), a = P(0), b = P(1), c = P(2), u = b.map((x, q) => x - a[q]), w = c.map((x, q) => x - a[q]), cr = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; if (cr[0] * m[0] + cr[1] * m[1] + cr[2] * m[2] > 0) idx.push(...ids); else idx.push(ids[0], ids[2], ids[1]); });
  return { p, n, k, idx };
}
const BARKED = new Set(['pine', 'oak', 'birch', 'walnut']);
// a cog wheel: flat, its teeth cut square to its rim (gear.js says how many, and where the first stands)
function cogOf(r, l, { teeth: N, at: first }) {
  const p = [], n = [], k = [], idx = [], m = 2 * r / N, out = r + m * 0.8, root = Math.max(r * 0.6, r - m * 0.95), rim = []; for (let i = 0; i < N; i++) for (const [f, q] of [[-0.29, root], [-0.15, out], [0.15, out], [0.29, root]]) { const a = first + (i + f) * 2 * Math.PI / N; rim.push([Math.cos(a) * q, Math.sin(a) * q]); }
  rim.forEach((a, i) => { const b = rim[(i + 1) % rim.length], d = [b[1] - a[1], a[0] - b[0]], s = Math.hypot(...d) || 1, at = p.length / 3; for (const [v, y] of [[a, -l / 2], [a, l / 2], [b, -l / 2], [b, l / 2]]) { p.push(v[0], y, v[1]); n.push(d[0] / s, 0, d[1] / s); k.push(0); } idx.push(at, at + 1, at + 2, at + 2, at + 1, at + 3); });
  for (const up of [-1, 1]) { const at = p.length / 3; p.push(0, up * l / 2, 0); n.push(0, up, 0); k.push(2); for (const v of rim) { p.push(v[0], up * l / 2, v[1]); n.push(0, up, 0); k.push(2); } for (let i = 0; i < rim.length; i++) { const a = at + 1 + i, b = at + 1 + (i + 1) % rim.length; if (up > 0) idx.push(at, b, a); else idx.push(at, a, b); } }
  return { p, n, k, idx };
}
function shapeOf(x, seed) {
  const look = MATTER[x.of].look, stone = look === 'stone' || look === 'clay', rough = { s: seed, k: look === 'wood' ? 0.035 : stone ? 0.05 : look === 'straw' && x.of !== 'rope' ? 0.05 : 0, bark: look === 'wood' && BARKED.has(x.of) && x.thin >= 0.09 && x.form === 'pole' };
  let g; const h = x.hull;
  if (h.ball) g = ballOf(h.r, rough);
  else if (x.form === 'pole') { const l = Math.hypot(x.d.n[3] - x.d.n[0], x.d.n[4] - x.d.n[1], x.d.n[5] - x.d.n[2]); g = x.cog ? cogOf(x.d.n[6], l, x.cog) : poleOf(x.d.n[6], x.d.n[7], l, rough); const off = h.off?.[1] || 0; if (off) for (let i = 1; i < g.p.length; i += 3) g.p[i] -= off; }
  else g = flatOf(h, look === 'glass' ? 0.002 : stone || look === 'cork' ? Math.min(0.02, x.thin * 0.12) : Math.min(0.006, x.thin * 0.12), true);
  // the grain goes the long way of it (bricks are laid flat, however the wall runs)
  const ext = [0, 1, 2].map((q) => { let a = Infinity, b = -Infinity; for (let i = q; i < g.p.length; i += 3) { a = Math.min(a, g.p[i]); b = Math.max(b, g.p[i]); } return b - a; }), long = x.form === 'pole' || h.ball || look === 'brick' ? 1 : ext.indexOf(Math.max(...ext));
  const turn = (v) => (long === 1 ? v : long === 0 ? [v[1], v[0], v[2]] : [v[0], v[2], v[1]]);
  g.g = []; g.m = []; for (let i = 0; i < g.p.length; i += 3) { const n = turn(g.n.slice(i, i + 3)); g.g.push(...turn(g.p.slice(i, i + 3))); g.m.push(...n); if (x.form !== 'pole' && !h.ball) g.k[i / 3] = Math.abs(n[1]) > 0.9 ? 2 : 0; }
  return g;
}

export function createThingsArt(scene, { lite = false } = {}) {
  const drawn = new Map(), q = new THREE.Quaternion(), v = new THREE.Vector3(); uses.n += 1; let fire = null, water = null, ropes = null, land = null;
  let room = null, making = null, roomKey = '', roomT = 0;
  function make(b) {
    const group = new THREE.Group(), by = new Map(), rows = [], spans = [];
    b.parts.forEach((x, pi) => {
      let t = by.get(x.of); if (!t) by.set(x.of, t = { p: [], n: [], g: [], m: [], s: [], idx: [] });
      const s = shapeOf(x, rnd((x.i ?? pi) + 1)), at = t.p.length / 3; q.set(...x.q);
      for (let i = 0; i < s.p.length; i += 3) { v.set(s.p[i], s.p[i + 1], s.p[i + 2]).applyQuaternion(q); t.p.push(v.x + x.p[0], v.y + x.p[1], v.z + x.p[2]); v.set(s.n[i], s.n[i + 1], s.n[i + 2]).applyQuaternion(q); t.n.push(v.x, v.y, v.z); t.s.push(rnd((x.i ?? pi) * 3.7 + 2), s.k[i / 3]); }
      t.g.push(...s.g); t.m.push(...s.m); for (const i of s.idx) t.idx.push(i + at);
      rows.push([x.of, t.idx.length]); spans.push({ x, of: x.of, at, to: t.p.length / 3, key: '' });
    });
    for (const [of, t] of by) {
      const geo = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', t.p, 3], ['normal', t.n, 3], ['aG', t.g, 3], ['aN', t.m, 3], ['aS', t.s, 2], ['aC', new Float32Array(t.p.length / 3 * 2), 2]]) geo.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); geo.setIndex(t.idx);
      const m = new THREE.Mesh(geo, matOf(of)); const pane = MATTER[of].look === 'glass'; m.castShadow = !lite && !pane; if (pane) m.userData.isleShadow = false; m.receiveShadow = true; m.userData.of = of; m.userData.steps = rows.filter((r) => r[0] === of).map((r) => r[1]); if (MATTER[of].look === 'glass') m.renderOrder = 4; m.matrixAutoUpdate = false; group.add(m);
    }
    for (const p of spans) { p.m = group.children.find((m) => m.userData.of === p.of); p.base = p.m.geometry.attributes.position.array.slice(p.at * 3, p.to * 3); }
    group.matrixAutoUpdate = false; scene.add(group); return { group, spans, came: [...b.came] };
  }
  // a piece that is bent, or burnt thinner, is drawn so: each corner moved, only while it changes
  function reshape(d, b) {
    for (const s of d.spans) {
      const x = b.parts.find((p) => p.uid === s.x.uid); if (!x) continue; const S = x.slim, bend = S && S.big > 0.0008, key = `${Math.round((x.eaten || x.burnt) * 60)}${x.lit}${bend || x.off ? 1 : 0}`; if (key === s.key && !((bend || x.off) && b.swings)) continue; s.key = key;
      const P = s.m.geometry.attributes.position, N = s.m.geometry.attributes.normal, C = s.m.geometry.attributes.aC, k = x.thin / 2 * x.burnt, c = add(sub(b.came, d.came), x.p), glow = x.lit ? 1 : 0, black = x.lit ? Math.min(1, 0.3 + (x.eaten || 0) * 2.5) : Math.min(1, (x.eaten || x.burnt) * 2.5 + (x.heat > 0.6 ? 0.2 : 0));
      for (let i = s.at, j = 0; i < s.to; i++, j += 3) {
        let X = s.base[j] - N.getX(i) * k, Y = s.base[j + 1] - N.getY(i) * k, Z = s.base[j + 2] - N.getZ(i) * k; if (bend) { const g = gives(S, [X - c[0], Y - c[1], Z - c[2]]); X += g[0]; Y += g[1]; Z += g[2]; } else if (x.off) { X += x.off[0]; Y += x.off[1]; Z += x.off[2]; }
        P.setXYZ(i, X, Y, Z); C.setXY(i, black, glow);
      } P.needsUpdate = true; C.needsUpdate = true;
    }
  }
  // ---- the house they are at: the light of the sky in it, worked out again when something of it has moved, a few thousandths of a second a frame
  const walls = (T, at) => {
    let best = null, near = 14; for (const t of T.list) { if (t.t < GROW || t.design.pieces.length < 6) continue; const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], bs = T.bodies(t); if (!bs.some((b) => Math.hypot(b.p[0] - at[0], b.p[2] - at[2]) < b.r + 14)) continue; for (const b of bs) for (const o of b.at) for (let k = 0; k < 3; k++) { if (o.p[k] - o.r < lo[k] || o.p[k] + o.r > hi[k]) for (const v of o.v) { if (v[k] < lo[k]) lo[k] = v[k]; if (v[k] > hi[k]) hi[k] = v[k]; } }
      if (hi[1] - lo[1] < 1.7 || Math.min(hi[0] - lo[0], hi[2] - lo[2]) < 1.2 || Math.max(hi[0] - lo[0], hi[2] - lo[2]) > 24) continue; const d = Math.hypot(Math.max(0, lo[0] - at[0], at[0] - hi[0]), Math.max(0, lo[2] - at[2], at[2] - hi[2])); if (d < near) { near = d; best = { t, bs, lo, hi }; } }
    return best;
  };
  function light(T, at, dt) {
    if (!making && (roomT -= dt) < 0) {
      roomT = 0.4; const W = walls(T, at), key = W ? W.t.id + ':' + W.bs.map((b) => [...b.p.map((v) => Math.round(v * 20)), ...b.q.map((v) => Math.round(Math.abs(v) * 30))].join()).join(';') : '';
      if (key !== roomKey) { roomKey = key; if (!W) { room = null; ROOM.uRoomB.value.w = 0; } else making = createRoom(W.bs.flatMap((b) => b.at.map((o, i) => [o, b.parts[i].thin, b.parts[i].of]).filter((x) => MATTER[x[2]].look !== 'glass')), W.lo, W.hi); }
    }
    if (making?.step(lite ? 1.5 : 2.5)) {
      room = making; making = null; const [w, h, d] = room.dim, tex = new THREE.Data3DTexture(room.data, w, h, d); tex.format = THREE.RGFormat; tex.type = THREE.UnsignedByteType; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.unpackAlignment = 1; tex.needsUpdate = true;
      ROOM.uRoom.value?.dispose(); ROOM.uRoom.value = tex; ROOM.uRoomA.value.set(...room.min, room.cell); ROOM.uRoomB.value.set(w * room.cell, h * room.cell, d * room.cell, 1);
    }
  }
  const drop = (d) => { scene.remove(d.group); for (const m of d.group.children) m.geometry.dispose(); };
  return {
    scene,
    update(T, { sea = null, dt = 0, pale = false, eye = { x: 0, y: 2, z: 0 }, at = null } = {}) {
      if (at) light(T, at, dt);
      { const F = T.field, dug = F ? T.list.flatMap((t) => (t.dug || []).filter(Boolean)) : [], any = dug.length || F?.cells.size; if (any) land ||= createFieldArt(scene); if (land) { land.update(F, dug, T.physics.floor, { dt, eye, pale }); if (!any) { land.dispose(); land = null; } } }
      const flows = T.water?.list || []; if (flows.length) water ||= createStreamArt(scene, { lite }); if (water) { water.update(flows, dt, eye, { pale }); if (!flows.length) { water.dispose(); water = null; } }
      const cords = T.cords(); if (cords.length) ropes ||= createRopeArt(scene); if (ropes) { ropes.update(cords, dt, eye, { pale, wind: T.physics.wind, floor: T.physics.floor }); if (!cords.length) { ropes.dispose(); ropes = null; } }
      CLOCK.value += dt; const hot = T.flames(); if (hot.length) fire ||= createFireArt(scene, { lite }); if (fire && !fire.update(hot, dt, { pale }) && !hot.length) { fire.dispose(); fire = null; }
      SEA.value = sea ?? -1e6; const live = new Set(T.physics.bodies);
      for (const [b, d] of drawn) if (!live.has(b)) { drop(d); drawn.delete(b); }
      for (const b of live) {
        let d = drawn.get(b); if (!d) { d = make(b); drawn.set(b, d); }
        // (what lies as it lay is drawn as it was)
        const calm = b.asleep && !b.swings && d.whole && !b.parts.some((x) => x.lit || x.heat > 0); if (calm && d.calm && d.px === b.p[0] && d.pz === b.p[2] && d.py === b.p[1]) continue; d.calm = calm; [d.px, d.py, d.pz] = b.p;
        reshape(d, b); d.group.position.set(...add(b.p, mv(b.R, sub(d.came, b.came)))); d.group.quaternion.set(...b.q); d.group.updateMatrix();
        // put together piece by piece, when it is new
        const t = T.at(b.thing)?.t ?? 9; if (t < GROW || !d.whole) { d.whole = t >= GROW; for (const m of d.group.children) { const s = m.userData.steps, k = Math.min(s.length, Math.ceil(t / GROW * s.length)); m.geometry.setDrawRange(0, d.whole ? Infinity : k ? s[k - 1] : 0); } }
      }
    },
    fireLight: () => fire?.light || null, fireLights: () => fire?.lights || [],
    /** how much of the sky's light is at a place, 0..1 */
    skyAt: (p) => (room ? room.at(p) : 1),
    read: () => ({ ...(fire?.read() || {}), bodies: drawn.size, meshes: [...drawn.values()].reduce((n, d) => n + d.group.children.length, 0) }),
    dispose() { room = making = null; ROOM.uRoomB.value.w = 0; ROOM.uRoom.value?.dispose(); ROOM.uRoom.value = null; land?.dispose(); land = null; fire?.dispose(); fire = null; water?.dispose(); water = null; ropes?.dispose(); ropes = null; for (const d of drawn.values()) drop(d); drawn.clear(); if (!--uses.n) { for (const m of mats.values()) m.dispose(); mats.clear(); } },
  };
}
