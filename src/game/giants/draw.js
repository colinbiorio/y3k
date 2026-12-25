// draw.js: THE CLOUDS OF THE GIANTS, DRAWN (README.md). Each line of sight is followed through the air in steps: what stands in it is
// cloud (noise, cut to the heights and the share of the sky that air.mjs gives), lit by the Sun as far as the Sun comes, by what
// light is left in the air there, and by lightning. It is made at a part of the size and laid over the sky; from far off the
// world's own picture (../space/draw.js) is still seen, and this comes in over it.
//
// Where a cloud stands is reckoned from the place on the world itself, so it is the same for whoever comes, and stays there.
import * as THREE from 'three';
import { AIR, airOf, barAt, dayAt, decksOf, heatAt, highAt, lapseOf, latOf, levelAt, lightAt, rayOf, thickAt, upAt } from './air.mjs';

export const FROM = 2600, WHOLE = 1000;          // km over the clouds: here they begin to be drawn as clouds, and here they are all there is
const TILE = [310, 47, 4300, 947];               // km across: the great forms, the small ones, the weather, and forms greater still, so that none is seen to come again
const N = 64, UP = 90;                           // the light by height: so many steps, from this far over the one-bar level down
const TONE = `
vec3 show(vec3 c) {
  float m = max(c.r, max(c.g, c.b)); if (m > 0.0) { float t = m < 0.6 ? m : 0.6 + 0.4 * (1.0 - exp(-(m - 0.6) / 0.4)); c = mix(c * t / m, vec3(t), clamp((m - 1.2) * 0.12, 0.0, 0.85)); }
  return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}`;
