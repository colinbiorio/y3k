// seshem-life.js — HOW SESHEM LIVES, which passes for no mind (his is in ../../gods.mjs). He is a hound, and his name means to lead. He
// knows the way from anywhere to anywhere here (paths.js). He comes to meet whoever has arrived; whoever stays by him a moment he takes to
// see something, and whoever asks him for a place he takes there. He goes ahead, no farther than he can be seen, looks back, and waits.
// His feet leave a light where they were, for whoever has lost sight of him.
//
// NOTHING CAN BE DONE TO HIM: he is not there. By the time a thing comes down he is two steps aside and has bowed to play. He runs after
// what was thrown, to where it falls and back. A bell he answers, his nose to the sky. Whoever pulls at him finds him coming already. Struck
// at again and again, he runs rings round whoever does it.
//
// No page, no three: the suite follows him through the city (test/city.test.mjs). The frame is plan.js's.
import { lineTo } from './plan.js';
import { findWay, footing, nearestRoom, roomAt, straight, wayLong } from './paths.js';

const PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrap = (v) => v - 2 * PI * Math.round(v / (2 * PI)), ease = (dt, s) => 1 - Math.exp(-dt / s), LAMP = 4;
export const SWIFT = 11;          // m/s, at his fastest
/** Where he can take somebody: a place to stand, and what to look at from there. The words are the ones his mind is given (gods.mjs). */
export const LEADS = {
  landing: { at: [-175, 3], see: [-240, 1, 0] }, geru: { at: [-184.6, 10.4], see: [-193, -3, 10.6] }, garden: { at: [-100, 44], see: [-100, 1, 30] }, gate: { at: [-13, 2], see: [0, 16, 0] }, hall: { at: [33, 0.6], see: [48, 12, 5] }, obelisks: { at: [96.5, 47.5], see: [113, 24, 8.5] },
  lake: { at: [200, 70.6], see: [208, -1, 114] }, south: { at: [97, 80], see: [96, 14, 92] }, khonsu: { at: [-62, 299], see: [-62, 10, 286] }, town: { at: [-158.5, 66], see: [-158.5, 2.4, 80] },
};
export const LEAD_IDS = Object.keys(LEADS);
// where he likes to be when nobody wants him: in sight of who comes and goes
export const HAUNTS = [{ at: [-141, 4.6], yaw: -PI / 2, pose: 'lie' }, { at: [-104, -4.4], yaw: -PI / 2, pose: 'sit' }, { at: [-62, 4.2], yaw: -PI / 2, pose: 'lie' }, { at: [-19, -4.6], yaw: -PI / 2, pose: 'sit' }, { at: [24, 2.6], yaw: -PI / 2, pose: 'lie' }, { at: [92, 64], yaw: 2.6, pose: 'sit' }, { at: [180, 71], yaw: 0, pose: 'lie' }];
// what he shows somebody who has not asked: the near things first, then the far
const TOUR = ['gate', 'hall', 'lake', 'south', 'khonsu', 'town', 'garden', 'geru'];

