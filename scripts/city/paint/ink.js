// ink.js — WHAT THE WALLS ARE PAINTED WITH: a sheet is a piece of wall, in metres, kept as three pictures that are drawn
// together: its colours, how deep each thing is cut (sunk relief: the figure's own outline cut down into the stone, the
// inside rounded back up), and the fine lines incised inside it. sheets.js lays the walls out; paint.mjs carries the
// finished pictures to the GPU's format. Drawn in a page (canvas), never in the game.
//
// The colours are the ones Egypt had: red and yellow ochre, the blue frit, malachite and green frit, gypsum white, soot
// black, laid flat, outlined. How bright each stood in 974 BC is not known; what is here is a guess at three-hundred-
// year-old paint under a roof (likely, not known).
export const C = {
  ground: '#eadfc8', white: '#f4ecda', red: '#a53a22', skin: '#a24d2c', woman: '#d9a548', yellow: '#dda63a', gold: '#e3b04b', blue: '#2a5a9c', sky: '#5f97bd',
  green: '#3b8a66', leaf: '#5b9a58', black: '#221b18', line: '#5a2015', wood: '#8a5a34', linen: '#f1e7d2', veil: '#ecd9b8', grey: '#8b8478', none: null,
};
const TAU = Math.PI * 2;

// a closed smooth outline through points; [x, y, 1] is a corner. Centripetal enough for hand-placed points.
export function outline(pts, closed = true) {
  const p = new Path2D(), n = pts.length, at = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), k = 1 / 6, L = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const t = (u, v, w) => { const x = v[0] - u[0], y = v[1] - u[1], m = Math.hypot(x, y) || 1, s = Math.min(1, (L / m) * 2); return w ? [0, 0] : [x * k * s, y * k * s]; };
    const m1 = t(a, c, b[2]), m2 = t(b, d, c[2]);
    p.bezierCurveTo(b[0] + m1[0], b[1] + m1[1], c[0] - m2[0], c[1] - m2[1], c[0], c[1]);
  }
  if (closed) p.closePath();
  return p;
}
export const poly = (...pts) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
export const rect = (x, y, w, h) => { const p = new Path2D(); p.rect(x, y, w, h); return p; };
export const disc = (x, y, rx, ry = rx) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, 0, 0, TAU); return p; };
// a limb: from one joint to the next, thick at each by its own radius
export function limb(a, b, r0, r1) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, an = Math.atan2(ny, nx), p = new Path2D();
  p.moveTo(a[0] + nx * r0, a[1] + ny * r0); p.lineTo(b[0] + nx * r1, b[1] + ny * r1); p.arc(b[0], b[1], r1, an, an - Math.PI, true); p.lineTo(a[0] - nx * r0, a[1] - ny * r0); p.arc(a[0], a[1], r0, an - Math.PI, an - TAU, true); p.closePath();
  return p;
}

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

