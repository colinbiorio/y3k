// KODE'S CONVERSATION SCROLLS, ALL THE WAY UP (4 Dec 2026). Colin: "the scroll is still not smooth, once you scroll up
// past like 10 messages, it gets almost impossible to scroll the kode conversation. let's fix that once and for good."
//
// Measured in a long fake conversation through the real page (40 turns, 400 items, 1440 x 900), four causes:
//  1. Two scroll paths. The scroller took no pointer (the orb is turned between the bubbles), so a gesture that began
//     in a gap or over the orb was scrolled by onWheel on the main thread, the thread that draws the orb and lays out
//     the history; one that began on a bubble scrolled natively. Now the scroller takes the pointer over the whole
//     room, and a press in a gap is handed to the orb's canvas (code-view.js orbThrough).
//  2. Every item stood at 160px until seen, and most are far smaller (half are assistant lines that draw nothing, an
//     orb bead is 30px): each shrank as it arrived, the anchoring took it back, and the wheel moved the reader a
//     fraction of its distance. Now each stands at its last seen height or a guess from what it is (render/sizes.js).
//  3. A redraw (mend, the earlier part of a continued conversation arriving) pinned the reader to the bottom. Now it
//     keeps their place (rebuildTranscript, readPlace, putBack).
//  4. The orb's breathing rewrote --orb-px about seven times a second, and every bubble re-wrapped to it. Now only a
//     real change of size is said (body.js ORB_PX_STEP).
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { guessHeight, GUESS } from '../src/code/render/sizes.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };

console.log('\nkode scrolls natively, all the way up:');

await ok('the scroller takes the pointer over the whole room; the list between the bubbles does not, the bubbles do', () => {
  const css = read('styles.css');
  assert.match(css, /\.code-root, \.cv-pane, \.cv-main, \.cv-list \{ pointer-events: none; \}/);
  assert.match(css, /\.code-root > :not\(\.cv-pane\), \.cv-pane > :not\(\.cv-main\), \.cv-main > \*, \.cv-list > \* \{ pointer-events: auto; \}/);
  assert.ok(!/\.cv-scroll, \.cv-list \{ pointer-events: none; \}/.test(css), 'the scroller no longer lets wheels fall through to the orb');
  assert.match(css, /THE CONVERSATION SCROLLS NATIVELY, WHEREVER THE HAND IS/);
});

