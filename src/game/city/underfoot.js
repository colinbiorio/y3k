// underfoot.js — WHAT STANDS AND LIES AT ONE'S FEET, OUT OF THE TOWN: the crops, blade by blade, and the stones of the
// western hills. Both are there only round whoever looks, some tens of metres out, and thin away before they end: beyond, the
// ground says the same by its colour alone (stage.js groundMaterial), and it reads where every strip of a field lies from the
// same words as the blades do (FIELD_GLSL), so what grows is what was seen from the air.
//
// The year turns here as it did: they sowed when the flood had gone down, in November; the corn is a hand high at midwinter,
// stands to the chest in March, is gold and cut in April, and after that the land lies in stubble until the river comes. (Known:
// that order, emmer, barley and flax, clover for the beasts. Made: the weeks, and which strip has what. Not here yet: the
// flood itself, July to October, when all of this was a lake.)
import * as THREE from 'three';
import { RIVER, SLIDE, bend, hash, landAt, seasonOf, westOf } from './land.js';
import { NOISE_GLSL } from './noise.js';
import { adopt } from './light.js';

// the year in the fields (land.js seasonOf), for every shader that asks
export const SEASON = { value: new THREE.Vector4(0.4, 0, 0, 0) };

// ---- where a place lies in the fields, for the ground and for what grows on it
export const FIELD_GLSL = `
uniform vec4 uSeason; uniform float uTime;
// basins held in by dikes, each ploughed its own way in long narrow strips, one crop beside another: how far along and across its strip a place
// is, how far from the strip's edges, what is in it, how far from the basin's edge
struct CityStrip { vec2 e; vec2 ed; float kind; float shade; float dike; vec2 bi; };
CityStrip cityStrip( vec2 g ) {
  vec2 wv = g + 34.0 * ( vec2( cN( g * 0.0052 ), cN( g * 0.0052 + 19.0 ) ) - 0.5 ) + 9.0 * ( vec2( cN( g * 0.021 + 5.0 ), cN( g * 0.021 + 41.0 ) ) - 0.5 );
  vec2 bs = vec2( 330.0, 210.0 ), bi = floor( wv / bs ); vec2 bq = wv / bs + vec2( 0.0, 0.43 * mod( bi.x, 2.0 ) ); bi = floor( bq ); vec2 bf = ( fract( bq ) - 0.5 ) * bs; float turn = ( cH( bi + 1.3 ) - 0.5 ) * 0.9 + ( cH( bi + 8.1 ) > 0.62 ? 1.5708 : 0.0 ), ct = cos( turn ), st = sin( turn );
  vec2 e = vec2( ct * bf.x - st * bf.y, st * bf.x + ct * bf.y ), wide = vec2( 118.0 + 60.0 * cH( bi + 2.9 ), 13.0 + 13.0 * cH( bi + 4.4 ) ), q = e / wide + vec2( 0.37 * floor( e.y / wide.y ), 0.0 ), fi = floor( q ), ff = q - fi, dk = 0.5 * bs - abs( bf );
  return CityStrip( e, min( ff, 1.0 - ff ) * wide, cH( fi + bi * 7.13 + 3.7 ), cH( fi * 1.7 + bi ), min( dk.x, dk.y ), bi );
}
// what is in it: emmer and barley; clover and beans; flax; ploughed and waiting; last year's stubble
vec3 cityCrop( float kind, float shade ) {
  vec3 stub = vec3( 0.300, 0.235, 0.125 ) * ( 0.85 + 0.3 * shade );
  if ( kind < 0.46 ) return mix( mix( mix( vec3( 0.082, 0.118, 0.034 ), vec3( 0.128, 0.160, 0.050 ), shade ), mix( vec3( 0.330, 0.225, 0.075 ), vec3( 0.430, 0.310, 0.115 ), shade ), uSeason.y ), stub, uSeason.z );
  if ( kind < 0.66 ) return mix( mix( vec3( 0.052, 0.088, 0.027 ), vec3( 0.075, 0.115, 0.036 ), shade ), stub, 0.8 * uSeason.z );
  if ( kind < 0.80 ) return mix( mix( vec3( 0.110, 0.150, 0.058 ), vec3( 0.250, 0.205, 0.095 ), uSeason.y ), stub * 0.9, uSeason.z );
  return kind < 0.93 ? vec3( 0.150, 0.102, 0.062 ) : vec3( 0.235, 0.190, 0.105 );
}
// the trodden earth of the town and the temple; the desert, west and east, where the flood stops
float cityTown( vec2 g, float n0 ) { vec2 tc = vec2( ( g.x - 118.0 ) / 300.0, ( g.y - 78.0 ) / 400.0 ); return g.x > -400.0 ? 1.0 - smoothstep( 0.93, 1.03, length( max( abs( tc ) - 0.42, 0.0 ) ) / 0.58 + ( n0 - 0.47 ) * 0.42 ) : 0.0; }
float cityWest( vec2 g, float bk, float n0 ) {
  float gd = length( g ), wd = - g.x / max( gd, 1.0 ), sand = mix( - bk, gd, g.y > 0.0 ? smoothstep( -0.035, 0.32, wd ) : smoothstep( 0.57, 0.84, wd ) ) + 420.0 * ( n0 - 0.5 ) - 260.0 * ( cN( g * 0.0016 ) - 0.5 );
  return smoothstep( 4080.0, 4210.0, sand ) * step( bk, -600.0 );
}
float cityEast( vec2 g, float bk, float n0 ) { return smoothstep( 3300.0, 3480.0, bk + 900.0 * ( cN( g * 0.0009 + 4.0 ) - 0.5 ) + 160.0 * ( n0 - 0.5 ) ); }
// the north wind over the corn, going south
float cityGust( vec2 g ) { return cN( vec2( g.x * 0.045, ( g.y - 5.5 * uTime ) * 0.026 ) ) * 0.7 + 0.3 * cN( vec2( g.x * 0.16, ( g.y - 4.0 * uTime ) * 0.11 ) ); }
`;

