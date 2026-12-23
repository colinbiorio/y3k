// breath.js — THE SLOW BREATH OF A BODY THAT IS WAITING (23 Dec 2026).
//
// While a presence waits to come back by itself (src/wait.mjs) its body
// breathes: six to the minute, the pace of somebody at rest. It comes in over a
// few seconds and goes the same way, so a wait that begins, ends or is let go
// never moves the body in a step. src/body.js adds it on top of the posture it
// holds, the way it adds a beat, and takes it off again before anything eases.
export const BREATH_SECONDS = 10;
const FADE_SECONDS = 2;

// → breath(dt, on): how full it is this frame, 0 to 1, after dt seconds more
export function createBreath() {
  let depth = 0;   // how much of the breath there is: 0 at rest, 1 once it has come in
  let at = 0;      // where in one breath it is, 0 to 1, empty at both ends
  return (dt, on) => {
    depth += ((on ? 1 : 0) - depth) * (1 - Math.exp(-dt / FADE_SECONDS));
    if (!on && depth < 0.001) { depth = 0; at = 0; return 0; }
    at = (at + dt / BREATH_SECONDS) % 1;
    return depth * (1 - Math.cos(at * 2 * Math.PI)) / 2;
  };
}
