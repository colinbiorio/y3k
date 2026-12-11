# the solar system — the clockwork first

*The working memory of the solar system in the open world, the way [GAME.md](GAME.md) is the game's: what Colin
asked for, in his words; the plan; what is built; what was measured, and against what; what is owed; how the
tables were made, so that anyone can make them again. It changes with the code. With ten minutes, read "Where it
stands" and "What was measured".*

## The ask

Colin, 13 November 2026, in the brief that began the game (whole in GAME.md):

> you can traverse the entire planet of Earth, there should be at least 5 different types of spaceships of varying size and design, with ability to traverse the entire solar system, just our solar system for now, as accurately modeled to reality as possible.

> in space, allow a light speed fast travel option and simulate the actual speed of light to travel the distance required. lightspeed travel should make freeze all motion of the universe and add an ethereal glow to the screen with minimal prismatic light refraction.

His answers the same day, which are the rules everything here is built to:

> we want realism, so for now, if a player is traveling far, they'll have to actually wait the time it takes for light to travel. they can log off, they can play in a 'creative mode' sandbox, while waiting, and the timer should continue in real time, synced with global clocks, but no skipping. If they want, they can turn around or reroute to another destination, but all timing still applies.

> real continents, mountains and coasts from Nasa data, with the ground drawn in whatever style feels right.

> stylized realism is a good way to put it. remember, ancient, current, and futuristic all at ones. For example, assume a generally clean Earth -- not the industrial one with cities and roads -- the only structures that should be present on Earth for now are like pyramids and shi, stuff that was there thousands of years ago.

20 November 2026, when the island and the ships were there:

> we started with howe island or whatever it's called, but now we can start expanding -- starting with our solar system -- that's our goal for this week -- model the solar system as accurately as possible and make it explorable

21 November 2026, which sets the standard:

> let's continue our goal to create a beautiful solar system, focusing, as an expert 3d game designer and a realist, on ultra-high quality experience rather than quantity of output. we have all the time in the world --- haha no pun intended.

What follows from his words, and is not to be traded away: the real speed of light and nothing faster; a far
journey takes the real light time, on the real clock, with no skipping, and goes on while the traveller is logged
off or in a sandbox; a journey can be turned or rerouted, and the timing still applies; while it lasts the universe
is held still under an ethereal glow; the Earth is the real Earth, clean, with only what stood thousands of years ago.

## The plan: depth first

Each step is finished to the highest standard it can reach before the next begins. Nothing is shipped whose
error has not been measured; what cannot yet be done well is written under "What is owed" instead.

1. **The clockwork** (this file's subject; built, 21 November 2026). Where every body is and how it is turned,
   for any date, and the sky as it is seen from a place on the Earth, measured against JPL. No pictures.
2. **The true sky from the island.** A real star catalogue with true colours and magnitudes, the Milky Way, the
   Sun, the Moon with its phase and its face, the planets where they are and as bright as they are, for the real
   clock, seen from Lord Howe Island (31.55 S, 159.08 E); the eye's adaptation from noon to a moonless night.
   In four parts, each looked at before the next: **the air and the Sun** (built, 22 November 2026, behind a
   switch: below); **the night** (built the same day, behind the same switch: below); **the Moon** (built the same
   day: below); the clock's dial, the sea's mirror, phones.
3. **The seamless rise.** The air's scattering from the beach to space; the Earth as a globe under the island
   (his clean Earth: no city lights), the island at its real place; numerical precision at planetary scale, so
   that a metre on the sand and the distance to the Moon live in one picture without a seam.
4. **The Moon**, the first other world: to fly to, in its real light time of a second and a quarter, and to land on.
5. **Travel in real light time.** The throttle to c; journeys that take the real light time and go on while
   logged off; targets, a map of the system, turning round and rerouting; the universe held still in transit.
6. **The other worlds**, one at a time, each finished before the next begins: real maps, rings, air, the Sun.
   Then the small bodies: Ceres and the belt, comets, the Kuiper belt.

## Where it stands

**Step 1 is built.** `src/game/solar/` is the clockwork: five plain modules with no page and no three in them.
`test/solar.test.mjs` (22 checks) holds it to the sky. **Step 2's first part is built behind a switch** (the
air and the Sun: its own section below): three more plain modules beside the clockwork, one that draws, and
`test/sky.test.mjs` (18 checks). **Its second part, the night, is built behind the same switch** (its own section
below): the stars, the Milky Way, the zodiacal light, the airglow, the planets, the Moon's light and the eye at
night, in `night.js` and two generated files, and `test/night.test.mjs` (20 checks). **Its third part, the Moon,
is built behind it too** (its own section below): `moon.js`, two maps and their numbers, and `test/moon.test.mjs` (9
checks). **The base layer's first slice is built behind it as well** (its own section below): the planets as globes,
with Mercury, Mars and Jupiter, in `globes.js`, a generated file and three maps, and `test/globes.test.mjs` (11 checks).
The world tab uses them only when the page's address says `?sky=true`.

| file | what it is |
|---|---|
| `ephemeris.js` | the clock, the places, the rotations, the light time, the sky. The only file with logic. |
| `bodies.js` | what each of the 34 bodies is: its pull, size, rotation model, albedo, colour, air, rings. Generated. |
| `vsop87b.js` | the eight planets: VSOP87B cut to 3,820 terms, and 45 fitted for the giants. Generated. |
| `elp2000.js` | the Moon: ELP 2000-82B cut to 1,032 of its 37,872 terms, and 3 numbers fitted. Generated. |
| `orbits.js` | 20 moons and 4 far dwarf planets: small theories fitted to JPL's ephemerides. Generated. |

The bodies: the Sun; Mercury, Venus, the Earth and the Moon, Mars with Phobos and Deimos; Jupiter with Io,
Europa, Ganymede, Callisto; Saturn with Mimas, Enceladus, Tethys, Dione, Rhea, Titan, Iapetus; Uranus with
Miranda, Ariel, Umbriel, Titania, Oberon; Neptune with Triton; Pluto with Charon; Eris, Haumea, Makemake.

What it answers (`ephemeris.js`; every angle in degrees unless said, every length in kilometres, in doubles):

- `position(id, when, out)`: from the Sun's centre, on the ecliptic and equinox of J2000 (the ICRF turned about x
  by 84381.448 arcsec: the frame JPL Horizons calls "Ecliptic of J2000.0"). `relative(id, when, out)`: from its
  parent's centre. `velocity(id, when, out)`: km/s. `centreOfMass(when, out)`: the solar system's.
- `orientation(id, when, out)`: a quaternion `[x, y, z, w]` from body-fixed axes (z the north pole, x through the
  prime meridian) to that frame, by the IAU's models; the Earth's by precession, nutation and sidereal time.
- `lightTime(a, b, when)`: seconds for light, or a ship at c, leaving `a` now to reach `b` where `b` will then
  be. Either end may be a body or a point `[x, y, z]`: a ship rerouting mid-flight. `distance(a, b, when)`.
- `sky(lat, lon, when, out, opts)`: what an observer on the Earth sees. For every body: altitude and azimuth
  (and the same as a unit vector east, north, up), lifted by the air unless asked not to be; right ascension
  and declination of date; distance and light time; angular diameter; apparent magnitude; the lit fraction,
  phase angle and elongation; the position angles of the bright limb, of the body's north pole and of the
  observer's zenith; the point of the body under the observer (for the Moon, its librations) and the latitude
  under the Sun. Light time, the Sun's bending of light, the observer's place and motion on the turning
  Earth (the Moon's parallax of up to a degree), aberration, precession and nutation are all in it. `opts.height`
  carries the observer from the beach to orbit, the air thinning as it goes.
- `apparent(from, id, when, out, velocity)`: the same seeing from any point in space.
- `horizonMatrix(lat, lon, when, out)`: the turn that takes a star catalogue's J2000 directions onto that
  horizon. `gmst`, `gast`, `lst`: sidereal time. `refraction(alt)`: the air's lift (Saemundsson's formula).
- `julianTT`, `fromTT`, `deltaT`: the clock. `when` is a Date or the milliseconds of the UTC clock.

Every function is a pure function of its arguments, writes into the caller's `out`, and makes no array or
object once warm.

## What was measured

All of it is what `node test/solar.test.mjs` measures and prints, on fixtures fetched once from JPL Horizons
(`test/fixtures/solar/`, each with the question that was asked). The test fails if a row here stops being true.

### Where things are

Against Horizons' own vectors (DE441 for the planets and the Moon; its satellite ephemerides MAR099, JUP365,
SAT441, URA184, NEP098, PLU060; its small-body solutions for the dwarf planets) at 40 dates drawn at random
across 1900-2100, which no fit ever saw. Worst of the 40:

| body | angle from its parent (the Sun; its planet for a moon) | angle in the Earth's sky | place (km) | distance from its parent (km) |
|---|---|---|---|---|
| Mercury | 0.09" | 0.105" | 31 | 10 |
| Venus | 0.06" | 0.133" | 31 | 20 |
| Earth | 0.08" | n/a | 60 | 32 |
| Moon | 0.30" | 0.297" | 0.61 | 0.34 |
| Mars | 0.13" | 0.172" | 156 | 91 |
| Phobos | 0.0028° | 0.173" | 0.46 | 0.14 |
| Deimos | 0.0024° | 0.171" | 1.00 | 0.24 |
| Jupiter | 0.11" | 0.109" | 556 | 460 |
| Io | 0.0030° | 0.110" | 23 | 6.88 |
| Europa | 0.0044° | 0.121" | 51 | 22 |
| Ganymede | 0.0041° | 0.106" | 81 | 58 |
| Callisto | 0.0030° | 0.115" | 100 | 46 |
| Saturn | 0.20" | 0.208" | 1,343 | 805 |
| Mimas | 0.0076° | 0.209" | 26 | 14 |
| Enceladus | 0.0040° | 0.209" | 17 | 5.35 |
| Tethys | 0.0033° | 0.209" | 17 | 7.49 |
| Dione | 0.0018° | 0.210" | 12 | 4.62 |
| Rhea | 0.0037° | 0.210" | 34 | 7.94 |
| Titan | 0.0022° | 0.205" | 48 | 12 |
| Iapetus | 0.0044° | 0.211" | 273 | 66 |
| Uranus | 0.18" | 0.171" | 2,610 | 2,135 |
| Miranda | 0.0056° | 0.171" | 13 | 5.88 |
| Ariel | 0.0028° | 0.171" | 9.40 | 2.93 |
| Umbriel | 0.0040° | 0.171" | 19 | 6.61 |
| Titania | 0.0035° | 0.170" | 26 | 23 |
| Oberon | 0.0031° | 0.173" | 33 | 19 |
| Neptune | 0.11" | 0.107" | 2,408 | 1,007 |
| Triton | 0.0023° | 0.107" | 14 | 0.25 |
| Pluto | 0.11" | 0.117" | 4,358 | 3,255 |
| Charon | 0.0018° | 0.117" | 0.60 | 0.01 |
| Eris | 0.03" | 0.031" | 2,746 | 2,397 |
| Haumea | 0.13" | 0.126" | 4,269 | 1,665 |
| Makemake | 0.17" | 0.165" | 6,094 | 3,834 |

For scale: an arcsecond is a 1,800th of the Moon's width; the sharpest eye resolves about sixty of them. Every
body is within a third of an arcsecond of its true place in the Earth's sky, and every moon within a hundredth of
a degree of its true place round its planet (Io to 23 km of a 1,821 km radius).

**The standard the test holds**, a little above what the 40 dates show, because a longer run finds a little more
(below): planets 0.4" from the Sun and 0.6" in the Earth's sky; the Moon 0.6" and 1.5 km; dwarf planets 1.0";
moons 0.012° round their planets and 0.35" in the Earth's sky.

**A longer run.** While the tables were being made, each was measured at 300 other random dates (not in the
repository; the build scripts print them). Worst of the 300: Mercury 0.12", Venus 0.09", Earth 0.10", Mars
0.17", Jupiter 0.23", Saturn 0.27", Uranus 0.26", Neptune 0.15" (from the Sun); the Moon 0.41" and 0.43 km; the
moons at most 0.0102° (Mimas, 33 km), and in kilometres Iapetus 297, Callisto 121, Oberon 85, Ganymede 80, Titan 58,
Europa 48, the rest under 40; from the solar system's centre of mass Pluto 0.22", Eris 0.04", Haumea 0.54",
Makemake 0.83".

**The centre of mass.** `centreOfMass()` is within 162 km of Horizons' (the Sun swings up to 1,307,354 km from it):
it is the eight planets' doing here; Pluto, the asteroids and the belt beyond Neptune are left out.

**Outside the two centuries** the fitted parts are not valid and the cuts were not made for it, but it wears
slowly. Measured at 1800, 1850, 2150 and 2199: Mercury 0.1", Venus 0.1", Earth 0.1", Mars 0.3", Jupiter 0.1",
Saturn 0.2", Uranus 1.1", Neptune 0.5", the Moon 0.5". The moons and dwarf planets have not been measured
outside 1900-2100 and must not be trusted there.

**The year 3000**, which the place is named for. Measured at 2500, and twice in 3000: Mercury 0.6", Venus 1.1",
Earth 0.8", Mars 9.6", Jupiter 1.4", Saturn 3.8", Uranus 15.7", Neptune 1.6", the Moon 11.1" at worst (Mars and
the giants against their systems' centres of mass: JPL's planet-centre ephemerides end near 2200). A millennium
out, the Sun, the Moon and the planets are still within a quarter of an arcminute of where they will be, which is
less than the eye can tell; where each moon will be along its orbit is not known to this clockwork.

### The sky from Lord Howe Island

`sky(-31.55, 159.08, ...)` with no air, against Horizons' observer table for the same place (its apparent,
airless quantities) at 14 instants drawn at random across 1973-2026. Worst of the 14:

| body | right ascension and declination | altitude and azimuth | magnitude | lit fraction (% of the disc) | point under the observer: longitude, latitude | bright limb | north pole's position angle |
|---|---|---|---|---|---|---|---|
| Sun | 0.08" | 10.9" | 0.002 | 0.0000 | 0.0004°, 0.0000° | 0.000° | 0.0000° |
| Moon | 0.22" | 11.1" | 0.021 | 0.0048 | 0.0024°, 0.0023° | 0.005° | 0.0033° |
| Mercury | 0.08" | 11.2" | 0.001 | 0.0086 | 0.0000°, 0.0000° | 0.011° | 0.0000° |
| Venus | 0.09" | 11.4" | 0.001 | 0.0058 | 0.0000°, 0.0000° | 0.007° | 0.0000° |
| Mars | 0.12" | 11.1" | 0.093 | 0.0024 | 0.0001°, 0.0000° | 0.005° | 0.0001° |
| Jupiter | 0.17" | 11.6" | 0.001 | 0.0004 | 0.0024°, 0.0000° | 0.009° | 0.0000° |
| Saturn | 0.27" | 11.8" | 0.001 | 0.0002 | 0.0020°, 0.0000° | 0.008° | 0.0000° |
| Uranus | 0.20" | 10.9" | 0.021 | 0.0001 | 0.0005°, 0.0000° | 0.000° | 0.0001° |
| Neptune | 0.17" | 11.1" | 0.015 | 0.0000 | 0.0006°, 0.0000° | 0.000° | 0.0001° |
| Pluto | 0.18" | 11.7" | owed | 0.0000 | 0.0000°, 0.0000° | 0.000° | 0.0001° |
| Io | 0.17" | 11.6" | owed | 0.0008 | 0.0000°, 0.0002° | 0.005° | 0.0000° |
| Titan | 0.28" | 11.7" | owed | 0.0002 | 0.0000°, 0.0000° | 0.008° | 0.0001° |

- **Right ascension and declination** do not depend on how far the Earth has turned: they are the ephemeris, the
  light time, the Sun's bending of light, aberration, precession, nutation and, for the Moon, the observer's own
  place. All within 0.3".
- **Altitude and azimuth** also carry the Earth's turning, and the 11" is one thing: UT1 - UTC, the difference
  between the Earth's real rotation and the clock, which no clock can know ahead (it is kept under 0.9 s, 13.5").
  Local sidereal time is 0.787 s from Horizons' at worst, for the same reason. Nothing else is in that column.
- **Magnitude**: Mallama and Hilton's equations, which Horizons and the Astronomical Almanac use. Mars is 0.09
  off at worst because its surface markings turn it by up to 0.06 mag and that table is owed. The Moon's is the
  classical phase law (0.026 mag a degree and a fourth-power term, as Allen's Astrophysical Quantities gives it, from
  memory) and agrees with Horizons to 0.02. The moons' and dwarf planets'
  magnitudes are owed and are `NaN`, not guessed.
- **The point under the observer** is the face turned to us: for the Moon, its librations, to 0.0024°. Io, Titan,
  Mars, Jupiter (System III), Mercury's wobble and Neptune's all come from the same few lines and the IAU's tables.
- The bright limb is compared where a phase can be seen (phase angle over 3°).

**The air.** With refraction on, the Sun's altitude between the horizon and 30° is within 1" of Horizons' refracted
table. At the horizon the lift is 29 arcminutes, nearly the Sun's whole width: when it seems to sit on the sea it has already set.

**A day on the island**, 21 November 2026 (UTC+11): sunrise 05:13:38, the Sun due north 12:09:25, sunset 19:05:34.
Horizons marks the minutes 05:14, 12:10 and 19:06 (the first minute after each).

### Two things people watched

- **The total solar eclipse of 8 April 2024.** At NASA's published place and instant of greatest eclipse
  (25°17.2'N 104°08.3'W, 18:17:18.3 UT; F. Espenak's path table) the centres of the Sun and the Moon are 0.3" apart,
  the Moon's disc holds the whole of the Sun's, and the Sun stands at 69.79°, 149.39° (published 69.8°, 149.4°). At
  five more points of the published central line it is total. Totality there lasts 272.1 s with the sizes this
  table carries, or 267.9 s with the Sun and Moon the size NASA took them to be: published, 268.1 s. Its middle
  is 0.8 s from the published instant. Two degrees north of the line it is not total.
- **Jupiter and Saturn, 21 December 2020.** From the Earth's centre they close to 6.11 arcminutes, a tenth of a
  degree, a fifth of the Moon's width; the gap is within 0.06" of Horizons' through the day.

Two more that fell out of the light-time table below and were not looked for: the Moon's closest approach of
the century comes out on 6 December 2052 at 356,422 km, and Mars' on 27 August 2003 at 55,757,982 km. Both are
the dates the almanacs give; the figure NASA gave for Mars in 2003, as remembered and not fetched again, was
55,758,006 km.

### The light times that will govern travel

From the Earth's centre to each body's, at their nearest and farthest between 2000 and 2100
(`node scripts/solar/light.mjs`). A journey at the speed of light takes this long, and no journey is shorter.

| from the Earth to | nearest (km) | light time | on | farthest (km) | light time | on |
|---|---|---|---|---|---|---|
| the Moon | 356,422 | 1.189 s | 2052-12-06 | 406,707 | 1.357 s | 2002-03-14 |
| the Sun | 147,091,163 | 8 min 11 s | 2020-01-05 | 152,104,288 | 8 min 27 s | 2019-07-04 |
| Mercury | 82,127,443 | 4 min 34 s | 2061-05-31 | 217,149,243 | 12 min 04 s | 2034-12-03 |
| Venus | 39,542,109 | 2 min 12 s | 2093-12-17 | 259,650,448 | 14 min 26 s | 2000-06-11 |
| Mars | 55,757,982 | 3 min 06 s | 2003-08-27 | 400,373,068 | 22 min 16 s | 2066-08-25 |
| Jupiter | 591,295,049 | 32 min 52 s | 2022-09-26 | 965,486,386 | 53 min 41 s | 2016-09-25 |
| Saturn | 1,201,476,442 | 1 h 06 min 48 s | 2091-12-27 | 1,653,065,861 | 1 h 31 min 54 s | 2076-12-23 |
| Uranus | 2,586,528,765 | 2 h 23 min 48 s | 2051-03-14 | 3,155,456,932 | 2 h 55 min 25 s | 2093-03-14 |
| Neptune | 4,310,539,829 | 3 h 59 min 38 s | 2041-10-28 | 4,669,448,781 | 4 h 19 min 36 s | 2099-09-06 |
| Pluto | 4,379,312,784 | 4 h 03 min 28 s | 2000-06-01 | 7,458,541,764 | 6 h 54 min 39 s | 2099-04-24 |

`lightTime(a, b, when)` is the exact figure for a departure: it solves for where the target will be when the
light arrives, so a ship leaving for Mars is told the time to where Mars will be, not to where it is.

### What it costs

On the machine it was built on (an M2 MacBook Air, Node 24), once warm: the place of all 34 bodies, **0.09 ms**;
with the whole apparent sky of 33 bodies from the island and one light time, **0.68 ms**: four hundredths of
a frame at 60 a second, if everything is asked every frame, which nothing needs (the planets creep; `opts.ids`
asks for a few). No array or object is made; about 0.7 KB of the engine's own boxed numbers are left per such frame
(two for each body asked about), which is 40 KB a second: nothing a collector notices. The series are 112.5 KB of
source (VSOP87B 72.5, ELP 20.2, the orbits 19.8), with `bodies.js` 22 KB and `ephemeris.js` 43 KB beside them.

## Step 2, first part: the air and the Sun (22 November 2026)

Standing on the island's beach, the sky is the sky over that beach at the world's clock's instant: the Sun where
the clockwork sees it, the air lit by it in real units from noon through sunset to the end of twilight, and the
land, the sea, the buildings, the ships and the bodies lit by the two and standing in that air.

**It is behind a switch, and off.** `?sky=true` in the page's address draws the island under the true sky; without
it nothing has changed, for anyone. It stays so until the night and the Moon are made and looked at, so that nobody
meets a half-made sky (after sunset there is, for now, nothing in it). Three more words in the address, for pictures
and for judging: `&at=2026-11-21T07:10:00Z` holds the world's clock at an instant, `&ev=1` adds stops to the
exposure, and `&curve=none` (or `agx`, or `aces`) draws the picture with another curve than the one chosen. The
void is not touched.

| file | what it is |
|---|---|
| `solar/clock.js` | the world's clock: the real UTC instant, read by everything; an offset (for a later dial); a pin from the address |
| `solar/air.js` | the air as numbers: the medium, the two tables, the light down a line of sight, the Sun above the air, the eye's exposure; and the same written out for the GPU from the same constants |
| `solar/daylight.js` | what the Sun and the air give a place at an instant: where the Sun is seen (the clockwork's `sky()`), what arrives of it, the sky's light on level ground, how bright the scene is to an eye |
| `../sky.js` (`src/game/sky.js`; it draws, with three.js) | the tables on the GPU, the dome and the Sun's disc, the air between the eye and every material, the lights, the exposure |

### The method, and what was ported

S. Hillaire, "A Scalable and Production Ready Sky and Atmosphere Rendering Technique" (EGSR 2020), from the paper
and from his reference implementation (github.com/sebh/UnrealEngineSkyAtmosphere; MIT, Copyright (c) 2020 Epic
Games, Inc.; its notice is kept at the foot of `air.js`). Ported from `RenderSkyCommon.hlsl`,
`RenderSkyRayMarching.hlsl` and `SkyAtmosphereCommon.hlsl`: the medium's three parts and their profiles; the
transmittance table and its layout (E. Bruneton's); the multiple-scattering table (64 directions, the second
order's light and the share scattered on, every later order as a geometric series); the march along a line of
sight, each step's light integrated against its own extinction; the two phase functions; the table of the sky as
seen (192 x 108, finest at the horizon and toward the Sun) and the way a direction is turned into a place in it;
the air between the eye and the land as 32 slices of the view out to 128 km, squared in depth.

Where it departs from the reference, and why:

- **Heights, not radii.** A ray is followed in the observer's own frame and only heights above the ground are
  formed, by differences that keep their figures in a GPU's single precision (a metre in 6,371 km is its seventh
  figure). The eye's height is a number handed in each frame: 2 m on the beach, 875 m on Mount Gower, and (to
  100 km, the top of the air) whatever a later stage raises it to.
- **The Earth's shadow is found, not sampled.** The reference asks each sample whether the ground hides the Sun.
  Here the stretch of each ray that lies in the cylinder behind the planet is worked out once, and the samples
  are laid on either side of its edge. Twice the samples change a twilight look by under 2% (the test holds this);
  stepped across, the shadow's edge bands.
- **The two tables that depend only on the air are made once, in doubles, in JavaScript** (about 300 ms on the
  M2), and handed to the GPU as they are: what the tests measure is what the picture reads. The transmittance
  table's first and last entries stand exactly on the zenith and the horizon (Bruneton's mapping; the reference
  lets it go, which costs 2% of the depth straight up). The multiple-scattering table's lowest row is at the
  ground (the reference's is 1 km up, by a slip of units).
- **The tables the GPU makes are kept over the sky's own light.** They hold half floats (three figures between
  6e-5 and 65,000), and the sky runs through eight powers of ten from noon to the end of twilight; so each holds
  luminance over the sky's light on level ground at that moment, a number near 1 at any hour.
