// geru.js — GERU'S BODY, ALIVE: the shape made by scripts/city/sculpt/geru.js, with his hide, his eyes, the gold on the shields of his
// neck, the rings on his forelegs and the drops in his ears; and how he floats, swims, goes under, lies on the bank with his mouth open,
// and gets up and walks. What he does is told in geru-life.js.
//
//  - HIS HIDE is reckoned from where on his standing body a place is: broad plates in rows under him, ovals on his sides, square
//    ones in rings round his tail, a cracked skin on his head with the small dark dots he feels the water with.
//  - A BLOW GOES INTO HIM AS A STONE INTO WATER: rings run over his hide from where it went in (`struck`).
//  - HIS WATER is the city's (water.js): it is told here where he lies in it, how fast he goes, and when he hums.
import * as THREE from 'three';
import { createRig, toward, wrap, smooth01, ease, X, Y, Z } from './rig.js';
import { NOISE_GLSL, BUMP_GLSL } from './noise.js';
import { BELLY, EYE, LINE, FORE, HIND, HEAD, NECK, TAIL } from './geru-shape.js';

const V = (...a) => new THREE.Vector3(...a), Q = () => new THREE.Quaternion(), rx = (a) => Q().setFromAxisAngle(X, a), ry = (a) => Q().setFromAxisAngle(Y, a), rz = (a) => Q().setFromAxisAngle(Z, a);
const HITS = 4, f3 = (v) => v.toFixed(4);

