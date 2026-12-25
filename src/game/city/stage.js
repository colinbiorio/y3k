// stage.js — KARNAK, DRAWN: plan.js's city in three.js, under the sky that stood over it (../sky.js, at the world clock's
// own year), lit by light.js. It stands where the void and the island stand (view.js asks the same of all three). The
// lights keep their names: pale is the early afternoon, when the Sun rakes the painted front; dusk is a quarter of an hour
// before it goes down behind the western hills; night is full dark, with whatever Moon there is, and fires.
import * as THREE from 'three';
import { DROPS, createDrops } from '../rings.js';
import { clock, ERA } from '../solar/clock.js';
import { CITY, AXIS, RIVER, LAKE, HALL, columns, kings, fires, toCity, toWorld, underRoof, partOf, landAt, lineTo } from './plan.js';
import { build, columnKit, kingBase } from './stone.js';
import { createStatues } from './statues.js';
import { town, storehouses, palmKit, figKit, boatKit, staffs, hills, ground, river } from './around.js';
import { BUMP_GLSL, NOISE_GLSL } from './noise.js';
import { palms, figs, GARDENS } from './town.js';
import { createUnderfoot, FIELD_GLSL, SEASON } from './underfoot.js';
import { adopt, createShades, createFill, rest, SHARED, LAYER, STEPS } from './light.js';
import { at as fileAt, loadSheets, blankSheets, loadLight } from './maps.js';
import { createLine } from './arrive.js';
import { createWater } from './water.js';
import { createGods } from './gods.js';
import { byFire, firelight } from './hearth.js';
import { createNight } from './night.js';
import { shadeOf } from '../space/events.mjs';

// the hour (UTC) each named light begins at; time runs on from there
export const HOURS = { pale: 13.1, dusk: 14.72, night: 18.6 };
export const instantOf = (name, now = Date.now()) => { const d = new Date(now), h = HOURS[name] ?? HOURS.pale; return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - ERA + h * 3600000; };
const DUST = 4.5e-4;                                      // what a metre of the hall's air gives back of the Sun's light that crosses it
const FIRE = 2600;                                        // candela, a bowl of burning fat and wood: some half a square metre of flame at 5,000 cd/m2 and more

