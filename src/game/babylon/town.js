// town.js — WHAT STANDS IN BABYLON, AS BOXES: some two thousand houses of mud brick round their courts, the double wall and its eight
// gates, the old tower, the temples, the groves. Worked out once, when somebody comes near. Pure: the suite walks about in it.
// A box: { x, z, yaw, hx, hz, y0, y1, of } in the country's own metres from the tower's middle (../tyre/plan.js has the same).
import { CANAL, CANALS, GATES, PLACES, SHEET, TURN, WALL, WAYS, chance, dice, groundAt, inPlace, levelOf, lived, offCanal, offRiver, offWater, offWay, outside, riverAt, ss, xz } from './plan.js';

export const boxAt = (u, v, hu, hv, y0, y1, of = '') => { const [x, z] = xz(u, v); return { x, z, yaw: TURN, hx: hu, hz: hv, y0, y1, of, u, v }; };
export const inBoxed = (b, x, z, m = 0) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = x - b.x, dz = z - b.z; return Math.abs(dx * c - dz * s) < b.hx + m && Math.abs(dx * s + dz * c) < b.hz + m; };
export const into = (b, x, z) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw), dx = x - b.x, dz = z - b.z; return [dx * c - dz * s, dx * s + dz * c]; };
const span = (u0, u1, v0, v1, y0, y1, of) => boxAt((u0 + u1) / 2, (v0 + v1) / 2, (u1 - u0) / 2, (v1 - v0) / 2, y0, y1, of);

// ---- the houses: blocks between lanes that run with the streets, two rows of them back to back in each. { u, v, w, d, h (its walls), y
// (its street), front: 1 or -1 (which way its door looks, along v), up: an upper room or none, own: 0..1, i }
export const LANE = 3.4;
export const houses = (() => {
  const out = [], R = dice(974), lines = (a, b, lo, hi) => { const l = [a]; while (l.at(-1) < b) l.push(l.at(-1) + lo + R() * (hi - lo)); return l; };
  for (const [u0, u1] of [[-322, 1160], [-1160, -462]]) {
    const V = lines(-700, 700, 32, 44); for (let j = 0; j + 1 < V.length; j++) {
      const U = lines(u0 + R() * 20, u1, 44, 84), v0 = V[j] + LANE / 2, v1 = V[j + 1] - LANE / 2, half = (v1 - v0) / 2; for (let i = 0; i + 1 < U.length; i++) for (const side of [-1, 1]) {
        let u = U[i] + LANE / 2; const end = U[i + 1] - LANE / 2; while (u < end - 7) {
          let w = 10 + R() * 9; if (end - u - w < 8.5) w = end - u; const d = half - 0.06 - (R() < 0.25 ? R() * 1.4 : 0), um = u + w / 2, v = side < 0 ? v0 + d / 2 : v1 - d / 2, a = R(), b = R(), c = R(); u += w + 0.05; if (w > 22) continue;
          let ok = lived(um, v) > 0.5; for (const p of [-1, -0.5, 0, 0.5, 1]) for (const q of [-1, 0, 1]) { const x = um + p * (w / 2), z = v + q * (d / 2); if (offWater(x, z) < 9 || offWay(x, z) < 0.6 || inPlace(x, z, 5)) ok = false; } if (!ok || a < 0.07) continue;
          const y = Math.min(groundAt(um - w / 2, v), groundAt(um + w / 2, v), groundAt(um, v)); out.push({ u: um, v, w: w - 0.04, d, h: 3.5 + 1.1 * b, y, front: side, up: c < 0.34, own: a, i: out.length });
        } }
    }
  }
  return out;
})();
/** a house's court, open to the sky, in its own frame: [middle along, middle across, half its size along, across] */
export const courtOf = (h) => [(h.own - 0.5) * h.w * 0.12, -h.front * h.d * 0.05, Math.max(1.6, h.w * 0.21), Math.max(1.6, h.d * 0.2)];
const homes = []; for (const h of houses) { const [a, b, p, q] = courtOf(h), w = h.w / 2, d = h.d / 2, y0 = h.y - 2.5, y1 = h.y + h.h, B = (u0, u1, v0, v1) => homes.push(span(h.u + u0, h.u + u1, h.v + v0, h.v + v1, y0, y1, 'home')); B(-w, a - p, -d, d); B(a + p, w, -d, d); B(a - p, a + p, -d, b - q); B(a - p, a + p, b + q, d); }