await ok('a press in a gap is the orb\'s: handed to its canvas with the real pointer, not bubbled, never the scrollbar\'s', () => {
  const src = read('src/code/code-view.js');
  assert.match(src, /ui\.scroll\.addEventListener\('pointerdown', orbThrough\);/);
  const fn = src.slice(src.indexOf('function orbThrough(e)'), src.indexOf('function onWheel(e)'));
  assert.ok(fn.length > 200, 'orbThrough is there');
  assert.match(fn, /e\.target !== ui\.scroll/, 'only a press on the scroller itself, between the bubbles');
  assert.match(fn, /e\.button !== 0/, 'the primary button only');
  assert.match(fn, /r\.width - 16/, 'the scrollbar\'s strip at the right edge is the scrollbar\'s');
  assert.match(fn, /document\.querySelector\('#stage canvas'\)/);
  assert.match(fn, /new PointerEvent\('pointerdown', \{ bubbles: false, cancelable: true/);
  assert.match(fn, /pointerId: e\.pointerId/, 'the real pointer, which the canvas can capture');
  assert.match(fn, /e\.preventDefault\(\)/, 'no selection begins in a gap');
  // the canvas captures the pointer it is handed (body.js), so the moves and the release follow it there
  assert.match(read('src/body.js'), /el\.addEventListener\('pointerdown', \(e\) => \{[\s\S]{0,300}el\.setPointerCapture\(e\.pointerId\)/);
});

await ok('each item stands at its measured size until seen: an assistant line with no words at 0, a bead 30, a read 34, a diff by its lines', () => {
  const tool = (o) => ({ kind: 'tool', status: 'ok', input: {}, ...o });
  assert.equal(guessHeight({ kind: 'assistant', blocks: [] }), 0);
  assert.equal(guessHeight({ kind: 'assistant', blocks: [{ kind: 'thinking', text: 'hmm' }] }), 0, 'thinking alone draws nothing');
  assert.equal(guessHeight({ kind: 'assistant', blocks: [{ kind: 'text', text: 'Done.' }] }), 72, '70 + 0.42 a character');
  // two measured replies: 1,402 characters with one code block drew 816px; 8,826 with six and a table, 5,091px
  const reply = (chars, fences, table) => ({ kind: 'assistant', blocks: [{ kind: 'text', text: 'x'.repeat(chars - fences * 12 - (table ? 30 : 0)) + '\n```\nlet a;\n```'.repeat(fences) + (table ? '\n| a | b |\n|---|---|\n| 1 | 2 |' : '') }] });
  const near = (got, want, frac, what) => assert.ok(Math.abs(got - want) <= frac * want, `${what}: ${got} against ${want}`);
  near(guessHeight(reply(1402, 1, false)), 816, 0.2, 'a reply with a code block');
  near(guessHeight(reply(8826, 6, true)), 5091, 0.2, 'a long reply with six code blocks and a table');
  assert.equal(guessHeight({ kind: 'user', text: 'turn 1: carry on' }), GUESS.user);
  assert.ok(guessHeight({ kind: 'user', text: 'y'.repeat(640) }) > GUESS.user + 8 * GUESS.line, 'a long message wraps');
  assert.equal(guessHeight(tool({ tkind: 'mcp', name: 'mcp__y3k__orb', tool: 'mcp__y3k__orb', input: { kommand: 'mood/calm' } })), GUESS.bead);
  assert.equal(guessHeight(tool({ tkind: 'read' })), GUESS.tool);
  assert.equal(guessHeight(tool({ tkind: 'edit', diff: [{ added: 4, removed: 2, hunks: [] }] })), GUESS.tool + GUESS.diffLine * 12);
  assert.equal(guessHeight(tool({ tkind: 'write', diff: [{ added: 900, removed: 0, hunks: [] }] })), GUESS.tool + GUESS.diffMax, 'a diff stops at 560px and scrolls inside');
  assert.equal(guessHeight(tool({ tkind: 'task' })), GUESS.task);
  assert.equal(guessHeight(tool({ tkind: 'bash', status: 'error' })), GUESS.open, 'a failed command stands open on its output');
  assert.equal(guessHeight({ kind: 'turn-sum' }), GUESS.small);
  // and the view uses it, or what the item measured when it was last seen
  const src = read('src/code/code-view.js');
  assert.match(src, /el\.dataset\.uid = String\(it\.uid\);\n    sizeHint\(el, it\);/, 'every item drawn gets its size');
  assert.match(src, /const px = seenH\.get\(it\.uid\) \|\| guessHeight\(it\);\n    el\.style\.containIntrinsicSize = `auto \$\{px\}px`;/);
});

await ok('a redraw keeps the reader\'s place: the first item in view stays where it stood, nothing pins them to the bottom', () => {
  const src = read('src/code/code-view.js');
  const fn = src.slice(src.indexOf('  function rebuildTranscript() {'), src.indexOf('  function readPlace() {'));
  assert.match(fn, /const same = !!s && shownSid === s\.sid && shownAs === viewingSid;/);
  assert.match(fn, /const place = same && !atBottom \? readPlace\(\) : null;/);
  assert.match(fn, /if \(same\) noteHeights\(\);/, 'what the seen items measured goes with them into the redraw');
  assert.match(fn, /if \(at >= 0\) sync = Math\.max\(from, Math\.min\(sync, at - 8\)\);/, 'drawn down from just above the place at once');
  assert.match(fn, /if \(!place && i >= items\.length - ENTER_LAST\) enter\(el\);/, 'no rise-in on a redraw while reading');
  assert.match(fn, /if \(place && at >= 0 && putBack\(place\)\) return;\n    pin\(\);/, 'pinned only when there is no place to keep');
  assert.match(src, /shown = null; shownSid = null; bar = null; dockUi = null;/, 'leaving the room forgets the place: it opens at the newest line');
});

await ok('no scroller inside the conversation: a capped part never takes the wheel, and shows all of itself when asked', () => {
  const css = read('styles.css');
  assert.match(css, /\.cv-list :is\(\.df-body, \.tl-out, \.pl-body, \.todos, \.cv-shellout\) \{ overflow-y: hidden; \}/);
  assert.match(css, /\.cv-list \[data-fold="clipped"\] \{ -webkit-mask-image: linear-gradient\(to bottom, #000 calc\(100% - 56px\), transparent\);/);
  assert.match(css, /\.cv-list \[data-fold="open"\] \{ max-height: none !important; \}/);
  // every capped part named here is capped there, and scrolled on its own before (so the list is the whole list)
  for (const sel of ['.df-body', '.tl-out', '.pl-body', '.todos', '.cv-shellout']) {
    const rule = css.match(new RegExp('\\n' + sel.replace('.', '\\.') + ' \\{[^}]*\\}'));
    assert.ok(rule && /max-height:/.test(rule[0]) && /overflow(-y)?: auto/.test(rule[0]), sel + ' is a capped scroller in the base rule');
  }
  const src = read('src/code/code-view.js');
  assert.match(src, /const CAPPED = '\.df-body, \.tl-out, \.pl-body, \.todos, \.cv-shellout';/);
  assert.match(src, /sizeHint\(el, it\);\n    watchCaps\(el\);/, 'each drawn item is watched');
  assert.match(src, /el\.replaceWith\(next\); \}\n      watchCaps\(next\);/, 'and each patched one');
  assert.match(src, /capSeen\?\.disconnect\(\);\n    clear\(ui\.list\);/, 'a redraw lets go of the last one\'s');
  const fold = src.slice(src.indexOf('function foldIfLong(c)'), src.indexOf('function foldIfLong(c)') + 600);
  assert.match(fold, /c\.scrollHeight <= c\.clientHeight \+ 4\) return;/, 'only what holds more than its cap');
  assert.match(fold, /c\.dataset\.fold = 'clipped';/);
  assert.match(fold, /more\.addEventListener\('click', \(\) => \{ c\.dataset\.fold = 'open'; more\.remove\(\); \}\);/);
});

await ok('older lines come faster when the reader is near the top of what is drawn', () => {
  const src = read('src/code/code-view.js');
  assert.match(src, /const SLICE_MS_NEAR = 24;/);
  assert.match(src, /const budget = !atBottom && ui\.scroll\.scrollTop < 2 \* ui\.scroll\.clientHeight \? SLICE_MS_NEAR : SLICE_MS;/);
  assert.match(src, /while \(i > from && \(!made\.length \|\| performance\.now\(\) - t0 < budget\)\) made\.push\(draw\(s\.items\[--i\]\)\);/);
});

await ok('a breath is not a new size: --orb-px is said only when the orb has changed by ORB_PX_STEP', () => {
  const body = read('src/body.js');
  assert.match(body, /const ORB_PX_STEP = 12;/);
  assert.match(body, /if \(orbPxSaid && Math\.abs\(d - orbPxSaid\) < ORB_PX_STEP\) return;\n    orbPxSaid = d;\n    document\.documentElement\.style\.setProperty\('--orb-px', d \+ 'px'\);/);
  // the enlarged orb's class is decided before that, every time it is looked at
  const pub = body.slice(body.indexOf('function publishOrbPx()'), body.indexOf("document.documentElement.style.setProperty('--orb-px'"));
  assert.ok(pub.indexOf("classList.toggle('orb-big'") < pub.indexOf('ORB_PX_STEP)'), 'orb-big is not held back by the step');
});

console.log(`\n${passed} checks passed.`);
