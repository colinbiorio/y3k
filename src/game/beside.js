// beside.js — IT WALKS WITH YOU (GAME.md: "a person's presence travels with them, as their companion", decided 14 November
// 2026, built 24 December). Whoever is talked to on this page could already be talked to in the game, and answered from
// nowhere: here it has a body there, one of light (./bodies/light.js), and goes where the person goes.
//
//  - It keeps to one side and a little ahead, where the eye behind the body can see it; it lags as someone walking with you
//    does, hurries when it is left, and in a fight stands back to back with them, watching where their guard does not reach (b.warding).
//  - It feels what the orb feels (../body.js heart: the mood, the colours, its voice as it speaks), and turns to the
//    person when either of them is speaking, or to whoever else is.
//  - It is light: walls do not hold it, nothing can strike it, and it carries nothing.
//  - The numbers are here, with no page and no three (the suite runs them); beside-art.js draws them.
export const SIDE = 1.45, AHEAD = 0.7, BACK = 0.9;   // m: to the side, ahead of them as they stand; behind them in a fight
export const LEFT = 45;                               // m: left further behind than this, it is simply there again
export const CLEAR = 0.8;                              // m: how far it keeps in front of a picture
const TAU = 2 * Math.PI, turn = (d) => d - TAU * Math.round(d / TAU), ease = (r, dt) => 1 - Math.exp(-r * dt);

export function createBeside() {
  const b = { p: null, v: [0, 0, 0], yaw: 0, grounded: true, flying: false, dashT: 0, speaks: 0, still: 0 };
  let way = 0;                                        // the way they are going, held through a glance aside
  // what it was told to do by its own mind (../there.mjs WALKS), until it is done: { to, t, at: [x, z], see: [x, z] }
  let act = null;
  const HOLD = { round: 7, up: 9, look: 7 };           // s: how long each of these lasts
  // `at`: where to, for `stand` (its ring in the journey, journey.js: it goes there and stays until it is told otherwise)
  b.go = (to, see = null, at = null) => { act = b.p && to !== 'beside' ? { to, t: 0, at: at && [...at], see } : null; };
  b.move = (at) => { if (act?.to === 'stand') act.at = [...at]; };
  // AT THEIR BACK (combat.js WARD): the way a bolt comes from that their guard does not cover. It is there before it, for a moment.
  let ward = null;
  b.warding = () => !!ward;
  b.at = () => act?.to || 'beside'; b.sees = () => (act?.to === 'look' ? act.see : null);
  /** `body`: the person's (body.js); `floor(x, z)`: how high the ground is there; `speaking`: either of them is; `fight`;
   *  `other`: someone else who is speaking, [x, z]; `sheet`: the middle of a picture standing before them, [x, z], turned
   *  to them as the town's are: it stays on their side of it; `side`: nearer, where the picture is narrow. */
  b.step = (dt, body, { floor = () => 0, speaking = false, fight = false, other = null, sheet = null, side = SIDE, from = null } = {}) => {
    const [x, y, z] = body.p, hv = Math.hypot(body.v[0], body.v[2]);
    if (!b.p) way = body.yaw;
    b.still = hv < 0.4 ? b.still + dt : 0;
    const to = hv > 0.6 ? Math.atan2(body.v[0], body.v[2]) : body.yaw;
    if (hv > 0.6 || b.still > 1.2) way += turn(to - way) * ease(hv > 0.6 ? 3 : 1.6, dt);
    if (from) ward = { d: from, t: 0.8 }; else if (ward && (ward.t -= dt) <= 0) ward = null;
    if (act) {
      act.t += dt;
      const off = b.p ? Math.hypot(b.p[0] - x, b.p[2] - z) : 0;
      if (fight || act.t > (HOLD[act.to] || Infinity) || ((act.to === 'ahead' || act.to === 'wait') && (off > 32 || (act.to === 'ahead' && act.t > 5 && off < 3)))) act = null;
    }
    const by = act?.to;
    if (by === 'close') side = 0.85;
    const s = Math.sin(way), c = Math.cos(way), ahead = fight ? -BACK : hv > 0.6 ? 0.15 : AHEAD;
    let tx = x - c * side + s * ahead, tz = z + s * side + c * ahead;                    // their right is (-cos, sin)
    if (sheet) {
      const nx = x - sheet[0], nz = z - sheet[1], n = Math.hypot(nx, nz), on = n > 0.01 ? ((tx - sheet[0]) * nx + (tz - sheet[1]) * nz) / n : 9;
      if (n < 5 && on < CLEAR) { tx += nx / n * (CLEAR - on); tz += nz / n * (CLEAR - on); }
    }
    if (by === 'stand') [tx, tz] = act.at;
    if (by === 'ahead' || by === 'wait') { act.at ||= by === 'wait' ? [b.p[0], b.p[2]] : [x + Math.sin(way) * 9 - c * 1.2, z + Math.cos(way) * 9 + s * 1.2]; [tx, tz] = act.at; }
    if (by === 'round') { const a = way - Math.PI / 2 + TAU * Math.min(1, act.t / 6); tx = x + Math.sin(a) * 2; tz = z + Math.cos(a) * 2; }
    if (ward) { tx = x + ward.d[0] * 0.95; tz = z + ward.d[1] * 0.95; }
    // how high: with them in the air or on a floor above the ground, else on its own ground
    b.floorY = floor(b.p ? b.p[0] : x, b.p ? b.p[2] : z);          // (what a robe hangs over: bodies/common.js)
    const under = floor(x, z), up = body.flying || y - under > (body.grounded ? 0.25 : 1.2), ty = up ? y : floor(b.p ? b.p[0] : tx, b.p ? b.p[2] : tz) + (by === 'up' ? 2.4 : 0);
    if (!b.p || Math.hypot(tx - b.p[0], ty - b.p[1], tz - b.p[2]) > LEFT) { b.p = [tx, up ? y : floor(tx, tz), tz]; b.v = [body.v[0], 0, body.v[2]]; b.yaw = way; return; }
    if (dt <= 0) return;
    // it goes to its place at a walk's ease: as fast as they go, and more the further it is behind; close enough is close enough
    const dx = tx - b.p[0], dz = tz - b.p[2], d = Math.hypot(dx, dz), near = (hv < 0.4 || act?.at) && by !== 'round' && d < 0.3;
    const top = ward ? Math.min(14 * d, 40) : near ? 0 : by === 'stand' ? Math.min(2.6 * d, 8) : by === 'ahead' || by === 'wait' ? Math.min(2.2 * d, 4.5) : Math.min(hv * 1.1 + 2.2 * d, 90), k = ease(ward ? 30 : 5, dt);
    b.v[0] += ((d > 1e-6 ? dx / d : 0) * top - b.v[0]) * k; b.v[2] += ((d > 1e-6 ? dz / d : 0) * top - b.v[2]) * k;
    b.p[0] += b.v[0] * dt; b.p[2] += b.v[2] * dt;
    const was = b.p[1]; b.p[1] += (ty - b.p[1]) * ease(up ? 7 : 10, dt); b.v[1] = (b.p[1] - was) / dt;
    b.flying = !!body.flying; b.grounded = by !== 'up' && (!up || !!body.grounded);
    // which way it faces: where it goes; standing, to whoever speaks; else, after a while, to them, and between times ahead
    const mine = Math.hypot(b.v[0], b.v[2]), seen = other && !speaking ? other : speaking || b.still > 5 ? [x, z] : null;
    const want = ward ? Math.atan2(ward.d[0], ward.d[1]) : by === 'look' && act.see ? Math.atan2(act.see[0] - b.p[0], act.see[1] - b.p[2]) : by === 'round' || ((by === 'ahead' || by === 'wait' || by === 'stand') && mine < 1.2) ? Math.atan2(x - b.p[0], z - b.p[2]) : fight && mine < 2.5 ? way + Math.PI : mine > 1.2 ? Math.atan2(b.v[0], b.v[2]) : seen ? Math.atan2(seen[0] - b.p[0], seen[1] - b.p[2]) : way;
    b.yaw += turn(want - b.yaw) * ease(ward ? 20 : mine > 1.2 ? 6 : 2.6, dt);
  };
  b.shift = (dx, dy, dz) => { if (b.p) { b.p[0] -= dx; b.p[1] -= dy; b.p[2] -= dz; } for (const q of [act?.at, act?.see]) if (q) { q[0] -= dx; q[1] -= dz; } };
  return b;
}

