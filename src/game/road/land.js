// land.js — THE LAND ALONG THE SEA ROAD: plan.js's ground in squares, finer by the water, and a picture of it from above by which the water
// knows how deep it is and what stands on its banks.
import * as THREE from 'three';
import { hazed } from './sky.js';
import { WAY, among, groundAt, noise } from './plan.js';

const SIDE = 240, REACH = 1050, mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, breath = () => new Promise((r) => setTimeout(r, 0));
const MIN = [Infinity, Infinity], MAX = [-Infinity, -Infinity]; for (const w of WAY) { MIN[0] = Math.min(MIN[0], w.x); MIN[1] = Math.min(MIN[1], w.z); MAX[0] = Math.max(MAX[0], w.x); MAX[1] = Math.max(MAX[1], w.z); }
export const BOX = [MIN[0] - 700, MIN[1] - 700, MAX[0] - MIN[0] + 1400, MAX[1] - MIN[1] + 1400];
const three = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
// the colours of the country by how far one has come: beach, what grows wild, dry hill, rock
const BEACH = [0.60, 0.50, 0.34], MUD = [0.155, 0.105, 0.062], FIELD = [0.115, 0.185, 0.045], MARSH = [0.10, 0.15, 0.045], SAND = [0.60, 0.44, 0.25], MAQUIS = [0.14, 0.17, 0.075], LIME = [0.60, 0.545, 0.42];

