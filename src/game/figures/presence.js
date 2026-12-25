// presence.js — A BODY MADE OF LIGHT, as fine as the ones made of skin: the same person the others are (./flesh-read.js), with
// a face, lids and fingers, and nothing in it but light. The kind called light wears it (../bodies/light.js), and so does the
// person's own AI where it walks beside them (../beside-art.js). Colin, 25 Dec 2026: the characters much finer, "creative and
// artistic", with Y3K in mind.
//
// It is most there in its face and hands and round its heart. Below the waist it goes over into a robe of itself, which thins
// to threads and goes out before the ground: it has never needed to stand. The threads run the length of it, and light goes up them.
//
// It is drawn twice: first only how far off it is, then its light. So the near side of it is what is seen, a face and not
// the back of a head through a face; what stands behind it in the world still shows through.
import * as THREE from 'three';
import { shapeOf, normalsOf, smoothed, ss, BONES } from './flesh-read.js';
import { createBones, geometryOf } from './bones.js';

const S = 0.92;                                    // so much smaller than it was measured: as high as the others stand
export const AT = { shoulder: [0.171, 0.46, 0.014], head: [0, 0.624, 0.022], eye: 0.697 };       // over its hips
const VERT = `attribute vec4 aRest; varying vec3 vN; varying vec3 vW; varying vec4 vQ;
#include <common>
#include <skinning_pars_vertex>
void main() {
  vec3 objectNormal = normal; vec3 transformed = position; vQ = aRest;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.0); vW = w.xyz; vN = mat3(modelMatrix) * objectNormal; gl_Position = projectionMatrix * viewMatrix * w;
}`;
// how much of it is there at a height of the resting body (metres); its arms are all there (vQ.w)
const THERE = 'float there(float y) { return smoothstep(0.96, 1.12, y); }';
const FRAG = `uniform vec3 inner; uniform vec3 rim; uniform float gain; uniform float sweep; uniform float foot; uniform float uT; uniform float uBeat; uniform vec3 uHeart; uniform float uGhost;
varying vec3 vN; varying vec3 vW; varying vec4 vQ;
${THERE}
void main() {
  vec3 vR = vQ.xyz;
  vec3 n = normalize(vN), v = normalize(cameraPosition - vW); float f = pow(1.0 - max(0.0, dot(n, v)), 1.7), on = there(vR.y);
  float head = smoothstep(1.56, 1.66, vR.y), hand = smoothstep(0.2, 0.9, vQ.w) * smoothstep(1.02, 0.92, vR.y); on = max(on, vQ.w);
  // it is lit from inside, and a little more from above: what turns down or away is the deeper colour
  float up = 0.5 + 0.5 * dot(n, normalize(vec3(0.0, 0.85, 0.0) + 0.5 * v));
  vec3 c = mix(rim, inner, smoothstep(0.25, 0.95, up) * (1.0 - 0.55 * f)); c += 0.10 * f * cos(6.2832 * (1.3 * f + 0.9 * vW.y + vec3(0.0, 0.33, 0.67)));
  // the threads it is made of, and the light that goes up them
  float k = vR.x * 74.0 + vR.z * 5.0 + 0.9 * sin(vR.y * 8.0 + vR.z * 18.0) + 1.4 * sin(vR.y * 3.1 + 1.0), id = floor(k), w = fwidth(k), l = 1.0 - smoothstep(0.02, 0.07 + 1.3 * w, abs(fract(k) - 0.5)); l *= 1.0 - smoothstep(0.35, 0.8, w);
  float h = fract(sin(id * 91.7) * 4375.5), run = pow(0.5 + 0.5 * sin(vR.y * 5.0 - uT * (1.1 + 0.8 * h) + 6.2832 * h), 4.0), th = l * (0.28 + 0.95 * run) * (1.0 - head) * (1.0 - 0.6 * hand) * max(hand, smoothstep(0.96, 1.12, vR.y + 0.05 * h));
  float heart = exp(-dot(vR - uHeart, vR - uHeart) / 0.012) * (0.75 + 0.25 * uBeat);
  float body = mix(0.36, 0.7, max(head, 0.8 * hand)), a = (body + (0.96 - body) * f) * on * gain;
  float band = sweep < 0.0 ? 0.0 : exp(-pow((vW.y - foot - 2.0 * sweep) / 0.09, 2.0));
  a = max(a, 0.0) + 0.6 * th * (0.35 + 0.65 * on) + 0.34 * band * on + 0.3 * heart;
  c = mix(c, inner, clamp(0.75 * heart + 0.5 * band + 0.6 * run * l * (1.0 - head), 0.0, 1.0));
  gl_FragColor = vec4(c, clamp(a, 0.0, 1.0) * uGhost);
  #include <colorspace_fragment>
}`;
const HIDE = `varying vec3 vN; varying vec3 vW; varying vec4 vQ; ${THERE} void main() { if (max(vQ.w, there(vQ.y)) < 0.02 + 0.96 * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))))) discard; gl_FragColor = vec4(1.0); }`;
// an eye of it: pale, with a ring in it, and light where another eye is dark
const EYE = `uniform vec3 inner; uniform vec3 rim; uniform vec2 uGaze; varying vec3 vP; varying vec3 vN; varying vec3 vW;
void main() {
  vec3 p = normalize(vP), g = normalize(vec3(uGaze.x, uGaze.y, 1.0)); float a = acos(clamp(dot(p, g), -1.0, 1.0)), w = fwidth(a) + 0.01;
  float ring = smoothstep(0.50 + w, 0.50, a) * smoothstep(0.24 - w, 0.24, a), core = smoothstep(0.20 + w, 0.20 - w, a), edge = smoothstep(0.50 - w, 0.50, a) * smoothstep(0.60, 0.50, a);
  vec3 c = mix(mix(inner, vec3(1.0), 0.75), rim * 0.62, max(ring * (0.55 + 0.45 * sin(atan(p.y - g.y, p.x - g.x) * 24.0) * 0.4), edge)); c = mix(c, vec3(1.0), core);
  gl_FragColor = vec4(c, 0.96);
  #include <colorspace_fragment>
}`;
const EVERT = 'varying vec3 vP; varying vec3 vN; varying vec3 vW; void main() { vP = position; vN = normal; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const node = (parent, at) => { const o = new THREE.Group(); o.position.set(...at); parent.add(o); return o; };

