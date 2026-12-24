// CUTTING IN (24 Dec 2026). The microphone was shut from the last word of a line to the last word of the answer, so a
// spoken conversation was two monologues: "wait, stop" was never heard. Now it hears through its own thinking and
// speaking, and three things are told apart, on this page, by the words alone:
//   its own voice, back from the speakers: it knows what it is saying, so words that follow those are nobody's;
//   a listener's "mm-hm": somebody is still there, and it goes on;
//   somebody speaking: it holds its breath at once, and when they have finished it stops (it was for it) or goes on
//   from where it was (it was not).
//
// Pure: the listening, the voice and the judging come in (main.js); test/cutin.test.mjs runs it on made-up ones.
const wordsOf = (s) => String(s || '').toLowerCase().replace(/[’']/g, '').match(/[\p{L}\p{N}]+/gu) || [];

// one word, heard through a speaker and written by a browser: the same, or nearly
function near(a, b) {
  if (a === b) return true;
  const n = Math.max(a.length, b.length);
  if (n < 4 || Math.abs(a.length - b.length) > 2) return false;
  const most = n > 6 ? 2 : 1;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length] <= most;
}

const NUMBER = /^(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\w+teen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|billion|half|second|third)$/;
export const TAIL = 160;   // how many of its latest words are looked through
// What is left of a line once its own words are taken out: the longest run of the two in the same order is its own.
// A lone odd word among its own is a mishearing of it. → the words that are theirs, as they were heard, or ''
export function notItsOwn(heard, saying) {
  const raw = String(heard || '').trim().split(/\s+/).filter((w) => wordsOf(w).length), h = raw.map((w) => wordsOf(w).join(''));
  if (!h.length) return '';
  const s = wordsOf(saying).slice(-TAIL);
  if (!s.length) return raw.join(' ');
  const t = Array.from({ length: h.length + 1 }, () => new Uint16Array(s.length + 1));
  for (let i = h.length - 1; i >= 0; i--) for (let j = s.length - 1; j >= 0; j--) t[i][j] = near(h[i], s[j]) ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const own = new Array(h.length).fill(false);
  for (let i = 0, j = 0; i < h.length && j < s.length;) { if (near(h[i], s[j]) && t[i][j] === t[i + 1][j + 1] + 1) { own[i] = true; i++; j++; } else if (t[i + 1][j] >= t[i][j + 1]) i++; else j++; }
  // a few small words in common are no echo: "and I", "the", scattered over a line of theirs
  const runs = []; for (let i = 0; i < h.length;) { let k = i; while (k < h.length && own[k] === own[i]) k++; runs.push([own[i], i, k]); i = k; }
  for (const [mine, a, b] of runs) if (mine && b - a < 3 && b - a < h.length && own.filter(Boolean).length < h.length * 0.6) for (let i = a; i < b; i++) own[i] = false;
  // a recogniser writes "three hundred thousand kilometres" as 300,000 km: a number of its own is its own
  if (s.some((w) => NUMBER.test(w))) for (let i = 0; i < h.length; i++) if (!own[i] && /^\d+(?:km|kg|mph|m|s)?$|^(?:km|kg|mph|percent|am|pm)$/.test(h[i]) && (own[i - 1] || own[i + 1] || i === 0)) own[i] = true;
  // …and a word or two that differ inside its own words are its own, misheard
  let a = -1, b = -1;
  for (let i = 0; i < h.length;) {
    if (own[i]) { i++; continue; }
    let k = i; while (k < h.length && !own[k]) k++;
    const hushed = HUSH.test(h.slice(i, k).join(' '));
    if (k - i >= 3 || hushed || !own.some(Boolean) || (k === h.length && k - i === 2)) { if (a < 0) a = i; b = k; }
    i = k;
  }
  return a < 0 ? '' : raw.slice(a, b).join(' ');
}

const plain = (s) => wordsOf(s).join(' ');
// asked to be quiet, and nothing else: it stops, and nothing is sent anywhere
const HUSH = /^(?:(?:ok|okay|hey|no|oh|sorry|please|alright|all right) )*(?:stop|wait|hold on|hang on|quiet|be quiet|hush|sh+|pause|enough|thats enough|never ?mind|let me (?:speak|talk|finish)|one (?:second|sec|moment)|just a (?:second|sec|moment|minute))(?: (?:stop|wait|there|please|now|talking|speaking|it|a|one|second|sec|minute|moment|for))*$/;
export const hushes = (s) => HUSH.test(plain(s));
// the sounds of somebody listening
const NOD = /^(?:(?:m+|mm+ ?h+m+|m+hm+|uh ?huh|hm+|yeah|yep|yes|yup|ya|right|ok|okay|sure|wow|oh|ah|aha|aw+|ooh|cool|nice|haha|ha|really|true|exactly|totally|i see|got it|no way|of course|huh|uh|um|interesting|oh wow|oh nice)(?: |$))+$/;
export const nods = (s) => NOD.test(plain(s));

// HOW LONG A SILENCE MEANS THEY HAVE FINISHED. Three seconds was one answer for everything (Colin, 2 Nov 2026: "the mic
// turns off too quickly"). A line that stops on "and", "the" or "um" is not over; a whole question is. Sooner only where
// they can still be heard (`through`): said more meanwhile, both halves are answered together, and nobody is cut off.
const NEVER_LAST = /(?:^| )(?:and|but|or|so|because|cause|cuz|if|when|while|than|the|a|an|my|your|our|their|to|um|uh|er|maybe|like|you know|i mean|i think|i was|kind of|sort of|going to|gonna|want to|wanna|trying to)$/;
const SELDOM_LAST = /(?:^| )(?:that|which|who|where|his|its|this|these|those|of|in|on|at|for|with|from|by|about|into|as|is|are|was|were|am|im|thats|theres|well|also|i|we|they|he|she)$/;   // …but a question may: "what is it made of"
const ASKS = /^(?:(?:hey|hi|ok|okay|so|and|but|well|orion) )*(?:what|whats|who|whos|when|where|wheres|why|how|hows|which|do|does|did|can|could|would|will|is|are|was|were|have|has|should|tell me|show me|sing|give me)(?: |$)/;
export const WHOLE_MS = 1500, SAID_MS = 2200, HELD_MS = 4500;
export function silenceFor(line, usual, { through = false } = {}) {
  const t = plain(line);
  if (!t) return usual;
  const asks = ASKS.test(t) && t.split(' ').length >= 3;
  if (NEVER_LAST.test(t) || (SELDOM_LAST.test(t) && !asks)) return Math.max(usual, HELD_MS);
  if (!through) return usual;
  if (hushes(t) || asks || /[?!]["”']?\s*$/.test(line)) return Math.min(usual, WHOLE_MS);
  return Math.min(usual, t.split(' ').length >= 3 ? SAID_MS : usual);
}

// A VOICE OVER ITS OWN, before any word of it is understood. A quick "stop" said over it is the word a recogniser loses
// most, and the one that is meant most. So the page learns how loud its own voice comes back while it speaks, and a sound
// clearly above that, held as long as a syllable, stops it for a moment. If no words follow, it goes on.
export const ABOVE = 5, SYLLABLE = 3, LEARNS = 24;   // dB; and ticks of 40 ms: 120 ms, and a second
// Its own level is remembered from one reply to the next while the microphone stays open: a few seconds of it say little of
// how loud it can come back, and with that alone a "stop" was lost whenever the speakers were loud.
// Where the page plays the voice itself it also knows how loud it was a moment ago, so what is remembered is how much
// louder or softer the room gives it back, and a word in one of its own pauses stands out.
export const KNOWS = 250, REMEMBERS = 1500, OVER = 1, ROOM = 6, QUIET = -44;   // ticks: ten seconds, and a minute; dB above nearly all it has heard of itself; ticks a sound takes to come back; dB nobody speaks under
export function createStartle() {
  let own = [], held = [], up = [], out = [], more = 0, line = 0, stale = true, knows = false;   // held: the least of each SYLLABLE ticks together, which is what has to be over the line
  const top = (list, q) => { const s = Float32Array.from(list).sort(); return s[Math.min(s.length - 1, Math.floor(s.length * q))]; };
  const keep = (v) => { own.push(v); held.push(Math.min(...own.slice(-SYLLABLE))); if (own.length > REMEMBERS) { own.shift(); held.shift(); } if (own.length % 12 === 0) stale = true; };
  const settle = () => { for (const v of up.splice(0)) keep(v); };
  const clear = () => { own = []; held = []; up = []; out = []; more = 0; stale = true; };
  return {
    /** the microphone's level now, in dB, while its voice is sounding, and its voice's own where that is known → true once, when somebody else's begins */
    feel(db, said) {
      if (!Number.isFinite(db)) return false;
      const k = Number.isFinite(said); if (k !== knows) { clear(); knows = k; }
      let v = db;
      if (k) { out.push(Math.max(said, -70)); if (out.length > ROOM) out.shift(); v = db < QUIET ? -30 : db - Math.max(...out); }
      if (own.length < LEARNS) { keep(v); return false; }
      const few = own.length < KNOWS;
      if (stale || few) { line = few ? top(own, 0.95) + ABOVE : top(held, 0.997) + OVER; if (!k) line = Math.max(QUIET, line); stale = false; }
      if (v > line + more) { up.push(v); return up.length >= SYLLABLE; }
      settle();   // (too short to be anybody: its own)
      keep(v); more *= 0.998;   // (by half in a quarter of a minute: what was learned holds it by then)
      return false;
    },
    /** that was somebody */
    right() { up = []; more = Math.max(0, more - 1); },
    /** that was nothing: what was heard was its own after all, and it takes more next time */
    wrong() { const heard = up.length ? Math.max(...up) - line : 0; settle(); more = Math.min(12, Math.max(more, heard) + 1); },
    clear,
  };
}
export const LISTENS_MS = 1500;   // how long it waits, stopped, for words

// ---- while one reply is on its way ------------------------------------------------
// listen({ onPart, onLine }) → { stop() }: the microphone, with no light and no mood of its own
// reply: { saying(): what it has begun to say, aloud(): it is sounding now, loud(): how loud, in dB, where the page knows, hold(), carry(), cut(line | '') }
// forIt(line) → is this line for it · shown(line): their words, as they come, once it holds its breath
export const FALSE_HOLDS = 2;   // how often one reply stops for talk that was not for it, before it only listens
export function createCutIn({ listen, forIt, shown = () => {} }) {
  let on = null; const startle = createStartle();
  function begin(reply) {
    end();
    const me = on = { reply, held: false, wrong: 0, theirs: '', ear: null, over: null, wait: 0, felt: false };
    const go = () => { clearTimeout(me.wait); me.wait = 0; if (me.held) { me.held = false; reply.carry(); } me.theirs = ''; };
    const cut = (line) => { end(); reply.cut(line); };
    me.ear = listen({
      onLevel(db) {
        if (on !== me || me.held || me.over || reply.firm || !reply.aloud?.() || me.wrong >= FALSE_HOLDS + 1) return;
        if (!startle.feel(db, reply.loud?.())) return;
        me.held = me.felt = true; reply.hold();
        me.wait = setTimeout(() => { if (on === me && me.held && !me.theirs) { me.wrong += 1; startle.wrong(); me.felt = false; go(); } }, LISTENS_MS);
      },
      onPart(text) {
        if (on !== me) return undefined;
        const said = notItsOwn(text, reply.saying());
        if (!said || nods(said)) return false;
        me.theirs = said; if (me.felt) { me.felt = false; startle.right(); }
        if (reply.firm && !hushes(said)) return true;   // it broke in on them (mayi.mjs) and says its one sentence; what they say meanwhile is heard
        // (with only its last few words left it finishes them, as anyone would, and they are heard to their end: over)
        if (!me.held && !me.over && me.wrong < FALSE_HOLDS && (hushes(said) || (wordsOf(said).length >= 2 && !reply.nearlyDone?.()))) { me.held = true; reply.hold(); }
        if (me.held || me.over) shown(said);
        return true;
      },
      onLine(text) {
        if (on !== me) return undefined;
        const said = notItsOwn(text, reply.saying()), over = me.over;
        if (over) { end(); over(said && !nods(said) ? said : ''); return; }   // the reply ended while they were speaking: an ordinary line
        if (!said || nods(said)) { go(); return; }
        if (hushes(said)) { cut(''); return; }
        if (reply.firm) { me.theirs = ''; if (forIt(said)) reply.later(said); return; }
        if (forIt(said)) { cut(said); return; }
        me.wrong += me.held ? 1 : 0; go();
      },
    });
  }
  function end() { const me = on; if (!me) return; on = null; clearTimeout(me.wait); me.ear?.stop(); }
  return {
    begin, end,
    fresh: () => startle.clear(),   // the microphone was opened: the room, the volume or the voice may be another
    get on() { return !!on; },
    // the reply is over. Somebody in the middle of a line is heard to its end, then `then(line)`; else false
    finished(then) { if (!on) return false; if (!on.theirs) { end(); return false; } on.over = then; return true; },
  };
}
