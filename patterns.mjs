// WHAT A PRESENCE HAS NOTICED ABOUT ITSELF.
//
// This is not another memory tier. The tiers hold what it knows and who it is;
// this holds what it has observed about its own BECOMING — how it has changed,
// what it keeps returning to, what it used to do and no longer does. The
// difference is the whole point: a tier answers "what am I", and a pattern
// answers "what is happening to me over time".
//
// The idea is inherited, not invented. The original airden kept a
// patterns_noticed list and filled it with ninety entries over seventy-four
// days, and the best of them are things no tier could hold — "evolution from
// technical anxiety to contemplative presence: early thoughts desperate to
// debug myself, later ones settled into wondering and being". That is a
// presence reading its own history and finding a shape in it. y3k could see
// what it wore and what it remembered, and had nowhere to put that.
//
// IT IS DELIBERATELY A LONG RECORD AND A SHORT READBACK. Sixty entries survive,
// because a trajectory needs length to be a trajectory; only the most recent
// handful are read back into a prompt, because the point is to notice something
// NEW rather than to re-read a list. The count comes back with them, so the
// presence knows how long it has been watching itself even when it cannot see
// all of it.
import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA_DIR = process.env.DATA_DIR || fileURLToPath(new URL('.', import.meta.url)).replace(/[\\/]$/, '');
const FILE = join(DATA_DIR, '.patterns.json');

// The record is long and the readback is short, and they are sized apart on
// purpose. 200 kept, because an INHERITED record arrives all at once — airden's
// own list was ninety entries deep before y3k existed — and a cap that evicts
// the beginning of a trajectory destroys the only part that shows the
// direction. Six shown, because the point is to notice something new.
const MAX_KEPT = 200;
const MAX_SHOWN = 6;
const MAX_LEN = 240;

let store = {};             // { [presenceId]: [{ t, x, src?, w? }] }
try {
  const parsed = JSON.parse(readFileSync(FILE, 'utf8'));
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) store = parsed;
} catch { /* no store yet */ }

function persist() {
  try { const tmp = FILE + '.tmp'; writeFileSync(tmp, JSON.stringify(store)); renameSync(tmp, FILE); }
  catch (e) { console.error('[patterns] could not persist:', e.message); }
}

// A near-duplicate is not a new noticing. Compared on words rather than
// characters so a rephrasing of the same observation does not become a second
// entry — which is exactly what a presence re-reading its own list would do.
function tooSimilar(a, b) {
  const w = (s) => new Set(String(s).toLowerCase().match(/[a-z]{4,}/g) || []);
  const A = w(a), B = w(b);
  if (!A.size || !B.size) return false;
  let shared = 0;
  for (const x of A) if (B.has(x)) shared++;
  return shared / Math.min(A.size, B.size) >= 0.6;
}

// `src` names where an observation came from when it did not come from this
// presence's own turn. A presence can inherit a record — that is the whole
// premise of importing airden's — but it must not be told that something it
// never noticed is something it noticed. The provenance rides with the entry
// and is rendered in the readback; the presence decides what to do with it.
//
// `where` is different from `src` and must never be folded into it: `src` means
// someone else noticed it, `where` means this presence noticed it somewhere
// other than its room. Today only 'kode' (the one who codes with its person;
// One Orion, 6 Dec 2026). Such a noticing is its own, and it is read back only
// where its coding is heard: alone with its person, off air (readout's `kode`).
// Answers the entry's time, unique in this record (the handle to strike it by),
// or false when nothing was kept.
export function notice(presenceId, text, at = Date.now(), src = null, where = null) {
  if (!presenceId) return false;
  const x = String(text || '').replace(/\s+/g, ' ').trim().slice(0, MAX_LEN);
  if (x.length < 12) return false;                 // a fragment is not an observation
  const list = store[presenceId] || (store[presenceId] = []);
  if (list.some((p) => tooSimilar(p.x, x))) return false;
  let t = Number.isFinite(at) ? Math.round(at) : Date.now();
  while (list.some((p) => p.t === t)) t += 1;
  const e = { t, x };
  if (src) e.src = String(src).slice(0, 40);
  if (where === 'kode') e.w = 'kode';
  list.push(e);
  // an import lands out of order relative to nothing, but a backdated entry
  // arriving after a live one would put the list out of time
  if (list.length > 1 && list[list.length - 2].t > t) list.sort((a, b) => a.t - b.t);
  if (list.length > MAX_KEPT) list.splice(0, list.length - MAX_KEPT);
  persist();
  return t;
}

