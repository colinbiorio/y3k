// home.js — WHAT A HOUSE IS USED FOR (things.js): doors that open to the hand, what one can sit or lie on, and setting a thing down on
// a table or a shelf. None of it is said by the design: a door is a tall thin panel hung on an upright line, and a seat is whatever is level,
// at a seat's height, with room over it and before it. Pure numbers.
import { add, dot, mv, nearest, quatM, ray, sub, tmv } from './hull.js';

export const OPEN = 1.6, NEAR = 1.7, HAND = 180, KEEPS = 22;      // rad a door is opened; m it is reached from; N·m it is swung with, and stays with
const UP = [0, 1, 0], DOWN = [0, -1, 0], TAU = 2 * Math.PI, turnOf = (d) => d - TAU * Math.round(d / TAU);

/** how far a hinge has turned from where it was built, rad */
export const angleOf = (h) => { const t = Math.abs(h.way[0]) < 0.6 ? [1, 0, 0] : [0, 0, 1], a = tmv(h.A.R, mv(h.B.R, t)), w = h.way, c = [w[1] * t[2] - w[2] * t[1], w[2] * t[0] - w[0] * t[2], w[0] * t[1] - w[1] * t[0]]; return Math.atan2(dot(a, c), dot(a, t)); };
/** is it a door (or a gate, a shutter): a part hung on an upright line, near one edge of it, broad and thin */
export function doorOf(h) {
  if (!h.B || h.sail || h.B.cloth || Math.abs(h.way[1]) < 0.95) return null; const at = h.at; let far = 0, side = null, lo = Infinity, hi = -Infinity;
  for (const x of h.B.parts) for (const v of x.hull.verts) { const p = add(x.p, mv(quatM(x.q), v)), q = add(p, h.B.came), d = Math.hypot(q[0] - at[0], q[2] - at[2]); lo = Math.min(lo, q[1]); hi = Math.max(hi, q[1]); if (d > far) { far = d; side = [q[0] - at[0], 0, q[2] - at[2]]; } }
  if (!side || far < 0.4 || far > 3 || hi - lo < 0.9) return null; const u = [side[0] / far, 0, side[2] / far]; let back = 0, thick = 0;
  for (const x of h.B.parts) for (const v of x.hull.verts) { const q = add(add(x.p, mv(quatM(x.q), v)), h.B.came), d = [q[0] - at[0], 0, q[2] - at[2]]; back = Math.min(back, dot(d, u)); thick = Math.max(thick, Math.abs(d[0] * u[2] - d[2] * u[0])); }
  return -back < far * 0.35 && thick < far * 0.5 ? { far, u, lo, hi } : null;
}

/** on a slope, the way up to a door that would stand too high to step in by: stone steps from the ground to its sill, as pieces of the design.
 *  `ground(p)`: how much higher the ground is there than a place in the design */
export function doorsteps(pieces, turns, mid, ground, room) {
  const out = []; (turns || []).forEach((t, k) => {
    if (t.way !== 'y') return; const p = pieces.filter((q) => q.turn === k + 1 && q.form === 'box' && q.n[4] > 1.4 && Math.min(q.n[3], q.n[5]) < 0.16 && !q.n[7] && !q.n[8]).sort((a, b) => b.n[3] * b.n[5] - a.n[3] * a.n[5])[0]; if (!p) return;
    const a = (p.n[6] || 0) * Math.PI / 180 + (p.n[3] < p.n[5] ? Math.PI / 2 : 0); let n = [Math.sin(a), Math.cos(a)]; if (n[0] * (p.n[0] - mid[0]) + n[1] * (p.n[2] - mid[2]) < 0) n = [-n[0], -n[1]];
    const sill = p.n[1] - p.n[4] / 2, at = (d) => [p.n[0] + n[0] * d, sill, p.n[2] + n[1] * d], first = 0.12; let m = 0; for (; m < 8; m++) if (-ground(at(first + m * 0.3 + 0.2)) <= 0.24 * (m + 1)) break; if (!m || m > 7 || m > room - out.length) return;
    const rise = -ground(at(first + m * 0.3 + 0.2)) / (m + 1);
    for (let i = 1; i <= m; i++) { const c = at(first + 0.3 * (i - 0.5)), top = sill - i * rise, foot = sill + Math.min(...[-0.5, 0.5].map((s) => ground([c[0] + n[1] * s, sill, c[2] - n[0] * s]))) - 0.08; if (top - foot < 0.04) continue; out.push({ of: 'granite', form: 'box', n: [c[0], (top + foot) / 2, c[2], 1.15, top - foot, 0.31, a * 180 / Math.PI, 0, 0].map((v) => Math.round(v * 1000) / 1000) }); }
  });
  return out;
}

