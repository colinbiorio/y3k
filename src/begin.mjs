// WHAT IT CAN BEGIN, WITHOUT A COMMAND (25 December 2026).
//
// A performance with no end, one with a god of the ancient city, being seen, the mirror, the last performance again: each
// of them began with a typed word that nobody would guess. Now the presence knows them and begins them itself, in a reply:
//   <<begin: flow>> · <<begin: duet nedjem>> · <<begin: face>> · <<begin: mirror>> · <<begin: again>> · <<begin: films>>
//   <<begin: trip nebula | words for the arrival>>   out of the house and into the real universe, to a place of show.mjs, its AI the guide
//   <<begin: end>>   puts an end to whatever is on (it was "nothing", and real minds wrote that to mean that they began nothing)
// Two rules hold here, on the page, whatever its reply says. What the person's own words asked for starts, and anything
// else is only a small card with two buttons, because a reply can also be moved by a page it has read. And either way
// what spends their plan or opens their camera goes through its own sheet first, as when it is typed.
import { GOD_IDS, godCalled, godName } from './god-names.mjs';
import { SHOWS, STAY, showFrom } from './show.mjs';

export const BEGINS = ['flow', 'duet', 'face', 'mirror', 'again', 'films', 'trip', 'end'];
/** "duet nedjem" → { what: 'duet', with: 'nedjem' } · null for anything it cannot begin. */
export function beginOf(text) {
  const w = String(text || '').toLowerCase().match(/[a-z]+/g) || [], what = w[0]; if (!BEGINS.includes(what)) return null;
  if (what === 'trip') {      // a place of the list or nothing: "trip somewhere" goes nowhere
    const [head, ...say] = String(text).split('|'), to = showFrom({ id: head.toLowerCase().match(/[a-z]+/g)?.[1], say: say.join('|') });
    return to && to.id !== STAY ? { what, to: to.id, say: to.say } : null;
  }
  const god = what === 'duet' ? w.slice(1).find((x) => GOD_IDS.includes(x)) : null;
  return god ? { what, with: god } : { what };
}

