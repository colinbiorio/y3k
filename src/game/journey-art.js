// journey-art.js — THE LIGHTS OF THE JOURNEY, DRAWN (journey.js): each a cut stone of light, hanging in the air over the
// place, with a beam that is seen from far off; asleep it is thin, awake it stands into the sky. The two rings lie on the
// ground or the water. The thread runs from one of the two, through the light, to the other.
import * as THREE from 'three';

const OVER = { transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const END = 'gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\ngl_FragColor = vec4(gl_FragColor.rgb * a, a); }';
const BEAM = `uniform vec3 uCol; uniform float uLit, uTime, uPale; varying vec2 vUv;
void main() { float x = abs(vUv.x - 0.5) * 2.0, core = exp(-x * x * 60.0), soft = exp(-x * x * 7.0) * (1.0 - x);
  float run = 0.86 + 0.14 * sin(vUv.y * 60.0 - uTime * 1.7);
  float a = (core * 0.85 + soft * 0.3) * mix(0.5 + 0.12 * sin(uTime * 1.4), 1.0, uLit) * run * smoothstep(0.0, 0.012, vUv.y) * pow(1.0 - vUv.y, 1.4);
  vec3 c = mix(uCol, vec3(1.0, 0.97, 0.88), core * (1.0 - uPale) * 0.8); ${END}`;
const STONE_V = 'varying vec3 vP; varying vec3 vL; void main() { vL = position; vec4 p = modelViewMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * p; }';
const STONE_F = `uniform vec3 uCol; uniform float uLit, uTime, uK; varying vec3 vP; varying vec3 vL;
void main() { vec3 n = normalize(cross(dFdx(vP), dFdy(vP))); float f = abs(dot(n, normalize(vec3(0.35, 0.8, 0.5)))), rim = 1.0 - abs(dot(n, normalize(-vP)));
  float full = smoothstep(0.06, -0.06, vL.y / 0.62 - (max(uK, uLit) * 2.2 - 1.1));      // it fills from below as it wakes
  vec3 c = mix(uCol * (0.42 + 0.5 * f), mix(uCol, vec3(1.0, 0.97, 0.86), 0.55 + 0.4 * f), full) + uCol * rim * 0.35; float a = mix(0.72, 1.0, full); ${END}`;
const RING = `uniform vec3 uCol; uniform float uOn, uTime; varying vec2 vUv;
void main() { float r = length(vUv - 0.5) * 2.0, w = exp(-pow((r - 0.86) / 0.035, 2.0)), g = exp(-pow((r - 0.86) / 0.12, 2.0));
  float t = atan(vUv.y - 0.5, vUv.x - 0.5), dash = mix(0.55 + 0.45 * sin(t * 12.0 + uTime * 0.9), 1.0, uOn);
  float a = (w * dash + g * 0.3 + (1.0 - smoothstep(0.0, 0.86, r)) * 0.3 * uOn) * smoothstep(1.0, 0.94, r); vec3 c = uCol; ${END}`;
const LINE_V = 'attribute float aT; attribute float aS; varying vec2 vUv; void main() { vUv = vec2(aS, aT); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const LINE_F = `uniform vec3 uCol; uniform float uA, uTime, uLen, uPale; varying vec2 vUv;
void main() { float x = abs(vUv.x), core = smoothstep(0.42, 0.1, x), a = (core * 0.9 + (1.0 - x) * (1.0 - x) * 0.4) * uA; float p = pow(0.5 + 0.5 * sin(vUv.y * uLen * 1.6 - uTime * 7.0), 6.0);
  vec3 c = mix(uCol, vec3(1.0, 0.96, 0.84), core * (0.25 + 0.6 * p) * (1.0 - 0.4 * uPale)); ${END}`;
const N = 28, UP = 1.9, V = new THREE.Vector3(), T = new THREE.Vector3(), S = new THREE.Vector3(), P = new THREE.Vector3();
const ease = (r, dt) => 1 - Math.exp(-r * dt);

export function createJourneyArt(scene) {
  const group = new THREE.Group(), lamps = new Map(), time = { value: 0 }, pale = { value: 0 }, gold = { value: new THREE.Color() }, its = { value: new THREE.Color() };
  scene.add(group);
  const beamGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), stoneGeo = new THREE.OctahedronGeometry(0.34).scale(1, 1.8, 1), all = [beamGeo, stoneGeo];
  const mat = (vertexShader, fragmentShader, uniforms, more = {}) => { const m = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, ...OVER, ...more }); all.push(m); return m; };
  const mesh = (geo, m, order) => { const o = new THREE.Mesh(geo, m); o.renderOrder = order; o.frustumCulled = false; o.userData.isleShadow = false; group.add(o); return o; };
  function lampOf(id) {
    let d = lamps.get(id); if (d) return d;
    const u = { uCol: gold, uTime: time, uPale: pale, uLit: { value: 0 }, uK: { value: 0 } };
    d = { u, beam: mesh(beamGeo, mat(VERT, BEAM, u), 13), stone: mesh(stoneGeo, mat(STONE_V, STONE_F, u, { depthWrite: true }), 14), fresh: true }; lamps.set(id, d); return d;
  }
  const rings = [gold, its].map((uCol) => {
    const geo = new THREE.PlaneGeometry(2.6, 2.6, 12, 12).rotateX(-Math.PI / 2), u = { uCol, uTime: time, uOn: { value: 0 } }; all.push(geo);
    const m = mesh(geo, mat(VERT, RING, u, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), 12); m.visible = false; m.layers.set(1);
    return { m, u, geo, key: '' };
  });
  const lines = [0, 1, 2, 3].map(() => {
    const geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 6), aT = new Float32Array(N * 2), aS = new Float32Array(N * 2), idx = []; all.push(geo);
    for (let i = 0; i < N; i++) { aT[i * 2] = aT[i * 2 + 1] = i / (N - 1); aS[i * 2] = -1; aS[i * 2 + 1] = 1; if (i) { const a = i * 2 - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('aT', new THREE.BufferAttribute(aT, 1)); geo.setAttribute('aS', new THREE.BufferAttribute(aS, 1)); geo.setIndex(idx);
    const u = { uCol: gold, uTime: time, uPale: pale, uA: { value: 0 }, uLen: { value: 1 } }, m = mesh(geo, mat(LINE_V, LINE_F, u), 15); m.visible = false;
    return { m, u, geo, pos };
  });
  // a ribbon from a to b that keeps its face to the eye; `lift`: how high its middle stands over the straight way
  function line(L, a, b, amount, cam, wide, lift = 0) {
    L.m.visible = amount > 0.01; if (!L.m.visible) return;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); L.u.uA.value = amount; L.u.uLen.value = Math.min(len, 60);
    T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1), h = 4 * t * (1 - t), w = Math.sin(t * 9 - time.value * 2.1) * 0.05 * h;
      P.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + lift * h + w, a[2] + (b[2] - a[2]) * t);
      const far = V.copy(cam.position).sub(P).length(); S.crossVectors(T, V).normalize().multiplyScalar(Math.max(wide, far * 0.0022));
      L.pos.set([P.x - S.x, P.y - S.y, P.z - S.z, P.x + S.x, P.y + S.y, P.z + S.z], i * 6);
    }
    L.geo.attributes.position.needsUpdate = true;
  }
  return {
    scene,
    /** `j`: the journey; `floor(x, z)`: how high ground or water is; `them`, `mate`: [x, y, z] of their feet, or null; `tint`: the other's own colour */
    update(j, dt, { floor = () => 0, camera, them, mate = null, dark = false, tint = '#9fd0ff' }) {
      time.value += dt; pale.value = dark ? 0 : 1; gold.value.set(dark ? 0xffcf7a : 0xc9871a); its.value.set(tint); group.visible = true;
      const here = j.here(), stands = [];
      for (const [id, d] of lamps) if (!here.some((l) => l.id === id)) { d.beam.visible = d.stone.visible = false; d.fresh = true; }
      for (const l of here) {
        const d = lampOf(l.id), lit = j.lit.includes(l.id), [x, z] = j.where(l), y = Math.max(0, floor(x, z)), was = d.u.uLit.value;
        d.u.uLit.value = d.fresh && lit ? 1 : was + ((lit ? 1 : 0) - was) * ease(1.1, dt); d.fresh = false; d.u.uK.value = lit ? 1 : l === j.lamp ? j.k : 0;
        const far = Math.hypot(camera.position.x - x, camera.position.z - z), k = d.u.uLit.value;
        d.beam.visible = d.stone.visible = true;
        d.beam.position.set(x, y + 0.05, z); d.beam.scale.set(Math.max(1.5 + 1.6 * k, far * 0.022), 46 + 150 * k, 1); d.beam.rotation.y = Math.atan2(camera.position.x - x, camera.position.z - z);
        d.stone.position.set(x, y + UP + Math.sin(time.value * 1.1 + x) * 0.07, z); d.stone.rotation.y = time.value * (0.35 + 1.2 * k); d.stone.scale.setScalar(1 + 0.35 * k + 0.12 * j.thread * (l === j.lamp ? 1 : 0));
        if (lit) stands.push([x, y + UP, z]);
      }
      rings.forEach((r, i) => {
        const at = j.rings[i]; r.m.visible = !!at; if (!at) return;
        const key = at[0].toFixed(2) + ',' + at[1].toFixed(2);
        if (r.key !== key) { r.key = key; const p = r.geo.attributes.position; for (let n = 0; n < p.count; n++) { const h = floor(at[0] + p.getX(n), at[1] + p.getZ(n)); p.setY(n, h > 0 ? h + 0.05 : 0.14); } p.needsUpdate = true; }
        r.m.position.set(at[0], 0, at[1]);
        const who = i ? mate : them; r.u.uOn.value += ((who && Math.hypot(who[0] - at[0], who[2] - at[1]) < 1.15 ? 1 : 0) - r.u.uOn.value) * ease(6, dt);
      });
      const mid = j.lamp && j.at ? [j.at[0], Math.max(0, floor(j.at[0], j.at[1])) + UP, j.at[1]] : null, on = mid && mate ? j.thread : 0;
      line(lines[0], them ? [them[0], them[1] + 1.15, them[2]] : [0, 0, 0], mid || [0, 0, 1], on, camera, 0.035);
      line(lines[1], mate ? [mate[0], mate[1] + 1.15, mate[2]] : [0, 0, 0], mid || [0, 0, 1], on, camera, 0.035);
      // the island whole: the three are joined to one another, high over the beach
      const joined = j.whole() && stands.length > 2;
      for (const i of [0, 1]) line(lines[2 + i], joined ? stands[i] : [0, 0, 0], joined ? stands[i + 1] : [0, 0, 1], joined ? 0.8 : 0, camera, 0.09, 16);
    },
    read: () => ({ lamps: [...lamps].filter(([, d]) => d.beam.visible).map(([id]) => id), rings: rings.filter((r) => r.m.visible).length, lines: lines.filter((l) => l.m.visible).length }),
    dispose() { group.removeFromParent(); for (const x of all) x.dispose(); lamps.clear(); },
  };
}
