// A FORM WRITTEN AS MATHS (24 Dec 2026; LANGUAGE.md called it the presence writing the function). A part of <<make:>>
// may be a surface its author gives the equations of (make.mjs, kind 'math'):
//
//   math "x=(3+cos(v))*cos(u), y=sin(v), z=(3+cos(v))*sin(u)"      math "r=4+sin(5*theta)*cos(phi)^3, hue=phi/pi"
//
// Read here into small functions and nothing else: no code is made from it (the page's policy forbids eval, rightly),
// nothing in it can loop, and it can name only what is listed below. So it needs no compiling on the graphics card,
// which is what kept this unbuilt: the motes go and stand on it, as they do on every other part.
//
// u and v each run a whole turn, 0 to tau. theta (round) is u, and phi (up) is v from the bottom, -pi/2, to the top.
// Give x, y and z, or r alone, how far out in each direction; hue, 0 to 1 round the rainbow, colours it.

// (Not holo.mjs readExpr: that one must say on the processor exactly what it says on the card, so nothing in it is ever
// infinite, and its r, i and hue are a mote's. Here 1/0 is a hole, and maths may be written as people write it: 2pi.)

export const FORMULA_MAX = 420;    // characters
const MAX_NODES = 220, MAX_NAMES = 12, MAX_DEEP = 40;
const TAU = Math.PI * 2;

const hash = (x, y, z) => { let h = Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1) ^ Math.imul(z, 0x9e3779b1); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); return ((h ^ (h >>> 13)) >>> 0) / 2147483648 - 1; };
const soft = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
function noise(x, y = 0, z = 0) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), a = soft(x - X), b = soft(y - Y), c = soft(z - Z);
  const row = (j, k) => mix(hash(X, Y + j, Z + k), hash(X + 1, Y + j, Z + k), a);
  return mix(mix(row(0, 0), row(1, 0), b), mix(row(0, 1), row(1, 1), b), c);
}
// name: [how many it takes, at least; at most; what it does]
const FN = {
  sin: [1, 1, Math.sin], cos: [1, 1, Math.cos], tan: [1, 1, Math.tan], asin: [1, 1, Math.asin], acos: [1, 1, Math.acos], atan: [1, 2, (a, b) => (b === undefined ? Math.atan(a) : Math.atan2(a, b))],
  sinh: [1, 1, Math.sinh], cosh: [1, 1, Math.cosh], tanh: [1, 1, Math.tanh], exp: [1, 1, Math.exp], log: [1, 1, Math.log], ln: [1, 1, Math.log], sqrt: [1, 1, Math.sqrt], abs: [1, 1, Math.abs],
  sign: [1, 1, Math.sign], floor: [1, 1, Math.floor], fract: [1, 1, (a) => a - Math.floor(a)], mod: [2, 2, (a, b) => a - b * Math.floor(a / b)], pow: [2, 2, (a, b) => a ** b],
  min: [2, 3, (a, b, c = Infinity) => Math.min(a, b, c)], max: [2, 3, (a, b, c = -Infinity) => Math.max(a, b, c)], clamp: [3, 3, (a, lo, hi) => Math.max(lo, Math.min(hi, a))],
  mix: [3, 3, mix], step: [2, 2, (e, a) => (a < e ? 0 : 1)], smoothstep: [3, 3, (a, b, x) => soft(Math.max(0, Math.min(1, (x - a) / (b - a))))], noise: [1, 3, noise],
};
for (const [w, f] of Object.entries({ smooth: 'smoothstep', lerp: 'mix', frac: 'fract', atan2: 'atan' })) FN[w] = FN[f];
FN.len = FN.length = FN.hypot = [2, 3, (a, b, c = 0) => Math.hypot(a, b, c)];
const GIVEN = ['u', 'v', 'theta', 'phi'], CONST = { pi: Math.PI, tau: TAU, e: Math.E };
const OUT = ['x', 'y', 'z', 'r', 'hue'];
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