// the rings a blow leaves on him: how far out of his skin it stands, at a place, now
const RINGS_GLSL = `
uniform vec4 uHit[ ${HITS} ]; uniform float uNow;
float hideRings( vec3 p ) { float h = 0.0; for ( int i = 0; i < ${HITS}; i ++ ) { float age = uNow - uHit[ i ].w; if ( age < 0.0 || age > 3.2 ) continue; float r = distance( p, uHit[ i ].xyz ), s = r - 1.25 * age; h += exp( - s * s * 9.0 ) * cos( s * 21.0 ) * exp( - age * 1.15 ) * min( 1.0, age * 9.0 ) / sqrt( 1.0 + r * 3.0 ); } return h; }`;
const HIDE = `
varying vec3 vRest; varying vec3 vRestN; varying vec2 vWear; varying float vOpen; flat varying float vSort; uniform float uWet; uniform float uDry; uniform float uNight;
${NOISE_GLSL}${BUMP_GLSL}${RINGS_GLSL}
// scales: how far a place is from the edge of its own (0 at the crack), which one it is, and how far from its middle
vec2 scaleAt = vec2( 0.0 );
vec3 scales( vec2 q, float loose ) { vec2 i = floor( q ), f = fract( q ); float a = 9.0, b = 9.0, id = 0.0; for ( int y = -1; y <= 1; y ++ ) for ( int x = -1; x <= 1; x ++ ) { vec2 g = vec2( float( x ), float( y ) ), c = i + g; c.x += 0.0; vec2 o = g + 0.5 + loose * ( vec2( cH( c + 3.7 ), cH( c * 1.3 + 9.1 ) ) - 0.5 ) + vec2( 0.5 * mod( c.y, 2.0 ) - 0.25, 0.0 ) - f; float d = dot( o, o ); if ( d < a ) { b = a; a = d; id = cH( c + 0.5 ); scaleAt = i + f + o; } else if ( d < b ) b = d; } return vec3( sqrt( b ) - sqrt( a ), id, sqrt( a ) ); }
// plates laid square
vec3 plates( vec2 q ) { vec2 i = floor( q ), f = abs( fract( q ) - 0.5 ); scaleAt = i + 0.5; return vec3( 1.0 - 2.0 * max( f.x, f.y ), cH( i + 0.5 ), length( f ) ); }
`;
const SKIN = `
  vec3 p = vRest; float X = abs( p.x ), px = max( length( dFdx( p ) ), length( dFdy( p ) ) ), shield = vWear.x, open3 = vOpen, rise = 0.0, crack = 1.0, id = 0.5; vec3 hue;
  float fine = 1.0 - smoothstep( 0.004, 0.014, px ), finer = 1.0 - smoothstep( 0.0012, 0.0042, px ), grit = cN( p.xz * 310.0 + p.y * 270.0 ), blot = cF( vec2( p.z * 2.3 + p.y * 1.1, p.y * 3.4 + 0.6 * X ) + 3.0 );
  float girth = mix( 0.40, 0.075, smoothstep( -0.35, -3.3, p.z ) ), ang = atan( p.y - 0.545, X ), s2 = ang * girth, under = 1.0 - smoothstep( -0.98, -0.62, ang ), over = smoothstep( 0.45, 0.95, ang );
  float legs = step( 0.5, vWear.y ), head = step( 1.5, vWear.y ), tail = smoothstep( -0.52, -0.64, p.z ) * ( 1.0 - legs );
  vec3 DARK = vec3( 0.040, 0.036, 0.025 ), BACK = vec3( 0.105, 0.094, 0.058 ), SIDE = vec3( 0.200, 0.168, 0.092 ), PALE = vec3( 0.545, 0.455, 0.285 ), MUD = vec3( 0.215, 0.158, 0.095 );
  if ( vSort < 1.5 ) {
    vec3 c1; vec2 mid = p.zy;
    // his head: a skin drawn tight over the bone, cracked in lines that follow nothing
    if ( head > 0.5 ) { vec2 q = mix( p.zx, p.zy, step( abs( vRestN.y ), 0.66 ) ); float big = mix( 30.0, 44.0, smoothstep( 1.95, 1.72, p.z ) ); c1 = scales( q * big + 0.9 * cN( q * 15.0 ), 1.0 ); mid = scaleAt / big; rise = 0.0021 * smoothstep( 0.0, 0.13, c1.x ) + 0.0030 * cF( q * 38.0 ); under = smoothstep( 0.532, 0.500, p.y ); over = smoothstep( 0.600, 0.665, p.y ); }
    // his legs: small round scales, larger toward the shoulder
    else if ( legs > 0.5 ) { float big = 42.0; vec3 an = abs( vRestN ); vec2 q = an.y > max( an.x, an.z ) ? p.xz : an.z > an.x ? p.xy : p.zy; c1 = scales( q * big, 0.75 ); mid = scaleAt / big; rise = 0.0040 * smoothstep( 0.72, 0.18, c1.z ); under = smoothstep( 0.1, -0.6, vRestN.y ) * 0.6; over = smoothstep( 0.1, 0.8, vRestN.y ) * 0.7; }
    // the rest of him: broad plates under, square ones round his tail, grains between the shields, ovals on his sides, the largest half way up
    else {
      vec2 q = vec2( p.z, s2 ); float sq = max( under, tail );
      if ( tail > 0.5 ) { vec2 k = vec2( 1.0 / 0.084, 23.0 ); vec2 tq = vec2( p.z + 0.66, s2 ) * k + vec2( 0.5 + 0.16 * cN( vec2( s2 * 19.0, p.z * 3.0 ) ), 0.0 ); tq.y += 0.5 * mod( floor( tq.x ), 2.0 ); c1 = plates( tq ); mid = ( scaleAt - vec2( 0.5, 0.0 ) ) / k - vec2( 0.66, 0.0 ); rise = 0.0036 * smoothstep( 0.0, 0.34, c1.x ) + 0.0014 * cF( q * 60.0 ); }
      else if ( under > 0.5 ) { vec2 k = vec2( 15.0, 18.0 ); c1 = plates( q * k ); mid = scaleAt / k; rise = 0.0038 * smoothstep( 0.0, 0.2, c1.x ); }
      else { float big = over > 0.5 ? 46.0 : mix( 31.0, 23.0, smoothstep( 1.5, 0.7, p.z ) * smoothstep( -0.7, -0.2, ang ) * smoothstep( 0.6, 0.2, ang ) ); c1 = scales( q * vec2( big, big * 1.12 ), over > 0.5 ? 0.85 : 0.55 ); mid = scaleAt / vec2( big, big * 1.12 ); rise = ( over > 0.5 ? 0.0030 : 0.0072 * ( 0.7 + 0.6 * c1.y ) ) * smoothstep( 0.74, 0.16, c1.z ); }
    }
    crack = smoothstep( 0.0, 0.15, c1.x ); id = c1.y;
    // his colours, a whole scale at a time: dark along the back, brass on the sides with black in blots and leaning bars, pale under
    float spot = cF( vec2( mid.x * 2.6 + mid.y * 1.5, mid.y * 3.6 ) + 3.0 ) + 0.16 * ( id - 0.5 ), bars = smoothstep( 0.50, 0.56, spot ), band = smoothstep( 0.44, 0.56, 0.5 + 0.5 * sin( mid.x * 17.0 + 3.4 * cN( mid * vec2( 2.1, 5.0 ) + 9.0 ) ) + 0.5 * ( id - 0.5 ) + 0.4 * ( spot - 0.47 ) ) * tail;
    hue = mix( SIDE, BACK, max( over, 0.5 * smoothstep( -0.1, 0.6, ang ) * ( 1.0 - max( head, legs ) ) ) ); hue = mix( hue, DARK, max( bars * ( 1.0 - under ) * mix( 0.8, 0.45, max( head, legs ) ), band * 0.72 * ( 1.0 - 0.6 * under ) ) );
    hue = mix( hue, PALE * ( 0.86 + 0.2 * id ), under * ( 1.0 - 0.5 * tail ) * 0.92 ); hue *= mix( 0.74 + 0.52 * id, 0.90 + 0.20 * id, tail ); hue *= mix( 1.0, 0.52 + 0.48 * crack, fine * ( 1.0 - 0.5 * under ) ); hue *= 0.86 + 0.28 * cF( p.zy * 31.0 + p.x * 23.0 );
    if ( head > 0.5 ) { float jawline = smoothstep( 0.085, 0.02, abs( p.y - 0.572 ) ); vec2 dq = p.zy * 92.0, di = floor( dq ); float dotk = ( 1.0 - smoothstep( 0.10, 0.17, length( fract( dq ) - 0.5 - 0.5 * ( vec2( cH( di ), cH( di + 7.0 ) ) - 0.5 ) ) ) ) * step( 0.38, cH( di + 2.0 ) ); hue = mix( hue, SIDE * 1.2, 0.45 * jawline * ( 1.0 - under ) ); hue = mix( hue, DARK * 0.6, dotk * jawline * finer * 0.85 ); }
    // the shields: horn, ridged, paler where it is worn
    float worn = smoothstep( 0.55, 1.0, vTint.a ); vec3 horn = mix( DARK * 1.5, BACK * 1.45, 0.35 + 0.65 * worn ) * ( 0.72 + 0.5 * cF( p.xz * 27.0 ) ); hue = mix( hue, horn, shield ); rise = mix( rise, 0.0030 * cF( vec2( p.x * 60.0, p.z * 34.0 ) ) + 0.0012 * grit, shield );
    // green from the water in the low places of his back; mud on whatever has walked
    float low3 = 1.0 - smoothstep( 0.35, 0.8, vTint.a ); hue = mix( hue, vec3( 0.050, 0.072, 0.024 ), 0.5 * low3 * smoothstep( 0.2, 0.7, vRestN.y ) * ( 1.0 - legs * 0.6 ) ); hue = mix( hue, MUD * ( 0.7 + 0.6 * grit ), uDry * 0.62 * max( smoothstep( 0.24, 0.05, p.y ), 0.6 * smoothstep( 0.42, 0.26, p.y ) * smoothstep( 0.42, 0.6, cF( p.zy * 9.0 ) ) ) );
  } else if ( vSort < 2.5 ) { float deep = smoothstep( 2.05, 1.8, p.z ); hue = mix( vec3( 0.66, 0.40, 0.235 ), vec3( 0.56, 0.235, 0.165 ), 0.35 + 0.4 * blot ) * mix( 1.0, 0.42, deep ); rise = 0.0018 * cN( vec2( p.z * 150.0, p.x * 34.0 ) ); shield = 0.0; }
  else if ( vSort < 3.5 ) { hue = mix( vec3( 0.36, 0.24, 0.12 ), vec3( 0.80, 0.70, 0.50 ), smoothstep( 0.0, 0.45, shield ) ) * ( 0.85 + 0.2 * grit ); shield = 0.0; }
  else { hue = mix( vec3( 0.045, 0.036, 0.026 ), vec3( 0.20, 0.155, 0.10 ), shield ); shield = 0.0; }
  rise = rise * fine + 0.00035 * grit * finer;
  // the great shields of his neck are sheathed in gold, with stones let into them round a plain ridge
  float gold = 0.0, stone3 = 0.0; { vec4 S[ 3 ]; ${NECK.map(([x, z, w, l], i) => `S[ ${i} ] = vec4( ${f3(x)}, ${f3(z)}, ${f3(w)}, ${f3(l)} );`).join(' ')} for ( int i = 0; i < 3; i ++ ) { vec2 u = ( vec2( X, p.z ) - S[ i ].xy ) / S[ i ].zw; float r = length( u ), e = max( fwidth( r ), 0.004 ), on = ( 1.0 - smoothstep( 0.97 - e, 0.97 + e, r ) ) * step( 0.66, p.y ); if ( on <= 0.0 ) continue; gold = max( gold, on );
      float a = atan( u.y, u.x ) * ( 9.0 / 3.14159265 ), cellA = floor( a ), fa = abs( fract( a ) - 0.5 ), wall = max( smoothstep( 0.44, 0.40, fa ), 0.0 ), band1 = smoothstep( 0.50, 0.50 + e, r ) * smoothstep( 0.86, 0.86 - e, r ), split = smoothstep( 0.0, e, abs( r - 0.665 ) - 0.018 ); float in3 = band1 * wall * split * finer * on; float pick = mod( cellA + ( r > 0.665 ? 1.0 : 0.0 ), 3.0 ); vec3 gem = pick < 0.5 ? vec3( 0.022, 0.060, 0.250 ) : pick < 1.5 ? vec3( 0.060, 0.330, 0.300 ) : vec3( 0.400, 0.045, 0.020 );
      stone3 = max( stone3, in3 ); hue = mix( hue, mix( vec3( 0.93, 0.60, 0.20 ) * ( 0.82 + 0.3 * cF( p.xz * 90.0 ) ), gem * ( 0.8 + 0.4 * cH( vec2( cellA, float( i ) ) ) ), in3 ), on ); rise = mix( rise, 0.0012 * ( 1.0 - in3 ) + 0.0009 * cF( p.xz * 120.0 ), on ); } }
  float metal3 = gold * ( 1.0 - stone3 ), wet3 = uWet * ( 1.0 - gold );
  hue *= mix( 1.0, 0.56, wet3 * step( vSort, 1.5 ) ); diffuseColor.rgb = hue * mix( 0.62, 1.0, vTint.a ); cityAo = vTint.a * mix( 1.0, 0.72 + 0.28 * crack, fine );
  float hrough = mix( mix( 0.80, 0.70, shield ) - 0.1 * under, 0.24 + 0.16 * grit, wet3 ); if ( vSort > 1.5 ) hrough = vSort < 2.5 ? 0.34 : 0.3; hrough = mix( hrough, mix( 0.34, 0.16, stone3 ), gold );`;
