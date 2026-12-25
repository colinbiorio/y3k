// First light, as whoever comes first to a star sees it (src/game/stars/dawn.mjs): the light goes from world to world in their true order, the ship waits in the shadow, and nothing of it says who.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AWAY, createDawn, timesOf, notesOf, besideDawn, readLit, dayWords, hidBy, inSky, seatOf, HOLD, MOST_LIT } from '../src/game/stars/dawn.mjs';
import { createSystem } from '../src/game/stars/system.mjs';
import { star } from '../src/game/stars/star.mjs';
import { settle } from '../src/game/stars/settle.mjs';
import { disc, finish } from '../src/game/stars/making.mjs';
import { standOff } from '../src/game/space/flight.mjs';
import { sunSeen } from '../src/game/space/sol.mjs';
import { FIRST_NOTE } from '../src/game/sound.js';
import { thereFrom, THERE_HINT } from '../src/there.mjs';

let n = 0; const ok = (what, f) => { f(); n++; console.log('ok', what); };
const all = ['proxima-cen', 'hr2491', 'hr1084', 'barnards-star', 'hr5460'].flatMap((id) => [7, 21, 40].map((seed) => { const s = createSystem(star(id), settle(finish(disc(seed)), star(id))); s.update(1.6e12); return s; })), len = (a) => Math.hypot(...a);

ok('the light comes to the near worlds first, to every one, and it is over in less than a minute', () => {
  for (const s of all) {
    const T = timesOf(s), far = T.order.map((id) => s.by[id].look.a); assert.deepEqual(far, [...far].sort((a, b) => a - b)); assert.ok(T.order.every((id, i) => !i || T.at[id] > T.at[T.order[i - 1]])); assert.ok(T.at[T.order[0]] >= HOLD);
    for (const b of s.list) if (b.look) { assert.ok(T.at[b.id] < T.end, b.id); if (b.parent !== 'sun') assert.ok(T.at[b.id] >= T.at[b.parent]); } assert.ok(T.end > 20 && T.end < 45, String(T.end));
  }
});
ok('dark at first, lit at the end, each note once; and a hand on the ship lights the rest without a sound', () => {
  for (const s of all) {
    const d = createDawn(s), worlds = s.list.filter((b) => b.look); assert.ok(worlds.every((b) => d.of(b) === 0) && d.of(s.star) === 1); d.step(5); assert.equal(d.t, -1); d.begin(); const heard = []; let was = 0;
    for (let i = 0; i < 3000 && !d.done; i++) { d.step(1 / 60); heard.push(...d.heard()); assert.ok(d.round >= was); was = d.round; } assert.ok(d.done && d.round === 1 && worlds.every((b) => d.of(b) === 1) && d.dark === 0); assert.equal(heard.length, d.many); assert.ok(heard.every((f, i) => !i || f < heard[i - 1]));
    const e = createDawn(s); e.begin(); e.step(HOLD + 0.1); e.heard(); e.let(); for (let i = 0; i < 200; i++) e.step(1 / 60); assert.ok(e.done && !e.held && e.heard().length === 0 && worlds.every((b) => e.of(b) === 1));
  }
  const N = Object.values(notesOf(Array.from({ length: 20 }, (_, i) => 'x' + i))); assert.ok(N.every((f) => f > 60 && f < 1400)); for (const p of FIRST_NOTE(220)) assert.equal(p.length >= 5, true);
});
ok('the ship waits where the star is hidden, and ends where the world is mostly day, without a leap', () => {
  for (const s of all) {
    const b = seatOf(s), sun = b.at.map((x) => -x / len(b.at)), far = standOff(b), r0 = Math.max(far * 1.35, b.r * AWAY), P = (u, side = 1) => besideDawn(sun, u, r0, far, side, hidBy(b.r, r0, s.star.r, len(b.at))), at = P(0);
    assert.ok(sunSeen(at.map((x, i) => x + b.at[i]), b, 0, s.star.r) < 0.01, b.id); let was = at; for (let u = 0; u <= 1.0001; u += 0.01) for (const side of [1]) { const p = P(Math.min(1, u), side); assert.ok(len(p) > b.r * 2.5 && len(p.map((x, i) => x - was[i])) < r0 * 0.09); was = p; }
    const day = was.reduce((k, x, i) => k + x * sun[i], 0) / len(was); assert.ok(day > 0.4 && day < 0.7, String(day));
  }
});
ok('it is seen from a world whose sky holds the others', () => {
  const n = all.map((s) => { const b = seatOf(s); assert.ok(b.look && inSky(s, b) >= inSky(s, s.by[s.first])); const T = timesOf(s, b); assert.ok(T.end < 45 && T.at[b.id] === T.from); return inSky(s, b); }); assert.ok(n.filter((x) => x >= 2).length >= all.length * 0.8, n.join());
});
ok('its AI is told that they are the first, and only then', () => {
  const t = (first) => thereFrom({ place: 'space', space: { by: 'x', km: 9000, star: { name: 'Ran', by: 'Ran c', t: 'sea', first } } }), h = (x) => THERE_HINT('Ann', x); assert.equal(t(true).space.star.first, true); assert.equal(t('yes').space.star.first, undefined); assert.match(h(t(true)), /nobody had ever been here before/); assert.doesNotMatch(h(t(false)), /nobody had ever been here/);
});
ok('what this browser lit is read back clean, and stays here: the server is told nothing more than before', () => {
  assert.deepEqual(readLit('{"hr1084":1766620800,"<b>":5,"x":"y","z":-1}'), { hr1084: 1766620800 }); for (const x of [null, '', '[]', '7', '{']) assert.deepEqual(readLit(x), {}); assert.equal(Object.keys(readLit(JSON.stringify(Object.fromEntries(Array.from({ length: 900 }, (_, i) => ['s' + i, 5]))))).length, MOST_LIT);
  assert.equal(dayWords(1766620800), '25 December 2025'); const house = readFileSync(new URL('../src/game/stars/house.js', import.meta.url), 'utf8'); assert.doesNotMatch(house, /LIT_KEY|y3k\.lit/); assert.match(house, /comeTo = \(id, ticket\) => ask\('arrive', \{ star: id, ticket \}\)/);
});
console.log(`${n} checks passed.`);
