// Wiring. Turns input (voice or text) into a brain reply, then drives the body
// and the voice together so shape, color, and words land as one gesture.

import { watchShip } from './game/space/ashore.mjs';
import * as doorstep from './doorstep.js';
import { createBody } from './body.js';
import { createGfx, createStepNotice } from './gfx.js';
import { createEase } from './ease.js';
// A NAMESPACE, not a named import: gfx hands the liquid its profile through
// setMercuryQuality, and a named import of an export that is not there is a
// SyntaxError that takes the whole module graph down with it. Read off the
// namespace it is simply undefined, and the optional call below skips it.
import * as merc from './mercury-buttons.js';
import { createVoice, browserVoice, hearsHere, END_SILENCE_MS } from './voice.js';
import { createCamera } from './camera.js';
import { createSettings } from './settings.js';
import { setStood, setWatched, mayI, brokeIn, respondStream, openingStream, openThread, newThread, getBrainConfig, setBrainConfig, turnMark, cutShort, wentOn, keepKeyFor, canLive, nothingChosen, resetHistory, checkOwnBrain, keyFields, onOwnPlan, noteSpoken, recentTurns, noBrain, firstOffered, firstOn, firstYes, PROVIDER_FAILED, OWN_FAILED, ownFailedLine, whyLine, signOut, claimBrowser, accountHere, reloadPage, reloaded, strangerInWindow, keptForAccount } from './brain.js';
import { createAirden } from './airden.js';
import { ownChoiceFor, startOwnBrain, ownLive, roomPick, roomChosen, setRoomModel, SAME_AS_KODE, SAME_AS_KODE_LABEL, sameAsKodeLine, roomEffortPick, setRoomEffort, MODEL_KEYS, noteAnswered, answeredModel, heardModels, lookAgain, engineCmd, siteSetup, setOwnChoice } from './own-brain.js';
import { createWake, oneClickHere } from './openrouter.js';
import { consent, remembered } from './consent.js';
import { modelName, modelsFor } from './models.js';
import { createComputerUse, createComputerChat } from './computer.js';
import { createScreenCard } from './screen-card.js';
import { createModelMark, thinking, answeredBy, ownName } from './model-mark.js';
import { wireDownloadGlyph } from './download-glyph.js';
import { wireRoomChoice, ultraTitle, ultraNote } from './room-choice.js';
import { wireInert } from './inert-hidden.js';
import { detectPlatform } from './code/platform.js';
import { createSpeedReadout } from './speed.js';
import { createVersionWatch, newVersionNote } from './ship.js';
import { createDoor } from './door.js';
import { createSocial } from './social.js';
import { createBack } from './back.js';
import { arrival, INVITATION } from './arrive.mjs';
import { becomes, OFFERS, spelled } from './wardrobe.mjs';
import { createTend, REFUSED } from './tend.js';
import { createMusic, nowPlayingLine } from './music.js';
import { createReader } from './reader.js';
import { createReading, createTalkReads } from './reading.js';
import { createOpenSites } from './open-sites.js';
import { createWindows } from './windows.js';
import { initMercury } from './mercury.js';
import { initMercuryGL } from './mercury-gl.js';
import { pourModelMark, thinkModelMark, liquid } from './mercury-mount.js';
import { createIntro } from './intro.js';
import { createPortal } from './portal.js';
import { mindEnding } from './minds-end.mjs';
import { scrubTags, beatSplitter, colorOf, parseKommand, colorAnchors } from './tags.mjs';
import { CHAT_IMAGE_MAX, MB } from './media-rules.mjs';
import { shrinkPicture } from './picture.js';
import { hasFiles, dropTarget, dropState } from './kode-drop.js';
import { kodeLine } from './kode-route.mjs';
import { openTravel } from './travel.js';
import { createHomeRun, outcomeWords } from './home-run.js';
import { createRoomHands, handsOffered, cueWords } from './room-hands.js';
import { createWaits, waitLine, waitNote, WAIT_SEEN_MS } from './wait.mjs';
import { createWaitChip } from './wait-chip.js';
import { createHoloPlayer } from './holo-player.js';
import { sayNo } from './say-no.js';
import { askedStill } from './motion.js';
import { createQuietLife } from './quiet-life.mjs';
import { asksForSky, createHoloFlow } from './holo-flow.js';
import { createBegins, saysStop } from './begin.mjs';
import { readySound } from './sound-ready.js';
import { createPlaces } from './places.js';
import { createPlaceSound } from './place-sound.js';
import { createFirst } from './first.mjs';
import { tellOnce } from './way-back.js';
import { createAsks } from './ask-it.mjs';
import { createNaming } from './naming.mjs';
import { createLeftWord } from './left.mjs';
import { getRank } from './code/voice.js';
import { DEFAULT_PRESENCE_NAME } from './presence-name.mjs';
import { createHearing } from './address.mjs';
import { createCutIn, silenceFor } from './cutin.mjs';
import { createMayI, breaksIn } from './mayi.mjs';
import { thereOf, asksToSee, looksTo } from './there.mjs';
import { measure, createUsual, howOn, setHow, HOW_SAID, clipOf, soundOn } from './sound.mjs';
import { createLived, livedOn, livedOff, setLived, LIVED_SAID } from './lived.mjs';
import { createScore } from './score.js';
// ?perf's meter starts itself as this import evaluates (before the liquid's
// bake and the orb's build below); inert without ?perf.
import { startPerfHud } from './perf-hud.js';
import { createPerceive } from './perceive.js';
import { createMeeting } from './meet.mjs';
import { createHandView } from './handview.js';
import { createRemoteEye, createEyeSwitch, createLender, deviceName, renameDevice } from './remote-eye.js';
import { createReach } from './reach.js';
import { createChips } from './chips.js';
import { createHistory } from './history.js';
import { takePairingFromHash, pendingPairing, hasDesktopBridge, savedPairing, openApproval } from './code/transport.js';

// The conversation ring's newest line, and a word with airden before yours goes
// in (src/airden.js): it shows its sentence whole first, so your words never
// land in the middle of it. Up here because showCaption runs while this module
// is still loading, long before airden exists.
let lastRing = { who: '', text: '' };
let beforeYou = null;

// y3kode's pairing link (…/#y3k-code=<port>-<code>) is taken out of the
// address bar before anything else can see it, and kept for the Code screen.
takePairingFromHash();
// …/#code — y3kode's own way back here: the engine opens it when this browser
// is already paired, and the desktop app loads it for a y3k://code link. Code
// opens once the account is known (revealCode); the address bar is cleaned
// now, so a reload lands on home like any other.
let codeAsked = location.hash === '#code';
// A SHARED HOLOGRAM'S LINK (/h/<id>, server.mjs) comes in as ?h=<id>: watched as soon as the room is seen (watchAsked),
// with an account or without. An account's address is cleaned, so a reload lands on home;
// a guest's keeps it, to be passed on.
let holoAsked = /^\?h=([0-9a-f-]{36})$/.exec(location.search)?.[1] || null;
function watchAsked() {
  const id = holoAsked; holoAsked = null; if (!id) return;
  if (account) try { window.history.replaceState(null, '', location.pathname); } catch { /* stays; harmless */ }
  holos.visit(id);
}
// WINDOW.history, always, in this file: `history` here is the conversation
// (createHistory, below), and the bare name made both of these a TypeError,
// so #code and ?auth_error stayed in the address bar for every reload.
const dropHash = () => { try { window.history.replaceState(null, '', location.pathname + location.search); } catch { /* stays; harmless */ } };
if (codeAsked) dropHash();
// The desktop app follows a y3k://code link into a window that is already on
// the room by moving it to #code: the same page with a new fragment, so no
// reload (the room, the orb and a running session stay) — only this event.
// Before the laptop is revealed (the account not known yet) it waits for
// revealCode like the one above; after, it opens Code at once.
window.addEventListener('hashchange', () => {
  // The engine's pairing link can land on a tab that is already open (the
  // browser reuses it, or it is pasted): take it as the boot would have.
  if (/y3k-code=/.test(location.hash)) {
    if (!takePairingFromHash()) return;
  } else if (location.hash !== '#code') return;
  else dropHash();
  if (document.getElementById('nav-code')?.hidden === false) openCodeRoom(); else codeAsked = true;
});

// The liquid is mounted by the doorstep (src/doorstep.js), which stands the card up while this file is still on its way.
const cardUp = doorstep.arrived();
const { sdfMercury, showLoginError, setAuthMode, hasBeen, markBeen } = doorstep;
if (!sdfMercury) {
  initMercury(); // stretch toward the cursor, pop on click (whole-glyph)
  initMercuryGL().then((ok) => { if (ok) document.body.classList.add('merc-gl'); }).catch(() => {});
}

const $ = (id) => document.getElementById(id);

const body = createBody($('stage'));

// HOW MUCH ROOM THIS MACHINE CAN AFFORD. Started immediately and never stopped:
// it is one subtraction and one array push per frame, and the thing it watches
// for — a machine that cannot hold thirty frames a second — can arrive at any
// moment, when a second app opens or a laptop gets warm, not only at boot.
// Its sinks: the orb (bloom, resolution, detail) and the liquid glyphs (still
// or flowing, pixel cap). Each one is optional-called, so a sink that has not
// learned the call yet is skipped rather than fatal.
const gfx = createGfx({ body, mercury: { setQuality: (p) => merc.setMercuryQuality?.(p) } });
gfx.start();
// Published NOW, not with the rest of window.Y3K at the bottom of this file:
// the modules built between here and there (history, portal, the world) are
// the ones that read window.Y3K?.gfx?.profile?.() as they start, and the first
// 'y3k:gfx' event has already fired by the time they could listen for it. The
// full object below replaces this one and carries the same gfx.
window.Y3K = { gfx };
// The conversation, wrapped around the sphere — fed by every caption on the
// home screen, where it REPLACES the bottom caption strip.
const history = createHistory();
// Single autonomous mode: Y3K alone drives its posture and color. We set a calm
// resting state; it reshapes and repaints itself with every reply. The backdrop is
// the fixed metal room — there is no visitor-set background.
body.setScheme('stardust'); // resting state: near-white, flecked with color

// THE SCORE'S CLOCK. Ticked every hundred milliseconds — Ts — on setInterval,
// not on the frame: a score is about time, and the frame loop pauses when the
// tab is hidden. One step applies exactly like a turn's controls do, with the
// pace set to its own length; the end puts the pace and the flash back and
// leaves the state standing.
export function applyBodyBlock(b) {
  if (!b) return;
  if (b.count != null) body.setCount(b.count);   // FIRST: the trail gate reads the count
  if (b.size != null) body.setSize(b.size);
  if (b.turn) body.setTurn(b.turn);
  if (b.grain != null) body.setGrain(b.grain);
  if (b.trail != null) body.setTrailWord(b.trail);
  if (b.mesh != null) body.setMesh(b.mesh);
  if (b.glow != null) body.setGlow(b.glow);
  if (b.home) body.home();                       // BEFORE at: 'home at 7 5' is a fresh place
  if (b.depth != null) body.setDepth(b.depth);   // after home, which forgets a depth; before at
  if (b.at) body.setPlace(b.at[0], b.at[1]);
  if (b.fly) body.setFly({ w: b.fly[0], h: b.fly[1], r: b.fly[2] });
  if (b.circle) body.setFlight({ kind: 'circle', w: b.circle[0], r: b.circle[1] });   // after at: every flight is around the place
  if (b.bounce) body.setFlight({ kind: 'bounce', h: b.bounce[0], r: b.bounce[1] });
  if (b.wander) body.setFlight({ kind: 'wander', w: b.wander[0], r: b.wander[1] });
  if (b.follow) body.setFollow(b.follow);        // one slot with the flights; at and home end it
  if (b.face) body.setFace(b.face.dir, b.face.t);   // LAST: a yaw face stops the turn said before it
}
// THE ROOM THE PRESENCE CHOSE — <<room: snowy taiga>>, or background/taiga,
// eclipse typed (tags.mjs parseRoom / parseKommand): lands exactly as picking
// it in Settings → Room would, and stays in this browser, the same way the
// kommand always has. Either half may be missing; nothing is set for it.
export function applyRoom(r, keep = true) {
  if (!r || typeof r !== 'object') return;
  const patch = {};
  if (typeof r.env === 'string' && r.env) patch.env = r.env;
  if (r.eclipse === true || r.eclipse === false) patch.eclipse = r.eclipse;
  if (Object.keys(patch).length) settings.setRoom(patch, keep);
}
const score = createScore((st) => {
  if (st.end) { body.setFlash(0); body.restoreMorph(); return; }
  body.setMorphSeconds(st.seconds);
  if (st.mood) { body.setMood(st.mood); setMoodTag(st.mood); }
  if (st.form) body.setForm(st.form);
  if (st.scheme) body.setScheme(st.scheme);
  if (st.shape) body.setShape(st.shape);
  if (st.liquid) body.setLiquid(st.liquid);
  applyBodyBlock(st);
  body.setFlash(st.flash || 0);
});
setInterval(() => { if (score.running) score.tick(performance.now()); }, 100);
export const scoreFor = () => score;
body.setForm('orb');

// --- Entrance overlay + accounts. Create an account or sign in (real backend:
// scrypt + signed-cookie sessions), or step in as a guest. A returning session is
// recognized on load and greeted by name; the card then dissolves to the app.
// THE HULL: uncaught damage reports home — bounded, deduped per session,
// fire-and-forget. The ship keeps a log of its own hurts, and the keeper (and
// its builder, next session) reads it instead of hoping someone saw a console.
const hullSeen = new Set();
function hullReport(where, message, source, line) {
  try {
    const sig = where + '|' + String(message).slice(0, 80);
    if (hullSeen.has(sig) || hullSeen.size > 20) return;
    hullSeen.add(sig);
    fetch('/api/hull/report', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ where, message: String(message).slice(0, 200), source: String(source || '').slice(0, 120), line: Number(line) || 0 }),
    }).catch(() => {});
  } catch { /* reporting damage must never cause damage */ }
}
window.addEventListener('error', (e) => hullReport(document.body.className.split(' ').filter((c) => c.startsWith('in-') || c === 'alive').join(',') || 'app', e.message, e.filename, e.lineno));
window.addEventListener('unhandledrejection', (e) => hullReport('promise', e.reason?.message || String(e.reason || 'rejection'), e.reason?.stack?.split('\n')[1] || '', 0));
// THE TWO-WORLDS TRAP: if the SDF system bailed (no WebGL2, or a shader that
// compiles on the builder's machine but not this one), every "liquid"
// experience here is actually the SVG-filter fallback — and nobody can tell
// from the outside. The hull records which world each client is in.
if (!sdfMercury) hullReport('client:mercury', 'SDF fell back to SVG-filter path' + (window.__mercErr ? ' — ' + window.__mercErr : ' (no WebGL2?)'), navigator.userAgent.slice(0, 110), 0);

const loginEl = $('login');
const loginForm = $('login-form');
const loginErr = $('login-error');
let account = null; // { username, email, founder } once signed in, else null (guest)
// Who is here, asked by the line said when nothing thinks (brain.js noBrain)
// each time it is said: never a word from the door that a late answer changed.
accountHere(() => account);

// THE DOOR. Everyone arrives through enterApp — the password form, the OAuth
// round trip, and a remembered session alike — so the one place that has to
// know about the unanswered question is here. A guest (no account) walks
// straight in; they cannot post or wake anything anyway.
function needsTerms() { return !!account && account.needsTerms; }

function askTerms() {
  const card = $('terms-card');
  if (!card) return enterApp.now();          // no card in the page: never trap anyone outside
  loginForm.hidden = true;
  card.hidden = false;
  const err = $('terms-error');
  const go = $('terms-go'), out = $('terms-out');
  const fail = (m) => { err.textContent = m; err.hidden = !m; };
  card.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!$('terms-age').checked) return fail('You must be 17 or older to come in.');
    if (!$('terms-ok').checked) return fail('Please accept the terms and privacy policy.');
    fail(''); go.disabled = true;
    try {
      const r = await fetch('/api/auth/agree', { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ age17: true, terms: true }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { fail(d.error || 'That did not save — try again.'); go.disabled = false; return; }
      if (d.user) account = d.user;
      card.hidden = true;
      loginForm.hidden = false;
      enterApp.now();
    } catch { fail('Could not reach the server.'); go.disabled = false; }
  });
  out?.addEventListener('click', async () => {
    // a sign-out counts only on the site's yes, and forgets only what is theirs: nobody has come in yet (brain.js signOut)
    fail(''); out.disabled = true;
    if (await signOut(account)) { location.reload(); return; }
    out.disabled = false;
    fail('The site did not answer, so you may still be signed in here. Try again.');
  });
}

// YOUR OWN SIGN-IN, OFFERED TO THE SITE through this page and y3kode
// (own-brain.js, own-relay.mjs), for any signed-in account (2026-10-12): open
// while chosen in Settings → Brain, or by default for an account with no key
// of its own saved, on a y3kode that account made its own here (own-brain.js
// mayDefault: not one another account paired, nor the desktop app's before
// they chose it). A guest has none to offer: the site hands a turn only to
// the page of the account whose presence it is. Its state goes to Settings as
// 'y3k:own-brain-state' {state, why}. The stream is this account's only (`as`:
// the site refuses it to anyone else, and it stops when another tab changes
// whose this browser is), so a tab left open never thinks for whoever signs
// in next.
let stopOwnBrain = null;
const ownWanted = () => ownChoiceFor(account, !!getBrainConfig());
function syncOwnBrain(e) {
  const want = !!ownWanted();
  const say = (state, why = '') => window.dispatchEvent(new CustomEvent('y3k:own-brain-state', { detail: { state, why } }));
  if (want && !stopOwnBrain) {
    // every change re-asks the server, so the orb never claims a brain that went away
    stopOwnBrain = startOwnBrain({ as: account.id, auto: () => !!ownWanted()?.auto, onState: (state, why) => { checkOwnBrain(); say(state, why); } });
  } else if (want && e?.type === 'y3k:own-brain') lookAgain();   // chosen just now: looked for now, not at the next probe
  else if (!want && stopOwnBrain) { stopOwnBrain(); stopOwnBrain = null; checkOwnBrain(); }
  else if (!want) say('off');
}
window.addEventListener('y3k:own-brain', syncOwnBrain);
window.addEventListener('y3k:model', syncOwnBrain);   // a key saved puts the default away; cleared, it comes back
// kode paired here, or forgot it: whose default it is may have changed. Only
// started or stopped, never looked again (lookAgain would put a default the
// computer declined to them again each time kode finds y3kode on a new port).
window.addEventListener('y3k:pairing', syncOwnBrain);

// WHAT IS THINKING, under the house's name (model-mark.js): your own Claude
// Code while this page thinks for the site, else the key in use, else nothing
// (the site has no key of its own). Asked again whenever either can have changed.
const modelMark = createModelMark({ pour: (x) => pourModelMark?.(x) });
// …and how fast it writes, beside the name (speed.js; Colin, 2026-10-19:
// "could we display tokens per second and also figure out how to maximize that number?")
const speedReadout = createSpeedReadout();
// What Claude Code offered this plan (own-brain.js heardModels), so a name the
// room asks for by alias ('opus', 'default') is said as the model it stands
// for. Asked once this page thinks here; a y3kode that has heard nothing yet
// (kode never opened) is asked again a minute later, not at every redraw.
let heard = null, heardAt = 0;
function hear() {
  if (heard || Date.now() - heardAt < 60000) return;
  heardAt = Date.now();
  heardModels('claude').then((h) => { if (h) { heard = h; showThinking(); } }).catch(() => {});
}
// THE ROOM'S MODEL AND EFFORT, CHOSEN HERE (room-choice.js; Colin, 6 Dec 2026:
// "add a model dropdown from the orb screen ... and effort level with
// ultracode as an option"): while your own Claude Code thinks here, a press on
// the name opens the models Claude Code offered this plan and every one the
// house knows, kode's two clicks, with the effort beside them; a pick is the
// room's. Ultracode is asked for with a sheet of its own, said of the hands
// ('room-ultracode'): an "always" given to kode's sheet, which says other
// things, never answers this one, nor this one kode's.
const presenceName = () => myPresence?.name || DEFAULT_PRESENCE_NAME;
const roomChoice = wireRoomChoice({
  mark: $('home-model'), row: $('home-choice'),
  current: () => roomPick('claude'),
  options: async () => {
    const live = await heardModels('claude').catch(() => null);
    if (live) heard = live;
    const list = await modelsFor('claude', { live });
    // (efforts: the levels Claude Code listed for each, so the effort beside it offers what the room's model has)
    return list.map((m) => ({ id: m.id, label: m.label || m.id, description: m.description || m.desc || '', resolved: m.resolved || '',
      efforts: Array.isArray(m.efforts) ? m.efforts : [] }));
  },
  choose: (m) => setRoomModel('claude', m),
  // "Same as kode", first on the list: the room thinks on kode's model again (own-brain.js SAME_AS_KODE), and its
  // line says which that is now, by the name Claude Code offered it under
  follow: { id: SAME_AS_KODE, label: SAME_AS_KODE_LABEL, chosen: () => roomChosen('claude'),
    line: () => sameAsKodeLine('claude', (m) => ownName({ model: m, heard })) },
  effort: {
    current: () => roomEffortPick(),
    choose: (pick) => setRoomEffort(pick),
    ultra: () => consent({ kind: 'room-ultracode', title: ultraTitle(presenceName()), note: ultraNote(presenceName()),
      always: 'always allow', once: 'allow just this time', cancel: 'cancel' }),
  },
});
function showThinking() {
  // the model the room thinks on, by the same answer each turn asks (own-brain.js roomPick),
  // and the one that answered the last turn asked of it (noteAnswered, after each turn)
  const own = ownWanted() && ownLive() ? { model: roomPick('claude'), answered: answeredModel('claude'), heard } : null;
  if (own) hear();
  roomChoice?.available(!!own);
  const k = getBrainConfig();
  const key = !own && k?.key ? { provider: k.provider, model: k.model } : null;
  modelMark.set(thinking({ own, key }));   // a guest on a key of their own sees it too
}
for (const ev of ['y3k:model', 'y3k:own-brain', 'y3k:own-brain-state']) window.addEventListener(ev, () => { showThinking(); });
// …and a model chosen in another tab of this browser, or kode's there (null: the whole storage cleared)
window.addEventListener('storage', (e) => { if (e.key == null || MODEL_KEYS.includes(e.key)) showThinking(); });

// THE APP, RIGHT OF THE NAME (download-glyph.js; Colin, 2026-10-24: "a
// download app glyph titled 'download' directly right of the
// yearthreethousand logo"): a press opens the desktop app for this computer,
// from the setup the y3kode screen already reads and the computer it already
// works out; a drag only turns it. Poured in mercury-mount.js. A guest's press
// asks the site nothing (the setup is an account's: a 401 at every hover, focus
// and press, a second guest scout, 8 Nov) and opens the newest release.
wireDownloadGlyph({ el: $('home-download'), setup: () => (account ? siteSetup() : null), platform: () => detectPlatform() });

// THE KEYS GO ONLY WHERE THE EYES CAN (inert-hidden.js): chrome hidden by
// opacity and pointer-events is made inert, so Tab and a stray tap pass it by.
wireInert();

function enterApp() {
  // whoever comes in, however: the door stops asking the site who this is, and its line goes (door.js)
  door.entered();
  // next time the card opens on sign in; and a guest's arrival card goes, for
  // a session check that answers after the guest went in (it is a sign-in)
  if (account) { markBeen(); hideArrive(); }
  // A GUEST WHO TURNS OUT TO BE SOMEONE (a late answer, or a sign-in that ended after they went in). The room was
  // made for a guest, and terms still owed would be asked on a card that is gone. So the page loads again and
  // brings them in whole: the door claims this browser for them, and says so to their other devices.
  if (account && enterApp.asGuest) { reloadPage(); return; }
  // THE FOUNDER'S PAGE FOLLOWS THE DEPLOY (src/ship.js): when the live commit is
  // no longer the one this page was loaded on, it reloads itself. The
  // founder's account only; everyone else keeps the page they have.
  if (account?.founder && !enterApp.ship) { enterApp.ship = createVersionWatch({ note: () => newVersionNote() }); enterApp.ship.start(); }
  // asked once, of anyone the question has never been put to
  if (needsTerms()) return askTerms();
  return enterApp.now();
}

// A model OpenAI is closing (minds-end.mjs): said before its day, and on it their key moves to the one after it, said too
function mindClosing() {
  try {
    const was = getBrainConfig(), seen = localStorage.getItem('y3k.brain.ending'), e = mindEnding(was, seen); if (!e) return;
    if (e.config) setBrainConfig(e.config); else localStorage.setItem('y3k.brain.ending', e.seen);
    setTimeout(() => { const say = mindEnding(was, seen, presenceName())?.say || e.say; toast(say, Math.max(12000, say.length * 60)); }, 9000);   // (by then the page knows its name)
  } catch { /* a private window */ }
}
enterApp.now = function enterAppNow() {
  if (!loginEl || loginEl.classList.contains('gone')) return;
  enterApp.asGuest = !account;   // whose room this page is made for (enterApp, above)
  // WHOSE KEYS THESE ARE. Every way in passes here, so this is where keys left
  // in this browser by someone else (a session that ran out, a guest) are
  // forgotten, before the hours, the brain or Settings can read them.
  claimBrowser(account);
  mindClosing();
  // a one-click key OpenRouter left for whoever is here now while a page of
  // theirs was away (src/openrouter.js take): now that they have claimed the
  // browser. And only from here on does this page hear a key land: a page
  // still at the door takes nobody's.
  wakeFlow.take({ any: true });
  wakeFlow.listen();
  // SIGNED IN, SO SAY SO TO YOUR OTHER DEVICES. One small POST every fifteen
  // seconds and one idle stream — the price of appearing in the list on your
  // phone without having had to arrange it first. Gated on being signed in
  // because the routes answer 401 otherwise, and an EventSource that 401s
  // retries forever. A GUEST PASSES HERE TOO ("or remain mysterious…" is a way
  // in): every guest's page knocked on those routes every fifteen seconds for
  // as long as they stayed, a 401 each time (a guest scout, 5 Nov 2026).
  if (account) remoteEye.start();
  // AN ACCOUNT COMES IN THROUGH THE INTRO (src/intro.js; Colin, 1 Dec 2026: "getting a lil bored of seeing the glitch
  // screen"): black, the y3k mark poured, and the room made underneath until every glyph in it is poured, kode's
  // laptop with them. Already playing when the door came straight from black (THE ENTRANCE, below). A guest's orb
  // still flares to greet them, then eases back to calm as the card clears.
  const veil = account ? intro.play() : null;
  if (veil) window.__intro = veil.report;   // what the gate waited on, for the probes and the smokes
  else { body.setMood('excited'); body.setAudioLevel(1); body.setSpeaking(true); }
  // kode's answer is asked for now, beside the presence, not after it: the laptop is decided with the room
  const health = fetch('/api/health').then((r) => r.json());
  health.catch(() => {});   // revealCode reads the refusal; nothing else waits on it
  // The flare eases off (a guest's), then the platform opens: the LOBBY of presences, not
  // a single room. A presence's opening moment fires when its host steps in.
  const made = (async () => {
    // under the intro nothing of the room changes until its black is whole (over a card it rises first)
    if (veil) await veil.black;
    else await new Promise((r) => setTimeout(r, 1000));
    body.setSpeaking(false); body.setAudioLevel(0); body.setMood('calm');
    await loadMyPresence(); // your one presence — the home orb becomes it
    showHome();
    // the wait it was keeping in this tab, after a reload (src/wait.mjs): once the room is seen, so its turn never
    // comes behind the intro
    (veil ? veil.opened : Promise.resolve()).then(() => waits?.resume());
    const coded = revealCode(health);
    revealBell();           // notifications, for someone signed in
    checkOwnBrain();        // your own sign-in, already offered by another page of yours: no key asked for
    syncOwnBrain();         // …or offered from this one, through y3kode (chosen in Settings → Brain, or the default)
    showThinking();         // and what is thinking, under the house's name
    const watching = !!holoAsked;   // they came to see one thing: nothing else is put in front of it
    if (watching) { arrived = true; (veil ? veil.opened : Promise.resolve()).then(watchAsked); }
    if (!account) greetGuest(); // a guest lands next to something alive, if anything is
    // …and an account whose presence has nothing to think with is offered
    // one, once its own sign-in has had a moment to answer (checkOwnBrain),
    // counted from when the room is seen
    else (veil ? veil.opened : Promise.resolve()).then(() => setTimeout(() => { if (!canLive() && nothingChosen() && !firstOn() && (wakeFlow.unfinished() || !firstMinute())) showWake(); }, 2500));
    await coded;
  })();
  veil?.until(made);
  loginEl.classList.add('gone');           // card zooms through + blurs away; the light blooms
  const inside = () => {
    document.body.classList.remove('gated'); // app chrome fades in
    // in-home lands NOW, not when showHome() runs at +1s — in that gap the room
    // chrome (hud-top, "orion | calm") was un-gated and not yet in-home, so the
    // OLD screen faded in for a second and then faded back out on every login.
    document.body.classList.add('in-home');
  };
  // under the intro, behind its black (the rails un-gated under a black still rising showed through it, plain);
  // and the card goes then too: nothing of it is seen, and its marks owe no pour
  if (veil) veil.black.then(() => { inside(); loginEl.style.display = 'none'; });
  else { inside(); setTimeout(() => { loginEl.style.display = 'none'; }, 1300); }
};

// A reason goes once a field is edited, or once the browser's own check stops
// a submit, so it never sits beside a message about a different field.
loginForm?.addEventListener('input', () => showLoginError(''));
loginForm?.addEventListener('invalid', () => showLoginError(''), true);

