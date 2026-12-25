// WHAT ITS BODY TURNS INTO BY ITSELF (src/quiet-life.mjs): at rest, at a thought, as somebody comes back.
import assert from 'node:assert/strict';
import { FIRST_QUIET, MOMENTS, createQuietLife, luck3, readQuiet } from '../src/quiet-life.mjs';
import { lasts, moteAt, readHolo, readLiving, rehearse, isSo } from '../src/holo.mjs';
import { colorOf, parseHoloAsk, stripHoloAsk, scrubTags } from '../src/tags.mjs';
import { FIRST_LIVING } from '../src/holo-moves.mjs';
let n = 0; const ok = async (name, fn) => { await fn(); n++; console.log('  ✓ ' + name); };
const read = (t, luck = [0.2, 0.5, 0.8]) => readQuiet(t, { colorOf, luck });
const ball = (id, count) => { const y = 1 - 2 * (id + 0.5) / count, a = id * 2.399963, r = Math.sqrt(1 - y * y); return { x: 5 * r * Math.cos(a), y: 5 * y, z: 5 * r * Math.sin(a), part: 0, c: [1, 1, 1] }; };
const seen = (h, t, count = 300) => Array.from({ length: count }, (_, id) => moteAt(h.scenes[0].lines, {}, { id, count, t, seconds: h.scenes[0].seconds, at: ball(id, count), sense: { near: 0, nx: 0, ny: 0 } }));

await ok('there is one for each moment before its AI has written any; all of each is read', () => {
  for (const m of MOMENTS) assert.ok(FIRST_QUIET.some((p) => p.when === m));
  for (const p of FIRST_QUIET) { const h = read(p.text); assert.deepEqual(h.odd, [], p.id); assert.equal(h.scenes.length, 1); assert.ok(!h.eased); }
});
await ok('none flashes, none leaves the picture, and each begins as the body, and all but a thought end as it', () => {
  for (const p of FIRST_QUIET) for (const luck of [[0, 0, 0], [0.5, 0.5, 0.5], [0.99, 0.99, 0.99], [0.1, 0.9, 0.4]]) {
    const h = read(p.text, luck), s = h.scenes[0]; assert.equal(rehearse(s, {}, (id) => ball(id, 24000), 24000, 60).still, false, p.id);
    for (const f of [0.2, 0.5, 0.8]) for (const m of seen(h, f * s.seconds)) assert.ok(Math.hypot(m.x, m.y) < 11, `${p.id} ${Math.hypot(m.x, m.y)}`);
    const far = (t) => Math.max(...seen(h, t).map((m, id) => { const b = ball(id, 300); return Math.hypot(m.x - b.x, m.y - b.y, m.z - b.z); }));
    assert.ok(far(0) < 0.4, `${p.id} begins ${far(0)}`); if (p.when !== 'thinking') assert.ok(far(s.seconds) < 0.4, `${p.id} ends ${far(s.seconds)}`); assert.ok(far(s.seconds / 2) > 1, p.id);
  }
});
await ok('the same piece is another each time it begins', () => {
  for (const p of FIRST_QUIET) { const t = p.when === 'return' ? 3 : 10, a = seen(read(p.text, [0.1, 0.2, 0.3]), t), b = seen(read(p.text, [0.8, 0.7, 0.9]), t); assert.ok(a.reduce((s, m, i) => s + Math.hypot(m.x - b[i].x, m.y - b[i].y, m.z - b[i].z), 0) / a.length > 0.3, p.id); }
});
await ok('no words, no sound, no other room, no eye: whatever was written', () => {
  const h = read('hologram: x\nsound sea\nscene 9s: Hello there.\n  sound bell C5\n  room dark\n  eye 0 0 9 at 0 0 0\n  around rain 1\n  x += luck'); const s = h.scenes[0];
  assert.deepEqual([s.say, s.room, s.eye, s.around, s.strikes, s.sounds, h.sounds, h.quiet], ['', null, null, [], [], [], [], true]); assert.equal(read('I would rather not.'), null);
});
await ok('luck is a word anywhere it is written, and somebody\'s own name by it stays theirs', () => {
  const at = (t, luck) => seen(readHolo(t, { colorOf, luck }), 1, 1)[0].x - ball(0, 1).x;
  assert.equal(at('scene 3s\n x += luck', [0.25, 0, 0]), 0.25); assert.equal(at('scene 3s\n x += luck'), 0.5); assert.equal(at('scene 3s\n luck = 3\n x += luck', [0.25, 0, 0]), 3);
});
await ok('a way of living can read a mood, the hour, and that they are back; a name kept from before is not lost', () => {
  const l = readLiving('y += mood; glow = hour > 20 ? .6 : 1; when back > .5: wave', { colorOf }); assert.deepEqual(l.odd, []); assert.ok(isSo(l.rules[0].cond, { back: 0.9 })); assert.deepEqual(readLiving('back = sin(t); x += back', { colorOf }).odd, []);
  assert.ok(readLiving(FIRST_LIVING, { colorOf }).rules.some((r) => isSo(r.cond, { back: 1, quiet: 0 })));
});
await ok('it is wished for in a reply, and never said', () => {
  const t = 'Let me see. <<becoming: thinking, a loom, threads crossing>>'; assert.deepEqual(parseHoloAsk(t), { become: { when: 'thinking', what: 'a loom, threads crossing' } }); assert.equal(stripHoloAsk(t).trim(), 'Let me see.'); assert.ok(!/loom/.test(scrubTags(t)));
  assert.equal(parseHoloAsk('<<becoming: always, x>>'), null);
});

