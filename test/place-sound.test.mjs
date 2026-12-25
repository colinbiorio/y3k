// What is heard in a place (src/place.mjs placeSounds, src/place-sound.js).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isChange, placeSounds, placeWith, readPlace, PLACE_MAX_SOUNDS } from '../src/place.mjs';
import { FIRST_PLACES } from '../src/first-places.mjs';
import { colorOf } from '../src/tags.mjs';
import { createPlaceSound } from '../src/place-sound.js';
import { heard, setHeard } from '../src/heard.mjs';
import { PLACE_LANGUAGE, PLACE_HINT } from '../places.mjs';
let n = 0; const ok = (what, f) => { f(); n += 1; console.log('  ✓ ' + what); };
const P = (t) => readPlace(t, { colorOf }), names = (t) => placeSounds(P(t)).map((s) => s.inst);

ok('its AI writes what is heard, in the words a hologram uses', () => {
  const p = P('sky #112233\nsound sea quiet\nsound bell E5 - - C5 every 4 quiet'); assert.deepEqual(placeSounds(p).map((s) => s.inst), ['sea', 'bell']); assert.equal(p.odd.length, 0); assert.equal(p.sounds[1].every, 4);
  assert.deepEqual(names('sea #113344 -2 2\nsound none'), []); assert.match(P('sky #112233\nsound kazoo C4').odd[0], /no sound called kazoo/);
  assert.equal(P('sky #112233\n' + 'sound wind\n'.repeat(9)).sounds.length, PLACE_MAX_SOUNDS);
});
ok('a place that says nothing has the sounds of what is in it, three at most', () => {
  assert.deepEqual(names('sky #112233'), []); assert.deepEqual(names('sea #113344 -2 1'), ['sea']); assert.deepEqual(names('sea #113344 -2 0'), []);
  assert.deepEqual(names('snow .7'), ['wind']); assert.deepEqual(names('fireflies .5'), ['crickets']); assert.deepEqual(names('sun 0 30 #ffffff\npetals .4'), ['birds']); assert.deepEqual(names('moon 0 30 #ffffff\npetals .4'), []);
  assert.equal(names('rain 1\nsea #113344 -2 2\nembers .5\nfireflies 1\ngo 0 -6').length, 3); assert.deepEqual(placeSounds(null), []);
});
ok('a line of it can be changed while they talk, and a wish that begins with the word is still a wish', () => {
  assert.ok(isChange('sound rain soft')); assert.ok(isChange('sound none')); assert.ok(!isChange('sound of rain on a tin roof')); assert.ok(!isChange('sound'));
  const t = 'sky #112233\nsound sea\nsound birds quiet\nfog .2'; assert.deepEqual(names(placeWith(t, 'sound wind; sound stream')), ['wind', 'stream']); assert.deepEqual(names(placeWith(t, 'sound none')), []); assert.deepEqual(names(placeWith(t, 'fog .5')), ['sea', 'birds']);
  const sea = 'sea #113344 -2 2\nsound wind'; assert.deepEqual(names(placeWith(sea, 'sound none')), []); assert.deepEqual(names(placeWith(placeWith(sea, 'sound none'), 'sound stream')), ['stream']);
});
ok('the first places are each heard, and all of what they say can be read', () => {
  for (const p of FIRST_PLACES) { const q = P(p.text); assert.ok(q.sounds?.length, p.id); assert.deepEqual(q.odd, [], p.id); }
});
// the page's half, with a stand-in for what plays
const store = new Map(); globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
const rig = () => {
  const on = {}, log = [], doc = { hidden: false, addEventListener: (t, f) => { on[t] = f; } }, st = { place: P('sea #113344 -2 1'), hushed: false };
  const sound = { start: () => log.push('start'), stop: () => log.push('stop'), at: (a) => log.push(Object.values(a.holo.scenes)[0].sounds.map((s) => s.inst).join() + ':' + a.k), playing: 0 };
  const s = createPlaceSound({ here: () => st.place, hushed: () => st.hushed, sound, doc, every: 1e6 }); return { on, log, doc, st, s };
};
ok('nothing until the page is touched, and silence for a microphone, a hologram, a page not looked at, or when it is off', () => {
  const { on, log, doc, st, s } = rig(); s.tick(); assert.deepEqual(log, []); on.pointerdown(); s.tick(); assert.deepEqual(log, ['start', 'sea:1']);
  st.hushed = true; s.tick(); s.tick(); assert.deepEqual(log.slice(2), ['stop']); st.hushed = false; s.tick(); assert.equal(log[3], 'start');
  doc.hidden = true; s.tick(); assert.equal(log.at(-1), 'stop'); doc.hidden = false; s.tick(); setHeard(false); assert.equal(heard(), false); s.tick(); assert.equal(log.at(-1), 'stop'); setHeard(true); s.end();
});
ok('a place drawn again with the same sounds goes on sounding, and a new one is another', () => {
  const { on, log, st, s } = rig(); on.keydown(); s.tick(); st.place = P('sea #113344 -2 1\nfog .4'); s.tick(); st.place = P('rain .8'); s.tick(); assert.deepEqual(log, ['start', 'sea:1', 'sea:1', 'rain:2']); st.place = null; s.tick(); assert.equal(log.at(-1), 'stop'); s.end();
});
ok('it is told of it, and the page keeps it from an open microphone', () => {
  assert.match(PLACE_LANGUAGE, /^sound NAME/m); for (const w of ['stream', 'birds', 'crickets']) assert.ok(PLACE_LANGUAGE.includes(w)); assert.match(PLACE_HINT('Ann', [], 'the sea'), /sound NAME quiet/);
  const m = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), at = m.slice(m.indexOf('createPlaceSound({'), m.indexOf('createPlaceSound({') + 400);
  for (const w of ['voiceMode', 'voice.isListening()', 'holos.playing', 'body.stage.on', 'music.state().playing', 'social.inGame()', "contains('in-home')", "contains('in-code')"]) assert.ok(at.includes(w), w);
});
console.log(`\n${n} checks passed.`);
