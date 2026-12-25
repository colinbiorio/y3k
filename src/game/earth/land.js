// land.js: THE EARTH AWAY FROM THE ISLAND, DRAWN (three.js): it stands where the void and the island stand (view.js asks the same of
// all three). The ground is rings.js's, sent by a worker; here it is given its stuff (the island's own scans: sand, grass, forest
// floor, rock, cliff, pebbles), its colour from afar (the picture of the Earth, so a country looks from the ground's edge as it did
// from space), its snow, its lakes; the sea; the sky, which thins as one climbs; the Earth's own curve; the trees (trees.js).
import * as THREE from 'three';
import { DROPS, createDrops } from '../rings.js';
import { ISLAND_LIGHTS } from '../island/island.js';
import { loadArrays, MEAN } from '../island/terrain.js';
import { RE, RINGS, countryAt, forestAt, warmth } from './lay.mjs';
import { createTrees } from './trees.js';
import { CLOUDS, cloudUniforms, createVeil, hazed, tintClouds } from '../weather-art.js';
import { under } from '../weather.js';

export const FAR_EARTH = 260000, RIM = new THREE.Color(0.075, 0.038, 0.016);          // (RIM: past the edge of an eclipse's shadow it is day still: a sunset all the way round)
const BEND = (1 / (2 * RE)) * 0.86;                    // the Earth's curve, less what the air bends the light round it
const TILE = 240;                                      // m: every surface's side goes a whole number of times into it
const PICTURE = '../space/maps/earth.jpg', pictures = new Map();
/** the picture of the Earth round a place, as numbers (lay.mjs tintAt) */
export async function tintFor(lat, lon, url = PICTURE, half = 3.4) {
  let p = pictures.get(url); if (!p) pictures.set(url, p = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { pictures.delete(url); no(new Error('the picture of the world did not arrive')); }; i.src = new URL(url, import.meta.url).href; }));
  const img = await p, per = img.naturalWidth / 360, wide = Math.min(180, half / Math.max(0.03, Math.cos(lat * Math.PI / 180))), x0 = Math.floor((lon + 180 - wide) * per), w = Math.min(img.naturalWidth, Math.ceil(wide * 2 * per) + 2), y0 = Math.max(0, Math.floor((90 - lat - half) * per)), h = Math.min(img.naturalHeight - y0, Math.ceil(half * 2 * per) + 2);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true });
  for (const o of [0, img.naturalWidth, -img.naturalWidth]) g.drawImage(img, -x0 + o, -y0);
  return { data: g.getImageData(0, 0, w, h).data, w, h, west: x0 / per - 180, north: 90 - y0 / per, perLon: per, perLat: per };
}

export const SKY_VERT = 'varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }';
const SKY_FRAG = `varying vec3 vDir; uniform vec3 uZenith, uHorizon, uSun, uSunCol; uniform float uStars, uThin, uDip; uniform vec3 uPaint;
${CLOUDS}
float h1(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
void main() {
  vec3 d = normalize(vDir); float up = d.y + uDip, u = max(up, 0.0);
  vec3 c = mix(uHorizon, uZenith, pow(u, mix(0.3, 0.55, uThin))); c *= mix(exp(-u * 9.0), 1.0, uThin);
  float s = max(dot(d, uSun), 0.0);
  c += uSunCol * ((smoothstep(0.99996, 0.99999, s) * 30.0 + pow(s, 900.0) * 2.0) * uPaint.x + (pow(s, 12.0) * 0.25 + pow(s, 3.0) * 0.08) * uThin * uPaint.y) * step(0.0, uSun.y + 0.05);
  vec3 q = floor(d * 420.0); float st = h1(q); c += uPaint.z * max(uStars, 0.7 * (1.0 - uThin)) * vec3(0.9, 0.92, 1.0) * smoothstep(0.9965, 1.0, st) * smoothstep(0.0, 0.15, up) * (0.6 + 0.4 * h1(q + 3.0));
  if (uVeil < 0.5) c = clouded(c, vec3(d.x, up, d.z)); else c += uCloudLit * uFlash * 0.5;
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export const NOISE = `float eh(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float en(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); return mix(mix(eh(i), eh(i + vec2(1, 0)), u.x), mix(eh(i + vec2(0, 1)), eh(i + vec2(1, 1)), u.x), u.y); }`;
// the water's own waves, as a slope: a few trains of them crossing, the finer let go of as they pass under a pixel
const WATER = `uniform float uTime; uniform vec3 uZenith, uHorizon, uSunCol, uSunDir; uniform float uDay, uSilt;          // BABYLON: uSilt, a river full of earth
vec2 waves(vec2 p, float px) { vec2 s = vec2(0.0); float a = 0.55, w = 23.0; vec2 d = vec2(0.8, 0.6);
  for (int i = 0; i < 7; i++) { float k = 6.2832 / w, f = clamp(1.6 - px * 5.0 / w, 0.0, 1.0); float n = en(p / (w * 2.3) + float(i) * 7.7); if (f > 0.0) s += d * cos(dot(p, d) * k + n * 6.0 - uTime * sqrt(9.81 * k)) * 0.075 * f * (0.55 + 0.45 * n); w *= 0.57; d = mat2(-0.31, 0.951, -0.951, -0.31) * d; }
  return s; }
