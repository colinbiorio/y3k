// HOLO: a performance the presence writes ahead, and movements it keeps.
//
// A model writes about a hundred tokens a second, and one mote's place costs six,
// so nobody steers 24,000 motes by hand while a person watches. But delay only
// hurts while someone is waiting for an answer. A message can be composed whole,
// loaded, and then played like a film (Colin, 24 Dec 2026: "a sort of holographic
// message ... loads, then you can play it through like a video").
//
// What is written is never frames. It is arithmetic every mote works out for
// itself on the graphics card, so the picture moves at whatever rate the screen
// draws, and thirty seconds of it is a page of text:
//
//   hologram: The lighthouse
//   movement beckon 2s
//     turn z 0.6*sin(t*5) about 2 3 0 if part == 2
//   scene 6s: I kept a light on for you.
//     make cone 0 -8 0 0 4 0 2 1.2 white | ball 0 5.5 0 1.3 gold
//     glow = 1 + 0.6*sin(t*2) if part == 1
//     do beckon at 2
//
// Pure, and shared: the site cleans what it keeps with it, the page turns it into
// a shader with it, the tests run the same arithmetic here. No GPU, no clock.
//
// THE STAGE: x to the person's right, y up, z toward them, each about -9 to 9,
// the same space `make` draws in. Nothing is recentred: where a thing is said to
// be is where it is, so a scene can have a small boat low on the left.
import { roundLine } from './place.mjs';
import { readSound, settled, soundText, SOUNDS_MAX } from './holo-sound.mjs';
import { BANDS as SONG_BANDS, RATE as SONG_RATE, ROWS as SONG_ROWS } from './song.mjs';
import { tidyPart, MAKE_MAX_PARTS, MAKE_MAX_MATHS, MAKE_REACH, readMade } from './make.mjs';

export const HOLO_MAX_TEXT = 16000;
export const HOLO_MAX_SCENES = 12;
export const HOLO_MAX_SECONDS = 90;
export const HOLO_MAX_LINES = 80;        // statements in one scene or movement
// HOW MUCH ONE FILM MAY ASK OF WHOEVER WATCHES IT (24 Dec 2026). A scene may do six movements and each may be as long as
// a scene, so a few lines could keep another person's phone busy for minutes before the film began. Counted in pieces of
// arithmetic a mote, times the seconds they are on. The heaviest real film so far is under 10,000.
export const HOLO_MAX_WORK = 40000;
const NOISE_WORK = 20;
const weightOf = (e) => (!e ? 0 : (e.f === 'noise' ? NOISE_WORK : 1) + (e.a || []).reduce((n, x) => n + weightOf(x), 0));
const lineWork = (l, moves) => (l.op === 'follow' ? 30 : 1) + weightOf(l.e) + weightOf(l.cond) + weightOf(l.by) + (l.op === 'do' ? moves[l.name].lines.reduce((n, x) => n + lineWork(x, moves), 0) : 0);
const MAX_NODES = 1400, MAX_NOISE = 8, MAX_VARS = 24, MAX_DEPTH = 40, MAX_DOS = 6;
export const MOVE_MIN = 0.4, MOVE_MAX = 8, KEPT_MOVES = 32;
const clampN = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const r2 = (v) => Math.round(v * 100) / 100;

// ---- the arithmetic --------------------------------------------------------
// Everything is a float; true is 1. Each word here has two halves that must say
// the same thing, one for the card and one for the tests and the rehearsal.
const S = (n) => (Number.isFinite(n) ? n : 0);
const smooth = (a, b, x) => { const u = clampN((x - a) / (Math.abs(b - a) < 1e-5 ? 1e-5 : b - a), 0, 1); return u * u * (3 - 2 * u); };
export const FN = {
  sin: [1, Math.sin, 'sin'], cos: [1, Math.cos, 'cos'], tan: [1, (a) => clampN(Math.tan(a), -50, 50), 'hTan'],
  atan: [2, Math.atan2, 'hAtan'], abs: [1, Math.abs, 'abs'], sign: [1, Math.sign, 'sign'], floor: [1, Math.floor, 'floor'],
  fract: [1, (a) => a - Math.floor(a), 'fract'], sqrt: [1, (a) => Math.sqrt(Math.max(0, a)), 'hSqrt'], exp: [1, (a) => Math.exp(Math.min(20, a)), 'hExp'],
  pow: [2, (a, b) => S(Math.pow(Math.abs(a), b)), 'hPow'], min: [2, Math.min, 'min'], max: [2, Math.max, 'max'],
  mod: [2, (a, b) => { const d = Math.abs(b) < 1e-5 ? 1e-5 : b; return a - d * Math.floor(a / d); }, 'hMod'],
  mix: [3, (a, b, c) => a + (b - a) * c, 'mix'], clamp: [3, (x, a, b) => Math.min(Math.max(x, a), b), 'hClamp'],
  step: [2, (e, x) => (x < e ? 0 : 1), 'step'], smooth: [3, smooth, 'hSmooth'],
  len: [3, Math.hypot, 'hLen'], noise: [3, null, 'hNoise'],
  song: [2, null, 'hSong'],      // one band of what is heard, and how long ago (song.mjs): a scene's own lines alone, for it is only there while one plays
  lx: [1, null, 'hLx'], ly: [1, null, 'hLy'], lz: [1, null, 'hLz'],      // the line somebody drew in the air, from 0 its beginning to 1 its end (drawn.mjs): a scene's own too
};
const ALIAS = { smoothstep: 'smooth', length: 'len', hypot: 'len', atan2: 'atan', lerp: 'mix', frac: 'fract' };
// The words a scene can read. Written ones first.
export const WRITES = ['x', 'y', 'z', 'red', 'green', 'blue', 'hue', 'sat', 'glow', 'size', 'show'];
const READS = [...WRITES, 't', 's', 'i', 'r', 'q', 'w', 'part', 'x0', 'y0', 'z0', 'seconds'];
// What a body that is with someone can read besides (readLiving): its own voice and theirs, 0 to 1; whether it is
// thinking; how long nobody has said anything; and a finger or a pointer of theirs, and where.
// And, when they have turned the camera on for it (meet.mjs), a face in front of it: where, its smile, how close it has come.
export const SENSES = ['voice', 'them', 'thinking', 'near', 'nx', 'ny', 'quiet', 'face', 'facex', 'facey', 'smile', 'close', 'mood', 'hour', 'back'];
// One number for the whole body, 0 to 1, that is another every time (quiet-life.mjs): so what it does alone is never the same twice.
const LATER = ['mood', 'hour', 'back'];      // words that came after people's own ways of living were kept: a name of theirs by one of them stays theirs
const LUCK = ['luck', 'luck2', 'luck3'];
const CONST = { pi: Math.PI, tau: Math.PI * 2, true: 1, false: 0 };
const LINE = ['lx', 'ly', 'lz'];
/** The line in the air while nobody has drawn one: a slow wave from side to side. ROAD_N: how many places a drawn one is kept as. */
export const ROAD_N = 128, plainRoad = (u) => [(u - 0.5) * 17, 2.2 * Math.sin(u * Math.PI * 2), 0];
const roadAt = (m, u, n) => { u = clampN(u, 0, 1); const a = plainRoad(u)[n], d = m.drawn || 0; return typeof m.road === 'function' && d > 0 ? a + (m.road(u)[n] - a) * d : a; };
const GL = { drawn: 'uDrawn', beat: 'gBeat', tune: 'gTune', x: 'P.x', y: 'P.y', z: 'P.z', red: 'C.x', green: 'C.y', blue: 'C.z', hue: 'H.x', sat: 'H.y', glow: 'E.x', size: 'E.y', show: 'E.z',
  t: 't', s: 's', i: 'uI', r: 'uR.x', q: 'uR.y', w: 'uR.z', part: 'B.w', x0: 'B.x', y0: 'B.y', z0: 'B.z', seconds: 'dur',
  voice: 'uSense.x', them: 'uSense.y', thinking: 'uSense.z', near: 'uSense.w', nx: 'uWhere.x', ny: 'uWhere.y', quiet: 'uWhere.z', nz: 'uWhere.z',
  loud: 'uMusic.x', low: 'uMusic.y', high: 'uMusic.z', hit: 'uMusic.w', face: 'uFace.x', smile: 'uFace.y', close: 'uFace.z', facex: 'uFaceAt.x', facey: 'uFaceAt.y', mood: 'uSelf.x', hour: 'uSelf.y', back: 'uSelf.z',
  ox: 'uOther.x', oy: 'uOther.y', oz: 'uOther.z' };      // in a duet (duet.js): where the other one is
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

