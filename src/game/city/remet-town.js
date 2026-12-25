// remet-town.js — THE PEOPLE, THEIR THINGS AND THEIR FIRES, PUT TOGETHER: whoever remet-life.js says is somewhere is given a body
// (remet.js), what they hold is put in their hands (remet-things.js), and the light of the small fires falls on them.
import * as THREE from 'three';
import { createRemet, FAR, TONES, CLOTHS, SASHES } from './remet.js';
import { createRemetLife, HEARTHS, BAKERY } from './remet-life.js';
import { createThings } from './remet-things.js';
import { adopt } from './light.js';
import { FIRES, byFire } from './hearth.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), N = 6, HEARTH = 170, OVEN = 80, LAMP = 26;          // candela
const DISC = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
// the ground about a fire, lit by it
function pools(n) {
  const m = new THREE.ShaderMaterial({ uniforms: { uCookFires: FIRES.uCookFires }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `uniform vec4 uCookFires[${N}]; varying vec2 vP; varying float vI; varying float vH; void main() { vec4 f = uCookFires[ gl_InstanceID ]; vP = position.xz * 11.0; vI = f.w; vH = 0.55; gl_Position = projectionMatrix * modelViewMatrix * vec4( f.x + vP.x, 0.045, f.z + vP.y, 1.0 ); if ( f.w <= 0.0 || f.y < -0.5 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); }`,
    fragmentShader: `varying vec2 vP; varying float vI; varying float vH; void main() { float d2 = dot( vP, vP ), e = vI * vH / pow( d2 + vH * vH, 1.5 ) * ( 1.0 - smoothstep( 3.0, 5.4, sqrt( d2 ) ) ) * smoothstep( 0.1, 0.45, sqrt( d2 ) ); gl_FragColor = vec4( vec3( 0.42, 0.30, 0.20 ) * vec3( 1.0, 0.55, 0.21 ) * 0.318 * e, 1.0 );\n#include <colorspace_fragment>\n}` });
  const o = new THREE.InstancedMesh(DISC, m, n), I = new THREE.Matrix4(); for (let i = 0; i < n; i++) o.setMatrixAt(i, I); o.frustumCulled = false; o.userData.city = true; o.renderOrder = 2; return o;
}
// where somebody stands the ground is darker; and those the near shadow map does not reach have a soft shadow of their own
function shadesOf(n) {
  const m = new THREE.ShaderMaterial({ uniforms: { uDark: { value: 0.5 } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, vertexShader: 'varying vec2 vP; void main() { vP = position.xz * 2.0; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4( position, 1.0 ); }', fragmentShader: 'uniform float uDark; varying vec2 vP; void main() { float d = length( vP ); if ( d > 1.0 ) discard; gl_FragColor = vec4( 0.03, 0.022, 0.016, uDark * ( 1.0 - smoothstep( 0.15, 1.0, d ) ) ); }' });
  const o = new THREE.InstancedMesh(DISC, m, n); o.frustumCulled = false; o.userData.city = true; o.renderOrder = 1; return o;
}

/** `flames`: stage.js's fire; `again()`: the still shadows to be drawn anew; `warm(group)`: programs made ready. */
export async function createTown({ root, figure, flames, again, warm = async () => {}, lite = false, who, eye, seen, tell, rand }) {
  const D = createRemet({ figure, lite }), pick = (list, v, s) => (typeof v === 'number' ? list[v % list.length] : list[Math.floor(Math.abs(s * 7.3)) % list.length]), time = { value: 0 }, things = createThings({ root, time, flames, again, lite, stuffOf: (m) => { byFire(m); adopt(m); } });
  const L = createRemetLife({ D: { add: (l) => { const s = l.seed || 0, b = D.add({ ...l, tone: pick(TONES, l.tone, s), linen: pick(CLOTHS, null, s), sash: pick(SASHES, null, s + 1.3) }); byFire(b.mat); adopt(b.mat); return b; } }, who, seen, tell, rand, few: lite });
  const pool = pools(N), shade = shadesOf(L.list.length), tools = new THREE.Group(); let t0 = 0, tick = 0; const q = new THREE.Quaternion(), UP = V(0, 1, 0), Zed = V(0, 0, 1), a = V(), b = V(), M = new THREE.Matrix4(), hour = { S3: [0.6, 0.7, 0.9], K3: [2, 2, 1.6], x: 1, dir: [0.5, 0.5, 0.5] };
  const flame = flames(time, things.glow, [[0, 0, 0, 0.11]]); flame.userData.city = true; flame.frustumCulled = false; flame.visible = false; tools.add(flame); await warm(D.group); root.add(D.group, pool, shade, tools);
  // what each holds: made when it is first wanted, and kept
  function give(p) {
    const s = p.body.S, B = p.body, P = B.rig.P, id = B.rig.id, T = (p.tools ||= {}), on = {}, tool = (n) => { let o = T[n]; if (!o) { o = T[n] = things.make(n); B.group.add(o); } o.visible = true; on[n] = 1; return o; }, hand = (n) => P[id['grip' + n]] || P[id['hand' + n]], between = (o, up, down) => { o.position.copy(up); o.quaternion.copy(q.setFromUnitVectors(UP, a.copy(up).sub(down).normalize())); };
    const top = (p.top ||= B.hi.geometry.boundingBox ? B.hi.geometry.boundingBox.max.y : (B.hi.geometry.computeBoundingBox(), B.hi.geometry.boundingBox.max.y));
    if (s.carry === 'head') { const o = tool(p.held === 'jar' ? 'jar' : p.f.id === 'loaves' ? 'basket' : p.f.shop ? 'figs' : 'basket'); B.rig.carried('head', a.set(0, top - 0.012, -0.012), b); o.position.copy(b); o.quaternion.identity(); }
    else if (s.carry === 'shoulder') { const o = tool('jar'); B.rig.carried('chest', a.set(0.20, 1.50, -0.03), b); o.position.copy(b); o.rotation.set(-1.15, 0, -0.25); }
    else if (s.carry === 'lamp') { const o = tool('lamp'); o.position.copy(hand('R')); o.position.y += 0.035; o.position.z += 0.03; }
    if (s.v < 0.1) {
      if (s.pose === 'pole') between(tool('pole'), hand('L'), b.copy(hand('R'))); else if (s.pose === 'haul') { const o = tool('rope'), h = hand('L'); o.position.copy(h); b.set(0.1, -0.45, 2.6).sub(h); o.scale.set(1, 1, b.length()); o.quaternion.copy(q.setFromUnitVectors(Zed, b.normalize())); }
      else if (s.pose === 'fan') { const o = tool('fan'); o.position.copy(hand('R')); o.rotation.set(0.5, 0, 0.25 * Math.sin(s.t * 9)); } else if (s.pose === 'grind') { const o = tool('stone'); o.position.copy(hand('L')).add(hand('R')).multiplyScalar(0.5); o.position.y -= 0.03; } else if (s.pose === 'bake' && p.loafed) { const o = tool('loaf'); o.position.copy(hand('R')); o.position.y += 0.03; o.position.z += 0.05; }
      if (p.gift > 0) { const o = tool('loaf'); o.position.copy(hand('R')); o.position.y += 0.04; o.position.z += 0.05; }
    }
    for (const n in T) if (!on[n]) T[n].visible = false;
  }
  return {
    D, L, things,
    /** `now`: { light: 'pale'|'dusk'|'night', S3, K3, x, dir } the light as the stage has it. */
    update(dt, t, body, now) {
      time.value = t; Object.assign(hour, now); L.update(dt, t, body, hour.light); const g = L.g; things.show(g.part); tick++;
      const x = hour.x, fl = (k) => 0.9 + 0.1 * Math.sin(t * 8.1 + k * 2) * Math.sin(t * 3.7 + k), F = FIRES.uCookFires.value, dark = g.part !== 'day', set = (i, p, y, w) => F[i].set(p[0], y, p[1], w * x * fl(i)); things.glow.value = 14000 * x; FIRES.uCookOn.value = 1;
      set(0, HEARTHS[0].at, 0.5, dark ? HEARTH : 0); set(1, HEARTHS[1].at, 0.45, dark ? HEARTH : HEARTH * 0.5); set(2, HEARTHS[2].at, 0.5, dark ? HEARTH : 0); set(3, [BAKERY.ovens[0][0], BAKERY.ovens[0][1] - 0.72], 0.4, dark ? OVEN : 0); set(4, [BAKERY.ovens[1][0], BAKERY.ovens[1][1] - 0.72], 0.4, dark ? OVEN : 0); F[5].w = 0;
      const k = 0.5 / Math.PI; things.lit.value.setRGB(...[0, 1, 2].map((i) => k * (hour.S3[i] + 0.55 * hour.K3[i]) + (g.part === 'night' ? [1.5, 0.8, 0.35][i] * x * 1.6 : 0)));
      { const s = g.skiff; things.skiff.position.set(...s.p); things.skiff.rotation.set(0.012 * Math.sin(t * 0.9), s.yaw, 0.03 * Math.sin(t * 1.3)); }
      flame.visible = false; let n = 0; const sun = hour.dir[1], ang = Math.atan2(hour.dir[0], hour.dir[2]), long = Math.min(3.4, 1.7 / Math.max(0.2, sun));
      for (const p of L.list) {
        const B = p.body, s = B.S; if (p.gift > 0) p.gift -= dt; if (!B.group.visible) continue; const d = s.p.distanceTo(eye.p), far = d > FAR; B.far(far); const every = d > 70 ? 4 : d > 40 ? 2 : 1; p.owed = (p.owed || 0) + dt;
        if ((tick + p.k) % every === 0) { const P = B.update(Math.min(p.owed, 0.1), t); p.loafed = !!P?.loaf; p.owed = 0; if (d < 60) give(p); }
        if (s.carry === 'lamp' && p.tools?.lamp) { a.copy(p.tools.lamp.position).applyMatrix4(B.group.matrix); B.group.updateMatrix(); flame.position.copy(a); flame.visible = d < 90; F[5].set(a.x, a.y + 0.12, a.z, LAMP * x * fl(5)); }
        if (p.stops?.[p.at]?.on !== undefined || s.p.y < -0.6) continue;          // (on the water there is no ground)
        const sunny = !far && Math.hypot(s.p.x - who.p.x, s.p.z - who.p.z) < 8.5 || sun < 0.06 || g.part === 'night', w = /sit|warm|sell|grind|knead|fan|heat/.test(s.pose) ? 0.95 : 0.7, l = sunny ? w : w + long * (w > 0.9 ? 0.5 : 1), o = (l - w) / 2; q.setFromAxisAngle(UP, ang); M.compose(a.set(s.p.x - Math.sin(ang) * o, s.p.y + 0.02, s.p.z - Math.cos(ang) * o), q, b.set(w, 1, l)); shade.setMatrixAt(n++, M);
      }
      shade.count = n; shade.instanceMatrix.needsUpdate = true; shade.material.uniforms.uDark.value = g.part === 'night' ? 0.35 : 0.52; void t0;
    },
    dispose() { FIRES.uCookOn.value = 0; root.remove(D.group, pool, shade, tools); D.dispose(); things.dispose(); pool.material.dispose(); pool.dispose(); shade.material.dispose(); shade.dispose(); flame.geometry.dispose(); flame.material.dispose(); },
  };
}