const TOKS = /\d+\.?\d*|\.\d+|[a-z]\w*|[-+*/^(),=;]|\S/g;
const plain = (text) => String(text || '').toLowerCase().replace(/θ/g, 'theta').replace(/[φϕ]/g, 'phi').replace(/π/g, 'pi').replace(/[·×]/g, '*').replace(/[−–]/g, '-').replace(/\*\*/g, '^').replace(/\s+/g, ' ');
/** The same formula with the names somebody made up for its values swapped for single letters: for a shared copy, whose
 *  viewers are never shown them (holo.mjs publicHolo). */
export function unnamed(text) {
  const said = new Map();
  const toks = (plain(text).match(TOKS) || []).map((t) => {
    if (!/^[a-z]/.test(t) || has(FN, t) || has(CONST, t) || GIVEN.includes(t) || OUT.includes(t)) return t;
    if (!said.has(t)) said.set(t, 'abcdfghijklm'[said.size] || 'n');
    return said.get(t);
  });
  return toks.reduce((s, t) => s + (/\w$/.test(s) && /^[\w.]/.test(t) ? ' ' : '') + t, '');
}

// → { ball, hue, at(u, v, out) } writing x, y, z (and hue in out[3]), or null when it cannot be read
function read(text) {
  const src = plain(text);
  if (!src.trim() || src.length > FORMULA_MAX) return null;
  const toks = src.match(TOKS) || [];
  const slot = new Map(GIVEN.map((n, i) => [n, i])), env = new Float64Array(GIVEN.length + MAX_NAMES), lines = [];
  let i = 0, nodes = 0, deep = 0;
  const no = () => { throw new SyntaxError('formula'); };
  const node = (f) => { if (++nodes > MAX_NODES) no(); return f; };
  const eat = (t) => (toks[i] === t ? (i += 1, true) : false);
  const isNum = (t) => t !== undefined && /^[.\d]/.test(t), isName = (t) => t !== undefined && /^[a-z]/.test(t);
  function atom() {
    const t = toks[i++];
    if (isNum(t)) { const k = +t; return node(() => k); }
    if (t === '(') { const f = sum(); if (!eat(')')) no(); return f; }
    if (!isName(t)) no();
    if (has(FN, t)) {
      if (!eat('(')) no();
      const a = [sum()]; while (eat(',')) a.push(sum());
      if (!eat(')')) no();
      const [lo, hi, f] = FN[t], [p, q, s] = a; if (a.length < lo || a.length > hi) no();
      return node(a.length === 1 ? () => f(p()) : a.length === 2 ? () => f(p(), q()) : () => f(p(), q(), s()));
    }
    if (slot.has(t)) { const k = slot.get(t); return node(() => env[k]); }
    if (has(CONST, t)) { const k = CONST[t]; return node(() => k); }
    return no();
  }
  function power() {
    const a = atom(); if (!eat('^')) return a;
    const b = signed();
    return node(() => a() ** b());
  }
  function signed() {
    if (++deep > MAX_DEEP) no();
    let f;
    if (eat('-')) { const a = signed(); f = node(() => -a()); } else if (eat('+')) f = signed(); else f = power();
    deep -= 1; return f;
  }
  function product() {
    let a = signed();
    for (;;) {
      const l = a;
      if (eat('*')) { const b = signed(); a = node(() => l() * b()); }
      else if (eat('/')) { const b = signed(); a = node(() => l() / b()); }
      else if (toks[i] === '(' || ((isName(toks[i])) && toks[i + 1] !== '=')) { const b = power(); a = node(() => l() * b()); }   // 2pi, 3sin(u), (a)(b)
      else return a;
    }
  }
  function sum() {
    if (++deep > MAX_DEEP) no();
    let a = product();
    for (;;) {
      const l = a;
      if (eat('+')) { const b = product(); a = node(() => l() + b()); } else if (eat('-')) { const b = product(); a = node(() => l() - b()); } else { deep -= 1; return a; }
    }
  }
  try {
    while (i < toks.length) {
      if (eat(',') || eat(';')) continue;
      const name = toks[i++];
      if (!isName(name) || !eat('=') || GIVEN.includes(name) || has(CONST, name) || has(FN, name)) return null;
      const f = sum();
      if (!slot.has(name)) { if (slot.size >= env.length) return null; slot.set(name, slot.size); }
      lines.push([slot.get(name), f]);
    }
  } catch { return null; }   // (not a formula)
  const [x, y, z, r, hue] = OUT.map((n) => slot.get(n) ?? -1), ball = r >= 0 && (x < 0 || y < 0);
  if (!ball && (x < 0 || y < 0)) return null;
  const at = (u, v, out) => {
    env.fill(0); env[0] = u; env[1] = v; env[2] = u; env[3] = v / 2 - Math.PI / 2;
    for (const [k, f] of lines) env[k] = f();
    if (ball) { const c = Math.cos(env[3]) * env[r]; out[0] = c * Math.cos(u); out[1] = Math.sin(env[3]) * env[r]; out[2] = c * Math.sin(u); }
    else { out[0] = env[x]; out[1] = env[y]; out[2] = z < 0 ? 0 : env[z]; }
    if (hue >= 0) out[3] = env[hue];
    return out;
  };
  return { ball, hue: hue >= 0, at };
}
const kept = new Map();
export function formula(text) {
  if (kept.has(text)) return kept.get(text);
  const f = read(text);
  if (kept.size > 48) kept.clear();
  kept.set(text, f); return f;
}

