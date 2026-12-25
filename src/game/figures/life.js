// life.js — WHAT A BODY DOES BY ITSELF. The stride (../gait.js) puts the feet down; this is laid over it, on the finer bones
// (./bones.js): breath, the weight going from one foot to the other, eyes that settle on one thing and then another, a blink,
// fingers at rest or shut on what they hold, toes that bend as the heel lifts, hands that trail behind the arm, the back
// leaning into a start and out of a stop. Nothing here moves a foot: a foot on the floor stays where it was put.
import { ss } from './flesh-read.js';

const ease = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export function lively({ rig, B, eyes, scale = 1, seed = 1, stoop = 0 }) {
  const n = B.node, { torso, head, arms, legs } = rig, face = eyes[0].material.userData.figure, m = { t: 10 * hash(seed), v: 0, a: 0, still: 1, blink: 1 + 3 * hash(seed + 1), shut: 0, gx: 0, gy: 0, tx: 0, ty: 0, next: 1, k: 0, fist: 0, hand: [0, 0], was: [0, 0], turn: 0 };
  let closed = false;
  rig.after = (p, body, dt) => {
    m.t += dt; const t = m.t, sp = Math.hypot(body.v[0], body.v[2]) / scale, on = body.grounded && !body.flying && !(body.dashT > 0) && !body.seated, d = Math.max(dt, 1e-3);
    // the back leans into a start, and out of a stop; it bends more in the chest than at the waist
    const fwd = (body.v[0] * Math.sin(body.yaw) + body.v[2] * Math.cos(body.yaw)) / scale; if (dt > 0) { m.a = ease(m.a, on ? Math.max(-14, Math.min(14, (fwd - m.v) / d)) : 0, 7, dt); m.v = fwd; } torso.rotation.x += 0.011 * m.a; head.rotation.x -= 0.006 * m.a;
    // standing: the weight over one foot and then the other, slowly; the shoulders answer the hips, the head stays level
    m.still = ease(m.still, on && sp < 0.15 ? 1 : 0, 3, dt); const s = m.still, w = Math.sin(t * 0.41 + 0.8 * Math.sin(t * 0.17)), k = m.k = ease(m.k, body.speaks || 0, 8, dt);
    torso.rotation.z += 0.026 * s * w; torso.rotation.y += 0.03 * s * Math.sin(t * 0.29 + 1); head.rotation.z -= 0.022 * s * w; head.rotation.y += 0.05 * s * Math.sin(t * 0.23) * (1 - k);
    // breath: deeper and quicker for having run
    m.puff = ease(m.puff || 0, Math.min(1, sp / 7), sp > 3 ? 0.35 : 0.12, dt); m.air = (m.air || 0) + dt * (1.55 + 2.6 * m.puff); const br = Math.sin(m.air), big = 0.006 + 0.010 * m.puff; n.chest.scale.set(1 + big * 0.7 * br, 1 + big * 0.3 * br, 1 + big * 1.9 * br);
    for (const a of arms) { const side = a.side, q = a === arms[0] ? 0 : 1, c = n['clav' + 'LR'[q]], sw = a.shoulder.rotation.x; c.rotation.z = side * (0.03 * br * (0.5 + m.puff) + 0.10 * ss(0.6, 2, Math.abs(a.shoulder.rotation.z))); c.rotation.y = side * 0.16 * sw;
      // the hand is late: it trails the arm that swings it
      const rate = dt > 0 ? (sw + a.elbow.rotation.x - m.was[q]) / d : 0; if (dt > 0) m.was[q] = sw + a.elbow.rotation.x; m.hand[q] = ease(m.hand[q], Math.max(-0.45, Math.min(0.45, -0.055 * rate)), 14, dt); const h = q === 1 && closed ? 0 : 1; a.hand.rotation.x = h * (m.hand[q] - 0.05); a.hand.rotation.z = h * side * -0.05;
      // the fingers: a little bent, each its own; a running hand is half shut; a hand that holds is a fist
      if (q === 1) m.fist = ease(m.fist, closed ? 1 : 0, 18, dt); const f = q === 1 ? m.fist : 0, run = 0.45 * ss(2.5, 6, sp) + (body.seated ? 0.35 : 0), L = 'LR'[q];
      for (let i = 2; i <= 5; i++) { const lazy = 0.17 + 0.06 * (i - 2) + run + 0.05 * Math.sin(t * 0.6 + i * 1.3 + q * 2); n[`f${i}a${L}`].rotation.set(0.03 * (i - 3.4) * (1 - f), 0, -side * (lazy * (1 - f) + 1.28 * f)); n[`f${i}b${L}`].rotation.z = -side * (lazy * 1.35 * (1 - f) + 1.62 * f); }
      n[`f1a${L}`].rotation.set(0.12 * run - 0.45 * f, 0, -side * (0.1 + 0.2 * run + 0.75 * f)); n[`f1b${L}`].rotation.z = -side * (0.12 + 0.5 * run + 0.9 * f); }
    // the toes stay on the floor as the heel leaves it
    for (const l of legs) { const f = l.side > 0 ? p.legL : p.legR; n['toe' + (l.side > 0 ? 'L' : 'R')].rotation.x = on ? -Math.min(0.75, Math.max(0, f.foot) * 0.8) : 0.05; }
    // who has come: the eyes go first, and the head after them
    m.turn = ease(m.turn, body.look || 0, 5, dt); head.rotation.y += m.turn; torso.rotation.y += 0.15 * m.turn;
    if (t > m.next) { m.next = t + 0.7 + 2.6 * hash(t); const wide = body.look ? 0.05 : 0.17; m.tx = (hash(t + 3) - 0.5) * 2 * wide; m.ty = (hash(t + 5) - 0.55) * wide; } m.gx = ease(m.gx, m.tx + 0.35 * ((body.look || 0) - m.turn), 30, dt); m.gy = ease(m.gy, m.ty, 30, dt); face.uGaze.value.set(m.gx, m.gy);
    if (t > m.blink) { m.shut = 1; m.blink = t + (hash(t) < 0.15 ? 0.25 : 1.6 + 4.2 * hash(t + 9)); } m.shut = Math.max(0, m.shut - dt / 0.16); const lid = Math.sin(Math.PI * m.shut) ** 0.7 || 0;
    for (const L of 'LR') { n['lid' + L].rotation.x = -0.055 * (1 - lid) + 0.62 * lid + 0.25 * Math.max(0, -m.gy); n['under' + L].rotation.x = -0.035 - 0.10 * lid; n['brow' + L].position.y = B.rest['brow' + L].y + 0.0016 * k * Math.sin(t * 2.1); }
    // they speak: the jaw, the head, a hand
    n.jaw.rotation.x = -0.035 + k * (0.05 + 0.045 * Math.sin(t * 13) + 0.035 * Math.sin(t * 7.7));
    if (stoop) { torso.rotation.x += stoop; head.rotation.x -= 0.72 * stoop; arms[0].shoulder.rotation.x -= stoop * 0.5; arms[0].elbow.rotation.x -= stoop; }
    if (k > 0.01) { const r = arms[1]; head.rotation.x += 0.05 * k * Math.sin(t * 2.7); head.rotation.z += 0.045 * k * Math.sin(t * 1.3); r.shoulder.rotation.x -= k * (0.42 + 0.12 * Math.sin(t * 1.9)); r.elbow.rotation.x -= k * (0.85 + 0.2 * Math.sin(t * 2.3 + 1)); }
  };
  return { fist(on) { closed = on; } };
}
