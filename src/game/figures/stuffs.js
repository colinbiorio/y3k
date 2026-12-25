// stuffs.js — WHAT THE FIGURES ARE MADE OF: skin that the light goes a little way into, eyes that are wet, cloth whose
// threads and pleats are drawn (not a picture of them), hair, glazed plate, and the thread of light that runs through them.
// Everything here is lit by the game's own lights. A surface's fine detail is told in the resting body's own metres, so it
// stays on the body as it moves; it goes out, instead of flickering, when it is too far off to be seen.
import * as THREE from 'three';

const NOISE = `
float fgH( vec3 p ) { p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }
float fgN( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( mix( fgH( i ), fgH( i + vec3( 1, 0, 0 ) ), f.x ), mix( fgH( i + vec3( 0, 1, 0 ) ), fgH( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( fgH( i + vec3( 0, 0, 1 ) ), fgH( i + vec3( 1, 0, 1 ) ), f.x ), mix( fgH( i + vec3( 0, 1, 1 ) ), fgH( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
float fgM( vec3 p ) { const mat3 R = mat3( 0.36, 0.48, -0.80, -0.80, 0.60, 0.0, 0.48, 0.64, 0.60 ); p = R * p; p += 0.55 * ( fgN( p.yzx * 0.9 + 3.0 ) - 0.5 ); return 0.62 * fgN( p ) + 0.38 * fgN( R * p * 2.1 + 7.0 ); }
vec3 fgBump( vec3 n, float h, float face ) { vec3 sx = dFdx( - vViewPosition ), sy = dFdy( - vViewPosition ), r1 = cross( sy, n ), r2 = cross( n, sx ); float det = dot( sx, r1 ) * face; vec3 b = abs( det ) * n - sign( det ) * ( dFdx( h ) * r1 + dFdy( h ) * r2 ); float l = dot( b, b ); return l > 1e-30 ? b / sqrt( l ) : n; }
`;
export const lin = (hex) => new THREE.Color(hex);
// a material of three's with lines of our own put in its two programs
function made(M, key, U, { vp = '', vm = '', fp = '', color = '', rough = '', normal = '', emit = '', wrap = '', spec = '' }) {
  M.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + vp).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vm);
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\n' + fp).replace('#include <normal_pars_fragment>', '#include <normal_pars_fragment>\n' + NOISE).replace('#include <color_fragment>', '#include <color_fragment>\n' + color).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rough).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + normal).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + emit);
    if (wrap) f = f.replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace(/reflectedLight\.directDiffuse \+= irradiance \* BRDF_Lambert\( material\.diffuseColor \);(?=\s*\})/, `{ float fgNL = dot( geometryNormal, directLight.direction ); reflectedLight.directDiffuse += ${wrap} * directLight.color * BRDF_Lambert( material.diffuseColor ); }`));
    f = f.replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= fgShut; reflectedLight.indirectSpecular *= fgShut * fgShut; reflectedLight.directSpecular *= 0.35 + 0.65 * fgShut;' + spec);
    s.fragmentShader = f;
  };
  M.customProgramCacheKey = () => 'figure-' + key; M.userData.figure = U; return M;
}
const std = (lite, o, more) => (lite || !more ? new THREE.MeshStandardMaterial(o) : new THREE.MeshPhysicalMaterial({ ...o, ...more }));