// THE SKIN OF IT, for the motes: the turn of u by the turn of v cut into cells, each weighed by its size, and a place
// taken in a cell by the formula itself. A cell that runs off to infinity, or further than `far`, is a hole. A line (a
// formula of u alone) has no skin, so there its length counts.
// (N: how fine. Reading a part only asks whether it stands anywhere, and asks coarsely: a server reads them too.)
export function skinOf(f, far = 20, N = 48) {
  const G = new Float64Array((N + 1) * (N + 1) * 3), good = new Uint8Array((N + 1) * (N + 1)), q = [0, 0, 0, 0];
  const fine = (p) => Math.abs(p[0]) <= far && Math.abs(p[1]) <= far && Math.abs(p[2]) <= far;   // false for NaN too
  for (let a = 0; a <= N; a++) for (let b = 0; b <= N; b++) { f.at(a / N * TAU, b / N * TAU, q); const k = a * (N + 1) + b; if ((good[k] = fine(q) ? 1 : 0)) { G[k * 3] = q[0]; G[k * 3 + 1] = q[1]; G[k * 3 + 2] = q[2]; } }
  const cells = [], ends = []; let area = 0;
  const d = (k, m) => [G[m * 3] - G[k * 3], G[m * 3 + 1] - G[k * 3 + 1], G[m * 3 + 2] - G[k * 3 + 2]];
  for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) {
    const k = a * (N + 1) + b, A = k + N + 1, B = k + 1, C = A + 1;
    if (!good[k] || !good[A] || !good[B] || !good[C]) continue;
    const p = d(k, C), s = d(A, B), c = [p[1] * s[2] - p[2] * s[1], p[2] * s[0] - p[0] * s[2], p[0] * s[1] - p[1] * s[0]], l = Math.hypot(c[0], c[1], c[2]);
    const w = Math.max(l / 2, 0.0125 * Math.hypot(p[0], p[1], p[2]));
    if (!(w > 0)) continue;
    area += w; cells.push([a, b, l > 1e-9 ? [c[0] / l, c[1] / l, c[2] / l] : [0, 0, 1], k]); ends.push(area);
  }
  if (!cells.length) return null;
  return { area, at(u, v, w) {
    const want = w * area; let lo = 0, hi = ends.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (ends[m] < want) lo = m + 1; else hi = m; }
    const [a, b, n, k] = cells[lo];
    // (where in the cell: u shaken loose of w, which chose it, or the motes of every cell fall in the same place, in stripes)
    f.at((a + (u + 0.5 * hash(Math.floor(w * 2 ** 30), Math.floor(u * 2 ** 30), k) + 1) % 1) / N * TAU, (b + v) / N * TAU, q);
    const p = fine(q) ? [q[0], q[1], q[2]] : [G[k * 3], G[k * 3 + 1], G[k * 3 + 2]];
    return f.hue ? [p, n, Number.isFinite(q[3]) ? q[3] - Math.floor(q[3]) : 0] : [p, n];
  } };
}