// ---- the double wall. Runs between its towers, broken at the gates and over the river; where a canal comes in it stands on an arch
export const walls = [], towers = [], gates = [], stairs = [];
{ const run = (side, at, a, b, thick, tall, of, tw, th) => {          // (along: u for the north and south sides, v for the others)
    const ns = side === 'n' || side === 's', gs = GATES.filter((g) => g.side === side), n = Math.round((b - a) / WALL.step), L = (b - a) / n, put = (l, p0, p1, q0, q1, y0, y1, o) => l.push(ns ? span(p0, p1, q0, q1, y0, y1, o) : span(q0, q1, p0, p1, y0, y1, o)), ground = (p) => Math.max(1.6, ns ? groundAt(p, at) : groundAt(at, p));
    for (let i = 0; i < n; i++) {
      let p = a + i * L, q = p + L; const m = (p + q) / 2, [u, v] = ns ? [m, at] : [at, m]; if (offRiver(u, v) < 12) continue; const g = gs.find((k) => k.at > p - 13 && k.at < q + 13); if (g) { if (m < g.at) q = Math.min(q, g.at - 12.5); else p = Math.max(p, g.at + 12.5); if (q - p < 1) continue; }
      const wet = offCanal(u, v) < L / 2 + 1, y = ground(m); put(walls, p - 0.05, q + 0.05, at - thick / 2, at + thick / 2, wet ? 1.5 : y - 3, y + tall, of); if (!g && !wet) { const wide = i % 2 ? tw : tw * 0.72; put(towers, p - wide / 2, p + wide / 2, at - thick / 2 - 1.3, at + thick / 2 + 1.3, y - 3, y + tall + th, of === 'inner' ? 'tower' : 'low tower'); }
    } };
  const { w, e, n, s, thick, tall, gap, outer, low } = WALL, o = thick / 2 + gap + outer / 2;
  for (const [d, t, h, of, tw, th] of [[0, thick, tall, 'inner', 8.4, 3.2], [o, outer, low, 'outer', 5.4, 2.2]]) { run('n', n - d, w - d, e + d, t, h, of, tw, th); run('s', s + d, w - d, e + d, t, h, of, tw, th); run('w', w - d, n - d, s + d, t, h, of, tw, th); run('e', e + d, n - d, s + d, t, h, of, tw, th); }
  // a gate: a passage under a chamber, two broad towers to a side; and within, a stair up to the walk
  for (const g of GATES) { const ns = g.side === 'n' || g.side === 's', out = g.side === 'n' || g.side === 'w' ? -1 : 1, y = groundAt(ns ? g.at : g.u - out * 12, ns ? g.v - out * 12 : g.at), P = (p0, p1, q0, q1, y0, y1, of) => { const a = Math.min(q0 * out, q1 * out), b = Math.max(q0 * out, q1 * out); gates.push(Object.assign(ns ? span(g.at + p0, g.at + p1, g.v + a, g.v + b, y0, y1, of) : span(g.u + a, g.u + b, g.at + p0, g.at + p1, y0, y1, of), { gate: g.id, ns, out })); };
    P(-12.6, -2.6, -9, 7, y - 4, y + 15.5, 'gate'); P(2.6, 12.6, -9, 7, y - 4, y + 15.5, 'gate'); P(-2.6, 2.6, -8.2, 6.2, y + 6.2, y + 13, 'over'); P(-10.5, -2.6, 10, 16.5, y - 4, y + 11, 'gate'); P(2.6, 10.5, 10, 16.5, y - 4, y + 11, 'gate'); P(-2.6, 2.6, 10.8, 15.8, y + 5.6, y + 9.4, 'over');
    g.y = y; for (let i = 0; i < 24; i++) { const a = 13 + i * 0.62, b = a + 0.62, q0 = -thick / 2 - 1.7, q1 = -thick / 2; const A = Math.min(q0 * out, q1 * out), B = Math.max(q0 * out, q1 * out); stairs.push(ns ? span(g.at + a, g.at + b, g.v + A, g.v + B, y - 1, y + tall * (24 - i) / 24, 'stair') : span(g.u + A, g.u + B, g.at + a, g.at + b, y - 1, y + tall * (24 - i) / 24, 'stair')); } } }

