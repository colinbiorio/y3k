// screen-card.js — WHAT IT DOES ON YOUR COMPUTER, IN A WINDOW OF ITS ROOM.
//
// Colin, 6 Dec 2026: "'komputer' mode is supposed to give the ai access to the
// user's computer and show what it's doing from a y3k window".
//
// The page's loop (computer.js) tells this window each step as it happens
// (onStep): the picture of the screen it looked at, a ring on that picture
// where it is about to act, what it says about the step, how far it has gone,
// and a stop. Until the computer has said yes, the window says where the
// question is (y3kode's approval window, or the y3k app's own dialog). It
// never answers it: trust is granted on the machine, never in the page
// (CODE.md). When the work ends, the window says how, for a while, then goes.
// (15 Dec 2026) A step y3kode did not do is said, with y3kode's why, until the
// next step is shown ("may not have gone through" when it may have run in
// part); and "stop" typed or said in the chat stops it from here, as its own
// stop does, so the window says Stopping… for either, and each stop is sent.
// (21 Dec 2026) Whether it went through is said before the step's own words,
// so the cut at the window's last line can never be what hides it.
// (y3kode 0.3.43) While a step waits on macOS's own question (the first time
// the app drives System Events, macOS asks the person), the window says macOS
// may be asking and that the answer is theirs, with the step that waits; a
// stop then leaves that question up, so Stopping… and an end where the run
// broke off (stopped, could not go on, the step limit) say it may be asking
// still. Each view says it for itself (osAsks); the window keeps none of it.
//
// Everything it shows is text (textContent) or a JPEG picture as y3kode's look
// makes it (a base64 data address, never a link), and the ring is placed by
// numbers checked here.

import { DEFAULT_PRESENCE_NAME } from './presence-name.mjs';

export const PIC_H = 260;              // the tallest the picture is drawn (px): a portrait screen is drawn narrower
// The picture's width: the card's, at most PIC_H tall, and smaller on a short window, so that the words and
// the stop under it (PIC_ROOM, with the card's place and the room's bars) stay on screen.
export const PIC_ROOM = 200;
export const picWidth = (w, h) => `min(100%, ${Math.round((PIC_H * w) / h)}px, calc((100vh - var(--hole-t, 0px) - var(--hole-b, 0px) - ${PIC_ROOM}px) * ${+(w / h).toFixed(4)}))`;
export const SHOT_MAX = 5_000_000;     // the server's own cap on the picture (server.mjs /api/computer/step)
export const ENDS = new Set(['done', 'asked', 'stopped', 'declined', 'held', 'limit', 'failed']);
const RUN = new Set(['asking', 'looking', 'thinking', 'acting', 'missed']);
// (15 Dec 2026) why a stop came, when it changes what the person does next: komputer switched off cannot be asked
// again until it is switched on (computer.js createComputerChat)
const STOPPED_BY = { 'switched off': 'Switched off: it will not act again until you switch it on and ask.' };
// (0.3.41) y3kode started again, so the run ended, shut down first or restarted (the page's own words, computer.js
// RESTARTED_LINE)
const RESTARTED = 'y3kode stopped or restarted, so this run ended. Ask again to go on.';
// (y3kode 0.3.43) a step waits on macOS's own question (the first time the app drives System Events, macOS asks the
// person): the answer is theirs, and nothing is done until it comes (none within 15 seconds ends the run, saying so)
const OS_ASKS = {
  app: 'If it asks whether the y3k app may control System Events, the answer is yours. Nothing is done until then.',
  companion: 'If it asks whether the app y3kode runs in (Terminal, if you started it there) may control System Events, the answer is yours. Nothing is done until then.',
};
// …and a stop then leaves macOS's question up: y3kode cannot take it back
const OS_LEFT = 'macOS may still be asking you something: the answer is yours.';
// …said too at an end where the run broke off, when that end's own view carries it (y3kode restarted or went out of
// reach while the step waited, say); an end the run came to (done, its own question) or one the computer's own question
// made (declined, held) says its own words only
const OS_ENDS = new Set(['stopped', 'failed', 'limit']);
const B64 = /^[A-Za-z0-9+/]+={0,2}$/;
const AT = new Set(['click', 'double', 'right', 'move', 'scroll']);   // the actions that have a place on the picture

// one line, with no control or format characters (a right-to-left override cannot turn it around)
const oneLine = (s, n) => {
  const t = String(s ?? '').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, ' ').replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t;
};

