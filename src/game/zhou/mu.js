// mu.js — MU, the eye: the face that is on every bronze. It has two eyes, horns and a jaw, and no lower lip, and nobody knows what it meant; some
// seven hundred years on, people gave it a name out of a story about a glutton. Here it is one face, and goes from bronze to bronze, and looks at you.
import * as THREE from 'three';
import { kit } from '../city/build.js';
import { xz, TURN } from './plan.js';
import { BRONZES } from './town.js';
import { own } from './own.js';
import { FACE, VESSEL, face } from './vessels.js';

const ease = (dt, s) => 1 - Math.exp(-dt / s), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function createMu({ root, S, lite, who, tell, rand }) {
  const spots = BRONZES.map((b, i) => { const [x, z] = xz(b.u, b.v); return { ...b, i, x, z, yaw: TURN + b.way, f: FACE[b.k] }; }), old = { value: 0 }, wake = { value: 0 };
  // the bronze it is in stands out from itself by a hair, so that it can shine, or turn the green that it will be when it is dug up
  const skin = own(S, { key: 'zhou-mu', vary: '', frag: 'float patina = smoothstep( 0.25, 0.7, cF( g2 * 2.6 ) + uOld - 0.45 ) * step( 0.01, uOld ); diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.10, 0.27, 0.20 ), vec3( 0.21, 0.42, 0.33 ), cF( g2 * 9.0 ) ), patina ); glow3 = mix( glow3 + diffuseColor.rgb * 0.35 * uWake, vec3( 0.0 ), patina );' }), f0 = skin.onBeforeCompile; skin.onBeforeCompile = (s, r) => { f0(s, r); s.uniforms.uOld = old; s.uniforms.uWake = wake; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uOld, uWake;\nvoid main() {'); };
  const shells = Object.fromEntries(Object.entries(VESSEL).map(([k, make]) => { const m = new THREE.Mesh(make({ fine: !lite, eyes: false }).geometry(), skin); m.visible = false; m.castShadow = true; m.frustumCulled = false; root.add(m); return [k, m]; }));
  const FK = kit(); face(FK, (a, h, o) => [a, h, o - 0.3 * a * a], { k: 1, eyes: false, seg: lite ? 6 : 10, rich: true }); const mask = new THREE.Mesh(FK.geometry(), skin); mask.visible = false; mask.castShadow = true; mask.frustumCulled = false; root.add(mask);
  // the eyes: bright balls with a slit, in all the bronzes about when it wants, in one when it does not
  const N = 24, eg = new THREE.SphereGeometry(1, 20, 14), em = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: true }); em.onBeforeCompile = (s) => { s.uniforms.uTime = S.U.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; uniform float uTime;').replace('#include <color_fragment>', '#include <color_fragment>\n{ float r = length( vO.xy ), slit = smoothstep( 0.13, 0.17, abs( vO.x ) + 0.22 * vO.y * vO.y ); vec3 gold = mix( vec3( 1.0, 0.86, 0.42 ), vec3( 0.78, 0.34, 0.05 ), smoothstep( 0.1, 0.72, r ) ); gold *= 0.86 + 0.14 * sin( atan( vO.y, vO.x ) * 22.0 ); diffuseColor.rgb *= mix( mix( vec3( 0.02, 0.01, 0.005 ), gold, slit ), vec3( 0.10, 0.055, 0.02 ), smoothstep( 0.72, 0.8, r ) ) * step( 0.0, vO.z + 0.9 ); }'); };
  const eyes = new THREE.InstancedMesh(eg, em, N * 2); eyes.frustumCulled = false; eyes.count = 0; eyes.userData.earth = true; root.add(eyes);
  const p = { x: 0, y: 1, z: 0 }, g = { on: spots.find((s) => Math.abs(s.v - 512) < 1).i, side: 1, open: 0, blink: 0, wait: 0, moveT: 0, next: null, heed: 0, talk: 0, act: null, actT: 0, big: 0, all: 0, old: 0, hits: 0, calm: 99, met: false, t: 5 }, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), Z = new THREE.Vector3(), look = new THREE.Object3D(), H = new THREE.Vector3();
  const dist = (s = spots[g.on]) => Math.hypot(s.x - who.p.x, s.z - who.p.z), sideOf = (s) => ((who.p.x - s.x) * Math.sin(s.yaw) + (who.p.z - s.z) * Math.cos(s.yaw) >= 0 ? 1 : -1), into = (i) => { if (i === g.on || g.next !== null) return; g.next = i; g.moveT = 0.3; };
  /** the bronze nearest to whoever is here, or another near it */
  const nearest = (not = -1) => spots.filter((s) => s.i !== not).reduce((a, b) => (dist(b) < dist(a) ? b : a));
  let n = 0; function put(s, side, open, k = null) { // a pair of eyes on a bronze (or in the great mask, `k`), turned to whoever is there
    if (n >= N) return; const r = (k ? k.s : s.f.k * s.s) * 0.076, sy = Math.sin(s.yaw), cy = Math.cos(s.yaw); for (const e of [-1, 1]) { let x, y, z; if (k) { const c = Math.cos(k.yaw), q = Math.sin(k.yaw), a = e * 0.195 * k.s; x = k.x + a * c + q * 0.03 * k.s; z = k.z - a * q + c * 0.03 * k.s; y = k.y; } else { const a = s.f.round ? e * 0.195 * s.f.k / s.f.out : 0, u = s.f.round ? Math.sin(a) * s.f.out : e * 0.195 * s.f.k, w = s.f.round ? Math.cos(a) * s.f.out : s.f.out; x = s.x + side * (u * cy + w * sy) * s.s; z = s.z + side * (-u * sy + w * cy) * s.s; y = s.y + s.f.y * s.s; } look.position.set(x, y, z); look.lookAt(H); look.updateMatrix(); eyes.setMatrixAt(n * 2 + (e > 0 ? 1 : 0), M.compose(V.set(x, y, z), Q.copy(look.quaternion), Z.set(r, r * Math.max(0.04, open), r))); } n++;
  }
  return {
    g, p, dist, spots, spot: () => spots[g.on],
    update(dt, t, night) {
      void night; g.heed = Math.max(0, g.heed - dt); g.talk = Math.max(0, g.talk - dt); g.calm += dt; if (g.calm > 40) g.hits = 0; if ((g.actT -= dt) < 0) g.act = null; H.copy(who.head); const s = spots[g.on], d = dist(s), held = g.heed > 0 || g.talk > 0, near = nearest();
      // it is wherever a bronze is nearest you; it goes when you do
      if (g.next !== null) { if ((g.moveT -= dt) < 0) { g.on = g.next; g.next = null; g.wait = 0.12; } } else if (!held && near.i !== g.on && d > dist(near) + 1.2 && (d > 4 || g.act === 'follow')) into(near.i);
      if (d < 7 && !g.met) { g.met = true; tell({ type: 'line', id: 'mu', of: 'met' }); } if ((g.t -= dt) < 0) { g.t = rand(3, 8); g.blink = 0.16; } g.blink = Math.max(0, g.blink - dt); g.wait = Math.max(0, g.wait - dt);
      const shut = g.next !== null || g.wait > 0 || g.blink > 0 || g.act === 'close', want = shut ? 0 : d < 26 || held ? (g.act === 'open' ? 1.25 : 0.86) : 0.12; g.open += (want - g.open) * ease(dt, shut ? 0.045 : 0.12); g.big += ((g.act === 'large' ? 1 : 0) - g.big) * ease(dt, 0.7); g.all += ((g.act === 'all' ? 1 : 0) - g.all) * ease(dt, 0.35); g.old += ((g.act === 'green' ? 1 : 0) - g.old) * ease(dt, 1.1); old.value = g.old; wake.value = clamp(g.open * (d < 26 ? 1 : 0), 0, 1); if (g.next === null) g.side = d < 40 ? sideOf(s) : 1;
      const c = spots[g.on]; for (const [k, m] of Object.entries(shells)) { m.visible = k === c.k; if (m.visible) { m.position.set(c.x, c.y - 0.004, c.z); m.rotation.y = c.yaw; m.scale.setScalar(c.s * 1.006); } } n = 0;
      if (g.big > 0.02) { // it leaves the bronze and stands in the air over it, as tall as a house
        const yaw = Math.atan2(who.p.x - c.x, who.p.z - c.z), q = { s: c.f.k * c.s + 5.2 * g.big, x: c.x, y: c.y + c.f.y * c.s + 3.4 * g.big, z: c.z, yaw }; mask.visible = true; mask.position.set(q.x, q.y, q.z); mask.rotation.y = yaw; mask.scale.setScalar(q.s); put(c, 1, g.open, q); p.x = q.x; p.y = q.y; p.z = q.z;
      } else { mask.visible = false; put(c, g.side, g.open); p.x = c.x + g.side * Math.sin(c.yaw) * c.f.out * c.s; p.z = c.z + g.side * Math.cos(c.yaw) * c.f.out * c.s; p.y = c.y + c.f.y * c.s; }
      if (g.all > 0.02) for (const b of spots) if (b !== c && dist(b) < 70) put(b, sideOf(b), g.all * (g.blink > 0 ? 0.05 : 0.95)); eyes.count = n * 2; eyes.instanceMatrix.needsUpdate = true;
    },
    marks(l) { const c = spots[g.on]; if (dist(c) < 60) { const m = (g.mark ||= { id: 'mu', r: 0.4 }); m.r = 0.42 * c.s + 1.6 * g.big; m.a = [c.x, c.y + 0.25 * c.s, c.z]; m.b = [c.x, c.y + 0.8 * c.s + 3.2 * g.big, c.z]; l.push(m); } },
    // what comes at it goes in, and the eyes shut, and open in another
    struck(b) { g.hits++; g.calm = 0; tell({ type: 'line', id: 'mu', of: b.kind === 'tone' ? 'bell' : g.hits > 2 ? 'more' : 'first' }); tell({ type: 'eye', of: 'gulp', at: { ...p } }); if (b.kind === 'tone') { g.act = 'all'; g.actT = 5; return; } g.big *= 0.3; if (g.act === 'large') g.act = null; g.heed = g.talk = 0; const o = spots.filter((q) => q.i !== g.on).sort((a, c) => dist(a) - dist(c)).slice(0, 3); into(o[Math.floor(rand(o.length))].i); },
    heed(secs) { g.heed = secs; }, speak(secs) { g.talk = secs; g.heed = Math.min(g.heed, secs + 2); },
    does: { open: () => { g.act = 'open'; g.actT = 5; }, close: () => { g.act = 'close'; g.actT = 5; }, blink: () => { g.blink = 0.22; }, large: () => { g.act = 'large'; g.actT = 14; tell({ type: 'eye', of: 'large', at: { ...p } }); }, all: () => { g.act = 'all'; g.actT = 12; }, green: () => { g.act = 'green'; g.actT = 14; }, follow: () => { g.act = 'follow'; g.actT = 120; g.heed = 0; }, go: () => { g.heed = g.talk = 0; const o = spots.filter((q) => q.i !== g.on && dist(q) > 6).sort((a, c) => dist(a) - dist(c)); if (o[0]) into(o[0].i); } },
    dispose() { for (const m of [...Object.values(shells), mask]) { root.remove(m); m.geometry.dispose(); } root.remove(eyes); eg.dispose(); em.dispose(); eyes.dispose(); skin.dispose(); },
  };
}