// ---- the tower. Whether it stood in this year nobody has shown; that some tower stood here before the Assyrians came is as good as sure, and
// the core that was dug up under the later one measured some sixty metres. Six steps of plain brick, and a house on the top (BABYLON.md)
export const Z = (() => { const y = levelOf('ziggurat'), at = [0, -40], tiers = [[31.5, 0, 13.6], [26, 13.6, 21.4], [21.2, 21.4, 28], [16.6, 28, 34], [12.2, 34, 39.4], [7, 39.4, 45.4]]; return { y, at, tiers, top: y + 45.4 }; })();
export const ziggurat = [], flights = [];
{ const { y, at: [cu, cv], tiers } = Z; for (const [h, a, b] of tiers) ziggurat.push(boxAt(cu, cv, h, h, y + a - (a ? 1 : 3), y + b, 'tier'));
  // the great stair stands straight out to the south, and two more run along the face to meet it; above, a flight along each step's south side, by turns
  const n = 34; for (let i = 0; i < n; i++) { const v0 = cv + 31.5 + (n - 1 - i) * 0.78; flights.push(span(cu - 4, cu + 4, v0, v0 + 0.78, y - 1, y + 13.6 * (i + 1) / n, 'stair')); for (const s of [-1, 1]) { const u0 = cu + s * (31 - i * 0.79), u1 = u0 - s * 0.79; flights.push(span(Math.min(u0, u1), Math.max(u0, u1), cv + 31.5, cv + 35.5, y - 1, y + 13.6 * (i + 1) / n, 'stair')); } }
  for (let k = 1; k < 6; k++) { const [h, a, b] = tiers[k], m = Math.ceil((b - a) / 0.42), run = Math.min(0.62, (2 * h - 3) / m), s = k % 2 ? 1 : -1; for (let i = 0; i < m; i++) { const u0 = cu + s * (-run * m / 2 + i * run), u1 = u0 + s * run; flights.push(span(Math.min(u0, u1), Math.max(u0, u1), cv + h, cv + h + 2.1, y + a - 0.5, y + a + (b - a) * (i + 1) / m, 'stair')); } } }
const Q = PLACES.ziggurat, qy = levelOf('ziggurat');
/** the wall round its court, open to the south and to the east */
export const precinct = [span(Q.u - Q.hu, Q.u + Q.hu, Q.v - Q.hv, Q.v - Q.hv + 2.6, qy - 2, qy + 6.4, 'court'), span(Q.u - Q.hu, Q.u - Q.hu + 2.6, Q.v - Q.hv, Q.v + Q.hv, qy - 2, qy + 6.4, 'court'), ...[[-Q.hv, 20], [31, Q.hv]].map(([a, b]) => span(Q.u + Q.hu - 2.6, Q.u + Q.hu, Q.v + a, Q.v + b, qy - 2, qy + 6.4, 'court')), ...[[-Q.hu, -6], [6, Q.hu]].map(([a, b]) => span(Q.u + a, Q.u + b, Q.v + Q.hv - 2.6, Q.v + Q.hv, qy - 2, qy + 6.4, 'court'))];

// ---- the temples: walls round a court, a deep door in the middle of the side toward the way, a room behind for whoever it was built for
export const temples = Object.entries(PLACES).filter(([k, b]) => b.temple || k === 'esagil').map(([k, b]) => { const big = k === 'esagil', y = levelOf(k), h = big ? 13 : 7.5, t = big ? 11 : 5.2, door = big ? 2.6 : 1.5, side = k === 'esagil' || k === 't4' ? 'e' : k === 't5' ? 's' : k === 't2' ? 'w' : 's'; return { k, ...b, y, h, t, door, side, big }; });
export const holy = []; for (const T of temples) { const { u, v, hu, hv, t, door, y, h, side } = T, B = (a, b, c, d, y0, y1, of) => holy.push(Object.assign(span(u + a, u + b, v + c, v + d, y0, y1, of), { t: T.k })), ns = side === 's', far = ns ? hu : hv;
  if (ns) { B(-hu, -door, hv - t, hv, y - 2, y + h, 'temple'); B(door, hu, hv - t, hv, y - 2, y + h, 'temple'); B(-door, door, hv - t + 0.6, hv - 0.6, y + h * 0.56, y + h, 'temple'); B(-hu, hu, -hv, -hv + t, y - 2, y + h, 'temple'); B(-hu, -hu + t, -hv + t, hv - t, y - 2, y + h, 'temple'); B(hu - t, hu, -hv + t, hv - t, y - 2, y + h, 'temple'); }
  else { const s = side === 'e' ? 1 : -1, X = (a, b, c, d, ...r) => B(Math.min(s * a, s * b), Math.max(s * a, s * b), c, d, ...r); X(hu - t, hu, -hv, -door, y - 2, y + h, 'temple'); X(hu - t, hu, door, hv, y - 2, y + h, 'temple'); X(hu - t + 0.6, hu - 0.6, -door, door, y + h * 0.56, y + h, 'temple'); X(-hu, -hu + t, -hv, hv, y - 2, y + h, 'temple'); X(-hu + t, hu - t, -hv, -hv + t, y - 2, y + h, 'temple'); X(-hu + t, hu - t, hv - t, hv, y - 2, y + h, 'temple'); } void far; }
{ const c = PLACES.court, y = levelOf('court'), h = y + 6.6, t = 3; for (const b of [[-c.hu, c.hu, -c.hv, -c.hv + t], [-c.hu, c.hu, c.hv - t, c.hv], [c.hu - t, c.hu, -c.hv, -5], [c.hu - t, c.hu, 5, c.hv]]) holy.push(span(c.u + b[0], c.u + b[1], c.v + b[2], c.v + b[3], y - 2, h, 'forecourt')); }