// ---- skin. aSkin: how shut in a corner is, how much of a lip it is, how much blood is near, how much hair is on it
export function skinStuff({ tone, lip, brow, hair, eyes, brows = 1, age = 0, beard = 0, freckle = 0, liner = 0, lite = false }) {
  const U = { uLip: { value: lin(lip) }, uHair: { value: lin(hair) }, uBrow: { value: lin(brow) }, uEye: { value: new THREE.Vector4(...eyes) }, uFace: { value: new THREE.Vector4(brows, age, beard, freckle) }, uLiner: { value: liner } };
  return made(std(lite, { color: tone, roughness: 0.52, metalness: 0 }, { sheen: 0.25, sheenRoughness: 0.55, sheenColor: lin(tone).lerp(lin('#ffffff'), 0.4) }), 'skin', U, {
    vp: 'attribute vec4 aSkin; varying vec4 vSkin; varying vec3 vAt;', vm: 'vSkin = aSkin; vAt = position;',
    fp: 'varying vec4 vSkin; varying vec3 vAt; uniform vec3 uLip; uniform vec3 uHair; uniform vec3 uBrow; uniform vec4 uEye; uniform vec4 uFace; uniform float uLiner;',
    color: `float fgShut = vSkin.x; vec3 fgP = vAt; float fgFine = 1.0 - smoothstep( 0.0006, 0.0035, length( fwidth( fgP ) ) );
    { vec3 c = diffuseColor.rgb; float n = fgN( fgP * 38.0 ), n2 = fgN( fgP * 170.0 );
      c *= 0.93 + 0.14 * n; c = mix( c, c * vec3( 1.10, 0.70, 0.62 ), vSkin.z * ( 0.55 + 0.3 * n2 ) );                                     // blood near the skin
      c *= mix( vec3( 1.0 ), vec3( 0.93, 0.80, 0.76 ), ( 1.0 - fgShut ) * 0.7 );                                             // what light gets into a fold comes out redder
      c *= 1.0 - uFace.w * 0.35 * smoothstep( 0.66, 0.8, fgN( fgP * 420.0 ) ) * vSkin.z * fgFine;
      vec3 q = vec3( abs( fgP.x ) - uEye.x, fgP.y - uEye.y, fgP.z - uEye.z ); float front = smoothstep( -0.05, -0.02, q.z ), k = uEye.w;
      c = mix( c, uLip * ( 0.9 + 0.2 * n2 ), smoothstep( 0.0, 1.0, vSkin.y ) * front * 0.85 );
      float mouth = ( 1.0 - fgShut ) * smoothstep( 0.3, 0.9, vSkin.y ); c *= 1.0 - 0.55 * mouth;
      // years: the fold from the nose to the corner of the mouth, what gathers under an eye, lines over the brow and at the temple, spots
      float yr = smoothstep( 0.4, 1.0, uFace.y ) * front; if ( yr > 0.0 ) { vec2 e = q.xy / k, a0 = vec2( -0.0135, -0.031 ), d0 = vec2( 0.0135, -0.031 ); float t0 = clamp( dot( e - a0, d0 ) / dot( d0, d0 ), 0.0, 1.0 ), wob = 0.0012 * ( n2 - 0.5 );
        float dn = abs( length( e - a0 - d0 * t0 - vec2( 0.0035 * sin( t0 * 3.14 ), 0.0 ) ) + wob ), fold = ( 1.0 - smoothstep( 0.0, 0.0034, dn ) ) * ( 1.0 - 0.6 * t0 );
        float bag = ( 1.0 - smoothstep( 0.0, 0.0022, abs( length( e * vec2( 0.8, 1.0 ) - vec2( 0.0, 0.002 ) ) - 0.0165 + wob ) ) ) * smoothstep( -0.006, -0.012, e.y ) * ( 1.0 - smoothstep( 0.010, 0.018, abs( e.x ) ) );
        float fy = ( e.y - 0.044 - 0.0035 * cos( fgP.x * 70.0 ) + wob * 1.6 ) / 0.0078, fore = ( 1.0 - smoothstep( 0.0, 0.17, abs( fract( fy ) - 0.5 ) ) ) * step( 0.0, fy ) * step( fy, 3.0 ) * ( 1.0 - smoothstep( 0.022, 0.044, abs( fgP.x ) / k ) );
        float cw = atan( e.y, e.x - 0.010 ), crow = ( 1.0 - smoothstep( 0.0, 0.16, abs( fract( cw * 3.2 + 0.5 ) - 0.5 ) ) ) * smoothstep( 0.0175, 0.021, e.x ) * ( 1.0 - smoothstep( 0.026, 0.034, e.x ) ) * ( 1.0 - smoothstep( 0.5, 0.8, abs( cw ) ) );
        c *= mix( vec3( 1.0 ), vec3( 0.70, 0.55, 0.50 ), yr * clamp( fold * 0.75 + bag * 0.5 + fore * 0.42 + crow * 0.45, 0.0, 1.0 ) ); c *= 1.0 - yr * 0.09 * smoothstep( 0.76, 0.95, fgN( fgP * 190.0 ) ); }
      // the brows: hair by hair along an arc
      float bx = q.x / k, arc = 0.0222 + 0.0046 * ( 1.0 - pow( ( bx - 0.004 ) / 0.021, 2.0 ) * ( bx < 0.004 ? 0.38 : 0.92 ) ) - 0.004 * smoothstep( 0.004, 0.025, bx ), by = q.y / k - arc, wd = mix( 0.0042, 0.0016, smoothstep( -0.012, 0.027, bx ) ), b = ( 1.0 - smoothstep( wd * 0.45, wd * 1.25, abs( by ) ) ) * smoothstep( -0.0225, -0.0165, bx ) * ( 1.0 - smoothstep( 0.021, 0.0285, bx ) );
      float hairs = fgN( vec3( bx * 2600.0 + by * 2300.0, by * 420.0 - bx * 260.0, 1.0 ) ); c = mix( c, uBrow, uFace.x * front * b * mix( 0.74, 0.35 + 0.6 * smoothstep( 0.25, 0.6, hairs ), fgFine * 0.6 ) );
      // a line of black at the lashes, drawn out toward the temple, as they wore it
      float ly = q.y / k - 0.0005 - 0.22 * max( 0.0, bx - 0.012 ), ln = ( 1.0 - smoothstep( 0.0006, 0.0014, abs( ly ) ) ) * smoothstep( 0.0135, 0.016, bx ) * ( 1.0 - smoothstep( 0.024, 0.031, bx ) ); c = mix( c, uBrow * 0.35, uLiner * ln * front );
      float scalp = smoothstep( -0.002, 0.0045, vSkin.w + 0.004 * ( fgN( vec3( fgP.x * 420.0, fgP.y * 420.0, fgP.z * 420.0 ) ) - 0.5 ) );
      float jaw = smoothstep( -0.05, -0.066, q.y / k ) * front + front * smoothstep( 0.03, 0.045, bx ) * smoothstep( -0.02, -0.05, q.y / k ), up = ( 1.0 - smoothstep( 0.0, 0.007, abs( q.y / k + 0.057 ) ) ) * ( 1.0 - smoothstep( 0.018, 0.028, bx ) ); c = mix( c, uHair, uFace.z * clamp( jaw + up, 0.0, 1.0 ) * ( 1.0 - vSkin.y ) * ( 0.3 + 0.55 * smoothstep( 0.35, 0.7, fgN( fgP * vec3( 900.0, 500.0, 900.0 ) ) ) ) * smoothstep( -0.17, -0.10, q.y / k ) );
      c = mix( c, uHair * ( 0.8 + 0.5 * n2 ), scalp ); diffuseColor.rgb = c; }`,
    rough: 'roughnessFactor = mix( roughnessFactor, 0.36, vSkin.y * 0.9 ); roughnessFactor = mix( roughnessFactor, 0.8, smoothstep( 0.0, 0.004, vSkin.w ) ); roughnessFactor -= 0.10 * vSkin.z * ( 1.0 - vSkin.y );',
    normal: `{ float pores = fgN( fgP * 1500.0 ) * 0.00004 + fgN( fgP * 620.0 ) * 0.00003; vec3 q = vec3( abs( fgP.x ) - uEye.x, fgP.y - uEye.y, fgP.z - uEye.z ) / uEye.w;
      float ln = uFace.y * ( 0.00055 * ( 1.0 - smoothstep( 0.0, 0.016, abs( q.y - 0.045 ) ) ) * ( 0.5 + 0.5 * sin( ( q.y + 0.0015 * sin( q.x * 90.0 ) ) * 900.0 ) ) + 0.0005 * smoothstep( 0.014, 0.02, q.x ) * ( 1.0 - smoothstep( 0.026, 0.036, q.x ) ) * ( 1.0 - smoothstep( 0.008, 0.02, abs( q.y ) ) ) * ( 0.5 + 0.5 * sin( ( q.y - 0.4 * abs( q.y ) * q.x * 20.0 ) * 1200.0 ) ) );
      normal = fgBump( normal, ( pores + ln ) * fgFine, faceDirection ); }`,
    wrap: 'clamp( ( vec3( fgNL ) + vec3( 0.34, 0.13, 0.08 ) ) / vec3( 1.34, 1.13, 1.08 ), 0.0, 1.0 )',
  });
}
// ---- an eye: white that is shaded by the lid, an iris with depth in it, a pupil, and the wet over all
export function eyeStuff({ iris = '#5a3c22', lite = false }) {
  const U = { uIris: { value: lin(iris) }, uGaze: { value: new THREE.Vector2() }, uWide: { value: 0.43 }, uGlow: { value: new THREE.Color(0, 0, 0) } };
  return made(std(lite, { color: '#ffffff', roughness: 0.06, metalness: 0 }), 'eye', U, {
    vp: 'varying vec3 vE;', vm: 'vE = position;', fp: 'varying vec3 vE; uniform vec3 uIris; uniform vec2 uGaze; uniform float uWide; uniform vec3 uGlow;',
    color: `float fgShut = 1.0; vec3 fgE = normalize( vE ); vec2 fgQ = fgE.xy / max( 0.2, fgE.z ) - uGaze; float fgR = length( fgQ ), fgA = atan( fgQ.y, fgQ.x ), fgI = 1.0 - smoothstep( 0.50, 0.545, fgR ), fgU = 1.0 - smoothstep( uWide * 0.5 - 0.02, uWide * 0.5 + 0.025, fgR );
    { float ray = fgN( vec3( fgA * 9.0, fgR * 5.0, 3.0 ) ) * 0.6 + fgN( vec3( fgA * 26.0, fgR * 3.0, 9.0 ) ) * 0.4; vec3 ir = uIris * ( 0.55 + 1.1 * ray ) * mix( 1.5, 0.45, smoothstep( 0.22, 0.54, fgR ) ); ir *= 1.0 + 0.5 * smoothstep( 0.2, -0.4, fgQ.y );
      vec3 white = vec3( 0.70, 0.66, 0.61 ) * mix( vec3( 1.0 ), vec3( 0.86, 0.56, 0.48 ), smoothstep( 0.8, 1.5, fgR ) * 0.7 );
      diffuseColor.rgb = mix( mix( white, ir, fgI ), vec3( 0.006 ), fgU ); fgShut = mix( 0.35, 1.0, smoothstep( 0.62, 0.05, fgE.y ) ); diffuseColor.rgb *= mix( 0.45, 1.0, fgShut ); }`,
    emit: 'totalEmissiveRadiance += uGlow * ( fgI - fgU );',
  });
}
// ---- cloth. aCloth: metres across and down it, how shut in it is, and where along its pleats it is (one pleat a turn);
// aEdge: metres in from its edge (nothing is drawn past it)
export function clothStuff({ color, second = null, weave = 'linen', pleat = 0, band = 0, bandColor = '#c99a4a', thin = 0, edge = true, side = THREE.FrontSide, lite = false, roughness = 0.88, uneven = 1 }) {
  const wool = weave === 'wool', hide = weave === 'hide', U = { uSecond: { value: lin(second || color) }, uBand: { value: lin(bandColor) }, uCloth: { value: new THREE.Vector4(pleat, band, thin, uneven) }, uKind: { value: hide ? 2 : wool ? 1 : 0 } };
  const m = made(std(lite, { color, roughness, metalness: 0, side, alphaTest: edge ? 0.5 : 0 }, hide ? null : { sheen: wool ? 0.55 : 0.2, sheenRoughness: wool ? 0.5 : 0.35, sheenColor: lin(color).lerp(lin('#ffffff'), 0.35) }), 'cloth', U, {
    vp: 'attribute vec4 aCloth; attribute float aEdge; varying vec4 vCloth; varying float vEdge;', vm: 'vCloth = aCloth; vEdge = aEdge;',
    fp: 'varying vec4 vCloth; varying float vEdge; uniform vec3 uSecond; uniform vec3 uBand; uniform vec4 uCloth; uniform float uKind;',
    color: `float fgShut = vCloth.z; if ( vEdge < 0.0 ) discard; vec2 fgC = vCloth.xy; vec3 fgC3 = vec3( fgC, uKind * 7.0 ); float fgW = length( fwidth( fgC ) ), fgFine = 1.0 - smoothstep( 0.00012, 0.00065, fgW ), fgPw = fwidth( vCloth.w ), fgSee = uCloth.x * ( 1.0 - smoothstep( 0.12, 0.36, fgPw ) );
    float fgPl = 0.5 - 0.5 * cos( 6.2831853 * ( vCloth.w + 0.22 * fgN( vec3( floor( vCloth.w ) * 3.1, fgC.y * 5.0, 2.0 ) ) ) ); float fgBand = uCloth.y > 0.0 ? smoothstep( uCloth.y + 0.0006, uCloth.y - 0.0006, abs( vEdge - uCloth.y * 2.2 ) ) : 0.0;
    vec2 fgT = uKind < 0.5 ? fgC * 1500.0 : vec2( fgC.x + fgC.y * 0.7, fgC.y ) * 620.0; float fgWv = uKind > 1.5 ? fgN( vec3( fgC * 260.0, 4.0 ) ) : ( 0.5 + 0.5 * sin( fgT.x * 3.14159 ) * sin( fgT.y * 3.14159 ) );
    { float slub = fgN( vec3( fgC.x * 26.0, fgC.y * 420.0, 3.0 ) ) * 0.5 + fgN( vec3( fgC.x * 420.0, fgC.y * 22.0, 8.0 ) ) * 0.5, big = fgN( vec3( fgC * 9.0, 5.0 ) ); vec3 c = diffuseColor.rgb;
      c = mix( c, uSecond, smoothstep( 0.45, 0.8, big ) * 0.35 ); c *= 1.0 + uCloth.w * ( ( slub - 0.5 ) * 0.22 + ( big - 0.5 ) * 0.10 ) + fgFine * ( fgWv - 0.5 ) * ( uKind > 1.5 ? 0.25 : 0.3 ); c *= mix( 1.0, 0.62 + 0.42 * fgPl, fgSee ) * mix( 0.6, 1.0, fgShut );
      c = mix( c, uBand * ( 0.8 + 0.3 * slub ), fgBand ); if ( ! gl_FrontFacing ) { c = mix( c, uSecond, 0.5 ) * 0.7; fgShut *= 0.6; } diffuseColor.rgb = c; }`,
    rough: 'roughnessFactor = mix( roughnessFactor, 0.42, fgBand ); if ( uKind > 1.5 ) roughnessFactor -= 0.18 * fgWv;',
    normal: `{ float roll = 0.0022 * ( 1.0 - exp( - max( vEdge, 0.0 ) / 0.0028 ) ), big = fgN( vec3( fgC * vec2( 17.0, 8.0 ), 1.0 ) ) * 0.0045 * uCloth.w; normal = fgBump( normal, fgFine * fgWv * ( uKind < 0.5 ? 0.00016 : 0.00042 ) + fgSee * sqrt( max( fgPl, 0.0 ) ) * 0.0034 + roll + big + 0.0007 * fgBand, faceDirection ); }`,
    wrap: 'mix( vec3( clamp( fgNL, 0.0, 1.0 ) ), vec3( clamp( ( fgNL + 0.45 ) / 1.45, 0.0, 1.0 ) ), 0.35 + 0.4 * uCloth.z )',
    emit: '',
  });
  return m;
}
// ---- hair: every lock lit along its length, its tip a little lighter. aHair: along (0 the root, 1 the tip), which lock, how shut in
export function hairStuff({ color, tip = null, lite = false, rough = 0.46 }) {
  const U = { uTip: { value: lin(tip || color) } };
  return made(std(lite, { color, roughness: rough, metalness: 0, side: THREE.DoubleSide }), 'hair', U, {
    vp: 'attribute vec4 aHair; varying vec4 vHair; attribute vec3 aAlong; varying vec3 vAlong;', vm: 'vHair = aHair; { vec3 al = aAlong;\n#ifdef USE_SKINNING\nal = ( bindMatrixInverse * skinMatrix * bindMatrix * vec4( al, 0.0 ) ).xyz;\n#endif\nvAlong = normalize( ( modelViewMatrix * vec4( al, 0.0 ) ).xyz ); }',
    fp: 'varying vec4 vHair; varying vec3 vAlong; uniform vec3 uTip;',
    color: `float fgShut = vHair.z; float fgS = fgN( vec3( vHair.w * 34.0 + vHair.y * 91.0, vHair.x * 2.0, vHair.y * 17.0 ) ), fgS2 = fgN( vec3( vHair.w * 90.0 + vHair.y * 31.0, vHair.x * 3.0, 5.0 ) ); diffuseColor.rgb = mix( diffuseColor.rgb, uTip, vHair.x * 0.6 ) * ( 0.62 + 0.55 * fgS + 0.25 * fgS2 ) * ( 0.8 + 0.4 * vHair.y ) * mix( 0.35, 1.0, fgShut );`,
    normal: '{ vec3 al = normalize( vAlong ), ac = normalize( cross( al, normal ) ); normal = normalize( normal + ac * ( ( fgS - 0.5 ) * 0.9 + ( fgS2 - 0.5 ) * 0.7 ) + al * ( fgS2 - 0.5 ) * 0.25 ); }',
    spec: '\n{ vec3 al = normalize( vAlong ), v = normalize( vViewPosition );\n#if NUM_DIR_LIGHTS > 0\nvec3 h = normalize( directionalLights[ 0 ].direction + v ); float t = dot( al, h ), t2 = clamp( t + 0.10 + 0.12 * ( fgS2 - 0.5 ), -1.0, 1.0 ), s1 = pow( sqrt( max( 0.0, 1.0 - t2 * t2 ) ), 70.0 ), s2 = pow( sqrt( max( 0.0, 1.0 - t * t ) ), 14.0 ); reflectedLight.directSpecular += directionalLights[ 0 ].color * fgShut * smoothstep( -0.2, 0.5, dot( normal, directionalLights[ 0 ].direction ) ) * ( vec3( 0.05 ) * s1 + ( diffuseColor.rgb * 0.7 + 0.004 ) * s2 );\n#endif\n}',
  });
}
// ---- lashes: a fringe drawn on two thin strips, longest at the outer corner
export function lashStuff({ eyes, color = '#0b0807' }) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.7, side: THREE.DoubleSide, transparent: true, depthWrite: false }), U = { uEye: { value: new THREE.Vector4(...eyes) } };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; uniform vec4 uEye;').replace('#include <color_fragment>', '#include <color_fragment>\n{ vec3 q = vec3( abs( vAt.x ) - uEye.x, vAt.y - uEye.y, vAt.z - uEye.z ) / uEye.w; float up = step( 0.0, q.y ), t = clamp( ( length( q ) - 0.0146 ) / mix( 0.0045, 0.0075, up ), 0.0, 1.0 ), a = ( q.x * 1.0 + q.y * 0.25 ) * 1900.0, h = abs( sin( a + 1.3 * sin( q.x * 900.0 ) ) ), w = fwidth( a ) * 0.6, on = smoothstep( t * 1.02 - 0.12 - w, t * 1.02 + 0.12 + w, h ); diffuseColor.a = on * ( 1.0 - 0.75 * t ) * mix( 0.28, 0.9, up ) * smoothstep( -0.016, -0.006, q.x ); }'); };
  m.customProgramCacheKey = () => 'figure-lash'; return m;
}
// ---- glazed plate: pale, deep, hardly marked, crazed as old glaze is; gold where its edge is
export function plateStuff({ color = '#e9e3d6', lite = false, roughness = 0.24, metalness = 0, crackle = 1 }) {
  return made(std(lite, { color, roughness, metalness }, metalness ? null : { clearcoat: 0.7, clearcoatRoughness: 0.12 }), 'plate' + (metalness ? 'm' : ''), { uCrack: { value: crackle } }, {
    vp: 'varying vec3 vAt;', vm: 'vAt = position;', fp: 'varying vec3 vAt; uniform float uCrack;',
    color: 'float fgShut = 1.0; { float n = fgN( vAt * 55.0 ), f = fgN( vAt * 420.0 ), v = abs( fgN( vAt * 90.0 + 4.0 ) - 0.5 ) * 2.0, near = 1.0 - smoothstep( 0.0004, 0.0022, length( fwidth( vAt ) ) ); diffuseColor.rgb *= 0.92 + 0.12 * n + 0.05 * f; diffuseColor.rgb *= 1.0 - uCrack * near * 0.28 * ( 1.0 - smoothstep( 0.0, 0.035, v ) ); }',
    rough: 'roughnessFactor *= 0.85 + 0.35 * fgN( vAt * 160.0 );',
  });
}
// ---- the thread of light: gold wire by day, its own light when it is dark or when it is moved. It is never drawn thinner
// than a hair on the screen, so it does not break up from far off. aRun: how far along it is; aRound: which way its side lies
// plate cut like cloth (aEdge), its rim turned and gilt: `gold` metres of it
export function shellStuff({ color = '#ece6da', gold = '#d2a24c', rim = 0.003, lite = false, roughness = 0.26, crackle = 1 }) {
  return made(std(lite, { color, roughness, metalness: 0, side: THREE.DoubleSide }, { clearcoat: 0.6, clearcoatRoughness: 0.14 }), 'shell', { uGold: { value: lin(gold) }, uRim: { value: rim }, uCrack: { value: crackle } }, {
    vp: 'attribute vec4 aCloth; attribute float aEdge; varying vec4 vCloth; varying float vEdge; varying vec3 vAt;', vm: 'vCloth = aCloth; vEdge = aEdge; vAt = position;', fp: 'varying vec4 vCloth; varying float vEdge; varying vec3 vAt; uniform vec3 uGold; uniform float uRim; uniform float uCrack;',
    color: 'if ( vEdge < 0.0 ) discard; float fgShut = vCloth.z, fgG = 1.0 - smoothstep( uRim, uRim + 0.0006 + fwidth( vEdge ), vEdge ); { float n = fgN( vAt * 55.0 ), v = abs( fgN( vAt * 90.0 + 4.0 ) - 0.5 ) * 2.0, near = 1.0 - smoothstep( 0.0004, 0.0022, length( fwidth( vAt ) ) ); vec3 c = diffuseColor.rgb * ( 0.9 + 0.14 * n ) * ( 1.0 - uCrack * near * 0.22 * ( 1.0 - smoothstep( 0.0, 0.03, v ) ) ); diffuseColor.rgb = mix( c, uGold, fgG ); if ( ! gl_FrontFacing ) { diffuseColor.rgb *= 0.3; fgShut *= 0.4; } }',
    normal: 'metalnessFactor = mix( metalnessFactor, 1.0, fgG ); normal = fgBump( normal, 0.0030 * ( 1.0 - exp( - vEdge / 0.0030 ) ) - 0.0012 * smoothstep( uRim - 0.0004, uRim + 0.0004, vEdge ) + 0.0012 * smoothstep( uRim + 0.0006, uRim + 0.0022, vEdge ), faceDirection );',
  });
}
// THE HORIZON: the broad collar they wore three thousand years ago, made again as thin crescents of pale glaze, each a
// little higher than the next, edged in gold. vEdge runs from its rim up to the neck; aCloth.x round it.
export function horizonStuff({ color = '#ece6da', gold = '#d2a24c', inlay = '#2c5f6e', wide = 0.1, lite = false }) {
  return made(std(lite, { color, roughness: 0.22, metalness: 0, side: THREE.DoubleSide }, { clearcoat: 0.7, clearcoatRoughness: 0.1 }), 'horizon', { uGold: { value: lin(gold) }, uIn: { value: lin(inlay) }, uWide: { value: wide } }, {
    vp: 'attribute vec4 aCloth; attribute float aEdge; varying vec4 vCloth; varying float vEdge; varying vec3 vAt;', vm: 'vCloth = aCloth; vEdge = aEdge; vAt = position;', fp: 'varying vec4 vCloth; varying float vEdge; varying vec3 vAt; uniform vec3 uGold; uniform vec3 uIn; uniform float uWide;',
    color: `if ( vEdge < 0.0 ) discard; float fgShut = vCloth.z, fgR = vCloth.w * 6.0, fgI = floor( fgR ), fgF = fract( fgR ), fgAw = fwidth( fgR ) + 0.02, fgG = max( 1.0 - smoothstep( 0.16, 0.16 + fgAw, fgF ), 1.0 - smoothstep( 0.0028, 0.0034 + fwidth( vEdge ), vEdge ) );
    { float n = fgN( vAt * 60.0 ), cut = vCloth.x * mix( 260.0, 420.0, fgI / 6.0 ), jo = ( 1.0 - smoothstep( 0.0, 0.09 + fwidth( cut ) * 0.6, 0.5 - abs( fract( cut ) - 0.5 ) ) ) * ( 1.0 - smoothstep( 0.25, 0.6, fwidth( cut ) ) ), v = abs( fgN( vAt * 100.0 + 4.0 ) - 0.5 ) * 2.0, near = 1.0 - smoothstep( 0.0004, 0.0022, length( fwidth( vAt ) ) );
      vec3 c = diffuseColor.rgb * ( 0.90 + 0.12 * n + 0.04 * fgH( vec3( floor( cut ), fgI, 3.0 ) ) ); if ( abs( fgI - 2.0 ) < 0.5 ) c = mix( uIn, uIn * 1.6, fgF * 0.6 ) * ( 0.8 + 0.4 * fgH( vec3( floor( cut ), fgI, 1.0 ) ) ); c *= 1.0 - 0.45 * jo; c *= 1.0 - near * 0.18 * ( 1.0 - smoothstep( 0.0, 0.03, v ) ); diffuseColor.rgb = mix( c, uGold, fgG ); if ( ! gl_FrontFacing ) { diffuseColor.rgb *= 0.3; fgShut *= 0.4; } }`,
    normal: 'metalnessFactor = mix( metalnessFactor, 1.0, fgG ); { float w = uWide / 6.0; normal = fgBump( normal, w * 0.16 * sqrt( max( 0.0, 1.0 - pow( ( fgF - 0.58 ) / 0.43, 2.0 ) ) ) * ( 1.0 - smoothstep( 0.4, 1.0, fwidth( fgR ) ) ) + 0.003 * ( 1.0 - exp( - vEdge / 0.0025 ) ), faceDirection ); }',
  });
}
export function threadStuff({ color = '#ffcf7a', lite = false }) {
  const U = { uGlow: { value: 0.5 }, uBeat: { value: 0 }, uCol: { value: lin(color) }, uPix: { value: 0.0016 } };
  return made(std(lite, { color: '#d9a34a', roughness: 0.28, metalness: 1 }), 'thread', U, {
    vp: 'attribute vec2 aRun; varying vec2 vRun; uniform float uPix;', vm: 'vRun = aRun; { float far = - ( modelViewMatrix * vec4( transformed, 1.0 ) ).z; transformed += normal * max( 0.0, far * uPix * 0.45 - aRun.y ); }',
    fp: 'varying vec2 vRun; uniform float uGlow; uniform float uBeat; uniform vec3 uCol;', color: 'float fgShut = 1.0;',
    emit: '{ float w = 0.5 + 0.5 * sin( vRun.x * 7.0 - uBeat ), p = pow( w, 6.0 ); totalEmissiveRadiance += uCol * uGlow * ( 0.55 + 1.9 * p ); }',
  });
}

