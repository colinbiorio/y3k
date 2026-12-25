// drones-art.js — THE SWARM, DRAWN (drones.js). Its stage is the one at home (../holo-stage.js): a small program that writes
// where every mote is into a texture, here with the game's own renderer. This draws them from it as lights in the air; once
// more as glints on the sea, which has no mirror of its own (the void has: void.js); and gives the land their colour.
import * as THREE from 'three';
import { createHoloStage, STAGE, guideUniforms } from '../holo-stage.js';
import { UNIT, createDrones } from './drones.js';

const WIDE = 160;                                       // texels a row, as the stage writes them
const HEAD = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D uP, uC, uE; uniform mat3 uFace; uniform vec3 uAt, uFrom, uTint; uniform float uUp, uPx, uLeast, uT, uDay;
varying vec3 vC; varying float vA;
float h(int n){ return fract(sin(float(n) * 12.9898) * 43758.5453); }
vec3 where(int id, out vec4 p, out vec4 c, out vec4 e, out float go){
  ivec2 at = ivec2(id % ${WIDE}, id / ${WIDE}); p = texelFetch(uP, at, 0); c = texelFetch(uC, at, 0); e = texelFetch(uE, at, 0);
  float a = h(id + 3), b = h(id + 7001), k = h(id + 14009);
  go = clamp(uUp * 1.7 - 0.7 * a, 0.0, 1.0); go = go * go * go * (go * (go * 6.0 - 15.0) + 10.0);
  // out of the body beside them: a turning column of light, and up
  float w = 6.2831853 * (b + go * 1.5) + uT * 0.4; vec3 low = uFrom + vec3(cos(w) * 0.32 * k, 0.15 + 1.6 * b, sin(w) * 0.32 * k);
  vec3 to = uAt + uFace * (p.xyz * ${(UNIT / STAGE).toFixed(4)});
  return mix(low, to, go) + vec3(cos(w), 0.0, sin(w)) * sin(3.14159 * go) * (3.0 + 9.0 * k);
}`;
const VERT = HEAD + /* glsl */`
void main(){
  vec4 p, c, e; float go; vec3 at = where(gl_VertexID, p, c, e, go); vec4 v = viewMatrix * vec4(at, 1.0);
  float px = uPx * mix(0.03, 0.8, go) * mix(1.0, p.w, go) / max(0.5, -v.z), least = uLeast; vA = mix(0.7, e.y, go) * min(1.0, px * px / (least * least));
  vC = mix(uTint, c.rgb, c.a * go) * mix(0.9, e.x, go);
  gl_PointSize = clamp(px, least, 14.0 * least) * 2.2; gl_Position = projectionMatrix * v; if (vA < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
// A light seen in moving water is not one light but many, each off a wave that happens to lean the right way: so every mote is
// given one such wave, somewhere on the way from under it to the person's feet, and it comes and goes.
const GLINT = HEAD + /* glsl */`
void main(){
  vec4 p, c, e; float go; int id = gl_VertexID; vec3 at = where(id, p, c, e, go); vec2 off = at.xz - cameraPosition.xz; float l = max(1.0, length(off)), up = cameraPosition.y;
  float turn = uT * (0.35 + 0.5 * h(id + 91)) + 9.0 * h(id + 17), a = h(id + int(floor(turn)) * 131), on = sin(3.14159 * fract(turn));
  float down = atan(at.y, l) * mix(0.06, 1.15, a * a), far = up / tan(down), side = (h(id + int(floor(turn)) * 577) - 0.5) * 0.12;
  vec2 d = off / l; d = vec2(d.x - d.y * side, d.y + d.x * side); vec3 hit = vec3(cameraPosition.x + d.x * far, 0.12 + 0.0015 * far, cameraPosition.z + d.y * far);
  vec4 v = viewMatrix * vec4(hit, 1.0); float px = uPx * 0.16 * (0.5 + 0.5 * p.w) / max(0.5, -v.z), least = uLeast * 0.8;
  float f = 0.05 + 0.95 * pow(1.0 - sin(down), 5.0); vA = up < 0.3 ? 0.0 : e.y * go * on * on * f * 0.55;
  vC = mix(uTint, c.rgb, c.a) * e.x; gl_PointSize = clamp(px, least, 5.0 * least) * 2.2; gl_Position = projectionMatrix * v; if (vA < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
const FRAG = /* glsl */`
precision highp float; uniform float uDay; varying vec3 vC; varying float vA;
void main(){
  float d = length(gl_PointCoord - 0.5) * 2.0, core = exp(-d * d * 11.0), wide = exp(-d * d * 3.2) * (1.0 - d); if (d > 1.0) discard;
  // in the dark it is light, and where two meet the brighter is seen: added up, a whale of them was a white blot. By day it is colour, over what is there
  vec3 night = vC * (core * 0.95 + max(0.0, wide) * 0.4) + vec3(0.12) * core * core * max(vC.r, max(vC.g, vC.b)); float cover = min(1.0, core * 1.8) * vA;
  gl_FragColor = uDay < 0.5 ? vec4(night * vA, 0.0) : vec4(min(vC, vec3(1.0)) * 0.9 * cover, cover);
}`;

export function createDronesArt({ renderer, lite = false, letters, senses = () => null, hears = () => null, held = () => false }) {
  const count = lite ? 13000 : 24000, rows = Math.ceil(count / WIDE), drones = createDrones(), guide = guideUniforms(), one = new THREE.Object3D(), camera = new THREE.PerspectiveCamera();
  // its body, as the stage asks for it: a ball of motes
  const home = new Float32Array(WIDE * rows * 4), g = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) { const y = 1 - 2 * i / (count - 1), r = Math.sqrt(Math.max(0, 1 - y * y)); home.set([5 * STAGE * r * Math.cos(g * i), 5 * STAGE * y, 5 * STAGE * r * Math.sin(g * i), 1], i * 4); }
  const ball = new THREE.DataTexture(home, WIDE, rows, THREE.RGBAFormat, THREE.FloatType); ball.minFilter = ball.magFilter = THREE.NearestFilter; ball.needsUpdate = true;
  const compile = (scene, target) => {
    const was = renderer.getRenderTarget(); let p = null;
    try { renderer.setRenderTarget(target); if (renderer.extensions.get('KHR_parallel_shader_compile')) p = renderer.compileAsync(scene, camera, scene); else { renderer.compile(scene, camera, scene); p = new Promise((r) => { setTimeout(r, 0); }); } } catch (e) { console.warn('[sky]', e?.message || e); } finally { renderer.setRenderTarget(was); }
    return Promise.resolve(p).catch(() => {});
  };
  let aim = null;                                       // where on it they reach, in its own numbers
  const stage = createHoloStage({ renderer, count, uniforms: guide, rig: one, letters, held, hears, where: () => ball, build: compile, able: () => !!renderer.extensions.get('EXT_color_buffer_float') || !!renderer.extensions.get('EXT_color_buffer_half_float'),
    senses: () => ({ ...senses(), near: aim ? 1 : 0, ...(aim ? { nx: aim[0], ny: aim[1] } : {}) }) });

  const U = { uP: guide.uGuideP, uC: guide.uGuideC, uE: guide.uGuideE, uFace: { value: new THREE.Matrix3() }, uAt: { value: new THREE.Vector3() }, uFrom: { value: new THREE.Vector3() }, uTint: { value: new THREE.Color(0.8, 0.88, 1) }, uUp: { value: 0 }, uPx: { value: 1 }, uLeast: { value: 1.5 }, uT: { value: 0 }, uDay: { value: 0 } };
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const cloud = (vertexShader, order) => { const m = new THREE.ShaderMaterial({ uniforms: U, vertexShader, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, fog: false }); const p = new THREE.Points(geo, m); p.frustumCulled = false; p.renderOrder = order; p.userData.isleShadow = false; p.visible = false; return p; };
  const motes = cloud(VERT, 30), glints = cloud(GLINT, 29), m4 = new THREE.Matrix4(), size = new THREE.Vector2(), was = { c: new THREE.Color(), i: 0, on: null };
  let seen = 0, now = null, ready = false;
  // Made before it is wanted: a program made at its first use held the whole game for over a second. And made for the scene it
  // is drawn in: how many lights and what fog are there is part of a program, so one made for an empty scene was made again, in
  // the middle of the first picture, half a second long.
  let drawn = null; stage.canvas = renderer.domElement; stage.eachFrame = (fn) => { drawn = fn || null; };      // for a video of it (holo-again.js)
  const make = (scene, eye) => { const s = new THREE.Scene(); s.add(motes, glints); motes.visible = glints.visible = true; let p = null; try { p = renderer.extensions.get('KHR_parallel_shader_compile') ? renderer.compileAsync(s, eye, scene) : renderer.compile(s, eye, scene); } catch (e) { console.warn('[sky]', e); } motes.visible = glints.visible = false; Promise.resolve(p).catch(() => {}).then(() => { ready = true; }); };
  let making = false;
  return {
    stage, drones,
    /** The picture is whole, and still there to be copied. */
    drawn() { drawn?.(); },
    /** `scene`: the world's; `sea`: it has one, and no mirror; `day`: 0 at night to 1; `tint`: its body's own colour */
    update(dt, { scene, camera: eye, on = true, at, look, from, high, sea = false, day = 0, tint = null, reach = false, aimed = null }) {
      const busy = on && stage.on && !stage.leaving;
      drones.step(dt, { on: busy, at, eye: look, from, high }); aim = reach && aimed ? drones.touch(...aimed) : null;
      if (dt > 0) stage.step(dt);
      if (!making) { making = true; make(scene, eye); }
      if (motes.parent !== scene) { scene.add(motes); scene.add(glints); }
      motes.visible = ready && !!drones.p && !!U.uP.value; glints.visible = motes.visible && sea && day < 0.5;
      if (busy && (seen -= dt) <= 0) { seen = 0.12; now = stage.glimpse?.() || null; }
      drones.light(busy ? now : null, dt); const [side, up] = drones.carry(busy ? now?.mid : null, dt);
      if (!motes.visible) return;
      for (const o of [motes, glints]) o.material.blendEquation = day < 0.5 ? THREE.MaxEquation : THREE.AddEquation;
      renderer.getDrawingBufferSize(size);
      U.uFace.value.setFromMatrix4(m4.makeRotationY(drones.yaw)); U.uAt.value.set(drones.p[0] + side * Math.cos(drones.yaw), drones.p[1] + up, drones.p[2] - side * Math.sin(drones.yaw)); U.uFrom.value.set(...drones.from); U.uUp.value = drones.up; U.uT.value += dt; U.uDay.value = day;
      U.uPx.value = size.y / (2 * Math.tan(eye.fov * Math.PI / 360)); U.uLeast.value = Math.max(1, renderer.getPixelRatio()) * 0.9; if (tint) U.uTint.value.set(tint);
    },
    /** Its light on the land: the sky's own light, with its colour in it, for this one picture; `unlight` puts it back. No light
     *  is added to the scene: another light would have every material made again. */
    light(scene, night) {
      was.on = null; const [r, g, b] = drones.lit, much = Math.max(r, g, b); if (much < 0.004) return;
      const f = scene.children.find((o) => o.isHemisphereLight), k = scene.children.find((o) => o.isDirectionalLight); if (!f) return;
      was.on = f; was.c.copy(f.color); was.i = f.intensity;
      const by = night * Math.max(0.25, f.intensity * 1.1, (k?.intensity || 0) * 0.35), i = f.intensity + by * much;
      f.color.setRGB((was.c.r * was.i + r * by) / i, (was.c.g * was.i + g * by) / i, (was.c.b * was.i + b * by) / i); f.intensity = i;
    },
    unlight() { if (was.on) { was.on.color.copy(was.c); was.on.intensity = was.i; was.on = null; } },
    get up() { return drones.up; }, hide() { motes.visible = glints.visible = false; },
    dispose() { motes.removeFromParent(); glints.removeFromParent(); geo.dispose(); motes.material.dispose(); glints.material.dispose(); ball.dispose(); stage.film?.free?.(); },
  };
}
