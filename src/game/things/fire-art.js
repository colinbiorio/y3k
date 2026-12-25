// fire-art.js — FLAMES, SMOKE AND SPARKS OF WHAT BURNS (fire.js), DRAWN. Each is a card that keeps its face to the eye, and what
// is on it is arithmetic: a tongue drawn out by a noise that runs upward, white-gold low down and red where it tears off;
// smoke that widens, thins and leans as it goes. All flames are one draw, and all smoke another.
import * as THREE from 'three';
import { flameOf, hearths } from './fire.js';
import { add, mv } from './hull.js';

const NOISE = `float h1(vec2 p) { p = fract(p * vec2(0.1031, 0.11369)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
float n2(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p) { return n2(p) * 0.55 + n2(p * 2.1 + 5.3) * 0.28 + n2(p * 4.3 + 1.7) * 0.17; }`;
// iA: its foot, and how high; iB: how wide, its own number, how much of it there is, how old (smoke)
const V = `attribute vec4 iA; attribute vec4 iB; varying vec2 vUv; varying vec4 vB; varying float vH; uniform float uLean;
void main() { vUv = uv; vB = iB; vH = iA.w; vec3 to = cameraPosition - iA.xyz; vec2 f = normalize(to.xz + vec2(1e-4)); vec3 side = vec3(f.y, 0.0, -f.x), up = vec3(0.0, 1.0, 0.0);
  float down = clamp(normalize(to).y, 0.0, 1.0); up = normalize(mix(up, -vec3(f.x, 0.0, f.y), down * down * 0.75));       // looked down on, it leans back to be seen
  vec3 p = iA.xyz + side * position.x * iB.x + up * position.y * iA.w; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
const FLAME = `varying vec2 vUv; varying vec4 vB; varying float vH; uniform float uTime; ${NOISE}
void main() { float t = uTime * (1.5 + 0.5 / max(0.25, sqrt(vH))), s = vB.y * 37.0, x = (vUv.x - 0.5) * 2.0, y = vUv.y;
  x += (fb(vec2(y * 1.7 - t * 0.9, s)) - 0.5) * 1.1 * y; float n = fb(vec2(x * 1.6 + s, y * 2.3 - t * 1.5)), m = fb(vec2(x * 3.6 - s, y * 4.6 - t * 2.4));
  float wide = mix(0.62, 0.05, pow(y, 0.8)) * smoothstep(-0.03, 0.12, y), body = 1.0 - abs(x) / max(0.03, wide), f = body + (n - 0.52) * 2.0 * (0.25 + y) + (m - 0.5) * 0.8 * y - y * y * 0.75;
  float a = smoothstep(0.02, 0.42, f) * smoothstep(1.0, 0.72, y) * vB.z, hot = clamp(f * 1.15 - y * 0.55, 0.0, 1.0);
  vec3 c = mix(vec3(0.75, 0.1, 0.015), vec3(1.0, 0.36, 0.05), smoothstep(0.0, 0.4, hot)); c = mix(c, vec3(1.0, 0.72, 0.26), smoothstep(0.35, 0.75, hot)); c = mix(c, vec3(1.0, 0.92, 0.66), smoothstep(0.75, 1.0, hot));
  c = mix(vec3(0.2, 0.3, 0.8), c, smoothstep(0.0, 0.1, y)); a *= mix(0.45, 1.0, smoothstep(0.0, 0.14, y)); if (a < 0.004) discard; gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * 0.55); }`;
const SMOKE = `varying vec2 vUv; varying vec4 vB; uniform float uTime, uDay; ${NOISE}
void main() { vec2 q = (vUv - 0.5) * 2.0; float r = length(q), s = vB.y * 53.0, n = fb(q * 1.5 + vec2(s, s * 0.7 - uTime * 0.22)), a = smoothstep(1.0, 0.15, r + (n - 0.5) * 1.1) * vB.z * (0.55 + 0.7 * n);
  if (a < 0.004) discard; vec3 c = mix(vec3(0.045, 0.043, 0.045), vec3(0.42, 0.41, 0.4), uDay) * (0.75 + 0.5 * n); c += vec3(0.5, 0.16, 0.03) * vB.w * (1.0 - vUv.y) * 0.5; gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a); }`;
const SPARK = `attribute float aL; varying float vL; void main() { vL = aL; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_PointSize = clamp(9.0 / -p.z, 1.0, 5.0) * step(0.001, aL); gl_Position = projectionMatrix * p; }`;
const OVER = { transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };

export function createFireArt(scene, { lite = false } = {}) {
  const FL = lite ? 56 : 170, SM = lite ? 24 : 60, SP = lite ? 24 : 70, time = { value: 0 }, day = { value: 0 }, all = [], puffs = [], sparks = Array.from({ length: SP }, () => ({ l: 0, p: [0, 0, 0], v: [0, 0, 0] })); let owed = 0, struck = 0;
  const cards = (n, y, fragmentShader, order) => {
    const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); if (y) q.translate(0, y, 0); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage), b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', a); g.setAttribute('iB', b); g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ vertexShader: V, fragmentShader, uniforms: { uTime: time, uDay: day, uLean: { value: 0 } }, ...OVER }), o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; o.userData.isleShadow = false; scene.add(o); all.push(g, m); return { o, g, a, b };
  };
  const smoke = cards(SM, 0, SMOKE, 16), flame = cards(FL, 0.5, FLAME, 17), sg = new THREE.BufferGeometry(), sp = new THREE.BufferAttribute(new Float32Array(SP * 3), 3), sl = new THREE.BufferAttribute(new Float32Array(SP), 1); sg.setAttribute('position', sp); sg.setAttribute('aL', sl);
  const sm = new THREE.ShaderMaterial({ vertexShader: SPARK, fragmentShader: 'varying float vL; void main() { float d = length(gl_PointCoord - 0.5) * 2.0, a = smoothstep(1.0, 0.2, d) * vL; gl_FragColor = vec4(vec3(1.0, 0.62, 0.22) * a, a * 0.4); }', ...OVER }), so = new THREE.Points(sg, sm); so.frustumCulled = false; so.renderOrder = 18; so.userData.isleShadow = false; scene.add(so); all.push(sg, sm);
  const rnd = (s) => { const x = Math.sin(s * 91.7 + 3.1) * 43758.5; return x - Math.floor(x); }, light = { p: [0, 0, 0], k: 0 }, lights = [];
  return {
    light, lights,
    /** `flames`: things.js flames(); `pale`: is it day */
    update(flames, dt, { pale = false } = {}) {
      time.value += dt; day.value = pale ? 1 : 0.12; let n = 0, kw = 0, mid = [0, 0, 0]; const from = [];
      for (const f of flames) {
        const S = hearths(f.x), each = f.kw / S.length, thin = Math.max(0.03, f.x.thin * (1 - f.x.burnt)), born = Math.min(1, (f.x.seen = (f.x.seen || 0) + dt) / 2.5); kw += f.kw; mid = add(mid, f.o.p, f.kw);
        S.forEach((s, k) => { const w = add(f.o.p, mv(f.o.m, s)), wick = f.x.of === 'wax', l = (wick ? 0.055 : Math.min(flameOf(each), 3.4)) * (0.6 + 0.7 * rnd(f.x.uid + k * 3.7)) * (0.35 + 0.65 * born), y = wick ? f.o.hi - 0.004 : Math.max(w[1] - thin * 0.3, f.b.lo - 0.02); from.push([w[0], y, w[2], l, f.x.uid + k * 0.31, wick]); });
      }
      from.sort((a, b) => b[3] - a[3]); const per = from.length * 3 <= FL ? 3 : from.length * 2 <= FL ? 2 : 1;
      for (const [x, y, z, l, id, wick] of from) for (let k = 0; k < (wick ? 1 : per) && n < FL; k++) { const s = rnd(id * 7.3 + k * 13.1), a = s * 6.28, r = l * (k ? 0.22 : 0.05), h = l * (k ? 0.62 + 0.4 * s : 1.12) * (0.9 + 0.1 * Math.sin(time.value * (5 + s * 4) + s * 40)); flame.a.setXYZW(n, x + Math.cos(a) * r, y, z + Math.sin(a) * r, h); flame.b.setXYZW(n, wick ? h * 0.5 : Math.min(2.6, h * 0.8 + 0.06), s, k ? 0.7 : 0.88, 0); n += 1; }
      flame.g.instanceCount = n; flame.a.needsUpdate = flame.b.needsUpdate = true;
      // smoke, by how much burns; sparks, now and then
      owed = Math.min(3, owed + dt * Math.min(9, 0.5 + Math.sqrt(kw) * 0.16) * (kw > 0)); struck = Math.min(4, struck + dt * Math.min(40, Math.sqrt(kw) * 0.7));
      const pick = () => from[Math.floor(Math.random() * Math.min(from.length, 24))];
      while (owed >= 1) { owed -= 1; if (from.length && puffs.length < SM) { const f = pick(), s = Math.random(); puffs.push({ p: [f[0], f[1] + f[3] * 0.75, f[2]], v: 0.8 + Math.min(2.4, f[3] * 0.7), w: 0.18 + f[3] * 0.34, t: 0, s, life: 4.5 + 3 * s }); } }
      while (struck >= 1) { struck -= 1; const f = from.length && pick(), e = sparks.find((x) => x.l <= 0); if (f && e) { e.l = 1; e.p = [f[0] + (Math.random() - 0.5) * 0.2, f[1] + f[3] * 0.3, f[2] + (Math.random() - 0.5) * 0.2]; e.v = [(Math.random() - 0.5) * 0.7, 1.2 + Math.random() * 1.6, (Math.random() - 0.5) * 0.7]; e.k = 0.5 + Math.random() * 0.8; } }
      let m = 0; for (const p of [...puffs]) { p.t += dt; if (p.t > p.life) { puffs.splice(puffs.indexOf(p), 1); continue; } const u = p.t / p.life; p.p[1] += p.v * dt * (1 - 0.55 * u); p.p[0] += (0.16 + 0.12 * Math.sin(p.s * 30 + p.t)) * dt * (1 + u * 2); const w = p.w * (1 + 5 * u); smoke.a.setXYZW(m, ...p.p, w); smoke.b.setXYZW(m, w, p.s, 0.34 * Math.min(1, p.t * 1.6) * (1 - u) ** 1.4, (1 - u) ** 5); m += 1; }
      smoke.g.instanceCount = m; smoke.a.needsUpdate = smoke.b.needsUpdate = true;
      sparks.forEach((e, i) => { if (e.l > 0) { e.l -= dt * e.k; e.v[0] += (Math.random() - 0.5) * 5 * dt; e.v[2] += (Math.random() - 0.5) * 5 * dt; for (let k = 0; k < 3; k++) e.p[k] += e.v[k] * dt; } sp.setXYZ(i, ...e.p); sl.setX(i, Math.max(0, e.l)); }); sp.needsUpdate = sl.needsUpdate = true;
      // and by where they are: the flames within two metres of one another are one lamp
      lights.length = 0; for (const f of flames) { const p = f.o.p; let g = lights.find((l) => Math.hypot(l.p[0] / l.w - p[0], l.p[1] / l.w - p[1], l.p[2] / l.w - p[2]) < 1.2); if (!g) lights.push(g = { p: [0, 0, 0], w: 0, kw: 0 }); const w = f.kw + 0.01; g.p = add(g.p, p, w); g.w += w; g.kw += f.kw; }
      lights.forEach((l, i) => { const s = time.value * 7 + i * 5.3; l.p = [l.p[0] / l.w, l.p[1] / l.w + 0.12 + 0.3 * Math.min(1, l.kw / 60), l.p[2] / l.w]; l.k = Math.min(2.2, Math.max(0.17, Math.sqrt(l.kw / 400))) * (0.93 + 0.05 * Math.sin(s * 1.6) + 0.04 * Math.sin(s * 2.7 + 1)); });
      const t = time.value; light.k = kw > 0 ? Math.min(2.2, Math.sqrt(kw / 400)) * (0.86 + 0.09 * Math.sin(t * 11.3) + 0.07 * Math.sin(t * 17.9 + 1) + 0.05 * Math.sin(t * 5.1)) : 0; if (kw > 0) light.p = [mid[0] / kw, mid[1] / kw + 0.5, mid[2] / kw];
      return n || m || sparks.some((e) => e.l > 0);
    },
    read: () => ({ flames: flame.g.instanceCount, smoke: smoke.g.instanceCount }),
    dispose() { scene.remove(smoke.o, flame.o, so); for (const x of all) x.dispose(); },
  };
}