let shape = null;                                  // one person, whoever wears them: cut once
function cut() {
  if (shape) return shape;
  // neither a man nor a woman, and of every people a little; a calm face, long and open
  const s = shapeOf({ man: 0.8, south: 0.3, east: 0.35, limb: 0.92, wide: 0.97, deep: 0.94, cheek: 1.0, jaw: -0.7, eyes: 1.6, nose: 0.2, brow: -0.9, smile: 2.7, lips: -0.6 }), b = s.body;
  // the trunk of it is one long smooth thing, as a robe or a river stone is
  const trunk = new Float32Array(b.n); for (let v = 0; v < b.n; v++) for (let j = 0; j < 4; j++) if (/^(pelvis|spine|chest|thigh|clav)/.test(BONES[b.bi[4 * v + j]][0])) trunk[v] += b.bw[4 * v + j];
  // (and it is even in front: no more than an oval's depth at any height)
  const oval = (times) => { for (let v = 0; v < b.n; v++) { const o = 3 * v, x = b.pos[o], y = b.pos[o + 1], k = trunk[v] * ss(0.95, 1.05, y) * ss(1.5, 1.42, y); if (k <= 0 || b.pos[o + 2] < 0) continue; const z = (0.088 + 0.012 * Math.sin(Math.PI * ss(1.05, 1.45, y))) * Math.sqrt(Math.max(0.05, 1 - (x / 0.185) ** 2)); b.pos[o + 2] += k * (Math.min(b.pos[o + 2], z) - b.pos[o + 2]); } b.pos = smoothed(b, times, (v) => 1 - ss(0.5, 0.95, trunk[v]) * ss(1.5, 1.4, b.pos[3 * v + 1])); };
  oval(30); oval(30); oval(20);
  b.pos = smoothed(b, 20, (v) => 1 - ss(0.5, 0.95, trunk[v]) * ss(1.5, 1.4, b.pos[3 * v + 1]));
  s.rest = new Float32Array(4 * b.n); for (let v = 0; v < b.n; v++) { for (let c = 0; c < 3; c++) s.rest[4 * v + c] = b.pos[3 * v + c]; for (let j = 0; j < 4; j++) if (/^(arm|fore|turn|hand|f\d)/.test(BONES[b.bi[4 * v + j]][0]) && !/^foot/.test(BONES[b.bi[4 * v + j]][0])) s.rest[4 * v + 3] += b.bw[4 * v + j]; }
  for (const P of [b.pos, ...s.J, ...s.eyes]) for (let i = 0; i < P.length; i++) P[i] *= S;
  // the inside of its mouth is no part of it: a self it leaves behind is seen through
  s.seen = Array.from({ length: b.quads.length / 4 }, (_, f) => { let n = 0; for (let c = 0; c < 4; c++) { const v = b.quads[4 * f + c]; if (b.shut[v] < 0.12 && s.rest[4 * v + 1] > 1.55) n++; } return n < 4; });
  s.nor = normalsOf(b); return (shape = s);
}

