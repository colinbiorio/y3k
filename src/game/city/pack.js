// pack.js — THE CITY'S SHAPES AND ITS LIGHT, PACKED SMALL FOR THE WAY: how sculpt.mjs and light.mjs write them (scripts/city/) and how
// figure.js and maps.js read them back. No three.js here, so Node has it too. Nothing is squeezed here: each number is kept as how far
// it is from what the ones beside it lead one to expect, which is mostly little or nothing, and the server's own brotli (delivery.mjs)
// makes a third or a quarter of what the same numbers came to before.
//
//  - A FIGURE: its triangles in an order in which each shares an edge with one just told, its corners in the order they are first
//    used; a corner is foretold from the triangle over the edge it stands on (as if the two lay flat, a parallelogram).
//  - THE LIGHT: a cell is foretold as the middle one of the three before it (along, up, across).
const text = { to: new TextEncoder(), from: new TextDecoder() }, zig = (d) => { d = (d << 16) >> 16; return ((d << 1) ^ (d >> 15)) & 65535; }, zag = (z) => (z >>> 1) ^ -(z & 1);
export const PLACE = 16383, LINES = 128;                   // a corner's place is kept in so many steps across the figure; a stripe's phase in so many parts

const wrapUp = (head, parts) => { const h = text.to.encode(JSON.stringify(head)), n = h.length + ((4 - (h.length % 4)) % 4), out = new Uint8Array(4 + n + parts.reduce((a, b) => a + b.length, 0)).fill(32, 4, 4 + n); new DataView(out.buffer).setUint32(0, n, true); out.set(h, 4); let p = 4 + n; for (const b of parts) { out.set(b, p); p += b.length; } return out; };
const unwrap = (buf) => { const b = ArrayBuffer.isView(buf) ? buf : new Uint8Array(buf), n = new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(0, true); return { head: JSON.parse(text.from.decode(b.subarray(4, 4 + n))), body: b.subarray(4 + n) }; };

// ---- what a corner is foretold from: the edge it stands over (a, b) and the corner across it (o); or one neighbour; or the last corner told
function createFore(n, tris) {
  const size = 1 << Math.ceil(Math.log2(Math.max(16, tris * 6))), keys = new Uint32Array(size).fill(0xffffffff), vals = new Int32Array(size), A = new Int32Array(n).fill(-1), B = new Int32Array(n).fill(-1), O = new Int32Array(n).fill(-1), mask = size - 1;
  const slot = (a, b) => { const key = a < b ? a * 65536 + b : b * 65536 + a; let i = (Math.imul(key, 0x9e3779b1) >>> 7) & mask; while (keys[i] !== 0xffffffff && keys[i] !== key) i = (i + 1) & mask; return [i, key]; };
  return { A, B, O, tri(v0, v1, v2, from) {          // `from`: corners from this number on are new in this triangle
    const v = [v0, v1, v2]; if (v0 >= from || v1 >= from || v2 >= from) for (let k = 0; k < 3; k++) if (v[k] >= from) { const a = v[(k + 1) % 3], b = v[(k + 2) % 3], ka = a < v[k], kb = b < v[k]; if (ka && kb) { A[v[k]] = a; B[v[k]] = b; const [i, key] = slot(a, b); if (keys[i] === key) O[v[k]] = vals[i]; } else A[v[k]] = ka ? a : kb ? b : v[k] - 1; }
    for (let k = 0; k < 3; k++) { const [i, key] = slot(v[k], v[(k + 1) % 3]); keys[i] = key; vals[i] = v[(k + 2) % 3]; } } };
}
// how each kind of number is foretold: 0 as a parallelogram, 1 as the mean of the edge's two, 2 as the one beside it
const fore = (f, x, i, off, step, how) => { const a = f.A[i]; if (a < 0) return 0; const b = f.B[i], va = x[a * step + off]; if (b < 0 || how === 2) return va; const vb = x[b * step + off], o = f.O[i]; return how === 0 && o >= 0 ? va + vb - x[o * step + off] : (va + vb) >> 1; };
// [name, how many to a corner, two bytes to each?, foretold how]
const KEPT = [['q', 3, true, 0], ['nor', 3, false, 1], ['t1', 4, false, 1], ['t2', 4, false, 1], ['cut', 2, false, 2], ['line', 1, true, 0]], BONE = ['bone', 8, false, 2];

