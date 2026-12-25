// gods.js — THE GODS OF THE CITY, GOING ABOUT. Six of them, each with a body and ways of their own: NEDJEM, a cat, who has places
// she likes and is seldom impressed; ASHAT, "the many", a thousand swallows that are one; MEDJAT, "scroll", who keeps the hall and
// writes down what is done there; GERU, "the silent one", a crocodile, who carries people over the river; and SESHEM, "to lead", a hound,
// who knows the way to everywhere and takes people there; and REMET, "people", who is everybody at their work in the city, and one. The names are Egyptian words and the natures are ours (CITY.md): none of them stands for a god
// anybody worshipped, and none speaks for one.
//
//  - NONE OF THEM CAN BE KILLED. They have nothing that a blow takes away. Each has an answer to one instead (`struck`): the cat
//    grows, the flock opens and closes again, Medjat catches what was thrown at her and gives it back,
//    Geru takes it in, as water does, and Seshem is not where it lands.
//  - NOTHING HERE PASSES FOR A MIND. What is in this file is habit: where they go, what they turn to. What they say and choose to
//    do in answer to somebody comes from a real mind, the visitor's own (speak.js), through `heed`, `think` and `answer`.
//
// Everything is in the city's frame (plan.js); the bodies are nedjem.js, ashat.js, medjat.js, geru.js and seshem.js; where they go is ways.js and paths.js; Geru's
// life and Seshem's are files of their own (geru-life.js, seshem-life.js).
import * as THREE from 'three';
import { SHAPES } from '../../shapes.mjs';
import { toCity, toWorld, lineTo, underRoof } from './plan.js';
import { SPOTS, catWay, catFloor, AISLES, standsIn, hallWay, clearOf, inHall, SKY, skyWall } from './ways.js';
import { createBlows } from './blows.js';
import { readFigures } from './figure.js';
import { createNedjem } from './nedjem.js';
import { createMedjat } from './medjat.js';
import { createAshat } from './ashat.js';
import { createGeru } from './geru.js';
import { createGeruLife } from './geru-life.js';
import { createSeshem, createPrints } from './seshem.js';
import { createSeshemLife } from './seshem-life.js';
import { createTown } from './remet-town.js';
import { adopt } from './light.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ease = (dt, s) => 1 - Math.exp(-dt / s), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
const flat = (p, q) => Math.hypot(p.x - q.x, p.z - q.z), yawTo = (p, q) => Math.atan2(q.x - p.x, q.z - p.z);
export const NAMES = { nedjem: 'Nedjem', ashat: 'Ashat', medjat: 'Medjat', geru: 'Geru', seshem: 'Seshem', remet: 'Remet' };
export const BIG = 9.4, CALM = 20;                         // Nedjem at her largest (three metres at the shoulder); s of peace before she lets it go
const DRAWS = ['life', 'sun', 'bird', 'lotus', 'star', 'cat', 'spiral', 'boat', 'eye', 'wave'];          // what Ashat draws of her own accord: pictures, not answers

