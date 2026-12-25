// weather-art.js — THE WEATHER, DRAWN (three.js; weather.js says what it is). The clouds are a function in the sky's own shader
// (CLOUDS); rain and snow are streaks in a box round the eye; and a small map of what stands highest at each place round it says
// where a drop ends, so it is dry under a roof, and drops break on the roof, the ground and the water. Water that comes off an
// edge falls in strings, and what a hollow holds is a still sheet with the sky on it. Nothing is downloaded.
import * as THREE from 'three';

export const CLOUDS = /* glsl */ `
uniform float uVeil; uniform float uCloud; uniform float uCloudT; uniform float uFlash; uniform vec3 uCloudLit; uniform vec3 uCloudDark; uniform vec2 uCloudWay;
float ch(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float cn(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); return mix(mix(ch(i), ch(i + vec2(1, 0)), u.x), mix(ch(i + vec2(0, 1)), ch(i + vec2(1, 1)), u.x), u.y); }
vec4 cloudAt(vec3 d) {
  vec2 p = d.xz / (d.y + 0.14) * 1.25 + uCloudWay * uCloudT;
  float n = 0.5 * cn(p) + 0.25 * cn(p * 2.03 + 7.1) + 0.13 * cn(p * 4.1 + 3.7 + uCloudT * 0.004) + 0.07 * cn(p * 8.3) + 0.035 * cn(p * 16.9) + 0.0075;
  float a = mix(0.70, 0.02, pow(uCloud, 0.8)), k = smoothstep(a, a + mix(0.17, 0.3, uCloud), n) * mix(smoothstep(0.02, 0.2, d.y), 1.0, uCloud * uCloud);
  float thick = smoothstep(a + 0.06, a + 0.46, n + 0.12 * cn(p * 1.3 + 0.35)); thick = mix(thick, smoothstep(0.3, 0.68, 0.65 * cn(p * 0.8 + 11.0) + 0.35 * n), smoothstep(0.6, 0.95, uCloud)); vec3 g = mix(uCloudLit, uCloudDark, thick * mix(0.55, 0.9, uCloud));
  // toward the horizon all of it goes into the haze
  g = mix(g, mix(uCloudLit, uCloudDark, 0.45), exp(-d.y * 9.0) * uCloud);
  return vec4(g + uCloudLit * uFlash * (0.35 + 0.9 * n), k * 0.94 * step(0.0, d.y));
}
vec3 clouded(vec3 c, vec3 d) { c += uCloudLit * uFlash * 0.5; if (uCloud < 0.005 || d.y < 0.0) return c; vec4 g = cloudAt(d); return mix(c, g.rgb, g.a); }`;
/** the clouds by themselves, drawn over what stands in the sky (space/heavens.js) and under all else. `geo`, `u`, `vert`: the sky's own */
export function createVeil(geo, u, { vert, toned = false, dip = null }) {
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: vert, side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, fragmentShader: `varying vec3 vDir; ${dip ? `uniform float ${dip};` : ''}
${CLOUDS}
void main() { vec3 d = normalize(vDir); ${dip ? `d.y += ${dip};` : ''} if (uCloud < 0.005 || d.y < 0.0) discard; gl_FragColor = cloudAt(d);
${toned ? '#include <tonemapping_fragment>\n' : ''}#include <colorspace_fragment>
}` }), o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.renderOrder = -8.9; o.userData.world = true; u.uVeil.value = 1; return o;
}
export const cloudUniforms = () => ({ uVeil: { value: 0 }, uCloud: { value: 0 }, uCloudT: { value: 0 }, uFlash: { value: 0 }, uCloudLit: { value: new THREE.Color(1, 1, 1) }, uCloudDark: { value: new THREE.Color(0.5, 0.5, 0.5) }, uCloudWay: { value: new THREE.Vector2(0.006, 0.01) } });
/** the clouds' two colours, by the light over them: `L` a named light, already under its cloud (weather.js under) */
export function tintClouds(u, L, cloud, left = 1) { const m = L.zenith.map((v, i) => (v + L.horizon[i]) / 2), g = 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2], s = Math.min(1, L.sunAmt / 2.4) * 0.35 * (1 - cloud * 0.8); u.uCloudLit.value.setRGB(...L.horizon.map((v, i) => (v * 0.6 + g * 0.55) * (1 - s * 0.4) + s * L.sunCol[i])); u.uCloudDark.value.setRGB(...m.map((v, i) => (v * 0.25 + g * 0.75) * [0.52, 0.56, 0.62][i])); if (left < 1) { u.uCloudLit.value.multiplyScalar(left); u.uCloudDark.value.multiplyScalar(left); } }
/** what the far land goes into: the horizon, or the cloud that has come down to it */
export const hazed = (u, color, cloud) => color.lerp(u.uCloudLit.value.clone().lerp(u.uCloudDark.value, 0.45), cloud * cloud);

