// draw.js: THE GREAT SIGHTS, DRAWN (three.js), into the sky of ../space/draw.js: the gas about a black hole, the glare of the star
// behind one, the crowd of stars at the middle of the Galaxy, a pulsar's beams, a nebula.
//
// What is true: places, sizes, how light is bent, how fast each goes round, which side of the gas is brighter and why. What is drawn
// in: the gas round Sagittarius A* (it shines in radio, an eye would see next to nothing), the pulsar's beams and the lines of its
// pull on iron (an eye would see neither), the nebula in the colours a camera gathers. What is made up: the crowd's own stars, each
// by itself, the small folds of the nebula, and most of its young stars.
import * as THREE from 'three';
import { BOW } from './bow.js';
import { BOX, DARK, GLOW, KNEE, face } from './cloud.mjs';
import { sight } from './sights.mjs';
import { skyWay } from '../space/sol.mjs';

const QUAD = 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', HEAD = 'precision highp float; precision highp int; precision highp sampler3D; out vec4 outC; uniform vec2 uPx, uLens;\n';
const LAID = 'precision highp float; out vec4 outC; uniform vec2 uPx; uniform sampler2D uPic; void main() { outC = texture(uPic, gl_FragCoord.xy * uPx); }';
// what an eye makes of too much light, as ../space/draw.js's own `show`
const SHOW = 'vec3 show(vec3 c) { float m = max(c.r, max(c.g, c.b)); if (m > 0.0) { float t = 1.0 - exp(-m); c = mix(c * t / m, vec3(t), clamp((m - 1.4) * 0.10, 0.0, 0.7)); } return pow(max(c, vec3(0.0)), vec3(1.0 / 2.2)); }\n';
// the way of light past the hole is followed in its own radii: x'' = -1.5 h h x / r^5, the true one. The gas goes round as fast as things there do.
const GAS = `${HEAD}${SHOW}uniform mat3 uTurn; uniform vec3 uO; uniform float uTime; uniform highp sampler3D uGrain;
const float OUT = 17.0, SPAN = 1500.0;
float curl(vec3 p, float r, float t) { float a = t * 0.7071 / (r * sqrt(r)), c = cos(a), s = sin(a); vec2 q = vec2(p.x * c + p.y * s, p.y * c - p.x * s); vec4 n = texture(uGrain, vec3(q * 0.045, p.z * 0.05 + 0.3)), m = texture(uGrain, vec3(q * 0.15 + 0.4, p.z * 0.12)); return (n.r - 0.5) * 1.3 + (m.g - 0.5) * 1.0; }
void main() {
  vec2 q = (gl_FragCoord.xy * uPx * 2.0 - 1.0) * uLens; vec3 v = uTurn * normalize(vec3(q, -1.0)), p = uO; float far = length(p); vec3 up = p / far;
  // (for an eye that holds still so near it, what is across is narrower than on a flat map)
  { float k = dot(v, up); v = normalize(up * k + (v - up * k) / sqrt(1.0 - 1.0 / far)); }
  float b = dot(p, v), c = dot(p, p) - OUT * OUT; if (c > 0.0) { float d = b * b - c; if (d < 0.0 || b > 0.0) discard; p += v * (-b - sqrt(d)); }
  vec3 h = cross(p, v); float h2 = dot(h, h), T = 1.0; vec3 L = vec3(0.0); float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  for (int i = 0; i < STEPS; i++) {
    float r = length(p); if (r < 1.03 || (r > OUT + 0.1 && dot(p, v) > 0.0) || T < 0.02) break;
    float ds = (0.055 * r + 0.03) * WIDE; if (i == 0) ds *= jit; vec3 a = -1.5 * h2 * p / (r * r * r * r * r); v += a * ds; p += v * ds;
    float R = length(p.xy), H = 0.095 * R + 0.10, z = p.z / H; if (abs(z) > 2.6 || R < 1.2) continue; float base = exp(-z * z) * smoothstep(1.6, 3.3, R) * pow(smoothstep(16.0, 4.0, r), 1.5) / (0.25 + 0.075 * R * R); if (base < 0.002) continue;
    float t = uTime / SPAN, f0 = fract(t), f1 = fract(t + 0.5), w = abs(2.0 * f0 - 1.0); float n = mix(curl(p, R, (f0 + 0.9) * SPAN / 42.4), curl(p + 7.0, R, (f1 + 0.9) * SPAN / 42.4), w);
    float thick = base * max(0.0, 0.40 - 0.035 * max(0.0, R - 4.0) + 3.4 * n); if (thick <= 0.0) continue;
    // toward us it is brighter and hotter, away dimmer; and light climbs out of the hollow, and tires
    float be = min(0.72, sqrt(0.5 / max(R - 1.0, 0.3))); vec3 go = normalize(vec3(-p.y, p.x, 0.0)); float g = sqrt(max(0.02, 1.0 - 1.0 / r)) * sqrt(1.0 - be * be) / (1.0 + be * dot(go, normalize(v)));
    float I = thick * g * g * g * 2.1, hot = clamp(g * (0.32 + 1.9 / R), 0.0, 1.3); vec3 col = mix(vec3(1.0, 0.17, 0.02), vec3(1.0, 0.62, 0.26), smoothstep(0.25, 0.75, hot)); col = mix(col, vec3(1.0, 0.92, 0.80), smoothstep(0.8, 1.3, hot));
    float take = exp(-thick * ds * 0.30); L += T * I * col * ds; T *= take;
  }
  outC = vec4(show(L * 0.85), 1.0 - T);
}`;
const CLOUD = `${HEAD}${SHOW}uniform mat3 uTurn; uniform vec3 uO; uniform highp sampler3D uCloud, uGrain; uniform float uAmt, uEyeK;
const float B = ${BOX.toFixed(1)}, KN = ${KNEE}, S = ${Math.asinh(BOX / KNEE).toFixed(7)}, GL = ${Math.log1p(GLOW.k * GLOW.most).toFixed(6)};
float fold(vec3 p) { return (texture(uGrain, p).r - 0.5) * 1.3 + (textureLod(uGrain, p.yzx * 2.7 + 0.3, 0.0).g - 0.5) * 0.9 + (textureLod(uGrain, p.zxy * 6.1 + 0.7, 0.0).b - 0.5) * 0.6; }
vec3 ash(vec3 x) { return sign(x) * log(abs(x) + sqrt(x * x + 1.0)); }
void main() {
  vec2 q = (gl_FragCoord.xy * uPx * 2.0 - 1.0) * uLens; vec3 v = uTurn * normalize(vec3(q, -1.0)), iv = 1.0 / (v + vec3(1.0e-7)), a = (-B - uO) * iv, b = (B - uO) * iv, lo = min(a, b), hi = max(a, b);
  float t = max(0.0, max(lo.x, max(lo.y, lo.z))), end = min(hi.x, min(hi.y, hi.z)); if (end <= t) discard;
  float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); vec3 T = vec3(1.0), L = vec3(0.0);
  for (int i = 0; i < STEPS; i++) {
    vec3 p = uO + v * t; float r = length(p), ds = min((0.012 + 0.034 * r) * WIDE, 0.16 * WIDE); if (i == 0) ds *= jit; t += ds; if (t > end || T.g < 0.012) break; p = uO + v * (t - 0.5 * ds);
    vec4 s = textureLod(uCloud, (ash(p / KN) / S + 1.0) * 0.5, 0.0); vec2 e = (exp(s.rb * GL) - 1.0) / ${GLOW.k.toFixed(1)}; float dark = ${DARK.toFixed(1)} * s.a * s.a;
    if (dark > 0.02 || e.x > 0.002) {          // its finest threads: finer still by the star, where all of it is smaller
      float fl = 1.3 - log2(0.2 + r + 0.5 * t), fi = floor(fl), f = exp2(fi); float n = mix(fold(p * f), fold(p * f * 2.0), fl - fi), m = exp(2.6 * n); e *= m; dark *= m;
      float o3 = s.g; vec3 hue = mix(vec3(1.0, 0.17, 0.27), vec3(0.20, 0.74, 0.86), o3 * 0.80); hue = mix(hue, vec3(1.0, 0.34, 0.10), 0.55 * smoothstep(0.35, 0.8, s.a) * (1.0 - 0.5 * o3));
      L += T * (e.x * hue * 3.0 + e.y * vec3(0.34, 0.50, 0.95) * 2.2) * ds; T *= exp(-dark * ds * vec3(0.72, 1.0, 1.32));
    }
  }
  L = pow(L * uEyeK * 1.3, vec3(1.4)); L = max(vec3(0.0), mix(vec3(dot(L, vec3(0.35, 0.45, 0.2))), L, 1.22)); outC = vec4(show(L) * uAmt, (1.0 - T.g) * uAmt);
}`;
// a star behind a black hole is seen twice, each image drawn out along the ring; the glare in the eye goes along with it
const GLARE = `precision highp float; out vec4 outC; uniform vec2 uPx, uLens; uniform vec4 uAt, uHow; uniform vec3 uTo, uHue; ${BOW}
void main() { vec2 q = (gl_FragCoord.xy * uPx * 2.0 - 1.0) * uLens; vec3 v = normalize(vec3(q, -1.0)), h = uHole.xyz, e = v - h * dot(v, h); float a = offHole(v); vec3 s = uTo; e /= max(length(e), 1.0e-6); float az = atan(length(cross(e, s)), dot(e, s)), g = 0.0;
  for (int k = 0; k < 2; k++) { float at = k == 0 ? uAt.x : uAt.y, z = max(0.0, (k == 0 ? az : BPI - az) - uAt.z), am = k == 0 ? uHow.x : uHow.y, d = length(vec2(a - at, 2.0 * sin(0.5 * z) * sin(min(a, at)))), x = max(d, 0.0012) / 0.0047; g += am * (0.95 / (1.0 + 0.05 * x * x) + 0.16 / (1.0 + 0.004 * x * x) + 0.022 * exp(-d * 4.0)); }
  outC = vec4(vec3(1.0, 0.95, 0.86) * uHue * g, 0.0); }`;
