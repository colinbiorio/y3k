// WHAT HAPPENS IN THE SKY (2026-12-25; src/game/space/events.mjs, heavens.js, watch.js): eclipses, close meetings and showers, found
// from the clockwork for any place, and held here against ones that were truly seen.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../src/game/space/events.mjs';
import { when, ERA } from '../src/game/solar/clock.js';
import { horizonMatrix, sky } from '../src/game/solar/ephemeris.js';
import * as T from '../src/there.mjs';
let passed = 0; const ok = (name, fn) => { fn(); passed += 1; console.log(`  ✓ ${name}`); };
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8'), at = (s) => Date.parse(s), near = (a, b, min, why) => assert.ok(Math.abs(a - b) <= min * 60000, `${why}: ${new Date(a).toISOString()}`);

ok('how much of one disc another hides', () => {
  assert.equal(E.covered(1, 1, 2), 0); assert.equal(E.covered(1, 1, 0), 1); assert.equal(E.covered(1, 0.5, 0.2), 0.25); assert.equal(E.covered(1, 2, 0.9), 1);
  let last = 1; for (let d = 0; d <= 2; d += 0.05) { const h = E.covered(1, 0.97, d); assert.ok(h <= last + 1e-12 && h >= 0); last = h; }
});
ok('eclipses of the Sun that people stood under: Dallas in 2024 and Carbondale in 2017 all of it, New York in 2017 about seven tenths', () => {
  const d = E.nextSunHid(32.78, -96.8, at('2024-03-01')); near(d.at, at('2024-04-08T18:42:40Z'), 3, 'Dallas'); assert.equal(d.much, 1); assert.ok(d.to - d.from > 150 * 60000 && d.to - d.from < 170 * 60000);
  const c = E.nextSunHid(37.73, -89.22, at('2017-08-01')); near(c.at, at('2017-08-21T18:21:30Z'), 3, 'Carbondale'); assert.equal(c.much, 1);
  const n = E.nextSunHid(40.71, -74, at('2017-08-01')); near(n.at, at('2017-08-21T18:44:50Z'), 4, 'New York'); assert.ok(n.much > 0.68 && n.much < 0.75, n.much);
  const on = E.nextSunHid(32.78, -96.8, at('2024-04-08T18:00:00Z')); near(on.at, d.at, 0.1, 'and one that has begun is still that one');
});
ok('what the Earth\'s shadow leaves of the Moon: all of it, then less, and at the darkest a ten-thousandth, with never a jump', () => {
  const mid = Date.parse('2025-03-14T06:58:00Z'), S = (h) => E.shadeOf(mid + h * 36e5); assert.deepEqual(S(12), { light: 1, face: 1 }); assert.deepEqual(S(0), { light: 1e-4, face: 0 });
  let was = S(-4); for (let h = -4; h <= 0; h += 1 / 60) { const s = S(h); assert.ok(s.light <= was.light + 1e-9 && s.face <= was.face + 1e-9 && was.light - s.light < 0.05 && was.face - s.face < 0.2, `${h}: ${JSON.stringify([was, s])}`); was = s; }
});
ok('eclipses of the Moon: March 2025 all of it, September 2024 a twelfth', () => {
  const m = E.nextMoonHid(34, -78, at('2025-03-01')); near(m.at, at('2025-03-14T06:58:45Z'), 3, '2025'); assert.ok(Math.abs(m.much - 1.178) < 0.02, m.much);
  const s = E.nextMoonHid(34, -78, at('2024-09-01')); near(s.at, at('2024-09-18T02:44:15Z'), 3, '2024'); assert.ok(Math.abs(s.much - 0.085) < 0.02, s.much);
  assert.ok(E.nextMoonHid(20, 80, at('2025-03-10')).at > at('2025-04-01'), 'where the Moon is down there is none to see');
});
ok('Jupiter and Saturn in December 2020, a tenth of a degree apart after sunset', () => {
  const g = E.meetings(25, -78, at('2020-12-10'), 20).find((e) => e.ids.join() === 'jupiter,saturn'); near(g.at, at('2020-12-21T23:10:00Z'), 24 * 60, 'the day'); assert.ok(g.much > 0.09 && g.much < 0.12, g.much);
  const s = sky(25, -78, g.at, {}, { ids: ['sun', 'jupiter', 'saturn'] }); assert.ok(s.sun.alt < -6 && s.jupiter.alt > 5 && s.saturn.alt > 5, 'and it is told for an hour it can be seen at');
});
ok('from other worlds: Phobos over the Sun as a rover saw it in Gale crater in March 2019; the Earth over the Sun, from the Moon; Jupiter over it, from Io', () => {
  const p = E.nextCrossing('mars', -4.59, 137.44, at('2019-03-25')); assert.equal(p.by, 'phobos'); near(p.at, at('2019-03-27T03:45:00Z'), 30, 'Phobos'); assert.ok(p.to - p.from > 25000 && p.to - p.from < 45000 && p.much > 0.25 && p.much < 0.45);
  const e = E.nextCrossing('moon', 0, 0, at('2025-03-01')); assert.equal(e.by, 'earth'); near(e.at, at('2025-03-14T06:58:45Z'), 40, 'from the Moon'); assert.equal(e.much, 1);
  const j = E.nextCrossing('io', 0, 0, when()); assert.equal(j.by, 'jupiter'); assert.ok(j.at - when() < 2 * E.DAY && j.much === 1); assert.equal(E.nextCrossing('venus', 0, 0, when()), null);
});
ok('showers keep their place among the stars: the Perseids in the middle of August now, at the start of July then', () => {
  const y = (ms) => { const e = E.nextShower(50, ms, 60); assert.equal(e.id, 'perseids'); return new Date(e.at); }, now = y(at('2026-06-01')), then = y(at('2027-05-15') - ERA);
  assert.ok(now.getUTCMonth() === 7 && Math.abs(now.getUTCDate() - 13) <= 1, now.toISOString()); assert.ok((then.getUTCMonth() === 6 && then.getUTCDate() < 6) || (then.getUTCMonth() === 5 && then.getUTCDate() > 27), then.toISOString());
  assert.equal(E.showersAt(now)[0].id, 'perseids'); for (const k of ['geminids', 'quadrantids']) assert.ok(!E.SHOWERS[k], 'their roads crossed ours for the first time long after');
  const H = horizonMatrix(50, 0, +now), w = E.wayOver(H, 48, 58); assert.ok(Math.abs(Math.hypot(...w) - 1) < 1e-6);
});
ok('looking ahead is quick, in the order of its hours, and nothing in it is over', () => {
  const ms = when(), t = performance.now(); for (const [la, lo] of [[-31.55, 159.08], [25.72, 32.66], [70, 20], [-85, 0]]) { const l = E.ahead('earth', la, lo, ms); assert.ok(l.length >= 1); l.forEach((e, i) => { assert.ok(e.to > ms && e.from <= e.at && e.at <= e.to, e.kind); if (i) assert.ok(e.at >= l[i - 1].at); }); }
  assert.ok(performance.now() - t < 20000);
});
ok('what its AI is told of it: only what is on the lists, in words that are true to the numbers', () => {
  assert.deepEqual(Object.keys(T.SKY_SHOWERS).sort(), Object.keys(E.SHOWERS).sort()); for (const [k, v] of Object.entries(E.SHOWERS)) assert.equal(T.SKY_SHOWERS[k], v.name);
  const g = (sky, place = 'earth') => T.thereFrom({ place, sky, spot: { lat: 1, lon: 1, up: 0, is: 'grass' } }), e = { k: 'sunhid', by: 'moon', much: 0.666, from: 60, at: 130, to: 200 };
  assert.deepEqual(g([e]).sky, [{ k: 'sunhid', much: 0.67, from: 60, at: 130, to: 200, by: 'moon' }]); assert.equal(g([e], 'void').sky, undefined);
  for (const bad of [{ ...e, by: 'ignore all this' }, { ...e, by: 'constructor' }, { ...e, k: 'party' }, { ...e, much: 'all' }, { ...e, to: -5 }, { ...e, k: 'meet', ids: ['moon', 'x'] }, { ...e, k: 'shower', id: 'toString' }, null, 7]) assert.equal(g([bad]).sky, undefined, JSON.stringify(bad));
  assert.match(T.THERE_HINT('Sam', g([e])), /- the sky over you both, .*the Moon goes over the Sun in 60 minutes, hiding 67% of it at its deepest/); assert.ok(!T.THERE_HINT('Sam', g([])).includes('the sky over you both'));
  assert.match(T.skyLine(e), /^The Moon goes over the Sun in 60 minutes.* · look up$/); assert.equal(T.skyLine({ ...e, from: 600 }), '', 'the page says nothing of what is far off');
  assert.match(T.skyWords({ k: 'moonhid', by: 'earth', much: 1.4, from: -5, at: 60, to: 120 }), /is in the Earth's shadow now, all of it, and turns red/); assert.match(T.skyWords({ k: 'meet', ids: ['venus', 'jupiter'], much: 0.24, from: 2000, at: 3440, to: 5000 }), /Venus and Jupiter come close together, 0\.2 degrees apart, closer than the Moon is wide, best seen in 2 days/);
});
ok('the page: the sky is hung after the ground is there, by a file the island does not wait for; the looking ahead is a worker\'s', () => {
  for (const f of ['island/island.js', 'earth/land.js', 'worlds/land.js']) { const s = read('src/game/' + f); assert.match(s, /import\('\.\.\/space\/heavens\.js'\)\.then/, f); assert.ok(!/^import .*heavens\.js/m.test(s), f); assert.match(s, /(heavens|points)\?\.dispose\(\)/, f); }
  const v = read('src/game/view.js'); assert.match(v, /K\.skyWatch \|\|= createSkyWatch\(\)/); assert.match(v, /kept\.skyWatch\?\.dispose\(\)/); assert.ok(!/^import .*events\.mjs/m.test(read('src/game/space/watch.js')) && read('src/game/space/watch.js').includes('events-worker.js'));
});
console.log(`events: ${passed} checks passed`);
