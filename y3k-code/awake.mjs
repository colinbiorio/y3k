// AWAKE — this computer stays awake while there is work (0.3.52).
//
// Colin, 2026-12-24: "the most harmful glitch is that i keep leaving my
// computer running and i come back to see that the work has stopped for
// whatever reason". His Mac's own log said why: plugged in, it put itself to
// sleep about ten minutes after he last touched it. Claude Code holds a Mac
// awake only while a turn is thinking or a tool runs: not while a command or a
// helper works in the background, and not while keep going waits for the
// plan's limit to lift.
//
// So the engine holds it, with macOS's own tool (caffeinate), for as long as
// there is something to hold it for:
//
//   'work'  a turn is running: awake, on battery too.
//   'wait'  something runs in the background, or the engine is to go on by
//           itself later (keep going, a line armed for a limit's reset, burn),
//           or it can be reached from the person's other devices (far.mjs):
//           awake while it is plugged in. macOS does not count this one on
//           battery, where hours of waiting would only empty it; the page says
//           so then.
//
// The screen still goes to sleep: only the computer stays up. Closing the lid,
// or choosing Sleep, still puts it to sleep, and nothing here tries to stop
// that. caffeinate is tied to the engine's own process (-w), so an engine that
// is killed lets go too. One switch (`awake` in config.json, on unless it says
// off), in kode's context panel. On another system nothing is held, and the
// page offers no switch.
//
// AND IT SAYS WHEN THE COMPUTER SLEPT. It looks every half minute; a look that
// comes minutes late means the computer was asleep in between (the clock it
// reads counts the time asleep). If there was something to stay awake for, the
// engine is told from when to when (onSlept), once the computer has been up
// for a minute, so the naps of one night are said as one.

import { spawn, execFile } from 'node:child_process';
import { performance } from 'node:perf_hooks';

export const AWAKE_LOOK_MS = 30_000;     // how often it looks again by itself, whatever it has heard
export const AWAKE_LINGER_MS = 90_000;   // less to hold it for: held as it was this much longer (the next turn often follows at once)
export const AWAKE_GAP_MS = 90_000;      // a look this late, past its half minute: the computer slept in between
export const AWAKE_SETTLE_MS = 60_000;   // up again for this long before the sleep is said
const TOOL = '/usr/bin/caffeinate';
const RANK = { work: 2, wait: 1 };

