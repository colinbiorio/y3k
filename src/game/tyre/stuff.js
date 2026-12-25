// stuff.js — WHAT TYRE IS MADE OF, reckoned where it is seen: plaster over brick, dressed stone in courses, plank, cloth, broken shell,
// metal, dye, trodden street. No picture. It takes the light of the ground it stands on (../earth/land.js: the key light and its
// shadow, the sky's), and at night the light of its own fires, the nearest six to the eye.
import * as THREE from 'three';
import { NOISE_GLSL, BUMP_GLSL } from '../city/noise.js';

export const NEAR_FIRES = 6;
const BEND = 0.86 / (2 * 6371008.8);          // (the Earth's curve, as ../earth/land.js bends its ground)
export function createStuff({ time, lite = false }) {
  const U = { uTime: time, uLamp: { value: 0 }, uGlow: { value: 0 }, uFire: { value: Array.from({ length: NEAR_FIRES }, () => new THREE.Vector4(0, -99, 0, 0)) }, uFireCol: { value: new THREE.Color(1, 0.5, 0.17) }, uEye3: { value: new THREE.Vector3() }, uFrom: { value: new THREE.Vector3() } };
  const FRAG = `
uniform float uTime, uLamp, uGlow; uniform vec4 uFire[ ${NEAR_FIRES} ]; uniform vec3 uFireCol; varying vec2 vUv3; flat varying float vKind; varying vec3 vAt; varying vec3 vUp;
${NOISE_GLSL}${BUMP_GLSL}`;
  // `add`: more for the vertex (gods.js bends its cloth with it), after `transformed` is known
  function dress(m, { key = 'tyre', head = '', add = '', frag = '', local = false } = {}) {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U, m.userData.uniforms || {});
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float aSheet; uniform float uTime; uniform vec3 uEye3, uFrom; varying vec2 vUv3; flat varying float vKind; varying vec3 vAt; varying vec3 vUp;\n${head}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        vUv3 = uv; vKind = aSheet; vUp = normal;
        if ( aSheet > 16.5 && aSheet < 17.5 ) { float hang = sin( position.x * 1.9 + position.z * 1.4 + position.y * 1.1 - uTime * 1.7 ) + 0.5 * sin( position.y * 3.1 + position.x * 2.3 - uTime * 2.9 ); transformed += normal * hang * 0.035; }
        ${add}`)
        .replace('#include <project_vertex>', `vec4 at3 = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
        at3 = instanceMatrix * at3; vUp = mat3( instanceMatrix ) * vUp;
        #endif
        at3 = modelMatrix * at3; vAt = ${local ? 'transformed' : 'at3.xyz - uFrom'}; vec4 mvPosition = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
        #endif
        mvPosition = modelViewMatrix * mvPosition; { vec2 o3 = at3.xz - uEye3.xz; mvPosition.xyz += mat3( viewMatrix ) * vec3( 0.0, - dot( o3, o3 ) * ${BEND.toExponential(5)}, 0.0 ); } gl_Position = projectionMatrix * mvPosition;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG).replace('#include <color_fragment>', `
        float px3 = max( length( dFdx( vAt ) ), length( dFdy( vAt ) ) ), deep3 = 0.0; vec3 n3a = normalize( vUp + 1e-5 ); vec2 q2 = vUv3, g2 = abs( n3a.y ) > 0.6 ? vAt.xz : vec2( vAt.x * n3a.z - vAt.z * n3a.x + 0.7 * dot( vAt.xz, n3a.xz ), vAt.y ); vec3 tone = vColor.rgb, glow3 = vec3( 0.0 );
        float fine = ( cN( g2 * 31.0 ) - 0.5 ) * ( 1.0 - smoothstep( 0.006, 0.025, px3 ) ), big = cF( g2 * 0.19 );
        if ( vKind < 11.5 ) {          // plaster of lime and earth: rain has run down it, hands and donkeys have been along its foot, and here and there it is off the brick
          float runs = mix( cN( vec2( g2.x * 1.9, g2.y * 0.24 ) ), 0.5, smoothstep( 0.1, 0.5, px3 ) ), off = smoothstep( 0.0, 0.04, cF( g2 * 0.55 + 3.1 ) - 0.66 ) * step( q2.y, 8.0 );
          vec3 c = tone * ( 0.76 + 0.30 * big + 0.16 * runs + 0.18 * fine ); vec2 b = q2 / vec2( 0.42, 0.14 ); float row = floor( b.y ); b.x += 0.5 * mod( row, 2.0 ); vec2 f = abs( fract( b ) - 0.5 ); float seam = max( smoothstep( 0.45, 0.49, f.x ), smoothstep( 0.38, 0.46, f.y ) ) * ( 1.0 - smoothstep( 0.03, 0.09, px3 ) );
          c = mix( c, vec3( 0.36, 0.25, 0.155 ) * ( 0.8 + 0.4 * cH( vec2( floor( b.x ), row ) ) ) * ( 1.0 - 0.4 * seam ), off ); c *= mix( vec3( 0.62, 0.58, 0.54 ), vec3( 1.0 ), smoothstep( -0.1, 2.2, q2.y + 1.2 * ( runs - 0.5 ) ) ); diffuseColor.rgb = c; deep3 = off * ( 0.5 + 0.5 * seam ) + 0.25 * cF( g2 * 5.0 );
        } else if ( vKind < 12.5 ) {   // a window: dark by day; at night a lamp behind some of them
          vec2 f = fract( q2 ); diffuseColor.rgb = vec3( 0.030, 0.022, 0.018 ); float on = step( 0.52, tone.r ) * ( 0.85 + 0.15 * sin( uTime * 6.0 + tone.r * 90.0 ) ); glow3 += vec3( 1.0, 0.46, 0.14 ) * uLamp * on * ( 0.45 + 0.75 * cH( vec2( tone.r * 77.0, 1.0 ) ) );
        } else if ( vKind < 13.5 ) { diffuseColor.rgb = tone * ( 0.7 + 0.6 * cN( q2 * vec2( 9.0, 3.0 ) + vAt.xz ) );
        } else if ( vKind < 15.5 ) {   // dressed stone, in headers and stretchers
          float row = floor( q2.y / 0.52 ), wide = mix( 1.15, 0.58, step( 0.5, fract( row * 0.5 ) ) ); vec2 b = vec2( q2.x / wide + 0.37 * row, q2.y / 0.52 ), f = ( 0.5 - abs( fract( b ) - 0.5 ) ) * vec2( wide, 0.52 ); float near3 = 1.0 - smoothstep( 0.03, 0.12, px3 ), joint = ( 1.0 - smoothstep( 0.008, 0.02 + px3, min( f.x, f.y ) ) ) * near3, own = mix( 0.5, cH( floor( b ) + 3.1 ), 1.0 - smoothstep( 0.12, 0.5, px3 ) );
          diffuseColor.rgb = tone * ( 0.80 + 0.24 * own ) * ( 0.84 + 0.30 * big ) * ( 1.0 - 0.45 * joint ) * ( 1.0 + 0.3 * fine ); if ( vAt.y < 1.3 ) diffuseColor.rgb *= mix( vec3( 0.22, 0.25, 0.17 ), vec3( 1.0 ), smoothstep( 0.1, 1.2, vAt.y + 0.5 * ( big - 0.5 ) ) ); deep3 = joint + 0.35 * cN( g2 * 6.0 ) * near3;
        } else if ( vKind < 16.5 ) {   // plank and beam
          float g = mix( 0.5, cN( vec2( q2.x * 1.4, q2.y * 27.0 ) ), 1.0 - smoothstep( 0.01, 0.05, px3 ) ), l = abs( fract( q2.y / 0.24 ) - 0.5 ), seam = smoothstep( 0.44, 0.49, l ) * ( 1.0 - smoothstep( 0.02, 0.07, px3 ) ); diffuseColor.rgb = tone * ( 0.70 + 0.5 * g ) * ( 0.85 + 0.3 * big ) * ( 1.0 - 0.6 * seam ); deep3 = seam + 0.2 * g;
        } else if ( vKind < 17.5 ) {   // cloth: threads close by, and where light comes through it
          float w = ( 0.5 + 0.5 * sin( q2.x * 900.0 ) * sin( q2.y * 900.0 ) ) * ( 1.0 - smoothstep( 0.0008, 0.003, px3 ) ), fold = cN( vec2( q2.x * 5.0, q2.y * 0.6 ) ); diffuseColor.rgb = tone * ( 0.75 + 0.5 * fold ) * ( 0.94 + 0.12 * w ); deep3 = 0.6 * fold;
        } else if ( vKind < 18.5 ) {   // the heap: shells, each broken in one place
          vec2 c = vAt.xz * 8.0 + vec2( vAt.y * 9.0, 0.0 ); c += 1.3 * vec2( cN( c * 0.43 ), cN( c * 0.41 + 9.0 ) ); vec2 i = floor( c ), f = fract( c ) - 0.5; float h = cH( i ), r = length( f - 0.25 * ( vec2( h, cH( i + 7.7 ) ) - 0.5 ) ), n3 = 1.0 - smoothstep( 0.02, 0.09, px3 ); diffuseColor.rgb = mix( vec3( 0.50, 0.44, 0.37 ), mix( vec3( 0.66, 0.60, 0.52 ), vec3( 0.42, 0.29, 0.27 ), h * h ) * ( 1.15 - 0.95 * smoothstep( 0.15, 0.5, r ) ), n3 ) * ( 0.8 + 0.4 * big ); deep3 = r * n3;
        } else if ( vKind < 19.5 ) {   // metal
          vec3 n = normalize( vUp ), v = normalize( cameraPosition - uFrom3 - vAt ), r = reflect( - v, n ); float s = pow( max( dot( r, normalize( vec3( 0.4, 0.6, 0.3 ) ) ), 0.0 ), 18.0 ), up = 0.5 + 0.5 * r.y; diffuseColor.rgb = tone * ( 0.55 + 0.75 * up + 1.6 * s ) * ( 0.92 + 0.16 * big ); if ( tone.g > 0.27 && tone.r < 0.05 ) glow3 += vec3( 0.02, 0.42, 0.17 ) * uGlow * ( 0.65 + 0.35 * cN( vec2( vAt.y * 1.3 - uTime * 0.35, 3.0 ) ) ) * ( 0.35 + 0.65 * pow( max( dot( n, v ), 0.0 ), 1.5 ) );
        } else if ( vKind < 20.5 ) {   // dye in the vat, moving a little, with a skin on it
          float s = cF( vAt.xz * 3.1 + vec2( 0.06, 0.04 ) * uTime ); diffuseColor.rgb = mix( tone * 0.55, tone * 1.5 + vec3( 0.03 ), smoothstep( 0.45, 0.62, s ) );
        } else {                       // the street: trodden earth, lime and broken shell; paving along the quays; the middle of it darker, where water runs
          float n1 = cF( vAt.xz * 0.9 ), n2 = mix( 0.5, cN( vAt.xz * 11.0 ), 1.0 - smoothstep( 0.04, 0.14, px3 ) ), n3 = mix( 0.5, cN( vAt.xz * 57.0 ), 1.0 - smoothstep( 0.006, 0.022, px3 ) ), chips = step( 0.93, cH( floor( vAt.xz * 11.0 ) ) ) * ( 1.0 - smoothstep( 0.15, 0.3, length( fract( vAt.xz * 11.0 ) - 0.5 ) ) ) * ( 1.0 - smoothstep( 0.01, 0.04, px3 ) ), quay = max( smoothstep( 0.35, 0.6, q2.y ) * ( 1.0 - smoothstep( 11.0, 14.0, q2.x + 3.0 * n1 ) ), 0.0 );
          vec3 earth = mix( vec3( 0.36, 0.285, 0.20 ), vec3( 0.50, 0.42, 0.31 ), big * 0.7 + 0.5 * n1 ) * ( 0.80 + 0.22 * n2 + 0.2 * n3 ); earth = mix( earth, vec3( 0.72, 0.66, 0.58 ), 0.7 * chips );
          vec2 b = vAt.xz / vec2( 1.5, 0.95 ); b.x += 0.5 * mod( floor( b.y ), 2.0 ) + 0.2 * cH( floor( b.yy ) ); vec2 f = ( 0.5 - abs( fract( b ) - 0.5 ) ) * vec2( 1.5, 0.95 ); float joint = ( 1.0 - smoothstep( 0.012, 0.035 + px3, min( f.x, f.y ) ) ) * ( 1.0 - smoothstep( 0.05, 0.2, px3 ) ); vec3 pave = vec3( 0.52, 0.465, 0.365 ) * ( 0.76 + 0.34 * mix( 0.5, cH( floor( b ) ), 1.0 - smoothstep( 0.2, 0.8, px3 ) ) ) * ( 0.85 + 0.3 * n1 ) * ( 1.0 - 0.45 * joint ) * ( 0.92 + 0.16 * n3 );
          diffuseColor.rgb = mix( earth, pave, quay ) * tone; diffuseColor.rgb *= mix( 0.45, 1.0, smoothstep( 0.1, 1.1, vAt.y ) ); deep3 = - 0.5 * n1 - 0.2 * n2 + joint * quay;
        }
        ${frag}`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${lite ? '' : 'if ( px3 < 0.09 ) normal = normalize( cityBump( - vViewPosition, normal, - deep3 * 0.012 * ( 1.0 - smoothstep( 0.02, 0.09, px3 ) ) ) );'}`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 n = normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz ), sum = glow3; if ( uGlow > 0.001 ) { float f3 = 0.0; for ( int i = 0; i < ${NEAR_FIRES}; i ++ ) { vec3 d = uFire[ i ].xyz + vec3( 0.0, 0.45, 0.0 ) - vAt; float r2 = dot( d, d ); if ( r2 > 1600.0 ) continue; f3 += uFire[ i ].w * max( 0.0, 0.25 + 0.75 * dot( n, d / sqrt( r2 ) ) ) / ( 1.2 + r2 ) * ( 1.0 - r2 / 1600.0 ) * ( 0.9 + 0.1 * sin( uTime * 7.0 + float( i ) * 2.0 ) ); } sum += diffuseColor.rgb * uFireCol * f3 * uGlow; } totalEmissiveRadiance += sum; }`).replace('uniform float uTime, uLamp', 'uniform vec3 uFrom; uniform float uTime, uLamp').replace(/uFrom3/g, 'uFrom');
    };
    m.customProgramCacheKey = () => key + (lite ? '-lite' : ''); return m;
  }
  return { U, dress, material: (o = {}) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o }) };
}
