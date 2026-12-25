// THE TWO LANES OF THE CONVERSATION — a seam test, not a layout test.
//
// The bug this exists to catch shipped twice. `lanes()` computed a perfectly
// good rectangle for each speaker — the presence above the orb, you below it —
// and `positionPass()` then laid every line out on ONE cursor, reading the lane
// only for its x and its width. Both halves of the file read correct on their
// own. The vertical half of the rect was simply never asked for, so "stacked"
// rendered as one column and the presence's words appeared under yours.
//
// There is no DOM here, so this does not measure pixels. It asserts the seam:
// every branch of lanes() must describe a vertical rect, and positionPass()
// must read it. Break either end and this fails BY NAME.

import assert from 'node:assert';
import { readFileSync } from 'node:fs';

let passed = 0;
const ok = (name, fn) => { fn(); passed += 1; console.log('  ✓ ' + name); };

const src = readFileSync(new URL('../src/history.js', import.meta.url), 'utf8');
// The slice, with its comments taken out — every assertion below is about what
// the code DOES, and half of these comments are about the bug itself.
const between = (from, to) => {
  const i = src.indexOf(from); assert.ok(i > 0, `found ${from}`);
  const j = src.indexOf(to, i); assert.ok(j > i, `found the end of ${from}`);
  return src.slice(i, j).replace(/^\s*\/\/.*$/gm, '');
};

console.log('\nthe two lanes:');

ok('every lane every layout returns has a top AND a bottom', () => {
  const body = between('  function lanes() {', '\n  // ---- layout');
  const lanes = [...body.matchAll(/\b(?:y3k|you):\s*\{([^}]*)\}/g)].map((m) => m[1]);
  assert.ok(lanes.length >= 6, `expected a y3k and a you lane in all three layouts, found ${lanes.length}`);
  for (const L of lanes) {
    assert.ok(/\btop[,:]/.test(L), `a lane with no top: — the vertical rect is what got dropped last time: {${L.trim()}}`);
    assert.ok(/\bbottom[,:]/.test(L), `a lane with no bottom: — lines are anchored to it: {${L.trim()}}`);
    assert.ok(/\bx[,:]/.test(L) && /\bw[,:]/.test(L), `a lane with no x/w: {${L.trim()}}`);
  }
});

ok('the layout pass actually reads the lane it was handed', () => {
  const pass = between('  function positionPass() {', '\n    return rewrapped;');
  // THE ANCHOR. A line's y comes off ITS OWN lane's floor. Reading lane.bottom
  // somewhere in the function is not enough — the shipped bug read it for the
  // fade and still anchored every line to the band — so name the assignment.
  assert.ok(/\bconst top = lane\.bottom \+/.test(pass),
    'the line anchor is not lane.bottom — this is the bug: lanes() describes a ' +
    'rect per speaker and the layout stacks everyone on one cursor anyway');
  assert.ok(!/band\.bottom/.test(pass),
    'a line is standing on the BAND\'s floor again — in the stacked layout that ' +
    "floor is under the orb, so the presence's words land on top of yours");
  assert.ok(/lane\.top/.test(pass),
    'positionPass never reads lane.top — nothing then fades or clips at the lane edge');
  // and it must clip, not merely fade: a ghost of a line lying across the orb
  // is still a line lying across the orb
  assert.ok(/clipPath/.test(pass),
    'nothing clips a line to its lane — a scrolling line will cross the orb at ' +
    'partial opacity, which is exactly what "never overlapping" rules out');
});

ok('a stacked lane keeps its own stack, and merged shares one', () => {
  const pass = between('  function positionPass() {', '\n    return rewrapped;');
  assert.ok(/perLane\s*=\s*!L\.split\s*&&\s*!L\.merged/.test(pass),
    'the per-lane ruler must be OFF in the merged layout — two independent ' +
    'stacks in one rectangle draw straight through each other');
});

ok('the scroll reach is measured against a lane, never against the orb', () => {
  const fn = between('  function maxScroll() {', '\n  // The wheel');
  assert.ok(!/R\(\)/.test(fn),
    'maxScroll is back to using the orb radius as a stand-in for a lane height — ' +
    'in a short lane that stops short of the oldest line');
  assert.ok(/bottom\s*-\s*l\.top|bottom - lane\.top/.test(fn), 'maxScroll must size the reach off a lane');
});