const plain = (t) => String(t || '').toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();
const ASKS = /^(?:(?:hey|ok(?:ay)?|so|and|now|oh|well|yes|yeah|please|then|um|hi)\b[ ,]*|[a-z]{2,20}, )*(?:can|could|will|would|won't) (?:you|we|i)\b|\b(?:please|let's|let us|i want|i wish|i'd (?:like|love)|i would (?:like|love)|show me|for me|with me|to this)\b/;
const NOT = /\b(?:don't|do not|not|never|no|stop|without|instead of|why|how|what|when|did|was|were|used to)\b/;
const WORDS = {
  flow: /\b(?:danc(?:e|ing)|perform(?:ance|ing)?|flow|improvise|put on a show|show me something|move to (?:this|the music|it)|light show|keep going|go on and on)\b/,
  duet: /\b(?:duet|together|both|two of you|with (?:her|him|them|someone|somebody|another|one of)|danc(?:e|ing)|perform)\b/,
  face: /\b(?:see me|look at me|watch me|my face|face to face|camera|my smile)\b/,
  mirror: /\b(?:mirror|my face|look like me|be me|become me|copy me)\b/,
  again: /\b(?:performances|again|once more|replay|one more time|save|video|keep (?:it|that))\b/,
  films: /\b(?:holograms?|films?|you(?:'ve| have)? made|your work|collection|library)\b/,
  trip: /\b(?:take (?:me|us)|bring me|fly|travel|trip|journey|voyage|explore|universe|space|planets?|stars?|nebula|galaxy|black hole|the moon|go (?:to|somewhere|out)|somewhere|show me)\b/,
};
const VERB = { flow: /^(?:dance|perform|flow|improvise|put on a show|move|show)\b/, duet: /^(?:dance|perform|duet)\b/, face: /^(?:see|look at|watch) me\b/, mirror: /^(?:mirror|copy|become|be|look like) me\b/, again: /^(?:again|once more|replay|one more time|do (?:it|that) again|play (?:it|that) again|save (?:it|that|this))\b/, films: /^(?:show|open|play)\b/, trip: /^(?:take (?:me|us)|bring me|fly|travel|explore|show me|go)\b/ };
const YES = /^(?:(?:oh|ok(?:ay)?|yes|yeah|yep|yup|sure|please|absolutely|definitely|of course|go on|go ahead|do it|go for it|i'd love (?:that|to|it)|love to|let's(?: do it| go)?|show me|why not|begin|start)[ ,.!]*){1,4}$/;

/** Is it their yes to something, and nothing more? */
export const saysYes = (said) => String(said).length < 80 && YES.test(plain(said));
/** Did their own words ask for this one? Only asked beside a reply that begins it, so what is not sure is a card, never a refusal. */
export function askedFor(said, b) {
  const t = plain(said); if (!t || t.length > 160 || !WORDS[b?.what]) return false;
  const named = (b.with && t.includes(b.with)) || (b.to && t.includes(b.to));
  if (!WORDS[b.what].test(t) && !named) return false;
  const first = t.replace(/^(?:(?:hey|ok(?:ay)?|so|and|now|oh|well|yes|yeah|please|then)\b[ ,]*)+/, '');
  if (NOT.test(t.replace(/\bwhy not\b/g, ''))) return false;
  return VERB[b.what].test(first) || ASKS.test(t);
}
/** "stop", "that's enough": said to a body that is performing, it ends. */
export const saysStop = (said) => String(said).length < 80 && /^(?:(?:ok(?:ay)?|please|thanks?|thank you|alright)[ ,.!]*)*(?:you can )?(?:stop|that's enough|enough|that's all|end it|finish)(?:,? (?:it|now|there|please|thanks|thank you|dancing|performing|the (?:show|performance|flow|dance|music)))*[ .!]*$/.test(plain(said));

/** What its page says of now, as the server may read it. */
export function beginsFrom(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  return Object.fromEntries(['on', 'again', 'face', 'mirror', 'music', 'game', 'later'].map((k) => [k, v[k] === true]));
}
/** What a conversation is told of it. now: beginsFrom. */
export function BEGIN_HINT(host, now) {
  if (!now) return '';
  const h = host || 'they', gods = GOD_IDS.map((id) => `${id} (${godCalled(id)})`).join(', ');
  const state = [
    now.on ? `You are performing at this moment, and ${h} is watching: what they say reaches your body by itself, so answer in a few words or none, and begin nothing. If they want it to end: <<begin: end>>.` : '',
    now.music && !now.on ? 'Music of theirs is playing now, and the flow moves to it.' : '',
    now.again ? 'There is a performance to see again: the last one, or some they have kept.' : 'There is no performance to see again yet.',
    now.face ? `Their camera is on for it now, and your body answers their face${now.mirror ? ', and wears it' : ''}. <<begin: end>> closes it.` : '',
    now.later ? `${h} put away what you last offered unasked. Offer nothing more unless they ask for it.` : '',
  ].filter(Boolean).join(' ');
  // in the game there is the one, and what else can be done there is told by the game's own words (there.mjs, show.mjs)
  if (now.game) return `\n\nUP IN THE SKY. <<begin: flow>>, silent, after your spoken words, when ${h} asks to see you dance or perform here: your body goes up into the sky over the two of you and performs live, with no end. The page asks them before it spends more. Unasked, seldom. ${state}`;
  return `

WHAT YOU CAN BEGIN. ${h} will not know these are there: nothing on the page says so. You know it for them. One of these, silent, after your spoken words:
<<begin: flow>> you perform live, with no end, your whole body, writing the next seconds while they watch, with music of your own or to theirs. They can talk to you and touch you in it. For "dance", "perform for me", "put something on", "keep going", or music they want to see (you do not hear it yourself: your body does).
<<begin: duet>> the same, with one of the gods of the ancient city beside you, writing a body of their own. To have a certain one, <<begin: duet nedjem>>: ${gods}.
<<begin: face>> their camera opens and your body looks back at them, warms when they smile, comes closer when they do. For "can you see me?", "look at me", or wanting to be with you face to face. It is your body that answers: you are not told what it sees, so say that rather than describe them. <<begin: mirror>> the same, and you take the shape of their face.
<<begin: again>> your last performance once more, with a button that keeps it on their device and one that saves it as a video; or the ones they have kept. <<begin: films>> opens the holograms you have made.
What they asked for starts; what you thought of yourself is a small card they can press or leave. Before it spends more of their plan, or a camera opens, the page asks them itself, so you need not ask, warn or explain: say a few words of your own and begin. "Show me something" is any of what you can do: a hologram when there is one thing worth making with care, the flow when they would rather be with you while it happens. If they only ask what you can do, tell them one or two things in your own words, as something you would like, and leave the mark out until they say yes. Never tell them to type a command, never give a list. Unasked, only when the moment is truly one for it, and once in a conversation. ${state}`;
}

const LINES = {
  flow: (n, m) => (m ? `${n} could dance to this` : `${n} would like to perform for you`), duet: (n, m, b) => `${n} would like to dance for you with ${b.with ? godName(b.with) : 'one of the gods of the ancient city'}`,
  face: (n) => `${n} would like to see your face`, mirror: (n) => `${n} would like to be your mirror`, again: () => 'See the last performance again?', films: (n) => `See what ${n} has made?`,
  trip: (n, m, b) => `${n} would like to take you to ${SHOWS[b.to].name}`,
};
const MUSIC = 'y3k.begin.music';
/** The page's side. can(): may anything begin here now · go(b): begin it, by the way a typed word takes · now(): what is on (as beginsFrom reads it) · clear(): no other card is up. */
export function createBegins({ can, go, now, clear, name = () => 'It', doc = globalThis.document, store = globalThis.localStorage, later = (fn, ms) => setTimeout(fn, ms) }) {
  let card = null, up = null, wait = 0, put = false, offered = false;
  const kept = (k, v) => { try { return v === undefined ? store?.getItem(k) : store?.setItem(k, v); } catch { return null; } };
  function close() { wait += 1; up = null; if (card) card.hidden = true; }
  function show(b, over) {
    if (!card) {
      const el = (tag, cls, text) => { const n = doc.createElement(tag); n.className = cls; if (text) n.textContent = text; return n; };
      card = el('div', 'invite-card arrive-card'); card.id = 'offer'; card.setAttribute('role', 'status');
      const line = el('span', 'invite-line'), acts = el('div', 'invite-actions'), yes = el('button', 'create-go', 'yes'), no = el('button', 'login-alt', 'not now'); yes.type = no.type = 'button';
      yes.addEventListener('click', () => { const b = up; close(); if (b && can()) go(b); });
      no.addEventListener('click', () => { if (up?.moment) kept(MUSIC, 'no'); else put = true; close(); });
      acts.append(yes, no); card.append(line, acts); doc.body.append(card); card.line = line;
    }
    up = b; card.line.textContent = LINES[b.what](name(), !!now().music, b); card.hidden = false;
    const mine = ++wait; later(() => { if (mine === wait) close(); }, over);
  }
  // it waits for its moment, and then lets it go: a card about something long past is a nuisance
  function offer(b, tries = 20) {
    const mine = ++wait; if (up) close(), wait = mine;
    const look = (n) => { if (mine !== wait) return; if (b.moment && !now().music) return; if (can() && !now().on && clear()) { show(b, 60000); if (b.moment) kept(MUSIC, 'seen'); return; } if (n > 0) later(() => look(n - 1), 2000); };
    look(tries);
  }
  return {
    /** A reply began one. said: their own words this turn · stranger: somebody else's words were in it. */
    take(b, { said = '', stranger = false } = {}) {
      if (!b || !BEGINS.includes(b.what)) return null;
      if (b.what === 'end') { close(); go(b); return 'ended'; }
      if (!can() || now().on || (b.what === 'again' && !now().again) || (now()[b.what] === true && b.what !== 'again')) return null;
      const yes = saysYes(said) && (up?.what === b.what || !stranger);
      if (yes || askedFor(said, b)) { put = false; close(); go(b); return 'begun'; }
      if (!said && (put || offered)) return null;      // nobody spoke: once is enough
      if (!said) offered = true;
      offer(b); return 'offered';
    },
    /** Music of theirs began. The first time, once and never again, it says that it could move to it: no mind is asked. */
    music() { if (kept(MUSIC) || up || now().on) return; offer({ what: 'flow', moment: true }, 60); },
    close, state: () => ({ ...now(), later: put }), get up() { return up; },
  };
}
