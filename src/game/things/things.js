// things.js — WHAT HAS BEEN BUILT, STANDING IN A PLACE (../../build.mjs, physics.js). A design is set down before the person,
// or on the nearest water that will carry it, and from then on the world has it. A body walks into it, stands on it, shoves
// it, hauls itself aboard, and weighs on it. What stands is kept, with where it is and which of its joints still hold, under
// the place it belongs to; whoever keeps it (the browser now) is handed plain data and gives plain data back.
import { cleanBuild } from '../../build.mjs';
import { assemble, bodyOf, createPhysics, originOf, push, speedAt, wake } from './physics.js';
import { add, dot, len, mul, mv, nearest, qaxis, quatM as quatRow, ray, sub, tmv, touch } from './hull.js';

export const PERSON = 75, SHOVE = 320, PADDLE = 260;            // kg; N, with the whole body; N, with a paddle, hard
export const MOST = 40, GROW = 0.9, REACH = 60;                 // things in a place; s it takes to be put together; m it looks for water
const RAD = 0.3, TALL = 1.7, STEP_UP = 0.35, HAUL = 0.8;
const DOWN = [0, -1, 0], r3 = (v) => Math.round(v * 1e3) / 1e3, r5 = (v) => Math.round(v * 1e5) / 1e5;

