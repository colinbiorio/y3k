// ============================================================================
// own-brain.js — YOUR PRESENCE, THINKING ON YOUR OWN SIGN-IN: the page's half.
// The site hands a turn of your presence to this page (own-relay.mjs), this
// page hands it to y3kode on your computer (y3k-code/brain.mjs, the
// 'brain.complete' command), and y3kode runs the coding client you signed in
// to, once, with no tools. The words come back the same way. Nothing here sees
// a credential: the client finds its own sign-in, and the pairing token is the
// one y3kode already gave this browser.
//
// FOR EVERY SIGNED-IN ACCOUNT, the founder's like anyone's (Colin, 2026-10-12).
// The site hands each person's turns only to their own page, so a guest has
// none to offer: the relay needs an account. The only limit on a turn is the
// person's own plan, and the site has no key of its own to fall back on
// (2026-10-12): without this or a key of their own, nothing thinks.
// Settings → Brain → Provider chooses it, and an explicit choice there always
// stands, on every device of the account: each turn says when this page chose
// otherwise (ownDeclined), so another page of theirs offering Claude Code does
// not take it. With no choice made and no key of their own saved, an account
// thinks on Claude Code once y3kode on this computer answers and can think
// (Colin, 2026-10-07: "i'm signed in with y3kode but it still says sign in" —
// it used to wait behind a checkbox), and has nothing thinking otherwise — but
// only on a y3kode that account made its own here (mayDefault). The page only
// offers to think once y3kode answers and can, so the orb never claims a brain
// that is not there.
// ============================================================================

import { savedPairing } from './code/transport.js';
import { LOGIN, loginCommand } from './code/sign-in.js';
import { PROVIDER_NAMES } from './models.js';

const KEY = 'y3k.ownBrain';                // localStorage: { provider } — 'claude', or 'none' when another was chosen
export const CLIENTS = [['claude', 'Claude Code']];   // the clients with a verified no-tools mode (brain.mjs THINKERS)
const PROBE_MS = 15000;
const PART_MS = 250;
// own-relay.mjs SEEN / UNSEEN, the line about a camera frame in a turn's words
const SEEN_LINE = '(A camera frame comes with this message: that is them, right now.)';
const UNSEEN_LINE = '(A camera frame came with this message, but this connection carries text only, so you cannot see it.)';
// own-relay.mjs SHOWN / UNSHOWN: the same, of a picture the person attached
const SHOWN_LINE = '(A picture comes with this message: one they chose to show you, not the camera.)';
const UNSHOWN_LINE = '(A picture came with this message, one they chose to show you, but this connection carries text only, so you cannot see it.)';                       // how often a turn's words so far are read from y3kode and passed on                    // how often a page that cannot think yet looks for y3kode again
const PICK_KEY = 'y3k.brainPick';          // the provider last chosen in Settings → Brain (settings.js PICK)
const OWNER_KEY = 'y3k.owner';             // whose this browser is now: an account's id, or 'guest' (brain.js OWNER_KEY, claimBrowser)

// What was chosen in Settings → Brain, if anything: { provider } or null.
// A NO NEEDS SOMETHING CHOSEN IN ITS PLACE (2026-10-12). 'none' was also
// written for the Site default there no longer is (a pick of 'site'), and by
// the checkbox before the list (no pick at all): both chose the site's key,
// which is gone, and a no to the account's own sign-in left behind by either
// sent own: false with every turn on that device for good. So 'none' stands
// only beside a pick of a key provider (Settings → Brain writes the two
// together); any other is no choice, and is forgotten here, so the default and
// another page's offer of the account's sign-in apply again.
export function ownChoice() {
  let c = null, pick = null;
  try { c = JSON.parse(localStorage.getItem(KEY)); pick = localStorage.getItem(PICK_KEY); } catch { return null; }
  if (!c?.provider) return null;
  if (c.provider !== 'none' || Object.hasOwn(PROVIDER_NAMES, String(pick))) return c;
  try { localStorage.removeItem(KEY); } catch { /* private window: read as no choice all the same */ }
  return null;
}
// `by`: the y3k account choosing, kept on this device as one that chose
// Claude Code here (or no longer did), for the default below.
export function setOwnChoice(c, { by = null } = {}) {
  const provider = c?.provider || 'none';
  try { localStorage.setItem(KEY, JSON.stringify({ provider })); } catch { /* private window */ }
  if (by) noteChose(String(by), CLIENTS.some(([id]) => id === provider));
}
// …and whether this page chose something other than Claude Code: another
// provider, with or without its key (a stale Site default is not one: above).
// Every turn from here then says so
// (brain.js keyFields, own: false), and the site does not take the account's
// own sign-in for it because another page of theirs offers it.
export const ownDeclined = () => { const c = ownChoice(); return !!c && !CLIENTS.some(([id]) => id === c.provider); };