// The picture the window may show: base64 JPEG only (computer.mjs takes it
// with screencapture -t jpg), as a data address. Anything else shows nothing.
export function shotSrc(image) {
  if (typeof image !== 'string' || image.length < 8 || image.length > SHOT_MAX || !image.startsWith('/9j/') || !B64.test(image)) return '';
  return 'data:image/jpeg;base64,' + image;
}

// Where the ring goes: percent of the picture, for an action that has a place
// on it and a place inside it. null otherwise.
export function ringAt(act, shot) {
  if (!act || !AT.has(act.action) || !shot) return null;
  const w = Number(shot.w), h = Number(shot.h), x = Number(act.x), y = Number(act.y);
  if (!(w > 0) || !(h > 0) || !Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < 0 || x > w || y > h) return null;
  return { x: Math.round((x / w) * 1000) / 10, y: Math.round((y / h) * 1000) / 10 };
}

// What the hands do, in words
export function actWords(act) {
  const label = oneLine(act?.label, 80);
  switch (act?.action) {
    case 'click': return `Clicking ${label || 'the screen'}`;
    case 'double': return `Double-clicking ${label || 'the screen'}`;
    case 'right': return `Right-clicking ${label || 'the screen'}`;
    case 'move': return `Pointing at ${label || 'the screen'}`;
    case 'scroll': return `Scrolling ${Number(act.dy) < 0 ? 'up' : 'down'}${label ? ` on ${label}` : ''}`;
    case 'type': { const t = oneLine(act.text, 60); return `Typing${t ? ` "${t}"` : ''}${label ? ` into ${label}` : ''}`; }
    case 'key': { const k = oneLine(act.key, 40); return k ? `Pressing ${k}` : 'Pressing a key'; }
    default: return 'Working';
  }
}

