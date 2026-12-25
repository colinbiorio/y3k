// geru-life.js — HOW GERU LIVES, which passes for no mind (his is in ../../gods.mjs). He is a crocodile of the Nile and a god of this
// place, and he is ours: he stands for no god anybody worshipped (CITY.md). He is quiet. He lies in the water by the landing's stair, or
// on the bank with his mouth open to cool himself, or in the sacred lake when somebody is there. Whoever is afraid of him he leaves
// be, and he waits. Whoever stands still on his back a little while he carries: over the Nile and back, or round the lake.
//
// NOTHING CAN BE DONE TO HIM. What strikes him goes in, as a stone goes into water: rings run over his hide, and it is gone; a ring
// comes up again after some seconds and goes back to the hand. Whoever pulls at him is pulled, on to his back. To a bell he answers
// with a note too low to hear, and the water dances on him. Struck again and again he shuts his eyes, goes under, and comes up behind.
// He never bites, never throws anybody off, and never takes anybody under.
//
// No page, no three: the suite walks him across the river (test/city.test.mjs). The frame is plan.js's.
import { LAKE, RIVER, SLIDE, inLake, landAt, waterAt } from './land.js';
import { toCity, toWorld } from './plan.js';
import { BELLY, LINE, backAt, halfAt } from './geru-shape.js';

const LAMP = 5;          // how brightly the gold on his neck shines at night
export const SPEED = 5.4;          // m/s, with somebody on his back
const DRAFT = LINE - BELLY, PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrap = (v) => v - 2 * PI * Math.round(v / (2 * PI)), ease = (dt, s) => 1 - Math.exp(-dt / s);

// ---- where he lies: [along the axis, across it], which way, in which water
export const BERTHS = {
  stair: { at: [-192.75, 10.6], yaw: PI, of: 'river' },          // along the landing's stair, his back a step from it
  south: { at: [-192.6, 41], yaw: 0, of: 'river' },          // when a ship lies at the landing
  far: { at: [-632.1, 18], yaw: 0, of: 'river' },          // under the west bank
  bank: { at: [-185, SLIDE], yaw: PI / 2, of: 'river', dry: true }, mid: { at: [-222, 14], yaw: 0.4, of: 'river', low: true },
  lake: { at: [168, 77.95], yaw: PI / 2, of: 'lake' }, stones: { at: [178, 71.2], yaw: PI / 2, of: 'lake', dry: true },
};
// ---- his ways in the river, clear of the landing and of the boats moored by it: out by the north of them, home by the south
const near = (p) => p[0] > -206;
export function riverWay(from, to) {
  const b = BERTHS[to], way = []; let p = from;
  if (near(p) && p[1] > 60) { way.push([-197, SLIDE], [-212, SLIDE - 4]); p = way[1]; }          // (down from the bank)
  if (near(p)) {
    if (p[1] > 27 && to === 'south') return [[Math.min(p[0], -196), 39.6], b.at];
    if (p[1] > 27 && to === 'stair') return [[-195.6, 38], [-193.4, 29], b.at];
    if (p[1] > 27) way.push([-197, 39.6], [-210, 39.6]); else way.push([-193.6, 2], [-199, -3], [-210, -3]); p = way[way.length - 1];
  }
  if (to === 'far') { const c = p[1]; if (p[0] > -420) way.push([-420, c * 0.5 + 2]); way.push([-600, 3], [-629, 7]); return [...way, b.at]; }
  if (to === 'mid') return [...way, b.at];
  if (p[0] < -600) way.push([-627, 31], [-592, 38]); if (p[0] < -420) way.push([-420, 40]);
  if (to === 'bank') return [...way, [-214, SLIDE], [-198, SLIDE], b.at];
  way.push([-213, 39.6], [-197, 39.6]); if (to === 'stair') way.push([-193.4, 29]); return [...way, b.at];
}
const ROUND = [[246, 80], [258, 91], [258, 137], [247, 146], [169, 146], [158, 137], [158, 91], [161, 81], [165, 78.2]];
const lakeWay = (from, to) => (to === 'stones' || from[1] < 75 ? [BERTHS[to].at] : [...ROUND, BERTHS.lake.at]);