// WHOSE y3kode THIS IS (2026-10-12). The pairing (y3k-code:pair) and y3kode's
// one yes to thinking for a presence belong to the computer, not to a y3k
// account, so an account signing in on someone else's browser or desktop app
// with no key would have thought on THEIR Claude plan by default. The default
// is only for an account that made the pairing in this browser (transport.js
// keeps who made it), or that chose Claude Code on this device itself. The
// desktop app's y3kode has no pairing to say whose it is, so there it takes
// that choice. Anyone may still choose Claude Code in Settings: then it is a
// choice, made at the computer, not a default.
// The accounts that chose it here: their ids only, kept past signing out (the
// choice itself is forgotten then, brain.js forgetAccount), so the default
// stays theirs when they come back, and never becomes the next account's.
const CHOSE_KEY = 'y3k.ownBrain.accounts';   // [account id]
const CHOSE_MAX = 16;                        // a shared computer's few, not a log
function chose() {
  try { const a = JSON.parse(localStorage.getItem(CHOSE_KEY)); return Array.isArray(a) ? a.filter((x) => typeof x === 'string') : []; } catch { return []; }
}
function noteChose(id, yes) {
  const rest = chose().filter((x) => x !== id);
  try { localStorage.setItem(CHOSE_KEY, JSON.stringify(yes ? [...rest, id].slice(-CHOSE_MAX) : rest)); } catch { /* private window */ }
}
export function mayDefault(id, { win = globalThis.window, pairing = savedPairing } = {}) {
  if (!id) return false;
  if (chose().includes(String(id))) return true;
  if (win?.y3kCode?.cmd) return false;   // the desktop app: whoever installed it, nobody here said
  const p = pairing();
  return !!p?.token && p.by === String(id);
}

// The choice in effect, for an account ({ id }) or a guest (null). An explicit
// one stands; with none, an account with no key of its own saved thinks on
// Claude Code (`auto`: by default, so only once y3kode here can think —
// startOwnBrain), when the y3kode here is its own to default to (mayDefault).
// A guest has no relay to offer, so none.
export function ownChoiceFor(account, hasKey, { win, pairing } = {}) {
  if (!account) return null;
  const c = ownChoice();
  if (c) return CLIENTS.some(([id]) => id === c.provider) ? c : null;
  if (hasKey || !mayDefault(account.id, { win, pairing })) return null;
  return { provider: 'claude', auto: true };
}

// A model kept by name for each client: { claude: id }, read and written whole.
const readModel = (key, provider) => {
  try { const m = JSON.parse(localStorage.getItem(key))?.[provider]; return typeof m === 'string' && m ? m : null; } catch { return null; }
};
// → whether the stored value changed
const writeModel = (key, provider, model) => {
  try {
    const all = JSON.parse(localStorage.getItem(key) || '{}') || {};
    if ((all[provider] || null) === (model || null)) return false;
    if (model) all[provider] = model; else delete all[provider];
    localStorage.setItem(key, JSON.stringify(all));
    return true;
  } catch { return false; }   // private window
};
const modelChanged = () => { if (typeof window !== 'undefined' && window.dispatchEvent) window.dispatchEvent(new Event('y3k:model')); };

