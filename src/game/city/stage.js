// stage.js — KARNAK, DRAWN: plan.js's city in three.js, under the sky that stood over it (../sky.js, at the world clock's
// own year), lit by light.js. It stands where the void and the island stand (view.js asks the same of all three). The
// lights keep their names: pale is the early afternoon, when the Sun rakes the painted front; dusk is a quarter of an hour
// before it goes down behind the western hills; night is full dark, with whatever Moon there is, and fires.
import * as THREE from 'three';
import { DROPS, createDrops } from '../rings.js';
import { clock, ERA } from '../solar/clock.js';
import { CITY, AXIS, RIVER, HALL, columns, kings, fires, toCity, toWorld, underRoof, lineTo } from './plan.js';
import { build, columnKit, kingBase } from './stone.js';
import { createStatues } from './statues.js';
import { houses, palmKit, palms, boatKit, staffs, hills, ground, NOISE_GLSL } from './around.js';
import { adopt, createShades, createFill, rest, SHARED, LAYER, STEPS } from './light.js';
import { loadSheets, blankSheets, loadLight } from './maps.js';
import { createGods } from './gods.js';

// the hour (UTC) each named light begins at; time runs on from there
export const HOURS = { pale: 13.1, dusk: 14.72, night: 18.6 };
export const instantOf = (name, now = Date.now()) => { const d = new Date(now), h = HOURS[name] ?? HOURS.pale; return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - ERA + h * 3600000; };
const DUST = 4.5e-4;                                      // what a metre of the hall's air gives back of the Sun's light that crosses it
const FIRE = 420;                                       // candela, a bowl of burning fat and wood

