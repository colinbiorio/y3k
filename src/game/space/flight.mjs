// flight.mjs: A SHIP IN SPACE, as numbers. No page, no three. Kilometres, seconds; the axes of sol.mjs.
//
// What holds (Colin's rules, SOLAR.md "The ask"): nothing goes faster than light, and a far journey takes the time light takes,
// on the real clock, also while its traveller is away; it can be turned or given up on the way.
//
//  - The ship is kept by where it stands from the body whose pull rules there (F.near), so it goes along with that world.
//  - It flies under the hands as it does over the water: it turns to where the eye looks; its throttle's nine notches run from
//    a fifth of a kilometre a second to a tenth of light, the tenth is light. Near a world it goes no faster than the room there
//    is (ROOM: so many of its heights a second), so a planet is come to, never passed through.
//  - Let go near a world, it falls round it: a circle at the speed that height asks (the pull over the distance).
//  - A JOURNEY (depart, along) is a way through space at c between two instants of the clock. It draws away over a few seconds
//    and slows over a few, both added to the light's own time, never taken from it.
import { C, AU } from './sol.mjs';
import { levelAt } from '../giants/air.mjs';

export const NOTCH = { first: 0.2, ninth: C / 10 }, ROOM = 0.7, LEAST = 0.02, TURN = 1.6;
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]);
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
// turns, as [x, y, z, w]
export const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qaxis = (a, by) => { const s = Math.sin(by / 2); return [a[0] * s, a[1] * s, a[2] * s, Math.cos(by / 2)]; };
export const qnorm = (q) => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
export const turned = (q, v) => { const t = cross(q, v).map((x) => 2 * x), u = cross(q, t); return [v[0] + q[3] * t[0] + u[0], v[1] + q[3] * t[1] + u[1], v[2] + q[3] * t[2] + u[2]]; };
export function slerp(a, b, k) {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; const s = d < 0 ? -1 : 1; d = Math.min(1, Math.abs(d));
  const t = Math.acos(d), n = Math.sin(t), p = t < 1e-4 ? 1 - k : Math.sin((1 - k) * t) / n, q = (t < 1e-4 ? k : Math.sin(k * t) / n) * s;
  return qnorm([a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q, a[3] * p + b[3] * q]);
}
/** the turn of an eye (it looks along its own -z) that looks along `way`, its head toward `up` */
export function looking(way, up = [0, 1, 0]) {
  const z = unit(way).map((v) => -v); let x = cross(up, z); if (len(x) < 1e-6) x = cross([1, 0, 0.01], z); x = unit(x); const y = cross(z, x);
  const t = x[0] + y[1] + z[2]; let q;
  if (t > 0) { const s = 0.5 / Math.sqrt(t + 1); q = [(y[2] - z[1]) * s, (z[0] - x[2]) * s, (x[1] - y[0]) * s, 0.25 / s]; }
  else if (x[0] > y[1] && x[0] > z[2]) { const s = 2 * Math.sqrt(1 + x[0] - y[1] - z[2]); q = [0.25 * s, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
  else if (y[1] > z[2]) { const s = 2 * Math.sqrt(1 + y[1] - x[0] - z[2]); q = [(y[0] + x[1]) / s, 0.25 * s, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
  else { const s = 2 * Math.sqrt(1 + z[2] - x[0] - y[1]); q = [(z[0] + x[2]) / s, (z[1] + y[2]) / s, 0.25 * s, (x[1] - y[0]) / s]; }
  return qnorm(q);
}
const ABOUT = [0, 1, 0, 0];                             // a ship points along its own +z, an eye along its -z: half a turn between them
export const shipFor = (eye) => qmul(eye, ABOUT);
export const aheadOf = (q) => turned(q, [0, 0, 1]);

/** how fast a notch is (km/s) */
export const notchSpeed = (thr) => (thr <= 0 ? 0 : thr >= 10 ? C : thr < 1 ? NOTCH.first * thr : NOTCH.first * Math.pow(NOTCH.ninth / NOTCH.first, (Math.min(9, thr) - 1) / 8));
/** how low a ship may come over a body (km): there is no ground there yet */
export const lowest = (b) => (b.deep ? -b.deep : b.floor ? b.floor : b.kind === 'star' ? b.r * 0.35 : b.id === 'earth' ? 9 : b.giant ? 120 : Math.max(1, Math.min(6, b.r * 0.012)));

export function createFlight({ near = 'earth', rel = [0, 0, 7000], eye = [0, 0, 0, 1], kind = 'skiff' } = {}) {
  return { near, rel: [...rel], v: [0, 0, 0], eye: [...eye], q: shipFor(eye), thr: 0, bank: 0, idle: 0, orbit: null, journey: null, cross: false, kind, push: 0, low: false };
}
export const whereIs = (F, sys) => (F.at ? F.at : add(sys.by[F.near].at, F.rel));

/** the body whose pull rules at a place: the innermost whose reach holds it */
export function rules(sys, p) {
  let best = sys.star, r = Infinity;
  for (const b of sys.list) if (b !== sys.star && b.reach < r && len(sub(p, b.at)) < b.reach) { best = b; r = b.reach; }
  return best;
}
/** how high a place is over a body (km): over a giant one may go down into, over the level its air weighs one bar at, flattened as it is */
export function highOver(sys, b, p) { const o = sub(p, b.at), d = len(o); return b.deep && d < 3 * b.r ? d - levelAt(b, sys.turn(b), o) : d - b.r; }
/** in a giant's air the ship goes along with it as it turns: wholly within, not at all from here up (km) */
export const AIRY = [300, 2500];
export const carried = (b, high) => (b.deep ? Math.min(1, Math.max(0, (AIRY[1] - high) / (AIRY[1] - AIRY[0]))) : 0);
/** goes round with a giant's air for a moment, eye and ship and way alike; back: how wholly */
export function ride(F, sys, b, high, dt) { const k = carried(b, high); if (k > 0) { const q = qaxis(sys.turn(b).slice(6, 9), b.spin * dt * k); F.rel = turned(q, F.rel); F.eye = qnorm(qmul(q, F.eye)); F.q = qnorm(qmul(q, F.q)); F.v = turned(q, F.v); } return k; }
/** the nearest surface: { b, high } (km over it) */
export function nearest(sys, p) {
  let b = null, high = Infinity;
  for (const x of sys.list) { const h = highOver(sys, x, p); if (h < high) { high = h; b = x; } }
  return { b, high };
}

/** how far a place is from the nearest rings (km), and whose: a ship slows for them as it does for a ground */
export function ringNear(sys, p) {
  let gap = Infinity, whose = null;
  for (const b of sys.list) {
    const R = b.ring || (b.look?.ring && [b.look.ring[0] * b.r, b.look.ring[1] * b.r]); if (!R) continue; const o = sub(p, b.at), d = len(o); if (d > R[1] * 3) continue;
    const F = sys.turn(b), z = F[6] * o[0] + F[7] * o[1] + F[8] * o[2], r = Math.sqrt(Math.max(0, d * d - z * z)), g = Math.hypot(z, Math.max(0, R[0] - r, r - R[1])); if (g < gap) { gap = g; whose = b; }
  }
  return { gap, b: whose };
}

/** One step under the hands. inp: look [yaw, pitch], move [right, forward], up, down, sprint; S: the ship's own turn, by its kind */
export function stepFlight(F, sys, inp, dt, { turn = 2 } = {}) {
  const J = F.journey, at = whereIs(F, sys);
  // the eye turns about itself: there is no up out here
  if (inp.look?.[0] || inp.look?.[1]) F.eye = qnorm(qmul(F.eye, qmul(qaxis([0, 1, 0], inp.look[0]), qaxis([1, 0, 0], inp.look[1]))));
  if (inp.roll) F.eye = qnorm(qmul(F.eye, qaxis([0, 0, 1], inp.roll * dt)));
  if (J || F.cross) return F;
  let b = rules(sys, at);
  if (b.id !== F.near) { F.near = b.id; F.rel = sub(at, b.at); F.orbit = null; }
  const N = nearest(sys, at), up = unit(sub(at, N.b.at));
  // near a world there is one again: the horizon comes level
  const close = Math.max(0, 1 - N.high / (0.8 * N.b.r));
  if (close > 0 && N.b.kind !== 'star' && !N.b.still) {
    const f = turned(F.eye, [0, 0, -1]), flat = 1 - Math.abs(dot(f, up));
    if (flat > 0.02) F.eye = slerp(F.eye, looking(f, up), 1 - Math.exp(-1.6 * close * Math.min(1, flat * 4) * dt));
  }
  // the ship comes round to it, and leans into the turn
  const want = shipFor(F.eye), was = F.q; F.q = slerp(F.q, want, 1 - Math.exp(-turn * TURN * dt));
  const side = dot(cross(aheadOf(was), aheadOf(F.q)), turned(F.q, [0, 1, 0])) / Math.max(dt, 1e-3);
  F.bank += (Math.max(-0.9, Math.min(0.9, -side * 0.8 - (inp.move?.[0] || 0) * 0.25)) - F.bank) * (1 - Math.exp(-4 * dt));
  // the throttle: held, sprint opens it; back cuts it
  const [mx, mz] = inp.move || [0, 0];
  if (mz < -0.2) F.thr = Math.max(0, F.thr - dt * 14); else if (inp.sprint) F.thr = Math.min(10, F.thr + dt * (F.thr < 9 ? 3 : 0.8));
  const ice = ringNear(sys, at).gap, deep = N.b.deep, room = Math.min(deep ? N.high + deep : N.high, Math.max(0.12, ice)), most = Math.max(LEAST, Math.min(room * ROOM, deep ? deep / 60 + ROOM * Math.max(0, N.high - 40) : Infinity)), own = Math.min(most, Math.max(LEAST, deep && N.high < 200 ? deep / 80 : room * 0.12)), top = Math.min(most, F.thr > 0 ? notchSpeed(F.thr) : own);
  const a = aheadOf(F.q), r = turned(F.q, [-1, 0, 0]), u = turned(F.q, [0, 1, 0]), f = F.thr > 0 ? 1 : mz > 0 ? mz : mz * 0.4, h = (inp.up ? 1 : 0) - (inp.down ? 1 : 0);
  const hands = F.thr > 0 || Math.abs(mx) > 0.05 || Math.abs(mz) > 0.05 || !!h;
  F.push += ((hands ? Math.min(1.3, Math.abs(f) + 0.3 * Math.abs(h) + 0.3 * Math.abs(mx) + F.thr * 0.03) : 0) - F.push) * (1 - Math.exp(-4 * dt));
  F.idle = hands ? 0 : F.idle + dt;
  const go = [0, 1, 2].map((i) => a[i] * f * top + (r[i] * mx + u[i] * h) * Math.min(top, own));
  const k = 1 - Math.exp(-(hands ? 2.2 : 1.6) * dt);
  for (let i = 0; i < 3; i += 1) F.v[i] += (go[i] - F.v[i]) * k;
  const v = len(F.v), cap = Math.min(C, most * 1.3); if (v > cap) for (let i = 0; i < 3; i += 1) F.v[i] *= cap / v;
  F.rel = add(F.rel, F.v, dt);
  const with9 = F.near === N.b.id ? ride(F, sys, N.b, N.high, dt) : 0;
  // let go: it falls round the world it is by
  b = sys.by[F.near]; const d = len(F.rel);
  if (hands || ice < 5 || with9 > 0) F.orbit = null;          // (among a planet's rings it goes round as they do: they stand still about it)
  else if (F.idle > 1.2 && d < 40 * b.r && b.kind !== 'star' && !b.still) {
    if (!F.orbit) { const n = unit(F.rel); let w = sub(aheadOf(F.q), n.map((x) => x * dot(aheadOf(F.q), n))); if (len(w) < 0.05) w = cross(n, [0, 1, 0.01]); F.orbit = { axis: unit(cross(n, w)), in: 0 }; }
    F.orbit.in = Math.min(1, F.orbit.in + dt / 3);
    const by = Math.sqrt(b.gm / d) / d * dt * F.orbit.in, q = qaxis(F.orbit.axis, by); F.rel = turned(q, F.rel);
    // the eye goes round with it, so the world stays where it was seen
    F.eye = qnorm(qmul(q, F.eye)); F.q = qnorm(qmul(q, F.q));
  }
  // as low as there is anything to see
  const M = nearest(sys, add(b.at, F.rel)), floor = lowest(M.b);
  F.low = M.high < (M.b.deep ? floor + 1.5 : floor * 1.02);
  if (M.high < floor) { const p = add(b.at, F.rel), n = unit(sub(p, M.b.at)), to = add(p, n, floor - M.high); F.rel = sub(to, b.at); const s = dot(F.v, n); if (s < 0) F.v = add(F.v, n, -s); }
  return F;
}
export const orbitSpeed = (F, sys) => (F.orbit ? Math.sqrt(sys.by[F.near].gm / len(F.rel)) * F.orbit.in : 0);

// ---- a journey
const POWER = 4;                                        // how it draws away and slows: the way left goes as the fourth power of the time left
export const GATHER = 1800;                             // ms: the ship turns to where it goes, and the light gathers
/** how far out a ship stops, from a body's middle (km) */
export const standOff = (b) => b.stand || b.r * (b.comet ? 40 : b.id === 'sun' || b.kind === 'star' ? 7 : b.id === 'saturn' ? 5.2 : b.look?.ring ? b.look.ring[1] + 2.9 : b.giant ? 3.6 : 3.1);
/** place(id, ms) says where a body is then. The way, its length, when it ends. */
export function depart(place, sys, from, to, ms) {
  const T = sys.by[to], left = ms + GATHER, stand = standOff(T);
  let arrives = left, end = null, target = null, path = null, long = 0, ramp = null;
  for (let i = 0; i < 6; i += 1) {
    target = place(to, arrives);
    // it stops on the side it comes from, leaning to where the Sun lights it
    const back = unit(sub(from, target)), sun = to === 'sun' ? back : unit(sub(place('sun', arrives), target));
    end = add(target, unit(add(back, sun, 0.8)), stand);
    if (dot(unit(add(back, sun, 0.8)), back) < 0.05) end = add(target, unit(add(back, cross(back, [0, 1, 0]), 0.4)), stand);
    path = round(from, end, place('sun', left), sys.star.r * 3.5);
    long = 0; for (let k = 1; k < path.length; k += 1) long += len(sub(path[k], path[k - 1]));
    const t = long / C; ramp = [Math.min(1, 0.3 * t), Math.min(2.5, 0.5 * t)];
    arrives = left + 1000 * (t + (POWER - 1) * (ramp[0] + ramp[1]));
  }
  return { to, path, long, left, arrives, ramp, end: sub(end, target) };
}
// round the Sun, if it stands in the way
function round(a, b, sun, room) {
  const d = sub(b, a), l = len(d); if (!(l > 0)) return [a, b];
  const w = unit(d), k = dot(sub(sun, a), w); if (k <= 0 || k >= l) return [a, b];
  const p = add(a, w, k), off = sub(p, sun), o = len(off); if (o >= room || len(sub(a, sun)) < room || len(sub(b, sun)) < room) return [a, b];
  const out = o > 1 ? unit(off) : unit(cross(w, [0, 1, 0]));
  return [a, add(sun, out, room * 1.05), b];
}
/** where it is at an instant: { at, way, gone, rest (km), left (s), v (km/s), k (0..1 how much in the light), done } */
export function along(J, ms) {
  const t = Math.max(0, (ms - J.left) / 1000), T = (J.arrives - J.left) / 1000, [a, z] = J.ramp, r = T - t;
  let s, v;
  if (r <= 0) { s = J.long; v = 0; }
  else if (t < POWER * a) { const x = t / (POWER * a); s = C * a * x ** POWER; v = C * x ** (POWER - 1); }
  else if (r < POWER * z) { const x = r / (POWER * z); s = J.long - C * z * x ** POWER; v = C * x ** (POWER - 1); }
  else { s = C * a + C * (t - POWER * a); v = C; }
  s = Math.min(J.long, s);
  let i = 1, s0 = s; for (; i < J.path.length - 1; i += 1) { const l = len(sub(J.path[i], J.path[i - 1])); if (s0 <= l) break; s0 -= l; }
  const way = unit(sub(J.path[i], J.path[i - 1]));
  return { at: add(J.path[i - 1], way, s0), way, gone: s, rest: J.long - s, left: Math.max(0, r), v, k: Math.min(1, Math.max(0, v / C)), done: r <= 0, begun: ms >= J.left };
}
/** it has come: it stands by the world it went to */
export function arrive(F) { const J = F.journey; F.near = J.to; F.rel = [...J.end]; F.v = [0, 0, 0]; F.at = null; F.journey = null; F.thr = 0; F.orbit = null; F.idle = 0; return F; }
/** given up on the way: it stands where it had got to */
export function giveUp(F, sys, at) { F.journey = null; F.at = null; const b = rules(sys, at); F.near = b.id; F.rel = sub(at, b.at); F.v = [0, 0, 0]; F.thr = 0; F.orbit = null; return F; }

// ---- the words
const num = (x) => (x >= 100 ? Math.round(x).toLocaleString('en-US') : x >= 10 ? x.toFixed(1) : x.toFixed(2)).replace(/\.0+$/, '');
export const farWords = (km) => (km < 10 ? `${num(km)} km` : km < 1e6 ? `${Math.round(km).toLocaleString('en-US')} km` : km < 0.05 * AU ? `${num(km / 1e6)} million km` : km < 4e11 ? `${num(km / AU)} AU` : `${km < 9.46e13 ? (km / 9.4607e12).toFixed(1) : num(km / 9.4607e12)} light years`);
export const speedWords = (v) => (v >= C * 0.9999 ? 'the speed of light' : v >= C * 0.01 ? `${num(v / C * 100)}% of light` : v >= 1 ? `${num(v)} km/s` : `${Math.round(v * 1000)} m/s`);
export function timeWords(s) {
  if (s < 1.5) return 'about a second'; if (s < 90) return `${Math.round(s)} seconds`;
  if (s < 5400) return `${Math.round(s / 60)} minutes`; const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return `${h} h ${m} min`;
}
export const clockWords = (s) => { s = Math.max(0, Math.ceil(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), p = (n) => String(n).padStart(2, '0'); return h ? `${h}:${p(m)}:${p(s % 60)}` : `${m}:${p(s % 60)}`; };

// ---- what is kept between visits, and not believed when it is not what it should be
export const keepFlight = (F) => ({ v: 1, near: F.near, rel: F.rel.map((x) => Math.round(x * 1000) / 1000), eye: F.eye, kind: F.kind, journey: F.journey });
const nums = (a, n, most = 1e12) => Array.isArray(a) && a.length === n && a.every((x) => Number.isFinite(x) && Math.abs(x) < most);
export function cleanFlight(k, sys) {
  if (!k || k.v !== 1 || !Object.prototype.hasOwnProperty.call(sys.by, k.near) || !nums(k.rel, 3, sys.sight ? 1e15 : 1e12) || !nums(k.eye, 4)) return null;
  const F = createFlight({ near: k.near, rel: k.rel, eye: qnorm(k.eye), kind: String(k.kind || 'skiff') }), J = k.journey;
  const b = sys.by[k.near], d = len(F.rel); if (highOver(sys, b, add(b.at, F.rel)) < lowest(b) - 1e-3) F.rel = d > 1 ? F.rel.map((x) => x * (b.r * 2) / d) : [0, 0, b.r * 2];
  if (J && Object.prototype.hasOwnProperty.call(sys.by, J.to) && Array.isArray(J.path) && [2, 3].includes(J.path.length) && J.path.every((p) => nums(p, 3)) && nums(J.end, 3) && nums(J.ramp, 2) && [J.long, J.left, J.arrives].every(Number.isFinite)) {
    // no way of light takes less than light does
    const long = J.path.slice(1).reduce((s, p, i) => s + len(sub(p, J.path[i])), 0);
    if (Math.abs(long - J.long) < 1 + long * 1e-6 && J.arrives - J.left >= 1000 * long / C - 1) F.journey = { to: J.to, path: J.path, long, left: J.left, arrives: J.arrives, ramp: J.ramp, end: J.end, ...(typeof J.from === 'string' && Object.prototype.hasOwnProperty.call(sys.by, J.from) ? { from: J.from } : {}) };
  }
  return F;
}
