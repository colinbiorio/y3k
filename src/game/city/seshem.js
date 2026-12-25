// seshem.js — SESHEM'S BODY, ALIVE: the shape made by scripts/city/sculpt/seshem.js, with his coat, his eyes and his collar; how he
// stands, walks, trots, runs, sits, lies, bows to play and lifts his head to sing; and THE PRINTS HE LEAVES, which hold a light for a
// while, so that whoever comes after him can see the way he went. What he does is told in seshem-life.js.
import * as THREE from 'three';
import { FIGURE_VERT, FIGURE_FRAG } from './figure.js';
import { createRig, toward, wrap, smooth01, ease, X, Y, Z } from './rig.js';

const V = (...a) => new THREE.Vector3(...a), Q = () => new THREE.Quaternion(), rx = (a) => Q().setFromAxisAngle(X, a), ry = (a) => Q().setFromAxisAngle(Y, a), rz = (a) => Q().setFromAxisAngle(Z, a);
export const VIEW = [0, 0.5, 0, 0.72];

// his coat, told from where on his standing body a place is: red sand, darker along the back, white on the breast, the feet and the
// end of the tail; a dark line round each eye and back from it
const COAT = `
vec3 hound( vec3 p, float bare ) {
  vec3 RED = vec3( 0.46, 0.205, 0.068 ), DEEP = vec3( 0.235, 0.088, 0.032 ), CREAM = vec3( 0.70, 0.50, 0.31 ), WHITE = vec3( 0.80, 0.755, 0.67 ), DARK = vec3( 0.016, 0.012, 0.011 );
  float X = abs( p.x ), wob = cF( p.zy * 9.0 + p.x * 5.0 ) - 0.47, tail = smoothstep( -0.325, -0.345, p.z ) * smoothstep( 0.55, 0.57, p.y ), head = smoothstep( 0.79, 0.83, p.y + ( p.z - 0.33 ) * 0.5 );
  float top = smoothstep( 0.60, 0.665, p.y - X * 0.6 + wob * 0.05 ) * ( 1.0 - head ) * smoothstep( 0.33, 0.20, p.z ), belly = smoothstep( 0.50, 0.44, p.y + X * 0.7 + 0.35 * max( 0.0, - p.z ) + wob * 0.03 ) * smoothstep( 0.30, 0.38, p.y ), inn = smoothstep( 0.066, 0.045, X ) * smoothstep( 0.52, 0.42, p.y );
  vec3 c = mix( RED, DEEP, 0.75 * top ); c = mix( c, CREAM, max( 0.85 * belly, 0.6 * inn ) );
  float breast = smoothstep( 0.0, 0.018, p.z - 0.262 - ( p.y - 0.50 ) * 0.16 - X * 0.55 + wob * 0.03 ) * smoothstep( 0.40, 0.45, p.y ) * smoothstep( 0.80, 0.72, p.y ); c = mix( c, WHITE, breast );
  float sock = p.z > -0.1 ? 0.135 : 0.155; c = mix( c, WHITE, smoothstep( 0.02, -0.01, p.y - sock - wob * 0.09 ) );
  float tt = clamp( ( -0.33 - p.z ) / 0.42, 0.0, 1.0 ); c = mix( c, mix( mix( RED, DEEP, 0.35 ), WHITE, smoothstep( 0.68, 0.76, tt + wob * 0.12 ) ), tail );
  if ( head > 0.0 ) {
    vec3 f = mix( RED, DEEP, 0.35 * smoothstep( 0.88, 0.91, p.y ) ); f = mix( f, DEEP, 0.72 * smoothstep( 0.455, 0.545, p.z + wob * 0.03 ) ); f = mix( f, CREAM, 0.75 * smoothstep( 0.850, 0.832, p.y ) * smoothstep( 0.33, 0.37, p.z ) );
    f = mix( f, WHITE, smoothstep( 0.0065, 0.0030, X - 0.004 * wob ) * smoothstep( 0.385, 0.40, p.z ) * smoothstep( 0.515, 0.49, p.z ) * smoothstep( 0.860, 0.872, p.y ) );          // a thin blaze
    vec2 e2 = vec2( ( p.z - 0.4035 ) * 0.86 - ( X - 0.031 ) * 0.5, p.y - 0.8835 - ( 0.4035 - p.z ) * 0.16 ); float er = length( e2 / vec2( 0.0142, 0.0098 ) ); f = mix( f, DARK, ( 1.0 - smoothstep( 0.92, 1.16, er ) ) * smoothstep( 0.012, 0.02, X ) );
    float line = 1.0 - smoothstep( 0.0012, 0.0036, abs( p.y - ( 0.8815 + ( 0.392 - p.z ) * 0.12 ) ) ); f = mix( f, DARK, 0.85 * line * smoothstep( 0.394, 0.388, p.z ) * smoothstep( 0.350, 0.364, p.z ) * smoothstep( 0.028, 0.034, X ) );
    float ear = smoothstep( 0.900, 0.915, p.y ) * smoothstep( 0.026, 0.034, X ), inner = smoothstep( 0.3285, 0.3345, p.z + ( p.y - 0.93 ) * 0.10 ); f = mix( f, mix( DEEP, vec3( 0.46, 0.235, 0.165 ), inner * 0.9 ), ear * 0.9 ); f = mix( f, DARK, ear * smoothstep( 0.978, 1.0, p.y ) * 0.7 );
    f = mix( f, DARK, smoothstep( 0.5545, 0.5575, p.z - max( 0.0, 0.8485 - p.y ) * 3.0 ) );          // his nose
    c = mix( c, f, head );
  }
  c *= 0.80 + 0.26 * cN( vec2( p.y * 90.0 + p.z * 34.0, p.x * 420.0 + p.z * 300.0 ) ) + 0.14 * cN( p.zy * 900.0 );
  return mix( c, DARK, bare );
}`;
function coatMaterial(U) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0, envMapIntensity: 0.4 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { uGrain: { value: 1 }, uCutDeep: { value: 0 } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + FIGURE_VERT[0]).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + FIGURE_VERT[1]);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n#ifndef CITY_FACE\nfloat cityAo = 1.0;\n#endif\nuniform float uLamp3;\n${FIGURE_FRAG}\n${COAT}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat bare3 = step( 0.5, floor( vCut.y * 255.0 + 0.5 ) ); cityAo = vTint.a; diffuseColor.rgb = hound( vFig, bare3 ) * mix( 0.7, 1.0, vTint.a );')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( roughness, 0.28, bare3 );')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ vec3 q = vFig - vec3( 0.0, 0.70, 0.27 ); totalEmissiveRadiance += uLamp3 * vec3( 1.0, 0.46, 0.13 ) * diffuseColor.rgb * ( 1.3 * exp( - dot( q, q ) * 16.0 ) + 0.28 * exp( - dot( q, q ) * 1.6 ) ); }');
  };
  m.customProgramCacheKey = () => 'city-seshem'; return m;
}
// his eyes: amber, darker at the rim, a round pupil; and the green they give back at night
function eyeMaterial(U) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.04, metalness: 0, envMapIntensity: 1.3 });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vE; uniform vec2 uGaze; uniform float uWide; uniform float uShine;').replace('#include <color_fragment>', `
      vec3 e = normalize( vE ); vec2 q = e.xy / max( 0.2, e.z ) - uGaze; float r = length( q ), a = atan( q.y, q.x ), fib = 0.5 + 0.5 * sin( a * 38.0 + sin( a * 11.0 ) * 2.0 ), pu = 1.0 - smoothstep( 0.93, 1.07, r / mix( 0.24, 0.44, uWide ) );
      vec3 iris = mix( vec3( 0.52, 0.24, 0.035 ), vec3( 0.20, 0.075, 0.014 ), smoothstep( 0.3, 0.74, r ) ) * ( 0.72 + 0.4 * fib ); iris = mix( iris, vec3( 0.022, 0.013, 0.010 ), smoothstep( 0.70, 0.80, r ) ); diffuseColor.rgb = mix( iris, vec3( 0.003 ), pu );`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3( 0.45, 1.0, 0.35 ) * uShine * pu * pow( max( 0.0, dot( normalize( vViewPosition ), normal ) ), 6.0 );'); };
  m.customProgramCacheKey = () => 'city-hound-eye'; return m;
}

// ---- how he holds himself: the root's height, place and lean; the bends of his back; where his feet would be; his tail
// (told at eight places along it, each how much it turns there)
const CURL = [0.85, 0.42, 0.62, 0.72, 0.76, 0.72, 0.6, 0.5], JOINTS = 14, tailAt = (v, i) => { if (!i) return v[0]; const u = 1 + ((i - 1) / (JOINTS - 2)) * 6, k = Math.min(6, Math.floor(u)); return ((v[k] + (v[k + 1] - v[k]) * (u - k)) * 7) / (JOINTS - 1); };
const POSES = {
  stand: { y: 0.597, z: -0.25, lean: 0, b: [0, 0, 0], fore: [0.064, 0.212], hind: [0.072, -0.318], meta: 0, neck: 0, tail: CURL },
  walk: { y: 0.588, z: -0.25, lean: 0.01, b: [0, 0, 0], fore: [0.052, 0.212], hind: [0.054, -0.31], meta: 0.03, neck: 0.18, tail: [1.0, 0.25, 0.5, 0.65, 0.7, 0.65, 0.55, 0.45] },
  run: { y: 0.55, z: -0.25, lean: 0.02, b: [0.02, 0.02, 0], fore: [0.044, 0.215], hind: [0.05, -0.30], meta: 0.08, neck: 0.62, tail: [0.42, 0.16, 0.12, 0.1, 0.1, 0.12, 0.16, 0.2] },
  sit: { y: 0.172, z: -0.17, lean: -1.02, b: [0.1, 0.1, 0.02], fore: [0.05, 0.155], hind: [0.1, -0.0], meta: 1.42, neck: -0.06, tail: [-0.62, 0.05, 0.2, 0.3, 0.3, 0.3, 0.3, 0.3] },
  lie: { y: 0.14, z: -0.23, lean: -0.03, b: [-0.06, -0.06, 0.02], fore: [0.066, 0.45], hind: [0.135, 0.02], meta: 1.45, neck: -0.05, flat: 1, tail: [-0.2, 0.1, 0.12, 0.25, 0.3, 0.3, 0.3, 0.3] },
  bow: { y: 0.585, z: -0.27, lean: 0.62, b: [0.08, 0.02, -0.12], fore: [0.085, 0.40], hind: [0.085, -0.335], meta: 0.02, neck: -0.75, flat: 1, tail: [1.25, 0.42, 0.6, 0.7, 0.75, 0.7, 0.6, 0.5] },
};
const LEGS = [['L', 1, 1], ['R', -1, 1], ['L', 1, 0], ['R', -1, 0]];          // fore left, fore right, hind left, hind right
// his three gaits: how long a stride takes at a speed, how much of it a foot is in the air, when each foot goes
const GAITS = { walk: { off: [0.25, 0.75, 0, 0.5], up: 0.38, high: 0.05 }, trot: { off: [0, 0.5, 0.5, 0], up: 0.52, high: 0.075 }, run: { off: [0.62, 0.74, 0.1, 0], up: 0.71, high: 0.12 } };
const strideOf = (v) => (v < 1.5 ? 0.72 + 0.32 * v : v < 4.4 ? 1.0 + 0.26 * v : 1.35 + 0.24 * v);          // m

export function createSeshem({ figure, lite = false }) {
  const group = new THREE.Group(), rig = createRig(figure.bones), g = figure.geometry, U = { uLamp3: { value: 0 } }, skinM = coatMaterial(U), mesh = new THREE.SkinnedMesh(g, skinM), mats = [skinM], geos = [g]; mesh.add(rig.bones[0]); mesh.bind(rig.skeleton, new THREE.Matrix4()); mesh.frustumCulled = false; group.add(mesh);
  const bone = (n) => rig.bones[rig.id[n]], on = (n, o, p) => { o.position.copy(p).sub(rig.at[rig.id[n]]); bone(n).add(o); return o; }, keepG = (x) => { geos.push(x); return x; }, keepM = (x) => { mats.push(x); return x; };
  const eU = { uGaze: { value: new THREE.Vector2() }, uWide: { value: 0.3 }, uShine: { value: 0 } }, eyeM = keepM(eyeMaterial(eU)), eyeG = keepG(new THREE.SphereGeometry(0.0128, 28, 20)), lidG = keepG(new THREE.SphereGeometry(0.0134, 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)), lidM = keepM(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.13, 0.05, 0.022), roughness: 0.7, side: THREE.DoubleSide })), eyes = [], lids = [];
  for (const s of [1, -1]) { const h = new THREE.Object3D(); on('head', h, V(s * 0.0262, 0.8832, 0.3985)); h.rotation.set(-0.06, s * 0.62, s * 0.12); const e = new THREE.Mesh(eyeG, eyeM), l = new THREE.Mesh(lidG, lidM), u = new THREE.Mesh(lidG, lidM); h.add(e, l, u); eyes.push(h); lids.push([l, u]); }
  // what he wears: a broad band of red leather, edged and studded with gold, with stones between; and a round of gold with a road on it
  const gold = keepM(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.95, 0.62, 0.2), roughness: 0.28, metalness: 1, envMapIntensity: 1.1, emissive: new THREE.Color(1, 0.46, 0.13), emissiveIntensity: 0 })), hide = keepM(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.30, 0.035, 0.018), roughness: 0.55 })), stone = keepM(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.045, 0.34, 0.33), roughness: 0.25 }));
  const collar = new THREE.Object3D(); on('neck', collar, V(0, 0.703, 0.270)); collar.rotation.x = 0.5; collar.scale.set(1, 1, 1.29); const r0 = 0.0515;
  { const add = (geo, mat, y = 0) => { const m = new THREE.Mesh(keepG(geo), mat); m.position.y = y; collar.add(m); return m; }; add(new THREE.CylinderGeometry(r0, r0 + 0.006, 0.046, 56, 1, true).scale(1, 1, 1), hide); for (const [y, d] of [[0.0235, -0.0002], [-0.0235, 0.0062]]) add(new THREE.TorusGeometry(r0 + d, 0.0026, 8, 56).rotateX(Math.PI / 2), gold, y);
    const n = 18, boss = new THREE.InstancedMesh(keepG(new THREE.SphereGeometry(0.0052, 12, 8)), gold, n), gem = new THREE.InstancedMesh(keepG(new THREE.BoxGeometry(0.0055, 0.022, 0.0035)), stone, n), M = new THREE.Matrix4(), q = Q(); for (let i = 0; i < n; i++) for (const [mesh2, h, r] of [[boss, 0, r0 + 0.0035], [gem, 0.5, r0 + 0.0035]]) { const a = ((i + h) / n) * Math.PI * 2; M.compose(V(Math.sin(a) * r, 0, Math.cos(a) * r), q.copy(ry(a)), V(1, 1, 0.75)); mesh2.setMatrixAt(i, M); } boss.frustumCulled = gem.frustumCulled = false; collar.add(boss, gem); }
  const plate = new THREE.Object3D(); on('neck', plate, V(0, 0.672, 0.349)); { const d = new THREE.Mesh(keepG(new THREE.CylinderGeometry(0.0205, 0.0205, 0.0028, 36).rotateX(Math.PI / 2)), gold), rim = new THREE.Mesh(keepG(new THREE.TorusGeometry(0.0205, 0.0022, 8, 36)), gold); d.position.y = rim.position.y = -0.022; plate.add(d, rim); for (const y of [-0.005, 0.005]) { const l = new THREE.Mesh(keepG(new THREE.BoxGeometry(0.031, 0.0024, 0.0024)), stone); l.position.set(0, -0.022 + y, 0.002); plate.add(l); } for (const [x, y] of [[-0.009, 0.0095], [0.001, -0.0095], [0.010, 0.0095]]) { const l = new THREE.Mesh(keepG(new THREE.BoxGeometry(0.0024, 0.0065, 0.0024)), stone); l.position.set(x, -0.022 + y, 0.002); plate.add(l); } }

  // told from outside (seshem-life.js): where he is, which way, how fast, what he does, what he looks at; `ground(a, c)`: how high it is under a foot; `step(p, yaw)`: a foot came down
  const S = { p: V(), yaw: 0, size: 1, v: 0, pose: 'sit', look: V(0, 0.8, 5), wide: 0.3, shine: 0, lamp: 0, blink: 0, wag: 0, pant: 0, howl: 0, prick: 0, air: 0, ground: null, step: null };
  const A = { y: POSES.sit.y, z: POSES.sit.z, lean: POSES.sit.lean, b: [...POSES.sit.b], fore: [...POSES.sit.fore], hind: [...POSES.sit.hind], meta: POSES.sit.meta, neck: 0, flat: 0, tail: [...POSES.sit.tail], gait: 0, go: 0, fast: 0, kind: 'walk', headYaw: 0, headPitch: 0, blinkT: 2, blinkK: 0, ear: [0, 0], earT: [3, 5], wasYaw: 0, turn: 0, wag: 0, wagT: 0 }, feet = LEGS.map(() => ({ p: V(), from: V(), to: V(), t: 1, y: 0, was: 1 })); let first = true;
  const q2 = Q(), q3 = Q(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), qh = Q(), inv = Q(), look = V(), base = (p) => (S.ground ? S.ground(p.x, p.z, S.p.y) : S.p.y);
  const home = (i, out) => { const [, s, f] = LEGS[i], h = f ? A.fore : A.hind, c = Math.cos(S.yaw), n = Math.sin(S.yaw), x = s * h[0] * S.size, z = h[1] * S.size; out.set(S.p.x + x * c + z * n, 0, S.p.z - x * n + z * c); out.y = base(out); return out; };
  const T = {
    group, S, A, rig, feet, eyes, mesh, eU, U,
    set(p, yaw, pose = S.pose) { S.p.copy(p); S.yaw = A.wasYaw = yaw; S.pose = pose; const P = POSES[pose]; Object.assign(A, { y: P.y, z: P.z, lean: P.lean, b: [...P.b], fore: [...P.fore], hind: [...P.hind], meta: P.meta, neck: P.neck, flat: P.flat || 0, tail: [...P.tail] }); feet.forEach((f, i) => { home(i, f.p); f.t = 1; }); first = false; },
    update(dt, t) {
      if (first) T.set(S.p, S.yaw); dt = Math.min(dt, 0.05); const v = S.v / S.size, moving = v > 0.06, kind = !moving ? A.kind : v > (A.kind === 'run' ? 3.9 : 4.5) ? 'run' : v > (A.kind === 'walk' ? 1.6 : 1.25) ? 'trot' : 'walk'; A.kind = kind; const G = GAITS[kind], P = POSES[moving ? (kind === 'run' ? 'run' : 'walk') : S.pose] || POSES.stand, e = ease(dt, moving || S.pose === 'stand' ? 0.13 : 0.24);
      for (const n of ['y', 'z', 'lean', 'meta', 'neck']) A[n] += (P[n] - A[n]) * e; A.flat += ((P.flat || 0) - A.flat) * e; for (const n of ['b', 'fore', 'hind']) for (let i = 0; i < A[n].length; i++) A[n][i] += (P[n][i] - A[n][i]) * e; const te = ease(dt, 0.3); for (let i = 0; i < 8; i++) A.tail[i] += (P.tail[i] - A.tail[i]) * te;
      A.go = toward(A.go, moving ? 1 : 0, dt, 0.12); A.fast = toward(A.fast, moving && kind === 'run' ? 1 : 0, dt, 0.18); A.turn = toward(A.turn, wrap(S.yaw - A.wasYaw) / Math.max(1e-3, dt), dt, 0.12); A.wasYaw = S.yaw;
      // ---- his feet: planted, or in the air on the way to where they will be needed
      const stride = strideOf(v), rate = v / stride, stay = (1 - G.up) * stride * S.size; A.gait = (A.gait + rate * dt) % 1; const fs = Math.sin(S.yaw), fc = Math.cos(S.yaw);
      feet.forEach((f, i) => {
        home(i, v1); if (S.air > 0) { v1.y = S.p.y + 0.11; f.p.lerp(v1, ease(dt, 0.05)); f.y = 0; f.t = 1; f.was = 0; return; }
        if (moving) {
          const ph = (A.gait + G.off[i]) % 1;
          if (ph < G.up) { const u = ph / G.up, left = ((1 - u) * G.up * stride + stay * 0.5) * S.size; if (f.t >= 1 || u < f.t - 0.3) f.from.copy(f.p); f.t = Math.min(0.999, u); f.to.set(v1.x + fs * left, 0, v1.z + fc * left); f.to.y = base(f.to); f.p.lerpVectors(f.from, f.to, smooth01(u)); f.y = Math.sin(Math.PI * Math.min(1, u * 1.08)) * G.high * S.size * Math.min(1, 0.4 + v); f.was = 0; }
          else { if (f.t < 1) { f.t = 1; f.y = 0; f.p.y = base(f.p); } if (Math.hypot(f.p.x - v1.x, f.p.z - v1.z) > stay * 0.75 + 0.12) f.p.copy(v1); }
        } else {
          const far = Math.hypot(v1.x - f.p.x, v1.z - f.p.z); if (f.t >= 1) { if (far > 0.05 && !feet.some((o, j) => o.t < 1 && (j >> 1) === (i >> 1))) { f.from.copy(f.p); f.t = 0; } else if (far > 0.8) f.p.copy(v1); }
          if (f.t < 1) { f.t = Math.min(1, f.t + dt / 0.2); f.p.lerpVectors(f.from, v1, smooth01(f.t)); f.y = Math.sin(Math.PI * f.t) * 0.045 * S.size; } else { f.y = 0; f.p.y = v1.y; }
        }
        if (f.t >= 1 && !f.was) { f.was = 1; S.step?.(f.p, S.yaw, LEGS[i][2]); }
      });
      // ---- the body over them: level at a walk, up and down twice a stride at a trot; at a run his back closes and opens like a bow
      const w = A.gait * Math.PI * 2, go = A.go, run = A.fast, trot = go * (1 - run), breath = Math.sin(t * (2 + 9 * S.pant)) * (0.002 + 0.002 * S.pant), bow3 = Math.sin(w + 0.9) * run;
      q2.copy(rx(A.lean + run * 0.075 * Math.sin(w - 0.5) - S.air * 0.18)).premultiply(rz(Math.sin(w) * 0.03 * trot - A.turn * 0.035 * Math.min(1, v * 0.4))).premultiply(ry(Math.sin(w) * 0.035 * trot)); v1.set(Math.sin(w) * 0.006 * trot, A.y + breath + Math.cos(w * 2 + 0.6) * (kind === 'trot' ? 0.013 : 0.006) * trot + 0.028 * Math.sin(w + 2.4) * run, A.z); rig.root(0, v1, q2);
      const by = -A.turn * 0.045; ['spine1', 'spine2', 'chest'].forEach((n, i) => rig.bend(n, q2.copy(rx(A.b[i] + bow3 * [0.2, 0.2, 0.08][i] + (i === 2 ? breath * 3 : 0))).multiply(ry(by - Math.sin(w) * 0.03 * trot * (i ? 1 : 0.4)))));
      // ---- what he looks at
      const chest = rig.W[rig.id.chest], cs = 1 / S.size, hw = S.howl; look.copy(S.look).sub(S.p).applyQuaternion(ry(-S.yaw)).multiplyScalar(cs); rig.place(rig.id.neck); v2.copy(rig.P[rig.id.neck]).add(v1.set(0, 0.17, 0.1)); v1.copy(look).sub(v2); const ty = Math.max(-1.7, Math.min(1.7, Math.atan2(v1.x, v1.z))), tp = Math.max(-0.7, Math.min(0.8, Math.atan2(v1.y, Math.hypot(v1.x, v1.z)))); A.headYaw = toward(A.headYaw, ty * (1 - hw), dt, 0.15); A.headPitch = toward(A.headPitch, tp * (1 - hw) + hw * 1.12, dt, 0.15 + 0.2 * hw);
      qh.copy(ry(A.headYaw)).multiply(rx(-A.headPitch + 0.06 * Math.cos(w * 2) * trot)).multiply(rz(-A.headYaw * 0.12)); const lean3 = A.neck + 0.55 * (hw ? -hw * 0.6 : 0); q2.copy(ry(A.headYaw * 0.35)).multiply(rx(lean3 - A.headPitch * 0.25)); rig.turn('neck', q3.copy(chest).slerp(Q(), 0.75).multiply(q2)); q2.copy(ry(A.headYaw * 0.66)).multiply(rx(lean3 * 1.12 - A.headPitch * 0.5)); rig.turn('neck2', q3.copy(chest).slerp(Q(), 0.9).multiply(q2)); rig.turn('head', qh); rig.bend('jaw', rx(S.pant * (0.2 + 0.05 * Math.sin(t * 17)) + hw * 0.24));
      // ---- his ears stand, and turn; back when he runs or sings
      for (const [i, n, s] of [[0, 'earL', 1], [1, 'earR', -1]]) { A.earT[i] -= dt; if (A.earT[i] < 0) { A.earT[i] = 1.2 + 4 * Math.abs(Math.sin(t * 3.7 + i * 9)); A.ear[i] = Math.sin(t * 5.1 + i * 3) * 0.7 * (1 - S.prick); } A.ear[i] = toward(A.ear[i], 0, dt, 0.8); const back = Math.max(run * 0.9, hw, 0) + 0.25 * S.wag; rig.bend(n, q2.copy(ry(s * (A.ear[i] * 0.8 - back * 0.9))).multiply(rx(-back * 0.75)).multiply(rz(-s * back * 0.25))); }
      plate.rotation.x = 0.1 * Math.sin(w * 2) * go - 0.1; plate.rotation.z = 0.06 * Math.sin(w) * go;
      // ---- his legs reach for his feet
      inv.copy(ry(-S.yaw)); feet.forEach((f, i) => {
        const [n, s, fore] = LEGS[i], paw = v1.copy(f.p); paw.y += f.y; paw.sub(S.p).applyQuaternion(inv).multiplyScalar(cs); const sw = f.t < 1 && S.air <= 0 ? Math.sin(Math.PI * f.t) : 0, bent = sw * (0.55 + 0.45 * Math.min(1, v / 3)) + S.air * 0.8;
        if (fore) { const reach = (paw.z - A.fore[1]) * 0.22; rig.slide('scap' + n, 0, bent * 0.008 * go, Math.max(-0.05, Math.min(0.06, reach))).keep('scap' + n); const flat = A.flat; q2.copy(rx(bent * 1.15)); v2.set(0, 0.145, -0.016).applyQuaternion(q2); if (flat > 0.01) v2.lerp(v3.set(0, 0.03, -0.12), flat); rig.reach('arm' + n, 'fore' + n, 'hand' + n, paw.add(v2), v3.set(s * 0.1, -1.4 * flat, -1)); rig.turn('hand' + n, q3.copy(q2).slerp(rx(-1.2), flat * 0.95)); }
        else { const m = A.meta + bent * 0.75, sm = smooth01(A.meta / 1.4); q2.copy(rx(m)); v2.copy(rig.at[rig.id['meta' + n]]).sub(rig.at[rig.id['foot' + n]]); v2.x = 0; v2.applyQuaternion(q3.copy(rx(-m))); const foot = paw.add(v4.set(0, 0.042 - 0.012 * sm, 0)); rig.reach('thigh' + n, 'shin' + n, 'meta' + n, v3.copy(foot).add(v2), v4.set(s * (0.12 + 0.4 * sm + 0.35 * sm * A.flat), 0.35 * sm, 1)); rig.turn('meta' + n, q3.copy(rx(-m))); rig.turn('foot' + n, q3.copy(rx(bent * 0.7))); }
      });
      // ---- his tail: curled over his back, loosed when he runs; it wags from the root, and the rest of him a little with it
      A.wag = toward(A.wag, S.wag, dt, 0.2); A.wagT += dt * (9 + 8 * A.wag); let up = 0; const low = !moving && (S.pose === 'sit' || S.pose === 'lie'); for (let i = 0; i < JOINTS; i++) { up += tailAt(A.tail, i); const n = 'tail' + i; rig.place(rig.id[n]); let u = up + Math.sin(t * 1.3 - i * 0.28) * 0.007 * i; const py = rig.P[rig.id[n]].y; if (low && py + Math.sin(u) * 0.03 < 0.018) u = Math.asin(Math.max(-1, Math.min(1, (0.018 - py) / 0.03))); const y = Math.sin(A.wagT - i * 0.18) * A.wag * (0.55 + 0.03 * i) + Math.sin(w - i * 0.22) * 0.1 * go - by * 2; rig.turn(n, q3.copy(ry(y)).multiply(rx(u))); }
      rig.set(); group.position.copy(S.p); group.rotation.y = S.yaw; group.scale.setScalar(S.size); void lite;
      // ---- his eyes
      A.blinkT -= dt; if (A.blinkT < 0) { A.blinkT = 2 + 5 * Math.abs(Math.sin(t * 1.7)); A.blinkK = 1; } A.blinkK = Math.max(0, A.blinkK - dt * 4); const shut = Math.max(S.blink, hw * 0.85, Math.sin(Math.min(1, A.blinkK * 1.2) * Math.PI)); eU.uGaze.value.set(Math.max(-0.3, Math.min(0.3, (ty - A.headYaw) * 0.7)), Math.max(-0.2, Math.min(0.2, (tp - A.headPitch) * 0.7))); eU.uWide.value = toward(eU.uWide.value, S.wide, dt, 0.5); eU.uShine.value = S.shine; U.uLamp3.value = S.lamp; gold.emissiveIntensity = S.lamp * 0.8;
      for (const [u, l] of lids) { u.rotation.x = -0.72 + 1.42 * Math.min(1, 0.3 + shut); l.rotation.x = Math.PI + 0.62 - 0.55 * shut; }
    },
    dispose() { for (const x of geos) x.dispose(); for (const x of mats) x.dispose(); rig.skeleton.dispose(); },
  };
  return T;
}

// ---- the prints: a pad and four toes, pressed in light where a foot came down; new ones take the place of the oldest
export const PRINTS = 160, KEPT = 34;          // how many; s before one has gone out
export function createPrints({ lite = false } = {}) {
  const n = lite ? 80 : PRINTS, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), at = new Float32Array(n * 4), when = new Float32Array(n * 2).fill(-999); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); const aAt = new THREE.InstancedBufferAttribute(at, 4), aWhen = new THREE.InstancedBufferAttribute(when, 2); g.setAttribute('aAt', aAt); g.setAttribute('aWhen', aWhen); g.instanceCount = n;
  const U = { uT: { value: 0 }, uGlow: { value: 1 } }, m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,
    vertexShader: `attribute vec4 aAt; attribute vec2 aWhen; varying vec2 vP; varying float vAge; uniform float uT; void main() { vAge = uT - aWhen.x; float s = 0.44, c = cos( aAt.w ), n = sin( aAt.w ); vec3 p = position * s; vP = vec2( p.x, p.z ); if ( vAge > ${KEPT.toFixed(1)} || vAge < 0.0 ) { gl_Position = vec4( 0.0, 0.0, 2.0, 1.0 ); return; } gl_Position = projectionMatrix * modelViewMatrix * vec4( aAt.x + p.x * c + p.z * n, aAt.y + 0.008, aAt.z - p.x * n + p.z * c, 1.0 ); }`,
    fragmentShader: `varying vec2 vP; varying float vAge; uniform float uGlow; float toe( vec2 p, vec2 c, vec2 r ) { return length( ( p - c ) / r ) - 1.0; }
      void main() { vec2 p = vec2( abs( vP.x ), vP.y ); float d = min( toe( p, vec2( 0.0, -0.022 ), vec2( 0.027, 0.022 ) ), min( toe( p, vec2( 0.0125, 0.036 ), vec2( 0.0105, 0.017 ) ), toe( p, vec2( 0.0345, 0.012 ), vec2( 0.010, 0.016 ) ) ) ), w = fwidth( d ), on = 1.0 - smoothstep( - w, w, d ), halo = exp( - dot( vP, vP ) * 170.0 ) * smoothstep( 0.22, 0.14, length( vP ) );
        float life = pow( max( 0.0, 1.0 - vAge / ${KEPT.toFixed(1)} ), 1.4 ), flash = exp( - vAge * 3.0 ); gl_FragColor = vec4( vec3( 1.0, 0.56, 0.16 ) * uGlow * ( on * ( 0.9 * life + flash ) + halo * ( 0.14 * life + 0.5 * flash ) ), 1.0 );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.userData.city = true; mesh.userData.noShade = true; let next = 0;
  return { mesh, U, count: () => next, add(p, yaw, t) { const i = next++ % n; at.set([p.x, p.y, p.z, yaw], i * 4); when[i * 2] = t; aAt.needsUpdate = aWhen.needsUpdate = true; }, update(t, glow) { U.uT.value = t; U.uGlow.value = glow; }, clear() { when.fill(-999); aWhen.needsUpdate = true; }, dispose() { g.dispose(); q.dispose(); m.dispose(); } };
}
