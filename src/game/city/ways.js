// ways.js — WHERE THE GODS GO: Nedjem's places and the ways between them, Medjat's round among the columns, the sky Ashat has.
// No page, no three: the suite walks every way of it and finds nothing standing in it. The city's frame (plan.js): a along the
// axis, inward; y up; c across it, to the south. A yaw faces (sin, cos) in (a, c).
import { rams, HALL, SMALL, columns, GREAT, PYLON, TOWN, QUAY, RIVER } from './plan.js';

const E = Math.PI / 2;                                     // facing inward, along the way; -E, back toward the river
// ---- Nedjem: a cat has a few places she likes, and goes from one to another when she likes
// `up`: she leaps to it from the ground beside; `by`: when she would choose it ('day', 'night', or either)
const back = (i, s) => { const r = rams.filter((q) => q.s === s)[i]; return { a: r.a, y: 2.44, c: r.c + s * 0.72, yaw: s > 0 ? Math.PI : 0 }; };      // the flat of a ram's back
export const SPOTS = [
  { id: 'way', at: { a: -146, y: 0, c: -3, yaw: -E }, pose: 'sit' },
  { id: 'landing', at: { a: -173.5, y: QUAY.top, c: -4.5, yaw: -E }, pose: 'sit' },
  { id: 'ram-1', at: back(6, 1), pose: 'lie', up: true },
  { id: 'ram-2', at: back(13, -1), pose: 'lie', up: true },
  { id: 'court-1', at: { a: -112, y: 0, c: 4.2, yaw: -E - 0.6 }, pose: 'sit' },
  { id: 'ram-3', at: back(20, 1), pose: 'sit', up: true },
  { id: 'court-2', at: { a: -72, y: 0, c: -4.4, yaw: -E + 0.5 }, pose: 'lie', by: 'day' },
  { id: 'ram-4', at: back(28, -1), pose: 'lie', up: true },
  { id: 'court-3', at: { a: -38, y: 0, c: 3.6, yaw: -E }, pose: 'sit' },
  { id: 'king', at: { a: -8.6, y: 0, c: 4.6, yaw: -E - 0.3 }, pose: 'sit' },
  { id: 'fire', at: { a: -8.4, y: 0, c: -9.6, yaw: 2.4 }, pose: 'lie', by: 'night' },
  { id: 'gate', at: { a: 6.5, y: 0, c: -1.3, yaw: -E }, pose: 'sit' },
  { id: 'door', at: { a: 19.5, y: 0, c: 1.6, yaw: -E + 0.2 }, pose: 'lie' },
  { id: 'nave', at: { a: 33, y: 0, c: -1.7, yaw: -E }, pose: 'sit' },
  { id: 'side', at: { a: 40.6, y: 0, c: 9.0, yaw: 3.0 }, pose: 'lie' },
  { id: 'doors', at: { a: 62, y: 0, c: 1.2, yaw: -E }, pose: 'sit' },
];
// the line she keeps to between them: a little to one side of the middle, the side she is on; closer in through the gate
export const lane = (a) => (a < -6 ? 3.4 : a < 17.5 ? 1.6 : 2.2);
/** The way from where she is to a place of hers: points on the ground, the last one beside what she leaps to. */
export function catWay(from, spot) {
  const t = spot.at, side = (c) => (c < 0 ? -1 : 1), foot = spot.up ? [t.a, side(t.c) * 5.7] : [t.a, t.c], s = Math.abs(from[1]) > 0.4 ? side(from[1]) : side(foot[1]), far = Math.abs(foot[0] - from[0]), way = Math.sign(foot[0] - from[0]) || 1, on = (a) => [a, s * lane(a)], aside = ([a, c]) => a > 17 && Math.abs(c) > 4;
  if (far < 5 && !aside(from) && !aside(foot)) return [foot];
  const out = [on(aside(from) ? from[0] : from[0] + way * Math.min(2.5, far / 3))], turns = [QUAY.a1 - 3.6, QUAY.a1 + 3.2, -6.2, 17.6];          // where the line steps in or out: by the landing's steps, through the gate
  for (const a of way > 0 ? turns : [...turns].reverse()) if ((a - out[0][0]) * way > 0 && (foot[0] - a) * way > 0) out.push([a, s * 1.6]);
  out.push(on(aside(foot) ? foot[0] : foot[0] - way * Math.min(2.4, far / 3)), foot); return out;
}
// how high the ground is under her: the landing and its two steps
export const catFloor = (a, c) => (a < QUAY.a1 && a > QUAY.a0 && Math.abs(c) < QUAY.c ? QUAY.top : a >= QUAY.a1 && a < QUAY.a1 + 0.9 && Math.abs(c) < 3 ? QUAY.top - 0.3 : a >= QUAY.a1 && a < QUAY.a1 + 1.8 && Math.abs(c) < 3 ? QUAY.top - 0.6 : 0);

