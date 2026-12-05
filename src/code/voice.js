// ============================================================================
// voice.js — Orion's voice over the coder, the page's half (code-voice.mjs is
// the server's). The coder's words stay the coder's: its own session keeps them
// and its context never hears of Orion. What the person sees is each finished
// message said the way their presence would say it, at the rank they chose on
// the Personality slider — and, now and then, the orb moving with it.
//
// CODE NEVER LEAVES THE MACHINE, AND IS NEVER RETYPED. Before a message goes to
// the translator, every fenced block, inline code span, link and path is taken
// out and replaced by a numbered slot (⟦1⟧, ⟦2⟧ …); the translator only ever
// sees prose, the server refuses a reply that loses a slot or a number, and the
// slots are put back here byte for byte. If anything fails — nothing of the
// person's to think on (their key, or their own Claude sign-in), a cap, a
// refusal, a bad reply — the coder's own words simply stay. Only a refusal
// as busy is asked again, a few times (createVoicer, BUSY_TRIES).
// ============================================================================

import { DEFAULT_PRESENCE_NAME } from '../presence-name.mjs';

export const RANK_KEY = 'y3k-code:personality';
// The top rank is the presence itself, by the name its person gave it (5 Dec 2026; src/presence-name.mjs): rankName and
// rankLine take that name; the tables hold the default for anything that has none.
export const RANK_NAMES = { 1: 'Off', 2: 'Light', 3: 'Friend', 4: 'Warm', 5: DEFAULT_PRESENCE_NAME };
export const RANK_LINES = {
  1: 'The coder\'s own words, exactly.',
  2: 'Almost word for word — just sounds like a person.',
  3: 'Close to the original, with a friend\'s touch.',
  4: 'Warmer, more personal, every point kept.',
  5: `Fully in ${DEFAULT_PRESENCE_NAME}'s voice — the facts untouched.`,
};
export const rankName = (r, name) => (Number(r) === 5 ? (name || DEFAULT_PRESENCE_NAME) : RANK_NAMES[r]);
export const rankLine = (r, name) => (Number(r) === 5 ? `Fully in ${name || DEFAULT_PRESENCE_NAME}'s voice — the facts untouched.` : RANK_LINES[r]);
const MAX_IN = 6000;      // matches VOICE_MAX_IN on the server
const HEAD = 1500;        // a long message: voice its opening, keep the rest as written

export function getRank(store = globalThis.localStorage) {
  try { const n = Number(store?.getItem(RANK_KEY)); return n >= 1 && n <= 5 ? Math.round(n) : 3; } catch { return 3; }
}
export function setRank(n, store = globalThis.localStorage) {
  const v = Number(n);
  const r = Math.min(5, Math.max(1, Math.round(Number.isFinite(v) ? v : 3)));
  try { store?.setItem(RANK_KEY, String(r)); } catch { /* private window: this page only */ }
  return r;
}