function square(ci, cj, d, lite) {
  const n = Math.max(3, Math.round(SIDE / (d < 190 ? (lite ? 10 : 6) : d < 420 ? 16 : 40))), x0 = ci * SIDE, z0 = cj * SIDE, list = among(x0 + SIDE / 2, z0 + SIDE / 2, SIDE * 0.71), m = n + 3, P = new Float32Array(m * m * 3), C = new Float32Array(m * m * 3), A = new Float32Array(m * m * 2), N = new Float32Array(m * m * 3), H = new Float32Array(m * m), st = SIDE / n;
  let high = -99; for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const k = j * m + i, x = x0 + (i - 1) * st, z = z0 + (j - 1) * st, g = groundAt(x, z, list); H[k] = g.h; high = Math.max(high, g.h); const south = smooth(6.3, 7.1, g.u), n1 = noise(x / 37, z / 37), dry = smooth(3.6, 4.4, g.u); let c = three(BEACH, MUD, south); const wild = three(MAQUIS, SAND, dry), rock = smooth(0.12, 0.7, g.up) * (0.45 + 0.5 * n1); c = g.h > 1 ? three(c, wild, smooth(1.0, 2.6, g.h + n1 - 0.5) * (south > 0.5 ? smooth(0.0, 0.16, g.up + (n1 - 0.5) * 0.1) : 1)) : c; c = three(c, g.u > 6.5 && g.u < 8.4 ? MARSH : g.u > 3.4 ? FIELD : three(FIELD, MAQUIS, 0.4), g.green * (0.75 + 0.35 * n1)); c = three(c, three(LIME, SAND, dry * 0.55), rock); if (g.h < 0.35) c = c.map((v) => v * mix(1, 0.55, smooth(0.35, -0.2, g.h))); C.set(c, k * 3); A[k * 2] = g.green; A[k * 2 + 1] = south; }
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const k = j * m + i, a = H[j * m + Math.max(0, i - 1)], b = H[j * m + Math.min(m - 1, i + 1)], c = H[Math.max(0, j - 1) * m + i], e = H[Math.min(m - 1, j + 1) * m + i], nx = a - b, nz = c - e, l = Math.hypot(nx, 2 * st, nz), rim = i === 0 || j === 0 || i === m - 1 || j === m - 1; N.set([nx / l, (2 * st) / l, nz / l], k * 3); P.set([x0 + Math.max(0, Math.min(n, i - 1)) * st, rim ? H[Math.max(1, Math.min(m - 2, j)) * m + Math.max(1, Math.min(m - 2, i))] - (st > 9 ? 9 : 3) : H[k], z0 + Math.max(0, Math.min(n, j - 1)) * st], k * 3); }
  const I = []; for (let j = 0; j + 1 < m; j++) for (let i = 0; i + 1 < m; i++) { const a = j * m + i, b = a + 1, c = a + m, e = c + 1; I.push(a, c, b, b, c, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aOf', new THREE.BufferAttribute(A, 2)); g.setIndex(I); g.computeBoundingSphere(); return { g, high };
}

export async function createLand({ scene, renderer, sky, lite, alive = () => true }) {
  const geos = [], group = new THREE.Group(); scene.add(group);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }); mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aOf; varying vec2 vOf; varying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOf = aOf; vAt = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vOf; varying vec3 vAt; float gh(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } float gn(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); return mix(mix(gh(i), gh(i + vec2(1, 0)), u.x), mix(gh(i + vec2(0, 1)), gh(i + vec2(1, 1)), u.x), u.y); }`).replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 p = vAt.xz; float px = length(fwidth(p)), a = 1.0 - smoothstep(0.05, 0.35, px), b = 1.0 - smoothstep(0.4, 3.0, px), g = smoothstep(0.35, 0.65, vOf.x + (gn(p / 5.0) - 0.5) * 0.3); vec3 c = diffuseColor.rgb;
        c *= 0.78 + 0.26 * gn(p / 23.0) + 0.2 * (gn(p / 2.7) - 0.5) * b + 0.32 * (gn(p * 6.0) - 0.5) * a + 0.05;
        // fields: small plots with a ditch round each, some in young corn, some cut, some flooded and black
        vec2 q = mat2(0.94, 0.34, -0.34, 0.94) * p / vec2(13.0, 31.0); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = (0.5 - abs(fract(q) - 0.5)) * vec2(13.0, 31.0); float h = gh(floor(q)), ditch = (1.0 - smoothstep(0.25, 0.7 + px, min(f.x, f.y))) * b, plots = g * vOf.y; vec3 crop = h < 0.5 ? vec3(0.115, 0.205, 0.040) : h < 0.75 ? vec3(0.165, 0.200, 0.055) : h < 0.9 ? vec3(0.080, 0.056, 0.034) : vec3(0.30, 0.25, 0.10); float rows = 0.5 + 0.5 * sin(dot(p, vec2(0.94, 0.34)) * 7.0);
        c = mix(c, crop * (0.75 + 0.35 * gn(p / 1.7)) * mix(1.0, 0.8 + 0.3 * rows, a), plots * 0.8); c = mix(c, vec3(0.045, 0.036, 0.024), ditch * plots * 0.8);
        // stone shows its beds where the land is steep
        float steep = 1.0 - normalize(vNormal2).y, bed = gn(vec2(vAt.y * 0.55 + gn(p / 19.0) * 3.0, gn(p / 60.0) * 4.0)); c = mix(c, c * (0.62 + 0.75 * bed), smoothstep(0.10, 0.36, steep)); diffuseColor.rgb = c; }`).replace('varying vec2 vOf;', 'varying vec2 vOf; varying vec3 vNormal2;');
    s.vertexShader = s.vertexShader.replace('varying vec2 vOf;', 'varying vec2 vOf; varying vec3 vNormal2;').replace('vOf = aOf;', 'vOf = aOf; vNormal2 = normal;');
  }; mat.customProgramCacheKey = () => 'road-land';
  hazed(mat, sky.U);
  const want = []; for (let i = Math.floor((MIN[0] - REACH) / SIDE); i * SIDE < MAX[0] + REACH; i++) for (let j = Math.floor((MIN[1] - REACH) / SIDE); j * SIDE < MAX[1] + REACH; j++) { const x = (i + 0.5) * SIDE, z = (j + 0.5) * SIDE; let d = Infinity; for (let k = 0; k < WAY.length; k += 6) d = Math.min(d, Math.hypot(WAY[k].x - x, WAY[k].z - z)); if (d < REACH) want.push([i, j, d]); }
  let t = performance.now(); for (const [i, j, d] of want) { const { g, high } = square(i, j, d, lite); if (high < -2.5) { g.dispose(); continue; } const o = new THREE.Mesh(g, mat); o.receiveShadow = d < 260; o.matrixAutoUpdate = false; o.userData.road = true; geos.push(g); group.add(o); if (performance.now() - t > 14) { await breath(); if (!alive()) { stop(); return null; } t = performance.now(); } }
  // seen from above, for the water
  const h = lite ? 1024 : 2048, map = new THREE.WebGLRenderTarget(Math.round(h * BOX[2] / BOX[3]), h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true });
  { const m = new THREE.ShaderMaterial({ vertexShader: `attribute vec2 aOf; varying vec3 v; void main() { v = vec3(position.y, aOf.y, aOf.x); gl_Position = vec4((position.x - ${BOX[0].toFixed(2)}) / ${BOX[2].toFixed(2)} * 2.0 - 1.0, (position.z - ${BOX[1].toFixed(2)}) / ${BOX[3].toFixed(2)} * 2.0 - 1.0, 0.5 - position.y * 0.0005, 1.0); }`, fragmentShader: 'varying vec3 v; void main() { gl_FragColor = vec4(v, 1.0); }', side: THREE.DoubleSide }), s = new THREE.Scene(), cam = new THREE.Camera(), was = renderer.getRenderTarget(), auto = renderer.autoClear, shade = renderer.shadowMap.autoUpdate, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(); for (const g of geos) { const o = new THREE.Mesh(g, m); o.frustumCulled = false; s.add(o); }
    s.background = null; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(map); renderer.setClearColor(new THREE.Color(0, 0, 0), 1); renderer.clear(); { const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.9, 1.0); }', fragmentShader: 'void main() { gl_FragColor = vec4(-9.0, 0.0, 0.0, 1.0); }' })), b = new THREE.Scene(); q.frustumCulled = false; b.add(q); renderer.render(b, cam); q.geometry.dispose(); q.material.dispose(); } renderer.autoClear = false; renderer.render(s, cam); renderer.autoClear = auto; renderer.setRenderTarget(was); renderer.setClearColor(cc, ca); renderer.shadowMap.autoUpdate = shade; m.dispose(); }
  function stop() { scene.remove(group); for (const g of geos) g.dispose(); mat.dispose(); }
  return { group, map, count: () => geos.reduce((a, g) => a + g.index.count / 3, 0), dispose() { stop(); map.dispose(); } };
}
