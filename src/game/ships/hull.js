// ships/hull.js — WHAT A SHIP'S HULL IS PAINTED WITH (three.js), and what drives it. One material draws a whole hull
// (forge.js says at every corner what it is made of), so a ship of a thousand plates is one drawing, and a new paint is a
// few numbers changed, not a ship made again (looks.js). It is three's own lit material, so the sky, the island's shadows
// and the air reach it as they reach everything else; what is added is the matter: plates each a little their own, fine
// seams, the bare metal at a worn edge, grime where the sky does not reach, streaks down the walls, the marks.
import * as THREE from 'three';
import { PAINTS, TRIMS, FINISHES, DRIVES, MARKS, cleanLook } from './looks.js';
import { glowTexture } from '../fight.js';
import { createForge, dice, part, STUFF } from './forge.js';

// ---- the grain of a worn surface, made once, 256 x 256 and seamless: large cloudy wear, streaks, scratches, fine speckle
let GRAIN = null;
function grain() {
  if (GRAIN) return GRAIN;
  const n = 256, D = new Uint8Array(n * n * 4), rnd = dice(20261224);
  const lattice = (w, h) => { const v = Float32Array.from({ length: w * h }, rnd); return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, t = y - j, a = u * u * (3 - 2 * u), b = t * t * (3 - 2 * t), g = (p, q) => v[(((p % w) + w) % w) + w * (((q % h) + h) % h)]; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; }; };
  const cloud = [4, 8, 16, 32, 64].map((k) => [lattice(k, k), k]), streak = [[32, 2], [64, 4], [128, 8]].map(([a, b]) => [lattice(a, b), a, b]), fine = [lattice(128, 128), lattice(256, 256)];
  const scratch = new Float32Array(n * n);
  for (let s = 0; s < 150; s++) { let x = rnd() * n, y = rnd() * n; const a = rnd() * Math.PI * 2, l = 12 + rnd() * 70, k = 0.3 + 0.7 * rnd(); for (let i = 0; i < l; i++) { const p = (((x | 0) % n) + n) % n + n * ((((y | 0) % n) + n) % n); scratch[p] = Math.max(scratch[p], k * Math.sin((Math.PI * i) / l)); x += Math.cos(a); y += Math.sin(a); } }
  for (let y = 0, p = 0; y < n; y++) for (let x = 0; x < n; x++, p += 4) {
    let c = 0, w = 0.5, s = 0; for (const [f, k] of cloud) { c += w * f((x / n) * k, (y / n) * k); w *= 0.55; }
    for (const [f, a, b] of streak) s += f((x / n) * a, (y / n) * b) / 3;
    const to = (v) => Math.max(0, Math.min(255, Math.round(255 * v)));
    D[p] = to((c / 1.06 - 0.5) * 1.7 + 0.5); D[p + 1] = to((s - 0.5) * 1.9 + 0.5); D[p + 2] = to(scratch[p / 4]); D[p + 3] = to((fine[0](x / 2, y / 2) + fine[1](x, y)) / 2);
  }
  GRAIN = new THREE.DataTexture(D, n, n, THREE.RGBAFormat); GRAIN.wrapS = GRAIN.wrapT = THREE.RepeatWrapping; GRAIN.generateMipmaps = true;
  GRAIN.minFilter = THREE.LinearMipmapLinearFilter; GRAIN.magFilter = THREE.LinearFilter; GRAIN.anisotropy = 4; GRAIN.needsUpdate = true;
  return GRAIN;
}