- **The air between eye and land is one picture** (32 squares side by side, read twice and mixed), drawn in one
  pass a frame. Every material that took fog takes this instead, in light (before the screen's own encoding), and
  what is itself added light (a flame, a glow) is only dimmed by it.
- **A ray into the sea** carries the Sun's light off the water in the sky table too, as the reference has it for
  the multiple scattering only.

### The medium: what is physical

- **The Earth**: a sphere of its mean radius, 6,371.008 km (`bodies.js`); the air ends 100 km up.
- **The clear air (Rayleigh)**: its depth straight up is the measured one, 0.008569 λ^-4 (1 + 0.0113 λ^-2 +
  0.00013 λ^-4) at 1013.25 hPa (J. E. Hansen and L. D. Travis, Space Sci. Rev. 16, 527, 1974), at the 1014 hPa
  `bodies.js` carries. Its thinning with height is the **U.S. Standard Atmosphere, 1976**: seven layers of
  temperature, the density following from each (within 0.002% of the standard's own table at nine heights). The
  paper has one exponential of 8 km, and NASA's fact sheet gives 8.5: either is right near the ground and for
  the whole column, and two to three times too dense from 30 to 50 km, which is the air twilight is made of.
  With one exponential the end of civil twilight came out at 8.4 lux; with the standard atmosphere, 2.8 (the
  Explanatory Supplement: 3.4).
- **Three wavelengths, the screen's own**: 611, 549 and 464 nm, the dominant wavelengths of sRGB's red, green
  and blue. The paper, after Bruneton, has 680, 550 and 440. That pair of ends scatters six times apart where
  the screen's colours scatter three: its day was bluer than the sky is, and its red sat beyond the ozone
  layer's absorption, so twilight came out purple. With the screen's own, the zenith by day is red : green :
  blue = 0.73 : 1 : 1.75 (a blue sky of 15,000 to 25,000 K on the CIE's daylight locus is 0.73 to 0.67 : 1 :
  1.67 to 1.89), and twilight is the blue hour.
- **The haze (Mie)**: a clean sea air. Depth 0.06 at 550 nm: what ships far from land measure over the open
  ocean (0.06 to 0.07 at 500 nm: A. Smirnov et al., J. Atmos. Sci. 59, 501, 2002, and J. Geophys. Res. 114,
  D06204, 2009, the Maritime Aerosol Network; island stations, which today's continents reach, average 0.11).
  Single-scattering albedo 0.99 (sea salt hardly absorbs); grey; scale height 1.2 km and Cornette-Shanks with
  g = 0.8, as the paper has them. Level with the sea a hill 28 km off keeps 18% of its contrast: Ball's Pyramid
  stands faint, as it did.
- **Ozone**: 300 Dobson units in one layer, a tent from 10 to 40 km with its peak at 25 (Bruneton's 2017 model,
  which the paper takes); its cross-sections are that model's table (the University of Bremen's measurements at
  233 K, in bins of 10 nm), read at the three wavelengths.
- **The sea under it** gives back 6% of what falls on it.
- **The Sun above the air**: 1361 W/m2 (the IAU's nominal solar constant, 2015 Resolution B3) times 97.94 lm/W
  (133.8 klx over 1366.1 W/m2: the luminous solar constant of S. Darula, R. Kittler and C. Gueymard, Solar
  Energy 79, 559, 2005, as Kittler and Darula quote it, over the solar constant it was worked out with):
  133,300 lux at one astronomical unit, by the inverse square of the true distance (136,572 lux on 21 November).
  It is taken as white there, as the clockwork takes it.
- **The Sun's disc**: its true angular size where `sky()` sees it; its mean luminance is its lux over its solid
  angle (1.96e9 cd/m2 above the air); darkened to the limb as I(µ) = µ^a, a = -0.023 + 0.292 / λ (D. Hestroffer
  and C. Magnan, Astron. Astrophys. 333, 338, 1998), which keeps the mean; dimmed and reddened by the
  transmittance table along each pixel's own line; and flattened near the horizon by the clockwork's own
  refraction (Saemundsson's formula, undone for each pixel to find where its light really comes from).
- **Units**: lux and cd/m2 throughout. Each colour's number is "lux, were the light white", and the luminance
  is 0.2126 R + 0.7152 G + 0.0722 B.

### The world lit by it, and the eye

- **The key light** is the Sun through the air: its direction where it is seen, its colour and strength the
  transmittance table's, by how much of the disc clears the horizon. **The fill** is the sky's own light on level
  ground (an integral of the sky over the dome, kept for each quarter degree of the Sun's height and read
  between): half of it by a light from above and below (below, what the ground gives back), half by the sky
  wrapped round whatever stands in it (the same table, unrolled and blurred, made again when the Sun has moved
  a fifth of a degree), at each material's own share of it. Torches and plasma keep their own light.
- **The eye, in two steps**, both from G. Krawczyk, K. Myszkowski and H.-P. Seidel, "Perceptual effects in
  real-time tone mapping" (SCCG 2005). **The key**: the eye is adapted to a luminance L (what the meter reads,
  eased in time), and that level is given the scene value 1.03 - 2 / (2 + log10(L + 1)): 0.69 in full day, 0.16
  at the end of civil twilight, 0.032 at 0.01 cd/m2 (under that, where rods alone see, the night's part carries it
  on down: "The eye at night", below). A bright scene is drawn bright and a dark one dark, as vision
  takes them. The exposure is that value over L, one number for everything, and every light is multiplied by
  it before it is used (so the picture is still drawn straight to the screen, once). **The curve**: a scene value
  x is shown as x (1 + x / 64) / (1 + x) (Reinhard's curve, the one their method uses: half-way up at x = 1 and
  white at x = 8, which in full day is about twelve times the luminance the eye is adapted to, and at the end of
  civil twilight fifty), on the luminance, the colour's hue kept; a colour the screen cannot
  reach at that brightness gives up saturation, not hue. So white sand in the noon Sun is shown at two thirds
  of white and keeps its detail, while the sky, a sixth as bright, is a luminous blue.
- **Why a curve, when the game had none.** The game drew what was past the screen's white as white, and its
  painted sky stood far above the land's own brightness. The true sky's light spans more than a screen holds:
  with no curve and the land exposed as it was, noon came out as a camera with no film curve records it, a
  dark slate sky over a bright beach, a stop and a half under what an eye standing there sees (`&curve=none`
  shows it: the first pictures were made so). Three curves were then drawn side by side at six moments from
  noon to the end of civil twilight (three.js's AgX and ACES beside Reinhard's, each given the adapted level at
  the same brightness): AgX came out flat and grey (it gives up colour early by design), ACES dark and hard in
  the land with the Sun's glare spreading wide, Reinhard's bright and clear with the blue kept. Reinhard's was
  chosen, by those pictures. Things drawn in the screen's own terms (a flame, a glow, the inside of a room,
  a thing with no light on it) are not passed through it: they keep their own brightness, and a room is handed
  the Sun's and the sky's light as the screen shows them.
- **The meter** reads the model, not the picture: fifteen looks across the view (the sky where a look clears
  the horizon, an average scene on the ground where it does not: one that gives back 18% of the light, lit as
  its best-lit face is), weighted to the middle as a camera's is; and the eye is never so open that the sky in
  view is, taken together, shown past seven tenths of white (facing a low Sun the land goes dark rather than the
  sunset white). It follows a brighter scene half-way in 0.35 s and a darker one in 1.7 s.
- **The eye's veil round the Sun** (glare): the CIE's general disability glare equation (CIE 146:2002, after
  J. J. Vos), for a 30-year-old eye, added in light to the sky and to whatever stands in front of it, by how
  much of the Sun's disc is in sight: seven marks on the disc, which the GPU is asked about each frame (an
  occlusion query), so a palm's trunk, a ship or the body takes the glare away as it takes the disc. The equation
  is for a point and is not defined under 0.1 degrees: nearer the Sun's middle than its limb the veil is held at
  its value at the limb (held at 0.1 degrees, it rose 17.5 times inside the disc and showed through a dark
  glass as a bright spot a fifth of a degree across in the disc's middle; as played the disc is past white either
  way). **The veil is the eye's, so it is measured at the angles the eye sees** (since 2 December 2026): a view
  narrowed from the eye's own 55 degrees is a magnification M = tan(27.5 deg) / tan(fov / 2) (never under 1: the view's
  widening at speed is the game's, not a lens), and what stands t degrees from a light in the sky stands M t from it at
  the eye; the light's held disc, a point's held tenth of a degree and how far each veil reaches are all reckoned there
  (`air.js magnification`, `sky.js uAirMag`). Before, a veil kept its size in the sky: at ten times a point's held
  tenth of a degree was a lavender disc 70 pixels across round a planet of two (Saturn and Jupiter in the second
  slice's narrowed views); now the glare round a point keeps the size it has as played.
- **The sea** under the true sky reads the sky itself where each ripple throws the eye's line. (Its mirror of
  the Sun and the Moon is the fourth part's.)

### What was measured

`node test/sky.test.mjs` measures and prints these (no GPU), and fails if a line here stops being true.

- The standard atmosphere's density, nine heights from 5 to 80 km against its own table: within 0.002%; its column 8.454 km of sea-level air.
- Depth straight up (611, 549, 464 nm): 0.1605, 0.1843, 0.2581; a Sun overhead arrives with 83.2% of its light.
- Grazing the sea: 35.2 times the overhead air (Kasten and Young measure 38.1, with the air's bending); the table is within 0.2% of a slow sum there; what is left of the Sun on the horizon: 2.9e-4, 9.8e-5, 4.2e-6.
- Of the light sent to level ground, what arrives (Sun and sky): 90°: 94%, 60°: 93%, 30°: 87%, 10°: 64%, 5°: 49%, 2°: 46%; the most of a uniform glow scattered on: 0.309.
- The Sun above the air at 1 au: 133,300 lux; its disc's mean luminance 1.96e9 cd/m2; limb darkening exponents (611, 549, 464 nm) 0.455, 0.509, 0.606.
- The Sun seen 0.2° up is 27.2' high and 32.4' wide.
- The Sun's own colour at the ground (red and blue over green): noon 1.02, 0.93; seen half a degree up 2.43, 0.08; the zenith by day 0.73, 1.75 (a blue sky of 15,000 to 25,000 K on the CIE's daylight locus is 0.73 to 0.67, 1.67 to 1.89), at the end of civil twilight 0.62, 2.75.
- Opposite a Sun 2° down: the Earth's shadow 2° up 49.2 cd/m2, the band 12° up 112, the sky 40° up 78.7; red over blue 0.59 in the shadow, 0.93 in the band, 0.53 above it.
- Noon on the beach, as played: the scene reads 6,427 cd/m2 and is given the scene value 0.69 (exposure 1.07e-4 per cd/m2); the sky to the south is shown at sRGB 118, 138, 177 20° up and 155, 170, 191 at 3°; sand that gives back 40% of the light at 65% of white, a white sheet at 86%; half-way to a brighter scene in 0.35 s, to a darker in 1.73 s.

The light on level ground and the zenith, from the island on 21 November 2026 (UTC+11):

| when | local time | the Sun as seen | the Sun's light, facing it (lux) | the sky's, on level ground (lux) | both, on level ground (lux) | the Explanatory Supplement's fit (lux) | the zenith (cd/m2) |
|---|---|---|---|---|---|---|---|
| noon | 12:09:25 | 78.33° | 113,190 | 14,762 | 125,611 | 120,608 | 13,635 |
| the Sun 20° up | 17:22:32 | 20.00° | 80,266 | 9,952 | 37,405 | 27,242 | 1,077 |
| the Sun 5° up | 18:36:29 | 5.00° | 21,322 | 4,014 | 5,872 | 4,334 | 524 |
| sunset (the Sun seen on the horizon) | 19:03:55 | 0.00° | 12.1 | 938 | 938 | 536 | 158 |
| the end of civil twilight | 19:32:15 | -6.00° | 0.0 | 2.80 | 2.80 | 3.41 | 0.42 |
| the end of nautical twilight | 20:04:52 | -12.00° | 0.0 | 0.0050 | 0.0050 | 0.0081 | 0.00092 |

Opposite the Sun as it goes down (the Earth's shadow and the band over it, the Belt of Venus), seen from the
beach (the eye 2 m up) on 21 November: the sky's luminance (cd/m2) and its colour (the CIE's x, y, from the
screen's three colours; a white is 0.313, 0.329, and a smaller x and y is bluer) at four heights above the
horizon, by `air.js`'s own march (48 steps a look). The GPU's own table of the sky as seen, read back where the
dome reads it at the game's eye on the beach (5.3 m up), gives the same sixteen cells within 0.6% in luminance
and 0.001 in x and y (22 November, the M2's chip):

| the Sun | 2° up | 6° up | 12° up | 30° up |
|---|---|---|---|---|
| 1° down | 123; 0.293, 0.307 | 243; 0.326, 0.338 | 312; 0.301, 0.317 | 220; 0.278, 0.288 |
| 2° down | 49.2; 0.284, 0.296 | 67.4; 0.303, 0.305 | 112; 0.299, 0.307 | 95.5; 0.276, 0.282 |
| 3° down | 34.5; 0.283, 0.294 | 31.8; 0.268, 0.274 | 38.9; 0.274, 0.277 | 38.4; 0.265, 0.265 |
| 4° down | 20.0; 0.282, 0.292 | 17.9; 0.265, 0.271 | 15.6; 0.256, 0.257 | 14.1; 0.251, 0.248 |

The method gives the shadow and the band: a degree and two degrees down, the sky 2 degrees up is half as bright
as the sky 12 degrees up and bluer, and between them, about 6 degrees up, is the warmest colour in that sky (the
light there has come a long way through the air and lost its blue; under it the air is in the planet's shadow).
Three degrees down the two have run together to within a quarter, and at four the sky only darkens upward. In
the real sky the band can still be made out a little later than that: the shadow's edge here is the single
scattering's, and the light scattered more than once, which the method spreads evenly, fills it in. Nothing is
painted in to make up the difference.

The last column but one is the fit in the Explanatory Supplement to the Astronomical Almanac (P. K.
Seidelmann, ed., 1992, section 9.33, after Brown 1952), typed from memory and held by its own published figures
(759 lux for a Sun on the horizon, 3.41 at 6 degrees down, 0.0081 at 12). It is for an average clear sky; the
island's sea air is cleaner, so a low Sun comes through it a third brighter, and at sunset nearly twice. From 6
degrees down the model falls short of it (0.82 at the end of civil twilight, 0.62 at the end of nautical): the
light there has been scattered more than twice, and bent, and the method takes the first as the same in every
direction and leaves the second out.

**On the GPU** (measured by a probe on the M2's own chip, headless Chromium on Metal; not in `npm test`):

- **The GPU's sky is the model's.** The table of the sky as seen, read back and set against `air.js`'s own march
  at 555 of its entries, at seven heights of the Sun from noon to 10 degrees down: the worst entry is 0.25% off,
  the mean under 0.15%.
- **The Sun's disc, measured in the picture** (22 November, after the veil was held inside the disc: below;
  through a probe's dark glass of 12 to 19 stops, so that its middle is short of white; the eye turned 5 degrees
  aside, so that the body is not in front of it). As played, in a window 1912 pixels high (32.05 pixels a degree
  at its middle), it is 16.4 to 16.6 pixels wide from edge to edge where its light falls fastest; its true 0.5394
  degrees on 21 November are 17.3 pixels there, and a disc that small, darkened to its limb, loses most of a pixel
  to that way of finding an edge. Drawn again with the view ten times narrower (a telescope: 320.5 pixels a
  degree), it is 0.5348 to 0.5350 degrees wide by where its light falls fastest and 0.5408 by where its light
  crosses a fifth of the way up from the sky round it: the true 0.5394 lies between the two, within 1% of each.
  Its height over its width:

  | the Sun as seen | 20° | 5° | 2° | 1° | 0.5° | 0.2° |
  |---|---|---|---|---|---|---|
  | through the telescope (the sky alone) | 0.999 | 0.976 | 0.926 | 0.886 | 0.855 | 0.841 |
  | as played (17 pixels across) | 0.99 | 0.96 | 0.93 | 0.88 | 0.85 | 0.81 |
  | the clockwork's refraction predicts | 0.998 | 0.975 | 0.926 | 0.884 | 0.856 | 0.840 |

  As played, at 0.2 degrees the sea takes the lowest 0.02 degrees of the disc (0.806 through the telescope with
  the land and sea drawn): its lower limb is seen 0.025 degrees under the level, above the round Earth's horizon
  (0.05 degrees under it from the beach) but under the edge of the flat sea (below, "A round Earth under a flat
  island"). Its middle goes from sRGB 113, 110, 101 at 20 degrees (through 19 stops) to 191, 124, 29 at 0.2
  (through 12); low down its upper half is the brighter (at 0.2 degrees 213, 140, 36 a fifth of the way in from
  its top, 133, 81, 13 from its bottom), its light coming through less air.
- **The glare is cut with the disc.** With the eye swept across the Sun behind the body, the share of the disc
  in sight reads 1 in the clear and 0 behind the body or a palm's trunk.
- **Frames** (measured again on 22 November with the code as it stands, nothing else of the probe's running).
  At the game's pixel cap (a window of 1470 x 956 points at two pixels a point: 2940 x 1912 drawn), standing,
  walking and turning at noon, facing a Sun 5 degrees high, and at dusk, about 1,140 frames a run: with the true sky,
  two runs, 16.7 ms a frame, sixty a second, the 99th percentile 16.8 (the longest frame 33 ms); without
  it, one run the same and one with a few frames of 33 to 83 ms at noon, where the true sky is not drawn at all (the
  machine's own load: the Mac was in use). The sky's own share: 0.12 to 0.14 ms of the page's thread a frame; on
  the GPU, the air between eye and land 0.03 to 0.07 ms every frame, the sky as seen 0.63 to 0.77 ms when the Sun
  has moved a hundredth of a degree (every two seconds or so of the real clock), the wrapped sky 0.06 ms and its
  blurring when the Sun has moved a fifth of a degree. The two tables made once, as the island opens: 290 to
  315 ms.
- **The lighter path** (`?gfx=smooth`: one pixel a point, the sky table 128 x 72, 16 slices of 16 x 16):
  16.7 ms a frame with the true sky and without, the 99th percentile 16.8; its passes 0.02, 0.21 and 0.06 ms. At
  a phone's size on it (390 x 844 points, one pixel a point): the same, with it and without. Given a phone's
  touch at that size the M2 chose two pixels a point (780 x 1688) and held 16.7 ms. All of this is on the Mac's
  chip: no phone has drawn it yet.
- **Walked under the true sky** (22 November): the beach, a house built and walked into (at noon and with the Sun
  5 degrees up), a ship called, boarded and sailed into twilight, the body flown 110 m up toward and away from a
  Sun 2 degrees up, the night, the void and the island again: no console error anywhere, the void as it was. The
  sky's files are fetched when the island is first come to, not before.

### What is approximated

- **Three wavelengths** stand for the spectrum, and sunlight is white above the air.
- **A round Earth under a flat island.** The air is a sphere's; the island's sea is a plane to 45 km. At the eye's
  2 m the two horizons are 0.06 degrees apart. The globe is step 3.
- **Straight rays.** The Sun's seen place is used for its light, so the air's lift is in the direct beam; the
  bending of twilight's long paths is not in the scattering.
- **One ozone layer, one haze, no weather.** No clouds; no dust high up; the haze grey.
- **Multiple scattering the same in every direction** (the paper's): right by day, 40% dim by the end of
  nautical twilight.
- **Nothing on the ground shadows the air or the sky**: a mountain throws no shadow into the haze.
- **The air's dimming of what is behind it is one number for the three colours** (the paper's default).
- **The fill** reaches a surface half by a light and half by the wrapped sky at that material's own share:
  within about 15% of the model's irradiance for the land and the buildings, not exact.
- **No cast shadows.** The island never had them: a surface turned from the Sun is dark and a room's patch of
  sunlight turns with the hour, but a palm throws no shadow on the sand. Owed; a low Sun wants it most.
- **The glare** is the eye's veil only (no lens, no lashes); its equation is typed from the published form
  (the search confirmed its domain and its factors, not each coefficient); it is cut off at 60 degrees, and inside
  the Sun's disc it is held at its value at the limb (the equation is for a point; in the disc's middle its own
  light is thirty times the veil's).
- **The adaptation times** (0.35 s and 1.7 s) are a game's: the real eye takes minutes to the dark.
- **The curve is a screen's, not the whole of vision**: one curve for the whole picture (the eye adapts place
  by place), no change of colour with brightness (that belongs with the night). And the land's own colours
  were painted for the old light: its grass gives back 42% of what falls on it and its sand 65%, where real
  grass gives back 20 to 25% and coral sand about 40%, so the land stands higher against the sky than a real
  island does.
- **After the end of twilight there was nothing** (as this part first shipped): no stars, no airglow, no Moon; the
  exposure held at the night sky's own level (2e-4 cd/m2, `EYE.floor`) and the picture went black. The night is the
  second part, below.

### What the next parts need from here

- **The night**: `EYE.floor` is the place for the sky's own glow (airglow, zodiacal light, unresolved stars):
  add it to the dome's light and to `daylight.js` `sky` (the light on level ground), and the meter and the
  tables follow. Stars go on the dome behind the air: `airT(h, d.y)` in `sky.js` is the extinction and the
  reddening a star's light takes, the same call the Sun's disc makes. The tables are kept over the sky's light
  on level ground: once the Sun's part is gone that number must be the night's. The eye at night is the rest of
  Krawczyk's method, not drawn yet: colour lost under rod vision, and less acuity. And
  the switch: the true sky comes out from behind `?sky=true` only when the night and the Moon are drawn and
  looked at (`view.js`, the one line that asks).
- **The Moon**: a second light through the same tables (the table of the sky as seen is for one light: a
  second table, or the same one made for the Moon after the Sun is 18 degrees down); `daylight.js` `at()` is
  where its lux and place come in; the key light is then whichever is up. Its disc is the Sun's drawing with
  its phase; its glare, if it has one, is held at its own limb, and its share in sight needs marks of its own
  (the seven in `sky.js` are the Sun's).
- **The clock's dial**: `clock.set(ms)`, `clock.shift(ms)`, `clock.back()` are there; only creative mode may call them.
- **The sea**: `SKY_OVER_GLSL` already gives its surface the sky; the Sun's and the Moon's own glitter want the disc.
- **Phones**: the lighter path (smaller tables: 128 x 72 and 16 slices of 16 x 16) is drawn and measured on the
  Mac's chip, not yet on a phone's.

## Step 2, second part: the night (22 November 2026)

Colin, 22 November 2026, as the first part was looked at: "the ultimate goal is the most realistic game ever made",
with Jedi: Fallen Order's detail as the floor, and "i would FAR prefer quality over quantity".

Standing on the beach after the end of twilight, the sky is the night over that beach at the world's clock's
instant: the catalogue's 9,096 stars where they are, as bright and as coloured as they are, coming out one by one in
twilight in the order the eye finds them; the Milky Way and every star too faint for the catalogue, with the
Magellanic Clouds and the Coalsack; the zodiacal light and the airglow, which keep a moonless sky from black; the
planets where the clockwork puts them; the Moon's light on the land, in the air and on the sea, its disc of its true
size and phase; and the eye that sees it, which loses colour and gains blue as it darkens.

**It is behind the switch, as the first part is:** `?sky=true`, and nothing changes without it. One more word for
whoever is judging: `&stars=light` draws each star as its light falls on its pixels, through the same curve as the
sky (as a camera would record it), instead of by the eye's thresholds (below, "The eye at night").

| file | what it is |
|---|---|
| `solar/night.js` | the night as numbers: the photometric zero, the stars' places and colours, the zodiacal light, the airglow, the air's scattering of them, the eye's threshold, the Purkinje shift, twinkling; and the same written out for the GPU (`NIGHT_GLSL`, `NIGHT_EYE_GLSL`) from the same constants |
| `solar/stars.js` | the Yale Bright Star Catalogue as 9,096 x 7 numbers, brightest first. Generated (`scripts/solar/stars.mjs`, byte for byte) |
| `solar/milkyway-cube.jpg` | the Milky Way and every star too faint for the catalogue, in true units: six faces of 512 texels, 411 KB. Made by `scripts/solar/calibrate.py`, `texture.py` and `cube.py` (it comes out byte for byte from the floats `texture.py` writes) |
| `solar/milkyway.js` | the texture's numbers, and the same light in 5-degree cells for the page's own thread (the eye's meter, the light on level ground) and the tests. Generated (`scripts/solar/milkyway.py`) |
| `solar/daylight.js` | now also the Moon, the planets, the night's glow, the key light and the whole sky's light on level ground; the Sun's own numbers (`sky`, `direct`, `level`, `toward()`) are as they were |
| `../sky.js` | draws it: the night in the dome, the air and the sea, the Moon's sky table, the stars' and planets' points, the eye |

### One zero for the night

Every light at night is on the Sun's own scale: a light of V magnitude m gives E(m) = E_sun(1 au) 10^(-0.4 (m + 26.74))
lux above the air (air.js's Sun, and the clockwork's magnitude for it). A surface brightness of one S10, one star
of V = 10 to the square degree (27.78 V mag to the square arcsecond, the unit the night sky's references use), is
E(10) over a square degree. So the stars, the planets, the Moon, the Milky Way, the zodiacal light and the airglow
are all in the same lux and cd/m2 as the day, through the same air, into the same eye.

### The stars

- **The catalogue**: D. Hoffleit and W. H. Warren Jr., The Bright Star Catalogue, 5th revised edition (Yale
  University Observatory, 1991; CDS V/50), from the copy the Smithsonian Astrophysical Observatory's Telescope Data
  Center keeps, read as text. 9,096 stars (the 14 entries without a place left out): J2000 place, proper motion,
  V, B-V. 310 faint stars have no B-V; it is guessed from the spectral type (the main sequence's colours, the
  giants' for K and M), moved by the mean difference over the 8,755 stars that have both (within 0.12 mag for 68 in
  100). The catalogue's own places are good to about an arcsecond.
- **Where each is**: its J2000 direction moved along the sky by its proper motion (years of TT since J2000.0),
  leaned by the eye's motion (the Earth's round the Sun, 20.5 arcsec at most, and the island's round the Earth's
  axis), turned onto the horizon by the clockwork's `horizonMatrix` (precession, nutation, sidereal time) and lifted
  by the clockwork's refraction. On the GPU: the direction at the epoch is computed once (again if the clock moves
  half a year), the eye's motion and the turn are uniforms every frame, the lift is worked out per star.
- **How bright and what colour**: E(V), through the air's own transmittance table along its line (so a low star is
  dimmed and reddened as the setting Sun is), twinkling; its colour from B-V as a black body of C. A. L.
  Ballesteros' temperature (EPL 97, 34008, 2012), taken through the CIE 1931 colour-matching functions (the fit of
  C. Wyman, P.-P. Sloan and P. Shirley, JCGT 2(2), 2013) and balanced to sunlight as white (B-V 0.65 is 5,778 K).
- **Twinkling**: the air mass to the 1.75th power (A. T. Young's 1967 law); its size for an eye is chosen, since
  the law and the measurements since (D. Dravins et al., PASP 109, 173, 1997) are for telescopes: a tenth at the
  zenith, held under a half; low down the three colours flicker apart. The planets do not twinkle.
- **The planets** are points of the clockwork's apparent place and magnitude (Mallama and Hilton) and of their
  measured colours (`bodies.js`), placed twice a second; Uranus and Neptune are there for whoever can find them.
  By the same thresholds Venus can be found by day, as it can: at noon on 21 November 2026, 51 degrees up at V
  -4.9, it stands 0.4 magnitude over the eye's threshold in that sky, a faint point.
- **Nothing passes in front of the Moon or the Sun**: a star behind either disc is not drawn.

### The Milky Way and what the eye cannot resolve

NASA/Goddard Space Flight Center Scientific Visualization Studio's Deep Star Maps 2020 (svs.gsfc.nasa.gov/4851,
Ernie Wright; Gaia DR2: ESA/Gaia/DPAC), credited as the SVS asks. Its two maps (the Hipparcos and Tycho stars; the
Gaia DR2 stars fainter than those) were put on the catalogue's own photometric scale by measuring 1,249 isolated
unclipped stars of V 4.5 to 6.5 in them (`calibrate.py`); the catalogue's stars were cut out (they are drawn as
points); the Gaia layer, which the map draws 2.6 mag too bright against its own bright stars (the Magellanic Clouds'
known totals say so), was dimmed by that; the faint stars, below what the eye resolves at night, were softened to a
quarter of a degree and the Gaia grain to 8 arcmin, evenly on the sphere (`texture.py`). The light is kept in S10 in
three colours, each channel log-encoded in 8 bits (S10 = C0 (exp(byte / 255 LN) - 1)), as a cube map with a 2-texel
gutter round each face so that a look-up never needs its neighbour (`cube.py`: no pinch at the poles, no seams; within
1.6% of the floats in the median). On the GPU it is read with its bytes as they are (no colour conversion), decoded,
and dimmed by the air along each look; a look is taken back to where its light comes from (the air lifted it) before
it is looked up. Against Leinert et al.'s references the totals are inside their own spread (the high latitudes a
little faint, the plane a little bright: the map draws a star as its flux to the 0.8th power).

### The zodiacal light, the airglow, and the air's scattering of them

- **The zodiacal light**: Ch. Leinert et al., "The 1997 reference of diffuse night sky brightness" (A&AS 127, 1,
  1998), Table 16 (Levasseur-Regourd and Dumont's measurements, brought up to date): S10 at 500 nm by the difference
  of ecliptic longitude from the Sun and the ecliptic latitude, 60 at the ecliptic pole, the Gegenschein opposite
  the Sun. Its blanks within 15 degrees of the Sun are carried on along their rows (only ever under the horizon or in
  twilight). Its colour is sunlight a little reddened (their equation 22). On the GPU, a 37 x 19 table of 5 degrees.
- **The airglow**: the upper air's own light, from about 90 km. Its zenith brightness and its colour are both worked
  out from the typical nightglow of Leinert's Table 13 ([OI] 557.7 nm 250 R, Na D 65 R, [OI] 630.0 and 636.4 nm 80 R,
  a pseudo-continuum of 0.3 R/Å from 400 to 700 nm): photons to watts to lumens, 139 S10 at the zenith, a faint green.
  Edge-on it is brighter as P. J. van Rhijn has it (Leinert's equation 13); it is seen through the air under it.
- **The air's scattering of them**: the air scatters the night's own glow as it scatters sunlight, and toward the
  horizon this outshines what comes straight through (Leinert's section 5: 10 to 100 S10). Worked out as their
  section 5.1 does for the airglow: a source of unit radiance over the whole sky above the air, scattered once by the
  same air (Rayleigh, haze and ozone, the same phase functions), times their factor for scattering more than once
  (Table 7), kept for 32 heights of a look; the light that comes is that times the glow's mean over the dome.

### The Moon's light, and the key light

- The Moon's light is its magnitude (the clockwork's phase law, within 0.02 mag of Horizons) on the zero above, its
  colour sunlight reddened (B-V 0.92, as a black body), through the air along its line, by how much of its disc
  clears the horizon. Its light in the air is the Sun's method with the Moon as the light: a sky table of its own
  where its light in the air counts, made again when it has moved a hundredth of a degree; its light in the air
  between the eye and the land; its sky's light on level ground from the same kept irradiance as the Sun's.
- **The key light** is whichever light that comes straight gives most: the Sun, else the Moon, else a planet (Venus
  or Jupiter on a moonless night, a faint key). The island turns its one directional light that way, the rooms'
  patches of light follow it, the sea's glitter is its, and the eye's veil is round it (by how much of its disc is in
  sight: the seven marks are now the key's).
- **The Moon's disc**, until its sphere is made (the next part): a plain disc of its true size and place (with its
  parallax: up to a degree), lit on the side toward the Sun as a sphere is (the terminator from the true direction
  of the Sun as seen from the Moon), its lit part of the mean luminance its light gives over that part. It hides what
  lies beyond the air (the Milky Way, the zodiacal light, the stars); the air's own light lies over it.

### The eye at night

- **The adaptation** is the first part's (the meter of fifteen looks, a brighter scene followed half-way in 0.35 s
  and a darker in 1.7 s), now reading the whole sky: the Moon's, the night's glow. The real eye takes twenty to
  thirty minutes to the dark; a game cannot leave a player blind for that long after a lit room, so the times are a
  game's: the eye is felt adjusting for a few seconds. Under a moonless sky the meter reads 3.0 to 3.3e-4 cd/m2.
- **The key under rods alone.** Krawczyk's key is flat below about 0.1 cd/m2: it drew every night, moonless or
  under a full Moon, at about 3% of white, and a moonless sky came out brighter on the screen than a moonlit one
  (measured on the GPU at the same place, 38 degrees up: 3.5% of white against 2.1%; under the Moon the eye is
  adapted to the lit land, and the sky is darker than the land). Rods do not adapt completely: in Hunt's model of
  colour vision (R. W. G. Hunt, The Reproduction of Colour, 6th ed., 2004; M. D. Fairchild, Color Appearance Models,
  2nd ed., 2005, ch. 12) their adaptation factor in the dark grows as the sixth root of the light and their response
  as its 0.73th power, so their response to the level they are adapted to goes as L^0.12: a night thirty times
  darker is a third less bright to an eye wholly used to it. A screen's lightness goes as the cube root of its
  light (CIE L*), so the key below 10^-2 cd/m2 (rods alone: Jensen's rod share is 0 there) is Krawczyk's value at
  10^-2 times (L / 10^-2)^0.365. A moonless night's level is drawn at 0.93% of white (it was 3.0%), a full Moon's
  night keeps 3.5%. My reading of the model (T-II): Hunt's numbers are measured, putting them to a screen's
  lightness is mine.
- **The Purkinje shift**: under rod vision colour goes and what is left leans blue. H. W. Jensen, S. Premoze, P.
  Shirley, W. B. Thompson, J. A. Ferwerda and M. M. Stark, "Night rendering" (University of Utah, UUCS-00-016, 2000),
  the method their SIGGRAPH 2001 "A physically-based night sky model" is tone-mapped with: the scotopic luminance
  V = Y (1.33 (1 + (Y + Z) / X) - 1.68) (G. W. Larson, H. Rushmeier and C. Piatko, 1997), a rod saturation running
  from 0 at 10^-2 cd/m2 to 1 at 10^0.6, the chromaticity moved toward x, y = 0.25, 0.25 and the luminance toward
  Y / V of white times V. Each pixel is judged at its own luminance but never below the eye's adaptation (an eye
  adapted to day sees no dark corner with rods). It is the first step of the curve every material ends with: by day
  it does nothing.
- **How a point is shown**: a star cannot be drawn as its light in its pixel. A pixel is two arcminutes; an eye at
  night gathers a point's light over a third of a degree (Ricco's area), so a sixth-magnitude star drawn as its light
  stands thirty times above the sky in its pixel and every star of the catalogue glares alike (`&stars=light` shows
  it). So each star is shown by how many of the eye's thresholds it stands above the sky behind it (J. A. Ferwerda, S.
  N. Pattanaik, P. Shirley and D. P. Greenberg, "A model of visual adaptation for realistic image synthesis",
  SIGGRAPH 1996, match thresholds the same way): the threshold is B. E. Schaefer's fit to H. R. Blackwell's
  measurements (J. Opt. Soc. Am. 36, 624, 1946), from his program for the visual limiting magnitude (Sky & Telescope,
  May 1998), I = c1 (1 + sqrt(c2 B))^2, against the sky's true luminance at the star (the twilight's, the Moon's, the
  night's, a veil's), never below the eye's adaptation; a star at k thresholds is drawn at k of the screen's own
  thresholds for a point (a chosen 1.2% of white in its middle pixel on a dark screen, 12% of what is round it on a
  bright one: the viewer's, not the world's). So in twilight the stars come out one by one in the order the eye finds
  them, the brightest first; a bright Moon or a lit torch puts the faint ones out; and the count and the spread of
  brightness at night are the eye's. The cones see a point's colour only well above the rods' threshold: a star's
  colour comes in between ten and a hundred thresholds, and fully in day vision (a faint star is white, Antares red).
- **The splat**: each point's light is a Gaussian of 0.65 pixels laid over the pixels round its exact place, each
  pixel taking what falls on its own square (an error function), so its total does not change as it moves across
  them: it neither swims nor flickers as the eye turns. What it adds is worked out on the screen's own numbers (the
  sky there as drawn, and the same with the point in it), so it adds to the picture as light adds to the sky.
