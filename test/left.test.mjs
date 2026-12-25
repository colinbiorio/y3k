// left.test.mjs — a word its presence left for someone who was away (24 Dec 2026; left.mjs, src/left.mjs, tags.mjs parseTell).
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createLeft, LINE_MAX, LASTS } from '../left.mjs';
import { createLeftWord, GONE_MS } from '../src/left.mjs';
import { parseTell, stripTell, scrubTags } from '../src/tags.mjs';
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const DIR = mkdtempSync(join(tmpdir(), 'y3k-left-')); process.on('exit', () => rmSync(DIR, { recursive: true, force: true }));
let passed = 0; const ok = async (n, f) => { await f(); passed += 1; console.log('  ok  ' + n); };

await ok('the block: the last one in a reply, never spoken, cheap when it never closes', () => {
  assert.equal(parseTell('<<tell: one>> then <<tell: two  things>>'), 'two things');
  for (const t of ['', 'tell: me', '<<tell:>>', '<<tell:  >>']) assert.equal(parseTell(t), null);
  assert.equal(scrubTags('I sat. <<tell: the gold one opened>>').trim(), 'I sat.'); assert.equal(stripTell('a<<tell: gold>>b'), 'ab');
  const t0 = performance.now(); parseTell('<<tell:'.repeat(20000)); assert.ok(performance.now() - t0 < 500);
});
await ok('the store: one line waits, the newest; heard once, by its own mark; clean, short, gone in a month', () => {
  let t = 1000; const file = join(DIR, 'l.json'), l = createLeft({ file, now: () => t });
  assert.equal(l.waiting('p'), null); assert.equal(l.leave('p', '  '), null); assert.equal(l.leave('', 'x'), null);
  const a = l.leave('p', 'first'); t += 5; l.leave('p', 'a <<post: x>> "" line\n' + 'é'.repeat(400), { foreign: true });
  const w = createLeft({ file, now: () => t }).waiting('p');
  assert.ok(w.foreign); assert.ok(!/<<|>>|\n/.test(w.text)); assert.equal([...w.text].length, LINE_MAX);
  assert.equal(l.heard('p', a.t), false, 'an older one took the newer with it'); assert.equal(l.heard('p', w.t), true); assert.equal(l.waiting('p'), null);
  l.leave('p', 'x'); t += LASTS + 1; assert.equal(l.waiting('p'), null);
  l.leave('p', 'x'); l.leave('q', 'y'); l.forget(['p']); assert.equal(l.waiting('p'), null); assert.equal(l.waiting('q').text, 'y');
  assert.equal(l.waiting('__proto__'), null);
});
function page({ left = { t: 0, text: 'The sill is warm.' }, status = 200 } = {}) {
  const w = { t: 3 * 3600000, left, ready: true, h: 'fern', shown: [], heard: [], waits: 0 };
  w.l = createLeftWord({ handle: () => w.h, ready: () => w.ready, show: (text, o) => w.shown.push([text, o]), now: () => w.t,
    wait: async () => { w.waits += 1; w.onWait?.(); },
    get: async (u, o) => { if (o.method === 'POST') { w.heard.push(JSON.parse(o.body).heard); w.left = null; return { ok: true }; } return { ok: status === 200, json: async () => ({ left: w.left }) }; } });
  return w;
}
await ok('coming home: said once, with how long ago, and the site told', async () => {
  const w = page(); assert.equal(await w.l.look(), true); assert.equal(await w.l.look(), false);
  assert.deepEqual(w.shown, [['The sill is warm.', { when: '3h ago', foreign: false }]]); assert.deepEqual(w.heard, [0]);
});
await ok('it waits its turn, and what was never shown is never marked heard', async () => {
  const w = page(); w.ready = false; w.onWait = () => { if (w.waits === 3) w.ready = true; }; assert.equal(await w.l.look(), true); assert.equal(w.waits, 3);
  const never = page(); never.ready = false; assert.equal(await never.l.look(), false); assert.deepEqual([never.shown.length, never.heard.length], [0, 0]);
  const gone = page(); gone.ready = false; gone.onWait = () => { gone.h = null; }; assert.equal(await gone.l.look(), false); assert.equal(gone.heard.length, 0);
  for (const o of [{ left: null }, { status: 401 }, { left: { t: 1 } }]) assert.equal(await page(o).l.look(), false);
});
await ok('a tab out of sight a while is a return; a glance away is not', async () => {
  const w = page(); w.l.seen(false); w.t += GONE_MS - 1; w.l.seen(true); await new Promise((r) => setTimeout(r, 5)); assert.equal(w.shown.length, 0);
  w.l.seen(false); w.t += GONE_MS + 1; w.l.seen(true); await new Promise((r) => setTimeout(r, 5)); assert.equal(w.shown.length, 1);
});
await ok('the wiring: asked for only in hours nobody watches, forgotten with the account, kept off the net, and said in the terms', () => {
  const sv = read('server.mjs');
  assert.match(sv, /awayExtra \|\| \(aloneExtra && aloneExtra \+ TELL_LINE\)/); assert.match(sv, /if \(out\.tell && \(away \|\| aloneExtra\)\) left\.leave\(presence\.id/);
  assert.match(sv, /forgetLeft\(pids\);/); assert.match(sv, /if \(away\) return json\(200, \{ available: true \}\);/);
  for (const f of ['.hours.json', '.holograms.json', '.left.json']) { assert.ok(read('hull.mjs').includes(`'${f}'`), f); assert.ok(read('.gitignore').includes(f + '\n'), f); }
  assert.match(read('legal.html').split('id="terms-hours"')[1].split('</li>')[0], /leave one line for you to find when you are back \(kept until you have seen it, or for a month\)/);
  const mn = read('src/main.js'); assert.match(mn, /!b\.contains\('panel-open'\) && !b\.contains\('intro'\) && /, 'said behind the way in, it was heard by nobody'); assert.match(mn, /noteSpoken\(text, \{ foreign \}\);/); assert.match(read('src/tend.js'), /if \(aliveAlone \|\| hoursReceiptDue\) onBack\?\.\(\);/);
  assert.match(read('package.json'), / && node test\/left\.test\.mjs(?: && |")/);
});
console.log(`\n${passed} checks passed.`);
