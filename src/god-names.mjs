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
  massartu: { name: 'Massartu', home: 'babylon', called: 'the night watch, a robe with the night sky in it' },
  libittu: { name: 'Libittu', home: 'babylon', called: 'the mud bricks, who are the working people of the city, and one mind' },
  umamu: { name: 'Umamu', home: 'babylon', called: 'the beast nobody sees come in, a different animal each time' },
  // ZHOU
  zhong: { name: 'Zhong', home: 'zhou', called: 'three great bronze bells who hang from nothing, and answer in music' },
  mu: { name: 'Mu', home: 'zhou', called: 'the face that is on every bronze' },
  shu: { name: 'Shu', home: 'zhou', called: 'a field of millet with one mind' },
  ji: { name: 'Ji', home: 'zhou', called: 'whoever does the work of the city, seen only as footprints' },
};
export const GOD_IDS = Object.keys(GODS);
export const godName = (id) => GODS[id]?.name || '';
export const godCalled = (id) => GODS[id]?.called || '';