// triangles in an order in which each shares an edge with one just told, the shared edge first
function inOrder(idx, n) {
  const T = idx.length / 3, over = new Map(), key = (a, b) => (a < b ? a * n + b : b * n + a), done = new Uint8Array(T), out = [], stack = []; let at = 0;
  for (let t = 0; t < T; t++) for (let k = 0; k < 3; k++) { const e = key(idx[3 * t + k], idx[3 * t + ((k + 1) % 3)]), l = over.get(e); if (l) l.push(t); else over.set(e, [t]); }
  while (out.length < 3 * T) { while (done[at]) at++; stack.push(at, 0); while (stack.length) { const k0 = stack.pop(), t = stack.pop(); if (done[t]) continue; done[t] = 1; for (let k = 0; k < 3; k++) out.push(idx[3 * t + ((k0 + k) % 3)]);
    for (const k of [1, 2, 0]) { const kk = (k0 + k) % 3, e = key(idx[3 * t + kk], idx[3 * t + ((kk + 1) % 3)]); for (const u of over.get(e)) if (!done[u]) for (let i = 0; i < 3; i++) if (key(idx[3 * u + i], idx[3 * u + ((i + 1) % 3)]) === e) { stack.push(u, i); break; } } } }
  return out;
}
/** Figures to bytes. Each: { name, n, lo, hi, bones, idx, q (0…PLACE, three to a corner), nor (Int8), t1, t2, line (in stripes), cut, bone or null }. */
export function packFigures(list) {
  const heads = [], parts = [];
  for (const m of list) {
    if (m.n > 65535) throw new Error(m.name + ' has too many corners to pack'); const T = m.idx.length / 3, told = inOrder(m.idx, m.n), name = new Int32Array(m.n).fill(-1), back = new Int32Array(m.n), F = createFore(m.n, T), lo = new Uint8Array(3 * T), hi = new Uint8Array(3 * T); let next = 0;
    for (let t = 0; t < T; t++) { const from = next, v = [0, 0, 0]; for (let k = 0; k < 3; k++) { const i = told[3 * t + k]; if (name[i] < 0) { back[next] = i; name[i] = next; lo[3 * t + k] = hi[3 * t + k] = 0; v[k] = next++; } else { const c = next - name[i]; lo[3 * t + k] = c & 255; hi[3 * t + k] = c >> 8; v[k] = name[i]; } } F.tri(v[0], v[1], v[2], from); }
    const n = next, l0 = m.line.reduce((a, b) => Math.min(a, b), 0), src = { ...m, line: Int32Array.from(m.line, (x) => Math.round((x - l0) * LINES)) }; if (src.line.some((x) => x > 65535)) throw new Error(m.name + ': too many stripes to pack'); parts.push(lo, hi);
    for (const [key, step, two, how] of m.bone ? [...KEPT, BONE] : KEPT) { const x = new Int32Array(n * step); for (let i = 0; i < n; i++) for (let c = 0; c < step; c++) x[i * step + c] = src[key][back[i] * step + c]; for (let c = 0; c < step; c++) { const L = new Uint8Array(n), H = two ? new Uint8Array(n) : null; for (let i = 0; i < n; i++) { const d = x[i * step + c] - fore(F, x, i, c, step, how); if (two) { const z = zig(d); L[i] = z & 255; H[i] = z >> 8; } else L[i] = d & 255; } parts.push(L); if (H) parts.push(H); } }
    heads.push({ name: m.name, n, f: T, lo: m.lo, hi: m.hi, l0, skin: !!m.bone, bones: m.bones });
  }
  return wrapUp(heads, parts);
}
/** And back: the same, with `pos` (Float32, m) for `q`, the corners in their new order. */
export function unpackFigures(buf) {
  const { head, body } = unwrap(buf); let p = 0; const take = (n) => body.subarray(p, (p += n));
  return head.map((h) => {
    const T = h.f, n = h.n, lo = take(3 * T), hi = take(3 * T), idx = new Uint16Array(3 * T), F = createFore(n, T); let next = 0;
    for (let t = 0; t < 3 * T; t += 3) { const from = next; for (let k = t; k < t + 3; k++) { const c = lo[k] | (hi[k] << 8); idx[k] = c ? next - c : next++; } F.tri(idx[t], idx[t + 1], idx[t + 2], from); }
    const out = { name: h.name, n, bones: h.bones, idx, bone: null };
    for (const [key, step, two, how] of h.skin ? [...KEPT, BONE] : KEPT) { const x = two ? new Uint16Array(n * step) : key === 'nor' ? new Int8Array(n * step) : new Uint8Array(n * step); for (let c = 0; c < step; c++) { const L = take(n), H = two ? take(n) : null; for (let i = 0; i < n; i++) x[i * step + c] = fore(F, x, i, c, step, how) + (two ? zag(L[i] | (H[i] << 8)) : L[i]); } out[key] = x; }
    out.pos = Float32Array.from(out.q, (v, i) => h.lo[i % 3] + (v / PLACE) * (h.hi[i % 3] - h.lo[i % 3])); out.line = Float32Array.from(out.line, (v) => h.l0 + v / LINES); return out;
  });
}

// ---- the light: boxes of cells, for each light how much (three bytes) and from which way (three, signed, kept a little coarser)
const WAY = 4, middle = (a, b, c) => Math.max(Math.min(a, b), Math.min(Math.max(a, b), c));
const cells = (n, get, put) => { const [X, Y, Z] = n; for (let c = 0; c < 3; c++) for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { const i = 3 * (x + X * (y + Y * z)) + c, l = x ? get(i - 3) : 0, u = y ? get(i - 3 * X) : 0, f = z ? get(i - 3 * X * Y) : 0; put(i, middle(l, u, f)); } };
/** boxes: [{ box: which (0 the hall, 1 outside), n, o, s, parts: { sky: { e, d }, … } }] */
export function packLight(boxes) {
  const parts = []; for (const g of boxes) for (const { e, d } of Object.values(g.parts)) { const w = Int8Array.from(d, (v) => Math.max(-31, Math.min(31, Math.round(v / WAY)))); for (const a of [e, w]) { const out = new Uint8Array(a.length); let q = 0; cells(g.n, (i) => a[i], (i, g3) => { out[q++] = (a[i] - g3) & 255; }); parts.push(out); } }
  return wrapUp(boxes.map(({ box, n, o, s, parts: P }) => ({ box, n, o, s, parts: Object.keys(P) })), parts);
}
export function unpackLight(buf) {
  const { head, body } = unwrap(buf); let p = 0;
  return head.map((g) => ({ ...g, parts: Object.fromEntries(g.parts.map((name) => { const [e, d] = [Uint8Array, Int8Array].map((T) => { const a = new T(3 * g.n[0] * g.n[1] * g.n[2]); cells(g.n, (i) => a[i], (i, g3) => { a[i] = g3 + body[p++]; }); return a; }); for (let i = 0; i < d.length; i++) d[i] *= WAY; return [name, { e, d }]; })) }));
}
