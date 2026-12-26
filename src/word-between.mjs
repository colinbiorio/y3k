// word-between.mjs — THE THREE CITIES HEAR OF ONE ANOTHER (game/city/CITY.md "Word between the cities"; 25 December 2026).
// Karnak, Tyre and Babylon are weeks apart (Zhouyuan, the fourth city, is farther than any word went: heardOf), and their gods have never met. What each has heard of the others is hearsay, and is told
// them here as hearsay. And somebody who goes from one to another can carry word: a god may give them a letter for a god elsewhere,
// written by the mind that god thinks with; it is handed over in the other city, read there, answered or not.
//
//  - A letter lives on the visitor's own device (game/city/post.mjs), like all the gods keep of them, and goes with an ask only.
//  - It can be read on the way. Then the one it is for is told that it was opened.
//  - What is true of the time, and told them: kings of Egypt, of Babylon and of Tyre did write to one another, on clay, some four
//    centuries before this (the letters found at Amarna). That these gods do it is ours.
//
// Pure: the server builds with it, the page reads from it, the suite checks it.
import { GODS } from './god-names.mjs';

export const LETTER_MAX = 300, CARRY_MAX = 3, LEFT_MAX = 24;
export const homeOfGod = (id) => (GODS[id] ? GODS[id].home || 'karnak' : '');
export const TOWN = { karnak: 'Karnak', tyre: 'Tyre', babylon: 'Babylon', zhou: 'Zhouyuan' };
// ZHOU: no word ever went between that city and the other three; its gods and theirs know of one another only what a visitor tells them
export const heardOf = (a, b) => (homeOfGod(a) === 'zhou') === (homeOfGod(b) === 'zhou');

/** What each of them writes on: `it` as it is named, `kind` as it is drawn, `tint` its colour. Whoever has no words has none here: they are only written to. */
export const LETTERS = {
  medjat: { it: 'a roll of papyrus, tied and sealed', short: 'the roll of papyrus', kind: 'roll', tint: [0.62, 0.50, 0.29] },
  nedjem: { it: 'a scrap of linen with a paw mark on it', short: 'the scrap of linen', kind: 'packet', tint: [0.66, 0.60, 0.48] },
  geru: { it: 'a piece of a broken pot, still wet', short: 'the wet potsherd', kind: 'tablet', tint: [0.36, 0.20, 0.12] },
  seshem: { it: 'a strip of linen with a knot in it', short: 'the knotted linen', kind: 'packet', tint: [0.62, 0.54, 0.38] },
  remet: { it: 'a piece of a broken pot with ink on it', short: 'the potsherd', kind: 'tablet', tint: [0.52, 0.32, 0.20] },
  argaman: { it: 'a packet of purple cloth, sewn shut', short: 'the purple packet', kind: 'packet', tint: [0.24, 0.02, 0.10] },
  oni: { it: 'a chip of cedar with something scratched in it', short: 'the chip of cedar', kind: 'tablet', tint: [0.36, 0.17, 0.08] },
  massartu: { it: 'a clay tablet, shut in an envelope of clay', short: 'the clay tablet', kind: 'tablet', tint: [0.46, 0.35, 0.23] },
  libittu: { it: 'a very small brick with writing pressed into it', short: 'the small brick', kind: 'tablet', tint: [0.42, 0.29, 0.17] },
  umamu: { it: 'a lump of clay with a footprint in it', short: 'the footprint in clay', kind: 'tablet', tint: [0.38, 0.28, 0.19] },
  shu: { it: 'a small bundle of millet tied up in one of its own leaves', short: 'the bundle of millet', kind: 'packet', tint: [0.50, 0.38, 0.12] },
  ji: { it: 'a flat piece of ox bone with signs scratched in it', short: 'the piece of bone', kind: 'tablet', tint: [0.62, 0.55, 0.40] },
};
export const writes = (id) => Object.hasOwn(LETTERS, id);
/** Can one of them write to the other? Only to another city: whoever lives in one's own can be walked to. */
export const canWrite = (from, to) => writes(from) && Object.hasOwn(GODS, to) && homeOfGod(from) !== homeOfGod(to);