let authBusy = false;
// (The door is told when the form is sent, door.sent(): words asking for a second press on the guest's door are taken
// back. And when a sign-in by hand ends without taking anyone in, door.offer(): if the site said in the meantime that
// this browser is signed in, the door kept that answer, and they come in as who it says.)
async function submitAuth() {
  if (authBusy || !loginForm) return;
  const mode = loginForm.dataset.mode;
  const id = $('login-email').value.trim();
  const username = $('login-user').value.trim();
  const password = $('login-pass').value, code = mode === 'back' ? $('login-code').value.trim() : '';
  showLoginError('');
  if ((mode === 'back' && !code) || !id || !password || (mode === 'signup' && !username)) { showLoginError('Fill in every field.'); return; }
  if (mode === 'signup' && !$('login-age')?.checked) { showLoginError('You must be 17 or older to join.'); return; }
  if (mode === 'signup' && !$('login-terms')?.checked) { showLoginError('Please accept the terms and privacy policy.'); return; }
  authBusy = true;
  door.sent();
  try {
    const url = mode === 'back' ? '/api/auth/recover' : mode === 'signin' ? '/api/auth/login' : '/api/auth/signup';
    const payload = mode === 'back' ? { identifier: id, code, password } : mode === 'signin'
      ? { identifier: id, password }
      : { email: id, username, password, age17: !!$('login-age')?.checked, terms: !!$('login-terms')?.checked };
    const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
    const data = (await r.json().catch(() => null)) || {};
    if (!r.ok) { showLoginError(data.error || 'Something went wrong. Try again.'); authBusy = false; door.offer(); return; }
    // SIGNED IN, BUT AS WHOM COULD NOT BE READ (the body was cut off on its way). The session's cookie came with the
    // headers, so the page loads again and brings them in whole; it is never a guest's entry. (authBusy stays true.)
    if (!data.user) { reloadPage(); return; }
    account = data.user;
    const univi = loginForm.querySelector('.univi');
    if (univi) univi.classList.add('bloom');
    setTimeout(enterApp, 480);
  } catch { showLoginError('Could not reach the server.'); authBusy = false; door.offer(); }
}

// THE DOOR WHILE THE SITE HAS NOT SAID WHO THIS IS (src/door.js, 22 Dec 2026).
// No answer is not "nobody": the card says so in a line of its own above the
// guest's door, the door goes on asking, and the first real answer wins.
// In a browser that keeps something for an account, a press on the guest's
// door is answered first with what a guest's entry would forget, whether the
// site has not answered or has said "nobody" (a sign-in ends by itself after
// thirty days, with the account's keys still here), and after "nobody" the site
// is asked once more: they may have signed in from another tab since. A second
// press goes in.
// And once the site has said who this is, a press on the guest's door is never
// a guest's entry: if a sign-in by hand is on its way, the door keeps the
// answer until that sign-in ends (submitAuth offers it again when it fails).
const loginWait = $('login-wait');
const door = createDoor({
  kept: keptForAccount,
  // a sign-in by hand is on its way: who this is, is being asked again
  busy: () => authBusy,
  // the line is always in the page, empty when there is nothing to say: a status line that appears already filled is not read out by every screen reader
  say: (line, caution) => { if (loginWait) { loginWait.textContent = line || ''; loginWait.classList.toggle('caution', !!caution); } },
  // a late answer saying this is someone takes them in as a sign-in would. An account already in: nothing to do.
  // A sign-in by hand on its way: not now (false), and the door keeps the answer as owed (door.offer, in submitAuth)
  someone: (who) => { if (account) return true; if (authBusy) return false; account = who; enterApp(); return true; },
  // the site answers after all: the sign-in buttons it can honour are asked for again, if they were not heard
  nobody: () => { askProviders(); },
});
loginForm?.addEventListener('submit', (e) => { e.preventDefault(); submitAuth(); });
$('login-skip')?.addEventListener('click', (e) => { // guest — no account (the door is asked first: door.js)
  if (enterApp.asGuest) { leaveEntrance(); return; }   // asked in from inside: they go back to where they were
  if (door.press()) { enterApp(); return; }
  // answered in words instead: they open above this button, and in a short window would push it out of sight
  e.currentTarget.scrollIntoView?.({ block: 'nearest' });
});
// a key held down is one press: its repeats never count as the second one (Enter only, so a held Tab still moves on)
$('login-skip')?.addEventListener('keydown', (e) => { if (e.repeat && e.key === 'Enter') e.preventDefault(); });
$('login-travel')?.addEventListener('click', () => openTravel()); // the three places, from the door too (travel.js)

// THE ENTRANCE COMES BACK when a guest reaches for something that needs an
// account: the same card, over the room they are in, saying what it is for. A
// line that told them to reload the page was the only way to it. Signing in
// loads the page again as theirs (enterApp); "not now" leaves the room as it was.
function askIn(why) {
  if (account || !loginEl || !loginForm || !enterApp.asGuest || !loginEl.classList.contains('gone')) return;
  hideArrive(); hideWake(); stopVoiceMode(); collapseTyping();
  setAuthMode(hasBeen() ? 'signin' : 'signup');
  const signin = loginForm.dataset.mode === 'signin';
  $('login-tag').textContent = (signin ? 'sign in ' : 'create an account ') + why;
  const skip = $('login-skip'); if (skip) skip.textContent = 'not now';
  clearTimeout(askIn.gone);
  loginEl.style.display = '';
  void loginEl.offsetWidth;                // so it arrives, rather than being there
  loginEl.classList.remove('gone');
  // out of the home as far as the page's marks go, so it is the entrance and nothing else
  const b = document.body.classList;
  askIn.home = b.contains('in-home'); b.add('gated'); b.remove('in-home');
  setTimeout(() => $('login-email')?.focus({ preventScroll: true }), 60);
}
function leaveEntrance() {
  if (!loginEl || loginEl.classList.contains('gone')) return;
  loginEl.classList.add('gone');
  document.body.classList.remove('gated');
  if (askIn.home) document.body.classList.add('in-home');
  askIn.gone = setTimeout(() => { loginEl.style.display = 'none'; }, 1300);
  $('chat-input')?.blur();
}
loginEl?.addEventListener('keydown', (e) => { if (e.key === 'Escape' && enterApp.asGuest) { e.stopPropagation(); leaveEntrance(); } });
window.addEventListener('y3k:ask-in', (e) => askIn(e.detail || ''));

// Google / Apple: the entrance only offers a button the server can honour, so
// nobody ever clicks into a dead end. Asked at load, and once more when the
// site says nobody is signed in here after not answering (the door, above): an
// ask that ended unheard can be made again (one still on its way cannot: it
// has no time limit of its own), and once the answer is known it is never
// made again, so no button gets a second listener.
async function askProviders() {
  if (askProviders.asking || askProviders.known) return;
  askProviders.asking = true;
  try {
    const r = await fetch('/api/auth/providers');
    if (r.ok) {
      const p = await r.json();
      if (p && typeof p === 'object') {
        askProviders.known = true;   // before the buttons are touched, so none ever gets a second listener
        const wrap = $('login-oauth');
        let any = false;
        for (const [name, id] of [['google', 'login-google'], ['apple', 'login-apple']]) {
          if (!p[name]) continue;
          const btn = $(id);
          if (!btn) continue;
          btn.hidden = false; any = true;
          btn.addEventListener('click', () => { window.location.href = `/api/auth/oauth/${name}/start`; });
        }
        if (any && wrap) wrap.hidden = false;
      }
    }
  } catch { /* no answer, or none that can be read: the password sign-in stands alone */ }
  askProviders.asking = false;
}
askProviders();
// A failed round trip comes back as ?auth_error=… and is shown in the card's
// own error line. Read at once at load (22 Dec 2026): it used to wait behind
// the ask above, and was lost when that ask came back as an error page.
{
  const err = new URLSearchParams(location.search).get('auth_error');
  if (err) {
    showLoginError(err);
    window.history.replaceState(null, '', location.pathname);
  }
}

// THE INTRO, FOR A SIGNED-IN ARRIVAL (src/intro.js): the black, the y3k mark poured, the gate that opens when the room
// under it is whole. Its mark is the liquid's (none without WebGL2: then its picture), its gate the liquid's own word
// that every glyph on screen is poured (mercury-buttons.js whenPoured), and it hands over into the orb where the orb is.
const intro = createIntro({
  el: $('intro'),
  pour: sdfMercury ? (el, cfg) => liquid.pour(el, cfg) : null,
  poured: () => (sdfMercury && merc.whenPoured ? merc.whenPoured() : Promise.resolve(true)),
  orb: () => body.orbPx?.(),
});
// A browser someone has signed in on is most likely someone again: its mark bakes while the door asks who this is.
if (hasBeen()) intro.prepare();


// THE ENTRANCE.
//
// Three flashes came from one habit: the page committed to an answer before it
// had one. The card is in the markup, so it painted immediately; the liquid
// mounted over it a beat later, so the borders arrived second; and
// /api/auth/me landed after both and sometimes threw the whole card away. Every
// one of those is the same bug — showing a thing, then correcting it.
//
// So nothing is shown until BOTH answers are in: who this is, and whether the
// liquid is ready. Then exactly one of two things happens, and neither is a
// correction of the other.
(async () => {
  const curtain = document.getElementById('curtain');
  const done = () => { document.body.classList.remove('entering'); };
  // whichever resolves LAST decides, and neither can hang the door: a session
  // check that has not answered in time puts the card up, with the door
  // (src/door.js) still listening for the answer, and liquid that never mounts
  // is a page that still has to open.
  const withTimeout = (p, ms, fallback) => Promise.race([
    p.catch(() => fallback), new Promise((res) => setTimeout(() => res(fallback), ms)),
  ]);
  // who this is, asked through the door, which tells someone, nobody and no answer apart
  const asked = door.ask();
  const who = await withTimeout(asked, 2500, null);
  // the liquid's own readiness: the mount sweep sets this once every mark is
  // poured. Only when there is a liquid to wait for: without WebGL2 (or with a
  // mount that bailed) sdfMercury is false, nothing will ever set the class,
  // and every load sat on the black curtain for the whole two seconds.
  if (sdfMercury) {
    let mo = null;
    await withTimeout(new Promise((res) => {
      if (document.documentElement.classList.contains('liquid-on')) return res(true);
      mo = new MutationObserver(() => {
        if (document.documentElement.classList.contains('liquid-on')) res(true);
      });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    }), 2000, false);
    mo?.disconnect();   // whichever won, it has nothing left to watch for
  }

  // The card is up already (src/doorstep.js) and the site has said "someone" since, from another tab: in, as after a sign-in
  if (cardUp && who) { account = who; enterApp(); return; }
  if (who) {
    // REMEMBERED. The card is never shown at all — not shown and dismissed,
    // which is what the flash was. Straight from black into the intro, whose
    // black is the curtain's (an account still owing the terms meets their card
    // first, and the intro after it, over the card).
    account = who;
    if (!needsTerms()) intro.play({ fromBlack: true });
    else intro.dismiss();
    document.body.classList.add('entered');
    done();
    enterApp();
    return;
  }

  // A SLOW ANSWER IS NOT A GUEST, AND NO ANSWER IS NOT "NOBODY" (src/door.js).
  // From here the card is the door's: an answer that comes after the card is
  // up, saying this is someone, takes them in as a sign-in would (or waits for
  // a sign-in by hand that is on its way to end); and while the site has not
  // answered, the card says so and the door goes on asking.
  door.watch();
  // a shared hologram plays for anyone: the guest's own button is pressed for them, unless this browser keeps something a
  // guest's entry would forget, or the site has not said who this is. Then the card stands, and it plays after it.
  if (holoAsked && !enterApp.asGuest && !keptForAccount() && (await withTimeout(asked.then(() => true), 1, false))) {
    $('login-skip')?.click();
    if (enterApp.asGuest) { intro.dismiss(); document.body.classList.add('entered'); done(); curtain?.remove(); return; }
  }

  // NOT REMEMBERED: the card (doorstep.js lift).
  intro.dismiss();   // the ring a returning browser's first paint showed fades with the curtain
  doorstep.lift();   // (unless it is up already)
  doorstep.open();   // …and a press made before these buttons were wired is made now
})();

// A way through to the other world. It lights itself when it is first seen.
createPortal();

const camera = createCamera($('cam'), { onEnded: () => { camEnded(); meetEnded(); } });
// THE EYE GATE. Nothing here fetches a byte or touches the GPU until the
// camera is actually on — see perceive.js, where the reason (about 15 MB) and
// the teardown promise both live. It is a pull API: features poll a snapshot
// when they render, so a slow consumer cannot stall perception and a stalled
// perception cannot stall the frame. Numbers on screen with ?reach.
const perceive = createPerceive({
  camera,
  video: $('cam'),
  onError: (where, message) => hullReport('perceive:' + where, message, 'src/perceive.js', 0),
});
// THE WINDOW reads the eye by PULLING it, once per rendered frame, from inside
// body.js's own loop. Nothing is pushed: a stalled eye cannot stall the frame,
// and a slow frame cannot stall the eye. With the camera off the snapshot is
// simply never ok, so the room eases home and the projection goes back to
// three's own — no separate teardown to forget.
body.setEyeSource(() => perceive.snapshot().head);
// SHOWING THE HAND. The skeleton on the preview and the fingertip marks on the
// screen are both pulls off the same snapshot, on their own loop — they draw
// what the tracker sees and they take no pointer events, so nothing they cover
// stops working. The view follows the switch: no skeleton for a model that is
// not loaded.
// THE BUS. A finger becomes a real PointerEvent aimed at whatever is under it,
// so the orb, the conversation, the buttons and the windows all answer a hand
// without knowing a hand exists.
// The bus takes hold of one thing: the past, where there are words. The body
// is driven directly by every fingertip touching it, so routing it through here
// as well would turn it twice.
// onMic fires when a hand HELD on something you would otherwise type into.
// Read lazily — `voice` is built two hundred lines below this and a direct
// reference here would be a temporal dead zone, which is the one trap this
// file has sprung more than once. A hand in the air has no keyboard; this is
// the other way words get in. Colin asked for it on the search box and the
// chat bar, and it reaches every field in the app because it is the FIELD that
// is recognised rather than a list of ids somebody has to maintain.
const reach = createReach({
  onWords: (x, y) => history.onWords(x, y),
  // A hold on y3kode's composer is Code's microphone (the dictation lease),
  // not the room's: the words are for the coder, through the composer.
  onMic: (hit) => {
    if (hit?.closest?.('.cv-input, .cv-planinput')) { window.dispatchEvent(new CustomEvent('y3k:code-mic')); return; }
    try { voice?.toggle?.(); } catch { /* no mic, no harm */ }
  },
});
// A PHONE CAN BE THIS SCREEN'S EYE. The monitor has no camera; a phone has two.
// The switch sits in front of handview so neither the tracker nor the view
// learns that the other kind of source exists — whichever is actually seeing
// something answers, and every gesture works unchanged either way.
// A DEVICE CAN LEND ITS CAMERA OR BORROW ONE, and every signed-in device is in
// both lists without being asked — that is what makes the two controls
// symmetric. The lender is built first because the link needs it: another of
// your devices can ASK for this camera, and the link is what hears that.
// WHETHER THIS DEVICE IS SOMEBODY ELSE'S EYE. Declared above the lender that
// sets it — the callback only runs later, but this file has been bitten by a
// temporal dead zone more than once and the rule here is above the first
// READER, not merely above the loop.
let lending = false;
// A DEVICE THAT IS LENDING ITS CAMERA HAS TO BE LOOKING THROUGH IT. The lender
// posts whatever perceive is producing, and on a phone that had never switched
// hand tracking on that is an empty snapshot for ever — frames sent, frames
// received, no hands in any of them. It takes its own lease on the camera, so
// it cannot be closed out from under it and it cannot leave it open either.
const lender = createLender({
  perceive,
  onWant: (on) => {
    lending = on;
    applyTracking();
    // SAY SO. Another of your devices can start this — that is the feature, and
    // the account is the permission — but a lens opening on a phone nobody
    // touched has to announce itself. The on-air mark lights too; this is the
    // sentence that explains why.
    toast(on ? 'Lending your camera — your hands, not a picture' : 'Camera returned');
  },
});
const remoteEye = createRemoteEye({ label: deviceName(), lender });
// A device lending from its own picker starts and stops the drawing loop by
// sending or not (see syncHands).
remoteEye.onArrive(() => syncHands());
const eye = createEyeSwitch({ local: perceive, remote: remoteEye });
const handView = createHandView({ perceive: eye, reach, body, popup: $('cam-popup'), video: $('cam') });
body.setFollowSource('hand', handView.hand);   // 'follow hand': the lead hand's index tip, pulled each frame
// 'follow pointer' (2026-10-30): the person's mouse, or their finger on the
// glass — the same contract as the hand's source ({ x, y, ok } in window
// pixels, pulled each frame by the body) with no camera at all. ok once the
// pointer has been seen; it goes when the pointer leaves the window or the
// window loses focus, and the body holds where it is, as it does for a lost
// hand. A finger that lifts leaves its last place standing, so a tap on the
// glass says "come here" and the body comes.
const pointerAt = { x: 0, y: 0, ok: false };
const pointerSeen = (e) => { pointerAt.x = e.clientX; pointerAt.y = e.clientY; pointerAt.ok = true; };
window.addEventListener('pointermove', pointerSeen, { passive: true });
window.addEventListener('pointerdown', pointerSeen, { passive: true });
for (const on of ['pointerdown', 'keydown']) window.addEventListener(on, () => readySound(), { once: true, passive: true, capture: true });      // before there is any sound (sound-ready.js)
window.addEventListener('pointerout', (e) => { if (!e.relatedTarget) pointerAt.ok = false; }, { passive: true });   // out of the window, not merely off an element
window.addEventListener('blur', () => { pointerAt.ok = false; });
body.setFollowSource('pointer', () => pointerAt);

// ===========================================================================
// WHO WANTS THE CAMERA, AND WHAT THEY GET.
//
// The camera used to be one switch with two meanings, and that was the problem:
// turning it on to move the room also began sending your picture to the
// presence with every message. They are separate now, and the separation is the
// whole point rather than a tidy-up.
//
//   'chat'  — the button by the message box. THIS is what lets the presence see
//             you: while it is held, each turn carries a still from the camera.
//   'track' — the switches in the room settings. They open the camera and read
//             it on this machine, and NOTHING is captured, sent or stored.
//   'meet'  — face to face (setMeet, meet.mjs): read here too, for the body
//             to answer, and nothing of it leaves either.
//
// The stream is opened when the first owner asks and closed when the last one
// leaves, so two features never fight over it and the light goes out the moment
// nobody is using it. The on-air mark follows the DEVICE, not the intent: if
// the camera is open for any reason at all, it says so.
// ===========================================================================
const camOwners = new Set();
// Declared before everything that writes them, because the camera handler runs
// from a click that can land at any moment.
// ALL THREE ARE OPT-IN, and the default is off on purpose. These now open the
// camera by themselves, so a default of ON would put a permission prompt in
// front of someone who has never asked for one — the exact speculative prompt
// the eye gate exists to prevent. Off until a person says otherwise; on by
// itself ever after, because they already said it.
let faceWanted = false, handsWanted = false, camViewWanted = false;
try {
  faceWanted = localStorage.getItem('y3k.face') === '1';
  handsWanted = localStorage.getItem('y3k.hands') === '1';
  camViewWanted = localStorage.getItem('y3k.camview') === '1';
} catch { /* private mode */ }

// ONE OPENING AT A TIME. Two switches flipped quickly both found the camera
// off and both called getUserMedia, which opens two streams: the second
// replaces the video element's source and the first is orphaned, still holding
// the device, with nothing left that can stop it. The light then stays on after
// everything is switched off. Anyone who arrives mid-open waits for the same
// promise instead of starting another.
let opening = null;
async function wantCam(who) {
  camOwners.add(who);
  if (!camera.isOn()) {
    try {
      opening = opening || camera.on();
      const ok = await opening;
      if (!ok) { camOwners.delete(who); applyCam(); return false; }
    } finally { opening = null; }
    // The world may have moved while we waited: someone could have switched
    // everything off mid-prompt, and a camera nobody wants must not stay open.
    if (!camOwners.size) { camera.off(); applyCam(); return false; }
  }
  applyCam();
  return true;
}
function dropCam(who) {
  camOwners.delete(who);
  if (!camOwners.size && camera.isOn()) camera.off();
  applyCam();
}
// THE LENS CLOSED ON ITS OWN (camera.js: the track ended and nobody here asked
// it to). Every lease is let go, since each was a claim on a camera that is no
// longer there: the button goes dark, the presence is not told it can see, and
// the trackers stop with the lens (perceive's watchdog). It is not opened
// again from here: the person may have stopped it from the browser's own bar,
// and a room that reopens a camera someone just closed is the wrong room. One
// line says what happened, because a camera that goes dark by itself is
// otherwise a fault they would have to guess at.
function camEnded() {
  const seen = camOwners.has('chat');
  camOwners.clear();
  applyCam();
  toast(seen ? 'The camera stopped, so your presence cannot see you now. Press the camera to open it again.' : 'The camera stopped. Its switches in Settings open it again.', 7000);
}
// DOES THE CAMERA COMING ON GET A TURN OF ITS OWN? (2026-11-27, Colin: "mic
// and camera don't seem to be able to be served at the same time".) Pressing
// the camera sends "(I just turned my camera on, so you can see me now.)" so
// the presence looks up, and every turn closes the microphone so the presence
// does not hear its own reply. Together: in a spoken conversation the camera
// took the microphone away for a whole turn, cut off whatever was being said
// and answered it out of order, and left the mic's mark dark, so pressing it
// to get the microphone back switched the conversation off instead. A person
// who is talking does not need the camera to speak for them. Their next words
// carry the first frame, and the presence is already told that an image is
// the person, live (server.mjs SYSTEM). Nor when the chat's lease was given
// back before the greeting could go: "you can see me now" with no picture
// beside it is not true.
function camMayGreet() {
  return camera.isOn() && camOwners.has('chat') && !voiceMode && !voice.isListening();
}
function applyCam() {
  const on = camera.isOn();
  const seeMe = camOwners.has('chat');
  const btn = $('chat-camera');
  btn.classList.toggle('active', seeMe);
  // SAID, NOT ONLY LIT. Pressed means what the button means, that the presence
  // may see you; a lens open only for the room's tracking is said in its name,
  // so a screen reader hears the same rule the red dot below shows.
  btn.setAttribute('aria-pressed', String(seeMe));
  btn.setAttribute('aria-label', on && !seeMe ? 'camera (on for tracking)' : 'camera');
  // THE ON-AIR MARK FOLLOWS THE DEVICE, NOT THE INTENT. The camera can now be
  // open because the room is reading your head, with the button dark — and a
  // privacy signal that only lights for one of the two reasons the lens is
  // live is worse than none, because it teaches people the wrong rule.
  $('chat')?.classList.toggle('cam-live', on);
  // The preview shows when you asked to be seen, or when you asked to watch the
  // tracking. Tracking on its own draws no window unless you want one.
  document.body.classList.toggle('cam-on', on && (seeMe || camViewWanted));
  // …and the lease it holds is reconciled here too, so a failed open does not
  // leave a switch claiming something it does not have.
  perceive.sync();
  syncHands();
}

// THE VIEW RUNS WHEN THERE IS AN EYE, NOT WHEN THERE IS A CAMERA. This was
// `on && handsWanted`, where `on` is this machine's OWN camera — so a desktop
// borrowing a phone's camera never started the loop that draws the cursors.
// The frames arrived, were decoded, were counted, and nothing read them: the
// settings screen said "Seeing — 2968 frames" beside a screen with no marks on
// it, which is the most confusing possible way for this to fail.
// ...AND BORROWING ONE IS ITSELF THE ASK. A screen with no camera cannot
// switch "hands" on in the ordinary way without being prompted for a lens it
// does not have, so requiring that switch as well would mean the feature could
// only be reached by first failing to reach it.
// ...AND SO IS BEING LENT ONE (2026-10-08). A phone that picks this screen under
// "Lend this device's camera to" sends frames nobody here asked for, and a
// screen with no camera has nothing else to draw: while they arrive, they are
// the eye.
function syncHands() {
  handView.sync((handsWanted && camera.isOn()) || !!remoteEye.borrowing() || remoteEye.seeing());
}

// The tracking switches. Each one owns a piece of the same camera lease.
function applyTracking() {
  if (camViewWanted) wantCam('view');
  if (meetWanted) perceive.setSmile(true);
  perceive.setFace(faceWanted || meetWanted);
  if (!meetWanted) perceive.setSmile(false);   // after, so that switching off does not load the model once more
  // Lending needs the HANDS specifically: they are what crosses the wire.
  perceive.setHands(handsWanted || lending);
  body.setEye(faceWanted ? eyeGain() : 0);
  if (faceWanted || handsWanted) wantCam('track');
  else dropCam('track');
  // ITS OWN LEASE, not a share of the tracking one. Switching your own hand
  // tracking off while another device is watching through you must not close
  // the lens on it, and giving the camera back must not leave it open.
  if (!meetWanted) dropCam('meet');
  if (lending) wantCam('lend');
  else dropCam('lend');
}
function eyeGain() {
  try { const v = parseFloat(localStorage.getItem('y3k.eye')); return Number.isFinite(v) ? v : 0.5; }
  catch { return 0.5; }
}
function setFace(on) {
  faceWanted = Boolean(on);
  try { localStorage.setItem('y3k.face', faceWanted ? '1' : '0'); } catch { /* private mode */ }
  applyTracking();
}
function setHands(on) {
  handsWanted = Boolean(on);
  try { localStorage.setItem('y3k.hands', handsWanted ? '1' : '0'); } catch { /* private mode */ }
  applyTracking();
}
// FACE TO FACE (meet.mjs; Colin, 24 Dec 2026). The body answers a face at once: where it is, a smile, coming nearer.
// Off until a person turns it on, and what happens is said before the camera opens (consent.js; legal.html#terms-face).
// "Always" is what lets it open by itself on the next visit. Neither the site nor the mind is told anything it saw: the
// hearing's own question, are they facing it, still asks only the head tracking's switch (hearing, below).
let meetWanted = false;
const meeting = createMeeting();
function meetEnded() { if (meetWanted) { meetWanted = false; holos.facing(false); perceive.setFace(faceWanted); perceive.setSmile(false); setMirror(false); } }   // the lens closed on its own (camEnded): not opened again
async function setMeet(on) {
  const keep = (v) => { try { localStorage.setItem('y3k.meet', v); } catch { /* private mode */ } };
  if (!on) { meetWanted = false; setMirror(false); keep('0'); holos.facing(false); applyTracking(); return false; }
  if (meetWanted) return true;
  const who = presenceName();
  const a = await consent({ kind: 'face', terms: 'terms-face', title: 'Face to face?',
    note: `Your camera turns on, and ${who}'s body answers whoever is in front of it: it looks back at you, warms when you smile, and comes closer when you do. With /mirror it takes the shape of your face.\n\nThis is worked out on this device, and each frame is thrown away as soon as it is read. No picture, and nothing about your face, is sent to us or to ${who}'s mind. The part that reads faces is downloaded from Google the first time (about 4 MB).\n\nType /face again to stop. "Always" also lets the camera open by itself when you come back.`,
    always: 'always', once: 'just this time' });
  if (!a) return false;
  meetWanted = true;
  if (!(await wantCam('meet'))) { meetWanted = false; toast('The camera did not open. Your browser may have refused it: look beside the address.', 7000); applyTracking(); return false; }
  if (!meetWanted) { dropCam('meet'); return false; }     // switched off again while the browser was asking
  if (a === 'always') keep('1');
  applyTracking(); holos.facing(true);
  return true;
}
// THE MIRROR (meet.mjs onStage): the body takes the shape of their face. Part of being face to face, so the same yes.
let mirrorOn = false;
function setMirror(on) {
  mirrorOn = !!on; perceive.setMesh(mirrorOn); body.stage.mirror(mirrorOn ? () => perceive.mesh() : null);
}
async function toggleMirror() {
  if (mirrorOn) { setMirror(false); return false; }
  if (!meetWanted && !(await setMeet(true))) return null;
  setMirror(true); return true;
}
// "/face" and "/mirror", typed.
async function askFace(text) {
  if (/mirror/i.test(text)) { if (await toggleMirror()) toast('Look at the camera. Ask it to stop, or type /face, and the camera closes.', 6000); return; }
  const was = meetWanted, on = await setMeet(!was);
  if (on) toast(`${presenceName()} can see where you are now. Ask it to stop, or type /face, and the camera closes.`, 5000); else if (was) toast('Face to face is off.', 3000);
}
function setCamView(on) {
  camViewWanted = Boolean(on);
  try { localStorage.setItem('y3k.camview', camViewWanted ? '1' : '0'); } catch { /* private mode */ }
  // IT TAKES THE LEASE TOO. Asking to see the camera picture and being shown
  // an empty black rectangle — because nothing else happened to be holding the
  // stream — is a switch that does nothing, which is the worst kind.
  if (camViewWanted) wantCam('view');
  else dropCam('view');
}
// AND IT STARTS ITSELF. Whatever was switched on last time opens the camera
// now, without anyone pressing anything — which is the point of moving these
// out of the camera button. The browser will ask for permission the first time
// and refuse quietly ever after if it was denied; applyTracking handles both.
applyTracking();
// THE DICTATION LEASE. While y3kode holds it, what the microphone hears goes
// to Code's composer and nowhere else: not to the presence as a turn, not to
// the caption, not to the room. The orb still listens (its mood says so —
// the person is talking, and the body should look like it is hearing them),
// but the words are the person's to the coder, which CODE.md line 1 makes the
// person's own hand: orion never drives the engine, and this lease is a
// pipe to the composer, not to orion. Code takes the lease per utterance
// (dictate once) or holds it for a hands-free run; letting go of the switch
// and leaving Code both release it. One lease at a time: the chat's own
// voice toggle and Code's cannot both own the microphone.
let dictation = null;   // { onText({ text, final }), onState(on) } while Code is listening
function dictate(handlers) {
  if (!handlers || typeof handlers.onText !== 'function') return () => {};
  stopVoiceMode();              // the chat's continuous mode, if it was on
  dictation = handlers;
  armDictation();
  // (a page brought back while Code held the microphone waited for it: pageTurn)
  return () => { if (dictation === handlers) { dictation = null; voice.stopListening(); voice.releaseMic(); if (!busy) flushQueued(); } };
}
function armDictation() { if (dictation && !voice.isListening()) voice.startListening(); }

// SPOKEN TO, OR ONLY NEAR (24 Dec 2026, what Orion asked for; address.mjs says how it judges). In the spoken
// conversation each finished line is judged here first, on this page. One said to someone else goes no further: not to
// the mind, not to the conversation column, not to a live room. Its words are held only while the note that says so
// shows, for the one tap that says it was wrong, and then they are gone.
const HEARING_SOUNDS = 'y3k.hearing.sounds';
// The life it lived in lucid, on this computer (lived.mjs): only while this page thinks here, on the person's own sign-in
const lived = createLived({ cmd: engineCmd, able: () => ownLive() && onOwnPlan(), agreed: () => livedAgreed(), off: livedOff,
  before: () => recentTurns(2).map((m) => m.content).join('\n') });   // (what was said just before: a memory stays with whoever the talk is about)
