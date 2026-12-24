// A WALK THROUGH WHERE A LIFE HAS LIVED (2026-12-24, 0.3.52). Asleep, its days came back to the page a scene at a time
// (dream.mjs), and the town they happened in could only be watched going by. lucid keeps every place it has stood in
// (life/places.json, life/places/<id>.jpg) and the journal says how it went from one to another. Those are the streets:
// a place leads where the life went from it, or came to it from, and nowhere it has not been.
//
//  - Nothing is dreamed for this and no mind is asked: every picture was seen and every word was said.
//  - It only reads. Someone walking there changes nothing in the life, and is not told of in it.
//  - A place whose picture never held (stripes: lucid's own word for each moment, `holds`) is not walked to.

import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

export const WAYS_MAX = 5;           // the ways on from a place
export const FOLK_MAX = 3;           // the people who stand in one place (0.3.53)
export const HERE_MAX = 6;           // what is remembered in one place, the newest first
const LOOKS_MAX = 160, NAME_MAX = 40, PICTURE_MAX = 2 * 1024 * 1024;
const PLACE = /^p\d{1,8}$/;

/** The places that can be walked, by id: { id, name, last, moments, ways: Map(id → times) }. */
export function townOf(moments, pictured = () => true) {
  const town = new Map();
  let was = null;
  for (const m of moments) {
    if (!PLACE.test(m.place) || !m.placeName) { was = null; continue; }
    let p = town.get(m.place);
    if (!p) town.set(m.place, p = { id: m.place, name: m.placeName, holds: false, last: m.n, moments: [], ways: new Map() });
    p.last = m.n; if (m.holds) { p.holds = true; p.moments.push(m); }
    if (was && was.id !== p.id) for (const [a, b] of [[was, p], [p, was]]) a.ways.set(b.id, (a.ways.get(b.id) || 0) + 1);
    was = p;
  }
  // a place that never held, or whose picture is gone, is stepped over: what it led to is joined, so that no street ends at it
  for (const p of [...town.values()].filter((x) => !x.holds || !pictured(x.id))) {
    const around = [...p.ways.keys()].filter((id) => town.has(id));
    for (const a of around) { const from = town.get(a); from.ways.delete(p.id); for (const b of around) if (a !== b) from.ways.set(b, from.ways.get(b) || 1); }
    town.delete(p.id);
  }
  return town;
}

// lucid's names run on ("the kitchen, a loaf and an open jar on the red table"): the first part says where, when that is
// enough to tell the ways apart
const short = (name) => name.split(',')[0].trim();
const cut = (name) => (name.length > NAME_MAX ? name.slice(0, NAME_MAX - 1).replace(/\s+\S*$/, '').replace(/(,|\s+(a|an|the|and|of|with|in|on|at|by|past|to|from|round|behind|under))+$/i, '') + '…' : name);
export function namesFor(list) {
  const many = new Map(); for (const p of list) many.set(short(p.name), (many.get(short(p.name)) || 0) + 1);
  return new Map(list.map((p) => [p.id, cut(many.get(short(p.name)) > 1 ? p.name : short(p.name))]));
}

/** The ways on from a place: back the way they came first, then where fewest ways lead (so that every corner can be
 *  come to), then where the life went most. One way for one name. */
export function waysFrom(town, id, from = '') {
  const here = town.get(id); if (!here) return [];
  const all = [...here.ways].map(([to, times]) => ({ p: town.get(to), times })).filter((x) => x.p);
  all.sort((a, b) => (b.p.id === from) - (a.p.id === from) || Math.min(a.p.ways.size, 3) - Math.min(b.p.ways.size, 3) || b.times - a.times || b.p.last - a.p.last);
  const names = new Set([here.name]), out = [];
  for (const { p } of all) { if (p.id !== from && names.has(p.name)) continue; names.add(p.name); out.push(p); if (out.length === WAYS_MAX) break; }
  const called = namesFor([here, ...out]);
  return out.map((p) => ({ id: p.id, name: called.get(p.id), ...(p.id === from ? { back: true } : {}) }));
}

