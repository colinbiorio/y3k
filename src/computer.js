// computer.js — YOUR ORB, USING YOUR COMPUTER. The page's half of it.
//
// Colin, 2026-10-19: "give option for full control over computer with your orb
// as a transparent entity with its own cursor that floats around showing what
// is being accessed / clicked / interacted with."
//
// The loop, one step at a time:
//   look   y3kode takes a picture of the main screen (computer.look)
//   think  the presence, on its own brain, picks ONE action (/api/computer/step)
//   act    y3kode shows it on screen (the y3k app's overlay) and does it
// until the presence says it is done, asks something, a step limit is reached,
// or the person stops it (Esc on the computer, the stop here, or the app menu).
//
// What it may never do on its own is in the step's instructions (no passwords,
// payments, sending or deleting unless the goal says so; ask instead), and what
// it does is allowed on the computer first: y3kode asks in a native dialog the
// first time, and again after ten idle minutes (y3k-code/computer.mjs).
//
// Off unless switched on in Settings (localStorage 'y3k.computer' = '1'), and
// started from the chat by a message beginning "do:" ("do: open my calendar"),
// or said or typed as "use my computer to …".
//
// Shown as it goes (Colin, 6 Dec 2026: "show what it's doing from a y3k
// window"): each step is told to onStep, and screen-card.js draws it in the
// room: the picture it looked at, a ring where it acts, its words, and a stop.
// Until the computer has said yes (computer.mjs, again after ten idle
// minutes), the window says where the question is. The page never answers it.
// (y3kode 0.3.36) Nor does it act while any question is waiting for the
// person: y3kode refuses the act ('question-open'), and the run ends there,
// saying so, until they have answered it and ask again.
// (15 Dec 2026) A step that did not go through is said on the window too, and
// stays said until the next step is shown; a run that breaks on this page ends
// saying so, never frozen on its last step.
// (15 Dec 2026) Switched off in Settings in the middle of a run, it stops: the
// switch tells the room (onSwitched), and the room stops the run through its
// window, as "stop" in the chat does; switched off in another tab or window of
// this browser, it is heard here too. "stop" stops a run going on whether or
// not the switch is still on, and a "do:" while it is still stopping is told so.
// A stop while the presence thinks cuts its thinking short, so the stop lands at once.
// (y3kode 0.3.41) A stop on the computer (Esc on the y3k app's bar, or its menu)
// is not heard by this page, so each run carries the ticket y3kode gives it
// (computer.status): after such a stop y3kode answers that run's next look or
// act with stopped, never asking again, and while the presence thinks the page
// asks y3kode every POLL_MS whether its run was ended, and ends it at once. A
// "do:" meanwhile asks too (for ASK_MS at most). Nothing more is sent: y3kode
// stopped already, and another stop could end a run begun since. A y3kode
// started again since never gave the ticket: the run ends saying so, not as a
// stop. A y3kode from before gives no ticket, and is sent none.
// (y3kode 0.3.43) Nor does it hear that macOS may be asking the person (the
// first time the app drives System Events, a step's empty keystroke waits on
// macOS's question: computer.mjs probe), which the y3k app's bar says. So
// while a step is under way the page asks y3kode every POLL_MS (one question
// at a time) whether it does, and the window says so until an answer comes. A
// y3kode from before does not say, and is not asked.

export const FLAG = 'y3k.computer';
export const MAX_STEPS = 30;
export const POLL_MS = 1500;   // (0.3.41) while the presence thinks, how often y3kode is asked whether the run was stopped there (0.3.43: and while a step is under way, whether macOS may be asking)
export const ASK_MS = 2000;    // (0.3.41) how long a "do:" while komputer is busy waits for y3kode's answer
export const RESTARTED_LINE = 'y3kode stopped or restarted, so this run ended. Ask again to go on.';   // (0.3.41) y3kode's own words for it too
export const TRIGGER = /^\s*do\s*:\s*(.+)$/is;
// …and the spoken form, since a voice has no colon: "use my computer to …"
export const SPOKEN = /^\s*(?:please\s+)?use my computer to\s+(.+)$/is;

