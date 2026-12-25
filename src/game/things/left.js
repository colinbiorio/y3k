// left.js — WHAT OTHERS LEFT HERE, on the page (left.mjs is the form, /api/common the keeper). It is asked for round where the person
// is, stood up where it was left, solid, and nobody's to move; each has who left it, and a way to hide, report or block beside it. A thing
// of one's own goes from this browser to everyone when it is left, and comes back to this browser when it is taken back. A copy of it is
// kept here meanwhile: if it is taken down, or taken back from another browser, its maker is told and has it again.
// While the site keeps it shut (`shut`), nothing of anybody else's comes, it is not asked for again by the clock, and nothing can be left.
import { boxOf, buried, keptForm, leaveForm, rests } from './left.mjs';

export const ROUND = 400, SURE = 120, MOST = 40, PIECES = 480, AGAIN = 60, MOVED = 150, HANGS = 2.5, HIDDEN = 'y3k.game.hidden', COPIES = 'y3k.game.leftbyme';   // m; m; things; pieces; s; m; m
export const EACH = 144, THINGS = 14, ROOM = 3;          // of one maker's, before everyone else's have been stood up: pieces, things; m about somebody arriving that is kept open
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const ask = async (path, body) => { const r = await fetch(path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}); return { ...(await r.json().catch(() => ({}))), status: r.status, ok: r.ok }; };

