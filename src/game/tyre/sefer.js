// sefer.js — SEFER, the twenty-two letters, who are alive, and are one. They live in the scribes' court. They have no voice: when they
// mean something they fly up and stand in the air as a word, to be read from right to left. Struck, they burst apart, and come back
// as a word for "no". What letters they choose for somebody is ../../gods.mjs's; what they do unasked is here, and passes for no mind.
import * as THREE from 'three';
import { PLACES, from, levelOf } from './plan.js';
import { LETTERS, LETTER_NAMES, WORDS } from './letters.mjs';
import { kit } from '../city/build.js';

const PI = Math.PI, TAU = PI * 2, wrap = (v) => v - TAU * Math.round(v / TAU), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (dt, s) => 1 - Math.exp(-dt / s), COPIES = 3;
export function createSefer({ root, S, lite, who, tell, rand }) {
  const mat = S.dress(S.material(), { key: 'tyre-sefer', head: 'attribute float aGlow; varying float vGlow3;', add: 'vGlow3 = aGlow;', frag: 'glow3 += vec3( 0.95, 0.50, 0.12 ) * vGlow3;' }), C = PLACES.scribes, floor = levelOf.scribes + 0.25, geos = [], out = [];
  { const f = mat.onBeforeCompile; mat.onBeforeCompile = (s, r) => { f(s, r); s.fragmentShader = s.fragmentShader.replace('varying vec3 vUp;', 'varying vec3 vUp; varying float vGlow3;'); }; }
  // each a little body of gold: its lines, thick, and round at the ends
  const meshes = LETTERS.map(([, , lines]) => { const K = kit(); for (const l of lines) { const n = l.length; if (n > 9) { K.body(l.map((q) => [[q[0], q[1], 0], 0.062, 0.085, [0.80, 0.50, 0.13]]), { seg: lite ? 6 : 9, s: 'metal', up: [0, 0, 1] }); continue; } const pt = (q) => [q[0], q[1], 0]; for (let i = 0; i + 1 < n; i++) K.body([[pt(l[i]), 0.062, 0.085, [0.80, 0.50, 0.13]], [pt(l[i + 1]), 0.062, 0.085, [0.80, 0.50, 0.13]]], { seg: lite ? 6 : 9, s: 'metal', up: [0, 0, 1] }); for (const q of l) K.ball(pt(q), [0.062, 0.062, 0.085], { seg: lite ? 6 : 9, tint: [0.80, 0.50, 0.13] }); } const g = K.geometry(); { const a = g.attributes.aSheet; for (let i = 0; i < a.count; i++) a.setX(i, 19); } geos.push(g); const glow = new THREE.InstancedBufferAttribute(new Float32Array(COPIES), 1); g.setAttribute('aGlow', glow); const o = new THREE.InstancedMesh(g, mat, COPIES); o.castShadow = true; o.frustumCulled = false; root.add(o); return o; });
  const spot = () => { const [x, z] = from(C, rand(-9.5, 9.5), rand(-8, 9)); return [x, z]; }, slots = []; for (let l = 0; l < 22; l++) for (let c = 0; c < COPIES; c++) { const [x, z] = spot(); slots.push({ l, c, p: new THREE.Vector3(x, floor, z), v: new THREE.Vector3(), to: new THREE.Vector3(x, floor, z), yaw: rand(TAU), size: c ? 0 : 0.8, want: c ? 0 : 0.8, glow: 0, t: rand(1, 9), hop: rand(TAU), at: null }); }
  const g = { mode: 'about', t: 0, word: null, heed: 0, calm: 99, hits: 0, queue: [], idle: 9, row: 0, met: false }, centre = new THREE.Vector3(C.x, floor + 1, C.z), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3();
  const release = () => { for (const s of slots) { s.at = null; s.want = s.c ? 0 : 0.8; s.t = rand(0.2, 4); } g.word = null; };
  /** a word (or a row of all of them) stood in the air or on the ground: `o` its middle, `yaw` the way it faces */
  function place(names, o, yaw, size, gap) { release(); const used = {}, n = names.length, r = [Math.cos(yaw), -Math.sin(yaw)]; let k = 0; names.forEach((nm, i) => { const l = LETTER_NAMES.indexOf(nm), c = (used[l] = (used[l] ?? -1) + 1); if (l < 0 || c >= COPIES) return; const s = slots[l * COPIES + c], off = ((n - 1) / 2 - i) * gap; if (c && s.size < 0.05) s.p.copy(slots[l * COPIES].p); s.at = [o[0] + r[0] * off, o[1], o[2] + r[1] * off]; s.face = yaw; s.want = size; s.wait = k++ * 0.09; }); }
  function spell(names, secs = 9) { if (!names.length) return; const a = Math.atan2(centre.x - who.p.x, centre.z - who.p.z), far = clamp(Math.hypot(centre.x - who.p.x, centre.z - who.p.z), 3.6, 5.2), o = [who.p.x + Math.sin(a) * far, who.p.y + 2.05, who.p.z + Math.cos(a) * far]; place(names, o, wrap(a + PI), 0.72, 0.8); g.mode = 'word'; g.word = names; g.t = secs; tell({ type: 'letters', of: 'form', at: { x: o[0], y: o[1], z: o[2] } }); }
  const row = (secs = 14) => { const [x, z] = from(C, 0, -9.3); place(LETTER_NAMES, [x, floor + 0.02, z], C.yaw, 0.95, 1.08); g.mode = 'row'; g.t = secs; };
  function burst(from3, hard = 1) { release(); g.mode = 'burst'; g.t = 1.5; for (const s of slots) { if (s.c) continue; V.set(s.p.x - from3[0], 0.4 + rand(0.8), s.p.z - from3[2]).normalize(); s.v.addScaledVector(V, hard * (3 + rand(4))); s.v.y += 2.5 + rand(3); s.spin = rand(-9, 9); } tell({ type: 'letters', of: 'burst', at: centre }); }
  const far = () => Math.hypot(who.p.x - centre.x, who.p.z - centre.z);
  return {
    g, centre, spell, row,
    update(dt, t, night) {
      const d = far(), show = d < 260; for (const m of meshes) m.visible = show; if (!show) return; g.calm += dt; g.heed = Math.max(0, g.heed - dt); if (g.calm > 40) g.hits = 0; g.t -= dt;
      if (g.mode !== 'about' && g.t <= 0) { if (g.mode === 'burst' && g.no) { g.no = false; spell(['bet', 'lamed'], 5); } else if (g.queue.length) spell(g.queue.shift()); else { g.mode = 'about'; release(); g.idle = rand(9, 22); } }
      // unasked: they stand in their order when somebody comes in, and now and then as the name of a thing near
      if (g.mode === 'about' && !g.heed) { if (d < 13 && !g.met) { g.met = true; row(11); tell({ type: 'line', id: 'sefer', of: 'row' }); } else if ((g.idle -= dt) < 0) { if (d < 16) { const w = WORDS[Math.floor(rand(WORDS.length))]; spell(w[0], 8); tell({ type: 'line', id: 'sefer', of: 'word', means: w[1] }); } g.idle = rand(24, 50); } } if (d > 60) g.met = false;
      for (const s of slots) {
        s.size += (s.want - s.size) * ease(dt, 0.25); if (s.c && s.size < 0.01 && !s.want) { V.setScalar(0); }
        let glow = 0.05 + 0.35 * night, up = 0, tilt = 0;
        if (g.mode === 'burst') { s.v.y -= 9.8 * dt; s.p.addScaledVector(s.v, dt); s.yaw += (s.spin || 0) * dt; if (s.p.y < floor) { s.p.y = floor; s.v.multiplyScalar(0.3); s.v.y = Math.abs(s.v.y) * 0.4; } }
        else if (s.at) { if ((s.wait -= dt) < 0) { V.set(...s.at).sub(s.p); const fly = V.length(); s.v.addScaledVector(V, dt * 26).multiplyScalar(Math.exp(-dt * 7.2)); s.p.addScaledVector(s.v, dt); s.yaw += wrap(s.face - s.yaw) * ease(dt, 0.2); if (g.mode === 'word') { glow = 0.5 + 0.5 * night + 0.1 * Math.sin(t * 2 + s.l); up = 0.035 * Math.sin(t * 1.4 + s.l); } tilt = clamp(fly * 0.1, 0, 0.4); } }
        else if (g.ringT > 0) { const a = s.l / 22 * TAU + t * 0.9; V.set(who.p.x + Math.sin(a) * 2.6, who.p.y + 0.25 + 0.35 * Math.abs(Math.sin(t * 4 + s.l)), who.p.z + Math.cos(a) * 2.6).sub(s.p); s.v.addScaledVector(V, dt * 22).multiplyScalar(Math.exp(-dt * 6)); s.p.addScaledVector(s.v, dt); s.yaw += wrap(a - s.yaw) * ease(dt, 0.2); }
        else if (!s.c) {          // about: each has its own errand in the court, and gets there by hops
          s.t -= dt; const go = V.copy(s.to).sub(s.p).setY(0), l = go.length(); s.v.multiplyScalar(Math.exp(-dt * 6)); if (s.p.y > floor + 0.02) s.p.y += (floor - s.p.y) * ease(dt, 0.35); else s.p.y = floor;
          if (l > 0.15) { s.hop += dt * (6 + s.l % 3); up = 0.16 * Math.abs(Math.sin(s.hop)); tilt = 0.12 * Math.sin(s.hop * 2); const v = 0.95 + 0.12 * (s.l % 4); s.p.x += go.x / l * v * dt; s.p.z += go.z / l * v * dt; s.yaw += clamp(wrap(Math.atan2(go.x, go.z) - s.yaw), -5 * dt, 5 * dt); } else if (s.t < 0) { const [x, z] = g.come > 0 ? [who.p.x + rand(-3, 3), who.p.z + rand(-3, 3)] : spot(); s.to.set(x, floor, z); s.t = rand(3, 14); } else if (d < 9 || g.heed > 0) s.yaw += clamp(wrap(Math.atan2(who.p.x - s.p.x, who.p.z - s.p.z) - s.yaw), -3 * dt, 3 * dt);
        }
        s.glow += (glow - s.glow) * ease(dt, 0.3); E.set(tilt, s.yaw, 0.03 * Math.sin(t * 1.1 + s.l * 2)); const m = meshes[s.l]; m.setMatrixAt(s.c, M.compose(V.set(s.p.x, s.p.y + up + 0.03, s.p.z), Q.setFromEuler(E), new THREE.Vector3().setScalar(Math.max(0.0001, s.size)))); m.geometry.attributes.aGlow.setX(s.c, s.glow);
      }
      g.ringT = Math.max(0, (g.ringT || 0) - dt); g.come = Math.max(0, (g.come || 0) - dt); for (const m of meshes) { m.instanceMatrix.needsUpdate = true; m.geometry.attributes.aGlow.needsUpdate = true; }
    },
    marks(list) { if (far() > 60 || g.mode === 'burst') return; const m = (g.mark ||= { id: 'sefer', wide: 5, mid: () => [centre.x, centre.y, centre.z], met: (o, d, reach, r) => { let best = null; for (const s of slots) { if (s.size < 0.2) continue; const x = s.p.x - o[0], y = s.p.y + s.size * 0.5 - o[1], z = s.p.z - o[2], k = clamp(x * d[0] + y * d[1] + z * d[2], 0, reach); if (Math.hypot(x - d[0] * k, y - d[1] * k, z - d[2] * k) < r + s.size * 0.5 && (best === null || k < best)) best = k; } return best; } }); list.push(m); },
    struck(b, body, c, evs) { g.hits++; g.calm = 0; g.no = b.kind !== 'tone'; if (b.kind === 'tone') { row(6); tell({ type: 'line', id: 'sefer', of: 'bell' }); return; } if (b.kind === 'ring') b.thing.mode = 'back'; evs.push({ type: 'spark', at: [body.p[0] + b.at[0] - who.p.x, b.at[1], body.p[2] + b.at[2] - who.p.z] }); burst(b.at); tell({ type: 'line', id: 'sefer', of: g.hits > 2 ? 'more' : 'first' }); },
    heed(secs) { g.heed = secs; if (g.mode === 'row') { g.t = 0.1; } }, answer(words) { g.heed = 0; g.queue = words.slice(1); if (words.length) spell(words[0], words.length > 1 ? 6 : 11); },
    does: { stand: () => { if (g.mode !== 'word') row(12); else g.after = 'row'; }, scatter: () => { if (g.mode === 'word') setTimeout(() => burst([centre.x, floor, centre.z], 0.8), 5200); else burst([centre.x, floor, centre.z], 0.8); }, dance: () => { g.ringT = 12; if (g.mode !== 'word') release(); }, come: () => { g.come = 20; for (const s of slots) if (!s.c) s.t = 0; }, go: () => { g.heed = 0; g.come = 0; for (const s of slots) if (!s.c) { const [x, z] = from(C, rand(-9, 9), rand(-8.5, -4)); s.to.set(x, floor, z); s.t = 12; } } },
    dispose() { root.remove(...meshes); for (const o of geos) o.dispose(); for (const m of meshes) m.dispose(); mat.dispose(); void out; },
  };
}