const PAINT_PARS = `
uniform highp sampler2DArray uSheets; uniform highp sampler2DArray uRelief; varying vec2 vPaint; flat varying float vSheet; varying vec3 vCityAt;
${NOISE_GLSL}
vec4 cityStars( vec2 p ) {
  vec2 q = p / 0.62, f = fract( q ) - 0.5; float w = max( length( fwidth( q ) ), 1.0e-4 ), r = length( f ), a = atan( f.x, f.y ), k = abs( mod( a + 0.62832, 1.25664 ) - 0.62832 );
  float arm = r * sin( k ) - 0.085 * ( 1.0 - r / 0.44 ), in5 = ( 1.0 - smoothstep( - w * 0.5, w * 0.5, arm ) ) * ( 1.0 - smoothstep( 0.44 - w, 0.44, r ) ), dot5 = 1.0 - smoothstep( 0.06 - w * 0.5, 0.06 + w * 0.5, r );
  in5 = mix( in5, 0.17, smoothstep( 0.35, 1.1, w ) );
  vec3 c = mix( vec3( 0.022, 0.075, 0.26 ) * ( 0.8 + 0.4 * cN( p * 1.3 ) ), vec3( 0.62, 0.38, 0.06 ), in5 ); return vec4( mix( c, vec3( 0.35, 0.06, 0.03 ), dot5 * ( 1.0 - smoothstep( 0.2, 0.5, w ) ) ), 1.0 );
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
      vec3 sheet3 = vec3( vPaint, vSheet + 0.001 ), paint3 = texture( uSheets, sheet3 ).rgb; float cut0 = texture( uRelief, sheet3 ).r;
      vec4 star4 = cityStars( vCityAt.xz );
      diffuseColor.rgb = vColor.r < -0.5 ? star4.rgb : paint3 * vColor.rgb * ( 0.93 + 0.14 * cN( vCityAt.xz * 0.23 + vCityAt.y * 0.31 ) ) * mix( 0.62, 1.0, smoothstep( 0.35, 0.78, cut0 ) );`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if ( vColor.r > -0.5 ) {
        vec2 px = dFdx( vPaint ), py = dFdy( vPaint ); float hx = texture( uRelief, vec3( vPaint + px, sheet3.z ) ).r - cut0, hy = texture( uRelief, vec3( vPaint + py, sheet3.z ) ).r - cut0;
        vec3 sx = dFdx( - vViewPosition ), sy = dFdy( - vViewPosition ), r1 = cross( sy, normal ), r2 = cross( normal, sx ); float det = dot( sx, r1 ) * faceDirection;
        vec3 grad = sign( det ) * ( hx * r1 + hy * r2 ) * 0.05; normal = normalize( abs( det ) * normal - grad );
      }`);
    if (!s.vertexShader.includes('uv')) s.vertexShader = s.vertexShader;
  };
  m.defines = { USE_UV: '' };
  m.customProgramCacheKey = () => 'city-paint';
  adopt(m, 'nonPerturbedNormal');
  return m;
}
function groundMaterial() {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCityAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCityAt = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCityAt;\n' + NOISE_GLSL).replace('#include <color_fragment>', `
      vec2 g = vCityAt.xz; float n0 = cF( g * 0.05 ), n1 = cF( g * 0.9 ), n2 = cN( g * 9.0 );
      vec3 dust = mix( vec3( 0.47, 0.355, 0.225 ), vec3( 0.60, 0.48, 0.32 ), n0 + 0.35 * n1 ) * ( 0.88 + 0.16 * n2 );
      // fields: strips of green wheat and turned earth, their ditches between
      vec2 f = vec2( g.x * 0.94 - g.y * 0.34, g.x * 0.34 + g.y * 0.94 ) / vec2( 74.0, 31.0 ), id = floor( f + vec2( 0.0, 0.37 * floor( f.x ) ) ), in2 = abs( fract( f + vec2( 0.0, 0.37 * floor( f.x ) ) ) - 0.5 );
      float kind = cH( id + 3.7 ); vec3 crop = kind < 0.62 ? mix( vec3( 0.075, 0.155, 0.03 ), vec3( 0.13, 0.22, 0.05 ), cH( id ) ) : kind < 0.82 ? vec3( 0.16, 0.10, 0.06 ) : vec3( 0.20, 0.23, 0.08 );
      crop *= 0.8 + 0.5 * n1; crop = mix( crop, vec3( 0.24, 0.18, 0.11 ), smoothstep( 0.470, 0.488, max( in2.x, in2.y ) ) );
      float town = max( smoothstep( 330.0, 260.0, abs( g.y ) ) * smoothstep( 520.0, 420.0, g.x ) * step( -400.0, g.x ), 0.0 ) , w = clamp( town + ( n0 - 0.45 ) * 0.4 * step( 0.02, town ), 0.0, 1.0 );
      vec3 mud = vec3( 0.13, 0.09, 0.055 ) * ( 0.8 + 0.4 * n1 );
      vec3 c3 = mix( crop, dust, smoothstep( 0.35, 0.65, w ) ); c3 = mix( c3, mud, smoothstep( -0.3, -2.4, vCityAt.y ) );
      c3 = mix( c3, vec3( 0.52, 0.41, 0.28 ), smoothstep( -3000.0, -3700.0, g.x ) );
      diffuseColor.rgb = c3;`);
  };
  m.customProgramCacheKey = () => 'city-ground'; adopt(m); return m;
}
function hillMaterial() {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff }); m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHill;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHill = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHill;\n' + NOISE_GLSL).replace('#include <color_fragment>', 'float hb = cN( vec2( vHill.y * 0.055 + 0.6 * cN( vHill.xz * 0.004 ), 3.0 ) ), hg = cF( vHill.xz * 0.012 + vHill.y * 0.02 ); diffuseColor.rgb = mix( vec3( 0.42, 0.30, 0.19 ), vec3( 0.62, 0.48, 0.33 ), 0.55 * hb + 0.6 * hg );')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nfloat gu = cF( vHill.xz * 0.011 + 3.0 ) * 190.0; vec3 hx3 = dFdx( - vViewPosition ), hy3 = dFdy( - vViewPosition ), hr1 = cross( hy3, normal ), hr2 = cross( normal, hx3 ); float hd = dot( hx3, hr1 ); normal = normalize( abs( hd ) * normal - sign( hd ) * ( dFdx( gu ) * hr1 + dFdy( gu ) * hr2 ) * 0.7 );');
  }; m.customProgramCacheKey = () => 'city-hill'; adopt(m); return m;
}
function riverMaterial(time) {
  const m = new THREE.MeshStandardMaterial({ color: 0x1a241a, roughness: 0.09, metalness: 0, envMapIntensity: 1 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCityAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCityAt = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCityAt; uniform float uTime;\n' + NOISE_GLSL + 'float cWave( vec2 p ) { float t = uTime; return cN( p * 0.35 + vec2( 0.05, 0.22 ) * t ) * 0.075 + cN( p * vec2( 1.3, 0.9 ) + vec2( 0.2, 0.5 ) * t ) * 0.024 + cN( p * 3.7 + vec2( -0.4, 0.9 ) * t ) * 0.007; }')
      .replace('#include <normal_fragment_maps>', `
      { vec2 p = vCityAt.xz; float e = 0.08, far = 1.0 / ( 1.0 + dot( vViewPosition, vViewPosition ) * 2.0e-5 ), h0 = cWave( p ), hx = cWave( p + vec2( e, 0.0 ) ) - h0, hz = cWave( p + vec2( 0.0, e ) ) - h0;
        vec3 wn = normalize( vec3( - hx / e * far, 1.0, - hz / e * far ) ); vec3 ww = vec3( wn.x * ${Math.cos(AXIS).toFixed(6)} - wn.z * ${Math.sin(AXIS).toFixed(6)}, wn.y, wn.x * ${Math.sin(AXIS).toFixed(6)} + wn.z * ${Math.cos(AXIS).toFixed(6)} ); normal = normalize( ( viewMatrix * vec4( ww, 0.0 ) ).xyz ); }`);
  }; m.customProgramCacheKey = () => 'city-river'; return m;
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
function flames(time, glow) {
  const g = new THREE.BufferGeometry(), pos = [], uv = [], seed = [], idx = []; fires.forEach(([a, y, c], i) => { const b = pos.length / 3; for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { pos.push(a, y - 0.05, c); uv.push(u, v); seed.push(i * 3.7); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); });
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1)); g.setIndex(idx); g.computeBoundingSphere(); g.boundingSphere.radius += 3;
  const m = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true, side: THREE.DoubleSide,
    vertexShader: `attribute float aSeed; varying vec2 vU; varying float vS; varying vec3 vViewPosition;\n#include <fog_pars_vertex>\nvoid main() { vU = uv; vS = aSeed; vec4 w = modelMatrix * vec4( position, 1.0 ); vec3 r = normalize( cross( vec3( 0.0, 1.0, 0.0 ), cameraPosition - w.xyz ) ); w.xyz += r * uv.x * 0.5 + vec3( 0.0, uv.y * 1.35, 0.0 ); vec4 mvPosition = viewMatrix * w; vViewPosition = - mvPosition.xyz; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `uniform float uTime; uniform float uGlow; varying vec2 vU; varying float vS; varying vec3 vViewPosition;\n#include <common>\n#include <fog_pars_fragment>\n${NOISE_GLSL}\nvoid main() { float t = uTime * 1.9 + vS; vec2 p = vec2( vU.x * ( 1.0 + 0.6 * vU.y ), vU.y ); p.x += ( cN( vec2( p.y * 3.0 - t * 1.6, vS ) ) - 0.5 ) * 0.9 * p.y; float n = cF( vec2( p.x * 2.6 + vS, p.y * 2.2 - t * 1.5 ) ); float body = 1.0 - smoothstep( 0.0, 0.62 * sqrt( max( 0.0, 1.0 - p.y ) ), abs( p.x ) ); float f = clamp( body * ( 1.25 - p.y ) - ( 1.0 - n ) * ( 0.35 + 0.9 * p.y ) + 0.12, 0.0, 1.0 ); vec3 c = mix( vec3( 1.0, 0.16, 0.02 ), vec3( 1.0, 0.62, 0.22 ), smoothstep( 0.1, 0.7, f ) ) * f * f; gl_FragColor = vec4( c * uGlow, 1.0 );\n#include <fog_fragment>\n#include <colorspace_fragment>\n}` });
  m.uniforms.uTime = time; m.uniforms.uGlow = glow; const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 6; return mesh;
}

