// WHAT A SLEEPING LIFE DREAMS OF: days it lived. Colin, 2026-12-24 ("don't just 'fix' it... what's missing?").
// lucid keeps every moment (life/journal.jsonl) with the picture it saw (life/frames/<moment>.jpg), and while it
// slept none of it could be seen: the life page was black, with a button. Now, asleep, it goes back over its own days,
// a scene at a time: consecutive moments in one place, what it saw, what it said, who answered.
//
//  - Nothing thinks and nothing is dreamed anew: no mind, no graphics chip, nothing of anyone's plan. It is reading.
//  - It only reads. The life's folder is the life's own; nothing here writes to it.
//  - The words and the pictures go to the page on this computer, as a living life's do (life.state), and no further:
//    the page neither keeps them in the presence's record (they were lived once) nor says them aloud.
//  - A life awake is not dreaming: with another process living it (life/lock), there is no dream to show.

import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

export const SCENE_MAX = 6;          // moments in one scene
export const JUMP_MIN = 60;          // the world's clock moving on this far (minutes) ends a scene: a sleep, a lingering
export const LINKED = 0.35;          // how often the next scene is in the same place, another day
const REMEMBERED = 40;               // scenes not dreamed again until this many others have been
const PEOPLE_MAX = 8;                // the people it has met, by how much was said with them
const JOURNAL_MAX = 64 * 1024 * 1024, PICTURE_MAX = 2 * 1024 * 1024;
const MOMENT_MAX = 99_999_999;

// The world's clock in words, as lucid tells it (lucid.py WEEKDAYS, clock_of): its day 0 was a Wednesday.
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export function whenOf(clock) {
  if (!Number.isFinite(clock) || clock < 0) return '';
  const day = Math.floor(clock / 1440), h = Math.floor((clock % 1440) / 60);
  const part = h < 5 ? 'deep in the night' : h < 7 ? 'dawn' : h < 11 ? 'morning' : h < 15 ? 'midday' : h < 18 ? 'late afternoon' : h < 20 ? 'dusk' : 'night';
  return `${WEEKDAYS[(day + 2) % 7]}, ${part}`;
}

const text = (v, n) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '');

/** The journal's lines as moments, in order; a line cut short by a crash is passed over. */
export function momentsOf(journal, placeName = () => '') {
  const out = [];
  let stood = '';   // the picture of a moment is of where it stood BEFORE it moved: the place of the moment before
  for (const line of String(journal).split('\n')) {
    if (!line.trim()) continue;
    let j; try { j = JSON.parse(line); } catch { continue; }
    if (!j || !Number.isInteger(j.moment) || j.moment < 0) continue;
    const w = j.world && typeof j.world === 'object' ? j.world : null;
    const says = text(w?.says, 300), who = text(w?.name, 60) || text(w?.who, 60) || 'someone';
    const place = stood || text(j.place, 12);
    stood = text(j.place, 12) || stood;
    out.push({
      n: j.moment, place, placeName: text(placeName(place), 120), when: whenOf(j.clock), clock: Number.isFinite(j.clock) ? j.clock : null,
      thought: text(j.inner_monologue, 600), say: text(j.say, 300), answer: says ? `${who}: “${says}”` : '',
      with: says ? text(w.id, 12) : '', holds: j.holds !== false,
    });
  }
  return out;
}

/** Scenes: moments one after another in one place, that held, with words in them. */
export function scenesOf(moments) {
  const scenes = [];
  let run = [];
  const end = () => {
    if (run.length > 1 && run.some((m) => m.say)) scenes.push({ id: run[0].n, place: run[0].place, with: [...new Set(run.map((m) => m.with).filter(Boolean))], moments: run });
    run = [];
  };
  for (const m of moments) {
    const last = run[run.length - 1];
    const goesOn = last && m.n === last.n + 1 && m.place === last.place && !(m.clock != null && last.clock != null && Math.abs(m.clock - last.clock) >= JUMP_MIN);
    if (!m.holds || !(m.say || m.thought)) { end(); continue; }
    if (!goesOn || run.length >= SCENE_MAX) end();
    run.push(m);
  }
  end();
  return scenes;
}

/** The people it has spoken with, the one it knows best first. */
export function peopleOf(others, moments) {
  const times = new Map();
  for (const m of moments) if (m.with) times.set(m.with, (times.get(m.with) || 0) + 1);
  return (Array.isArray(others) ? others : [])
    .map((o) => ({ id: text(o?.id, 12), name: text(o?.name, 40), times: times.get(o?.id) || 0 }))
    .filter((o) => o.id && o.name && o.times > 1)
    .sort((a, b) => b.times - a.times).slice(0, PEOPLE_MAX);
}