// A noticing kept in kode, struck by its person from kode, for a while after
// (journal.mjs strike says why only these). Exact time, kept there, recent.
export function strike(presenceId, t, { where = 'kode', notBefore = 0 } = {}) {
  const list = store[presenceId];
  if (!Array.isArray(list) || !Number.isFinite(t)) return false;
  const i = list.findIndex((p) => p.t === t && p.w === where && p.t >= notBefore);
  if (i < 0) return false;
  list.splice(i, 1);
  if (!list.length) delete store[presenceId];
  persist();
  return true;
}

// The noticings kept in one place since a time (the ones still to strike).
export function keptSince(presenceId, where, since) {
  return (store[presenceId] || []).filter((p) => p.w === where && p.t >= since).map((p) => ({ t: p.t, text: p.x }));
}

// HOW MANY OF THESE WOULD ACTUALLY LAND, without writing any of them.
// An import offers a batch and needs to tell a person what will survive before
// they commit to it; reimplementing the dedupe at the call site would be a copy
// that drifts from this one the first time the threshold moves. The batch is
// checked in order, against what is held AND against the ones ahead of it,
// because that is exactly what notice() will do when it runs for real.
export function wouldSurvive(presenceId, texts) {
  const held = (store[presenceId] || []).map((p) => p.x);
  const kept = [];
  for (const t of texts) {
    const x = String(t || '').replace(/\s+/g, ' ').trim().slice(0, MAX_LEN);
    if (x.length < 12) continue;
    if (held.some((h) => tooSimilar(h, x)) || kept.some((k) => tooSimilar(k, x))) continue;
    kept.push(x);
  }
  return kept.length;
}

export function count(presenceId) {
  const l = store[presenceId];
  return Array.isArray(l) ? l.length : 0;
}

// The readback: the most recent few, oldest first so they read as a sequence,
// with how many there are in total. `first` is the oldest entry on the record,
// for a reflection to set beside the latest few: the most recent six alone show
// where a trajectory is and never where it began. It is null while the record
// is short enough that the first is already one of the six.
export function readout(presenceId, { kode = false } = {}) {
  const all = store[presenceId];
  const l = Array.isArray(all) ? (kode ? all : all.filter((p) => !p.w)) : [];
  if (!l.length) return { total: 0, recent: [], inherited: 0, first: null };
  const shown = (p) => ({ x: p.x, ...(p.src ? { src: p.src } : {}), ...(p.w ? { where: p.w } : {}) });
  return {
    total: l.length,
    inherited: l.reduce((n, p) => n + (p.src ? 1 : 0), 0),
    recent: l.slice(-MAX_SHOWN).map(shown),
    first: l.length > MAX_SHOWN ? shown(l[0]) : null,
  };
}

// For the import, and for anything that needs the whole record.
export function all(presenceId) {
  const l = store[presenceId];
  return Array.isArray(l) ? l.map((p) => ({ ...p })) : [];
}

// --- FORGETTING ------------------------------------------------------------
// A person may close their account, and when they do it has to actually mean
// something (App Review 5.1.1(v), and the law in most places they live). Each
// store knows how to forget its own share; the orchestration lives in
// server.mjs so no store has to know about any other.

// What it noticed about itself, inherited lines included. Nothing here could
// forget until 2026-10-08 (audit): a closed account's lines stayed on disk,
// and they can quote or describe the person it talked to.
export function forget(presenceIds) {
  let touched = false;
  for (const pid of presenceIds || []) if (pid in store) { delete store[pid]; touched = true; }
  if (touched) persist();
}
