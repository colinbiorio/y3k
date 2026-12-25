// argaman.js — ARGAMAN, one purple cloth that was cut into many garments, and is still one. Nobody is inside them. They stand at
// the stalls, stir the vats, carry jars up from the ships. Struck, a garment falls empty; a little after, it gets up.
// Its habits are here, and pass for no mind; its mind is ../../gods.mjs.
import * as THREE from 'three';
import { FRAMES, PLACES, STALLS, VATS, at, edgeAt, footAt, from, onLand, onward, waysTo, dice } from './plan.js';
import { jar, PURPLES } from './build.js';
import { kit, SHEET } from '../city/build.js';

const PI = Math.PI, TAU = PI * 2, wrap = (v) => v - TAU * Math.round(v / TAU), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (dt, s) => 1 - Math.exp(-dt / s);
/** a garment with nobody in it: a long robe, two sleeves, a head cloth. Facing +z, its feet (it has none) at 0 */
export function garment(lite) {
  const P = [], U = [], L = [], C = [], I = [], seg = lite ? 14 : 26, put = (p, uv, limb, c) => { P.push(...p); U.push(...uv); L.push(...limb); C.push(c, c, c); return P.length / 3 - 1; };
  const sheet = (nu, nv, f, skip = null, down = false) => { const g = []; for (let v = 0; v <= nv; v++) { const row = []; for (let u = 0; u <= nu; u++) row.push(put(...f(u / nu, v / nv))); g.push(row); } for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) { if (skip?.((u + 0.5) / nu, (v + 0.5) / nv)) continue; const a = g[v][u], b = g[v][u + 1], c = g[v + 1][u + 1], d = g[v + 1][u]; down ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); } return g; };
  // the robe: [height, half width, half depth]
  const R = [[0.03, 0.35, 0.30], [0.25, 0.32, 0.27], [0.55, 0.275, 0.22], [0.85, 0.235, 0.175], [1.0, 0.215, 0.155], [1.15, 0.235, 0.16], [1.30, 0.235, 0.145], [1.385, 0.20, 0.115], [1.43, 0.12, 0.09], [1.47, 0.095, 0.085]], along = (v) => { const x = v * (R.length - 1), i = Math.min(R.length - 2, Math.floor(x)), k = x - i; return R[i].map((a, q) => a + (R[i + 1][q] - a) * k); };
  const robe = sheet(seg * 2, lite ? 12 : 20, (u, v) => { const [y, a, b] = along(v), t = u * TAU, low = Math.max(0, 1 - y / 1.05), f = 1 + low * (0.10 * Math.sin(t * 9 + 0.7) + 0.05 * Math.sin(t * 14 + y * 2)) + 0.02 * Math.sin(t * 6 + y * 9); return [[Math.sin(t) * a * f, y, Math.cos(t) * b * f], [u * 2, y], [0, y, low], y < 0.1 ? 2.3 : y > 0.96 && y < 1.05 ? 0.45 : 1]; });
  for (const s of [-1, 1]) sheet(lite ? 8 : 12, 7, (u, v) => { const t = u * TAU, r = 0.072 + 0.06 * v * v, d = v * 0.56, f = 1 + 0.12 * v * Math.sin(t * 5); return [[s * (0.205 + 0.085 * v) + Math.sin(t) * r * f, 1.345 - d, Math.cos(t) * r * 1.05 * f], [u * 0.6, d], [s, d, 0], v > 0.93 ? 2.3 : 1]; }, null, true);
  // the head cloth: open in front, where a face would be, and there is none; it falls to the shoulders behind
  const hood = sheet(lite ? 16 : 24, 12, (u, v) => { const t = (u - 0.5) * TAU + PI, a = v * 2.5, low = Math.max(0, v - 0.62) / 0.38, r = low ? 1 + low * 0.55 : Math.sin(Math.min(a, PI / 2)), y = 1.625 + (low ? -0.02 - low * 0.27 : Math.cos(a) * 0.155); return [[Math.sin(t) * 0.118 * r * (1 + 0.05 * low * Math.sin(t * 8)), y, Math.cos(t) * 0.138 * r - 0.012], [u * 0.8 * Math.min(1, v * 6), v * 0.5], [0, y, 0], v > 0.30 && v < 0.36 ? 2.3 : 1]; }, (u, v) => { const t = Math.abs(wrap((u - 0.5) * TAU + PI)); return v > 0.36 && t < 0.88 - 0.25 * Math.max(0, v - 0.6); }, true);
  const g = new THREE.BufferGeometry(), n = P.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aLimb', new THREE.Float32BufferAttribute(L, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aSheet', new THREE.Float32BufferAttribute(new Float32Array(n).fill(SHEET.cloth[0]), 1)); g.setIndex(I); g.computeVertexNormals();
  // one way out along the seams and at the crown, or the wind pulls them apart
  const m = g.attributes.normal, seam = (a, b) => { const v = [m.getX(a) + m.getX(b), m.getY(a) + m.getY(b), m.getZ(a) + m.getZ(b)], l = Math.hypot(...v) || 1; for (const i of [a, b]) m.setXYZ(i, v[0] / l, v[1] / l, v[2] / l); }; for (const r of [...robe, ...hood]) seam(r[0], r[r.length - 1]); for (const i of hood[0]) m.setXYZ(i, 0, 1, 0); return g;
}
export const BEND = `if ( aLimb.x != 0.0 ) { float side = aLimb.x, a = ( side < 0.0 ? aPose.z : aPose.w ) + sin( aPose.x + side * 1.5708 ) * 0.42 * aPose.y; vec3 o3 = vec3( side * 0.205, 1.345, 0.0 ), q = transformed - o3; float c3 = cos( a ), s3 = sin( a ); transformed = o3 + vec3( q.x, q.y * c3 + q.z * s3, - q.y * s3 + q.z * c3 ); transformed.y -= 1.5 * aLimb.y * aLimb.y * clamp( 0.5 - q.z * 3.8, 0.0, 1.0 ) * max( 0.0, sin( a ) ); vUp = vec3( vUp.x, vUp.y * c3 + vUp.z * s3, - vUp.y * s3 + vUp.z * c3 ); }
  else { float w3 = aLimb.z; transformed.z += w3 * aPose.y * ( 0.13 * sin( aPose.x + ( position.x > 0.0 ? 0.0 : 3.1416 ) ) - 0.05 ); transformed.y += 0.022 * abs( sin( aPose.x ) ) * aPose.y; }`;

