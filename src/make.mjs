// MAKE: a form the presence describes, out of parts.
//
// Every other form is a word somebody else drew: sphere, heart, butterfly. This
// is how a mind says one nobody drew. It lists simple parts in a small space,
// and the motes go and stand on them:
//
//   <<make: ball 0 5 0 1.5 gold | tube .6 0 4 0 0 0 0 blue | cone 0 0 0 2 -5 0 .7 .3 mirror>>
//
// Pure, and shared: the server parses and cleans it, the page stands the body
// on it, the tests run it. No GPU, no page, no clock of its own.
//
// THE SPACE. x to the person's right, y up, z toward the person, each about -9
// to 9; decimals welcome. Nothing has to fit: the whole is centred and scaled
// to the body afterwards, so only the proportions between parts are said.

import { formula, skinOf, FORMULA_MAX, unnamed } from './formula.mjs';

export const MAKE_MAX_BLOCK = 1800;   // characters: a surfer on a wave is about 500
export const MAKE_MAX_PARTS = 32;
export const MAKE_MAX_POINTS = 12;    // corners of a sheet, points of a tube
const LIMIT = 20;                     // as far as a coordinate may go
// …and in a film that has an eye to go there with. A sea was cut to a square and a lamp hung a street away from its lighthouse,
// because every number past twenty was quietly twenty (25 Dec 2026).
export const MAKE_REACH = 400, MATH_REACH = 80;
let reach = LIMIT;
export const MAKE_LETTERS = 14;
export const MAKE_MAX_MATHS = 6;      // surfaces written as equations (formula.mjs): each is worked out point by point

// A part's kind, and the words a mind reaches for that mean it.
const KINDS = {
  ball: ['ball', 'sphere', 'orb', 'ellipsoid', 'egg'],
  box: ['box', 'cube', 'block', 'slab'],
  cone: ['cone', 'rod', 'limb', 'cylinder', 'bar', 'pole'],
  tube: ['tube', 'line', 'curve', 'rope', 'string', 'path'],
  ring: ['ring', 'torus', 'hoop', 'circle'],
  sheet: ['sheet', 'panel', 'plane', 'leaf', 'wing', 'sail', 'fin', 'triangle'],
  word: ['word', 'text', 'letters'],
  math: ['math', 'maths', 'formula', 'equation', 'function', 'surface'],
};
const KIND_OF = Object.fromEntries(Object.entries(KINDS).flatMap(([k, ws]) => ws.map((w) => [w, k])));
export const MAKE_KINDS = Object.keys(KINDS);

const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const clampN = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const coord = (v) => Math.round(clampN(Number.isFinite(+v) ? +v : 0, -reach, reach) * 100) / 100;
const size = (v, d) => { const n = Math.abs(coord(v)); return n > 0 ? Math.max(0.03, n) : d; };
const nine = (v) => clampN(Math.round(+v) || 0, 0, 9);

// The numbers a kind was given, as the numbers it is drawn from; null when they
// do not make one (a tube with one end, a sheet with two corners).
function shapeNumbers(kind, n) {
  const at = (i) => coord(n[i]);
  if (kind === 'ball') { if (n.length < 3) return null; const r = size(n[3], 1); return [at(0), at(1), at(2), r, size(n[4], r), size(n[5], size(n[4], r))]; }
  if (kind === 'box') { if (n.length < 3) return null; const w = size(n[3], 1); return [at(0), at(1), at(2), w, size(n[4], w), size(n[5], size(n[4], w))]; }
  if (kind === 'cone') {
    if (n.length < 6) return null;
    const r = size(n[6], 0.5);
    return [at(0), at(1), at(2), at(3), at(4), at(5), r, n.length > 7 ? Math.abs(coord(n[7])) : r];
  }
  if (kind === 'ring') { if (n.length < 3) return null; const R = size(n[3], 2), r = size(n[4], R * 0.12); return [at(0), at(1), at(2), R, r > R * 0.6 ? Math.round(R * 12) / 100 : r]; }   // 'ring … 2 2' was meant as a wheel, not a ball with a pinched middle
  if (kind === 'math') return [at(0), at(1), at(2), size(n[3], 1)];   // where its middle is, and how many times larger
  if (kind === 'word') { if (n.length < 3) return null; return [at(0), at(1), at(2), size(n[3], 3)]; }
  // tube R then points; sheet, points only
  const head = kind === 'tube' ? 1 : 0;
  const pts = Math.min(MAKE_MAX_POINTS, Math.floor((n.length - head) / 3));
  if (pts < (kind === 'tube' ? 2 : 3)) return null;
  const out = head ? [size(n[0], 0.3)] : [];
  for (let i = 0; i < pts * 3; i++) out.push(at(head + i));
  return out;
}