const PARS = `
varying vec3 vObj; varying vec3 vObjN; varying vec4 vSurf; varying vec3 vTint;
uniform sampler2D uGrain; uniform vec3 uPaint[4]; uniform vec4 uFinish; uniform vec4 uSize; uniform vec3 uHalf; uniform vec3 uDrive; uniform float uMark; uniform float uNight; uniform float uLampOn; uniform mat3 normalMatrix;
float hullHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// the marks a ship may wear: where on it, 0 or 1 (in its own frame; edges as soft as a pixel)
float hullMark(vec3 p, vec3 n) {
  if (uMark < 0.5) return 0.0;
  vec3 u = p / uHalf; float w = fwidth(u.x) + fwidth(u.z) + 1.0e-5, m = 0.0;
  if (uMark < 1.5) { float x = abs(u.x); m = smoothstep(0.10 - w, 0.10, x) * (1.0 - smoothstep(0.17, 0.17 + w, x)) + smoothstep(0.205 - w, 0.205, x) * (1.0 - smoothstep(0.225, 0.225 + w, x)); m *= step(0.0, n.y); }
  else if (uMark < 2.5) { float v = (u.z + abs(p.x) / uHalf.z * 1.1) * 9.0, f = abs(fract(v) - 0.5), d = fwidth(v); m = (1.0 - smoothstep(0.17, 0.17 + d, f)) * smoothstep(0.32, 0.34, u.z) * (1.0 - smoothstep(0.78, 0.8, u.z)); }
  else if (uMark < 3.5) { vec2 q = vec2(p.x, p.z + uHalf.z * 0.1); float a = atan(q.x, q.y) * 24.0 / 6.2832, r = length(q) / uHalf.z, f = abs(fract(a) - 0.5), d = fwidth(a); m = (1.0 - smoothstep(0.2, 0.2 + min(d, 0.3), f)) * step(0.0, n.y) * smoothstep(0.1, 0.11, r) * (1.0 - smoothstep(0.62, 0.64, r)) * (1.0 - smoothstep(0.25, 0.5, d)); }
  else { vec2 q = vec2(p.x, p.z - uHalf.z * 0.22); float r = length(q) / uHalf.z * 11.0, f = abs(fract(r) - 0.5), d = fwidth(r); m = (1.0 - smoothstep(0.09, 0.09 + d, f)) * step(0.0, n.y) * (1.0 - smoothstep(7.0, 7.1, r)) * step(0.5, r); }
  return clamp(m, 0.0, 1.0);
}`;
// what a point of the hull is: its colour, how rough and how metal it is, its light of its own, and the small tilt of its face
const MATTER = `
float hullRough = 0.5, hullMetal = 0.0, hullSky = vSurf.z; vec3 hullGlow = vec3(0.0); vec2 hullTilt = vec2(0.0); vec3 hullU, hullV;
{
  float kind = floor(vSurf.x + 0.5), edge = vSurf.y, own = vSurf.w; vec3 an = abs(vObjN); vec2 uv;
  if (an.y > max(an.x, an.z)) { uv = vObj.xz; hullU = vec3(1.0, 0.0, 0.0); hullV = vec3(0.0, 0.0, 1.0); }
  else if (an.x > an.z) { uv = vObj.zy; hullU = vec3(0.0, 0.0, 1.0); hullV = vec3(0.0, 1.0, 0.0); }
  else { uv = vObj.xy; hullU = vec3(1.0, 0.0, 0.0); hullV = vec3(0.0, 1.0, 0.0); }
  vec4 far = texture2D(uGrain, uv / uSize.x + own * 0.7), near = texture2D(uGrain, uv / (uSize.x * 0.19) + own * 3.1);
  vec3 c; float rough = uFinish.x, metal = uFinish.y, wear = uFinish.z, grime = uFinish.w;
  if (kind < 1.5) {
    c = kind < 0.5 ? uPaint[0] : uPaint[1];
    float mark = hullMark(vObj, vObjN) * (1.0 - kind) * smoothstep(wear * 0.62, wear * 0.62 + 0.12, far.r * 0.65 + near.r * 0.5 + 0.1);
    c = mix(c, uPaint[2], mark); metal = mix(metal, 0.8, mark); rough = mix(rough, 0.38, mark);
    c *= 0.84 + 0.3 * own; c *= 0.9 + 0.2 * far.r;                        // each plate its own, and weathered in clouds
    // the fine seams: smaller plates let into each one, gone before they are too small to see
    vec2 g = uv / uSize.y + own * 5.0, fw = fwidth(g) * vec2(0.62, 1.0); float row = floor(g.y); g.x = g.x * 0.62 + 0.5 * mod(row, 2.0) + hullHash(vec2(row, own)) * 0.4;
    vec2 e = abs(fract(g) - 0.5); float px = max(fw.x, fw.y), seam = max(smoothstep(0.5 - 0.012 - fw.x, 0.5, e.x), smoothstep(0.5 - 0.016 - fw.y, 0.5, e.y)) * (1.0 - smoothstep(0.08, 0.3, px));
    float bit = hullHash(floor(g) + own * 31.0); c *= 1.0 + 0.13 * (bit - 0.5) * (1.0 - smoothstep(0.1, 0.5, px)); rough += 0.16 * (bit - 0.5);
    c *= 1.0 - 0.5 * seam; hullTilt += (near.ra - 0.5) * 0.035;
    rough += (near.a - 0.5) * 0.1 + (far.g - 0.5) * 0.18 * grime;
    // grime: streaks, and what gathers where the sky does not reach
    float dirt = grime * (0.55 * smoothstep(0.45, 0.85, far.g) * (0.5 + near.r) + 0.75 * (1.0 - hullSky) * (0.6 + 0.6 * far.r));
    c = mix(c, c * vec3(0.30, 0.27, 0.24) + vec3(0.006, 0.005, 0.004), clamp(dirt, 0.0, 0.85)); rough = mix(rough, 0.85, clamp(dirt, 0.0, 1.0) * 0.6);
    // bare metal at the worn edges, and scratches across the faces
    float bare = smoothstep(1.02 - 0.52 * wear, 1.22 - 0.42 * wear, edge * 0.72 + far.r * 0.38 + near.r * 0.24) + smoothstep(0.35, 0.8, near.b) * smoothstep(0.1, 0.7, wear) * 0.7 * step(0.35, far.r);
    bare = clamp(bare, 0.0, 1.0) * min(1.0, wear * 3.0); c = mix(c, vec3(0.42, 0.41, 0.39) * (0.8 + 0.4 * near.a), bare); metal = mix(metal, 0.95, bare); rough = mix(rough, 0.36, bare);
  } else if (kind < 2.5) {
    c = uPaint[2] * (0.88 + 0.24 * far.r); metal = 1.0; rough = 0.22 + 0.22 * uFinish.x + 0.1 * (near.a - 0.5);
    float dull = grime * (0.45 * far.g + 0.8 * (1.0 - hullSky)) * (1.0 - 0.7 * edge); c *= 1.0 - 0.6 * clamp(dull, 0.0, 1.0); rough += 0.3 * dull;
  } else if (kind < 3.5) {
    c = vec3(0.06, 0.063, 0.068) * (0.7 + 0.6 * own) * (0.8 + 0.5 * far.r); metal = 0.75; rough = 0.5 + 0.15 * (near.a - 0.5); c = mix(c, vec3(0.3, 0.29, 0.27), 0.5 * edge * smoothstep(0.4, 0.8, far.r));
  } else if (kind < 4.5) {
    c = vec3(0.028, 0.036, 0.045); metal = 0.35; rough = 0.05 + 0.08 * far.r * grime;
    hullGlow = vec3(1.0, 0.66, 0.36) * (own > 0.3 ? 0.35 + 0.65 * own : 0.03) * uNight * 0.9;
  } else if (kind < 5.5) { c = uDrive * 0.5; rough = 0.3; hullGlow = uDrive * (0.5 + 1.3 * uNight) * uLampOn;
  } else if (kind < 6.5) { c = vTint * (0.82 + 0.36 * far.r); rough = 0.8; metal = 0.0; c *= 1.0 - 0.35 * grime * (1.0 - hullSky);
  } else {
    // a wall of many small windows, for the ships too big to have each one cut: three rows to a storey, some lit
    vec2 g = uv / vec2(uSize.z, uSize.z * 0.8), id = floor(g), f = fract(g), fw = fwidth(g); float px = max(fw.x, fw.y), k = 1.0 - smoothstep(0.35, 0.9, px);
    vec2 a = smoothstep(vec2(0.24) - fw, vec2(0.24), f) * (1.0 - smoothstep(vec2(0.76), vec2(0.76) + fw, f)); float w = mix(0.27, a.x * a.y, k), h = hullHash(id + own * 17.0), top = smoothstep(0.76, 0.55, f.y);
    c = mix(uPaint[1] * (0.8 + 0.3 * far.r), vec3(0.03, 0.04, 0.05) * (0.4 + 0.6 * top), w); metal = 0.35; rough = mix(0.55, 0.08, w);
    hullGlow = vec3(1.0, 0.68, 0.38) * w * mix(0.55, step(0.42, h) * (0.4 + h), k) * uNight;
  }
  diffuseColor.rgb = c; hullRough = clamp(rough, 0.04, 1.0); hullMetal = clamp(metal, 0.0, 1.0);
}`;

