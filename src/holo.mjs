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
import { readSound, settled, soundText, SOUNDS_MAX } from './holo-sound.mjs';
import { tidyPart, MAKE_MAX_PARTS, MAKE_MAX_MATHS, readMade } from './make.mjs';

export const HOLO_MAX_TEXT = 16000;
export const HOLO_MAX_SCENES = 12;
export const HOLO_MAX_SECONDS = 90;
export const HOLO_MAX_LINES = 48;        // statements in one scene or movement
// HOW MUCH ONE FILM MAY ASK OF WHOEVER WATCHES IT (24 Dec 2026). A scene may do six movements and each may be as long as
// a scene, so a few lines could keep another person's phone busy for minutes before the film began. Counted in pieces of
// arithmetic a mote, times the seconds they are on. The heaviest real film so far is under 10,000.
export const HOLO_MAX_WORK = 40000;
const NOISE_WORK = 20;
const weightOf = (e) => (!e ? 0 : (e.f === 'noise' ? NOISE_WORK : 1) + (e.a || []).reduce((n, x) => n + weightOf(x), 0));
const lineWork = (l, moves) => 1 + weightOf(l.e) + weightOf(l.cond) + weightOf(l.by) + (l.op === 'do' ? moves[l.name].lines.reduce((n, x) => n + lineWork(x, moves), 0) : 0);
const MAX_NODES = 1400, MAX_NOISE = 8, MAX_VARS = 24, MAX_DEPTH = 40, MAX_DOS = 6;
export const MOVE_MIN = 0.4, MOVE_MAX = 8, KEPT_MOVES = 32;
const clampN = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const r2 = (v) => Math.round(v * 100) / 100;