/** `floor(x, z)`, `sea`: as physics.js; `here`: the place's pull, air and water; `kept`: what keep() gave */
export function createThings({ site = 'void', floor = () => 0, sea = null, here, kept = null } = {}) {
  const P = createPhysics({ floor, sea, here }), T = { site, list: [], physics: P, events: P.events }; let next = 1, stood = null, shoved = null, paddle = null, dropV = 0;
  const bodies = (t) => P.bodies.filter((b) => b.thing === t.id);
  T.bodies = bodies; T.at = (id) => T.list.find((t) => t.id === id);
  function stand(t, parts) { for (const b of parts) { b.thing = t.id; b.asleep = t.t < GROW; P.bodies.push(b); } P.lap(parts); T.list.push(t); return t; }
  const size = (list) => { const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (const x of list) for (let k = 0; k < 3; k++) { const e = x.hull.ball ? x.hull.r : 0; for (const v of x.hull.verts) { const y = x.p[k] + mv(quatRow(x.q), v)[k]; lo[k] = Math.min(lo[k], y - e); hi[k] = Math.max(hi[k], y + e); } } return { lo, hi }; };

  /** set a design down for a body at `p` looking `yaw`: { did: 'up', t } , or 'full', 'heavy' */
  T.build = (raw, { p, yaw }) => {
    const d = cleanBuild(raw); if (!d) return { did: 'nothing' };
    if (T.list.length >= MOST) return { did: 'full' }; if (!P.room(d.pieces.length)) return { did: 'heavy' };
    const { list, joints } = assemble(d.pieces), { lo, hi } = size(list), mid = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2], hw = (hi[0] - lo[0]) / 2, hd = (hi[2] - lo[2]) / 2;
    const f = [Math.sin(yaw), Math.cos(yaw)], away = 1.6 + hd;
    // the ground under all of it, seen from where it would stand
    const under = (x, z, turn) => { const c = Math.cos(turn), s = Math.sin(turn); let top = -Infinity; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const a = i / 2 * hw, b = j / 2 * hd; top = Math.max(top, floor(x + c * a + s * b, z - s * a + c * b)); } return top; };
    // what stands there already, looked down on from a little above the waist: a cup asked for at a table goes on the table. Only where all
    // of it would be held, and level: a tower is not put on a raft, nor a table on a table
    const onto = (x, z, turn) => { const c = Math.cos(turn), s = Math.sin(turn), from = Math.max(p[1], under(x, z, turn)) + 1.15; let top = -Infinity, low = Infinity; const by = P.bodies.filter((b) => Math.hypot(b.p[0] - x, b.p[2] - z) < b.r + Math.hypot(hw, hd)); if (!by.some((b) => Math.hypot(hw, hd) < b.r * 0.6)) return top;
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const u = i / 2 * hw * 0.98, w = j / 2 * hd * 0.98, at = [x + c * u + s * w, from, z - s * u + c * w]; let y = -Infinity; for (const b of by) for (const o of b.at) { const h = ray(o, at, DOWN, 40); if (h) y = Math.max(y, from - h.t); } top = Math.max(top, y); low = Math.min(low, y); }
      return top - low < 0.04 ? top : -Infinity; };
    const of = groups(list, joints), t = { id: next++, name: d.name, design: d, t: 0, bodies: of.length, kg: Math.round(list.reduce((n, b) => n + b.m, 0)), broke: 0, q0: null, dry: false };
    const at = (x, y, z, turn) => { const q = qaxis([0, 1, 0], turn), o = sub([x, y, z], turned(q, mid)); t.q0 = q; return of.map((g) => bodyOf(g.map((i) => ({ ...list[i], i })), inside(joints, g), o, q)); };
    const clear = (bs) => !bs.some((b) => P.bodies.some((c) => len(sub(b.p, c.p)) < b.r + c.r && b.at.some((o) => c.at.some((k) => o.lo < k.hi && k.lo < o.hi && touch(o, k, 0)))));
    let up = null; const near = (r, k, n) => { const a = yaw + Math.ceil(k / 2) * (k % 2 ? 1 : -1) * 2 * Math.PI / n; return [p[0] + Math.sin(a) * r, p[2] + Math.cos(a) * r, a + Math.PI]; };
    if (d.on === 'water' && sea !== null) {
      // the nearest water, ahead first, deep enough for it to swim in
      const want = -Math.min(1.2, 0.22 + (hi[1] - lo[1]) * 0.35), y = sea - Math.min(0.12, (hi[1] - lo[1]) / 3);
      for (let r = away; r < REACH && !up; r += 2) for (let k = 0; k < 16 && !up; k++) { const [x, z, turn] = near(r, k, 16); if (under(x, z, turn) < sea + want) { const bs = at(x, y, z, turn); if (clear(bs)) up = bs; } }
    }
    if (!up) {
      t.dry = d.on === 'water';
      // the nearest place that is free, ahead first
      for (let r = away; r < away + 24 && !up; r += 1.5) for (let k = 0; k < (r === away ? 1 : 12) && !up; k++) { const [x, z, turn] = near(r, k, 12), y = Math.max(under(x, z, turn), onto(x, z, turn), sea ?? -Infinity) + 0.004, bs = at(x, y, z, turn); if (clear(bs)) up = bs; }
      if (!up) return { did: 'full' };
    }
    stand(t, up);
    return { did: 'up', t };
  };
  T.remove = (t) => { P.remove(bodies(t)); T.list = T.list.filter((x) => x !== t); if (stood?.b.thing === t.id) stood = null; if (paddle?.thing === t.id) paddle = null; };
  /** by the name it was given, or the nearest of that kind of name, or (no name) the last one built */
  T.named = (name) => { const w = String(name || '').toLowerCase().replace(/^(the|a|an|my|our|your)\s+/, '').trim(); if (!w || /^(it|that|this|last)$/.test(w)) return T.list.at(-1) || null; return [...T.list].reverse().find((t) => t.name.toLowerCase().includes(w) || w.split(' ').some((x) => x.length > 3 && t.name.toLowerCase().includes(x))) || null; };

  // ---- a body, against all of it (world.js solve asks this of every step it takes)
  T.solve = (s, floorHere) => {
    let top = floorHere, ceiling = Infinity, on = null; const was = (s.was || s.p)[1]; shoved = null;
    for (const b of P.bodies) {
      const dx = s.p[0] - b.p[0], dz = s.p[2] - b.p[2]; if (dx * dx + dz * dz > (b.r + 0.6) ** 2 || s.p[1] > b.hi + 3 || s.p[1] + TALL < b.lo - 0.3 || (T.at(b.thing)?.t ?? 1) < GROW * 0.5) continue;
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
    if (!s.grounded && s.v[1] < -1) dropV = -s.v[1];
    stood = on && s.p[1] <= top + 0.06 && s.v[1] <= 0.01 && !s.flying ? on : null; if (stood) { if (dropV > 1) push(on.b, on.i, on.x, [0, -PERSON * dropV, 0]); dropV = 0; } else if (s.grounded) dropV = 0;
    if (on) s.swim = false;
    return { floor: top, ceiling };
  };
  // ---- the paddle: aboard what floats, the hands drive it
  T.afloat = () => (stood && stood.b.wetness > 0.02 ? stood.b : null);
  T.paddling = () => !!paddle;
  T.paddle = (on) => { paddle = on ? T.afloat() : null; return !!paddle; };

  /** time passes. `person`: the body; `hands`: { push: [x, z] the way they press, paddle: [turn, ahead], yaw } */
  T.step = (dt, person = null, hands = {}) => {
    if (dt <= 0) return;
    for (const t of T.list) { const was = t.t; t.t += dt; if (was < GROW && t.t >= GROW) for (const b of bodies(t)) { wake(b); b.set = 0.5; } }      // set down gently: its joints are asked once it stands
    const g = P.here.g, on = stood, foot = on && [person.p[0], on.x[1], person.p[2]], before = on && { p: [...on.b.p], q: [...on.b.q], local: tmv(on.b.R, sub(foot, on.b.p)) };
    if (paddle && (!on || on.b !== paddle)) paddle = null;
    const seen = P.events.length;
    P.step(dt, (h) => {
      if (on && P.bodies.includes(on.b)) { const x = add(on.b.p, mv(on.b.R, before.local)); push(on.b, on.i, x, [0, -PERSON * g * h, 0]); }
      if (paddle && hands.paddle) {
        const [turn, go] = hands.paddle, f = [Math.sin(hands.yaw), 0, Math.cos(hands.yaw)], v = dot(speedAt(paddle, paddle.p), f), k = go * PADDLE * Math.max(0, 1 - Math.max(0, v * Math.sign(go)) / 2.4);
        if (go) { paddle.v = add(paddle.v, f, k * h * paddle.im); wake(paddle); } if (turn) { paddle.w = add(paddle.w, mv(paddle.W, [0, -turn * PADDLE * 0.9 * h, 0])); wake(paddle); }
      }
      if (shoved && hands.push && P.bodies.includes(shoved.b)) { const into = -(hands.push[0] * shoved.n[0] + hands.push[1] * shoved.n[2]); if (into > 0.3) { const v = -dot(speedAt(shoved.b, shoved.x), shoved.n), F = SHOVE * into * Math.max(0, 1 - Math.max(0, v) / 1.6); if (F > 0) push(shoved.b, shoved.i, shoved.x, mul(shoved.n, -F * h)); } }
    });
    // whoever stands on it goes with it
    if (on && P.bodies.includes(on.b)) {
      const b = on.b, now = add(b.p, mv(b.R, before.local)), d = sub(now, foot), a = headOf(b.q) - headOf(before.q);
      for (const q of [person.p, person.was]) if (q) { q[0] += d[0]; q[1] += d[1]; q[2] += d[2]; } person.yaw += a - 2 * Math.PI * Math.round(a / (2 * Math.PI)); T.turned = a;
    } else T.turned = 0;
    for (const e of P.events.slice(seen)) if (e.type === 'parted') { const t = T.at(e.from.thing); if (t) t.broke += e.into.length - 1; }
    // gone off the edge of everything
    for (const t of [...T.list]) if (bodies(t).every((b) => b.p[1] < -400)) T.remove(t);
  };
  T.shift = (dx, dz) => { P.shift(dx, 0, dz); };
  T.clear = (from, to) => { let t = 1; const d = sub(to, from); for (const b of P.bodies) { const c = sub(b.p, from), k = Math.max(0, Math.min(1, dot(c, d) / (dot(d, d) || 1))), m = sub(add(from, d, k), b.p); if (dot(m, m) > b.r * b.r || b === stood?.b) continue; for (const o of b.at) { const h = ray(o, from, d, t); if (h) t = Math.max(0, h.t - 0.05); } } return t; };
  T.solid = (p) => P.bodies.some((b) => { const d = sub(p, b.p); return dot(d, d) < b.r * b.r && b.at.some((o) => nearest(o, p).d < 0.02); });
  /** something struck it: a push (N·s) at a place */
  T.strike = (p, J) => { let best = null; for (const b of P.bodies) { const d = sub(p, b.p); if (dot(d, d) > (b.r + 0.6) ** 2) continue; b.at.forEach((o, i) => { const c = nearest(o, p); if (c.d < 0.5 && (!best || c.d < best.d)) best = { b, i, x: c.p, d: c.d }; }); } if (best) push(best.b, best.i, best.x, J); return !!best; };

  /** how a thing is, in a word: for the line under the picture, and for the mind that made it */
  T.how = (t) => {
    const bs = bodies(t); if (!bs.length) return 'gone'; const main = bs.reduce((a, b) => (b.m > a.m ? b : a)), up = mv(main.R, turned([0, -t.q0[1], 0, t.q0[3]], [0, 1, 0]))[1], wet = main.wetness;
    if (t.t < GROW) return 'new'; if (t.broke && bs.some((b) => b !== main && len(sub(b.p, add(originOf(main), mv(main.R, b.came)))) > 0.12)) return 'broken'; if (wet > 0.98 && main.hi < (sea ?? 0) - 0.05) return 'sunk'; if (up < 0.8) return 'fallen'; if (wet > 0.02 && main.lo > floor(main.p[0], main.p[2]) + 0.05) return 'floating';
    return bs.some((b) => Math.hypot(...b.v) > 0.5) ? 'moving' : 'standing';
  };
  T.tell = (p) => T.list.map((t) => { const b = bodies(t)[0]; return b ? { id: t.id, name: t.name, how: T.how(t), kg: t.kg, pieces: t.design.pieces.length, broke: t.broke, on: stood?.b.thing === t.id, load: Math.max(0, ...bodies(t).map((x) => x.load || 0)), at: [b.p[0], b.p[2]], m: Math.hypot(b.p[0] - p[0], b.p[2] - p[2]) } : null; }).filter(Boolean).sort((a, b) => a.m - b.m);

  // ---- kept: plain data, one entry a thing, each with the place it belongs to
  T.keep = () => T.list.map((t) => ({ v: 1, site, name: t.name, design: t.design, q0: t.q0.map(r5), broke: t.broke, n: t.bodies, bodies: bodies(t).map((b) => ({ of: b.parts.map((x) => x.i), joints: b.joints.map((j) => [b.parts[j.a].i, b.parts[j.b].i]), at: originOf(b).map(r3), q: b.q.map(r5) })) }));
  for (const k of Array.isArray(kept) ? kept.slice(0, MOST) : []) try {
    const d = k?.site === site && cleanBuild(k.design); if (!d || !P.room(d.pieces.length)) continue;
    const { list, joints } = assemble(d.pieces), all = list.map((x, i) => ({ ...x, i })), num = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite), used = new Set(), made = [];
    for (const b of k.bodies.slice(0, d.pieces.length)) {
      if (!num(b.at, 3) || !num(b.q, 4) || Math.abs(Math.hypot(...b.q) - 1) > 0.01) continue; const g = b.of.filter((i) => Number.isInteger(i) && all[i] && !used.has(i)); if (!g.length) continue; for (const i of g) used.add(i);
      const holds = new Set(b.joints.map(([x, y]) => x + ',' + y)), own = joints.filter((j) => g.includes(j.a) && g.includes(j.b) && holds.has(j.a + ',' + j.b));
      made.push(bodyOf(g.map((i) => all[i]), own.map((j) => ({ ...j, a: g.indexOf(j.a), b: g.indexOf(j.b) })), b.at, b.q));
    }
    if (made.length) { const t = { id: next++, name: d.name, design: d, t: GROW * 2, bodies: k.n || made.length, kg: Math.round(all.reduce((n, x) => n + x.m, 0)), broke: k.broke | 0, q0: num(k.q0, 4) ? k.q0 : [0, 0, 0, 1], dry: false }; stand(t, made); }
  } catch { /* what cannot be read is not there */ }
  return T;
}
const turned = (q, v) => mv(quatRow(q), v);
const headOf = (q) => { const f = turned(q, [0, 0, 1]); return Math.atan2(f[0], f[2]); };
const inside = (joints, g) => joints.filter((j) => g.includes(j.a)).map((j) => ({ ...j, a: g.indexOf(j.a), b: g.indexOf(j.b) }));
function groups(list, joints) { const of = list.map((_, i) => i), root = (i) => { while (of[i] !== i) i = of[i]; return i; }; for (const j of joints) of[root(j.a)] = root(j.b); const m = new Map(); list.forEach((_, i) => { const r = root(i); m.has(r) ? m.get(r).push(i) : m.set(r, [i]); }); return [...m.values()]; }
