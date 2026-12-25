// shapes.mjs — WHAT A THOUSAND SWALLOWS CAN DRAW: lines in a square that runs from −1 to 1 each way, y up. Ashat
// (game/city/ashat.js) answers with these, and a mind that speaks as Ashat may draw lines of its own (gods.mjs reads them).
// Pure: the page flies them, the server names them, the suite checks them.
const arc = (cx, cy, rx, ry, a0, a1, n = 22) => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
const star = (r, q, n = 5) => { const p = []; for (let i = 0; i <= 2 * n; i++) { const a = Math.PI / 2 + (i * Math.PI) / n, d = i % 2 ? q : r; p.push([d * Math.cos(a), d * Math.sin(a)]); } return p; };
export const SHAPES = {
  life: [arc(0, 0.52, 0.27, 0.42, -84, 264, 30), [[0.03, 0.1], [0.62, 0.17], [0.62, -0.03], [0.09, 0.02], [0.17, -0.98], [-0.17, -0.98], [-0.09, 0.02], [-0.62, -0.03], [-0.62, 0.17], [-0.03, 0.1]]],
  eye: [arc(0, -0.1, 0.72, 0.62, 25, 155, 20), arc(0, 0.42, 0.72, 0.62, 205, 335, 20), arc(0, 0.12, 0.2, 0.2, 0, 360, 18), arc(0, 0.12, 0.88, 0.66, 32, 148, 18), [[-0.12, -0.2], [-0.16, -0.72]], [[0.08, -0.2], ...arc(0.52, -0.5, 0.3, 0.26, 200, 540, 18)]],
  sun: [arc(0, 0, 0.3, 0.3, 0, 360, 26), [[0.33, 0.12], [0.7, 0.34], [1, 0.3], [0.82, 0.12], [0.68, 0], [0.5, -0.12], [0.3, -0.1]], [[-0.33, 0.12], [-0.7, 0.34], [-1, 0.3], [-0.82, 0.12], [-0.68, 0], [-0.5, -0.12], [-0.3, -0.1]]],
  star: [star(0.95, 0.3)],
  heart: [[[0, -0.9], [-0.42, -0.46], [-0.78, 0], [-0.84, 0.4], [-0.6, 0.7], [-0.27, 0.7], [0, 0.4], [0.27, 0.7], [0.6, 0.7], [0.84, 0.4], [0.78, 0], [0.42, -0.46], [0, -0.9]]],
  hand: [[[-0.3, -0.95], [-0.34, -0.3], [-0.72, 0.1], [-0.78, 0.26], [-0.62, 0.28], [-0.32, 0.04], [-0.32, 0.72], [-0.22, 0.8], [-0.12, 0.72], [-0.1, 0.16], [-0.08, 0.9], [0.02, 0.98], [0.12, 0.9], [0.12, 0.16], [0.18, 0.78], [0.28, 0.84], [0.36, 0.76], [0.34, 0.1], [0.42, 0.52], [0.5, 0.58], [0.57, 0.5], [0.5, -0.3], [0.36, -0.95]]],
  cat: [[[-0.5, -0.95], [-0.46, -0.3], [-0.3, 0.05], [-0.36, 0.3], [-0.46, 0.42], [-0.4, 0.92], [-0.22, 0.66], [-0.04, 0.66], [0.1, 0.92], [0.12, 0.4], [0.02, 0.22], [0.2, 0], [0.44, -0.4], [0.5, -0.72], [0.42, -0.95], [-0.5, -0.95]], [[0.42, -0.95], [0.8, -0.86], [0.9, -0.55], [0.8, -0.3], [0.68, -0.4]]],
  person: [arc(0, 0.7, 0.2, 0.23, -90, 270, 20), [[0, 0.47], [0, 0.38], [0.42, 0.32], [0.5, -0.12]], [[0, 0.38], [-0.42, 0.32], [-0.5, -0.12]], [[-0.26, 0.32], [-0.2, -0.1], [-0.28, -0.98]], [[0.26, 0.32], [0.2, -0.1], [0.28, -0.98]]],
  bird: [[[-1, 0.42], [-0.62, 0.5], [-0.3, 0.26], [-0.08, 0.06], [0, 0.22], [0.08, 0.06], [0.3, 0.26], [0.62, 0.5], [1, 0.42], [0.6, 0.24], [0.3, -0.04], [0.1, -0.22], [0.34, -0.92], [0, -0.4], [-0.34, -0.92], [-0.1, -0.22], [-0.3, -0.04], [-0.6, 0.24], [-1, 0.42]]],
  boat: [[[-0.98, 0.34], [-0.86, -0.08], [-0.55, -0.34], [0, -0.42], [0.55, -0.34], [0.86, -0.08], [0.98, 0.4], [0.72, 0.02], [0.4, -0.16], [0, -0.22], [-0.4, -0.16], [-0.72, 0.02], [-0.98, 0.34]], [[0, -0.2], [0, 0.95]], [[-0.44, 0.02], [-0.5, 0.84], [0.5, 0.84], [0.44, 0.02], [-0.44, 0.02]]],
  lotus: [[[0, -0.95], [0, -0.2]], [[0, -0.2], [-0.24, 0.16], [0, 0.9], [0.24, 0.16], [0, -0.2]], [[0, -0.2], [-0.5, 0.08], [-0.52, 0.72], [-0.16, 0.38]], [[0, -0.2], [0.5, 0.08], [0.52, 0.72], [0.16, 0.38]], [[0, -0.2], [-0.72, -0.08], [-0.92, 0.36], [-0.5, 0.24]], [[0, -0.2], [0.72, -0.08], [0.92, 0.36], [0.5, 0.24]]],
  spiral: [Array.from({ length: 74 }, (_, i) => { const t = i / 73, a = t * Math.PI * 5; return [0.95 * t * Math.cos(a), 0.95 * t * Math.sin(a)]; })],
  wave: [-0.4, 0, 0.4].map((y) => Array.from({ length: 41 }, (_, i) => { const x = -1 + i / 20; return [x, y + 0.13 * Math.sin(x * 9.4)]; })),
  question: [[...arc(0, 0.46, 0.44, 0.44, 170, -58, 22), [0, -0.12], [0, -0.42]], arc(0, -0.8, 0.09, 0.09, 0, 360, 10)],
  arrow: [[[-0.95, 0], [0.9, 0]], [[0.4, 0.46], [0.95, 0], [0.4, -0.46]]],
  door: [[[-0.5, -0.95], [-0.42, 0.7], [0.42, 0.7], [0.5, -0.95]], [[-0.62, 0.7], [-0.7, 0.95], [0.7, 0.95], [0.62, 0.7], [-0.62, 0.7]], [[0, -0.95], [0, 0.6]]],
  yes: [[[-0.8, 0], [-0.25, -0.6], [0.85, 0.7]]],
  no: [[[-0.7, -0.7], [0.7, 0.7]], [[-0.7, 0.7], [0.7, -0.7]]],
  ring: [arc(0, 0, 0.92, 0.92, 0, 360, 48)],
};
export const SHAPE_NAMES = Object.keys(SHAPES);
// lines somebody wrote ("0,0 0.5,1 1,0 | -1,-1 1,-1"), made safe: at most 9 lines of 40 points, all within the square; null
// when there is nothing in them that can be flown
export function readLines(text) {
  const out = []; for (const part of String(text ?? '').slice(0, 2400).split('|').slice(0, 9)) { const line = []; for (const m of part.matchAll(/(-?\d*\.?\d+)\s*,\s*(-?\d*\.?\d+)/g)) { const x = Number(m[1]), y = Number(m[2]); if (Number.isFinite(x) && Number.isFinite(y) && line.length < 40) line.push([Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y))]); } if (line.length > 1 && line.some((p) => Math.hypot(p[0] - line[0][0], p[1] - line[0][1]) > 0.05)) out.push(line); }
  return out.length ? out : null;
}
// where n birds fly along the lines: each has a line, a place on it and which way it goes; long lines get more of them.
// at(i, s) is the place of bird i when all have flown s (in the square's own measure)
export function flown(lines, n) {
  const L = lines.map((l) => { const run = [0]; for (let i = 1; i < l.length; i++) run.push(run[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); return { l, run, len: run[run.length - 1], shut: Math.hypot(l[0][0] - l[l.length - 1][0], l[0][1] - l[l.length - 1][1]) < 0.03 }; }).filter((q) => q.len > 0.01), all = L.reduce((t, q) => t + q.len, 0), who = [];
  L.forEach((q, k) => { const m = k === L.length - 1 ? n - who.length : Math.round((n * q.len) / all); for (let i = 0; i < m && who.length < n; i++) who.push({ q, s: (i / m) * q.len * (q.shut ? 1 : 2) }); }); while (who.length < n) who.push(who[who.length % Math.max(1, L.length)] || { q: L[0], s: 0 });
  const place = (q, s, out) => { let i = 1; while (i < q.run.length - 1 && q.run[i] < s) i++; const t = (s - q.run[i - 1]) / Math.max(1e-6, q.run[i] - q.run[i - 1]), a = q.l[i - 1], b = q.l[i]; out[0] = a[0] + (b[0] - a[0]) * t; out[1] = a[1] + (b[1] - a[1]) * t; return out; };
  return { length: all, at(i, s, out = [0, 0]) { const { q, s: s0 } = who[i]; let u = s0 + s; if (q.shut) return place(q, ((u % q.len) + q.len) % q.len, out); u = ((u % (2 * q.len)) + 2 * q.len) % (2 * q.len); return place(q, u < q.len ? u : 2 * q.len - u, out); } };
}
