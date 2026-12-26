// Everything that is worked out about a scene before it is seen: where 24,000 motes stand, and its rehearsal. Only numbers in
// and numbers out, so that it can be done away from the page's own thread (holo-worker.js): done there, a few milliseconds a
// frame, it was three quarters of a second of every scene of a flow taken from the frames it was drawn between
// (Colin, 25 December 2026: sixty frames a second). Where there is no worker it is done here, a little at a time, as before.
import { goes, rehearsing, talk, touching, lasts } from './holo.mjs';
import { MAKE_REACH, standOn } from './make.mjs';
import { beatIn, tuneIn } from './holo-sound.mjs';
import { pretend } from './song.mjs';
import { drawing } from './drawn.mjs';

export const WIDE = 160;                  // texels a row, as carry.js
export const STAGE = 1.5 / 9;      // the stage's nine is a little inside the frame a phone shows
const golden = Math.PI * (3 - Math.sqrt(5));
const hash01 = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
export const PLAIN = [0.86, 0.9, 1];

// Where 24,000 motes stand before a scene moves them, in the stage's own numbers.
export function standFor(scene, count, letters, far = null) {
  if (scene.stand === 'make') {
    const s = standOn(scene.make, count, { letters, plain: PLAIN, number: scene.parts, within: scene.eye ? MAKE_REACH : undefined, apart: far && ((i, j) => !!far[i] && !!far[j] && far[i].some((v, k) => Math.abs(v - far[j][k]) > 1.5)) });
    if (s) {
      const skin = s.area * STAGE * STAGE / (4 * Math.PI);
      return { put: (i, o) => { for (let k = 0; k < 3; k++) o[k] = s.pos[i * 3 + k] * s.by + s.mid[k]; o[3] = s.part[i]; }, rgb: s.rgb, fine: s.fine, grain: Math.min(1.25, Math.max(0.42, 1.75 * Math.sqrt(skin))), sparse: Math.min(1.5, Math.max(0, 1.75 * Math.sqrt(skin) - 1.25)) };
    }
  }
  if (scene.stand === 'cloud') return { put: (i, o) => { for (let k = 0; k < 3; k++) { const u = hash01(i + 1, k) * 2 - 1; o[k] = k ? u * [0, 9, 5][k] : 11 * u / (1 - 0.42 * u * u); } o[3] = 0; }, rgb: null, grain: 1 };
  return { put: (i, o) => { const y = 1 - 2 * i / (count - 1), r = Math.sqrt(Math.max(0, 1 - y * y)); o[0] = 5 * r * Math.cos(golden * i); o[1] = 5 * y; o[2] = 5 * r * Math.sin(golden * i); o[3] = 0; }, rgb: null, grain: 1 };
}
// A movement whose light would flash keeps its motion and loses its light.
const LIGHT = new Set(['glow', 'show', 'size', 'red', 'green', 'blue', 'hue', 'sat']);
function* steady(m, count) {
  const at = standFor({ stand: 'orb' }, count), o = [0, 0, 0, 0];
  const r = yield* rehearsing({ lines: [{ op: 'do', name: 'it', at: 0 }], seconds: m.seconds }, { it: m }, (id) => { at.put(id, o); return { x: o[0], y: o[1], z: o[2], part: 0, c: PLAIN }; }, count, 60);
  return r.still ? { ...m, lines: m.lines.filter((l) => l.op !== 'color' && !(l.op === 'set' && LIGHT.has(l.v))) } : m;
}

const before = (holo, k) => holo.scenes.slice(0, k).reduce((n, s) => n + lasts(s), 0);
/** The words a scene is built with, inked by whoever holds a pen (body.js inkOf): a worker has none. */
export const inked = (scene, letters) => new Map((scene.stand === 'make' && letters ? scene.make : []).filter((p) => p.k === 'word').map((p) => [p.t, letters(p.t)]).filter(([, v]) => v).map(([w, v]) => [w, { at: Float32Array.from(v), rows: v.rows, wide: v.wide }]));
const penOf = (ink) => (word) => { const v = ink?.get(word); return v ? Object.assign(v.at.slice(), { rows: v.rows, wide: v.wide }) : null; };

