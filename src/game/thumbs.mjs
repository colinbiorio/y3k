// thumbs.mjs : what the buttons under the right thumb are, wherever the body is. Pure: view.js draws them.
// Two round ones that are held (up, and down) and one wide one that is tapped, which says what it does: the next thing
// there is to do here. Nothing in a ship then needs a key, or a word in a list to be found first.

/** the wide one in space. s: { wait, cross, turned, journey, guide, dawn, busy, target, by, high, stand, home, ground, deep } */
export function deedIn(s) {
  if (s.wait || s.busy || s.dawn) return null;
  if (s.cross) return s.turned ? null : { id: 'back', text: 'turn round' };
  if (s.journey || s.guide) return { id: 'stop', text: 'stop' };
  if (s.target) return { id: 'go', text: `go to ${s.target}` };
  if (!(s.high < s.stand)) return null;          // (by a world: no farther than where the light sets a ship down)
  if (s.home) return { id: 'home', text: 'home, down to the island' };
  if (s.deep) return s.high > 200 ? { id: 'down', text: `into ${s.by}'s clouds` } : null;
  return s.ground ? { id: 'land', text: `land on ${s.by}` } : null;
}

/** all of them. o: { space: deedIn's answer or null, inSpace, still (space: nothing to rise or sink in), aboard, climbing, light, sky (there is a way up from here), near: a ship's kind, ours: the one left out of reach, flying,
 *  high: how far the ship is over what is under it, settling, under: 'the ground', 'the water' or 'the island' */
export const LOW = 40;
export function thumbs(o) {
  if (o.inSpace) return { up: o.still ? '' : 'rise', down: o.still ? '' : 'sink', dash: false, off: null, deed: o.space || null };
  if (o.aboard) return { up: 'rise', down: 'sink', dash: false, ...inAir(o) };
  return { up: 'jump', down: o.flying ? 'sink' : '', dash: true, off: null, deed: o.near ? { id: 'board', text: `board the ${o.near}` } : o.ours ? { id: 'call', text: `call the ${o.ours}` } : null };
}

// low, the way up is the wide one and stepping off the small one; high up, the way down is
function inAir(o) {
  if (o.light) return { off: null, deed: null }; const climb = o.sky ? { id: 'climb', text: 'up to space' } : null;
  if (o.climbing || o.settling) return { off: null, deed: { id: 'level', text: 'stop' } };
  return o.high > LOW ? { off: climb, deed: { id: 'settle', text: `down to ${o.under || 'the ground'}` } } : { off: { id: 'off', text: 'step off' }, deed: climb };
}

/** a way down to a place by itself: over it first, then down. from, to: [x, y, z]; floor(x, z): the ground under the way */
export const settleTime = (from, to) => Math.min(16, 3 + Math.hypot(to[0] - from[0], to[2] - from[2]) / 900 + Math.max(0, from[1] - to[1]) / 700);
export function settleAt(from, to, u, floor = () => 0) {
  const s = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (6 * x - 15) + 10); }, over = s(u / 0.86), down = s((u - 0.08) / 0.92);
  const x = from[0] + (to[0] - from[0]) * over, z = from[2] + (to[2] - from[2]) * over, y = from[1] + (to[1] - from[1]) * down;
  return [x, u < 0.9 ? Math.max(y, floor(x, z) + 6 + 60 * (1 - over)) : y, z];
}

/** the hands while a ship climbs by itself: ahead and up, more and more; t: for how long it has */
export const CLIMBS = { pitch: 1, most: 420 };
export const climbBy = (t) => CLIMBS.most * Math.min(1, Math.max(0, t - 1.5) / 8) ** 2;
/** a hand that takes the ship back (while it goes down, rising does too) */
export const takesOver = (inp) => !!inp && (Math.hypot(inp.move?.[0] || 0, inp.move?.[1] || 0) > 0.3 || !!inp.down || !!inp.up || !!inp.board);
