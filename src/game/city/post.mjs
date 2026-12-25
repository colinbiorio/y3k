// post.mjs — WHAT SOMEBODY CARRIES BETWEEN THE CITIES: the letters gods have given them (../../word-between.mjs), and those they have
// handed over, which stay in the city they were brought to (shelf.js). Kept on their own device, as all the gods keep of them is.
import { GOD_IDS } from '../../god-names.mjs';
import { CARRY_MAX, LEFT_MAX, LETTER_MAX, canWrite, homeOfGod } from '../../word-between.mjs';

export const POST_KEY = 'y3k.gods.post';
const one = (l) => (l && canWrite(l.from, l.to) && typeof l.text === 'string' && l.text.trim() ? { from: l.from, to: l.to, text: l.text.slice(0, LETTER_MAX), opened: l.opened === true, at: Number.isFinite(l.at) ? l.at : 0 } : null);
/** What is in the device's memory, none of it trusted to be whole. */
export function readPost(text) { let o = null; try { o = JSON.parse(text || 'null'); } catch { /* it begins empty */ } const rows = (v, n) => (Array.isArray(v) ? v : []).map(one).filter(Boolean).slice(-n); return { carry: rows(o?.carry, CARRY_MAX), left: rows(o?.left, LEFT_MAX) }; }

export function createPost(storage, now = () => Date.now()) {
  let P = null; const read = () => { try { return readPost(storage?.getItem(POST_KEY)); } catch { return readPost(null); } }; P = read();
  const keep = () => { try { storage?.setItem(POST_KEY, JSON.stringify(P)); } catch { /* a private window: they are carried until the page goes */ } };
  return {
    carried: () => P.carry, left: (home) => P.left.filter((l) => homeOfGod(l.to) === home), full: () => P.carry.length >= CARRY_MAX,
    waiting: (id) => P.carry.filter((l) => l.to === id),
    /** a god gives one: a new one to the same god takes the place of the old. → what is carried, or null (hands full, or no such way) */
    give(from, to, text) { const l = one({ from, to, text, at: now() }); if (!l) return null; const rest = P.carry.filter((x) => !(x.from === from && x.to === to)); if (rest.length >= CARRY_MAX) return null; P.carry = [...rest, l]; keep(); return l; },
    open(l) { if (!P.carry.includes(l)) return; l.opened = true; keep(); },
    hand(l) { if (!P.carry.includes(l)) return; P.carry = P.carry.filter((x) => x !== l); P.left = [...P.left, { ...l, at: now() }].slice(-LEFT_MAX); keep(); },
    /** what one of them wrote that this visitor has with them, or has brought: { to, text, there } */
    out: (id) => [...P.left.filter((l) => l.from === id).slice(-2).map((l) => ({ to: l.to, text: l.text, there: true })), ...P.carry.filter((l) => l.from === id).map((l) => ({ to: l.to, text: l.text, there: false }))].slice(-3),
    forget(id) { P.carry = P.carry.filter((l) => l.from !== id && l.to !== id); P.left = P.left.filter((l) => l.from !== id && l.to !== id); keep(); },
  };
}
/** Said while handing something over, without pressing anything: "I have a letter for you", "this is from Medjat". */
export const handing = (said, name) => { const s = String(said || '').toLowerCase(); return !/\?\s*$/.test(s) && (/\b(letter|roll|scroll|tablet|packet|parcel|message|note|scrap|potsherd|brick)\b.*\b(for you|from)\b/.test(s) || /\b(for you|here|brought|bring|have|carr(y|ied)|deliver\w*|sent|gave)\b.*\b(letter|roll|scroll|tablet|packet|parcel|message|note|word)\b/.test(s) || new RegExp(`\\b(this is|it is|it's|something|here).*\\bfrom ${name.toLowerCase()}\\b`).test(s)); };
