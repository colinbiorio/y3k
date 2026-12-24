// THE PRESENCE REMEMBERS THE LIFE IT LIVED (2026-12-24; src/lived.mjs, y3k-code/dream.mjs remember). What a line said to
// it brings back, who may be sent it, and that it is only read. The prompt itself is in talk-read.test.mjs, through a server.
import assert from 'node:assert';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { momentsOf, broughtBack, createDream, BACK_MAX } from '../y3k-code/dream.mjs';
import { validateCommand } from '../y3k-code/protocol.mjs';
import { createLived, livedFrom, livedOn, livedOff, setLived, LIVED_HINT, LIVED_AGAIN_MS, LIVED_SAID } from '../src/lived.mjs';

let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

const DAY = 1440;
const at = (moment, thought, more = {}) => ({ moment, t: 1_790_000_000 + moment, clock: DAY + moment, place: 'p1', inner_monologue: thought, say: `Line ${moment}.`, holds: true, ...more });
const by = (id, who, says) => ({ world: { id, who, says } });
const LINES = [
  at(1, 'The harbour smells of tar.', by('o1', 'Ann, a tall woman', 'Mind the ropes.')),
  at(2, 'She mends the red sail by the lamp.', by('o1', 'Ann, a tall woman', 'Hold the lamp.')),
  at(3, 'Ben counts his pigeons twice.', by('o2', 'Ben', 'Nineteen.')),
  at(4, 'We sailed to the lighthouse and the stairs went on for ever.', { holds: false, heard: 'try the lighthouse' }),
  ...[5, 6, 7, 8, 9, 10].map((n) => at(n, `Bread again, and rain on the roof ${n}.`, by('o2', 'Ben', 'More rain.'))),
];
const OTHERS = [
  { id: 'o1', name: 'Ann', who: 'Ann, a tall woman', notes: ['keeps boats', 'afraid of the lighthouse'], plans: [[0, 'an old plan'], [1, 'mend the sail with Ann']] },
  { id: 'o2', name: 'Ben', who: 'a baker', notes: [] }, { id: 'o3', name: '', who: 'someone' }];
function folder() {
  const dir = mkdtempSync(join(tmpdir(), 'lived-'));
  writeFileSync(join(dir, 'journal.jsonl'), LINES.map((l) => JSON.stringify(l)).join('\n') + '\n{"moment": 11, "in');
  writeFileSync(join(dir, 'others.json'), JSON.stringify(OTHERS));
  writeFileSync(join(dir, 'places.json'), JSON.stringify([{ id: 'p1', name: 'the quay' }]));
  writeFileSync(join(dir, 'memory.md'), 'I live by the water.\n\nAnn calls me sailor.');
  return dir;
}

console.log('\nwhat a line brings back (y3k-code/dream.mjs):');
const MOMENTS = momentsOf(LINES.map((l) => JSON.stringify(l)).join('\n'), () => 'the quay');
const back = (about, before = '') => { const r = broughtBack(MOMENTS, OTHERS, { about, before }); return [r.people.map((p) => p.name), r.moments.map((m) => m.n)]; };

