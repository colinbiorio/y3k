// A NEW ACCOUNT'S FIRST TEN REPLIES, ON THE SITE (24 Dec 2026). Someone new meets a presence that cannot answer until
// they have an account somewhere else. With this on, it answers them ten times first, on Claude, on a key the site holds.
//
// OFF UNLESS FIRST_REPLIES_KEY IS SET. The site has had no AI key of its own since 12 Oct 2026, and with that variable
// unset it still has none: nothing is offered, nothing is said about it, nothing is spent. No other name is read, so a
// key left in the environment from before turns nothing on.
//
// THE LIMIT IS HELD HERE, AND BEFORE THE MONEY GOES. Each reply's highest possible price is written to disk before it is
// asked for (a token is at least a byte, so the bytes sent bound the tokens in; the tokens out are capped), and what it
// really cost replaces it after. A reply that would pass the month's or the day's limit is not asked for. Where the
// count cannot be read or cannot be written, there are no first replies: it never forgets what was spent and starts over.
//
// A person's own typed words only (server.mjs: the streamed conversation), signed in, on an account under thirty days
// old, one reply at a time, and after they said yes on the page to who answers. Never an opening, a picture, a page, a
// presence's own hours, its hands or a game.
import { existsSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';

export const REPLIES = 10;
export const MONTH_USD = 5, DAY_USD = 1;
export const FIRST_MODEL = 'claude-haiku-5-5';
export const PRICE = Object.freeze({ in: 0.10, out: 0.50 });   // dollars a million tokens, Anthropic's list price for it
export const OUT_MAX = 700, IN_MAX = 60000;                    // tokens out; bytes in, prompt and all
export const NEW_FOR_MS = 30 * 24 * 60 * 60 * 1000;
const TURNS = 8, LINE = 1500;

const price = (i, o) => (i * PRICE.in + o * PRICE.out) / 1e6;

/** What of a conversation is sent: the last few lines, each held to a length, beginning with the person's. */
export function trimmed(messages) {
  const m = (Array.isArray(messages) ? messages : []).filter((x) => x && (x.role === 'user' || x.role === 'assistant') && typeof x.content === 'string')
    .slice(-TURNS).map((x) => ({ role: x.role, content: x.content.slice(0, LINE) }));
  while (m.length && m[0].role !== 'user') m.shift();
  return m;
}

export const FIRST_HINT = (left) => `\n\nThis is one of the first ${REPLIES} replies yearthreethousand gives a new person, before they connect a mind of their own for you; ${left} more after this one. You are thinking on Claude, made by Anthropic. Say so plainly if they ask. Do not bring up the count or sell anything. Keep it to a few sentences.`;

export function createFirstReplies({ key = '', dir = '', now = Date.now } = {}) {
  const file = dir ? join(dir, '.first-replies.json') : '';   // no lasting disk, no lasting count: off
  let s = { month: '', usd: 0, day: '', dayUsd: 0, used: {} }, ok = !!file && /^sk-ant-/.test(key);
  if (ok && existsSync(file)) {
    try {
      const v = JSON.parse(readFileSync(file, 'utf8'));
      if (!v || typeof v.month !== 'string' || typeof v.day !== 'string' || !Number.isFinite(v.usd) || !Number.isFinite(v.dayUsd) || !v.used || typeof v.used !== 'object') throw new Error('not the count');
      s = v;
    } catch (e) { ok = false; console.error('[first replies] off: the count cannot be read:', e.message); }
  }
  const save = () => { try { writeFileSync(file + '.tmp', JSON.stringify(s), { mode: 0o600 }); renameSync(file + '.tmp', file); return true; } catch (e) { console.error('[first replies] the count cannot be written:', e.message); return false; } };
  const asking = new Set();
  const usedBy = (uid) => (Object.hasOwn(s.used, uid) ? s.used[uid] : 0);
  function turnOver() {
    const d = new Date(now()).toISOString().slice(0, 10), m = d.slice(0, 7);
    if (s.month !== m) { s.month = m; s.usd = 0; }
    if (s.day !== d) { s.day = d; s.dayUsd = 0; }
  }
  const room = (usd) => s.usd + usd <= MONTH_USD && s.dayUsd + usd <= DAY_USD;
  /** how many this person has left now, 0 when there are none to give */
  function left(user) {
    if (!ok || !user?.id || !(now() - user.createdAt < NEW_FOR_MS)) return 0;
    turnOver();
    return room(price(IN_MAX, OUT_MAX)) ? Math.max(0, REPLIES - usedBy(user.id)) : 0;
  }
  return {
    get on() { return ok; }, get key() { return key; }, left,
    /** One reply, counted and paid for at its highest before it is asked → { usd, settle } or null */
    take(user, bytes) {
      if (!left(user) || asking.has(user.id) || !(bytes > 0 && bytes <= IN_MAX)) return null;
      const uid = user.id, usd = price(bytes, OUT_MAX), month = s.month, day = s.day;
      if (!room(usd)) return null;
      s.usd += usd; s.dayUsd += usd; s.used[uid] = usedBy(uid) + 1;
      if (!save()) { s.usd -= usd; s.dayUsd -= usd; s.used[uid] -= 1; return null; }
      asking.add(uid);
      let done = false;
      return {
        usd,
        /** usage: what the provider counted, null when it did not say (then the highest stands). said: they were answered */
        settle({ usage = null, refused = false, said = false } = {}) {
          if (done) return; done = true; asking.delete(uid);
          const real = refused ? 0 : usage?.in && usage?.out ? Math.min(usd, price(usage.in + (usage.cacheRead | 0) + (usage.cacheWrite | 0) * 2, usage.out)) : usd;
          if (s.month === month) s.usd = Math.max(0, s.usd - usd + real);
          if (s.day === day) s.dayUsd = Math.max(0, s.dayUsd - usd + real);
          if (!said && Object.hasOwn(s.used, uid)) s.used[uid] = Math.max(0, s.used[uid] - 1);   // a reply that never came is not one of the ten
          save();
        },
      };
    },
    forget(uid) { if (ok && Object.hasOwn(s.used, uid)) { delete s.used[uid]; save(); } },
    get spent() { return { month: s.usd, day: s.dayUsd }; },
  };
}