// ---- the plasma in a nozzle, and the flame that comes out of it
const UV_VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const SWIRL = `
  varying vec2 vUv; uniform float uTime; uniform float uOn; uniform vec3 uDrive;
  void main() {
    vec2 p = vUv * 2.0 - 1.0; float r = length(p);
    if (r > 1.0) discard;
    float a = atan(p.y, p.x), sw = 0.5 + 0.5 * sin(a * 3.0 - r * 9.0 - uTime * (2.0 + 6.0 * uOn)), core = smoothstep(0.9, 0.0, r), rim = smoothstep(0.78, 0.98, r);
    vec3 c = mix(uDrive * (0.35 + 0.65 * sw), vec3(1.0), core * (0.45 + 0.5 * sw)) + uDrive * rim * 0.5;
    gl_FragColor = vec4(c * (0.35 + 1.1 * uOn) * (1.0 + 0.5 * core), 1.0);
    #include <colorspace_fragment>
  }`;
const PLUME_VERT = `
  varying float vA; varying float vF; uniform float uOn;
  void main() { vA = uv.y; vec4 q = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal); vF = abs(dot(n, normalize(-q.xyz))); gl_Position = projectionMatrix * q; }`;
const PLUME = `
  varying float vA; varying float vF; uniform float uTime; uniform float uOn; uniform vec3 uDrive;
  void main() {
    float beat = 0.72 + 0.28 * cos(vA * 34.0) * (1.0 - vA), waver = 0.92 + 0.08 * sin(uTime * 31.0 + vA * 9.0);
    float a = pow(vF, 2.2) * pow(1.0 - vA, 1.7) * beat * waver * uOn;
    gl_FragColor = vec4(mix(uDrive, vec3(1.0), 0.75 * pow(1.0 - vA, 5.0) * vF) * a * 0.95, 1.0);
    #include <colorspace_fragment>
  }`;

