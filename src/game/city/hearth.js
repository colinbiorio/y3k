// hearth.js — THE LIGHT OF THE SMALL FIRES people sit at, on whatever stands near (the great bowls' light is reckoned beforehand: light.js).
// Six of them at most, each [a, y, c] in the city's frame and how strong, in candela times the picture's exposure. remet-town.js sets them.
import * as THREE from 'three';

export const FIRES = { uCookFires: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uCookOn: { value: 0 } };
/** Make a stuff take their light. One that has the city's light as well (light.js adopt), whichever came first. */
export function byFire(m) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = function (s, r) {
    before.call(this, s, r); Object.assign(s.uniforms, FIRES); s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec4 uCookFires[6]; uniform float uCookOn;\nvoid main() {').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  #ifdef CITY_FACE
  if ( uCookOn > 0.5 ) { vec3 fireAt = cityOf( ( uCityV2W * vec4( - vViewPosition, 1.0 ) ).xyz ), fireN = cityOf( ( uCityV2W * vec4( normal, 0.0 ) ).xyz ); for ( int i = 0; i < 6; i ++ ) { vec3 to = uCookFires[ i ].xyz - fireAt; float d2 = max( dot( to, to ), 0.12 ); if ( d2 < 200.0 && uCookFires[ i ].w > 0.0 ) reflectedLight.directDiffuse += diffuseColor.rgb * RECIPROCAL_PI * vec3( 1.0, 0.55, 0.21 ) * ( uCookFires[ i ].w / d2 ) * ( 1.0 - d2 / 200.0 ) * max( 0.0, ( dot( fireN, normalize( to ) ) + 0.25 ) / 1.25 ); } }
  #endif`);
  };
  m.customProgramCacheKey = () => key() + '|hearth'; return m;
}
/** How much of it reaches an eye that stands at (a, y, c), for the eye to grow used to. */
export function firelight(a, y, c) { let sum = 0; for (const f of FIRES.uCookFires.value) if (f.w > 0) sum += f.w / Math.max(1.2, (f.x - a) ** 2 + (f.y - y) ** 2 + (f.z - c) ** 2); return FIRES.uCookOn.value ? sum : 0; }
