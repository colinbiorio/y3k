# space: a first light universe

Colin, 25 December 2026: go to any star; a place does not exist until somebody gets there; then it is kept, the same for everyone.
They named it **first light**. A place nobody has reached is *unlit*; the first arrival gives it first light; then it is *lit*. It
holds for a star system, a planet and the ground. First to work, start to end: board, take off, fly between our own planets.

**Built (25 December 2026):** boarding, leaving the air, flying among the 34 bodies of our own system, journeys at the speed of
light, home again; from the map too. **Not built:** any ground but the island's, any other star, and the shared universe
(`universe.mjs`): what is below about those is the design.

- `door.js` is all that `../view.js` holds of it (its lines there are marked SPACE); the rest is fetched by the first ship to climb.
- `voyage.mjs` what a way truly passes and when, the telescope's numbers, the log; `ashore.mjs` a line on the site when the ship is in: pure, `test/voyage.test.mjs`.
- `sol.mjs` where everything is, `flight.mjs` the ship and its journeys, `site.mjs` the name of a place: pure, `test/space.test.mjs`.
- To another star: `../stars/` (its README). `space.js` then holds another star's system in `sys`, and `X` while it crosses.
- `draw.js` the sky and the worlds; `space.js` the ship, the names, the list, the way home, what is kept (`y3k.space`).
- The time is `../solar/clock.js`'s: 3,000 years back. Every sum was checked there (VSOP87, ELP2000, the fitted moons, the poles).
- Measured on the M2 Air (1440 x 860, two pixels a point): 16.7 ms a frame, one world in seven asking for fewer pixels a while.
- Chosen, not measured: how bright the picture is, the air's strength (AIRS), the grain and craters under what a map can hold.
- `relief.mjs` (`relief-worker.js`): the lie of a world's ground as a picture, from the same numbers as the ground one stands on, made off
  the page's thread when it is 60 points wide. `ice.js`: a ring close by. `comets.mjs`: two comets' paths, and how awake they are.
- Made, not true: from space a world's slopes are drawn up to seven times steeper than they are, or no craters would show; where a map knows nothing (`known`), what is shown there; the clouds of Venus, Uranus and Neptune, whose real ones
  move; where Encke's Comet is; that the ring's blocks stand still about the ship, which would have to go round with them.
- `events.mjs` (pure): eclipses, meetings, showers for a place, and `ahead()`, what is next; `events-worker.js` runs it, `watch.js` keeps it for the
  page and its AI. `heavens.js`: the true stars, planets, Moon, meteors and eclipses, hung in the painted skies. GAME.md "What happens in the sky".
- Known: the Earth's clouds are one real day's (21 September 2026); no ship stops between two worlds.

## The design

- **Files.** `site.mjs` (pure): cleanSite, siteOf(s) -> { g, air, brine, water, sea, name }; sites are `star/body/lat,lon`,
  `sol/earth/-31.55,159.08` is the island, `void` the void. `flight.mjs` (pure): the ship. `draw.js` (three): the sky and bodies.
  `space.js`: the place, the list of where to go, the words. In `../view.js` only a few lines, marked SPACE. The things thread
  (claude/build-anything) keeps built things by site and takes `here: { g, air, brine }`; sharing them is the server's (`universe.mjs`).
- **Where everything is**: `../solar/ephemeris.js` (all 34 bodies, 0.09 ms). Kilometres in doubles from the Sun; the eye is the origin
  of what is drawn. Axes: ecliptic (x, y, z) to three's (x, z, -y). The ship is kept relative to the body it is near.
- **Drawing**: each body a quad, far ones first, no depth: ray against its true ellipsoid in its own axes, its map
  (`../solar/maps`, `globemaps.js`), air as a thin shell stepped along the ray, Saturn's rings from `ringStrip()`. Under
  about 3 pixels, a point. Stars from `stars.js`, the Milky Way's cube. Then the ship in metres, its own depth.
- **Flying**: the eye turns freely (a quaternion), level near a world. Throttle 1 to 9 is about 0.2 to 30,000 km/s, held to what the
  room ahead allows; let go near a world and it falls into orbit.
- **Light**: a journey is kept as { to, path, left, arrives } on the real clock, so it goes on while away (Colin's rule of 13 November:
  real light time, no skipping, rerouting allowed). Never faster than c, a few seconds of drawing away and of coming in added.
  The universe is held still on the way. The path goes round the Sun if it is between.
- **From the island**: past about 12 km up, space; back down near it, the island. Other ground is unlit until somebody lands.
- **Other stars**: there light time would be years, so the crossing lasts as long as the making. A crossing given up keeps its world as
  a spare, and spares go to the nearest unlit stars first. Real planets where they are known (the NASA Exoplanet Archive answers).
- The ships are the thread "Upgrade the five spaceships"'s: load them through `../ships/`, so the new ones drop in.