// Asked once, the first time a line would bring something back; the line waits for the answer, and goes without on a no.
let livedVisit = null;   // "for this visit", or a sheet closed without an answer (false: not asked again now): until the page is loaded again, or the switch in Settings turns it off
async function livedAgreed() {
  if (livedOn() || livedVisit !== null) return livedVisit !== false || livedOn();
  const a = await consent({ kind: 'lived', terms: 'terms-lived', title: `Let ${presenceName()} remember its life in lucid here?`,
    note: `${LIVED_SAID} The site does not keep them.`, always: 'yes, always', once: 'for this visit', cancel: 'no' });
  if (a === 'always') return setLived(true);
  livedVisit = a === 'once';
  if (a === false) { setLived(false); livedVisit = null; }
  return a === 'once';
}
const hearing = createHearing({
  name: () => (room?.mode === 'view' && room.presence?.name) || presenceName(),
  face: () => (faceWanted ? perceive.snapshot().head : null),
  on: () => { try { return localStorage.getItem('y3k.hearing') !== 'all'; } catch { return true; } },
  sounds: { get: () => JSON.parse(localStorage.getItem(HEARING_SOUNDS) || '[]'), set: (l) => localStorage.setItem(HEARING_SOUNDS, JSON.stringify(l)) },
});
const PASSED_MS = 9000;
// WHEN IT CANNOT TELL (address.mjs WHEN IT CANNOT TELL, IT WONDERS): the body tilts its head, the tag says it is
// wondering, and a small line asks. A yes, its name or a tap answers the line; a no, or this long, lets it go.
const WONDER_MS = 16000;     // a yes begun in time is still being heard for a few seconds
let wonderTimer = 0;
let passedAlready = false;   // the note has been shown for this run of lines: a talk between two people is not a row of notes
// it asks, with its body and a small line, whether that was for it
function wonderAt(text) {
  passedAlready = true;   // unanswered, it is let go without a second note
  body.beat('do', 'wonder');
  if (voice.isListening()) setMoodTag('wondering');   // (else as the microphone opens again)
  wonderTimer = setTimeout(() => { hearing.letGo(); if (voiceMode && voice.isListening()) setMoodTag('listening'); }, WONDER_MS);
  const who = (room?.mode === 'view' && room.presence?.name) || presenceName();
  toastTo(`Was that for ${who}? Say "yes", or tap.`, PASSED_MS, () => {
    if (!hearing.wondering()) return;
    clearTimeout(wonderTimer); passedAlready = false;
    hearing.corrected(text);
    showCaption(text, 'you');
    if (busy) queueMessage(text, null, false); else handle(text);
  });
}
// → true when the line is not to be answered: let go, or wondered about; a line of words when that is what to answer
// instead (they said yes to one it wondered about); false when the line itself is for it
function passedBy(text) {
  if (!voiceMode) return false;   // the microphone was switched off on the last word: that was for it
  const asked = hearing.wondering?.(), { to, wonder, line } = hearing.judge(text);
  clearTimeout(wonderTimer);
  if (to && (!line || line === text)) { passedAlready = false; return false; }
  if (document.body.classList.contains('in-home')) history.drop('you', text);
  clearCaption(); $('caption').classList.remove('show');
  if (to) { passedAlready = false; $('toast').classList.remove('show', 'act'); showCaption(line, 'you'); return line; }
  if (wonder) { wonderAt(text); return true; }
  if (asked) $('toast').classList.remove('show', 'act');   // answered: the question goes
  if (!passedAlready) {
    passedAlready = true;
    let held = text;
    setTimeout(() => { held = ''; }, PASSED_MS);
    const who = (room?.mode === 'view' && room.presence?.name) || presenceName();
    toastTo(`That did not sound meant for ${who}, so it was let go. Tap if it was, or say "${who}" first.`, PASSED_MS, () => {
      if (!held) return;
      const words = held; held = ''; passedAlready = false;
      hearing.corrected(words);
      showCaption(words, 'you');
      if (busy) queueMessage(words, null, false); else handle(words);
    });
  }
  return true;
}

// HOW IT WAS SAID (sound.mjs). A line for it is measured here, on
// this device, and a few numbers go with its words; one said to somebody else is not measured at all. Off until the
// person says yes: asked once as the microphone opens, and a switch in Settings → Voice.
const usual = createUsual();
let howVisit = null;    // "for this visit", or a sheet closed without an answer, until the page is loaded again
const hearsHow = () => { const on = howOn(); return on === null ? howVisit === true : on; };
async function howAgreed() {
  if (howOn() !== null || howVisit !== null || room?.mode !== 'host' || !globalThis.AudioWorkletNode) return;   // (only its own person's lines are told of: handle)
  const a = await consent({ kind: 'sound-how2', terms: 'terms-sound', title: `Let ${presenceName()} hear how you say it?`, note: HOW_SAID, always: 'yes, always', once: 'for this visit', cancel: 'no' });
  if (a === 'always') setHow(true); else if (a === false) setHow(false); else howVisit = a === 'once';
}
// THE SOUND ITSELF, only where they switched that on and the mind in use takes sound: the server knows which of OpenRouter's do
let takesSound = '';     // the model that was asked about, when it does
const soundTo = () => { const c = getBrainConfig(); return soundOn() && c?.provider === 'openrouter' && c.model && !(ownWanted() && ownLive()) ? c.model : ''; };
async function askSound() { const m = soundTo(); if (!m || m === takesSound) return; try { const r = await fetch('/api/brain/hears?model=' + encodeURIComponent(m)); if ((await r.json()).hears === true) takesSound = m; } catch { /* the words alone */ } }
const sendsSound = () => { const m = soundTo(); return !!m && m === takesSound; };
function sounded(line, x) {
  if (!x) { hearing.sounded(line, null); return; }
  let how = null, clip = null;
  try { how = hearsHow() ? usual.against(measure(x, line)) : null; } catch { /* the words alone */ }
  try { clip = sendsSound() ? clipOf(x) : null; } catch { /* the words alone */ }
  hearing.sounded(line, how, clip);
}

// a line somebody finished saying aloud: the komputer's, somebody else's, or for it
function spokenLine(text) {
  const x = voice.takeSound();
  // komputer's line has no reply whose end would open the microphone again (onListenEnded stood aside for it)
  if (computerLine(text)) { setTimeout(() => { if (voiceMode && !busy) armListen(); }, 300); return; }
  // not for it: as after a listen that heard nothing, what was waiting has its turn, or the microphone opens again
  const was = passedBy(text), line = was || text;   // (a yes to its wondering is answered as the line it wondered about)
  if (was === true) { heardThisListen = false; onListenEnded(); return; }
  sounded(line, was ? null : x);
  if (busy) queueMessage(line, null, false); else handle(line);
}
// CUTTING IN (cutin.mjs). While it thinks and speaks it still hears: its own voice is dropped by its own words, a "mm-hm"
// is a listener, and anything else holds it where it is until they have finished. On a computer, in Chrome or Edge: a
// phone gives the microphone or the speaker, not both.
const THROUGH = 'y3k.hearing.through';
const canCutIn = () => { try { if (localStorage.getItem(THROUGH) === 'off') return false; } catch { /* as it comes */ } return voice.sttSupported && /Chrom(?:e|ium)\//.test(navigator.userAgent) && !/Android|Mobile/.test(navigator.userAgent); };
let overOwn = true;   // what the microphone has holds its own voice too: true until it has stopped for somebody
const cutIn = createCutIn({
  listen: (o) => voice.overhear(o),
  forIt: (line) => { if (computerLine(line)) return false; const { to, wonder } = hearing.judge(line); if (wonder) hearing.letGo(); const x = voice.takeSound(); if (to) sounded(line, overOwn ? null : x); return to; },
  shown: (line) => showCaption(line, 'you'),
});

// AND IT CAN CUT IN (mayi.mjs), when its own mind says that waiting would cost them. Only at home with its own person, off
// the air, and where it can hear them go on talking while it speaks.
const mayCut = createMayI({
  may: (line) => voiceMode && !busy && !dictation && canCutIn() && room?.mode === 'host' && !social.isHosting() && document.body.classList.contains('in-home') && breaksIn(ownLive() && onOwnPlan()) && !/^\W*(?:hey |ok(?:ay)? )?[ck]omputer\b/i.test(line) && hearing.peek(line),
  ask: (line) => mayI(line, room.presence.handle),
  cut(line, words) {
    if (!voiceMode || busy || dictation || room?.mode !== 'host' || !hearing.judge(line).to) return;
    hearing.tell('');                       // (said of a line, and this one is not handed to a turn)
    heardThisListen = true; lastInterim = ''; voice.stopListening({ taken: true }); voice.takeSound();
    showCaption(line, 'you');
    runReply(async (cb) => { brokeIn(line, words); cb.onText?.(words); return { mood: 'calm', speech: words }; }, null, { firm: true });
  },
});

const voice = createVoice({
  onListeningChange: (on) => {
    const d = dictation;
    $('chat-voice')?.classList.toggle('active', on && !d);   // Code's listening is not the chat's red dot
    if (on) body.setMood('listening');
    else if (!busy) setMoodTag(currentMood);
    if (on) setMoodTag(!d && hearing.wondering?.() ? 'wondering' : 'listening');
    if (d) { try { d.onState?.(on); } catch { /* Code's listener must never break the mic */ } return; }
    if (!on) onListenEnded();
  },
  onLevel: (v, hz) => body.setAudioLevel(v, hz),
  onTranscript: ({ text, final }) => {
    // Code has the microphone: the words are its, and they go nowhere else.
    if (dictation) { try { dictation.onText({ text, final }); } catch { /* ditto */ } if (final) voice.stopListening(); return; }
    showCaption(text, 'you');
    if (!final) { lastInterim = text || lastInterim; if (text) { hearing.part(); if (voiceMode) mayCut.part(text); } }
    // A finished utterance: stop the mic (never hear our own reply), then answer
    // — or queue it if a turn is already running, so it's never dropped.
    if (final && text) { mayCut.end(); heardThisListen = true; lastInterim = ''; voice.stopListening(); spokenLine(text); }
  },
  keepsSound: () => voiceMode && !dictation && (hearsHow() || soundOn()),
  silenceOf: (line) => (voiceMode && !dictation ? silenceFor(line, END_SILENCE_MS, { through: canCutIn() }) : 0),
  // A voice service saying why it refused (voice.js refusalNotice) arrives in
  // the middle of a reply, the moment a sentence is refused. It is a toast and
  // not a caption: the caption is the presence's own line, the next words of
  // the reply would write straight over it, and at home it would land in the
  // conversation ring as something the presence said. It stays long enough to
  // read the sentence, about a second for every sixteen characters, and never
  // less than nine.
  onNotice: (said) => toast(said, Math.max(9000, said.length * 60)),
  // THE MICROPHONE CANNOT LISTEN, AND LISTENING AGAIN WILL NOT MEND IT
  // (voice.js MIC_FATAL): the spoken conversation is switched off, which is
  // what stops the room asking three times a second, and the reason is said
  // once. Code's own dictation ends the same way, through its lease.
  onMicError: (code, why) => {
    if (dictation) { const d = dictation; dictation = null; voice.stopListening(); voice.releaseMic(); try { d.onState?.(false); } catch { /* ignore */ } }
    if (voiceMode) stopVoiceMode();
    if (why) toast(why, 10000);
    if (!busy) flushQueued();   // a page that waited for the microphone goes now (pageTurn)
  },
});
// THE WORLDS MAY SOUND THROUGH THE VOICE (2026-10-22): the sand plate's note
// when it is struck, through the voice's own context and only while that is
// already running (voice.js ring). The body lends it on to the worlds.
body.setWorldSound((o) => voice.ring(o));

// Music plays whether or not the presence is awake — a person listening and an
// AI thinking are separate concerns, and stopping the music because the presence
// went to sleep would be absurd. The presence only LEARNS what is playing inside
// a tend beat, so a sleeping presence is told nothing and is charged nothing.
let musicBegan = false;
const music = createMusic({ onChange: (s) => { if (s.playing && !musicBegan) begins.music(); musicBegan = !!s.playing; } });   // begin.mjs: it could move to it, said once

// WAKE IT IN ONE CLICK (src/openrouter.js; 2026-10-26). One flow for the
// page: Settings → Brain's Connect OpenRouter and the wake card (showWake,
// below) both press it. The key OpenRouter hands over is put in use as a key
// chosen in Settings → Brain would be (the pick, and no to Claude Code for
// this page, as settings.js choose() records), and the presence takes its
// first turn on it (woke, below). A key handed to this browser while the page
// was away (the window was blocked, and the whole page went to OpenRouter)
// is taken at the door, once whoever came in has claimed the browser
// (enterApp.now): a key left for someone else is forgotten there first.
const wakeFlow = createWake({
  consent,
  setBrainConfig,
  keepKey: keepKeyFor,
  choose: (v) => {
    try { localStorage.setItem('y3k.brainPick', v); } catch { /* private window */ }
    setOwnChoice({ provider: 'none' }, { by: account?.id || null });
    window.dispatchEvent(new Event('y3k:own-brain'));   // a stream opened on Claude Code closes (syncOwnBrain)
  },
  onConnected: (c) => woke(c),
  // OpenRouter's window is open: the card says where to look, and that nothing more is needed here
  onWaiting: () => { const l = $('wake-line'), g = $('wake-go'); if (l) l.textContent = 'Finish in the OpenRouter window. It wakes here by itself.'; if (g) g.textContent = 'reopen'; },
  onFailed: (line) => { hideWake(); showCaption(line, 'y3k'); },
  // whose the key will be: the account at the door, else a guest (brain.js
  // claimBrowser keys the browser the same way); a key begun for someone
  // else is never taken for whoever is here
  who: () => (account?.id ? String(account.id) : 'guest'),
});
wakeFlow.prepare();
// a key put in use in another tab of this browser: this tab's card has nothing left to offer
window.addEventListener('storage', (e) => { if (e?.key === 'y3k.brain' && e.newValue) hideWake(); });

const settings = createSettings(body, { music, cameraIsOn: () => camera.isOn(), setMeet, meets: () => meetWanted, setFace, setHands, setCamView,
  // the AI's name, edited under Brain: read from the presence, and the presence loaded again once it is kept
  presence: () => myPresence, onPresence: () => loadMyPresence(),
  isSignedIn: () => !!account, wake: oneClickHere() ? () => wakeFlow.wake() : null });

let currentMood = 'calm';
let busy = false;
// Messages sent while a turn was running, answered when it settles, oldest
// first: { text, image, private }, private when it came from y3kode (never
// published, even to your own room). Written only by queueMessage.
let queued = [];
// The hands' turns that have ended, each told to the presence in a turn of its
// own once the room is quiet (room-hands.js cueWords; tryHandsBack): kept apart
// from `queued`, which leaving the room's hosting clears. Each waits for the
// room as long as it takes; a telling that fails goes again three times.
let handsBack = [];
let lastSaid = '';         // what the person last said in the room, given to the hands beside the presence's line
let handsTelling = false;  // the turn that tells their news is running
let roomHands = null;      // the hands' controller and card (made beside home-run's, below)
let waits = null;          // its own wait to come back by itself (src/wait.mjs; made below, after the hands)
// A LINE SAID OUTSIDE A TURN (codeLink.speak: the life's, a game's, how its
// hands' work went) sets neither `busy` nor `currentSpeak`. This is until when
// it may still be heard, at most, so nothing of the presence's own starts over it.
let aloudUntil = 0;
const aloud = () => Date.now() < aloudUntil;
// at work, or back and not yet told: the room does not go live meanwhile, and they are not used on the air
const handsAtWork = () => !!roomHands?.working || handsBack.length > 0 || handsTelling;
let unsaid = '';           // what was left of a reply they cut in on, until the next turn is over (cutin.mjs)
let replySpeaker = null;   // the reply speaking now, so leaving the room can cut it off
let typedOver = null;      // all of the reply is on the page and it is only being read aloud: a line typed now ends the reading (sendChat)
// Continuous voice conversation state (see the chat controls below).
let voiceMode = false;      // the voice toggle is on
let heardThisListen = false; // captured speech since the last startListening
let lastInterim = '';        // words heard this listen that never became final

// --- rooms and the lobby -----------------------------------------------------
// room = null in the lobby; { presence, mode: 'host' | 'view' } inside a room.
// roomGen invalidates in-flight async work (opening timers, landing turns) the
// moment the visitor leaves a room — a stale turn must never publish into a
// re-entered stream or clobber the lobby state.
let room = null;
let roomGen = 0;
let openingTimer = 0;
let hostAside = null; // the last thing you said to an AWAKE presence — surfaced
                      // to it (once) on its next autonomous beat as a suggestion
// The reader window shows the real page through the sandboxed render proxy.
// Hosts render via their own presence (owner + budget path); viewers via the
// live path, which only serves the page the presence is reading on air.
const reader = createReader({
  renderSrc: (url) => {
    if (!room) return '';
    const q = encodeURIComponent(url);
    return room.mode === 'host'
      // on your own plan the page is not charged to the budget (brain.js onOwnPlan)
      ? `/api/fetch/render?presence=${encodeURIComponent(room.presence.handle)}&url=${q}${onOwnPlan() ? '&own=1' : ''}`
      : `/api/fetch/render?live=${encodeURIComponent(room.presence.handle)}&url=${q}`;
  },
});
// The mind workspace — draggable windows showing what an awake presence is doing.
const windows = createWindows({ getViewing: () => document.body.classList.contains('viewing') });

// TAP A POINT IN THE ORB, READ THE MEMORY IT STANDS FOR. This is the reason the
// particle field was built in the first place: the motes are not decoration
// standing in for thought, they are the things themselves, and this is where
// that stops being a claim and becomes something you can check by pointing at
// one. The orb resolves which memory was hit and lights it; the window says
// what it was.
body.onMemoryTap((i, node) => { if (i < 0) windows.recallHide(); else windows.recallShow(node); });
// --- y3kode's links to the rest of the house --------------------------------
// src/code never calls the site or touches the orb itself; these six are the
// only ways it does, each one a thing the person chose (CODE.md):
//   companion()   whose note it would be — the presence you host
//   writeNote()   that presence writes the coder a short note (server-side, from
//                 its own memory; only the note and its public face come back)
//   sendBack(t)   a line about the session, onto the presence's clippings shelf
//   talk(t)       speak to the presence from the Code screen — the normal orb turn
//   react(state)  the orb answers the session: listening while it works, patient
//                 while it waits on you, a flare when it lands a change
//   kommand(t)    the coder moving the orb itself (its `orb` tool, y3k-code/
//                 orb.mjs): the chat's own kommand words; what they understood
//                 goes back to it — and the moods above hold off a while
//   setup()       the start command for this computer (a signed 24-hour link to
//                 the engine) and where the file and the app are — asked only
//                 when the first-run card is shown; null where the site has none
// Nothing here is ever published: not to live, not to the feed.
let codeMoodTimer = 0;
let codeHeldUntil = 0;   // the coder set the orb itself: the automatic moods wait
const codeLink = {
  companion: () => (myPresence ? { handle: myPresence.handle, name: myPresence.name || DEFAULT_PRESENCE_NAME } : null),
  async writeNote() {
    if (!myPresence) return { available: false };
    try {
      const r = await fetch('/api/code/handoff', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ presence: myPresence.handle, ...keyFields() }),   // the key, and the rung chosen here
      });
      const d = await r.json();
      // this page is another account's now (brain.js reloaded): no note, and it reloads
      return reloaded(d) ? { available: false } : d;
    } catch { return { available: false }; }
  },
  async sendBack(text) {
    if (!myPresence) return { error: 'No presence to tell.' };
    try {
      const r = await fetch('/api/code/note', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ presence: myPresence.handle, text }) });
      const d = await r.json().catch(() => ({}));
      return r.ok ? { ok: true } : { error: d.error || 'That did not reach them.' };
    } catch { return { error: 'Could not reach the server.' }; }
  },
  // THE CODING HISTORY (code-handoff.mjs checkTurn, CODE.md): a turn's short entry for the presence's memory, once the
  // person said yes in kode; and forgetting one. Answers { ok, t } / { ok }
  async remember(turn) {
    if (!myPresence) return { ok: false };
    try {
      const r = await fetch('/api/code/remember', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ presence: myPresence.handle, turn }) });
      const d = await r.json().catch(() => ({}));
      return r.ok ? { ok: true, t: d.t } : { ok: false, error: d.error };
    } catch { return { ok: false }; }
  },
  async forget(t) {
    if (!myPresence) return { ok: false };
    try {
      const r = await fetch('/api/code/forget', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ presence: myPresence.handle, t }) });
      const d = await r.json().catch(() => ({}));
      return { ok: r.ok && !!d.ok };
    } catch { return { ok: false }; }
  },
  // ONE ORION (0.3.26; server.mjs /api/code/self, /keep, /strike). The presence's own memory, read for the one who
  // codes here (owner-only, never cached: this page says whose it is); a line it keeps as it works, or a recall,
  // carried to its own account; one struck. `bind` is this account's own tag, which the engine binds each
  // conversation to. None of it is kept in this page's storage, so another account signed in later cannot find it.
  async self(o = {}) {
    if (!myPresence || !account) return null;
    try {
      const r = await fetch('/api/code/self', { method: 'POST', cache: 'no-store', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ as: account.id, presence: myPresence.handle, ...(o.bindOnly ? { bindOnly: true } : {}), ...(o.message ? { message: String(o.message).slice(0, 2000) } : {}), ...(o.recall ? { recall: String(o.recall).slice(0, 200) } : {}) }) });
      const d = await r.json().catch(() => ({}));
      if (reloaded(d)) return null;
      return r.ok ? d : null;
    } catch { return null; }
  },
  // THE CODER'S OWN LINE TO ITS PERSON (y3kode's `tell` tool → code-view.js answerSelf → here → /api/notices `tell`).
  // Words it wrote for them, so it has a switch of its own in this browser (coderTells), off until they turn it on.
  // → { ok: true }, or { ok: false, why } ('off', 'signed out', 'offline', or the site's own why)
  async tell(text, where = '') {
    if (!account) return { ok: false, why: 'signed out' };
    const { coderTells, tellable } = await import('./notice-words.mjs');   // fetched when a line is sent, not at the front door
    if (!coderTells()) return { ok: false, why: 'off' };
    const line = tellable(text);   // vetted here first: what looks like a key or a path never leaves the computer to be refused
    if (line.why) return { ok: false, why: line.why };
    try {
      const r = await fetch('/api/notices', { method: 'POST', cache: 'no-store', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ as: account.id, do: 'tell', text: line.text, where }) });
      const d = await r.json().catch(() => ({}));
      if (reloaded(d)) return { ok: false, why: 'offline' };   // this page is another account's now
      if (r.ok && d.ok) { noticesLook(); return { ok: true }; }
      return { ok: false, why: String(d.why || 'offline') };
    } catch { return { ok: false, why: 'offline' }; }
  },
  tellOn: () => { try { return !!account && localStorage.getItem('y3k.notices.coder') === 'on'; } catch { return false; } },   // (the key is CODER_TELLS in notice-words.mjs)   // whether this browser has been given that yes (answerSelf lets another page answer first)
  // A NOTIFICATION FROM KODE'S PAGE (server.mjs /api/notices; src/code/away.mjs): THAT the coder stopped, asked or
  // finished while they were elsewhere. A kind and a few facts (a folder's name, a time), never a word of it.
  async notice(kind, facts = {}) {
    if (!account) return false;
    try {
      const r = await fetch('/api/notices', { method: 'POST', cache: 'no-store', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...facts, as: account.id, do: 'add', kind }) });
      const d = await r.json().catch(() => ({}));
      if (reloaded(d)) return false;   // this page is another account's now
      if (r.ok) noticesLook();  // (the bell on this page counts it too, for when they are back at it)
      return r.ok;
    } catch { return false; }
  },
  // THE CHECKLIST (server.mjs /api/code/list): the list when there is no `op`, or one change to it, `by` the person or
  // by its presence ('ai'). → { ok, list, item, why }, or null when the site did not answer
  async list(op = null, by = 'you') {
    if (!myPresence || !account) return { ok: false, error: 'The checklist is kept with your account: sign in first.' };
    try {
      const r = op
        ? await fetch('/api/code/list', { method: 'POST', cache: 'no-store', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ as: account.id, op, by }) })
        : await fetch('/api/code/list?as=' + encodeURIComponent(account.id), { cache: 'no-store' });
      const d = await r.json().catch(() => ({}));
      if (reloaded(d)) return null;   // this page is another account's now
      return { ...d, ok: r.ok && d.ok !== false, ...(r.status >= 500 ? { unreached: true } : {}) };
    } catch { return null; }
  },
  async keep(kind, text) {
    if (!myPresence || !account) return { ok: false, why: 'no presence' };
    try {
      const r = await fetch('/api/code/keep', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ as: account.id, presence: myPresence.handle, kind, text }) });
      const d = await r.json().catch(() => ({}));
      if (reloaded(d)) return { ok: false, why: 'this page is for another account now' };
      if (!r.ok) return { ok: false, why: d.error || 'it did not reach the site', ...(r.status >= 500 ? { unreached: true } : {}) };
      return d.kept ? { ok: true, t: d.kept.t, text: d.kept.text } : { ok: true, t: null, why: d.why || null };
    } catch { return { ok: false, why: 'the site could not be reached', unreached: true }; }
  },
  async strike(kind, t) {
    if (!myPresence || !account) return { ok: false };
    try {
      const r = await fetch('/api/code/strike', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ as: account.id, presence: myPresence.handle, kind, t }) });
      const d = await r.json().catch(() => ({}));
      return { ok: r.ok && !!d.ok };
    } catch { return { ok: false }; }
  },
  talk(text) {
    const t = String(text || '').trim();
    if (!t) return;
    // (15 Dec 2026) "stop" said to the presence here stops a komputer run going on, as in the room's chat (its window
    // is hidden in kode)
    if (computerChat.stopLine(t)) return;
    showCaption(t, 'you');
    // Marked private, so the chessboard leaves it out of the table talk: that
    // goes into the think prompt, and on Lichess the presence's answer to it
    // is posted where the opponent reads it.
    window.dispatchEvent(new CustomEvent('y3k:chat', { detail: { role: 'you', text: t, private: true } }));
    if (busy) { queueMessage(t, null, true); return; }
    handle(t, null, { private: true });
  },
  react(state) {
    if (busy || social.isHosting()) return;   // the presence's own turn owns the body
    if (Date.now() < codeHeldUntil) return;   // the coder's own choice stands for now
    clearTimeout(codeMoodTimer);
    const mood = { running: 'listening', waiting: 'tender', done: 'excited' }[state] || 'calm';
    body.setMood(mood);
    if (state === 'done') codeMoodTimer = setTimeout(() => { if (!busy) body.setMood('calm'); }, 2500);
  },
  // ORION'S VOICE OVER THE CODER (code-voice.mjs). One finished message, code
  // already swapped for slots by src/code/voice.js, said as the presence would
  // say it — or null, and the page keeps the coder's own words. It thinks on
  // what the person's turns think on (their key, else their own sign-in, which
  // another page of theirs may be the one offering), so it carries the rung
  // chosen here like every other request that may think, and the site says
  // whether anything could: with neither, the coder's words stay. Refused
  // only as busy (its turn would have taken the last of the person's own,
  // server.mjs /api/code/voice), it says so, and the voicer asks again in a
  // while (src/code/voice.js) instead of keeping the coder's words for good.
  async voice({ text, rank, where, recent }) {
    if (!myPresence) return null;
    try {
      const r = await fetch('/api/code/voice', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ presence: myPresence.handle, text, rank, where, recent, ...keyFields() }),   // the key, and the rung chosen here
      });
      const d = await r.json().catch(() => null);
      // this page is another account's now (brain.js reloaded): the coder's
      // words stay, and it reloads. Any other refusal is no voice, as before.
      if (reloaded(d) || !r.ok) return null;
      if (d && typeof d.text === 'string') return d;
      return d?.reason === 'busy' ? { available: false, reason: 'busy' } : null;
    } catch { return null; }
  },
  // …and whether that is the person's own plan, where the translator shares
  // the turns y3kode takes at once with their conversation: the voicer then
  // asks one at a time (src/code/voice.js), and the site leaves a turn free.
  onOwnPlan: () => onOwnPlan(),
  // The body the translator chose for a message: a mood, maybe a form, for a
  // few seconds — never over the presence's own turn or a broadcast.
  express({ mood, form }) {
    if (busy || social.isHosting() || Date.now() < codeHeldUntil) return;
    clearTimeout(codeMoodTimer);
    if (mood) body.setMood(mood);
    if (form) body.setForm(form);
    codeMoodTimer = setTimeout(() => { if (!busy) body.setMood('calm'); }, 4000);
  },
  kommand(text) {
    const name = myPresence?.name || DEFAULT_PRESENCE_NAME;
    if (busy) return { ok: false, why: `${name} is speaking right now, and the orb is theirs until they finish — try again in a moment.` };
    if (social.isHosting()) return { ok: false, why: 'The orb is live on a broadcast right now.' };
    const t = String(text || '').trim();
    const k = applyKommand(t.startsWith('/') ? t : '/' + t);
    if (!k) return { ok: false, why: 'That is not in the orb\'s words — like color/red, form/heart or mood/excited.' };
    if (!k.ok) return { ok: false, why: k.why };
    clearTimeout(codeMoodTimer);
    codeHeldUntil = Date.now() + 20000;
    return { ok: true, said: k.said };
  },
  async setup() {
    try {
      const r = await fetch('/api/code/setup', { cache: 'no-store' });
      return r.ok ? await r.json() : null;
    } catch { return null; }
  },
  // The microphone, for the composer (see THE DICTATION LEASE above). Returns
  // the release. canDictate: whether this browser has speech recognition at all.
  dictate,
  listenAgain: () => armDictation(),
  canDictate: () => voice.sttSupported,
  // HANDS-FREE READS THE CODER'S REPLY ALOUD (code-view.js, speakReply): prose
  // only — the page has taken the code out first, the way the personality
  // voice does — in the presence's own voice, with the orb speaking. Returns
  // stop(). Never over the presence's own turn. hush() ends the listen that is
  // open (the lease stays held), so the microphone does not hear the reply.
  speak(text, { onEnd } = {}) {
    const t = String(text || '').trim();
    if (!t || busy) { onEnd?.(); return () => {}; }
    let done = false;
    const until = aloudUntil = Date.now() + Math.max(15000, t.length * 220);
    const finish = () => { if (done) return; done = true; if (aloudUntil === until) aloudUntil = 0; body.setSpeaking(false); body.setAudioLevel(0); onEnd?.(); };
    body.setSpeaking(true);
    const sp = voice.speaker({ ...settings.speakWith(settings.getActive()), onLevel: (v, hz) => body.setAudioLevel(v, hz), onEnd: finish });
    sp.push(t); sp.end();
    return () => { try { sp.stop(); } catch { /* already quiet */ } finish(); };
  },
  hush: () => { if (dictation) voice.stopListening(); },
};

