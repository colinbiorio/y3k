// ONE CHIP AT A TIME (7 Dec 2026, the review of the hands). A chip is a toast
// that waits for the person's tap: a page Orion wants to read (reading.js
// askLine), a site it wants to open (open-sites.js). They all shared the one
// toast, and every toast took it over: a read chip was replaced at once by the
// open chip after it, a voice notice wiped a chip that was waiting, and a tap
// meant for one chip could land on the next as it appeared. Now the chips
// wait in line and show one at a time, each for its time or until it is
// tapped. A plain notice that comes while one shows waits until the line is
// done (only the newest is kept), and a tap in the first moments after a chip
// appears is taken as meant for the one before it, and does nothing.

const SETTLE_MS = 400;   // how long a new chip ignores a tap

// show(label, tap): put the chip up, a tap on it calls tap(). hide(): take it
// down. now, wait, clear: the clock, for tests.
export function createChips({ show, hide, now = () => Date.now(), wait = (fn, ms) => setTimeout(fn, ms), clear = (t) => clearTimeout(t), settleMs = SETTLE_MS }) {
  const line = [];      // waiting: { label, ms, go }
  let cur = null;       // the one showing
  let at = 0;           // when it appeared
  let timer = 0;
  let after = null;     // the newest plain notice that came while a chip showed
  function next() {
    clear(timer);
    cur = line.shift() || null;
    if (!cur) {
      hide();
      if (after) { const a = after; after = null; a(); }
      return;
    }
    at = now();
    show(cur.label, tap);
    timer = wait(() => { cur = null; next(); }, cur.ms);
  }
  function tap() {
    if (!cur || now() - at < settleMs) return;   // meant for the chip before it
    const c = cur;
    cur = null;
    try { c.go(); } finally { next(); }
  }
  return {
    // a chip: label, how long it waits for a tap, and what the tap does
    add(label, ms, go) { line.push({ label, ms, go }); if (!cur) next(); },
    showing: () => !!cur,
    // a plain notice, while a chip shows: kept (the newest only) and shown
    // once the line is done. → whether it was kept (false: show it now)
    hold(fn) { if (!cur) return false; after = fn; return true; },
  };
}
