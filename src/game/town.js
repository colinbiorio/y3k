// town.js — THE TOWN IT LIVES IN, STANDING IN THE WATER (2026-12-24; GAME.md). Colin, that day: "the game and the life have
// plenty of room to grow into themselves." The game had a place to stand and nobody's days in it; a life in lucid
// (../life.js) had streets and people, and nowhere for anyone else to stand. So its town is a place of the game's map:
// each place it has lived in stands in the still water, a pane of light with what it saw there, and what was said there is
// heard as one comes near. The streets are the ones it took (y3k-code/walk.mjs) and are laid as they are walked: coming to
// a place, the ways on from it rise.
//
//  - It only reads: life.walk and life.place, from y3kode on this computer. Nothing is kept here, sent on, or thought of.
//  - The numbers are here, with no page and no three (the suite runs them); town-art.js draws them.
import { createFolk } from './folk.js';
import { LIFE_WALK_ENGINE, lightNow, holdFor } from '../life.js';
import { versionAtLeast } from '../version.mjs';

export const NEAR = 6;               // m: this close to a place, one has come to it
export const HEARD = 11;             // m: what was said there is heard
export const APART = 12;             // m: no two places nearer than this
export const SEEN = 70;              // m: a place's picture is asked for within this
export const PICTURES = 20;          // pictures held at once, the nearest
const TURNS = [0, 0.62, -0.62, 1.24, -1.24, 1.86, -1.86, 2.48, -2.48, Math.PI];
const FIRST = [0, -10];              // the first stands ahead of a body newly come

const far = (a, x, z) => Math.hypot(a.x - x, a.z - z);
// do two streets cross? (ends that touch do not)
export function crosses(a, b, c, d) {
  if (a === c || a === d || b === c || b === d) return false;
  const side = (p, q, r) => Math.sign((q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x));
  return side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b);
}

/** Is there a town to walk? → true when y3kode is here, knows the way, and a life has lived somewhere. */
export async function townThere(cmd) {
  const hello = await cmd({ cmd: 'engine.hello' }).catch(() => null);
  if (!hello?.ok || !versionAtLeast(hello.version, LIFE_WALK_ENGINE)) return false;
  return !!(await cmd({ cmd: 'life.walk' }).catch(() => null))?.place;
}

export function createTown({ cmd, light = lightNow } = {}) {
  const panes = new Map(), streets = [];
  const t = { panes, streets, at: null, came: [], line: null, folk: createFolk() };
  let asking = false, picturing = false, heardAt = null, i = 0, left = 0;
  const pane = (id, name, x, z) => { const p = { id, name, x, z, pic: null, tried: false, been: false, moments: [], folk: [], age: 0 }; panes.set(id, p); return p; };

  // where a way on from `from` stands: outward from where one came, turned aside until it is clear of every other place
  // and crosses no street; further out when there is no room; at last wherever there is room, though a street is crossed
  function room(from, out) {
    for (const strict of [true, false]) for (let r = 16; r < 60; r += 5) for (const turn of TURNS) {
      const x = from.x + Math.sin(out + turn) * r, z = from.z + Math.cos(out + turn) * r, to = { x, z };
      if ([...panes.values()].some((p) => far(p, x, z) < APART)) continue;
      if (strict && streets.some(([a, b]) => crosses(from, to, a, b))) continue;
      return to;
    }
    return { x: from.x + Math.sin(out) * 60, z: from.z + Math.cos(out) * 60 };
  }
  // the ways on from a place, laid; `r` is y3kode's own answer (walk.mjs walk)
  function lay(here, r, from) {
    here.been = true; here.moments = Array.isArray(r.moments) ? r.moments : []; here.folk = Array.isArray(r.folk) ? r.folk : [];   // (who stands there: y3kode 0.3.54, folk.js)
    const out = from ? Math.atan2(here.x - from.x, here.z - from.z) : Math.PI;
    for (const w of Array.isArray(r.ways) ? r.ways : []) {
      if (!w?.id || w.id === here.id) continue;
      let to = panes.get(w.id);
      if (!to) { const s = room(here, out); to = pane(w.id, String(w.name || ''), s.x, s.z); }
      if (!streets.some(([a, b]) => (a === here && b === to) || (a === to && b === here))) streets.push([here, to]);
    }
  }
  /** The first place: where the life last stood. → false when there is none. */
  t.begin = async () => {
    if (panes.size) return true;
    const r = await cmd({ cmd: 'life.walk' }).catch(() => null);
    if (!r?.place) return false;
    const p = pane(r.place.id, r.place.name, ...FIRST); lay(p, r, null); t.at = p; t.came.push(p);
    return true;
  };
  async function come(p) {
    asking = true;
    const from = t.at, r = await cmd({ cmd: 'life.walk', to: p.id, ...(from ? { from: from.id } : {}) }).catch(() => null);
    asking = false;
    if (r?.place?.id !== p.id) { p.shut = true; return; }           // y3kode is gone, or the place is: it stands, and leads nowhere
    p.name = r.place.name; lay(p, r, from); t.at = p; t.came.push(p);
  }
  async function picture(p) {
    picturing = true; p.tried = true;
    const r = await cmd({ cmd: 'life.place', place: p.id, light: light() }).catch(() => null);
    picturing = false;
    if (r?.ok && r.frame) p.pic = r.frame;
  }
  /** Time passes with a body at (x, z). `t.came`: places newly come to, for whoever draws; `t.line`: what is heard. */
  t.step = (dt, x, z) => {
    const near = [...panes.values()].sort((a, b) => far(a, x, z) - far(b, x, z)), n = near[0];
    if (!n) { t.line = null; return; }
    for (const p of near) { p.age += dt; p.d = far(p, x, z); }
    if (!asking && n !== t.at && !n.shut && n.d < NEAR) { if (n.been) { t.at = n; t.came.push(n); } else come(n); }
    if (!picturing) { const want = near.slice(0, PICTURES).find((p) => !p.tried && p.d < SEEN); if (want) picture(want); }
    for (const p of near.slice(PICTURES + 4)) if (p.pic) { p.pic = null; p.tried = false; }      // far behind: let go, asked for again on the way back
    // what is heard: the place one is at, a thing at a time, round again after the last
    const h = t.at && t.at.d < HEARD ? t.at : null;
    if (h !== heardAt) { heardAt = h; i = 0; left = h?.moments.length ? holdFor(h.moments[0]) / 1000 : 0; }
    else if (h && h.moments.length > 1 && (left -= dt) <= 0) { i = (i + 1) % h.moments.length; left = holdFor(h.moments[i]) / 1000; }
    t.line = h ? { place: h.name, ...(h.moments[i] || {}) } : null;
    t.folk.step(dt, t, x, z);
  };
  /** The origin moved under the body (rings.js rebase). */
  t.shift = (dx, dz) => { for (const p of panes.values()) { p.x -= dx; p.z -= dz; } t.folk.shift(dx, dz); };
  return t;
}