const SIDE = 64, CELL = 0.5, WIDE = SIDE * CELL, BOX = [26, 15, 26];          // the map of tops: squares, their size (m); the box of rain round the eye (m)
const HEAD = /* glsl */ `
uniform sampler2D uTops; uniform vec3 uEye; uniform vec3 uShift; uniform vec4 uHole;
float topAt(vec2 p) { return texture2D(uTops, p / ${WIDE.toFixed(1)}).r; }`;
const RAIN_VERT = /* glsl */ `
${HEAD}
uniform float uT; uniform vec3 uFall; uniform float uMany; uniform float uSnow; uniform float uPx; uniform float uLong;
attribute vec4 aSeed; varying float vA; varying vec2 vUv;
void main() {
  vec3 box = vec3(${BOX.map((v) => v.toFixed(1)).join(', ')}); float own = 0.85 + 0.3 * aSeed.w; vec3 go = uFall * own; vUv = position.xy;
  vec3 p = aSeed.xyz * box + go * uT; if (uSnow > 0.5) p += vec3(sin(uT * 1.3 + aSeed.w * 40.0), 0.0, cos(uT * 1.1 + aSeed.x * 40.0)) * 0.22;
  p = mod(p - uEye + box * 0.5, box) - box * 0.5 + uEye + vec3(0.0, 2.5, 0.0);
  vec3 to = p - uEye; float far = length(to); vec3 v = normalize(go), side = normalize(cross(v, to)); float w = max(uSnow > 0.5 ? 0.009 : 0.0016, far * uPx * 0.95), l = uSnow > 0.5 ? w : uLong * length(go);
  float hit = step(topAt(p.xz + uShift.xz), p.y); if (aSeed.w > uMany || (uHole.w > 0.0 && distance(p, uHole.xyz) < uHole.w)) hit = 0.0;
  vA = hit * smoothstep(0.35, 1.4, far) * (1.0 - smoothstep(9.0, 13.0, length(to.xz))) * (uSnow > 0.5 ? 0.9 : 0.0016 / w * 0.7 + 0.24);
  vec3 up = uSnow > 0.5 ? normalize(cross(side, to)) : v; vec3 at = p + side * position.x * w + up * position.y * l;
  gl_Position = hit > 0.5 ? projectionMatrix * viewMatrix * vec4(at, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}`;
const RAIN_FRAG = /* glsl */ `
uniform vec3 uCol; uniform float uSnow; varying float vA; varying vec2 vUv;
void main() { float a = uSnow > 0.5 ? smoothstep(1.0, 0.3, length(vUv)) : (1.0 - abs(vUv.x)) * smoothstep(-1.0, 0.6, vUv.y * -1.0); gl_FragColor = vec4(uCol, a * vA); if (gl_FragColor.a < 0.004) discard;
  #include <colorspace_fragment>
}`;
// where a drop breaks: a small crown that opens and is gone, on whatever is highest there
const DROP_VERT = /* glsl */ `
${HEAD}
uniform float uT; uniform float uMany; uniform float uPx; attribute vec4 aSeed; varying vec2 vUv; varying float vAge; varying float vA;
float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  float t = uT / 0.34 + aSeed.w * 7.0, n = floor(t); vAge = fract(t); vUv = position.xy; float r = 1.2 + 8.0 * sqrt(h(vec2(n, aSeed.x * 91.0))), a = 6.2832 * h(vec2(aSeed.y * 57.0, n + 3.0));
  vec2 at = floor((uEye.xz) / 4.0) * 4.0 + vec2(cos(a), sin(a)) * r + 2.0 * (aSeed.xz - 0.5); float y = topAt(at + uShift.xz); vec3 p = vec3(at.x, y + 0.012, at.y), to = p - uEye; float far = length(to), s = max(0.012 + 0.03 * vAge, far * uPx);
  vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), to)), up = vec3(0.0, 1.0, 0.0); p += side * position.x * s + up * (position.y + 1.0) * s * 0.75;
  bool on = aSeed.w < uMany && y > uEye.y - 9.0 && y < uEye.y + 0.6 && !(uHole.w > 0.0 && distance(p, uHole.xyz) < uHole.w); vA = 1.0 - smoothstep(5.0, 10.0, far);
  gl_Position = on ? projectionMatrix * viewMatrix * vec4(p, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}`;
