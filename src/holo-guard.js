// The last word on flashing (flash-watch.mjs says why, and decides), on the graphics card. Two very small programs: one adds
// up the light of a twelfth of the motes in forty-eight squares, which come back a picture or two later without holding
// anything up; the other, only while it is needed, eases every mote toward where it is, how bright and what colour.
import * as THREE from 'three';
import { ACROSS_N, SQUARES_N, UP_N, createFlashWatch } from './flash-watch.mjs';

const EACH = 12, SLOW_S = 1;               // one mote in this many is measured · how slow slowed is: five flashes a second of full light become less than a tenth
const METER = (wide, stage) => /* glsl */`
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D uP, uC, uE; uniform mat3 uIn; uniform float uSeat, uAspect, uEach; out vec2 vL;
void main(){
  int id = gl_VertexID * ${EACH}; ivec2 at = ivec2(id % ${wide}, id / ${wide}); vec4 p = texelFetch(uP, at, 0); vec3 c = texelFetch(uC, at, 0).rgb; vec2 e = texelFetch(uE, at, 0).xy;
  vec3 v = uIn * p.xyz / ${stage.toFixed(6)}; float away = uSeat - v.z; gl_PointSize = 1.0; vL = vec2(0.0); gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  if (away < 0.5) return;
  // how much of a square one mote covers, as body.js sizes it (a mote is 1.8 of its points wide, soft at the edge), and more than half as much again for its glow, as the canvas itself was measured
  float big = 0.05 * p.w / (uSeat * away * ${(stage * stage).toFixed(6)}), much = 1.1 * big * big * ${SQUARES_N}.0 / uAspect * uEach * min(e.x, 2.0) * e.y;
  vL = much * vec2(dot(c, vec3(0.2126, 0.7152, 0.0722)), max(0.0, c.r - c.g - c.b));
  gl_Position = vec4(v.x / (away * 0.41421 * uAspect), v.y / (away * 0.41421), 0.0, 1.0);
}`;
const ADD = /* glsl */`precision highp float; in vec2 vL; out vec4 o; void main(){ o = vec4(vL, 0.0, 1.0); }`;
const EASE_V = /* glsl */`void main(){ gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0); }`;
const EASE_F = /* glsl */`
precision highp float; precision highp sampler2D; uniform sampler2D uP, uC, uE, uP0, uC0, uE0; uniform float uK;
layout(location = 0) out highp vec4 oP; layout(location = 1) out highp vec4 oC; layout(location = 2) out highp vec4 oE;
void main(){ ivec2 at = ivec2(gl_FragCoord.xy); oP = mix(texelFetch(uP0, at, 0), texelFetch(uP, at, 0), uK); oC = mix(texelFetch(uC0, at, 0), texelFetch(uC, at, 0), uK); oE = mix(texelFetch(uE0, at, 0), texelFetch(uE, at, 0), uK); }`;

export function createHoloGuard({ renderer, count, wide, rows, stage, build }) {
  const cam = new THREE.Camera(), points = (n) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); return g; };
  const make = (vertexShader, fragmentShader, uniforms, thing, more = {}) => { const mat = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, blending: THREE.NoBlending, ...more }), o = thing(mat), scene = new THREE.Scene(); o.frustumCulled = false; scene.add(o); return { scene, u: uniforms }; };
  const tex = (...names) => Object.fromEntries(names.map((n) => [n, { value: null }])), many = Math.floor(count / EACH);
  const meter = make(METER(wide, stage), ADD, { ...tex('uP', 'uC', 'uE'), uIn: { value: new THREE.Matrix3() }, uSeat: { value: 1 }, uAspect: { value: 1 }, uEach: { value: count / many } }, (m) => new THREE.Points(points(many), m), { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
  const ease = make(EASE_V, EASE_F, { ...tex('uP', 'uC', 'uE', 'uP0', 'uC0', 'uE0'), uK: { value: 1 } }, (m) => new THREE.Mesh(points(3), m));
  const small = new THREE.WebGLRenderTarget(ACROSS_N, UP_N, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false });
  // in whole numbers' own precision where the card can: half of it, eased a sixtieth at a time, stops short of where it is going
  const slow = () => new THREE.WebGLMultipleRenderTargets(wide, rows, 3, { type: renderer.extensions.get('EXT_color_buffer_float') ? THREE.FloatType : THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false });
  const watch = createFlashWatch(), gl = renderer.getContext(), px = new Float32Array(SQUARES_N * 4), away = [], spare = [];
  let two = null, much = 0, fresh = true, t = 0, ready = null, able = false, age = 0;
  const onto = (to, scene, wipe) => { const was = renderer.getRenderTarget(), clear = renderer.autoClear, c = wipe && renderer.getClearColor(new THREE.Color()), a = wipe && renderer.getClearAlpha(); renderer.autoClear = false; renderer.setRenderTarget(to); try { if (wipe) { renderer.setClearColor(0, 0); renderer.clear(true, false, false); } renderer.render(scene, cam); } finally { if (wipe) renderer.setClearColor(c, a); renderer.setRenderTarget(was); renderer.autoClear = clear; } };
  // It is asked for now and taken when it is there, a picture or two later: waiting for the card would hold up every picture.
  function ask() {
    if (away.length > 3 || !gl.fenceSync) return;
    const buf = spare.pop() || gl.createBuffer(), was = renderer.getRenderTarget();
    renderer.setRenderTarget(small); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf); gl.bufferData(gl.PIXEL_PACK_BUFFER, px.byteLength, gl.STREAM_READ); gl.readPixels(0, 0, ACROSS_N, UP_N, gl.RGBA, gl.FLOAT, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); renderer.setRenderTarget(was);
    away.push({ buf, t, age, sync: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) }); gl.flush();
  }
  function take() {
    while (away.length) {
      const o = away[0], s = gl.clientWaitSync(o.sync, 0, 0); if (s === gl.TIMEOUT_EXPIRED) return;
      away.shift(); gl.deleteSync(o.sync); spare.push(o.buf); if (s === gl.WAIT_FAILED || o.age !== age) continue;
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, o.buf); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, px); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); watch.feed(px, o.t);
    }
  }
  return {
    /** Both programs, made before they are wanted. */
    warm() { return (ready ||= (async () => { two = [slow(), slow()]; await build(meter.scene, small); await build(ease.scene, two[0]); able = true; })().catch((e) => console.warn('[guard]', e?.message))); },
    /** Something else has come on, or it was sent to another moment. */
    again() { age += 1; watch.again(); }, off() { age += 1; watch.off(); much = 0; fresh = true; },
    /** How far it is being slowed, 0 to 1; and what was last seen in the squares. */
    get slowing() { return much; }, get squares() { return px; },
    /** Once a picture, with what was just written of every mote. → the three textures the body is to read. */
    step(dt, made, { turn, seat, aspect }) {
      if (!able) return made;
      t += dt; take();
      const u = meter.u; [u.uP.value, u.uC.value, u.uE.value] = made; u.uIn.value.copy(turn); u.uSeat.value = seat; u.uAspect.value = aspect; onto(small, meter.scene, true); ask();
      much = watch.on ? 1 : Math.max(0, much - dt / 1.5);
      if (!much) { fresh = true; return made; }
      const e = ease.u; [e.uP.value, e.uC.value, e.uE.value] = made; [e.uP0.value, e.uC0.value, e.uE0.value] = two[0].texture;
      e.uK.value = fresh ? 1 : 1 - Math.exp(-dt / (SLOW_S * much * much + 0.001)); fresh = false; onto(two[1], ease.scene); two.reverse();
      return two[0].texture;
    },
  };
}
