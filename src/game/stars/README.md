# The other stars

A star's worlds do not exist until somebody sets out for it. They form on the way, and once somebody has come they are the same for everyone (GAME.md, "The other stars").

- `star.mjs` the 9,976 stars and what each is like, from its colour and true brightness. `places.js` how far they are, the near faint ones and the known planets: made by `scripts/star-places.mjs <folder of the catalogues>`, not by hand.
- `making.mjs` a system forming from a disc, all of it from one number. `settle.mjs` what formed, round its own star, as a page of numbers (3 or 4 kB), and `readSystem`, which lets nothing else through.
- `face.mjs` the face of a world from its numbers; `paint-worker.js` paints them off the page's thread; `look.mjs` its air, colour, rings.
- `system.mjs` answers what `../space/` asks of a system. Its star is always `sun` there, its planets `b`, `c`..., their moons `b1`...
- `cross.mjs` the way between two stars; `gather.js` the disc seen gathering ahead; `house.js` what the page asks the server.
- `../../universe.mjs`, the server: `GET /api/universe` (which are lit, which lie ready), `POST /api/universe/cross|arrive|turn`. A star is lit by a real crossing: with its ticket, no sooner than a ship could be there, and so many from one address (`LEAST`, `MOST`). It makes the worlds itself; a page only says which star. It keeps the page of numbers and the day, never who.

A page kept for a star is what counts: change how systems form and the stars already reached stay as they are. Change `face.mjs` and every world's face changes for everybody, coasts too: once people have landed, do not.

Known: no orbit is followed while worlds form, only its size and shape. Two stars of a pair do not pull on each other's worlds. The Milky Way's own picture is the one from the Sun. Nobody can come down on these worlds yet. Between the stars the ship is faster than light: the one place it is.