// THE MODEL SETTINGS → BRAIN KEPT before the room had one choice (below): { claude: id }.
// Still read, last; nothing writes it now, and the first choice made either place lets it go.
const MODEL_KEY = 'y3k.ownModel';
export function ownModel(provider = 'claude') { return readModel(MODEL_KEY, provider); }
// THE MODEL YOU ARE USING (2026-11-02, Colin: "the 'plan with orion' feature got caught stuck in
// fable and couldn't respond when i was using opus because my fable limit was reached -- it should
// always route to whatever the user is currently using"). kode says which model its conversation
// is on (code-view.js noteLiveModel: the one Claude Code reports, or the one chosen with /model or
// the toolbar), and your presence thinks on that one here while nothing was chosen for the room.
// A change is told ('y3k:model'), so the name under the wordmark follows kode.
const LIVE_KEY = 'y3k.liveModel';
export function liveModel(provider = 'claude') { return readModel(LIVE_KEY, provider); }
export function setLiveModel(provider, model) {
  if (writeModel(LIVE_KEY, provider, model && model !== 'default' ? model : null)) modelChanged();
}
// THE ROOM'S MODEL, ONE ANSWER FOR THE TURN AND THE NAME (Colin, 6 Dec 2026: "add a model dropdown
// from the orb screen, also making sure that the model name at the top is accurate (it says fable
// now, but i'm using opus 5.5)"). The name under the wordmark read Settings' old choice while every
// turn thought on kode's model first, so the two could disagree, and did. Now both ask roomPick:
//   1. the model chosen on the orb screen, or in Settings → Brain's Model row (one value, y3k.roomModel);
//   2. else the one kode's conversation is on (y3k.liveModel);
//   3. else the one Settings → Brain kept before (y3k.ownModel);
//   4. else none: Claude Code's own default for the plan.
// A choice of 'default' is the plan's own default, chosen: it stands over kode's model. "Same as kode" (SAME_AS_KODE,
// below) lets a choice go, back to 2.
const ROOM_KEY = 'y3k.roomModel';
// a model's name as Claude Code takes it (y3k-code/adapters/claude.mjs MODEL): never anything like a flag
// (one rule with the site's own-relay.mjs OWN_MODEL_NAME and y3kode's, held together in test/own-relay.test.mjs)
export const MODEL_NAME = /^[A-Za-z0-9][A-Za-z0-9._:\[\]-]{0,119}$/;
export const MODEL_KEYS = [ROOM_KEY, LIVE_KEY, MODEL_KEY];   // what another tab may change (main.js listens)
export function roomPick(provider = 'claude') { return roomChosen(provider) || liveModel(provider) || ownModel(provider); }
// …the first of them alone: a model chosen for the room, or null (brain.js roomFields: what a page that shows no name says)
export function roomChosen(provider = 'claude') { return readModel(ROOM_KEY, provider); }
// …as Claude Code is asked for it: an id, or null for its own default
export function roomModel(provider = 'claude') { const m = roomPick(provider); return m && m !== 'default' ? m : null; }
// SAME AS KODE (review, 7 Dec 2026). A model picked anywhere (the orb screen, Settings → Brain's Model row, the speed
// test's Use) stands over kode's from then on, so the room never followed kode again, and the 2 Nov rule ("it should
// always route to whatever the user is currently using") quietly stopped holding. Choosing this lets the room's own
// choice go: it thinks on kode's conversation model again (roomPick), and the lists say which that is (sameAsKodeLine).
export const SAME_AS_KODE = '@kode';   // the lists' value for it: never a model's name (MODEL_NAME)
export const SAME_AS_KODE_LABEL = 'Same as kode';
// a model's id, 'default' (the plan's own, chosen: it stands over kode's), or SAME_AS_KODE
export function setRoomModel(provider, model) {
  const a = writeModel(ROOM_KEY, provider, model === SAME_AS_KODE ? null : model || 'default');
  const b = writeModel(MODEL_KEY, provider, null);   // the old value would only come back to confuse
  if (a || b) modelChanged();
}
// What "Same as kode" thinks on now, said under it: kode's conversation model; else, before anything was chosen,
// Settings' value from before; else the plan's own default.   name: (id) => how a model is said
export function sameAsKodeLine(provider = 'claude', name = (id) => id) {
  const k = liveModel(provider), was = ownModel(provider);
  return k ? `kode is on ${name(k)} now` : was ? `${name(was)} until kode is on a model` : 'Your plan\'s default until kode is on a model';
}
// HOW HARD THE ROOM THINKS (Colin, 6 Dec 2026: "effort level with ultracode as
// an option should be available from the orb screen too"), as Claude Code's
// own /effort lists it: default · low · medium · high · extra high · max ·
// ultracode. The level goes with each conversation turn on your own sign-in
// (brain.js roomFields; the site checks it, an opening never waits on it), and
// default is the house's own: medium. Ultracode is a way of working with
// tools, so it is for your presence's hands (roomUltracode, read where they
// reach), chosen only through its sheet (room-choice.js), and the voice thinks
// at max meanwhile. The one Claude Code's --effort takes (y3k-code/brain.mjs):
export const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];
const EFFORT_KEY = 'y3k.roomEffort', ULTRA_KEY = 'y3k.roomUltracode';
const readKey = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
export const EFFORT_KEYS = [EFFORT_KEY, ULTRA_KEY];   // what another tab may change
// ultracode, switched on for the hands from the orb screen
export function roomUltracode() { return readKey(ULTRA_KEY) === 'on'; }
// what the orb screen's effort shows: '' (default), a level, or 'ultracode'
export function roomEffortPick() {
  if (roomUltracode()) return 'ultracode';
  const e = readKey(EFFORT_KEY);
  return EFFORTS.includes(e) ? e : '';
}
// …as the voice is asked to think: a level, or null for the house's own (ultracode: max)
export function roomEffort() { const p = roomEffortPick(); return p === 'ultracode' ? 'max' : p || null; }
// '' (default), a level, or 'ultracode' (its sheet asked first, room-choice.js). Told as 'y3k:effort'.
export function setRoomEffort(pick) {
  try {
    if (pick === 'ultracode') { localStorage.setItem(ULTRA_KEY, 'on'); localStorage.removeItem(EFFORT_KEY); }
    else {
      localStorage.removeItem(ULTRA_KEY);
      if (EFFORTS.includes(pick)) localStorage.setItem(EFFORT_KEY, pick); else localStorage.removeItem(EFFORT_KEY);
    }
  } catch { /* private window */ }
  if (typeof window !== 'undefined' && window.dispatchEvent) window.dispatchEvent(new Event('y3k:effort'));
}

