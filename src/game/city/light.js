// light.js — HOW THE CITY IS LIT, for the stone and for whoever walks in it alike: the key light (sky.js: the Sun, or the
// Moon) with the temple's own shadows; and the light that comes from everywhere else, read out of two boxes of numbers
// reckoned beforehand (scripts/city/light.mjs), one inside the hall and one round it, so the hall is as dark as a hall
// under a stone roof is, and what light there is comes from the windows and off the floor. Every lit thing that comes
// into the scene is made to take it (adoptAll), as the island's things take the island's (island/terrain.js).
import * as THREE from 'three';
import { AXIS, HALL, GREAT, SMALL } from './plan.js';
import { unlog } from './maps.js';

const V3 = (...a) => new THREE.Vector3(...a);
export const LAYER = { still: 2, moving: 3 };                                // which shadow map a thing is drawn into
export const SHARED = {
  uCityOn: { value: 0 }, uCityV2W: { value: new THREE.Matrix4() }, uCityTurn: { value: new THREE.Vector2(Math.cos(AXIS), Math.sin(AXIS)) },
  uCityShade0: { value: null }, uCityShade1: { value: null }, uCityShade2: { value: null }, uCityShade3: { value: null }, uCityFar: { value: 0 }, uCityShadeM: { value: [0, 1, 2, 3].map(() => new THREE.Matrix4()) }, uCityShadeT: { value: new THREE.Vector4() }, uCityShadeO: { value: new THREE.Vector4() }, uCityShadeZ: { value: new THREE.Vector4() },
  uCityInE: { value: null }, uCityInD: { value: null }, uCityOutE: { value: null }, uCityOutD: { value: null }, uCityInO: { value: V3() }, uCityInS: { value: V3(1, 1, 1) }, uCityOutO: { value: V3() }, uCityOutS: { value: V3(1, 1, 1) },
  uCityOpen: { value: 1 }, uCityUnder: { value: 0 }, uCityOutside: { value: 1 }, uCityShaft: { value: null }, uCitySun: { value: V3(0, 1, 0) }, uCityDust: { value: new THREE.Vector3() }, uCityEye: { value: V3() },
};
const n1 = (v) => v.toFixed(3);
export const LIGHT_GLSL = `
float cityAo = 1.0;          // how much of the light from every way a stuff says its own folds leave it (figure.js)
uniform float uCityOn; uniform highp mat4 uCityV2W; uniform highp vec2 uCityTurn; uniform float uCityOpen;
uniform highp sampler2DShadow uCityShade0; uniform highp sampler2DShadow uCityShade1; uniform highp sampler2DShadow uCityShade2;
uniform mat4 uCityShadeM[ 4 ]; uniform vec4 uCityShadeT; uniform vec4 uCityShadeO; uniform vec4 uCityShadeZ;
#ifdef CITY_FAR
uniform highp sampler2DShadow uCityShade3; uniform float uCityFar;
#endif
uniform highp sampler3D uCityInE; uniform highp sampler3D uCityInD; uniform highp sampler3D uCityOutE; uniform highp sampler3D uCityOutD;
uniform vec3 uCityDust; uniform vec3 uCityEye; uniform float uCityOutside; uniform float uCityUnder; uniform vec3 uCityInO; uniform vec3 uCityInS; uniform vec3 uCityOutO; uniform vec3 uCityOutS;
vec3 cityOf( vec3 w ) { return vec3( w.x * uCityTurn.x + w.z * uCityTurn.y, w.y, - w.x * uCityTurn.y + w.z * uCityTurn.x ); }
// the share of the key light's disc a map leaves: nine of the GPU's own soft comparisons on a grid r texels apart
float cityTap( highp sampler2DShadow s, mat4 m, vec3 w, float texel, float bias, float r ) {
  vec3 c = ( m * vec4( w, 1.0 ) ).xyz * 0.5 + 0.5;
  if ( any( lessThan( c, vec3( 0.0 ) ) ) || any( greaterThan( c, vec3( 1.0 ) ) ) ) return 1.0;
  float z = c.z - bias, o = texel * r;
  float a = texture( s, vec3( c.xy, z ) ) * 2.0;
  a += texture( s, vec3( c.xy + vec2( o, o ), z ) ) + texture( s, vec3( c.xy + vec2( - o, o ), z ) ) + texture( s, vec3( c.xy + vec2( o, - o ), z ) ) + texture( s, vec3( c.xy - vec2( o, o ), z ) );
  o *= 1.4142;
  a += texture( s, vec3( c.xy + vec2( o, 0.0 ), z ) ) + texture( s, vec3( c.xy - vec2( o, 0.0 ), z ) ) + texture( s, vec3( c.xy + vec2( 0.0, o ), z ) ) + texture( s, vec3( c.xy - vec2( 0.0, o ), z ) );
  return a * 0.1;
}
// how far in under the hall's roof a place is: 0 outside, 1 within
float cityIn( vec3 q ) { return smoothstep( 13.0, 16.0, q.x ) * step( q.x, ${n1(HALL.a1 + 0.1)} ) * step( abs( q.z ), ${n1(HALL.c + 0.1)} ) * step( q.y, abs( q.z ) < 12.0 ? ${n1(GREAT.beam + 0.15)} : ${n1(SMALL.beam + 0.15)} ); }
// the hall and the way in through the gate: what an eye that has opened to the hall sees as it is; what is past it, out in the sun, it narrows to
float cityNear( vec3 q ) { return max( cityIn( q ), smoothstep( -0.5, 3.0, q.x ) * step( q.x, 16.0 ) * step( abs( q.z ), 3.7 ) * step( q.y, 26.5 ) ); }
float cityKey( vec3 w, vec3 n ) {
  if ( uCityOn < 0.5 ) return 1.0;
  vec3 q = cityOf( w );
  bool hall = q.x > 1.0 && q.x < 68.0 && abs( q.z ) < 54.0 && q.y < 24.5;
#ifdef CITY_FAR
  // the ground and what is built of brick or stone also take the shadows of the whole town, from a coarser map
  if ( q.x < -192.0 || q.x > 84.0 || q.z < -58.0 || q.z > 88.0 ) { float far = uCityFar > 0.5 ? cityTap( uCityShade3, uCityShadeM[ 3 ], w + n * uCityShadeO.w, uCityShadeT.w, uCityShadeZ.w, 0.8 ) : 1.0; return far > 0.0 ? far * cityTap( uCityShade2, uCityShadeM[ 2 ], w + n * uCityShadeO.z, uCityShadeT.z, uCityShadeZ.z, 1.2 ) : far; }
#endif
  float s = hall ? cityTap( uCityShade0, uCityShadeM[ 0 ], w + n * uCityShadeO.x, uCityShadeT.x, uCityShadeZ.x, 1.5 ) : cityTap( uCityShade1, uCityShadeM[ 1 ], w + n * uCityShadeO.y, uCityShadeT.y, uCityShadeZ.y, 0.9 );
  if ( s > 0.0 ) s *= cityTap( uCityShade2, uCityShadeM[ 2 ], w + n * uCityShadeO.z, uCityShadeT.z, uCityShadeZ.z, 1.2 );
  return s;
}
// light from every way at a place, onto a face turned n: its mean and which way most of it comes (Geomerics' curve)
vec3 cityBox( highp sampler3D e, highp sampler3D d, vec3 at, vec3 n ) {
  vec3 E = texture( e, at ).rgb, D = texture( d, at ).xyz * 2.0 - 1.0;
  float r = clamp( length( D ), 0.001, 0.97 ), k = 0.5 * ( 1.0 + clamp( dot( D, n ) / r, -1.0, 1.0 ) ), p = 1.0 + 2.0 * r, a = ( 1.0 - r ) / ( 1.0 + r );
  return E * ( a + ( 1.0 - a ) * ( p + 1.0 ) * pow( k, p ) );
}
vec3 cityFill( vec3 w, vec3 n ) {
  vec3 q = cityOf( w ), m = cityOf( n ); float k = cityIn( q );
  vec3 o = vec3( 0.0 );
  if ( k < 1.0 ) o = cityBox( uCityOutE, uCityOutD, ( q + m * 1.6 - uCityOutO ) / uCityOutS, m );
  if ( k <= 0.0 ) return o;
  return mix( o, cityBox( uCityInE, uCityInD, ( clamp( q + m * 0.55, vec3( ${n1(HALL.a0)}, 0.0, ${n1(-HALL.c)} ), vec3( ${n1(HALL.a1)}, ${n1(GREAT.beam)}, ${n1(HALL.c)} ) ) - uCityInO ) / uCityInS, m ), k );
}
`;
// THE LIGHT SEEN IN THE HALL'S AIR: dust, between the eye and what is looked at, where the Sun's shafts cross it. Where the
// Sun is, in the hall's air, is worked out in half-metre cells from the hall's shadow map whenever the light has moved
// (createShades); the way from the eye to the stone is walked through them in a few steps, begun a little further on from
// one dot of the picture to the next, so the steps are not seen
export const SHAFT = { o: [HALL.a0 - 13, 0, -HALL.c], s: [HALL.a1 - HALL.a0 + 13, 23, 2 * HALL.c], n: [112, 46, 206] };
const v3 = (v) => `vec3( ${v.map(n1).join(', ')} )`;
const DUST_GLSL = `
uniform highp sampler3D uCityShaft; uniform vec3 uCitySun;
vec3 cityDust( vec3 w ) {
  if ( uCityDust.x + uCityDust.y <= 0.0 ) return vec3( 0.0 );
  vec3 a = ( cityOf( uCityEye ) - ${v3(SHAFT.o)} ) / ${v3(SHAFT.s)}, d = ( cityOf( w ) - ${v3(SHAFT.o)} ) / ${v3(SHAFT.s)} - a, i0 = - a / ( d + 1.0e-6 ), i1 = ( 1.0 - a ) / ( d + 1.0e-6 ), lo = min( i0, i1 ), hi = max( i0, i1 );
  float t0 = max( 0.0, max( lo.x, max( lo.y, lo.z ) ) ), t1 = min( 1.0, min( hi.x, min( hi.y, hi.z ) ) ); if ( t1 <= t0 ) return vec3( 0.0 );
  float n = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ), s = 0.0; vec3 p = a + d * t0, st = d * ( t1 - t0 ) / CITY_STEPS;
  for ( float i = 0.0; i < CITY_STEPS; i += 1.0 ) s += textureLod( uCityShaft, p + st * ( i + n ), 0.0 ).r;
  float g = dot( normalize( w - uCityEye ), uCitySun );          // dust throws light mostly onward: a shaft is brightest looked at toward the Sun
  return uCityDust * ( s / CITY_STEPS * length( w - uCityEye ) * ( t1 - t0 ) * 0.6975 / pow( 1.3025 - 1.1 * g, 1.5 ) );
}
`;
const CLEAR_VERT = `
#ifdef USE_FOG
{ vec3 cq = ( uCityV2W * mvPosition ).xyz; cq = vec3( cq.x * uCityTurn.x + cq.z * uCityTurn.y, cq.y, - cq.x * uCityTurn.y + cq.z * uCityTurn.x ); vFogDepth *= mix( 1.0, uCityOutside * ( 1.0 - step( 0.0, cq.x ) * step( cq.x, 70.0 ) * step( abs( cq.z ), 54.0 ) * step( cq.y, 26.6 ) ), uCityUnder ); }
#endif`;
const CITY_LOOP = `#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	vec3 cityW = ( uCityV2W * vec4( geometryPosition, 1.0 ) ).xyz, cityN = normalize( mat3( uCityV2W ) * geometryNormal );
	float cityShade = cityKey( cityW, normalize( mat3( uCityV2W ) * CITY_FACE ) );
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if UNROLLED_LOOP_INDEX == 0
		directLight.color *= cityShade;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
`;
// three's own loop, whole, in whichever release it is: from its first words to its #endif
const chunk = THREE.ShaderChunk.lights_fragment_begin, i0 = chunk.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), i1 = chunk.indexOf('#pragma unroll_loop_end', i0), i2 = chunk.indexOf('#endif', i1);
const LIT = i0 >= 0 && i2 > 0 ? chunk.slice(0, i0) + CITY_LOOP + chunk.slice(i2 + 6) + `
#if defined( RE_IndirectDiffuse ) && NUM_DIR_LIGHTS > 0
	vec3 cityAll = uCityOn > 0.5 ? cityFill( cityW, cityN ) : irradiance;
	irradiance = cityAll * cityAo;
#endif
` : null;
export const FILL_ENV = `#include <lights_fragment_maps>
#if defined( STANDARD ) && defined( USE_ENVMAP ) && NUM_DIR_LIGHTS > 0
	if ( uCityOn > 0.5 ) { iblIrradiance *= 0.0; radiance *= cityAo * min( 1.0, dot( cityAll, vec3( 0.2126, 0.7152, 0.0722 ) ) / max( uCityOpen, 1.0e-6 ) ); }
#endif`;

