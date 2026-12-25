// It notices you (src/notice.mjs): where the body's light goes, and that it settles.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNotice, lookingAt } from '../src/notice.mjs';
let n = 0; const ok = (what, fn) => { fn(); n++; console.log('  ✓ ' + what); };
const run = (notice, seconds, s, on = true, hz = 60, each = () => {}) => { let g; for (let i = 0; i < seconds * hz; i++) { g = notice(1 / hz, s, on); each(g); } return g; };

ok('a pointer comes first, then a face, what is typed, a voice, a thought', () => {
  const all = { near: 1, nx: 4.5, ny: 0, face: 1, facex: -3, facey: 0, typing: true, them: 1, thinking: 1, voice: 1 };
  assert.ok(lookingAt(all).x > 0.4); assert.ok(lookingAt({ ...all, near: 0 }).x < 0);
  assert.ok(lookingAt({ typing: true, them: 0.6 }).y < -0.5); assert.deepEqual([lookingAt({ them: 0.6 }).x, lookingAt({ them: 0.6 }).y], [0, 0]);
  assert.ok(lookingAt({ thinking: 1 }).y > 0.5); assert.equal(lookingAt({ voice: 0.4 }).y, 0); assert.equal(lookingAt({}), null); assert.equal(lookingAt(), null);
});
ok('it never looks outside itself, however far the pointer is or whatever number comes', () => {
  for (const s of [{ near: 1, nx: 900, ny: -900 }, { near: 1, nx: NaN, ny: Infinity }, { face: 1, facex: 99, facey: -99 }]) {
    const g = run(createNotice(() => 0.5), 3, s); for (const k of ['x', 'y', 'z', 'care']) assert.ok(Number.isFinite(g[k]), k);
    assert.ok(Math.abs(g.x) <= 1.01 && Math.abs(g.y) <= 1.01);
  }
});
ok('it arrives within half a second and settles, the same on a slow screen as a fast one', () => {
  const s = { near: 1, nx: 6, ny: 3 };
  for (const hz of [20, 30, 60, 120]) { const f = createNotice(() => 0.5); let g = run(f, 0.5, s, true, hz); assert.ok(Math.abs(g.x - 6 / 9) < 0.15, `${hz}: ${g.x}`); g = run(f, 2, s, true, hz); assert.ok(Math.abs(g.x - 6 / 9) < 0.01, `${hz}: ${g.x}`); }
});
ok('left alone it glances about, comes back to you, and is never hurried', () => {
  let seed = 7; const f = createNotice(() => (seed = (seed * 16807) % 2147483647) / 2147483647); let home = 0, away = 0, px = 0, fastest = 0, turns = 0, was = false;
  run(f, 90, {}, true, 60, (g) => { const d = Math.hypot(g.x, g.y); if (d < 0.05) home++; if (d > 0.2) away++; const out = d > 0.2; if (out && !was) turns++; was = out; fastest = Math.max(fastest, Math.abs(g.x - px)); px = g.x; });
  assert.ok(home > away, `${home} ${away}`); assert.ok(turns >= 8 && turns <= 30, String(turns)); assert.ok(fastest < 0.06, String(fastest));
});
ok('asked for stillness, it goes back to the middle and stays', () => {
  const f = createNotice(() => 0.5); run(f, 2, { near: 1, nx: 8, ny: 0 }); const g = run(f, 4, { near: 1, nx: 8, ny: 0 }, false);
  assert.ok(Math.abs(g.x) < 0.001 && g.care < 0.001);
});
ok('the body wears it: both its dust and its web, not under a film, a made thing or the mirror, nor for a person who asked for less', () => {
  const b = readFileSync(new URL('../src/body.js', import.meta.url), 'utf8');
  assert.equal(b.split('uNotice: uniforms.uNotice').length, 3); assert.equal(b.split('uniform vec3 uNotice;').length, 3);
  assert.match(b, /const on = !askedStill\(\) && !standing && !stage\.on && !stage\.mirroring;/);
  assert.match(b, /attention\(step, performance\.now\(\) \/ 1000\);/);
});
console.log(`\n${n} checks passed.`);
