// feasts.mjs — WHAT DAY IT IS IN THE THREE CITIES, and whether it is a feast (game/city/CITY.md "The day, and the feasts"; 26 December
// 2026). The world's clock is three thousand years back; each city counted its days in its own way, and those counts can be reckoned:
//
//  - EGYPT had a year of 365 days and no leap day: twelve months of thirty, and five over. It slid through the seasons, a day in four
//    years, so in 974 BC the months called harvest fall in midwinter. The count is unbroken, and is tied to the first of Thoth of
//    26 February 747 BC, from which Ptolemy counted.
//  - BABYLON went by the Moon: a month began on the evening its thin crescent was seen again, a day at sunset. The year began in spring;
//    a month was put in now and then to keep it there, by a rule of ours here, for theirs of this time is not known.
//  - TYRE went by the Moon too, as far as is known.
//
// What is known of the feasts, and what is guessed, is with each. Pure: the server tells the gods by it, the page dresses the cities by it.
import { lead, nextMoon, sunAlong } from './game/space/events.mjs';

const DAY = 86400000, mod = (a, n) => ((a % n) + n) % n, jd = (ms) => ms / DAY + 2440587.5, EAST = { karnak: 32.66, tyre: 35.2, babylon: 44.42, zhou: 107.87 };
const THOTH = 1448638, SEASONS = ['the flood', 'growing', 'harvest'], ORD = ['first', 'second', 'third', 'fourth'];
const MONTHS = ['Nisannu', 'Ayyaru', 'Simanu', 'Du\'uzu', 'Abu', 'Ululu', 'Tashritu', 'Arahsamnu', 'Kislimu', 'Tebetu', 'Shabatu', 'Addaru'];
const nth = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;

/** Egypt's day: it begins at dawn. { month: 1–13 (13: the five days over the year), day } */
export function egyptian(ms) { const n = Math.floor(jd(ms) + 0.5 + (EAST.karnak / 15 - 6) / 24) - THOTH, d = mod(n, 365); return { month: Math.floor(d / 30) + 1, day: d % 30 + 1 }; }
/** the day of the Moon at a city: it begins at sunset; the first is the evening its crescent can be seen. { day: 1–30, month: 1–12 from the spring } */
const known = {};          // a month once reckoned is kept: { home: { evening: { day, month } } }
export function lunar(ms, home = 'babylon') {
  const evening = (t) => Math.floor(jd(t) + 0.5 + (EAST[home] / 15 - 18) / 24), today = evening(ms), kept = (known[home] ||= new Map()), had = kept.get(today); if (had) return had; const age = lead(ms) / 360 * 29.530589 * DAY; let made = nextMoon(ms - age - 3 * DAY, 0);
  const first = (m) => { let e = evening(m) + 1; const at = (e - 0.5 - (EAST[home] / 15 - 18) / 24 - 2440587.5) * DAY; if (at - m < 0.9 * DAY) e += 1; return e; }; let from = first(made); if (from > today) { made = nextMoon(made - 32.5 * DAY, 0); from = first(made); }
  const years = (ms - 946728000000) / (365.25 * DAY), sun = mod(sunAlong(made) + years * 0.013969 + 15, 360);          // where the Sun stood at that new moon, by the equinox of the time
  const month = Math.floor(sun / 30) + 1, to = first(nextMoon(made + 26 * DAY, 0)); if (kept.size > 900) kept.clear(); for (let e = from; e < to; e++) kept.set(e, { day: e - from + 1, month }); return kept.get(today) || { day: today - from + 1, month };
}

