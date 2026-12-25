// A PERFORMANCE IS FOR EVERYBODY (25 December 2026): it cannot flash at anyone, whatever is written; somebody who asked for
// less motion is shown pictures; somebody who cannot see it is told it; and somebody who cannot hear it sees its music.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SQUARES_N, createFlashWatch, createTurns } from '../src/flash-watch.mjs';
import { flashes, publicHolo, readHolo, rehearse, shaken } from '../src/holo.mjs';
import { standFor } from '../src/holo-work.mjs';
import { levelsIn, readSound } from '../src/holo-sound.mjs';
import { createSong } from '../src/song.mjs';
import { createTold, musicWords } from '../src/holo-told.mjs';
import { colorOf } from '../src/tags.mjs';
import { composerSystem } from '../holograms.mjs';
import { flowSystem } from '../flow.mjs';

const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), read = (t) => readHolo(t, { colorOf, roomOf: () => null });
let passed = 0; const ok = (name, fn) => { fn(); passed += 1; console.log('  ✓ ' + name); };
const scene = (lines, seconds = 10) => read(`scene ${seconds}s:\n  stand orb\n  ${lines}`).scenes[0];
const look = (s) => { const at = standFor(s, 24000), o = [0, 0, 0, 0]; return rehearse(s, {}, (id) => { at.put(id, o); return { x: o[0], y: o[1], z: o[2], part: 0, c: [0.86, 0.9, 1] }; }, 24000); };