export const enabled = () => { try { return localStorage.getItem(FLAG) === '1'; } catch { return false; } };
// Who hears the switch (the room's lines, createComputerChat below, stop a run going on when it is switched off;
// Settings shows it). → a function that stops listening
const switched = new Set();
const tellSwitched = (on) => { for (const fn of [...switched]) { try { fn(on); } catch { /* one listener's trouble is its own */ } } };
export const onSwitched = (fn) => { if (typeof fn !== 'function') return () => {}; listen(); switched.add(fn); return () => { switched.delete(fn); }; };
export const setEnabled = (on) => {
  try { if (on) localStorage.setItem(FLAG, '1'); else localStorage.removeItem(FLAG); } catch { /* private mode */ }
  // told even when the flag could not be kept: switched off is off
  tellSwitched(!!on);
};
// …and switched in another tab or window of this browser: storage events reach the OTHER pages of this site, so this
// one hears it as if switched here (a whole store cleared is switched off). → true when it was the switch
function heardElsewhere(e) {
  if (e?.key !== FLAG && e?.key !== null) return false;
  try { if (e.storageArea && e.storageArea !== globalThis.localStorage) return false; } catch { /* no store to tell it from */ }
  tellSwitched(e.key === FLAG && e.newValue === '1');
  return true;
}
// (listened for once, from the first listener on a page that has a window)
let listening = false;
function listen() {
  const w = globalThis.window;
  if (listening || typeof w?.addEventListener !== 'function') return;
  listening = true;
  w.addEventListener('storage', heardElsewhere);
}

// What a chat line asks the orb to do on the computer, or null.
export function goalOf(text) {
  const t = String(text || '');
  const m = TRIGGER.exec(t) || SPOKEN.exec(t);
  return m ? m[1].trim().slice(0, 600) : null;
}

// The engine's words name "the y3k app". A y3kode started from Terminal is not
// that app: macOS asks the app it runs in, so the words say so there.
export function honestLine(res, where = 'app') {
  const e = String(res?.error || '');
  if (where !== 'companion') return e;
  if (res?.code === 'no-picture' && /Screen Recording/.test(e)) return 'The screen could not be captured. Give the app y3kode runs in (Terminal, if you started it there) Screen Recording in System Settings → Privacy & Security, then ask again.';
  // (0.3.39) the first time, macOS asks the person; only y3kode's empty keystroke waits on its question
  if (res?.code === 'no-access' && res?.need === 'automation' && res?.asking) return 'Nothing was done: macOS may be asking whether the app y3kode runs in (Terminal, if you started it there) can control System Events (no answer came within 15 seconds). If it is, answer it yourself, then ask again.';
  // (0.3.38) typing and keys need the app allowed to control System Events, under Automation
  if (res?.code === 'no-access' && res?.need === 'automation') return 'macOS blocked it: let the app y3kode runs in (Terminal, if you started it there) control System Events in System Settings → Privacy & Security → Automation, then ask again.';
  if (res?.code === 'no-access') return 'macOS blocked it: give the app y3kode runs in (Terminal, if you started it there) Accessibility in System Settings → Privacy & Security, then ask again.';
  return e;
}
// …and when there is no y3kode to reach at all
function absentLine(st, where) {
  if (st?.code === 'unpaired' && where === 'companion') return 'y3kode is not connected in this browser yet. Open kode once to connect it, then ask again.';
  if (st?.code === 'offline' || st?.code === 'unpaired') return 'I can only use the computer through the y3k app or y3kode on it. Open the y3k app, or start y3kode, and ask again.';
  return st?.error || 'y3kode does not know how to do that yet: update it in Settings → Brain.';
}
const FATAL = ['declined', 'stopped', 'no-access', 'unsupported', 'question-open'];

