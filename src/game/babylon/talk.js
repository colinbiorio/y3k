// talk.js — HOW THE GODS OF BABYLON ARE SPOKEN OF, for ../city/speak.js: what is said about them when nobody thinks for them, or beside what
// they say. Never their words.
import { groundAt, partOf, xz } from './plan.js';

const A = { lion: 'a lion', panther: 'a panther', wolf: 'a wolf', deer: 'a deer', badger: 'a badger' };
export const ABOUT = {
  massartu: { first: 'it goes through her, as through the night · a star falls in her', more: 'through her again · another star', fire: 'the flame is small beside the ones she has', bell: 'she has stopped writing, to listen' },
  libittu: { first: 'he falls to a heap of bricks · it will stack itself again', more: 'a heap again · the others have stopped to look', fire: 'fire only makes a better brick', bell: 'all of them in sight have stopped, and turned', bind: 'the thread holds a brick', over: 'the bricks lay themselves down over the river · it bears', again: 'they are people again', lion: 'they are a lion', tower: 'they are a tower' },
  umamu: { seen: (e) => `${A[e.kind]} · nobody saw it come in`, first: 'there is nothing where it stood', more: 'nothing, again', bell: 'it has put its ears up' },
};
export const DID = {
  massartu: { draw: 'she draws the figures over the stars', point: 'she points up', write: 'she writes', away: 'she turns away', come: 'she sets there, and rises by you', top: 'she has gone up to the top of the tower', go: 'she goes back to her watch' },
  libittu: { over: 'they are laying themselves over the river', lion: 'they are becoming a lion', tower: 'they are becoming a tower', people: 'they are people again', greet: 'they lift both arms to you', offer: 'they hold out their hands', stop: 'all of them stop', fall: 'they let themselves fall to a heap', gather: 'they come to stand round you', go: 'they go back to work' },
  umamu: { come: 'it comes closer', lie: 'it lies down', rise: 'it gets up', bow: 'it lowers its head', turn: 'it turns its back', stay: 'it will still be there when you look again', follow: 'it is following you', call: 'it calls', go: 'it is going' },
};
export const HINT = { massartu: 'she is listening · ask her about the sky', libittu: 'they are listening · all of them', umamu: 'it is listening' }, THINKING = { massartu: 'she looks up first', libittu: 'the bricks are still', umamu: 'it is looking at you' };
/** speak.js's options for this city */
export const talkOf = ({ gods, at }) => ({ about: ABOUT, did: DID, hint: HINT, thinking: THINKING, many: ['libittu'], where: (id) => gods.where(id), toWorld: (x, z) => [x + at[0], z + at[1]], placeOf: partOf, always: true, sky: () => skyOf(gods) });
const SIDES = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
/** tonight's sky, for ../../gods.mjs: [{ id, alt, side }] */
export const skyOf = (gods) => gods.sky().filter((o) => o.alt > 8).map((o) => ({ id: o.id, alt: Math.round(o.alt), side: SIDES[((Math.round(Math.atan2(o.way[0], -o.way[2]) / (Math.PI / 4)) % 8) + 8) % 8] }));
/** where letters brought from other cities lie (../city/shelf.js): by the court where the scribes sit */
export const SHELF = (() => { const [x, z] = xz(126, 190); return [x, groundAt(126, 190), z, 0]; })();
