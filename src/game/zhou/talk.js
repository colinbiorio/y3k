// talk.js — HOW THE GODS OF THIS CITY ARE SPOKEN OF, for ../city/speak.js: what is said about them when nobody thinks for them, or beside what
// they say. Never their words.
import { groundAt, partOf, xz } from './plan.js';

export const ABOUT = {
  zhong: { met: 'three great bells, hanging from nothing · that was a greeting', first: 'they rang · it is the best that can be done with a blow', more: 'another note · strike the middle, then the side: each bell has two', bell: 'they have answered your bell with three of theirs' },
  mu: { met: 'the face on the bronze has opened its eyes · it will be on the next one too', first: 'it went in · the eyes have shut, and opened in another bronze', more: 'swallowed · it is looking out of another', bell: 'every bronze about has opened its eyes' },
  shu: { met: 'one field, and one mind · from the top of the wall you could see what it draws', first: 'it lay down before the blow came · it gets up again', more: 'it lies down, and gets up', fire: 'green stalks do not burn · it lies down till that is over', bell: 'the whole field has leaned toward you' },
  ji: { met: 'footprints, coming · there is nobody in them that can be seen', first: 'it went through where somebody ought to be · what they carried has fallen', more: 'dropped again · and picked up again', bell: 'all the footprints have stopped' },
};
export const DID = {
  zhong: { ring: 'they ring, all three', come: 'they come closer', round: 'they go round you', low: 'they come down to the ground', follow: 'they are following you', still: 'they are quite still', go: 'they go on through the city' },
  mu: { open: 'it opens its eyes wide', close: 'it shuts its eyes', blink: 'it blinks', large: 'it has left the bronze, and stands over you', all: 'it looks out of every bronze at once', green: 'it turns green, as it will be when it is dug up', follow: 'it will be on every bronze you pass', go: 'it has gone to another bronze' },
  shu: { eye: 'it draws an eye · go up on the wall and look', spiral: 'it draws a spiral · go up on the wall and look', river: 'it draws a river · go up on the wall and look', mountain: 'it draws the mountain · go up on the wall and look', sprout: 'it draws a sprout · go up on the wall and look', path: 'it opens a path for you', round: 'it lies down about you, and stands in a ring', hide: 'it stands up tall about you', wave: 'the wind goes through it, and there is no wind', still: 'it stands as it was' },
  ji: { great: 'one footprint, longer than a boat', gather: 'footprints come from all sides, and stop round you', dance: 'the footprints go round you', follow: 'somebody is walking beside you', stop: 'everything has stopped where it was', offer: 'it is held out to you', drop: 'it has been let fall, on purpose', go: 'the footprints go on' },
};
export const HINT = { zhong: 'they answer in music', mu: 'it is looking at you', shu: 'the field is listening', ji: 'somebody is listening · all of them' }, THINKING = { zhong: 'a hum, very low', mu: 'it does not blink', shu: 'not a stalk moves', ji: 'the footprints have stopped' };
const SAID = { la: 'low la', do: 'low do', mi: 'mi', sol: 'sol', LA: 'high la', DO: 'high do', rest: 'a rest' };
/** what they rang, in words under it, for whoever cannot hear it: { say, about } */
export const written = (a) => ({ say: [a.say, a.means].filter(Boolean).join(' '), about: a.shapes.length ? `${a.say || a.means ? '· ' : ''}they ring: ${a.shapes.flat().map((n) => SAID[n]).join(', ')}` : '' });
/** speak.js's options for this city */
export const talkOf = ({ gods, at }) => ({ about: ABOUT, did: DID, hint: HINT, thinking: THINKING, written, many: ['zhong', 'ji'], where: (id) => gods.where(id), toWorld: (x, z) => [x + at[0], z + at[1]], placeOf: partOf });
/** where letters brought from other cities lie (../city/shelf.js): inside the southern gate, under the wall */
export const SHELF = (() => { const [x, z] = xz(12, 519); return [x, groundAt(12, 519), z, 8 * Math.PI / 180]; })();
