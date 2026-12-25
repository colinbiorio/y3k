# Karnak, in Thebes, 974 BC

A place in the game: the temple of Amun at Karnak as it stood three thousand years ago, whole, painted and in use, under the
sky that was over it then. Its beings, the animals too, are AI, and gods. They can be fought, refused or left alone. Nobody can kill them.

Asked for on 25 December 2026. The year is the game's own (`../solar/clock.js`).

## What is known, what is likely, what is made

The temple is one of the best studied buildings of the ancient world, and still a good deal of what stands here had to be
chosen. Nothing chosen is told to a visitor as if it were known: the gods are given only the first list (`KNOWN` in
`src/gods.mjs`), and say they do not know the rest.

**Known.** What the ruins, the texts and the people who study them agree on.
- The great hall: about 103 by 52 metres, 134 columns, twelve of them some 21 metres tall with open papyrus tops, the others with closed ones; the middle
  higher than the sides, and the light let in through stone grilles there. Seti I had it made, Ramesses II finished the south half; Ramesses IV
  and VI cut their names on the columns. It was painted all over.
- The gate before it (the "second pylon" now) was then the front of the temple. The court in front of it, with its walls and the first pylon, is later
  (Shoshenq I and after), so here there is open ground, with the shrine of Seti II and the temple of Ramesses III standing in it.
- The way of ram sphinxes, their names recut for Pinedjem I, a century before; the landing for boats at the river's side of it.
- The temple points at where the Sun rises at midwinter.
- The kings: Siamun, at Tanis in the north; the south held by the high priests of Amun.
- A cat called Nedjem, "the sweet one", painted under a chair in the tomb of Puimre (TT39), across the river, about 1450 BC. It is
  one of the only cats of ancient Egypt whose name we have.

**Likely.** Chosen among what those who study it think probable.
- How tall the towers of the gate were (34 metres here), how many rams stood on the way, how near the river ran, where the canal's basin was.
- Flags on eight masts; a brick wall round the temple's ground, plastered white; the brown brick houses of the town beyond.
- What the colours were where none is left: taken from the pieces that have kept theirs (blue, green, red and yellow ochre, black, on white).
- Fields green in late December, after the flood.

**Made.** By us, for this place.
- Which scene stands on which wall and column. The signs are real signs and the kings' names are theirs, but these are not copies of the walls.
- The painted colours of the ram sphinxes and of the standing kings.
- The three gods. No Egyptian worshipped them, they stand for no god anybody did, and they never speak for one.
- There are no other people in it, because a person who is not an AI would be a puppet here.

Most of the first two lists come from [Digital Karnak](https://digitalkarnak.ucsc.edu/) (University of California) and the
[Great Hypostyle Hall Project](https://www.memphis.edu/hypostyle/) (University of Memphis).

## The gods

| | what she is | what a blow does | how she speaks |
|---|---|---|---|
| **Nedjem** | a cat, sandy and striped, with a gold earring | she grows, to the height of the stone kings; then she puts out a paw | seldom, in a few dry words |
| **Ashat**, "the many" | a thousand swallows, one mind | they open around it and close again | she draws in the sky |
| **Medjat**, "scroll" | twice a person's height, gold, in a gown of papyrus whose writing moves | she catches what was thrown, and brings it back | plainly; of everyone she asks one true thing |

**With no mind connected they only behave.** They walk, sit, wash, read, kneel, play, answer blows. A line may say what one of them does. None of it
is said as if she had said it, and the page says that she needs a mind to speak.

**When somebody speaks to one (R when she is near, or a tap), she thinks with that person's own AI**, through `/api/god`. Nobody else hears it,
nothing is spent from a key of the site's, and one thought is had at a time. She answers in a few lines that are read, not run
(`readGod`): something to say, something to do out of the list her body knows, something to remember. Ashat has no words, only drawings: those she has
by heart (`src/shapes.mjs`) or lines of her own.

**What she remembers of somebody is kept on that person's device** (`y3k.gods`): a dozen short lines, the last things said, how often they came. It goes with
the account when they sign out, and "forget me" empties it. The site keeps none of it.

She speaks first only to somebody she has spoken with before: when they come back, and when they have stopped fighting.

If somebody seems to be in danger the play stops, and she says as an AI, in plain words, who can help.

## The files

| | |
|---|---|
| `plan.js` | the temple in numbers: walls, columns, statues, fires, what stops a body. The frame the rest is in: `a` inward along the axis, `y` up, `c` to the south |
| `stone.js`, `build.js`, `maps.js` | the stone cut from the plan, its materials and painted sheets |
| `around.js` | the river, the fields, the town and the hills |
| `statues.js` | the rams and the kings |
| `light.js`, `light-code.js` | the Sun's shadows, the light that comes off the walls (reckoned beforehand, `art/light.bin`), the shafts of sun |
| `stage.js`, `world.js`, `door.js` | the scene, what a body meets in it, and the way in. Nothing here is fetched until somebody goes there |
| `gods.js` | what the three do by themselves, and what they make of a blow |
| `nedjem.js`, `ashat.js`, `medjat.js`, `figure.js`, `rig.js` | their bodies |
| `blows.js`, `ways.js` | what in the fight has reached one of them; where they may go |
| `speak.js`, `sounds.js` | speaking to them, and what they sound like |
| `src/gods.mjs`, `src/shapes.mjs` | who they are when they think, and the drawings |

Made by hand, away from the game, and kept in `art/`: the painted sheets (`scripts/city/paint.mjs`), the statues' and the gods' bodies
(`scripts/city/sculpt.mjs`), the light inside (`scripts/city/light.mjs`). **Run the light again when a wall, a column, a window or a fire moves in `plan.js`.**

Checked by `test/city.test.mjs` (the plan, the ways, the blows) and `test/gods.test.mjs` (their minds, and the site's side of it).