export const JOBS = {
  /** One scene. known: its stand is held already. → { r: the rehearsal, grain, sparse, p, c: the stand as two pictures of WIDE a row } */
  * scene({ holo, moves, k, count, ink, known }) {
    const s = holo.scenes[k], own = s.stand !== 'body', at = standFor(own ? s : { stand: 'orb' }, count, penOf(ink), own ? goes(s, moves) : null), o = [0, 0, 0, 0];
    yield;
    let p = null, c = null;
    if (own && !known) {
      const size = WIDE * Math.ceil(count / WIDE) * 4; p = new Float32Array(size); c = new Uint8Array(size);
      for (let j = 0; j < count; j++) { at.put(j, o); p.set(o, j * 4); for (let n = 0; n < 3; n++) c[j * 4 + n] = 255 * (at.rgb ? at.rgb[j * 3 + n] : PLAIN[n]); c[j * 4 + 3] = at.fine ? 255 * at.fine[j] : 255; if (j % 2000 === 1999) yield; }
    }
    const from = before(holo, k), r = yield* rehearsing({ ...s, grain: at.grain, sense: (t) => ({ ...talk(t), ...touching(t), ...pretend(t), ...drawing(t), beat: beatIn(holo, k, t, from + t), tune: tuneIn(holo, k, t, from + t) }) }, moves, (id) => { at.put(id, o); return { x: o[0], y: o[1], z: o[2], part: o[3], c: at.rgb ? [at.rgb[id * 3], at.rgb[id * 3 + 1], at.rgb[id * 3 + 2]] : PLAIN }; }, count);
    return { r, grain: at.grain, sparse: at.sparse || 0, p, c };
  },
  /** A movement, with its light taken out if it would flash. */
  * move({ m, count }) { return yield* steady(m, count); },
  /** A way of living, rehearsed through some talk. → the same, or without its light */
  * living({ l, count }) {
    const orb = standFor({ stand: 'orb' }, count), o = [0, 0, 0, 0];
    const r = yield* rehearsing({ lines: l.lines, seconds: 24, sense: talk }, {}, (id) => { orb.put(id, o); return { x: o[0], y: o[1], z: o[2], part: 0, c: PLAIN }; }, count, 90);
    return r.still ? { ...l, lines: l.lines.filter((v) => v.op !== 'color' && !(v.op === 'set' && LIGHT.has(v.v))) } : l;
  },
};
/** A stand as its two pictures give it back. */
export const standIn = (p, c) => ({ put: (i, o) => { for (let k = 0; k < 4; k++) o[k] = p[i * 4 + k]; }, colour: (i) => [c[i * 4] / 255, c[i * 4 + 1] / 255, c[i * 4 + 2] / 255] });

// ---- by whom ----------------------------------------------------------------
const REST_MS = 60000;             // with nothing asked of it for this long, the worker is let go
let worker = null, broken = false, n = 0, idle = 0; const asked = new Map();
const letGo = () => { worker?.terminate(); worker = null; };
function theirs() {
  if (worker || broken || typeof Worker === 'undefined') return worker;
  try {
    worker = new Worker(new URL('./holo-worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => { const a = asked.get(data.id); asked.delete(data.id); if (data.failed) a?.no(new Error(data.failed)); else a?.yes(data.out); if (!asked.size) { clearTimeout(idle); idle = setTimeout(() => { if (!asked.size) letGo(); }, REST_MS); } };
    // it could not be made, or died: everything it was asked is done here instead
    worker.onerror = (e) => { e.preventDefault?.(); broken = true; letGo(); for (const a of asked.values()) a.no(null); asked.clear(); };
  } catch { broken = true; worker = null; }
  return worker;
}
/** Have a job done, by the worker or, failing that, here. here(steps): runs one a little at a time. */
export async function workOut(name, job, here) {
  const w = theirs();
  if (w) {
    try { clearTimeout(idle); return await new Promise((yes, no) => { const id = ++n; asked.set(id, { yes, no }); try { w.postMessage({ id, name, job }); } catch (e) { asked.delete(id); no(e); } }); }
    catch (e) { if (e) console.warn('[holo] worked out here:', e.message); }
  }
  return here(JOBS[name](job));
}