/** `D`: his body (geru.js), or for the suite anything with its `S` and `update`. `who`, `eye`, `seen`, `tell`, `rand`: gods.js. `water`: water.js. */
export function createGeruLife({ D, who, eye, seen, tell = () => {}, rand, water = null, clear = () => true }) {
  const S = D.S, g = { mode: 'lie', berth: 'stair', way: [], then: null, top: SPEED, t: 60, still: 0, on: false, onAt: -9, been: false, carry: null, hits: 0, calm: 99, heed: 0, ring: null, ringT: 0, under: 0, up: 1, hum: 0, open: 0, shut: 0, say: 0, bend: 0, wasYaw: 0, wetT: 0, breath: 9, pull: null, waited: 0, fleet: false };
  let clock = 0, night = 0; const fwd = () => [Math.sin(S.yaw), Math.cos(S.yaw)], flat = (a, c) => Math.hypot(a - S.p.x, c - S.p.z), whoFar = () => flat(who.p.x, who.p.z);
  const local = (a, c) => { const [s, k] = fwd(), x = a - S.p.x, z = c - S.p.z; return [x * k - z * s, x * s + z * k]; }, level = () => waterAt(S.p.x, S.p.z), wetAt = (a, c) => landAt(a, c) < waterAt(a, c) - DRAFT * 0.6;
  const base = (a, c) => Math.max(landAt(a, c), waterAt(a, c));
  function lay(name) { const b = BERTHS[name]; g.berth = name; g.mode = 'lie'; g.way = []; g.then = null; S.v = 0; S.water = b.dry ? 0 : 1; S.up = 0; S.sunk = b.low ? 1 : 0; S.slope = 0; S.p.set(b.at[0], b.dry ? landAt(...b.at) : waterAt(...b.at), b.at[1]); S.yaw = g.wasYaw = b.yaw; g.t = b.dry ? rand(100, 220) : rand(70, 160); D.set?.(S.p, S.yaw); }
  lay('stair');
  const swim = (way, top, then) => { g.mode = 'swim'; g.way = way.map((p) => [...p]); g.top = top; g.then = then; g.up = 0; };
  const lakes = () => BERTHS[g.berth].of === 'lake';
  function to(name, top = 1.6) { const from = [S.p.x, S.p.z]; g.berth = name; swim(BERTHS[name].of === 'lake' ? lakeWay(from, name) : riverWay(from, name), top, () => { g.t = BERTHS[name].dry ? rand(100, 220) : rand(70, 160); }); }
  const carry = () => { g.waited = 0; g.been = true; tell({ type: 'line', id: 'geru', of: 'carry' }); if (lakes()) { g.berth = 'lake'; swim(lakeWay([S.p.x, S.p.z], 'lake'), 3.9, arrive); } else { const over = S.p.x < -420; g.berth = over ? (g.fleet ? 'south' : 'stair') : 'far'; swim(riverWay([S.p.x, S.p.z], g.berth), SPEED, arrive); } };
  const arrive = () => { g.t = 200; g.still = 0; if (g.on) tell({ type: 'line', id: 'geru', of: g.berth === 'far' ? 'west' : lakes() ? 'round' : 'home' }); };

  // ---- along his way: he turns as he goes, and slows for a turn he cannot make; the last of it he drifts
  function along(dt) {
    const p = g.way[0], last = g.way.length === 1, d = flat(...p), off = wrap(Math.atan2(p[0] - S.p.x, p[1] - S.p.z) - S.yaw), wet = S.water > 0.5, big = wet ? 0.8 : 0.5;
    if (d < (last ? 1.3 : wet ? 4 : 1.2) || (last && d < 4 && Math.abs(off) > 1.4)) { if (!last) { g.way.shift(); return; } const b = BERTHS[g.berth], turn = wrap(b.yaw - S.yaw); S.v += (0 - S.v) * ease(dt, 0.5); S.yaw += clamp(turn, -0.45 * dt, 0.45 * dt); const st = Math.min(d, 0.45 * dt * Math.min(1, d + 0.2)); if (d > 1e-4) { S.p.x += ((p[0] - S.p.x) / d) * st; S.p.z += ((p[1] - S.p.z) / d) * st; } if (d < 0.06 && Math.abs(turn) < 0.02) { S.v = 0; g.mode = 'lie'; g.way = []; const f = g.then; g.then = null; f?.(); } return; }
    let left = d; for (let i = 1; i < g.way.length; i++) left += Math.hypot(g.way[i][0] - g.way[i - 1][0], g.way[i][1] - g.way[i - 1][1]);
    const slide = !wet && S.slope < -0.4, most = wet ? g.top : slide ? 3.2 : 0.75, want = Math.min(most, 0.35 + left * 0.35) * (Math.cos(off) > 0.2 ? Math.max(0.2, Math.cos(off) ** 2) : 0.12); S.v += (want - S.v) * ease(dt, wet ? 1.1 : 0.5);
    const turn = clamp(off * 1.6, -big, big) * dt; S.yaw = wrap(S.yaw + turn); const [s, k] = fwd(); S.p.x += s * S.v * dt; S.p.z += k * S.v * dt;
  }
  // how the ground bears him: on the water, or along whatever it is under him from his chest to the root of his tail
  function lie(dt) {
    const [s, k] = fwd(), a = S.p.x, c = S.p.z, wet = wetAt(a, c), was = S.water; S.water = wet ? 1 : 0; const f = base(a + s, c + k), b = base(a - s * 1.4, c - k * 1.4), y = wet ? level() : Math.max(landAt(a, c), (f * 1.4 + b) / 2.4); S.p.y += (y - S.p.y) * ease(dt, wet && S.p.y > y + 0.1 ? 0.18 : 0.12); S.slope += ((wet ? 0 : clamp((f - b) / 2.4, -1, 1)) - S.slope) * ease(dt, 0.25);
    if (S.water > was && S.v > 1) { splash(a + s, c + k, 1); splash(a - s, c - k, 0.8); tell({ type: 'geru', of: 'plunge', at: S.p }); }
  }
  const splash = (a, c, hard) => { if (wetAt(a, c)) water?.drop(a, c, hard); };

  // ---- under, and up again behind whoever struck him: the nearest of the places along that water that is at their back
  function under() {
    g.mode = 'under'; g.under = 0; g.way = []; S.v = 0; tell({ type: 'line', id: 'geru', of: 'under' }); splash(S.p.x, S.p.z, 0.8);
  }
  function behind() {
    const list = []; if (lakes()) for (let a = LAKE.a0 + 6; a < LAKE.a1 - 6; a += 4) list.push([a, 79.4, PI / 2]); else if (S.p.x < -420) for (let c = -30; c < 60; c += 4) list.push([-630.4, c, 0]); else for (let c = -9; c < 62; c += 4) if (Math.abs(c - 24) > 0) list.push([-194.4, c, PI]);
    let best = null; for (const [a, c, yaw] of list) { const x = a - who.p.x, z = c - who.p.z, d = Math.hypot(x, z), back = -(x * Math.sin(who.yaw) + z * Math.cos(who.yaw)) / (d || 1), v = back * 3 - Math.max(0, d - 5) * 0.12; if (d < 2.6 || d > 45) continue; if (!best || v > best.v) best = { a, c, yaw, v }; } return best;
  }
  function deep(dt) {
    const t = (g.under += dt); if (t < 4.6) { S.sunk = 3; g.moved = false; return; }
    if (!g.moved) { g.moved = true; const b = behind(); if (b) { S.p.set(b.a, waterAt(b.a, b.c), b.c); S.yaw = g.wasYaw = b.yaw; D.set?.(S.p, S.yaw); S.sunk = 3; } }
    if (t < 6) return; if (!g.out) { g.out = true; S.sunk = 1; splash(S.p.x, S.p.z, 0.5); tell({ type: 'geru', of: 'breath', at: S.p }); } if (t < 15) return; S.sunk = 0; g.out = false; g.mode = 'lie'; g.t = 40; g.hits = 0;
  }

  // ---- whoever stands on him goes where he goes: the body is moved as he moves, before it takes its own next step
  function bear(body, p0, yaw0) {
    const on = clock - g.onAt < 0.15, over = on || (clock - g.lastOn < 1.1 && body.p[1] > S.p.y - 0.4); if (on) g.lastOn = clock; g.on = on; if (!over) return;
    const dy = S.p.y - p0[1], turn = wrap(S.yaw - yaw0), s0 = Math.sin(yaw0), k0 = Math.cos(yaw0), [s, k] = fwd(); if (!turn && !dy && S.p.x === p0[0] && S.p.z === p0[2]) return;
    for (const q of [body.p, body.was]) { if (!q) continue; const [a, c] = toCity(q[0], q[2]), x = (a - p0[0]) * k0 - (c - p0[2]) * s0, z = (a - p0[0]) * s0 + (c - p0[2]) * k0, [wx, wz] = toWorld(S.p.x + x * k + z * s, S.p.z - x * s + z * k); q[0] = wx; q[2] = wz; if (on) q[1] += dy; }
    body.yaw += turn; if (on) { const v = body.v, c = Math.cos(turn), n = Math.sin(turn), vx = v[0] * c + v[2] * n; v[2] = v[2] * c - v[0] * n; v[0] = vx; }
  }
  // pulled over to him, through the air
  function pulled(dt, body) {
    const q = g.pull; q.t += dt / 0.85; const u = Math.min(1, q.t), [s, k] = fwd(), [x, z] = toWorld(S.p.x + s * 0.35, S.p.z + k * 0.35), y = S.p.y + top(0.35) + 0.02; for (const p of [body.p, body.was]) { if (!p) continue; p[0] = q.from[0] + (x - q.from[0]) * u; p[1] = q.from[1] + (y - q.from[1]) * u + 4 * 1.5 * u * (1 - u); p[2] = q.from[2] + (z - q.from[2]) * u; } body.v[0] = body.v[1] = body.v[2] = 0; body.grounded = u >= 1; body.rising = false; if (u >= 1) { g.pull = null; g.still = 0; splash(S.p.x + k * 0.8, S.p.z - s * 0.8, 0.5); }
  }
  const top = (z) => backAt(z) - (S.water > 0.5 ? LINE + 0.23 * Math.min(1, D.A?.sunk ?? S.sunk) : BELLY);

  const T = {
    g, S, D, lay, to, carry, riverWay,
    /** The world's question (world.js solve), asked for whoever stands at a, c, `y` high: how high his back is there, or null; and `out`, where his side keeps them on land. */
    raft(a, y, c) {
      if (g.mode === 'under' || S.sunk > 1.2) return null; const [x, z] = local(a, c); if (z < -3.2 || z > 2.5) return null; const half = z > 1.6 ? 0.2 : halfAt(z), h = z > 1.6 ? 0 : S.p.y + top(z) - 0.10 * Math.min(1, Math.abs(x) / half) ** 2;
      if (z > -1.1 && z < 1.6 && Math.abs(x) < half + 0.12 && y > h - 0.55) { g.onAt = clock; return { floor: h }; }
      if (S.water < 0.5 && Math.abs(x) < half + 0.34 && y < S.p.y + 0.9) { const [s, k] = fwd(), X = (x < 0 ? -1 : 1) * (half + 0.35); return { out: [S.p.x + X * k + z * s, S.p.z - X * s + z * k] }; } return null;
    },
    /** A frame of his life. His body is drawn where it was when whoever is on it last stepped; then he goes on, and takes them with him. */
    update(dt, t, body, camera, dark = 0) {
      clock = t; night = dark; D.update(dt, t, camera); const p0 = [S.p.x, S.p.y, S.p.z], yaw0 = S.yaw, d = whoFar(); g.calm += dt; g.heed = Math.max(0, g.heed - dt); g.hum = Math.max(0, g.hum - dt); g.open = Math.max(0, g.open - dt); g.shut = Math.max(0, g.shut - dt); if (g.calm > 40) g.hits = 0;
      g.fleet = !!body?.world?.ships?.some((q) => { const [a, c] = toCity(q.p[0], q.p[2]); return Math.hypot(a + 194, c - 4) < 40 && a < -186; });
      if (g.ring) { const R = g.ring; g.ringT += dt; if (R.mode !== 'back' || g.fightRing?.() !== R) g.ring = null; else if (g.ringT < 3.4) { const [x, z] = toWorld(S.p.x, S.p.z); R.p = [x, S.p.y - 1.3, z]; } else { const [s, k] = fwd(), side = local(who.p.x, who.p.z)[0] < 0 ? -1 : 1, a = S.p.x + s * 0.6 + side * k, c = S.p.z + k * 0.6 - side * s, [x, z] = toWorld(a, c); R.p = [x, S.p.y + 0.1, z]; g.ring = null; splash(a, c, 1); tell({ type: 'geru', of: 'gives', at: S.p, world: [x, S.p.y, z] }); tell({ type: 'line', id: 'geru', of: 'gave' }); } }
      if (g.pull && body) pulled(dt, body);
      if (g.mode === 'under') deep(dt); else {
        const riding = g.on; S.sunk = g.dip > 0 && !riding ? 3 : riding ? 0 : BERTHS[g.berth].low && g.mode === 'lie' && g.heed <= 0 ? 1 : 0; g.dip = Math.max(0, (g.dip || 0) - dt);
        // somebody has been still on his back a while: he takes them over. If they go into the water he waits there for them
        if (riding && who.speed < 0.4) g.still += dt; else if (!riding || who.speed > 1.2) g.still = 0; if (!riding && clock - (g.lastOn ?? -99) > 2) g.been = false;
        if (g.mode === 'lie' && riding && !BERTHS[g.berth].dry && g.still > (g.been ? 9 : 2.4) && g.heed <= 0 && who.here) { g.still = 0; carry(); }
        if (g.mode === 'swim') { const lost = g.been && !riding && clock - (g.lastOn ?? -99) > 1.2 && d < 40 && g.waited < 22; if (lost) { g.waited += dt; S.v += (0 - S.v) * ease(dt, 0.6); if (g.waited < 14) { const o = wrap(Math.atan2(who.p.x - S.p.x, who.p.z - S.p.z) + PI / 2 - S.yaw); S.yaw = wrap(S.yaw + clamp(o, -0.3 * dt, 0.3 * dt)); } const [s, k] = fwd(); S.p.x += s * S.v * dt; S.p.z += k * S.v * dt; } else if (g.heed > 0 && !riding) S.v += (0 - S.v) * ease(dt, 0.6); else along(dt); }
        else { S.v += (0 - S.v) * ease(dt, 0.5); if (!riding && g.heed <= 0 && (g.t -= dt) < 0) onward(d); }
        lie(dt);
      }
      // ---- his mouth open on the bank, which is how he keeps cool; his eyes on whoever is near; a breath now and then
      S.open = g.open > 0 || (g.mode === 'lie' && BERTHS[g.berth].dry && night < 0.4 && g.heed <= 0 && d > 2.5) ? 1 : 0; S.hum = g.hum > 0 ? 1 : 0; S.blink = (g.mode === 'under' && g.under < 6) || g.shut > 0 ? 1 : 0; S.up = g.mode === 'swim' && S.water < 0.5 && S.slope > -0.4 ? 1 : 0; S.wide = 0.12 + 0.8 * night; S.shine = 0.75 * clamp((night - 0.3) * 2, 0, 1); S.lamp = LAMP * clamp((night - 0.2) * 1.6, 0, 1);
      if (d < 18 || g.heed > 0) S.look.set(who.head.x, who.head.y, who.head.z); else { const [s, k] = fwd(), w = Math.sin(t * 0.13) * 0.7; S.look.set(S.p.x + 9 * (s + k * w), S.p.y + 0.3, S.p.z + 9 * (k - s * w)); }
      if ((g.breath -= dt) < 0) { g.breath = rand(22, 48); if (d < 12 && S.water > 0.5 && S.sunk < 2) { tell({ type: 'geru', of: 'breath', at: S.p }); const [s, k] = fwd(); splash(S.p.x + s * 2.55, S.p.z + k * 2.55, 0.16); } }
      const w = wrap(S.yaw - g.wasYaw) / Math.max(1e-3, dt); g.wasYaw = S.yaw; g.bend += ((S.v > 0.5 ? clamp(w / S.v, -0.18, 0.18) : 0) - g.bend) * ease(dt, 0.6); const out = S.water > 0.5 ? clamp(1.4 - S.sunk, 0, 1) : 0; if (water?.U) water.U.uGold.value = S.lamp * (S.water > 0.5 ? 1 : 0.2) * clamp(1.6 - 0.55 * S.sunk, 0, 1); water?.him(S.p.x, S.p.z, S.yaw, S.water > 0.5 && out > 0 ? S.v : 0, g.bend, out, S.hum * out);
      if (body) bear(body, p0, yaw0); return d;
    },
    /** What came at him. */
    struck(b, body, c, evs = []) {
      D.struck?.(b.at); g.hits++; g.calm = 0; const wet = S.water > 0.5, fire = b.kind === 'fire' || b.kind === 'ember'; splash(b.at[0], b.at[2], 0.3 + 0.5 * b.power);
      if (b.kind === 'ring' && !g.ring) { g.ring = b.thing; g.ringT = 0; g.fightRing = () => c.ring; b.thing.mode = 'back'; b.thing.target = null; }
      if (b.kind === 'arrow' || b.kind === 'ember') b.thing.life = 0; if (fire) tell({ type: 'geru', of: 'hiss', at: S.p });
      if (b.kind === 'tone') { g.hum = 3.6; tell({ type: 'geru', of: 'hum', at: S.p }); } if (b.kind === 'bind' && body && !g.on && wet) g.pull = { t: 0, from: [...body.p] };
      void evs; tell({ type: 'line', id: 'geru', of: fire ? 'fire' : b.kind === 'tone' ? 'bell' : b.kind === 'bind' ? 'bind' : b.kind === 'ring' ? 'ring' : 'in' });
      if (g.hits > 4 && !g.on && !g.ring && !g.pull) { g.hits = 0; if (wet && g.mode !== 'under') under(); else if (!wet) { g.shut = 5; if (g.mode === 'lie') { g.heed = 0; to(lakes() ? 'lake' : 'mid', 2.4); } } }
    },
    /** What a blow meets: a capsule from his nose to his tail; nothing while he is under. */
    mark(m) { if (g.mode === 'under' || S.sunk > 1.2) return null; const [s, k] = fwd(), y = S.p.y + (S.water > 0.5 ? 0.08 : 0.3); m.a = [S.p.x + s * 2.2, y, S.p.z + k * 2.2]; m.b = [S.p.x - s * 2.6, y, S.p.z - k * 2.6]; m.r = 0.4; return m; },
    does: {
      carry: () => { g.heed = 0; if (g.on && !BERTHS[g.berth].dry) { if (g.mode !== 'swim') carry(); } else if (g.mode === 'lie' && !lakes() && S.p.x > -420) { if (g.berth !== 'stair' && !g.fleet) to('stair', 2.4); g.t = 180; } },
      come: () => { g.heed = 0; const b = behindOr(); if (b && S.water > 0.5) { g.mode = 'swim'; g.top = 2; g.way = [[b.a, b.c]]; BERTHS.here = { at: [b.a, b.c], yaw: b.yaw, of: lakes() ? 'lake' : 'river' }; g.berth = 'here'; g.then = () => { g.t = 90; }; } },
      sink: () => { if (!g.on && S.water > 0.5) { g.dip = 8; splash(S.p.x, S.p.z, 0.5); } }, rise: () => { g.dip = 0; S.sunk = 0; if (BERTHS[g.berth].low) g.heed = Math.max(g.heed, 12); tell({ type: 'geru', of: 'breath', at: S.p }); }, open: (k) => { g.open = Math.max(7, k); }, close: (k) => { g.shut = Math.max(5, k); }, hum: () => { g.hum = 4; tell({ type: 'geru', of: 'hum', at: S.p }); },
      go: () => { g.heed = 0; if (!g.on) to(lakes() ? 'lake' : S.p.x < -420 ? 'stair' : 'mid', 1.8); },
    },
  };
  // the place of his water nearest whoever is there, to come to
  function behindOr() { const a = who.p.x, c = who.p.z; if (lakes()) return { a: clamp(a, LAKE.a0 + 5, LAKE.a1 - 5), c: clamp(c, 77.95, LAKE.c1 - 3), yaw: PI / 2 }; if (S.p.x < -420) return { a: -632.1, c: clamp(c, -60, 90), yaw: 0 }; return c < 14 ? { a: -192.75, c: 10.6, yaw: PI } : { a: -192.6, c: clamp(c, 37, 44), yaw: 0 }; }
  // what he does next, left to himself; and, when nobody saw, he is simply somewhere else: in whichever water is nearer whoever has come
  function onward(d) {
    const hid = d > 26 && !seen(S.p, 0.3, 160), atLake = who.here && inLakeside(who.p.x, who.p.z), over = who.p.x < -420, put = (n) => { const b = BERTHS[n].at; if (seen({ x: b[0], y: -2, z: b[1] }, 0.3, 160)) return false; lay(n); return true; };
    if (hid && atLake && !lakes()) { if (put(night > 0.4 || rand() < 0.6 ? 'lake' : 'stones')) return; } if (hid && !atLake && lakes()) { if (put('stair')) return; }
    if (hid && over && S.p.x > -420 && flat(who.p.x, who.p.z) > 60) { if (put('far')) return; } if (hid && !over && who.p.x > -186 && S.p.x < -420) { if (put('stair')) return; }
    if (S.p.x < -420) { if (d > 30 || !who.here) to('stair', 2.6); else g.t = 30; return; }
    if (lakes()) { if (d < 9) { g.t = 25; return; } to(g.berth === 'stones' ? 'lake' : night < 0.4 && rand() < 0.35 && !inLake(who.p.x, who.p.z) && hid ? 'stones' : 'lake', 1); if (g.berth === 'stones') lay('stones'); return; }
    if (d < 9 && g.berth !== 'mid') { g.t = 25; return; } const next = g.fleet ? ['south', 'mid'] : ['stair', 'stair', night < 0.4 ? 'bank' : 'mid', 'mid'], list = next.filter((n) => n !== g.berth); to(list[Math.floor(rand() * list.length)] || 'mid', 1.3);
  }
  const inLakeside = (a, c) => a > LAKE.a0 - 30 && a < LAKE.a1 + 20 && c > LAKE.c0 - 26 && c < LAKE.c1 + 30;
  // (whether he is wanted elsewhere is looked at each few seconds, not only when he has lain his time)
  T.look = () => { const d = whoFar(); if (g.mode === 'lie' && d > 60 && !g.on) { const want = inLakeside(who.p.x, who.p.z) ? 'lake' : who.p.x < -420 ? 'far' : 'near', is = lakes() ? 'lake' : S.p.x < -420 ? 'far' : 'near'; if (want !== is) onward(d); } };
  void clear; void RIVER; void eye; return T;
}