// THE MODEL THAT ANSWERED, as Claude Code said it (main.js, after each turn on
// your own sign-in: brain.complete's model from y3kode 0.3.27, before that its
// speed line's). Kept with the choice it answered (roomPick when the turn was
// asked), so a new choice is named at once, and the next answer says what
// really took it: a plan's limit can hand a turn to another model.
let answered = null;   // { provider, asked, model }
export function noteAnswered(provider, model, asked = roomPick(provider)) {
  answered = typeof model === 'string' && model ? { provider, asked: asked || null, model } : null;
}
export function answeredModel(provider = 'claude') {
  return answered && answered.provider === provider && answered.asked === (roomPick(provider) || null) ? answered.model : null;
}
// The models Claude Code last offered this plan, as y3kode heard them in a
// kode session (models.list → heard, y3kode 0.3.1): [{ id, label, desc, resolved, efforts }] or null.
// efforts: the levels Claude Code listed for each (y3kode 0.3.27 keeps them), only the ones it takes
// (EFFORTS), so the orb screen's effort list offers what the room's model has, as kode's does; none from
// an older y3kode, and the list offers all five then, as kode's does.
export async function heardModels(provider = 'claude', { cmd = engineCmd } = {}) {
  const r = await cmd({ cmd: 'models.list', provider });
  return r?.ok && Array.isArray(r.heard) && r.heard.length
    ? r.heard.map((m) => ({ id: m.id, label: m.label || m.id, desc: m.description || '', resolved: m.resolved || '',
      efforts: Array.isArray(m.efforts) ? EFFORTS.filter((e) => m.efforts.includes(e)) : [] }))
    : null;
}

// One command to y3kode on this computer: the desktop app's bridge, or the
// companion this browser is paired with. → its answer, or { ok: false, code }.
// The last time y3kode could not think for a turn (own-brain answer): its code
// and, for the plan's limit, when it resets. A turn that fails within a minute
// of it is said as that (brain.js ownFailedLine).
let lastOwnFailure = null;
export const recentOwnFailure = (ms = 60000, now = Date.now) => (lastOwnFailure && now() - lastOwnFailure.at <= ms ? lastOwnFailure : null);
export const noteOwnFailure = (f) => { lastOwnFailure = f ? { at: Date.now(), ...f } : null; };   // tests