export const STEPS = { n: 20 };          // how many places along a line of sight the dust is looked at (fewer where the picture is plain)
const ADOPTED = new WeakSet();
// make a lit material take the city's light (its own onBeforeCompile runs first; sky.js may wrap this again)
export function adopt(material, face = 'geometryNormal', far = false) {
  if (!material || ADOPTED.has(material) || !(material.isMeshStandardMaterial || material.isMeshLambertMaterial || material.isMeshPhongMaterial || material.isMeshToonMaterial)) return false;
  ADOPTED.add(material);
  if (!LIT) { console.warn('[city] three.js\'s light loop is not the one this was written for: no shadows'); return false; }
  const before = material.onBeforeCompile, keyOf = material.customProgramCacheKey.bind(material);
  material.onBeforeCompile = function (shader, renderer) {
    before.call(this, shader, renderer);
    if (!shader.fragmentShader.includes('#include <lights_fragment_begin>')) return;
    Object.assign(shader.uniforms, SHARED);
    shader.fragmentShader = `${far ? '#define CITY_FAR\n' : ''}#define CITY_FACE ${face}\n#define CITY_STEPS ${STEPS.n.toFixed(1)}\n` + shader.fragmentShader.replace('#include <common>', '#include <common>\n' + LIGHT_GLSL + DUST_GLSL).replace('#include <lights_fragment_begin>', LIT).replace('#include <lights_fragment_maps>', FILL_ENV).replace('#include <opaque_fragment>', 'if ( uCityOn > 0.5 ) { vec3 cw = ( uCityV2W * vec4( - vViewPosition, 1.0 ) ).xyz; if ( uCityUnder > 0.0 ) outgoingLight *= mix( 1.0, uCityOutside + ( 1.0 - uCityOutside ) * cityNear( cityOf( cw ) ), uCityUnder ); outgoingLight += cityDust( cw ); }\n#include <opaque_fragment>');
    if (shader.vertexShader.includes('#include <fog_vertex>')) shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform highp mat4 uCityV2W; uniform highp vec2 uCityTurn; uniform float uCityUnder; uniform float uCityOutside;').replace('#include <fog_vertex>', '#include <fog_vertex>' + CLEAR_VERT);
  };
  material.customProgramCacheKey = () => keyOf() + '|city' + face + (far ? 'far' : '');
  material.needsUpdate = true; return true;
}