export function hideMaterial(U, lite = false) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, envMapIntensity: 0.55 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aTint; attribute float aLine; attribute vec2 aCut; varying vec4 vTint; varying vec3 vRest; varying vec3 vRestN; varying vec2 vWear; varying float vOpen; flat varying float vSort; uniform float uBreath;${RINGS_GLSL}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvTint = aTint; vRest = position; vRestN = normal; vWear = vec2( aCut.x, aLine ); vOpen = 0.0; vSort = floor( aCut.y * 255.0 + 0.5 );
        transformed += normal * 0.022 * hideRings( position ); transformed.x *= 1.0 + uBreath * 0.022 * smoothstep( -0.35, 0.3, position.z ) * smoothstep( 1.3, 0.8, position.z ) * step( aLine, 0.5 );`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n#ifndef CITY_FACE\nfloat cityAo = 1.0;\n#endif\nvarying vec4 vTint;\n${HIDE}`).replace('#include <color_fragment>', '#include <color_fragment>\n' + SKIN)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = hrough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metal3;')
      // at night the gold on his neck gives back the day's light: a lamp in the water, by which the rest of him is seen
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ vec3 q = vRest - vec3( 0.0, 0.80, 1.44 ); totalEmissiveRadiance += uNight * vec3( 1.0, 0.42, 0.10 ) * ( gold * ( 0.55 + 0.45 * ( 1.0 - stone3 ) ) + diffuseColor.rgb * ( 1.6 * exp( - dot( q, q ) * 1.6 ) + 0.30 * exp( - dot( q, q ) * 0.16 ) ) * ( 0.35 + 0.65 * clamp( vRestN.y + 0.25, 0.0, 1.0 ) ) ); }');
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float hh = ( ${lite ? '0.6 * rise' : 'rise'} + 0.016 * hideRings( vRest ) ) * faceDirection; vec3 sx = dFdx( - vViewPosition ), sy = dFdy( - vViewPosition ), a = cross( sy, normal ), b = cross( normal, sx ); float d = dot( sx, a ); vec3 g3 = sign( d ) * ( dFdx( hh ) * a + dFdy( hh ) * b ) / max( abs( d ), 1.0e-9 ); g3 *= min( 1.0, 0.95 / max( 1.0e-5, length( g3 ) ) ); normal = normalize( normal - g3 );
        vec3 vx = dFdx( normal ), vy = dFdy( normal ); roughnessFactor = sqrt( min( 1.0, roughnessFactor * roughnessFactor + min( 0.30, 0.55 * ( dot( vx, vx ) + dot( vy, vy ) ) ) ) ); }`);
  };
  m.customProgramCacheKey = () => 'city-geru' + (lite ? 'l' : ''); return m;
}
// his eyes: brass going to green, a black slit that opens in the dark, a third lid that is drawn over them under water, and the red they
// give back at night to whoever carries a light
function eyeMaterial(U) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.05, metalness: 0, envMapIntensity: 1.3 });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vE; uniform vec2 uGaze; uniform float uWide; uniform float uShine; uniform float uVeil;').replace('#include <color_fragment>', `
      vec3 e = normalize( vE ); vec2 q = e.xy / max( 0.2, e.z ) - uGaze; float r = length( q ), a = atan( q.y, q.x ), wob = 0.10 * sin( q.y * 23.0 ) * ( 1.0 - uWide ), slit = length( vec2( q.x + 0.02 * wob, q.y ) / vec2( mix( 0.062, 0.50, uWide ), 0.74 ) ), fib = 0.5 + 0.5 * sin( a * 58.0 + sin( a * 17.0 ) * 2.4 + r * 9.0 ), spots = fract( sin( dot( floor( vec2( a * 9.0, r * 13.0 ) ), vec2( 12.99, 78.23 ) ) ) * 43758.5 );
      vec3 iris = mix( vec3( 0.52, 0.31, 0.045 ), vec3( 0.17, 0.20, 0.040 ), smoothstep( 0.22, 0.95, r ) ) * ( 0.62 + 0.36 * fib + 0.3 * spots ) * mix( 1.0, 0.25, smoothstep( 0.86, 1.1, r ) ); iris = mix( iris * 1.5, iris, smoothstep( 1.0, 1.35, slit ) );
      float pu = 1.0 - smoothstep( 0.92, 1.06, slit ), veil = smoothstep( -0.12, 0.12, uVeil * 2.8 - 1.4 - q.x ); diffuseColor.rgb = mix( mix( iris, vec3( 0.003 ), pu ), vec3( 0.27, 0.28, 0.22 ), veil * 0.82 );`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3( 1.0, 0.16, 0.035 ) * uShine * ( 0.35 + 0.65 * pu ) * ( 1.0 - veil ) * pow( max( 0.0, dot( normalize( vViewPosition ), normal ) ), 5.0 );'); };
  m.customProgramCacheKey = () => 'city-geru-eye'; return m;
}

export const VIEW = [0, 0.5, -0.4, 3.2];                   // for a probe: what to look at, and how wide
const LEGS = [['L', 1, 1], ['R', -1, 1], ['L', 1, 0], ['R', -1, 0]], OFFS = [0.25, 0.75, 0, 0.5], JOINTS = 10, LONG = 0.29;          // fore left, fore right, hind left, hind right; when each goes in his walk: hind, then the fore of the same side
const tailHalf = (z) => { const n = TAIL.length - 1; if (z >= TAIL[0][0]) return TAIL[0][3]; if (z <= TAIL[n][0]) return TAIL[n][3]; let i = 0; while (TAIL[i + 1][0] > z) i++; const u = (TAIL[i][0] - z) / (TAIL[i][0] - TAIL[i + 1][0]); return TAIL[i][3] + (TAIL[i + 1][3] - TAIL[i][3]) * u; };

export function createGeru({ figure, lite = false }) {
  const group = new THREE.Group(), rig = createRig(figure.bones), g = figure.geometry, hits = Array.from({ length: HITS }, () => new THREE.Vector4(0, 0, 0, -99)), U = { uHit: { value: hits }, uNow: { value: 0 }, uWet: { value: 1 }, uDry: { value: 0 }, uNight: { value: 0 }, uBreath: { value: 0 } }, hideM = hideMaterial(U, lite), mesh = new THREE.SkinnedMesh(g, hideM), mats = [hideM], geos = [g]; mesh.add(rig.bones[0]); mesh.bind(rig.skeleton, new THREE.Matrix4()); mesh.frustumCulled = false; group.add(mesh);
  const bone = (n) => rig.bones[rig.id[n]], on = (n, o, p) => { o.position.copy(p).sub(rig.at[rig.id[n]]); bone(n).add(o); return o; }, keepG = (x) => { geos.push(x); return x; }, keepM = (x) => { mats.push(x); return x; };
  // his eyes and their lids
  const eU = { uGaze: { value: new THREE.Vector2() }, uWide: { value: 0.2 }, uShine: { value: 0 }, uVeil: { value: 0 } }, eyeM = keepM(eyeMaterial(eU)), eyeG = keepG(new THREE.SphereGeometry(EYE.r, 30, 22)), lidG = keepG(new THREE.SphereGeometry(EYE.r * 1.045, 26, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)), lidM = keepM(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.060, 0.053, 0.034), roughness: 0.5, side: THREE.DoubleSide })), eyes = [], lids = [];
  for (const s of [1, -1]) { const h = new THREE.Object3D(), out = V(s * EYE.out[0], EYE.out[1], EYE.out[2]).normalize(); on('head', h, V(s * EYE.at[0], EYE.at[1], EYE.at[2])); h.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(out, V(), Y)); const e = new THREE.Mesh(eyeG, eyeM), l = new THREE.Mesh(lidG, lidM), u = new THREE.Mesh(lidG, lidM); h.add(e, l, u); h.userData.at = h.position.clone(); h.userData.in = out.clone().multiplyScalar(-0.011).add(V(0, -0.009, 0)); eyes.push(h); lids.push([l, u]); }
  // what he wears: rings of gold and stone on his forelegs, a drop of blue glass on gold in each ear
  const gold = keepM(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.95, 0.62, 0.2), roughness: 0.27, metalness: 1, envMapIntensity: 1.1 })), beadM = keepM(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0 })), glass = keepM(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.018, 0.085, 0.30), roughness: 0.06, metalness: 0, envMapIntensity: 1.6 }));
  const band = new THREE.TorusGeometry(0.054, 0.0075, 10, 40).rotateX(Math.PI / 2), beads = new THREE.TorusGeometry(0.0545, 0.0088, 8, 60).rotateX(Math.PI / 2).toNonIndexed(); { const uv = beads.attributes.uv, c = new Float32Array(uv.count * 3), C = [[0.02, 0.06, 0.32], [0.06, 0.36, 0.33], [0.42, 0.045, 0.02]]; for (let i = 0; i < uv.count; i += 3) { const u = (uv.getX(i) + uv.getX(i + 1) + uv.getX(i + 2)) / 3, k = Math.floor(u * 30); for (let j = 0; j < 3; j++) c.set(C[k % 3], 3 * (i + j)); } beads.setAttribute('color', new THREE.BufferAttribute(c, 3)); } keepG(band); keepG(beads);
  for (const [n, s] of [['L', 1], ['R', -1]]) { const w = V(s * FORE[2][0], FORE[2][1], FORE[2][2]), e = V(s * FORE[1][0], FORE[1][1], FORE[1][2]), dir = e.clone().sub(w).normalize(), cuff = new THREE.Object3D(); on('fore' + n, cuff, w.clone().addScaledVector(dir, 0.062)); cuff.quaternion.setFromUnitVectors(Y, dir); for (const [y, G, M, k] of [[-0.0155, band, gold, 1], [0, beads, beadM, 1], [0.0155, band, gold, 1.03]]) { const t = new THREE.Mesh(G, M); t.position.y = y; t.scale.set(k, 1, k); cuff.add(t); } }
  const drops = []; for (const s of [1, -1]) { const h = new THREE.Object3D(); on('head', h, V(s * 0.1345, 0.713, 1.862)); const ring = new THREE.Mesh(keepG(new THREE.TorusGeometry(0.0105, 0.0021, 8, 24).rotateY(Math.PI / 2)), gold), d = new THREE.Mesh(keepG(new THREE.SphereGeometry(0.0125, 18, 14)), glass), cap = new THREE.Mesh(keepG(new THREE.ConeGeometry(0.0075, 0.012, 14)), gold); ring.position.y = -0.008; cap.position.y = -0.0235; d.scale.set(0.8, 1.35, 0.8); d.position.y = -0.041; h.add(ring, cap, d); drops.push(h); }
  // when he hums, the water stands up on his back
  const N = lite ? 160 : 420, dp = new Float32Array(3 * N), ds = new Float32Array(3 * N); { let q = 7; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < N; i++) { const z = -0.62 + 1.95 * r(), w = 0.44 * (r() * 2 - 1); dp.set([w, 0.83 - 0.45 * w * w - 0.05 * Math.abs(z - 0.35), z], 3 * i); ds.set([r(), 0.6 + 0.8 * r(), r()], 3 * i); } }
  const dg = keepG(new THREE.BufferGeometry()); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('aSeed', new THREE.BufferAttribute(ds, 3)); const dU = { uT: { value: 0 }, uHum: { value: 0 }, uPx: { value: 900 }, uTone: { value: new THREE.Color(0.8, 0.85, 0.9) } }, dm = keepM(new THREE.ShaderMaterial({ uniforms: dU, transparent: true, depthWrite: false, vertexShader: 'attribute vec3 aSeed; uniform float uT; uniform float uHum; uniform float uPx; varying float vA; void main() { float t = fract( uT * ( 2.6 + aSeed.y ) + aSeed.x ), h = 4.0 * t * ( 1.0 - t ) * ( 0.05 + 0.17 * aSeed.z ) * uHum; vec3 p = position + vec3( ( aSeed.x - 0.5 ) * 0.10 * t, h, ( aSeed.y - 1.0 ) * 0.10 * t ); vec4 v = modelViewMatrix * vec4( p, 1.0 ); gl_Position = projectionMatrix * v; gl_PointSize = min( 9.0, uPx * 0.0085 * ( 0.5 + aSeed.y ) / max( 0.2, - v.z ) ); vA = uHum * smoothstep( 0.0, 0.12, t ) * smoothstep( 1.0, 0.85, t ); }', fragmentShader: 'uniform vec3 uTone; varying float vA; void main() { vec2 q = gl_PointCoord - 0.5; float r = length( q ); if ( r > 0.5 ) discard; gl_FragColor = vec4( uTone * ( 0.55 + 0.9 * smoothstep( 0.35, 0.0, length( q + vec2( 0.14, 0.16 ) ) ) ), vA * smoothstep( 0.5, 0.32, r ) );\n#include <colorspace_fragment>\n}' })), dance = new THREE.Points(dg, dm); dance.frustumCulled = false; dance.visible = false; dance.userData.city = true; group.add(dance);

  // told from outside (geru-life.js): where he is, which way he lies, how fast he goes; `water` 0 on land to 1 afloat; `sunk` 0 his back out,
  // 1 only his eyes, 3 gone; `up` 0 lying to 1 on his legs; `open` his mouth; `slope` the ground's rise ahead of him; what he looks at
  const S = { p: V(), yaw: 0, size: 1, v: 0, water: 1, sunk: 0, up: 0, open: 0, slope: 0, look: V(0, 0.4, 9), blink: 0, veil: 0, wide: 0.2, shine: 0, lamp: 0, hum: 0, wet: 1 };
  const A = { y: 0, headYaw: 0, headPitch: 0, open: 0, gait: 0, wave: 0, turn: 0, wasYaw: 0, blinkT: 3, blinkK: 0, water: 1, up: 0, sunk: 0, curl: 0.12, dry: 0 }, feet = LEGS.map(() => ({ p: V(), from: V(), to: V(), t: 1, y: 0 })); let first = true, hitN = 0, nowT = 0;
  const q1 = Q(), q2 = Q(), q3 = Q(), v1 = V(), v2 = V(), v3 = V(), inv = Q(), look = V(), LIE = { fore: [0.62, 1.2], hind: [0.665, -0.2] }, STAND = { fore: [FORE[2][0], FORE[2][2]], hind: [HIND[2][0], HIND[2][2]] };
  const home = (i, out) => { const [, s, f] = LEGS[i], a = f ? LIE.fore : LIE.hind, b = f ? STAND.fore : STAND.hind, u = A.up, c = Math.cos(S.yaw), n = Math.sin(S.yaw), x = s * (a[0] + (b[0] - a[0]) * u), z = a[1] + (b[1] - a[1]) * u; return out.set(S.p.x + x * c + z * n, S.p.y + S.slope * z, S.p.z - x * n + z * c); };
  const T = {
    group, S, A, rig, mesh, eyes, U, eU, hits, feet,
    set(p, yaw) { S.p.copy(p); S.yaw = A.wasYaw = yaw; A.water = S.water; A.dry = 1 - S.water; A.up = S.up; A.sunk = S.sunk; A.open = S.open; feet.forEach((f, i) => { home(i, f.p); f.t = 1; }); first = false; },
    /** Something came at him, at `at` in the city's frame: rings run out over his hide from there. */
    struck(at) { v1.copy(at).sub(S.p).applyQuaternion(ry(-S.yaw)); v1.y += LINE * S.water + BELLY * (1 - S.water); v1.z = Math.max(-3.2, Math.min(2.5, v1.z)); hits[hitN].set(v1.x, v1.y, v1.z, nowT); hitN = (hitN + 1) % HITS; },
    update(dt, t, camera) {
      if (first) T.set(S.p, S.yaw); dt = Math.min(dt, 0.05); nowT = t; U.uNow.value = t; A.water = toward(A.water, S.water, dt, 0.35); A.up = toward(A.up, S.up, dt, 0.5); A.sunk = toward(A.sunk, S.sunk, dt, 0.7); A.open = toward(A.open, S.open, dt, 0.55); const W = smooth01(A.water), L = 1 - W, up = smooth01(A.up) * L;
      const turnV = wrap(S.yaw - A.wasYaw) / Math.max(1e-3, dt); A.wasYaw = S.yaw; A.turn = toward(A.turn, turnV, dt, 0.35); const go = Math.min(1, Math.abs(S.v) / 1.2), swim = W * Math.min(1, S.v / 2.2 + Math.abs(A.turn) * 0.8), walk = L * go;
      A.wave = (A.wave + dt * (0.35 + W * (0.25 * S.v + 0.55 * swim) + walk * 0.4 * S.v)) % 1e4; const w = A.wave * Math.PI * 2; U.uBreath.value = Math.sin(t * 0.9) * (1 - 0.7 * W) * (1 - go);
      // ---- how high he lies: on his belly, on his legs, or in the water with it up to a line along him
      const line = LINE + 0.23 * Math.min(1, A.sunk) + 0.9 * Math.max(0, A.sunk - 1), bob = W * (0.012 * Math.sin(t * 0.8) + 0.006 * Math.sin(t * 1.7 + 1)), stand = rig.at[rig.id.root].y; const low = stand - (BELLY + up * 0) - 0.012, high = stand - 0.012 * Math.cos(A.gait * Math.PI * 4) * walk; v1.set(0, L * (low + (high - low) * up) + W * (stand - line + bob), rig.at[rig.id.root].z); const lean = -Math.atan(S.slope) * L;
      v1.applyQuaternion(rx(lean)); const g2 = A.gait * Math.PI * 2, sway = walk * up; q1.copy(ry(Math.sin(g2) * 0.085 * sway + 0.03 * swim * Math.sin(w + 0.9))).multiply(rx(lean + W * 0.012 * Math.sin(t * 0.7))).multiply(rz(Math.sin(g2 + 0.6) * 0.03 * sway + W * 0.02 * Math.sin(t * 0.55) - A.turn * 0.05 * W)); rig.root(0, v1, q1);
      const bend = Math.max(-0.16, Math.min(0.16, A.turn * 0.16)); ['spine1', 'spine2', 'chest'].forEach((n, i) => rig.bend(n, q2.copy(ry(bend - Math.sin(g2) * 0.055 * sway - 0.018 * swim * Math.sin(w - 0.2 + i * 0.5)))));
      // ---- his head: he looks with his eyes first, and turns no more than he must
      look.copy(S.look).sub(S.p).applyQuaternion(ry(-S.yaw)); rig.place(rig.id.neck); v2.copy(rig.P[rig.id.neck]); v1.copy(look).sub(v2); const ty = Math.atan2(v1.x, v1.z), far = Math.hypot(v1.x, v1.z), tp = Math.atan2(v1.y, Math.max(0.5, far)), most = 0.62 - 0.25 * W; A.headYaw = toward(A.headYaw, Math.abs(ty) < 2.4 ? Math.max(-most, Math.min(most, ty * 0.7)) : 0, dt, 0.8); A.headPitch = toward(A.headPitch, Math.max(-0.35, Math.min(0.2, tp * 0.6)) * (1 - 0.6 * W), dt, 0.8);
      const lie = L * (1 - up), gape = A.open, nod = lie * 0.37 + up * 0.03 - W * 0.05 * Math.min(1, A.sunk) + swim * 0.02, swing = -0.05 * swim * Math.sin(w - 1.6); rig.turn('neck', q2.copy(rig.W[rig.id.chest]).slerp(q3.copy(ry(A.headYaw * 0.55 + swing)).multiply(rx(lean + nod - A.headPitch * 0.4 - gape * 0.10 - W * Math.min(1, A.sunk) * 0.42)), 0.9)); rig.turn('head', q3.copy(ry(A.headYaw + swing * 1.5)).multiply(rx(lean + lie * 0.11 - W * (0.03 + 0.10 * Math.min(1, A.sunk)) - A.headPitch * (1 - 0.7 * gape) - gape * 0.40)).multiply(rz(-A.headYaw * 0.12))); rig.bend('jaw', rx(gape * 0.62));
      // ---- his tail: on the ground it lies along it; in the water it drives him; there is always a little of a curve in it
      const T0 = rig.W[rig.id.root], turn3 = -A.turn * 0.16; rig.place(rig.id.tail0); let yaw = 0;
      for (let i = 0; i < JOINTS; i++) { const n = 'tail' + i, k = (i + 1) / JOINTS; rig.place(rig.id[n]); const z1 = -0.5 - LONG * (i + 1), y0 = rig.P[rig.id[n]].y, gz = rig.P[rig.id[n]].z - LONG, floor = S.slope * gz + tailHalf(z1) + 0.004; let down = L > 0.02 ? Math.asin(Math.max(-0.6, Math.min(0.6, (y0 - floor) / LONG))) : 0; down = Math.max(-0.35, Math.min(0.42, down)); const hang = 0.05 + 0.028 * i * (1 - swim * 0.8);
        yaw = (0.05 * L + 0.05 * W * (1 - swim)) * Math.sin(t * 0.5 - i * 0.5) * k * 2 + A.curl * L * (1 - go) * k * 2.6 + turn3 * (i + 1) * 0.55 + (0.12 + 0.5 * k) * 0.95 * swim * Math.sin(w - 0.4 - i * 0.62) + sway * (0.10 + 0.16 * k) * Math.sin(g2 - 0.5 - i * 0.45); q2.copy(ry(yaw)).multiply(rx(-(L * down + W * hang))); rig.turn(n, i < 1 ? q2.slerp(T0, 0.35) : q2); }
      // ---- his legs: planted, and put down again when they are left behind; in the water folded back along him
      const len = 0.62, rate = Math.abs(S.v) / (len * 1.62), UP = 0.36, dirn = Math.sign(S.v) || 1; A.gait = (A.gait + rate * dt) % 1; const fwd = v3.set(Math.sin(S.yaw), 0, Math.cos(S.yaw)).multiplyScalar(dirn);
      feet.forEach((f, i) => {
        home(i, v1); if (W > 0.5) { f.p.copy(v1); f.t = 1; f.y = 0; return; } const ph = (A.gait + OFFS[i]) % 1, going = Math.abs(S.v) > 0.05, away = v2.copy(v1).sub(f.p).setY(0).length();
        if (f.t >= 1) { const lift = going ? ph < UP && away > 0.05 : away > 0.09 && !feet.some((o, j) => o.t < 1 && j !== i); if (lift) { f.from.copy(f.p); f.t = 0; } else if (away > 1.1) f.p.copy(v1); }
        if (f.t < 1) { f.to.copy(v1).addScaledVector(fwd, going ? len * 0.48 : 0); f.t = Math.min(1, going && ph < UP ? Math.max(f.t + dt * 1.4, ph / UP) : f.t + dt / 0.5); const u = smooth01(f.t); f.p.lerpVectors(f.from, f.to, u); f.y = Math.sin(Math.PI * f.t) * 0.11; } else f.y = 0;
      });
      inv.copy(ry(-S.yaw)); feet.forEach((f, i) => {
        const [n, s, fore] = LEGS[i], sw = f.t < 1 ? Math.sin(Math.PI * f.t) : 0; v1.copy(f.p); v1.y += f.y; v1.sub(S.p).applyQuaternion(inv);
        const back = fore ? v2.set(s * 0.40, 0.30 + v3.set(0, 0, 0).y, 0.86) : v2.set(s * 0.37, 0.34, -0.80), drop = rig.P[0].y - stand; back.y += drop; const splay = (1 - up) * L; v1.y += fore ? 0.105 - 0.028 * splay : 0.13 - 0.045 * splay; v1.lerp(back, W);
        if (fore) { rig.reach('arm' + n, 'fore' + n, 'hand' + n, v1, v3.set(s * (0.9 + 0.9 * splay), 0.25 + 0.5 * splay, -0.8 * (1 - W * 0.4))); rig.turn('hand' + n, q2.copy(ry(s * (0.12 + 0.4 * splay))).multiply(rx(sw * 0.75 + lean)).slerp(q3.copy(ry(s * 0.2)).multiply(rx(2.2)), W)); }
        else { rig.reach('thigh' + n, 'shin' + n, 'foot' + n, v1, v3.set(s * 1.1, 0.55 + 0.4 * splay, 0.9)); rig.turn('foot' + n, q2.copy(ry(s * (0.1 + 0.34 * splay))).multiply(rx(sw * 0.7 + lean)).slerp(q3.copy(ry(s * 0.1)).multiply(rx(2.5)), W)); }
      });
      rig.set(); group.position.copy(S.p); group.rotation.y = S.yaw; group.scale.setScalar(S.size);
      // ---- wet from the water, and dry again on the bank
      A.dry = toward(A.dry, L > 0.5 ? 1 : 0, dt, L > 0.5 ? 26 : 0.4); U.uWet.value = 1 - 0.94 * A.dry; U.uDry.value = A.dry;
      // ---- his eyes
      A.blinkT -= dt; if (A.blinkT < 0) { A.blinkT = 6 + 11 * Math.abs(Math.sin(t * 1.3)); A.blinkK = 1; } A.blinkK = Math.max(0, A.blinkK - dt * 1.9); const shut = Math.max(S.blink, Math.sin(Math.min(1, A.blinkK * 1.2) * Math.PI) * 0.96), veil = Math.max(S.veil, A.sunk > 1.05 ? 1 : 0);
      const e1 = v1.copy(look).sub(v2.copy(rig.P[rig.id.head])).applyQuaternion(q2.copy(rig.W[rig.id.head]).invert()), yawE = Math.atan2(e1.x, e1.z), pitE = Math.atan2(e1.y, Math.hypot(e1.x, e1.z)), outE = Math.atan2(EYE.out[0], EYE.out[2]); eU.uGaze.value.set(0, Math.max(-0.22, Math.min(0.22, (pitE - 0.12) * 0.7))); eU.uWide.value = toward(eU.uWide.value, S.wide, dt, 0.6); eU.uShine.value = S.shine; U.uNight.value = S.lamp; eU.uVeil.value = toward(eU.uVeil.value, veil, dt, 0.12);
      eyes.forEach((h, i) => { const s = i ? -1 : 1, off = Math.max(-0.4, Math.min(0.4, wrap(yawE * s - outE))); h.children[0].rotation.set(0, off * s * 0.75, 0); h.position.copy(h.userData.at).addScaledVector(v3.copy(h.userData.in).setX(h.userData.in.x * (s > 0 === h.userData.in.x < 0 ? 1 : 1)), Math.max(shut, A.sunk > 1.5 ? 1 : 0)); });
      for (const [u, l] of lids) { u.rotation.x = -0.62 + 1.55 * shut; l.rotation.x = Math.PI + 0.66 - 0.72 * shut; }
      for (const h of drops) { h.quaternion.copy(q2.copy(rig.W[rig.id.head]).invert()); h.rotation.z += 0.08 * Math.sin(t * 2.1); }
      dU.uT.value = t; dU.uHum.value = toward(dU.uHum.value, S.hum * W, dt, 0.35); dance.visible = dU.uHum.value > 0.01; dance.position.y = rig.P[0].y - stand; void camera;
    },
    dispose() { for (const x of geos) x.dispose(); for (const x of mats) x.dispose(); rig.skeleton.dispose(); },
  };
  return T;
}
void ease; void HEAD;