ok('before it is seen: light that flashes is held still at any speed, and what breathes is left alone', () => {
  for (const hz of [4, 5, 7, 10, 15, 20, 30, 40]) assert.equal(look(scene(`glow = .5 + .5*sin(t*${(hz * Math.PI * 2).toFixed(3)})`)).still, true, `${hz} a second`);
  for (const hz of [0.2, 0.5, 1]) assert.equal(look(scene(`glow = .5 + .5*sin(t*${(hz * Math.PI * 2).toFixed(3)})`)).still, false, `${hz} a second`);
  assert.equal(look(scene('red = .5 + .5*sin(t*31.4); green = 0; blue = 0; glow = .4')).still, true, 'deep red is worse than any other');
  assert.ok(flashes([0, 0.08, 0, 0.08, 0, 0.08, 0, 0.08, 0], 0.1, 0.07) > 3); assert.equal(flashes([0, 0.08, 0, 0.08, 0, 0.08, 0, 0.08, 0], 0.1), 0);
});
ok('an eye that shakes or leaps back and forth is kept where it is; one that turns, or cuts now and then, is not', () => {
  for (const e of ['20*sin(t*31.4), 0, 20', '0, 0, 30 + 20*sin(t*31.4)', 'floor(t*6)%2*30 - 15, 0, 25']) assert.equal(look(scene(`eye ${e} at 0, 0, 0`)).steady, true, e);
  for (const e of ['25*sin(t*.5), 6, 25*cos(t*.5)', 't < 5 ? 20 : -20, 0, 20', '0, sin(t), 24']) assert.equal(shaken(scene(`eye ${e} at 0, 0, 0`)), false, e);
  assert.match(src('src/holo-stage.js'), /if \(r\.steady\) s\.steady = true;/); assert.match(src('src/holo-stage.js'), /s\.steady \? s\.seconds \* 0\.6/);
});
const picture = (fn) => { const p = new Float32Array(SQUARES_N * 4); for (let i = 0; i < SQUARES_N; i++) { const [l, r = 0] = [].concat(fn(i)); p[i * 4] = l; p[i * 4 + 1] = r; } return p; };
const watched = (fn, seconds = 4, w = createFlashWatch()) => { let at = null; for (let t = 0; t < seconds; t += 1 / 60) if (w.feed(picture((i) => fn(i, t)), t) && at === null) at = t; return { w, at }; };
ok('the last word: a picture that flashes is slowed before its fourth flash, whatever makes it', () => {
  const some = (i) => i % 8 < 2 && i < 16;      // four squares of forty-eight
  for (const hz of [4, 6, 10, 20]) { const { at } = watched((i, t) => (some(i) && Math.sin(t * hz * Math.PI * 2) > 0 ? 0.6 : 0)); assert.ok(at !== null && at <= 3 / hz + 0.1, `${hz}: ${at}`); }
  assert.ok(watched((i, t) => (Math.floor(t * 10) % 2 === (i % 2) ? 0.5 : 0)).at !== null, 'light that only leaps from place to place');
  assert.ok(watched((i, t) => [0.05, some(i) && Math.sin(t * 31) > 0 ? 0.1 : 0]).at !== null, 'a little deep red');
  assert.equal(watched((i, t) => (some(i) ? 0.4 + 0.3 * Math.sin(t * 6) : 0), 12).at, null, 'a slow pulse'); assert.equal(watched((i, t) => (i === 5 && Math.sin(t * 60) > 0 ? 1 : 0)).at, null, 'one small spark');
  assert.equal(watched((i, t) => 1.2 + 0.1 * Math.sin(t * 40)).at, null, 'a shimmer too small to be a flash');
});
ok('and it goes on being slowed until it has been even for a while; another film begins afresh', () => {
  const { w } = watched((i, t) => (Math.sin(t * 40) > 0 ? 1 : 0)); assert.ok(w.on); let t = 4, off = null; for (; t < 12 && off === null; t += 1 / 60) if (!w.feed(picture(() => 0.5), t)) off = t;
  assert.ok(off > 6 && off < 8.5, String(off)); w.off(); assert.equal(w.on, false);
  const n = createTurns(); let most = 0; for (let k = 0; k < 60; k++) most = Math.max(most, n(k % 2 ? 1 : 0, k / 60)); assert.ok(most > 20);
});
ok('slowed, five flashes a second of full light are less than a tenth: what the card does, worked out here', () => {
  assert.match(src('src/holo-guard.js'), /SLOW_S = 1;/); let v = 0.5, lo = 1, hi = 0; for (let k = 0; k < 600; k++) { v += ((Math.floor(k / 6) % 2) - v) * (1 - Math.exp(-1 / 60)); if (k > 300) { lo = Math.min(lo, v); hi = Math.max(hi, v); } } assert.ok(hi - lo < 0.1, String(hi - lo));
  const s = src('src/holo-stage.js'); assert.match(s, /draw\(w\.p\); guarded\(dt\);/, 'every picture of a film goes through it'); assert.match(s, /Promise\.all\(\[build\(p\.scene, into\(\)\), guard\(\)\.warm\(\)\]\)/, 'and no film begins before it is ready');
  assert.match(src('src/holo-guard.js'), /clientWaitSync\(o\.sync, 0, 0\)/, 'nothing waits for the card');
});
const code = src('src/holo-stage.js'), pictureAt = new Function(`const PICTURE_S = ${/PICTURE_S = ([\d.]+)/.exec(code)[1]}, CREEP = ${/CREEP = ([\d.]+)/.exec(code)[1]}; ${/export (function pictureAt[\s\S]+?\n\})/.exec(code)[1]}; return pictureAt;`)();
ok('for less motion a scene is one picture, or two or three, all but still, and none of them outside it', () => {
  for (const s of [1.5, 5, 9, 14, 30]) { let last = null; const seen = new Set(); for (let t = 0; t < s + 3; t += 0.1) { const p = pictureAt(s, t); assert.ok(p.t >= 0 && p.t <= s * 1.01, `${s} ${t} ${p.t}`); if (last && last.i === p.i) assert.ok(p.t - last.t <= 0.0051); seen.add(p.i); last = p; } assert.equal(seen.size, Math.max(1, Math.round(s / 6.5))); }
  assert.match(code, /uCalm > 0\.5\) \{      \/\/ a dissolve/); assert.match(src('src/body.js'), /uGuideStill > 0\.5\) \{ lit = abs\(2\.0 \* gW - 1\.0\); gW = step\(0\.5, gW\); \}/, 'nor does its body fly over to it');
});
const S = (l) => ({ ...readSound(l), every: readSound(l).every ?? 0 });
ok('its music in words', () => {
  assert.equal(musicWords([S('flute D4*2 F4 A4*3 every .5'), S('strings A3 C4 soft'), S('sea quiet')]), 'a slow tune on a flute, strings, the quiet sea');
  assert.equal(musicWords([S('silence from 1 to 2')]), ''); assert.equal(musicWords(null), ''); assert.match(musicWords([S('pad C3 E3 fade')]), /long soft chords, dying away/);
});
ok('its music as something to see: high notes high, nothing in a silence, and never faster than three swells a second', () => {
  const film = read('scene 12s:\n  sound flute C3*2 C6*2 every 1 loud\n  sound silence from 8 to 12'), at = (t) => [...levelsIn(film, 0, t, t)], top = (l) => l.indexOf(Math.max(...l));
  assert.ok(top(at(1)) < top(at(3)) - 6); assert.ok(Math.max(...at(1)) > 0.6); assert.equal(Math.max(...at(9)), 0);
  const drum = read('scene 12s:\n  sound drum x every .1 loud'), song = createSong(), low = []; for (let k = 0; k < 300; k++) { song.feed(null, 1, 1 / 60, levelsIn(drum, 0, k / 60, k / 60)); low.push(song.bands[1]); } assert.ok(flashes(low, 1 / 60) <= 3, String(flashes(low, 1 / 60)));
  assert.match(code, /if \(uScore > 0\.0 && uR\.z < 0\.16\)/); assert.match(code, /film\?\.holo\.again \|\| !film\?\.holo\.flows \? null : hears\(\)/, 'nothing a microphone hears is in a film or in one seen again');
});
ok('what is seen: written with each scene, shared only with the words they say yes to, and asked for', () => {
  const t = 'hologram: x\nscene 5s: Come in.\n  seen: a door opens in the dark\n  x += 1', h = read(t); assert.equal(h.scenes[0].seen, 'a door opens in the dark'); assert.deepEqual(h.odd, []); assert.equal(h.scenes[0].say, 'Come in.');
  const p = publicHolo(t, { colorOf, roomOf: () => null }); assert.deepEqual(p.words, ['Come in.', 'a door opens in the dark']); assert.equal(read(p.text).scenes[0].seen, 'a door opens in the dark');
  assert.equal(read('scene 4s\n  seen = t\n  x += seen').scenes[0].lines.length, 2, 'a value of that name is still a value');
  assert.match(composerSystem({ name: 'A', handle: 'a', host: 'b', rooms: [] }), /The seen line is said to somebody who cannot/); assert.doesNotMatch(src('flow.mjs'), /Nobody hears those words/); assert.equal(typeof flowSystem, 'function');
});
{ // the captions: said as each scene begins, not faster than can be said, both of two, and written only when asked
  const el = () => ({ kids: [], attrs: {}, on: {}, set textContent(v) { this.text = v; this.kids = []; }, get textContent() { return (this.text || '') + this.kids.map((k) => k.textContent).join(''); }, append(...k) { this.kids.push(...k); }, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener(k, f) { this.on[k] = f; } });
  const store = {}; globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
  const box = el(), told = createTold({ doc: { createElement: el } }), btn = told.into(box), [said, line] = box.kids, wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
  assert.equal(said.attrs['aria-live'], 'polite'); assert.equal(line.attrs['aria-hidden'], 'true'); assert.equal(btn.attrs['aria-pressed'], 'false');
  told.scene({ seen: 'a loom weaving me into cloth', sounds: [S('hum')] }); await wait(90); assert.equal(said.textContent, 'A loom weaving me into cloth. Music: a low hum.'); assert.equal(line.hidden, true);
  told.scene({ seen: 'moths', sounds: [S('hum')] }); told.scene({ seen: 'a net', who: 'Khonsu' }); await wait(90); assert.match(said.textContent, /loom/, 'it lets the last one be finished');
  btn.on.click(); assert.equal(told.on, true); assert.equal(line.hidden, false); assert.match(line.textContent, /Moths\. ♪ a low hum.*Khonsu: A net\./); assert.equal(store['y3k.holo.captions'], '1');
  told.clear(); assert.equal(line.hidden, true); assert.equal(said.textContent, ''); passed += 1; console.log('  ✓ captions, spoken and written');
}
console.log(`\n${passed} passed\n`);