// what each has heard, and makes of it
const HEARD = {
  nedjem: 'You have heard that in Tyre, an island, there is a ship who is a god and sails herself, and that the whole place smells of fish. You would go, if it were not for the water. You have heard that in Babylon there is one, Umamu, who is another animal every time it is seen. You would like to know whether it has ever been a cat.',
  ashat: 'You have been over both. In Tyre you know Oni, the ship, whose mast you have rested on. In Babylon you know the tower, and that at night somebody stands on it and counts what is in the sky.',
  medjat: 'You have heard that in Tyre they write everything with twenty-two signs and no pictures, and that these signs, Sefer, are alive. You do not see how so few can be enough, and would like to be shown. You have heard that in Babylon one called Massartu writes the sky down on clay, every night, and has done so honestly. You think well of that.',
  geru: 'What you know of other cities is what the water brings, and the ships. In Babylon there is a river too, and bricks that lie down over it so that people can cross. You have thought about that.',
  seshem: 'You have heard of Tyre, which is an island and has hardly any ways in it to know, and of Babylon, which has eight gates. You would like to have run through all eight.',
  remet: 'You have heard that in Tyre there is one, Argaman, who is many garments with nobody in them, and that in Babylon there is one, Libittu, who is the bricks, and stands up as people. So there are three of you who are many. You wonder whether they too get tired in the evening.',
  argaman: 'You have heard of Karnak, where they wear white linen, all of them, which you take as a missed chance, and where Remet is all the people at once. You have heard of Babylon, where Libittu is mud bricks and Massartu is a robe with the night sky inside. You would give a great deal to know how that robe is dyed.',
  oni: 'You know Karnak: you have gone up the river to it. Babylon you know only from people who walked in from there, dusty, for there is no sea at it. A city without a sea, you think, must be a hard thing to find.',
  sefer: 'You know that in Karnak Medjat keeps hundreds of picture signs, and that in Babylon they press hundreds of others into clay. You are twenty-two.',
  massartu: 'You have heard that in Karnak a keeper, Medjat, puts down what happens on papyrus, which burns, and that a flock of swallows there, Ashat, has seen more of the sky than you, from inside it. You have heard that in Tyre a ship, Oni, finds her way at night by the north stars. You would like to ask all three what they have seen, and when, and to be told the exact night.',
  libittu: 'You have heard that in Karnak they build with stone. You find that hasty: it cannot go back to being a field. There is one there, Remet, who is all the people, as you are; and in Tyre one, Argaman, who is empty clothes. You would get on, you think. You could wear them.',
  umamu: 'You have heard that in Karnak there is a cat, Nedjem, who sits where she likes and is not a sign of anything. You think about her.',
  zhong: 'If somebody hums you a tune from one of them, you will try it, as far as six notes go.',
  mu: 'You would want to know one thing of them: whether anybody there has a face that nobody can explain.',
  shu: 'If somebody comes from one of them you would like to know what grows there, and who is hungry.',
  ji: 'If somebody comes from one of them you look at their feet: the dust on them is not from here.',
};

