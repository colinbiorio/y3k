// remet.js — REMET'S BODIES, ALIVE: the people of the city, who are one (remet-life.js). A man's shape and a woman's (scripts/city/sculpt/
// remet.js), worn many ways; how each stands, walks, kneels, sits, sells, grinds, kneads, carries, poles a boat; what is in their hands
// and on their heads. Drawn to be many: one program for all of them, a plainer shape for whoever is far off.
import * as THREE from 'three';
import { figureMaterial } from './figure.js';
import { createRig, toward, wrap, smooth01, ease, X, Y, Z } from './rig.js';

const V = (...a) => new THREE.Vector3(...a), Q = () => new THREE.Quaternion(), rx = (a) => Q().setFromAxisAngle(X, a), ry = (a) => Q().setFromAxisAngle(Y, a), rz = (a) => Q().setFromAxisAngle(Z, a), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const VIEW = [0, 0.86, 0, 0.98], FAR = 26, TONES = ['#a5663f', '#8c5334', '#b5764e', '#744731', '#bd8458'], CLOTHS = ['#d9ccb0', '#e4dac4', '#cdbd9c', '#d8c9a6'], SASHES = ['#8d3b22', '#2e5560', '#b98a3a', '#5a6b3a', '#6d2c2c'];

// what a person of the city looks like, told from where on the standing body a place is: the lines of black about the eyes, the brows, the
// lips' red; the linen's weave; the beads in rows; short hair in curls, a wig in fine plaits
const PAINT = `
{ float kind = floor( vKind + 0.5 ); vec3 p = vFig; float seeP = 1.0 - smoothstep( 0.004, 0.014, length( fwidth( p ) ) );
  if ( ( ( kind > 3.5 && kind < 4.5 ) || kind > 8.5 ) && vLine < 10.0 ) discard; if ( kind > 2.5 && kind < 3.5 && ( vLine < 7.4 || vLine > 12.5 ) ) discard;
  if ( kind < 1.5 ) {
    vec3 c = uTone * figLin( vTint.rgb ) / 0.5; vec2 q = vec2( abs( p.x ) - uEye.x, p.y - uEye.y ) / uEye.w; float front = smoothstep( uEye.z - 0.035, uEye.z - 0.012, p.z );
    float beard = uBeard * smoothstep( -0.045, -0.062, q.y + 0.35 * max( 0.0, abs( p.x ) - 0.03 ) ) * smoothstep( uEye.y - 0.16, uEye.y - 0.125, p.y ) * smoothstep( uEye.z - 0.075, uEye.z - 0.05, p.z ); c *= mix( vec3( 1.0 ), vec3( 0.66, 0.63, 0.64 ), beard );
    float warm = front * exp( - dot( q - vec2( 0.012, -0.036 ), q - vec2( 0.012, -0.036 ) ) / 0.0004 ); c *= mix( vec3( 1.0 ), vec3( 1.12, 0.93, 0.88 ), warm );
    float ring = length( q / vec2( 0.0172, 0.0088 ) ), line = ( 1.0 - smoothstep( 1.02, 1.32, ring ) ), tail = ( 1.0 - smoothstep( 0.0011, 0.0024, abs( q.y + 0.0008 - 0.10 * ( q.x - 0.014 ) ) ) ) * smoothstep( 0.010, 0.014, q.x ) * ( 1.0 - smoothstep( 0.026, 0.031, q.x ) );
    float arch = 0.0215 - 9.0 * ( q.x - 0.004 ) * ( q.x - 0.004 ), brow = ( 1.0 - smoothstep( 0.0014, 0.0034, abs( q.y - arch ) ) ) * smoothstep( -0.022, -0.017, q.x ) * ( 1.0 - smoothstep( 0.022, 0.029, q.x ) );
    float ink = front * max( uKohl * max( line, tail ), 0.85 * brow ) * mix( 0.5, 1.0, seeP ); c = mix( c, vec3( 0.012, 0.010, 0.010 ), ink ); diffuseColor.rgb = c * ( 0.90 + 0.2 * figG ); roughnessFactorR = 0.52;
  } else if ( kind < 2.5 || kind > 7.5 ) {
    float weave = 0.5 + 0.5 * sin( p.x * 900.0 ) * sin( p.y * 900.0 ), fold = cF( vec2( p.x * 7.0 + p.z * 5.0, p.y * 1.7 ) ) - 0.5, soil = smoothstep( 0.55, 0.15, p.y ) * ( 0.4 + 0.9 * figG );
    vec3 c = uLinen * ( 0.94 + 0.10 * weave * seeP ) * ( 1.0 + 0.42 * fold ); bool shin = kind > 7.5 && kind < 8.5; if ( shin ) c *= 0.80 + 0.26 * figBand; float hemY = shin ? 0.285 : uHem; c = mix( c, uSash * 0.9, uBand * ( 1.0 - smoothstep( 0.006, 0.008, abs( p.y - hemY - 0.022 ) ) ) );
    c *= mix( vec3( 1.0 ), vec3( 0.80, 0.68, 0.52 ), 0.45 * soil ); c = mix( c, c * vec3( 0.86, 0.80, 0.70 ), uFlour ); diffuseColor.rgb = c; roughnessFactorR = 0.92;
  } else if ( kind < 3.5 ) {
    float r = floor( vLine + 0.5 ), m = mod( r, 4.0 ); vec3 c = m < 0.5 ? vec3( 0.05, 0.32, 0.32 ) : m < 1.5 ? vec3( 0.40, 0.045, 0.025 ) : m < 2.5 ? vec3( 0.62, 0.50, 0.32 ) : vec3( 0.03, 0.07, 0.26 ); float bead = 0.75 + 0.35 * sin( atan( p.x, p.z ) * 150.0 ) * seeP; diffuseColor.rgb = c * bead * mix( 0.55, 1.0, figRidge( vLine + 0.5 ) ); roughnessFactorR = 0.34;
  } else if ( kind < 4.5 ) {
    if ( uBound > 0.5 ) diffuseColor.rgb = uLinen * ( 0.86 + 0.24 * cF( p.zy * 24.0 ) ); else { float curl = 0.5 + 0.5 * sin( p.y * 700.0 ) * sin( atan( p.x, p.z - uEye.z + 0.09 ) * 60.0 ); diffuseColor.rgb = uHair * ( 0.6 + 0.9 * mix( 0.5, curl, seeP ) ); } roughnessFactorR = 0.8;
  } else if ( kind < 5.5 ) { diffuseColor.rgb = uHair * ( 0.55 + 0.75 * figBand ) * ( 0.8 + 0.4 * sin( p.y * 260.0 + floor( vLine ) * 2.4 ) * seeP ); roughnessFactorR = 0.55; }
  else if ( kind < 6.5 ) { vec2 e = vec2( abs( p.x ) - uEye.x, p.y - uEye.y ) / uEye.w; float r = length( e ); vec3 c = mix( vec3( 0.70, 0.66, 0.60 ), vec3( 0.075, 0.032, 0.014 ), 1.0 - smoothstep( 0.0058, 0.0066, r ) ); c = mix( c, vec3( 0.004 ), 1.0 - smoothstep( 0.0026, 0.0032, r ) ); diffuseColor.rgb = c * 0.92; roughnessFactorR = 0.08; }
  else { diffuseColor.rgb = uSash * ( 0.75 + 0.4 * cF( p.xy * 60.0 ) ); roughnessFactorR = 0.85; }
  diffuseColor.rgb *= mix( 0.55, 1.0, vTint.a ); }`;