// need(): { level: 'work' | 'wait', why } or null, from the engine. onChange(status): said to every page.
// onSlept({ from, to, held, plugged, on }): the computer slept from..to (ms) though there was something to stay awake for.
export function createAwake({ able = process.platform === 'darwin', on = () => true, need = () => null, onChange = () => {}, onSlept = () => {}, now = () => Date.now(),
  mono = () => performance.now(), pid = process.pid, start = (args) => spawn(TOOL, args, { stdio: 'ignore' }), power = readPower,
  lookMs = AWAKE_LOOK_MS, lingerMs = AWAKE_LINGER_MS, gapMs = AWAKE_GAP_MS, settleMs = AWAKE_SETTLE_MS } = {}) {
  let child = null;        // the caffeinate holding it now
  let held = null;         // 'work' | 'wait' | null: what it is held for
  let why = null;          // what the engine said there is to stay awake for
  let since = 0;           // when there was last as much to hold it for as it is held for (or when what holds it last changed)
  let plugged = null;      // true, false, or null when it could not be read
  let said = '';
  let over = false;
  let tick = null;         // { m, t, held, wanted }: the last look
  let gap = null;          // a sleep not yet said

  const status = () => ({ able: !!able, on: !!on(), held, why: held ? why : null, plugged: held ? plugged : null });
  const say = () => { const s = JSON.stringify(status()); if (s !== said) { said = s; try { onChange(status()); } catch { /* a page's trouble */ } } };
  function letGo() { const c = child; child = null; held = null; try { c?.kill(); } catch { /* it is gone */ } }
  function hold(level) {
    const old = child;
    let c = null;
    try { c = start(level === 'work' ? ['-i', '-s', '-w', String(pid)] : ['-s', '-w', String(pid)]); } catch { /* said as not held, below */ }
    child = c; held = c ? level : null;
    // one that ends by itself, or never began: not held, and the next look tries again
    const gone = () => { if (child === c) { child = null; held = null; say(); } };
    c?.on?.('error', gone); c?.on?.('exit', gone);
    c?.unref?.();
    try { old?.kill(); } catch { /* it is gone */ }   // (after the new one, so there is no moment with neither)
  }
  function look() {
    if (!able || over) return;
    const m = mono(), t = now();
    // a look that comes minutes late: the computer slept since the last one
    if (tick && m - tick.m > lookMs + gapMs) {
      if (gap) gap.to = t;
      else if (tick.wanted) gap = { from: tick.t, to: t, held: tick.held, plugged, on: tick.on };
    } else if (gap && t - gap.to >= settleMs) {
      const g = gap; gap = null;
      try { onSlept(g); } catch { /* said or not, the looking goes on */ }
    }
    let want = null;
    try { want = need(); } catch { want = null; }
    const wanted = want?.level && RANK[want.level] ? want.level : null;   // (read whatever the switch says: a sleep is said when it is off too)
    const level = on() ? wanted : null;
    const more = (RANK[level] || 0) - (RANK[held] || 0);
    if (level) why = want.why || null;
    if (!on()) { if (held) letGo(); since = t; }                                  // switched off: let go at once
    else if (more > 0) { hold(level); since = t; }                                // more to hold it for: at once
    else if (more === 0) since = t;                                               // as much as it is held for
    else if (t - since >= lingerMs) { if (level) hold(level); else letGo(); since = t; }   // less: after a while
    tick = { m, t, held, wanted: !!wanted, on: !!on() };
    say();
    if (held) power().then((p) => { if (p !== plugged) { plugged = p; if (!over) say(); } }).catch(() => {});
  }
  const timer = able ? setInterval(look, lookMs) : null;
  timer?.unref?.();
  return { status, look, dispose() { over = true; if (timer) clearInterval(timer); letGo(); } };
}

// Whether the Mac runs on its charger: true, false, or null when it does not say.
export function readPower(run = execFile) {
  return new Promise((resolve) => {
    try {
      run('/usr/bin/pmset', ['-g', 'batt'], { timeout: 5000 }, (err, out) => {
        const m = err ? null : /drawing from '(AC|Battery)/.exec(String(out));
        resolve(m ? m[1] === 'AC' : null);
      });
    } catch { resolve(null); }
  });
}

// "2:10 am", or "Dec 23, 11:14 pm" when it was another day than `ref`.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function clockOf(ms, ref = ms) {
  const d = new Date(ms), r = new Date(ref), h12 = d.getHours() % 12 || 12;
  const clock = `${h12}:${String(d.getMinutes()).padStart(2, '0')} ${d.getHours() < 12 ? 'am' : 'pm'}`;
  return d.getFullYear() === r.getFullYear() && d.getMonth() === r.getMonth() && d.getDate() === r.getDate() ? clock : `${MONTHS[d.getMonth()]} ${d.getDate()}, ${clock}`;
}
const span = (ms) => { const m = Math.max(1, Math.round(ms / 60_000)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`; };
// What the conversation is told after a sleep, in one line.
export function sleptLine({ from, to, held, plugged, on = true }) {
  const when = `This computer was asleep from ${clockOf(from, to)} to ${clockOf(to)} (${span(to - from)}), and nothing ran in that time.`;
  if (held === 'wait' && plugged === false) return `${when} It was on battery, where y3kode keeps it awake only while a turn is running: plugged in, it stays awake for work that waits too.`;
  if (held) return `${when} y3kode was keeping it awake, so the lid was closed, Sleep was chosen, or the battery ran out.`;
  if (!on) return `${when} Staying awake while there is work is switched off (the context panel in kode has the switch).`;
  return when;
}