// One part from primitives: the shape every door rebuilds, whoever sent it.
function part(kind, nums, o = {}) {
  const n = shapeNumbers(kind, nums);
  if (!n) return null;
  const p = { k: kind, n };
  if (kind === 'word') {
    const t = String(o.t || '').replace(/[^\p{L}\p{N} !?.,'&+♥-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, MAKE_LETTERS);
    if (!t) return null;
    p.t = t;
  }
  if (kind === 'math') {
    // only what formula.mjs can read, and what stands somewhere; in characters that cannot close the block or the quote
    const t = String(o.t || '').replace(/["“”<>|]/g, ' ').replace(/\s+/g, ' ').trim();
    const f = t && t.length <= FORMULA_MAX ? formula(t) : null;
    if (!f || !(reach > LIMIT ? skinOf(f, MATH_REACH, 12) : f.stands ??= !!skinOf(f, LIMIT, 12))) return null;
    p.t = t; if (reach > LIMIT) p.far = MATH_REACH;
  }
  if (/^#[0-9a-f]{6}$/.test(o.c || '')) p.c = o.c;
  if (o.m) p.m = o.m === 'z' ? 'z' : true;
  if (o.lay === 'flat' || o.lay === 'side') p.lay = o.lay;
  if (Array.isArray(o.turn) && o.turn.length === 3) { const t = o.turn.map((v) => Math.round(clampN(+v || 0, -360, 360))); if (t.some(Boolean)) p.turn = t; }
  if (o.as !== undefined && o.as !== null && Number.isFinite(+o.as)) p.as = nine(o.as);
  for (const w of ['swing', 'stride']) if (Array.isArray(o[w]) && nine(o[w][0])) p[w] = [nine(o[w][0]), nine(o[w][1] ?? 4), nine(o[w][2])];
  return p;
}

// THE TRUST BOUNDARY'S HALF: whatever arrives, only this comes out. For a
// stream's viewers, the worn record and anything read back off a disk.
export function cleanMade(list, far = LIMIT) { reach = far; try { return cleaned(list); } finally { reach = LIMIT; } }
function cleaned(list) {
  if (!Array.isArray(list)) return null;
  const out = []; let maths = 0;
  for (const p of list.slice(0, MAKE_MAX_PARTS)) {
    if (!p || typeof p !== 'object' || typeof p.k !== 'string' || !own(KINDS, p.k) || !Array.isArray(p.n)) continue;
    if (p.k === 'math' && ++maths > MAKE_MAX_MATHS) continue;
    const c = part(p.k, p.n.slice(0, 1 + MAKE_MAX_POINTS * 3), p);
    if (c) out.push(c);
  }
  return out.length ? out : null;
}

// Read the inside of a block. `colorOf` turns a colour word into #rrggbb, or
// null. Forgiving, as every block here is: a word it does not know is stepped
// over, a part that does not stand is left out. `odd` collects both.
export function readMade(text, colorOf, odd = null, far = LIMIT) { reach = far; try { return readParts(text, colorOf, odd); } finally { reach = LIMIT; } }
function readParts(text, colorOf, odd) {
  const out = [];
  let maths = 0;
  // parts end at a bar, a line or a semicolon, except inside the quotes of an equation, which may be written on three lines
  for (const piece of String(text || '').match(/(?:\b(?:maths?|formula|equation|function|surface)\s*["“”][^"“”]*["“”]|[^|\n;])+/gi) || []) {
    if (out.length >= MAKE_MAX_PARTS) break;
    // the letters of a word part are taken out first, in quotes or bare
    let src = piece.trim(), letters = null;
    const q = /["“”]([^"“”]{1,600})["“”]/.exec(src);
    if (q) { letters = q[1]; src = src.slice(0, q.index) + ' ' + src.slice(q.index + q[0].length); }
    const toks = src.toLowerCase().match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b|[-+]?(?:\d+\.?\d*|\.\d+)|[a-z]+/g) || [];
    if (!toks.length) continue;
    let kind = null;
    const nums = [], o = {};
    const isNum = (t) => t !== undefined && /^[-+]?[.\d]/.test(t);
    const take = (i, most) => { const got = []; while (got.length < most && isNum(toks[i + 1 + got.length])) got.push(+toks[i + 1 + got.length]); return got; };
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      if (isNum(t)) { if (kind) nums.push(+t); continue; }
      if (!kind && own(KIND_OF, t)) {
        kind = KIND_OF[t];
        if (kind === 'word' && letters === null && toks[i + 1] && !isNum(toks[i + 1])) {
          const run = []; while (toks[i + 1] && !isNum(toks[i + 1])) run.push(toks[++i]);
          letters = run.join(' ');
        }
        continue;
      }
      // the other side too: across the middle, or 'mirror z' front to back, for a thing seen in profile
      if (t === 'mirror' || t === 'mirrored') { o.m = true; if (toks[i + 1] === 'z' || toks[i + 1] === 'x') o.m = toks[++i] === 'z' ? 'z' : true; continue; }
      if (t === 'flat' || t === 'side') { o.lay = t; continue; }
      if (t === 'turn') { const g = take(i, 3); i += g.length; while (g.length < 3) g.push(0); o.turn = g; continue; }
      if (t === 'as') { const g = take(i, 1); i += g.length; if (g.length) o.as = g[0]; continue; }
      if (t === 'swing' || t === 'stride') { const g = take(i, 3); i += g.length; o[t] = g; continue; }
      // a colour: a name, a shade and a name ('dark blue'), or hex
      const two = toks[i + 1] && /^(light|pale|dark|deep)$/.test(t) ? colorOf(t + ' ' + toks[i + 1]) : null;
      if (two) { o.c = two; i += 1; continue; }
      const c = colorOf(t);
      if (c) { o.c = c.length === 4 ? '#' + [...c.slice(1)].map((h) => h + h).join('') : c; continue; }
      if (odd) odd.push(t);
    }
    if (kind === 'word' || kind === 'math') o.t = letters;
    const p = kind && !(kind === 'math' && ++maths > MAKE_MAX_MATHS) ? part(kind, nums, o) : null;
    if (p) out.push(p); else if (odd) odd.push(piece.trim().slice(0, 40));
  }
  return out.length ? out : null;
}
/** One part as only what was read of it: a word nothing understood is left out, so text meant for nobody cannot travel in it. */
export function tidyPart(piece, colorOf, far) {
  const odd = []; if (!readMade(piece, colorOf, odd, far)) return null;
  const q = /["“”]([^"“”]{1,600})["“”]/.exec(piece), src = q ? piece.slice(0, q.index) + ' ' + piece.slice(q.index + q[0].length) : piece, un = new Set(odd);
  let letters = q ? ` "${q[1]}"` : '';
  const out = (src.toLowerCase().match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b|[-+]?(?:\d+\.?\d*|\.\d+)|[a-z]+/g) || []).filter((t) => !un.has(t))
    .map((t) => { if (letters && ['word', 'math'].includes(KIND_OF[t])) { t += KIND_OF[t] === 'math' ? ` "${unnamed(q[1])}"` : letters; letters = ''; } return t; });
  return out.join(' ');
}

// Said back in the words it was written in: what the presence reads of itself,
// and what a kept form is kept as.
export function madeWords(list) {
  return (list || []).map((p) => [
    p.k, ...(p.t ? ['"' + p.t + '"'] : []), ...p.n, ...(p.c ? [p.c] : []), ...(p.lay ? [p.lay] : []), ...(p.turn ? ['turn', ...p.turn] : []),
    ...(p.m ? [p.m === 'z' ? 'mirror z' : 'mirror'] : []), ...(p.as !== undefined ? ['as', p.as] : []), ...(p.swing ? ['swing', ...p.swing] : []), ...(p.stride ? ['stride', ...p.stride] : []),
  ].join(' ')).join(' | ');
}

// ---- standing on it --------------------------------------------------------

const TAU = Math.PI * 2;
const hash = (i) => { let h = Math.imul(i ^ (i >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const frameOf = (t) => { const u = unit(cross(Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], t)); return [u, cross(t, u)]; };
const D = Math.PI / 180;
function turned(p, c, deg) {
  let [x, y, z] = sub(p, c);
  const [ax, ay, az] = deg.map((d) => d * D);
  let s = Math.sin(ax), k = Math.cos(ax); [y, z] = [k * y - s * z, s * y + k * z];
  s = Math.sin(ay); k = Math.cos(ay); [x, z] = [k * x + s * z, -s * x + k * z];
  s = Math.sin(az); k = Math.cos(az); [x, y] = [k * x - s * y, s * x + k * y];
  return [x + c[0], y + c[1], z + c[2]];
}
function spline(P, t) {
  const n = P.length - 1, f = clampN(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), u = f - i;
  const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)];
  return [0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u));
}
// The body is light on dark, so nothing on it can be darker than the room: a
// black tyre is the dimmest light that is still seen.
const rainbow = (h) => [0, 8, 4].map((n) => { const k = (n + h * 12) % 12; return 0.6 - 0.4 * Math.max(-1, Math.min(k - 3, 9 - k, 1)); });   // hue 0..1, bright
const lit = (c) => { const m = Math.max(...c); return m >= 0.46 ? c : m < 0.02 ? [0.46, 0.46, 0.5] : c.map((v) => v * 0.46 / m); };
const triples = (n, from = 0) => { const P = []; for (let i = from; i + 2 < n.length; i += 3) P.push([n[i], n[i + 1], n[i + 2]]); return P; };

// Each kind: its area, one place on it from three even numbers, its normal
// there, the joint it turns about, and whether a point is inside it.
function solid(p, letters) {
  const n = p.n, c = [n[0], n[1], n[2]];
  let s;
  if (p.k === 'ball') {
    const [, , , a, b, d] = n;
    s = { area: 4 * Math.PI * ((((a * b) ** 1.6 + (a * d) ** 1.6 + (b * d) ** 1.6) / 3) ** (1 / 1.6)), c,
      at: (u, v) => { const y = 1 - 2 * u, r = Math.sqrt(Math.max(0, 1 - y * y)), q = [r * Math.cos(TAU * v), y, r * Math.sin(TAU * v)];
        return [[c[0] + q[0] * a, c[1] + q[1] * b, c[2] + q[2] * d], unit([q[0] / a, q[1] / b, q[2] / d])]; },
      inside: (q) => ((q[0] - c[0]) / a) ** 2 + ((q[1] - c[1]) / b) ** 2 + ((q[2] - c[2]) / d) ** 2 };
  } else if (p.k === 'box') {
    const h = [n[3] / 2, n[4] / 2, n[5] / 2], A = [h[1] * h[2], h[0] * h[2], h[0] * h[1]], sum = A[0] + A[1] + A[2];
    s = { area: 8 * sum, c,
      at: (u, v, w) => { let ax = 0, f = w * sum; while (ax < 2 && f > A[ax]) { f -= A[ax]; ax += 1; }
        const g = clampN(f / A[ax], 0, 0.9999) * 2, side = g < 1 ? -1 : 1, q = [0, 0, 0], nn = [0, 0, 0], i = (ax + 1) % 3, j = (ax + 2) % 3;
        q[ax] = side * h[ax]; q[i] = (2 * u - 1) * h[i]; q[j] = (2 * v - 1) * h[j]; nn[ax] = side;
        return [[c[0] + q[0], c[1] + q[1], c[2] + q[2]], nn]; },
      inside: (q) => Math.max(Math.abs(q[0] - c[0]) / h[0], Math.abs(q[1] - c[1]) / h[1], Math.abs(q[2] - c[2]) / h[2]) ** 2 };
  } else if (p.k === 'cone') {
    const b = [n[3], n[4], n[5]], r0 = n[6], r1 = n[7], ax = sub(b, c), L = len(ax) || 1e-3, t = unit(len(ax) ? ax : [0, 1, 0]), [e1, e2] = frameOf(t);
    const side = Math.PI * (r0 + r1) * Math.hypot(L, r1 - r0), cap0 = Math.PI * r0 * r0, cap1 = Math.PI * r1 * r1, sum = side + cap0 + cap1;
    s = { area: sum, c,
      at: (u, v, w) => { const an = TAU * v, d = [0, 1, 2].map((k) => Math.cos(an) * e1[k] + Math.sin(an) * e2[k]);
        let f = w * sum, h, r, nn;
        // rounded ends, not lids: a limb reads as a limb
        if (f < side) { const k = r1 / Math.max(1e-6, r0); h = Math.abs(k - 1) < 1e-3 ? u : (Math.sqrt(1 + u * (k * k - 1)) - 1) / (k - 1); r = r0 + (r1 - r0) * h; h *= L; nn = d; }
        else { const top = f - side > cap0, R = top ? r1 : r0, q = Math.sqrt(u), up = Math.sqrt(Math.max(0, 1 - q * q)) * (top ? 1 : -1); r = R * q; h = (top ? L : 0) + R * up * 0.8; nn = unit([0, 1, 2].map((k) => d[k] * q + t[k] * up)); }
        return [[0, 1, 2].map((k) => c[k] + t[k] * h + d[k] * r), nn]; },
      inside: (q) => { const v = sub(q, c), h = dot(v, t); if (h < 0 || h > L) return 9; const r = r0 + (r1 - r0) * h / L, o = [0, 1, 2].map((k) => v[k] - t[k] * h); return dot(o, o) / Math.max(1e-6, r * r); } };
  } else if (p.k === 'tube') {
    const P = triples(n, 1), r = n[0], N = 48, S = [], acc = [0];
    for (let i = 0; i <= N; i++) { S.push(spline(P, i / N)); if (i) acc.push(acc[i - 1] + len(sub(S[i], S[i - 1]))); }
    const L = acc[N] || 1e-3;
    s = { area: Math.max(TAU * r * L, 0.6 * L), c: P[0],
      at: (u, v) => { const want = u * L; let i = 1; while (i < N && acc[i] < want) i += 1;
        const f = (want - acc[i - 1]) / Math.max(1e-6, acc[i] - acc[i - 1]), q = [0, 1, 2].map((k) => S[i - 1][k] + (S[i][k] - S[i - 1][k]) * f), t = unit(sub(S[i], S[i - 1])), [e1, e2] = frameOf(t);
        const d = [0, 1, 2].map((k) => Math.cos(TAU * v) * e1[k] + Math.sin(TAU * v) * e2[k]);
        return [[0, 1, 2].map((k) => q[k] + d[k] * r), d]; } };
  } else if (p.k === 'ring') {
    const R = n[3], r = n[4];
    const lie = p.lay === 'flat' ? (q) => [q[0], q[2], -q[1]] : p.lay === 'side' ? (q) => [q[2], q[1], -q[0]] : (q) => q;
    s = { area: TAU * R * TAU * r, c,
      at: (u, v) => { const a = TAU * u, b = TAU * v, d = [Math.cos(a), Math.sin(a), 0], nn = [d[0] * Math.cos(b), d[1] * Math.cos(b), Math.sin(b)];
        const q = lie([d[0] * R + nn[0] * r, d[1] * R + nn[1] * r, nn[2] * r]);
        return [[c[0] + q[0], c[1] + q[1], c[2] + q[2]], lie(nn)]; } };
  } else if (p.k === 'sheet') {
    const P = triples(n), m = [0, 1, 2].map((k) => P.reduce((x, q) => x + q[k], 0) / P.length), T = [];
    let sum = 0;
    // three corners are one triangle; more fan out from the middle, each edge once
    const tri = P.length === 3 ? [[P[0], P[1], P[2]]] : P.map((q, i) => [m, q, P[(i + 1) % P.length]]);
    for (const [a, b, d] of tri) { const x = cross(sub(b, a), sub(d, a)), ar = len(x) / 2; sum += ar; T.push({ a, b, d, end: sum, n: unit(x) }); }
    s = { area: 2 * sum, c: P[0],
      at: (u, v, w) => { const f = w * sum, t = T.find((x) => f <= x.end) || T[T.length - 1], q = Math.sqrt(u);
        return [[0, 1, 2].map((k) => t.a[k] * (1 - q) + t.b[k] * q * (1 - v) + t.d[k] * q * v), t.n]; } };
  } else if (p.k === 'math') {
    const k = n[3], skin = skinOf(formula(p.t), p.far || LIMIT);
    if (!skin) return null;
    s = { area: skin.area * k * k, c, at: (u, v, w) => { const [q, nn, hue] = skin.at(u, v, w); return [[c[0] + q[0] * k, c[1] + q[1] * k, c[2] + q[2] * k], nn, hue]; } };
  } else {
    // a word: whoever holds a pen gives the ink as points in a unit-high box
    const ink = (letters && letters(p.t)) || null;
    if (!ink || !ink.length) return null;
    const h = n[3], wide = ink.wide || 1, cell = h / (ink.rows || 60);
    s = { area: 2 * ink.length / 2 * cell * cell * 2.2, c,
      at: (u, v, w) => { const i = Math.min(ink.length / 2 - 1, Math.floor(w * ink.length / 2)) * 2;
        return [[c[0] + (ink[i] - wide / 2) * h + (u - 0.5) * cell, c[1] + (0.5 - ink[i + 1]) * h + (v - 0.5) * cell, c[2]], [0, 0, 1]]; } };
  }
  if (p.turn) {
    const base = s, ce = p.k === 'cone' || p.k === 'tube' || p.k === 'sheet' ? s.c : c;
    s = { ...base, at: (u, v, w) => { const [q, nn, hue] = base.at(u, v, w); return [turned(q, ce, p.turn), turned(nn, [0, 0, 0], p.turn), hue]; }, inside: null };
  }
  return s;
}

// Which mote is where round the body, band by band: the same for every form, so
// worked out once.
const known = new Map();
function bearingsOf(count, band) {
  if (known.has(count)) return known.get(count);
  const golden = Math.PI * (3 - Math.sqrt(5)), out = new Uint32Array(count);
  for (let b = 0; b < count; b += band) {
    const m = Math.min(band, count - b), at = Array.from({ length: m }, (_, j) => { const a = golden * (b + j); return [Math.atan2(Math.sin(a), Math.cos(a)), b + j]; }).sort((x, y) => x[0] - y[0]);
    at.forEach((x, j) => { out[b + j] = x[1]; });
  }
  known.set(count, out); return out;
}

// Stand `count` motes on it. Deterministic: the same sentence is the same body.
//
//   pos   xyz a mote, centred and scaled so the farthest is at 1
//   part  which part each belongs to, 0..9, for the masks
//   rgb   its colour, or null when no part named one (then the palette is worn)
//   wide  half its width, of a body one across; an upright screen has to hold it
//   grain how large a mote should be drawn, by how tightly they are packed
//   mid, by, area  where the middle was, how far a body one across reaches, and
//         how much skin, all in the space it was said in (holo-stage.js puts a
//         thing back exactly where it was said to be)
//   move  (t, out) => writes the swinging parts at that second; null when still
//
// EACH MOTE GOES TO THE PLACE NEAREST ITS OWN BEARING. The motes keep a fixed
// order down the sphere, and a palette, a painting, ripple, @band and @top are
// all written against it. So the places are sorted the same way, by height and
// then by bearing in each band, and what was said about the top of the body is
// said about the top of the thing.
export function standOn(list, count, { letters = null, plain = [0.86, 0.9, 1], number = null, apart = null, within = LIMIT } = {}) {
  const parts = cleanMade(list, within);
  if (!parts || !(count > 0)) return null;
  const S = [];
  parts.forEach((p, i) => {
    const s = solid(p, letters);
    if (!s || !(s.area > 0) || !Number.isFinite(s.area)) return;
    const id = number ? number[i] ?? i : p.as !== undefined ? p.as : Math.min(9, i);   // `number`: a hologram's own, past nine
    const rgb = p.c ? lit([1, 3, 5].map((k) => parseInt(p.c.slice(k, k + 2), 16) / 255)) : null;
    const lead = p.swing || p.stride ? p : null;
    S.push({ s, id, rgb, i, flip: 1, fx: 1, fz: 1, lead });
    if (p.m) S.push({ s, id, rgb, i, flip: -1, fx: p.m === 'z' ? 1 : -1, fz: p.m === 'z' ? -1 : 1, lead });
  });
  if (!S.length) return null;
  // A GROUP SWINGS TOGETHER. Parts given the same number with `as` share the
  // joint and the swing of the first of them that has one: a hand goes with its
  // arm, and a rider with the board.
  const joints = [];
  for (const x of S) {
    let lead = x.lead ? x : null;
    if (!lead && parts[x.i].as !== undefined) lead = S.find((y) => y.lead && y.id === x.id && (y.flip === x.flip || !parts[y.i].m)) || null;
    x.joint = -1;
    if (!lead) continue;
    const p = lead.lead, key = lead.i + ':' + lead.flip;
    let j = joints.findIndex((q) => q.key === key);
    if (j < 0) { j = joints.length; joints.push({ key, c: [lead.s.c[0] * lead.fx, lead.s.c[1], lead.s.c[2] * lead.fz], swing: p.swing || null, stride: p.stride || null, flip: lead.flip, fx: lead.fx }); }
    x.joint = j;
  }
  // A small part gets more than its share, or an eye is three motes.
  const W = S.map((x) => x.s.area ** 0.72), sumW = W.reduce((a, b) => a + b, 0), floor = Math.min(70, count / (S.length * 3));
  const free = Math.max(0, count - floor * S.length);
  const P = new Float32Array(count * 3), own_ = new Uint8Array(count), light = new Float32Array(count);
  let tint = null;   // the colour a formula gave each mote (its hue)
  let at = 0, area = 0;
  const SUN = unit([-0.35, 0.8, 0.55]);
  S.forEach((x, k) => {
    const last = k === S.length - 1, m = last ? count - at : Math.min(count - at, Math.round(floor + free * W[k] / sumW));
    area += x.s.area; x.motes = m;
    let seq = 1 + k * 977;
    for (let g = 0; g < m; g++) {
      let q = null, nn = null, hue;
      for (let tries = 0; tries < 6; tries++) {
        seq += 1;
        // three even sequences (the plastic number's, R3)
        // (and the second shaken loose: along a thin tube two even sequences draw a spring)
        const u = (seq * 0.8191725134) % 1, v = (seq * 0.6710436067 + hash(seq)) % 1, w = (seq * 0.5497004779) % 1;
        [q, nn, hue] = x.s.at(u, v, w);
        // what is buried inside another part is not surface: stand elsewhere
        let buried = false;
        for (const y of S) if (y !== x && !apart?.(x.i, y.i) && y.s.inside && y.joint === x.joint && y.s.inside([q[0] * x.fx * y.fx, q[1], q[2] * x.fz * y.fz]) < 0.8) { buried = true; break; }
        if (!buried || parts[x.i].k === 'word') break;      // a letter behind something is still a letter: Rosa lost the foot of her name
      }
      const o = at * 3;
      P[o] = q[0] * x.fx; P[o + 1] = q[1]; P[o + 2] = q[2] * x.fz;
      own_[at] = k;
      if (hue !== undefined) (tint ||= new Float32Array(count).fill(-1))[at] = hue;
      light[at] = 0.8 + 0.4 * Math.max(-0.6, nn[0] * x.fx * SUN[0] + nn[1] * SUN[1] + nn[2] * x.fz * SUN[2]);
      at += 1;
    }
  });
  // centre, and scale by its own farthest mote
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < count; i++) for (let k = 0; k < 3; k++) { const v = P[i * 3 + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
  const mid = lo.map((v, k) => (v + hi[k]) / 2);
  let far = 0;
  for (let i = 0; i < count; i++) far = Math.max(far, Math.hypot(P[i * 3] - mid[0], P[i * 3 + 1] - mid[1], P[i * 3 + 2] - mid[2]));
  const sc = 1 / Math.max(1e-6, far), wide = (hi[0] - lo[0]) / 2 * sc;   // half as wide as this, of a body one across
  // by height, then by bearing inside each band, as the motes themselves lie.
  // (Numbers sorted as numbers, the place carried in the low digits: this runs
  // between two frames, and a comparator over 24,000 took most of one.)
  const band = Math.max(8, Math.round(Math.sqrt(count) * 1.6)), bearings = bearingsOf(count, band), K = 65536;
  const key = new Float64Array(count);
  for (let i = 0; i < count; i++) key[i] = Math.round((hi[1] - P[i * 3 + 1]) * sc * 4e6) * K + i;
  key.sort();
  const pos = new Float32Array(count * 3), partOf = new Float32Array(count), fine = parts.some((p) => p.k === 'word') ? new Float32Array(count).fill(1) : null, joint = new Int16Array(count);
  const painted = !!tint || S.some((x) => x.rgb), rgb = painted ? new Float32Array(count * 3) : null;
  for (let b = 0; b < count; b += band) {
    const m = Math.min(band, count - b), here = new Float64Array(m);
    for (let j = 0; j < m; j++) { const i = key[b + j] % K; here[j] = Math.round((Math.atan2(P[i * 3 + 2] - mid[2], P[i * 3] - mid[0]) + 4) * 1e6) * K + i; }
    here.sort();
    for (let j = 0; j < m; j++) {
      const from = here[j] % K, to = bearings[b + j], x = S[own_[from]];
      for (let k = 0; k < 3; k++) pos[to * 3 + k] = (P[from * 3 + k] - mid[k]) * sc;
      partOf[to] = x.id; joint[to] = x.joint;
      // a small word gets more than its share too, and motes as large as everybody else's made it a white smudge: they are as
      // small as they stand close, so that it can be read
      if (fine && parts[x.i].k === 'word') fine[to] = clampN(0.8 * Math.sqrt((x.s.area / x.motes) / (area / count)), 0.35, 1);
      if (rgb) { const c = tint && tint[from] >= 0 ? rainbow(tint[from]) : x.rgb || plain; for (let k = 0; k < 3; k++) rgb[to * 3 + k] = Math.min(1, c[k] * light[from]); }
    }
  }
  const J = joints.map((j) => ({ ...j, c: j.c.map((v, k) => (v - mid[k]) * sc) }));
  const movers = J.length ? Array.from({ length: count }, (_, i) => i).filter((i) => joint[i] >= 0) : null;
  const move = movers && ((t, out) => {
    const R = J.map((j) => {
      // swing: across the picture, and one mirrored left to right the other way, as
      // wings do; mirrored front to back, half a step behind, as a horse's legs are;
      // stride: toward the person and back, and a mirrored one half a step behind
      const turn = (g, off) => (g ? g[0] * 0.13 * Math.sin(t * (0.6 + g[1] * 0.75) + g[2] / 9 * TAU + off) : 0);
      const a = turn(j.swing, j.flip < 0 && j.fx > 0 ? Math.PI : 0) * j.fx, b = turn(j.stride, j.flip < 0 ? Math.PI : 0);
      return [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
    });
    for (const i of movers) {
      const j = J[joint[i]], [ca, sa, cb, sb] = R[joint[i]], o = i * 3;
      const x = pos[o] - j.c[0], y = pos[o + 1] - j.c[1], z = pos[o + 2] - j.c[2];
      const y1 = cb * y - sb * z, z1 = sb * y + cb * z;
      out[o] = j.c[0] + ca * x - sa * y1; out[o + 1] = j.c[1] + sa * x + ca * y1; out[o + 2] = j.c[2] + z1;
    }
  });
  // how much skin there is for the motes, against the sphere they rest on
  const skin = area * sc * sc / (4 * Math.PI);
  return { pos, part: partOf, fine, rgb, move, grain: clampN(1.75 * Math.sqrt(skin), 0.62, 1.2), wide, count, mid, by: far, area };
}