- **The veils**: the key light's, as the Sun's in the first part (to 60 degrees, or where it falls under a
  two-hundredth of the sky's brightness as shown); and the eight brightest points' (the planets, the brightest
  stars), from 0.1 degree (the equation's domain) out, in the sky only.

### On the GPU

- What changes slowly across the sky (where each look's light comes from on the J2000 equator, with the air's lift
  undone by G. G. Bennett's formula, and the zodiacal light there) is worked out at the dome's 10,242 corners, two
  degrees apart; what does not (the Milky Way's texture, the air's transmittance, the airglow's growth) per pixel.
- The dome is drawn after everything solid (it lies at the far end of the depth), so the GPU skips every pixel the
  land covers. The first part drew it first; at the pixel cap the night's per-pixel work made it the whole cost of a
  frame (a moonless night took 19.3 ms a frame with it drawn first and every part per pixel, 16.7 without the dome).
- The stars and planets are one set of 9,103 points; each point's vertex works out the sky behind it (the same
  functions as the dome's), its thresholds and its colour; its pixels only lay the light.
- The night's glow is skipped where the exposure makes it a hundred-thousandth of white (by day), the Moon's table
  where its light in the air is under a thousandth of the sky's, the Sun's table at night.
- A bright point's veil is sent to the GPU only if it reaches a two-hundredth of the sky's brightness somewhere (its
  value at its own place, 0.1 degree, over that), the rule each veil is drawn out by. By day none does (a planet's veil
  at its own place is about a ten-thousandth of the daytime sky), and the dome's loop over the points, which runs for
  every pixel of the sky, is left out (25 November 2026: it had cost 1.1 to 1.2 ms a frame at 2,940 x 1,912 looking at
  the horizon; in the same-instant pictures against the sky before it, ten views, the largest difference anywhere is 8
  of 255 on single pixels, and no view has more than 3 pixels over 2). This is the true sky's own cost, behind
  ?sky=true (GAME.md, "The island's frame time").

### What was measured

`node test/night.test.mjs` measures and prints these (no GPU), and fails if a line here stops being true.

- One zero: a light of V = 0 gives 2.684e-6 lux above the air, one S10 is 8.81e-7 cd/m2, a full Moon (V -12.7) 0.323 lux
- The catalogue: 9,096 stars, 8,404 of them V 6.5 or brighter; all of them together V -4.96
- Star places against ERFA (atco13, IAU 2006/2000A), 49 places of Sirius, Canopus, Acrux and Achernar above the horizon on four nights: worst 0.047 arcsec; with the air's lift above 10 degrees, 9.5 arcsec (two models of refraction); Sirius' proper motion since 2000, 36 arcsec; the Earth's motion, 20.7 arcsec
- The Milky Way's texture: 411 KB, six faces of 512 texels; its brightest texel (RA 270.1, Dec -28.9) decodes to 1240 S10, 0.00109 cd/m2 (20.0 V mag/arcsec2); the north galactic pole's cell 16 S10
- The zodiacal light (V): 61.5 S10 at the ecliptic pole, 207 on the ecliptic 90 degrees from the Sun, 184 opposite it (the Gegenschein), 1987 30 degrees from it
- The airglow from Leinert's Table 13 lines: 1.23e-4 cd/m2 at the zenith, 139 S10, colour 0.93, 1.07, 0.55 (red, green, blue over its luminance); 6.0 times brighter edge-on
- The air scatters the night's glow toward the eye: 0.081, 0.099, 0.151 of its mean at the zenith (red, green, blue), 0.29, 0.32, 0.37 at 5.7 degrees
- 15 December 2026, 00:00 (UTC+11): the zenith 2.14e-4 cd/m2 (243 S10, 21.81 V mag/arcsec2): the Milky Way 27 S10 (5-degree cells), the zodiacal light 72, the airglow 139 (83% of each through the air), scattered 45; on level ground 9.68e-4 lux, 6% of it from the catalogue's stars
- 15 July 2026, 22:12 (UTC+10:30): the zenith 5.83e-4 cd/m2 (661 S10, 20.73 V mag/arcsec2): the Milky Way 459 S10 (5-degree cells), the zodiacal light 140, the airglow 139 (83% of each through the air), scattered 47; on level ground 0.00106 lux, 5% of it from the catalogue's stars
- 15 December: 4,758 of the catalogue's stars above the horizon; under the zenith's sky the eye's limit is V 6.52, and about 3,276 stand over it
- 15 July: 4,555 of the catalogue's stars above the horizon; under the zenith's sky the eye's limit is V 5.93, and about 1,650 stand over it
- The faintest point seen (Schaefer): V 6.60 under a sky of 22 mag/arcsec2, 3.56 at the end of civil twilight (0.42 cd/m2), -0.44 at sunset (158 cd/m2)
- Stars coming out on the evening of 15 April 2026 (UTC+10:30), each with the Sun's height when it does: Sirius (V -1.46) 0.4°, Canopus (V -0.72) -0.1°, Rigel (V 0.12) -2.1°, Procyon (V 0.38) -2.1°, Betelgeuse (V 0.5) -2.8°, Alpha Centauri (V -0.01) -2.8°, Achernar (V 0.46) -3.2°, Hadar (V 0.61) -3.5°
- The Purkinje shift (Jensen et al.): rod vision under 0.01 cd/m2, cone vision over 3.98; a white under rods goes to x, y = 0.29, 0.28 (their paintings' mean), its luminance kept (k = 0.389, Y over V for sunlight)
- The eye's key (the scene value of the level it is adapted to): 3.2% of white at 0.01 cd/m2, below which rods alone see and it falls as the light to the 0.365 (Hunt's rods: their response to their own level as its 0.12th power, taken to the screen's lightness, the cube root); a moonless night (3.3e-4 cd/m2) 0.93% where Krawczyk's flat key gave 3.0%, a full Moon's (0.025) 3.5%; the floor 2e-4 cd/m2 at 0.77%
- Twinkling (its spread in the light's logarithm): 10% at the zenith, 34% at 30 degrees, 50% at 10
- A point at the eye's limit is shown 2.5% of white over a dark sky in its middle pixel, at ten thresholds 3.16 times that (the power 0.5), Sirius at night (1147 thresholds) at 85%; its light is a Gaussian of 0.65 pixels, 31% of it in the middle pixel when centred, its total the same wherever it falls
- The full Moon of 24 November 2026, 13:00 UTC (32.4 degrees up): V -12.77, 0.344 lux above the air, 0.245 facing it through the air, 0.162 on level ground (its sky 0.0303 of that); colour 1.10, 0.99, 0.82

**On the GPU** (the M2's own chip, headless Chromium on Metal; not in `npm test`):

- The night's glow as the dome draws it, against night.js, at twenty directions from the zenith to 5 degrees up:
  within 1% away from the Milky Way, up to 12% on it (night.js reads the Milky Way in 5-degree cells, the GPU its
  texture).
- The chain from the night's light to the screen (the exposure, the Purkinje shift, the curve), point by point
  against what the pixels hold: 0.98 to 1.02 wherever the sky is seen.
- 15 July 2026, 22:12 (UTC+10:30), the galactic centre 87 degrees up. The brightest place within 15 degrees of it
  (l 1.5, b -2.5: the Sagittarius cloud by Baade's window) is 1,299 S10 in the sky, the darkest sky 25 to 45 degrees
  from it (l -20, b -35, 53 degrees up) 288 S10, of which the zodiacal light (96 to 147 S10 here: July's midnight
  sky lies near the Gegenschein) and the airglow (140 to 186) are most: 4.5 times. Drawn 3.97 times (2.6% and 0.65%
  of white, sRGB 46 and 20): the rods see the Milky Way's yellower light a tenth less, as they should. The centre's
  own direction lies in dust: 417 S10, 1.45 times the dark sky.
- A moonless night on the beach (15 December, midnight): the meter reads 3.0 to 3.3e-4 cd/m2 and the key is 0.92%
  of white; the sky 38 degrees up is drawn at 1.0% of white (sRGB 26, 24, 32), the white sand (it gives back 65%)
  at 0.45%, the basalt at 0.13%. The same place under the full Moon of 24 November: the sky 2.1%, the sand 6.1%.
  With Krawczyk's flat key the moonless sky had been drawn at 3.5%, brighter than the moonlit one.
- Stars in the picture toward the south celestial pole (2940 by 1912 pixels, the ring left out): 573 points stand 8
  or more sRGB steps over the sky round them, 390 by 20 or more, 35 by 50 or more. With `&stars=light` 547, 542 and
  536 (314 by 100 or more): as many seen, every one of them bright.
- Frames at the pixel cap (2940 by 1912, vsync on): 16.7 ms with the switch on and off, standing, walking, turning,
  looking up and facing the full Moon; at dusk under a gibbous Moon 17.9 ms in the mean, 33 ms at the 95th
  percentile. Without vsync, standing at moonless midnight: 20.3 ms on, 13.4 off. The lighter path (1470 by 956)
  and a phone's size (390 by 844 at 2): 16.7 ms on and off. On battery (68%), not throttled, and measured before
  the key under rods and the points' scale were set (they change constants, not work). The passes: the sky's table
  0.48 ms, the wrapped sky 0.30, the air 0.03, the Moon's table 0.03.
- With the switch off: no file of the sky's is fetched and no true sky is drawn. Walked under the night (the
  beach, a house built and walked into, a ship called and sailed, the full Moon from its deck, the body flown at
  dusk, the void and back): no error.

### What is approximated at night

- **The Milky Way's last half magnitude**: the faint layer runs a little faint at high galactic latitudes and a
  little bright in the plane (the map draws a star as its flux to the 0.8th power). No diffuse galactic light (the
  dust's scattered starlight, a fifth of the plane's light) and no light from beyond the Galaxy.
- **The zodiacal light** is the yearly mean (it changes a few percent as the Earth crosses the dust's plane, and with
  its distance from the Sun), and reddened as at 90 degrees from the Sun everywhere.
- **The airglow** is the typical night's, uniform: no solar cycle (it varies by a third either way), no patches, no
  waves, no fading through the night; the OH bands' share of the visible red is not in it.
- **The air's scattering of the night's glow** takes that glow as uniform over the sky (Leinert's own approximation
  for the airglow), at its mean with each direction weighted by how much of its light gets down to the low air, for
  an eye on the beach; in front of the land it is the horizon's, by how much of the way's light the air takes.
- **The eye's threshold** is the average observer's who knows where to look (Blackwell's 50% detection), for any
  colour of star; the screen's threshold for a point is chosen; no averted vision, no loss of acuity at night (the
  rods' blur, Jensen's edge-keeping blur) and no star spikes.
- **The points' scale**: a point is drawn by its thresholds to the 0.5th power from 2.5% of white (Stevens' exponent
  for points), so the whole range from the faintest star to Sirius fits on the screen without white-clipping; but a
  screen's point is seen by the same law, so the bright end looks flatter than in life (Acrux at night is 30% of
  white in its middle pixel). The points are sharp (a Gaussian of 0.65 pixels) with the eye's veil for the eight
  brightest only; an eye sees a bright star larger, by the scatter in it: a halo for every bright star, by the same
  glare function, is owed.
- **The eye's key under rods** is my reading (T-II): Hunt's rods are measured; taking their response to a screen's
  lightness by the cube root is mine.
- **Twinkling** is chosen in size (above), and drawn as smooth noise of a few hertz per star.
- **The Moon's disc** is plain, as said; no earthshine on its dark part; its veil and its sky are right in the mean.
- **Venus' light** is the key light when it is the brightest, with no shadow (nothing casts one yet).
- **Refraction** is the clockwork's Saemundsson formula, which differs from ERFA's model by up to 9.5 arcsec above 10
  degrees (both far under a pixel).

### What the Moon's part needs from here

- **The disc** is drawn in `sky.js` `DOME_FRAG` ("THE MOON, for now a plain disc"): its place (`uMoonTrue`), size
  (`uMoonRad`), the direction of its light (`uMoonLit`) and its mean luminance (`uMoonDisc`) are there; the face
  wants `subLon`, `subLat` (its librations), `axis - zenith` and the LRO maps, a lunar reflectance law in place of
  the plain mean, and earthshine from the Earth's phase seen from the Moon.
- **Its light** is done: its sky table, its light in the air between eye and land, on level ground, as the key, its
  veil, its glitter on the sea (the sea's mirror is the fourth part's).
- **The switch**: the true sky comes out from behind `?sky=true` when the Moon's face is made and looked at.

## Step 2, third part: the Moon (22 November 2026)

Standing on the beach, the Moon is the Moon over that beach at the world's clock's instant: a sphere of its true size
and place (the clockwork's `sky()`, parallax and all), its face (the LRO camera's albedo, LOLA's relief) turned by the
IAU's rotation, so its librations and its tilt come out of the rotation itself (from Lord Howe it is "upside down" to a
northern eye), lit by the Sun with the lunar light law, its craters' floors in shadow at the terminator, the Earth's light
on its dark part, dimmed, reddened and flattened by the air low down as the Sun is. **Behind the same switch**
(`?sky=true`); without it nothing has changed and none of its files is fetched.

| file | what it is |
|---|---|
| `solar/moon.js` | the face as numbers: the Moon's own axes each frame, the Sun's and the Earth's light at the Moon, the light law, the eye's rule for the Moon; and `MOON_GLSL`, the same for the GPU |
| `solar/moonmaps.js` | the maps' numbers, PHI every 2 degrees, the credit. Generated (`scripts/solar/moon-maps.py`) |
| `solar/moon-albedo.jpg` | 2048 x 1024, plate carree in the IAU Moon frame: rho = RHO_MAX sRGB-to-linear(byte), the albedo relative to sunlight. `scripts/solar/moon.py`'s own picture, byte for byte |
| `solar/moon-relief.png` | 1024 x 512, lossless: the normal toward east and north, and the height over 1737.4 km (LOLA) |

### The method

- **The law** (`scripts/solar/moon.py` made its numbers true): L = E rho PHI(alpha) 2 mu0 / (mu0 + mu) / pi. Lommel-Seeliger,
  so a full Moon is as bright at its limb as at its middle; PHI, fitted so the whole disc gives the clockwork's magnitude
  law at every phase, carries the opposition surge and the roughness. The albedo is NASA's colour mosaic on the Moon's
  measured scale and colour (its disc-weighted mean is the geometric albedo, 0.123; red : green : blue 1.14 : 1 : 0.80 of
  sunlight; the highlands 2.3 times the maria).
- **Its turn**: `orientation('moon')` at the instant its light left, onto the J2000 equator and the horizon of the
  instant; a look that meets the disc is a place on the sphere, and that place is read from the two maps at the level a
  pixel covers there (so a face 17 pixels across neither sparkles nor blurs).
- **Shadows**: each place near the terminator looks along the ground toward the Sun over LOLA's heights, 16 steps from 3
  to 300 km (past that the Moon's curvature hides anything its relief can raise; 8 on the lighter path), and takes the
  share of the Sun's disc (its radius as the Moon sees it) over the highest of it: crater floors in long shadow, and
  peaks past the terminator lit before the plain round them.
- **Earthshine**: the Earth's light at the Moon from the clockwork's own magnitude law for the Earth (A. Mallama and
  J. L. Hilton, 2018) at the Earth's phase as the Moon sees it, in earthlight's colour (B-V 0.44: P. Thejll et al., A&A
  563, A38, 2014). The earthlit face is seen almost back along that light (the Earth within a degree of the eye, as the
  Moon sees them), so it has the opposition surge, while a crescent is seen at 140 degrees or more: the ashen light is a
  ten-thousandth of the sunlight on the Moon (the published figure) and some 1:1,500 of the crescent's bright limb as seen.
- **The eye looking at it** (T-II: the laws are published, putting them together is mine). Through the one curve for the
  whole picture a full Moon, 4,600 cd/m2 over a land at 0.03, was a white disc in a white glare with no face. So, for the
  Moon alone: each face's mean brightness over the eye's adapted level grows as the cube root of its light (S. S.
  Stevens' power law for a field, Psychophysics, 1975: 0.33; the night's points take his 0.5); the face is shown in a
  frame of its own, in proportion to its light (the maria at their measured share of the highlands, a shadow black), its
  brightest tenth where the eye's curve puts that brightness; its earthlit face and its glare (the CIE's veil, as the
  night's part has it) are seen in the same frame, so the disc stands clear of its glow, and beside a crescent the ashen
  light is shown as the cube root of their ratio. Below a third of white (by day, or rising in a bright dusk) the Moon is
  simply part of the scene. A star near the Moon is still put out by its glare as light: the eye's rule is for the Moon's
  own look, not for what it hides.

### What was measured

`node test/moon.test.mjs` measures and prints these (no GPU), and fails if a line here stops being true.

- The maps: the albedo 2048 x 1024 (671 KB), the relief 1024 x 512 (823 KB, heights -8.5 to 10 km in steps of 72.5 m); the near side's mean albedo 0.1230 (red, green, blue 0.1381, 0.1211, 0.0969), its brightest tenth 1.416 times that; Mare Tranquillitatis 0.068, Aristarchus 0.249
- The face turned by the IAU's rotation at 10 instants from 1999 to 2030: the point under the eye within 21 arcsec of the clockwork's librations (aberration, which moves the disc and not its face, is not in the frame), the north pole's and the bright limb's angles within 4e-12 degrees; the full Moon of 24 November 2026 at midnight, due north 32 degrees up, has its north pole 167.3 degrees from up (upside down, to a northern eye), librations -2.4, -7.3 degrees
- The law over the near side's albedo (2 degree cells): the mean of the waxing and the waning Moon within 0.001 mag of the magnitude law at 0, 30, 60, 90, 120 and 150 degrees; the waxing Moon brighter by 0.048 (30), 0.114 (60), 0.169 (90), 0.163 (120), 0.049 (150) mag (the maps' own: the waning half holds Oceanus Procellarum)
- The earthshine: a full Earth at the Moon's mean distance gives 16 lux (the clockwork's magnitude law for the Earth), 48 times a full Moon on the Earth; on 12 November 2026 at 09:00 UTC (a 3-day crescent, phase angle 146.1 degrees, the Earth 34.6 degrees from full as the Moon sees it) 12.2 lux against the Sun's 136,643: 8.91e-5 of it (published: 0.01%); seen from the island the ashen light (0.467 cd/m2 above the air) is 1:1,587 of the crescent's bright limb (its brightest tenth, 742 cd/m2): seen almost back along the Earth's light it has the opposition surge (PHI 0.981), and the crescent is seen at 146 degrees (PHI 0.089); earthlight's colour 0.92, 1.01, 1.16 (B-V 0.44)
- The eye looking at the full Moon at midnight on 24 November (adapted to 0.03545 cd/m2, as the GPU's meter read): its face's mean, a scene value of 3500, is seen at 1.70 (the cube root over the adapted level's own 0.0375), and shown at 52% of white, its brightest tenth at 73%, a mare of albedo 0.07 at 29% and a highland of 0.16 at 67% (sRGB 148 and 214)

**On the GPU** (the M2's own chip, headless Chromium on Metal; not in `npm test`; on battery):

- **The disc's light, read back**: the dome's own chunk draws the disc 512 by 512 with nothing between it and the eye,
  and its light summed over the pixels' solid angles is set against the clockwork's magnitude law: at full (5.9 degrees)
  -0.002 mag, rising on 24 November -0.003; at 30, 60, 91 and 146 degrees the waxing and the waning Moon straddle the law
  (waxing -0.014, -0.044, -0.077, -0.067; waning +0.017, +0.055, +0.098, +0.105 mag), their means +0.001, +0.005, +0.010
  and +0.019. Each side is off by half the waxing-minus-waning difference the maps carry (0.031, 0.099, 0.175, 0.172 mag);
  the clockwork's law is symmetric, the Moon is not (published: the first quarter about a fifth brighter than the last).
  At 146 degrees the shadows take about 2% the fit did not have.
- **The pictures** (a contact sheet, kept outside the repository): through a telescope ten and forty
  times narrower, the full Moon upside down (Tycho and its rays at the top, Mare Crisium at the left), the first quarter's
  terminator with its craters' floors in shadow and peaks lit past it, a 3-day crescent with the ashen light and its
  maria; as played, the full Moon 17 pixels across with its maria and a soft glow, the rising full Moon a pale peach disc
  over the sea in the twilight's airlight.
- **Frames**: 16.7 ms a frame at the pixel cap (2940 by 1912) facing the full Moon, the 99th percentile 16.8, with the
  switch on. With the switch off nothing of this is fetched or drawn (the night's part measured 16.7 ms there). Not
  measured in this part, for want of battery: the lighter path, a phone's size, and the switch off again.

### What is approximated in the Moon

- **One phase law for every place**: PHI is the whole disc's, fitted to the magnitude law; the real surge and roughness
  vary with the terrain (the maria are smoother). Within the fit's 0.01 mag where the law is symmetric.
- **The relief at 10.7 km a texel** (1024 x 512): right as played and through a telescope ten times narrower; at forty it
  is a little soft. The 4K albedo and LOLA at 64 pixels a degree are the next level (the landing).
- **Heights in 72.5 m steps**: enough for shadows of craters kilometres deep; the shadow march reads coarser levels for
  its far steps, which lowers distant peaks a little (shadows a little short).
- **At the limb the relief fades into the sphere** over the last tenth of the radius: a slope turned from the eye there
  would be hidden by the ground in front of it, which is not drawn (the limb's mountains are not in silhouette).
- **Earthshine is uniform over the Earth's disc**: the Earth's clouds and continents, and its light's own phase law past
  Mallama and Hilton's mean, are not in it (the Earth's brightness varies by a fifth with its cloud).
- **The eye's rule** is chosen (above); a real eye looking at the Moon for long adapts further, and its glare is that eye's.
- **The waxing and the waning Moon** are each 0.03 to 0.10 mag from the clockwork's symmetric law, as the real Moon is;
  the light on the land is still the law's (`daylight.js`).
- **The Moon's mirror in calm water** is the fourth part's, with the sea's.

### What the next parts need from here

- **The sea**: its glitter is the key light's (the Moon's at night, from the night's part); the Moon's own image in calm
  water wants `moonLight()` along the reflected ray.
- **The landing (step 4)**: the maps at their full resolution, and the frame from `moon.js` (`createMoonFace`) carries
  over: the same axes, the same law, the light from above instead of from the Earth.

## The solar system's base layer, its first slice: the planets as globes (29 November 2026)

Colin, 22 November 2026, on what comes after the island: "render the whole solar system at a very basic level very
quickly -- just like the spheres with surface level imagery but no actual detail on the surface yet -- then focus in on
Earth". Basic means no detail beyond the map. It does not mean a wrong colour, a wrong size or a wrong light.

This slice is the machinery, with Mercury, Mars and Jupiter as its first three. A body that has a map is a point while
it is small, as the night draws it; then a sphere of its true shape at its true place, turned by the IAU's rotation,
lit by the Sun with a law of its own, wearing its map from the moment it is large enough to show one. **Behind the same
switch** (`?sky=true`); without it nothing has changed and none of its files is fetched. With it, from the beach, every
planet is still a point (Jupiter at its nearest is 0.44 of a pixel across): nothing of this is drawn, and no map is
fetched, until a narrower view or a nearer eye grows a body past a pixel and a half. The game has neither yet: no
telescope, no ship that leaves the Earth. The pictures here are a probe's, which narrows the game's own view or asks
the GPU for a body from a place beside it.

| file | what it is |
|---|---|
| `solar/globes.js` | the globes as numbers: a look at a body's true shape from anywhere, the two light laws, each body's phase function, where a body over the island is seen and how it is turned, when it is a point, a disc, a sphere, the eye's rule; and `GLOBE_GLSL`, the same for the GPU |
| `solar/globemaps.js` | each map's numbers, its law, PHI every 2 degrees, its credit and what is not true of it. Generated (`scripts/solar/globe-maps.py`) |
| `solar/maps/mercury.jpg`, `mars.jpg`, `jupiter.jpg` | plate carree in each body's IAU frame (column 0 at longitude -180, east to the right; planetocentric latitude): rho = RHO_MAX sRGB-to-linear(byte), the albedo relative to sunlight. `scripts/solar/base.py`'s own pictures, byte for byte |
| `../sky.js` | draws each as a small square of sky, after the dome and the stars; fetches a map when its body is five pixels across and in the picture; lets a body's point and veil go out as its sphere comes in |

### The method

- **The shape, and a look at it.** A body is its three radii (`bodies.js`, the IAU's): Jupiter's polar radius is 0.935 of
  its equatorial, and it is drawn so. A look is met with the ellipsoid in a space squashed until the body is a unit
  sphere; the normal is the ellipsoid's own, and the place met is read in planetocentric latitude, the maps' own. Each
  pixel of a body's square of sky carries its offset from the body's middle in units of the limb, so the look is never
  the difference of two nearly equal directions (a direction in the GPU's single precision is good to a hundredth of an
  arcsecond; Mercury is six arcseconds across). The same lines draw a planet in a telescope and one that fills the
  picture from beside it (`globeView()` takes an eye anywhere: the later stages' ships will hand it theirs).
- **Its turn and its place.** `orientation(id)` at the instant its light left, onto the J2000 equator and the horizon of
  the instant, as the Moon's. Its place is its apparent place on the J2000 equator (the clockwork's, twice a second)
  turned by each frame's own horizon and lifted by the air exactly as its point is, so the point and the sphere are one
  place while one gives way to the other.
- **The law** is the Moon's, made general: L = E rho PHI(alpha) f(mu0, mu) / pi, E the Sun's light at the body by the
  inverse square of its true distance. For a body without air f = 2 mu0 / (mu0 + mu) (Lommel-Seeliger: Mercury and Mars at
  full phase are as bright at the limb as at the middle). For Jupiter's cloud deck f = (k + 1/2) mu0^k mu^(k - 1) (M.
  Minnaert, Astrophys. J. 93, 403, 1941: darkened to the limb; the factor keeps a full disc's mean at rho, so one kind of
  map serves both laws). **Jupiter's k is chosen (T-II): 1, which is Lambert's law.** Its measured exponents, by latitude
  and colour (I. Mendikoa et al., A&A 607, A72, 2017, tables B1 to B8, which use the law in this form), were not read:
  owed.
- **PHI, fitted to the clockwork** (`scripts/solar/globe-maps.py`, as `moon.py` did for the Moon). For each phase angle
  the whole disc's light under the law with PHI = 1 (the body's own shape, its own map in 3 degree cells, twelve faces,
  the Sun to the east and to the west) is set against the clockwork's magnitude (Mallama and Hilton 2018), which the
  script asks the clockwork itself for (it runs node on `ephemeris.js`), and PHI is the one over the other. So it carries
  what the surface does that the law does not: an airless body's opposition surge and roughness (Mercury's falls to 0.18
  at 90 degrees), a cloud deck's forward throw (Jupiter's is 0.79 at 64 degrees, passes 1 near 113 and is 1.44 at 130:
  its clouds are brighter there than Lambert's law). At full phase PHI is 0.94 for Mercury, 1.01 for Mars and 0.97 for Jupiter: the
  maps' scale (NASA's fact sheets' albedos) against the magnitudes on the game's Sun of -26.74. Past the phase angle the
  paper gives each equation for, PHI is held (Mercury 170 degrees, Mars 120, Jupiter 130: as remembered from the paper,
  not read again).
- **A point, a disc, a sphere** (`GROW`). Under 1.5 pixels across a body is its point, shown by the eye's thresholds as
  the night's part has it. From 1.5 to 4 pixels the sphere comes in and the point goes out by the same smooth share, so
  nothing pops. Until 5 pixels the sphere wears its mean albedo (a disc that small can show no more); at 5, if it is in
  the picture, its map is asked for, once, and comes in over 0.6 s. The map is read at the level a pixel covers, so a disc
  of six pixels is the map's own mean there and the detail arrives as the body grows.
- **The eye looking at it** is the Moon's rule (`moon.js` LOOK): a lit face far brighter than the level the eye is
  adapted to is seen as a light of its own, its brightness growing as the cube root of its light, shown in a frame of
  its own in proportion, its brightest tenth where the eye's curve puts that brightness; below a third of white it is
  part of the scene (Mercury in the dawn, Jupiter by day). The brightest tenth is the full disc's own as its law draws
  it: for Jupiter the darkened disc's middle is in it (1.83 times the mean, where its albedo alone would give 1.56).
- **Its veil is its point's.** The eye's veil round a bright point (the night's part) goes out with the point as the
  sphere comes in, and so does the key light's veil when a planet is the key.
- **Behind the Moon, and the Sun.** The Moon is nearer than any planet, and the Sun than a planet beyond it: where
  either disc stands in front, the body is not drawn (its point already was not). A planet crossing in front of the Sun
  is drawn: its dark side, with the air's light over it.

### The maps

Each is a mission's picture turned into albedo by `scripts/solar/base.py` (Orion, 24 to 29 November): scaled until the
full disc's mean of rho, over every longitude the body turns to us, is `bodies.js`'s geometric albedo; its mean colour
set to the planet's measured one (Mallama, Krobusek and Pavlov 2017, through `bodies.js`).

| body | the map, and its credit | what was done to it | what is not true of it |
|---|---|---|---|
| Mercury | USGS Astrogeology Science Center: Mercury MESSENGER MDIS Global Color Mosaic 665m, v3 (the MESSENGER team; Arizona State University; NASA/Johns Hopkins University Applied Physics Laboratory/Carnegie Institution of Washington) | reduced from 23,054 x 11,527 to 2048 x 1024 by area (`base-reduce.py`); its brightness pattern kept, its disc's mean set to 0.142; 4% without data near the poles filled from what is round it | the mosaic is false colour (1000, 750 and 430 nm as red, green and blue, each stretched): its hues were dropped and Mercury's measured colour given to every cell, so the map has no colour differences of its own |
| Mars | NASA 3D Resources (github.com/nasa/NASA-3D-Resources, Images and Textures: Mars): NASA/JPL/USGS | its disc's mean set to 0.17; its colour drawn in toward white by 0.59 and set to the measured mean; **its contrast eased (T-II)**: each cell's luminance moved toward the disc's mean by the power 0.33, the ice kept white | a picture exposed by eye, whose mosaic is not named with the file. Its dark and bright markings stood 1 to 6 apart and its faces' light turned by 0.34 mag, where Mars' own turn it by about a tenth; eased, Syrtis Major to Tharsis is 1 to 1.7 (about what they are in V) and the faces turn by 0.11 mag. The caps are the picture's season, not the date's; no dust, no cloud |
| Jupiter | NASA/JPL/Space Science Institute: Cassini's Best Maps of Jupiter (Cylindrical Map), PIA07782, from images of 11 and 12 December 2000 | reduced from 3601 x 1801; its disc's mean set to 0.538; its colour's distance from white raised by 1.35 and set to the measured mean | the clouds of December 2000, not tonight's; its colour was made from two filters (750 and 451 nm); longitude zero is taken at the map's middle with east to the right, which the caption does not say, so where the Great Red Spot stands (48 degrees west on the map, and it drifts) is not to be trusted; toward the poles the map is less clear and nearly flat past 70 degrees |

### What was measured

`node test/globes.test.mjs` measures and prints these (no GPU), and fails if a line here stops being true.

- The maps: Mercury 2048 x 1024 (552 KB), Mars 1440 x 720 (167 KB), Jupiter 2048 x 1024 (359 KB), 1.10 MB together; each globe's mean albedo (red, green, blue): Mercury 0.167, 0.139, 0.115; Mars 0.228, 0.162, 0.099; Jupiter 0.533, 0.504, 0.443; Mars' Syrtis Major 0.120 and Tharsis 0.209, Jupiter's equatorial zone 0.92 between belts of 0.33 and 0.49
- The phase functions (PHI at 0, 45, 90 degrees, and where each is held): Mercury 0.940, 0.321, 0.177 (held past 170); Mars 1.010, 0.677, 0.556 (held past 120); Jupiter 0.966, 0.803, 0.829 (held past 130)
- Size and turn at 10 instants from 1999 to 2040, the three bodies: the drawn limb within 8e-16 of sky()'s diameter, the flattening as seen within 8e-7, the place under the eye within 0.006 degrees of the clockwork's (aberration, which moves the disc and not its face, is not in the frame), the north pole's angle within 0.0000 degrees, the bright limb's 0.0000, the phase angle 0.0063
- On 28 November 2026 at 16:30 UTC (03:30 on the island, before dawn): Jupiter 33.9 degrees up, 38.9 arcsec across its equator and 36.4 through its poles, V -2.17, phase angle 10.5, longitude 36.9 (System III, east) under the eye; Mars 31.2 degrees up, 7.8 arcsec, V 0.50, phase angle 37.3, 90% lit, longitude -79.9 and latitude 22.4 under the eye
- Each disc's light under the law against the clockwork's magnitude (mag; the mean over twelve faces and both sides, then the brightest and the darkest face) at phase 0, 45 and 90 degrees: Mercury +0.0000 (-0.05 to +0.05 by the face turned), -0.0002 (-0.07 to +0.06 by the face turned), +0.0000 (-0.09 to +0.09 by the face turned); Mars -0.0000 (-0.07 to +0.05 by the face turned), -0.0003 (-0.08 to +0.06 by the face turned), +0.0000 (-0.10 to +0.07 by the face turned); Jupiter +0.0000 (-0.02 to +0.02 by the face turned), -0.0001 (-0.02 to +0.02 by the face turned), +0.0000 (-0.02 to +0.03 by the face turned); at 120 degrees, where the lit part is a crescent, the faces stand Mercury -0.11 to +0.09, Mars -0.11 to +0.09, Jupiter -0.02 to +0.03; Mars from 25 degrees of latitude, the most it tilts to the Earth: -0.086 to +0.033 at 0, -0.106 to +0.041 at 45
- The same at 10 real instants from the island (the face, the phase and the distances as they were): Mercury -0.093 to +0.085 mag from sky()'s magnitude, Mars -0.095 to +0.040, Jupiter -0.017 to +0.020; on 28 November 2026 at 16:30 UTC Jupiter +0.017 and Mars -0.091
- A point, a disc, a sphere: from the beach (a pixel 1.87 arcminutes) the planets at their nearest in two centuries are Mercury 0.11, Mars 0.22, Jupiter 0.44 pixels across: points; the sphere comes in from 1.5 to 4 pixels as the point goes out, the map is asked for at 5; on 28 November 2026 Jupiter is 0.35 pixels as played, 3.5 through a telescope ten times narrower (88% sphere) and 13.9 at forty
- The faces' mean luminance above the air on 28 November 2026 (the clockwork's light over the lit disc's solid angle): Jupiter 718 cd/m2, Mars 1664; Mercury on 28 November at 17:50 UTC 10164; each full disc's brightest tenth over its mean, as its law draws it (the eye's anchor): Mercury 1.21, Mars 1.16, Jupiter 1.83

Every face of every body is held within 0.1 mag of the clockwork at phase 0, 20 and 45 degrees from over its equator,
and at 90 degrees too for Mercury and Jupiter; Mars at 90, where the lit half is one patch of the map, within 0.11. From
the Earth's most tilted view of Mars (25 degrees of latitude under the eye) one face reaches 0.106 at 45 degrees. The
magnitude law is one number a phase: Mars' own rotation and seasons move the real planet by several hundredths either
way, and from the Earth it is never seen past 47 degrees of phase, so the law is silent at 90 (T-II: the map's turning
is within what Mars itself does).

**On the GPU** (the M2's own chip, headless Chromium on Metal; not in `npm test`; on mains power, 29 November):

- **Each disc's light, read back.** The chunk the sky draws with, drawing a body 512 by 512 with nothing between it and
  the eye, its light summed over the pixels' solid angles and set against the clockwork's magnitude, from 1 au at twelve
  faces and both sides (mag: the mean, then the brightest and the darkest face). Mercury: +0.0008 (-0.047 to +0.047) at
  phase 0, -0.0011 (-0.069 to +0.064) at 45, -0.0011 (-0.090 to +0.087) at 90. Mars: +0.0014 (-0.067 to +0.048), -0.0006
  (-0.084 to +0.057), -0.0005 (-0.105 to +0.071). Jupiter: -0.0018 (-0.017 to +0.019), -0.0018 (-0.018 to +0.019),
  -0.0012 (-0.020 to +0.025). The CPU's sums over 3 degree cells (above) and these over the maps' own texels agree to
  0.002 mag. As the island sees them on 28 November 2026 at 16:30 UTC, the true face, phase and distance: Jupiter
  +0.016 mag (phase angle 10.5), Mars -0.091 (37.3 degrees, latitude 22.4 under the eye), Mercury +0.035 (52.0).
- **Its size, in the picture.** The same drawing's width across the equator over the clockwork's diameter: 0.9999995
  (Mercury), 0.9999994 (Mars), 0.9999996 (Jupiter); its height through the poles over that: 0.99907, 0.99412 and 0.93512
  (the radii say 0.99907, 0.99411, 0.93513).
- **The pictures** (kept outside the repository). A contact sheet: each of the three from 3.88 of its radii, where its
  equator spans a third of the game's own view, at phase 0, 45 and 90 degrees with one white a row: Mercury flat to its
  limb with its rayed craters, Mars butterscotch with Valles Marineris and its darker lands, Jupiter's belts, zones and
  Great Red Spot darkened to the limb, each half lit at 90. From the island on 28 November 2026 at 16:30 UTC, the view
  narrowed: Jupiter is 0.35 pixels as played (its point and glow, as before), 3.5 at ten times (88% sphere, in the last
  of its veil), 13.9 at forty with its map in, and at two and four hundred times a tilted, flattened Jupiter with its
  belts; Mars at two hundred times is a gibbous orange disc 14 pixels across, its northern cap, tilted 22 degrees to us,
  white at the lower left (the island sees the planets upside down); Mercury at 17:50 UTC, 6 degrees up in the dawn, is a gibbous warm-grey disc on the
  twilight's blue. And on 19 March 2027 at 08:42:55 UTC, where the clockwork has the Moon's dark limb crossing Jupiter's
  middle as the island sees it (an instant found by searching the clockwork, not taken from an almanac), Jupiter is
  drawn half hidden, its cut edge the Moon's limb.
- **Fetched.** With the switch off: nothing of the sky's. With it on, as played: the sky's modules (two more: `globes.js`,
  `globemaps.js`) and no planet's map. A view narrowed on Jupiter fetches Jupiter's map, and not Mars'.
- **Frames** (whole frames, no part's own timer; vsync off; 2,940 x 1,912). As played at night toward Jupiter: 20.3 ms a
  frame on this branch, 20.3 on main. Through a view two hundred times narrower on Jupiter, the land drawn: 11.0 ms with
  its globe drawn and 11.0 without. Nothing of this is drawn as played, so it costs nothing there.

### What is approximated in the globes

- **Jupiter's limb darkening is chosen** (k = 1, Lambert's: T-II), one exponent for every latitude and colour; the
  measured ones are owed. With k fixed, PHI makes the whole disc's light right at every phase; how that light is spread
  between the middle and the limb is the law's.
- **One PHI for every place of a body**, fitted to the whole disc, as the Moon's: the real surge and roughness vary with
  the ground. And PHI is held past the last phase angle each magnitude equation is given for.
- **The clockwork's magnitudes are the mean planet's**: Mars' own rotation and seasons (its markings, its caps, its
  dust) are not in its equation here, and are "owed" above; the maps' faces turn the light by their own patterns instead
  (Mercury by 0.05 mag either way at full, Mars 0.07, Jupiter 0.02).
- **No relief and no shadows**: a smooth ellipsoid. The Sun is a point to the terminator (no penumbra: on Mercury the
  Sun is over a degree across). No moon's shadow on Jupiter, no rings: later slices.
- **Mars has no air here**: no limb haze, no cloud, no dust; Jupiter no haze beyond what PHI carries.
- **The air in front of a body is one value across it**, and a body is not flattened by the air low down as the Sun and
  the Moon are (a planet is under a minute of arc across). The Moon's and the Sun's discs that hide a body are taken as
  round where they are seen (low down the air flattens them a little), and their edge on the body is not softened.
- **The veil is the naked eye's, in the sky's own angles.** Through a narrowed view its flat middle (a tenth of a degree,
  where the equation's domain begins) is seen as a pale disc round a planet that is not yet all sphere (at ten times,
  Jupiter 3.5 pixels in a disc 64 across, at an eighth of its strength). A telescope, when the game has one, wants the
  veil in the eye's own angles.
- **The eye's rule** is the Moon's, and as chosen as it is there. A body's brightest places pass white (Mars' cap, the
  middle of Jupiter's equatorial zone), as Tycho does on the Moon.
- **Longitudes**: Mars' and Mercury's maps were checked against known places (Syrtis Major, Tharsis, Hellas; the rayed
  crater Kuiper; Mercury's mosaic says -180 to 180 itself). Jupiter's cannot be: its clouds drift in System III.
- **Not measured**: the lighter path and a phone (the same few lines for a handful of pixels).

### What the next slices need from here

- **The other bodies' maps (slice 2)**: an entry in `globe-maps.py` and a picture from `base.py`; `base.json` says which
  are stopgaps. A body with no magnitude equation (the moons, the dwarfs: `NaN`) needs the fit's other branch: its albedo
  at full phase and the Moon's PHI shape, said. A body with no map (Venus' cloud tops, Uranus) can come as its mean
  albedo alone: the sphere wears `rhoMean` until a map is in, and one never has to come. `createGlobes()` reads
  `daylight.js`'s seven planets: the moons need their own records from `sky()`, and their places beside their planets
  wear the planet's own precision.
- **Saturn's rings (slice 3)**: the square of sky must reach the rings (`uGPad`), the ring plane is z = 0 in the same
  squashed axes, and the globe's and the rings' shadows on each other are one more look along the Sun's way.
- **The Sun's disc and the Earth** from elsewhere than the island: `globeView()` already takes any eye; the dome, the
  air and the eye's exposure are the island's and are not there in space.
- **The telescope**: the view narrowed is all a probe does. The game's own needs the veil's rule (above) and the stars
  past the catalogue.

## The solar system's base layer, its second slice: every other body as a globe (1 December 2026)

The first slice was the machinery and three planets. This one is every other body of `bodies.js` but the Sun, the Earth
and the Moon: the four other planets, the moons, Pluto and the far dwarfs, 28 more, 31 globes in all. **Behind the same
switch** (`?sky=true`); without it nothing has changed and none of its files is fetched. With it, as played from the
beach, no globe is drawn and no map is fetched: the largest moon as seen from the island is a hundredth of a pixel. The
Moon keeps its own file (`moon.js`); the Earth's face from space belongs to the Earth layer that comes next in Colin's
order, not here; the Sun's disc from elsewhere than the island, and Saturn's rings, are the third slice. The one new
thing a player can see without narrowing the view is five new points: Jupiter's four large moons and Titan, shown by
the eye's thresholds as the night's points are (beside a planet of magnitude -2, close against its glare).

| file | what changed |
|---|---|
| `solar/globes.js` | `globeMagnitude`, the light each globe's disc is held to; `createGlobes(ids, { lat, lon })` places the bodies `daylight.js` does not (the moons, Pluto, the dwarfs) by the clockwork's own `sky()`, only while one could be more than a point; a body with no rotation adopted is turned by the J2000 ecliptic's axes; `MAPPED`, the bodies that have a map |
| `solar/globemaps.js` | the 31 bodies' numbers, each with its credit and what is not true of it (generated by `scripts/solar/globe-maps.py`) |
| `solar/maps/` | 21 new maps (24 in all, 6.30 MB), byte for byte as `base.py` makes them |
| `solar/bodies.js` | Titan's measured colour; Haumea's shape, spin, turn and albedo (from `scripts/solar/bodies.mjs`) |
| `solar/daylight.js` | `MOON_POINTS`: Jupiter's four moons and Titan, placed with the planets twice a second and lit by their albedo, as points |
| `../sky.js` | draws every globe; a body with no map asks for none; the farther drawn first, so a moon in front of its planet is seen on it and one behind is hidden by it; the five moons' points, each going out as its sphere comes in |

### The method

- **Which bodies have a face, and which do not.** 24 have a map. Seven have none and ask for none, each wearing its
  measured albedo and its colour where one is measured: **Venus**, whose cloud tops are featureless to the eye;
  **Titan**, whose haze hides its surface in visible light (its colour is measured now: E. Karkoschka's full-disc
  spectrum through Mallama's three bands, 0xffefc3); **Uranus** and **Neptune**, near-uniform discs to the eye (NASA 3D
  Resources' Neptune is a swirl texture over the whole planet, where Voyager 2 saw a near-uniform blue disc with a few
  bright streaks and one dark spot); and **Eris**, **Haumea** and **Makemake**, never seen as more than a point.
- **Where a moon is.** `daylight.js` places the seven planets twice a second. A moon or a dwarf is placed by the same
  `sky()`, for the same place and height, twice a second while it could be more than a point, and not at all
  otherwise: its size is judged first from its planet's distance (a moon is never more than a few thousandths of it
  nearer or farther). Pluto, Charon and the far dwarfs, whose planet is not placed, are placed once a minute while they
  are points, to know how far they are (they move a few kilometres in a hundred million). From there everything is the
  first slice's: the apparent place on the J2000 equator turned by each frame's horizon and lifted by the air, the
  IAU's rotation at the instant the light left, the Sun's light by the inverse square of its true distance.
- **The light each disc is held to** (`globeMagnitude`). The planets': the clockwork's, A. Mallama and J. L. Hilton
  (Astronomy and Computing 25, 10, 2018), read again for this slice. **Saturn's globe alone**, its rings being the
  next slice: the paper's Eq. 11 to 6 degrees of phase, V = 5 log10(r d) - 8.95 - 3.7e-4 a + 6.16e-4 a^2 (the paper
  adopts Jupiter's phase curve with the globe's synthetic magnitude from the 1995 ring-plane crossing), and its Eq. 12
  past it, V = 5 log10(r d) - 8.94 + 2.446e-4 a + 2.672e-4 a^2 - 1.505e-6 a^3 + 4.767e-9 a^4 (Pioneer's phase curve,
  to 150 degrees); Saturn's point keeps the clockwork's Eq. 10, the globe with its rings. **The moons, Pluto and the
  dwarfs**, for which the paper has no equation: their geometric albedo at full phase (`bodies.js`; Iapetus, two-faced,
  the mean of its two) over the cross-section of the sphere of their volume, falling with phase as the Moon's light
  falls (the clockwork's own lunar law): V = -26.74 - 2.5 log10(p (R / au)^2) + 5 log10(r d) + m(a) - m(0). Io comes
  out at V(1, 0) = -1.65, Titan -1.28, Phobos 11.8, Eris -1.07.
- **The laws.** Lommel-Seeliger for every body without air, the moons and the dwarfs (Pluto's and Triton's thin air
  too). Minnaert's for the cloud decks, Venus, Saturn, Uranus, Neptune and Titan's haze, with **k chosen 1** (Lambert's,
  as Jupiter's: T-II; Saturn's own portraits, read for its map, fitted 1.10 and 0.85). PHI is fitted as before, over
  each body's own shape and map, so that the whole disc's light is the magnitude above at every phase; held past where
  each equation ends, read in the paper: Venus 179 degrees (Eq. 4), Saturn's globe 150 (Eq. 12), Uranus 154 (Eq. 15),
  Neptune 133 (Eq. 17); for the bodies held to their albedo, the Moon's own table's 160.
- **Haumea** is not the sphere of 715 km it was: J. L. Ortiz et al., "The size, shape, density and ring of the dwarf
  planet Haumea from a stellar occultation" (Nature 550, 219, 2017) give a triaxial ellipsoid of semi-axes 1161 +- 30,
  852 +- 4 and 513 +- 16 km and a geometric albedo of 0.51 +- 0.02, which goes with that size (JPL's 0.72 went with the
  sphere; with the new size it would have made Haumea a third of a magnitude too bright). Its orientation is chosen
  from the same paper, not invented: the pole of its ring and of Hi'iaka's orbit (J2000 RA 285.1, Dec -10.6, their
  Solution 1), a spin of 3.915341 h, and the turn the occultation of 21 January 2017 showed: Haumea was at its faintest,
  its longest axis toward the Earth, so the light that left it at 03:09 UT has the Earth over its longitude 0. The
  clockwork then has the Earth 13.73 degrees from its equator at the occultation (the paper: 13.7, from its ring) and
  its pole at position angle 105.6 (the ring's minor axis: -74.3, the same line). The period's uncertainty turns the
  phase by about ten degrees a decade: T-II for the face, not for the pole.
- **The order on the sky.** Each globe is a square of sky drawn after the dome; the farther is drawn first, so a moon in
  transit is seen against its planet and one behind it is hidden.
- **Five moons are points**, as a small telescope shows them: Jupiter's four and Titan (`daylight.js` `MOON_POINTS`),
  placed with the planets twice a second by the same `sky()`, their light by their albedo (`globeMagnitude`), shown by
  the eye's thresholds as the night's points are, and going out as their spheres come in, as a planet's point does. They
  are never the key light and light nothing. The other moons are drawn only from a pixel and a half.

### The maps

Each a mission's picture turned into albedo by `scripts/solar/base.py` (Orion, 24 November to 1 December), on the
body's albedo, and on its measured colour where there is one; for the moons with no measured colour, grey unless the
note says otherwise. **A STOPGAP** is a NASA 3D Resources picture, kept until a mission map that keeps albedo is
read: said in its row, and in the map's own numbers (`globemaps.js`).

| body | map | the map, and its credit | what is not true of it |
|---|---|---|---|
| Venus | none | none: no map (Venus' cloud tops are featureless to the eye); its albedo from NASA's planetary fact sheet and its colour from Mallama, Krobusek and Pavlov (2017), through bodies.js | a plain disc of its measured albedo and colour; Minnaert's k chosen 1, Lambert's, as Jupiter's (T-II); what the ultraviolet shows of its clouds, and its glory, are not in it |
| Phobos | 1440 x 720, 311 KB | NASA 3D Resources (github.com/nasa/NASA-3D-Resources, Images and Textures: Mars - Phobos): NASA/JPL/USGS | a STOPGAP: a picture exposed by eye, made grey and put on Phobos' albedo (its colour, HRSC's measured dark warm grey, since 10 December: the globe wears it); drawn on the ellipsoid of its three radii; its longitudes not checked against a known crater |
| Deimos | 1440 x 720, 183 KB | NASA 3D Resources (github.com/nasa/NASA-3D-Resources, Images and Textures: Mars - Deimos): NASA/JPL/USGS | a STOPGAP: a picture exposed by eye, made grey and put on Deimos' albedo (its colour is owed); drawn on the ellipsoid of its three radii; its longitudes not checked |
| Io | 1440 x 720, 196 KB | NASA 3D Resources (github.com/nasa/NASA-3D-Resources, Images and Textures: Jupiter - Io (A)): NASA/JPL/USGS | a STOPGAP for its pattern: its own yellows and reds kept, their saturation set so the disc's mean is Io's MEASURED colour (0xfff2cd: the picture was 2.3 times too saturated), on Io's albedo; its longitudes not checked |
| Europa | 1440 x 720, 260 KB | NASA 3D Resources (github.com/nasa/NASA-3D-Resources, Images and Textures: Jupiter - Europa): NASA/JPL/USGS | a STOPGAP: made grey and contrasty, then given Europa's MEASURED colour whole (0xfffcf0); its red-brown lineae are not in a grey picture (owed: a map that keeps colour); its longitudes not checked |
| Ganymede | 1440 x 720, 341 KB | NASA 3D Resources (github.com/nasa/NASA-3D-Resources, Images and Textures: Jupiter - Ganymede): NASA/JPL/USGS | a STOPGAP: made grey, then given Ganymede's MEASURED colour whole (0xfffcf2); its longitudes not checked |
| Callisto | 1440 x 720, 410 KB | NASA 3D Resources (github.com/nasa/NASA-3D-Resources, Images and Textures: Jupiter - Callisto): NASA/JPL/USGS | a STOPGAP: made grey, then given Callisto's MEASURED colour whole (0xfffcef); a blurred white band where the picture's maker filled a gap; its longitudes not checked |
| Saturn | 2048 x 1024, 84 KB | NASA/JPL/Space Science Institute: Cassini's natural-colour portraits PIA06193 (6 October 2004) and PIA17474 (10 October 2013), their bands read with JPL Horizons' geometry (scripts/solar/saturn-bands.py) | zonal, from two epochs: the south as in October 2004, the north as in October 2013 (its hemispheres change colour with its seasons; December 2026, just past the 2025 equinox, is a third state: T-III); the hexagon is rings of colour at its latitudes, the 2011 storm's wave a bright line at 42 N; south of 86 S the last latitude seen; Minnaert's k chosen 1 (the portraits' own fits gave 1.10 and 0.85); its own light is its globe's alone (Eq. 11 and 12): its rings are drawn with it (ringmaps.js), and the two together held to Eq. 10 |
| Mimas | 2048 x 1024, 314 KB | NASA/JPL/Space Science Institute: Cassini's map of Mimas, PIA14926 (June 2012; Voyager fills Cassini's gaps) | a mosaic of photographs with their shading baked in: its contrast eased toward the mean (x0.30), so it keeps the shapes, not the albedo's own pattern (T-II); white, as Cassini VIMS measured its disc (0xfeffff: G. Filacchione et al., Icarus 375, 114803, 2022, through bodies.js); longitudes checked on Herschel (1.4 S, 111.8 W) |
| Enceladus | 2048 x 1024, 404 KB | NASA/JPL/Space Science Institute: Cassini's map of Enceladus, PIA12564 (February 2010) | a mosaic of photographs with their shading baked in: its contrast eased toward the mean (x0.28), so it keeps the shapes, not the albedo's own pattern (T-II); white with the least tinge of blue, as Cassini VIMS measured its disc (0xfdffff: G. Filacchione et al., Icarus 375, 114803, 2022, through bodies.js) |
| Tethys | 2048 x 1024, 482 KB | NASA/JPL/Space Science Institute: Cassini's map of Tethys, PIA14931 (June 2012) | box-averaged to 2880 x 1440 first; its photographs' shading eased toward the mean (x0.33): the shapes, not the albedo's own pattern (T-II); white, as Cassini VIMS measured its disc (0xfffffd: G. Filacchione et al., Icarus 375, 114803, 2022, through bodies.js); the tint is the whole disc's, given to every cell: the trailing hemisphere's redder stain is not in it; longitudes checked on Odysseus (32.8 N, 128.9 W) |
| Dione | 2048 x 1024, 432 KB | NASA/JPL/Space Science Institute: Cassini's map of Dione, PIA12814 (October 2010; Voyager fills Cassini's gaps) | decoded at an eighth (2880 x 1440); its photographs' shading eased toward the mean (x0.26): the shapes, not the albedo's own pattern (T-II); white, as Cassini VIMS measured its disc (0xfefffc: G. Filacchione et al., Icarus 375, 114803, 2022, through bodies.js); the tint is the whole disc's, given to every cell: the trailing hemisphere's redder stain is not in it; the trailing hemisphere's bright cliffs stand near 270 W, as they should |
| Rhea | 2048 x 1024, 564 KB | USGS Astrogeology Science Center: Rhea Cassini-Voyager Global Mosaic 417m (NASA/JPL/Space Science Institute; Voyager) | complete, no fill; its brightness evened out image by image in the mosaicking (USGS's mosaics keep shapes more than albedo: T-II); white with the least warmth, as Cassini VIMS measured its disc (0xfffefb: G. Filacchione et al., Icarus 375, 114803, 2022, through bodies.js); the tint is the whole disc's, given to every cell: the trailing hemisphere's redder stain is not in it |
| Titan | none | none: no map (in visible light Titan's haze hides its surface); its albedo from NASA's satellite fact sheet and its colour from E. Karkoschka's full-disc spectrum (Icarus 111, 174, 1994), through bodies.js | a plain disc of its measured albedo and colour; Minnaert's k chosen 1 for its haze (T-II); the haze's north-south difference and its detached layer are not in it |
| Iapetus | 1440 x 720, 112 KB | NASA 3D Resources (github.com/nasa/NASA-3D-Resources, Images and Textures: Saturn - Iapetus): NASA/JPL/USGS | a STOPGAP that keeps its two faces: stretched so its leading face gives 0.05 and its trailing 0.5 (bodies.js), held to the mean of the two; grey (Cassini Regio's red-brown is owed); where Cassini Regio stands (centred on 90 W) not yet checked |
| Uranus | none | none: no map (Uranus is near featureless to the eye); its albedo from NASA's planetary fact sheet and its colour from Mallama, Krobusek and Pavlov (2017), through bodies.js | a plain disc of its measured albedo and colour; Minnaert's k chosen 1 (T-II); its faint bands and its brighter pole are not in it (the clockwork's magnitude carries the pole's light) |
| Miranda | 1440 x 720, 142 KB | NASA 3D Resources (github.com/nasa/NASA-3D-Resources, Images and Textures: Uranus - Miranda): NASA/JPL/USGS | a STOPGAP from Voyager 2, which saw the southern half only: 57% never seen, filled smoothly from the seen part (base.py) and said; grey (its colour is owed); its longitudes not checked against a known feature |
| Ariel | 1440 x 720, 104 KB | NASA 3D Resources (github.com/nasa/NASA-3D-Resources, Images and Textures: Uranus - Ariel): NASA/JPL/USGS | a STOPGAP from Voyager 2, which saw the southern half only: 61% never seen, filled smoothly from the seen part (base.py) and said; grey (its colour is owed); its longitudes not checked against a known feature |
| Umbriel | 1440 x 720, 81 KB | NASA 3D Resources (github.com/nasa/NASA-3D-Resources, Images and Textures: Uranus - Umbriel): NASA/JPL/USGS | a STOPGAP from Voyager 2, which saw the southern half only: 59% never seen, filled smoothly from the seen part (base.py) and said; grey (its colour is owed); its longitudes not checked against a known feature |
| Titania | 1440 x 720, 115 KB | NASA 3D Resources (github.com/nasa/NASA-3D-Resources, Images and Textures: Uranus - Titania): NASA/JPL/USGS | a STOPGAP from Voyager 2, which saw the southern half only: 62% never seen, filled smoothly from the seen part (base.py) and said; grey (its colour is owed); its longitudes not checked against a known feature |
| Oberon | 1440 x 720, 81 KB | NASA 3D Resources (github.com/nasa/NASA-3D-Resources, Images and Textures: Uranus - Oberon): NASA/JPL/USGS | a STOPGAP from Voyager 2, which saw the southern half only: 61% never seen, filled smoothly from the seen part (base.py) and said; grey (its colour is owed); its longitudes not checked against a known feature |
| Neptune | none | none: no map (NASA 3D Resources' picture of Neptune is a swirl texture over the whole planet); its albedo from NASA's planetary fact sheet and its colour from Mallama, Krobusek and Pavlov (2017), through bodies.js | a plain disc of its measured albedo and colour, as Voyager 2 saw it to the eye: near-uniform blue; its few bright streaks and its dark spot are not in it; Minnaert's k chosen 1 (T-II) |
| Triton | 2048 x 1024, 167 KB | USGS Astrogeology Science Center and the Lunar and Planetary Institute (P. Schenk): Triton Voyager 2 Global Color Mosaic 600m, PIA18668 (2014) | Voyager 2 saw the southern hemisphere in its summer, the pole in daylight: the north never seen (39%) filled smoothly from the seen part and said; brightness only, grey (Voyager's filter colours are not Triton's: its colour is owed); its photographs' shading eased toward the mean (x0.50, as the Cassini maps'); box-averaged from 14138 x 7069 first (base-reduce.py). NASA 3D Resources' map of Triton, the first stopgap, put that view between 80 N and 15 S and was dropped |
| Pluto | 2048 x 1024, 176 KB | NASA/JHUAPL/SwRI: New Horizons' derived maps (PDS4 nh_derived v4.0): the LORRI Bond albedo map for brightness, the MVIC colour mosaic's Red and Blue bands for colour (scripts/solar/pluto-nh.py) | the south New Horizons never saw (34%, in its winter night in 2015) filled smoothly and said; the Bond albedo's pattern stands for the visible one's (T-II); colour from two bands, green between them; the seams between the encounter's and the approach's images are in the data |
| Charon | 2048 x 1024, 117 KB | NASA/JHUAPL/SwRI: New Horizons' derived maps of Charon (PDS4 nh_derived v4.0): the LORRI Bond albedo map for brightness, the MVIC colour mosaic's Red and Blue bands for colour (scripts/solar/pluto-nh.py) | the south never seen (36%) filled smoothly and said; the Bond albedo's pattern stands for the visible one's (T-II); neutral grey but for Mordor Macula's red cap, from two bands |
| Eris | none | none: no map (never seen as more than a point); its albedo from JPL's Planetary Physical Parameters and its colour from its B-V and V-R (A. Alvarez-Candal et al., MNRAS 2020, X-Shooter), through bodies.js | a sphere of its albedo in its measured colour, a pale cream (0xfffcf1: B-V 0.782, V-R 0.393 less the Sun's); no rotation is adopted for it, so it is turned by the J2000 ecliptic's own axes, which nothing on it shows |
| Haumea | none | none: no map (never seen as more than a point); its shape, spin, turn and albedo from J. L. Ortiz et al., Nature 550, 219 (2017), and its colour from D. L. Rabinowitz et al., ApJ 639, 1238 (2006), through bodies.js | an ellipsoid of its albedo in its measured colour, white with a breath of blue (0xfcfdff: B-V 0.626, V-R 0.343 less the Sun's), its three semi-axes as the occultation of 21 January 2017 and its light curve give them, turned about the pole of its ring (their Solution 1) with the phase that occultation showed, its longest axis toward the Earth, which the period's uncertainty turns by about ten degrees a decade; its ring is the next slice |
| Makemake | none | none: no map (never seen as more than a point); its albedo from JPL's Planetary Physical Parameters and its colour from its B-V and V-R (A. Alvarez-Candal et al., MNRAS 2020, X-Shooter), through bodies.js | a sphere of its albedo in its measured colour, the reddest of the dwarfs here (0xfff9e7: B-V 0.868, V-R 0.449 less the Sun's: its blue 16% under its green); no rotation is adopted for it |

**Looked at, and dropped**: NASA 3D Resources' Triton (its seen part a lens between 80 N and 15 S that touches no
edge, its south polar cap near the equator: a plate carree of a south seen in summer must run along the lower edge),
replaced by the USGS/LPI mosaic; its Neptune (a swirl texture), replaced by none; its Titan (painted cloud streaks),
replaced by none.

### What was measured

`node test/globes.test.mjs` measures and prints these (no GPU), and fails if a line here stops being true.

- The maps: 24 of the 31 bodies have one, 6.30 MB together (the largest Rhea's, 564 KB; Saturn's 84 KB), each fetched only when its body is 5 pixels across; 7 have none and ask for none: Venus, Titan, Uranus, Neptune, Eris, Haumea, Makemake; Iapetus' leading face 0.020 and trailing 0.354, Pluto's Sputnik Planitia 0.81 and Cthulhu 0.16, Charon's middle 0.43 and Mordor Macula 0.19, Saturn's equatorial zone 0.541 between 0.483 (20 N) and 0.448 (20 S)
- The phase functions (PHI at 0, 45, 90 degrees, and where each is held): Venus 1.013, 0.862, 0.854 (179); Saturn 1.069, 0.940, 0.914 (150); Uranus 1.015, 0.842, 0.847 (154); Neptune 1.071, 0.853, 0.849 (133); Titan 1.000, 0.444, 0.286 (160); Io 1.000, 0.451, 0.241 (160); Europa 0.999, 0.450, 0.241 (160); Phobos 1.109, 0.500, 0.268 (160); Iapetus 1.119, 0.504, 0.270 (160); Pluto 1.001, 0.451, 0.242 (160)
- Each disc's light under the law against the magnitude its globe is held to (the mean of twelve faces and both sides) at phase 0, 45 and 90 degrees: all 28 within 0.0004 mag; the face turned moves it by the map's own pattern, at full phase Iapetus -0.75 to +1.58, Deimos -0.21 to +0.38, Callisto -0.19 to +0.23, Pluto -0.17 to +0.21, Io -0.13 to +0.14, Europa -0.18 to +0.10, Rhea -0.09 to +0.07, Saturn -0.00 to -0.00; a body with no map not at all
- Size, place and turn at 5 instants from 1999 to 2030, the 28 bodies: the drawn limb within 8e-16 of sky()'s diameter for the 15 round ones (the 13 triaxial ones never wider than their longest axis nor narrower than their shortest), the flattening as seen within 2e-6, the place within 0.006 arcseconds of sky()'s, the place under the eye within 0.016 degrees, the north pole's angle within 0.0000, the bright limb's 0.0000, the phase angle 0.0063
- As played from the beach (a pixel 1.87 arcminutes) on 2 December 2026 the moons and dwarfs are at most 0.013 pixels across and none is placed but Pluto, Charon, Eris, Haumea and Makemake, once a minute; through a view four hundred times narrower Io is 3.6 pixels, Europa 3.1, Ganymede 5.2 (100% sphere), Callisto 4.7 and Titan 2.8, and only these are placed
- The moons seen as points: on 2 December 2026 at 15:00 UTC, Jupiter 22 degrees up over the island, Io V 5.75, Europa 5.99, Ganymede 5.32 and Callisto 6.44, 1.9, 2.3, 1.6, 2.6 arcminutes from Jupiter; Titan 8.49
- The same at two real instants from the island (2 December 2026 and 15 June 2027): every face as it is turned, within its own map's turning of the law (the farthest, Iapetus -0.286 mag at 2027-06-15); on 2 December 2026 at 03:00 UTC Saturn is 18.65 arcsec across from -6.1 degrees of its latitude at phase 5.3, its globe -0.003 mag from Eq. 11, and its point, with the rings (Eq. 10), -0.07 mag brighter than the globe alone: what the sphere gives up as it comes in, until the rings come

**On the GPU** (the M2's own chip, headless Chromium on Metal; not in `npm test`; on battery, 1 December, so no frame
times: those are owed on mains power):

- **Each disc's light, read back.** The chunk the sky draws with, drawing each of the 28 at 256 by 256 with nothing
  between it and the eye, from 1 au at twelve faces and both sides, its light summed over the pixels' solid angles and
  set against the magnitude its globe is held to: the mean of the faces within 0.0049 mag of it at phase 0, 45 and 90
  degrees for every body (the median 0.0022 at full, 0.0013 at 45, 0.0011 at 90; the farthest Haumea at full, an
  ellipsoid twice as long as it is high, against 6 degree cells). As the island sees them on 2 December 2026 at 03:00
  UTC, the true face, phase and distance, each within its own map's turning: Venus -0.0002, Saturn -0.003, Titan
  -0.0002, Neptune -0.003, Uranus -0.037 (from 74 degrees of its latitude its flattened disc is rounder, and so larger,
  than from its equator, where its PHI was fitted), Pluto -0.16 and Charon +0.19 (from 60 north: Pluto's bright north and Charon's dark red
  cap toward us), Haumea -0.27 (its long axis turned toward us).
- **Its size, in the picture.** The drawn width across the equator over the limb: 1.00002 for every round body at 256
  pixels; the height through the poles: Saturn 0.902, Uranus 0.97706, Neptune 0.98293, Iapetus 0.95497 (the radii say
  0.90204, 0.97707, 0.98292, 0.95494); Haumea seen along its long axis 0.734 wide (852 over 1161).
- **Fetched.** With the switch off: nothing of the sky's. With it on, as played on 2 December 2026: the sky's modules
  (the same files as before) and no map; every body a point.
- **The five GPU smokes** (island, build, light, ship, fight; the switch off, as played): 15, 39, 23, 39 and 35 checks,
  all as before, no errors (on battery).
- **Saturn from the island**, 2 December 2026 at 10:30 UTC (21:30 on the island, the Sun 23 degrees down, no Moon),
  52.8 degrees up, the view narrowed: a point as played (0.17 pixels), 1.7 pixels at ten times (its sphere just coming
  in, the eye's glare round it), its map asked for and in at forty (6.6 pixels), and at two hundred, four hundred and eight hundred
  times (133 pixels) a pale butterscotch globe flattened by its own radii, banded, darkened to its limb and tilted as the
  island sees it, with no rings (the third slice). Titan stands beside it from four hundred times (2.8 pixels, half
  sphere; 5.7 at eight hundred); Rhea and Iapetus begin to come in at eight hundred. Only Saturn's map was fetched.
- **Jupiter and its moons from the island**, 2 December 2026 at 15:00 UTC (22 degrees up, the Sun 31 down, a crescent
  Moon low in the east): a point as played, its moons lost in its glare a pixel or two from it; at ten times its sphere
  coming in, the eye's glare round it; at forty (14 pixels, its map in) and a hundred its moons faint points one and a half to two and a half
  arcminutes out, as the eye's thresholds show a fifth-magnitude star; at three hundred times (105 pixels, belts and
  zones) its moons small spheres coming in (Io 2.7 pixels, Ganymede 3.9). Only Jupiter's map was fetched.
- **The pictures** (kept outside the repository). A contact sheet: every body from 3.88 of its radii, north up, the
  Sun to the right, at phase 0, 45 and 90 degrees, drawn by the chunk the sky draws with, one white a body: Phobos and
  Deimos as their ellipsoids, Io yellow, Saturn's faint bands, Iapetus' two faces, the Uranian moons' filled north,
  Triton's south polar cap, Pluto's heart, Charon's red cap, Haumea twice as long as it is high.

### What is approximated in the second slice

- **Saturn's step**: its point shows the globe and its rings (Eq. 10), its sphere the globe alone (Eq. 11). As the
  sphere comes in the total falls by the rings' share: 0.07 mag on 2 December 2026, with the rings open six degrees and
  the phase five; more when the rings open wider (about a magnitude at opposition with the rings open 27 degrees).
  **Rough until the third slice**, which draws the rings. (Ended by the third slice: the sphere wears its rings, and the whole is held to Eq. 10.)
- **Only five moons are points** (Jupiter's four and Titan): Saturn's others, the Uranian moons, Triton, Mars' two,
  Charon and the dwarfs are drawn only from a pixel and a half, and not at all before. A moon's point has no veil.
- **No eclipses and no shadows**: a moon in its planet's shadow stays lit; a moon's shadow does not fall on its planet;
  Saturn's rings and their shadow are the third slice.
- **The moons' phase curves are the Moon's** (said, not measured: the icy moons' opposition surge is far steeper), and a
  light curve that turns with the face (Iapetus' two magnitudes, Pluto's third of one) comes from the map alone.
- **The stopgaps** keep shape more than albedo, and grey stands where a colour is owed (Deimos, Iapetus'
  two faces, the Uranian moons, Triton; Jupiter's four have theirs, measured, since 1 December, and Saturn's five
  mid-sized moons and the three far dwarfs since 2 December, Phobos since 10 December: "The colours of twelve moons and dwarfs", below). Their longitudes are
  checked on Mimas (Herschel), Tethys (Odysseus), Dione (its bright cliffs), Pluto (Sputnik Planitia) and Charon
  (Mordor Macula); not on the NASA 3D Resources maps.
- **Cassini's maps of Mimas, Enceladus, Tethys and Dione, and Triton's**, are photographs with their shading baked in,
  eased toward the mean: shapes, not the albedo's own pattern (T-II). Rhea's USGS mosaic was evened out image by image.
- **Saturn's face is two epochs**, the south of October 2004 and the north of October 2013, zonal; December 2026, just
  past the 2025 equinox, is a third state (T-III). **Pluto's and Charon's** brightness is the Bond albedo's pattern
  (T-II), their colour two bands.
- **Never seen**: Voyager 2's northern halves of the Uranian moons and of Triton, New Horizons' southern thirds of Pluto
  and Charon: filled smoothly from what was seen, and said.
- **The cloud decks' limb darkening is chosen** (k = 1), and Venus' glory and ultraviolet markings, Uranus' bright pole
  and bands, Neptune's streaks and spot, Titan's hazes are not drawn.
- **Eris and Makemake** are spheres of JPL's mean radius with no rotation adopted: turned by the J2000 ecliptic's axes,
  which nothing on a plain sphere shows. **Haumea's** ring is the third slice.

### What the next slices need from here

- **Saturn's rings (slice 3)**: the square of sky must reach the rings (`uGPad`), the ring plane is z = 0 in the same
  squashed axes, the globe's and the rings' shadows on each other are one more look along the Sun's way; the point and
  the sphere then show the same light.
- **The other moons as points**: `MOON_POINTS` takes any body; each costs a moon's place twice a second (the five cost
  0.11 ms each half second on this Mac, on battery, measured in node).
- **Colours** for the moons and dwarfs from published spectra (Iapetus' Cassini Regio, Triton, Eris, Makemake, the
  Saturnian and Uranian moons: Filacchione et al. 2012 and Hendrix et al. 2018 for Saturn's, Karkoschka 2001 for Uranus'); mission maps that keep albedo for the NASA 3D stopgaps (Schenk et al.'s Cassini colour maps of the icy
  moons; the USGS's Galilean mosaics).
- **Shadows and eclipses**: a planet's shadow on its moons, a moon's on its planet: one look along the Sun's way, as the
  rings' will be.

## The solar system's base layer, its third slice: Saturn's rings (2 December 2026)

Saturn wears its rings: a lit, translucent annulus in its equatorial plane, seen at its true opening, its structure
Voyager 2's and its light Cassini's, casting its shadow on the globe and taking the globe's. **Behind the same switch**
(`?sky=true`); without it nothing has changed. With it, as played from the beach, Saturn is a point (0.17 pixels) and
nothing of this is drawn; the rings' numbers come with the sky's modules (`ringmaps.js`) and no file is fetched for
them. This ends the second slice's step. Saturn's point keeps Mallama and Hilton's Eq. 10, the globe and its rings,
and its sphere now shows the same light: on 2 December 2026 the sphere without its rings was 0.07 mag fainter than the
point; with them it is 0.02 brighter.

| file | what changed |
|---|---|
| `solar/ringmaps.js` | GENERATED by `scripts/solar/rings.py`: the strip (2048 texels from 72,000 to 142,500 km: the particles' w P in three colours and exp(-tau), a byte each), the rings' phase law K(alpha) over the globe's PHI, the fit's residuals, the credits |
| `solar/globes.js` | the rings as numbers: `RINGED`, the strip read as the GPU reads it, its smaller levels made to keep the light (`ringLevels`), the slab, the phase law, the tilt, where a look crosses the ring plane (`ringCross`); `createGlobes` gives Saturn its rings' factor, the Sun's size there and how far its square must reach; `RING_GLSL`, the same for the GPU |
| `solar/globemaps.js`, `scripts/solar/globe-maps.py` | Saturn's note says its rings are drawn now (nothing else changed) |
| `../sky.js` | Saturn's square of sky holds its rings: each pixel takes 1 to 16 looks (more the smaller Saturn is), in a rook's pattern, and is drawn premultiplied, the rings translucent to what is behind them; the GPU probe (`globeOnGpu`) draws them too |
| `scripts/solar/rings.py` | makes `ringmaps.js` from Voyager's file, Cassini's picture and `saturn-bands.py`'s camera |

### The method

- **The structure**: Voyager 2's photopolarimeter watching delta Scorpii pass behind the rings on 26 August 1981
  (0.264 micron): **the PDS Ring-Moon Systems Node, volume VG_2801**, `EASYDATA/KM010/PS1P01.TAB`, the NORMAL optical
  depth every 10 km from 72,000 to 142,500 km; the 155 samples below the noise, all in the B ring's core, taken as
  opaque (tau 5). In the game, 2048 texels of 34.4 km: the Cassini division, the Encke gap (325 km), the B ring's and
  the A ring's edges are kept; the Keeler gap (42 km) and the F ring's narrow core are smeared.
- **The lit face**: **Cassini's natural-colour portrait PIA06193** (6 October 2004; NASA/JPL/Space Science Institute),
  through the true camera `saturn-bands.py` fitted on the globe (JPL Horizons' geometry: the eye 15.02 degrees south of
  the ring plane, the Sun 23.74 south, phase 72.6). Each pixel's ray meets the ring plane at a radius, and pixels where
  the planet stands in front, shows through from behind, or shades the rings are left out (1,193,657 kept). Medians in
  20 km bins. The two sources, 23 years and two spacecraft apart, put every edge at the same radius (Orion's
  `ring_colour.py` and `slab.py`, 1 and 2 December, ported into `rings.py`).
- **The particles' w P**, read through a single-scattering slab, for the face the Sun is on and the other one:
  `I/F = w P(alpha) mu0 / (4 (mu + mu0)) (1 - exp(-tau (1/mu + 1/mu0)))` and
  `I/F = w P(alpha) mu0 / (4 (mu - mu0)) (exp(-tau / mu) - exp(-tau / mu0))`. The picture's light over the first, with
  Voyager's tau blurred to the picture's 50 km, gives w P(72.6) by radius, relative to the B ring's median: the C ring
  0.31, the A ring 0.57, the Cassini division 0.75. Where the rings are thin (tau under 0.3), the picture's own scattered
  light from the B ring is divided by a small depth and stands up in spikes, so there the region's median is used.
  The colour comes from the same picture: the B ring is the reddest, the A ring less so, the C ring and the Cassini
  division neutral to bluish.
- **The absolute scale**, from the globe in the same picture: the picture's light over the game's own globe there (its
  map, PHI(72.6) from Eq. 12, its law), over the visible lit disc. The B ring's w P(72.6) comes out 1.24, its I/F
  there 0.19. The two laws differ (Minnaert's k is 1 in the game and 1.10 in the picture's fit), which moves this by
  about 5% either way between the disc's middle and its edge (T-II).
- **The whole light, and the rings' phase law** (the fit in `rings.py`). w P(alpha) = K(alpha) wP_rel(r): one phase
  function for every radius (T-II). Saturn's whole light is the globe as the second slice set it, dimmed where the
  rings stand in front (exp(-tau / mu)) and where their shadow falls (exp(-tau / mu0)), plus the rings (their lit face,
  or the face the Sun is not on), dimmed where the globe hides or shades them. It is summed over the globe's surface and
  the ring plane at the Earth's own geometries, asked of the clockwork every ten days from 1996 to 2033 (1,352: two
  closings and two openings). K is then fitted so that the whole is **Mallama and Hilton's Eq. 10**, whose sin(beta)
  terms are the rings. It comes out K = 4.92 (1 + 0.30 exp(-alpha / 0.5)) (1 - 0.036 alpha): the rings' opposition surge,
  6.39 at opposition and 3.77 at 6.5 degrees. It is multiplied by (sqrt(mu mu0) / 0.3)^0.10, because the rings brighten
  as they open more than one scattering says (the "tilt effect"; the power was read from the fit, out of 0 to 0.6 tried).
  Past 6.5 degrees, where Eq. 10 ends, K falls as (180 - alpha)^n through K(6.5) and the picture's own w P at 72.6:
  n = 2.32, read from those two, not chosen (T-II). On the GPU the rings' factor is K over the globe's PHI, applied on
  top of the globe's own.
- **The shadows**. The rings' on the globe: the line from a place on the globe toward the Sun crosses the ring plane
  at a radius, and the light that reaches the place is exp(-tau / mu0). The globe's on the rings: the line from a piece
  of ring toward the Sun meets the globe (in the squashed axes, where the globe is a unit sphere). Its penumbra is the
  Sun's own size from Saturn (0.028 degrees across its radius), widened by a look's share of the pixel. With the Sun
  low over the rings the globe's shadow runs right across them.
- **A pixel's looks.** A ring seen nearly edge on is a line under a pixel thick, so each pixel of Saturn's square takes
  16 looks while Saturn is under 48 pixels across, 4 under 400 and 1 beyond. They are set in a rook's pattern, each
  look at a height of its own. Each look reads the strip at the level its share of the pixel spans. The strip's smaller
  levels are made in `globes.js`, not by the GPU: each keeps the mean light at the slant 1/mu + 1/mu0 the rings are
  seen and lit at, and is remade when that slant moves by a tenth (from the Earth, over weeks). The light of a plain
  mean of w P and exp(-tau) is not the mean of the light.
- **Drawing.** Saturn's square reaches its rings (2.36 equatorial radii, more from near). It is drawn premultiplied:
  it adds the pixel's light, its looks summed and shown once, and keeps of what is behind it (a star, a farther moon)
  what the rings let through.

### What was measured

`node test/globes.test.mjs` measures and prints these (no GPU), and fails if a line here stops being true.

- The strip: 2048 texels of 34.4 km from 72,000 to 142,500 km; by ring (the normal optical depth, then w P relative to the B ring's median, red over blue): the C ring 0.09, 0.31, 0.98; the B ring 1.67, 1.00, 1.42; the Cassini division 0.09, 0.75, 0.97; the A ring 0.47, 0.57, 1.25; the Encke gap lets through 98%
- The rings' phase law: K(alpha) = 4.9157 (1 + 0.3 exp(-alpha / 0.5)) (1 - 0.036 alpha) to 6.5 degrees (K the B ring's w P: 6.39 at opposition, 3.77 at 6.5), times (sqrt(mu mu0) / 0.3)^0.1; past 6.5 as (180 - alpha)^2.324 through Cassini's own w P of 1.2438 at 72.61 degrees (2.10 at 45, 0.82 at 90); against Eq. 10 at 1352 Earth geometries from 1996 to 2033, rms 0.016 mag where the rings are open past 3 degrees
- The rings in the picture: from far off over -12.9 degrees their outer edge stands 2.3644 limbs out along the equator and 0.5279 across it (2.3644 and 0.5279: 142,500 km over Saturn's 60,268, and that times sin B); a crossing from 2.6 to 22,000 radii out is on the look within 1e-9 of its radius
- Saturn's whole light under the law, the globe and the rings with their shadows, against Eq. 10 (mag; one look a cell, the globe's six degree bands) at 12 Earth geometries: 1999-11-06 (open 20.0, phase 0.3) +0.008; 2002-12-17 (open 26.6, phase 0.1) -0.011; 2005-01-13 (open 22.9, phase 0.1) +0.003; 2009-09-04 (open 0.0, phase 1.2) -0.057; 2013-04-28 (open 18.2, phase 0.3) +0.007; 2017-06-15 (open 26.7, phase 0.1) -0.010; 2022-08-14 (open 13.8, phase 0.1) +0.003; 2025-09-21 (open 1.9, phase 0.3) -0.018; 2026-12-02 (open 7.2, phase 5.3) -0.021; 2027-06-15 (open 12.5, phase 5.3) +0.009; 2027-10-18 (open 13.0, phase 0.3) +0.013; 2032-01-15 (open 26.6, phase 3.8) -0.013; the globe alone, as the second slice drew it, stood +0.068 from it (the fainter) on 2 December 2026 and +0.859 on 17 December 2002
- The strip's smaller levels keep the rings' light at the slant seen (within 2% at every level at slants 4.4 and 16, where plain means of w P and exp(-tau) give 109% of it at the smallest)
- The rings' numbers: ringmaps.js, 14.4 KB, one more of the sky's modules (fetched with them behind the switch, not before); no map is fetched for the rings

**On the GPU** (the M2's own chip, headless Chromium on Metal; not in `npm test`; on mains power, 2 December):

- **Saturn's whole light, read back.** The probe's chunk draws Saturn and its rings 1024 by 1024 from 1 au, two by two
  looks a pixel, with the eye and the Sun at the Earth's own latitudes and phase of 19 dates from 1996 to 2032. The
  light is summed over the pixels' solid angles and set against the clockwork's Eq. 10: from -0.024 to +0.002 mag at
  every date but the 2009 crossing (-0.059, the Earth on the face the Sun is not on, where Eq. 10's beta is 0). On
  2 December 2026 it is -0.023 (the globe alone stood 0.07 fainter than the point, as the second slice measured). The CPU's
  sums above (the globe's six degree bands) and these (its map) agree to about 0.013 mag.
- **Small, where the point gives way to it.** The same Saturn drawn across 2.5, 3, 3.5 and 4 pixels (the sphere comes in
  from 1.5 to 4) gives the light of the 1024-pixel drawing within 0.013 mag. At 8 to 16 pixels it is up to 0.021 mag
  brighter, because the strip's smaller levels, made for the slant the rings are seen at, let a little too much of the
  globe through. At 1.5 and 2 pixels it is 0.06 to 0.10 fainter, where the sphere is 0 and 10% of what is drawn.
- **The pictures** (kept outside the repository). From the island on 2 December 2026 at 10:30 UTC (21:30 there, the
  rings open 6.1 degrees to us and the Sun 8.6 south of them, phase 5.3), the view narrowed: a point as played, its
  sphere coming in at ten times, at forty (6.6 pixels) a disc with its rings as a tilted line, and at two hundred to
  eight hundred times (133 pixels) the rings round the globe as the island sees them, the rings' shadow a dark line where
  they cross it and the globe's shadow a gap behind its limb. At the 2027 opposition (18 October 13:00 UTC, the rings
  open 12.9 degrees, phase 0.3) the B ring cream-white, the A ring greyer, the Cassini division a fine dark line, the C
  ring the dusky "crepe" ring inside. From a probe camera 20 radii out: as the Earth sees it, open as in 2032, and the
  globe's shadow right across the rings at 45 and 90 degrees of phase with the Sun 8.6 degrees over them. The face the
  Sun is not on, seen from the north: the B ring dark, the C ring and the Cassini division lit by the light come through.
- **Fetched.** With the switch off: nothing of the sky's. With it on, as played: the sky's modules (one more:
  `ringmaps.js`) and no map. Narrowed on Saturn: its map, and nothing for the rings.
- **Frames** (whole frames, no part's own timer; vsync off; 2,940 x 1,912; on mains power, the Mac kept awake). Three
  trees: before the second slice (3cc7821), main as this slice branched from it (3b17595: the second slice and after),
  and this one; at night on 2 December 2026, toward Saturn at 10:30 UTC and toward Jupiter at 15:00 UTC (its four moons'
  points beside it); three passes, in both orders. The Mac's own drift is larger than anything measured: whichever tree
  ran first after a pause drew about 12 ms frames toward Saturn and the later ones about 17 (a fanless M2 warming), in
  either order. In the same state, as played: toward Saturn 16.6 ms on this branch, 17.3 on main, 16.7 before the
  second slice; toward Jupiter 27.6, 27.5 and 27.0; cool, before and after the second slice, 12.3 and 12.0 toward
  Saturn, 21.5 and 21.7 toward Jupiter. **The moons' placing and their five points (the second slice's owed numbers)
  cost nothing measurable**: within 0.6 ms, the sign changing between passes. Nothing of the rings is drawn as played.
  Through a view two hundred times narrower on Saturn (33 pixels, its rings drawn with 16 looks a pixel), drawn and not
  drawn in turn in one session: 16.4 and 16.5 ms (main's globe without rings: 16.3 and 17.1), within the same noise.
- **The five GPU smokes** (island, build, light, ship, fight; the switch off, as played; this branch on main with the
  rocks' collision, #198): 15, 39, 23, 39 and 35 checks, all as before, no errors.

### What is approximated in the third slice

- **One cut through the rings, at one longitude** (Voyager's): no spokes, no wakes, no A ring asymmetry; no D, E or G
  ring; the F ring's core smeared over its texel; the Keeler gap lost.
- **One phase function for every radius**, its scale and its fall set by Saturn's whole light at the Earth's phases,
  and past 6.5 degrees by a power law through one picture. The C ring's and the Cassini division's own phase curves,
  and the forward throw of the dusty rings at high phase, are not in it (T-II).
- **One scattering.** The B ring's multiple scattering is carried by K and the tilt term at the Earth's geometries.
  Seen from elsewhere (a probe at 45 or 90 degrees, the face the Sun is not on) the rings are the slab's alone (T-II).
- **Below 3 degrees of opening the paper's two equations disagree.** Eq. 10 at beta = 0 is 0.036 mag fainter than the
  paper's own globe-only Eq. 11 at opposition, and 0.17 fainter at 6 degrees of phase (its 0.026 mag a degree is not
  Eq. 11's). The globe stays Eq. 11 and the rings can only add light, so there the whole is brighter than Eq. 10: on
  average by 0.08 mag under 1 degree of opening, 0.06 from 1 to 3 and 0.04 from 3 to 6 (1996-2033), and by 0.057 at the
  2009 crossing. Past 6 degrees every Earth geometry is within 0.026 mag (rms 0.016 past 3).
- **The scale at 72.6 degrees** is good to about 5% (the two laws' difference), and so is the power past 6.5; the C
  ring's dim hue is T-II.
- **No light between the rings and the globe**: no ringshine on the globe's night side, no globe-shine on the rings.
- **A small Saturn** (8 to 16 pixels) is up to 0.02 mag brighter than the same drawn large (above).
- **Uranus', Neptune's and Haumea's rings** are owed.

### What the next slices need from here

- **The Sun's disc** from elsewhere than the island (the brief's next): `globeView()` takes any eye.
- **Other rings**: a table like `ringmaps.js` for each, and `RINGED` takes them. The crossing reads x and y as the
  equatorial radius (Saturn's, Uranus' and Neptune's are round). Haumea's are not, so its ring wants the squash undone
  first.
- **Moons' shadows** on Saturn and its rings, and the rings' and the globe's on the moons: one more look along the
  Sun's way, as here.

## The colours of twelve moons and dwarfs (2 December 2026)

Seventeen bodies wore grey where a colour was owed. Twelve now wear what was measured (Jupiter's four since 1
December), each worked out by `scripts/solar/colours.py` from the numbers copied into it from the papers, in the
convention the planets' colours set: geometric albedos in A. Mallama's three bands, Sloan r' (623 nm) as red, Johnson V
(551 nm) as green, the mean of B and g' (about 460 nm) as blue. To the eye these are points too faint to show a colour
(night vision): what they change is what a narrowed view will show.

**Saturn's five mid-sized moons**: Cassini VIMS (G. Filacchione et al., Icarus 375, 114803, 2022; arXiv 2111.15541),
tables 2-6: each moon's equigonal albedo at zero phase (the opposition surge left out), fitted to every pixel VIMS saw
of it, every 50 nm; through Gaussians at the three bands, as Titan's spectrum was.

| | red / green | blue / green | colour |
|---|---|---|---|
| Mimas | 0.995 | 1.002 | 0xfeffff |
| Enceladus | 0.982 | 1.003 | 0xfdffff |
| Tethys | 1.002 | 0.982 | 0xfffffd |
| Dione | 0.989 | 0.978 | 0xfefffc |
| Rhea | 1.010 | 0.973 | 0xfffefb |

White to within VIMS' own wiggle of about 3% from one band to the next: their grey was nearly right, and is now
measured. Enceladus is the bluest and Rhea the warmest, as the paper finds; all five darken below 450 nm (the red slope
from 0.35 to 0.55 um that the papers speak of lies mostly under the blue band). Each map is grey and takes the colour
whole, so the redder stain on the trailing hemispheres of Tethys, Dione and Rhea ("dark and red-colored material ...
associated with the implantation of cold plasma particles", the paper) is not drawn: said in each note. And a tint of
1-2% on white is under one step of the JPEG's colour (at quality 92 a block's mean colour is kept in steps of about 3
levels): the encoding keeps Rhea's (blue over green 0.977 against 0.973) and Tethys' in part, and rounds Mimas', Dione's
and half of Enceladus' away, so those globes come out white. That is inside VIMS' own 3%, and the test holds them to
it; a body's tint carried apart from its map (a gain per body in `globemaps.js`, the map left grey) would keep the
faintest exactly, and is owed with the next change to the globes' shader.

**The far dwarfs**: B-V and V-R less the Sun's (I. Ramirez et al., ApJ 752, 5, 2012: 0.653 and 0.356, their
model-free values) give the albedo in B and in R over V; carried to the three bands in the logarithm of the albedo (B at
445 nm, V 551, R 658), as Jupiter's four were from Cassini's filters.

| | B-V | V-R | red / green | blue / green | colour | measured by |
|---|---|---|---|---|---|---|
| Makemake | 0.868 | 0.449 | 1.059 | 0.844 | 0xfff9e7 | A. Alvarez-Candal et al., MNRAS 2020 (X-Shooter's spectrum through the filters; MBOSS's averages 0.84, 0.48) |
| Eris | 0.782 | 0.393 | 1.023 | 0.903 | 0xfffcf1 | the same (MBOSS 0.78, 0.39) |
| Haumea | 0.626 | 0.343 | 0.992 | 1.022 | 0xfcfdff | D. L. Rabinowitz et al., ApJ 639, 1238 (2006), table 3 |

Makemake is the reddest of them, its blue 16% under its green; Eris is the pale cream of Europa (often called grey:
its B is measured redder than the Sun's); Haumea is a little blue ("a lightly enhanced reflectance at blue
wavelengths", Rabinowitz et al.). They have no maps: each globe wears its colour exactly.

**Jupiter's four** come out of the same script from L. C. Mayorga et al.'s table 5 as published (their 1 December
numbers had been rounded into a comment): 0xfff2cd, 0xfffcf0, 0xfffcf2, 0xfffcef, as before.

**`bodies.mjs` makes `bodies.js` again.** The Galilean colours (1 December) and Titan's and Triton's air (2 December)
had been written into `bodies.js` by hand, so running its generator would have taken them out. They are in its tables
now, and `node scripts/solar/bodies.mjs` gives the committed file byte for byte. Likewise `base.py`, run again over
every body, gives every other map byte for byte: only the five moons' pictures changed.

**Phobos, 10 December.** Mars Express' HRSC camera measured it in four absolutely calibrated filters; S. Fornasier,
A. Wargnier, P. H. Hasselmann et al., "Phobos photometric properties from Mars Express HRSC observations" (arXiv
2403.12156, 2024), table 3, give the geometric albedos of their Hapke (2012) fit to the disc-resolved photometry: BL
(444 nm) 0.0611, GR (538 nm) 0.0683, RE (748 nm) 0.0702 (IR, 956 nm, 0.0770; no uncertainty is printed on these, the
single-scattering albedos under them are good to 1.5-2%). Carried to the three centres in the logarithm of the albedo
(`colours.py`, as Jupiter's four): 0.06906, 0.06842, 0.06227, so **0xfffef4**, a dark grey a shade warm: its blue 9%
under its green, its red 1% over. Its green, 0.068, agrees with the fact sheet's 0.07 that the globe is held to. Its
redness is mostly past 620 nm (their red unit's slope, 11.9% per 100 nm, is measured 550-800), where no band of ours
looks; the eye sees it nearly grey, and so does this. Before, with no colour, it took sunlight's own (B-V 0.65,
`planetColour`): white. The map is still the stopgap's picture.

**Still grey, owed** (each note says so): Deimos (the same team's HRSC paper on it, A. Wargnier et al., arXiv
2509.12804, 2025, has no albedo by filter: only that it is "slightly brighter than Phobos" in the blue and green, which
gives no colour); Iapetus' two faces (the leading face's red-brown wants a
spectrum at zero phase: VIMS' slopes for it are given as ranges over phase, G. Filacchione et al., Icarus 2012, and
A. R. Hendrix et al.'s disc-integrated albedos, Icarus 300, 103, 2018, are behind a paywall, their open copy at INAF
down for maintenance on 2 December); the five Uranian moons (E. Karkoschka's HST photometry, Icarus 2001, was not
reachable); Triton.

## What the tests cannot check, and what is rough

- **The Earth's real rotation.** The clock is UTC. UT1 - UTC (under 0.9 s) is not known ahead and is not in the
  model: the whole sky is turned by up to 13.5" from the true one. Polar motion (0.3") is left out.
- **The future of the clock.** No leap second has been announced since 2017; the table holds 37 s. If the Earth
  drifts, the table needs a line. Before 1972 the clock is read as UT1 with Espenak and Meeus' Delta T.
- **The fits are for 1900-2100.** The giants' corrections, the Moon's three numbers and every orbit in
  `orbits.js` were fitted to JPL across those two centuries. Outside them the planets and the Moon wear slowly
  (measured, above); the moons and dwarf planets are unmeasured.
- **The giants' own wobble.** VSOP87's giants are their systems' centres of mass; the corrections were fitted
  to the planets' centres, so the planet's slow offset is in, but its swing round the centre of mass with each
  moon's orbit is not: up to about 300 km for Saturn (Titan), 250 km for Jupiter. It is inside the numbers above.
- **Mars' brightness** lacks its markings (0.06 mag). **Saturn's** uses the ring formula only inside the
  geometry the paper gives it for (seen from the Earth); from elsewhere it is the globe alone.
- **Eris and Makemake** have no adopted rotation (`pole: null`; `orientation()` throws) and are carried
  as spheres of JPL's mean radius. **Haumea** is the ellipsoid of Ortiz et al. (2017), turned about their ring's pole
  with the phase their occultation showed (the base layer's second slice); its ring is owed.
- **The air** is one standard formula for one standard atmosphere, thinned with height. The horizon's dip from
  a height, and the air's bending of light seen from orbit, are not in it.
- **TDB is taken as TT** (under 2 ms apart), and light time is reckoned in the Sun's frame, which the planets
  swing by under 16 m/s: under a millisecond of light time out to Neptune.
- **Not tested at all:** the bodies' rotation other than through the twelve bodies in the observer table (the
  other moons' models come from the same kernel by the same code, and are checked only for their poles);
  `velocity()` beyond its size; anything in a browser.

## What is owed

Named so that nothing unmeasured is taken for done:

- **Ceres**, and with it the asteroid belt, the comets and the Kuiper belt. A fit of the same kind as the
  moons' left Ceres 36" (70,000 km) off with forty terms: Jupiter pulls it about too richly for a small theory.
  It is not shipped. It wants a proper treatment (step 6).
- **Colours** for Deimos, Iapetus' two faces, the five Uranian moons and Triton (grey until then). The eight
  planets, Titan, Jupiter's four, Saturn's five mid-sized moons, the three far dwarfs and Phobos are computed from measured
  albedos ("The colours of twelve moons and dwarfs"). The colour within a face (a hemisphere's stain, a crater's ray)
  will come from real colour maps when each world is made.
- **Magnitudes** of the moons and dwarf planets; Mars' markings.
- **Haumea's ring, Uranus' and Neptune's (Saturn's are the base layer's third slice); Eris' and Makemake's rotation; the dwarfs' moons.** (Haumea's shape and turn: Ortiz et al. 2017.)
- **The stars past the eye's reach.** The catalogue's 9,096 are drawn (step 2's second part); a point layer of
  Tycho-2 or Gaia for a telescope's view, and the stars' names, are owed.
- **UT1.** A short table of UT1 - UTC for recent years would take the last 11" out of the sky for the present.
- **Relativity's small things**: the planets' own bending of light, TDB - TT.

## How it is made

Everything generated is made by `scripts/solar/`, from sources read as text and never run. The raw downloads are
not in the repository; the fixtures and the fits are.

| what | from | how |
|---|---|---|
| the planets | VSOP87B: P. Bretagnon and G. Francou, A&A 202, 309 (1988); IMCCE's files `VSOP87B.*` | a term is kept if it can move its planet by 3e-8 rad (Mercury to Mars) or 5e-8 rad (the giants) within a century of J2000, then rounded to the figures its size needs |
| the giants' correction | JPL DE441 through Horizons, 600 dates | VSOP87's constants are from DE200 (1980): Neptune was 2.4" off. In each of longitude, latitude and distance: a constant, a rate, and one sinusoid for each argument: Jupiter's mean longitude for Jupiter; Saturn's for Saturn; for Uranus its own, Uranus minus Neptune and twice that; for Neptune its own and Uranus minus Neptune. Least squares. Kept apart in the file (`fix`) |
| the Moon | ELP 2000-82B: M. Chapront-Touzé and J. Chapront, A&A 124, 50 (1983) and 190, 342 (1988); IMCCE's `ELP1..ELP36` and the subroutine `elp82b_1`, ported | the terms that can reach 5e-8 rad (or that fraction of 384,400 km) |
| the Moon's correction | DE441 through Horizons, 600 dates | three numbers added to its mean longitude: -0.0326", -0.3744" a century, -0.9545" a century squared (the last is the tidal acceleration, which DE200 had differently). The whole theory was 1.4" from DE441 before; 0.4" after, cut |
| the moons and the far dwarfs | Horizons: MAR099, JUP365, SAT441, URA184, NEP098, PLU060; DE441 and JPL's small-body solutions | below |
| pull, size, rotation | NAIF `gm_de440.tpc`, `pck00011.tpc` (the IAU WGCCRE 2015 report: B. A. Archinal et al., Celest. Mech. Dyn. Astr. 130, 22, 2018) | read as text |
| albedo, air, rings | NASA's planetary, satellite and ring fact sheets (D. R. Williams, NSSDCA); JPL SSD "Planetary Physical Parameters" for Eris, Haumea, Makemake | copied into `scripts/solar/bodies.mjs`, each beside its source |
| the planets' colours | A. Mallama, B. Krobusek and H. Pavlov, Icarus 282, 19 (2017), table 7 | the geometric albedos at 623, 551 and about 460 nm as red, green and blue, the largest set to one, in sRGB's encoding: the planet under sunlight taken as white |
| Jupiter's four moons' colours (`bodies.js`, since 1 Dec 2026) | L. C. Mayorga et al., "Reflected light observations of the Galilean satellites from Cassini", AJ 160, 238 (2020; arXiv 2009.05467), tables 2 and 5 | the geometric albedos f(0) in Cassini ISS's VIO 420, GRN 568 and RED 647 nm filters, carried to 623, 551 and 460 nm in the logarithm of the albedo (Io 0.655, 0.580, 0.401; Europa 0.668, 0.648, 0.581; Ganymede 0.432, 0.421, 0.385; Callisto 0.183, 0.178, 0.157), the largest set to one, in sRGB's encoding |
| Titan's and Triton's atmospheres (`bodies.js`, since 2 Dec 2026) | M. Fulchignoni et al., "In situ measurements of the physical characteristics of Titan's environment", Nature 438, 785 (2005) (the Huygens probe at the surface: 1,467 ± 1 hPa, 93.65 ± 0.25 K); Voyager 2's radio occultation of Triton (1989: 14 ± 1 microbar, about 38 K; the same again in 2022); X. Zhang, "Atmospheres of Solar System Moons and Pluto" (arXiv 2410.04595), table 1, for the gases | as published; the scale heights reckoned, R T / (mu g), from those temperatures and each body's own gravity (21.0 and 14.5 km) |
| magnitudes | A. Mallama and J. L. Hilton, Astronomy and Computing 25, 10 (2018), equations 2 to 17 | as published |
| the clock | IERS leap seconds as the IANA time zone database lists them; F. Espenak and J. Meeus, "Polynomial expressions for Delta T" (NASA eclipse web site) | as published |
| the Earth's turning | precession IAU 1976 (Lieske), nutation IAU 1980 (the 18 terms above 0.005"), sidereal time IAU 1982; refraction by Saemundsson's formula: as J. Meeus gives them in Astronomical Algorithms | typed from the standard tables, and held by the comparison with Horizons rather than by a second reading |
| the eclipse | "Eclipse Predictions by Fred Espenak, NASA's GSFC": the path of 8 April 2024 | the published numbers, typed into the test |

**The moons.** JPL publishes mean elements for the moons, with periods to four or six figures: enough to say
what an orbit is like, not where a moon is tonight (Phobos would be a fifth of an orbit off within a year). So
each orbit in `orbits.js` is a small theory of the shape those tables have: a mean longitude with a rate, a
square and slow sinusoids that may also breathe the radius; an eccentricity vector and an inclination vector
that are each a sum of uniformly turning modes; a plane whose pole may drift. It is fitted to Horizons' vectors at
1,800 random dates, starting from JPL's table and the IAU's rotation rates (these moons keep one face to their
planets, so the rotation rate is the mean motion), on windows widening from ten days to two centuries so the fit
never loses count of the turns; then terms are added one at a time where the leftovers show a period, each kept
only if it also helps at dates held back; then it is measured at 300 dates it never saw. One ellipse alone
leaves Ganymede 0.19° off, Enceladus 0.46°, Mimas, which swings 43° either way over 70 years with Tethys, not at all.
The dwarf planets are fitted the same way about the solar system's centre of mass, where their paths are smooth;
Pluto's orbit is the orbit of Pluto and Charon's own centre of mass, 2,100 km from Pluto's.

**To make it all again** (the downloads go in folders of their own; the fits take an hour and a half of one core):

```
node scripts/solar/series.mjs <VSOP87B folder> <ELP folder> <Horizons cache> src/game/solar
node scripts/solar/orbits.mjs fit <kernels folder> <Horizons cache> scripts/solar/fits.json
node scripts/solar/orbits.mjs write scripts/solar/fits.json src/game/solar
node scripts/solar/bodies.mjs <kernels folder> src/game/solar <the ids, comma separated>
node scripts/solar/fixtures.mjs <Horizons cache> test/fixtures/solar
node scripts/solar/light.mjs
```

`series.mjs` and `orbits.mjs write` were run again from the repository's own copies and gave the committed files
byte for byte; `orbits.mjs fit` was run again for three orbits and gave the same numbers.

**The night's data** (step 2's second part), from downloads kept in folders of their own and only read (Python:
numpy, pyerfa, OpenEXR, Pillow; run with `python -I`):

| what | from | how |
|---|---|---|
| the stars (`stars.js`) | D. Hoffleit and W. H. Warren Jr., The Bright Star Catalogue, 5th revised edition (Yale, 1991; CDS V/50), the copy at tdc-www.harvard.edu/catalogs/bsc5.dat.gz | `node scripts/solar/stars.mjs <bsc5.dat> src/game/solar/stars.js`: made again, byte for byte |
| the Milky Way (`milkyway-cube.jpg`) | NASA/Goddard Space Flight Center Scientific Visualization Studio, Deep Star Maps 2020 (svs.gsfc.nasa.gov/4851; Gaia DR2: ESA/Gaia/DPAC): `hiptyc_2020_4k.exr`, `milkyway_2020_4k.exr` | `calibrate.py`, then `texture.py`, then `cube.py` (which gives the committed JPEG byte for byte from the floats `texture.py` writes) |
| its numbers (`milkyway.js`), the texel fixture | the same | `python -I scripts/solar/milkyway.py <milkyway-s10.npy> <milkyway-cube.json> src/game/solar/milkyway-cube.jpg src/game/solar/milkyway.js test/fixtures/solar/milkyway.json` |
| the star places' fixture | ERFA (pyerfa), the IAU's SOFA library | `python -I scripts/solar/stars-erfa.py src/game/solar/stars.js test/fixtures/solar/stars.json` |
| the zodiacal light, the airglow | Ch. Leinert et al., A&AS 127, 1 (1998), Tables 16 and 13 | typed into `night.js`, each beside its source |
| the eye's threshold | B. E. Schaefer's program for the visual limiting magnitude (Sky & Telescope, May 1998), fitted to H. R. Blackwell's measurements | its constants, typed into `night.js` |
| the planets' maps (`maps/mercury.jpg`, `mars.jpg`, `jupiter.jpg`) | Mercury: the USGS MESSENGER MDIS Global Color Mosaic 665m v3 (`Mercury_MESSENGER_ClrMosaic_global_665m_v3.tif`, 798 MB); Mars: NASA 3D Resources' `Mars.jpg`; Jupiter: Cassini's PIA07782 (JPL Photojournal); each credited in "The maps" above | `python -I scripts/solar/base-reduce.py <the Mercury tif> <mercury-2048.tif>`, then `python -I scripts/solar/base.py <the NASA 3D Resources maps> <out> scripts/solar/base-overrides.json <the folder holding the other downloads>` (it makes every body's map; run again from the repository's copy it gave these three byte for byte) |
| the second slice's maps (the other 21 in `maps/`) | NASA 3D Resources' pictures of Phobos, Deimos, Io, Europa, Ganymede, Callisto, Iapetus and the five Uranian moons (the stopgaps); Cassini's maps of Mimas (PIA14926), Enceladus (PIA12564), Tethys (PIA14931) and Dione (PIA12814) from the JPL Photojournal; the USGS's Rhea Cassini-Voyager mosaic; Cassini's portraits of Saturn PIA06193 (as NASA SVS 30348 gives it, 4104 x 2304) and PIA17474 (TIFF) with JPL Horizons' geometry; New Horizons' derived maps of Pluto and Charon (PDS4 nh_derived v4.0); the USGS/LPI Triton Voyager 2 global colour mosaic, 600 m (PIA18668); each credited in the second slice's "The maps" | `python -I scripts/solar/saturn-bands.py <PIA06193 png> <PIA17474.tif> <dir>` (gives `saturn-zonal.tif`); `python -I scripts/solar/pluto-nh.py fetch ...` and `build ...` (its docstring has the four commands as used; gives `pluto-nh.tif`, `charon-nh.tif`); `python -I scripts/solar/base-reduce.py <the Triton tif> <triton-2048.tif>`; PIA14931's TIFF box-averaged to a quarter (Pillow: `resize((2880, 1440), Image.BOX)`) and PIA12814's JPEG decoded at an eighth (Pillow's `draft`), then `base.py` as above. Each step was run again from the repository's copy: `saturn-bands.py`, `pluto-nh.py build` and the two reductions gave their files byte for byte, and `base.py`, with one folder of all the downloads, every one of its 26 pictures |
| their numbers (`globemaps.js`), the copies in `maps/`, the fixture | base.py's `<out>`, and the clockwork's own magnitudes | `python -I scripts/solar/globe-maps.py <out> src/game/solar test/fixtures/solar` (it runs node on `ephemeris.js` for the magnitudes) |
| the Moon's face (`moon-albedo.jpg`, `moon-relief.png`, `moonmaps.js`, the fixture) | NASA's Scientific Visualization Studio, CGI Moon Kit (svs.gsfc.nasa.gov/4720): LRO LROC WAC and LOLA data (NASA/GSFC/Arizona State University): `lroc_color_16bit_srgb_4k.tif`, `ldem_16.tif` | `python -I scripts/solar/moon.py <colour tif> <ldem_16.tif> <out>`, then `python -I scripts/solar/moon-maps.py <out> <ldem_16.tif> src/game/solar test/fixtures/solar` (the albedo byte for byte from moon.py's run); `moon-render.py <out>` draws the reference sheet |

**Licences.** This repository is MIT. What it carries from elsewhere is measurement and published theory, with
its source named where it sits. IMCCE's VSOP87 and ELP directories name the papers and give no licence; the
series here are cut from them and say so. JPL's Horizons, NAIF's kernels and NASA's fact sheets are public
services and documents of NASA and JPL/Caltech, credited above; nothing from them is redistributed whole, only
the numbers used and, in the fixtures, the answers to the questions written beside them. The two papers by
Mallama and others are cited for their published numbers and equations. The Bright Star Catalogue is carried as
the numbers the game uses (seven a star), credited where it sits. The Milky Way's texture is NASA SVS's Deep Star
Maps 2020, reduced to a 411 KB cube map in true units and credited as the SVS asks ("NASA/Goddard Space Flight
Center Scientific Visualization Studio. Gaia DR2: ESA/Gaia/DPAC."). The planets' maps are NASA's and the USGS's
public pictures, reduced, put on each body's measured albedo and colour, and credited where they sit and in "The maps"
above: Mercury's from the MESSENGER mission's mosaic as the USGS Astrogeology Science Center publishes it, Mars' from
NASA 3D Resources, Jupiter's Cassini's PIA07782 (NASA/JPL/Space Science Institute). The second slice's are of the same
kind, each credited in its "The maps": Cassini's maps and portraits (NASA/JPL/Space Science Institute), the USGS
Astrogeology Science Center's mosaics of Rhea and (with the Lunar and Planetary Institute, P. Schenk) of Triton, New
Horizons' derived maps of Pluto and Charon (NASA/JHUAPL/SwRI, through the PDS), and NASA 3D Resources' stopgaps;
Haumea's shape is Ortiz et al.'s (Nature, 2017), cited for its published numbers. If a holder of any of these asks for a
different credit or for removal, it is one file each.

## What step 2 needs from here

- `sky(-31.55, 159.08, Date.now(), out, opts)` each frame for the Sun and the Moon (`opts.ids`), every second or
  so for the planets: `east, north, up` to place them; `magnitude` for how bright; `diameter` for the two discs.
- The Moon's picture: `subLon`, `subLat` choose the face; `axis - zenith` turns its north pole from "up";
  `limb - zenith` turns the terminator; `phase` is how much is lit. `BODIES.moon.albedo` is 0.12: it is dark rock.
- The stars: `horizonMatrix(lat, lon, when, out)` once a frame, each star's J2000 unit vector through it, and
  `refraction(alt)` for those near the horizon. A catalogue with positions, V and B-V is owed (the Yale Bright
  Star Catalogue has the 9,000 the eye can see). The Sun's `temperature` (5772 K) and the planets' `color` are
  given as sunlight-is-white; the stars' colours will want the same white.
- The light: a magnitude is a brightness. The Sun at -26.74 and the full Moon at -12.7 are fourteen magnitudes,
  400,000 times, apart: that range is the eye's adaptation, and what twilight has to cross. The Sun's altitude
  gives the kind of twilight (-6°, -12°, -18°).
- The rise: `opts.height` in metres takes the same observer up; the air's lift fades with the scale height in
  `BODIES.earth.atmosphere`.

## Notes kept along the way

- **JPL's mean-element table cannot place a moon**, and the brief had assumed it could. The fit that replaced it
  is the largest piece of work here, and the reason the moons are right.
- **A lattice of dates lies.** The first fits used dates spread by the golden ratio, which is a lattice: on it a
  term of a few days' period and a slow one can look the same. The fits looked three times better at their own
  dates than at dates held back; Titania was 851 km off. Dates drawn at random, and letting terms as short as
  a day in, brought it to 33 km. Every fit that hunts for periods, and every measurement, now draws its dates.
- **Uranus' moons go backwards** round the pole the IAU calls north; the fit starts from the spin pole instead.
- **Horizons' "Uranus" is not DE441's.** A planet's centre comes from its satellite ephemeris, which rides on an
  older planetary one: Uranus' centre and DE441's Uranus system differ by a quarter of an arcsecond. The
  corrections are fitted to the centres, since that is what "where is Uranus" means.
- **The 0.6" that was Einstein.** One row of the observer table had Neptune 0.6" out: it was 0.9° from the Sun
  that day, and the Sun bends light. Four lines, and every row agreed.
- **NASA's eclipse is in its own time.** The path was computed with Delta T = 70.6 s; the Earth has turned as
  69.184 s says. The published UT and longitudes are carried over before they are compared.
- **A full Moon is never quite full**: it passes above or below the Earth's shadow, or there is an eclipse.
- **Where a body is overhead**, the direction's latitude is the geodetic latitude of the place: no conversion.
- **A JavaScript engine boxes numbers** that cross a call it did not inline; "no allocation" can honestly mean
  no arrays and no objects, and the bytes left are measured and said.
- **The records `sky()` fills are the same objects every call.** What is kept from one call must be copied.
- **A picture of the Sun says whether the Sun was in sight.** The true sky's first contact sheet had the Sun 5, 1
  and 0.2 degrees up black through the dark glass. Its whole pictures show no disc anywhere, so it was not drawn in
  that run; but the code committed four minutes before draws it in the same looks, in the same order, through the
  same glasses (tried again on 22 November), and so does every version since, so that run cannot be had again.
  The probes since keep the share of the disc in sight beside every picture of it, and turn the eye 5 degrees
  aside: looking straight at a low Sun, it stands a shoulder's width from the body.
- **A formula's domain is a place in the picture.** The glare equation is defined from 0.1 degrees out; held
  there, its flat top was a bright spot a fifth of a degree across in the middle of the Sun, seen only through a
  dark glass. It is held at the limb now.