// WHAT EVERY SHIP'S DRAWING BEGINS WITH: its group, its frame that turns (body), its one hull material wearing `look`, a
// forge of its own size, its drives, its lamps, and one way to change its look and to put it all away
//   size: { grain: metres to a tile of wear, seam: metres to a small plate, pane: metres to a window in a wall of them }
export function shipKit(kind, S, { lite = false, look = null, unit = 0.1, size = {}, half = null, seed = 7 } = {}) {
  const group = new THREE.Group(), body = new THREE.Group(), geos = [], mats = [], glows = [], plumes = [];
  group.add(body); body.rotation.order = 'YXZ';
  const keep = (m) => { mats.push(m); return m; };
  const U = {
    uGrain: { value: grain() }, uPaint: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, uFinish: { value: new THREE.Vector4() },
    uSize: { value: new THREE.Vector4(size.grain || 20 * unit, size.seam || 6 * unit, size.pane || 10 * unit, 0) }, uHalf: { value: new THREE.Vector3(...(half || [S.beam / 2, S.keel, S.length / 2])) },
    uDrive: { value: new THREE.Vector3() }, uMark: { value: 0 }, uNight: { value: 0 }, uLampOn: { value: 0.6 },
  };
  const hull = keep(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.5, envMapIntensity: 1 }));
  hull.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aSurf; attribute vec3 aTint; varying vec3 vObj; varying vec3 vObjN; varying vec4 vSurf; varying vec3 vTint;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position; vObjN = normal; vSurf = aSurf; vTint = aTint;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + MATTER)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = hullRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = hullMetal;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + normalMatrix * (hullU * hullTilt.x + hullV * hullTilt.y));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += hullGlow;')
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        { float s = hullSky * hullSky * (1.6 - 0.6 * hullSky); reflectedLight.indirectDiffuse *= s; reflectedLight.indirectSpecular *= mix(s, 1.0, 0.12 * (1.0 - hullRough)); reflectedLight.directDiffuse *= 0.45 + 0.55 * hullSky; reflectedLight.directSpecular *= smoothstep(0.1, 0.75, hullSky); }`);
  };
  hull.customProgramCacheKey = () => 'ship-hull-1';
  const driveU = { uTime: { value: 0 }, uOn: { value: 0 }, uDrive: U.uDrive };
  const swirl = keep(new THREE.ShaderMaterial({ uniforms: driveU, vertexShader: UV_VERT, fragmentShader: SWIRL, side: THREE.DoubleSide }));
  const plume = keep(new THREE.ShaderMaterial({ uniforms: driveU, vertexShader: PLUME_VERT, fragmentShader: PLUME, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const tex = glowTexture(), clears = []; let inside = false;
  const mesh = (g, m = hull, to = body) => { geos.push(g); const o = new THREE.Mesh(g, m); to.add(o); return o; };
  const K = {
    group, body, hull, swirl, U, driveU, tex, mesh, keep, lite, look: cleanLook(kind, look),
    forge: (o = {}) => createForge({ lite, unit, seed, ...o }),
    geo: (g) => { geos.push(g); return g; },
    // a glow that adds light (a lamp, an engine): a sprite of the drive's colour, or its own
    glow(to, at, scale, color = null, opacity = 0.6) {
      const m = keep(new THREE.SpriteMaterial({ map: tex, color: new THREE.Color(...(color || [1, 1, 1])), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity }));
      const s = new THREE.Sprite(m); s.position.set(...at); s.scale.setScalar(scale); to.add(s); if (!color) glows.push(s); return s;
    },
    // A NOZZLE IN ITS PIVOT (jets.js turns it): petals round a throat, the plasma in it, its flame and its glow
    nozzle(jet, r, { long = 5, petals = 12, ring = false } = {}) {
      const f = K.forge(), T = STUFF.trim, D = STUFF.frame, n = petals;
      if (ring) f.turned([[r * 0.98, 0.16 * r], [r * 1.12, 0.1 * r], [r * 1.12, -0.1 * r], [r * 0.98, -0.2 * r], [r * 0.86, -0.1 * r], [r * 0.86, 0.1 * r], [r * 0.98, 0.16 * r]], { n: 40, stuff: T, edge: 0.8 });
      else {
        f.turned([[r * 0.8, 0.35 * r], [r * 0.98, 0.25 * r], [r, 0]], { n: 24, stuff: D });
        for (let k = 0; k < n; k++) {
          const a = (k / n) * 2 * Math.PI, b = ((k + 0.86) / n) * 2 * Math.PI, p = (q, z, rr) => [rr * Math.cos(q), rr * Math.sin(q), z];
          f.plate([p(a, 0.04 * r, r * 1.03), p(b, 0.04 * r, r * 1.03), p(b, -0.55 * r, r * 0.86), p(a, -0.55 * r, r * 0.86)].reverse(), { rise: r * 0.05, gap: 0, bevel: r * 0.02, wear: r * 0.08, stuff: k % 3 ? D : T });
          f.quad([p(a, -0.55 * r, r * 0.85), p(b, -0.55 * r, r * 0.85), p(b, 0, r * 0.92), p(a, 0, r * 0.92)].reverse(), D);
        }
      }
      mesh(f.geometry({ shade: 0 }), hull, jet);
      const g = new THREE.CircleGeometry(r * (ring ? 0.86 : 0.88), 32); g.rotateY(Math.PI); g.translate(0, 0, ring ? 0 : -0.02 * r); mesh(g, swirl, jet);
      const c = new THREE.CylinderGeometry(r * 0.8, r * 0.16, 1, 20, 8, true); c.rotateX(Math.PI / 2); c.translate(0, 0, -0.5); { const uv = c.attributes.uv, p = c.attributes.position; for (let i = 0; i < uv.count; i++) uv.setY(i, -p.getZ(i)); }
      const pm = mesh(c, plume, jet); pm.position.z = -0.3 * r; pm.renderOrder = 4; plumes.push([pm, r * long]);
      const s = K.glow(jet, [0, 0, -0.7 * r], r * 3); s.userData.r = r;
    },
    // the ship where its numbers put it (its bob is its own, ships.js BOB: what stands on it rides it), and its drives as
    // bright as they are driven
    place(s, t, night) {
      group.position.set(s.p[0], s.p[1] + (s.bob || 0), s.p[2]);
      body.rotation.set(s.tilt, s.yaw, s.bank);
      const on = Math.min(1.4, s.thrust || 0);
      driveU.uTime.value = t; driveU.uOn.value = Math.min(1, on); U.uNight.value = night;
      for (const [m, l] of plumes) { m.visible = on > 0.03; m.scale.set(1, 1, l * (0.25 + 0.95 * on)); }
      for (const g of glows) { const r = g.userData.r; if (!r) continue; g.scale.setScalar(r * (2.6 + 3.2 * on)); g.material.opacity = 0.32 + 0.5 * Math.min(1, on); }
    },
    // its look put on: numbers only, nothing is built (its fins are its shape: ../view.js makes it again for those)
    wear(next) {
      const l = K.look = cleanLook(kind, next), P = PAINTS[l.paint], F = FINISHES[l.finish];
      U.uPaint.value[0].set(...P.a); U.uPaint.value[1].set(...P.b); U.uPaint.value[2].set(...TRIMS[l.trim]); U.uFinish.value.set(F.rough, F.metal, F.wear, F.grime);
      U.uDrive.value.set(...DRIVES[l.drive]); U.uMark.value = MARKS.indexOf(l.marks);
      for (const g of glows) g.material.color.setRGB(...DRIVES[l.drive].map((v) => 0.25 + 0.75 * v));
    },
    // glass that is seen through: a canopy, a dome
    clear(tint = [0.72, 0.85, 0.92], opacity = 0.2) { const m = keep(new THREE.MeshStandardMaterial({ color: new THREE.Color(...tint), roughness: 0.04, metalness: 0.15, transparent: true, opacity, envMapIntensity: 1.7, side: THREE.DoubleSide, depthWrite: false })); clears.push([m, opacity]); return m; },
    // seen from its seat (seat.js): the glass is nearly not there, so what is outside is seen as it is
    within(on) { if (on === inside) return; inside = on; for (const [m, o] of clears) m.opacity = on ? o * 0.14 : o; },
    screen: (g, to = body) => mesh(g, K.paneMat ||= keep(new THREE.MeshBasicMaterial({ map: readings(), color: new THREE.Color(0.62, 0.8, 1.0) })), to),
    dispose() { for (const g of geos) g.dispose(); for (const m of mats) m.dispose(); tex.dispose(); K.paneMat?.map.dispose(); },
  };
  K.wear(K.look);
  return K;
}

// what the little screens on a dash show: a round scope, and rows of readings
function readings() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#0a1426'; g.fillRect(0, 0, 128, 64); g.strokeStyle = '#5f8fd0'; g.lineWidth = 1.5;
  for (const r of [9, 17, 25]) { g.beginPath(); g.arc(34, 32, r, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(34, 5); g.lineTo(34, 59); g.moveTo(7, 32); g.lineTo(61, 32); g.stroke();
  g.fillStyle = '#e6f0ff'; g.fillRect(42, 20, 4, 4); for (let i = 0; i < 6; i++) { g.fillStyle = i % 3 ? '#4d77b4' : '#bcd6ff'; g.fillRect(72, 9 + i * 8, 14 + ((i * 29) % 34), 3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// A SEAT AND WHAT IS BEFORE IT, the same hands' reach in every ship: `at` is the seat (ships.js), `floor` how high the deck
// under it is, `ahead` how far off the console stands
const LEATHER = [0.13, 0.062, 0.036], CLOTH = [0.035, 0.12, 0.13];
export function helm(K, F, at, floor, { ahead = 0.78, console: con = true, cloth = CLOTH, stick = true } = {}) {
  const [x, y, z] = at, own = (c, fn) => F.tinted(c, fn), O = STUFF.own, T = STUFF.trim;
  // a pan and a back, each a shell of metal with three soft pads in it, the back leaning and narrower toward the head
  const soft = (q) => own(cloth, () => { for (let k = 0; k < 3; k++) F.plate(part(q, 0.05, 0.95, k / 3 + 0.015, (k + 1) / 3 - 0.015), { gap: 0, rise: 0.045, bevel: 0.022, wear: 0.03, stuff: O, base: false }); });
  const back = (dx, h, d) => [x + dx * (1 - 0.35 * Math.max(0, h - 0.3)), y + h * 0.965 + d * 0.26, z - 0.2 - h * 0.26 + d], pan = [[x - 0.23, y - 0.03, z + 0.26], [x + 0.23, y - 0.03, z + 0.26], [x + 0.22, y - 0.05, z - 0.2], [x - 0.22, y - 0.05, z - 0.2]];
  F.box([x - 0.23, y - 0.1, z - 0.22], [x + 0.23, y - 0.05, z + 0.26], { stuff: STUFF.frame }); soft(pan);
  const fr = [back(-0.22, 0, -0.03), back(0.22, 0, -0.03), back(0.22, 0.64, -0.03), back(-0.22, 0.64, -0.03)], bk = [back(0.22, 0, -0.08), back(-0.22, 0, -0.08), back(-0.22, 0.64, -0.08), back(0.22, 0.64, -0.08)];
  F.quad(fr, STUFF.frame); soft(fr); F.plate(bk, { stuff: STUFF.plate, rise: 0.012, gap: 0.004 });
  F.quad([fr[1], bk[0], bk[3], fr[2]], T, [1, 1, 1, 1]); F.quad([bk[1], fr[0], fr[3], bk[2]], T, [1, 1, 1, 1]); F.quad([fr[3], fr[2], bk[3], bk[2]], T, [1, 1, 1, 1]);
  F.box([x - 0.27, y - 0.1, z - 0.26], [x - 0.23, y + 0.05, z + 0.26], { stuff: T }); F.box([x + 0.23, y - 0.1, z - 0.26], [x + 0.27, y + 0.05, z + 0.26], { stuff: T });
  if (floor < y - 0.12) F.bar([x, floor, z], [x, y - 0.08, z], 0.07, 0.05, { n: 6, stuff: STUFF.frame });
  if (con) {
    const zc = z + ahead, top = floor + 0.78;
    F.box([x - 0.42, floor, zc - 0.02], [x + 0.42, top - 0.1, zc + 0.24], { plated: true, stuff: STUFF.plate, rise: 0.012 });
    F.quad([[x + 0.42, top - 0.1, zc - 0.06], [x - 0.42, top - 0.1, zc - 0.06], [x - 0.42, top + 0.06, zc + 0.24], [x + 0.42, top + 0.06, zc + 0.24]].reverse(), STUFF.frame, [1, 1, 1, 1]);
    const pane = (dx, w) => { const g = new THREE.PlaneGeometry(w, 0.15); g.rotateX(-Math.PI / 2 - 0.49); g.rotateZ(0); g.scale(-1, 1, 1); g.translate(x + dx, top - 0.005, zc + 0.08); g.index.array.reverse(); K.screen(g); };
    pane(-0.2, 0.26); pane(0.2, 0.26);
  }
  if (stick) for (const sd of [-1, 1]) { F.bar([x + sd * 0.24, y + 0.02, z + 0.42], [x + sd * 0.25, y + 0.3, z + 0.34], 0.014, 0.012, { n: 6, stuff: T }); F.bar([x + sd * 0.25, y + 0.28, z + 0.345], [x + sd * 0.25, y + 0.38, z + 0.32], 0.026, 0.022, { n: 8, stuff: STUFF.frame }); }
}
export { LEATHER, CLOTH };

// SAILS OF SOLAR FOIL: panes of thin metal in a frame, `cells` across and up (by the sail's own uv), each pane lying a hair
// its own way, so the light runs over the sail in pieces; in the ship's own trim, as bright from behind as from before
export function foil(K, cells) {
  const m = K.keep(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.9, side: THREE.DoubleSide, envMapIntensity: 1.15 }));
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uPaint: K.U.uPaint, uCells: { value: new THREE.Vector2(...cells) }, uGrain: K.U.uGrain });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSail;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSail = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vSail; uniform vec3 uPaint[4]; uniform vec2 uCells; uniform sampler2D uGrain; vec2 foilTilt = vec2(0.0); float foilRib = 0.0;
      float foilHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 g = vSail * uCells, id = floor(g), e = abs(fract(g) - 0.5), fw = fwidth(g); float far = 1.0 - smoothstep(0.2, 0.6, max(fw.x, fw.y));
        foilRib = max(smoothstep(0.47 - fw.x, 0.47, e.x), smoothstep(0.45 - fw.y, 0.45, e.y)) * mix(0.35, 1.0, far); float a = foilHash(id), b = foilHash(id + 9.0), w = texture2D(uGrain, vSail * 2.0).r;
        foilTilt = (vec2(a, b) - 0.5) * 0.16 * far; vec2 s = abs(fract(g * vec2(1.0, 6.0)) - 0.5); float line = smoothstep(0.42, 0.5, s.y) * far * (1.0 - smoothstep(0.3, 0.7, fw.y * 6.0));
        diffuseColor.rgb = mix(uPaint[2] * (0.82 + 0.3 * a) * (0.85 + 0.3 * w) * (1.0 - 0.25 * line), vec3(0.05, 0.05, 0.055), foilRib); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.27, 0.55, foilRib);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + vec3(foilTilt, 0.0));');
  };
  m.customProgramCacheKey = () => 'ship-foil-1';
  return m;
}
