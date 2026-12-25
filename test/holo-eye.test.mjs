// What a performance was given on 25 December 2026, after ten of them were watched from end to end: an eye it can move, ways to
// travel along, parts that swell, a scene built on the one before, a dark of its own, and being told what place it stands in.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DARK, DARK_PLACE, SEAT, eyeAt, goes, holoGlsl, moteAt, publicHolo, readHolo, rehearse, wayAt } from '../src/holo.mjs';
import { standOn } from '../src/make.mjs';
import { colorOf, roomOf } from '../src/tags.mjs';
import { placeRound, readPlace, roundLine } from '../src/place.mjs';
import { FIRST_PLACES } from '../src/first-places.mjs';
import { composerSystem } from '../holograms.mjs';

let passed = 0; const ok = (name, fn) => { fn(); passed += 1; console.log('  ✓ ' + name); };
const read = (t) => readHolo(t, { colorOf, roomOf });
const clean = (t) => { const h = read(t); assert.deepEqual(h.odd, [], t); return h; };
const near = (a, b, e = 1e-6, why = '') => assert.ok(Math.abs(a - b) < e, `${a} is not ${b} ${why}`);
const all = (a, b, e) => a.forEach((v, k) => near(v, b[k], e, `at ${k}`));
const mote = (h, k, at, t = 1) => moteAt(h.scenes[k].lines, h.moves, { id: 7, count: 100, t, seconds: h.scenes[k].seconds, at: { x: 0, y: 0, z: 0, part: 0, c: [1, 1, 1], ...at } });

