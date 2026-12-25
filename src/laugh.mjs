// A LAUGH, A SIGH (24 Dec 2026). A recogniser writes words, so what somebody lets out between them was lost. This finds
// two such sounds in a line's samples, on the person's own device, by their shape: a laugh is a run of short, even bursts
// of voice that are all the same sound, each let go almost to nothing; a sigh is one long breath that opens quickly and
// dies away, with little voice in it. A shape, and not a certainty: what is said of it says so.
//
// Pure: samples in, shapes out. test/laugh.test.mjs.
const RATE = 16000, HOP = 160, N = 512, BANDS = 8;
const EDGE = Array.from({ length: BANDS + 1 }, (_, i) => 150 * (7000 / 150) ** (i / BANDS));
const HANN = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; } }
  for (let l = 2; l <= n; l <<= 1) for (let k = 0; k < l / 2; k++) {
    const c = Math.cos((-2 * Math.PI * k) / l), s = Math.sin((-2 * Math.PI * k) / l);
    for (let p = k; p < n; p += l) { const q = p + l / 2, a = re[q] * c - im[q] * s, b = re[q] * s + im[q] * c; re[q] = re[p] - a; im[q] = im[p] - b; re[p] += a; im[p] += b; }
  }
}
// the shape of the sound about one moment: how its strength is shared out, low to high, whatever its loudness
function shape(x, from) {
  const re = new Float32Array(N), im = new Float32Array(N); for (let i = 0; i < N; i++) re[i] = (x[from + i] || 0) * HANN[i];
  fft(re, im); const b = new Float32Array(BANDS), n = new Float32Array(BANDS);
  for (let k = 5; k < N / 2; k++) { const hz = (k * RATE) / N; let j = 0; while (j < BANDS && hz >= EDGE[j + 1]) j++; if (j < BANDS && hz >= EDGE[0]) { b[j] += re[k] ** 2 + im[k] ** 2; n[j] += 1; } }
  const v = Array.from(b, (e, j) => 10 * Math.log10(e / Math.max(1, n[j]) + 1e-7)), m = v.reduce((s, q) => s + q, 0) / BANDS;
  return v.map((q) => q - m);
}
// how much of it repeats, as a voice does: 0 to 1
function voice(x, from) {
  let best = 0;
  for (let k = 32; k <= 230; k++) { let c = 0, a = 0, b = 0; for (let i = 0; i < 400; i += 2) { const p = x[from + i] || 0, q = x[from + i + k] || 0; c += p * q; a += p * p; b += q * q; } c /= Math.sqrt(a * b + 1e-9); if (c > best) best = c; }
  return best;
}
const far = (a, b) => Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0) / a.length);
const mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];

