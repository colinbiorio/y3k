// land.js: THE GROUND OF ANOTHER WORLD, DRAWN (three.js). It stands where the Earth's stands (../earth/land.js: view.js asks the same
// of both), and its ground comes from the same worker (../earth/rings.js) by this world's recipe (recipe.mjs). What is its own:
// the dust, with craters down to a hand's breadth; the stones; and the sky, which is the true one: the Sun where it is at this
// instant, over the horizon or under it, and the worlds that hang there at their own size and phase.
import * as THREE from 'three';
import { createDust } from './dust.js';
import { siteOf } from '../space/site.mjs';
import { DROPS, createDrops } from '../rings.js';
import { loadArrays, MEAN } from '../island/terrain.js';
import { RINGS } from '../earth/lay.mjs';
import { NOISE, SKY_VERT, seaMaterial, tintFor } from '../earth/land.js';
import { MOON_MAPS } from '../solar/moonmaps.js';
import { GLOBE_MAPS } from '../solar/globemaps.js';
import { RING, ringStrip } from '../solar/globes.js';
import { when } from '../solar/clock.js';
import { createSol } from '../space/sol.mjs';
import { groundWay } from '../space/way.mjs';
import { covered } from '../space/events.mjs';
import { AU, toAxes } from '../space/sol.mjs';
import { equatorialToEcliptic } from '../solar/ephemeris.js';
import { WORLDS, worldAt } from './recipe.mjs';
import { TALL } from './ground.js';

const SOLAR = '../solar/', FAR = 900;
const mapOf = (id) => (id === 'earth' ? { url: '../space/maps/earth.jpg', rho: 1 } : id === 'moon' ? { url: SOLAR + MOON_MAPS.albedo.file, rho: MOON_MAPS.RHO_MAX, mean: MOON_MAPS.rhoMean } : GLOBE_MAPS[id]?.file ? { url: SOLAR + GLOBE_MAPS[id].file, rho: GLOBE_MAPS[id].RHO_MAX, mean: GLOBE_MAPS[id].rhoMean } : null);
/** the colours of a world round a place, as numbers (../earth/lay.mjs tintAt), and what a full white in them reflects */
export async function groundTint(body, lat, lon) { const M = mapOf(body); if (!M) return { tint: null, rho: 1 }; return { tint: await tintFor(lat, lon, M.url, Math.min(40, 300000 / (WORLDS[body].R * Math.PI / 180))), rho: M.rho }; }