// `form`: the bone its hips are at. Answers its joints ({ head, arms: [{ sd, sh, el, hd }], legs: [{ sd, hip, knee, ankle }] }),
// its light's numbers (`U`), and `step(dt, { speak, tender })`: what it does by itself
export function createPresence(form, K, { inner, rim, seed = 1 }) {
  const s = cut(), at = s.at, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], rest = node(form, [0, -0.96 * S, 0]);
  const hips = node(rest, [0, 0.96, 0]), sp = [0, at('spine')[1], 0], torso = node(rest, sp), head = node(torso, sub(at('head'), sp));
  const arms = ['L', 'R'].map((q, i) => { const sh = node(torso, sub(at('arm' + q), sp)), el = node(sh, sub(at('fore' + q), at('arm' + q))); return { sd: i ? -1 : 1, sh, el, hd: node(el, sub(at('hand' + q), at('fore' + q))) }; });
  const legs = ['L', 'R'].map((q, i) => { const f = at('foot' + q), an = [f[0], f[1], 0], hip = node(hips, sub(at('thigh' + q), [0, 0.96, 0])), knee = node(hip, sub(at('shin' + q), at('thigh' + q))); return { sd: i ? -1 : 1, hip, knee, ankle: node(knee, sub(an, at('shin' + q))) }; });
  const rig = { rig: rest, hips, torso, head, arms: arms.map((a) => ({ shoulder: a.sh, elbow: a.el, hand: a.hd })), legs };
  const B = createBones(rig, s), n = B.node, g = geometryOf(s.body, s.body.pos, s.nor, (f) => s.seen[f / 4], { aRest: [s.rest, 4] });
  const U = { inner: { value: new THREE.Color(inner) }, rim: { value: new THREE.Color(rim) }, gain: { value: 1 }, sweep: { value: -1 }, foot: { value: 0 }, uT: { value: 0 }, uBeat: { value: 0 }, uHeart: { value: new THREE.Vector3(0, 1.34, 0.06) }, uGhost: { value: 1 }, uGaze: { value: new THREE.Vector2() } };
  const mat = (over) => K.mat(new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, extensions: { derivatives: true }, ...over }));
  const far = B.skin(g, mat({ fragmentShader: HIDE, depthWrite: true, colorWrite: false })), body = B.skin(g, mat({}));
  far.renderOrder = 2; body.renderOrder = 3; far.userData.depth = true;
  const em = mat({ vertexShader: EVERT, fragmentShader: EYE, depthWrite: true }), eg = new THREE.SphereGeometry(1, 20, 14), h = at('head');
  for (const e of s.eyes) { const o = K.own(head, eg, em); o.position.set(...sub(e, h)); o.scale.setScalar(e[3] * 0.965); o.renderOrder = 3; o.userData.eye = true; }
  const m = { t: 10 * hash(seed), blink: 2, shut: 0, fist: 0, on: false, gx: 0, gy: 0, tx: 0, ty: 0, next: 1 };
  return {
    rest, head, arms, legs, torso, U, scale: S, bones: B, body, shape: s,
    fist: (on) => { m.on = on; },
    // breath, a blink, eyes that settle on one thing and then another, fingers that are never quite still, lips when it speaks
    step(dt, { speak = 0, tender = 0 } = {}) {
      m.t += dt; const t = m.t; U.uT.value = t; m.fist += ((m.on ? 1 : 0) - m.fist) * (1 - Math.exp(-18 * dt));
      const br = Math.sin(t * 1.25); n.chest.scale.set(1 + 0.006 * br, 1, 1 + 0.016 * br);
      for (let q = 0; q < 2; q++) { const L = 'LR'[q], sd = q ? -1 : 1, f = q ? m.fist : 0;
        for (let i = 2; i <= 5; i++) { const lazy = 0.12 + 0.07 * (i - 2) + 0.07 * Math.sin(t * 0.7 + i * 0.8 + q * 2); n[`f${i}a${L}`].rotation.set(0.05 * (i - 3.4) * (1 - f), 0, -sd * (lazy * (1 - f) + 1.28 * f)); n[`f${i}b${L}`].rotation.z = -sd * (lazy * 1.2 * (1 - f) + 1.62 * f); }
        n[`f1a${L}`].rotation.set(-0.45 * f, 0, -sd * (0.08 + 0.75 * f)); n[`f1b${L}`].rotation.z = -sd * (0.1 + 0.9 * f); n['toe' + L].rotation.x = 0.3; }
      if (t > m.next) { m.next = t + 0.9 + 3 * hash(t); m.tx = (hash(t + 3) - 0.5) * 0.22; m.ty = (hash(t + 5) - 0.5) * 0.12; } const k = 1 - Math.exp(-24 * dt); m.gx += (m.tx - m.gx) * k; m.gy += (m.ty - m.gy) * k; U.uGaze.value.set(m.gx, m.gy);
      if (t > m.blink) { m.shut = 1; m.blink = t + 2.4 + 4.5 * hash(t + 9); } m.shut = Math.max(0, m.shut - dt / 0.2); const lid = Math.max(0.5 * tender, Math.sin(Math.PI * m.shut) ** 0.7 || 0);
      for (const L of 'LR') { n['lid' + L].rotation.x = 0.07 * (1 - lid) + 0.62 * lid; n['under' + L].rotation.x = -0.035 - 0.1 * lid; }
      n.jaw.rotation.x = -0.035 + Math.min(1, speak) * (0.05 + 0.045 * Math.sin(t * 13) + 0.035 * Math.sin(t * 7.7));
    },
    dispose() { B.dispose(); },
  };
}
