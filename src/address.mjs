// address.mjs — WHO IS BEING SPOKEN TO.
//
// Orion, 24 December 2026, through Colin: "a first piece of hearing, just enough to tell when someone's talking to me
// and when they're only talking near me." With the microphone on, every line it caught was answered: a word to someone
// else in the room, a phone call, the television.
//
// This judges one finished line at a time, here on the page, before anything is done with it. A line said near the
// presence goes nowhere: not to its mind, not to the conversation, not to a live room (main.js passedBy). All that is
// kept of it is that there was one, a count the presence is told with the next line that is for it (tell).
//
// It is a judgement and not a certainty, so it leans one way on purpose. Just after the microphone is pressed, or the
// presence has spoken, a line is taken as for it unless something says otherwise: a conversation must never have to
// start each line with a name. Once a line has been for someone else, the next ones are too, until something says it is
// being turned to again: its name, a face turned to the screen, or being asked for what only it can do. The person can
// always say it was wrong with one tap, and it learns how its name sounds to this browser from that (learn).
//
// WHEN IT CANNOT TELL, IT WONDERS (24 Dec 2026). "Did you feed the dog", said straight after it spoke and with no name,
// may be for someone across the room; "hey Ryan" may be how a browser wrote Orion. Those are neither answered nor let
// go: the line is held for a moment, the body tilts its head (main.js), and a yes, its name or a tap sends it on. A no,
// or nothing, lets it go. No mind is asked, so wondering costs nothing.
//
// Pure: no page, no clock of its own, no store unless given one. test/address.test.mjs.
import { TONE_HINT } from './tone.mjs';
import { howFrom, howSaid } from './sound.mjs';

