// beast-art.js — ANIMALS, DRAWN AND MOVED (beast.js, beast-shape.js). One skin on its own bones: feet that stand on the ground
// while the body passes over them, a back that turns as it turns, a head that goes down to eat and up to look, wings that beat as
// fast as such wings must. Fur, feathers and scales are arithmetic over the resting body.
import * as THREE from 'three';
import { beastShape } from './beast-shape.js';
import { big, GROWS, strideOf } from './beast.js';
import { lifeOf } from '../../live.mjs';

const N3 = 'float bn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 h = fract(sin(vec4(0.0, 57.0, 113.0, 170.0) + dot(i, vec3(1.0, 57.0, 113.0))) * 43758.5453), k = fract(sin(vec4(1.0, 58.0, 114.0, 171.0) + dot(i, vec3(1.0, 57.0, 113.0))) * 43758.5453); vec4 m = mix(h, k, f.x); return mix(mix(m.x, m.y, f.y), mix(m.z, m.w, f.y), f.z); }';
const SKIN = { fur: 1, feathers: 2, scales: 3, smooth: 0, shell: 4 }, MARK = { spots: 1, stripes: 2, patches: 3, belly: 4 };
function hide(d, s, night, sheet) {
  const rough = { fur: 0.95, feathers: 0.8, scales: 0.42, smooth: 0.6, shell: 0.24 }[d.skin], m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: d.skin === 'shell' ? 0.15 : 0, side: sheet ? THREE.DoubleSide : THREE.FrontSide });
  const u = { uB2: { value: new THREE.Color(d.second || '#ffffff') }, uAge: { value: 0 }, uGl: { value: new THREE.Color(d.glow || '#000000') }, uNt: night, uBig: { value: 1 / Math.max(0.05, s.long) }, uCell: { value: s.long } }; m.userData.u = u;
  const defs = `#define SK ${SKIN[d.skin]}\n#define MK ${d.second && d.mark ? MARK[d.mark] : 0}\n`;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vR; varying vec3 vRn; ${sheet ? 'attribute vec4 aW; varying vec4 vW;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvR = position; vRn = normal; ${sheet ? 'vW = aW;' : ''}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${defs}varying vec3 vR; varying vec3 vRn; uniform vec3 uB2, uGl; uniform float uAge, uNt, uBig; ${sheet ? 'varying vec4 vW;' : ''} ${N3}`).replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 q = vR * uBig; float k = 0.0; vec3 c = diffuseColor.rgb;
      ${sheet ? `float kd = floor(vW.z + 0.5), t = vW.x, a = vW.y;
        if (kd < 1.5) { float f = t * vW.w * 9.0, id = floor(f), x = abs(fract(f) - 0.5) * 2.0, end = 0.86 + 0.14 * sqrt(max(0.0, 1.0 - x * x)); if (a > end) discard; float row = a * 3.2, r = floor(row), g = fract(f + r * 0.5), e = length(vec2((g - 0.5) * 1.6, fract(row) - 0.15)); c *= 0.74 + 0.3 * fract(id * 0.618) + (a < 0.62 ? 0.22 * smoothstep(0.85, 0.35, e) - 0.08 : 0.12 * smoothstep(0.0, 0.12, abs(fract(f) - 0.5)) - 0.05); c *= mix(1.0, 0.55, smoothstep(0.55, 1.0, a) * 0.8); }
        else if (kd < 2.5) { float r = abs(fract(t * 3.0) - 0.5); c *= 0.72 + 0.35 * bn(q * 30.0); c = mix(c * 0.55, c, smoothstep(0.0, 0.1, min(r, 0.5 - r) + 0.02 + a * 0.05)); }
        else if (kd < 3.5) { vec2 g = vec2(t * 7.0 + a, a * 4.0 + sin(t * 9.0)); vec2 e = abs(fract(g) - 0.5); float v = smoothstep(0.40, 0.47, max(e.x, e.y)); if (v < 0.5 && fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) > 0.42) discard; c = mix(c * 1.15, c * 0.25, v); }
        else { float r = abs(fract(a * 9.0) - 0.5); c *= 0.7 + 0.5 * smoothstep(0.1, 0.5, r); if (t > 0.86 + 0.14 * r * 2.0) discard; }`
      : `#if MK == 1
        { vec3 p = q * 13.0, i = floor(p); float b = 9.0; for (int z = 0; z < 8; z++) { vec3 o = vec3(z & 1, (z >> 1) & 1, (z >> 2) & 1) - 0.0; vec3 h = fract(sin((i + o) * vec3(127.1, 311.7, 74.7) + dot(i + o, vec3(1.0, 3.0, 7.0))) * 43758.5453); b = min(b, length(i + o + (h - 0.5) * 0.5 - p)); } k = smoothstep(0.42, 0.34, b + 0.12 * bn(p * 3.0)); }
      #elif MK == 2
        k = smoothstep(0.0, 0.16, sin(q.z * 46.0 + (bn(q * 7.0) - 0.5) * 6.0 + abs(q.y) * 5.0) - 0.15) * smoothstep(-0.75, -0.2, vRn.y);
      #elif MK == 3
        k = smoothstep(0.52, 0.56, bn(q * 5.0 + 3.0) * 0.8 + 0.2 * bn(q * 19.0));
      #elif MK == 4
        k = smoothstep(-0.15, -0.55, vRn.y + 0.25 * (bn(q * 20.0) - 0.5));
      #endif
      c = mix(c, uB2, k);
      #if SK == 1
        float f = bn(vec3(q.xy * 150.0, q.z * 34.0)), g = bn(vec3(q.xy * 60.0, q.z * 13.0)); c *= 0.62 + 0.42 * f + 0.32 * g;
      #elif SK == 2
        vec2 g = vec2(atan(vRn.x, vRn.y) * 7.0, q.z * 34.0); g.x += mod(floor(g.y), 2.0) * 0.5; vec2 e = fract(g) - vec2(0.5, 0.2); c *= 0.72 + 0.4 * smoothstep(0.75, 0.3, length(e * vec2(1.3, 1.0))) + 0.1 * bn(q * 90.0);
      #elif SK == 3
        vec2 g = vec2(atan(vRn.x, vRn.y) * 9.0, q.z * 46.0 + q.y * 30.0); g.x += mod(floor(g.y), 2.0) * 0.5; vec2 e = abs(fract(g) - 0.5); c *= 0.55 + 0.6 * smoothstep(0.62, 0.3, e.x + e.y * 0.9) + 0.15 * bn(floor(vec3(g, 1.0)) * 1.7);
      #elif SK == 4
        c *= 0.8 + 0.3 * bn(q * 24.0); c = mix(c, c.zxy, 0.12 * (0.5 + 0.5 * sin(vRn.y * 5.0 + q.z * 12.0)));
      #else
        c *= 0.84 + 0.2 * bn(q * 36.0) + 0.1 * bn(q * 110.0);
      #endif`}
      diffuseColor.rgb = mix(c, vec3(dot(c, vec3(0.34))) * 1.25 + 0.05, uAge * 0.5); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += uGl * (0.1 + 0.8 * uNt) * ${sheet ? '0.7' : '(0.25 + 0.75 * smoothstep(0.55, 0.62, bn(vR * uBig * 16.0)))'};
        ${d.skin === 'fur' && !sheet ? 'totalEmissiveRadiance += diffuseColor.rgb * pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.5) * 0.16 * (1.0 - uNt);' : ''}`);
  }; m.customProgramCacheKey = () => ['beast', d.skin, d.second && d.mark, sheet, !!d.glow].join(); return m;
}
const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), q0 = new THREE.Quaternion(), eu = new THREE.Euler(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function createBeastArt(group, { lite = false, night }) {
  const geo = (p, extra) => { const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(p.pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(p.nor, 3)); G.setAttribute('color', new THREE.BufferAttribute(p.col, 3)); G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(p.bone, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(p.weight, 4)); if (extra) G.setAttribute('aW', new THREE.BufferAttribute(p.uv, 4)); G.setIndex(new THREE.BufferAttribute(p.idx, 1)); return G; };
  function made(L) { const s = beastShape(L.d, { thin: L.nature.thin, lite: lite || L.d.many > 4 }), o = { s, ones: new Map(), skin: geo(s.skin), sheet: s.sheets.n ? geo(s.sheets, true) : null, meshes: [] }; o.mat = hide(L.d, s, night, false); o.mat2 = o.sheet ? hide(L.d, s, night, true) : null; o.eye = new THREE.SphereGeometry(1, lite ? 8 : 14, lite ? 6 : 10); o.eyeMats = s.rig.eyes.map((e) => new THREE.MeshStandardMaterial({ color: new THREE.Color(...e.color), roughness: 0.08, metalness: 0 })); o.dark = new THREE.MeshStandardMaterial({ color: 0x050404, roughness: 0.05 }); return o; }
  function body(o) {
    const { rig } = o.s, root = new THREE.Group(), bones = rig.bones.map(() => new THREE.Bone()); rig.bones.forEach((b, i) => { const up = b.up >= 0 ? rig.bones[b.up].at : [0, 0, 0]; bones[i].position.set(b.at[0] - up[0], b.at[1] - up[1], b.at[2] - up[2]); (b.up >= 0 ? bones[b.up] : root).add(bones[i]); }); root.updateMatrixWorld(true);
    const sk = new THREE.Skeleton(bones), all = []; for (const [g, m] of [[o.skin, o.mat], [o.sheet, o.mat2]]) if (g) { const M = new THREE.SkinnedMesh(g, m); M.bind(sk, new THREE.Matrix4()); M.frustumCulled = false; root.add(M); all.push(M); }
    rig.eyes.forEach((e, i) => { const at = rig.bones[e.bone].at, E = new THREE.Mesh(o.eye, o.eyeMats[i]), P = new THREE.Mesh(o.eye, o.dark); E.scale.setScalar(e.r); E.position.set(e.x[0] - at[0], e.x[1] - at[1], e.x[2] - at[2]); const out = v0.set(Math.sign(e.x[0]) * 0.8, 0.1, 0.6).normalize(); P.position.copy(out).multiplyScalar(0.55); P.scale.setScalar(0.58); E.add(P); bones[e.bone].add(E); });
    group.add(root); return { root, bones, meshes: all, sk, rest: rig.bones.map((b) => bones[rig.bones.indexOf(b)].position.clone()) };
  }
  const chain = (rig, is) => rig.bones.map((b, i) => (b.is === is ? i : -1)).filter((i) => i >= 0);
  function pose(L, q, B, o, dt, floor, g) {
    const { rig } = o.s, N = L.nature, k = big(L, q), b = B.bones, t = (B.t = (B.t || q.seed) + dt), young = clamp(1 - (L.t - (q.at || 0)) / GROWS, 0, 1), up = q.alt > 0.15, sw = N.swims && (!N.legs || floor(q.p[0], q.p[2]) < -0.3), v = q.v, run = clamp((v - N.walk * 1.3) / Math.max(0.1, N.run - N.walk * 1.3), 0, 1), slither = !N.legs && !up && !N.flies;
    B.root.position.set(q.p[0], q.p[1], q.p[2]); B.root.rotation.set(0, q.yaw, 0); B.root.scale.setScalar(k); for (const c of b) c.quaternion.identity();
    // lying: down until its belly is on the ground
    const drop = q.down * Math.max(0, N.legs ? o.s.belly - 0.004 : 0) * (up ? 0 : 1), stand = N.legs ? 0 : -N.low + (sw ? 0 : 0), phase = q.step, hop = L.d.hops && v > 0.1 ? Math.abs(Math.sin(phase * Math.PI)) * N.leg * 0.55 : 0, bob = N.legs && !up ? Math.sin(phase * Math.PI * 4) * N.leg * 0.016 * clamp(v, 0, 1) + run * Math.sin(phase * Math.PI * 2) * N.leg * 0.05 : up ? Math.sin(q.flap * Math.PI * 2 + 1) * 0.03 * N.girth * 4 : 0;
    const R0 = B.rest[0]; b[0].position.set(R0.x, R0.y - drop + stand + hop + bob, R0.z); const pitch = up ? -clamp(q.vy * 0.09, -0.5, 0.5) + clamp(0.5 - v * 0.1, 0, 0.5) * -0.6 : run * Math.sin(phase * Math.PI * 2 + 0.6) * 0.05, bank = up ? clamp(-q.turn * v * 0.09, -0.8, 0.8) : 0; b[0].quaternion.setFromEuler(eu.set(pitch, 0, bank + (q.dying > 6 && N.legs && !q.taken ? clamp((q.dying - 6) * 0.4, 0, 1.25) : 0)));
    const breath = 1 + Math.sin(t * (2.2 + 4 * run) / Math.max(0.4, L.laws.kg ** 0.12)) * 0.014 * (q.dying > 8 ? 0 : 1); b[0].scale.set(breath, breath, 1);
    // the bends of a back, a tail, a body with no legs: a wave that goes down it
    const bend = clamp(q.turn * 0.16, -0.35, 0.35), S = Math.min(2.2, 1 + v * 2) , amp = slither || sw ? 0.34 * clamp(0.25 + v / Math.max(0.05, N.walk), 0, 1) : 0; let j = 0;
    for (const is of ['body', 'tail']) for (const i of chain(rig, is)) { if (!i) continue; j++; const back = rig.bones[i].at[2] < rig.bones[0].at[2] ? 1 : -1; b[i].quaternion.setFromEuler(eu.set(is === 'tail' && !sw && !slither ? 0.05 * Math.sin(t * 1.3 + j) - (q.mode === 'flee' ? 0.12 : 0) + q.down * 0.0 : 0, -bend * back * (is === 'tail' ? 1.2 : 0.6) + amp * Math.sin(t * (sw ? 3.2 + v * 2.2 : 3) * S * 0.6 - j * 0.9) * back + (is === 'tail' && !amp ? 0.13 * Math.sin(t * (q.mode === 'look' ? 2.6 : 1.4) - j * 0.7) : 0), 0)); }
    if (slither || sw) b[0].quaternion.setFromEuler(eu.set(0, amp * 0.4 * Math.sin(t * (sw ? 3.2 + v * 2.2 : 3) * S * 0.6 + 0.9), 0));
    // the neck and head: down to the ground to eat, level as it goes, round to look
    const necks = chain(rig, 'neck'), heads = chain(rig, 'head').slice(0, 1), look = q.mode === 'look' ? Math.sin(t * 0.5 + q.seed) * 0.5 + 0.2 * Math.sin(t * 1.7) : bend * 1.5; const hd = heads[0];
    const at = hd !== undefined ? rig.bones[hd].at : null, root = necks.length ? rig.bones[necks[0]].at : at, reach = at ? Math.hypot(at[1] - root[1], at[2] - root[2]) + 0.6 * Math.hypot(...rig.bones[hd].dir) : 1, dip = at ? clamp((root[1] - 0.04 * reach) / Math.max(0.01, reach), 0.2, 1) : 0, low = q.head * (1 - 0.6 * q.down), nod = v > 0.1 && !up ? 0.05 * Math.sin(phase * Math.PI * 4) : 0, n = necks.length;
    for (const i of necks) { const a0 = Math.atan2(at[1] - root[1], at[2] - root[2]), goal = -Math.asin(clamp(dip, 0, 0.98)); b[i].quaternion.setFromEuler(eu.set((low * (a0 - goal) * (n > 1 ? 1 : 0.92) + nod + (up ? 0.25 : 0)) / n, look * 0.5 / n, 0)); } if (hd !== undefined) { b[hd].quaternion.setFromEuler(eu.set(low * (n ? 0.2 : 0.75) - nod + (q.mode === 'eat' ? Math.sin(t * 9) * 0.07 : 0), look * (n ? 0.6 : 0.8), Math.sin(t * 0.37 + q.seed) * 0.06)); b[hd].scale.setScalar(1 + 0.28 * young); }
    rig.bones.forEach((c, i) => { if (c.is === 'ear') b[i].quaternion.setFromEuler(eu.set(q.mode === 'flee' ? -0.6 : 0.12 * Math.max(0, Math.sin(t * 1.1 + i * 2.1)) ** 12, 0, 0)); });
    b[0].updateMatrixWorld(true);
    // the wings: beaten in the air, folded back along the body on the ground
    for (const w of rig.wings) { const a = q.flap * Math.PI * 2, glide = q.vy < 0.2 && q.alt > 2.5 && N.wing.beat < 9 ? 0.5 + 0.5 * Math.sin(t * 0.4 + q.seed) : 0, amp = (1 - glide * 0.92) * 0.85, s = w.side; if (up || (sw && !N.legs)) { qa.setFromAxisAngle(Z, s * (0.12 + Math.sin(a) * amp)); qb.setFromAxisAngle(X, Math.cos(a) * 0.25 * amp); b[w.i].quaternion.copy(qa).multiply(qb); b[w.j].quaternion.setFromAxisAngle(Z, s * Math.sin(a - 0.9) * amp * 0.55); b[w.i].scale.set(1, 1, 1); } else { const long = Math.hypot(w.b[0] - w.a[0], w.b[2] - w.a[2]), shrink = clamp(Math.abs(rig.cones[0].a[2] - rig.cones[0].b[2]) * 1.6 / Math.max(0.01, long), 0.4, 1), f = o.s.sheets.uv[2] > 2.5 ? 0.5 : 1; qa.setFromAxisAngle(Y, s * 1.28 * f); qb.setFromAxisAngle(X, 0); q0.setFromAxisAngle(Z, -s * 0.25); b[w.i].quaternion.copy(qa).multiply(q0); qa.setFromAxisAngle(X, 0.62 * f); b[w.i].quaternion.multiply(qa); b[w.j].quaternion.setFromAxisAngle(Y, s * 0.18 * f); b[w.i].scale.set(shrink, 1, 0.75); } }
    // the legs: a foot stands where it is put while the body goes over it, then swings to its next place
    const stride = strideOf(N, v, k, g) / k, duty = clamp(0.68 - 0.32 * run, 0.36, 0.7), legs = rig.legs, cos = Math.cos(q.yaw), sin = Math.sin(q.yaw), front = legs.length ? (Math.min(...legs.map((l) => l.z)) + Math.max(...legs.map((l) => l.z))) / 2 : 0, rows = [...new Set(legs.filter((l) => l.is === 'leg').map((l) => l.z))].sort((a, c) => a - c);
    for (const l of legs) {
      const arm = l.is === 'arm', row = rows.indexOf(l.z), off = L.d.hops ? 0 : rows.length <= 1 ? (l.side > 0 ? 0 : 0.5) : rows.length === 2 ? (run > 0.4 ? (row + (l.side > 0 ? 0 : 1)) % 2 * 0.5 : (l.side > 0 ? 0 : 0.5) + (row ? 0.25 : 0)) : ((row + (l.side > 0 ? 0 : 1)) % 2) * 0.5, ph = (((phase + off) % 1) + 1) % 1, go = clamp(v / Math.max(0.05, N.walk * 0.5), 0, 1); let fx = l.f[0], fy = l.f[1], fz = l.f[2]; const reach = (l.l1 + l.l2) * 0.985;
      if (up) { fz -= reach * 0.45; fy = l.f[1] + l.a[1] * 0.42 + b[0].position.y - R0.y; fx *= 0.7; }
      else if (arm) { fz += Math.sin((ph + 0.5) * Math.PI * 2) * 0.12 * l.l1 * go; }
      else { const half = Math.min(stride * duty / 2, reach * 0.62); if (ph < duty) fz += half * (1 - 2 * ph / duty) * go; else { const u = (ph - duty) / (1 - duty), e = u * u * (3 - 2 * u); fz += half * (2 * e - 1) * go; fy += Math.sin(Math.PI * u) * l.a[1] * (0.12 + 0.2 * run) * go; } fy += (floor(q.p[0] + (fx * cos + fz * sin) * k, q.p[2] + (fz * cos - fx * sin) * k) - q.p[1]) / k * (q.p[1] < -0.1 || q.perch?.on || q.up2 || q.leap ? 0 : 1); fy = clamp(fy, -l.a[1] * 0.4, l.a[1] * 0.75); fz += q.down * (l.z > front ? 0.35 : 0.5) * l.l2; fx += q.down * l.side * 0.25 * l.l1; }
      // hip and knee, so that the foot is there: the knee keeps to the side it was drawn on
      b[l.hip].getWorldPosition(v0); B.root.worldToLocal(v0); const dx = fx - v0.x, dy = fy - v0.y, dz = fz - v0.z, D = clamp(Math.hypot(dx, dy, dz), Math.abs(l.l1 - l.l2) + 1e-4, reach), w = v1.set(dx, dy, dz).normalize(), c1 = clamp((l.l1 * l.l1 + D * D - l.l2 * l.l2) / (2 * l.l1 * D), -1, 1), rx = [l.f[0] - l.a[0], l.f[1] - l.a[1], l.f[2] - l.a[2]], rl = Math.hypot(...rx) || 1, along = ((l.b[0] - l.a[0]) * rx[0] + (l.b[1] - l.a[1]) * rx[1] + (l.b[2] - l.a[2]) * rx[2]) / rl;
      const kn = [0, 1, 2].map((i) => l.b[i] - l.a[i] - rx[i] / rl * along), kl = Math.hypot(...kn), pole = kl > 0.03 * rl ? new THREE.Vector3(...kn).divideScalar(kl) : new THREE.Vector3(0, 0.1, l.z > front && rows.length > 1 ? -1 : 1); pole.addScaledVector(w, -pole.dot(w)).normalize(); const kx = new THREE.Vector3().copy(v0).addScaledVector(w, l.l1 * c1).addScaledVector(pole, l.l1 * Math.sqrt(1 - c1 * c1)), ft = new THREE.Vector3().copy(v0).addScaledVector(w, D);
      const a = new THREE.Vector3(l.b[0] - l.a[0], l.b[1] - l.a[1], l.b[2] - l.a[2]).normalize(), c = new THREE.Vector3(l.f[0] - l.b[0], l.f[1] - l.b[1], l.f[2] - l.b[2]).normalize(), Q1 = new THREE.Quaternion().setFromUnitVectors(a, kx.clone().sub(v0).normalize()), Q2 = new THREE.Quaternion().setFromUnitVectors(c, ft.sub(kx).normalize());
      let P = new THREE.Quaternion(), u = rig.bones[l.hip].up; const line = []; while (u >= 0) { line.unshift(b[u].quaternion); u = rig.bones[u].up; } for (const x of line) P.multiply(x); b[l.hip].quaternion.copy(P.clone().invert().multiply(Q1)); b[l.knee].quaternion.copy(Q1.clone().invert().multiply(Q2));
    }
  }
  return {
    draw(o, L, dt, floor, g, eye) {
      const all = lifeOf(L.d.years), seen = new Set(), old = clamp((L.t / all - 0.7) / 0.3, 0, 1); for (const m of [o.mat, o.mat2]) if (m) m.userData.u.uAge.value = old;
      for (const q of L.list) { seen.add(q); let B = o.ones.get(q); if (!B) o.ones.set(q, B = body(o)); const far = eye ? Math.hypot(eye.x - q.p[0], eye.z - q.p[2]) : 0; B.root.visible = far < 260; B.owe = (B.owe || 0) + dt; if (far < 60 || (B.n = (B.n || 0) + 1) % 3 === 0 || !B.did) { pose(L, q, B, o, B.owe, floor, g); B.owe = 0; B.did = true; } if (q.dying > 40) B.root.position.y -= (q.dying - 40) * 0.02 * L.nature.girth * 2; }
      for (const [q, B] of o.ones) if (!seen.has(q)) { group.remove(B.root); B.sk.dispose(); o.ones.delete(q); }
    },
    made, drop(o) { for (const B of o.ones.values()) { group.remove(B.root); B.sk.dispose(); } for (const x of [o.skin, o.sheet, o.mat, o.mat2, o.eye, o.dark, ...o.eyeMats]) x?.dispose(); },
  };
}