ok('the eye goes where it says, looks where it says, and up stays up', () => {
  const s = clean('scene 4s\neye 10*s, 3, 20 at 0, 1, 0\nx += 1').scenes[0], e = eyeAt(s, 2);
  all(e.at, [5, 3, 20]); all(e.to, [0, 1, 0]);
  const [r, u, b] = e.q, dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  near(dot(r, u), 0); near(dot(r, b), 0); near(dot(b, b), 1); near(r[1], 0); assert.ok(u[1] > 0.9);
  assert.equal(eyeAt(clean('scene 4s\nx += 1').scenes[0], 1), null);
});
ok('looked at from straight above it is still a picture, and an eye inside what it looks at is moved out of it', () => {
  for (const l of ['eye 0, 20, 0 at 0, 0, 0', 'eye 0, 0, 0 at 0, 0, 0']) { const e = eyeAt(clean('scene 4s\n' + l + '\nx += 1').scenes[0], 1); assert.ok(e.q.flat().concat(e.at).every(Number.isFinite), l); assert.ok(e.dist >= 0.5); }
});
ok('a phone, which sits further off, sees the same width of it', () => near(eyeAt(clean('scene 4s\neye 0, 0, 10 at 0, 0, 0\nx += 1').scenes[0], 1, { seat: SEAT * 2 }).dist, 20));
ok('in a place it goes over the hill, never under it', () => {
  const s = clean('scene 4s\neye 0, -30, 10 at 0, 0, 0\nx += 1').scenes[0], e = eyeAt(s, 1, { floor: () => 2 }); near(e.at[1], 2); all(e.to, [0, 0, 0]);
});
ok('it can only be arithmetic of the time: a mote has no say in where everybody sits', () => {
  for (const bad of ['eye x, 0, 9 at 0, 0, 0', 'eye w, 0, 9', 'eye 1, 2']) { const h = read('scene 4s\n' + bad + '\nx += 1'); assert.equal(h.scenes[0].eye, null, bad); assert.equal(h.odd.length, 1, bad); }
});
ok('a way is even from end to end, and what follows it has its nose along it', () => {
  const h = clean('way road: 0 0 0 5 0 0 10 0 0\nscene 4s\nfollow road at .5 if part == 0'), m = mote(h, 0, { x: 1 }); near(m.x, 6, 0.2); near(m.y, 0, 0.1);
  const up = clean('scene 4s\nway sky: 0 0 0 0 10 0\nfollow sky at .5'); near(mote(up, 0, { x: 1 }).y, 6, 0.2, 'nose up');
  const w = h.scenes[0].lines[0].way; near(wayAt(w, 0.25).p[0], 2.5, 0.2); assert.ok(wayAt(w, -3).p.every(Number.isFinite) && wayAt(w, 9).p.every(Number.isFinite));
  assert.match(read('scene 4s\nfollow nowhere at s').odd[0], /way|called/);
});
ok('a tube it built and named is a way too, and an eye may go along it', () => {
  const s = clean('scene 4s\nmake rail: tube .1 -9 0 0 0 0 0 9 0 0 gold\neye along rail s at along rail s + .1').scenes[0]; near(eyeAt(s, 2).at[0], 0, 0.6);
});
ok('a boat that rides away from the tower it was built in has no hole in it, and an arm keeps none of its skin in the shoulder', () => {
  const film = (go) => clean(`way out: 30 0 0 60 0 0\nscene 4s\nmake tower: ball 0 0 0 4 | boat: ball 0 0 0 2 1 1\n${go}`).scenes[0], left = (s) => { const far = goes(s, {}), o = standOn(s.make, 2000, { number: s.parts, apart: far && ((i, j) => Math.abs(far[i][0] - far[j][0]) > 1.5) }); let n = 0; for (let i = 0; i < 2000; i++) if (o.part[i] === 1 && Math.hypot(...[0, 1, 2].map((k) => o.pos[i * 3 + k] * o.by + o.mid[k])) < 2.2) n += 1; return n; };
  assert.ok(goes(film('follow out at s if part == boat'), {})); assert.equal(goes(film('turn z t if part == boat'), {}), null); assert.ok(left(film('follow out at s if part == boat')) > 50);
});
ok('it swells from a point', () => { const m = mote(clean('scene 4s\ngrow 2 about 1 0 0'), 0, { x: 3, y: 1 }); near(m.x, 5); near(m.y, 2); });
ok('a scene can be built on the one before, and a part said again takes the old one\'s place', () => {
  const h = clean('scene 3s\nmake hill: ball 0 -9 0 5 | tree: cone 0 0 0 0 3 0 1 0 green\nscene 3s\nmake same | moon: ball 5 6 0 1 | tree: cone 0 0 0 0 6 0 2 0 green\ny += 1 if part == moon');
  assert.equal(h.scenes[1].make.length, 3); assert.equal(new Set(h.scenes[1].parts).size, 3); assert.equal(h.scenes[1].make.filter((p) => p.n[4] === 3).length, 0);
});
ok('a part may be called what a sum is called, and a word may have marks in it', () => {
  const h = clean('scene 3s\nmake floor: ball 0 -8 0 2 | screen: word "hi;; |" 0 2 0 1 cyan\ny += floor(s) if part == floor\nx += 1 if part == screen'); assert.equal(h.scenes[0].make.length, 2);
});
ok('the dark is a place with nothing in it, and its stars turn with the eye', () => {
  for (const n of ['dark', 'nothing', 'the void']) assert.equal(clean(`scene 3s\nroom ${n}\nx += 1`).scenes[0].room, DARK);
  const p = readPlace(DARK_PLACE, { colorOf }); assert.ok(p); assert.ok(!p.land && !p.sea);
  assert.equal(clean('scene 3s\nroom deep space (stars and a planet)\nx += 1').scenes[0].room, roomOf('deep space'));
});
ok('a scene is known to be over when what it was about has flown out of the picture', () => {
  const run = (src) => { const s = readHolo(`scene 12s\n${src}`, { colorOf: () => null }).scenes[0], n = 6000; return rehearse(s, {}, (id) => { const y = 1 - 2 * (id + 0.5) / n, r = Math.sqrt(1 - y * y); return { x: 3 * r * Math.cos(2.4 * id), y: 3 * y, z: 3 * r * Math.sin(2.4 * id), part: 0, c: [1, 1, 1] }; }, n); };
  const up = run('eye 0, 0, 20 at 0, 0, 0\ny += 3*t').gone; assert.ok(up > 3 && up < 6, String(up)); assert.ok(run('y += 4*t').gone > 2, 'from the seat too'); assert.ok(run('glow = 2*exp(-t)').gone < 6, 'or has gone out');
  assert.equal(run('y += sin(t)').gone, undefined); assert.equal(run('y += 1.1*t').gone, undefined, 'near its end it is left to its end'); });