// ---- the arithmetic --------------------------------------------------------
// Everything is a float; true is 1. Each word here has two halves that must say
// the same thing, one for the card and one for the tests and the rehearsal.
const S = (n) => (Number.isFinite(n) ? n : 0);
const smooth = (a, b, x) => { const u = clampN((x - a) / (Math.abs(b - a) < 1e-5 ? 1e-5 : b - a), 0, 1); return u * u * (3 - 2 * u); };
const FN = {
  sin: [1, Math.sin, 'sin'], cos: [1, Math.cos, 'cos'], tan: [1, (a) => clampN(Math.tan(a), -50, 50), 'hTan'],
  atan: [2, Math.atan2, 'hAtan'], abs: [1, Math.abs, 'abs'], sign: [1, Math.sign, 'sign'], floor: [1, Math.floor, 'floor'],
  fract: [1, (a) => a - Math.floor(a), 'fract'], sqrt: [1, (a) => Math.sqrt(Math.max(0, a)), 'hSqrt'], exp: [1, (a) => Math.exp(Math.min(20, a)), 'hExp'],
  pow: [2, (a, b) => S(Math.pow(Math.abs(a), b)), 'hPow'], min: [2, Math.min, 'min'], max: [2, Math.max, 'max'],
  mod: [2, (a, b) => { const d = Math.abs(b) < 1e-5 ? 1e-5 : b; return a - d * Math.floor(a / d); }, 'hMod'],
  mix: [3, (a, b, c) => a + (b - a) * c, 'mix'], clamp: [3, (x, a, b) => Math.min(Math.max(x, a), b), 'hClamp'],
  step: [2, (e, x) => (x < e ? 0 : 1), 'step'], smooth: [3, smooth, 'hSmooth'],
  len: [3, Math.hypot, 'hLen'], noise: [3, null, 'hNoise'],
};
const ALIAS = { smoothstep: 'smooth', length: 'len', hypot: 'len', atan2: 'atan', lerp: 'mix', frac: 'fract' };
// The words a scene can read. Written ones first.
export const WRITES = ['x', 'y', 'z', 'red', 'green', 'blue', 'hue', 'sat', 'glow', 'size', 'show'];
const READS = [...WRITES, 't', 's', 'i', 'r', 'q', 'w', 'part', 'x0', 'y0', 'z0', 'seconds'];
// What a body that is with someone can read besides (readLiving): its own voice and theirs, 0 to 1; whether it is
// thinking; how long nobody has said anything; and a finger or a pointer of theirs, and where.
// And, when they have turned the camera on for it (meet.mjs), a face in front of it: where, its smile, how close it has come.
export const SENSES = ['voice', 'them', 'thinking', 'near', 'nx', 'ny', 'quiet', 'face', 'facex', 'facey', 'smile', 'close'];
const CONST = { pi: Math.PI, tau: Math.PI * 2, true: 1, false: 0 };
const GL = { beat: 'gBeat', x: 'P.x', y: 'P.y', z: 'P.z', red: 'C.x', green: 'C.y', blue: 'C.z', hue: 'H.x', sat: 'H.y', glow: 'E.x', size: 'E.y', show: 'E.z',
  t: 't', s: 's', i: 'uI', r: 'uR.x', q: 'uR.y', w: 'uR.z', part: 'B.w', x0: 'B.x', y0: 'B.y', z0: 'B.z', seconds: 'dur',
  voice: 'uSense.x', them: 'uSense.y', thinking: 'uSense.z', near: 'uSense.w', nx: 'uWhere.x', ny: 'uWhere.y', quiet: 'uWhere.z',
  face: 'uFace.x', smile: 'uFace.y', close: 'uFace.z', facex: 'uFaceAt.x', facey: 'uFaceAt.y' };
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
        const want = FN[f][0];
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
      throw new Odd(`nothing is called ${t.w}`);
    }
    throw new Odd(`"${t.o}" is out of place`);
  }
  if (!T.length) throw new Odd('nothing is written there');
  const e = pick(0);
  if (i < T.length) throw new Odd(`something is left over at "${T[i].o ?? T[i].w ?? T[i].n}"`);
  return e;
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
    return withIf({ op: 'turn', axis: m[1].toLowerCase(), e: readExpr(m[2], vars, cost), at: named ? named.at : [3, 4, 5].map((k) => clampN(S(+m[k] || 0), -30, 30)) });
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
    if (own(FN, v) || own(CONST, v) || (cost.live && SENSES.includes(v)) || cost.names?.[v] || (READS.includes(v) && !WRITES.includes(v) && !vars.has(v))) throw new Odd(`${v} cannot be set`);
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
/** Read a composition. Forgiving, as every block here is: a line it cannot read is stepped over and
 *  named in `odd`, a scene with nothing in it still stands. `kept`: movements already in the library.
 *  → { title, scenes, moves, odd, seconds, eased } or null when no scene stands. `eased`: some of it was left out,
 *  for it asked too much (HOLO_MAX_WORK). */