export function sheet({ w, h, px, py = px, ground = C.ground }) {
  // w by h metres, px by py pixels; the origin is the lower left corner and y is up
  const col = canvas(px, py).getContext('2d', { willReadFrequently: true }), cut = canvas(px, py).getContext('2d', { willReadFrequently: true }), inc = canvas(px, py).getContext('2d', { willReadFrequently: true });
  col.fillStyle = ground; col.fillRect(0, 0, px, py);
  for (const c of [cut, inc]) { c.fillStyle = '#000'; c.fillRect(0, 0, px, py); }
  const all = [col, cut, inc];
  for (const c of all) { c.setTransform(px / w, 0, 0, -py / h, 0, py); c.lineJoin = 'round'; c.lineCap = 'round'; }
  const S = {
    w, h, px, py, col, cut, inc, lw: 0.012, k: 1,
    with(x, y, sx, sy, fn) { for (const c of all) { c.save(); c.translate(x, y); c.scale(sx, sy); } const was = S.lw, wk = S.k; S.lw = was / Math.abs(sy); S.k = wk * Math.abs(sy); fn(S); S.lw = was; S.k = wk; for (const c of all) c.restore(); },
    turn(a, fn) { for (const c of all) { c.save(); c.rotate(a); } fn(S); for (const c of all) c.restore(); },
    clip(path, fn) { for (const c of all) { c.save(); c.clip(path); } fn(S); for (const c of all) c.restore(); },
    // flat colour, no cut: a band, a ground
    wash(path, fill) { col.fillStyle = fill; col.fill(path); },
    // a part of a figure: its colour, its outline, and its place in the stone cut down
    part(path, fill, { line = C.line, lw = S.lw, deep = 1, edge = true } = {}) {
      if (deep > 0) { cut.fillStyle = cut.strokeStyle = `rgb(${Math.round(deep * 255)},0,0)`; cut.fill(path); cut.lineWidth = lw; cut.stroke(path); }
      if (fill) { col.fillStyle = fill; col.fill(path); }
      if (edge && line) { col.strokeStyle = line; col.lineWidth = lw; col.stroke(path); inc.strokeStyle = 'rgba(255,255,255,.55)'; inc.lineWidth = lw; inc.stroke(path); }
    },
    // parts of one colour drawn as one shape: their outlines first, their insides over them
    union(paths, fill, { line = C.line, lw = S.lw, deep = 1 } = {}) {
      for (const p of paths) S.part(p, null, { line, lw: lw * 2, deep });
      col.fillStyle = fill; for (const p of paths) col.fill(p);
      inc.fillStyle = '#000'; inc.save(); inc.globalAlpha = 0.9; for (const p of paths) inc.fill(p); inc.restore();
    },
    line(path, stroke = C.line, lw = S.lw, inside = 0.55) { col.strokeStyle = stroke; col.lineWidth = lw; col.stroke(path); if (inside) { inc.strokeStyle = `rgba(255,255,255,${inside})`; inc.lineWidth = lw; inc.stroke(path); } },
    // a border of coloured blocks between two lines, as every scene has
    blocks(x, y, len, tall, n = Math.round(len / (tall * 1.7)), cols = [C.blue, C.yellow, C.green, C.red], up = false) {
      const step = (up ? tall : len) / n, gap = Math.min(step * 0.16, 0.05);
      S.wash(rect(x, y, len, tall), C.white);
      for (let i = 0; i < n; i++) S.wash(up ? rect(x, y + i * step + gap / 2, len, step - gap) : rect(x + i * step + gap / 2, y, step - gap, tall), cols[i % cols.length]);
      col.strokeStyle = C.black; col.lineWidth = S.lw * 1.2; col.strokeRect(x, y, len, tall);
    },
  };
  return S;
}

// ---- the finished pictures: how far each pixel stands from the edge of what is cut (an exact distance transform,
// Felzenszwalb and Huttenlocher), and the relief made from it
function edt1(f, n, d, v, z) {
  let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
  for (let q = 1; q < n; q++) { let s; do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; }
  k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k]; d[q] = (q - r) * (q - r) + f[r]; }
}
export function distance(inside, w, h) {
  const out = new Float32Array(w * h), m = Math.max(w, h), f = new Float64Array(m), d = new Float64Array(m), v = new Int32Array(m), z = new Float64Array(m + 1);
  for (let i = 0; i < w * h; i++) out[i] = inside[i] ? 1e12 : 0;
  for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = out[y * w + x]; edt1(f, h, d, v, z); for (let y = 0; y < h; y++) out[y * w + x] = d[y]; }
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) f[x] = out[y * w + x]; edt1(f, w, d, v, z); for (let x = 0; x < w; x++) out[y * w + x] = Math.sqrt(d[x]); }
  return out;
}
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; }
// noise that meets itself after `n` cells across and up, so a sheet can stand beside itself
export function wrapped(x, y, nx, ny) { const m = (a, n) => ((a % n) + n) % n, i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), h = (p, q) => hash(m(p, nx), m(q, ny)); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; }