// A step y3kode did not do (computer.js missed: { act, why, code }), in words: whether it went through, what it was,
// and y3kode's why. '' for none.
// Sure only when y3kode turned it down before doing anything ('invalid') or never had it ('unpaired'); one that broke
// while it ran (typing cut off by its time limit, say), or whose answer was lost, may have been done in part.
// (21 Dec 2026) Whether it went through comes FIRST. While a run goes the window shows at most three lines of a step's
// line; of its note it shows two, always, a run's end included (styles.css). A long step's own words used to push
// "may not have gone through" past that cut, at a run's end most of all: the card then named a step and did not say
// it may not have happened. What a cut can hide now is the end of the sentence (the end of a long step's own words,
// and y3kode's why with it), never whether it went through.
// (words that end a sentence themselves are left as they are, a closing quote after them too; a typed text cut short
// ends in …" and is not an end, so it gets its full stop and y3kode's why reads as a sentence of its own)
const sentence = (s) => (/(?:[.!?]"?|…)$/.test(s) ? s : `${s}.`);
export function missedWords(missed) {
  if (!missed || typeof missed !== 'object') return '';
  const why = oneLine(missed.why, 160);
  const sure = missed.code === 'invalid' || missed.code === 'unpaired';
  return `${sure ? 'Did not go through' : 'May not have gone through'}: ${sentence(actWords(missed.act))}${why ? ` ${why}` : ''}`;
}

// The card, from one step: { tone, head, line, note, stop, close, approve,
// shot, alt, ratio, width, ring }. via: 'companion' (y3kode started on this
// computer, which asks in its approval window or its Terminal) or 'app'.
export function screenCard(view, { name = DEFAULT_PRESENCE_NAME, via = 'app' } = {}) {
  const who = oneLine(name, 40) || DEFAULT_PRESENCE_NAME;
  const max = Math.max(1, Math.floor(Number(view?.max)) || 1);
  const n = Math.min(max, Math.max(0, Math.floor(Number(view?.i)) || 0) + 1);
  const goal = oneLine(view?.goal, 200);
  const note = goal ? `Goal: ${goal}` : '';
  const missed = missedWords(view?.missed);   // carried until the next act is shown: said in the note meanwhile
  const say = oneLine(view?.say, 240);
  const shot = shotSrc(view?.shot?.image);
  const w = Number(view?.shot?.w), h = Number(view?.shot?.h);
  const sized = shot && w > 0 && h > 0 && w <= 10000 && h <= 10000;
  const base = {
    tone: 'run', head: `${who} is using your computer · step ${n} of ${max}`, line: '', note: missed || note, stop: true, close: false, approve: false,
    shot: sized ? shot : '', alt: `Your screen, as ${who} last saw it`,
    ratio: sized ? `${w} / ${h}` : '', width: sized ? picWidth(w, h) : '', ring: null,
  };
  const end = { stop: false, close: true };
  switch (view?.phase) {
    case 'asking': return { ...base, tone: 'ask', head: 'Your computer asks first', approve: via === 'companion',
      line: via === 'companion' ? `Say yes on your computer to let ${who} use it: in y3kode's approval window, or in the Terminal window where it runs.`
        : `Look at your computer: the y3k app is asking whether ${who} may use it.` };
    case 'looking': return { ...base, line: 'Looking at the screen…' };
    case 'thinking': return { ...base, line: 'Deciding the next step…' };
    case 'acting': {
      const does = actWords(view.act), said = oneLine(view.act?.say, 240);
      const ring = base.shot ? ringAt(view.act, view.shot) : null;
      // (y3kode 0.3.43) the step waits on macOS's question: that is said instead, with the step that waits
      if (view.osAsks === true) return { ...base, tone: 'ask', head: 'macOS may be asking you something', line: OS_ASKS[via === 'companion' ? 'companion' : 'app'], note: `Waiting: ${does}`, ring };
      return { ...base, line: said || does, note: said ? does : note, ring };
    }
    // (still at work: the next look comes, with the stop still there)
    case 'missed': return { ...base, line: missed || 'That step may not have gone through.', note };
    case 'done': return { ...base, ...end, tone: 'done', head: 'Done', line: say || `${who} finished.` };
    case 'asked': return { ...base, ...end, tone: 'ask', head: `${who} has a question`, line: say || 'Answer in the chat, then ask again.' };
    case 'stopped': return { ...base, ...end, tone: 'stopped', head: 'Stopped', line: view?.why === 'restarted' ? RESTARTED : 'It will not act again until you ask.' };
    case 'declined': return { ...base, ...end, tone: 'stopped', head: 'Not allowed', line: 'Your computer did not say yes.' };
    // (y3kode 0.3.36) a question was waiting for the person, so nothing was clicked: theirs to answer, not a failure
    case 'held': return { ...base, ...end, tone: 'ask', head: 'A question is waiting for you', line: oneLine(view?.error, 240) || 'Answer it, then ask again.' };
    case 'limit': return { ...base, ...end, tone: 'stopped', head: `Paused after ${max} steps`, line: 'So you can look. Ask again to go on.' };
    default: return { ...base, ...end, tone: 'failed', head: 'It could not go on', line: oneLine(view?.error, 240) || 'Something went wrong.' };
  }
}

// The window. show(view) for each step the loop tells; it goes keepMs after
// the work ends, or at its ✕. approve() opens y3kode's approval window (the
// room's: transport.js openApproval); onStop() stops the loop (computer.js), from
// its stop or from stop() (the chat's "stop"). A stop while the computer asks
// says to answer no there only if the question is still open stillAskingMs on
// (0.3.38: y3kode takes it back itself; one from before that does not).
export function createScreenCard({ name = () => DEFAULT_PRESENCE_NAME, where = () => 'app', approve = () => {}, onStop = () => {},
  doc = globalThis.document, keepMs = 20000, stillAskingMs = 1500 } = {}) {
  let el = null, view = null, gone = 0, stopping = false, shown = '', stoppedBy = '';
  let late = false, lateT = 0;   // the stop has waited stillAskingMs (0.3.38)
  const unlate = () => { clearTimeout(lateT); lateT = 0; late = false; };
  const label = () => { try { return oneLine(name(), 40) || DEFAULT_PRESENCE_NAME; } catch { return DEFAULT_PRESENCE_NAME; } };
  const via = () => { try { return where() === 'companion' ? 'companion' : 'app'; } catch { return 'app'; } };
  const $ = (cls) => el?.querySelector('.' + cls);
  const make = (tag, cls, kids = [], text = '') => {
    const n = doc.createElement(tag);
    n.className = cls;
    if (text) n.textContent = text;
    if (tag === 'button') n.type = 'button';
    for (const k of kids) n.appendChild(k);
    return n;
  };

  function build() {
    const ring = make('span', 'sc-ring');
    ring.setAttribute('aria-hidden', 'true');
    ring.hidden = true;
    const pic = make('div', 'sc-pic', [make('img', 'sc-shot'), ring]);
    pic.hidden = true;
    const dot = make('span', 'sc-dot');
    dot.setAttribute('aria-hidden', 'true');
    const yes = make('button', 'sc-approve', [], 'Open the approval window');
    yes.title = 'Opens y3kode\'s own page on this computer, where you answer';
    const halt = make('button', 'sc-stop', [], 'stop');
    const shut = make('button', 'sc-close', [], '✕');
    shut.setAttribute('aria-label', 'Close');
    yes.hidden = halt.hidden = shut.hidden = true;
    const words = make('span', 'sc-words', [make('span', 'sc-head'), make('span', 'sc-line'), make('span', 'sc-note')]);
    words.setAttribute('role', 'status');   // the words are the news, read whole; the buttons are not
    words.setAttribute('aria-live', 'polite');
    words.setAttribute('aria-atomic', 'true');
    el = make('div', 'screen-card', [pic, make('div', 'sc-bar', [dot, words, make('span', 'sc-acts', [yes, halt, shut])])]);
    el.id = 'screen-card';
    yes.addEventListener('click', () => { try { approve(); } catch { /* the room's own trouble */ } });
    halt.addEventListener('click', () => { stop(); });
    shut.addEventListener('click', () => close());
    doc.body.appendChild(el);
  }
  function paint() {
    if (!el || !view) return;
    const c = screenCard(view, { name: label(), via: via() });
    if (stopping && !c.close) {   // until the loop says it has
      // (0.3.38) the stop takes the computer's question back at once; one still open a moment on (a y3kode or an app from
      // before that) stays open until it is answered there
      if (view.phase === 'asking' && late) c.line = 'Stopping… Your computer is still asking: say no there.';
      else { c.line = view.osAsks === true ? `Stopping… ${OS_LEFT}` : 'Stopping…'; c.approve = false; }
    }
    if (view.phase === 'stopped' && stoppedBy) c.line = STOPPED_BY[stoppedBy];
    if (OS_ENDS.has(view.phase) && view.osAsks === true) c.line = `${c.line} ${OS_LEFT}`;   // (0.3.43) the end's own view says it
    el.dataset.tone = c.tone;
    for (const [cls, text] of [['sc-head', c.head], ['sc-line', c.line], ['sc-note', c.note]]) if ($(cls).textContent !== text) $(cls).textContent = text;
    $('sc-approve').hidden = !c.approve;
    const halt = $('sc-stop');
    halt.hidden = !c.stop;
    halt.disabled = stopping;
    $('sc-close').hidden = !c.close;
    const pic = $('sc-pic'), img = $('sc-shot'), ring = $('sc-ring');
    if (c.shot) {
      if (c.shot !== shown) { shown = c.shot; img.src = c.shot; }   // the same picture is not decoded again
      img.alt = c.alt;
      pic.style.aspectRatio = c.ratio;
      pic.style.width = c.width;
      pic.hidden = false;
    } else pic.hidden = true;
    if (c.ring) {
      ring.style.left = `${c.ring.x}%`;
      ring.style.top = `${c.ring.y}%`;
      ring.hidden = false;
    } else ring.hidden = true;
  }
  // The stop: its own button, "stop" typed or said in the chat, or komputer switched off (computer.js
  // createComputerChat, why 'switched off'). Each is asked of the loop (one that did not reach y3kode is sent again by
  // the next); the window says Stopping… until the loop says it has, then why, when the why changes what comes next.
  // → true when this window shows a run, false when it shows none, so the caller stops the loop itself.
  function stop(why) {
    if (!view || ENDS.has(view.phase)) return false;
    if (Object.hasOwn(STOPPED_BY, String(why))) stoppedBy = String(why);
    if (!stopping) {
      stopping = true;
      paint();
      lateT = setTimeout(() => { lateT = 0; if (stopping) { late = true; paint(); } }, stillAskingMs);
    }
    try { onStop(); } catch { /* the loop's own trouble */ }
    return true;
  }
  function show(v) {
    if (!v || typeof v !== 'object' || !(RUN.has(v.phase) || ENDS.has(v.phase))) return;
    clearTimeout(gone); gone = 0;
    if (ENDS.has(v.phase) || !view || ENDS.has(view.phase)) { stopping = false; unlate(); }   // the stop has landed, or a new run began
    if (!view || ENDS.has(view.phase)) stoppedBy = '';   // a new run: the last one's why is behind it
    view = v;
    if (!el) build();
    paint();
    if (ENDS.has(v.phase)) gone = setTimeout(() => { if (view === v) close(); }, keepMs);
  }
  function close() {
    clearTimeout(gone); gone = 0;
    unlate();
    el?.remove();
    el = null; view = null; stopping = false; shown = ''; stoppedBy = '';
  }
  return { show, close, stop, open: () => !!el, view: () => view };
}
