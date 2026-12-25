// ships/seat.js — FROM THE PILOT'S SEAT, as numbers (no page, no three: test/shipyard.test.mjs). Where the eye is in each
// ship, where the pane of glass with the numbers stands before it, and where the one who flies with them is. All of it in
// the ship's own frame (../ships.js: x left, y up, z ahead). Colin, 25 December 2026: "i'm excited to be able to just fly
// around the spaceship in our solar system".
import { KIND } from '../ships.js';

// eye: from the seat; pane: from the eye, and how wide; mate: where its feet are, the way it faces (0 is ahead), and how it is there
export const SEATS = {
  skiff: { eye: [0, 0.74, 0.02], pane: [0, -0.18, 0.6, 0.35], mate: { p: [1.95, -0.35, 3.3], yaw: -0.12, how: 'flying' } },        // one seat: it flies at the wing
  dart: { eye: [0, 0.74, 0.05], pane: [0, -0.21, 0.72, 0.42], mate: { p: KIND.dart.rear, yaw: 0, how: 'seated' } },              // the seat behind; before the eye, its light on the pane
  dhow: { eye: [-0.95, 1.3, -1.2], pane: [0, -0.27, 0.92, 0.54], mate: { p: [0.12, -0.02, 0.65], from: 'seat', yaw: -0.2, how: 'standing' } },      // standing at the helm's right, clear of the sail
  ark: { eye: [0, 0.98, 0.1], pane: [0, -0.27, 0.92, 0.54], mate: { p: [1.35, -0.45, 2.4], from: 'seat', yaw: -0.25, how: 'standing' } },
  carrier: { eye: [0, 1.5, 0.1], pane: [0, -0.27, 0.92, 0.54], mate: { p: [1.4, -0.55, 2.55], from: 'seat', yaw: -0.2, how: 'standing' } },
};
const add = (a, b) => a.map((x, i) => x + b[i]);
export const eyeOf = (kind) => add(KIND[kind].seat, SEATS[kind].eye);
export const mateOf = (kind) => { const m = SEATS[kind].mate; return { p: m.from === 'seat' ? add(KIND[kind].seat, m.p) : [...m.p], v: [0, 0, 0], yaw: m.yaw, grounded: m.how !== 'flying', flying: m.how === 'flying', seated: m.how === 'seated' || null, dashT: 0, speaks: 0 }; };
/** where the pane stands from the eye and how wide it is drawn: [x, y, z, wide]. On a picture held upright (a phone) it is
 *  higher and narrower: all of it is seen, and the thumbs' buttons are under it. `fov` in degrees, upright */
export function paneAt(kind, aspect, fov) {
  const [x, y, z, w] = SEATS[kind].pane, tan = Math.tan((fov * Math.PI) / 360); if (aspect >= 0.9) return [x, y, z, w];
  return [x, -0.2 * tan * z, z, Math.min(w, 2 * z * tan * aspect * 0.6)];
}

// THE HEAD: held, it looks about while the ship goes on as it was; let go, it comes back to the way ahead
export const NECK = { yaw: 2.4, pitch: 1.1, back: 5 };
const hold = (v, m) => Math.min(m, Math.max(-m, v));
export function turnHead(head, look, held, dt) {
  if (held) { head.yaw = hold(head.yaw + look[0], NECK.yaw); head.pitch = hold(head.pitch + look[1], NECK.pitch); return true; }
  const k = Math.exp(-NECK.back * dt); head.yaw *= k; head.pitch *= k;
  if (Math.abs(head.yaw) + Math.abs(head.pitch) < 1e-3) head.yaw = head.pitch = 0;
  return false;
}
// in and out by the zoom: nearer than the eye stands outside is the seat; further is outside again
export const stepIn = (inside, zoom, atNearest) => (zoom < 0 && atNearest ? true : zoom > 0 ? false : inside);

/** what the pane says, from the line the place already says of the ship (space.js line(): its parts between dots), or on
 *  the island and in the void from its speed and height */
export function paneOf({ line = null, v = 0, high = 0, place = '', thr = 0 } = {}) {
  if (line) { const q = line.split(' · '), round = /^(going round it) at (.+)$/.exec(q.at(-1)); if (round) return { big: round[2], top: q[0], low: round[1], thr };
    return { big: q.length > 3 ? q[1] : q.at(-1), top: q[0], low: q.length > 3 ? [q[2], q[3]].join(' · ') : q.length > 2 ? q[1] : '', thr }; }
  const k = Math.round(v * 3.6);
  return { big: `${k.toLocaleString('en-US')} km/h`, top: place, low: `${high < 1000 ? `${Math.max(0, Math.round(high))} m` : `${(high / 1000).toFixed(1)} km`} up`, thr };
}