const FENCE = /^\s{0,3}(```+|~~~+)/;
const INLINE = [
  /`[^`\n]+`/g,                                            // inline code
  /\[[^\]\n]*\]\([^)\s]+\)/g,                              // a markdown link, text and target together
  /\bhttps?:\/\/[^\s<>)\]]+/g,                             // a bare URL
  /(?:^|(?<=[\s("'[]))(?:~|\.{1,2})?\/[\w.@+-][\w.@+/-]*/g, // /abs, ./rel, ../up, ~/home
  /\b[\w-]+(?:\/[\w.@+-]+)+\.\w{1,8}\b/g,                  // dir/file.ext
  /\b[\w-]+\.(?:m?js|cjs|tsx?|jsx|json|md|css|s?html?|py|go|rs|java|kt|rb|php|sh|ya?ml|toml|lock|txt|sql|swift|c|h|cpp)\b/g, // file.ext
];

// Take the code out. Returns the prose with slots, and the slots.
export function mask(md) {
  const slots = [];
  const put = (s) => { slots.push(s); return `⟦${slots.length}⟧`; };
  // fenced blocks first, by line, so a fence's contents are one slot
  const lines = String(md || '').split('\n');
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const m = FENCE.exec(lines[i]);
    if (!m) { out.push(lines[i]); continue; }
    const mark = m[1][0];
    let j = i + 1;
    while (j < lines.length && !new RegExp(`^\\s{0,3}${mark === '`' ? '`' : '~'}{${m[1].length},}\\s*$`).test(lines[j])) j++;
    out.push(put(lines.slice(i, Math.min(j + 1, lines.length)).join('\n')));
    i = j;
  }
  let prose = out.join('\n');
  for (const re of INLINE) prose = prose.replace(re, (s) => put(s));
  return { prose, slots };
}

// Put the code back, exactly.
export function unmask(text, slots) {
  return String(text).replace(/⟦(\d+)⟧/g, (s, n) => (slots[n - 1] !== undefined ? slots[n - 1] : s));
}

// Is this event words to voice? A finished text block of the coder's own
// reply: not a subagent's (it has a parent call), and not the history a
// resumed session replays as it opens, which was said once when it was new.
export const forVoice = (e) => e?.type === 'message.block' && e.kind === 'text' && !e.parentCallId && !e.history;

// Worth a translator call? Only prose with some words in it.
export const hasProse = (prose) => (String(prose).replace(/⟦\d+⟧/g, '').match(/[A-Za-z]{2,}/g) || []).length >= 4;

// A long message: the opening is voiced, the rest kept as the coder wrote it —
// split at a blank line, never inside a slot.
export function splitHead(prose) {
  if (prose.length <= MAX_IN) return { head: prose, rest: '' };
  let cut = prose.lastIndexOf('\n\n', HEAD);
  if (cut < 200) cut = prose.indexOf('\n\n', HEAD);
  if (cut < 0) return { head: '', rest: prose };
  return { head: prose.slice(0, cut), rest: prose.slice(cut) };
}

// The page's translator: finished blocks in, voiced text out (or nothing).
// link.voice is the one door to the site (main.js); onVoiced redraws.
// HOW MANY AT ONCE (2026-10-12). Two on a key. On the person's own Claude
// plan the translator thinks through the same page and y3kode as their
// presence, which takes two turns at once for everything, so two translations
// out left their own next line refused as busy: there it asks one at a time
// (link.onOwnPlan), and the site keeps the other turn free for them
// (server.mjs /api/code/voice). maxInFlight: a number, or a function asked
// each time a translation could start.
const inFlightFor = (link) => (link?.onOwnPlan?.() ? 1 : 2);
// REFUSED AS BUSY, ASKED AGAIN (2026-10-12). The site never lets a
// translation take the last of the turns y3kode takes at once (own-relay.mjs
// spare), so the person's own next line is not refused for it, and it said
// that refusal as no voice at all: the message kept the coder's words for good
// though it was only refused because their own turn was out. Refused as busy
// ({ reason: 'busy' }), it goes back in the queue after a wait (BUSY_MS, twice
// as long each time), BUSY_TRIES times at most, and not once the block's words
// have changed or the slider is at Off. The rule that refused it stays.
export const BUSY_MS = 4000;
export const BUSY_TRIES = 3;
const TIMER = (fn, ms) => setTimeout(fn, ms);
export function createVoicer({ link, rank = getRank, onVoiced = () => {}, express = null, maxInFlight = () => inFlightFor(link),
  busyMs = BUSY_MS, busyTries = BUSY_TRIES, later = TIMER } = {}) {
  const recent = [];
  let inFlight = 0;
  const queue = [];
  const most = () => Math.max(1, Number(typeof maxInFlight === 'function' ? maxInFlight() : maxInFlight) || 1);
  const pump = () => {
    while (inFlight < most() && queue.length) {
      const job = queue.shift();
      inFlight += 1;
      job().finally(() => { inFlight -= 1; pump(); });
    }
  };
  return {
    // one finished text block of a main-agent reply
    block({ item, block, where }) {
      const r = rank();
      if (r <= 1 || !link?.voice || !block?.text || block.voice !== undefined) return false;
      const { prose, slots } = mask(block.text);
      const { head, rest } = splitHead(prose);
      if (!head || !hasProse(head)) return false;
      const source = block.text;
      block.voice = null;               // asked once; null = not (yet) voiced
      const stands = () => block.text === source && block.voice === null;   // still the words that were asked about
      const ask = (tries) => async () => {
        if (!stands()) return;
        const said = await link.voice({ text: head, rank: r, where, recent: recent.slice(-2) }).catch(() => null);
        if (!stands()) return;          // the block changed under us
        if (!said?.text && said?.reason === 'busy') {
          if (tries < busyTries) later(() => { if (stands() && rank() > 1) { queue.push(ask(tries + 1)); pump(); } }, busyMs * 2 ** tries);
          return;
        }
        if (!said?.text) return;        // no voice: the coder's words stay
        const voiced = unmask(said.text + rest, slots);
        block.voice = voiced;
        recent.push(said.text.replace(/⟦\d+⟧/g, '…').slice(0, 240));
        if (recent.length > 4) recent.shift();
        if ((said.mood || said.form) && express) express({ mood: said.mood, form: said.form });
        onVoiced(item);
      };
      queue.push(ask(0));
      pump();
      return true;
    },
  };
}