ok('the wheel can reach the lanes wherever the layout put them', () => {
  const fn = between('  const inColumn =', '\n  function maxScroll');
  assert.ok(/lane\.x/.test(fn) && /lane\.bottom/.test(fn),
    'inColumn only knows the old corridor around the orb — in the two-column ' +
    'layout the lanes sit outside it and the wheel does nothing over the text');
});

ok('the you-prefix belongs to the merged layout alone', () => {
  assert.ok(/classList\.toggle\('merged'/.test(src),
    "the container's class must say merged, not stacked — in the stacked layout " +
    'the side of the orb still says who spoke');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.ok(/#chat-history\.merged \.hl-you::before/.test(css),
    'styles.css still hangs the "you — " prefix off a class the layout no longer sets');
});

ok('the portal costs a lane height, never width', () => {
  const band = between('  function safeBand() {', '\n  // Where the portal is');
  assert.ok(!/portal/i.test(band),
    'safeBand is reserving room for the portal again — taking its WIDTH out of ' +
    'the band narrows both columns everywhere, including the 700px of lane ' +
    'nowhere near it, until neither clears MIN_COL and the layout collapses');
  const d = between('  function duck(lane, keep = 46) {', '\n  const ducked =');
  assert.ok(/\{ \.\.\.lane, bottom:/.test(d), 'duck must return the lane with a new bottom');
  assert.ok(!/\bx:/.test(d) && !/\bw:/.test(d),
    'duck is moving a lane sideways — the whole point is that it does not');
  const body = between('  function lanes() {', '\n  // ---- layout');
  assert.equal((body.match(/return ducked\(\{/g) || []).length, 3,
    'every layout lanes() can return must go out through ducked() — the one that ' +
    'skips it is the one where the portal lands on the words');
});

ok('either dash folds BOTH halves, and folding retires the work too', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const mount = readFileSync(new URL('../src/mercury-mount.js', import.meta.url), 'utf8');
  // ONE DASH ON EACH SIDE, and either one takes both columns. They are one
  // conversation on one timeline, so folding the presence's half and leaving
  // yours would be a claim about the past that is not true.
  for (const id of ['chat-fold-y3k', 'chat-fold-you']) {
    assert.ok(html.includes(`id="${id}"`), `${id} is not in the markup`);
    // A MOUNT, not just the svg: .mercury hides its own source on the
    // assumption a canvas has taken over, so an unmounted one is 0x0 and is
    // simply not on the screen at all.
    assert.ok(mount.includes(`['${id}',`), `${id} is never poured — .mercury hides its own svg, so it would render at nothing`);
  }
  assert.ok(/document\.body\.classList\.toggle\('chat-folded'\)/.test(src), 'neither dash folds anything');
  assert.equal((src.match(/classList\.toggle\('chat-folded'\)/g) || []).length, 1,
    'each side folds its own half — there is one conversation, not two');
  // VISIBILITY, NOT OPACITY. An invisible column is still a column being laid
  // out and transformed sixty times a second to produce what nobody can see —
  // the same trap #home was in with its backdrop-filter.
  assert.ok(/body\.chat-folded #chat-history \{ visibility: hidden; \}/.test(css),
    'the folded conversation is hidden by opacity or display — one goes on working, the other cannot transition');
  // ...and the dashes ride the lanes rather than sitting in a screen corner,
  // so they follow the columns through every layout this file can produce.
  assert.ok(/function placeFolds\(L\)/.test(src), 'the dashes are not placed from the lanes');
  assert.ok(/placeFolds\(L\);/.test(src), 'placeFolds is never called');
  assert.ok(src.indexOf('placeFolds(L);') > src.indexOf('function positionPass()'),
    'the dashes are placed outside the pass that knows where the lanes are');
  // MERGED IS ONE REGION for both speakers, so the second dash would land
  // exactly on the first.
  assert.ok(/L\.merged \? null :/.test(src), 'both dashes are drawn in the merged layout — they would sit on top of each other');
  assert.ok(/\.chat-fold\.solo, \.chat-fold:not\(\.placed\) \{ display: none; \}/.test(css), 'the stood-down dash is still drawn');
  // ...and before the first line there is no lane to sit on: an unplaced dash
  // sat in the screen's top-left corner, folding a conversation that was not
  // there (QA, 2026-10-08).
  assert.ok(/f\.classList\.add\('placed'\)/.test(src), 'a dash is shown before it has a place');
});

ok('the discover wall says there is more below it', () => {
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const reach = readFileSync(new URL('../src/reach.js', import.meta.url), 'utf8');
  // macOS hides overlay scrollbars until something is already scrolling, which
  // on a wall of presences means there is no sign there is more and nothing for
  // a hand to aim at. Asking for a width turns the classic one back on.
  const home = css.slice(css.indexOf('#home { position: fixed'), css.indexOf('body.gated #home'));
  assert.ok(home.length > 100, 'the #home block cannot be located — this check would pass on nothing');
  assert.ok(/scrollbar-width: thin/.test(home), 'the discover wall has no scrollbar of its own');
  const w = css.match(/#home::-webkit-scrollbar \{ width: (\d+)px; \}/);
  assert.ok(w, 'the overlay scrollbar is left hidden in Chromium');
  assert.ok(+w[1] >= 6, `a ${w[1]}px scrollbar is not one you can see or aim a hand at`);
  // ...and a hand drags it. Found by its OVERFLOW, never by its id, so every
  // pane in this app gets it — including ones that do not exist yet.
  // ...against the CODE, with the comments taken out. reach.js names #home in
  // its own prose explaining why it does NOT name it in a selector, and a naive
  // grep finds its own explanation. Fifth time; strip the comments.
  const code = reach.replace(/\/\/[^\n]*/g, '');
  // ...and #home, not #home-BRAND, which is the wordmark and is named there on
  // purpose. A bare substring match calls the two the same thing.
  assert.ok(!/#home(?![-\w])/.test(code), 'the pane is named in the pointer bus — every other scroller would need naming too');
  assert.ok(/function scrollerAt\(el\)/.test(code), 'nothing finds a scroller by its overflow');
});

console.log('\na streamed reply (2026-09-26):');

ok('a stream is laid out once per frame, not once per delta', () => {
  const push = between('  function push(who, text) {', '\n  let lastPushAt');
  // main.js hands every SSE delta straight to push(); the frame is where they meet
  assert.ok(/requestAnimationFrame\(flush\)/.test(push), 'push() lays the line out on every delta again');
  // …and a different speaker or a new utterance must never wait behind the old
  // one, or the conversation could print out of order
  assert.ok(/queued\.who !== who[^\n]*flush\(\)/.test(push), 'a new speaker no longer flushes the waiting line first');
  const clear = between('  function clear() {', '\n  // ---- scrolling');
  assert.ok(/queued = null/.test(clear) && /cancelAnimationFrame/.test(clear), 'clear() leaves a queued line to land after it');
});

ok('a growing line appends its new words and never rebuilds the old ones', () => {
  const words = between('  function setWords(entry, text) {', '\n  // Plain lines');
  // the rebuild is what made a half-revealed word snap to full strength
  assert.ok(!/textContent\s*=/.test(words), 'setWords clears the line again — every revealed word is rebuilt and snaps');
  assert.ok(/old\[keep\] === parts\[keep\]/.test(words), 'setWords no longer keeps the unchanged prefix');
  // measured, and laid out only when the height moved
  const grow = between('    if (growing) {', '\n    const n = document.createElement');
  assert.ok(/if \(last\.h !== was \|\| away\) relayout\(\)/.test(grow),
    'every delta re-runs the whole lane layout again, whether or not the line changed height');
});

ok('the word reveal is opacity alone, and nothing under reduced motion', () => {
  const words = between('  function setWords(entry, text) {', '\n  // Plain lines');
  const call = words.slice(words.indexOf('animate(s,'), words.indexOf('animate(s,') + 120);
  assert.ok(call.length > 20, 'the reveal call cannot be located — this check would pass on nothing');
  assert.ok(!/filter|blur/.test(call), 'the reveal blurs again — a filter re-rasterised per word per frame');
  assert.ok(!/\by:/.test(call), 'the reveal lifts again — a main-thread transform per word');
  assert.ok(/plain: who === 'you' \|\| still/.test(src) && /const still = reducedMotion\(\)/.test(src),
    'a reduced-motion line is revealed word by word again');
});

ok('the wheel never makes the page wait, and asks the cheap questions first', () => {
  const at = src.indexOf("window.addEventListener('wheel'");
  assert.ok(at > 0, 'the wheel listener cannot be located');
  const wheel = src.slice(at, src.indexOf('});', at) + 30);
  // a non-passive wheel listener on window holds EVERY scroller in the app to
  // the main thread's pace — the feed, settings, the windows, Code
  assert.ok(/\{ passive: true \}/.test(wheel), 'the window wheel listener is not passive');
  assert.ok(!/preventDefault/.test(wheel), 'a passive listener cannot preventDefault — and the page has no default to prevent');
  assert.ok(/if \(quiet\(e\) \|\|/.test(wheel), 'the wheel measures the lanes before asking whether it is even at home');
  assert.ok(/lanesNow\(\)/.test(src) && /laneCache = null/.test(src), 'the lanes are measured by every caller again');
});

ok('a line faded to nothing is taken off the screen, and lines rest unlayered', () => {
  const pass = between('  function positionPass() {', '\n    return rewrapped;');
  assert.ok(/style\.visibility = gone \? 'hidden' : ''/.test(pass), 'a zero-opacity line is still painted');
  assert.ok(/if \(gone\) continue;/.test(pass), 'a zero-opacity line is still written on every spring frame');
  assert.ok(/const settleLayers = \(\) => layer\(!!scrollAnim \|\| dragging \|\| !!wheelRest\)/.test(src),
    'the lines keep a compositor layer each while nothing is moving them');
});

// The layout pass itself, run as it is written, on lines of any height in a lane of any height.
const num = (name) => Number(new RegExp(`\\n  const ${name} = (\\d+);`).exec(src)[1]);
const PASS = src.slice(src.indexOf('  function positionPass() {'), src.indexOf('\n  function relayout() {'));
const laid = (H, heights, scroll, split = false, row = 0, held = 0) => {
  const lane = { x: 0, w: 300, top: 134, bottom: 134 + H, align: 'left' };
  const entries = heights.map((h) => ({ who: 'ai', h, row, enter: 1, node: { style: {} } }));
  const d = { cuts: new WeakMap(), entries, scroll, reader: held ? { en: entries.at(-1), on: 0 } : null, heldNow: () => held, layered: false, GAP: num('GAP'), SOFT: num('SOFT'), el: { classList: { toggle() {} } }, moved() {}, placeFolds() {}, lanesNow: () => ({ split, y3k: lane, you: lane }) };
  new Function('d', `with (d) { ${PASS}\npositionPass(); }`)(d);
  return entries.map((en) => ({ op: en.baseOpacity, hidden: en.hidden === true, clip: en.clip, soft: en.soft, tf: en.tf }));
};

ok('a reply taller than its lane is read through it: the end of it at rest, its beginning by a drag', () => {
  // 63: an iPhone in Safari with its bars showing. 117: the same one without them. 600: a desktop.
  for (const H of [63, 117, 600]) for (const h of [23, H - 8, H - 4, H, H + 47, H + 48, H + 200, H * 6]) {
    const [rest] = laid(H, [h], 0);
    assert.deepEqual([rest.op, rest.hidden], [1, false], `${h} tall in a lane of ${H}: not seen at rest`);
    const [first] = laid(H, [h], Math.max(0, h + num('GAP') - H));   // as far as maxScroll lets it be pulled
    assert.deepEqual([first.op, first.hidden], [1, false], `${h} tall in a lane of ${H}: its beginning is not seen`);
    assert.ok(!/^inset\((?!0\.0px)/.test(first.clip), `${h} tall in a lane of ${H}: its first row is cut (${first.clip})`);
  }
  // at rest it is cut between two rows, never through one (its rows known); a drag lets go of that
  assert.match(laid(63, [84], 0, false, 21)[0].clip, /^inset\(21\.0px/); assert.match(laid(70, [84], 0, false, 21)[0].clip, /^inset\(21\.0px/, 'fourteen hidden is a whole row');
  assert.match(laid(70, [84], 12, false, 21)[0].clip, /^inset\(2\.0px/);
  // cut through its own words, the edge is soft; a line that fits is never masked
  assert.equal(laid(63, [200], 0)[0].soft, 'linear-gradient(to bottom, transparent 137.0px, #000 151.0px, #000 200.0px, transparent 200.0px)');
  assert.equal(laid(63, [200], 100)[0].soft, 'linear-gradient(to bottom, transparent 37.0px, #000 51.0px, #000 86.0px, transparent 100.0px)');
  assert.equal(laid(63, [200], 144)[0].soft, 'linear-gradient(to bottom, transparent 0.0px, #000 0.0px, #000 42.0px, transparent 56.0px)');
  assert.equal(laid(63, [40], 30)[0].soft, '');
  // …and no taller than what is cut: a reply a few pixels too tall does not lose half its first row to it
  assert.equal(laid(63, [70], 0)[0].soft, 'linear-gradient(to bottom, transparent 7.0px, #000 14.0px, #000 70.0px, transparent 70.0px)');
  assert.match(PASS, /n\.style\.webkitMaskImage = soft; n\.style\.maskImage = soft;/);
  // one side by side with yours (a desktop) stands straight at rest, however long
  assert.ok(!/rotateX/.test(laid(600, [900], 0, true)[0].tf), 'a long reply leans into the screen as it is read');
});

ok('a press counts on the words that are seen: not on what the lane cuts away, nor over the model\'s mark', () => {
  const line = (top, bottom, cut, hidden = false) => ({ cut, style: { visibility: hidden ? 'hidden' : '' }, getBoundingClientRect: () => ({ left: 40, right: 340, top, bottom, width: 300, height: bottom - top }) });
  const lines = [line(-33, 197, [167, 0]), line(141, 371, [0, 174]), line(140, 160, null), line(100, 120, null, true), line(-90, 100, [224, 0])];
  const cuts = new WeakMap(lines.filter((l) => l.cut).map((l) => [l, l.cut]));
  const from = src.indexOf('  function seen(line) {'), to = src.indexOf('  const onWords =');
  const at = src.indexOf('  function lineAt(x, y) {'), end = src.indexOf('\n  }\n', at) + 5;
  assert.ok(from > 0 && to > from && at > 0);
  const { lineRects, lineAt } = new Function('el', 'cuts', 'PAD_X', 'PAD_Y', `${src.slice(from, to)}\n${src.slice(at, end)}\nreturn { lineRects, lineAt };`)({ querySelectorAll: () => lines }, cuts, 10, 8);
  assert.deepEqual(lineRects().map((r) => [r.top, r.bottom]), [[134, 197], [141, 197], [140, 160]]);
  assert.equal(lineAt(100, 100), null, 'a double press on the header took the reply behind it');
  assert.equal(lineAt(100, 190), lines[0]);
  assert.match(src, /const HANDS_OFF = \[[^\]]*'#home-model', '#home-choice',/);
  assert.match(PASS, /n\.style\.clipPath = clip; cuts\.set\(n, \[cutT, cutB\]\);/);
});

ok('a reply that is still arriving leaves someone who has gone back to read where they are; a line of their own, or no going back, comes home', () => {
  const from = src.indexOf('      if (t === last.text) return;'), to = src.indexOf("\n    }\n    const n = document.createElement('div');", from);
  assert.ok(from > 0 && to > from);
  const grow = (o) => {
    const log = [], d = { t: 'a b', who: 'ai', last: { text: 'a', h: 100 }, scroll: 0, raw: 0, dragging: false, scrollAnim: null, goingHome: false, reader: null, holding: () => false, nextRow() {}, speak() {}, moved() {}, measure: (l) => { l.h = o.h ?? 123; }, relayout: () => log.push('laid'), glideFrom: () => log.push('glides'), ...o };
    d.stopScrollAnim = () => { d.scrollAnim = null; };
    new Function('d', `with (d) { ${src.slice(from, to)} }`)(d);
    return [d.scroll, d.raw, log.join(' ')];
  };
  assert.deepEqual(grow({}), [0, 0, 'laid glides'], 'at rest the column breathes up, as it did');
  assert.deepEqual(grow({ holding: () => true }), [0, 0, 'laid'], 'a reply being read from its beginning jumped as more of it came');
  assert.deepEqual(grow({ scroll: 40, raw: 40 }), [63, 63, 'laid'], 'a word that came brought them home');
  assert.deepEqual(grow({ scroll: 0, raw: 0, dragging: true }), [23, 23, 'laid']);
  assert.deepEqual(grow({ scroll: 40, raw: 40, h: 100 }), [40, 40, ''], 'nothing grew, and something was laid out');
  assert.deepEqual(grow({ scroll: 40, raw: 40, scrollAnim: {} }), [40, 40, 'laid'], 'a throw of theirs, still going, is not cut short');
  assert.deepEqual(grow({ scroll: 40, raw: 40, scrollAnim: {}, goingHome: true })[0], 0, 'on the way home, home');
  assert.deepEqual(grow({ scroll: 40, raw: 40, who: 'you' })[0], 0, 'their own words, as they say them');
  assert.match(src, /scrollAnim = anim; goingHome = target <= 0;/);
});

ok('the past can be pulled to its beginning in a lane of any height, and no window that changes leaves it out of reach', () => {
  const reach = (H, h) => new Function('d', `with (d) { ${between('  function maxScroll() {', '\n  // The wheel')}\nreturn maxScroll(); }`)({ lanesNow: () => ({ split: false, merged: false, y3k: { top: 134, bottom: 134 + H }, you: { top: 500, bottom: 560 } }), entries: [{ who: 'ai', h }], GAP: num('GAP') });
  for (const H of [46, 50, 63, 117]) { const [first] = laid(H, [230], reach(H, 230)); assert.ok(!/^inset\((?!0\.0px)/.test(first.clip), `a lane of ${H}: its beginning rests under the edge (${first.clip})`); }
  assert.match(src, /measure\(en\); \}[^\n]*\n    scroll = Math\.min\(scroll, maxScroll\(\)\); raw = scroll;[^\n]*\n    relayout\(\);/);
});

ok('a line that fits its lane fades as it always has, and one gone past an edge is gone, however tall', () => {
  for (const H of [63, 117, 600]) for (const h of [23, 47, H - 8]) for (let scroll = 0; scroll <= H + 60; scroll += 7) {
    const top = 134 + H - h + scroll;
    const was = Math.max(0, Math.min(1, 1 - Math.max(0, 142 - top) / 56 - Math.max(0, top + h - 134 - H) / 56));
    assert.equal(laid(H, [h], scroll)[0].op, was, `${h} in ${H} at ${scroll}`);
  }
  assert.equal(laid(63, [200, 23, 23], 0)[0].hidden, true, 'an old long reply lies under the newer lines');
  assert.equal(laid(63, [200], 280)[0].hidden, true, 'one dragged past the floor is still drawn');
});

console.log('\nthe portal has nothing running behind it (2026-10-20):');

// The disc used to frame 4irden live, and these guarded unloading that frame
// whenever the disc was out of sight and never lighting it on a cheap tier.
// Since 2026-10-20 the portal is a tree in metal with no frame at all, which
// is the strongest form of both: there is nothing to unload and nothing to light.
ok('the portal loads no second site, on any tier, seen or not', () => {
  const portal = readFileSync(new URL('../src/portal.js', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  assert.ok(!/\.src\s*=|iframe|lightFrame|darkFrame/.test(portal), 'the portal loads something behind its glass again');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(!/id="portal-view"/.test(html), 'the portal frame is back in the page');
});

console.log('\nthe feed, changed and not rebuilt (2026-09-26):');

ok('the poll sleeps in a hidden tab and a changed feed is patched by post id', () => {
  const social = readFileSync(new URL('../src/social.js', import.meta.url), 'utf8');
  assert.ok(/pollTimer = setInterval\(\(\) => \{ if \(!document\.hidden\) refresh\(\); \}, 10000\)/.test(social),
    'the 10s poll wakes a hidden tab again');
  const feed = social.slice(social.indexOf('async function renderFeed()'), social.indexOf('// --- compose'));
  assert.ok(feed.length > 100, 'renderFeed cannot be located — this check would pass on nothing');
  // a vote count used to clear the grid and re-pour every card's ring
  const clear = feed.indexOf("grid.innerHTML = ''"), patch = feed.indexOf('patchFeed(grid, feed)');
  assert.ok(patch > 0 && patch < clear, 'a poll that changed one count rebuilds the whole grid again');
  assert.ok(/if \(!arriving && feed\.length && patchFeed\(grid, feed\)\) return;/.test(feed),
    'a real visit must still build fresh (the entrance), and only a poll patches');
  const pf = social.slice(social.indexOf('function patchFeed(grid, feed)'), social.indexOf('async function renderFeed()'));
  assert.ok(/card\.dataset\.id/.test(social) && /patchCard\(card, p\)/.test(pf), 'a kept card is not patched in place');
  assert.ok(/if \(slot !== card\) grid\.insertBefore\(card, slot\)/.test(pf), 'a card already in place is moved anyway (and its ring reaped)');
});

ok('a comment replay lands in one write with one scroll', () => {
  const social = readFileSync(new URL('../src/social.js', import.meta.url), 'utf8');
  const add = social.slice(social.indexOf('function addCommentLines(lines)'), social.indexOf('function addCommentLine(who'));
  assert.ok(/createDocumentFragment\(\)/.test(add), 'replayed comments are appended (and measured) one at a time');
  assert.equal((add.match(/scrollTop =/g) || []).length, 1, 'a replay should scroll once');
  assert.ok(!/addCommentLine\(c\.who/.test(social), 'a replay loop still appends line by line');
});

console.log('\nthe windows move on the compositor (2026-09-26):');

ok('a window drag rides a transform and lands as left/top once', () => {
  const w = readFileSync(new URL('../src/windows.js', import.meta.url), 'utf8');
  const drag = w.slice(w.indexOf('function makeDraggable(el) {'), w.indexOf('// EVERY EDGE AND EVERY CORNER'));
  assert.ok(drag.length > 200, 'makeDraggable cannot be located — this check would pass on nothing');
  const move = drag.slice(drag.indexOf("el.addEventListener('pointermove'"), drag.indexOf('const end = '));
  // a rect read per move forced the layout the previous move had dirtied
  assert.ok(!/getBoundingClientRect/.test(move), 'the drag reads the window rect on every move again');
  assert.ok(!/style\.(left|top) =/.test(move), 'the drag lays the window out on every move again');
  assert.ok(/style\.transform = `translate3d\(/.test(move), 'the drag does not ride a transform');
  assert.ok(move.indexOf('tabs.aim(') < move.indexOf('style.transform'), 'the bar-under-cursor read comes after the write');
  const end = drag.slice(drag.indexOf('const end = '));
  assert.ok(/style\.transform = ''/.test(end) && /style\.left = nx/.test(end), 'the drag is never committed to left/top');
});

ok('a resize reads every window before writing any, and the class observer ignores no-ops', () => {
  const w = readFileSync(new URL('../src/windows.js', import.meta.url), 'utf8');
  const clamp = w.slice(w.indexOf('function clampAll() {'), w.indexOf("window.addEventListener('resize', clampAll)"));
  const lastRead = clamp.lastIndexOf('getBoundingClientRect'), firstWrite = clamp.indexOf('style.left =');
  assert.ok(lastRead > 0 && firstWrite > lastRead, 'clampAll interleaves reads and writes — a forced layout per window');
  assert.ok(/if \(now === klass\) return;/.test(w), 'every no-op class write repaints every tab strip');
  // and a monologue replay is one write
  assert.ok(/windows\?\.monoAppend\(d\.monologue \|\| \[\]\)/.test(readFileSync(new URL('../src/social.js', import.meta.url), 'utf8')),
    'the monologue replay appends line by line again');
});

console.log('\nthe board and the reader, patched and worked out (2026-09-27):');

ok('a move, a selection or a line of table talk patches the board rather than rebuilding it', () => {
  const c = readFileSync(new URL('../src/chess.js', import.meta.url), 'utf8');
  const render = c.slice(c.indexOf('  function render() {'), c.indexOf('  // The default seat'));
  assert.ok(render.indexOf("patchBoard(game, me, false)) return;") > 0
    && render.indexOf("patchBoard(game, me, false)) return;") < render.indexOf("grid.innerHTML = '';"),
    'render clears the grid before asking whether the board on screen can be patched');
  assert.ok(render.indexOf("patchBoard(doneSummary, me, true)) return;") > 0, 'the review board is rebuilt for every arrow press');
  // the build and the patch read one model, so they cannot drift apart
  assert.equal((c.match(/boardModel\(g, me, review\)/g) || []).length, 3, 'the board and its patch are worked out in two places');
  const patch = c.slice(c.indexOf('  function patchBoard('), c.indexOf('  function startClock('));
  assert.ok(/if \(el\.dataset\.key !== m\.key\) return false;/.test(patch), 'another game\'s board could be patched into this one');
  assert.ok(/grid\.childElementCount !== 1/.test(patch), 'a grid somebody else wrote into is patched rather than rebuilt');
  assert.ok(!/wire\(\)/.test(patch), 'a patch wires the board again — every click would land twice');
  assert.ok(/startClock\(el, m\.toMove, review\)/.test(patch), 'the running clock stays on the side that just moved');
});

ok('the reader works out how far the page travels instead of laying it out to ask', () => {
  const r = readFileSync(new URL('../src/reader.js', import.meta.url), 'utf8');
  const gaze = r.slice(r.indexOf('function applyGaze()'), r.indexOf('function setGaze('));
  assert.ok(!/offsetHeight/.test(gaze), 'the travel reads the frame it just resized — a forced layout of up to 20,000px');
  assert.ok(/frameH - \(viewH >= 0 \? viewH : view\.clientHeight\)/.test(gaze), 'the travel is not the written height less the window');
  assert.ok(/frameH = est;/.test(r) && /viewH = e\.contentRect\.height;/.test(r), 'the two heights are not kept');
});

{
  const { rowsBelow } = await import('../src/history.js');
  ok('while it performs, words said before it step back and words just said are seen', () => {
    assert.match(src, /function apply\(who, t\) \{\n    freshen\(t\);/); assert.match(src, /el\.classList\.remove\('fresh'\), Math\.max\(6000,/);
    assert.match(readFileSync(new URL('../styles.css', import.meta.url), 'utf8'), /body\.flowing-still > #chat-history:not\(\.fresh\) \{ opacity: 0; \}/);
  });
  ok('a reply too tall for its lane is read from its beginning, a row at a time, and ends on its last rows', () => {
    assert.equal(rowsBelow(9, 3, 0), 6, 'its first three rows are seen, six wait');
    assert.equal(rowsBelow(9, 3, 1), 6, 'the row being read is in the middle before it moves');
    assert.equal(rowsBelow(9, 3, 2), 5); assert.equal(rowsBelow(9, 3, 7), 0); assert.equal(rowsBelow(9, 3, 9), 0);
    assert.equal(rowsBelow(2, 3, 0), 0, 'one that fits never moves');
    const [first] = laid(63, [189], 0, false, 21, 126);        // nine rows, three seen, six waiting below
    assert.deepEqual([first.op, first.hidden, first.tf], [1, false, 'translateY(134.0px)'], 'its first row stands at the top of the lane, whole');
    assert.equal(first.clip, 'inset(0.0px 0px 126.0px 0px)');
    // a hand on the words takes over where they stand, and a new line or a line taken back ends it
    assert.equal((src.match(/stopScrollAnim\(\); takeOver\(\);/g) || []).length, 2, 'the wheel and the hand');
    let was = Infinity; for (let r = 0; r <= 30; r++) { const n = rowsBelow(30, 5, r); assert.ok(n <= was && was - n <= 1 || was === Infinity); was = n; } assert.equal(was, 0);
  });
}

console.log(`\n${passed} checks passed.`);
