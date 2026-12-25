// drones.js — IT PERFORMS IN THE SKY, WHEREVER YOU STAND (25 December 2026).
//
// Colin, 24 Dec 2026, of the flow: the whole field its AI's own, "constantly". At home that field is its body. Out in the
// game the same mind has the same twenty-four thousand motes (../holo-flow.js writes, ../holo-stage.js works them out), and
// here they are lights in the air: they leave the body that walks beside the person, go up, and stand in the night over the
// water or the hills as a drone swarm does, a hundred and twenty-six metres from side to side.
//
//  - It is a thing in the world. It hangs in one place: hills hide it, one can walk under it and look up into it, and when it
//    is left far behind it comes along.
//  - Where it goes up is looked for first: before the person's eyes if the land lets it be seen there, else a little to one
//    side, else higher.
//  - What it is made of lights the ground (drones-art.js), eased, so that nothing on the ground can flash.
//
// The numbers are here, with no page and no three (test/drones.test.mjs); drones-art.js draws them.
export const UNIT = 7;            // m: one of the stage's own numbers, which go from about -9 to 9
export const OUT = 190;           // m: how far off it stands
export const HIGH = 92;           // m: its middle, over the ground the person stands on
export const UP_S = 4.5;          // s: how long the last mote takes to get there
export const LEFT = 330, NEAR = 230, GONE = 2500;      // m: further than LEFT it follows until it is NEAR; further than GONE it is simply there again
const R = 9 * UNIT, TAU = 2 * Math.PI, turn = (d) => d - TAU * Math.round(d / TAU), ease = (r, dt) => 1 - Math.exp(-r * dt);
export const LOOK_UP = Math.atan2(HIGH, OUT) - 0.24;    // the pitch at which it is all in the picture, and something of the land

/** Where it stands: `at`, the person; `yaw`, the way their eye looks (view.js: forward is -sin, -cos); `high(x, z)`: the
 *  land. The first way round from there where no hill stands before the lower half of it; if there is none, the best, and higher. */
export function standAt(at, yaw, high = () => 0) {
  let best = null;
  for (const off of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, Math.PI]) {
    const y = yaw + off, dx = -Math.sin(y), dz = -Math.cos(y); let slope = 0;
    for (const side of [-0.2, 0, 0.2]) for (let r = 15; r <= OUT + R; r += 15) slope = Math.max(slope, (high(at[0] + (dx * Math.cos(side) - dz * Math.sin(side)) * r, at[2] + (dz * Math.cos(side) + dx * Math.sin(side)) * r) - at[1] - 1.6) / r);
    if (!best || slope < best.slope - 1e-6) best = { slope, dx, dz };
    if (slope < (HIGH - 0.7 * R) / OUT) break;
  }
  const y = at[1] + Math.min(420, Math.max(HIGH, best.slope * OUT + 0.7 * R));
  return [at[0] + best.dx * OUT, y, at[2] + best.dz * OUT];
}

export function createDrones() {
  const d = { p: null, yaw: 0, up: 0, from: [0, 0, 0], lit: [0, 0, 0], looks: 0, nudge: [0, 0] };
  /** `on`: something is on its stage; `at`: the person; `eye`: the way they look; `from`: where its body stands beside them, or theirs */
  d.step = (dt, { on, at, eye = 0, from = at, high = () => 0 }) => {
    d.from = [...from];
    if (on && !d.p) { d.p = standAt(at, eye, high); d.yaw = Math.atan2(at[0] - d.p[0], at[2] - d.p[2]); d.up = 0; d.looks = 3.2; }
    if (!d.p) return;
    d.up = Math.max(0, Math.min(1, d.up + (on ? dt : -dt) / UP_S));
    if (!on && !d.up) { d.p = null; return; }
    const far = Math.hypot(at[0] - d.p[0], at[2] - d.p[2]);
    if (far > GONE) d.p = standAt(at, eye, high);
    else if (far > LEFT) { const k = (far - NEAR) / far * ease(0.9, dt); d.p[0] += (at[0] - d.p[0]) * k; d.p[2] += (at[2] - d.p[2]) * k; }
    // it keeps over them as they climb, and never sinks as they go down
    const least = at[1] + HIGH * 0.8; if (d.p[1] < least) d.p[1] += (least - d.p[1]) * ease(0.6, dt);
    // it turns to them slowly, but for somebody who is under it
    if (far > 80) d.yaw += turn(Math.atan2(at[0] - d.p[0], at[2] - d.p[2]) - d.yaw) * ease(0.5, dt);
    d.looks = Math.max(0, d.looks - dt);
  };
  /** Its mind writes without seeing the land, and writes high (whales that pass overhead were out of the picture): so the
   *  whole of it is carried, slowly, until the middle of its light (`mid`, the stage's numbers) is where one looks. → [side, up], m */
  d.carry = (mid, dt) => { const z = OUT - (mid?.[2] || 0) * UNIT, want = mid ? [-mid[0] * UNIT * 0.7, HIGH * z / OUT - HIGH - mid[1] * UNIT] : [0, 0], k = ease(0.7, dt); for (let i = 0; i < 2; i++) d.nudge[i] += (Math.max(-90, Math.min(90, want[i])) - d.nudge[i]) * k; return d.nudge; };
  const via = [0, 0, 0];          // eased twice: once let a light that flickers through
  /** The light it gives, eased: `now`: [r, g, b] as it is this moment, or null */
  d.light = (now, dt) => { const k = ease(2.6, dt); for (let i = 0; i < 3; i++) { via[i] += ((now ? now[i] : 0) * d.up - via[i]) * k; d.lit[i] += (via[i] - d.lit[i]) * k; } return d.lit; };
  d.shift = (dx, dy, dz) => { if (d.p) { d.p[0] -= dx; d.p[1] -= dy; d.p[2] -= dz; } };
  /** Where the eye's middle line meets it, in the stage's own numbers, or null */
  d.touch = (eye, dir) => {
    if (!d.p || d.up < 0.8) return null;
    const s = Math.sin(d.yaw), c = Math.cos(d.yaw), n = dir[0] * s + dir[2] * c; if (n > -0.05) return null;
    const t = ((d.p[0] - eye[0]) * s + (d.p[2] - eye[2]) * c) / n; if (!(t > 0)) return null;
    const x = eye[0] + dir[0] * t - d.p[0], y = eye[1] + dir[1] * t - d.p[1] - d.nudge[1], z = eye[2] + dir[2] * t - d.p[2], nx = (x * c - z * s - d.nudge[0]) / UNIT, ny = y / UNIT;
    return Math.hypot(nx, ny) < 13 ? [nx, ny] : null;
  };
  return d;
}
