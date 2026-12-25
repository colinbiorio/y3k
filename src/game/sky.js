// sky.js — THE TRUE SKY, DRAWN (three.js): the air, the Sun, the Moon's light and the night over a place on the
// Earth at the world's clock's instant, in real units, and the world lit by them. solar/air.js, solar/daylight.js and
// solar/night.js are its numbers (the tests run those); this draws from them and decides nothing. SOLAR.md "Step 2"
// says what is physical and what is not.
//
// What is drawn, in the order of S. Hillaire's method (EGSR 2020), and then the night's:
//   · two tables made once (air.js makes them, in doubles): the air's TRANSMITTANCE and its MULTIPLE SCATTERING;
//   · THE SKY AS SEEN from the eye's height: a small table (192 x 108, finest at the horizon) for the Sun, and one for
//     the Moon where its light in the air counts, each made again only when its light or the eye's height has moved;
//   · THE AIR BETWEEN THE EYE AND THE LAND (aerial perspective): 32 slices of the view out to 128 km, each 32 x 32,
//     made every frame: how much of what is behind survives and how much light the air adds (the Sun's, the Moon's,
//     and the night's own glow scattered). Every material that takes fog reads it instead of fog (adopt(), below),
//     so the land, the sea, the buildings, the ships and the bodies stand in the same air as the sky;
//   · THE SUN: a disc of its true size where the clockwork sees it, darkened to its limb, dimmed and reddened by the
//     air it is seen through, and flattened near the horizon because the air lifts its lower limb more;
//   · THE NIGHT (solar/night.js): the Milky Way and every star too faint for the catalogue (a cube map in true units),
//     the zodiacal light, the airglow and the air's scattering of them, in the dome and in the sea; the Moon's light
//     in the air and on the land; the catalogue's 9,096 stars and the planets as points where they are, each laid over
//     the pixels round its true place and shown by how far above the eye's own threshold it stands;
//   · THE MOON (solar/moon.js): a sphere of its true size and place, its face (the LRO camera's albedo, LOLA's relief)
//     turned by the IAU's rotation, lit by the Sun with the lunar light law, its craters' shadows found over LOLA's
//     heights, the Earth's light on its dark part, and seen as an eye looking at it sees it (moon.js LOOK);
//   · THE PLANETS AS GLOBES (solar/globes.js): each a point as the night draws it until it is seen a few pixels across (a
//     telescope, or a ship on its way), then a sphere of its true shape, turned by the IAU's rotation, lit by the Sun
//     with its own law, wearing its map from the moment it is large enough to show one (fetched then, not before);
//   · THE EYE: one exposure for everything (air.js), following the scene, the Purkinje shift as it darkens, and one
//     curve that brings the world's range to the screen's (Reinhard's, on the luminance, the hue kept: `airShow`,
//     below); the eye's own veil round the key light (the CIE's disability glare), added in light to the sky and to
//     whatever stands in front of it, by how much of that light is in sight: seven marks on its disc, which the GPU is
//     asked about each frame (were any of their pixels in front of everything solid?), so a palm's trunk or a ship
//     takes the glare away as it takes the disc; and the veils of the brightest points, in the sky.
// The picture is drawn straight to the screen as before: every light is multiplied by the exposure before it is
// used, and each adopted material ends with the air and the curve, so nothing is drawn twice. What is drawn in
// the screen's own terms (a glow, a flame, a thing with no light on it) keeps its own brightness.
//
// The tables the GPU makes hold half floats, which keep three figures between 6e-5 and 65,000 and little below. The
// sky from noon to midnight runs through ten powers of ten, so each table holds its light over that light's own sky
// on level ground (or the whole sky's) at that moment, a number near 1 at any hour, and the reader multiplies it back.
import * as THREE from 'three';
import { AIR, LUT, AIR_GLSL, SUN, GLARE, EYE, CURVES, luminance, transmittance, transmittanceLUT, multiScatteringLUT, exposureFor, adapt, shownColour, veil, magnification } from './solar/air.js';
import { createDaylight, GROUND, MATTERS } from './solar/daylight.js';
import { NIGHT_GLSL, NIGHT_EYE_GLSL, SCAT_N, glowScatter, zodiacalGrid, ZL_GRID, starField, yearsOf, aberration, starPlace, magLux } from './solar/night.js';
import { MOON_GLSL, MOON_MAPS, MARCH, LOOK as MOON_LOOK, EARTH_COLOUR, createMoonFace, marchGrowth, adaptedLight, linearShare, faceScale } from './solar/moon.js';
import { GLOBE_GLSL, RING_GLSL, GLOBE_MAPS, GLOBES, GROW, MAP_IN, MINNAERT, RINGED, createGlobes, globeView, overPlace, sunAtPhase, adaptedLight as globeAdapted, linearShare as globeLinear, faceScale as globeScale, phi as globePhi, sunAt, lawLux, ringStrip, ringKappa, ringLevels, ringSlant } from './solar/globes.js';
import { horizonMatrix, position, magnitudeOf, AU, BODIES } from './solar/ephemeris.js';
import { STARS, STAR_FIELDS } from './solar/stars.js';
import { when } from './solar/clock.js';

const D2R = Math.PI / 180;
const f = (x) => { const s = Number(x).toPrecision(9); return /[.e]/.test(s) ? s : s + '.0'; };
// a point's veil is the CIE's equation from where it is defined (0.1 degrees) out: a point has no disc to hold it in
const POINT_HELD = 0.1;
// the veil is the eye's: measured at the angles the eye sees (air.js magnification)
// …so its veil is at its most there (luminance per lux at the eye: the dome's airVeilAt at POINT_HELD)
const POINT_PEAK = (() => { const t = POINT_HELD, k = 1 + (GLARE.age / 62.5) ** 4; return 10 / (t * t * t) + (5 / (t * t) + 0.1 * GLARE.pigment / t) * k + 0.0025 * GLARE.pigment; })();
// how far out a veil is worth drawing: the angle (degrees, at most 60) where a light of `glare` (lux times the
// exposure) lays less than `least` (a scene value) over the sky
function reach(glare, least, held) {
  if (!(glare > 0)) return held;
  if (glare * veil(60) >= least) return 60;
  let lo = held, hi = 60; for (let i = 0; i < 30; i += 1) { const m = (lo + hi) / 2; if (glare * veil(m) > least) lo = m; else hi = m; }
  return hi;
}

// ---- what every adopted material shares: one set of uniforms, by reference (they outlive any one sky, because a
// body's materials go with it from place to place)
const SHARED = {
  uAirAP: { value: null },                                          // the air between eye and land
  uAirPx: { value: new THREE.Vector4(1, 1, 32, 32) },               // 1 / the picture's width and height in pixels; the table's slices, and their width
  uAirProj: { value: new THREE.Vector4(1, 1, 0, 0) },               // a pixel to a ray in the eye's own axes
  uAirCam: { value: [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1)] },   // the eye's right, up and forward
  uAirGain: { value: 0 },                                           // the whole sky's light on level ground (lux) times the exposure: what brings the air's table to the picture's
  uAirSun: { value: new THREE.Vector3(0, 1, 0) },                   // toward the Sun as seen
  uAirKey: { value: new THREE.Vector3(0, 1, 0) },                   // toward the key light as seen (the Sun by day; the Moon, or a planet): the veil's middle
  uAirHeld: { value: GLARE.held },                                  // degrees at the eye: the veil is held at its value there, inside that light's disc
  uAirMag: { value: 1 },                                            // the view's magnification (magnification()): a sky angle times this is the eye's
  uAirReach: { value: 0.5 },                                        // the cosine of how far from it its veil is drawn: 60 degrees, or where it falls under a two-hundredth of the sky's light
  uAirGlare: { value: new THREE.Vector3() },                        // its light at the eye (lux in three colours) times the exposure, by how much of it is in sight
  uAirEnv: { value: 1 },                                            // the same, for the wrapped sky (1 where no true sky is drawn)
  uAirCurve: { value: CURVES.indexOf(EYE.curve) },                  // which curve brings the scene to the screen (air.js CURVES)
  uAirExp: { value: 1 },                                            // the exposure: a scene value over it is the luminance it stands for (cd/m2)
  uAirAdapt: { value: 1e9 },                                        // the luminance the eye is adapted to (cd/m2): no rod vision under it
  uAirVeilK: { value: 0 },                                          // when the Moon is the key: the adapted level's own scene value, over which its glare grows as the cube root of its light (moon.js LOOK); else 0
  uAirVeilS: { value: 1 },                                          // the Moon's own frame's scale (moon.js faceScale): its glare there is shown as its scene value times this
  uAirVeilW: { value: 0 },                                          // how much of the Moon, and so of its glare, is in its own frame (0 by day, 1 at night)
};
// THE CURVE (air.js says why): a scene value, as the screen shows it, after the Purkinje shift (night.js). three.js's
// own curves are here beside it for comparing (its chunk, under names of our own, its exposure taken as 1: ours is
// already in the light).
const TONE = THREE.ShaderChunk.tonemapping_pars_fragment.replace('uniform float toneMappingExposure;', '').replace(/toneMappingExposure/g, '1.0')
  .replace(/\b(LinearToneMapping|ReinhardToneMapping|OptimizedCineonToneMapping|RRTAndODTFit|ACESFilmicToneMapping|agxDefaultContrastApprox|AgXToneMapping|CustomToneMapping|LINEAR_REC2020_TO_LINEAR_SRGB|LINEAR_SRGB_TO_LINEAR_REC2020)\b/g, 'air$1');