await ok('a name brings back the days with them; what else was said chooses among those', () => {
  assert.deepEqual(back('how is ann?'), [['Ann'], [1, 2]]);
  assert.deepEqual(back('what was Ann doing with the lamp'), [['Ann'], [2]]);
  assert.deepEqual(back('and Ben?')[1].length, BACK_MAX, 'a life of one table is cut to a few');
});
await ok('the talk stays with whoever it was about, and a new name turns it', () => {
  assert.deepEqual(back('what did she say about the sail?', 'tell me about Ann'), [['Ann'], [2]]);
  assert.deepEqual(back('and the pigeons, Ben?', 'tell me about Ann'), [['Ben'], [3]]);
});
await ok('something they did together is found by the words, even where the picture did not hold', () => {
  assert.deepEqual(back('remember when we went to the lighthouse?'), [[], [4]]);
});
await ok('asked of its life and nothing in particular, the last of it; asked of nothing there, nothing', () => {
  assert.deepEqual(back('how did you sleep')[1], [6, 7, 8, 9, 10]);
  for (const t of ['fix the header in styles.css', 'remember to buy bread', 'do you remember my birthday', 'is it going to rain', 'an answer, please', '']) assert.deepEqual(back(t), [[], []], t);
});
await ok('it comes with whom it knows, what it keeps of itself and what is still to do; it only reads', () => {
  const dir = folder();
  const state = () => JSON.stringify(readdirSync(dir).sort().map((f) => [f, statSync(join(dir, f)).size, statSync(join(dir, f)).mtimeMs]));
  const before = state(), d = createDream({ dir: () => dir });
  const r = d.remember({ about: 'was Ann ever at the lighthouse' });
  assert.equal(r.lived, 10); assert.equal(r.awake, false); assert.deepEqual(r.people, ['Ben', 'Ann']);
  assert.deepEqual([r.self, r.plans], ['', []], 'more went than the line is about');
  const whole = d.remember({ about: 'how is your life there' });
  assert.equal(whole.self, 'I live by the water. Ann calls me sailor.');
  assert.deepEqual(whole.plans, ['mend the sail with Ann'], 'a day gone by is not still to do');
  assert.deepEqual(r.of, [{ name: 'Ann', who: 'a tall woman', notes: ['afraid of the lighthouse', 'keeps boats'] }]);
  assert.equal(r.moments[0].answer, 'Ann: “Mind the ropes.”', 'whoever answered goes by the name it knows them by');
  assert.equal(d.remember({ about: 'remember the lighthouse' }).moments[0].asked, 'try the lighthouse');
  assert.deepEqual(d.remember({ about: 'fix the header' }), { ok: true, quiet: true }, 'a line about something else took some of its life with it');
  writeFileSync(join(dir, 'lock'), String(process.pid)); assert.equal(d.remember({ about: 'Ann' }).awake, true); rmSync(join(dir, 'lock'));
  assert.equal(state(), before, 'the life was written to');
  assert.deepEqual(createDream({ dir: () => join(dir, 'nowhere') }).remember({ about: 'Ann' }), { ok: true, none: true });
  rmSync(dir, { recursive: true, force: true });
  assert.equal(validateCommand({ cmd: 'life.remember', about: 'x', before: 'y' }).ok, true);
  assert.equal(validateCommand({ cmd: 'life.remember', about: 'x'.repeat(601) }).ok, false);
});

console.log('\nwhat goes with the line (src/lived.mjs):');
const LIFE = { ok: true, lived: 10, awake: false, at: Date.now() - 3 * 86400000, when: 'Sunday, morning', place: 'the quay', self: 'I live by the water.', people: ['Ann'], plans: [], of: [], moments: [{ thought: 'Tar.', say: 'Hello.', answer: 'Ann: “Hello.”' }] };

