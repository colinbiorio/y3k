# The great sights (being built; nothing on the page uses this yet)

Real places among the stars that are no star's system: Gaia BH1, Sagittarius A*, B1919+21, J1539+5027, the Orion Nebula.

Made, and tried from the command line only:
- `sights.mjs` where each is, its sizes, masses and orbits; `createSight(id)` answers what `../space/` asks of a system, `come()` says where a ship arrives.
- `lens.mjs` how a black hole bends light: `bend(r)` gives two tables (pixel to sky, star to its two images). Checked: 2/b far off, 45 degrees of dark from 3 radii.
- `cloud.mjs`, `cloud-worker.js` the nebula as a box of bytes (112 a side takes 7.4 s: make it faster, or smaller on a phone).

To do:
- `draw.js`: the bent sky in place of SKY near a hole (the star behind it in the same shader), both images of each star in STAR_V and POINT_V; the hot gas of Sagittarius A* followed along bent rays at half size (x'' = -1.5 h^2 x / r^5, speed-shifted, at true pace); the nebula marched at half size; the pulsar's beams (as the comet's tails) and field lines, no flash over the whole picture; white dwarfs without spots or corona, the cool one lit on one side.
- `../space/draw.js`: bodies of kind 'star' that are not the system's own light; `dark` ones not drawn; the glare on the brightest.
- `../space/space.js`: targets `*id` and `*id:place` (starOf, set, crossing, again0, keep), no server and no painting for a sight, rows in the list, words on arrival; `cross.mjs`: a slower coming in for the nebula.
- `../space/flight.mjs`: no orbit and no levelling by a `still` body, `floor` in lowest(), cleanFlight's limit (1e12 km) for places in the nebula.
- `../../there.mjs`: what its AI is told, and which parts are chosen. Tests, GAME.md, CHANGELOG.