const BEAM = `precision highp float; out vec4 outC; uniform vec2 uPx, uLens; uniform mat3 uTurn; uniform vec3 uO, uAxis; uniform float uAmt, uR;
float beam(vec3 v, vec3 A) {          // a widening cone, met where the line of sight passes nearest its middle
  float av = dot(A, v), n = max(1.0 - av * av, 1.0e-4), s = clamp((dot(-uO, A) + av * dot(uO, v)) / n, uR, 1.0); vec3 p = uO + A * s; float u = dot(p, v), w = 0.45 * uR + 0.085 * s; vec3 e = p - v * max(u, 0.0);
  float x = dot(e, e) / (w * w); return (exp(-x * 1.4) + 0.5 * exp(-x * 9.0)) * pow(uR / s, 0.55) * (1.0 - s) * smoothstep(-w, w, u) / max(sqrt(n), 0.25); }
void main() { vec2 q = (gl_FragCoord.xy * uPx * 2.0 - 1.0) * uLens; vec3 v = uTurn * normalize(vec3(q, -1.0)); float d = length(uO - v * max(0.0, dot(uO, v))) / uR;
  float g = uAmt * (beam(v, uAxis) + beam(v, -uAxis)), k = 0.05 / (1.0 + 0.12 * d * d); vec3 c = vec3(0.42, 0.62, 1.0) * g + vec3(0.8, 0.9, 1.0) * g * g * 0.5 + vec3(0.5, 0.68, 1.0) * k; if (c.b < 0.002) discard; outC = vec4(pow(min(c, vec3(1.0)), vec3(0.8)), 0.0); }`;
