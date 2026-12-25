// talk.js — WHAT IS SAID OF THE SEA ROAD, for ../city/speak.js: where she has come to, and what she does. Never her words.
import * as TYRE from '../tyre/talk.js';

const nth = (n) => `the ${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'} day`;
export const talkOf = ({ gods, to }) => ({
  about: { oni: { ...TYRE.ABOUT.oni, stretch: (e) => `${nth(e.day)} · ${to === 'tyre' && e.place === 'lebanon' ? 'the mountains of Lebanon, and Tyre ahead in the sea' : to === 'tyre' && e.place === 'thebes' ? 'out of Thebes, with the river, toward the sea' : e.line}`, up: 'she lowers an oar, and lifts you out of the water' } },
  did: { oni: { toss: TYRE.DID.oni.toss, bow: TYRE.DID.oni.bow } }, hint: { oni: 'she is listening · ask her where you are' }, thinking: TYRE.THINKING, many: [], he: [], where: () => gods.where(), toWorld: (x, z) => [x, z], placeOf: () => (gods.O.g.on ? 'aboard' : 'bank'),
});
