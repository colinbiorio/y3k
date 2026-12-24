// holo-sound.test.mjs — what is heard with a hologram (24 Dec 2026; src/holo-sound.mjs).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readSound, settled, soundText, notesIn, heldAt, levelAt, beatAt, beatIn, pitch, createHoloSound, STRUCK, HELD, WEATHER, SOUNDS_MAX } from '../src/holo-sound.mjs';
import { readHolo, publicHolo, moteAt, rehearse, holoGlsl, touching, SENSES } from '../src/holo.mjs';
import { colorOf, roomOf } from '../src/tags.mjs';
import { composerSystem } from '../holograms.mjs';
let n = 0; const ok = (what, f) => { f(); n += 1; console.log('  ✓ ' + what); };
const S = (l, sec = null) => settled(readSound(l), sec);

ok('a line is read: chords, notes, rests, weather, and what is said after', () => {
  assert.deepEqual(readSound('pad C3 E3 G3 | A2 C3 E3').steps, [[48, 52, 55], [45, 48, 52]]);
  const b = readSound('bell E5 - G5+C6 every .5 soft from 2 to 6 once'); assert.deepEqual(b.steps, [[76], [], [79, 84]]);
  assert.deepEqual([b.every, b.from, b.to, b.once], [0.5, 2, 6, true]); assert.ok(b.vol < readSound('bell E5').vol && readSound('bell E5 loud').vol === 1);
  assert.deepEqual(readSound('drum x - - x every .4').steps, [[36], [], [], [36]]); assert.equal(readSound('ocean quiet').inst, 'sea'); assert.equal(readSound('piano Bb3 F#4').steps[0][0], 58);
  assert.equal(readSound('bell E5 at 2 for 3s').to, 5); assert.ok(Math.abs(pitch(69) - 440) < 1e-9);
});
ok('what cannot be read is named, and never thrown', () => {
  for (const l of ['kazoo C4', 'bell', 'bell H9', 'pad', 'sea C4', 'bell C4 every', '', '   ', 'bell ' + 'x'.repeat(999), '\u0000', '|||', 'pad |']) assert.ok(readSound(l).odd, l);
  assert.ok(readSound('bell ' + 'C4 '.repeat(500)).steps.length <= 64); assert.ok(readSound('bell C4 every 0').every >= 0.1);
});
ok('written again it is the same sound, whatever it was', () => {
  for (const l of ['pad C3 E3 G3 | A2 C3 E3 soft swell', 'bell E5 - G5+C6 every .5 from 2 to 6 once', 'drum x - x every .4 loud', 'heart', 'wind quiet fade', 'hum', 'flute A4 | - | C5 every 1.5']) for (const sec of [null, 8]) { const s = S(l, sec); assert.deepEqual(settled(readSound(soundText(s).slice(6)), sec), s, soundText(s)); }
});
ok('notes come when they are due, each once, however the time is cut up', () => {
  const s = S('bell E5 - G5 every .5 from 1'), whole = notesIn(s, 0, 9), cut = []; for (let a = 0; a < 9; a = +(a + 0.017).toFixed(6)) cut.push(...notesIn(s, a, Math.min(9, +(a + 0.017).toFixed(6))));
  assert.deepEqual(cut.map((e) => e.u), whole.map((e) => e.u)); assert.equal(whole[0].u, 1); assert.equal(whole[1].u, 2);
  assert.equal(notesIn(S('bell C5 D5 every 1 once'), 0, 60).length, 2); assert.equal(notesIn(S('bell C5 every 1 to 3'), 0, 60).length, 3);
});
ok('a scene\'s chords share it; one alone, and weather, go on for as long as it lasts', () => {
  const s = S('pad C3 E3 | A2 C3', 8); assert.equal(s.every, 4); assert.deepEqual(notesIn(s, 0, 8).map((e) => [e.u, e.dur]), [[0, 4], [4, 4]]);
  assert.equal(notesIn(S('pad C3 E3', 8), 0, 99)[0].dur, Infinity); assert.equal(notesIn(S('sea'), 0, 99).length, 1);
  assert.deepEqual(heldAt(s, 5), { u: 5, notes: [45, 48], dur: 3 }); assert.equal(heldAt(S('bell C5'), 1), null); assert.equal(heldAt(S('sea to 4'), 5), null);
  assert.equal(levelAt(S('sea swell loud'), 5, 10), 0.5); assert.equal(levelAt(S('sea fade loud'), 10, 10), 0);
});
const TEXT = `hologram: One
sound sea quiet
sound choir C3 E3 swell   // the promise I made
scene 6s: Hello.
  sound bell C5 every 2 loud
  stand cloud
  y += 3*beat
scene 6s:
  stand orb
  kazoo = 2
  sound kazoo C4
movement hop 1s: up
  sound bell C5
  y += beat
  y += 1`;
