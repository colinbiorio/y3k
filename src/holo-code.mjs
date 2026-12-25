// A scene as data (25 December 2026). Every scene used to be a small program for the graphics card, and a card makes a program
// ready at its first use, holding every picture on the screen until it has: 40 to 450 ms, once for each new scene of a
// performance with no end, and longer the more its AI had written. So there is one program now, the same for every scene ever
// written, and it reads what a scene does from a picture of numbers: one step of arithmetic to a texel. A new scene is a small
// texture, and nothing waits for it.
//
// A step is [op + 64 * where it goes + 8192 * which of a, b, c are numbers themselves, a, b, c]; otherwise a, b and c say which
// register to read. What a step does is said twice, as in holo.mjs: here for the card, and in test/holo-code.test.mjs for the tests.
import { FN, WRITES, RGB, WAY } from './holo.mjs';

export const ACROSS = 256;                 // steps in a row of the picture; each scene begins a row of its own
const REGISTERS = 96, LONGEST = 200;
export const AT = Object.fromEntries(['x', 'y', 'z', 'red', 'green', 'blue', 'hue', 'sat', 'glow', 'size', 'show', 'inked', 't', 's', 'seconds', 'i', 'r', 'q', 'w', 'x0', 'y0', 'z0', 'part',
  'beat', 'voice', 'them', 'thinking', 'near', 'nx', 'ny', 'quiet', 'loud', 'low', 'high', 'hit', 'face', 'smile', 'close', 'facex', 'facey', 'mood', 'hour', 'back', 'ox', 'oy', 'oz', 'tune', 'drawn'].map((n, k) => [n, k]));
AT.nz = AT.quiet;                          // the same place in uWhere: a film reads the one, a way of living the other
const FREE = 48;
export const OPS = ['end', 'mov', '+', '-', '*', '/', '%', 'neg', 'not', 'sq', '<', '>', '<=', '>=', '==', '!=', '&&', '||', 'if', 'sin', 'cos', 'tan', 'atan', 'abs', 'sign', 'floor', 'fract', 'sqrt', 'exp', 'pow', 'min', 'max', 'mod', 'mix', 'clamp', 'step', 'smooth', 'len', 'noise', 'song', 'lx', 'ly', 'lz', 'skip', 'turnx', 'turny', 'turnz', 'grow', 'follow', 'color', 'enter', 'leave', 'mad'];
const OP = Object.fromEntries(OPS.map((n, k) => [n, k]));

function writer() {
  const out = []; let next = FREE;          // out: four numbers a step
  const put = (op, to, ...args) => { let n = OP[op] + 64 * to, v = [0, 0, 0]; args.forEach((a, k) => { if (typeof a === 'object') { v[k] = a.v; n += 8192 << k; } else v[k] = a; }); out.push(n, ...v); return out.length / 4 - 1; };
  const data = (x, y, z) => out.push(x, y, z, 0);
  const reg = () => { if (next >= REGISTERS) throw new Error('registers'); return next++; };
  function lines(list, moves) {
    const names = new Map(), from = next;
    // where a value is: its register, a number itself, or worked out into `to` (or one of its own)
    const get = (e, to = -1) => {
      if (e.k === 'num') return { v: e.v }; if (e.k === 'var') return names.get(e.v) ?? AT[e.v];
      const keep = next, f = e.k === 'fn' ? e.f : e.k;
      if (e.k === '+' && e.a.some((n) => n.k === '*')) { const m = e.a[1].k === '*' ? 1 : 0, a = [...e.a[m].a, e.a[1 - m]].map((n) => get(n)); next = keep; const r = to < 0 ? reg() : to; put('mad', r, ...a); return r; }
      const a = e.a.map((n) => get(n)); next = keep; const r = to < 0 ? reg() : to; put(f, r, ...a); return r;
    };
    // A value that one step gives may be written where it is wanted. Nothing a step reads is overwritten before it has read it.
    const set = (e, to) => { const r = get(e, to); if (r !== to) put('mov', to, r); };
    for (const l of list) {
      let skip = -1; const keep = next;
      if (l.op === 'set' && !names.has(l.v) && !WRITES.includes(l.v)) { const r = reg(); set(l.e, r); names.set(l.v, r); continue; }
      if (l.cond) { skip = put('skip', 0, get(l.cond), { v: 0 }); next = keep; }
      if (l.op === 'set') { set(l.e, names.get(l.v) ?? AT[l.v]); if (!names.has(l.v) && /^(red|green|blue|hue|sat)$/.test(l.v)) put('mov', AT.inked, { v: 1 }); }
      else if (l.op === 'turn') { put('turn' + l.axis, 0, get(l.e)); data(...l.at); }
      else if (l.op === 'grow') { put('grow', 0, get(l.e)); data(...l.at); }
      else if (l.op === 'follow') { put('follow', 0, get(l.e), { v: l.way.round ? 1 : 0 }); data(...l.at); for (const p of l.way.pts) data(...p); }
      else if (l.op === 'color') { put('color', 0, l.by ? get(l.by) : { v: 1 }); data(...RGB(l.c)); }
      else if (l.op === 'do' && moves[l.name]) move(moves[l.name], l.at);
      next = keep; if (skip >= 0) out[skip * 4 + 2] = out.length / 4 - skip - 1;
    }
    next = from;
  }
  function move(m, at) { const e = put('enter', 0, { v: at }, { v: m.seconds }, { v: 0 }); lines(m.lines, {}); put('leave', 0); out[e * 4 + 3] = out.length / 4 - e - 1; }
  return { out, lines, move, end() { put('end', 0); if (out.length / 4 > LONGEST) throw new Error('long'); return out; } };
}
/** What a scene (or a way of living) does, step by step. null: it needs more than there is, and is made a program of its own. */
export function codeOf(lines, moves = {}) { try { const w = writer(); w.lines(lines, moves); return w.end(); } catch { return null; } }
export function codeOfMove(m) { try { const w = writer(); w.move(m, 0); return w.end(); } catch { return null; } }
/** Several of them as one picture. → { data, rows, at: the row each begins in } */
export function pictureOf(codes) {
  const at = []; let rows = 0; for (const c of codes) { at.push(rows); rows += Math.ceil(c.length / 4 / ACROSS); }
  const data = new Float32Array(ACROSS * Math.max(1, rows) * 4); codes.forEach((c, k) => data.set(c, at[k] * ACROSS * 4));
  return { data, rows: Math.max(1, rows), at };
}

