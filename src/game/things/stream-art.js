// stream-art.js — WATER THAT RUNS AND FALLS, DRAWN (stream.js): one ribbon a stream, as wide as so much water is at the speed it has
// there (so it draws in as it falls), its marks carried down with it; and drops thrown from what it lands on. All arithmetic.
import * as THREE from 'three';
import { MAX_STREAMS } from '../../build.mjs';

const N = 100, V = `attribute vec3 aQ; varying vec3 vQ; varying float vF; void main() { vQ = aQ; vec4 p = viewMatrix * vec4(position, 1.0); vF = -p.z; gl_Position = projectionMatrix * p; }`;
const F = `varying vec3 vQ; varying float vF; uniform float uTime, uDay;
float h(vec2 p) { p = fract(p * vec2(0.1031, 0.11369)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
float n(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main() { float x = vQ.x, s = vQ.y - uTime, a = n(vec2(x * 5.0 + 3.0, s * 7.0)) * 0.6 + n(vec2(x * 13.0, s * 15.0)) * 0.4, e = 1.0 - abs(x), fall = vQ.z;
  float foam = smoothstep(0.5 - 0.18 * fall, 0.85, a + 0.25 * fall * (1.0 - e)), body = smoothstep(0.0, 0.22, e + (a - 0.5) * 0.5 * fall);
  vec3 c = mix(vec3(0.10, 0.22, 0.24), vec3(0.86, 0.93, 0.95), foam * 0.8 + 0.12) * mix(0.16, 1.0, uDay); float al = body * mix(0.42, 0.9, foam); if (al < 0.01) discard; gl_FragColor = vec4(c, al);
  #include <colorspace_fragment>
}`;
export function createStreamArt(scene, { lite = false } = {}) {
  const time = { value: 0 }, day = { value: 1 }, DROPS = lite ? 60 : 180, m = new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: F, uniforms: { uTime: time, uDay: day }, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const ribbon = () => { const g = new THREE.BufferGeometry(), at = (k) => new THREE.BufferAttribute(new Float32Array(N * 2 * k), k).setUsage(THREE.DynamicDrawUsage), i = []; g.setAttribute('position', at(3)); g.setAttribute('aQ', at(3)); for (let k = 0; k < N - 1; k++) i.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 2, k * 2 + 1, k * 2 + 3); g.setIndex(i); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.visible = false; o.renderOrder = 14; o.userData.isleShadow = false; scene.add(o); return o; };
  const all = [], drops = Array.from({ length: DROPS }, () => ({ l: 0, p: [0, 0, 0], v: [0, 0, 0] })), dg = new THREE.BufferGeometry(), dp = new THREE.BufferAttribute(new Float32Array(DROPS * 3), 3), dl = new THREE.BufferAttribute(new Float32Array(DROPS), 1); dg.setAttribute('position', dp); dg.setAttribute('aL', dl);
  const dm = new THREE.ShaderMaterial({ vertexShader: 'attribute float aL; varying float vL; void main() { vL = aL; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_PointSize = clamp(26.0 / -p.z, 1.5, 9.0) * step(0.001, aL); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float vL; uniform float uDay; void main() { float a = smoothstep(1.0, 0.3, length(gl_PointCoord - 0.5) * 2.0) * min(1.0, vL * 2.0) * 0.6; if (a < 0.01) discard; gl_FragColor = vec4(vec3(0.86, 0.93, 0.96) * mix(0.16, 1.0, uDay), a); }', uniforms: { uDay: day }, transparent: true, depthWrite: false, toneMapped: false });
  const spray = new THREE.Points(dg, dm); spray.frustumCulled = false; spray.renderOrder = 15; spray.visible = false; scene.add(spray); let owed = 0;
  return {
    update(list, dt, eye, { pale = false } = {}) {
      time.value += dt; day.value = pale ? 1 : 0.35;
      while (all.length < Math.min(list.length, MAX_STREAMS * 6)) all.push(ribbon());
      all.forEach((o, i) => {
        const s = list[i]; o.visible = !!s; if (!s) return; const P = o.geometry.attributes.position, Q = o.geometry.attributes.aQ, pts = s.pts.slice(0, N), side = [0, 0, 0]; let age = 0;
        for (let k = 0; k < N; k++) {
          const j = Math.min(k, pts.length - 1), p = pts[j], q = pts[Math.min(j + 1, pts.length - 1)], r = pts[Math.max(0, j - 1)], d = [q[0] - r[0], q[1] - r[1], q[2] - r[2]], v = Math.max(0.6, s.v[j]), run = j < 2;
          if (k < pts.length) { if (j) age += Math.hypot(p[0] - r[0], p[1] - r[1], p[2] - r[2]) / v; const to = [eye.x - p[0], eye.y - p[1], eye.z - p[2]], c = run ? [d[2], 0, -d[0]] : [d[1] * to[2] - d[2] * to[1], d[2] * to[0] - d[0] * to[2], d[0] * to[1] - d[1] * to[0]], l = Math.hypot(...c) || 1; const w = run ? Math.min(0.42, Math.sqrt(s.q / 1000 / v) * 1.1) : Math.sqrt(s.q / 1000 / v) * (0.75 + 0.18 * Math.min(1, j / 14)); for (let c0 = 0; c0 < 3; c0++) side[c0] = c[c0] / l * w; if (j > 1 && side[0] * o.userData.x + side[2] * o.userData.z < 0) for (let c0 = 0; c0 < 3; c0++) side[c0] *= -1; o.userData.x = side[0]; o.userData.z = side[2]; }
          for (const sg of [0, 1]) { const at = k * 2 + sg, u = sg * 2 - 1; P.setXYZ(at, p[0] + side[0] * u, p[1] + side[1] * u + (run ? 0.03 : 0), p[2] + side[2] * u); Q.setXYZ(at, u, age, run ? 0 : Math.min(1, j / 10)); }
        }
        P.needsUpdate = Q.needsUpdate = true;
      });
      // drops, from where it lands
      const from = list.flatMap((s) => [...s.hits.map((h) => [h.x, s.q, 1.6]), ...(s.end ? [[s.end, s.q, 1.3]] : [])]); owed = from.length ? Math.min(12, owed + dt * Math.min(DROPS * 1.4, 20 + from.reduce((n, f) => n + f[1], 0) * 0.5)) : 0;
      while (owed >= 1) { owed -= 1; const e = drops.find((x) => x.l <= 0), f = from[Math.floor(Math.random() * from.length)]; if (!e) break; const a = Math.random() * 6.283, w = 0.3 + Math.random() * f[2]; e.l = 0.35 + Math.random() * 0.4; e.p = [f[0][0], f[0][1] + 0.03, f[0][2]]; e.v = [Math.cos(a) * w, 0.6 + Math.random() * 1.9, Math.sin(a) * w]; }
      let n = 0; drops.forEach((e, i) => { if (e.l > 0) { e.l -= dt; e.v[1] -= 9.81 * dt; for (let c = 0; c < 3; c++) e.p[c] += e.v[c] * dt; n += 1; } dp.setXYZ(i, ...e.p); dl.setX(i, Math.max(0, e.l)); }); spray.visible = n > 0; dp.needsUpdate = dl.needsUpdate = true;
    },
    dispose() { for (const o of all) { scene.remove(o); o.geometry.dispose(); } scene.remove(spray); dg.dispose(); m.dispose(); dm.dispose(); },
  };
}