export function createArgaman({ root, S, lite, who, tell, rand }) {
  const mat = S.dress(S.material({ side: THREE.DoubleSide }), { key: 'tyre-argaman', head: 'attribute vec3 aLimb; attribute vec4 aPose;', add: BEND, frag: 'if ( ! gl_FrontFacing ) diffuseColor.rgb *= 0.30;' });
  const M = PLACES.market, V = PLACES.purple, quay = (t, d) => { const [x, z] = at(t * PI / 180, edgeAt(t * PI / 180) - d); return [x, z]; }, jobs = [];
  // the day's work: places, one after another: [x, z, which way it faces, what its sleeves do, how long]
  for (const k of [2, 5, 9, 12, 17, 21, 25]) { const s = STALLS[k % STALLS.length], [x, z] = from({ x: s.x, z: s.z, yaw: s.yaw }, 0, 1.15); jobs.push({ job: 'stall', stops: [[x, z, s.yaw + PI, 'sell', 60], [x + 0.7, z, s.yaw + PI, 'fold', 18]] }); }
  for (const i of [3, 11, 14, 22]) { const v = VATS[i], a = VATS[(i + 5) % VATS.length], f = FRAMES[i % FRAMES.length], by = (q, d) => { const [x, z] = from({ x: q.x, z: q.z, yaw: V.yaw }, 0, -d); return [x, z, V.yaw]; }; jobs.push({ job: 'dye', stops: [[...by(v, v.r + 0.45), 'stir', 40], [...by(a, a.r + 0.45), 'stir', 30], [...by(f, 0.6), 'hang', 20]] }); }
  for (let i = 0; i < 7; i++) { const a = quay([-70, -66, -54, -50, 48, 54, 60][i], 6), b = i % 3 === 2 ? from(V, 0, -13) : from(M, -20 + i * 6, (i % 2 ? 1 : -1) * 6); jobs.push({ job: 'carry', stops: [[a[0], a[1], rand(TAU), 'fold', 9, 1], [b[0], b[1], rand(TAU), 'fold', 9, 0]] }); }
  const T = from(PLACES.temple, 34, 0), Q = from(PLACES.scribes, 0, 14), H = from(PLACES.palace, 0, 28), J = quay(-62.5, 9); for (let i = 0; i < 7; i++) { const l = [T, from(M, 0, -3), Q, H, J, from(M, 8, 6), from(V, 10, -13)]; jobs.push({ job: 'walk', stops: [0, 1, 2].map((q) => { const [x, z] = l[(i + q * 2) % 7]; return [x + rand(-1.5, 1.5), z + rand(-1.5, 1.5), rand(TAU), q % 2 ? 'fold' : 'idle', rand(14, 40)]; }) }); }
  const list = (lite ? jobs.filter((_, i) => i % 2 === 0) : jobs).map((j, i) => { const s = j.stops[0]; return { ...j, i, stop: 0, x: s[0], z: s[1], y: footAt(s[0], s[1], 0), yaw: s[2], t: rand(4, s[4]), v: 0, ph: rand(TAU), al: 0, ar: 0, fall: 0, down: 0, going: null, want: null, jar: 0, hash: rand() }; }), n = list.length;
  const geo = garment(lite), pose = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); geo.setAttribute('aPose', pose); const mesh = new THREE.InstancedMesh(geo, mat, n); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; const col = new THREE.Color(); list.forEach((g, i) => { const c = PURPLES[i % 4], k = 1.15 + 0.5 * dice(i + 3)(); mesh.setColorAt(i, col.setRGB(c[0] * k, c[1] * k, c[2] * k)); }); root.add(mesh);
  const pot = jar(kit(), 0, -0.35, 0, 0.8).geometry(), pots = new THREE.InstancedMesh(pot, S.dress(S.material(), { key: 'tyre' }), n); pots.castShadow = true; pots.frustumCulled = false; root.add(pots);
  // ways to each place it goes, reckoned one in a frame when they are first wanted
  const fields = new Map(); let asked = null; const field = (x, z) => { const k = `${Math.round(x)},${Math.round(z)}`; if (fields.has(k)) return fields.get(k); if (!asked) asked = [k, x, z]; return null; };
  const g = { heed: 0, with: null, ring: 0, hits: 0, calm: 99, hush: 0, talk: 0, act: null, actT: 0 }, m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(0, 0, 0, 'YXZ'), p4 = new THREE.Vector3(), s4 = new THREE.Vector3(), ARMS = { idle: [0.08, 0.08], sell: [0.75, 0.55], fold: [0.95, 0.95], stir: [1.15, 1.15], hang: [2.3, 2.3], carry: [0.1, 2.35], greet: [2.6, 2.6], offer: [1.35, 1.35], stop: [0.1, 1.6] };
  const dist = (o) => Math.hypot(o.x - who.p.x, o.z - who.p.z), nearest = (r) => { let b = null, bd = r; for (const o of list) { const d = dist(o); if (d < bd && Math.abs(o.y - who.p.y) < 2.4 && o.fall < 0.5) { bd = d; b = o; } } return b ? { o: b, d: bd } : null; };
  function step(o, dt, tx, tz, top) {          // toward a point, turning as it goes
    const dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz); if (d < 0.12) { o.v = 0; return true; } const off = wrap(Math.atan2(dx, dz) - o.yaw); o.yaw += clamp(off, -4 * dt, 4 * dt); o.v += (top * (Math.abs(off) > 1 ? 0.25 : 1) - o.v) * ease(dt, 0.25); const s = Math.min(d, o.v * dt); o.x += dx / d * s; o.z += dz / d * s; return false;
  }
  return {
    g, list, mesh, nearest,
    update(dt, t, night) {
      if (asked) { fields.set(asked[0], waysTo(asked[1], asked[2])); asked = null; } g.heed = Math.max(0, g.heed - dt); g.ring = Math.max(0, g.ring - dt); g.hush = Math.max(0, g.hush - dt); g.talk = Math.max(0, g.talk - dt); g.calm += dt; if ((g.actT -= dt) < 0) g.act = null; if (!g.heed && !g.act && !g.talk) g.with = null; if (g.calm > 40) g.hits = 0;
      list.forEach((o, i) => {
        let arms = 'idle', d = dist(o); if (o.down > 0) { o.down -= dt; o.v = 0; } o.fall += ((o.down > 0 ? 1 : 0) - o.fall) * ease(dt, o.down > 0 ? 0.13 : 0.5);
        if (o.fall > 0.25) { /* it lies there */ }
        else if (o.want) { arms = 'idle'; const at2 = o.want(); if (step(o, dt, at2[0], at2[1], Math.hypot(at2[0] - o.x, at2[1] - o.z) > 4 ? 2.6 : 1.4)) o.yaw += clamp(wrap(Math.atan2(who.p.x - o.x, who.p.z - o.z) - o.yaw), -3 * dt, 3 * dt); if (g.ring <= 0 && !(g.with === o && g.act)) o.want = null; }
        else if (g.with === o || (g.hush > 0 && d < 45)) { o.v = 0; o.yaw += clamp(wrap(Math.atan2(who.p.x - o.x, who.p.z - o.z) - o.yaw), -2.6 * dt, 2.6 * dt); if (g.with === o && g.talk > 0) arms = Math.sin(t * 1.3 + i) > 0.2 ? 'sell' : 'idle'; }
        else if (o.going) { const s = o.stops[o.stop], F = field(s[0], s[1]); arms = o.jar ? 'carry' : 'idle'; if (F) { if (!o.next || Math.hypot(o.next[0] - o.x, o.next[1] - o.z) < 0.7) { o.next = onward(F, o.x, o.z); if (!o.next) o.last = true; } const to = o.last ? s : o.next; if (d < 1.1 && !o.last) { o.v = 0; o.yaw += clamp(wrap(Math.atan2(who.p.x - o.x, who.p.z - o.z) - o.yaw), -3 * dt, 3 * dt); if ((o.wait = (o.wait || 0) + dt) > 3) { o.wait = 0; o.x += Math.cos(o.yaw) * 0.02; step(o, dt * 4, to[0], to[1], 1.2); } } else if (step(o, dt, to[0], to[1], 1.15 + 0.3 * o.hash) && o.last) { o.going = null; o.next = null; o.last = false; o.t = s[4] * (0.7 + 0.6 * o.hash); if (o.job === 'carry') o.jar = 0; } } else o.v = 0; }
        else { const s = o.stops[o.stop]; o.v = 0; arms = night > 0.8 && o.job !== 'walk' ? 'idle' : s[3]; o.yaw += clamp(wrap(s[2] - o.yaw), -2 * dt, 2 * dt); if (d < 2.6 && o.job === 'stall') arms = 'offer'; if ((o.t -= dt * (night > 0.8 ? 0.3 : 1)) < 0) { if (o.job === 'carry') o.jar = s[5]; o.stop = (o.stop + 1) % o.stops.length; o.going = true; o.next = null; o.last = false; } }
        if (g.act && (g.with === o || (g.act === 'stop' && d < 45))) arms = g.act; let [a, b] = ARMS[arms] || ARMS.idle; if (arms === 'stir') { a += 0.28 * Math.sin(t * 2.1 + i); b += 0.28 * Math.sin(t * 2.1 + i + 0.5); } if (arms === 'fold' || arms === 'sell') { a += 0.2 * Math.sin(t * 1.7 + i * 2); b += 0.2 * Math.sin(t * 2.3 + i); } if (arms === 'greet') { a += 0.12 * Math.sin(t * 3); b += 0.12 * Math.sin(t * 3 + 1); }
        o.al += (a - o.al) * ease(dt, 0.22); o.ar += (b - o.ar) * ease(dt, 0.22); o.ph += o.v * dt * 4.6; o.y += (footAt(o.x, o.z, o.y) - o.y) * ease(dt, 0.08); if (d > 420) return;
        const f = o.fall, up = 0.03 * Math.sin(t * 0.9 + i * 1.7); e4.set(0.10 * Math.min(1, o.v / 1.3) + f * 0.2, o.yaw, 0.03 * Math.sin(t * 0.7 + i) + f * 0.25); p4.set(o.x, o.y + 0.045 * (1 - f) + up * 0.4 * (1 - f), o.z); s4.set(1 + 0.55 * f, 1 - 0.93 * f, 1 + 0.55 * f); mesh.setMatrixAt(i, m4.compose(p4, q4.setFromEuler(e4), s4)); pose.setXYZW(i, o.ph, Math.min(1, o.v / 1.2), o.al * (1 - f), o.ar * (1 - f));
        const show = o.jar && f < 0.3; if (show) p4.set(o.x + Math.cos(o.yaw) * -0.24, o.y + 1.72 + 0.022 * Math.abs(Math.sin(o.ph)), o.z + Math.sin(o.yaw) * 0.24); s4.setScalar(show ? 1 : 0.0001); pots.setMatrixAt(i, m4.compose(p4, q4, s4));
      }); mesh.instanceMatrix.needsUpdate = pose.needsUpdate = pots.instanceMatrix.needsUpdate = true;
    },
    marks(out) { for (const o of list) if (o.fall < 0.4 && dist(o) < 60) { const m = (o.mark ||= { id: 'argaman', o, r: 0.27 }); m.a = [o.x, o.y + 0.3, o.z]; m.b = [o.x, o.y + 1.5, o.z]; out.push(m); } },
    struck(b, body, c, evs) {
      let o = null, bd = 9; for (const q of list) { const d = Math.hypot(q.x - b.at[0], q.z - b.at[2]); if (d < bd) { bd = d; o = q; } } if (!o) return; g.hits++; g.calm = 0;
      if (b.kind === 'tone' || b.kind === 'bind') { g.hush = 4; tell({ type: 'line', id: 'argaman', of: b.kind === 'tone' ? 'bell' : 'bind' }); return; }
      o.down = 3.4 + rand(1.5); o.want = null; g.hush = 5; if (g.with === o) g.with = null; if (b.kind === 'ring') b.thing.mode = 'back'; if (b.kind === 'arrow') b.thing.life = 0; evs.push({ type: 'spark', at: [body.p[0] + o.x - who.p.x, o.y + 1, body.p[2] + o.z - who.p.z] }); tell({ type: 'cloth', of: 'fall', at: { x: o.x, y: o.y + 0.6, z: o.z } }); tell({ type: 'line', id: 'argaman', of: b.kind === 'fire' || b.kind === 'ember' ? 'fire' : g.hits > 3 ? 'more' : 'first' });
    },
    heed(secs) { g.heed = secs; g.with ||= nearest(6)?.o || null; if (g.with) g.with.want = null; }, speak(secs) { g.talk = secs; g.heed = Math.min(g.heed, secs + 1); },
    does: {
      greet: () => { g.act = 'greet'; g.actT = 3; }, offer: () => { g.act = 'offer'; g.actT = 6; }, stop: () => { g.act = 'stop'; g.actT = 5; g.hush = 5; tell({ type: 'line', id: 'argaman', of: 'hush' }); }, fall: () => { const o = g.with || nearest(20)?.o; if (o) { o.down = 4; tell({ type: 'cloth', of: 'fall', at: { x: o.x, y: o.y + 0.6, z: o.z } }); } },
      come: () => { const o = g.with || nearest(60)?.o; if (!o) return; g.with = o; g.act = 'idle'; g.actT = 14; o.want = () => { const a = Math.atan2(o.x - who.p.x, o.z - who.p.z); return [who.p.x + Math.sin(a) * 1.3, who.p.z + Math.cos(a) * 1.3]; }; },
      gather: () => { const near = [...list].sort((a, b) => dist(a) - dist(b)).slice(0, 12); g.ring = 16; g.hush = 0; near.forEach((o, i) => { const a = i / near.length * TAU; o.want = () => { for (const r of [2.4, 1.8, 1.2]) { const x = who.p.x + Math.sin(a) * r, z = who.p.z + Math.cos(a) * r; if (onLand(x, z)) return [x, z]; } return [o.x, o.z]; }; }); },
      go: () => { g.heed = 0; g.talk = 0; g.with = null; g.act = null; },
    },
    /** what the one they speak to does (gods.mjs SEEN) */
    doing: () => { const o = g.with || nearest(5)?.o; return o?.job || null; },
    dispose() { root.remove(mesh, pots); geo.dispose(); pot.dispose(); mat.dispose(); pots.material.dispose(); mesh.dispose(); pots.dispose(); },
  };
}
