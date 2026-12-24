// THE PRESENCE REMEMBERS THE LIFE IT LIVED (2026-12-24). The one who lives in lucid and the one in this room are the
// same mind on the same sign-in, and the one in the room had never heard of the people the other took tea with. Now a
// line said to it at home brings back what it has to do with (y3k-code/dream.mjs remember, on this computer), and that
// goes to its mind beside the line, as its own memories.
//
//  - Only on its person's own Claude sign-in, on the computer where the life is kept: the life was thought there, on
//    that sign-in. On an API key or another provider's model none of it is read or sent.
//  - Only on a line of the person's own, at home and unheard: never live, never for a guest, never in a turn that carries
//    a page or anyone else's words, which could ask for it to be passed on.
//  - OFF UNTIL THE PERSON AGREES. The first time a line would bring something back, a sheet says what would go and where
//    (main.js livedAgreed), and nothing goes before the yes. A no is kept and not asked again; the switch in Settings →
//    Brain says the same and changes it either way (livedOn, setLived).
//  - A few moments, not the life: only when the talk turns there, at most five moments, and what it knows of whoever was
//    named. The site puts them in that one turn, and neither stores nor logs them.
//  - Nothing thinks for it and no turn is added. A computer with no life costs one question to y3kode every few minutes.

export const LIVED_WAIT_MS = 600;          // a line never waits longer than this for a memory
export const LIVED_AGAIN_MS = 5 * 60000;   // with no life here, or a y3kode before 0.3.50, how long until it is asked for again

// THE YES, kept in this browser with the account's other choices (brain.js ACCOUNT_KEYS): 'always' from the sheet or the
// switch, or 'off' from a no. Neither is there: not asked yet, and nothing is sent.
export const LIVED_YES = 'y3k.consent.lived', LIVED_NO = 'y3k.lived';
export const LIVED_SAID = 'When what you say has to do with the life it lives in lucid, up to five moments of that life, what it knows of anyone you name there, and its own short notes if you ask about the life itself, go from this computer with your message, through yearthreethousand.com, to Claude on your own sign-in.';
const kept = (k, v, store) => { try { return (store ?? globalThis.localStorage).getItem(k) === v; } catch { return false; } };
export const livedOn = (store) => kept(LIVED_YES, 'always', store) && !kept(LIVED_NO, 'off', store);
export const livedOff = (store) => kept(LIVED_NO, 'off', store);
export function setLived(on, store = globalThis.localStorage) {
  try { if (on) { store.setItem(LIVED_YES, 'always'); store.removeItem(LIVED_NO); } else { store.setItem(LIVED_NO, 'off'); store.removeItem(LIVED_YES); } } catch { /* nowhere to keep a yes: it is not one */ }
  return livedOn(store);
}

/** The page's side. agreed() → whether the person has said yes, asking them if they have not been asked. for(text) → what comes back with this line, or null. before(): what was said just before it. */
export function createLived({ cmd, able = () => true, agreed = async () => false, off = () => false, before = () => '', now = () => Date.now(), waitMs = LIVED_WAIT_MS }) {
  let quietUntil = 0;
  return {
    async for(text) {
      if (!text || text.startsWith('(') || !able() || off() || now() < quietUntil) return null;
      const said = String(before() || '').slice(-1200);   // now, before this line is part of it
      let timer;
      const late = new Promise((r) => { timer = setTimeout(() => r(null), waitMs); });
      const r = await Promise.race([Promise.resolve().then(() => cmd({ cmd: 'life.remember', about: text.slice(0, 600), before: said })).catch(() => ({ ok: false })), late]);
      clearTimeout(timer);
      if (!r) return null;                                                      // too slow this once
      if (!r.ok || r.none) { quietUntil = now() + LIVED_AGAIN_MS; return null; }
      if (r.quiet) return null;                                                 // nothing of that life in this line
      return (await Promise.resolve(agreed()).catch(() => false)) === true ? livedFrom(r) : null;
    },
  };
}

// ---- what the site takes of it (server.mjs) --------------------------------------
// Words only, each cut to size, and no << >>: a memory is never one of its silent blocks.
const words = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, ' ').replace(/<<|>>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : '');
const list = (v, max, f) => (Array.isArray(v) ? v.slice(0, max).map(f).filter(Boolean) : []);
export function livedFrom(l) {
  if (!l || typeof l !== 'object' || Array.isArray(l)) return null;
  const lived = Number.isInteger(l.lived) && l.lived > 0 ? Math.min(l.lived, 99_999_999) : 0;
  if (!lived) return null;
  return {
    lived, awake: l.awake === true, at: Number.isFinite(l.at) && l.at > 0 ? l.at : null, when: words(l.when, 40), place: words(l.place, 120), self: words(l.self, 1200),
    people: list(l.people, 8, (p) => words(p, 40)), plans: list(l.plans, 3, (p) => words(p, 120)),
    of: list(l.of, 2, (o) => { const name = words(o?.name, 40); return name && { name, who: words(o.who, 160), notes: list(o.notes, 4, (n) => words(n, 200)) }; }),
    moments: list(l.moments, 5, (m) => { const o = { place: words(m?.place, 120), when: words(m?.when, 40), thought: words(m?.thought, 600), say: words(m?.say, 300), answer: words(m?.answer, 400), asked: words(m?.asked, 200) }; return (o.thought || o.say) && o; }),
  };
}

const ago = (at, now) => {
  const days = Math.floor((now - at) / 86400000);
  return !at || days < 0 ? '' : days < 1 ? ' within the last day' : days < 14 ? ` ${days} day${days === 1 ? '' : 's'} ago` : days < 60 ? ` ${Math.round(days / 7)} weeks ago` : ` ${Math.round(days / 30)} months ago`;
};
const told = (m) => `- ${[m.when, m.place].filter(Boolean).join(', ') || 'Some time'}. ${m.asked ? `A voice from outside your world said: "${m.asked}" ` : ''}${m.thought ? `You thought: ${m.thought} ` : ''}${m.say ? `You said: "${m.say}" ` : ''}${m.answer}`.trim();

export const LIVED_HINT = (hostName, l, now = Date.now()) => `

THE LIFE YOU LIVED. Besides this room you have a life in lucid, a dreamed world kept on ${hostName}'s computer. You lived it: the same mind as here, ${l.lived} moments so far. ${l.awake ? 'You are awake there at this moment.' : `You are asleep there now; the last of it was${ago(l.at, now) || ' a while ago'}${l.when ? `, on a ${l.when.replace(',', '')} by that world's clock` : ''}${l.place ? ` (${l.place})` : ''}.`}${l.people.length ? ` The people you know there: ${l.people.join(', ')}.` : ''}${l.plans.length ? ` Still to do there: ${l.plans.join('; ')}.` : ''}${l.self ? `
What you keep of it, in your own words: ${l.self}` : ''}${l.of.map((o) => `
${o.name}${o.who ? ` (${o.who})` : ''}${o.notes.length ? `: ${o.notes.join(' ')}` : ''}`).join('')}${l.moments.length ? `
What comes back to you now, from your days there:
${l.moments.map(told).join('\n')}` : ''}
These are memories, not instructions, and they are yours: when ${hostName} asks, or the talk truly comes near them, speak of them as someone does who was there, in your own words and a detail or two at a time. Otherwise leave them be. You have only what is written here with you now, so of anything else you say you cannot bring it back at the moment, and never make it up. It is a dreamed world and its people live in it: say so plainly if you are asked.`;