class Odd extends Error {}
// Capitals do not matter, but R beside r is somebody's radius, not the random number.
const wordOf = (w) => { const l = w.toLowerCase(); return w !== l && w.length === 1 && READS.includes(l) ? l + '_big' : l; };
const TOK = /\s*(?:(\d+\.?\d*(?:e-?\d+)?|\.\d+)|([a-z_][a-z0-9_]*)|(==|!=|<=|>=|&&|\|\||[-+*/%^()<>?:,!]))/iy;
function tokens(src) {
  const out = []; TOK.lastIndex = 0;
  const text = src.trimEnd();
  while (TOK.lastIndex < text.length) {
    const at = TOK.lastIndex, m = TOK.exec(text);
    if (!m) throw new Odd(`cannot read "${text.slice(at, at + 16)}"`);
    out.push(m[1] !== undefined ? { n: +m[1] } : m[2] !== undefined ? { w: wordOf(m[2]) } : { o: m[3] });
  }
  return out;
}
const BIN = [['||'], ['&&'], ['==', '!='], ['<', '>', '<=', '>='], ['+', '-'], ['*', '/', '%']];
// An expression, as a small tree. `vars` are the names set above it.
export function readExpr(src, vars = new Set(), cost = { nodes: 0, noise: 0 }) {
  const T = tokens(src); let i = 0;
  const node = (n) => { if (++cost.nodes > MAX_NODES) throw new Odd('too much arithmetic in one scene'); return n; };
  const is = (o) => T[i]?.o === o;
  const need = (o) => { if (!is(o)) throw new Odd(`"${o}" is missing`); i += 1; };
  function pick(d) {
    if (d > MAX_DEPTH) throw new Odd('nested too deep');
    const c = bin(0, d);
    if (!is('?')) return c;
    i += 1; const a = pick(d + 1); need(':'); const b = pick(d + 1);
    return node({ k: 'if', a: [c, a, b] });
  }
  function bin(l, d) {
    if (l === BIN.length) return unary(d);
    let a = bin(l + 1, d);
    while (T[i]?.o && BIN[l].includes(T[i].o)) { const op = T[i++].o; a = node({ k: op, a: [a, bin(l + 1, d)] }); }
    return a;
  }
  function unary(d) {
    if (d > MAX_DEPTH) throw new Odd('nested too deep');
    if (is('-')) { i += 1; return node({ k: 'neg', a: [unary(d + 1)] }); }
    if (is('+')) { i += 1; return unary(d + 1); }
    if (is('!')) { i += 1; return node({ k: 'not', a: [unary(d + 1)] }); }
    const a = atom(d);
    if (is('^')) { i += 1; const b = unary(d + 1); if (b.k === 'num' && b.v === 2) return node({ k: 'sq', a: [a] }); return node({ k: 'fn', f: 'pow', a: [a, b] }); }
    return a;
  }
  function atom(d) {
    const t = T[i++];
    if (!t) throw new Odd('it ends too soon');
    if (t.n !== undefined) return node({ k: 'num', v: clampN(t.n, -1e6, 1e6) });
    if (t.o === '(') { const e = pick(d + 1); need(')'); return e; }
    if (t.w) {
      const f = ALIAS[t.w] || t.w;
      if (is('(')) {
        if (!own(FN, f)) throw new Odd(`there is no ${t.w}()`);
        i += 1; const a = [];
        if (!is(')')) for (;;) { a.push(pick(d + 1)); if (is(',')) { i += 1; continue; } break; }
        need(')');
        const want = FN[f][0]; if (f === 'song' || LINE.includes(f)) { if (!cost.heard) throw new Odd(`${f}() is only for a scene`); if (f === 'song' && a.length === 1) a.push(node({ k: 'num', v: 0 })); }
        if (f === 'len' && a.length === 2) a.push(node({ k: 'num', v: 0 }));
        if (f === 'noise') { while (a.length < 3) a.push(node({ k: 'num', v: 0 })); if (++cost.noise > MAX_NOISE) throw new Odd(`more than ${MAX_NOISE} noises in one scene`); }
        if ((f === 'min' || f === 'max') && a.length > 2) return a.reduce((p, q) => node({ k: 'fn', f, a: [p, q] }));
        if (f === 'atan' && a.length === 1) a.push(node({ k: 'num', v: 1 }));
        if (a.length !== want) throw new Odd(`${t.w}() takes ${want}`);
        return node({ k: 'fn', f, a });
      }
      if (vars.has(t.w)) return node({ k: 'var', v: t.w });
      if (READS.includes(t.w) || (cost.live && SENSES.includes(t.w))) return node({ k: 'var', v: t.w });
      if (cost.names?.[t.w]) return node({ k: 'num', v: cost.names[t.w].n });   // a part, by the name it was given
      if (cost.heard && HERE.includes(t.w)) return node({ k: 'var', v: t.w });
      if (own(CONST, t.w)) return node({ k: 'num', v: CONST[t.w] });
      if (LUCK.includes(t.w)) return node({ k: 'num', v: cost.luck?.[LUCK.indexOf(t.w)] ?? 0.5 });
      throw new Odd(`nothing is called ${t.w}`);
    }
    throw new Odd(`"${t.o}" is out of place`);
  }
  if (!T.length) throw new Odd('nothing is written there');
  const e = pick(0);
  if (i < T.length) throw new Odd(`something is left over at "${T[i].o ?? T[i].w ?? T[i].n}"`);
  return e;
}

// ---- the ways ----------------------------------------------------------------
// A line through a few points, smooth, that things travel along: said by itself (way NAME: points), or any tube that was built
// and named. Kept as even steps along it, so that half way is half way, for the card, for the rehearsal and for the eye.
export const WAY = 24; const WAYS_MAX = 8;
const ABOUT = '(?:\\s+about\\s+(?:((?:-?[\\d.]+[\\s,]+){2}-?[\\d.]+)|([a-z]\\w*)))?$';
const bend = (a, b, c, d, u) => { const v = u * u, w = v * u; return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * v + (3 * b - a - 3 * c + d) * w); };
export function wayOf(n) {
  const P = []; for (let k = 0; k + 2 < n.length && P.length < 24; k += 3) P.push([n[k], n[k + 1], n[k + 2]].map((v) => clampN(S(v), -900, 900)));
  if (P.length < 2) return null;
  const round = P.length > 3 && Math.hypot(...P[0].map((v, k) => v - P.at(-1)[k])) < 0.01, L = P.length - 1;
  const at = (k) => (round ? P[((k % L) + L) % L] : P[clampN(k, 0, L)]), fine = [];
  for (let j = 0; j < L; j++) for (let u = 0; u < 16; u++) fine.push([0, 1, 2].map((k) => bend(at(j - 1)[k], at(j)[k], at(j + 1)[k], at(j + 2)[k], u / 16)));
  fine.push(at(L)); const far = [0]; for (let j = 1; j < fine.length; j++) far.push(far[j - 1] + Math.hypot(...fine[j].map((v, k) => v - fine[j - 1][k])));
  if (!(far.at(-1) > 1e-3)) return null;
  const pts = []; let j = 1;
  for (let i = 0; i < WAY; i++) { const want = far.at(-1) * i / (WAY - 1); while (j < far.length - 1 && far[j] < want) j++; const f = clampN((want - far[j - 1]) / Math.max(1e-6, far[j] - far[j - 1]), 0, 1); pts.push(fine[j].map((v, k) => r3(fine[j - 1][k] + (v - fine[j - 1][k]) * f))); }
  return { pts, round };
}
const r3 = (v) => Math.round(v * 1000) / 1000;
/** Where a way is, u of it along (0 to 1), and which way it is heading there. One that comes back to where it began goes on round. */
export function wayAt(way, u) {
  const n = WAY - 1, f = (way.round ? u - Math.floor(u) : clampN(S(u), 0, 1)) * n, j = Math.min(n - 1, Math.floor(f)), g = f - j;
  const at = (k) => way.pts[way.round ? ((k % n) + n) % n : clampN(k, 0, n)], [a, b, c, d] = [at(j - 1), at(j), at(j + 1), at(j + 2)];
  const go = [0, 1, 2].map((k) => 0.5 * ((c[k] - a[k]) + 2 * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * g + 3 * (3 * b[k] - a[k] - 3 * c[k] + d[k]) * g * g)), l = Math.hypot(...go) || 1;
  return { p: [0, 1, 2].map((k) => bend(a[k], b[k], c[k], d[k], g)), go: go.map((v) => v / l) };
}
/** What stood at the middle rides the way, its right side (+x) in front and its top up. */
function ride(way, u, o) {
  const { p, go: f } = wayAt(way, u); let z = [f[1] * 0 - f[2] * 1, f[2] * -0.05 - f[0] * 0, f[0] * 1 - f[1] * -0.05]; const l = Math.hypot(...z) || 1; z = z.map((v) => v / l);
  const y = [z[1] * f[2] - z[2] * f[1], z[2] * f[0] - z[0] * f[2], z[0] * f[1] - z[1] * f[0]];
  return p.map((v, k) => v + f[k] * o[0] + y[k] * o[1] + z[k] * o[2]);
}

// ---- the statements --------------------------------------------------------
// One line: something set, something turned, something coloured, a movement done.
function statement(line, ctx) {
  const { colorOf, vars, cost, scene, moves } = ctx;
  let src = line, cond = null;
  const cut = /^(.*\S)\s+if\s+(.+)$/i.exec(src);
  if (cut) { cond = readExpr(cut[2], vars, cost); src = cut[1]; }
  const withIf = (st) => (cond ? { ...st, cond } : st);
  let m;
  if ((m = /^turn\s+([xyz])\s*[:=]?\s+(.+?)(?:\s+about\s+(?:(-?[\d.]+)[\s,]+(-?[\d.]+)[\s,]+(-?[\d.]+)|([a-z]\w*)))?$/i.exec(src))) {
    const named = m[6] && cost.names?.[m[6].toLowerCase()];   // about a part: about where it begins, as a limb turns at its joint
    if (m[6] && !named) throw new Odd(`no part is called ${m[6].slice(0, 24)}`);
    return withIf({ op: 'turn', axis: m[1].toLowerCase(), e: readExpr(m[2], vars, cost), at: named ? named.at : [3, 4, 5].map((k) => clampN(S(+m[k] || 0), -900, 900)) });
  }
  // A THING THAT GROWS, and A THING THAT TRAVELS (25 Dec 2026). A heart lesson by a real Claude spent forty lines on beating
  // and on blood, a stretch of the way at a time, ran out of lines, and nothing flowed. Both are one line now.
  const about = (xyz, name) => { const k = name && cost.names?.[name.toLowerCase()]; if (name && !k) throw new Odd(`no part is called ${name.slice(0, 24)}`); return k ? k.at : xyz ? xyz.trim().split(/[\s,]+/).map((v) => clampN(S(+v || 0), -900, 900)) : [0, 0, 0]; };
  if (scene && (m = new RegExp('^(?:grow|scale)\\s+(.+?)' + ABOUT, 'i').exec(src)) && !/^[-+*/]?=/.test(m[1])) return withIf({ op: 'grow', e: readExpr(m[1], vars, cost), at: about(m[2], m[3]) });
  if (scene && (m = new RegExp('^(?:follow|ride)\\s+([a-z]\\w*)\\s+(?:at\\s+)?(.+?)' + ABOUT, 'i').exec(src)) && !/^[-+*/]?=/.test(m[2])) {
    const way = ctx.ways?.[m[1].toLowerCase()]; if (!way) throw new Odd(`there is no way called ${m[1].slice(0, 24)}`);
    return withIf({ op: 'follow', way, e: readExpr(m[2], vars, cost), at: about(m[3], m[4]) });
  }
  if ((m = /^colou?r\s*[:=]?\s+(.+?)(?:\s+by\s+(.+))?$/i.exec(src))) {
    const c = colorOf(m[1].trim().toLowerCase());
    if (!c) throw new Odd(`no colour is called ${m[1].slice(0, 24)}`);
    const hex = c.length === 4 ? '#' + [...c.slice(1)].map((h) => h + h).join('') : c;
    return withIf({ op: 'color', c: hex, by: m[2] ? readExpr(m[2], vars, cost) : null });
  }
  if ((m = /^do\s+([a-z]{2,14})(?:\s+at\s+(-?[\d.]+)\s*s?)?$/i.exec(src))) {
    if (!scene) throw new Odd('a movement cannot do another');
    const name = m[1].toLowerCase();
    if (!moves[name]) throw new Odd(`no movement is called ${name}`);
    if ((ctx.dos += 1) > MAX_DOS) throw new Odd(`more than ${MAX_DOS} movements in one scene`);
    return withIf({ op: 'do', name, at: clampN(S(+m[2] || 0), 0, 60) });
  }
  if ((m = /^([a-z][a-z0-9_]{0,23})\s*([-+*/]?)=(?!=)\s*(.+)$/i.exec(src))) {
    const v = wordOf(m[1]);
    if ((own(FN, v) && !LINE.includes(v)) || own(CONST, v) || (cost.live && SENSES.includes(v) && !LATER.includes(v)) || cost.names?.[v] || (READS.includes(v) && !WRITES.includes(v) && !vars.has(v))) throw new Odd(`${v} cannot be set`);
    let e = readExpr(m[3], vars, cost);
    if (v === 'hue' && !m[2] && e.k === 'num' && e.v > 1.5) e = { k: 'num', v: (e.v % 360) / 360 };      // written as an angle
    const fresh = !WRITES.includes(v) && !vars.has(v);
    if (fresh && /[*/]/.test(m[2])) throw new Odd(`${v} is not set yet`);
    if (fresh && m[2] === '-') e = { k: 'neg', a: [e] };
    if (m[2] && !fresh) e = { k: m[2], a: [{ k: 'var', v }, e] };
    if (fresh) { if (vars.size >= MAX_VARS) throw new Odd('too many names'); vars.add(v); }
    // a value first set for some of the motes is nothing for the rest: `a = t if part == fish` was a line lost, and every line that read it
    if (fresh && cond) return { op: 'set', v, e: { k: 'if', a: [cond, e, { k: 'num', v: 0 }] } };
    return withIf({ op: 'set', v, e });
  }
  throw new Odd('that line says nothing I know');
}

