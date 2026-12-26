// rope-art.js — CORDS, DRAWN (rope.js): each a ribbon that turns to the eye, twisted hemp close by and never thinner than can be
// seen from far off. What is slack hangs in its own curve; a kite's line bows a little with the wind. And a kite's tail, which
// is only drawn: rope.js counts what it does.
import * as THREE from 'three';

const N = 28, V = `attribute vec2 aQ; varying vec2 vQ; varying float vD; void main() { vQ = aQ; vec4 p = viewMatrix * vec4(position, 1.0); vD = -p.z; gl_Position = projectionMatrix * p; }`;
const F = `varying vec2 vQ; varying float vD; uniform vec3 uC; uniform float uDay, uBow; void main() {
  float r = 1.0 - vQ.x * vQ.x, t = 0.5 + 0.5 * sin(vQ.y * 260.0 + vQ.x * 2.4), k = mix(1.0, 0.62 + 0.5 * t, smoothstep(6.0, 1.5, vD)); vec3 c = uC * (0.45 + 0.6 * sqrt(max(r, 0.0))) * k;
  if (uBow > 0.5) { float b = abs(fract(vQ.y * 2.6) - 0.5) * 2.0; if (abs(vQ.x) > max(0.14, 1.0 - b * 1.7)) discard; c = mix(vec3(0.62, 0.10, 0.07), vec3(0.90, 0.78, 0.45), step(0.5, fract(vQ.y * 1.3))); }
  gl_FragColor = vec4(c * mix(0.12, 1.0, uDay), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
/** the way a cord of length `l` lies between two places: straight when it is taut, hanging when it is not, and not through the ground */
export function way(a, b, l, floor = null, n = N) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), s = l > d ? Math.min(l * 0.5, Math.sqrt(0.375 * (l - d) * Math.max(d, l * 0.2))) : 0, out = [];
  for (let k = 0; k < n; k++) { const t = k / (n - 1), p = [0, 1, 2].map((q) => a[q] + (b[q] - a[q]) * t); p[1] -= 4 * s * t * (1 - t); if (floor) p[1] = Math.max(p[1], floor(p[0], p[2]) + 0.015); out.push(p); }
  return out;
}
export function createRopeArt(scene) {
  const day = { value: 1 }, mat = (c, bow) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: F, uniforms: { uC: { value: new THREE.Color(c) }, uDay: day, uBow: { value: bow } }, side: THREE.DoubleSide }), hemp = mat('#a98d5c', 0), silk = mat('#d9d2bd', 0), tail = mat('#a02018', 1), all = []; let time = 0;
  const ribbon = () => { const g = new THREE.BufferGeometry(), i = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aQ', new THREE.BufferAttribute(new Float32Array(N * 4), 2).setUsage(THREE.DynamicDrawUsage)); for (let k = 0; k + 1 < N; k++) i.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 2, k * 2 + 1, k * 2 + 3); g.setIndex(i); const m = new THREE.Mesh(g, hemp); m.frustumCulled = false; scene.add(m); all.push(m); return m; };
  const lay = (m, pts, half, least, eye) => { const P = m.geometry.attributes.position, Q = m.geometry.attributes.aQ; let s = 0; pts.forEach((p, k) => { const q = pts[Math.min(k + 1, N - 1)], r = pts[Math.max(0, k - 1)], d = [q[0] - r[0], q[1] - r[1], q[2] - r[2]], e = [eye.x - p[0], eye.y - p[1], eye.z - p[2]], c = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]], l = Math.hypot(...c) || 1, w = Math.max(half, Math.hypot(...e) * least) / l; if (k) s += Math.hypot(p[0] - r[0], p[1] - r[1], p[2] - r[2]) / (k < N - 1 ? 2 : 1); for (const g of [0, 1]) { const u = g * 2 - 1; P.setXYZ(k * 2 + g, p[0] + c[0] * w * u, p[1] + c[1] * w * u, p[2] + c[2] * w * u); Q.setXY(k * 2 + g, u, s); } }); P.needsUpdate = Q.needsUpdate = true; };
  return {
    update(cords, dt, eye, { pale = true, wind = [0, 0, 0], floor = null } = {}) {
      time += dt; day.value = pale ? 1 : 0.35; let n = 0; const next = (m) => { const o = all[n] || ribbon(); n += 1; o.material = m; o.visible = true; return o; };
      for (const c of cords) {
        if (c.pts) { const p = [...c.pts]; if (c.slack > 0.05) p.splice(0, 2, ...way(p[0], p[1], Math.hypot(...p[0].map((v, k) => v - p[1][k])) + c.slack, floor, 7)); while (p.length < N) p.push(p.at(-1)); lay(next(hemp), p.slice(0, N), 0.011, 0.0006, eye); continue; }
        const line = c.kind === 'hand', pts = way(c.a, c.b, line && c.l ? Math.max(c.l, Math.hypot(...c.a.map((v, k) => v - c.b[k])) * 1.004) : c.l, floor); lay(next(line ? silk : hemp), pts, line ? 0.0022 : 0.011, line ? 0.0007 : 0.0006, eye);
        if (!line) continue; const b = c.body, lo = Math.min(...b.parts.flatMap((x) => (x.hull.verts || []).map((v) => v[1] + x.p[1]))), foot = [0, 1, 2].map((k) => b.p[k] + c.up[k] * lo), w = [wind[0] - b.v[0], wind[1] - b.v[1] - 1.6, wind[2] - b.v[2]], l = Math.hypot(...w) || 1, sd = Math.hypot(w[0], w[2]) || 1, long = Math.min(4, 2.2 * (c.up[1] || 1) + 1.6), p = [];
        for (let k = 0; k < N; k++) { const t = k / (N - 1), s = t * long, a = 0.22 * t * Math.sin(s * 3.1 - time * 6.5) + 0.1 * t * Math.sin(s * 5.3 - time * 9), q = foot.map((v, i) => v + w[i] / l * s); q[0] += -w[2] / sd * a; q[2] += w[0] / sd * a; q[1] += a * 0.5; if (floor) q[1] = Math.max(q[1], floor(q[0], q[2]) + 0.02); p.push(q); } lay(next(tail), p, 0.05, 0.0011, eye);
      }
      for (let k = n; k < all.length; k++) all[k].visible = false;
    },
    dispose() { for (const m of all) { scene.remove(m); m.geometry.dispose(); } hemp.dispose(); silk.dispose(); tail.dispose(); },
  };
}
