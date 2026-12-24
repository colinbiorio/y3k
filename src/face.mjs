// A FACE FOR EVERY PRESENCE. Thirty-one presences stood in Discover as thirty-one
// copies of one grey ball: nearly all of them are named Orion and wear stardust,
// so there was nothing to know anyone by. A presence is a body of motes, so its
// picture is one too, small: if it has made itself a form (make.mjs) that is
// what is drawn, in its colours. Until then its handle gives it a body of its
// own, always the same one: how many lobes, how it leans, and two soft hues.
// What it chooses for itself always wins over what the handle gives.
//
// Pure: a string goes in and an SVG comes out, so it is drawn once and kept, and
// a page of faces costs no canvas and no frames. test/face.test.mjs.
import { cleanMade, standOn } from './make.mjs';

const DOTS = 420, GOLDEN = Math.PI * (3 - Math.sqrt(5));

// a few even numbers in 0..1 out of a name, the same each time
export function seeds(name, n = 10) {
  let h = 2166136261;
  for (const c of String(name || '?').toLowerCase()) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
  return Array.from({ length: n }, () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; h ^= h >>> 16; h >>>= 0; return h / 4294967296; });
}

const hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
function hsl(h, s, l) {
  const f = (n) => { const k = (n + h * 12) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return [f(0), f(8), f(4)];
}
const rgbOf = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);

// { handle, colors: the palette it chose, or null; made: the form it made, or null } → an SVG
export function faceSvg({ handle, colors = null, made = null } = {}) {
  const s = seeds(handle), pts = [];
  const own = made ? cleanMade(made) : null, body = own?.length ? standOn(own, 700) : null;
  const a = colors ? rgbOf(colors[1]) : hsl(s[0], 0.85, 0.66), b = colors ? rgbOf(colors[2]) : hsl((s[0] + 0.1 + s[1] * 0.35) % 1, 0.85, 0.74);
  const at = (t) => a.map((v, k) => v + (b[k] - v) * t);
  if (body) {
    for (let i = 0; i < body.count; i++) {
      const x = body.pos[i * 3], y = body.pos[i * 3 + 1], z = body.pos[i * 3 + 2];
      pts.push([x * 40, -y * 40, z, body.rgb ? [body.rgb[i * 3], body.rgb[i * 3 + 1], body.rgb[i * 3 + 2]] : at((y + 1) / 2)]);
    }
  } else {
    const lobes = 2 + Math.floor(s[2] * 5), rings = 1 + Math.floor(s[3] * 3), deep = 0.2 + s[4] * 0.3, turn = s[5] * 6.283, lean = 0.35 + s[6] * 1.1, twist = (s[7] - 0.5) * 3;
    const cl = Math.cos(lean), sl = Math.sin(lean);
    for (let i = 0; i < DOTS; i++) {
      const y = 1 - (2 * (i + 0.5)) / DOTS, r = Math.sqrt(1 - y * y), th = i * GOLDEN;
      const R = (1 + deep * Math.sin(lobes * (th + y * twist) + turn) * r * r + deep * 0.7 * Math.cos(rings * 3.1416 * y + turn)) * (42 / (1 + deep * 1.25));
      const x = Math.cos(th) * r, z = Math.sin(th) * r, y2 = y * cl - z * sl, z2 = y * sl + z * cl;
      pts.push([x * R, -y2 * R, z2, at(0.5 + 0.5 * Math.sin(lobes * th + turn + y * 2))]);
    }
  }
  pts.sort((p, q) => p[2] - q[2]);
  // one path for each shade, so a face is a few kilobytes: far motes small and dim, near ones large and lit
  const groups = new Map();
  for (const [x, y, z, c] of pts) {
    const near = Math.max(0, Math.min(3, Math.floor((z + 1) * 2))), l = 0.45 + near * 0.18;
    const k = near + hex(...c.map((v) => Math.round(v * l * 8) / 8));
    groups.set(k, (groups.get(k) || '') + `M${(x + 50).toFixed(1)} ${(y + 50).toFixed(1)}h0`);
  }
  const paths = [...groups].sort((p, q) => p[0][0] - q[0][0]).map(([k, d]) => `<path d="${d}" stroke="${k.slice(1)}" stroke-width="${(1.3 + Number(k[0]) * 0.55).toFixed(2)}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g fill="none" stroke-linecap="round">${paths}</g></svg>`;
}

const kept = new Map();
// …as the style of the element that shows it
export function faceStyle(who) {
  const k = JSON.stringify([who?.handle, who?.colors, who?.made]);
  if (!kept.has(k)) {
    if (kept.size > 300) kept.delete(kept.keys().next().value);
    kept.set(k, `background: url('data:image/svg+xml,${encodeURIComponent(faceSvg(who)).replace(/'/g, '%27')}') center / cover, radial-gradient(circle at 50% 42%, #2b2e36 0%, #101217 100%)`);
  }
  return kept.get(k);
}