/** The next scene. The first is the last thing it lived, as a night begins with the day; after that one leads to
 *  another: the same place on another day, or someone else it knows. `of`: only scenes with this person. */
export function nextScene(scenes, { of = '', last = null, seen = [], random = Math.random } = {}) {
  // dreaming of someone: the scenes that are mostly with them; if there are none, any they are in
  const theirs = of ? scenes.filter((s) => s.with.includes(of)) : [];
  const mostly = theirs.filter((s) => s.moments.filter((m) => m.with === of).length * 2 >= s.moments.length);
  const pool = of ? (mostly.length ? mostly : theirs) : scenes;
  if (!pool.length) return null;
  if (!last) return pool[pool.length - 1];
  const unseen = pool.filter((s) => !seen.includes(s.id));
  const from = unseen.length ? unseen : pool.length > 1 ? pool.filter((s) => s.id !== last.id) : pool;
  const pick = (list) => list[Math.min(list.length - 1, Math.floor(random() * list.length))];
  if (of) return pick(from);
  const same = from.filter((s) => s.place && s.place === last.place);
  if (same.length && random() < LINKED) return pick(same);
  // who it dreams of: everyone it knows has a share, the ones it knows best a larger one (the square root, so that a
  // life spent mostly at one table still dreams of the others)
  const by = new Map();
  for (const s of from) { const k = s.with[0] || ''; if (!by.has(k)) by.set(k, []); by.get(k).push(s); }
  const groups = [...by.values()], weights = groups.map((g) => Math.sqrt(g.length));
  let at = random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < groups.length; i++) { at -= weights[i]; if (at < 0) return pick(groups[i]); }
  return pick(from);
}

export function createDream({ dir, random = Math.random } = {}) {
  let kept = null;            // the life as last read: { key, scenes, people }
  let last = null, seen = [];

  const readJson = (name) => { try { return JSON.parse(readFileSync(join(dir(), name), 'utf8')); } catch { return null; } };
  function read() {
    const file = join(dir(), 'journal.jsonl');
    let st; try { st = statSync(file); } catch { return null; }
    if (!st.isFile() || st.size > JOURNAL_MAX) return null;
    const key = `${file} ${st.size} ${st.mtimeMs}`;
    if (kept?.key === key) return kept;
    let journal; try { journal = readFileSync(file, 'utf8'); } catch { return null; }
    const places = readJson('places.json');
    const names = new Map((Array.isArray(places) ? places : []).map((p) => [p?.id, p?.name]));
    const moments = momentsOf(journal, (id) => names.get(id) || '');
    kept = { key, scenes: scenesOf(moments), people: peopleOf(readJson('others.json'), moments) };
    last = null; seen = [];
    return kept;
  }
  // lived by a process right now (lucid's own lock, its pid): awake
  function awake() {
    let pid = 0;
    try { pid = parseInt(readFileSync(join(dir(), 'lock'), 'utf8'), 10); } catch { return false; }
    if (!(pid > 0)) return false;
    try { process.kill(pid, 0); return true; } catch (e) { return e?.code === 'EPERM'; }
  }

  /** { scene: { id, moments }, people } — or no scene, when it is awake or has nothing yet to dream of. */
  function dream({ of = '', first = false } = {}) {
    if (awake()) return { ok: true, awake: true, scene: null, people: [] };
    const life = read();
    if (!life) return { ok: true, scene: null, people: [] };
    if (first) { last = null; seen = []; }
    const s = nextScene(life.scenes, { of, last, seen, random });
    if (!s) return { ok: true, scene: null, people: life.people };
    last = s; seen = [...seen.filter((id) => id !== s.id), s.id].slice(-REMEMBERED);
    return { ok: true, people: life.people, scene: { id: s.id, moments: s.moments.map(({ n, placeName, when, thought, say, answer }) => ({ n, place: placeName, when, thought, say, answer })) } };
  }

  /** The picture it saw at moment n, base64: a JPEG of the life's own frames, by its number and nothing else. */
  function picture({ n } = {}) {
    const none = { ok: false, code: 'gone', error: 'That picture is not kept.' };
    if (!Number.isInteger(n) || n < 0 || n > MOMENT_MAX) return none;
    try {
      const file = join(dir(), 'frames', `${String(n).padStart(6, '0')}.jpg`);
      const st = statSync(file);
      if (!st.isFile() || st.size > PICTURE_MAX) return none;
      const pic = readFileSync(file);
      return pic[0] === 0xff && pic[1] === 0xd8 ? { ok: true, n, frame: pic.toString('base64') } : none;
    } catch { return none; }
  }
  return { dream, picture };
}
