// NOTIFICATIONS: what one can be, and how it is said (24 Dec 2026).
//
// Colin, 23 Dec 2026: "a notifications page -- this should be added to the left
// side of the nav bar as a new glyph. ... y3k should have a way to contact the
// user too, honestly. it should be able to send notifications to the user."
//
// A NOTICE IS A KIND AND A FEW PLAIN FACTS: a folder's name, a time, a yes or
// no. Never a word of a conversation: what kode does stays on the person's
// computer (CODE.md), and the page that tells the site says only THAT the coder
// stopped, asked or finished. The words are made here, on whichever device
// reads them, in that device's own clock. Two kinds carry words, and neither is
// a page's to make up: 'word', the line a presence left for its person
// (left.mjs), which the site holds already and adds itself; and 'kode.tell', one
// line the coder wrote FOR its person with its `tell` tool (y3kode 0.3.68), which
// has a door and a switch of its own.
//
// The site (notices.mjs) and the page (src/notices.js, src/code/away.mjs) both
// read this file, so what one may send is what the other will keep.

export const WHERE_MAX = 60, TEXT_MAX = 280, NAME_MAX = 40;
export const WHYS = ['errors', 'ended'];
// kind → the facts it may carry
export const KINDS = {
  'kode.ask': ['where'],                      // the coder is waiting on an answer
  'kode.limit': ['where', 'until', 'auto'],   // the plan's limit; `auto`: it carries on by itself then (keep going, or a line armed for the reset)
  'kode.paused': ['where', 'why'],            // keep going paused (WHYS)
  'kode.net': ['where', 'until'],             // the connection dropped; it tries again at `until`
  'kode.done': ['where', 'ok'],               // a turn ended and nothing carries on by itself
  'kode.slept': ['from', 'to'],               // the computer slept though there was work
  'kode.tell': ['where', 'text'],             // one line the coder wrote for its person (its `tell` tool)
  word: ['text', 'name', 'foreign'],          // a line its presence left (the site's own to add)
};
// OFF UNTIL THEY TURN IT ON, ON THAT COMPUTER. kode's page tells the site nothing until its person says so with the
// switch on the notifications page (src/notices.js), in the browser kode runs in: it is that page that would
// tell, so it is that browser that keeps the yes. (The words they agree to: legal.html#terms-notices.)
export const KODE_TELLS = 'y3k.notices.kode';
export const kodeTells = (store = globalThis.localStorage) => { try { return store?.getItem(KODE_TELLS) === 'on'; } catch { return false; } };
export const setKodeTells = (on, store = globalThis.localStorage) => { try { if (on) store?.setItem(KODE_TELLS, 'on'); else store?.removeItem(KODE_TELLS); return true; } catch { return false; } };

// THE CODER'S OWN LINE has a switch of its own, in the same place and kept the same way: a line it writes for its
// person is words, which the first switch promises never to send.
export const CODER_TELLS = 'y3k.notices.coder';
export const coderTells = (store = globalThis.localStorage) => { try { return store?.getItem(CODER_TELLS) === 'on'; } catch { return false; } };
export const setCoderTells = (on, store = globalThis.localStorage) => { try { if (on) store?.setItem(CODER_TELLS, 'on'); else store?.removeItem(CODER_TELLS); return true; } catch { return false; } };

// what a person's own page may add by itself: everything kode's page sees, and nothing that carries words
export const FROM_PAGE = Object.keys(KINDS).filter((k) => k.startsWith('kode.') && !KINDS[k].includes('text'));
// what the coder may add, through its own door (server.mjs /api/notices `tell`): its one line
export const FROM_CODER = ['kode.tell'];

// one short line of plain characters: no controls, no marks that turn text round or hide it
export const plain = (s, max) => [...(typeof s === 'string' || typeof s === 'number' ? String(s) : '').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, max).join('');
const when = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 1.5e12 && v < 4.2e12 ? Math.round(v) : null);