const FALL = `precision highp float; precision highp sampler3D; out vec4 outC; uniform vec2 uPx, uLens; uniform mat3 uTurn;
uniform vec3 uUp, uSun, uPos, uA, uB, uW, uC, uRay, uMistCol, uMean, uLampTo; uniform float uHigh, uR, uE, uGrain, uAmt, uPix, uFloor, uTop, uMapIn, uRho, uT1, uLapse, uCold, uK, uMist, uSoft, uStorm, uLamp;
uniform sampler3D uNoise; uniform sampler2D uMap, uLight; uniform vec4 uDeck[3]; uniform vec3 uCol[3]; uniform vec4 uFlash[2]; uniform int uMany;
const float PI = 3.14159265; const vec3 SC = vec3(1.0, 1.0, 1.9); ${TONE}
vec2 uvOf(vec3 P) { return vec2(atan(P.y, P.x) / (2.0 * PI) + 0.5, 0.5 - asin(clamp(P.z, -1.0, 1.0)) / PI); }
float high(vec3 o) { float w = dot(o, uUp), h = uHigh + w, q = max(0.0, dot(o, o) - w * w), a = uR + h; return h + q / (sqrt(a * a + q) + a); }
vec4 lightOf(float z, float row) { return texture(uLight, vec2(clamp((uTop - z) / (uTop - uFloor), 0.0, 1.0) * ${((N - 1) / N).toFixed(5)} + ${(0.5 / N).toFixed(5)}, row)); }
struct Air { float d; vec3 col; float deck; };
float shape(vec3 s, float lod, bool fine) { float n = textureLod(uNoise, uA + s / (${TILE[0]}.0 * uGrain), lod).r, g = textureLod(uNoise, uC + s.yzx / (${TILE[3]}.0 * uGrain), max(0.0, lod - 1.6)).a; n = clamp((0.60 * n + 0.40 * g - 0.5) * 1.35 + 0.5, 0.0, 1.0); if (!fine) return n; vec4 b = textureLod(uNoise, uB + s / (${TILE[1]}.0 * uGrain), lod + 2.72); return n + 0.30 * (b.g - 0.5) + 0.16 * (b.b - 0.5); }
Air cloud(vec3 o, float z, vec3 n, float lod, float lum, bool fine) {
  Air a; a.d = 0.0; a.col = vec3(1.0); a.deck = -1.0; vec3 s = (o + n * z * 1.2) * SC; vec4 w = textureLod(uNoise, uW + s / ${TILE[2]}.0, 0.0); s += (w.rba - 0.5) * 150.0; float f = -1.0;
  for (int k = 0; k < uMany; k++) {
    vec4 D = uDeck[k]; float tall = D.y - D.x, h = (z - D.x) / (tall * (0.75 + 0.6 * w.a)); if (h < 0.0 || h > 1.0) continue;
    if (f < 0.0) f = shape(s + float(k) * vec3(83.0, 31.0, 0.0), lod, fine);
    float c = clamp(D.z + 0.80 * (w.r - 0.5) + (k == 0 ? lum : 0.0), 0.04, 0.98), d = clamp((f - (1.0 - c) - 0.42 * h * h * h + 0.05) * 3.4, 0.0, 1.0) * smoothstep(0.0, 0.10, h) * D.w;
    if (d > a.d) { a.d = d; a.col = uCol[k]; a.deck = float(k); }
  }
  // a storm: a tower from the clouds of water up through all the others
  float g = smoothstep(uStorm, uStorm + 0.09, w.g); vec4 L = uDeck[uMany - 1]; float up = uDeck[0].y + 0.55 * (uDeck[0].y - uDeck[0].x), h = (z - L.x) / (up - L.x);
  if (g > 0.0 && h > 0.0 && h < 1.0) { if (f < 0.0) f = shape(s, lod, fine); float wide = g * (0.70 + 0.5 * smoothstep(0.72, 0.95, h)); float d = clamp((f - (1.0 - 0.92 * wide) - 1.1 * smoothstep(0.72, 1.0, h) * smoothstep(0.72, 1.0, h)) * 3.2, 0.0, 1.0) * smoothstep(0.0, 0.04, h) * L.w * 1.2; if (d > a.d) { a.d = d; a.col = mix(uCol[uMany - 1], vec3(0.96, 0.95, 0.93), h); a.deck = 3.0; } }
  return a;
}
float hg(float g, float c) { return (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * c, 1.5); }
float dice(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main() {
  vec2 q = (gl_FragCoord.xy * uPx * 2.0 - 1.0) * uLens; vec3 v = uTurn * normalize(vec3(q, -1.0)); float m = dot(v, uUp), t = 0.0, a = uR + uHigh;
  // in from above: where the line meets the top of the air
  if (uHigh > uTop) { float b = a * m, c = (uHigh - uTop) * (a + uR + uTop), D = b * b - c; if (m > 0.0 || D < 0.0) discard; t = c / (-b + sqrt(D)); }
  float cs = dot(v, uSun), ph = 0.55 + 0.45 * (0.75 * min(3.4, hg(0.62, cs)) + 0.25 * hg(-0.25, cs)), pr = 0.75 * (1.0 + cs * cs), jit = dice(gl_FragCoord.xy); vec3 L = vec3(0.0), T = vec3(1.0); float first = 1.0e6;
  // (its picture was taken through few filters, and is bluer in places than an eye would have it: that is taken back)
  vec3 lum3 = uMean; float lumAt = -1.0, lum = 0.0, near = 1.0, prev = 0.0; bool done = false, was = false;
  for (int i = 0; i < STEPS; i++) {
    vec3 o = v * t; float z = high(o); vec3 n = normalize(uUp * a + o); float mu = dot(v, n);
    if (z > uTop + 0.5 && mu > 0.0) { done = true; break; } if (z < uFloor - 90.0) break;
    // how far on: further the further off, and never through a cloud in one stride. Between the clouds, on to the next
    float gap = 1.0e6; bool within = false; for (int k = 0; k < uMany; k++) { float hi = uDeck[k].x + (uDeck[k].y - uDeck[k].x) * 1.35; if (z <= hi && z >= uDeck[k].x) within = true; else gap = min(gap, z > hi ? z - hi : uDeck[k].x - z); }
    float tall = max(uDeck[0].y - uDeck[0].x, 8.0), go = min((0.55 + 0.055 * t) * WIDE, (within ? 0.13 * tall : max(0.13 * tall, min(gap + 0.3, 0.6 * tall))) / max(abs(mu), 0.02)); go *= near; float dt = go; float tm = t + go * jit; o = v * tm; z = high(o); n = normalize(uUp * a + o);
    if (lumAt < 0.0 || tm > lumAt * 1.25) { lumAt = max(tm, 1.0); vec3 G = normalize(uPos + o); lum3 = mix(uMean, textureLod(uMap, uvOf(G), 1.0).rgb * uRho, uMapIn); { float mx = max(lum3.r, max(lum3.g, lum3.b)); if (uMapIn > 0.0) lum3 = mix(lum3, vec3(mx, 0.95 * mx, 0.86 * mx), clamp((lum3.b - lum3.r) / mx * 4.0 + 0.45, 0.0, 0.8)); } lum = 1.7 * (dot(lum3, vec3(0.3, 0.5, 0.2)) - dot(uMean, vec3(0.3, 0.5, 0.2))); }
    float lod = max(0.0, log2(tm * uPix * 64.0 / (${TILE[0]}.0 * uGrain))); Air A = cloud(o, z, n, lod, lum, tm < 900.0);
    // come upon a cloud: back, and into it by small steps
    if (A.d > 0.01 && !was && near > 0.9 && go > 0.7) { t = max(0.0, t - prev * (1.0 - jit)); near = 0.16; was = true; continue; } was = A.d > 0.01; near = min(1.0, near * (was ? 1.3 : 2.0));
    float P0 = max(uCold, uT1 - uLapse * z), thick = z < uSoft ? pow(P0 / uT1, uK) : exp(-(z - uSoft) * uLampTo.x) * uLampTo.y; thick *= uT1 / P0;
    float ms = dot(n, uSun), day = smoothstep(-0.10, 0.10, ms); vec4 amb = lightOf(z, 0.25), str = lightOf(z, 0.75); float air = exp(-0.0);
    vec3 sun = str.rgb * smoothstep(-0.015, 0.03, ms + sqrt(max(0.0, 2.0 * z / uR))) * exp(-uRay * thick * uLampTo.z / max(ms + 0.04, 0.04)), sky = amb.rgb * (day * vec3(0.92, 0.97, 1.06) + 0.005 * vec3(0.55, 0.72, 1.0));
    vec3 beta = uRay * thick; float mist = uMist * min(thick, 3.0) * mix(0.12, 1.0, smoothstep(uDeck[0].x - 25.0, uDeck[0].x + 6.0, z)); vec3 ex = beta + mist + A.d;
    vec3 J = beta * (0.30 * sky + 0.42 * pr * sun) + mist * uMistCol * (0.42 * sky + 0.42 * ph * sun);
    if (A.d > 0.004) {
      float s1 = 0.0; if (ms > -0.1 && max(sun.r, sun.g) > 0.002) { for (int k = 0; k < SHADE; k++) { float l = k == 0 ? 2.6 : 9.0; vec3 p = o + uSun * l; s1 += cloud(p, high(p), n, lod + 0.5, lum, false).d * (k == 0 ? 3.4 : 8.0); } }
      vec3 tint = A.deck == 0.0 ? mix(A.col, pow(lum3 / max(max(lum3.r, max(lum3.g, lum3.b)), 0.05), vec3(1.7)), 0.85) * mix(1.0, clamp(max(lum3.r, max(lum3.g, lum3.b)) * 1.65, 0.0, 1.05), 0.6) : A.col; float low = A.deck < 0.0 || A.deck > 2.5 ? 0.8 : clamp((z - uDeck[int(A.deck)].x) / (uDeck[int(A.deck)].y - uDeck[int(A.deck)].x), 0.0, 1.0);
      J += A.d * tint * (sun * ph * (0.95 * exp(-0.62 * s1) + 0.13 * exp(-0.10 * s1)) + sky * (0.20 + 0.40 * low));
      for (int k = 0; k < 2; k++) if (uFlash[k].w > 0.0) { vec3 r = o - uFlash[k].xyz; float d2 = dot(r, r); J += A.d * vec3(0.72, 0.82, 1.0) * uFlash[k].w * exp(-sqrt(d2) / 60.0) / (1.0 + d2 / 1300.0); }
    }
    if (uLamp > 0.0) { float c = max(0.0, dot(v, uUp) * 0.0 + -cs * 0.0 + 1.0); J += (A.d * A.col + 0.04 * thick) * uLamp * exp(-dot(q, q) * 7.0) / (1.0 + tm * tm * 12.0) * c; }
    vec3 e = exp(-ex * dt); L += T * J / max(ex, vec3(1.0e-6)) * (1.0 - e); T *= e; t += dt; prev = dt; if (first > 9.0e5 && T.g < 0.5) first = tm;
    if (max(T.r, max(T.g, T.b)) < 0.015) break;
  }
  // what the steps did not reach: more of the same air
  if (!done && max(T.r, T.g) > 0.0) { float z = clamp(high(v * t), uFloor, uTop); vec3 n = normalize(uUp * a + v * t); if (z < uTop - 1.0) { L += T * lightOf(max(z, uFloor), 0.25).rgb * smoothstep(-0.10, 0.10, dot(n, uSun)) * 0.3 * mix(uMistCol, vec3(1.0), 0.4); T = vec3(0.0); } }
  float al = (1.0 - dot(T, vec3(0.333))) * uAmt; vec3 c = show(L * uE); al = 1.0 - (1.0 - al) * mix(1.0, exp(-14.0 * max(0.0, dot(c, vec3(0.3, 0.6, 0.1)) - 0.12)), 1.0 - smoothstep(0.99990, 0.99999, cs)); al = min(al, uAmt); c += (jit - 0.5) / 255.0; outC = vec4(max(c, vec3(0.0)) * uAmt, al);
}`;
const LAID = 'precision highp float; out vec4 outC; uniform vec2 uPx; uniform sampler2D uPic; void main() { vec2 p = gl_FragCoord.xy * uPx, e = 0.9 / vec2(textureSize(uPic, 0)); outC = 0.25 * (textureLod(uPic, p + e, 0.0) + textureLod(uPic, p - e, 0.0) + textureLod(uPic, p + vec2(e.x, -e.y), 0.0) + textureLod(uPic, p + vec2(-e.x, e.y), 0.0)); }';
const QUAD = 'uniform vec4 uBox; void main() { gl_Position = vec4(uBox.xy + position.xy * uBox.zw, 0.0, 1.0); }';
// what drives past the ship within a cloud: snow of its ice, and lower down the rain
const SNOW_V = `in vec2 aEnd; uniform mat3 uEye; uniform vec2 uLens; uniform float uAmt; uniform vec3 uRun, uWay; out float vA; void main() { const float L = 34.0; vec3 p = mod(position * L - uRun, L) - 0.5 * L + uWay * aEnd.x, v = uEye * p; float d = length(v); vA = uAmt * smoothstep(1.2, 4.0, d) * (1.0 - smoothstep(9.0, 0.5 * L, d)) * (1.0 - 0.75 * aEnd.x); gl_Position = vec4(v.xy / uLens, 0.0, -v.z); }`;
const SNOW_F = 'precision highp float; in float vA; uniform vec3 uHue; out vec4 outC; void main() { outC = vec4(uHue * vA, 0.35 * vA); }';