export const LAUGH = { bursts: 5, least: 0.13, most: 0.34, drop: 12, alike: 9, even: 0.16, voiced: 0.2 };
export const SIGH = { least: 0.55, most: 2.6, voiced: 0.4, opens: 5, hiss: 0.05 };
/** samples (mono, 16,000 a second) → [{ kind: 'laugh' | 'sigh', at, s }], in seconds from its start */
export function sounds(x, seen = null) {
  const frames = Math.floor((x.length - 400) / HOP); if (frames < 40) return [];
  const l = new Float32Array(frames);
  for (let f = 0; f < frames; f++) { let s = 0; for (let i = 0; i < 400; i++) s += x[f * HOP + i] ** 2; l[f] = 10 * Math.log10(s / 400 + 1e-9); }
  const e = l.map((_, f) => (l[Math.max(0, f - 1)] + l[f] + l[Math.min(frames - 1, f + 1)]) / 3);
  const top = [...e].sort((a, b) => a - b)[Math.floor(frames * 0.97)], out = [];
  if (top < -50) return out;
  // bursts: every rise and fall of drop dB or more
  const peaks = []; let hi = 0, lo = 0, up = true;
  for (let f = 1; f < frames; f++) {
    if (up) { if (e[f] > e[hi]) hi = f; else if (e[f] < e[hi] - LAUGH.drop) { if (e[hi] > top - 26 && e[hi] > -50) peaks.push(hi); up = false; lo = f; } }
    else if (e[f] < e[lo]) lo = f; else if (e[f] > e[lo] + LAUGH.drop) { up = true; hi = f; }
  }
  const about = peaks.map((f) => { let a = f, b = f; while (a > 0 && e[a - 1] > e[f] - 6) a--; while (b < frames - 1 && e[b + 1] > e[f] - 6) b++; const c = (a + b) >> 1; return { f: c, wide: (b - a) / 100, sh: shape(x, Math.max(0, c * HOP - 56)), v: voice(x, c * HOP) }; });
  for (let i = 0; i < about.length;) {
    let j = i; const gap = (k) => (about[k + 1].f - about[k].f) / 100;
    while (j + 1 < about.length && gap(j) >= LAUGH.least && gap(j) <= LAUGH.most && far(about[j].sh, about[j + 1].sh) < LAUGH.alike && about[j + 1].wide < 0.19) j++;
    const run = about.slice(i, j + 1), gaps = run.slice(1).map((_, k) => gap(i + k)), g = mid(gaps.length ? gaps : [0]);
    const even = gaps.length ? gaps.reduce((s, q) => s + Math.abs(q - g), 0) / gaps.length / g : 9, voiced = run.filter((p) => p.v > 0.6).length / run.length;
    seen?.push({ n: run.length, even, voiced });
    if (run.length >= LAUGH.bursts && even < LAUGH.even && voiced >= LAUGH.voiced) out.push({ kind: 'laugh', at: run[0].f / 100, s: (run.at(-1).f - run[0].f) / 100 + 0.1 });
    i = Math.max(j, i + 1);
  }
  // one long breath
  const gate = Math.max(-56, top - 30);
  for (let f = 0; f < frames; f++) {
    if (e[f] < gate) continue; let b = f; while (b < frames - 1 && e[b + 1] >= gate) b++;
    const s = (b - f) / 100;
    if (s >= SIGH.least && s <= SIGH.most) {
      let p = f; for (let k = f; k <= b; k++) if (e[k] > e[p]) p = k;
      const n = 8, part = (q) => { const a = f + Math.floor(((b - f) * q) / n), z = f + Math.floor(((b - f) * (q + 1)) / n); let m = 0; for (let k = a; k < z; k++) m += e[k]; return m / Math.max(1, z - a); }, parts = Array.from({ length: n }, (_, q) => part(q));
      let rises = 0; for (let q = 1; q < n; q++) if (parts[q] > parts[q - 1] + 2.5 && (f + ((b - f) * q) / n) > p) rises += 1;
      const looks = []; for (let k = f + 5; k < b - 5; k += 4) looks.push(voice(x, k * HOP)); const voiced = looks.filter((v) => v > 0.6).length / looks.length;
      const sh = []; for (let k = p; k < b - 10; k += 8) sh.push(shape(x, k * HOP)); let moves = 0; for (let k = 1; k < sh.length; k++) moves += far(sh[k], sh[k - 1]); moves /= Math.max(1, sh.length - 1);
      seen?.push({ sigh: s, p: (p - f) / (b - f), rises, voiced, moves });
      // (a breath opens over a moment; a door, a drum or a dropped thing is loudest at once)
      let half = p; while (half > f && e[half - 1] > e[p] - 9) half--;
      let turns = 0; for (let i = f * HOP + 1; i < b * HOP; i++) if (x[i] > 0 !== x[i - 1] > 0) turns += 1;   // (and a breath hisses: a low hum turns over far more slowly)
      if (p - half >= SIGH.opens && turns / ((b - f) * HOP) > SIGH.hiss && (p - f) / (b - f) < 0.45 && !rises && voiced < SIGH.voiced && moves < 5 && parts[n - 1] < e[p] - 10) out.push({ kind: 'sigh', at: f / 100, s });
    }
    f = b;
  }
  return out.sort((a, b) => a.at - b.at);
}