const SHOW_GLSL = `
${TONE}
${NIGHT_EYE_GLSL}
vec3 airShow(vec3 c) {
  c = max(c, 0.0);
  c = nightPurkinje(c, dot(c, N_LUMA) / max(uAirExp, 1.0e-30), uAirAdapt);      // as it darkens, rod vision: the colour goes, a blue stays
  if (uAirCurve < 0.5) return c;                                      // none: what is past white is white
  if (uAirCurve > 2.5) return airACESFilmicToneMapping(c);
  if (uAirCurve > 1.5) return clamp(airAgXToneMapping(c), 0.0, 1.0);
  float Y = dot(c, vec3(0.2126, 0.7152, 0.0722));
  if (Y <= 1.0e-9) return c;
  float Yd = min(1.0, Y * (1.0 + Y / ${f(EYE.white * EYE.white)}) / (1.0 + Y)), top;
  c *= Yd / Y; top = max(c.r, max(c.g, c.b));
  if (top > 1.0) c = mix(c, vec3(Yd), clamp((top - 1.0) / max(top - Yd, 1.0e-6), 0.0, 1.0));      // out of the screen's reach: less colour, the same hue
  return c;
}`;
const EYE_GLSL = `
uniform float uAirCurve; uniform float uAirExp; uniform float uAirAdapt;
${SHOW_GLSL}
// the other way, for a thing drawn in the screen's own terms: what light it stands for (Reinhard's curve undone)
vec3 airUnshow(vec3 c) {
  float Yd = min(dot(c, vec3(0.2126, 0.7152, 0.0722)), 0.995);
  if (uAirCurve < 0.5 || Yd <= 1.0e-9) return c;
  float b = 1.0 - Yd;
  return c * ((sqrt(b * b + Yd * ${f(4 / (EYE.white * EYE.white))}) - b) * ${f(EYE.white * EYE.white / 2)} / Yd);
}`;
// the eye's veil round a light: luminance per lux at the eye, by the angle from it (air.js veil(), the CIE's equation),
// held inside the light's own disc (uAirHeld degrees)
const VEIL_GLSL = `
uniform float uAirHeld; uniform float uAirReach; uniform float uAirVeilK; uniform float uAirVeilS; uniform float uAirVeilW; uniform float uAirMag;
float airVeilAt(float t, float held) { t = max(t, held); return (10.0 / (t * t * t) + (5.0 / (t * t) + ${f(0.1 * GLARE.pigment)} / t) * ${f(1 + (GLARE.age / 62.5) ** 4)} + ${f(0.0025 * GLARE.pigment)}) * (1.0 - smoothstep(40.0, 60.0, t)); }
// the veil as light (what dims a star near the light)
vec3 airVeilLight(vec3 d, vec3 sun, vec3 glare) {
  if (dot(d, sun) < uAirReach) return vec3(0.0);                      // past where it can be seen (60 degrees for the Sun)
  return glare * airVeilAt(uAirMag * degrees(2.0 * asin(min(1.0, 0.5 * length(d - sun)))), uAirHeld);
}
// as the eye sees it, in two parts. The Sun's veil, and a planet's, are part of the scene and go through the curve with
// it (airVeil). The Moon's (when it is the key) is seen as the Moon is (moon.js LOOK): its light over the adapted level
// grows as the cube root, and it is shown in the Moon's own frame, after the curve (airVeilFrame), by as much as the
// Moon itself is (uAirVeilW); the rest of it is part of the scene
vec3 airVeil(vec3 d, vec3 sun, vec3 glare) { return airVeilLight(d, sun, glare) * (uAirVeilK > 0.0 ? 1.0 - uAirVeilW : 1.0); }
vec3 airVeilFrame(vec3 d, vec3 sun, vec3 glare) {
  if (uAirVeilK <= 0.0 || uAirVeilW <= 0.0) return vec3(0.0);
  vec3 v = airVeilLight(d, sun, glare); float y = dot(v, vec3(0.2126, 0.7152, 0.0722));
  return (y > uAirVeilK ? v * (uAirVeilK * pow(y / uAirVeilK, ${f(MOON_LOOK.power)}) / y) : v) * (uAirVeilS * uAirVeilW);
}`;
const AIR_PARS = `
#ifdef USE_FOG
uniform sampler2D uAirAP; uniform vec4 uAirPx; uniform vec4 uAirProj; uniform vec3 uAirCam[3]; uniform float uAirGain; uniform vec3 uAirKey; uniform vec3 uAirGlare;
${VEIL_GLSL}
${EYE_GLSL}
#endif`;
// The air applied to a fragment, in light, and then the curve, before it is made into the screen's own numbers.
// `kind`: 'lit' (a thing the lights fall on: its colour is the scene's light already); 'own' (a thing drawn in the
// screen's own terms, with no light on it: it is taken back to light, given the air, and shown again); 'add' (a
// thing that is itself added light, a flame or a glow: only dimmed by the air in front of it).
const airFog = (kind) => `
#ifdef USE_FOG
{
  vec2 airUv = gl_FragCoord.xy * uAirPx.xy, airRay = (airUv * 2.0 - 1.0) * uAirProj.xy + uAirProj.zw;
  float airKm = vFogDepth * length(vec3(airRay, 1.0)) * 0.001, airN = uAirPx.z, airW = uAirPx.w;
  float airS = sqrt(clamp(airKm / ${f(LUT.AP_KM)}, 0.0, 1.0)) * airN - 0.5, airNear = 1.0;
  if (airS < 0.0) { airNear = clamp(airKm * airN * airN * ${f(4 / LUT.AP_KM)}, 0.0, 1.0); airS = 0.0; }
  float airI = min(floor(airS), airN - 2.0), airF = clamp(airS - airI, 0.0, 1.0);
  vec2 airAt = vec2((airI + clamp(airUv.x, 0.5 / airW, 1.0 - 0.5 / airW)) / airN, airUv.y);
  vec4 airA = mix(texture2D(uAirAP, airAt), texture2D(uAirAP, airAt + vec2(1.0 / airN, 0.0)), airF) * airNear;
  ${kind === 'add' ? 'gl_FragColor.rgb *= 1.0 - airA.a;'
    : `vec3 airD = normalize(uAirCam[0] * airRay.x + uAirCam[1] * airRay.y + uAirCam[2]);
  gl_FragColor.rgb = airShow(${kind === 'own' ? 'airUnshow(gl_FragColor.rgb)' : 'gl_FragColor.rgb'} * (1.0 - airA.a) + airA.rgb * uAirGain + airVeil(airD, uAirKey, uAirGlare)) + airVeilFrame(airD, uAirKey, uAirGlare);`}
}
#endif`;
const ADOPTED = new WeakSet();
// A material is made to stand in the air: where it took fog it takes the air between the eye and itself instead, and
// what it takes from the wrapped sky is brought to the picture's units. Its own onBeforeCompile still runs first.
function adopt(material) {
  if (!material || ADOPTED.has(material) || !material.isMaterial) return;
  ADOPTED.add(material);
  const before = material.onBeforeCompile, key = material.customProgramCacheKey();
  // a thing the lights fall on (and the sea, which is lit by the same numbers in its own drawing); a glow; or a thing of its own brightness
  const kind = material.blending === THREE.AdditiveBlending ? 'add' : material.isMeshStandardMaterial || material.isMeshLambertMaterial || material.isMeshPhongMaterial || material.isMeshToonMaterial || material.isShaderMaterial ? 'lit' : 'own';
  material.onBeforeCompile = function (shader, renderer) {
    before.call(this, shader, renderer);
    let fs = shader.fragmentShader;
    if (fs.includes('#include <fog_fragment>') && fs.includes('#include <fog_pars_fragment>')) {
      Object.assign(shader.uniforms, { uAirAP: SHARED.uAirAP, uAirPx: SHARED.uAirPx, uAirProj: SHARED.uAirProj, uAirCam: SHARED.uAirCam, uAirGain: SHARED.uAirGain, uAirKey: SHARED.uAirKey, uAirHeld: SHARED.uAirHeld, uAirMag: SHARED.uAirMag, uAirReach: SHARED.uAirReach, uAirVeilK: SHARED.uAirVeilK, uAirVeilS: SHARED.uAirVeilS, uAirVeilW: SHARED.uAirVeilW, uAirGlare: SHARED.uAirGlare, uAirCurve: SHARED.uAirCurve, uAirExp: SHARED.uAirExp, uAirAdapt: SHARED.uAirAdapt });
      fs = fs.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + AIR_PARS);
      if (fs.includes('#include <colorspace_fragment>')) fs = fs.replace('#include <fog_fragment>', '').replace('#include <colorspace_fragment>', airFog(kind) + '\n#include <colorspace_fragment>');
      else fs = fs.replace('#include <fog_fragment>', 'gl_FragColor.rgb = pow(max(gl_FragColor.rgb, 0.0), vec3(2.2));' + airFog(kind) + '\ngl_FragColor.rgb = pow(max(gl_FragColor.rgb, 0.0), vec3(1.0 / 2.2));');
    }
    if (fs.includes('#include <envmap_physical_pars_fragment>')) {
      shader.uniforms.uAirEnv = SHARED.uAirEnv;
      fs = fs.replace('#include <envmap_physical_pars_fragment>', 'uniform float uAirEnv;\n' + THREE.ShaderChunk.envmap_physical_pars_fragment.replace(/envMapIntensity/g, '( envMapIntensity * uAirEnv )'));
    }
    shader.fragmentShader = fs;
  };
  material.customProgramCacheKey = () => key + '|air:' + kind;
  material.needsUpdate = true;
}