// where() says how this page reaches y3kode: 'app' (the y3k app) or
// 'companion' (y3kode started on this computer, paired with the browser).
// onStep(view) hears each step: { phase, goal, i, max, shot, act?, say?, error?, missed?, why?, osAsks? }
// phase: asking · looking · thinking · acting · missed, then one of done ·
// asked · stopped · declined · held · limit · failed. shot is the last picture ({ image, w, h }).
// (held: a question was waiting for the person, so y3kode did not act.)
// (why: 'restarted' on a stopped view: y3kode started again since the run began, so it ended; the one before may
// have been shut down first, as by the app's "Stop every coding session", so the words say both. 0.3.41)
// (missed: the act y3kode did not do, why, and its code, { act, why, code }: told at once, then
// carried by every view after it until the next act is shown.)
// (osAsks: true, 0.3.43: macOS may be asking the person, by the run's last word on it: the step shown waits on its
// question, or did when that word came. Carried by every view from then until the next act is shown; an end y3kode
// gives a step that is not a stop does not carry it: its own words say what there is to say, as at 15 s.)
export function createComputerUse({ cmd, fetchFn = globalThis.fetch, keyFields = () => ({}), onSay = () => {}, onState = () => {}, onStep = () => {}, where = () => 'app', maxSteps = MAX_STEPS, pollMs = POLL_MS, askMs = ASK_MS }) {
  let running = false;
  let stopNow = false;
  let thinking = null;   // (15 Dec 2026) the step the presence is thinking about: a stop cuts it short, so it lands at once
  let ticket = null;     // (0.3.41) this run's ticket from y3kode, carried on its looks and acts: a stop on the computer ends it
  let there = '';        // (0.3.41) why this run ended on the computer ('stopped', 'restarted'): y3kode stopped already, so the page sends no stop
  // (0.3.41) a bad one is taken as none given: asked without end, or a "do:" that never waits (a timer past
  // 2^31 - 1 ms fires at once)
  const pollEvery = Number.isFinite(pollMs) && pollMs >= 1 && pollMs <= 2 ** 31 - 1 ? pollMs : POLL_MS;
  const askFor = Number.isFinite(askMs) && askMs >= 1 && askMs <= 2 ** 31 - 1 ? askMs : ASK_MS;
  const via = () => { try { return where() === 'companion' ? 'companion' : 'app'; } catch { return 'app'; } };
  // the chat's and the room's own trouble never stops the work, nor changes how it ends
  const say = (line) => { try { onSay(line); } catch { /* the chat's own */ } };
  const state = (s) => { try { onState(s); } catch { /* the room's own */ } };
  // (0.3.41) what y3kode says of the run with this ticket: whether it ended on the computer, and why ('stopped', a stop
  // there, or 'restarted', y3kode started again since; '' unless y3kode surely says so), and (0.3.43) whether a step
  // waits on macOS's question (asking: the yes or no y3kode says; null when no answer of its own came, or one that
  // does not say: silence is not a no)
  async function aboutRun(t) {
    try {
      const st = await cmd({ cmd: 'computer.status', run: t });
      if (st?.ok !== true) return { why: '', asking: null };
      return { why: st.ended === true ? (st.why === 'restarted' ? 'restarted' : 'stopped') : '', asking: typeof st.asking === 'boolean' ? st.asking : null };
    } catch { return { why: '', asking: null }; }
  }
  const endedThere = async (t) => (await aboutRun(t)).why;
  // what came within ms, else '' (an answer that does not come in time, or a fault, is none)
  function soon(p, ms) {
    let timer = null;
    const late = new Promise((go) => { timer = setTimeout(() => go(''), ms); });
    return Promise.race([Promise.resolve(p).catch(() => ''), late]).finally(() => clearTimeout(timer));
  }
  // the run with this ticket ends as for a stop here, but nothing is sent: y3kode's stop already ended every run then
  // going on, and another now could end one begun since
  function halt(t, why) {
    if (!t || t !== ticket || stopNow) return;
    stopNow = true; there = why === 'restarted' ? 'restarted' : 'stopped';
    try { thinking?.abort(); } catch { /* nothing to cut */ }
  }
  // while the presence thinks, and (0.3.43) while a step is under way, y3kode is asked every pollMs (one question at a
  // time): a run ended there ends here, and heard(asking) hears each other answer of y3kode's own that comes while it
  // still asks (no answer says nothing: what was heard before stands)
  // → stops asking
  function watch(t, heard = null) {
    let timer = null, done = false;
    const next = () => { if (!done) timer = setTimeout(async () => { const r = await aboutRun(t); if (r.why) halt(t, r.why); else if (!done && r.asking !== null) heard?.(r.asking); next(); }, pollEvery); };
    next();
    return () => { done = true; clearTimeout(timer); };
  }

  async function run(goal) {
    if (running) {
      // (0.3.41) ended on the computer while this page was not asking: asked now (for askMs at most: a y3kode that does
      // not answer leaves it told it is busy), it ends at once; and what is said is what holds once the answer comes
      const t = ticket;
      const why = !stopNow && t ? await soon(endedThere(t), askFor) : '';
      if (why && running && ticket === t && !stopNow) {
        halt(t, why);
        say(why === 'restarted' ? 'y3kode stopped or restarted, so this run is ending. Ask again in a moment.' : 'It was stopped on the computer, so it is ending. Ask again in a moment.');
        return { ok: false };
      }
      say(!running ? 'That run has just ended. Ask again to go on.' : stopNow ? 'I am still stopping. Ask again in a moment.' : 'I am already using the computer. Say "stop" to stop me first.');
      return { ok: false };
    }
    running = true; stopNow = false; there = ''; ticket = null;
    state('working');
    const steps = [];
    let i = 0, shot = null, missed = null;
    // (0.3.43) macOS may be asking: heard while a step is under way, or said by y3kode's own answer for it. Every view
    // carries it from then until the next step is shown, so the window knows it at whatever end comes (the window
    // keeps none of it: an end says it when its own view does)
    let osAsks = false;
    // the window's trouble never stops the work
    const tell = (phase, more = {}) => { try { onStep({ phase, goal, i, max: maxSteps, shot, ...(missed ? { missed } : {}), ...(osAsks ? { osAsks: true } : {}), ...more }); } catch { /* the window's own */ } };
    // (0.3.41) a run that ended because y3kode started again is said so, on the window too (shut down first, or restarted)
    const stopped = () => {
      const restarted = there === 'restarted';
      say(restarted ? RESTARTED_LINE : 'Stopped.');
      tell('stopped', restarted ? { why: 'restarted' } : {});
      return { ok: false, stopped: true };
    };
    const ENDED = { stopped: 'stopped', declined: 'declined', 'question-open': 'held' };
    const failed = (line, code = '', why = '') => { say(line); tell(Object.hasOwn(ENDED, code) ? ENDED[code] : 'failed', { error: line, ...(why === 'restarted' ? { why } : {}) }); return { ok: false }; };
    try {
      const st = await cmd({ cmd: 'computer.status' });
      if (!st?.ok) return failed(absentLine(st, via()));
      if (!st.able) return failed('Using the computer works on macOS for now.');
      // (0.3.41) y3kode's ticket for this run (one from before gives none, and is sent none: it refuses a field it does not know)
      ticket = typeof st.run === 'string' && st.run.length <= 40 ? st.run : null;
      const mine = ticket ? { run: ticket } : {};
      // (0.3.43) a y3kode that says whether macOS may be asking (asking, in its status) is asked while a step is under way
      const hears = !!ticket && typeof st.asking === 'boolean';
      let asks = !st.granted;   // the first look asks on the computer (computer.mjs yes)
      for (i = 0; i < maxSteps; i++) {
        if (stopNow) return stopped();
        tell(asks ? 'asking' : 'looking');
        const look = await cmd({ cmd: 'computer.look', ...mine });
        asks = false;
        if (stopNow) {   // stopped while the computer asked or looked: whatever it answered, the run is over and its picture not kept
          if (look?.ok && !there) { try { await cmd({ cmd: 'computer.stop' }); } catch { /* gone */ } }   // a yes given after the stop leaves no grant behind
          return stopped();
        }
        if (!look?.ok) return failed(honestLine(look, via()) || 'I could not see the screen.', look?.code, look?.why);
        shot = { image: look.image, w: look.w, h: look.h };
        tell('thinking');
        let r;
        thinking = typeof AbortController === 'function' ? new AbortController() : null;
        const unwatch = ticket ? watch(ticket) : null;   // (0.3.41) a stop on the computer meanwhile ends it at once
        try {
          r = await fetchFn('/api/computer/step', {
            method: 'POST', headers: { 'content-type': 'application/json' }, ...(thinking ? { signal: thinking.signal } : {}),
            body: JSON.stringify({ goal, steps, image: look.image, w: look.w, h: look.h, ...keyFields() }),
          }).then((x) => x.json());
        } catch { r = null; } finally { thinking = null; unwatch?.(); }
        if (stopNow) return stopped();   // stopped while it thought: whatever the answer, the person's stop is the end
        if (!r?.ok) return failed(r?.error || 'I could not think about the screen just now.');
        const s = r.step;
        if (s.say) say(s.say);
        if (s.action === 'done') { tell('done', { say: s.say }); return { ok: true, done: true }; }
        if (s.action === 'ask') { tell('asked', { say: s.say }); return { ok: true, asked: true }; }
        if (stopNow) return stopped();
        const act = { action: s.action, x: s.x, y: s.y, dy: s.dy, key: s.key, text: s.text, label: s.label, say: s.say };
        missed = null; osAsks = false;   // a new step shown: the last one's trouble is behind it, and what was heard for it
        tell('acting', { act });
        // (0.3.43) while it is under way y3kode is asked whether it waits on macOS's question (its empty keystroke,
        // computer.mjs probe): the window says so until an answer comes, as the y3k app's bar does, and what is heard
        // once the person has stopped it is not told (a stop ends the keystroke, which is no answer from macOS)
        const unhear = hears
          ? watch(ticket, (on) => { if (on !== osAsks && !stopNow) { osAsks = on; tell('acting', { act }); } })
          : null;
        let a;
        try {
          a = await cmd({ cmd: 'computer.act', action: s.action, ...(s.x != null ? { x: s.x } : {}), ...(s.y != null ? { y: s.y } : {}),
            ...(s.dy != null ? { dy: s.dy } : {}), ...(s.text ? { text: s.text } : {}), ...(s.key ? { key: s.key } : {}), ...(s.label ? { label: s.label } : {}), ...mine });
        } finally { unhear?.(); }
        // what was heard may be a moment old, and y3kode's answer is sure: a step that went through waits on no question
        // (said during a stop too, so the end does not say one is left), and one stopped while its empty keystroke waited
        // says macOS may still be asking, heard before or not (a stop does not take that question back). With no answer
        // of y3kode's (it restarted, or could not be reached: the page's own 'offline' or 'unpaired', or none at all)
        // nothing is sure, so what was heard stands: the step is said as one that may not have gone through, and an
        // end that comes before another step is shown still says macOS may be asking
        const none = !a || a.code === 'offline' || a.code === 'unpaired';
        const left = none ? osAsks : hears && !a.ok && a.asking === true;
        if (left !== osAsks) { osAsks = left; tell('acting', { act }); }
        steps.push({ did: `${s.action}${s.label ? ' ' + s.label : ''}${s.action === 'type' ? ` "${String(s.text).slice(0, 60)}"` : ''}${s.key ? ' ' + s.key : ''}`, ok: !!a?.ok, why: a?.error || '' });
        if (!a?.ok && FATAL.includes(a?.code)) {
          // an end with y3kode's own why says it in those words (no answer within its time names macOS's question),
          // so its view does not carry it, and the window does not say it twice; a stop's has no such words, and does
          if (a.code !== 'stopped') osAsks = false;
          return failed(honestLine(a, via()) || 'Stopped.', a.code, a.why);
        }
        // one that did not go through: the presence reads why in its steps, and the person on the window
        if (!a?.ok) { missed = { act, why: String(a?.error || ''), code: String(a?.code || '') }; tell('missed', { act }); }
        // a moment for the screen to answer before the next picture
        await new Promise((go) => setTimeout(go, s.action === 'type' || s.action === 'key' ? 500 : 900));
      }
      if (stopNow) return stopped();   // a stop (or y3kode's) during the last step is said as one, not as the step limit
      say(`I stopped after ${maxSteps} steps so you can look. Ask again to go on.`);
      tell('limit');
      return { ok: false, limit: true };
    } catch (e) {
      // (an answer of an odd shape, say: the window is told, never left on its last step, and the console keeps what broke)
      try { console.warn('[komputer] the run broke:', e); } catch { /* no console */ }
      return failed('Something on this page went wrong, so I stopped. Ask again to go on.');
    } finally {
      running = false; ticket = null;
      state('idle');
    }
  }

  async function stop() {
    stopNow = true;
    try { thinking?.abort(); } catch { /* nothing to cut */ }
    try { await cmd({ cmd: 'computer.stop' }); } catch { /* the engine may be gone */ }
  }

  return { run, stop, running: () => running };
}

