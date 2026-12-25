// The first minute with no mind in it (src/first.mjs): what it says, in what order, and that it never passes for a mind.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LINES, FIRST_FILM, LOOK_MS, NAMED_MS, createFirst, nameFrom } from '../src/first.mjs';
import { INVITATION } from '../src/arrive.mjs';
import { readHolo } from '../src/holo.mjs';
import { colorOf, roomOf } from '../src/tags.mjs';
import { OFFERS, becomes } from '../src/wardrobe.mjs';

const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
let passed = 0; const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ok  ' + name); };
const tick = () => new Promise((r) => setTimeout(r, 0));

function rig({ named = true, film = true, plays = true, keeps = true, mind = false } = {}) {
  const log = [], s = { mind, timers: [] }; let i = 0;
  const m = createFirst({
    card: { show: (line, button, step) => log.push(['show', step, line, button]), hide: () => log.push(['hide']) },
    offer: () => OFFERS[i], thing: () => { log.push(['thing', OFFERS[i]]); i += 1; m.became(); },
    name: async (n) => { log.push(['name', n]); return keeps; }, film: async (f) => { log.push(['film', f.id]); return plays; },
    mind: () => s.mind, can: { name: () => named, film: () => film }, over: () => log.push(['over']),
    later: (go, ms) => { const t = { go, ms }; s.timers.push(t); return t; }, drop: (t) => { s.timers = s.timers.filter((x) => x !== t); },
  });
  const pass = (ms) => { const due = s.timers.filter((t) => t.ms <= ms); s.timers = s.timers.filter((t) => t.ms > ms); due.forEach((t) => t.go()); };
  return { m, log, s, pass, steps: () => log.filter((l) => l[0] === 'show' && l[2] !== null).map((l) => l[1]) };
}

await ok('nothing in it passes for a mind: it is spoken about, never as; it says there is none, and that the film was written ahead', () => {
  for (const line of [...Object.values(LINES), INVITATION.line, FIRST_FILM.by, FIRST_FILM.title]) assert.ok(!/\b(?:I|I'm|I'll|me|my|mine|myself)\b/.test(line), line);
  for (const k of ['thing', 'guest']) assert.match(LINES[k], /no mind yet, so it can't talk/);
  assert.match(LINES.film, /written ahead of time/); assert.equal(FIRST_FILM.by, 'written ahead'); assert.equal(INVITATION.line, LINES.guest);
  for (const o of OFFERS) assert.ok(!/\b(?:I|me|my)\b/.test(becomes(o).line), o);
});
await ok('the film is whole, short and silent: no words to be read out in a voice', () => {
  const h = readHolo(FIRST_FILM.text, { colorOf, roomOf });
  assert.equal(h.scenes.length, 3); assert.deepEqual(h.odd, []); assert.ok(h.seconds <= 30); assert.ok(h.scenes.every((s) => !s.say));
});
await ok('two things, a name, the film, then the card for a mind', async () => {
  const r = rig(); assert.ok(r.m.begin()); assert.ok(!r.m.begin(), 'once at a time');
  r.m.press(); r.m.became(); r.pass(LOOK_MS); assert.deepEqual(r.steps(), ['thing', 'name']);
  assert.ok(!r.m.typed('a horse'), 'a thing is a thing still'); assert.ok(r.m.typed('Juniper')); await tick();
  r.pass(NAMED_MS); assert.deepEqual(r.steps(), ['thing', 'name', 'film']); assert.deepEqual(r.log.filter((l) => l[0] === 'name'), [['name', 'Juniper']]);
  r.m.press(); await tick(); assert.ok(!r.log.some((l) => l[0] === 'over')); r.m.filmOver(); assert.equal(r.log.at(-1)[0], 'over'); assert.ok(!r.m.on);
  r.m.filmOver(); assert.equal(r.log.filter((l) => l[0] === 'over').length, 1, 'another film ending later is not this one');
});
await ok('a guest has nothing to name; where no film can be drawn, or one will not play, it goes on to the end', async () => {
  const g = rig({ named: false }); g.m.begin({ guest: true }); assert.equal(g.log[0][2], LINES.guest); g.m.became(); g.m.became(); g.pass(LOOK_MS); assert.deepEqual(g.steps(), ['thing', 'film']);
  const n = rig({ named: false, film: false }); n.m.begin(); n.m.became(); n.m.became(); n.pass(LOOK_MS); assert.equal(n.log.at(-1)[0], 'over');
  const f = rig({ named: false, plays: false }); f.m.begin(); f.m.became(); f.m.became(); f.pass(LOOK_MS); f.m.press(); await tick(); assert.equal(f.log.at(-1)[0], 'over');
});
await ok('skip goes to the card for a mind; leaving goes nowhere; a mind that comes meanwhile ends it without a word', () => {
  const a = rig(); a.m.begin(); a.m.skip(); assert.deepEqual(a.log.slice(-2).map((l) => l[0]), ['hide', 'over']);
  const b = rig(); b.m.begin(); b.m.became(); b.m.became(); b.m.stop(); b.pass(1e6); assert.equal(b.log.at(-1)[0], 'hide');
  const c = rig(); c.m.begin(); c.m.became(); c.m.became(); c.s.mind = true; c.pass(LOOK_MS); assert.equal(c.log.at(-1)[0], 'hide'); assert.ok(!c.m.on);
  assert.ok(!rig({ mind: true }).m.begin(), 'nobody with a mind is shown it');
});
await ok('a name refused leaves the step where it is; what is a name and what is not', async () => {
  const r = rig({ keeps: false }); r.m.begin(); r.m.became(); r.m.became(); r.pass(LOOK_MS); assert.ok(r.m.typed('Nova')); await tick(); assert.equal(r.m.step, 'name'); assert.equal(r.s.timers.length, 0);
  assert.equal(nameFrom('your name is Little Bear'), 'Little Bear'); assert.equal(nameFrom('Little Bear'), 'Little Bear');
  for (const t of ['', 'a whale', 'the moon', 'what is this?', 'hello', '/name Nova', 'one two three four', 'no thanks']) assert.equal(nameFrom(t), null, t);
});
await ok('the page: an account sees it once, only with nothing to think with; the player puts the film away when it ends', () => {
  const m = read('src/main.js');
  assert.match(m, /if \(!canLive\(\) && nothingChosen\(\) && !firstOn\(\) && \(wakeFlow\.unfinished\(\) \|\| !firstMinute\(\)\)\) showWake\(\);/);
  assert.match(m, /mind: \(\) => canLive\(\) \|\| !nothingChosen\(\) \|\| firstOn\(\),/); assert.match(m, /if \(!account \|\| first\.on \|\| !b\.contains\('in-home'\)/);
  assert.match(read('src/holo-player.js'), /if \(visit\?\.once\) \{ away\(\); return; \}/);
  assert.ok(!/fetch\(/.test(read('src/first.mjs')));
  assert.match(read('package.json'), / && node test\/first\.test\.mjs(?: && |")/);
});
await ok('a phone: the line being typed has the row, a mark that is on stays, and the wake card keeps its button', () => {
  const css = read('styles.css');
  assert.match(css, /body:not\(\.chat-typing\) \.chat-menu:has\(\.chat-input:not\(:placeholder-shown\)\) > \.chat-btn:not\(\.active\) \{ display: none; \}/);
  assert.match(css, /@media \(max-width: 420px\) \{ \.wake-card \.invite-actions \{ flex-wrap: wrap;/);
  assert.match(read('src/main.js'), /if \(el\.value && el\.scrollHeight > 44\) el\.classList\.add\('two'\);/);
});
console.log(`\n${passed} checks passed.`);
