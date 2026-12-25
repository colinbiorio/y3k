# The great sights

Five real places among the stars that are no star's system. Each is where the real one is, in the list ("the great sights"), and
reached by the same crossing as a star. Nobody lights them, nothing about them is asked of the server or kept there, and they are the
same for everyone.

| id | what | measured by |
| --- | --- | --- |
| `gaia-bh1` | the nearest black hole known, 9.6 Suns, with a star like ours round it in 186 days | El-Badry 2023 |
| `sagittarius-a` | the black hole at the middle of the Galaxy, 4.3 million Suns, its gas, the stars nearest it | Gillessen 2017, GRAVITY 2022 |
| `b1919` | the first pulsar found, one turn in 1.337 s | Bell and Hewish 1968, the ATNF catalogue |
| `j1539` | two white dwarfs, once round in 6 minutes 55 seconds | Burdge 2019 |
| `orion-nebula` | a hollow in a dark cloud lit by one young star; four places in it to fly between | Menten 2007, O'Dell 2009 |

- `sights.mjs`: where each is, its sizes, masses and orbits. `createSight(id)` answers what `../space/` asks of a system; `come()` says
  where a ship arrives. A new sight begins here.
- `lens.mjs`: how a black hole bends light. `bend(r)` gives two tables: from a direction one looks in to the sky behind it, and from a star to its
  two images. Checked against what is known: 2/b far off, 45 degrees of dark from three radii.
- `bow.js`: those tables for the picture. The sky, the stars and the points of `../space/draw.js` all pass through it.
- `cloud.mjs`, `cloud-worker.js`: the nebula as a box of bytes, made off the page's thread: a rough one in a second, then the fine one.
- `draw.js`: the gas of Sagittarius A* followed along bent rays, the nebula, the glare, the pulsar's beams and field lines, the young stars.

What is not measured, and is said so to whoever flies there (`SIGHT_WORDS` in `../../there.mjs`, for its AI):
- the faint crowd of stars, most of the nebula's young stars and its small folds are made up;
- the pulsar's beams are radio and its field lines unseen: both are coloured in, and how it leans was chosen;
- the gas of Sagittarius A* shines in radio and would hardly be seen: it is coloured in;
- the nebula has the colours of a camera's long look (an eye sees grey-green), and its bright and dim are pressed together.

The pulsar's beams pass the eye less than twice a second and dim as they cross it. Keep it so: nothing here may flash.
A `//` note in the middle of one of these long lines swallows the rest of it, and the file still parses.
