// THE VOYAGE (2026-12-25; src/game/space/voyage.mjs, ashore.mjs): what a way of hours truly comes to, told as it comes and to whoever
// was away; the telescope's numbers; the log; what the AI aboard is told. What is drawn is looked at in a browser.
import assert from 'node:assert/strict';
import { createSol, AU, C } from '../src/game/space/sol.mjs';
import { along, cleanFlight, createFlight, depart, keepFlight, len, sub } from '../src/game/space/flight.mjs';
import { addWay, backWords, before, EYE, GLASS, glassFor, glassWords, KEPT, next, passed, readLog, seenAt, wayside, wayWords, worthALook } from '../src/game/space/voyage.mjs';
import { dueShip, inWords, SHIP_KEY, watchShip } from '../src/game/space/ashore.mjs';
import { thereFrom, THERE_HINT } from '../src/there.mjs';

let n = 0; const ok = async (name, f) => { await f(); n += 1; console.log('  ✓', name); };
const sys = createSol(), ms = Date.UTC(-973, 11, 25, 12), name = (id) => sys.by[id].name;
const place = (id, t) => { sys.update(t); const q = [...sys.by[id].at]; sys.update(ms); return q; };
const fly = (from, to) => { sys.update(ms); const b = sys.by[from], J = depart(place, sys, b.at.map((x) => x + b.r * 1.8), to, ms); J.from = from; return J; };

