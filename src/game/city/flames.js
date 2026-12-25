// flames.js: A FIRE IN A BOWL, or many: cards that turn to the eye. `time`, `glow`: uniforms. (Karnak's, stage.js; and Tyre's, ../tyre/)
import * as THREE from 'three';
import { NOISE_GLSL } from './noise.js';

// (`list`: [a, y, c, how large])
export function flames(time, glow, list) {
  const g = new THREE.BufferGeometry(), pos = [], uv = [], seed = [], idx = []; list.forEach(([a, y, c, k = 1], i) => { const b = pos.length / 3; for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { pos.push(a, y - 0.05 * k, c); uv.push(u, v); seed.push(i * 3.7, k); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); });
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 2)); g.setIndex(idx); g.computeBoundingSphere(); g.boundingSphere.radius += 3;
  const m = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true, side: THREE.DoubleSide,
    vertexShader: `attribute vec2 aSeed; varying vec2 vU; varying float vS; varying vec3 vViewPosition;\n#include <fog_pars_vertex>\nvoid main() { vU = uv; vS = aSeed.x; vec4 w = modelMatrix * vec4( position, 1.0 ); vec3 r = normalize( cross( vec3( 0.0, 1.0, 0.0 ), cameraPosition - w.xyz ) ); w.xyz += ( r * uv.x * 0.5 + vec3( 0.0, uv.y * 1.35, 0.0 ) ) * aSeed.y; vec4 mvPosition = viewMatrix * w; vViewPosition = - mvPosition.xyz; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `uniform float uTime; uniform float uGlow; varying vec2 vU; varying float vS; varying vec3 vViewPosition;\n#include <common>\n#include <fog_pars_fragment>\n${NOISE_GLSL}\nvoid main() { float t = uTime * 1.9 + vS; vec2 p = vec2( vU.x * ( 1.0 + 0.6 * vU.y ), vU.y ); p.x += ( cN( vec2( p.y * 3.0 - t * 1.6, vS ) ) - 0.5 ) * 0.9 * p.y; float n = cF( vec2( p.x * 2.6 + vS, p.y * 2.2 - t * 1.5 ) ); float body = 1.0 - smoothstep( 0.0, 0.62 * sqrt( max( 0.0, 1.0 - p.y ) ), abs( p.x ) ); float f = clamp( body * ( 1.25 - p.y ) - ( 1.0 - n ) * ( 0.35 + 0.9 * p.y ) + 0.12, 0.0, 1.0 ); vec3 c = mix( vec3( 1.0, 0.16, 0.02 ), vec3( 1.0, 0.62, 0.22 ), smoothstep( 0.1, 0.7, f ) ) * f * f; gl_FragColor = vec4( c * uGlow, 1.0 );\n#include <fog_fragment>\n#include <colorspace_fragment>\n}` });
  m.uniforms.uTime = time; m.uniforms.uGlow = glow; const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 6; return mesh;
}