// ---- the shadow maps: the hall's (fine), the rest of the temple's, a small one that follows the body, and the town's (coarse)
export function createShades({ renderer, scene, lite = false }) {
  const depthMat = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); depthMat.colorWrite = false;
  const make = (size, layer) => { const depth = new THREE.DepthTexture(size, size, THREE.UnsignedShortType); depth.compareFunction = THREE.LessEqualCompare; depth.minFilter = depth.magFilter = THREE.LinearFilter; const target = new THREE.WebGLRenderTarget(size, size, { depthTexture: depth, depthBuffer: true, stencilBuffer: false, format: THREE.RedFormat, type: THREE.UnsignedByteType, generateMipmaps: false }), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 1000); cam.layers.set(layer); return { size, target, depth, cam, due: true }; };
  const maps = [make(lite ? 2048 : 4096, LAYER.still), make(lite ? 2048 : 4096, LAYER.still), make(lite ? 512 : 1024, LAYER.moving), make(lite ? 1 : 4096, LAYER.still)], STILL = lite ? [0, 1] : [0, 1, 3], C = Math.cos(AXIS), S = Math.sin(AXIS);
  // (nobody is shown a map before it is drawn: the last place is still in sight while this one is made, and in it whoever has been in the
  // city before still asks for them. A phone has no map of the town: one lit texel stands for it)
  const show = () => maps.forEach((m, i) => { SHARED['uCityShade' + i].value = lite && i === 3 ? spareDepth(renderer) : m.depth; });
  // the corners each still map must hold, in the world: the hall, and everything from the landing to the third gate
  const corners = (a0, a1, c0, c1, y1) => { const out = []; for (const a of [a0, a1]) for (const c of [c0, c1]) for (const y of [0, y1]) out.push(V3(a * C - c * S, y, a * S + c * C)); return out; };
  const held = [corners(0, 68, -54, 54, 24.5), corners(-192, 84, -58, 88, 40), null, corners(-200, 430, -340, 510, 34)], last = V3(), Z = V3(), X = V3(), Y = V3(), UP = V3(0, 1, 0);
  const aim = (m, i, pts, dir, back) => {
    Z.copy(dir).normalize(); X.crossVectors(Math.abs(Z.y) > 0.995 ? V3(0, 0, 1) : UP, Z).normalize(); Y.crossVectors(Z, X);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of pts) { const x = p.dot(X), y = p.dot(Y), z = p.dot(Z); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const cam = m.cam, w = x1 - x0, h = y1 - y0, texel = Math.max(w, h) / m.size; if (back.snap) { x0 = Math.floor(x0 / texel) * texel; x1 = x0 + w; y0 = Math.floor(y0 / texel) * texel; y1 = y0 + h; }
    cam.up.copy(Y); cam.position.set(0, 0, 0).addScaledVector(X, (x0 + x1) / 2).addScaledVector(Y, (y0 + y1) / 2).addScaledVector(Z, z1 + back.m); cam.lookAt(cam.position.clone().sub(Z)); cam.left = -w / 2; cam.right = w / 2; cam.top = h / 2; cam.bottom = -h / 2; cam.near = 0.1; cam.far = z1 - z0 + back.m + 2; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    SHARED.uCityShadeM.value[i].multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); SHARED.uCityShadeT.value.setComponent(i, 1 / m.size); SHARED.uCityShadeO.value.setComponent(i, 1.8 * texel); SHARED.uCityShadeZ.value.setComponent(i, (i === 2 ? 0.01 : 0.02 + texel * 0.4) / cam.far); if (i === 3) SHARED.uCityFar.value = 1;
  };
  const draw = (m) => {
    const was = renderer.getRenderTarget(), over = scene.overrideMaterial, bg = scene.background, env = scene.environment, auto = renderer.autoClear, sh = renderer.shadowMap.autoUpdate;
    scene.overrideMaterial = depthMat; scene.background = null; renderer.autoClear = true; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(m.target); renderer.clear(false, true, false); renderer.render(scene, m.cam);
    scene.overrideMaterial = over; scene.background = bg; scene.environment = env; renderer.autoClear = auto; renderer.shadowMap.autoUpdate = sh; renderer.setRenderTarget(was);
  };
  // where the Sun is in the hall's air (SHAFT, above): each cell asks the hall's map at eight places of its own
  const air = new THREE.WebGL3DRenderTarget(...(lite ? [1, 1, 1] : SHAFT.n), { format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false }); air.texture.wrapS = air.texture.wrapT = air.texture.wrapR = THREE.ClampToEdgeWrapping; SHARED.uCityShaft.value = air.texture;
  const airM = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { uMap: SHARED.uCityShade0, uM: { value: new THREE.Matrix4() }, uLayer: { value: 0 }, uZ: { value: 0 }, uTurn: SHARED.uCityTurn }, vertexShader: 'void main() { gl_Position = vec4( position.xy, 0.0, 1.0 ); }', fragmentShader: `
    precision highp float; uniform highp sampler2DShadow uMap; uniform mat4 uM; uniform float uLayer; uniform float uZ; uniform vec2 uTurn; out vec4 o;
    void main() { float s = 0.0; for ( int i = 0; i < 12; i ++ ) { float k = float( i ); vec3 j = fract( vec3( 0.5, 0.5, 0.5 ) + k * vec3( 0.8191725, 0.6710436, 0.5497005 ) ) - 0.5, q = ( vec3( gl_FragCoord.xy, uLayer + 0.5 ) + j * 1.5 ) / vec3( ${SHAFT.n.map((n) => n.toFixed(1)).join(', ')} ) * ${v3(SHAFT.s)} + ${v3(SHAFT.o)};
      vec3 w = vec3( q.x * uTurn.x - q.z * uTurn.y, q.y, q.x * uTurn.y + q.z * uTurn.x ), c = ( uM * vec4( w, 1.0 ) ).xyz * 0.5 + 0.5; s += texture( uMap, vec3( c.xy, c.z - uZ ) ); } o = vec4( s / 12.0, 0.0, 0.0, 1.0 ); }` });
  const airQ = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), airM), airS = new THREE.Scene(), airC = new THREE.Camera(); airQ.frustumCulled = false; airS.add(airQ); let airAt = lite ? 1e9 : 0;
  const fillAir = (n) => { const was = renderer.getRenderTarget(), auto = renderer.autoClear; renderer.autoClear = false; airM.uniforms.uM.value.copy(SHARED.uCityShadeM.value[0]); airM.uniforms.uZ.value = SHARED.uCityShadeZ.value.x; for (let i = 0; i < n && airAt < SHAFT.n[2]; i++, airAt++) { airM.uniforms.uLayer.value = airAt; renderer.setRenderTarget(air, airAt); renderer.render(airS, airC); } renderer.setRenderTarget(was); renderer.autoClear = auto; };
  const near = Array.from({ length: 8 }, () => V3());
  return {
    maps,
    update(dir, body) {
      // the temple and the town stand still: their maps are drawn again only when the light has moved a quarter of a degree, one a frame
      if (last.angleTo(dir) > 0.0045 || last.lengthSq() < 0.5) { last.copy(dir).normalize(); for (const i of STILL) maps[i].due = true; if (!maps[0].once) { for (const i of STILL) { aim(maps[i], i, held[i], last, { m: 190 }); draw(maps[i]); maps[i].due = false; } maps[0].once = true; show(); if (!lite) { airAt = 0; fillAir(999); } } }
      for (const i of STILL) if (maps[i].due) { aim(maps[i], i, held[i], last, { m: 190 }); draw(maps[i]); maps[i].due = false; if (!i && !lite) airAt = 0; break; }
      if (airAt < SHAFT.n[2]) fillAir(26);
      const R = 9; near.forEach((v, k) => v.set(body[0] + (k & 1 ? R : -R), body[1] + (k & 2 ? 5 : -2), body[2] + (k & 4 ? R : -R))); aim(maps[2], 2, near, dir, { m: 14, snap: true }); draw(maps[2]);
    },
    again() { for (const i of STILL) maps[i].due = true; },
    dispose() { for (const m of maps) { m.target.dispose(); m.depth.dispose(); } depthMat.dispose(); air.dispose(); airM.dispose(); airQ.geometry.dispose(); },
  };
}
const spare = {};
// a depth texture must always stand behind a shadow sampler (island/terrain.js spareDepth says why): one lit texel, kept
function spareDepth(renderer) {
  if (!spare.target) { const d = new THREE.DepthTexture(1, 1); d.compareFunction = THREE.LessEqualCompare; spare.target = new THREE.WebGLRenderTarget(1, 1, { depthTexture: d, depthBuffer: true, stencilBuffer: false, format: THREE.RedFormat, type: THREE.UnsignedByteType, generateMipmaps: false }); }
  const was = renderer.getRenderTarget(); renderer.setRenderTarget(spare.target); renderer.clear(false, true, false); renderer.setRenderTarget(was); return spare.target.depthTexture;
}
// what whoever has been here takes with them into the next place: nothing of the city's, which is let go of
export function rest(renderer) {
  const d = spareDepth(renderer); for (const i of [0, 1, 2, 3]) SHARED['uCityShade' + i].value = d; SHARED.uCityOn.value = SHARED.uCityFar.value = 0;
  if (!spare.cell) { spare.cell = new THREE.Data3DTexture(new Uint8Array(4).fill(128), 1, 1, 1); spare.cell.needsUpdate = true; } for (const k of ['InE', 'InD', 'OutE', 'OutD', 'Shaft']) SHARED['uCity' + k].value = spare.cell;
}