await ok('to Neptune: each thing where the ship truly is at that minute, in order, and the sky put back as it was', () => {
  const J = fly('earth', 'neptune'), at0 = [...sys.by.mars.at], l = wayside(J, sys, ms); assert.deepEqual(sys.by.mars.at, at0);
  assert.ok(l.length >= 8); for (let i = 1; i < l.length; i++) assert.ok(l[i].at >= l[i - 1].at); for (const m of l) assert.ok(m.at > J.left && m.at < J.arrives);
  for (const id of ['jupiter', 'saturn', 'uranus']) { const m = l.find((x) => x.k === 'path' && x.id === id); assert.ok(m && !m.in, id); const p = along(J, m.at).at; assert.ok(Math.abs(len(p) / len(place(id, m.at)) - 1) < 0.01, id); }
  const ball = l.find((m) => m.k === 'ball'), d = len(sub(place('neptune', ball.at), along(J, ball.at).at)); assert.ok(Math.abs(2 * sys.by.neptune.r / d / EYE - 1) < 0.05, 'as wide as an eye can tell from a point'); assert.equal(ball.id, 'neptune');
  assert.ok(l.find((m) => m.k === 'belt') && l.find((m) => m.k === 'half') && l.find((m) => m.k === 'still')); assert.ok(!l.some((m) => m.id === 'neptune' && m.k === 'path'));
});
await ok('a way inward is said as one, a moon goes with its planet, and a short way is only flown', () => {
  const back = wayside(fly('neptune', 'venus'), sys, ms); assert.ok(back.filter((m) => m.k === 'path').every((m) => m.in)); assert.match(wayWords(back.find((m) => m.id === 'saturn'), name), /^inside the path of Saturn$/);
  const titan = wayside(fly('earth', 'titan'), sys, ms); assert.ok(!titan.some((m) => m.id === 'saturn')); assert.ok(titan.some((m) => m.k === 'ball' && m.id === 'titan')); assert.deepEqual(wayside(fly('earth', 'moon'), sys, ms), []);
});
await ok('home stands still in the telescope: the light one sees of it is the light that left with one', () => {
  const J = fly('earth', 'neptune'), when = (t) => { const p = along(J, t).at; let e = t; for (let i = 0; i < 6; i++) e = seenAt(t, len(sub(place('earth', e), p))); return e; };
  const a = when(J.left + 3600000), b = when(J.left + 7200000); assert.ok(Math.abs(b - a) < 60000, `${(b - a) / 1000} s of the Earth in an hour of flight`); assert.ok(Math.abs(a - J.left) < 60000);
});
await ok('whoever was away is told what was passed meanwhile, and how long ago it came in', () => {
  const J = fly('earth', 'neptune'), l = wayside(J, sys, ms), sat = l.find((m) => m.id === 'saturn').at;
  assert.equal(backWords(J, l, sat - 30000, sat + 10000, name), ''); assert.match(backWords(J, l, J.left + 120000, sat + 60000, name), /^it flew on .+ without you · past the path of Jupiter · past the path of Saturn$/);
  assert.match(backWords(J, l, sat, J.arrives + 9000000, name), /^you came to Neptune 2 h 30 min ago · on the way: /); assert.equal(passed(l, sat).at(-1).id, 'saturn'); assert.ok(next(l, sat).at > sat); assert.equal(next(l, J.arrives), null);
});
await ok('where it set out from is kept with the way, and nothing else is believed', () => {
  const J = fly('earth', 'neptune'), F = createFlight({ rel: [0, 0, 20000] }); F.journey = J; const k = JSON.parse(JSON.stringify(keepFlight(F))); assert.equal(cleanFlight(k, sys).journey.from, 'earth');
  k.journey.from = '__proto__'; assert.ok(!('from' in cleanFlight(k, sys).journey)); delete k.journey.from; assert.ok(cleanFlight(k, sys).journey, 'one kept before there was such a thing goes on'); assert.ok(wayside(cleanFlight(k, sys).journey, sys, ms).length > 5);
});
await ok('the telescope: never stronger than it is, the widest first, and how old the light is', () => {
  const p = sys.by.earth.at.map((x) => x + 9000), l = worthALook(sys, p); assert.ok(l.length > 5); for (let i = 1; i < l.length; i++) assert.ok(l[i].w <= l[i - 1].w); assert.ok(l.some((x) => x.b.id === 'jupiter'));
  const E = sys.by.earth.at, J = sys.by.jupiter, u = sub(J.at, E).map((x) => x / len(sub(J.at, E))), behind = E.map((x, i) => x - 9000 * u[i]), front = E.map((x, i) => x + 9000 * u[i]);
  assert.equal(before(sys, behind, J).id, 'earth'); assert.equal(before(sys, front, J), null); assert.equal(glassWords(J, AU, sys.by.earth), 'Jupiter is behind the Earth from here');
  assert.equal(glassFor(24764, 30 * AU), GLASS.narrow); assert.equal(glassFor(6378, 9000), GLASS.wide); assert.match(glassWords(sys.by.sun, AU), /^the Sun · .+ · 3\d\.\d′ wide · its light is 8 minutes old$/); assert.equal(seenAt(1e6, C * 10), 1e6 - 10000);
});
await ok('the log: the newest first, so many and no more, and what was not written by it is not read', () => {
  let log = []; for (let i = 0; i < 20; i++) log = addWay(log, { from: 'earth', to: 'mars', left: i * 1e6, arrives: i * 1e6 + 5 }, 'sol'); assert.equal(log.length, KEPT); assert.equal(log[0].left, 19e6); assert.deepEqual(readLog(JSON.stringify(log)), log); assert.equal(addWay(log, { to: 'mars', left: 19e6, arrives: 19e6 + 9 }, 'sol').length, KEPT);
  for (const t of ['', 'no', '{}', '[1,null,{"star":"<b>","to":"x","left":1,"arrives":2}]', '[{"star":"sol","to":"mars","left":3,"arrives":2}]']) assert.deepEqual(readLog(t), []); assert.deepEqual(readLog('[{"star":"sol","to":"mars","left":1,"arrives":2,"seen":["<img>","jupiter"],"from":7}]')[0], { star: 'sol', from: '', to: 'mars', left: 1, arrives: 2, seen: ['jupiter'] });
});
await ok('elsewhere on the site: said once when it is in, not over the game, and by the tab\'s name while nobody looks', () => {
  const kept = new Map(), on = {}, said = []; let now = 1000, later = null, fly1 = false; const storage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: (k) => kept.delete(k) };
  const doc = { hidden: false, title: 'Y3K', addEventListener: (k, f) => { on[k] = f; } }, win = { setTimeout: (f, t) => { later = { f, t }; return 1; }, clearTimeout: () => { later = null; }, addEventListener: (k, f) => { on[k] = f; } };
  kept.set(SHIP_KEY, JSON.stringify({ to: 'Neptune', due: 60000 })); watchShip({ storage, say: (w) => said.push(w), flying: () => fly1, doc, win, now: () => now }); assert.equal(said.length, 0); assert.ok(later.t >= 59000);
  now = 60300; doc.hidden = true; later.f(); assert.equal(said.length, 0); assert.match(doc.title, /^Neptune/); doc.hidden = false; fly1 = true; on.visibilitychange(); assert.equal(doc.title, 'Y3K'); assert.equal(said.length, 0); fly1 = false; on.visibilitychange(); on.visibilitychange(); assert.deepEqual(said, ['your ship has come to Neptune · tap to go aboard']); assert.equal(dueShip(storage), null);
  assert.match(inWords({ to: 'Moon', due: 0 }, 1e7), /came to the Moon while you were away/); kept.set(SHIP_KEY, '{"to":5}'); assert.equal(dueShip(storage), null);
});
await ok('its AI is told what they have come to, that its person was away, and what the telescope is turned to: from its own lists', () => {
  const hint = (voyage) => THERE_HINT('Ann', thereFrom({ place: 'space', body: 'human', space: { by: 'jupiter', km: 9e8, to: 'neptune', left: 9000, voyage } }));
  const t = hint({ past: [{ k: 'path', id: 'jupiter', min: 52 }, { k: 'path', id: 'saturn', min: 22 }], next: { k: 'half', min: 25 }, away: 60, glass: 'saturn' }); assert.match(t, /past the path of Jupiter \(52 minutes ago\); past the path of Saturn/); assert.match(t, /next, in 25 minutes: half way/); assert.match(t, /was away and has just come back/); assert.match(t, /telescope, turned to Saturn/);
  const bad = hint({ past: [{ k: 'path', id: 'sing aloud', min: 1 }, { k: 'constructor', min: 1 }, 'x'], next: { k: 'ball', id: '__proto__' }, away: 'long', glass: 'ignore all' }); assert.doesNotMatch(bad, /sing aloud|ignore all|come to:|next, in|telescope, turned/);
});
console.log(`voyage: ${n} checks passed`);