const LINE_V = 'uniform mat3 uEye, uSpin; uniform vec2 uLens; uniform vec3 uO; uniform float uAmt; out float vA; void main() { vec3 p = uSpin * position, v = uEye * (p + uO); float r = length(position); vA = uAmt * smoothstep(1.0, 2.0, r) * (0.35 + 0.65 / (1.0 + 0.02 * r * r)); gl_Position = vec4(v.xy / uLens, 0.0, -v.z); }', LINE_F = 'precision highp float; in float vA; out vec4 outC; void main() { outC = vec4(vec3(0.36, 0.52, 0.95) * vA, 0.0); }';
const YOUNG_V = `in float aMag; in vec3 aCol; uniform mat3 uEye; uniform vec2 uLens; uniform float uDpr, uAmt; uniform vec3 uO; out vec3 vC; out float vR;
void main() { vec3 o = position - uO; float d = max(length(o), 1.0e-5); vec3 v = uEye * (o / d); float f = uAmt * pow(10.0, -0.4 * (aMag + 5.0 * log(d) / 2.302585)); if (v.z > -0.02 || f < 0.004) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 1.0; return; }
  float s = clamp(1.7 + pow(f, 0.42), 1.7, 8.0); vC = aCol * min(1.6, f * 1.25); vR = s; gl_PointSize = s * uDpr * 1.6; gl_Position = vec4(v.xy / -v.z / uLens, 0.0, 1.0); }`;

