// signs.js — THE WRITING. Every line on the walls is a text that stood (or stands) on walls like these: kings' names, the
// titles of Amun, Mut and Khonsu at Karnak, "given life". Written by Gardiner's sign numbers, set in groups as a scribe
// sets them: `-` begins the next group, `:` puts one sign over another, `*` one beside another, `( )` a group in a group.
// The signs' shapes are Noto Sans Egyptian Hieroglyphs (Google, SIL Open Font License), drawn here as pictures.
import { C } from './ink.js';
let SIGNS = null;
export async function loadSigns() { SIGNS = await (await fetch('/scripts/city/paint/signs.json')).json(); await document.fonts.load('64px "Noto Sans Egyptian Hieroglyphs"', SIGNS.A1).catch(() => {}); }
const FONT = '"Noto Sans Egyptian Hieroglyphs"';
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };

// what colour a sign is: one, or several, one for each closed part of it, from the top left on
const B = C.blue, G = C.green, R = C.red, Y = C.yellow, K = C.black, W = C.white, P = C.skin;
const TINT = {
  A: [P, W, P], B: [Y, K, W], C: [Y, B, P, G, R], D: [P], E: [W, R, W], F: [R, W], G: [B, G, Y, R, W], H: [G, Y], I: [G, Y], K: [B, Y], L: [Y, B, R], M: [G, Y], N: [B], O: [Y, B, R], P: [Y, R, B], Q: [B, Y, G],
  R: [Y, B, R], S: [B, Y, R], T: [R, Y], U: [R, Y], V: [G, Y], W: [B, R], X: [B], Y: [Y, R, B], Z: [K], AA: [G, Y],
  N5: [R, Y], N8: [R, Y], N14: [Y], N16: [K], N17: [K], N18: [Y], N19: [Y], N25: [R], N26: [R], N27: [R, Y], N28: [R, Y], N33: [Y], N35: [B], N35A: [B], N36: [B], N37: [B], X1: [B], X8: [W, B], V30: [G, Y], V31: [G], D21: [R], D4: [W, K], D10: [W, B, R],
  C10: [Y, G, R], C12: [Y, B, B, R], C1: [R, Y], C2: [R, P, Y], C7: [K, Y], C4: [Y, B], S34: [B, R], S40: [Y], S38: [Y], R11: [G, B, Y, R], R8: [Y, G], M17: [G], M23: [G], M24: [G], L2: [Y, R, B], L1: [K, B], I9: [Y], I10: [Y, G], I12: [Y, B, R], G14: [B, R, W, G], G5: [B, Y, W, R], G17: [Y, W, R], G39: [B, W, R], G43: [Y, R, W], G36: [B, W], G23: [B, W, R], Y5: [G, Y], Q1: [B, Y], Q3: [G], O49: [G, R], S12: [Y, B, R], Z2: [K], Z1: [K], Z4: [K], O28: [W, R], F12: [Y, R, W], F31: [R, W], F35: [R, Y], U21: [Y, R], U6: [Y, R], U7: [Y, R], S29: [W], O34: [R], V28: [Y], F18: [W], E1: [W, R], E2: [W, K], E10: [W, B], F4: [Y], F9: [Y, K], W24: [B], N41: [B],
};
const tintOf = (code) => TINT[code] || TINT[code.replace(/\d.*$/, '')] || [B];

