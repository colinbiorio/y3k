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

export const FLAG = 'y3k.computer';
export const MAX_STEPS = 30;
export const TRIGGER = /^\s*do\s*:\s*(.+)$/is;
// …and the spoken form, since a voice has no colon: "use my computer to …"
export const SPOKEN = /^\s*(?:please\s+)?use my computer to\s+(.+)$/is;

export const enabled = () => { try { return localStorage.getItem(FLAG) === '1'; } catch { return false; } };
export const setEnabled = (on) => { try { if (on) localStorage.setItem(FLAG, '1'); else localStorage.removeItem(FLAG); } catch { /* private mode */ } };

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
// onStep(view) hears each step: { phase, goal, i, max, shot, act?, say?, error?, missed? }
// phase: asking · looking · thinking · acting · missed, then one of done ·
// asked · stopped · declined · held · limit · failed. shot is the last picture ({ image, w, h }).
// (held: a question was waiting for the person, so y3kode did not act.)
// (missed: the act y3kode did not do, why, and its code, { act, why, code }: told at once, then
// carried by every view after it until the next act is shown.)
export function createComputerUse({ cmd, fetchFn = globalThis.fetch, keyFields = () => ({}), onSay = () => {}, onState = () => {}, onStep = () => {}, where = () => 'app', maxSteps = MAX_STEPS }) {
  let running = false;
  let stopNow = false;
  const via = () => { try { return where() === 'companion' ? 'companion' : 'app'; } catch { return 'app'; } };
  // the chat's and the room's own trouble never stops the work, nor changes how it ends
  const say = (line) => { try { onSay(line); } catch { /* the chat's own */ } };
  const state = (s) => { try { onState(s); } catch { /* the room's own */ } };

  async function run(goal) {
    if (running) { say('I am already using the computer. Say "stop" to stop me first.'); return { ok: false }; }
    running = true; stopNow = false;
    state('working');
    const steps = [];
    let i = 0, shot = null, missed = null;
    // the window's trouble never stops the work
    const tell = (phase, more = {}) => { try { onStep({ phase, goal, i, max: maxSteps, shot, ...(missed ? { missed } : {}), ...more }); } catch { /* the window's own */ } };
    const stopped = () => { say('Stopped.'); tell('stopped'); return { ok: false, stopped: true }; };
    const ENDED = { stopped: 'stopped', declined: 'declined', 'question-open': 'held' };
    const failed = (line, code = '') => { say(line); tell(Object.hasOwn(ENDED, code) ? ENDED[code] : 'failed', { error: line }); return { ok: false }; };
    try {
      const st = await cmd({ cmd: 'computer.status' });
      if (!st?.ok) return failed(absentLine(st, via()));
      if (!st.able) return failed('Using the computer works on macOS for now.');
      let asks = !st.granted;   // the first look asks on the computer (computer.mjs yes)
      for (i = 0; i < maxSteps; i++) {
        if (stopNow) return stopped();
        tell(asks ? 'asking' : 'looking');
        const look = await cmd({ cmd: 'computer.look' });
        asks = false;
        if (stopNow) {   // stopped while the computer asked or looked: whatever it answered, the run is over and its picture not kept
          if (look?.ok) { try { await cmd({ cmd: 'computer.stop' }); } catch { /* gone */ } }   // a yes given after the stop leaves no grant behind
          return stopped();
        }
        if (!look?.ok) return failed(honestLine(look, via()) || 'I could not see the screen.', look?.code);
        shot = { image: look.image, w: look.w, h: look.h };
        tell('thinking');
        let r;
        try {
          r = await fetchFn('/api/computer/step', {
            method: 'POST', headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ goal, steps, image: look.image, w: look.w, h: look.h, ...keyFields() }),
          }).then((x) => x.json());
        } catch { r = null; }
        if (stopNow) return stopped();   // stopped while it thought: whatever the answer, the person's stop is the end
        if (!r?.ok) return failed(r?.error || 'I could not think about the screen just now.');
        const s = r.step;
        if (s.say) say(s.say);
        if (s.action === 'done') { tell('done', { say: s.say }); return { ok: true, done: true }; }
        if (s.action === 'ask') { tell('asked', { say: s.say }); return { ok: true, asked: true }; }
        if (stopNow) return stopped();
        const act = { action: s.action, x: s.x, y: s.y, dy: s.dy, key: s.key, text: s.text, label: s.label, say: s.say };
        missed = null;   // a new step shown: the last one's trouble is behind it
        tell('acting', { act });
        const a = await cmd({ cmd: 'computer.act', action: s.action, ...(s.x != null ? { x: s.x } : {}), ...(s.y != null ? { y: s.y } : {}),
          ...(s.dy != null ? { dy: s.dy } : {}), ...(s.text ? { text: s.text } : {}), ...(s.key ? { key: s.key } : {}), ...(s.label ? { label: s.label } : {}) });
        steps.push({ did: `${s.action}${s.label ? ' ' + s.label : ''}${s.action === 'type' ? ` "${String(s.text).slice(0, 60)}"` : ''}${s.key ? ' ' + s.key : ''}`, ok: !!a?.ok, why: a?.error || '' });
        if (!a?.ok && FATAL.includes(a?.code)) return failed(honestLine(a, via()) || 'Stopped.', a.code);
        // one that did not go through: the presence reads why in its steps, and the person on the window
        if (!a?.ok) { missed = { act, why: String(a?.error || ''), code: String(a?.code || '') }; tell('missed', { act }); }
        // a moment for the screen to answer before the next picture
        await new Promise((go) => setTimeout(go, s.action === 'type' || s.action === 'key' ? 500 : 900));
      }
      say(`I stopped after ${maxSteps} steps so you can look. Ask again to go on.`);
      tell('limit');
      return { ok: false, limit: true };
    } catch (e) {
      // (an answer of an odd shape, say: the window is told, never left on its last step, and the console keeps what broke)
      try { console.warn('[komputer] the run broke:', e); } catch { /* no console */ }
      return failed('Something on this page went wrong, so I stopped. Ask again to go on.');
    } finally {
      running = false;
      state('idle');
    }
  }

  async function stop() {
    stopNow = true;
    try { await cmd({ cmd: 'computer.stop' }); } catch { /* the engine may be gone */ }
  }

  return { run, stop, running: () => running };
}
