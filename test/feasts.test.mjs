// The day, and the feasts (src/feasts.mjs, src/game/city/feast.js): what day it is in each of the three cities of 974 BC, whether it is a
// feast there, what their gods are told of it, and the way of the boat-shrine. Run: node test/feasts.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FEASTS, dayTold, dayWords, egyptian, feastAt, lunar, nextFeast } from '../src/feasts.mjs';
import { ERA } from '../src/game/solar/clock.js';
import { godAsk } from '../src/gods.mjs';

const DAY = 86400000, at = (iso) => Date.parse(iso) - ERA, NOW = at('2026-12-26T09:00:00Z'); let n = 0; const ok = (what, f) => { f(); n++; console.log('  ok', what); };
console.log('the count of the days:');
ok('Egypt\'s years run from the first of Thoth that Ptolemy counted from, 365 days each', () => {
  const thoth = Date.UTC(2000, 0, 1) + (1448638 - 2451544.5 - 0.5) * DAY + 9 * 3600000; assert.deepEqual(egyptian(thoth + DAY / 2), { month: 1, day: 1 }); assert.deepEqual(egyptian(thoth + DAY / 2 - 365 * DAY), { month: 1, day: 1 }); assert.deepEqual(egyptian(thoth - DAY / 2), { month: 13, day: 5 });
  for (let i = 0; i < 400; i++) { const a = egyptian(NOW + i * DAY), b = egyptian(NOW + (i + 1) * DAY); assert.ok((b.month === a.month && b.day === a.day + 1) || (b.day === 1 && (b.month === a.month + 1 || (a.month === 13 && a.day === 5 && b.month === 1))), JSON.stringify([a, b])); }
});
ok('a month of the Moon has 29 days or 30, none is skipped, and the year begins in the spring', () => {
  for (const home of ['tyre', 'babylon']) { let was = lunar(NOW, home), firsts = 0; for (let i = 1; i < 2500; i++) { const l = lunar(NOW + i * DAY, home); assert.ok(l.day === was.day + 1 || (l.day === 1 && was.day >= 29 && was.day <= 30), `${home} ${i}: ${was.day} then ${l.day}`); if (l.day === 1 && l.month === 1) firsts++; was = l; } assert.ok(firsts >= 6 && firsts <= 8, `${firsts} springs in seven years`); }
});
ok('asked in another order it is the same day', () => { const a = lunar(NOW + 500 * DAY).day; for (let i = 0; i < 40; i++) lunar(NOW - i * 40 * DAY); assert.equal(lunar(NOW + 500 * DAY).day, a); });
console.log('the feasts:');
ok('each comes round within the year, for as long as it is kept', () => {
  const days = {}; for (let i = 0; i < 365; i++) for (const h in FEASTS) { const f = feastAt(h, NOW + i * DAY); if (f) (days[f.id] ||= []).push(i); }
  for (const h in FEASTS) for (const f of FEASTS[h]) assert.ok(days[f.id]?.length, `${f.id} never comes`); assert.equal(days.valley.length, 10); assert.equal(days.opet.length, 24); assert.equal(days.akitu.length, 11); assert.equal(days.waking.length, 3); assert.equal(days.year.length, 1); assert.ok(days.full.length >= 11 && days.eshsheshu.length > 28);
});
ok('the next one is told, and how many days there are to it', () => { for (const h in FEASTS) { const x = nextFeast(h, NOW); assert.ok(x.days >= 1 && feastAt(h, NOW + x.days * DAY).id === x.feast.id); assert.ok(nextFeast(h, NOW, true).feast.great); } });
console.log('what they are told:');
ok('each god is told the day by the count of her own city', () => {
  for (const [god, home] of [['medjat', 'karnak'], ['oni', 'tyre'], ['massartu', 'babylon']]) { const ask = godAsk(god, { host: 'Wren', say: 'What day is it?', why: 'said', at: NOW }); assert.ok(ask.includes(dayTold(home, NOW)), god); assert.ok(ask.includes(dayWords(home, NOW))); }
  assert.ok(!godAsk('medjat', { host: 'Wren', say: 'Hello', why: 'said' }).includes('By the count'), 'nothing is made up when no time is given');
  for (const h in FEASTS) for (const f of FEASTS[h]) assert.ok(f.told.length < 420 && !/[—–]/.test(f.told), f.id);
});
ok('it says that Egypt\'s calendar had slid out of its seasons', () => assert.match(dayTold('karnak', NOW), /slid/));
console.log('the boat that is a shrine:');
ok('it goes from the hall to the river and home, never leaping, at the same place for everybody', () => {
  const src = readFileSync(new URL('../src/game/city/feast.js', import.meta.url), 'utf8'), W = new Function(`return ${src.match(/export const WAY = (.*);/)[1]}`)(), boatAt = new Function('WAY', `${src.match(/export function boatAt[\s\S]*?\n}/)[0].replace('export ', '')} return boatAt;`)(W);
  let was = boatAt(NOW), lo = 1e9, hi = -1e9; for (let s = 1; s < 2400; s++) { const b = boatAt(NOW + s * 1000); assert.ok(Math.abs(b.a - was.a) < W.pace + 0.01, `it leapt at ${s}`); lo = Math.min(lo, b.a); hi = Math.max(hi, b.a); was = b; } assert.ok(lo < W.to + 1 && hi > W.from - 1); assert.deepEqual(boatAt(NOW), boatAt(NOW));
});
console.log(`\n${n} checks passed.`);
