// remet-life.js — HOW REMET LIVES: the people of the city, at their day's work. Remet means "people", and Remet is one: whoever sells you
// bread, whoever poles the boat and whoever sits by the fire at night are the same being, who is glad of having many hands. So there is
// nobody here who only seems to be somebody (CITY.md): speak to any of them and the one who answers is the one you spoke with before.
//
// THEIR DAY is told by the hour the city keeps. By day there is a market on the bank and along the way, with buyers going round it; bread is
// ground, kneaded and baked; jars come up off a boat; two are out on the river with a net; water goes home on people's heads. Toward evening
// the market is packed up, fires are lit, and those who have done sit and watch the light go. At night a few sit by their fires, one goes
// round with a lamp, and somebody bakes, because there must be bread in the morning.
//
// NOTHING CAN BE DONE TO THEM. A thing thrown at one of them is caught, and set down. Then every one of them who can see you stops what they
// were doing and looks at you; and whoever goes on with it finds them standing all round, quite quiet, till it is over.
//
// No page, no three: the suite lives a day with them (test/city.test.mjs). The frame is plan.js's. The bodies are remet.js.
import { findWay, footing, nearestRoom, roomAt, straight } from './paths.js';

const PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrap = (v) => v - 2 * PI * Math.round(v / (2 * PI)), ease = (dt, s) => 1 - Math.exp(-dt / s);
const W = -PI / 2, E = PI / 2, N = PI, S0 = 0;          // to the river, to the temple, across the way to the north, and to the south
/** What is for sale and where: `at` where the seller kneels, `yaw` the way they face, `of` what lies before them. */
export const STALLS = [
  { id: 'bread', at: [-155.4, 15.7], yaw: N, of: 'bread', shade: 1 }, { id: 'greens', at: [-150.6, 15.8], yaw: N, of: 'greens' }, { id: 'beer', at: [-145.6, 15.7], yaw: N, of: 'beer', shade: 1 }, { id: 'linen', at: [-139.4, 15.6], yaw: N, of: 'linen' },
  { id: 'fish', at: [-178.4, 13.4], yaw: W, of: 'fish', shade: 1 }, { id: 'figs', at: [-178.3, 18.2], yaw: W, of: 'figs' }, { id: 'pots', at: [-178.5, 30.2], yaw: W, of: 'pots' },
];
/** Where bread is made: the stone to grind on, the trough, two ovens. */
export const BAKERY = { quern: [-122.2, 16.6], trough: [-122.3, 13.6], ovens: [[-118.2, 17.1], [-115.7, 17.3]], stack: [-113.2, 15.6] };
/** Fires people sit at when the day's work is done: on the landing's south side, in the lane, and by the way in. `day`: cooked on by day as well. */
export const HEARTHS = [{ at: [-181.4, 41.6] }, { at: [-153.6, 57.4], day: true }, { at: [-136.2, 13.6] }];
/** The boat that is being emptied (stage.js stands it there): the plank from the bank to its deck, [a, y, c], and where the jars are put. */
export const PLANK = [[-185.2, 0, -17.6], [-187.0, -0.16, -17.6], [-194.6, -2.62, -17.6]], PILE = [-182.4, -14.8];
export const SKIFF = { a: -211, c0: -58, c1: 64, pace: 0.62, home: [-190.6, 38] };
const before = (s, d = 1.75) => ({ at: [s.at[0] + Math.sin(s.yaw) * d, s.at[1] + Math.cos(s.yaw) * d], yaw: wrap(s.yaw + PI) }), stall = (id) => STALLS.find((s) => s.id === id), sell = (id) => [{ at: stall(id).at, yaw: stall(id).yaw, pose: 'sell' }];
const round = (h, k, of, r = 1.12) => { const a = (k / of) * 2 * PI + 0.5; return { at: [h.at[0] + Math.sin(a) * r, h.at[1] + Math.cos(a) * r], yaw: wrap(a + PI) }; }, at = (a, c, yaw, pose, more = {}) => ({ at: [a, c], yaw, pose, ...more });
const [H0, H1, H2] = HEARTHS, B = BAKERY, oven = (i, d = 0.95) => ({ at: [B.ovens[i][0], B.ovens[i][1] - d], yaw: S0 });
const UP = [...PLANK].reverse();
// the ones there are: how each looks, and what each does by day, toward evening and at night (nothing said: they are indoors). A thing done
// is a list of stops gone round for ever, each with a place, a way to face, a pose, how long (`secs`), and what is carried to it (`carry`).
export const FOLK = [
  { id: 'bread', look: { woman: 1, hair: 'wig', collar: 1, tone: 0 }, day: sell('bread'), dusk: [{ ...round(H2, 0, 4), pose: 'heat' }], night: null },
  { id: 'greens', look: { hair: 'short', tone: 1, beard: 0.7 }, day: sell('greens'), dusk: sell('greens'), night: null },
  { id: 'beer', look: { woman: 1, hair: 'bound', tone: 2 }, day: sell('beer'), dusk: sell('beer'), night: [{ ...round(H2, 0, 4), pose: 'heat' }] },
  { id: 'linen', look: { hair: 'wig', long: 1, collar: 1, tone: 0 }, day: sell('linen'), dusk: [{ ...round(H2, 1, 4), pose: 'sit' }], night: [{ ...round(H2, 1, 4), pose: 'sit' }] },
  { id: 'fish', look: { hair: 'short', tone: 3 }, day: sell('fish'), dusk: [{ ...round(H0, 0, 5), pose: 'fan' }], night: null },
  { id: 'figs', look: { woman: 1, hair: 'wig', tone: 1 }, day: sell('figs'), dusk: [{ ...round(H0, 1, 5), pose: 'heat' }], night: [{ ...round(H0, 1, 5), pose: 'heat' }] },
  { id: 'pots', look: { hair: 'bound', long: 1, tone: 4, grey: 1, beard: 0.5 }, day: sell('pots'), dusk: [{ ...round(H0, 2, 5), pose: 'warm' }], night: [{ ...round(H0, 2, 5), pose: 'sit' }] },
  { id: 'grinder', look: { woman: 1, hair: 'bound', tone: 1, flour: 1 }, day: [at(...B.quern, E, 'grind')], dusk: null, night: [at(...B.quern, E, 'grind')] },
  { id: 'kneader', look: { woman: 1, hair: 'short', tone: 3, flour: 1 }, day: [at(...B.trough, E, 'knead')], dusk: [at(...B.trough, E, 'knead')], night: null },
  { id: 'baker', look: { hair: 'bound', tone: 2, flour: 1 }, day: [{ ...oven(0), pose: 'bake', secs: [22, 30] }, { ...oven(1), pose: 'bake', secs: [16, 24] }], dusk: [{ ...oven(0), pose: 'bake' }], night: [{ ...oven(1), pose: 'bake' }] },
  { id: 'loaves', look: { hair: 'short', tone: 0, tall: 0.9 }, day: [at(-113.4, 13.9, 0, 'stand', { secs: [5, 8] }), { ...before(stall('bread'), 1.35), pose: 'talk', secs: [6, 9], carry: 'basket' }], dusk: [{ ...round(H2, 2, 4), pose: 'warm' }], night: null },
  { id: 'porter1', look: { hair: 'short', tone: 3, band: 0 }, day: [at(-183.7, -14.6, E, 'stand', { secs: [3, 5], carry: 'jar', via: UP }), at(-195.4, -17.6, W, 'stand', { secs: [4, 6], via: PLANK, y: -2.72 })], dusk: [at(-184.6, -10.6, W, 'sit')], night: null },
  { id: 'porter2', look: { hair: 'bound', tone: 1 }, begin: 1, day: [at(-183.5, -15.4, E, 'stand', { secs: [3, 5], carry: 'jar', via: UP }), at(-195.6, -17.6, W, 'stand', { secs: [4, 6], via: PLANK, y: -2.72 })], dusk: [at(-184.7, -12.2, W, 'sit')], night: null },
  { id: 'tally', look: { hair: 'wig', long: 1, collar: 1, tone: 2, band: 1 }, day: [at(-181.2, -13.2, W, 'arms')], dusk: [at(-184.5, -13.6, W, 'arms')], night: null },
  { id: 'poler', look: { hair: 'short', tone: 1, beard: 0.6 }, day: [{ on: 1.55, yaw: PI, pose: 'pole' }], dusk: [{ on: 1.2, yaw: PI, pose: 'pole' }], night: null },
  { id: 'netman', look: { hair: 'bound', tone: 3 }, day: [{ on: -0.7, yaw: PI / 2, pose: 'haul' }], dusk: [{ on: -0.7, yaw: 0, pose: 'sit' }], night: null },
  { id: 'water1', look: { woman: 1, hair: 'wig', tone: 0 }, day: [at(-185.0, 22.6, W, 'stand', { secs: [5, 8] }), at(-157.6, 59.4, S0, 'stand', { secs: [5, 9], carry: 'jar' })], dusk: [at(-185.0, 24.6, W, 'stand', { secs: [5, 8] }), at(-157.6, 59.4, S0, 'stand', { secs: [5, 9], carry: 'jar' })], night: null },
  { id: 'water2', look: { woman: 1, hair: 'bound', tone: 4 }, begin: 1, day: [at(-184.8, 9.8, W, 'stand', { secs: [5, 8] }), at(-135.6, 34.2, E, 'stand', { secs: [5, 9], carry: 'jar' })], dusk: null, night: null },
  { id: 'buyer1', look: { woman: 1, hair: 'wig', collar: 1, tone: 1, band: 1 }, shop: 1, begin: 0, dusk: [at(-184.6, 16.2, W, 'arms')], night: null },
  { id: 'buyer2', look: { hair: 'wig', long: 1, tone: 0, band: 1 }, shop: 1, begin: 2, dusk: [at(-184.4, 17.4, W, 'stand')], night: null },
  { id: 'buyer3', look: { hair: 'short', long: 1, tone: 4, grey: 1 }, shop: 1, begin: 4, dusk: [{ ...round(H1, 1, 4), pose: 'sit' }], night: [{ ...round(H1, 1, 4), pose: 'sit' }] },
  { id: 'buyer4', look: { woman: 1, hair: 'short', tone: 3 }, shop: 1, begin: 5, dusk: [at(-129.4, 13.2, W, 'stand', { secs: [4, 7] }), at(-158.4, 58.0, S0, 'stand', { secs: [9, 16], carry: 'basket' })], night: null },
  { id: 'bringer1', look: { hair: 'wig', long: 1, collar: 1, tone: 4, band: 1 }, begin: 1, day: [at(-15.5, 5.2, E, 'greet', { secs: [6, 9], carry: 'basket' }), at(-151.4, 3.2, S0, 'stand', { secs: [5, 9] })], dusk: null, night: null },
  { id: 'bringer2', look: { woman: 1, hair: 'wig', collar: 1, tone: 1 }, begin: 1, day: [at(-15.2, 3.0, E, 'greet', { secs: [7, 10], carry: 'basket' }), at(-150.2, 1.6, S0, 'stand', { secs: [7, 10] })], dusk: null, night: null },
  { id: 'cook', look: { woman: 1, hair: 'bound', tone: 2, grey: 1 }, day: [{ ...round(H1, 0, 4), pose: 'fan' }], dusk: [{ ...round(H1, 0, 4), pose: 'fan' }], night: [{ ...round(H1, 0, 4), pose: 'heat' }] },
  { id: 'lamp', look: { hair: 'short', long: 1, tone: 1, band: 1 }, day: null, dusk: null, night: [at(-168, 13.2, W, 'stand', { secs: [6, 10], carry: 'lamp' }), at(-129.5, 13.0, E, 'stand', { secs: [5, 9], carry: 'lamp' }), at(-135.6, 32, W, 'stand', { secs: [4, 7], carry: 'lamp' }), at(-156.8, 56.4, N, 'stand', { secs: [5, 9], carry: 'lamp' })] },
];
const PART = { pale: 'day', dusk: 'dusk', night: 'night' };