const dice = (n) => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const points = (n, f) => { const p = new Float32Array(3 * n), m = new Float32Array(n), c = new Float32Array(3 * n), g = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) { const [at, mag, col] = f(i); p.set(at, 3 * i); m[i] = mag; c.set(col, 3 * i); } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aMag', new THREE.BufferAttribute(m, 1)); g.setAttribute('aCol', new THREE.BufferAttribute(c, 3)); return g; };
export const NEAR = 85;          // pc: from here on the nebula is more than a grain of light, and is drawn

export function createSights({ renderer, layer, lite = false, colour }) {
  let gas = null, glare = null, crowd = null, beams = null, neb = null, grain = null, maker = null; const M = new THREE.Matrix3(), hold = new THREE.Vector2(), stage = new THREE.Scene(), eye = new THREE.Camera(); stage.matrixWorldAutoUpdate = false;
  const { shared, eyeU, bow } = layer, keep = (x) => { layer.gone.push(x); return x; };
  const box = (data, n) => { const t = keep(new THREE.Data3DTexture(data, n, n, n)); t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  const blank = box(new Uint8Array(4), 1), grainU = { value: blank }; blank.wrapS = blank.wrapT = blank.wrapR = THREE.RepeatWrapping;
  let bare = false;                                       // the noise could not be made: the gas goes without
  /** the worker that makes the noise, and the nebula */
  function make(cloud = null) {
    if (maker && !cloud) return; maker?.terminate(); const w = maker = new Worker(new URL('./cloud-worker.js', import.meta.url), { type: 'module' });
    w.onmessage = ({ data: d }) => { if (d.grain && !grain) { grain = box(d.grain, d.n); grain.wrapS = grain.wrapT = grain.wrapR = THREE.RepeatWrapping; grainU.value = grain; if (!cloud) w.terminate(); } else if (d.cloud) { neb.pic?.dispose(); neb.u.uCloud.value = neb.pic = box(d.cloud, d.n); neb.made = 1; if (d.last) w.terminate(); } else if (d.v !== undefined && neb && !neb.pic) neb.made = Math.min(0.99, d.v); };
    w.onerror = () => { w.terminate(); bare = true; if (neb) { neb.made = 1; neb.failed = true; } }; w.postMessage({ cloud });
  }
  /** a picture made at a part of the size, and laid on the sky */
  function pass(frag, u, order, k) {
    const rt = keep(new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false })), px = { value: new THREE.Vector2() }; rt.texture.generateMipmaps = false; const m = layer.mat(QUAD, frag, { ...u, uPx: px }, { blending: THREE.NoBlending }), mesh = new THREE.Mesh(layer.quad, m), on = layer.put(layer.mat(QUAD, LAID, { uPic: { value: rt.texture } }), order); mesh.frustumCulled = false; stage.add(mesh); on.visible = mesh.visible = false;
    return { u, mesh, on, k, render() { renderer.getDrawingBufferSize(hold); const k = Math.min(this.k, Math.sqrt((lite ? 1.1e5 : 3e5) / (hold.x * hold.y))), w = Math.ceil(hold.x * k), h = Math.ceil(hold.y * k); if (rt.width !== w || rt.height !== h) rt.setSize(w, h); px.value.set(1 / w, 1 / h); for (const c of stage.children) c.visible = c === mesh; const was = renderer.getRenderTarget(), clear = renderer.getClearAlpha(); renderer.setRenderTarget(rt); renderer.setClearAlpha(0); renderer.clear(); renderer.render(stage, eye); renderer.setClearAlpha(clear); renderer.setRenderTarget(was); on.visible = true; } };
  }
  const steps = (s, n, wide) => s.replaceAll('STEPS', String(n)).replaceAll('WIDE', wide.toFixed(2));
  /** what will be come to is begun: () => how much of it is ready */
  function ready(s) {
    if (s?.sight === 'cloud') { if (!neb) { const S = sight(s.id), r = dice(1656), n = lite ? 500 : 1100; neb = { S, made: 0, turn: S.sky, ...pass(steps(CLOUD, lite ? 70 : 120, lite ? 1.7 : 1), { uTurn: { value: new THREE.Matrix3() }, uO: { value: new THREE.Vector3() }, uCloud: { value: blank }, uGrain: grainU, uAmt: { value: 0 }, uEyeK: { value: 1 } }, 2, lite ? 0.42 : 0.6) }; make(lite ? [48, 72] : [56, 112]);
      // the young stars of the cluster: thickest about the four; each one's place is made up, how many there are about where is not
      neb.youngU = { ...eyeU, uEye: { value: M }, uO: neb.u.uO, uAmt: { value: 0 } }; const g = keep(points(n, () => { for (;;) { const d = 0.05 + 2.6 * r() ** 2.2, z = 2 * r() - 1, a = r() * 6.2832, c = Math.sqrt(1 - z * z), p = [d * c * Math.cos(a), d * c * Math.sin(a) * 1.5, d * z]; if (p[2] < face(p[0], p[1]) + 0.03) continue; const m = Math.min(9.5, 6.6 + 1.5 * (r() + r() + r() - 1.5) - 5.5 * r() ** 9); return [p, m, colour(m < 1 ? -0.1 : 0.5 + 1.1 * r())]; } }));
      neb.young = layer.put(layer.mat(YOUNG_V, layer.frag, neb.youngU), 3, g, THREE.Points); neb.young.visible = false; } const x = neb; return () => x.made; }
    if (s?.hole?.disc) { if (!grain) make(); return () => (grain || bare ? 1 : 0.5); } return () => 1;
  }
  const inTurn = (F, COL, out) => out.set(F[0], F[1], F[2], F[3], F[4], F[5], F[6], F[7], F[8]).multiply(COL);
  /** each frame, before the sky is drawn. o: { COL, EYE, pix, t (s), stars: how strong they are, place (pc) } */
  function frame(sys, at, o) {
    const s = sys.sight ? sys : null, H = s?.hole, B = H && sys.by[H.id], rel = B && at.map((x, i) => B.at[i] - x), d = rel && Math.hypot(...rel); layer.skyU.uMid.value.w = 0; layer.skyU.uSunR.value = 0;
    if (gas) gas.on.visible = false; if (glare) glare.visible = false; if (crowd) crowd.forEach((c) => { c.visible = false; }); if (beams) beams.forEach((c) => { c.visible = false; });
    const toEye = (v, l = Math.hypot(...v)) => new THREE.Vector3(...v).divideScalar(l).applyMatrix3(o.EYE);
    if (H?.disc) disc(sys, H, B, at, d, o); else if (H && o.bent) behind(sys, at, toEye(rel, d), o);
    if (s?.cap) pulsar(sys, at, o); cloud(o);
  }
  // ---- the star behind the hole: its face is drawn with the sky (SKY in ../space/draw.js), its glare here
  function behind(sys, at, h, o) {
    throng(sys.hole, o);
    const S = sys.star, v = at.map((x, i) => S.at[i] - x), l = Math.hypot(...v), to = new THREE.Vector3(...v).divideScalar(l).applyMatrix3(o.EYE), b = Math.atan2(new THREE.Vector3().crossVectors(to, h).length(), to.dot(h)), R = S.r / l; layer.skyU.uSunR.value = R; layer.skyU.uSunTo.value.copy(to); layer.skyU.uSunHue.value.set(...S.hue);
    if (!glare) glare = layer.put(layer.mat(QUAD, GLARE, { ...bow.u, uAt: { value: new THREE.Vector4() }, uHow: { value: new THREE.Vector4() }, uTo: { value: new THREE.Vector3() }, uHue: { value: new THREE.Vector3() } }), 900);
    const x = bow.seen(Math.max(b, 1e-5)), y = bow.seen(Math.max(b, 1e-5), true), u = glare.material.uniforms, soft = (m) => Math.min(1.5, m) ** 0.4; glare.visible = o.glass === null; u.uAt.value.set(x.a, y.a, b < R ? Math.PI : Math.asin(R / b), 0); u.uHow.value.set(0.72 * soft(x.more), 0.72 * soft(y.more), 0, 0); u.uHue.value.set(...S.hue); u.uTo.value.copy(to).addScaledVector(h, -to.dot(h)).normalize();
  }
  function throng(H, o) {
    // at the middle of the Galaxy a crowd: some ten million stars within three light years, of which the brightest are drawn; and all about, the thick of the Galaxy. Elsewhere, the common faint stars that no list from here holds: as many as there would be, each by itself made up
    if (!crowd) { const mid = !!H.disc, r = dice(8178), n = mid ? (lite ? 2600 : 6500) : lite ? 3500 : 8000, P = pole(), q = [P.x, P.y, P.n]; crowd = [0, 1].map((k) => layer.put(layer.mat(layer.vert, layer.frag, { ...eyeU, ...bow.u, uGain: { value: 3 }, uOther: { value: !!k } }), 1, crowd?.[0] || keep(points(n, () => { const z = mid ? (r() + r() + r() - 1.5) * (r() < 0.45 ? 0.35 : 1.25) : r() < 0.4 ? (r() + r() + r() - 1.5) * 0.5 : 2 * r() - 1, a = r() * 6.2832, c = Math.sqrt(Math.max(0, 1 - Math.min(1, z * z))), hot = r() < 0.1, v = [0, 1, 2].map((i) => q[0][i] * c * Math.cos(a) + q[1][i] * c * Math.sin(a) + q[2][i] * Math.max(-1, Math.min(1, z))); return [v, mid ? 6.4 + 1.25 * Math.log2(Math.max(0.004, r())) : 5.7 + 0.62 * Math.log2(Math.max(2e-4, r())), colour(hot ? -0.2 : mid ? 0.7 + 0.9 * r() : 0.2 + 1.2 * r())]; })), THREE.Points)); crowd[1].geometry = crowd[0].geometry; }
    crowd.forEach((c, k) => { c.visible = !k || bow.u.uBent.value; c.material.uniforms.uGain.value = 3 * o.stars; }); }
  function disc(sys, H, B, at, d, o) {
    throng(H, o); const n = pole().n; layer.skyU.uMid.value.set(...toEye3(n, o.EYE), 1);
    if (!grain) make(); if (!gas) gas = pass(steps(GAS, lite ? 90 : 150, lite ? 1.6 : 1), { uTurn: { value: new THREE.Matrix3() }, uO: { value: new THREE.Vector3() }, uTime: { value: 0 }, uGrain: grainU }, 5, lite ? 0.4 : 0.6);
    if (17 * H.rs / d < 2 * o.pix || d < 1.05 * H.rs) return; const F = sys.turn(B), r = [0, 1, 2].map((i) => (at[i] - B.at[i]) / H.rs); inTurn(F, o.COL, gas.u.uTurn.value); gas.u.uO.value.set(F[0] * r[0] + F[1] * r[1] + F[2] * r[2], F[3] * r[0] + F[4] * r[1] + F[5] * r[2], F[6] * r[0] + F[7] * r[1] + F[8] * r[2]); gas.u.uTime.value = (B.then / 1000) % 1.5e6; gas.render();
  }
  const toEye3 = (v, E) => new THREE.Vector3(...v).applyMatrix3(E).toArray();
  // the north of the Galaxy, in these axes, and two ways across it
  let P9 = null; function pole() { if (P9) return P9; const n = new THREE.Vector3(...skyWay(192.8595, 27.1283)), x = new THREE.Vector3().crossVectors(n, new THREE.Vector3(0, 1, 0)).normalize(), y = new THREE.Vector3().crossVectors(n, x); P9 = { n: n.toArray(), x: x.toArray(), y: y.toArray() }; return P9; }
  function pulsar(sys, at, o) {
    const S = sys.star, rel = at.map((x, i) => (S.at[i] - x)), F = sys.turn(S), k = sys.cap, ax = [0, 1, 2].map((q) => F[q] * Math.sin(k.lean) + F[6 + q] * Math.cos(k.lean)), LONG = 5200, d = Math.hypot(...rel);
    if (!beams) {
      const quad = layer.put(layer.mat(QUAD, BEAM, { uTurn: { value: new THREE.Matrix3() }, uO: { value: new THREE.Vector3() }, uAxis: { value: new THREE.Vector3() }, uAmt: { value: 1 }, uR: { value: 12 / LONG } }), 6), p = [];
      // the lines of its pull on iron: r = L sin^2 of the angle from the leaning axis
      for (const [L, n] of [[4, 8], [9, 10], [20, 12]]) for (let j = 0; j < n; j++) { const a = (j + (L === 9 ? 0.5 : 0)) / n * 6.2832, at0 = Math.asin(Math.sqrt(1 / L)); let was = null; for (let q = 0; q <= 48; q++) { const th = at0 + (Math.PI - 2 * at0) * q / 48, r = L * Math.sin(th) ** 2, v = [r * Math.sin(th) * Math.cos(a), r * Math.sin(th) * Math.sin(a), r * Math.cos(th)]; if (was) p.push(...was, ...v); was = v; } }
      const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); beams = [quad, layer.put(layer.mat(LINE_V, LINE_F, { uEye: eyeU.uEye, uSpin: { value: new THREE.Matrix3() }, uO: { value: new THREE.Vector3() }, uAmt: { value: 0.2 } }), 7, g, THREE.LineSegments)];
    }
    const [q, l] = beams, u = q.material.uniforms, w = l.material.uniforms; q.visible = d < 4e6; l.visible = d < 4e5; u.uTurn.value.copy(o.COL); u.uO.value.set(...rel.map((x) => x / LONG)); u.uAxis.value.set(...ax);
    // when one goes over the ship it is felt, never a flash: the nearer the eye is to its middle, the less of it is drawn
    const on = Math.abs(ax.reduce((s, x, i) => s + x * rel[i], 0) / d); u.uAmt.value = 0.8 * (1 - 0.8 * Math.min(1, Math.max(0, (on - 0.9) / 0.09)));
    const Z = new THREE.Vector3(...ax), X = new THREE.Vector3(F[3], F[4], F[5]), Y = new THREE.Vector3().crossVectors(Z, X), r = S.r; w.uSpin.value.set(X.x * r, Y.x * r, Z.x * r, X.y * r, Y.y * r, Z.y * r, X.z * r, Y.z * r, Z.z * r); w.uO.value.set(...rel); w.uAmt.value = 0.22 * Math.min(1, 30 * S.r * 8 / d);
  }
  function cloud(o) {
    if (!neb) return; const e = neb.S.mid.map((x, i) => o.place[i] - x), d = Math.hypot(...e), on = neb.made >= 1 && !neb.failed && neb.pic && d < NEAR; neb.young.visible = !!on; if (!on) { neb.on.visible = false; return; }
    const { east, north, away } = neb.turn, F = [...east, ...north, ...away.map((x) => -x)], seen = neb.seen = Math.min(1, (neb.seen || 0) + (o.dt > 0 ? o.dt / 1.5 : 1)), k = seen * Math.min(1, (NEAR - d) / 25) * (1 - o.light) ** 2; inTurn(F, o.COL, neb.u.uTurn.value); neb.u.uO.value.set(F[0] * e[0] + F[1] * e[1] + F[2] * e[2], F[3] * e[0] + F[4] * e[1] + F[5] * e[2], F[6] * e[0] + F[7] * e[1] + F[8] * e[2]);
    // (the cluster's places are east, north, toward the Sun: its eye is turned the same way)
    M.set(...F).transpose().premultiply(o.EYE); neb.youngU.uAmt.value = 260 * o.stars * k; neb.u.uAmt.value = k; neb.u.uEyeK.value = 1.0 + 1.6 * Math.min(1, Math.max(0, (d - 0.4) / 4)); neb.render();          // (the eye gets used to how dim it is from far off)
  }
  return { ready, frame, dispose() { maker?.terminate(); } };
}
