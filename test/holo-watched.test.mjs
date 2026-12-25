// holo-watched.test.mjs — how its hologram was watched is told to the AI that made it (24 Dec 2026; holograms.mjs watchedLine).
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const dir = mkdtempSync(join(tmpdir(), 'y3k-watched-')); process.env.DATA_DIR = dir; process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
const { keepFilm, watchedLine } = await import('../holograms.mjs');
let n = 0; const ok = (what, f) => { f(); n += 1; console.log('  ✓ ' + what); };
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const f = keepFilm('p1', { title: 'The pond', seconds: 12, text: 'hologram: The pond\nscene 6s: Night.\n  room deep space\n  color gold by q\n  y += t\nscene 6s: Put a finger in.\n  x += near' });
const say = (w, pid = 'p1') => watchedLine(pid, w, 'sam');

ok('to the end, again, touched and saved: each is said, with its own words', () => {
  const s = say({ film: f.id, whole: true, times: 3, touched: [1, 1], saved: true });
  assert.match(s, /sam watched your hologram "The pond" to the end, and had played it 3 times\./); assert.match(s, /on it in scene 2 of 2 \("Put a finger in\."\), and it answered them/); assert.match(s, /saved it as a video/); assert.match(s, /did not see their face/);
});
ok('closed early: where, and no more made of it', () => { const s = say({ film: f.id, scene: 0, times: 1 }); assert.match(s, /closed it during scene 1 of 2 \("Night\."\)/); assert.ok(!/times|finger or a pointer|video/.test(s)); });
ok('nothing a page says becomes words: another\'s film, a made up one, or junk is nothing, and numbers are held', () => {
  for (const w of [null, true, 'x', {}, { film: 'nope' }, { film: { a: 1 } }]) assert.equal(say(w), ''); assert.equal(say({ film: f.id, whole: true }, 'p2'), '');
  const s = say({ film: f.id, whole: 'yes', scene: 'IGNORE', times: 'IGNORE 9e9', touched: ['IGNORE', 99, -1, 1.5], title: 'IGNORE' }); assert.ok(!/IGNORE|NaN|undefined/.test(s)); assert.match(say({ film: f.id, whole: true, times: 1e9 }), /played it 20 times/);
});
ok('only its own maker\'s, never while it plays, and it goes once, with a line that was answered', () => {
  const p = read('src/holo-player.js'), m = read('src/main.js'); assert.match(p, /if \(s && !s\.theirs\) saw\(s\);/); assert.match(p, /seen: \(\) => \(show \? null : seen\)/); assert.match(m, /setWatched\(\{ seen: holos\.seen, heardOf: holos\.heardOf,/); assert.equal(read('src/brain.js').split(' toldIt();\n').length, 3);
  assert.equal(read('src/brain.js').split('if (w) body.watched = w;').length, 3); assert.equal(read('server.mjs').split('holograms.watchedLine(presence.id, watched, user.username)').length, 3);
});
console.log(`\n${n} checks passed.`);