// ---- the shell of one who wears their bones outside: a green the light goes a little way into, another colour where it
// turns away from the eye, pits as fine as a pore, and at each end of a piece (uv.y 0 and 1) a darker, thinner rim
export function chitinStuff({ color, second, joint = 1, lite = false, roughness = 0.36, grain = 1 }) {
  return made(std(lite, { color, roughness, metalness: 0.05 }, { clearcoat: 0.55, clearcoatRoughness: 0.22 }), 'chitin', { uSecond: { value: lin(second) }, uJoint: { value: new THREE.Vector2(joint, grain) } }, {
    vp: 'varying vec3 vAt; varying vec2 vLong;', vm: 'vAt = position; vLong = uv;', fp: 'varying vec3 vAt; varying vec2 vLong; uniform vec3 uSecond; uniform vec2 uJoint;',
    color: `float fgShut = 1.0, fgFar = 1.0 - smoothstep( 0.0003, 0.0016, length( fwidth( vAt ) ) ), fgF = pow( 1.0 - clamp( dot( normalize( vNormal ), normalize( vViewPosition ) ), 0.0, 1.0 ), 2.2 ), fgPit = fgM( vAt * 520.0 ), fgEnd = min( vLong.y, 1.0 - vLong.y );
    { float big = fgM( vAt * 26.0 ), mid = fgN( vAt * vec3( 190.0, 40.0, 190.0 ) ); vec3 c = diffuseColor.rgb * ( 0.84 + 0.30 * big ) * ( 0.93 + 0.14 * mid ); c = mix( c, uSecond, 0.55 * fgF + 0.25 * smoothstep( 0.55, 0.75, big ) ); c *= 1.0 - fgFar * 0.22 * smoothstep( 0.62, 0.85, fgPit ); c *= 1.0 - 0.20 * smoothstep( 0.52, 0.66, fgM( vAt * vec3( 60.0, 34.0, 60.0 ) + 9.0 ) ); c = mix( c, c * 1.5 + 0.02, fgFar * smoothstep( 0.72, 0.80, fgM( vAt * 210.0 + 3.0 ) ) * 0.5 ); float e = uJoint.x * ( 1.0 - smoothstep( 0.0, 0.10, fgEnd ) ); c = mix( c, c * vec3( 0.42, 0.40, 0.38 ), 0.75 * e ); diffuseColor.rgb = c; fgShut = 1.0 - 0.35 * e; }`,
    rough: 'roughnessFactor *= 0.8 + 0.5 * fgPit;', normal: 'normal = fgBump( normal, - fgFar * 0.00007 * uJoint.y * smoothstep( 0.55, 0.85, fgPit ), faceDirection );',
    wrap: 'clamp( ( vec3( fgNL ) + vec3( 0.22, 0.30, 0.16 ) ) / vec3( 1.22, 1.30, 1.16 ), 0.0, 1.0 )',
  });
}
// ---- an eye of ten thousand: whoever looks at it finds a dark point looking back, wherever they stand (it is only the
// few facets that look straight at them); fine lines of facets round it, and light held deep in it
export function facetStuff({ color, glow, lite = false }) {
  return made(std(lite, { color, roughness: 0.12, metalness: 0 }, { clearcoat: 1, clearcoatRoughness: 0.05 }), 'facet', { uGlow: { value: lin(glow) }, uLid: { value: 0 } }, {
    vp: 'varying vec3 vAt;', vm: 'vAt = position;', fp: 'varying vec3 vAt; uniform vec3 uGlow; uniform float uLid;',
    color: `float fgShut = 1.0; { float d = clamp( dot( normalize( vNormal ), normalize( vViewPosition ) ), 0.0, 1.0 ), far = 1.0 - smoothstep( 0.0001, 0.0006, length( fwidth( vAt ) ) ), hexs = sin( vAt.y * 2600.0 ) * sin( vAt.x * 1500.0 + vAt.y * 1500.0 ) * sin( vAt.z * 2600.0 ), band = 0.5 + 0.5 * sin( vAt.x * 210.0 + vAt.y * 60.0 );
      vec3 c = mix( diffuseColor.rgb * 0.45, mix( diffuseColor.rgb, uGlow, 0.45 ), smoothstep( 0.1, 0.95, d ) ); c *= 0.9 + 0.16 * band + far * 0.35 * hexs; float pt = smoothstep( 0.965, 0.990, d ) + 0.35 * smoothstep( 0.86, 0.93, d ) * smoothstep( 0.03, 0.0, abs( fract( d * 14.0 ) - 0.5 ) - 0.2 ); diffuseColor.rgb = mix( c, vec3( 0.012, 0.012, 0.016 ), clamp( pt, 0.0, 1.0 ) ); }`,
    emit: '{ float d = clamp( dot( normalize( vNormal ), normalize( vViewPosition ) ), 0.0, 1.0 ); totalEmissiveRadiance += uGlow * 0.10 * smoothstep( 0.3, 0.9, d ) * ( 1.0 - smoothstep( 0.95, 0.985, d ) ); }',
  });
}
// ---- a wing: as a leaf is (a midrib, veins that leave it, a net between them), or a clear one that opens like a fan
export function wingStuff({ color, second, vein, clear = false, lite = false, long = 1, wide = 0.1, mid = 0 }) {
  const U = { uSecond: { value: lin(second) }, uVein: { value: lin(vein) }, uSize: { value: new THREE.Vector4(long, wide, mid, clear ? 1 : 0) }, uOpen: { value: 1 } };
  return made(std(lite, { color, roughness: clear ? 0.16 : 0.42, metalness: 0, side: THREE.DoubleSide, transparent: clear, depthWrite: !clear }, clear ? null : { clearcoat: 0.35, clearcoatRoughness: 0.3 }), clear ? 'wingc' : 'wing', U, {
    vp: 'varying vec3 vAt; varying vec2 vLong; uniform float uOpen; uniform vec4 uSize;', vm: clear ? 'vAt = position; vLong = uv; { float r = uv.y * uSize.x * ( 1.0 - 0.10 * uv.x * uv.x + 0.02 * sin( uv.x * 40.0 ) ), a = uv.x * uSize.y * uOpen; transformed = vec3( uSize.z * sin( a ) * r, - cos( a ) * r, 0.010 * uv.y * sin( uv.x * 75.4 ) * ( 1.3 - uOpen ) - 0.05 * uv.y * uv.y * uv.x ); }' : 'vAt = position; vLong = uv;',
    fp: 'varying vec3 vAt; varying vec2 vLong; uniform vec3 uSecond; uniform vec3 uVein; uniform vec4 uSize;',
    color: clear ? `float fgShut = 1.0; { float k = vLong.x * 12.0, r = vLong.y, wv = fwidth( k ) + 0.012 / max( r, 0.12 ), v1 = 1.0 - smoothstep( wv * 0.5, wv * 1.5, abs( fract( k ) - 0.5 ) ), c2 = r * ( 14.0 + 4.0 * fgH( vec3( floor( k + 0.5 ), 1.0, 2.0 ) ) ) + fgH( vec3( floor( k + 0.5 ), 7.0, 2.0 ) ), v2 = 1.0 - smoothstep( 0.04, 0.10 + fwidth( c2 ), abs( fract( c2 ) - 0.5 ) ), f = 1.0 - abs( dot( normalize( vNormal ), normalize( vViewPosition ) ) ), eye = length( vec2( ( vLong.x - 0.42 ) * 1.5, ( r - 0.68 ) * 1.0 ) );
      vec3 film = 0.5 + 0.5 * cos( 6.2831 * ( f * 1.2 + r * 0.9 + vec3( 0.0, 0.33, 0.67 ) ) ), c = mix( mix( diffuseColor.rgb, uSecond, r ), film, 0.28 ); float vs = max( v1, v2 * 0.7 ), a = 0.30 + 0.25 * f; c = mix( c, uVein, vs ); a = mix( a, 0.9, vs ); float ring = smoothstep( 0.115, 0.105, eye ), core = smoothstep( 0.070, 0.060, eye ), pt = smoothstep( 0.022, 0.014, eye ); c = mix( c, uVein, ring * 0.9 ); c = mix( c, vec3( 0.03, 0.03, 0.06 ), core ); c = mix( c, vec3( 0.95, 0.88, 0.7 ), pt ); a = max( a, 0.85 * ring ); diffuseColor = vec4( c, a * smoothstep( 1.0, 0.985, r ) ); }`
    : `float fgShut = 1.0; float fgV; { float x = ( vAt.x - uSize.z ) / uSize.y, y = - vAt.y / uSize.x, q = y * 15.0 - abs( x ) * 5.0, w = fwidth( q ), s = 1.0 - smoothstep( 0.05, 0.12 + w, abs( fract( q ) - 0.5 ) ), n = fgN( vec3( x * 34.0, y * 170.0, 2.0 ) ), net = 1.0 - smoothstep( 0.02, 0.10, abs( n - 0.5 ) ), rib = 1.0 - smoothstep( 0.03, 0.06, abs( x + 0.25 ) ); s *= 1.0 - smoothstep( 0.3, 0.8, w ); fgV = max( rib, s * 0.8 );
      float f = pow( 1.0 - abs( dot( normalize( vNormal ), normalize( vViewPosition ) ) ), 2.0 ); vec3 c = mix( diffuseColor.rgb, uSecond, 0.35 * f + 0.35 * smoothstep( 0.5, 1.0, abs( x ) ) ) * ( 0.88 + 0.2 * fgN( vec3( x * 5.0, y * 16.0, 1.0 ) ) ); c = mix( c, uVein, 0.55 * fgV + 0.16 * net * ( 1.0 - smoothstep( 0.4, 1.0, w ) ) ); diffuseColor.rgb = c; }`,
    normal: clear ? '' : 'normal = fgBump( normal, 0.0006 * fgV, faceDirection );', wrap: 'mix( vec3( clamp( fgNL, 0.0, 1.0 ) ), vec3( abs( fgNL ) ), 0.45 )',
  });
}