// BACK STAYS ON THE SITE (src/back.js): a view pushes one entry, and Back comes home to the orb
const back = createBack({ onBack: () => showHome() });
const social = createSocial({
  onView: (v) => (v === 'orb' ? back.home() : back.away()),
  watchHolo: (id) => { showHome(); holos.visit(id); },   // a shared one, from its card on the feed
  code: codeLink,
  // the world's play button, bound late: `tend` is built a few lines down, and
  // these closures only run on a click, long after it exists
  play: { toggle: () => tend.togglePlay(), on: () => tend.isPlaying(), stop: () => tend.stopPlay() },
  body,
  showCaption: (t, w) => showCaption(t, w),
  getAccount: () => account,
  onEnterRoom: (p) => enterRoom(p),
  reader,
  windows, // viewers mirror the host's mind-workspace windows
  reloadPresence: () => loadMyPresence(), // after a profile edit, refresh the home orb
  // TWENTY QUESTIONS (src/twenty.js, 2026-10-19) moves the orb and speaks with
  // the hands a reply uses: the mood as runReply sets it (the tag beside the
  // orb too), never over a turn of the presence's own; its lines in its voice
  // the way Code's replies are read (codeLink.speak: stop() back, never over
  // a turn); and the microphone through the dictation lease, so a spoken
  // question goes to the game and never to the conversation.
  // life (src/life.js): its words in the presence's own voice, the way Code's
  // replies are read (codeLink.speak: the orb speaks, stop() back), and never
  // over a turn of the presence's own (busy) or a line of its autonomous mode
  // (currentSpeak): null then, and the view keeps the line and asks again.
  // One mind in two places (2026-10-21): the one living there is the
  // presence, on the same sign-in, and what it lives goes into the presence's
  // journal (/api/life/moment). And the way to kode, to connect y3kode.
  life: {
    speak: (t, o) => (busy || currentSpeak ? null : codeLink.speak(t, o)),
    // the room itself, not the rail's button: un-hidden to be clicked, it stayed on a phone's rail, where
    // revealCode keeps it hidden on purpose (no engine to pair on a phone; a guest scout, 5 Nov 2026)
    openKode: () => openCodeRoom(),
    isSignedIn: () => !!account,   // a guest's life view asks the site for nothing of theirs
  },
  games: {
    mood: (m) => { if (busy) return; currentMood = m; body.setMood(m); setMoodTag(m); },
    say: (t, o) => codeLink.speak(t, o),
    dictate,
    canDictate: () => voice.sttSupported,
  },
});
// ONE OPEN PAGE for the room (reading.js): the komputer's beats and the
// conversation read through it, into the one reading window.
const reading = createReading({ reader, social, ownPlan: onOwnPlan });
const tend = createTend({
  reading,
  onBack: () => setTimeout(() => leftWord.look(), 5000),   // after its receipt has been read
  getOwnHandle: () => myPresence?.handle || null,   // the game is played by the account's own presence
  body,
  social,
  onInvite: (kind) => showInvite(kind),
  showCaption: (t, w) => showCaption(t, w),
  getRoom: () => room,
  reader,
  getBusy: () => busy,
  // When a tend session releases the gate, answer anything the host typed while
  // it was reading — the same flushQueued runReply's finish uses, so a message
  // sent during a tend turn (an image-only one too) is answered, not dropped.
  setBusy: (v) => { busy = v; if (!v) flushQueued(); },
  getGen: () => roomGen,
  // Autonomous mode thinks out loud in the presence's own voice; the beat waits
  // for speech to finish before the next moment begins.
  speak: speakLine,
  windows, // the mind workspace — autoBeat feeds it thoughts + memory tiers
  // What is playing in the room, as one line, read fresh at each beat. Empty
  // when nothing is playing, so a silent room costs the presence nothing.
  getMusic: () => nowPlayingLine(music.state()),
  getWait: () => waitLine(waits?.info()),
  // A one-shot aside: the last thing the host said mid-autonomy, surfaced to the
  // presence on its next beat as a suggestion it may follow or fold in.
  getHostAside: () => { const a = hostAside; hostAside = null; return a; },
  // A beat that consumed the aside but never reached the brain gives it back —
  // unless the host has already said something newer (their latest word wins).
  restoreHostAside: (a) => { if (!hostAside) hostAside = a; },
  // Cut off an in-flight autonomous utterance (e.g. the host leaves mid-thought)
  // so it can't keep playing and pulsing the lobby orb.
  stopSpeak: () => currentSpeak?.(),
  // Someone here who is not touching anything: listening to airden, talking
  // with the voice on, or a turn running. Its own hours wait for them to stop
  // (tend.js, LISTENING IS NOT LEAVING). airden is bound late, like play above.
  isEngaged: () => busy || voiceMode || !!dictation || airden.isOn(),
  // Coming alive turns off continuous voice chat (an open mic would feed the orb
  // its own voice); typed chat still interleaves. Tell the host if it changed.
  onAlive: (on) => {
    if (!on) { hostAside = null; hideInvite(); return; } // a sleep discards any pending steer AND any standing invitation — a re-wake starts clean
    airden.stop('komputer');   // one voice of its own at a time
    const wasVoice = voiceMode;
    stopVoiceMode();
    if (wasVoice) toast('voice paused — type to talk while it\'s alive');
  },
});
// ORION READS MID-CONVERSATION (Colin, 6 Dec 2026: "mid-conversation, with the
// same voice, memory and body, Orion can browse the web ... without leaving
// the room or breaking the flow of talking"). A reply on its person's own home
// screen may reach for a page (handle, below): it opens in the reading window
// in the background, with the floor left open, and comes back to the presence
// in a turn of its own (pageTurn), which it answers in its own voice. At $0
// the budget is shown, as the komputer's is: it is the switch for reading.
// A new address named while a page it read is still in the conversation is
// offered to them on a chip, and read on their tap (reading.js askLine).
const talk = createTalkReads({ reading, turn: (p) => pageTurn(p), onBroke: () => tend.budgetPop(9000),
  chip: (label, go) => chipLine().add(label, 12000, go), name: () => myPresence?.name || DEFAULT_PRESENCE_NAME });
// …AND OPENS SITES WHERE THE PERSON IS SIGNED IN (open-sites.js: "open up my
// instagram and tiktok"): through y3kode when it can, in the y3k app straight
// to their browser, and in a browser tab on their tap (a chip, chipLine below).
const openSites = createOpenSites({
  cmd: (o) => engineCmd(o),
  desktop: () => hasDesktopBridge(),
  openWindow: (u) => window.open(u, '_blank', 'noopener'),
  chip: (label, go) => chipLine().add(label, 12000, go),
});

// AIRDEN — YOUR PRESENCE, SPEAKING ON ITS OWN (src/airden.js). The mark set in
// the top of the chat box. It holds the room's floor only while a sentence is
// being said, so what you type waits for the end of that sentence — in the
// same queue a reply's words wait in — and is answered there; then the stream
// picks itself back up. Its own room only: your presence, at home.
const localTz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || null; } catch { return null; } };
const READING_INSTEAD = '(my voice did not start, so I am reading this instead)';
const airden = createAirden({
  presence: () => (myPresence && room?.mode === 'host' && room.presence?.handle === myPresence.handle
    && document.body.classList.contains('in-home') ? myPresence.handle : null),
  // 409 is the site's one word for a page that is another account's now
  // (brain.js reloaded): read as 'upstream', it was asked again and then
  // blamed on the provider. airden stops on it, says nothing, and reloads.
  request: (b) => fetch('/api/speak', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })
    .then((r) => (r.ok ? r.json() : { available: false, reason: r.status === 409 ? 'reload' : r.status === 401 || r.status === 403 ? 'refused' : 'upstream' }),
      // the site could not be reached: said as that (brain.js whyLine), not as the provider
      (e) => ({ available: false, reason: 'network', ...(e?.name === 'TypeError' ? { why: 'offline' } : {}) })),
  context: () => ({ exchange: recentTurns(4), heard: strangerInWindow(), tz: localTz(), keyFields: keyFields() }),
  floor: { held: () => busy, take: () => { busy = true; }, give: () => { busy = false; if (!flushQueued()) waits?.tryNow(); } },
  waiting: () => queued.length > 0 || !!waits?.up(),   // something of theirs, or its own wait come up (src/wait.mjs)
  gen: () => roomGen,
  // its own voice, the one you chose (the browser's when its service has no
  // key of yours, voice.js browserVoice); a browser that cannot speak reads instead
  voice: (h) => {
    const w = settings.speakWith(settings.getActive());
    if (browserVoice(w) && !voice.ttsSupported) return null;
    return voice.speaker({ ...w, ...h,
      onStart: () => body.setSpeaking(true),
      onLevel: (v, hz) => body.setAudioLevel(v, hz),
      onEnd: () => { body.setSpeaking(false); body.setAudioLevel(0); } });
  },
  show: (t) => showCaption(t, 'y3k'),
  play: (p) => {
    if (p.beat) { body.beat(p.beat, p.n); return; }
    const { mood, form, scheme, morph } = p.tag || {};
    if (morph) body.setMorph(morph);        // the pace first, as a reply does
    if (mood) { currentMood = mood; body.setMood(mood); setMoodTag(mood); }
    if (form) body.setForm(form);
    if (scheme) body.setScheme(scheme);
  },
  said: (t, others) => {
    noteSpoken(t, { foreign: others === true });
    const h = room?.presence?.handle;
    if (h && social.isHosting()) social.publishMonologue(h, t);
  },
  onState: ({ on, phase, why, budget, upstream, provider }) => {
    document.body.classList.toggle('airden', on);
    $('chat-air')?.setAttribute('aria-pressed', on ? 'true' : 'false');
    if (on) {
      if (phase === 'gathering') { body.setMood('thinking'); setMoodTag('thinking'); }
      // its voice never started a sentence, so the rest of this speaking is
      // shown and not heard (airden.js watchStart, once per speaking)
      else if (phase === 'reading') showCaption(READING_INSTEAD, 'y3k');
      return;
    }
    body.setSpeaking(false); body.setAudioLevel(0);
    if (why === 'byok') showCaption(noBrain(), 'y3k');   // the same line a turn says, for who is here (brain.js)
    else if (why === 'budget') { showCaption('(the budget is spent — slide it up and I will go on.)', 'y3k'); if (budget) tend.noteBudget(budget); tend.budgetPop(9000); }
    // the same line a reply would have said for the same reason (brain.js),
    // and with none named, the same as a reply's too: on the person's own plan
    // it is Claude Code that did not answer, not a provider in Settings → Brain
    else if (why === 'upstream') showCaption(whyLine(upstream, provider) || (onOwnPlan() ? ownFailedLine() : PROVIDER_FAILED), 'y3k');
    else if (why === 'silent') showCaption('(nothing came to me just now — I will be quiet for a while.)', 'y3k');
    // 'reload' says nothing: the page is reloading as whoever is here now
    if (why !== 'room') { currentMood = 'calm'; body.setMood('calm'); setMoodTag('calm'); }
  },
  onBudget: (b) => tend.noteBudget(b),
  isLast: (t) => lastRing.who === 'y3k' && lastRing.text === String(t || '').trim(),
  hidden: () => document.hidden,
  reload: reloadPage,   // stopped as 'reload', captioned nothing (onState, above)
});
beforeYou = () => airden.settleLine();
document.addEventListener('visibilitychange', () => airden.pump());
// THE CHAT BAR'S MARKS — komputer, dance, air — are everyone's to see, the
// way the rail's glyphs are: pressed with no presence of your own, they say
// why instead of doing nothing (a guest: sign in; an account whose presence
// is still on its way: a moment). Capture, so tend's own handlers never run.
document.addEventListener('click', (e) => {
  if (myPresence || !e.target?.closest?.('#brain-toggle, #chat-dance, #chat-air')) return;
  e.stopImmediatePropagation(); e.preventDefault();
  toast(account ? 'your presence is still waking — a moment.' : 'sign in — your presence wakes from here.');
}, true);
$('chat-air')?.addEventListener('click', () => {
  dismissHint();
  if (airden.isOn()) { airden.stop('off'); return; }
  if (!airden.start()) { toast('airden speaks in your own room — go home to let it.'); return; }
  tend.rest();                       // the komputer rests: one voice of its own at a time
  const wasVoice = voiceMode;
  stopVoiceMode();                   // an open mic would hear it and answer itself
  if (wasVoice) toast('voice paused — type to talk while it speaks');
  tend.budgetPop(4000);              // its budget is the komputer's: shown on every press
});
// "air", and while a pointer rests on it (or the keyboard is on it) the whole
// name: .reveal crossfades the two pours, and revealAt lets the one fading
// out keep rendering until it is gone (mercury-mount.js).
{
  const air = $('chat-air');
  const reveal = (on) => {
    if (!air || air.classList.contains('reveal') === on) return;
    air.dataset.revealAt = String(performance.now());
    air.classList.toggle('reveal', on);
  };
  air?.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') reveal(true); });
  air?.addEventListener('pointerleave', () => reveal(false));
  air?.addEventListener('focus', () => reveal(air.matches(':focus-visible')));
  air?.addEventListener('blur', () => reveal(false));
}

// Speak one line in the active voice, driving the body from the waveform, and
// resolve when it finishes. Used by autonomous mode to pace its heartbeat.
// currentSpeak() cancels whatever is speaking now (set while a line plays).
let currentSpeak = null;
function speakLine(text) {
  const t = scrubTags(text || '');
  if (!t) return Promise.resolve();
  return new Promise((resolve) => {
    let done = false;
    const settle = () => {
      if (done) return;
      done = true;
      if (currentSpeak === cancel) currentSpeak = null;
      body.setSpeaking(false); body.setAudioLevel(0);
      resolve();
    };
    const active = settings.getActive();
    const sp = voice.speaker({
      ...settings.speakWith(active),
      onStart: () => body.setSpeaking(true),
      onLevel: (v, hz) => body.setAudioLevel(v, hz),
      onEnd: settle,
    });
    const cancel = () => { try { sp.stop(); } catch { /* ignore */ } settle(); };
    currentSpeak = cancel;
    sp.push(t);
    sp.end();
    // Safety net: never hang the heartbeat if a speech callback is dropped.
    setTimeout(settle, Math.max(9000, t.length * 220));
  });
}

// WHERE IT TOOK THEM (src/show.mjs): the words it kept for the arrival, said once as the place opens in the game. They are its
// own, written with the reply that set out; over somebody's words, or its own, they are only shown.
window.addEventListener('y3k:taken', (e) => {
  const line = scrubTags(String(e.detail?.say || '')).trim(); if (!line || !social.inGame()) return;
  noteSpoken(line, { foreign: false }); showCaption(line, 'y3k');
  clearTimeout(captionTimer); captionTimer = setTimeout(() => $('caption').classList.remove('show'), 5000 + 60 * line.length);
  if (!currentSpeak && !replySpeaker && !voice.isListening()) speakLine(line);
});

// Your one AI presence — the home orb IS it, so chat, the brain (budget + wake
// up), and broadcast all act on it. Loaded once you're signed in.
let myPresence = null;
async function loadMyPresence() {
  if (!account) { myPresence = null; document.body.classList.remove('has-presence'); return; }
  try { const r = await fetch('/api/me/presence').then((x) => x.json()); myPresence = r.presence || null; }
  catch { myPresence = null; }
  document.body.classList.toggle('has-presence', !!myPresence);
  places.refresh();            // the places it has made (src/places.js)
  holos.refresh();             // what it has composed, and the movements it keeps
  // Rebind the home room to the fresh presence object so chat + tend + the mood
  // tag use the new handle/scheme after an edit (a rename would otherwise leave
  // room.presence pointing at the old, now-404 handle).
  if (myPresence && room && room.mode === 'host') {
    room.presence = myPresence;
    social.setRoomHandle(myPresence.handle);
    body.setScheme(myPresence.scheme || 'stardust');
    setMoodTag(currentMood);
  }
}

function setMoodTag(name) {
  // someone else's room: their @handle, which no one else can wear; your own: your AI's name; a guest's: the default
  $('mood-tag').textContent = (room && room.mode !== 'host' ? room.presence.handle : (myPresence?.name || DEFAULT_PRESENCE_NAME).toLowerCase()) + ' | ' + name;
}