// ---- Medjat: the aisles of the hall. Long ones run with the axis; two broad ones cross it where no column stands in the way
export const AISLES = [0, 9, -9, 14.65, -14.65, 19.95, -19.95, 25.25, -25.25, 30.55, -30.55], CROSS = [32.35, 48.85];
const gaps = Array.from({ length: 8 }, (_, j) => HALL.mid + (j - 3.5) * SMALL.step);
/** Where in an aisle one may stand to read a wall or a column: between two of them, along it. */
export const standsIn = (c) => (c === 0 ? [21, 25.4, 33, 40.6, 48.2, 55.8, 61] : gaps);
/** From one point of the hall to another by its aisles: along, across, along. */
export function hallWay(from, to) {
  const nearest = (list, v) => list.reduce((b, x) => (Math.abs(x - v) < Math.abs(b - v) ? x : b), list[0]), c0 = nearest(AISLES, from[1]), c1 = nearest(AISLES, to[1]), out = [];
  if (Math.abs(from[1] - c0) > 0.2) out.push([from[0], c0]);
  if (c0 !== c1) { const mid = (from[0] + to[0]) / 2, x = CROSS.reduce((b, q) => (Math.abs(q - from[0]) + Math.abs(q - to[0]) < Math.abs(b - from[0]) + Math.abs(b - to[0]) - (Math.abs(q - mid) < Math.abs(b - mid) ? 0.01 : 0) ? q : b), CROSS[0]); out.push([x, c0], [x, c1]); }
  out.push([to[0], c1]); if (Math.abs(to[1] - c1) > 0.2) out.push([to[0], to[1]]);
  return out;
}
// the nearest place to a point where she can stand: out of every column's foot
export function clearOf(a, c, r = 0.65) {
  for (let k = 0; k < 8; k++) for (const q of columns) { const m = (q.great ? GREAT.foot : SMALL.foot) + r, da = a - q.a, dc = c - q.c, d = Math.hypot(da, dc); if (d < m) { a = q.a + (d > 1e-6 ? da / d : 1) * m; c = q.c + (d > 1e-6 ? dc / d : 0) * m; } }
  a = Math.max(HALL.a0 + 1.4, Math.min(HALL.a1 - 1.6, a)); c = Math.max(-HALL.c + 1.4, Math.min(HALL.c - 1.4, c));
  // held in by an end wall, with a column at her elbow: she steps along the wall
  for (const q of columns) { const m = (q.great ? GREAT.foot : SMALL.foot) + r, da = a - q.a, dc = c - q.c; if (Math.hypot(da, dc) < m - 1e-3) c = q.c + (dc < 0 ? -1 : 1) * Math.sqrt(Math.max(0, m * m - da * da)); }
  return [a, c];
}
export const inHall = (a, y, c) => a > HALL.a0 - 1 && a < HALL.a1 && Math.abs(c) < HALL.c && y < 20 && y > -1;

// ---- Ashat: the open air over the river, the way and the court; never through the gate's towers or under the roof
export const SKY = { a0: RIVER.shore - 60, a1: -13, c: 64, y0: 5, y1: 46 };
/** What keeps a bird of hers out of the stone: a push (m/s2) away from the gate and up off the roofs, or null. */
export function skyWall(a, y, c) {
  if (a > -7 && y < PYLON.tall + 9 && Math.abs(c) < PYLON.c1 + 6) return [-26 * Math.min(3, (a + 7) / 4 + 0.4), 3, 0];
  if (a > TOWN.a1) return [-20, 0, 0];
  if (a > -40 && a < -9 && c > 22 && c < 87 && y < 17) return [-4, 22, -8];          // the temple of Ramesses III
  if (a > -74 && a < -49 && c < -22 && c > -43 && y < 9.5) return [0, 22, 6];          // the shrine of Seti II
  if (a < TOWN.a0 + 3 && a > TOWN.a0 - TOWN.thick - 4 && Math.abs(c) > 13 && y < (Math.abs(c) < 29 ? 15.5 : 12.5)) return [0, 22, 0];          // the brick wall, and the two towers of its gate
  if (a > RIVER.shore + 5 && a < TOWN.a0 - 9 && Math.abs(c) > 14 && y < 13.5) return [0, 22, 0];          // the houses along the bank
  return null;
}
