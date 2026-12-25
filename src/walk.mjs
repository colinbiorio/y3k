// walk.mjs — WALKING IN A PLACE (25 Dec 2026): where the two of them have got to, and which way they look.
//
// A place was a view. Its AI makes land for ninety steps round and things standing on it, and one spot was all anybody
// ever saw it from. Now a person can look about and go where they like, and the body goes with them, always there before
// the eye. Nothing here draws: place-stage.js asks where they are, and moves the world the other way.
//
// Bearings are a place's own: 0 is the way it was written to be seen, and they grow to the right. x is right, z is
// toward the eye, as the place is written.
export const REACH = 64;                       // how far from where it was written a person may go: the things stop at about 80
const R = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = (k) => k * k * (3 - 2 * k);
/** The shorter way round from one bearing to another, in degrees. */
export const shorter = (from, to) => { const d = ((to - from) % 360 + 540) % 360 - 180; return d === -180 ? 180 : d; };
export const headed = (deg) => ({ x: Math.sin(deg * R), z: -Math.cos(deg * R) });
export const bearingTo = (dx, dz) => Math.atan2(dx, -dz) / R;

export function createWalk({ reach = REACH } = {}) {
  let x = 0, z = 0, yaw = 0, pitch = 0, tx = 0, tz = 0, tyaw = 0, tpitch = 0, trip = null, held = { on: 0, turn: 0 };
  const inside = (a, b) => { const r = Math.hypot(a, b); return r > reach ? [a * reach / r, b * reach / r] : [a, b]; };
  return {
    get x() { return x; }, get z() { return z; }, get yaw() { return yaw; }, get pitch() { return pitch; },
    /** Has anybody moved, or turned, since the place was put up? */
    get out() { return Math.abs(yaw) > 12 || Math.hypot(x, z) > 1.5; }, get far() { return Math.hypot(x, z); },
    get going() { return !!trip || held.on !== 0 || held.turn !== 0 || Math.hypot(tx - x, tz - z) > 0.05 || Math.abs(tyaw - yaw) > 0.1; },
    /** Looking about, in degrees: a hand does it, so it wins over where a walk was turning to. */
    look(dyaw, dpitch) { tyaw += dyaw; tpitch = clamp(tpitch + dpitch, -24, 32); if (trip) trip.turn = null; },
    /** So many steps on (or back), the way they look. */
    step(n) { trip = null; const h = headed(tyaw); [tx, tz] = inside(tx + h.x * n, tz + h.z * n); },
    /** Keys that are held: on 1, 0 or -1, and turning the same. */
    hold(on, turn) { held = { on, turn }; if (on || turn) trip = null; },
    /** Go there, in one easy movement, and look that way when they arrive. at once: for a person who asked for less motion. */
    to(gx, gz, look = null, now = false) {
      const [a, b] = inside(gx, gz), way = Math.hypot(a - x, b - z), turn = look === null ? null : yaw + shorter(yaw, look);
      if (now) { x = tx = a; z = tz = b; if (turn !== null) yaw = tyaw = turn; pitch = tpitch = 0; trip = null; return 0; }
      trip = { x, z, yaw, pitch, a, b, turn, k: 0, s: clamp(1.4 + way * 0.14, 1.6, 7) }; tx = a; tz = b; if (turn !== null) tyaw = turn; tpitch = 0; return trip.s;
    },
    reset() { x = z = yaw = pitch = tx = tz = tyaw = tpitch = 0; trip = null; held = { on: 0, turn: 0 }; },
    /** The place as it was written to be seen, for as long as `see` takes. */
    asWritten(see) { const was = [x, z, yaw, pitch]; x = z = yaw = pitch = 0; try { return see(); } finally { [x, z, yaw, pitch] = was; } },
    tick(dt) {
      if (held.turn) tyaw += held.turn * 62 * dt;
      if (held.on) { const h = headed(tyaw), n = held.on * 7 * dt; [tx, tz] = inside(tx + h.x * n, tz + h.z * n); }
      if (trip) {
        trip.k = Math.min(1, trip.k + dt / trip.s); const k = soft(trip.k), q = soft(Math.min(1, trip.k * 1.5));     // they turn to it first
        x = trip.x + (trip.a - trip.x) * k; z = trip.z + (trip.b - trip.z) * k; if (trip.turn !== null) { yaw = trip.yaw + (trip.turn - trip.yaw) * q; pitch = trip.pitch * (1 - q); }
        if (trip.k >= 1) trip = null; else if (trip.turn !== null) return;
      } else { const w = 1 - Math.exp(-dt * 6); x += (tx - x) * w; z += (tz - z) * w; }
      const l = 1 - Math.exp(-dt * 13); yaw += (tyaw - yaw) * l; pitch += (tpitch - pitch) * l;
      if (Math.abs(yaw) > 720) { const n = Math.trunc(yaw / 360) * 360; yaw -= n; tyaw -= n; }
    },
  };
}

/** How high the body goes when it has walked: it keeps over the ground as it was written to, or, from up high, only clear of a hill. */
export const footing = (ground0, ground) => (ground0 > -6 ? ground - ground0 : Math.max(0, ground + 2.4));

/** Where to stand to see a thing: short of it, and turned so that the body is not in front of it. wide: how much of a side is seen, in degrees. */
export function standBefore(from, thing, wide = 30) {
  let dx = thing.x - from.x, dz = thing.z - from.z; if (Math.hypot(dx, dz) < 0.5) { dx = 0; dz = -1; }
  const d = Math.hypot(dx, dz), off = Math.min(d, thing.r + 3 + Math.min(14, thing.tall * 0.9)), b = bearingTo(dx, dz);
  return { x: thing.x - dx / d * off, z: thing.z - dz / d * off, look: b - Math.min(14, wide * 0.4) };
}

/** What a line says of going, or null: `walk lighthouse`, `walk to the pier`, `walk back`, `walk on`, `walk round`. */
export function readWalk(line) {
  const m = /^\s*walk\b(?:\s+(?:to|toward|towards|up to))?(?:\s+the)?\s*(.*?)\s*\.?\s*$/i.exec(String(line || '')); if (!m) return null;
  const w = m[1].toLowerCase().replace(/\s+/g, '-'); if (!w || /^(on|ahead|forward|onward)$/.test(w)) return { on: 12 };
  if (/^(back|home|start|where-we-began|the-start)$/.test(w)) return { back: true };
  if (/^(round|around|about)$/.test(w)) return { turn: 90 }; if (w === 'left' || w === 'right') return { turn: w === 'left' ? -70 : 70 };
  return /^[a-z][\w-]{0,30}$/.test(w) ? { to: w } : null;
}
