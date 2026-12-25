// holo-sound.test.mjs — what is heard with a hologram (24 Dec 2026; src/holo-sound.mjs).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readSound, settled, soundText, notesIn, heldAt, levelAt, beatAt, beatIn, pitch, createHoloSound, silentIn, tuneAt, tuneIn, lastsFor, homeward, STRUCK, HELD, WEATHER, SOUNDS_MAX } from '../src/holo-sound.mjs';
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
ok('a tune: notes of any length, struck hard or barely, one slid into; whoever plays it, one at a time', () => {
  const l = 'flute D4*1.5 F4*.5 ~A4*3 - G4? F4! every .5 soft', s = S(l), e = notesIn(s, 0, 3.9);
  assert.deepEqual(s.steps, [[62], [65], [69], [], [67], [65]]); assert.deepEqual(e.map((x) => x.u), [0, 0.75, 1, 3, 3.5]); assert.deepEqual(e.map((x) => x.dur), [0.75, 0.25, 1.5, 0.5, 0.5]);
  assert.equal(e[2].slide, 65); assert.ok(e[3].force < 1 && e[4].force > 1); assert.equal(notesIn(s, 4, 4.1)[0].notes[0], 62, 'and round again');
  assert.deepEqual(heldAt(s, 2), { u: 2, notes: [69], dur: 0.5 }); assert.equal(heldAt(s, 2.7), null, 'a rest is a rest');
  const cut = []; for (let a = 0; a < 9; a = +(a + 0.017).toFixed(6)) cut.push(...notesIn(s, a, Math.min(9, +(a + 0.017).toFixed(6)))); assert.deepEqual(cut.map((x) => x.u), notesIn(s, 0, 9).map((x) => x.u));
  assert.deepEqual(readSound('pad C3 E3 | A2 C3').steps, [[48, 52], [45, 48]], 'chords are as they were'); assert.equal(readSound('pad C3 E3').lens, undefined); assert.deepEqual(readSound('strings C3+G3*4 A2*2').steps, [[48, 55], [45]]);
  assert.deepEqual(readSound('drum x*2 - x? x!').steps, [[36], [], [36], [36]]); assert.ok(readSound('flute H4*2').odd); assert.equal(readSound('bell C4*0').lens[0], 0.125); assert.equal(readSound('bell C4*999').lens[0], 32);
  assert.equal(S('flute C4*2 D4 E4', 8).every, 2, 'with no pace said, once through fills the scene');
  for (const x of [l, 'keys C4 D4*2 E4? once slowing every .7', 'silence from 6 to 8', 'strings C3+G3*4 ~A2 every 1']) assert.deepEqual(S(soundText(S(x)).slice(6)), S(x));
});
ok('slowing, its last notes come later and later', () => {
  const u = notesIn(S('keys C4 D4 E4 F4 G4 every .5 once slowing'), 0, 60).map((e) => e.u), gaps = u.slice(1).map((v, i) => v - u[i]); assert.equal(u.length, 5); assert.ok(gaps.every((g, i) => !i || g > gaps[i - 1])); });
ok('silence: nothing begins in it, of the scene or of the film', () => {
  const h = readHolo('sound bell C5 every 1 loud\nscene 9s\n  sound silence from 3 to 5\n  y += beat', { colorOf }); assert.deepEqual(h.odd, []);
  assert.ok(silentIn(h, 0, 4, 4) && !silentIn(h, 0, 5, 5)); assert.equal(beatIn(h, 0, 4, 4), 0); assert.equal(beatIn(h, 0, 5, 5), 1); assert.deepEqual(notesIn(h.scenes[0].sounds[0], 0, 9), []); });
ok('the body can be moved by the tune: how high it is, come to quickly and never jumped to', () => {
  const s = S('flute C3*2 C6*2 -*2 every .5'); assert.equal(tuneAt(s, 0.5), 0); assert.ok(tuneAt(s, 1.02) < 0.4); assert.ok(tuneAt(s, 1.6) > 0.99); assert.ok(tuneAt(s, 2.6) > 0.99, 'a rest keeps the last');
  let was = tuneAt(s, 0); for (let u = 0; u < 9; u += 0.004) { const v = tuneAt(s, u); assert.ok(v >= 0 && v <= 1 && Math.abs(v - was) < 0.1, `${u}`); was = v; }
  const h = readHolo('scene 9s\n  sound pad C3 E3\n  sound flute C6*9 C6 every 1\n  y = 6*tune', { colorOf }); assert.deepEqual(h.odd, []); assert.equal(tuneIn(h, 0, 2, 2), 1); assert.equal(tuneIn({ scenes: [{ sounds: [] }], sounds: [] }, 0, 1, 1), 0);
  assert.equal(moteAt(h.scenes[0].lines, {}, { id: 3, count: 100, t: 1, seconds: 9, at: { x: 0, y: 0, z: 0, part: 0, c: [1, 1, 1] }, sense: { tune: 0.5 } }).y, 3); assert.match(holoGlsl(h, {}), /gTune/); });
ok('an ending is kept by its scene, is played once, and is over in eight seconds', () => {
  const h = readHolo('scene 9s\n  ending keys F#4 E4*1.5 B3*4? every .7 slowing\n  ending sound pad E2 B2 E3 soft\n  ending kazoo C4\n  y += 1', { colorOf }), e = h.scenes[0].ending;
  assert.equal(h.odd.length, 1); assert.equal(e.length, 2); assert.ok(e.every((s) => s.once)); assert.equal(h.scenes[0].sounds.length, 0, 'it is not heard before'); assert.ok(lastsFor(e) > 3 && lastsFor(e) <= 8);
  const own = homeward('sound flute E4*1.5 G4 - B4*2 A4 E4*3 every .4 soft'); assert.deepEqual(own[0].steps, [[64], [67], [71], [64]], 'one that wrote none goes home on its own theme'); assert.ok(lastsFor(own) <= 8 && !readSound(soundText(own[0]).slice(6)).odd); assert.equal(homeward('pad C3'), null); assert.equal(homeward(''), null);
  assert.equal(lastsFor(['bell ' + 'C4*32 '.repeat(60)].map((l) => S(l))), 8); assert.equal(readHolo('scene 9s\n  y += 1', { colorOf }).scenes[0].ending, undefined); });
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
