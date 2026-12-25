// figure.js — SCULPTED THINGS, READ AND PAINTED: the statues' and the gods' shapes made beforehand (scripts/city/sculpt.mjs),
// and the stuff they are drawn in. Each corner carries its colour, a second one for stripes, how far along the stripes it
// is, how deep they are cut and how shut in it is; the stripes, the cuts and the grain are drawn between the corners, so
// they stay sharp however few the corners are.
import * as THREE from 'three';
import { NOISE_GLSL } from './around.js';
import { unpackFigures } from './pack.js';

/** What sculpt.mjs packed (pack.js), as { name: { geometry, bones } }. */
export function readFigures(buf) {
  const out = {};
  for (const m of unpackFigures(buf)) {
    const g = new THREE.BufferGeometry(), set = (name, a, n, norm = false) => g.setAttribute(name, new THREE.BufferAttribute(a, n, norm)); g.setIndex(new THREE.BufferAttribute(m.idx, 1)); set('position', m.pos, 3); set('normal', m.nor, 3, true); set('aTint', m.t1, 4, true); set('aTint2', m.t2, 4, true); set('aLine', m.line, 1); set('aCut', m.cut, 2, true);
    if (m.bone) { const si = new Uint8Array(4 * m.n), sw = new Uint8Array(4 * m.n); for (let i = 0; i < m.n; i++) for (let k = 0; k < 4; k++) { si[4 * i + k] = m.bone[8 * i + k]; sw[4 * i + k] = m.bone[8 * i + 4 + k]; } set('skinIndex', si, 4); set('skinWeight', sw, 4, true); }
    g.computeBoundingSphere(); g.computeBoundingBox(); out[m.name] = { geometry: g, bones: m.bones };
  }
  return out;
}

export const FIGURE_VERT = ['attribute vec4 aTint; attribute vec4 aTint2; attribute float aLine; attribute vec2 aCut; varying vec4 vTint; varying vec4 vTint2; varying float vLine; varying vec2 vCut; varying vec3 vFig; flat varying float vKind;', 'vTint = aTint; vTint2 = aTint2; vLine = aLine; vCut = aCut; vFig = position; vKind = aCut.y * 255.0;'];
export const FIGURE_FRAG = `
varying vec4 vTint; varying vec4 vTint2; varying float vLine; varying vec2 vCut; varying vec3 vFig; flat varying float vKind; uniform float uGrain; uniform float uCutDeep;
${NOISE_GLSL}
vec3 figLin( vec3 c ) { return mix( c / 12.92, pow( ( c + 0.055 ) / 1.055, vec3( 2.4 ) ), step( 0.04045, c ) ); }
float figN( vec3 p ) { vec3 w = abs( normalize( cross( dFdx( p ), dFdy( p ) ) + 1.0e-9 ) ); return cF( p.zy ) * w.x + cF( p.xz + 3.1 ) * w.y + cF( p.xy + 7.7 ) * w.z; }
// a line's own height, 0 in the cut to 1 between two: gone where they are too fine to see
float figRidge( float ph ) { return 0.5 - 0.5 * cos( 6.2831853 * ph ); }
`;
export const FIGURE_COLOUR = `
float figW = fwidth( vLine ), figSee = 1.0 - smoothstep( 0.25, 0.75, figW ), figR = figRidge( vLine ), figBand = mix( 0.5, smoothstep( 0.5 - figW * 1.5 - 0.02, 0.5 + figW * 1.5 + 0.02, figR ), figSee );
float figG = figN( vFig * uGrain ), figCut = vCut.x * mix( 0.35, 1.0 - sqrt( figR ), figSee );
diffuseColor.rgb = mix( figLin( vTint.rgb ), figLin( vTint2.rgb ), figBand * vTint2.a ) * ( 0.78 + 0.46 * figG ) * ( 1.0 - 0.5 * figCut );
cityAo = vTint.a * ( 1.0 - 0.35 * figCut ); diffuseColor.rgb *= mix( 0.72, 1.0, vTint.a );`;
export const FIGURE_NORMAL = `#include <normal_fragment_maps>
{ float fh = ( figSee * vCut.x * sqrt( figR ) * 0.5 + 0.06 * figG ) * uCutDeep; vec3 sx = dFdx( - vViewPosition ), sy = dFdy( - vViewPosition ), r1 = cross( sy, normal ), r2 = cross( normal, sx ); float det = dot( sx, r1 ) * faceDirection; normal = normalize( abs( det ) * normal - sign( det ) * ( dFdx( fh ) * r1 + dFdy( fh ) * r2 ) ); }`;
// the stuff: `grain` (how fine the stone's grain is), `deep` (m: how deep the deepest cut is), and three's own numbers
export function figureMaterial({ grain = 9, deep = 0.012, key = '', more = null, ...o } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, envMapIntensity: 0.6, ...o }), U = { uGrain: { value: grain }, uCutDeep: { value: deep } };
  m.onBeforeCompile = (s, r) => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + FIGURE_VERT[0]).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + FIGURE_VERT[1]);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n#ifndef CITY_FACE\nfloat cityAo = 1.0;\n#endif\n' + FIGURE_FRAG).replace('#include <color_fragment>', '#include <color_fragment>\n' + FIGURE_COLOUR).replace('#include <normal_fragment_maps>', FIGURE_NORMAL);
    more?.(s, r);
  };
  m.customProgramCacheKey = () => 'city-figure' + key; m.userData.figure = U; return m;
}
