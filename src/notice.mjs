// notice.mjs — IT NOTICES YOU (24 Dec 2026).
//
// Colin, 24 Dec: "same with the form ... we can always make it even better". Looked at as somebody new would, the
// body rippled and never took notice of anyone: a pointer came right up to it and nothing changed, and its light
// sat dead in the middle. What makes a thing look alive is that it attends. So its light goes to where its mind
// is, and its surface swells a little on that side.
//
// Where it looks, first that holds: your pointer or finger; your face, while it is face to face; down at what you
// are typing; up and aside while it thinks; straight at you while it speaks. With none of those it glances about,
// and comes back to you between glances. No model is asked and nothing is sent: it is arithmetic on what the page
// already knows (body.js senses). Pure, so a test can run it without a screen.
export const EDGE = 9;            // the stage's own numbers: nine is the edge of the frame (holo-stage.js)
const STIFF = 46, DAMP = 9.5;     // a spring a little under critical: it arrives, and settles
const MAX_DT = 0.05;

// where a sense says to look: x right, y up, both -1 to 1, and how much it cares, 0 to 1; null when none does
export function lookingAt(s = {}) {
  const n = (v) => (Number.isFinite(v) ? v : 0);
  if (s.near > 0) {
    const x = n(s.nx) / EDGE, y = n(s.ny) / EDGE, d = Math.hypot(x, y) || 1, far = Math.min(1, d) / d;
    return { x: x * far, y: y * far, care: 1 };
  }
  if (s.face > 0) return { x: Math.max(-1, Math.min(1, n(s.facex) / EDGE)), y: Math.max(-1, Math.min(1, n(s.facey) / EDGE)), care: 0.9 };
  if (s.typing) return { x: 0, y: -0.62, care: 0.8 };
  if (s.them > 0.05) return { x: 0, y: 0, care: 0.9 };         // they are speaking: it looks at them
  if (s.thinking > 0) return { x: 0.42, y: 0.56, care: 0.55 };
  if (s.voice > 0) return { x: 0, y: 0, care: 0.7 };
  return null;
}

// → notice(dt, senses, on): { x, y, z, care }, eased. z is toward whoever is looking at the screen.
export function createNotice(random = Math.random) {
  const at = { x: 0, y: 0, z: 1, care: 0 }, v = { x: 0, y: 0 };
  let glance = { x: 0, y: 0 }, left = 2, aside = false;
  return (dt, s, on = true) => {
    dt = Math.max(0, Math.min(MAX_DT, Number.isFinite(dt) ? dt : 0));
    let to = on ? lookingAt(s || {}) : { x: 0, y: 0, care: 0 };
    if (!to) {
      left -= dt;
      if (left <= 0) {
        aside = !aside;      // one glance away, then back to you
        const a = random() * Math.PI * 2, r = 0.3 + random() * 0.45;
        glance = aside ? { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.7 } : { x: 0, y: 0 };
        left = aside ? 0.9 + random() * 1.6 : 2.5 + random() * 4;
      }
      to = { ...glance, care: 0.4 };
    } else { left = 1.6; aside = false; glance = { x: 0, y: 0 }; }
    for (const a of ['x', 'y']) { v[a] += ((to[a] - at[a]) * STIFF - v[a] * DAMP) * dt; at[a] += v[a] * dt; }
    at.care += (to.care - at.care) * (1 - Math.exp(-dt * 3));
    at.z = Math.sqrt(Math.max(0.04, 1 - Math.min(1, at.x * at.x + at.y * at.y)));
    return at;
  };
}