const N = WAY - 1;
/** The reader. lib: the arithmetic (holo.mjs LIB); senses: lines that fill the registers a program of this kind can read. */
export const readerGlsl = (lib, senses, song = false) => /* glsl */`${lib}
uniform sampler2D uCode;
float R[${REGISTERS}];
vec4 hStep(int row, int k){ return texelFetch(uCode, ivec2(k & ${ACROSS - 1}, row + (k >> ${Math.log2(ACROSS)})), 0); }
void hRun(int row){
  vec3 P0 = vec3(0.0), C0 = vec3(0.0), E0 = vec3(0.0), W0 = vec3(0.0); vec2 H0 = vec2(0.0); vec4 B0 = vec4(0.0); float K0 = 0.0;      // what was so before a movement began
  for (int k = 0; k < ${LONGEST}; k++) {
    vec4 I = hStep(row, k); int n = int(I.x), op = n & 63, to = (n >> 6) & 127;
    if (op == ${OP.end}) return;
    float a = (n & 8192) != 0 ? I.y : R[int(I.y)], b = (n & 16384) != 0 ? I.z : R[int(I.z)], c = (n & 32768) != 0 ? I.w : R[int(I.w)], v = a;
    switch (op) {
      case ${OP.mov}: break;
      case ${OP['+']}: v = a + b; break;
      case ${OP['-']}: v = a - b; break;
      case ${OP['*']}: v = a * b; break;
      case ${OP.mad}: v = a * b + c; break;
      case ${OP['/']}: v = hDiv(a, b); break;
      case ${OP['%']}: case ${OP.mod}: v = hMod(a, b); break;
      case ${OP.neg}: v = -a; break;
      case ${OP.not}: v = a <= 0.5 ? 1.0 : 0.0; break;
      case ${OP.sq}: v = a * a; break;
      case ${OP['<']}: v = a < b ? 1.0 : 0.0; break;
      case ${OP['>']}: v = a > b ? 1.0 : 0.0; break;
      case ${OP['<=']}: v = a <= b ? 1.0 : 0.0; break;
      case ${OP['>=']}: v = a >= b ? 1.0 : 0.0; break;
      case ${OP['==']}: v = abs(a - b) < 0.01 ? 1.0 : 0.0; break;
      case ${OP['!=']}: v = abs(a - b) >= 0.01 ? 1.0 : 0.0; break;
      case ${OP['&&']}: v = a > 0.5 && b > 0.5 ? 1.0 : 0.0; break;
      case ${OP['||']}: v = a > 0.5 || b > 0.5 ? 1.0 : 0.0; break;
      case ${OP.if}: v = a > 0.5 ? b : c; break;
      case ${OP.sin}: v = sin(a); break;
      case ${OP.cos}: v = cos(a); break;
      case ${OP.tan}: v = hTan(a); break;
      case ${OP.atan}: v = hAtan(a, b); break;
      case ${OP.abs}: v = abs(a); break;
      case ${OP.sign}: v = sign(a); break;
      case ${OP.floor}: v = floor(a); break;
      case ${OP.fract}: v = fract(a); break;
      case ${OP.sqrt}: v = hSqrt(a); break;
      case ${OP.exp}: v = hExp(a); break;
      case ${OP.pow}: v = hPow(a, b); break;
      case ${OP.min}: v = min(a, b); break;
      case ${OP.max}: v = max(a, b); break;
      case ${OP.mix}: v = mix(a, b, c); break;
      case ${OP.clamp}: v = hClamp(a, b, c); break;
      case ${OP.step}: v = step(a, b); break;
      case ${OP.smooth}: v = hSmooth(a, b, c); break;
      case ${OP.len}: v = hLen(a, b, c); break;
      case ${OP.noise}: v = hNoise(a, b, c); break;
      ${song ? `case ${OP.song}: v = hSong(a, b); break;
      case ${OP.lx}: v = hRoad(a).x; break;
      case ${OP.ly}: v = hRoad(a).y; break;
      case ${OP.lz}: v = hRoad(a).z; break;` : ''}
      case ${OP.skip}: if (!(a > 0.5)) k += int(b); continue;
      default: {
        vec3 P = vec3(R[0], R[1], R[2]);
        if (op == ${OP.enter}) {
          float t = R[${AT.t}] - a, s = t / b;
          if (s <= 0.0 || s >= 1.0) { k += int(c); continue; }
          P0 = P; C0 = vec3(R[3], R[4], R[5]); H0 = vec2(R[6], R[7]); E0 = vec3(R[8], R[9], R[10]); K0 = R[11]; W0 = vec3(R[12], R[13], R[14]); B0 = vec4(R[${AT.x0}], R[${AT.y0}], R[${AT.z0}], R[${AT.part}]);
          R[11] = 0.0; R[12] = t; R[13] = s; R[14] = b; R[${AT.x0}] = P.x; R[${AT.y0}] = P.y; R[${AT.z0}] = P.z; continue;
        }
        if (op == ${OP.leave}) {
          float s = R[13], e = hSmooth(0.0, 0.14, s) * (1.0 - hSmooth(0.7, 1.0, s)); vec3 C = vec3(R[3], R[4], R[5]); vec2 H = vec2(R[6], R[7]);
          if (H.x > -5.0 && H0.x <= -5.0) { C = hWheel(H); H = H0; } else if (H.x <= -5.0 && H0.x > -5.0) { C0 = hWheel(H0); H0 = H; }
          if (!(dot(P, P) < 1e6)) P = P0;
          P = mix(P0, P, e); C = mix(C0, C, e); H = mix(H0, H, e); vec3 E = mix(E0, vec3(R[8], R[9], R[10]), e);
          R[0] = P.x; R[1] = P.y; R[2] = P.z; R[3] = C.x; R[4] = C.y; R[5] = C.z; R[6] = H.x; R[7] = H.y; R[8] = E.x; R[9] = E.y; R[10] = E.z; R[11] = max(K0, R[11] * e);
          R[12] = W0.x; R[13] = W0.y; R[14] = W0.z; R[${AT.x0}] = B0.x; R[${AT.y0}] = B0.y; R[${AT.z0}] = B0.z; continue;
        }
        vec3 o = hStep(row, ++k).xyz;
        if (op == ${OP.color}) {
          float by = clamp(a, 0.0, 1.0);
          if (by > 0.0) { vec3 C = R[6] > -5.0 ? hWheel(vec2(R[6], R[7])) : vec3(R[3], R[4], R[5]); C = mix(C, o, by); R[3] = C.x; R[4] = C.y; R[5] = C.z; R[6] = -9.0; R[11] = max(R[11], by); }
          continue;
        }
        if (op == ${OP.turnx}) P = hTurnx(P, a, o); else if (op == ${OP.turny}) P = hTurny(P, a, o); else if (op == ${OP.turnz}) P = hTurnz(P, a, o);
        else if (op == ${OP.grow}) P = o + (P - o) * clamp(a, -50.0, 50.0);
        else {
          bool round = b > 0.5; float f = (round ? fract(a) : clamp(a, 0.0, 1.0)) * ${N}.0; int j = min(${N - 1}, int(f)), first = k + 1; ivec4 w = j + ivec4(-1, 0, 1, 2);
          w = round ? (w + ${N}) % ${N} : clamp(w, 0, ${N});
          P = hRide(hStep(row, first + w.x).xyz, hStep(row, first + w.y).xyz, hStep(row, first + w.z).xyz, hStep(row, first + w.w).xyz, f - float(j), P - o); k += ${WAY};
        }
        R[0] = P.x; R[1] = P.y; R[2] = P.z; continue;
      }
    }
    R[to] = v;
  }
}
void hDo(int row, float t, float s, float dur, float uI, vec3 uR, vec4 B, inout vec3 P, inout vec3 C, inout vec2 H, inout vec3 E, inout float K){
  R[0] = P.x; R[1] = P.y; R[2] = P.z; R[3] = C.x; R[4] = C.y; R[5] = C.z; R[6] = H.x; R[7] = H.y; R[8] = E.x; R[9] = E.y; R[10] = E.z; R[11] = K;
  R[${AT.t}] = t; R[${AT.s}] = s; R[${AT.seconds}] = dur; R[${AT.i}] = uI; R[${AT.r}] = uR.x; R[${AT.q}] = uR.y; R[${AT.w}] = uR.z;
  R[${AT.x0}] = B.x; R[${AT.y0}] = B.y; R[${AT.z0}] = B.z; R[${AT.part}] = B.w;
  ${senses.map(([n, v]) => `R[${AT[n]}] = ${v};`).join(' ')}
  hRun(row);
  P = vec3(R[0], R[1], R[2]); C = vec3(R[3], R[4], R[5]); H = vec2(R[6], R[7]); E = vec3(R[8], R[9], R[10]); K = R[11];
}`;
