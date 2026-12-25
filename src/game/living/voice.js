// voice.js — WHAT AN ANIMAL SOUNDS LIKE, by its body and nothing else: how heavy it is gives how low it calls, how long its throat is
// gives the colour of it, and what it is made like (a beak, fur, scales, six legs) gives the way. The kind's own tune comes out of
// its measures, so two owls sound alike and an owl and a gull do not. Nobody chose any of these sounds. Fish are silent.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), len = (n, a, b) => Math.hypot(n[b] - n[a], n[b + 1] - n[a + 1], n[b + 2] - n[a + 2]);
/** { way, hz, throat (m), tune: [[pitch, to, s, after]], loud } or null: it has no voice */
export function throatOf(L) {
  const d = L.d, N = L.nature, kg = Math.max(0.0005, L.laws.kg), has = (is) => d.parts.some((p) => p.is === is), neck = d.parts.filter((p) => p.is === 'neck' || p.is === 'head' || p.is === 'beak').reduce((s, p) => s + len(p.n, 0, 3), 0) || N.long * 0.2, beak = d.parts.filter((p) => p.is === 'beak').reduce((s, p) => s + len(p.n, 0, 3), 0), sea = N.swims && !N.legs;
  const way = sea ? (kg > 60 && d.skin === 'smooth' && !d.parts.some((p) => p.is === 'arm') ? 'song' : null) : N.legs >= 6 || (d.skin === 'shell' && kg < 5) ? 'rasp' : !N.legs && !N.flies ? 'hiss' : has('beak') || d.skin === 'feathers' ? (kg < 0.6 ? 'whistle' : kg < 9 && beak < N.long * 0.13 ? 'hoot' : 'honk') : d.skin === 'scales' || d.skin === 'shell' ? 'growl' : kg < 0.15 ? 'whistle' : ['meat', 'fish'].includes(d.eats) ? 'bark' : 'low';
  if (!way) return null;
  // the heavier, the lower: close to one over the cube root of the weight, in birds an octave or two above beasts
  const hz = clamp({ whistle: 1150, hoot: 520, honk: 620, rasp: 1900, hiss: 2600, growl: 210, bark: 760, low: 560, song: 900 }[way] * kg ** -0.33, way === 'rasp' ? 160 : 46, 6200);
  let h = 2166136261; for (const c of JSON.stringify(d.parts)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); const R = () => { h = Math.imul(h ^ h >>> 15, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
  const slow = clamp(kg ** 0.16, 0.4, 3.2), of = { whistle: [2, 5, 0.09, 0.05], hoot: [1, 4, 0.28, 0.14], honk: [1, 2, 0.3, 0.12], rasp: [3, 6, 0.04, 0.035], hiss: [1, 1, 0.9, 0], growl: [1, 2, 0.55, 0.1], bark: [1, 3, 0.11, 0.1], low: [1, 1, 0.6, 0], song: [2, 4, 0.55, 0.12] }[way], n = of[0] + Math.floor(R() * (of[1] - of[0] + 1)), tune = []; let t = 0;
  for (let i = 0; i < n; i++) { const s = clamp(of[2] * slow * (0.7 + 0.7 * R()), 0.03, 1.8), a = way === 'rasp' ? 1 : 0.8 + 0.5 * R(), b = a * (way === 'low' || way === 'bark' || way === 'growl' ? 0.72 + 0.12 * R() : way === 'hoot' ? 0.92 : 0.65 + 0.8 * R()); tune.push([a, b, s, t]); t += s + of[3] * slow * (0.6 + R()); if (t > 3) break; }
  return { way, hz, throat: clamp(neck, 0.01, 3), tune, loud: clamp(0.16 * kg ** 0.12, 0.07, 0.34) * (way === 'low' && kg < 9 ? 0.45 : 1) };
}
/** one call, as ../sound.js plays them: `why` 'call' | 'alarm'; `young` 1 (newborn) .. 0. Never more than ten parts */
export function callOf(V, { why = 'call', young = 0, lilt = 0 } = {}) {
  const up = (1 + 0.9 * young) * (why === 'alarm' ? 1.35 : 1) * (1 + lilt * 0.05), quick = why === 'alarm' ? 0.6 : 1, out = [], tune = why === 'alarm' ? [V.tune[0], [V.tune[0][0], V.tune[0][1], V.tune[0][2], V.tune[0][2] + 0.09]] : V.tune, f1 = clamp(343 / (4 * V.throat), 220, 3800);
  for (const [a, b, s0, at0] of tune.slice(0, V.way === 'rasp' ? 6 : V.way === 'whistle' ? 5 : 3)) {
    const from = V.hz * a * up, to = V.hz * b * up, s = Math.max(0.03, s0 * quick * (1 - 0.4 * young)), at = at0 * quick, v = V.loud;
    if (V.way === 'whistle') out.push(['sine', from, to, s, v * 0.7, at, 1, true], ['sine', from * 2, to * 2, s, v * 0.08, at, 1, true]);
    else if (V.way === 'rasp') out.push(['hiss', from * 1.6, from * 1.5, s, v * 3.4, at, 5, true]);
    else if (V.way === 'hiss') out.push(['hiss', from, to, s, v * 0.8, at, 0.8, true]);
    else if (V.way === 'hoot' || V.way === 'song') out.push(['sine', from, to, s, v * 0.9, at, 1, true], ['sine', from * 2, to * 2, s, v * (from < 120 ? 0.6 : 0.12), at, 1, true]);
    // a voice with a grain: the note, one above it, and breath through a throat of its length
    else out.push([V.way === 'low' ? 'triangle' : 'sawtooth', from, to, s, v * (V.way === 'low' ? 0.6 : 0.42), at, 1, true], ['sine', from * (from < 100 ? 3 : 2), to * (from < 100 ? 3 : 2), s, v * (from < 100 ? 0.6 : 0.35), at, 1, true], ['hiss', f1 * 1.1, f1 * 0.8, s, v * (V.way === 'growl' ? 0.7 : 0.45), at, 1.6, true]);
  }
  return out.slice(0, 10);
}
