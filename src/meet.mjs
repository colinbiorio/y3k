// ============================================================================
// meet.mjs — FACE TO FACE.
//
// Colin, 24 Dec 2026: "is it realistic to have a live form where the ai can be
// reading your camera and reacting". The reacting half, at once: with the camera
// on for this, the body looks at whoever is in front of it, warms when they smile,
// and comes nearer when they do.
//
// What perceive.js reads of a face becomes five more senses of the lines a body
// lives by (holo.mjs SENSES), on this page and nowhere else. No picture is taken,
// and nothing here is sent: not to the site, and not to the mind whose body it is.
// That mind may write what its body does with a smile, and is not told of one.
//
// Pure: a reading and a time go in, numbers come out. test/meet.test.mjs.
// ============================================================================
import { readLiving } from './holo.mjs';

const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v)), num = (v, d = 0) => (Number.isFinite(v) ? v : d);
export const GONE_MS = 2500;        // a face unseen this long has gone; sooner, it only looked down
const USUAL_S = 25;                 // how slowly "as close as they usually sit" follows them

/** What a body does about a face until its presence writes its own: a light in it that looks back, a lean toward them,
 *  warmth for a smile, and three of its movements. */
export const FIRST_MEETING = 'x += .3*face*facex*smooth(-4, 5, z0); y += .26*face*facey*smooth(-4, 5, z0); z += 2.4*close*smooth(-2, 5, z0); '
  + 'glow *= 1 - .4*face; '
  + 'glow += 1.1*face*exp(-(pow(x0 - .6*facex, 2) + pow(y0 - .6*facey, 2))/2.4)*smooth(0, 3, z0); '
  + 'size *= 1 + .7*face*exp(-(pow(x0 - .6*facex, 2) + pow(y0 - .6*facey, 2))/2.4)*smooth(0, 3, z0); '
  + 'y += .5*smile*sin(t*3 + x0*.5); color #ff9d3f by .75*smile; '
  + 'when face > .5: wave; when smile > .55: glimmer; when close > .6: heartbeat';
const OWN = /\b(?:face|facex|facey|close|smile)\b/;

/** A way of living, with a face in front of it. One that speaks of a face already is left as it was written. */
export function withFace(living, { colorOf } = {}) {
  if (!living || OWN.test(living.src)) return living;
  const more = readLiving(FIRST_MEETING, { colorOf });
  return { ...living, lines: [...living.lines, ...more.lines], rules: [...living.rules, ...more.rules], src: `${living.src}; ${more.src}` };
}

/** head: perceive.js snapshot().head. → { face, smile, close: 0 to 1; facex, facey: where, on the stage, as they see it } */
export function createMeeting() {
  let usual = 0, before = 0, seen = -Infinity;
  const out = { face: 0, facex: 0, facey: 0, smile: 0, close: 0 };
  return (head, now) => {
    const dt = clamp((now - before) / 1000, 0, 0.5); before = now;
    if (head?.ok && head.nose) {
      if (now - seen > GONE_MS) usual = 0;      // somebody new, or somebody back: how they sit is learned again
      seen = now;
      out.face = 1;
      out.facex = clamp((0.5 - num(head.nose[0], 0.5)) * 14, -6, 6);     // the picture is not mirrored, and a mirror is what they expect
      out.facey = clamp((0.5 - num(head.nose[1], 0.5)) * 10, -4.5, 4.5);
      // a resting mouth reads as a little of a smile
      out.smile = clamp((num(head.smile) - 0.3) / 0.4);
      const span = num(head.span);
      if (span > 0) {
        usual = usual ? usual + (span - usual) * (1 - Math.exp(-dt / USUAL_S)) : span;
        out.close = clamp((span / usual - 1.1) / 0.4);
      }
    } else {
      out.smile = out.close = 0;
      if (now - seen > GONE_MS) out.face = 0;
    }
    return out;
  };
}

// ---- the mirror ------------------------------------------------------------
// The body as their own face, while they look: every mote has a place on the mesh of 478 points the tracker measures
// (holo-stage.js mirror), so it blinks and speaks as they do. The points are used and written over, like everything here.
export const FACE_POINTS = 478;
const EYES = [33, 263], TOP = 10, CHIN = 152, NOSE = 1, IRISES = [[468, 469, 470, 471, 472], [473, 474, 475, 476, 477]];

/** points: x y z of each, as the tracker has them (0 to 1 across the picture; z in the same measure as x). aspect: the
 *  picture's width over its height. → out, the same on the stage: a head about eleven tall, turned as theirs is, nearer
 *  the middle than they are. False when it is no face. */
export function onStage(points, aspect, out, { x = 0, y = 0, close = 0 } = {}) {
  const at = (i, k) => points[i * 3 + k] * (k === 1 ? 1 / aspect : 1), far = (a, b) => Math.hypot(at(a, 0) - at(b, 0), at(a, 1) - at(b, 1), at(a, 2) - at(b, 2));
  const size = Math.max(far(TOP, CHIN), far(EYES[0], EYES[1]) * 1.5);      // one of the two is always seen side on
  if (!(size > 0.01)) return false;
  const by = (11 + 2 * close) / size, mid = [0, 1, 2].map((k) => (at(TOP, k) + at(CHIN, k) + at(EYES[0], k) + at(EYES[1], k)) / 4);
  for (let i = 0; i < FACE_POINTS; i++) {
    out[i * 4] = -(at(i, 0) - mid[0]) * by + 0.35 * x; out[i * 4 + 1] = -(at(i, 1) - mid[1]) * by + 0.35 * y; out[i * 4 + 2] = -(at(i, 2) - mid[2]) * by - 1;
  }
  return Number.isFinite(out[0] + out[NOSE * 4 + 2]);
}
/** Which three points each mote stands between, and what it is there: 0 skin, 1 an iris, 2 the air about the head.
 *  edges: the tracker's own list of the mesh, three to a triangle. Small triangles are where a face says most (the
 *  lids, the lips), so each gets a share for being there and a share for its size. */
export function motesOnFace(edges, count, flat) {
  const tris = [], seat = new Float32Array(count * 4);
  for (let i = 0; i + 2 < edges.length; i += 3) tris.push([edges[i].start, edges[i + 1].start, edges[i + 2].start]);
  const area = tris.map(([a, b, c]) => { const p = (i, k) => flat[i * 4 + k]; return Math.abs((p(b, 0) - p(a, 0)) * (p(c, 1) - p(a, 1)) - (p(b, 1) - p(a, 1)) * (p(c, 0) - p(a, 0))) / 2; });
  const all = area.reduce((n, v) => n + v, 0) || 1, share = area.map((v) => 0.4 / tris.length + 0.6 * v / all);
  const air = Math.round(count * 0.09), eyes = Math.round(count * 0.025), skin = count - air - eyes;
  let j = 0, sum = 0;
  share.forEach((v, t) => { sum += v; const to = t === tris.length - 1 ? skin : Math.min(skin, Math.round(sum * skin)); for (; j < to; j++) seat.set([...tris[t], 0], j * 4); });
  for (; j < skin + eyes; j++) { const e = IRISES[j % 2], k = 1 + (j >> 1) % 4; seat.set([e[0], e[k], e[1 + k % 4], 1], j * 4); }
  for (; j < count; j++) seat.set([0, 0, 0, 2], j * 4);
  return seat;
}
