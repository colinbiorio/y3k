// nedjem.js — NEDJEM'S BODY, ALIVE: the shape made by scripts/city/sculpt/nedjem.js, with her coat, her eyes, her collar
// of beads and her gold hoop; and how she stands, walks, sits, lies and looks. Her paws stay where she puts them: the
// body goes, and a paw is lifted and put down again when it is left behind. What she does is told in gods.js.
import * as THREE from 'three';
import { FIGURE_VERT, FIGURE_FRAG } from './figure.js';
import { createRig, toward, wrap, smooth01, ease, X, Y, Z } from './rig.js';

const V = (...a) => new THREE.Vector3(...a), Q = () => new THREE.Quaternion(), rx = (a) => Q().setFromAxisAngle(X, a), ry = (a) => Q().setFromAxisAngle(Y, a), rz = (a) => Q().setFromAxisAngle(Z, a);
const HEAD = [0, 0.342, 0.194], WAS = [0, 0.356, 0.198], BIG = 1.13, hp = (x, y, z) => V(HEAD[0] + (x - WAS[0]) * BIG, HEAD[1] + (y - WAS[1]) * BIG, HEAD[2] + (z - WAS[2]) * BIG);

// her coat, told from where on her standing body a place is: sand, paler under; bars on her sides, rings on her legs and
// tail; the lines on her brow, and the two that run from each eye
const COAT = `
vec3 coat( vec3 p ) {
  vec3 SAND = vec3( 0.47, 0.30, 0.15 ), PALE = vec3( 0.76, 0.62, 0.44 ), BACK = vec3( 0.29, 0.17, 0.08 ), BAR = vec3( 0.085, 0.047, 0.026 ), BLACK = vec3( 0.018, 0.012, 0.010 );
  float X = abs( p.x ), wob = cF( p.zy * 21.0 + p.x * 9.0 ) - 0.47;
  vec3 h = vec3( p.x, ( p.y - ${HEAD[1]} ) / ${BIG} + ${WAS[1]}, ( p.z - ${HEAD[2]} ) / ${BIG} + ${WAS[2]} ); h.x /= ${BIG}; float HX = abs( h.x );
  float head = smoothstep( 0.330, 0.346, p.y + max( 0.0, 0.17 - p.z ) * -2.0 ) , tail = smoothstep( -0.212, -0.228, p.z ), legs = ( 1.0 - smoothstep( 0.185, 0.222, p.y + 0.5 * max( 0.0, 0.034 - X ) ) ) * ( 1.0 - tail );
  // the trunk
  float under = smoothstep( 0.222, 0.196, p.y + X * 0.35 ), top = smoothstep( 0.292, 0.318, p.y - X * 0.75 + wob * 0.02 ), side = smoothstep( 0.010, 0.030, X );
  float ph = p.z * 29.0 + wob * 2.1 + sin( p.y * 31.0 ) * 0.55, br = smoothstep( 0.52, 0.86, 0.5 + 0.5 * cos( 6.2832 * ph ) ) * smoothstep( -0.05, 0.30, cN( vec2( ph * 0.9, p.y * 38.0 ) ) - 0.28 );
  vec3 c = mix( mix( SAND, BACK, top * 0.9 ), PALE, under * 0.92 ); c = mix( c, BAR, br * side * ( 1.0 - under ) * 0.52 * ( 1.0 - top ) );
  c = mix( c, PALE, smoothstep( 0.012, 0.034, p.z - 0.142 - ( p.y - 0.291 ) * 0.72 - 0.012 ) * smoothstep( 0.19, 0.24, p.y ) * 0.9 );
  // her legs
  float lp = p.y * 37.0 + p.z * 8.0 + wob * 0.9, ring = smoothstep( 0.45, 0.8, 0.5 + 0.5 * cos( 6.2832 * lp ) ) * smoothstep( 0.04, 0.07, p.y ), inn = smoothstep( 0.044, 0.030, X );
  vec3 l = mix( mix( SAND, PALE, 0.25 + 0.5 * inn ), PALE, 0.45 * smoothstep( 0.05, 0.02, p.y ) ); l = mix( l, BAR, ring * 0.72 * ( 1.0 - 0.75 * inn ) ); c = mix( c, l, legs );
  // her tail
  float tt = clamp( ( -0.212 - p.z ) / 0.305, 0.0, 1.0 ), tr = smoothstep( 0.30, 0.62, 0.5 + 0.5 * cos( 6.2832 * ( tt * 8.5 + wob * 0.2 ) ) ) * smoothstep( 0.2, 0.5, tt ); vec3 t3 = mix( mix( BACK, SAND, 0.65 ), BAR, tr * 0.92 ); t3 = mix( t3, BLACK, smoothstep( 0.86, 0.90, tt + wob * 0.05 ) ); c = mix( c, t3, tail );
  if ( head > 0.0 ) {
    vec3 f = mix( SAND, BACK, 0.45 * smoothstep( 0.384, 0.402, h.y ) ); float muz = smoothstep( 0.232, 0.250, h.z ) * smoothstep( 0.3735, 0.3625, h.y ), chin = smoothstep( 0.354, 0.345, h.y );
    float brow = smoothstep( 0.383, 0.390, h.y ) * smoothstep( 0.247, 0.236, h.z ), bl = smoothstep( 0.55, 0.8, 0.5 + 0.5 * cos( 6.2832 * ( h.x * 88.0 + 0.5 + sin( h.y * 120.0 ) * 0.05 ) ) ) * smoothstep( 0.027, 0.019, HX ); f = mix( f, BAR, bl * brow * 0.85 );
    vec2 e2 = vec2( HX - 0.0190, h.y - 0.3745 ); float er = length( e2 / vec2( 0.0114, 0.0092 ) ), front = smoothstep( 0.224, 0.234, h.z ); f = mix( f, PALE, max( max( muz * 0.95, chin ), 0.75 * front * ( 1.0 - smoothstep( 1.1, 1.75, er ) ) ) );
    float l1 = abs( h.y - ( 0.3718 - ( 0.236 - h.z ) * 0.16 ) ), l2 = abs( h.y - ( 0.3615 - ( 0.236 - h.z ) * 0.34 ) ), lx = smoothstep( 0.024, 0.029, HX ) * smoothstep( 0.186, 0.198, h.z ) * ( 1.0 - smoothstep( 0.386, 0.392, h.y ) ); f = mix( f, BAR, 0.9 * lx * max( 1.0 - smoothstep( 0.0007, 0.0024, l1 ), 1.0 - smoothstep( 0.0007, 0.0024, l2 ) ) );
    float tear = ( 1.0 - smoothstep( 0.0008, 0.0024, abs( HX - ( 0.0098 + ( 0.3695 - h.y ) * 0.16 ) ) ) ) * smoothstep( 0.3585, 0.363, h.y ) * smoothstep( 0.3725, 0.3700, h.y ) * front; f = mix( f, BLACK, max( tear * 0.8, front * ( 1.0 - smoothstep( 0.93, 1.06, er ) ) ) );
    float nose = smoothstep( 0.2652, 0.2668, h.z ) * smoothstep( 0.3632, 0.3645, h.y ) * smoothstep( 0.0066, 0.0052, HX ); f = mix( f, vec3( 0.30, 0.105, 0.075 ), nose ); f = mix( f, BLACK, 0.8 * nose * ( 1.0 - smoothstep( 0.55, 0.9, length( vec2( HX - 0.0036, h.y - 0.3658 ) ) / 0.0017 ) ) );
    float mouth = 1.0 - smoothstep( 0.0004, 0.0014, abs( h.y - ( 0.3533 - 0.0025 * sin( clamp( HX / 0.0125, 0.0, 1.0 ) * 3.1416 ) + max( 0.0, HX - 0.0125 ) * 0.55 ) ) ); f = mix( f, vec3( 0.06, 0.03, 0.025 ), 0.75 * mouth * smoothstep( 0.243, 0.250, h.z + HX * 0.55 ) * step( HX, 0.0175 ) );
    float ear = smoothstep( 0.392, 0.399, h.y - max( 0.0, 0.02 - HX ) * 1.4 ) * smoothstep( 0.017, 0.022, HX ), inner = smoothstep( 0.2078, 0.2112, h.z + ( h.y - 0.41 ) * 0.12 ), rim = smoothstep( 0.434, 0.446, h.y ); f = mix( f, mix( mix( BACK, SAND, 0.3 ), vec3( 0.50, 0.27, 0.19 ), inner * 0.9 ), ear ); f = mix( f, BAR, ear * rim * 0.85 );
    c = mix( c, f, head );
  }
  return c * ( 0.86 + 0.28 * cN( p.xy * 260.0 + p.z * 210.0 ) );
}`;
const VERT_PARS = FIGURE_VERT[0] + '\n#ifdef FUR\nattribute float aShell; varying float vShell; uniform float uFur;\n#endif';
function coatMaterial(fur) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.78, metalness: 0, envMapIntensity: 0.35 }), U = { uGrain: { value: 1 }, uCutDeep: { value: 0 }, uFur: { value: 0.0105 }, uShells: { value: 1 } }; if (fur) { m.defines = { ...m.defines, FUR: '' }; m.alphaToCoverage = true; }
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_PARS).replace('#include <begin_vertex>', `#include <begin_vertex>\n${FIGURE_VERT[1]}
      #ifdef FUR
      { vShell = aShell; float hd = smoothstep( 0.17, 0.2, position.z ) * smoothstep( 0.32, 0.34, position.y ), ln = aCut.x * uFur; vec3 lie = mix( vec3( 0.0, -0.45, -1.0 ), vec3( position.x * 14.0, 0.25, -0.75 ), hd ); if ( position.y < 0.2 && hd < 0.5 && position.z > -0.215 ) lie = vec3( 0.0, -1.0, -0.15 ); lie -= normal * dot( lie, normal ); lie = normalize( lie + 1.0e-5 );
        transformed += normal * ln * aShell * 0.62 + lie * ln * aShell * aShell * 0.95; }
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n#ifndef CITY_FACE\nfloat cityAo = 1.0;\n#endif\n${FIGURE_FRAG}\n#ifdef FUR\nvarying float vShell;\n#endif\n${COAT}`).replace('#include <color_fragment>', `#include <color_fragment>
      vec3 pelt = coat( vFig ); float bare = step( 0.5, floor( vCut.y * 255.0 + 0.5 ) );
      #ifdef FUR
      if ( vCut.x < 0.03 || bare > 0.5 ) discard;
      vec3 fq = vFig * 1750.0; float fw = length( fwidth( fq ) ), st = cN( fq.xy + fq.z * vec2( 0.71, -0.53 ) ) * 0.62 + cN( fq.zy * 1.13 + fq.x * vec2( 0.37, 0.91 ) + 5.0 ) * 0.38; st = mix( st, 0.5, smoothstep( 0.6, 2.4, fw ) );
      float keep = smoothstep( -0.10, 0.10, st - ( 0.16 + 0.62 * vShell ) ); if ( keep < 0.04 ) discard; diffuseColor.a = keep; pelt *= mix( 0.55, 1.12, vShell ) * ( 0.8 + 0.4 * st );
      cityAo = vTint.a * mix( 0.55, 1.0, vShell );
      #else
      pelt *= mix( 0.62, 1.0, max( bare, 1.0 - smoothstep( 0.0, 0.12, vCut.x ) ) ); cityAo = vTint.a * 0.85;
      #endif
      diffuseColor.rgb = pelt * mix( 0.8, 1.0, vTint.a );`);
  };
  m.customProgramCacheKey = () => 'city-nedjem' + (fur ? 'f' : ''); m.userData.U = U; return m;
}
// her eyes: gold going to green at the rim, a pupil that is a slit in the sun and round in the dark, and that shine they
// have when a light is behind you
function eyeMaterial(U) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.04, metalness: 0, envMapIntensity: 1.4 });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vE; uniform vec2 uGaze; uniform float uWide; uniform float uShine; uniform vec3 uIris;').replace('#include <color_fragment>', `
      vec3 e = normalize( vE ); vec2 q = e.xy / max( 0.2, e.z ) - uGaze; float r = length( q ), slit = length( q / vec2( mix( 0.085, 0.56, uWide ), 0.60 ) ), a = atan( q.y, q.x ), fib = 0.5 + 0.5 * sin( a * 46.0 + sin( a * 13.0 ) * 2.0 );
      vec3 iris = mix( uIris, vec3( 0.20, 0.30, 0.055 ), smoothstep( 0.28, 0.86, r ) ) * ( 0.72 + 0.4 * fib ) * mix( 1.0, 0.35, smoothstep( 0.78, 1.0, r ) ); iris = mix( iris * 1.25, iris, smoothstep( 0.15, 0.5, r ) );
      float pu = 1.0 - smoothstep( 0.93, 1.05, slit ); diffuseColor.rgb = mix( iris, vec3( 0.004 ), pu );`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3( 0.35, 1.0, 0.45 ) * uShine * pu * pow( max( 0.0, dot( normalize( vViewPosition ), normal ) ), 6.0 );'); };
  m.customProgramCacheKey = () => 'city-eye'; return m;
}

// ---- how she holds herself: the root's height, place and lean; the bends of her back; where her paws would be; her tail
const POSES = {
  stand: { y: 0.268, z: -0.165, lean: 0.02, b: [-0.02, -0.02, 0], fore: [0.043, 0.1], hind: [0.046, -0.172], meta: 0.02, neck: 0.1, tail: [[0.55, 0], [0.35, 0], [0.1, 0], [-0.25, 0], [-0.55, 0], [-0.6, 0], [-0.3, 0], [0.3, 0]] },
  walk: { y: 0.262, z: -0.165, lean: 0.02, b: [0, 0, 0.02], fore: [0.036, 0.104], hind: [0.038, -0.172], meta: 0.05, neck: 0.32, tail: [[0.75, 0], [0.4, 0], [0.1, 0], [-0.15, 0], [-0.35, 0], [-0.4, 0], [-0.35, 0], [-0.2, 0]] },
  sit: { y: 0.082, z: -0.095, lean: -0.92, b: [0.06, 0.2, 0.2], fore: [0.028, 0.094], hind: [0.06, 0.012], meta: 1.42, neck: 0, tail: [[-0.35, 0.35], [-0.06, 0.62], [0, 0.55], [0, 0.5], [0, 0.42], [0, 0.4], [0, 0.38], [0, 0.32]] },
  lie: { y: 0.076, z: -0.12, lean: -0.05, b: [-0.05, -0.04, 0.02], fore: [0.036, 0.262], hind: [0.066, -0.035], meta: 1.45, neck: -0.12, flat: 1, tail: [[-0.35, 0.3], [-0.05, 0.45], [0, 0.4], [0, 0.35], [0, 0.35], [0, 0.32], [0, 0.32], [0, 0.32]] },
  crouch: { y: 0.185, z: -0.15, lean: 0.2, b: [0.05, 0, 0], fore: [0.045, 0.15], hind: [0.05, -0.13], meta: 0.45, neck: 0.5, tail: [[0.1, 0], [0, 0.2], [0, 0.2], [0, 0.1], [0, -0.1], [0, -0.2], [0, -0.2], [0.1, -0.1]] },
};
const LEGS = [['L', 1, 1], ['R', -1, 1], ['L', 1, 0], ['R', -1, 0]], OFFS = [0.25, 0.75, 0, 0.5];          // fore left, fore right, hind left, hind right; and when each goes in her walk

export function createNedjem({ figure, lite = false }) {
  const group = new THREE.Group(), rig = createRig(figure.bones), g = figure.geometry, skinM = coatMaterial(false), furM = coatMaterial(true), mesh = new THREE.SkinnedMesh(g, skinM), mats = [skinM, furM], geos = [g]; mesh.add(rig.bones[0]); mesh.bind(rig.skeleton, new THREE.Matrix4()); mesh.frustumCulled = false; group.add(mesh);
  const N = lite ? 6 : 14, fg = new THREE.InstancedBufferGeometry(); fg.index = g.index; for (const k in g.attributes) fg.setAttribute(k, g.attributes[k]); fg.setAttribute('aShell', new THREE.InstancedBufferAttribute(Float32Array.from({ length: N }, (_, i) => (i + 1) / N), 1)); fg.instanceCount = N; const fur = new THREE.SkinnedMesh(fg, furM); fur.bind(rig.skeleton, new THREE.Matrix4()); fur.frustumCulled = false; fur.userData.noShade = true; fur.renderOrder = 1; group.add(fur); geos.push(fg);
  const bone = (n) => rig.bones[rig.id[n]], on = (n, o, p) => { o.position.copy(p).sub(rig.at[rig.id[n]]); bone(n).add(o); return o; }, keepG = (x) => { geos.push(x); return x; }, keepM = (x) => { mats.push(x); return x; };
  // her eyes and their lids
  const eU = { uGaze: { value: new THREE.Vector2() }, uWide: { value: 0.3 }, uShine: { value: 0 }, uIris: { value: new THREE.Color(0.62, 0.36, 0.045) } }, eyeM = keepM(eyeMaterial(eU)), eyeG = keepG(new THREE.SphereGeometry(0.0110 * BIG, 28, 20)), lidG = keepG(new THREE.SphereGeometry(0.0115 * BIG, 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)), lidM = keepM(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.10, 0.06, 0.036), roughness: 0.7, side: THREE.DoubleSide })), eyes = [], lids = [];
  for (const s of [1, -1]) { const h = new THREE.Object3D(); on('head', h, hp(s * 0.0166, 0.3743, 0.2376)); h.rotation.set(-0.03, s * 0.3, s * 0.17); const e = new THREE.Mesh(eyeG, eyeM), l = new THREE.Mesh(lidG, lidM), u = new THREE.Mesh(lidG, lidM); h.add(e, l, u); eyes.push(h); lids.push([l, u]); }
  // what she wears
  const gold = keepM(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.95, 0.62, 0.2), roughness: 0.28, metalness: 1, envMapIntensity: 1.1 })), hoop = new THREE.Mesh(keepG(new THREE.TorusGeometry(0.0082, 0.00115, 8, 26)), gold), swing = new THREE.Object3D(); on('earR', swing, hp(-0.0408, 0.4045, 0.2085)); hoop.position.y = -0.0072; hoop.rotation.y = 0.5; swing.add(hoop);
  const collar = new THREE.Object3D(); on('neck', collar, V(0, 0.3, 0.152)); collar.rotation.x = 0.68; collar.position.add(new THREE.Vector3(0, -0.001, 0.0035)); collar.scale.setScalar(1.075); const row = (r, y, w, a, b, n) => { const t = new THREE.TorusGeometry(r, w, 7, n * 2).toNonIndexed(), c = new Float32Array(t.attributes.position.count * 3), uv = t.attributes.uv; for (let i = 0; i < uv.count; i += 3) { const u = (uv.getX(i) + uv.getX(i + 1) + uv.getX(i + 2)) / 3, k = Math.floor(u * n) % 2 ? a : b; for (let j = 0; j < 3; j++) c.set(k, 3 * (i + j)); } t.setAttribute('color', new THREE.BufferAttribute(c, 3)); t.rotateX(Math.PI / 2); keepG(t); const m = new THREE.Mesh(t, beadM); m.position.y = y; m.scale.x = 0.87; collar.add(m); }, beadM = keepM(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0 })), LAP = [0.02, 0.07, 0.36], TUR = [0.05, 0.36, 0.34], CAR = [0.42, 0.04, 0.02], GLD = [0.75, 0.47, 0.12]; row(0.0438, -0.0058, 0.003, LAP, GLD, 44); row(0.0424, -0.0002, 0.0028, TUR, GLD, 42); row(0.0408, 0.005, 0.0026, CAR, GLD, 40);
  const drop = new THREE.Mesh(keepG(new THREE.SphereGeometry(0.0072, 14, 10)), gold); drop.scale.set(0.85, 1.15, 0.4); drop.position.set(0, -0.0085, 0.0475); drop.rotation.x = -0.3; collar.add(drop);
  { const p = [], r = (n) => { const x = Math.sin(n * 127.1) * 43758.5; return x - Math.floor(x); }; for (const s of [1, -1]) for (let i = 0; i < 13; i++) { const a = hp(s * (0.0105 + 0.004 * r(i)), 0.3545 + 0.0048 * r(i + 3.3), 0.2645 - 0.004 * r(i + 9)).sub(rig.at[rig.id.head]), out = V(s * (0.9 + 0.2 * r(i + 2)), (r(i + 5) - 0.42) * 0.75, 0.32 - 0.5 * r(i + 7)).normalize(), len = 0.034 + 0.03 * r(i + 11); let q = a.clone(); for (let k = 1; k <= 7; k++) { const t = k / 7, n = a.clone().addScaledVector(out, len * t).add(V(0, -0.012 * t * t, -0.01 * t * t)); p.push(...q, ...n); q = n; } } const w = new THREE.LineSegments(keepG(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3))), keepM(new THREE.LineBasicMaterial({ color: 0xf4efe4, transparent: true, opacity: 0.55 }))); bone('head').add(w); V0.whisk = w; }

  const S = { p: V(), yaw: 0, size: 1, v: 0, turn: 0, pose: 'sit', air: 0, look: V(0, 0.3, 5), wide: 0.3, shine: 0, mood: 0, blink: 0, tailMad: 0, groom: 0, yawn: 0, swat: 0 };          // told from outside (gods.js): where she is, which way, how large, what she is doing, what she looks at
  const A = { y: POSES.sit.y, z: POSES.sit.z, lean: POSES.sit.lean, b: [...POSES.sit.b], fore: [...POSES.sit.fore], hind: [...POSES.sit.hind], meta: POSES.sit.meta, neck: 0, flat: 0, tail: POSES.sit.tail.map((v) => [...v]), gait: 0, up: 0, headYaw: 0, headPitch: 0, blinkT: 2, blinkK: 0, gz: [0, 0], gzT: 0, ear: [0, 0], earT: [3, 5], roll: 0, wasYaw: 0, swayY: 0 }, feet = LEGS.map(() => ({ p: V(), from: V(), to: V(), t: 1, y: 0 })); let first = true;
  const q1 = Q(), q2 = Q(), q3 = Q(), v1 = V(), v2 = V(), v3 = V(), qh = Q(), inv = Q(), look = V();
  const home = (i, out) => { const [, s, f] = LEGS[i], h = f ? A.fore : A.hind, c = Math.cos(S.yaw), n = Math.sin(S.yaw), x = s * h[0] * S.size, z = h[1] * S.size; return out.set(S.p.x + x * c + z * n, S.p.y, S.p.z - x * n + z * c); };
  const T = {
    group, S, A, rig, feet, eyes, mesh, fur, eU,
    // put down somewhere at once, every paw under her
    set(p, yaw, pose = S.pose) { S.p.copy(p); S.yaw = A.wasYaw = yaw; S.pose = pose; const P = POSES[pose]; Object.assign(A, { y: P.y, z: P.z, lean: P.lean, b: [...P.b], fore: [...P.fore], hind: [...P.hind], meta: P.meta, neck: P.neck, flat: P.flat || 0, tail: P.tail.map((v) => [...v]) }); feet.forEach((f, i) => { home(i, f.p); f.t = 1; }); first = false; },
    update(dt, t, camera) {
      if (first) T.set(S.p, S.yaw); dt = Math.min(dt, 0.05); const k = Math.sqrt(S.size), P = POSES[S.v > 0.05 && S.pose !== 'crouch' ? 'walk' : S.pose] || POSES.stand, e = ease(dt, (S.pose === 'stand' || S.v > 0.05 ? 0.16 : 0.3) * k);
      for (const n of ['y', 'z', 'lean', 'meta', 'neck']) A[n] += (P[n] - A[n]) * e; A.flat += ((P.flat || 0) - A.flat) * e; for (const n of ['b', 'fore', 'hind']) for (let i = 0; i < A[n].length; i++) A[n][i] += (P[n][i] - A[n][i]) * e; const te = ease(dt, 0.45 * k); for (let i = 0; i < 8; i++) for (const j of [0, 1]) A.tail[i][j] += (P.tail[i][j] - A.tail[i][j]) * te;
      // ---- the paws: planted till they are left behind (or, in the air, held under her)
      const len = 0.17 * S.size * (1 + Math.min(1.4, S.v / S.size) * 0.55), rate = S.v / Math.max(1e-3, len * 1.7), UP = 0.38; A.gait = (A.gait + rate * dt) % 1; const turnV = wrap(S.yaw - A.wasYaw) / Math.max(1e-3, dt); A.wasYaw = S.yaw; S.turn = toward(S.turn, turnV, dt, 0.12); const fwd = v3.set(Math.sin(S.yaw), 0, Math.cos(S.yaw)); let lift = 0;
      feet.forEach((f, i) => {
        home(i, v1); if (S.air > 0) { f.p.lerp(v1.add(v2.set(0, 0.05 * S.size, 0)), ease(dt, 0.05)); f.y = 0; f.t = 1; return; } const ph = (A.gait + OFFS[i]) % 1, walking = S.v > 0.05 * S.size, far = v2.copy(v1).sub(f.p).setY(0).length();
        if (f.t >= 1) { const go = walking ? ph < UP && far > 0.02 * S.size : far > 0.03 * S.size && !feet.some((o, j) => o.t < 1 && (j >> 1) === (i >> 1)); if (go) { f.from.copy(f.p); f.t = 0; } else if (far > 0.3 * S.size) f.p.copy(v1); }
        if (f.t < 1) { f.to.copy(v1).addScaledVector(fwd, walking ? len * 0.5 : 0); f.t = Math.min(1, walking && ph < UP ? Math.max(f.t + dt * 2, ph / UP) : f.t + dt / (0.24 * k)); const u = smooth01(f.t); f.p.lerpVectors(f.from, f.to, u); f.y = Math.sin(Math.PI * f.t) * (walking ? 0.036 : 0.026) * S.size; lift += f.y; } else { f.y = 0; f.p.y = S.p.y; }
      });
      // ---- the body over them
      const w = A.gait * Math.PI * 2, go = Math.min(1, S.v / (0.35 * S.size)), breath = Math.sin(t * 1.9 / k) * 0.0014; q1.copy(rx(A.lean + (S.air > 0 ? -S.air * 0.35 : 0))).premultiply(rz(Math.sin(w) * 0.035 * go)).premultiply(ry(Math.sin(w) * 0.05 * go)); v1.set(Math.sin(w) * 0.004 * go, A.y + breath + Math.cos(w * 2) * 0.003 * go, A.z); rig.root(0, v1, q1);
      const by = -S.turn * 0.05; ['spine1', 'spine2', 'chest'].forEach((n, i) => rig.bend(n, q2.copy(rx(A.b[i] + (i === 2 ? breath * 5 : 0))).multiply(ry(by - Math.sin(w) * 0.045 * go * (i ? 1 : 0.4)))));
      // ---- what she looks at: the eyes first, then the head, the neck a part of the way
      const chest = rig.W[rig.id.chest], cs = 1 / S.size; look.copy(S.look).sub(S.p).applyQuaternion(ry(-S.yaw)).multiplyScalar(cs); rig.place(rig.id.neck); v2.copy(rig.P[rig.id.neck]).add(v1.set(0, 0.05, 0.05)); v1.copy(look).sub(v2); const ty = Math.max(-1.45, Math.min(1.45, Math.atan2(v1.x, v1.z))), tp = Math.max(-0.75, Math.min(0.95, Math.atan2(v1.y, Math.hypot(v1.x, v1.z)))); A.headYaw = toward(A.headYaw, ty, dt, 0.16 * k); A.headPitch = toward(A.headPitch, tp, dt, 0.16 * k);
      const g1 = S.groom, yw = S.yawn; qh.copy(ry(A.headYaw * (1 - g1) - g1 * 0.22)).multiply(rx(-A.headPitch * (1 - g1) + g1 * (0.55 + 0.17 * Math.sin(t * 7)) - yw * 0.45)).multiply(rz(A.roll + g1 * 0.18)); q2.copy(chest).slerp(qh, 0.36); rig.turn('neck', q3.copy(q2).multiply(rx(A.neck * 0.7))); q2.copy(chest).slerp(qh, 0.72); rig.turn('neck2', q3.copy(q2).multiply(rx(A.neck * 0.25))); rig.turn('head', qh); rig.bend('jaw', rx(yw * 0.62 + g1 * 0.12 * (0.5 + 0.5 * Math.sin(t * 7))));
      // ---- ears: one or the other turns to something; flat when she has had enough
      for (const [i, n, s] of [[0, 'earL', 1], [1, 'earR', -1]]) { A.earT[i] -= dt; if (A.earT[i] < 0) { A.earT[i] = 1.5 + 5 * Math.abs(Math.sin(t * 3.7 + i * 9)); A.ear[i] = Math.sin(t * 5.1 + i * 3) * 0.6; } A.ear[i] = toward(A.ear[i], 0, dt, 0.7); rig.bend(n, q2.copy(ry(s * (A.ear[i] * 0.8 - S.mood * 0.7))).multiply(rx(-S.mood * 0.65)).multiply(rz(-s * S.mood * 0.5))); }
      swing.rotation.x = -A.headPitch * 0.5 + 0.12 * Math.sin(t * 2.3) * (0.3 + go); swing.rotation.z = -A.roll;
      // ---- the legs reach for the paws
      inv.copy(ry(-S.yaw)); feet.forEach((f, i) => {
        const [n, s, fore] = LEGS[i], paw = v1.copy(f.p); paw.y += f.y; paw.sub(S.p).applyQuaternion(inv).multiplyScalar(cs); const sw = f.t < 1 && S.air <= 0 ? Math.sin(Math.PI * f.t) : 0;
        if (fore) { const gr = g1 && n === 'R' ? g1 : 0; rig.slide('scap' + n, 0, (sw * 0.006 - (1 - sw) * 0.002) * go + 0.004 * A.flat, 0).keep('scap' + n); const flat = A.flat, bendW = sw * 0.9 + gr * 0.8; q2.copy(rx(bendW + flat * 0.9 * 0)); v2.set(0, 0.046, -0.014).applyQuaternion(q2); if (flat > 0.01) v2.lerp(v3.set(0, 0.016, -0.045), flat); const tg = paw.add(v2); if (gr) tg.lerp(v3.set(-0.004, 0.262, 0.118), gr); const hit = n === 'R' && S.swat > 0 ? Math.sin(Math.PI * Math.min(1, S.swat)) : 0; if (hit) tg.lerp(v3.set(0.03 - 0.09 * S.swat, 0.16 + 0.16 * S.swat, 0.31), Math.min(1, hit * 1.4)); rig.reach('arm' + n, 'fore' + n, 'hand' + n, tg, v3.set(s * 0.12, -1.6 * flat, -1)); rig.turn('hand' + n, q3.copy(q2).slerp(rx(-1.05), flat * 0.9)); }
        else { const m = A.meta + sw * 0.55; q2.copy(rx(m)); const foot = paw.add(v2.set(0, 0.024 - 0.011 * smooth01(A.meta), 0)); v2.copy(rig.at[rig.id['meta' + n]]).sub(rig.at[rig.id['foot' + n]]); v2.x = 0; v2.applyQuaternion(q2.copy(rx(-m))); rig.reach('thigh' + n, 'shin' + n, 'meta' + n, v3.copy(foot).add(v2), new THREE.Vector3(s * (0.15 + 0.35 * smooth01(A.meta)), 0.35 * smooth01(A.meta), 1)); rig.turn('meta' + n, q2); rig.turn('foot' + n, q3.copy(rx(sw * 0.7))); }
      });
      // ---- the tail: how she holds it, a slow wave down it, the tip that will not keep still; never through the floor
      let y = 0, el = 0; const floor = 0.012; for (let i = 0; i < 8; i++) { const mad = S.tailMad; el = i ? A.tail[i][0] : A.tail[0][0]; y += A.tail[i][1] + Math.sin(t * 1.25 / k - i * 0.62) * (0.05 + 0.05 * go) * (i / 4) + (i > 4 ? Math.sin(t * 5 / k + i) * 0.16 * (0.25 + mad) : 0) + mad * Math.sin(t * 6.5 / k - i * 0.5) * 0.24; T.el = i ? T.el * 0 + (T.sum += A.tail[i][0]) : (T.sum = A.tail[0][0]); let up = T.sum + A.up; const n = 'tail' + i; rig.place(rig.id[n]); const py = rig.P[rig.id[n]].y, seg = 0.041; if (py + Math.sin(up) * seg < floor) up = Math.asin(Math.max(-1, Math.min(1, (floor - py) / seg))); rig.turn(n, q2.copy(ry(-y)).multiply(rx(up))); }
      rig.set(); group.position.copy(S.p); group.rotation.y = S.yaw; group.scale.setScalar(S.size);
      // ---- the eyes
      A.blinkT -= dt; if (A.blinkT < 0) { A.blinkT = 2.5 + 5 * Math.abs(Math.sin(t * 1.7)); A.blinkK = 1; } A.blinkK = Math.max(0, A.blinkK - dt * 3.2); const shut = Math.max(S.blink, g1 * 0.75, yw * 0.95, Math.sin(Math.min(1, A.blinkK * 1.2) * Math.PI)); A.gzT -= dt; if (A.gzT < 0) { A.gzT = 0.5 + 2.2 * Math.abs(Math.sin(t * 2.9)); A.gz = [Math.sin(t * 13.1) * 0.06, Math.sin(t * 7.7) * 0.03]; } eU.uGaze.value.set(Math.max(-0.35, Math.min(0.35, (ty - A.headYaw) * 0.8)) + A.gz[0], Math.max(-0.25, Math.min(0.25, (tp - A.headPitch) * 0.8)) + A.gz[1]); eU.uWide.value = toward(eU.uWide.value, S.wide, dt, 0.5); eU.uShine.value = S.shine;
      const half = 0.62 + 0.3 * S.mood; for (const [u, l] of lids) { u.rotation.x = -0.72 + 1.42 * Math.min(1, half * 0.55 + shut); l.rotation.x = Math.PI + 0.62 - 0.55 * shut; }
      const d = camera ? camera.position.distanceTo(group.position) / S.size : 3; fur.visible = d < 16; fg.instanceCount = Math.max(3, Math.round(N * Math.min(1, 3.2 / Math.max(1, d) + 0.18))); void lift;
    },
    dispose() { for (const x of geos) x.dispose(); for (const x of mats) x.dispose(); rig.skeleton.dispose(); },
  };
  return T;
}
const V0 = {};