ok('a light meter: a crowd close by is turned down, a few far off are turned up, and a scene seen from the seat is left alone', () => {
  const run = (body, spread, grain = 1) => rehearse({ ...clean('scene 4s\n' + body).scenes[0], grain }, {}, (id) => ({ x: Math.sin(id * 7.1) * spread, y: Math.cos(id * 3.3) * spread, z: 0, part: 0, c: [1, 1, 1] }), 40000);
  assert.ok(run('eye 0, 0, 9 at 0, 0, 0', 1).meter < 0.7); assert.ok(run('eye 0, 0, 26 at 0, 0, 0\nglow = .2', 9).meter > 1.2); assert.equal(run('x += 0', 1).meter, undefined);
});
ok('an eye that looks at nothing is found out in the rehearsal', () => {
  const r = rehearse(clean('scene 4s\neye 0, 0, 20 at 0, 0, 90').scenes[0], {}, (id) => ({ x: id % 5, y: 0, z: 0, part: 0, c: [1, 1, 1] }), 500); assert.equal(r.blind, true);
});
ok('one that is shared keeps its eye, its ways and what it grew', () => {
  const t = 'hologram: x\nway road: 0 0 0 5 1 0 9 0 0\nscene 4s: hi\n  eye 9*s, 2, 12 at along road s\n  make car: box 0 0 0 1 1 1 red | wheel: ball 0 -1 0 .3\n  grow 1 + s about car if part == wheel\n  follow road at s if part == car', a = clean(t), b = clean(publicHolo(t, { colorOf, roomOf }).text);
  for (const s of [0, 1, 3]) { all(eyeAt(b.scenes[0], s).q.flat(), eyeAt(a.scenes[0], s).q.flat(), 1e-2); for (const part of [0, 1]) { const p = mote(a, 0, { x: 1, y: 2, part }, s), q = mote(b, 0, { x: 1, y: 2, part }, s); all([p.x, p.y, p.z], [q.x, q.y, q.z], 1e-2); } }
  assert.match(holoGlsl(a, a.moves), /hRide/);
});
ok('it is told what place it is in, that it may stay, and what every room is', () => {
  const at = { name: 'Wren', handle: 'wren', rooms: ['deep space (black)'] }, said = composerSystem({ ...at, here: FIRST_PLACES[0] });
  assert.match(said, /WHERE YOU ARE NOW: "The last lighthouse"/); assert.ok(said.includes('thing lighthouse')); assert.ok(!composerSystem(at).includes('WHERE YOU ARE NOW'));
});
ok('the film in its own lesson is one it could have written', () => {
  const said = composerSystem({ name: 'Wren', handle: 'wren', rooms: ['deep space'] }), i = said.indexOf('hologram: The lighthouse'); assert.ok(i > 0);
  const h = read(said.slice(i).split(/\n\n(?=[A-Z])/)[0]); assert.deepEqual(h.odd, []); assert.ok(h.scenes.some((s) => s.eye));
});
const page = readFileSync(new URL('../src/holo-player.js', import.meta.url), 'utf8'), site = readFileSync(new URL('../server.mjs', import.meta.url), 'utf8');
ok('the page says which room, and the site looks the place up itself', () => { assert.match(page, /room: room\(\), said: said\(\)/); assert.match(site, /here: placeOf\(pres\.id, b\.room\)/); });
ok('the world round it: real sky, sea and weather, kept till it says otherwise, and none of it touches the place', () => {
  const h = clean('scene 4s\naround rain .9 | clouds 1 #232a38 2 | sea #0b1a24 -2.2 2 | lightning at 1 1.5 3 | sun none\nx += 1\nscene 4s\naround rain none | light gold by smooth(0, 9, h)\nx += 1\nscene 4s\nroom dark\nx += 1');
  assert.deepEqual(h.scenes[0].around, ['rain 0.9', 'clouds 1 2 #232a38', 'sea -2.2 2 #0b1a24', 'sun none']); assert.deepEqual(h.scenes[0].strikes, [1, 3]);      // never two within a second and a half
  assert.ok(h.scenes[1].around.includes('rain none') && h.scenes[1].around.includes('sun none')); assert.deepEqual(h.scenes[2].around, []);
  const lighthouse = readPlace(FIRST_PLACES[0].text, { colorOf }), was = JSON.stringify(lighthouse.weather), now = placeRound(lighthouse, h.scenes[0].around, { colorOf });
  assert.ok(lighthouse.sun && !now.sun); assert.equal(now.weather.rain.n, 0.9); assert.equal(now.sea.swell, 2); assert.equal(now.land, lighthouse.land); assert.equal(JSON.stringify(lighthouse.weather), was);
  assert.equal(placeRound(now, h.scenes[1].around, { colorOf }).weather.rain, undefined); assert.equal(now.title, lighthouse.title);
});
ok('nothing but numbers and colours of it goes to other people', () => {
  assert.equal(roundLine('sky #101020 my address is here', { colorOf }), 'sky #101020'); for (const l of ['land green', 'thing Colin 0 0 0', 'place home', 'hello', 'sound sea']) assert.equal(roundLine(l, { colorOf }), null, l);
  const b = clean(publicHolo('hologram: x\nscene 4s\naround fog .4 #223344 | lightning at 2\neye by 1, 2, 9 at 0, s, 0\nx += 1', { colorOf, roomOf }).text).scenes[0]; assert.deepEqual(b.around, ['fog 0.4 #223344']); assert.deepEqual(b.strikes, [2]); assert.equal(b.eye.by, true);
});
ok('beside what moves, by so much', () => { const e = eyeAt(clean('scene 4s\neye by 0, 0, 9 at 8*s, 0, 0\nx += 1').scenes[0], 2); all(e.at, [4, 0, 9]); });
ok('about the middle is about nothing in particular', () => clean('scene 4s\ngrow 2 about middle if q < .5\nturn y t about the centre'));
ok('the page closed in the middle of one opens in their own room', () => { assert.match(readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), /enterRoom: \(env\) => applyRoom\(\{ env \}, false\)/); assert.match(page, /if \(s\?\.round\) around\(null\);/); });
ok('what is built stands where it was put, however far, in a scene with an eye to go there with', () => {
  const far = 'make lamp: ball 84 66 -198 1.6 gold | sea: math "x=60*(u/pi-1), z=60*(v/pi-1), y=0" 0 -5 0 1\nturn y t about 84 66 -198 if part == lamp', h = clean('scene 4s\neye 38, 44, -150 at 84, 60, -198\n' + far + '\nscene 4s\n' + far);
  assert.deepEqual(h.scenes[0].make[0].n.slice(0, 3), [84, 66, -198]); assert.deepEqual(h.scenes[1].make[0].n.slice(0, 3), [20, 20, -20]);      // and with none, as it always was
  assert.deepEqual(h.scenes[0].lines[0].at, [84, 66, -198]); const b = (s) => { const o = standOn(s.make, 3000, { within: 400 }), g = o.pos; let m = 0; for (let k = 0; k < g.length; k += 3) m = Math.max(m, Math.abs(g[k])); return m * o.by; };
  assert.ok(b(h.scenes[0]) > 55, String(b(h.scenes[0])));
});
console.log(`\n${passed} checks passed.`);
