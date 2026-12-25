// WHAT THE FLOW MOVES TO (src/song.mjs). Run: node test/song.test.mjs
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { BANDS, GAP, RATE, ROWS, createSong, createSwell, pretend } from '../src/song.mjs';
import { flashes, moteAt, readHolo, readLiving, readMoves, rehearse, holoGlsl } from '../src/holo.mjs'; import { readPlace } from '../src/place.mjs';
let passed = 0; const ok = (name, fn) => { fn(); passed += 1; console.log('  ok ' + name); };
const HZ = 47, DT = 1 / 60, src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
// a spectrum with something sounding at each of these: [hertz, how loud 0 to 1], over the hush of a room
const heard = (tones, hush = 0.12) => { const s = new Uint8Array(512).fill(255 * hush); for (const [f, v] of tones) { const i = Math.round(f / HZ); for (let k = -1; k < 2; k++) s[i + k] = Math.max(s[i + k], 255 * v); } return s; };
const play = (song, seconds, at, each = () => {}) => { for (let t = 0; t < seconds; t += DT) { song.feed(at(t), HZ, DT); each(t); } };

ok('a silent room is nothing to move to, and neither is a fan in it', () => {
  const s = createSong(); play(s, 3, () => heard([])); assert.equal(s.on, 0); assert.equal(s.hit, 0); assert.ok(s.loud < 0.05);
  const f = createSong(); play(f, 90, () => heard([[120, 0.5]])); assert.ok(f.on < 0.05, String(f.on)); });
ok('drums are beats, low things are low and high things are high', () => {
  const s = createSong(), hits = []; let was = 0, low = 0, high = 0; play(s, 2, () => heard([]));
  play(s, 6, (t) => heard(t % 0.5 < 0.08 ? [[70, 0.9], [110, 0.8], [190, 0.6]] : []), (t) => { if (s.hit > was + 0.3) hits.push(t); was = s.hit; low = Math.max(low, s.low); high = Math.max(high, s.high); });
  assert.ok(hits.length >= 10 && hits.length <= 13, String(hits.length)); assert.ok(hits.slice(2).every((t, i) => Math.abs(t - hits[i + 1] - 0.5) < 0.05)); assert.ok(low > 0.6 && high < 0.1, `${low} ${high}`); assert.ok(s.on > 0.9);
  const h = createSong(); play(h, 1, () => heard([])); play(h, 1, () => heard([[7000, 0.7]])); assert.ok(h.high > 0.6 && h.low < 0.05); });
ok('a hum is one band, higher as it goes higher, and a quiet one counts', () => {
  const top = (f, v = 0.5) => { const s = createSong(); play(s, 1, () => heard([])); play(s, 1, () => heard([[f, v]])); return [s.bands.indexOf(Math.max(...s.bands)), Math.max(...s.bands)]; };
  assert.ok(top(150)[0] < top(400)[0] && top(400)[0] < top(1500)[0]); assert.ok(top(400, 0.36)[1] > 0.6); });
ok('it lets go when nothing listens any more', () => { const s = createSong(); play(s, 1, () => heard([])); play(s, 2, (t) => heard([[300, 0.8]])); assert.ok(s.on > 0.8); play(s, 6, () => null); assert.equal(s.on, 0); assert.ok(s.loud < 0.01 && Math.max(...s.bands) < 0.01); });
ok('the last three seconds are kept in order, and no more', () => {
  const s = createSong(); play(s, 1, () => heard([])); play(s, 0.4, () => heard([[300, 0.9]])); play(s, 1, () => heard([]));
  const at = (ago) => { const r = ((Math.floor(s.at) - Math.round(ago * RATE)) % ROWS + ROWS) % ROWS; return Math.max(...s.past.slice(r * BANDS, r * BANDS + BANDS)); };
  assert.ok(at(1.1) > 150 && at(1.7) < 20, `${at(1.1)} ${at(1.7)}`); assert.equal(s.past.length, BANDS * ROWS); });