// ---- the passes' own shaders
const QUAD_VERT = 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }';
// the sky as seen: across, the angle round from the light (finest toward it); up, from the zenith down to the horizon
// (finest there) and on down to straight below. The paper's layout.
const SKYVIEW_FRAG = `
${AIR_GLSL}
uniform float uH; uniform float uSunUp; uniform vec2 uSize; uniform int uSteps; uniform float uNorm;
void main() {
  vec2 uv = (gl_FragCoord.xy / uSize - 0.5 / uSize) * (uSize / (uSize - 1.0));
  float h = clamp(uH, 0.0, A_HT - 0.001), beta = acos(clamp(sqrt(h * (2.0 * A_RG + h)) / (A_RG + h), 0.0, 1.0)), zha = A_PI - beta, mu;
  if (uv.y < 0.5) { float c = 1.0 - 2.0 * uv.y; mu = cos(zha * (1.0 - c * c)); }
  else { float c = uv.y * 2.0 - 1.0; mu = cos(zha + beta * c * c); }
  float ca = 1.0 - 2.0 * uv.x * uv.x, sn = sqrt(max(0.0, 1.0 - mu * mu));
  vec3 d = vec3(sn * ca, mu, sn * sqrt(max(0.0, 1.0 - ca * ca))), s = vec3(sqrt(max(0.0, 1.0 - uSunUp * uSunUp)), uSunUp, 0.0), thr;
  gl_FragColor = vec4(airMarch(h, d, s, 1.0e9, uSteps, 1.0, 1.0, thr) * uNorm, 1.0);
}`;
// reading them back: a direction in the world (y up) to its place in a table made for a light toward `l`
const SKYLOOK_GLSL = `
uniform sampler2D uSkyView; uniform sampler2D uMoonView; uniform vec2 uSkySize; uniform float uH; uniform vec3 uSun; uniform vec3 uMoonDir;
vec3 skyLookIn(sampler2D tab, vec3 d, vec3 l) {
  float h = clamp(uH, 0.0, A_HT - 0.001), beta = acos(clamp(sqrt(h * (2.0 * A_RG + h)) / (A_RG + h), 0.0, 1.0)), zha = A_PI - beta;
  float za = acos(clamp(d.y, -1.0, 1.0)), v = za <= zha ? 0.5 * (1.0 - sqrt(max(0.0, 1.0 - za / zha))) : 0.5 + 0.5 * sqrt(clamp((za - zha) / beta, 0.0, 1.0));
  float ld = length(d.xz), ls = length(l.xz), ca = (ld > 1.0e-5 && ls > 1.0e-5) ? clamp(dot(d.xz, l.xz) / (ld * ls), -1.0, 1.0) : 1.0;
  return texture2D(tab, (vec2(sqrt(max(0.0, 0.5 - 0.5 * ca)), v) + 0.5 / uSkySize) * (uSkySize / (uSkySize + 1.0))).rgb;
}
vec3 skyLook(vec3 d) { return skyLookIn(uSkyView, d, uSun); }
vec3 moonLook(vec3 d) { return skyLookIn(uMoonView, d, uMoonDir); }`;
// the same reading for a drawing of its own that wants the sky in it (the sea's surface): skyOver(d, sun) is the
// whole sky's light from a direction (y up), in the picture's own units: the Sun's sky, the Moon's and the night's
// glow (`sun` is not read: the Sun's place is the sky's own uniform). Its uniforms are the sky's own (`seaSky`, below).
export const SKY_OVER_GLSL = `
${AIR_GLSL}
${NIGHT_GLSL}
uniform sampler2D uSkyView; uniform sampler2D uMoonView; uniform vec2 uSkySize; uniform float uSkyH; uniform float uSkyGain; uniform float uMoonGain; uniform float uNightGain; uniform vec3 uSkySun; uniform vec3 uMoonDir;
vec3 skyOverIn(sampler2D tab, vec3 d, vec3 l) {
  float h = clamp(uSkyH, 0.0, ${f(AIR.height - 0.001)}), beta = acos(clamp(sqrt(h * (${f(2 * AIR.ground)} + h)) / (${f(AIR.ground)} + h), 0.0, 1.0)), zha = 3.14159265358979 - beta;
  float za = acos(clamp(d.y, -1.0, 1.0)), v = za <= zha ? 0.5 * (1.0 - sqrt(max(0.0, 1.0 - za / zha))) : 0.5 + 0.5 * sqrt(clamp((za - zha) / beta, 0.0, 1.0));
  float ld = length(d.xz), ls = length(l.xz), ca = (ld > 1.0e-5 && ls > 1.0e-5) ? clamp(dot(d.xz, l.xz) / (ld * ls), -1.0, 1.0) : 1.0;
  return texture2D(tab, (vec2(sqrt(max(0.0, 0.5 - 0.5 * ca)), v) + 0.5 / uSkySize) * (uSkySize / (uSkySize + 1.0))).rgb;
}
vec3 skyOver(vec3 d, vec3 sun) {
  vec3 c = skyOverIn(uSkyView, d, uSkySun) * uSkyGain;
  if (uMoonGain > 0.0) c += skyOverIn(uMoonView, d, uMoonDir) * uMoonGain;
  if (uNightGain > 0.0) c += nightGlow(d) * uNightGain;
  return c;
}`;
// the air between the eye and the land: side by side, one square of the view for each slice of distance. The Sun's
// light, the Moon's where it counts, and the night's own glow scattered by the air along the way (as the air toward
// the horizon scatters it, by how much of the way's light the air takes): all over the whole sky's light on level ground
const AP_FRAG = `
${AIR_GLSL}
${NIGHT_GLSL}
uniform vec3 uCam[3]; uniform vec4 uProj; uniform float uH; uniform vec3 uSunW; uniform vec3 uAp; uniform float uSunAmt; uniform vec3 uMoonW; uniform vec3 uMoonAmt; uniform vec3 uGlowAP;
void main() {
  float N = uAp.x, W = uAp.y, tile = floor(gl_FragCoord.x / W), w = (tile + 0.5) / N;
  vec2 ray = (vec2(gl_FragCoord.x - tile * W, gl_FragCoord.y) / W * 2.0 - 1.0) * uProj.xy + uProj.zw;
  vec3 d = normalize(uCam[0] * ray.x + uCam[1] * ray.y + uCam[2]), thr, thr2;
  float km = ${f(LUT.AP_KM)} * w * w; int n = int(max(2.0, (tile + 1.0) * uAp.z));
  vec3 L = airMarch(uH, d, uSunW, km, n, 0.0, 0.0, thr) * uSunAmt;
  if (uMoonAmt.g > 0.0) L += airMarch(uH, d, uMoonW, km, n, 0.0, 0.0, thr2) * uMoonAmt;
  if (uGlowAP.g > 0.0) { float mu = max(d.y, 0.0); L += uGlowAP * nightScat(mu) * (1.0 - thr) / max(1.0 - airT(uH, mu), vec3(1.0e-3)); }
  gl_FragColor = vec4(L, 1.0 - dot(thr, vec3(1.0 / 3.0)));
}`;
// the sky wrapped round whatever stands in it (no disc: the key's own light is the key light): the whole sphere
// unrolled, the ground's own brightness under the horizon; over the whole sky's light on level ground
const WRAP_FRAG = `
${AIR_GLSL}
${NIGHT_GLSL}
${SKYLOOK_GLSL}
uniform vec2 uSize; uniform vec3 uUnder; uniform float uSunAmt; uniform vec3 uMoonAmt; uniform float uNightAmt;
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  float lon = (uv.x - 0.5) * 6.28318530718, lat = (uv.y - 0.5) * A_PI;
  vec3 d = vec3(cos(lat) * cos(lon), sin(lat), cos(lat) * sin(lon)), dd = normalize(vec3(d.x, max(d.y, 0.02), d.z));
  vec3 sky = skyLook(dd) * uSunAmt;
  if (uMoonAmt.g > 0.0) sky += moonLook(dd) * uMoonAmt;
  if (uNightAmt > 0.0) sky += nightGlow(dd) * uNightAmt;
  gl_FragColor = vec4(mix(uUnder, sky, smoothstep(-0.06, 0.03, d.y)), 1.0);
}`;
// the brightest points' veils in the sky (the eight that give most): each a direction, and its light at the eye times
// the exposure; a point's own veil is not part of the sky it is seen against (`self`: leave out any within a twentieth
// of a degree of it)
const BRIGHT = 8;
const POINT_VEILS_GLSL = `
uniform vec4 uBright[${BRIGHT}]; uniform float uBrightReach[${BRIGHT}]; uniform float uBrightN;
vec3 pointVeils(vec3 d, bool self) {
  float v = 0.0;
  for (int i = 0; i < ${BRIGHT}; i++) {
    if (float(i) >= uBrightN) break;
    vec4 b = uBright[i]; float gap = length(d - b.xyz);
    if (gap > uBrightReach[i] || (self && gap < 8.7e-4)) continue;     // past where it falls under a two-hundredth of the sky's light; or its own (within a twentieth of a degree)
    v += b.w * airVeilAt(uAirMag * degrees(2.0 * asin(min(1.0, 0.5 * gap))), ${f(POINT_HELD)});
  }
  return vec3(v);
}`;
// the whole sky's light along a direction as seen, in the picture's units: what the dome draws behind the discs, and
// what a point is laid over (the stars' own pass reads it at each)
const TRUE_SKY_GLSL = `
uniform float uGain; uniform float uMoonGain; uniform float uNightGain; uniform vec3 uGlare;
// T: what the air lets through along d (needed only at night)
vec3 skyAir(vec3 d, vec3 T) { vec3 c = uGain > 1.0e-9 ? skyLook(d) * uGain : vec3(0.0); if (uMoonGain > 0.0) c += moonLook(d) * uMoonGain; if (uNightGain > 0.0) c += nightFront(d, T) * uNightGain; return c; }
vec3 skyBeyond(vec3 d, vec3 T) { return uNightGain > 0.0 ? nightBack(d, T) * uNightGain : vec3(0.0); }
vec3 skyVeils(vec3 d, bool self) { return (self && length(d - uAirKey) < 8.7e-4 ? vec3(0.0) : airVeil(d, uAirKey, uGlare)) + pointVeils(d, self); }
// the same as light, before the eye: what a star near the Moon is seen against
vec3 skyVeilsLight(vec3 d, bool self) { return (self && length(d - uAirKey) < 8.7e-4 ? vec3(0.0) : airVeilLight(d, uAirKey, uGlare)) + pointVeils(d, self); }
// the Moon's own frame's part of its glare, shown after the curve
vec3 skyVeilsFrame(vec3 d, bool self) { return self && length(d - uAirKey) < 8.7e-4 ? vec3(0.0) : airVeilFrame(d, uAirKey, uGlare); }`;
// the dome's corners (10,242 of them, two degrees apart) work out what changes slowly across the sky: where each
// look's light comes from on the J2000 equator (the air's lift undone), and the zodiacal light there
const DOME_VERT = `
${AIR_GLSL}
${NIGHT_GLSL}
uniform float uNightGain;
varying vec3 vDir; varying vec3 vJ; varying float vZL;
void main() {
  vDir = normalize(position);
  if (uNightGain > 0.0) { vJ = uW2J * nightTrue(vDir); vZL = nightZL(vJ); } else { vJ = vec3(1.0, 0.0, 0.0); vZL = 0.0; }
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww;
}`;
const DOME_FRAG = `
#include <common>
#include <dithering_pars_fragment>
varying vec3 vDir; varying vec3 vJ; varying float vZL;
${AIR_GLSL}
${NIGHT_GLSL}
${SKYLOOK_GLSL}
${VEIL_GLSL}
${POINT_VEILS_GLSL}
${EYE_GLSL}
uniform vec3 uAirKey;
${TRUE_SKY_GLSL}
uniform vec3 uSunTrue; uniform float uSunGain; uniform float uSunRad; uniform float uRefr; uniform vec3 uLimb;
uniform vec3 uMoonTrue; uniform float uMoonRad;
${MOON_GLSL}
uniform float uMoonGainS; uniform float uMoonGainE; uniform float uMoonShow; uniform float uMoonLin;
// degrees the air lifts what stands at a true height of alt degrees (Saemundsson's formula, as ephemeris.js has it)
float lift(float alt) { float hh = max(alt, -1.0), r = 1.02 / tan(radians(hh + 10.3 / (hh + 5.11))) / 60.0 * uRefr; return alt < -1.0 ? r * exp((alt + 1.0) / 0.7) : r; }
// out of the screen's reach: less colour, the same hue (as airShow's last step)
vec3 keepHue(vec3 c) { float Y = min(dot(c, N_LUMA), 1.0), top = max(c.r, max(c.g, c.b)); return top > 1.0 ? mix(c, vec3(Y), clamp((top - 1.0) / max(top - Y, 1.0e-6), 0.0, 1.0)) : c; }
void main() {
  vec3 d = normalize(vDir);
  float px = length(fwidth(d)), hh = clamp(uH, 0.0, A_HT - 0.001);
  bool overSea = d.y > -sqrt(hh * (2.0 * A_RG + hh)) / (A_RG + hh);
  vec3 T = uNightGain > 0.0 || uMoonRad > 0.0 ? airT(hh, d.y) : vec3(1.0), c = skyAir(d, T), beyond = uNightGain > 0.0 && d.y > 0.0 ? nightBackAt(normalize(vJ), vZL, T) * uNightGain : vec3(0.0);
  // THE MOON: a sphere of its true size where its light comes from (a look is taken back to where the air lifted it
  // from, so it is flattened low down as the Sun is), its face turned by its own rotation, through the air it is seen
  // through. It hides what lies beyond the air. Its light (moonLit: the Sun's and the Earth's on its face, each scaled
  // by its own gain, so that each face's mean is seen as the eye sees it: moon.js LOOK) is shown in its own frame, below
  vec3 moonLit = vec3(0.0);
  if (uMoonRad > 0.0 && dot(d, uMoonDir) > cos(uMoonRad + 0.01)) {
    vec3 q = nightTrue(d) - uMoonTrue; float th = length(q);
    float on = 1.0 - smoothstep(uMoonRad - 0.5 * px, uMoonRad + 0.5 * px, th);
    if (on > 0.0 && overSea) {
      vec3 nw = normalize(q / uMoonRad - sqrt(max(0.0, 1.0 - th * th / (uMoonRad * uMoonRad))) * uMoonTrue), sl, el;      // the sphere's face there, turned to us
      moonLight(nw, px, sl, el);
      beyond *= 1.0 - on;
      moonLit = (sl * uMoonGainS + el * uMoonGainE) * T * on;
    }
  }
  c += beyond;
  if (dot(d, uSun) > 0.9994) {                                        // within two degrees of where the Sun is seen
    // where this pixel's light really comes from: the air lifted it, more the lower it is
    float seen = degrees(asin(clamp(d.y, -1.0, 1.0))), was = seen - lift(seen);
    for (int i = 0; i < 4; i++) was = seen - lift(was);
    float cw = cos(radians(was)); vec2 hz = normalize(d.xz);
    float th = length(vec3(hz.x * cw, sin(radians(was)), hz.y * cw) - uSunTrue);      // radians from the Sun's true middle
    float on = 1.0 - smoothstep(uSunRad - 0.5 * px, uSunRad + 0.5 * px, th);
    if (on > 0.0 && overSea) {
      // its disc: the mean luminance (lux over its solid angle), darkened to the limb, through the air it is seen through
      float m = sqrt(max(1.0e-4, 1.0 - th * th / (uSunRad * uSunRad)));
      vec3 disc = airT(hh, d.y) * (uLimb + 2.0) * 0.5 * pow(vec3(m), uLimb) / (A_PI * uSunRad * uSunRad) * uSunGain;
      disc /= max(1.0, max(disc.r, max(disc.g, disc.b)));             // brighter than the screen: its colour is kept, not each colour's ceiling
      c += disc * on;
    }
  }
  c += skyVeils(d, false);
  // the Moon and its glare: below a third of white simply part of the scene; brighter than that, in the Moon's own
  // frame, after the curve: in proportion, its Sun-lit face's brightest tenth where the curve puts that (moon.js LOOK)
  gl_FragColor = vec4(keepHue(airShow(c + (1.0 - uMoonLin) * moonLit) + uMoonLin * uMoonShow * moonLit + skyVeilsFrame(d, false)), 1.0);
  #include <colorspace_fragment>
  #include <dithering_fragment>
}`;
// THE STARS AND THE PLANETS, each a point laid over the pixels round its true place (night.js POINTS): its J2000
// direction (moved by its proper motion and leaned by the eye's motion; a planet's is the clockwork's apparent place),
// turned onto the horizon, lifted, dimmed and reddened by the air, twinkling by how much air it is seen through (a
// planet does not); shown by how many of the eye's thresholds it stands above the sky behind it. What it adds is
// worked out on the screen's own numbers: the sky there as drawn, and the same with the point in it.
const STAR_VERT = `
${AIR_GLSL}
${NIGHT_GLSL}
${SKYLOOK_GLSL}
${VEIL_GLSL}
${POINT_VEILS_GLSL}
uniform float uAirCurve; uniform float uAirExp; uniform float uAirAdapt;
${SHOW_GLSL}
uniform vec3 uAirKey;
${TRUE_SKY_GLSL}
attribute float aLux; attribute vec3 aCol; attribute float aKind;     // its light above the air (lux); its colour (unit luminance); 0 a star, 1 a planet
uniform mat3 uJ2W; uniform vec3 uAb; uniform float uTime; uniform vec2 uView; uniform float uDip; uniform float uMoonCut; uniform float uSunCut; uniform float uShowLight;
varying vec3 vInc; varying vec2 vAt; varying vec3 vSky; varying vec3 vFrame;
float hash(float n) { return fract(sin(n) * 43758.5453123); }
float noise(float x) { float i = floor(x), t = fract(x); return mix(hash(i), hash(i + 1.0), t * t * (3.0 - 2.0 * t)) * 2.0 - 1.0; }
float gauss(float x) { return (noise(x) + 0.5 * noise(x * 2.31 + 17.0)) * 1.72; }     // about one standard deviation
void main() {
  vInc = vec3(0.0); vSky = vec3(0.0); vFrame = vec3(0.0); vAt = vec2(-1.0e4);
  vec3 j = normalize(position + uAb * (1.0 - aKind)), w = uJ2W * j;
  // the air's lift, from its true height
  float alt = degrees(asin(clamp(w.y, -1.0, 1.0))), up = radians(alt + nightLift(alt));
  vec2 hz = normalize(w.xz + vec2(1.0e-9, 0.0));
  vec3 d = vec3(hz.x * cos(up), sin(up), hz.y * cos(up));
  vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * d, 1.0);
  gl_Position = p.xyww; gl_PointSize = 0.0;
  // under the sea's edge, behind the eye, or behind the Moon or the Sun: nothing
  if (d.y < uDip || p.w <= 0.0 || dot(d, uMoonDir) > uMoonCut || dot(d, uSun) > uSunCut) return;
  // its light at the eye: through the air, twinkling (each colour apart low down)
  vec3 T = airT(uH, d.y);
  float sig = nightTwinkle(d.y) * (1.0 - aKind), seed = float(gl_VertexID) * 7.13, rho = clamp(1.6 * d.y + 0.15, 0.0, 1.0), g = gauss(uTime * 4.0 + seed);
  vec3 tw = exp(sig * (rho * g + sqrt(1.0 - rho * rho) * vec3(gauss(uTime * 4.0 + seed + 101.0), gauss(uTime * 4.0 + seed + 203.0), gauss(uTime * 4.0 + seed + 307.0))) - 0.5 * sig * sig);
  vec3 E = aLux * aCol * T * tw;
  float El = dot(E, N_LUMA);
  // the sky behind it, as drawn, and the luminance it is seen against (the veils as light: near the Moon its glare puts
  // the faint stars out as its light does, whatever the eye makes of the glare itself)
  vec3 behind = skyAir(d, T) + skyBeyond(d, T);
  vSky = behind + skyVeils(d, true); vFrame = skyVeilsFrame(d, true);
  float B = dot(behind + skyVeilsLight(d, true), N_LUMA) / max(uAirExp, 1.0e-30);
  float k = El / nightThreshold(max(B, uAirAdapt)), peak;
  if (uShowLight > 0.5) peak = El * uAirExp;                          // &stars=light: its light as it falls (the splat spreads it)
  else { if (k < 0.05) return; peak = nightPointScale(k) * max(N_PFLOOR, N_PWEBER * dot(airShow(vSky) + vFrame, N_LUMA)) / N_PMID; }
  // its colour: none to the rods; the cones' from ten thresholds to a hundred, and all of it in day vision
  float sat = max(nightRods(uAirAdapt), smoothstep(N_PCOLOUR.x, N_PCOLOUR.y, log(max(k, 1.0e-6)) * 0.434294482));
  vInc = mix(N_RODWHITE, E / max(El, 1.0e-30), sat) * peak;
  vAt = (p.xy / p.w * 0.5 + 0.5) * uView;
  gl_PointSize = 7.0;
}`;
const STAR_FRAG = `
uniform float uAirCurve; uniform float uAirExp; uniform float uAirAdapt; uniform float uShowLight; uniform float uPixSr;
${SHOW_GLSL}
vec3 encode(vec3 c) { c = clamp(c, 0.0, 1.0); return mix(pow(c, vec3(0.41666)) * 1.055 - vec3(0.055), c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }
varying vec3 vInc; varying vec2 vAt; varying vec3 vSky; varying vec3 vFrame;
void main() {
  float w = nightPixel(gl_FragCoord.xy - vAt);
  if (w < 1.0e-4) discard;
  vec3 s0 = airShow(vSky) + vFrame, s1 = uShowLight > 0.5 ? airShow(vSky + vInc * w / uPixSr) + vFrame : s0 + vInc * w;
  gl_FragColor = vec4(encode(s1) - encode(s0), 1.0);                // added to what the dome drew there: the sky with the point in it
}`;
// A PLANET AS A GLOBE (solar/globes.js): a small square of the sky round where the body is seen, drawn after the dome and
// the stars and before the sea. Each of its pixels is a look, kept as its offset from the body's middle in units of the
// limb (so a body a hundred-thousandth of the sky across is drawn as exactly as one that fills the picture); the look
// meets the body's true shape, reads its map there and is lit by the Sun with the body's law. What is behind (the Milky
// Way, a star) is hidden; the air's own light and the eye's veils lie over it as they lie over the dome. Its light is
// shown as the Moon's is: in its own frame once it stands far over the level the eye is adapted to (globes.js LOOK).
const GLOBE_VERT = `
${AIR_GLSL}
${NIGHT_GLSL}
${SKYLOOK_GLSL}
${VEIL_GLSL}
${POINT_VEILS_GLSL}
uniform vec3 uAirKey;
${TRUE_SKY_GLSL}
uniform vec3 uGDir; uniform vec3 uGE1; uniform vec3 uGE2; uniform float uGPad;     // toward where it is seen; the picture's right and up there, by the limb's tangent; how far past the limb the square reaches
varying vec2 vP; varying vec3 vD; varying vec3 vSky; varying vec3 vFrame; varying vec3 vThrough;
void main() {
  vP = position.xy * uGPad; vD = uGDir + vP.x * uGE1 + vP.y * uGE2;
  vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * normalize(vD), 1.0);
  gl_Position = p.xyww;
  // the air in front of it and the veils over it: one value for so small a piece of sky
  vThrough = airT(uH, uGDir.y);
  vSky = skyAir(uGDir, vThrough) + skyVeils(uGDir, false); vFrame = skyVeilsFrame(uGDir, false);
}`;
const GLOBE_FRAG = `
uniform float uAirCurve; uniform float uAirExp; uniform float uAirAdapt;
${SHOW_GLSL}
${GLOBE_GLSL}
${RING_GLSL}
uniform float uGSunK; uniform float uGGain; uniform float uGShow; uniform float uGLin; uniform float uGShare;
uniform vec3 uSun; uniform vec3 uMoonDir; uniform vec2 uGCut;     // where the Moon and the Sun are seen; how wide each is (its chord) where it stands in front of the body (-1: it does not)
uniform float uRingOn; uniform float uRingSub;                    // a ringed body (Saturn); how many looks a side its pixels take
varying vec2 vP; varying vec3 vD; varying vec3 vSky; varying vec3 vFrame; varying vec3 vThrough;
vec3 keepHue(vec3 c) { float Y = min(dot(c, N_LUMA), 1.0), top = max(c.r, max(c.g, c.b)); return top > 1.0 ? mix(c, vec3(Y), clamp((top - 1.0) / max(top - Y, 1.0e-6), 0.0, 1.0)) : c; }
vec3 screenOf(vec3 c) { c = clamp(c, 0.0, 1.0); return mix(pow(c, vec3(0.41666)) * 1.055 - vec3(0.055), c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }
void main() {
  // A RINGED BODY: its globe and its rings in one square, the rings translucent. The pixel's light is summed over its looks
  // and shown once; what is behind (a star, a moon farther off) shows through by what the rings let pass, so the square is
  // drawn premultiplied: what it adds, as the screen holds it, and how much of what is there it keeps
  if (uRingOn > 0.5) {
    vec4 R = ringedPixel(vP, uRingSub);
    vec3 d = normalize(vD);
    if (length(d - uMoonDir) < uGCut.x || length(d - uSun) < uGCut.y) discard;
    float keep = clamp(R.a, 0.0, 1.0);
    if (keep > 0.9999) discard;
    vec3 Ls = R.rgb * vThrough * (uGSunK * uGGain);
    vec3 on = keepHue(airShow(vSky + (1.0 - uGLin) * Ls) + uGLin * uGShow * Ls + vFrame), off = keepHue(airShow(vSky) + vFrame);
    gl_FragColor = vec4((screenOf(on) - keep * screenOf(off)) * uGShare, (1.0 - keep) * uGShare);
    return;
  }
  float b2; vec3 lit = globeLight(vP, b2);
  // the limb's own pixel is shared with the sky by how much of it the body covers; the whole by how much of the body
  // is the sphere yet (globes.js GROW: its point goes out by the same share)
  float b = sqrt(b2), on = clamp((1.0 - b) / max(fwidth(b), 1.0e-6) + 0.5, 0.0, 1.0) * uGShare;
  // the Moon is nearer than any planet, and the Sun than one beyond it: behind either disc a body is not seen (a planet
  // crossing in front of the Sun is: its dark side, and the air's light over it)
  vec3 d = normalize(vD);
  if (length(d - uMoonDir) < uGCut.x || length(d - uSun) < uGCut.y) discard;
  if (on <= 0.0) discard;
  lit *= vThrough * (uGSunK * uGGain);
  gl_FragColor = vec4(keepHue(airShow(vSky + (1.0 - uGLin) * lit) + uGLin * uGShow * lit + vFrame), on);
  #include <colorspace_fragment>
}`;