/** `D`: his body (seshem.js), or for the suite anything with its `S` and `update`. `who`, `seen`, `tell`, `rand`: gods.js. */
export function createSeshemLife({ D, who, eye = null, seen, tell = () => {}, rand }) {
  const S = D.S, g = { mode: 'rest', haunt: HAUNTS[0], way: [], t: 30, heed: 0, met: false, by: 0, shown: [], lead: null, calm: 99, hits: 0, act: null, actT: 0, leap: null, joy: 0, wait: 0, back: 0, sing: 0, stuck: 0, wasAt: [0, 0], look: null }; let clock = 0, night = 0;
  S.ground = (a, c, y) => footing(a, c, y); const flat = (a, c) => Math.hypot(a - S.p.x, c - S.p.z), whoFar = () => flat(who.p.x, who.p.z), yawTo = (a, c) => Math.atan2(a - S.p.x, c - S.p.z), low = () => who.here && Math.abs(who.p.y - S.p.y) < 4;
  const face = (yaw, dt, most = 4) => { S.yaw = wrap(S.yaw + clamp(wrap(yaw - S.yaw), -most * dt, most * dt)); }, line = (of, more) => tell({ type: 'line', id: 'seshem', of, ...more }), sound = (of) => tell({ type: 'hound', of, at: S.p });
  const send = (a, c) => { const w = findWay([S.p.x, S.p.z], [a, c]); g.way = w || []; return !!w; };
  function lay(h) { g.haunt = h; g.mode = 'rest'; g.way = []; g.lead = null; S.v = 0; S.p.set(h.at[0], footing(...h.at, 0), h.at[1]); D.set?.(S.p, h.yaw, h.pose); S.yaw = h.yaw; S.pose = h.pose; g.t = rand(40, 90); }
  lay(HAUNTS[0]);

  // ---- along his way at a speed; true when he is there. He leans into a turn, slows for one he cannot make, and keeps out of walls
  function run(dt, top) {
    const p = g.way[0]; if (!p) { S.v += (0 - S.v) * ease(dt, 0.12); return true; } const d = flat(...p), last = g.way.length === 1; if (d < (last ? 0.3 : 0.45 + S.v * 0.1)) { g.way.shift(); if (!g.way.length) return true; return false; }
    const off = wrap(yawTo(...p) - S.yaw), left = last ? d : d + 6, want = Math.min(top, 0.5 + left * 2.4) * (Math.abs(off) > 1.2 ? 0.12 : Math.max(0.3, Math.cos(off))); S.v += (want - S.v) * ease(dt, want > S.v ? 0.35 : 0.16); face(yawTo(...p), dt, S.v > 4 ? 5.5 : 6.5); const st = Math.min(S.v * dt, d); let a = S.p.x + Math.sin(S.yaw) * st, c = S.p.z + Math.cos(S.yaw) * st;
    if (!roomAt(a, c)) { const da = ((p[0] - S.p.x) / d) * st, dc = ((p[1] - S.p.z) / d) * st, q = [[S.p.x + da, S.p.z + dc], [S.p.x + Math.sign(da) * st, S.p.z], [S.p.x, S.p.z + Math.sign(dc) * st]].find((x) => roomAt(...x)); S.v *= 0.9; if (!q) { S.v = 0; const end = g.way[g.way.length - 1]; send(...end); return false; } [a, c] = q; } S.p.x = a; S.p.z = c; S.pose = 'stand';
    g.stuck += dt; if (g.stuck > 2) { g.stuck = 0; if (flat(...g.wasAt) < 0.3 && S.v > 0.2) { const end = g.way[g.way.length - 1], r = nearestRoom(S.p.x, S.p.z); if (r) { S.p.x = r[0]; S.p.z = r[1]; } send(...end); } g.wasAt = [S.p.x, S.p.z]; } return false;
  }
  const stand = (dt, pose = 'stand') => { S.v += (0 - S.v) * ease(dt, 0.12); if (S.v < 0.05) S.v = 0; S.pose = pose; };
  function leap(a, c, then, T = 0.3) { g.leap = { from: [S.p.x, S.p.y, S.p.z], to: [a, footing(a, c, S.p.y), c], t: 0, T, then }; }
  const act = (secs, fn) => { g.act = fn; g.actT = secs; };

  // ---- to lead somebody: ahead, never out of their sight; back for them once or twice; then he lets them be
  function lead(id) {
    const L = LEADS[id]; if (!L) return false; if (Math.hypot(who.p.x - L.at[0], who.p.z - L.at[1]) < 7) { line('here', { place: id }); act(3, (dt) => { stand(dt, 'sit'); face(yawTo(L.see[0], L.see[2]), dt); }); g.look = L.see; return true; }
    if (!send(...L.at)) return false; g.act = null; g.mode = 'lead'; g.lead = id; g.wait = 0; g.back = 0; g.heed = Math.min(g.heed, 1.2); g.look = null; if (!g.shown.includes(id)) g.shown.push(id); line('lead', { place: id }); sound('yap'); return true;
  }
  function leading(dt, d) {
    const L = LEADS[g.lead]; if (g.back === 1) {          // he has gone back for them
      if (d < 4 || !low()) { g.back = 2; g.wait = 0; send(...L.at); S.wag = 1; return; } if (!g.way.length || Math.hypot(who.p.x - g.way[g.way.length - 1][0], who.p.z - g.way[g.way.length - 1][1]) > 6) if (!send(who.p.x, who.p.z)) { over(); return; } run(dt, 7); return; }
    if (!g.way.length || flat(...L.at) < 0.5) { if (d > 11) { stand(dt); face(yawTo(who.p.x, who.p.z), dt); waiting(dt, d); return; } const id = g.lead; g.lead = null; g.mode = 'show'; g.t = 22; g.came = true; g.look = L.see; line('there', { place: id }); return; }
    const room = night > 0.5 || who.inHall ? 9 : 12, behind = wayLong([S.p.x, S.p.z], g.way) > wayLong([who.p.x, who.p.z], g.way) + 2;          // (somebody who has gone past him is no reason to wait)
    if (d > room && !behind) { if (aside(dt)) { g.moved = true; return; } stand(dt); face(yawTo(who.p.x, who.p.z), dt); waiting(dt, d); return; } if (g.moved) { g.moved = false; g.asideT = 0; send(...L.at); } g.wait = Math.max(0, g.wait - dt * 3);
    run(dt, d < 5 || behind ? Math.min(SWIFT, Math.max(3.2, who.speed + 2.2)) : Math.min(SWIFT, Math.max(1.5, who.speed + 0.5)));
  }
  // he does not wait where the one he waits for stands before him, to the eye behind their shoulder: he steps out to one side
  function aside(dt) {
    if (!eye || (g.asideT || 0) > 2.5) return false; const at = yawTo(eye.p.x, eye.p.z) + PI, by = Math.atan2(who.p.x - eye.p.x, who.p.z - eye.p.z), off = wrap(at - by), far = Math.hypot(who.p.x - eye.p.x, who.p.z - eye.p.z); if (far < 0.5 || Math.abs(off) > 1.0 / far) return false;
    for (const s of off < -0.12 ? [-1, 1] : [1, -1]) { const q = [S.p.x + Math.cos(at) * s * 0.8, S.p.z - Math.sin(at) * s * 0.8]; if (!roomAt(...q) || (g.side && g.side !== s && g.moved)) continue; g.side = s; g.asideT = (g.asideT || 0) + dt; const y = yawTo(...q); face(y, dt, 7); S.pose = 'stand'; S.v += (2.4 - S.v) * ease(dt, 0.2); const st = S.v * dt, a = S.p.x + Math.cos(at) * s * st, c = S.p.z - Math.sin(at) * s * st; if (roomAt(a, c)) { S.p.x = a; S.p.z = c; } return true; } return false;
  }
  function waiting(dt, d) { S.prick = 1; S.wag = g.wait < 3 ? 0.6 : 0; if (who.speed > 0.8 && d < 60) g.wait += dt * 0.4; else g.wait += dt; if (g.wait > 9 && g.back === 0) { g.back = 1; sound('yap'); send(who.p.x, who.p.z); } else if (g.wait > 16 || d > 140) over(); }
  function over() { g.lead = null; g.back = 0; home(); }
  // where he sits down to be met: before somebody and a little to their left, so that they do not stand in their own light
  function beside() { const s = Math.sin(who.yaw), k = Math.cos(who.yaw); for (const [f, l] of [[2.3, 1.5], [2.3, -1.5], [2.6, 0], [0, 2]]) { const q = [who.p.x + s * f + k * l, who.p.z + k * f - s * l]; if (roomAt(...q) && Math.abs(footing(...q, who.p.y) - who.p.y) < 1) return q; } return [who.p.x, who.p.z]; }
  // to one of his places, not far from whoever is here; when nobody sees him go he is simply there
  function home() { const list = HAUNTS.filter((h) => h !== g.haunt), h = list.reduce((b, x) => { const v = Math.abs(Math.hypot(x.at[0] - who.p.x, x.at[1] - who.p.z) - 16) + rand(0, 14); return !b || v < b.v ? { x, v } : b; }, null).x; if (flat(...h.at) > 40 && !seen(S.p, 0.6) && !seen({ x: h.at[0], y: 0, z: h.at[1] }, 0.6, 90)) { lay(h); return; } g.haunt = h; g.act = null; g.mode = send(...h.at) ? 'go' : 'rest'; }
  const bow = (secs = 1.6) => act(secs, (dt) => { stand(dt, 'bow'); face(yawTo(who.p.x, who.p.z), dt, 7); S.wag = 1; S.pant = 1; });
  // round and round whoever it is, as fast as he can
  function rings(secs = 7) { const side = rand() < 0.5 ? 1 : -1; act(secs, (dt) => { const a0 = Math.atan2(S.p.x - who.p.x, S.p.z - who.p.z) + side * 0.6; let p = null; for (const r of [4.6, 3.4, 2.4]) { const q = [who.p.x + Math.sin(a0) * r, who.p.z + Math.cos(a0) * r]; if (roomAt(...q)) { p = q; break; } } if (!p) { g.actT = 0; return; } g.way = [p, [p[0] + 1, p[1]]]; run(dt, 9.5); g.way = []; S.wag = 0.6; if (g.actT < 0.1) bow(); }); }

  return {
    g, S, D, lay, lead,
    update(dt, t, body, dark = 0) {
      clock = t; night = dark; const d = whoFar(); g.calm += dt; if (g.calm > 25) g.hits = 0; g.heed = Math.max(0, g.heed - dt); g.joy = Math.max(0, g.joy - dt); S.prick = 0; S.wag = g.joy > 0 ? 1 : 0; S.howl = 0; S.pant = S.v > 6 || g.joy > 2 ? 1 : 0;
      if (g.leap) { const L = g.leap; L.t += dt; const u = Math.min(1, L.t / L.T); S.p.set(L.from[0] + (L.to[0] - L.from[0]) * u, L.from[1] + (L.to[1] - L.from[1]) * u + 1.5 * u * (1 - u), L.from[2] + (L.to[2] - L.from[2]) * u); S.air = 1; if (u >= 1) { S.air = 0; g.leap = null; L.then?.(); } }
      else {
        if (g.act) { g.actT -= dt; g.act(dt, d); if (g.actT <= 0) { g.act = null; if (g.mode === 'lead' && g.lead) send(...LEADS[g.lead].at); } }
        else if (g.heed > 0) { stand(dt, S.pose === 'sit' || d < 5 ? 'sit' : 'stand'); face(yawTo(who.p.x, who.p.z), dt); S.prick = 1; if (d > 4.5 && low()) { if (!g.way.length) send(who.p.x, who.p.z); if (g.way.length) run(dt, 5); } else if (g.mode !== 'lead') g.way = []; }
        else if (g.mode === 'lead') leading(dt, d);
        else if (g.mode === 'show') { stand(dt, 'sit'); face(d < 3 ? yawTo(who.p.x, who.p.z) : yawTo(g.look[0], g.look[2]), dt, 3); g.t -= dt; company(dt, d); if (g.t <= 0 || d > 40) home(); }
        else if (g.mode === 'meet') { if (!low() || d > 60) home(); else if (flat(...(g.to = beside())) > 0.7) { const e = g.way[g.way.length - 1]; if (!e || Math.hypot(e[0] - g.to[0], e[1] - g.to[1]) > 1) if (!send(...g.to)) { home(); } S.wag = 0.5; run(dt, d > 9 ? 8 : 3.4); } else { g.way = []; g.mode = 'show'; g.came = false; g.look = [who.p.x, 1.5, who.p.z]; g.t = 16; g.joy = 3; S.v = 0; line('meet'); } }
        else if (g.mode === 'go') { if (run(dt, d < 30 ? 3 : 5)) { g.mode = 'rest'; g.t = rand(60, 130); } }
        else { stand(dt, g.haunt.pose); face(g.haunt.yaw, dt, 2); if (flat(...g.haunt.at) > 1.5) { g.mode = send(...g.haunt.at) ? 'go' : 'rest'; } g.t -= dt; company(dt, d); if (!g.met && who.here && low() && d < 38 && clock > 4 && (straight([S.p.x, S.p.z], [who.p.x, who.p.z]) || d < 14)) { g.met = true; g.mode = 'meet'; sound('yap'); } else if (g.t <= 0) home(); }
        S.p.y += (footing(S.p.x, S.p.z, S.p.y) - S.p.y) * ease(dt, 0.07);
      }
      S.v = Math.max(0, S.v);
      // what he looks at: whoever is near or is being led; what he has brought them to see; else down his way
      const e = g.look && (g.mode === 'show' || g.act) && d > 3 && Math.sin(t * 0.8) > -0.3 ? g.look : null; if (e) S.look.set(...e); else if (d < 16 && g.mode !== 'go' && !(g.mode === 'lead' && S.v > 1 && Math.sin(t * 1.3) < 0.55)) S.look.set(who.head.x, who.head.y, who.head.z); else S.look.set(S.p.x + Math.sin(S.yaw + 0.5 * Math.sin(t * 0.31)) * 9, S.p.y + 0.8, S.p.z + Math.cos(S.yaw + 0.5 * Math.sin(t * 0.31)) * 9);
      S.wide = 0.2 + 0.75 * night; S.shine = 0.7 * clamp((night - 0.3) * 2, 0, 1); S.lamp = LAMP * clamp((night - 0.2) * 1.6, 0, 1); if (g.sing > 0) { g.sing -= dt; S.howl = g.sing > 0.35 ? 1 : 0; } return d;
    },
    mark(m) { if (g.leap) return null; const s = Math.sin(S.yaw), k = Math.cos(S.yaw), h = S.p.y + (S.pose === 'lie' ? 0.25 : 0.55); m.a = [S.p.x - s * 0.3, h, S.p.z - k * 0.3]; m.b = [S.p.x + s * 0.32, h + 0.12, S.p.z + k * 0.32]; m.r = 0.17; return m; },
    /** A blow has come to where he was. He is not there. */
    struck(b, body, c, evs) {
      void c; void evs; g.hits++; g.calm = 0; g.way = []; if (b.kind === 'ring' && b.thing) b.thing.target = null; const dir = [b.dir[0], b.dir[2]], l = Math.hypot(...dir) || 1;
      if (b.kind === 'tone') { g.sing = 3.4; act(3.6, (dt) => stand(dt, 'sit')); sound('howl'); line('bell'); return; }
      if (b.kind === 'bind') { line('bind'); act(3, (dt, d) => { if (d < 1.7) { stand(dt, 'sit'); g.joy = 1; return; } if (!g.way.length) send(who.p.x, who.p.z); run(dt, 9); if (d < 2) g.way = []; }); return; }
      const side = rand() < 0.5 ? 1 : -1; let to = null; for (const [s, r] of [[side, 2.2], [-side, 2.2], [side, 1.3], [-side, 1.3]]) { const q = [S.p.x + (dir[1] / l) * s * r, S.p.z - (dir[0] / l) * s * r]; if (roomAt(...q) && straight([S.p.x, S.p.z], q)) { to = q; break; } } to ||= nearestRoom(S.p.x - dir[0] / l, S.p.z - dir[1] / l) || [S.p.x, S.p.z];
      const far = Math.max(1, Math.min(15, lineTo([S.p.x, S.p.y + 0.6, S.p.z], [dir[0], 0, dir[1]], 15, { soft: 0.4 }))), thrown = b.kind === 'ring' || b.kind === 'arrow', at = nearestRoom(S.p.x + (dir[0] / l) * far * 0.85, S.p.z + (dir[1] / l) * far * 0.85), many = g.hits >= 4;
      leap(...to, () => { if (many) { g.hits = 0; line('rings'); rings(); } else if (thrown && at && send(...at)) { let back = false; act(9, (dt, d) => { if (!back) { if (run(dt, SWIFT)) { back = true; send(who.p.x, who.p.z); } } else if (d > 2.4 && g.way.length) run(dt, 8); else { bow(1.4); } }); } else bow(); });
      line(many ? 'dodge' : thrown ? b.kind : 'dodge'); sound('leap');
    },
    does: {
      come: () => { g.heed = 0; g.lead = null; g.mode = 'meet'; g.met = true; }, sit: () => { g.heed = 0; act(16, (dt) => { stand(dt, 'sit'); face(yawTo(who.p.x, who.p.z), dt); }); }, lie: () => { g.heed = 0; act(20, (dt) => stand(dt, 'lie')); }, play: () => { g.heed = 0; bow(1.6); const f = g.act; act(1.6, (dt, d) => { f(dt, d); if (g.actT < 0.05) rings(5); }); },
      sing: () => { g.heed = 0; g.sing = 3.4; sound('howl'); act(3.6, (dt) => stand(dt, 'sit')); }, go: () => { g.heed = 0; g.lead = null; g.met = true; home(); },
    },
  };
  // somebody stays beside him: there is something he would like them to see
  function company(dt, d) { if (!low() || d > 4 || who.speed > 0.6) { g.by = 0; return; } g.joy = Math.max(g.joy, 0.3); g.by += dt; if (g.by < 7) return; g.by = 0; const next = TOUR.find((id) => !g.shown.includes(id) && Math.hypot(who.p.x - LEADS[id].at[0], who.p.z - LEADS[id].at[1]) > 12); if (next) lead(next); else { g.shown.length = 0; g.by = -20; } }
}