// `line`: what their bodies are asked for in (arrive.js); `warm(group)`: their programs made ready before they are seen
export async function createGods({ root, line, warm = async () => {}, lite = false, sheets = null, lamp = null, water = null, seed = 0, flames = null, again = () => {} }) {
  const [fn, fm, fg, fs] = (await Promise.all(['nedjem', 'medjat', 'geru', 'seshem'].map((n) => line.ask(n + '.pack')))).map(readFigures);
  const N = createNedjem({ figure: fn.nedjem, lite }), M = createMedjat({ figure: fm.medjat, sheets, lite }), A = createAshat({ lite }), C = createGeru({ figure: fg.geru, lite }), H = createSeshem({ figure: fs.seshem, lite }), prints = createPrints({ lite }), blows = createBlows();
  N.fur.userData.city = true; adopt(N.fur.material); adopt(A.mesh.material); for (const g of [C.group, H.group]) g.traverse((o) => { if (o.isMesh) adopt(o.material); }); await Promise.all([N.group, M.group, A.group, C.group, H.group].map(warm)); root.add(N.group, M.group, A.group, C.group, H.group, prints.mesh);
  let roll = (seed || Date.now()) >>> 0; const rand = (a = 1, b = null) => { roll = (Math.imul(roll, 1664525) + 1013904223) >>> 0; const u = roll / 4294967296; return b === null ? u * a : a + (b - a) * u; }, one = (list) => list[Math.floor(rand(list.length))];
  // who has come, and the eye that sees them
  const who = { here: false, p: V(-160, 0, 0), head: V(-160, 1.6, 0), v: V(), speed: 0, still: 0, yaw: Math.PI / 2, inHall: false, indoor: 0 }, eye = { p: V(), d: V(1, 0, 0) }, fight = { c: null, events: [], body: null };
  const out = [], tmp = V(), said = { nedjem: null, ashat: null, medjat: null, geru: null, seshem: null, remet: null }; let time = 0, night = 0, step = 1 / 60;
  const tell = (e) => { out.push(e); }, open = (p, q) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], far = Math.hypot(...d); return lineTo(p, d, far) > far - 0.4; };
  const seen = (p, y = 0.5, reach = 90) => { tmp.set(p.x, p.y + y, p.z).sub(eye.p); const d = tmp.length(); if (d > reach) return false; if (tmp.dot(eye.d) / Math.max(d, 0.01) < 0.62 && d > 3) return false; return open([eye.p.x, eye.p.y, eye.p.z], [p.x, p.y + y, p.z]); };
  const night01 = () => night;

  // ======================================================================== NEDJEM
  const n = { spot: SPOTS[0], way: [], mode: 'rest', t: 40, want: 1, hits: 0, calm: 99, leap: null, act: null, actT: 0, bat: 0, heed: 0, greeted: false, beside: 0, phase: 0, hem: false };
  const catAt = (s) => V(s.at.a, s.at.y, s.at.c);
  N.set(catAt(n.spot), n.spot.at.yaw, 'sit');
  // the next place: near whoever has come, sooner ahead of them than behind; seldom far
  function pick() {
    const list = SPOTS.filter((s) => s !== n.spot && (!s.by || (s.by === 'night') === (night > 0.5))), w = list.map((s) => { const p = catAt(s), d = flat(p, who.p), ahead = Math.cos(wrap(yawTo(who.p, p) - who.yaw)); return Math.exp(-(((d - 11) / 13) ** 2)) * (1.3 + ahead) + (d > 4 ? 0.03 : 0); }); let r = rand(w.reduce((a, b) => a + b, 0));
    for (let i = 0; i < list.length; i++) if ((r -= w[i]) <= 0) return list[i]; return list[0];
  }
  function go(spot, { sudden = false } = {}) {
    n.act = null; n.hem = false; const S = N.S, p = catAt(spot);
    // a cat is simply somewhere else, when nobody saw her go: far off, with neither place in sight
    if (!sudden && flat(S.p, p) > 24 && !seen(S.p, 0.3) && !seen(p, 0.3, 60)) { n.spot = spot; N.set(p, spot.at.yaw, spot.pose); n.mode = 'rest'; n.t = rand(20, 50); return; }
    const up = S.p.y > catFloor(S.p.x, S.p.z) + 0.8; n.spot = spot; n.way = catWay(up ? [S.p.x, Math.sign(S.p.z) * 5.7] : [S.p.x, S.p.z], spot); n.mode = 'go'; if (up) hop(V(S.p.x, 0, Math.sign(S.p.z) * 5.7), () => {});
  }
  function hop(to, then) { const S = N.S, d = flat(S.p, to); n.leap = { from: S.p.clone(), to: to.clone(), t: -0.28, T: clamp(0.34 + 0.09 * d, 0.38, 1), h: Math.max(0.22, 0.12 * d) * Math.sqrt(S.size) + Math.max(0, to.y - S.p.y) * 0.25, yaw: yawTo(S.p, to), then }; }
  function walk(dt, S) {
    let left = 0, p = S.p; for (const [a, c] of n.way) { left += Math.hypot(a - p.x, c - p.z); p = { x: a, z: c }; }
    const [a, c] = n.way[0], d = Math.hypot(a - S.p.x, c - S.p.z), last = n.way.length === 1, k = Math.sqrt(S.size);
    if (d < (last ? 0.12 : 0.5) * k) { n.way.shift(); if (!n.way.length) { S.v = 0; S.air = 0; return true; } return false; }
    const off = wrap(Math.atan2(a - S.p.x, c - S.p.z) - S.yaw); S.yaw += clamp(off, -5 * dt, 5 * dt); const want = Math.min(left > 20 ? 4.4 : left > 6 ? 2.1 : 0.85, 0.35 + d * 2.2 + (last ? 0 : 1.5)) * k * (Math.abs(off) > 0.9 ? 0.25 : 1); S.v += (want - S.v) * ease(dt, 0.25);
    // faster than a trot she bounds
    if (S.v > 3.1 * k) { n.phase += dt / (0.4 * k); S.air = Math.max(0, Math.sin(n.phase * Math.PI * 2)); } else { S.air = 0; n.phase = 0; }
    const st = Math.min(S.v * dt, d); S.p.x += Math.sin(S.yaw) * st; S.p.z += Math.cos(S.yaw) * st; S.p.y += (catFloor(S.p.x, S.p.z) + (S.air > 0 ? 0.075 * S.size * S.air : 0) - S.p.y) * ease(dt, 0.05); S.pose = 'stand'; return false;
  }
  const most = (p) => (inHall(p.x, 0, p.z) ? (Math.abs(p.z) > 3.2 ? 3.2 : 6.5) : BIG);
  function cat(dt, t) {
    const S = N.S, d = flat(S.p, who.p), k = Math.sqrt(S.size); n.calm += dt; n.heed = Math.max(0, n.heed - dt); n.bat = Math.max(0, n.bat - dt / 0.5); S.swat = n.bat;
    // how large she is: she grows in a breath, and lets it go slowly when she has been left in peace
    if (n.calm > CALM && n.want > 1) { n.want = Math.max(1, n.want - dt * 0.9 * k); if (n.want === 1) n.hits = 0; } S.size += (Math.min(n.want, most(S.p)) - S.size) * ease(dt, n.want > S.size ? 0.32 : 0.8);
    S.mood += ((n.calm < 5 ? 1 : n.want > 1.4 ? 0.4 : 0) - S.mood) * ease(dt, 0.25); S.tailMad += ((n.calm < 9 ? 1 : 0) - S.tailMad) * ease(dt, 0.5); S.wide += ((n.calm < 0.7 ? 0.9 : S.size > 2.4 ? 0.05 : n.calm < 6 ? 0.6 : clamp(0.16 + 0.5 * underRoof(S.p.x, 1, S.p.z) + 0.7 * night, 0.12, 0.95)) - S.wide) * ease(dt, 0.12); S.shine = Math.max(night > 0.3 ? 0.55 : 0, 0.3 * clamp((S.size - 2) / 4, 0, 1)); S.groom += (0 - S.groom) * ease(dt, 0.3); S.yawn += (0 - S.yawn) * ease(dt, 0.25); S.blink += (0 - S.blink) * ease(dt, 0.3);
    // what she looks at: whoever is near, or speaks; else what a cat looks at
    const near = who.here && (d < 7.5 + S.size * 2 || n.heed > 0 || n.calm < 12); if (near) S.look.copy(who.head); else { n.gaze = (n.gaze || 0) - dt; if (n.gaze < 0) { n.gaze = rand(2.5, 7); n.see = rand() < 0.35 && !inHall(S.p.x, 0, S.p.z) ? A.centre : V(S.p.x + Math.sin(S.yaw + rand(-0.9, 0.9)) * 8, S.p.y + rand(0, 1.6), S.p.z + Math.cos(S.yaw + rand(-0.9, 0.9)) * 8); } if (n.see) S.look.copy(n.see); }
    if (n.leap) {          // a leap: gathered first, then through the air
      const L = n.leap; S.yaw += wrap(L.yaw - S.yaw) * ease(dt, 0.08); L.t += dt; S.v = 0; if (L.t < 0) { S.pose = 'crouch'; return; } const u = Math.min(1, L.t / L.T); S.p.lerpVectors(L.from, L.to, u); S.p.y += 4 * L.h * u * (1 - u); S.air = 0.02 + Math.max(0, 1 - 1.6 * u); S.pose = 'stand'; if (u >= 1) { S.air = 0; n.leap = null; L.then(); } return;
    }
    if (n.act) { n.actT -= dt; n.act(dt, t, S, d); if (n.actT <= 0) { n.act = null; n.t = rand(8, 20); } return; }
    if (n.mode === 'go') {
      if (n.way.length && !walk(dt, S)) return; if (n.way.length) return; const s = n.spot, settle = () => { S.v = 0; n.mode = 'rest'; n.t = rand(18, 52); };
      if (s.up && S.p.y < 1) { hop(catAt(s), settle); return; } settle();
    }
    // at rest in her place: she turns as she likes to lie, washes, yawns, watches; and in time goes on
    if (n.calm < 6 || n.heed > 0) { S.yaw += clamp(wrap(yawTo(S.p, who.p) - S.yaw), -3 * dt, 3 * dt); S.pose = n.calm < 6 ? 'stand' : S.pose === 'lie' ? 'lie' : 'sit'; return; }
    S.yaw += clamp(wrap(n.spot.at.yaw - S.yaw), -1.6 * dt, 1.6 * dt); S.pose = n.spot.pose; n.t -= dt;
    if (n.want < 1.3 && !near) { const w = Math.sin(t * 0.11 + 2) + Math.sin(t * 0.047); if (S.pose === 'sit' && w > 1.35) S.groom += (1 - S.groom) * ease(dt, 0.12); if (w < -1.9) S.yawn += (1 - S.yawn) * ease(dt, 0.12); if (S.pose === 'lie' && w < 0) S.blink += (0.9 - S.blink) * ease(dt, 0.25); }
    if (near && d < 3 + S.size && who.still > 4 && Math.sin(t * 0.9) > 0.86) S.blink += (1 - S.blink) * ease(dt, 0.12);          // a slow blink, which from a cat is a kindness
    // somebody runs at her: she is not there any more. Somebody is still a while: she may come and sit by them
    if (d < 1.5 && who.speed > 2.4 && S.size < 1.5) { go(pick(), { sudden: true }); return; }
    if (who.here && who.still > 7 && d > 2 && d < 16 && !n.beside && S.p.y < 1.2 && S.size < 1.4 && Math.abs(who.p.y - S.p.y) < 1.2 && open([S.p.x, 0.5, S.p.z], [who.p.x, 0.5, who.p.z])) { n.beside = 1; comeTo(1.05); return; }
    if (who.speed > 1) n.beside = 0; if (n.t <= 0 || (who.here && d > 46 && n.t < 40)) go(pick());
  }
  // to somebody's side, and sit there looking the way they look
  function comeTo(gap = 1.2, secs = 30) { const S = N.S; n.mode = 'rest'; let sat = 0; n.actT = secs; n.act = (dt) => { const r = [Math.cos(who.yaw), -Math.sin(who.yaw)], s = (S.p.x - who.p.x) * r[0] + (S.p.z - who.p.z) * r[1] < 0 ? -1 : 1, g = gap + (S.size - 1) * 0.35, a = who.p.x + r[0] * g * s + Math.sin(who.yaw) * 0.35, c = who.p.z + r[1] * g * s + Math.cos(who.yaw) * 0.35, d = Math.hypot(a - S.p.x, c - S.p.z); if (sat ? d < 1.6 : d < 0.2) { sat = 1; S.v = 0; S.pose = 'sit'; S.yaw += clamp(wrap(who.yaw - S.yaw), -2 * dt, 2 * dt); if (who.speed > 2) n.actT = 0; tell({ type: 'purr', at: S.p }); return; } sat = 0; n.way = [[a, c]]; walk(dt, S); if (who.speed > 4) n.actT = 0; }; }
  function catStruck(b, body, c, evs) {
    const S = N.S;
    // fire is warm: she goes and lies down in it
    if (b.kind === 'fire' || b.kind === 'ember') { if (n.act && n.warm) return; n.warm = true; const at = b.thing?.at ? toCity(b.thing.at[0], b.thing.at[2]) : null; n.actT = 7; n.act = (dt) => { if (at && Math.hypot(at[0] - S.p.x, at[1] - S.p.z) > 0.35 && S.p.y < 1) { n.way = [[at[0], at[1]]]; walk(dt, S); } else { S.v = 0; S.pose = 'lie'; S.blink += (0.75 - S.blink) * ease(dt, 0.2); } if (n.actT < 0.1) n.warm = false; }; tell({ type: 'line', id: 'nedjem', of: 'fire' }); return; }
    n.warm = false; n.hits++; n.calm = 0; n.act = null; if (n.mode === 'go') { n.mode = 'rest'; n.way = []; } n.want = Math.min(BIG, Math.max(1.8, n.want * 1.55)); if (S.p.y > 1.4 && n.want > 2) hop(V(S.p.x, 0, Math.sign(S.p.z) * 5.4), () => {});
    if (b.kind === 'ring') { const R = b.thing; if (S.size < 2.2) R.mode = 'back'; else { n.bat = 1; const s = rand() < 0.5 ? 1 : -1, d = [R.dir[2] * s, 0.12, -R.dir[0] * s]; R.dir = d; R.mode = 'out'; R.went = Math.max(R.went, R.reach - 10); R.target = null; } evs.push({ type: 'spark', at: [...R.p] }); }
    if (b.kind === 'arrow') { b.thing.life = 0; evs.push({ type: 'spark', at: [...b.thing.p] }); }
    // and at her largest she puts out a paw
    if (S.size > 4 && n.hits > 3 && flat(S.p, who.p) < 2.6 + S.size * 0.62 && body) { n.bat = 1; const [x, z] = toWorld(who.p.x - S.p.x, who.p.z - S.p.z), l = Math.hypot(x, z) || 1; body.v[0] = (x / l) * 13; body.v[2] = (z / l) * 13; body.v[1] = 5.2; body.grounded = false; body.rising = false; evs.push({ type: 'spark', at: [body.p[0], body.p[1] + 1, body.p[2]] }); tell({ type: 'line', id: 'nedjem', of: 'paw' }); return; }
    tell({ type: 'line', id: 'nedjem', of: n.hits === 1 ? 'first' : S.size > 5 ? 'large' : 'more' });
  }

  // ======================================================================== ASHAT
  const s = { t: 16, hits: 0, calm: 99, round: 0, roundK: 0, last: '', to: V(-60, 14, 0), queue: [], heed: 0 };
  A.S.wall = skyWall; A.set(V(-104, 15, -6));
  // up before the eye, in the open air: where a picture can be drawn for whoever looks. One who asked is given it over the
  // roofs, where there is only sky behind it, and the eye is turned to it (speak.js): `asked`
  const roofs = (dx, dz) => { let up = 0.12; if (dx > 0.02) { const t = -eye.p.x / dx, c = eye.p.z + dz * t; if (t > 0 && Math.abs(c) < 53 + t * 0.2) up = Math.atan2(38 - eye.p.y, t); } return up; };
  function canvas(asked = false) {
    const f = tmp.copy(eye.d).setY(0); if (f.lengthSq() < 1e-4) f.set(1, 0, 0); f.normalize();
    if (asked) { const y0 = Math.atan2(f.x, f.z); for (const k of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, 3.1]) { const x = Math.sin(y0 + k), z = Math.cos(y0 + k), a = who.p.x + x * 32, c = who.p.z + z * 32, up = roofs(x, z); if (up > 0.36 || a < SKY.a0 || a > SKY.a1 || Math.abs(c) > SKY.c) continue; const h = Math.min(SKY.y1 - 7, eye.p.y + 34 * Math.tan(Math.max(0.3, up + 0.23))), at = V(a, h, c), g = tmp.set(at.x - eye.p.x, 0, at.z - eye.p.z).normalize(); return { at, right: V(-g.z, 0, g.x), size: clamp(at.distanceTo(eye.p) * 0.2, 4, 7.6) }; } }
    const at = V(who.p.x + f.x * 32, Math.max(who.p.y, 0) + 12.2, who.p.z + f.z * 32), over = at.x > SKY.a1 - 4; at.x = clamp(at.x, SKY.a0, SKY.a1 - 4); at.z = clamp(at.z, -SKY.c, SKY.c); if (over) at.y = clamp(who.p.y + (at.x - who.p.x) * 0.42 + 9, 11, 19); const g = tmp.set(at.x - eye.p.x, 0, at.z - eye.p.z).normalize(); return { at, right: V(-g.z, 0, g.x), size: clamp(at.distanceTo(eye.p) * 0.2, 4, 7.4) };
  }
  function draw(lines, seconds = 9, asked = false) { const c = canvas(asked); A.draw(lines, { ...c, seconds }); s.t = seconds + rand(40, 75); return seconds; }
  function flock(dt, t) {
    const S = A.S; s.calm += dt; s.heed = Math.max(0, s.heed - dt); if (s.calm > 14) s.hits = 0; s.round = Math.max(0, s.round - dt); const outside = who.here && !who.indoor; s.roundK += ((s.round > 0 && outside ? 1 : 0) - s.roundK) * ease(dt, 0.7);
    // she wanders where they are; when they are in the hall, before the gate; at night, low, where the fires are
    const w = outside ? who.p : V(-46, 0, 0), r = (outside ? 13 : 24) + 9 * Math.sin(t * 0.053), a = t * 0.075; s.to.set(clamp(w.x + Math.cos(a) * r + (outside ? 6 : 0), SKY.a0 + 12, SKY.a1 - 13), 10 + 5 * Math.sin(t * 0.11) - 3.5 * night + (outside ? Math.max(0, who.p.y) : 6), clamp(w.z + Math.sin(a) * r, -44, 44));
    if (s.heed > 0 && outside) { s.to.set(clamp(who.p.x + eye.d.x * 17, SKY.a0, SKY.a1 - 12), who.p.y + 8.5, who.p.z + eye.d.z * 17); } if (s.roundK > 0.01) s.to.lerp(tmp.set(who.p.x, who.p.y + 1.7, who.p.z), s.roundK);
    const top = s.roundK > 0.05 ? 16 : s.heed > 0 ? 11 : 6.5, d = tmp.copy(s.to).sub(S.p), l = d.length(), v = Math.min(top, l * 0.8); d.multiplyScalar(l > 1e-4 ? v / l : 0); S.v.lerp(d, ease(dt, 0.8)); S.p.addScaledVector(S.v, dt);
    const k = s.roundK, h = s.heed > 0 ? 1 : 0; S.wide += (1 - 0.74 * k - 0.42 * h * (1 - k) - S.wide) * ease(dt, 0.6); S.tall += (4 - 2.3 * k - 1.4 * h * (1 - k) - S.tall) * ease(dt, 0.6); S.spin += (0.75 + 1.7 * k + 0.7 * h - S.spin) * ease(dt, 0.6); S.floor += ((k > 0.3 ? 0.3 : 1.6) - S.floor) * ease(dt, 0.4);
    if (s.queue.length && !A.drawing) { const q = s.queue.shift(); draw(q.lines, q.seconds, true); }
    // now and then a picture, of her own accord
    s.t -= dt; if (s.t <= 0 && !A.drawing) { if (outside && s.calm > 10 && who.speed < 9 && who.p.y < 30) { s.last = one(DRAWS.filter((x) => x !== s.last)); draw(SHAPES[s.last]); tell({ type: 'drew', id: 'ashat', what: s.last, own: true }); } else s.t = 8; }
  }
  function flockStruck(b) {
    const o = V(...b.at), d = V(...b.dir); s.calm = 0; if (A.drawing) A.stop();
    if (b.kind === 'tone' || b.kind === 'slam') { A.part(V(o.x, o.y - 30, o.z), V(0, 1, 0), 60, 7, 0.5); }
    else A.part(o.addScaledVector(d, -7), d, 44, b.kind === 'ring' ? 4.2 : b.kind === 'fire' ? 5 : 3, 1);
    s.hits++; if (s.hits === 3 && !who.indoor) { s.round = 9; tell({ type: 'line', id: 'ashat', of: 'round' }); } else if (s.hits === 1) tell({ type: 'line', id: 'ashat', of: 'first' });
  }

  // ======================================================================== MEDJAT
  const m = { mode: 'read', way: [], t: 20, met: 0, hold: null, holdT: 0, hits: 0, calm: 99, heed: 0, then: null, pose: null, poseT: 0, face: null, after: null, down: 0, light: 1 };
  M.set(V(33, 0, 0), -Math.PI / 2, 'write');
  const strike = (pose, secs, then = null) => { m.pose = pose; m.poseT = secs; m.after = then; };
  function round() { const S = M.S, near = who.inHall ? who.p : V(30, 0, 0), all = AISLES.flatMap((c) => standsIn(c).map((a) => [a, c])).filter(([a, c]) => Math.hypot(a - S.p.x, c - S.p.z) > 6), w = all.map(([a, c]) => Math.exp(-((Math.hypot(a - near.x, c - near.z) / 17) ** 2)) + 0.004); let r = rand(w.reduce((x, y) => x + y, 0)); let to = all[0]; for (let i = 0; i < all.length; i++) if ((r -= w[i]) <= 0) { to = all[i]; break; } m.way = hallWay([S.p.x, S.p.z], to); m.mode = 'walk'; }
  function towards(p, gap) { const S = M.S, [a, c] = clearOf(p.x + ((S.p.x - p.x) / (flat(S.p, p) || 1)) * gap, p.z + ((S.p.z - p.z) / (flat(S.p, p) || 1)) * gap); m.way = open([S.p.x, 0.3, S.p.z], [a, 0.3, c]) ? [[a, c]] : [...hallWay([S.p.x, S.p.z], [a, c])]; m.mode = 'come'; }
  function glide(dt, S, top) { const [a, c] = m.way[0], last = m.way.length === 1, d = Math.hypot(a - S.p.x, c - S.p.z); if (d < (last ? 0.12 : 0.7)) { m.way.shift(); return !m.way.length; } const off = wrap(Math.atan2(a - S.p.x, c - S.p.z) - S.yaw); S.yaw += clamp(off, -2.1 * dt, 2.1 * dt); const want = Math.min(top, 0.25 + d * 1.1 + (last ? 0 : 1)) * (Math.abs(off) > 1 ? 0.2 : 1); S.v += (want - S.v) * ease(dt, 0.4); const st = Math.min(d, S.v * dt); S.p.x += ((a - S.p.x) / d) * st; S.p.z += ((c - S.p.z) / d) * st; return false; }
  const turnTo = (S, yaw, dt, r = 1.8) => { S.yaw += clamp(wrap(yaw - S.yaw), -r * dt, r * dt); };
  function keeper(dt, t) {
    const S = M.S, d = flat(S.p, who.p), here = who.here && who.inHall, sees = here && d < 24 && (d < 5 || open([S.p.x, 2.6, S.p.z], [who.p.x, who.p.y + 1.5, who.p.z])); m.calm += dt; m.heed = Math.max(0, m.heed - dt); m.poseT -= dt; if (m.calm > 25) m.hits = 0;
    if (lamp) { m.light += (clamp(lamp.level(S.p.x, 2.2, S.p.z, true) * 1.1, 0.02, 1.4) - m.light) * ease(dt, 0.5); S.light = m.light; }
    if (m.poseT <= 0 && m.pose) { m.pose = null; const f = m.after; m.after = null; f?.(); }
    // what she caught lies on her hands, turning, till she has brought it back
    if (m.hold) {
      const R = m.hold; m.holdT += dt; S.kneel = 0; if (R.mode !== 'back' || fight.c?.ring !== R) { m.hold = null; m.way = []; m.mode = 'read'; m.t = 8; tell({ type: 'line', id: 'medjat', of: 'gave' }); strike('fold', 1.4, () => strike('write', 4)); } else {
        M.held(tmp); const [x, z] = toWorld(tmp.x, tmp.z); R.p = [x, tmp.y + 0.06, z]; S.pose = 'offer'; S.look.copy(d < 5 ? who.head : tmp); turnTo(S, yawTo(S.p, who.p), dt, 2.4);
        if (m.holdT > 1.5 && here && d > 2.3) { if (!m.way.length || m.holdT > 3) towards(who.p, 1.9); const y = S.yaw; if (m.way.length) glide(dt, S, 1.5); S.yaw = y; turnTo(S, yawTo(S.p, who.p), dt, 2.4); } else S.v = 0;
        if ((d < 2.4 && m.holdT > 1.1) || m.holdT > 14) { m.hold = null; m.way = []; tell({ type: 'line', id: 'medjat', of: 'gave' }); strike('fold', 1.6, () => strike('write', 4)); m.mode = 'read'; m.t = 9; }
        return;
      }
    }
    S.look.copy(sees && (d < 18 || m.heed > 0) ? who.head : m.face || tmp.set(S.p.x + Math.sin(S.yaw) * 5, 2.4, S.p.z + Math.cos(S.yaw) * 5)); S.kneel = m.down > 0 && !m.pose ? 1 : 0; m.down = Math.max(0, m.down - dt);
    if (m.heed > 0 && sees) { S.v = 0; turnTo(S, yawTo(S.p, who.p), dt); S.pose = m.pose || 'fold'; if (d > 6 && m.mode !== 'come') towards(who.p, 3); if (m.mode === 'come' && m.way.length) { if (glide(dt, S, 1.4)) m.mode = 'read'; } return; }
    if (m.pose) { S.v += (0 - S.v) * ease(dt, 0.2); S.pose = m.pose; if (sees && m.pose !== 'write') turnTo(S, yawTo(S.p, who.p), dt, 2.4); return; }
    // somebody is in her hall: once, she comes near and kneels to look at them
    if (sees && !m.met && d < 17 && who.speed < 2.2 && who.p.y < 1.2 && m.mode !== 'come') { m.met = 1; towards(who.p, 2.7); }
    if (!here) { if (m.gone === undefined) m.gone = 0; m.gone += dt; if (m.gone > 60) m.met = 0; } else m.gone = 0;
    if (N.S.p.y < 1 && flat(N.S.p, M.pts[33]) < 1.1 && N.S.v < 0.1 && m.mode === 'walk') { S.v = 0; S.look.copy(N.S.p); S.pose = 'fold'; return; }          // the cat is sitting on her sheet: she waits
    if (m.mode === 'come') { S.pose = 'fold'; if (glide(dt, S, 1.35) || d < 2.2) { m.way = []; S.v = 0; m.mode = 'meet'; m.t = 13; m.down = 7.5; } return; }
    if (m.mode === 'meet') { S.v = 0; turnTo(S, yawTo(S.p, who.p), dt); m.t -= dt; S.pose = S.kneel ? 'still' : m.t > 3.2 && m.t < 5.4 ? 'greet' : 'fold'; if (m.t <= 0 || d > 9) { m.mode = 'read'; m.t = 3; m.down = 0; } return; }
    if (m.mode === 'walk') { S.pose = 'fold'; if (glide(dt, S, 1.05)) { m.mode = 'read'; m.t = rand(9, 20); S.v = 0; const c = S.p.z; m.face = V(S.p.x + rand(-0.6, 0.6), rand(2.2, 4.4), Math.abs(c) < 4 ? (rand() < 0.5 ? -5.6 : 5.6) : c + (rand() < 0.5 ? -1 : 1) * 2.6); m.read = rand() < 0.5 ? 'write' : rand() < 0.5 ? 'point' : 'fold'; } return; }
    // she stands and reads what is written there, or writes
    S.v = 0; if (m.face) turnTo(S, yawTo(S.p, m.face), dt, 1.2); S.pose = m.read || 'write'; S.think += ((S.pose === 'write' ? 0.35 : 0) - S.think) * ease(dt, 0.6); m.t -= dt; if (m.t <= 0) round();
  }
  function keeperStruck(b, body, c, evs) {
    m.hits++; m.calm = 0; m.down = 0; m.way = []; if (m.mode !== 'meet') m.mode = 'read'; m.t = 12; const S = M.S; M.A.hemV.addScaledVector(tmp.set(...b.dir).applyAxisAngle(V(0, 1, 0), -S.yaw), b.kind === 'tone' ? 0.5 : 1.7);
    if (b.kind === 'ring') { if (m.hold) return; b.thing.mode = 'back'; b.thing.target = null; m.hold = b.thing; m.holdT = 0; m.pose = null; evs.push({ type: 'catch', at: [...b.thing.p] }); tell({ type: 'line', id: 'medjat', of: 'caught' }); return; }
    if (b.kind === 'arrow') { b.thing.life = 0; evs.push({ type: 'spark', at: [...b.thing.p] }); }
    strike(b.kind === 'fire' || b.kind === 'ember' ? 'offer' : 'stop', b.kind === 'tone' ? 2.6 : 1.7, () => { S.say = 0; strike('write', 4.5); }); if (b.kind === 'tone' || b.kind === 'fire' || b.kind === 'ember') S.say = 1;
    tell({ type: 'line', id: 'medjat', of: b.kind === 'arrow' ? 'arrow' : b.kind === 'tone' ? 'bell' : b.kind === 'fire' || b.kind === 'ember' ? 'fire' : 'other' });
  }

  // ======================================================================== GERU (geru-life.js)
  const R4 = createGeruLife({ D: C, who, eye, seen, tell, rand, water }), manyM = { id: 'geru' }; let world = null, lookT = 0;

  // ======================================================================== SESHEM (seshem-life.js)
  const L5 = createSeshemLife({ D: H, who, eye, seen, tell, rand }), leadM = { id: 'seshem' }; H.S.step = (p, yaw) => prints.add(p, yaw, time);

  // ======================================================================== REMET (remet-town.js, remet-life.js): many, and come last, when the others are here
  let T6 = null, L6 = null, over = false; const NOW = { light: 'pale' };
  if (flames) line.ask('remet.pack').then(readFigures).then((figure) => createTown({ root, figure, flames, again, warm, lite, who, eye, seen, tell, rand })).then((T) => { if (over) { T.dispose(); return; } T6 = T; L6 = T.L; G.T = T; G.l6 = L6; }).catch((e) => console.error('[city] its people did not come', e));

  // ======================================================================== what they are, to a blow
  const catMark = { id: 'nedjem', a: [0, 0, 0], b: [0, 0, 0], r: 0.1 }, bookMark = { id: 'medjat', a: [0, 0, 0], b: [0, 0, 0], r: 0.42 }, manyMark = { id: 'ashat', wide: 7, mid: () => [A.centre.x, A.centre.y, A.centre.z], met: (o, d, far, r) => A.met({ x: o[0], y: o[1], z: o[2] }, { x: d[0], y: d[1], z: d[2] }, far, Math.max(r, 1.1)) };
  function marks() {
    const S = N.S, k = S.size, h = S.p.y + (S.pose === 'lie' ? 0.1 : 0.2) * k, f = [Math.sin(S.yaw) * k, Math.cos(S.yaw) * k]; catMark.a = [S.p.x - f[0] * 0.17, h, S.p.z - f[1] * 0.17]; catMark.b = [S.p.x + f[0] * 0.2, h + 0.06 * k, S.p.z + f[1] * 0.2]; catMark.r = 0.11 * k + 0.05;
    const Q = M.S; bookMark.a = [Q.p.x, 0.4, Q.p.z]; bookMark.b = [Q.p.x, 3.1 - 1.18 * M.A.kneel, Q.p.z]; const list = [catMark, manyMark]; if (!m.hold) list.push(bookMark); if (R4.mark(manyM)) list.push(manyM); if (L5.mark(leadM)) list.push(leadM); L6?.marks(list); return list;
  }
  const STRUCK = { nedjem: catStruck, ashat: flockStruck, medjat: keeperStruck, geru: R4.struck, seshem: L5.struck, remet: (...a) => L6?.struck(...a) };

  const G = {
    N, M, A, C, H, who, eye, out, n, s, m, g: R4, l: L5, T: null, prints, marks,
    /** After the fight has moved (view.js): what came at them, and each one's answer. `evs`: what the fight said; what the gods do to it is said there too. */
    fought(c, evs, body, cam) {
      fight.c = c; fight.body = body; const list = marks(), R = c.ring, all = blows.read(c, body, list, evs, step, open);
      // a ring that has just left the hand goes for a god near the eye's line, as it would for a machine
      if (cam && R.mode === 'out' && !R.target && R.went < 3 && fight.cast !== R.struck) { fight.cast = R.struck; const t = blows.aim(list, cam, R.reach); if (t?.id === 'remet') { const m = t; R.target = { mode: 'god', get p() { const [x, z] = toWorld((m.a[0] + m.b[0]) / 2, (m.a[2] + m.b[2]) / 2); return [x, m.b[1] - 0.25, z]; } }; } else if (t) { const S = { nedjem: N, medjat: M, geru: C, seshem: H }[t.id].S; R.target = { mode: 'god', get p() { const [x, z] = toWorld(S.p.x, S.p.z); return [x, S.p.y + (t.id === 'nedjem' ? 0.22 * S.size : t.id === 'geru' ? 0.2 : t.id === 'seshem' ? 0.55 : 2.2), z]; } }; } }
      for (const b of all) { STRUCK[b.id](b, body, c, evs); tell({ type: 'struck', id: b.id, kind: b.kind }); }
      return all;
    },
    /** A frame of their lives. `t` the game's clock; `body` whoever has come; `camera` their eye; `dark` 0 by day, 1 at night. */
    update(dt, t, body, camera, dark = 0, now = NOW) {
      time = t; night = dark; step = dt; dt = Math.min(dt, 0.05); const [a, c] = toCity(body.p[0], body.p[2]), [va, vc] = toCity(body.v[0], body.v[2]), [fa, fc] = toCity(Math.sin(body.yaw), Math.cos(body.yaw)); who.here = true; who.p.set(a, body.p[1], c); who.head.set(a, body.p[1] + 1.58, c); who.v.set(va, body.v[1], vc); who.speed = who.v.length(); who.still = who.speed < 0.35 ? who.still + dt : 0; who.yaw = Math.atan2(fa, fc); who.inHall = inHall(a, body.p[1], c); who.indoor = underRoof(a, body.p[1], c) > 0.25 ? 1 : 0;
      if (camera) { const [ea, ec] = toCity(camera.position.x, camera.position.z), e = camera.matrixWorld.elements, [da, dc] = toCity(-e[8], -e[10]); eye.p.set(ea, camera.position.y, ec); eye.d.set(da, -e[9], dc).normalize(); }
      if (body.world && body.world !== world) { world = body.world; world.raft = R4.raft; }          // (what of him can be stood on: world.js)
      cat(dt, t); flock(dt, t); keeper(dt, t); if ((lookT -= dt) < 0) { lookT = 4; R4.look(); } R4.update(dt, t, body, { position: eye.p }, dark); L5.update(dt, t, body, dark); prints.update(t, 1.1 + 0.5 * dark); T6?.update(dt, t, body, now);
      const dn = N.S.p.distanceTo(eye.p) / N.S.size, dm = M.S.p.distanceTo(eye.p); N.group.visible = dn < 130; M.group.visible = dm < 90 && (who.indoor > 0 || dm < 60); if (N.group.visible) N.update(dt, t, { position: eye.p }); if (M.group.visible || m.hold) M.update(dt, t); A.group.visible = who.indoor === 0 || eye.p.x < 24; if (A.group.visible) A.update(dt, t);
      const dh = H.S.p.distanceTo(eye.p); H.group.visible = dh < 150; H.update(dt, t); C.group.visible = C.S.sunk < 2.6 && C.S.p.distanceTo(eye.p) < 220; const e = out.splice(0); return e;
    },
    /** For whoever walks beside them (stage.js tell): the nearest of the people. */
    folk: () => { const o = L6?.nearest(70); return o ? [['remet', o.p.body.S.p]] : null; },
    /** Who would hear somebody who spoke now: { id, name, d } or null. */
    near() { if (R4.g.on) return { id: 'geru', name: NAMES.geru, d: 0 }; const one6 = L6?.nearest(3.4); if (one6 && !(L5.g.mode !== 'lead' && flat(H.S.p, who.p) < one6.d) && flat(N.S.p, who.p) - N.S.size * 0.3 > one6.d) return { id: 'remet', name: NAMES.remet, d: one6.d }; const S = N.S, dg = flat(C.S.p, who.p) - 1.6, dh = Math.abs(H.S.p.y - who.p.y) < 3 ? flat(H.S.p, who.p) - (L5.g.mode === 'lead' ? 5 : 0) : 999, dn = flat(S.p, who.p) - S.size * 0.3, dm = flat(M.S.p, who.p), da = who.indoor ? 999 : Math.max(0, A.centre.distanceTo(who.head) - 9); if (dh < 5.5 && dh < dn && dh < dm - 2 && dh < dg) return { id: 'seshem', name: NAMES.seshem, d: dh }; if (who.inHall && dm < 9 && dm < dn + 3) return { id: 'medjat', name: NAMES.medjat, d: dm }; if (dg < 7 && C.S.sunk < 2 && Math.abs(C.S.p.y - who.p.y) < 7 && dg < dn) return { id: 'geru', name: NAMES.geru, d: dg }; if (dn < 6.5 && Math.abs(S.p.y - who.p.y) < 4) return { id: 'nedjem', name: NAMES.nedjem, d: dn }; if (da < 60) return { id: 'ashat', name: NAMES.ashat, d: da }; return null; },
    /** What else is so just now, in the words their minds are told it with (gods.mjs SEEN). */
    seen() { const S = N.S, w = []; if (S.p.y < 1 && flat(S.p, M.pts[33]) < 1.1 && S.v < 0.1) w.push('scroll'); if (S.size > 2.4) w.push('large'); if (n.warm) w.push('fire'); else if (S.pose === 'lie') w.push('lying'); if (S.p.y > 1.8) w.push('ram'); if (!who.indoor && A.centre.distanceTo(who.head) < 45) w.push('over'); if (R4.g.on) w.push('back'); else if (C.S.open) w.push('mouth'); else if (C.S.water > 0.5) w.push('afloat'); if (L5.g.mode === 'lead') w.push('leading'); else if (L5.g.mode === 'show' && L5.g.came) w.push('shown'); const at = L6?.doing(); if (at) w.push('at ' + at); if (L6 && L6.g.ring > 0) w.push('round them'); return w; },
    /** Somebody speaks to one of them: she turns to them and waits. `secs`: how long. */
    heed(id, secs = 20) { if (id === 'nedjem') { n.heed = secs; if (n.mode === 'go' && !n.leap) { n.mode = 'rest'; n.way = []; N.S.v = 0; N.S.pose = 'sit'; } n.t = Math.max(n.t, secs + 5); } else if (id === 'medjat') { m.heed = secs; m.down = 0; } else if (id === 'geru') R4.g.heed = secs; else if (id === 'remet') L6?.heed(secs); else if (id === 'seshem') { L5.g.heed = secs; L5.g.act = null; if (L5.g.mode === 'lead') { L5.g.mode = 'show'; L5.g.lead = null; L5.g.came = false; L5.g.look = [who.p.x, 1.5, who.p.z]; L5.g.t = 12; } } else s.heed = secs; },
    think(id, on) { if (id === 'medjat') { M.S.think = on ? 1 : 0; } else if (id === 'nedjem') N.S.tailMad = on ? 0.4 : 0; else if (id === 'seshem') { if (on) L5.g.heed = Math.max(L5.g.heed, 6); } else if (id === 'geru') { if (on) R4.g.heed = Math.max(R4.g.heed, 6); } else if (on) s.heed = Math.max(s.heed, 6); if (id === 'remet' && on && L6) L6.g.heed = Math.max(L6.g.heed, 6); said[id] = on ? 'thinking' : null; },
    /** What a mind chose for her to do and say. `acts`: words of the list below; `shapes`: names or lines, for Ashat; `secs`: how long her words are up. */
    answer(id, { acts = [], shapes = [], secs = 6 } = {}) {
      G.think(id, false); if (id === 'medjat') { M.S.say = 1; setTimeout(() => { M.S.say = 0; }, secs * 1000); }
      if (id === 'ashat') { s.queue.length = 0; if (A.drawing) A.stop(); for (const x of shapes.slice(0, 3)) { const lines = typeof x === 'string' ? SHAPES[x] : x; if (lines) s.queue.push({ lines, seconds: shapes.length > 1 ? 5.5 : 9 }); } s.heed = 0; }
      for (const a of acts) DOES[id]?.[a]?.(secs); if (id === 'geru' && !acts.length) R4.g.heed = Math.min(R4.g.heed, secs); if (id === 'remet' && L6) { L6.g.heed = Math.min(L6.g.heed, secs + 1); L6.speak(secs); if (!acts.length) L6.does.talk(secs); } if (id === 'seshem' && !acts.length) L5.g.heed = Math.min(L5.g.heed, secs); return G;
    },
    dispose() { over = true; T6?.dispose(); if (world?.raft === R4.raft) world.raft = null; C.dispose(); root.remove(N.group, M.group, A.group, C.group, H.group, prints.mesh); H.dispose(); prints.dispose(); N.dispose(); M.dispose(); A.dispose(); },
  };
  const hold = (pose, secs, extra) => () => { n.mode = 'rest'; n.way = []; n.actT = secs; n.act = (dt, t, S, d) => { S.v = 0; if (pose) S.pose = pose; extra?.(dt, t, S, d); }; };
  /** What each of them can be asked to do by her own mind: the server offers these same words (gods.mjs). */
  const DOES = {
    nedjem: {
      sit: hold('sit', 14, (dt, t, S) => { S.yaw += clamp(wrap(yawTo(S.p, who.p) - S.yaw), -2 * dt, 2 * dt); }), lie: hold('lie', 20), wash: hold('sit', 8, (dt, t, S) => { S.groom += (1 - S.groom) * ease(dt, 0.12); S.look.copy(S.p); }), yawn: hold(null, 2.4, (dt, t, S) => { S.yawn += ((n.actT > 0.9 ? 1 : 0) - S.yawn) * ease(dt, 0.14); }),
      blink: hold(null, 3.4, (dt, t, S) => { S.blink += ((n.actT > 1.2 ? 1 : 0) - S.blink) * ease(dt, 0.25); }), 'turn away': hold('sit', 12, (dt, t, S) => { const y = yawTo(who.p, S.p); S.yaw += clamp(wrap(y - S.yaw), -2 * dt, 2 * dt); S.look.set(S.p.x + Math.sin(y) * 5, S.p.y + 0.4, S.p.z + Math.cos(y) * 5); }),
      come: () => comeTo(0.95, 26), go: () => { n.heed = 0; go(pick(), { sudden: true }); }, grow: () => { n.want = Math.min(BIG, Math.max(3, n.want * 1.8)); n.calm = 6; }, shrink: () => { n.want = 1; n.calm = 99; },
    },
    ashat: { round: () => { s.round = 9; }, rise: () => { A.S.p.y += 12; }, scatter: () => { A.part(V(A.centre.x, A.centre.y - 20, A.centre.z), V(0, 1, 0), 40, 12, 0.8); } },
    medjat: { kneel: (k) => { m.mode = 'meet'; m.t = Math.max(10, k + 5); m.down = Math.max(7, k + 2); m.heed = 0; }, write: () => strike('write', 6), point: () => strike('point', 3.4), stop: () => strike('stop', 2.6), greet: () => strike('greet', 2.4), offer: () => strike('offer', 3.4), come: () => { towards(who.p, 1.9); m.heed = 0; }, go: () => { m.heed = 0; round(); } },
    geru: { carry: R4.does.carry, come: R4.does.come, sink: R4.does.sink, rise: R4.does.rise, open: R4.does.open, close: R4.does.close, hum: R4.does.hum, go: R4.does.go },
    seshem: {
      'lead gate': () => L5.lead('gate'), 'lead hall': () => L5.lead('hall'), 'lead obelisks': () => L5.lead('obelisks'), 'lead lake': () => L5.lead('lake'), 'lead south': () => L5.lead('south'), 'lead khonsu': () => L5.lead('khonsu'),
      'lead garden': () => L5.lead('garden'), 'lead town': () => L5.lead('town'), 'lead landing': () => L5.lead('landing'), 'lead geru': () => L5.lead('geru'), come: L5.does.come, sit: L5.does.sit, lie: L5.does.lie, play: L5.does.play, sing: L5.does.sing, go: L5.does.go,
    },
    remet: { greet: (k) => L6?.does.greet(k), fold: (k) => L6?.does.fold(k), bring: (k) => L6?.does.bring(k), stop: () => L6?.does.stop(), gather: () => L6?.does.gather(), go: () => L6?.does.go() },
  };
  G.does = Object.fromEntries(Object.entries(DOES).map(([k, v]) => [k, Object.keys(v)])); void night01; void time;
  return G;
}