const half = (lut) => { const a = new Uint16Array(lut.data.length); for (let i = 0; i < a.length; i += 1) a[i] = THREE.DataUtils.toHalfFloat(Math.min(lut.data[i], 65000)); return a; };
// a table from air.js as a texture: half floats, which every machine can read between (`whole`: whole floats where
// the machine can read between those too; the multiple scattering under a set Sun is smaller than a half float holds)
function table(lut, whole = false) {
  const t = whole ? new THREE.DataTexture(lut.data, lut.w, lut.h, THREE.RGBAFormat, THREE.FloatType) : new THREE.DataTexture(half(lut), lut.w, lut.h, THREE.RGBAFormat, THREE.HalfFloatType);
  t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = false; t.needsUpdate = true;
  return t;
}
const target = (w, h) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping, depthBuffer: false, stencilBuffer: false, generateMipmaps: false });

const curveOf = (search) => { try { const c = new URLSearchParams(search || '').get('curve'); return CURVES.includes(c) ? c : EYE.curve; } catch { return EYE.curve; } };
const evOf = (search) => { try { const v = parseFloat(new URLSearchParams(search || '').get('ev')); return Number.isFinite(v) ? Math.max(-14, Math.min(6, v)) : 0; } catch { return 0; } };
// `&stars=light` beside ?sky=true: each point drawn as its light falling on its pixels, through the same curve as the
// sky (as a camera would record it), instead of by the eye's thresholds: for comparing, as `&curve=` is
const starsOf = (search) => { try { return new URLSearchParams(search || '').get('stars') === 'light' ? 'light' : 'eye'; } catch { return 'eye'; } };
// can this machine draw it? (WebGL 2, and tables of half floats it can draw into)
export function canDrawTrueSky(renderer) {
  try { return !!renderer.capabilities.isWebGL2 && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float')); } catch { return false; }
}

// createTrueSky({ renderer, lite, lat, lon, ground }): the sky over (lat, lon). `ground` (the island's) says where
// the land stands between the eye and the key light. What comes back: `dome` (to add to the scene), `fog` (to set as
// the scene's: its numbers are not used, it only says "this scene has air"), and
//   update({ camera, t, key, fill, sea, scene, indoor }) once a frame, before the picture: the tables, the lights,
//   the exposure, the wrapped sky, the stars; it adopts whatever materials have come into the scene
//   pictures('milkyWay' or 'moon', or both): asks for the Milky Way's picture and for the Moon's face (1.9 MB in all), once; a
//   promise, kept when they have come. They are asked for at once, unless the place says `later`: then when it calls for them
//   state: what view.js and the buildings ask after (the key's and the sky's colours in the picture's units, how
//   far into the night it is), and read(): the numbers, for the probes
export function createTrueSky({ renderer, lite = false, lat, lon, ground = null, later = false, shade = null }) {
  const day = createDaylight({ lat, lon, stars: STARS, shade }), size = lite ? LUT.lite : LUT, [SW, SH] = size.SKY, [AN, AW] = size.AP;
  const t0 = performance.now();
  const tT = table(transmittanceLUT()), tM = table(multiScatteringLUT(), renderer.extensions.has('OES_texture_float_linear')), made = performance.now() - t0;
  const skyRT = target(SW, SH), moonRT = target(SW, SH), apRT = target(AN * AW, AW), wrapRT = target(256, 128);
  wrapRT.texture.mapping = THREE.EquirectangularReflectionMapping;
  // the night's own textures: the Milky Way (fetched; until it comes, a black one) and the zodiacal light's grid
  const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, THREE.RGBAFormat); black.needsUpdate = true;
  const zl = new THREE.DataTexture(Uint16Array.from(zodiacalGrid(), (x) => THREE.DataUtils.toHalfFloat(x)), ZL_GRID.w, ZL_GRID.h, THREE.RedFormat, THREE.HalfFloatType);
  zl.magFilter = zl.minFilter = THREE.LinearFilter; zl.wrapS = zl.wrapT = THREE.ClampToEdgeWrapping; zl.generateMipmaps = false; zl.needsUpdate = true;
  let mw = null, mwState = 'waiting';
  const scat = glowScatter();
  const NIGHT = {
    uMW: { value: black }, uZL: { value: zl }, uW2J: { value: new THREE.Matrix3() }, uSunLon: { value: 0 }, uNightH: { value: 0.002 },
    uGlowMean: { value: new THREE.Vector3() }, uScat: { value: Array.from({ length: SCAT_N }, (_, i) => new THREE.Vector3(scat.table[3 * i], scat.table[3 * i + 1], scat.table[3 * i + 2])) }, uLiftK: { value: 1 },
  };
  const picture = (href, come, failed) => new Promise((done) => new THREE.ImageBitmapLoader().setOptions({ premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).load(href, (bitmap) => { come(bitmap); done(); }, undefined, (e) => { failed(e); done(); }));
  const milkyWay = () => picture(new URL('./solar/milkyway-cube.jpg', import.meta.url).href, (bitmap) => {
    if (mwState === 'gone') { bitmap.close?.(); return; }
    mw = new THREE.Texture(bitmap); mw.colorSpace = THREE.NoColorSpace; mw.flipY = false; mw.generateMipmaps = false; mw.magFilter = mw.minFilter = THREE.LinearFilter; mw.wrapS = mw.wrapT = THREE.ClampToEdgeWrapping; mw.needsUpdate = true;
    NIGHT.uMW.value = mw; mwState = 'drawn';
  }, (e) => { mwState = 'failed'; console.error('[sky] the Milky Way could not be fetched', e); });
  // the Moon's face (moonmaps.js): its albedo, read as sRGB so that the GPU filters it in light, and its relief, read as
  // its bytes are; each with its smaller levels, so a face 17 pixels across neither sparkles nor shimmers. Until they
  // come, a Moon of the near side's mean albedo, smooth.
  const moonState = { albedo: 'waiting', relief: 'waiting' }, moonTex = { albedo: null, relief: null };
  const enc = (x) => Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055));
  const albedo0 = new THREE.DataTexture(new Uint8Array([...MOON_MAPS.rhoMean.map((r) => enc(r / MOON_MAPS.RHO_MAX)), 255]), 1, 1, THREE.RGBAFormat);
  albedo0.colorSpace = THREE.SRGBColorSpace; albedo0.needsUpdate = true;
  const relief0 = new THREE.DataTexture(new Uint8Array([128, 128, Math.round(255 * -MOON_MAPS.H0 / (MOON_MAPS.H1 - MOON_MAPS.H0)), 255]), 1, 1, THREE.RGBAFormat); relief0.needsUpdate = true;
  const MOON_U = { uMoonAlbedo: { value: albedo0 }, uMoonRelief: { value: relief0 }, uMoonFrame: { value: new THREE.Matrix3() }, uMoonSun: { value: new THREE.Vector3(0, 0, 1) }, uMoonEarth: { value: new THREE.Vector3(1, 0, 0) },
    uMoonEye: { value: new THREE.Vector3(1, 0, 0) }, uMoonSunK: { value: 0 }, uMoonEarthK: { value: new THREE.Vector3() }, uMoonKm: { value: 384400 }, uMoonSunR: { value: 0.00465 },
    uMoonMarch: { value: new THREE.Vector2(lite ? MARCH.lite : MARCH.steps, marchGrowth(lite ? MARCH.lite : MARCH.steps)) } };
  const moonLoaded = (key, srgb) => (bitmap) => {
    if (moonState[key] === 'gone') { bitmap.close?.(); return; }
    const t = new THREE.Texture(bitmap); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.flipY = false; t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true;
    moonTex[key] = t; MOON_U[key === 'albedo' ? 'uMoonAlbedo' : 'uMoonRelief'].value = t; moonState[key] = 'drawn';
  };
  const moonPictures = () => Promise.all([
    picture(new URL('./solar/moon-albedo.jpg', import.meta.url).href, moonLoaded('albedo', true), (e) => { moonState.albedo = 'failed'; console.error('[sky] the Moon\'s albedo could not be fetched', e); }),
    picture(new URL('./solar/moon-relief.png', import.meta.url).href, moonLoaded('relief', false), (e) => { moonState.relief = 'failed'; console.error('[sky] the Moon\'s relief could not be fetched', e); }),
  ]);
  const asked = {}, ask = { milkyWay() { mwState = 'fetching'; return milkyWay(); }, moon() { moonState.albedo = moonState.relief = 'fetching'; return moonPictures(); } };
  const pictures = (which) => Promise.all(Object.keys(ask).filter((k) => !which || k === which).map((k) => (asked[k] ||= ask[k]())));
  if (!later) pictures();
  const face = createMoonFace(), moonView = { X: 0, gainS: 1, gainE: 1, show: 1, linear: 0, k: 0, through: 0 };
  const common = { uAirT: { value: tT }, uAirMS: { value: tM } };
  const SKYGAIN = { value: 0 }, MOONGAIN = { value: 0 }, NIGHTGAIN = { value: 0 }, GLARE_U = { value: new THREE.Vector3() };
  const LOOK = { uSkyView: { value: skyRT.texture }, uMoonView: { value: moonRT.texture }, uSkySize: { value: new THREE.Vector2(SW, SH) }, uH: { value: 0.002 }, uSun: SHARED.uAirSun, uMoonDir: { value: new THREE.Vector3(0, -1, 0) } };
  const BRIGHT_U = { uBright: { value: Array.from({ length: BRIGHT }, () => new THREE.Vector4()) }, uBrightReach: { value: new Array(BRIGHT).fill(0) }, uBrightN: { value: 0 } };
  const EYE_U = { uAirCurve: SHARED.uAirCurve, uAirExp: SHARED.uAirExp, uAirAdapt: SHARED.uAirAdapt, uAirHeld: SHARED.uAirHeld, uAirMag: SHARED.uAirMag, uAirReach: SHARED.uAirReach, uAirVeilK: SHARED.uAirVeilK, uAirVeilS: SHARED.uAirVeilS, uAirVeilW: SHARED.uAirVeilW, uAirKey: SHARED.uAirKey };
  const TRUE_U = { uGain: SKYGAIN, uMoonGain: MOONGAIN, uNightGain: NIGHTGAIN, uGlare: GLARE_U };
  const U = {
    sky: { ...common, uH: { value: 0.002 }, uSunUp: { value: 1 }, uSize: { value: new THREE.Vector2(SW, SH) }, uSteps: { value: size.STEPS }, uNorm: { value: 1 } },
    ap: { ...common, ...NIGHT, uCam: SHARED.uAirCam, uProj: SHARED.uAirProj, uH: LOOK.uH, uSunW: SHARED.uAirSun, uAp: { value: new THREE.Vector3(AN, AW, lite ? 1 : 2) }, uSunAmt: { value: 1 }, uMoonW: LOOK.uMoonDir, uMoonAmt: { value: new THREE.Vector3() }, uGlowAP: { value: new THREE.Vector3() } },
  };
  U.moon = { ...U.sky, uSunUp: { value: 0 }, uNorm: { value: 1 } };
  U.wrap = { ...common, ...NIGHT, ...LOOK, uSize: { value: new THREE.Vector2(256, 128) }, uUnder: { value: new THREE.Vector3() }, uSunAmt: { value: 1 }, uMoonAmt: { value: new THREE.Vector3() }, uNightAmt: { value: 0 } };
  U.dome = { ...common, ...NIGHT, ...LOOK, ...BRIGHT_U, ...EYE_U, ...TRUE_U, uSunTrue: { value: new THREE.Vector3(0, 1, 0) }, uSunGain: { value: 0 }, uSunRad: { value: 0.00465 }, uRefr: NIGHT.uLiftK, uLimb: { value: new THREE.Vector3(...SUN.limb) },
    uMoonTrue: { value: new THREE.Vector3(0, -1, 0) }, uMoonRad: { value: 0 }, ...MOON_U, uMoonGainS: { value: 1 }, uMoonGainE: { value: 1 }, uMoonShow: { value: 1 }, uMoonLin: { value: 0 } };
  const pass = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ uniforms, vertexShader: QUAD_VERT, fragmentShader, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
  const mSky = pass(SKYVIEW_FRAG, U.sky), mMoon = pass(SKYVIEW_FRAG, U.moon), mAp = pass(AP_FRAG, U.ap), mWrap = pass(WRAP_FRAG, U.wrap);
  const quadGeo = new THREE.BufferGeometry(); quadGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const quad = new THREE.Mesh(quadGeo, mSky), quadScene = new THREE.Scene(), quadCam = new THREE.Camera(); quad.frustumCulled = false; quadScene.add(quad);
  const run = (material, rt) => { const was = renderer.getRenderTarget(); quad.material = material; renderer.setRenderTarget(rt); renderer.render(quadScene, quadCam); renderer.setRenderTarget(was); };

  const domeGeo = new THREE.IcosahedronGeometry(1, 5);
  const domeMat = new THREE.ShaderMaterial({ uniforms: U.dome, vertexShader: DOME_VERT, fragmentShader: DOME_FRAG, side: THREE.BackSide, depthWrite: false, fog: false, dithering: true });
  // drawn after everything solid (it lies at the far end of the depth), so the GPU skips every pixel the land and the
  // things on it have covered; the see-through things (the sea, the stars, glass) come after it as before
  const dome = new THREE.Mesh(domeGeo, domeMat); dome.frustumCulled = false; dome.renderOrder = 1000; dome.scale.setScalar(50000);
  ADOPTED.add(domeMat);
  const fog = new THREE.Fog(0x000000, 1e9, 2e9);

  // ---- the stars and the planets: one set of points, the planets last (put where the clockwork sees them, twice a second)
  const NS = STARS.length / STAR_FIELDS, NP = day.light.planets.length, NM = day.light.moons.length;      // the stars, the planets, the moons seen as points
  let field = starField(STARS, yearsOf(when()), STAR_FIELDS);
  const starGeo = new THREE.BufferGeometry(), pos = new Float32Array(3 * (NS + NP + NM)), lux = new Float32Array(NS + NP + NM), col = new Float32Array(3 * (NS + NP + NM)), kind = new Float32Array(NS + NP + NM);
  pos.set(field.dir); lux.set(field.lux); col.set(field.col); kind.fill(1, NS);
  starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); starGeo.setAttribute('aLux', new THREE.BufferAttribute(lux, 1)); starGeo.setAttribute('aCol', new THREE.BufferAttribute(col, 3)); starGeo.setAttribute('aKind', new THREE.BufferAttribute(kind, 1));
  const STAR_U = { ...common, ...NIGHT, ...LOOK, ...BRIGHT_U, ...EYE_U, ...TRUE_U, uJ2W: { value: new THREE.Matrix3() }, uAb: { value: new THREE.Vector3() }, uTime: { value: 0 }, uView: { value: new THREE.Vector2(1, 1) }, uDip: { value: 0 },
    uMoonCut: { value: 2 }, uSunCut: { value: 2 }, uShowLight: { value: 0 }, uPixSr: { value: 1 } };
  const starMat = new THREE.ShaderMaterial({ uniforms: STAR_U, vertexShader: STAR_VERT, fragmentShader: STAR_FRAG, transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, fog: false, toneMapped: false });
  ADOPTED.add(starMat);
  const stars = new THREE.Points(starGeo, starMat); stars.frustumCulled = false; stars.renderOrder = -9;
  // the brightest stars, whose veils the sky draws with the planets': those under V 1.5
  const brightStars = []; for (let i = 0; i < NS; i += 1) if (STARS[i * STAR_FIELDS + 5] < 1.5) brightStars.push(i);

  // ---- the planets, their moons and the dwarfs as globes (solar/globes.js): for each, a square of sky that is drawn only
  // while the body is seen more than a pixel or two across. Its map, if it has one, is asked for when it is large enough
  // to show it, once. `fade`: how much of a body is still its point (a planet's point's light, and its veil, go out as
  // the sphere comes in, and so do the five moons' points, daylight.js MOON_POINTS; the other moons and the dwarfs have
  // no point)
  const globes = createGlobes(GLOBES, { lat, lon }), globeGeo = new THREE.PlaneGeometry(2, 2), planetFade = new Float32Array(NP).fill(1), moonFade = new Float32Array(NM).fill(1);
  const v3u = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) });
  const globeLook = () => ({ uGMap: { value: black }, uGMean: v3u(), uGMapIn: { value: 0 }, uGRhoMax: { value: 1 }, uGTexel: { value: 1 }, uGMid: v3u(1), uGA1: v3u(0, 1), uGA2: v3u(0, 0, 1), uGNum: v3u(1), uGDist: { value: 1e6 }, uGSquash: v3u(1, 1, 1), uGSun: v3u(0, 0, 1), uGMinnaert: { value: 0 },
    uRing: { value: black }, uRingK: { value: 0 }, uRingSunR: { value: 0.0005 } });
  // the rings' strip (ringmaps.js) as a texture: 2048 texels by radius, with its smaller levels; made when a ringed body is
  // first drawn (its numbers came with the sky's modules; nothing is fetched for it)
  // Its smaller levels are globes.js's (each keeps the rings' light at the slant they are seen and lit at), remade when
  // that slant moves by a tenth (from the Earth, over weeks)
  let ringTex = null;
  const ringTexture = (m) => {
    const levels = ringLevels(m);
    if (ringTex && ringTex.mipmaps === levels) return ringTex;
    const S = ringStrip();
    if (!ringTex) {
      ringTex = new THREE.DataTexture(S.bytes, S.n, 1, THREE.RGBAFormat, THREE.UnsignedByteType);
      ringTex.colorSpace = THREE.NoColorSpace; ringTex.generateMipmaps = false; ringTex.minFilter = THREE.LinearMipmapLinearFilter; ringTex.magFilter = THREE.LinearFilter;
      ringTex.wrapS = ringTex.wrapT = THREE.ClampToEdgeWrapping;
    }
    ringTex.mipmaps = levels; ringTex.needsUpdate = true;
    return ringTex;
  };
  const lookInto = (u, id, V, sun) => {
    const M = GLOBE_MAPS[id];
    u.uGMid.value.set(V.mid[0], V.mid[1], V.mid[2]); u.uGA1.value.set(V.a1[0], V.a1[1], V.a1[2]); u.uGA2.value.set(V.a2[0], V.a2[1], V.a2[2]); u.uGNum.value.set(V.num[0], V.num[1], V.num[2]);
    u.uGDist.value = V.dist; u.uGSquash.value.set(V.squash[0], V.squash[1], V.squash[2]); u.uGSun.value.set(sun[0], sun[1], sun[2]);
    u.uGMean.value.set(M.rhoMean[0], M.rhoMean[1], M.rhoMean[2]); u.uGRhoMax.value = M.RHO_MAX; u.uGMinnaert.value = M.law === MINNAERT ? M.k : 0;
  };
  const GLOBE = globes.list.map((g) => {
    const ringed = RINGED.includes(g.id);
    const u = { ...common, ...NIGHT, ...LOOK, ...BRIGHT_U, ...EYE_U, ...TRUE_U, ...globeLook(), uGDir: v3u(0, 1), uGE1: v3u(1), uGE2: v3u(0, 0, -1), uGPad: { value: 1 }, uGCut: { value: new THREE.Vector2(-1, -1) }, uGSunK: { value: 0 }, uGGain: { value: 1 }, uGShow: { value: 1 }, uGLin: { value: 0 }, uGShare: { value: 0 }, uRingOn: { value: ringed ? 1 : 0 }, uRingSub: { value: 1 } };
    const material = new THREE.ShaderMaterial({ uniforms: u, vertexShader: GLOBE_VERT, fragmentShader: GLOBE_FRAG, transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, fog: false, toneMapped: false });
    // a ringed body's square is drawn premultiplied (its fragment says what it adds and how much of what is behind it keeps)
    if (ringed) Object.assign(material, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
    ADOPTED.add(material);
    const mesh = new THREE.Mesh(globeGeo, material); mesh.frustumCulled = false; mesh.renderOrder = -8; mesh.visible = false;
    return { id: g.id, g, u, material, mesh, i: day.light.planets.findIndex((p) => p.id === g.id), mi: day.light.moons.findIndex((m) => m.id === g.id), map: 'none', tex: null, mapIn: 0, fade: 1, X: 0, gain: 1, show: 1, lin: 0 };
  });
  // a body's map, asked for once (src/game/solar/maps/): read as sRGB so that the GPU filters it in light, with its
  // smaller levels (a disc of a few pixels is its mean, and the detail comes as it grows)
  function askMap(G) {
    if (G.map !== 'none' || !GLOBE_MAPS[G.id].file) return;      // (a body with no map wears its albedo and colour)
    G.map = 'fetching';
    moonLoader.load(new URL('./solar/' + GLOBE_MAPS[G.id].file, import.meta.url).href, (bitmap) => {
      if (G.map === 'gone') { bitmap.close?.(); return; }
      const t = new THREE.Texture(bitmap); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.generateMipmaps = true;
      t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true;
      G.tex = t; G.u.uGMap.value = t; G.map = 'drawn';
    }, undefined, (e) => { G.map = 'failed'; console.error('[sky] the map of ' + G.id + ' could not be fetched', e); });
  }

  // the key light in sight: seven marks on its disc (its middle, and six round it), far off along the way to it. They
  // are drawn after everything solid, writing nothing; each asks the GPU whether any of it showed
  const gl = renderer.getContext(), marks = new THREE.Group(), markGeo = new THREE.CircleGeometry(1, 6);
  const markMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: true, transparent: true, fog: false });
  ADOPTED.add(markMat);
  const MARKS = [[0, 0], ...[0, 1, 2, 3, 4, 5].map((k) => [0.6 * Math.cos(k * Math.PI / 3), 0.6 * Math.sin(k * Math.PI / 3)])].map(([a, b]) => {
    const mesh = new THREE.Mesh(markGeo, markMat), q = { a, b, mesh, query: gl.createQuery(), open: false, asked: false, shows: 1 };
    mesh.renderOrder = 45; mesh.frustumCulled = false;
    mesh.onBeforeRender = () => { if (!q.asked && !q.open && q.query) { gl.beginQuery(gl.ANY_SAMPLES_PASSED, q.query); q.open = true; } };
    mesh.onAfterRender = () => { if (q.open) { gl.endQuery(gl.ANY_SAMPLES_PASSED); q.open = false; q.asked = true; } };
    marks.add(mesh);
    return q;
  });
  marks.visible = false;
  const pmrem = new THREE.PMREMGenerator(renderer);
  let envRT = null;

  const R = new THREE.Vector3(), Uu = new THREE.Vector3(), B = new THREE.Vector3(), buf = new THREE.Vector2(), fwd = [0, 0, -1], rgt = [1, 0, 0], upv = [0, 1, 0];
  const S3 = new THREE.Vector3(), E1 = new THREE.Vector3(), E2 = new THREE.Vector3(), P3 = new THREE.Vector3(), col3 = [0, 0, 0];
  // how much of the key light's disc is in sight of the eye: the marks' answers while it is in the picture (they are
  // a frame or two old); out of the picture, only whether the land stands in the way
  function inSight(camera, s, radius) {
    S3.set(s[0], s[1], s[2]);
    P3.copy(S3).multiplyScalar(1000).add(camera.position).project(camera);
    const framed = S3.dot(camera.getWorldDirection(E1)) > 0 && Math.abs(P3.x) < 0.98 && Math.abs(P3.y) < 0.98;
    marks.visible = framed;
    let shows = 0;
    for (const q of MARKS) {
      if (q.asked && gl.getQueryParameter(q.query, gl.QUERY_RESULT_AVAILABLE)) { q.shows = gl.getQueryParameter(q.query, gl.QUERY_RESULT) ? 1 : 0; q.asked = false; }
      shows += q.shows;
    }
    if (!framed) return hidden(camera.position, s) ? 0 : 1;
    // the marks stand most of the way to the far end of the eye's reach, each on its place of the disc, facing the eye
    // (a planet, a point, is given a disc of a twentieth of a degree: a pixel or two)
    const far = camera.far * 0.8, rad = Math.max(radius, 0.05) * D2R;
    E1.set(-s[2], 0, s[0]); if (E1.lengthSq() < 1e-8) E1.set(1, 0, 0); E1.normalize(); E2.crossVectors(S3, E1).normalize();
    for (const q of MARKS) {
      q.mesh.position.copy(S3).addScaledVector(E1, q.a * rad).addScaledVector(E2, q.b * rad).normalize().multiplyScalar(far).add(camera.position);
      q.mesh.quaternion.copy(camera.quaternion); q.mesh.scale.setScalar(far * rad * 0.25);
    }
    return shows / MARKS.length;
  }
  let lastT = NaN, frame = 0, adapted = 0, sceneL = 0, exposure = 0, sight = 1, skyAt = null, moonAt = null, wrapAt = null, seen = 0, cpu = 0, planetsAt = NaN, keyWas = '', brightList = [];
  const state = { sunCol: new THREE.Color(), skyCol: new THREE.Color(), night: 0, env: 1, exposure: 0 };
  // is the land between the eye and the key light? (a walk out along the light's way, the steps growing)
  function hidden(p, s) {
    if (ground?.hides) return ground.hides(p, s);          // (a place with walls says for itself: city/stage.js)
    if (!ground || s[1] > 0.6) return false;
    for (let dist = 6; dist < 30000; dist *= 1.3) { const y = p.y + s[1] * dist; if (y > 900) return false; if (ground.height(p.x + s[0] * dist, p.z + s[2] * dist) > y) return true; }
    return false;
  }
  const moved = (was, alt, h, eps) => !was || Math.abs(was.alt - alt) > eps || Math.abs(was.h - h) > Math.max(0.001, 0.02 * was.h);
  const HZ = new Array(9), AB = [0, 0, 0], v3 = [0, 0, 0], T3 = [0, 0, 0], SP = {};
  // THE MOON, each frame (moon.js): its own axes as it is turned, what lights it, and how the eye looking at it sees it
  function moonFace(L, now) {
    const M = L.moon, F = face.at(now, L, lat, lon), u = U.dome, fr = F.frame;
    u.uMoonFrame.value.set(fr[0], fr[1], fr[2], fr[3], fr[4], fr[5], fr[6], fr[7], fr[8]);
    u.uMoonSun.value.set(F.sun[0], F.sun[1], F.sun[2]); u.uMoonEarth.value.set(F.earth[0], F.earth[1], F.earth[2]); u.uMoonEye.value.set(F.eye[0], F.eye[1], F.eye[2]);
    u.uMoonSunK.value = F.sunLux * F.phiSun / Math.PI * exposure * (M.face ?? 1);          // (M.face: less than 1 while the Earth's shadow is on it)
    const e = F.earthLux * F.phiEarth / Math.PI * exposure; u.uMoonEarthK.value.set(e * EARTH_COLOUR[0], e * EARTH_COLOUR[1], e * EARTH_COLOUR[2]);
    u.uMoonKm.value = F.distance; u.uMoonSunR.value = F.sunRadius;
    // each face's mean brightness through the air, over the adapted level's own scene value k, as the eye sees it
    const k = exposure * Math.max(adapted, EYE.floor), through = M.lux > 0 ? luminance(M.direct) / M.lux : 0;
    const xs = exposure * through * F.litMean * Math.max(1e-4, M.face ?? 1), xe = exposure * through * F.earthMean, X = adaptedLight(xs, k);
    moonView.k = k; moonView.through = through; moonView.X = X; moonView.gainS = xs > 0 ? X / xs : 1; moonView.gainE = xe > 0 ? adaptedLight(xe, k) / xe : 1;
    moonView.show = faceScale(X, api.curve); moonView.linear = linearShare(X);
    u.uMoonGainS.value = moonView.gainS; u.uMoonGainE.value = moonView.gainE; u.uMoonShow.value = moonView.show; u.uMoonLin.value = moonView.linear;
    // its glare, when it is the key, is seen the same way
    const moonKey = L.key && L.key.id === 'moon';
    SHARED.uAirVeilK.value = moonKey ? k : 0; SHARED.uAirVeilS.value = moonView.show; SHARED.uAirVeilW.value = moonKey ? moonView.linear : 0;
  }

  // THE PLANETS AS GLOBES, each frame (globes.js): how large each is seen; for one that is more than a point, where it
  // is seen, the look at its true shape, the Sun's light on it and how the eye sees its face (as the Moon's: LOOK)
  let globesMoved = false;
  function globesFace(L, now, camera, dt) {
    const pixel = 2 * Math.tan(camera.fov * D2R / 2) / buf.y;      // a pixel's width at the picture's middle (radians)
    globes.at(now, L, HZ, pixel);
    const k = exposure * Math.max(adapted, EYE.floor), dip = -Math.sqrt(2 * L.height / AIR.ground) - 0.0005;
    // how far from the middle of the picture a body can stand and still be in it (its corner, and a fifth more)
    const pe = camera.projectionMatrix.elements, fw = SHARED.uAirCam.value[2], wide = 1.2 * Math.atan(Math.hypot(1 / pe[0], 1 / pe[5]));
    let faded = globesMoved; globesMoved = false;
    for (const G of GLOBE) {
      const g = G.g, u = G.u, fade = 1 - g.share;
      // drawn while it is more than a point, over the sea's edge and in the picture (a telescope on Jupiter asks for no map of Mars)
      const on = g.share > 0 && g.seen[1] > dip && g.seen[0] * fw.x + g.seen[1] * fw.y + g.seen[2] * fw.z > Math.cos(Math.min(Math.PI, wide + g.view.limb));
      if (Math.abs(fade - G.fade) > 1e-4) { G.fade = fade; faded = true; }
      if (G.i >= 0) planetFade[G.i] = G.fade; else if (G.mi >= 0) moonFade[G.mi] = G.fade;
      G.mesh.visible = on && api.debug.globes;
      if (G.map === 'drawn' && G.mapIn < 1) G.mapIn = Math.min(1, G.mapIn + (dt || 1) / MAP_IN);
      if (!on) continue;
      if (g.pixels >= GROW.map) askMap(G);
      u.uGDir.value.set(g.seen[0], g.seen[1], g.seen[2]); u.uGE1.value.set(g.e1[0], g.e1[1], g.e1[2]); u.uGE2.value.set(g.e2[0], g.e2[1], g.e2[2]);
      u.uGPad.value = (u.uRingOn.value > 0 ? g.pad : 1) + 4 / g.pixels;      // two pixels past the limb (or the rings), in the limb's own units
      if (u.uRingOn.value > 0) {
        // the rings: their factor on the globe's own at this phase, the Sun's size there, the strip; a small body's pixels
        // take more looks (four a side under 48 pixels across, two under 400), so its rings' light is summed whole
        u.uRing.value = ringTexture(g.slant); u.uRingK.value = g.ringK; u.uRingSunR.value = g.sunR;
        u.uRingSub.value = g.pixels < 48 ? 4 : g.pixels < 400 ? 2 : 1;
      }
      u.uGCut.value.set(L.moon.alt > -2 ? 2 * Math.sin(L.moon.radius * D2R / 2) : -1, g.distance > L.sunDistance ? 2 * Math.sin(L.radius * D2R / 2) : -1);
      lookInto(u, g.id, g.view, g.sun);
      u.uGMapIn.value = G.mapIn; u.uGTexel.value = GLOBE_MAPS[g.id].file ? 2 * Math.PI * BODIES[g.id].radii[0] / GLOBE_MAPS[g.id].w / (pixel * g.distance) : 1;
      // the farther drawn first, so a moon in front of its planet is seen on it and one behind is hidden by it
      G.mesh.renderOrder = -8 - Math.min(0.9, g.distance / 2e10);
      // its lit face's mean brightness through the air, over the adapted level's own scene value k, as the eye sees it
      const xs = exposure * g.through * g.litMean, X = globeAdapted(xs, k);
      G.X = X; G.gain = xs > 0 ? X / xs : 1; G.show = globeScale(g.id, X, api.curve); G.lin = globeLinear(X);
      u.uGSunK.value = g.sunK * exposure; u.uGGain.value = G.gain; u.uGShow.value = G.show; u.uGLin.value = G.lin; u.uGShare.value = g.share;
    }
    // each body's point gives way to its sphere by the same share
    if (faded) { for (const G of GLOBE) if (G.i >= 0) lux[NS + G.i] = L.planets[G.i].lux * G.fade; else if (G.mi >= 0) lux[NS + NP + G.mi] = L.moons[G.mi].lux * G.fade; starGeo.attributes.aLux.needsUpdate = true; }
  }

  function update({ camera, t, key, fill, sea = null, scene, indoor = 1 }) {
    const began = performance.now();
    const dt = Number.isFinite(lastT) ? Math.min(0.1, Math.max(0, t - lastT)) : 0; lastT = t; frame += 1; api.parts.eye.camera = camera;
    const now = when(), L = day.at(now, Math.max(0.5, camera.position.y)), s = L.sun, M = L.moon, K = L.key, N = day.night.state;
    // the eye's axes, and a pixel's ray in them
    camera.matrixWorld.extractBasis(R, Uu, B);
    SHARED.uAirCam.value[0].copy(R); SHARED.uAirCam.value[1].copy(Uu); SHARED.uAirCam.value[2].copy(B).negate();
    const pe = camera.projectionMatrix.elements;
    SHARED.uAirProj.value.set(1 / pe[0], 1 / pe[5], pe[8] / pe[0], pe[9] / pe[5]);
    renderer.getDrawingBufferSize(buf); SHARED.uAirPx.value.set(1 / buf.x, 1 / buf.y, AN, AW);
    SHARED.uAirSun.value.set(s[0], s[1], s[2]);
    // the eye: how bright the scene is, and the exposure that follows it
    if (frame % 2 === 1 || !sceneL) {
      fwd[0] = -B.x; fwd[1] = -B.y; fwd[2] = -B.z; rgt[0] = R.x; rgt[1] = R.y; rgt[2] = R.z; upv[0] = Uu.x; upv[1] = Uu.y; upv[2] = Uu.z;
      sceneL = day.scene(fwd, rgt, upv, 1 / pe[0], 1 / pe[5], api.curve);
    }
    SHARED.uAirCurve.value = Math.max(0, CURVES.indexOf(api.curve));
    adapted = adapt(adapted, sceneL, dt); exposure = exposureFor(adapted, api.curve) * Math.pow(2, api.bias);
    SHARED.uAirExp.value = exposure; SHARED.uAirAdapt.value = api.debug.rods ? adapted : 1e9;
    // each sky table is kept over its own light's sky on level ground; the air's and the wrapped sky's, over the whole sky's
    const fillL = Math.max(luminance(L.fill), 1e-12), per = Math.max(luminance(L.sky) / L.lux, 1e-12);
    const moonSky = luminance(M.sky), moonOn = M.alt > -12 && moonSky > MATTERS * fillL, perM = Math.max(moonSky / Math.max(M.lux, 1e-30), 1e-12);
    const nightOn = exposure > 0.05;                                   // below that the night's glow is a hundred-thousandth of white
    SKYGAIN.value = per * L.lux * exposure; MOONGAIN.value = moonOn ? perM * M.lux * exposure : 0; NIGHTGAIN.value = nightOn && api.debug.night ? exposure : 0;
    SHARED.uAirGain.value = fillL * exposure; SHARED.uAirEnv.value = fillL * exposure;
    U.dome.uSunGain.value = L.lux * exposure;
    // the key light at the eye, and whether the land or a wall hides it
    const want = inSight(camera, K.dir, K.radius);
    if (K.id !== keyWas) { sight = want; keyWas = K.id; }
    sight += (want - sight) * (dt ? 1 - Math.exp(-dt / 0.12) : 1);
    const keyAt = L.planets.indexOf(K), glare = exposure * sight * (api.debug.glare ? 1 : 0) * (keyAt >= 0 ? planetFade[keyAt] : 1);      // (a planet's veil is its point's: globes.js GROW)
    GLARE_U.value.set(K.direct[0] * glare, K.direct[1] * glare, K.direct[2] * glare);
    SHARED.uAirGlare.value.copy(GLARE_U.value); SHARED.uAirKey.value.set(K.dir[0], K.dir[1], K.dir[2]);
    // at the eye: a narrowed view magnifies the light's disc, and the veil keeps the eye's own size (EYE_FOV)
    const mag = magnification(camera.fov); SHARED.uAirMag.value = mag; SHARED.uAirHeld.value = Math.max(K.radius * mag, POINT_HELD);
    // each veil is drawn out to where it falls under a two-hundredth of the sky's own brightness as shown (at night
    // half of one of the screen's 255 steps; the Sun's, by day, still reaches the 60 degrees it always did)
    const least = 5e-3 * exposure * adapted;
    SHARED.uAirReach.value = Math.cos((reach(luminance(GLARE_U.value.toArray(v3)), least, SHARED.uAirHeld.value) / mag) * D2R);   // reach() is at the eye; the cut is in the sky
    // the tables: the sky as seen when its light or the eye's height has moved; the air to the land every frame
    LOOK.uH.value = U.sky.uH.value = U.moon.uH.value = L.height;
    if (moved(skyAt, L.alt, L.height, 0.01) && (SKYGAIN.value > 1e-6 || !skyAt)) { U.sky.uSunUp.value = s[1]; U.sky.uNorm.value = 1 / per; run(mSky, skyRT); skyAt = { alt: L.alt, h: L.height, per }; }
    LOOK.uMoonDir.value.set(M.dir[0], M.dir[1], M.dir[2]);
    if (moonOn && moved(moonAt, M.alt, L.height, 0.01)) { U.moon.uSunUp.value = M.dir[1]; U.moon.uNorm.value = 1 / perM; run(mMoon, moonRT); moonAt = { alt: M.alt, h: L.height, per: perM }; }
    U.ap.uSunAmt.value = L.lux / fillL;
    if (moonOn) U.ap.uMoonAmt.value.set(M.lux * M.colour[0] / fillL, M.lux * M.colour[1] / fillL, M.lux * M.colour[2] / fillL); else U.ap.uMoonAmt.value.set(0, 0, 0);
    if (nightOn) U.ap.uGlowAP.value.set(N.mean[0] / fillL, N.mean[1] / fillL, N.mean[2] / fillL); else U.ap.uGlowAP.value.set(0, 0, 0);
    // the night: the world's turn onto the J2000 equator for the Milky Way and the zodiacal light, every frame
    horizonMatrix(lat, lon, now, HZ);
    NIGHT.uW2J.value.set(HZ[0], HZ[6], -HZ[3], HZ[1], HZ[7], -HZ[4], HZ[2], HZ[8], -HZ[5]);
    NIGHT.uSunLon.value = N.sunLon; NIGHT.uNightH.value = L.height; NIGHT.uGlowMean.value.set(N.mean[0], N.mean[1], N.mean[2]); NIGHT.uLiftK.value = L.refraction;
    run(mAp, apRT); SHARED.uAirAP.value = apRT.texture;
    // the sky wrapped round what stands in it, when the Sun or the Moon has moved a fifth of a degree, at night when
    // the stars have turned a quarter of a degree, and when the whole sky's light has changed by a quarter
    if (moved(wrapAt, L.alt, L.height, 0.2) || (moonOn && Math.abs(wrapAt.moon - M.alt) > 0.2) || (nightOn && Math.abs(now - wrapAt.when) > 60e3) || Math.abs(wrapAt.fill / fillL - 1) > 0.25) {
      const g = GROUND / Math.PI / fillL; U.wrap.uUnder.value.set(L.ground[0] * g, L.ground[1] * g, L.ground[2] * g);
      U.wrap.uSunAmt.value = per * L.lux / fillL;
      if (moonOn) U.wrap.uMoonAmt.value.set(perM * M.lux / fillL, perM * M.lux / fillL, perM * M.lux / fillL); else U.wrap.uMoonAmt.value.set(0, 0, 0);
      U.wrap.uNightAmt.value = nightOn || L.alt < -6 ? 1 / fillL : 0;
      run(mWrap, wrapRT); envRT = pmrem.fromEquirectangular(wrapRT.texture, envRT || null); wrapAt = { alt: L.alt, h: L.height, moon: M.alt, when: now, fill: fillL };
    }
    if (scene) { if (scene.environment !== envRT.texture) scene.environment = envRT.texture; if (scene.fog !== fog) scene.fog = fog; if (marks.parent !== scene) scene.add(marks); if (stars.parent !== scene) scene.add(stars); for (const G of GLOBE) if (G.mesh.parent !== scene) scene.add(G.mesh); }
    // the dome: the Sun's disc, and the Moon
    U.dome.uSunTrue.value.set(L.trueSun[0], L.trueSun[1], L.trueSun[2]); U.dome.uSunRad.value = L.radius * D2R;
    const mr = M.radius * D2R; U.dome.uMoonRad.value = M.alt > -2 ? mr : 0; U.dome.uMoonTrue.value.set(M.trueDir[0], M.trueDir[1], M.trueDir[2]);
    moonFace(L, now);
    dome.position.copy(camera.position);
    // the stars: the turn from J2000 to the world, the eye's motion, the time (for twinkling), the screen
    STAR_U.uJ2W.value.copy(NIGHT.uW2J.value).transpose();
    aberration(lat, lon, now, HZ, AB); STAR_U.uAb.value.set(AB[0], AB[1], AB[2]);
    STAR_U.uTime.value = t % 1000; STAR_U.uView.value.set(buf.x, buf.y);
    STAR_U.uDip.value = -Math.sqrt(2 * L.height / AIR.ground) - 0.0005;
    STAR_U.uMoonCut.value = M.alt > -2 ? Math.cos(mr) : 2; STAR_U.uSunCut.value = Math.cos(L.radius * D2R);
    STAR_U.uShowLight.value = api.stars === 'light' ? 1 : 0;
    STAR_U.uPixSr.value = (2 * Math.tan(camera.fov * D2R / 2) / buf.y) ** 2;      // a pixel's solid angle (sr)
    if (Math.abs(yearsOf(now) - field.years) > 0.5) { field = starField(STARS, yearsOf(now), STAR_FIELDS); pos.set(field.dir); starGeo.attributes.position.needsUpdate = true; }
    // the planets, where the clockwork sees them (their own aberration is in that), with their light; and the brightest
    // points' veils: the planets and the brightest stars that are up, the key's own left out
    if (planetsAt !== day.planetsAt) {
      L.planets.forEach((p, i) => { pos.set(p.j2000, 3 * (NS + i)); lux[NS + i] = p.lux; col.set(p.colour, 3 * (NS + i)); });
      L.moons.forEach((m, i) => { pos.set(m.j2000, 3 * (NS + NP + i)); lux[NS + NP + i] = m.lux * moonFade[i]; col.set(m.colour, 3 * (NS + NP + i)); });
      starGeo.attributes.position.needsUpdate = starGeo.attributes.aLux.needsUpdate = starGeo.attributes.aCol.needsUpdate = true;
      planetsAt = day.planetsAt;
      // (each where it is seen, the air's lift and the eye's motion in it, as its point is drawn: a point's own veil is
      // left out of the sky it is seen against by its place, so the two places must be one)
      const list = [];
      L.planets.forEach((p, i) => { if (p !== K && p.dir[1] > 0 && p.lux > 0) list.push([p.dir[0], p.dir[1], p.dir[2], luminance(p.direct), i]); });
      for (const i of brightStars) {
        const k = i * STAR_FIELDS, q = starPlace([STARS[k], STARS[k + 1], STARS[k + 2], STARS[k + 3], STARS[k + 4]], lat, lon, now, SP);
        if (q.up > 0) list.push([q.east, q.up, -q.north, field.lux[i] * luminance(transmittance(L.height, q.up, T3)), -1]);
      }
      brightList = list.sort((a, b) => b[3] - a[3]).slice(0, BRIGHT);
      globesMoved = true;
    }
    // the planets as globes: how large each is seen, and for those more than a point, the look, the light and the eye
    globesFace(L, now, camera, dt);
    // (a point whose veil falls under that two-hundredth even at its own place is not drawn at all: by day, none is drawn.
    // The list is brightest first, and the dome's loop over it runs for every pixel of the sky: 1.1 ms a frame at
    // 2940 x 1912 looking at the horizon, by day, for veils of a ten-thousandth of the sky's light)
    let nb = 0; while (nb < brightList.length && brightList[nb][3] * exposure * POINT_PEAK > least) nb += 1;
    BRIGHT_U.uBrightN.value = api.debug.veils ? nb : 0;
    for (let i = 0; i < nb; i += 1) { const b = brightList[i]; BRIGHT_U.uBright.value[i].set(b[0], b[1], b[2], b[3] * exposure * (b[4] >= 0 ? planetFade[b[4]] : 1)); BRIGHT_U.uBrightReach.value[i] = 2 * Math.sin((reach(b[3] * exposure, least, POINT_HELD) / SHARED.uAirMag.value) * D2R / 2); }
    // the lights: the key is the brightest light that comes straight, through the air; the fill is half of the whole
    // sky's light on level ground (the other half comes by the wrapped sky), and from below, what the ground gives back
    const d0 = K.direct[0] * exposure, d1 = K.direct[1] * exposure, d2 = K.direct[2] * exposure, top = Math.max(d0, d1, d2, 1e-9);
    if (key) { key.color.setRGB(d0 / top, d1 / top, d2 / top); key.intensity = top * indoor; }
    if (fill) { fill.color.setRGB(0.5 * L.fill[0] * exposure, 0.5 * L.fill[1] * exposure, 0.5 * L.fill[2] * exposure); fill.groundColor.setRGB(0.5 * GROUND * L.ground[0] * exposure, 0.5 * GROUND * L.ground[1] * exposure, 0.5 * GROUND * L.ground[2] * exposure); fill.intensity = indoor; }
    // What the rooms ask after. A room draws its own inside in the screen's own terms, so it is handed what the
    // screen shows: the key's light on a white thing facing it (a room's patch of sunlight was always drawn twice as
    // bright as the same stone outside: 1.5 where the key gave 0.76), and the sky's mean brightness
    shownColour([d0 / Math.PI, d1 / Math.PI, d2 / Math.PI], col3, api.curve); state.sunCol.setRGB(2 * col3[0], 2 * col3[1], 2 * col3[2]);
    const k = exposure / Math.PI; shownColour([L.fill[0] * k, L.fill[1] * k, L.fill[2] * k], col3, api.curve); state.skyCol.setRGB(col3[0], col3[1], col3[2]);
    state.night = Math.min(1, Math.max(0, (-L.alt - 2) / 8)); state.exposure = exposure;
    // the sea's own few numbers (island/water.js, terrain.js): everything that falls on level water, in the picture's units
    // (the water gives back its share of it: Lee et al.), and that light's cosine once it is in the water, as the key's beam
    // and the sky's light share it (the sky's, refracted from every way, about 0.86). Its glitter is the key light's own
    if (sea) {
      sea.uSun?.value.set(K.dir[0], K.dir[1], K.dir[2]);                   // where the key light is: the island turns its key light that way too
      sea.uSeaE.value.set(L.ground[0] * exposure, L.ground[1] * exposure, L.ground[2] * exposure);
      const up = Math.max(0, K.dir[1]), all = luminance(L.ground), beam = luminance(K.direct) * up, mu = Math.sqrt(Math.max(0, 1 - (1 - up * up) / (1.34 * 1.34)));
      sea.uSeaLight.value.set(0.86 + (mu - 0.86) * (all > 0 ? Math.min(1, beam / all) : 0), 1, 0, 0);
    }
    // whatever has come into the scene since stands in the same air
    if (scene) { let n = 0; scene.traverse((o) => { const m = o.material; if (!m) return; n += 1; if (Array.isArray(m)) m.forEach(adopt); else adopt(m); }); seen = n; }
    cpu += (performance.now() - began - cpu) * 0.05;       // what this cost the page's own thread, lately (ms)
    return L;
  }
  // what the passes cost the GPU: each drawn n times and waited for (a probe's question; nothing in the game asks it)
  function cost(n = 60) {
    const gl = renderer.getContext(), wait = () => { renderer.readRenderTargetPixels(skyRT, 0, 0, 1, 1, px); gl.finish(); }, out = {};
    for (const [name, m, rt] of [['air', mAp, apRT], ['sky', mSky, skyRT], ['moon', mMoon, moonRT], ['wrap', mWrap, wrapRT]]) { wait(); const a = performance.now(); for (let i = 0; i < n; i += 1) run(m, rt); wait(); out[name] = (performance.now() - a) / n; }
    return out;
  }
  // a texel of the sky as seen, as the GPU made it (for a light of 1 lux): the probes compare it with air.js's own
  const px = new Uint16Array(4);
  function peek(i, j, moon = false) { renderer.readRenderTargetPixels(moon ? moonRT : skyRT, i, j, 1, 1, px); const was = moon ? moonAt : skyAt; return [0, 1, 2].map((c) => THREE.DataUtils.fromHalfFloat(px[c]) * (was ? was.per : 1)); }
  // the night's glow along some directions (world frame, as seen), as the GPU works it out (cd/m2): the probes compare
  // it with night.js's own. A row of pixels, one a direction, drawn by the same chunk the dome reads (times 10^4, so
  // that half floats keep their figures)
  const probeRT = target(64, 1), probeU = { ...common, ...NIGHT, uDirs: { value: Array.from({ length: 64 }, () => new THREE.Vector3()) } };
  const mProbe = pass(`${AIR_GLSL}\n${NIGHT_GLSL}\nuniform vec3 uDirs[64];\nvoid main() { int i = int(gl_FragCoord.x); gl_FragColor = vec4(nightGlow(normalize(uDirs[i])) * 1.0e4, 1.0); }`, probeU);
  const probePx = new Uint16Array(64 * 4);
  function nightOnGpu(dirs) {
    const n = Math.min(64, dirs.length);
    for (let i = 0; i < n; i += 1) probeU.uDirs.value[i].set(dirs[i][0], dirs[i][1], dirs[i][2]);
    run(mProbe, probeRT); renderer.readRenderTargetPixels(probeRT, 0, 0, 64, 1, probePx);
    return Array.from({ length: n }, (_, i) => [0, 1, 2].map((c) => THREE.DataUtils.fromHalfFloat(probePx[4 * i + c]) * 1e-4));
  }
  // the Moon's light as the GPU works it out (a probe's question; nothing in the game asks it): the disc drawn n by n
  // pixels by the same chunk the dome reads, with nothing between it and the eye (no air, no eye's curve), in cd/m2,
  // summed over the pixels' solid angles: the lux it gives above the air, against the clockwork's magnitude law
  let moonProbe = null;
  function moonOnGpu(n = 256) {
    if (!moonProbe || moonProbe.n !== n) {
      moonProbe?.rt.dispose(); moonProbe?.m.dispose();
      const rt = new THREE.WebGLRenderTarget(n, n, { type: THREE.FloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false });
      const u = { ...MOON_U, uMoonSunK: { value: 0 }, uMoonEarthK: { value: new THREE.Vector3() }, uMid: { value: new THREE.Vector3() }, uE1: { value: new THREE.Vector3() }, uE2: { value: new THREE.Vector3() }, uRad: { value: 0 }, uN: { value: n } };
      const m = pass(`${MOON_GLSL}
uniform vec3 uMid; uniform vec3 uE1; uniform vec3 uE2; uniform float uRad; uniform float uN;
void main() {
  vec2 p = gl_FragCoord.xy / uN * 2.0 - 1.0;
  if (dot(p, p) >= 1.0) { gl_FragColor = vec4(0.0); return; }
  vec3 sl, el; moonLight(normalize(p.x * uE1 + p.y * uE2 - sqrt(1.0 - dot(p, p)) * uMid), 2.0 * uRad / uN, sl, el);
  gl_FragColor = vec4(sl, dot(el, vec3(0.2126, 0.7152, 0.0722)));
}`, u);
      moonProbe = { rt, u, m, px: new Float32Array(n * n * 4), n };
    }
    const L = day.light, M = L.moon, F = face.face, u = moonProbe.u, rad = M.radius * D2R;
    u.uMoonSunK.value = F.sunLux * F.phiSun / Math.PI;
    const e = F.earthLux * F.phiEarth / Math.PI; u.uMoonEarthK.value.set(e * EARTH_COLOUR[0], e * EARTH_COLOUR[1], e * EARTH_COLOUR[2]);
    const mid = u.uMid.value.set(M.trueDir[0], M.trueDir[1], M.trueDir[2]), e1 = u.uE1.value.set(-mid.z, 0, mid.x).normalize(); u.uE2.value.crossVectors(mid, e1);
    u.uRad.value = rad;
    run(moonProbe.m, moonProbe.rt); renderer.readRenderTargetPixels(moonProbe.rt, 0, 0, n, n, moonProbe.px);
    const p = moonProbe.px, sr = (2 * rad / n) ** 2; let sun = 0, earth = 0, top = 0;
    for (let i = 0; i < n * n; i += 1) { const y = 0.2126 * p[4 * i] + 0.7152 * p[4 * i + 1] + 0.0722 * p[4 * i + 2]; sun += y; earth += p[4 * i + 3]; if (y > top) top = y; }
    sun *= sr; earth *= sr;
    return { n, sunlit: sun, earthlit: earth, law: M.lux, dmag: -2.5 * Math.log10(sun / M.lux), top, phaseAngle: M.phaseAngle, maps: { ...moonState } };
  }
  // A planet's light as the GPU works it out (a probe's question; nothing in the game asks it): the body drawn w by h
  // pixels by the same chunk its square of sky reads, with nothing between it and the eye (no air, no eye's curve), and
  // its light summed over the pixels' solid angles: the lux it gives above the air, against the clockwork's magnitude.
  // The look is the island's own at this instant (the default: the true face, phase and distance), or `over` a place of
  // the body ([latitude, longitude], north up) from `km` away with the Sun `alpha` degrees round to the picture's right
  // (`side` -1: to its left), `sunKm` from the Sun (its distance now, if not given). `fill`: the body's equatorial
  // diameter over the picture's height. What comes back: the sums, and `px`, each pixel's rho f (three colours, and how
  // much of the pixel the body covers): times `sunK` it is cd/m2. Ask for the map first (askGlobeMap) to have it in.
  // A ringed body (Saturn) is drawn with its rings unless `rings` is false: `looks` looks a side each pixel (as its square of
  // sky takes them), `sun` (a unit vector in the body's axes) puts the Sun where it is asked instead of `alpha` round to
  // the picture's side; what comes back has the rings' light in `lux` and, for an eye near the ring plane's own geometry
  // from the Earth, Saturn's whole light by the clockwork (Eq. 10) as `law10`
  let globeProbe = null, probeGlobes = null;
  function globeOnGpu(id, { w = 512, h = w, over = null, km = 0, alpha = 0, side = 1, sunKm = 0, fill = 0.9, map = true, rings = true, looks = 2, sun: sunAsked = null } = {}) {
    const G = GLOBE.find((x) => x.id === id); if (!G) return null;
    const ringed = rings && RINGED.includes(id);
    if (!globeProbe || globeProbe.w !== w || globeProbe.h !== h) {
      globeProbe?.rt.dispose(); globeProbe?.m.dispose(); globeProbe?.mr.dispose();
      const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false });
      const u = { ...globeLook(), uSize: { value: new THREE.Vector2(w, h) }, uHalf: { value: new THREE.Vector2(1, 1) }, uSub: { value: 2 } };
      const m = pass(`${GLOBE_GLSL}
uniform vec2 uSize; uniform vec2 uHalf;
void main() {
  float b2; vec3 lit = globeLight((gl_FragCoord.xy / uSize * 2.0 - 1.0) * uHalf, b2);
  float b = sqrt(b2), on = clamp((1.0 - b) / max(fwidth(b), 1.0e-6) + 0.5, 0.0, 1.0);
  gl_FragColor = vec4(lit * on, on);
}`, u);
      const mr = pass(`${GLOBE_GLSL}
${RING_GLSL}
uniform vec2 uSize; uniform vec2 uHalf; uniform float uSub;
void main() {
  vec4 R = ringedPixel((gl_FragCoord.xy / uSize * 2.0 - 1.0) * uHalf, uSub);
  gl_FragColor = vec4(R.rgb, 1.0 - R.a);
}`, u);
      globeProbe = { rt, u, m, mr, px: new Float32Array(w * h * 4), w, h };
    }
    let V, sun, a = alpha, d = km, r = sunKm, sub = over;
    if (over) {
      const P = overPlace(over[0], over[1]); V = globeView(id, P.toward, P.right, P.up, km, {}); sun = sunAtPhase(P, alpha, side);
      if (sunAsked) { const n = Math.hypot(...sunAsked); sun = sunAsked.map((x) => x / n); a = Math.acos(Math.max(-1, Math.min(1, P.eye[0] * sun[0] + P.eye[1] * sun[1] + P.eye[2] * sun[2]))) / D2R; }
      if (!(r > 0)) r = Math.hypot(...position(id, when()));
    } else {
      // as the island sees it now: the same numbers its square of sky is drawn from (worked out here whatever its size)
      probeGlobes = probeGlobes || createGlobes(GLOBES, { lat, lon }); horizonMatrix(lat, lon, day.light.when, HZ);
      const g = probeGlobes.at(day.light.when, day.light, HZ, 1e-12).find((x) => x.id === id);
      V = g.view; sun = g.sun; a = g.alpha; d = g.distance; r = Math.sqrt(day.light.lux / g.sunLux) * day.light.sunDistance; sub = [g.subLat, g.subLon];
    }
    const u = globeProbe.u, half = 1 / fill, pixel = 2 * half * V.tan / h, E = sunAt(r), sunK = E * globePhi(id, a) / Math.PI;
    lookInto(u, id, V, sun); u.uGMap.value = G.tex || black; u.uGMapIn.value = map && G.tex ? 1 : 0;
    u.uGTexel.value = GLOBE_MAPS[id].file ? 2 * Math.PI * BODIES[id].radii[0] / GLOBE_MAPS[id].w / (pixel * V.km) : 1; u.uHalf.value.set(half * w / h, half);
    if (ringed) { const eye = [0, 1, 2].map((k) => -V.mid[k] / V.squash[k]); u.uRing.value = ringTexture(ringSlant(Math.abs(eye[2]) / Math.hypot(...eye), Math.abs(sun[2]))); u.uRingK.value = ringKappa(a); u.uRingSunR.value = Math.asin(Math.min(1, BODIES.sun.radii[0] / r)); u.uSub.value = looks; }
    run(ringed ? globeProbe.mr : globeProbe.m, globeProbe.rt); renderer.readRenderTargetPixels(globeProbe.rt, 0, 0, w, h, globeProbe.px);
    const p = globeProbe.px; let sum = 0, top = 0, cover = 0, across = 0, down = 0;
    for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) {
      const q = 4 * (j * w + i), y = 0.2126 * p[q] + 0.7152 * p[q + 1] + 0.0722 * p[q + 2], x = ((i + 0.5) / w * 2 - 1) * half * w / h * V.tan, z = ((j + 0.5) / h * 2 - 1) * half * V.tan;
      sum += y * Math.pow(1 + x * x + z * z, -1.5); cover += p[q + 3]; if (y > top) top = y;
      if (j === (h >> 1)) across += p[q + 3]; if (i === (w >> 1)) down += p[q + 3];
    }
    const lux = sum * pixel * pixel * sunK, law = lawLux(id, r, d, a);
    // Saturn's whole light by the clockwork (Mallama and Hilton's Eq. 10, the globe and its rings: to 6.5 degrees of phase),
    // the eye's and the Sun's latitudes on the body from this look
    const eye = [0, 1, 2].map((k) => -V.mid[k] / V.squash[k]), eyeLat = Math.asin(eye[2] / Math.hypot(...eye)) / D2R, sunLat = Math.asin(Math.max(-1, Math.min(1, sun[2]))) / D2R;
    const law10 = id === 'saturn' ? magLux(magnitudeOf('saturn', r / AU, d / AU, a, eyeLat, sunLat)) : NaN;
    // how wide and how high the body is drawn (radians, at the picture's middle: the pixels it covers along the two lines through it)
    return { id, w, h, lux, law, dmag: -2.5 * Math.log10(lux / law), law10, dmag10: -2.5 * Math.log10(lux / law10), rings: ringed, eyeLat, sunLat, alpha: a, km: d, sunKm: r, sunLux: E, phi: globePhi(id, a), sunK, top: top * sunK, sub, across: across * pixel, down: down * pixel, limb: V.limb, tan: V.tan, pixel, map: G.map, mapIn: u.uGMapIn.value, px: p };
  }
  const api = {
    dome, fog, day, state, update, peek, cost, nightOnGpu, moonOnGpu, globeOnGpu, askGlobeMap: (id) => { const G = GLOBE.find((x) => x.id === id); if (G) askMap(G); return G ? G.map : null; }, tables: { sky: [SW, SH], air: [AN, AW], made },
    parts: { stars, dome, uniforms: { dome: U.dome, stars: STAR_U, ap: U.ap }, eye: { camera: null } },      // a probe's handles (nothing in the game reads them)
    debug: { night: true, veils: true, rods: true, glare: true, globes: true },      // a probe's switches, to measure what each part costs (and `glare`: the key's veil, off for a telescope's view)
    // stops added to the exposure. Nothing in the game sets it: a probe does (a dark glass, to look at the Sun's own
    // disc), and `&ev=1` in the address beside ?sky=true, for whoever is judging how bright the picture should be
    bias: evOf(typeof location === 'undefined' ? '' : location.search),
    // which curve brings the scene to the screen (air.js CURVES): Reinhard's unless `&curve=none|agx|aces` asks for another, to compare
    curve: curveOf(typeof location === 'undefined' ? '' : location.search),
    // how the points are shown: by the eye's thresholds, unless `&stars=light` asks for their light as it falls
    stars: starsOf(typeof location === 'undefined' ? '' : location.search),
    // the uniforms SKY_OVER_GLSL reads: the tables of the sky as seen, their size, the eye's height, what brings them
    // to the picture's units, and the night's
    seaSky: { ...common, ...NIGHT, uSkyView: LOOK.uSkyView, uMoonView: LOOK.uMoonView, uSkySize: LOOK.uSkySize, uSkyH: LOOK.uH, uSkyGain: SKYGAIN, uMoonGain: MOONGAIN, uNightGain: NIGHTGAIN, uSkySun: SHARED.uAirSun, uMoonDir: LOOK.uMoonDir },
    pictures,
    read() {
      const L = day.light, M = L.moon, N = day.night.state;
      return { when: L.when, alt: L.alt, az: L.az, lifted: L.lifted, height: L.height, lux: L.lux, direct: luminance(L.direct), sky: luminance(L.sky), level: luminance(L.level), scene: sceneL, adapted, exposure, curve: api.curve, sight, materials: seen, cpu: Math.round(cpu * 1000) / 1000,
        zenith: luminance(day.toward([0, 1, 0])), zenithAll: luminance(day.towardAll([0, 1, 0])), fill: luminance(L.fill), ground: luminance(L.ground), key: L.key.id, keyDirect: luminance(L.key.direct),
        moon: { alt: M.alt, az: M.az, phase: M.phase, magnitude: M.magnitude, lux: M.lux, direct: luminance(M.direct), sky: luminance(M.sky),
          face: { alpha: face.face.alpha, sunLux: face.face.sunLux, earthLux: face.face.earthLux, earthPhase: face.face.earthPhase, alphaEarth: face.face.alphaEarth, litMean: face.face.litMean, earthMean: face.face.earthMean, subLon: face.face.subLon, subLat: face.face.subLat, maps: { ...moonState } },
          seen: { ...moonView } },
        globes: GLOBE.map((G) => ({ id: G.id, pixels: G.g.pixels, share: G.g.share, drawn: G.mesh.visible, map: G.map, mapIn: G.mapIn, alpha: G.g.alpha, subLon: G.g.subLon, subLat: G.g.subLat, sunLux: G.g.sunLux, litMean: G.g.litMean, through: G.g.through, seen: { X: G.X, gain: G.gain, show: G.show, linear: G.lin } })),
        night: { level: luminance(N.level), mean: luminance(N.mean), stars: luminance(N.starsLevel), sunLon: N.sunLon }, milkyWay: mwState, points: api.stars, bright: brightList.length, veils: BRIGHT_U.uBrightN.value,
        tables: { sky: [SW, SH], air: [AN, AW], made: Math.round(made) } };
    },
    dispose() {
      SHARED.uAirEnv.value = 1; SHARED.uAirAP.value = null; SHARED.uAirExp.value = 1; SHARED.uAirAdapt.value = 1e9; SHARED.uAirKey.value.set(0, 1, 0); SHARED.uAirHeld.value = GLARE.held; SHARED.uAirVeilK.value = 0; SHARED.uAirVeilW.value = 0;
      marks.removeFromParent(); stars.removeFromParent(); for (const q of MARKS) { if (q.open) gl.endQuery(gl.ANY_SAMPLES_PASSED); gl.deleteQuery(q.query); q.query = null; }
      mwState = 'gone'; moonState.albedo = moonState.relief = 'gone';
      for (const x of [tT, tM, skyRT, moonRT, apRT, wrapRT, probeRT, mSky, mMoon, mAp, mWrap, mProbe, quadGeo, domeGeo, domeMat, pmrem, markGeo, markMat, starGeo, starMat, zl, black, albedo0, relief0]) x.dispose();
      mw?.image?.close?.(); mw?.dispose(); envRT?.dispose();
      for (const t of [moonTex.albedo, moonTex.relief]) { t?.image?.close?.(); t?.dispose(); }
      moonProbe?.rt.dispose(); moonProbe?.m.dispose();
      for (const G of GLOBE) { G.mesh.removeFromParent(); G.material.dispose(); G.tex?.image?.close?.(); G.tex?.dispose(); G.map = 'gone'; }
      globeGeo.dispose(); globeProbe?.rt.dispose(); globeProbe?.m.dispose(); globeProbe?.mr.dispose(); ringTex?.dispose();
    },
  };
  return api;
}
export { AIR };
