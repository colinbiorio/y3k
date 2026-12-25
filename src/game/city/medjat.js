// medjat.js — MEDJAT'S BODY, ALIVE: gold for flesh, lapis for hair, and a gown that is one long sheet of papyrus, whose
// writing runs on round her as if a hand were always at it (faster when she thinks, lit where she speaks). Its loose end
// trails behind her over the floor. She does not walk: she goes, upright, and the sheet follows. To look somebody in the
// face she sinks, and the sheet folds up under her. Her shape is made by scripts/city/sculpt/medjat.js; what she does is
// told in gods.js.
import * as THREE from 'three';
import { figureMaterial } from './figure.js';
import { NOISE_GLSL } from './around.js';
import { createRig, frame, toward, ease, wrap, X, Y, Z } from './rig.js';

const V = (...a) => new THREE.Vector3(...a), Q = () => new THREE.Quaternion(), rx = (a) => Q().setFromAxisAngle(X, a), ry = (a) => Q().setFromAxisAngle(Y, a), rz = (a) => Q().setFromAxisAngle(Z, a);
export const VIEW = [0, 1.85, 0, 2.05];
// the sheet: fibres laid across fibres, brown at its edges, and lines of writing in black ink with here and there a line in
// red, as scribes marked where something new begins. The signs are those cut on the temple's beams (the strips' relief).
const PAPYRUS = `
uniform highp sampler2DArray uScript; uniform float uRun; uniform float uSay; uniform float uSayLight; uniform float uHas;
float scriptInk( float along, float up, float row ) {          // along: turns of the strip; up: 0 to 1 up the line
  float b = mod( row, 2.0 ), v = ( ( b < 0.5 ? 11.45 : 10.05 ) + clamp( up, 0.0, 1.0 ) * 1.3 ) / 12.8; float r = texture( uScript, vec3( along + fract( row * 0.377 ), v, 7.001 ) ).r;
  return smoothstep( 0.765, 0.64, r ) * step( 0.0, up ) * step( up, 1.0 ) * uHas;
}
// p: metres along and across; line: which line and how far up it; returns the colour, and in w how much of it is ink
vec4 papyrus( vec2 p, float along, float line, float edge, out float shine ) {
  float w = length( fwidth( p ) ), f1 = cN( p * vec2( 9.0, 420.0 ) ), f2 = cN( p * vec2( 460.0, 7.0 ) + 9.0 ), fine = 1.0 - smoothstep( 0.0012, 0.006, w );
  vec3 c = mix( vec3( 0.60, 0.44, 0.225 ), vec3( 0.74, 0.585, 0.335 ), cF( p * 3.1 ) ) * ( 1.0 + fine * 0.22 * ( f1 + f2 - 1.0 ) ); c *= mix( 0.62, 1.0, smoothstep( 0.0, 0.05, edge ) );
  float row = floor( line ), up = ( fract( line ) - 0.13 ) / 0.74, dir = mod( row, 3.0 ) < 1.0 ? 0.72 : 1.0, ink = scriptInk( along + uRun * dir, up, row ), red = step( mod( row + 2.0, 7.0 ), 0.5 );
  float sweep = uSay * smoothstep( 0.55, 1.0, sin( along * 9.0 - uRun * 40.0 + row * 1.7 ) * 0.5 + 0.5 ); shine = ink * sweep;
  return vec4( mix( c, mix( vec3( 0.022, 0.017, 0.013 ), vec3( 0.40, 0.045, 0.022 ), red ), ink * 0.93 ), ink );
}`;
const GLOW = 'totalEmissiveRadiance += vec3( 1.0, 0.62, 0.20 ) * writeShine * uSayLight;';
function sheetMaterial(U) {          // the loose end
  const m = new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.4 });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aSheet2; varying vec2 vSheet2;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSheet2 = aSheet2;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vSheet2;\n${NOISE_GLSL}\n${PAPYRUS}`).replace('#include <color_fragment>', 'float writeShine; { vec2 q = vSheet2; if ( ! gl_FrontFacing ) q.x = -q.x; vec4 pp = papyrus( q, q.x / 0.66, ( q.y / 0.56 ) * 8.0 + 3.0, min( q.y, 0.56 - q.y ), writeShine ); diffuseColor.rgb = gl_FrontFacing ? pp.rgb : mix( pp.rgb, vec3( 0.62, 0.47, 0.26 ), 0.8 ); }').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + GLOW); };
  m.customProgramCacheKey = () => 'city-scroll'; return m;
}
function bodyMaterial(U) {
  return figureMaterial({ grain: 7, deep: 0.006, key: '-medjat', roughness: 0.8, envMapIntensity: 1, more: (s) => {
    Object.assign(s.uniforms, U);
    s.fragmentShader = s.fragmentShader.replace('varying vec4 vTint; varying vec4 vTint2;', PAPYRUS.replace(/cN\(|cF\(/g, (m) => 'p' + m) + '\nvarying vec4 vTint; varying vec4 vTint2;').replace('#include <map_fragment>', '#include <map_fragment>\nfloat writeShine = 0.0; int stuff = int( vKind + 0.5 );')
      .replace('#include <roughnessmap_fragment>', `
      if ( stuff == 4 ) { float an = atan( - vFig.x, vFig.z ) / 6.2831853, f = fract( an + vFig.y * 0.5 * 2.35 ); vec2 pm = vec2( an * 2.1, f * 0.85 ); vec4 pp = papyrus( pm, an * 3.0, f * 11.0 + 0.5 + 11.0 * floor( an + vFig.y * 0.5 * 2.35 ), min( f, 1.0 - f ) * 0.85, writeShine ); diffuseColor.rgb = pp.rgb * mix( 0.6, 1.0, vTint.a ) * ( 0.86 + 0.28 * figG ); }
      if ( stuff == 1 ) diffuseColor.rgb = vec3( 0.98, 0.66, 0.24 ) * ( 0.88 + 0.2 * figG ) * mix( 0.55, 1.0, vTint.a );
      #include <roughnessmap_fragment>
      roughnessFactor = stuff == 1 ? 0.30 + 0.12 * figG : stuff == 5 ? 0.36 : stuff == 3 ? 0.30 : 0.86;`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = stuff == 1 ? 0.92 : stuff == 3 ? 0.25 : 0.0;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + GLOW);
    s.fragmentShader = s.fragmentShader.replace('uniform highp sampler2DArray uScript;', NOISE_GLSL.replace(/\bc([HNF])\(/g, 'pc$1(') + '\nuniform highp sampler2DArray uScript;');
  } });
}
// her eyes: white stone, the iris lapis, the pupil black glass, let into the gold as Egypt's makers let them into statues
function eyeMaterial(U) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.06, metalness: 0, envMapIntensity: 1.2 });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vE; uniform vec2 uGaze; uniform float uSay; uniform float uSayLight;').replace('#include <color_fragment>', 'vec3 e = normalize( vE ); vec2 q = e.xy / max( 0.15, e.z ) - uGaze; float r = length( q ), ir = 1.0 - smoothstep( 0.70, 0.74, r ), pu = 1.0 - smoothstep( 0.33, 0.37, r ), rim = smoothstep( 0.52, 0.70, r ) * ir; diffuseColor.rgb = mix( vec3( 0.80, 0.77, 0.70 ), mix( vec3( 0.020, 0.060, 0.32 ), vec3( 0.008, 0.016, 0.07 ), max( pu * 1.0, rim * 0.8 ) ), ir ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.004 ), pu );').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3( 0.25, 0.5, 1.0 ) * ( ir - pu ) * uSay * uSayLight * 0.35;'); };
  m.customProgramCacheKey = () => 'city-eye-medjat'; return m;
}

// ---- how she holds her hands: where each wrist is, which way its fingers point and its palm looks (her right hand is −x),
// how far the fingers are bent; her body's own measure, 3.6 m
const H = (p, f, n, bend = 0.25) => ({ p, f, n, bend });
const HANDS = {
  still: { R: H([-0.41, 1.93, 0.14], [0.02, -1, 0.14], [1, 0, 0.25], 0.3), L: H([0.41, 1.93, 0.14], [-0.02, -1, 0.14], [-1, 0, 0.25], 0.3) },
  fold: { R: H([-0.17, 2.0, 0.37], [0.92, -0.16, 0.2], [0.1, -0.2, -1], 0.35), L: H([0.19, 1.95, 0.39], [-0.92, -0.12, 0.14], [0.1, -0.2, -1], 0.35) },
  write: { R: H([-0.16, 2.5, 0.52], [0.62, -0.28, 0.62], [0.42, -0.62, -0.5], 1.05), L: H([0.24, 2.27, 0.46], [-0.42, 0.05, 0.9], [0, 1, 0.05], 0.3) },
  offer: { R: H([-0.19, 2.12, 0.55], [0.08, 0.04, 1], [0.12, 1, -0.05], 0.32), L: H([0.19, 2.12, 0.55], [-0.08, 0.04, 1], [-0.12, 1, -0.05], 0.32) },
  stop: { R: H([-0.24, 2.72, 0.56], [0, 1, 0.08], [0.1, -0.05, 1], 0.06), L: H([0.41, 1.93, 0.14], [-0.02, -1, 0.14], [-1, 0, 0.25], 0.3) },
  greet: { R: H([-0.3, 2.83, 0.4], [0, 1, 0.04], [0.05, 0, 1], 0.05), L: H([0.3, 2.83, 0.4], [0, 1, 0.04], [-0.05, 0, 1], 0.05) },
  point: { R: H([-0.42, 2.66, 0.46], [-0.12, 0.1, 1], [0.5, -0.86, 0], 0.12), L: H([0.19, 1.95, 0.39], [-0.92, -0.12, 0.14], [0.1, -0.2, -1], 0.35) },
};
const REST = { R: [V(0, -1, 0), V(1, 0, 0)], L: [V(0, -1, 0), V(-1, 0, 0)] }, LINKS = 38, LINK = 0.105, WIDE = 0.56;

export function createMedjat({ figure, sheets = null, lite = false }) {
  const group = new THREE.Group(), body = new THREE.Group(), rig = createRig(figure.bones), U = { uScript: { value: sheets?.[1] || null }, uHas: { value: sheets ? 1 : 0 }, uRun: { value: 0 }, uSay: { value: 0 }, uSayLight: { value: 1 }, uGaze: { value: new THREE.Vector2() } }, skin = bodyMaterial(U), mats = [skin], geos = [figure.geometry], keepG = (g) => { geos.push(g); return g; }, keepM = (m) => { mats.push(m); return m; };
  if (!sheets) { const d = new Uint8Array(4 * 8).fill(204), t = new THREE.DataArrayTexture(d, 1, 1, 8); t.needsUpdate = true; U.uScript.value = t; }
  const mesh = new THREE.SkinnedMesh(figure.geometry, skin); mesh.add(rig.bones[0]); mesh.bind(rig.skeleton, new THREE.Matrix4()); mesh.frustumCulled = false; body.add(mesh); group.add(body); const bone = (n) => rig.bones[rig.id[n]], on = (n, o, p) => { o.position.copy(p).sub(rig.at[rig.id[n]]); bone(n).add(o); return o; };
  const eyeM = keepM(eyeMaterial(U)), eyeG = keepG(new THREE.SphereGeometry(0.0312, 24, 18)); for (const s of [1, -1]) { const e = new THREE.Mesh(eyeG, eyeM); on('head', e, V(s * 0.0635, 3.3775, 0.1405)); e.rotation.set(0, s * 0.2, 0); }
  { const g = keepG(new THREE.TorusGeometry(0.2, 0.0135, 10, 64).rotateX(Math.PI / 2)), m = keepM(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.98, 0.66, 0.24), roughness: 0.28, metalness: 0.95 })); for (const y of [3.474, 3.496]) { const b = new THREE.Mesh(g, m); on('head', b, V(0, y, -0.004)); b.scale.set(1.095, 1, 1.05); } }
  // two pens of reed behind her ear, and the one she writes with
  const reed = keepM(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.42, 0.27, 0.11), roughness: 0.7 })), tip = keepM(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.02, 0.016, 0.012), roughness: 0.5 })), penG = keepG(new THREE.CylinderGeometry(0.0075, 0.0085, 0.4, 7)), tipG = keepG(new THREE.CylinderGeometry(0.0085, 0.003, 0.05, 7)), pen = () => { const o = new THREE.Group(), a = new THREE.Mesh(penG, reed), b = new THREE.Mesh(tipG, tip); b.position.y = -0.225; o.add(a, b); return o; };
  for (const [d, r] of [[0, -1.32], [0.022, -1.26]]) { const p = pen(); on('head', p, V(-0.228 - d * 0.3, 3.43 + d, -0.02 + d)); p.rotation.set(r, 0, 0.03); } const held = pen(); on('gripR', held, V(-0.4, 1.7, 0.1)); held.rotation.set(0.5, 0, -0.9);
  // the sheet's loose end: a strip that follows her over the floor, and its last turns still rolled
  const n = LINKS + 1, roll = 14, total = n + roll, sp = new Float32Array(total * 6), sn = new Float32Array(total * 6), s2 = new Float32Array(total * 4), si = []; for (let i = 0; i < total; i++) { s2.set([i * LINK, 0, i * LINK, WIDE], 4 * i); if (i < total - 1) { const a = 2 * i; si.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const sg = keepG(new THREE.BufferGeometry()); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3).setUsage(THREE.DynamicDrawUsage)); sg.setAttribute('normal', new THREE.BufferAttribute(sn, 3).setUsage(THREE.DynamicDrawUsage)); sg.setAttribute('aSheet2', new THREE.BufferAttribute(s2, 2)); sg.setIndex(si); const trail = new THREE.Mesh(sg, keepM(sheetMaterial(U))); trail.frustumCulled = false; group.add(trail);

  const S = { p: V(), yaw: 0, size: 1, v: 0, kneel: 0, pose: 'fold', look: V(0, 1.6, 6), think: 0, say: 0, light: 1, floor: 0, near: true };
  const A = { kneel: 0, lean: 0, side: 0, hem: V(), hemV: V(), sway: 0, headYaw: 0, headPitch: 0, was: V(), wasYaw: 0, turn: 0, hand: { R: { p: V(...HANDS.fold.R.p), q: Q(), bend: 0.3 }, L: { p: V(...HANDS.fold.L.p), q: Q(), bend: 0.3 } }, writing: 0 }, pts = Array.from({ length: n }, () => V()); let first = true;
  const v1 = V(), v2 = V(), v3 = V(), q1 = Q(), q2 = Q(), q3 = Q(), look = V(), qr = { R: Q(), L: Q() }; for (const s of ['R', 'L']) frame(...REST[s], qr[s]).invert(); const palm = (s, f, m, out) => frame(v1.set(...f), v2.set(...m), out).multiply(qr[s]);
  for (const s of ['R', 'L']) palm(s, HANDS.fold[s].f, HANDS.fold[s].n, A.hand[s].q);
  const T = {
    group, body, S, A, rig, U, pts, mesh, trail,
    sheets(maps) { U.uScript.value = maps[1]; U.uHas.value = 1; },
    set(p, yaw, pose = S.pose) { S.p.copy(p); S.yaw = A.wasYaw = yaw; S.pose = pose; A.was.copy(p); A.kneel = S.kneel; const c = Math.cos(yaw), s = Math.sin(yaw); pts.forEach((q, i) => q.set(p.x - s * (0.3 + i * LINK) * S.size + Math.sin(i * 0.16) * 0.35 * c * S.size, S.floor + 0.02, p.z - c * (0.3 + i * LINK) * S.size - Math.sin(i * 0.16) * 0.35 * s * S.size)); first = false; },
    // where a thing lies that she holds out in both hands, in the world
    held(out) { return out.copy(rig.P[rig.id.gripR]).add(rig.P[rig.id.gripL]).multiplyScalar(0.5).add(v1.set(0, 0.07, 0.04)).multiplyScalar(S.size).applyAxisAngle(Y, S.yaw).add(S.p); },
    update(dt, t) {
      if (first) T.set(S.p, S.yaw); dt = Math.min(dt, 0.05); A.kneel = toward(A.kneel, S.kneel, dt, 0.42); const turnV = wrap(S.yaw - A.wasYaw) / Math.max(1e-3, dt); A.wasYaw = S.yaw; A.turn = toward(A.turn, turnV, dt, 0.2); v1.copy(S.p).sub(A.was).divideScalar(Math.max(1e-3, dt)); if (v1.length() > 20) v1.set(0, 0, 0); A.was.copy(S.p); v1.applyAxisAngle(Y, -S.yaw).multiplyScalar(1 / S.size);
      A.lean = toward(A.lean, Math.max(-0.05, Math.min(0.16, v1.z * 0.05)), dt, 0.35); A.side = toward(A.side, Math.max(-0.08, Math.min(0.08, v1.x * 0.05 - A.turn * 0.02)), dt, 0.35); v2.set(-v1.x * 0.16 + A.turn * 0.03, 0, -v1.z * 0.13).clampLength(0, 0.34); A.hemV.addScaledVector(v2.sub(A.hem), dt * 38).multiplyScalar(Math.exp(-dt * 5.5)); A.hem.addScaledVector(A.hemV, dt);
      const k = A.kneel, drop = 1.18 * k, breath = Math.sin(t * 1.35) * 0.006, bob = Math.sin(t * 0.8) * 0.008; q1.copy(rx(A.lean + 0.04 * k)).premultiply(rz(-A.side)); rig.root(0, v1.set(0, 1.96 - drop + bob, -0.16 * k), q1);
      rig.slide('skirt', A.hem.x * 0.45, drop * 0.42, A.hem.z * 0.45 + 0.24 * k).turn('skirt', q2.copy(q1).slerp(rx(-A.hem.z * 0.35), 0.75)); rig.slide('hem', A.hem.x * 0.55, drop * 0.52, A.hem.z * 0.55 - 0.08 * k).turn('hem', q2.copy(rx(-A.hem.z * 0.5)).multiply(rz(A.hem.x * 0.5)));
      rig.bend('spine', q2.copy(rx(0.03 + 0.03 * k)).multiply(ry(A.turn * 0.02))); rig.bend('chest', rx(-0.02 + breath * 2)); const chest = rig.W[rig.id.chest];
      look.copy(S.look).sub(S.p).applyAxisAngle(Y, -S.yaw).multiplyScalar(1 / S.size); rig.place(rig.id.neck); v1.copy(look).sub(v2.copy(rig.P[rig.id.neck]).add(v3.set(0, 0.34, 0.1))); const ty = Math.max(-1.25, Math.min(1.25, Math.atan2(v1.x, v1.z))), tp = Math.max(-0.6, Math.min(0.5, Math.atan2(v1.y, Math.hypot(v1.x, v1.z)))); A.headYaw = toward(A.headYaw, ty, dt, 0.34); A.headPitch = toward(A.headPitch, tp, dt, 0.34);
      q3.copy(ry(A.headYaw)).multiply(rx(-A.headPitch)).multiply(rz(Math.sin(t * 0.43) * 0.02 + S.think * 0.05)); rig.turn('neck', q2.copy(chest).slerp(q3, 0.45)); rig.turn('head', q3); U.uGaze.value.set(Math.max(-0.4, Math.min(0.4, (ty - A.headYaw) * 0.9)), Math.max(-0.3, Math.min(0.3, (tp - A.headPitch) * 0.9)));
      // ---- her hands
      const pose = HANDS[S.pose] || HANDS.fold, dy = rig.P[rig.id.chest].y - 2.5, dz = rig.P[rig.id.chest].z; A.writing = toward(A.writing, S.pose === 'write' ? 1 : 0, dt, 0.3); held.visible = A.writing > 0.3;
      for (const [s, m] of [['R', -1], ['L', 1]]) {
        const h = pose[s], a = A.hand[s], e = ease(dt, 0.3); a.p.lerp(v3.set(...h.p), e); a.q.slerp(palm(s, h.f, h.n, q2), e); a.bend += (h.bend - a.bend) * e; const tg = v3.copy(a.p); tg.y += dy + breath; tg.z += dz; if (s === 'R' && A.writing > 0.01) { tg.x += A.writing * (0.05 * Math.sin(t * 1.1) + 0.012 * Math.sin(t * 13)); tg.y += A.writing * 0.012 * Math.sin(t * 17 + 1); }
        rig.keep('clav' + s); rig.reach('arm' + s, 'fore' + s, 'hand' + s, tg, V(m * 0.75, -0.75, -0.55)); rig.turn('hand' + s, a.q); const b = a.bend; rig.bend('grip' + s, q2.setFromAxisAngle(Z, m * -b)); rig.bend('tips' + s, q2.setFromAxisAngle(Z, m * -b * 1.25));
      }
      rig.set(); body.position.copy(S.p); body.rotation.y = S.yaw; body.scale.setScalar(S.size);
      // ---- the writing
      U.uRun.value = (U.uRun.value + dt * (0.012 + 0.16 * S.think + 0.05 * S.say)) % 1000; U.uSay.value = toward(U.uSay.value, Math.max(S.say, S.think * 0.5), dt, 0.25); U.uSayLight.value = 2.4 * S.light;
      // ---- the loose end: pulled along by the hem, never through it, and still where nothing pulls
      const sc = S.size, seg = LINK * sc, cy = Math.cos(S.yaw), sy = Math.sin(S.yaw), bx = A.hem.x * 0.9, bz = -0.36 + A.hem.z * 0.8; pts[0].set(S.p.x + (bx * cy + bz * sy) * sc, S.floor + 0.05 * sc, S.p.z + (-bx * sy + bz * cy) * sc);
      for (let i = 1; i < n; i++) { v1.copy(pts[i]).sub(pts[i - 1]).setY(0); const d = v1.length() || 1e-4, want = i === 1 ? v2.set(-sy, 0, -cy).multiplyScalar(0.6).add(v1.divideScalar(d)).normalize() : v1.divideScalar(d); if (d > seg || i === 1) { pts[i].x = pts[i - 1].x + want.x * seg; pts[i].z = pts[i - 1].z + want.z * seg; } else if (d < seg * 0.8) { pts[i].x = pts[i - 1].x + want.x * seg * 0.8; pts[i].z = pts[i - 1].z + want.z * seg * 0.8; } v2.set(pts[i].x - S.p.x, 0, pts[i].z - S.p.z); const o = v2.length(), keep = 0.46 * sc; if (o < keep && i > 2) { v2.multiplyScalar((keep - o) / Math.max(o, 0.05)); pts[i].x += v2.x; pts[i].z += v2.z; } pts[i].y = S.floor + (0.012 + 0.02 * Math.max(0, Math.sin(i * 0.55 - t * 0.7)) * Math.min(1, i / 8)) * sc; }
      const put = (i, p, sx, sz, nx, ny, nz) => { for (const e of [-0.5, 0.5]) { const o = 6 * i + (e > 0 ? 3 : 0); sp[o] = p.x + sx * e * WIDE * sc; sp[o + 1] = p.y; sp[o + 2] = p.z + sz * e * WIDE * sc; sn[o] = nx; sn[o + 1] = ny; sn[o + 2] = nz; } };
      let sx = 1, sz = 0, dx = 0, dzz = 1; for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; dx = b.x - a.x; dzz = b.z - a.z; const l = Math.hypot(dx, dzz) || 1; dx /= l; dzz /= l; sx = -dzz; sz = dx; const up = (b.y - a.y) / l; put(i, pts[i], sx, sz, -dx * up, 1, -dzz * up); }
      { const R = 0.062 * sc, c = pts[n - 1]; for (let j = 0; j < roll; j++) { const a = ((j + 1) / roll) * Math.PI * 3.3, r = R * (1 - 0.4 * (j / roll)); v1.set(c.x + dx * Math.sin(a) * r, c.y + R - Math.cos(a) * r, c.z + dzz * Math.sin(a) * r); put(n + j, v1, sx, sz, dx * Math.sin(a), -Math.cos(a), dzz * Math.sin(a)); } }
      sg.attributes.position.needsUpdate = sg.attributes.normal.needsUpdate = true; void lite;
    },
    dispose() { for (const g of geos) g.dispose(); for (const m of mats) m.dispose(); rig.skeleton.dispose(); if (!sheets && !U.uHas.value) U.uScript.value.dispose(); },
  };
  return T;
}