// ---- the landings, either side of the water: steps of baked brick laid in pitch, down into it
export const landings = []; for (const s of [1, -1]) for (let i = 0; i < 9; i++) { const u0 = riverAt(145) + s * (61 + i * 1.3); landings.push(span(Math.min(u0, u0 + s * 14), Math.max(u0, u0 + s * 14), 128, 162, -3, -0.55 + i * 0.4, 'landing')); }
/** the little bridges, palm trunks laid over a canal where a way goes over it */
export const bridges = []; for (const [w, a, b] of WAYS) for (const l of CANALS) for (let i = 0; i + 1 < l.length; i++) { if (a[0] !== b[0]) continue; const u = a[0], [p, q] = [l[i], l[i + 1]], k = (u - p[0]) / (q[0] - p[0]); if (k < 0 || k > 1) continue; const v = p[1] + (q[1] - p[1]) * k; if (v < Math.min(a[1], b[1]) || v > Math.max(a[1], b[1])) continue; bridges.push(Object.assign(span(u - Math.min(w, 5), u + Math.min(w, 5), v - CANAL.half - 5.5, v + CANAL.half + 5.5, 2.2, 2.75, 'bridge'))); }
/** bricks set out to dry in the yard by the canal: [u, v, along], and those stacked */
export const drying = [], stacks = []; { const b = PLACES.brickyard, R = dice(6); for (let r = 0; r < 9; r++) for (let i = 0; i < 24; i++) if (R() < 0.85) drying.push([b.u - 70 + i * 4.6, b.v - 24 + r * 3.4]); for (let i = 0; i < 10; i++) stacks.push(boxAt(b.u + 46 + (i % 3) * 9, b.v - 20 + Math.floor(i / 3) * 12, 2.6, 1.1, 2, levelOf('brickyard') + 1 + R() * 1.1, 'stack')); }

// ---- the palms, within the walls and along the water outside: { u, v, y, h, k, turn }
export const palms = (() => { const out = [], R = dice(31); for (let v = -1900; v < 1800; v += 9.4) for (let u = -1500; u < 1500; u += 9.4) {
  const a = R(), b = R(), c = R(), d = R(), in2 = outside(u, v) < -20, r = offRiver(u, v), k = offCanal(u, v); if (!in2 && (outside(u, v) < 62 || Math.min(r, k + 90) > 230)) continue; const thick = in2 ? 0.8 * ss(0.54, 0.7, chance(u / 105 + 31, v / 105 + 17)) * ss(0.46, 0.3, lived(u, v)) : 0.7 * ss(0.55, 0.7, chance(u / 130 + 3, v / 130 + 9)); if (a > thick) continue;
  const U = u + (b - 0.5) * 3.4, V = v + (c - 0.5) * 3.4; if (offWater(U, V) < 4.5 || offWay(U, V) < 3 || inPlace(U, V, 6) || Math.abs(outside(U, V)) < 24 || GATES.some((g) => Math.hypot(U - g.u, V - g.v) < 34)) continue; out.push({ u: U, v: V, y: groundAt(U, V), h: 7 + 8 * d, k: Math.floor(b * 4), turn: c * 6.28, in: in2 }); } return out; })();
export const trunks = palms.filter((p) => p.in).map((p) => boxAt(p.u, p.v, 0.2, 0.2, p.y - 1, p.y + p.h * 0.95, 'palm'));