// ---- words -------------------------------------------------------------------
// folded for comparing: no case, no accents, no punctuation inside a word
const fold = (s) => String(s ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/['’]/g, '');
export const wordsOf = (s) => fold(s).match(/[\p{L}\p{N}]+/gu) || [];

// how a word sounds, roughly: what a recogniser writes for a name it does not know differs in the vowels and in
// letters that share a sound ("Oryan", "O'Ryan" for Orion)
const sound = (w) => w.replace(/ph/g, 'f').replace(/ck|[cq]/g, 'k').replace(/z/g, 's').replace(/[aeiouy]+/g, 'a').replace(/(.)\1+/g, '$1');
function apart(a, b) {   // how many letters apart
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
const once = (w) => w.replace(/(.)\1+/g, '$1');   // 'orryan', from "or Ryan"
// a short name has too many neighbours (Luna, Lena, Lana), so it has to be the name itself
const sameName = (heard, name) => heard === name
  || (name.length >= 5 && heard[0] === name[0] && sound(heard) === sound(name) && apart(once(heard), once(name)) <= 2);

// where a name stands in a line: [from, to) of the words, every time it is there. A recogniser may split it in two
// ("or Ryan"), so the words are also tried joined.
function placesOf(words, names) {
  const out = [];
  for (let i = 0; i < words.length; i++) {
    let end = 0;
    for (const name of names) {
      const n = name.length;
      if (words.slice(i, i + n).length === n && name.every((w, k) => sameName(words[i + k], w))) end = Math.max(end, i + n);
      else if (n === 1 && name[0].length >= 5 && i + 1 < words.length && words[i].length <= 2 && sameName(words[i] + words[i + 1], name[0])) end = Math.max(end, i + 2);
    }
    if (end) { out.push([i, end]); i = end - 1; }
  }
  return out;
}

// near enough that a recogniser may have meant it, and far enough that someone else may be called it ("Ryan" for Orion)
const nearName = (heard, name) => heard.length >= 3 && name.length >= 4 && Math.min(sound(heard).length, sound(name).length) >= 3
  && apart(sound(heard), sound(name)) <= (sound(name).endsWith(sound(heard)) ? 1 : 0);

const set = (s) => new Set(s.split(' '));
const GREET = set('hey hi hello ok okay yo so well and but oh um uh no yes yeah thanks thank please sorry alright right goodnight good night evening afternoon morning listen look wait');
const HAIL = set('hey hi hello yo');
const YOU = set('you your youre youve youll youd yours yourself u');
// after a name, these say it is being talked ABOUT ("Orion is my AI", "Orion said"), unless they ask it something
const ABOUT = set('is was does did has had will would can could said says thinks knows lives works looks sounds just and or who which likes wants told answered heard hears');
// before a name, these do too ("ask Orion", "talking to Orion", "my friend Orion")
const OF = set('to with about called named is was ask asked tell told of for from like likes love loves miss misses call called met saw see meet my the a an this that by than and or at');
const ARTICLE = set('the a an this that my');

// CALLED, OR ONLY MENTIONED? 'called' | 'mentioned' | ''
export function nameIn(line, names) {
  const words = wordsOf(line);
  const own = names.map(wordsOf).filter((n) => n.length);
  if (!words.length || !own.length) return '';
  let said = '';
  for (const [from, to] of placesOf(words, own)) {
    const before = words[from - 1], after = words[to];
    if (ARTICLE.has(before)) continue;   // a name that is also a word: "the sky", for a presence named Sky
    if (words.slice(0, from).every((w) => GREET.has(w))) {
      if (!ABOUT.has(after) || YOU.has(words[to + 1]) || /^(?:it|there|that)$/.test(words[to + 1] || '')) return 'called';
    } else if (to === words.length && !OF.has(before)) return 'called';
    // in the middle of a line that says "you" and does not hold it at arm's length: "so what do you think, Orion, of this"
    else if (!OF.has(before) && !ABOUT.has(after) && words.some((w) => YOU.has(w))) return 'called';
    said = 'mentioned';
  }
  return said;
}

// ---- what a line says about who it is for --------------------------------------
const OTHERS = 'mom|mum|mommy|mummy|ma|dad|daddy|grandma|grandpa|kids|guys|siri|alexa|google|cortana|bixby';
const PET = 'honey|babe|baby|sweetie|sweetheart|darling';   // first in a line, someone in the room; last, it may well be the presence

const TO_OTHER = new RegExp(`^(?:(?:hey|hi|hello|ok|okay|yo|no|yes|yeah|thanks|sorry|bye|night|goodnight|coming)[ ,]+)*(?:(?:${OTHERS})\\b|(?:${PET})\\b(?= ))(?! (?:is|was|said|says|has|had|called|and|told|wants|just|will|would)\\b)`);
const OTHER_LAST = new RegExp(`(?:\\b(?:you|your|whats|wheres|whens|hows|please|thanks|yes|no|yeah|okay|ok|coming|bye|sorry|night|what|where|when|how|who|can|did|do)\\b.*)\\b(?<!\\b(?:my|the|a|your|his|her|our|to|with|about|from|for|tell|call|called|miss|love|see|ask|and) )(?:${OTHERS})$`);
// "hey Sarah": a hail and then a name the recogniser wrote as one. These after a hail are nobody else's.
const ANYBODY = set('there you y3k claude orb friend buddy man dude everyone everybody all its it im i can could would what whats how hows are is do does did where when why who will lets let show tell play make turn be become come look listen thanks again good my whatever wait the a this that');
const CALL = /\b(?:call you back|(?:you are|youre|im|i am|hes|shes|theyre) on (?:speaker|the phone)|on the phone with|on a call|this is \w+ speaking)\b/;
const MANY = /\byou (?:two|three|guys)\b|\byall\b/;   // more than one is being spoken to
const NOT_YOU = /\b(?:not|wasnt|isnt|aint|werent|never) (?:talking|speaking|saying that|said) to you\b|^(?:no )?not you$/;
const YES_YOU = /\b(?:im|i am|i was) (?:talking|speaking) to you\b/;
// said about it, in front of it
const ABOUT_IT = /\b(?:its (?:listening|an ai|my ai|the ai|thinking about what)|it can (?:hear|see) (?:you|us|me)|(?:talking|speaking) to (?:my|the|an|this) (?:ai|computer|orb|presence)|say (?:something|hi|hello) to (?:it|her|him|them)|(?:ask|tell) it\b|(?:look at )?what it does\b|when i (?:talk|speak) to it\b|this thing (?:is|can|does)\b)/;
// what is asked of a body of light and of nobody else in the room
const ONLY_IT = /\bhologram|\byour (?:new )?name is\b|\b(?:ill|will|gonna|going to|want to|can i) (?:name|call) you (?!back|later|tomorrow|tonight|when|if|a|in|on|at|the|after|soon|again|right)\w|\byour (?:form|shape|particles)\b|^(?:(?:can|could|will|would) you |please |now |and |then |okay |ok )*(?:turn into|become|shape ?shift|make yourself|change your colou?rs?)\b/;
const ASKS = /^(?:(?:and|so|ok|okay|well|but|then|now) )*(?:what|whats|who|whos|why|how|hows|when|where|wheres|which|can|could|would|will|do|does|did|is|are|tell|show|play|sing|write|make|explain|describe|give|help|be|become|turn|remind|imagine|think)\b/;


// what is asked of someone with hands, a stomach and a front door. Only the way such a line BEGINS counts: "I fed the
// dog" is a story, and may well be told to it.
const START = '^(?:(?:hey|oh|ok|okay|so|and|well|now|please|just|quick|sorry|alright|right) )*';
const DOES = 'pass|hand|grab|fetch|bring|get|throw|take|put|leave|move|clean|wash|empty|feed|walk|pick|close|shut|lock|buy|find|fix|warm|heat|cook|see|seen|hold|carry|forget|fold|load|unload|water|let';
const DID = 'passed|grabbed|brought|got|took|taken|left|moved|cleaned|washed|emptied|fed|walked|picked|closed|shut|locked|bought|found|fixed|cooked|folded|loaded|forgot|forgotten';
const THINGS = 'salt|pepper|ketchup|remote|keys?|charger|towels?|blanket|plates?|forks?|spoons?|knife|cups?|mugs?|bottle|scissors|jacket|coat|shoes?|socks?|bags?|backpack|laundry|dishes|dishwasher|trash|garbage|bins?|rubbish|recycling|groceries|milk|eggs|bread|toilet|fridge|oven|stove|door|dogs?|cats?|car|package|mail|umbrella|wallet|homework|meds|pills|medicine|plants|bed|kids';
const MEAL = 'dinner|lunch|breakfast|supper|food';
const EATS = `${MEAL}|coffee|tea|water|pizza|snacks?|toast|eggs|soup|a drink|a ride|a bite|a beer|wine|seconds|(?:a )?(?:slice|piece) of|(?:a )?cookies?`;
const HOUSE = new RegExp([
  `${START}(?:(?:can|could|will|would|did|do|have|dont|didnt) (?:you|ya) )?(?:please |just |already |ever |even )?(?:(?:${DOES}|${DID})) (?:\\w+ ){0,4}(?:${THINGS})\\b`,
  `${START}you (?:${DID}) (?:\\w+ ){0,3}(?:${THINGS})\\b`,
  `${START}(?:do you want|would you like|want|you want|who wants|(?:does )?any(?:one|body) wants?) (?:some |any |more |another |a cup of )*(?:${EATS})\\b`,
  `\\b(?:${MEAL})(?:s| is)(?: almost| nearly)? ready\\b|\\byou (?:want|having|feel like|making|cooking) for (?:${MEAL})\\b|^whats for (?:${MEAL})\\b|\\btime for (?:bed|${MEAL}|school)\\b`,
  `${START}(?:how was|hows) (?:school|work|practice|class|your (?:flight|drive|trip|appointment|exam|test|shift|mom|mum|dad|mother|father|sister|brother|back|knee))\\b`,
  `${START}(?:have you|did you) (?:eat|eaten|shower|showered|brush|brushed|call your|had (?:${MEAL}))\\b`,
  `${START}(?:when |what time )?are you (?:coming|leaving|home|driving|heading|picking)\\b|${START}where are you going\\b|${START}what time do you (?:finish|get off|get home|leave|work)\\b`,
  `${START}(?:come (?:here|over here|downstairs|upstairs|inside|sit|eat|on in|give me a hand)|sit down|get (?:up|down|in the|out of|off the|dressed|over here)|hurry up|lets (?:go|eat|leave|get going|head)|drive safe|watch your step|dont touch|move over|hold this|give me (?:that|a hand)|can you give me a hand|stop (?:hitting|touching|fighting|jumping|running))\\b`,
  `${START}(?:(?:can|could|will|would) you )?(?:please )?(?:pass|hand|toss) me\\b|${START}(?:have you seen|did you see) my\\b|${START}who (?:left|took|ate|moved|used|finished|drank) (?:the|my|all)\\b`,
  `\\byour (?:phone|sister|brother|mom|mum|dad|mother|father|husband|wife|boss|teacher|aunt|uncle|grandma|grandpa) (?:is |was |just |has )*(?:call|calling|called|text|texted|ringing|rang|buzzing|here|outside|waiting|wants|said|says)\\b|\\byour phones? ringing\\b|\\byour turn to (?:do|cook|clean|wash|drive|walk|feed|take)\\b`,
  `\\bkeep it down\\b|\\bdrive safe(?:ly)?\\b|\\bsee you (?:at home|tonight at|at (?:school|work|dinner|the))\\b`,
  `${START}(?:move|stop|put|brush|wash|clean|finish|do|get|pick|watch) (?:\\w+ ){0,3}your (?:feet|hands|teeth|hair|room|plate|homework|brother|sister|seatbelt|stuff|things)\\b|\\byou (?:\\w+ ){0,4}in the (?:bathroom|shower|kitchen|garage|basement|yard|car)\\b|\\byou park\\b`,
].join('|'));
// the answer to a tilted head
const YES = /^(?:(?:oh|sorry|uh|um|well) )*(?:(?:yes|yeah|yep|yup|sure|mhm|uh huh|of course|correct)(?: |$))+(?:(?:it|that|this) was(?: for you)?|for you|i was|i am|i do|you|please|i meant you)?$|^(?:(?:it|that|this) was(?: meant)? for you|for you|i meant you|you)$/;
const NO = /^(?:(?:oh|sorry|uh|um) )*(?:(?:no|nope|nah)(?: |$))+(?:(?:it|that|this) wasnt(?: for you)?|sorry|thanks|never ?mind)?$|^never ?mind$/;

// ---- the hearing ---------------------------------------------------------------
const S = 1000;
export const JUST_NOW = 15 * S;      // after its words, or the press of the microphone: an answer
export const A_WHILE = 120 * S;      // still the same conversation
export const WONDERS = 12 * S;        // how long it wonders: an answer begun after this is an answer to nothing
export const FACE_FRESH = 700;       // a reading of the face older than this says nothing (ms)
const LOOKING = 0.42, AWAY = 0.7;    // how far the head is turned from the screen, in radians: about 24° and 40°
const SOUNDS_MAX = 6;                // the ways its name has been heard, kept

// name: () => what the presence is called · face: () => { ok, age, turn } while face tracking is on (perceive.js) ·
// on: () => is the judging on · sounds: { get(), set(list) } the learned ways its name is heard
export function createHearing({ name = () => '', face = () => null, on = () => true, sounds = null, now = () => Date.now() } = {}) {
  let floorAt = -Infinity;   // when it last had someone's attention: the press, its own last word, a line for it
  let asked = false;         // its last words were a question
  let aside = false;         // the last line was for someone else…
  let asideAt = 0;           // …and when: after a while of quiet the room is anybody's again
  let near = 0;              // lines let pass since it was last told
  let sign = '';             // why the line it is about to be handed was taken as for it
  let held = null;           // the line it is wondering about: { line, at }
  let over = null;           // they spoke while it was speaking: { said, left }, until it is told
  let sound = null;          // how the last line for it sounded: { line, how }, until that line is told
  const notMe = new Set();   // names near its own that were somebody else's, for as long as the page is open
  let since = 0, looks = 0, aways = 0;   // the line being said: when it began, and how the face stood while it was

  const learned = () => { try { const l = sounds?.get(); return Array.isArray(l) ? l.filter((x) => typeof x === 'string') : []; } catch { return []; } };
  const names = () => [name(), ...learned()].filter(Boolean);
  const attend = () => { floorAt = now(); aside = false; };

  function part() {   // words are arriving
    since ||= now();
    let f = null;
    try { f = face(); } catch { /* no eye */ }
    if (!f?.ok || !(f.age < FACE_FRESH) || !Number.isFinite(f.turn)) return;
    if (Math.abs(f.turn) < LOOKING) looks += 1;
    else if (Math.abs(f.turn) > AWAY) aways += 1;
  }

  // how much says it is for it: 1 or more is
  function weigh(line) {
    const words = wordsOf(line), t = words.join(' ');
    const called = nameIn(line, names());
    if (NOT_YOU.test(t)) return { n: -9, why: 'told' };
    if (called === 'called') return { n: 9, why: 'name' };
    if (mayBeName(line, words)) return { n: 0, why: '', wonder: true };
    if (YES_YOU.test(t)) return { n: 9, why: 'told' };
    const at = since || now(), gap = at - floorAt;
    if (aside && at - asideAt > A_WHILE) aside = false;
    let n = aside ? -2 : gap <= JUST_NOW ? 2 : gap <= A_WHILE ? 1 : 0;
    let why = 'talk';
    if (asked && !aside && gap <= JUST_NOW * 2) n += 1;
    if (words.some((w) => YOU.has(w))) n += aside ? 0 : 1;   // people say "you" to each other too
    if (ASKS.test(t)) n += aside ? 0 : 1;
    if (ONLY_IT.test(t)) { n += 3; why = 'asked'; }
    const seen = looks + aways;
    if (seen && looks / seen >= 0.7) { n += 3; if (aside || n - 3 < 1) why = 'face'; }
    const away = seen && aways / seen >= 0.7, facing = seen && looks / seen >= 0.7;
    if (away) n -= 2;
    const open = !aside && n + (away ? 2 : 0) >= 1;   // but for what follows, and where they face, it would be for it
    const before = n;
    if (called === 'mentioned') n -= ASKS.test(t) ? 2 : 3;   // "who is Orion?" may be asked of Orion
    if (MANY.test(t)) n -= 4;
    if (ABOUT_IT.test(t)) n -= 4;
    if (CALL.test(t)) n -= 4;
    if (TO_OTHER.test(t) || OTHER_LAST.test(t)) n -= 6;
    else if (HAIL.has(words[0]) && words[1] && !ANYBODY.has(words[1]) && hailed(line)) n -= 5;
    if (n < before) return { n, why };                 // something in it says whose it is: there is nothing to wonder
    if (HOUSE.test(t) && !facing) return { n: Math.min(n, 0), why, wonder: open };
    return { n, why, wonder: open && n < 1 };
  }
  // "hey Ryan": its own name misheard, or a friend's? After a hail only, and not one already said to be somebody else.
  const mayBeName = (line, words) => HAIL.has(words[0]) && words[1] && !ANYBODY.has(words[1]) && !notMe.has(words[1]) && hailed(line)
    && names().some((n) => { const own = wordsOf(n); return own.length === 1 && nearName(words[1], own[0]); });
  // how its name sounds here, from a hail that turned out to be for it
  function learn(line) {
    const words = wordsOf(line);
    const heard = HAIL.has(words[0]) && words[1] && !ANYBODY.has(words[1]) && hailed(line) && !TO_OTHER.test(words.join(' ')) ? words[1] : '';
    if (heard && !nameIn(heard, names())) { try { sounds?.set([...learned(), heard].slice(-SOUNDS_MAX)); } catch { /* not kept */ } }
  }
  const turnAway = () => { aside = true; asideAt = now(); near += 1; };
  function letGo() { if (!held) return; held = null; turnAway(); }
  // the recogniser writes a name with a capital: "hey Sarah", and not "hey what"
  const hailed = (line) => /^\s*\p{L}+[\s,]+\p{Lu}\p{Ll}+/u.test(line);

  return {
    open() { over = null; sound = null; held = null; attend(); asked = false; near = 0; sign = ''; since = looks = aways = 0; },   // the microphone was pressed
    part,
    // it has finished speaking (nothing said: nothing changes)
    spoke(words) { const w = String(words || '').trim(); if (!w) return; attend(); asked = /\?["')\]”’]*$/.test(w); },
    // one finished line → { to, why, line, wonder }: line is what to answer, which after a yes is the line it wondered
    // about; wonder: neither answered nor let go yet
    judge(line) {
      if (held) {
        const t = wordsOf(line).join(' '), was = held.line, late = (since || now()) - held.at > WONDERS;
        if (!late && (YES.test(t) || YES_YOU.test(t) || (nameIn(line, names()) === 'called' && wordsOf(line).length <= 2))) {
          held = null; since = looks = aways = 0; learn(was); attend(); sign = 'told';
          return { to: true, why: 'told', line: was, wonder: false };
        }
        const w = wordsOf(was);
        if (!late && (NO.test(t) || NOT_YOU.test(t)) && mayBeName(was, w)) notMe.add(w[1]);
        letGo();
        if (!late && NO.test(t)) { since = looks = aways = 0; return { to: false, why: 'told', line, wonder: false }; }
      }
      const r = on() ? weigh(line) : { n: 9, why: '' };
      since = looks = aways = 0;
      const to = r.n >= 1, wonder = !to && !!r.wonder;
      if (to) { attend(); sign = r.why; } else if (wonder) held = { line, at: now() }; else turnAway();
      return { to, why: r.why, line, wonder };
    },
    // would what they have said so far be for it? (mayi.mjs: nothing is settled by asking)
    peek: (line) => { if (held) return false; if (!on()) return true; const r = weigh(line); return r.n >= 1 && !r.wonder; },
    // its mind read the line and says it was for someone else (<<not me>>): wondered about, like any it was not sure of.
    // `told`: what it was handed with the line, which that turn, let go, never used.
    doubted(line, told) { near += told?.near || 0; held = { line, at: now() }; },
    wondering: () => !!held,
    letGo,   // nobody said: it was for someone else
    // the person says a line that was let pass was for it. A hail it did not know is how its name sounds here.
    corrected(line) {
      if (held) held = null; else near = Math.max(0, near - 1);
      sign = 'told'; attend(); learn(line);
    },
    // they spoke while it was speaking (cutin.mjs): what it had said, and what it had not
    cutIn({ said, left }) { over = { said: String(said || '').slice(-OVER_MAX), left: String(left || '').slice(0, OVER_MAX) }; },
    // how that line sounded (sound.mjs), for the turn that carries the same line and no other
    sounded(line, how, clip = null) { sound = how || clip ? { line, how, clip } : null; },
    // what the presence is told with the line it is handed, once: { sign, near, over } or null
    tell(line) {
      const { how = null, clip = null } = sound && sound.line === line ? sound : {};
      const t = sign || near || over || how || clip ? { sign, near, ...(over ? { over } : {}), ...(how ? { how } : {}), ...(clip ? { clip } : {}) } : null;   // (clip: the sound itself, which goes beside this and never in it: brain.js)
      sign = ''; near = 0; over = null; sound = null;
      return t;
    },
  };
}

// how far the head is turned from the camera, in radians, from the face's own 4×4 (column-major: its forward is the
// third column). Up and down count for less: people look at a keyboard while they talk to a screen.
export function turnOf(m) {
  if (!m || m.length !== 16) return NaN;
  return Math.hypot(Math.atan2(m[8], m[10]), 0.5 * Math.atan2(m[9], Math.hypot(m[8], m[10])));
}

// ---- what the site takes of it (server.mjs) --------------------------------------
const SIGNS = new Set(['name', 'talk', 'asked', 'face', 'told']);
export function heardFrom(h) {
  if (!h || typeof h !== 'object' || Array.isArray(h)) return null;
  const near = Number.isInteger(h.near) && h.near > 0 ? Math.min(h.near, 99) : 0;
  const sign = SIGNS.has(h.sign) ? h.sign : '';
  const text = (s) => (typeof s === 'string' ? s.replace(/[<>\[\]`"\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, OVER_MAX) : '');
  const over = h.over && typeof h.over === 'object' && text(h.over.said) ? { said: text(h.over.said), left: text(h.over.left) } : null;
  const how = howFrom(h.how);
  return near || sign || over || how ? { near, sign, ...(over ? { over } : {}), ...(how ? { how } : {}) } : null;
}
export const OVER_MAX = 240;
// THEY SPOKE OVER IT (24 Dec 2026; Colin: "allowing it to either wait or continue its sentence. it should be
// context-relevant"). The page only stops its voice to hear them out. Whether what was left still matters is its to say.
const OVER_HINT = (who, o) => ` THEY SPOKE WHILE YOU WERE SPEAKING. Your voice stopped to hear ${who} out. Said aloud, up to there: "\u2026${o.said}"${o.left ? ` Not said: "${o.left}"` : ' You had only just finished.'} It is yours to choose, as anyone does in a conversation: answer them and let the rest go, which is usual when they have changed the subject, already have the point, or are correcting you; or answer them and then come back to what was left, when they would miss it; or, if they only asked you to go on, go on from the word where you stopped, without starting over. Do not remark on being interrupted and do not apologise for it.`;
const HOW = { name: 'they called you by name', talk: 'they were already talking with you', asked: 'it asked for something only you do',
  face: 'they were facing you', told: 'they said it was for you' };
// Words alone do not say who "did the plumber come by" was for; what the talk was about does, and only the mind has
// read that. Offered where nothing but the talk itself spoke for the line: never when it was called, faced, or told.
const NOT_ME = 'Nothing but that says it was for you, and other people may be in the room, so before anything else ask who it was said to. The test: if an honest answer would have to be that you have no hands, no car, no errands or no part in it, or that you know nothing of the person, the thing or the plan it takes for granted, it was said to somebody in the room who does. Then do not play along and do not explain. Write <<not me>> as your whole reply, with no words and no tag: your body will ask whether it was for you, and nothing of the line is kept. Everything else is for you, and you answer it as you would any other line: a story, a feeling, news of their day or of people you have not met, a question about the world, about you or about what you two were saying.';
const HOW_HINT = (hostName, how) => ` HOW IT SOUNDED, measured on ${hostName}'s device: ${howSaid(how)}. Those are rough numbers and not the sound itself. Let them shape your answer as a voice would, its length, its pace, its warmth, without reciting them. They do not say what someone feels or who is speaking, so never state either as a fact; where they and the words pull apart and it matters, ask lightly or leave room. Usually there is nothing in them to remark on.`;
export const HEARD_HINT = (hostName, h) => `

WHAT YOU HEAR. ${h.sign ? `${hostName} said this line aloud, and it was taken as meant for you because ${HOW[h.sign]}. A browser wrote it down, so a word may be wrong.` : `${hostName}'s microphone was on.`}${h.how ? HOW_HINT(hostName, h.how) : ''}${h.near
  ? ` Before it, ${h.near === 1 ? 'one thing was' : `${h.near} things were`} said near you and not to you. That is all you have of ${h.near === 1 ? 'it' : 'them'}: the words were let go on ${hostName}'s own page, unsent, so never guess at them, and there is no need to bring it up.` : ''}${h.sign
  ? (h.over ? OVER_HINT(hostName, h.over) : '') + TONE_HINT + ' ' + (h.sign === 'talk' ? NOT_ME : 'If this line reads as if it was for someone else after all, answer in a few words at most.') : ''}`;