/** `named(b)`: the name of the thing a body is of, in small letters */
export function createHome(P, { floor, named }) {
  const H = {}, doors = new WeakMap(), door = (h) => { if (!doors.has(h) || doors.get(h).B !== h.B) doors.set(h, { B: h.B, d: doorOf(h) }); return doors.get(h).d; };
  const byRay = (x, d, far, not = null) => { let best = null; for (const b of P.bodies) { if (b === not || b.cloth) continue; const m = sub(b.p, x), k = Math.max(0, Math.min(far, dot(m, d))), c = sub(m, [d[0] * k, d[1] * k, d[2] * k]); if (dot(c, c) > b.r * b.r) continue; b.at.forEach((o, i) => { const h = ray(o, x, d, far); if (h && (!best || h.t < best.t)) best = { b, i, t: h.t, n: h.n }; }); } return best; };
  H.ray = byRay;
  // ---- doors
  /** the door within reach that they look toward: its hinge, or null */
  H.doorNear = (p, yaw) => {
    let best = null, s = Infinity; const f = [Math.sin(yaw), Math.cos(yaw)];
    for (const h of P.hinges) { if (!h.B || !h.A || !P.bodies.includes(h.B) || Math.hypot(h.B.p[0] - p[0], h.B.p[2] - p[2]) > h.B.r + NEAR) continue; const d = door(h); if (!d) continue;
      for (const o of h.B.at) for (const y of [0.5, 1.1]) { const c = nearest(o, [p[0], p[1] + y, p[2]]); if (c.d > NEAR) continue; const x = c.p[0] - p[0], z = c.p[2] - p[2], l = Math.hypot(x, z), to = l < 0.35 ? 1 : (x * f[0] + z * f[1]) / l; if (to < (H.isOpen(h) && c.d < 1.1 ? -0.4 : 0.35)) continue; const v = c.d - to * 0.5; if (v < s) { s = v; best = h; } } }
    return best;
  };
  /** walked into for a moment, a shut door gives */
  H.lean = (b, p, dt) => { const h = P.hinges.find((q) => q.B === b); if (!h || !door(h) || H.isOpen(h)) return false; h.leant = (h.leant || 0) + dt; if (h.leant < 0.2) return false; h.leant = 0; H.swing(h, p); return true; };
  H.isOpen = (h) => Math.abs(h.want ?? angleOf(h)) > 0.25;
  /** open it, away from whoever stands at p, or shut it: answers 'open' or 'shut' */
  H.swing = (h, p) => {
    if (H.isOpen(h)) h.want = 0; else {
      const d = door(h), c = mv(h.A.R, d.u), at = add(h.A.p, mv(h.A.R, h.la)), n = [c[2], 0, -c[0]];         // the way its free edge goes as it turns by more
      h.want = (dot(n, sub(p, at)) > 0 ? -1 : 1) * OPEN * Math.sign(h.way[1]); h.tried = false;
    }
    h.stuck = 0; return h.want ? 'open' : 'shut';
  };
  /** every small step: the doors that were asked to go somewhere go there, and are held there */
  H.drive = (dt, wake) => {
    for (const h of P.hinges) {
      if (!h.A || !h.B || !P.bodies.includes(h.B) || !P.bodies.includes(h.A)) continue;
      if (h.roped) { if (P.held === h.B.thing) { h.go = h.grip = 0; h.want = undefined; } else { h.want ??= angleOf(h); h.go = turnOf(h.want - angleOf(h)) * 3; h.grip = KEEPS; } continue; }          // (a rope opens it)
      if (h.want === undefined) { if (h.seen || h.A.wetness > 0 || !door(h)) { h.seen = true; continue; } const a = angleOf(h); h.want = Math.abs(a) < 0.12 ? 0 : a; }          // (it hangs shut on its latch, and stands where it was left: the wind does not swing it)
      const off = turnOf(h.want - angleOf(h)), far = Math.abs(off);
      if (far > 0.02) { if (!h.B.asleep || far > 0.06) { wake(h.B); } h.go = Math.max(-2.2, Math.min(2.2, off * 3)); h.grip = HAND; } else { h.go = off * 3; h.grip = KEEPS; }
      // what stands in its way stops it; opening, it tries the other way once, then stays where it came to
      if (far > 0.12 && Math.abs(h.rate || 0) < 0.12) { h.stuck = (h.stuck || 0) + dt; if (h.stuck > 0.5) { h.stuck = 0; if (h.want && !h.tried && far > OPEN * 0.7) { h.tried = true; h.want = -h.want; } else { h.want = angleOf(h); h.go = 0; } } } else h.stuck = 0;
    }
  };
  // ---- what one can sit or lie on
  const top = (x, z, y, not) => { const h = byRay([x, y, z], DOWN, y - floor(x, z) + 0.5, not); return h && h.n[1] > 0.95 ? { ...h, y: y - h.t } : null; };
  const rolls = (b) => P.hinges.some((h) => (h.A === b || h.B === b) && Math.abs(h.way[1]) < 0.5) || P.cords.some((c) => c.A === b || c.B === b);
  const SEAT = /chair|stool|bench|bed|sofa|couch|seat|throne|settle|armchair|mattress|cushion|bunk|cot\b/;
  /** within reach of someone at p who looks toward yaw: { b, i, x, how: 'sit' or 'lie', face (rad), local } or null */
  H.restNear = (p, yaw) => {
    const f = [Math.sin(yaw), Math.cos(yaw)]; let best = null;
    for (const a of [0, 0.35, -0.35, 0.8, -0.8]) for (const d of [0.35, 0.6, 0.85, 1.15, 1.45]) {
      const s = Math.sin(yaw + a), c = Math.cos(yaw + a), x = p[0] + s * d, z = p[2] + c * d, h = top(x, z, p[1] + 1.15); if (!h) continue; const up = h.y - p[1]; if (up < 0.22 || up > 0.56) continue;
      if (h.b.wetness > 0.05 || rolls(h.b) || !(h.b.m > 250 || SEAT.test(named(h.b)))) continue; const v = d + Math.abs(a) * 0.6; if (best && v >= best.v) continue;
      if (byRay([x, h.y + 0.05, z], UP, 0.85)) continue; const r = seatAt(x, z, h, p); if (r) best = { ...r, v };
    }
    return best;
  };
  function seatAt(x, z, h, p) {
    let soft = true; const level = (X, Z) => { const q = top(X, Z, h.y + 0.5); return q && q.y - h.y > -0.09 && q.y - h.y < (soft ? 0.24 : 0.06) ? q : null; }, run = (w, X, Z, most) => { let k = 0; while (k < most && level(X + w[0] * (k + 0.1), Z + w[1] * (k + 0.1))) k += 0.1; return k; };
    // the ways of the piece itself: along its own sides
    const R = h.b.at[h.i].m, ax = [[R[0], R[6]], [R[2], R[8]], [R[1], R[7]]].map(([a, b]) => [a, b, Math.hypot(a, b)]).filter((q) => q[2] > 0.5).map(([a, b, l]) => [a / l, b / l]), u = ax[0] || [1, 0], w = [-u[1], u[0]], span = [u, w].map((d) => { const a = run(d, x, z, 2.4), b = run([-d[0], -d[1]], x, z, 2.4); return { d, n: a + b, m: [x + d[0] * (a - b) / 2, z + d[1] * (a - b) / 2] }; });
    const [L, W] = span[0].n >= span[1].n ? span : [span[1], span[0]], mid = [x + (L.m[0] - x) + (W.m[0] - x), z + (L.m[1] - z) + (W.m[1] - z)], done = (at, how, face) => ({ b: h.b, i: h.i, x: [at[0], h.y, at[1]], how, face, local: tmv(h.b.R, sub([at[0], h.y, at[1]], h.b.p)), turn: tmv(h.b.R, [Math.sin(face), 0, Math.cos(face)]) });
    const bed = L.n >= 1.55 && W.n >= 0.55 && (W.n >= 0.75 || /bed|bunk|cot\b|mattress/.test(named(h.b))) && L.n <= 2.6 && W.n < 2.3;
    // the head goes to the end that has something standing at it (a wall, a board, a pillow); else to the end farther from the door they came by
    if (bed) { const end = (s) => { const q = byRay([mid[0], h.y + 0.25, mid[1]], [L.d[0] * s, 0, L.d[1] * s], L.n / 2 + 0.5), o = top(mid[0] + L.d[0] * s * (L.n / 2 - 0.05), mid[1] + L.d[1] * s * (L.n / 2 - 0.05), h.y + 0.5); return (q ? 2 : 0) + (o && o.y > h.y + 0.03 ? 3 : 0) + 0.1 * ((mid[0] - p[0]) * L.d[0] * s + (mid[1] - p[2]) * L.d[1] * s); }, s = end(1) >= end(-1) ? 1 : -1; const down = Math.min(0.87, L.n / 2); return done([mid[0] - L.d[0] * s * down, mid[1] - L.d[1] * s * down], 'lie', Math.atan2(-L.d[0] * s, -L.d[1] * s)); }          // (their feet at its foot; they look down the length of it)
    soft = false; if (Math.min(L.n, W.n) < 0.15) return null;
    // sitting: knees over an edge, nothing against them, and the back to whatever stands behind
    let best = null; for (const d of [u, w, [-u[0], -u[1]], [-w[0], -w[1]]]) {
      const e = run(d, x, z, 1.6), q = [x + d[0] * (e + 0.35), z + d[1] * (e + 0.35)], low = top(q[0], q[1], h.y + 0.3), drop = h.y - Math.max(floor(q[0], q[1]), low ? low.y : -Infinity); if (drop < 0.2 || byRay([x, h.y + 0.15, z], [d[0], 0, d[1]], e + 0.4)) continue;
      const back = byRay([x + d[0] * (e - 0.25), h.y + 0.3, z + d[1] * (e - 0.25)], [-d[0], 0, -d[1]], 1.1), v = (back ? 2 - back.t : 0) + 0.6 * ((p[0] - x) * d[0] + (p[2] - z) * d[1]) / (Math.hypot(p[0] - x, p[2] - z) || 1); if (!best || v > best.v) best = { v, d, e };
    }
    if (!best) return null; const { d, e } = best, side = [-d[1], d[0]], a = run(side, x, z, 0.6), b = run([-side[0], -side[1]], x, z, 0.6), over = a + b < 1 ? (a - b) / 2 : 0, back = Math.min(0.24, (e + run([-d[0], -d[1]], x, z, 0.5)) / 2);
    return done([x + d[0] * (e - back) + side[0] * over, z + d[1] * (e - back) + side[1] * over], 'sit', Math.atan2(d[0], d[1]));
  }
  // ---- setting down
  /** where what is carried could stand, near where they look: { p: its middle there, on } or null (it falls, as it did) */
  H.placeFor = (b, p, yaw, pitch) => {
    const from = [p[0], p[1] + 1.5, p[2]], cp = Math.cos(pitch), look = [Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp], tall = b.hi - b.lo, mid = (b.hi + b.lo) / 2 - b.p[1]; let wx = 0, wz = 0;
    for (const o of b.at) { wx = Math.max(wx, Math.abs(o.p[0] - b.p[0]) + Math.min(o.r, 0.6)); wz = Math.max(wz, Math.abs(o.p[2] - b.p[2]) + Math.min(o.r, 0.6)); } const foot = Math.min(0.22, Math.max(0.02, Math.min(wx, wz) * 0.45)); let best = null;
    for (let d = 0.4; d <= 1.5; d += 0.1) { const x = p[0] + Math.sin(yaw) * d, z = p[2] + Math.cos(yaw) * d; let y = p[1] + 2.1;
      for (let k = 0; k < 7; k++) { const h = byRay([x, y, z], DOWN, y - p[1] - 0.12, b); if (!h) break; const at = y - h.t; y = at - 0.03; if (h.n[1] < 0.97) continue;
        const roof = byRay([x, at + 0.01, z], UP, tall + 0.03, b); if (roof) continue; if (![[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, c]) => { const q = byRay([x + a * foot, at + 0.05, z + c * foot], DOWN, 0.08, b); return q && Math.abs(0.05 - q.t) < 0.02; })) continue;
        const q = sub([x, at + tall / 2, z], from), l = Math.hypot(...q), v = 1 - dot(q, look) / l + d * 0.02; if (v < 0.16 && (!best || v < best.v)) best = { v, p: [x, at + tall / 2 - mid + 0.004, z], on: h.b }; } }
    return best;
  };
  return H;
}
