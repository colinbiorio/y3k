// CARRY: a change of form is travelled, never cut.
//
// The body is a pure formula: every mote's place is f(index, form, time), worked
// out fresh each frame. That is why twelve tokens can hold 24,000 points for
// ever, and it is also why a change of form used to be a jump: heart to ring
// moved every mote in one frame, because nothing remembered where it had been.
//
// Giving each mote a simulated place and speed would fix that, at the price of a
// physics pass every frame for ever. This does it with memory only at the moment
// of change. When a new form is asked for:
//
//   1. HOLD. One pass writes where every mote IS (carry and all) and how fast it
//      is going into a small texture, one texel a mote.
//   2. TURN. The new form is worked out, and what is kept is the DIFFERENCE
//      between where the mote was and where it now wants to be.
//
// From then on place = new form + that difference, and the difference fades on a
// critically damped spring's exact solution. At the first instant the sum is the
// old place to the last decimal, whatever was asked for and whenever, so there is
// no frame to cut on; a change in the middle of a change carries its speed over
// too. The mood, the voice and the breath live in the formula, so they stay
// instant while the body stays heavy. When it has faded the cost is one compare.
//
// Games call this inertialization. Here it is only how a body moves.

import * as THREE from 'three';

const WIDE = 160;                 // texels a row; must match carryTexel below
const DONE = 12;                  // in units of the slowest mote's own time: the rest is under a tenth of a pixel

// Shared by the dots, the web and the memory edges. gl_VertexID names the mote,
// so no geometry has to carry an index for it.
export const CARRY_GLSL = /* glsl */`
uniform highp sampler2D uCarryP;       // xyz how far from its place, w its own pace
uniform highp sampler2D uCarryV;       // xyz how fast, w the size it had
uniform highp sampler2D uCarryC;       // the colour words' difference: hue (turns), sat, bright, dim
uniform float uCarryT;                 // seconds since the change; below 0, nothing is being carried
uniform float uCarryW;                 // the pace: 1/seconds
ivec2 carryTexel(){ return ivec2(gl_VertexID % ${WIDE}, gl_VertexID / ${WIDE}); }
// The spring's closed form, exact at any frame rate. The sideways term bends the
// road, so opposite sides of a body go round each other rather than all through
// the middle; it is zero, and still, at both ends.
vec3 carryOff(vec4 p, vec3 v, vec3 dir, out vec3 vel){
  float w = uCarryW * p.w, x = w * uCarryT, e = exp(-x);
  vec3 c = v + w * p.xyz;
  vec3 side = cross(p.xyz, dir) * 0.32;
  vel = (v - w * c * uCarryT) * e + side * (w * x * (2.0 - x) * e);
  return (p.xyz + c * uCarryT) * e + side * (x * x * e);
}
float carryFade(float pw){ float x = uCarryW * pw * uCarryT; return (1.0 + x) * exp(-x); }
#ifdef CARRY_OUT
uniform int uCarryMode;                // 0 hold: where it is. 1 turn: how far that is from where it now wants to be
uniform vec3 uCarryFrom;               // the change crosses the body from this side, like a wave over a wall
uniform vec2 uCarrySize;
varying vec4 vCP, vCV, vCC;
void carryOut(vec3 pos, vec4 tint, float size, vec3 dir){
  ivec2 at = carryTexel();
  gl_PointSize = 1.0;
  gl_Position = vec4((vec2(at) + 0.5) / uCarrySize * 2.0 - 1.0, 0.0, 1.0);
  vec4 p = texelFetch(uCarryP, at, 0), v = texelFetch(uCarryV, at, 0), c = texelFetch(uCarryC, at, 0);
  if (uCarryMode == 0) {
    vec3 vel = vec3(0.0); float f = 0.0;
    if (uCarryT >= 0.0) { pos += carryOff(p, v.xyz, dir, vel); f = carryFade(p.w); }
    vCP = vec4(pos, 1.0); vCV = vec4(vel, size + (f > 0.0 ? v.w * f : 0.0)); vCC = tint + (f > 0.0 ? c * f : vec4(0.0));
  } else {
    float near = dot(p.xyz, uCarryFrom) / max(length(p.xyz), 1e-3);
    vCP = vec4(p.xyz - pos, 1.0 + 0.34 * near);
    vCV = vec4(v.xyz, v.w - size);
    vCC = c - tint; vCC.x -= floor(vCC.x + 0.5);   // the short way round the wheel
  }
}
#endif
`;

const OUT_FRAG = /* glsl */`
precision highp float;
layout(location = 0) out highp vec4 oP;
layout(location = 1) out highp vec4 oV;
layout(location = 2) out highp vec4 oC;
varying vec4 vCP, vCV, vCC;
void main(){ oP = vCP; oV = vCV; oC = vCC; }`;

/** The seconds a change takes, as a pace. morphK is the eased keys' per-frame rate at 60 Hz (see MORPH in body.js):
 *  the same rate gives 95% of the way in the same time the mood takes, so the whole body arrives together. */
export const paceOf = (k) => 1.58 * -60 * Math.log(1 - Math.min(0.9, Math.max(1e-4, k)));