/** `T`: things.js of the place; `floor(x, z)`, `sea`; `send(path, body)` is the wire (the suite's own there) */
export function createLeft({ T, site, floor, sea = null, storage = null, send = ask }) {
  const rows = new Map(), P = T.physics, L = { site, shut: null, on: true, list: [], rows }; let t = AGAIN, from = null, came = null, busy = false, gone = false, turn = 0;
  const hidden = () => { try { const l = JSON.parse(storage?.getItem?.(HIDDEN) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } };
  const drop = (r) => { if (r.bodies) P.unfix(r.bodies); r.bodies = null; };
  const inside = (r, p, by = 0.4) => { const { lo, hi } = r.box; return p && p[0] > lo[0] - by && p[0] < hi[0] + by && p[2] > lo[2] - by && p[2] < hi[2] + by && p[1] > lo[1] - 1.8 && p[1] < hi[1] + 0.1; };
  // does all of it stand on something: the ground, the sea, what is there already. What hovers, or lies under the ground, is not shown
  const stands = (r, bodies, gap) => { const f = memoFloor(); return !buried(r.box, f) && rests(bodies, { floor: f, sea, gap, on: [...rows.values()].filter((o) => o !== r && o.bodies).map((o) => o.box) }); };
  // (one look asks for the same few places again and again)
  const memoFloor = () => { const m = new Map(); return (x, z) => { const k = x.toFixed(2) + ',' + z.toFixed(2); let h = m.get(k); if (h === undefined) m.set(k, h = floor(x, z)); return h; }; };
  function raise(r, p) {
    try { const m = T.raise(keptForm(r.row)); if (!m) return; r.box = boxOf(m.bodies); if (!stands(r, m.bodies, r.sure ? 1 : HANGS)) { r.odd = true; return; } for (const b of m.bodies) { b.thing = 'left:' + r.row.id; b.ghost = inside(r, p, r.by = came && flat(came, p) < ROOM ? ROOM : 0.4); } r.bodies = m.bodies; P.fix(m.bodies); } catch { r.odd = true; }
  }
  /** what should stand, does: the nearest first, as many as there is room for */
  function settle(p) {
    let things = 0, pieces = 0; const want = new Set(), l = L.on ? [...rows.values()].filter((r) => !r.no && !r.odd && flat(r.row.at, p) < ROUND).sort((a, b) => flat(a.row.at, p) - flat(b.row.at, p)) : [];
    // nobody's crowd everyone else's out: first the nearest of each maker's, up to a share; then, where there is room left, the rest
    const of = new Map(); for (const fair of [true, false]) for (const r of l) {
      const n = r.row.data.design.pieces.length, m = of.get(r.row.by) || { n: 0, k: 0 }; if (want.has(r) || things >= MOST || pieces + n > PIECES || (fair && (m.k >= THINGS || m.n + n > EACH))) continue;
      things += 1; pieces += n; want.add(r); of.set(r.row.by, { n: m.n + n, k: m.k + 1 });
    }
    for (const r of rows.values()) if (r.bodies && !want.has(r)) drop(r);
    for (const r of [...want].sort((a, b) => a.row.at[1] - b.row.at[1])) if (!r.bodies) raise(r, p);
    L.list = [...rows.values()].filter((r) => r.bodies);
  }
  // what stood on a thing that is gone is not left hanging
  const fell = (p) => { let some = false; for (const r of L.list) if (r.bodies && !stands(r, r.bodies, r.sure ? 1 : HANGS)) { r.odd = true; drop(r); some = true; } if (some) settle(p); };
  async function look(p) {
    if (busy || gone) return; busy = true; t = 0; came ||= [...p]; from = [...p]; const mine = ++turn;
    try {
      const r = await send(`/api/common?site=${encodeURIComponent(site)}&at=${p.map((v) => Math.round(v)).join(',')}&r=${ROUND + MOVED}`); if (gone || mine !== turn || !r.ok) return;
      L.shut = r.shut === true; const now = new Map((Array.isArray(r.left) ? r.left : []).filter((x) => x.kind === 'thing' && x.data?.design && Array.isArray(x.at)).map((x) => [x.id, x])), not = new Set(hidden());
      let other = false; for (const [id, x] of rows) if (!now.has(id)) { drop(x); rows.delete(id); other = true; }
      for (const [id, x] of now) { const was = rows.get(id); if (was) Object.assign(was.row, { by: x.by, handle: x.handle, mine: x.mine }); else rows.set(id, { row: x, bodies: null, box: null, no: not.has(id) }), other = true; }
      if (other) for (const x of rows.values()) x.odd = false; settle(p); if (other) fell(p); known(r, p);
    } catch { /* the line is down: what stands goes on standing */ } finally { busy = false; }
  }
  // THE COPIES of what they left: { id: { by, entry } }, for this browser
  const full = new Set(), copies = () => { try { const o = JSON.parse(storage?.getItem?.(COPIES) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; } };
  const setCopies = (o) => { try { storage?.setItem?.(COPIES, JSON.stringify(Object.fromEntries(Object.entries(o).slice(-60)))); } catch { /* full: then without */ } };
  /** what of theirs should be there and is not: it was taken down, or taken back elsewhere. It is theirs again, here */
  function known(r, p) {
    if (!r.you || r.left?.length >= 200) return; const all = copies(); let changed = false;
    for (const [id, c] of Object.entries(all)) {
      const row = rows.get(id)?.row; if (row?.mine && c.by !== r.you) { c.by = r.you; changed = true; }
      if (row || c.by !== r.you || c.entry?.site !== site || !Array.isArray(c.at) || flat(c.at, p) > ROUND) continue;
      let x = null; try { x = T.restore(c.entry); } catch { /* it cannot be read any more */ delete all[id]; changed = true; continue; } if (!x) { if (!full.has(id)) { full.add(id); L.said = { full: true, name: c.entry.name }; } continue; }
      delete all[id]; changed = true; L.said = { name: x.name };
    }
    if (changed) setCopies(all);
  }
  /** time passes; `p`: where the person is */
  L.step = (dt, p) => {
    t += dt; if (L.on && ((!L.shut && t > AGAIN) || !from || flat(from, p) > MOVED)) look(p);
    for (const r of L.list) {
      if (r.bodies?.[0]?.ghost && !inside(r, p, r.by)) for (const b of r.bodies) b.ghost = false;         // it stood up round somebody: solid once they are out of it
      if (!r.sure && r.bodies && flat(r.row.at, p) < SURE) { r.sure = true; if (!stands(r, r.bodies, 1)) { r.odd = true; drop(r); settle(p); } }         // the ground is known better near by
    }
  };
  L.show = (on, p) => { L.on = on; settle(p); if (on) t = AGAIN; };
  /** those near, nearest first: { id, name, by, handle, mine, m }; and their own wherever they are about here, whether or not they stand */
  L.tell = (p, far = 60) => [...rows.values()].filter((r) => r.bodies || r.row.mine).map((r) => ({ id: r.row.id, name: r.row.name, by: r.row.by, handle: r.row.handle, mine: r.row.mine, m: flat(r.row.at, p) })).filter((r) => r.m < (r.mine ? ROUND + MOVED : far)).sort((a, b) => a.m - b.m);
  L.hide = (id, p) => { const r = rows.get(id); if (!r) return; r.no = true; r.odd = false; try { storage?.setItem?.(HIDDEN, JSON.stringify([...new Set([id, ...hidden()])].slice(0, 500))); } catch { /* for this visit, then */ } settle(p); fell(p); };
  L.fresh = (p) => { turn += 1; busy = false; return look(p); };
  /** may this one of theirs be left as it is? why not, in words, or '' */
  L.whyNot = (x) => { if (!x) return 'it is not here any more'; const how = T.how(x); if (['standing', 'fallen', 'broken'].includes(how) && !rests(T.bodies(x), { floor, sea, gap: 0.4, on: L.list.filter((r) => r.bodies).map((r) => r.box) })) return 'it stands on something only you can see · leave that first'; return ['new', 'moving'].includes(how) ? 'wait until it has come to rest' : how === 'burning' ? 'put it out first' : how === 'gone' ? 'there is nothing left of it' : ''; };
  /** leave one of theirs for everyone: { ok } or { error } */
  L.leave = async (x, name, p) => {
    const no = L.whyNot(x); if (no) return { error: no }; const entry = T.keep([x])[0], { at, data } = leaveForm(entry, T.bodies(x));
    const r = await send('/api/common', { kind: 'thing', site, at, name, data }).catch(() => ({ error: 'That did not reach the site. Try again.' })); if (!r.ok) return { error: r.error || 'That did not work. Try again.' };
    setCopies({ ...copies(), [r.left.id]: { by: r.left.by, at, entry: { ...entry, name: r.left.name, design: { ...entry.design, name: r.left.name } } } }); if (gone) return { ok: true }; T.remove(x); rows.set(r.left.id, { row: r.left, bodies: null, box: null, no: false }); settle(p); return { ok: true };
  };
  /** take one back: it is this browser's again: { ok, t } or { error } */
  L.back = async (id, p) => {
    const r = rows.get(id); if (!r?.row.mine) return { error: 'That is not yours to take.' }; const n = r.row.data.design.pieces.length; if (T.list.length >= MOST || !P.room(n)) return { error: 'there is no more room for things of your own here · take one down first' };
    const a = await send('/api/common', { remove: id }).catch(() => ({ error: 'That did not reach the site. Try again.' })); if (!a.ok) { if (a.status === 404) { t = AGAIN + 1; drop(r); rows.delete(id); settle(p); } return { error: a.error || 'That did not work. Try again.' }; }
    const all = copies(); delete all[id]; setCopies(all); if (gone) return { ok: true }; drop(r); rows.delete(id); settle(p); return { ok: true, t: T.restore(keptForm(r.row)) };
  };
  /** for things-art.js, which draws them as it draws one's own */
  L.art = { physics: { get bodies() { return P.fixed; } }, at: () => null, flames: () => [] };
  L.off = () => { gone = true; for (const r of rows.values()) drop(r); rows.clear(); L.list = []; };
  return L;
}
