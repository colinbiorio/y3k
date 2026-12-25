// oni.js — ONI, a ship with a horse's head, who has nobody aboard and needs nobody: she rows and steers herself. Whoever stands
// still on her deck a little while she takes: round the island, or over to the shore if that is the way they look. She waits for
// them there. Her habits are here, and pass for no mind; her mind is ../../gods.mjs.
import * as THREE from 'three';
import { BERTH, COURSES, SHORE, landAt } from './plan.js';
import { hull, horse, jar, PURPLES } from './build.js';
import { kit } from '../city/build.js';

const PI = Math.PI, TAU = PI * 2, wrap = (v) => v - TAU * Math.round(v / TAU), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (dt, s) => 1 - Math.exp(-dt / s);
export const SHIP = { L: 20, B: 3.05, deck: 1.55, oars: 8, speed: 7.5 };
const half = (z) => SHIP.B * 0.93 * Math.max(0, 1 - Math.abs(z / (SHIP.L / 2)) ** 2.7) ** 0.62;
/** where along `over` she lies by the shore: the corner nearest it */
export const LANDFALL = COURSES.over.reduce((b, [x, z], i) => (SHORE(z) - x < SHORE(COURSES.over[b][1]) - COURSES.over[b][0] ? i : b), 0);

// `drive(dt, p, g)`: on another water she goes as it says, and her own courses rest (../road/)
export function createOni({ root, S, lite, who, tell, rand, drive = null }) {
  const stuff = S.dress(S.material()), sailM = S.dress(S.material({ side: THREE.DoubleSide }), { key: 'tyre-sail', head: 'uniform float uSet, uFull;', add: 'transformed.y = 9.0 - ( 9.0 - transformed.y ) * uSet; { float u3 = 1.0 - pow( abs( position.x / 4.4 ), 2.0 ), v3 = 1.0 - pow( abs( ( position.y - 6.1 ) / 2.9 ), 2.0 ); transformed.z += uFull * uSet * 1.15 * u3 * v3 + 0.05 * sin( position.x * 2.0 + uTime * 3.0 ) * uSet; }' }), geos = [], wood = { s: 'plank', tint: [0.20, 0.115, 0.06] };
  sailM.userData.uniforms = { uSet: { value: 0.05 }, uFull: { value: 0 } };
  const G = new THREE.Group(), K = kit(), mesh = (k, m = stuff) => { const g = k.geometry(), o = new THREE.Mesh(g, m); geos.push(g); o.castShadow = o.receiveShadow = true; return o; };
  hull(K, { L: SHIP.L, B: SHIP.B, deep: 1.5, side: 1.8, rise: 1.7, deck: SHIP.deck / 1.8, tint: [0.115, 0.062, 0.034], band: PURPLES[1], n: lite ? 16 : 26, m: lite ? 10 : 16 }); const bow = [0, 3.35, SHIP.L / 2 + 0.55]; horse(K, bow, 1.45, { part: 'neck', seg: lite ? 9 : 16 });
  K.body([[[0, -1.25, SHIP.L / 2 - 1.5], 0.12, 0.2, wood.tint], [[0, 0.3, SHIP.L / 2 - 0.35], 0.17, 0.3, wood.tint], [[0, 1.9, SHIP.L / 2 + 0.2], 0.22, 0.42, wood.tint], [[0, 3.4, SHIP.L / 2 + 0.5], 0.3, 0.5, wood.tint]], { seg: 11, s: 'plank', up: [0, 0, 1] });
  // the stern-post, curled forward over her like a tail; the mast, the yard, a bench, jars
  K.body([[[0, 3.1, -SHIP.L / 2 - 0.35], 0.17, 0.24, wood.tint], [[0, 4.3, -SHIP.L / 2 - 0.55], 0.16, 0.26, wood.tint], [[0, 5.2, -SHIP.L / 2 - 0.1], 0.15, 0.30, wood.tint], [[0, 5.55, -SHIP.L / 2 + 0.75], 0.13, 0.24, PURPLES[1]], [[0, 5.2, -SHIP.L / 2 + 1.35], 0.06, 0.09, [0.80, 0.50, 0.13]]], { seg: 9, s: 'plank', up: [0, 0, 1] });
  K.turned(0, 0.8, [[1, 0.2, 0], [9.6, 0.1, 0]], { seg: 9, ...wood }); K.body([[[-4.7, 8.9, 0.95], 0.06, 0.06, wood.tint], [[0, 9.05, 0.95], 0.11, 0.11, wood.tint], [[4.7, 8.9, 0.95], 0.06, 0.06, wood.tint]], { seg: 7, s: 'plank' }); K.turned(0, 0.8, [[9.6, 0.02, 0], [9.75, 0.13, 0], [9.95, 0.13, 0], [10.1, 0.02, 0]], { seg: 9, s: 'metal', tint: [0.80, 0.50, 0.13] });
  for (let i = 0; i < 9; i++) jar(K, -0.9 + (i % 3) * 0.42, SHIP.deck - 0.03, -4.6 + Math.floor(i / 3) * 0.42, 1); K.block(-1.4, 1.4, -6.6, -6.1, SHIP.deck + 0.38, SHIP.deck + 0.46, { faces: 'wesntb', paint: { ...wood, flat: true } }); for (const x of [-1.1, 1.1]) K.block(x - 0.06, x + 0.06, -6.5, -6.2, SHIP.deck - 0.02, SHIP.deck + 0.4, { faces: 'wesn', paint: wood });
  for (const s of [-1, 1]) K.body([[[s * 2.2, 3.1, -7.4], 0.06, 0.06, wood.tint], [[s * 2.9, 0.2, -8.5], 0.07, 0.07, wood.tint], [[s * 3.15, -1.1, -9.0], 0.05, 0.36, wood.tint]], { seg: 7, s: 'plank' }); G.add(mesh(K));
  const head = new THREE.Group(), pivot = [0, bow[1] + 1.78 * 1.45, bow[2] + 0.1]; head.position.set(...pivot); head.add(mesh(horse(kit(), [0, -1.78 * 1.45, -0.1], 1.45, { part: 'head', seg: lite ? 9 : 16 }))); G.add(head);
  const sk = kit(), sn = lite ? 8 : 16; for (let i = 0; i < sn; i++) for (let j = 0; j < sn; j++) { const p = (a, b) => [-4.4 + 8.8 * a / sn, 3.3 + 5.55 * b / sn, 0.95], q = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)], gold = j === 1 || j === sn - 2; sk.quad(q, q.map((v) => [v[0], v[1]]), { s: 'cloth', tint: gold ? [0.62, 0.40, 0.10] : PURPLES[1].map((v) => v * 1.25) }); } const sail = mesh(sk, sailM); sail.frustumCulled = false; G.add(sail);
  const ok = kit(); ok.body([[[-0.9, 0, 0], 0.04, 0.04, wood.tint], [[3.1, 0, 0], 0.045, 0.045, wood.tint], [[4.2, 0, 0], 0.13, 0.03, wood.tint], [[4.5, 0, 0], 0.09, 0.02, wood.tint]], { seg: 6, s: 'plank' }); const og = ok.geometry(); geos.push(og); const oars = new THREE.InstancedMesh(og, stuff, SHIP.oars * 2); oars.castShadow = true; oars.frustumCulled = false; G.add(oars);
  // the water she opens: white at the bow, and a road behind
  const foamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: S.U.uTime, uK: { value: 0 }, uLit: { value: 1 } }, vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }', fragmentShader: `uniform float uTime, uK, uLit; varying vec2 vP; float h( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); } float n( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h( i ), h( i + vec2( 1, 0 ) ), f.x ), mix( h( i + vec2( 0, 1 ) ), h( i + vec2( 1, 1 ) ), f.x ), f.y ); }
    void main() { float back = 10.0 - vP.y, wide = 0.7 + 3.1 * smoothstep( 0.0, 7.0, back ) + back * 0.055, edge = abs( vP.x ) - wide, line = exp( - edge * edge * 5.0 ), mid = smoothstep( 19.0, 23.0, back ) * smoothstep( 0.0, - 1.5, edge ) * 0.75; float t = n( vec2( vP.x * 2.6, vP.y * 1.3 + uTime * 5.0 * uK ) ) * 0.6 + n( vP * 5.1 + vec2( 0.0, uTime * 7.0 * uK ) ) * 0.4; float a = ( line + mid ) * smoothstep( 0.34, 0.72, t ) * uK * exp( - back * 0.034 ) * smoothstep( 0.0, 1.5, back ); gl_FragColor = vec4( vec3( 0.93, 0.96, 0.97 ) * uLit, a ); }` });
  const fg = new THREE.PlaneGeometry(18, 66, 1, 1); fg.rotateX(-PI / 2); fg.translate(0, 0.16, -22); geos.push(fg); const foam = new THREE.Mesh(fg, foamM); foam.userData.earth = true; foam.frustumCulled = false; G.add(foam); root.add(G);

  const p = { x: BERTH.x, z: BERTH.z, yaw: BERTH.yaw, v: 0, bob: 0 }, g = { mode: 'lie', at: 'berth', way: [], i: 0, course: null, on: false, onAt: -9, still: 0, been: false, heed: 0, rear: 0, look: 0, calm: 99, hits: 0, wet: 0, dock: 0 }; let clock = 0, stroke = 0, row = 0; const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(0, 0, 0, 'YXZ'), v4 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const local = (x, z) => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw), dx = x - p.x, dz = z - p.z; return [dx * c - dz * s, dx * s + dz * c]; }, world = (x, z) => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); return [p.x + x * c + z * s, p.z - x * s + z * c]; };
  // off along a course: from her berth or from the shore, to the shore or home
  function sail2(course) { const C = COURSES[course]; g.course = course; g.way = course === 'over' ? (g.at === 'shore' ? C.slice(LANDFALL + 1) : C.slice(1, LANDFALL + 1)) : C.slice(1); g.to = course === 'over' && g.at !== 'shore' ? 'shore' : 'berth'; g.i = 0; g.mode = 'go'; g.still = 0; g.been = true; tell({ type: 'line', id: 'oni', of: g.south ? 'egypt' : course === 'round' ? 'round' : g.to === 'shore' ? 'over' : 'home' }); tell({ type: 'ship', of: 'oars', at: { x: p.x, y: 1, z: p.z } }); }
  const depart = (course) => { if (g.mode === 'go') return; g.south = false; sail2(g.at === 'shore' ? 'over' : course); };
  // for Egypt: out of the harbour by her usual way, and then the sea road (../road/)
  const south = () => { if (g.mode === 'go' || g.at !== 'berth') return; g.south = true; sail2('round'); };
  function move(dt) {
    if (drive) { drive(dt, p, g); return; }
    if (g.mode === 'dock') {          // the last of it: gently to her side of the quay
      g.dock += dt / 7; const k = Math.min(1, g.dock), s = k * k * (3 - 2 * k), f = g.from; p.x = f[0] + (BERTH.x - f[0]) * s; p.z = f[1] + (BERTH.z - f[1]) * s; p.yaw = f[2] + wrap(BERTH.yaw - f[2]) * s; p.v = (1 - k) * 0.8; if (k >= 1) { g.mode = 'lie'; g.at = 'berth'; p.yaw = BERTH.yaw; tell({ type: 'line', id: 'oni', of: 'berth' }); } return; }
    if (g.mode !== 'go') { p.v += (0 - p.v) * ease(dt, 1.2); if (g.at === 'shore') { const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)]; p.x += s * p.v * dt; p.z += c * p.v * dt; } return; }
    const w = g.way[g.i], last = g.i === g.way.length - 1, dx = w[0] - p.x, dz = w[1] - p.z, d = Math.hypot(dx, dz), off = wrap(Math.atan2(dx, dz) - p.yaw), in3 = Math.hypot(p.x, p.z) < 262 && p.z < 0 && g.i < 4 || g.way.length - g.i < 4;
    p.yaw += clamp(off, -1, 1) * dt * 0.42 * Math.min(1, 0.35 + p.v / 5); const top = (in3 && g.to === 'berth' || g.i < 4 ? 4 : SHIP.speed) * (Math.abs(off) > 0.6 ? 0.5 : 1); p.v += ((last ? Math.min(top, 0.5 + d * 0.22) : top) - p.v) * ease(dt, 2.2); p.x += Math.sin(p.yaw) * p.v * dt; p.z += Math.cos(p.yaw) * p.v * dt;
    if (d < (last ? 2.5 : 11) || (d < 26 && Math.abs(off) > 1.9)) { if (!last) g.i++; else if (g.to === 'berth') { g.mode = 'dock'; g.dock = 0; g.from = [p.x, p.z, p.yaw]; } else { g.mode = 'lie'; g.at = 'shore'; tell({ type: 'line', id: 'oni', of: 'shore' }); } }
  }
  const raft = (x, y, z, s) => {
    const [lx, lz] = local(x, z), h = half(lz); if (Math.abs(lz) > SHIP.L * 0.47 || h < 0.3) return null; const top = SHIP.deck + p.bob;
    if (Math.abs(lx) < h + 0.12 && y > top - 0.62) { g.onAt = clock; return { floor: top }; }
    // somebody in the water by her side is lifted out of it, after a moment
    if (s?.swim && Math.abs(lx) < h + 2.4 && (g.wet += 1) > 70) { g.wet = 0; g.onAt = clock; s.p[1] = top + 0.05; const [X, Z] = world(clamp(lx, -h * 0.6, h * 0.6), clamp(lz, -7, 7)); tell({ type: 'line', id: 'oni', of: 'up' }); return { out: [X, Z], floor: top }; }
    if (Math.abs(lx) < h + 0.55 && y > -3) return { out: world(Math.sign(lx || 1) * (h + 0.56), lz), floor: -99 }; return null;
  };
  return {
    G, p, g, raft, local, world, depart,
    get far() { const [lx, lz] = local(who.p.x, who.p.z); return g.on ? 0 : Math.hypot(Math.max(0, Math.abs(lx) - half(clamp(lz, -9, 9))), Math.max(0, Math.abs(lz) - SHIP.L / 2)); },
    update(dt, t, body, night) {
      clock += dt; g.heed = Math.max(0, g.heed - dt); g.calm += dt; g.rear = Math.max(0, g.rear - dt); if (g.calm > 30) g.hits = 0; const x0 = p.x, z0 = p.z, yaw0 = p.yaw, bob0 = p.bob; g.on = clock - g.onAt < 0.12;
      if (g.on && !g.met && !drive && g.mode === 'lie' && g.at === 'berth') tell({ type: 'line', id: 'oni', of: 'aboard?' }); g.met = g.on; if (g.on && who.speed < 0.5) g.still += dt; else g.still = 0; if (!g.on && clock - g.onAt > 3) g.been = false; if (!drive && g.on && !body.seated && g.mode === 'lie' && !g.heed && g.still > (g.been ? 14 : 4)) if (g.at === 'berth' && Math.cos(who.yaw) > 0.85) south(); else depart(Math.sin(who.yaw) > 0.55 && Math.abs(who.p.y - SHIP.deck) < 2 ? 'over' : 'round');
      // left behind over there with nobody near, she comes home
      if (!drive && !g.on && g.at === 'shore' && g.mode === 'lie' && Math.hypot(who.p.x - p.x, who.p.z - p.z) > 380) sail2('over'); move(dt); p.bob = 0.07 * Math.sin(t * 0.62) + 0.05 * Math.min(1, p.v / 5) * Math.sin(t * 1.5);
      if (g.on && body && !body.seated) { const dy = wrap(p.yaw - yaw0), c = Math.cos(dy), s = Math.sin(dy), rx = who.p.x - x0, rz = who.p.z - z0, nx = p.x + rx * c + rz * s, nz = p.z - rx * s + rz * c, mx = nx - who.p.x, mz = nz - who.p.z; body.p[0] += mx; body.p[2] += mz; body.carried = [(body.carried?.[0] || 0) + mx, (body.carried?.[1] || 0) + mz]; body.p[1] += body.grounded ? p.bob - bob0 : 0; body.was = [...body.p]; body.yaw += dy; g.turned = dy; who.p.x = nx; who.p.z = nz; } else g.turned = 0;
      const go = Math.min(1, p.v / 4); row += ((g.mode === 'go' ? 1 : g.mode === 'dock' ? 0.4 : 0) - row) * ease(dt, 1.1); stroke += dt * (1.2 + 1.3 * go) * (row > 0.02 ? 1 : 0); G.position.set(p.x, p.bob, p.z); G.rotation.set(-0.012 * go + 0.013 * Math.sin(t * 0.9) - 0.09 * Math.sin(Math.min(1, g.rear) * PI), p.yaw, 0.018 * Math.sin(t * 0.55), 'YXZ');
      const U = sailM.userData.uniforms, open = drive ? g.open : g.mode === 'go' && g.i > 2 && g.way.length - g.i > 3 ? 1 : 0.05; U.uSet.value += (open - U.uSet.value) * ease(dt, 1.6); U.uFull.value = 0.75 + 0.25 * Math.sin(t * 0.7); foamM.uniforms.uK.value = go; foamM.uniforms.uLit.value = 1 - 0.72 * night; foam.visible = go > 0.02;
      for (let i = 0; i < SHIP.oars * 2; i++) { const s = i % 2 ? 1 : -1, z = -4.4 + Math.floor(i / 2) * 1.25, a = stroke * 2.1, dip = -0.42 - 0.15 * Math.cos(a), swing = 0.5 * Math.sin(a), rest = 1 - row; e4.set(0, (s > 0 ? 0 : PI) + s * (swing * row + 1.38 * rest), 0); q4.setFromEuler(e4); const tilt = new THREE.Quaternion().setFromAxisAngle(v4.set(0, 0, 1), dip * row + 0.03 * rest); q4.multiply(tilt); v4.set(s * (half(z) * 0.98 - 0.5 * row), 2.05 + 0.02 * rest, z); oars.setMatrixAt(i, m4.compose(v4, q4, one)); } oars.instanceMatrix.needsUpdate = true;
      // her head: to whoever is near or speaks; else to the way she goes, or the open sea
      { const [lx, lz] = local(who.p.x, who.p.z), d = Math.hypot(lx, lz - 11), near = d < 26 || g.heed > 0, w = near && g.mode !== 'go' ? clamp(Math.atan2(lx, lz - pivot[2]), -1.7, 1.7) : 0.25 * Math.sin(t * 0.21); head.rotation.y += (w - head.rotation.y) * ease(dt, 0.7); const nod = g.heed > 0 ? 0.12 : near && g.mode !== 'go' ? 0.05 + clamp((pivot[1] - who.p.y - 1.5) / Math.max(3, d) * 0.7, 0, 0.5) : 0.04 * Math.sin(t * 0.8); head.rotation.x += (nod - 0.7 * Math.sin(Math.min(1, g.rear) * PI) - head.rotation.x) * ease(dt, 0.3); head.rotation.order = 'YXZ'; }
    },
    marks(out) { const [bx, bz] = world(0, SHIP.L / 2 + 0.8), [sx, sz] = world(0, -SHIP.L * 0.4), [ex, ez] = world(0, SHIP.L * 0.4), a = (g.m1 ||= { id: 'oni', r: 0.55 }), b = (g.m2 ||= { id: 'oni', r: 1.5 }); if (Math.hypot(p.x - who.p.x, p.z - who.p.z) > 90) return; a.a = [bx, 3, bz]; a.b = [bx, 6.6, bz]; b.a = [sx, 0.1, sz]; b.b = [ex, 0.1, ez]; out.push(a); if (!g.on) out.push(b); },
    struck(b, body, c, evs) { g.hits++; g.calm = 0; g.rear = 1; if (b.kind === 'ring') b.thing.mode = 'back'; if (b.kind === 'arrow') { b.thing.life = 0; } evs.push({ type: 'spark', at: [body.p[0] + b.at[0] - who.p.x, b.at[1], body.p[2] + b.at[2] - who.p.z] }); tell({ type: 'ship', of: 'snort', at: { x: p.x, y: 4, z: p.z } }); tell({ type: 'line', id: 'oni', of: b.kind === 'fire' || b.kind === 'ember' ? 'fire' : b.kind === 'tone' ? 'bell' : g.on ? 'aboard' : g.hits > 2 ? 'more' : 'first' }); },
    /** she has cleared the harbour with somebody aboard who is for Egypt */
    bound: () => !!g.south && g.mode === 'go' && g.i >= 4 && g.on,
    does: { egypt: () => { g.heed = 0; if (g.on || who.p.distanceTo(v4.set(p.x, 1, p.z)) < 40) south(); }, round: () => { g.heed = 0; if (g.on || who.p.distanceTo(v4.set(p.x, 1, p.z)) < 40) depart('round'); }, over: () => { g.heed = 0; depart('over'); }, home: () => { g.heed = 0; if (g.at === 'shore') depart('over'); }, toss: () => { g.rear = 1; tell({ type: 'ship', of: 'snort', at: { x: p.x, y: 4, z: p.z } }); }, bow: () => { g.heed = Math.max(g.heed, 5); head.rotation.x += 0.45; }, wait: () => { g.heed = 45; } },
    dispose() { root.remove(G); for (const o of geos) o.dispose(); stuff.dispose(); sailM.dispose(); foamM.dispose(); oars.dispose(); },
  }; void rand; void landAt;
}