// ---- the two boxes of light, mixed anew as the light changes: the open sky's, the Sun's come back off the stone, the fires'
export function createFill() {
  const tex = (n, half) => { const cells = n[0] * n[1] * n[2], data = half ? new Uint16Array(4 * cells) : new Uint8Array(4 * cells).fill(128), t = new THREE.Data3DTexture(data, n[0], n[1], n[2]); t.format = THREE.RGBAFormat; t.type = half ? THREE.HalfFloatType : THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  const grids = [null, null], small = [0, 1].map(() => ({ e: tex([1, 1, 1], true), d: tex([1, 1, 1], false), n: [1, 1, 1] })), H = THREE.DataUtils.toHalfFloat, use = ['In', 'Out'];
  const shown = [...small], bind = (g, i) => { SHARED[`uCity${use[i]}E`].value = g.e; SHARED[`uCity${use[i]}D`].value = g.d; }; small.forEach(bind);
  const at = V3();
  const edge = (g) => { if (g.edge) return g.edge; const [a, y, c] = g.n, w = (g.edge = new Float32Array(a * y * c)), e = (i, n, k) => Math.min(1, i / k, (n - 1 - i) / k); for (let q = 0, k = 0; q < c; q++) for (let j = 0; j < y; j++) for (let i = 0; i < a; i++, k++) { const v = Math.max(0, Math.min(e(i, a, 6), e(q, c, 5), (y - 1 - j) / 3, 1)); w[k] = v * v * (3 - 2 * v); } return w; };
  // until a light has been fetched (they come one after another, arrive.js) a plain share of it stands in, the same everywhere: of the
  // open sky's inside and out, and of the Sun's come back off the stone; which way it comes from: more above than below. The Sun's low and
  // high stand in for one another; the fires' for nothing
  const PLAIN = { sky: [0.035, 0.62], sun: [0.006, 0.1], up: [22, 52] }, other = { pale: 'dusk', dusk: 'pale' };
  return {
    /** Some of the light has come: a box of cells (0 the hall, 1 outside), and for one light or more what reaches each of them. It is seen from the next mix on. */
    add({ box, n, o, s, parts }) { (grids[box] ||= { n, o, s, parts: {} }); Object.assign(grids[box].parts, parts); },
    get ready() { return grids.every((g) => g?.parts.sky); },
    // parts: { name: [r, g, b] }: how strong each light is now
    mix(parts) {
      const on = Object.entries(parts).filter(([, v]) => v && v[0] + v[1] + v[2] > 0);
      [0, 1].forEach((i) => {
        const g = grids[i], P = g?.parts || {}, src = [], flat3 = [0, 0, 0];
        if (g && !g.shown) { g.shown = true; SHARED[`uCity${use[i]}O`].value.set(...g.o); SHARED[`uCity${use[i]}S`].value.set(...g.s); bind((shown[i] = { e: tex(g.n, true), d: tex(g.n, false), n: g.n }), i); }
        // (the box round the temple ends in the open: past it the last cell's light goes on for ever, so the fires' is let go of before)
        for (const [k, v] of on) { const p = P[k] || P[other[k]]; if (p) src.push([p, v, i && k === 'fire' ? edge(g) : null]); else if (k !== 'fire') for (let c = 0; c < 3; c++) flat3[c] += v[c] * PLAIN[k === 'sky' ? 'sky' : 'sun'][i]; }
        const cells = g ? g.n[0] * g.n[1] * g.n[2] : 1, E = shown[i].e.image.data, D = shown[i].d.image.data, w0 = 0.2126 * flat3[0] + 0.7152 * flat3[1] + 0.0722 * flat3[2];
        for (let c = 0; c < cells; c++) {
          let r = flat3[0], gg = flat3[1], b = flat3[2], x = 0, y = w0 * PLAIN.up[i], z = 0, w = w0; const j = 3 * c, q = 4 * c;
          for (const [p, v, m] of src) { const f = m ? m[c] : 1, er = unlog[p.e[j]] * v[0] * f, eg = unlog[p.e[j + 1]] * v[1] * f, eb = unlog[p.e[j + 2]] * v[2] * f, l = 0.2126 * er + 0.7152 * eg + 0.0722 * eb; r += er; gg += eg; b += eb; w += l; x += l * p.d[j]; y += l * p.d[j + 1]; z += l * p.d[j + 2]; }
          E[q] = H(Math.min(65000, r)); E[q + 1] = H(Math.min(65000, gg)); E[q + 2] = H(Math.min(65000, b)); E[q + 3] = 15360; const k = w > 0 ? 1 / w : 0; D[q] = 128 + x * k; D[q + 1] = 128 + y * k; D[q + 2] = 128 + z * k; D[q + 3] = 255;
        }
        shown[i].e.needsUpdate = shown[i].d.needsUpdate = true;
      });
    },
    // how much light there is at a place in the city's frame (its mean, as it was last mixed)
    level(a, y, c, inside) { const i = inside ? 0 : 1, g = grids[i]?.shown ? grids[i] : null, t = shown[i], F = THREE.DataUtils.fromHalfFloat; let k = 0; if (g) { const p = [a, y, c].map((v, j) => Math.max(0, Math.min(g.n[j] - 1, Math.floor(((v - g.o[j]) / g.s[j]) * g.n[j])))); k = 4 * ((p[2] * g.n[1] + p[1]) * g.n[0] + p[0]); } const e = t.e.image.data; at.set(F(e[k]), F(e[k + 1]), F(e[k + 2])); return 0.2126 * at.x + 0.7152 * at.y + 0.0722 * at.z; },
    dispose() { for (const g of new Set([...small, ...shown])) { g.e.dispose(); g.d.dispose(); } },
  };
}
