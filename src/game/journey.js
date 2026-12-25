// journey.js — THE FIRST JOURNEY (GAME.md; 24 December 2026). The world was beautiful and called nobody anywhere: a
// newcomer walked, and there was more water. Now a light stands far off in the void, asleep, and it takes two to wake it:
// the person, and the one who walks beside them (beside.js). It opens onto the island, where three more stand along the
// beach, one after another, each asking the two for something else:
//
//  - join:  two rings, one each; a thread of light joins them through it, and it wakes.
//  - walk:  it goes along the beach, and only while they both keep by it.
//  - guard: two machines rise round it, one of them behind. Back to back; then the rings.
//  - apart: one ring is on the sand and the other far out on the water, where only light can stand. The thread holds
//           while the person keeps the other in sight.
//
// Nothing here asks a mind anything: it works for a body with none, and there.mjs tells a mind where they are in it.
// Nobody can fail it. What is left half done waits. No page and no three here (the suite walks it from end to end);
// journey-art.js draws it, sound.js gives each its note.
export const LAMPS = [
  { id: 'first', place: 'void', kind: 'join', at: [5, -46], along: [1, 0] },
  { id: 'strand', place: 'island', kind: 'walk', at: [-218, -1264], path: [[-218, -1264], [-212, -1240], [-215, -1205], [-210, -1184]] },
  { id: 'watch', place: 'island', kind: 'guard', at: [-197, -1146], along: [0.6, 0.8] },
  { id: 'between', place: 'island', kind: 'apart', at: [-171, -1025], here: [-152, -1032], there: [-190, -1018] },
];
export const KINDS = ['join', 'walk', 'guard', 'apart'];
export const NEAR = 13, IN = 1.15, SPREAD = 1.7, BY = 6.5;      // m: it stirs; standing in a ring; a ring from the middle; walking by it
export const TAKES = { join: 3, guard: 3, apart: 5 }, PACE = 2.8; // s: the thread held; m/s: how fast the walking one goes
export const SIGHT = 0.3;                                       // rad: how near the middle of the eye is "in sight"
export const FORGETS = 70;                                      // m: this far off, the machines lie down again
export const cleanLit = (l) => LAMPS.map((x) => x.id).filter((id) => Array.isArray(l) && l.includes(id));

const off = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** the point `s` metres along a path */
export function alongPath(path, s) {
  for (let i = 1; i < path.length; i++) { const d = off(path[i - 1], path[i]); if (s <= d || i === path.length - 1) { const t = Math.min(1, s / d); return [path[i - 1][0] + (path[i][0] - path[i - 1][0]) * t, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * t]; } s -= d; }
}
export const lengthOf = (path) => path.slice(1).reduce((n, p, i) => n + off(path[i], p), 0);