// The two pictures a sheet becomes: { colour, relief } as canvases. `deep` m: how far a figure is cut at its outline;
// `bevel` m: how far in from the outline it has come back up; `joints`: the courses of stone [height, length, seam].
export function finish(S, { deep = 0.02, bevel = 0.05, joints = null, wear = 0.5, brush = 1, seed = 1, wrapX = true } = {}) {
  const { px, py } = S, C0 = S.col.getImageData(0, 0, px, py), cut = S.cut.getImageData(0, 0, px, py).data, inc = S.inc.getImageData(0, 0, px, py).data;
  const inside = new Uint8Array(px * py); for (let i = 0; i < px * py; i++) inside[i] = cut[4 * i] > 110 ? 1 : 0;
  const D = distance(inside, px, py), m = S.w / px, my = S.h / py, relief = new ImageData(px, py), out = relief.data, c = C0.data;
  // the relief's range: 0 is 4 cm under the wall's face, 255 is 1 cm over it
  const put = (h) => Math.max(0, Math.min(255, Math.round((h + 0.04) / 0.05 * 255)));
  for (let y = 0; y < py; y++) for (let x = 0; x < px; x++) {
    const i = y * px + x, X = x * m, Y = (py - y) * my, amount = cut[4 * i] / 255;
    let h = 0;
    if (inside[i]) { const d = D[i] * m; h = -deep * amount * (0.28 + 0.72 * Math.exp(-d / bevel)) * Math.min(1, d / (1.2 * m)); }
    h -= (inc[4 * i] / 255) * 0.0045;
    const nx = Math.max(1, Math.round(S.w / 0.9)), ny = Math.max(1, Math.round(S.h / 0.9));
    const slow = wrapX ? wrapped((X / S.w) * nx, (Y / S.h) * ny, nx, ny) : noise(X * 1.1 + seed, Y * 1.1);
    const fine = wrapX ? wrapped((X / S.w) * nx * 24, (Y / S.h) * ny * 24, nx * 24, ny * 24) : noise(X * 26 + seed, Y * 26);
    const mid = wrapX ? wrapped((X / S.w) * nx * 6, (Y / S.h) * ny * 6, nx * 6, ny * 6) : noise(X * 6.5 + seed, Y * 6.5);
    h += (slow - 0.5) * 0.004 + (fine - 0.5) * 0.0011 + (mid - 0.5) * 0.0016;
    let seam = 0;
    if (joints) {
      const [ch, cl, sw] = joints, row = Math.floor(Y / ch), off = hash(row, seed) * cl, u = (X + off) / cl, iu = Math.floor(u), into = Math.min((u - iu) * cl, (1 - u + iu) * cl), up = Math.min(Y - row * ch, (row + 1) * ch - Y);
      seam = Math.max(0, 1 - Math.min(into, up) / sw); h -= seam * 0.0035;
      h += (hash(row * 3.1 + iu, seed + 7) - 0.5) * 0.0014;
    }
    out[4 * i] = out[4 * i + 1] = out[4 * i + 2] = put(h); out[4 * i + 3] = 255;
    // the paint: laid by brush, unevenly; thinner over seams and where three hundred years of hands and sand have been
    const lay = 1 + brush * ((mid - 0.5) * 0.09 + (fine - 0.5) * 0.07 + (slow - 0.5) * 0.1);
    const lost = Math.max(0, wear * (0.55 * slow + 0.45 * mid + 0.25 * fine) - 0.52) * 3.2, dust = Math.min(0.75, Math.max(lost, seam * 0.4));
    for (let k = 0; k < 3; k++) { const v = c[4 * i + k] * lay; c[4 * i + k] = Math.max(0, Math.min(255, v + ([206, 180, 142][k] - v) * dust)); }
  }
  const a = canvas(px, py), b = canvas(px, py); a.getContext('2d').putImageData(C0, 0, 0); b.getContext('2d').putImageData(relief, 0, 0);
  return { colour: a, relief: b };
}
