// water.js — THE CITY'S WATER: the Nile before the landing and the sacred lake, one surface, and what moves it: the wind; a ring
// from wherever something touched it (`drop`); and Geru, who draws a wake after him, lies in small ripples when he is still, and makes
// it dance when he hums (geru.js, geru-life.js). Only its slope is reckoned, never its shape: the plane it is drawn on stays flat.
import * as THREE from 'three';
import { AXIS } from './land.js';
import { NOISE_GLSL } from './noise.js';

const DROPS = 12, c0 = Math.cos(AXIS).toFixed(6), s0 = Math.sin(AXIS).toFixed(6);
export function createWater(time, dress = () => {}) {
  const drops = Array.from({ length: DROPS }, () => new THREE.Vector4(0, 0, -99, 0)), U = { uTime: time, uDrop: { value: drops }, uHim: { value: new THREE.Vector4(0, 1e6, 0, 1) }, uHow: { value: new THREE.Vector4() }, uGold: { value: 0 } }; let next = 0;
  return {
    U, material: () => waterMaterial(U, dress),
    /** Something touched it, at a place of the city's frame: how hard, 0 to 1. */
    drop(a, c, hard) { drops[next].set(a, c, time.value, Math.min(1, hard)); next = (next + 1) % DROPS; },
    /** Where Geru is in it and how: his place and way, how fast he goes, how his way bends (one over its radius, m), how much of him is out, and his hum. */
    him(a, c, yaw, v, bend, out, hum) { U.uHim.value.set(a, c, Math.sin(yaw), Math.cos(yaw)); U.uHow.value.set(v, bend, out, hum); },
  };
}
function waterMaterial(U, dress) {
  const m = new THREE.MeshStandardMaterial({ color: 0x1a241a, roughness: 0.09, metalness: 0, envMapIntensity: 1 });
  m.onBeforeCompile = (s) => {
    dress(s); Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCityAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCityAt = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vCityAt; uniform float uTime; uniform vec4 uDrop[ ${DROPS} ]; uniform vec4 uHim; uniform vec4 uHow; uniform float uGold;
${NOISE_GLSL}
float cWave( vec2 p ) { float t = uTime; return cN( p * 0.35 + vec2( 0.05, 0.22 ) * t ) * 0.075 + cN( p * vec2( 1.3, 0.9 ) + vec2( 0.2, 0.5 ) * t ) * 0.024 + cN( p * 3.7 + vec2( -0.4, 0.9 ) * t ) * 0.007; }
float cRings( vec2 p ) { float h = 0.0; for ( int i = 0; i < ${DROPS}; i ++ ) { float age = uTime - uDrop[ i ].z; if ( age < 0.0 || age > 5.0 ) continue; float r = distance( p, uDrop[ i ].xy ), q = r - 0.9 * age; if ( abs( q ) > 1.2 ) continue; h += uDrop[ i ].w * exp( - q * q * 6.0 ) * cos( q * 12.0 ) * exp( - age * 0.8 ) / sqrt( 1.0 + 2.0 * r ); } return 0.075 * h; }
float cHim( vec2 p ) {
  vec2 d = p - uHim.xy; float z = dot( d, uHim.zw ), x = d.x * uHim.w - d.y * uHim.z - 0.5 * uHow.y * z * z, ax = abs( x ), b = 2.4 - z, fast = min( 1.0, uHow.x / 4.0 ), h = 0.0;
  if ( b > 0.0 ) { float arm = ax - 0.16 - 0.34 * b, wide = 0.26 + 0.085 * b; h += fast * 0.085 * exp( - arm * arm / ( wide * wide ) ) * cos( 4.4 * ( ax - 0.70 * b ) + 0.5 * cN( p * 0.7 ) ) * smoothstep( 0.0, 0.9, b ) * exp( - b * 0.085 ); h += fast * 0.05 * exp( - pow( ( ax - 0.24 - 0.10 * b ) / 0.16, 2.0 ) ) * exp( - b * 0.5 ) * smoothstep( 0.0, 1.1, b ); h += fast * 0.020 * cos( b * 2.3 - 0.4 ) * exp( - pow( ax / ( 0.3 + 0.34 * b ), 2.0 ) ) * smoothstep( 4.0, 7.0, b ) * exp( - b * 0.06 ); }
  float near = max( 0.0, length( vec2( x, z - clamp( z, -3.0, 2.3 ) ) ) - 0.25 ); h += uHow.z * 0.0045 * sin( near * 15.0 - uTime * 2.2 ) * exp( - near * 1.7 );
  return h + uHow.w * 0.010 * sin( x * 41.0 + 0.6 * sin( z * 9.0 ) ) * sin( z * 37.0 ) * exp( - near * 1.1 ) * ( 0.6 + 0.4 * sin( uTime * 31.0 ) ); }`)
      .replace('#include <normal_fragment_maps>', `
      { vec2 p = vCityAt.xz; vec2 ex = vec2( 0.08, 0.0 ); float far = 1.0 / ( 1.0 + dot( vViewPosition, vViewPosition ) * 2.0e-5 ), h0 = cWave( p ); vec2 g = vec2( cWave( p + ex.xy ), cWave( p + ex.yx ) ) - h0;
        if ( far > 0.8 ) { float r0 = cRings( p ); g += vec2( cRings( p + ex.xy ), cRings( p + ex.yx ) ) - r0; vec2 d = p - uHim.xy; if ( uHow.z + uHow.x > 0.01 && dot( d, d ) < 2500.0 ) { float k0 = cHim( p ); g += ( vec2( cHim( p + ex.xy ), cHim( p + ex.yx ) ) - k0 ) * smoothstep( 2500.0, 1600.0, dot( d, d ) ); } }
        g *= far / ex.x; vec3 wn = normalize( vec3( - g.x, 1.0, - g.y ) ); vec3 ww = vec3( wn.x * ${c0} - wn.z * ${s0}, wn.y, wn.x * ${s0} + wn.z * ${c0} ); normal = normalize( ( viewMatrix * vec4( ww, 0.0 ) ).xyz ); cityGold = wn; }`)
      // the light of the gold on his neck, on the water round him at night: a pool of it, broken by the waves
      .replace('#include <map_fragment>', '#include <map_fragment>\nvec3 cityGold = vec3( 0.0, 1.0, 0.0 );').replace('#include <lights_fragment_begin>', `if ( uGold > 0.0 ) { vec2 d = vCityAt.xz - uHim.xy - uHim.zw * 1.45; float r2 = dot( d, d ); if ( r2 < 400.0 ) totalEmissiveRadiance += uGold * vec3( 1.0, 0.40, 0.09 ) * max( 0.10, 0.55 - 7.0 * dot( cityGold.xz, d ) / ( 0.4 + sqrt( r2 ) ) ) * ( 0.10 * exp( - r2 * 0.5 ) + 0.030 / ( 1.0 + r2 * 0.6 ) ) * smoothstep( 400.0, 200.0, r2 ); }
#include <lights_fragment_begin>`);
  }; m.customProgramCacheKey = () => 'city-water'; return m;
}