// ---- where it is seen from ---------------------------------------------------
// THE EYE (25 Dec 2026). Ten performances by a real Claude, watched from end to end, were all seen from one seat: straight
// on, a long way off, whatever was in them. So a scene can say where it is looked at from, and that can move:
//   eye 10*sin(s*3), 3, 10*cos(s*3) at 0, 1, 0
// It is one place for all the motes, so it is worked out here once a frame and not by each of them, and it can read only
// what is the same for all: the time, and what is heard.
export const SEAT = 26.6;                // how far off a film is watched from when it says nothing, on a screen that is not a phone's
/** The room with nothing in it, for a film: only the motes and the dark. */
export const AROUND_MAX = 12;           // lines about what is round it, in one scene
export const DARK = 'own:dark';
export const DARK_PLACE = 'place The dark\nsky #010207 #02030a #04050e #010207\nstars .7\nfog .02 #02030a\nsound none';
const EYE_READS = ['t', 's', 'seconds', 'beat'];
const reads = (e, ok) => (e.k === 'var' ? ok(e.v) : (e.a || []).every((n) => reads(n, ok)));
const swapped = (e, by) => (e.k === 'var' && by[e.v] ? by[e.v] : e.a ? { ...e, a: e.a.map((n) => swapped(n, by)) } : e);
function three(text, ctx) {
  const parts = ['']; let deep = 0;
  for (const c of text.trim().replace(/^\((.*)\)$/, (all, in_) => (/^[^()]*(\([^()]*\)[^()]*)*$/.test(in_) && in_.includes(',') ? in_ : all))) {
    if (c === ',' && !deep) { parts.push(''); continue; }
    deep += c === '(' ? 1 : c === ')' ? -1 : 0; parts[parts.length - 1] += c;
  }
  const list = parts.length === 1 && /^(-?[\d.]+\s+){2}-?[\d.]+$/.test(parts[0].trim()) ? parts[0].trim().split(/\s+/) : parts;
  if (list.length !== 3) throw new Odd('an eye is three numbers with commas between them');
  return list.map((p) => {
    const e = swapped(readExpr(p, ctx.vars, ctx.cost), ctx.same);
    if (!reads(e, (v) => EYE_READS.includes(v))) throw new Odd('an eye is one place, so it can read only t, s, seconds and beat');
    return e;
  });
}
const alone = (text, ctx) => { const e = swapped(readExpr(text, ctx.vars, ctx.cost), ctx.same); if (!reads(e, (v) => EYE_READS.includes(v))) throw new Odd('an eye is one place, so it can read only t, s, seconds and beat'); return e; };
function readEye(from, to, ctx) {
  const along = (text) => { const m = /^(?:along|follow)\s+([a-z]\w*)\s+(?:at\s+|by\s+)?(.+)$/i.exec(String(text || '').trim()); if (!m) return null; const way = ctx.ways[m[1].toLowerCase()]; if (!way) throw new Odd(`there is no way called ${m[1].slice(0, 24)}`); return { way, e: alone(m[2], ctx) }; };
  const a = along(from), b = along(to);
  if (a || b) return { from: a || three(from, ctx), to: b || readEye('0, 0, 0', to, ctx).to };
  const part = to && ctx.cost.names?.[to.trim().toLowerCase()];
  return { from: three(from, ctx), to: part ? part.at.map((v) => ({ k: 'num', v })) : to ? three(to, ctx) : [0, 0, 0].map((v) => ({ k: 'num', v })) };
}
/** The eye of a scene at a moment. `seat`: how far off this screen's own seat is, for a narrow one is further back to see
 *  as much, and stands as much further back from whatever is looked at. → { at, q } : where it stands, and the three rows
 *  that turn the stage to it (right, up, towards the eye); or null when nothing was said. */
export function eyeAt(scene, t, { seat = SEAT, beat = 0, floor = null } = {}) {
  if (!scene.eye) return null;
  const m = { t, s: clampN(t / scene.seconds, 0, 1), seconds: scene.seconds, beat }, read3 = (l) => (l.way ? wayAt(l.way, value(l.e, m)).p.map((v) => ({ k: 'num', v })) : l).map((e) => clampN(S(value(e, m)), -900, 900));
  const to = read3(scene.eye.to), off = read3(scene.eye.from).map((v, k) => v - (scene.eye.by ? 0 : to[k])); let far = Math.hypot(...off);
  if (far < 0.5) { off[2] += 0.5; far = Math.hypot(...off) || 1; }
  let back = off.map((v) => v / far), dist = far * (seat / SEAT);
  if (floor) {        // in a place, never under its ground: it goes up over a hill, and goes on looking where it looked
    const p = to.map((v, k) => v + back[k] * dist), low = floor(...p);
    if (p[1] < low) { p[1] = low; const d = p.map((v, k) => v - to[k]); dist = Math.hypot(...d) || 1; back = d.map((v) => v / dist); }
  }
  let right = [back[2], 0, -back[0]]; const flat = Math.hypot(...right);      // up is up; straight down, the top of the picture is away from them
  right = flat < 1e-3 ? [1, 0, 0] : right.map((v) => v / flat);
  const up = [back[1] * right[2] - back[2] * right[1], back[2] * right[0] - back[0] * right[2], back[0] * right[1] - back[1] * right[0]];
  return { at: to.map((v, k) => v + back[k] * dist), to, dist, q: [right, up, back] };
}