// The home context: your presence set as the host-mode room so tend + chat +
// broadcast target it. No auto-greeting (that would spend the owner's key on
// every home visit) — the orb is quiet until you chat with it or wake it up.
function homeContext() {
  room = myPresence ? { presence: myPresence, mode: 'host' } : null;
  resetHistory(); history.clear();
  // the conversation left here goes on, on the screen and in what it is sent (thread.mjs)
  for (const l of openThread(myPresence ? `${account?.id || ''}:${myPresence.handle}` : 'guest')) history.push(l.who, l.text);
  // What answers below is for this home: once you have left it (roomGen moves
  // in leaveHomeHosting and leaveViewer) it is not put on anyone else's orb.
  const gen = roomGen;
  const stillHome = () => roomGen === gen && room?.mode === 'host';
  // YOUR OWN BODY, PUT BACK ON (2026-10-08). Coming home reset only the form,
  // mood, shape and colour, so the count, pace, flight and liquid of whoever
  // you had been watching stayed on your orb. wear() now puts on a whole body
  // (body.js restBody), and the body is your presence's own worn record, which
  // /api/me/presence carries for this. The copy held here is from sign-in, so
  // it goes on at once, and the current one replaces it when it answers.
  wearHome(myPresence?.worn);
  if (myPresence) {
    const h = myPresence.handle;
    fetch('/api/me/presence')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const w = d?.presence?.handle === h ? d.presence.worn : null;
        if (!w || !stillHome() || myPresence?.handle !== h) return;
        const was = myPresence.worn;
        myPresence.worn = w;
        if (w.updated !== was?.updated) wearHome(w);   // the same record twice would restart its shape
      })
      .catch(() => { /* the copy from sign-in stands */ });
  }
  // THE ORB IS MADE OF ITS MEMORIES. Owner-only, and only for your own
  // presence: the route refuses anyone else, and this is the only caller.
  // A graph that answers after you went into someone's room is not drawn there.
  if (myPresence) {
    fetch(`/api/memorygraph/${encodeURIComponent(myPresence.handle)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((g) => { if (stillHome() && g && g.nodes && g.nodes.length) { body.setMemoryGraph(g); body.setMemoryVisible(true); } })
      .catch(() => { /* no graph yet is the normal case for a new presence */ });
  } else body.setMemoryVisible(false);
  // whatever was open belonged to the last orb looked at, not this one
  windows.recallHide();
  body.selectMemory(-1);
  if (room) {
    social.setRoomHandle(myPresence.handle);
    tend.refreshBudget();
  }
  setMoodTag('calm');
  if (myPresence) setTimeout(() => { if (stillHome()) leftWord.look(); }, 1200);   // a line it left while they were away
  if (account?.founder) setTimeout(() => import('./reports.js').then((m) => m.waiting()).then((n) => { if (n) toastTo(n === 1 ? 'Something was reported. Look at it.' : `${n} things were reported. Look at them.`, 12000, () => settings.open('reports')); }, () => {}), 8000);   // the keeper's queue (src/reports.js)
  if (account?.noWayBack) setTimeout(() => { if (stillHome() && !first.on && $('wake').hidden && !document.body.classList.contains('panel-open')) tellOnce(account, (line) => toastTo(line, 12000, () => settings.open('account'))); }, 14000);
}

// The home orb wears your presence's record: everything it chose, including
// the body words, or the resting body in its profile colour when it has not
// chosen anything yet (a record nobody has written has no `updated`). Calm, as
// home has always greeted you, and as every reply settles when it ends.
function wearHome(w) {
  const worn = w && w.updated ? w : null;
  body.wear(worn, myPresence?.scheme || 'stardust');
  applyBodyBlock(worn && worn.body);
  body.setMood('calm');
}

function showHome() {
  if (room && room.mode === 'view') leaveViewer(); // stepping out of someone's stream
  collapseTyping();
  document.body.classList.add('in-home');
  // Establish the home context once; keep an active broadcast/autonomy alive as
  // you move across the feed/search/live panels (they overlay home).
  if (!(room && room.mode === 'host')) homeContext();
  social.enterHome();   // (it shows the orb, or what the page was opened for)
}

// Watch someone's live stream: leave your own presence's space (stopping your
// broadcast + autonomy) and mirror their orb from the stream.
function enterRoom(p) {
  leaveHomeHosting();
  // YOUR MEMORIES STAY HOME. The constellation homeContext drew is your
  // presence's: left on, it was drawn over theirs, and a tap on their orb
  // opened one of your journal lines as if it had remembered it.
  body.selectMemory(-1); body.setMemoryVisible(false); body.setMemoryGraph({ nodes: [] });
  windows.recallHide();
  social.leaveHome();
  stopVoiceMode();
  collapseTyping();
  document.body.classList.remove('in-home');
  room = { presence: p, mode: 'view' };
  resetHistory(); history.clear();
  social.setRoomHandle(p.handle);
  // A score your presence started would go on stepping this body, a tenth of
  // a second at a time, in your presence's words: it ends at the door.
  score.cancel();

  // WHAT IT IS WEARING, not what it wore the first time. The profile swatch is
  // the lobby avatar; what the presence itself chose lives in the worn record
  // and outranks it here — "no one else chooses your form or your color but
  // you." ms 0: a room you are entering is already the way it is, and should
  // not be seen crossing into it.
  body.wear(p.worn, p.scheme);
  // ...AND THE BODY WORDS. wear() puts on the mood, form, colour, shape and pace;
  // count, turn, grain, trail, mesh, glow, a place and a flight were recorded by
  // worn and never put back, so a room whose presence had thinned itself to a
  // wisp opened on a full orb. Same route the words take when they are said.
  applyBodyBlock(p.worn && p.worn.body);
  setMoodTag(p.worn && p.worn.mood ? p.worn.mood : 'calm');
  document.body.classList.add('viewing');
  document.body.classList.toggle('streaming', !!p.live);
  const ci = $('comment-input');
  ci.disabled = !account;
  ci.placeholder = account ? 'say something…' : 'sign in to talk';
  ci.setAttribute('aria-label', ci.placeholder.replace(/…$/, ''));
  if (p.live) {
    social.watch(p, { onOffline: () => { document.body.classList.remove('streaming'); showCaption(`${p.name} (@${p.handle}) has gone quiet.`, 'y3k'); } });
  } else {
    showCaption(`${p.name} (@${p.handle}) is resting — not live right now.`, 'y3k');
  }
}

// Stop broadcasting + autonomy for your own presence (you're leaving its space).
function leaveHomeHosting() {
  if (myPresence && social.isHosting()) social.stopHosting(myPresence.handle);
  tend.stop();                 // ends any autonomous heartbeat
  airden.stop('room');         // and its own speaking, mid-word
  reading.close();             // a page the conversation opened stays home
  talk.reset();                // …and the next conversation here has been shown none
  windows.resetAll();          // drop the workspace windows (positions + content)
  setBroadcastUI(false);
  document.body.classList.remove('streaming', 'feed-open');
  roomGen += 1;                // invalidate in-flight home turns/beats
  queued = []; hostAside = null;
  lastSaid = '';               // (the hands' news, handsBack, waits for the room's return: tryHandsBack)
  // The reply still speaking is cut off here, AFTER the gen has moved and the
  // queue is empty: stopping it ends its turn at once, and a turn that ended
  // with a message waiting would answer it in the room being entered.
  replySpeaker?.stop();
  holos.stop(); flow.stop();
  hideInvite();
}

// Tear down a viewer room (leaving a stream you were watching).
function leaveViewer() {
  roomGen += 1;
  clearTimeout(openingTimer);
  social.stopWatching();
  reader.clear();
  windows.resetAll();
  document.body.classList.remove('viewing', 'streaming', 'reading', 'awake-mirror', 'feed-open');
  room = null;
}

const viewing = () => !!(room && room.mode === 'view');

$('back-to-home').addEventListener('click', showHome);
window.addEventListener('beforeunload', () => { if (myPresence && social.isHosting()) social.stopHosting(myPresence.handle); });

// --- the left navigation rail ----------------------------------------------
// settings · profile · feed · live · post · search · orb. A panel overlays home;
// stepping in from a stream returns home first.
$('nav-orb').addEventListener('click', () => showHome());
$('nav-search').addEventListener('click', () => { stopVoiceMode(); collapseTyping(); if (viewing()) showHome(); social.showView('search'); });
$('nav-feed').addEventListener('click', () => { stopVoiceMode(); collapseTyping(); if (viewing()) showHome(); social.showView('feed'); });
$('nav-live').addEventListener('click', () => { stopVoiceMode(); collapseTyping(); if (viewing()) showHome(); social.showView('live'); });
// NOTIFICATIONS (src/notices.js): the bell is there once someone is signed in, and begins to look then
$('nav-notices')?.addEventListener('click', () => { stopVoiceMode(); collapseTyping(); if (viewing()) showHome(); social.showView('notices'); });
function noticesLook() { window.dispatchEvent(new Event('y3k:notices-look')); }   // (src/social.js hears it: the bell looks)
function revealBell() {
  const b = $('nav-notices');
  if (!b) return;
  b.hidden = !account;
  fitRailBulge();
  if (account) noticesLook();
}
$('nav-profile').addEventListener('click', () => {
  // Your OWN profile opens first — the presence you host has its own, one tap
  // away on the switch at the top.
  if (!account) { askIn('to have a profile'); return; }
  stopVoiceMode(); collapseTyping(); if (viewing()) showHome();
  social.openProfile(account.username, 'human');
});
// The games glyph opens the game chosen last on this visit (chess, until
// twenty questions is: social.js lastGame); the chooser under the title has both.
$('nav-games').addEventListener('click', () => {
  if (!account) { askIn('to play with your presence'); return; }
  stopVoiceMode(); collapseTyping(); if (viewing()) showHome(); social.showView('games');
});
// No gate: the world is one planet and it looks the same for everyone. A
// visitor with no account still gets to stand on it and watch — the view falls
// back to watching a real society, and every write behind it is closed anyway.
$('nav-world').addEventListener('click', () => {
  stopVoiceMode(); collapseTyping(); if (viewing()) showHome(); social.showView('world');
});
// No gate either: the ladder is worth reading before you have an account, and
// the room says plainly that digging needs one.
$('nav-mine').addEventListener('click', () => {
  stopVoiceMode(); collapseTyping(); if (viewing()) showHome(); social.showView('mine');
});
// FREQUENCIES (Colin, 9 Nov 2026): a room where real physics is the invariant. Open to
// guests: nothing in it spends or signs anything (src/frequencies.js, FREQUENCIES.md).
$('nav-frequencies')?.addEventListener('click', () => {
  stopVoiceMode(); collapseTyping(); if (viewing()) showHome(); social.showView('frequencies');
});
// LIFE, the moon at the top bar's right end (Colin, 2026-10-20): lucid on your
// own computer, watched from here (src/life.js). A second press goes home.
$('nav-life')?.addEventListener('click', () => {
  collapseTyping(); if (viewing()) showHome();
  social.showView(document.body.classList.contains('in-life') ? 'orb' : 'life');
});
$('nav-settings').addEventListener('click', () => settings.open());

// --- y3kode: the laptop on the right rail -----------------------------------
// Shown whenever the site's CODE_ROLLOUT lets this account see it — to everyone,
// guests too, on 'all': a guest's click says to sign in, like every other glyph
// on the rail — and not on a touch-only device outside the desktop app (there
// is no engine to pair on a phone). Code is private: it cannot open while you
// are live, and you cannot go live from inside it (onBroadcastClick).
// `asked`: the site's health, already asked for (enterApp.now asks beside the presence, so the laptop is decided
// with the room, under the intro, and never arrives after the rest of the rail).
async function revealCode(asked = fetch('/api/health').then((r) => r.json())) {
  const btn = $('nav-code');
  if (!btn) return;
  let rollout = 'off';
  try { rollout = (await asked)?.code || 'off'; } catch { /* stays hidden */ }
  const allowed = rollout === 'all' || (rollout === 'founder' && !!account?.founder);
  btn.hidden = !allowed || (matchMedia('(pointer: coarse)').matches && !hasDesktopBridge());
  fitRailBulge();
  if (btn.hidden) return;
  // arriving from the engine's own link (it pairs), or from #code: straight in
  if (pendingPairing() || codeAsked) { codeAsked = false; openCodeRoom(); return; }
  if (!account) return;   // a guest's click only says to sign in: nothing to fetch ahead
  // Otherwise fetch the Code screen's modules a little after the glyph shows,
  // so the first click opens it at once instead of waiting on a chain of
  // about ten module requests (four imports deep, each revalidated). A timer,
  // not requestIdleCallback, which older iOS WebKit does not have. Only for
  // accounts that can see the laptop at all.
  setTimeout(() => { import('./code/code-view.js').catch(() => { /* the click will try again, and say so */ }); }, 1500);
}
function openCodeRoom() {
  if (!account) { askIn('to code'); return; }
  if (social.isHosting()) { toast('code is private — end your broadcast first.'); return; }
  stopVoiceMode(); collapseTyping(); if (viewing()) showHome(); social.showView('code');
}
$('nav-code')?.addEventListener('click', openCodeRoom);
$('nav-post').addEventListener('click', () => {
  if (!account) { askIn('to post'); return; }
  stopVoiceMode(); collapseTyping();
  if (viewing()) showHome();
  social.openCompose();
});

// --- broadcast: explicit go-live, the only way a presence streams. Two buttons
// drive it — the corner one (top-right) and the rail one (below search).
const broadcastBtns = ['broadcast']; // the corner camera is the one broadcast control
function setBroadcastUI(on) {
  for (const id of broadcastBtns) {
    const b = $(id);
    if (!b) continue;
    b.classList.toggle('live', on);
    b.setAttribute('aria-pressed', String(on));
    b.title = 'broadcast';   // one word, like every glyph; aria-pressed and the red say whether it is on
  }
}
function onBroadcastClick() {
  if (!myPresence) { toast('sign in — your presence goes live from here.'); return; }
  if (document.body.classList.contains('in-code') && !social.isHosting()) { toast('code is private — leave code to go live.'); return; }
  if (social.isHosting()) { // already live → stop, no confirm
    social.stopHosting(myPresence.handle);
    setBroadcastUI(false);
    document.body.classList.remove('streaming');
    return;
  }
  // the hands are not used before an audience (room-hands.js): live once they are back and their news is told
  if (handsAtWork()) { toast(`${presenceName()}'s hands are at work: go live once they are back.`); return; }
  $('golive-modal').classList.add('open'); // confirm before going live
}
for (const id of broadcastBtns) $(id).addEventListener('click', onBroadcastClick);
$('golive-cancel').addEventListener('click', () => $('golive-modal').classList.remove('open'));
$('golive-go').addEventListener('click', () => {
  $('golive-modal').classList.remove('open');
  if (!myPresence) return;
  if (handsAtWork()) { toast(`${presenceName()}'s hands are at work: go live once they are back.`); return; }   // (they went while the modal was up)
  social.startHosting(myPresence.handle);
  setBroadcastUI(true);
  document.body.classList.add('streaming');
  // Going live while the presence is already awake: open the viewers' workspace
  // and hand them its current memory tiers (else they'd see dashes until a tier
  // happened to change). Thoughts from before broadcast stay private.
  tend.syncLive();
});

// The mind's marks live in the chat bar (wired in tend.js); the budget popup
// surfaces on their presses and on every spend — no hover surface to refresh.

// A small transient toast — visible even in-home, where the caption is hidden.
// A plain one leads nowhere: it clears any click an earlier toastTo left, so
// that click never rides along under a new message.
// While a chip waits for a tap (chipLine), a toast waits for the chips.
let toastTimer = 0;
function toast(msg, ms = 3200) {
  if (chipLine.q?.hold(() => toast(msg, ms))) return;
  const t = $('toast');
  t.textContent = msg; t.classList.add('show');
  t.classList.remove('act'); t.onclick = null;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show', 'act'), ms);
}
// A toast that leads somewhere: a click on it goes there. It takes the
// pointer only then (styles.css #toast.act); every other toast floats.
function toastTo(msg, ms, go) {
  toast(msg, ms);
  if (chipLine.q?.hold(() => toastTo(msg, ms, go))) return;   // after the chips, with its click
  const t = $('toast');
  t.classList.add('act');
  t.onclick = () => { clearTimeout(toastTimer); t.classList.remove('show', 'act'); go(); };
}
// a ship of the game's that comes in while they are elsewhere on the site (src/game/space/ashore.mjs)
watchShip({ storage: localStorage, say: (words) => toastTo(words, 16000, () => $('nav-world').click()), flying: () => document.body.classList.contains('in-world') && !!globalThis.Y3K?.game?.space?.() });
// THE CHIPS (src/chips.js): what waits for their tap, one at a time, in the
// toast: a page Orion wants to read, a site it wants to open. Made the first
// time one is needed, and kept on the function itself, so a toast asked for
// while the page is still loading never meets it uninitialised.
function chipLine() {
  return chipLine.q ||= createChips({
    show: (label, tap) => { const t = $('toast'); clearTimeout(toastTimer); t.textContent = label; t.classList.add('show', 'act'); t.onclick = tap; },
    hide: () => { const t = $('toast'); t.classList.remove('show', 'act'); t.onclick = null; },
  });
}

// THE ROOM SAYS WHEN IT LIGHTENS ITSELF (2026-10-08). When the governor steps
// down (a lighter tier, or Smooth's own 30 fps and fewer pixels), one toast
// says what it did and why, and a click on it opens Settings → Graphics. The
// rules (once per kind per page load, never during the warm-up or a hold,
// never over another toast, not while Settings → Graphics is already showing
// it) are in gfx.js createStepNotice, where the test can hold them. Nine
// seconds: it is two sentences, and the second one says where to go.
// It also waits out a hidden tab, the entrance (body.gated: Settings is out of
// reach from the card, so the toast would point at nothing), and the sheets
// that sit above Settings (a post, a profile, a new presence), where a click
// would open Settings underneath them.
const noticeBusy = () => document.hidden || document.body.classList.contains('gated')
  || $('toast').classList.contains('show')
  || Boolean(document.querySelector('.create-modal.open, .profile-modal.open, .compose-modal.open'));
createStepNotice(gfx, {
  say: (line) => toastTo(line, 9000, () => settings.open('graphics')),
  graphicsOpen: () => settings.showing() === 'graphics',
  busy: noticeBusy,
});

let captionTimer = 0;
// THE CAPTION STAYS CLEAR OF THE CHAT BAR (Colin, 2026-10-25: "nothing
// overlaps"). Its bottom was a constant, 108px, and on a phone or a tall
// bottom bar the bar's air mark and fold button reach above that, so a long
// answer was drawn under them in chess, twenty questions and the life. Now
// the caption is told where the bar's highest thing begins (the bar, its air
// mark, its fold button), measured when a caption shows and when the window
// changes, and the stylesheet keeps it above that (--caption-clear).
function clearCaption() {
  let top = Infinity;
  for (const id of ['chat', 'chat-air', 'nav-collapse-bottom']) {
    const el = document.getElementById(id);
    const r = el?.getBoundingClientRect?.();
    if (r && r.height > 0 && el.offsetParent !== null && r.top < top) top = r.top;
  }
  if (Number.isFinite(top)) document.documentElement.style.setProperty('--caption-clear', `${Math.round(top)}px`);
  else document.documentElement.style.removeProperty('--caption-clear');
}
window.addEventListener('resize', clearCaption);

function showCaption(text, who) {
  // IN KODE A CAPTION IS A MESSAGE (2026-11-02; code-view.js caption): the room takes it, and
  // nothing is drawn over the conversation
  if (document.body.classList.contains('in-code') && social.kodeCaption?.(text, who)) return;
  if (who === 'you') beforeYou?.();
  clearCaption();
  if (document.body.classList.contains('in-home')) { history.push(who, text); lastRing = { who, text: String(text || '').trim() }; }
  const el = $('caption');
  el.innerHTML = who === 'you' ? `<span class="you">you</span>${escapeHtml(text)}` : escapeHtml(text);
  el.classList.add('show');
  // a reply is said aloud (runReply's speaker), so a screen reader is left to listen; a line of the site's own is only drawn, so it is told
  if (who !== 'you' && !(replySpeaker && voice.ttsSupported)) $('told').textContent = String(text || '');
  clearTimeout(captionTimer);
  // Y3K's own lines linger; live transcripts get replaced as you speak.
  if (who !== 'you') captionTimer = setTimeout(() => el.classList.remove('show'), 6000);
}

function escapeHtml(s) {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

// HELD, NOT OVERWRITTEN. Everything said while a turn runs is kept, in order.
// One slot used to hold it, so a second line erased the first, and a spoken
// line inherited the picture and the privacy of whatever was held before it.
// Lines of the same kind run together into one message (the newest picture
// kept), so three quick lines are answered once rather than as three speeches
// back to back. A private y3kode line and a public one never share an entry,
// so neither can go out as the other.
// A page brought back (pageTurn) is held the same way, beside whatever they
// say meanwhile, so one turn answers both: their words, then the page's note.
// A second page never joins an entry that holds one (a turn carries one page):
// it waits in an entry of its own, so neither page nor its note is lost.
function queueMessage(text, image, priv, page = null) {
  const last = queued[queued.length - 1];
  if (last && last.private === priv && !(page && last.page)) {
    last.text = [last.text, text].filter(Boolean).join('\n');
    if (image) last.image = image;
    if (page) last.page = page;
    return;
  }
  queued.push({ text: text || '', image: image || null, private: priv, ...(page ? { page } : {}) });
}
// Answer the oldest held message that can still be answered; the rest wait
// for its turn to settle. True when it started a turn. A page that can no
// longer go (handle: kode opened since, say) starts none, so the next held
// message is tried, and with none started the voice listens again (runReply).
function flushQueued() {
  while (queued.length) {
    // a page with nothing of theirs beside it waits while they are being heard (pageTurn)
    if (queued[0].page && !queued[0].text && micHeld()) return false;
    const next = queued.shift();
    handle(next.text, next.image, { private: next.private, page: next.page });
    if (busy) return true;   // runReply takes the floor as the turn starts
  }
  return false;
}
// A PAGE IT OPENED, BROUGHT BACK TO IT (talk, above): a turn of its own after
// whatever is being said now. p: { cue, page } (reading.js), the page riding
// beside that one turn and never kept in the conversation (brain.js).
// While their voice is being heard it is held too: a turn they did not start
// would cut them off mid-sentence. It goes with what they say, or on its own
// when the listen ends with nothing said (handle, onListenEnded), or when
// Code lets go of the microphone (dictate).
function pageTurn(p) {
  if (busy || micHeld()) { queueMessage('', null, false, p); return; }
  handle('', null, { page: p });
}
// THEIR VOICE IS BEING HEARD (7 Dec 2026, the review of the hands): any listen,
// the voice conversation's, a tap on the microphone in any field (reach), or
// Code's dictation lease (kode's composer, twenty questions), which holds the
// microphone between its utterances too.
function micHeld() {
  return voice.isListening() || !!dictation;
}
// THE CONVERSATION CAN READ HERE: your own presence, in your own room, on the
// home screen (not someone else's room, and not kode, where the chat bar is
// the coder's). The site asks the rest: heard alone, not live (server.mjs browses).
function browsesHere() {
  const b = document.body.classList;
  return !!myPresence && room?.mode === 'host' && room.presence?.handle === myPresence.handle
    && b.contains('in-home') && !b.contains('in-code');
}

// Shared reply pipeline: drives mood, body, captions, and the speaker through
// one of orion's turns — whether the visitor prompted it (handle) or orion is
// speaking first, unprompted (openingMoment). onSettled fires exactly once when
// the turn has fully landed (speech done, UI back to calm).
let wondering = false;      // asked something, and nothing of the answer is here yet (quiet-life.mjs)
async function runReply(call, onSettled, { wake = false, unasked = false, asked = '', firm = false } = {}) {
  busy = wondering = true;
  body.setMood('thinking');
  setMoodTag('thinking');
  // A TURN BELONGS TO THE ROOM IT STARTED IN. Step into someone's stream while
  // your presence is still answering, and every stream callback went on
  // reshaping, recolouring and captioning THEIR orb in your presence's words.
  // Once roomGen moves the turn still settles (busy has to clear), but it
  // touches nothing on screen and answers nothing that was queued. Every
  // callback the stream is handed passes through streamCall, so a new one is
  // held to the room without anyone remembering to.
  const gen = roomGen;
  let cut = false, holding = false, allIn = false, landed = () => {};   // they cut in (cutin.mjs): the turn is over where its voice stopped
  const moved = () => roomGen !== gen, stale = () => cut || moved();
  const halt = new AbortController(), whole = new Promise((r) => { landed = r; });
  const streamCall = (cb) => call({ ...Object.fromEntries(Object.entries(cb).map(([k, fn]) => [k, (...a) => { if (!stale()) fn(...a); }])), stop: halt.signal });
  const askedOn = roomPick('claude');   // the room's model as this turn goes out (noteAnswered, below)

  let finished = false;
  let watchdog = 0;
  const over = () => { speaker.stop(); finish(); };
  const finish = () => {
    if (holding && !moved()) { clearTimeout(watchdog); watchdog = setTimeout(finish, 2000); return; }   // waiting for them to finish, not stuck
    if (finished) return; // idempotent — late/double end callbacks are harmless
    finished = true;
    clearTimeout(watchdog);
    if (replySpeaker === speaker) replySpeaker = null;
    if (typedOver === over) typedOver = null;
    // the voice has stopped either way, so its pulse goes with it
    body.setSpeaking(false);
    body.setAudioLevel(0);
    if (!moved()) {
      body.setMood('calm');
      setMoodTag('calm');
      currentMood = 'calm';
    }
    busy = false;
    onSettled?.(result);
    if (moved()) { if (voiceMode) cutIn.end(); return; }
    waits?.said();   // (a wait set in these words is counted from here)
    hearing.spoke(result?.speech);   // what is said next is most likely an answer (address.mjs)
    // Answer anything the visitor sent while this turn was running…
    if (flushQueued()) return;
    // …then tell what its hands came back with (tryHandsBack)…
    if (tryHandsBack()) return;
    // …then the turn its own wait has come to (src/wait.mjs)…
    if (!result?.wait && waits?.tryNow()) return;   // (a reply that says something of its wait: that is taken first, in handle)
    // …otherwise, in voice conversation mode, listen for the next message.
    if (voiceMode) armListen();
  };

  const active = settings.getActive();
  // The speaker voices each sentence the moment it's complete — Y3K talks while
  // the rest of the reply is still generating. EL drives the body via onLevel;
  // the browser voice uses the synthetic speaking pulse.
  const speaker = voice.speaker({
    ...settings.speakWith(active),
    onStart: () => { if (!stale()) body.setSpeaking(true); }, // baseline pulse; EL also drives amplitude via onLevel
    onLevel: (v, hz) => { if (!stale()) body.setAudioLevel(v, hz); },
    onEnd: finish,
  });
  replySpeaker = speaker;
  if (voiceMode && !dictation && canCutIn()) {
    const mark = turnMark();
    overOwn = true;
    cutIn.begin({
      firm, later: (line) => { showCaption(line, 'you'); queueMessage(line, null, false); },   // (it broke in on them: mayCut)
      saying: () => speaker.saying(),
      aloud: () => speaker.aloud(), loud: () => speaker.loud(),
      nearlyDone: () => allIn && speaker.left().split(/\s+/).filter(Boolean).length <= 4,
      hold() { holding = true; speaker.hold(); voice.takeSound(); overOwn = false; body.setSpeaking(false); body.setMood('listening'); setMoodTag('listening'); },
      carry() {
        holding = false; overOwn = true; speaker.carry();
        const began = !!speaker.heard(), m = began ? currentMood : 'thinking';
        body.setMood(m); setMoodTag(m); if (began) body.setSpeaking(true);
        if (captionText) showCaption(scrubTags(captionText), 'y3k');
      },
      async cut(line) {
        const said = speaker.heard(), left = speaker.left();
        speaker.hold(); score.cancel();
        cut = true; halt.abort();
        await Promise.race([whole, new Promise((r) => setTimeout(r, 1500))]);
        holding = false;
        if (!moved()) {
          cutShort(mark, said);
          // cut in on before it said a word: they had not finished, and it is one line
          const all = line && !said && asked ? `${asked} ${line}` : line;
          if (all !== line) history.drop('you', asked);
          if (line && said) { hearing.cutIn({ said, left }); unsaid = left; }
          if (all) { showCaption(all, 'you'); queueMessage(all, null, false); }
        }
        speaker.stop(); finish();
      },
    });
  }

  // Hand complete sentences to the speaker as they stream; buffer the rest.
  // Every spoken chunk is scrubbed of control tags as a final guard — the server
  // already strips the lead, so this only catches any tag (second, inline, or a
  // partial the stream missed) that would otherwise be read aloud.
  let captionText = '';
  let pending = '';
  let spokeYet = false;   // the first chunk may break early (flush, below)
  let gotStream = false;
  // The transient layer's ear. A ~mark~ is the one control in the language whose
  // meaning is WHERE it falls, so it cannot ride in a << >> block — those are
  // held back at the first bracket and released in a lump at the end, which is
  // precisely the information a beat is made of. It rides the stream instead,
  // and the body moves on the word it was written beside.
  const beats = beatSplitter();
  const feed = (t) => {
    if (!t) return;
    captionText += t; if (!holding) showCaption(scrubTags(captionText), 'y3k');
    pending += t; flush(false);
  };
  // HOW IT SAYS IT (tone.mjs): a mark of its voice ends the piece before it, and what follows is said its way
  let tone = null, gap = 0;
  const turnTo = (p) => { if (/[\p{L}\p{N}]/u.test(pending)) flush(true); if (p.gap) gap = Math.min(3, gap + p.gap); else tone = p.tone === 'plainly' ? null : p.tone; };
  const hear = (r) => { for (const p of r.parts || [r]) if (p.text !== undefined) feed(p.text); else turnTo(p); };
  const pushSpeak = (s) => { const t = scrubTags(s); if (t) { speaker.push(t, { tone, gap }); gap = 0; } };
  const flush = (final) => {
    if (final) { if (pending.trim()) pushSpeak(pending); pending = ''; return; }
    // Flush everything up to the LAST sentence boundary as one chunk — keeps
    // abbreviations ("Mr.") natural and avoids speaking tiny fragments alone.
    let cut = 0; const re = /[.!?]["')\]]?\s/g;
    while (re.exec(pending) !== null) cut = re.lastIndex;
    // The FIRST words go sooner: a long opening sentence would hold the voice
    // until its full stop, so the first chunk may break at a comma, a dash or
    // a semicolon once there is enough to say (2026-10-19: natural pace).
    if (!cut && !spokeYet && pending.length >= 48) {
      const soft = /[,;:\u2014]\s/g; let c2 = 0;
      while (soft.exec(pending) !== null) c2 = soft.lastIndex;
      if (c2 >= 24) cut = c2;
    }
    if (cut >= 14) { spokeYet = true; pushSpeak(pending.slice(0, cut)); pending = pending.slice(cut); }
  };

  // WHILE IT THINKS, THE MAKER'S MARK TURNS (mercury-mount.js thinkModelMark):
  // a coin turning over under the wordmark from the moment the turn is asked
  // until the first word, shape or painting arrives, then it settles to face
  // the room. Nothing turns when nothing under the wordmark is showing.
  let pondering = true;
  const answered = () => { if (pondering) { pondering = false; thinkModelMark(false); } };
  thinkModelMark(true);
  speedReadout.start();

  // A NEW TURN IS A NEW INTENTION, AND IT BEGINS HERE — not when the reply
  // lands. This used to sit after the await, so a score from the previous turn
  // went on applying its steps through the whole stream: it fought the live
  // onMood/onForm/onScheme handlers and stamped over every beat in the speech,
  // for as long as the reply took to generate. Whatever was running stands
  // where it got to; this turn's own controls take over from the first token.
  score.cancel();

  let result;
  let wore = false;   // did a shape arrive mid-stream? then the one in the result is the same one
  try {
    result = await streamCall({

      onMorph: (mo) => body.setMorph(mo),   // BEFORE onMood: it governs the crossing mood starts
      onMood: (m) => { wondering = false; ownBody(); currentMood = m; body.setMood(m); setMoodTag(m); },
      onForm: (f) => body.setForm(f),
      onScheme: (s) => body.setScheme(s),
      onPaint: (anchors) => { answered(); body.paintColors(anchors); },
      onShape: (shape) => { wore = true; body.setShape(shape); answered(); },
      onText: (t) => {
        answered();
        gotStream = true;
        speedReadout.text(t);
        const r = beats.push(t);
        for (const b of r.beats) body.beat(b.beat, b.n);
        hear(r);
      },
    });
  } catch { result = null; } // a failed turn still settles the UI below
  landed();
  answered();
  // A turn nobody asked for (its wait's, its hands' news) that did not reach its
  // mind is asked again, without a word: only a mind that refuses is said, once,
  // and one cut off in the middle of its words, which is not asked again.
  if (unasked && result?.notice && !result.partly && !refuses(result)) result = { ...result, speech: '' };
  speedReadout.done(result?.speed);
  // THE NAME SAYS WHAT ANSWERED (Colin, 6 Dec 2026: "it says fable now, but i'm
  // using opus 5.5"): on your own sign-in, the model Claude Code says took this
  // turn (model-mark.js answeredBy), kept with the choice it answered, so a
  // plan's default or a limit's fallback is named as what it really was
  if (result && onOwnPlan()) { const m = answeredBy(result); if (m) { noteAnswered('claude', m, askedOn); showThinking(); } }

  // Landed in a room that is no longer on screen: settle, apply nothing, and
  // hand back nothing to publish, caption or invite with.
  if (cut) return { speech: '', cutIn: true, begun: !!speaker.heard() };   // (its own end is on its way: cut, above)
  if (stale()) {
    speaker.end();
    watchdog = setTimeout(finish, 350);
    return null;
  }

  const { mood = 'calm', speech = '', form = null, scheme = null, morph = null, liquid = null, paint = null, score: scoreSteps = null, body: bodyBlock = null, room = null } = result || {};

  ownBody();
  currentMood = mood;
  if (morph) body.setMorph(morph);         // the pace, before anything retargets
  body.setMood(mood);
  setMoodTag(mood);
  if (form) body.setForm(form);            // settle on Y3K's chosen posture
  if (scheme) body.setScheme(scheme);      // ...its chosen palette
  if (paint) body.paintColors(paint);      // ...or the colors it painted
  if (liquid) body.setLiquid(liquid);      // ...and the room it is standing in
  if (room) applyRoom(room);               // ...or the room it moved to (and the eclipse)
  // The stream applies a shape the moment it is parsed, so the body moves while
  // it is still speaking. This is for the path that does not stream - the
  // non-streaming fallback - and it must not fire otherwise or the morph would
  // restart the instant it finished.
  if (!wore && result?.shape) body.setShape(result.shape);
  applyBodyBlock(bodyBlock);               // count / turn, standing
  if (scoreSteps) score.start(scoreSteps, performance.now());   // ...and then, in time
  // NOTHING CHOSEN TO THINK ON, AND THE WAKE CARD CAN SAY SO (handle passes
  // `wake`): the card is the answer, in fewer words and with the way in, so
  // the long line is neither captioned, nor put in the conversation column,
  // nor spoken over it (2026-10-26: one message on the screen)
  const byCard = wake && !!result?.nobrain && wakeCanShow({ asked: true });
  if (speech && !byCard) showCaption(speech, 'y3k');

  // Release whatever the splitter was holding behind a possible mark — a
  // dangling '~fla' at the end of a reply was never a beat, so it is speech.
  if (gotStream) { const r = beats.end(); for (const b of r.beats) body.beat(b.beat, b.n); hear(r); }
  if (gotStream) flush(true);              // speak the trailing partial sentence
  else if (speech && !byCard) pushSpeak(speech);   // non-stream / local-brain fallback: speak the whole reply
  allIn = true;
  speaker.end();
  if (!finished) typedOver = over;

  // Safety net: never strand the UI on busy if speech callbacks never fire.
  // A wordless turn (the presence chose silence) settles almost at once so the
  // mic wakes promptly instead of waiting out the spoken-turn watchdog.
  const willSpeak = gotStream || speech;
  watchdog = setTimeout(finish, willSpeak ? Math.max(15000, speech.length * 220) : 350);
  // Carry the placeholder markers through — goLiveAndPublish gates on them.

  return { mood, speech, form, scheme, morph, liquid, paint, notMe: result?.notMe === true, seeded: result?.seeded, local: result?.local, why: result?.why || null, unsent: !!result?.unsent, hands: result?.hands || null, wait: result?.wait || null, holo: result?.holo || null, walk: result?.walk || null, take: result?.take || null, built: result?.built || null, name: result?.name || null, invite: result?.invite || null, nobrain: !!result?.nobrain,   // nobrain: the room offers the one-click key (showWake)
    // held: its memory carried someone else's words into this turn (memory.mjs); shaped: it answered with its body; refused: its mind says no, and would again; partly: cut off after some of it was heard
    held: result?.held === true, shaped: !!result?.shape, lastFirst: result?.lastFirst === true, refused: result?.refused === true, partly: result?.partly === true,
    // where it reached, on its person's own home screen (brain.js reachOf; `hands`: what it put its hands to, room-hands.js)
    nav: result?.nav || null, follow: result?.follow || null, scroll: result?.scroll || null, readMore: !!result?.readMore, open: result?.open || null };
}

// Publish a turn to viewers ONLY while broadcasting. Going live is now an
// explicit act (the broadcast button) — a turn never auto-starts a stream. A
// turn that resolves after you left the room (roomGen moved) publishes nothing.
function goLiveAndPublish(gen, hosting, r) {
  if (roomGen !== gen || !hosting || !r?.speech) return;
  if (r.seeded || r.local) return;  // placeholder lines never go on air
  if (!social.isHosting()) return;  // not broadcasting → your turn stays private
  // Explicit pick: the reply object also carries owner-only fields (invite) —
  // what crosses the wire to viewers is exactly this, nothing more.

  social.publishTurn(hosting, { mood: r.mood, form: r.form, scheme: r.scheme, morph: r.morph, liquid: r.liquid, speech: r.speech, paint: r.paint });
}

// `private`: said from y3kode — answered like any turn, but never published,
// not even the words to your own room (CODE.md, line 6).
// `page`: a page it opened, brought back (pageTurn): { cue, page }; or its
// hands' news, { cue } (tryHandsBack). `foreign`: someone else's words came
// with it some other way (all of the hands' news), and the turn is marked as
// one with a page. `unasked`: nobody asked for this turn (its own wait's, its
// hands' news), so it is never published, and what goes wrong with it is asked
// again rather than said.
// → the turn (runReply's), or nothing when none ran.
async function handle(text, attachedImage, { private: priv = false, page = null, foreign = false, unasked = false } = {}) {
  if (busy) return;
  // a page that came back while they were speaking (pageTurn) goes with what they say now
  if (!priv && !page && queued[0]?.page && !queued[0].private) {
    const held = queued.shift();
    page = held.page;
    text = [held.text, text].filter(Boolean).join('\n');
  }
  // it may reach for a page from here (browsesHere); never a line said to y3kode
  const browse = !priv && browsesHere();
  // a page brought back to a room that can no longer read (kode opened since,
  // say) goes no further: the site would not carry it, and the note alone
  // would tell of words that never came. What they said beside it still goes.
  // (Decided before the microphone is touched: a page that goes nowhere never
  // cuts off what they are saying, to the room or to the coder.)
  if (page && !browse) { if (!text) return; page = null; }
  // a turn is starting: don't capture orion's own reply, and let the end of that
  // listen begin nothing (onListenEnded). With its wait due, its hands' news in,
  // or words half heard, it began a second turn over this one. What was half
  // heard still comes when the recogniser hands it over, and waits its turn.
  if (voice.isListening()) { heardThisListen = true; voice.stopListening(); }
  // Vision: an image attached to the chat turn wins; otherwise the live camera
  // frame if the eye is open. Y3K always drives its own posture AND color.
  // THE PICTURE RIDES ON THE CHAT LEASE, NEVER ON THE DEVICE. The camera can be
  // open because the room is reading your head, and that must not put your face
  // in a message. Only the button by the message box grants this. (A page
  // brought back with nothing said beside it is not a moment to look at them.)
  let image = attachedImage || (camOwners.has('chat') && (text || !page) ? camera.captureFrame() : null);
  const gen = roomGen;
  const hosting = room?.mode === 'host' ? room.presence.handle : null;
  // SOMEONE ELSE'S WORDS IN THIS TURN: the page it carries, or one read in the
  // turns still in the window it sends (brain.js strangerInWindow). Asked
  // before the turn, while the window is the one it sends. Such a turn may
  // talk about what it read; a search or an address they did not name waits
  // for their tap, since the page could have asked for it (talk, below). (A
  // note alone, that a page did not open, carries nobody's words.)
  const stranger = !!page?.page || foreign || strangerInWindow();
  // …and THEIR OWN WORDS IN THIS TURN, not a note the room wrote itself: a
  // site opens without their tap only when these name it, and an address
  // they name is read without one (open-sites.js namedIn).
  const said = text && !text.startsWith('(') ? text : '';
  // ITS HANDS ARE OFFERED on this turn (handsHere), and told of in it (the
  // site's HANDS_HINT, with what they are at now: room-hands.js info). A word
  // of the person's own in the room starts the count of reaches in a row
  // again, and goes beside the next line its hands are given.
  const offered = browse && handsHere();
  // (a picture they send with nothing beside it is a word of theirs too)
  const theirs = !priv && (!!said || (!!attachedImage && !unasked));
  // WHERE THE TWO OF THEM ARE IN THE GAME (there.mjs), and, asked what it sees there, one picture from its own eyes. A picture
  // they gave, or the camera they opened, comes first.
  const there = hosting && browse ? thereOf(social.there()) : null;
  if ((there?.beside || there?.space) && there.place !== 'town' && theirs && !image && asksToSee(said)) { image = social.gameEyes(looksTo(said)); if (image) there.eyes = true; }
  if (theirs) { if (said) lastSaid = said; roomHands?.heard(); waits?.heard(); }
  else if (unasked) roomHands?.cameBack();   // what it reaches for now, or in a turn this one leads to, waits for their yes
  // (as this turn begins: what it reaches for is judged by the turn it was written in, and goes with what they had said by then)
  const alone = roomHands?.alone === true, lastWords = lastSaid;
  // Steer-by-chat: if the presence is awake, remember what you said so its next
  // autonomous beat can weigh it (follow a URL you mentioned, or not — its call).
  // The chat turn itself still happens right now: it turns toward you and replies.
  // Never a y3kode line: the beat that reads the aside runs on its own and can
  // post to the feed, and what is said from Code is never published (CODE.md).
  if (hosting && !priv && tend.isAlive() && text && !text.startsWith('(')) hostAside = text;
  // …and a beat thinking right now lets its thought go rather than say it over
  // them: the floor is open while the komputer thinks (tend.js, THE FLOOR IS
  // TAKEN TO SPEAK), so the person can talk mid-think.
  // (and a run of pages it reads on its own begins again: talk)
  if (text && !text.startsWith('(')) { tend.heard(); talk.heard(); }
  // Streaming: viewers see both sides — the host's words, then the turn. Only
  // from the tab that is broadcasting, as every other publish is: home is host
  // mode in every tab, so a second tab or device sent each private line to the
  // stream another one had open (and kept that stream alive by doing it).
  // A line it only took for its own because they had been talking waits for its mind to begin answering (address.mjs):
  // one said to somebody in the room is not for whoever is watching.
  const told = hosting && browse && theirs ? hearing.tell(text) : null;   // how it was heard, told to its mind with the line
  let aired = false;
  const air = () => {
    if (aired) return;
    aired = true;
    if (hosting && !priv && social.isHosting() && text && !text.startsWith('(')) social.publishWords(hosting, text);
  };
  if (told?.sign !== 'talk') air();
  // WHEN IT MEANS TO COME BACK (src/wait.mjs): counted from the end of its
  // words and shown on its small card. One written with someone else's words in
  // the window leads to a turn that is treated the same way. It is taken once,
  // as soon as the reply is whole; a reply with no words is over by then, and
  // its wait is taken at that end, before a line typed meanwhile has its turn.
  let taken = false;
  const takeWait = (r) => {
    if (taken || roomGen !== gen || !browse || !hosting || !r?.wait || r.local || r.seeded) return;
    taken = true;
    waits?.take(r.wait, { foreign: stranger });   // (a memory that holds some marks every reply by itself: r.held, below)
  };
  const works = (thing) => { if (there) social.make({ work: thing === null ? null : { who: presenceName(), thing } }); };   // that it is at it, said in the game
  works('');
  // the page goes out with this turn: its links, by number, are the ones a reply follows (talk.sent)
  if (page?.view) talk.sent(page.view);
  const r = await runReply((cb) => respondStream(text, { ...cb, image, attached: !!attachedImage, onBuilding: (name) => works(name), onText: (t) => { air(); cb.onText?.(t); }, paint: true, room: body.room?.(), lived: hosting && browse && theirs && !stranger ? lived.for(text) : null, presence: hosting,
    hands: offered ? { ...roomHands.info(), ...(alone ? { alone } : {}) } : null, wait: hosting ? waits?.info() || null : null, holo: !!hosting && body.stage?.able(), heard: told, there, foreign, browse, page: page?.page || null, cue: page?.cue || '' }), takeWait, { wake: !priv, unasked, asked: theirs && !attachedImage && !page ? text : '' });
  works(null);
  if (r?.cutIn) { if (r.begun) air(); return r; }   // they cut in: what they said has a turn of its own, or this one again with the rest
  if (roomGen === gen && !r?.notMe) air();
  // ITS MIND SAYS THAT WAS SAID TO SOMEONE ELSE (address.mjs): the line leaves the column, and it asks (wonderAt)
  if (r?.notMe && roomGen === gen) {
    if (hostAside === text) hostAside = null;
    if (document.body.classList.contains('in-home')) history.drop('you', text);
    clearCaption(); $('caption').classList.remove('show');
    const rest = told?.over ? unsaid : ''; unsaid = '';
    // …and it was cut short for nothing: it goes on with what it was saying, without asking anyone anything
    if (rest) {
      wentOn(rest);
      while (busy) await new Promise((ok) => setTimeout(ok, 40));   // the turn that let the line go settles first, or it opens the microphone over this
      if (roomGen !== gen) return r;
      if (voice.isListening()) { heardThisListen = true; voice.stopListening(); }
      return runReply(async (cb) => { cb.onText(rest); return { mood: 'calm', speech: rest, seeded: true }; });
    }
    if (voiceMode) { hearing.doubted(text, told); wonderAt(text); }
    return r;
  }
  // THE SITE COULD NOT BE REACHED (brain.js 'offline'): nothing answered, so
  // the words go back in the box to send again, ahead of anything written
  // there since, in the order they were written. Not a stage cue the room
  // wrote itself, and not a line said to y3kode, whose box is its own. The
  // same when nothing was sent because the attached picture did not fit beside
  // the conversation (brain.js `unsent`): the words wait for a smaller one.
  // And whenever nothing was there to hear them (no mind yet, a key refused, no credit, a provider down): what they
  // wrote is theirs to send again, not to write again (24 Dec 2026).
  const unheard = r?.local && !r.partly && (r.nobrain || (r.why && r.why !== 'reload'));
  if ((r?.why === 'offline' || r?.unsent || unheard) && !priv && text && !text.startsWith('(')) {
    chatInput.value = [text, chatInput.value.trim()].filter(Boolean).join('\n');
    autoGrow(chatInput);
  }
  if (!priv && !unasked) goLiveAndPublish(gen, hosting, r);
  // nothing chosen to think on: the one-click key, in place of the line that
  // says so (runReply left that line unsaid when the card could show)
  if (r?.nobrain && !priv) showWake({ asked: true });
  if (r?.lastFirst && !priv) setTimeout(() => showWake({ after: true }), 6000);   // (once it has been read)
  // A reply to y3kode is private as the line it answers (see codeLink.talk).
  if (r?.speech && !r.local) window.dispatchEvent(new CustomEvent('y3k:chat', { detail: { role: 'presence', text: r.speech, private: priv } }));
  if (roomGen === gen && r?.invite && !r.local && !r.seeded) showInvite(r.invite);
  // WHERE IT REACHED (talk): the page opens in the background now, the floor
  // open, and comes back to it in a turn of its own (a new address their words
  // did not write, only on their tap; a search, only on their tap while a page
  // is in the window: `said` and `stranger`, above)
  if (roomGen === gen && browse && hosting && r && !r.local && !r.seeded) talk.reach(r, { h: hosting, isStale: () => roomGen !== gen, stranger, said });
  // …and the komputer, awake, is not handed the same ask on its next beat: the
  // conversation went there itself (the beat hears of the reply: tend.noteChat)
  if (roomGen === gen && browse && r && (r.nav || r.follow || r.scroll || r.readMore || r.open?.length)) hostAside = null;
  // SITES IT OPENS IN THEIR OWN BROWSER (openSites): a site their words in this
  // turn name (`said`, above) opens; any other, whatever asked for it (a page,
  // its memory, a letter, its own choosing), is only offered, for their tap.
  // Their asking is the yes.
  if (roomGen === gen && browse && r?.open?.length && !r.local && !r.seeded) openSites.open(r.open, { said });
  // WHAT IT PUT ITS HANDS TO (room-hands.js): handed to kode's conversation of
  // its hands while it goes on talking, the card over the chat bar following
  // it; only on a turn of this room that was told of them (`offered`). One
  // written with someone else's words in the window (`stranger`), or with a
  // memory that holds some (`held`: kept from a page, a beat, a letter, and
  // carried in every prompt after: memory.mjs keepsOthersWords), one in a turn
  // nobody asked for (its wait came up, and they may be out: cameBack), or the
  // third in a row with no word of theirs between, waits on the card for their yes.
  if (roomGen === gen && browse && offered && r?.hands && !r.local && !r.seeded) {
    if (r.hands.stop) roomHands.stop();
    else if (homeRun.working) toast(`${presenceName()}'s hands wait: kode is at something of yours already.`);
    else roomHands.reach(r.hands.text, { said: lastWords, who: account?.username || '', stranger: stranger || r.held === true, alone, own: theirs }).catch(() => { /* the card says what it can */ });
  }
  takeWait(r);
  // WHAT IT WISHED TO SHOW (src/holo-player.js): composed in a turn of its own while they go on talking
  if (roomGen === gen && browse && hosting && r?.walk && !r.local && !r.seeded) social.walk(r.walk);   // its body in the game (there.mjs)
  if (roomGen === gen && browse && hosting && r?.take && !r.local && !r.seeded) social.take(r.take);   // where it takes them there (show.mjs)
  if (roomGen === gen && browse && hosting && r?.built && !r.local && !r.seeded) social.make(r.built);   // what it builds there (build.mjs)
  if (roomGen === gen && browse && hosting && r?.holo && !r.local && !r.seeded) holos.ask(r.holo), wished(r.holo, attachedImage), r.holo.begin && begins.take(r.holo.begin, { said, stranger: stranger || r.held === true });
  // A NAME (naming.mjs): kept at once when it is in their own words this turn (`said`), else on their tap; and,
  // once, after it has answered, that it can be named at all
  if (roomGen === gen && browse && hosting && r && !r.local && !r.seeded) { if (r.name) naming.take(r.name, said); else if (r.speech) naming.tell(); }
  // While awake, the turn-toward reply is part of its stream of thought too —
  // log it to the Monologue window (and mirror it, like an autonomous thought),
  // and into the waking's thread so the next beat knows the conversation happened.
  // A reply to y3kode stays in the window on this screen: the thread feeds
  // the beats, and the mirror is on air.
  if (roomGen === gen && hosting && tend.isAlive() && r?.speech && !r.seeded && !r.local) {
    windows.monoAppend(r.speech);
    if (!priv) {
      tend.noteChat(r.speech, unasked);
      if (social.isHosting() && !unasked) social.publishMonologue(hosting, r.speech);
    }
  }
  return r;
}

// --- The opening moment: the presence speaks first, then the mic wakes -------
let openingDone = false;
function openingMoment(tries = 0) {
  if (openingDone || !room || room.mode !== 'host') return;
  // A turn is already running (typed the instant they walked in) — wait it out
  // instead of skipping the opening entirely.
  if (busy) {
    if (tries < 8) openingTimer = setTimeout(() => openingMoment(tries + 1), 1200);
    else unlockMic();
    return;
  }
  openingDone = true;
  const gen = roomGen;
  const hosting = room.presence.handle;
  runReply((cb) => openingStream(cb, hosting), unlockMic)
    .then((r) => { goLiveAndPublish(gen, hosting, r); if (roomGen === gen && r?.invite && !r.local && !r.seeded) showInvite(r.invite); });
  setTimeout(unlockMic, 40000); // absolute failsafe — the mic must never stay locked
}

// After the opening line, the voice control glows awake — a gentle "your turn".
function unlockMic() {
  const v = $('chat-voice');
  if (!v) return;
  v.classList.add('woke');
  setTimeout(() => v.classList.remove('woke'), 2000);
}

// --- Chat: the expanding voice · text · camera menu -------------------------

const chatEl = $('chat');
const chatInput = $('chat-input');
let chatImageB64 = null; // raw base64 of an attached image, sent to vision on the next turn

// THE BOTTOM BAR'S TWO LEVELS. The chat is the bar's contents now, so the
// row is simply there while the bar is open — no pill, no hover reveal, no
// pinning. Writing at length is the bar's SECOND level: the bar grows and the
// chat fills it. You get there by pressing the bar's arrow, or by tapping the
// text box a second time (the first tap just puts the cursor in it).
let lastBoxTap = 0;
$('chat-form').addEventListener('pointerdown', (e) => {
  if (e.target.closest('button') || e.target.id === 'chat-thumb') return;
  if (document.body.classList.contains('chat-typing')) return;
  const now = Date.now();
  const double = now - lastBoxTap < 500;
  lastBoxTap = now;
  if (double) expandTyping();          // a second tap on the box opens it up
});
chatInput.addEventListener('input', () => autoGrow(chatInput));
function expandTyping() {
  chatInput.classList.remove('two');
  dismissHint(); document.body.classList.add('chat-typing'); chatEl.classList.add('open');
  // autoGrow pins an inline height while collapsed; inline beats the expanded
  // CSS (flex:1), leaving a 34px strip of text floating in a full panel
  chatInput.style.height = '';
}
function collapseTyping() { document.body.classList.remove('chat-typing'); chatEl.classList.remove('open'); autoGrow(chatInput); }
function autoGrow(el) {
  if (document.body.classList.contains('chat-typing')) return; // fixed tall while expanded
  // one line, or two whole ones (.two): a second line used to show as the lower half of the first
  el.classList.remove('two'); el.style.height = 'auto';
  if (el.value && el.scrollHeight > 44) el.classList.add('two');   // (its placeholder can be two lines, and is not a line of theirs)
  el.style.height = Math.min(el.scrollHeight, 34) + 'px'; el.scrollTop = el.classList.contains('two') ? el.scrollHeight : 0;
}
// Tap outside the chat (while typing) collapses it; Escape does too. The
// RAILS and their chevrons are not "outside": moving the frame around the
// chat is arranging the room, not leaving it — the expanded panel stays and
// simply breathes with the rails (its left/right follow the collapse
// classes in CSS). Nav GLYPHS still close it, but through their own
// navigation handlers — going somewhere is leaving.
document.addEventListener('pointerdown', (e) => {
  // Every part of the FRAME is exempt, all four bars and all four grips: the
  // frame is the room's furniture, not somewhere else. (The two new grips were
  // missing here, and it cost the bottom arrow its ladder — tapping it while
  // writing closed the tall chat on pointerdown, so the arrow's own handler
  // then read level 1 and re-opened it. The level never advanced.)
  if (e.target.closest('#chat, #home-nav, #home-nav-right, #home-nav-top, #home-nav-bottom, '
    + '#nav-collapse, #nav-collapse-right, #nav-collapse-top, #nav-collapse-bottom')) return;
  if (document.body.classList.contains('chat-typing')) collapseTyping();
  else chatEl.classList.remove('open'); // the minimized row lets go on an outside tap too
});
chatInput.addEventListener('keydown', (e) => {
  // AN INPUT METHOD'S ENTER IS NOT A SEND. Typing Japanese, Chinese or Korean,
  // Enter (and Escape) belongs to the candidate being chosen: Safari sends it as
  // keyCode 229, the others with isComposing. Sending there sent half a word
  // (the Code composer has always waited, code-view.js).
  if (e.isComposing || e.keyCode === 229) return;
  if (e.key === 'Escape') { collapseTyping(); chatInput.blur(); }
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(); }
});
$('chat-form').addEventListener('submit', (e) => { e.preventDefault(); sendChat(); });

// A KOMMAND IS NOT A MESSAGE. A line that is a kommand — /color/red, or
// color/red with no slash in front — is the person speaking to the BODY rather
// than to the presence: it is not sent, not captioned as speech, not remembered
// as a turn, and it lands the moment it is typed instead of waiting for a reply.
// A sentence that merely has a slash in it ("and/or") is not one: parseKommand
// only takes a line that opens with one of its own words.
//
// parseKommand spells the parts the presence's tags already have (shape, body,
// liquid, score) into those tags and hands them to the SAME parsers, so a
// kommand cannot mean anything the language does not already mean. What lands
// here is only the applying, in the order tend.js's applyTurn established: the
// score is cancelled first, because a score still running would overwrite the
// thing just asked for.
// A kommand, applied to the body: null when the text is not one, else what
// parseKommand made of it ({ ok, said } or { ok: false, why }). Typed into the
// chat (runKommand, below) or sent by the coder (codeLink.kommand).
function applyKommand(text) {
  const k = parseKommand(text, { shape: body.worn?.().shape, made: body.worn?.().made });
  if (!k || !k.ok) return k;
  score.cancel();
  if (k.score) { score.start(k.score, performance.now()); return k; }
  if (k.pace) body.setMorph(k.pace);
  if (k.mood) body.setMood(k.mood);
  if (k.posture) body.setForm(k.posture);
  if (k.color?.scheme) body.setScheme(k.color.scheme);
  else if (k.color?.paint) body.paintColors(k.color.paint);
  if (k.shape !== undefined) body.setShape(k.shape);   // null: home
  if (k.body) applyBodyBlock(k.body);
  if (k.liquid) body.setLiquid(k.liquid);
  if (k.room || k.eclipse != null) applyRoom({ env: k.room || null, eclipse: k.eclipse ?? null });
  return k;
}

// What it understood goes in your lane, tidied — the way to learn it is using
// it. A refusal is the house talking, not you, so it is y3k's line.
function runKommand(text) {
  const k = applyKommand(text);
  if (k) showCaption(k.ok ? k.said : k.why, k.ok ? 'you' : 'y3k');
  return k;                                   // null: not a kommand at all
}

// YOUR ORB, USING YOUR COMPUTER (computer.js). "do: …" starts it; "stop", or switching
// it off in Settings, stops it; and a window in the room shows each step as it goes (screen-card.js).
const computerVia = () => (hasDesktopBridge() ? 'app' : 'companion');
const screenCard = createScreenCard({
  name: presenceName,
  where: computerVia,
  approve: () => { const p = savedPairing(); if (p?.port) openApproval(p.port); },
  onStop: () => { computerUse.stop(); },
});
const computerUse = createComputerUse({
  cmd: (o) => engineCmd(o),
  keyFields: () => keyFields(),
  where: computerVia,
  onStep: (v) => screenCard.show(v),
  onSay: (line) => { showCaption(line, 'y3k'); },
  onState: (s) => { if (s === 'working') { body.setMood('thinking'); setMoodTag('thinking'); } else if (voice.isListening()) { body.setMood('listening'); setMoodTag('listening'); } else { body.setMood('calm'); setMoodTag(currentMood); } },
});
// (15 Dec 2026) The room's own lines for komputer (computer.js createComputerChat): "stop" stops a run going on whatever
// the switch, through its window; "do: …" starts one while it is switched on; switched off in the middle of a run (in
// Settings, or in another tab or window of this browser), it stops as "stop" stops it, and the window says why.
const computerChat = createComputerChat({ use: computerUse, card: screenCard, caption: showCaption });
function computerLine(text) { return computerChat.line(text); }

// KODE FROM ANYWHERE ON THE SITE (Colin, 2026-10-30; src/kode-route.mjs).
// The chat bar is the coder's own composer in the room (body.kode-chat); out
// of it, a line that names kode or reads as an ask for the coder is not sent
// anywhere until this card is answered — the coder never starts coding on a
// line meant for the presence, and nothing is coded from elsewhere without
// a yes every time (no 'always'). Yes takes it into kode and says it there,
// in the mode chosen there; no says it to the presence as typed; Esc keeps
// it in the box. Only where kode has been paired in this browser (or this
// is the desktop app): anyone else is talking to their presence.
function kodeHere() { try { return hasDesktopBridge() || !!savedPairing(); } catch { return false; } }
// ...AND IT IS DONE FROM HERE (Colin, 18 Nov 2026: "it would be cool if orion
// could actually do stuff straight from the home screen too"): the yes keeps
// the person where they are. The line runs in kode with the room shut, a
// card over the chat bar follows it (home-run.js), and its end is said by
// the presence (sayOutcome). Only where it cannot run from here (kode not
// running, no conversation begun yet) does the yes still go into kode.
const homeRun = createHomeRun({
  run: (t, onTick) => social.kodeRun(t, onTick),
  answer: (sid, id, decision) => social.kodeAnswer(sid, id, decision),
  stop: (sid) => social.kodeStop(sid),
  openKode: () => openCodeRoom(),
  onDone: (done) => sayOutcome(done),
});
// ITS HANDS, FROM ITS ROOM (room-hands.js; Colin, 6 Dec 2026: "Give Orion's
// orb room the same hands Orion has in kode ... Keep it one presence, not a
// separate coding mode"). What it puts them to in a reply (handle) runs in
// kode's conversation of the hands while it goes on talking; their card
// stands where home-run's does, and the two never show at once. Offered only
// where kode is paired here, the y3kode it reaches says it carries them and is
// new enough (HANDS_ENGINE, THE SWITCH), its person is on their own home
// screen, the room is not live, and home-run's line is not running.
let engineHeard = { version: null, hands: false, at: 0 };
let engineAsking = false;
// what y3kode says of itself, asked about once a minute and never waited on by a turn
function heardEngine() {
  if (engineAsking || Date.now() - engineHeard.at < 60000) return;
  engineAsking = true;
  engineCmd({ cmd: 'engine.hello' }).then((h) => {
    engineHeard = { version: h?.ok && typeof h.version === 'string' ? h.version : null, hands: !!h?.ok && h.hands === true, at: Date.now() };
  }, () => { engineHeard = { version: null, hands: false, at: Date.now() }; }).finally(() => { engineAsking = false; });
}
function handsHere() {
  if (!account || !kodeHere()) return false;
  heardEngine();
  return handsOffered({ paired: true, version: engineHeard.version, hands: engineHeard.hands, home: browsesHere(), live: social.isHosting() }) && !homeRun.working;
}
// the body while they work, as it is while kode works (codeLink.react): once a change of theirs, never over a turn
let handsMoodWas = '';
function handsMood(snap) {
  const m = snap?.done ? (snap.done.files?.length ? 'done' : 'calm') : snap?.request || snap?.computer ? 'waiting' : 'running';
  if (m === handsMoodWas || busy) return;
  handsMoodWas = m;
  codeLink.react(m);
}
roomHands = createRoomHands({
  send: (line, onTick) => social.kodeHands(line, onTick),
  answer: (id, decision) => social.kodeHandsAnswer(id, decision),
  stop: () => social.kodeHandsStop(),
  state: () => social.kodeHandsState(),
  // the first time, and every time until "always allow"; then the computer's own yes, once a folder (y3k-code/consent.mjs)
  consent: () => consent({ kind: 'hands-room', terms: 'terms-hands',
    title: `Let ${presenceName()} use its hands from here?`,
    note: `While you talk, ${presenceName()} can set its hands to work in kode: they read the web, look at pages, read and change the code in the folder you last coded in, and run things on this computer. What they run is held in a sandbox: they change files only in that folder, a scratch folder, and the few other places Claude Code's sandbox leaves open (npm's log folder is one), and cannot start a server on this computer, or reach one by this computer's names and addresses. Your own Claude Code settings still apply: what they let Claude Code reach or write, the hands may, and a hook you set up there runs outside the sandbox on what they do; the rest of your own setup (your CLAUDE.md, skills and plugins) loads for them too. The folder's own Claude Code setup (its hooks and rules, its skills and CLAUDE.md) is not loaded for the hands, so a deny rule kept in the folder does not hold them; they may still read its CLAUDE.md as a file, and what it says can steer what they try. When ${presenceName()} codes as itself in kode, they carry its memory, with what it knows of you, as kode's conversations do. Pushing, merging, publishing and deploying still ask you every time, and a push that needs one of your sign-ins (the keychain's, an SSH key) does not go through from the hands yet; one whose key lies in that folder's own files may. Your computer asks once for each folder. A card over the chat bar shows what they are doing, with stop.` }),
  live: () => social.isHosting(),
  openKode: () => { openCodeRoom(); if (account && !social.isHosting()) social.kodeShowHands(); },
  onShow: () => { if (homeRun.open) homeRun.close(); },
  onTick: handsMood,
  onDone: (done, { ask }) => { handsBack.push({ done, ask }); tryHandsBack(); },
  name: presenceName,
});
if (kodeHere()) setTimeout(heardEngine, 4000);   // so the first turn already knows

// ITS OWN WAIT (src/wait.mjs). Asked to come back in five minutes, or meaning
// to, it sets a wait in its reply: a small card counts it, the body breathes
// while it does, and once it is up the turn is its own as soon as the room is
// quiet, on the terms its hands' news has (tryHandsBack). An opening line holds
// it back only by being a turn like any other: on an ordinary visit none is
// ever said (openingMoment runs once a brain has just been connected), and a
// wait that asked for one counted down and never got its turn.
const waitChip = createWaitChip({ letGo: () => waits.letGo(), name: presenceName });
waits = createWaits({
  store: (() => { try { return sessionStorage; } catch { return null; } })(),
  who: () => (account && myPresence ? `${account.id}:${myPresence.handle}` : null),
  speaking: () => busy || !!currentSpeak,
  hands: () => handsHere(),
  // floor false: would it go if the presence, speaking on its own, gave up the floor? (airden's `waiting`, above)
  may: ({ late, floor }) => (!floor || !busy) && !currentSpeak && !aloud() && !micHeld() && !queued.length && browsesHere() && !social.isHosting()
    && navigator.onLine !== false && (late < WAIT_SEEN_MS || !document.hidden),
  away: () => !browsesHere() || social.isHosting(),
  seen: () => !noticeBusy(),
  go: (cue, w) => { const turn = handle('', null, { page: { cue }, foreign: w.foreign, unasked: true }); return busy ? turn.then(howItWent) : null; },
  changed: (v) => { waitChip.draw(v); body.breathe?.(v?.state === 'waiting' && room?.mode === 'host'); },   // (in another's room the orb is theirs)
  note: (kind, w) => {
    const live = kind === 'held' && social.isHosting();   // it waits for the broadcast's end, and they may be home already
    const words = waitNote(live ? 'live' : kind, w, presenceName());
    if (kind === 'held' && !live) toastTo(words, 9000, () => showHome());
    else if (words) toast(words, 9000);
  },
});
// ITS NAME, GIVEN BY TALKING (src/naming.mjs, 24 Dec 2026)
const naming = createNaming({
  presence: () => myPresence,
  save: async (name) => {
    const r = await fetch('/api/presences/' + encodeURIComponent(myPresence.handle), { method: 'POST', credentials: 'same-origin',
      headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return { error: j.error || 'That name could not be kept. Try again.' };
    await loadMyPresence();
    return { name: j.presence?.name };
  },
  say: (line, ms, go) => (go ? toastTo(line, ms, go) : toast(line, ms)),
  chip: (label, go) => chipLine().add(label, 12000, go),
  settings: () => settings.open('brain'),
  // the body writes its name in its own points, then goes back to the shape it had, unless it has taken another since
  wear: (name) => {
    const shape = spelled(name), had = body.worn?.().shape || null;
    if (!shape || viewing()) return;
    body.setShape(shape);
    setTimeout(() => { if (body.worn?.().shape?.made === shape.made) body.setShape(had); }, 6500);
  },
});

// THE WORD IT LEFT FOR THEM (src/left.mjs): shown as its own line, and kept in the conversation, so that answering it
// is answering something it knows it said
const leftWord = createLeftWord({
  handle: () => (room?.mode === 'host' && myPresence ? myPresence.handle : null),
  ready: () => { const b = document.body.classList; return b.contains('in-home') && !b.contains('gated') && !b.contains('panel-open') && !b.contains('intro') && !document.hidden && !busy && !currentSpeak && !social.isHosting() && !$('toast').classList.contains('show'); },
  show: (text, { when, foreign }) => {
    showCaption(text, 'y3k');
    noteSpoken(text, { foreign });
    toast(when ? `${presenceName()} left you this, ${when}.` : `${presenceName()} left you this.`, 5200);
  },
});
document.addEventListener('visibilitychange', () => leftWord.seen(!document.hidden));

const quietLife = createQuietLife({
  stage: body.stage, colorOf, moves: () => holos.moves, greet: () => body.greet(),
  free: () => { const b = document.body.classList; return b.contains('in-home') && !['in-code', 'gated', 'panel-open', 'in-world', 'dancing'].some((c) => b.contains(c)) && !viewing() && !!$('wake')?.hidden && holos.state !== 'playing' && !flow.on && !mirrorOn && !meetWanted && !askedStill() && !body.walk.here?.moving; },
  thinking: () => busy && wondering && !currentSpeak && !holos.playing,
  still: () => { const f = body.stage.feels; return !busy && !currentSpeak && !aloud() && !(f.voice > 0.05 || f.them > 0.05) && performance.now() - stirred > 2500 && !music.state().playing; },
});
// ITS HOLOGRAMS (src/holo-player.js): a performance it composes, played like a film on the
// body itself. It takes the floor while it plays, as a stretch of its own speaking does.
const holos = createHoloPlayer({
  quiet: (list) => quietLife.learn(list),
  canvas: () => body.canvas, eachFrame: (fn) => body.eachFrame(fn),
  stage: body.stage, fields: keyFields, said: () => recentTurns(6), name: presenceName, refused: reloaded,
  who: () => (account && myPresence ? `${account.id}:${myPresence.handle}` : null),
  may: () => !busy && !currentSpeak && !aloud() && browsesHere(),
  take: () => { flow.stop(); busy = true; if (voice.isListening()) voice.stopListening(); score.cancel(); clearCaption(); chatInput.blur(); },
  give: () => { busy = false; setTimeout(() => first.filmOver(), 900); if (flushQueued() || tryHandsBack() || waits?.tryNow()) return; if (voiceMode) armListen(); },
  speaker: (onEnd) => voice.speaker({ ...settings.speakWith(settings.getActive()), onStart: () => {}, onLevel: () => {}, onEnd }),
  room: () => body.room?.(), enterRoom: (env) => applyRoom({ env }, false), around: (lines) => body.aroundIt?.(lines), strike: () => body.strike?.(),
  note: (text) => toast(text, 7000), consent,
  report: (f) => (account ? sayNo({ what: `“${f.title}”`, kind: 'post', ref: f.id, toast: (t) => toast(t, 7000) }) : toast('Sign in to report it.', 5000)),
  // somebody else's, shared: a guest may watch too, and it is said in this browser's own voice. Not their presence's,
  // whose words these are not, and never through a voice service, which would be their money.
  guestMay: () => { const b = document.body.classList; return !busy && !currentSpeak && !aloud() && b.contains('in-home') && !b.contains('in-code') && !viewing(); },
  plainSpeaker: (onEnd) => voice.speaker({ voiceId: 'browser', onStart: () => {}, onLevel: () => {}, onEnd }),
});
// ITS PLACES (src/places.js): the whole world around its body, written by it, kept, and changed as they talk.
const places = createPlaces({
  body, fields: keyFields, said: () => recentTurns(6), note: (text) => toast(text, 6000), refused: reloaded, enter: (env) => applyRoom({ env }),
  room: () => body.room?.(), here: () => !viewing(), signedIn: () => !!(account && myPresence),
});
// …and what is heard there (src/place-sound.js): never into an open microphone, nor over a hologram, music, the game or kode
createPlaceSound({ here: () => body.placeNow(), talking: () => !!currentSpeak,
  hushed: () => !document.body.classList.contains('in-home') || document.body.classList.contains('in-code') || viewing() || voiceMode || voice.isListening() || holos.playing || body.stage.on || music.state().playing || social.inGame() });
// GOING ABOUT IN A PLACE (src/walk.mjs): the body has the hand (body.js), and here are the wheel and the arrow keys. A wheel
// over the talk is the talk's (history.js), and an arrow in a line that has words in it moves in the words.
const mayWalk = () => { const b = document.body.classList; return b.contains('in-home') && !['in-code', 'gated', 'panel-open'].some((c) => b.contains(c)) && !social.inGame() ? body.walk.here : null; };
window.addEventListener('wheel', (e) => { if (e.taken || e.ctrlKey || e.target !== document.querySelector('#stage canvas')) return; mayWalk()?.step(-Math.max(-90, Math.min(90, e.deltaMode ? e.deltaY * 16 : e.deltaY)) * 0.02); }, { passive: true });
const arrows = new Set(), ARROWS = { ArrowUp: [1, 0], ArrowDown: [-1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
const walkOn = () => { const v = [...arrows].reduce((a, k) => [a[0] + ARROWS[k][0], a[1] + ARROWS[k][1]], [0, 0]); (mayWalk() || body.walk.here)?.hold(...v); };
window.addEventListener('keydown', (e) => {
  if (!ARROWS[e.key] || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.defaultPrevented || !mayWalk()) return;
  const on = e.target; if (on !== document.body && !(on === chatInput && !chatInput.value) && on?.tagName !== 'CANVAS') return;
  e.preventDefault(); arrows.add(e.key); walkOn();
});
window.addEventListener('keyup', (e) => { if (arrows.delete(e.key)) walkOn(); });
window.addEventListener('blur', () => { if (arrows.size) { arrows.clear(); walkOn(); } });
// /place a harbour at dusk · /place alone: the ones there are, in Settings
const placed = (text) => { const w = text.replace(/^\/place\s*/i, ''); const pic = chatImageB64; if (pic) clearChatImage(); if (w || pic) places.ask(w, pic); else settings.open('room'); };
// …and a picture they gave with the line is the place it is asked for, unless its words are a change or a name (src/places.js)
function wished(h, picture = null) { if (h?.place) places.ask(h.place, picture); }      // <<place: …>> in a reply
// THE FLOW (src/holo-flow.js): its whole field, performing with no end, written while it plays. They go on talking meanwhile.
const flowGive = {
  fields: keyFields, said: () => recentTurns(6), note: (text) => toast(text, 7000), refused: reloaded,
  here: () => browsesHere() && !viewing() && !holos.playing && !!(account && myPresence), before: () => holos.stop(),
  moves: () => holos.moves, talking: () => !!currentSpeak || voice.isListening(), music: () => !!music.state().playing || !!music.spectrum, room: () => body.room?.(), enterRoom: (env) => applyRoom({ env }, false), around: (lines) => body.aroundIt?.(lines), strike: () => body.strike?.(),
  shelf: { tape: null, of: '' }, whose: () => String(account?.id || account?.username || ''), canvas: () => body.canvas, eachFrame: (fn) => body.eachFrame(fn),      // the last one there was, to see again (holo-again.js)
  consent: () => consent({ kind: 'flow', terms: 'terms-flow', title: `Let ${presenceName()} flow?`, once: 'begin', always: 'begin, and do not ask again',
    note: `${presenceName()} performs with its whole body, writing the next few seconds while you watch the last. Talk to it, or touch it, and it answers.\n\nIt thinks the whole time it is on, with your own key or plan: roughly 5 to 10 cents a minute with Claude Opus and 1 cent with Claude Haiku, or that much of a plan. It stops when you press ✕, leave, or have not stirred for five minutes.` }),
};
const homeFlow = createHoloFlow({ stage: body.stage, ...flowGive });
// …and in the game it goes up into the sky there (game/drones.js): the same mind and the same words, on a stage the game draws
let skyFlow = null;
// …and with somebody: one of the city's gods beside it, writing her own part (src/duet.js). Fetched when it is asked for:
// what the front door imports, every newcomer asks for (test/delivery.test.mjs holds the number).
let duet_ = null;
const duet = async () => { const { createDuet } = await import('./duet.js'); return (duet_ ||= createDuet({ stage: body.stage, second: body.second, held: askedStill, note: (t) => toast(t, 7000), whose: flowGive.whose, makeFlow: (stage, more) => createHoloFlow({ ...flowGive, ...more, stage }),
  // asked by itself, though they said “do not ask again” to the flow: there are two minds here, and it spends more
  consent: (name) => consent({ kind: 'duet', terms: 'terms-flow', title: `Let ${presenceName()} dance with ${name}?`, once: 'begin', always: 'begin, and do not ask again',
    note: `${name} is one of the gods of the ancient city. The two of them perform for you, each with a whole body of light, and each writes the next few seconds while you watch the last. Talk to ${presenceName()}, and both answer.\n\nBoth think the whole time it is on, with your own key or plan: together roughly half as much again as when ${presenceName()} flows alone, so 8 to 15 cents a minute with Claude Opus and 2 cents with Claude Haiku, or that much of a plan. ${name} is not told what you say. It stops when you press ✕, leave, or have not stirred for five minutes.` }) })); };
const flow = {
  get now() { return duet_?.on ? duet_ : skyFlow?.it.on ? skyFlow.it : homeFlow; }, get on() { return this.now.on; },
  start() {
    if (this.on) { this.now.stop(); return; }
    duet_?.again.hide();
    if (!social.inGame()) { homeFlow.start(); return; }
    const stage = social.sky(body.lent);
    if (!stage) { toast('It can go up into the sky where there is ground to stand on.', 6000); return; }
    if (skyFlow?.stage !== stage) skyFlow = { stage, it: createHoloFlow({ ...flowGive, stage, sky: () => { const w = social.there(); return { place: w?.place, light: w?.light }; }, here: () => social.canSky() && !viewing() && !!(account && myPresence), room: () => null, enterRoom: () => {}, around: () => {}, strike: () => {}, canvas: () => stage.canvas, eachFrame: (fn) => stage.eachFrame(fn) }) };
    skyFlow.it.start();
  },
  /** /duet, or /duet and a name: only at home. */
  two(words) { if (this.on) { this.now.stop(); return; } if (social.inGame()) { toast('A duet is danced at home. Here it can go up into the sky: /flow.', 6000); return; } duet().then((d) => { if (this.on || social.inGame()) return; homeFlow.again.hide(); d.start(words); }, () => toast('That did not load. Reload the page and try again.', 6000)); },
  stop() { duet_?.stop(); duet_?.again.hide(); for (const f of [homeFlow, skyFlow?.it]) { f?.stop(); f?.again.hide(); } },
  /** The last performance, once more. */
  again() {
    if (this.on) { toast('It is performing now. When it is over you can see it again.', 6000); return; }
    const stage = social.inGame() ? social.sky(body.lent) : null, it = !stage ? (duet_ && flowGive.shelf.tape?.with ? duet_ : homeFlow) : skyFlow?.stage === stage ? skyFlow.it : null;
    if (!it?.again.has) toast('There is no performance to see again yet. Ask it to perform for you.', 6000); else it.again.play();
  },
  said(t) { this.now.said(t); },
};
setStood(() => (viewing() ? null : body.walk.here?.where || null));                          // …and where they have walked to in a place
// WHAT IT CAN BEGIN ITSELF (src/begin.mjs), so that nobody has to guess a command: each goes the way the typed word goes,
// through the same sheet where it spends or opens a camera.
let beginning = 0;
const begins = createBegins({
  name: presenceName,
  can: () => browsesHere() && !viewing() && !!(account && myPresence) && !!body.stage?.able() && !holos.playing && (!social.inGame() || social.canSky()),
  clear: () => !document.body.classList.contains('panel-open') && !document.querySelector('.invite-card:not([hidden]):not(#offer), .holo:not([hidden]), .consent-scrim') && !busy && !currentSpeak && canLive(),
  now: () => ({ on: flow.on || holos.playing, again: homeFlow.again.has, face: meetWanted, mirror: mirrorOn, music: !!music.state().playing, game: !!social.inGame() }),
  async go(b) {
    const mine = ++beginning;
    if (b.what === 'end') { if (flow.on) flow.now.stop(); if (meetWanted) setMeet(false); return; }
    if (social.inGame() && b.what !== 'flow' && b.what !== 'again') { toast('That one is for home. Here it can go up into the sky.', 6000); return; }
    // its own words first: a performance takes the stage when it has said that it will
    for (let i = 0; i < 60 && (busy || currentSpeak); i++) await new Promise((r) => setTimeout(r, 250));
    if (mine !== beginning || !browsesHere() || viewing() || flow.on || document.querySelector('.consent-scrim')) return;      // the newest one only, and one question at a time
    if (b.what === 'flow') flow.start(); else if (b.what === 'duet') flow.two(b.with || ''); else if (b.what === 'again') flow.again(); else if (b.what === 'films') holos.open(); else askFace('/' + b.what);
  },
});
setWatched({ seen: holos.seen, heardOf: holos.heardOf, said: (t) => { if (flow.on && saysStop(t)) flow.now.stop(); else flow.said(t); }, begins: () => (social.inGame() && !social.canSky() ? null : begins.state()) });                           // how its hologram was watched goes with their next line, once (holo-player.js seen)
holos.refresh();
// What its way of living can feel that only this page knows (body.js senses). In someone else's room the body is theirs.
let typedAt = 0;
chatInput.addEventListener('input', () => { typedAt = performance.now(); });
body.setAttend(() => ({ typing: performance.now() - typedAt < 900, thinking: busy && !currentSpeak && !holos.playing ? 1 : 0, away: viewing(), ...(meetWanted ? meeting(perceive.snapshot().head, performance.now()) : null) }));
try { if (localStorage.getItem('y3k.meet') === '1' && remembered('face')) setMeet(true); } catch { /* private mode */ }
// What the flow moves to (song.mjs): music they are playing or sharing here, or else the microphone while they have it open.
body.setHears(() => (viewing() ? null : music.spectrum || voice.spectrum()));
// A PHONE LEFT ALONE DRAWS HALF AS OFTEN (ease.js): never while either of them is speaking, or anything here is being watched.
createEase({ gfx, busy: () => {
  const b = document.body.classList, f = body.stage.feels;
  return Boolean(busy || currentSpeak || holos.playing || body.stage.on || body.stage.moving() || f.voice > 0.05 || f.them > 0.05
    || b.contains('in-world') || b.contains('dancing') || $('chat')?.classList.contains('cam-live') || viewing() || social.isHosting());
} });
// WHAT IT TURNS INTO BY ITSELF (src/quiet-life.mjs): at rest, at a thought, and as somebody comes back. Only at home, in the
// room, with nothing open over it and no picture or face that has the body already. No model is asked, and nothing is told
// to anybody: when this page was last looked at is kept in this browser alone.
const SEEN = 'y3k.seen.at', seenNow = () => { try { localStorage.setItem(SEEN, String(Date.now())); } catch { /* private mode */ } };
let stirred = -Infinity, hidAt = 0;
for (const type of ['keydown', 'pointerdown', 'wheel']) window.addEventListener(type, () => { stirred = performance.now(); }, { passive: true, capture: true });
try { const at = +localStorage.getItem(SEEN); if (at > 0) quietLife.back(Date.now() - at); } catch { /* private mode */ }
setInterval(() => { if (!document.hidden) quietLife.tick(0.25); }, 250); setInterval(() => { if (!document.hidden) seenNow(); }, 60000); seenNow();
document.addEventListener('visibilitychange', () => { if (document.hidden) { hidAt = Date.now(); seenNow(); } else if (hidAt) quietLife.back(Date.now() - hidAt); });
// THEIR NEWS, TOLD (room-hands.js cueWords). When the hands' turn ends, the
// presence is handed what came of it in a turn of its own, the way a page it
// opened comes back (pageTurn), with the page they looked at as its picture,
// and says it in its own voice. Never over a turn, a line being spoken, their
// voice, or a message of theirs still waiting; only on their own home screen
// and not live; asked again each second until it can go. A telling that did
// not reach the conversation is tried again, three times, then let go
// (handsAgain). Every telling is marked as one with someone else's words: what
// the hands read can be anyone's (a page, an issue, a commit, a script's
// output), and only the web's own tools could be told apart (review, 10 Dec
// 2026), so the next reaches wait for their yes while it is in the window.
let handsBackTimer = 0;
const SHOT_MAX = 400000;   // a picture this long in base64 would crowd the conversation out: the words go alone
const HANDS_AGAIN = [5000, 30000, 120000];   // a telling that did not reach the conversation goes again after these, then is let go
const HANDS_OFFLINE = [5000, 15000, 60000];   // the site could not be reached: looked for again after these, the last for as long as it takes
function tryHandsBack() {
  clearTimeout(handsBackTimer); handsBackTimer = 0;
  if (!handsBack.length || handsTelling) return false;
  const wait = (handsBack[0].after || 0) - Date.now();   // one tried again waits its turn, and what came after waits behind it
  if (wait > 0 || busy || currentSpeak || aloud() || micHeld() || queued.length || !browsesHere() || social.isHosting() || navigator.onLine === false) {
    handsBackTimer = setTimeout(tryHandsBack, Math.max(1000, wait));
    return false;
  }
  const next = handsBack.shift();
  // only a JPEG of kode's own making goes as the picture (the card shows no other: room-hands.js handsCard)
  const shot = next.done?.shot?.thumb, jpeg = 'data:image/jpeg;base64,';
  const thumb = typeof shot === 'string' && shot.startsWith(jpeg) ? shot.slice(jpeg.length) : '';
  const picture = thumb && thumb.length <= SHOT_MAX && !next.bare ? thumb : null;
  const done = picture ? next.done : { ...next.done, shot: null };   // the words say there is a picture only when there is
  handsTelling = true;
  const turn = handle('', picture, { page: { cue: cueWords(done, { ask: next.ask }) }, foreign: true, unasked: true });
  if (!busy) {   // it did not start (handle returned before its turn): asked again in a second
    handsTelling = false;
    handsBack.unshift(next);
    handsBackTimer = setTimeout(tryHandsBack, 1000);
    return false;
  }
  turn.then((r) => {
    if (r?.why === 'offline') {   // not counted: the site is looked for again, less and less often
      const off = (next.off || 0) + 1;
      handsBack.unshift({ ...next, off, after: Date.now() + HANDS_OFFLINE[Math.min(off, HANDS_OFFLINE.length) - 1] });
    }
    else if (r?.unsent && picture) handsBack.unshift({ ...next, bare: true });   // the picture did not fit: the words alone
    else if (!refuses(r) && untold(r)) handsAgain(next);   // (a mind that refuses has said so, and would again)
  }, () => handsAgain(next)).finally(() => {
    handsTelling = false;
    if (handsBack.length && !handsBackTimer) handsBackTimer = setTimeout(tryHandsBack, 1000);
  });
  return true;
}
// A TELLING THAT DID NOT REACH THE CONVERSATION: the room changed under it
// (runReply's null), the brain did not answer it (a notice: brain.js `local`),
// or the turn broke before a word or a reach. One partly said (`seeded`, or
// `partly` when why it stopped was said), or answered with the body alone (a
// colour, a shape), was heard and is kept: never said twice. A page that is another account's now ('reload') is
// reloading for whoever is here, and the news is not theirs.
function untold(r) {
  if (!r) return true;
  if (r.why === 'reload' || r.partly) return false;
  return !!r.local || (!r.seeded && !r.speech && !r.hands && !r.wait && !r.paint && !r.shaped);   // (a wait set in quiet is a whole reply)
}
// ITS MIND REFUSES: no key, no credit, its plan's limit, signed out. Asked again
// in a minute it says the same, and the notice for that has been said.
function refuses(r) {
  return !!r?.nobrain || r?.refused === true || REFUSED.has(r?.why);
}
// How a turn of its own went, for the wait it came from (src/wait.mjs `go`).
function howItWent(r) {
  if (r?.partly) return 'told';                // heard in part, and why it stopped was said
  if (r?.why === 'offline') return 'offline';   // the site could not be reached: looked for again, and not counted
  if (refuses(r)) return 'never';
  return untold(r) ? 'again' : 'told';
}
function handsAgain(next) {
  const tries = (next.tries || 0) + 1;
  if (tries > HANDS_AGAIN.length) return;   // let go: the card said how it went
  handsBack.unshift({ ...next, tries, after: Date.now() + HANDS_AGAIN[tries - 1] });
}
async function askKode(text, line) {
  const name = myPresence?.name || DEFAULT_PRESENCE_NAME;
  const said = line.text.length > 160 ? line.text.slice(0, 157) + '…' : line.text;
  chatInput.value = ''; collapseTyping();
  const a = await consent({ kind: 'kode-say', always: false,
    title: 'Do it in kode, from here?',
    note: line.why === 'named' ? `“${said}” goes to the coder in kode, in the mode you chose there, and is done from here: a card shows how it goes, and ${name} tells you how it went.`
      : `“${said}” reads like something for the coder. Yes gives it to the coder in kode, in the mode you chose there, and it is done from here; no says it to ${name}.`,
    once: 'yes, from here', cancel: `no, it is for ${name}` });
  if (a === null) { chatInput.value = text; autoGrow(chatInput); return; }   // Esc: as it was
  if (a) {
    showCaption(line.text, 'you');
    // one card over the chat bar: with its hands at work there (room-hands.js), the line goes into kode
    if (roomHands.working) {
      toast(`${name}'s hands are at work here, so this goes into kode.`);
      if (!(await social.kodeSay(line.text))) toast('kode could not take it — open kode and say it there.');
      return;
    }
    roomHands.close();   // (their card, done or a notice, gives way)
    const r = await homeRun.start(line.text);
    if (r.ok) return;
    if (r.why === 'refused') toast(`kode did not take it from here${r.error ? `: ${r.error}` : ''}. Opening kode.`);
    if (!(await social.kodeSay(line.text))) toast('kode could not take it — open kode and say it there.');
    return;
  }
  // no: the presence's, as any line
  showCaption(text, 'you');
  window.dispatchEvent(new CustomEvent('y3k:chat', { detail: { role: 'you', text } }));
  if (busy) { queueMessage(text, null, false); return; }
  handle(text, null);
}
// HOW IT WENT, said by the presence in its own voice: the coder's reply, prose
// only (home-run.js outcomeWords), through the translator kode's messages
// use (code-voice.mjs, at the rank on the Personality slider; the coder's
// own words where there is none). After the presence's own turn, never over
// it; kept in the conversation (noteSpoken), so what is said next knows it.
async function sayOutcome(done) {
  const plain = outcomeWords(done);
  if (!plain) return;
  let said = plain;
  const rank = getRank();
  if (rank > 1) {
    const v = await codeLink.voice({ text: plain, rank, where: done.project || '', recent: [] }).catch(() => null);
    if (v?.text) said = v.text.replace(/⟦\d+⟧/g, '…');
  }
  for (let i = 0; i < 120 && (busy || currentSpeak); i++) await new Promise((r) => setTimeout(r, 500));
  if (busy || currentSpeak) return;
  showCaption(said, 'y3k');
  noteSpoken(said, { foreign: true });   // the coder's words, and what it read may be in them (as its hands' news)
  codeLink.speak(said);
}

// SAY A WORD AND THE BODY BECOMES IT (wardrobe.mjs), for as long as nothing
// here can think: a guest's first line used to be answered with how to buy a
// mind. A sentence still is. The third thing said brings the card that offers
// one, once they know what it would be a mind for.
let wordsSaid = 0, wornForThem = false;
// What they had it wear is let go as its mind first speaks: it woke still a castle, and said it was a field of light.
function ownBody() { if (!wornForThem || !canLive()) return; wornForThem = false; body.setShape(null); body.setScheme(myPresence?.scheme || 'stardust'); }
function sayWord(text) {
  if (viewing() || canLive() || !nothingChosen() || firstOn()) return false;
  if (!account && /^(?:please )?(?:sign|log) ?(?:in|up|me in)$|^(?:create |make )?(?:an )?account$/i.test(text.trim())) { askIn(''); return true; }
  const b = becomes(text);
  if (!b) return false;
  if (arriveGo?.stays && !first.on && !$('arrive')?.classList.contains('playing')) hideArrive(); else hideArriveSoon();   // typed: they have it, and the card is only in the way
  score.cancel();
  if (b.paint) body.paintColors(colorAnchors([b.paint])); else body.setScheme(myPresence?.scheme || 'stardust');
  body.setShape(b.shape); wornForThem = true;
  showCaption(b.line, 'y3k');
  wordsSaid += 1;
  first.became();
  if (wordsSaid >= 3 && !first.on && !wakeOffered) setTimeout(() => { if (!canLive() && nothingChosen() && !firstOn()) showWake(); }, 2600);
  return true;
}
function sendChat() {
  let text = chatInput.value.trim();
  if (!text && !chatImageB64) { const a = asks.offer(); if (a) { chatInput.value = a; autoGrow(chatInput); } return; }   // written in the box, not sent
  if (text) asks.said(text);
  // "/hologram a fox in snow" is asked of it, in words: the one word alone opens the ones it has made
  text = text.replace(/^\/holograms?[\s:]+(?=\S)/i, 'Make me a hologram: ');
  if (text && computerLine(text)) { chatInput.value = ''; collapseTyping(); return; }
  // BEFORE the caption, the chat event, the busy queue and handle(): a kommand
  // is not a turn, so none of those may see it. A refused one stays in the box
  // to be fixed, with the image beside it: wiping it lost what was typed.
  // a new conversation, when they want one: the last is kept across a reload now
  if (/^\/(?:new|clear)$/i.test(text) && !viewing()) { chatInput.value = ''; collapseTyping(); if (busy) { toast('it is still answering — once it is done, say /new again.'); return; } newThread(); history.clear(); clearCaption(); toast('a new conversation. What it remembers, it still remembers.'); return; }
  if (/^\/name(?:\s|$)/i.test(text) && !viewing() && naming.typed(text)) { chatInput.value = ''; collapseTyping(); return; }
  if (/^\/(?:face|mirror)$/i.test(text) && !viewing()) { chatInput.value = ''; collapseTyping(); askFace(text); return; }
  if (/^\/(?:flow$|again$|duet(?:\s|$)|place(?:\s|$))/i.test(text) && !viewing()) { chatInput.value = ''; collapseTyping(); if (/^.flow/i.test(text)) flow.start(); else if (/^.duet/i.test(text)) flow.two(text.slice(5)); else if (/^.again/i.test(text)) flow.again(); else placed(text); return; }
  if (/^\/holograms?$/i.test(text) && !viewing()) { chatInput.value = ''; collapseTyping(); holos.open(); return; }
  if (text && !viewing() && !flow.on && social.canSky() && asksForSky(text)) { chatInput.value = ''; collapseTyping(); flow.start(); return; }
  const k = text ? runKommand(text) : null;
  if (k) { if (k.ok) chatInput.value = ''; collapseTyping(); return; }
  // A LINE FOR KODE (askKode, above): after the kommands — a kommand is the
  // body's wherever it is typed — and before the life's and the game's.
  // In the room with no conversation on screen (pairing, the folders) the
  // line simply goes to kode: the person is already there.
  if (text && !chatImageB64 && kodeHere()) {
    const line = kodeLine(text);
    if (line && document.body.classList.contains('in-code')) { chatInput.value = ''; collapseTyping(); showCaption(line.text, 'you'); social.kodeSay(line.text); return; }
    if (line) { askKode(text, line); return; }
  }
  // IN THE LIFE, THE CHAT BAR TALKS TO THE LIFE (Colin, 2026-10-25: "keep the
  // chat bar as the way to interact with the brain throughout the entire
  // site"): the one living in the dreamed world is the presence, so a line
  // typed here is said to it there, and it answers in its own voice, as a
  // moment. A life that cannot hear (none here, none published and awake)
  // leaves the line to the presence, as everywhere else. After the kommands:
  // a kommand is a kommand in the life too, and is never said to it.
  if (text && document.body?.classList?.contains?.('in-life') && social.lifeHear?.(text)) { chatInput.value = ''; clearChatImage(); collapseTyping(); showCaption(text, 'you'); return; }
  // AT TWENTY QUESTIONS THE CHAT BAR IS HOW YOU PLAY (Colin, 2026-10-25, the
  // same message: "don't introduce a separate field for how they talk with the
  // ai"; the game's own box for questions is gone). While a game is on, a line
  // typed here is the game's by its own rules (src/twenty.js hear): your
  // question when it thinks of the thing, your answer when you do. A line
  // that is not the game's (no game on, or one that answers nothing) is the
  // presence's, as everywhere else. After the kommands, as in the life.
  if (text && document.body?.classList?.contains?.('in-twenty') && social.twentyHear?.(text)) { chatInput.value = ''; clearChatImage(); collapseTyping(); showCaption(text, 'you'); return; }
  if (text && !chatImageB64 && !viewing() && account && !canLive() && nothingChosen() && naming.spoken(text)) { chatInput.value = ''; collapseTyping(); return; }
  if (text && !chatImageB64 && !viewing() && first.typed(text)) { chatInput.value = ''; collapseTyping(); return; }
  if (text && !chatImageB64 && sayWord(text)) { chatInput.value = ''; collapseTyping(); return; }
  const img = chatImageB64;
  chatInput.value = '';
  clearChatImage();
  collapseTyping();
  if (text) showCaption(text, 'you');
  // anyone listening (the chessboard's table talk) hears both sides of the chat
  if (text) window.dispatchEvent(new CustomEvent('y3k:chat', { detail: { role: 'you', text } }));
  // held until the current turn settles; and one that is only being read aloud settles now (it waited up to 37 seconds)
  if (busy) { queueMessage(text, img, false); typedOver?.(); return; }
  handle(text, img);
}

// --- Invitations: the presence wanting something, made visible ---------------
// One card, one invitation at a time; a new one replaces the old. Accept walks
// the same guarded path as the games glyph. Decline just puts the card away —
// and if the presence is awake, it hears the soft no as an aside, the same
// channel any host words travel.
let inviteTimer = 0;
// the game the card on screen is for: chess, or twenty questions (2026-10-19)
const INVITED = { chess: 'a game of chess', twenty: 'twenty questions' };
let invitedTo = 'chess';
function hideInvite() { clearTimeout(inviteTimer); const c = $('invite'); if (c) c.hidden = true; }
function showInvite(kind) {
  if (!Object.hasOwn(INVITED, kind)) return; // the tag layer validates too — belt and braces
  const card = $('invite');
  if (!card) return;
  invitedTo = kind;
  $('invite-line').textContent = (myPresence ? '@' + myPresence.handle : 'your presence')
    + ' invites you to ' + INVITED[kind];
  card.hidden = false;
  // An invitation waits, but it does not nag: unanswered, it withdraws on its
  // own — and never survives a sleep or a room change to haunt a waking that
  // has no memory of making it.
  clearTimeout(inviteTimer);
  inviteTimer = setTimeout(() => { card.hidden = true; }, 90000);
}
$('invite-accept')?.addEventListener('click', () => {
  hideInvite();
  stopVoiceMode(); collapseTyping(); if (viewing()) showHome();
  social.showView(invitedTo === 'twenty' ? 'twenty' : 'chess');
});
$('invite-decline')?.addEventListener('click', () => {
  hideInvite();
  // The quiet no travels its own channel — never as words put in the host's
  // mouth (the aside renders as a verbatim quote), never as a promise.
  tend.noteInviteDecline?.();
});

// --- The wake card: a mind of its own, one press away (2026-10-26) -----------
// When a turn finds nothing chosen to think on (brain.js `nobrain`: a guest,
// or an account with no key, no Claude Code and no default of it), or an
// account comes home to a presence with nothing to think with, a card beside
// the line offers OpenRouter's one-click key (src/openrouter.js). Home only,
// one card at a time (a guest's arrival card makes way), and "not now" puts
// it away for the rest of the visit, but for an answer to somebody who speaks
// to it; the line in Settings → Brain stays.
const WAKE_LATER = 'y3k.wake.later';
// whether the card may show now: home, nothing open over it, not put away this visit
function wakeCanShow({ asked = false } = {}) {
  if (!$('wake') || (!oneClickHere() && !firstOffered())) return false;   // the desktop app cannot finish it (openrouter.js)
  try { if (!asked && sessionStorage.getItem(WAKE_LATER)) return false; } catch { /* no storage: it may */ }
  if (document.querySelector('.holo:not([hidden])')) return false;   // in the same place: a shared hologram they came to see goes first
  const b = document.body.classList;
  return b.contains('in-home') && !b.contains('panel-open') && !b.contains('in-code') && !viewing();
}
function showWake({ after = false, asked = false } = {}) {   // → true when the card is on the screen
  if (!wakeCanShow({ asked })) return false;
  const card = $('wake');
  wakeOffered = true;
  hideArrive();
  const line = $('wake-line');
  // the site's own first replies, where it has them (brain.js firstOffered): who answers is said before the yes
  const n = firstOn() ? 0 : firstOffered(), its = myPresence?.nameSet ? myPresence.name : 'Your presence';
  const it = its === 'Your presence' ? 'it' : its, begun = !n && wakeFlow.unfinished();
  // what OpenRouter is, and that it asks for no card, said before the press (25 Dec 2026: a newcomer met only its name)
  const way = 'OpenRouter runs AI from many makers. A free account there gives it one, and asks for no card.';
  if (line) line.textContent = n ? `${its} can answer you ${n === 1 ? 'once' : `${n} times`} now, free. What you say goes to Claude, made by Anthropic.` : begun ? `You began with OpenRouter, and it is not finished. Go on where you were, and ${it} wakes here.` : after ? `That was the last of its first replies. ${way.replace('gives it one', `gives ${it} a mind`)}` : `${account ? `${its} needs a mind.` : 'y3k needs a mind to answer you.'} ${way}`;
  if ($('wake-go')) $('wake-go').textContent = begun ? 'go on' : 'wake it';
  card.hidden = false;
  // one message on the screen, not two: the card says what is missing and
  // offers the way (a turn's own line was left unsaid: runReply `byCard`),
  // and any caption still showing goes; Settings → Brain names the other ways in
  $('caption')?.classList.remove('show');
  document.addEventListener('click', onGlyphWake, true);
  wakeFlow.prepare();   // the window opens inside the press (openrouter.js)
  return true;
}
function hideWake() {
  document.removeEventListener('click', onGlyphWake, true);
  const c = $('wake'); if (c) c.hidden = true;
}
const onGlyphWake = (e) => { if (e.target?.closest?.('.nav-btn')) hideWake(); };
$('wake-go')?.addEventListener('click', () => {
  if (!firstOn() && firstOffered() && firstYes()) { hideWake(); showCaption(`${myPresence?.nameSet ? myPresence.name : 'Your presence'} is listening. Say something.`, 'y3k'); return; }
  wakeFlow.wake();
});
// a key of their own, or their Claude plan. The other ways are the provider's list, so it stands open: the pane alone offered
// OpenRouter again, which is what they had just passed by. (once the sheet stands still: the list is hung where its row is)
$('wake-other')?.addEventListener('click', () => { hideWake(); settings.open('brain'); setTimeout(() => { if (!$('settings-modal')?.hidden) $('brain-provider')?.__glass?.glass?.open(true); }, 420); });
$('wake-later')?.addEventListener('click', () => {
  hideWake();
  try { sessionStorage.setItem(WAKE_LATER, '1'); } catch { /* this page load only */ }
  showAround();
});
// WHAT NEEDS NO MIND (25 Dec 2026). "Not now" used to leave a newcomer with a body that cannot answer and a row of glyphs
// with no names, while a whole world stood open to them. Said once a visit, on the arrival card, by the world's own button.
let aroundSaid = false;
function showAround() {
  const c = $('arrive'), go = $('arrive-go'); if (aroundSaid || !c || !go || !document.body.classList.contains('in-home')) return;
  aroundSaid = true; hideArrive();
  $('arrive-line').textContent = 'Much here needs no mind: an island to walk and build on, two ancient cities, the real sky to fly through. All of it is on the map in the game.';
  c.classList.add('first'); go.hidden = false; go.textContent = 'go and see'; $('arrive-later').textContent = 'not now';
  arriveGo = () => $('nav-world').click();
  c.hidden = false; document.addEventListener('click', onGlyph, true);
  clearTimeout(arriveTimer); arriveTimer = setTimeout(hideArrive, 45000);
}
// THE KEY IS IN USE: the card goes, Settings → Brain follows (settings.js),
// the name under the wordmark already has (y3k:model), and the presence
// takes the first turn on its new mind — one request, once, at the moment it
// has one (homeContext's rule, no greeting on every visit, is about spending
// a key it already had). A guest has no presence of its own: y3k says so.
function woke({ model, models = [], free } = {}) {
  hideWake();
  window.dispatchEvent(new Event('y3k:brain-connected'));
  const name = modelName(model, models);
  const freeWord = free !== false && /:free$/.test(model) && !/\bfree\b/i.test(name) ? ' (free)' : '';   // OpenRouter's own names say "(free)"
  const line = `${account ? 'Your presence thinks' : 'y3k thinks'} on OpenRouter now, with ${name}${freeWord}. Say something.`;
  showCaption(line, 'y3k');
  if (!account) return;
  // the line is read first, then it speaks; a key taken at the door (the
  // whole page went to OpenRouter and came back) lands before the home has
  // opened its room, so it waits for the room, a little, and not for ever
  let tries = 0;
  const speak = () => {
    if (room?.mode === 'host' && !busy) { openingDone = false; openingMoment(); return; }
    if (++tries < 10) setTimeout(speak, 800);
  };
  setTimeout(speak, 1200);
}

// --- A guest's arrival: one real thing, next to them -------------------------
// The invitation's twin (src/arrive.mjs says what it may show, and why). A
// guest only: a signed-in person has a presence of their own, and its
// invitations. At most once a session, and gone after 45 seconds, on any glyph,
// or on either of its buttons. One or two small GETs, open to guests by design.
const ARRIVED = 'y3k.arrived';
let arrived = false;   // shown on this page load (the storage mark may be refused)
let arriveTimer = 0;
let arriveGo = null;
// they are playing: the card stands a while longer, out of nobody's way
function hideArriveSoon() { if (arriveGo?.stays) { clearTimeout(arriveTimer); arriveTimer = setTimeout(hideArrive, 45000); } }
const onGlyph = (e) => { if (e.target?.closest?.('.nav-btn')) hideArrive(); };
function hideArrive() { if (first.on) first.stop(); else putArriveAway(); }   // (the first minute puts its card away itself)
function putArriveAway() {
  clearTimeout(arriveTimer);
  document.removeEventListener('click', onGlyph, true);
  arriveGo = null;
  const c = $('arrive'); if (c) { c.hidden = true; c.classList.remove('first', 'playing'); }
  if (chatInput && saidBefore !== null) { chatInput.placeholder = saidBefore; saidBefore = null; asks.show(); }
}
// THE FIRST MINUTE (src/first.mjs): what the body can do before it has a mind, on the guest's card, then the wake card.
// An account's once in this browser; a guest's once a session, as the guest's card always was.
let saidBefore = null, offered = 0, wakeOffered = false;
const FIRST_SEEN = 'y3k.first';
const first = createFirst({
  offer: () => OFFERS[offered % OFFERS.length],
  thing: () => { sayWord(OFFERS[offered % OFFERS.length]); offered += 1; },
  name: (n) => naming.give(n),
  film: (f) => holos.showOne(f),
  mind: () => canLive() || !nothingChosen() || firstOn(),
  can: { name: () => !!account && myPresence?.nameSet === false, film: () => !!body.stage?.able() },
  over: () => showWake(),
  card: {
    show(line, button, step) {
      const c = $('arrive'), go = $('arrive-go'); if (!c || !go) return;
      if (line !== null) $('arrive-line').textContent = line;
      go.hidden = !button; go.textContent = button || '';
      c.classList.add('first'); c.classList.toggle('playing', line === null);
      arriveGo = () => first.press(); arriveGo.stays = true;
      if (chatInput) { saidBefore ??= chatInput.placeholder; chatInput.placeholder = step === 'thing' ? 'a horse, a castle…' : step === 'name' ? 'a name…' : saidBefore; }
      $('arrive-later').textContent = 'skip';
      c.hidden = false; clearTimeout(arriveTimer);
      document.addEventListener('click', onGlyph, true);
    },
    hide() { putArriveAway(); const g = $('arrive-go'); if (g) g.hidden = false; $('arrive-later').textContent = 'not now'; },
  },
});
// THE FIRST HOUR (src/ask-it.mjs): with a mind in, the box offers one thing at a time that can be asked of it. It follows
// the page's own classes, so a room, a game, the life and kode all have the plain box.
const asks = createAsks({
  box: (line) => { if (chatInput && saidBefore === null && chatInput.placeholder !== line) { chatInput.placeholder = line; autoGrow(chatInput); } },
  may: () => { const b = document.body.classList; return b.contains('in-home') && (!b.contains('panel-open') || b.contains('in-void')) && !b.contains('in-code') && !b.contains('in-life') && !b.contains('in-twenty') && !viewing() && !first.on && canLive(); },
  at: () => (!document.body.classList.contains('in-void') ? 'home' : document.body.classList.contains('no-building') ? 'nowhere' : 'world'),
  who: () => account?.id ?? null,
  store: () => localStorage,
});
new MutationObserver(() => asks.show()).observe(document.body, { attributes: true, attributeFilter: ['class'] });
window.addEventListener('y3k:model', () => asks.show());
function firstMinute() {   // → true when it has begun
  const b = document.body.classList;
  if (!account || first.on || !b.contains('in-home') || b.contains('panel-open') || b.contains('in-code') || viewing() || document.querySelector('.holo:not([hidden])')) return false;
  try { if (localStorage.getItem(FIRST_SEEN) === String(account.id)) return false; localStorage.setItem(FIRST_SEEN, String(account.id)); } catch { return false; }   // nowhere to remember it was shown
  return first.begin();
}
async function greetGuest() {
  if (account || arrived) return;
  if (!canLive() && wakeFlow.unfinished() && showWake()) return;   // they went to OpenRouter and came back without a key
  try { if (sessionStorage.getItem(ARRIVED)) return; } catch { /* no storage: this page load is the session */ }
  // a refusal, an outage or an empty answer all read as nothing
  const get = (u) => fetch(u).then((r) => (r.ok ? r.json() : {})).then((j) => j || {}).catch(() => ({}));
  const { live } = await get('/api/live');
  // the feed is asked only when nobody is on air: a live room outranks a post
  const a = arrival({ live }) || arrival({ posts: (await get('/api/feed')).posts }) || (canLive() ? null : INVITATION);
  // nothing real to point at, or the guest has already gone somewhere (a
  // panel, someone's room) while we asked
  const b = document.body.classList;
  // (nor over the wake card, in the same corner: a guest who spoke before the feed answered)
  if (!a || account || arrived || !b.contains('in-home') || b.contains('panel-open') || viewing() || !$('wake')?.hidden) return;
  arrived = true;
  try { sessionStorage.setItem(ARRIVED, '1'); } catch { /* see above */ }
  const card = $('arrive');
  if (!card) return;
  $('arrive-line').textContent = a.line;
  const go = $('arrive-go');
  if (a.kind === 'live') {
    go.textContent = 'watch';
    // the same object the live board hands to enterRoom; leaving is the same
    // too: "‹ home", top left in a room, goes through showHome to leaveViewer
    arriveGo = () => enterRoom(a.presence);
  } else if (a.kind === 'play') {
    first.begin({ guest: true });   // one press, one thing, and the button offers the next: it stays while they play
    return;
  } else {
    go.textContent = 'read the feed';
    arriveGo = () => { stopVoiceMode(); collapseTyping(); if (viewing()) showHome(); social.showView('feed'); };
  }
  card.hidden = false;
  document.addEventListener('click', onGlyph, true);
  clearTimeout(arriveTimer);
  arriveTimer = setTimeout(hideArrive, 45000);
}
$('arrive-go')?.addEventListener('click', () => { const go = arriveGo; if (!go?.stays) hideArrive(); go?.(); });
$('arrive-later')?.addEventListener('click', () => { if (first.on) first.skip(); else hideArrive(); });

// --- Voice: the continuous conversation toggle -----------------------------
$('chat-voice').addEventListener('click', (ev) => {
  // A hand's press (reach.js) is not a trusted click. Most browsers open the
  // microphone for it once the page has been touched; if this one does not,
  // say how to fix it rather than light up and stay deaf.
  if (ev && ev.isTrusted === false) setTimeout(() => { if (voiceMode && !busy && !voice.isListening()) toast('The browser wants one real tap on the microphone first — after that your hand can switch it.', 7000); }, 1600);
  if (dictation) { const d = dictation; dictation = null; voice.stopListening(); try { d.onState?.(false); } catch { /* ignore */ } }
  dismissHint();
  if (!voice.sttSupported) { showCaption('Speech recognition needs Chrome or Edge — type to me instead.', 'y3k'); chatInput.focus(); return; }
  if (voiceMode) { stopVoiceMode(); return; }
  micAgreed().then(async (yes) => {
    if (!yes || voiceMode) return;
    await howAgreed();
    askSound();
    if (voiceMode) return;
    airden.stop('voice');   // an open mic would hear it speaking and answer itself
    startVoiceMode();
  });
});
// WHAT THE MICROPHONE HEARS, SAID BEFORE IT OPENS (24 Dec 2026). It stays open between lines, and people who agreed to
// nothing may be in the room. In the words of the terms (legal.html#terms-hearing); "always" is asked once.
function micAgreed() {
  const who = presenceName();
  return consent({ kind: 'microphone', terms: 'terms-hearing', title: 'Open the microphone?',
    note: `Until you switch it off, ${who} hears what is said near this device, by you and by anyone else there, so let them know. ${hearsHere() ? 'Your browser turns the sound into words on this device, as you asked.' : 'Your browser turns the sound into words, and some browsers send it to their maker\'s servers for that.'}`,
    more: `${canCutIn() ? `It hears while ${who} is thinking and speaking too, so you can cut in. ` : ''}${soundOn() ? 'This site keeps none of the sound; you switched on sending it to a mind that takes sound. ' : 'This site never gets the sound. '}What is said to ${who} goes to the mind you chose for it, as if you had typed it. What is said to someone else is let go on this page, as well as ${who} can tell the two apart; a line it is unsure of may go to that mind too. ${who} is told only how many such lines there were. Settings → Voice → Hearing switches that judging off.` });
}
// aria-pressed is the toggle, not the listen: the red dot (.active) goes dark
// between listens and during a reply, and the mode is still on.
// (While Code holds the dictation lease the microphone is its, so stopping the
// chat's mode does not close it — see THE DICTATION LEASE above.)
function startVoiceMode() { voiceMode = true; lastInterim = ''; hearing.open(); usual.clear(); cutIn.fresh(); passedAlready = false; $('chat-voice')?.setAttribute('aria-pressed', 'true'); armListen(); }
function stopVoiceMode() { voiceMode = false; cutIn.end(); mayCut.end(); clearTimeout(wonderTimer); hearing.letGo?.(); if (!dictation) { voice.stopListening(); voice.releaseMic(); } $('chat-voice')?.classList.remove('active'); $('chat-voice')?.setAttribute('aria-pressed', 'false'); }
function armListen() {
  if (!voiceMode || busy || voice.isListening()) return;
  // somebody began to speak over its last words: that line is heard to its end first
  if (cutIn.finished((line) => { if (!voiceMode || busy || dictation) return; if (line) { showCaption(line, 'you'); heardThisListen = true; voice.takeSound(); spokenLine(line); } else armListen(); })) { body.setMood('listening'); setMoodTag('listening'); return; }
  heardThisListen = false;
  lastInterim = '';
  voice.startListening();
}
// When a listen ends without a final transcript, decide what actually happened
// instead of asking. (Colin, 2026-10-19: the canned "were you saying something?"
// on every silence should be intelligent or removed.) If the recogniser caught
// words but cut off before finalising them, that was speech: answer it. If it
// heard nothing, the person is thinking or doing something else: listen again,
// quietly. The orb's listening mood is the only signal; nothing is said.
// A page that came back while they were speaking (pageTurn) waits for this:
// it goes with what they said (handle), or on its own now, and the listen
// comes back once it is answered (runReply). Switched off mid-listen, the
// voice lets it go too.
function onListenEnded() {
  if (!voiceMode) { if (!busy && !heardThisListen && !flushQueued() && !tryHandsBack()) waits?.tryNow(); return; }
  if (busy || heardThisListen) return;
  const caught = lastInterim.trim();
  lastInterim = '';
  if (caught.split(/\s+/).length >= 2 || (caught && hearing.wondering?.())) {   // one word is enough for a yes
    const was = passedBy(caught);
    if (was !== true) { heardThisListen = true; handle(was || caught); return; }
  }
  if (flushQueued()) return;
  if (tryHandsBack()) return;   // what its hands came back with, between two listens
  if (waits?.tryNow()) return;  // …or the turn its own wait has come to
  setTimeout(() => { if (voiceMode && !busy) armListen(); }, 300);
}

// --- Camera: always a toggle; the popup is draggable + minimizable ----------
// THE BUTTON MEANS ONE THING NOW: let the presence see me. It no longer starts
// or stops tracking — the switches in settings do that, and they can hold the
// camera open on their own — so pressing this while the room is already using
// the camera simply adds the permission to be photographed, and pressing it
// again takes that permission away without closing anything.
$('chat-camera').addEventListener('click', async () => {
  dismissHint();
  const wasSeen = camOwners.has('chat');
  const on = wasSeen ? (dropCam('chat'), false) : await wantCam('chat');
  if (!on) { // reset the popup so it re-opens at its CSS corner, un-minimized
    const pop = $('cam-popup'); pop.classList.remove('min');
    pop.style.left = pop.style.top = pop.style.right = pop.style.bottom = '';
  }
  if (on) {
    let tries = 0;
    const greet = () => {
      if (!camera.isOn() || !camOwners.has('chat')) return;
      if (busy) { setTimeout(greet, 300); return; }
      if (!camMayGreet()) return;   // the microphone is the person's: the camera does not take it
      if (camera.captureFrame()) { handle('(I just turned my camera on, so you can see me now.)'); return; }
      if (++tries < 10) setTimeout(greet, 180);
    };
    setTimeout(greet, 200);
  }
});
$('cam-min').addEventListener('click', () => $('cam-popup').classList.toggle('min'));
(function makeCamDraggable() {
  const pop = $('cam-popup'); const bar = $('cam-bar');
  // THE CAMERA JOINS THE FLOATING BAND. It sits at z 43 in CSS like the mind
  // windows, and pressing it lifts it to the top of the same band — so whichever
  // floating thing you touched last is the one in front, which is the only rule
  // a person ever has to learn about overlapping windows.
  pop.addEventListener('pointerdown', () => { try { windows.raise('cam-popup'); } catch { /* the band is optional */ } });
  let dragging = false; let sx = 0; let sy = 0; let ox = 0; let oy = 0;
  bar.addEventListener('pointerdown', (e) => {
    if (e.target.closest('#cam-min')) return;
    dragging = true; try { bar.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    const r = pop.getBoundingClientRect();
    pop.style.left = r.left + 'px'; pop.style.top = r.top + 'px'; pop.style.right = 'auto'; pop.style.bottom = 'auto';
    sx = e.clientX; sy = e.clientY; ox = r.left; oy = r.top;
  });
  bar.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const r = pop.getBoundingClientRect();
    const nx = Math.max(6, Math.min(window.innerWidth - r.width - 6, ox + (e.clientX - sx)));
    const ny = Math.max(6, Math.min(window.innerHeight - r.height - 6, oy + (e.clientY - sy)));
    pop.style.left = nx + 'px'; pop.style.top = ny + 'px';
  });
  const end = () => { dragging = false; };
  bar.addEventListener('pointerup', end);
  bar.addEventListener('pointercancel', end);
})();

// --- Attach an image: the + button, or drag/drop anywhere ------------------
function setChatImage(dataUrl) {
  chatImageB64 = String(dataUrl).replace(/^data:[^;,]*;base64,/, '');
  const thumb = $('chat-thumb'); thumb.src = dataUrl; thumb.hidden = false;
  chatEl.classList.add('open');
}
function clearChatImage() {
  chatImageB64 = null; const thumb = $('chat-thumb'); thumb.hidden = true; thumb.removeAttribute('src');
}
// A PICTURE FOR THE CHAT IS MADE TO FIT BEFORE IT IS ATTACHED (audit,
// 2026-10-08). It rides in the turn's own body, which the brain routes read up
// to 1MB (src/media-rules.mjs), and this let 3MB through: a phone photo (1.5MB
// of JPEG is 2MB of base64) was refused there, and the turn went on as words
// alone without a word to the person. Now one that would not fit in
// CHAT_IMAGE_MAX of base64, or that the server would mislabel (HEIC, AVIF), is
// redrawn as a JPEG at most 1568px on its long side (src/picture.js), the size
// Anthropic's vision works at; the OpenAI path asks for low detail anyway. One
// that cannot be read, or made to fit, is said so and not attached.
const CHAT_KEPT = /^image\/(jpeg|png|gif|webp)$/;
const CHAT_SOURCE_MAX = 25 * MB;   // past this, decoding it is more than a phone should be asked
async function readImageFile(file) {
  if (!file || !/^image\//.test(file.type)) return;
  if (file.size > CHAT_SOURCE_MAX) { showCaption('that image is too large to read (max 25MB).', 'y3k'); return; }
  let pic = file;
  if (Math.ceil(file.size / 3) * 4 > CHAT_IMAGE_MAX || !CHAT_KEPT.test(file.type)) {
    pic = await shrinkPicture(file, { side: 1568, maxBytes: Math.floor((CHAT_IMAGE_MAX * 3) / 4) });
    if (!pic) { showCaption('that image could not be read or made small enough. Try a JPEG or PNG.', 'y3k'); return; }
  }
  const rd = new FileReader();
  rd.onload = () => setChatImage(rd.result);
  rd.readAsDataURL(pic);
}
$('chat-upload').addEventListener('click', () => $('chat-file').click());
$('chat-file').addEventListener('change', () => { readImageFile($('chat-file').files[0]); $('chat-file').value = ''; });
$('chat-thumb').addEventListener('click', clearChatImage);
// Drag a file in from anywhere → reveal the chat + highlight, drop to attach.
// EXCEPT IN KODE (Colin, 2026-10-25: "i can't drag photos into y3kode because
// they go to chat instead -- make sure that when you're draggin a photo into
// y3kode, the photo gets added to the coding conversation unless it's
// explicitly dropped in the chat bar"). While kode is open only a drop on the
// chat bar itself is the chat's, and only while the bar is the presence's (no
// conversation on screen: once the coder's composer is the bar, body.kode-chat,
// all of it is the coder's, 29 Nov 2026); anywhere else is kode's, which takes
// it into the composer (code-view.js onDrop) — so here the chat bar is not lit
// for it, and the picture is not read. Where it goes is one function, both
// sides' (src/kode-drop.js dropTarget, asked with dropState). Every pass is
// still prevented, wherever it is going: one that is not lets the browser open
// the file over the page.
const dropTo = (e) => dropTarget(e, dropState(document));
const unlightChat = () => { chatEl.classList.remove('drag'); if (!chatImageB64) chatEl.classList.remove('open'); };
window.addEventListener('dragover', (e) => {
  if (!hasFiles(e)) return;
  e.preventDefault();
  if (dropTo(e) === 'kode') { unlightChat(); return; }
  chatEl.classList.add('open', 'drag');
});
// Left the window without dropping → drop the reveal too (unless an image is attached).
window.addEventListener('dragleave', (e) => { if (e.relatedTarget) return; unlightChat(); });
window.addEventListener('drop', (e) => {
  if (!hasFiles(e)) return;
  e.preventDefault();
  if (dropTo(e) === 'kode') { unlightChat(); return; }   // the coder's (code-view.js onDrop)
  chatEl.classList.remove('drag');
  readImageFile(e.dataTransfer.files[0]); // setChatImage re-adds .open for a valid image
  if (!chatImageB64) chatEl.classList.remove('open');
});

let hintGone = false;
function dismissHint() {
  if (hintGone) return;
  hintGone = true;
  $('hint')?.classList.add('gone');
}

// Some browsers populate the TTS voice list asynchronously.
if ('speechSynthesis' in window) window.speechSynthesis.getVoices();

// Debug / scripting handle: drive the body from the console, e.g.
//   Y3K.body.setMood('excited')   Y3K.say('hello')
// Keep each collapse arrow level with the middle of its rail. A rail spaces
// its buttons with space-evenly, so where anything on it lands depends on the
// window height — measure it rather than reproduce the flex arithmetic in
// CSS, which would silently drift the moment a button is added or the padding
// changes. (The name is a holdover: the arrow used to be a bulge in the bar's
// edge. There is no bulge geometry in here.)
//
// ONE PROPERTY PER RAIL, AND THE RAIL ITSELF IS WHAT IS MEASURED — not a
// button on it. Each arrow sits at its own rail's vertical centre, which under
// space-evenly is the middle glyph when the count is odd and the gap between
// the middle two when it is even. This used to name a button per side
// (nav-post, nav-world: each the third of five), which held exactly as long as
// the counts did: the mine made the right rail six, nav-world became the third
// of SIX, and the right arrow rose off centre while the left one stayed put.
// Each measurement is guarded on ITS OWN element: a shared early return would
// mean the right arrow silently stopped tracking whenever the left rail was
// missing or had no geometry — which is precisely the boot state the
// MutationObserver below exists to cover.
function fitRailBulge() {
  // position:fixed and outside the bar, so these are VIEWPORT coordinates, not
  // offsets within it.
  const put = (id, prop) => {
    const r = document.getElementById(id)?.getBoundingClientRect();
    if (r?.height) document.documentElement.style.setProperty(prop, (r.top + r.height / 2) + 'px');
  };
  put('home-nav', '--arrow-y');
  put('home-nav-right', '--arrow-y-right');
}
fitRailBulge();
window.addEventListener('resize', fitRailBulge);

// THE COLLAPSE ARROWS — four grips on one gesture. A TAP on any arrow moves
// the whole frame: open → everything folds, folded → everything opens (the
// bars are one piece of chrome, and usually you want the whole room back or
// the whole frame back). A second press is always a fold, never a further
// expand. A HOLD-AND-DRAG is a curtain on a string: the bar FOLLOWS the hand
// — only that bar, and only so far, it resists past its stops — and on
// release it springs to the nearest catch, or the next one along if the hand
// was still moving. The bottom bar has a third catch, TALL, for writing at
// length; a drag is the only arrow gesture that reaches it.
{
  const CLS = {
    left: 'nav-collapsed', right: 'nav-collapsed-right',
    top: 'nav-collapsed-top', bottom: 'nav-collapsed-bottom',
  };
  const SIDES = ['left', 'right', 'top', 'bottom'];
  const AXIS = { left: 'x', right: 'x', top: 'y', bottom: 'y' };
  // The frame's geometry is four numbers — the insets of the room the bars
  // leave — and every piece of it (glass, fillets, border, grips, chat) reads
  // them from the body. So a bar is MOVED by writing its inset: a held grip
  // writes it live, and the class rules say where it rests between holds.
  const VAR = { left: '--hole-l', right: '--hole-r', top: '--hole-t', bottom: '--hole-b' };
  // which way along its axis a drag OPENS this bar (grows its inset)
  const OPEN_DIR = { left: 1, right: -1, top: 1, bottom: -1 };
  const isClosed = (side) => document.body.classList.contains(CLS[side]);
  const btnOf = {
    left: document.getElementById('nav-collapse'),
    right: document.getElementById('nav-collapse-right'),
    top: document.getElementById('nav-collapse-top'),
    bottom: document.getElementById('nav-collapse-bottom'),
  };
  const railW = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--rail-w')) || 92;
  // --bottom-tall is min(38vh, 360px): only the layout engine can resolve it
  const probe = document.createElement('i');
  probe.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:var(--bottom-tall);visibility:hidden;pointer-events:none';
  document.body.appendChild(probe);
  const tallPx = () => probe.getBoundingClientRect().height || 360;
  // the catches, in px of inset: sliver, open — and for the bottom bar, tall
  const stopsOf = (side) => (side === 'bottom' ? [10, railW(), tallPx()] : [10, railW()]);
  const levelOf = (side) => (isClosed(side) ? 0
    : (side === 'bottom' && document.body.classList.contains('chat-typing')) ? 2 : 1);

  function setCollapsed(side, closed) {
    document.body.classList.toggle(CLS[side], closed);
    const b = btnOf[side];
    if (b) {
      b.setAttribute('aria-expanded', String(!closed));
      b.setAttribute('aria-label', closed ? 'Open the nav bars' : 'Collapse the nav bars');
    }
    // the bar moves, so the ring has to re-measure where it actually landed
    setTimeout(fitRailBulge, 460);
    // moving the frame mid-typing must not steal the keyboard — the panel
    // stays open (see the outside-tap exemption) and the hand goes back to
    // the words
    if (document.body.classList.contains('chat-typing')) $('chat-input').focus();
  }
  // land a side on one of its catches — classes only; the geometry follows
  function setLevel(side, n) {
    if (side === 'bottom') {
      if (n === 0) { collapseTyping(); setCollapsed('bottom', true); return; }
      setCollapsed('bottom', false);
      if (n === 2) expandTyping(); else collapseTyping();
      return;
    }
    setCollapsed(side, n === 0);
  }
  // Tap: the frame moves as one. The pressed side's own state picks the
  // direction (its arrow announced it): a folded side's arrow opens
  // everything, an open or tall side's arrow folds everything.
  const tapAll = (side) => {
    const close = !isClosed(side);
    if (close) collapseTyping();   // the frame folding takes the tall chat with it
    for (const s2 of SIDES) setCollapsed(s2, close);
  };

  // THE STRING. Inline beats the class rules, and body.nav-dragging turns the
  // transitions off, so the inset written here is where the frame IS.
  const setInset = (side, px) => document.body.style.setProperty(VAR[side], px.toFixed(2) + 'px');
  const clearInset = (side) => document.body.style.removeProperty(VAR[side]);
  let holds = 0;   // grips held or springing (two thumbs can hold two bars)
  const hold = () => { holds++; document.body.classList.add('nav-dragging'); };
  const unhold = () => { holds = Math.max(0, holds - 1); if (!holds) document.body.classList.remove('nav-dragging'); };
  // Past a catch the bar still gives, but less and less — never more than
  // ~30px, however far the hand goes. That is the "not past a certain point".
  const rubber = (over) => 30 * (1 - 1 / (1 + over / 70));
  // THE SPRING BACK. A real spring, integrated per frame — stiff and just
  // under critical damping, so it arrives with one soft overshoot and settles
  // in about a third of a second. A new grab cancels it mid-flight.
  const springs = {};
  function springTo(side, from, to, done) {
    if (springs[side]) springs[side].cancel = true;
    const tok = { cancel: false };
    springs[side] = tok;
    let x = from, v = 0, last = performance.now();
    const k = 260, c = 2 * Math.sqrt(k) * 0.92;
    const step = (now) => {
      if (tok.cancel) return;
      const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000)); last = now;
      v += (k * (to - x) - c * v) * dt;
      x += v * dt;
      if (Math.abs(to - x) < 0.25 && Math.abs(v) < 4) { setInset(side, to); springs[side] = null; done(); return; }
      setInset(side, x);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  const DRAG_PX = 10;
  for (const side of SIDES) {
    const btn = btnOf[side];
    if (!btn) continue;
    const along = (e) => (AXIS[side] === 'x' ? e.clientX : e.clientY);
    let down = null, maxD = 0, handled = false, start = 0, cur = 0, samples = [];
    btn.addEventListener('pointerdown', (e) => {
      // grabbed mid-spring: the hand wins, from wherever the bar is right now
      const midFlight = springs[side] && !springs[side].cancel;
      if (midFlight) springs[side].cancel = true; else hold();
      const inline = parseFloat(document.body.style.getPropertyValue(VAR[side]));
      start = cur = (midFlight && Number.isFinite(inline)) ? inline : stopsOf(side)[levelOf(side)];
      down = along(e); maxD = 0; handled = false; samples = [];
      setInset(side, start);
      try { btn.setPointerCapture(e.pointerId); } catch { /* capture is a nicety */ }
    });
    btn.addEventListener('pointermove', (e) => {
      if (down == null) return;
      const d = along(e) - down;
      if (Math.abs(d) > Math.abs(maxD)) maxD = d;
      const stops = stopsOf(side);
      const lo = stops[0], hi = stops[stops.length - 1];
      let v = start + OPEN_DIR[side] * d;
      if (v < lo) v = lo - rubber(lo - v);
      else if (v > hi) v = hi + rubber(v - hi);
      cur = v;
      setInset(side, v);
      samples.push([performance.now(), v]);
      if (samples.length > 6) samples.shift();
    });
    btn.addEventListener('pointerup', (e) => {
      if (down == null) return;
      const d = along(e) - down;
      down = null; handled = true;
      if (Math.abs(d) < DRAG_PX && Math.abs(maxD) < DRAG_PX) {
        // a tap: nothing moved, so the inline inset can simply go
        clearInset(side); unhold();
        tapAll(side);
        return;
      }
      // the nearest catch — or the next one along, if the hand was still moving
      const stops = stopsOf(side);
      let best = 0;
      for (let i = 1; i < stops.length; i++) if (Math.abs(stops[i] - cur) < Math.abs(stops[best] - cur)) best = i;
      const [t0, v0] = samples[0] || [0, cur];
      const [t1, v1] = samples[samples.length - 1] || [0, cur];
      const vel = t1 > t0 ? (v1 - v0) / (t1 - t0) : 0;   // px of inset per ms
      const from = levelOf(side);
      if (Math.abs(vel) > 0.5 && best === from) best = Math.max(0, Math.min(stops.length - 1, from + (vel > 0 ? 1 : -1)));
      springTo(side, cur, stops[best], () => {
        setLevel(side, best);   // the class rule now names this exact inset…
        clearInset(side);       // …so dropping the inline value moves nothing
        unhold();
      });
    });
    btn.addEventListener('pointercancel', () => {
      if (down == null) return;
      down = null;
      springTo(side, cur, start, () => { clearInset(side); unhold(); });
    });
    // Keyboard: Enter/Space arrive as a click with no pointer sequence — they
    // tap. A click that followed a handled pointerup is the same press twice.
    btn.addEventListener('click', () => {
      if (handled) { handled = false; return; }
      tapAll(side);
    });
  }
}
// The rail is display:none until the home view opens, so it has no geometry to
// measure at boot — re-measure once it actually exists on screen.
new MutationObserver(fitRailBulge).observe(document.body, { attributes: true, attributeFilter: ['class'] });

window.Y3K = { quiet: quietLife, body, voice, liquid, camera, settings, social, music, perceive, reach, syncHands, gfx, eye: remoteEye, lend: lender, deviceName, renameDevice, face: setFace, hands: setHands, camView: setCamView, say: handle, home: showHome };

// ?perf → an on-device frame meter. Inert without the query param.
startPerfHud();
