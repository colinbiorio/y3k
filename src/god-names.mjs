// The gods of the ancient cities by name, and nothing more, for the pages that only name them (begin.mjs, duet.js). Who each of them
// is stands in gods.mjs, which brings the sky's own tables with it: those are for the city, and the front page does not pay for them.
export const GODS = {
  nedjem: { name: 'Nedjem', called: 'a cat' },
  ashat: { name: 'Ashat', called: 'a flock of swallows with one mind' },
  medjat: { name: 'Medjat', called: 'the keeper of the hall, twice as tall as a person' },
  geru: { name: 'Geru', called: 'a crocodile in the river, who is quiet' },
  seshem: { name: 'Seshem', called: 'a hound who knows every way here' },
  remet: { name: 'Remet', called: 'everybody who works in the city, and one mind' },
  argaman: { name: 'Argaman', home: 'tyre', called: 'one purple cloth, cut into many garments, with nobody inside them' },
  oni: { name: 'Oni', home: 'tyre', called: 'a ship with a horse\'s head, who sails herself' },
  sefer: { name: 'Sefer', home: 'tyre', called: 'the twenty-two letters, who are alive' },
};
export const GOD_IDS = Object.keys(GODS);
export const godName = (id) => GODS[id]?.name || '';
export const godCalled = (id) => GODS[id]?.called || '';
