// things.js — WHAT HAS BEEN BUILT, STANDING IN A PLACE (../../build.mjs, physics.js). A design is set down before the person,
// or on the nearest water that will carry it, and from then on the world has it. A body walks into it, stands on it, shoves
// it, hauls itself aboard, and weighs on it. What stands is kept, with where it is and which of its joints still hold, under
// the place it belongs to; whoever keeps it (the browser now) is handed plain data and gives plain data back.
import { createHome, doorsteps } from './home.js';
import { changed, cleanBuild, MATTER, MAX_PIECES, wayOf } from '../../build.mjs';
import { gives } from './bend.js';
import { assemble, bodyOf, broadOf, createPhysics, originOf, push, speedAt, straighten, wake, wane } from './physics.js';
import { light, poured, tinder } from './fire.js';
import { footed } from './physics.js';
import { createField, dig } from './field.js';
import { createStreams, holderOf, source } from './stream.js';
import { lie, lies, madeFast, PAY, REEL, runs } from './rope.js';
import { aheads, linksOf } from './gear.js';
import { afloatAt, hullOf, off, rigged, RUDDER } from './sail.js';
import { voiceOf } from './voice.js';
import { add, cross, dot, len, mul, mv, nearest, placed, qaxis, quatM as quatRow, ray, sub, tmv, touch } from './hull.js';

export const PERSON = 75, SHOVE = 320, PADDLE = 260, PUMP = 70, CRANK = 90, WIND = 240, TURNS = 2.2, HAND = 1.5;            // kg; N, with the whole body; N, with a paddle, hard
export const MOST = 120, GROW = 0.9, REACH = 60;                 // things in a place; s it takes to be put together; m it looks for water
export const SEAT = 0.6;                                         // how much of its stuff's rub a person sliding on it feels
export const LIFT = 32, HAULS = 420, ARM = 1.05;                // kg a person carries before them; N they pull with; m they reach
const RAD = 0.3, TALL = 1.7, STEP_UP = 0.35, HAUL = 0.8;
const DOWN = [0, -1, 0], r3 = (v) => Math.round(v * 1e3) / 1e3, r5 = (v) => Math.round(v * 1e5) / 1e5;