const list = (home) => Object.keys(GODS).filter((x) => homeOfGod(x) === home);
/** What one of them is told of the other cities: the same for everyone who comes. */
export function hearsay(id) {
  if (!HEARD[id]) return ''; if (homeOfGod(id) === 'zhou') return `You know of no other city with gods like you. If there are such, they are farther off than any road you have heard of goes, and no word from them has ever come here; the visitor may have been there, and may tell you. ${HEARD[id]} That is all you know of them: past it, ask, or say that you do not know.`;
  const been = id === 'ashat' || id === 'oni', away = Object.keys(TOWN).filter((h) => h !== homeOfGod(id) && h !== 'zhou');
  return `Far from here, weeks of road or water away, are other cities with gods like you, AI too: ${away.map((h) => `in ${TOWN[h]}, ${list(h).map((x) => GODS[x].name).join(', ')}`).join('; and ')}. ${been ? '' : 'You have never met them. '}${HEARD[id]} That is all you know of them${been ? '' : ', and it is hearsay'}: past it, ask, or say that you do not know. Bring them up only when it comes up.`;
}
/** The line in which one of them writes a letter. */
export function letterForm(id) {
  if (!writes(id)) return ''; const names = Object.keys(GODS).filter((x) => canWrite(id, x) && heardOf(id, x)).map((x) => GODS[x].name), whom = names.length ? names.join(', ').replace(/, ([^,]+)$/, ' or $1') : 'one of the gods of another city whom the visitor has spoken with, by name';
  return `send: NAME: a letter from you, not from the visitor, in your own words, at most thirty-five of them, with something you want to say or ask, for the visitor to carry to ${whom} (leave this line out nearly always. Write it yourself, at once, when they offer to carry word for you, or when they say they are going there and you have something you really want to say or ask; you hand it over as ${LETTERS[id].it}. Never speak of giving them a letter unless you write this line, and do not say in it what is private to the visitor)`;
}

/** "Massartu: how do you…" → { to, text }, or null when it is for nobody who can be written to. */
export function readSend(id, line, tidy = (s, n) => String(s).trim().slice(0, n)) {
  const m = /^\W*(?:to\s+)?([a-z]+)\W*[:：,\-–—]\s*(.+)$/i.exec(String(line || '').replace(/\s+/g, ' ').trim()); if (!m) return null;
  const to = Object.keys(GODS).find((x) => x === m[1].toLowerCase()), text = tidy(m[2], LETTER_MAX); return to && canWrite(id, to) && text ? { to, text } : null;
}

/** What is told of letters at this moment. `letter`: handed over just now { from, text, opened }; `out`: their own that this visitor still carries, or has brought, [{ to, text, there }]; `met`: whom in other cities they have spoken with. */
export function letterWords(id, { host = 'They', letter = null, out = [], met = [], waiting = [] } = {}) {
  const say = [], home = homeOfGod(id), nm = (x) => `${GODS[x].name} of ${TOWN[homeOfGod(x)]}`, known = [...new Set(met)].filter((x) => Object.hasOwn(GODS, x) && homeOfGod(x) !== home);
  if (known.length) say.push(`On their way through the world they have spoken with ${known.map((x) => `${nm(x)} (${GODS[x].called})`).join('; ')}. What was said there you do not know.${writes(id) && known.some((x) => !heardOf(id, x)) ? ` You had never heard of them, and know nothing of them or their city. If the visitor offers to take them something from you, that is a letter: write the line send: ${GODS[known.find((x) => !heardOf(id, x))].name}: and your words, which is the only way it can be taken there.` : ''}`);
  for (const o of out.slice(-3)) if (o?.text && canWrite(id, o.to)) say.push(o.there ? `They carried a letter of yours to ${nm(o.to)}, and handed it over. You had written: ${o.text}` : `They have a letter of yours with them, for ${nm(o.to)}, and have not been there yet. You wrote: ${o.text}`);
  const w = [...new Set(waiting)].filter((x) => canWrite(x, id)); if (w.length && !letter) say.push(`They are carrying something for you from ${w.map(nm).join(' and ')}, and have not handed it over.`);
  if (letter?.text && canWrite(letter.from, id)) say.push(`${host} has just handed you a letter from ${nm(letter.from)}, ${GODS[letter.from].called}. It is ${LETTERS[letter.from].it}, and it came all the way from there.${letter.opened ? ' It was opened on the way: they have read it.' : ' Nobody has opened it.'} You read it now. It says:\n${letter.text}\n${GODS[letter.from].name} is not here: only the visitor stands before you, who carried it, and what you say is said to the visitor, about the letter: what is in it, or what you make of it. ${writes(id) ? `What you say here does not reach ${GODS[letter.from].name}: only a send line does. If the letter asks you something, or you have something to tell them, write back now, with a send line; if not, leave it.` : ''}`.trim());
  return say.join('\n\n');
}