/** `lit`: the ids already awake. */
export function createJourney(lit = []) {
  const j = { lit: cleanLit(lit), place: null, lamp: null, post: null, rings: [], thread: 0, k: 0, events: [], at: null };
  let near = false, raised = false, freed = false, walked = 0, said = '', callT = 3, held = 0, side = 0, outside = false, fresh = false, moved = [0, 0];
  const say = (type, more = {}) => j.events.push({ type, ...more }), once = (type) => { if (said !== type) { said = type; say(type); } };
  const begin = (place) => { fresh = false; j.place = place; j.lamp = LAMPS.find((l) => l.place === place && !j.lit.includes(l.id)) || null; near = raised = freed = outside = false; walked = 0; j.k = 0; j.thread = 0; j.post = null; j.rings = []; said = ''; callT = 3; held = 0; if (place !== 'void') moved = [0, 0]; };
  /** where a lamp stands now (the void's numbers begin again under a body gone far: shift) */
  j.where = (l) => (l === j.lamp && l.kind === 'walk' ? alongPath(l.path, walked) : l.kind === 'walk' ? l.path[l.path.length - 1] : [l.at[0] - (l.place === 'void' ? moved[0] : 0), l.at[1] - (l.place === 'void' ? moved[1] : 0)]);
  j.here = () => LAMPS.filter((l) => l.place === j.place && (l === j.lamp || j.lit.includes(l.id)));
  j.whole = () => j.lit.length === LAMPS.length;
  j.again = () => { j.lit = []; begin(j.place); };
  j.shift = (dx, dz) => { if (j.place === 'void') { moved = [moved[0] + dx, moved[1] + dz]; for (const p of [j.at, j.post, ...j.rings]) if (p) { p[0] -= dx; p[1] -= dz; } } };
  j.guarding = () => raised && !freed;
  /** `them`, `mate`: [x, z] of the person's body and of the one beside them (null: they walk alone); `yaw`: the way the
   *  person looks; `foes`: how many of this lamp's machines still stand; `able`: false aboard a ship or at the speed of light. */
  j.step = (dt, { place, them, mate = null, yaw = 0, foes = 0, able = true }) => {
    if (place !== j.place) begin(place);
    // the first, once awake, is a way to the island: walked into, from outside it. Whoever has just woken it stands in a ring
    // 1.7 m from its middle, told to walk into it: that is outside already (it asked for 3 m, and nothing happened)
    if (place === 'void' && j.lit.includes('first')) { const d = off(them, j.where(LAMPS[0])); if (d > 1.5) outside = true; else if (((outside && d < 1.1) || (fresh && d < 0.5)) && able) { outside = fresh = false; say('through'); } }
    const l = j.lamp; j.post = null; j.rings = []; j.at = null;
    if (!l || dt <= 0) { if (!l) j.thread = 0; return; }
    const at = j.at = j.where(l), d = off(them, l.kind === 'apart' ? l.here : at);
    if ((callT -= dt) <= 0) { callT = 4.5; say('call', { at, d }); }
    if (raised && !freed && d > FORGETS) { raised = false; held = 0; said = ''; say('leave'); }
    near = able && d < (near ? NEAR + 5 : NEAR);
    let on = false;
    if (near && !mate) once('alone');
    else if (near && l.kind === 'walk') { once('walk'); on = off(them, at) < BY && off(mate, at) < BY; if (on) { walked += PACE * dt; j.k = walked / lengthOf(l.path); } }
    else if (near && l.kind === 'guard' && !freed) {
      if (!raised) { if (d < 9) { raised = true; held = 0; once('guard'); } }
      else if ((held += dt) > 2 && !foes) { freed = true; once('free'); }
    } else if (near) {
      const [ux, uz] = l.along || [1, 0], two = l.kind === 'apart' ? [[...l.here], [...l.there]] : [[at[0] - ux * SPREAD, at[1] - uz * SPREAD], [at[0] + ux * SPREAD, at[1] + uz * SPREAD]];
      // either ring is theirs: the other one's is the one they are not at
      if (l.kind === 'apart') side = 0; else if (off(them, two[1 - side]) + 0.5 < off(them, two[side])) side = 1 - side;
      const mine = two[side], its = two[1 - side]; j.rings = [mine, its]; j.post = its;
      if (l.kind !== 'guard') once(l.kind);
      const both = off(them, mine) < IN && off(mate, its) < IN;
      if (both && l.kind === 'apart') { once('sight'); const a = Math.atan2(its[0] - them[0], its[1] - them[1]) - yaw; on = Math.abs(a - 2 * Math.PI * Math.round(a / (2 * Math.PI))) < SIGHT; } else on = both;
      j.k = Math.min(1, Math.max(0, j.k + dt / (on ? TAKES[l.kind] : -1.2)));
    } else if (l.kind !== 'walk') j.k = Math.max(0, j.k - dt / 1.2);
    j.thread += ((on ? 1 : 0) - j.thread) * (1 - Math.exp(-(on ? 5 : 8) * dt));
    if (j.k >= 1) {
      j.lit = cleanLit([...j.lit, l.id]); const i = LAMPS.indexOf(l); begin(place); outside = d > 1.1; fresh = true;
      say('lit', { id: l.id, i, at }); if (j.whole()) say('whole');
    }
  };
  /** for its mind (there.mjs): which kind of light is next here, where, and whether they hold it now */
  j.tell = () => ({ lit: j.lit.length, ...(j.lamp ? { kind: j.lamp.kind, at: j.where(j.lamp), held: j.thread > 0.5 } : {}) });
  return j;
}
export const WORDS = {
  far: 'a light, far off · it takes two to wake it',
  back: 'turn to the gold spark',
  alone: 'this light takes two · let your AI walk beside you, under controls',
  join: 'stand in a ring · the one beside you takes the other',
  walk: 'walk with it, the two of you',
  guard: 'something guards this one · back to back',
  free: 'now the rings',
  apart: 'stand in the ring · the other one is out on the water',
  sight: 'keep them in sight',
};
export const litWords = (id, n) => (id === 'first' ? 'it is awake · walk into it' : n === LAMPS.length ? 'all of them, by the two of you · they stay lit' : `awake · ${['', 'one', 'two', 'three'][LAMPS.length - n] || LAMPS.length - n} more`);