export async function engineCmd(obj, { win = globalThis.window, pairing = savedPairing, fetchFn = globalThis.fetch } = {}) {
  try {
    if (win?.y3kCode?.cmd) return await win.y3kCode.cmd(obj);
    const p = pairing();
    if (!p?.port || !p?.token) return { ok: false, code: 'unpaired', error: 'y3kode is not connected in this browser. Open kode once to connect it.' };
    const r = await fetchFn(`http://127.0.0.1:${p.port}/v1/cmd`, {
      method: 'POST', credentials: 'omit', cache: 'no-store',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${p.token}` },
      body: JSON.stringify(obj),
    });
    if (r.status === 401) return { ok: false, code: 'unpaired', error: 'y3kode no longer recognizes this browser. Open kode to connect it again.' };
    return await r.json();
  } catch {
    return { ok: false, code: 'offline', error: 'y3kode is not running on this computer.' };
  }
}

// THE FLOOR, THE PAGE'S HALF (track 2 s2, 11 Dec 2026; ASLEEP). When the plan's limit stops a turn (code 'limit':
// every Claude model is out together until `resets`), the same turn is asked once more of the model that runs on this
// computer (engine.mjs brain.complete provider 'local': Ollama, no tools, nothing leaves the machine), and its reply is
// marked as that. Only when (1) the engine says it has a floor (hello `floor: 'local'`), and (2) the person chose it
// (FLOOR_PREF = 'on-limit'), which nothing sets yet: whether the floor may speak in the room by itself during a limit
// is Colin's call 3 (.scratch/unbottlenecked/track2-design.md). The engine still asks the computer once ('brain.local').
export const FLOOR_PREF = 'y3k.floor';
const floorPref = (win = globalThis.window) => { try { return (win?.localStorage || globalThis.localStorage)?.getItem(FLOOR_PREF) || null; } catch { return null; } };
export function floorRung({ code, hello, pref } = {}) {
  return code === 'limit' && hello?.floor === 'local' && pref === 'on-limit' ? 'local' : null;
}
// what the name under the wordmark says the reply came from: `local/<model>`, in the characters the site keeps
// (speed.mjs cleanModel: a name with a space or a dot in the middle of words would be dropped, unmarked)
export const floorMark = (m) => `local/${String(m || 'floor').replace(/[^\w.:@-]/g, '').slice(0, 60) || 'floor'}`;

// Can the y3kode this page reaches think for a presence? An engine from before
// 'brain.complete' does not list thinkers in its hello.
const canThink = (hello, provider) => Array.isArray(hello?.thinkers) && hello.thinkers.includes(provider);

// …and is the client itself there to think with, by what y3kode last saw of
// it? Asked of the DEFAULT only: a person who never chose Claude Code but has
// y3kode for kode, with Claude Code missing or signed out, is not offered as a
// brain that would fail every turn (and is told what is missing instead).
// Anything short of a clear no goes ahead, as y3kode's own sessions do
// (engine.mjs cannotGetIn). → why not, or ''
const NOT_HERE = {
  'not-installed': 'Claude Code is not installed on this computer.',
  'signed-out': 'Claude Code is not signed in on this computer.',
  'needs-key': 'Claude Code on this computer is set to use a key it does not have.',
};
function notHere(hello, provider) {
  const p = Array.isArray(hello?.providers) ? hello.providers.find((x) => x?.id === provider) : null;
  if (p?.installed === false) return NOT_HERE['not-installed'];
  return NOT_HERE[p?.auth] || '';
}
// What a turn's failure says about this computer, as the default reads it:
// nothing here can think until something changes (y3k-code/engine.mjs think).
// A plan's own limit is not one of these: it is the limit, and is waited out.
const CANNOT = new Set(['not-installed', 'signed-out', 'needs-key', 'unsupported']);

// AN OLDER y3kode CALLS A LAPSED SIGN-IN A REFUSAL (2026-11-27). Until 0.3.23
// the engine knew the sign-in had lapsed only by Claude Code's old words. The
// newer ones ("Failed to authenticate: OAuth session expired and could not be
// refreshed") came through as code 'refused' with the sentence beside it, and
// the page passed that on as it was: the site heard a refusal, the orb said
// "it said: Failed to authenticate…", and nothing said sign in. Colin, signed
// in to the Claude app all day, took it for y3kode breaking. Every engine in
// the field says it that way until its person updates, so the page reads the
// sentence too, and answers as a newer engine would. The pattern is the
// engine's own (y3k-code/adapters/claude.mjs AUTH_FAIL), held equal by test:
// two readers of one sentence must not disagree about it.
export const SIGNED_OUT_WORDS = /authentication_failed|failed to authenticate|\bAPI Error: 401\b|OAuth (?:access |refresh )?(?:token|session)|could not be refreshed|not logged in|invalid (?:x-)?api[ -]?key|\brun \/login\b|re-?authenticate/i;
// (the command: code/sign-in.js. It read "run `claude`, then /login"; one
// command that opens the sign-in page by itself is the one to name.)
export const SIGNED_OUT_HERE = `Claude Code is signed out on this computer (the terminal's sign-in is its own, apart from the Claude app's): run \`${LOGIN.claude}\` in a terminal and approve the page that opens.`;
export function readOwnFailure(r) {
  if (!r || r.ok) return r;
  const code = r.code || 'failed';
  if ((code === 'refused' || code === 'failed') && SIGNED_OUT_WORDS.test(String(r.error || ''))) return { ...r, code: 'signed-out', error: SIGNED_OUT_HERE };
  return r;
}
// Why a page stopped offering when newer pages of the same account took over.
const REPLACED = 'Another page of yours is thinking for your presence now. Check again to think from this one.';
// AN ANSWER REFUSED FOR NOW IS SENT AGAIN (2026-10-12). What the site said to
// a turn's answer was never read (a .catch on a 429 that resolved): refused by
// the address's ceiling (a crowd behind one IPv4), a 5xx, or a dropped
// connection, the words already thought on the person's own plan were lost,
// and the turn waited out the relay's 190s timeout. So a refusal for now is
// tried again, a few times, each wait twice the last and up to half again (a
// crowd refused together does not come back together). The waits add up past
// a minute, the rate window (server.mjs RATE_WINDOW_MS), so a ceiling that
// refused the first try has started over by the last, and stay well inside the
// turn's own timeout. Anything else is final: arrived, or 404, the turn no
// longer waits (timed out, let go, its page closed), or 401, signed out.
const ANSWER_WAITS = [1000, 2000, 4000, 8000, 16000, 32000];
const sendAgain = (status) => status === 429 || status >= 500;

// WHERE CLAUDE CODE STANDS ON THIS COMPUTER, for Settings → Brain.
// → { reach: 'ok' | 'old' | 'offline' | 'unpaired', installed, auth, method, loginCommand, install, version }
//   auth: 'ok' | 'signed-out' | 'not-installed' | 'unknown' (y3k-code/providers.mjs authState)
export async function claudeCodeStatus({ fresh = false, cmd = engineCmd } = {}) {
  const h = await cmd({ cmd: 'engine.hello' });
  if (!h?.ok) return { reach: h?.code === 'unpaired' ? 'unpaired' : 'offline', error: h?.error || '' };
  const of = (list) => (Array.isArray(list) ? list.find((p) => p.id === 'claude') : null);
  let p = of(h.providers);
  if (fresh || !p || !p.auth || p.auth === 'unknown') {
    const r = await cmd({ cmd: 'provider.refresh' });
    if (r?.ok) p = of(r.providers) || p;
  }
  p = p || {};
  return {
    reach: canThink(h, 'claude') ? 'ok' : 'old', version: h.version || null, canUpdate: h.update === true,
    installed: p.installed ?? null, auth: p.auth || 'unknown', method: p.account?.method || p.method || null,
    loginCommand: loginCommand({ ...p, id: 'claude' }), install: p.install || null,
  };
}
// The two things Settings can ask y3kode to do about it.
export const installClaudeCode = ({ cmd = engineCmd } = {}) => cmd({ cmd: 'provider.install', provider: 'claude' });
export const signInClaudeCode = ({ cmd = engineCmd } = {}) => cmd({ cmd: 'provider.login', provider: 'claude' });

// THE NEWEST y3kode, on the person's yes (y3k-code/update.mjs). The site says
// which version it has and mints a download token; y3kode asks on this
// computer, fetches that version from its own site and restarts on it.
// → y3kode's answer: { ok, restarting, version } | { ok, current } | { ok: false, code, error }
export async function siteSetup({ fetchFn = globalThis.fetch } = {}) {
  try { const r = await fetchFn('/api/code/setup', { cache: 'no-store' }); return r.ok ? await r.json() : null; } catch { return null; }
}
export async function updateY3kode({ cmd = engineCmd, fetchFn = globalThis.fetch } = {}) {
  const s = await siteSetup({ fetchFn });
  if (!s?.token || !s?.engine) return { ok: false, code: 'site', error: 'The site did not offer a version of y3kode. Try again.' };
  return cmd({ cmd: 'engine.update', token: s.token, version: s.engine });
}
// After the restart: true once y3kode answers at `version`, false after `tries` seconds.
export async function waitForVersion(version, { cmd = engineCmd, tries = 45, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  for (let i = 0; i < tries; i++) {
    await sleep(1000);
    const h = await cmd({ cmd: 'engine.hello' });
    if (h?.ok && h.version === version) return true;
  }
  return false;
}

// What the page last heard, for a Settings pane opened after it was said.
let lastState = { state: 'off', why: '' };
export const ownState = () => lastState;
// Whether this page is thinking for the site now: its stream is open and the
// site took it. A turn that failed says 'error' while the stream stays open (a
// plan's limit, say), and the site still sends the next turn here, so what is
// in use is read from this, not from the last state.
let live = false;
export const ownLive = () => live;
// Look for y3kode now instead of at the next probe (after an update, "Check
// again", or Claude Code chosen in Settings), when the stream is not already
// open. It is also the only way back for a default that was declined.
let poke = null;
export const lookAgain = () => poke?.();
let declined = '';   // the default was declined on this computer: why, until asked again

// Offer to think while it is chosen. Returns stop(). onState('ready' | 'off' | 'error' | 'checking', why),
// told when it changes: a page with no y3kode looks every PROBE_MS and finds
// the same thing each time, and its listeners need hear it only once.
// It looks for y3kode first and opens the stream only when y3kode answers and
// can think; until then, and after y3kode goes away, it looks again every
// PROBE_MS. The site refusing the stream (signed out) ends it.
// auto() says whether this is the DEFAULT rather than a choice (ownChoiceFor
// `auto`). The default also waits for Claude Code itself to be there (notHere),
// lets go of a computer whose turns show it cannot think, and once a turn is
// declined on that computer stops offering until asked again (lookAgain): a
// default nobody chose never puts the same question to them twice.
// ONE PAGE, ONE ACCOUNT (2026-10-12). `as` is the account this page was
// loaded for. An EventSource opens its stream again with whatever cookie the
// browser holds then, so a tab left open after its account signed out in
// another tab, and someone else signed in, offered the y3kode it reached to
// the new account: their turns ran on the first person's computer and plan.
// The stream says whose it is (as=), and the site refuses it to anyone else
// (403: the EventSource stops for good, 'off' below). And this page stops on
// its own as soon as another tab changes whose this browser is (brain.js
// claimBrowser, forgetAccount: OWNER_KEY), before any reconnect is tried.
export function startOwnBrain({ provider = 'claude', as = null, auto = () => false, onState: tell = () => {}, ES = globalThis.EventSource, fetchFn = globalThis.fetch,
  cmd = engineCmd, probeMs = PROBE_MS, win = globalThis.window, timer = { set: (f, ms) => setTimeout(f, ms), clear: (t) => clearTimeout(t) },
  partTimer = { set: (f, ms) => setTimeout(f, ms), clear: (t) => clearTimeout(t) } } = {}) {
  if (typeof ES !== 'function') return () => {};
  const onState = (state, why = '') => {
    if (state === lastState.state && why === lastState.why) return;
    lastState = { state, why };
    tell(state, why);
  };
  let es = null, stopped = false, wait = 0, seesHere = false, helloNow = null;
  const later = (ms) => { timer.clear(wait); wait = timer.set(probe, ms); };
  const close = () => { if (es) { es.close(); es = null; } live = false; };

  async function probe() {
    if (stopped) return;
    const h = await cmd({ cmd: 'engine.hello' });
    if (stopped) return;
    if (!h?.ok) { onState('error', h?.error || 'y3kode is not running on this computer.'); later(probeMs); return; }
    if (!canThink(h, provider)) { onState('error', 'This y3kode is older than the Claude Code connection. Update y3kode to use it.'); later(probeMs * 4); return; }
    seesHere = Array.isArray(h?.senses) && h.senses.includes('image');
    helloNow = h;
    if (auto()) {
      if (declined) { onState('error', declined); return; }
      const no = notHere(h, provider);
      if (no) { onState('error', no); later(probeMs * 4); return; }
    }
    open();
  }

  // The turns y3kode is thinking for this page now, and those of them the site
  // has since let go (own-relay.mjs `cancel`: the person went away, the turn
  // timed out, or it was let go to make room). The site no longer waits on
  // one, so its answer is not sent: it would only be refused. y3kode has no
  // way yet to stop a turn it has begun (y3k-code/engine.mjs think), so the
  // turn still runs to its end on the person's own plan. Only ids this page is
  // thinking, or still sending the answer to (answeringNow), are kept, and each
  // goes when its turn ends or its answer is done with.
  const thinkingNow = new Set(), letGoNow = new Set(), answeringNow = new Set();
  // A turn's answer, to the site, and again after a refusal for now (above)
  // while the turn could still be waiting: the stream it came on is still open
  // (own-relay.mjs fails a closed page's turns 'gone'), the site has not let
  // it go (cancel), and this page has not stopped. After the last try it gives
  // up quietly, and the relay's own timeout tells the person, as before.
  async function answer(s, id, body) {
    answeringNow.add(id);
    const waiting = () => !stopped && es === s && !letGoNow.has(id);
    try {
      for (let i = 0; ; i++) {
        let again = true;   // no answer at all: the network
        try {
          const res = await fetchFn(`/api/own-brain/${id}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
          again = sendAgain(res?.status);
        } catch { /* sent again */ }
        if (!again || i >= ANSWER_WAITS.length || !waiting()) return;
        await new Promise((go) => timer.set(go, ANSWER_WAITS[i] * (1 + Math.random() / 2)));
        if (!waiting()) return;
      }
    } finally { answeringNow.delete(id); letGoNow.delete(id); }
  }
  function open() {
    close();
    const s = es = new ES(`/api/own-brain?provider=${encodeURIComponent(provider)}${as ? `&as=${encodeURIComponent(as)}` : ''}`);
    s.addEventListener('ready', () => { if (es !== s) return; live = true; onState('ready'); });
    s.addEventListener('cancel', (ev) => {
      let id = null;
      try { id = String(JSON.parse(ev.data)?.id); } catch { return; }
      if (thinkingNow.has(id) || answeringNow.has(id)) letGoNow.add(id);
    });
    s.addEventListener('job', async (ev) => {
      let job;
      try { job = JSON.parse(ev.data); } catch { return; }
      if (!/^[0-9a-f]{32}$/.test(String(job?.id))) return;
      // the room's model: as the page the person talks on chose it (brain.js roomFields: 'default' is the plan's
      // own), so a choice made on another page of theirs holds here too; else this page's (roomPick), the one the
      // name under the wordmark says
      const named = typeof job.model === 'string' && MODEL_NAME.test(job.model) ? job.model : null;
      const model = named ? (named === 'default' ? null : named) : roomModel(job.provider);
      // …and its effort the same way: as the turn asked, unless that is only the house's medium (houseEffort: the
      // page the person talks on chose none, a phone talking through this laptop say), which gives way to the one
      // chosen on this page's orb screen (roomEffort: ultracode's voice thinks at max). It thought on this page's
      // model at the house's effort, a pair nobody chose, and nothing on either page said so.
      const effort = job.houseEffort === true ? roomEffort() || job.effort : job.effort;
      thinkingNow.add(job.id);
      // SPEAK AS IT THINKS (Colin, 2026-10-19: "don't wait to print the full
      // message to start talking"). While the turn runs, read what y3kode has
      // written so far (brain.partial, y3kode 0.3.2+) and pass each new piece
      // to the site, which voices sentences as they complete. An older y3kode
      // does not know the command: the loop stops and the answer comes whole.
      let streaming = true, sentLen = 0, wake = null, napping = 0;
      const pump = async () => {
        while (streaming && !stopped && es === s && !letGoNow.has(job.id)) {
          await new Promise((go) => { wake = go; napping = partTimer.set(go, PART_MS); });
          napping = 0;
          if (!streaming) return;
          const p = await cmd({ cmd: 'brain.partial', tag: job.id });
          if (!p?.ok || p.done) { if (!p?.ok) return; continue; }
          const t = String(p.text || '');
          if (t.length > sentLen) {
            sentLen = t.length;
            try { await fetchFn(`/api/own-brain/${job.id}/part`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: t }) }); } catch { /* the answer still comes whole */ }
          }
        }
      };
      pump();
      let r;
      try {
        // the camera frame goes with the words if this y3kode can see (hello:
        // senses); if not, the orb is told plainly that it cannot
        let prompt = job.prompt, image = null;
        if (typeof job.image === 'string' && job.image) {
          if (seesHere) image = job.image;
          else prompt = String(prompt).replace(SEEN_LINE, UNSEEN_LINE).replace(SHOWN_LINE, UNSHOWN_LINE);
        }
        r = await cmd({ cmd: 'brain.complete', provider: job.provider, system: job.system, prompt, tag: job.id, ...(image ? { image } : {}), ...(model ? { model } : {}), ...(effort ? { effort } : {}) });
        // the plan's limit, and the person chose the floor: the same words, once, to this computer's own model (no
        // picture: the floor is told it cannot see, as any y3kode that cannot is)
        if (!r?.ok && !stopped && floorRung({ code: r?.code, hello: helloNow, pref: floorPref(win) })) {
          const words = image ? String(prompt).replace(SEEN_LINE, UNSEEN_LINE).replace(SHOWN_LINE, UNSHOWN_LINE) : prompt;
          const f = await cmd({ cmd: 'brain.complete', provider: 'local', system: job.system, prompt: words, tag: job.id });
          if (f?.ok) r = { ...f, rung: 'local', model: floorMark(f.model), limitResets: r.resets || '' };
        }
      } finally {
        streaming = false;
        if (napping) { partTimer.clear(napping); napping = 0; wake?.(); }   // nothing left waiting on the clock for a finished turn
        thinkingNow.delete(job.id);
      }
      const wanted = !letGoNow.delete(job.id);
      if (stopped) return;
      r = readOwnFailure(r);   // an older engine's "refused" that is really the sign-in
      // speed: how fast it wrote, as y3kode timed it (0.3.3+; the site checks it)
      // model: the one that answered, as y3kode names it (0.3.27; the site checks it, the name under the wordmark says it)
      const body = r?.ok ? { ok: true, text: String(r.text || ''), usage: r.usage || null, ...(r.speed ? { speed: r.speed } : {}), ...(typeof r.model === 'string' && r.model ? { model: r.model } : {}) } : { ok: false, code: r?.code || 'failed', error: r?.error || '' };
      // what y3kode last said when it could not think, for the page's own line
      // (brain.js ownFailedLine): the site hears only that the turn failed
      if (!r?.ok) lastOwnFailure = { code: r?.code || 'failed', error: String(r?.error || ''), resets: r?.resets || '', at: Date.now() };
      // not awaited: what the turn says of y3kode is acted on now, not after
      // a refused answer has been tried again for a minute
      if (wanted) answer(s, job.id, body);
      if (r?.ok) { if (live) onState('ready'); return; }   // a turn that answers clears the last one's failure
      // y3kode went away: stop offering a brain that is not there, and look again
      if (r?.code === 'offline' || r?.code === 'unpaired') { close(); onState('error', r.error || 'y3kode stopped answering.'); later(probeMs); return; }
      // the default lets go of a computer that cannot think here, or said no to
      // it, and the next turn is told nothing thinks (brain.js NO_PROVIDER).
      // (A plan's own limit is not this: that turn fails, and the plan is
      // waited out like anyone's.)
      if (auto() && r?.code === 'declined') { declined = r.error || 'Not allowed on the computer.'; close(); onState('error', declined); return; }
      if (auto() && CANNOT.has(r?.code)) { close(); onState('error', r.error || NOT_HERE[r.code] || 'Claude Code cannot think on this computer.'); later(probeMs * 4); return; }
      onState('error', r?.error || 'y3kode did not answer.');
    });
    // newer pages of this account took over (own-relay.mjs, MAX_PAGES): close
    // for good. Left to itself an EventSource opens the ended stream again, and
    // back as the newest it would push the next oldest out, round and round.
    // Asked again (lookAgain: Check again, or Claude Code chosen), it offers again.
    s.addEventListener('replaced', () => { if (es !== s) return; close(); onState('error', REPLACED); });
    // the site said no (signed out, or signed in as someone else now): stop asking
    s.addEventListener('error', () => { if (s.readyState === 2 && es === s) { es = null; live = false; onState('off'); } });
  }

  probe();
  const mine = () => { declined = ''; if (!stopped && !es) { timer.clear(wait); onState('checking'); probe(); } };
  poke = mine;
  const stop = () => { stopped = true; timer.clear(wait); close(); if (poke === mine) poke = null; win?.removeEventListener?.('storage', onOwner); onState('off'); };
  // another tab signed this account out, or signed someone else in: this page
  // offers nothing more, for good (a reload is a page for whoever is here now,
  // and the page past the door reloads itself on the same change: brain.js
  // claimBrowser; this stops the stream first, before any reconnect)
  function onOwner(e) {
    if (stopped || (e?.key != null && e.key !== OWNER_KEY)) return;   // null: the whole storage was cleared
    let owner = null;
    try { owner = localStorage.getItem(OWNER_KEY); } catch { /* unreadable: nobody's */ }
    if (owner !== String(as)) stop();
  }
  if (as) win?.addEventListener?.('storage', onOwner);
  return stop;
}
