// Whether it may cut in on somebody (src/mayi.mjs): when its mind is asked, what comes of the answer, and what the page does.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMayI, mayAsk, overThem, MAY_I, breaksIn, setBreaksIn, decided, FIRST_MS, GAP_MS, BREATH_MS, MOST } from '../src/mayi.mjs';
import { createCutIn } from '../src/cutin.mjs';
import { createHearing } from '../src/address.mjs';
let n = 0; const ok = async (name, fn) => { await fn(); n++; console.log('  ✓ ' + name); };
const tick = () => new Promise((r) => setImmediate(r)), W = (k, w = 'word') => Array.from({ length: k }, (_, i) => w + i).join(' ');
function rig(answer = async () => '') {
  const r = { t: 1000, asked: [], cuts: [], due: null, may: true };
  r.m = createMayI({ now: () => r.t, wait: (fn, ms) => { assert.equal(ms, BREATH_MS); r.due = fn; return 1; }, clear: () => { r.due = null; }, may: () => r.may, ask: (l) => { r.asked.push(l); return answer(l); }, cut: (l, w) => r.cuts.push([l, w]) });
  r.breath = async () => { const f = r.due; r.due = null; f?.(); await tick(); };
  return r;
}
console.log('when its mind is asked:');
await ok('only of a line that has gone on, at a breath, and a few times at most', async () => {
  const r = rig(); r.m.part('hello there'); await r.breath(); r.m.part(W(20)); await r.breath(); assert.equal(r.asked.length, 0, 'too soon');
  r.t += FIRST_MS; r.m.part(W(21)); r.m.part(W(22)); await r.breath(); assert.deepEqual(r.asked, [W(22)]);
  r.t += 1000; r.m.part(W(60)); await r.breath(); assert.equal(r.asked.length, 1, 'again at once');
  for (let i = 1; i < 9; i++) { r.t += GAP_MS; r.m.part(W(60 + 20 * i)); await r.breath(); } assert.equal(r.asked.length, MOST); assert.equal(r.cuts.length, 0);
  r.m.end(); r.may = false; r.m.part('a'); r.t += 60000; r.m.part(W(40)); await r.breath(); assert.equal(r.asked.length, MOST);
});
await ok('it cuts in on what they have said by then; a line that ended meanwhile has its own answer', async () => {
  let give; const r = rig(() => new Promise((d) => { give = d; })); const start = async () => { r.m.part('so'); r.t += FIRST_MS; r.m.part(W(15)); await r.breath(); };
  await start(); r.m.part(W(18)); give('Terminal two, not five.'); await tick(); assert.deepEqual(r.cuts, [[W(18), 'Terminal two, not five.']]);
  await start(); r.m.end(); give('Late.'); await tick(); assert.equal(r.cuts.length, 1);
  const bad = rig(async () => { throw new Error('no'); }); bad.m.part('so'); bad.t += FIRST_MS; bad.m.part(W(15)); await bad.breath(); assert.equal(bad.cuts.length, 0);
});
console.log('\nwhat it is asked, and what is taken from the answer:');
await ok('WAIT, anything unclear, or CUT with no words is waiting; tags and markup never reach its voice', () => {
  for (const t of ['WAIT', '', null, 'I would cut in', 'WAIT. CUT: no', 'CUT', 'CUT:', 'cutting it']) assert.equal(overThem(t), '', String(t));
  assert.equal(overThem('CUT: Stop, that is bleach.'), 'Stop, that is bleach.'); assert.equal(overThem('**CUT**: "Terminal two."\nmore'), 'Terminal two.');
  assert.equal(overThem('CUT: [calm] No <<remember: x>> ~flare 9~ work.'), 'No work.'); assert.ok(overThem('CUT: ' + W(200)).length <= 260);
  const q = mayAsk({ said: 'one two three four five six <<x>>', recent: [{ role: 'user', content: 'stop me' }, { role: 'system', content: 'x' }] }); assert.match(q, /THEM: stop me\n\nWHAT THEY/); assert.ok(!/<<|system/.test(q)); assert.equal(mayAsk({ said: 'hi' }), null); assert.equal(mayAsk(null), null);
  assert.match(MAY_I('Orion', 'wren', 'allergic to penicillin'), /WHAT YOU CARRY[^]*allergic to penicillin/); assert.ok(!/WHAT YOU CARRY/.test(MAY_I('Orion', 'wren')));
});
await ok('on for their own plan, off for a key, and then as they chose', () => {
  const m = {}; globalThis.localStorage = { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; assert.equal(breaksIn(true), true); assert.equal(breaksIn(false), false); setBreaksIn(false); assert.equal(breaksIn(true), false); setBreaksIn(true); assert.equal(breaksIn(false), true); delete globalThis.localStorage;
});
await ok('looking at a line that is not over settles nothing', () => { const h = createHearing({ name: () => 'Orion' }); h.open(); assert.equal(h.peek('Orion so I was saying'), true); assert.equal(typeof h.peek('Sarah can you get the door please'), 'boolean'); assert.equal(h.tell('x'), null); });
console.log('\nwhile it says its sentence:');
await ok('their voice does not stop it, "stop" does, and what they went on saying is answered after', () => {
  const log = []; let ear; const c = createCutIn({ listen: (e) => { ear = e; return { stop() {} }; }, forIt: (l) => !/Sarah/.test(l) });
  c.begin({ firm: true, saying: () => 'Terminal two, not five.', aloud: () => true, hold: () => log.push('hold'), carry() {}, cut: (l) => log.push('cut ' + l), later: (l) => log.push('later ' + l) });
  for (let i = 0; i < 60; i++) ear.onLevel(i < 40 ? -40 : -5); ear.onPart('and I packed the blue one'); assert.deepEqual(log, []); ear.onLine('and I packed the blue one'); ear.onLine('Sarah where is it'); assert.deepEqual(log.splice(0), ['later and I packed the blue one']);
  ear.onPart('stop'); assert.deepEqual(log.splice(0), ['hold']); ear.onLine('stop'); assert.deepEqual(log, ['cut ']);
});
await ok('the page asks only at home, off the air, where it can hear them go on', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), at = main.indexOf('const mayCut = createMayI({'), part = main.slice(at, main.indexOf('\n});\n', at));
  for (const need of ['!busy', '!dictation', 'canCutIn()', "room?.mode === 'host'", '!social.isHosting()', 'breaksIn(', 'hearing.peek(line)']) assert.ok(part.includes(need), need);
});
await ok('the answer is taken as it is written: WAIT at once, a sentence once it is whole, never half of one', () => {
  for (const t of ['', 'WA', 'CUT', 'CUT: Terminal two,', 'CUT: Terminal two, not five.', 'CUT: No! ', 'maybe. I would wait here now. ']) assert.equal(decided(t), undefined, t);
  assert.equal(decided('WAIT'), ''); assert.equal(decided('CUT: Terminal two, not five. '), 'Terminal two, not five.'); assert.equal(decided('CUT: Stop. Do not mix them, it makes gas. And'), 'Stop. Do not mix them, it makes gas.');
});
console.log(`\n${n} checks passed`);