const DROP_FRAG = /* glsl */ `
uniform vec3 uCol; varying vec2 vUv; varying float vAge; varying float vA;
void main() { float r = length(vec2(vUv.x, vUv.y * 0.5 + 0.5) - vec2(0.0, 0.0)), ring = smoothstep(0.22, 0.0, abs(r - (0.25 + 0.65 * vAge))), a = ring * (1.0 - vAge) * vA * 0.5; if (a < 0.01) discard; gl_FragColor = vec4(uCol, a);
  #include <colorspace_fragment>
}`;
// strings of water off an edge: each falls from its height to what is under it, and falls again
const EAVE_VERT = /* glsl */ `
${HEAD}
uniform float uT; uniform float uPx; attribute vec4 aSeed; attribute vec4 aAt; varying float vA; varying vec2 vUv;
void main() {
  vUv = position.xy; float g = topAt(aAt.xz + uShift.xz), high = max(0.05, aAt.y - g), all = sqrt(2.0 * high / 9.81), beat = max(all, 0.55 / max(0.1, aAt.w)), t = mod(uT + aSeed.x * beat, beat), s = 4.905 * t * t, v = 9.81 * t;
  vec3 p = vec3(aAt.x + (aSeed.y - 0.5) * 0.34, aAt.y - s, aAt.z + (aSeed.z - 0.5) * 0.34), to = p - uEye; float far = length(to), w = max(0.0035, far * uPx * 0.7), l = 0.02 + v * 0.016; vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), to));
  p += side * position.x * w + vec3(0.0, position.y * l, 0.0); vA = min(1.0, 0.35 + 0.0035 / w) * (1.0 - smoothstep(16.0, 26.0, far)); gl_Position = t < all && aAt.w > 0.0 ? projectionMatrix * viewMatrix * vec4(p, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}`;
const QUAD = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]);
function many(n, extra = null) { const g = new THREE.InstancedBufferGeometry(), s = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) s[i] = Math.random(); for (let i = 0; i < n; i++) s[i * 4 + 3] = (i + 0.5) / n; g.setAttribute('position', new THREE.BufferAttribute(QUAD, 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(s, 4)); if (extra) g.setAttribute('aAt', extra); g.instanceCount = n; return g; }