const SKY = `varying vec3 vDir; uniform vec3 uZenith, uHorizon, uDusk, uSun, uSunCol; uniform float uStars, uAir, uDip, uSunR, uDay, uOpen;
float h1(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
void main() {
  vec3 d = normalize(vDir); float up = d.y + uDip, u = max(up, 0.0), s = max(dot(d, uSun), 0.0), a = acos(min(s, 1.0));
  vec3 c = mix(uHorizon, uZenith, pow(u, 0.5)) * uAir * uDay;
  c += uDusk * uAir * (pow(s, 26.0) * 0.8 + pow(s, 6.0) * 0.16) * smoothstep(-0.28, 0.02, uSun.y);         // about the Sun the dust scatters forward, and on Mars that light is blue
  float seen = smoothstep(-0.004, 0.0, up);
  c += uSunCol * (smoothstep(uSunR * 1.06, uSunR * 0.94, a) * 40.0 + (exp(-a / (uSunR * 1.6)) * 1.6 + exp(-a * 26.0) * 0.10) * uOpen) * seen;
  vec3 q = floor(d * 460.0); float st = h1(q), big = h1(q + 5.0); c += uStars * mix(vec3(1.0, 0.86, 0.72), vec3(0.76, 0.86, 1.0), h1(q + 3.0)) * smoothstep(0.9962, 1.0, st) * (0.25 + 1.6 * big * big * big) * smoothstep(0.0, 0.02, up);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** over: a made world's sky, its system and their faces (../stars/down.js skyOf) */
export function createWorldLand({ renderer, lite = false, light = 'pale', ground, survey, tint, rho, over = null }) {
  const id = ground.world, B = worldAt(id), HUE = B.hue || [1, 1, 1], CLEAR = 1 - (B.thick || 0), HIGH = B.high || 11000, BEND = 1 / (2 * B.R), scene = new THREE.Scene(), geos = [], mats = [], time = { value: 0 }, drops = createDrops(DROPS), phone = !!globalThis.matchMedia?.('(pointer: coarse)')?.matches && Math.min(globalThis.screen?.width || 1e4, globalThis.screen?.height || 1e4) < 900; lite ||= phone;
  const V3 = (v = [0, 0, 0]) => ({ value: new THREE.Vector3(...v) }), C3 = (v = [0, 0, 0]) => ({ value: new THREE.Color(...v) });
  const U = { uTime: time, uZenith: C3(B.zenith), uHorizon: C3(B.sky), uDusk: C3(B.dusk), uSun: V3([0, 1, 0]), uSunCol: C3([1, 0.97, 0.92].map((v, i) => v * HUE[i] * CLEAR ** 3)), uStars: { value: 0 }, uAir: { value: B.air ? 1 : 0 }, uDip: { value: 0 }, uSunR: { value: 0.00465 }, uDay: { value: 1 }, uOpen: { value: 1 }, uEye: V3(), uCol: { value: null }, uSurf: { value: null }, uMaps: { value: 0 }, uWind: { value: B.wind ?? (B.air ? 1 : 0) }, uPits: { value: B.pits ?? 1 }, uLives: { value: 0 }, uVein: { value: [[0.55, 0.035, 0], [3, 0.85, 0.12], [0.05, 0.006, 0]].map((v) => new THREE.Vector3(...v)) } };
  if (B.like?.k === 'under') { const c = B.like.glow; U.uLives.value = 1; U.uVein.value = [0.35, 1.6, 0.05].map((k, i) => new THREE.Vector3(...c.map((v) => (v + (i === 1 ? 0.25 : 0)) * k))); }          // what lives under the ice (../stars/own.mjs)
  const skyGeo = new THREE.IcosahedronGeometry(1, 5), skyMat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: SKY_VERT, fragmentShader: SKY, side: THREE.BackSide, depthWrite: false, fog: false }); geos.push(skyGeo); mats.push(skyMat);
  const dome = new THREE.Mesh(skyGeo, skyMat); dome.frustumCulled = false; dome.renderOrder = -10; dome.scale.setScalar(1000); scene.add(dome);
  const key = new THREE.DirectionalLight(0xffffff, 3), fill = new THREE.HemisphereLight(0xffffff, 0x444444, 0.1), shine = new THREE.DirectionalLight(0xc8dcff, 0); scene.add(key, key.target, fill, shine, shine.target); scene.fog = B.air ? new THREE.FogExp2(0xffffff, B.fog) : null;
  const SH = lite ? 45 : 90; key.castShadow = true; key.shadow.mapSize.setScalar(lite ? 1024 : 2048); Object.assign(key.shadow.camera, { left: -SH, right: SH, top: SH, bottom: -SH, near: 10, far: 900 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.1;
  const wasShadow = [renderer.shadowMap.enabled, renderer.shadowMap.type]; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // ---- the ground's own look: its colour from the picture of that world; the grain, the small craters and the ripples here
  const mean = MEAN.map((m) => `vec3(${m.map((x) => x.toFixed(4)).join(', ')})`);
  const landMat = (own) => { const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: 0 }); mats.push(m); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, own);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aCover; attribute vec4 aHue; uniform vec2 uMid; uniform vec3 uEye; varying highp vec3 vP; varying vec3 vN; varying vec4 vCover; varying vec3 vHue; varying float vFar;`)
      .replace('#include <begin_vertex>', `vec3 transformed = position; vP = vec3(position.x + uMid.x, position.y, position.z + uMid.y); vN = normalize(normal); vCover = aCover; vHue = aHue.rgb * aHue.rgb;
      { vec3 w = (modelMatrix * vec4(position, 1.0)).xyz; float d2 = dot(w.xz - uEye.xz, w.xz - uEye.xz); vFar = sqrt(d2); transformed.y -= d2 * ${BEND.toExponential(6)}; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying highp vec3 vP; varying vec3 vN; varying vec4 vCover; varying vec3 vHue; varying float vFar; uniform mediump sampler2DArray uCol; uniform mediump sampler2DArray uSurf; uniform float uMaps, uWind, uPits; vec3 eNor;
      ${NOISE}
      const vec3 EM[6] = vec3[6](${mean.slice(0, 6).join(', ')});
      // the small craters, one at most in a square of c m: as a slope, and how bright its ground is
      vec3 pits(vec2 p, float c, float share) { vec2 q = p / c, i = floor(q), f = fract(q); float a = eh(i + 3.7); if (a > share) return vec3(0.0); vec2 o = vec2(eh(i + 11.3), eh(i + 27.9)) * 0.4 + 0.3; float w = 0.10 + 0.16 * eh(i + 41.1) * eh(i + 5.2), r = length(f - o) / w; if (r > 1.8) return vec3(0.0);
        float fr = 0.25 + 0.75 * eh(i + 63.0) * eh(i + 71.0), sl = r < 1.0 ? 0.62 * r * r * (1.0 + 0.2 * r) : -0.34 * (1.0 - (r - 1.0) / 0.8); return vec3((f - o) / max(length(f - o), 1e-4) * sl * fr, (r < 1.0 ? -0.05 : 0.07) * fr); }
      vec4 grain(float l, vec2 uv, vec2 gx, vec2 gy, out vec2 n) { vec4 s = textureGrad(uSurf, vec3(uv, l), gx, gy); n = s.xy * 2.0 - 1.0; return textureGrad(uCol, vec3(uv, l), gx, gy); }`)
      .replace('#include <color_fragment>', `
      vec3 N0 = normalize(vN); vec2 P = vP.xz; float steep = length(N0.xz) / max(N0.y, 0.05), px = length(fwidth(P)), n1 = en(P / 61.0), n2 = en(P / 9.0), n3 = en(P / 430.0), fresh = vCover.r, broken = vCover.g;
      vec3 alb = vHue * (0.88 + 0.12 * n1 + 0.12 * n3) * (1.0 + 0.45 * fresh); vec2 sl = vec2(0.0); float lum = 1.0;
      { float c = 12.0; for (int k = 0; k < 5; k++) { float f = clamp(1.5 - px * 10.0 / c, 0.0, 1.0); if (f > 0.0) { vec3 q = pits(P + float(k) * 3.3, c, uWind > 0.5 ? 0.16 : 0.72); f *= uPits; sl += q.xy * f * (uWind > 0.5 ? 0.5 : 1.0); lum += q.z * f; } c *= 0.42; } }
      // where there is a wind the dust lies in ripples, across it
      if (uWind > 0.5) { float f = clamp(1.4 - px * 7.0, 0.0, 1.0) * smoothstep(0.35, 0.6, n2 * 0.6 + n3 * 0.5) * (1.0 - smoothstep(0.15, 0.35, steep)); if (f > 0.0) { vec2 d = normalize(vec2(0.86, 0.5)); float ph = dot(P, d) / 0.55 * 6.2832 / 6.2832 + en(P / 2.3) * 1.6 + en(P / 0.9) * 0.4, w = fract(ph); sl += d * (w < 0.72 ? 0.16 : -0.38) * f; }
        float dune = clamp(1.4 - px * 0.4, 0.0, 1.0) * smoothstep(0.5, 0.72, n3) * (1.0 - smoothstep(0.1, 0.3, steep)); float ph2 = dot(P, vec2(0.8, 0.6)) / 17.0 + en(P / 40.0) * 2.0; sl += vec2(0.8, 0.6) * cos(ph2 * 6.2832) * 0.10 * dune; }
      float rock = smoothstep(0.55, 0.8, steep + (n1 - 0.5) * 0.25 + (n2 - 0.5) * 0.2) * (uWind > 0.5 ? 1.0 : 0.6);
      eNor = N0;
      if (uMaps > 0.5 && vFar < 900.0) {
        float near = 1.0 - smoothstep(250.0, 900.0, vFar); vec2 na, nb, gx = dFdx(P), gy = dFdy(P); vec4 a = grain(5.0, P / 1.7, gx / 1.7, gy / 1.7, na), b = grain(5.0, P / 7.3 + 0.37, gx / 7.3, gy / 7.3, nb); float g = dot(a.rgb, vec3(0.333)) / dot(EM[5], vec3(0.333)), g2 = dot(b.rgb, vec3(0.333)) / dot(EM[5], vec3(0.333));
        lum *= mix(1.0, mix(1.0, g, uWind > 0.5 ? 0.45 : 0.22) * mix(1.0, g2, 0.2), near); sl -= (na * 0.28 + nb * 0.18) * near * (uWind > 0.5 ? 0.9 : 0.6);
        if (rock > 0.02) { bool ax = abs(N0.x) > abs(N0.z); vec2 q = ax ? vP.zy : vP.xy, hx = dFdx(q) / 6.0, hy = dFdy(q) / 6.0, nr; vec4 r = grain(3.0, q / 6.0, hx, hy, nr); lum *= mix(1.0, dot(r.rgb, vec3(0.333)) / dot(EM[3], vec3(0.333)), rock * near); eNor = normalize(N0 + (ax ? vec3(0.0, nr.y, nr.x) : vec3(nr.x, nr.y, 0.0)) * rock * near); }
      }
      sl *= 1.0 - 0.6 * vCover.a; lum = mix(lum, 1.0, 0.65 * vCover.a);
      alb *= mix(vec3(1.0), vec3(0.86, 0.82, 0.8), rock * (1.0 - 0.5 * vCover.a)) * clamp(lum, 0.45, 1.7); eNor = normalize(eNor - vec3(sl.x, 0.0, sl.y));
      diffuseColor.rgb = mix(alb, vec3(dot(alb, vec3(0.3, 0.6, 0.1))), uGrey) * uGain;`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(eNor, 0.0)).xyz);').replace('#include <emissivemap_fragment>', `if (vCover.b > 0.01) {          // under a black crust, through its cracks: more and wider ones where it is hotter
        vec2 q = vP.xz + 1.3 * vec2(en(vP.xz / 1.9), en(vP.zx / 1.9 + 7.0)); float wide = length(fwidth(vP.xz)), g = vCover.b, c1 = abs(en(q / 7.0) - 0.5), c2 = abs(en(q / 2.3 + 5.0) - 0.5) + 0.02, w = 0.006 + 0.075 * g * g, a1 = 1.0 - smoothstep(0.0, w + wide * 0.10, c1), a2 = 1.0 - smoothstep(0.0, w * 0.7 + wide * 0.3, c2);
        float run = max(a1 * min(1.0, w / (w + wide * 0.06)), a2 * min(1.0, w / (w + wide * 0.25)) * smoothstep(0.3, 0.6, g)), pool = smoothstep(0.86, 0.98, g + 0.25 * (en(vP.xz / 23.0) - 0.5)); run = max(run, pool * (0.55 + 0.45 * en(q / 3.0)));
        totalEmissiveRadiance += (mix(uVein[0], uVein[1], run * run) * run + uVein[2] * g) * 1.3 * mix(1.0, (0.25 + 1.3 * (1.0 - uDay)) * (0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * 0.7 - en(vP.xz / 41.0) * 25.0), 2.0)), uLives); }`).replace('void main() {', `uniform float uGain, uGrey, uLives, uDay, uTime; uniform vec3 uVein[3];\nvoid main() {`);
  }; return m; };
  U.uGrey = { value: id === 'moon' ? 0.45 : 0 }; U.uGain = { value: id === 'moon' ? 1.9 : B.gain || 1.35 };          // the eye opens to so dark a ground
  const SEA = { uZenith: C3(), uHorizon: C3(), uSunCol: C3() };          // what the sea has to mirror: the sky as it is now
  const rings = Array.from({ length: RINGS.count }, (_, k) => { const own = { uMid: { value: new THREE.Vector2() } }, g = new THREE.BufferGeometry(), land = new THREE.Mesh(g, landMat(own)); land.receiveShadow = k < 3; land.visible = false; land.renderOrder = RINGS.count - k; scene.add(land); if (!B.sea) return { k, own, g, land };
    own.uCut = { value: k >= 3 ? 1 : 0 }; const sg = new THREE.BufferGeometry(), m = seaMaterial({ ...U, uSunDir: U.uSun, uZenith: SEA.uZenith, uHorizon: SEA.uHorizon, uSunCol: SEA.uSunCol, ...own }, BEND), sea = new THREE.Mesh(sg, m); mats.push(m); sea.visible = false; sea.renderOrder = -5 + (RINGS.count - k) / 100; scene.add(sea); return { k, own, g, land, sg, sea }; });
  function put(r) {
    const o = rings[r.k]; if (!r.on) { o.land.visible = false; if (o.sea) o.sea.visible = false; o.on = false; return; }
    if (r.pos) {
      o.g.dispose(); o.g.setAttribute('position', new THREE.BufferAttribute(r.pos, 3)); o.g.setAttribute('normal', new THREE.BufferAttribute(r.nor, 4, true)); o.g.setAttribute('aCover', new THREE.BufferAttribute(r.cover, 4, true)); o.g.setAttribute('aHue', new THREE.BufferAttribute(r.hue, 4, true));
      const x = r.ci * r.S, z = r.cj * r.S, R = r.S * RINGS.n * 0.75; o.own.uMid.value.set(x, z); o.g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, (r.lo + r.hi) / 2 - R * R * BEND / 2, 0), R + (r.hi - r.lo) / 2 + R * R * BEND); o.land.position.set(x, 0, z); o.on = true;
      if (o.sea) { o.sg.dispose(); o.sg.setAttribute('position', o.g.attributes.position); o.sg.boundingSphere = o.g.boundingSphere; o.sea.position.set(x, 0, z); }
    }
    o.g.setIndex(new THREE.BufferAttribute(r.land, 1)); o.land.visible = o.on && r.land.length > 0; if (o.sea) { o.sg.setIndex(new THREE.BufferAttribute(r.sea, 1)); o.sea.visible = o.on && r.sea.length > 0; }
  }
  let worker = null, dead = false, sent = 0;
  try { worker = new Worker(new URL('../earth/rings.js', import.meta.url), { type: 'module' }); worker.onmessage = ({ data }) => { if (dead) return; if (data.failed) { console.error('[worlds]', data.failed); return; } for (const r of data.list) put(r); }; worker.onerror = (e) => console.error('[worlds] the ground could not be worked out', e.message); worker.postMessage({ world: id, lat: ground.frame.lat, lon: ground.frame.lon, survey, tint, rho, lite, ...(over ? { made: { ...B, page: null } } : {}) }); } catch (e) { console.error('[worlds]', e); }
  { const e = new THREE.DataArrayTexture(new Uint8Array(4), 1, 1, 1); e.needsUpdate = true; U.uCol.value = U.uSurf.value = e; geos.push(e); }
  loadArrays(renderer, lite ? 'lite' : 'full', (lite ? ['ground-colour-lite.ktx2', 'ground-surface-lite.ktx2'] : ['ground-colour.ktx2', 'ground-surface.ktx2']).map((f) => new URL('../island/ground/' + f, import.meta.url).href)).then(([c, s]) => { if (!dead) { U.uCol.value = c; U.uSurf.value = s; U.uMaps.value = 1; } }).catch((e) => console.warn('[worlds] the ground\'s surfaces did not arrive', e));

  // ---- the stones: three shapes, each beaten a little differently; the least of them only close by
  const shapes = [0, 1, 2].map((n) => {
    const g = new THREE.IcosahedronGeometry(0.5, lite ? 2 : 3), p = g.attributes.position, v = new THREE.Vector3(), cut = Array.from({ length: 9 }, (_, k) => { const a = k * 2.4 + n * 1.7, y = 1 - 2 * (k + 0.5) / 9, r = Math.sqrt(1 - y * y); return [Math.cos(a) * r, y, Math.sin(a) * r, 0.33 + 0.12 * (((k * 7 + n * 3) % 5) / 5)]; });
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); for (const [x, y, z, d] of cut) { const o = v.x * x + v.y * y + v.z * z - d; if (o > 0) { v.x -= x * o * 0.9; v.y -= y * o * 0.9; v.z -= z * o * 0.9; } } p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); geos.push(g); return g;
  });
  const stoneMat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: 0 }); mats.push(stoneMat);
  stoneMat.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying highp vec3 vP; uniform vec3 uEye;').replace('#include <project_vertex>', `vec4 wP = instanceMatrix * vec4(transformed, 1.0); vP = wP.xyz; { vec2 o = wP.xz - uEye.xz; wP.y -= dot(o, o) * ${BEND.toExponential(6)}; } vec4 mvPosition = viewMatrix * wP; gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying highp vec3 vP;\n${NOISE}`).replace('#include <color_fragment>', '#include <color_fragment>\n vec3 cn = normalize(cross(dFdx(vP), dFdy(vP))); float t = en(vP.xz * 7.0 + vP.y * 3.0) * 0.5 + en(vP.zy * 23.0 + vP.x * 9.0) * 0.5; diffuseColor.rgb *= 0.72 + 0.56 * t; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.25, smoothstep(0.4, 0.9, cn.y));'); };
  const REACH = lite ? [16, 80, 420] : [26, 150, 800], MOST = lite ? [260, 160, 120] : [700, 420, 320], M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), COL = new THREE.Color(), hue = [0, 0, 0, 0], cov = [0, 0, 0, 0], tmp = [0, 0, 0];
  const heaps = REACH.map((reach, k) => ({ reach, x: Infinity, z: 0, m: shapes.map((g) => { const m = new THREE.InstancedMesh(g, stoneMat, MOST[k]); m.count = 0; m.frustumCulled = false; m.castShadow = k < 2 || !lite; m.receiveShadow = true; m.userData.world = true; scene.add(m); return m; }) }));
  function strew(x, z) {
    for (let k = 0; k < 3; k++) {
      const H = heaps[k]; if (Math.hypot(x - H.x, z - H.z) < H.reach * 0.14) continue; H.x = x; H.z = z; const n = [0, 0, 0];
      for (const q of ground.stones(k, x, z, H.reach)) {
        if (Math.hypot(q.x - x, q.z - z) > H.reach) continue; const f = Math.floor(q.s * 3) % 3, m = H.m[f]; if (n[f] >= MOST[k]) continue;
        E.set((q.s * 7 % 1 - 0.5) * 0.7, q.a, (q.s * 13 % 1 - 0.5) * 0.7); M4.compose(P3.set(q.x, q.y + q.d * (TALL - 0.36), q.z), Q.setFromEuler(E), S3.set(q.d, q.d * (0.78 + 0.2 * (q.s * 31 % 1)), q.d * (0.8 + 0.3 * (q.s * 17 % 1)))); m.setMatrixAt(n[f], M4);
        ground.paint(q.x, q.z, 0, 0, cov, hue, tmp); const g = U.uGain.value * (B.air ? 0.72 : 1.18) * (0.8 + 0.4 * (q.s * 5 % 1)); m.setColorAt(n[f]++, COL.setRGB((hue[0] / 255) ** 2 * g, (hue[1] / 255) ** 2 * g, (hue[2] / 255) ** 2 * g));
      }
      H.m.forEach((m, f) => { m.count = n[f]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
    }
  }

  // ---- the sky's own bodies: the Sun's way, and every world wide enough to be seen as more than a point
  const sys = over ? over.sys : createSol(), self = over ? over.id : id, hung = new Map(), ballGeo = new THREE.SphereGeometry(1, 48, 32), W3 = new THREE.Vector3(); geos.push(ballGeo); let skyT = -1e9, sunUp = 1, glow = 0, ringed = 0;
  const loader = new THREE.TextureLoader(), white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true; geos.push(white);
  function ball(b) {
    let o = hung.get(b.id); if (o) return o; const M = over ? null : mapOf(b.id), bare = !over && !M && GLOBE_MAPS[b.id]?.rhoMean, u = { uHue: V3(bare || [1, 1, 1]), uMap: { value: white }, uRho: { value: M ? M.rho : 1 }, uTurn: { value: new THREE.Matrix3() }, uTo: V3(), uFade: { value: CLEAR ** 2 }, uHorizon: U.uHorizon, uK: { value: 5 }, uRing: { value: 0 }, uAt: V3([0, 1, 0]) };
    const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, fog: false, vertexShader: 'varying vec3 vN; void main() { vN = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }',
      fragmentShader: 'varying vec3 vN; uniform sampler2D uMap; uniform float uRho, uFade, uK, uRing; uniform mat3 uTurn; uniform vec3 uTo, uHue, uAt; void main() { vec3 n = normalize(vN), q = uTurn * n; vec2 uv = vec2(atan(q.y, q.x) / 6.2831853 + 0.5, asin(clamp(q.z, -1.0, 1.0)) / 3.14159265 + 0.5); vec3 c = textureLod(uMap, uv, 1.0).rgb * uHue * uRho * (max(dot(n, uTo), 0.0) * uK + 0.004); { float e = 1.0 - max(-dot(n, uAt), 0.0), side = 0.55 + 0.45 * dot(normalize(n - uAt * dot(n, uAt) + 1e-5), normalize(uTo - uAt * dot(uTo, uAt) + 1e-5)); c += uRing * side * (vec3(1.0, 0.30, 0.08) * pow(e, 5.0) * 1.6 + vec3(1.0, 0.62, 0.32) * pow(e, 14.0) * 5.0); } gl_FragColor = vec4(c, uFade);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    mats.push(m); const mesh = new THREE.Mesh(ballGeo, m); mesh.frustumCulled = false; mesh.renderOrder = -9; mesh.visible = false; mesh.userData.world = true; dome.add(mesh); o = { mesh, u }; if (over) { over.face(b.id, (t) => { if (dead) return t.dispose(); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; u.uMap.value = t; geos.push(t); }); if (b.look.ring) o.rings = ringsOf(b); } else if (b.id === 'saturn') o.rings = ringsOf(b); hung.set(b.id, o);
    if (M) loader.load(new URL(M.url, import.meta.url).href, (t) => { if (dead) return t.dispose(); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; u.uMap.value = t; geos.push(t); }); return o;
  }
  // Saturn's, from its true strip (../solar/globes.js): how bright each part is, and what it lets through
  function saturns() { const S = ringStrip(), n = S.n, u = new Uint8Array(4 * n); let top = 0; for (let i = 0; i < 3 * n; i++) top = Math.max(top, S.wp[i] * (1 - S.T[Math.floor(i / 3)])); for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) u[4 * i + c] = 255 * Math.sqrt(S.wp[3 * i + c] * (1 - S.T[i]) / top); u[4 * i + 3] = 255 * S.T[i]; } const t = new THREE.DataTexture(u, n, 1); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }
  // a ringed world's rings: what lies behind the ball is drawn before it, what lies before it after
  function ringsOf(b) {
    const [a, z] = over ? b.look.ring : [RING.in, RING.out], g = new THREE.RingGeometry(a, z, 160, 1), t = over ? over.ring(b.look) : saturns(), u = { uStrip: { value: t }, uEdge: { value: new THREE.Vector2(a, z) }, uTo: V3(), uAt: V3(), uHalf: { value: 0 }, uFace: { value: 1 } }; geos.push(g, t);
    return [0, 1].map((k) => { const m = new THREE.ShaderMaterial({ uniforms: { ...u, uHalf: { value: k } }, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, vertexShader: 'varying vec3 vR, vW; varying vec2 vQ; uniform vec3 uAt; void main() { vQ = position.xy; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz - cameraPosition; vR = mat3(modelMatrix) * position / length(vec3(modelMatrix[0])); gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z = gl_Position.w * 0.99999; }',
      fragmentShader: 'varying vec3 vR, vW; varying vec2 vQ; uniform sampler2D uStrip; uniform vec2 uEdge; uniform vec3 uTo, uAt; uniform float uHalf, uFace; void main() { if ((dot(vR, uAt) > 0.0) == (uHalf > 0.5)) discard; vec4 s = texture2D(uStrip, vec2((length(vQ) - uEdge.x) / (uEdge.y - uEdge.x), 0.5)); float d = dot(vR, uTo), dark = d < 0.0 ? smoothstep(0.97, 1.02, length(vR - d * uTo)) : 1.0; gl_FragColor = vec4(s.rgb * s.rgb * 2.6 * dark * uFace, (1.0 - s.a));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
      mats.push(m); const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = k ? -8.8 : -9.2; mesh.matrixAutoUpdate = false; mesh.visible = false; mesh.userData.world = true; dome.add(mesh); return mesh; });
  }
  function heavens(now) {
    if (now - skyT < 2000) return; skyT = now; sys.update(when()); const me = sys.by[self], f = sys.turn(me), [lat, lon] = ground.frame.from(bodyAt[0], bodyAt[2]), G = groundWay(f, lat, lon), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    // (the ways are the anchor's: x east and z south there)
    const H = groundWay(f, ground.frame.lat, ground.frame.lon), here = me.at.map((x, i) => x + G.up[i] * me.r), way = (v) => { const l = Math.hypot(...v); return [dot(v, H.east) / l, dot(v, H.up) / l, -dot(v, H.north) / l]; };
    const sun = way(here.map((x) => -x)), dist = Math.hypot(...here); U.uSun.value.set(...sun).normalize(); U.uSunR.value = sys.star.r / dist; ringed = 0; { let hid = 0; for (const b of sys.list) { if (b === me || b === sys.star || b.comet) continue; const v = b.at.map((x, i) => x - here[i]), d = Math.hypot(...v); if (d > dist) continue; const c = -dot(v, here) / (d * dist); if (c < 0.6) continue; const h = covered(sys.star.r / dist, Math.asin(Math.min(1, b.r / d)), Math.acos(Math.min(1, c))); if (h > hid) hid = h; if (b.id === 'earth') ringed = h; } sunUp = 1 - hid; U.uOpen.value = 0.12 + 0.88 * sunUp; } glow = 0; for (const o of hung.values()) { o.mesh.visible = false; if (o.rings) for (const r of o.rings) r.visible = false; }
    for (const b of sys.list) {
      if (b === me || b === sys.star) continue; const v = b.at.map((x, i) => x - here[i]), d = Math.hypot(...v), a = b.r / d; if (a < 0.0012) continue; const w = way(v), o = ball(b); o.mesh.visible = true; o.mesh.position.set(...w); o.mesh.scale.setScalar(Math.tan(Math.asin(Math.min(0.99, a))));
      // its own axes, seen from this ground's: n (here) -> the sky's -> the body's
      const T = sys.turn(b), col = [H.east, H.up, H.north.map((x) => -x)], m = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) m.push(T[3 * r] * col[c][0] + T[3 * r + 1] * col[c][1] + T[3 * r + 2] * col[c][2]); o.u.uTurn.value.set(...m);
      // flattened by its turning: Saturn by a tenth
      if (b.radii && b.radii[2] < b.radii[0] * 0.99 && b.giant) { const q = o.mesh.scale.x, f = 1 - b.radii[2] / b.radii[0], z = [m[6], m[7], m[8]]; o.mesh.matrixAutoUpdate = false; o.mesh.matrix.set(q * (1 - f * z[0] * z[0]), -q * f * z[0] * z[1], -q * f * z[0] * z[2], w[0], -q * f * z[1] * z[0], q * (1 - f * z[1] * z[1]), -q * f * z[1] * z[2], w[1], -q * f * z[2] * z[0], -q * f * z[2] * z[1], q * (1 - f * z[2] * z[2]), w[2], 0, 0, 0, 1); o.mesh.matrixWorldNeedsUpdate = true; }
      const s = way(b.at.map((x) => -x)); o.u.uTo.value.set(...s); o.u.uK.value = b.id === 'earth' ? 7 : 5; o.u.uAt.value.set(...w); o.u.uRing.value = b.id === 'earth' ? ringed : 0;
      if (o.rings) for (const r of o.rings) { const k = o.mesh.scale.x, ax = [0, 1, 2].map((c) => [0, 1, 2].map((q) => T[3 * c] * col[q][0] + T[3 * c + 1] * col[q][1] + T[3 * c + 2] * col[q][2])); r.matrix.makeBasis(new THREE.Vector3(...ax[0]), new THREE.Vector3(...ax[1]), new THREE.Vector3(...ax[2])).scale(new THREE.Vector3(k, k, k)).setPosition(...w); r.matrixWorldNeedsUpdate = true; r.visible = true; r.material.uniforms.uTo.value.set(...s); r.material.uniforms.uAt.value.set(...w); const up = ax[2][0] * s[0] + ax[2][1] * s[1] + ax[2][2] * s[2], eye = -(ax[2][0] * w[0] + ax[2][1] * w[1] + ax[2][2] * w[2]); r.material.uniforms.uFace.value = Math.min(1, Math.abs(up) * 3) * (up * eye > 0 ? 1 : 0.35); }
      if (w[1] > 0) { const lit = (1 - dot(w, s)) / 2, k = lit * a * a * 1200; if (k > glow) { glow = k; shine.position.set(...w); } } 
    }
  }
  // the stars and the planets themselves (../space/heavens.js), the same ones the Earth has: they come when the ground is there
  let points = null, starry = 0; const E3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((v) => toAxes(equatorialToEcliptic(v))), H0 = { mercury: -0.6, venus: -4.4, mars: -1.5, jupiter: -9.4, saturn: -8.9, earth: -3.99 };
  const abroad = () => { const me = sys.by[self], G = groundWay(sys.turn(me), ground.frame.lat, ground.frame.lon), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], rows = [G.east, G.up, G.north.map((x) => -x)];
    return { amt: starry, turn: rows.flatMap((r) => E3.map((e) => dot(r, e))), list: Object.entries(H0).map(([k, m]) => { const b = sys.by[k], v = b.at.map((x, i) => x - me.at[i]), d = Math.hypot(...v), r = Math.hypot(...b.at), c = d > 0 ? dot(v, b.at) / (d * r) : 1; return [rows.map((w) => dot(w, v) / (d || 1)), b === me || b.r / d > 0.0012 ? 40 : m + 5 * Math.log10(r * d / AU ** 2) - 2.5 * Math.log10(Math.max(0.02, (1 + c) / 2))]; }) }; };
  if (!over) import('../space/heavens.js').then((m) => { if (!dead) points = m.createHeavens({ scene, abroad }); }).catch((e) => console.error('[worlds] the stars could not be hung', e));
  function daylight() {
    const y = U.uSun.value.y, up = Math.max(0, Math.min(1, (y + U.uDip.value + 0.006) / 0.012)) * sunUp, day = B.air ? Math.max(0, Math.min(1, (y + 0.2) / 0.32)) : up; U.uDay.value = 0.012 + 0.988 * day * day;
    if (B.sea) { const k = Math.max(0.12, 1 - Math.max(0, y) / 0.32); U.uDusk.value.setRGB(...B.dusk).multiplyScalar(k); }          // blue air is red only about a low sun
    const low = B.air ? Math.max(0, 1 - y / 0.25) : 0; key.color.setRGB(HUE[0], (0.965 - 0.16 * low) * HUE[1], (0.91 - 0.34 * low) * HUE[2]); key.intensity = (B.air ? 2.7 * (1 - 0.6 * low) * CLEAR : 3.3) * up * indoor; key.castShadow = up > 0 && close;
    // by night one sees by the stars and by whatever world hangs there, with eyes that have opened to it
    shine.intensity = Math.min(0.9, glow * 1.6) * (1 - 0.9 * day) * indoor; fill.intensity = (B.air ? 0.55 + (0.5 + 1.1 * (1 - CLEAR)) * day : 0.75 - 0.6 * up) * indoor; fill.color.setRGB(...(ringed > 0.9 ? [1, 0.36, 0.16] : B.air && day > 0.05 ? B.sky.map((x) => x * 1.9) : [0.72, 0.8, 1])); fill.groundColor.setRGB(...((over || B.thick) && B.air ? B.sky.map((v) => v * 0.5) : B.air ? [0.36, 0.22, 0.13] : [0.42, 0.40, 0.37])); U.uStars.value = B.air ? 0.85 * (1 - day) ** 3 * CLEAR ** 2 : 0.9 - 0.62 * up;
    if (scene.fog) scene.fog.color.setRGB(...B.sky).multiplyScalar(U.uDay.value);
    if (B.sea) { const k = U.uAir.value * U.uDay.value; SEA.uZenith.value.copy(U.uZenith.value).multiplyScalar(k); SEA.uHorizon.value.copy(U.uHorizon.value).multiplyScalar(k); SEA.uSunCol.value.copy(U.uSunCol.value).multiplyScalar(up); }
  }
  let bodyAt = [ground.frame.to(ground.frame.lat, ground.frame.lon)[0], 0, 0], indoor = 1, close = true, lightName = light, shaded = new WeakSet(), adoptN = 0; heavens(1e9); daylight(); skyT = -1e9;
  const adopt = () => scene.traverse((o) => { if (o.isMesh && !shaded.has(o)) { shaded.add(o); if (o !== dome && !o.userData.world && !rings.some((r) => r.land === o) && [].concat(o.material).every((m) => m && !m.transparent && m.type !== 'ShaderMaterial')) { o.castShadow = true; o.receiveShadow = true; } } });
  // dust to tread in: everywhere but on Venus, whose ground is bare slabs, and where there is a sea or a thick air to lay it
  let dust = null; const dusty = !B.sea && !(B.thick && id === 'venus'), grain = () => (dust ||= createDust(scene, { g: siteOf(`${over ? id : `sol/${id}`}/0,0`)?.g || 1.62, air: B.air || 0, sun: U.uSun, day: U.uDay, hue: (() => { const h = [128, 128, 128], c = []; ground.paint(bodyAt[0], bodyAt[2], 0, 0, c, h, tmp); return h.map((v) => (v / 255) ** 2 * U.uGain.value * 1.2); })(), height: (x, z) => ground.height(x, z), lite }));
  // what this world has of its own: its forest, its crystals (../stars/own.mjs)
  let own = null; if (over && ground.own) import('../stars/own-art.js').then((m) => { if (!dead) own = m.createOwnArt({ scene, ground, U, B, bend: BEND, lite }); }).catch((e) => console.error('[worlds] what is its own could not be drawn', e));
  return {
    scene, drops, place: 'earth', ground, trees: { near: () => [], live() {}, frame() {}, read: () => ({ trees: 0, waiting: 0 }) }, get light() { return lightName; }, get key() { return key; }, air: null,
    /** the Sun is the true one here, so the light one chose for the island is only remembered */
    setLight(name) { lightName = name; return name; }, setIndoor(k) { indoor = k; },
    drop() {}, tread(x, z, speed, yaw, hard) { if (dusty) grain().step(x, z, speed, yaw, hard); }, rebase() {}, resize() {}, renderMirror() {}, setScale() {},
    country(p) { const up = ground.height(p[0], p[2]) - ground.lift + ground.datum, s = U.uSun.value.y; return { up, is: over ? 'made' : id === 'mars' ? 'dust' : 'regolith', ...(over ? { made: { name: B.name, star: B.starName, t: B.kind, g: B.g, wet: !!B.sea && up < 0, own: B.o.own || '' } } : {}), body: id, day: s > 0.02 ? 'day' : s < -0.02 ? 'night' : 'edge' }; },
    look(p, high) { worker?.postMessage({ x: p.x, z: p.z, high }); }, has: (k) => rings.some((r) => r.on && r.k <= k),
    read: () => ({ own: own?.read(), rings: rings.filter((r) => r.on).map((r) => r.k), waiting: 0, trees: { trees: 0, waiting: 0 }, sun: U.uSun.value.toArray().map((x) => Math.round(x * 1000) / 1000), hung: [...hung].filter(([, o]) => o.mesh.visible).map(([k]) => k), stones: heaps.map((h) => h.m.reduce((a, m) => a + m.count, 0)), tris: rings.reduce((a, r) => a + (r.on ? (r.g.index?.count || 0) / 3 : 0), 0) }),
    update(t, camera) {
      time.value = t; dust?.update(t, renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360))); const p = camera.position, high = Math.max(1, p.y - Math.max(B.sea ? 0 : -1e9, ground.height(p.x, p.z))), now = performance.now(), above = Math.max(0, p.y - ground.lift); if (worker && now - sent > 120) { sent = now; worker.postMessage({ x: p.x, z: p.z, high }); }
      close = high < 260; U.uDip.value = Math.sqrt(2 * high / B.R); if (B.air) { U.uAir.value = Math.exp(-above / HIGH); scene.fog.density = B.fog * Math.exp(-above / HIGH); }
      const near = high < 30 ? 0.1 : Math.min(2, 0.1 + (high - 30) * 0.004); if (Math.abs(near - camera.near) > 0.02) { camera.near = near; camera.updateProjectionMatrix(); }
      heavens(now); daylight(); if (points) { starry = U.uStars.value; U.uStars.value = 0; points.step({ camera, px: renderer.getPixelRatio() }); } U.uEye.value.copy(p); dome.position.copy(p); if (high < 900) strew(p.x, p.z); own?.update(p, bodyAt, high, renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360)));
      const b = bodyAt, tx = key.shadow.camera.right * 2 / key.shadow.mapSize.x, X = Math.round(b[0] / tx) * tx, Z = Math.round(b[2] / tx) * tx; key.target.position.set(X, b[1], Z); key.position.copy(U.uSun.value).multiplyScalar(450).add(key.target.position);
      if (adoptN++ % 20 === 0) adopt();
    },
    live(dt, t, body, world) { bodyAt = body.p; ground.clearing(body.p, world?.ships); },
    dispose() { dead = true; points?.dispose(); own?.dispose(); dust?.dispose(); worker?.terminate(); key.shadow.map?.dispose(); key.dispose(); for (const r of rings) { r.g.dispose(); r.sg?.dispose(); } for (const h of heaps) for (const m of h.m) m.dispose(); for (const g of geos) g.dispose(); for (const m of mats) m.dispose(); [renderer.shadowMap.enabled, renderer.shadowMap.type] = wasShadow; },
  };
}