/** `D.add(look)`: a body (remet.js), or for the suite anything with an `S`, a `group` and `update`. `who`, `seen`, `tell`, `rand`: gods.js. */
export function createRemetLife({ D, who, seen, tell = () => {}, rand, few = false }) {
  const list = FOLK.filter((f, i) => !few || i % 3 !== 1 || /poler|netman|baker|bread/.test(f.id)).map((f, i) => ({ f, id: f.id, k: i, body: D.add({ ...f.look, seed: i * 1.37 + 0.2 }), stops: null, at: 0, t: 0, way: [], going: false, on: null, wait: 0, y: 0, turned: 0, mode: '', hold: 0, last: '' }));
  const g = { part: '', list, skiff: { p: [SKIFF.a, 0, 0], yaw: 0, dir: 1 }, heed: 0, with: null, hits: 0, calm: 99, hush: 0, ring: 0, ringN: 0, met: false, greet: 0, sent: 0 }; let clock = 0;
  const line = (of, more) => tell({ type: 'line', id: 'remet', of, ...more }), S = (p) => p.body.S, far = (p) => Math.hypot(S(p).p.x - who.p.x, S(p).p.z - who.p.z), here = (p) => !!p.stops, low = (p) => Math.abs(S(p).p.y - who.p.y) < 2.2;
  const face = (s, yaw, dt, most = 2.6) => { s.yaw = wrap(s.yaw + clamp(wrap(yaw - s.yaw), -most * dt, most * dt)); };
  const shopStop = (p) => { let s; do { s = STALLS[Math.floor(rand(STALLS.length))]; } while (s.id === p.last || list.some((q) => q !== p && q.last === s.id)); p.last = s.id; const b = before(s, 1.7), o = rand(-0.35, 0.35), side = [Math.cos(s.yaw) * o, -Math.sin(s.yaw) * o]; return { at: [b.at[0] + side[0], b.at[1] + side[1]], yaw: b.yaw, pose: rand() < 0.5 ? 'talk' : rand() < 0.5 ? 'arms' : 'stand', secs: [8, 19], carry: 'basket' }; };
  // stand somebody at a stop, as they would be had one looked a moment later
  function lay(p, stop) { const s = S(p); p.way = []; p.going = false; s.v = 0; p.t = rand(...(stop.secs || [20, 60])); if (stop.on !== undefined) { ride(p, stop); } else { s.p.x = stop.at[0]; s.p.z = stop.at[1]; s.p.y = p.y = stop.y ?? footing(...stop.at, 0); s.yaw = stop.yaw; } s.pose = stop.pose; s.carry = 'none'; p.held = null; }
  function ride(p, stop) { const k = g.skiff, s = S(p), f = [Math.sin(k.yaw), Math.cos(k.yaw)]; s.p.x = k.p[0] + f[0] * stop.on; s.p.z = k.p[2] + f[1] * stop.on; s.p.y = k.p[1] + 0.24; s.yaw = wrap(k.yaw + (stop.pose === 'pole' ? 0 : stop.yaw)); s.v = 0; }
  // the hour has changed: everybody is where that hour has them
  function hour(name) {
    g.part = name; for (const p of list) { p.stops = p.f.shop && name === 'day' ? [shopStop(p)] : p.f[name] || null; p.at = p.stops ? (p.f.begin || 0) % p.stops.length : 0; p.hold = 0; p.mode = ''; p.body.group.visible = false; if (p.stops) lay(p, p.stops[p.at]); }
    if (name === 'night') { g.skiff.p = [SKIFF.home[0], -4.1, SKIFF.home[1]]; g.skiff.yaw = 0.12; } else { g.skiff.p[0] = SKIFF.a; g.skiff.p[2] = clamp(who.p.z + 9, SKIFF.c0 + 3, SKIFF.c1 - 3); } g.hush = 0; g.ring = 0; g.with = null; tell({ type: 'people', of: 'hour', part: name });
  }
  function next(p) { if (p.f.shop && g.part === 'day') p.stops = [shopStop(p)]; else p.at = (p.at + 1) % p.stops.length; const stop = p.stops[p.at], s = S(p); if (stop.on !== undefined) return; const via = stop.via ? stop.via.map((q) => [q[0], q[2], q[1]]) : []; const from = via.length ? [via[via.length - 1][0], via[via.length - 1][1]] : [s.p.x, s.p.z];
    // (up a plank and down it by the plank; over the ground by whatever way there is)
    if (stop.via === PLANK) p.way = [...(findWay([s.p.x, s.p.z], [via[0][0], via[0][1]]) || []).slice(0, -1), ...via, [...stop.at, stop.y]]; else if (stop.via) p.way = [...via, ...(findWay(from, stop.at) || [stop.at])]; else p.way = findWay(from, stop.at) || [stop.at]; if (!stop.via) p.way[p.way.length - 1] = stop.at; p.going = true; s.carry = stop.carry === 'jar' && stop.via ? 'shoulder' : stop.carry === 'lamp' ? 'lamp' : stop.carry ? 'head' : 'none'; p.held = stop.carry || null; }
  function walk(p, dt, top) {
    const s = S(p), q = p.way[0]; if (!q) return true; const d = Math.hypot(q[0] - s.p.x, q[1] - s.p.z), last = p.way.length === 1; if (d < (last ? 0.06 : 0.1)) { p.way.shift(); return !p.way.length; }
    // somebody is in the way: they wait a moment, then go round
    const yaw = Math.atan2(q[0] - s.p.x, q[1] - s.p.z); let want = Math.min(top, 0.3 + d * 1.6 + (last ? 0 : 1)), aim = yaw; const w = [who.p.x - s.p.x, who.p.z - s.p.z], wd = Math.hypot(...w), ahead = wd < 1.5 && low(p) && Math.cos(wrap(Math.atan2(...w) - yaw)) > 0.5;
    if (ahead) { p.wait += dt; if (p.wait < 1.1) want = 0; else { const side = wrap(Math.atan2(...w) - yaw) > 0 ? -1 : 1, a = yaw + side * 1.1; if (roomAt(s.p.x + Math.sin(a) * 0.6, s.p.z + Math.cos(a) * 0.6)) aim = a; else if (roomAt(s.p.x + Math.sin(yaw - side * 1.1) * 0.6, s.p.z + Math.cos(yaw - side * 1.1) * 0.6)) aim = yaw - side * 1.1; else want = 0; } } else p.wait = Math.max(0, p.wait - dt * 0.7);
    const off = wrap(aim - s.yaw); face(s, aim, dt, 3.6); s.v += (want * (Math.abs(off) > 1 ? 0.15 : 1) - s.v) * ease(dt, 0.25); const st = Math.min(d, s.v * dt); s.p.x += Math.sin(aim) * st; s.p.z += Math.cos(aim) * st; s.pose = 'stand'; const y = q[2] !== undefined && s.p.x < -184.6 ? along(s.p.x) : footing(s.p.x, s.p.z, s.p.y); s.p.y += (y - s.p.y) * ease(dt, 0.06); return false;
  }
  const along = (a) => { for (let i = 1; i < PLANK.length; i++) if (a >= PLANK[i][0]) { const [p, q] = [PLANK[i - 1], PLANK[i]], u = clamp((a - p[0]) / (q[0] - p[0]), 0, 1); return p[1] + (q[1] - p[1]) * u; } return PLANK[PLANK.length - 1][1] - 0.1; };
  const nearest = (reach = 99, ok = () => true) => { let best = null, d = reach; for (const p of list) if (here(p) && low(p) && ok(p)) { const k = far(p); if (k < d) { d = k; best = p; } } return best && { p: best, d }; };
  // every one of them who can see: they stop, and look
  function hush(secs) { g.hush = Math.max(g.hush, secs); }
  function gather() { const near = list.filter((p) => here(p) && p.stops[p.at].on === undefined && far(p) < 46 && S(p).p.y > -0.5).sort((a, b) => far(a) - far(b)).slice(0, 12); if (near.length < 3) return false; g.ring = 15; g.ringN = near.length; near.forEach((p, i) => { p.mode = 'ring'; p.slot = i; p.way = []; p.sent = 0; }); return true; }

  return {
    g, list, hour, nearest,
    /** `part`: 'pale', 'dusk' or 'night', the light the city stands in. */
    update(dt, t, body, light = 'pale') {
      clock = t; void clock; const name = PART[light] || 'day'; if (name !== g.part) hour(name); g.heed = Math.max(0, g.heed - dt); g.hush = Math.max(0, g.hush - dt); g.ring = Math.max(0, g.ring - dt); g.calm += dt; if (g.calm > 30) g.hits = 0; if (g.heed <= 0 && g.hush <= 0) g.with = null;
      // the skiff goes up the river and comes down it
      const k = g.skiff; if (name !== 'night') { if ((k.dir > 0 && k.p[2] > SKIFF.c1) || (k.dir < 0 && k.p[2] < SKIFF.c0)) k.dir *= -1; const still = g.hush > 0 ? 0 : 1; k.v = (k.v || 0) + (SKIFF.pace * (0.8 + 0.35 * Math.sin(t * 1.38)) * still - (k.v || 0)) * ease(dt, 0.9); k.yaw += clamp(wrap((k.dir > 0 ? 0 : PI) - k.yaw), -0.35 * dt, 0.35 * dt); k.p[0] += Math.sin(k.yaw) * k.v * dt; k.p[0] += (SKIFF.a - k.p[0]) * 0.02 * dt; k.p[2] += Math.cos(k.yaw) * k.v * dt; } k.p[1] = -4.12 + 0.025 * Math.sin(t * 1.1);
      const speaks = g.with;
      for (const p of list) {
        const s = S(p); if (!here(p)) { p.body.group.visible = false; continue; } const d = far(p), stop = p.stops[p.at]; p.body.group.visible = d < 170; s.look = null; p.talks = Math.max(0, (p.talks || 0) - dt); s.say += ((p.talks > 0.4 ? 0.55 + 0.45 * Math.sin(t * 5.1) * Math.sin(t * 2.3) : 0) - s.say) * ease(dt, 0.08); if (p.hold > 0) p.hold -= dt;
        const sees = d < 34 && low(p) || d < 12; let looks = p === speaks || (g.hush > 0 && sees) || (d < 3.4 && low(p) && !(p.going && d > 1.8));
        if (stop.on !== undefined) { ride(p, stop); s.pose = stop.pose; if (g.hush > 0 && d < 50) s.look = who.head; continue; }
        if (p.mode === 'ring') {          // round whoever it is, and quite quiet
          if (g.ring <= 0) { p.mode = ''; p.going = false; p.way = []; p.at = (p.at + p.stops.length - 1) % p.stops.length; if (p.f.shop && g.part === 'day') p.last = ''; next(p); s.carry = 'none'; p.held = null; } else {
            const a = (p.slot / g.ringN) * 2 * PI + 0.3; let to = null; for (const r of [3.1, 2.5, 3.9]) { const q = [who.p.x + Math.sin(a) * r, who.p.z + Math.cos(a) * r]; if (roomAt(...q)) { to = q; break; } } to ||= [s.p.x, s.p.z]; const m = Math.hypot(to[0] - s.p.x, to[1] - s.p.z); s.carry = 'none'; p.held = null; p.sent -= dt;
            if (m > 0.5 && p.sent <= 0) { p.sent = 0.8; p.way = straight([s.p.x, s.p.z], to) ? [to] : findWay([s.p.x, s.p.z], to) || []; } if (m > 0.3 && p.way.length) walk(p, dt, 3.4); else { s.v += (0 - s.v) * ease(dt, 0.12); s.pose = 'stand'; face(s, Math.atan2(who.p.x - s.p.x, who.p.z - s.p.z), dt, 4); } s.look = who.head; continue; } }
        if (p === speaks || (g.hush > 0 && sees)) { s.v += (0 - s.v) * ease(dt, 0.12); if (s.v < 0.05) s.v = 0; s.look = who.head; const sits = /sell|grind|knead|fan|sit|warm|heat/.test(s.pose); if (!sits) { face(s, Math.atan2(who.p.x - s.p.x, who.p.z - s.p.z), dt, 3); s.pose = p === speaks && p.act ? p.act : 'stand'; } else { if (!p.was) p.was = s.pose; if (/grind|knead|fan/.test(s.pose)) s.pose = 'sell'; } continue; }
        if (p.was) { s.pose = p.was; p.was = null; }
        if (p.going) { if (walk(p, dt, p.f.shop ? 1.05 : 1.2)) { p.going = false; p.t = rand(...(stop.secs || [20, 60])); s.pose = stop.pose; if (stop.carry !== 'lamp') { s.carry = stop.carry === 'basket' && p.f.shop ? 'head' : 'none'; if (s.carry === 'none') p.held = null; } } if (looks) s.look = who.head; continue; }
        s.v += (0 - s.v) * ease(dt, 0.12); if (s.v < 0.04) s.v = 0; s.pose = s.carry === 'lamp' ? 'stand' : stop.pose; if (Math.hypot(stop.at[0] - s.p.x, stop.at[1] - s.p.z) > 0.6) { p.way = findWay([s.p.x, s.p.z], stop.at) || [stop.at]; p.way[p.way.length - 1] = stop.at; p.going = true; continue; } face(s, stop.yaw, dt, 3); s.p.x += (stop.at[0] - s.p.x) * ease(dt, 0.3); s.p.z += (stop.at[1] - s.p.z) * ease(dt, 0.3);
        if (looks) s.look = who.head; if (p.stops.length > 1 || (p.f.shop && g.part === 'day')) { p.t -= dt; if (p.t <= 0) next(p); }
      }
      // the first who is passed close by greets them, once
      if (!g.met && who.here && g.heed <= 0 && g.hush <= 0) { const n = nearest(3.6, (p) => p.stops[p.at].on === undefined); if (n && who.speed < 3 && seen(S(n.p).p, 1.3)) { g.met = true; line('meet', { does: n.p.id }); tell({ type: 'people', of: 'greet', at: S(n.p).p }); n.p.talks = 0.9; n.p.act = 'greet'; g.with = n.p; g.heed = 2.6; } }
    },
    /** The bodies a blow could meet, each as gods.js `marks` has it: only those near enough to matter. */
    marks(out) { let n = 0; for (const p of list) { if (!here(p) || far(p) > 44) continue; const s = S(p), m = (p.mark ||= { id: 'remet', a: [0, 0, 0], b: [0, 0, 0], r: 0.26 }), up = /sit|warm/.test(s.pose) ? 0.85 : /sell|grind|knead|fan|heat/.test(s.pose) ? 1.0 : 1.5, f = s.pose === 'grind' ? 0.3 : 0; m.a = [s.p.x, s.p.y + 0.3, s.p.z]; m.b = [s.p.x + Math.sin(s.yaw) * f, s.p.y + up, s.p.z + Math.cos(s.yaw) * f]; out.push(m); if (++n > 12) break; } return out; },
    struck(b, body, c, evs) {
      const n = list.filter(here).reduce((x, p) => { const d = Math.hypot(S(p).p.x - b.at[0], S(p).p.z - b.at[2]); return !x || d < x.d ? { p, d } : x; }, null); if (!n) return; const p = n.p; g.calm = 0; if (b.kind === 'ring' && b.thing) { b.thing.target = null; b.thing.mode = 'back'; } if (b.kind === 'arrow' && b.thing) b.thing.life = 0; evs?.push({ type: b.kind === 'ring' ? 'catch' : 'spark', at: b.thing?.p ? [...b.thing.p] : body ? [...body.p] : [0, 0, 0] });
      const again = clock - (g.lastHit ?? -9) < 0.8; g.lastHit = clock; if (again) return; g.hits++; g.with = p; g.heed = Math.max(g.heed, 3); if (g.ring > 0) { g.ring = Math.max(g.ring, 7); return; }
      if (g.hits >= 3 && gather()) { g.hits = 0; g.hush = 0; line('ring'); tell({ type: 'people', of: 'hush', at: S(p).p }); return; } hush(b.kind === 'tone' ? 4 : 5.5); line(b.kind === 'ring' ? 'ring caught' : b.kind === 'arrow' ? 'arrow' : b.kind === 'fire' || b.kind === 'ember' ? 'fire' : b.kind === 'tone' ? 'bell' : 'other'); tell({ type: 'people', of: 'hush', at: S(p).p });
    },
    /** The fires that are lit now: [a, c] each. */
    fires: () => HEARTHS.filter((h) => g.part !== 'day' || h.day).map((h) => h.at),
    /** Somebody speaks to them: whoever is nearest answers. */
    heed(secs) { const n = nearest(9) || nearest(60); if (!n) return; if (g.with !== n.p) for (const p of list) p.act = null; g.with = n.p; g.heed = secs; g.ring = Math.min(g.ring, 0); },
    /** The one spoken to is saying something, for this long. */
    speak(secs) { const p = g.with; if (p) { p.talks = secs; } },
    // what a mind can have them do (gods.mjs)
    does: {
      talk: (k = 6) => act('talk', k), greet: (k = 6) => act('greet', Math.min(k, 6)), fold: (k = 6) => act('arms', k), go: () => { g.heed = 0; g.with = null; },
      stop: () => hush(6), gather: () => { if (gather()) line('ring'); }, bring: () => { const p = g.with || nearest(20)?.p; if (!p) return; g.heed = Math.max(g.heed, 8); p.gift = 9; act('talk', 8); line('gift', { does: p.id }); },
    },
    /** What the one spoken to was doing, in the words their mind is told it with (gods.mjs). */
    doing() { const p = g.with || nearest(9)?.p; return p ? p.id.replace(/\d$/, '') : ''; },
  };
  function act(pose, secs) { const p = g.with || nearest(9)?.p; if (!p) return; g.with = p; p.act = pose; g.heed = Math.max(Math.min(g.heed, secs + 1), secs * 0.8); }
}
void nearestRoom;