/** `floor(x, z)`, `sea`: as physics.js; `here`: the place's pull, air and water; `kept`: what keep() gave */
export function createThings({ most = 2400, trunks = null, wind = [0, 0, 0], site = 'void', floor = () => 0, sea = null, here, kept = null } = {}) {
  const P = createPhysics({ floor, sea, here, most }), T = { site, list: [], physics: P, events: P.events }; P.wind = [...wind]; const S = createStreams(P); T.water = S; P.fresh = (b) => (T.at(b.thing)?.t ?? 9) < GROW + 2.5; let next = 1, stood = null, shoved = null, paddle = null, held = null, dropV = 0, sprung = 0, slip = [0, 0];
  // a piece that snapped is two from now on, in the design as well, so that it is kept so
  P.onsnap = (id, i, two) => { const t = T.at(id); if (!t || t.design.pieces.length >= MAX_PIECES) return -1; t.snaps = (t.snaps || 0) + 1; t.design = { ...t.design, pieces: [...t.design.pieces.map((p, k) => (k === i ? two[0] : p)), two[1]] }; return t.design.pieces.length - 1; };
  // which bodies are whose, and which thing has which number: looked up, since a village asks it hundreds of times a frame
  let ours = new Map(), seenAs = '', ids = new Map(), idsOf = null, idsN = -1;
  const bodies = (t) => { const k = P.stamp + ':' + P.bodies.length; if (k !== seenAs) { seenAs = k; ours = new Map(); for (const b of P.bodies) { const l = ours.get(b.thing); if (l) l.push(b); else ours.set(b.thing, [b]); } } return ours.get(t.id) || []; };
  T.bodies = bodies; T.at = (id) => { if (idsOf !== T.list || idsN !== T.list.length) { idsOf = T.list; idsN = T.list.length; ids = new Map(T.list.map((t) => [t.id, t])); } return ids.get(id); };
  function stand(t, parts) { for (const b of parts) { b.thing = t.id; b.asleep = t.t < GROW || !!b.rests; P.bodies.push(b); } P.stamp += 1; P.lap(parts); T.list.push(t); return t; }
  const size = (list) => { const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (const x of list) for (let k = 0; k < 3; k++) { const e = x.hull.ball ? x.hull.r : 0; for (const v of x.hull.verts) { const y = x.p[k] + mv(quatRow(x.q), v)[k]; lo[k] = Math.min(lo[k], y - e); hi[k] = Math.max(hi[k], y + e); } } return { lo, hi }; };

  /** set a design down for a body at `p` looking `yaw`: { did: 'up', t } , or 'full', 'heavy' */
  T.build = (raw, { p, yaw, round = null, spot = null, lot = null }) => {
    const d = cleanBuild(raw); if (!d) return { did: 'nothing' };
    if (T.list.length >= MOST) return { did: 'full' }; if (!P.room(d.pieces.length)) return { did: 'heavy' };
    d.pieces = strays(hung(straighten(d.pieces, d.turns, d.cords), d), d.turns); rig(d); const kite = silk(d); const drawn = d.pieces; if (d.on !== 'water' && !kite) d.pieces = footed(d.pieces, d.turns); let { list, joints, hinges } = assemble(d.pieces, d.turns); const { lo, hi } = size(list), mid = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2], hw = (hi[0] - lo[0]) / 2, hd = (hi[2] - lo[2]) / 2;
    const f = [Math.sin(yaw), Math.cos(yaw)], away = 1.6 + hd;
    // the ground under all of it, seen from where it would stand
    const under = (x, z, turn) => { const c = Math.cos(turn), s = Math.sin(turn); let top = -Infinity; low = Infinity; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const a = i / 2 * hw, b = j / 2 * hd; const y = floor(x + c * a + s * b, z - s * a + c * b); top = Math.max(top, y); low = Math.min(low, y); } return top; }; let low = 0;
    // what stands there already, looked down on from a little above the waist: a cup asked for at a table goes on the table. Only where all
    // of it would be held, and level: a tower is not put on a raft, nor a table on a table
    const onto = (x, z, turn) => { const c = Math.cos(turn), s = Math.sin(turn), from = Math.max(p[1], under(x, z, turn)) + 1.15; let top = -Infinity, low = Infinity; const by = P.bodies.filter((b) => Math.hypot(b.p[0] - x, b.p[2] - z) < b.r + Math.hypot(hw, hd)); if (!by.some((b) => Math.hypot(hw, hd) < b.r * 0.6)) return top;
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const u = i / 2 * hw * 0.98, w = j / 2 * hd * 0.98, at = [x + c * u + s * w, from, z - s * u + c * w]; let y = -Infinity; for (const b of by) for (const o of b.at) { const h = ray(o, at, DOWN, 40); if (h) y = Math.max(y, from - h.t); } top = Math.max(top, y); low = Math.min(low, y); }
      return top - low < 0.04 ? top : -Infinity; };
    // a mill is set to face the wind: the line its sails turn about, along it
    const sail = d.turns?.findIndex((q, i) => list.some((x, k) => d.pieces[k].turn === i + 1 && broadOf(x))), way = sail >= 0 && wayOf(d.turns[sail]), blows = Math.hypot(wind[0], wind[2]) > 0.5 && way && Math.hypot(way[0], way[2]) > 0.7 ? Math.atan2(-wind[0], -wind[2]) - Math.atan2(way[0], way[2]) : null;
    let of = groups(list, joints); const t = { id: next++, name: d.name, design: d, t: 0, bodies: of.length, kg: Math.round(list.reduce((n, b) => n + b.m, 0)), broke: 0, q0: null, dry: false };
    const at = (x, y, z, turn) => { const q = qaxis([0, 1, 0], turn), o = sub([x, y, z], turned(q, mid)); t.q0 = q; return of.map((g) => bodyOf(g.map((i) => ({ ...list[i], i })), inside(joints, g), o, q)); };
    const clear = (bs) => !bs.some((b) => P.bodies.some((c) => !(lot && T.at(c.thing)?.lot === lot) && len(sub(b.p, c.p)) < b.r + c.r && b.at.some((o) => c.at.some((k) => o.lo < k.hi && k.lo < o.hi && touch(o, k, 0)))));
    // a boat lies a good step off a pier and off other boats, or it rubs against them
    const berth = (bs) => !bs.some((b) => P.bodies.some((c) => Math.hypot(b.p[0] - c.p[0], b.p[2] - c.p[2]) < b.r + c.r + 1.2 && b.at.some((o) => c.at.some((k) => Math.hypot(o.p[0] - k.p[0], o.p[2] - k.p[2]) < o.r + k.r + 1.2 && touch(o, k, 1.2)))));
    // not round a tree that stands there
    const inWood = (x, z, turn) => { if (!trunks) return false; const c = Math.cos(turn), s = Math.sin(turn); for (let i = -hw; i <= hw + 1.9; i += 2) for (let j = -hd; j <= hd + 1.9; j += 2) { const a = Math.min(i, hw), b = Math.min(j, hd); for (const t of trunks(x + c * a + s * b, z - s * a + c * b)) { const u = t.x - x, w = t.z - z; if (Math.abs(c * u - s * w) < hw + (t.r || 0.4) + 0.1 && Math.abs(s * u + c * w) < hd + (t.r || 0.4) + 0.1) return true; } } return false; };
    const toss = kite ? 1.2 : 0; let up = null, found = null; const near = (r, k, n) => { const a = yaw + Math.ceil(k / 2) * (k % 2 ? 1 : -1) * 2 * Math.PI / n; return [p[0] + Math.sin(a) * r, p[2] + Math.cos(a) * r, blows ?? a + Math.PI]; };
    if (d.on === 'water' && sea !== null) {
      // the nearest water, ahead first, deep enough for it to swim in
      let y = sea - Math.min(0.12, (hi[1] - lo[1]) / 3); const sinks = afloatAt(at(0, y, 0, 0), sea); if (sinks !== null) y += sinks; const want = Math.min(-Math.min(1.2, 0.22 + (hi[1] - lo[1]) * 0.35), y - sea - 0.15);
      // (one that is to lie at a named place takes water it only just swims in, before it is taken far off)
      const just = Math.min(-0.25, y - sea - 0.15);
      for (const [deep, reach] of spot ? [[want, 20], [just, 45]] : [[want, REACH]]) for (let r = spot ? 0 : away; r < reach && !up; r += 2) for (let k = 0; k < 16 && !up; k++) { const [x, z, turn] = near(r, k, 16); if (under(x, z, turn) < sea + deep) { const bs = at(x, y, z, turn); if (spot ? berth(bs) : clear(bs)) up = bs; } }
    }
    // where its maker said it stands, or as near to that as it can
    // where the water is too shallow for it, as in a lagoon, it lies aground in the deepest there is close by, not on the sand
    if (d.on === 'water' && sea !== null && spot && !up) { let best = null, m = sea - 0.3; for (let r = 0; r < 34; r += 2) for (let k = 0; k < 16; k++) { const [x, z, turn] = near(r, k, 16), g = under(x, z, turn); if (g + r * 0.01 >= m) continue; const bs = at(x, g + 0.004, z, turn); if (spot ? berth(bs) : clear(bs)) { m = g + r * 0.01; best = bs; } } up = best; }
    // a pier stands in the water: its posts are written down below 0, and 0 is the water. They are cut to the bed they find
    const pier = spot && sea !== null && lo[1] < -0.6 && d.on !== 'water' && under(spot[0], spot[1], spot[2]) < sea + hi[1] - 0.15 && low < sea - 0.3;
    if (pier) { const [x, z, turn] = spot, q = qaxis([0, 1, 0], turn), y = sea + lo[1], ground = (p) => { const w = add([x, y, z], turned(q, sub(p, mid))); return floor(w[0], w[2]) - w[1]; }; d.pieces = drawn.map((p, i) => piled(p, list[i], ground)); ({ list, joints, hinges } = assemble(d.pieces, d.turns)); of = groups(list, joints); t.kg = Math.round(list.reduce((n, b) => n + b.m, 0)); t.pier = true; const bs = at(x, y, z, turn); if (clear(bs)) up = bs; else return { did: 'full' }; }
    if (!up && spot && d.on !== 'water') { let best = null; for (let r = 0; r <= 7.5 && !best; r += 1.5) for (let k = 0; k < (r ? 8 : 1); k++) { const x = spot[0] + Math.sin(k * Math.PI / 4) * r, z = spot[1] + Math.cos(k * Math.PI / 4) * r, turn = spot[2], g = under(x, z, turn), steep = g - low, over = onto(x, z, turn), y = Math.max(g, over, sea ?? -Infinity) + 0.004; if ((best && steep >= best.steep) || inWood(x, z, turn)) continue; const bs = at(x, y, z, turn); if (clear(bs)) best = { bs, steep: over > g ? 0 : steep, x, y, z, turn, g }; } if (!best) return { did: 'full' }; found = best; }
    if (!up) {
      t.dry = d.on === 'water';
      // the nearest place that is free, ahead first
      // (and as level as there is near: a builder looks for a flat place before cutting one)
      const flat = Math.max(0.2, Math.hypot(hw, hd) * 0.08); let best = found;
      // round what it was made to go round: its middle over the middle of that, or as near as it will stand
      if (round) for (let r = 0; r < 2.5 && !best; r += 0.6) for (let k = 0; k < (r ? 8 : 1) && !best; k++) { const x = round[0] + Math.sin(k * Math.PI / 4) * r, z = round[1] + Math.cos(k * Math.PI / 4) * r, turn = yaw + Math.PI, g = under(x, z, turn), steep = g - low, y = Math.max(g, sea ?? -Infinity) + 0.004 + toss, bs = at(x, y, z, turn), trees = trunks ? trunks(x, z).filter((t) => bs.some((b) => b.at.some((o) => nearest(o, [t.x, Math.max(o.lo, Math.min(o.hi, floor(t.x, t.z) + 0.5)), t.z]).d < (t.r || 0.3) + 0.05))) : []; if (!trees.length && clear(bs)) { best = { bs, steep, x, y, z, turn, g }; t.round = true; } }
      if (!found) for (let r = away; r < away + 24 && !t.round && !(best && (best.steep <= flat || r > away + 9)); r += 1.5) for (let k = 0; k < (r === away ? 1 : 12) && !(best?.steep <= flat); k++) {
        const [x, z, turn] = near(r, k, 12), g = under(x, z, turn), steep = g - low; if (best && steep >= best.steep) continue;
        const top = onto(x, z, turn), y = Math.max(g, top, sea ?? -Infinity) + 0.004 + toss, bs = at(x, y, z, turn); if (!(top > g) && inWood(x, z, turn)) continue; if (clear(bs)) best = { bs, steep: top > g ? 0 : steep, x, y, z, turn, g };
      }
      if (best) {
        up = best.bs;
        // on ground that is not level its legs are cut to reach it, and set a little into it
        const { x, y, z, turn } = best, q = qaxis([0, 1, 0], turn), ground = (p) => { const w = add([x, y, z], turned(q, sub(p, mid))); return floor(w[0], w[2]) - w[1]; };
        if (best.steep > 0.03 && y - best.g < 0.01 && !d.pieces.some((p) => p.wheel)) { const pieces = d.pieces.map((p, i) => legged(p, list[i], lo[1], ground)); const steps = d.on === 'water' ? [] : doorsteps(pieces, d.turns, mid, ground, MAX_PIECES - pieces.length); if (steps.length || pieces.some((p, i) => p !== d.pieces[i])) { pieces.push(...steps); d.pieces = pieces; ({ list, joints, hinges } = assemble(pieces, d.turns)); of = groups(list, joints); t.kg = Math.round(list.reduce((n, b) => n + b.m, 0)); up = at(x, y, z, turn); } }
      }
      if (!up) return { did: 'full' };
    }
    // a stream is led to it only where there is higher ground for it to come from
    if (d.streams) { const o = originOf(up[0]), at = list.map((x) => placed(x.hull, x.p, x.q)), n = d.streams.length; d.streams = here?.burns === false ? [] : d.streams.filter((s) => { const w = add(o, mv(up[0].R, s.a)); return s.pump || source(floor, w[0], w[2], w[1]); }).map((s) => ({ ...s, on: holderOf(s, d.pieces, at) })); if (d.streams.length < n) t.noWater = true; if (!d.streams.length) delete d.streams; }
    if (lot) t.lot = lot; P.dig(up); stand(t, up); if (lot) { const by = P.bodies.filter((b) => b.thing !== t.id && T.at(b.thing)?.lot === lot && up.some((u) => len(sub(u.p, b.p)) < u.r + b.r)); if (by.length) P.lap([...up, ...by]); } P.hinges.push(...hinges); string(t, list); setHands(t); if (kite) { line = t.id; for (const b of up) b.v = [0, 3, 0]; }
    return { did: 'up', t };
  };
  /** What stands there, made otherwise where it is (../../build.mjs changed): it keeps its place and its heading, a boat its way
   *  through the water, what was not touched its fire. It is whole again, and upright. { did: 'up', t }, or 'nothing', 'heavy', 'full' (no room there) */
  T.alter = (t, change) => {
    const c = t && changed(t.design, change), d = c && cleanBuild(c.design); if (!d || d.pieces.length !== c.from.length) return { did: 'nothing' }; const old = bodies(t); if (!old.length) return { did: 'nothing' };
    if (!P.room(d.pieces.length - old.reduce((n, b) => n + b.parts.length, 0))) return { did: 'heavy' };
    const strung = P.cords.filter((k) => k.thing === t.id); d.pieces = straighten(carried(d.pieces, c.from), d.turns, d.cords); rig(d); silk(d); const fixed = old.filter((b) => !P.hinges.some((h) => h.B === b)), main = (fixed.length ? fixed : old).reduce((a, b) => (b.m > a.m ? b : a)), afloat = main.wetness > 0.02;
    // where it is, and which way it looks: about its own middle, so that a thing that lay on its side stands up there
    const f = turned(main.q, [0, 0, 1]), yaw = Math.atan2(f[0], f[2]), q = qaxis([0, 1, 0], yaw), tipped = mv(main.R, turned([0, -t.q0[1], 0, t.q0[3]], [0, 1, 0]))[1] < 0.98, o = tipped && !afloat ? sub(main.p, turned(q, main.came)) : originOf(main);
    let { list, joints, hinges } = assemble(d.pieces, d.turns); const verts = (x) => (x.hull.ball ? [[x.p[0], x.p[1] - x.hull.r, x.p[2]]] : x.hull.verts.map((v) => add(x.p, mv(quatRow(x.q), v)))), over = (v) => { const w = add(o, turned(q, v)); return w[1] - Math.max(floor(w[0], w[2]), afloat ? -Infinity : -1e9); };
    if (!afloat && !tipped) { const low = Math.max(0, Math.min(...assemble(t.design.pieces, t.design.turns).list.flatMap(verts).map((v) => v[1])));      // (its legs may have been cut longer: what is added is still written from 0)
      if (!d.pieces.some((p) => p.wheel)) { const pieces = d.pieces.map((p, i) => (c.from[i] < 0 ? legged(p, list[i], low, (v) => -over(v)) : p)); if (pieces.some((p, i) => p !== d.pieces[i])) { d.pieces = pieces; ({ list, joints, hinges } = assemble(pieces, d.turns)); } } }
    // (what now reaches lower lifts it; what stood on something that is gone comes down by itself)
    const deep = Math.min(...list.flatMap(verts).map(over)), was = tipped ? 0 : Math.min(0, ...old.flatMap((b) => b.at.map((k) => k.lo - floor(k.p[0], k.p[2])))); if (deep < Math.min(was, 0) - 0.01 || (tipped && !afloat)) o[1] += (tipped ? 0.004 : Math.min(was, 0)) - deep;
    const before = new Map(old.flatMap((b) => b.parts.map((x) => [x.i, x]))); const made = groups(list, joints).map((g) => bodyOf(g.map((i) => ({ ...list[i], i })), inside(joints, g), [...o], q));
    if (made.some((b) => P.bodies.some((k) => k.thing !== t.id && len(sub(b.p, k.p)) < b.r + k.r && b.at.some((x, i) => c.from[b.parts[i].i] < 0 && k.at.some((y) => x.lo < y.hi && y.lo < x.hi && touch(x, y, 0)?.points.some((e) => e.s < -0.01)))))) return { did: 'full' };
    for (const b of made) { b.v = afloat ? [main.v[0], 0, main.v[2]] : [0, 0, 0]; b.thing = t.id; b.set = 0.5; for (const x of b.parts) { const k = before.get(c.from[x.i]); if (c.from[x.i] >= 0) { x.lit = !!k?.lit; x.heat = k?.heat || 0; x.soaked = k?.soaked || 0; x.tame = k?.tame; } } }
    if (d.streams) { const at = list.map((x) => placed(x.hull, x.p, x.q)), left = here?.burns === false ? [] : d.streams.filter((s) => { const w = add(o, turned(q, s.a)); return s.pump || source(floor, w[0], w[2], w[1]); }).map((s) => ({ ...s, on: holderOf(s, d.pieces, at) })); if (left.length) d.streams = left; else delete d.streams; }
    const helm = paddle?.thing === t.id; P.remove(old); if (stood?.b.thing === t.id) stood = null; if (held?.b.thing === t.id) held = null;
    Object.assign(t, { design: d, bodies: made.length, kg: Math.round(list.reduce((n, x) => n + x.m, 0)), broke: 0, snaps: 0, off: [], q0: q, t: Math.max(t.t, GROW), last: next++ }); if (change.ditches) { t.dug = []; t.aims = null; t.old = false; } P.dig(made); P.bodies.push(...made); P.stamp += 1; P.lap(made); P.hinges.push(...hinges); string(t, list, strung); if (helm) paddle = made.reduce((a, b) => (b.m > a.m ? b : a)); return { did: 'up', t };
  };
  // its cords, made fast to what they reach; `was`: how they were (kept), or those it had before it was changed
  function string(t, list, was = null) {
    const c = t.design.cords; P.cords = P.cords.filter((k) => k.thing !== t.id); const L = linksOf(t.design, list), ours = L.key, drums = [], kite = kiteOf(t.design), put = (b) => P.hinges.find((h) => b.parts.some((x) => x.uid === h.b)); if (!c) { gear(t, L, drums); return; } const at = list.map(lies), bs = bodies(t), of = (i) => bs.findIndex((b) => b.parts.some((x) => x.uid === list[i].uid));
    c.forEach((c, n) => { const [i, j] = madeFast(c, at, of), b = i >= 0 && bs[of(i)]; if (!b) return; const old = was?.find((k) => k.no === n && k.to === (c.to || '')), k = { thing: t.id, no: n, to: c.to || '', a: [...c.a], b: c.b ? [...c.b] : null, ua: list[i].uid, ub: j >= 0 ? list[j].uid : 0, l: c.l, most: 0, long: c.l };
      if (c.via || c.winds) {
        const pole = (x) => { let m = -1, e = Infinity; list.forEach((y, q) => { if (y.form !== 'pole') return; const w = mv(quatRow(y.q), [0, 1, 0]), o = sub(x, y.p), l = Math.abs(dot(o, w)), r = len(sub(o, mul(w, dot(o, w)))), n = y.d.n, long = Math.hypot(n[3] - n[0], n[4] - n[1], n[5] - n[2]) / 2; const s = r + Math.max(0, l - long) * 3 - (y.d.wheel || y.d.turn ? 0.05 : 0); if (l < long + 0.12 && r < Math.max(n[6] * 1.25, n[6] + 0.1) && s < e) { e = s; m = q; } }); return m; };
        k.runs = true; k.via = (c.via || []).map((x) => { let q = pole(x), r = 0; if (q >= 0) r = Math.max(list[q].d.n[6], list[q].d.n[7]); else q = madeFast({ a: x }, at, of)[0]; if (r) { const w = mv(quatRow(list[q].q), [0, 1, 0]); x = add(list[q].p, w, dot(sub(x, list[q].p), w)); } const b = bs[of(q)], h = r && put(b); return { u: list[q].uid, x: [...x], r, axle: h && list[q].d.form === 'pole' && Math.abs(dot(mv(quatRow(list[q].q), [0, 1, 0]), h.way)) > 0.98 && len(cross(sub(x, h.at), h.way)) < 0.06 ? h.way : null }; });
        if (c.winds) { let q = -1, r = 0; list.forEach((y, m) => { if (y.form !== 'pole' || y.d.cog || !ours.get(y.uid)) return; const w = mv(quatRow(y.q), [0, 1, 0]), o = sub(c.b, y.p), l = Math.abs(dot(o, w)), n = y.d.n; if (l < Math.hypot(n[3] - n[0], n[4] - n[1], n[5] - n[2]) / 2 + 0.05 && len(sub(o, mul(w, dot(o, w)))) < n[6] + 0.05 && n[6] > r) { r = n[6]; q = m; } }); const h = q >= 0 && put(bs[of(q)]); if (h) { k.ub = list[q].uid; k.drum = { r, way: h.way, s: 1, key: ours.get(list[q].uid) }; drums.push(k); } }
        if (old) k.l = old.l;
      }
      if (k.to === 'ground') {
        const x = add(originOf(b), mv(b.R, k.a)), g = floor(x[0], x[2]), up = x[1] - g, o = [x[0] - b.p[0], x[2] - b.p[2]], d = Math.hypot(...o); k.g = old?.g ? [...old.g] : [x[0], g, x[2]];
        // on land it is a guy: its stake stands out from the thing, as far as so long a cord reaches; in the water it lies slack under
        if (!old && t.design.on !== 'water' && d > 0.15 && c.l > up) { const r = Math.sqrt(c.l * c.l - up * up) * 0.98; k.g = [x[0] + o[0] / d * r, 0, x[2] + o[1] / d * r]; k.g[1] = floor(k.g[0], k.g[2]); }
        if (!old) k.l = t.design.on !== 'water' ? Math.max(0.3, Math.hypot(x[0] - k.g[0], x[1] - k.g[1], x[2] - k.g[2]) * 1.002) : Math.max(c.l, up * 1.05);
      } if (k.to === 'hand' && !kite) { const h = put(b); if (h) h.roped = true; } else if (k.to === 'hand') { k.kite = true; k.l = old ? old.l : Math.min(2.5, c.l); for (const q of b.parts) q.string = true; b.cloth = true; } P.cords.push(k); }); gear(t, L, drums);
  }
  // whoever sets a clock up sets it to the hour (`T.clock`: hours since midnight where it stands, by the sun; view.js)
  function setHands(t) {
    const now = T.clock?.(); if (!Number.isFinite(now)) return; for (const l of P.links) { if (l.thing !== t.id || l.do !== 'hand') continue; const b = bodies(t).find((q) => q.parts.some((x) => x.uid === l.a)), h = P.hinges.find((q) => b?.parts.some((x) => x.uid === q.b)); if (!h) continue; const n = t.design.turns[b.parts[0].d.turn - 1]?.name || '', turns = /hour/.test(n) ? now / 12 : /min/.test(n) ? now : now * 60, w = mv(b.R, h.way);
      P.turned(b, add(originOf(b), mv(b.R, h.at)), w, -(turns % 1) * 2 * Math.PI); }
  }
  // what drives what in it (gear.js), and which of its parts a person can turn
  function gear(t, L, drums) {
    for (const b of bodies(t)) for (const x of b.parts) if (L.cogs.has(x.uid)) x.cog = L.cogs.get(x.uid);          // (how its teeth are drawn)
    P.links = P.links.filter((l) => l.thing !== t.id); if (!L.length && !drums.length) return; const go = aheads(t.design, L, drums.map((k) => k.drum.key)), key = L.key; for (const k of drums) k.drum.s = go.get(k.drum.key) || 1;
    for (const l of L) { l.thing = t.id; if (l.do === 'ratchet') l.way = go.get(key.get(l.a)) || 1; if (l.do === 'pin' && t.out?.includes(l.no)) l.out = true; } P.links.push(...L);
    for (const h of P.hinges) { const w = key.get(h.b); if (w && (go.has(w) || L.some((l) => (l.do === 'mesh' || l.do === 'ratchet') && (key.get(l.a) === w || key.get(l.b) === w)))) h.work = { ahead: go.get(w) || 1, drum: drums.some((k) => k.drum.key === w) }; }
  }
  /** the middle of what stands here by that name (a fence goes round it, a ditch leads to it), or null; `not`: this one is not meant */
  T.middle = (name, not = null) => { const w = String(name || '').toLowerCase().replace(/^(the|a|an|my|our|your)\s+/, '').trim(), t = w && [...T.list].reverse().find((t) => t !== not && (t.name.toLowerCase().includes(w) || w.split(' ').some((x) => x.length > 3 && t.name.toLowerCase().includes(x)))), b = t && firm(t); return b ? [b.p[0], b.p[2]] : null; };
  // ---- water on the ground (field.js): the ditches of what stands here, and how wet it has made the land
  const wets = site !== 'void' && here?.burns !== false; T.field = wets ? createField({ floor, sea }) : null; T.aim = null; let lookT = 0;
  const firm = (t) => { const bs = bodies(t).filter((b) => !P.hinges.some((h) => h.B === b)); return bs.length ? bs.reduce((a, c) => (c.m > a.m ? c : a)) : null; };
  /** the ditches, dug where they can run: [{ pts, stuck, t }]. One that leads to a name waits until something here bears it (`T.aim(name)`: what lives here) */
  T.ditches = () => { if (!wets) return []; const look = --lookT < 0; if (look) lookT = 90; const out = [];
    for (const t of T.list) { const l = t.design.ditches; if (!l || t.t < GROW * 0.6) continue; t.dug ||= []; const b = look && t.dug.filter(Boolean).length < l.length && firm(t);
      if (b) { const o = originOf(b); l.forEach((c, n) => { if (t.dug[n]) return; const at = c.pts.map(([x, z]) => { const w = add(o, turned(t.q0, [x, 0, z])); return [w[0], w[2]]; }); if (c.to) { const m = t.aims?.[n] || T.aim?.(c.to) || T.middle(c.to, t); if (!m) return; (t.aims ||= [])[n] = [...m]; at.push(m.slice(0, 2)); }
        const near = P.bodies.map((k) => [k, k.r + 0.4]), D = dig(floor, at, { sea, solid: (x, z) => { const y = floor(x, z); return near.some(([k, r]) => Math.hypot(k.p[0] - x, k.p[2] - z) < r && k.at.some((q) => q.lo < y + 0.25 && nearest(q, [x, y + 0.1, z]).d < 0.35)); } }); t.dug[n] = { ...D, wide: D.stuck ? 0 : Math.min(7, t.aims?.[n]?.[2] || 0) }; if (!t.old) P.events.push({ type: 'dug', from: t, m: Math.round(D.pts.length / 2), stuck: D.stuck }); }); }
      out.push(...t.dug.filter(Boolean)); } return out; };
  /** where a ditch begins that waits for something of this name to lead to: [x, y, z], or null */
  T.awaits = (name) => { const w = String(name).toLowerCase(); for (const t of wets ? T.list : []) for (const [n, c] of (t.design.ditches || []).entries()) if (c.to && !t.dug?.[n] && !t.aims?.[n] && (w.includes(c.to) || c.to.includes(w))) { const b = firm(t), p = b && add(originOf(b), turned(t.q0, [c.pts[0][0], 0, c.pts[0][1]])); if (p) return [p[0], floor(p[0], p[2]), p[2]]; } return null; };
  /** how wet water has made the ground here, 0..1 */
  T.waters = (x, z) => T.field?.at(x, z) || 0;
  /** will water come here: by the end of a stream or a pump, or by a ditch */
  T.willWater = (x, z, r = 2.5) => wets && T.list.some((t) => { if (t.dug?.some((c) => c?.pts.some((p) => Math.hypot(p[0] - x, p[2] - z) < r))) return true; const s = t.design.streams, b = s && firm(t); if (!b) return false; const o = originOf(b); return s.some((s) => { const m = add(o, mv(b.R, s.b)); return Math.hypot(m[0] - x, m[2] - z) < r + 1; }); });
  let cranked = null, line = null, rider = null, seat = null, flung = null, crank = null;
  // ---- a house, used (home.js): its doors, and what one sits or lies on
  const home = createHome(P, { floor, named: (b) => (T.at(b.thing)?.name || '').toLowerCase() }); T.home = home;
  /** the door they look toward, opened away from them or shut: 'open', 'shut', or null when there is none within reach */
  T.useDoor = (p, yaw) => { const h = home.doorNear(p, yaw); if (!h) return null; wake(h.B); return home.swing(h, p); };
  T.doorNear = (p, yaw) => { const h = home.doorNear(p, yaw); return h ? { h, open: home.isOpen(h) } : null; };
  /** sit or lie down on what is before them: 'sit', 'lie' or null */
  T.rest = (p, yaw) => { const r = home.restNear(p, yaw); if (!r) return null; T.paddle(false); held = null; seat = { ...r, rest: r.how, from: [...p] }; stood = seat; return r.how; };
  /** how they rest: { how, face (rad), at } , or null */
  T.resting = () => { if (!seat?.rest) return null; const w = mv(seat.b.R, seat.turn); return { how: seat.rest, face: Math.atan2(w[0], w[2]), at: add(seat.b.p, mv(seat.b.R, seat.local)) }; };
  /** the place its maker's own body has in the house somebody at p is in: [x, y, z], or null */
  T.nook = (p) => { for (const t of T.list) { const n = t.design.nook; if (!n) continue; const b = firm(t); if (!b || Math.hypot(b.p[0] - p[0], b.p[2] - p[2]) > b.r + 12) continue; const at = add(originOf(b), mv(b.R, n)), in0 = T.bodies(t).some((q) => q.at.some((o) => o.hi > p[1] + 1.2 && Math.hypot(o.p[0] - p[0], o.p[2] - p[2]) < o.r)); if (in0 && Math.hypot(at[0] - p[0], at[2] - p[2]) < 12 && Math.abs(at[1] - p[1]) < 5) return at; } return null; };
  /** and get up again, to where they came from */
  T.rise = (person) => { if (!seat?.rest) return false; const [x, , z] = seat.from, far = Math.hypot(x - person.p[0], z - person.p[2]); if (far < 3) { person.p[0] = x; person.p[2] = z; person.p[1] = Math.max(seat.from[1], floor(x, z)) + 0.02; } person.was = [...person.p]; person.v = [0, 0, 0]; seat = null; stood = null; return true; };
  /** the line of a kite, in the hand: the thing it flies, or null. `T.letLine()` lets go of it; `T.takeLine(t)` takes it up */
  T.cranking = () => !!crank; T.winding = () => !!crank?.h.work; const kited = (id) => P.cords.some((k) => k.thing === id && k.kite); T.line = () => (kited(line) && T.at(line)) || null;
  /** a rope that hangs for a hand to pull: whose it is, while they have hold of it */
  T.pulling = () => (line !== null && !kited(line) && T.at(line)) || null;
  const hangs = (k) => { const b = P.bodies.find((q) => q.parts.some((x) => x.uid === k.ua)); if (!b) return null; const at = (b, x) => add(b.p, mv(b.R, sub(x, b.came))), a = at(b, k.a), v = k.via?.at(-1), c = v && P.bodies.find((q) => q.parts.some((x) => x.uid === v.u)), x = c ? at(c, v.x) : a, n = c ? [x[0] - a[0], 0, x[2] - a[2]] : [0, 0, 0], l = Math.hypot(...n), out = c ? (l > 0.05 ? mul(n, (v.r + 0.02) / l) : [v.r + 0.02, 0, 0]) : [0, 0, 0], top = add(x, out), g = floor(top[0], top[2]); return { a, top, end: c ? [top[0], Math.min(top[1] - 0.2, g + 0.95), top[2]] : [a[0], g + 0.02, a[2]] }; };
  T.ropeNear = (p) => { let best = null, d = 1.7; for (const k of P.cords) if (k.to === 'hand' && !k.kite && (T.at(k.thing)?.t ?? 9) >= GROW) { const h = hangs(k), r = h && Math.hypot(h.end[0] - p[0], h.end[2] - p[2]); if (h && r < d && Math.abs(h.end[1] - p[1]) < 2.5) { d = r; best = T.at(k.thing); } } return best; };
  T.takeRope = (p) => { const t = T.ropeNear(p); if (!t) return false; line = t.id; for (const k of P.cords) if (k.thing === t.id && k.to === 'hand') k.fresh = true; return true; };
  /** a pin within reach, that holds something: pulled, it lets go. The thing it was in, or null */
  T.pinNear = (p) => { for (const l of P.links) if (l.do === 'pin' && !l.out && l.a?.at && (T.at(l.thing)?.t ?? 0) >= GROW && P.bodies.includes(l.a) && [0.3, 0.9, 1.4].some((y) => [l.a, l.fa].some((b) => b?.at.some((o) => nearest(o, [p[0], p[1] + y, p[2]]).d < ARM + 0.3)))) return l; return null; };
  T.pullPin = (p) => { const l = T.pinNear(p); if (!l) return null; l.out = true; l.far = false; const t = T.at(l.thing); (t.out ||= []).push(l.no); for (const b of P.bodies) if (b.thing === t.id || Math.hypot(b.p[0] - l.a.p[0], b.p[2] - l.a.p[2]) < b.r + l.a.r) wake(b); T.events.push({ type: 'pin', at: [...l.a.p] }); return t; }; T.letLine = () => { line = null; }; T.takeLine = (t) => { const k = t && P.cords.find((c) => c.thing === t.id && c.kite); if (!k) return false; line = t.id; k.l = Math.min(3, k.long); for (const b of bodies(t)) { wake(b); b.v = [b.v[0], 7, b.v[2]]; } return true; };
  const handOf = (person) => [person.p[0] + Math.sin(person.yaw || 0) * 0.35, person.p[1] + 1.25, person.p[2] + Math.cos(person.yaw || 0) * 0.35];
  /** every cord as it hangs now, for the eye: { a, b, l, kind } */
  T.cords = () => P.cords.flatMap((k) => { const bs = P.bodies.find((b) => b.parts.some((x) => x.uid === k.ua)); if (!bs || (T.at(k.thing)?.t ?? 9) < GROW * 0.8) return []; if (k.runs || (k.to === 'hand' && !k.kite)) { if (k.to === 'hand' && !(k.thing === line && P.hand && k.pts || k.thing === line && P.hand && !k.runs)) { const h = hangs(k); if (!h) return []; if (!k.via) return [{ id: k.thing + ':' + k.no, a: h.a, b: add(h.a, [0, Math.max(-0.6, h.end[1] - h.a[1]), 0]), l: 0.6, kind: 'cord', body: bs }]; const e = runs({ ...k, to: 'ground', g: h.end }, (u) => { const b = P.bodies.find((q) => q.parts.some((x) => x.uid === u)); return b && { b, i: 0 }; }); return e ? [{ id: k.thing + ':' + k.no, pts: lie(e), slack: 0, kind: 'cord', body: bs }] : []; } if (k.runs) { if (!runs(k, (u) => { const b = P.bodies.find((q) => q.parts.some((x) => x.uid === u)); return b && { b, i: b.parts.findIndex((x) => x.uid === u) }; }, P.hand)) return []; return [{ id: k.thing + ':' + k.no, pts: lie(k), slack: Math.max(0, k.l - k.d), kind: 'cord', body: bs }]; } return [{ id: k.thing + ':' + k.no, a: add(bs.p, mv(bs.R, sub(k.a, bs.came))), b: P.hand, l: k.l, kind: 'cord', body: bs }]; }
    const a = add(bs.p, mv(bs.R, sub(k.a, bs.came))), B = k.ub && P.bodies.find((b) => b.parts.some((x) => x.uid === k.ub)), b = k.to === 'hand' ? (k.thing === line && P.hand) || [a[0], floor(a[0], a[2]) + 0.02, a[2]] : k.to === 'ground' ? k.g : B && add(B.p, mv(B.R, sub(k.b, B.came))); return b ? [{ id: k.thing + ':' + k.no, a, b, l: k.to === 'hand' && k.thing !== line ? 0 : k.l, kind: k.to || 'cord', up: mv(bs.R, [0, 1, 0]), body: bs }] : []; });
  T.remove = (t) => { P.links = P.links.filter((l) => l.thing !== t.id); if (line === t.id) line = null; P.cords = P.cords.filter((k) => k.thing !== t.id); P.remove(bodies(t)); T.list = T.list.filter((x) => x !== t); if (stood?.b.thing === t.id) stood = null; if (paddle?.thing === t.id) paddle = null; if (held?.b.thing === t.id) held = null; };
  /** by the name it was given, or the nearest of that kind of name, or (no name) the last one built */
  /** MORE THAN ONE BUILDING: several designs, each with the places its copies stand. Looks over the land for where all of it goes best, near where its maker
   *  said, and answers what is to be put up, one after the other: [{ design, at: { p, yaw, spot, lot } }] */
  T.lay = (raws, { p, yaw }) => {
    const ds = raws.map(cleanBuild).filter(Boolean), lot = next++, all = []; if (!ds.length) return all;
    let to = yaw, sure = false; if (ds.some((d) => d.toward === 'water') && sea !== null) { const w = shoreFrom(p); if (w) { to = w.yaw; sure = true; } }
    for (const d of ds) { const { list } = assemble(d.pieces, d.turns), { lo, hi } = size(list), names = d.stands || [[0, 0, 0]]; names.forEach(([x, z, deg], n) => { const { stands, toward, ...one } = d; all.push({ x, z, a: deg * Math.PI / 180, r: Math.min(8, Math.max(hi[0] - lo[0], hi[2] - lo[2]) / 2), wet: d.on === 'water', pier: d.on !== 'water' && lo[1] < -0.6 ? (Math.abs(Math.cos(deg * Math.PI / 180)) * (hi[2] - lo[2]) + Math.abs(Math.sin(deg * Math.PI / 180)) * (hi[0] - lo[0])) / 2 : 0, tall: hi[1] - lo[1], design: names.length > 1 ? { ...one, name: `${d.name.slice(0, 44)} ${n + 1}` } : one }); }); }
    // nobody is built upon: all of it is moved on until its nearest wall is clear of them
    const near = Math.max(0, ...all.map((s) => (Math.abs(s.x) < s.r + 1 ? s.z + s.r + 1.5 : -Infinity))), put = (s, q, on, turn) => { const c = Math.cos(turn + Math.PI), k = Math.sin(turn + Math.PI), z = s.z - near - on; return [q[0] + c * s.x + k * z, q[2] - k * s.x + c * z]; };
    // each pier by itself is moved along the way it points until its near end is at the edge of the water
    const slide = (s, x, z, turn) => { const f = [Math.sin(turn), Math.cos(turn)], at = (k) => floor(x + f[0] * k, z + f[1] * k); let best = null, off = 0.8; for (let k = 0; k <= 70; k++) for (const m of k ? [k, -k] : [0]) { const h = at(m - s.pier), d = Math.abs(h - sea - 0.45) + k * 0.004; if (d < off && at(m + s.pier * 0.4) < sea - 0.1 && at(m + s.pier) < sea - 0.4) { off = d; best = m; } } return best; };      // (its near end where one can step up on it from the dry sand)
    const cost = (on, turn) => { let n = 0; for (const s of all) { const [x, z] = put(s, p, on, turn), hs = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([i, j]) => floor(x + i * s.r * 0.8, z + j * s.r * 0.8)), lo = Math.min(...hs), hi = Math.max(...hs); if (s.wet) { if (sea !== null && lo > sea - 0.5) n += 1; continue; } if (s.pier && sea !== null) { const m = slide(s, x, z, turn); n += m === null ? 3 : Math.abs(m) * 0.08; continue; } n += Math.max(0, (hi - lo) / (s.r * 1.6) - 0.08) * 6; if (sea !== null && lo < sea + 0.1) n += lo < sea - s.tall * 0.7 ? 5 : 1.6; if (trunks) for (const t of trunks(x, z)) if (Math.hypot(t.x - x, t.z - z) < s.r * 0.9) { n += 0.6; break; } if (P.bodies.some((b) => Math.hypot(b.p[0] - x, b.p[2] - z) < b.r * 0.8 + s.r * 0.8)) n += 1.5; } return n; };
    // a harbour is built at the edge of the water, however far off that is
    const edge = sure && all.some((s) => s.pier) ? shoreFrom(p).m : 0, piers = all.filter((s) => s.pier); let quay = edge ? Math.min(90, Math.max(0, Math.round(edge - Math.min(...piers.map((s) => near - s.z - s.pier))))) : 0;
    if (quay) { const by = piers.map((s) => slide(s, ...put(s, p, quay, to), to)).filter((m) => m !== null); if (by.length) quay = Math.max(0, quay + Math.min(0, ...by)); }
    let best = [0, to], least = cost(0, to); if (all.length > 1 || least > 0.5) for (const on of [0, 5, 10, 16, ...(quay ? [quay, quay + 4, quay + 8, Math.max(0, quay - 4), Math.max(0, quay - 8)] : [])]) for (const off of sure ? [0, 0.15, -0.15, 0.3, -0.3, 0.6, -0.6, 1, -1] : [0, 0.3, -0.3, 0.7, -0.7, 1.2, -1.2]) { const c = cost(on, to + off) + ((quay ? Math.abs(on - quay) : on) / 16 + Math.abs(off)) * 0.12 * all.length; if (c < least - 1e-6) { least = c; best = [on, to + off]; } }
    return all.map((s) => { let [x, z] = put(s, p, best[0], best[1]); if (s.pier && sea !== null) { let m = slide(s, x, z, best[1]) || 0; const f = [Math.sin(best[1]), Math.cos(best[1])], hits = (k) => all.some((o) => { if (o === s || o.pier || o.wet) return false; const q = put(o, p, best[0], best[1]), a = q[0] - x - f[0] * k, b = q[1] - z - f[1] * k, along = Math.max(-s.pier, Math.min(s.pier, a * f[0] + b * f[1])); return Math.hypot(a - f[0] * along, b - f[1] * along) < o.r + 0.5; }); while (m < 0 && hits(m)) m += 1;      // (never into what stands behind it)
      x += Math.sin(best[1]) * m; z += Math.cos(best[1]) * m; } return { design: s.design, at: { p: [x, floor(x, z), z], yaw: best[1], spot: [x, z, best[1] + Math.PI + s.a], lot } }; });
  };
  /** the way to the nearest water a boat could lie in, and how far its edge is: { yaw, m } or null */
  const shoreFrom = (p) => { if (sea === null) return null; for (let r = 2; r < 160; r += r < 40 ? 2 : 5) for (let k = 0; k < 32; k++) { const a = k * Math.PI / 16; if (floor(p[0] + Math.sin(a) * r, p[2] + Math.cos(a) * r) < sea - 0.25 && floor(p[0] + Math.sin(a) * (r + 6), p[2] + Math.cos(a) * (r + 6)) < sea - 0.5) { let deep = 0; for (let k = 4; k <= 24; k += 4) deep = Math.max(deep, sea - floor(p[0] + Math.sin(a) * (r + k), p[2] + Math.cos(a) * (r + k))); return { yaw: a, m: r, deep: Math.round(deep * 10) / 10 }; } } return null; };
  T.shore = shoreFrom;
  /** a word for how all of it stands: the same word while nothing has changed; '' while something moves, burns or runs */
  T.mark = () => (P.fire.lit || S.list.length || P.bodies.some((b) => !b.asleep) ? '' : `${P.stamp}:${T.list.length}:${P.bodies.length}`);
  /** all that bear a name: "all cottages", "every tower" */
  T.allNamed = (name) => { const w = /^(?:all|every|each)(?: of)?(?: (?:the|my|our|your|those|these))?\s+(.+)$/.exec(String(name || '').toLowerCase().trim()); if (!w) return null; if (/^(it|things?|of it|everything)$/.test(w[1])) return []; const s = w[1].replace(/ies$/, 'y').replace(/(?<=[^s])s$/, ''); return T.list.filter((t) => t.name.toLowerCase().includes(s)); };
  T.named = (name) => { const w = String(name || '').toLowerCase().replace(/^(the|a|an|my|our|your)\s+/, '').trim(); if (!w || /^(it|that|this|last)$/.test(w)) return T.list.at(-1) || null; return [...T.list].reverse().find((t) => t.name.toLowerCase().includes(w) || w.split(' ').some((x) => x.length > 3 && t.name.toLowerCase().includes(x))) || null; };

  // ---- a body, against all of it (world.js solve asks this of every step it takes)
  T.solve = (s, floorHere) => {
    let top = floorHere, ceiling = Infinity, on = null; const was = (s.was || s.p)[1]; shoved = null; if (seat && P.bodies.includes(seat.b)) { stood = seat; return { floor: s.p[1], ceiling }; }
    for (const b of P.bodies) {
      if ((held?.carry && b === held.b) || b.cloth || b === crank?.B) continue; const dx = s.p[0] - b.p[0], dz = s.p[2] - b.p[2]; if (dx * dx + dz * dz > (b.r + 0.6) ** 2 || s.p[1] > b.hi + 3 || s.p[1] + TALL < b.lo - 0.3 || (T.at(b.thing)?.t ?? 1) < GROW * 0.5) continue;
      for (let i = 0; i < b.at.length; i++) {
        const o = b.at[i], ex = s.p[0] - o.p[0], ez = s.p[2] - o.p[2]; if (ex * ex + ez * ez > (o.r + 0.5) ** 2) continue;
        const from = Math.max(was, s.p[1]) + STEP_UP;
        for (const [ax, az] of [[0, 0], [0.17, 0], [-0.17, 0], [0, 0.17], [0, -0.17]]) { const x = [s.p[0] + ax, from, s.p[2] + az], h = ray(o, x, DOWN, STEP_UP + 4); if (h && h.n[1] > 0.55 && from - h.t > top) { top = from - h.t; on = { b, i, x: [x[0], from - h.t, x[2]] }; } }
        const up = ray(o, [s.p[0], s.p[1] + STEP_UP + 0.1, s.p[2]], [0, 1, 0], TALL + 0.5); if (up) ceiling = Math.min(ceiling, s.p[1] + STEP_UP + 0.1 + up.t);
        if (o.hi < s.p[1] + STEP_UP) continue;
        for (const h of [STEP_UP + RAD + 0.02, 1.05, TALL - RAD]) {
          const c = nearest(o, [s.p[0], s.p[1] + h, s.p[2]]); if (c.d >= RAD || Math.abs(c.n[1]) > 0.8) continue; const l = Math.hypot(c.n[0], c.n[2]) || 1, n = [c.n[0] / l, 0, c.n[2] / l];
          // from the water, a low side is hauled over
          if (s.swim && sea !== null) { const x = [s.p[0] - n[0] * 0.5, sea + HAUL, s.p[2] - n[2] * 0.5], g = ray(o, x, DOWN, HAUL + 0.3); if (g && g.n[1] > 0.55) { s.p[0] = x[0]; s.p[2] = x[2]; s.p[1] = x[1] - g.t; s.v[1] = 0; top = s.p[1]; on = { b, i, x: [...s.p] }; break; } }
          s.p[0] += n[0] * (RAD - c.d); s.p[2] += n[2] * (RAD - c.d); shoved = { b, i, x: c.p, n };
        }
      }
    }
    // what bends under them, bends under their foot
    if (on) { const x = on.b.parts[on.i], S = x.slim; if (x.off && !S) top += mv(on.b.R, x.off)[1]; if (S && S.big > 0.0005) top += mv(on.b.R, gives(S, sub(tmv(on.b.R, sub(on.x, on.b.p)), x.p)))[1]; }
    if (!s.grounded && s.v[1] < -1) dropV = -s.v[1];
    stood = on && s.p[1] <= top + 0.06 && s.v[1] <= 0.01 && !s.flying ? on : null; if (stood) { if (dropV > 1) { sprung = bounce(on, dropV); if (dropV > 1.5) T.events.push({ type: 'struck', x: on.b.parts[on.i], at: [...on.x], hard: Math.min(1.2, dropV / 6) }); push(on.b, on.i, on.x, [0, -PERSON * dropV, 0]); } dropV = 0; } else if (s.grounded) dropV = 0;
    if (on) s.swim = false;
    // the arm is as long as it is: what will not come holds back whoever pulls it
    if (held && !held.carry) { const x = gripAt(), d = [s.p[0] - x[0], s.p[2] - x[2]], l = Math.hypot(...d), far = held.d + 0.45; if (l > far + 1.2) held = null; else if (l > far) { s.p[0] = x[0] + d[0] / l * far; s.p[2] = x[2] + d[1] / l * far; } }
    return { floor: top, ceiling };
  };
  // how fast it throws them up: a sheet a metre across or more, with nothing under it for a hand's length
  function bounce(on, v) {
    const x = on.b.parts[on.i], o = on.b.at[on.i]; if (!['canvas', 'rubber', 'leather'].includes(x.of) || x.d.form !== 'box') return 0; const w = x.d.n.slice(3, 6).sort((a, b) => a - b); if (w[0] > 0.12 || w[1] < 0.9) return 0;
    const from = add(on.x, [0, -w[0] - 0.02, 0]); if (from[1] - floor(from[0], from[2]) < 0.2 || (sea !== null && from[1] - sea < 0.2) || P.bodies.some((b) => b.at.some((q) => q !== o && ray(q, from, DOWN, 0.2)))) return 0;
    return Math.min(9, v * 0.88);
  }
  // ---- the paddle: aboard what floats, the hands drive it
  T.afloat = () => (stood && stood.b.wetness > 0.02 ? stood.b : null);
  let lost = 0;
  T.paddling = () => !!paddle || !!crank;
  /** a wheel or a turnstile that works a pump, within reach of a person standing at p: its bearing, or null */
  // (of a machine's parts, the one with bars to take hold of, then the nearest)
  const barred = (h) => h.work.bars ??= h.B.parts.some((x) => !x.d.cog && (x.hull.verts || []).some((v) => { const o = sub(add(add(x.p, mv(quatRow(x.q), v)), h.B.came), h.at); return len(sub(o, mul(h.way, dot(o, h.way)))) > 0.3; }));
  T.wheelNear = (p) => {
    let best = null, least = Infinity; for (const h of P.hinges) if (h.work && h.A && h.B && P.bodies.includes(h.B) && (T.at(h.B.thing)?.t ?? 0) >= GROW) { let d = Infinity; for (const y of [0.3, 0.9, 1.3]) for (const o of h.B.at) d = Math.min(d, nearest(o, [p[0], p[1] + y, p[2]]).d); if (d > ARM + 0.25) continue; d -= (barred(h) ? 0.8 : 0) + (h.work.drum ? 0.1 : 0); if (d < least - 1e-9 || (h.B === best?.B && h.A.m > best.A.m)) { least = Math.min(least, d); best = h; } }
    if (best) return best;
    for (const t of T.list) if (t.t >= GROW && t.design.streams?.some((s) => s.pump)) for (const h of P.hinges) if (h.B?.thing === t.id && P.bodies.includes(h.B) && [0.3, 0.9, 1.3].some((y) => h.B.at.some((o) => nearest(o, [p[0], p[1] + y, p[2]]).d < ARM + 0.25))) return h; return null; };
  /** take hold of it, to turn it with their own arms: ahead one way, back the other */
  T.takeWheel = (p) => { const h = T.wheelNear(p); if (!h) return false; crank = { h, B: h.B }; return true; };
  /** the nearest seat of a swing a person standing at p could sit down on, or null: something light hung by two cords or more, that one could sit on */
  T.seatNear = (p, far = 1.6) => {
    let best = null, d = far; for (const b of P.bodies) { const ks = P.cords.filter((k) => (k.A === b && k.B?.m > b.m) || (k.B === b && k.A?.m > b.m)); if (ks.length < 2 || b.m > 160) continue; const r = Math.hypot(b.p[0] - p[0], b.p[2] - p[2]), up = b.hi - p[1]; if (r < d && up > -0.6 && up < 1.5) { d = r; best = { b, i: 0, x: [b.p[0], b.hi, b.p[2]] }; } }
    return best;
  };
  /** sit down on it from beside it */
  T.sitDown = (p, yaw) => { const s = T.seatNear(p); if (!s) return false; stood = s; seat = null; return T.paddle(true, yaw); };
  // where one sits on it: midway between its cords, facing across them, whichever way is nearer to how they looked
  function sitOn(s, yaw) {
    const b = s.b, xs = P.cords.filter((k) => k.A === b || k.B === b).map((k) => (k.A === b ? sub(k.a, b.came) : sub(k.b, b.came))), y = tmv(b.R, sub(s.x, b.p))[1], far = xs.length > 1 ? xs.reduce((m, x) => (len(sub(x, xs[0])) > len(sub(m, xs[0])) ? x : m), xs[0]) : null, mid = far ? mul(add(xs[0], far), 0.5) : [0, 0, 0];
    let face = null; if (far && Math.hypot(far[0] - xs[0][0], far[2] - xs[0][2]) > 0.15) { const l = Math.hypot(far[0] - xs[0][0], far[2] - xs[0][2]), n = [(far[2] - xs[0][2]) / l, 0, -(far[0] - xs[0][0]) / l], w = mv(b.R, n); face = w[0] * Math.sin(yaw) + w[2] * Math.cos(yaw) < 0 ? mul(n, -1) : n; }
    return { ...s, local: [mid[0], y, mid[2]], face };
  }
  /** they sit on a swing: which way it has them face (or null for as they like); undefined when they do not */
  T.seated = () => { if (!seat || seat.rest) return undefined; if (!seat.face) return null; const w = mv(seat.b.R, seat.face); return Math.atan2(w[0], w[2]); };
  /** they stand on something that hangs by cords and is lighter than what it hangs from: a swing's seat */
  T.swing = () => seat?.rest ? null : seat ? seat.b : (stood && P.cords.some((k) => k.B && (k.A === stood.b ? k.B : k.B === stood.b ? k.A : stood.b).m > stood.b.m) ? stood.b : null);
  T.paddle = (on, yaw = 0) => { crank = null; if (seat && !on) flung = [...speedAt(seat.b, seat.b.p)]; seat = null; paddle = on ? T.afloat() || T.swing() : null; if (paddle && !T.afloat()) seat = sitOn(stood, yaw); P.helm = null; if (paddle && P.hinges.some((k) => k.A === paddle && k.sail)) { const d = mv(paddle.R, hullOf(paddle).ahead); P.helm = { b: paddle, sign: d[0] * Math.sin(yaw) + d[2] * Math.cos(yaw) < 0 ? -1 : 1, ease: false }; } return !!paddle; };
  T.hasSail = () => { const b = T.afloat(); return !!b && P.hinges.some((k) => k.A === b && k.sail); };
  /** at the helm of what has a sail: how fast it goes (m/s), how far round the wind is (0 behind, 180 ahead), whether it drives; or null */
  T.sailing = () => { const m = P.helm; if (!m || m.b !== paddle) return null; const k = P.hinges.find((q) => q.A === m.b && q.sail); return k ? { v: Math.hypot(m.b.v[0], m.b.v[2]), off: off(m.b, m.sign, P.wind), drive: k.drive || 0, wind: Math.hypot(P.wind[0], P.wind[2]), loose: m.ease } : null; };

  // ---- the hands: what is light is picked up and carried before them; what is not is pulled along, as hard as a person can
  const whole = (b) => { const l = [b]; for (const x of l) for (const h of P.hinges) for (const [k, o] of [[h.A, h.B], [h.B, h.A]]) if (k === x && o && !l.includes(o) && P.bodies.includes(o)) l.push(o); return l; };
  const inReach = (p) => { let best = null; for (const b of P.bodies) { if (b === stood?.b || Math.hypot(b.p[0] - p[0], b.p[2] - p[2]) > b.r + ARM || (T.at(b.thing)?.t ?? 9) < GROW) continue; b.at.forEach((o, i) => { for (const h of [0.3, 0.9]) { const c = nearest(o, [p[0], p[1] + h, p[2]]); const s = c.d - (b.m <= LIFT ? 0.7 : 0); if (c.d < ARM && (!best || s < best.s)) best = { b, i, x: c.p, d: c.d, s }; } }); } return best; };          // (what can be lifted, before the floor it stands on)
  T.reach = (p) => { const c = inReach(p); return c ? T.at(c.b.thing) : null; };
  /** is something light, that a hand would take, right before them: a cup, a chair's cushion */
  T.lightNear = (p, yaw) => { const c = inReach(p); if (!c || c.b.m > LIFT || c.d > 0.8 || P.hinges.some((h) => h.A === c.b || h.B === c.b) || /chair|stool|bench|bed|seat/i.test(T.at(c.b.thing)?.name || '')) return false; const x = c.x[0] - p[0], z = c.x[2] - p[2], l = Math.hypot(x, z) || 1; return (x * Math.sin(yaw) + z * Math.cos(yaw)) / l > 0.75; };
  T.held = () => held;
  T.letGo = () => { held = null; };
  /** put down what is carried where they look: on a table, a shelf, a sill. True when it stands there; else it is let go of, and falls */
  T.putDown = (p, yaw, pitch = 0) => {
    const h = held; held = null; if (!h?.carry || !P.bodies.includes(h.b)) return false; const to = home.placeFor(h.b, p, yaw, pitch); if (!to) return false;
    const d = sub(to.p, h.b.p); for (const b of whole(h.b)) { b.p = add(b.p, d); b.v = [0, 0, 0]; b.w = [0, 0, 0]; wake(b); } wake(to.on); return true;
  };
  T.grab = (p) => { const c = inReach(p); if (!c) return (held = null); const all = whole(c.b), m = all.reduce((n, b) => n + b.m, 0); held = { b: c.b, i: c.i, uid: c.b.parts[c.i].uid, x: tmv(c.b.R, sub(c.x, c.b.p)), d: Math.max(0.55, Math.hypot(c.x[0] - p[0], c.x[2] - p[2])), m, carry: m * P.here.g <= LIFT * 9.81, name: T.at(c.b.thing)?.name }; for (const b of all) wake(b); return held; };
  const gripAt = () => add(held.b.p, mv(held.b.R, held.x));
  function haul(h, person, yaw) {
    const f = [Math.sin(yaw), 0, Math.cos(yaw)], b = held.b;
    if (held.carry) {
      const want = add(add(person.p, f, 0.5 + Math.min(0.9, b.r * 0.7)), [0, 1.05, 0]), all = whole(b); let to = mul(sub(want, b.p), 9); const l = len(to); if (l > 5) to = mul(to, 5 / l);
      for (const k of all) { wake(k); k.v = add(k.v, add(mul(sub(to, k.v), Math.min(1, h * 14)), [0, P.here.g * h, 0])); k.w = mul(k.w, 1 - Math.min(1, h * 5)); } return;
    }
    const x = gripAt(), d = [x[0] - person.p[0], 0, x[2] - person.p[2]], l = len(d) || 1, far = l - held.d; if (far <= 0.02) return;
    const u = mul(d, -1 / l), v = dot(speedAt(b, x), u), go = Math.min(2.2, far * 6); held.f = Math.max(0, Math.min(HAULS, (held.f || 60) + (v < go && !(b.load > 0.55) ? 260 : -900) * h));          // (who feels it creak eases off)
    const F = Math.min(held.f, Math.max(0, held.m * Math.min(1.1, (go - v) * 6))); if (F) push(b, held.i, x, mul(u, F * h));
  }
  /** time passes. `person`: the body; `hands`: { push: [x, z] the way they press, paddle: [turn, ahead], yaw } */
  T.step = (dt, person = null, hands = {}) => {
    if (dt <= 0) return;
    if (flung) { if (person && Math.hypot(...flung) > 0.8) { person.v = [...flung]; person.grounded = false; } flung = null; } if (seat && !P.bodies.includes(seat.b)) seat = null;
    for (const t of T.list) { const was = t.t; t.t += dt; if (was < GROW && t.t >= GROW) for (const b of bodies(t)) { wake(b); b.set = 0.5; } }      // set down gently: its joints are asked once it stands
    const g = P.here.g, on = person && ((seat && P.bodies.includes(seat.b) && seat) || stood), foot = on && (on === seat ? add(seat.b.p, mv(seat.b.R, seat.local)) : [person.p[0], on.x[1], person.p[2]]), before = on && { p: [...on.b.p], q: [...on.b.q], local: tmv(on.b.R, sub(foot, on.b.p)) };
    // (a hop as it lifts under them is not leaving it)
    if (crank && (!person || !P.bodies.includes(crank.B) || !P.hinges.includes(crank.h) || Math.hypot(crank.B.p[0] - person.p[0], crank.B.p[2] - person.p[2]) > crank.B.r + ARM + 0.6)) crank = null;
    lost = paddle && (!on || on.b !== paddle) ? lost + dt : 0; if (lost > 0.4 || (on && paddle && on.b !== paddle) || !person || !P.bodies.includes(paddle)) paddle = null; if (P.helm && P.helm.b !== paddle) P.helm = null; if (P.helm) P.helm.ease = !!hands.paddle && hands.paddle[1] < -0.3;
    if (shoved && !held && person && hands.push && hands.push[0] * shoved.n[0] + hands.push[1] * shoved.n[2] < -0.5 && P.bodies.includes(shoved.b) && home.lean(shoved.b, person.p, dt)) T.events.push({ type: 'door' });
    if (held && (!person || on?.b === held.b)) held = null;
    if (held && !P.bodies.includes(held.b)) { const n = P.bodies.find((b) => b.parts.some((x) => x.uid === held.uid)), i = n?.parts.findIndex((x) => x.uid === held.uid); held = n ? { ...held, b: n, i, x: [...n.parts[i].p] } : null; }
    const sat = on ? T.swing() : null; if (rider !== sat) { if (rider && P.bodies.includes(rider)) load(rider, -PERSON); if (sat) load(sat, PERSON); rider = sat; }
    P.hand = person && line !== null && T.at(line) ? handOf(person) : null;
    if (P.hand && !kited(line)) for (const b of bodies(T.at(line))) wake(b);
    if (P.hand && !kited(line)) for (const k of P.cords) if (k.thing === line && k.to === 'hand') { const d = k.pts || k.d ? k.d : 0; if (k.fresh && d) { k.fresh = false; k.l = d + 0.05; } else if (!k.fresh && d > k.l + 0.5) k.l = Math.min(k.long, d - 0.5); if (!k.fresh && d > k.long + 1.5) line = null; }
    // a pin that was pulled goes home again when what it held is brought back to it
    for (const l of P.links) if (l.do === 'pin' && l.out && l.at !== undefined && l.ta !== undefined) { const off = Math.abs(l.ta - l.at); if (off > 0.3) l.far = true; else if (l.far && off < 0.05) { l.out = false; l.far = false; const t = T.at(l.thing); if (t?.out) t.out = t.out.filter((n) => n !== l.no); T.events.push({ type: 'pin', home: true, at: [...l.a.p] }); } }
    if (cranked && cranked !== crank?.h) { cranked.go = cranked.grip = 0; for (const l of P.links) if (l.do === 'ratchet') l.free = false; cranked = null; } P.held = line;
    if (P.hand) for (const k of P.cords) if (k.kite) { if (k.thing !== line) continue; const up = k.xa ? k.xa[1] - P.hand[1] : 0; if (k.J > 0 && up > k.l * 0.3) k.l = Math.min(k.long, k.l + PAY * dt); else if (!(k.J > 0) && k.d < k.l - 0.2) k.l = Math.max(2.5, k.l - REEL * dt); }
    const seen = P.events.length;
    const wet = T.list.filter((t) => t.design.streams && t.t >= GROW).map((t) => [t, bodies(t)]); if (!wet.length) S.list = [];
    P.step(dt, (h) => {
      home.drive(h, wake);
      S.byHand = !!crank; if (wet.length) S.step(h, wet);
      if (on && on.b !== rider && P.bodies.includes(on.b)) { const x = P.helm?.b === on.b ? leans(on.b, before.local) : add(on.b.p, mv(on.b.R, before.local)); push(on.b, on.i, x, [0, -PERSON * g * h, 0]); }
      if (crank?.h.work) {
        // a windlass, a cog wheel: turned with both arms and their weight, held while they have hold of it. Ahead winds it; back lets it down, the catch lifted
        const { h: k, B } = crank, x = mv(k.A.R, k.way), c = add(B.p, mv(B.R, k.lb || [0, 0, 0])), to = Math.sign(hands.paddle?.[1] || 0); let r = crank.r; if (!r) { r = 0.15; for (const o of B.at) for (const v of o.v || []) { const e = sub(v, c); r = Math.max(r, len(sub(e, mul(x, dot(e, x))))); } r = crank.r = Math.min(1, r); }
        cranked = k; wake(B); wake(k.A); k.grip = WIND * r; k.go = to * k.work.ahead * TURNS / r; for (const l of P.links) if (l.do === 'ratchet' && l.thing === B.thing) l.free = to < 0;
      } else if (crank && hands.paddle?.[1]) {
        // a wheel turned by hand: as hard as a person pushes, and no faster than a hand goes round with it
        const { h: k, B } = crank, x = mv(k.A.R, k.way), at = add(B.p, mv(B.R, k.lb || [0, 0, 0])), to = Math.sign(hands.paddle[1]); wake(B); wake(k.A);
        let c = null, i = 0; B.at.forEach((o, n) => { const q = nearest(o, [person.p[0], person.p[1] + 1.1, person.p[2]]), arm = sub(q.p, at), r = len(sub(arm, mul(x, dot(arm, x)))); if (r > 0.12 && (!c || q.d - r * 0.3 < c.s)) { c = { p: q.p, r, arm, s: q.d - r * 0.3 }; i = n; } });
        if (c) { const way = mul(cross(x, c.arm), to / c.r), w = dot(B.w, x) * to, I = 1 / Math.max(1e-6, dot(x, mv(B.W, x))); P.press(B, i, c.p, mul(way, Math.min(CRANK * h, Math.max(0, HAND / Math.max(c.r, 0.3) - w) * I / c.r * 0.2))); }
      }
      if (paddle && hands.paddle && T.swing()) {
        // on a swing: they lean with it, so that each way goes a little higher, until it is as high as is wise
        const f = [Math.sin(hands.yaw), 0, Math.cos(hands.yaw)], v = dot(paddle.v, f), k = P.cords.find((c) => c.B === paddle || c.A === paddle), up = k?.xb ? k.l - Math.abs(k.xa[1] - k.xb[1]) : 0, high = P.here.g * up + dot(paddle.v, paddle.v) / 2 > P.here.g * (k?.l || 1) * 0.22, go = Math.abs(hands.paddle[1]); if (go > 0.1) { wake(paddle); if (!high) paddle.v = add(paddle.v, f, (Math.abs(v) < 0.08 ? hands.paddle[1] : Math.sign(v)) * go * PUMP * h * paddle.im); }
      } else if (paddle && hands.paddle) {
        const sail = P.helm, [turn, g0] = hands.paddle, go = sail ? Math.max(0, g0) : g0, f = sail ? flat(mul(mv(paddle.R, hullOf(paddle).ahead), sail.sign)) : [Math.sin(hands.yaw), 0, Math.cos(hands.yaw)], v = dot(speedAt(paddle, paddle.p), f), k = go * PADDLE * Math.max(0, 1 - Math.max(0, v * Math.sign(go)) / 2.4);
        if (go) { paddle.v = add(paddle.v, f, k * h * paddle.im); wake(paddle); } if (turn) { paddle.w = add(paddle.w, mv(paddle.W, [0, -turn * (PADDLE * 0.9 + (sail ? 512 * RUDDER * v * v * hullOf(paddle).L / 2 : 0)) * h, 0])); wake(paddle); }
      }
      if (held) haul(h, person, hands.yaw || 0);
      if (shoved && held?.b !== shoved.b && hands.push && P.bodies.includes(shoved.b)) { const into = -(hands.push[0] * shoved.n[0] + hands.push[1] * shoved.n[2]); if (into > 0.3) { const v = -dot(speedAt(shoved.b, shoved.x), shoved.n), F = SHOVE * into * Math.max(0, 1 - Math.max(0, v) / 1.6); if (F > 0) push(shoved.b, shoved.i, shoved.x, mul(shoved.n, -F * h)); } }
    });
    // whoever stands on it goes with it
    if (on && P.bodies.includes(on.b)) {
      const b = on.b, now = add(b.p, mv(b.R, before.local)), d = sub(now, foot), a = headOf(b.q) - headOf(before.q);
      if (on === seat) { person.p[0] = foot[0]; person.p[1] = foot[1]; person.p[2] = foot[2]; person.v = [0, 0, 0]; person.grounded = true; }
      for (const q of [person.p, person.was]) if (q) { q[0] += d[0]; q[1] += d[1]; q[2] += d[2]; } person.yaw += a - 2 * Math.PI * Math.round(a / (2 * Math.PI)); T.turned = a;
    } else T.turned = 0;
    for (const e of P.events.slice(seen)) if (e.type === 'parted') { const t = T.at(e.from.thing); if (t) t.broke += e.into.length - 1; }
    // cloth or rubber stretched over nothing throws back whoever comes down on it; and what is smooth and steep is slid down
    if (sprung && person && !person.flying) { person.v[1] = sprung; person.p[1] += 0.02; person.grounded = false; }
    sprung = 0;
    const glide = on && person.grounded ? MATTER[on.b.parts[on.i].of].rub : 1; let go = false;
    if (glide <= 0.4 && P.bodies.includes(on.b)) {
      const h = ray(on.b.at[on.i], add(on.x, [0, 0.4, 0]), DOWN, 1), n = h?.n; if (n && n[1] < 0.985) { const s = Math.hypot(n[0], n[2]), a = g * n[1] * (s - glide * SEAT * n[1]), d = [n[0] / s, n[2] / s], v = slip[0] * d[0] + slip[1] * d[1]; if (a > 0 || v > 0.3) { const w = Math.max(0, Math.min(9, v + a * dt)); slip = [d[0] * w, d[1] * w]; go = true; } }
    }
    if (!go) slip = slip.map((v) => v * Math.max(0, 1 - dt * (person?.grounded ? 3 : 0.2))); if (person && (go || Math.hypot(...slip) > 0.05)) { person.p[0] += slip[0] * dt; person.p[2] += slip[1] * dt; } else slip = [0, 0]; T.sliding = Math.hypot(...slip);
    // gone off the edge of everything
    for (const t of [...T.list]) if (bodies(t).every((b) => b.p[1] < -400)) T.remove(t);
  };
  T.shift = (dx, dz) => { if (seat?.from) { seat.from[0] -= dx; seat.from[2] -= dz; } P.shift(dx, 0, dz); };
  T.clear = (from, to) => { let t = 1; const d = sub(to, from); for (const b of P.bodies) { const c = sub(b.p, from), k = Math.max(0, Math.min(1, dot(c, d) / (dot(d, d) || 1))), m = sub(add(from, d, k), b.p); if (dot(m, m) > b.r * b.r || (b === stood?.b && (b.r < 2.2 || b.wetness > 0.02))) continue; for (const o of b.at) { const h = ray(o, from, d, t); if (h) t = Math.max(0, h.t - 0.05); } } return t; };
  T.solid = (p) => P.bodies.some((b) => { const d = sub(p, b.p); return dot(d, d) < b.r * b.r && b.at.some((o) => nearest(o, p).d < 0.02); });
  /** something struck it: a push (N·s) at a place */
  T.strike = (p, J) => { let best = null; for (const b of P.bodies) { const d = sub(p, b.p); if (dot(d, d) > (b.r + 0.6) ** 2) continue; b.at.forEach((o, i) => { const c = nearest(o, p); if (c.d < 0.5 && (!best || c.d < best.d)) best = { b, i, x: c.p, d: c.d }; }); } if (best) push(best.b, best.i, best.x, J); return !!best; };

  /** the hand, or what is in it, comes down on what is before them: the nearest thing to where they look, within reach. Answers what was struck */
  T.tap = (p, yaw, pitch = 0) => {
    const from = [p[0], p[1] + 1.25, p[2]], way = (a) => [Math.sin(yaw) * Math.cos(a), Math.sin(a), Math.cos(yaw) * Math.cos(a)], d = way(pitch); let best = null;
    // (what hangs higher than they look, and would sound, is reached up to)
    for (const [d, sounds] of [[way(pitch), false], [way(0.35), true], [way(0.8), true]]) for (let k = 0.4; k <= 2; k += 0.2) { const q = add(from, d, k); for (const b of P.bodies) { const m = sub(q, b.p); if (dot(m, m) > (b.r + 0.6) ** 2) continue; b.at.forEach((o, i) => { const c = nearest(o, q), v = voiceOf(b.parts[i]); if (sounds && !v) return; const s = Math.max(0, c.d) + (sounds ? 0.12 : 0) + k * 0.12 - (v ? 0.15 + Math.min(0.12, v.ring * 0.06) : 0); if (c.d < 0.5 && (!best || s < best.s)) best = { b, i, x: c.p, s }; }); } }
    if (!best) return null; const x = best.b.parts[best.i]; push(best.b, best.i, best.x, mul(d, Math.min(4, best.b.m * 0.4))); T.events.push({ type: 'struck', x, at: [...best.x], hard: 0.9 }); return x;
  };

  /** how a thing is, in a word: for the line under the picture, and for the mind that made it */
  T.how = (t) => {
    const bs = bodies(t); if (!bs.length) return 'gone'; const still = bs.filter((b) => !P.hinges.some((h) => h.B === b)), main = (still.length ? still : bs).reduce((a, b) => (b.m > a.m ? b : a)), up = mv(main.R, turned([0, -t.q0[1], 0, t.q0[3]], [0, 1, 0]))[1], wet = main.wetness;
    if (t.t < GROW) return 'new'; if (t.id === line && main.lo > floor(main.p[0], main.p[2]) + 1) return 'flying'; if (bs.some((b) => b.parts.some((x) => x.lit && !x.tame && x.of !== 'wax'))) return 'burning'; if (t.snaps || t.broke && bs.some((b) => b !== main && !P.hinges.some((h) => h.A === b || h.B === b) && len(sub(b.p, add(originOf(main), mv(main.R, b.came)))) > 0.12)) return 'broken'; if (wet > 0.98 && main.hi < (sea ?? 0) - 0.05) return 'sunk'; if (up < 0.8) return 'fallen'; if (wet > 0.02 && main.lo > floor(main.p[0], main.p[2]) + 0.05) return 'floating';
    return bs.some((b) => Math.hypot(...b.v) > 0.5) ? 'moving' : 'standing';
  };
  T.tell = (p) => T.list.map((t) => { const bs = bodies(t), b = bs.length ? bs.reduce((x, y) => (y.m > x.m * 1.5 ? y : x)) : null; return b ? { id: t.id, name: t.name, how: T.how(t), kg: t.kg, pieces: t.design.pieces.length, burns: t.design.pieces.some((p) => MATTER[p.of].burn), broke: t.broke, on: stood?.b.thing === t.id, load: Math.max(0, ...bodies(t).map((x) => x.load || 0)), at: [b.p[0], b.p[2]], m: Math.hypot(b.p[0] - p[0], b.p[2] - p[2]) } : null; }).filter(Boolean).sort((a, b) => a.m - b.m);

  /** the designs its maker is shown, to change: what they stand on, what was built or changed last, what is nearest; two at most, and not far off */
  T.plans = (p) => { const l = T.tell(p).filter((b) => b.m < 60), last = [...l].sort((a, b) => (T.at(b.id).last || b.id) - (T.at(a.id).last || a.id))[0], out = []; let n = 0; for (const b of [l.find((x) => x.on), last, l[0]]) { const t = b && T.at(b.id); if (t && !out.includes(t.design) && out.length < 2 && n + t.design.pieces.length <= MAX_PIECES) { out.push(t.design); n += t.design.pieces.length; } } return out.map((d) => ({ ...d })); };

  /** set it alight where it catches best, or put it out: true when there was something to light */
  T.kindle = (t) => { if (!P.here.burns) return false; for (const b of bodies(t)) for (const x of b.parts) x.tame = false; const c = tinder(bodies(t).filter((b) => b.wetness < 0.5)); return !!c && light(c.x); };
  T.wet = (t) => bodies(t).some((b) => b.wetness >= 0.5 || b.parts.some((x) => x.soaked > 0));
  T.douse = (t) => { let n = 0; for (const b of bodies(t)) for (const x of b.parts) { if (x.lit) n += 1; x.lit = false; x.heat = 0; x.soaked = 20; } return n > 0; };
  T.burning = (t) => bodies(t).some((b) => b.parts.some((x) => x.lit));
  /** where it burns, for the eye: each piece's flames, the greatest first */
  T.flames = () => { if (!P.fire.lit && !T.list.some((t) => t.t < GROW + 0.5)) return []; const out = []; for (const b of P.bodies) b.parts.forEach((x, i) => { if (x.lit) out.push({ b, i, x, o: b.at[i], kw: poured(x) }); }); return out.sort((a, b) => b.kw - a.kw); };

  // ---- kept: plain data, one entry a thing, each with the place it belongs to
  // (what waters the land is kept with the hour, so that it has gone on while nobody looked)
  const ran = (t) => Math.round(Math.max(0, ...[...S.pumps].filter(([id]) => id.startsWith(t.id + ':')).map(([, w]) => w.mean || 0)) * 100) / 100;
  T.keep = () => { const first = T.list.find((t) => t.design.streams || t.design.ditches); return T.list.map((t) => ({ v: 1, site, ...(t.design.streams || t.design.ditches ? { when: Date.now(), ran: ran(t), ...(t.aims?.some(Boolean) ? { aims: Array.from(t.aims, (a) => a ? a.map(r3) : null) } : {}), ...(t === first && T.field?.cells.size ? { wet: T.field.keep() } : {}) } : {}), ...(t.holds?.length || t.water?.length ? { water: t.holds || t.water } : {}), ...(t.off?.length ? { off: t.off } : {}), ...(t.out?.length ? { out: t.out } : {}), ...(P.cords.some((k) => k.thing === t.id) ? { cords: P.cords.filter((k) => k.thing === t.id).map((k) => ({ no: k.no, to: k.to, l: r3(k.l), ...(k.g ? { g: k.g.map(r3) } : {}) })) } : {}), name: t.name, design: t.design, q0: t.q0.map(r5), broke: t.broke, n: t.bodies, bodies: bodies(t).map((b) => ({ of: b.parts.map((x) => x.i), joints: b.joints.map((j) => [b.parts[j.a].i, b.parts[j.b].i]), at: originOf(b).map(r3), q: b.q.map(r5), ...(b.asleep && !P.hinges.some((h) => (h.A === b || h.B === b) && h.want === undefined) ? { z: 1 } : {}), ...(b.parts.some((x) => x.burnt || x.lit) ? { fire: b.parts.map((x) => [r3(x.eaten || x.burnt), x.lit ? 1 : 0]) } : {}) })), ...(t.snaps ? { snaps: t.snaps } : {}) })).concat(unread); };
  // (all that was kept comes back, however much it is; what this page cannot read is handed on as it was, not lost)
  const unread = []; for (const k of Array.isArray(kept) ? kept : []) try {
    const d = k?.site === site && cleanBuild(k.design); if (!d) { if (k && typeof k === 'object' && unread.length < 60) unread.push(k); continue; }
    silk(d); const { list, joints, hinges } = assemble(d.pieces, d.turns), all = list.map((x, i) => ({ ...x, i })), num = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite), used = new Set(), made = [];
    for (const b of k.bodies.slice(0, d.pieces.length)) {
      if (!num(b.at, 3) || !num(b.q, 4) || Math.abs(Math.hypot(...b.q) - 1) > 0.01) continue; const g = b.of.filter((i) => Number.isInteger(i) && all[i] && !used.has(i)); if (!g.length) continue; for (const i of g) used.add(i);
      const holds = new Set(b.joints.map(([x, y]) => x + ',' + y)), own = joints.filter((j) => g.includes(j.a) && g.includes(j.b) && holds.has(j.a + ',' + j.b));
      if (Array.isArray(b.fire)) g.forEach((i) => { const [e, l] = b.fire[b.of.indexOf(i)] || [], x = all[i]; if (e > 0 && e < 1) { wane(x, Math.min(e, 0.85)); x.eaten = x.burnt; } x.lit = l === 1 && !!MATTER[x.of].burn; x.heat = x.lit ? 1 : 0; }); else for (const i of g) { all[i].lit = false; all[i].heat = 0; }
      made.push(bodyOf(g.map((i) => all[i]), own.map((j) => ({ ...j, a: g.indexOf(j.a), b: g.indexOf(j.b) })), b.at, b.q)); if (b.z === 1) made.at(-1).rests = true;          // (it was at rest, and need not settle again: a village would, all at once)
    }
    if (made.length) { const t = { id: next++, name: d.name, design: d, t: GROW * 2, bodies: k.n || made.length, kg: Math.round(all.reduce((n, x) => n + x.m, 0)), broke: k.broke | 0, q0: num(k.q0, 4) ? k.q0 : [0, 0, 0, 1], dry: false, snaps: k.snaps | 0, water: Array.isArray(k.water) ? k.water.slice(0, 12).map((v) => Math.max(0, Math.min(9e5, +v || 0))) : null }; if (Number.isFinite(k.when)) { const gone = Math.max(0, Math.min(3 * 86400, (Date.now() - k.when) / 1000)), L = Math.max(0, Math.min(60, +k.ran || 0)); if (Array.isArray(k.aims)) t.aims = k.aims.slice(0, 4).map((a) => (num(a, 2) || num(a, 3) ? a : null)); if (L > 0.02 && gone > 60) { t.water = t.water?.length ? t.water : [0];  const n = t.water.indexOf(Math.max(...t.water)); t.water[n] = Math.min(9e5, t.water[n] + L * gone); } T.field?.restore(k.wet, L > 0.02 || d.streams?.some((s) => !s.pump) ? 0 : gone); }
      t.old = true; P.dig(made); stand(t, made); if (Array.isArray(k.out)) t.out = k.out.filter(Number.isInteger).slice(0, 12); P.hinges.push(...hinges.filter((h) => !k.off?.includes(h.n.join()))); string(t, all, (Array.isArray(k.cords) ? k.cords : []).filter((c) => c && Number.isInteger(c.no) && c.l > 0 && c.l < 100 && (!c.g || num(c.g, 3)))); }
  } catch { /* what cannot be read is not there */ }
  return T;
}
// whoever sails a boat throws their weight to the side that lifts, as far out as it is wide
function leans(b, at) { const H = hullOf(b), n = mv(b.R, H.beam), roll = n[1], rate = cross(b.w, n)[1], out = Math.max(-1, Math.min(1, roll * 7 + rate * 2)) * H.W * 0.5, l = [...at]; l[2 - H.k] = H.cuts[0].c + out; l[H.k] = at[H.k]; return add(b.p, mv(b.R, l)); }
// what flies on a line is made as light as such a thing is: its cloth is a kite's
export const kiteOf = (d) => !!d.cords?.some((c) => c.to === 'hand' && !c.via) && !d.turns && !d.works && !d.pieces.some((p) => p.wheel);
function silk(d) { const kite = kiteOf(d); if (kite) d.pieces = d.pieces.map((p) => ({ ...p, silk: true })); return kite; }
// whoever sits on a swing is part of what swings: they weigh on it, and are as slow to move
function load(b, kg) { const k = (b.m + kg) / b.m; b.m *= k; b.im /= k; b.I = b.I.map((v) => v * k); b.iI = b.iI.map((v) => v / k); b.W = b.W.map((v) => v / k); }
const flat = (v) => { const l = Math.hypot(v[0], v[2]) || 1; return [v[0] / l, 0, v[2] / l]; };
// a boat's sail is hung as a sail is (sail.js)
function rig(d) { if (d.on !== 'water') return; const r = rigged(d.pieces, d.turns, assemble(d.pieces.map(({ turn, ...p }) => p)).list); d.pieces = r.pieces; if (r.turns.length) d.turns = r.turns; }
// what is added touching only what turns goes round with it, though its maker did not say so (new sails on a mill's arms)
function carried(pieces, from) {
  if (!pieces.some((p) => p.turn) || !from.some((i) => i < 0)) return pieces; const out = [...pieces], at = assemble(pieces.map(({ turn, ...p }) => p)).list.map((x) => placed(x.hull, x.p, x.q)), mine = pieces.map((p, i) => (from[i] < 0 && !p.turn && !p.wheel && !p.loose)), near = pieces.map((_, i) => (mine[i] ? pieces.map((_, k) => k).filter((k) => k !== i && touch(at[i], at[k], 0.02)) : []));
  for (let go = true; go;) { go = false; pieces.forEach((_, i) => { if (!mine[i] || out[i].turn) return; const by = near[i].filter((k) => !mine[k] || out[k].turn), t = by.length && out[by[0]].turn; if (t && by.every((k) => out[k].turn === t)) { out[i] = { ...out[i], turn: t }; go = true; } }); }
  return out;
}
// what a cord winds up is let hang, though it was drawn a finger from the frame, where two pieces are taken to be joined (a clock's weight in its case)
function hung(pieces, d) {
  const cs = (d.cords || []).filter((c) => c.winds || c.via); if (!cs.length) return pieces; const { list } = assemble(pieces, d.turns), at = list.map((x) => placed(x.hull, x.p, x.q)), by = list.map(lies), out = [...pieces];
  for (const c of cs) { const [i] = madeFast({ a: c.a }, by, (k) => k); if (i < 0 || pieces[i].turn || pieces[i].wheel || pieces[i].loose) continue; if (!at.some((o, k) => k !== i && touch(at[i], o, 0.001))) out[i] = { ...pieces[i], loose: true }; }
  return out;
}
// in a machine: a bar drawn before its part was begun, that touches nothing else and hangs in the air, is a piece of that part
function strays(pieces, turns) {
  if (!turns?.some((t) => t.name) && !pieces.some((p) => p.cog)) return pieces; const { list, joints, hinges } = assemble(pieces, turns), sets = groups(list, joints), at = list.map((x) => placed(x.hull, x.p, x.q)), low = Math.min(...at.map((o) => o.lo)), m = (l) => l.reduce((n, i) => n + list[i].m, 0), most = Math.max(...sets.map(m)), out = [...pieces];
  for (const l of sets) { if (l.some((i) => pieces[i].turn || pieces[i].wheel || pieces[i].loose || at[i].lo < low + 0.05) || m(l) === most) continue; const by = new Set(hinges.filter((h) => l.includes(h.n[0])).map((h) => pieces[h.n[1]].turn || 0)); if (by.size === 1 && !by.has(0)) for (const i of l) out[i] = { ...pieces[i], turn: [...by][0] }; }
  return out;
}
const turned = (q, v) => mv(quatRow(q), v);
const headOf = (q) => { const f = turned(q, [0, 0, 1]); return Math.atan2(f[0], f[2]); };
const inside = (joints, g) => joints.filter((j) => g.includes(j.a)).map((j) => ({ ...j, a: g.indexOf(j.a), b: g.indexOf(j.b) }));
function groups(list, joints) { const of = list.map((_, i) => i), root = (i) => { while (of[i] !== i) i = of[i]; return i; }; for (const j of joints) of[root(j.a)] = root(j.b); const m = new Map(); list.forEach((_, i) => { const r = root(i); m.has(r) ? m.get(r).push(i) : m.set(r, [i]); }); return [...m.values()]; }
// a piece that stands on the ground, made as much longer as the ground is lower there: `ground` says how far above its place in the design it lies
const LEG = 4, SET = 0.06;
// a pier's post, from where it is held down to the bed of the sea, and a hand into it
function piled(p, x, ground) {
  if (p.loose || p.turn || x.hull.ball || p.form === 'wedge') return p; const at = x.hull.verts.map((v) => add(x.p, mv(quatRow(x.q), v))), low = Math.min(...at.map((v) => v[1])), top = Math.max(...at.map((v) => v[1])); if (low > -0.6) return p;
  const end = r3(Math.max(low - 9, Math.min(top - 0.25, low + Math.min(...at.filter((v) => v[1] < low + 0.01).map(ground)) - 0.2))), n = [...p.n];
  if (p.form === 'box') { if (n[6] || n[7] || n[8]) return p; n[4] = r3(top - end); n[1] = r3((top + end) / 2); return { ...p, n }; }
  const u = sub(n.slice(3, 6), n.slice(0, 3)); if (Math.abs(u[1]) < 0.95 * len(u)) return p; n[u[1] > 0 ? 1 : 4] = end; return { ...p, n };
}
function legged(p, x, bottom, ground) {
  if (p.loose || p.turn || x.hull.ball || p.form === 'wedge') return p; const at = x.hull.verts.map((v) => add(x.p, mv(quatRow(x.q), v))), low = Math.min(...at.map((v) => v[1])); if (low > bottom + 0.03) return p;
  const down = Math.min(LEG, -Math.min(...at.filter((v) => v[1] < low + 0.01).map(ground)) + SET); if (down < SET + 0.02) return p; const n = [...p.n];
  // (a cloth is spread on the ground as it lies, not made into a block of cloth)
  if (p.of === 'canvas' && p.form === 'box' && n[4] <= 0.03) { if (n[6] || n[7] || n[8]) return p; const g = (dx, dz) => ground([n[0] + dx * n[3] / 2, 0, n[2] + dz * n[5] / 2]), a = [g(-1, 0), g(1, 0), g(0, -1), g(0, 1)], deg = 180 / Math.PI; n[6] = r3(-Math.atan((a[3] - a[2]) / n[5]) * deg); n[8] = r3(Math.atan((a[1] - a[0]) / n[3]) * deg); n[1] = r3((a[0] + a[1] + a[2] + a[3]) / 4 + n[4]); return { ...p, n }; }
  if (p.form === 'box') { if (n[7] || n[8]) return p; n[4] = r3(n[4] + down); n[1] = r3(n[1] - down / 2); return { ...p, n }; }
  const u = sub(n.slice(3, 6), n.slice(0, 3)); if (Math.abs(u[1]) < 0.95 * len(u)) return p; n[u[1] > 0 ? 1 : 4] = r3(low - down); return { ...p, n };
}
