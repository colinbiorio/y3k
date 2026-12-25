// left.js — WHAT OTHERS LEFT HERE, on the page (left.mjs is the form, /api/common the keeper). It is asked for round where the person
// is, stood up where it was left, solid, and nobody's to move; each has who left it, and a way to hide, report or block beside it. A thing
// of one's own goes from this browser to everyone when it is left, and comes back to this browser when it is taken back.
// While the site keeps it shut (`shut`), nothing of anybody else's comes, it is not asked for again by the clock, and nothing can be left.
import { boxOf, keptForm, leaveForm } from './left.mjs';

export const ROUND = 400, SURE = 120, MOST = 40, PIECES = 480, AGAIN = 60, MOVED = 150, HANGS = 2.5, HIDDEN = 'y3k.game.hidden';   // m; m; things; pieces; s; m; m
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const ask = async (path, body) => { const r = await fetch(path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}); return { ...(await r.json().catch(() => ({}))), status: r.status, ok: r.ok }; };

/** `T`: things.js of the place; `floor(x, z)`, `sea`; `send(path, body)` is the wire (the suite's own there) */
export function createLeft({ T, site, floor, sea = null, storage = null, send = ask }) {
  const rows = new Map(), P = T.physics, L = { site, shut: null, on: true, list: [], rows }; let t = AGAIN, from = null, busy = false, gone = false, turn = 0;
  const hidden = () => { try { const l = JSON.parse(storage?.getItem?.(HIDDEN) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } };
  const drop = (r) => { if (r.bodies) P.unfix(r.bodies); r.bodies = null; };
  const inside = (r, p) => { const { lo, hi } = r.box; return p && p[0] > lo[0] - 0.4 && p[0] < hi[0] + 0.4 && p[2] > lo[2] - 0.4 && p[2] < hi[2] + 0.4 && p[1] > lo[1] - 1.8 && p[1] < hi[1] + 0.1; };
  // does it stand on something: the ground, the sea, what is there already. What hangs in the air is not shown
  const stands = (r) => {
    const { lo, hi } = r.box, mid = [(lo[0] + hi[0]) / 2, (lo[2] + hi[2]) / 2]; let top = sea ?? -Infinity;
    for (const [x, z] of [mid, [lo[0], lo[2]], [hi[0], lo[2]], [lo[0], hi[2]], [hi[0], hi[2]]]) top = Math.max(top, floor(x, z));
    for (const o of rows.values()) if (o !== r && o.bodies && o.box.lo[0] < hi[0] && o.box.hi[0] > lo[0] && o.box.lo[2] < hi[2] && o.box.hi[2] > lo[2] && o.box.lo[1] <= lo[1]) top = Math.max(top, o.box.hi[1]);
    return lo[1] - top < HANGS;
  };
  function raise(r, p) {
    try { const m = T.raise(keptForm(r.row)); if (!m) return; r.box = boxOf(m.bodies); if (!stands(r)) { r.odd = true; return; } for (const b of m.bodies) { b.thing = 'left:' + r.row.id; b.ghost = inside(r, p); } r.bodies = m.bodies; P.fix(m.bodies); } catch { r.odd = true; }
  }
  /** what should stand, does: the nearest first, as many as there is room for */
  function settle(p) {
    let things = 0, pieces = 0; const want = new Set(), l = L.on ? [...rows.values()].filter((r) => !r.no && !r.odd && flat(r.row.at, p) < ROUND).sort((a, b) => flat(a.row.at, p) - flat(b.row.at, p)) : [];
    for (const r of l) { const n = r.row.data.design.pieces.length; if (things >= MOST || pieces + n > PIECES) continue; things += 1; pieces += n; want.add(r); }
    for (const r of rows.values()) if (r.bodies && !want.has(r)) drop(r);
    for (const r of [...want].sort((a, b) => a.row.at[1] - b.row.at[1])) if (!r.bodies) raise(r, p);
    L.list = [...rows.values()].filter((r) => r.bodies);
  }
  async function look(p) {
    if (busy || gone) return; busy = true; t = 0; from = [...p]; const mine = ++turn;
    try {
      const r = await send(`/api/common?site=${encodeURIComponent(site)}&at=${p.map((v) => Math.round(v)).join(',')}&r=${ROUND + MOVED}`); if (gone || mine !== turn || !r.ok) return;
      L.shut = r.shut === true; const now = new Map((Array.isArray(r.left) ? r.left : []).filter((x) => x.kind === 'thing' && x.data?.design && Array.isArray(x.at)).map((x) => [x.id, x])), not = new Set(hidden());
      for (const [id, x] of rows) if (!now.has(id)) { drop(x); rows.delete(id); }
      for (const [id, x] of now) { const was = rows.get(id); if (was) Object.assign(was.row, { by: x.by, handle: x.handle, mine: x.mine }); else rows.set(id, { row: x, bodies: null, box: null, no: not.has(id) }); }
      settle(p);
    } catch { /* the line is down: what stands goes on standing */ } finally { busy = false; }
  }
  /** time passes; `p`: where the person is */
  L.step = (dt, p) => {
    t += dt; if (L.on && ((!L.shut && t > AGAIN) || !from || flat(from, p) > MOVED)) look(p);
    for (const r of L.list) {
      if (r.bodies?.[0]?.ghost && !inside(r, p)) for (const b of r.bodies) b.ghost = false;         // it stood up round somebody: solid once they are out of it
      if (!r.sure && r.bodies && flat(r.row.at, p) < SURE) { r.sure = true; if (!stands(r)) { r.odd = true; drop(r); } }         // the ground is known better near by
    }
  };
  L.show = (on, p) => { L.on = on; settle(p); if (on) t = AGAIN; };
  /** those near, nearest first: { id, name, by, handle, mine, m } */
  L.tell = (p, far = 60) => L.list.filter((r) => r.bodies).map((r) => ({ id: r.row.id, name: r.row.name, by: r.row.by, handle: r.row.handle, mine: r.row.mine, m: flat(r.row.at, p) })).filter((r) => r.m < far).sort((a, b) => a.m - b.m);
  L.hide = (id, p) => { const r = rows.get(id); if (!r) return; r.no = true; try { storage?.setItem?.(HIDDEN, JSON.stringify([...new Set([id, ...hidden()])].slice(0, 500))); } catch { /* for this visit, then */ } settle(p); };
  L.fresh = (p) => { turn += 1; busy = false; return look(p); };
  /** may this one of theirs be left as it is? why not, in words, or '' */
  L.whyNot = (x) => { if (!x) return 'it is not here any more'; const how = T.how(x); return ['new', 'moving'].includes(how) ? 'wait until it has come to rest' : how === 'burning' ? 'put it out first' : how === 'gone' ? 'there is nothing left of it' : ''; };
  /** leave one of theirs for everyone: { ok } or { error } */
  L.leave = async (x, name, p) => {
    const no = L.whyNot(x); if (no) return { error: no }; const { at, data } = leaveForm(T.keep([x])[0], T.bodies(x));
    const r = await send('/api/common', { kind: 'thing', site, at, name, data }).catch(() => ({ error: 'That did not reach the site. Try again.' })); if (!r.ok) return { error: r.error || 'That did not work. Try again.' };
    if (gone) return { ok: true }; T.remove(x); rows.set(r.left.id, { row: r.left, bodies: null, box: null, no: false }); settle(p); return { ok: true };
  };
  /** take one back: it is this browser's again: { ok, t } or { error } */
  L.back = async (id, p) => {
    const r = rows.get(id); if (!r?.row.mine) return { error: 'That is not yours to take.' }; const n = r.row.data.design.pieces.length; if (T.list.length >= MOST || !P.room(n)) return { error: 'there is no more room for things of your own here · take one down first' };
    const a = await send('/api/common', { remove: id }).catch(() => ({ error: 'That did not reach the site. Try again.' })); if (!a.ok) { if (a.status === 404) { drop(r); rows.delete(id); settle(p); } return { error: a.error || 'That did not work. Try again.' }; }
    if (gone) return { ok: true }; drop(r); rows.delete(id); settle(p); return { ok: true, t: T.restore(keptForm(r.row)) };
  };
  /** for things-art.js, which draws them as it draws one's own */
  L.art = { physics: { get bodies() { return P.fixed; } }, at: () => null, flames: () => [] };
  L.off = () => { gone = true; for (const r of rows.values()) drop(r); rows.clear(); L.list = []; };
  return L;
}