ok('NOTHING PLAYED TO IT CAN MAKE IT FLASH: no number of it goes up and down more than three times a second', () => {
  for (const every of [0.05, 0.09, 0.13, 0.2, 0.25, 0.31, 0.4]) { const s = createSong(), got = { loud: [], low: [], high: [], hit: [], b3: [], b8: [] };
    play(s, 8, (t) => heard(t % every < every / 2 ? [[70, 1], [200, 1], [900, 1], [5000, 1]] : []), () => { for (const k of ['loud', 'low', 'high', 'hit']) got[k].push(s[k]); got.b3.push(s.bands[3]); got.b8.push(s.bands[8]); });
    for (const [k, v] of Object.entries(got)) assert.ok(flashes(v, DT) <= 3, `${k} every ${every}: ${flashes(v, DT)}`); }
  const w = createSwell(); let rises = 0, up = false, was = 0; for (let t = 0; t < 10; t += DT) { const v = w(Math.random(), DT); if (v > was + 1e-4) { if (!up) rises += 1; up = true; } else up = false; was = v; } assert.ok(rises <= 10 / GAP + 1, String(rises)); });
ok('a scene reads it, and is rehearsed with music as fast as there can be; a life, a movement and a place cannot', () => {
  const colorOf = () => null, h = readHolo('scene 9s\ny = 3*low + song(q, 1)\nx += loud*high + hit + song(.5)', { colorOf }); assert.deepEqual(h.odd, []);
  const at = { x: 1, y: 1, z: 1, part: 0, c: [1, 1, 1] }, o = { id: 3, count: 100, t: 1, seconds: 9, at };
  assert.equal(moteAt(h.scenes[0].lines, {}, { ...o, sense: { loud: 0, low: 0, high: 0, hit: 0 } }).y, 0); assert.equal(moteAt(h.scenes[0].lines, {}, { ...o, sense: { loud: 0, low: 1, high: 0, hit: 0, song: (f, a) => a } }).y, 4);
  assert.match(holoGlsl(h, {}), /hSong\(uR\.y,1\.0\)/); assert.ok(!readLiving('y += song(.5)', colorOf)?.lines.length); assert.ok(!readLiving('y += low', colorOf)?.lines.length); assert.ok(!readPlace('place p\nland song(.5)', { colorOf }).land.h);
  // somebody's own `low` is their own
  assert.equal(moteAt(readHolo('scene 9s\nlow = 7\ny = low', { colorOf }).scenes[0].lines, {}, { ...o, sense: pretend(1) }).y, 7);
  const run = (l) => rehearse({ ...readHolo('scene 6s\n' + l, { colorOf }).scenes[0], sense: pretend }, {}, () => at, 3000).still; assert.equal(run('glow = .2 + hit'), false); assert.equal(run('glow = .3 + low'), false); });
ok('WHAT IS HEARD STAYS HERE: it is drawn with, and goes into no request, no memory and nothing its mind is told', () => {
  const main = src('src/main.js'), voice = src('src/voice.js'), flow = src('src/holo-flow.js');
  assert.equal((main.match(/voice\.spectrum|music\.spectrum/g) || []).length, 3); assert.match(main, /music: \(\) => !!music\.state\(\)\.playing \|\| !!music\.spectrum,/); assert.match(main, /body\.setHears\(\(\) => \(viewing\(\) \? null : music\.spectrum \|\| voice\.spectrum\(\)\)\);/);
  assert.match(voice, /function spectrum\(\) \{\n    if \(!rafId \|\| !meterSrc\) return null;/);       // only while its light is on
  assert.ok(!/spectrum|stage\.song|\bloud\b/.test(flow)); assert.ok(!/fetch|localStorage|sendBeacon|XMLHttp|WebSocket/.test(src('src/song.mjs')));
  assert.match(src('flow.mjs'), /you are never told whether/); });
console.log(`\n${passed} checks passed.`);
