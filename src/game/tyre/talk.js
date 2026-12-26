// talk.js — HOW THE GODS OF TYRE ARE SPOKEN OF, for ../city/speak.js: what is said about them when nobody thinks for them, or beside
// what they say. Never their words.
import { sounds } from './letters.mjs';
import { PLACES, from, levelOf, partOf } from './plan.js';

export const ABOUT = {
  argaman: { first: 'it falls down empty · there was nobody inside', more: 'empty again · it gets up when it likes', fire: 'the flame goes out · wool of this dye does not hurry to burn, and this one not at all', bell: 'every garment in sight has stopped, and turned', bind: 'the thread holds a sleeve · there is no arm in it', hush: 'they have all stopped' },
  oni: { 'aboard?': 'Oni · stand still, and she sails the way you look: south to Egypt, east to the shore, or else round the island', first: 'the wood does not mind · she lifts her head', more: 'she lifts her head · nothing here can sink her', fire: 'it goes out, on wet cedar', bell: 'she has turned her head to hear', aboard: 'she shakes herself, and you with her', egypt: 'Oni is taking you to Egypt', round: 'Oni is taking you round the island', over: 'Oni is taking you over to the shore', home: 'Oni is taking you home, to the harbour', berth: 'the northern harbour', shore: 'the shore, by old Ushu · it is a short swim · she will wait here for you', up: 'she lowers an oar, and lifts you out of the water' },
  sefer: { first: 'the letters fly apart · and come back as a word: “not”', more: 'apart again · and the same word', bell: 'they stand in their order', row: 'twenty-two letters, in their order · it is still nearly yours · read from the right', word: (e) => `they have made a word, to be read from the right: “${e.means}”` },
};
export const DID = {
  argaman: { greet: 'it lifts both sleeves to you', offer: 'it holds out its sleeves', stop: 'every garment stops', fall: 'it lets itself fall, empty', come: 'it comes closer', gather: 'they come to stand round you', go: 'it goes back to its work' },
  oni: { egypt: 'she will take you to Egypt', round: 'she will take you round the island', over: 'she will take you over', home: 'she will take you home', toss: 'she tosses her head', bow: 'she bows her head', wait: 'she waits for you' },
  sefer: { stand: 'they stand in their order', scatter: 'they burst apart', dance: 'they dance round you', come: 'they come closer', go: 'they go off to the wall' },
};
export const HINT = { argaman: 'they are listening · all of them', oni: 'she is listening · ask her over the water', sefer: 'they answer in letters' }, THINKING = { argaman: 'the sleeves are still', oni: 'she has turned her head to you', sefer: 'the letters are stirring' };
/** What was written in the air, in words under the picture: { say, about } */
export const written = (a) => ({ say: a.means || '', about: a.shapes.length ? `${a.means ? '· ' : ''}they stand, from the right: ${a.shapes.map((w) => `${sounds(w)} (${w.join(', ')})`).join(' ')}` : '' });
/** speak.js's options for this city: `gods` as gods.js makes them, `at` where the island's middle is in the country's metres */
export const talkOf = ({ gods, at }) => ({ about: ABOUT, did: DID, hint: HINT, thinking: THINKING, written, many: ['argaman', 'sefer'], he: [], where: (id) => gods.where(id), toWorld: (x, z) => [x + at[0], z + at[1]], placeOf: partOf });
/** where letters brought from other cities lie (../city/shelf.js): in the scribes' court, by its northern wall */
export const SHELF = (() => { const [x, z] = from(PLACES.scribes, 6.5, -10); return [x, levelOf.scribes + 0.25, z, PLACES.scribes.yaw]; })();