const W = RIVER.far, S = RIVER.shore, f1 = (v) => (Number.isInteger(v) ? v.toFixed(1) : String(v));
// how high the ground is, `bk` metres inward of the river's own line (land.js landAt, without the hills)
const LEVEL = `( bk > ${f1(S)} ? 0.0 : bk > ${f1(S - 9)} ? ${f1(RIVER.bed)} * ( ${f1(S)} - bk ) / 9.0 : bk > ${f1(W + 14)} ? ${f1(RIVER.bed)} : bk > ${f1(W)} ? ${f1(RIVER.bed)} + ${f1(0.4 - RIVER.bed)} * ( ${f1(W + 14)} - bk ) / 14.0 : bk > ${f1(W - 300)} ? 0.4 + 0.2 * ( ${f1(W)} - bk ) / 300.0 : bk > -4200.0 ? 0.6 + 0.4 * ( ${f1(W - 300)} - bk ) / ${f1(4200 + W - 300)} : 1.0 ) - 0.03`;

// one cell's blades: each with its three numbers, which side of it a corner is on, and how far up
function bladesOf(count, seg) {
  const num = [], up = [], idx = []; let v = 0;
  for (let i = 0; i < count; i++) {
    const a = hash(i * 3.7, 1.3), b = hash(i * 5.1, 7.7), c = hash(i * 2.3, 13.1);
    for (let s = 0; s < seg; s++) for (const side of [-1, 1]) { num.push(a, b, c); up.push(side, s / seg); } num.push(a, b, c); up.push(0, 1);
    for (let s = 0; s < seg - 1; s++) idx.push(v + 2 * s, v + 2 * s + 1, v + 2 * s + 2, v + 2 * s + 2, v + 2 * s + 1, v + 2 * s + 3); idx.push(v + 2 * seg - 2, v + 2 * seg - 1, v + 2 * seg); v += 2 * seg + 1;
  }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(num, 3)); g.setAttribute('aUp', new THREE.Float32BufferAttribute(up, 2)); g.setIndex(idx); return g;
}
function cropMaterial(U, grid) {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { uSeason: SEASON, uGrid: { value: grid } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec2 aUp; uniform vec3 uEyeC; uniform vec3 uBend; uniform vec3 uFeet; uniform vec4 uGrid; varying vec3 vCrop; varying float vUp;
      ${NOISE_GLSL}${FIELD_GLSL}`).replace('#include <beginnormal_vertex>', `
      // the cells lie fast in the land, and those there are go along with the eye: none moves, and each ends at nothing
      vec2 cell = floor( uEyeC.xz / uGrid.y ) + vec2( mod( float( gl_InstanceID ), uGrid.x ), floor( float( gl_InstanceID ) / uGrid.x ) ) - 0.5 * uGrid.x;
      float r0 = cH( cell + 3.1 ), r1 = cH( cell + 57.7 ), num = fract( position.x + r0 ), num2 = fract( position.y + r1 ), num3 = fract( position.z + r0 + r1 );
      vec2 g = ( cell + 0.5 ) * uGrid.y, root = ( vec2( num, num2 ) - 0.5 ) * uGrid.y * 1.06; g += root;
      float bk = g.x - uBend.x - uBend.y * ( g.y - uBend.z ), far = distance( g, uEyeC.xz ), n0 = cF( g * 0.05 ); CityStrip f = cityStrip( g );
      float corn = step( f.kind, 0.46 ), clover = step( f.kind, 0.66 ) - corn, flax = step( f.kind, 0.80 ) - corn - clover, old = step( 0.93, f.kind );
      float tall = corn * mix( mix( 0.05, 1.02, uSeason.x ), 0.16, uSeason.z ) + clover * mix( 0.10 + 0.26 * min( 1.0, uSeason.x * 1.6 ), 0.05, uSeason.z ) + flax * mix( mix( 0.04, 0.84, uSeason.x ), 0.03, uSeason.z ) + old * 0.14;
      // none on the dikes, in the ditches, between strips, in the town, on the banks or where the flood never came
      float has = step( 0.28 + 0.25 * num3, min( f.ed.x, f.ed.y ) ) * step( 7.4, f.dike ) * step( cityTown( g, n0 ), 0.02 ) * ( bk > ${f1(S + 13)} || bk < ${f1(W - 32)} ? 1.0 : 0.0 ) * ( 1.0 - step( 0.4, max( cityWest( g, bk, n0 ), cityEast( g, bk, n0 ) ) ) );
      // reeds at the water, in beds with gaps between; none by the landing
      float reed = max( step( ${f1(W - 7)}, bk ) * step( bk, ${f1(W + 8.5)} ), step( ${f1(S - 5.4)}, bk ) * step( bk, ${f1(S - 1.2)} ) * step( 34.0, abs( g.y ) ) * step( 2.2, abs( g.y - ${f1(SLIDE)} ) ) ) * step( 0.44, cN( g * 0.075 + 31.0 ) );
      if ( reed > 0.5 ) { corn = clover = flax = old = 0.0; tall = 2.5; has = 1.0; }
      float edge = smoothstep( uGrid.z * 0.72, uGrid.z, far + 3.0 * ( num3 - 0.5 ) ), k = has * ( 1.0 - edge ) * smoothstep( uGrid.w * 0.7, uGrid.w, far + 0.001 + step( uGrid.w, 0.0 ) );
      float high = tall * k * ( 0.72 + 0.5 * num3 ) * ( 0.80 + 0.4 * n0 ), u = aUp.y, gust = cityGust( g );
      // it leans as it likes, goes with the wind, and lies down under a foot
      vec2 to = g - uFeet.xz; float near = ( 1.0 - smoothstep( 0.16, 0.62, length( to ) ) ) * ( 1.0 - smoothstep( 0.3, 0.9, abs( uFeet.y - ( ${LEVEL} ) ) ) );
      float yaw = 6.2832 * num3; vec2 lean = vec2( cos( yaw ), sin( yaw ) ) * ( 0.10 + 0.34 * num * ( clover + 0.55 ) ) + vec2( 0.05, 0.62 ) * gust * gust * ( 0.4 + 0.6 * uSeason.x ) + 0.06 * sin( uTime * ( 2.2 + 1.6 * num ) + yaw ) * vec2( 0.3, 1.0 ); lean = mix( lean, 1.5 * to / max( length( to ), 0.02 ), near ); high *= 1.0 - 0.5 * near;
      // as broad as a leaf is, and never narrower than a dot of the picture; an ear at the top of a tall stalk
      vec2 eye2 = normalize( uEyeC.xz - g + 1.0e-4 ), side = normalize( mix( vec2( - sin( yaw ), cos( yaw ) ), vec2( - eye2.y, eye2.x ), 0.72 ) ); float ear = corn * step( 0.55, num2 ) * smoothstep( 0.8, 0.97, uSeason.x ) * ( 1.0 - uSeason.z );
      float leaf = ( corn * 0.0062 + clover * 0.017 + flax * 0.0042 + old * 0.0045 + reed * 0.013 ) * uGrid.y / 0.34 * mix( 1.0, 0.55, uSeason.y * corn ), broad = max( leaf, 0.00075 * far ) * ( ear > 0.5 ? 0.6 + 1.5 * smoothstep( 0.45, 0.6, u ) : 1.0 - 0.35 * u ) * step( 0.004, high );
      vec2 out2 = lean * high * u * u; vec3 cropAt = vec3( g.x + out2.x + side.x * aUp.x * broad, ${LEVEL} + high * u * ( 1.0 - 0.32 * dot( lean, lean ) * u ), g.y + out2.y + side.y * aUp.x * broad );
      vec3 objectNormal = normalize( vec3( eye2.x * 0.35 + lean.x * 0.5, 1.0, eye2.y * 0.35 + lean.y * 0.5 ) );
      vCrop = ( reed > 0.5 ? mix( vec3( 0.075, 0.115, 0.038 ), vec3( 0.190, 0.170, 0.075 ), num2 * num2 ) : cityCrop( f.kind, f.shade ) ) * ( 0.84 + 0.34 * num2 ) * ( 0.94 + 0.22 * gust ); vCrop = mix( vCrop, vec3( 0.105, 0.150, 0.330 ), flax * uSeason.w * step( 0.72, num2 ) * step( 0.9, u ) ); vUp = u;`)
      .replace('#include <begin_vertex>', 'vec3 transformed = cropAt;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCrop; varying float vUp;')
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize( vNormal ), nonPerturbedNormal = normal;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb = vCrop * mix( 0.50, 1.42, vUp ); cityAo = mix( 0.42, 1.0, vUp );')
      // a leaf with the Sun behind it is lit through
      .replace('#include <opaque_fragment>', `#if NUM_DIR_LIGHTS > 0
      outgoingLight += vCrop * vec3( 1.25, 1.35, 0.55 ) * directionalLights[ 0 ].color * RECIPROCAL_PI * 0.9 * vUp * pow( max( 0.0, dot( normalize( - vViewPosition ), directionalLights[ 0 ].direction ) ), 3.0 );
      #endif
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'city-crops'; adopt(m); return m;
}

// ---- stones: limestone and flint, where the hills are and before them. One to a cell; most would lie in a palm, few reach the knee, so
// nobody walks into one
const REACH = 30, CELL = 1.5;
function stoneShape() { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.72 + 0.5 * hash(Math.round(x * 50) * 1.7 + Math.round(z * 50), Math.round(y * 50) * 2.3); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; }

/** What stands and lies round whoever is out of the town. `root`: the city's own frame (a, y, c). */
export function createUnderfoot({ root, lite = false, time }) {
  const U = { uEyeC: { value: new THREE.Vector3() }, uBend: { value: new THREE.Vector3() }, uFeet: { value: new THREE.Vector3(0, 99, 0) }, uTime: time }, made = [];
  const layer = (n, step, count, seg, from) => { const g = bladesOf(count, seg), m = cropMaterial(U, new THREE.Vector4(n, step, n * step * 0.5 - step, from)), o = new THREE.Mesh(g, m); g.instanceCount = n * n; o.frustumCulled = false; o.userData.city = true; o.visible = false; root.add(o); made.push(o); return o; };
  const crops = lite ? [layer(44, 0.44, 9, 1, 0), layer(46, 1.5, 9, 1, 8.6)] : [layer(82, 0.34, 12, 2, 0), layer(90, 1.05, 13, 1, 12.6)];
  // the stones
  const N = Math.floor((2 * REACH) / CELL), sg = stoneShape(), sm = new THREE.MeshLambertMaterial({ color: 0xffffff }); adopt(sm); const stones = new THREE.InstancedMesh(sg, sm, N * N); stones.frustumCulled = false; stones.userData.city = true; stones.visible = false; stones.count = 0; root.add(stones);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), Z = new THREE.Vector3(), C = new THREE.Color(); let was = '';
  for (let i = 0; i < N * N; i++) stones.setColorAt(i, C.setRGB(0.5, 0.4, 0.28));
  function lay(a, c) {
    const i0 = Math.floor(a / CELL) - (N >> 1), j0 = Math.floor(c / CELL) - (N >> 1), key = i0 + ',' + j0; if (key === was) return; was = key; let n = 0;
    for (let i = i0; i < i0 + N; i++) for (let j = j0; j < j0 + N; j++) {
      if (lite && ((i + j) & 1)) continue; const h = hash(i * 1.13 + 5.5, j * 0.97 - 3.1), h2 = hash(i * 0.71 - 9.2, j * 1.37 + 2.2), h3 = hash(i * 2.1 + 1.1, j * 1.9), x = (i + h) * CELL, z = (j + h2) * CELL, y = landAt(x, z), west = westOf(x, z);
      if (!(y > 2.7 || (west > 4480 && Math.hypot(x, z) > 4480) || west < -4080)) continue; const d = Math.hypot(x - a, z - c) / REACH, size = Math.min(0.36, 0.034 / (1 - 0.985 * h3) ** 0.62) * Math.min(1, Math.max(0, (1 - d) * 4)); if (size < 0.012) continue;
      M.compose(P.set(x, y - 0.03 - size * 0.12, z), Q.setFromEuler(E.set(h * 6, h2 * 6, h3 * 6)), Z.set(size * (0.8 + 0.5 * h2), size * (0.55 + 0.4 * h), size * (0.8 + 0.5 * h3))); stones.setMatrixAt(n, M); const t = h2 > 0.86 ? [0.17, 0.12, 0.085] : [0.60 + 0.14 * h, 0.48 + 0.12 * h, 0.335 + 0.10 * h]; stones.setColorAt(n++, C.setRGB(...t));
    }
    stones.count = n; stones.instanceMatrix.needsUpdate = true; stones.instanceColor.needsUpdate = true;
  }
  return {
    crops, stones,
    /** The eye and the feet, in the city's frame. */
    update(eye, feet, ms) {
      const [a, y, c] = eye, b = bend(c), up = y - Math.max(0, landAt(a, c)); SEASON.value.set(...seasonOf(ms)); U.uEyeC.value.set(a, y, c); U.uBend.value.set(b, (bend(c + 40) - bend(c - 40)) / 80, c); U.uFeet.value.set(...feet);
      // the middle of the town is a long way from any field; over the hills there is none
      const tc = Math.hypot(Math.max(0, Math.abs((a - 118) / 300) - 0.42), Math.max(0, Math.abs((c - 78) / 400) - 0.42)) / 0.58, west = westOf(a, c), out = a < -400 || tc > 0.5, stony = west > 4300 || west < -3950 || landAt(a, c) > 2.7;
      crops[0].visible = up < 9 && out && !(west > 5200); crops[1].visible = up < 26 && out && !(west > 5200); stones.visible = up < 16 && stony; if (stones.visible) lay(a, c); else was = '';
    },
    dispose() { for (const o of made) { o.geometry.dispose(); o.material.dispose(); } sg.dispose(); sm.dispose(); stones.dispose(); },
  };
}
