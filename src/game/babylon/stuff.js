// stuff.js — WHAT BABYLON IS MADE OF, reckoned where it is seen, over what Tyre's file knows (../tyre/stuff.js: plaster, plank, cloth,
// the light of fires): bare mud brick with its courses and its layers of reed, brick under a white wash with bitumen along its foot,
// baked brick laid in bitumen, reed mats, and the ground: trodden street, garden, field, mud by the water. No picture.
import * as THREE from 'three';
import { SHEET } from '../city/build.js';
import { createStuff as base } from '../tyre/stuff.js';
import { TURN, WAYS } from './plan.js';
Object.assign(SHEET, { plank: [16, 1, 1], cloth: [17, 1, 1], metal: [19, 1, 1], raw: [22, 1, 1], white: [23, 1, 1], baked: [24, 1, 1], mat: [25, 1, 1], soil: [26, 1, 1] });
export const NEAR_FIRES = 6;
const n = (v) => (Number.isInteger(v) ? v + '.0' : String(v)), WAY = WAYS.map(([w, a, b]) => `wy = min( wy, seg3( q2, vec2( ${n(a[0])}, ${n(a[1])} ), vec2( ${n(b[0])}, ${n(b[1])} ) ) - ${n(w)} );`).join(' ');
const FRAG = `
  if ( vKind > 21.5 ) {
    float near3 = 1.0 - smoothstep( 0.02, 0.09, px3 ), hy = vAt.y; deep3 = 0.0; glow3 = vec3( 0.0 );
    if ( vKind < 24.5 ) {          // brick: q2 is [metres along, metres over its own foot]
      bool baked3 = vKind > 23.5, white3 = vKind > 22.5 && ! baked3; bool lies3 = n3a.y > 0.6; vec2 b = g2 / ( lies3 ? vec2( 0.36 ) : vec2( 0.33, 0.115 ) ); float row = floor( b.y ); b.x += 0.5 * mod( row, 2.0 ); vec2 f = abs( fract( b ) - 0.5 ); float seam = max( smoothstep( 0.44, 0.49, f.x ), smoothstep( lies3 ? 0.44 : 0.36, lies3 ? 0.49 : 0.47, f.y ) ) * near3, own = mix( 0.5, cH( vec2( floor( b.x ), row ) ), 1.0 - smoothstep( 0.04, 0.16, px3 ) );
      float reed = 1.0 - smoothstep( 0.035, 0.06 + px3, abs( fract( g2.y / 1.05 ) - 0.5 ) * 1.05 ), run = mix( cN( vec2( g2.x * 1.3, g2.y * 0.13 ) ), 0.5, smoothstep( 0.3, 1.5, px3 ) ), gul = mix( cN( vec2( g2.x * 0.42 + 3.0, g2.y * 0.045 ) ), 0.5, smoothstep( 1.0, 5.0, px3 ) );
      vec3 mud = tone * ( 0.80 + 0.22 * own + 0.20 * big ) * ( 0.82 + 0.30 * run ) * ( 1.0 - 0.26 * seam ) * ( 1.0 + 0.24 * fine );
      if ( n3a.y > 0.6 ) { mud = tone * ( 0.86 + 0.26 * big + 0.14 * cN( vAt.xz * 1.7 ) + 0.2 * fine ); seam = reed = 0.0; }
      if ( baked3 ) { mud = tone * ( 0.72 + 0.5 * own ) * ( 0.85 + 0.25 * big ); mud = mix( mud, vec3( 0.045, 0.038, 0.034 ), 0.85 * seam ); if ( lies3 ) mud = mix( mud, vec3( 0.46, 0.375, 0.27 ) * ( 0.85 + 0.3 * fine ), smoothstep( 0.38, 0.62, cF( vAt.xz * 0.45 ) + 0.12 * run ) * 0.85 ); if ( hy < 1.2 ) mud *= mix( vec3( 0.42, 0.44, 0.34 ), vec3( 1.0 ), smoothstep( 0.05, 1.1, hy + 0.4 * ( big - 0.5 ) ) ); }
      else if ( white3 ) { float worn = smoothstep( 0.50, 0.66, cF( g2 * 0.21 + 9.0 ) + 0.16 * run + 0.10 * ( 1.0 - smoothstep( 0.6, 3.0, q2.y ) ) ); vec3 lime = vec3( 0.70, 0.665, 0.585 ) * ( 0.82 + 0.22 * big + 0.12 * run + 0.1 * fine ); mud = mix( lime, vec3( 0.40, 0.305, 0.205 ) * ( 0.8 + 0.4 * own ) * ( 1.0 - 0.3 * seam ), worn ); float foot = 1.0 - smoothstep( 0.62, 0.68 + px3, q2.y + 0.05 * run ); mud = mix( mud, vec3( 0.050, 0.043, 0.040 ), foot * 0.92 ); seam *= worn; }
      else { mud = mix( mud, tone * 0.42, reed * 0.55 * ( 0.4 + 0.6 * run ) ); mud *= 1.0 - 0.34 * smoothstep( 0.56, 0.78, gul ); mud = mix( mud, tone * vec3( 1.22, 1.20, 1.16 ), 0.32 * smoothstep( 0.55, 0.72, cF( g2 * 0.071 + 21.0 ) ) ); }
      diffuseColor.rgb = mud; glow3 += mud * vec3( 0.30, 0.235, 0.17 ) * ( 1.0 - n3a.y ) * uBounce; deep3 = 0.7 * seam + 0.5 * run + 0.6 * reed;
    } else if ( vKind < 25.5 ) {   // a mat of split reed: twill
      vec2 b = q2 * 26.0; float s = step( 0.5, fract( ( floor( b.x ) + floor( b.y ) ) * 0.25 ) ); diffuseColor.rgb = tone * ( 0.78 + 0.35 * mix( 0.5, s, near3 ) + 0.2 * big ); deep3 = s * near3 * 0.4;
    } else {                       // the ground: tone is [how lived in, how near water, within the walls]
      float wy = 1e3; ${WAY} float n1 = cF( vAt.xz * 0.31 ), n2 = mix( 0.5, cN( vAt.xz * 7.0 ), 1.0 - smoothstep( 0.05, 0.2, px3 ) ), n4 = mix( 0.5, cN( vAt.xz * 43.0 ), 1.0 - smoothstep( 0.008, 0.03, px3 ) ), wide = cF( vAt.xz * 0.017 );
      vec3 dust = mix( vec3( 0.375, 0.295, 0.205 ), vec3( 0.505, 0.415, 0.30 ), 0.6 * wide + 0.5 * n1 ) * ( 0.84 + 0.2 * n2 + 0.16 * n4 ); { float nr = 1.0 - smoothstep( 0.004, 0.02, px3 ); vec2 st = vAt.xz * 5.3; vec2 si = floor( st ), sf = fract( st ) - 0.5; float sh = cH( si ), sr = length( ( sf - 0.6 * ( vec2( cH( si + 3.1 ), cH( si + 7.9 ) ) - 0.5 ) ) * vec2( 1.0, 1.0 + sh ) ); float peb = smoothstep( 0.10 + 0.08 * sh, 0.06 + 0.06 * sh, sr ) * step( 0.62, sh ) * nr; dust = mix( dust, vec3( 0.34, 0.29, 0.235 ) * ( 0.6 + 0.9 * cH( si + 1.7 ) ), 0.8 * peb ); float straw = smoothstep( 0.93, 0.97, cN( vec2( vAt.x * 9.0 + 3.0 * cN( vAt.xz * 2.0 ), vAt.z * 95.0 ) ) ) * nr; dust = mix( dust, vec3( 0.62, 0.50, 0.28 ), 0.6 * straw ); float feet = cF( vAt.xz * 2.3 ); dust *= 0.86 + 0.28 * smoothstep( 0.35, 0.65, feet ) * nr + 0.14 * ( 1.0 - nr ); dust = mix( dust, dust * vec3( 0.80, 0.78, 0.74 ), smoothstep( 0.52, 0.62, cF( vAt.xz * 0.083 + 5.0 ) ) ); }
      // plots, each with its own crop or none: barley just up, onions, fallow, stubble; little banks between, and runnels
      vec2 pl = q2 / vec2( 58.0, 24.0 ) + vec2( 0.0, 0.31 * floor( q2.x / 58.0 ) ), pi = floor( pl ), pf = ( 0.5 - abs( fract( pl ) - 0.5 ) ) * vec2( 58.0, 24.0 ); float crop = cH( pi + 3.0 ), edge = 1.0 - smoothstep( 0.35, 0.8 + px3, min( pf.x, pf.y ) ), rows = 0.5 + 0.5 * sin( q2.y * ( crop > 0.5 ? 14.0 : 9.0 ) + 1.4 * n1 ); rows = mix( rows, 0.5, smoothstep( 0.05, 0.22, px3 ) );
      vec3 green = mix( vec3( 0.105, 0.155, 0.045 ), vec3( 0.20, 0.235, 0.075 ), cH( pi + 8.0 ) ), field = mix( mix( vec3( 0.265, 0.195, 0.125 ), green, ( crop < 0.55 ? 0.85 : crop < 0.75 ? 0.35 : 0.0 ) * ( 0.35 + 0.65 * rows ) * smoothstep( 0.2, 0.55, n1 + 0.25 * n2 ) ), vec3( 0.43, 0.35, 0.21 ), crop > 0.88 ? 0.7 : 0.0 ) * ( 0.82 + 0.3 * n2 ); field = mix( field, dust * 0.86, edge );
      float till = ( 1.0 - smoothstep( 0.36, 0.50, tone.r + 0.10 * ( n1 - 0.5 ) ) ) * smoothstep( 0.34, 0.46, wide + 0.22 * ( 1.0 - tone.b ) ) * smoothstep( 1.0, 4.0, wy ); vec3 c = mix( dust, field, till );
      float weeds = ( 1.0 - smoothstep( 0.3, 0.55, tone.r ) ) * smoothstep( 0.50, 0.68, n1 + 0.2 * n2 ) * ( 1.0 - till ) * smoothstep( 0.0, 3.0, wy ); c = mix( c, vec3( 0.165, 0.175, 0.075 ) * ( 0.7 + 0.6 * n2 ), 0.55 * weeds );
      float way = 1.0 - smoothstep( - 0.6, 0.9, wy + 1.6 * ( n1 - 0.5 ) ); vec3 trod = vec3( 0.545, 0.46, 0.345 ) * ( 0.78 + 0.24 * n1 + 0.14 * n2 + 0.14 * n4 ); float rut = way * 0.5 * smoothstep( 0.55, 0.7, cN( q2 * vec2( 0.9, 0.9 ) + 4.0 ) ); c = mix( c, trod * ( 1.0 - 0.16 * rut ), way * 0.85 );
      float wetness = 1.0 - smoothstep( 0.25, 1.5, hy + 0.5 * ( n1 - 0.5 ) ); float sedge = smoothstep( 0.45, 1.1, hy ) * ( 1.0 - smoothstep( 2.1, 3.0, hy ) ) * tone.g * smoothstep( 0.40, 0.6, n1 + 0.15 * n2 ); c = mix( c, vec3( 0.135, 0.16, 0.06 ) * ( 0.7 + 0.6 * n2 ), 0.7 * sedge ); c = mix( c, vec3( 0.185, 0.145, 0.10 ) * ( 0.8 + 0.3 * n2 ), wetness );
      diffuseColor.rgb = c; deep3 = - 0.5 * n1 - 0.3 * n2 + till * 0.5 * ( 1.0 - rows );
    }
  }`;
export function createStuff(o) {
  const S = base(o), dress = S.dress; S.U.uBounce = { value: 1 }; return { ...S, dress: (m, { key = 'babylon', head = '', add = '', frag = '', ...r } = {}) => { dress(m, { key, head, add, frag: FRAG + frag, ...r }); const f = m.onBeforeCompile; m.onBeforeCompile = (s, q) => { f(s, q); s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uBounce; float seg3( vec2 p, vec2 a, vec2 b ) { vec2 d = b - a; return length( p - a - d * clamp( dot( p - a, d ) / dot( d, d ), 0.0, 1.0 ) ); }\nvoid main() {'); }; return m; } };
}
void THREE; void TURN;