// the orb's own colours, as a body of light wears them: [within, at its edges]. `preview`: ../body.js SCHEMES. A pale world
// hides a pale light, so there the same hues are worn deeper; in the dark, brighter.
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), hex = (c) => '#' + c.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('');
export function hueTo(h, light, least, most) {           // the hue kept; its lightness set, and its strength held between two
  const c = rgb(h), hi = Math.max(...c), lo = Math.min(...c), d = hi - lo;
  if (d < 0.012) return hex([light, light, light]);     // a grey has no hue to keep
  const w = Math.min(Math.max(least, Math.min(most, d)), 2 * Math.min(light, 1 - light));
  return hex(c.map((v) => light + ((v - lo) / d - 0.5) * w));
}
export function tintsOf(preview, pale = false) {
  const p = (Array.isArray(preview) ? preview : []).filter((c) => /^#[0-9a-f]{6}$/i.test(c)), [a, b] = p.length < 4 ? ['#ffd9ec', '#d9ecff'] : [p[1], p[2]];
  return pale ? [hueTo(a, 0.8, 0.16, 0.34), hueTo(b, 0.5, 0.34, 0.62)] : [hueTo(a, 0.9, 0.1, 0.2), hueTo(b, 0.74, 0.3, 0.5)];
}
// what the orb feels, as this body can hold itself (bodies/light.js MOODS)
export const moodOf = (name) => ({ listening: 'listening', wondering: 'listening', thinking: 'thinking', glitch: 'thinking', excited: 'excited', tender: 'tender' }[name] || 'calm');
