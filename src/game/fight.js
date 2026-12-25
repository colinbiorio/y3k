// fight.js — THE RING AND THE BOTS, DRAWN (three.js), from combat.js's numbers.
//
// The ring: a bronze ring wound with a filament of plasma (a helix of light
// round the metal, its pulses running round it), a glow about it, and a trail
// of light behind it when it flies. Held, it floats upright beside the right
// shoulder, turning slowly; spun up, it brightens and quickens; guarding, it
// grows to a shield with a membrane of plasma across it; thrown, it lies flat
// and spins.
//
// A bot: a sphere of dark glazed ceramic in a bronze ring, one eye bulging
// from its front in the colour of its level, two seams of that colour round
// it, as many small lights on the ring's crown as its level, three bronze fins
// behind, a hover's glow beneath; it flashes when struck and shows how much it
// has left above it. Broken, it falls apart into the water.
//
// Bolts are short streaks of their sender's colour (a parried one is the
// ring's); sparks fly where things meet; the slam's wave runs out over the
// water. Everything here is in the scene, so the water's mirror shows it too.
//
// The bow: two limbs of bronze curving back from a wrapped grip and forward
// again at their tips, strung with a filament of plasma. Held, it hangs upright
// beside the right shoulder; drawn, it turns to where the eye looks, its string
// pulled back as far as it is drawn, an arrow of plasma on it. Arrows are long
// thin streaks of the ring's light.
//
// The bell: a hand bell of bronze hanging at the right shoulder, mouth down, a
// clapper of plasma in it; as its tone builds it shivers and the water round
// the body ripples in rings; struck, it swings, and a ring of its tone goes out
// over the water, wider and fainter, the water ringing under it as it passes.
//
// The thread: a spindle of bronze at the right shoulder, its filament wound on it
// glowing; paid out, the filament is a fine ribbon of plasma from the hand to the
// lash's tip, round overhead in the circle, taut to where the line caught, and
// wound round a snared bot.
// The torch: a haft of bronze with a wrapped grip, a cup at its head and a coil of
// plasma over the cup, a small flame burning in it. Its fire is drawn as flames,
// soft discs turned to the eye, white at the root, the plasma's blue, violet as
// they go out: the flame streaming along the eye's way (the torch turned along
// it), the jet down from its head, flames standing on the land or the water
// where an ember burst and along a wall of fire. A machine it heats glows as
// metal does, red, then orange, then nearly white, and flames lick up off it;
// when it flares its core bursts in fire.
// The binding: a thread of warm gold light from the left hand to what it holds,
// waving a little, its pulses running in toward the hand; a halo round the bot
// it holds, which struggles in it; with nothing to take, the thread goes out
// along the eye's line and comes back. A bot it throws spins as it flies; two it
// joins go up in a flash of gold.
import * as THREE from 'three';
import { LEVELS, RING, BOW, BELL, BINDING, THREAD, TORCH, leftHandOf } from './combat.js';
import { WATER } from './body.js';

const BRONZE = new THREE.Color(0.66, 0.44, 0.21), GLAZE = new THREE.Color(0.075, 0.085, 0.105);
const PLASMA = new THREE.Color(0.55, 0.85, 1.0), GOLD = new THREE.Color(1.0, 0.8, 0.42);
const levelCol = (l) => new THREE.Color(...LEVELS[Math.max(1, Math.min(5, l)) - 1].colour);
// IN THE HAND (Colin, 19 Nov 2026: "it'd be nice if the character actually held the weapon in its hand instead of just
// rendering it close to their hand"). Each weapon's own axes, said in the fist's (the body's right hand, ./bodies/common.js:
// its fingers -y, its thumb +z, its palm +x), and the point of it that is in the fist: the ring by its rim, standing out
// to the side, its face to the eye behind; as a shield by its middle, its face along the arm; the bow by its grip, its
// limbs along the thumb, its curve to the side at rest and its belly along the arm as it is drawn; the bell by its loop, hanging; the spindle by its handle; the torch by its wrapped grip, upright, along the arm
// when it streams, head down for the jet.
const handBasis = (x, y, z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(...x), new THREE.Vector3(...y), new THREE.Vector3(...z)));
export const IN_HAND = {
  ring: { q: handBasis([0, 0, 1], [-1, 0, 0], [0, -1, 0]), at: [0, -RING.r, 0] }, shield: { q: handBasis([1, 0, 0], [0, 0, 1], [0, -1, 0]), at: [0, 0, -0.12] },
  bow: { q: handBasis([0, -1, 0], [0, 0, 1], [-1, 0, 0]), at: [0, 0, 0] }, bowRest: { q: handBasis([-1, 0, 0], [0, 0, 1], [0, 1, 0]), at: [0, 0, 0] }, bell: { q: handBasis([1, 0, 0], [0, 0, 1], [0, -1, 0]), at: [0, 0.24, 0] },
  spindle: { q: handBasis([1, 0, 0], [0, 0, 1], [0, -1, 0]), at: [0, -0.15, 0] }, torch: { q: handBasis([1, 0, 0], [0, 0, 1], [0, -1, 0]), at: [0, -0.1, 0] },
  flame: { q: handBasis([1, 0, 0], [0, -1, 0], [0, 0, -1]), at: [0, -0.1, 0] }, jet: { q: handBasis([1, 0, 0], [0, 0, -1], [0, 1, 0]), at: [0, -0.1, 0] },
};
// the torch's fire: white at the root, the plasma's blue, violet at its edge; a machine's own fire, white, orange, red
const F_CORE = new THREE.Color(0.95, 0.98, 1.0), F_BODY = new THREE.Color(0.2, 0.5, 1.0), F_EDGE = new THREE.Color(0.4, 0.15, 0.85);
const W_CORE = new THREE.Color(1.0, 0.95, 0.8), W_BODY = new THREE.Color(1.0, 0.55, 0.15), W_EDGE = new THREE.Color(0.55, 0.12, 0.05);
function flameCol(u, hot, warm, out) {
  const [a, b, e] = warm ? [W_CORE, W_BODY, W_EDGE] : [F_CORE, F_BODY, F_EDGE], k = 0.22 * hot;
  return u < k ? out.copy(a).lerp(b, u / k) : out.copy(b).lerp(e, Math.min(1, (u - k) / (1 - k)));
}
// metal as it heats: dull red, orange, nearly white
function heatCol(h, out) {
  if (h < 0.35) return out.setRGB(0.55 * h / 0.35, 0.05 * h / 0.35, 0);
  if (h < 0.75) return out.setRGB(0.55, 0.05, 0).lerp(W_BODY, (h - 0.35) / 0.4);
  return out.copy(W_BODY).lerp(new THREE.Color(1.0, 0.85, 0.55), Math.min(1, (h - 0.75) / 0.25));
}

// a soft round glow, made once (a sprite's picture)
export function glowTexture() {
  const n = 64, data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (x + 0.5) / n * 2 - 1, dy = (y + 0.5) / n * 2 - 1, r = Math.hypot(dx, dy), a = Math.max(0, 1 - r) ** 2.2;
    data.set([255, 255, 255, Math.round(255 * a)], (y * n + x) * 4);
  }
  const t = new THREE.DataTexture(data, n, n); t.needsUpdate = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter;
  return t;
}
// the filament: a helix wound round the ring's metal, `turns` times
class Winding extends THREE.Curve {
  constructor(R, a, turns) { super(); this.R = R; this.a = a; this.turns = turns; }
  getPoint(u, out = new THREE.Vector3()) {
    const t = u * Math.PI * 2, w = t * this.turns, r = this.R + this.a * Math.cos(w);
    return out.set(Math.cos(t) * r, Math.sin(t) * r, this.a * Math.sin(w));
  }
}
const PLASMA_FRAG = `
  varying vec2 vUv; uniform float uTime; uniform float uGlow; uniform vec3 uCol;
  void main() {
    float run = 0.5 + 0.5 * sin(vUv.x * 6.2832 * 7.0 - uTime * 11.0);
    float run2 = 0.5 + 0.5 * sin(vUv.x * 6.2832 * 3.0 + uTime * 5.0);
    vec3 c = mix(uCol, vec3(1.0), 0.12 + 0.4 * run * run2) * (0.55 + 0.6 * run) * uGlow;
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }`;
const UV_VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

