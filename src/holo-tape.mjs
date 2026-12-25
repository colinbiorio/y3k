// WHAT WAS PERFORMED, KEPT AS IT WAS (holo-flow.js writes it down, holo-again.js plays it).
//
// A flow is written while it is watched, and nothing of it was left when it stopped. This is what is needed to see it
// once more: the scenes that were on, for how long each was, what was round them and when that changed, and where they
// touched it. It is held in the open page and nowhere else: it goes when the page does, and it is never sent.
//
// What the microphone heard is not in it: neither a song it moved to, nor how loud anybody was, nor what was said.
// Numbers in, numbers out. test/holo-again.test.mjs.
export const TAPE_LEAST = 10;              // seconds: less than this is not a performance yet
const EACH = 0.05, LOST = 0.16;            // how often a finger is written down · a gap longer than this and it was not there

export function createTape() {
  const scenes = [], rounds = [], touches = [];
  return {
    /** A scene has come on. at: the seconds the performance has been going when it did. */
    scene(s, at) { const l = scenes.at(-1); if (l) l.shown = Math.max(0.05, at - l.at); scenes.push({ s, at, shown: 0 }); },
    /** The room, or what is round it, is now this. room: null while it is the one it began in. */
    round(at, room, around) { rounds.push({ at, room: room || null, around: [...(around || [])] }); },
    /** Where a finger is on it. near: 0 to 1 · pen: it is drawing (drawn.mjs). A line that was hummed is not told here. */
    felt(at, near, nx, ny, pen = 0) { if (!(near > 0.02 || pen) || at - (touches.at(-1)?.[0] ?? -1) < EACH) return; touches.push([at, near, nx, ny, ...(pen ? [1] : [])].map((v) => Math.round(v * 1000) / 1000)); },
    /** It is over. moves: the movements its scenes may have used. → what holo-again.js plays, or null: there was too little of it. */
    end(at, moves = {}) {
      const l = scenes.at(-1); if (!l) return null;
      l.shown = Math.max(0.05, at - l.at); const from = scenes[0].at, seconds = at - from;
      if (scenes.length < 2 || !(seconds >= TAPE_LEAST)) return null;
      return { seconds, moves, scenes: scenes.map((e, i) => ({ s: { ...e.s, until: e.shown, n: i }, at: e.at - from })),
        rounds: rounds.map((r) => ({ ...r, at: r.at - from })), touches: touches.map(([t, ...o]) => [t - from, ...o]) };
    },
  };
}
const lastAt = (list, t, of) => { let a = 0, b = list.length; while (a < b) { const m = (a + b) >> 1; if (of(list[m]) <= t) a = m + 1; else b = m; } return a - 1; };
/** Which scene was on, t seconds in. */
export const sceneAt = (tape, t) => Math.max(0, lastAt(tape.scenes, t, (s) => s.at));
/** What was round it then: { room, around }, or null while nothing had changed. */
export const roundAt = (tape, t) => tape.rounds[lastAt(tape.rounds, t + 1e-6, (r) => r.at)] || null;
/** Where they were touching it then, or null. */
export function touchAt(tape, t) {
  const i = lastAt(tape.touches, t, (x) => x[0]), a = tape.touches[i], b = tape.touches[i + 1]; if (!a || t - a[0] > LOST) return null;
  const k = b && b[0] - a[0] <= LOST ? (t - a[0]) / (b[0] - a[0]) : 0, mix = (j) => a[j] + ((b?.[j] ?? a[j]) - a[j]) * k;
  return { near: mix(1), nx: mix(2), ny: mix(3), ...(a[4] ? { pen: true } : {}) };
}