export function readHolo(text, { colorOf, kept = {}, roomOf = () => null, pieces = null } = {}) {
  const odd = [], scenes = [], moves = {}, all = { ...kept };
  const sounds = [];                       // heard through the whole film; a scene's own are its `sounds`
  let title = '', at = null, total = 0, work = 0, eased = false, last = Object.create(null);
  const lines = String(text || '').slice(0, HOLO_MAX_TEXT).split(/\r?\n/);
  const note = (why, line) => { if (odd.length < 24) odd.push(`${why}: ${words(line, 80)}`); };
  const open = (kind, seconds, say) => ({ kind, seconds, say, pieces: [], make: null, stand: null, room: null, arrive: null, lines: [], sounds: [], ctx: { colorOf, vars: new Set(), cost: { nodes: 0, noise: 0, names: Object.create(null), heard: kind === 'scene' }, scene: kind === 'scene', moves: all, dos: 0 } });
  const shut = () => {
    if (!at) return;
    const { kind, ctx, pieces: said, ...o } = at; at = null; if (kind === 'scene') last = ctx.cost.names;
    if (kind === 'movement') { if (o.lines.length) { const mv = { name: o.name, seconds: o.seconds, what: o.say, lines: o.lines, src: o.src }; moves[o.name] = mv; all[o.name] = mv; } return; }
    const seconds = Math.min(HOLO_MAX_SECONDS - total, clampN(Math.max(o.seconds || 0, wordsTake(o.say)) || 5, 1.5, 30));
    if (seconds < 1 || scenes.length >= HOLO_MAX_SCENES) { note('there is no time left for it', 'scene ' + (o.say || '')); return; }
    total += seconds;
    // past what one film may ask, a scene ends where it stands: a later line may read what an earlier one set, never the other way
    let fits = 0; for (const l of o.lines) { const n = lineWork(l, all) * seconds; if (work + n > HOLO_MAX_WORK) break; work += n; fits += 1; }
    if (fits < o.lines.length) { eased = true; note('too much for one film', `${o.lines.length - fits} lines of scene ${scenes.length + 1}`); o.lines.length = fits; }
    pieces?.push(said);
    scenes.push({ seconds: r2(seconds), say: o.say, make: o.make, parts: o.parts || null, stand: o.make ? 'make' : o.stand || 'orb', room: o.room,
      arrive: r2(clampN(o.arrive ?? 1.8, 0.4, Math.max(0.4, seconds - 0.2))), lines: o.lines, sounds: o.sounds.map((s) => settled(s, seconds)) });
  };
  for (const raw of lines) {
    const line = clean(raw);
    if (!line || /^(```|#|\/\/)/.test(line)) continue;
    let m;
    if ((m = /^(?:hologram|title)\s*[:=]\s*(.+)$/i.exec(line))) { title = words(m[1], 60); continue; }
    if ((m = MOVE.exec(line))) {
      shut();
      at = open('movement', clampN(+m[2] || 1.6, MOVE_MIN, MOVE_MAX), words(m[3], 80)); at.name = m[1].toLowerCase(); at.src = [];
      continue;
    }
    if (/^scene\b/i.test(line) && (m = SCENE.exec(line))) { shut(); at = open('scene', +m[1] || 0, words(m[2].replace(/^["“]|["”]$/g, ''), 240)); continue; }
    if ((m = /^sound\s*[:=]?\s+(.+)$/i.exec(line)) && at?.kind !== 'movement') {
      const s = readSound(m[1]), into = at ? at.sounds : sounds;
      if (s.odd) note(s.odd, line); else if (into.length >= SOUNDS_MAX) note('too many sounds', line); else into.push(at ? s : settled(s));
      continue;
    }
    if (!at) { if (/=/.test(line)) note('it is outside any scene', line); continue; }
    const inScene = at.kind === 'scene';
    if (inScene) {
      if ((m = /^say\s*[:=]?\s+(.+)$/i.exec(line))) { at.say = words([at.say, m[1].replace(/^["“]|["”]$/g, '')].filter(Boolean).join(' '), 240); continue; }
      if ((m = /^make\s*[:=]?\s+(.+)$/i.exec(line))) {
        // `arm: cone …`: a part may be given a name, and parts of one name are one
        const names = at.ctx.cost.names;
        for (const piece of m[1].split('|')) {
          const nm = /^\s*([a-z][a-z0-9_]{0,23})\s*:\s*(.+)$/i.exec(piece), o = [], got = readMade(nm ? nm[2] : piece, colorOf, o)?.[0];
          if (o.length) note('part of this I could not read', o.join(' '));
          if (got?.k === 'math' && (at.make || []).filter((x) => x.k === 'math').length >= MAKE_MAX_MATHS) { note('too many equations', piece); continue; }
          if (!got || (at.make?.length || 0) >= MAKE_MAX_PARTS) { if (got) note('too many parts', piece); continue; }
          const n = (at.make ||= []).length, name = nm?.[1].toLowerCase(), said = name && !own(FN, name) && !own(CONST, name) && !READS.includes(name) ? name : null;
          if (name && !said) note(`${name} is a word of mine already, so it cannot be a part`, piece);
          if (said && !names[said]) names[said] = { n, at: got.n.slice(got.k === 'tube' ? 1 : 0).slice(0, 3) };
          if (!said && !names[got.k] && !own(FN, got.k)) names[got.k] = { n, at: got.n.slice(got.k === 'tube' ? 1 : 0).slice(0, 3) };   // unnamed, it can be called what it is
          at.pieces.push(tidyPart(nm ? nm[2] : piece, colorOf));
          at.make.push(got); (at.parts ||= []).push(said ? names[said].n : n);
        }
        continue;
      }
      if (/^stand\s*[:=]?\s+same$/i.test(line)) at.ctx.cost.names = last;
      if ((m = /^stand\s*[:=]?\s+(orb|cloud|body|same)$/i.exec(line))) { at.stand = m[1].toLowerCase(); continue; }
      if ((m = /^room\s*[:=]?\s+(.+)$/i.exec(line))) { const r = roomOf(m[1].trim()); if (r) at.room = r; else note('there is no such room', line); continue; }
      if ((m = /^arrive\s*[:=]?\s+(\d+(?:\.\d+)?)\s*s?$/i.exec(line))) { at.arrive = +m[1]; continue; }
    }
    for (const one of line.split(';').map((v) => v.trim()).filter(Boolean)) {   // two on a line, as a programmer writes them
      if (at.lines.length >= HOLO_MAX_LINES) { note('too many lines', one); break; }
      try { at.lines.push(statement(one, at.ctx)); at.src?.push(one); }
      catch (e) { if (!(e instanceof Odd)) throw e; note(e.message, one); }
    }
  }
  shut();
  // 'same' is the scene before it, which has to be there; and the presence's own body is its own only once
  scenes.forEach((s, i) => { if (s.stand === 'same') { const p = scenes[i - 1]; s.stand = p ? p.stand : 'orb'; s.make = p ? p.make : null; s.parts = p ? p.parts : null; } });
  if (!scenes.length && !Object.keys(moves).length) return null;
  return { title: title || scenes.find((s) => s.say)?.say.slice(0, 40) || 'untitled', scenes, sounds, moves, odd, seconds: r2(total), eased };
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
    const called = new Map();
    if (!i) out.push(...film.sounds.map(soundText));
    out.push(`scene ${s.seconds}s: "${s.say}"`, ...s.sounds.map((x) => '  ' + soundText(x)), ...pieces[i].map((p, k) => `  make p${s.parts[k]}: ${p}`), ...(s.make && !pieces[i].length ? ['  stand same'] : s.make ? [] : [`  stand ${s.stand}`]),
      ...(s.room ? [`  room ${s.room}`] : []), `  arrive ${s.arrive}s`, ...s.lines.map((l) => '  ' + lineText(l, called, (n) => moved.get(n) || n)));
  });
  const shared = out.join('\n'), back = readHolo(shared, { colorOf, roomOf, kept: first });
  if (shared.length > HOLO_MAX_TEXT || back?.scenes.length !== film.scenes.length || back.odd.length) return null;
  const words = film.scenes.flatMap((s) => [s.say, ...(s.make || []).filter((p) => p.k === 'word').map((p) => p.t)]).filter(Boolean);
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
export function readLiving(text, { colorOf } = {}) {
  const ctx = { colorOf, vars: new Set(), cost: { nodes: 0, noise: 0, names: Object.create(null), live: true }, scene: false, moves: {}, dos: 0 };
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
// And a voice, its own or theirs, while they talk over it.
const HERE = ['beat', 'near', 'nx', 'ny', 'voice', 'them'];
/** Somebody touching a film, for its rehearsal. */
export const touching = (t) => { const u = (t + 5) % 6; return { near: u < 4 ? Math.min(1, u * 3) : Math.max(0, 1 - (u - 4) * 3), nx: 5 * Math.sin(t * 1.7), ny: 4 * Math.cos(t * 1.1) }; };
/** Is a rule's condition so, now? m: t and the senses. */
export const isSo = (e, m) => value(e, m) > 0.5;
/** Talk for a rehearsal: a voice in syllables, then the other's, a silence, a finger that comes and goes, a face that smiles. */
export function talk(t) {
  const beat = 0.5 + 0.5 * Math.sin(t * 28), say = t % 24, on = (a, b) => (say >= a && say < b ? 1 : 0);
  return { voice: on(0, 9) * Math.min(1, t % 24 / 6 + 0.1) * (0.88 + 0.12 * beat), them: on(10, 17) * Math.min(1, (say - 10) / 5 + 0.1) * (0.88 + 0.12 * beat), thinking: on(17, 20), near: on(5, 14), nx: 4 * Math.sin(t), ny: 3 * Math.cos(t * 0.7), quiet: Math.max(0, say - 20),
    face: on(2, 22), facex: 5 * Math.sin(t * 0.9), facey: 3 * Math.cos(t * 1.3), smile: on(4, 20) * (0.5 + 0.5 * Math.sin(t * 2.2)), close: on(6, 18) * (0.5 - 0.5 * Math.cos(t * 1.1)) };
}
export function livingGlsl(was, now) {
  const fn = (n, l) => `void ${n}(${ARGS}){\n  ${l ? body(l.lines) : ''}\n}`;
  return [LIB, 'uniform vec4 uSense; uniform vec3 uWhere, uFace; uniform vec2 uFaceAt;', fn('lvWas', was), fn('lvNow', now)].join('\n');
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
    case 'fn': { const f = FN[e.f][1]; return z ? (m) => f(x(m), y(m), z(m)) : y ? (m) => f(x(m), y(m)) : (m) => f(x(m)); }
    case '+': return (m) => x(m) + y(m); case '-': return (m) => x(m) - y(m); case '*': return (m) => x(m) * y(m); case '/': return (m) => div(x(m), y(m)); case '%': return (m) => FN.mod[1](x(m), y(m));
    case '<': return (m) => +(x(m) < y(m)); case '>': return (m) => +(x(m) > y(m)); case '<=': return (m) => +(x(m) <= y(m)); case '>=': return (m) => +(x(m) >= y(m));
    case '==': return (m) => +(Math.abs(x(m) - y(m)) < 0.01); case '!=': return (m) => +(Math.abs(x(m) - y(m)) >= 0.01);
    case '&&': return (m) => { const p = x(m), q = y(m); return +(p > 0.5 && q > 0.5); }; default: return (m) => { const p = x(m), q = y(m); return +(p > 0.5 || q > 0.5); };
  }
}
const RGB = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255);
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
    } else if (l.op === 'color') { const by = l.by ? clampN(value(l.by, m), 0, 1) : 1; RGB(l.c).forEach((v, k) => { const n = ['red', 'green', 'blue'][k]; m[n] += (v - m[n]) * by; }); m.hue = -9; }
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

// ---- the rehearsal ---------------------------------------------------------
// It is all written before anyone sees it, so it is all looked at first: does it
// stay on the stage, and does it flash. The first is mended by standing further
// back. The second (light over a good part of the field going up and down more
// than three times a second: WCAG 2.3.1, as score.js flashPeriod holds the
// flashes to) is mended by holding that scene's light still.
export const BANDS = 6;
/** `at(id)`: the mote's place in the scene's stand. → { fit, still } */
export function rehearse(...a) { const r = rehearsing(...a); for (;;) { const v = r.next(); if (v.done) return v.value; } }
/** The same, a little at a time, for a page that is drawing something meanwhile. */
export function* rehearsing(scene, moves, at, count, motes = 180) {
  const n = Math.min(motes, count), dt = 0.05, steps = Math.min(640, Math.ceil((scene.seconds + 1) / dt));
  const ids = Array.from({ length: n }, (_, k) => Math.floor((k + 0.5) * count / n)), far = [], light = Array.from({ length: BANDS + 1 }, () => []);
  // how many motes between one rest and the next: about a millisecond of work, however heavy the scene
  const rest = Math.max(1, Math.floor(4000 / scene.lines.reduce((w, l) => w + (l.op === 'do' && !moves[l.name] ? 1 : lineWork(l, moves)), 20)));
  for (let j = 0; j < steps; j++) {
    const sum = new Float64Array(BANDS + 1), t = j * dt, sense = scene.sense?.(t);
    for (const [k, id] of ids.entries()) {
      if (k && k % rest === 0) yield;
      const m = moteAt(scene.lines, moves, { id, count, t, seconds: scene.seconds, at: at(id), sense });
      const l = (0.21 * m.c[0] + 0.72 * m.c[1] + 0.07 * m.c[2]) * Math.min(1, m.glow) * m.show * Math.min(1.5, m.size * m.size);
      sum[Math.floor(k / n * BANDS)] += l * BANDS / n; sum[BANDS] += l / n;
      if (j % 8 === 0 && m.show > 0.05 && m.size > 0.05) far.push(Math.hypot(m.x, m.y, m.z));
    }
    light.forEach((b, k) => b.push(sum[k]));
    yield;
  }
  far.sort((a, b) => a - b);
  // Walking in from the side and a hill whose foot is out of sight are how scenes are made. It is
  // brought in only when nearly all of it is out where nobody can see it.
  const reach = far.length ? far[Math.floor(far.length * 0.25)] : 0;
  return { fit: reach > 9 ? r2(8 / reach) : 1, still: light.some((b) => flashes(b, dt) > 3) };
}
// The most flashes in any one second: a flash is a rise and a fall, each a tenth of full light or more.
export function flashes(light, dt) {
  let lo = light[0], hi = light[0], dir = 0; const turns = [];      // since the last turn: the darkest and the brightest
  light.forEach((v, j) => {
    lo = Math.min(lo, v); hi = Math.max(hi, v);
    if (dir <= 0 && v - lo >= 0.1) { dir = 1; hi = v; turns.push(j * dt); }
    else if (dir >= 0 && hi - v >= 0.1) { dir = -1; lo = v; turns.push(j * dt); }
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
    else if (l.op === 'color') out.push(`${c}{float b=${l.by ? `clamp(${gl(l.by, names)},0.0,1.0)` : '1.0'};C=mix(C,vec3(${RGB(l.c).map(num).join(',')}),b);H.x=-9.0;K=max(K,b);}`);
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
const LIB = /* glsl */`
float gBeat = 0.0;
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
vec3 hWheel(vec2 h){vec3 k=abs(fract(h.xxx+vec3(0.0,2.0/3.0,1.0/3.0))*6.0-3.0);return mix(vec3(1.0),clamp(k-1.0,0.0,1.0),clamp(h.y,0.0,1.0));}`;
const usedBy = (scenes, moves) => [...new Set(scenes.flatMap((s) => s.lines.filter((l) => l.op === 'do').map((l) => l.name)))].filter((n) => moves[n]);
/** The scenes as shader functions, and `hScene(k, …)` to call the k-th. */
export function holoGlsl(holo, moves, from = 0) {     // from: only the scenes from this one on
  const S_ = holo.scenes.slice(from), at = (k) => k + from;
  return [LIB, ...usedBy(S_, moves).map((n) => moveGlsl(moves[n])), ...S_.map((s, k) => `void sc_${at(k)}(${ARGS}){\n  ${body(s.lines)}\n}`),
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
export { gl as exprGlsl, value as exprValue, LIB as EXPR_LIB };