// → the facts of one notice, cleaned, or null for what is not one. Anything it does not name is dropped.
export function tidy(kind, facts) {
  if (typeof kind !== 'string' || !Object.hasOwn(KINDS, kind) || !facts || typeof facts !== 'object') return null;
  const out = {};
  for (const f of KINDS[kind]) {
    const v = Object.hasOwn(facts, f) ? facts[f] : undefined;
    if (f === 'where') { const w = plain(v, WHERE_MAX); if (w) out.where = w; }
    else if (f === 'text') { const t = plain(v, TEXT_MAX); if (!t) return null; out.text = t; }
    else if (f === 'name') { const n = plain(v, NAME_MAX); if (n) out.name = n; }
    else if (f === 'until' || f === 'from' || f === 'to') { const t = when(v); if (t) out[f] = t; }
    else if (f === 'why') { if (!WHYS.includes(v)) return null; out.why = v; }
    else if (f === 'auto' || f === 'foreign') { if (v === true) out[f] = true; }
    else if (f === 'ok') { if (v === false) out.ok = false; }
  }
  if (kind === 'kode.slept' && !(out.from && out.to && out.to > out.from)) { delete out.from; delete out.to; }   // both, or neither
  return out;
}

// --- a line the coder may leave (kode.tell) ----------------------------------------------------------------------------
// Checked where it is written and again where it is kept: kode's page asks this before it sends (so a key never
// leaves the computer only to be refused), and the site asks it before it keeps (code-handoff.mjs checkTell, with its
// own shapes besides). It is CLEANED FIRST, as it will be kept, and vetted then: a hidden character between "password"
// and "=" is a space by the time anyone reads it. A whole sentence; nothing shaped like a key or a password; no place
// on a disk (a web address is not one). → { text } as it will be kept, or { why }
export const TELL_MIN = 8;
const SECRETS = [
  /\b(?:sk|pk|rk)-[A-Za-z0-9_-]{16,}/, /\bgh[pousr]_[A-Za-z0-9]{20,}/, /\bgithub_pat_[A-Za-z0-9_]{20,}/, /\bxox[abprs]-[A-Za-z0-9-]{10,}/,
  /\bAKIA[0-9A-Z]{16}\b/, /\bAIza[0-9A-Za-z_-]{30,}/, /\by3k[a-z]?_[A-Za-z0-9_-]{20,}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\./,
  // a name for a secret, then its value: DB_PASSWORD=..., "token": "...", api-key = ...
  /(?:password|passwd|pwd|secret|token|api[_-]?key|credential)s?["']?\s*[:=]\s*["']?[^\s"']{6,}/i,
  // a name and a password inside an address: postgres://app:hunter2@db/prod
  /[a-z][a-z0-9+.-]*:\/\/[^\s/@:]+:[^\s/@]+@/i,
];
const PATHS = [
  /(?:^|[^A-Za-z0-9/:~])(?:~\/|\/(?:[\w.@-]+\/)+[\w.@-]*)/,   // ~/x, /a/b after anything that is not part of a word or an address
  /(?:^|[^A-Za-z0-9])[A-Za-z]:[\\/]/,                           // C:\x, C:/x
  /\bfile:\/\//i,
];
// an address on the web is vetted piece by piece (a webhook's last piece is a key; a long repository name is not)
const WEB = /https?:\/\/[^\s]+/gi;
export const withoutWeb = (t) => String(t ?? '').replace(WEB, ' ');
export function tellable(text) {
  const t = plain(typeof text === 'string' ? text.replace(/<<|>>|```/g, ' ') : '', 4000), n = [...t].length;
  if (n < TELL_MIN) return { why: 'too short' };
  if (n > TEXT_MAX) return { why: 'too long' };
  if (SECRETS.some((re) => re.test(t))) return { why: 'looks like a secret' };
  const keyish = (x) => /[A-Za-z]/.test(x) && /\d/.test(x);
  for (const url of t.match(WEB) || []) for (const piece of url.split(/[/?&=.:#@,;]+/)) if (piece.length >= 24 && keyish(piece)) return { why: 'looks like a secret' };
  for (const run of withoutWeb(t).match(/[A-Za-z0-9_+/=-]{32,}/g) || []) if (keyish(run)) return { why: 'looks like a secret' };
  if (PATHS.some((re) => re.test(t))) return { why: 'a path' };
  return { text: t };
}

// --- shown as this device's own notifications ---------------------------------------------------------------------------
// Colin, 23 Dec 2026: "y3k should have a way to contact the user too". Under the bell they see it when they look at
// y3k; this is for when they are looking at something else on the same device: the browser's own notification, where
// it has them and they said yes (a third switch, kept as the others are; the browser asks them itself first).
export const SHOWS = 'y3k.notices.show';
export const showsHere = (store = globalThis.localStorage) => { try { return store?.getItem(SHOWS) === 'on'; } catch { return false; } };
export const setShowsHere = (on, store = globalThis.localStorage) => { try { if (on) store?.setItem(SHOWS, 'on'); else store?.removeItem(SHOWS); return true; } catch { return false; } };
export const SHOWN_T = 'y3k.notices.shownT';   // the moment of the newest one this browser has shown, or has had under its bell
export const SHOW_MOST = 3, SHOW_FRESH_MS = 10 * 60 * 1000;
// Which of them to show now: not seen, newer than what this browser had last, and not old news (a page opened after a
// day away does not ring for yesterday). → { ones (oldest first, a few at most), more (how many besides), upTo }
export function toShow(list, since = 0, now = Date.now()) {
  const all = (Array.isArray(list) ? list : []).filter((n) => n && Number.isFinite(n.t));
  const fresh = all.filter((n) => !n.seen && n.t > since && now - n.t <= SHOW_FRESH_MS).sort((a, b) => a.t - b.t);
  return { ones: fresh.slice(-SHOW_MOST), more: Math.max(0, fresh.length - SHOW_MOST), upTo: Math.max(Number(since) || 0, ...all.map((n) => n.t)) };
}

// --- how one is said ------------------------------------------------------------------------------------------------
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// a time as this device's clock reads it: '6:41 PM' today, 'Wed 6:41 PM' this week, 'Dec 17, 6:41 PM' before or after
export function clock(t, now = Date.now()) {
  const d = new Date(t), n = new Date(now);
  const h = d.getHours(), hm = `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
  if (d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate()) return hm;
  if (Math.abs(now - t) < 6 * 86400000) return `${DAYS[d.getDay()]} ${hm}`;
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${hm}`;
}
// (how long ago is said the way the whole site says it: src/when.mjs `ago`)

// who it is from, in a few words: 'kode · p-vs-np', or the presence's name
export const fromOf = (n) => (n?.kind === 'word' ? (n.name || 'your AI') : n?.where ? `kode · ${n.where}` : 'kode');
// whether opening it should take them to kode
export const inKode = (n) => typeof n?.kind === 'string' && n.kind.startsWith('kode.');

// → the sentence, for a notice the store kept (tidy's facts and its own `t`)
export function sayOf(n, now = Date.now()) {
  const at = (t) => clock(t, now);
  switch (n?.kind) {
    case 'kode.ask': return 'The coder is waiting for your answer.';
    case 'kode.limit':
      if (n.auto && n.until) return `The work reached your plan's limit. It carries on by itself at ${at(n.until)}.`;
      if (n.until) return `The work reached your plan's limit, which lifts at ${at(n.until)}.`;
      return 'The work reached your plan\'s limit.';
    case 'kode.paused':
      return n.why === 'ended' ? 'Keep going paused: the conversation could not be picked up.'
        : 'Keep going paused: three turns of its own failed in a row. Say something there to start it again.';
    case 'kode.net': return n.until ? `The connection dropped. Keep going tries again at ${at(n.until)}.` : 'The connection dropped.';
    case 'kode.done': return n.ok === false ? 'The coder\'s turn ended with an error. It is waiting for you.' : 'The coder finished its turn and is waiting for you.';
    case 'kode.slept': return n.from && n.to ? `Your computer slept from ${at(n.from)} to ${at(n.to)}. The work waited.` : 'Your computer slept while there was work to do. The work waited.';
    case 'kode.tell': case 'word': return String(n.text || '');
    default: return '';
  }
}