// a sign, once: its lines, its whole shape filled, and its closed parts each in a colour
const kept = new Map();
function sign(code, size) {
  const key = code + '@' + size; if (kept.has(key)) return kept.get(key);
  const ch = SIGNS[code]; if (!ch) throw new Error('no sign ' + code);
  const g0 = canvas(4, 4).getContext('2d'); g0.font = `${size}px ${FONT}`;
  const m = g0.measureText(ch), l = m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight, u = m.actualBoundingBoxAscent, d = m.actualBoundingBoxDescent, pad = 3, w = Math.ceil(l + r) + 2 * pad, h = Math.ceil(u + d) + 2 * pad;
  const lines = canvas(w, h), g = lines.getContext('2d', { willReadFrequently: true }); g.font = `${size}px ${FONT}`; g.fillStyle = '#fff'; g.fillText(ch, pad + l, pad + u);
  const A = g.getImageData(0, 0, w, h).data, lab = new Int32Array(w * h).fill(-1), stack = [];
  // the ground outside, then each closed part
  const flood = (x0, y0, id) => { let n = 0; stack.push(y0 * w + x0); lab[y0 * w + x0] = id; while (stack.length) { const i = stack.pop(), x = i % w, y = (i / w) | 0; n++; for (const [a, b] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) if (a >= 0 && b >= 0 && a < w && b < h) { const j = b * w + a; if (lab[j] < 0 && A[4 * j + 3] < 118) { lab[j] = id; stack.push(j); } } } return n; };
  flood(0, 0, 0);
  const parts = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (lab[i] < 0 && A[4 * i + 3] < 118) parts.push([flood(x, y, parts.length + 1), parts.length + 1]); }
  const tints = tintOf(code), order = [...parts].sort((a, b) => b[0] - a[0]), colourOf = new Map(order.map(([, id], k) => [id, tints[k % tints.length]]));
  const whole = canvas(w, h), flat = canvas(w, h), wi = new ImageData(w, h), fi = new ImageData(w, h);
  const rgb = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)], first = rgb(tints[0]);
  for (let i = 0; i < w * h; i++) {
    if (lab[i] === 0) continue;
    wi.data.set([255, 255, 255, 255], 4 * i);
    const c = lab[i] > 0 ? rgb(colourOf.get(lab[i])) : first; fi.data.set([...c, 255], 4 * i);
  }
  whole.getContext('2d').putImageData(wi, 0, 0); flat.getContext('2d').putImageData(fi, 0, 0);
  const out = { w: w / size, h: h / size, lines, whole, flat, pad: pad / size, parts: parts.length };
  kept.set(key, out); return out;
}
const tinted = new Map();
function inColour(cv, colour, key) { const k = key + colour; if (tinted.has(k)) return tinted.get(k); const c = canvas(cv.width, cv.height), g = c.getContext('2d'); g.fillStyle = colour; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(cv, 0, 0); tinted.set(k, c); return c; }

// one sign, its box's lower left corner at (x, y), w by h metres
export function put(S, code, x, y, w, h, { colour = null, deep = 0.85, flip = false, line = C.line, lines = 0.9 } = {}) {
  const need = h * S.k * S.py / S.h, size = need > 700 ? 1024 : need > 330 ? 640 : need > 150 ? 320 : need > 70 ? 160 : 80, s = sign(code, size);
  const draw = (g, cv) => { g.save(); g.translate(x + w / 2, y + h / 2); g.scale(flip ? -1 : 1, -1); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(cv, -w / 2, -h / 2, w, h); g.restore(); };
  if (deep > 0) { S.cut.save(); S.cut.globalAlpha = deep; S.cut.globalCompositeOperation = 'lighten'; draw(S.cut, s.whole); S.cut.restore(); }
  draw(S.col, colour ? inColour(s.whole, colour, code + size) : s.flat);
  if (lines) { S.col.save(); S.col.globalAlpha = lines; draw(S.col, inColour(s.lines, line, 'l' + code + size)); S.col.restore(); S.inc.save(); S.inc.globalAlpha = 0.6; draw(S.inc, s.lines); S.inc.restore(); }
}
export const shapeOf = (code) => { const s = sign(code, 320); return [s.w, s.h]; };