// (15 Dec 2026) The room's own lines for komputer (main.js): "stop" typed or said stops a run going on, whatever the
// switch, through its window, so the window says Stopping… as for its own stop (with no run on the window yet, the
// loop is stopped here); "do: …" starts one while komputer is switched on; and switched off in the middle of a run (in
// Settings, or in another tab or window of this browser), it stops, and the window says why.
// use: createComputerUse's; card: the window (createScreenCard's: stop(why) → false when it shows no run);
// isOn: the switch; caption(text, who): the chat's.
// → { line(text) → true when the line was komputer's, stopLine(text) → true when it was a "stop" that stopped a run (kode's
// talk to the presence asks it: main.js), stop(why) → false when there was no run, close() stops listening }
const STOP_LINE = /^\s*(stop|stop it|enough)\s*[.!]?\s*$/i;
export function createComputerChat({ use, card, isOn = enabled, caption = () => {} }) {
  const tell = (text, who) => { try { caption(text, who); } catch { /* the chat's own */ } };
  function stop(why = '') {
    if (!use.running()) return false;
    let shown = false;
    try { shown = card?.stop?.(why) === true; } catch { /* the window's own */ }
    if (!shown) use.stop();
    tell(why ? `${why}: stopping.` : 'stopping.', 'y3k');
    return true;
  }
  const stopLine = (text) => STOP_LINE.test(String(text ?? '')) && stop();
  function line(text) {
    if (stopLine(text)) return true;
    if (!isOn()) return false;
    const goal = goalOf(text);
    if (!goal) return false;
    tell(text, 'you');
    use.run(goal);
    return true;
  }
  const close = onSwitched((on) => { if (!on) stop('switched off'); });
  return { line, stopLine, stop, close };
}
