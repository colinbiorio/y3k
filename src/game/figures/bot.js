// bot.js — THE SPARRING BOTS (../fight.js), made by the hand that made the figures: a lamp of glazed plates laid over one
// another like the scales of a bud, the light of its level in the joints between them; hung in two rings of bronze marked
// off in degrees, as an astronomer's sphere is; and one eye, an iris of thin leaves that opens as it looks and shuts to a
// point as it is about to strike. It is as big as it ever was (a sphere of 1, drawn as big as the fight says), so what hits
// it is what is seen to.
import * as THREE from 'three';
import { plateStuff } from './stuffs.js';

// one plate of a sphere, between two latitudes and as far round as `half`, bowed at its foot like a petal: thick, its rim turned in
function petal(out, lat0, lat1, mid, half, r, n, m) {
  const P = [], base = out.pos.length / 3; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const u = (2 * i) / n - 1, v = j / m, edge = Math.min(1, Math.min(1 - Math.abs(u), v, 1 - v) * 9), lo = lat0 + (lat1 - lat0) * 0.42 * Math.abs(u) ** 2.4, la = lo + (lat1 - lo) * v, lo2 = mid + (half * u) / Math.max(0.35, 1), R = r - 0.055 * (1 - Math.sqrt(Math.max(0, 1 - (1 - edge) ** 2))) + 0.02 * (1 - v); const c = Math.cos(la); let x = c * Math.sin(lo2), y = Math.sin(la), z = c * Math.cos(lo2); const an = Math.acos(Math.min(1, z)), to = 0.60; if (an < to) { const q = Math.hypot(x, y) || 1e-6, k = Math.sin(to) / q; x *= k; y *= k; z = Math.cos(to); } P.push([R * x, R * y, R * z]); }                // (none of it over the eye)
  for (const p of P) out.pos.push(...p); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = base + j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; out.idx.push(a, b, c, b, d, c); }
}
const built = (o) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3)); g.setIndex(o.idx); g.computeVertexNormals(); return g; };
// a ring marked off in degrees: a band with a notch at every sixth of a sign, deeper at each quarter
export function degrees(R, w, t, n) {
  const pos = [], idx = [], S = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI, notch = i % 6 === 0 ? 0.30 : i % 2 ? 0 : 0.12, q = i % (n / 4) === 0 ? 1.35 : 1; for (const [x, y] of S) { const r = R + x * t * (x > 0 ? 1 - notch : 1) * q; pos.push(Math.cos(a) * r, Math.sin(a) * r, y * w * q); } }
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = 4 * i + k, b = 4 * i + ((k + 1) % 4), c = 4 * ((i + 1) % n) + k, d = 4 * ((i + 1) % n) + ((k + 1) % 4); idx.push(a, b, c, b, d, c); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const f = g.toNonIndexed(); g.dispose(); f.computeVertexNormals(); return f;
}
/** What every bot shares. `keep(geometry)` puts it with what the fight throws away when it is over. */
export function botParts(keep, lite) {
  const o = { pos: [], idx: [] }, n = lite ? 6 : 12, m = lite ? 5 : 10, gap = 0.055;
  // four rows of plates, each row's joints between the last one's; the front is left open for the eye
  for (const [la0, la1, count, turn, r] of [[-1.45, -0.62, 5, 0.5, 0.955], [-0.72, 0.02, 7, 0, 0.975], [-0.12, 0.66, 7, 0.5, 0.995], [0.56, 1.45, 5, 0, 1.0]]) for (let i = 0; i < count; i++) { const h = Math.PI / count, mid = ((i + turn) * 2 * Math.PI) / count, off = Math.abs(((mid + Math.PI) % (2 * Math.PI)) - Math.PI); if (count === 7 && off < 0.3) continue; petal(o, la0, la1, mid, h - gap * 0.5, r, n, m); }
  // round the eye: a cowl
  const vane = new THREE.Shape(); vane.moveTo(0, 0); vane.bezierCurveTo(0.22, 0.05, 0.30, 0.45, 0.10, 1.05); vane.bezierCurveTo(0.04, 0.72, -0.05, 0.4, 0, 0); const fin = new THREE.ExtrudeGeometry(vane, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.012, bevelSegments: 2, curveSegments: lite ? 6 : 14 }); fin.translate(0, 0, -0.0125);
  const cowl = new THREE.LatheGeometry([[0.40, 0.0], [0.47, 0.05], [0.50, 0.0], [0.545, -0.05], [0.56, -0.16], [0.50, -0.28], [0.40, -0.10], [0.40, 0.0]].map(([x, y]) => new THREE.Vector2(x, y)), lite ? 32 : 64).rotateX(Math.PI / 2);
  return { shell: keep(built(o)), core: keep(new THREE.SphereGeometry(0.90, lite ? 20 : 32, lite ? 14 : 22)), ring: keep(degrees(1.10, 0.055, 0.032, 120)), ring2: keep(degrees(1.19, 0.026, 0.018, 144)), pin: keep(new THREE.CylinderGeometry(0.035, 0.05, 0.16, 12)), fin: keep(fin), cowl: keep(cowl), eye: keep(new THREE.SphereGeometry(0.42, lite ? 24 : 40, lite ? 12 : 20, 0, 2 * Math.PI, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.62)), dot: keep(new THREE.SphereGeometry(0.05, 12, 8)) };
}
const VERT = 'varying vec3 vP; varying vec3 vN; varying vec3 vV; void main() { vP = position; vN = normalMatrix * normal; vec4 q = modelViewMatrix * vec4( position, 1.0 ); vV = - q.xyz; gl_Position = projectionMatrix * q; }';
// an eye: dark glass, eleven leaves turned about a point, the light behind them; and a rim that catches the sky (its
// geometry: P.eye, a shallow dome 0.42 across, looking along +z). U: { uCol, uT, uOpen }
export const irisStuff = (U) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: `varying vec3 vP; varying vec3 vN; varying vec3 vV; uniform vec3 uCol; uniform float uT; uniform float uOpen;
    void main() { vec2 q = vP.xy / 0.42; float r = length( q ), a = atan( q.y, q.x ), k = 11.0, open = mix( 0.12, 0.52, uOpen ), s = fract( ( a + r * 1.5 + uOpen * 0.9 ) * k / 6.2831853 ), leaf = 0.55 + 0.45 * s, edge = open * ( 1.0 + 0.07 * cos( ( a + uOpen * 0.9 ) * k ) ), aw = fwidth( r ) * 1.5;
      float hole = 1.0 - smoothstep( edge - aw, edge + aw, r ), seam = 1.0 - smoothstep( 0.0, 0.08, min( s, 1.0 - s ) ); vec3 inside = uCol * ( 1.7 * exp( - r * r * 9.0 ) + 0.75 ) + vec3( 0.5 ) * exp( - r * r * 60.0 );
      vec3 c = mix( vec3( 0.022, 0.024, 0.03 ) * leaf * 2.0 + uCol * ( 0.35 * seam + 0.10 * leaf ) * smoothstep( 1.0, 0.4, r ), inside, hole ); c += uCol * 0.9 * exp( - abs( r - edge ) * 34.0 );
      vec3 n = normalize( vN ), v = normalize( vV ); float f = pow( 1.0 - max( 0.0, dot( n, v ) ), 3.0 ); c += vec3( 0.55, 0.62, 0.70 ) * f * 0.6 + vec3( 0.9 ) * smoothstep( 0.965, 0.99, dot( n, normalize( vec3( 0.35, 0.6, 0.75 ) ) ) ); gl_FragColor = vec4( c, 1.0 );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
/** One bot, inside `body` (a sphere of 1). `flash` is the material the fight lights when it is struck or hot; step(t, dt, charge). */
export function botBody({ parts: P, bronze, level, color, glaze, lite }) {
  const g = new THREE.Group(), flash = plateStuff({ color: glaze, lite, roughness: 0.22 }), put = (geo, m, to = g) => { const o = new THREE.Mesh(geo, m); to.add(o); return o; };
  const light = new THREE.MeshBasicMaterial({ color }), U = { uCol: { value: color }, uT: { value: 0 }, uOpen: { value: 0.5 } };
  // the light within, seen at the joints: it runs round, slowly
  const core = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; uniform vec3 uCol; uniform float uT; void main() { float a = atan( vP.x, vP.z ), w = 0.5 + 0.5 * sin( a * 2.0 - uT * 1.6 + vP.y * 3.0 ); gl_FragColor = vec4( uCol * ( 0.22 + 0.85 * w * w ), 1.0 );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const eye = irisStuff(U);
  put(P.shell, flash); put(P.core, core); const look = new THREE.Group(); look.position.z = 0.80; g.add(look); put(P.cowl, bronze, look).position.z = 0.17; put(P.eye, eye, look);
  // the rings: one about it as it is seen, one that turns through it
  const outer = put(P.ring, bronze), inner = put(P.ring2, bronze); outer.rotation.x = 0.06; for (const s of [1, -1]) { const p = put(P.pin, bronze); p.position.x = 1.12 * s; p.rotation.z = Math.PI / 2; }
  for (let i = 0; i < level; i++) { const a = (i - (level - 1) / 2) * 0.24, d = put(P.dot, light); d.position.set(Math.sin(a) * 1.155, Math.cos(a) * 1.155, 0.06); }
  const fins = new THREE.Group(); fins.position.z = -0.72; g.add(fins); for (let i = 0; i < 3; i++) { const h = new THREE.Group(); h.rotation.z = (i / 3) * 2 * Math.PI; const f = put(P.fin, bronze, h); f.rotation.set(-1.05, 0, 0); f.position.y = 0.34; f.scale.setScalar(0.78); fins.add(h); }
  let open = 0.5; return { group: g, fins, flash, light, own: [flash, light, core, eye], step(t, dt, charge = 0) { U.uT.value = t; open += ((charge ? 0.0 : 0.62 + 0.22 * Math.sin(t * 0.9) * Math.sin(t * 0.37)) - open) * Math.min(1, dt * (charge ? 5 : 3)); U.uOpen.value = open; inner.rotation.set(0.5 * Math.sin(t * 0.31), t * 0.55, 0); look.rotation.set(0.07 * Math.sin(t * 0.8), 0.09 * Math.sin(t * 0.53), 0); } };
}