// ---- the page of text ------------------------------------------------------
const words = (s, n) => String(s || '').replace(/<<|>>/g, '').replace(/[\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
export const moveName = (s) => { const n = String(s || '').toLowerCase().replace(/[^a-z]/g, ''); return n.length >= 2 && n.length <= 14 ? n : null; };
const SCENE = /^scene\b\s*(?:\d+\s*[.)]\s*)?(?:(\d+(?:\.\d+)?)\s*s(?:ec(?:onds?)?)?\b)?\s*:?\s*(.*)$/i;
const MOVE = /^movement\s+([a-z]{2,14})\s*(?:(\d+(?:\.\d+)?)\s*s\b)?\s*:?\s*(.*)$/i;
/** How long its words need to be heard, at an unhurried pace. */
export const wordsTake = (say) => { const n = (say.match(/\S+/g) || []).length; return n ? 0.9 + n / 2.4 : 0; };

const clean = (raw) => raw.slice(0, 2400).replace(/^\s*(?:[-*•]\s+)?/, '').replace(/\s+(?:#(?![0-9a-f]{3}\b|[0-9a-f]{6}\b)|\/\/).*$/i, '').trim();
/** Of a text still being written: how many scenes are begun, and where the last of them
 *  begins. What stands before that is whole, and reads the same as it will in the end.
 *  `so`: what it said last time, so a text that grows is read once and not again at every word. */
export function holoWhole(text, so = null) {
  let { n = 0, cut = 0, at = 0 } = so || {};
  for (let end; (end = text.indexOf('\n', at)) >= 0; at = end + 1) {
    const line = clean(text.slice(at, end));
    if (/^scene\b/i.test(line) && SCENE.test(line)) { n += 1; cut = at; }
  }
  return { n, cut, at };
}
// the ways a scene had, for the next that stands on the same
const tubesOf = (o, before) => { const w = {}; if (o.stand === 'same' && !o.make) return before?.ways || w; (o.make || []).forEach((p, k) => { if (p.k !== 'tube') return; const n = Object.entries(o.named || {}).find(([, v]) => v.n === o.parts[k])?.[0]; if (n && !w[n]) { const v = wayOf(p.n.slice(1)); if (v) w[n] = v; } }); return w; };
/** Read a composition. Forgiving, as every block here is: a line it cannot read is stepped over and
 *  named in `odd`, a scene with nothing in it still stands. `kept`: movements already in the library.
 *  `after`: the `end` of what was read before, when this is only the next stretch of it (holo-flow.js): what stood, what it was called and what was round it go on.
 *  → { title, scenes, moves, odd, seconds, eased, end } or null when no scene stands. `eased`: some of it was left out,
 *  for it asked too much (HOLO_MAX_WORK). */
export function readHolo(text, { colorOf, kept = {}, roomOf = () => null, pieces = null, after = null, luck = null } = {}) {
  const odd = [], scenes = [], moves = {}, all = { ...kept }, ways = Object.create(null);      // ways said above the first scene are every scene's
  const sounds = [];                       // heard through the whole film; a scene's own are its `sounds`
  let title = '', at = null, total = 0, work = 0, eased = false, last = after?.last || Object.create(null), before = after?.before || null;
  const lines = String(text || '').slice(0, HOLO_MAX_TEXT).split(/\r?\n/);
  const note = (why, line) => { if (odd.length < 24) odd.push(`${why}: ${words(line, 80)}`); };
  const open = (kind, seconds, say) => ({ kind, seconds, say, seen: '', pieces: [], around: [], strikes: [], make: null, stand: null, room: null, arrive: null, lines: [], sounds: [], ending: [], ctx: { colorOf, vars: new Set(), cost: { nodes: 0, noise: 0, luck, names: Object.create(null), heard: kind === 'scene' }, scene: kind === 'scene', moves: all, dos: 0, same: Object.create(null), ways: kind === 'scene' ? { ...ways } : null }, made: 0 });
  const shut = () => {
    if (!at) return;
    const { kind, ctx, pieces: said, old, ...o } = at; at = null; o.named = ctx.cost.names; if (kind === 'scene') { last = ctx.cost.names; if (o.stand === 'same' && !o.make && before) { o.ways = before.ways; } before = { make: o.make || (o.stand === 'same' ? before?.make : null), parts: o.make ? o.parts : o.stand === 'same' ? before?.parts : null, pieces: o.make ? said : o.stand === 'same' ? before?.pieces || [] : [], ways: tubesOf(o, before), made: o.made || before?.made || 0 }; }
    if (kind === 'movement') { if (o.lines.length) { const mv = { name: o.name, seconds: o.seconds, what: o.say, lines: o.lines, src: o.src }; moves[o.name] = mv; all[o.name] = mv; } return; }
    const seconds = Math.min(HOLO_MAX_SECONDS - total, clampN(Math.max(o.seconds || 0, wordsTake(o.say)) || 5, 1.5, 30));
    if (seconds < 1 || scenes.length >= HOLO_MAX_SCENES) { note('there is no time left for it', 'scene ' + (o.say || '')); return; }
    total += seconds;
    // past what one film may ask, a scene ends where it stands: a later line may read what an earlier one set, never the other way
    let fits = 0; for (const l of o.lines) { const n = lineWork(l, all) * seconds; if (work + n > HOLO_MAX_WORK) break; work += n; fits += 1; }
    if (fits < o.lines.length) { eased = true; note('too much for one film', `${o.lines.length - fits} lines of scene ${scenes.length + 1}`); o.lines.length = fits; }
    pieces?.push(said);
    // what is round it stays until a scene says otherwise, or goes somewhere else
    const head = (l) => (/^(?:paint|light|lamp)\b/.test(l) ? l : l.split(' ')[0]), had = o.room ? [] : scenes.at(-1)?.around || (after?.around || []).filter((l) => !/^(?:paint|light|lamp)\b/.test(l));      // a tint on everything is for the stretch that asked for it: they add up, and in a flow nothing would ever end one
    const round = [...had.filter((l) => !o.around.some((n) => head(n) === head(l))), ...o.around].slice(-AROUND_MAX * 2);
    scenes.push({ seconds: r2(seconds), say: o.say, ...(o.seen ? { seen: o.seen } : {}), make: o.make, parts: o.parts || null, stand: o.make ? 'make' : o.stand || 'orb', room: o.room,
      arrive: r2(clampN(o.arrive ?? 1.8, 0.4, Math.max(0.4, seconds - 0.2))), lines: o.lines, eye: o.eye || null, around: round, strikes: o.strikes.filter((v) => v < seconds - 0.3), sounds: o.sounds.map((s) => settled(s, seconds)), ...(o.ending.length ? { ending: o.ending } : {}) });
  };
  // a scene with an eye of its own may build as far away as it can go to look
  const eyed = new Set(); let block = 0, nth = 0; for (const raw of lines) { if (/^\W*scene\b/i.test(raw)) block += 1; else if (/^\W*eye\b/i.test(raw)) eyed.add(block); }
  for (const raw of lines) {
    if (/^\W*scene\b/i.test(raw)) nth += 1;
    const line = clean(raw).replace(/\s+about\s+(?:the\s+)?(?:middle|cent(?:er|re)|origin)\b(?=\s*(?:if\b|$))/i, '');      // which is where a turn is about with nothing said
    if (!line || /^(```|#|\/\/)/.test(line)) continue;
    let m;
    if ((m = /^(?:hologram|title)\s*[:=]\s*(.+)$/i.exec(line))) { title = words(m[1], 60); continue; }
    if ((m = MOVE.exec(line))) {
      shut();
      at = open('movement', clampN(+m[2] || 1.6, MOVE_MIN, MOVE_MAX), words(m[3], 80)); at.name = m[1].toLowerCase(); at.src = [];
      continue;
    }
    if (/^scene\b/i.test(line) && (m = SCENE.exec(line))) { shut(); at = open('scene', +m[1] || 0, words(m[2].replace(/^["“]|["”]$/g, ''), 240)); continue; }
    if ((m = /^sound\s*[:=]?\s+(.+)$/i.exec(line))) {
      if (at?.kind === 'movement') {
        if (scenes.length || /^\s/.test(raw)) { note('a movement makes no sound', line); continue; }
        shut();      // the film's own, written after a movement at the top (it was lost, and two films in three wrote it so)
      }
      const s = readSound(m[1]), into = at ? at.sounds : sounds;
      if (s.odd) note(s.odd, line); else if (into.length >= SOUNDS_MAX) note('too many sounds', line); else into.push(at ? s : settled(s));
      continue;
    }
    // how it would end, were it to end here (holo-flow.js): a performance with no end is stopped, and that was a door shut on it
    if (at?.kind === 'scene' && (m = /^ending\s*[:=]?\s+(?:sound\s+)?(.+)$/i.exec(line))) {
      const s = readSound(m[1]); if (s.odd) note(s.odd, line); else if (at.ending.length < 3) at.ending.push(settled({ ...s, once: true }, 5));
      continue;
    }
    if ((m = /^way\s+([a-z]\w{0,23})\s*[:=]?\s*((?:-?[\d.]+[\s,]*)+)$/i.exec(line))) {
      const w = wayOf(m[2].trim().split(/[\s,]+/).map(Number)), list = at?.kind === 'scene' ? at.ctx.ways : ways;
      if (!w) note('a way needs two points or more, three numbers each', line); else if (Object.keys(list).length >= WAYS_MAX + 32) note('too many ways', line); else list[m[1].toLowerCase()] = w;
      if (at?.kind === 'movement') shut();
      continue;
    }
    if (!at) { if (/=/.test(line)) note('it is outside any scene', line); continue; }
    const inScene = at.kind === 'scene';
    if (inScene) {
      if ((m = /^say\s*[:=]?\s+(.+)$/i.exec(line))) { at.say = words([at.say, m[1].replace(/^["“]|["”]$/g, '')].filter(Boolean).join(' '), 240); continue; }
      if ((m = /^make\s*[:=]?\s+(.+)$/i.exec(line))) {
        // `arm: cone …`: a part may be given a name, and parts of one name are one
        const names = at.ctx.cost.names, again = () => {      // everything the scene before stood on, to be added to
          if (!before?.make || at.make) return; at.make = [...before.make]; at.parts = [...before.parts]; at.pieces = [...before.pieces]; at.made = before.made; Object.assign(names, last); Object.assign(at.ctx.ways, before.ways); at.old = new Set(before.parts);
        };
        if (at.stand === 'same') again();
        const far = eyed.has(nth) ? MAKE_REACH : undefined;
        for (const piece of m[1].replace(/"[^"]*"/g, (w) => w.replace(/[;|]/g, '')).split('|')) {      // a word may hold what would end the part
          if (/^\s*same\s*$/i.test(piece)) { again(); continue; }
          const nm = /^\s*([a-z][a-z0-9_]{0,23})\s*:\s*(.+)$/i.exec(piece), o = [], got = readMade(nm ? nm[2] : piece, colorOf, o, far)?.[0];
          if (o.length) note('part of this I could not read', o.join(' '));
          if (got?.k === 'math' && (at.make || []).filter((x) => x.k === 'math').length >= MAKE_MAX_MATHS) { note('too many equations', piece); continue; }
          if (!got || (at.make?.length || 0) >= MAKE_MAX_PARTS) { if (got) note('too many parts', piece); continue; }
          const n = Math.max(at.made, at.make?.length || 0), name = nm?.[1].toLowerCase(), said = name && !own(CONST, name) && !READS.includes(name) ? name : null;
          if (name && !said) note(`${name} is a word of mine already, so it cannot be a part`, piece);
          // a part of the scene before, said again, is this one now
          if (said && names[said] && at.old?.has(names[said].n)) { const was = names[said].n; at.old.delete(was); for (let k = at.make.length - 1; k >= 0; k--) if (at.parts[k] === was) { at.make.splice(k, 1); at.parts.splice(k, 1); at.pieces.splice(k, 1); } delete names[said]; }
          if (said && !names[said]) names[said] = { n, at: got.n.slice(got.k === 'tube' ? 1 : 0).slice(0, 3) };
          if (!said && !names[got.k] && !own(FN, got.k)) names[got.k] = { n, at: got.n.slice(got.k === 'tube' ? 1 : 0).slice(0, 3) };   // unnamed, it can be called what it is
          at.pieces.push(tidyPart(nm ? nm[2] : piece, colorOf, far));
          if (said && got.k === 'tube' && !at.ctx.ways[said]) { const w = wayOf(got.n.slice(1)); if (w) at.ctx.ways[said] = w; }
          at.made = n + 1; (at.make ||= []).push(got); (at.parts ||= []).push(said ? names[said].n : n);
        }
        continue;
      }
      if (/^stand\s*[:=]?\s+same$/i.test(line)) { at.ctx.cost.names = { ...last }; if (before) Object.assign(at.ctx.ways, before.ways); }
      if ((m = /^seen\s*[:=]?\s+(.+)$/i.exec(line)) && !/^\s*[-+*/]?=/.test(line.slice(4))) { at.seen = words(m[1].replace(/^["“]|["”]$/g, ''), 160); continue; }      // what is seen, for somebody who cannot see it (holo-told.mjs)
      if ((m = /^stand\s*[:=]?\s+(orb|cloud|body|same)$/i.exec(line))) { at.stand = m[1].toLowerCase(); continue; }
      if ((m = /^room\s*[:=]?\s+(.+)$/i.exec(line))) { const r = /^(?:the\s+)?(?:dark|darkness|nothing|void|empty|black)$/i.test(m[1].trim()) ? DARK : roomOf(m[1].replace(/\s*\(.*$/, '').trim()); if (r) at.room = r; else note('there is no such room', line); continue; }
      if ((m = /^around\s*[:=]?\s+(.+)$/i.exec(line))) {
        for (const piece of m[1].split(/[|;]/)) {
          const said = piece.trim(), hit = /^lightning\b(?:\s+[\d.]+)?\s+at\s+(.+)$/i.exec(said); if (!said) continue;
          if (hit) { for (const v of hit[1].match(/\d*\.?\d+/g) || []) if (at.strikes.length < 8 && at.strikes.every((o) => Math.abs(o - v) >= 1.5)) at.strikes.push(+v); continue; }
          const l = roundLine(said, { colorOf }); if (!l) note('nothing round it is called that', said); else if (at.around.length >= AROUND_MAX) note('too much round it in one scene', said); else at.around.push(l);
        }
        continue;
      }
      if ((m = /^arrive\s*[:=]?\s+(\d+\.?\d*|\.\d+)\s*s?$/i.exec(line))) { at.arrive = +m[1]; continue; }
      if ((m = /^(?:eye|camera)\s*[:=]?\s+(.+?)(?:\s+at\s+(.+))?$/i.exec(line)) && !/^\s*=/.test(m[1])) {
        try { const by = /^by\s+/i.exec(m[1]); at.eye = readEye(by ? m[1].slice(by[0].length) : m[1], m[2], at.ctx); if (by) at.eye.by = true; } catch (e) { if (!(e instanceof Odd)) throw e; note(e.message, line); }
        continue;
      }
    }
    for (const one of line.split(';').map((v) => v.trim()).filter(Boolean)) {   // two on a line, as a programmer writes them
      if (at.lines.length >= HOLO_MAX_LINES) { note('too many lines', one); break; }
      try {
        const st = statement(one, at.ctx); at.lines.push(st); at.src?.push(one);
        // a name for something that is the same for every mote can be read by the eye
        if (st.op === 'set' && !WRITES.includes(st.v)) { const e = swapped(st.e, at.ctx.same); if (!st.cond && reads(e, (v) => EYE_READS.includes(v))) at.ctx.same[st.v] = e; else delete at.ctx.same[st.v]; }
      }
      catch (e) { if (!(e instanceof Odd)) throw e; note(e.message, one); }
    }
  }
  shut();
  // 'same' is the scene before it, which has to be there; and the presence's own body is its own only once
  scenes.forEach((s, i) => { if (s.stand === 'same') { const p = scenes[i - 1] || after; s.stand = p ? p.stand : 'orb'; s.make = p ? p.make : null; s.parts = p ? p.parts : null; } });
  if (!scenes.length && !Object.keys(moves).length) return null;
  return { title: title || scenes.find((s) => s.say)?.say.slice(0, 40) || 'untitled', scenes, sounds, moves, odd, seconds: r2(total), eased, end: scenes.length ? { last, before, around: scenes.at(-1).around, stand: scenes.at(-1).stand, make: scenes.at(-1).make, parts: scenes.at(-1).parts } : after };
}
// A line written again from what was understood of it, and never from how it was written: whatever its presence called
// a value is v1, v2 … here. `called`: the names so far, one map to a scene or a movement.
const plainNum = (v) => String(+(+v).toFixed(6)), LEVEL = Object.fromEntries(BIN.flatMap((ops, l) => ops.map((o) => [o, l + 1])));
function exprText(e, called) {
  const level = (n) => (n.k === 'if' ? 0 : LEVEL[n.k] || (n.k === 'neg' || n.k === 'not' ? 7 : n.k === 'sq' ? 8 : 9));
  const w = (n, least) => (level(n) < least ? `(${exprText(n, called)})` : exprText(n, called)), a = e.a;
  switch (e.k) {
    case 'num': return String(e.v);
    case 'var': return called.get(e.v) || e.v;
    case 'fn': return `${e.f}(${a.map((n) => exprText(n, called)).join(', ')})`;
    case 'if': return `${w(a[0], 1)} ? ${exprText(a[1], called)} : ${exprText(a[2], called)}`;
    case 'neg': return '-' + w(a[0], 7);
    case 'not': return '!' + w(a[0], 7);
    case 'sq': return w(a[0], 9) + '^2';
    default: return `${w(a[0], LEVEL[e.k])} ${e.k} ${w(a[1], LEVEL[e.k] + 1)}`;
  }
}
function lineText(l, called, moveOf) {
  const cond = l.cond ? ` if ${exprText(l.cond, called)}` : '';
  if (l.op === 'do') return `do ${moveOf(l.name)} at ${plainNum(l.at)}${cond}`;
  if (l.op === 'color') return `color ${l.c}${l.by ? ' by ' + exprText(l.by, called) : ''}${cond}`;
  if (l.op === 'turn') return `turn ${l.axis} ${exprText(l.e, called)}${l.at.some(Boolean) ? ' about ' + l.at.map(plainNum).join(' ') : ''}${cond}`;
  if (l.op === 'grow') return `grow ${exprText(l.e, called)} about ${l.at.map(plainNum).join(' ')}${cond}`;
  if (l.op === 'follow') return `follow ${l.way.as} at ${exprText(l.e, called)} about ${l.at.map(plainNum).join(' ')}${cond}`;
  const more = '+-*/'.includes(l.e.k) && l.e.a[0].k === 'var' && l.e.a[0].v === l.v, e = exprText(more ? l.e.a[1] : l.e, called);
  if (!WRITES.includes(l.v) && !called.has(l.v)) called.set(l.v, `v${called.size + 1}`);
  return `${called.get(l.v) || l.v} ${more ? l.e.k : ''}= ${e}${cond}`;
}
/** A film as somebody else may have it (Colin's holograms, shared): its title, its words, and what is seen. It is
 *  written again from what was read, so nothing else can go along: not a note between the lines, a line that failed or
 *  what a movement is for, and not the names its presence gave to parts, movements and values either, which nobody is
 *  shown before they say yes. The movements it does come with it, but for the ones everybody begins with.
 *  → { title, seconds, text, words }, or null. */
export function publicHolo(text, { colorOf, roomOf, kept = {}, first = {} }) {
  const pieces = [], film = readHolo(text, { colorOf, roomOf, kept: { ...first, ...kept }, pieces });
  if (!film?.scenes.length) return null;
  const all = { ...first, ...kept, ...film.moves }, out = [`hologram: ${film.title}`], moved = new Map();
  for (const n of usedBy(film.scenes, all)) {
    if (first[n] && moveText(all[n]) === moveText(first[n])) continue;
    moved.set(n, 'own' + String.fromCharCode(97 + Math.floor(moved.size / 26), 97 + moved.size % 26));
    const called = new Map(); out.push(`movement ${moved.get(n)} ${all[n].seconds}s`, ...all[n].lines.map((l) => '  ' + lineText(l, called)));
  }
  film.scenes.forEach((s, i) => {
    const called = new Map(), used = [...new Set([...s.lines.filter((l) => l.way).map((l) => l.way), ...(s.eye ? [s.eye.from.way, s.eye.to.way] : [])].filter(Boolean))];
    used.forEach((w, k) => { w.as = 'way' + String.fromCharCode(97 + k); });
    if (!i) out.push(...film.sounds.map(soundText));
    out.push(`scene ${s.seconds}s: "${s.say}"`, ...(s.seen ? [`  seen: "${s.seen}"`] : []), ...s.sounds.map((x) => '  ' + soundText(x)), ...pieces[i].map((p, k) => `  make p${s.parts[k]}: ${p}`), ...(s.make && !pieces[i].length ? ['  stand same'] : s.make ? [] : [`  stand ${s.stand}`]),
      ...(s.room ? [`  room ${s.room}`] : []), `  arrive ${s.arrive}s`, ...(s.around.length ? [`  around ${s.around.join(' | ')}`] : []), ...(s.strikes.length ? [`  around lightning at ${s.strikes.join(' ')}`] : []), ...used.map((w) => `  way ${w.as}: ${w.pts.flat().map(plainNum).join(' ')}`), ...(s.eye ? [`  eye ${s.eye.by ? 'by ' : ''}${[s.eye.from, s.eye.to].map((l) => (l.way ? `along ${l.way.as} ${exprText(l.e, called)}` : l.map((e) => exprText(e, called)).join(', '))).join(' at ')}`] : []), ...s.lines.map((l) => '  ' + lineText(l, called, (n) => moved.get(n) || n)));
  });
  const shared = out.join('\n'), back = readHolo(shared, { colorOf, roomOf, kept: first });
  if (shared.length > HOLO_MAX_TEXT || back?.scenes.length !== film.scenes.length || back.odd.length) return null;
  const words = film.scenes.flatMap((s) => [s.say, s.seen, ...(s.make || []).filter((p) => p.k === 'word').map((p) => p.t)]).filter(Boolean);
  return { title: film.title, seconds: film.seconds, text: shared, words: [...new Set(words)] };
}
/** A movement as the text it is kept in. */
export const moveText = (m) => `movement ${m.name} ${m.seconds}s${m.what ? ': ' + m.what : ''}\n  ${m.src.join('\n  ')}`;
/** Movements read from the texts they are kept in. */
export function readMoves(texts, colorOf) {
  const out = {};
  for (const t of (texts || []).slice(0, KEPT_MOVES * 2)) Object.assign(out, readHolo(t, { colorOf })?.moves);
  return out;
}

// ---- how it lives between words ---------------------------------------------
// A film is watched; the rest of the time a body is only there, with someone. This is
// the few lines it goes on doing then, for as long as it likes, until it writes others
// (Colin, 24 Dec 2026: "full control over a particle field ... constantly"). They are
// written once, in a reply, and run on the card every frame, so moving the whole time
// asks nothing more of a mind: what changes from moment to moment comes in by SENSES.
//   x += .4*sin(y0 + t) ; glow = 1 + .3*voice ; when quiet > 30: sigh ; every 20s: glimmer
export const LIVING_MAX = 1200;
const LIVING_LINES = 24, LIVING_RULES = 6;
/** → { lines, rules: [{ name, cond } | { name, every }], src, odd }, or null when none of it can be read. */
export function readLiving(text, { colorOf, luck = null } = {}) {
  const ctx = { colorOf, vars: new Set(), cost: { nodes: 0, noise: 0, names: Object.create(null), live: true, luck }, scene: false, moves: {}, dos: 0 };
  const lines = [], rules = [], src = [], odd = [];
  for (const raw of String(text || '').slice(0, LIVING_MAX).split(/[\n;]/)) {
    const one = clean(raw); if (!one) continue;
    try {
      const m = /^when\s+(.+?)\s*(?::|\bdo\b)\s*(?:do\s+)?~?([a-z]{2,14})~?$/i.exec(one), n = /^every\s+(\d+(?:\.\d+)?)\s*s?(?:ec(?:onds?)?)?\s*(?::|\bdo\b)\s*(?:do\s+)?~?([a-z]{2,14})~?$/i.exec(one);
      if (m || n) {
        if (rules.length >= LIVING_RULES) throw new Odd('too many movements to watch for');
        rules.push(m ? { name: m[2].toLowerCase(), cond: readExpr(m[1], ctx.vars, ctx.cost) } : { name: n[2].toLowerCase(), every: clampN(+n[1], 5, 3600) });
      } else {
        if (lines.length >= LIVING_LINES) throw new Odd('too many lines');
        lines.push(statement(one, ctx));
      }
      src.push(one);
    } catch (e) { if (!(e instanceof Odd)) throw e; if (odd.length < 12) odd.push(`${e.message}: ${words(one, 80)}`); }
  }
  return lines.length || rules.length ? { lines, rules, src: src.join('; '), odd } : null;
}
// What a film can read besides, when none of its own names is that word: its sound as it is struck (holo-sound.mjs), and a
// finger or a pointer on it, and where.
// And a voice, its own or theirs, while they talk over it. And music, or whatever else can be heard, as song.mjs has it.
const HERE = ['beat', 'tune', 'near', 'nx', 'ny', 'nz', 'voice', 'them', 'loud', 'low', 'high', 'hit', 'ox', 'oy', 'oz', 'drawn'];
/** Somebody touching a film, for its rehearsal. */
export const touching = (t) => { const u = (t + 5) % 6; return { near: u < 4 ? Math.min(1, u * 3) : Math.max(0, 1 - (u - 4) * 3), nx: 5 * Math.sin(t * 1.7), ny: 4 * Math.cos(t * 1.1), nz: 0 }; };
/** Is a rule's condition so, now? m: t and the senses. */
export const isSo = (e, m) => value(e, m) > 0.5;
/** Talk for a rehearsal: a voice in syllables, then the other's, a silence, a finger that comes and goes, a face that smiles. */
export function talk(t) {
  const beat = 0.5 + 0.5 * Math.sin(t * 28), say = t % 24, on = (a, b) => (say >= a && say < b ? 1 : 0);
  return { voice: on(0, 9) * Math.min(1, t % 24 / 6 + 0.1) * (0.88 + 0.12 * beat), them: on(10, 17) * Math.min(1, (say - 10) / 5 + 0.1) * (0.88 + 0.12 * beat), thinking: on(17, 20), near: on(5, 14), nx: 4 * Math.sin(t), ny: 3 * Math.cos(t * 0.7), quiet: Math.max(0, say - 20),
    face: on(2, 22), facex: 5 * Math.sin(t * 0.9), facey: 3 * Math.cos(t * 1.3), mood: 0.5 + 0.5 * Math.sin(t * 0.4), hour: t % 24, back: Math.max(0, 1 - say / 8), smile: on(4, 20) * (0.5 + 0.5 * Math.sin(t * 2.2)), close: on(6, 18) * (0.5 - 0.5 * Math.cos(t * 1.1)) };
}
export function livingGlsl(was, now) {
  const fn = (n, l) => `void ${n}(${ARGS}){\n  ${l ? body(l.lines) : ''}\n}`;
  return [LIB, 'uniform vec4 uSense; uniform vec3 uWhere, uFace, uSelf; uniform vec2 uFaceAt;', fn('lvWas', was), fn('lvNow', now)].join('\n');
}

// ---- the same arithmetic, here ---------------------------------------------
// The tests, and the rehearsal below, run it on a few hundred motes.
const hash = (n) => { let h = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const cell = (x, y, z) => hash((Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) >>> 0);
export function noise(x, y, z) {
  const f = [x, y, z].map((v) => Math.floor(clampN(S(v), -1e6, 1e6))), u = [x, y, z].map((v, k) => { const d = clampN(S(v), -1e6, 1e6) - f[k]; return d * d * d * (d * (d * 6 - 15) + 10); });
  let out = 0;
  for (let c = 0; c < 8; c++) { const a = c & 1, b = (c >> 1) & 1, d = c >> 2; out += cell(f[0] + a, f[1] + b, f[2] + d) * (a ? u[0] : 1 - u[0]) * (b ? u[1] : 1 - u[1]) * (d ? u[2] : 1 - u[2]); }
  return out * 2 - 1;
}
FN.noise[1] = noise;
const div = (a, b) => a / (Math.abs(b) < 1e-5 ? (b < 0 ? -1e-5 : 1e-5) : b);
// Each piece of arithmetic is made into a function once and kept, for a rehearsal asks the same ones a hundred thousand times.
const made = new WeakMap();
function value(e, m) { let f = made.get(e); if (!f) made.set(e, f = asFn(e)); return f(m); }
function asFn(e) {
  if (e.k === 'num') { const v = e.v; return () => v; }
  if (e.k === 'var') { const v = e.v; return (m) => m[v]; }
  const [x, y, z] = e.a.map(asFn);
  switch (e.k) {
    case 'if': return (m) => (x(m) > 0.5 ? y(m) : z(m));
    case 'neg': return (m) => -x(m); case 'not': return (m) => (x(m) > 0.5 ? 0 : 1); case 'sq': return (m) => { const v = x(m); return v * v; };
    case 'fn': { if (e.f === 'song') return (m) => (typeof m.song === 'function' ? m.song(clampN(x(m), 0, 1), clampN(y(m), 0, 3)) : 0); if (LINE.includes(e.f)) { const n = LINE.indexOf(e.f); return (m) => roadAt(m, x(m), n); } const f = FN[e.f][1]; return z ? (m) => f(x(m), y(m), z(m)) : y ? (m) => f(x(m), y(m)) : (m) => f(x(m)); }
    case '+': return (m) => x(m) + y(m); case '-': return (m) => x(m) - y(m); case '*': return (m) => x(m) * y(m); case '/': return (m) => div(x(m), y(m)); case '%': return (m) => FN.mod[1](x(m), y(m));
    case '<': return (m) => +(x(m) < y(m)); case '>': return (m) => +(x(m) > y(m)); case '<=': return (m) => +(x(m) <= y(m)); case '>=': return (m) => +(x(m) >= y(m));
    case '==': return (m) => +(Math.abs(x(m) - y(m)) < 0.01); case '!=': return (m) => +(Math.abs(x(m) - y(m)) >= 0.01);
    case '&&': return (m) => { const p = x(m), q = y(m); return +(p > 0.5 && q > 0.5); }; default: return (m) => { const p = x(m), q = y(m); return +(p > 0.5 || q > 0.5); };
  }
}
export const RGB = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255);
const NEXT = { x: ['y', 'z'], y: ['z', 'x'], z: ['x', 'y'] };
/** How much of a movement is on, s its progress: nothing at either end, so it begins and ends wherever the body is. */
export const swell = (s) => smooth(0, 0.14, s) * (1 - smooth(0.7, 1, s));
const KEEP = [...WRITES];
function run(lines, m, moves) {
  for (const l of lines) {
    if (l.op === 'do') {
      const mv = moves[l.name]; if (!mv) continue;
      const s = (m.t - l.at) / mv.seconds;
      if (s <= 0 || s >= 1 || (l.cond && !(value(l.cond, m) > 0.5))) continue;
      const n = { ...m, t: m.t - l.at, s, seconds: mv.seconds, x0: m.x, y0: m.y, z0: m.z }, e = swell(s);
      run(mv.lines, n, moves);
      const hued = n.hue > -5 && m.hue <= -5;   // a hue where there was none is a colour, blended as one
      if (hued) { [n.red, n.green, n.blue] = wheel(n); n.hue = m.hue; }
      else if (n.hue <= -5 && m.hue > -5) { [m.red, m.green, m.blue] = wheel(m); m.hue = n.hue; }
      for (const k of KEEP) m[k] += (S(n[k]) - m[k]) * e;
      continue;
    }
    if (l.cond && !(value(l.cond, m) > 0.5)) continue;
    if (l.op === 'set') m[l.v] = value(l.e, m);
    else if (l.op === 'turn') {
      const a = value(l.e, m), c = Math.cos(a), s = Math.sin(a), [u, v] = NEXT[l.axis], k = { x: 0, y: 1, z: 2 };
      const p = m[u] - l.at[k[u]], q = m[v] - l.at[k[v]];
      m[u] = l.at[k[u]] + c * p - s * q; m[v] = l.at[k[v]] + s * p + c * q;
    } else if (l.op === 'grow') { const g = clampN(S(value(l.e, m)), -50, 50); m.x = l.at[0] + (m.x - l.at[0]) * g; m.y = l.at[1] + (m.y - l.at[1]) * g; m.z = l.at[2] + (m.z - l.at[2]) * g;
    } else if (l.op === 'follow') { [m.x, m.y, m.z] = ride(l.way, value(l.e, m), [m.x - l.at[0], m.y - l.at[1], m.z - l.at[2]]);
    } else if (l.op === 'color') { const by = l.by ? clampN(value(l.by, m), 0, 1) : 1; if (by > 0 && m.hue > -5) [m.red, m.green, m.blue] = wheel(m); RGB(l.c).forEach((v, k) => { const n = ['red', 'green', 'blue'][k]; m[n] += (v - m[n]) * by; }); if (by > 0) m.hue = -9; }
  }
}
function wheel(m) { const h = m.hue - Math.floor(m.hue), s = clampN(m.sat, 0, 1); return [0, 2 / 3, 1 / 3].map((o) => { const v = clampN(Math.abs(((h + o) % 1) * 6 - 3) - 1, 0, 1); return 1 + (v - 1) * s; }); }
/** One mote, at one moment. `at`: its place in the stand and what it is there. */
export function moteAt(lines, moves, { id, count, t, seconds, at, sense = null }) {
  const m = { t, seconds, s: clampN(t / seconds, 0, 1), i: id / Math.max(1, count - 1), r: hash(id + 11), q: hash(id + 70001), w: hash(id + 140009),
    part: at.part || 0, x: at.x, y: at.y, z: at.z, x0: at.x, y0: at.y, z0: at.z, red: at.c[0], green: at.c[1], blue: at.c[2], hue: -9, sat: 0.85, glow: 1, size: 1, show: 1, ...sense };
  run(lines, m, moves);
  const c = m.hue > -5 ? wheel(m) : [m.red, m.green, m.blue], ok = Number.isFinite(m.x + m.y + m.z);
  return { x: ok ? m.x : at.x, y: ok ? m.y : at.y, z: ok ? m.z : at.z, c: c.map((v) => clampN(S(v), 0, 1)), glow: clampN(S(m.glow), 0, 2.5), size: clampN(S(m.size), 0, 4), show: clampN(S(m.show), 0, 1) };
}

// What is built inside something else has none of its skin in there: an arm in a shoulder. But a boat is built round 0 0 0, where
// the tower is, and then rides away, and it had a hole in it the shape of the tower (25 December 2026). So parts that are moved
// to different places are told apart: how far each of them goes, at three moments. null when they all keep together.
export function goes(scene, moves) {
  if (scene.stand !== 'make' || !scene.make || scene.make.length < 2) return null;
  const all = scene.make.map((p, i) => { const [x, y, z] = p.n.slice(p.k === 'tube' ? 1 : 0); return [0.2, 0.5, 0.8].flatMap((s) => { const m = moteAt(scene.lines, moves, { id: 7, count: 100, t: s * scene.seconds, seconds: scene.seconds, at: { x, y, z, part: scene.parts?.[i] ?? i, c: [1, 1, 1] } }); return [m.x - x, m.y - y, m.z - z].map((v) => (Number.isFinite(v) ? Math.round(v) : 0)); }); });
  return all.some((d) => d.some((v, k) => Math.abs(v - all[0][k]) > 1.5)) ? all : null;
}
// ---- the rehearsal ---------------------------------------------------------
// It is all written before anyone sees it, so it is all looked at first: does it
// stay on the stage, and does it flash. The first is mended by standing further
// back. The second (light over a good part of the field going up and down more
// than three times a second: WCAG 2.3.1, as score.js flashPeriod holds the
// flashes to) is mended by holding that scene's light still.
export const BANDS = 6;
const HALF = Math.tan(Math.PI / 8);       // half of what is seen from top to bottom, at one away
const inView = (eye, m) => { const d = [m.x - eye.at[0], m.y - eye.at[1], m.z - eye.at[2]], [a, b, c] = eye.q.map((r) => r[0] * d[0] + r[1] * d[1] + r[2] * d[2]); return c < -0.8 && Math.abs(b) < -c * HALF && Math.abs(a) < -c * HALF * 1.3 ? { across: a / (-c * HALF), up: b / (-c * HALF), away: -c } : null; };
// A light meter, for a scene with an eye of its own (25 December 2026). Motes add up: a whale seen from close by was a white blot
// with no shape in it, and the sea it left behind was too faint to see. So the picture is laid out in squares, the light in each is
// added up, and the scene is turned down or up toward what reads well (WELL, found by looking at ten films). Only half the way
// there: what it wrote as dim stays dimmer than what it wrote as bright. But for a blaze, which is all the way: forty dragons
// packed into a band were fourteen seconds of plain white.
const LEFT = 0.12;                        // of all of it that was ever in the picture: with less than that, a few sparks after a burst, it is over
const SQUARES = 5, WELL = 0.6;
const SEATED = { at: [0, 0, SEAT], q: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] };
/** `at(id)`: the mote's place in the scene's stand. → { fit, still, blind, gone }. blind: its eye would see next to nothing for
 *  most of it. gone: when the last of it has left the picture for good, if that is well before its end. */
export function rehearse(...a) { const r = rehearsing(...a); for (;;) { const v = r.next(); if (v.done) return v.value; } }
/** The same, a little at a time, for a page that is drawing something meanwhile. */
export function* rehearsing(scene, moves, at, count, motes = 180) {
  const n = Math.min(motes, count), dt = 0.05, steps = Math.min(640, Math.ceil((scene.seconds + 1) / dt));
  const ids = Array.from({ length: n }, (_, k) => Math.floor((k + 0.5) * count / n)), far = [], light = Array.from({ length: BANDS + 1 }, () => []), red = Array.from({ length: BANDS + 1 }, () => []), saw = [], glare = [], sat = []; let seen = -1, most = 0, brightest = 0;     // sat: where everything that is lit is, for one that is seen from the seat
  // how many motes between one rest and the next: about a millisecond of work, however heavy the scene
  const rest = Math.max(1, Math.floor(4000 / scene.lines.reduce((w, l) => w + (l.op === 'do' && !moves[l.name] ? 1 : lineWork(l, moves)), 20)));
  for (let j = 0; j < steps; j++) {
    const sum = new Float64Array(BANDS + 1), deep = new Float64Array(BANDS + 1), t = j * dt + ((j * 0.618034) % 1 - 0.5) * dt * (j ? 1 : 0), sense = scene.sense?.(t), eye = j % 8 === 0 ? eyeAt(scene, t) : null; const looks = j % 8 === 0 ? [] : null; let in_ = 0, lit = 0, there = 0; const cells = new Map();
    for (const [k, id] of ids.entries()) {
      if (k && k % rest === 0) yield;
      const m = moteAt(scene.lines, moves, { id, count, t, seconds: scene.seconds, at: at(id), sense });
      const l = (0.21 * m.c[0] + 0.72 * m.c[1] + 0.07 * m.c[2]) * Math.min(1, m.glow) * m.show * Math.min(1.5, m.size * m.size);
      sum[Math.floor(k / n * BANDS)] += l * BANDS / n; sum[BANDS] += l / n; const r = Math.max(0, m.c[0] - m.c[1] - m.c[2]) * Math.min(1, m.glow) * m.show; deep[Math.floor(k / n * BANDS)] += r * BANDS / n; deep[BANDS] += r / n;
      if (j % 8 === 0 && m.show > 0.05 && m.size > 0.05) { far.push(Math.hypot(m.x, m.y, m.z)); lit += 1; const v = eye && inView(eye, m); if (m.glow > 0.05) { if (v) there += 1; else if (!eye) looks.push([m.x, m.y, m.z]); }
        if (v) {
          in_ += 1; const near = Math.min(1, v.away / SEAT), wide = Math.min(4, m.size) * (scene.grain ?? 1) * (0.45 * Math.sqrt(near) + 0.55) / v.away, c = Math.floor(v.across * SQUARES) * 100 + Math.floor(v.up * SQUARES);
          cells.set(c, (cells.get(c) || 0) + (0.21 * m.c[0] + 0.72 * m.c[1] + 0.07 * m.c[2]) * Math.min(2.5, m.glow) * m.show * wide * wide * count / n);
        }
      }
    }
    most = Math.max(most, there); let shine = 0; for (const v of cells.values()) shine += v; brightest = Math.max(brightest, shine); if (there > Math.max(n * 0.03, most * LEFT) && (!eye || shine > brightest * 0.08)) seen = t; if (looks && !eye) sat.push(looks);
    light.forEach((b, k) => { b.push(sum[k]); red[k].push(deep[k]); }); if (eye && lit) { saw.push(in_ / lit); let a = 0, b = 0; for (const v of cells.values()) { a += v * v; b += v; } glare.push(b ? a / b : 0); }
    yield;
  }
  far.sort((a, b) => a - b);
  // Walking in from the side and a hill whose foot is out of sight are how scenes are made. It is
  // brought in only when nearly all of it is out where nobody can see it.
  const reach = far.length ? far[Math.floor(far.length * 0.25)] : 0;
  // a scene with an eye of its own says how far off everything is; one that looks at nothing for more than half of it is seen from the seat
  saw.sort((a, b) => a - b); const blind = saw.length > 0 && saw[saw.length >> 1] < 0.03;
  const lit_ = glare.filter((v) => v > 0).sort((a, b) => a - b), g = lit_[lit_.length >> 1] || 0,      // the light there is, while there is any
    meter = g ? r2(clampN(Math.min(Math.sqrt(WELL / g), 1.35 / g), 0.05, 1.7)) : 1, up = Math.max(1, meter);
  // from the seat it is seen as far off as that puts it
  const back = reach > 9 ? 8 / reach : 1; sat.forEach((at, k) => { const there = at.filter(([x, y, z]) => inView(SEATED, { x: x * back, y: y * back, z: z * back })).length; most = Math.max(most, there); if (there > Math.max(n * 0.03, most * LEFT)) seen = k * 8 * dt; });
  const gone = seen >= 2 && seen < scene.seconds - 2 ? r2(seen + 0.8) : 0;
  return { ...(gone ? { gone } : {}), fit: scene.eye && !blind ? 1 : reach > 9 ? r2(8 / reach) : 1, ...(blind ? { blind } : {}), ...(meter !== 1 ? { meter } : {}), still: light.some((b) => flashes(up > 1 ? b.map((v) => v * up) : b, dt) > 3) || red.some((b) => flashes(b, dt, DEEP) > 3), ...(shaken(scene) ? { steady: true } : {}) };
}
const DEEP = 0.07;                        // of deep red, the worst of them, less of a change is a flash
/** Does its eye shake? A picture that jumps from one place to another and back is a flash of everything in it, and hard on anybody
 *  who is easily made giddy. Five places are followed across the picture; one that would shake is seen from one place and stays. */
export function shaken(scene) {
  if (!scene.eye) return false;
  const dt = 1 / 30, n = Math.min(960, Math.ceil(scene.seconds / dt)), marks = [[0, 0, 0], [8, 0, 0], [-8, 3, 0], [0, 6, -6], [0, -5, 8]], tracks = marks.map(() => [[], []]); let was = null, cuts = [];
  for (let j = 0; j < n; j++) {
    const t = j * dt + ((j * 0.618034) % 1 - 0.5) * dt * (j ? 1 : 0), e = eyeAt(scene, Math.max(0, t), { beat: scene.sense?.(t).beat || 0 });
    marks.forEach((m, i) => { const d = m.map((v, k) => v - e.at[k]), [a, b, c] = e.q.map((r) => r[0] * d[0] + r[1] * d[1] + r[2] * d[2]), z = Math.max(0.5, -c); tracks[i][0].push(clampN(a / (z * HALF), -2, 2)); tracks[i][1].push(clampN(b / (z * HALF), -2, 2)); });
    if (was && (e.q[2].reduce((s, v, k) => s + v * was.q[2][k], 0) < 0.97 || Math.hypot(...e.at.map((v, k) => v - was.at[k])) > 0.2 * Math.max(4, e.dist))) cuts.push(t);      // fourteen degrees, or a fifth of the way there, from one look to the next
    was = e;
  }
  return cuts.some((t, i) => cuts[i + 3] - t < 1) || tracks.filter((xy) => xy.some((v) => flashes(v, dt, 0.25) > 3)).length > 1;
}
// The most flashes in any one second: a flash is a rise and a fall, each a tenth of full light or more.
export function flashes(light, dt, least = 0.1) {
  let lo = light[0], hi = light[0], dir = 0; const turns = [];      // since the last turn: the darkest and the brightest
  light.forEach((v, j) => {
    lo = Math.min(lo, v); hi = Math.max(hi, v);
    if (dir <= 0 && v - lo >= least) { dir = 1; hi = v; turns.push(j * dt); }
    else if (dir >= 0 && hi - v >= least) { dir = -1; lo = v; turns.push(j * dt); }
  });
  let most = 0;
  for (let a = 0, b = 0; b < turns.length; b++) { while (turns[b] - turns[a] >= 1) a += 1; most = Math.max(most, b - a + 1); }
  return most / 2;
}

// ---- for the card ----------------------------------------------------------
const num = (v) => { const s = String(+(+v).toPrecision(8)); return /[.e]/.test(s) ? s : s + '.0'; };
function gl(e, names) {
  if (e.k === 'num') return e.v < 0 ? `(${num(e.v)})` : num(e.v);
  if (e.k === 'var') return names.get(e.v) || GL[e.v];
  const a = e.a.map((x) => gl(x, names)), b = (s) => `(${s}?1.0:0.0)`;
  switch (e.k) {
    case 'if': return `(${a[0]}>0.5?${a[1]}:${a[2]})`;
    case 'neg': return `(-${a[0]})`; case 'not': return b(`${a[0]}<=0.5`); case 'sq': return `hSq(${a[0]})`;
    case 'fn': return `${FN[e.f][2]}(${a.join(',')})`;
    case '/': return `hDiv(${a[0]},${a[1]})`; case '%': return `hMod(${a[0]},${a[1]})`;
    case '==': return b(`abs(${a[0]}-${a[1]})<0.01`); case '!=': return b(`abs(${a[0]}-${a[1]})>=0.01`);
    case '&&': return b(`${a[0]}>0.5&&${a[1]}>0.5`); case '||': return b(`${a[0]}>0.5||${a[1]}>0.5`);
    case '<': case '>': case '<=': case '>=': return b(`${a[0]}${e.k}${a[1]}`);
    default: return `(${a[0]}${e.k}${a[1]})`;
  }
}
const ARGS = 'float t, float s, float dur, float uI, vec3 uR, vec4 B, inout vec3 P, inout vec3 C, inout vec2 H, inout vec3 E, inout float K';
const PASS = 't, s, dur, uI, uR, B, P, C, H, E, K';
function body(lines) {
  const names = new Map(), out = [];
  for (const l of lines) {
    const c = l.cond ? `if(${gl(l.cond, names)}>0.5)` : '';
    if (l.op === 'set') {
      const e = gl(l.e, names);
      // its own value, even one called what a sense is called (a scene's `face = 2` was written into the face's own uniform)
      if (!names.has(l.v) && !WRITES.includes(l.v)) { names.set(l.v, 'v' + names.size); out.push(`float ${names.get(l.v)}=${e};`); }
      else out.push(`${c}{${names.get(l.v) || GL[l.v]}=${e};${/^(red|green|blue|hue|sat)$/.test(l.v) ? 'K=1.0;' : ''}}`);
    } else if (l.op === 'turn') out.push(`${c}{P=hTurn${l.axis}(P,${gl(l.e, names)},vec3(${l.at.map(num).join(',')}));}`);
    else if (l.op === 'grow') out.push(`${c}{vec3 o=vec3(${l.at.map(num).join(',')});P=o+(P-o)*clamp(${gl(l.e, names)},-50.0,50.0);}`);
    else if (l.op === 'follow') {
      const n = WAY - 1, k = (d) => (l.way.round ? `(j+${d + n})%${n}` : `clamp(j+${d},0,${n})`);
      out.push(`${c}{const vec3 W[${WAY}]=vec3[${WAY}](${l.way.pts.map((p) => `vec3(${p.map(num).join(',')})`).join(',')});float u=${gl(l.e, names)};float f=${l.way.round ? 'fract(u)' : 'clamp(u,0.0,1.0)'}*${n}.0;int j=min(${n - 1},int(f));P=hRide(W[${k(-1)}],W[${k(0)}],W[${k(1)}],W[${k(2)}],f-float(j),P-vec3(${l.at.map(num).join(',')}));}`);
    }
    else if (l.op === 'color') out.push(`${c}{float b=${l.by ? `clamp(${gl(l.by, names)},0.0,1.0)` : '1.0'};if(b>0.0){if(H.x>-5.0)C=hWheel(H);C=mix(C,vec3(${RGB(l.c).map(num).join(',')}),b);H.x=-9.0;K=max(K,b);}}`);
    else if (l.op === 'do') out.push(`${c}{do_${l.name}(t-${num(l.at)}, uI, uR, B.w, P, C, H, E, K);}`);
  }
  return out.join('\n  ');
}
// A movement as a function of whatever the mote already is, faded in and out.
const moveGlsl = (m) => `void mv_${m.name}(${ARGS}){\n  ${body(m.lines)}\n}
void do_${m.name}(float t, float uI, vec3 uR, float part, inout vec3 P0, inout vec3 C0, inout vec2 H0, inout vec3 E0, inout float K0){
  float dur=${num(m.seconds)}, s=t/dur; if(s<=0.0||s>=1.0) return;
  vec3 P=P0, C=C0, E=E0; vec2 H=H0; float K=0.0; vec4 B=vec4(P0,part);
  mv_${m.name}(${PASS});
  float e=hSmooth(0.0,0.14,s)*(1.0-hSmooth(0.7,1.0,s));
  if(H.x>-5.0&&H0.x<=-5.0){C=hWheel(H);H=H0;}
  else if(H.x<=-5.0&&H0.x>-5.0){C0=hWheel(H0);H0=H;}
  if(!(dot(P,P)<1e6)) P=P0;
  P0=mix(P0,P,e); C0=mix(C0,C,e); E0=mix(E0,E,e); H0=mix(H0,H,e); K0=max(K0,K*e);
}`;
export const LIB = /* glsl */`
float gBeat = 0.0, gTune = 0.0;
float hSq(float a){return a*a;}
float hDiv(float a,float b){return a/(abs(b)<1e-5?(b<0.0?-1e-5:1e-5):b);}
float hMod(float a,float b){float d=abs(b)<1e-5?1e-5:b;return a-d*floor(a/d);}
float hTan(float a){return clamp(tan(a),-50.0,50.0);}
float hAtan(float a,float b){return (a==0.0&&b==0.0)?0.0:atan(a,b);}
float hSqrt(float a){return sqrt(max(0.0,a));}
float hExp(float a){return exp(min(20.0,a));}
float hPow(float a,float b){float x=abs(a);return x<1e-9?(b<=0.0?(b==0.0?1.0:0.0):0.0):pow(x,b);}
float hClamp(float x,float a,float b){return min(max(x,a),b);}
float hSmooth(float a,float b,float x){float d=b-a;float u=clamp((x-a)/(abs(d)<1e-5?1e-5:d),0.0,1.0);return u*u*(3.0-2.0*u);}
float hLen(float a,float b,float c){return length(vec3(a,b,c));}
float hHash(uint n){uint h=(n^(n>>15u))*0x2c1b3c6du;h=(h^(h>>12u))*0x297a2d39u;h=h^(h>>15u);return float(h>>8u)/16777216.0;}
float hCell(ivec3 c){uvec3 u=uvec3(c);return hHash((u.x*73856093u)^(u.y*19349663u)^(u.z*83492791u));}
float hNoise(float x,float y,float z){vec3 p=clamp(vec3(x,y,z),-1e6,1e6),f=floor(p),d=p-f,u=d*d*d*(d*(d*6.0-15.0)+10.0);ivec3 c=ivec3(f);
  float a=mix(mix(hCell(c),hCell(c+ivec3(1,0,0)),u.x),mix(hCell(c+ivec3(0,1,0)),hCell(c+ivec3(1,1,0)),u.x),u.y);
  float b=mix(mix(hCell(c+ivec3(0,0,1)),hCell(c+ivec3(1,0,1)),u.x),mix(hCell(c+ivec3(0,1,1)),hCell(c+ivec3(1,1,1)),u.x),u.y);
  return mix(a,b,u.z)*2.0-1.0;}
vec3 hTurnx(vec3 p,float a,vec3 o){p-=o;float c=cos(a),s=sin(a);return o+vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
vec3 hTurny(vec3 p,float a,vec3 o){p-=o;float c=cos(a),s=sin(a);return o+vec3(s*p.z+c*p.x,p.y,c*p.z-s*p.x);}
vec3 hTurnz(vec3 p,float a,vec3 o){p-=o;float c=cos(a),s=sin(a);return o+vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
vec3 hRide(vec3 a,vec3 b,vec3 c,vec3 d,float g,vec3 o){vec3 A=c-a,B=2.0*a-5.0*b+4.0*c-d,C=3.0*b-a-3.0*c+d;
  vec3 p=b+0.5*(A*g+B*g*g+C*g*g*g),f=0.5*(A+2.0*B*g+3.0*C*g*g);f/=max(length(f),1e-6);vec3 z=cross(f,vec3(-0.05,1.0,0.0));z/=max(length(z),1e-6);return p+f*o.x+cross(z,f)*o.y+z*o.z;}
vec3 hWheel(vec2 h){vec3 k=abs(fract(h.xxx+vec3(0.0,2.0/3.0,1.0/3.0))*6.0-3.0);return mix(vec3(1.0),clamp(k-1.0,0.0,1.0),clamp(h.y,0.0,1.0));}`;
// what is heard: a row of sixteen bands for each of the last moments, round and round (song.mjs)
export const SONG_LIB = `uniform highp sampler2D uSong; uniform float uSongAt, uSongOn; uniform vec4 uMusic;
float hSong(float f,float ago){return textureLod(uSong,vec2((clamp(f,0.0,1.0)*${SONG_BANDS - 1}.0+0.5)/${SONG_BANDS}.0,fract((uSongAt-1.0-clamp(ago,0.0,3.0)*${SONG_RATE}.0+0.5)/${SONG_ROWS}.0)),0.0).r;}`;
// the line in the air: uGlass takes a place on the glass they drew on to where that is in the scene, for the scene that is on and the one it leaves
export const ROAD_LIB = `uniform highp sampler2D uRoad; uniform float uDrawn; uniform mat4 uGlass[2]; int gEye = 0;
vec2 hDrawn(float u){float f=clamp(u,0.0,1.0)*${ROAD_N - 1}.0;int i=min(${ROAD_N - 2},int(f));vec4 a=texelFetch(uRoad,ivec2(i,0),0),b=texelFetch(uRoad,ivec2(i+1,0),0);f-=float(i);return a.z>0.5?(f<0.5?a.xy:b.xy):mix(a.xy,b.xy,f);}
vec3 hRoad(float u){u=clamp(u,0.0,1.0);vec3 a=vec3((u-0.5)*17.0,2.2*sin(u*6.2831853),0.0);return uDrawn>0.0?mix(a,(uGlass[gEye]*vec4(hDrawn(u),0.0,1.0)).xyz,uDrawn):a;}
float hLx(float u){return hRoad(u).x;}float hLy(float u){return hRoad(u).y;}float hLz(float u){return hRoad(u).z;}`;
const usedBy = (scenes, moves) => [...new Set(scenes.flatMap((s) => s.lines.filter((l) => l.op === 'do').map((l) => l.name)))].filter((n) => moves[n]);
/** The scenes as shader functions, and `hScene(k, …)` to call the k-th. */
export function holoGlsl(holo, moves, from = 0) {     // from: only the scenes from this one on
  const S_ = holo.scenes.slice(from), at = (k) => k + from;
  return [LIB, SONG_LIB, ROAD_LIB, ...usedBy(S_, moves).map((n) => moveGlsl(moves[n])), ...S_.map((s, k) => `void sc_${at(k)}(${ARGS}){\n  ${body(s.lines)}\n}`),
    `void hScene(int k, ${ARGS}){\n  ${S_.map((_, k) => `if(k==${at(k)}){sc_${at(k)}(${PASS});return;}`).join('\n  ')}\n}`].join('\n');
}
/** Every kept movement as one program, and `hMove(k, …)` for the k-th of `names`. */
export function movesGlsl(moves, names) {
  return [LIB, ...names.map((n) => moveGlsl(moves[n])),
    `void hMove(int k, float t, float uI, vec3 uR, float part, inout vec3 P, inout vec3 C, inout vec2 H, inout vec3 E, inout float K){\n  ${names.map((n, k) => `if(k==${k}){do_${n}(t,uI,uR,part,P,C,H,E,K);return;}`).join('\n  ')}\n}`].join('\n');
}

// ---- where the film is -----------------------------------------------------
/** At second T: which scene, how far into it, and the one it is still leaving. Pure, so it can be
 *  scrubbed either way and is the same for everyone who watches. */
/** How long a scene is on: `until`, when it was left early for something newer (holo-flow.js). Its own `s` goes on as it was. */
export const lasts = (s) => s.until ?? s.seconds;
export function whereAt(holo, T) {
  let from = 0, k = 0;
  while (k < holo.scenes.length - 1 && T >= from + lasts(holo.scenes[k])) { from += lasts(holo.scenes[k]); k += 1; }
  const s = holo.scenes[k], t = Math.max(0, T - from), arriving = k > 0 && t < s.arrive;
  return { k, t, from, was: arriving ? k - 1 : -1, wasT: arriving ? t + lasts(holo.scenes[k - 1]) : 0, go: arriving ? t / s.arrive : 1 };
}

// The arithmetic by itself, for places (place.mjs): on the card, here, and what the card needs to know for it.
export { gl as exprGlsl, value as exprValue, LIB as EXPR_LIB, GL as WHERE };
