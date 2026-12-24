// ============================================================================
// holo-still.js — ONE MOMENT OF A HOLOGRAM, AS A PICTURE.
//
// A shared hologram on the feed (social.js) would be a title and a button. This
// draws what it looks like, from its own lines: the arithmetic run here instead
// of on the card (holo.mjs moteAt), a few thousand motes, once, on a plain
// canvas. Nobody's machine keeps pictures of them, so there is none to take back.
// ============================================================================
import { moteAt } from './holo.mjs';
import { standFor } from './holo-stage.js';

const MOTES = 2600, PLAIN = [0.86, 0.9, 1];
/** The scene that shows the most of it: the longest one with something made, or the longest. */
export const bestScene = (scenes) => [...scenes].sort((a, b) => (b.stand === 'make') - (a.stand === 'make') || b.seconds - a.seconds)[0];

export function drawStill(canvas, holo, moves) {
  const s = bestScene(holo.scenes), at = standFor(s, MOTES, null), o = [0, 0, 0, 0], g = canvas.getContext('2d'), W = canvas.width, H = canvas.height, all = [];
  for (let id = 0; id < MOTES; id++) {
    at.put(id, o);
    const m = moteAt(s.lines, moves, { id, count: MOTES, t: s.seconds * 0.6, seconds: s.seconds, at: { x: o[0], y: o[1], z: o[2], part: o[3], c: at.rgb ? [at.rgb[id * 3], at.rgb[id * 3 + 1], at.rgb[id * 3 + 2]] : PLAIN } });
    if (m.show > 0.05 && m.size > 0.05) all.push(m);
  }
  // framed on where most of it is, then far ones first
  const mid = (key) => { const v = all.map((m) => m[key]).sort((a, b) => a - b), q = (f) => v[Math.floor(v.length * f)] || 0; return [(q(0.03) + q(0.97)) / 2, (q(0.97) - q(0.03)) / 2]; };
  const [mx, wide] = mid('x'), [my, tall] = mid('y'), k = H * 0.4 / Math.max(2.5, Math.min(14, Math.max(wide * H / W, tall)));
  all.sort((a, b) => a.z - b.z);
  g.fillStyle = '#0b0c10'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
  for (const m of all) {
    const p = 18 / Math.max(6, 18 - m.z), r = Math.max(1, W / 640 * 1.9 * m.size * p);
    g.globalAlpha = Math.min(1, 0.75 * m.show * m.glow * p); g.fillStyle = `rgb(${m.c.map((v) => Math.round(v * 255)).join(' ')})`;
    g.fillRect(W / 2 + (m.x - mx) * k * p - r / 2, H / 2 - (m.y - my) * k * p - r / 2, r, r);
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