export function createFightArt(scene, { lite = false } = {}) {
  const geos = [], mats = [], tex = glowTexture(), root = new THREE.Group();
  root.name = 'fight';
  scene.add(root);
  const geo = (g) => { geos.push(g); return g; }, mat = (m) => { mats.push(m); return m; };
  const add = (o) => { root.add(o); return o; };
  const time = { value: 0 };

  // ---- the ring
  const ring = add(new THREE.Group());
  let heldNow = null, heldAt = [0, 0, 0];   // what was drawn in the fist this frame, and its own point that is in the fist
  const metal = mat(new THREE.MeshStandardMaterial({ color: BRONZE, metalness: 1, roughness: 0.3, envMapIntensity: 1.2 }));
  ring.add(new THREE.Mesh(geo(new THREE.TorusGeometry(RING.r, 0.034, lite ? 8 : 12, lite ? 40 : 72)), metal));
  const plasmaU = { uTime: time, uGlow: { value: 1 }, uCol: { value: PLASMA.clone() } };
  const plasma = mat(new THREE.ShaderMaterial({ uniforms: plasmaU, vertexShader: UV_VERT, fragmentShader: PLASMA_FRAG, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  ring.add(new THREE.Mesh(geo(new THREE.TubeGeometry(new Winding(RING.r, 0.04, 19), lite ? 240 : 480, 0.011, 6, true)), plasma));
  const glowMat = mat(new THREE.SpriteMaterial({ map: tex, color: PLASMA.clone().multiplyScalar(0.55), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  const glow = add(new THREE.Sprite(glowMat));
  // the shield's membrane, across the ring when it guards
  const skinU = { uTime: time, uAmt: { value: 0 } };
  const skin = new THREE.Mesh(geo(new THREE.CircleGeometry(RING.r * 0.97, 48)), mat(new THREE.ShaderMaterial({
    uniforms: skinU, vertexShader: UV_VERT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    fragmentShader: `varying vec2 vUv; uniform float uTime; uniform float uAmt;
      void main() {
        vec2 p = vUv * 2.0 - 1.0; float r = length(p), a = atan(p.y, p.x);
        float rip = 0.5 + 0.5 * sin(r * 26.0 - uTime * 9.0 + 2.0 * sin(a * 3.0 + uTime));
        float rim = smoothstep(0.7, 1.0, r);
        vec3 c = vec3(0.45, 0.78, 1.0) * (0.05 + 0.1 * rip + 0.6 * rim * rim);
        gl_FragColor = vec4(c * uAmt, 1.0);
        #include <colorspace_fragment>
      }`,
  })));
  ring.add(skin);
  // ---- the bell: turned from its profile (crown to lip), a knob to hang by, a clapper of plasma; and the rings of its tone
  const bell = add(new THREE.Group()); bell.visible = false;
  const bellBody = new THREE.Group(); bell.add(bellBody);
  bellBody.add(new THREE.Mesh(geo(new THREE.LatheGeometry([[0.001, 0.2], [0.05, 0.195], [0.085, 0.16], [0.095, 0.09], [0.11, 0.0], [0.15, -0.09], [0.185, -0.14], [0.18, -0.15], [0.14, -0.1], [0.1, -0.01], [0.08, 0.08], [0.06, 0.15], [0.001, 0.17]].map(([r, y]) => new THREE.Vector2(r, y)), 36)), mat(new THREE.MeshStandardMaterial({ color: BRONZE, metalness: 1, roughness: 0.28, envMapIntensity: 1.2, side: THREE.DoubleSide }))));
  { const k = new THREE.Mesh(geo(new THREE.TorusGeometry(0.035, 0.012, 8, 20)), metal); k.position.y = 0.23; bellBody.add(k); }
  const clapperMat = mat(new THREE.MeshBasicMaterial({ color: PLASMA.clone().multiplyScalar(1.3) }));
  const clapper = new THREE.Mesh(geo(new THREE.SphereGeometry(0.035, 12, 10)), clapperMat); clapper.position.y = -0.1; bellBody.add(clapper);
  const bellGlowMat = mat(new THREE.SpriteMaterial({ map: tex, color: PLASMA.clone().multiplyScalar(0.5), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.4 }));
  const bellGlow = new THREE.Sprite(bellGlowMat); bellGlow.position.y = -0.1; bellGlow.scale.setScalar(0.3); bellBody.add(bellGlow);
  const TONES = 8, toneGeo = geo(new THREE.RingGeometry(0.9, 1.0, 72)), toneMeshes = [];
  toneGeo.rotateX(-Math.PI / 2);
  for (let i = 0; i < TONES; i++) {
    const m = add(new THREE.Mesh(toneGeo, mat(new THREE.MeshBasicMaterial({ color: PLASMA.clone(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0 }))));
    m.visible = false; m.frustumCulled = false; toneMeshes.push(m);
  }
  let swing = 0, swingV = 0, shiver = 0;
  // ---- the bow: its limbs and grip in bronze; its string (two strands, to the nock) and the arrow on it in plasma
  const bow = add(new THREE.Group()); bow.visible = false;
  const LIMB = 0.62, limb = (t) => [-0.13 * Math.sin(Math.PI * t * 0.85) + 0.07 * Math.max(0, (t - 0.78) / 0.22) ** 2, LIMB * t];
  for (const sd of [1, -1]) {
    const pts = Array.from({ length: 13 }, (_, i) => { const [x, y] = limb(i / 12); return new THREE.Vector3(x, sd * y, 0); });
    bow.add(new THREE.Mesh(geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.023, 6)), metal));
  }
  bow.add(new THREE.Mesh(geo(new THREE.CylinderGeometry(0.027, 0.027, 0.18, 10)), metal));
  const tipX = limb(1)[0], stringMat = mat(new THREE.MeshBasicMaterial({ color: PLASMA.clone().multiplyScalar(1.4) }));
  const strand = () => { const m = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.006, 0.006, 1, 5)), stringMat); bow.add(m); return m; };
  const strandUp = strand(), strandDown = strand();
  const nocked = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.012, 0.012, 0.85, 6)), stringMat); nocked.rotation.z = -Math.PI / 2; bow.add(nocked);
  const bowGlowMat = mat(new THREE.SpriteMaterial({ map: tex, color: PLASMA.clone().multiplyScalar(0.55), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  const bowGlow = new THREE.Sprite(bowGlowMat); bow.add(bowGlow);
  const string = (pull) => {
    // the strands from each tip to the nock, pulled back (toward the archer, -x) as far as it is drawn
    const nx = tipX - 0.55 * pull;
    for (const [m, sy] of [[strandUp, 1], [strandDown, -1]]) {
      const ax = tipX, ay = sy * LIMB, dx = nx - ax, dy = -ay, L = Math.hypot(dx, dy);
      m.position.set((ax + nx) / 2, ay / 2, 0); m.scale.set(1, L, 1); m.rotation.set(0, 0, Math.atan2(-dx, dy));
    }
    nocked.position.set(nx + 0.425, 0, 0); bowGlow.position.set(nx, 0, 0);
  };
  // its trail: a ribbon through where it has been, fading
  const TRAIL = 30, trailPts = [], trailPos = new Float32Array(TRAIL * 2 * 3), trailA = new Float32Array(TRAIL * 2);
  const trailGeo = geo(new THREE.BufferGeometry());
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3).setUsage(THREE.DynamicDrawUsage));
  trailGeo.setAttribute('aA', new THREE.BufferAttribute(trailA, 1).setUsage(THREE.DynamicDrawUsage));
  { const idx = []; for (let i = 0; i < TRAIL - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } trailGeo.setIndex(idx); }
  const trail = add(new THREE.Mesh(trailGeo, mat(new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color(0.42, 0.8, 1.0) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'attribute float aA; varying float vA; void main() { vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying float vA; uniform vec3 uCol; void main() { gl_FragColor = vec4(mix(uCol, vec3(1.0), vA * 0.5), vA * vA * 0.75);\n#include <colorspace_fragment>\n}',
  }))));
  trail.frustumCulled = false;
  // ---- the binding's thread: a ribbon from the left hand to what it holds, and the halo round it
  const BN = 28, bindPos = new Float32Array(BN * 2 * 3), bindA = new Float32Array(BN * 2);
  const bindGeo = geo(new THREE.BufferGeometry());
  bindGeo.setAttribute('position', new THREE.BufferAttribute(bindPos, 3).setUsage(THREE.DynamicDrawUsage));
  bindGeo.setAttribute('aA', new THREE.BufferAttribute(bindA, 1).setUsage(THREE.DynamicDrawUsage));
  { const idx = []; for (let i = 0; i < BN - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } bindGeo.setIndex(idx); }
  const thread = add(new THREE.Mesh(bindGeo, mat(new THREE.ShaderMaterial({
    uniforms: { uCol: { value: GOLD.clone() } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'attribute float aA; varying float vA; void main() { vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    // gold over a bright sky as over a dark one (added light would go white by day), its pulses paler
    fragmentShader: 'varying float vA; uniform vec3 uCol; void main() { gl_FragColor = vec4(mix(uCol * 0.9, vec3(1.0, 0.95, 0.8), (vA - 0.55) * 1.4), 0.35 + 0.6 * vA);\n#include <colorspace_fragment>\n}',
  }))));
  thread.frustumCulled = false; thread.visible = false;
  const haloMat = mat(new THREE.SpriteMaterial({ map: tex, color: GOLD.clone().multiplyScalar(0.7), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  const bindHalo = add(new THREE.Sprite(haloMat)); bindHalo.visible = false;
  // ---- the thread: a spindle (an axle between two cheeks, the filament wound between them) and the filament paid out
  const spindle = add(new THREE.Group()); spindle.visible = false;
  spindle.add(new THREE.Mesh(geo(new THREE.CylinderGeometry(0.03, 0.03, 0.17, 12)), metal));
  for (const y of [-0.075, 0.075]) { const ch = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.078, 0.078, 0.014, 22)), metal); ch.position.y = y; spindle.add(ch); }
  { const h = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.02, 0.024, 0.13, 10)), metal); h.position.y = -0.147; spindle.add(h); }          // its handle, to be held by
  const woundMat = mat(new THREE.MeshBasicMaterial({ color: PLASMA.clone().multiplyScalar(1.25) }));
  spindle.add(new THREE.Mesh(geo(new THREE.CylinderGeometry(0.056, 0.056, 0.13, 20)), woundMat));
  const spinGlowMat = mat(new THREE.SpriteMaterial({ map: tex, color: PLASMA.clone().multiplyScalar(0.55), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  const spinGlow = new THREE.Sprite(spinGlowMat); spinGlow.scale.setScalar(0.3); spindle.add(spinGlow);
  const TN = 40, filPos = new Float32Array(TN * 2 * 3), filA = new Float32Array(TN * 2);
  const filGeo = geo(new THREE.BufferGeometry());
  filGeo.setAttribute('position', new THREE.BufferAttribute(filPos, 3).setUsage(THREE.DynamicDrawUsage));
  filGeo.setAttribute('aA', new THREE.BufferAttribute(filA, 1).setUsage(THREE.DynamicDrawUsage));
  { const idx = []; for (let i = 0; i < TN - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } filGeo.setIndex(idx); }
  const filament = add(new THREE.Mesh(filGeo, mat(new THREE.ShaderMaterial({
    uniforms: { uCol: { value: PLASMA.clone() } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'attribute float aA; varying float vA; void main() { vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    // the plasma's own blue at its rim, white where it is brightest; laid over the sky, not added to it (white by day)
    fragmentShader: 'varying float vA; uniform vec3 uCol; void main() { gl_FragColor = vec4(mix(uCol * 0.9, vec3(1.0), vA * 0.55), 0.45 + 0.55 * vA);\n#include <colorspace_fragment>\n}',
  }))));
  filament.frustumCulled = false; filament.visible = false;
  let spun = 0;
  // ---- the torch: a haft, a wrapped grip, a cup turned from its profile, a coil of plasma over it, a glow
  const torch = add(new THREE.Group()); torch.visible = false;
  torch.add(new THREE.Mesh(geo(new THREE.CylinderGeometry(0.017, 0.024, 0.52, 10)), metal));
  { const grip = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.029, 0.029, 0.18, 12)), mat(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.2, 0.12, 0.07), roughness: 0.9 }))); grip.position.y = -0.1; torch.add(grip); }
  { const cup = new THREE.Mesh(geo(new THREE.LatheGeometry([[0.012, 0], [0.03, 0.01], [0.052, 0.035], [0.07, 0.075], [0.076, 0.095], [0.068, 0.097], [0.06, 0.08], [0.04, 0.045], [0.001, 0.035]].map(([r, y]) => new THREE.Vector2(r, y)), 28)), mat(new THREE.MeshStandardMaterial({ color: BRONZE, metalness: 1, roughness: 0.3, envMapIntensity: 1.2, side: THREE.DoubleSide })));
    cup.position.y = 0.25; torch.add(cup); }
  { const coil = new THREE.Mesh(geo(new THREE.TorusGeometry(0.058, 0.007, 8, 32)), mat(new THREE.MeshBasicMaterial({ color: PLASMA.clone().multiplyScalar(1.3) }))); coil.rotation.x = Math.PI / 2; coil.position.y = 0.375; torch.add(coil); }
  const torchGlowMat = mat(new THREE.SpriteMaterial({ map: tex, color: PLASMA.clone().multiplyScalar(0.6), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  const torchGlow = new THREE.Sprite(torchGlowMat); torchGlow.position.y = 0.36; torchGlow.scale.setScalar(0.3); torch.add(torchGlow);
  // its fire: flames, each a soft disc turned to the eye (an instanced square, turned in the eye's own space), growing
  // and fading as it goes; laid over what is behind, not added to it (added, they went white by day)
  const NF = lite ? 360 : 720, fl = [], fPos = new Float32Array(NF * 3), fSize = new Float32Array(NF), fTall = new Float32Array(NF), fCol = new Float32Array(NF * 4);
  for (let i = 0; i < NF; i++) fl.push({ p: [0, -99, 0], v: [0, 0, 0], life: 0, max: 1, s0: 0.1, s1: 0.1, up: 0, drag: 0, a: 1, hot: 1, warm: false, tall: 1 });
  let flAt = 0, fAcc = 0, rAcc = 0, jAcc = 0, eAcc = 0, jDrop = 0;
  const flGeo = geo(new THREE.InstancedBufferGeometry());
  flGeo.setIndex([0, 2, 1, 2, 3, 1]);
  flGeo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, 0.5, -0.5, 0], 3));
  flGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2));
  flGeo.setAttribute('iPos', new THREE.InstancedBufferAttribute(fPos, 3).setUsage(THREE.DynamicDrawUsage));
  flGeo.setAttribute('iSize', new THREE.InstancedBufferAttribute(fSize, 1).setUsage(THREE.DynamicDrawUsage));
  flGeo.setAttribute('iTall', new THREE.InstancedBufferAttribute(fTall, 1).setUsage(THREE.DynamicDrawUsage));
  flGeo.setAttribute('iCol', new THREE.InstancedBufferAttribute(fCol, 4).setUsage(THREE.DynamicDrawUsage));
  flGeo.instanceCount = 0;
  const flames = add(new THREE.Mesh(flGeo, mat(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    // a flame standing on the land is drawn taller than it is wide (iTall), narrowing toward its top
    vertexShader: `attribute vec3 iPos; attribute float iSize; attribute float iTall; attribute vec4 iCol; varying vec2 vUv; varying vec4 vCol; varying float vTall;
      void main() { vUv = uv; vCol = iCol; vTall = iTall; vec4 mv = modelViewMatrix * vec4(iPos, 1.0); mv.xy += vec2(position.x, position.y * iTall) * iSize; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec2 vUv; varying vec4 vCol; varying float vTall;
      void main() {
        vec2 q = vUv * 2.0 - 1.0; q.x *= 1.0 + 0.7 * max(0.0, q.y) * min(1.0, vTall - 1.0);
        float r = length(q); if (r > 1.0) discard;
        float a = 1.0 - smoothstep(0.0, 1.0, r);
        gl_FragColor = vec4(mix(vCol.rgb, vec3(1.0), pow(1.0 - r, 3.0) * 0.5), pow(a, 1.4) * vCol.a);
        #include <colorspace_fragment>
      }`,
  }))));
  flames.frustumCulled = false;
  // one flame: from p, moving v, for `life` s, growing from s0 to s1 across; it rises (up) and slows (drag) as it goes
  function flame(p, v, life, s0, s1, up = 0, drag = 0, a = 0.85, hot = 1, warm = false, tall = 1) {
    const f = fl[flAt]; flAt = (flAt + 1) % NF;
    f.p = [p[0], p[1], p[2]]; f.v = [v[0], v[1], v[2]]; f.life = f.max = life; f.s0 = s0; f.s1 = s1; f.up = up; f.drag = drag; f.a = a; f.hot = hot; f.warm = warm; f.tall = tall;
  }
  // a puff of fire out from a point, as wide as `radius`
  function puff(at, radius, n = 26, warm = false) {
    for (let k = 0; k < n; k++) {
      const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - u * u), m = radius * (1.6 + 1.4 * Math.random());
      flame(at, [r * Math.cos(a) * m, Math.abs(u) * m * 0.6 + 0.5, r * Math.sin(a) * m], 0.32 + 0.2 * Math.random(), 0.35, 0.9 + 0.3 * radius, 1.5, 3, 0.85, 1, warm);
    }
  }
  const HEAD = new THREE.Vector3(), X1 = new THREE.Vector3(), Y1 = new THREE.Vector3(), C3 = new THREE.Color(), rnd = () => Math.random() - 0.5;

  // ---- bolts: two instanced streaks, a core and a halo, in their sender's colour
  const NB = 64, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V3 = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  const boltGeo = geo(new THREE.SphereGeometry(1, 12, 10));
  // a streak: its colour at the rim, white at its heart, fading where it turns away from the eye
  const streak = (hot, alpha, add) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: `varying vec3 vC; varying float vF;
      void main() {
        vec4 w = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vec3 n = normalize(normalMatrix * mat3(instanceMatrix) * normal);
        vF = abs(dot(n, normalize(-w.xyz)));
        #ifdef USE_INSTANCING_COLOR
          vC = instanceColor;
        #else
          vC = vec3(1.0);
        #endif
        gl_Position = projectionMatrix * w;
      }`,
    fragmentShader: `varying vec3 vC; varying float vF;
      void main() { float f = vF; gl_FragColor = vec4(mix(vC, vec3(1.0), pow(f, ${hot.toFixed(1)})), ${alpha} * smoothstep(0.0, 0.8, f));
      #include <colorspace_fragment>
      }`,
  });
  const core = add(new THREE.InstancedMesh(boltGeo, mat(streak(5, '1.0', false)), NB));
  const halo = add(new THREE.InstancedMesh(boltGeo, mat(streak(30, '0.35', true)), NB));
  for (const m of [core, halo]) { m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, new THREE.Color()); }

  // ---- sparks
  const NS = lite ? 160 : 320, sp = new Float32Array(NS * 3), sc = new Float32Array(NS * 3), sl = [];
  const sparkGeo = geo(new THREE.BufferGeometry());
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3).setUsage(THREE.DynamicDrawUsage));
  sparkGeo.setAttribute('color', new THREE.BufferAttribute(sc, 3).setUsage(THREE.DynamicDrawUsage));
  const sparks = add(new THREE.Points(sparkGeo, mat(new THREE.PointsMaterial({ size: 0.09, map: tex, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }))));
  sparks.frustumCulled = false;
  for (let i = 0; i < NS; i++) sl.push({ p: [0, -99, 0], v: [0, 0, 0], life: 0, max: 1, c: [1, 1, 1] });
  let sparkAt = 0;
  function burst(at, col, n = 14, speed = 6, up = 2) {
    for (let k = 0; k < n; k++) {
      const s = sl[sparkAt]; sparkAt = (sparkAt + 1) % NS;
      const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - u * u), m = speed * (0.35 + 0.65 * Math.random());
      s.p = [at[0], at[1], at[2]]; s.v = [r * Math.cos(a) * m, u * m + up, r * Math.sin(a) * m]; s.max = s.life = 0.35 + 0.4 * Math.random(); s.c = [col.r, col.g, col.b];
    }
  }

  // ---- the slam's waves on the water
  const waves = [];
  const waveGeo = geo(new THREE.RingGeometry(0.86, 1, lite ? 48 : 96, 1).rotateX(-Math.PI / 2));
  function wave(at, radius) {
    const m = new THREE.Mesh(waveGeo, new THREE.MeshBasicMaterial({ color: PLASMA, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    m.position.set(at[0], WATER + 0.02, at[2]); add(m); waves.push({ m, t: 0, radius });
  }

  // ---- bots
  const shellGeo = geo(new THREE.SphereGeometry(1, lite ? 20 : 32, lite ? 14 : 24)), bandGeo = geo(new THREE.TorusGeometry(1.06, 0.085, 10, lite ? 40 : 64));
  const seamGeo = geo(new THREE.TorusGeometry(1, 0.022, 6, lite ? 40 : 64)), eyeGeo = geo(new THREE.SphereGeometry(0.4, 24, 12)), pupilGeo = geo(new THREE.CircleGeometry(0.13, 24));
  const bezelGeo = geo(new THREE.TorusGeometry(0.42, 0.065, 10, 40)), finGeo = geo(new THREE.BoxGeometry(0.05, 1.0, 0.7));
  const dotGeo = geo(new THREE.SphereGeometry(0.07, 10, 8)), barGeo = geo(new THREE.PlaneGeometry(1, 0.07));
  const bronzeMat = mat(new THREE.MeshStandardMaterial({ color: BRONZE, metalness: 1, roughness: 0.32, envMapIntensity: 1.1 }));
  const shardMat = mat(new THREE.MeshStandardMaterial({ color: GLAZE, roughness: 0.3, metalness: 0.1, envMapIntensity: 1.2 }));
  const pupilMat = mat(new THREE.MeshBasicMaterial({ color: new THREE.Color(0.02, 0.02, 0.03) }));
  const drawn = new Map(), debris = [];
  let dropFn = null;
  // a bot's own materials go with it
  function unmake(d) { root.remove(d.g); for (const m of d.own) m.dispose(); }
  function makeBot(b) {
    const g = new THREE.Group(), L = LEVELS[b.level - 1], col = levelCol(b.level);
    const body = new THREE.Group(); g.add(body); body.scale.setScalar(b.r);
    const shellMat = new THREE.MeshStandardMaterial({ color: GLAZE, roughness: 0.26, metalness: 0.12, envMapIntensity: 1.3, emissive: new THREE.Color(0, 0, 0) });
    body.add(new THREE.Mesh(shellGeo, shellMat));
    // the bronze ring it hangs in, round its outline as seen from the front
    body.add(new THREE.Mesh(bandGeo, bronzeMat));
    // two seams of its level's colour, and its eye, bulging from the front in a bronze bezel, a dark pupil in it
    const lensMat = new THREE.MeshBasicMaterial({ color: col });
    for (const lat of [-0.5, 0.5]) { const sm = new THREE.Mesh(seamGeo, lensMat); sm.rotation.x = Math.PI / 2; sm.position.y = Math.sin(lat); sm.scale.setScalar(Math.cos(lat) + 0.012); body.add(sm); }
    const eye = new THREE.Mesh(eyeGeo, lensMat); eye.scale.set(1, 1, 0.55); eye.position.z = 0.86; body.add(eye);
    const pupil = new THREE.Mesh(pupilGeo, pupilMat); pupil.position.z = 0.865 + 0.4 * 0.55 + 0.004; body.add(pupil);
    const bezel = new THREE.Mesh(bezelGeo, bronzeMat); bezel.position.z = 0.88; body.add(bezel);
    // its level: as many lights on the ring's crown
    for (let i = 0; i < b.level; i++) { const a = (i - (b.level - 1) / 2) * 0.24; const d = new THREE.Mesh(dotGeo, lensMat); d.position.set(Math.sin(a) * 1.06, Math.cos(a) * 1.06, 0.1); body.add(d); }
    const fins = new THREE.Group(); fins.position.z = -0.8; body.add(fins);
    for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(finGeo, bronzeMat); const a = (i / 3) * Math.PI * 2 + Math.PI / 2; f.position.set(Math.cos(a) * 0.5, Math.sin(a) * 0.5, -0.12); f.rotation.z = a + Math.PI / 2; fins.add(f); }
    const hover = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: col.clone().multiplyScalar(0.7), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    hover.scale.setScalar(b.r * 2.2); g.add(hover);
    const eyeGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: col.clone().multiplyScalar(0.5), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    eyeGlow.scale.setScalar(b.r * 2.1); g.add(eyeGlow);
    // how much it has left, over it, once it has been struck
    const barU = { uFill: { value: 1 }, uCol: { value: col } };
    const bar = new THREE.Mesh(barGeo, new THREE.ShaderMaterial({ uniforms: barU, transparent: true, depthWrite: false, depthTest: false, vertexShader: UV_VERT,
      fragmentShader: 'varying vec2 vUv; uniform float uFill; uniform vec3 uCol; void main() { vec3 c = vUv.x < uFill ? uCol : vec3(0.08); gl_FragColor = vec4(c, vUv.x < uFill ? 0.95 : 0.5);\n#include <colorspace_fragment>\n}' }));
    bar.renderOrder = 30; bar.visible = false; g.add(bar);
    add(g);
    return { g, body, fins, shellMat, lensMat, hover, eyeGlow, bar, barU, col, drop: 0, own: [shellMat, lensMat, hover.material, eyeGlow.material, bar.material] };
  }
  function breakBot(d, at, v, r) {
    // the shell in pieces, the fins loose, into the water
    const pieces = lite ? 7 : 12;
    for (let i = 0; i < pieces; i++) {
      const g = i < 3 ? finGeo : shellGeo, m = new THREE.Mesh(g, i < 3 ? bronzeMat : shardMat);
      const s = i < 3 ? r : r * (0.22 + 0.2 * Math.random());
      m.scale.set(s, s * (i < 3 ? 1 : 0.55), s); m.position.set(at[0], at[1], at[2]); add(m);
      const u = Math.random() * 2 - 1, a = Math.random() * 6.283, k = 3 + 4 * Math.random(), rr = Math.sqrt(1 - u * u);
      debris.push({ m, v: [v[0] * 0.4 + rr * Math.cos(a) * k, Math.abs(u) * k + 2, v[2] * 0.4 + rr * Math.sin(a) * k], spin: [Math.random() * 9, Math.random() * 9, Math.random() * 9], t: 0, wet: false });
    }
    burst(at, d.col, 34, 9, 2); burst(at, new THREE.Color(1, 0.95, 0.85), 18, 5, 1);
    unmake(d);
  }

  let held = 0, guardAmt = 0, drawAmt = 0, bellDrop = 0;
  const q = new THREE.Quaternion(), e = new THREE.Euler(), up = new THREE.Vector3(0, 1, 0);
  return {
    root,
    // what happened this frame, on the water and in the air
    events(evs) {
      const drop = (x, z, a) => dropFn?.(x, z, a);
      for (const ev of evs) {
        if (ev.type === 'cast' || ev.type === 'whirl' || ev.type === 'dive') trailPts.length = 0;
        const at = ev.at;
        if (ev.type === 'hit') { if (ev.kind === 'torch') burst(at, W_BODY, 3, 2.5, 1.5); else burst(at, ev.kind === 'parry' ? PLASMA : new THREE.Color(1, 0.9, 0.75), ev.kind === 'charged' ? 30 : 16, ev.kind === 'charged' ? 9 : 6); }
        else if (ev.type === 'spark') burst(at, ev.level ? levelCol(ev.level) : PLASMA, 10, 4);
        else if (ev.type === 'deflect' || ev.type === 'parry') burst(at, PLASMA, ev.type === 'parry' ? 26 : 12, 6);
        else if (ev.type === 'ward') { burst(at, new THREE.Color(1, 0.86, 0.95), 30, 6, 1.5); burst(at, new THREE.Color(1, 1, 1), 12, 3, 1); }
        else if (ev.type === 'splash') { drop(at[0], at[2], ev.size || 0.15); burst([at[0], WATER + 0.02, at[2]], new THREE.Color(0.7, 0.85, 1), 6, 2.5, 2.5); }
        else if (ev.type === 'spawn') drop(at[0], at[2], 0.3);
        else if (ev.type === 'bind') burst(at, GOLD, 18, 4, 1);
        else if (ev.type === 'toll') { swingV += 9 + 9 * (ev.power || 0); burst([at[0], at[1], at[2]], PLASMA, 8 + 20 * (ev.power || 0), 3, 1); }
        else if (ev.type === 'stun') burst(at, PLASMA, 10, 2, 1);
        else if (ev.type === 'snare') burst(at, PLASMA, 22, 4, 1);
        else if (ev.type === 'line') burst(ev.anchor, PLASMA, 14, 3, 1);
        else if (ev.type === 'lash' && ev.power >= 0.99) burst(at, PLASMA, 10, 3, 1);
        else if (ev.type === 'fling') burst(at, GOLD, 14, 5, 1);
        else if (ev.type === 'join') { burst(at, GOLD, 46, 10, 3); burst(at, new THREE.Color(1, 0.97, 0.9), 20, 6, 2); }
        else if (ev.type === 'bind-miss') burst(at, GOLD, 6, 2, 0.5);
        else if (ev.type === 'throw') burst(at, F_BODY, 6, 2, 0.5);
        else if (ev.type === 'ember') { puff(at, ev.radius * 0.7, 30); burst(at, F_BODY, 24, 7, 2); burst(at, F_CORE, 10, 4, 1); if (at[1] < 1) drop(at[0], at[2], 0.25); }
        else if (ev.type === 'flare') { puff(at, ev.radius * 0.6, 36, true); burst(at, W_BODY, 40, 10, 2); burst(at, W_CORE, 20, 6, 1); }
        else if (ev.type === 'wall') { for (let k = 0; k < 24; k++) { const u = k / 23; flame([ev.a[0] + (ev.b[0] - ev.a[0]) * u, ev.a[1] + 0.1, ev.a[2] + (ev.b[2] - ev.a[2]) * u], [rnd() * 2, 3 + 2 * Math.random(), rnd() * 2], 0.4, 0.5, 1.4, 1, 2.5, 0.8, 1); } }
        else if (ev.type === 'jet') burst(at, F_BODY, 10, 3, -1);
        else if (ev.type === 'slam') { wave(at, ev.radius); drop(at[0], at[2], 0.6); for (let k = 0; k < 6; k++) { const a = k * 1.047; drop(at[0] + Math.cos(a) * 1.2, at[2] + Math.sin(a) * 1.2, 0.2); } burst([at[0], at[1] + 0.2, at[2]], PLASMA, 40, 8, 3); }
        else if (ev.type === 'broken' || ev.type === 'gone') { const d = drawn.get(ev.id); if (d) { drawn.delete(ev.id); if (ev.type === 'broken') breakBot(d, at, ev.v || [0, 0, 0], ev.r || 0.5); else { burst(at, d.col, 12, 3); unmake(d); } } }
      }
    },
    // what is drawn in the fist this frame, and where its part in the fist is (for whoever checks: view.js read)
    held() { if (!heldNow || !heldNow.visible) return null; const n = [['ring', ring], ['bow', bow], ['bell', bell], ['thread', spindle], ['torch', torch]].find(([, o]) => o === heldNow); return n ? { weapon: n[0], at: new THREE.Vector3(...heldAt).applyQuaternion(heldNow.quaternion).add(heldNow.position).toArray().map((v) => Math.round(v * 1000) / 1000) } : null; },
    // `hand`: the fist's place and turn in the world ({ p, q }, from the body's own bones), and how far the arm reaches
    // (`reach`, 0..1): what is in hand is drawn in it. Without one, beside the shoulder as before.
    // put away: where people live nothing is carried (the town: view.js)
    away(on) { root.visible = !on; },
    update(c, dt, camera, body, hand = null) {
      time.value += dt;
      const R = c.ring;
      const put = (obj, how, extra = null) => {
        obj.quaternion.copy(hand.q).multiply(how.q); if (extra) obj.quaternion.multiply(extra);
        obj.position.set(-how.at[0], -how.at[1], -how.at[2]).applyQuaternion(obj.quaternion).add(hand.p);
        heldNow = obj; heldAt = how.at;
      };
      heldNow = null;
      // ---- the ring, and how it is turned
      ring.position.set(R.p[0], R.p[1], R.p[2]);
      const flying = R.mode === 'out' || R.mode === 'back' || R.mode === 'whirl' || R.mode === 'slam', fallen = c.player.down > 0;
      guardAmt += ((c.guard.up ? 1 : 0) - guardAmt) * (1 - Math.exp(-14 * dt));
      held += (((R.mode === 'charging') ? R.charge : 0) - held) * (1 - Math.exp(-10 * dt));
      if (fallen && !flying) {
        // struck down: the ring lies on the water beside the body, still turning a little
        ring.position.set(body.p[0] + Math.sin(body.yaw + 1.2) * 0.8, body.p[1] + 0.05, body.p[2] + Math.cos(body.yaw + 1.2) * 0.8);
        e.set(-Math.PI / 2, 0, R.spin * 0.2); ring.quaternion.setFromEuler(e);
      } else if (flying) { e.set(-Math.PI / 2, 0, R.spin * 1.4); ring.quaternion.setFromEuler(e); }
      else if (hand && guardAmt > 0.02) put(ring, IN_HAND.shield, new THREE.Quaternion().setFromAxisAngle(Z, R.spin));     // a shield on the arm, put out where the eye looks
      else if (hand) put(ring, IN_HAND.ring);                                                                          // in the fist by its rim
      else if (guardAmt > 0.02) {
        // the shield faces where the eye looks
        q.setFromUnitVectors(Z, V3.set(Math.sin(c.faceYaw), 0, Math.cos(c.faceYaw))); ring.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(Z, R.spin));
      } else {
        // held: upright beside the shoulder, its face half to the side and half back toward the eye, turning about its own middle
        q.setFromAxisAngle(up, body.yaw + Math.PI / 2 + 0.85); ring.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(Z, R.spin * 0.6));
      }
      // ---- the bell, when it is in hand: hanging at the shoulder, mouth down; it shivers as its tone builds, swings when struck
      const bellIn = c.weapon === 'bell', Bl = c.bell;
      bell.visible = bellIn && guardAmt < 0.5 && !fallen;
      if (bell.visible) {
        const ringing = Bl.mode === 'ringing';
        swingV += -swing * 60 * dt - swingV * 5 * dt; swing += swingV * dt;
        shiver += ((ringing ? 0.2 + 0.8 * Bl.power : 0) - shiver) * (1 - Math.exp(-12 * dt));
        if (hand) put(bell, IN_HAND.bell);
        else { bell.position.set(R.p[0], R.p[1] + 0.05, R.p[2]); q.setFromAxisAngle(up, body.yaw); bell.quaternion.copy(q); }
        bellBody.rotation.set(swing * 0.35 + Math.sin(time.value * 61) * 0.05 * shiver, 0, Math.sin(time.value * 47) * 0.05 * shiver);
        clapper.position.z = Math.sin(swing) * 0.05;
        bellGlowMat.opacity = 0.3 + 0.7 * shiver; bellGlow.scale.setScalar(0.25 + 0.5 * shiver);
        // as the tone builds, the water round the body ripples in rings
        if (ringing && (bellDrop -= dt) <= 0) {
          bellDrop = 0.13; const rr = 1.1 + 1.4 * Bl.power;
          for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + time.value; dropFn?.(body.p[0] + Math.cos(a) * rr, body.p[2] + Math.sin(a) * rr, 0.03 + 0.05 * Bl.power); }
        }
      }
      // the tones going out: rings over the water, wider and fainter, the water ringing under them as they pass
      for (let i = 0; i < TONES; i++) {
        const T = c.tones[i], m = toneMeshes[i];
        m.visible = !!T;
        if (!T) continue;
        const u = T.r / T.R;
        m.position.set(T.at[0], T.at[1], T.at[2]); m.scale.setScalar(Math.max(0.05, T.r));
        m.material.opacity = (1 - u) * (0.45 + 0.4 * T.power);
        const band = Math.floor(T.r / 1.6);
        if (band !== T.drawn) { T.drawn = band; for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + band; dropFn?.(T.at[0] + Math.cos(a) * T.r, T.at[2] + Math.sin(a) * T.r, 0.05 * (1 - u)); } }
      }
      // ---- the bow, when it is in hand (the ring comes back for the guard, and while it is still coming home)
      const bowIn = c.weapon === 'bow', W = c.bow;
      ring.visible = glow.visible = c.weapon === 'ring' || flying || guardAmt > 0.02;
      bow.visible = bowIn && guardAmt < 0.5 && !fallen;
      if (bow.visible) {
        const hand = R.p, drawing = W.mode === 'drawing';
        drawAmt += ((drawing ? 0.15 + 0.85 * W.draw : 0) - drawAmt) * (1 - Math.exp(-14 * dt));
        string(drawAmt); nocked.visible = drawing; bowGlowMat.opacity = drawing ? 0.35 + 0.6 * W.draw : 0;
        bowGlow.scale.setScalar(0.25 + 0.5 * W.draw);
        if (hand) put(bow, { q: IN_HAND.bowRest.q.clone().slerp(IN_HAND.bow.q, Math.min(1, hand.reach || 0)), at: IN_HAND.bow.at }, new THREE.Quaternion().setFromAxisAngle(X1.set(1, 0, 0), -0.6 * drawAmt));   // in the fist; drawn, put out along the eye's line, canted
        else if (drawing) {
          // turned to where the eye looks, its forward along the eye's line, its limbs canted a little to the right across
          // it (as many archers hold it; upright, from behind, it is only a line)
          const f = camera.getWorldDirection(V3), up0 = new THREE.Vector3(0, 1, 0).addScaledVector(f, -f.y).normalize();
          const side = new THREE.Vector3().crossVectors(f, up0), cant = 0.6, upv = up0.clone().multiplyScalar(Math.cos(cant)).addScaledVector(side, -Math.sin(cant)).normalize();
          const zz = new THREE.Vector3().crossVectors(f, upv);
          bow.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f, upv, zz));
          bow.position.set(hand[0] + f.x * 0.22, hand[1], hand[2] + f.z * 0.22);
        } else {
          // held: upright beside the shoulder, its back turned outward (so its curve is seen from behind), swaying a little
          q.setFromAxisAngle(up, body.yaw + Math.PI); bow.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(Z, 0.05 * Math.sin(time.value * 1.3)));
          bow.position.set(hand[0], hand[1] - 0.05, hand[2]);
        }
      }
      const grow = 1 + 0.95 * guardAmt;
      ring.scale.setScalar(grow);
      skinU.uAmt.value = guardAmt;
      plasmaU.uGlow.value = 1.25 + 1.6 * held + (flying ? 0.6 : 0) + 0.6 * guardAmt;
      glow.position.copy(ring.position);
      glow.scale.setScalar((0.6 + 1.1 * held + (flying ? 0.3 : 0)) * (1 + 0.5 * guardAmt));
      glowMat.opacity = (0.45 + 0.45 * held) * (1 - 0.8 * guardAmt) * (fallen ? 0.4 : 1);
      // the trail: where it has been while it flies
      if (R.mode === 'whirl') {
        // the circle it is going round, drawn behind it as far as it has gone (a frame's step is half a radian of it)
        const a = R.yaw0 + Math.PI * 4 * Math.min(1, R.t / RING.whirl.time), back = Math.min(3.4, Math.PI * 4 * Math.min(1, R.t / RING.whirl.time));
        trailPts.length = 0;
        for (let i = 0; i < TRAIL; i++) { const ai = a - (back * i) / (TRAIL - 1); trailPts.push([body.p[0] + Math.sin(ai) * 1.6, body.p[1] + 1.05, body.p[2] + Math.cos(ai) * 1.6]); }
      } else if (flying) { trailPts.unshift([R.p[0], R.p[1], R.p[2]]); if (trailPts.length > TRAIL) trailPts.pop(); } else if (trailPts.length) trailPts.splice(Math.max(1, trailPts.length - 3));
      const camPos = camera.position;
      for (let i = 0; i < TRAIL; i++) {
        const p = trailPts[Math.min(i, trailPts.length - 1)] || [R.p[0], R.p[1], R.p[2]], n = trailPts[Math.min(i + 1, trailPts.length - 1)] || p;
        // the ribbon's width turned across the eye's line
        const tx = p[0] - n[0], ty = p[1] - n[1], tz = p[2] - n[2], vx = camPos.x - p[0], vy = camPos.y - p[1], vz = camPos.z - p[2];
        let wx = ty * vz - tz * vy, wy = tz * vx - tx * vz, wz = tx * vy - ty * vx; const wm = Math.hypot(wx, wy, wz) || 1, w = 0.075 * (1 - i / TRAIL);
        wx *= w / wm; wy *= w / wm; wz *= w / wm;
        trailPos.set([p[0] + wx, p[1] + wy, p[2] + wz, p[0] - wx, p[1] - wy, p[2] - wz], i * 6);
        const a = trailPts.length > 1 && i < trailPts.length ? (1 - i / TRAIL) : 0; trailA[i * 2] = trailA[i * 2 + 1] = a;
      }
      trailGeo.attributes.position.needsUpdate = true; trailGeo.attributes.aA.needsUpdate = true;
      trail.visible = trailPts.length > 1;
      // ---- the thread, when it is in hand: the spindle at the shoulder, turning as it spins up and as it pays out;
      // the filament from the hand to the lash's tip, round overhead, taut to where the line caught, or round a snared bot
      const Th = c.thread, threadIn = c.weapon === 'thread';
      spindle.visible = threadIn && guardAmt < 0.5 && !fallen;
      const busy = Th.mode === 'spinning' ? 0.3 + Th.power : Th.mode !== 'held' || Th.snare != null ? 1.3 : 0.12;
      if (spindle.visible) {
        spun += dt * busy * 18;
        if (hand) put(spindle, IN_HAND.spindle);
        else { spindle.position.set(R.p[0], R.p[1] + 0.02, R.p[2]); q.setFromAxisAngle(up, body.yaw); spindle.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2 + 0.35)); }
        spindle.children[3].rotation.y = spun;
        spinGlowMat.opacity = 0.3 + 0.6 * Math.min(1, busy); spinGlow.scale.setScalar(0.22 + 0.22 * Math.min(1, busy));
      }
      const snared = Th.snare != null ? c.bots.find((b) => b.id === Th.snare && b.mode !== 'broken') : null;
      const fTo = snared ? snared.p : Th.mode === 'line' ? Th.anchor : (Th.mode === 'out' || Th.mode === 'circle') ? Th.tip : null;
      filament.visible = !!fTo && threadIn && !fallen;
      if (filament.visible) {
        const from = hand && spindle.visible ? [spindle.position.x, spindle.position.y, spindle.position.z] : [R.p[0], R.p[1], R.p[2]], T = time.value, taut = Th.mode === 'line' || !!snared;
        const L = Math.hypot(fTo[0] - from[0], fTo[1] - from[1], fTo[2] - from[2]);
        const pt = (u) => {
          // the last third of it wound round a snared bot
          if (snared && u > 0.72) {
            const w = (u - 0.72) / 0.28, a = w * Math.PI * 7 + T * 5, rr = snared.r * 1.05 + 0.05;
            return [snared.p[0] + Math.cos(a) * rr, snared.p[1] - snared.r * 0.55 + w * snared.r * 1.1, snared.p[2] + Math.sin(a) * rr];
          }
          const uu = snared ? u / 0.72 : u, amp = taut ? 0.015 : Math.min(0.28, L * 0.025);
          const wave = Math.sin(Math.PI * uu) * amp * Math.sin(uu * 11 - T * 16), sag = Th.mode === 'circle' ? Math.sin(Math.PI * uu) * 0.35 : 0;
          return [from[0] + (fTo[0] - from[0]) * uu, from[1] + (fTo[1] - from[1]) * uu + wave + sag, from[2] + (fTo[2] - from[2]) * uu];
        };
        const du = 1 / (TN - 1);
        for (let i = 0; i < TN; i++) {
          // the ribbon's width turned across the eye's line, along the filament's own way (a central difference)
          const u = i * du, p = pt(u), a0 = pt(Math.max(0, u - du * 0.5)), b0 = pt(Math.min(1, u + du * 0.5));
          const tx = b0[0] - a0[0], ty = b0[1] - a0[1], tz = b0[2] - a0[2];
          const vx = camPos.x - p[0], vy = camPos.y - p[1], vz = camPos.z - p[2];
          let wx = ty * vz - tz * vy, wy = tz * vx - tx * vz, wz = tx * vy - ty * vx; const wm = Math.hypot(wx, wy, wz) || 1, w = 0.019 + 0.012 * Math.sin(Math.PI * Math.min(1, u * 1.2));
          wx *= w / wm; wy *= w / wm; wz *= w / wm;
          filPos.set([p[0] + wx, p[1] + wy, p[2] + wz, p[0] - wx, p[1] - wy, p[2] - wz], i * 6);
          const a = 0.55 + 0.45 * Math.max(0, Math.sin(u * 22 - T * 18)); filA[i * 2] = filA[i * 2 + 1] = a;
        }
        filGeo.attributes.position.needsUpdate = true; filGeo.attributes.aA.needsUpdate = true;
      }
      // ---- the binding's thread: to the bot it holds, or out along the eye's line and back when there was nothing to take
      const Bd = c.bind, holdBot = Bd.mode === 'hold' ? c.bots.find((b) => b.id === Bd.target) : null;
      let to = null;
      if (holdBot) to = holdBot.p;
      else if (Bd.miss > 0) {
        const hf = leftHandOf(body), ext = Math.sin(Math.PI * (1 - Bd.miss / BINDING.miss)) * 9;
        to = [hf[0] + Bd.missDir[0] * ext, hf[1] + Bd.missDir[1] * ext, hf[2] + Bd.missDir[2] * ext];
      }
      thread.visible = !!to && c.player.down <= 0;
      if (thread.visible) {
        const from = leftHandOf(body), T = time.value, L = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
        for (let i = 0; i < BN; i++) {
          const u = i / (BN - 1), sway = Math.sin(Math.PI * u) * Math.min(0.35, L * 0.03);
          const p = [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u + sway * Math.sin(u * 9 - T * 7), from[2] + (to[2] - from[2]) * u];
          const n = i < BN - 1 ? [from[0] + (to[0] - from[0]) * (u + 1 / (BN - 1)), from[1] + (to[1] - from[1]) * (u + 1 / (BN - 1)), from[2] + (to[2] - from[2]) * (u + 1 / (BN - 1))] : [to[0] + (to[0] - from[0]) * 0.01, to[1], to[2] + (to[2] - from[2]) * 0.01];
          const tx = n[0] - p[0], ty = n[1] - p[1], tz = n[2] - p[2], vx = camPos.x - p[0], vy = camPos.y - p[1], vz = camPos.z - p[2];
          let wx = ty * vz - tz * vy, wy = tz * vx - tx * vz, wz = tx * vy - ty * vx; const wm = Math.hypot(wx, wy, wz) || 1, w = 0.02 + 0.018 * Math.sin(Math.PI * u);
          wx *= w / wm; wy *= w / wm; wz *= w / wm;
          bindPos.set([p[0] + wx, p[1] + wy, p[2] + wz, p[0] - wx, p[1] - wy, p[2] - wz], i * 6);
          const a = (0.55 + 0.45 * Math.max(0, Math.sin(u * 14 + T * 12))) * (holdBot ? 1 : 0.7); bindA[i * 2] = bindA[i * 2 + 1] = a;
        }
        bindGeo.attributes.position.needsUpdate = true; bindGeo.attributes.aA.needsUpdate = true;
      }
      bindHalo.visible = !!holdBot;
      if (holdBot) { bindHalo.position.set(holdBot.p[0], holdBot.p[1], holdBot.p[2]); bindHalo.scale.setScalar((holdBot.r * 3.2) * (1 + 0.08 * Math.sin(time.value * 9))); }

      // ---- the torch, when it is in hand: upright at the shoulder, leaning a little forward, its small flame in the cup;
      // streaming, turned along its flame; its jet, head down
      const To = c.torch;
      torch.visible = c.weapon === 'torch' && guardAmt < 0.5 && !fallen;
      if (torch.visible) {
        if (hand) {
          // in the fist: upright; streaming, along the arm as it reaches; for the jet, head down
          const how = To.mode === 'jet' ? IN_HAND.jet : IN_HAND.torch;
          if (To.mode === 'flame') { const k = Math.min(1, hand.reach || 0); put(torch, { q: how.q.clone().slerp(IN_HAND.flame.q, k), at: how.at }); } else put(torch, how);
        } else torch.position.set(R.p[0], R.p[1] - 0.04, R.p[2]);
        if (hand) { /* placed */ } else if (To.mode === 'flame' && To.from) torch.quaternion.setFromUnitVectors(up, V3.set(To.dir[0], To.dir[1], To.dir[2]));
        else if (To.mode === 'jet') torch.quaternion.setFromUnitVectors(up, V3.set(0, -1, 0));
        else { q.setFromAxisAngle(up, body.yaw); torch.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(X1.set(1, 0, 0), 0.22)); }
        const head = HEAD.set(0, 0.37, 0).applyQuaternion(torch.quaternion).add(torch.position), hp = [head.x, head.y, head.z];
        const lit = To.mode === 'lit', busy = To.mode === 'flame' || To.mode === 'jet';
        torchGlowMat.opacity = busy ? 0.8 : lit ? 0.85 : 0.5; torchGlow.scale.setScalar(busy ? 0.36 : lit ? 0.4 : 0.3);
        if (!busy) {
          // the small flame in the cup, bigger once it is lit
          rAcc += dt * (lit ? 60 : 28);
          for (; rAcc >= 1; rAcc--) flame([hp[0] + rnd() * 0.03, hp[1], hp[2] + rnd() * 0.03], [rnd() * 0.15, 0.7 + 0.5 * Math.random(), rnd() * 0.15], 0.28 + 0.15 * Math.random(), lit ? 0.14 : 0.1, 0.02, 0.5, 0, 0.9);
        } else if (To.mode === 'flame') {
          // the flame along its way, widening as the numbers do, dying where it reaches (cut short at a wall)
          const d = To.dir, reach = Math.max(0.4, To.reach), sp = 15;
          X1.set(d[0], d[1], d[2]).cross(up); if (X1.lengthSq() < 1e-4) X1.set(1, 0, 0); X1.normalize(); Y1.set(d[0], d[1], d[2]).cross(X1).normalize();
          fAcc += dt * (lite ? 170 : 300);
          for (; fAcc >= 1; fAcc--) {
            const core = Math.random() < 0.5, a = Math.random() * 6.283, m = Math.sqrt(Math.random()) * TORCH.flame.spread * (core ? 0.3 : 0.85);
            const s = (core ? 17 : sp) * (0.85 + 0.3 * Math.random()), ca = Math.cos(a) * m, sa = Math.sin(a) * m;
            flame(hp, [(d[0] + X1.x * ca + Y1.x * sa) * s, (d[1] + X1.y * ca + Y1.y * sa) * s, (d[2] + X1.z * ca + Y1.z * sa) * s], (reach / s) * (0.8 + 0.3 * Math.random()),
              core ? 0.12 : 0.16, core ? 0.55 : 0.4 + 0.2 * reach, 1.2, 0.6, core ? 1 : 0.8, core ? 1.6 : 0.8);
          }
          // seen from behind a stream is end on, so it shows where it ends and what it wraps: it billows at its end, and
          // what is in it (as the numbers have it) is wrapped in flame
          const end = [hp[0] + d[0] * reach, hp[1] + d[1] * reach, hp[2] + d[2] * reach];
          eAcc += dt * (lite ? 24 : 40);
          for (; eAcc >= 1; eAcc--) flame([end[0] + rnd() * 0.6, end[1] + rnd() * 0.6, end[2] + rnd() * 0.6], [d[0] * 2 + rnd(), d[1] * 2 + 0.8, d[2] * 2 + rnd()], 0.45 + 0.2 * Math.random(), 0.7, 1.7, 1.5, 1.5, 0.75, 0.6);
          for (const b of c.bots) {
            const v = [b.p[0] - To.from[0], b.p[1] - To.from[1], b.p[2] - To.from[2]], along = v[0] * d[0] + v[1] * d[1] + v[2] * d[2];
            if (along < -b.r || along > To.reach + b.r) continue;
            const off = Math.hypot(v[0] - d[0] * along, v[1] - d[1] * along, v[2] - d[2] * along);
            if (off > b.r + 0.3 + Math.max(0, along) * TORCH.flame.spread || Math.random() > dt * 30) continue;
            flame([b.p[0] + rnd() * b.r * 1.4, b.p[1] + rnd() * b.r * 1.4, b.p[2] + rnd() * b.r * 1.4], [d[0] * 1.5, 1, d[2] * 1.5], 0.35, b.r * 1.1, b.r * 1.8, 1, 1, 0.85, 0.7);
          }
          if (To.reach < TORCH.flame.reach - 0.3 && Math.random() < dt * 20) burst([hp[0] + d[0] * To.reach, hp[1] + d[1] * To.reach, hp[2] + d[2] * To.reach], F_BODY, 3, 3, 1);
        } else {
          // the jet, down from the head; the water under it stirred
          jAcc += dt * (lite ? 140 : 240);
          for (; jAcc >= 1; jAcc--) {
            const core = Math.random() < 0.5, s = 11 * (0.85 + 0.3 * Math.random()), w = core ? 0.08 : 0.25;
            flame(hp, [rnd() * w * s, -s, rnd() * w * s], 0.42 * (0.8 + 0.4 * Math.random()), core ? 0.14 : 0.18, core ? 0.55 : 1.4, 2, 1, core ? 1 : 0.8, core ? 1.6 : 0.8, false, core ? 1 : 1.6);
          }
          if ((jDrop -= dt) <= 0 && body.p[1] - WATER < TORCH.jet.reach) { jDrop = 0.1; dropFn?.(body.p[0] + rnd() * 0.6, body.p[2] + rnd() * 0.6, 0.05); }
        }
      }
      // the fires it has laid: flames standing over a patch, or all along a wall; they catch, and die down at the end
      for (const F of c.fires) {
        const fade = Math.min(1, F.t / 0.25) * Math.min(1, (F.life - F.t) / 0.6);
        if (F.kind === 'wall') {
          const ax = F.b[0] - F.a[0], az = F.b[2] - F.a[2], L = Math.hypot(ax, az) || 1, nx = -az / L, nz = ax / L;
          F.acc = (F.acc || 0) + dt * (lite ? 60 : 110) * fade;
          for (; F.acc >= 1; F.acc--) {
            const u = Math.random(), w = rnd() * TORCH.wall.band * 1.2;
            flame([F.a[0] + ax * u + nx * w, F.a[1] + 0.45, F.a[2] + az * u + nz * w], [rnd() * 0.4, 2.4 + 1.4 * Math.random(), rnd() * 0.4], 0.6 + 0.35 * Math.random(), 0.95, 0.3, 0.8, 0.4, 0.9, 0.7, false, 2.2);
          }
        } else {
          F.acc = (F.acc || 0) + dt * (lite ? 26 : 45) * fade;
          for (; F.acc >= 1; F.acc--) {
            const a = Math.random() * 6.283, rr = Math.sqrt(Math.random()) * F.r * 0.85;
            flame([F.at[0] + Math.cos(a) * rr, F.at[1] + 0.4, F.at[2] + Math.sin(a) * rr], [rnd() * 0.3, 1.6 + 1.0 * Math.random(), rnd() * 0.3], 0.55 + 0.35 * Math.random(), 0.9, 0.3, 0.8, 0.4, 0.9, 0.7, false, 1.9);
          }
          if (F.at[1] < 0.1 && Math.random() < dt * 4) dropFn?.(F.at[0] + rnd() * F.r, F.at[2] + rnd() * F.r, 0.03);
        }
      }

      // ---- bots
      const seen = new Set();
      for (const b of c.bots) {
        let d = drawn.get(b.id);
        if (!d) { d = makeBot(b); drawn.set(b.id, d); }
        seen.add(b.id);
        d.g.position.set(b.p[0], b.p[1], b.p[2]);
        const face = Math.atan2(body.p[0] - b.p[0], body.p[2] - b.p[2]);
        d.body.rotation.set(Math.sin(b.t * 1.7 + b.phase) * 0.08 - b.v[1] * 0.04, face, Math.sin(b.t * 1.1) * 0.06 - (b.v[0] * Math.cos(face) - b.v[2] * Math.sin(face)) * 0.03);
        if (b.mode === 'bound') { d.body.rotation.x += Math.sin(b.t * 29) * 0.14; d.body.rotation.z += Math.sin(b.t * 23 + 1) * 0.12; }   // it struggles in the binding
        else if (b.mode === 'flung' || b.mode === 'tumble') d.body.rotation.set(b.t * 9, face + b.t * 5, b.t * 7);                     // thrown, it spins
        d.fins.rotation.z = b.t * 2.4;
        const flash = b.hitT > 0 ? b.hitT / 0.16 : 0, ht = Math.min(1, b.heat || 0);
        heatCol(ht, C3); d.shellMat.emissive.setRGB(Math.max(flash, C3.r), Math.max(flash, C3.g), Math.max(flash * 0.95, C3.b));
        if (ht > 0.35 && b.mode !== 'rise') {
          d.lick = (d.lick || 0) + dt * ht * 14;
          for (; d.lick >= 1; d.lick--) flame([b.p[0] + rnd() * b.r * 0.9, b.p[1] + b.r * 0.6, b.p[2] + rnd() * b.r * 0.9], [rnd() * 0.3, 1.2 + Math.random(), rnd() * 0.3], 0.4, 0.55 * b.r, 0.1, 1, 0.3, 0.9, 0.6, true, 1.7);
        }
        d.hover.position.set(0, -b.r * 0.95, 0); d.hover.material.opacity = 0.6 + 0.4 * Math.sin(b.t * 13 + b.phase) ** 2;
        V3.set(Math.sin(face), 0, Math.cos(face)).multiplyScalar(b.r * 0.98); d.eyeGlow.position.copy(V3);
        d.bar.visible = b.hp < b.max && b.mode !== 'rise';
        if (d.bar.visible) { d.bar.position.set(0, b.r + 0.32, 0); d.bar.quaternion.copy(camera.quaternion); d.barU.uFill.value = Math.max(0, b.hp / b.max); d.bar.scale.set(0.9 + b.r, 1, 1); }
        // a low hover stirs the water under it
        d.drop -= dt;
        if (b.p[1] < 2.2 && d.drop <= 0 && b.mode === 'fight') { d.drop = 0.35; dropFn?.(b.p[0], b.p[2], 0.035 * (2.2 - b.p[1])); }
      }
      for (const [id, d] of drawn) if (!seen.has(id)) { unmake(d); drawn.delete(id); }
      // ---- debris: falling, then floating a moment and sinking away
      for (let i = debris.length - 1; i >= 0; i--) {
        const p = debris[i]; p.t += dt;
        if (!p.wet) {
          p.v[1] -= 9.81 * dt; p.m.position.x += p.v[0] * dt; p.m.position.y += p.v[1] * dt; p.m.position.z += p.v[2] * dt;
          p.m.rotation.x += p.spin[0] * dt; p.m.rotation.y += p.spin[1] * dt; p.m.rotation.z += p.spin[2] * dt;
          if (p.m.position.y < WATER) { p.wet = true; dropFn?.(p.m.position.x, p.m.position.z, 0.12); }
        } else p.m.position.y -= dt * 0.15;
        if (p.t > 3.5) { root.remove(p.m); debris.splice(i, 1); }
      }
      // ---- bolts
      let nb = 0;
      for (const x of c.bolts) {
        if (nb >= NB) break;
        const ember = x.kind === 'ember', col = x.owner === 'bot' ? levelCol(x.level) : ember ? F_BODY : PLASMA;
        if (ember) flame(x.p, [x.v[0] * 0.05, x.v[1] * 0.05, x.v[2] * 0.05], 0.22, 0.2, 0.05, 0.5, 0, 0.9);
        V3.set(x.v[0], x.v[1], x.v[2]); const s = V3.length() || 1; Q.setFromUnitVectors(Z, V3.multiplyScalar(1 / s));
        const arrow = x.kind === 'arrow';
        M.compose(V3.set(x.p[0], x.p[1], x.p[2]), Q, ember ? S.set(0.12, 0.12, 0.14) : arrow ? S.set(0.045, 0.045, 0.9) : S.set(0.08, 0.08, 0.48)); core.setMatrixAt(nb, M); core.setColorAt(nb, col);
        M.compose(V3, Q, ember ? S.set(0.36, 0.36, 0.42) : arrow ? S.set(0.16, 0.16, 1.35) : S.set(0.24, 0.24, 0.85)); halo.setMatrixAt(nb, M); halo.setColorAt(nb, col);
        nb++;
      }
      core.count = halo.count = nb;
      for (const m of [core, halo]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
      // ---- sparks
      for (let i = 0; i < NS; i++) {
        const s = sl[i];
        if (s.life > 0) { s.life -= dt; s.v[1] -= 6 * dt; s.p[0] += s.v[0] * dt; s.p[1] += s.v[1] * dt; s.p[2] += s.v[2] * dt; }
        const k = Math.max(0, s.life / s.max);
        sp.set(s.life > 0 ? s.p : [0, -99, 0], i * 3); sc.set([s.c[0] * k, s.c[1] * k, s.c[2] * k], i * 3);
      }
      sparkGeo.attributes.position.needsUpdate = true; sparkGeo.attributes.color.needsUpdate = true;
      // ---- flames
      let nf = 0;
      for (const f of fl) {
        if (f.life <= 0) continue;
        f.life -= dt; if (f.life <= 0) continue;
        const k = Math.exp(-f.drag * dt);
        f.v[0] *= k; f.v[1] = f.v[1] * k + f.up * dt; f.v[2] *= k;
        f.p[0] += f.v[0] * dt; f.p[1] += f.v[1] * dt; f.p[2] += f.v[2] * dt;
        const u = 1 - f.life / f.max;
        flameCol(u, f.hot, f.warm, C3);
        fPos.set(f.p, nf * 3); fSize[nf] = f.s0 + (f.s1 - f.s0) * u; fTall[nf] = f.tall;
        fCol[nf * 4] = C3.r; fCol[nf * 4 + 1] = C3.g; fCol[nf * 4 + 2] = C3.b; fCol[nf * 4 + 3] = f.a * Math.min(1, u * 8) * (1 - u) ** 1.2;
        nf++;
      }
      flGeo.instanceCount = nf;
      flGeo.attributes.iPos.needsUpdate = flGeo.attributes.iSize.needsUpdate = flGeo.attributes.iTall.needsUpdate = flGeo.attributes.iCol.needsUpdate = true;
      flames.visible = nf > 0;
      // ---- waves
      for (let i = waves.length - 1; i >= 0; i--) {
        const w = waves[i]; w.t += dt;
        const u = Math.min(1, w.t / 0.45); w.m.scale.setScalar(0.3 + w.radius * (1 - (1 - u) ** 3)); w.m.material.opacity = (1 - u) ** 1.5;
        if (u >= 1) { root.remove(w.m); w.m.material.dispose(); waves.splice(i, 1); }
      }
    },
    // the water's rings, from void.js (for the hover's stir and the debris falling in)
    setDrop(fn) { dropFn = fn; },
    shift(dx, dz) {
      for (const p of trailPts) { p[0] -= dx; p[2] -= dz; }
      for (const p of debris) { p.m.position.x -= dx; p.m.position.z -= dz; }
      for (const s of sl) { s.p[0] -= dx; s.p[2] -= dz; }
      for (const f of fl) { f.p[0] -= dx; f.p[2] -= dz; }
      for (const w of waves) { w.m.position.x -= dx; w.m.position.z -= dz; }
    },
    dispose() {
      scene.remove(root);
      for (const d of drawn.values()) unmake(d);
      for (const w of waves) w.m.material.dispose();
      for (const g of geos) g.dispose(); for (const m of mats) m.dispose(); tex.dispose();
    },
  };
}