/** The feasts. `on`: does it fall on this instant? `told`: what a god there is told of it. */
export const FEASTS = {
  karnak: [
    { id: 'valley', name: 'the Beautiful Feast of the Valley', great: true, told: 'It is the Beautiful Feast of the Valley. The boat-shrine of Amun goes over the river to the temples of the west, veiled, and people go with flowers and lamps to the graves of their families, to eat and drink with them and stay the night.',
      on(ms) { const e = egyptian(ms); if (e.month !== 10 && e.month !== 11) return false; for (let k = 0; k < 10; k++) { const t = ms - k * DAY, q = egyptian(t); if (q.month !== 10) continue; const l = lead(t); if (l < 6.1 || l >= 353.9) return true; } return false; } },          // from the new moon of the tenth month, ten days
    { id: 'opet', name: 'the feast of Opet', great: true, told: 'It is the feast of Opet: some weeks in which the boat-shrine of Amun is carried, veiled, from Karnak to the temple at Luxor and home again, by land and on the river, with music, and bread and beer for everybody.', on(ms) { const e = egyptian(ms); return (e.month === 2 && e.day >= 19) || (e.month === 3 && e.day <= 12); } },
    { id: 'year', name: 'the first day of the year', great: true, told: 'It is the first day of the year by the calendar. People give one another small presents and wish one another a good year.', on: (ms) => { const e = egyptian(ms); return e.month === 1 && e.day === 1; } },
    { id: 'ten', name: 'the tenth-day feast', told: 'It is the feast that comes every ten days: the Amun of Luxor goes over the river to a small old temple in the west, to pour water for his forefathers.', on: (ms) => { const e = egyptian(ms); return e.month < 13 && e.day % 10 === 1; } },
  ],
  tyre: [
    { id: 'waking', name: 'the waking of Melqart', great: true, told: 'It is the waking of Melqart, whom people here call the king of the city: the time of year when he is woken. That Hiram was the first to keep it is told by a writer centuries later. What is done, he does not say; others, later still, speak of a fire.', on: (ms) => { const l = lunar(ms, 'tyre'); return l.month === 11 && l.day <= 3; } },
    { id: 'new', name: 'the new moon', told: 'It is the day of the new moon, the first of the month, which people here keep as a feast: the crescent is looked for at sunset over the sea.', on: (ms) => lunar(ms, 'tyre').day === 1 },
    { id: 'full', name: 'the full moon', told: 'It is the feast of the full moon, the middle of the month.', on: (ms) => lunar(ms, 'tyre').day === 15 },
  ],
  babylon: [
    { id: 'akitu', name: 'the new year\'s feast, Akitu', great: true, told: 'It is Akitu, the feast of the new year, in the first eleven days of the month Nisannu. In good years the king leads Marduk out along the great street to a house outside the walls, and brings him home. These are lean years, and before long there will be nine of them in a row without it.', on: (ms) => { const l = lunar(ms); return l.month === 1 && l.day <= 11; } },
    { id: 'eshsheshu', name: 'an eshsheshu day', told: 'It is an eshsheshu, one of three feast days in the month, the fourth, the eighth and the seventeenth of the Moon: more is set out before the gods in the temple than on other days.', on: (ms) => [4, 8, 17].includes(lunar(ms).day) },
  ],
};
/** the feast of this instant in a city, or null */
export const feastAt = (home, ms) => (FEASTS[home] || []).find((f) => f.on(ms)) || null;
/** the next one that is not on now: { feast, days }, within a year */
export function nextFeast(home, ms, great = false) { const now = feastAt(home, ms); let left = !now; for (let d = 1; d < 400; d++) { const f = feastAt(home, ms + d * DAY); if (!f || f.id !== now?.id) left = true; if (f && (left || f.id !== now?.id) && (!great || f.great)) return { feast: f, days: d }; } return null; }

/** the day, as it is called there */
export function dayWords(home, ms) {
  if (home === 'karnak') { const e = egyptian(ms); return e.month === 13 ? `the ${ORD[e.day - 1] || 'last'} of the five days over the year` : `day ${e.day} of the ${ORD[(e.month - 1) % 4]} month of ${SEASONS[Math.floor((e.month - 1) / 4)]}`; }
  const l = lunar(ms, home); return home === 'babylon' ? `the ${nth(l.day)} of ${MONTHS[l.month - 1]}` : `the ${nth(l.day)} day of the Moon`;
}
const SLID = { karnak: (ms) => { const e = egyptian(ms), named = Math.floor((e.month - 1) / 4), sun = mod(sunAlong(ms) - 41.5, 360), is = sun > 100 && sun < 215 ? 0 : sun >= 215 && sun < 330 ? 1 : 2; return e.month < 13 && named !== is ? ' The calendar has slid: its year is a quarter of a day short, and the months have long left the seasons they are named for.' : ''; }, babylon: () => ' The month began on the evening the crescent was seen.', tyre: () => '' };
/** what a god is told of the day: the date, the feast if there is one, and when the next will be */
export function dayTold(home, ms) {
  if (!FEASTS[home] || !Number.isFinite(ms)) return ''; const f = feastAt(home, ms), n = nextFeast(home, ms), g = nextFeast(home, ms, true), soon = (x) => `${x.feast.name}, in ${x.days === 1 ? 'one day' : `${x.days} days`}`;
  return `By the count of this city it is ${dayWords(home, ms)}.${SLID[home](ms)} ${f ? f.told : 'It is an ordinary day.'}${n ? ` The next feast after today is ${soon(n)}.${g && g.feast.id !== n.feast.id ? ` The next great one is ${soon(g)}.` : ''}` : ''}`;
}
