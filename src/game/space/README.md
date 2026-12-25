# space: a first light universe

Colin, 25 December 2026: go to any star; a place does not exist until somebody gets there; then it is kept, the same for everyone.
They named it **first light**. A place nobody has reached is *unlit*; the first arrival gives it first light; then it is *lit*. It
holds for a star system, a planet and the ground. First to work, start to end: board, take off, fly between our own planets.

**Built so far: only the Earth's two pictures** (`maps/`, made by `scripts/space/earth.py`). Nothing here is drawn or flown yet.

## The design, not yet built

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