vec3 waterCol(vec3 view, vec2 p, float px, float deep, vec3 floorCol, float calm) {
  vec2 s = waves(p, px) * calm * (1.0 - 0.72 * uSilt); vec3 n = normalize(vec3(-s.x, 1.0, -s.y)); float c = max(dot(n, view), 0.02), rough = clamp(px / 14.0, 0.0, 1.0), F = 0.02 + 0.98 * pow(1.0 - c, 5.0) * mix(1.0, 0.62, rough) * (1.0 - 0.5 * uSilt);
  vec3 r = reflect(-view, n); r.y = abs(r.y); vec3 sky = mix(uHorizon, uZenith, pow(clamp(r.y + rough * 0.18, 0.0, 1.0), 0.55));
  float path = deep * (1.0 + 0.6 / max(view.y, 0.25)); vec3 thro = exp(-path * mix(vec3(0.32, 0.07, 0.045), vec3(1.5, 1.7, 2.3), uSilt)), body = mix(vec3(0.004, 0.030, 0.052), vec3(0.235, 0.195, 0.108) * (0.82 + 0.36 * en(p * vec2(0.021, 0.007))) * (0.12 + 0.88 * smoothstep(0.05, 0.7, uDay)), uSilt);
  vec3 col = (mix(body, floorCol, thro)) * uDay; float g = max(dot(r, uSunDir), 0.0);
  return mix(col, sky, F) + uSunCol * F * (pow(g, mix(900.0, 60.0, rough)) * mix(26.0, 1.6, rough)) * step(0.0, uSunDir.y);
}`;

// ---- the sea: the same points at the water's level, each knowing how deep it is there (../worlds/land.js asks for it too)
export function seaMaterial(uniforms, bend) { const m = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog]), transparent: true, depthWrite: true, fog: true,
    vertexShader: `uniform vec2 uMid; uniform vec3 uEye; varying vec3 vW; varying vec2 vQ; varying float vDeep;
      #include <fog_pars_vertex>
      void main() { vec4 w = modelMatrix * vec4(position.x, 0.0, position.z, 1.0); vec2 o = w.xz - uEye.xz; w.y -= dot(o, o) * ${bend.toExponential(6)}; vW = w.xyz; vQ = position.xz + uMid; vDeep = -position.y; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `varying vec3 vW; varying vec2 vQ; varying float vDeep; uniform vec3 uEye; uniform float uCut;
      #include <common>
      #include <fog_pars_fragment>
      ${NOISE} ${WATER}
      void main() { if (vDeep < (uCut > 0.5 ? 0.0 : -0.4)) discard; vec3 view = normalize(uEye - vW); float px = length(fwidth(vQ)), swell = 0.12 * sin(uTime * 0.7 + en(vQ / 40.0) * 9.0), deep = max(vDeep + swell, 0.0);
        vec3 col = waterCol(view, vQ, px, deep + (uCut > 0.5 ? 3.0 : 0.0), vec3(0.30, 0.27, 0.20), 1.0); float path = deep * (1.0 + 0.6 / max(view.y, 0.25)), a = uCut > 0.5 ? 1.0 : clamp(1.0 - exp(-path * (0.55 + 2.2 * uSilt)) + 0.02 + pow(1.0 - max(view.y, 0.0), 5.0), 0.0, 1.0) * smoothstep(-0.02, 0.05, vDeep + swell);
        float f = smoothstep(0.5, 0.0, abs(deep - 0.16)) * (1.0 - uSilt) * smoothstep(0.42, 0.7, en(vQ * 1.7 + uTime * 0.25) * 0.6 + en(vQ * 6.0) * 0.4) * (1.0 - smoothstep(0.3, 2.0, px)); col = mix(col, vec3(0.85) * uDay, f * 0.8); a = max(a, f * 0.8);
        gl_FragColor = vec4(col, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` }); Object.assign(m.uniforms, uniforms); return m; }