const len = (a) => Math.hypot(...a), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export function createDeep({ renderer, layer, lite = false }) {
  const { shared, eyeU } = layer, keep = (x) => { layer.gone.push(x); return x; }, stage = new THREE.Scene(), eye = new THREE.Camera(), hold = new THREE.Vector2(); stage.matrixWorldAutoUpdate = false;
  let pic = null, maker = null, pass = null, snow = null, tabs = new Map(), flashT = 6, bolts = [{ t: 9, at: [0, 0, 0], k: 0 }, { t: 9, at: [0, 0, 0], k: 0 }], turnN = 0, less = 1, slow = 0, seen9 = 0, last9 = 0, exp9 = null, on9 = ''; const read = { id: '', k: 0, high: Infinity, sun: 1, through: 1, light: [1, 1, 1], lum: 1, gain: 1, inCloud: 0, thunder: [], flash: 0, ready: false };
  function make() {
    if (maker || pic) return; try { maker = new Worker(new URL('./grain-worker.js', import.meta.url), { type: 'module' }); maker.onmessage = ({ data: d }) => { const t = keep(new THREE.Data3DTexture(d.g, d.n, d.n, d.n)); t.format = THREE.RGBAFormat; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.needsUpdate = true; pic = t; if (pass) pass.u.uNoise.value = t; maker.terminate(); }; maker.onerror = () => { maker.terminate(); read.failed = true; }; maker.postMessage(64); } catch { read.failed = true; }
  }
  function table(id) {
    let t = tabs.get(id); if (t) return t; const A = AIR[id], D = decksOf(A), top = Math.max(UP, highAt(A, 0.05)), floor = highAt(A, 30), px = new Uint16Array(4 * N * 2), h = THREE.DataUtils.toHalfFloat;
    for (let i = 0; i < N; i++) { const l = lightAt(A, top + (floor - top) * i / (N - 1)); for (let q = 0; q < 3; q++) { px[4 * i + q] = h(l.sky[q]); px[4 * (N + i) + q] = h(l.sun); } px[4 * i + 3] = px[4 * (N + i) + 3] = h(1); }
    const x = keep(new THREE.DataTexture(px, N, 2, THREE.RGBAFormat, THREE.HalfFloatType)); x.magFilter = x.minFilter = THREE.LinearFilter; x.generateMipmaps = false; x.needsUpdate = true; t = { A, D, top, floor, x }; tabs.set(id, t); return t;
  }
  function build() {
    const u = { uTurn: { value: new THREE.Matrix3() }, uUp: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3() }, uPos: { value: new THREE.Vector3() }, uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() }, uC: { value: new THREE.Vector3() }, uW: { value: new THREE.Vector3() }, uRay: { value: new THREE.Vector3() }, uMistCol: { value: new THREE.Vector3() }, uMean: { value: new THREE.Vector3() }, uLampTo: { value: new THREE.Vector3() }, uNoise: { value: pic }, uMap: { value: null }, uLight: { value: null }, uDeck: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, uCol: { value: [0, 1, 2].map(() => new THREE.Vector3()) }, uFlash: { value: [0, 1].map(() => new THREE.Vector4()) }, uMany: { value: 3 } };
    for (const k of ['High', 'R', 'E', 'Grain', 'Amt', 'Pix', 'Floor', 'Top', 'MapIn', 'Rho', 'T1', 'Lapse', 'Cold', 'K', 'Mist', 'Soft', 'Storm', 'Lamp']) u['u' + k] = { value: 0 };
    const rt = keep(new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false })), px = { value: new THREE.Vector2() }, full = { value: new THREE.Vector4(0, 0, 1, 1) }; rt.texture.generateMipmaps = false;
    const mesh = new THREE.Mesh(layer.quad, layer.mat(QUAD, FALL.replaceAll('STEPS', lite ? '72' : '118').replaceAll('WIDE', lite ? '1.7' : '1.0').replaceAll('SHADE', lite ? '1' : '2'), { ...u, uPx: px, uBox: full }, { blending: THREE.NoBlending })); mesh.frustumCulled = false; stage.add(mesh);
    const on = layer.put(layer.mat(QUAD, LAID, { uPic: { value: rt.texture }, uBox: full }), 895); on.visible = false;
    pass = { u, on, render() { renderer.getDrawingBufferSize(hold); const k = Math.min(lite ? 0.42 : 0.6, Math.sqrt(less * (lite ? 0.8e5 : 1.9e5) / (hold.x * hold.y))), w = Math.ceil(hold.x * k), h = Math.ceil(hold.y * k); if (rt.width !== w || rt.height !== h) rt.setSize(w, h); px.value.set(1 / w, 1 / h); const was = renderer.getRenderTarget(), c = renderer.getClearAlpha(); renderer.setRenderTarget(rt); renderer.setClearAlpha(0); renderer.clear(); renderer.render(stage, eye); renderer.setClearAlpha(c); renderer.setRenderTarget(was); on.visible = true; } };
    const M = lite ? 220 : 480, p = new Float32Array(6 * M), e = new Float32Array(4 * M); for (let i = 0; i < M; i++) { const s = [Math.random(), Math.random(), Math.random()]; p.set([...s, ...s], 6 * i); e.set([0, 0, 1, 0], 4 * i); }
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aEnd', new THREE.BufferAttribute(e, 2));
    snow = { run: [0, 0, 0], u: { uEye: eyeU.uEye, uAmt: { value: 0 }, uRun: { value: new THREE.Vector3() }, uWay: { value: new THREE.Vector3() }, uHue: { value: new THREE.Vector3() } } }; snow.on = layer.put(layer.mat(SNOW_V, SNOW_F, snow.u), 897, g, THREE.LineSegments); snow.on.visible = false;
  }
  /** which giant's air the eye is in or over, how much of it is drawn. Before anything else of the sky */
  function over(sys, at) {
    read.k = 0; read.id = ''; read.high = Infinity; read.body = null; read.sun = 1; read.through = 1; if (pass) { pass.on.visible = snow.on.visible = false; }
    for (const b of sys.list) { if (!b.deep || !airOf(b.id)) continue; const rel = at.map((x, i) => x - b.at[i]), d = len(rel); if (d > b.r + 3 * FROM) continue; const F = sys.turn(b), z = d - levelAt(b, F, rel); if (z > FROM * 3) continue; make(); if (z < -2000) continue; read.high = z; read.id = b.id; read.body = b; read.rel = rel; read.up = upAt(b, F, rel); read.to = b.at.map((x) => -x / len(b.at)); read.sun = dayAt(read.up, read.to, z, b.r); if (z < FROM && pic) { read.k = clamp((FROM - z) / (FROM - WHOLE), 0, 1); read.k *= read.k * (3 - 2 * read.k); } break; }
    return read;
  }
  /** o: { COL, pix, dt, world (its picture and its mean), v: how the ship goes (km/s) */
  function frame(sys, o) {
    if (!(read.k > 0)) { exp9 = null; last9 = 0; less = 1; return; }
    // where a device cannot keep up, fewer points: down to a third, and never up again while one is here
    { const now = performance.now(), d = now - last9; if (last9 && d < 200) { seen9++; if (d > 20.5) slow++; if (seen9 >= 45) { if (slow > 18) less = Math.max(0.33, less * 0.78); seen9 = slow = 0; } } last9 = now; read.less = less; } if (!pass) build(); const { body: b, rel, up, high: z } = read; if (on9 !== b.id) { exp9 = null; on9 = b.id; } const T = table(b.id), A = T.A, F = sys.turn(b), u = pass.u, own = (w) => [0, 1, 2].map((q) => F[3 * q] * w[0] + F[3 * q + 1] * w[1] + F[3 * q + 2] * w[2]), P = own(rel), n = own(up), s = own(read.to), lat = latOf(F, up), dt = o.dt;
    u.uTurn.value.set(F[0], F[1], F[2], F[3], F[4], F[5], F[6], F[7], F[8]).multiply(o.COL); u.uUp.value.set(...n); u.uSun.value.set(...s); u.uPos.value.set(...P); u.uHigh.value = z; u.uR.value = levelAt(b, F, rel);
    const st = [1, 1, 1.9], put = (t, v) => v.set(...P.map((x, q) => { const y = x * st[q] / t; return y - Math.floor(y); })); put(TILE[0] * A.grain, u.uA.value); put(TILE[1] * A.grain, u.uB.value); put(TILE[2], u.uW.value); put(TILE[3] * A.grain, u.uC.value); { const c = u.uC.value; c.set(c.y, c.z, c.x); }
    u.uGrain.value = A.grain; u.uAmt.value = read.k; u.uPix.value = o.pix / 0.6; u.uFloor.value = T.floor; u.uTop.value = T.top; u.uT1.value = A.T1; u.uLapse.value = lapseOf(A); u.uCold.value = A.cold; u.uK.value = 1 / A.k; u.uLight.value = T.x; u.uMany.value = T.D.length; u.uRay.value.set(...rayOf(A)); u.uMist.value = A.mist[0]; u.uMistCol.value.set(...A.mist[1]);
    const zc = (A.T1 - A.cold) / lapseOf(A), H = 8.314 * A.cold / (A.mu * A.g) / 1000; u.uSoft.value = zc; u.uLampTo.value.set(1 / H, (A.cold / A.T1) ** (1 / A.k) * Math.exp(0), 8.314 * A.T1 / (A.mu * A.g) / 1000 * 0.75); u.uStorm.value = b.id === 'jupiter' ? 0.86 : b.id === 'saturn' ? 0.93 : 2;
    T.D.forEach((d, i) => { u.uDeck.value[i].set(d.base, d.top, d.cover, Math.min(1.1, d.tau / (d.top - d.base) * 0.9)); u.uCol.value[i].set(...d.col); });
    const W = o.world; u.uMap.value = W.u.uMap.value; u.uMapIn.value = W.pics?.length ? W.u.uMapIn.value : 0; u.uRho.value = W.u.uRho.value; u.uMean.value.set(...W.mean);
    // the eye gets used to what light there is, down to a point; below that it is dark
    const l = lightAt(A, z), ms = dot(up, read.to), day = clamp((ms + 0.10) / 0.35, 0, 1), lum = (0.34 * (l.sky[0] + l.sky[1] + l.sky[2]) + 0.45 * l.sun * read.sun) * (0.02 + 0.98 * day * day * (3 - 2 * day)), want = 0.92 / Math.max(lum, 0.014) ** 0.80; exp9 = exp9 === null ? want : exp9 + (want - exp9) * (1 - Math.exp(-1.6 * dt)); u.uE.value = exp9; read.gain = exp9; const dim = clamp(Math.log(exp9 / 1.2) / Math.log(23), 0, 1);
    const ray = rayOf(A), thick = thickAt(A, Math.min(z, 400)), slant = 1 / Math.max(ms + 0.04, 0.04); read.through = l.sun ** 2 * Math.exp(-ray[1] * thick * u.uLampTo.value.z * slant); read.lum = lum; read.light = l.sky.map((x) => x * day * Math.min(1, exp9 * 0.8)); read.dim = dim; read.sunE = Math.min(1, l.sun * read.sun * exp9 * 0.8) * Math.exp(-ray[1] * thick * u.uLampTo.value.z * slant * 0.5); u.uLamp.value = 0.10 * dim ** 2 / Math.max(exp9, 1);
    // lightning: in the clouds of water, near and far. Each lights its cloud once, softly, and dies away; never two close upon each other, and the nearer one is the less of it is shown: nothing here may flash in anybody's face
    flashT -= dt; read.flash = 0; if (flashT <= 0 && z < 1400) { flashT = (2.4 + 5 * Math.random() ** 2) / Math.max(0.15, A.flash); const L9 = T.D.at(-1), fwd = [0, 1, 2].map((q) => -(F[3 * q] * o.COL.elements[6] + F[3 * q + 1] * o.COL.elements[7] + F[3 * q + 2] * o.COL.elements[8])), d = 22 + 200 * Math.random() ** 1.7 + Math.max(0, z) * 0.4, e = Math.abs(n[2]) > 0.95 ? [1, 0, 0] : [0, 0, 1], x = [n[1] * e[2] - n[2] * e[1], n[2] * e[0] - n[0] * e[2], n[0] * e[1] - n[1] * e[0]], xl = len(x), X = x.map((v) => v / xl), Y = [n[1] * X[2] - n[2] * X[1], n[2] * X[0] - n[0] * X[2], n[0] * X[1] - n[1] * X[0]], zf = L9.base + (L9.top - L9.base) * (0.3 + 0.7 * Math.random()), B = bolts[turnN++ % 2], a = Math.random() < 0.65 ? Math.atan2(dot(fwd, Y), dot(fwd, X)) + 1.2 * (Math.random() - 0.5) : Math.random() * 6.2832; B.t = 0; B.k = 0.5 + 0.8 * Math.random(); const drop = zf - z - d * d / (2 * b.r); B.at = P.map((v, q) => v + X[q] * d * Math.cos(a) + Y[q] * d * Math.sin(a) + n[q] * drop); const far = Math.hypot(d, drop); if (far < 95 && read.thunder.length < 4) read.thunder.push({ after: far / 1.05, near: clamp(1.15 - far / 95, 0.12, 1) }); }
    bolts.forEach((B, i) => { B.t += dt; const d9 = len(B.at.map((v, q) => v - P[q])), k = B.t < 0.12 ? B.t / 0.12 : Math.exp(-(B.t - 0.12) / 0.34), amt = B.t < 2 ? B.k * k * clamp(d9 / 100, 0.1, 1) * (z > 0 ? 7 : 4) * (0.10 + 0.90 * dim) / Math.max(1, exp9) : 0; u.uFlash.value[i].set(...B.at.map((v, q) => v - P[q]), amt); if (B.t < 2) { const d = len(B.at.map((v, q) => v - P[q])); read.flash = Math.max(read.flash, B.k * k * dim * Math.exp(-d / 40)); } });
    pass.render();
    // snow, or rain, past the ship: slower than it truly goes by, or it could not be seen at all
    const D = T.D.find((d) => z < d.top + 2 && z > d.base - (d.id === 'water' ? 14 : 5)), much = D ? D.cover * clamp(Math.min(z - D.base + 6, D.top + 2 - z) / 5, 0, 1) : 0; read.inCloud += (much - read.inCloud) * (1 - Math.exp(-2 * dt)); const v = o.v || [0, 0, 0], sp = len(v), show = sp > 0 ? 26 * Math.sqrt(Math.min(sp, 3)) / sp : 0;
    const wet = D && D.id === 'water' && heatAt(A, z) > 268, way = v.map((x, q) => x * show - up[q] * (wet ? -9 : -1.6)); for (let q = 0; q < 3; q++) snow.run[q] = (snow.run[q] + way[q] * dt) % 34; snow.on.visible = read.inCloud > 0.03; snow.u.uRun.value.set(...snow.run); const wl = Math.max(len(way), 0.01); snow.u.uWay.value.set(...way.map((x) => x / wl * Math.min(1.6, 0.05 + wl * (wet ? 0.05 : 0.028)))); snow.u.uAmt.value = read.inCloud * 0.55 * read.k; const br = Math.min(0.8, 0.14 + 0.9 * lum * exp9 * 0.7); snow.u.uHue.value.set(br, br, br);
  }
  return { over, frame, read, make, dispose() { maker?.terminate(); } };
}