const film = readHolo(TEXT, { colorOf, roomOf });
ok('in a film: the scene\'s, the whole film\'s, and what is not a sound is stepped over', () => {
  assert.deepEqual(film.sounds.map((s) => s.inst), ['sea', 'choir']); assert.deepEqual(film.scenes.map((s) => s.sounds.length), [1, 0]);
  assert.equal(film.odd.length, 3, film.odd.join('\n')); assert.equal(film.moves.hop.lines.length, 1, 'a movement is only a movement');
  assert.equal(readHolo('scene 5s:\n' + 'sound sea\n'.repeat(20), { colorOf }).scenes[0].sounds.length, SOUNDS_MAX);
  assert.ok(readHolo('scene 5s:\n  beat = 2\n  y += beat', { colorOf }).scenes[0].lines.length === 2, 'an old film with a value of that name is as it was');
});
ok('the motes feel it as it is struck, the same here and on the card', () => {
  assert.equal(beatAt(film.scenes[0].sounds[0], 2), 1); assert.ok(beatAt(film.scenes[0].sounds[0], 3.9) < 0.01); assert.equal(beatAt(S('sea'), 1), 0); assert.equal(beatIn(film, 1, 1, 7), 0);
  const y = (beat) => moteAt(film.scenes[0].lines, {}, { id: 3, count: 100, t: 1, seconds: 6, at: { x: 0, y: 0, z: 0, part: 0, c: [1, 1, 1] }, sense: { beat } }).y; assert.equal(y(1) - y(0), 3);
  assert.match(holoGlsl(film, film.moves), /float gBeat/); assert.match(holoGlsl(film, film.moves), /P\.y=\(P\.y\+\(3\.0\*gBeat\)\);|P\.y=.*gBeat/);
});
ok('light struck too fast to be safe is found in the rehearsal, with its sound', () => {
  const at = () => ({ x: 0, y: 0, z: 0, part: 0, c: [1, 1, 1] }), run = (every) => { const h = readHolo(`scene 6s:\n sound drum x every ${every} loud\n glow = .1 + .9*beat`, { colorOf }); return rehearse({ ...h.scenes[0], sense: (t) => ({ beat: beatIn(h, 0, t, t) }) }, {}, at, 24000, 60).still; };
  assert.equal(run(0.2), true); assert.equal(run(1), false);
});
ok('shared, it is heard as it was, and nothing between the lines goes with it', () => {
  const p = publicHolo(TEXT, { colorOf, roomOf }); assert.ok(p); assert.ok(!/promise|kazoo/.test(p.text));
  const b = readHolo(p.text, { colorOf, roomOf }); assert.deepEqual(b.sounds, film.sounds); assert.deepEqual(b.scenes.map((s) => s.sounds), film.scenes.map((s) => s.sounds));
});
ok('a finger on it is felt, here and on the card, and its rehearsal has one too', () => {
  const T = 'scene 6s:\n  stand cloud\n  k = near*exp(-len(x-nx, y-ny)^2/4)\n  x += 2*k', h = readHolo(T, { colorOf }); assert.deepEqual(h.odd, []); assert.match(holoGlsl(h, {}), /uSense\.w.*uWhere\.x/);
  const x = (sense) => moteAt(h.scenes[0].lines, {}, { id: 3, count: 100, t: 1, seconds: 6, at: { x: 1, y: 1, z: 0, part: 0, c: [1, 1, 1] }, sense }).x; assert.equal(x({ near: 1, nx: 1, ny: 1 }), 3); assert.equal(x({ near: 0, nx: 1, ny: 1 }), 1); assert.ok(x({ near: 1, nx: -8, ny: 1 }) < 1.01);
  const seen = Array.from({ length: 200 }, (_, i) => touching(i * 0.05).near); assert.ok(Math.max(...seen) === 1 && Math.min(...seen) === 0);
  assert.equal(readHolo(publicHolo(T, { colorOf, roomOf }).text, { colorOf, roomOf }).odd.length, 0);
});
ok('a value first set for some of the motes is nothing for the rest, and what reads it is kept', () => {
  const h = readHolo('scene 5s:\n  a = 3 if i > .5\n  b -= 2\n  x = a\n  y = b\n  a = 1 if i < .5', { colorOf }); assert.deepEqual(h.odd, []);
  const at = (id) => moteAt(h.scenes[0].lines, {}, { id, count: 101, t: 1, seconds: 5, at: { x: 9, y: 9, z: 0, part: 0, c: [1, 1, 1] } });
  assert.equal(at(100).x, 3); assert.equal(at(0).x, 0); assert.equal(at(0).y, -2); assert.match(holoGlsl(h, {}), /float v0=\(/);
  assert.match(readHolo('scene 5s:\n  c *= 2\n  x += 1', { colorOf }).odd.join(), /not set yet/);
});
ok('a value of its own may be called what a sense is called: it is its own, and the film still draws', () => {
  for (const w of [...SENSES, 'beat']) { const h = readHolo(`scene 5s:\n  ${w} = 2\n  ${w} += q\n  y += ${w}`, { colorOf }), g = holoGlsl(h, {}); assert.deepEqual(h.odd, [], w); assert.match(g, /float v0=2\.0;/, w); assert.ok(!/(?:uSense|uWhere|uFace|uFaceAt)\.\w=|gBeat=/.test(g), w); }
});
ok('the lesson\'s own example is read whole, with its sound', () => {
  const sys = composerSystem({ name: 'A', handle: 'a', rooms: ['deep space'] }), ex = sys.slice(sys.indexOf('hologram: The lighthouse'), sys.indexOf('WHAT MAKES ONE GOOD'));
  const h = readHolo(ex, { colorOf, roomOf }); assert.deepEqual(h.odd, []); assert.equal(h.sounds.length, 1); assert.ok(h.scenes.every((s) => s.sounds.length));
  for (const w of [...STRUCK, ...HELD, ...WEATHER]) assert.ok(sys.includes(w), w);
});
// a stand-in for the card, which counts what is begun and what is let go
function fakeAudio() {
  const live = new Set(), P = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime(v) { assert.ok(v > 0); }, setTargetAtTime() {}, cancelScheduledValues() {} });
  const node = () => new Proxy({ connect() {}, disconnect() {}, start() { live.add(this); }, stop(t) { assert.ok(Number.isFinite(t)); this.end = t; } }, { get: (o, k) => (k in o ? o[k] : typeof k === 'string' && !['onended', 'end', 'then'].includes(k) ? (o[k] = P()) : undefined), set: (o, k, v) => { o[k] = v; return true; } });
  const c = { currentTime: 0, sampleRate: 8000, destination: {}, state: 'running', live, createBuffer: (ch, len) => { const d = new Float32Array(len); return { getChannelData: () => d }; }, resume: async () => {}, suspend: async () => { c.asleep = true; } };
  for (const k of ['Gain', 'Oscillator', 'BiquadFilter', 'BufferSource', 'Convolver', 'DynamicsCompressor']) c['create' + k] = node;
  c.sounding = () => [...live].filter((x) => !(x.end <= c.currentTime)).length;
  return c;
}
ok('it plays, stops with the picture, takes up in the middle, and leaves nothing sounding', () => {
  const c = fakeAudio(), s = createHoloSound({ make: () => c }), go = (from, to, o = {}) => { for (let T = from; T < to; T += 1 / 60) { c.currentTime += 1 / 60; const k = T < 6 ? 0 : 1; s.at({ holo: film, k, t: k ? T - 6 : T, T, playing: true, talking: false, ...o }); } };
  s.at({ holo: film, k: 0, t: 0, T: 0, playing: true }); assert.equal(c.live.size, 0, 'nothing before the press');
  s.start(); go(0, 5); assert.equal(s.playing, 3); assert.ok(c.sounding() > 3);
  go(5, 5.02, { playing: false }); c.currentTime += 6; assert.equal(s.playing, 0); assert.equal(c.sounding(), 0, 'stopped');
  go(5, 7.5); assert.equal(s.playing, 2, 'the second scene has the film\'s own only'); go(1, 2); assert.equal(s.playing, 3, 'dragged back');
  s.quiet = true; c.currentTime += 6; go(2, 3); assert.equal(c.sounding(), 0); s.quiet = false; go(3, 4); assert.ok(c.sounding() > 0); s.stop(); c.currentTime += 9; assert.equal(c.sounding(), 0);
});
ok('it is made here: nothing is fetched, and no microphone is opened', () => {
  const src = readFileSync(new URL('../src/holo-sound.mjs', import.meta.url), 'utf8'); assert.ok(!/fetch|XMLHttp|new Audio\(|getUserMedia|https?:/.test(src));
  const pl = readFileSync(new URL('../src/holo-player.js', import.meta.url), 'utf8'); assert.match(pl, /take\(\); if \(heard\(loaded\.holo\)/); assert.match(pl, /talking: show\.talking/);
});
console.log(`\n${n} checks passed.`);