// ---- setting: a text as a tree of groups, and where each sign of it goes in a line one unit tall
function read(text) {
  let i = 0;
  const atom = () => { if (text[i] === '(') { i++; const g = down(); i++; return g; } let s = ''; while (i < text.length && /[A-Za-z0-9]/.test(text[i])) s += text[i++]; return { s: s.toUpperCase() }; };
  const beside = () => { const l = [atom()]; while (text[i] === '*') { i++; l.push(atom()); } return l.length > 1 ? { row: l } : l[0]; };
  const down = () => { const l = [beside()]; while (text[i] === ':') { i++; l.push(beside()); } return l.length > 1 ? { stack: l } : l[0]; };
  const out = []; while (i < text.length) { if (/[\s-]/.test(text[i])) { i++; continue; } out.push(down()); } return out;
}
const GAP = 0.09;
function size(n) { if (n.s) { const [w, h] = shapeOf(n.s); return [w, Math.min(1, h)]; } if (n.row) { const z = n.row.map(size); return [z.reduce((a, b) => a + b[0], 0) + GAP * (z.length - 1), Math.max(...z.map((q) => q[1]))]; } const z = n.stack.map(size); return [Math.max(...z.map((q) => q[0])), z.reduce((a, b) => a + b[1], 0) + GAP * (z.length - 1)]; }
function lay(n, x, y, w, h, out) {       // fit the group in a box, keeping its shape, in the box's middle
  const [a, b] = size(n), k = Math.min(w / a, h / b, 1.0 * Math.max(h, w)), W0 = a * k, H0 = b * k, x0 = x + (w - W0) / 2, y0 = y + (h - H0) / 2;
  if (n.s) { out.push([n.s, x0, y0, W0, H0]); return; }
  if (n.row) { let at = x0; for (const q of n.row) { const [qw] = size(q); lay(q, at, y0, qw * k, H0, out); at += (qw + GAP) * k; } return; }
  let at = y0 + H0; for (const q of n.stack) { const qh = size(q)[1] * k; at -= qh; lay(q, x0, at, W0, qh, out); at -= GAP * k; }
}
// a line of text `tall` metres high from (x, y); answers how long it came to. rtl: it reads from the right, its signs facing right
export function lineOf(S, text, x, y, tall, { rtl = false, len = 0, ...o } = {}) {
  const groups = read(text), boxes = []; let at = 0;
  for (const g of groups) { const [w, h] = size(g), k = Math.min(1, 1 / h), W0 = Math.max(0.2, w * k); lay(g, at, 0, W0, 1, boxes); at += W0 + GAP * 1.2; }
  const whole = (at - GAP * 1.2) * tall, k = len && whole > len ? len / whole : 1, pad = len ? (len - whole * k) / 2 : 0;
  for (const [s, bx, by, w, h] of boxes) { const X = bx * tall * k, W0 = w * tall * k; put(S, s, x + pad + (rtl ? whole * k - X - W0 : X), y + by * tall, W0, h * tall, { ...o, flip: rtl }); }
  return whole * k;
}
// a column of text `wide` metres across, from its top (x, y) down; answers how far down it came
export function columnOf(S, text, x, y, wide, { rtl = false, len = 0, fill = false, ...o } = {}) {
  const groups = read(text), boxes = [], tall = groups.map((g) => { const [w, h] = size(g), k = Math.min(1 / w, 1 / Math.max(h, 0.001), 1.25); return Math.max(0.14, h * k); }), all = tall.reduce((a, b) => a + b, 0) + GAP * (groups.length - 1);
  const more = fill && len > all * wide && groups.length > 1 ? Math.min(0.4, (len / wide - all) / (groups.length - 1)) : 0; let at = fill && len > all * wide ? Math.max(0, (len / wide - all - more * (groups.length - 1)) / 2) : 0;
  groups.forEach((g, i) => { lay(g, 0, -at - tall[i], 1, tall[i], boxes); at += tall[i] + GAP + more; });
  const k = len && at * wide > len ? len / (at * wide) : 1;
  for (const [s, bx, by, w, h] of boxes) put(S, s, x + (rtl ? 1 - bx - w : bx) * wide, y + by * wide * k, w * wide, h * wide * k, { ...o, flip: rtl });
  return at * wide * k;
}
