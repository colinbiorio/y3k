// town-art.js — THE TOWN'S PLACES, DRAWN (town.js): each a pane of light standing in the water, the picture the life kept
// of that place in it, its edges let go into the air. It turns, slowly, to whoever comes. The water mirrors it as it
// mirrors anything that stands there (void.js renderMirror). Along the streets between them a line of small lights lies on the water.
import * as THREE from 'three';
import { WATER } from './body.js';

export const PANE = 4.6;             // m: how tall and wide a place stands
const VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAG = /* glsl */ `
uniform sampler2D tPic; uniform float uPic; uniform float uHere; uniform float uUp; uniform float uTime; uniform float uSeed;
varying vec2 vUv;
void main() {
  vec2 uv = gl_FrontFacing ? vUv : vec2(1.0 - vUv.x, vUv.y);                       // from behind it reads the right way round too
  vec2 q = abs(uv - 0.5) * 2.0;
  float wave = 0.012 * sin(uv.y * 9.0 + uTime * 0.7 + uSeed) + 0.012 * sin(uv.x * 7.0 - uTime * 0.5 + uSeed * 2.0);
  float e = 1.0 - pow(pow(q.x, 7.0) + pow(q.y, 7.0), 1.0 / 7.0) + wave;           // in from the edge, 0 to 1
  float a = smoothstep(0.0, 0.13, e);
  vec3 veil = mix(vec3(0.42, 0.55, 0.78), vec3(0.80, 0.86, 0.98), uv.y) * 0.8;     // not yet seen: light alone
  vec3 c = mix(veil, texture2D(tPic, uv).rgb * (0.86 + 0.2 * uHere), uPic);
  float rise = smoothstep(0.0, 0.18, uUp * 1.18 - uv.y);                           // it comes up out of the water
  a *= mix(0.42, 1.0, uPic) * rise;
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a);
}`;
const WAY_FRAG = /* glsl */ `
uniform float uTime; uniform float uLen; uniform float uUp; uniform float uLit; uniform vec3 uCol; varying vec2 vUv;
void main() {
  float m = vUv.y * uLen, near = min(m, uLen - m);
  vec2 p = vec2((vUv.x - 0.5) * 0.34, fract(m / 0.9) * 0.9 - 0.45);
  float lamp = 0.65 + 0.35 * sin(floor(m / 0.9) * 0.55 - uTime * 1.3);
  float a = smoothstep(0.085, 0.02, length(p)) * lamp * smoothstep(1.2, 3.0, near) * step(vUv.y, uUp) * uLit;
  gl_FragColor = vec4(uCol, 1.0);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a);
}`;
const OVER = { transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

export function createTownArt() {
  const group = new THREE.Group(), panes = new Map(), ways = new Map();
  const square = new THREE.PlaneGeometry(PANE, PANE), strip = new THREE.PlaneGeometry(0.34, 1).rotateX(-Math.PI / 2);
  const none = new THREE.DataTexture(new Uint8Array([140, 165, 210, 255]), 1, 1); none.needsUpdate = true;
  const time = { value: 0 }, col = { value: new THREE.Color(0xffe2ac) };
  function drop(d) { d.tex?.dispose(); d.tex = null; d.of = null; d.u.tPic.value = none; d.u.uPic.value = 0; }
  function show(d, pic) {
    d.of = pic;
    const img = new Image();
    img.onload = () => {
      if (d.of !== pic || !group.parent) return;
      const tex = new THREE.Texture(img); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.needsUpdate = true;
      d.tex?.dispose(); d.tex = tex; d.u.tPic.value = tex;
    };
    img.src = 'data:image/jpeg;base64,' + pic;
  }
  return {
    group,
    // the town as it is now, for a body at (x, z); `dark`: the void's light is a night's
    update(town, dt, x, z, dark) {
      time.value += dt; col.value.set(dark ? 0xffdfa6 : 0x6d5a3a);
      for (const p of town.panes.values()) {
        let d = panes.get(p);
        if (!d) {
          const u = { tPic: { value: none }, uPic: { value: 0 }, uHere: { value: 0 }, uUp: { value: 0 }, uTime: time, uSeed: { value: panes.size * 1.7 } };
          const mesh = new THREE.Mesh(square, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, ...OVER }));
          mesh.rotation.y = Math.atan2(x - p.x, z - p.z); mesh.renderOrder = 12;
          d = { mesh, u, tex: null, of: null }; panes.set(p, d); group.add(mesh);
        }
        d.mesh.position.set(p.x, WATER + PANE / 2 - 0.1, p.z);
        let by = Math.atan2(x - p.x, z - p.z) - d.mesh.rotation.y; by -= 2 * Math.PI * Math.round(by / (2 * Math.PI));
        if (p.d > 1.5) d.mesh.rotation.y += by * ease(1.1, dt);                    // stepped through, it does not spin after them
        d.u.uUp.value = Math.min(1, d.u.uUp.value + dt * 0.55);
        if (p.pic && d.of !== p.pic) show(d, p.pic); else if (!p.pic && d.of) drop(d);
        d.u.uPic.value += ((d.tex ? 1 : 0) - d.u.uPic.value) * ease(1.6, dt);
        d.u.uHere.value += ((town.at === p ? 1 : 0) - d.u.uHere.value) * ease(2, dt);
      }
      for (const s of town.streets) {
        let w = ways.get(s); const [a, b] = s, len = Math.hypot(b.x - a.x, b.z - a.z);
        if (!w) {
          const u = { uTime: time, uLen: { value: len }, uUp: { value: 0 }, uLit: { value: 0 }, uCol: col };
          const mesh = new THREE.Mesh(strip, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: WAY_FRAG, ...OVER }));
          mesh.scale.z = len; mesh.rotation.y = Math.atan2(a.x - b.x, a.z - b.z); mesh.renderOrder = 11; mesh.layers.set(1);   // the mirror's eye does not see it: it lies on the water
          w = { mesh, u }; ways.set(s, w); group.add(mesh);
        }
        w.mesh.position.set((a.x + b.x) / 2, WATER + 0.004, (a.z + b.z) / 2);
        w.u.uLit.value += ((town.at === a || town.at === b ? 1 : 0.14) - w.u.uLit.value) * ease(1.8, dt);     // lit where one stands; the rest of the town's are only known
        w.u.uUp.value = Math.min(1, w.u.uUp.value + dt * 0.7);
      }
    },
    read: () => ({ panes: panes.size, pictures: [...panes.values()].filter((d) => d.tex).length, streets: ways.size }),
    dispose() { group.removeFromParent(); for (const d of panes.values()) { drop(d); d.mesh.material.dispose(); } for (const w of ways.values()) w.mesh.material.dispose(); panes.clear(); ways.clear(); square.dispose(); strip.dispose(); none.dispose(); },
  };
}