/** `lands(x, z)`: the height a drop ends at with nothing built there; `roofs(put)`: calls put(x0, x1, z0, z1, (x, z) => height or null) for each thing that stands over the ground */
export function createWeatherArt(scene, { lite = false, lands, roofs }) {
  const group = new THREE.Group(); scene.add(group); const N = lite ? 1500 : 5200, M = lite ? 130 : 420, E = lite ? 160 : 420;
  const base = new Float32Array(SIDE * SIDE).fill(-1e4), tops = new Float32Array(SIDE * SIDE).fill(-1e4), key = new Int32Array(SIDE * SIDE * 2).fill(1 << 30), tex = new THREE.DataTexture(tops, SIDE, SIDE, THREE.RedFormat, THREE.FloatType); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.needsUpdate = true;
  const U = { uTops: { value: tex }, uEye: { value: new THREE.Vector3() }, uShift: { value: new THREE.Vector3() }, uHole: { value: new THREE.Vector4() }, uT: { value: 0 }, uFall: { value: new THREE.Vector3(0, -8, 0) }, uMany: { value: 0 }, uSnow: { value: 0 }, uPx: { value: 0.001 }, uLong: { value: 0.026 }, uCol: { value: new THREE.Color() } };
  const mat = (v, f, own = {}) => new THREE.ShaderMaterial({ uniforms: { ...U, ...own }, vertexShader: v, fragmentShader: f, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const mesh = (g, m, order) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; o.castShadow = o.receiveShadow = false; o.userData.earth = true; o.userData.isleTwin = true; o.layers.set(0); group.add(o); return o; };
  const at = new THREE.InstancedBufferAttribute(new Float32Array(E * 4), 4); at.setUsage(THREE.DynamicDrawUsage);
  const dropMany = { value: 0 }, fall = mesh(many(N), mat(RAIN_VERT, RAIN_FRAG), 30), crowns = mesh(many(M), mat(DROP_VERT, DROP_FRAG, { uMany: dropMany }), 29), eaves = mesh(many(E, at), mat(EAVE_VERT, RAIN_FRAG, { uSnow: { value: 0 } }), 28);
  const water = new THREE.MeshPhysicalMaterial({ color: 0x5c7076, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false }), sheets = new Map(); let mapT = 0, said = '', runs = [];
  function map(eye, dt) {
    const i0 = Math.floor(eye.x / CELL) - SIDE / 2, j0 = Math.floor(eye.z / CELL) - SIDE / 2; let fresh = false, left = 700;
    for (let j = j0; j < j0 + SIDE && left; j++) for (let i = i0; i < i0 + SIDE && left; i++) { const a = ((i % SIDE) + SIDE) % SIDE, b = ((j % SIDE) + SIDE) % SIDE, n = b * SIDE + a; if (key[n * 2] === i && key[n * 2 + 1] === j) continue; key[n * 2] = i; key[n * 2 + 1] = j; base[n] = tops[n] = lands((i + 0.5) * CELL, (j + 0.5) * CELL); fresh = true; left--; }
    if (!fresh && (mapT -= dt) > 0) return; mapT = 0.5; tops.set(base);
    roofs((x0, x1, z0, z1, high) => { for (let j = Math.max(j0, Math.floor(z0 / CELL)); j <= Math.min(j0 + SIDE - 1, Math.floor(z1 / CELL)); j++) for (let i = Math.max(i0, Math.floor(x0 / CELL)); i <= Math.min(i0 + SIDE - 1, Math.floor(x1 / CELL)); i++) { const y = high((i + 0.5) * CELL, (j + 0.5) * CELL); if (y === null) continue; const n = (((j % SIDE) + SIDE) % SIDE) * SIDE + ((i % SIDE) + SIDE) % SIDE; if (y > tops[n]) tops[n] = y; } });
    tex.needsUpdate = true;
  }
  function pools(list) {
    const now = new Set(); for (const q of list) if (q.L > 0.3) { now.add(q); let m = sheets.get(q); if (!m) { const p = [], ix = [], h = q.c * 0.5; for (const [x, z] of q.cells) { const k = p.length / 3; p.push(x - h, 0, z - h, x + h, 0, z - h, x + h, 0, z + h, x - h, 0, z + h); ix.push(k, k + 2, k + 1, k, k + 3, k + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); m = new THREE.Mesh(g, water); m.renderOrder = 3; m.userData.earth = true; m.userData.isleTwin = true; group.add(m); sheets.set(q, m); } m.position.y = q.y + 0.004; }
    for (const [q, m] of sheets) if (!now.has(q)) { group.remove(m); m.geometry.dispose(); sheets.delete(q); }
  }
  const O = { scene, group, water,
    /** W: weather.js; R: things/rain.js, or null; `light`: how bright the day is, 0..1; `hole`: [x, y, z, r] where it is dry (a ship's cabin) */
    update(W, R, { dt, camera, high = 1080, light = 1, hole = null }) {
      U.uT.value = (U.uT.value + dt) % 3600; const eye = camera.position, wet = W.rain > 0.05; U.uEye.value.copy(eye); if (R) pools(R.pools); group.visible = wet || sheets.size > 0; fall.visible = crowns.visible = wet; eaves.visible = false; if (!wet) return;
      map(eye, dt); U.uSnow.value = W.snow ? 1 : 0; const r = Math.min(1, W.rain / 70); U.uMany.value = Math.min(1, (0.14 + 0.86 * r ** 0.5) * (W.snow ? 2.2 : 1)); dropMany.value = W.snow ? 0 : 0.12 + 0.88 * r ** 0.6; crowns.visible = !W.snow;
      // the harder it rains the larger the drops, and the faster they fall (4 to 9 m/s); the wind carries them along
      const v = W.snow ? 1.3 : 4.5 + 4.2 * r ** 0.4; U.uFall.value.set(W.wind[0] * 0.8, -v, W.wind[2] * 0.8); U.uPx.value = 2 * Math.tan(camera.fov * Math.PI / 360) / high; const c = 0.16 + 0.72 * light + W.flash * 0.5; U.uCol.value.setRGB(c * 0.93, c * 0.97, c); U.uHole.value.set(...(hole || [0, 0, 0, 0]));
      if (R && !W.snow && R.runs.length) { const s = R.runs.map((q) => q.x.toFixed(1) + q.z.toFixed(1)).join() + Math.round(W.rain / 4); if (s !== said) { said = s; const A = at.array; A.fill(0); let n = 0; for (const q of R.runs) { const flow = W.rain / 3600 * q.area * 1000 / 1000, k = Math.min(18, Math.ceil(flow * 420)); for (let i = 0; i < k && n < E; i++, n++) A.set([q.x, q.y, q.z, Math.min(1, 0.25 + flow * 30)], n * 4); } at.needsUpdate = true; eaves.geometry.instanceCount = Math.max(1, n); } eaves.visible = true; }
    },
    read: () => ({ rain: fall.visible, pools: sheets.size, drops: Math.round(N * U.uMany.value), tops: tops.reduce((a, v, i) => a + (v > base[i] + 0.3 ? 1 : 0), 0) }),
    dispose() { scene.remove(group); for (const m of [fall, crowns, eaves]) { m.geometry.dispose(); m.material.dispose(); } for (const m of sheets.values()) m.geometry.dispose(); water.dispose(); tex.dispose(); },
  };
  return O;
}