const PAINT_PARS = `
uniform highp sampler2DArray uSheets; uniform highp sampler2DArray uRelief; varying vec2 vPaint; flat varying float vSheet; varying vec3 vCityAt;
${NOISE_GLSL}
vec4 cityStars( vec2 p ) {
  vec2 q = p / 0.62, f = fract( q ) - 0.5; float w = max( length( fwidth( q ) ), 1.0e-4 ), r = length( f ), a = atan( f.x, f.y ), k = abs( mod( a + 0.62832, 1.25664 ) - 0.62832 );
  float arm = r * sin( k ) - 0.085 * ( 1.0 - r / 0.44 ), in5 = ( 1.0 - smoothstep( - w * 0.5, w * 0.5, arm ) ) * ( 1.0 - smoothstep( 0.44 - w, 0.44, r ) ), dot5 = 1.0 - smoothstep( 0.06 - w * 0.5, 0.06 + w * 0.5, r );
  in5 = mix( in5, 0.17, smoothstep( 0.35, 1.1, w ) );
  vec3 c = mix( vec3( 0.022, 0.075, 0.26 ) * ( 0.8 + 0.4 * cN( p * 1.3 ) ), vec3( 0.62, 0.38, 0.06 ), in5 ); return vec4( mix( c, vec3( 0.35, 0.06, 0.03 ), dot5 * ( 1.0 - smoothstep( 0.2, 0.5, w ) ) ), 1.0 );
}
// mud brick, as houses and the great wall are built of it: a coat of mud and chopped straw, stained by rain and by hands, dark
// with damp at the foot, and where the coat has come away the bricks in their courses. p: metres along and up the wall; bare:
// how much of it has none; out w: how deep a place lies, for its shading
uniform float uLamp;
vec4 cityMud( vec2 p, vec3 at, vec3 tone, float bare, float px ) {
  vec2 q = at.xz + at.y * vec2( 0.73, 1.19 ); float big = cF( q * 0.17 ), mid = cN( vec2( ( at.x + at.z ) * 2.3, at.y * 0.4 ) ), fine = cN( q * 11.0 ) - 0.5, seen = 1.0 - smoothstep( 0.03, 0.09, px );
  vec3 c = tone * ( 0.74 + 0.46 * big + 0.12 * ( mid - 0.5 ) + 0.14 * fine * ( 1.0 - smoothstep( 0.02, 0.12, px ) ) );
  float off = smoothstep( 0.0, 0.05, cF( q * 0.6 + 3.1 ) - bare ); vec2 b = p / vec2( 0.40, 0.145 ); float row = floor( b.y ); b.x += 0.5 * mod( row, 2.0 ); vec2 f = abs( fract( b ) - 0.5 ), id = vec2( floor( b.x ), row );
  float seam = max( smoothstep( 0.455, 0.49, f.x ), smoothstep( 0.40, 0.46, f.y ) ) * seen; vec3 brick = vec3( 0.335, 0.232, 0.143 ) * ( 0.8 + 0.4 * mix( 0.5, cH( id ), seen ) ) * ( 0.82 + 0.3 * big ) * ( 1.0 - 0.42 * seam );
  c = mix( c, brick, off ); c *= mix( vec3( 0.70, 0.66, 0.62 ), vec3( 1.0 ), smoothstep( -0.1, 1.1, at.y + 0.7 * ( mid - 0.5 ) ) );
  return vec4( c, off * ( 0.35 + 0.65 * seam ) );
}`;
function paintMaterial(U) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSheet; varying vec2 vPaint; flat varying float vSheet; varying vec3 vCityAt;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vPaint = uv; vSheet = aSheet; vCityAt = position;
      #ifdef USE_INSTANCING
      vCityAt = ( instanceMatrix * vec4( position, 1.0 ) ).xyz;
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PAINT_PARS)
      .replace('#include <color_fragment>', `
      vec3 sheet3 = vec3( vPaint, vSheet + 0.001 ), paint3 = texture( uSheets, sheet3 ).rgb; float cut0 = texture( uRelief, sheet3 ).r, px3 = max( length( dFdx( vCityAt ) ), length( dFdy( vCityAt ) ) ), deep3 = 0.0;
      vec4 star4 = cityStars( vCityAt.xz ); vec2 grain2 = vCityAt.xz + vCityAt.y * vec2( 0.73, 1.19 );
      // (close to, the stone's own grain, finer than the sheets can hold)
      float grain3 = ( cN( grain2 * 31.0 ) - 0.5 ) * ( 1.0 - smoothstep( 0.006, 0.022, px3 ) ) + ( cN( grain2 * 97.0 ) - 0.5 ) * ( 1.0 - smoothstep( 0.002, 0.008, px3 ) );
      if ( vSheet > 11.5 && vSheet < 12.5 ) {          // a window: a grille of clay, dark by day, and at night a lamp behind it
        float bars = smoothstep( 0.012, 0.03, abs( fract( vPaint.x / 0.14 ) - 0.5 ) * 0.14 ); diffuseColor.rgb = vec3( 0.05, 0.037, 0.028 ) + vec3( 0.12, 0.085, 0.05 ) * ( 1.0 - bars ); totalEmissiveRadiance += vec3( 1.0, 0.43, 0.13 ) * uLamp * bars;
      } else if ( vSheet > 13.5 ) {   // sandstone under a white wash: its courses just seen, rain down it, the wash gone here and there
        vec2 wb = vPaint / vec2( 1.9, 0.95 ); wb.x += 0.5 * mod( floor( wb.y ), 2.0 ); vec2 wf = ( 0.5 - abs( fract( wb ) - 0.5 ) ) * vec2( 1.9, 0.95 ); float joint = ( 1.0 - smoothstep( 0.006, 0.014 + px3, min( wf.x, wf.y ) ) ) * ( 1.0 - smoothstep( 0.02, 0.09, px3 ) ), run = mix( cN( vec2( ( vCityAt.x + vCityAt.z ) * 1.7, vCityAt.y * 0.11 ) ), cN( grain2 * 0.6 ), 1.0 - smoothstep( 0.02, 0.10, length( vec2( dFdx( vCityAt.y ), dFdy( vCityAt.y ) ) ) / px3 ) ), old = cF( grain2 * 0.42 + 6.0 ), gone = smoothstep( 0.0, 0.035, old + 0.10 * ( cF( grain2 * 3.1 ) - 0.47 ) - 0.665 );
        diffuseColor.rgb = mix( vColor.rgb * ( 0.86 + 0.20 * run ) * ( 0.94 + 0.12 * old ), vec3( 0.60, 0.43, 0.26 ) * ( 0.9 + 0.2 * run ), gone ) * ( 1.0 - 0.3 * joint ) * ( 1.0 + 0.14 * grain3 ) * mix( vec3( 0.80, 0.74, 0.66 ), vec3( 1.0 ), smoothstep( 0.0, 1.6, vCityAt.y + run ) ); deep3 = 0.5 * joint + 0.3 * gone;
      } else if ( vSheet > 12.5 ) {   // leaves: light and dark among them, down to where one leaf is a dot
        float l1 = cN( grain2 * 5.3 ), l2 = mix( 0.5, cN( grain2 * 17.0 + 3.0 ), 1.0 - smoothstep( 0.025, 0.08, px3 ) ); diffuseColor.rgb = vColor.rgb * ( 0.36 + 0.72 * l1 + 0.86 * l2 * l2 );
      } else if ( vSheet > 9.5 ) { vec4 mud4 = cityMud( vPaint, vCityAt, vColor.rgb, vSheet > 10.5 ? 0.46 : 0.60, px3 ); diffuseColor.rgb = mud4.rgb * ( 1.0 + 0.2 * grain3 ); deep3 = mud4.a; }
      else diffuseColor.rgb = vColor.r < -0.5 ? star4.rgb : paint3 * vColor.rgb * ( 0.93 + 0.14 * cN( vCityAt.xz * 0.23 + vCityAt.y * 0.31 ) ) * mix( 0.62, 1.0, smoothstep( 0.35, 0.78, cut0 ) ) * ( 1.0 + 0.17 * grain3 );`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if ( vColor.r > -0.5 && vSheet < 9.5 ) {
        vec2 px = dFdx( vPaint ), py = dFdy( vPaint ); float hx = texture( uRelief, vec3( vPaint + px, sheet3.z ) ).r - cut0, hy = texture( uRelief, vec3( vPaint + py, sheet3.z ) ).r - cut0;
        vec3 sx = dFdx( - vViewPosition ), sy = dFdy( - vViewPosition ), r1 = cross( sy, normal ), r2 = cross( normal, sx ); float det = dot( sx, r1 ) * faceDirection;
        vec3 grad = sign( det ) * ( hx * r1 + hy * r2 ) * 0.05; normal = normalize( abs( det ) * normal - grad );
      } else if ( ( vSheet > 13.5 || vSheet > 9.5 && vSheet < 11.5 ) && px3 < 0.05 ) {
        vec3 sx = dFdx( - vViewPosition ), sy = dFdy( - vViewPosition ), r1 = cross( sy, normal ), r2 = cross( normal, sx ); float det = dot( sx, r1 ) * faceDirection; float hx = - dFdx( deep3 ), hy = - dFdy( deep3 );
        normal = normalize( abs( det ) * normal - sign( det ) * ( hx * r1 + hy * r2 ) * 0.02 * ( 1.0 - smoothstep( 0.01, 0.05, px3 ) ) );
      }`);
  };
  m.defines = { USE_UV: '' };
  m.customProgramCacheKey = () => 'city-paint';
  adopt(m, 'nonPerturbedNormal', true);
  return m;
}
// far off, the valley is lost in the dust its own air carries: the air over the island (sky.js) is an ocean's, and through it
// the fields came to a hard edge thirty kilometres away. What is far goes over to the sky just above it, by a square of the way
const DUSTY = 15500;          // m: at this distance a little under two thirds of a thing is gone
let sky3 = null;          // { u, glsl }: the sky's own numbers, where the true sky is drawn
const far3 = (s) => {
  if (!sky3) return; Object.assign(s.uniforms, sky3.u); const from = s.fragmentShader.includes('#include <opaque_fragment>'); if (!from) return;
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + sky3.glsl).replace('#include <opaque_fragment>', `{ vec3 fw = transpose( mat3( viewMatrix ) ) * - vViewPosition; float fd = length( fw ); fd = 1.0 - exp( - fd * fd * ${(1 / DUSTY / DUSTY).toExponential(4)} ); if ( fd > 0.004 ) { vec2 fh = normalize( fw.xz ); outgoingLight = mix( outgoingLight, skyOver( normalize( vec3( fh.x, 0.006, fh.y ) ), uSkySun ), fd ); } }\n#include <opaque_fragment>`);
};
function groundMaterial(time, lite) {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff });
  m.onBeforeCompile = (s) => {
    far3(s); s.uniforms.uSeason = SEASON; s.uniforms.uTime = time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aBend; varying float vBend; varying vec3 vCityAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCityAt = position; vBend = aBend;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBend; varying vec3 vCityAt;\n' + NOISE_GLSL + FIELD_GLSL + BUMP_GLSL + `#define CITY_GARDENS ${GARDENS.length}\nconst vec4 cityGardens[ CITY_GARDENS ] = vec4[ CITY_GARDENS ]( ${GARDENS.map((g) => `vec4( ${g.map((v) => v.toFixed(2)).join(', ')} )`).join(', ')} );\n`).replace('#include <color_fragment>', `
      vec2 g = vCityAt.xz; float bk = g.x - vBend, px = max( length( dFdx( g ) ), length( dFdy( g ) ) ), n0 = mix( cF( g * 0.05 ), 0.47, smoothstep( 14.0, 60.0, px ) ), n1 = mix( cF( g * 0.9 ), 0.47, smoothstep( 1.5, 6.0, px ) ), n2 = mix( 0.5, cN( g * 9.0 ), 1.0 - smoothstep( 0.05, 0.16, px ) ), n3 = mix( 0.5, cN( g * 61.0 ), 1.0 - smoothstep( 0.005, 0.02, px ) );
      vec3 dust = mix( vec3( 0.43, 0.315, 0.195 ), vec3( 0.575, 0.445, 0.29 ), n0 + 0.35 * n1 ) * ( 0.88 + 0.16 * n2 ) * ( 0.9 + 0.2 * n3 );
      // the land behind the flood (underfoot.js says where each strip lies and what is in it; near the eye the leaves themselves stand on it, and this is what shows between them)
      CityStrip f = cityStrip( g ); vec2 bi = f.bi, e = f.e, ed = f.ed; vec3 crop = cityCrop( f.kind, f.shade ) * ( 1.0 + 0.16 * uSeason.x * ( cityGust( g ) - 0.5 ) * step( f.kind, 0.8 ) * ( 1.0 - smoothstep( 3.0, 9.0, px ) ) ); float close3 = 1.0 - smoothstep( 9.0, 42.0, length( vViewPosition ) );
      crop = mix( crop, mix( vec3( 0.105, 0.078, 0.046 ), crop, 0.42 ), close3 * step( f.kind, 0.8 ) );
      float rows = mix( 0.5, cN( vec2( e.x * 0.35, e.y * 4.2 ) ), 1.0 - smoothstep( 0.08, 0.3, px ) ); crop *= ( 0.72 + 0.34 * n0 + 0.34 * n1 ) * ( 0.8 + 0.4 * rows ) * ( 0.86 + 0.28 * n3 );
      float wideDot = smoothstep( 4.0, 22.0, px ); crop = mix( crop, vec3( 0.19, 0.145, 0.085 ), mix( ( 1.0 - smoothstep( 0.25, 0.75 + min( px, 4.0 ), min( ed.x, ed.y ) ) ) * 0.75, 0.07, wideDot ) );
      float dike = f.dike; crop = mix( crop, vec3( 0.060, 0.074, 0.050 ), mix( ( 1.0 - smoothstep( 1.0, 1.6 + min( px, 5.0 ), abs( dike - 5.0 ) ) ) * 0.85, 0.03, wideDot ) ); crop = mix( crop, dust * vec3( 0.72, 0.69, 0.64 ), mix( 1.0 - smoothstep( 1.9, 2.7 + min( px, 6.0 ), dike ), 0.05, wideDot ) );
      // from a ship, miles off, a dot of the picture holds many strips, then many basins: what they come to together (it glittered as one flew)
      vec3 many3 = vec3( 0.125, 0.140, 0.052 ) * mix( vec3( 0.80, 0.94, 0.86 ), vec3( 1.24, 1.05, 1.16 ), mix( cH( bi + 5.5 ), 0.5, smoothstep( 260.0, 900.0, px ) ) ); crop = mix( crop, many3, smoothstep( 45.0, 260.0, px ) );
      // the town and the temple's ground: trodden earth; gardens by the lake and here and there inside the wall
      float town = cityTown( g, n0 );
      float garden = 0.0; for ( int i = 0; i < CITY_GARDENS; i ++ ) { vec2 gm = max( cityGardens[ i ].xz - g, g - cityGardens[ i ].yw ); garden = max( garden, 1.0 - smoothstep( -0.3, 0.3 + px, max( gm.x, gm.y ) + 2.2 * ( n1 - 0.47 ) ) ); }
      vec2 pg = g / vec2( 7.1, 4.6 ), pi2 = floor( pg ), pl = ( 0.5 - abs( fract( pg ) - 0.5 ) ) * vec2( 7.1, 4.6 ); float sort = cH( pi2 + 2.2 ), furrow = mix( 0.5, cN( vec2( g.x * 0.8, g.y * 7.5 ) ), 1.0 - smoothstep( 0.04, 0.16, px ) );
      vec3 bed3 = ( sort < 0.55 ? mix( vec3( 0.105, 0.150, 0.045 ), vec3( 0.160, 0.200, 0.068 ), cH( pi2 * 1.9 ) ) : sort < 0.8 ? vec3( 0.075, 0.115, 0.040 ) : vec3( 0.185, 0.128, 0.078 ) ) * ( 0.62 + 0.4 * n1 + 0.5 * furrow ) * ( 0.8 + 0.4 * n3 );
      dust = mix( dust, mix( vec3( 0.255, 0.180, 0.110 ) * ( 0.85 + 0.3 * n2 ), bed3, mix( smoothstep( 0.22, 0.46 + min( px, 0.6 ), min( pl.x, pl.y ) + 0.3 * ( n1 - 0.47 ) ), 0.82, smoothstep( 0.8, 3.0, px ) ) ), garden );
      vec3 mud = vec3( 0.13, 0.09, 0.055 ) * ( 0.8 + 0.4 * n1 );
      vec3 c3 = mix( crop, dust, town ); c3 = mix( c3, mix( mud, dust * 0.7, 0.35 ), smoothstep( -176.0, -184.0, bk ) * step( -400.0, bk ) * 0.8 ); c3 = mix( c3, mud, smoothstep( -0.3, -2.4, vCityAt.y ) );
      // the western bank: reeds and mud at the water, and the desert where the flood stops, short of the hills
      c3 = mix( c3, mix( mud, vec3( 0.10, 0.125, 0.045 ), n1 ), smoothstep( -668.0, -646.0, bk ) * step( bk, -560.0 ) );
      c3 = mix( c3, vec3( 0.50, 0.365, 0.225 ) * ( 0.86 + 0.28 * n0 ), cityWest( g, bk, n0 ) );
      c3 = mix( c3, vec3( 0.50, 0.375, 0.240 ) * ( 0.86 + 0.28 * n0 ), cityEast( g, bk, n0 ) );
      diffuseColor.rgb = c3;`);
    // trodden earth, clods and sand: what the light makes of them, near by
    if (!lite) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      { vec2 q = vCityAt.xz; float gp = max( length( dFdx( q ) ), length( dFdy( q ) ) ); if ( gp < 0.3 ) normal = cityBump( - vViewPosition, normal, 0.045 * cF( q * 1.6 ) * ( 1.0 - smoothstep( 0.08, 0.3, gp ) ) + 0.010 * cN( q * 11.0 ) * ( 1.0 - smoothstep( 0.02, 0.07, gp ) ) + 0.0035 * cN( q * 43.0 ) * ( 1.0 - smoothstep( 0.006, 0.02, gp ) ) ); }`);
  };
  m.customProgramCacheKey = () => 'city-ground'; adopt(m, 'geometryNormal', true); return m;
}
// the hills: what each part of them is made of is in the mesh (around.js); here only what is smaller than its cells, let go of
// where a dot of the picture is broader than it (their bright cliffs glittered, before)
function hillMaterial(lite) {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }); m.onBeforeCompile = (s) => {
    far3(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHill;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHill = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHill;\n' + NOISE_GLSL + BUMP_GLSL).replace('#include <color_fragment>', '#include <color_fragment>\nfloat hp = max( length( dFdx( vHill ) ), length( dFdy( vHill ) ) ), hb = cN( vec2( vHill.y * 0.16 + 1.5 * cN( vHill.xz * 0.006 ), 3.0 ) ), hg = cN( vHill.xz * 0.045 + vHill.y * 0.03 ), hs = cN( vec2( dot( vHill.xz, vec2( 0.09, 0.07 ) ), vHill.y * 0.012 ) ); diffuseColor.rgb *= 1.0 + 0.22 * ( hb - 0.5 ) * ( 1.0 - smoothstep( 2.0, 7.0, hp ) ) + 0.26 * ( hg - 0.5 ) * ( 1.0 - smoothstep( 8.0, 24.0, hp ) ) + 0.22 * ( hs - 0.5 ) * ( 1.0 - smoothstep( 4.0, 12.0, hp ) );');
    // near by: gravel, and chips of dark flint; and what the light makes of the unevenness of it all
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { float gp = max( length( dFdx( vHill ) ), length( dFdy( vHill ) ) ), g1 = 1.0 - smoothstep( 0.02, 0.10, gp ), g2 = 1.0 - smoothstep( 0.10, 0.5, gp ); diffuseColor.rgb *= 1.0 + 0.34 * g1 * ( cN( vHill.xz * 34.0 ) - 0.5 ) + 0.30 * g2 * ( cN( vHill.xz * 7.0 + 3.0 ) - 0.5 ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.215, 0.160, 0.112 ), 0.6 * g1 * smoothstep( 0.86, 0.91, cN( vHill.xz * 33.0 + 9.0 ) ) ); }`);
    if (!lite) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      { float gp = max( length( dFdx( vHill ) ), length( dFdy( vHill ) ) ), hh = 0.16 * cF( vHill.xz * 0.7 ) * ( 1.0 - smoothstep( 0.3, 1.2, gp ) ) + 0.030 * cN( vHill.xz * 6.0 ) * ( 1.0 - smoothstep( 0.05, 0.16, gp ) ) + 0.008 * cN( vHill.xz * 27.0 ) * ( 1.0 - smoothstep( 0.012, 0.04, gp ) ); if ( gp < 1.2 ) normal = cityBump( - vViewPosition, normal, hh ); }`);
  }; m.customProgramCacheKey = () => 'city-hill'; adopt(m); return m;
}
function clothMaterial(time) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => { s.uniforms.uTime = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aHang; uniform float uTime;').replace('#include <beginnormal_vertex>', `
      float hk = aHang.x, hp = aHang.y; vec3 objectNormal = normalize( vec3( 1.0, 0.0, 0.55 * cos( hk * 5.0 - uTime * 2.1 + hp ) * hk ) );
      #ifdef USE_TANGENT
      vec3 objectTangent = vec3( tangent.xyz );
      #endif`).replace('#include <begin_vertex>', `vec3 transformed = position; float hu = aHang.x;
      transformed.x += ( 0.5 * sin( hu * 5.0 - uTime * 2.1 + aHang.y ) + 0.25 * sin( hu * 11.0 - uTime * 3.7 + aHang.y * 2.0 ) ) * hu; transformed.z += ( 2.6 + 0.7 * sin( uTime * 0.6 + aHang.y ) ) * hu * hu + 0.35 * hu * sin( uTime * 1.3 + aHang.y * 3.0 ); transformed.y += 0.9 * hu * hu;`); };
  m.customProgramCacheKey = () => 'city-cloth'; adopt(m); return m;
}
function banners(at) {
  const pos = [], nor = [], col = [], hang = [], idx = [], C = [[0.55, 0.07, 0.04], [0.86, 0.8, 0.66], [0.05, 0.13, 0.4], [0.06, 0.3, 0.17]], n = 14; let q = 0;
  at.forEach(([x, y, z], i) => { for (let b = 0; b < 2; b++) { const c = C[(i + b * 2 + (i > 3 ? 1 : 0)) % 4], len = 9 - b * 1.6, wide = 0.95, base = pos.length / 3; for (let k = 0; k <= n; k++) for (const e of [0, 1]) { pos.push(x - 0.1 - b * 0.12, y - (k / n) * len - b * 0.5, z + 0.24 + e * wide * (1 - 0.25 * k / n)); nor.push(1, 0, 0); col.push(...c); hang.push(k / n, q); } for (let k = 0; k < n; k++) { const a = base + 2 * k; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } q += 1.7; } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aHang', new THREE.Float32BufferAttribute(hang, 2)); g.setIndex(idx); g.computeBoundingSphere(); g.boundingSphere.radius += 8; return g;
}
// (`list`: [a, y, c, how large])
export function flames(time, glow, list = fires) {
  const g = new THREE.BufferGeometry(), pos = [], uv = [], seed = [], idx = []; list.forEach(([a, y, c, k = 1], i) => { const b = pos.length / 3; for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { pos.push(a, y - 0.05 * k, c); uv.push(u, v); seed.push(i * 3.7, k); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); });
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 2)); g.setIndex(idx); g.computeBoundingSphere(); g.boundingSphere.radius += 3;
  const m = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true, side: THREE.DoubleSide,
    vertexShader: `attribute vec2 aSeed; varying vec2 vU; varying float vS; varying vec3 vViewPosition;\n#include <fog_pars_vertex>\nvoid main() { vU = uv; vS = aSeed.x; vec4 w = modelMatrix * vec4( position, 1.0 ); vec3 r = normalize( cross( vec3( 0.0, 1.0, 0.0 ), cameraPosition - w.xyz ) ); w.xyz += ( r * uv.x * 0.5 + vec3( 0.0, uv.y * 1.35, 0.0 ) ) * aSeed.y; vec4 mvPosition = viewMatrix * w; vViewPosition = - mvPosition.xyz; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `uniform float uTime; uniform float uGlow; varying vec2 vU; varying float vS; varying vec3 vViewPosition;\n#include <common>\n#include <fog_pars_fragment>\n${NOISE_GLSL}\nvoid main() { float t = uTime * 1.9 + vS; vec2 p = vec2( vU.x * ( 1.0 + 0.6 * vU.y ), vU.y ); p.x += ( cN( vec2( p.y * 3.0 - t * 1.6, vS ) ) - 0.5 ) * 0.9 * p.y; float n = cF( vec2( p.x * 2.6 + vS, p.y * 2.2 - t * 1.5 ) ); float body = 1.0 - smoothstep( 0.0, 0.62 * sqrt( max( 0.0, 1.0 - p.y ) ), abs( p.x ) ); float f = clamp( body * ( 1.25 - p.y ) - ( 1.0 - n ) * ( 0.35 + 0.9 * p.y ) + 0.12, 0.0, 1.0 ); vec3 c = mix( vec3( 1.0, 0.16, 0.02 ), vec3( 1.0, 0.62, 0.22 ), smoothstep( 0.1, 0.7, f ) ) * f * f; gl_FragColor = vec4( c * uGlow, 1.0 );\n#include <fog_fragment>\n#include <colorspace_fragment>\n}` });
  m.uniforms.uTime = time; m.uniforms.uGlow = glow; const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 6; return mesh;
}