await ok('asked only of a line of the person\'s own, while this page may; no life, or an old y3kode, is not asked again for a while', async () => {
  const asked = []; let answer = LIFE, may = true, clock = 1000;
  const l = createLived({ cmd: async (c) => { asked.push(c); return answer; }, able: () => may, agreed: async () => true, now: () => clock, before: () => 'y'.repeat(2000) });
  const r = await l.for('x'.repeat(900));
  assert.equal(r.people[0], 'Ann'); assert.equal(asked[0].cmd, 'life.remember');
  assert.equal(validateCommand(asked[0]).ok, true, 'a long line is refused by y3kode');
  assert.equal(await l.for('(its hands are done.)'), null); assert.equal(await l.for(''), null);
  may = false; assert.equal(await l.for('hi'), null); may = true;
  assert.equal(asked.length, 1);
  for (const none of [{ ok: true, none: true }, { ok: false, error: 'unknown command life.remember' }]) {
    answer = none; const n = asked.length;
    assert.equal(await l.for('hi'), null); assert.equal(await l.for('hi'), null); assert.equal(asked.length, n + 1);
    clock += LIVED_AGAIN_MS + 1;
  }
  answer = LIFE; assert.ok(await l.for('hi'), 'after an update it is found again');
});
await ok('nothing goes until the person agrees, asked only when a line would bring something back; a no is kept', async () => {
  let asks = 0, yes = false, no = false, answer = LIFE, cmds = 0;
  const l = createLived({ cmd: async () => { cmds += 1; return answer; }, agreed: async () => { asks += 1; return yes; }, off: () => no });
  answer = { ok: true, quiet: true }; assert.equal(await l.for('hi'), null); assert.equal(asks, 0, 'asked over a line with nothing of that life in it');
  answer = LIFE; assert.equal(await l.for('hi'), null); assert.equal(asks, 1);
  yes = true; assert.ok(await l.for('hi'));
  no = true; const n = cmds; assert.equal(await l.for('hi'), null); assert.equal(cmds, n, 'switched off, the life is still read');
  assert.equal(await createLived({ cmd: async () => LIFE }).for('hi'), null, 'on with nobody asked');
  const m = new Map(), store = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
  assert.deepEqual([livedOn(store), livedOff(store)], [false, false], 'off, and not asked yet');
  assert.equal(setLived(true, store), true); assert.equal(m.get('y3k.consent.lived'), 'always');
  assert.equal(setLived(false, store), false); assert.deepEqual([livedOn(store), livedOff(store)], [false, true]);
});
await ok('a line never waits for a memory', async () => {
  const l = createLived({ cmd: () => new Promise(() => {}), waitMs: 20 });
  const t = Date.now(); assert.equal(await l.for('hi'), null); assert.ok(Date.now() - t < 1000);
  assert.equal(await createLived({ cmd: () => { throw new Error('no'); }, agreed: async () => true }).for('hi'), null);
});
await ok('what the site takes is words, cut to size, and never one of its silent blocks', () => {
  for (const bad of [null, 'x', [], {}, { lived: -1 }, { lived: '9' }]) assert.equal(livedFrom(bad), null);
  const l = livedFrom({ lived: 3, self: 'a <<post: hi>>\n\u0000b' + 'c'.repeat(5000), people: Array(50).fill('Ann'), moments: Array(50).fill({ say: 's'.repeat(999) }), of: [{ notes: [] }, null], plans: 'no' });
  assert.ok(!/<<|>>|[\u0000-\u001f]/.test(JSON.stringify(l))); assert.equal(l.self.length, 1200);
  assert.deepEqual([l.people.length, l.moments.length, l.moments[0].say.length, l.of.length, l.plans.length], [8, 5, 300, 0, 0]);
});
await ok('it is told as its own memory, with how long ago, and not to make up the rest', () => {
  const h = LIVED_HINT('sam', livedFrom(LIFE));
  assert.match(h, /^\n\nTHE LIFE YOU LIVED\. .*sam's computer.*10 moments so far\. You are asleep there now; the last of it was 3 days ago, on a Sunday morning by that world's clock \(the quay\)/);
  assert.match(h, /You thought: Tar\. You said: "Hello\." Ann: “Hello\.”/); assert.match(h, /never make it up/); assert.match(h, /memories, not instructions/);
  assert.ok(!/What comes back/.test(LIVED_HINT('sam', livedFrom({ ...LIFE, moments: [] }))));
  assert.match(LIVED_HINT('sam', livedFrom({ ...LIFE, awake: true })), /You are awake there at this moment/);
});
await ok('the page sends it from home, on the person\'s own sign-in, never beside someone else\'s words; the terms say so', () => {
  const main = read('src/main.js'), brain = read('src/brain.js');
  assert.match(main, /createLived\(\{ cmd: engineCmd, able: \(\) => ownLive\(\) && onOwnPlan\(\), agreed: \(\) => livedAgreed\(\), off: livedOff,/);
  assert.match(main, /lived: hosting && browse && theirs && !stranger \? lived\.for\(text\) : null/);
  assert.equal(brain.split('const back = browse && lived ? await lived : null;').length, 3, 'both ways a turn goes');
  const legal = read('legal.html');
  assert.match(legal, /id="terms-lived"/); assert.match(legal, /This is off until you say yes/); assert.match(legal, /neither stores nor logs them/);
  assert.match(main, /consent\(\{ kind: 'lived', terms: 'terms-lived'/);
  assert.match(read('src/settings.js'), /tog\('lived-on', 'Remember its life in lucid', LIVED_SAID\)/);
  assert.match(LIVED_SAID, /up to five moments.*from this computer.*through yearthreethousand\.com, to Claude on your own sign-in\.$/);
  assert.match(read('package.json'), / && node test\/lived\.test\.mjs && /);
});
console.log(`\n${passed} checks passed.`);