export function createCarry({ renderer, layers }) {
  const gl = renderer.getContext();
  const able = renderer.capabilities.isWebGL2
    && !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  const scene = new THREE.Scene(), cam = new THREE.Camera();
  const from = new THREE.Vector3(0, 1, 0);
  const uMode = { value: 0 }, uFrom = { value: from }, uW = { value: 4 };
  let t = -1, held = false, ready = false, broken = !able;

  // Each layer names its points, its shader and its uniforms, which are taken BY REFERENCE: what the picture sees, the
  // pass sees.
  const made = layers.map((l) => {
    const n = l.count, rows = Math.max(1, Math.ceil(n / WIDE));
    const target = () => {
      const rt = new THREE.WebGLMultipleRenderTargets(WIDE, rows, 3, {
        type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
        depthBuffer: false, stencilBuffer: false, generateMipmaps: false,
      });
      return rt;
    };
    const u = l.uniforms;
    u.uCarryT.value = -1;
    const mat = new THREE.ShaderMaterial({
      uniforms: Object.assign({}, u, { uCarryMode: uMode, uCarryFrom: uFrom, uCarrySize: { value: new THREE.Vector2(WIDE, rows) },
        uCarryP: { value: null }, uCarryV: { value: null }, uCarryC: { value: null } }),
      vertexShader: l.vertexShader, fragmentShader: OUT_FRAG, defines: { CARRY_OUT: 1 }, glslVersion: THREE.GLSL3,
      depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    });
    const pts = new THREE.Points(l.geometry, mat);
    pts.frustumCulled = false;
    scene.add(pts);
    return { u, mat, now: able ? target() : null, hold: able ? target() : null };
  });

  const bind = (u, rt) => { u.uCarryP.value = rt.texture[0]; u.uCarryV.value = rt.texture[1]; u.uCarryC.value = rt.texture[2]; };
  function pass(mode, only = -1) {
    const was = renderer.getRenderTarget(), clear = renderer.autoClear;
    uMode.value = mode;
    renderer.autoClear = false;
    try {
      for (let i = 0; i < made.length; i++) {
        if (only >= 0 && i !== only) continue;
        const m = made[i];
        for (let j = 0; j < scene.children.length; j++) scene.children[j].visible = j === i;
        bind(m.mat.uniforms, mode === 0 ? m.now : m.hold);
        renderer.setRenderTarget(mode === 0 ? m.hold : m.now);
        renderer.render(scene, cam);
      }
    } finally {
      for (const c of scene.children) c.visible = true;
      renderer.setRenderTarget(was);
      renderer.autoClear = clear;
    }
  }
  const setT = (v) => { t = v; for (const m of made) m.u.uCarryT.value = m.off ? -1 : v; };
  for (const m of made) if (able) bind(m.u, m.now);

  return {
    scene, cam,
    get target() { return made[0].now; },
    get able() { return !broken; },
    /** Its programs are built: until then a change arrives the old way, through the mix. */
    arm() {
      if (broken) return;
      const was = renderer.getRenderTarget();
      renderer.setRenderTarget(made[0].now);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) broken = true;   // a driver that says it can and cannot
      renderer.setRenderTarget(was);
      ready = !broken;
    },
    /** Before a change is written: remember where every mote is. True when the change will be carried. */
    hold() {
      if (!ready) return false;
      if (!held) { pass(0); held = true; }     // twice in one frame: the first remembered is what was on screen
      return true;
    },
    /** Once a frame, after every uniform is this frame's own. pace is 1/seconds (see paceOf). */
    step(dt, pace) {
      if (held) {
        held = false;
        const a = Math.random() * 6.2831853, y = Math.random() * 1.6 - 0.8, r = Math.sqrt(1 - y * y);
        from.set(Math.cos(a) * r, y, Math.sin(a) * r);
        pass(1);
        uW.value = pace;
        for (const m of made) { m.u.uCarryW.value = pace; m.off = false; }
        setT(dt);
      } else if (t >= 0) setT(t + dt > DONE / (0.66 * uW.value) ? -1 : t + dt);
    },
    /** A layer whose points were laid again has nothing to carry them from. */
    drop(i) { made[i].off = true; made[i].u.uCarryT.value = -1; },
    moving: () => held || t >= 0,
    /** The same, as a texture on the card: what a movement or a hologram that begins from the body reads (holo-stage.js). */
    where() {
      if (!ready) return null;
      if (!held) pass(0, 0);
      return made[0].hold.texture[0];
    },
    /** Where every mote of the first layer is right now, xyz_ each: for the continuity check (scripts/continuity-check.mjs). */
    read() {
      if (!ready) return null;
      if (!held) pass(0);
      const m = made[0], w = WIDE, h = m.hold.height, out = new Float32Array(w * h * 4), was = renderer.getRenderTarget();
      renderer.setRenderTarget(m.hold);
      gl.readBuffer(gl.COLOR_ATTACHMENT0);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, out);
      renderer.setRenderTarget(was);
      return out;
    },
  };
}

/** The uniforms a material needs to be carried. Its own T and W, so one layer can be let go alone. */
export const carryUniforms = () => ({
  uCarryP: { value: null }, uCarryV: { value: null }, uCarryC: { value: null }, uCarryT: { value: -1 }, uCarryW: { value: 4 },
});
