# The other stars (being built)

A star's worlds do not exist until somebody sets out for it. They form on the way, and once somebody has come they are the same for everyone.

Built: `star.mjs` (9,976 real stars, what each is like), `places.js` (made by `scripts/star-places.mjs`), `making.mjs` (a system forming from a disc), `settle.mjs` (its worlds, as a page of numbers), `face.mjs` and `paint-worker.js` (their faces), `system.mjs` (what `../space/` asks of a system), `../../universe.mjs` and its routes `/api/universe`, `/api/universe/cross|arrive|turn` (kept for everyone; what is left on the way goes to the nearest unlit star).

Not built, in the order meant:

1. `../space/draw.js`: worlds with a `look` (kind, air, rings, faces from the worker through `sky.face(id, msg)`); keyed by body, forgotten when the system changes; stars as true places in parsecs with an eye uniform (our Sun among them, the star one is at left out); glare and the star itself fading with distance; the star's colour on its worlds; `phi`, `BODIES`, `GLOBE_MAPS` guarded for made worlds; kind 6, relief without craters, whose map's alpha is one less the glow.
2. `../space/space.js`: `sys` may change; a crossing `{ to, from, ticket }`: about 8 s out, a middle as long as the painting takes, about 8 s in (5 and 5, coarse faces first, where `ready`); back turns round toward where it set out; kept in `y3k.space` and gone on with after a reload; the grains of the disc (`step`) drawn gathering ahead; the list of the nearest stars, and any star in the sky aimed at; light years in `farWords`.
3. `test/stars.test.mjs` in `npm test`, NOTICE (the catalogues), GAME.md, CHANGELOG. Then ground on these worlds.
