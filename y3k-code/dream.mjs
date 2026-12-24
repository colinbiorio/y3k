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
      at: Number.isFinite(j.t) ? j.t * 1000 : null, asked: text(j.heard, 200),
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

// WHAT COMES BACK TO IT WHEN IT IS SPOKEN WITH (life.remember, 0.3.50). The presence in the room and the one living in
// lucid are the same mind on the same sign-in, and the one in the room did not know a day the other had lived: asked
// about someone it had taken tea with for weeks, it had never heard the name. Now a line said to it brings back what it
// has to do with: who it knows there, what it keeps of itself (memory.md, its own words), and, when the talk turns to
// that life, the few moments that answer. Read here, chosen here, and only those few go with the line (src/lived.mjs).
export const BACK_MAX = 5;           // moments brought back with one line
const SELF_MAX = 1200;               // of memory.md: lucid keeps it shorter than this itself
const OF_LIFE = /\b(dream(s|t|ed|ing|land)?|asleep|slept|sleep(ing)?|lucid|lived?|life|living|(your|the|that|dreamed|other|own) world|been up to|been doing|in there|over there|your (days?|friends?|people|town|street|village))\b/i;
const OF_MEMORY = /\b(remember(?! to\b)|recall|forgot(ten)?|forget|memor(y|ies)|that time|last time)\b/i;
const EMPTY = new Set(('the and for you your was were are with that this what when where who how why did does have has had not but from about them they their there then than she her his him its our out into been just like some any all can could would should will tell say said know think really very one more get got let yes hey ' +
  'dream dreams dreamed dreaming asleep slept sleep sleeping lucid live lived life living world remember recall memory forgot time last doing thing things try tried trying went going gone came come made make did done see saw look looked like liked want wanted').split(' '));
const wordsOf = (s) => new Set((String(s).toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).map((w) => (w.length > 4 ? w.replace(/(?<!s)s$/, '') : w)).filter((w) => w.length > 2 && !EMPTY.has(w)));
const nameIn = (name, words) => name.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2 && w !== 'the').some((w) => words.has(w));
const spoken = (s) => new Set(String(s).toLowerCase().match(/[\p{L}\p{N}]+/gu) || []);

/** The moments a line brings back, oldest first, and the people it names. `before`: what was said just before it, which
 *  counts for less but keeps the talk on whoever it was about. Nothing, when the talk is not of that life. */
export function broughtBack(moments, others, { about = '', before = '', max = BACK_MAX } = {}) {
  const now = spoken(about), then = spoken(before);
  const known = (Array.isArray(others) ? others : []).filter((o) => o && typeof o.id === 'string' && text(o.name, 40));
  const named = known.filter((o) => nameIn(o.name, now));
  const people = named.length ? named : known.filter((o) => nameIn(o.name, then));
  const life = OF_LIFE.test(about), asks = life || OF_MEMORY.test(about);
  if (!people.length && !asks) return { people: [], moments: [], life };
  const ids = new Set(people.map((o) => o.id));
  const list = moments.filter((m) => m.say || m.thought);   // (those whose picture did not hold, too: the words did)
  const have = list.map((m) => wordsOf(`${m.thought} ${m.say} ${m.answer} ${m.asked} ${m.placeName}`));
  // (their name is counted once, below: it is in most of the moments with them)
  const weigh = (words, share) => [...words].filter((w) => !people.some((o) => nameIn(o.name, new Set([w])))).map((w) => { let n = 0; for (const h of have) if (h.has(w)) n += 1; return [w, n ? share * Math.log(1 + list.length / n) : 0]; }).filter(([, v]) => v > 0);
  const wanted = [...weigh(wordsOf(about), 1), ...weigh(wordsOf(before), 0.25)];
  const scored = list.map((m, i) => {
    let of = 0; for (const [w, v] of wanted) if (have[i].has(w)) of += v;
    const theirs = ids.has(m.with);
    return { m, score: of + (theirs ? 2 : 0), fits: ids.size ? theirs || people.some((o) => nameIn(o.name, have[i])) : of > 0 };
  }).filter((x) => x.fits);
  scored.sort((a, b) => b.score - a.score || b.m.n - a.m.n);
  // (only what answers about as well as the best does: one word they share is not a memory of the same thing)
  let picked = scored.filter((x) => x.score >= scored[0].score * 0.6).slice(0, max).map((x) => x.m);
  if (!picked.length && life) picked = list.slice(-max);   // asked of its life and nothing in particular: the last of it
  return { people: people.slice(0, 2), moments: picked.sort((a, b) => a.n - b.n), life: life && !people.length };
}

export function createDream({ dir, random = Math.random } = {}) {
  let kept = null;            // the life as last read: { key, moments, scenes, people }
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
    kept = { key, moments, scenes: scenesOf(moments), people: peopleOf(readJson('others.json'), moments) };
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
  /** What a line said to it brings back (broughtBack), and no more of the life than that: `quiet` when it brings back
   *  nothing, `none` when no life has been lived here. What it keeps of itself and has still to do come only when it is
   *  asked about its life there, not about someone or something in it. */
  function remember({ about = '', before = '' } = {}) {
    const life = read();
    const last = life?.moments[life.moments.length - 1];
    if (!last) return { ok: true, none: true };
    const others = readJson('others.json');
    const back = broughtBack(life.moments, others, { about: text(about, 600), before: text(before, 1200) });
    if (!back.people.length && !back.moments.length) return { ok: true, quiet: true };
    let self = ''; if (back.life) try { self = text(readFileSync(join(dir(), 'memory.md'), 'utf8'), SELF_MAX); } catch { /* it has kept nothing yet */ }
    const asked = wordsOf(`${about} ${before}`);
    const near = (notes) => (Array.isArray(notes) ? notes : []).map((n) => text(n, 200)).filter(Boolean)
      .map((n, i) => ({ n, s: [...wordsOf(n)].filter((w) => asked.has(w)).length, i })).sort((a, b) => b.s - a.s || a.i - b.i).slice(0, 4).map((x) => x.n);
    // whoever answered, by the name it knows them by now, not as they looked that day
    const names = new Map((Array.isArray(others) ? others : []).map((o) => [o?.id, text(o?.name, 40)]));
    const by = (m) => (names.get(m.with) ? m.answer.replace(/^.*?: (?=“)/, `${names.get(m.with)}: `) : m.answer);
    const looks = (o) => { const n = text(o.name, 40), w = text(o.who, 160); return w.startsWith(n) ? w.slice(n.length).replace(/^[,\s]+/, '') : w; };
    const day = last.clock == null ? null : Math.floor(last.clock / 1440);
    const plans = !back.life ? [] : (Array.isArray(others) ? others : []).flatMap((o) => (Array.isArray(o?.plans) ? o.plans : []))
      .filter((p) => Array.isArray(p) && day != null && p[0] >= day).map((p) => text(p[1], 120)).filter(Boolean).slice(0, 3);
    return { ok: true, awake: awake(), lived: last.n, at: last.at, when: last.when, place: last.placeName, self, plans,
      people: life.people.map((p) => p.name),
      of: back.people.map((o) => ({ name: text(o.name, 40), who: looks(o), notes: near(o.notes) })),
      moments: back.moments.map((m) => ({ n: m.n, place: m.placeName, when: m.when, thought: m.thought, say: m.say, answer: by(m), ...(m.asked ? { asked: m.asked } : {}) })) };
  }
  return { dream, picture, remember, life: read };
}