// a page: a stage that keeps time, and somebody who may be there
function page({ pieces = [], seed = 1 } = {}) {
  let T = 0, s = seed; const random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const is = { free: true, still: true, thinking: false }, log = [], st = { film: null, leaving: false, held: false, t: 0, over: 0, freed: 0, get on() { return !!this.film; } }; let tick = null;
  Object.assign(st, {
    load: async (holo) => ({ holo, free() { st.freed++; } }),
    show(k, _, fn) { st.film = k; st.leaving = false; st.held = false; st.t = 0; st.over = 1; tick = fn; log.push({ at: T, title: k.holo.title, x: JSON.stringify(k.holo.scenes[0].lines) }); },
    hold(v) { st.held = v; }, leave() { st.leaving = true; },
  });
  const q = createQuietLife({ stage: st, still: () => is.still, free: () => is.free, thinking: () => is.thinking, greet: () => log.push({ at: T, greet: true }), colorOf, random, now: () => T * 1000 });
  q.learn(pieces);
  const run = async (secs) => { for (let i = 0; i < secs * 4; i++) { T += 0.25; if (st.film) { const end = lasts(st.film.holo.scenes[0]); st.t += 0.25; if (st.leaving) { st.over -= 0.25; if (st.over <= 0) { const f = st.film; st.film = null; f.free(); tick({ gone: true }); } else tick({ leaving: true, k: 0 }); } else tick({ k: 0, done: st.t >= end }); } q.tick(0.25); await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); } };
  return { q, st, is, log, run };
}
await ok('an hour beside it: something now and then, mostly plain quiet, never the same twice and never one twice running', async () => {
  const p = page(); await p.run(3600); const l = p.log; assert.ok(l.length > 24 && l.length < 60, String(l.length));
  assert.equal(new Set(l.map((e) => e.x)).size, l.length); for (let i = 1; i < l.length; i++) { assert.notEqual(l[i].title, l[i - 1].title); assert.ok(l[i].at - l[i - 1].at > 50); }
  assert.ok(l[0].at > 30); assert.ok(p.st.freed >= l.length - 1, 'what has been seen is let go');
});
await ok('it makes way at once for a word, a touch or anything else', async () => {
  const p = page(); while (!p.st.on) await p.run(1); p.is.still = false; await p.run(0.25); assert.ok(p.st.leaving); await p.run(2); assert.equal(p.st.on, false); await p.run(300); assert.equal(p.log.length, 1);
  p.is.still = true; p.is.free = false; await p.run(300); assert.equal(p.log.length, 1);
});
await ok('a short thought changes nothing; a long one has something for as long as it takes', async () => {
  const p = page(); await p.run(3); p.is.thinking = true; p.is.still = false; await p.run(1); assert.ok(!p.st.on); p.is.thinking = false; await p.run(1); p.is.thinking = true; await p.run(3); assert.equal(p.q.on, 'thinking'); await p.run(120); assert.equal(p.q.on, 'thinking'); assert.ok(p.st.held);
  p.is.thinking = false; await p.run(0.25); assert.ok(p.st.leaving && !p.st.held);
});
await ok('somebody back after ten minutes is greeted once, and one who looked away is not', async () => {
  const p = page(); assert.equal(p.q.back(60000), false); await p.run(5); assert.equal(p.log.length, 0); assert.equal(p.q.back(3600000), true); await p.run(5); assert.deepEqual(p.log.map((e) => e.greet || e.title), [true, 'it opens, and is glad']); await p.run(25); assert.equal(p.log.length, 2);
});
await ok('one of its own for a moment, and the first ones for that moment are not used any more', async () => {
  const p = page({ pieces: [{ id: 'a', when: 'rest', title: 'mine', text: 'hologram: mine\nscene 20s\n  stand body\n  x += luck*sin(t)' }, { id: 'b', when: 'nothing', text: 'x' }] }); await p.run(900); assert.ok(p.log.length > 4 && p.log.every((e) => e.title === 'mine'));
  const bad = page({ pieces: [{ id: 'a', when: 'rest', title: 'bad', text: 'nothing here' }] }); await bad.run(400); assert.equal(bad.log.length, 0);
});
await ok('something else that takes the stage is left alone', async () => {
  const p = page(); while (!p.st.on) await p.run(1); const film = { holo: { scenes: [{ seconds: 9 }] }, free() {} }; p.st.film = film; p.is.still = false; p.q.tick(0.25); assert.ok(!p.st.leaving); assert.equal(p.q.on, null);
});
await ok('luck is three numbers from 0 to 1', () => { const l = luck3(); assert.equal(l.length, 3); assert.ok(l.every((v) => v >= 0 && v < 1)); });
console.log(`\n${n} checks passed.`);