export function createLand({ renderer, lite = false, light = 'pale', ground, tint, place = 'earth' }) {
  const scene = new THREE.Scene(), geos = [], mats = [], time = { value: 0 }, drops = createDrops(DROPS), phone = !!globalThis.matchMedia?.('(pointer: coarse)')?.matches && Math.min(globalThis.screen?.width || 1e4, globalThis.screen?.height || 1e4) < 900; lite ||= phone;
  const U = { uTime: time, uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3() }, uSunCol: { value: new THREE.Color() }, ...cloudUniforms(), uStars: { value: 0 }, uThin: { value: 1 }, uDip: { value: 0 }, uPaint: { value: new THREE.Vector3(1, 1, 1) }, uDay: { value: 1 }, uEye: { value: new THREE.Vector3() },
    uCol: { value: null }, uSurf: { value: null }, uMaps: { value: 0 }, uWarm: { value: ground.warm(0, 0) + 0.0062 * Math.max(0, ground.height(0, 0) - ground.lift) }, uLift: { value: ground.lift }, uSilt: { value: ground.town?.lift ? 1 : 0 } };
  U.uSunDir = U.uSun;
  const skyGeo = new THREE.IcosahedronGeometry(1, 5), skyMat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, fog: false }); geos.push(skyGeo); mats.push(skyMat);
  const dome = new THREE.Mesh(skyGeo, skyMat); dome.frustumCulled = false; dome.renderOrder = -10; dome.scale.setScalar(1000); scene.add(dome);
  const veil = createVeil(skyGeo, U, { vert: SKY_VERT, toned: true, dip: 'uDip' }); mats.push(veil.material); dome.add(veil);          // (the clouds go before the stars and the Moon)
  const key = new THREE.DirectionalLight(0xffffff, 2), fill = new THREE.HemisphereLight(0xffffff, 0x444444, 1); scene.add(key, key.target, fill); scene.fog = new THREE.FogExp2(0xffffff, 2e-5);
  // one shadow map round the body, for what stands on the ground
  const SH = lite ? 45 : 90; key.castShadow = true; key.shadow.mapSize.setScalar(lite ? 1024 : 2048); Object.assign(key.shadow.camera, { left: -SH, right: SH, top: SH, bottom: -SH, near: 10, far: 900 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.12;
  const wasShadow = [renderer.shadowMap.enabled, renderer.shadowMap.type]; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // ---- the ground's own look
  const mean = MEAN.map((m) => `vec3(${m.map((x) => x.toFixed(4)).join(', ')})`), FINE = [3.75, 2, 2.5, 1.5, 2, 2], WIDE = [30, 16, 20, 12, 16, 16];
  // (one for each ring, as each has numbers of its own; they share one program)
  const landMat = (own) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.93, metalness: 0, envMapIntensity: 0.35 }); mats.push(m); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, own);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aCover; attribute vec4 aHue; uniform vec2 uMid; uniform vec3 uEye; varying vec3 vP; varying vec3 vN; varying vec4 vCover; varying vec3 vHue; varying float vFar; varying float vY;`)
      .replace('#include <begin_vertex>', `vec3 transformed = position; vP = vec3(position.x + uMid.x, position.y, position.z + uMid.y); vN = normalize(normal); vCover = aCover; vHue = aHue.rgb * aHue.rgb; vY = position.y;
      { vec3 w = (modelMatrix * vec4(position, 1.0)).xyz; float d2 = dot(w.xz - uEye.xz, w.xz - uEye.xz); vFar = sqrt(d2); transformed.y -= d2 * ${BEND.toExponential(6)}; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vP; varying vec3 vN; varying vec4 vCover; varying vec3 vHue; varying float vFar; varying float vY; uniform mediump sampler2DArray uCol; uniform mediump sampler2DArray uSurf; uniform float uMaps, uWarm, uLift, uCut; vec3 eNor; float eRough; float eAo;
      ${NOISE} ${WATER}
      const vec3 EM[6] = vec3[6](${mean.slice(0, 6).join(', ')}); const float EF[6] = float[6](${FINE.map((x) => x.toFixed(2)).join(', ')}); const float EW[6] = float[6](${WIDE.map((x) => x.toFixed(2)).join(', ')});
      void eRead(int i, vec2 uv, vec2 gx, vec2 gy, float wide, out vec4 c, out vec4 s) { float a = EF[i], b = EW[i], l = float(i);
        if (wide < 0.999) { c = textureGrad(uCol, vec3(uv / a, l), gx / a, gy / a); s = textureGrad(uSurf, vec3(uv / a, l), gx / a, gy / a); }
        if (wide > 0.001) { vec4 c2 = textureGrad(uCol, vec3(uv / b, l), gx / b, gy / b), s2 = textureGrad(uSurf, vec3(uv / b, l), gx / b, gy / b); if (wide >= 0.999) { c = c2; s = s2; } else { c = mix(c, c2, wide); s = mix(s, s2, wide); } } }`)
      .replace('#include <color_fragment>', `
      vec3 N0 = normalize(vN); float steep = length(N0.xz) / max(N0.y, 0.05), high = vY - uLift; if (uCut > 0.5 && uLift < 1.0 && vY < 0.0) discard;
      vec2 P = vP.xz; float n1 = en(P / 61.0), n2 = en(P / 9.0), n3 = en(P / 430.0), wide = smoothstep(26.0, 60.0, vFar), px = length(fwidth(P));
      float green = vCover.r, bare = vCover.g, wood = vCover.b, warm = uWarm - 0.0062 * high;
      // which stuff: two at most are read, the one most there and the next
      float w[6]; float rock = smoothstep(0.62, 0.9, steep + (n1 - 0.5) * 0.3 + (n2 - 0.5) * 0.16), beach = (uLift < 1.0 ? 1.0 : 0.0) * (1.0 - smoothstep(2.2, 4.6, high + (n1 - 0.5) * 2.4)) * smoothstep(-8.0, 4.0, warm + 12.0), soil = 1.0 - rock;
      float cool = 1.0 - smoothstep(3.0, 11.0, warm);
      w[4] = smoothstep(1.0, 1.5, steep + (n1 - 0.5) * 0.4); w[3] = rock * (1.0 - w[4]); w[5] = soil * beach * smoothstep(0.35, 0.65, n3 * 0.6 + cool * 0.5); w[0] = soil * beach * (1.0 - smoothstep(0.35, 0.65, n3 * 0.6 + cool * 0.5));
      float land = soil * (1.0 - beach), veg = smoothstep(0.16, 0.46, green + (n1 - 0.5) * 0.36 + (n2 - 0.5) * 0.22);
      w[2] = land * smoothstep(0.35, 0.7, wood + (n2 - 0.5) * 0.4); w[1] = land * veg * (1.0 - smoothstep(0.35, 0.7, wood + (n2 - 0.5) * 0.4)); w[0] += land * (1.0 - veg) * (1.0 - cool * 0.75) * (1.0 - w[2]); w[5] += land * (1.0 - veg) * cool * 0.75;
      int a = 0, b = 1; for (int i = 0; i < 6; i++) if (w[i] > w[a]) a = i; if (a == b) b = 0; for (int i = 0; i < 6; i++) if (i != a && w[i] > w[b]) b = i;
      vec4 ca, sa, cb, sb; vec3 dx = dFdx(vP), dy = dFdy(vP); bool side = N0.y < 0.72; vec2 uv = P, gx = dx.xz, gy = dy.xz; if (side) { bool ax = abs(N0.x) > abs(N0.z); uv = ax ? vP.zy : vP.xy; gx = ax ? dx.zy : dx.xy; gy = ax ? dy.zy : dy.xy; }
      float close = 0.0; vec3 alb; eNor = N0; eRough = 0.92; eAo = 1.0;
      if (uMaps > 0.5 && vFar < 2600.0) {
        eRead(a, a == 3 || a == 4 ? uv : P, a == 3 || a == 4 ? gx : dx.xz, a == 3 || a == 4 ? gy : dy.xz, wide, ca, sa); cb = ca; sb = sa; float t = w[b] / (w[a] + w[b] + 1e-4);
        if (t > 0.04) { eRead(b, b == 3 || b == 4 ? uv : P, b == 3 || b == 4 ? gx : dx.xz, b == 3 || b == 4 ? gy : dy.xz, wide, cb, sb); t = smoothstep(-0.18, 0.18, t - 0.5 + (cb.a - ca.a) * 0.45); } else t = 0.0;
        vec4 c = mix(ca, cb, t), sf = mix(sa, sb, t); alb = c.rgb; vec3 m = mix(EM[a], EM[b], t); vec2 nn = (sf.xy * 2.0 - 1.0) * (1.0 - smoothstep(300.0, 1400.0, vFar)); eRough = clamp(sf.z, 0.6, 1.0); eAo = mix(1.0, sf.w, 0.8);
        if (side) { bool ax = abs(N0.x) > abs(N0.z); eNor = normalize(N0 + (ax ? vec3(0.0, nn.y, nn.x) : vec3(nn.x, nn.y, 0.0)) * 0.9); } else eNor = normalize(N0 + vec3(nn.x, 0.0, nn.y));
        close = 1.0 - smoothstep(500.0, 2500.0, vFar);
        // the stuff keeps its grain and takes the country's own colour: a red desert's sand is red
        vec3 grain = alb / m; float lum = dot(vHue, vec3(0.3, 0.6, 0.1)); vec3 own = mix(m, m * (vHue / max(lum, 0.02)) * mix(1.0, clamp(lum / dot(m, vec3(0.3, 0.6, 0.1)), 0.45, 1.6), 0.6), (1.0 - w[4] * 0.5) * (1.0 - beach * 0.8) * (a == 1 || a == 2 ? 0.7 : 0.75)); alb = grain * own; if (a == 1 || a == 2) { float g = dot(alb, vec3(0.3, 0.6, 0.1)); alb = mix(vec3(g), alb, 0.78) * vec3(1.12, 1.0, 0.92); }
      } else { alb = EM[a]; }
      // from afar the country is the colour the picture of the Earth has it, broken by its own woods, rock and light
      vec3 afar = vHue * (0.82 + 0.5 * en(P / 170.0)) * mix(1.0, 0.72, wood * 0.8); afar = mix(afar, mix(EM[3], afar, 0.45), rock); afar = mix(afar, vec3(0.42, 0.37, 0.28), beach * 0.7);
      alb = mix(afar, alb, close); alb *= mix(1.0, 0.86 + 0.28 * n1, 1.0 - wide * 0.4);
      if (high < 0.5 && uLift < 1.0) { float wet = 1.0 - smoothstep(-0.1, 0.5, high); alb *= mix(1.0, 0.55, wet); eRough = mix(eRough, 0.35, wet * step(0.0, high)); }
      // snow lies where the year is cold enough for it to stay, not on what is too steep to hold it
      float snow = smoothstep(-1.5, -5.5, warm + (n1 - 0.5) * 3.0 + (n3 - 0.5) * 3.0 + steep * 2.5) * (1.0 - smoothstep(0.75, 1.25, steep + (n2 - 0.5) * 0.3)); snow = max(snow, smoothstep(0.34, 0.6, min(vHue.r, vHue.b)) * (1.0 - smoothstep(0.9, 1.4, steep)) * step(warm, 6.0));
      if (high > 0.3) { alb = mix(alb, vec3(0.80, 0.84, 0.90), snow); eNor = normalize(mix(eNor, N0, snow * 0.75)); eRough = mix(eRough, 0.75, snow); eAo = mix(eAo, 1.0, snow); }
      diffuseColor.rgb = alb;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = eRough;').replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(eNor, 0.0)).xyz);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= eAo; reflectedLight.indirectSpecular *= eAo;')
      .replace('#include <opaque_fragment>', `if (vCover.a > 0.5) { vec3 view = normalize(vec3(uEyeW - vec3(vP.x, vY, vP.z) - uShift)); outgoingLight = waterCol(view, vP.xz, px, 6.0, vec3(0.05), 0.35); }
      #include <opaque_fragment>`).replace('void main() {', 'uniform vec3 uEyeW, uShift;\nvoid main() {');
  }; return m; };
  const PER = () => ({ uMid: { value: new THREE.Vector2() }, uCut: { value: 0 }, uEyeW: { value: new THREE.Vector3() }, uShift: { value: new THREE.Vector3() } });
  const seaMat = (own) => { const m = seaMaterial({ ...U, ...own }, BEND); mats.push(m); return m; };

  const rings = Array.from({ length: RINGS.count }, (_, k) => {
    const own = PER(), g = new THREE.BufferGeometry(), sg = new THREE.BufferGeometry(), land = new THREE.Mesh(g, landMat(own)), sea = new THREE.Mesh(sg, seaMat(own)); own.uCut.value = k >= 3 ? 1 : 0;
    land.receiveShadow = k < 3; land.visible = sea.visible = false; land.renderOrder = RINGS.count - k; sea.renderOrder = -5 + (RINGS.count - k) / 100;          // (the sea before everything else one can see through, a body of light above all; it hides what is under it by its depth)
     land.frustumCulled = sea.frustumCulled = true;
    scene.add(land, sea); return { k, own, g, sg, land, sea, x: 0, z: 0 };
  });
  const mod = (v) => ((v % TILE) + TILE) % TILE;
  function put(r) {
    const o = rings[r.k]; if (!r.on) { o.land.visible = o.sea.visible = false; o.on = false; return; }
    if (r.pos) {
      const P = new THREE.BufferAttribute(r.pos, 3); o.g.dispose(); o.sg.dispose(); o.g.setAttribute('position', P); o.sg.setAttribute('position', P);
      o.g.setAttribute('normal', new THREE.BufferAttribute(r.nor, 4, true)); o.g.setAttribute('aCover', new THREE.BufferAttribute(r.cover, 4, true)); o.g.setAttribute('aHue', new THREE.BufferAttribute(r.hue, 4, true));
      o.x = r.ci * r.S; o.z = r.cj * r.S; o.own.uMid.value.set(mod(o.x), mod(o.z)); o.own.uShift.value.set(o.x - mod(o.x), 0, o.z - mod(o.z)); const R = r.S * RINGS.n * 0.75; o.g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, (r.lo + r.hi) / 2 - R * R * BEND / 2, 0), R + (r.hi - r.lo) / 2 + R * R * BEND); o.sg.boundingSphere = o.g.boundingSphere;
      o.land.position.set(o.x, 0, o.z); o.sea.position.set(o.x, 0, o.z); o.on = true; o.hi = r.hi;
    }
    o.g.setIndex(new THREE.BufferAttribute(r.land, 1)); o.sg.setIndex(new THREE.BufferAttribute(r.sea, 1)); o.land.visible = o.on && r.land.length > 0; o.sea.visible = o.on && r.sea.length > 0;
  }
  let worker = null, dead = false, sent = 0, waiting = 1, firstAt = 0;
  try { worker = new Worker(new URL('./rings.js', import.meta.url), { type: 'module' }); worker.onmessage = ({ data }) => { if (dead) return; if (data.failed) { console.error('[earth]', data.failed); return; } for (const r of data.list) put(r); waiting = data.waiting; firstAt ||= performance.now(); }; worker.onerror = (e) => console.error('[earth] the ground could not be worked out', e.message); worker.postMessage({ lat: ground.frame.lat, lon: ground.frame.lon, tint, lite }); } catch (e) { console.error('[earth]', e); }
  loadArrays(renderer, lite ? 'lite' : 'full', (lite ? ['ground-colour-lite.ktx2', 'ground-surface-lite.ktx2'] : ['ground-colour.ktx2', 'ground-surface.ktx2']).map((f) => new URL('../island/ground/' + f, import.meta.url).href)).then(([c, s]) => { if (!dead) { U.uCol.value = c; U.uSurf.value = s; U.uMaps.value = 1; } }).catch((e) => console.warn('[earth] the ground\'s surfaces did not arrive', e));
  { const e = new THREE.DataArrayTexture(new Uint8Array(4), 1, 1, 1); e.needsUpdate = true; U.uCol.value = U.uSurf.value = e; geos.push(e); }

  const trees = createTrees(scene, { ground, tint, lite, sun: U.uSun, time });

  // ---- the lights, by name (the island's own)
  const pmrem = new THREE.PMREMGenerator(renderer); let envRT = null, lightName = '', indoor = 1, L = ISLAND_LIGHTS.pale, thin = 1, left = 1, heavens = null, cover = 0, rains = 0, wrapped = '';
  // (left: what an eclipse leaves of the day's light, 1 on any other day)
  function dim() {
    U.uZenith.value.setRGB(...L.zenith).multiplyScalar((0.03 + 0.97 * thin) * left); U.uHorizon.value.setRGB(...L.horizon).multiplyScalar(left); if (heavens?.told.full) U.uHorizon.value.add(RIM); U.uThin.value = thin; U.uSunCol.value.setRGB(...L.sunCol).multiplyScalar(left); tintClouds(U, L, cover, left); U.uCloud.value = cover; hazed(U, scene.fog.color.setRGB(...L.horizon).multiplyScalar(left), cover); scene.environmentIntensity = left;
    key.intensity = L.sunAmt * indoor * (1 + 0.25 * (1 - thin)) * left; fill.intensity = L.hemi * indoor * (0.35 + 0.65 * thin) * left; U.uDay.value = (L.sunAmt * Math.max(0.1, L.sun[1] / Math.hypot(...L.sun)) + L.hemi) / Math.PI * 0.95 * left;
  }
  // ---- what truly stands in that sky (../space/heavens.js): it comes when the ground is there, and nothing waits for it
  const behind = new THREE.Color();
  import('../space/heavens.js').then((m) => { if (!dead) heavens = m.createHeavens({ scene, lat: ground.frame.lat, lon: ground.frame.lon, light: lightName }); }).catch((e) => console.error('[earth] the sky could not be hung', e));
  function hang(dt, camera, height) {
    if (!heavens) return; const s = U.uSun.value; behind.copy(U.uHorizon.value).lerp(U.uZenith.value, Math.pow(Math.max(0, s.y), 0.55)); for (const k of 'rgb') behind[k] += U.uSunCol.value[k] * 0.33 * thin;
    if (!heavens.step({ camera, dt, thin, at: ground.frame.from(bodyAt[0], bodyAt[2]), sun: s, behind, height, px: renderer.getPixelRatio() })) return;
    const h = heavens.told, night = lightName === 'night'; if (h.left !== left) { left = h.left; dim(); }
    // by night the light comes from where the Moon is, when it is up; the painted one is taken down
    if (night && h.moon && h.moon[1] > 0.1) s.set(h.moon[0], Math.max(0.2, h.moon[1]), h.moon[2]).normalize(); else s.set(...L.sun).normalize();
    U.uPaint.value.set(night || h.hid > 0.001 ? 0 : 1, night ? (h.moon && h.moon[1] > 0 ? 0.45 * h.phase * (1 - 0.95 * h.dark) : 0) : 1, 0);
  }
  function setLight(name) {
    const old = lightName; lightName = ISLAND_LIGHTS[name] ? name : 'pale'; L = under(ISLAND_LIGHTS[lightName], cover, rains); U.uStars.value = L.stars; key.color.setRGB(...L.sunCol); fill.color.setRGB(...L.sky); fill.groundColor.setRGB(...L.ground);
    if (old !== lightName) { U.uSun.value.set(...L.sun).normalize(); left = 1; heavens?.setLight(lightName); } const w = `${lightName}${Math.round(cover * 8)}`; if (w === wrapped) { dim(); return lightName; } wrapped = w; const l = left; left = 1; dim(); U.uVeil.value = 0;
    const s = new THREE.Scene(), d = new THREE.Mesh(skyGeo, skyMat); d.frustumCulled = false; d.scale.setScalar(10); s.add(d); const dip = U.uDip.value; U.uDip.value = 0; const next = pmrem.fromScene(s, 0, 0.1, 100); U.uDip.value = dip; envRT?.dispose(); envRT = next; scene.environment = envRT.texture; U.uVeil.value = 1; left = l; dim(); return lightName;
  }
  setLight(light);
  let bodyAt = [0, 0, 0], shaded = new WeakSet(), adoptN = 0;
  const adopt = () => scene.traverse((o) => { if (o.isMesh && !shaded.has(o)) { shaded.add(o); if (o !== dome && o !== veil && !o.userData.earth && !rings.some((r) => r.land === o || r.sea === o) && [].concat(o.material).every((m) => m && !m.transparent && m.type !== 'ShaderMaterial')) { o.castShadow = true; o.receiveShadow = true; } } });
  return {
    scene, drops, place, ground, trees, setLight, get light() { return lightName; }, get key() { return key; }, air: null,
    setIndoor(k) { if (Math.abs(k - indoor) > 1e-3) { indoor = k; dim(); } },
    /** the weather over it (weather.js); over the clouds there is none to see */
    setWeather(w, dt) { const k = Math.max(0, Math.min(1, (thin - 0.72) / 0.13)), c = w.cloud * k, r = w.rain * k; U.uCloudT.value += dt * (0.4 + w.speed * 0.12); U.uFlash.value = w.flash * k; if (Math.abs(c - cover) > 0.012 || Math.abs(r - rains) > 1.5 || (!r && rains)) { cover = c; rains = r; setLight(lightName); } if (w.flash > 0) { dim(); fill.intensity *= 1 + 2 * w.flash * k; } },
    drop() {}, rebase() {}, resize() {}, renderMirror() {}, setScale() {},
    /** what the country is where one stands: { is, up } (there.mjs COUNTRY) */
    country(p) { const h = ground.height(p[0], p[2]), up = h - ground.lift, [lat, lon] = ground.frame.from(p[0], p[2]), warm = warmth(lat, up), c = countryAt(tint, lat, lon, up, [0, 0, 0]), sea = !ground.dry && up < 0; return { up, warm, is: sea ? (up > -4 ? 'shore' : 'sea') : !ground.dry && up < 3 ? 'shore' : warm < -5 ? 'snow' : forestAt(p[0], p[2], c.wood, warm, Math.max(5, up), Math.hypot(...ground.slope(p[0], p[2], 2))) > 0.4 ? 'wood' : c.green > 0.3 ? 'grass' : 'bare' }; },
    /** the ground worked out for an eye not here yet; has: is ring k drawn, or as near one as that height asks for */
    look(p, high) { worker?.postMessage({ x: p.x, z: p.z, high }); }, has: (k) => rings.some((r) => r.on && r.k <= k),
    read: () => ({ rings: rings.filter((r) => r.on).map((r) => r.k), waiting, squares: ground.squares(), failed: ground.failed, thin, trees: trees.read(), tris: rings.reduce((a, r) => a + (r.on ? ((r.g.index?.count || 0) + (r.sg.index?.count || 0)) / 3 : 0), 0) }),
    update(t, camera) {
      const dt = Math.min(0.1, Math.max(0, t - time.value)); time.value = t; const p = camera.position, high = Math.max(1, p.y - (ground.dry ? ground.height(p.x, p.z) : Math.max(0, ground.height(p.x, p.z)))), over = Math.max(0, p.y - ground.lift), now = performance.now();
      if (worker && now - sent > 120) { sent = now; worker.postMessage({ x: p.x, z: p.z, high }); }
      const k = Math.exp(-over / 8200); if (Math.abs(k - thin) > 0.01) { thin = k; dim(); } scene.fog.density = L.fog * 0.62 * (0.12 + 0.88 * Math.exp(-over / 5200)); U.uDip.value = Math.sqrt(2 * over / RE);
      // what is near is never cut, and what is far does not fight: the nearest the eye draws goes out with its height
      const near = high < 30 ? 0.1 : Math.min(2, 0.1 + (high - 30) * 0.004); if (Math.abs(near - camera.near) > 0.02) { camera.near = near; camera.updateProjectionMatrix(); }
      U.uEye.value.copy(p); for (const r of rings) r.own.uEyeW.value.copy(p); dome.position.copy(p); hang(dt, camera, renderer.domElement.height);
      const b = bodyAt, tx = key.shadow.camera.right * 2 / key.shadow.mapSize.x, X = Math.round(b[0] / tx) * tx, Z = Math.round(b[2] / tx) * tx; key.target.position.set(X, b[1], Z); key.position.copy(U.uSun.value).multiplyScalar(450).add(key.target.position); key.castShadow = high < 260;
      trees.frame(camera, t); if (adoptN++ % 20 === 0) adopt();
    },
    live(dt, t, body, world) { bodyAt = body.p; trees.live(body.p, Math.max(0, body.p[1] - ground.height(body.p[0], body.p[2])), world?.ships); },
    get heavens() { return heavens; },
    dispose() { dead = true; heavens?.dispose(); worker?.terminate(); trees.dispose(); envRT?.dispose(); pmrem.dispose(); key.shadow.map?.dispose(); key.dispose(); for (const r of rings) { r.g.dispose(); r.sg.dispose(); } for (const g of geos) g.dispose(); for (const m of mats) m.dispose(); [renderer.shadowMap.enabled, renderer.shadowMap.type] = wasShadow; },
  };
}