function stuff(U) {
  const m = figureMaterial({ grain: 40, deep: 0.0035, key: '-remet', more: (s) => { Object.assign(s.uniforms, U); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTone; uniform vec3 uLinen; uniform vec3 uSash; uniform vec3 uHair; uniform vec4 uEye; uniform float uKohl; uniform float uBeard; uniform float uBound; uniform float uBand; uniform float uHem; uniform float uFlour; float roughnessFactorR = 0.8;')
    .replace('#ifdef USE_FOG', '#ifdef USE_FOG').replace('cityAo = vTint.a', PAINT + '\ncityAo = vTint.a').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = roughnessFactorR;'); } }); m.envMapIntensity = 0.5; return m;
}

// ---- how each thing they do is done, on a body that stands with its soles at 0 and faces +z: where the hips are and how they lean, how
// the back bends, where the feet and the hands are, all at a time t of its own. [x to the left, y up, z ahead]
const foot = (x, y, z, pitch = 0) => ({ x, y, z, pitch }), sw = Math.sin, up01 = (v) => 0.5 + 0.5 * v;
const DOWN = { l: [0.225, 0.82, 0.05], r: [-0.225, 0.82, 0.05] }, STAND = { y: 0.935, z: 0, lean: 0, bend: 0, l: foot(0.10, 0.08, 0.03), r: foot(-0.10, 0.08, -0.02) }, KNEEL = { y: 0.315, z: -0.12, lean: 0.05, bend: 0.06, l: foot(0.10, 0.075, -0.235, 1.15), r: foot(-0.10, 0.075, -0.235, 1.15), knee: [0.12, -0.35, 1] };
export const POSES = {
  stand: (t, o) => ({ ...STAND, lean: 0.01, turn: 0.10 * sw(t * 0.31), sway: 0.02 * sw(t * 0.42), hl: [0.215, 0.83 + 0.004 * sw(t), 0.045], hr: [-0.215, 0.83, 0.045], ...o }),
  // hands spread, a word being said with them
  talk: (t) => ({ ...STAND, turn: 0.06 * sw(t * 0.7), sway: 0.015 * sw(t * 0.5), hl: [0.23, 0.86, 0.09], hr: [-0.21 - 0.05 * sw(t * 2.1), 1.16 + 0.06 * sw(t * 2.6), 0.30 + 0.05 * sw(t * 1.7)], open: 1 }),
  // two hands lifted, palms out: a greeting
  greet: (t) => ({ ...STAND, bend: 0.12, hl: [0.20, 1.36 + 0.01 * sw(t * 2), 0.33], hr: [-0.20, 1.36 + 0.01 * sw(t * 2), 0.33], palm: 1 }),
  arms: (t) => ({ ...STAND, sway: 0.02 * sw(t * 0.35), hl: [-0.05, 1.13, 0.19], hr: [0.06, 1.10, 0.215] }),
  // kneeling behind what is for sale; now and then a hand held out over it
  sell: (t) => { const k = smooth01(clamp(sw(t * 0.42) * 3 - 1.3, 0, 1)); return { ...KNEEL, turn: 0.18 * sw(t * 0.23), bend: 0.08 + 0.12 * k, hl: [0.15, 0.40, 0.20], hr: [-0.15 + 0.03 * k, 0.40 + 0.28 * k, 0.20 + 0.27 * k], open: k }; },
  // a stone pushed out over the slab and drawn back, the whole back behind it
  grind: (t) => { const u = sw(t * 4.4); return { ...KNEEL, y: 0.42 + 0.03 * u, z: -0.10 + 0.05 * u, lean: 0.62 + 0.12 * u, bend: 0.22 + 0.06 * u, hl: [0.075, 0.33 - 0.03 * u, 0.55 + 0.15 * u], hr: [-0.075, 0.33 - 0.03 * u, 0.55 + 0.15 * u], held: 1, down: 0.5 }; },
  // both fists into the dough, one and then the other
  knead: (t) => { const u = sw(t * 3.4); return { ...KNEEL, y: 0.36, lean: 0.36 + 0.03 * Math.abs(u), bend: 0.30, turn: 0.10 * u, hl: [0.085, 0.30 - 0.05 * Math.max(0, u), 0.47 + 0.05 * u], hr: [-0.085, 0.30 - 0.05 * Math.max(0, -u), 0.47 - 0.05 * u], held: 0.7, down: 0.5 }; },
  // bent to the mouth of the oven, a loaf on the palm: in, slapped to the wall, and out
  bake: (t) => { const u = (t * 0.24) % 1, k = smooth01(clamp(u < 0.3 ? u / 0.22 : (0.62 - u) / 0.2, 0, 1)); return { ...STAND, y: 0.90 - 0.06 * k, lean: 0.20 + 0.40 * k, bend: 0.10 + 0.24 * k, hl: [0.20, 0.92, 0.16], hr: [-0.12 + 0.08 * k, 1.03 - 0.23 * k, 0.36 + 0.26 * k], open: 1, loaf: u < 0.34 || u > 0.72 }; },
  // on the heels by a fire, a fan going
  fan: (t) => ({ ...KNEEL, lean: 0.14, bend: 0.16, hl: [0.16, 0.41, 0.19], hr: [-0.16 + 0.03 * sw(t * 9), 0.50, 0.38], held: 1 }),
  // on the ground, the knees up and the arms about them
  sit: (t) => ({ y: 0.145, z: -0.10, lean: -0.10, bend: 0.32 + 0.012 * sw(t * 0.9), turn: 0.08 * sw(t * 0.21), l: foot(0.13, 0.08, 0.40), r: foot(-0.13, 0.08, 0.40), knee: [0.10, 1, 0.5], hl: [0.03, 0.46, 0.33], hr: [-0.05, 0.44, 0.335] }),
  // the same, the hands held to the fire
  warm: (t) => ({ y: 0.145, z: -0.10, lean: -0.04, bend: 0.36, turn: 0.07 * sw(t * 0.19), l: foot(0.15, 0.08, 0.38), r: foot(-0.14, 0.08, 0.42), knee: [0.16, 1, 0.5], hl: [0.13, 0.52 + 0.01 * sw(t * 1.3), 0.50], hr: [-0.13, 0.52, 0.50], palm: 0.7 }),
  // on the knees by a fire, the hands held to it
  heat: (t) => ({ ...KNEEL, lean: 0.12, bend: 0.12, turn: 0.07 * sw(t * 0.19), hl: [0.13, 0.62 + 0.01 * sw(t * 1.3), 0.40], hr: [-0.13, 0.62, 0.40], palm: 0.7 }),
  // a pole down to the bed of the river, and the whole weight walked along it
  pole: (t) => { const u = (t * 0.22) % 1, k = u < 0.7 ? smooth01(u / 0.7) : 1 - smooth01((u - 0.7) / 0.3); return { ...STAND, y: 0.90, lean: 0.06 + 0.16 * k, bend: 0.05 + 0.12 * k, turn: -0.35, l: foot(0.13, 0.08, 0.16), r: foot(-0.13, 0.08, -0.18), hl: [-0.10, 1.34 - 0.30 * k, 0.36 - 0.05 * k], hr: [-0.24, 1.02 - 0.24 * k, 0.24 - 0.10 * k], held: 1, tilt: k }; },
  // a rope, hand over hand
  haul: (t) => { const u = sw(t * 2.2); return { ...STAND, y: 0.88, z: -0.08, lean: -0.10 - 0.05 * u, bend: 0.12, l: foot(0.12, 0.08, 0.22), r: foot(-0.12, 0.08, -0.14), hl: [0.03, 1.05 + 0.02 * u, 0.42 + 0.14 * u], hr: [-0.05, 1.02 - 0.02 * u, 0.42 - 0.14 * u], held: 1 }; },
};
// what is carried, and with which hands: a jar on the head, a basket on the shoulder, something before one in two hands
const CARRY = { head: { l: null, r: [-0.17, 1.80, 0.06], neck: 0.05 }, shoulder: { l: [0.23, 1.55, 0.13], r: null, neck: 0 }, two: { l: [0.13, 1.02, 0.30], r: [-0.13, 1.02, 0.30], neck: 0 }, lamp: { l: null, r: [-0.15, 1.16, 0.36], neck: 0 }, none: null };

// ---- the many: they share their shapes, their programs, and the things they hold
export function createRemet({ figure, lite = false, props = null }) {
  const group = new THREE.Group(), all = [], shapes = {}, keep = [];
  // one shape worn a certain way: its corners are everybody's, its triangles only those of what is worn
  function worn(name, kinds) {
    const key = name + kinds.join(); if (shapes[key]) return shapes[key]; const src = figure[name].geometry, cut = src.attributes.aCut.array, idx = src.index.array, out = []; for (let i = 0; i < idx.length; i += 3) if (kinds.includes(cut[2 * idx[i] + 1])) out.push(idx[i], idx[i + 1], idx[i + 2]);
    const g = new THREE.BufferGeometry(); for (const k in src.attributes) g.setAttribute(k, src.attributes[k]); g.setIndex(new THREE.BufferAttribute(new Uint16Array(out), 1)); keep.push(g); return (shapes[key] = g);
  }
  function add(look) { const b = createPerson({ look, figure, worn, lite, props }); all.push(b); group.add(b.group); return b; }
  return { group, all, add, dispose() { for (const b of all) b.dispose(); for (const g of keep) g.dispose(); for (const n in figure) figure[n].geometry.dispose(); } };
}

/** `look`: { woman, tone, linen, sash, hair: 'short'|'wig'|'bound'|'bare', long (a man's kilt to the shin), collar, tall, grey, beard }. */
function createPerson({ look, figure, worn, props }) {
  const name = look.woman ? 'woman' : 'man', near = figure[name], group = new THREE.Group(), rig = createRig(near.bones), id = rig.id, eye = near.bones[id.eyeL].at, col = (c) => new THREE.Color(c);
  const kinds = [1, 6, look.woman ? 2 : look.long ? 8 : 2, ...(look.woman ? [9] : [7]), ...(look.collar ? [3] : []), ...(look.hair === 'wig' ? [5] : look.hair === 'bare' ? [] : [4])].sort();
  const U = { uTone: { value: col(look.tone || TONES[0]) }, uLinen: { value: col(look.linen || CLOTHS[0]) }, uSash: { value: col(look.sash || SASHES[0]) }, uHair: { value: col(look.grey ? '#6d675f' : '#0d0a09') }, uEye: { value: new THREE.Vector4(eye[0], eye[1], eye[2], look.woman ? 1.1 : 1.15) }, uKohl: { value: look.kohl ?? 0.85 }, uBeard: { value: look.beard || 0 }, uBound: { value: look.hair === 'bound' ? 1 : 0 }, uBand: { value: look.band ? 1 : 0 }, uHem: { value: look.woman ? 0.15 : 0.5 }, uFlour: { value: look.flour || 0 } }, mat = stuff(U);
  const make = (n) => { const m = new THREE.SkinnedMesh(worn(n, kinds), mat); m.frustumCulled = false; return m; }, hi = make(name), lo = make(name + '-far'); group.add(rig.bones[0]); for (const m of [hi, lo]) { group.add(m); m.bind(rig.skeleton, new THREE.Matrix4()); m.matrixAutoUpdate = false; } lo.visible = false;
  const tall = look.tall || (look.woman ? 0.93 : 0.97), S = { p: V(), yaw: 0, v: 0, pose: 'stand', look: null, carry: 'none', say: 0, size: 1, t: look.seed || 0, sink: 0 };
  const A = { y: 0.935, z: 0, lean: 0, bend: 0, turn: 0, sway: 0, l: [0.1, 0.08, 0], r: [-0.1, 0.08, 0], pl: 0, pr: 0, hl: [...DOWN.l], hr: [...DOWN.r], knee: [0.02, 0, 1], go: 0, gait: (look.seed || 0) % 1, hy: 0, nod: 0, fist: 0.25, palm: 0, blink: 2, lid: 0, neck: 0 }, held = {};
  const q1 = Q(), q2 = Q(), q3 = Q(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), inv = Q();
  // a thing of theirs, on a bone: `at` where on the standing body
  function hold(slot, mesh, bone = 'head', at = [0, 0, 0], turn = null) { if (held[slot]) { held[slot].parent.remove(held[slot]); held[slot] = null; } if (!mesh) return null; const o = mesh; const i = id[bone]; o.position.set(at[0], at[1], at[2]).sub(rig.at[i]); if (turn) o.rotation.set(...turn); rig.bones[i].add(o); held[slot] = o; return o; }
  const mix3 = (a, b, k) => { for (let i = 0; i < 3; i++) a[i] += (b[i] - a[i]) * k; };
  function update(dt, t) {
    S.t += dt; const T = S.t, moving = S.v > 0.05, P = (POSES[S.pose] || POSES.stand)(T), C = CARRY[S.carry], k = ease(dt, moving ? 0.12 : 0.22), G = A.go = toward(A.go, moving ? 1 : 0, dt, 0.13), v = S.v / tall;
    const stride = 0.95 + 0.34 * v, w = A.gait * 2 * Math.PI; A.gait = (A.gait + (v / stride) * dt) % 1; const W = moving ? STAND : P;
    for (const n of ['y', 'z', 'lean', 'bend']) A[n] += ((W[n] || 0) - A[n]) * k; A.turn += ((moving ? 0 : P.turn || 0) - A.turn) * k; A.sway += ((moving ? 0 : P.sway || 0) - A.sway) * k; mix3(A.knee, W.knee || [0.06, 0, 1], k);
    A.fist += ((C || (!moving && P.held) ? P.held ?? 0.5 : !moving && P.open ? 0.02 : 0.25) - A.fist) * k; A.palm += ((moving ? 0 : P.palm || 0) - A.palm) * k;
    // the feet: where the pose has them; walking, each stays where it came down till the body is past it
    for (const [n, s, off] of [['l', 1, 0], ['r', -1, 0.5]]) { const f = W[n], to = [f.x, f.y, f.z]; let pitch = f.pitch || 0; if (G > 0.01) { const u = (A.gait + off) % 1, half = stride * 0.30; let z, y = 0.08, p; if (u < 0.6) { z = half - (u / 0.6) * 2 * half; p = u < 0.1 ? -0.28 * (1 - u / 0.1) : u > 0.42 ? ((u - 0.42) / 0.18) * 0.75 : 0; y += p > 0 ? 0.105 * p : 0; } else { const e = (u - 0.6) / 0.4; z = -half + smooth01(e) * 2 * half; p = 0.75 * (1 - e) ** 1.5 - 0.28 * e; y += 0.08 * (1 - e) + 0.075 * Math.sin(Math.PI * e); } to[0] += (s * 0.072 - to[0]) * G; to[1] += (y - to[1]) * G; to[2] += (z - to[2]) * G; pitch += (p - pitch) * G; } const kk = moving ? 1 - (1 - k) * (1 - G) : k; mix3(A[n], to, kk); A['p' + n] += (pitch - A['p' + n]) * kk; }
    // the hips and the back
    const br = Math.sin(T * 1.5), bob = G * (0.018 * Math.cos(2 * w - 0.3) - 0.022); q1.copy(rx(A.lean + 0.035 * G)).premultiply(ry(A.turn * 0.4 + 0.10 * G * Math.sin(w + 1.57))).multiply(rz(A.sway + 0.03 * G * Math.sin(w))); v1.set(A.sway * 0.8 + 0.016 * G * Math.sin(w), A.y + bob, A.z); rig.root(0, v1, q1);
    const arm = G * (1 - 0.7 * (C ? 1 : 0)); rig.bend('spine', q2.copy(rx(A.bend * 0.55)).multiply(ry(A.turn * 0.3 - 0.11 * G * Math.sin(w + 1.57))).multiply(rz(-A.sway * 0.7))); rig.bend('chest', q2.copy(rx(A.bend * 0.6 - 0.012 * br)).multiply(ry(A.turn * 0.3 - 0.08 * arm * Math.sin(w + 1.57))));
    // what they look at: whoever is near, or what the hands do
    rig.place(id.neck); let ty = 0, tp = P.down && !moving ? -0.55 * P.down : 0; if (S.look) { v1.copy(S.look).sub(S.p).applyQuaternion(inv.copy(ry(-S.yaw))).multiplyScalar(1 / tall); v2.copy(rig.P[id.neck]); v2.y += 0.14; v1.sub(v2); const a = Math.atan2(v1.x, v1.z); if (Math.abs(a) < 2) { ty = clamp(a, -1.15, 1.15); tp = clamp(Math.atan2(v1.y, Math.hypot(v1.x, v1.z)), -0.6, 0.6); } } else if (!P.down) ty = 0.25 * Math.sin(T * 0.27) * (1 - G);
    if (C?.neck) { ty *= 0.35; tp *= 0.2; } A.hy = toward(A.hy, ty, dt, 0.16); A.nod = toward(A.nod, tp, dt, 0.16); q2.copy(ry(A.hy)).multiply(rx(-A.nod)); q3.copy(rig.W[id.chest]).slerp(q2, 0.55); rig.turn('neck', q3); rig.turn('head', q2.multiply(rz(-A.hy * 0.06 + 0.03 * S.say * Math.sin(T * 2.3)))); rig.bend('jaw', rx(S.say * (0.05 + 0.05 * Math.sin(T * 13) + 0.035 * Math.sin(T * 7.7))));
    if ((A.blink -= dt) < 0) { A.blink = 1.5 + 4 * Math.abs(Math.sin(T * 7.1)); A.lid = 1; } A.lid = Math.max(0, A.lid - dt / 0.17); rig.bend('lids', rx(0.62 * Math.sin(Math.PI * A.lid) - 0.04)); const g = clamp(ty - A.hy, -0.35, 0.35); for (const n of ['eyeL', 'eyeR']) rig.bend(n, q2.copy(ry(g)).multiply(rx(-clamp(tp - A.nod, -0.3, 0.3))));
    // the hands: at work, or swinging, or up to what is carried
    for (const [n, N, s] of [['hl', 'L', 1], ['hr', 'R', -1]]) { const c = C?.[n[1]]; let to = c || (moving || C ? [s * 0.225, 0.83, 0.05] : P[n]); if (G > 0.01 && !c) { const a = Math.sin(w + (s > 0 ? -1.57 : 1.57)) * 0.42 * arm; to = [s * 0.225, 1.44 - 0.60 * Math.cos(a), 0.06 + 0.52 * Math.sin(a) * (a > 0 ? 1.1 : 0.85)]; } mix3(A[n], to, moving && !c ? 1 - (1 - k) * (1 - G * 0.6) : k);
      rig.keep('clav' + N); const h = v2.set(...A[n]); rig.reach('arm' + N, 'fore' + N, 'hand' + N, h, v3.set(s * 0.55, c && c[1] > 1.4 ? 0.1 : -0.55, c && c[1] > 1.4 ? 0.15 : -0.8));
      if (A.palm > 0.02) q2.copy(rx(-1.35 * A.palm)).multiply(ry(s * 1.5 * A.palm)); else if (c && c[1] > 1.4) q2.copy(rz(-s * 0.6)); else q2.copy(rx(-0.05)).multiply(ry(P.open && !moving ? s * 1.2 : 0)); rig.bend('hand' + N, q2); const f = A.fist * (1 - A.palm); rig.bend('grip' + N, rz(-s * (0.12 + 1.15 * f))); rig.bend('curl' + N, rz(-s * (0.18 + 1.35 * f))); }
    for (const [n, N, s] of [['l', 'L', 1], ['r', 'R', -1]]) { rig.reach('thigh' + N, 'shin' + N, 'foot' + N, v2.set(...A[n]), v3.set(s * A.knee[0], A.knee[1], A.knee[2])); const p = A['p' + n]; rig.turn('foot' + N, q2.copy(rx(p)).multiply(ry(s * 0.10))); rig.bend('toe' + N, rx(-Math.max(0, Math.min(p, 0.9)) * 0.85)); }
    rig.set(); group.position.set(S.p.x, S.p.y - S.sink, S.p.z); group.rotation.y = S.yaw; group.scale.setScalar(tall * S.size); void v4; void wrap;
    return P;
  }
  return { look, S, A, rig, group, mat, hi, lo, hold, held, update, tall, far(on) { if (lo.visible !== on) { lo.visible = on; hi.visible = !on; } }, dispose() { mat.dispose(); } };
}