// ---- the skin of one from the sea: wet, mottled, and never still: thousands of small sacks of colour that open and shut
// in slow waves (uT). `arm`: laid along an arm that is made anew every frame, told by aArm where on it a corner is (round,
// along in suckers, along in metres, how thick), with two rows of cups down the side that holds
export function seaStuff({ color, second, arm = false, thin = false, lite = false }) {
  return made(std(lite, { color, roughness: 0.34, metalness: 0, side: thin ? THREE.DoubleSide : THREE.FrontSide }, { clearcoat: 0.6, clearcoatRoughness: 0.25 }), arm ? 'seaarm' : 'sea', { uSecond: { value: lin(second) }, uT: { value: 0 }, uMood: { value: 0 } }, {
    vp: 'varying vec3 vAt; varying vec4 vArm;' + (arm ? ' attribute vec4 aArm;' : ''), vm: arm ? 'vArm = aArm; { float a = aArm.x * 6.2831853; vAt = vec3( cos( a ) * aArm.w, aArm.z, sin( a ) * aArm.w ); }' : 'vAt = position; vArm = vec4( 0.0 );',
    fp: 'varying vec3 vAt; varying vec4 vArm; uniform vec3 uSecond; uniform float uT; uniform float uMood;',
    color: `float fgShut = 1.0, fgLump = 0.0, fgCup = 0.0, fgRing = 0.0; { float fine = 1.0 - smoothstep( 0.0005, 0.0024, length( fwidth( vAt ) ) ), big = fgM( vAt * 19.0 ), mid = fgM( vAt * 62.0 + 5.0 ), w = 0.5 + 0.5 * sin( uT * 0.7 + vAt.y * 9.0 + big * 5.0 ), sack = fgM( vAt * 330.0 ), f = pow( 1.0 - clamp( dot( normalize( vNormal ), normalize( vViewPosition ) ), 0.0, 1.0 ), 2.0 );
      vec3 c = diffuseColor.rgb * ( 0.62 + 0.62 * big ) * ( 0.80 + 0.36 * mid ); c = mix( c, mix( diffuseColor.rgb, uSecond, 0.42 ), smoothstep( 0.50, 0.78, mid ) * 0.70 + 0.30 * f ); c *= 1.0 - fine * 0.40 * smoothstep( 0.56 - 0.12 * w - 0.08 * uMood, 0.72 - 0.08 * w, sack ); fgLump = fine * ( 0.0005 * smoothstep( 0.55, 0.9, fgM( vAt * 150.0 ) ) + 0.00025 * sack );
      ${arm ? `vec2 q = vec2( vArm.x * 4.0, vArm.y ), a = vec2( q.x - 0.70, fract( q.y ) - 0.25 ), b = vec2( q.x - 1.30, fract( q.y ) - 0.75 ); a.y -= floor( a.y + 0.5 ); b.y -= floor( b.y + 0.5 ); float d = min( length( a ), length( b ) ) / 0.235, aw = fwidth( d ) + 0.02, near = ( 1.0 - smoothstep( 0.35, 0.9, aw ) ) * smoothstep( 0.0020, 0.0055, vArm.w ); float under = smoothstep( 0.95, 0.35, abs( q.x - 1.0 ) ); c = mix( c, mix( diffuseColor.rgb, uSecond, 0.72 ) * 0.92, 0.75 * under );
      fgRing = near * smoothstep( 1.0 + aw, 1.0 - aw, d ) * smoothstep( 0.42 - aw, 0.55 + aw, d ); fgCup = near * smoothstep( 0.55 + aw, 0.42 - aw, d ); c = mix( c, uSecond * 0.95, 0.75 * fgRing ); c *= 1.0 - 0.62 * fgCup; fgShut *= 1.0 - 0.5 * fgCup; fgLump = fgLump * ( 1.0 - under ) + 0.10 * vArm.w * ( fgRing - 0.8 * fgCup );` : ''} diffuseColor.rgb = c; }`,
    normal: 'normal = fgBump( normal, fgLump, faceDirection );', emit: arm ? 'totalEmissiveRadiance += uSecond * 0.16 * fgRing;' : '',
    wrap: 'clamp( ( vec3( fgNL ) + vec3( 0.30, 0.26, 0.24 ) ) / vec3( 1.30, 1.26, 1.24 ), 0.0, 1.0 )',
  });
}
// ---- an eye of the sea: gold leaf, and a long dark slit that stays level and widens in the dark; uShut closes it (its own skin)
export function slitStuff({ color = '#d9b45a', second = '#7a4a1c', lid = '#1e7d85', lite = false }) {
  return made(std(lite, { color, roughness: 0.05, metalness: 0 }, { clearcoat: 1, clearcoatRoughness: 0.03 }), 'slit', { uIris: { value: lin(second) }, uLid: { value: lin(lid) }, uGaze: { value: new THREE.Vector2() }, uShut: { value: 0 }, uWide: { value: 0.5 } }, {
    vp: 'varying vec3 vE;', vm: 'vE = normalize( position );', fp: 'varying vec3 vE; uniform vec3 uIris; uniform vec3 uLid; uniform vec2 uGaze; uniform float uShut; uniform float uWide;',
    color: `float fgShut = 1.0, fgOver; { vec2 q = vE.xy / max( 0.25, vE.z ) - uGaze; float r = length( q ), a = atan( q.y, q.x ), leaf = fgN( vec3( a * 7.0, r * 9.0, 2.0 ) ) * 0.5 + fgN( vec3( a * 24.0, r * 16.0, 6.0 ) ) * 0.5; vec3 c = mix( diffuseColor.rgb * 1.15, uIris, smoothstep( 0.35, 1.0, r ) ) * ( 0.55 + 0.9 * leaf );
      float bend = 0.035 * cos( q.x * 5.0 ), h = mix( 0.12, 0.30, uWide ) * sqrt( max( 0.0, 1.0 - pow( q.x / 0.62, 2.0 ) ) ), aw = fwidth( q.y ) + 0.012, slit = smoothstep( h + aw, h - aw, abs( q.y + bend ) ) * step( abs( q.x ), 0.62 ); c = mix( c, vec3( 0.95, 0.85, 0.6 ), 0.45 * smoothstep( 0.10, 0.0, abs( abs( q.y + bend ) - h - 0.03 ) ) * step( abs( q.x ), 0.66 ) * ( 1.0 - slit ) ); c = mix( c, vec3( 0.008, 0.008, 0.014 ), slit );
      float g = mix( 1.02, -0.02, uShut ), l = abs( vE.y * 1.1 + 0.05 ); fgOver = smoothstep( g - 0.02, g + 0.02, l ); diffuseColor.rgb = mix( c, uLid * ( 0.7 + 0.5 * fgN( vE * 9.0 ) ), fgOver ); fgShut = mix( smoothstep( 1.15, 0.2, vE.y ), 1.0, fgOver ) * 0.6 + 0.4; }`,
    rough: 'roughnessFactor = mix( roughnessFactor, 0.4, fgOver );',
  });
}
// ---- glass worn: hardly there, but for its edge and the sky in it
export function glassStuff({ color = '#dff4ff', lite = false }) {
  const m = made(new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.16, roughness: 0.03, metalness: 0, depthWrite: false, side: THREE.DoubleSide }), 'glass', {}, { color: 'float fgShut = 1.0; float fgF = pow( 1.0 - abs( dot( normalize( vNormal ), normalize( vViewPosition ) ) ), 2.5 ); diffuseColor.a = mix( 0.10, 0.80, fgF ); vec3 fgFilm = 0.5 + 0.5 * cos( 6.2831 * ( fgF * 1.1 + vec3( 0.0, 0.33, 0.67 ) ) ); diffuseColor.rgb = mix( diffuseColor.rgb, fgFilm, 0.22 );' }); return m;
}
