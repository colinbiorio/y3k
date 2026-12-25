// y3kode — the room. A coding terminal beside the orb: your own coding tools,
// running on your own computer, drawn here.
//
// The controller (connection + state) lives as long as the page, so sessions
// keep streaming and a waiting permission still lights the rail glyph while you
// are in another room. Only the DOM comes and goes with open()/close().
//
// Nothing here publishes anything (CODE.md, line 6): no feed, no live, no
// memory. The engine is reached only through transport.js.

import { h, icon, clear, swap, timeAgo } from './dom.js';
import { MODES, MODE_INFO } from './protocol.js';
import { createAway, sharedTouch } from './away.mjs';
import { kodeTells } from '../notice-words.mjs';
import { waitForVersion, setLiveModel, roomModel, roomEffort, roomUltracode } from '../own-brain.js';
import { HANDS_ENGINE } from '../room-hands.js';
import { createState, apply, activeSession, needsYou, openRequest, liveSessions, localItem, nowDoing, writingRate, harnessRate, asideTools, openCompare, closeCompare, compareOf, compareEnded, compareAnswers, stillAnswering, turnToRemember, askedHost, hostTail, helpersOf } from './state.js';
import { renderItem, updateItem, childrenOf, agentLine, todoList, taskName, taskStats, taskSummary, runningFor } from './render/items.js';
import { guessHeight } from './render/sizes.js';
import { updateRing, updateBars, updateCost, billingOf, usdText, fullWindows } from './render/meters.js';
import { mdStream } from './render/markdown.js';
import { contextPanel } from './render/context-panel.js';
import { makerOf, makerMark, modelName } from './render/maker.js';
import { glyph, markGlyph, tellGlyph, modePour, recipeFor, rainbowAt, rgb, EMBER, GREEN, ELECTRIC, VIOLET, STEEL } from './render/unimat.js';
import { glassSelect } from '../glass-select.js';
import { modelPicker, pickOption } from '../model-picker.js';
import { claudeMenu, siteCatalog, notOffered, familiesFor, claudeVersion, modelVersion } from '../models.js';
import { consent, forget as forgetConsent } from '../consent.js';
import { renderDiff } from './render/diff.js';
import { contextRing, limitBars, costChip } from './render/meters.js';
import {
  createCompanion, createDesktop, hasDesktopBridge, savedPairing, pendingPairing, clearPending, pair, probe, forgetPairing, movePairing,
} from './transport.js';
import { createOnboard, authOf, needsSetup } from './onboard.js';
import { signInLine, toolOfLogin, openSignIn, signInEnds } from './sign-in.js';
import { holdsSecret } from './hide.js';
import { createVoicer, forVoice, getRank, setRank, rankName, rankLine, mask } from './voice.js';
import { DEFAULT_PRESENCE_NAME } from '../presence-name.mjs';
import { createChecklist, WHY_AI } from './checklist.js';
import { listText, itemText } from '../checklist-ops.mjs';
const LIST_SAID = { add: 'Added', edit: 'Changed', move: 'Moved', done: 'Done', remove: 'Let go of', undo: 'Put back' };
import { hasFiles, dropTarget, dropState, fitsAsIs, KODE_B64_MAX, INLINE_IMAGES, INLINE_MAX, MANY_ENGINE, KODE_SIDE, splitPictures } from '../kode-drop.js';
import { shrinkPicture, pictureSize } from '../picture.js';

const AGENT_NAME = { claude: 'Claude', codex: 'Codex', gemini: 'Gemini', opencode: 'OpenCode' };
const EFFORT_LABEL = { low: 'low', medium: 'medium', high: 'high', xhigh: 'extra high', max: 'max' };
const MAX_DOM_ITEMS = 400;
// Opening a long session: the newest SYNC_ITEMS are drawn at once, the rest (up
// to MAX_DOM_ITEMS) above them in slices of SLICE_MS, so opening Code, switching
// tabs or a reconnect is never one long task (it was up to 400 items of
// markdown, colour and diffs in one go, landing on the same frames as the orb's
// canvas reallocating). 'show earlier' adds PAGE more at a time, the same way.
const SYNC_ITEMS = 30;
const SLICE_MS = 8;
const SLICE_MS_NEAR = 24;   // the same, while the reader is near the top of what is drawn (prepend)
const PAGE = 100;
const ENTER_LAST = 4;      // on a rebuild only the newest few rise in

// AN ERROR THE ROOM CAUGHT so that one event or one line that broke could not
// stop the conversation (take, flush, draw). Said once each and never thrown
// on: in full on this computer's console, and to the house's log of its own
// hurts (main.js hears reportError) only as what kind it was and where in the
// code. An error's own words can quote what it choked on, and a
// conversation's words do not leave this computer.
const told = new Set();
function report(err) {
  try {
    const line = String(err?.stack || '').split('\n').find((l) => /\.m?js/.test(l)) || '';
    const at = (/([\w.-]+\.m?js)(?:\?[^:)]*)?:(\d+):(\d+)/.exec(line) || []).slice(1).join(':');
    const key = `${err?.name || 'Error'} at ${at || 'kode'}`;
    if (told.has(key) || told.size > 40) return;
    told.add(key);
    console.error(err);
    if (typeof globalThis.reportError === 'function') globalThis.reportError(new Error('kode: ' + key));
  } catch { /* saying so must not break anything either */ }
}

let controller = null;

export function createCodeView(opts = {}) {
  if (!controller) controller = createController(opts);
  return controller;
}

// `link` (from main.js) is how Code reaches the rest of the house — the
// presence's note, the line back, talking to the presence, the orb. src/code
// itself never calls the site.
function createController({ toast = () => {}, onNeedsYou = () => {}, getAccount = () => null, link = null, waitFor = waitForVersion, settleMs = 4000, lookGapMs = 3000, lookLaterMs = [4000, 12000] } = {}) {
  const S = createState();
  let transport = null;
  let root = null;
  let ui = null;
  let chatHost = null;   // the site's chat bar (#chat .chat-menu): the composer lives there while a session is on screen
  let chatWatch = null;  // stops what measures the chat bar's top for the room (measureChat)
  // home.pairing: { status: probing|asking|error, port, code, msg } while this
  // browser pairs — drawn by renderHome like every other home screen, so
  // nothing that redraws home can paint over it.
  // home.full: the engine refused a start, running as many sessions as it can
  // (start, fullList): how many were running then, or 0.
  let home = { screen: 'folders', browse: null, pending: null, error: null, errorFor: null, pairing: null, full: 0, wantsFolders: false, continuing: false };
  const els = new Map();   // top-level item uid → element
  // ...and every subagent child drawn inside a Task card too, so a change deep
  // in a subagent patches that one element instead of redrawing the whole card.
  let dirty = new Set();
  let metaDirty = false;
  let engineDirty = false;
  let tabsDirty = false;          // only a background tab's light changed
  let cmpDirty = false;           // a session in a /compare group moved: its strip and view (compareStrip)
  const agentDirty = new Set();   // subagents whose progress line moved (taskIds)
  const fresh = new Set();        // uids drawn during this flush — already current
  let shown = null;               // the session object the transcript shows
  let shownAs = null;             // ...and the viewingSid it was drawn under
  let shownSid = null;            // ...and the conversation's id, which outlives a redraw (rebuildTranscript keeps the place)
  let lastUid = 0;              // its newest top-level item on screen
  let shownFrom = 0;              // index in shown.items of its oldest on screen
  let rebuildGen = 0;             // bumped by every rebuild: stale slices stop
  let prepending = false;
  let atBottom = true;            // the reader is at the newest line (see follow)
  let wentUpAt = -1e9;            // when the reader's own hand last scrolled up (see follow)
  let ro = null;
  let raf = 0;
  let hello = null;
  let viewingSid = null;   // a past session opened read-only
  const notes = new Map(); // sid → the presence's note: { state: writing|ready|none, text, presence, include }
  let talkTo = 'coder';    // who the composer speaks to: the coder, or the presence
  let orionAt = 0;         // when something was last said to the presence from here
  let lastReact = null;
  const companion = () => link?.companion?.() || null;
  const pref = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { /* private mode */ } return null; };
  let downAt = 0;          // when the companion stopped answering (0: it answers)
  // ORION'S VOICE OVER THE CODER (voice.js · code-voice.mjs). Each finished text
  // block of a main-agent reply is said as the presence would say it, at the
  // Personality rank; the coder's own words stay in its own session.
  // Only a reply drawn on screen is patched when its voice comes back: one from
  // a session in another tab was appended to the transcript in view, as if
  // this session's coder had said it. One not drawn yet takes its voice when it
  // is (renderItem reads b.voice).
  const voicer = createVoicer({ link, onVoiced: (it) => { if (els.has(it.uid)) { dirty.add(it); frame(); } }, express: (x) => link?.express?.(x) });

  // The front door — first run, pairing, "isn't running", sign-in — drawn by
  // onboard.js; these are the only ways it reaches back in here.
  const ob = createOnboard({
    cmd: (o) => cmd(o),
    toast: (m) => toast(m),
    setup: () => link?.setup?.() ?? null,
    connected: (port, token) => { movePairing(port, token); usePairing(); },
    pairWith: (port, code) => doPair(port, code),
    providersChanged: (list) => { if (Array.isArray(list)) S.providers = list; redrawHome(); if (ui && drawerKind === 'providers') renderProviders(); },
    redraw: () => redrawHome(),
    redrawTools: () => { if (ui && drawerKind === 'providers') renderProviders(); },
    forgetPairing: () => { forgetPairing(); transport?.close(); transport = null; hello = null; S.conn = 'unpaired'; redrawHome(); },
    retryDesktop: () => { transport?.close(); transport = null; hello = null; connect(); redrawHome(); },
    by: () => getAccount()?.id || null,
  });

  // --- connection ---------------------------------------------------------------
  // THE FIRST HELLO IS A RESET. A page with nothing yet asks the stream for
  // everything after 0, and the engine answers with all its ring holds — since
  // it started: every session begun and ended since, every reading of the
  // window. Taken as they came (2026-10-29), the first session begun was the
  // one put on screen — one stopped seconds after it started that morning,
  // "Stopped. Continue it" over a live conversation the hello had not read
  // yet — and a reading of 88% from before an earlier compaction asked the
  // live conversation to compact again, on every load. So until the first
  // hello has read the live sessions from disk, everything from the stream is
  // held, then played as history (late): known, never the one on screen,
  // never acted on. (The desktop bridge hands its backlog over before it says
  // 'connected', so the hold begins before the transport does.)
  function connect() {
    if (transport) return;
    if (bindAsk === 'no' && link?.self && companion()) {
      bindAsk = 'asking';
      S.conn = 'connecting';
      Promise.race([learnBind(), new Promise((r) => setTimeout(r, 3000))]).finally(() => { bindAsk = 'done'; connect(); });
      return;
    }
    if (bindAsk === 'asking') return;
    let first = true;
    const hold = () => { if (!holdAll) { holdAll = []; holdTimer = setTimeout(holdOver, 15000); } };
    const handlers = {
      onEvent,
      onStatus: (st) => {
        S.conn = st;
        if (st === 'connected') { downAt = 0; refreshHello(first); first = false; }
        if (st === 'unpaired') { transport?.close(); transport = null; forgetPairing(); }
        // A blip (an engine restart) is back within a second; home says
        // "isn't running" only once it has been gone for 3.
        if ((st === 'reconnecting' || st === 'offline') && !downAt) { downAt = Date.now(); setTimeout(() => schedule('engine'), 3100); }
        schedule('engine');
      },
      onReset: (r) => { refreshHello(true, { fresh: !!r?.fresh }); },
    };
    if (hasDesktopBridge()) { hold(); transport = createDesktop(handlers); S.conn = 'connecting'; return; }
    const saved = savedPairing();
    if (saved?.token) { hold(); transport = createCompanion({ ...saved, ...handlers, owner: () => selfBind }); S.conn = 'connecting'; return; }
    S.conn = 'off';
  }

  // ONE HELLO AT A TIME, AND A RESET READS THE LIVE SESSIONS AGAIN. A page
  // loaded while the engine's ring had rolled hears 'connected' and, at once,
  // a `reset`: two hellos ran side by side, each found a running session
  // missing and loaded it from disk, so every card in it was drawn twice. Or
  // a streamed fragment got there first and made a bare session (no folder,
  // no history) that the hello then left alone. Now a hello asked for while
  // one is on its way is answered by it (or by one more after it), a bare
  // live session is read from disk like a missing one, and after a reset the
  // ones already here are read too, for what they missed: it has left the
  // stream. From the reset until they are read, events are held (`holdAll`)
  // and played afterwards (see loadInto).
  let helloRun = null;       // the hello on its way
  let helloAgain = false;    // ...and another asked for meanwhile
  let reloadLive = false;    // a reset: read every live session from disk again
  let reborn = false;        // ...from a NEW engine (another epoch): the conversation that ended with the old one goes on (doHello)
  let holdAll = null;        // events held from a reset until that is done
  let holdFor = null;        // ...only those of these sessions, once the hold has lasted fifteen seconds (holdOver)
  let holdTimer = 0;
  // WHAT A RESET OWES (2026-11-15). The hold above ends after fifteen seconds
  // whatever has happened, and at once when the hello is not answered: the
  // events it held then went into sessions that had not been read yet, the
  // newest the page had of them (`have`) moved past everything they had
  // missed, and the reading that came afterwards, which adds only what is
  // newer than that, could never bring it: a hole in the conversation, for
  // good, with whatever reply was open across it left open. Now every session
  // held whole at a reset is owed its reading (`owed`); one that takes an
  // event before it is torn (`torn`), and is then read whole, as a page just
  // loaded reads it (loadInto). And a reading that could not be done is asked
  // for again (retryHello): nothing else would, while the stream stays up.
  // Reading it whole mends the hole and costs the page whatever it held of the
  // conversation from before the file's newest events, so an engine that is
  // only slow never comes to that: while the hello that will read them is on
  // its way, the events of the sessions owed a reading wait for it past the
  // fifteen seconds, two minutes in all (holdOver).
  const owed = new Set();    // sids held whole at a reset, until each is read again
  const torn = new Set();    // ...that took an event before that
  let helloRetry = 0;
  let helloTries = 0;
  function refreshHello(reset = false, { fresh = false } = {}) {
    if (reset) {
      reloadLive = true;
      if (fresh) reborn = true;
      for (const sid of have.keys()) { owed.add(sid); holdFor?.add(sid); }
    }
    // never held for good: an engine that does not answer lets them through
    // (a reading still owed from a hello that failed holds them as its reset did)
    if (reloadLive && !holdAll) { holdAll = []; holdTimer = setTimeout(holdOver, 15000); }
    if (helloRun) { helloAgain = true; return helloRun; }
    helloRun = (async () => {
      try { do { helloAgain = false; await doHello(); } while (helloAgain); } finally { helloRun = null; release(); }
    })();
    return helloRun;
  }

  async function doHello() {
    // what this page held as running when it asked (see below)
    const before = liveSessions(S).map((x) => x.sid);
    // THE FIRST HELLO SAYS WHOSE IT IS TOO (0.3.56). A page just loaded does not know the engine's version until it is
    // answered, so withSelf leaves the account's tag off it (an older engine refuses a field it does not know), and the
    // engine then lists no conversation of the account's: a page reloaded over a running conversation showed the
    // folders, and their "Continue" began a new one beside it. Answered by an engine that knows the tag, it is asked again.
    const knew = engineHasSelf();
    let r = await cmd({ cmd: 'engine.hello' });
    if (r?.ok && !knew && selfBind && versionAtLeast(r.version, SELF_ENGINE)) { hello = r; r = await cmd({ cmd: 'engine.hello' }); }
    if (!r?.ok) { if (reloadLive) retryHello(); return; }
    // anything asked for while this one was on its way, it answers
    helloAgain = false;
    const reload = reloadLive;
    const fresh = reborn;
    reloadLive = false; reborn = false;
    hello = r;
    // A STREAM ON AN ENGINE THAT LEFT. The hello names the engine's epoch; the
    // stream knows the one it hears. Two different ones mean the stream is on
    // a process that is gone — an update's old half, still answering its old
    // socket with pings — so it is dropped and opened again, on a new socket,
    // once it has had a moment to name this engine (transport.js resync), and
    // the reset it comes back with asks this hello once more, fresh.
    if (r.epoch && transport?.epoch && r.epoch !== transport.epoch) transport.resync?.(r.epoch);
    if (r.keep) S.keep = r.keep;   // the switch (keep going), as the engine has it
    S.compact = r.compact && Array.isArray(r.compact.choices) ? r.compact : null;   // the room (y3kode 0.3.28; an older engine has none)
    S.awake = r.awake?.able ? r.awake : null;   // staying awake while there is work (y3kode 0.3.52; an older engine, or one that cannot, has none)
    S.helpers = helpersOf(r.helpers);   // lighter helpers (2026-12-10; an older engine has none: nothing is drawn)
    if (r.burn) S.burn = r.burn;   // the burn switch (0.3.16), as the engine has it
    if (r.wake) readWake();        // after a limit (0.3.27): what waits for a reset in this account's conversations
    offerUpdate(r);
    S.providers = r.providers || S.providers;
    S.recent = r.recent || S.recent;
    // sessions still running in the engine come back with their transcripts
    let unread = false;   // ...but for one that could not be read just now
    for (const live of r.sessions || []) {
      if (reload || !have.has(live.sid) || !S.sessions.has(live.sid)) {
        if ((await loadInto(live.sid)) === false) {
          unread = true;
          // Its line in the hello stands in for it until it can be: the room
          // stays on the conversation that is running. With nothing here for
          // it, the lines below took the room for empty and continued the
          // conversation BEFORE it, beside the one at work.
          if (!S.sessions.has(live.sid) && live.cwd) apply(S, { sid: live.sid, type: 'session.started', provider: live.provider, cwd: live.cwd, mode: live.mode, title: live.title, t: live.started, ...(live.hands ? { hands: true } : {}) }, { replay: true });
        }
      }
      const s = S.sessions.get(live.sid);
      if (s) s.state = live.state;
    }
    if (unread) { if (reload) reloadLive = true; retryHello(); } else helloTries = 0;
    // A session this page held as running that the engine does not list has
    // ended: in a gap the stream did not cover, or with the engine itself (it
    // restarted, or this browser was paired with another one). It used to stay
    // running here, and with no session chosen the line below chose it: a
    // browser paired with a new engine opened on the old one's dead session
    // instead of its folders. Only sessions held before the hello was asked
    // for — one that started since may not be in its list yet.
    const listed = new Set((r.sessions || []).map((x) => x.sid));
    for (const sid of owed) if (!listed.has(sid)) { owed.delete(sid); torn.delete(sid); }   // (no longer running: nothing to read it for)
    for (const sid of before) {
      const s = S.sessions.get(sid);
      if (listed.has(sid) || !s || s.state === 'ended') continue;
      // (one on screen stays there, saying it has ended, with its Resume)
      apply(S, { sid, type: 'session.ended', reason: 'exited' }, { replay: true });
    }
    // (the hands' turn ended with it: the room's card is told, as the stream would have told it)
    if (handsRun && S.sessions.get(handsRun.sid)?.state === 'ended') handsTick({ type: 'session.ended', sid: handsRun.sid });
    // THE ENGINE CAME BACK NEW (an update; a crash and its restart): the
    // conversation on screen ended with the old one, and it is still the
    // conversation (CODE.md line 8) — it goes on, as the lines below pick it
    // up (continueLast), unless the person is looking back or asked for the
    // folders. It used to stay on screen saying "Stopped. Continue it", and
    // the folders' one button started a new one (2026-11-01).
    if (fresh && S.active && !viewingSid && S.sessions.get(S.active)?.state === 'ended') S.active = null;
    // (the presence's hands, live or not, are never the one taken up here)
    if (!S.active) { const l = liveSessions(S).filter((x) => !x.closing && !x.hands); if (l.length) S.active = l[l.length - 1].sid; }
    // (connected for the presence's hands alone, kode's conversation is not picked up behind the person: it waits for
    // kode itself, ownTurn)
    if (!S.active && !home.wantsFolders && !unread) { if (handsOnly) pickUpOwed = true; else continueLast(); }   // (not awaited: an engine that never answers must not hold the hello)
    schedule('engine'); schedule('meta'); rebuildTranscript();
  }

  // A hello, or a session's reading, that could not be done is asked for once
  // more, a little later each time, and then left to the next thing that asks
  // (a reconnection, a reset): reading a long conversation is heavy work for
  // the engine, and it is not to be asked for it without end.
  function retryHello() {
    if (helloRetry || helloTries >= 3) return;
    helloRetry = setTimeout(helloOnceMore, [3000, 10000, 30000][helloTries++]);
    helloRetry.unref?.();
  }
  function helloOnceMore() { helloRetry = 0; if (transport && S.conn === 'connected') refreshHello(); }

  // ONE CONVERSATION, FOREVER: with nothing running, the newest conversation
  // in the engine's own index is continued where it was — in its folder, with
  // its tool, the coder's own session resumed (session.resume) — and its
  // session.started on the stream puts it on screen. Only when there is none
  // at all, the first time, do the folders ask where it begins. A second
  // opinion (compare, `aside`) is never the one picked up.
  let continuing = null;
  function continueLast() {
    if (continuing) return continuing;
    return pickUp(async () => (await cmd({ cmd: 'session.list' }))?.sessions);
  }
  // THE FOLDER'S OWN CONVERSATION, from the folders' "Continue in <folder>"
  // (afterOpen): the newest the engine holds in that folder with that tool,
  // continued the same way. It used to start a new one — the one button that
  // said Continue was the one sure way to lose the thread (2026-11-01).
  function continueIn(cwd, provider) {
    if (continuing) return continuing;
    return pickUp(async () => ((await cmd({ cmd: 'session.list', cwd }))?.sessions || []).filter((x) => x && (!provider || x.provider === provider)), { live: true });
  }
  // live: one still running in the engine and not on this page is that conversation too, and is shown, not begun anew
  function pickUp(list, { live = false } = {}) {
    home.continuing = true;   // (the folders are not shown while it is picked up: renderHome)
    if (ui) redrawHome();
    continuing = (async () => {
      // (a second opinion: marked by the engine since 0.3.12, known by the title /compare gave it before;
      // the presence's hands, marked since 0.3.27, are never the conversation picked up here)
      const all = (await list()) || [];
      const up = live && all.find((x) => x && x.live && !x.aside && !x.hands && x.sid);
      if (up) {
        if (!have.has(up.sid) || !S.sessions.has(up.sid)) await loadInto(up.sid);
        if (S.sessions.has(up.sid)) { showSession(up.sid); return true; }
      }
      const rows = all.filter((x) => x && x.providerSessionId && !x.live && !x.aside && !x.hands && !(x.aside == null && !x.named && /^Compare: /.test(String(x.title || ''))) && x.provider && x.cwd);
      // newest first; one the coder has no transcript of is passed over for
      // the one before it (LOST, below) — each tried once, a few at most. An
      // engine that knows already (0.3.9: the row marked `lost`, or a resume
      // answered `lost` before anything is spawned) is believed.
      const tried = new Set();
      for (const last of rows) {
        if (tried.size >= 4) break;
        if (last.lost || lost.has(last.providerSessionId) || tried.has(last.providerSessionId)) continue;
        tried.add(last.providerSessionId);
        const got = await cmd({ cmd: 'session.resume', provider: last.provider, cwd: last.cwd, providerSessionId: last.providerSessionId, sid: last.sid });
        if (got?.code === 'lost') { markLost(last.providerSessionId); continue; }
        if (!got?.ok || !got.sid) return false;
        viewingSid = null;
        if (!S.active) { S.active = got.sid; schedule('engine'); }
        if (!noTranscript(await settled(got.sid))) return true;
        markLost(last.providerSessionId);
        if (S.active === got.sid) { S.active = null; schedule('engine'); }
      }
      return false;
    })().catch(() => false).finally(() => { continuing = null; home.continuing = false; if (ui) redrawHome(); });
    return continuing;
  }

  // LOST: a conversation the coder has no transcript of — one stopped before
  // its first word, or gone from its history — resumed, ends at once ("No
  // conversation found with session ID"), and the engine's index then holds
  // one more row pointing at it, so it would be picked again, forever
  // (2026-10-29: two from 13:48 that morning, over a live day's work). Marked
  // here and in the browser's storage, and passed over from then on; the room
  // goes on to the one before it.
  const lost = new Set((() => { try { return JSON.parse(pref('y3k-code:lost') || '[]'); } catch { return []; } })().filter((x) => typeof x === 'string'));
  function markLost(id) { lost.add(id); pref('y3k-code:lost', JSON.stringify([...lost].slice(-50))); }
  const noTranscript = (s) => s?.ended?.reason === 'crashed' && /no conversation found/i.test(String(s.ended.detail || ''));
  // The one before it instead: the room empties (the folders stay away while
  // it is picked up) and continueLast goes on from the newest not lost.
  function goOnBefore(id) { if (id) markLost(id); S.active = null; viewingSid = null; rebuildTranscript(); renderChrome(); continueLast(); }
  // A session just resumed, until it is ready or has ended (a few seconds at
  // most; one with no transcript is gone within one).
  const settling = new Map();   // sid → done
  function settled(sid, ms = settleMs) {
    const s = S.sessions.get(sid);
    if (s?.ready || s?.ended) return Promise.resolve(s);
    return new Promise((resolve) => {
      const done = () => { clearTimeout(t); settling.delete(sid); resolve(S.sessions.get(sid) || null); };
      // A start that never came over the stream — one that lags, or a stream
      // on an engine that left (doHello) — is read from the engine itself
      // (session.load): the room must never fall back to the folders over a
      // conversation it has just continued (2026-11-01).
      const t = setTimeout(async () => {
        if (!settling.has(sid)) return;
        if (!S.sessions.get(sid)?.cwd) {
          await loadInto(sid).catch(() => false);
          if (ui && S.active === sid && S.sessions.has(sid)) showSession(sid);   // (never heard, so never drawn)
        }
        done();
      }, ms);
      t.unref?.();
      settling.set(sid, done);
    });
  }
  // After Continue it, or a line said to one that had ended: one that turns
  // out lost gives the room to the one before it, and the words back to the box.
  function watchResumed(sid, providerSessionId, text = '') {
    settled(sid).then((got) => {
      if (!noTranscript(got)) return;
      toast('Claude Code has no transcript of that one; picking up the conversation before it.');
      if (text && !draft) setDraft(text);
      goOnBefore(providerSessionId);
    });
  }

  // ...AND IT NEVER FILLS UP. A conversation that lasts has to make room for
  // itself: at COMPACT_AT percent of the context window, once the coder is
  // idle, the page asks it to compact — Claude Code's own /compact, with what
  // to keep said plainly (COMPACT_FOCUS), so the thread survives the cut:
  // what we are building and why, the decisions, what is open, the names
  // that matter, how the person works, and what has passed between us. Once,
  // then not again for COMPACT_AGAIN_MS: a compaction that lands shows as the
  // 'compact' line, and the window's percent falls with the next reply.
  const COMPACT_AT = 80, COMPACT_AGAIN_MS = 10 * 60 * 1000, COMPACT_FRESH_MS = 60 * 1000;
  const COMPACT_FOCUS = 'Keep what matters to continuing this one conversation: what we are building and why; the decisions made and their reasons; what is open and what comes next; the file paths, commands, names and numbers that matter; how this person likes to work and what they have asked for; and what has passed between us. Drop tool output, resolved errors and superseded attempts.';
  // sid → when it was last asked to: here, and in the browser's storage, so a
  // second page of the room (another tab, one reloaded) does not ask again
  const compacted = new Map();
  const lastAsked = (s) => { const m = /^(\w+):(\d+)$/.exec(pref('y3k-code:compacted') || ''); return Math.max(compacted.get(s.sid) || 0, m && m[1] === s.sid ? Number(m[2]) : 0); };
  // `e`: the word that brought it here. Only a fresh one counts: one played
  // back — the stream's backlog on a fresh page, a gap after a sleep — is
  // history, and the window has moved on since (2026-10-29: a reading of 88%
  // from before a compaction asked for another, on every load).
  function maybeCompact(s, e) {
    if (!s || s.state !== 'idle' || s.closing || viewingSid) return;
    if (e?.t && Date.now() - e.t > COMPACT_FRESH_MS) return;
    // (y3kode 0.3.28) the window it is measured against is the room chosen for it (the engine's `compact`), and Claude
    // Code makes room by itself, in the middle of a turn if it must, a little before that room is full (`threshold`).
    // The page asks first, between turns and with what to keep said: at nine tenths of that threshold, or COMPACT_AT
    // percent of the room, whichever comes sooner.
    const c = s.usage?.context;
    if (!(c?.percent >= COMPACT_AT || (c?.threshold > 0 && c?.used >= 0.9 * c.threshold))) return;
    if (Date.now() - lastAsked(s) < COMPACT_AGAIN_MS) return;
    compacted.set(s.sid, Date.now());
    pref('y3k-code:compacted', `${s.sid}:${Date.now()}`);
    cmd({ cmd: 'session.send', sid: s.sid, text: '/compact ' + COMPACT_FOCUS })
      .then((r) => { if (!r?.ok) toast(r?.error || 'could not compact the conversation'); }).catch(() => {});
  }

  // What was held since a reset, played in order. (What was held of a session
  // that is being read at this moment is older than everything its reading has
  // held since: it goes in ahead of that. It used to go in behind it.)
  function release() {
    clearTimeout(holdTimer);
    const q = holdAll;
    holdAll = null; holdFor = null;
    play(q || []);
  }
  function play(q) {
    const ahead = new Map();   // a reading's queue → what goes in before it
    for (const e of q) {
      const held = e.sid ? holding.get(e.sid) : null;
      if (!held) { onEvent(e, true); continue; }
      if (!ahead.has(held)) ahead.set(held, []);
      ahead.get(held).push(e);
    }
    for (const [held, first] of ahead) { const rest = held.splice(0, held.length); for (const e of first) held.push(e); for (const e of rest) held.push(e); }
  }
  // The hold has lasted fifteen seconds: an engine that does not answer must
  // not hold the screen for good, so what was held goes in. All of it but the
  // events of the sessions owed a reading, while the hello that will read
  // them is still on its way: those wait for it (see WHAT A RESET OWES), and
  // go in with everything else if it has not come two minutes after the reset.
  function holdOver() {
    if (!holdAll) return;
    if (holdFor || !helloRun || !owed.size) { release(); return; }
    holdFor = new Set(owed);
    const q = holdAll;
    holdAll = [];
    const go = [];
    for (const e of q) (e.sid && holdFor.has(e.sid) ? holdAll : go).push(e);
    holdTimer = setTimeout(holdOver, 105000);
    play(go);
  }

  // A session read from the engine's disk. The file holds every event the
  // session had been sent by the time it was read (each is written as it goes
  // out, engine.mjs) but the streamed fragments, so one numbered at or below
  // the newest the page has of it (`have`) is in already. A session the page
  // does not hold, or holds bare, is read whole (readWhole). One it holds
  // whole is never read over. Read into a fresh object after a reset, it lost
  // for good what only the page had: the lines to and from the presence, the
  // words of a reply that was only ever streamed (Gemini CLI's, over ACP),
  // and, in a file longer than the 5000 events session.load sends back, its
  // start (its folder, its tool) and all before. Now only what it missed goes
  // in, each event as if it had streamed in. Its events that arrive while it
  // is read are held and played after it; state.js drops a held fragment
  // whose block the file had whole.
  const holding = new Map(); // sid → its events held while it is read
  const have = new Map();    // sid → the newest event in of a session held whole (begun on the stream, or read from its file)
  // (Says whether it was read: true, false, or null when it is being read
  // already and that reading will bring it.)
  async function loadInto(sid) {
    if (holding.has(sid)) return null;
    const q = [];
    holding.set(sid, q);
    let r = null;
    try { r = await cmd({ cmd: 'session.load', sid }); } finally { holding.delete(sid); }
    if (r?.ok) {
      if (!Array.isArray(r.events)) r.events = [];
      const old = S.sessions.get(sid);
      // What it missed is added to what the page has only when the two meet.
      // They do not when the page let events into it before this reading
      // (torn: see refreshHello), nor when the file's newest events, all that
      // it hands over, begin after the newest the page has: what lies between
      // is in neither. Then it is read whole, as a page just loaded reads it.
      const meets = old && have.has(sid) && !torn.has(sid)
        && !(r.events.length && r.events[0].seq > have.get(sid) && !r.events.some((e) => e.type === 'session.started'));
      owed.delete(sid); torn.delete(sid);
      if (meets) { for (const e of r.events) take(e, true); }
      else readWhole(sid, r, old);
      const s = S.sessions.get(sid);
      if (s && !r.live) s.state = 'ended';
    }
    for (const e of q) onEvent(e, true);
    return !!r?.ok;
  }

  // A session the page does not hold, or holds bare, read from its file into a
  // session object of its own that takes the old one's place among the tabs.
  function readWhole(sid, r, old) {
    const at = S.order.indexOf(sid);
    S.sessions.delete(sid);
    // a file longer than session.load sends back begins past its start: the
    // engine's index of sessions has what that said
    const m = r.meta;
    if (m?.cwd && r.events.length && !r.events.some((e) => e.type === 'session.started')) {
      apply(S, { sid, type: 'session.started', provider: m.provider, cwd: m.cwd, mode: m.mode, model: m.model, title: m.title, providerSessionId: m.providerSessionId, t: m.started }, { replay: true });
    }
    let last = 0;
    for (const e of r.events) { apply(S, e, { replay: true }); if (e.seq > last) last = e.seq; }
    const s = S.sessions.get(sid);
    if (!s) { if (old) S.sessions.set(sid, old); return; }
    if (at >= 0 && S.order.lastIndexOf(sid) !== at) S.order.splice(S.order.lastIndexOf(sid), 1);
    if (old) keepFrom(old, s, have.has(sid));
    have.set(sid, last);
  }

  // What the session the page had knew that its file does not: the line back
  // and the todos as the person left them, when it started (the file keeps no
  // times), whether there is anything new to read in it (every reloaded
  // session read as unread), the words of a block that were only streamed
  // (never on disk), what the presence already said over the coder's words (a
  // reloaded reply went back to the coder's own), and the room's own lines:
  // to and from the presence, a note, a shell line (never sent to the engine).
  // Each of those goes back where it was said: after the line it followed,
  // when the file still has that one. One said before all the file hands over
  // goes above it, in a session the page held whole (`whole`); in one it held
  // bare, which is read for the first time, it was said after everything the
  // page had not seen yet, and goes below that. (They all went to the end,
  // whenever they were said: right for a bare one, and wrong for one read
  // whole after a reset, where words said hours ago closed the conversation.)
  // The conversation it continues, drawn above it (linkPrior), is not its own:
  // that is drawn again from where it came, so the room's own lines up there
  // are passed over here, or each stood twice, above the line and under it.
  // And which conversation that is is kept too: a file longer than
  // session.load sends back no longer has the start that named it.
  const own = (it) => it.kind === 'orion' || it.kind === 'note' || it.kind === 'shell';
  function keepFrom(old, s, whole = false) {
    s.noteBack = old.noteBack;
    s.todosOpen = old.todosOpen;
    s.startedAt = old.startedAt || s.startedAt;
    s.closing = old.closing;           // a reset hello mid-stop must not bring it back
    if (!s.prior && old.prior) { s.prior = old.prior; s.priorCut = old.priorCut; }
    const mine = old.priorLen ? old.items.slice(old.priorLen) : old.items;
    if (s.items.length <= mine.length) s.unread = old.unread;
    const keyOf = new Map();           // a line of the old one → what it is known by
    for (const [k, it] of old.byKey) {
      keyOf.set(it, k);
      if (own(it)) s.byKey.set(k, it); // (one still being written goes on being written)
      const now = k.startsWith('m:') ? s.byKey.get(k) : null;
      for (const b of now ? it.blocks : []) {
        if (b.text && !now.blocks.some((x) => x.i === b.i)) { now.blocks.push({ i: b.i, kind: b.kind, text: b.text, done: b.done || !!now.done }); now.blocks.sort((a, c) => a.i - c.i); }
        const nb = typeof b.voice === 'string' && now.blocks.find((x) => x.i === b.i && x.text === b.text);
        if (nb) nb.voice = b.voice;
      }
    }
    const pos = new Map();             // a line the file has → where it stands
    s.items.forEach((it, i) => pos.set(it, i));
    const where = (it) => (own(it) ? -1 : pos.get(s.byKey.get(keyOf.get(it))) ?? -1);
    let after = -1;                    // the file's line that the next of the room's own goes below (-1: above them all)
    if (!whole) { after = s.items.length - 1; for (const it of mine) { const i = where(it); if (i >= 0) { after = i - 1; break; } } }
    const below = new Map();           // that line → the room's own that go below it
    for (const it of mine) {
      if (!own(it)) { after = Math.max(after, where(it)); continue; }
      if (!below.has(after)) below.set(after, []);
      below.get(after).push(it);
    }
    if (!below.size) return;
    const all = [...(below.get(-1) || [])];
    s.items.forEach((it, i) => { all.push(it); for (const x of below.get(i) || []) all.push(x); });
    s.items.length = 0;
    for (const it of all) s.items.push(it);
  }

  async function cmd(obj) {
    if (!transport) return { ok: false, error: 'Not connected to y3kode on this computer.', code: 'offline' };
    return transport.cmd(await withSelf(obj));
  }

  // `late`: an event that was held (see refreshHello, loadInto). Others with
  // higher numbers have gone in since, so it is not measured against them.
  // A session being read keeps its own events first: a reset that lands while
  // it is read holds everything after, and what it held goes in ahead of that.
  // A move of the orb is never written to a session's file, nor held.
  function onEvent(e, late = false) {
    if (e.type === 'orb.move') { moveOrb(e); return; }
    if (e.type === 'self.ask') { answerSelf(e); return; }
    if (e.type === 'self.want') { giveSelf(e); return; }
    const held = e.sid ? holding.get(e.sid) : null;
    if (held) { held.push(e); return; }
    if (holdAll && (!holdFor || (e.sid && holdFor.has(e.sid)))) { holdAll.push(e); return; }
    try { take(e, late); } catch (err) { mishap(err); }
  }

  // An event whose handling threw. It used to throw into the stream's loop,
  // which took it for a dropped connection: the event counted as seen, the
  // stream was opened again, and whatever the throw had cut short (the
  // marking of what to draw comes late in take) never reached the screen.
  // Now it is said, the next event comes in as if nothing had happened, and
  // the conversation on screen is drawn again from what the page holds, so
  // that the two agree: at most once a second, however many throw.
  let mendTimer = 0;
  function mishap(err) {
    report(err);
    if (!mendTimer) mendTimer = setTimeout(mend, 1000);
  }
  function mend() { mendTimer = 0; if (root && shown) { shown = null; frame(); } }

  // One event into the page and onto the screen: from the stream, held, or
  // one a session missed, from its file (loadInto). Every one but a fragment
  // moves what the page has of a session it holds whole.
  function take(e, late) {
    const kept = !!e.sid && e.type !== 'message.delta';
    if (kept && e.seq <= have.get(e.sid)) return;   // in already
    // A fragment from before what the page has of its session, for a reply the
    // page does not hold: that reply is older than the history that was read
    // (its file hands over only its newest events). It is never written to the
    // file, so the rule above let it in, and it made a new reply at the END of
    // the conversation that said "thinking…" for good: one for every old reply
    // the engine still remembered when the page loaded (2026-11-15).
    if (e.type === 'message.delta' && e.sid && e.seq <= have.get(e.sid) && !S.sessions.get(e.sid)?.byKey.has('m:' + e.id)) return;
    if (e.sid && owed.has(e.sid)) torn.add(e.sid);   // let in before the reading a reset owes it: see refreshHello
    const was = e.sid ? S.sessions.get(e.sid) : null;
    const wasUnread = !!was?.unread;
    const out = apply(S, e, { replay: late });
    if (kept && (have.has(e.sid) || e.type === 'session.started')) have.set(e.sid, Math.max(have.get(e.sid) || 0, e.seq || 0));
    if (settling.has(e.sid) && (e.type === 'session.ready' || e.type === 'session.ended')) settling.get(e.sid)();
    if (out.engine) engineDirty = true;
    // (the presence's hands are never voiced here: what they found goes back to
    // the room, and the presence says it there in its own voice, handsTick)
    if (forVoice(e) && !S.sessions.get(e.sid)?.hands) {
      const s = S.sessions.get(e.sid);
      const it = s?.byKey.get('m:' + e.id);
      const b = it?.blocks.find((x) => x.i === (e.block | 0));
      if (it && b && it.parentUid == null) voicer.block({ item: it, block: b, where: s.cwd ? folderName(s.cwd) : '' });
    }
    // (a start played back — the stream's backlog, a file — never takes the screen;
    // nor do the presence's hands, ever: they are not the conversation here)
    if (out.sid && !S.active && !viewingSid && e.type === 'session.started' && !late && !e.hands) S.active = out.sid;
    // A CONTINUATION OF THE CONVERSATION ON SCREEN IS THE CONVERSATION: the
    // engine revived it on its own (keep going, after a restart or an end),
    // and the room follows it under its new id, as it follows its own resume.
    if (out.sid && e.type === 'session.started' && !late && !viewingSid && e.prior && e.prior === S.active && S.active !== out.sid) showSession(out.sid);
    if (e.type === 'session.started' && out.sid && !e.hands) home.wantsFolders = false;
    const here = !!out.sid && out.sid === currentSession()?.sid;
    // A session not on screen changes only its own state: its state, its question,
    // its unread light. Its words, and its meta events too (a subagent's
    // progress line, usage, state), used to mark the whole toolbar and the
    // composer for rebuilding, so two sessions streaming at once meant both
    // redrawn up to 60 times a second — an open <select> snapped shut, the
    // composer lost its caret, every pulse restarted — to light a tab that was
    // usually lit already. (Plan limits are the account's, shown from whichever
    // session heard them last, so those still reach the meters.)
    if (out.meta) { if (!out.sid || here || e.type === 'usage.limits') metaDirty = true; else tabsDirty = true; }
    // ...but the answers side by side are read from every session in their
    // group, on screen or not (the strip and the view are keyed, so an
    // event that changes nothing they show costs a comparison and no DOM)
    if (out.sid && S.compares.size) cmpDirty = true;
    // only the session on screen redraws; the others catch up when opened
    if (here) {
      for (const it of out.changed) dirty.add(it);
      if (e.type === 'subagent.progress' && e.taskId) agentDirty.add(e.taskId);
    } else if (out.sid && out.changed.length && !wasUnread) tabsDirty = true;
    // (the hands' asks are answered on the room's card, not in kode: they do not light kode's door)
    onNeedsYou([...S.sessions.values()].some((x) => x.waiting > 0 && !x.hands));
    if (!late && (e.type === 'usage.context' || e.type === 'turn.ended' || e.type === 'session.state')) maybeCompact(S.sessions.get(e.sid), e);
    if (e.type === 'turn.ended' && !late && globalThis.document?.visibilityState === 'hidden') tab.done = true;
    markTab();
    reactTo(e);
    tellAway(e, late);
    if (e.type === 'session.ended') offerNoteBack(S.sessions.get(e.sid));
    if (e.type === 'turn.ended' && !late) rememberTurn(S.sessions.get(e.sid), e);
    if (homeRun && !late && e.sid) homeTick(e);   // a line said from the home screen, followed there (runFromSite)
    // a line the presence wrote in its room, followed there (handsFromRoom); the computer's asks have no session
    if (handsRun && !late && (e.sid || e.type === 'consent.pending' || e.type === 'consent.resolved')) handsTick(e);
    // (and kode's note that they are at work, or done, is redrawn with them)
    if (e.sid && S.sessions.get(e.sid)?.hands && /^(session\.(started|ended|state)|turn\.(started|ended)|permission\.)/.test(e.type)) engineDirty = true;
    if (e.type === 'turn.ended' && !late && e.sid && e.sid === currentSession()?.sid && !currentSession()?.hands && mic.release && mic.loop && !mic.target) speakReply(currentSession());
    frame();
  }

  // THE CODER MOVING THE ORB (y3k-code/orb.mjs): its words go to the house's
  // own kommands, exactly as if typed in the chat, and what they understood
  // goes back to the coder. A reconnect replays the engine's recent events, so
  // a move is played once, and only while it is fresh.
  const orbMoves = new Set();
  function moveOrb(e) {
    if (!e.id || orbMoves.has(e.id)) return;
    orbMoves.add(e.id);
    if (orbMoves.size > 200) orbMoves.delete(orbMoves.values().next().value);
    if (e.at && Math.abs(Date.now() - e.at) > 10000) return;
    const r = link?.kommand ? link.kommand(String(e.kommand || '')) : { ok: false, why: 'This page has no orb.' };
    cmd({ cmd: 'orb.done', move: String(e.id).slice(0, 20), ok: !!r?.ok, ...(r?.said ? { said: String(r.said).slice(0, 400) } : {}), ...(r?.why ? { why: String(r.why).slice(0, 600) } : {}) }).catch(() => {});
  }

  // The orb answers the session while Code is open: listening while it works,
  // patient while it waits on you, a flare when a turn lands a change.
  function reactTo(e) {
    if (!link?.react || !root) return;
    let st = needsYou(S) ? 'waiting' : liveSessions(S).some((x) => x.state === 'running') ? 'running' : 'idle';
    if (e.type === 'turn.ended') {
      const x = S.sessions.get(e.sid);
      if (e.status === 'success' && x?.turnFiles?.size) st = 'done';
      else if (e.status === 'error') st = 'error';
    }
    if (st === lastReact || (st === 'idle' && lastReact === 'done')) return;
    lastReact = st;
    link.react(st);
  }

  // THE TAB, WHILE YOU ARE ELSEWHERE. With this tab in the background its
  // title carries a mark — ● a coder is waiting on you, ✓ a turn finished
  // while you were away — and loses it when you come back. A mark only, never
  // a word of a session: the title shows in the tab strip, the window list and
  // the browser's history. (In the house, the rail's glyph says the same.)
  const tab = { mark: '', base: '', done: false };
  function markTab() {
    const doc = globalThis.document;
    if (!doc) return;
    const away = doc.visibilityState === 'hidden';
    if (!away) tab.done = false;
    const mark = !away ? '' : needsYou(S) ? '●' : tab.done ? '✓' : '';
    if (mark === tab.mark) return;
    if (!tab.mark) tab.base = doc.title || '';
    tab.mark = mark;
    doc.title = mark ? `${mark} ${tab.base}` : tab.base;
  }
  // WHEN THEY ARE NOT AT THIS COMPUTER AT ALL (src/code/away.mjs, 24 Dec 2026). The tab's mark is for someone
  // looking at this screen. Someone away from it has the site's notifications, which their phone reads too: THAT
  // a coder waits on them, that the work reached the plan's limit, that it finished. A kind and a few facts (the
  // folder's name, a time), never a word of a conversation; only while nobody is at the page; never the hands.
  // OFF UNTIL THEY TURN IT ON in this browser, with the switch on the notifications page (kodeTells).
  // (with the switch off nothing is sent, and the thing is settled: it is not kept for a later yes)
  const away = createAway({ post: (kind, facts) => (kodeTells() && link?.notice ? link.notice(kind, facts) : true), shared: sharedTouch() });
  const STREAMS = new Set(['message.delta', 'message.block', 'tool.progress', 'subagent.progress', 'usage.context', 'usage.turn', 'usage.cost']);
  function tellAway(e, late) {
    if (!link?.notice || STREAMS.has(e.type)) return;   // (what streams by the hundred changes nothing it holds)
    const of = e.sid ? S.sessions.get(e.sid) : null;
    const kept = S.keep?.sid ? S.sessions.get(S.keep.sid) : null;
    const ends = !!of && (e.type === 'turn.ended' || e.type === 'session.ended');
    away.heard(e, {
      where: of?.cwd ? folderName(of.cwd) : '',
      waiting: !!of && of.waiting > 0,          // this conversation's own cards, not anybody's
      hands: !!of?.hands,
      keep: S.keep,
      keepWhere: kept?.cwd ? folderName(kept.cwd) : '',
      // (asked at an end only) work of this conversation that goes on by itself: a task still at it in the
      // background; its line armed for the limit's reset
      goesOn: ends && [...of.byKey.values()].some((it) => it.kind === 'tool' && it.status === 'running' && it.background),
      wake: ends ? S.wake.get(e.sid) || null : null,
    }, { late });
  }
  // (anything they do on the page says they are here; so does coming back to it: the visibilitychange below)
  for (const ev of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart']) globalThis.document?.addEventListener?.(ev, () => away.touched(), { passive: true, capture: true });
  // THEN COME BACK (2026-11-27). The sign-in step ends with those words, and
  // coming back did nothing: the step stayed, and the refusal above it, until
  // "Check again" was found and pressed. On Colin's screen that button was
  // below the fold; he signed in and the page went on telling him to. Coming
  // back IS the signal. While a tool the room would start with waits on its
  // setup (a sign-in, an install, a key), the page asks y3kode to look again
  // whenever it is looked at again: shown again, or its window brought to the
  // front again (the terminal and the browser's sign-in page are both
  // somewhere else). It is the question "Check again" asks, no more than once
  // in a few seconds (`lookGapMs`), and twice more a little later
  // (`lookLaterMs`), because the terminal may still be finishing the sign-in
  // when the page is first returned to. Nothing is asked while no tool is
  // waiting, while the room is shut, or while the page is hidden; and a second
  // return inside the few seconds leaves the later looks where they were.
  let lookedAt = 0, lookRun = null, lookTimer = 0;
  function setupWaiting() {
    if (!ui || !transport || S.conn !== 'connected' || !S.providers.length) return null;
    const ids = [home.gateFor, home.errorFor?.tool, chosenProvider(), S.recent[0]?.provider].filter(Boolean);
    return S.providers.find((p) => ids.includes(p.id) && needsSetup(p)) || null;
  }
  function lookAgain(nth = 0) {
    if (globalThis.document?.visibilityState === 'hidden' || !setupWaiting()) return null;
    if (lookRun) return lookRun;
    if (Date.now() - lookedAt < lookGapMs) return null;
    clearTimeout(lookTimer); lookTimer = 0;
    lookedAt = Date.now();
    lookRun = Promise.resolve(cmd({ cmd: 'provider.refresh' })).then((r) => {
      if (!r?.ok || !Array.isArray(r.providers)) return;
      S.providers = r.providers;
      redrawHome();
      if (ui && drawerKind === 'providers') renderProviders();
    }).catch(() => {}).finally(() => {
      lookRun = null;
      if (nth < lookLaterMs.length && setupWaiting()) { lookTimer = setTimeout(() => lookAgain(nth + 1), lookLaterMs[nth]); lookTimer.unref?.(); }
    });
    return lookRun;
  }
  // (one listener for the page being seen again: the tab's mark, the turn's
  // clock, which stops while the page cannot be seen (workClock), and the look)
  globalThis.document?.addEventListener?.('visibilitychange', () => { markTab(); workClock(); if (globalThis.document.visibilityState !== 'hidden') { away.touched(); lookAgain(); } });
  globalThis.window?.addEventListener?.('focus', () => lookAgain());

  // CAPTIONS IN KODE ARE MESSAGES (2026-11-02, Colin: "text that gets output to the screen
  // doesn't disappear and conflicts in kode -- in kode, let's always have messages show up as a
  // chat message"). What the house would write over the room as a caption (main.js showCaption)
  // — the presence's words as they stream in, and its own lines: a turn that did not come back,
  // and why — is a message in the conversation instead, one that grows in place while the words
  // come; the overlay stays off while kode is open (styles.css). The person's own words are in
  // the room already (sent) or in the box (dictation), so theirs are not written twice. With no
  // conversation on screen, the planning thread is the conversation.
  let capLine = null;   // { sid, id, text } the presence's message still being written
  let capNo = 0;
  let planCap = false;  // the planning thread's last line is a caption still being written
  const sameStart = (a, b) => { const x = String(a).replace(/\s+/g, ' ').trim(), y = String(b).replace(/\s+/g, ' ').trim(); return x.startsWith(y) || y.startsWith(x); };
  function caption(text, who) {
    if (!root) return false;
    if (who === 'you') return true;
    const t = String(text || '').trim();
    if (!t) return true;
    const s = currentSession();
    if (!s) {
      const last = plan.items[plan.items.length - 1];
      if (planCap && last?.who === 'presence' && sameStart(t, last.text)) last.text = t;
      else plan.items.push({ who: 'presence', text: t });
      planCap = true;
      plan.waiting = false;
      plan.rev++;
      redrawHome();
      return true;
    }
    if (capLine && capLine.sid === s.sid && sameStart(t, capLine.text)) {
      capLine.text = t;
      roomLine(s, { type: 'local.orion.update', id: capLine.id, text: t });
      return true;
    }
    capLine = { sid: s.sid, id: ++capNo, text: t };
    roomLine(s, { type: 'local.orion', who: 'orion', text: t, name: companion()?.name, id: capLine.id });
    return true;
  }

  // What was said to the presence from here comes back on the house's own chat
  // event; shown in this session's transcript, never sent to the coder. A reply
  // the caption already wrote (above) is finished there, not written twice.
  function onChat(ev) {
    const d = ev.detail || {};
    if (d.role !== 'presence' || !root) return;
    const s = currentSession();
    const said = String(d.text || '');
    if (!s && planCap) {
      const last = plan.items[plan.items.length - 1];
      if (last?.who === 'presence' && sameStart(said, last.text)) {
        last.text = said; planCap = false; plan.waiting = false; plan.rev++; redrawHome();
        return;
      }
    }
    if (s && capLine && capLine.sid === s.sid && sameStart(said, capLine.text)) {
      roomLine(s, { type: 'local.orion.update', id: capLine.id, text: said });
      capLine = null;
      return;
    }
    if (Date.now() - orionAt > 3 * 60 * 1000) return;
    if (!s) {
      // no session on screen: this is the planning thread's turn
      if (!plan.waiting) return;
      plan.waiting = false;
      plan.items.push({ who: 'presence', text: String(d.text || '') });
      plan.rev++;
      redrawHome();
      return;
    }
    const out = apply(S, { sid: s.sid, type: 'local.orion', who: 'orion', text: String(d.text || ''), name: companion()?.name }, { replay: true });
    for (const it of out.changed) dirty.add(it);
    frame();
  }

  function schedule(kind) { if (kind === 'engine') engineDirty = true; else metaDirty = true; frame(); }
  function frame() { if (!raf) raf = requestAnimationFrame(flush); }

  // One pass per frame, writes only: the toolbar and the dock are patched in
  // place, each changed item is patched where it stands (a reply keeps its
  // element for its whole life), and following the newest line is left to the
  // scroll listener and a ResizeObserver (see follow) — nothing here reads the
  // layout. It used to read it twice per flush (scrollHeight before the item
  // swaps and again after), each a full synchronous layout of the pane.
  function flush() {
    raf = 0;
    if (!root) { dirty.clear(); agentDirty.clear(); return; }
    const s = currentSession();
    // Each part of a frame on its own (2026-11-15). The bar or the dock
    // throwing left the transcript undrawn, for as long as they went on
    // throwing; one item throwing left every item after it undrawn, and what
    // was waiting to be drawn was never put down.
    const part = (fn) => { try { fn(); } catch (err) { report(err); } };
    if (engineDirty) { engineDirty = false; part(renderChrome); if (!s) part(renderHome); }
    else if (metaDirty) part(() => renderBar(s));
    // home listing the sessions running (start, too-many): one of them ended or changed
    if (!s && home.full && tabsDirty) part(renderHome);
    if (metaDirty) part(renderDock);
    metaDirty = false;
    tabsDirty = false;
    // a session became the one to show without anyone asking for it (started
    // from another page, or by the engine): draw it, don't patch into another
    const switched = !!s && (s !== shown || viewingSid !== shownAs);
    if (switched) part(rebuildTranscript);
    else if (s && (dirty.size || agentDirty.size)) {
      fresh.clear();
      for (const it of dirty) part(() => patchItem(it));
      for (const id of agentDirty) {
        const a = s.agents.get(id);
        const t = a?.callId && s.byKey.get('t:' + a.callId);
        if (t) part(() => agentLine(els.get(t.uid), a.text, taskSummary(t)));
      }
      fresh.clear();
      if (!ro && atBottom) ui.scroll.scrollTop = ui.scroll.scrollHeight; // no ResizeObserver: the old way
    }
    // the comparison follows every session in its group, and the session on screen
    if (cmpDirty || switched) { cmpDirty = false; part(renderCompareStrip); part(renderCompareView); }
    dirty.clear();
    agentDirty.clear();
  }

  const currentSession = () => (viewingSid ? S.sessions.get(viewingSid) : activeSession(S));

  // --- the frame ------------------------------------------------------------------
  function open() {
    ownTurn();   // (kode's conversation, put off while only the presence's hands were connected, is picked up now)
    connect();
    // Already open: a pairing link that arrived since (main.js, hashchange)
    // is still this screen's to act on.
    if (root) { pairFromLink(); if (home.pairing) redrawHome(); return; }
    dropLeaving();
    root = h('div.code-root', { role: 'region', 'aria-label': 'y3kode' });
    ui = {
      pane: h('div.cv-pane'),
      barWrap: h('div.cv-barwrap'),
      // the toolbar's edges into the room: one line under it, and narrow, one over it too (styles.css .cv-barline)
      barLines: [h('i.cv-barline.bottom', { 'aria-hidden': 'true' }), h('i.cv-barline.top', { 'aria-hidden': 'true' })],
      bar: h('div.cv-bar'),
      cmp: h('div.cv-cmpstrip', { hidden: true, role: 'status' }),   // "comparing: … · 3 answering" (renderCompareStrip)
      banner: h('div.cv-banner'),
      main: h('div.cv-main'),
      scroll: h('div.cv-scroll'),
      list: h('div.cv-list'),
      homeEl: h('div.cv-home'),
      dock: h('div.cv-dock'),
      drawer: h('div.cv-drawer', { hidden: true }),
    };
    ui.scroll.append(ui.list);
    ui.barWrap.append(ui.bar, ...ui.barLines);
    ui.main.append(ui.scroll, ui.homeEl, ui.drawer);
    ui.pane.append(ui.barWrap, ui.cmp, ui.banner, ui.main, ui.dock);
    root.append(ui.pane);
    // On BODY, like the world: the home panel carries transforms, and a
    // transformed ancestor quietly turns position:fixed into a small box.
    document.body.appendChild(root);
    // THE FRESH LOOK (2026-10-29; styles.css, the block of that name): the orb
    // keeps the centre and the room is laid around it. The composer lives in
    // the site's own chat bar while a session is on screen (renderDock,
    // body.kode-chat); the toolbar wears the house's thin liquid ring, asked
    // for by name (mercury-mount.js liquid — nothing inside the room is ringed
    // on its own); the conversation's scroller takes the pointer over the whole
    // room, so every wheel scrolls it natively, and a press in a gap between the
    // bubbles is handed to the orb (orbThrough; 4 Dec 2026). A wheel over the
    // orb outside the room still scrolls the conversation (onWheel).
    chatHost = document.querySelector('#chat .chat-menu');
    // THE TOP BOX'S BORDER IS THE FRAME'S (Colin, 29 Nov 2026: "the silver border for the top kode box merged with the
    // larger rectangular border of the navigation bars, instead of sitting inside it ... one horizontal line that forms a
    // T (rotated 90 deg) on the left and right sides"): the toolbar spans the room the frame leaves, and its edge into
    // the room is one line poured as the frame's own border is (mercury-mount.js LIVE_BORDER), its ends under the
    // frame's sides: a ⊢ and a ⊣. (It wore a thin ring of its own, inside the frame.)
    // (slice 5; Colin, 1 Dec 2026: "the edges of the intersection are 90 deg instead of curving, flowing into one
    // another"): its ends flow into the frame's sides, curving (mercury-buttons.js, a divider's `tee`)
    ui.barLines.forEach((line, i) => window.Y3K?.liquid?.ring?.(ui.barWrap, { trackTarget: line, shape: 'line', framePx: 6, tee: 9, viscosity: 2.6, trans: 0, seed: 71.3 + i * 2.9, visibleWhen: () => !!root }));
    window.addEventListener('wheel', onWheel, { passive: true });
    watchChat();
    root.addEventListener('y3k:shell-to-coder', (e) => shellToCoder(e.detail));
    // (on a narrow screen the orb's band is hidden while it resizes by
    // social.showView, in the same task that moves it — body.code-shifting)
    follow();
    ui.scroll.addEventListener('pointerdown', orbThrough);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('y3k:chat', onChat);
    window.addEventListener('y3k:code-mic', onMicAsk);     // a hand held on the composer (reach.js → main.js)
    // a picture let go anywhere in the room but the chat bar is the coder's (onDrop)
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    // (a drag that begins on this page is the browser's own: a picture's address is taken only from outside)
    window.addEventListener('dragstart', onDragStart);
    window.addEventListener('dragend', onDragEnd);
    ui.scroll.addEventListener('scroll', () => { ui.scroll.classList.toggle('scrolled', ui.scroll.scrollTop > 4); });
    // THE ROOM'S CENTRE, FOR THE ORB (slice 5; styles.css "THE ORB AT THE ROOM'S CENTRE"): the toolbar's line is where the
    // room the orb is centred in begins. Kept as --cv-bar-b while the room is open, and the orb told when it moves.
    if (typeof ResizeObserver === 'function') { barSeen = new ResizeObserver(markBar); barSeen.observe(ui.barWrap); }
    window.addEventListener('resize', markBar);
    pairFromLink();
    renderChrome();
    renderDock();
    rebuildTranscript();
    markBar();
  }
  let barSeen = null, barB = 0;
  function markBar() {
    const b = Math.round(ui?.barWrap?.getBoundingClientRect?.().bottom || 0);
    if (!(b > 0) || b === barB) return;
    barB = b;
    document.body.style?.setProperty?.('--cv-bar-b', b + 'px');
    window.Y3K?.body?.reframe?.();
  }

  function close() {
    clearTimeout(agentsTimer); agentsTimer = 0;   // the agent panel refreshes only while open
    if (burnPoll) { clearInterval(burnPoll); burnPoll = null; }   // the burn strip polls only while the room is open
    if (mic.release) stopMic();      // the microphone is never left open behind a closed room
    if (dialog.el) closeDialog(false);
    closeSlash(); slash.el = null; slash.wrap = null;
    shortcuts.open = false; shortcuts.el = null;
    closePanel();
    closePicture();                  // (a picture opened large goes with the room)
    forgetNear();                    // (and nothing is watched for a room that is gone)
    closeCompareView(); cmp.key = null;
    document.removeEventListener('keydown', onKey, true);
    window.removeEventListener('y3k:chat', onChat);
    window.removeEventListener('y3k:code-mic', onMicAsk);
    window.removeEventListener('dragover', onDragOver);
    window.removeEventListener('dragleave', onDragLeave);
    window.removeEventListener('drop', onDrop);
    window.removeEventListener('dragstart', onDragStart);
    window.removeEventListener('dragend', onDragEnd);
    innerDrag = false;
    window.removeEventListener('wheel', onWheel);
    unwatchChat();
    for (const line of ui.barLines) window.Y3K?.liquid?.unring?.(line);
    barSeen?.disconnect(); barSeen = null; window.removeEventListener('resize', markBar);
    document.body.style?.removeProperty?.('--cv-bar-b'); barB = 0;   // (the orb goes back to the window's centre with the room)
    letGoPours();                    // the composer's glyphs, the modes: let go with the room
    document.body.classList.remove('kode-chat');
    if (dockUi?.box && chatHost && dockUi.box.parentNode === chatHost) dockUi.box.remove();
    chatHost = null;
    lastReact = null;
    leave(root);
    root = null; ui = null;
    workClock();                     // no room, no clock
    els.clear();
    ro?.disconnect(); ro = null;
    capSeen?.disconnect();         // the folds watched in a room that is gone
    rebuildGen++; prepending = false;
    shown = null; shownSid = null; bar = null; dockUi = null;
  }

  // Leaving fades the room out (0.2s, the same as the orb's column fades back
  // in) instead of cutting to the room behind; it takes no clicks meanwhile.
  let leaving = null;
  function leave(el) {
    if (!el) return;
    dropLeaving();
    leaving = el;
    el.classList.add('leaving');
    el.setAttribute('aria-hidden', 'true');
    setTimeout(() => { el.remove(); if (leaving === el) leaving = null; }, 220);
  }
  function dropLeaving() { leaving?.remove(); leaving = null; }

  // --- toolbar -----------------------------------------------------------------------
  function renderChrome() {
    if (!ui) return;
    const s = currentSession();
    renderBar(s);
    renderCompareStrip();
    renderBanners(s);
  }

  // THE CONTEXT PANEL (render/context-panel.js): Claude's context-window
  // popover, in y3k's glass. The ring and the plan bars open it; it asks for
  // fresh numbers as it opens, follows them while open, and closes on Escape,
  // a click elsewhere, or the same click again.
  //
  // ONE PANEL ELEMENT FOR AS LONG AS IT IS OPEN. It was built anew and swapped
  // in on every meta event of the session on screen (usage, todos, git, each
  // subagent's progress line: up to 40 a second), so it replayed its fade-in,
  // lost its scroll and the keyboard's focus, dropped a click that spanned a
  // rebuild, and measured the toolbar right after writing to it. Now it is
  // redrawn only when what it shows changes (its key), into the same element,
  // with focus put back on the same control; it is measured only as it opens
  // and when the window resizes. Opened from the keyboard, focus goes into it
  // (it sits after the whole pane), and back to what opened it on Escape.
  const PANEL_ID = 'cv-context-panel';
  const panel = { open: false, details: false, el: null, key: null, from: null };
  function togglePanel(from = null, byKey = false) { if (panel.open) closePanel(); else openPanel(from, byKey); }
  function openPanel(from = null, byKey = false) {
    const s = currentSession();
    if (!s || !ui) return;
    panel.open = true;
    panel.from = from;
    cmd({ cmd: 'session.contextUsage', sid: s.sid }).catch(() => {});
    cmd({ cmd: 'session.limits', sid: s.sid }).catch(() => {});
    renderPanel();
    if (!panel.el) return;
    placePanel();
    window.addEventListener('resize', placePanel);
    expanded();
    if (byKey) panel.el.querySelector('.cx-head')?.focus();
  }
  // `refocus`: the keyboard was in the panel (Escape, Compact) — it goes back
  // to the ring or bars that opened it. A click elsewhere keeps its own focus.
  function closePanel(refocus = false) {
    const back = refocus && !!panel.el?.contains(document.activeElement);
    panel.open = false;
    panel.el?.remove();
    panel.el = null;
    panel.key = null;
    window.removeEventListener('resize', placePanel);
    expanded();
    if (back) (panel.from?.isConnected ? panel.from : bar?.ring)?.focus();
  }
  function renderPanel() {
    const s = currentSession();
    if (!panel.open || !s || !ui || !bar?.ring) { if (panel.open) closePanel(); return; }
    const plan = billingOf({ authSource: s.authSource, account: S.accounts?.[s.provider] }).plan;
    const limits = s.usage.limits || lastLimits();
    const busy = s.state === 'running';
    // everything it draws; the minute too, for "Resets in N min"
    const key = JSON.stringify([s.sid, panel.details, busy, plan, s.usage.context, s.usage.reread?.tokens || 0, limits?.windows || null, S.compact, S.helpers, S.awake, Math.floor(Date.now() / 60000)]);
    if (key === panel.key) return;
    panel.key = key;
    const el = contextPanel({
      // (the room is Claude Code's: another coder's conversation is offered no choice that would do nothing)
      ctx: s.usage.context, limits, plan, open: panel.details, busy, room: s.provider === 'claude' ? S.compact : null, reread: s.usage.reread || null, helpers: s.provider === 'claude' ? S.helpers : null,
      // staying awake while there is work (y3kode 0.3.52): the engine keeps the switch, and says it back to every page
      awake: S.awake,
      onAwake: async (on) => {
        const r = await cmd({ cmd: 'awake.set', on });
        if (!r?.ok) { toast(r?.error || 'could not change it'); return; }
        // (its answer says how it now stands; so does awake.changed, to this page and every other)
        if (r.able) { S.awake = { able: true, on: !!r.on, held: r.held || null, why: r.why || null, plugged: r.plugged ?? null }; renderPanel(); }
      },
      onToggle: () => { panel.details = !panel.details; renderPanel(); },
      // the room: the engine keeps it, and says it back (compact.changed) to every page
      onRoom: async (window) => {
        const r = await cmd({ cmd: 'compact.set', window });
        if (!r?.ok) { toast(r?.error || 'could not change it'); return; }
        // (its answer says the room as it now is; so does compact.changed, to this page and every other)
        if (Array.isArray(r.choices)) { S.compact = { window: r.window | 0, own: r.own || null, choices: r.choices, default: r.default | 0 }; renderPanel(); }
      },
      // the helpers' model (2026-12-10): kept by the engine, and said back (helpers.changed) to every page
      onHelpers: async (model) => {
        const r = await cmd({ cmd: 'helpers.set', ...(model ? { model } : {}) });
        if (!r?.ok) { toast(r?.error || 'could not change it'); return; }
        const next = helpersOf(r);
        if (next) { S.helpers = next; renderPanel(); }
      },
      onCompact: async () => {
        closePanel(true);
        const r = await cmd({ cmd: 'session.send', sid: s.sid, text: '/compact ' + COMPACT_FOCUS });   // (it went bare until 24 Dec 2026, and kept what it liked)
        if (!r?.ok) toast(r?.error || 'could not compact the session');
      },
    });
    if (!panel.el) {
      el.setAttribute('id', PANEL_ID);
      el.tabIndex = -1;
      root.appendChild(el);
      panel.el = el;
      return;
    }
    const had = panelFocus();
    swap(panel.el, [...el.childNodes]);
    if (had) {
      const want = had === 'compact' ? [...panel.el.querySelectorAll('.cx-btn')].find((b) => !b.classList.contains('cx-more')) : had === 'shell' ? null
        : had.startsWith('room:') ? [...panel.el.querySelectorAll('.cx-roomopt')].find((b) => b.textContent === had.slice(5)) : panel.el.querySelector('.' + had);
      // gone, or not to be pressed now (Compact once a turn starts): the head
      (want && !want.disabled ? want : panel.el.querySelector('.cx-head') || panel.el).focus();
    }
  }
  // which of the panel's controls has the keyboard, by what it is (the panel
  // itself is kept, and the keyboard with it)
  function panelFocus() {
    const a = document.activeElement;
    if (!a || a === panel.el || !panel.el?.contains(a)) return null;
    // (a room option by its own words, 0.3.28: the keyboard goes back to the option it was on)
    return a.classList.contains('cx-head') ? 'cx-head' : a.classList.contains('cx-more') ? 'cx-more' : a.classList.contains('cx-roomopt') ? 'room:' + a.textContent
      : a.classList.contains('cx-btn') ? 'compact' : 'shell';
  }
  // fixed, under the ring, its right edge on the toolbar's right edge
  function placePanel() {
    if (!panel.el || !bar?.ring) return;
    const at = bar.ring.getBoundingClientRect();
    const right = bar.right?.getBoundingClientRect?.() || at;
    panel.el.style.top = Math.round(at.bottom + 8) + 'px';
    // never taller than the window under the ring: with its rows (the room, the helpers, staying awake) it outgrew a
    // small window, and what is fixed in place cannot be scrolled to; inside, it scrolls (styles.css .cx-panel)
    panel.el.style.maxHeight = Math.max(160, Math.round(window.innerHeight - (at.bottom + 8) - 12)) + 'px';
    panel.el.style.right = Math.max(12, Math.round(window.innerWidth - right.right)) + 'px';
  }
  // the ring and the bars say whether the panel they open is open
  function expanded() {
    const v = String(panel.open);
    for (const el of [bar?.ring, bar?.bars]) {
      if (!el || el.getAttribute('aria-expanded') === v) continue;
      el.setAttribute('aria-expanded', v);
      if (panel.open) el.setAttribute('aria-controls', PANEL_ID); else el.removeAttribute('aria-controls');
    }
  }
  // a click outside closes it — the ring and bars toggle it themselves
  document.addEventListener('pointerdown', (e) => {
    if (!panel.open || !panel.el) return;
    if (panel.el.contains(e.target) || e.target.closest?.('.mt-ctx, .mt-limits')) return;
    closePanel();
  }, true);

  // THE TOOLBAR IS PATCHED, NOT REBUILT. It was torn down and made again on
  // every meta event — usage, git, todos, each subagent's progress line — and,
  // through its chrome, on every delta from a session not on screen. That
  // snapped an open model or effort <select> shut under the cursor, restarted
  // every pulse on the tabs, and left the meters no element that lived long
  // enough for their sweep and width transitions to run. Now the bar is built
  // once per open(); each part keeps its element and only its classes change;
  // the meters move in place; each control is redrawn only when what it shows
  // changes (its key), and a <select> never while it has focus.
  let bar = null;
  function renderBar(s) {
    if (!ui) return;
    if (!bar) {
      const right = toolButtons();
      bar = {
        right, tools: [...right.children], keep: right.querySelector('.cv-keep'), burn: right.querySelector('.cv-burn'),
        rapid: right.querySelector('.cv-rapid'), ultra: right.querySelector('.cv-ultra'),
        ring: null, bars: null, cost: null, tell: slot(), back: slot(), usage: slot(),
        row2: h('div.cv-controls'), name: slot(), folder: slot(), provider: slot(), model: slot(), effort: slot(), modes: slot(), persona: slot(),
      };
      bar.row = h('div.cv-row', right);
      bar.right = right;
      // the ring and the plan bars open the context panel
      right.addEventListener('click', (e) => { const m = e.target.closest('.mt-ctx, .mt-limits'); if (m) togglePanel(m); });
      right.addEventListener('keydown', (e) => { const m = (e.key === 'Enter' || e.key === ' ') && e.target.closest('.mt-ctx, .mt-limits'); if (m) { e.preventDefault(); togglePanel(m, true); } });
      // a <select> whose redraw waited for it to lose focus gets it now
      bar.row2.addEventListener('focusout', () => schedule('meta'));
    }
    renderMeters(s);
    renderControls(s);
    arrange(ui.bar, [bar.row, s ? bar.row2 : null]);
    pourIn(ui.bar);      // the modes
  }

  // ONE CONVERSATION, FOREVER (Colin, 2026-10-29: "no new chats -- no
  // separate history -- no different contexts and chats -- just one
  // conversation forever ... it keeps a thread alive. our friendship doesn't
  // have to get wiped every time"). There is no tab strip, no "+", no Past
  // sessions: the room opens on the conversation it last had (continueLast,
  // below), and a line said to one that has ended continues it first (send).
  // What still starts over is the person's own word: /clear and /new stop the
  // session they leave (stopSession, asking first if it is mid-turn) and show
  // the folders. When a fifth session is refused (compare's second opinions
  // count), the folder screen lists the ones running, each with a Stop.
  //
  // One at rest stops at once. One in the middle of a turn asks first:
  // stopping it cuts the turn short, and a stray click should not. Stopped is
  // not gone: the conversation is kept, and a line said to it goes on from
  // there. One that has ended has nothing to stop (true: the caller goes on).
  // A second word while the first is asking or being answered does nothing.
  // Put a session on screen (a second opinion's, from the compare view, to
  // answer what it asks; the one the question was asked from, to go back).
  function showSession(sid) {
    const y = S.sessions.get(sid);
    if (!y) return;
    viewingSid = null; S.active = sid; y.unread = false;
    rebuildTranscript(); renderChrome(); renderDock();
  }

  const stopping = new Set();
  async function stopSession(s) {
    if (s.state === 'ended' || s.closing) return true;
    if (stopping.has(s.sid)) return false;
    stopping.add(s.sid);
    try {
      if (s.state === 'running' || s.state === 'waiting') {
        const go = await confirmDialog({
          title: `Stop ${AGENT_NAME[s.provider] || 'the coder'} in ${folderName(s.cwd)}?`,
          text: 'It is in the middle of a turn. What it has done to files stays done, and the conversation is kept.',
          ok: 'Stop', cancel: 'Cancel',
        });
        if (!go) return false;
        if (s.state === 'ended') return true;   // it ended while it asked
      }
      const r = await cmd({ cmd: 'session.stop', sid: s.sid });
      if (!r?.ok) { toast(r?.error || 'could not stop it'); return false; }
      s.closing = true;
      toast(s.providerSessionId ? 'Stopped. Say more and it goes on from here.' : 'Stopped.');
      return true;
    } finally { stopping.delete(s.sid); }
  }

  function renderMeters(s) {
    const lim = s ? (s.usage.limits || lastLimits()) : lastLimits();
    if (s) {
      if (bar.ring) updateRing(bar.ring, s.usage.context); else { bar.ring = contextRing(s.usage.context); bar.ring.tabIndex = 0; bar.ring.setAttribute('role', 'button'); }
      const billing = { ...billingOf({ authSource: s.authSource, account: S.accounts?.[s.provider] }), fast: s.usage.fastTurns | 0 };
      if (bar.cost) updateCost(bar.cost, s.usage.cost, billing); else bar.cost = costChip(s.usage.cost, billing);
    }
    if (s || lim) {
      const next = bar.bars ? updateBars(bar.bars, lim) : limitBars(lim);
      if (bar.bars && next !== bar.bars) bar.bars.replaceWith(next);
      bar.bars = next;
    }
    const comp = companion();
    keyed(bar.tell, s && comp && s.usage.turns && !told.has(s.sid) && !s.noteBack ? `${s.sid}|${comp.name}` : null, () => {
      const tell = h('button.cv-iconbtn.cv-glyphbtn.cv-tell', { type: 'button', title: `Tell ${comp.name} about this session` }, tellGlyph(h('span.or-dot')));
      tell.addEventListener('click', () => { s.noteBack = { text: draftBack(s) }; renderDock(); renderMeters(currentSession()); });
      return tell;
    });
    // A WINDOW THAT IS FULL, SAID PLAINLY, AND THE PLAN'S OWN PAGE ONE PRESS AWAY (slice 4; Colin, 29 Nov 2026: "you
    // can't reset your limit in y3k"). Nobody can reset a limit, here or anywhere: what can be said is when it is back
    // ("Fable: back Thu 3:00 PM"), and where usage credits are his to turn on and cap: claude.ai/settings/usage, his
    // own page. y3k only links to it; nothing here turns credits on, buys or spends.
    const full = fullWindows(lim);
    keyed(bar.back, full.length ? full.map((f) => f.text).join('|') : null,
      () => h('span.mt-back', { role: 'status', title: 'A limit of your plan that is used up, and when it is back. Nobody can reset it early; usage credits, on your plan\'s usage page, carry work past it.' }, ...full.map((f) => h('span', f.text))));
    keyed(bar.usage, (s ? s.provider === 'claude' : !!lim) ? 'usage' : null,
      () => h('a.mt-usage', { href: USAGE_URL, target: '_blank', rel: 'noopener noreferrer', title: 'Your plan\'s usage, its limits and your usage credits, on claude.ai: yours to manage there. y3k never turns credits on or buys anything.' }, 'usage', h('span.mt-arrow', { 'aria-hidden': 'true' }, '↗')));
    arrange(bar.right, [s ? bar.ring : null, s || lim ? bar.bars : null, bar.back.el, bar.usage.el, s ? bar.cost : null, bar.tell.el, ...bar.tools]);
    if (bar.bars && !bar.bars.hasAttribute('tabindex')) { bar.bars.tabIndex = 0; bar.bars.setAttribute('role', 'button'); }
    paintRapid(s);
    paintUltra(s);
    if (bar.burn) { const on = !!S.burn?.on; bar.burn.classList.toggle('on', on); bar.burn.setAttribute('aria-pressed', String(on)); bar.burn.title = burnTitle(S.burn); bar.burn.hidden = !S.burn?.available && !on; tintSwitch(bar.burn, on && EMBER); }
    if (bar.keep) { const on = !!S.keep?.on; bar.keep.classList.toggle('on', on); bar.keep.setAttribute('aria-pressed', String(on)); bar.keep.title = on ? KEEP_TITLE.on : KEEP_TITLE.off; tintSwitch(bar.keep, on && GREEN); }
    expanded();
    if (panel.open) renderPanel();
  }

  // the model of the conversation on screen, for your presence to think on too (own-brain.js liveModel)
  let liveKey = '';
  function noteLiveModel(s) {
    if (!s || s.provider !== 'claude' || viewingSid) return;
    const k = String(s.model || '');
    if (k === liveKey) return;
    liveKey = k;
    setLiveModel('claude', s.model || null);
  }
  function renderControls(s) {
    if (!s) return;
    noteLiveModel(s);
    const off = s.state === 'ended' || !!viewingSid;
    const p = S.providers.find((x) => x.id === s.provider);
    if (!holds(bar.name)) keyed(bar.name, [s.sid, s.named ? s.title : '', !!viewingSid].join('|'), () => nameChip(s));
    keyed(bar.folder, [s.sid, s.cwd, s.branch, s.git?.files?.length || 0, s.git?.ahead || 0].join('|'),
      () => h('span.cv-chip.cv-folder', { title: s.cwd }, icon('folder'), h('span', folderName(s.cwd)), gitChip(s)));
    keyed(bar.provider, [s.sid, s.provider, s.state === 'ended' ? 'off' : s.state === 'running' ? 'run' : 'ok', p?.label, p?.version].join('|'), () => providerChip(s));
    if (!holds(bar.model)) keyed(bar.model, [s.sid, s.model, off, JSON.stringify(modelOptions(s.provider))].join('|'), () => modelSelect(s));
    if (!holds(bar.effort)) keyed(bar.effort, [s.sid, s.model, s.effort, off, JSON.stringify(modelOptions(s.provider).find((o) => o.id === s.model)?.efforts || null)].join('|'), () => effortSelect(s));
    markModes(keyed(bar.modes, [s.sid, off, s.provider, (p?.modes || MODES).join()].join('|'), () => modeSwitch(s)), s.mode);
    keyed(bar.persona, 'persona', personaSlider);   // built once: its own input keeps it current
    arrange(bar.row2, [bar.name.el, bar.folder.el, bar.provider.el, bar.model.el, bar.effort.el, bar.modes.el, bar.persona.el]);
  }

  // THE CONVERSATION'S NAME (2026-11-02, y3kode 0.3.13). Colin: "give us an
  // option to name and rename the chat while keeping the singular thread".
  // The one conversation can carry a name: the first thing on the toolbar's
  // second row, pressed to write it (Enter keeps it, Esc leaves it as it was,
  // an empty name unnames it), or /rename <name>. Nothing starts: the engine
  // keeps the name in its index, every resume, revival and going back takes it
  // from the one it continues, and it is Claude Code's own name for the
  // session from its next start ("y3k: <name>").
  const NAME_ENGINE = '0.3.13';
  const NAME_MAX = 80;
  function nameChip(s) {
    const b = h('button.cv-chip.cv-name' + (s.named ? '' : '.unnamed'), { type: 'button', title: s.named ? 'Rename this conversation' : 'Name this conversation', disabled: !!viewingSid },
      icon('pencil'), h('span', s.named && s.title ? s.title : 'name it'));
    b.addEventListener('click', () => editName(s));
    return b;
  }
  function editName(s) {
    if (!bar?.name || viewingSid || !s) return;
    if (!versionAtLeast(hello?.version, NAME_ENGINE)) { toast(`Naming the conversation needs y3kode ${NAME_ENGINE} — update y3kode.`); return; }
    const was = s.named ? s.title || '' : '';
    const input = h('input.cv-nameinput', { type: 'text', value: was, maxlength: String(NAME_MAX), placeholder: 'a name for this conversation', 'aria-label': 'The conversation\'s name', spellcheck: 'false' });
    let done = false;
    const finish = async (keep) => {
      if (done) return;
      done = true;
      const v = input.value;
      bar.name.key = undefined;          // drawn again, whatever happens
      input.blur?.();
      if (keep && v.trim() !== was) await renameThread(s, v);
      schedule('meta');
      renderControls(currentSession());
    };
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation?.(); finish(true); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation?.(); finish(false); }
    });
    input.addEventListener('blur', () => finish(true));
    if (bar.name.el?.parentNode) bar.name.el.replaceWith(input);
    bar.name.el = input;
    input.focus?.();
    try { input.select?.(); } catch { /* not every field */ }
  }
  async function renameThread(s, name) {
    if (!versionAtLeast(hello?.version, NAME_ENGINE)) { toast(`Naming the conversation needs y3kode ${NAME_ENGINE} — update y3kode.`); return false; }
    const r = await cmd({ cmd: 'session.rename', sid: s.sid, name: String(name || '').slice(0, 400) });
    if (!r?.ok) { toast(refusedWhy(r || {}, 'could not name it')); return false; }
    s.title = r.title || null; s.named = !!r.named;
    toast(r.named ? `Named “${r.title}”. The same conversation.` : 'Unnamed. The same conversation.');
    return true;
  }

  // --- patching helpers ----------------------------------------------------------------
  // A slot shows one piece that is redrawn only when its key changes; a null key
  // shows nothing. Where it sits is arrange()'s business.
  function slot() { return { key: undefined, el: null }; }
  function keyed(sl, key, build) {
    if (sl.key === key) return sl.el;
    sl.key = key;
    const el = key == null ? null : build() || null;
    if (sl.el?.parentNode && el) sl.el.replaceWith(el);
    else sl.el?.remove();
    sl.el = el;
    return el;
  }
  // focus inside: the person is using it (an open <select>, a half-made choice)
  const holds = (sl) => !!sl.el && ((!!document.activeElement && sl.el.contains(document.activeElement)) || !!sl.el.querySelector?.('.gs.open'));
  const put = (o, k, v) => { if (o[k] !== v) o[k] = v; };
  // Make `parent`'s children exactly `kids` (nulls skipped), in order, moving
  // only what is out of place: an element that stays is never taken out and put
  // back, so its focus, caret and running animation all survive.
  function arrange(parent, kids) {
    let at = parent.firstChild;
    for (const k of kids) {
      if (!k) continue;
      if (k === at) at = at.nextSibling;
      else parent.insertBefore(k, at);
    }
    while (at) { const n = at.nextSibling; parent.removeChild(at); at = n; }
  }

  // The toolbar's own buttons, made once with the bar.
  function toolButtons() {
    const right = h('div.cv-meters');
    // KEEP GOING (0.3.11): the switch. On, the engine on this computer speaks
    // for the person to this conversation — when the plan's limit lifts, when
    // nothing has been asked for a while, after a restart — see toggleKeep.
    const keep = h('button.cv-iconbtn.cv-glyphbtn.cv-keep', { type: 'button', title: KEEP_TITLE.off, 'aria-pressed': 'false' }, glyph('loop'));
    keep.addEventListener('click', () => toggleKeep());
    // THE CHECKLIST (checklist.js; 23 Dec 2026): what is planned, beside the switch that carries it on
    const plan = h('button.cv-iconbtn.cv-glyphbtn.cv-planbtn', { type: 'button', title: 'Checklist: what is planned, in order' }, glyph('plan'));
    plan.addEventListener('click', () => toggleDrawer('checklist'));
    // BURN (0.3.16): the switch for ~/orion/bin/burn, at the top of kode; only this button sets it
    const burnBtn = h('button.cv-iconbtn.cv-glyphbtn.cv-burn', { type: 'button', title: 'Burn: off', 'aria-pressed': 'false', hidden: true }, glyph('flame'));
    burnBtn.addEventListener('click', () => toggleBurn());
    // RAPID AND ULTRACODE (slice 4, y3kode 0.3.25): Claude Code's own, each the person's to switch, behind a sheet
    // that says what it costs (toggleRapid, toggleUltra); hidden for a tool that has neither
    const rapid = h('button.cv-iconbtn.cv-glyphbtn.cv-rapid', { type: 'button', title: 'Rapid', 'aria-pressed': 'false', hidden: true }, glyph('bolt'));
    rapid.addEventListener('click', () => toggleRapid());
    const ultra = h('button.cv-iconbtn.cv-glyphbtn.cv-ultra', { type: 'button', title: 'Ultracode', 'aria-pressed': 'false', hidden: true }, glyph('ultra'));
    ultra.addEventListener('click', () => toggleUltra());
    const keys = h('button.cv-iconbtn.cv-glyphbtn', { type: 'button', title: 'Coding tools and keys' }, glyph('key'));
    keys.addEventListener('click', () => toggleDrawer('providers'));
    const plug = h('button.cv-iconbtn.cv-glyphbtn', { type: 'button', title: 'Connectors' }, glyph('plug'));
    plug.addEventListener('click', () => toggleDrawer('connectors'));
    // THE AGENT PANEL (0.3.18): every live agent on this computer and what it is working on
    const agentsBtn = h('button.cv-iconbtn.cv-glyphbtn.cv-agentsbtn', { type: 'button', title: 'Agents: every live session and agent on this computer' }, glyph('agents'));
    agentsBtn.addEventListener('click', () => toggleDrawer('agents'));
    const act = h('button.cv-iconbtn.cv-glyphbtn', { type: 'button', title: 'What y3kode did on this computer' }, glyph('activity'));
    act.addEventListener('click', () => toggleDrawer('activity'));
    right.append(rapid, ultra, burnBtn, keep, plan, agentsBtn, plug, act, keys);
    return right;
  }

  // Redrawn with the rest of the chrome (engine events, switching sessions),
  // not on the meta events of a running turn.
  function renderBanners(s) {
    // banners: asking on the computer, connection
    const banners = [];
    for (const [, c] of S.consent) banners.push(ob.consentNote(c, transport));
    if (S.conn === 'reconnecting') banners.push(h('div.cv-note', 'Reconnecting to y3kode on this computer…'));
    // A NEWER y3kode (offerUpdate): said here, where the person is, with the
    // update one press away — asked on the computer first, as every update is
    if (updating) banners.push(h('div.cv-note.cv-update', updating === 'asking' ? 'Updating y3kode — if this computer asks, say yes there…' : `y3kode is restarting with ${offer?.version || 'the new version'}; the conversation comes back with it…`));
    else if (offer) {
      const go = h('button.cv-link', { type: 'button' }, 'update y3kode');
      go.addEventListener('click', () => doUpdate());
      const later = h('button.cv-link', { type: 'button' }, 'not now');
      later.addEventListener('click', () => { pref(UPDATE_LATER, offer.version); offer = null; renderChrome(); });
      banners.push(h('div.cv-note.cv-update', `y3kode ${hello?.version || ''} is answering, and ${offer.version} is out. `, go, ' · ', later));
    }
    if (viewingSid && s?.hands) banners.push(handsNote(s, true));
    else if (viewingSid && s) banners.push(h('div.cv-note', 'A past session, read-only. ', resumeButton(s)));
    // the presence's hands at work here from its room (handsFromRoom): said, with a look one press away
    const hw = viewingSid ? null : handsAtWork();
    if (hw) banners.push(handsNote(hw, false));
    // BURN (0.3.17): while the switch is on, a strip says what the unattended turn is doing, and opens
    // to a read-only feed of it (what it said, which tools it ran), refreshed every few seconds
    if (S.burn?.on) banners.push(burnStrip(S.burn));
    // the strip's clock runs only while the switch is on (a room at rest keeps no timers)
    if (S.burn?.on && !burnPoll) burnPoll = setInterval(pollBurn, 5000);
    else if (!S.burn?.on && burnPoll) { clearInterval(burnPoll); burnPoll = null; }
    // KEEP GOING: what the switch waits for, where the person is, with off one press away
    if (S.keep?.on) {
      const off = h('button.cv-link', { type: 'button' }, 'switch off');
      off.addEventListener('click', () => toggleKeep());
      banners.push(h('div.cv-note.cv-keepnote', keepLine(S.keep) + keepAwake(S.keep), ' · ', off));
    }
    swap(ui.banner, banners);
    ui.banner.hidden = !banners.length;
    root?.classList.toggle('has-session', !!s);
  }

  // KEEP GOING (2026-10-31, y3kode 0.3.11). Colin: "a system that when a switch
  // is turned on in the kode screen, you intelligently continue working as
  // soon as rates refresh, and if you have nothing to work on, you have free
  // reign to continue working, building, watching the life, etc." The switch is
  // the person's word, given once (CODE.md, line 9): the engine on their
  // computer keeps this conversation — when the plan's limit lifts it says "go
  // on", when a turn has ended and nothing has been asked for five minutes it
  // says "you have free reign", after a restart it picks the conversation up
  // — and every line it sends is drawn as its own, never as the person's. It
  // works with this page closed. Turning it on is a consent, in the site's
  // own words (consent.js: always · just this time · cancel); off is one press.
  const KEEP_ENGINE = '0.3.11';
  const KEEP_TITLE = {
    off: 'Keep going: when your plan\'s limit lifts, y3kode goes on by itself; with nothing asked, it takes the next thing on your checklist',
    on: 'Keeping going — y3kode goes on by itself when the limit lifts, and takes the next thing on your checklist when nothing is asked. Press to switch off',
  };
  const KEEP_NOTE = 'While this is on, y3kode on this computer keeps this conversation going by itself, spending your plan: when your '
    + 'plan\'s limit lifts it tells the coder to go on from where it stopped; when a turn has ended and you have asked nothing for '
    + 'five minutes, it tells the coder to take the next thing on your checklist, or, with nothing on it, that it has free reign — to choose '
    + 'what is worth doing next and do it; when a dropped connection cuts a turn off, it tells the coder to go on, and tries again until '
    + 'a turn gets through; and after y3kode restarts '
    + 'it picks the conversation up. When one model\'s own limit is reached (Fable\'s, say), it moves the conversation to the next model '
    + 'down until that limit resets, and says so. Every line it sends is shown here as its own. While it is due to go on and this computer is '
    + 'plugged in, y3kode keeps the computer from going to sleep (the screen still sleeps; the switch is in the context panel). '
    + 'It works with this page closed, in the mode chosen '
    + 'here: in ask or plan it waits for you at the first question. One press switches it off.';
  const at = (ms) => { try { return new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); } catch { return ''; } };
  // (0.3.34) keep going's step-down: the models in Claude Code's own short names, said as the picker says them
  const KEEP_MODELS = { fable: 'Fable', opus: 'Opus', sonnet: 'Sonnet', haiku: 'Haiku' };
  const keepModel = (f) => KEEP_MODELS[f] || 'another model';
  function keepLine(k) {
    if (k.paused === 'errors') return 'Keep going paused: three turns of its own failed in a row. Say something to start it again';
    if (k.paused === 'stopped') return 'Keep going paused: you stopped the conversation. It goes on when you say more';
    if (k.paused === 'ended') return 'Keep going paused: the conversation could not be picked up';
    if (k.paused === 'hands') return 'Keep going paused: it never speaks for your presence\'s hands';
    const w = k.waiting;
    // (every model it stepped down from: it moves back as soon as one of them resets)
    const left = Array.isArray(k.stepped?.steps) ? k.stepped.steps.map((x) => `${keepModel(x?.fam)}'s`) : [];
    const on = k.stepped?.now && left.length ? ` · on ${keepModel(k.stepped.now)} until ${left.join(' or ')} limit resets` : '';
    if (w?.reason === 'step') return `Keeping going · ${keepModel(w.from)}'s own limit was reached; it goes on with ${'picked' in w && !KEEP_MODELS[w.to] ? 'the model you chose' : keepModel(w.to)} in a moment`;
    // (a move the picker refused: it waits for that model's own limit, at the reset a window said, or tries again)
    if (w?.reason === 'limit' && KEEP_MODELS[w.fam]) return w.known ? `Keeping going · ${keepModel(w.fam)}'s own limit resets at ${at(w.until)}; it goes on then${on}` : `Keeping going · ${keepModel(w.fam)}'s own limit was reached; it tries again at ${at(w.until)}${on}`;
    if (w?.reason === 'limit') return `Keeping going · your plan's limit lifts at ${at(w.until)}; it goes on then${on}`;
    if (w?.reason === 'idle') return `Keeping going · nothing is waiting; it chooses what to do next at ${at(w.until)}${on}`;
    if (w?.reason === 'net') return `Keeping going · the connection dropped; it tries again at ${at(w.until)}${on}`;   // (y3kode 0.3.52)
    if (w?.reason === 'restart') return `Keeping going · y3kode restarted; it picks the conversation up at ${at(w.until)}${on}`;
    if (w?.reason === 'busy') return `Keeping going · a turn is on; it looks again when that ends${on}`;
    return `Keeping going${on}`;
  }
  // (y3kode 0.3.52) keep going is due to go on by itself, and this computer would be asleep by then: said beside it
  function keepAwake(k) {
    const a = S.awake;
    if (!a || !k?.on || k.paused || !k.waiting) return '';
    if (!a.on) return ' · this computer may be asleep by then: staying awake is switched off';
    if (a.held === 'wait' && a.plugged === false) return ' · on battery this computer sleeps when it is idle: plug it in to keep going';
    return '';
  }
  // AFTER A LIMIT, GO ON BY ITSELF (y3kode 0.3.27, wake.mjs). Colin, 7 Dec 2026: "we need a way to automatically keep
  // u going when the rate resets". Narrower than keep going: when the plan's limit stops a conversation, one line in
  // the dock says so and when it resets, and offers to go on by itself then, asked in the site's words (always · just
  // this time · no). "Always" is kept by the engine for this account, so it goes on with this page closed; armed, the
  // line says when, with cancel one press away. What it sends is drawn as its own, never the person's.
  // (its line, word for word: y3k-code/wake.mjs WAKE_LINE)
  const WAKE_NOTE = 'When your plan\'s limit stops a conversation here, y3kode on this computer can send it one line when the limit resets, which says: '
    + '"The plan\'s limit has reset. Go on from where it stopped you: pick up any background work it cut off, and carry the task on to a clean point. '
    + 'If everything was already done, say so and stop." That line spends your plan as it would if you wrote it, and it works with this page closed. '
    + 'Just this time is for this conversation, this once; always is for every conversation of yours, from any device, until you choose ask me each time. '
    + 'A line of yours before the reset, stopping the conversation, or cancel calls it off. It never turns on usage credits, and it switches rapid off '
    + 'and holds ultracode before it speaks.';
  // (y3kode 0.3.37) ONE MODEL'S OWN LIMIT: its own sheet, which names the move, and its own "always" (the one above
  // does not cover a change of model). Its line, word for word: y3k-code/wake.mjs wakeStepLine
  const MODEL_WORD = { fable: 'Fable', opus: 'Opus', sonnet: 'Sonnet', haiku: 'Haiku' };
  function wakeStepNote(step) {
    const F = MODEL_WORD[step.from] || step.from, T = MODEL_WORD[step.to] || step.to;
    return `When one model's own limit stops a conversation here (${F}'s, now), y3kode on this computer can move it one step down, `
      + 'as you would in the model picker (Fable, then Opus, then Sonnet, then Haiku), a few seconds after the refusal, and then send it one line, which says: '
      + `"${F}'s own limit was reached, so y3kode moved this conversation to ${T}. Go on from where it stopped you: pick up any background work it cut off, and carry the task on to a clean point. If everything was already done, say so and stop." `
      + 'That line spends your plan as it would if you wrote it, and it works with this page closed. It does not move the conversation back by itself: '
      + 'the model picker shows the model, and you move it. '
      + 'Just this time is for this conversation, this once; always is for every conversation of yours, from any device, until you choose ask me each time. '
      + 'A line of yours before it goes, choosing a model yourself, stopping the conversation, or cancel calls it off. It never turns on usage credits, '
      + 'and it switches rapid off and holds ultracode before it speaks.';
  }
  const stepOf = (x) => (x && typeof x === 'object' && MODEL_WORD[x.from] && MODEL_WORD[x.to] ? { from: x.from, to: x.to } : null);
  // "12:20 am" (and the day, when it is not within the day ahead)
  function resetAt(ms) {
    const t = at(ms).replace(/[\s\u202f]*([AaPp])\.?\s?[Mm]\.?$/, (m, x) => ` ${x.toLowerCase()}m`);
    if (!t || ms - Date.now() < 20 * 3600e3) return t;
    try { return `${new Date(ms).toLocaleDateString('en', { weekday: 'long' })} at ${t}`; } catch { return t; }
  }
  async function readWake() {
    const r = await cmd({ cmd: 'wake.status' }).catch(() => null);
    if (!r?.ok) return;
    S.wakeAlways = !!r.always;
    S.wakeSteps = !!r.steps;
    S.wake = new Map((r.entries || []).filter((x) => x && (x.state === 'offered' || x.state === 'armed'))
      .map((x) => [x.sid, { state: x.state, resetsAt: x.resetsAt ?? null, until: x.until ?? null, by: x.by || null, step: stepOf(x.step) }]));
    schedule('meta');
  }
  function wakeLine(s, w) {
    const step = stepOf(w.step);
    if (w.state === 'armed') {
      const off = h('button.cv-link', { type: 'button' }, 'cancel');
      off.addEventListener('click', async () => { const r = await cmd({ cmd: 'wake.cancel', sid: s.sid }); if (!r?.ok) toast(r?.error || 'It could not be called off just now.'); });
      const each = w.by === 'always' || S.wakeAlways || S.wakeSteps ? h('button.cv-link.muted', { type: 'button' }, 'ask me each time') : null;
      each?.addEventListener('click', async () => {
        // (both: the reset's line and the step's)
        forgetConsent('kode-wake');
        forgetConsent('kode-wake-step');
        const r = await cmd({ cmd: 'wake.set', always: false });
        if (!r?.ok) { toast(r?.error || 'y3kode could not change that just now.'); return; }
        S.wakeAlways = false;
        S.wakeSteps = false;
        toast('It asks each time from now on. This one still goes on, unless you cancel it.');
        renderDock();
      });
      return h('div.cv-hint.cv-wake.armed', h('span.cv-small', step ? `Moving to ${MODEL_WORD[step.to]} and going on, in a moment` : `Going on by itself at ${resetAt(w.until)}`),
        h('span.cv-grow'), off, each ? ' · ' : null, each);
    }
    if (step) {
      const on = h('button.cv-link', { type: 'button' }, `Go on, on ${MODEL_WORD[step.to]}`);
      on.addEventListener('click', () => chooseWakeStep(s, step));
      return h('div.cv-hint.cv-wake', h('span.cv-small', `${MODEL_WORD[step.from]}'s own limit is reached.`), h('span.cv-grow'), on);
    }
    const go = h('button.cv-link', { type: 'button' }, 'Go on by itself then');
    go.addEventListener('click', () => chooseWake(s));
    return h('div.cv-hint.cv-wake', h('span.cv-small', `The plan's limit is reached.${w.resetsAt ? ` It resets at ${resetAt(w.resetsAt)}.` : ''}`), h('span.cv-grow'), go);
  }
  async function chooseWake(s) {
    // (8 Dec 2026) "always" is the engine's, kept for the account; this browser's remembered answer is never taken
    // for it (another account here, or "ask me each time" said on another device): unless the engine says always is
    // on for this account, the sheet is shown
    const st = await cmd({ cmd: 'wake.status' }).catch(() => null);
    if (!(st?.ok && st.always === true)) forgetConsent('kode-wake');
    const answer = await consent({ kind: 'kode-wake', title: 'Go on by itself when the limit resets?', note: WAKE_NOTE, always: 'always', once: 'just this time', cancel: 'no' });
    if (answer == null) return;   // closed without an answer
    const r = answer === 'always' ? await cmd({ cmd: 'wake.set', always: true })
      : answer === 'once' ? await cmd({ cmd: 'wake.arm', sid: s.sid })
      : await cmd({ cmd: 'wake.cancel', sid: s.sid });
    if (!r?.ok) { toast(r?.error || 'y3kode could not do that just now.'); return; }
    if (answer === 'always') S.wakeAlways = true;
    renderDock();
  }
  // (0.3.37) the step's own sheet: the same three answers, its own "always" (kept by the engine as steps)
  async function chooseWakeStep(s, step) {
    const st = await cmd({ cmd: 'wake.status' }).catch(() => null);
    if (!(st?.ok && st.steps === true)) forgetConsent('kode-wake-step');
    const answer = await consent({ kind: 'kode-wake-step', title: `Go on by itself on ${MODEL_WORD[step.to]}?`, note: wakeStepNote(step), always: 'always', once: 'just this time', cancel: 'no' });
    if (answer == null) return;   // closed without an answer
    // (once: the step it showed is named, so a yes never arms more than this sheet said)
    const r = answer === 'always' ? await cmd({ cmd: 'wake.set', always: true, step: true })
      : answer === 'once' ? await cmd({ cmd: 'wake.arm', sid: s.sid, to: step.to })
      : await cmd({ cmd: 'wake.cancel', sid: s.sid });
    if (!r?.ok) { toast(r?.error || 'y3kode could not do that just now.'); return; }
    if (answer === 'always') S.wakeSteps = true;
    renderDock();
  }

  // BURN (2026-11-04). Colin: "a system that ensures every 5h limit is hit as long as a switch is
  // turned on" and "an actual switch at the top of kode that only the user can control". The switch
  // is the engine's (burn.json in its own store, burn.mjs); the worker on this computer (~/orion/bin/
  // burn, launchd) only reads it, so nothing it runs can set it. On asks first, in the site's words.
  const BURN_ENGINE = '0.3.16';
  // the being kept working is the person's presence, by its own name (5 Dec 2026)
  const burnWho = () => companion()?.name || DEFAULT_PRESENCE_NAME;
  const burnNote = () => `While this is on, this computer keeps ${burnWho()} working by itself through every usage window: every five `
    + 'minutes it makes sure one unattended Claude Code session is working on the open work in ~/orion/now.md, in auto '
    + 'permission mode, so the safety checks stay on. When a session ends it is told to keep going at once; at a limit it '
    + 'rests until the limit resets and starts again the moment it does. A session that finds nothing to do is started fresh, and if that one finds nothing either, '
    + 'it rests a while (15 minutes to an hour) before it is asked again. It never posts, publishes or deploys, and keeps the Mac awake only while a session runs. Only this '
    + 'button turns it on or off.';
  function burnTitle(b) {
    if (!b?.on) return `Burn: off. Press to keep ${burnWho()} working through every usage window`;
    if (b.resting) return `Burn: on · resting until the limit resets at ${at(b.resting)} · press to switch off`;
    if (b.idle) return `Burn: on · nothing to do, asking again at ${at(b.idle)} · press to switch off`;
    if (b.running) return 'Burn: on · a session is working now · press to switch off';
    return 'Burn: on · the next session starts within five minutes · press to switch off';
  }
  const BURN_FEED = '0.3.17';
  let burnOpen = false, burnPoll = null;
  const ago = (ms) => { const m = Math.max(0, Math.round((Date.now() - ms) / 60000)); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`; };
  function burnLine(b) {
    if (b.resting) return `Burn · resting until the limit resets at ${at(b.resting)}; it starts again then`;
    if (b.idle) return `Burn · its last turns found nothing to do; it asks again at ${at(b.idle)}`;
    const n = b.turns ? ` · turn ${b.turns + (b.running ? 1 : 0)}` : '';
    if (b.running && b.turn) {
      const lastTool = [...(b.turn.feed || [])].reverse().find((f) => f.kind === 'tool');
      return `Burn${n} · working since ${at(b.turn.started)}` + (lastTool ? ` · now: ${lastTool.text || lastTool.tool}` : '');
    }
    if (b.running) return `Burn${n} · working`;
    return 'Burn · on · the next turn starts within a minute';
  }
  function burnStrip(b) {
    const show = h('button.cv-link', { type: 'button' }, burnOpen ? 'hide' : 'show');
    show.addEventListener('click', () => { burnOpen = !burnOpen; renderChrome(); });
    const off = h('button.cv-link', { type: 'button' }, 'switch off');
    off.addEventListener('click', () => toggleBurn());
    const cov = b.coverage?.minutes ? ` · ${b.coverage.gaps ? `${b.coverage.gaps} min with nothing running` : 'no gaps'} in ${b.coverage.minutes} min` : '';
    const head = h('div.cv-burnline', burnLine(b) + cov, ' · ', show, ' · ', off);
    if (!burnOpen) return h('div.cv-note.cv-burnnote', head);
    const rows = (b.turn?.feed || []).map((f) => h('div.cv-burnrow' + (f.kind === 'said' ? '.said' : ''), f.kind === 'tool' ? `${f.tool} · ${f.text}` : f.text));
    const foot = b.turn ? h('div.cv-burnfoot', `read-only · last written ${ago(b.turn.touched)}${b.conversation ? ' · conversation ' + b.conversation.slice(0, 8) : ''}`) : '';
    return h('div.cv-note.cv-burnnote.open', head, h('div.cv-burnfeed', ...(rows.length ? rows : [h('div.cv-burnrow', 'nothing written yet')])), foot);
  }
  async function pollBurn() {
    if (!S.burn?.on || !versionAtLeast(hello?.version, BURN_FEED)) return;
    const r = await cmd({ cmd: 'burn.status' }).catch(() => null);
    if (r?.ok) { S.burn = r; renderChrome(); }
  }
  async function toggleBurn() {
    if (!versionAtLeast(hello?.version, BURN_ENGINE)) { toast(`y3kode ${hello?.version || ''} has no burn switch — update y3kode (${BURN_ENGINE})`); return; }
    const on = !!S.burn?.on;
    if (!on) {
      const answer = await consent({ kind: 'kode-burn', title: `Keep ${burnWho()} working through every limit?`, note: burnNote(), always: false, once: 'switch it on', cancel: 'cancel' });   // asked every time: only a press turns it on
      if (!answer) return;
    }
    const r = await cmd({ cmd: 'burn.set', on: !on });
    if (!r?.ok) { toast(r?.error || 'Could not set the switch.'); return; }
    S.burn = r;
    toast(r.on ? 'Burn on: the next session starts within five minutes.' : 'Burn off: a session already running finishes its turn; nothing new starts.');
    renderChrome();
  }
  // RAPID AND ULTRACODE (slice 4, 1 Dec 2026; Colin, 29 Nov: "you can't select ultracode or rapid mode -- those would be
  // great, with our own y3k twist on the visual presentation"). Two of Claude Code's own, each a glyph poured in the
  // material on the toolbar (a bolt, Claude Code's own ↯ for fast mode; one mind with four about it), lit in its own
  // colour while it is on, and each said as Claude Code reports it, never as the wish (y3kode 0.3.25: fast.changed,
  // ultracode.changed).
  //   RAPID is fast mode: the same model, up to 2.5 times faster, and on a Claude plan paid ONLY from usage credits,
  //   never from the plan. So it is switched on by the person alone, behind a sheet that says so with the price for
  //   the model on screen, asked every time; it is never restored by itself, and keep going switches it off before it
  //   says anything for them (the engine's holdForKeep). Where the credits are off it says "unavailable", with the
  //   person's own usage page: y3k never turns credits on, caps or buys them.
  //   ULTRACODE has Claude plan each substantial task as a workflow of many agents at once: it spends the plan's
  //   limits faster, and its sheet says how. Keep going holds it off while it speaks; the person's next line gives
  //   it back.
  const MORE_ENGINE = '0.3.25';
  const USAGE_URL = 'https://claude.ai/settings/usage';
  const RAPID_PRICE = { 'Fable 5.2': '$16 per million tokens in and $80 out', 'Opus 5.5': '$8 per million tokens in and $40 out', 'Opus 5': '$10 per million tokens in and $50 out' };
  const CREDITS_OFF = new Set(['extra_usage_disabled', 'out_of_credits', 'free', 'credits_required']);
  const RAPID_CREDITS_NOTE = 'Rapid is Claude Code\'s fast mode, and on a Claude plan it is paid for only from usage credits, which are off on your plan now. '
    + 'They are yours to turn on, cap and buy on your own page at claude.ai/settings/usage; y3k never turns them on or buys anything. Once they are on, rapid can be switched on here.';
  // the model on screen, and whether rapid runs on it: as the coder says (y3kode 0.3.25 lists each model's fast mode), else by its name
  function rapidModel(s) {
    const opts = modelOptions(s.provider);
    const name = chosenModel(s).name.replace(/ 1M$/, '');
    const said = (S.models[s.provider] || []).some((m) => m.fast);
    const o = pickOption(opts, s.model || 'default');
    return { name, price: RAPID_PRICE[name] || null, ok: said && o ? !!o.fast : !!RAPID_PRICE[name] };
  }
  function rapidNote(m) {
    const price = m.price ? `${m.price} on ${m.name}` : 'from $8 per million tokens in and $40 out on Opus 5.5 to $16 and $80 on Fable 5.2';
    return `Rapid is Claude Code's fast mode: the same ${m.name} answers up to 2.5 times faster. On your Claude plan it is billed to your usage credits, `
      + `never to the plan, even while the plan has usage left: ${price}, and the first rapid turn pays for the whole conversation again. `
      + 'Usage credits are turned on, capped and bought on your own page at claude.ai/settings/usage; y3k never does any of that, and nothing here spends unless you switch this on. '
      + 'It stays on for this conversation until you switch it off. Keep going switches it off before it says anything for you, so nothing is billed while you are away.';
  }
  function ultraNote() {
    const n = hello?.workflowAgents;
    return `Ultracode has Claude plan each substantial task as a workflow: a script that runs many agents at once${n ? ` (on this computer, ${n} at a time)` : ''}, `
      + 'often more than one workflow for a single request. It spends your plan\'s 5-hour and weekly limits several times faster than the same work without it: '
      + 'every agent starts with about 22,000 tokens of its own before it does anything. In ask mode each workflow asks you before it starts. '
      + 'It stays on for this conversation until you switch it off; keep going holds it off while it speaks for you, so no workflow runs while you are away, '
      + 'and your next message turns it back on. The word "ultracode" in a message asks for one workflow, for that message only.';
  }
  const creditsOff = (s) => (s?.usage.limits?.credits || lastLimits()?.credits)?.on === false;
  function rapidState(s) {
    if (!s || s.provider !== 'claude') return { kind: 'no' };
    if (!versionAtLeast(hello?.version, MORE_ENGINE)) return { kind: 'old', title: `Rapid: Claude Code's fast mode. Update y3kode to ${MORE_ENGINE} to switch it on here` };
    const f = s.fast || {};
    const m = rapidModel(s);
    if (f.asked && f.state === 'on') return { kind: 'on', title: `Rapid: on · ${m.name} answers up to 2.5× faster, billed to your usage credits · press to switch off`, tint: ELECTRIC };
    if (f.asked && f.state === 'cooldown') return { kind: 'cooldown', title: 'Rapid: cooling down after its own rate limit; standard speed until it lifts · press to switch off', tint: STEEL };
    if (f.asked && CREDITS_OFF.has(f.why)) return { kind: 'refused', title: 'Rapid: unavailable: usage credits are off (claude.ai/settings/usage) · press to switch off' };
    if (f.asked && f.why && f.why !== 'sdk_opt_in_required') return { kind: 'refused', title: `Rapid: unavailable (${f.why.replace(/_/g, ' ')}) · press to switch off` };
    if (f.asked) return { kind: 'asked', title: 'Rapid: on from the next turn; Claude Code says then whether it took · press to switch off', tint: ELECTRIC };
    if (!m.ok) return { kind: 'model', title: `Rapid runs on Fable 5.2, Opus 5.5 and Opus 5; this conversation is on ${m.name}` };
    if (creditsOff(s)) return { kind: 'credits', title: 'Rapid: unavailable: usage credits are off · press for your usage page' };
    return { kind: 'off', title: `Rapid: off · ${m.name} up to 2.5× faster, billed to your usage credits · press to choose` };
  }
  function ultraState(s) {
    if (!s || s.provider !== 'claude') return { kind: 'no' };
    if (!versionAtLeast(hello?.version, MORE_ENGINE)) return { kind: 'old', title: `Ultracode: Claude Code's workflows of many agents. Update y3kode to ${MORE_ENGINE} to switch it on here` };
    const u = s.ultracode;
    if (u && !u.available) return { kind: 'none', title: 'Ultracode is not available with this model or plan' };
    if (u?.on) return { kind: 'on', title: 'Ultracode: on · each substantial task runs as a workflow of many agents, spending your plan faster · press to switch off', tint: VIOLET };
    if (u?.requested) return { kind: 'asked', title: 'Ultracode: asked for, and Claude Code has not switched it on · press to switch off' };
    return { kind: 'off', title: 'Ultracode: off · Claude plans each substantial task as a workflow of many agents at once · press to choose' };
  }
  function paintSwitch(btn, st, lit) {
    if (!btn) return;
    btn.hidden = st.kind === 'no';
    btn.classList.toggle('on', lit);
    btn.classList.toggle('unavail', ['old', 'model', 'credits', 'refused', 'none'].includes(st.kind));
    btn.setAttribute('aria-pressed', String(lit));
    if (btn.title !== (st.title || '')) btn.title = st.title || '';
    tintSwitch(btn, st.tint || null);
  }
  function paintRapid(s) { const st = rapidState(s); paintSwitch(bar?.rapid, st, ['on', 'asked', 'cooldown'].includes(st.kind)); }
  function paintUltra(s) { const st = ultraState(s); paintSwitch(bar?.ultra, st, st.kind === 'on'); }
  const openUsage = () => { try { globalThis.open?.(USAGE_URL, '_blank', 'noopener,noreferrer'); } catch { /* a page that may not open one */ } };
  async function toggleRapid() {
    const s = currentSession();
    if (!s || viewingSid || s.state === 'ended') { toast('Rapid is for the conversation that is open: say something to it first.'); return; }
    const st = rapidState(s);
    if (st.kind === 'old' || st.kind === 'model') { toast(st.title); return; }
    if (['on', 'asked', 'cooldown', 'refused'].includes(st.kind)) {
      const r = await cmd({ cmd: 'session.setFast', sid: s.sid, on: false });
      toast(r?.ok ? 'Rapid off: standard speed, covered by your plan, from the next turn.' : r?.error || 'Could not switch rapid off.');
      return;
    }
    if (st.kind === 'credits') {
      const a = await consent({ kind: 'kode-rapid-credits', title: 'Rapid needs usage credits', note: RAPID_CREDITS_NOTE, always: false, once: 'open the usage page', cancel: 'not now' });
      if (a) openUsage();
      return;
    }
    const m = rapidModel(s);
    // (asked every time: nothing but this press switches on something billed)
    const answer = await consent({ kind: 'kode-rapid', title: `Switch rapid on for ${m.name}?`, note: rapidNote(m), always: false, once: 'switch rapid on', cancel: 'cancel' });
    if (!answer) return;
    const r = await cmd({ cmd: 'session.setFast', sid: s.sid, on: true });
    toast(r?.ok ? 'Rapid on from the next turn: Claude Code says then whether it took.' : r?.error || 'Could not switch rapid on.');
  }
  async function toggleUltra() {
    const s = currentSession();
    if (!s || viewingSid || s.state === 'ended') { toast('Ultracode is for the conversation that is open: say something to it first.'); return; }
    const st = ultraState(s);
    if (st.kind === 'old' || st.kind === 'none') { toast(st.title); return; }
    if (st.kind === 'on' || st.kind === 'asked') {
      const r = await cmd({ cmd: 'session.setUltracode', sid: s.sid, on: false });
      if (!r?.ok) toast(r?.error || 'Could not switch ultracode off.');
      return;
    }
    const answer = await consent({ kind: 'kode-ultracode', title: 'Switch ultracode on?', note: ultraNote(), always: 'always allow', once: 'allow just this time', cancel: 'cancel' });
    if (!answer) return;
    const r = await cmd({ cmd: 'session.setUltracode', sid: s.sid, on: true });
    if (!r?.ok) { toast(r?.error || 'Could not switch ultracode on.'); return; }
    if (!r.on) toast(r.available === false ? 'Ultracode is not available with this model or plan.' : 'Claude Code did not switch ultracode on.');
  }

  async function toggleKeep() {
    const on = !!S.keep?.on;
    if (on) { const r = await cmd({ cmd: 'keep.set', on: false }); if (!r?.ok) toast(r?.error || 'Could not switch it off.'); return; }
    if (!versionAtLeast(hello?.version, KEEP_ENGINE)) { toast(`y3kode ${hello?.version || ''} cannot keep going — update y3kode (${KEEP_ENGINE})`); return; }
    const s = currentSession();
    if (!s || viewingSid) { toast('Open a conversation first: the switch keeps the one on the screen.'); return; }   // (one that has ended is still the conversation: the engine revives it)
    const answer = await consent({ kind: 'kode-keep', title: 'Keep going on its own?', note: KEEP_NOTE, always: 'always allow', once: 'allow just this time', cancel: 'cancel' });
    if (!answer) return;
    const r = await cmd({ cmd: 'keep.set', on: true, sid: s.sid });
    if (!r?.ok) { toast(r?.error || 'Could not switch it on.'); return; }
    if (r.on !== undefined) S.keep = { on: !!r.on, sid: r.sid || s.sid, since: r.since || Date.now(), waiting: r.waiting || null, paused: r.paused || null, fails: r.fails | 0 };
    renderChrome();
  }

  // A NEWER y3kode, OFFERED HERE (2026-10-30). The engine's hello says whether
  // it can update itself (`update`), and the site says which version it
  // offers this account (/api/code/setup: `engine`, with a token — link.setup,
  // the same the life tab and Settings use). Newer than the one answering,
  // it is offered in a banner under the toolbar; "not now" puts that version
  // away for this browser. The update itself is y3kode's own (engine.update:
  // asked on the computer, downloaded from this site, restarted), and then the
  // page waits for the new version to answer; the connection comes back on
  // its own, and the hello that follows picks the conversation up where it
  // was (continueLast). An engine that cannot update itself (the desktop app
  // from before, a hand-run tarball) is left to Settings → Brain.
  const UPDATE_LATER = 'y3k-code:update-later';
  let offer = null;       // { version, token }: the site's newer y3kode
  let updating = '';      // '' | 'asking' | 'restarting'
  async function offerUpdate(r) {
    if (!r?.update || !link?.setup) { offer = null; return; }
    const setup = await link.setup().catch(() => null);
    if (!root || hello !== r) return;
    const v = typeof setup?.engine === 'string' ? setup.engine : '';
    if (!v || !setup?.token || versionAtLeast(r.version, v) || pref(UPDATE_LATER) === v) { offer = null; return; }
    offer = { version: v, token: setup.token };
    renderChrome();
  }
  async function doUpdate() {
    if (updating || !offer) return;
    const { version, token } = offer;
    updating = 'asking'; renderChrome();
    const r = await cmd({ cmd: 'engine.update', token, version }).catch(() => null);
    if (!root) return;
    if (r?.ok && r.restarting) {
      updating = 'restarting'; renderChrome();
      const back = await waitFor(r.version || version, { cmd: (o) => cmd(o).catch(() => null) });
      if (!root) return;
      updating = ''; offer = null; renderChrome();
      toast(back ? `y3kode ${r.version || version} is here.` : 'y3kode did not come back yet — it reconnects on its own in a moment.');
      // The one that answered is a new process: hello again, fresh — a stream
      // left on the old one is dropped there (doHello), and the conversation
      // that ended with it goes on.
      if (back) refreshHello(true, { fresh: true });
      return;
    }
    updating = ''; renderChrome();
    if (r?.ok && r.current) { offer = null; renderChrome(); toast(`y3kode is already ${r.current}`); return; }
    toast(r?.code === 'declined' ? 'Not updated: the computer said no.' : refusedWhy(r, 'y3kode could not update'));
  }

  function lastLimits() {
    let found = null;
    for (const x of S.sessions.values()) if (x.usage.limits) found = x.usage.limits;
    return found;
  }

  function gitChip(s) {
    if (!s.branch) return null;
    const n = s.git?.files?.length || 0;
    const b = h('button.cv-branch.cv-gitbtn', { type: 'button', title: n ? `${n} changed file${n === 1 ? '' : 's'} — see the changes` : 'No uncommitted changes' },
      icon('branch'), s.branch, n ? h('span.cv-gitn', String(n)) : null, s.git?.ahead ? h('span.muted', ` ↑${s.git.ahead}`) : null);
    b.addEventListener('click', (e) => { e.stopPropagation(); toggleDrawer('changes'); });
    return b;
  }

  function providerChip(s) {
    const p = S.providers.find((x) => x.id === s.provider);
    return h('span.cv-chip', { title: p ? `${p.label}${p.version ? ' ' + p.version : ''}` : s.provider }, h('i.cv-live.' + (s.state === 'ended' ? 'off' : s.state === 'running' ? 'run' : 'ok')), AGENT_NAME[s.provider] || s.provider);
  }

  // EVERY CLAUDE MODEL, NOT ONLY THE ONES THIS CLAUDE CODE NAMES. Colin, 12 Nov
  // 2026, the week Fable 5.2 shipped: "the model picker doesn't automatically
  // update to include new models — it should, let's always have every model
  // from selected provider available." Claude Code's list is baked into the
  // version installed, so the picker joins it with every Claude model the site
  // knows (src/models.js claudeMenu: the floor and the site's catalog), the
  // ones Claude Code named first and unchanged. The catalog is asked once, when
  // first needed, and the toolbar redraws when it comes (schedule → keyed).
  const NOT_NAMED = 'Not in this Claude Code\'s own list; it passes the name on all the same.';
  let catalogClaude = null;   // claudeMenu of the site's catalog once it has come; [] while on its way
  function catalogFor(provider) {
    if (provider !== 'claude') return [];
    if (catalogClaude === null) {
      catalogClaude = [];
      siteCatalog().then((all) => { catalogClaude = claudeMenu(all); if (catalogClaude.length) schedule('meta'); }).catch(() => {});
    }
    return catalogClaude;
  }
  function modelOptions(provider) {
    const fromSession = S.models[provider];
    const p = S.providers.find((x) => x.id === provider);
    const named = fromSession?.length
      ? fromSession.map((m) => ({ id: m.id, label: m.label || m.id, description: m.description || '', efforts: m.efforts || [], resolved: m.resolved || '', ...(m.fast ? { fast: true } : {}) }))
      : (p?.models || [{ id: 'default', label: 'Default' }]).map((m) => ({ id: m.id, label: m.label, description: m.description || '', efforts: [] }));
    const more = notOffered(named, catalogFor(provider)).map((m) => ({ id: m.id, label: m.label, description: NOT_NAMED, efforts: [], resolved: '' }));
    return [...named, ...more];
  }

  // THE PICKER: THE NEWEST OF EACH FAMILY FIRST, AND EVERY MODEL A CLICK AWAY
  // (Colin, 29 Nov 2026), and which option is the session's model (pickOption,
  // 2026-10-06): src/model-picker.js, shared with the orb screen's dropdown
  // since 6 Dec 2026, where they are said in full. What a pick does is kode's.
  function modelSelect(s) {
    const sel = h('select.cv-select', { title: 'Model', disabled: s.state === 'ended' || !!viewingSid, 'aria-label': 'Model' });
    const { wrap } = modelPicker(sel, {
      provider: s.provider, options: modelOptions(s.provider), current: s.model, name: prettyModel,
      choose: async (model, { label, keep }) => {
        // MID-SESSION, THE NEW MODEL STARTS WITHOUT THIS CONVERSATION. It reads the
        // whole context again before it answers — every message, file and tool
        // result so far — and that costs time and tokens, and it may read some
        // of it differently. So, once there is a conversation, it is asked
        // first; a session with nothing said yet just switches. Colin:
        // "instead of preventing this completely, add this as a warning popup
        // when changing model, and allow a cancel or continue option."
        const spoken = s.items.some((i) => i.kind === 'user');
        if (spoken) {
          const go = await confirmDialog({
            title: 'Change the model mid-session?',
            text: `${AGENT_NAME[s.provider] || 'The coder'} would continue as ${label}, but ${label} has not read this conversation. Before it answers it reads the whole context again — every message, file and tool result so far — which takes time and spends tokens, and it may read some of it differently. The history is kept either way.`,
            ok: `Continue with ${label}`, cancel: 'Keep ' + keep,
          });
          if (!go) return false;   // the menu goes back to the one it is on
        }
        const r = await cmd({ cmd: 'session.setModel', sid: s.sid, model });
        if (!r.ok) { toast(r.error ? `Could not change the model — ${r.error}` : 'could not change the model'); return false; }
        return true;
      },
    });
    return h('span.cv-sel', icon('agent'), wrap);
  }

  // A QUESTION WITH TWO ANSWERS, in the pane's own glass: a scrim over the
  // room, a card, Cancel and Continue. Escape is Cancel; Return is Continue;
  // focus starts on Cancel, because the question is only asked when the
  // easy answer costs something. One at a time; a second ask answers the
  // first with no.
  const dialog = { el: null, resolve: null };
  function confirmDialog({ title, text, ok = 'Continue', cancel = 'Cancel' } = {}) {
    if (!ui) return Promise.resolve(false);
    if (dialog.el) closeDialog(false);
    return new Promise((resolve) => {
      const no = h('button.btn.cv-dlg-no', { type: 'button' }, cancel);
      const yes = h('button.btn.btn-allow.cv-dlg-yes', { type: 'button' }, ok);
      no.addEventListener('click', () => closeDialog(false));
      yes.addEventListener('click', () => closeDialog(true));
      const card = h('div.cv-dlg', { role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'cv-dlg-title' },
        // (h() reads tag.class only: an "#id" in the spec went into the tag
        // name, and a browser refuses to make an element called "h3#…")
        h('h3.cv-dlg-title', { id: 'cv-dlg-title' }, title), h('p.cv-dlg-text', text), h('div.cv-dlg-acts', no, yes));
      const scrim = h('div.cv-scrim', card);
      scrim.addEventListener('click', (e) => { if (e.target === scrim) closeDialog(false); });
      dialog.el = scrim; dialog.resolve = resolve;
      ui.pane.appendChild(scrim);
      no.focus();
    });
  }
  function closeDialog(answer) {
    const { el, resolve } = dialog;
    dialog.el = null; dialog.resolve = null;
    el?.remove();
    resolve?.(!!answer);
  }
  function onDialogKey(e) {
    if (!dialog.el) return false;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeDialog(false); return true; }
    // Enter on a focused button is that button: Cancel cancels. The question
    // guards a stop, so a keyboard user who hears 'Cancel' must get Cancel.
    if (e.key === 'Enter' && !e.shiftKey && e.target?.closest?.('button') && dialog.el.contains(e.target)) return true;
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.stopPropagation(); closeDialog(true); return true; }
    return true;   // the question has the keyboard
  }

  // --- THE SLASH MENU -----------------------------------------------------------------
  // Claude Code's "/" menu, in the room's glass. Type "/" at the start of the
  // composer and the coder's own commands come up — Claude Code's built-ins
  // (/compact, /init, /context, /usage …), the person's commands and skills,
  // the project's — as Claude Code reported them when the session started
  // (adapters/claude.mjs commandsOf). ↑↓ move, Tab completes, Return runs a
  // command that takes nothing (and completes one that does), Esc closes; a
  // click or a hand puts the command in the box. Choosing a command is typing
  // it: what is sent is its text, exactly as in the terminal. Talking to the
  // presence, there is no menu — the presence has no commands.
  //
  // "@" IS THE SAME MENU FOR FILES. Type @ after a space (or at the start) and
  // the folder's files come up, matched as you type (the engine's
  // workspace.files: names only, in the trusted folder). Tab or Return puts
  // @path in the box — a folder keeps the menu open so it can be walked into —
  // and the coder reads the file when it gets to it, as Claude Code's @ does.
  const SLASH_MAX = 60;
  const slash = { el: null, wrap: null, items: [], sel: 0, key: '', closedFor: null, kind: 'slash', at: null, seq: 0, q: '' };
  // …and the room's own commands (LOCAL_MENU, below) stand in the same menu,
  // beside the coder's: what a terminal answers itself. One the coder has
  // too (/context, /usage) is listed once, as the coder's, and answered here.
  // the coder's own commands, less the ones the room always answers itself
  // (its /rename would name the coder's session only, not the conversation)
  const ROOM_OWNS = new Set(['rename', 'name']);
  const coderCommands = (s) => (S.commands?.[s.provider] || []).filter((c) => !ROOM_OWNS.has(String(c.name).toLowerCase()));
  function slashCommands(s) {
    if (!s) return [];
    const own = coderCommands(s);
    const taken = new Set(own.flatMap((c) => [c.name, ...(c.aliases || [])].map((n) => String(n).toLowerCase())));
    return [...own, ...LOCAL_MENU.filter((c) => !taken.has(c.name) && !(c.aliases || []).some((a) => taken.has(a)))];
  }
  function updateSlash() {
    const s = currentSession(), ta = dockUi?.ta;
    if (!s || !ta || (talkTo === 'orion' && companion()) || ta.value === slash.closedFor) { closeSlash(); return; }
    slash.closedFor = null;
    const m = /^\/([\w:.-]*)$/.exec(ta.value);
    if (m) {
      slash.seq++;               // a file listing still on its way is no longer wanted
      const items = slashMatches(slashCommands(s), m[1]).slice(0, SLASH_MAX);
      if (!items.length) { closeSlash(); return; }
      const key = 'slash|' + m[1] + '|' + items.length + '|' + (items[0]?.name || '');
      if (key !== slash.key) { slash.sel = 0; slash.key = key; }
      slash.kind = 'slash'; slash.items = items; slash.q = m[1];
      drawSlash();
      return;
    }
    const caret = Number.isFinite(ta.selectionStart) ? ta.selectionStart : ta.value.length;
    const a = /(^|\s)@([^\s@]*)$/.exec(ta.value.slice(0, caret));
    if (a && s.cwd) { askFiles(s, a[2], caret - a[2].length - 1, caret); return; }
    slash.seq++;
    closeSlash();
  }
  function askFiles(s, q, start, end) {
    const n = ++slash.seq;
    cmd({ cmd: 'workspace.files', cwd: s.cwd, q }).then((r) => {
      if (n !== slash.seq || !dockUi || currentSession() !== s) return;
      if (!r?.ok || !r.files?.length) { closeSlash(); return; }
      const key = 'at|' + q + '|' + r.files.length + '|' + r.files[0];
      if (key !== slash.key) { slash.sel = 0; slash.key = key; }
      slash.kind = 'at'; slash.at = { start, end };
      slash.items = r.files.map((path) => ({ path }));
      drawSlash();
    }).catch(() => {});
  }
  // THE MENU'S GLASS IS A WRAP AROUND THE LIST (2026-10-31). The list itself
  // (slash.el) holds nothing but rows — the tests and the keys walk its
  // children — and scrolls; the wrap is the pane: the room's glass, the metal
  // hairline, and under the rows a legend of the keys, which stays put while
  // the list scrolls. The name's slash is drawn dim and the letters typed so
  // far bold, so the eye finds what it is matching against.
  function slashName(name) {
    const q = slash.q || '';
    const hit = q && name.toLowerCase().startsWith(q.toLowerCase()) ? name.slice(0, q.length) : '';
    return h('span.cv-slashname', h('i', '/'), hit ? h('b', hit) : null, hit ? name.slice(hit.length) : name);
  }
  const SLASH_LEGENDS = {
    slash: '↑↓ · Tab completes · Return runs · Esc',
    at: '↑↓ · Return or Tab takes the file · Esc',
    back: '↑↓ · Return goes back · Esc',
  };
  function drawSlash() {
    if (!dockUi) return;
    slash.el ||= h('div.cv-slash', { role: 'listbox', 'aria-label': 'Commands' });
    slash.wrap ||= h('div.cv-slashwrap', slash.el, h('div.cv-slashlegend'));
    if (slash.el.parentNode !== slash.wrap) slash.wrap.prepend(slash.el);
    put(slash.wrap, 'className', 'cv-slashwrap' + (slash.kind === 'at' ? ' cv-at' : slash.kind === 'back' ? ' cv-back' : ''));
    put(slash.wrap.lastChild, 'textContent', SLASH_LEGENDS[slash.kind] || SLASH_LEGENDS.slash);
    clear(slash.el);
    put(slash.el, 'className', 'cv-slash' + (slash.kind === 'at' ? ' cv-at' : slash.kind === 'back' ? ' cv-back' : ''));
    put(slash.el, 'aria-label', slash.kind === 'back' ? 'Go back to before which message?' : slash.kind === 'at' ? 'Files' : 'Commands');
    const users = slash.kind === 'back' ? currentSession()?.items.filter((x) => x.kind === 'user') || [] : null;
    slash.items.forEach((c, i) => {
      const attrs = { type: 'button', role: 'option', 'aria-selected': String(i === slash.sel), tabindex: '-1' };
      const row = slash.kind === 'back'
        ? h('button.cv-slashrow.cv-backrow' + (i === slash.sel ? '.on' : ''), attrs, icon('back'), h('span.cv-slashname', String(c.text || '').split('\n')[0].slice(0, 160) || '(an image)'),
          h('span.cv-slashdesc', (() => { const n = users.length - users.indexOf(c); return n === 1 ? 'your last message' : `${n} messages ago`; })()))
        : slash.kind === 'at'
        ? h('button.cv-slashrow.cv-atrow' + (i === slash.sel ? '.on' : ''), attrs, icon(c.path.endsWith('/') ? 'folder' : 'file'), h('span.cv-slashname', c.path))
        : h('button.cv-slashrow' + (i === slash.sel ? '.on' : ''), attrs,
          slashName(c.name),
          c.hint ? h('span.cv-slashhint', c.hint) : null,
          h('span.cv-slashdesc', c.description || ''));
      // mousedown, so the composer keeps its focus and its caret
      row.addEventListener('mousedown', (e) => { e.preventDefault(); acceptSlash(i, false); });
      row.addEventListener('click', (e) => { if (!e.detail) acceptSlash(i, false); });   // a hand's synthetic click (detail 0), not the mouse's second word
      slash.el.appendChild(row);
    });
    if (slash.wrap.parentNode !== dockUi.box) dockUi.box.prepend(slash.wrap);
    slash.el.children[slash.sel]?.scrollIntoView?.({ block: 'nearest' });
  }
  function closeSlash() {
    if (!slash.items.length && !slash.el?.parentNode) return;
    slash.items = []; slash.key = ''; slash.at = null; slash.q = '';
    // the list leaves its wrap, so "is it open" stays one question of the list
    slash.el?.remove();
    slash.wrap?.remove();
  }
  function acceptSlash(i, run) {
    const c = slash.items[i], ta = dockUi?.ta, s = currentSession();
    if (!c || !ta || !s) return;
    if (slash.kind === 'back') { slash.seq++; closeSlash(); goBack(c); return; }
    if (slash.kind === 'at' && slash.at) {
      // @path in place of what was typed; a folder keeps the menu open
      const dir = c.path.endsWith('/');
      const ins = '@' + c.path + (dir ? '' : ' ');
      const v = ta.value, at = slash.at;
      const text = v.slice(0, at.start) + ins + v.slice(at.end);
      // the caret first, past what was put in — the menu reads the word
      // before the caret, and must read the new one, not the old position
      draft = text; ta.value = text; fit();
      const caret = at.start + ins.length;
      try { ta.setSelectionRange(caret, caret); } catch { /* not every field */ }
      ta.focus();
      if (dir) updateSlash(); else { slash.seq++; closeSlash(); }
      return;
    }
    const text = '/' + c.name + (run && !c.hint ? '' : ' ');
    setDraft(text);
    slash.closedFor = text;
    closeSlash();
    ta.focus();
    try { ta.setSelectionRange(text.length, text.length); } catch { /* not every field */ }
    if (run && !c.hint) send(s, ta);
  }
  function onSlashKey(e) {
    if (!slash.items.length || !e.target?.classList?.contains('cv-input')) return false;
    if (e.isComposing || e.keyCode === 229) return false;
    const n = slash.items.length;
    const stop = () => { e.preventDefault(); e.stopPropagation(); };
    if (e.key === 'ArrowDown') { stop(); slash.sel = (slash.sel + 1) % n; drawSlash(); return true; }
    if (e.key === 'ArrowUp') { stop(); slash.sel = (slash.sel - 1 + n) % n; drawSlash(); return true; }
    if (e.key === 'Tab' && !e.shiftKey) { stop(); acceptSlash(slash.sel, false); return true; }
    if (e.key === 'Enter' && !e.shiftKey) { stop(); acceptSlash(slash.sel, true); return true; }
    if (e.key === 'Escape') { stop(); slash.closedFor = dockUi?.ta?.value ?? null; slash.seq++; closeSlash(); return true; }
    return false;
  }

  function effortSelect(s) {
    const m = modelOptions(s.provider).find((o) => o.id === s.model) || null;
    const efforts = m?.efforts?.length ? m.efforts : ['low', 'medium', 'high', 'xhigh', 'max'];
    const sel = h('select.cv-select', { title: 'Thinking', disabled: s.state === 'ended' || !!viewingSid, 'aria-label': 'Thinking effort' });
    sel.appendChild(h('option', { value: '' }, 'thinking: default'));
    for (const e of efforts) { const op = h('option', { value: e }, 'thinking: ' + (EFFORT_LABEL[e] || e)); if (e === s.effort) op.selected = true; sel.appendChild(op); }
    sel.addEventListener('change', async () => {
      if (!sel.value) return;
      const r = await cmd({ cmd: 'session.setEffort', sid: s.sid, effort: sel.value });
      if (!r.ok) toast(r.error || 'could not change thinking');
    });
    return h('span.cv-sel', glassSelect(sel));
  }

  // PERSONALITY: how much of the presence is in what the coder says (voice.js).
  // Five ranks, remembered on this device; it applies to the next message.
  // ALONG THE RAINBOW, IN UNIMAT (Colin, 29 Nov 2026: "same for the purple personality slider -- except for that one,
  // let's make it a gradient instead, so purple can stay on the orion end, and off can be red -- follow the rainbow,
  // adding more stops if you wish"): the range keeps every bit of its behaviour (a drag, the arrows, its name), unseen
  // over a track poured in the rainbow (render/unimat.js RAINBOW) and a bead that wears the colour of where it sits.
  // Where nothing pours, the same rainbow is drawn and the bead in its colour.
  function personaSlider() {
    const who = () => companion()?.name || DEFAULT_PRESENCE_NAME;   // the top rank is the presence, by its own name
    const name = h('span.cv-persona-name', rankName(getRank(), who()));
    const input = h('input.cv-persona-range', { type: 'range', min: '1', max: '5', step: '1', value: String(getRank()), 'aria-label': 'Personality' });
    const bead = h('span.cv-persona-bead', { 'aria-hidden': 'true', dataset: { pour: 'bead' } });
    const rail = h('span.cv-persona-rail', h('span.cv-persona-track', { 'aria-hidden': 'true', dataset: { pour: 'rainbow' } }), input, bead);
    const wrap = h('label.cv-persona', { title: rankLine(getRank(), who()) }, h('span.cv-persona-label', 'Personality'), rail, name);
    const place = () => {
      const t = (Number(input.value) - 1) / 4, c = rainbowAt(t);
      rail.style.setProperty?.('--persona-t', String(t));
      rail.style.setProperty?.('--persona-c', rgb(c));
      bead.dataset.tint = c.join(',');
      poured.get(bead)?.setTint?.(c);
    };
    input.addEventListener('input', () => { const r = setRank(input.value); name.textContent = rankName(r, who()); wrap.title = rankLine(r, who()); place(); });
    place();
    return wrap;
  }

  // THE MODES, AS TINTED UNIMAT (Colin, 29 Nov 2026: "i like the colors, but lets make the buttons unimat, the same
  // style as the red/yellow/green exit/minimize/expand buttons when you open a thought tab"): each mode a pill of the
  // material in its colour under its word (render/unimat.js modePour, MODE_TINT), the one chosen lit, the rest standing
  // back. Built once for the conversation and marked in place (markModes), so the pills are poured once and a change of
  // mode is the light moving, not four new pours.
  function modeSwitch(s) {
    const wrap = h('div.cv-modes', { role: 'radiogroup', 'aria-label': 'What it may do on its own', title: 'Shift+Tab to cycle' });
    const offered = S.providers.find((p) => p.id === s.provider)?.modes || MODES;
    for (const m of MODES) {
      const can = offered.includes(m);
      const b = h('button.cv-mode.m-' + m, { type: 'button', role: 'radio', 'aria-checked': 'false', title: can ? MODE_INFO[m].hint : `Not available with ${AGENT_NAME[s.provider] || s.provider}`, disabled: !can || s.state === 'ended' || !!viewingSid },
        modePour(m), h('span.cv-modeword', MODE_INFO[m].label));
      b.addEventListener('click', () => setMode(s, m));
      wrap.appendChild(b);
    }
    markModes(wrap, s.mode);
    return wrap;
  }
  function markModes(wrap, mode) {
    for (const b of wrap?.children || []) {
      const on = b.classList.contains('m-' + mode);
      b.classList.toggle('on', on);
      if (b.getAttribute('aria-checked') !== String(on)) b.setAttribute('aria-checked', String(on));
    }
  }

  async function setMode(s, m) {
    if (s.mode === m) return;
    const r = await cmd({ cmd: 'session.setMode', sid: s.sid, mode: m });
    if (!r.ok) toast(r.error || 'could not change the mode');
  }

  // A PICTURE THE CODER SHOWED (y3kode 0.3.64, y3k-code/show.mjs). The engine keeps a copy of it and gives it, by the
  // name it made for it, only to a page of the account its conversation belongs to. This page asks once and holds it
  // while it is open, as a data: address (the only kind of its own the site lets a page draw): it is drawn where it
  // was shown (render/items.js showCard) and sent nowhere. One the engine could not be reached for is asked for again
  // the next time it is drawn.
  const PIC_TYPE = /^image\/(png|jpeg|gif|webp)$/, PIC_DATA = /^[A-Za-z0-9+/]+={0,2}$/, PIC_URL = /^data:image\/(png|jpeg|gif|webp);base64,/;
  const PIC_WHY = { gone: 'this picture is no longer kept on this computer', 'other-account': 'this picture belongs to another account on this site', offline: 'y3kode is not reached, so the picture cannot be fetched' };
  const pictures = new Map();   // the engine's name for it → { url } | { why } | the asking, under way
  const PIC_HELD = 48_000_000;   // (characters of data: addresses, about 36 MB of pictures)
  const picHeld = () => { let n = 0; for (const v of pictures.values()) n += v.url?.length || 0; return n; };
  function pictureOf(id) {
    const have = pictures.get(id);
    if (have) return have;
    const asking = cmd({ cmd: 'picture.get', pic: String(id) }).then((r) => {
      const got = r?.ok && PIC_TYPE.test(r.type || '') && typeof r.data === 'string' && r.data.length <= 12_000_000 && PIC_DATA.test(r.data)
        ? { url: `data:${r.type};base64,${r.data}` } : { why: PIC_WHY[r?.code] || 'the picture could not be fetched', code: PIC_WHY[r?.code] ? r.code : 'failed' };
      if (got.url || r?.code === 'gone' || r?.code === 'other-account') pictures.set(id, got); else pictures.delete(id);
      // (this page holds the newest forty, and PIC_HELD of them at most, oldest dropped first and never this one: a
      // picture that is drawn keeps its own, and an older one is asked for again when it is next drawn)
      for (const k of pictures.keys()) { if (k === id || (pictures.size <= 40 && picHeld() <= PIC_HELD)) break; pictures.delete(k); }
      return got;
    }, () => { pictures.delete(id); return { why: 'the picture could not be fetched', code: 'failed' }; });
    pictures.set(id, asking);
    return asking;
  }
  // ASKED FOR WHEN IT COMES NEAR (0.3.65), not when it is drawn: a conversation is drawn whole when it is opened, and
  // may hold many pictures, megabytes each, the person's own among them now. Two watchers, because the room a watcher
  // is given reaches only past the box it watches: the conversation's own scroller, with room around it, and the
  // window, for anything drawn outside that scroller. Whichever sees a place first asks, once. A browser with no such
  // watcher asks at once, as before.
  let nearIo = null;
  const nearAsks = new WeakMap();   // a place → what is asked when it comes near
  function nearSeen(entries) {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      const asks = nearAsks.get(en.target);
      nearAsks.delete(en.target);
      for (const io of nearIo?.all || []) io.unobserve(en.target);
      for (const ask of asks || []) { try { ask(); } catch { /* one picture */ } }
    }
  }
  function forgetNear() { for (const io of nearIo?.all || []) io.disconnect(); nearIo = null; }
  function whenNear(el, ask) {
    if (typeof IntersectionObserver !== 'function' || !ui?.scroll) { ask(); return; }
    if (nearIo?.root !== ui.scroll) {
      forgetNear();
      nearIo = { root: ui.scroll, all: [new IntersectionObserver(nearSeen, { root: ui.scroll, rootMargin: '700px 0px' }), new IntersectionObserver(nearSeen)] };
    }
    const asks = nearAsks.get(el);
    if (asks) { asks.push(ask); return; }
    nearAsks.set(el, [ask]);
    for (const io of nearIo.all) io.observe(el);
  }
  // ...and opened large, over the room: a press anywhere or Esc puts it away (onKey), and stops nothing
  let picBox = null;
  function closePicture() { picBox?.remove(); picBox = null; }
  function openPicture({ url, caption } = {}) {
    if (!root || !PIC_URL.test(String(url || ''))) return;
    closePicture();
    picBox = h('div.cv-picbox', { role: 'dialog', 'aria-modal': 'true', 'aria-label': caption || 'A picture' },
      h('img', { src: url, alt: caption || '' }), caption ? h('div.cv-picbox-cap', caption) : null);
    picBox.addEventListener('click', closePicture);
    (ui?.pane || root).append(picBox);   // (inside the room, as kode's own question is: the rails and the bar stay)
  }

  // --- transcript ----------------------------------------------------------------------
  const ctx = {
    get agentName() { const s = currentSession(); return AGENT_NAME[s?.provider] || 'The coder'; },
    get companionName() { return companion()?.name || 'your companion'; },
    get canPass() { return !!companion() && !viewingSid; },
    // "Pass to": copy words into the other composer — never sent on their own.
    passTo(target, text) {
      talkTo = target;
      setDraft(String(text || '').trim());
      renderDock();
      const ta = dockUi?.ta;
      if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
    },
    // A Task card asks for its subagent's items as it builds its body: the ones
    // already drawn are handed back and move into the new card, so redrawing a
    // card's head never redraws everything the subagent did.
    renderChild: (it) => els.get(it.uid) || draw(it),
    // a picture the coder showed (y3kode 0.3.64) or the person put in a message (0.3.65): fetched from the engine
    // once, when its place comes near, and opened large on a press
    picture: (id) => pictureOf(id),
    pictureHeld: (id) => { const v = pictures.get(id); return v && typeof v.then !== 'function' ? v : null; },
    whenNear: (el, ask) => whenNear(el, ask),
    openPicture: (p) => openPicture(p),
    answerPermission: async (it, decision, scope, message) => {
      const s = currentSession();
      if (!s || viewingSid) return;
      const r = await cmd({ cmd: 'permission.answer', sid: s.sid, requestId: it.requestId, decision, scope, message: message || undefined });
      if (!r.ok) toast(r.error || 'that answer did not go through');
    },
    answerQuestion: async (it, answers) => {
      const s = currentSession();
      if (!s || viewingSid) return;
      const r = await cmd({ cmd: 'question.answer', sid: s.sid, requestId: it.requestId, answers });
      if (!r.ok) toast(r.error || 'that answer did not go through');
    },
    // a message the coder's conversation has a place for can be gone back to
    canGoBack: (it) => it.after !== undefined && !!currentSession(),
    goBack: (it) => goBack(it),
    // a turn's summary: who pays for what it cost, and its files open the
    // folder's changes (the drawer the git chip opens)
    get billing() { const s = currentSession(); return s ? billingOf({ authSource: s.authSource, account: S.accounts?.[s.provider] }).who : null; },
    openChanges: () => { if (drawerKind === 'changes') renderChanges(); else toggleDrawer('changes'); },
  };

  // (A line that cannot be drawn says so in its place: thrown on, it cut a
  // conversation being opened short at that line, for good.)
  function draw(it) {
    let el;
    try { el = renderItem(it, ctx); } catch (err) { report(err); el = h('div.it.sys.st-error', 'A line here could not be drawn.'); }
    el.dataset.uid = String(it.uid);
    sizeHint(el, it);
    watchCaps(el);
    els.set(it.uid, el);
    fresh.add(it.uid);
    return el;
  }

  // EACH ITEM'S SIZE BEFORE IT IS SEEN (4 Dec 2026). An item far off screen is not laid out (styles.css,
  // content-visibility: auto) and stands at a size given here until it comes near; the browser then remembers its
  // real one. The size given was 160px for everything, and most items are far smaller: an orb bead is about 30px, a
  // turn's summary a line. Climbing through history, each one shrank as it arrived and the scroll's anchoring took the
  // difference back, so in a stretch of small items a wheel moved the reader a fifth of its distance: "almost
  // impossible to scroll". Now: the height it had when last seen (noteHeights, before a redraw), or a guess from what
  // it is and how long it is (guessHeight, from the heights measured by kind in a long fake conversation).
  const seenH = new Map();          // uid -> px, what a drawn item measured; bounded

  // NO SCROLLER INSIDE THE CONVERSATION (styles.css, the block of that name). A capped part of an item that holds
  // more than its cap fades at its foot and offers the rest. Seen once it is laid out (a ResizeObserver: an item far
  // off screen is not laid out until it comes near), never by reading the layout in a frame.
  const CAPPED = '.df-body, .tl-out, .pl-body, .todos, .cv-shellout';
  const capSeen = typeof ResizeObserver === 'function' ? new ResizeObserver((entries) => { for (const e of entries) foldIfLong(e.target); }) : null;
  function watchCaps(el) { if (capSeen && el?.querySelectorAll) for (const c of el.querySelectorAll(CAPPED)) if (!c.dataset.fold) capSeen.observe(c); }
  function foldIfLong(c) {
    if (c.dataset.fold || !c.isConnected) return;
    if (!(c.clientHeight > 0) || c.scrollHeight <= c.clientHeight + 4) return;
    capSeen.unobserve(c);
    c.dataset.fold = 'clipped';
    const more = h('button.cv-showall', { type: 'button' }, 'show all');
    more.addEventListener('click', () => { c.dataset.fold = 'open'; more.remove(); });
    c.after(more);
  }
  function sizeHint(el, it) {
    const px = seenH.get(it.uid) || guessHeight(it);
    el.style.containIntrinsicSize = `auto ${px}px`;
  }
  function noteHeights() {
    if (!ui) return;
    for (const el of ui.list.children) {
      const uid = Number(el.dataset?.uid);
      if (!uid) continue;
      const px = el.offsetHeight, hint = parseFloat(el.style.containIntrinsicSize?.split(' ').pop()) || 0;
      if (px > 0 && Math.round(px) !== Math.round(hint)) seenH.set(uid, Math.round(px));   // rendered: its own size
    }
    if (seenH.size > 4000) { let n = seenH.size - 3000; for (const k of seenH.keys()) { seenH.delete(k); if (--n <= 0) break; } }
  }

  // The rise-in plays once, when an item first appears. It used to be on every
  // .it, and every change drew a new element — so a streaming reply restarted
  // it 30-60 times a second, sitting at a third of its opacity and a few pixels
  // low, flickering, until the stream paused. The class comes off when the
  // animation ends (or a second later, if it never runs), so an element that is
  // later moved — into a redrawn Task card — does not rise again.
  function enter(el) {
    el.classList.add('enter');
    // its own settling, not the glint on its glass (::before) nor anything inside it
    const off = (e) => { if (e && (e.target !== el || e.pseudoElement)) return; el.classList.remove('enter'); el.removeEventListener('animationend', off); };
    el.addEventListener('animationend', off);
    setTimeout(off, 1000);
  }

  // One changed item, patched where it stands.
  function patchItem(it) {
    if (fresh.has(it.uid)) return;
    const el = els.get(it.uid);
    if (el) {
      const next = updateItem(it, el, ctx);
      if (next !== el) { next.dataset.uid = String(it.uid); els.set(it.uid, next); el.replaceWith(next); }
      watchCaps(next);
      return;
    }
    if (it.parentUid != null) {
      // new in a subagent: added to its card's list — if the card is on screen
      // and has been opened (a shut card draws its children when it opens)
      const kids = childrenOf(els.get(it.parentUid));
      if (kids) { const c = draw(it); enter(c); kids.appendChild(c); }
      return;
    }
    // an older item — trimmed away, or in a slice not drawn yet — is drawn as it
    // is by then, if it ever is
    if (!ui || it.uid <= lastUid) return;
    ui.list.querySelector(':scope > .cv-empty')?.remove(); // the conversation has begun
    const c = draw(it);
    enter(c);
    ui.list.appendChild(c);
    lastUid = it.uid;
    trim();
  }

  // An element leaving the transcript takes its subagent children's entries
  // with it.
  function forget(el) {
    els.delete(Number(el.dataset.uid));
    for (const d of el.querySelectorAll('[data-uid]')) els.delete(Number(d.dataset.uid));
  }

  // The DOM holds the newest few hundred; older ones are one click away. Never
  // while the person is reading back up the page: lines taken from above a
  // reader move what they are reading.
  // (Nor while older items are still going in above: they would be taken off
  // the top as fast as the slices put them there.)
  function trim() {
    if (!atBottom || prepending || ui.list.childElementCount <= MAX_DOM_ITEMS + 1) return;
    for (let el = ui.list.querySelector(':scope > .it'); el && ui.list.childElementCount > MAX_DOM_ITEMS; el = ui.list.querySelector(':scope > .it')) {
      forget(el);
      el.remove();
      shownFrom++;
    }
    olderButton();
  }

  // "show N earlier", above the oldest item on screen, while there are any.
  function olderButton() {
    const n = shown ? shownFrom : 0;
    if (n > 0) {
      if (!ui.older) {
        ui.older = h('button.cv-older', { type: 'button' });
        ui.older.addEventListener('click', showEarlier);
      }
      put(ui.older, 'textContent', `show ${n} earlier`);
      if (ui.list.firstChild !== ui.older) ui.list.prepend(ui.older);
    } else ui.older?.remove();
  }

  // Older items go in above the oldest one on screen, drawn newest-first in
  // slices of SLICE_MS on their own tasks (MessageChannel; setTimeout where it
  // is missing — never requestIdleCallback, which older iOS WebKit lacks). A
  // reader who is not at the bottom keeps their place: the first item's
  // position is measured before and after, once per slice, not per frame.
  function prepend(s, from, done) {
    const gen = rebuildGen;
    prepending = true;
    const step = () => {
      if (gen !== rebuildGen || !ui || shown !== s) return;
      const t0 = performance.now();
      const anchor = ui.list.querySelector(':scope > .it');
      const keep = !atBottom && anchor ? anchor.getBoundingClientRect().top : null;
      // a reader near the top is waiting for these: bigger slices then (4 Dec 2026: the climb ran into the top of
      // what was drawn, about ten exchanges up, and waited there for eight milliseconds of history a frame)
      const budget = !atBottom && ui.scroll.scrollTop < 2 * ui.scroll.clientHeight ? SLICE_MS_NEAR : SLICE_MS;
      const made = [];
      let i = shownFrom;
      while (i > from && (!made.length || performance.now() - t0 < budget)) made.push(draw(s.items[--i]));
      const frag = document.createDocumentFragment();
      for (let k = made.length - 1; k >= 0; k--) frag.appendChild(made[k]);
      ui.list.insertBefore(frag, anchor);
      fresh.clear();
      shownFrom = i;
      if (keep != null) { const moved = anchor.getBoundingClientRect().top - keep; if (moved) ui.scroll.scrollTop += moved; }
      olderButton();
      if (i > from) later(step);
      else { prepending = false; done?.(); }
    };
    later(step);
  }

  function showEarlier() {
    if (!ui || !shown || prepending || shownFrom <= 0) return;
    prepend(shown, Math.max(0, shownFrom - PAGE));
  }

  // Draw the session on screen from scratch: opening Code, another tab, a
  // session started or continued. The same session already on screen is left
  // as it is — a reconnect (sleep and wake, a dropped stream) used to redraw
  // everything and yank a reader who had scrolled up back to the bottom.
  function rebuildTranscript() {
    if (!ui) return;
    const s = currentSession();
    if (s) linkPrior(s);
    // (a past session continued under the same sid is drawn again: it was
    // drawn read-only, without the buttons a live one has)
    if (s && s === shown && viewingSid === shownAs) { s.unread = false; renderDock(); return; }
    // THE READER KEEPS THEIR PLACE (4 Dec 2026). A redraw of the conversation already on screen (mend after an event
    // that threw, the earlier part of a continued conversation arriving from its file, a reconnect) cleared it, drew
    // the newest 30 and pinned the view to the bottom: a reader up the page was thrown back down to the newest line,
    // and the climb began again. Now the first item in view and where it stood are kept, the conversation is drawn
    // down from just above it at once, and the view is put back where it was.
    const same = !!s && shownSid === s.sid && shownAs === viewingSid;
    const place = same && !atBottom ? readPlace() : null;
    if (same) noteHeights();
    rebuildGen++;
    prepending = false;
    capSeen?.disconnect();
    clear(ui.list);
    els.clear();
    ui.older = null;
    shown = s || null;
    shownAs = viewingSid;
    shownSid = s ? s.sid : null;
    ui.scroll.hidden = !s;
    ui.homeEl.hidden = !!s;
    // home asks the clock too: /clear or /new can leave a working session
    // for home, and nothing else on the way there would stop its timer
    if (!s) { renderHome(); workClock(); return; }
    s.unread = false;
    const items = s.items;
    const from = Math.max(0, items.length - MAX_DOM_ITEMS);
    let sync = Math.max(from, items.length - SYNC_ITEMS);
    const at = place ? items.findIndex((x) => x.uid === place.uid) : -1;
    if (at >= 0) sync = Math.max(from, Math.min(sync, at - 8));
    for (let i = sync; i < items.length; i++) {
      const el = draw(items[i]);
      if (!place && i >= items.length - ENTER_LAST) enter(el);
      ui.list.appendChild(el);
    }
    fresh.clear();
    shownFrom = sync;
    // (The highest number among them, not the last one's. The lines to and
    // from the presence that a re-reading carries over stand last with the
    // numbers they had (keepFrom): with one of those for the mark, every
    // older line not on screen that changed was taken for a new one and
    // drawn again at the foot of the conversation.)
    lastUid = 0;
    for (const it of items) if (it.uid > lastUid) lastUid = it.uid;
    if (!items.length) ui.list.appendChild(emptySession(s));
    olderButton();
    if (sync > from) prepend(s, from);
    renderDock();
    if (place && at >= 0 && putBack(place)) return;
    pin();
  }
  // the first item in view, and how far below the top of the view it stands (one read of the layout, once a redraw)
  function readPlace() {
    const top = ui.scroll.getBoundingClientRect().top;
    for (const el of ui.list.children) {
      if (!el.dataset?.uid) continue;
      const r = el.getBoundingClientRect();
      if (r.bottom > top + 1) return { uid: Number(el.dataset.uid), offset: r.top - top };
    }
    return null;
  }
  function putBack(place) {
    const el = els.get(place.uid);
    if (!el) return false;
    atBottom = false;
    ui.scroll.scrollTop += el.getBoundingClientRect().top - ui.scroll.getBoundingClientRect().top - place.offset;
    return true;
  }

  // THE CONVERSATION SO FAR. A session that continues another — "Continue it",
  // or gone back to before a message — is a new session to the engine, and its
  // own file starts empty, so it opened on an empty page though the coder had
  // the whole conversation. Now that conversation is drawn above it: the
  // session it continues (with what that one continued in turn), up to the
  // message it went back to, then a line, then this session's own. From the
  // page if it holds that session, else from its file, read on the side —
  // never a tab of its own.
  // (Who is being read for is the session itself, not its id: one read whole
  // again while the reading was on its way is another session under the same
  // id, and was left with nothing above it until the next hello.)
  const linking = new Set();
  function linkPrior(s) {
    if (!s.prior || s.priorLinked || linking.has(s)) return;
    const done = (items) => {
      linking.delete(s);
      if (s.priorLinked) return;
      s.priorLinked = true;
      if (!items.length) return;
      s.items.unshift(...items, localItem('notice', { level: 'info', code: 'prior', text: priorText(s) }));
      s.priorLen = items.length + 1;
      if (shown === s) { shown = null; frame(); }   // drawn already: drawn again, with it
    };
    const held = S.sessions.get(s.prior);
    // held whole: spliced in at once, before it is drawn
    if (held && held.items.length && (!held.prior || held.priorLinked)) { done(cutAt(held.items, s.priorCut)); return; }
    linking.add(s);
    pastItems(s.prior, s.priorCut).then(done, () => linking.delete(s));
  }
  async function pastItems(sid, cut, depth = 0) {
    let old = S.sessions.get(sid);
    if (!old || !old.items.length) {
      const r = await cmd({ cmd: 'session.load', sid });
      if (!r?.ok) return [];
      const T = createState();
      for (const e of r.events) apply(T, e, { replay: true });
      old = T.sessions.get(sid);
      if (!old) return [];
    }
    let items = old.items;
    if (old.prior && !old.priorLinked && depth < 8) {
      const before = await pastItems(old.prior, old.priorCut, depth + 1);
      if (before.length) items = [...before, localItem('notice', { level: 'info', code: 'prior', text: priorText(old) }), ...items];
    }
    return cutAt(items, cut);
  }
  // the items before the cut-th of the person's messages (all of them: null)
  function cutAt(items, cut) {
    if (cut == null) return items.slice();
    let n = 0;
    const at = items.findIndex((x) => x.kind === 'user' && n++ === cut);
    return at < 0 ? items.slice() : items.slice(0, at);
  }
  function priorText(s) {
    const agent = AGENT_NAME[s.provider] || 'The coder';
    return s.priorCut != null ? `Gone back to here — ${agent} has the conversation above, and nothing after it.` : `Continued here — ${agent} has the conversation above.`;
  }

  // GOING BACK (Claude Code's rewind; Esc Esc, or ↶ on a message): to just
  // before one of the person's messages. The coder goes on from there as if it
  // had never been said — a new session, forked at that point by the engine
  // (session.rewind); this one stays in the past sessions as it was. The files
  // on the computer are NOT changed back: only the conversation goes back. The
  // message goes back in the box, to change and send again.
  async function goBack(it) {
    const s = currentSession();
    if (!s || it.after === undefined) return;
    const cut = s.items.filter((x) => x.kind === 'user').indexOf(it);
    if (cut < 0) return;
    const agent = AGENT_NAME[s.provider] || 'The coder';
    const go = await confirmDialog({
      title: 'Go back to before this message?',
      text: `${agent} goes on from just before it, as if it had never been said: everything after it leaves the conversation (this session stays in your past sessions, as it is). Files on your computer are not changed back — only the conversation. Your message goes back in the box, to change and send again.`,
      ok: 'Go back', cancel: 'Cancel',
    });
    if (!go || currentSession() !== s) return;
    const r = await cmd({ cmd: 'session.rewind', sid: s.sid, ...(it.after ? { at: it.after } : {}), cut, ...(s.model ? { model: s.model } : {}) });
    if (!r.ok) { toast(refusedWhy(r, 'could not go back')); return; }
    viewingSid = null;
    S.active = r.sid;
    talkTo = 'coder';
    setDraft(it.text || '');
    recall.i = -1;
    rebuildTranscript(); renderChrome(); renderDock();
    const ta = dockUi?.ta;
    if (ta) { ta.focus(); try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch { /* not every field */ } }
  }
  // Esc Esc: the person's messages, in the slash menu's glass, the newest lit
  function openBack(s) {
    const its = s.items.filter((x) => x.kind === 'user' && x.after !== undefined);
    if (!its.length) { toast(s.items.some((x) => x.kind === 'user') ? `${AGENT_NAME[s.provider] || 'This coder'} cannot go back to an earlier message here` : 'nothing to go back to yet'); return; }
    slash.seq++;
    slash.kind = 'back'; slash.at = null; slash.key = 'back';
    slash.items = its.slice(-SLASH_MAX);
    slash.sel = slash.items.length - 1;
    drawSlash();
    dockUi?.ta?.focus();
  }

  function emptySession(s) {
    return h('div.cv-empty', h('div.cv-emptymark', icon('laptop')), h('div.cv-emptytitle', `${AGENT_NAME[s.provider] || 'The coder'} is ready in ${folderName(s.cwd)}`),
      h('div.muted', `${MODE_INFO[s.mode]?.long || ''} — ${MODE_INFO[s.mode]?.hint || ''}`));
  }

  // FOLLOWING THE NEWEST LINE, without asking the layout. The scroll listener
  // keeps `atBottom` (reading scrollTop there is free: the layout is clean when
  // scroll events fire), and a ResizeObserver on the list — which runs after
  // layout — pins the view to the bottom whenever the transcript grows and the
  // reader was there. It also catches growth nothing else sees: a fold opened,
  // the final pass of a reply, the composer getting taller.
  //   THE READER'S OWN HAND (Colin, 18 Nov 2026: "when i scroll up in the kode
  // conversation, something fights the scroll"). A wheel upward leaves the bottom
  // at once, however small its step: a trackpad's first steps are a pixel or
  // less, and the rule was a step of more than one, so the view stayed pinned and
  // the coder's next line pulled it back down. Scrolling up leaves it unless it is
  // right at the bottom; coming back down rejoins within 48px, but for a moment
  // after the hand went up only at the very bottom (a trackpad's settle, a little
  // way back down, had rejoined within 120px and pinned the view again).
  function follow() {
    atBottom = true;
    let lastTop = 0;
    const sc = ui.scroll;
    sc.addEventListener('wheel', (e) => { if (e.deltaY < 0) wentUp(); }, { passive: true });
    sc.addEventListener('scroll', () => {
      const gap = sc.scrollHeight - sc.scrollTop - sc.clientHeight, d = sc.scrollTop - lastTop;
      lastTop = sc.scrollTop;
      const handUp = Date.now() - wentUpAt < 1200;
      if (d < -0.5) atBottom = !handUp && gap < 2;   // up: off it (a layout's own shrink, with no hand, may stay on)
      else if (d > 0.5) atBottom = gap < (handUp ? 4 : 48);
    }, { passive: true });
    if (typeof ResizeObserver !== 'function') return;
    ro = new ResizeObserver(() => { if (atBottom && ui) ui.scroll.scrollTop = ui.scroll.scrollHeight; });
    ro.observe(ui.list);
    ro.observe(ui.scroll);
  }
  function wentUp() { wentUpAt = Date.now(); atBottom = false; }
  // To the bottom, and stay there. Observing afresh makes the observer report
  // after the next layout even if nothing changed size, so this never forces a
  // layout itself.
  function pin() {
    atBottom = true;
    if (!ui) return;
    if (ro) { ro.unobserve(ui.list); ro.observe(ui.list); return; }
    requestAnimationFrame(() => { if (ui && atBottom) ui.scroll.scrollTop = ui.scroll.scrollHeight; });
  }
  const scrollToBottom = pin;

  // --- dock: todos, agents, composer --------------------------------------------------------
  // THE COMPOSER IS BUILT ONCE per open() and patched in place. It was rebuilt —
  // textarea and all — on every meta event, and a running turn is a steady
  // stream of them (state, todos, usage, git, each subagent's progress line):
  // anyone typing "Add to what it is doing…" lost focus, caret, IME composition
  // and undo history at random moments, and the running orbit restarted from
  // 0° each time. Now the textarea lives as long as the room; the placeholder,
  // the classes and the send/stop button change in place, its handlers ask
  // which session is current when they run, and the strip above it (todos,
  // agents, the presence's cards) is redrawn only when what it shows changes.
  let draft = '';
  // THE MICROPHONE. Colin: "there should be a really easy way to converse
  // directly with the koding agent in voice mode". One button in the
  // composer. A click listens for one utterance and puts it in the composer,
  // where the person reads it and sends it (to the coder or to the presence,
  // whichever the switch says). A shift-click (or a second click while it
  // listens) makes it HANDS-FREE: each finished utterance is sent as it lands,
  // and the microphone opens again, until the person stops it or leaves.
  // The words come through the house's dictation lease (main.js): they never
  // reach the presence as a turn of its own, and the coder never hears the
  // room — it gets exactly what the composer would have sent.
  let mic = { release: null, handlers: null, on: false, loop: false, base: '', target: null, speaking: false, stopSpeech: null };
  // PLANNING WITH THE PRESENCE, BEFORE THERE IS A CODER. Colin: "a 'plan' mode
  // where you build a prompt for something you've been working on … so you
  // can plan out without a coding agent directly ready to carry out the task."
  // On the home screen (no session yet) a card holds a short thread with the
  // presence: the person talks it through — typed or spoken — and any line of
  // it, theirs or the presence's, can be made THE PROMPT: it goes into the
  // composer's draft, which the first session opens with. Nothing crosses on
  // its own (CODE.md: the presence never drives the coder; "pass to" copies
  // words, the person sends them). The thread lives as long as the page.
  let plan = { items: [], draft: '', waiting: false, rev: 0, open: null, el: null, timer: 0 };
  let attachments = [];
  let attachVer = 0;            // bumped whenever attachments change
  let dockUi = null;
  // THE ROOM IN UNIMAT (render/unimat.js; Colin, 29 Nov 2026: "let's give them all a unimat upgrade"). Every host
  // marked data-pour is poured once it is on the page, by the house's own mount (window.Y3K.liquid.pour: the rails',
  // the chat bar's and the world bar's glyphs are poured by it). Its drawing stands in until the pour lands, and stays
  // where there is no liquid (no WebGL2; the tests' page). A pour is let go as soon as its host has left the page, and
  // every one as the room closes. A host poured lights its button (.lit), which then drops the look it stood in with.
  const poured = new Map();     // host -> the mount's handle
  function pourIn(el) {
    for (const [g, hd] of poured) if (!g.isConnected) { try { hd.destroy(); } catch { /* gone */ } poured.delete(g); }
    const pour = globalThis.window?.Y3K?.liquid?.pour;
    if (!el || !pour || !globalThis.document?.body?.classList.contains('merc-sdf')) return;
    for (const g of el.querySelectorAll('[data-pour]:not(.mercury)')) {
      if (poured.has(g) || !g.isConnected) continue;
      const cfg = recipeFor(g);   // render/unimat.js: its recipe, its colour, its drawing
      if (!cfg) continue;
      g.classList.add('mercury');
      let hd = null;
      try { hd = pour(g, { ...cfg, visibleWhen: () => !!root }); } catch { hd = null; }
      if (!hd) { g.classList.remove('mercury'); continue; }
      poured.set(g, hd);
      g.closest('button, label')?.classList.add('lit');
    }
  }
  // a switch that is on wears its colour on its glyph (burn's ember, keep going's green); off, the material untinted
  function tintSwitch(btn, colour) {
    const g = btn?.firstElementChild;   // its glyph's host
    if (!g?.dataset?.pour) return;
    const want = colour ? colour.join(',') : '';
    if ((g.dataset.tint || '') === want) return;
    if (want) g.dataset.tint = want; else delete g.dataset.tint;
    poured.get(g)?.setTint?.(colour || [1, 1, 1]);
  }
  function letGoPours() { for (const hd of poured.values()) { try { hd.destroy(); } catch { /* gone */ } } poured.clear(); }
  // Chromium 123+ grows a textarea with its text in CSS (field-sizing), with no
  // measuring at all; elsewhere fit() measures, and only when the text changes.
  const FIELD_SIZING = typeof CSS !== 'undefined' && !!CSS.supports?.('field-sizing', 'content');

  function buildDock() {
    const ta = h('textarea.cv-input', { rows: 1, 'aria-label': 'Message', spellcheck: true });
    ta.value = draft;
    ta.addEventListener('input', () => { draft = ta.value; recall.i = -1; fit(); updateSlash(); showFollow(); });
    ta.addEventListener('keydown', (e) => {
      if (e.defaultPrevented || e.isComposing || e.keyCode === 229) return;
      // "?" in an empty box: the keys, as in Claude Code; any other key puts them away and does what it does
      if (e.key === '?' && !ta.value && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); showKeys(!shortcuts.open); return; }
      if (shortcuts.open && !/^(Shift|Control|Alt|Meta|CapsLock)$/.test(e.key)) showKeys(false);
      if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && !e.shiftKey && !e.altKey && !e.metaKey && !e.ctrlKey && recallStep(ta, e.key === 'ArrowUp' ? 1 : -1)) { e.preventDefault(); return; }
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); const s = currentSession(); if (s) send(s, ta); }
    });
    ta.addEventListener('blur', () => { if (shortcuts.open) showKeys(false); });
    ta.addEventListener('paste', (e) => {
      const files = [...(e.clipboardData?.files || [])];
      if (files.length) { e.preventDefault(); for (const f of files) addAny(f); }
    });
    const pick = h('input', { type: 'file', multiple: true, hidden: true });
    pick.addEventListener('change', () => { for (const f of pick.files) addAny(f); pick.value = ''; });
    // the clip, the microphone and send are glyphs poured in unimat (render/unimat.js; pourIn): send holds its stop
    // too, and shows the one its kind says (.stop), so a turn's start and end pour nothing anew
    const clip = h('button.cv-iconbtn.cv-glyphbtn', { type: 'button', title: 'Attach a file' }, glyph('clip'));
    clip.addEventListener('click', () => pick.click());
    const micBtn = h('button.cv-iconbtn.cv-mic', { type: 'button', title: 'Speak — click and talk; shift-click for hands-free', 'aria-pressed': 'false' }, glyph('mic'));
    micBtn.addEventListener('click', (e) => toggleMic(e.shiftKey));
    const act = h('button.cv-send', { type: 'button' }, glyph('send'), glyph('stop'));
    act.addEventListener('click', () => {
      const s = currentSession();
      if (!s) return;
      if (act.dataset.kind === 'stop') interrupt(s); else send(s, ta);
    });
    // FOLLOW UP (slice 5; Colin, 1 Dec 2026: "a follow up button instead of only interrupt would be nice"): while the
    // coder works and there is something in the box, beside stop, a way to say it without stopping. It is what Enter
    // does then: the line goes to the coder now, which takes it when its turn ends (Claude Code's own queue).
    const follow = h('button.cv-iconbtn.cv-glyphbtn.cv-follow', { type: 'button', hidden: true,
      title: 'Follow up (Enter): this goes when its turn ends, without stopping it' }, glyph('follow'));
    follow.addEventListener('click', () => { const s = currentSession(); if (s) send(s, ta); });
    // the running orbit: a layer turned by transform (see .cv-orbit)
    const orbit = h('i.cv-orbit', { 'aria-hidden': 'true' });
    const d = { ta, pick, clip, mic: micBtn, act, follow, orbit, box: h('div.cv-composer'), strip: h('div.cv-strip'),
      work: slot(), wake: slot(), todos: slot(), agents: slot(), card: slot(), to: slot(), chips: slot(), foot: slot() };
    if (draft && !FIELD_SIZING) requestAnimationFrame(fit);
    return d;
  }

  // follow up: only while it works, and only with something to say (each keystroke asks, as the box changes)
  function showFollow() {
    const d = dockUi;
    if (!d?.follow) return;
    const want = d.act.dataset.kind === 'stop' && (!!draft.trim() || attachments.length > 0);
    if (d.follow.hidden === want) d.follow.hidden = !want;
  }

  function fit() {
    if (FIELD_SIZING || !dockUi) return;
    const ta = dockUi.ta;
    ta.style.height = 'auto';
    const max = parseFloat(globalThis.getComputedStyle?.(ta)?.maxHeight) || 280;
    ta.style.height = Math.min(max, ta.scrollHeight) + 'px';
  }
  // Words put into the composer from here (pass to, sent, cleared).
  function setDraft(text) {
    draft = text;
    if (dockUi && dockUi.ta.value !== text) { dockUi.ta.value = text; fit(); }
    if (dockUi) updateSlash();
  }

  // WHAT YOU SAID BEFORE. ↑ with the caret on the box's first line brings back
  // the last thing said from it, ↑ again the one before, from this session and
  // then the others the page holds in the same folder; ↓ on the last line
  // walks forward, back to what was being written. Claude Code's own history.
  // A line brought back is only a draft: typing in it makes it the person's,
  // and nothing is sent until they send it.
  const recall = { i: -1, saved: '', sid: null };
  function saidBefore(s) {
    const out = [];
    for (const x of [s, ...[...S.sessions.values()].reverse().filter((o) => o !== s && o.cwd && o.cwd === s.cwd)]) {
      for (let k = x.items.length - 1; k >= 0; k--) {
        const it = x.items[k];
        const text = it.kind === 'user' || (it.kind === 'orion' && it.who === 'you') ? String(it.text || '') : '';
        if (text && text !== '(image)' && !out.includes(text)) out.push(text);
      }
    }
    return out;
  }
  function recallStep(ta, dir) {
    const s = currentSession();
    if (!s || ta.selectionStart !== ta.selectionEnd) return false;
    if (recall.sid !== s.sid) { recall.i = -1; recall.saved = ''; recall.sid = s.sid; }
    const v = ta.value, at = Number.isFinite(ta.selectionStart) ? ta.selectionStart : v.length;
    if (dir > 0 ? v.slice(0, at).includes('\n') : v.slice(at).includes('\n')) return false;   // the caret has lines to cross first
    const said = saidBefore(s);
    const i = recall.i + dir;
    if (i < -1 || i >= said.length || (i === -1 && recall.i === -1)) return false;
    if (recall.i === -1) recall.saved = v;
    recall.i = i;
    const text = i === -1 ? recall.saved : said[i];
    slash.closedFor = text;            // a command brought back is not a menu to walk
    setDraft(text);
    const caret = dir > 0 ? 0 : text.length;
    try { ta.setSelectionRange(caret, caret); } catch { /* not every field */ }
    return true;
  }

  // THE KEYS. Claude Code answers "?" in an empty prompt with its shortcuts;
  // so does this composer, with what these keys do here. Over the composer,
  // in the slash menu's glass; Esc, "?" again, or any other key puts it away.
  const shortcuts = { el: null, open: false };
  function keysCard() {
    const canHear = !!link?.dictate && link.canDictate?.() !== false;
    const rows = [
      ['Enter', 'send'],
      ['Shift+Enter', 'a new line'],
      ['↑ ↓', 'what you said before'],
      ['/', 'its commands'],
      ['/compare …', 'ask every coder here at once, side by side'],
      ['/compare', 'their answers side by side (Esc closes)'],
      ['/rename <name>', 'name this conversation (or press its name above)'],
      ['/status · /export · /model · /thinking · /mode', 'the room\'s own commands (/help lists them)'],
      ['/mcp · /git · /context · /usage · /stop · /exit', 'what the toolbar does, typed'],
      ['! <line>', 'run it in the folder\'s shell, the output here'],
      ['@', 'a file in this folder'],
      ['Shift+Tab', 'the next mode'],
      ['Esc', 'stop it · decline · close a menu'],
      ['⌘. or Ctrl+.', 'stop it'],
      ['Enter, nothing typed', 'allow what it asks (a push to GitHub needs a click)'],
      ['paste or drop', 'an image'],
      canHear ? ['microphone', 'say one thing'] : null,
      canHear ? ['shift-click it', 'hands-free, replies read aloud'] : null,
      ['?', 'this list'],
    ];
    return h('div.cv-keys', { role: 'note', 'aria-label': 'Keyboard shortcuts' },
      rows.filter(Boolean).map(([k, what]) => h('div.cv-kbd', h('kbd', k), h('span', what))));
  }
  function showKeys(on) {
    shortcuts.open = !!on;
    if (shortcuts.open) shortcuts.el = keysCard();
    // put away on its own, as the slash menu is: arrange() would move the
    // composer's parts around it, and a moved textarea loses its focus
    else shortcuts.el?.remove();
    renderDock();
  }

  // --- the microphone (see `mic` above) -------------------------------------
  // A hand held on a composer: the session's, or the planning card's.
  function onMicAsk() {
    if (!root) return;
    if (currentSession()) toggleMic(false);
    else if (plan.el?.ta) toggleMic(false, planTarget());
  }
  // `target` names where the words go: the session's dock by default (ta, and
  // send() to the session), or the planning card's composer.
  function toggleMic(loop, target = null) {
    if (!link?.dictate) return;
    if (mic.release) {
      // a second click while listening once makes it hands-free; while
      // hands-free it stops
      if (!mic.loop && !loop) { mic.loop = true; micDraw(); return; }
      stopMic(); return;
    }
    if (link.canDictate?.() === false) { toast('This browser cannot hear — Chrome or Edge can.'); return; }
    mic.loop = !!loop;
    startMic(target);
  }
  function micDraw() { if (mic.target) mic.target.redraw?.(); else renderDock(); }
  // the planning card is rebuilt whenever home redraws, so its composer is
  // looked up each time rather than held
  const planTarget = () => ({ kind: 'plan', ta: () => plan.el?.ta || null, send: () => planSend(), redraw: () => planMicDraw() });
  function startMic(target = null) {
    const ta = target ? target.ta() : dockUi?.ta;
    if (!ta || mic.release) return;
    mic.target = target;
    mic.base = ta.value.trim();
    // (the lease calls onState(true) synchronously from inside dictate(), so
    // the handlers are what identifies this lease, not the release it returns)
    const handlers = {
      onText: ({ text, final }) => {
        if (mic.handlers !== handlers) return;
        const t = (mic.base ? mic.base + ' ' : '') + String(text || '').trim();
        if (target) { const el = target.ta(); if (el) el.value = t; plan.draft = t; } else setDraft(t);
        if (!final || !String(text || '').trim()) return;
        if (mic.loop) {
          if (target) { mic.base = ''; target.send(); return; }
          const s = currentSession();
          if (s) { mic.base = ''; send(s, ta); } else mic.base = t;
        } else mic.base = t;
      },
      onState: (on) => {
        if (mic.handlers !== handlers) return;
        mic.on = on;
        if (!on) {
          if (mic.loop) setTimeout(() => { if (mic.handlers === handlers && mic.loop && root && !mic.speaking) link.listenAgain?.(); }, 300);   // the next utterance (not while a reply is read aloud)
          else { const r = mic.release; mic.release = null; mic.handlers = null; try { r?.(); } catch { /* ignore */ } }   // one utterance, in the composer: done
        }
        micDraw();
        if (!on && !mic.release) (target ? target.ta() : ta)?.focus?.();
      },
    };
    mic.handlers = handlers;
    mic.release = () => {};          // held from this moment; replaced by the lease's own release below
    mic.release = link.dictate(handlers) || mic.release;
    micDraw();
  }
  function stopMic() {
    const r = mic.release, t = mic.target;
    const quiet = mic.stopSpeech; mic.stopSpeech = null; mic.speaking = false;
    try { quiet?.(); } catch { /* already quiet */ }
    mic.release = null; mic.handlers = null; mic.on = false; mic.loop = false; mic.target = null;
    try { r?.(); } catch { /* the lease is the house's */ }
    if (t) t.redraw?.(); else renderDock();
  }

  // HANDS-FREE IS A CONVERSATION: when a turn ends, its reply is read aloud in
  // the presence's voice, the orb speaking, and then the microphone opens
  // again. What is read is the reply's PROSE: every code block, inline code
  // span, link and path is taken out on this page first (voice.js mask, the
  // same cut the personality voice makes), so code never leaves the machine,
  // whichever voice is chosen. A long reply is read to a sentence near its
  // start and says the rest is on screen. If the presence's own phrasing of
  // it is on its way (the Personality slider), it waits a moment for that.
  function replyText(s) {
    const last = s.items.map((i) => i.kind).lastIndexOf('user');
    const its = s.items.slice(last + 1).filter((i) => i.kind === 'assistant' && i.parentUid == null);
    const blocks = its.flatMap((i) => i.blocks.filter((b) => b.kind === 'text'));
    return { text: blocks.map((b) => b.voice || b.text || '').join('\n\n').trim(), pending: blocks.some((b) => b.voice === null) };
  }
  function speakReply(s, waited = 0) {
    if (!link?.speak || !mic.release || !mic.loop || mic.target || mic.speaking) return;
    const { text, pending } = replyText(s);
    if (pending && waited < 2000) { setTimeout(() => speakReply(s, waited + 250), 250); return; }
    const said = spokenProse(text);
    if (!said) return;
    mic.speaking = true;
    link.hush?.();
    renderDock();
    mic.stopSpeech = link.speak(said, {
      onEnd: () => {
        if (!mic.speaking) return;
        mic.speaking = false; mic.stopSpeech = null;
        if (mic.release && mic.loop && root) link.listenAgain?.();
        renderDock();
      },
    });
  }

  // --- planning with the presence (see `plan` above) --------------------------
  function planSend() {
    const el = plan.el;
    const text = String((el?.ta?.value ?? plan.draft) || '').trim();
    if (!text || !companion() || !link?.talk) return;
    plan.items.push({ who: 'you', text });
    planCap = false;
    plan.draft = '';
    if (el?.ta) el.ta.value = '';
    plan.waiting = true;
    orionAt = Date.now();
    link.talk(text);
    plan.rev++;
    redrawHome();
    // A turn that never comes back (the brain refused, the placeholder brain
    // answered locally, the person left the room) must not leave the card
    // thinking forever: after a while the shimmer goes and the thread says so.
    const at = orionAt;
    clearTimeout(plan.timer);
    plan.timer = setTimeout(() => {
      if (!plan.waiting || orionAt !== at) return;
      plan.waiting = false;
      plan.items.push({ who: 'presence', text: `(${companion()?.name || 'the presence'} did not answer.)`, note: true });
      plan.rev++;
      redrawHome();
    }, 75 * 1000);
  }
  // Make a line of the thread the coder's prompt: into the composer's draft,
  // which the first session opens with. Copied, never sent.
  function planUse(text) {
    setDraft(String(text || '').trim());
    plan.rev++;
    redrawHome();
    toast(`In the message box for the coder — pick a folder and send it.`);
  }
  function planMicDraw() {
    const b = plan.el?.mic;
    if (!b) return;
    const here = mic.target?.kind === 'plan';
    b.classList.toggle('on', mic.on && here);
    b.classList.toggle('loop', !!mic.release && mic.loop && here);
    b.setAttribute('aria-pressed', String(!!mic.release && here));
    if (plan.el?.ta) plan.el.ta.placeholder = mic.on && here ? (mic.loop ? 'Listening — hands-free…' : 'Listening…') : (plan.items.length ? 'Go on…' : `What are we building? Think it through with ${companion()?.name || 'your presence'} first…`);
  }
  function planCard() {
    const comp = companion();
    if (!comp || !link?.talk) return null;
    const name = comp.name;
    if (plan.open === null) plan.open = pref('y3k-code:plan') !== 'closed';
    const thread = h('div.cv-planthread');
    for (const it of plan.items) {
      const mine = it.who === 'you';
      const use = h('button.pass', { type: 'button', title: 'Put these words in the message box for the coder' }, 'use as the prompt');
      use.addEventListener('click', () => planUse(it.text));
      thread.appendChild(h('div.it.or' + (mine ? '.or-you' : ''),
        h('div.or-who', h('span.or-dot'), mine ? `you → ${name}` : name),
        h('div.or-text' + (it.note ? '.muted' : ''), it.text),
        it.note ? null : h('div.pass-row', use)));
    }
    if (plan.waiting) thread.appendChild(h('div.it.or', h('div.or-who', name), h('div.th-shimmer', 'thinking…')));
    // its own class, NOT .cv-input: that is the session composer's name, and
    // the page's keys (onKey) and selectors read it as the composer
    const ta = h('textarea.cv-planinput', { rows: 1, 'aria-label': `Say something to ${name}`, placeholder: plan.items.length ? `Go on…` : `What are we building? Think it through with ${name} first…` });
    ta.value = plan.draft;
    ta.addEventListener('input', () => { plan.draft = ta.value; });
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); planSend(); } });
    const micBtn = h('button.cv-iconbtn.cv-mic', { type: 'button', title: 'Speak — click and talk; shift-click for hands-free', 'aria-pressed': 'false' }, glyph('mic'));
    micBtn.addEventListener('click', (e) => toggleMic(e.shiftKey, planTarget()));
    const sendBtn = h('button.cv-send', { type: 'button', title: `Say it to ${name} (Enter)` }, glyph('send'));
    sendBtn.addEventListener('click', () => planSend());
    const canHear = !!link?.dictate && (link.canDictate?.() !== false);
    const box = h('div.cv-composer.to-orion.cv-plancomposer', canHear ? micBtn : null, ta, sendBtn);
    const det = h('details.cv-card.cv-plan', { open: plan.open },
      h('summary.cv-cardhead', h('b', `Plan it with ${name} first`), h('span.cv-grow'), h('span.muted.cv-small', plan.items.length ? `${plan.items.length} line${plan.items.length === 1 ? '' : 's'}` : 'optional')),
      h('p.muted.cv-small.cv-planwhy', `Think it through with your presence before a coder is in the room. Any line here — yours or ${name}'s — can become the prompt: it goes into the message box, and you send it. ${name} never drives the coder.`),
      plan.items.length || plan.waiting ? thread : null,
      box);
    det.addEventListener('toggle', () => { plan.open = det.open; pref('y3k-code:plan', det.open ? 'open' : 'closed'); });
    plan.el = { ta, mic: micBtn };
    planMicDraw();
    return det;
  }

  function renderDock() {
    if (!ui) return;
    const s = currentSession();
    if (!s) {
      ui.dock.hidden = true; workClock();
      document.body.classList.remove('kode-chat');   // the chat bar is the presence's again (the folders)
      if (dockUi?.box && chatHost && dockUi.box.parentNode === chatHost) dockUi.box.hidden = true;
      return;
    }
    if (mic.release && mic.target) stopMic();   // a session is on screen now: the planning card's microphone goes with the card
    ui.dock.hidden = false;
    const d = dockUi ||= buildDock();
    // THE COMPOSER IS THE CHAT BAR: one bar to talk from, the coder's own row
    // in it while a session is on screen (styles.css body.kode-chat hides the
    // presence's). Where there is no chat bar (a page without one, the tests'
    // stand-in document) it stays in the dock.
    if (chatHost) {
      if (d.box.parentNode !== chatHost) chatHost.appendChild(d.box);
      d.box.hidden = false;
      document.body.classList.add('kode-chat');
    }
    const ended = s.state === 'ended' || !!viewingSid;
    const running = s.state === 'running' || s.state === 'waiting';
    // a line said from elsewhere on the site, waiting for a conversation (sayFromSite)
    if (pendingSay && !ended) { const t = pendingSay; pendingSay = null; talkTo = 'coder'; setDraft(t); send(s, d.ta); }
    const comp = companion();
    const toOrion = talkTo === 'orion' && !!comp;

    // the strip: the turn's own line, todos, the agents at work, the presence's cards
    keyed(d.work, running && !viewingSid ? s.sid : null, () => {
      work.dot = h('i.cv-live.run');
      work.text = document.createTextNode('');
      return h('div.cv-working', work.dot, h('span.cv-worktext', work.text));
    });
    workLine();
    workClock();
    keyed(d.todos, s.todos.length ? s.sid + JSON.stringify(s.todos) : null, () => {
      const done = s.todos.filter((t) => t.status === 'completed').length;
      const el = h('details.cv-todos', { open: s.todosOpen !== false },
        h('summary', icon('todo'), `${done} of ${s.todos.length} done`, h('span.cv-todonow', (s.todos.find((t) => t.status === 'in_progress') || {}).activeForm || '')),
        todoList(s.todos));
      el.addEventListener('toggle', () => { s.todosOpen = el.open; });
      return el;
    });
    // the coder's tasks at work, as Claude Code lists them: how many, and for
    // each what it is doing and how far it has come (a press finds its card)
    const agents = besideTasks(s);
    const ag = keyed(d.agents, agents.length ? s.sid + agents.map((a) => `|${a.taskId}:${a.description}:${taskName(a)}`).join('') : null,
      () => h('div.cv-agents', h('div.ag-count', { role: 'status' }),
        agents.map((a) => h('button.ag-row', { type: 'button', onclick: () => revealTask(s, a) },
          h('i.td-spin'), h('span.ag-desc', a.description || taskName(a)), h('span.ag-chip', taskName(a)),
          h('span.ag-now.muted'), h('span.ag-stats.muted')))));
    if (ag) agentRows(ag, agents);
    const n = notes.get(s.sid);
    keyed(d.card, [s.sid, comp?.name, viewingSid, n ? `${n.state}:${n.include}:${s.items.some((i) => i.kind === 'user')}` : '', s.noteBack && !told.has(s.sid) ? 'back' : '',
      rememberOn() || '-', s.rememberAsk ? 'ask' : '', s.remembered ? 'rem' + s.remembered.t : '',
      // One Orion: the ask, until answered; and the lines it kept that can still be struck
      canSelf() ? `self:${selfPref() || '?'}` : '', (s.kept || []).filter((k) => !struck.has(k.t)).map((k) => k.t).join(',')].join('|'),
      () => selfAskCard(s) || keptCard(s) || noteCard(s) || noteBackCard(s) || rememberCard(s));
    // AFTER A LIMIT (y3kode 0.3.27): the plan's limit stopped this conversation, and it can go on by itself at the reset
    const wk = S.wake?.get(s.sid) || null;
    keyed(d.wake, wk ? [s.sid, wk.state, wk.resetsAt, wk.until, wk.by, S.wakeAlways ? 'always' : '', S.wakeSteps ? 'steps' : '', wk.step ? `${wk.step.from}>${wk.step.to}` : ''].join('|') : null, () => wakeLine(s, wk));
    arrange(d.strip, [d.work.el, d.wake.el, d.todos.el, d.agents.el, d.card.el]);

    keyed(d.chips, attachments.length ? 'a' + attachVer : null, attachChips);

    // the composer. At its edge, who answers: the maker's mark and the model
    // (it codes, and moves the orb) — pressed, a small orb: the presence alone.
    // The button lives while the model does, so the turn from one to the other
    // is a transition, not a redraw. THE MODEL IS THE ONE CHOSEN, IN FULL
    // (Colin, 29 Nov 2026: "the name of the model in the chat box at the bottom
    // of the screen should always update to the full name of the model
    // selected, never left to an old selection -- like for example i have opus
    // 5.5 selected rn but the chat name is still 'Fable 5.2'"): it was the last
    // reply's model first, so a switch showed only once a turn had run on it.
    // That one is said in the title now, where it differs.
    const chosen = chosenModel(s);
    const model = chosen.name;
    const last = lastModel(s), lastName = last ? modelName(last) : '';
    const who = keyed(d.to, `${makerOf(s.provider, chosen.id || last || s.model)}|${model}|${comp?.name || ''}`, () => whoButton(s, model, chosen.id || last || s.model));
    if (who) {
      const agent = AGENT_NAME[s.provider] || 'The coder';
      const also = lastName && lastName !== model ? ` (the last reply was ${lastName})` : '';
      who.classList.toggle('orion', toOrion);
      if (who.getAttribute('aria-pressed') !== String(toOrion)) who.setAttribute('aria-pressed', String(toOrion));
      put(who, 'title', toOrion ? `Talking to ${comp.name} alone — no hands on the computer. Press to bring back ${agent}.`
        : comp ? `${agent} · ${model}${also} — it codes, and moves the orb. Press to talk to ${comp.name} alone.` : `${agent} · ${model}${also}`);
      put(who.lastChild, 'textContent', toOrion ? comp.name : model);
    }
    d.box.classList.toggle('running', running && !toOrion);
    d.box.classList.toggle('to-orion', toOrion);
    const goesOn = lineGoesOn(s);   // ended, but a line continues it (send)
    put(d.ta, 'placeholder', toOrion ? `Say something to ${comp.name}…` : goesOn ? 'Say more — it goes on from here…' : ended ? 'This session has ended.' : running ? 'Add to what it is doing… (Esc to stop)' : `Tell ${AGENT_NAME[s.provider] || 'it'} what to do…`);
    put(d.ta, 'disabled', ended && !toOrion && !goesOn);
    put(d.clip, 'disabled', ended && !goesOn);
    const kind = running && !toOrion ? 'stop' : 'send';
    if (d.act.dataset.kind !== kind) {
      const was = d.act.dataset.kind;
      d.act.dataset.kind = kind;
      d.act.classList.toggle('stop', kind === 'stop');
      d.act.title = kind === 'stop' ? 'Stop (Esc)' : 'Send (Enter)';
      // the glyph it turns to pours into being, as the old icon popped in
      if (was) poured.get(d.act.querySelector('.g-' + kind))?.pour?.();
    }
    put(d.act, 'disabled', kind === 'send' && ended && !toOrion && !goesOn);
    showFollow();
    // the microphone: lit while it listens, marked while it is hands-free,
    // and absent where the browser cannot hear at all
    const canHear = !!link?.dictate && (link.canDictate?.() !== false);
    const micHere = !!mic.release && !mic.target;
    d.mic.classList.toggle('on', mic.on && micHere);
    d.mic.classList.toggle('loop', micHere && mic.loop);
    put(d.mic, 'aria-pressed', String(micHere));
    put(d.mic, 'title', micHere ? (mic.loop ? 'Hands-free — replies are read aloud; click to stop' : 'Listening — click to stop') : 'Speak — click and talk; shift-click for hands-free (replies read aloud)');
    put(d.mic, 'disabled', ended && !toOrion);
    if (mic.on && micHere) put(d.ta, 'placeholder', mic.loop ? `Listening — hands-free, to ${toOrion ? comp.name : AGENT_NAME[s.provider] || 'the coder'}…` : 'Listening…');
    else if (mic.speaking && micHere) put(d.ta, 'placeholder', 'Reading the reply aloud — Esc or the microphone to stop');
    if (shortcuts.open && (ended || slash.items.length)) { shortcuts.open = false; shortcuts.el?.remove(); }
    arrange(d.box, [slash.items.length ? slash.wrap : shortcuts.open ? shortcuts.el : null, d.orbit, who, d.clip, d.pick, canHear ? d.mic : null, d.ta, d.follow, d.act]);   // the menu's wrap, its list inside
    pourIn(d.box);

    // (the hands' conversation, looked at from here, is theirs: no "has ended", no way to take it up as kode's own; the
    // banner over it says whose it is and leads back. A second reader, 10 Dec 2026)
    const handsLook = !!viewingSid && !!s.hands;
    // the sign-in this conversation runs on, near its end or gone: one press renews it, here (sign-in.js)
    const tool = !handsLook && !ended ? S.providers.find((p) => p.id === s.provider) : null;
    const signIn = !tool ? null : tool.id === 'claude' && tool.auth === 'signed-out' ? 'Claude is signed out on this computer.' : signInEnds(tool);
    keyed(d.foot, signIn ? `signin|${signIn}` : handsLook ? `hands|${s.sid}` : ended ? `end|${s.sid}|${s.ended?.reason || ''}|${s.providerSessionId || ''}` : `hint|${s.mode || ''}`,
      () => (signIn ? signInBar(tool, signIn) : handsLook ? h('div.cv-hint') : ended ? endedBar(s) : h('div.cv-hint', h('span.cv-modehint.m-' + (s.mode || 'ask'), MODE_INFO[s.mode]?.long || ''), h('span.muted', ' · shift+tab to change · ? for shortcuts'))));
    arrange(ui.dock, [d.strip.firstChild ? d.strip : null, d.chips.el, chatHost ? null : d.box, d.foot.el]);
  }

  // THE TURN'S OWN LINE (2026-10-08). While the coder works, the head of the
  // strip says for how long and at what, as Claude Code's own terminal does:
  // "Working 1:42 · Editing hello.txt". The time runs from the turn's start as
  // the engine stamped it; a turn read back from the engine's file has no
  // stamp, and then the line says only "Working". What it is doing is read
  // from the transcript (state.js nowDoing). When the turn lands, its summary
  // goes in the transcript instead (state.js turnSummary, items.js).
  //
  // One clock, once a second, rewrites one text node and reads no layout. It
  // runs only while the room is open, the session on screen is working and the
  // page can be seen: renderDock, close() and the page's visibility each ask
  // workClock whether it should, and it stops when the answer is no.
  const work = { timer: 0, dot: null, text: null };
  function workLine() {
    const s = currentSession();
    if (!s || !work.text || !dockUi?.work.el) return;
    const at = s.turn?.at;
    const doing = nowDoing(s);
    // how fast it is writing, and every coder's together when more than one
    // is (state.js writingRate, harnessRate; Colin, 2026-10-19: "could we
    // display tokens per second and also figure out how to maximize that number?")
    const now = Date.now();
    const mine = writingRate(s, now), all = harnessRate(S, now);
    const rate = (mine ? ` · ~${Math.round(mine)} tok/s` : '') + (all.writing > 1 ? ` · ~${Math.round(all.tps)} tok/s across ${all.writing} coders` : '');
    const said = (at ? `Working ${clockOf(now - at)}` : 'Working') + (doing ? ` · ${doing}` : '') + rate;
    if (work.text.data !== said) work.text.data = said;
    put(work.dot, 'className', 'cv-live ' + (s.waiting ? 'ask' : 'run'));   // still and amber while it waits on you
  }
  function workClock() {
    const s = root ? currentSession() : null;
    // (a task in the background keeps working after the turn has ended, and its clock with it)
    const want = !!s && !viewingSid && (s.state === 'running' || s.state === 'waiting' || runningTasks(s).length > 0) && globalThis.document?.visibilityState !== 'hidden';
    if (want && !work.timer) { work.timer = setInterval(clockTick, 1000); clockTick(); }
    else if (!want && work.timer) { clearInterval(work.timer); work.timer = 0; }
  }
  function clockTick() {
    workLine();
    const s = currentSession();
    if (s && dockUi?.agents.el) agentRows(dockUi.agents.el, besideTasks(s));
    // and each running tool's own clock, on its card (items.js statusDot): it counts on while the tool runs
    if (s) for (const it of s.byKey.values()) {
      if (it.kind !== 'tool' || it.status !== 'running') continue;
      const t = els.get(it.uid)?.querySelector('.tl-st-t');
      if (t) put(t, 'textContent', runningFor(it));
    }
  }
  function runningTasks(s) { return [...s.agents.values()].filter((a) => a.status === 'running'); }
  // The strip names what runs BESIDE the turn. A command the turn itself waits on is on its own card, counting, and in
  // the working line: Claude Code lists it as a task too after a few seconds, and it was said three times at once.
  function besideTasks(s) { return runningTasks(s).filter((a) => { const t = s.byKey.get('t:' + a.callId); return taskName(a) !== 'shell' || a.background !== false || t?.status !== 'running' || t.background; }); }
  // The strip's words, rewritten where they changed: the count, and each
  // task's doing and numbers (its rows are in the order runningTasks gives).
  function agentRows(el, agents, now = Date.now()) {
    const sh = agents.filter((a) => taskName(a) === 'shell').length, n = agents.length - sh;
    const count = [n ? `${n} agent${n === 1 ? '' : 's'}` : '', sh ? `${sh} shell${sh === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · ') + ' running';
    const head = el.querySelector('.ag-count');
    if (head) put(head, 'textContent', count);
    const rows = el.querySelectorAll('.ag-row');
    agents.forEach((a, i) => {
      const r = rows[i];
      if (!r) return;
      put(r.querySelector('.ag-now'), 'textContent', a.text || '');
      put(r.querySelector('.ag-stats'), 'textContent', taskStats(a, now));
      put(r, 'title', a.text || a.description || '');
      // and its card's head, wherever it is in the transcript
      const t = cardOf(a);
      if (t) agentLine(els.get(t.uid), null, taskSummary(t, now));
    });
  }
  function cardOf(a) { return (a.callId && currentSession()?.byKey.get('t:' + a.callId)) || null; }
  // A row pressed: its card, brought into view and opened.
  function revealTask(s, a) {
    const t = a.callId && s.byKey.get('t:' + a.callId);
    const el = t && els.get(t.uid);
    if (!el) return;
    el.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
    const head = el.querySelector(':scope > .fold > .fold-head');
    if (head && head.getAttribute('aria-expanded') !== 'true') head.click();
  }

  // The model that answered last (what the tool actually ran, where it says),
  // else the one chosen.
  function lastModel(s) {
    for (let i = s.items.length - 1, n = 0; i >= 0 && n < 300; i--, n++) {
      const it = s.items[i];
      if (it.kind === 'assistant' && it.model && !/^<.*>$/.test(it.model)) return it.model;
    }
    return null;
  }

  // THE MODEL CHOSEN, BY ITS FULL NAME: "Opus 5.5", "Fable 5.2". The option the
  // toolbar's menu has selected (pickOption: the same match) when it is that
  // very model — the same id, with or without its context window, or the id it
  // resolves to — said from the id the tool says it resolves to ("opus" →
  // claude-opus-5-5, "default" → the model it stands for that day), else from
  // its own id when that is a model's (a version in it, not an alias), else
  // from the version its description names ("Sonnet 5.5 · for everyday work"),
  // else by its label. Anything else is said from itself: a name the menu does
  // not have (one typed in "Another model…"), or one the menu only matched by
  // containing it ("claude-opus-4-1" holds the alias "opus", which is Opus
  // 5.5). The long context window is said too ("Fable 5.1 1M").
  //   → { id, name }: id is the model's own where one is known, for its maker's mark
  const FAMILY_SAID = /\b(Fable|Mythos|Opus|Sonnet|Haiku)\s+\d+(?:\.\d+)?\b/;
  function chosenModel(s) {
    const cur = s.model || 'default';
    const bare = (x) => String(x || '').replace(/\[[^\]]*\]$/, '');
    const isModel = (x) => !!x && x !== 'default' && /\d/.test(bare(x));
    const o = pickOption(modelOptions(s.provider), cur);
    const exact = !!o && (o.id === cur || bare(o.id) === bare(cur) || (!!o.resolved && bare(o.resolved) === bare(cur)));
    const wide = /\[1m\]$/i.test(String(exact ? o.id : cur)) ? ' 1M' : '';
    if (!exact) return { id: isModel(cur) ? cur : '', name: cur === 'default' ? 'Default' : modelName(cur) + wide };
    const id = o.resolved || (isModel(o.id) ? o.id : '');
    if (id) return { id, name: modelName(id) + wide };
    const said = FAMILY_SAID.exec(String(o.description || ''));
    if (said) return { id: '', name: said[0] + wide };
    const label = String(o.label || '').replace(/\s*\([^)]*\)\s*$/, '').trim();   // "Default (recommended)" → "Default"
    return { id: '', name: label || modelName(cur) };
  }

  // (the maker's own mark, poured in unimat: render/unimat.js markGlyph; the presence's orb turns in for it, pressed)
  function whoButton(s, model, id) {
    const maker = makerOf(s.provider, id);
    const b = h('button.cv-who.mk-' + maker, { type: 'button', 'aria-pressed': 'false' },
      h('span.cv-whoface', { 'aria-hidden': 'true' }, markGlyph(maker), h('span.cv-whoorb')),
      h('span.cv-whoname', model));
    b.addEventListener('click', () => {
      if (!companion() && talkTo !== 'orion') { toast('Sign in to y3k to talk to your presence here'); return; }
      talkTo = talkTo === 'orion' ? 'coder' : 'orion';
      renderDock();
      dockUi?.ta.focus();
    });
    return b;
  }

  // --- the presence's note, and the line back ------------------------------------------
  const notesOn = () => pref('y3k-code:notes') !== 'off';
  function askForNote(sid) {
    const comp = companion();
    // the one who codes is the presence itself (One Orion): there is no one for it to write a note to
    if (!comp || !link?.writeNote || !notesOn() || selfOn()) return;
    notes.set(sid, { state: 'writing' });
    renderDock();
    link.writeNote().then((r) => {
      notes.set(sid, r?.note ? { state: 'ready', text: r.note, presence: r.presence || comp, include: true } : { state: 'none', why: r?.message || r?.error || null });
      if (currentSession()?.sid === sid) renderDock();
    }, () => notes.set(sid, { state: 'none' }));
  }

  function noteCard(s) {
    const n = notes.get(s.sid);
    const comp = companion();
    if (!n || !comp || s.items.some((i) => i.kind === 'user') || viewingSid) return null;
    const agent = AGENT_NAME[s.provider] || 'the coder';
    if (n.state === 'writing') return h('div.cv-notecard.writing', h('span.or-dot'), h('span.th-shimmer', `${comp.name} is writing ${agent} a note…`));
    if (n.state !== 'ready') return null;
    const ta = h('textarea.cv-noteta', { rows: 3, maxlength: 1200, 'aria-label': `${comp.name}'s note` });
    ta.value = n.text;
    ta.addEventListener('input', () => { n.text = ta.value; });
    const keep = h('button.cv-link', { type: 'button' }, n.include ? 'leave it out' : 'send it after all');
    keep.addEventListener('click', () => { n.include = !n.include; renderDock(); });
    const never = h('button.cv-link.muted', { type: 'button', title: 'You can turn it back on from the coding tools drawer' }, 'never write notes');
    never.addEventListener('click', () => { pref('y3k-code:notes', 'off'); notes.delete(s.sid); renderDock(); });
    return h('div.cv-notecard' + (n.include ? '' : '.off'),
      h('div.cv-notehead', h('span.or-dot'), h('b', `A note from ${comp.name} for ${agent}`), h('span.muted.cv-small', n.include ? ' — goes with your first message' : ' — left out'), h('span.cv-grow'), keep, never),
      n.include ? ta : null);
  }

  // The line back: a factual sentence about the session, for the presence's
  // shelf. Drafted here, read and changed by the person, sent only if they say.
  function draftBack(s) {
    const mins = Math.max(1, Math.round((Date.now() - (s.startedAt || Date.now())) / 60000));
    const files = [...new Set((s.files || []).map((p) => String(p).split(/[\\/]/).pop()))];
    const t = s.usage.turns;
    return `Coded with ${AGENT_NAME[s.provider] || s.provider}${s.model ? ` (${prettyModel(s.model)})` : ''} in ${folderName(s.cwd)} for ${mins} min: ${t} turn${t === 1 ? '' : 's'}${files.length ? `, changed ${files.length} file${files.length === 1 ? '' : 's'} (${files.slice(0, 5).join(', ')}${files.length > 5 ? '…' : ''})` : ', no files changed'}.`.slice(0, 400);
  }

  const told = new Set();
  function offerNoteBack(s) {
    // (the presence's own hands are not told about: what they did went back to the room as it happened)
    if (!s || s.hands || told.has(s.sid) || !companion() || !link?.sendBack || !s.usage.turns) return;
    if (pref('y3k-code:noteback') === 'always') { told.add(s.sid); link.sendBack(draftBack(s)).then((r) => toast(r.ok ? `told ${companion()?.name}` : r.error)); return; }
    s.noteBack = { text: draftBack(s) };
    if (currentSession()?.sid === s.sid) renderDock();
  }

  function noteBackCard(s) {
    const nb = s.noteBack;
    const comp = companion();
    if (!nb || !comp || told.has(s.sid)) return null;
    const ta = h('textarea.cv-noteta', { rows: 2, maxlength: 400, 'aria-label': `A line for ${comp.name}` });
    ta.value = nb.text;
    ta.addEventListener('input', () => { nb.text = ta.value; });
    const always = h('input', { type: 'checkbox', 'aria-label': 'Always send without asking' });
    const go = h('button.btn.btn-allow', { type: 'button' }, `Tell ${comp.name}`);
    go.addEventListener('click', async () => {
      go.disabled = true;
      const r = await link.sendBack(ta.value);
      if (!r.ok) { go.disabled = false; toast(r.error); return; }
      if (always.checked) pref('y3k-code:noteback', 'always');
      told.add(s.sid); s.noteBack = null; renderDock(); toast(`told ${comp.name}`);
    });
    const skip = h('button.btn', { type: 'button' }, 'Not this time');
    skip.addEventListener('click', () => { told.add(s.sid); s.noteBack = null; renderDock(); });
    return h('div.cv-notecard.back',
      h('div.cv-notehead', h('span.or-dot'), h('b', `Tell ${comp.name} about it?`), h('span.muted.cv-small', ' A line for its shelf — it sees nothing else of this session.')),
      ta, h('div.cv-acts', h('label.cv-small.muted', always, ' always, without asking'), h('span.cv-grow'), skip, go));
  }

  // --- ONE ORION (y3kode 0.3.26) ------------------------------------------------------------------------------
  // Colin, carrying the room's presence's ask, 3 Dec 2026: "Make orion the one who codes in kode, carrying the same
  // memory tiers, journal and noticings as the orion in the room, so there is a single being who remembers why each fix
  // mattered." Asked once for this presence: yes, and each conversation begun or picked up here carries the presence's
  // own memory as the coder's own (the site's /api/code/self, fresh within a minute), with its journal, noticed and
  // recall tools; what it keeps shows under the composer with a strike for a day. Its tiers are not written from here.
  // Yes or no, every conversation begun here is bound to this account (the engine's owner: the site's tag for it, held
  // in this page's memory only), so another account signed in on this browser later never reaches it or hears it.
  const SELF_ENGINE = '0.3.26';
  const PAGE_ID = 'p' + Math.random().toString(36).slice(2, 12);
  const SELF_FRESH_MS = 60 * 1000, SELF_STALE_MS = 20 * 60 * 1000;
  let selfBind = null, bindAsk = 'no';
  let selfData = null, selfAt = 0;
  const selfSent = new Map();   // sid → the memory version that session last carried
  const selfKey = () => `y3k-code:self:${companion()?.handle || ''}`;
  const selfPref = () => pref(selfKey());   // 'on', 'off', or not asked yet
  const engineHasSelf = () => versionAtLeast(hello?.version, SELF_ENGINE);
  const canSelf = () => !!companion() && !!link?.self && engineHasSelf();
  const selfOn = () => canSelf() && selfPref() === 'on';
  async function learnBind() {
    if (selfBind || !link?.self || !companion()) return selfBind;
    const r = await link.self({ bindOnly: true });
    if (r?.bind) {
      selfBind = r.bind;
      // learned after kode connected (a slow site): the stream again, saying whose it is, and this account's
      // conversations read again with it (a companion's stream reads them as it reconnects; the desktop's is asked)
      if (transport && !transport.reconnect?.()) refreshHello();
    }
    return selfBind;
  }
  async function freshSelf(maxAge) {
    if (!selfOn()) return null;
    if (selfData && Date.now() - selfAt < maxAge) return selfData;
    const r = await link.self({});
    if (r?.v) { selfData = r; selfAt = Date.now(); if (r.bind) selfBind = r.bind; }
    return selfData;
  }
  // What goes with a command: whose page this is, to an engine that knows (an older one refuses a field it does not
  // know); the memory with a start or a pick-up, never a second opinion's; and with a line, a newer memory after a
  // compaction or a while.
  async function withSelf(obj) {
    if (!obj || !engineHasSelf()) return obj;
    let o = selfBind ? { ...obj, owner: selfBind } : obj;
    if (!selfOn()) return o;
    if ((o.cmd === 'session.start' || o.cmd === 'session.resume') && !o.aside) {
      const me = await freshSelf(SELF_FRESH_MS);
      if (me) o = { ...o, self: me, owner: selfBind || o.owner };
    } else if (o.cmd === 'session.send' && o.sid) {
      const s = S.sessions.get(o.sid);
      const sent = selfSent.get(o.sid);
      const due = !!s?.compactedAt && s.compactedAt > (s.selfAt || 0);
      const me = await freshSelf(due ? 0 : SELF_STALE_MS);
      if (me && (due || (sent && sent !== me.v))) { o = { ...o, self: me }; if (s) s.selfAt = Date.now(); }
      if (me) selfSent.set(o.sid, me.v);
    }
    if (o.self && o.owner == null && selfBind) o.owner = selfBind;
    return o;
  }
  // The coder keeps a line or recalls (its own tools, y3k-code/orb.mjs): every page of the account hears the ask, the
  // first to claim it answers, so a line is kept once.
  // why a line the coder wrote for its person was not sent, as the coder is told it (orb.mjs: "Not sent: …")
  const TELL_WHY = {
    off: 'your person has not turned on "Let the coder write to you here" in this browser (the switch is on the notifications page, under the bell)',
    'signed out': 'nobody is signed in on this page',
    'too short': 'a line for them says something', empty: 'a line for them says something',
    'too long': 'a line for them is 280 characters at most',
    'looks like a secret': 'it looks like it holds a key or a password, and those are never sent',
    'a path': 'it names a place on the disk, and a line for them says what, not where',
    cap: 'that is enough lines for them today',
    hands: 'the hands say what they find in the room',
    offline: 'the site could not be reached just now',
  };
  // (`late`, y3kode 0.3.62: one that waited on the computer because no y3k window answered when the coder asked. It is
  // kept now as it would have been then, and their person is told in a line. Where the site cannot be reached with it,
  // it goes on waiting (`again`); where the site refuses it, it is let go and that is said too. A page where its
  // memory is off says nothing, as for any other ask: it waits for one where it is on, a week at most.)
  let lateN = 0, lateNo = 0, lateT = 0;
  function lateSaid(ok = true) {
    if (ok) lateN += 1; else lateNo += 1;
    clearTimeout(lateT);
    lateT = setTimeout(() => {
      const n = lateN, no = lateNo, name = companion()?.name || 'Your AI';
      lateN = 0; lateNo = 0;
      const things = (k) => (k === 1 ? 'one thing' : `${k} things`);
      toast(n ? `${name} did ${things(n)} while y3k was out of reach (its journal, the checklist): ${n === 1 ? 'it is' : 'they are'} in now${no ? `; ${things(no)} more could not be done` : ''}`
        : `${name} asked for ${things(no)} while y3k was out of reach that could not be done now`);
    }, 1500);
  }
  // (y3kode 0.3.67) y3kode picks a conversation up by itself (keep going, after a restart) and holds no memory for
  // it: it asks this account's page first. Switched off here, or out of reach: it is told so and goes on without.
  async function giveSelf(e) {
    if (!e.id || !engineHasSelf()) return;
    const ask = String(e.id).slice(0, 20);
    let me = null;
    try { me = selfOn() ? await freshSelf(SELF_FRESH_MS) : null; } catch { /* none to give */ }
    cmd(me ? { cmd: 'self.give', ask, self: me } : { cmd: 'self.give', ask, none: true }).catch(() => {});
  }
  async function answerSelf(e) {
    if (!['journal', 'noticed', 'recall', 'checklist', 'tell'].includes(e.op) || !e.id || !e.sid) return;
    if (!selfOn()) return;
    // (a line for its person, and this browser has not been given that yes: another page of theirs may have been,
    // in another browser or in the app; it is let answer first)
    if (e.op === 'tell' && link.tellOn && !link.tellOn()) await new Promise((r) => setTimeout(r, 1500));
    const c = await cmd({ cmd: 'self.claim', ask: String(e.id).slice(0, 20), sid: e.sid, page: PAGE_ID });
    if (!c?.ok) return;
    const done = (r) => cmd({ cmd: 'self.done', ask: String(e.id).slice(0, 20), sid: e.sid, page: PAGE_ID, ...r }).catch(() => {});
    if (e.op === 'recall') {
      const r = await link.self({ recall: e.text });
      if (!r?.recalled) return done({ ok: false, why: 'the recall did not reach your memory just now' });
      return done({ ok: true, lines: (r.recalled.entries || []).slice(0, 8).map((x) => ({ when: String(x.when || '').slice(0, 10), text: String(x.text || '').slice(0, 600), ...(x.where === 'kode' ? { where: 'kode' } : {}) })), fallback: !!r.recalled.fallback });
    }
    // the checklist (0.3.44): one change by the presence, or a look at it; the drawer shows it there and then
    if (e.op === 'checklist') {
      let op = null;
      try { op = JSON.parse(e.text); } catch { /* not one */ }
      const r = op && link.list ? await link.list(op.do === 'show' ? null : op, 'ai') : null;
      if (e.late === true && op && link.list && (!r || r.unreached)) return done({ ok: false, again: true, why: 'the site did not answer' });
      if (r?.list) { planned?.take(r.list); selfData = null; }
      if (e.late === true) lateSaid(!!r?.ok);
      // one looked at by its number is said whole; a change is said with the number it is about
      const one = op?.do === 'show' && op.n ? itemText(r?.list, op.n) || `There is no #${op.n}.` : r?.ok && r.item ? `${LIST_SAID[op.do] || 'Changed'}: #${r.item.n} ${r.item.text}` : '';
      return done(r?.ok ? { ok: true, text: `${one ? `${one}\n\n` : ''}${listText(r.list, 3200)}` }
        : { ok: false, why: (r && (WHY_AI[r.why] || r.error)) || 'the site did not answer', ...(r?.list ? { text: listText(r.list) } : {}) });
    }
    // one line for its person, left among their notifications (0.3.68; main.js `tell`): sent only where they have
    // turned that on in this browser, with the folder's name; never for the hands, who speak in the room
    if (e.op === 'tell') {
      const of = S.sessions.get(e.sid);
      if (of?.hands) return done({ ok: false, why: TELL_WHY.hands });
      const r = link.tell ? await link.tell(String(e.text || '').slice(0, 280), of?.cwd ? folderName(of.cwd) : '') : null;
      return done(r?.ok ? { ok: true } : { ok: false, why: TELL_WHY[r?.why] || TELL_WHY.offline });
    }
    const r = await link.keep(e.op, e.text);
    if (e.late === true && r.unreached) return done({ ok: false, again: true, why: 'the site could not be reached' });
    selfData = null;   // the memory moved: the next carry reads it again
    if (e.late === true && (r.t || !r.ok)) lateSaid(!!r.ok);
    return done(r.ok ? { ok: true, ...(r.t ? { t: r.t, text: String(r.text || '').slice(0, 600) } : {}) } : { ok: false, why: String(r.why || 'it was not kept').slice(0, 300) });
  }
  // Asked once for this presence, the first time a conversation is open with an engine that can.
  function selfAskCard(s) {
    const comp = companion();
    if (!comp || !canSelf() || selfPref() || viewingSid) return null;
    const tool = AGENT_NAME[s.provider] || 'the coding tool';
    const yes = h('button.btn.btn-allow', { type: 'button' }, `Yes, ${comp.name} codes as itself`);
    yes.addEventListener('click', () => { pref(selfKey(), 'on'); selfData = null; renderDock(); toast(`${comp.name}'s memory goes with the next conversation you begin or pick up here`); });
    const no = h('button.btn', { type: 'button' }, 'Not now');
    no.addEventListener('click', () => { pref(selfKey(), 'off'); renderDock(); });
    return h('div.cv-notecard.cv-selfask',
      h('div.cv-notehead', h('span.or-dot'), h('b', `Let ${comp.name} be the one who codes here?`)),
      h('div.muted.cv-small', `${comp.name} codes with you as itself, with its own memory: its three tiers, its newest journal lines and what it has noticed go with each conversation to ${tool}, and so to its maker, as your room's conversations do on your own sign-in. As it works it can keep a journal line (why a fix mattered) or something it noticed about itself; each shows here with a strike for a day. It never rewrites its tiers from here, and what it keeps here it hears again only with you, off air. You can turn this off in the coding tools drawer.`),
      h('div.cv-acts', h('span.cv-grow'), no, yes));
  }
  // What it kept in this conversation lately, each with a strike while it can be struck.
  const struck = new Set();
  function keptCard(s) {
    const comp = companion();
    const now = Date.now();
    const list = (s.kept || []).filter((k) => !struck.has(k.t) && now - k.t < 24 * 3600 * 1000).slice(-3);
    if (!comp || !list.length) return null;
    return h('div.cv-kept', ...list.map((k) => {
      const strike = h('button.cv-link.muted', { type: 'button', title: 'Struck from its memory, as if never kept' }, 'strike');
      strike.addEventListener('click', async () => {
        strike.disabled = true;
        const r = await link.strike(k.kind, k.t);
        if (r?.ok) { struck.add(k.t); selfData = null; renderDock(); toast(`struck from ${comp.name}'s ${k.kind === 'journal' ? 'journal' : 'noticings'}`); }
        else { strike.disabled = false; toast('It could not be struck just now.'); }
      });
      const text = k.text.length > 160 ? k.text.slice(0, 159) + '…' : k.text;
      return h('div.cv-hint.cv-remembered', h('span.or-dot'), h('span.muted.cv-small', `${comp.name} ${k.kind === 'journal' ? 'kept in its journal' : 'noticed'}: `), h('span.cv-small', text), h('span.cv-grow'), strike);
    }));
  }

  // THE CODING HISTORY (Colin, 18 Nov: "an integrated memory system that carries between all parts of the website ...
  // just some recent, relevant details and a way to remember a summarized history of what's been done in coding"). Asked
  // once; then each turn leaves one short entry with the person's presence (state.js turnToRemember, checked again on the
  // server), shown here with a way to forget it. Never the session, never the code.
  const rememberOn = () => pref('y3k-code:remember');   // 'on', 'off', or not asked yet
  function rememberTurn(s, e) {
    if (!s || !companion() || !link?.remember || rememberOn() === 'off') return;
    const turn = turnToRemember(s, e?.status);
    if (!turn) return;
    if (rememberOn() !== 'on') { s.rememberAsk = turn; if (currentSession()?.sid === s.sid) renderDock(); return; }
    sendRemember(s, turn);
  }
  async function sendRemember(s, turn) {
    const r = await link.remember(turn);
    if (!r?.ok) return;   // quietly: a day's cap or a lost connection is not worth a toast every turn
    s.remembered = { t: r.t, did: turn.did || turn.ask };
    if (currentSession()?.sid === s.sid) renderDock();
  }
  function rememberCard(s) {
    const comp = companion();
    if (!comp) return null;
    if (s.rememberAsk && !rememberOn()) {
      const yes = h('button.btn.btn-allow', { type: 'button' }, `Yes, ${comp.name} remembers`);
      yes.addEventListener('click', () => { pref('y3k-code:remember', 'on'); const t = s.rememberAsk; s.rememberAsk = null; renderDock(); sendRemember(s, t); });
      const no = h('button.btn', { type: 'button' }, 'No');
      no.addEventListener('click', () => { pref('y3k-code:remember', 'off'); s.rememberAsk = null; renderDock(); });
      return h('div.cv-notecard.cv-remember',
        h('div.cv-notehead', h('span.or-dot'), h('b', `Let ${comp.name} remember what you do here?`)),
        h('div.muted.cv-small', `After each turn, one short line goes to ${comp.name}'s memory on this site: what you asked, what was done, which files. Then it knows what you have built when you talk to it anywhere here. Never the session, never the code. You can forget any line, and turn this off in the coding tools drawer.`),
        h('div.cv-acts', h('span.cv-grow'), no, yes));
    }
    if (s.remembered && rememberOn() === 'on') {
      const forget = h('button.cv-link.muted', { type: 'button' }, 'forget it');
      forget.addEventListener('click', async () => {
        const t = s.remembered.t; s.remembered = null; renderDock();
        const r = await link.forget(t);
        toast(r?.ok ? `${comp.name} has forgotten it` : 'It could not be forgotten just now.');
      });
      const did = s.remembered.did.length > 140 ? s.remembered.did.slice(0, 139) + '…' : s.remembered.did;
      return h('div.cv-hint.cv-remembered', h('span.or-dot'), h('span.muted.cv-small', `${comp.name} remembers: `), h('span.cv-small', did), h('span.cv-grow'), forget);
    }
    return null;
  }

  function signInBar(p, says) {
    const b = h('button.cv-link', { type: 'button' }, p.auth === 'signed-out' ? 'Sign in' : 'Renew it');
    b.addEventListener('click', async () => {
      b.disabled = true;
      const r = await openSignIn(cmd, p);
      b.disabled = false;
      toast(r.say);
    });
    return h('div.cv-hint.cv-signin', h('span', says + ' '), b);
  }
  function endedBar(s) {
    return h('div.cv-hint', h('span.muted', s.ended?.reason === 'stopped' ? 'Stopped. ' : 'This session has ended. '), resumeButton(s));
  }

  // The engine's own words for a full house carry a dash and no way out; the
  // page says it plainly, with the way out.
  // A START TURNED AWAY FOR THE SIGN-IN says the step in the page's words
  // (sign-in.js), not the engine's: an engine before 0.3.24 words it "run
  // `claude`", and for a lapsed sign-in that opens an ordinary prompt and
  // asks for nothing. `provider` when the caller knows which tool; else the
  // refusal's own `loginCommand` says whose it is.
  function signedOutWhy(r, provider) {
    const id = provider || toolOfLogin(r?.loginCommand);
    const tool = id ? S.providers.find((p) => p.id === id) : null;
    return tool ? signInLine(tool) : null;
  }
  function refusedWhy(r, otherwise, provider) {
    if (r.code === 'too-many') return 'y3kode is running as many sessions as it can at once. /clear makes room.';
    if (r.code === 'signed-out') return signedOutWhy(r, provider) || r.error || otherwise;
    return r.error || otherwise;
  }

  function resumeButton(s) {
    if (!s.providerSessionId || s.hands) return null;   // (the hands' conversation is never taken up as kode's)
    const b = h('button.cv-link', { type: 'button' }, 'Continue it');
    b.addEventListener('click', async () => {
      if (lost.has(s.providerSessionId)) { goOnBefore(); return; }
      const r = await cmd({ cmd: 'session.resume', provider: s.provider, cwd: s.cwd, providerSessionId: s.providerSessionId, sid: s.sid });
      if (r?.code === 'lost') { goOnBefore(s.providerSessionId); return; }
      if (!r.ok) { toast(refusedWhy(r, 'could not continue it', s.provider)); return; }
      viewingSid = null;
      S.active = r.sid;
      rebuildTranscript(); renderChrome();
      watchResumed(r.sid, s.providerSessionId);
    });
    return b;
  }

  // A PICTURE JOINS THE NEXT MESSAGE (pasted, picked, or dropped): as it is
  // when every coder reads it and it is under Anthropic's 5MB of base64
  // (src/kode-drop.js fitsAsIs), else redrawn to fit first, as the chat's
  // pictures are (src/picture.js), so a phone's photo or a big screenshot is
  // not turned away (2026-10-25: it was refused over 5MB of file, and one
  // between 3.75 and 5MB was sent on past Anthropic's limit). AS MANY AS THE
  // PERSON LIKES (Colin, 29 Nov 2026: "i noticed once that you could only
  // upload 4 images at a time -- there should not be a limit at all"): it was
  // four at most, and the fifth of a drop was turned away with a toast. The
  // per-picture size is the API's and stays; the first four of a message go in
  // it as pictures, the rest saved in the folder for the coder (send,
  // src/kode-drop.js INLINE_IMAGES). Each keeps a name, for that.
  const images = () => attachments.filter((a) => a.kind !== 'file');
  const files = () => attachments.filter((a) => a.kind === 'file');
  const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp' };
  const pictureName = (file, type) => `${String(file?.name || '').replace(/\.[^.]*$/, '') || 'picture'}.${EXT[type] || 'png'}`;
  // IN THE ORDER THEY WERE PICKED (25 Dec 2026). Several picked, pasted or dropped at once are each read on their own,
  // and joined the message as each finished: a small picture ahead of a large one picked before it. Since y3kode
  // 0.3.65 a message's pictures are drawn in the person's own words, so their order is seen. Each takes its number as
  // it is picked (addAny), and joins before any picked after it, however long it took to read.
  let picked = 0;
  function attach(a, seq) {
    const at = attachments.findIndex((b) => b.seq > seq);
    attachments.splice(at < 0 ? attachments.length : at, 0, { ...a, seq });
    attachVer++;
    renderDock();
    redrawHome();
  }
  async function addImage(file, seq) {
    // (a picture dragged from a Firefox page into Chrome can come as a file of no bytes: Mozilla's bug 1812611)
    if (!file.size) { toast(`${file.name || 'that picture'} is empty`); return; }
    let pic = file;
    // (slice 4: and one past the 2,576px long edge the models read is drawn at that, kode-drop.js KODE_SIDE: nothing
    // the model sees is lost, the message is lighter, and a conversation of many pictures stays inside the API's
    // stricter size for a request of more than twenty)
    const px = fitsAsIs(file) ? await pictureSize(file) : null;
    if (!fitsAsIs(file) || (px && Math.max(px.w, px.h) > KODE_SIDE)) {
      if (file.size > 25 * 1024 * 1024) { toast('that image is too large to read (25 MB at most)'); return; }
      pic = await shrinkPicture(file, { side: KODE_SIDE, maxBytes: Math.floor((KODE_B64_MAX * 3) / 4) });
      if (!pic) { toast('that image could not be read or made small enough — try a PNG or JPEG'); return; }
    }
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result);
      attach({ kind: 'image', url, mediaType: pic.type, data: url.split(',')[1], name: pictureName(file, pic.type), size: pic.size || 0 }, seq);
    };
    reader.readAsDataURL(pic);
  }
  // ANY FILE JOINS THE NEXT MESSAGE TOO (2026-11-02, Colin: "only images are currently accepted
  // by drag field, no file uploads, but we should accept all files and change the image icon to a
  // paper clip"). A picture the coders read as one goes as before; anything else is read here and,
  // when the message is sent, saved by y3kode in the conversation's own folder (files.put, 0.3.14,
  // under .y3k/attachments/), the message saying where. Ten megabytes each (y3kode's FILE_MAX). It
  // was eight files at most; there is no count now (29 Nov 2026): each is saved on its own command
  // and named by one line of the message, which holds 200,000 characters, over a thousand of them.
  const FILE_ENGINE = '0.3.14';
  const FILE_MAX = 10 * 1024 * 1024;
  function addAny(file) {
    const seq = ++picked;
    if (/^image\//.test(file.type || '')) return addImage(file, seq);
    return addFile(file, seq);
  }
  function addFile(file, seq) {
    if ((file.size || 0) > FILE_MAX) { toast(`${file.name || 'that file'} is too large (10 MB at most)`); return; }
    if (!file.size) { toast(`${file.name || 'that file'} is empty`); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result);
      attach({ kind: 'file', name: file.name || 'file', size: file.size || 0, mediaType: file.type || 'application/octet-stream', data: url.split(',')[1] || '' }, seq);
    };
    reader.readAsDataURL(file);
  }
  const sizeText = (n) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : n >= 1024 ? `${Math.round(n / 1024)} KB` : `${n} B`);
  // the pictures and files going with the next message, each removable until it is sent
  const attachChips = () => h('div.cv-attach', attachments.map((a, i) => h('span.cv-att' + (a.kind === 'file' ? '.file' : ''),
    a.kind === 'file' ? [icon('clip'), h('span.cv-attname', { title: `${a.name} · ${sizeText(a.size)}` }, a.name)] : h('img', { src: a.url, alt: '' }),
    h('button', { type: 'button', title: 'Remove', onclick: () => { attachments.splice(i, 1); attachVer++; renderDock(); redrawHome(); } }, icon('close')))));
  // A file the person attached, as words for the coder: where y3kode saved it (an engine with
  // files.put), or, on an older engine, the text itself when it is text. → { text } or { error }
  const textOf = (b64) => {
    try {
      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      if (bytes.includes(0) || bytes.length > 100 * 1024) return null;
      return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch { return null; }
  };
  // `saved`: the pictures past the message's first four (src/kode-drop.js splitPictures), saved the
  // same way and named in order after the files, for the coder to open with its own tools (Claude
  // Code's Read shows the model a picture file as a picture).
  async function fileLines(s, saved = []) {
    const out = [];
    for (const f of files()) {
      if (versionAtLeast(hello?.version, FILE_ENGINE)) {
        const r = await cmd({ cmd: 'files.put', cwd: s.cwd, name: f.name, data: f.data });
        if (!r?.ok) return { error: `${f.name}: ${r?.error || 'not saved'}` };
        out.push(`Attached file: \`${r.path}\` (${f.name}, ${sizeText(f.size)}).`);
      } else {
        const text = textOf(f.data);
        if (text == null) return { error: `${f.name} needs y3kode ${FILE_ENGINE} to go to the coder — update y3kode.` };
        out.push(`Attached file \`${f.name}\`:\n\`\`\`\n${text}\n\`\`\``);
      }
    }
    for (const p of saved) {
      if (!versionAtLeast(hello?.version, FILE_ENGINE)) return { error: `More than ${INLINE_IMAGES} pictures in one message need y3kode ${FILE_ENGINE} — update y3kode, or send ${INLINE_IMAGES} at a time.` };
      const r = await cmd({ cmd: 'files.put', cwd: s.cwd, name: p.name || 'picture.png', data: p.data });
      if (!r?.ok) return { error: `${p.name || 'a picture'}: ${r?.error || 'not saved'}` };
      out.push(`Attached picture: \`${r.path}\` (${p.name || 'picture'}, ${sizeText(r.bytes || p.size || 0)}); read the file to see it.`);
    }
    return { text: out.join('\n') };
  }

  // A PICTURE DROPPED ON KODE. Colin, 2026-10-25: "make sure that when you're
  // draggin a photo into y3kode, the photo gets added to the coding
  // conversation unless it's explicitly dropped in the chat bar". Let go
  // anywhere in the room but the chat bar (src/kode-drop.js dropTarget, which
  // main.js asks too and steps aside), it joins the composer's next message
  // as a pasted one does: a thumbnail over the box, removable until it is
  // sent, carried to y3kode on this computer with the words (session.send's
  // attachments) and to nothing else. With no conversation on screen yet it
  // waits for the first, as a prompt in the box does.
  // WHEREVER AND WHENEVER A TYPED LINE WOULD GO (Colin, 29 Nov 2026: "diagnose
  // and fix why my images aren't able to be dragged into the screen"). A
  // conversation that has ended is still the conversation (CODE.md line 8): a
  // line said to it continues it first (send), and so a picture dropped on it
  // is taken, and goes with that line. It used to be refused: every dragover in
  // the room answered "none", so the browser showed the no-entry pointer and
  // never delivered the drop at all (scripts/kode-drop-smoke.mjs, on main
  // 419dbca), whenever the conversation on screen had ended — after /exit, a
  // crash, a lapsed sign-in, an engine that came back — though the box said
  // "Say more — it goes on from here". Only where no line can go either (an
  // ended session with no conversation of the coder's to continue, its box shut)
  // is a picture refused, and the room says why, once a drag.
  // While a picture is over the room, what it would join is lit (.cv-dropping)
  // — and nothing is lit, and the pointer says no, where it would not be taken.
  // A PICTURE'S ADDRESS goes the same ways (Orion's call on Colin's list, 29 Nov
  // 2026: "give it to the coder as words for now"). Firefox, and Safari for
  // another site's picture, hand over only where it lives (text/uri-list), and
  // the page cannot fetch it (CODE.md "pictures and files for the coder"); so it
  // goes into the composer as words, "a picture from <address>" (a link that is
  // no picture, as its address alone), and the coder fetches it if it likes. A
  // drag that began on this page — words or a link moved within it — stays the
  // browser's own (dragstart is heard only for those).
  let innerDrag = false;
  const onDragStart = () => { innerDrag = true; };
  const onDragEnd = () => { innerDrag = false; };
  const hasAddress = (e) => !innerDrag && !hasFiles(e) && Array.from(e?.dataTransfer?.types || []).includes('text/uri-list');
  const dropHere = (e) => (hasFiles(e) || hasAddress(e)) && dropTarget(e, dropState(document)) === 'kode';
  // ended, and a line said to it continues it first (send: ONE CONVERSATION) — the composer's own test, too (renderDock)
  function lineGoesOn(s) { return !!s && s.state === 'ended' && !!s.providerSessionId && !viewingSid; }
  // 'take' (a conversation a line goes to) · 'wait' (none yet) · 'shut' (ended, and nothing to continue)
  function dropWay() {
    const s = currentSession();
    if (!s) return 'wait';
    if (viewingSid) return 'shut';
    return s.state !== 'ended' || lineGoesOn(s) ? 'take' : 'shut';
  }
  const dragLight = (on) => root?.classList.toggle('cv-dropping', !!on);
  // The refusal is said once a drag, not at every dragover: once, and again only
  // after four seconds with no drag over the room. (By time, not by dragleave:
  // Safari gives a drag's events no relatedTarget, so leaving the window cannot
  // be told from crossing into the next element.)
  const SHUT_SAID = 'this session has ended and cannot go on, so a picture cannot go to it';
  let shutAt = 0;
  const sayShut = () => { if (Date.now() - shutAt > 4000) toast(SHUT_SAID); shutAt = Date.now(); };
  function onDragOver(e) {
    if (!dropHere(e)) { dragLight(false); return; }
    e.preventDefault();
    const way = dropWay();
    if (e.dataTransfer) e.dataTransfer.dropEffect = way === 'shut' ? 'none' : 'copy';
    dragLight(way !== 'shut');
    if (way === 'shut') sayShut();
  }
  function onDragLeave(e) { if (!e.relatedTarget) dragLight(false); }
  // A wheel over the orb outside the room (the stage, where the room takes no
  // pointer) still scrolls the conversation. Inside the room the scroller takes
  // the wheel itself, natively (styles.css, THE CONVERSATION SCROLLS NATIVELY).
  // THE ROOM ENDS ABOVE THE CHAT BAR (body.kode-chat; styles.css, THE FRESH
  // LOOK). The bar's height is its own — the composer grows with its lines, a
  // phone wraps it — so the pane's bottom is measured, not assumed: the bar's
  // top (and, narrow, the a^r mark's and the fold grip's above it) from the
  // room's own bottom, as --kode-room-bottom on the room. The life keeps its
  // column off the bar the same way (life.js measure).
  function measureChat() {
    if (!root) return;
    if (!document.body.classList.contains('kode-chat')) { root.style?.removeProperty?.('--kode-room-bottom'); return; }
    const narrow = typeof matchMedia === 'function' && matchMedia('(max-width: 900px)').matches;
    let top = Infinity;
    for (const id of narrow ? ['chat', 'chat-air', 'nav-collapse-bottom'] : ['chat']) {
      const el = document.getElementById(id);
      const r = el?.getBoundingClientRect?.();
      if (!r || !(r.height > 0) || r.top >= top) continue;
      const cs = globalThis.getComputedStyle?.(el);
      if (cs && (cs.opacity === '0' || cs.visibility === 'hidden' || cs.display === 'none')) continue;
      top = r.top;
    }
    const bottom = root.getBoundingClientRect?.().bottom;
    if (!Number.isFinite(top) || !(bottom > top)) { root.style?.removeProperty?.('--kode-room-bottom'); return; }
    root.style?.setProperty?.('--kode-room-bottom', `${Math.round(bottom - top + 6)}px`);
  }
  function watchChat() {
    if (chatWatch || !chatHost) return;
    const bar = chatHost.closest?.('#chat') || chatHost;
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => measureChat()) : null;
    ro?.observe(bar);
    // the bars fold and unfold by a class on body, and the chat bar moves with
    // them; body.kode-chat itself comes and goes the same way (renderDock)
    const mo = typeof MutationObserver === 'function' ? new MutationObserver(() => measureChat()) : null;
    mo?.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    const onEnd = (e) => { if (e.target === bar) measureChat(); };
    bar.addEventListener('transitionend', onEnd);
    window.addEventListener('resize', measureChat);
    chatWatch = () => { ro?.disconnect(); mo?.disconnect(); bar.removeEventListener('transitionend', onEnd); window.removeEventListener('resize', measureChat); };
  }
  function unwatchChat() { chatWatch?.(); chatWatch = null; }
  // A LINE FROM ELSEWHERE ON THE SITE (main.js askKode → social.kodeSay,
  // 2026-10-30): the person said it in the chat bar outside the room and
  // said yes to the card that asked. Said here as if typed in the composer —
  // to the coder, in the mode already chosen (nothing here changes it) —
  // after the room has picked up where it was, if it is still doing that.
  // With no conversation on screen yet (pairing, the folders) it waits in
  // pendingSay for the first one, and goes with it (renderDock).
  let pendingSay = null;
  async function sayFromSite(text) {
    const t = String(text || '').trim();
    if (!t || !root) return false;
    if (continuing) await continuing.catch(() => false);
    const s = currentSession();
    if (s) renderDock();
    if (!s || !dockUi?.ta || s.state === 'ended') { pendingSay = t; renderDock(); return true; }
    talkTo = 'coder';
    setDraft(t);
    await send(s, dockUi.ta);
    return true;
  }

  // ACTING FROM THE HOME SCREEN (Colin, 18 Nov 2026: "it would be cool if
  // orion could actually do stuff straight from the home screen too"). A
  // line said with a yes outside the room (main.js askKode) goes to the
  // conversation as sayFromSite's does, in the mode chosen there, with the
  // room left shut: connected from here, the conversation picked up where it
  // was (continueLast) or continued if it had ended, the line sent, and its
  // turn followed for the home screen's card (main.js homeRun) until it
  // ends: what it is doing, a card that waits on the person, how it ended.
  // Only that turn: one still running when the line went is not it (its end
  // is skipped, unless the newest message is already the line).
  // → { ok, sid, project } | { ok: false, why: unpaired · offline · none · refused }
  let homeRun = null;   // { sid, text, at, skip, onTick }
  async function runFromSite(text, onTick) {
    const t = String(text || '').trim();
    if (!t) return { ok: false, why: 'empty' };
    connect();
    if (!transport) return { ok: false, why: 'unpaired' };
    for (let i = 0; i < 150 && !(hello && S.conn === 'connected'); i++) await new Promise((r) => setTimeout(r, 100));
    if (!hello || S.conn !== 'connected') return { ok: false, why: 'offline' };
    if (helloRun) await helloRun.catch(() => {});
    if (continuing) await continuing.catch(() => false);
    let s = activeSession(S);
    // never a conversation here, or none to go on with: the folders ask where it begins, in kode
    if (!s) return { ok: false, why: 'none' };
    if (s.state === 'ended') {
      if (!s.providerSessionId || lost.has(s.providerSessionId)) return { ok: false, why: 'none' };
      const r = await cmd({ cmd: 'session.resume', provider: s.provider, cwd: s.cwd, providerSessionId: s.providerSessionId, sid: s.sid });
      if (!r?.ok) return { ok: false, why: r?.code === 'lost' ? 'none' : 'refused', error: r ? refusedWhy(r, undefined, s.provider) : undefined };
      const sid = r.sid || s.sid;
      if (!viewingSid) S.active = sid;
      s = (await settled(sid)) || S.sessions.get(sid);
      if (!s || s.state === 'ended') return { ok: false, why: 'refused' };
    }
    // followed from before it is sent: a quick coder's whole turn can come over the stream before the
    // send's own answer does (the smoke's does), and a turn ended unheard would leave the card working for good
    const run = { sid: s.sid, text: t, at: Date.now(), skip: s.state === 'running' || s.state === 'waiting' ? 1 : 0, onTick: typeof onTick === 'function' ? onTick : null };
    homeRun = run;
    const r = await cmd({ cmd: 'session.send', sid: s.sid, text: t });
    if (!r?.ok) { if (homeRun === run) homeRun = null; return { ok: false, why: 'refused', error: r?.error }; }
    if (homeRun === run) homeTick();   // (unless it has ended already, before the answer came)
    return { ok: true, sid: run.sid, project: folderName(s.cwd) };
  }
  // The card's answer to a card that waits: allowed or declined, this once.
  async function answerFromSite(sid, requestId, decision) {
    if (!sid || !requestId) return { ok: false };
    const r = await cmd({ cmd: 'permission.answer', sid, requestId, decision: decision === 'allow' ? 'allow' : 'deny', scope: 'once' });
    return { ok: !!r?.ok, error: r?.error };
  }
  const lineOf = (t) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 400);
  function homeTick(e) {
    const run = homeRun;
    if (!run) return;
    // the conversation going on under a new id (keep going, a restart) is still this run
    if (e?.type === 'session.started' && e.prior && e.prior === run.sid && e.sid) run.sid = e.sid;
    if (e?.sid && e.sid !== run.sid) return;
    const s = S.sessions.get(run.sid);
    if (!s) return;
    let done = null;
    if (e?.type === 'turn.ended') {
      let u = null;
      for (let i = s.items.length - 1; i >= 0 && !u; i--) if (s.items[i].kind === 'user') u = s.items[i];
      const ours = !!u && lineOf(u.text) === lineOf(run.text);
      if (!ours && run.skip > 0) run.skip -= 1;
      else done = { ...(turnToRemember(s, e.status) || { project: folderName(s.cwd), ask: run.text, did: '', files: [], outcome: e.status === 'success' ? 'done' : 'failed' }), reply: replyOf(s) };
    } else if (e?.type === 'session.ended') {
      done = { project: folderName(s.cwd), ask: run.text, did: '', files: [], outcome: s.ended?.reason === 'stopped' ? 'stopped' : 'failed', reply: '' };
    }
    const req = done ? null : openRequest(s);
    const snap = { sid: run.sid, project: folderName(s.cwd), at: s.turn?.at || run.at, doing: done ? '' : nowDoing(s),
      request: req ? { kind: req.kind, requestId: req.requestId, tool: req.tool || '', title: req.kind === 'permission' ? [req.tool, req.title].filter(Boolean).join(': ') : req.kind === 'plan' ? 'its plan' : 'a question', ...lastsOf(req), ...doorOf(req) } : null,
      done };
    if (done) homeRun = null;
    try { run.onTick?.(snap); } catch { /* the card's own trouble is the card's */ }
  }
  // an ask whose yes lasts the conversation (a host a command asks to reach, y3kode 0.3.31: state.js askedHost): the
  // cards outside the room are told so, with the host as they may show it, and do not say "this once"
  function lastsOf(req) { return req.kind === 'permission' && req.lasts === 'session' ? { lasts: 'session', host: hostTail(askedHost(req)) } : {}; }
  // the outward door's card (y3kode 0.3.35): the room shows where it goes and what goes up, as kode does
  function doorOf(req) { return req.kind === 'permission' && req.door === 'push' ? { door: 'push', what: String(req.title || '').slice(0, 400), detail: String(req.reason || '').slice(0, 800) } : {}; }
  // the turn's reply, as it would be said aloud: its prose, the code taken out (the hands' is longer: handsTick)
  function replyOf(s, max = 500) {
    const parts = [];
    for (let i = s.items.length - 1; i >= 0; i--) {
      const it = s.items[i];
      if (it.kind === 'user') break;
      if (it.kind === 'assistant' && it.parentUid == null) parts.unshift((it.blocks || []).filter((b) => b.kind === 'text' && b.text).map((b) => b.text).join('\n\n'));
    }
    return spokenProse(parts.filter(Boolean).join('\n\n'), max);
  }

  // THE PRESENCE'S HANDS, FROM ITS ROOM (Colin, 6 Dec 2026: "Give Orion's orb room the same hands Orion has in kode,
  // so that mid-conversation, with the same voice, memory and body, Orion can browse the web, open and look at pages
  // of the y3k site itself as screenshots, and read and edit the code, all without leaving the room or breaking the
  // flow of talking ... keep kode the same"). A line the presence writes in its room (<<hands: …>>, main.js) goes to
  // a conversation of its own here, never kode's: one for the account, marked as the hands by the engine (0.3.27:
  // session.start hands, session.send from 'room'), begun in the folder of kode's conversation and kept, so the next
  // reach goes on in it. It is never the conversation on screen (S.active), never the one picked up (continueLast),
  // never voiced (take); kode shows it read-only (showHands) and lists it among the running ones (fullList). It works
  // in auto where the tool offers it, else accept edits, on the orb screen's model, effort and ultracode (own-brain.js
  // roomModel, roomEffort, roomUltracode). Its turn is followed for the room's card (room-hands.js) as runFromSite's
  // is for the home screen's: what it is doing, an ask that waits on the person, the page it looked at, and how it
  // ended, which the presence then says in its own voice. The page only asks: the engine keeps the hands' own rules
  // (pushing, merging, publishing and deploying ask; the computer's own yes for the room, once a folder).
  // → { ok, sid, project } | { ok: false, why: empty · busy · unpaired · offline · old · nofolder · declined · refused, error? }
  let handsRun = null;      // { sid, text, at, skip, onTick, web, shot, question }
  let handsGoing = false;   // a reach on its way, before its line is sent
  let handsOnly = false;    // connected for the hands alone: kode's conversation is not picked up for them (doHello)
  let pickUpOwed = false;   // ...and is picked up when kode itself is opened or spoken to (ownTurn)
  const handsSet = new Map();   // sid → { model, effort } last asked of it from here
  const handsKey = () => `y3k-code:hands:${companion()?.handle || ''}`;
  function keptHands() {
    try { const k = JSON.parse(pref(handsKey()) || 'null'); return k && typeof k.sid === 'string' && typeof k.cwd === 'string' ? k : null; } catch { return null; }
  }
  function keepHands(s) {
    if (!s?.sid || !s.cwd || !companion()) return;
    pref(handsKey(), JSON.stringify({ sid: s.sid, cwd: s.cwd, ...(s.providerSessionId ? { providerSessionId: s.providerSessionId } : {}) }));
  }
  // kode's own turn: what was put off while the page was connected for the hands alone is done now
  function ownTurn() {
    if (!handsOnly) return;
    handsOnly = false;
    if (pickUpOwed && !S.active && transport && S.conn === 'connected') { pickUpOwed = false; continueLast(); }
  }
  // the folder of kode's conversation: the one here, else the newest kode holds (never the hands' own, nor a second opinion)
  async function handsFolder() {
    const a = activeSession(S);
    if (a?.cwd && !a.hands) return a.cwd;
    const r = await cmd({ cmd: 'session.list' }).catch(() => null);
    const rows = Array.isArray(r?.sessions) ? r.sessions : [];
    return rows.find((x) => x && typeof x.cwd === 'string' && x.cwd && !x.hands && !x.aside && !(x.aside == null && !x.named && /^Compare: /.test(String(x.title || ''))))?.cwd || null;
  }
  const handsMode = () => ((S.providers.find((p) => p.id === 'claude')?.modes || MODES).includes('auto') ? 'auto' : 'acceptEdits');
  // the hands' conversation in that folder: the one kept, live or picked up again, else a new one
  async function handsConversation(cwd) {
    const k = keptHands();
    if (k && k.cwd === cwd) {
      const had = S.sessions.get(k.sid);
      if (had?.hands && had.state !== 'ended' && !had.closing) return had;
      const r = await cmd({ cmd: 'session.resume', provider: 'claude', cwd, sid: k.sid, ...(k.providerSessionId ? { providerSessionId: k.providerSessionId } : {}), hands: true }).catch(() => null);
      if (r?.code === 'too-many') return { ok: false, why: 'refused', error: refusedWhy(r, undefined, 'claude') };
      if (r?.ok && r.sid) {
        const s = (await settled(r.sid)) || S.sessions.get(r.sid);
        if (s && s.state !== 'ended') {
          s.hands = true;
          keepHands(s);
          // (picked up, it works in the folder's remembered mode: the hands' own is asked for again)
          if (s.mode !== handsMode()) await cmd({ cmd: 'session.setMode', sid: s.sid, mode: handsMode() }).catch(() => null);
          return s;
        }
      }
      // gone, lost, or kode's: a new one, below
    }
    const want = { model: roomModel('claude') || 'default', effort: roomEffort() };
    const r = await cmd({ cmd: 'session.start', provider: 'claude', cwd, mode: handsMode(), hands: true,
      ...(want.model !== 'default' ? { model: want.model } : {}), ...(want.effort ? { effort: want.effort } : {}) }).catch(() => null);
    if (!r?.ok || !r.sid) return { ok: false, why: 'refused', error: r ? refusedWhy(r, 'Your hands could not begin.', 'claude') : undefined };
    const s = (await settled(r.sid)) || S.sessions.get(r.sid);
    if (!s || s.state === 'ended') return { ok: false, why: 'refused', error: s?.ended?.detail ? String(s.ended.detail).slice(0, 300) : undefined };
    s.hands = true;
    handsSet.set(s.sid, { model: want.model, effort: want.effort });
    keepHands(s);
    return s;
  }
  // the orb screen's choices, asked of the hands where they differ from what they were last asked from here
  // (effort back to the default cannot be asked of a live conversation: the engine takes levels only)
  async function handsChoose(s) {
    const want = { model: roomModel('claude') || 'default', effort: roomEffort(), ultra: roomUltracode() };
    const had = { ...(handsSet.get(s.sid) || {}) };
    if (want.model !== had.model) { const r = await cmd({ cmd: 'session.setModel', sid: s.sid, model: want.model }).catch(() => null); if (r?.ok) had.model = want.model; }
    if (want.effort && want.effort !== had.effort) { const r = await cmd({ cmd: 'session.setEffort', sid: s.sid, effort: want.effort }).catch(() => null); if (r?.ok) had.effort = want.effort; }
    handsSet.set(s.sid, had);
    const u = s.ultracode;
    if (u && u.available === false && want.ultra) return;
    if (u ? !!u.requested !== want.ultra : want.ultra) await cmd({ cmd: 'session.setUltracode', sid: s.sid, on: want.ultra }).catch(() => null);
  }
  async function handsFromRoom(text, onTick) {
    const t = String(text || '').replace(/^[\s/]+/, '').trim().slice(0, 2400);   // (a line starting "/" would go to Claude Code as a command)
    if (!t) return { ok: false, why: 'empty' };
    if (handsRun || handsGoing) return { ok: false, why: 'busy' };
    handsGoing = true;
    try {
      if (!transport && !root) handsOnly = true;
      connect();
      // (whose page this is, learned first where the site knows it: connect waits for it, three seconds at most)
      for (let i = 0; i < 40 && !transport && bindAsk === 'asking'; i++) await new Promise((r) => setTimeout(r, 100));
      connect();
      if (!transport) return { ok: false, why: 'unpaired' };
      for (let i = 0; i < 150 && !(hello && S.conn === 'connected'); i++) await new Promise((r) => setTimeout(r, 100));
      if (!hello || S.conn !== 'connected') return { ok: false, why: 'offline' };
      if (helloRun) await helloRun.catch(() => {});
      if (!versionAtLeast(hello.version, HANDS_ENGINE) || hello.hands !== true) return { ok: false, why: 'old', version: hello.version || null };
      if (!companion()) return { ok: false, why: 'unpaired' };
      const cwd = await handsFolder();
      if (!cwd) return { ok: false, why: 'nofolder' };
      const s = await handsConversation(cwd);
      if (!s?.sid) return s || { ok: false, why: 'refused' };
      // at something already that this page is not following (another tab's, or from before a reload): one thing at a
      // time, and nothing is changed or sent into it (a second reader, 10 Dec 2026)
      if (s.state === 'running' || s.state === 'waiting') return { ok: false, why: 'busy' };
      await handsChoose(s);
      // followed from before it is sent, as runFromSite's is
      const run = { sid: s.sid, text: t, at: Date.now(), skip: s.state === 'running' || s.state === 'waiting' ? 1 : 0, onTick: typeof onTick === 'function' ? onTick : null, web: false, shot: null };
      handsRun = run;
      const r = await cmd({ cmd: 'session.send', sid: s.sid, text: t, from: 'room' }).catch(() => null);
      if (!r?.ok) {
        if (handsRun === run) handsRun = null;
        return { ok: false, why: r?.code === 'declined' ? 'declined' : 'refused', error: r ? refusedWhy(r, undefined, 'claude') : undefined };
      }
      if (handsRun === run) handsTick();
      return { ok: true, sid: run.sid, project: folderName(s.cwd) };
    } finally { handsGoing = false; }
  }
  // what reads the web: the web's own tools, the look, a command that fetches
  const LOOK_TOOL = 'mcp__y3k__look';
  const handsWeb = (e) => e.kind === 'web' || /^(WebFetch|WebSearch)$/.test(String(e.name || '')) || e.name === LOOK_TOOL
    || (/^(Bash|PowerShell)$/.test(String(e.name || '')) && /\b(curl|wget|Invoke-WebRequest|iwr)\b|https?:\/\//i.test(String(e.input?.command || '').slice(0, 4000)));
  const SHOT = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
  function handsTick(e) {
    const run = handsRun;
    if (!run) return;
    // the conversation going on under a new id is still these hands
    if (e?.type === 'session.started' && e.prior && e.prior === run.sid && e.sid) { run.sid = e.sid; const n = S.sessions.get(e.sid); if (n) { n.hands = true; keepHands(n); } }
    if (e?.sid && e.sid !== run.sid) return;
    const s = S.sessions.get(run.sid);
    if (!s) return;
    if (e?.type === 'look.shot' && typeof e.thumb === 'string' && e.thumb.length <= 200000 && SHOT.test(e.thumb)) {
      run.shot = { thumb: e.thumb, host: String(e.host || '').slice(0, 200), title: String(e.title || '').slice(0, 200) };
      run.web = true;
    }
    if (e?.type === 'tool.call' && handsWeb(e)) run.web = true;
    let done = null;
    if (e?.type === 'turn.ended') {
      let u = null;
      for (let i = s.items.length - 1; i >= 0 && !u; i--) if (s.items[i].kind === 'user') u = s.items[i];
      const ours = !!u && lineOf(u.text) === lineOf(run.text);
      if (!ours && run.skip > 0) run.skip -= 1;
      else done = { ...(turnToRemember(s, e.status) || { project: folderName(s.cwd), ask: run.text, did: '', files: [], outcome: e.status === 'success' ? 'done' : e.status === 'interrupted' ? 'stopped' : 'failed' }), reply: replyOf(s, 1500) };
    } else if (e?.type === 'session.ended') {
      done = { project: folderName(s.cwd), ask: run.text, did: '', files: [], outcome: s.ended?.reason === 'stopped' ? 'stopped' : 'failed', reply: '' };
    }
    const req = done ? null : openRequest(s);
    // a question of theirs is answered nowhere on the page (kode shows them read-only): the room's card offers stop,
    // and the presence, told it, asks the person in words (room-hands.js cueWords)
    if (req?.kind === 'question') run.question = String(req.questions?.[0]?.question || '').replace(/\s+/g, ' ').trim().slice(0, 300);
    if (done) { done.web = run.web; done.shot = run.shot; if (run.question) done.question = run.question; }
    const snap = { sid: run.sid, project: folderName(s.cwd), at: s.turn?.at || run.at, doing: done ? '' : nowDoing(s),
      request: req ? { kind: req.kind, requestId: req.requestId, tool: req.tool || '', title: req.kind === 'permission' ? [req.tool, req.title].filter(Boolean).join(': ') : req.kind === 'plan' ? 'its plan' : 'a question',
        ...(req.kind === 'question' && run.question ? { question: run.question } : {}), ...lastsOf(req), ...doorOf(req) } : null,
      shot: run.shot, web: run.web,
      // the computer asking first (its yes for the room, once a folder), said on the card: it is answered there, not here
      computer: [...S.consent.values()].some((c) => c && (c.kind === 'hands.room' || c.kind === 'folder.trust')),
      done };
    if (done) { handsRun = null; keepHands(s); }
    try { run.onTick?.(snap); } catch { /* the card's own trouble is the card's */ }
  }
  async function handsAnswer(requestId, decision) {
    const sid = handsRun?.sid;
    if (!sid || !requestId) return { ok: false };
    const r = await cmd({ cmd: 'permission.answer', sid, requestId, decision: decision === 'allow' ? 'allow' : 'deny', scope: 'once' }).catch(() => null);
    return { ok: !!r?.ok, error: r?.error };
  }
  // the turn, never the conversation, as Esc stops it in the room
  async function handsStop() {
    const sid = handsRun?.sid;
    if (!sid) return { ok: false };
    const r = await cmd({ cmd: 'session.interrupt', sid }).catch(() => null);
    return { ok: !!r?.ok, error: r?.error };
  }
  // off (no conversation of the hands running) · idle · working · waiting (on the person); memory: they carry the
  // presence's own memory, as kode's conversations do when ONE ORION is on here (withSelf; the engine carries it
  // from 0.3.26, older than the hands)
  function handsState() {
    const k = keptHands();
    const run = handsRun;
    const s = S.sessions.get(run?.sid || k?.sid || '');
    const folder = s?.cwd ? folderName(s.cwd) : k ? folderName(k.cwd) : '';
    const memory = !!companion() && !!link?.self && selfPref() === 'on';
    // (with no run of this page's, the conversation itself says it is at something: begun in another tab, or before a
    // reload. A second reader, 10 Dec 2026)
    if (!run) {
      const busy = !!s?.hands && (s.state === 'running' || s.state === 'waiting');
      return { state: busy ? (openRequest(s) ? 'waiting' : 'working') : s?.hands && s.state !== 'ended' ? 'idle' : 'off', folder, sid: s?.sid || null, memory };
    }
    const req = s ? openRequest(s) : null;
    return { state: req ? 'waiting' : 'working', folder, sid: run.sid, doing: s ? nowDoing(s) : '', secs: Math.max(0, Math.round((Date.now() - (s?.turn?.at || run.at)) / 1000)), memory };
  }
  // The hands' conversation in kode, read-only: what they did, as it happened (the dock is shut on it; "back" leaves it)
  async function showHands() {
    const sid = handsRun?.sid || keptHands()?.sid;
    if (!sid || !ui) return false;
    if (!S.sessions.has(sid)) await loadInto(sid).catch(() => false);
    const s = S.sessions.get(sid);
    if (!s) return false;
    s.hands = true;
    viewingSid = sid; s.unread = false;
    rebuildTranscript(); renderChrome(); renderDock();
    return true;
  }
  function leaveHands() { viewingSid = null; rebuildTranscript(); renderChrome(); renderDock(); }
  // said in kode while the hands work there, with a look at them one press away; and over their conversation, read-only
  const handsName = () => companion()?.name || DEFAULT_PRESENCE_NAME;
  function handsNote(s, viewing) {
    if (viewing) {
      const back = h('button.cv-link', { type: 'button' }, 'back');
      back.addEventListener('click', () => leaveHands());
      return h('div.cv-note.cv-handsnote', `${handsName()}'s hands, from the room: read-only here. `, back);
    }
    const look = h('button.cv-link', { type: 'button' }, 'look');
    look.addEventListener('click', () => { showHands(); });
    return h('div.cv-note.cv-handsnote', `${handsName()}'s hands are at work from the room, in ${folderName(s.cwd)}. `, look);
  }
  const handsAtWork = () => [...S.sessions.values()].find((x) => x.hands && (x.state === 'running' || x.state === 'waiting')) || null;
  // THE ORB, THROUGH THE ROOM (4 Dec 2026; styles.css, THE CONVERSATION SCROLLS NATIVELY). The conversation takes the
  // pointer over the whole room now, so a press in a gap between the bubbles lands on the scroller. It is the orb's
  // still: handed to its canvas with the real pointer's id, which the canvas captures (body.js), so the moves and the
  // release that follow go to it, a drag turns it and a tap answers as before. Not bubbled: the page's own
  // handlers (closing the tall chat, the hand's activity) have the real press already. Not the scrollbar's strip at
  // the right edge (a press there is the scrollbar's, overlay or not), and not a secondary button.
  function orbThrough(e) {
    if (!ui || e.target !== ui.scroll || e.button !== 0) return;
    const r = ui.scroll.getBoundingClientRect();
    if (e.clientX >= r.left + Math.min(ui.scroll.clientWidth, r.width - 16)) return;
    const canvas = document.querySelector('#stage canvas');
    if (!canvas) return;
    e.preventDefault();
    try {
      canvas.dispatchEvent(new PointerEvent('pointerdown', { bubbles: false, cancelable: true, composed: true,
        pointerId: e.pointerId, pointerType: e.pointerType, isPrimary: e.isPrimary, button: e.button, buttons: e.buttons,
        clientX: e.clientX, clientY: e.clientY, screenX: e.screenX, screenY: e.screenY, pressure: e.pressure,
        width: e.width, height: e.height, tiltX: e.tiltX, tiltY: e.tiltY }));
    } catch { /* a browser without PointerEvent: the gap is the room's, as a gap */ }
  }
  function onWheel(e) {
    if (!ui || ui.scroll.hidden || !e.deltaY) return;
    if (!e.target?.closest?.('#stage')) return;
    if (e.deltaY < 0) wentUp();   // the hand going up over the orb is the reader's too
    ui.scroll.scrollTop += e.deltaY;
  }
  function onDrop(e) {
    dragLight(false);
    if (!dropHere(e)) { innerDrag = false; return; }
    e.preventDefault();
    if (hasFiles(e)) takeDropped([...(e.dataTransfer?.files || [])]);
    else takeAddress(e.dataTransfer);
  }
  // where a dragged picture lives: the <img> the drag carried, else its first address. → { url, picture } or null
  function addressOf(dt) {
    const html = String(dt?.getData?.('text/html') || '');
    const img = /<img\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']/i.exec(html)?.[1] || '';
    const uri = String(dt?.getData?.('text/uri-list') || '').split(/\r?\n/).map((l) => l.trim()).find((l) => l && !l.startsWith('#')) || '';
    const url = /^https?:\/\//i.test(img) ? img : uri;
    if (!/^https?:\/\/\S+$/i.test(url)) return null;
    return { url, picture: !!img || /\.(png|jpe?g|gif|webp|avif|svg|bmp|heic)([?#]|$)/i.test(url) };
  }
  function takeAddress(dt) {
    const way = dropWay();
    if (way === 'shut') { sayShut(); return; }
    const a = addressOf(dt);
    if (!a) return;
    const words = a.picture ? `a picture from ${a.url}` : a.url;
    setDraft(draft.trim() ? `${draft.replace(/\s+$/, '')} ${words}` : words);
    renderDock();
    redrawHome();
    if (way === 'wait') toast(`${a.picture ? 'the picture\'s address' : 'the address'} will go with your first message to the coder`);
    else dockUi?.ta.focus({ preventScroll: true });
  }
  function takeDropped(files) {
    const way = dropWay();
    if (way === 'shut') { sayShut(); return; }   // (a browser delivers none to a dragover answered "none"; said, if not just now)
    if (!files.length) return;
    for (const f of files) addAny(f);
    const pics = files.filter((f) => /^image\//.test(f.type || ''));
    const it = files.length === 1 ? (pics.length ? 'the picture' : 'the file') : (pics.length === files.length ? 'the pictures' : 'the files'), comp = companion();
    if (way === 'wait') toast(`${it} will go with your first message to the coder`);
    else if (talkTo === 'orion' && comp) toast(`${it} will go with your next message to the coder, not to ${comp.name}`);
    else dockUi?.ta.focus({ preventScroll: true });
  }

  let heldLine = null;   // a line with a password in it, held once (send)
  async function send(s, ta) {
    const text = ta.value.trim();
    if (!text && !attachments.length) {
      // An empty Enter answers the card that is waiting, in the coder's own
      // composer only: talking to the presence, a second Enter after a line
      // to it allowed whatever the coder was asking, a command included.
      if (talkTo === 'orion' && companion()) return;
      const req = openRequest(s);
      // (never a push to GitHub: that card is answered by a click on its own button)
      if ((req?.kind === 'permission' && req.door !== 'push') || req?.kind === 'plan') ctx.answerPermission(req, 'allow', 'once');
      return;
    }
    // A PASSWORD, ABOUT TO BE SAID (hide.js). It would reach the coder and its maker, and stay in the coder's own record
    // on this computer, so it is held once and named; the same line sent again goes.
    if (holdsSecret(text) && heldLine !== text) {
      heldLine = text;
      toast('That looks like a password or a key. The coder and the company that runs it would read it, and the coder keeps its own record here. Send again if you mean to.', 9000);
      return;
    }
    heldLine = null;
    // ONE CONVERSATION: a line said to a session that has ended continues it
    // first — the coder's own session, resumed — and then goes on from there.
    if (s.state === 'ended' && s.providerSessionId && !viewingSid && text !== '/clear' && text !== '/new') {
      // (one known lost: the one before it instead, the words kept in the box)
      if (lost.has(s.providerSessionId)) { goOnBefore(); return; }
      const r = await cmd({ cmd: 'session.resume', provider: s.provider, cwd: s.cwd, providerSessionId: s.providerSessionId, sid: s.sid });
      if (r?.code === 'lost') { goOnBefore(s.providerSessionId); return; }
      if (!r?.ok) { toast(r ? refusedWhy(r, 'could not continue it', s.provider) : 'could not continue it'); return; }
      const sid = r.sid || s.sid;
      viewingSid = null;
      S.active = sid;
      rebuildTranscript(); renderChrome();
      watchResumed(sid, s.providerSessionId, text);
      s = S.sessions.get(sid) || { ...s, sid, state: 'idle', items: [] };
    }
    // A fresh start, from the folders. Claude Code's /clear ends the
    // conversation it leaves (it is still in its history), and so does this:
    // the session left is stopped (stopSession, which asks first if it is
    // mid-turn), where it used to keep running in its tab.
    if (text === '/clear' || text === '/new') {
      if (!(await stopSession(s))) return;
      setDraft('');
      S.active = null; viewingSid = null;
      home.wantsFolders = true;
      home.screen = 'folders';
      rebuildTranscript(); renderChrome();
      return;
    }
    if (talkTo === 'orion' && companion()) {
      if (!text) return;
      orionAt = Date.now();
      link.talk(text);
      const out = apply(S, { sid: s.sid, type: 'local.orion', who: 'you', text, name: companion().name }, { replay: true });
      for (const it of out.changed) dirty.add(it);
      setDraft(''); recall.i = -1; frame(); renderDock(); scrollToBottom();
      return;
    }
    // The presence's note goes with the first message, if the person kept it.
    const note = notes.get(s.sid);
    const first = !s.items.some((i) => i.kind === 'user');
    const handoff = first && note?.state === 'ready' && note.include && note.text.trim()
      ? { name: note.presence?.name || companion()?.name, handle: note.presence?.handle || companion()?.handle, note: note.text.trim() } : undefined;
    // `/compare` alone: the answers side by side, where a comparison is open here
    if (COMPARE_VIEW.test(text) && !attachments.length) {
      setDraft(''); recall.i = -1; renderDock();
      if (compareOf(S, s.sid)) openCompareView(true);
      else toast('Nothing to compare yet. /compare <question> asks every coder here at once.');
      return;
    }
    // THE ROOM'S OWN COMMANDS (localCommand, below): answered here, never sent
    if (!attachments.length && await localCommand(s, text)) { setDraft(''); recall.i = -1; renderDock(); return; }
    const asked = COMPARE.exec(text);
    if (asked && !attachments.length) {
      setDraft(''); recall.i = -1; renderDock();
      if ((await compare(s, asked[1].trim(), handoff)) && first) notes.delete(s.sid);
      scrollToBottom();
      return;
    }
    capLine = null;
    let said = text;
    // the first four pictures in the message itself, any more saved in the folder and named (no count)
    // (a hundred in the message from y3kode 0.3.25, within its door; four before: kode-drop.js)
    const { inline: pics, saved } = splitPictures(images(), { max: versionAtLeast(hello?.version, MANY_ENGINE) ? INLINE_MAX : INLINE_IMAGES });
    if (files().length || saved.length) {
      const fl = await fileLines(s, saved);
      if (fl.error) { toast(fl.error); return; }
      said = [text, fl.text].filter(Boolean).join('\n\n');
    }
    const r = await cmd({ cmd: 'session.send', sid: s.sid, text: said || '(image)', handoff, attachments: pics.length ? pics.map((a) => ({ type: 'image', mediaType: a.mediaType, data: a.data })) : undefined });
    if (r.ok && first) notes.delete(s.sid);
    if (!r.ok) { toast(r.error || 'not sent'); return; }
    setDraft('');
    recall.i = -1;
    attachments = [];
    attachVer++;
    renderDock();
    scrollToBottom();
  }

  // SECOND OPINIONS, AT ONCE (Colin, 2026-10-19: "as an ai harness, i wonder
  // about token speed and cross-model collaboration -- could we display tokens
  // per second and also figure out how to maximize that number?").
  // `/compare <question>` sends the question to this coder as usual, and to
  // every other coding tool that is ready on this computer, each started
  // beside it in the same folder in plan mode (state.js asideTools). They
  // write at the same time, so the work line counts them together (harnessRate):
  // more tools writing at once is how a harness multiplies its tokens a
  // second. Each answer is a session of its own, titled with the question. One
  // message, sent by the person, to tools they set up themselves (CODE.md,
  // line 1); the second opinions leave the folder's remembered tool and mode
  // as they were (session.start aside). → whether this coder got it
  const COMPARE = /^\/compare\s+([\s\S]+)$/i;
  const COMPARE_VIEW = /^\/compare\s*$/i;

  // --- THE ROOM'S OWN COMMANDS (2026-10-30) -----------------------------------------
  // Everything a terminal answers itself — Claude Code's /help, /status,
  // /model, /export, /cost, /mcp and the rest — kode answers in its own way:
  // the toolbar's pickers, its drawers and panels, a note in the
  // conversation, a file. They stand in the "/" menu beside the coder's own
  // commands (slashCommands), and in the keys card. What is not one of these
  // goes to the coder as typed (/compact, /init, the person's own commands).
  // `!` is the terminal's own line: run in the folder's shell by the engine
  // (shell.run, y3kode 0.3.10), its output shown here, and handed to the coder
  // only when the person presses "to the coder".
  const SHELL_ENGINE = '0.3.10';
  const LOCAL_MENU = [
    { name: 'help', description: 'the keys, and the room\'s own commands', builtin: true, local: true },
    { name: 'status', description: 'this conversation: tool, model, thinking, mode, folder, context', builtin: true, local: true },
    { name: 'export', description: 'save this conversation as Markdown', builtin: true, local: true },
    { name: 'rename', hint: '<name>', description: 'name this conversation (nothing new starts)', builtin: true, local: true, aliases: ['name'] },
    { name: 'model', hint: '<name>', description: 'change the model', builtin: true, local: true },
    { name: 'thinking', hint: '<level>', description: 'how hard it thinks: low · medium · high · xhigh · max', builtin: true, local: true, aliases: ['effort'] },
    { name: 'mode', hint: '<mode>', description: 'ask · plan · accept edits · auto', builtin: true, local: true },
    { name: 'context', description: 'what fills the context window', builtin: true, local: true },
    { name: 'usage', description: 'your plan\'s limits, and the cost', builtin: true, local: true, aliases: ['limits', 'cost'] },
    { name: 'mcp', description: 'connectors (/connectors too)', builtin: true, local: true },
    { name: 'tools', description: 'coding tools and keys', builtin: true, local: true },
    { name: 'activity', description: 'what y3kode did on this computer', builtin: true, local: true },
    { name: 'git', description: 'the folder\'s changes', builtin: true, local: true, aliases: ['diff', 'changes'] },
    { name: 'stop', description: 'stop what it is doing', builtin: true, local: true },
    { name: 'exit', description: 'end this session (it stays in the history)', builtin: true, local: true, aliases: ['quit'] },
  ];
  const versionAtLeast = (have, want) => {
    const a = String(have || '').split('.').map(Number), b = String(want || '').split('.').map(Number);
    for (let i = 0; i < 3; i++) { const x = a[i] || 0, y = b[i] || 0; if (x !== y) return x > y; }
    return true;
  };
  // a line of the room's own in the conversation (state.js local.*)
  function roomLine(s, e) {
    const out = apply(S, { sid: s.sid, ...e }, { replay: true });
    for (const it of out.changed) dirty.add(it);
    frame(); scrollToBottom();
  }
  async function localCommand(s, text) {
    const t = String(text || '').trim();
    if (t.startsWith('!')) { await runShell(s, t.slice(1).trim()); return true; }
    const m = /^\/([a-z][\w-]*)(?:\s+([\s\S]*))?$/i.exec(t);
    if (!m) return false;
    const name = m[1].toLowerCase(), arg = (m[2] || '').trim();
    // a command the coder has itself (/context, /usage as Claude Code reports
    // them) is the coder's: sent as typed, answered in its own words
    const own = new Set(coderCommands(s).flatMap((c) => [c.name, ...(c.aliases || [])].map((n) => String(n).toLowerCase())));
    if (own.has(name)) return false;
    switch (name) {
      case 'help': showKeys(true); return true;
      case 'status': roomLine(s, { type: 'local.note', text: statusText(s) }); return true;
      case 'export': exportConversation(s); return true;
      case 'rename': case 'name':
        if (!arg) { editName(s); return true; }
        await renameThread(s, arg);
        schedule('meta');
        return true;
      case 'model': {
        if (!arg) { toast('/model <name> — the names are in the toolbar\'s picker'); return true; }
        const r = await cmd({ cmd: 'session.setModel', sid: s.sid, model: arg });
        if (!r?.ok) toast(refusedWhy(r, 'could not change the model')); else schedule('meta');
        return true;
      }
      case 'thinking': case 'effort': {
        if (!arg) { toast('/thinking low · medium · high · xhigh · max'); return true; }
        const r = await cmd({ cmd: 'session.setEffort', sid: s.sid, effort: arg.toLowerCase() });
        if (!r?.ok) toast(refusedWhy(r, 'could not change the thinking')); else schedule('meta');
        return true;
      }
      case 'mode': {
        const want = { ask: 'ask', plan: 'plan', accept: 'acceptEdits', 'accept edits': 'acceptEdits', acceptedits: 'acceptEdits', edits: 'acceptEdits', auto: 'auto' }[arg.toLowerCase()];
        if (!want) { toast('/mode ask · plan · accept edits · auto'); return true; }
        await setMode(s, want);
        return true;
      }
      case 'context': togglePanel(bar?.ring || null, true); return true;
      case 'usage': case 'limits': case 'cost': togglePanel(bar?.bars || bar?.ring || null, true); return true;
      case 'mcp': case 'connectors': toggleDrawer('connectors'); return true;
      case 'tools': toggleDrawer('providers'); return true;
      case 'activity': toggleDrawer('activity'); return true;
      case 'git': case 'diff': case 'changes': toggleDrawer('changes'); return true;
      case 'stop':
        if (s.state === 'running' || s.state === 'waiting') await interrupt(s); else toast('Nothing is running.');
        return true;
      case 'exit': case 'quit': await stopSession(s); return true;
      default: return false;
    }
  }
  function statusText(s) {
    const ctx = s.usage?.context;
    const line = (k, v) => (v ? `**${k}** ${v}` : null);
    return [
      line('y3kode', [hello?.version, hello?.platform].filter(Boolean).join(' · ')),
      line('tool', [AGENT_NAME[s.provider] || s.provider, s.version].filter(Boolean).join(' ')),
      line('model', [prettyModel(s.model) || s.model, s.effort ? `thinking ${s.effort}` : null].filter(Boolean).join(' · ')),
      line('mode', MODE_INFO[s.mode]?.long || s.mode),
      line('folder', [s.cwd, s.branch ? `branch ${s.branch}` : null, s.git?.files?.length ? `${s.git.files.length} changed` : null].filter(Boolean).join(' · ')),
      line('context', ctx?.percent != null ? `${ctx.percent}% of the window` : 'not read yet'),
      line('turns', String(s.usage?.turns || 0)),
      line('session', [s.sid, s.providerSessionId].filter(Boolean).join(' · ')),
    ].filter(Boolean).join('  \n');
  }
  // the conversation as Markdown: both sides, the tools as one line each, the
  // presence's words marked as its own
  function conversationMarkdown(s) {
    if (!s) return '';
    const out = [`# kode — ${s.title || s.cwd || s.sid}`, '', [AGENT_NAME[s.provider] || s.provider, prettyModel(s.model) || s.model, s.cwd].filter(Boolean).join(' · '), ''];
    for (const it of s.items) {
      if (it.kind === 'user') out.push(`**You:** ${it.text || ''}${it.images ? ` _(+${it.images} image${it.images > 1 ? 's' : ''})_` : ''}`, '');
      else if (it.kind === 'assistant') { for (const b of it.blocks || []) if (b.kind === 'text' && b.text) out.push(b.text, ''); }
      else if (it.kind === 'tool') out.push(`> ${it.title || it.name || 'tool'}${it.status && it.status !== 'ok' && it.status !== 'running' ? ` (${it.status})` : ''}`, '');
      else if (it.kind === 'orion') out.push(`**${it.who === 'you' ? 'You → ' : ''}${it.name || 'presence'}:** ${it.text || ''}`, '');
      else if (it.kind === 'shell') out.push('```', `$ ${it.command}`, it.output || '', '```', '');
      else if (it.kind === 'note') out.push(`_${String(it.text || '').replace(/\*\*/g, '')}_`, '');
    }
    return out.join('\n');
  }
  function exportConversation(s) {
    const md = conversationMarkdown(s);
    if (typeof Blob !== 'function' || typeof URL?.createObjectURL !== 'function') { toast('This browser cannot save a file.'); return; }
    const stamp = new Date().toISOString().slice(0, 16).replace('T', '-').replace(':', '');
    const name = `kode-${String(s.title || s.cwd?.split('/').pop() || 'conversation').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'conversation'}-${stamp}.md`;
    const url = URL.createObjectURL(new Blob([md], { type: 'text/markdown' }));
    const a = h('a', { href: url, download: name });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast(`Saved ${name}`);
  }
  // `!`: the terminal's own line, run by the engine in the folder's shell
  let shellSeq = 0;
  async function runShell(s, command) {
    if (!command) { toast('! <line> runs it in the folder\'s shell — ! git log -3'); return; }
    if (!versionAtLeast(hello?.version, SHELL_ENGINE)) { toast(`y3kode ${hello?.version || ''} cannot run a shell line — update y3kode (${SHELL_ENGINE})`); return; }
    const id = `${Date.now().toString(36)}${(shellSeq++).toString(36)}`;
    roomLine(s, { type: 'local.shell', id, command });
    const r = await cmd({ cmd: 'shell.run', cwd: s.cwd, command }).catch(() => null);
    if (!r?.ok) { roomLine(s, { type: 'local.shell.done', id, output: '', error: refusedWhy(r, 'could not run it') }); return; }
    roomLine(s, { type: 'local.shell.done', id, output: r.output, code: r.code, error: r.error || null, ms: r.ms, truncated: !!r.truncated });
  }
  // "to the coder" on a shell line: the line and its output into the composer
  function shellToCoder(it) {
    if (!it || !dockUi?.ta) return;
    const body = String(it.output || '').trim();
    setDraft(`I ran \`${it.command}\` in the folder${it.code != null && it.code !== 0 ? ` (exit ${it.code})` : ''}:\n\n\`\`\`\n${body.slice(0, 20000)}\n\`\`\`\n`);
    dockUi.ta.focus?.({ preventScroll: true });
  }
  const readyIn = async (sid, ms = 60000) => {
    for (let t = 0; t < ms; t += 250) {
      const x = S.sessions.get(sid);
      if (x?.ready) return true;
      if (!x && t > 5000) return false;
      if (x?.state === 'ended') return false;
      await new Promise((r) => setTimeout(r, 250));
    }
    return false;
  };
  async function compare(s, question, handoff) {
    const r0 = await cmd({ cmd: 'session.send', sid: s.sid, text: question, handoff });
    if (!r0.ok) { toast(r0.error || 'not sent'); return false; }
    const tools = asideTools(S.providers, s.provider, (p) => !needsSetup(p));
    if (!tools.length) { toast('No other coding tool is ready on this computer to compare with. Set one up on the folder screen.'); return true; }
    toast(`Asking ${tools.map((t) => AGENT_NAME[t.id] || t.label).join(', ')} too, in plan mode, side by side…`);
    // the group the strip and the compare view read (state.js openCompare):
    // each second opinion joins it as it starts, and leaves it again if it
    // never takes the question, so a column is only ever a coder that was asked
    const g = openCompare(S, { question, main: s.sid });
    const drop = (sid) => { const i = g.asides.indexOf(sid); if (i >= 0) g.asides.splice(i, 1); };
    const moved = () => { cmpDirty = true; frame(); };
    moved();
    const asked = [], missed = [];
    for (const t of tools) {
      const name = AGENT_NAME[t.id] || t.label;
      const r = await cmd({ cmd: 'session.start', provider: t.id, cwd: s.cwd, mode: t.mode, aside: true, title: `Compare: ${question.slice(0, 180)}` });
      if (!r.ok) {
        if (r.code === 'too-many') { missed.push('the rest: y3kode runs four sessions at once'); break; }
        missed.push(name); continue;
      }
      g.asides.push(r.sid); moved();
      if (!(await readyIn(r.sid))) { missed.push(name); drop(r.sid); moved(); continue; }
      const q = await cmd({ cmd: 'session.send', sid: r.sid, text: question });
      if (q.ok) asked.push(name); else { missed.push(name); drop(r.sid); moved(); }
    }
    if (!asked.length) closeCompare(S, g.id);
    moved();
    renderChrome();
    toast((asked.length ? `${asked.join(', ')} ${asked.length === 1 ? 'is' : 'are'} answering too, in plan mode. /compare alone shows the answers side by side.` : 'No second opinion started.') + (missed.length ? ` Not asked: ${missed.join(', ')}.` : ''));
    return true;
  }

  // THE ANSWERS SIDE BY SIDE (Colin, 2026-10-19: "cross-model collaboration";
  // 2026-10-21: kode "can be majorly improved"). /compare put each second
  // opinion in a tab of its own, with no way to see the answers together and
  // no way to act on one. Now, while a comparison is open and the session on
  // screen is in it, a strip under the toolbar says "comparing: <question> ·
  // 3 answering", and its button (or `/compare` alone) opens the view: a
  // panel over the transcript with one column per coder, the one you asked
  // first, each with its maker's mark and model, its answer as it streams
  // (the transcript's own markdown), a status line, and its tok/s and cost
  // once its turn landed. Columns scroll on their own; on a narrow screen
  // they stack. Esc closes the view; the strip stays until the person ends
  // the comparison (its ×) or every second opinion's session has ended.
  const cmp = { key: null, view: null, gid: null, cols: new Map() };
  const STATE_SAYS = { starting: 'starting', thinking: 'thinking', writing: 'writing', waiting: 'waiting on you', done: 'done', stopped: 'stopped', failed: 'failed' };
  const EMPTY_SAYS = { starting: 'starting up…', thinking: 'thinking…', writing: 'thinking…', waiting: 'asking you — open it to answer', done: 'said nothing', stopped: 'stopped before it answered', failed: 'no answer' };
  const coderName = (a) => AGENT_NAME[a.provider] || a.label || 'the coder';
  const countSays = (answers) => {
    const n = answers.filter(stillAnswering).length;
    if (n) return `${n} answering`;
    const done = answers.filter((a) => a.state === 'done').length;
    return done === answers.length ? 'all answered' : `${done} of ${answers.length} answered`;
  };
  function renderCompareStrip() {
    if (!ui) return;
    // a comparison that ended is let go of, unless its view is still open
    for (const [id, g] of S.compares) if (compareEnded(S, g) && id !== cmp.gid) S.compares.delete(id);
    const s = currentSession();
    const g = s && !viewingSid ? compareOf(S, s.sid) : null;
    // the view belongs to the comparison of the session on screen
    if (cmp.view && (!g || g.id !== cmp.gid)) closeCompareView();
    if (!g) { if (cmp.key !== null) { cmp.key = null; clear(ui.cmp); ui.cmp.hidden = true; } return; }
    // while the view is open it says all this itself, right under the strip,
    // and its × (close) would sit over the strip's × (end): one at a time
    ui.cmp.hidden = !!cmp.view;
    const answers = compareAnswers(S, g);
    const key = [g.id, g.question, answers.length ? countSays(answers) : ''].join('|');
    if (key === cmp.key) return;
    cmp.key = key;
    const open = h('button.cv-cmpopen', { type: 'button', title: 'The answers side by side (or type /compare alone)' }, 'side by side');
    open.addEventListener('click', () => openCompareView());
    const x = h('button.cv-iconbtn.cv-cmpx', { type: 'button', title: 'Stop comparing. The sessions stay.', 'aria-label': 'Stop comparing' }, icon('close'));
    x.addEventListener('click', () => endCompare(g));
    swap(ui.cmp, h('span.cv-cmplab', 'comparing: '), h('span.cv-cmpq', { title: g.question }, g.question),
      h('span.cv-cmpn.muted', ' · ' + (g.asides.length ? countSays(answers) : 'starting the others…')), h('span.cv-grow'), open, x);
  }
  // the person ends it: the grouping goes, the tabs and the sessions stay
  // (the strip's key is left as drawn, so renderCompareStrip sees a strip to clear)
  function endCompare(g) {
    closeCompare(S, g.id);
    closeCompareView();
    renderCompareStrip();
  }
  // `byKey`: opened from the keyboard (/compare alone), so focus goes in and comes back on Esc
  function openCompareView(byKey = false) {
    const s = ui ? currentSession() : null;
    const g = s && !viewingSid ? compareOf(S, s.sid) : null;
    if (!g) return;
    if (cmp.view && cmp.gid === g.id) { if (byKey) cmp.view.close.focus(); return; }
    closeCompareView();
    cmp.gid = g.id;
    const close = h('button.cv-iconbtn.cv-cmpclose', { type: 'button', title: 'Close (Esc). The comparison stays in the strip.', 'aria-label': 'Close the comparison' }, icon('close'));
    close.addEventListener('click', () => closeCompareView(true));
    const stop = h('button.btn.cv-cmpstop', { type: 'button', title: 'Interrupt the second opinions still writing. Their sessions stay.' }, 'stop the others');
    stop.addEventListener('click', () => stopOthers(g));
    const n = h('span.cv-cmpn.muted');
    const cols = h('div.cv-cmpcols');
    const el = h('div.cv-cmp', { role: 'dialog', 'aria-label': 'Answers side by side', tabIndex: -1 },
      h('div.cv-cmphead', h('span.cv-cmplab', 'comparing: '), h('span.cv-cmpq', { title: g.question }, g.question), n, h('span.cv-grow'), stop, close),
      cols);
    cmp.view = { el, cols, n, stop, close, byKey };
    ui.main.appendChild(el);
    ui.cmp.hidden = true;             // the strip, while the view says the same (renderCompareStrip)
    renderCompareView();
    if (byKey) close.focus();
  }
  function closeCompareView(refocus = false) {
    const V = cmp.view;
    if (!V) return;
    const back = refocus && !!V.el.contains(document.activeElement);
    V.el.remove();
    cmp.view = null; cmp.gid = null; cmp.cols.clear();
    if (ui && cmp.key !== null) ui.cmp.hidden = false;   // the strip stays
    if (back) (V.byKey ? dockUi?.ta : ui?.cmp.querySelector('.cv-cmpopen') || dockUi?.ta)?.focus();
  }
  // one column per coder, patched in place: the reply's own streaming
  // renderer (mdStream) draws only what arrived since
  function renderCompareView() {
    const V = cmp.view;
    if (!V) return;
    const g = S.compares.get(cmp.gid);
    if (!g) { closeCompareView(); return; }
    const answers = compareAnswers(S, g);
    put(V.n, 'textContent', ' · ' + (g.asides.length ? countSays(answers) : 'starting the others…'));
    const kids = [];
    for (const a of answers) {
      let c = cmp.cols.get(a.sid);
      if (!c) {
        const md = mdStream();
        const use = h('button.btn.cv-cmpuse', { type: 'button', title: 'Put this answer in your composer, as a draft, to read, change and send yourself' }, 'use this');
        use.addEventListener('click', () => useAnswer(g, a.sid));
        // with no tabs (one conversation, forever), this is how a second
        // opinion's own session is reached: to answer what it asks, or read it whole
        const go = h('button.cv-link.cv-cmpgo', { type: 'button', title: 'Put this session on screen: to answer what it asks, or read it in full' }, 'open');
        go.addEventListener('click', () => { showSession(a.sid); closeCompareView(); });
        c = { md, use, go, maker: null, mark: h('span.cv-cmpmark'), name: h('span.cv-cmpname'), model: h('span.cv-cmpmodel.muted'), empty: h('div.cv-cmpempty.muted'),
          dot: h('i.cv-live'), status: h('span.cv-cmpstate'), nums: h('span.cv-cmpnums.muted') };
        c.el = h('div.cv-cmpcol', { 'data-sid': a.sid },
          h('div.cv-cmpcolhead', c.mark, h('span.cv-cmpwho', c.name, c.model), a.main ? h('span.ag-chip', { title: 'The session you asked from' }, 'yours') : null),
          h('div.cv-cmpbody', c.empty, md.el),
          h('div.cv-cmpfoot', c.dot, c.status, c.nums, h('span.cv-grow'), go, c.use));
        cmp.cols.set(a.sid, c);
      }
      const maker = makerOf(a.provider, a.model);
      if (c.maker !== maker) { c.maker = maker; swap(c.mark, makerMark(maker)); put(c.el, 'className', `cv-cmpcol mk-${maker}${a.main ? ' main' : ''}`); }
      put(c.name, 'textContent', coderName(a));
      put(c.model, 'textContent', a.model ? modelName(a.model) : '');
      // (only a column whose words moved is drawn: three coders streaming at
      // once would otherwise redraw every column's tail on each other's deltas)
      const done = !stillAnswering(a);
      if (a.text !== c.text || done !== c.done) { c.text = a.text; c.done = done; c.md.update(a.text, done); }
      const empty = !a.text ? EMPTY_SAYS[a.state] || '' : '';
      put(c.empty, 'textContent', empty);
      put(c.empty, 'hidden', !empty);
      put(c.dot, 'className', 'cv-live ' + (a.state === 'waiting' ? 'ask' : a.state === 'done' ? '' : stillAnswering(a) ? 'run' : 'off'));
      put(c.status, 'textContent', a.state === 'done' && a.plan ? 'plan proposed' : STATE_SAYS[a.state] || a.state);
      const nums = [];
      if (a.live) nums.push(`~${Math.round(a.live)} tok/s`);
      else if (a.tps) nums.push(`${a.tpsRough ? '~' : ''}${Math.round(a.tps)} tok/s`);
      if (a.cost != null && a.cost > 0) nums.push(usdText(a.cost));
      put(c.nums, 'textContent', nums.join(' · '));
      put(c.use, 'disabled', !a.text);
      put(c.go, 'hidden', currentSession()?.sid === a.sid);   // the one on screen already
      kids.push(c.el);
    }
    arrange(V.cols, kids);
    for (const [sid, c] of cmp.cols) if (!answers.some((a) => a.sid === sid)) { c.el.remove(); cmp.cols.delete(sid); }
    put(V.stop, 'disabled', !othersWriting(g).length);
  }
  const othersWriting = (g) => g.asides.map((sid) => S.sessions.get(sid)).filter((x) => x && (x.state === 'running' || x.state === 'waiting'));
  // USE THIS: the answer goes into the composer of the session the question was
  // asked from, as a draft under one line saying whose it is. It is never sent
  // from here: the person reads it, changes it and sends it themselves
  // (CODE.md, line 1: the person drives the coder — not the presence, and not
  // a second coder either).
  function useAnswer(g, sid) {
    const a = compareAnswers(S, g).find((x) => x.sid === sid);
    const main = S.sessions.get(g.main);
    if (!a?.text) { toast('Nothing to use yet.'); return; }
    if (!main || main.state === 'ended') { toast('The session you asked from has ended.'); return; }
    if (currentSession()?.sid !== g.main) showSession(g.main);
    closeCompareView();
    talkTo = 'coder';
    setDraft(`Plan from ${coderName(a)}, from /compare:\n\n${a.text}`);
    recall.i = -1;
    renderDock();
    dockUi?.ta.focus();
    toast(`${coderName(a)}'s answer is in your composer: read it, change it, and send it when you are ready.`);
  }
  // STOP THE OTHERS: the second opinions still writing are interrupted, as Esc
  // on their own would; their sessions stay.
  async function stopOthers(g) {
    const live = othersWriting(g);
    if (!live.length) { toast('None of the others is still writing.'); return; }
    const rs = await Promise.all(live.map((x) => cmd({ cmd: 'session.interrupt', sid: x.sid })));
    const failed = rs.filter((r) => !r?.ok).length;
    if (failed) toast(failed === live.length ? (rs.find((r) => !r?.ok)?.error || 'Could not stop them.') : `Stopped ${live.length - failed} of ${live.length}.`);
  }

  async function interrupt(s) {
    const r = await cmd({ cmd: 'session.interrupt', sid: s.sid });
    if (!r.ok) toast(r.error || 'could not stop it');
  }

  let escAt = 0;   // the last Esc that stopped nothing (Esc Esc: go back)
  function onKey(e) {
    if (!root) return;
    if (onDialogKey(e)) return;
    if (onSlashKey(e)) return;
    // the keys list is the thing on top: Esc puts it away and stops nothing
    if (shortcuts.open && e.key === 'Escape' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); showKeys(false); return; }
    // so is a picture opened large: Esc puts it away and stops nothing
    if (picBox && e.key === 'Escape' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); closePicture(); return; }
    // so is the comparison: Esc closes the view and stops nothing (the strip stays)
    if (cmp.view && e.key === 'Escape' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); closeCompareView(true); return; }
    const s = currentSession();
    if (!s || viewingSid) return;
    const isComposer = !!e.target.classList?.contains('cv-input');
    // (the ring and the plan bars are buttons too, and a summary answers Enter
    // itself: Enter there opened the panel and allowed the waiting card at once)
    const inField = !!e.target.closest?.('input, select, textarea, button, a, summary, .mt-ctx, .mt-limits, .cv-drawer') && !isComposer;
    // A key pressed outside the room (the Settings modal over it, a dropdown's
    // list, which lives on body) is not the room's to answer.
    const away = e.target !== document.body && e.target !== document.documentElement && !root.contains(e.target) && !e.target.closest?.('.cv-composer');
    if (e.key === 'Tab' && e.shiftKey && !inField && !away) {
      e.preventDefault();
      const i = MODES.indexOf(s.mode);
      setMode(s, MODES[(i + 1) % MODES.length]);
      return;
    }
    const req = openRequest(s);
    // Escape is first for whatever it was pressed in: an IME composition being
    // cancelled, an open dropdown or its "Another model…" field, a form field,
    // a drawer, anything outside the room. As a capture listener this ran
    // before all of them, so closing a dropdown stopped the turn or declined
    // the card. Only the composer ("Esc to stop"), while it speaks to the
    // coder, and the room itself stop the coder or decline its card; in a
    // card's own note it declines that card with what was typed, as its
    // Decline button does.
    if (e.key === 'Escape') {
      if (e.isComposing || e.keyCode === 229) return;
      if (mic.release) { e.preventDefault(); stopMic(); return; }     // the microphone first: it is the thing most plainly "on"
      if (panel.open) { e.preventDefault(); closePanel(true); return; }
      if (e.target.classList?.contains('pm-note')) { declineWithNote(s, e); return; }
      if (away || (isComposer ? talkTo === 'orion' && !!companion() : !!e.target.closest?.('input, select, textarea, .gs.open, .cv-drawer'))) return;
      if (req && req.kind !== 'question') { e.preventDefault(); ctx.answerPermission(req, 'deny', 'once'); return; }
      if (s.state === 'running' || s.state === 'waiting') { e.preventDefault(); interrupt(s); return; }
      // Esc Esc, the coder at rest and nothing typed: back to an earlier
      // message, as in Claude Code
      if (!(dockUi?.ta?.value || '').trim() && s.state !== 'ended') {
        const t = Date.now();
        if (t - escAt < 600) { escAt = 0; e.preventDefault(); openBack(s); return; }
        escAt = t;
      }
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key === '.') { e.preventDefault(); interrupt(s); return; }
    // Enter in the composer is send() — which answers the card itself when empty.
    if (e.key === 'Enter' && req && req.kind !== 'question' && req.door !== 'push' && !inField && !isComposer && !away && !e.shiftKey) {
      e.preventDefault();
      ctx.answerPermission(req, 'allow', 'once');
    }
  }

  // The card whose note Escape was pressed in, declined with what was typed.
  function declineWithNote(s, e) {
    const uid = Number(e.target.closest?.('.it')?.dataset.uid);
    for (const it of s.byKey.values()) {
      if (it.uid !== uid || it.resolved || !/^(permission|plan)$/.test(it.kind)) continue;
      e.preventDefault();
      ctx.answerPermission(it, 'deny', 'once', String(e.target.value || '').trim());
    }
  }

  // --- home: connect, choose a folder, choose a mode ----------------------------------------
  // Home is drawn again only when something it shows has changed. Every engine
  // event (each line of an install's output, a consent coming and going, each
  // hello) used to rebuild it, which threw away what was typed in the GitHub
  // search and reset the folder list's scroll. Home's own changes go through
  // redrawHome(); everything else is compared with what is on screen first.
  let homeRev = 0;
  let homeSig = '';
  let homeFor = null; // the element homeSig was drawn into (a new one after close/open)
  function redrawHome() { homeRev++; renderHome(); }

  function renderHome() {
    if (!ui || currentSession()) return;
    // fewer running than when it refused (one stopped here, or ended on its
    // own): there is room, and the refusal and its list are out of date
    if (home.full && runningSessions().length < home.full) { home.full = 0; home.error = null; }
    // the tool a start was turned away for is ready now (signed in since, in
    // a terminal): the refusal above the folders is out of date as well. Only
    // once it has been seen waiting on its setup since the refusal: the list
    // of tools held here can be older than the refusal (the engine says so on
    // its stream as it refuses, and the answer may come first), and a tool
    // listed ready then would have taken the refusal away as it was drawn.
    const stuck = home.errorFor ? S.providers.find((p) => p.id === home.errorFor.tool) : null;
    if (stuck && needsSetup(stuck)) home.errorFor.seen = true;
    else if (stuck && home.errorFor.seen) { if (home.error === home.errorFor.text) home.error = null; home.errorFor = null; }
    ui.scroll.hidden = true;
    ui.homeEl.hidden = false;
    ui.dock.hidden = true;
    const down = isDown();
    const sig = [homeRev, home.screen, home.pending ? 1 : 0, home.continuing ? 1 : 0, home.wantsFolders ? 1 : 0, home.pairing?.status || '', S.conn, hello ? 1 : 0, transport?.kind || '', transport?.port || '', down,
      plan.rev, plan.waiting ? 1 : 0, draft.trim() ? 1 : 0, attachments.length ? attachVer : 0, companion()?.name || '',
      home.full ? runningSessions().map((x) => `${x.sid}:${x.state}:${x.waiting}:${x.title}`).join() : '',
      JSON.stringify(S.providers), JSON.stringify(S.recent)].join('|');
    if (sig === homeSig && homeFor === ui.homeEl && ui.homeEl.firstChild) return;
    homeSig = sig;
    homeFor = ui.homeEl;
    swap(ui.homeEl, homeScreen(down));
    pourIn(ui.homeEl);   // the planning card's microphone and send
    // "Continue in …" answers Enter — unless the person is typing somewhere.
    const cont = ui.homeEl.querySelector('.ob-continue');
    if (cont && !document.activeElement?.closest?.('input, textarea, select, [contenteditable]')) cont.focus({ preventScroll: true });
  }

  function homeScreen(down) {
    if (home.pairing) return ob.pairingScreen(home.pairing, { retry: (code) => autoPair({ port: home.pairing.port, code }), back: () => { home.pairing = null; redrawHome(); } });
    // Planning needs no engine — that is the point of it — so the card rides
    // under the setup screens too: think it through while y3kode is not here.
    const withPlan = (screen) => { const card = planCard(); return card ? h('div', screen, h('div.cv-center.cv-wide.cv-planwrap', card)) : screen; };
    if (!transport || S.conn === 'off' || S.conn === 'unpaired') return withPlan(ob.firstRun({ unpaired: S.conn === 'unpaired' }));
    if (down) return withPlan(ob.notRunning({ transport }));
    if (S.conn === 'connecting' && !hello) return h('div.cv-center', h('div.th-shimmer', 'Connecting to y3kode on this computer…'));
    if (home.continuing) return h('div.cv-center', h('div.th-shimmer', 'Picking up where we were…'));
    if (home.screen === 'browse') return browseScreen();
    if (home.screen === 'github') return githubScreen();
    if (home.screen === 'mode' && home.pending) return modeScreen();
    return folderScreen();
  }

  // The engine is not there: a companion that has stopped answering (at once
  // if it never answered, after 3 s if it did), or the app's engine that did not start.
  function isDown() {
    if (transport?.kind === 'desktop') return S.conn === 'offline';
    if (transport?.kind !== 'companion' || (S.conn !== 'reconnecting' && S.conn !== 'offline')) return false;
    return !hello || (downAt > 0 && Date.now() - downAt >= 3000);
  }

  function hero(title, sub) {
    return h('div.cv-hero', h('div.cv-heromark', icon('laptop')), h('h2.cv-title', title), sub ? h('p.cv-sub', sub) : null);
  }

  // A pairing is saved (y3k-code:pair): connect with it, dropping whatever was
  // trying before (a companion on a port nobody answers any more).
  function usePairing() {
    ob.paired();
    home.pairing = null;
    transport?.close();
    transport = null;
    hello = null;
    downAt = 0;
    connect();
    redrawHome();
  }

  // Arriving from the engine's own link (…/#y3k-code=<port>-<code>). If this
  // browser's saved token still works there, that is all it takes; otherwise
  // pair with the link's code. The pairing screen goes up at once, before
  // open() draws home, so it is what the person sees.
  function pairFromLink() {
    const pend = pendingPairing();
    if (!pend) return;
    if (transport?.kind === 'desktop') { clearPending(); return; }
    const token = savedPairing()?.token;
    if (!token) { autoPair(pend); return; }
    const at = home.pairing = { status: 'probing', port: pend.port, code: pend.code };
    probe(pend.port, { token }).then((e) => {
      if (home.pairing !== at) return;
      if (e?.paired) { clearPending(); movePairing(pend.port, token); usePairing(); return; }
      autoPair(pend);
    });
  }

  async function autoPair(p) {
    clearPending();
    const at = home.pairing = { status: 'probing', port: p.port, code: p.code };
    redrawHome();
    if (!(await probe(p.port))) {
      if (home.pairing === at) { home.pairing = { status: 'error', port: p.port, code: p.code, msg: 'y3kode is not answering on this computer. Is it still running?' }; redrawHome(); }
      return;
    }
    if (home.pairing === at) await doPair(p.port, p.code);
  }

  // The engine asks the person on their computer before it hands over a token
  // (unless the code came with the command they ran: then that was the yes).
  async function doPair(port, code) {
    const at = home.pairing = { status: 'asking', port, code };
    redrawHome();
    const r = await pair(port, code, { by: getAccount()?.id || null });   // whose pairing it is (transport.js)
    // A yes is a yes even if they went Back meanwhile: the token is saved.
    if (r.ok) { usePairing(); return true; }
    if (home.pairing === at) { home.pairing = { status: 'error', port, code, msg: r.error, http: r.status || 0 }; redrawHome(); }
    return false;
  }

  // The tool new sessions use: the one last picked here (this browser keeps
  // it), else the one the last folder used, else Claude Code.
  function chosenProvider() {
    const want = home.provider || pref('y3k-code:provider') || S.recent[0]?.provider || 'claude';
    return !S.providers.length || S.providers.some((p) => p.id === want) ? want : 'claude';
  }

  function folderScreen() {
    const known = S.providers;
    const chosen = chosenProvider();
    const tool = known.find((p) => p.id === chosen) || null;
    const recent = h('div.cv-folders');
    for (const f of S.recent) {
      const b = h('button.cv-folderrow', { type: 'button', title: f.path },
        icon('folder'), h('span.cv-fname', f.name || folderName(f.path)), h('span.cv-fpath.muted', f.path),
        f.mode ? h('span.cv-modehint.m-' + f.mode, MODE_INFO[f.mode]?.label) : null, h('span.muted.cv-small', f.lastUsed ? timeAgo(f.lastUsed) : ''));
      b.addEventListener('click', () => chooseFolder(f.path));
      recent.appendChild(b);
    }
    const gh = h('button.btn', { type: 'button' }, icon('github'), ' From GitHub…');
    gh.addEventListener('click', () => { home.screen = 'github'; home.gh = null; home.ghTyped = undefined; loadRepos(''); });
    const browse = h('button.btn.cv-pick' + (S.recent.length ? '' : '.btn-allow'), { type: 'button' }, icon('folder'), ' Choose a folder…');
    // In the desktop app the OS's own picker chooses (the page never names the
    // path); in a browser, a list of the folders in your home folder.
    browse.addEventListener('click', async () => {
      if (transport?.kind === 'desktop') { afterOpen(await cmd({ cmd: 'workspace.pick' })); return; }
      home.screen = 'browse'; home.browse = null; loadBrowse(null);
    });
    const provider = h('select.cv-select', { 'aria-label': 'Coding tool' });
    for (const p of known) {
      const st = authOf(p);
      const why = p.ready === false ? ' — soon' : st === 'not-installed' ? ' — not installed' : st === 'checking' ? ' — checking…'
        : st === 'signed-out' ? ' — sign in first' : st === 'needs-key' ? ' — needs a key' : '';
      const op = h('option', { value: p.id, disabled: p.ready === false }, `${p.label}${why}`);
      if (p.id === chosen) op.selected = true;
      provider.appendChild(op);
    }
    provider.addEventListener('change', () => { home.provider = provider.value; home.gateFor = null; pref('y3k-code:provider', provider.value); redrawHome(); });

    // Sign in (or install, or — for open models — add a key) BEFORE picking a
    // folder and a mode, not after both have been picked and the start failed.
    const gateTool = known.find((p) => p.id === home.gateFor) || tool;
    const gate = gateTool && needsSetup(gateTool) ? ob.toolGate(gateTool) : null;
    // One click back to work: the last folder, with the tool and mode it had.
    const last = S.recent[0];
    const lastTool = last ? known.find((p) => p.id === (last.provider || chosen)) || null : null;
    const cont = last && !gate && !(lastTool && needsSetup(lastTool))
      ? ob.continueButton({ folder: last.name || folderName(last.path), tool: AGENT_NAME[lastTool?.id] || lastTool?.label || AGENT_NAME[chosen] || chosen,
        mode: last.mode ? MODE_INFO[last.mode]?.label : null, fresh: home.wantsFolders, onGo: () => chooseFolder(last.path, lastTool?.id || chosen) })
      : null;
    const noneReady = !gate && known.length > 0 && known.every((p) => p.ready === false || p.installed === false);
    return h('div.cv-center.cv-wide', hero('Where are we working?', 'Pick a folder on your computer. The first time, you are asked there to trust it.'),
      home.error ? h('div.cv-note.err', home.error) : null,
      home.full ? fullList() : null,
      gate,
      draft.trim() ? h('div.cv-note', icon('send'), ' A prompt is waiting in the message box for the coder.') : null,
      // pictures with no conversation on screen (dropped here, or left in the box): they go with the next one's first message
      attachments.length ? h('div.cv-note.cv-waitpics', attachChips(), h('span', attachments.length === 1
        ? (files().length ? 'A file is waiting to go with your first message to the coder.' : 'A picture is waiting to go with your first message to the coder.')
        : `${attachments.length} ${files().length ? 'attachments' : 'pictures'} are waiting to go with your first message to the coder.`)) : null,
      noneReady ? h('div.cv-note.warn', 'No coding tool is on this computer yet. ', linkBtn('Set one up', () => toggleDrawer('providers'))) : null,
      cont ? h('div.ob-controw', cont) : null,
      // what this screen is for comes first; thinking it through first is below it (24 Dec 2026: on a laptop's window a
      // newcomer saw the plan, and "Choose a folder" was under the edge)
      h('div.cv-card', h('div.cv-cardhead', h('b', S.recent.length ? 'Recent' : 'Your first folder'), h('span.cv-grow'), h('span.cv-sel', 'with ', glassSelect(provider))),
        S.recent.length ? recent : null, h('div.cv-acts', gh, browse)),
      planCard());
  }

  const linkBtn = (label, fn) => { const b = h('button.cv-link', { type: 'button' }, label); b.addEventListener('click', fn); return b; };

  // The sessions running, each with its Stop (see start, too-many): what it is
  // called, its folder, and its light (green at rest, pulsing while it works,
  // amber while it waits on you).
  const runningSessions = () => S.order.map((sid) => S.sessions.get(sid)).filter((x) => x && x.state !== 'ended' && !x.closing);
  function fullList() {
    const rows = runningSessions().map((x) => {
      const stop = h('button.btn', { type: 'button', 'aria-label': `Stop ${x.title || folderName(x.cwd) || 'this session'}` }, 'Stop');
      stop.addEventListener('click', async () => { if (await stopSession(x)) redrawHome(); });
      return h('div.cv-fullrow', h('i.cv-live.' + (x.waiting ? 'ask' : x.state === 'running' ? 'run' : 'ok')),
        h('span.cv-fulltitle', x.hands ? `${handsName()}'s hands` : x.title || 'new session'), h('span.muted.cv-small', `${AGENT_NAME[x.provider] || x.provider} · ${folderName(x.cwd)}`), stop);
    });
    return rows.length ? h('div.cv-card.cv-full', rows) : null;
  }

  async function loadBrowse(path) {
    const r = await cmd({ cmd: 'workspace.browse', path: path || undefined });
    home.browse = r.ok ? r : { error: r.error, entries: [] };
    redrawHome();
  }

  function browseScreen() {
    const b = home.browse;
    if (!b) return h('div.cv-center', h('span.th-shimmer', 'Reading your folders…'));
    const crumbs = h('div.cv-crumbs');
    if (b.path) {
      const rel = b.home && b.path.startsWith(b.home) ? b.path.slice(b.home.length) : b.path;
      const parts = rel.split(/[\\/]/).filter(Boolean);
      const homeBtn = h('button.cv-crumb', { type: 'button' }, '~');
      homeBtn.addEventListener('click', () => loadBrowse(b.home));
      crumbs.appendChild(homeBtn);
      let acc = b.home || '';
      for (const part of parts) {
        acc += '/' + part;
        const target = acc;
        const c = h('button.cv-crumb', { type: 'button' }, part);
        c.addEventListener('click', () => loadBrowse(target));
        crumbs.append(h('span.muted', '/'), c);
      }
    }
    const list = h('div.cv-folders.cv-browse');
    if (b.parent) { const up = h('button.cv-folderrow', { type: 'button' }, icon('chevron', 'flip'), h('span.cv-fname', '..')); up.addEventListener('click', () => loadBrowse(b.parent)); list.appendChild(up); }
    const rows = [];
    for (const e of b.entries || []) {
      const row = h('button.cv-folderrow', { type: 'button' }, icon('folder'), h('span.cv-fname', e.name), e.git ? h('span.cv-branch', icon('branch'), 'git') : null);
      row.addEventListener('click', () => loadBrowse(e.path));
      list.appendChild(row);
      rows.push([String(e.name).toLowerCase(), row, e.path]);
    }
    // Type to find (24 Dec 2026: a hundred folders side by side was a long scroll the first time). Rows
    // that do not hold what is typed are hidden where they stand, and Enter opens the one that is left (or the one
    // named exactly, while longer names still hold it). What is typed lives on this listing, so a redraw keeps it
    // and the folder stepped into begins empty.
    const find = rows.length ? h('input.cv-keyin', { type: 'search', placeholder: 'type to find a folder', value: b.find || '', autocomplete: 'off', spellcheck: false, 'aria-label': 'Find a folder' }) : null;
    const left = () => { const q = find.value.trim().toLowerCase(); return q ? rows.filter(([name]) => name.includes(q)) : rows; };
    const sift = () => { const keep = new Set(left()); for (const r of rows) r[1].hidden = !keep.has(r); };
    if (find) {
      find.addEventListener('input', () => { b.find = find.value; sift(); });
      find.addEventListener('keydown', (ev) => {
        if (ev.key !== 'Enter') return;
        const q = find.value.trim().toLowerCase(), l = left();
        const one = !q ? null : l.find(([name]) => name === q) || (l.length === 1 ? l[0] : null);
        if (one) loadBrowse(one[2]);
      });
      sift();
      // the keys go to it without a click, where there is a keyboard (on a phone it would raise one over the list)
      if (typeof matchMedia === 'function' && matchMedia('(pointer: fine)').matches) setTimeout(() => { if (find.isConnected && !document.activeElement?.closest?.('input, textarea, select, [contenteditable]')) find.focus({ preventScroll: true }); }, 50);
    }
    const use = h('button.btn.btn-allow', { type: 'button', disabled: !b.path || b.path === b.home }, 'Use this folder');
    use.addEventListener('click', () => chooseFolder(b.path));
    const back = h('button.btn', { type: 'button' }, 'Back');
    back.addEventListener('click', () => { home.screen = 'folders'; redrawHome(); });
    return h('div.cv-center.cv-wide', h('div.cv-card', crumbs, find ? h('div.cv-keyrow', find) : null, b.error ? h('div.cv-note.err', b.error) : null, list, h('div.cv-acts', back, use)));
  }

  // `provider`: the tool this folder should open with — "Continue" passes the
  // one it used last; everything else takes the one chosen on the folder screen.
  async function chooseFolder(path, provider) {
    home.error = null;
    afterOpen(await cmd({ cmd: 'workspace.open', path }), provider);
  }

  async function afterOpen(r, provider) {
    if (r.code === 'cancelled') return;
    if (!r.ok) { home.error = r.code === 'declined' ? 'Not trusted — nothing was started.' : r.error; home.screen = 'folders'; redrawHome(); return; }
    home.pending = { path: r.path, name: r.name, findings: r.findings || [], mode: r.mode, provider: provider || chosenProvider() };
    // ONE CONVERSATION (CODE.md line 8): the folder's conversation goes on
    // when it has one with this tool (continueIn); a new one begins only when
    // it has none — or by the person's word (/clear, /new brought the
    // folders: wantsFolders).
    if (!home.wantsFolders && await continueIn(r.path, home.pending.provider)) {
      home.pending = null; home.screen = 'folders'; home.error = null; homeRev++;
      return;
    }
    if (r.mode) return start(r.mode);
    home.screen = 'mode';
    redrawHome();
  }

  function modeScreen() {
    const p = home.pending;
    const prov = S.providers.find((x) => x.id === (p.provider || chosenProvider()));
    const offered = prov?.modes || MODES;
    const cards = MODES.map((m) => {
      const can = offered.includes(m);
      const b = h('button.cv-modecard.m-' + m + (m === 'ask' ? '.rec' : ''), { type: 'button', disabled: !can }, h('b', MODE_INFO[m].long), h('span', can ? MODE_INFO[m].hint : `Not available with ${prov?.label || 'this tool'} — its only "auto" would skip every permission.`), m === 'ask' ? h('i.cv-rec', 'a good start') : null);
      b.addEventListener('click', () => start(m));
      return b;
    });
    const back = h('button.btn', { type: 'button' }, 'Back');
    back.addEventListener('click', () => { home.screen = 'folders'; home.pending = null; redrawHome(); });
    return h('div.cv-center.cv-wide', hero(`How much may it do on its own in ${p.name}?`, 'You can change this any time (Shift+Tab). y3kode remembers it for this folder.'),
      p.findings.length ? h('div.cv-note.warn', h('b', 'This folder can change how coding tools behave: '), p.findings.map((f) => `${f.file} (${f.detail})`).join('; ')) : null,
      h('div.cv-modecards', cards), h('div.cv-acts', back));
  }

  async function start(mode) {
    const p = home.pending;
    if (!p) return;
    const provider = p.provider || chosenProvider();
    const r = await cmd({ cmd: 'session.start', provider, cwd: p.path, mode });
    if (!r.ok && r.code === 'mode-unavailable') { home.error = r.error; home.screen = 'mode'; redrawHome(); return; }
    // AS MANY AS IT RUNS AT ONCE: not a dead end. The sessions running are
    // listed under the refusal (fullList), each with a Stop, so one can be
    // stopped from here instead of restarting y3kode. (The page's own list:
    // every hello reads the engine's live sessions in, and asking for one now
    // would put the newest on screen, over this.)
    if (!r.ok && r.code === 'too-many') {
      home.full = runningSessions().length;
      home.error = 'y3kode is running as many sessions as it can at once.' + (home.full ? ' Stop one here, then choose the folder again.' : '');
      home.screen = 'folders';
      redrawHome();
      return;
    }
    if (!r.ok) {
      home.error = refusedWhy(r, 'It did not start.', provider);
      home.screen = 'folders';
      // Not signed in, not installed, no key: the folder screen puts that
      // tool's own steps first (onboard.toolGate) — no drawer to go hunting in.
      // (`errorFor`: whose setup the line above is about, so it goes when
      // that tool is ready: lookAgain.)
      if (/key|sign|login|auth|install/i.test(r.code || '')) { home.gateFor = provider; home.errorFor = { tool: provider, text: home.error }; }
      redrawHome();
      return;
    }
    home.pending = null;
    home.screen = 'folders';
    home.error = null;
    home.errorFor = null;
    home.full = 0;
    home.gateFor = null;
    // Home is out of sight now; the error and the gate it showed are gone, so
    // the next time it is shown ("+", a session ending) it is drawn afresh
    // rather than kept as it was.
    homeRev++;
    // Its session.started may have put it on screen already, and the person
    // may have moved on since (/clear, /new) while this answer was on its
    // way. Then the answer must not pull a stopped or left session back over
    // what they chose.
    // (Its session.started puts it on screen from home, so once that has come,
    // a different session on screen, or none, is the person's own choice.)
    const it = S.sessions.get(r.sid);
    if (it && (it.closing || it.ended || S.active !== r.sid)) { renderChrome(); return; }
    S.active = r.sid;
    askForNote(r.sid);
    if (!S.sessions.has(r.sid)) apply(S, { sid: r.sid, type: 'session.started', provider, cwd: p.path, mode }, { replay: true });
    rebuildTranscript();
    renderChrome();
    setTimeout(() => ui?.dock.querySelector('.cv-input')?.focus(), 50);
  }

  // --- drawers: providers and keys, connectors, changes, activity -----------------------------
  let drawerKind = null;
  function toggleDrawer(kind) {
    if (!ui) return;
    drawerKind = drawerKind === kind ? null : kind;
    ui.drawer.hidden = !drawerKind;
    if (drawerKind === 'providers') renderProviders();
    if (drawerKind === 'changes') renderChanges();
    if (drawerKind === 'connectors') renderConnectors();
    if (drawerKind === 'activity') renderActivity();
    if (drawerKind === 'agents') renderAgents();
    if (drawerKind === 'checklist') renderChecklist();
  }

  // One list for the person's presence, kept on the site and changed by both; the drawer stays the same element, so a
  // line being written is still there when it is opened again.
  let planned = null;
  const LIST_ENGINE = '0.3.44';   // the y3kode whose coder has the list as a tool (orb.mjs LIST_TOOL)
  function renderChecklist() {
    planned ||= createChecklist({ ask: async (op) => (link?.list ? link.list(op) : null), name: () => companion()?.name || DEFAULT_PRESENCE_NAME, say: (m) => toast(m),
      // what the presence has of it now, or what is missing for it to have it
      note: () => { const who = companion()?.name; return !who ? '' : !versionAtLeast(hello?.version, LIST_ENGINE) ? `${who} can use this list too with y3kode ${LIST_ENGINE}: update y3kode.`
        : !selfOn() ? `${who} can use this list too when it codes here as itself: the coding tools drawer turns that on.` : `${who} has this list too: it reads it, adds what it plans and marks what is done.`; },
      changed: () => { selfData = null; },   // the next conversation is told of the list as it is
      close: () => { if (drawerKind === 'checklist') toggleDrawer('checklist'); } });
    swap(ui.drawer, drawerHead('Checklist'), planned.el);
    planned.show();
  }

  function drawerHead(title) {
    const x = h('button.cv-iconbtn', { type: 'button', title: 'Close' }, icon('close'));
    x.addEventListener('click', () => toggleDrawer(drawerKind));
    return h('div.cv-drawerhead', h('b', title), h('span.cv-grow'), x);
  }

  // A claude.ai/code session: open it there, or copy it here with teleport in a
  // terminal (then it appears above, and continues like any local session).
  function cloudBox() {
    const inp = h('input.cv-keyin', { type: 'url', placeholder: 'https://claude.ai/code/session_…', 'aria-label': 'Cloud session link' });
    const out = h('div.cv-cloudout');
    const go = h('button.btn', { type: 'button' }, 'Check');
    go.addEventListener('click', async () => {
      const s = currentSession();
      const r = await cmd({ cmd: 'cloud.check', ref: inp.value.trim(), cwd: s?.cwd || undefined });
      if (!r.ok) { swap(out, h('div.cv-note.err', r.error)); return; }
      swap(out,
        h('ul.todos', r.checks.map((c) => h('li.todo.td-' + (c.ok ? 'completed' : 'pending'), h('span.td-box', c.ok ? icon('check') : null), h('span.td-text', c.text)))),
        h('div.cv-small', 'To copy it here, in a terminal', r.folder ? ` in ${r.folder}` : ' in a clean clone of its repository', ':'),
        h('div.cv-cmdline', h('code.cm', r.teleport)),
        h('div.cv-acts', h('a.cv-link', { href: r.url, target: '_blank', rel: 'noopener noreferrer' }, 'open it on claude.ai')));
    });
    return h('div.cv-prov', h('b', 'A session from claude.ai'), h('div.cv-keyrow', inp, go), out);
  }

  // --- GitHub: their repositories, cloned onto this computer -------------------------------
  async function loadRepos(q) {
    home.gh = { loading: true, q };
    redrawHome();
    const r = await cmd({ cmd: 'github.repos', q: q || undefined });
    home.gh = r.ok ? { repos: r.repos, q } : { error: r.error, code: r.code, q };
    if (home.screen === 'github') redrawHome();
  }

  function githubScreen() {
    const g = home.gh || {};
    // What is typed lives in home, so a redraw (a repository list arriving)
    // puts it back rather than the last query searched.
    const q = h('input.cv-keyin', { type: 'search', placeholder: 'your repositories — or search GitHub', value: home.ghTyped ?? g.q ?? '', 'aria-label': 'Search GitHub' });
    q.addEventListener('input', () => { home.ghTyped = q.value; });
    q.addEventListener('keydown', (e) => { if (e.key === 'Enter') loadRepos(q.value.trim()); });
    const list = h('div.cv-folders.cv-browse');
    for (const r of g.repos || []) {
      const row = h('button.cv-folderrow.cv-repo', { type: 'button', title: r.description || r.repo },
        icon('github'), h('span.cv-fname', r.repo), h('span.cv-fpath.muted', r.description || ''), r.private ? h('span.cv-pstate', 'private') : null, h('span.muted.cv-small', r.language || ''));
      row.addEventListener('click', () => cloneRepo(r.repo));
      list.appendChild(row);
    }
    const back = h('button.btn', { type: 'button' }, 'Back');
    back.addEventListener('click', () => { home.screen = 'folders'; redrawHome(); });
    return h('div.cv-center.cv-wide', hero('From GitHub', 'Cloned into ~/y3k-code with your own GitHub sign-in (gh). You trust it on your computer before anything runs there.'),
      h('div.cv-card', h('div.cv-keyrow', q, (() => { const b = h('button.btn', { type: 'button' }, 'Search'); b.addEventListener('click', () => loadRepos(q.value.trim())); return b; })()),
        g.loading ? h('div.th-shimmer', 'Asking GitHub…') : g.error ? h('div.cv-note.warn', g.error) : list,
        home.cloning ? h('div.cv-note', h('span.th-shimmer', `Cloning ${home.cloning}…`)) : null,
        h('div.cv-acts', back)));
  }

  async function cloneRepo(repo) {
    if (home.cloning) return;
    home.cloning = repo;
    redrawHome();
    const r = await cmd({ cmd: 'github.clone', repo });
    home.cloning = null;
    if (!r.ok) { home.gh = { ...(home.gh || {}), error: r.error }; redrawHome(); return; }
    toast(`cloned into ${r.path}`);
    chooseFolder(r.path); // the trust card, with whatever the repository carries
  }

  // --- the folder's changes -------------------------------------------------------------------
  async function renderChanges(path) {
    const s = currentSession();
    if (!s) return;
    const files = s.git?.files || [];
    const list = h('div.cv-hist', files.map((f) => {
      const b = h('button.cv-histrow.cv-change', { type: 'button' }, h('span', h('code.cm.cv-st.st-' + (f.conflict ? 'conflict' : f.work === '?' ? 'new' : f.work === 'D' || f.index === 'D' ? 'del' : 'mod'), f.conflict ? 'conflict' : f.work === '?' ? 'new' : (f.index !== '.' ? f.index : f.work)), ' ', f.path));
      b.addEventListener('click', () => renderChanges(f.path));
      return b;
    }));
    // (no git status at all: not a repository, or git could not read it)
    const body = [drawerHead(`Changes on ${s.branch || 'this folder'}`), files.length ? list : h('div.muted.cv-small', s.git ? 'Nothing uncommitted.' : 'There is no git status for this folder, so there are no changes to list.')];
    swap(ui.drawer, body);
    if (!path) return;
    const r = await cmd({ cmd: 'git.diff', cwd: s.cwd, path });
    if (drawerKind !== 'changes') return;
    const shown = r.ok && r.files?.length ? r.files.map((d) => renderDiff({ ...d, ...countOf(d.hunks) }, { header: true })) : [h('div.muted.cv-small', r.ok ? 'New file — not tracked yet, so there is nothing to compare it with.' : r.error)];
    swap(ui.drawer, ...body, h('div.cv-diffs', shown));
  }
  const countOf = (hunks = []) => { let added = 0; let removed = 0; for (const hk of hunks) for (const l of hk.lines) { if (l[0] === '+') added++; else if (l[0] === '-') removed++; } return { added, removed }; };

  // --- connectors -------------------------------------------------------------------------------
  async function renderConnectors() {
    const s = currentSession();
    const r = await cmd({ cmd: 'mcp.list' });
    if (drawerKind !== 'connectors') return;
    const mine = (r.servers || []).map((c) => {
      const rm = h('button.cv-link', { type: 'button' }, 'remove');
      rm.addEventListener('click', async () => { const x = await cmd({ cmd: 'mcp.remove', name: c.name }); if (!x.ok) toast(x.error); renderConnectors(); });
      return h('div.cv-prov', h('div.cv-provhead', icon('plug'), h('b', c.name), h('span.muted.cv-small', c.transport), h('span.cv-grow'), rm),
        h('div.cv-cmdline', h('code.cm', c.command ? [c.command, ...(c.args || [])].join(' ') : c.url)),
        c.env.length || c.headers.length ? h('div.muted.cv-small', `with ${[...c.env, ...c.headers].join(', ')} set`) : null);
    });
    const live = (s?.mcp || []).map((m) => {
      const on = m.status !== 'disabled';
      const t = h('button.cv-link', { type: 'button' }, on ? 'turn off' : 'turn on');
      t.addEventListener('click', async () => { const x = await cmd({ cmd: 'mcp.toggle', sid: s.sid, name: m.name, enabled: !on }); if (!x.ok) toast(x.error); });
      const re = h('button.cv-link', { type: 'button' }, 'reconnect');
      re.addEventListener('click', async () => { const x = await cmd({ cmd: 'mcp.reconnect', sid: s.sid, name: m.name }); if (!x.ok) toast(x.error); });
      return h('div.cv-histrow', h('span', h('i.cv-live.' + (m.status === 'connected' ? 'ok' : m.status === 'failed' ? 'off' : 'run')), ' ', h('b', m.name), h('span.muted.cv-small', ` ${m.status}${m.source ? ' · ' + m.source : ''}`)), s.state !== 'ended' ? h('span', t, ' · ', re) : null);
    });
    // add one: a command it runs, or an address it connects to
    const name = h('input.cv-keyin', { placeholder: 'name', maxlength: 64 });
    const kind = h('select.cv-select.cv-keyin', h('option', { value: 'stdio' }, 'runs a command'), h('option', { value: 'http' }, 'at an address'));
    const what = h('input.cv-keyin', { placeholder: 'npx -y @modelcontextprotocol/server-github   or   https://…', maxlength: 2000 });
    const secret = h('input.cv-keyin', { placeholder: 'KEY=value (optional — kept on your computer)', type: 'password', autocomplete: 'off' });
    const add = h('button.btn', { type: 'button' }, 'Add');
    add.addEventListener('click', async () => {
      const [k, ...v] = secret.value.split('=');
      const extra = secret.value.includes('=') ? { [k.trim()]: v.join('=').trim() } : {};
      const parts = what.value.trim().split(/\s+/);
      const body = kind.value === 'stdio'
        ? { cmd: 'mcp.add', name: name.value.trim(), transport: 'stdio', command: parts[0] || '', args: parts.slice(1), env: extra }
        : { cmd: 'mcp.add', name: name.value.trim(), transport: 'http', url: what.value.trim(), headers: extra };
      add.disabled = true; add.textContent = 'Asking on your computer…';
      const x = await cmd(body);
      if (!x.ok) toast(x.error); else toast(x.note || 'added');
      renderConnectors();
    });
    swap(ui.drawer, drawerHead('Connectors'),
      s?.mcp?.length ? [h('div.cv-small.muted', 'In this session'), h('div.cv-hist', live)] : null,
      h('div.cv-small.muted', 'Added here — new sessions get them (your own coding-tool settings still apply too)'),
      mine.length ? mine : h('div.muted.cv-small', 'None yet.'),
      h('div.cv-prov', h('b', 'Add a connector'), h('div.cv-keyrow', name, glassSelect(kind)), what, secret, h('div.cv-acts', add),
        h('div.muted.cv-small', 'You will be asked on your computer, with the exact command or address shown.')));
  }

  // --- the agent panel (0.3.18) -----------------------------------------------------------------------
  // Colin, 4 Nov: "if the user can't see what the ai is doing that leads to issues." Every Claude Code
  // session written to in the last half hour, its subagents, what each was asked and what it is doing
  // now; live = written in the last two minutes. It refreshes every 5 s while open, and stops when closed.
  const AGENTS_ENGINE = '0.3.18';
  let agentsTimer = 0;
  async function renderAgents() {
    clearTimeout(agentsTimer); agentsTimer = 0;
    if (drawerKind !== 'agents') return;
    if (!versionAtLeast(hello?.version, AGENTS_ENGINE)) {
      swap(ui.drawer, drawerHead('Agents'), h('div.muted.cv-small', `y3kode ${hello?.version || ''} cannot list agents yet — update y3kode (${AGENTS_ENGINE}).`));
      return;
    }
    const r = await cmd({ cmd: 'agents.list' }).catch(() => null);
    if (drawerKind !== 'agents') return;
    const list = r?.agents || [];
    const dot = (state) => h('span.cv-agentdot.' + state, { title: state });
    const nowLine = (feed) => { const f = (feed || []).at(-1); return f ? h('div.cv-agentnow', f.kind === 'tool' ? `${f.tool} · ${f.text}` : f.text) : null; };
    const role = (s) => s.role === 'burn' ? 'burn' : s.role === 'kode' ? `kode · ${s.title}` : 'session';
    const live = list.filter((s) => s.state === 'live').length + list.reduce((n, s) => n + s.agents.filter((a) => a.state === 'live').length, 0);
    const rows = list.map((s) => h('div.cv-agent',
      h('div.cv-agenthead', dot(s.state), h('b', role(s)), h('span.muted.cv-small', ` · ${s.state} · ${ago(s.touched)} · ${s.sid.slice(0, 8)}`)),
      s.asked ? h('div.cv-agentasked', s.asked) : null,
      nowLine(s.now),
      ...s.agents.map((a) => h('div.cv-agent.sub',
        h('div.cv-agenthead', dot(a.state), h('b', a.description), h('span.muted.cv-small', ` · ${a.state} · ${ago(a.touched)}`)),
        a.state !== 'done' ? nowLine(a.now) : null))));
    swap(ui.drawer, drawerHead(`Agents · ${live} live`),
      h('div.muted.cv-small', 'Every Claude Code session on this computer written to in the last half hour, and the agents each started. Read from the transcripts on this computer; nothing leaves it.'),
      h('div.cv-agents', ...(rows.length ? rows : [h('div.muted', 'Nothing has run in the last half hour.')])));
    agentsTimer = setTimeout(renderAgents, 5000);
  }

  // --- what was done on this computer ----------------------------------------------------------------
  async function renderActivity() {
    const r = await cmd({ cmd: 'audit.tail', n: 200 });
    if (drawerKind !== 'activity') return;
    const say = (a) => {
      switch (a.kind) {
        case 'permission': return `${a.decision === 'allow' ? 'Allowed' : 'Declined'} ${a.tool}${a.scope && a.scope !== 'once' ? ` (${a.scope})` : ''}`;
        case 'tool.call': return `${a.tool}: ${String(a.input?.command || a.input?.file_path || a.input?.pattern || a.input?.url || '').slice(0, 120)}`;
        case 'consent': return `${a.allowed ? 'You allowed' : 'You declined'}: ${a.consent}`;
        case 'session.start': return `Started ${a.provider} in ${a.cwd} (${a.mode})`;
        case 'session.ended': return `Session ended (${a.reason})`;
        case 'mode.set': return `Mode → ${a.mode}`;
        default: return a.cmd ? `${a.kind}: ${a.cmd}` : a.kind;
      }
    };
    const rows = (r.entries || []).slice().reverse().map((a) => h('div.cv-actrow', h('span.muted.cv-small', new Date(a.at).toLocaleTimeString()), h('span', say(a))));
    swap(ui.drawer, drawerHead('Activity on this computer'), h('div.muted.cv-small', 'y3kode keeps this record on your computer for 30 days. It never leaves it.'), h('div.cv-acts-list', rows));
  }

  // Each coding tool as it stands on this computer: signed in, or the one
  // command that signs it in; installed, or how to install it. The rows are
  // onboard.toolRow — the same steps the folder screen shows before a start.
  function renderProviders() {
    const rows = S.providers.map((p) => ob.toolRow(p));
    const refresh = h('button.btn', { type: 'button' }, 'Check again');
    refresh.addEventListener('click', async () => { const r = await cmd({ cmd: 'provider.refresh' }); if (r.ok) { S.providers = r.providers; renderProviders(); redrawHome(); } });
    const unpair = transport?.kind === 'companion' ? h('button.cv-link', { type: 'button' }, 'Disconnect this browser') : null;
    unpair?.addEventListener('click', async () => { await transport.revoke(); transport.close(); transport = null; S.conn = 'off'; hello = null; toggleDrawer('providers'); redrawHome(); renderChrome(); });
    const comp = companion();
    const selfRow = comp && canSelf() ? h('div.cv-prov', h('div.cv-provhead', h('b', `${comp.name} codes as itself`), h('span.cv-grow'),
      (() => { const on = selfPref() === 'on'; const b = h('button.cv-link', { type: 'button' }, on ? 'turn off' : 'turn on'); b.addEventListener('click', () => { pref(selfKey(), on ? 'off' : 'on'); selfData = null; renderProviders(); }); return b; })()),
      h('div.muted.cv-small', `Its own memory (its tiers, newest journal lines and what it has noticed) goes with each conversation you begin or pick up here, to the coding tool and its maker, and it can keep a journal line or a noticing as it works, each shown with a strike for a day. Off: the coder works without it.`)) : null;
    const rememberRow = comp ? h('div.cv-prov', h('div.cv-provhead', h('b', `${comp.name} remembers your coding`), h('span.cv-grow'),
      (() => { const on = rememberOn() === 'on'; const b = h('button.cv-link', { type: 'button' }, on ? 'turn off' : 'turn on'); b.addEventListener('click', () => { pref('y3k-code:remember', on ? 'off' : 'on'); renderProviders(); }); return b; })()),
      h('div.muted.cv-small', `After each turn, one short line (what you asked, what was done, which files) goes to ${comp.name}'s memory on this site, so it knows what you have built when you talk to it anywhere here. Never the session, never the code.`)) : null;
    const notesRow = comp ? h('div.cv-prov', h('div.cv-provhead', h('b', `${comp.name}'s notes`), h('span.cv-grow'),
      (() => { const on = notesOn(); const b = h('button.cv-link', { type: 'button' }, on ? 'turn off' : 'turn on'); b.addEventListener('click', () => { pref('y3k-code:notes', on ? 'off' : 'on'); renderProviders(); }); return b; })()),
      h('div.muted.cv-small', `When a session starts, ${comp.name} writes the coder a short note from what it knows of you. You read it first; it goes only with your first message.`),
      pref('y3k-code:noteback') === 'always' ? h('div.cv-small', 'Lines back are sent without asking. ', (() => { const b = h('button.cv-link', { type: 'button' }, 'ask me again'); b.addEventListener('click', () => { pref('y3k-code:noteback', 'ask'); renderProviders(); }); return b; })()) : null) : null;
    swap(ui.drawer, drawerHead('Coding tools'),
      h('div.muted.cv-small', 'Each tool runs on its own sign-in, on this computer — y3kode starts the tool you signed into and never sees the sign-in. A key, where one is needed, stays on your computer and never reaches yearthreethousand.com.'),
      rows, selfRow, notesRow, rememberRow, h('div.cv-acts', refresh, unpair), cloudBox());
  }

  return {
    open, close,
    isOpen: () => !!root,
    needsYou: () => needsYou(S),
    // for the site: is anything running (the broadcast lock asks this)
    busy: () => liveSessions(S).length > 0,
    // a line said to the conversation from elsewhere on the site (social.kodeSay)
    // (both are kode's own: what the hands put off is picked up first, ownTurn)
    say: (text) => { ownTurn(); return sayFromSite(text); },
    // ...or said from the home screen and followed there, the room left shut (social.kodeRun, main.js homeRun)
    run: (text, onTick) => { ownTurn(); return runFromSite(text, onTick); },
    answer: (sid, requestId, decision) => answerFromSite(sid, requestId, decision),
    // ...and stopped from there, as Esc in the room stops it (the turn, never the session)
    stop: (sid) => cmd({ cmd: 'session.interrupt', sid }).then((r) => ({ ok: !!r?.ok, error: r?.error })),
    homeRunning: () => !!homeRun,
    // the presence's hands, reached for from its room (social.kodeHands, room-hands.js): a line for them, followed
    // there; their ask answered there, once; their turn stopped; where they are; and their conversation, shown here
    hands: (text, onTick) => handsFromRoom(text, onTick),
    handsAnswer: (requestId, decision) => handsAnswer(requestId, decision),
    handsStop: () => handsStop(),
    handsState: () => handsState(),
    showHands: () => showHands(),
    // a caption the house would have drawn over the room (main.js showCaption): a message here instead
    caption: (text, who) => caption(text, who),
    // the conversation as Markdown (/export), and the engine's hello, for the tests
    _markdown: (sid) => conversationMarkdown(S.sessions.get(sid)),
    _hello: (patch) => (patch ? (hello = { ...(hello || {}), ...patch }) : hello),
    _offer: () => (offer ? { ...offer } : null),
    _state: S,
    _plan: () => plan,
    _keep: () => S.keep,
    // scripts/code-smoke.mjs feeds made-up events through the same path as the
    // engine's, to watch the screen draw them
    _feed: (e) => onEvent(e),
    _cmd: (o) => cmd(o),   // tests: a command as the page sends it (One Orion: whose it is, and the memory with it)
    _bind: () => selfBind,
    _learnBind: () => learnBind(),
    _show: showSession,
    _forgetCatalog: () => { catalogClaude = null; },   // tests: ask the site's catalog again
  };
}

// Run fn on a task of its own, soon: a MessageChannel message (no 4ms clamp),
// or setTimeout where there is none. Used for the transcript's slices.
const later = (() => {
  if (typeof MessageChannel !== 'function') return (fn) => setTimeout(fn, 0);
  const ch = new MessageChannel();
  const q = [];
  ch.port1.onmessage = () => { const fn = q.shift(); if (fn) fn(); };
  return (fn) => { q.push(fn); ch.port2.postMessage(0); };
})();

function folderName(p) { return String(p || '').split(/[\\/]/).filter(Boolean).pop() || p || ''; }
// 0:07, 1:42, 1:03:09: the turn's own line, as a clock reads
export function clockOf(ms) {
  const t = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(t / 3600), mins = Math.floor(t / 60) % 60, secs = t % 60;
  const two = (n) => String(n).padStart(2, '0');
  return hrs ? `${hrs}:${two(mins)}:${two(secs)}` : `${mins}:${two(secs)}`;
}
// A REPLY, AS IT IS SAID ALOUD: the prose only. mask() swaps every code block,
// inline code span, link and path for a slot; the slots are dropped, and so is
// the markdown's punctuation. Cut at a sentence near MAX, and say so.
export function spokenProse(md, MAX = 600) {
  // a link is said by its words (its address is not); everything that is code is not said
  const { prose } = mask(String(md || '').replace(/\[([^\]\n]*)\]\([^)\s]+\)/g, '$1'));
  let t = prose.replace(/⟦\d+⟧/g, ' ')
    .split('\n').map((line) => {
      // a heading or a list item is a sentence of its own
      const l = line.replace(/^\s{0,3}#{1,6}\s+/, '').replace(/^\s*(?:[-*+]|\d+[.)])\s+/, '').trim();
      return l && l !== line.trim() && !/[.!?:;,…]$/.test(l) ? l + '.' : l;
    }).join(' ')
    .replace(/[*_~>|`]+/g, ' ')
    .replace(/\(\s*\)|\[\s*\]/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/([,.;:!?])(?:\s*[,.;:!?])+/g, '$1')
    .replace(/\s+/g, ' ').trim();
  if (t.length <= MAX) return t;
  const cut = t.slice(0, MAX);
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  return (end > MAX * 0.4 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, '') + '…') + ' The rest is on screen.';
}

// WHICH COMMANDS MATCH WHAT IS TYPED after "/": the exact name, then names
// that start with it, then an alias that does, then names that contain it,
// then descriptions that do. Claude Code's own before the rest at equal rank,
// then by name. Pure, so the test can hold it.
export function slashMatches(cmds, q) {
  const t = String(q || '').toLowerCase();
  const rank = (c) => {
    const n = c.name.toLowerCase();
    if (!t) return 1;
    if (n === t) return 0;
    if (n.startsWith(t)) return 1;
    if ((c.aliases || []).some((a) => String(a).toLowerCase().startsWith(t))) return 2;
    if (n.includes(t)) return 3;
    // (the room's own commands answer to their names and aliases only: a
    // description that merely contains the letters would crowd the coder's)
    if (!c.local && String(c.description || '').toLowerCase().includes(t)) return 4;
    return -1;
  };
  return (cmds || []).map((c) => [rank(c), c]).filter(([r]) => r >= 0)
    .sort((a, b) => a[0] - b[0] || (b[1].builtin ? 1 : 0) - (a[1].builtin ? 1 : 0) || a[1].name.localeCompare(b[1].name))
    .map(([, c]) => c);
}

// A model's id as the toolbar says it when the tool has not named it: the same
// words the composer's mark uses (maker.js modelName) — "claude-fable-5-1[1m]"
// is "Fable 5.1", never the raw id with its context-window suffix.
function prettyModel(m) { return modelName(m); }