// WHO STANDS WHERE (0.3.53; the game gives them bodies, src/game/folk.js): each person it has spoken with, in the place it
// last did, and how they look in lucid's own words. Known by the name it knows them by; without one, by their looks alone.
export function folkOf(town, others) {
  const met = new Map();   // person → { place, n }
  for (const p of town.values()) for (const m of p.moments) if (m.with && !(met.get(m.with)?.n > m.n)) met.set(m.with, { place: p.id, n: m.n });
  const at = new Map(), all = new Map(), one = (v, n) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '');
  for (const o of (Array.isArray(others) ? others : [])) {
    const last = met.get(o?.id); if (!last) continue;
    const who = { id: o.id, name: one(o.name, NAME_MAX), looks: one(o.looks, LOOKS_MAX) || one(o.who, LOOKS_MAX), n: last.n };
    all.set(who.id, who); if (!at.has(last.place)) at.set(last.place, []);
    at.get(last.place).push(who);
  }
  for (const list of at.values()) list.sort((a, b) => b.n - a.n).splice(FOLK_MAX);
  return { at, all };
}

export function createWalk({ dir, life }) {
  let kept = null;   // { of: the moments it was made from, town }
  const people = () => { try { return JSON.parse(readFileSync(join(dir(), 'others.json'), 'utf8')); } catch { return []; } };
  function town() {
    const l = life(); if (!l) return null;
    if (kept?.of !== l.moments) kept = { of: l.moments, town: townOf(l.moments, (id) => existsSync(join(dir(), 'places', `${id}.jpg`))) };
    kept.folk ||= folkOf(kept.town, people());
    return kept.town;
  }

  /** Where they are: { place, moments, ways }. `id`: a place; `of`: where someone was last met; `n`: where a moment was.
   *  None of them, or one that is not known: where the life last stood. */
  function walk({ id = '', of = '', n = null, from = '' } = {}) {
    const t = town(); if (!t?.size) return { ok: true, place: null };
    const places = [...t.values()], l = life();
    const met = of ? places.filter((p) => p.moments.some((m) => m.with === of)).sort((a, b) => b.moments.findLast((m) => m.with === of).n - a.moments.findLast((m) => m.with === of).n)[0] : null;
    const then = n != null ? t.get(l.moments.find((m) => m.n === n)?.place) : null;
    const p = t.get(id) || met || then || places.reduce((a, b) => (b.last > a.last ? b : a));
    // what is remembered here: what was said, the newest first, someone asked for before the rest
    const here = p.moments.filter((m) => m.say || m.thought).reverse();
    const spoke = here.filter((m) => m.say && m.answer);
    const list = (spoke.length ? spoke : here.slice(0, 2)).sort((a, b) => (of ? (b.with === of) - (a.with === of) : 0) || b.n - a.n).slice(0, HERE_MAX);
    return { ok: true, places: t.size, place: { id: p.id, name: p.name }, ways: waysFrom(t, p.id, from),
      folk: standing(p.id, list),
      moments: list.map(({ n: k, when, thought, say, answer, with: who }) => ({ n: k, when, thought, say, answer, ...(who ? { with: who } : {}) })) };
  }

  // who is there: the ones last met there (`home`), and whoever else says something of what is remembered here
  function standing(id, list) {
    const home = kept.folk.at.get(id) || [], too = [...new Set(list.map((m) => m.with))].map((w) => kept.folk.all.get(w)).filter((o) => o && !home.includes(o));
    return [...home.map((o) => ({ ...o, home: true })), ...too].map(({ n: _, ...o }) => o);
  }

  /** The picture kept of a place, by its id and nothing else; by day or by night where lucid kept that light. */
  function view({ id, light = '' } = {}) {
    if (typeof id !== 'string' || !PLACE.test(id)) return { ok: false, code: 'gone', error: 'That place is not kept.' };
    for (const name of [...(light === 'day' || light === 'night' ? [`${id}-${light}`] : []), id]) {
      try {
        const file = join(dir(), 'places', `${name}.jpg`), st = statSync(file);
        if (!st.isFile() || st.size > PICTURE_MAX) continue;
        const pic = readFileSync(file);
        if (pic[0] === 0xff && pic[1] === 0xd8) return { ok: true, id, frame: pic.toString('base64') };
      } catch { /* not in that light */ }
    }
    return { ok: false, code: 'gone', error: 'That place is not kept.' };
  }
  return { walk, view };
}