// whether programs can be made ready aside (has(): three's own check warns in the console wherever they cannot)
const ASIDE = (r) => typeof r.compileAsync === 'function' && !!r.extensions?.has?.('KHR_parallel_shader_compile'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
// `already`: what was asked for before this file had come (door.js): the first files of the line, and the air's tables
export async function createCity({ renderer, lite = false, light = 'pale', own = false, page = null, already = {} }) {
  const scene = new THREE.Scene(), root = new THREE.Group(), geos = [], mats = [], time = { value: 0 }, drops = createDrops(DROPS); root.rotation.y = -AXIS; scene.add(root); root.updateMatrixWorld(true);
  let sky = null; try { sky = await import('../sky.js'); } catch (e) { console.error('[city] the sky could not be fetched', e); }
  let name = HOURS[light] ? light : 'pale', bias = 0, indoor = 1, gone = false, adoptN = 0;
  // (`own`: the address asks for the world's own hour, ?sky=true: the city keeps it)
  STEPS.n = lite ? 1 : 20;
  const setClock = () => { if (!own && clock.pinned === null) clock.set(instantOf(name)); };
  setClock();
  await already.tables;
  const air = sky && sky.canDrawTrueSky(renderer) ? sky.createTrueSky({ renderer, lite, later: true, lat: CITY.lat, lon: CITY.lon, shade: shadeOf, ground: { height: () => -5, hides: (p, s) => { const [a, c] = toCity(p.x, p.z), [da, dc] = toCity(s[0], s[2]); return lineTo([a, p.y, c], [da, s[1], dc], 260) < 260; } } }) : null;
  const key = new THREE.DirectionalLight(0xffffff, 2), fill = new THREE.HemisphereLight(0xffffff, 0x6b5a40, 1); scene.add(key, key.target, fill); key.castShadow = false;
  const over = air ? createNight({ scene, renderer, air, light: name, say: page?.say, clear: (w) => { const p = seer.position, [a, c] = toCity(p.x, p.z), [da, dc] = toCity(w[0], w[2]); return underRoof(a, p.y, c) < 0.5 && lineTo([a, p.y, c], [da, w[1], dc], 260) >= 260; } }) : null; let tall = 800, dense = 1;          // the stars, the Milky Way and what falls
  sky3 = air?.seaSky && sky.SKY_OVER_GLSL ? { u: air.seaSky, glsl: sky.SKY_OVER_GLSL } : null;
  scene.fog = air ? air.fog : new THREE.FogExp2(0xe8d8bc, 5e-5); if (air) scene.add(air.dome); else scene.background = new THREE.Color(0x9dbcd6);
  const sun = { uSun: { value: new THREE.Vector3(0.4, 0.5, 0.3) }, uSeaE: { value: new THREE.Vector3() }, uSeaLight: { value: new THREE.Vector4() } };
  // ---- the stone
  const sheets = blankSheets(9); let carved = false; const U = { uSheets: { value: sheets[0] }, uRelief: { value: sheets[1] }, uLamp: { value: 0 } }, paint = lite ? paintMaterial(U) : byFire(paintMaterial(U)); mats.push(paint);
  const mesh = (g, m, still = true) => { geos.push(g); const o = new THREE.Mesh(g, m); if (still) o.layers.enable(LAYER.still); o.userData.city = true; root.add(o); return o; }, many = (g, list, m, place) => { geos.push(g); const o = new THREE.InstancedMesh(g, m, list.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(); list.forEach((it, i) => { const [x, y, z, yaw, k = 1, ky = k] = place(it, i); o.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, yaw), S.set(k, ky, k))); }); o.instanceMatrix.needsUpdate = true; o.computeBoundingSphere(); o.layers.enable(LAYER.still); o.userData.city = true; root.add(o); return o; };
  const stone = build(), parts = { front: mesh(stone.front.geometry(), paint), inside: mesh(stone.inside.geometry(), paint), back: mesh(stone.back.geometry(), paint) };
  const turn = (c) => ((Math.abs(c.i * 7 + c.row * 5) % 8) / 8) * Math.PI * 2 + (c.great ? 0.4 : 0.2);
  parts.great = many(columnKit('great').geometry(), columns.filter((c) => c.great), paint, (c) => [c.a, 0, c.c, 0]); parts.north = many(columnKit('north').geometry(), columns.filter((c) => !c.great && c.c < 0), paint, (c) => [c.a, 0, c.c, 0]); parts.south = many(columnKit('south').geometry(), columns.filter((c) => !c.great && c.c > 0), paint, (c) => [c.a, 0, c.c, 0]); void turn;
  parts.bases = many(kingBase().geometry(), kings, paint, (k) => [k.a, 0, k.c, k.turn ? Math.PI / 2 : Math.PI, k.tall / 11]);
  const st = staffs(); parts.staffs = mesh(st.K.geometry(), paint); const cloth = clothMaterial(time); mats.push(cloth); parts.cloth = mesh(banners(st.at), cloth, false);
  town(lite).forEach((K, i) => { parts['town' + i] = mesh(K.geometry(), paint); }); parts.stores = mesh(storehouses().geometry(), paint);
  for (const lod of [0, 1, 2]) { const at = (p) => [p.a, p.lod > 1 ? landAt(p.a, p.c) - 0.05 : 0, p.c, p.yaw, p.k], P = palms.filter((p) => p.lod === lod), F = figs.filter((p) => p.lod === lod); parts['palms' + lod] = many(palmKit(lite ? Math.max(1, lod) : lod).geometry(), P, paint, at); if (F.length) parts['figs' + lod] = many(figKit(lite || lod > 1).geometry(), F, paint, at); }
  parts.boats = many(boatKit().geometry(), [0, 1, 2], paint, (i) => [[-197, -203, -199][i], RIVER.level - 0.25, [-21, 24, 52][i], [1.62, 1.5, 1.7][i], [1, 1.25, 0.85][i]]);
  const gm = groundMaterial(time, lite), hm = hillMaterial(lite), W = createWater(time, far3), rm = W.material(); mats.push(gm, hm, rm); parts.ground = mesh(ground(), gm); parts.hills = mesh(hills(), hm, false); parts.hills.rotation.y = AXIS;
  parts.river = mesh(river(), rm, false); parts.river.userData.water = true;
  { const L = LAKE, g = new THREE.PlaneGeometry(L.a1 - L.a0, L.c1 - L.c0, 1, 1); g.rotateX(-Math.PI / 2); g.translate((L.a0 + L.a1) / 2, L.level, (L.c0 + L.c1) / 2); parts.lake = mesh(g, rm, false); parts.lake.userData.water = true; }
  const feet = createUnderfoot({ root, lite, time });
  const glow = { value: 0 }; parts.flames = flames(time, glow); geos.push(parts.flames.geometry); mats.push(parts.flames.material); root.add(parts.flames);
  for (const o of root.children) { o.updateMatrixWorld(true); o.matrixAutoUpdate = false; }
  // ---- its light
  const shades = createShades({ renderer, scene, lite }), light3 = createFill(); let mixed = '', mixAt = -1, level = { at: 1, open: 1 }, bodyAt = null;
  // ---- what is not code, in its turn (arrive.js): each thing's programs are made ready off the page's own thread before it is stood up
  let gods = null, dark = 0, seer = null, talk = null, heard = null;
  const lost = (what) => (e) => { if (!gone) console.error(`[city] ${what} could not be fetched`, e); };
  let hour = name; const line = createLine({ at: fileAt, already: already.files, by: { 'milky-way': () => air.pictures('milkyWay'), moon: () => air.pictures('moon') }, now: () => { const [a] = bodyAt ? toCity(bodyAt[0], bodyAt[2]) : [-160]; return { hour, inside: a > -14 && a < 90 }; } });
  // (a program is made for the scene as it is lit: so not before the first update has lit it)
  let begin = null, held = false, seenIt = false; const begun = new Promise((r) => { begin = r; }), warm = async (o) => { if (!ASIDE(renderer)) return; await begun; if (!gone) await Promise.race([renderer.compileAsync(o, seer, scene), wait(6000)]).catch(() => {}); };
  const statues = createStatues({ root, lite, line, warm, on: () => shades.again() }); statues.ready.catch(lost('the statues'));
  // (the Milky Way and the Moon's face, a third of all there is, wait for the night, or for a quick line with nothing left to bring)
  const now = { light: name, S3: [0.6, 0.7, 0.9], K3: [2.4, 2.1, 1.7], x: 1, dir: [0.5, 0.5, 0.5] };          // the light just now, for the people's things (remet-town.js)
  let skied = !air; const skies = () => { if (!skied) { skied = true; line.ask('milky-way').catch(() => {}); line.ask('moon').catch(() => {}); } };
  loadSheets({ renderer, line, lite, put(kind, t) { const u = kind === 'colour' ? U.uSheets : U.uRelief, i = kind === 'colour' ? 0 : 1; sheets[i].dispose(); u.value = sheets[i] = t; if (i) { carved = true; gods?.M.sheets(sheets); } } }).then(() => line.rest(() => { if (line.quick()) skies(); })).catch(lost('the painted walls'));
  loadLight(line, (box) => { light3.add(box); mixed = ''; mixAt = -1; }).catch(lost('the light reckoned for it'));
  // ---- its gods (gods.js), once their bodies have come; and, on a page, how they are spoken to (speak.js) and heard (sounds.js)
  createGods({ root, lite, line, warm, lamp: light3, water: W, flames, again: () => shades.again() }).then(async (g) => { if (gone) { g.dispose(); return; } gods = g; if (carved) g.M.sheets(sheets); if (!page) return; const [T, H] = await Promise.all([import('./speak.js'), import('./sounds.js')]); if (gone) return; talk = T.createTalk({ ...page, gods: g, light: () => name, sky: () => over?.sky() || [] }); heard = H.createVoices(page.play); }).catch(lost('its gods'));
  const lum = (v) => 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  // at night the eye goes by the fires it is turned to, each by how large its lit wall stands in the view: or a gate with fires before it would be white from the river
  const way = new THREE.Vector3(), seen = (camera, a, c, under) => { camera.getWorldDirection(way); const [da, dc] = toCity(way.x, way.z); let sum = 0; for (const [fa, fy, fc] of fires) { if ((fa > 14 && Math.abs(fc) < 52) !== under > 0.5) continue; const x = fa - a, y = fy - camera.position.y, z = fc - c, d = Math.hypot(x, y, z) || 1, on = (x * da + y * way.y + z * dc) / d; if (on > 0.8) sum += Math.min(1, (14 / d) ** 2) * Math.min(1, (on - 0.8) / 0.1); } return sum * (FIRE / 25) * 0.12; };
  function adoptAll() { scene.traverse((o) => { if (!o.isMesh || o.userData.city || o.userData.citySeen) return; let lit = false; for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m && !m.transparent && m.blending === THREE.NormalBlending && (adopt(m) || m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshToonMaterial)) lit = true; if (lit) { o.userData.citySeen = true; o.layers.enable(LAYER.moving); } }); }

  const V = {
    scene, drops, place: 'city', root, parts, U,
    get light() { return name; }, get key() { return key; }, get air() { return air; }, get lamp() { return light3; }, get gods() { return gods; }, get heavens() { return over?.heavens || null; }, get over() { return over; },
    setLight(n) { const next = HOURS[n] ? n : 'pale'; if (next !== name || own) { name = next; setClock(); over?.setLight(name); } return name; },
    setIndoor(k) { indoor = k; }, drop(x, z, hard) { const [a, c] = toCity(x, z); W.drop(a, c, hard); }, rebase() {}, resize() {}, setScale() {}, renderMirror() {},
    /** True while its first programs are being made: whoever draws leaves the picture that is there (view.js), and the page goes on. */
    get held() { return held; },
    // how bright the picture is asked to be, for the probes
    read: () => ({ held, paint: sheets.map((t) => t.image.width), gods: !!gods, sky: air?.read?.().milkyWay ?? null, level, bias: air?.bias ?? 0, light: name, when: clock.when(), triangles: Object.fromEntries(Object.entries(parts).map(([k, o]) => [k, Math.round((o.geometry.index?.count || 0) / 3) * (o.count || 1)])) }),
    update(t, camera) {
      const dt = Math.min(0.1, Math.max(0, t - time.value)); time.value = t;
      if (!own && clock.pinned === null && clock.when() - instantOf(name) > 20 * 60000) setClock();          // (an hour kept: the light asked for does not run out)
      const L = air ? air.update({ camera, t, key, fill, sea: sun, scene, indoor: 1 }) : null, x = air ? air.state.exposure : 1;
      if (!air) sun.uSun.value.set(...toWorldDir(name)); const dir = sun.uSun.value;
      key.target.position.copy(camera.position); key.position.copy(dir).multiplyScalar(400).add(camera.position); key.target.updateMatrixWorld(); key.updateMatrixWorld();
      const S3 = L ? L.fill.map((v) => v * x) : [0.6, 0.7, 0.9], K3 = L ? L.key.direct.map((v) => v * x) : [2.4, 2.1, 1.7], alt = L ? (Math.asin(Math.max(-1, Math.min(1, dir.y))) * 180) / Math.PI : 30, night = air ? air.state.night : name === 'night' ? 1 : 0; dark = night; seer = camera; if (over) { if (adoptN % 30 === 0) { tall = renderer.domElement.height; dense = renderer.getPixelRatio(); } over.step(dt, camera, night, tall, dense); }
      const flick = 0.92 + 0.08 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1), burn = night > 0.05 ? night * FIRE * x * flick : 0, F3 = [burn, burn * 0.55, burn * 0.21]; glow.value = night > 0.05 ? night * 14000 * x : 0; U.uLamp.value = night * 3200 * x; parts.flames.visible = glow.value > 0;
      // which way the Sun stood when its light off the stone was reckoned: the nearer of the two
      const part = alt > 12 ? 'pale' : 'dusk'; hour = night > 0.5 ? 'night' : part; now.light = hour; now.S3 = S3; now.K3 = K3; now.x = x; { const [da, dc] = toCity(dir.x, dir.z); now.dir = [da, dir.y, dc]; } if (night > 0) skies(); const sig = [...S3, ...K3, ...F3].map((v) => v.toPrecision(3)).join() + part;
      if (sig !== mixed && t - mixAt > (burn ? 0.09 : 0.25)) { light3.mix({ sky: S3, [part]: K3, fire: F3 }); mixed = sig; mixAt = t; }
      SHARED.uCityOn.value = 1; SHARED.uCityV2W.value.copy(camera.matrixWorld); SHARED.uCityOpen.value = Math.max(1e-6, lum(S3));
      if (adoptN++ % 10 === 0) adoptAll();
      { const [a, c] = toCity(camera.position.x, camera.position.z); statues.update(t, [a, camera.position.y, c]); const k = underRoof(a, camera.position.y, c); SHARED.uCityUnder.value = k; SHARED.uCitySun.value.copy(dir); SHARED.uCityOutside.value = Math.min(1, Math.pow(2, 1.1 - bias)); SHARED.uCityEye.value.copy(camera.position); SHARED.uCityDust.value.set(...K3).multiplyScalar(k > 0.01 && dir.y > 0.02 && !lite ? DUST * k : 0); }
      const at3 = bodyAt || [camera.position.x, 0, camera.position.z]; shades.update(dir, at3); { const [a, c] = toCity(camera.position.x, camera.position.z), [fa, fc] = toCity(at3[0], at3[2]); feet.update([a, camera.position.y, c], [fa, at3[1], fc], clock.when()); }
      // the eye: under the roof it opens, by fires at night it closes; it takes a second or two
      if (air) { const [a, c] = toCity(camera.position.x, camera.position.z), k = underRoof(a, camera.position.y, c), open = (lum(S3) + lum(K3) * Math.max(0, dir.y)) / x, ahead = night > 0.05 ? night * seen(camera, a, c, k) : 0, here = Math.max(1e-7, ahead, firelight(a, camera.position.y, c) * 0.5 / x, light3.level(a, camera.position.y, c, k > 0.5) / x + (1 - k) * (lum(K3) / x) * Math.max(0, dir.y) * 0.8); level = { at: here, open, k }; const want = Math.max(-9, Math.min(7.5, -Math.log2(here / Math.max(1e-7, open)) * (here < open ? 0.72 : 0.62))) - 0.6 * night * k; bias = seenIt ? bias + (want - bias) * Math.min(1, dt * 1.6) : want; air.bias = bias; }
      seenIt ||= !held && !begin;          // (whoever has just come has eyes that are used to it)
      if (begin) { if (ASIDE(renderer)) { held = true; Promise.race([renderer.compileAsync(scene, camera), wait(8000)]).catch(() => {}).then(() => { held = false; }); } begin(); begin = null; }
    },
    live(dt, t, body) { bodyAt = body.p; if (!gods) return; const e = gods.update(dt, t, body, seer, dark, now); talk?.step(dt, e, page.can?.() ?? true); heard?.step(dt, e, gods, body, page.yaw?.() ?? 0); },
    /** Somebody asks to speak to whoever is near: true when there is one, and the field is open. */
    speak: () => !!talk?.open(), talking: () => !!talk?.on(), busy: () => !!talk?.busy(), get talk() { return talk; },
    /** For the one who walks beside them (view.js there): which part of the city p is in, and where each god near is on the ground. */
    tell(p) { const [a, c] = toCity(p[0], p[2]), G = gods; return { at: partOf(a, p[1], c), gods: G ? [['nedjem', G.N.S.p], ['medjat', G.M.S.p], ['ashat', G.A.centre], ['geru', G.C.S.p], ['seshem', G.H.S.p], ...(G.folk() || [])].filter(([, q]) => Math.hypot(q.x - a, q.z - c) < 70).map(([id, q]) => ({ id, at: toWorld(q.x, q.z) })) : [] }; },
    // what the fight did this frame, before it is drawn: what comes at a god, and what she makes of it (view.js)
    fought(c, evs, body, aim) { if (talk && evs.some((e) => HANDS.has(e.type))) talk.hands(); gods?.fought(c, evs, body, aim); },
    dispose() { gone = true; line.close(); clock.back(); rest(renderer); shades.dispose(); light3.dispose(); statues.dispose(); feet.dispose(); talk?.dispose(); gods?.dispose(); over?.dispose(); air?.dispose(); for (const t of sheets) t.dispose(); for (const g of geos) g.dispose(); for (const m of mats) m.dispose(); for (const o of Object.values(parts)) if (o.isInstancedMesh) o.dispose(); },
  };
  return V;
}
// what somebody does with what is in their hand (combat.js events)
const HANDS = new Set(['cast', 'recall', 'whirl', 'dive', 'slam', 'guard', 'nock', 'loose', 'volley', 'toll', 'circle', 'lash', 'line', 'throw', 'flame', 'jet', 'bind', 'bind-miss']);
const toWorldDir = (n) => { const d = { pale: [-0.55, 0.42, 0.5], dusk: [-0.93, 0.1, 0.3], night: [0.2, 0.7, 0.4] }[n], l = Math.hypot(...d); return d.map((v) => v / l); };
void HALL; void toWorld;
