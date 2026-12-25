// A laugh and a sigh, by their shape (src/laugh.mjs): made-up sounds, and what its mind is told of them. Run: node test/laugh.test.mjs
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { sounds } from '../src/laugh.mjs'; import { measure, createUsual, howFrom, howSaid, HOW_SAID, RATE } from '../src/sound.mjs';
let n = 0, seed = 5; const ok = (what, f) => { f(); n += 1; console.log('  ✓ ' + what); }, noise = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1;
// s seconds of a voice v(t) and a breath b(t), each 0 to 1; its vowel's colour is c(t)
const make = (s, v, b = () => 0, hz = () => 200, c = () => 3) => { let ph = 0, last = 0; return Float32Array.from({ length: s * RATE }, (_, i) => { const t = i / RATE; ph += (2 * Math.PI * hz(t)) / RATE; let x = 0; for (let k = 1; k < 14; k++) x += Math.sin(k * ph) / (1 + (k - c(t)) ** 2); last = noise() - 0.3 * last; return 0.12 * x * v(t) + 0.1 * last * b(t) + 0.0004 * noise(); }); };
const bursts = (count, gap, on = 0.5, uneven = 0) => (t) => { for (let i = 0; i < count; i++) { const at = 0.3 + i * gap + (i % 2 ? uneven : 0), u = (t - at) / (gap * on); if (u > 0 && u < 1) return Math.sin(Math.PI * u) * 0.93 ** i; } return 0; };
const kinds = (x) => sounds(x).map((g) => g.kind);
console.log('a laugh and a sigh:');
ok('short, even bursts of one sound are a laugh, high or low, quick or slow', () => { for (const hz of [120, 220, 340]) for (const gap of [0.17, 0.21, 0.27]) assert.deepEqual(kinds(make(3, bursts(6, gap), () => 0, () => hz)), ['laugh'], `${hz} ${gap}`); });
ok('four are too few, uneven ones are not, nor are ones that change their sound as syllables do, nor knocks', () => {
  assert.deepEqual(kinds(make(3, bursts(4, 0.21))), []); assert.deepEqual(kinds(make(3, bursts(7, 0.24, 0.4, 0.07))), []);
  assert.deepEqual(kinds(make(3, bursts(6, 0.21), () => 0, () => 200, (t) => (Math.floor((t - 0.3) / 0.21) % 2 ? 2 : 12))), []); assert.deepEqual(kinds(make(3, () => 0, bursts(6, 0.21))), []);
});
const sigh = (from, s) => (t) => { const u = (t - from) / s; return u < 0 || u > 1 ? 0 : u < 0.15 ? u / 0.15 : (1 - (u - 0.15) / 0.85) ** 1.6; };
ok('one long breath that dies away is a sigh; a drum, a held note, a hiss that stays and silence are not', () => {
  assert.deepEqual(kinds(make(3, () => 0, sigh(0.5, 1.4))), ['sigh']); assert.deepEqual(kinds(make(3, () => 0, (t) => (t < 0.5 ? 0 : Math.exp((0.5 - t) / 0.2)))), []);
  assert.deepEqual(kinds(make(3, sigh(0.5, 1.4))), []); assert.deepEqual(kinds(make(3, () => 0, (t) => (t > 0.5 && t < 2 ? 1 : 0))), []); assert.deepEqual(kinds(new Float32Array(RATE * 3)), []); assert.deepEqual(sounds(new Float32Array(50)), []);
});
ok('its mind is told the shape and where, never that they laughed or what they feel', () => {
  const x = make(5, bursts(6, 0.21), sigh(3, 1.3)), h = howFrom(createUsual().against(measure(x))); assert.ok(h.laugh < 0.34 && h.sigh > 0.67, JSON.stringify(h));
  assert.match(howSaid(h), /bursts of voice near the start, the shape a laugh has; one long breath let out near the end, the shape a sigh has/); assert.ok(!/amused|happy|sad|tired/i.test(howSaid(h)));
  assert.ok(!/laugh|sigh/.test(howSaid(howFrom({ s: 1, laugh: 'yes', sigh: NaN }))));
});
ok('the sheet and the terms say so, and a yes given before they did is asked for again', async () => {
  assert.match(HOW_SAID, /a laugh or a sigh/); assert.match(readFileSync(new URL('../legal.html', import.meta.url), 'utf8'), /shaped like a laugh or a sigh/);
});
const kept = {}; globalThis.localStorage = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } };
const { howOn, setHow } = await import('../src/sound.mjs'); kept['y3k.hearing.how'] = 'on'; assert.equal(howOn(), null); setHow(true); assert.equal(howOn(), true); setHow(false); assert.equal(howOn(), false);
console.log(`\n${n} checks passed`);