// ---- fires, for the night: [x, y, z, how great]
const fire = (u, v, up, k) => { const [x, z] = xz(u, v); return [x, groundAt(u, v) + up, z, k]; };
export const FIRES = [...GATES.flatMap((g) => { const ns = g.side === 'n' || g.side === 's', i = g.side === 'n' || g.side === 'w' ? 1 : -1; return [-5, 5].map((a) => (ns ? fire(g.at + a, g.v + i * 12, 1.45, 0.9) : fire(g.u + i * 12, g.at + a, 1.45, 0.9))); }), ...[-600, -450, -300, -150, 0, 110].flatMap((v) => [fire(221, v, 1.45, 0.7)]), ...[130, 160].flatMap((v) => [fire(-305, v, 1.45, 0.9), fire(-486, v, 1.45, 0.9)]), fire(-10, 112, 1.45, 0.9), fire(-10, 136, 1.45, 0.8), fire(60, 205, 1.45, 1), fire(60, 231, 1.45, 1), (() => { const [x, z] = xz(Z.at[0] - 9.3, Z.at[1] + 9.3); return [x, Z.y + 39.4 + 1.45, z, 1.2]; })(), fire(300, -470, 1.45, 0.8), ...temples.filter((t) => !t.big).map((t) => (t.side === 's' ? fire(t.u + 3.6, t.v + t.hv + 2, 1.45, 0.8) : fire(t.u + (t.side === 'e' ? 1 : -1) * (t.hu + 2), t.v + 3.6, 1.45, 0.8)))];

/** every box in a body's way */
export const solids = [...homes, ...walls, ...towers, ...gates, ...stairs, ...ziggurat, ...flights, ...precinct, ...holy, ...landings, ...bridges, ...stacks, ...trunks];
const CELL = 16, cells = new Map(), NONE = []; for (const b of solids) { const c = Math.abs(Math.cos(b.yaw)), s = Math.abs(Math.sin(b.yaw)), rx = b.hx * c + b.hz * s + 1.2, rz = b.hx * s + b.hz * c + 1.2; for (let i = Math.floor((b.x - rx) / CELL); i <= Math.floor((b.x + rx) / CELL); i++) for (let j = Math.floor((b.z - rz) / CELL); j <= Math.floor((b.z + rz) / CELL); j++) { const k = i * 4096 + j; (cells.get(k) || cells.set(k, []).get(k)).push(b); } }
export const near = (x, z) => cells.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)) || NONE;
export const inRock = (x, y, z, m = 0) => near(x, z).some((b) => y > b.y0 && y < b.y1 + m && inBoxed(b, x, z, m));
/** where a foot stands there, that comes at height `y` */
export const footAt = (u, v, y = -99) => { const [x, z] = xz(u, v); let f = groundAt(u, v); for (const b of near(x, z)) if (b.y1 > f && b.y1 < Math.max(f, y) + 0.55 && inBoxed(b, x, z)) f = b.y1; return f; };

// ---- the ways through it for those who walk there: corners, and the corners each is joined to; all of them on open streets
export const NODES = { wland: [-486, 145], king: [-760, 145], wnorth: [-760, -780], wsouth: [-760, 700], adad: [-1150, 145], eland: [-306, 145], pgate: [-4, 145], turn: [230, 145], cgate: [230, 218], court: [128, 218], sgate: [-4, 118], stair: [0, 30], marduk: [230, -250], north: [230, -545], ishtar: [230, -775], yard: [268, -522], yard2: [330, -522], shop: [560, -250], east: [1150, -250], south: [230, 330], south2: [760, 330], enlil: [760, 700], urash: [230, 700], zababa: [1150, 330] };
export const JOINS = [['wland', 'king'], ['king', 'wnorth'], ['king', 'wsouth'], ['king', 'adad'], ['eland', 'pgate'], ['pgate', 'turn'], ['turn', 'cgate'], ['cgate', 'court'], ['pgate', 'sgate'], ['sgate', 'stair'], ['turn', 'marduk'], ['marduk', 'north'], ['north', 'ishtar'], ['north', 'yard'], ['yard', 'yard2'], ['marduk', 'shop'], ['shop', 'east'], ['cgate', 'south'], ['south', 'south2'], ['south2', 'enlil'], ['south', 'urash'], ['south2', 'zababa']];
/** the corners from one to another, the shortest way, or null (the river lies between) */
export function route(a, b) { const D = { [a]: 0 }, from = {}, open = new Set([a]); while (open.size) { let c = null; for (const k of open) if (c === null || D[k] < D[c]) c = k; open.delete(c); if (c === b) { const l = [b]; while (l[0] !== a) l.unshift(from[l[0]]); return l; } for (const [p, q] of JOINS) { const n = p === c ? q : q === c ? p : null; if (!n) continue; const d = D[c] + Math.hypot(NODES[c][0] - NODES[n][0], NODES[c][1] - NODES[n][1]); if (!(D[n] <= d)) { D[n] = d; from[n] = c; open.add(n); } } } return null; }
void SHEET;
