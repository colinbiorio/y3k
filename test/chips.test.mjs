// ONE CHIP AT A TIME (7 Dec 2026, the review of the hands). A chip is a toast
// that waits for the person's tap: a page Orion wants to read, a site it wants
// to open. They shared the one toast, so a reply that asked for both showed
// the read chip and replaced it at once with the open chip, any other toast
// wiped a chip that was waiting, and a tap meant for one chip could land on
// the next one as it appeared. src/chips.js lines them up.
// Run: node test/chips.test.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createChips } from '../src/chips.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };

// a toast on a clock moved by hand
function rig() {
  const log = { shown: [], hidden: 0, tap: null, went: [], notices: [] };
  let t = 0;
  const timers = [];
  const chips = createChips({
    show: (label, tap) => { log.shown.push(label); log.tap = tap; },
    hide: () => { log.hidden += 1; log.tap = null; },
    now: () => t,
    wait: (fn, ms) => { const x = { fn, at: t + ms, done: false }; timers.push(x); return x; },
    clear: (x) => { if (x) x.done = true; },
  });
  const advance = (ms) => {
    t += ms;
    for (const x of timers) if (!x.done && x.at <= t) { x.done = true; x.fn(); }
  };
  return { chips, log, advance, showing: () => log.shown.at(-1) };
}

console.log('the chips (src/chips.js):');

await ok('a read chip and an open chip from one reply show one after the other, neither lost', () => {
  const { chips, log, advance, showing } = rig();
  chips.add('Orion wants to read x.example/a. Tap to let it.', 12000, () => log.went.push('read'));
  chips.add('Tap to open www.instagram.com', 12000, () => log.went.push('open'));
  assert.equal(showing(), 'Orion wants to read x.example/a. Tap to let it.', 'the second chip took the first one\'s place');
  advance(1000);
  log.tap();
  assert.deepEqual(log.went, ['read']);
  assert.equal(showing(), 'Tap to open www.instagram.com', 'the next chip never showed');
  // untapped, it waits out its time and the toast is put away
  advance(12000);
  assert.deepEqual(log.went, ['read'], 'a chip nobody tapped went anyway');
  assert.equal(log.hidden, 1);
  assert.equal(chips.showing(), false);
});

await ok('a tap in the moment a chip appears is taken as meant for the one before it, and does nothing', () => {
  const { chips, log, advance } = rig();
  chips.add('one', 12000, () => log.went.push('one'));
  chips.add('two', 12000, () => log.went.push('two'));
  advance(500);
  log.tap();                // the person taps "one"
  log.tap();                // …and again, as "two" takes its place
  assert.deepEqual(log.went, ['one'], 'a tap meant for one chip approved the next');
  advance(399);
  log.tap();
  assert.deepEqual(log.went, ['one']);
  advance(2);
  log.tap();
  assert.deepEqual(log.went, ['one', 'two']);
});

await ok('a plain notice while a chip waits comes after the chips, the newest only; with none waiting it shows at once', () => {
  const { chips, log, advance } = rig();
  assert.equal(chips.hold(() => log.notices.push('early')), false, 'a notice with no chip up was held');
  chips.add('one', 12000, () => {});
  assert.equal(chips.hold(() => log.notices.push('voice paused')), true);
  assert.equal(chips.hold(() => log.notices.push('budget')), true);
  assert.deepEqual(log.notices, [], 'a notice took the chip\'s place');
  advance(12000);
  assert.deepEqual(log.notices, ['budget']);
});

console.log('\nthe room (src/main.js):');

await ok('every chip goes through the one line, and a toast waits for it', () => {
  const main = read('src/main.js');
  assert.equal((main.match(/chip: \(label, go\) => chipLine\(\)\.add\(label, 12000, go\)/g) || []).length, 3, 'the reads, the sites and the names do not share the line');
  assert.match(main, /function toast\(msg, ms = 3200\) \{\n  if \(chipLine\.q\?\.hold\(\(\) => toast\(msg, ms\)\)\) return;/, 'a toast takes a chip\'s place');
  assert.match(main, /function toastTo\(msg, ms, go\) \{\n  toast\(msg, ms\);\n  if \(chipLine\.q\?\.hold\(\(\) => toastTo\(msg, ms, go\)\)\) return;/, 'a toast with a click takes a chip\'s place');
  assert.match(main, /function chipLine\(\) \{\n  return chipLine\.q \|\|= createChips\(\{/);
});

console.log(`\n${passed} passed`);
