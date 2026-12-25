// WHAT IS ON THE STAGE NEVER FLASHES AT ANYBODY (25 December 2026).
//
// Light that goes up and down more than three times a second over a good part of the picture can bring on a seizure (WCAG
// 2.3.1). An AI writes what is seen here, sixty times a second and out of arithmetic, so it is looked at twice. Each scene is
// rehearsed before anybody sees it, and one that would flash has its light held still (holo.mjs rehearsing). And this is the
// last word, whatever the cause: the picture as it is being drawn, in forty-eight squares, watched for as long as it is on.
// The moment it has gone up and down as often as anybody may be shown, everything on the stage is slowed to its own average
// (holo-guard.js): a flicker becomes an even light, and a leap becomes a drift.
//
// Numbers in, numbers out. test/flash-watch.test.mjs.
export const ACROSS_N = 8, UP_N = 6, SQUARES_N = ACROSS_N * UP_N;
const STEP = 0.1, RED = 0.0625;            // a flash is a tenth of full light, up and down; of deep red, which is worse, less is enough
const ENOUGH = 2;                          // this many squares together, one part in twenty-four of the picture: about what the rule calls a quarter of the middle of what one sees
export const TURNS = 5;                    // five changes of direction in a second: the third flash has begun, and it is the last
const REST_S = 2.5;                        // it goes on being slowed until it would have been steady for this long

/** The changes of direction in one number, as they come. feed → how many there were in the last second. */
export function createTurns(step = STEP) {
  let lo = null, hi = 0, dir = 0; const at = [];
  return (v, t) => {
    if (lo === null) { lo = hi = v; return 0; }
    lo = Math.min(lo, v); hi = Math.max(hi, v);
    if (dir <= 0 && v - lo >= step) { dir = 1; hi = v; at.push(t); } else if (dir >= 0 && hi - v >= step) { dir = -1; lo = v; at.push(t); }
    while (at.length && t - at[0] >= 1) at.shift();
    return at.length;
  };
}
/** Coverage adds up as light on a page does: twice as many motes in a square that is full already are no brighter. */
export const shown = (v) => 1 - Math.exp(-Math.max(0, v));

export function createFlashWatch() {
  let light, red, calm = 1e9, was = null, on = false;
  const again = () => { light = Array.from({ length: SQUARES_N + 1 }, () => createTurns()); red = Array.from({ length: SQUARES_N }, () => createTurns(RED)); was = null; };
  again();
  return {
    /** Something else is on, or it was sent to another moment: what came before is no part of it. */
    again() { again(); }, off() { again(); on = false; calm = 1e9; },
    /** Is it to be slowed? */
    get on() { return on; },
    /** px: a picture of the squares, four numbers each, light first and deep red second · t: when it was drawn. → on */
    feed(px, t) {
      let all = 0, many = 0;
      for (let i = 0; i < SQUARES_N; i++) {
        const l = shown(px[i * 4]), r = shown(px[i * 4 + 1]); all += l / SQUARES_N;
        const a = light[i](l, t), b = red[i](r, t); if (a >= TURNS || b >= TURNS) many += 1;
      }
      const whole = light[SQUARES_N](all, t) >= TURNS;
      calm = many >= ENOUGH || whole ? 0 : calm + (was === null ? 0 : Math.max(0, t - was)); was = t;
      on = calm < REST_S; return on;
    },
  };
}