export async function createCity({ renderer, lite = false, light = 'pale', own = false, page = null }) {
  const scene = new THREE.Scene(), root = new THREE.Group(), geos = [], mats = [], time = { value: 0 }, drops = createDrops(DROPS); root.rotation.y = -AXIS; scene.add(root); root.updateMatrixWorld(true);
  let sky = null; try { sky = await import('../sky.js'); } catch (e) { console.error('[city] the sky could not be fetched', e); }
  let name = HOURS[light] ? light : 'pale', bias = 0, indoor = 1, gone = false, adoptN = 0;
  // (`own`: the address asks for the world's own hour, ?sky=true: the city keeps it)
  STEPS.n = lite ? 1 : 20;
  const setClock = () => { if (!own && clock.pinned === null) clock.set(instantOf(name)); };
  setClock();
  const air = sky && sky.canDrawTrueSky(renderer) ? sky.createTrueSky({ renderer, lite, lat: CITY.lat, lon: CITY.lon, ground: { height: () => -5, hides: (p, s) => { const [a, c] = toCity(p.x, p.z), [da, dc] = toCity(s[0], s[2]); return lineTo([a, p.y, c], [da, s[1], dc], 260) < 260; } } }) : null;
  const key = new THREE.DirectionalLight(0xffffff, 2), fill = new THREE.HemisphereLight(0xffffff, 0x6b5a40, 1); scene.add(key, key.target, fill); key.castShadow = false;
  scene.fog = air ? air.fog : new THREE.FogExp2(0xe8d8bc, 5e-5); if (air) scene.add(air.dome); else scene.background = new THREE.Color(0x9dbcd6);
  const sun = { uSun: { value: new THREE.Vector3(0.4, 0.5, 0.3) }, uSeaE: { value: new THREE.Vector3() }, uSeaLight: { value: new THREE.Vector4() } };
  // ---- the stone
  let sheets = blankSheets(10), painted = false; const U = { uSheets: { value: sheets[0] }, uRelief: { value: sheets[1] } }, paint = paintMaterial(U); mats.push(paint);
  const mesh = (g, m, still = true) => { geos.push(g); const o = new THREE.Mesh(g, m); if (still) o.layers.enable(LAYER.still); o.userData.city = true; root.add(o); return o; }, many = (g, list, m, place) => { geos.push(g); const o = new THREE.InstancedMesh(g, m, list.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(); list.forEach((it, i) => { const [x, y, z, yaw, k = 1, ky = k] = place(it, i); o.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, yaw), S.set(k, ky, k))); }); o.instanceMatrix.needsUpdate = true; o.computeBoundingSphere(); o.layers.enable(LAYER.still); o.userData.city = true; root.add(o); return o; };
  const stone = build(), parts = { front: mesh(stone.front.geometry(), paint), inside: mesh(stone.inside.geometry(), paint), back: mesh(stone.back.geometry(), paint) };
  const turn = (c) => ((Math.abs(c.i * 7 + c.row * 5) % 8) / 8) * Math.PI * 2 + (c.great ? 0.4 : 0.2);
  parts.great = many(columnKit('great').geometry(), columns.filter((c) => c.great), paint, (c) => [c.a, 0, c.c, 0]); parts.north = many(columnKit('north').geometry(), columns.filter((c) => !c.great && c.c < 0), paint, (c) => [c.a, 0, c.c, 0]); parts.south = many(columnKit('south').geometry(), columns.filter((c) => !c.great && c.c > 0), paint, (c) => [c.a, 0, c.c, 0]); void turn;
  const statues = createStatues({ root, lite }); parts.bases = many(kingBase().geometry(), kings, paint, (k) => [k.a, 0, k.c, k.turn ? Math.PI / 2 : Math.PI, k.tall / 11]);
  const st = staffs(); parts.staffs = mesh(st.K.geometry(), paint); const cloth = clothMaterial(time); mats.push(cloth); parts.cloth = mesh(banners(st.at), cloth, false);
  parts.houses = mesh(houses().geometry(), paint); parts.palms = many(palmKit().geometry(), palms(), paint, (p) => [p.a, p.a < -600 ? 0.4 : 0, p.c, p.yaw, p.k]); parts.boats = many(boatKit().geometry(), [0, 1, 2], paint, (i) => [[-197, -203, -199][i], RIVER.level - 0.25, [-21, 24, 52][i], [1.62, 1.5, 1.7][i], [1, 1.25, 0.85][i]]);
  const gm = groundMaterial(), hm = hillMaterial(), rm = riverMaterial(time); mats.push(gm, hm, rm); parts.ground = mesh(ground(), gm); parts.hills = mesh(hills(), hm, false); parts.hills.rotation.y = AXIS;
  { const g = new THREE.PlaneGeometry(470, 9000, 1, 1); g.rotateX(-Math.PI / 2); g.translate(RIVER.shore + 4 - 235, RIVER.level, 0); parts.river = mesh(g, rm, false); parts.river.userData.water = true; }
  const glow = { value: 0 }; parts.flames = flames(time, glow); geos.push(parts.flames.geometry); mats.push(parts.flames.material); root.add(parts.flames);
  for (const o of root.children) { o.updateMatrixWorld(true); o.matrixAutoUpdate = false; }
  loadSheets(renderer, lite).then((maps) => { if (gone) { for (const t of maps) t.dispose(); return; } for (const t of sheets) t.dispose(); sheets = maps; painted = true; U.uSheets.value = maps[0]; U.uRelief.value = maps[1]; gods?.M.sheets(maps); }, (e) => console.error('[city] the painted walls could not be fetched', e));
  statues.ready.then((ok) => { if (ok) shades.again(); }, (e) => console.error('[city] the statues could not be fetched', e));
  // ---- its light
  const shades = createShades({ renderer, scene, lite }), light3 = createFill(); let mixed = '', mixAt = -1, level = { at: 1, open: 1 }, bodyAt = [0, 0, 0];
  loadLight().then((h) => { if (!gone) { light3.set(h); mixed = ''; } }, () => { /* until it is reckoned, the plain shares stand in (light.js) */ });
  // ---- its gods (gods.js), once their bodies have come; and, on a page, how they are spoken to (speak.js) and heard (sounds.js)
  let gods = null, dark = 0, seer = null, talk = null, heard = null;
  createGods({ root, lite, lamp: light3 }).then(async (g) => { if (gone) { g.dispose(); return; } gods = g; if (sheets.length && painted) g.M.sheets(sheets); if (!page) return; const [T, H] = await Promise.all([import('./speak.js'), import('./sounds.js')]); if (gone) return; talk = T.createTalk({ ...page, gods: g, light: () => name }); heard = H.createVoices(page.play); }).catch((e) => console.error('[city] its gods could not come', e));
  const lum = (v) => 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  function adoptAll() { scene.traverse((o) => { if (!o.isMesh || o.userData.city || o.userData.citySeen) return; let lit = false; for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m && !m.transparent && m.blending === THREE.NormalBlending && (adopt(m) || m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshToonMaterial)) lit = true; if (lit) { o.userData.citySeen = true; o.layers.enable(LAYER.moving); } }); }

  const V = {
    scene, drops, place: 'city', root, parts, U,
    get light() { return name; }, get key() { return key; }, get air() { return air; }, get lamp() { return light3; }, get gods() { return gods; },
    setLight(n) { const next = HOURS[n] ? n : 'pale'; if (next !== name || own) { name = next; setClock(); } return name; },
    setIndoor(k) { indoor = k; }, drop() {}, rebase() {}, resize() {}, setScale() {}, renderMirror() {},
    // how bright the picture is asked to be, for the probes
    read: () => ({ level, bias: air?.bias ?? 0, light: name, when: clock.when(), triangles: Object.fromEntries(Object.entries(parts).map(([k, o]) => [k, Math.round((o.geometry.index?.count || 0) / 3) * (o.count || 1)])) }),
    update(t, camera) {
      const dt = Math.min(0.1, Math.max(0, t - time.value)); time.value = t;
      if (!own && clock.pinned === null && clock.when() - instantOf(name) > 20 * 60000) setClock();          // (an hour kept: the light asked for does not run out)
      const L = air ? air.update({ camera, t, key, fill, sea: sun, scene, indoor: 1 }) : null, x = air ? air.state.exposure : 1;
      if (!air) sun.uSun.value.set(...toWorldDir(name)); const dir = sun.uSun.value;
      key.target.position.copy(camera.position); key.position.copy(dir).multiplyScalar(400).add(camera.position); key.target.updateMatrixWorld(); key.updateMatrixWorld();
      const S3 = L ? L.fill.map((v) => v * x) : [0.6, 0.7, 0.9], K3 = L ? L.key.direct.map((v) => v * x) : [2.4, 2.1, 1.7], alt = L ? (Math.asin(Math.max(-1, Math.min(1, dir.y))) * 180) / Math.PI : 30, night = air ? air.state.night : name === 'night' ? 1 : 0; dark = night; seer = camera;
      const flick = 0.92 + 0.08 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1), burn = night > 0.05 ? night * FIRE * x * flick : 0, F3 = [burn, burn * 0.55, burn * 0.21]; glow.value = night > 0.05 ? night * 14000 * x : 0; parts.flames.visible = glow.value > 0;
      // which way the Sun stood when its light off the stone was reckoned: the nearer of the two
      const part = alt > 12 ? 'pale' : 'dusk', sig = [...S3, ...K3, ...F3].map((v) => v.toPrecision(3)).join() + part;
      if (sig !== mixed && t - mixAt > (burn ? 0.09 : 0.25)) { light3.mix({ sky: S3, [part]: K3, fire: F3 }); mixed = sig; mixAt = t; }
      SHARED.uCityOn.value = 1; SHARED.uCityV2W.value.copy(camera.matrixWorld); SHARED.uCityOpen.value = Math.max(1e-6, lum(S3));
      if (adoptN++ % 10 === 0) adoptAll();
      { const [a, c] = toCity(camera.position.x, camera.position.z); statues.update(t, [a, camera.position.y, c]); const k = underRoof(a, camera.position.y, c); SHARED.uCityUnder.value = k; SHARED.uCitySun.value.copy(dir); SHARED.uCityOutside.value = Math.min(1, Math.pow(2, 1.1 - bias)); SHARED.uCityEye.value.copy(camera.position); SHARED.uCityDust.value.set(...K3).multiplyScalar(k > 0.01 && dir.y > 0.02 && !lite ? DUST * k : 0); }
      shades.update(dir, bodyAt);
      // the eye: under the roof it opens, by fires at night it closes; it takes a second or two
      if (air) { const [a, c] = toCity(camera.position.x, camera.position.z), k = underRoof(a, camera.position.y, c), open = (lum(S3) + lum(K3) * Math.max(0, dir.y)) / x, here = Math.max(1e-7, light3.level(a, camera.position.y, c, k > 0.5) / x + (1 - k) * (lum(K3) / x) * Math.max(0, dir.y) * 0.8); level = { at: here, open, k }; const want = Math.max(-7, Math.min(7.5, -Math.log2(here / Math.max(1e-7, open)) * (here < open ? 0.72 : 0.62))); bias += (want - bias) * Math.min(1, dt * 1.6); air.bias = bias; }
    },
    live(dt, t, body) { bodyAt = body.p; if (!gods) return; const e = gods.update(dt, t, body, seer, dark); talk?.step(dt, e, page.can?.() ?? true); heard?.step(dt, e, gods, body, page.yaw?.() ?? 0); },
    /** Somebody asks to speak to whoever is near: true when there is one, and the field is open. */
    speak: () => !!talk?.open(), talking: () => !!talk?.on(), get talk() { return talk; },
    // what the fight did this frame, before it is drawn: what comes at a god, and what she makes of it (view.js)
    fought(c, evs, body, aim) { if (talk && evs.some((e) => HANDS.has(e.type))) talk.hands(); gods?.fought(c, evs, body, aim); },
    dispose() { gone = true; clock.back(); rest(renderer); shades.dispose(); light3.dispose(); statues.dispose(); talk?.dispose(); gods?.dispose(); air?.dispose(); for (const t of sheets) t.dispose(); for (const g of geos) g.dispose(); for (const m of mats) m.dispose(); for (const o of Object.values(parts)) if (o.isInstancedMesh) o.dispose(); },
  };
  return V;
}
// what somebody does with what is in their hand (combat.js events)
const HANDS = new Set(['cast', 'recall', 'whirl', 'dive', 'slam', 'guard', 'nock', 'loose', 'volley', 'toll', 'circle', 'lash', 'line', 'throw', 'flame', 'jet', 'bind', 'bind-miss']);
const toWorldDir = (n) => { const d = { pale: [-0.55, 0.42, 0.5], dusk: [-0.93, 0.1, 0.3], night: [0.2, 0.7, 0.4] }[n], l = Math.hypot(...d); return d.map((v) => v / l); };
void HALL; void toWorld;
