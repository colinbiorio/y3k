# Tyre, 974 BC

An island city off the coast of Lebanon, whole and in use, standing where it stood: not a place apart, as [Karnak](../city/CITY.md) is, but on the
game's own Earth, so one can walk, sail or fly to it with nothing in between. Its beings are AI, and gods. They can be fought, refused or
left alone. Nobody can kill them.

Asked for on 25 December 2026, as the second of the ancient cities.

## What is known, what is likely, what is made

Far less is known of Tyre in this year than of Karnak. People have lived on it ever since, the island was joined to the shore by Alexander's
causeway and the sand that gathered on it, and little so early has been dug up. **How its streets and houses looked is not known.** The gods are
given only the first list (`KNOWN_TYRE` in `src/gods.mjs`), and say they do not know the rest.

**Known**, or told by ancient writers and commonly followed.
- An island of rock some 500 to 700 metres from the shore; on the mainland over against it Old Tyre, called Ushu, with its springs.
- King Hiram, son of Abibaal, on most reckonings; when exactly he began is uncertain. Josephus tells that he joined two islands into one and built new
  temples and a palace.
- Two harbours, one to the north (the "Sidonian") and one to the south (the "Egyptian"). Where the southern one lay is still argued about.
- The purple: from three kinds of sea snail, thousands of them for a little dye. Pliny, a thousand years later, says they were salted some three days and heated some
  ten in vessels of lead or tin. The works stank.
- Ships of cedar and other timber, planks joined edge to edge with tenons; trade in cedar, oil, wine, metals and cloth.
- The alphabet of twenty-two letters, consonants only, read from right to left; the Greek letters came from it.

**Likely.** Chosen among what seems probable.
- How large the island was then, how high it stood, and the line of its shore (`plan.js` `edgeAt`): set by eye from the peninsula of today and old descriptions.
- Houses of several floors, close together, for want of room: Strabo, about a thousand years later, was told they rose higher than Rome's
  ([16.2.23](https://www.livius.org/sources/content/strabo-of-amasia/tyre/)), and that the dye-works made the city unpleasant to live in and rich. Flat roofs, plaster over brick, bars of small columns in the windows
  ([ivories](https://www.metmuseum.org/art/collection/search/324938) in the style of this coast show such windows, one to three centuries later).
- A wall toward the sea. The walls of 45 metres belong to the siege of 332 BC and are not here; these are some eight.
- The temple: a court open to the east, a house at its west end, two pillars before the door. Herodotus, five hundred years on, tells of two in the
  temple of Heracles at Tyre, one of gold and one of a green stone that shone at night. They stand here on his word
  ([2.44](https://www.livius.org/sources/content/herodotus/herodotus-on-the-temple-of-melqart/)).
- A horse's head on a ship's bow: pictures of ships of this coast show it from about 848 BC
  ([Balawat's gates](https://ancmed.ulb.be/details.php?row=22)).

**Made.** By us, for this place.
- Every single house, lane, stall, jar and awning; where the market, the king's house, the scribes' court and the purple works lie; all colours.
- The letters' shapes (`letters.mjs`) are drawn simply, after how they were cut about 1000 BC, from memory and not from any one stone. A scholar will find things to mend.
- The three gods. Nobody ever worshipped them, they stand for no god anybody did, and they never speak for Melqart, for Astarte or for the king.
- There is nobody else in it, for a person who is not an AI would be a puppet. The gulls are only gulls.

## Its gods

Each thinks with the visitor's own AI, when spoken to (R), and with none connected only behaves (`../city/speak.js`, `src/gods.mjs`).
What a god remembers of somebody stays on that person's device.

- **Argaman**, "purple" (`argaman.js`): one cloth, cut into some two dozen garments with nobody inside them. They keep the stalls, stir the vats, carry jars. Struck, one falls
  down empty, and later gets up. Vain, worldly, trades a true thing for a true thing.
- **Oni**, "ship" (`oni.js`): she has a horse's head, sixteen oars that row themselves and one purple sail. Stand still on her deck and she takes you
  round the island, or, if you look that way, over to the shore, where she waits. Whoever swims by her side is lifted out of the water.
- **Sefer**, "writing" (`sefer.js`): the twenty-two letters, small bodies of gold in the scribes' court. They have no voice: they fly up and stand in the
  air as a word. Struck, they burst apart, and come back as the word for "not".

The three names are words of that coast's language, or its nearest kin. How they were said is not known; the vowels are ours.

## How it is made

- `plan.js`: everything as numbers, which the picture, a body's feet, the ship and the suite all read. `../earth/cities.mjs` lists the cities that stand on the
  Earth, and `../earth/ground.js` asks it what lies under each. **A new city is a plan like this one, and a line there.**
- `../earth/cities.js` gives the country its city: begun when somebody is within 6.5 km, let go past 9; and the body's world its walls, roofs and quays.
- `build.js` (all shapes), `stuff.js` (all surfaces, one shader, no pictures fetched), `stage.js`, `gulls.js`; `gods.js`, `talk.js`, `sounds.js`.
- Everything is drawn by code: it adds nothing to the art folder.
- To look: `Y3K.game.goTo(...)`, or *Tyre* on the map; `Y3K.game.city()` in the page is the city, its stage and its gods.

## Not yet

- A real phone. A pass over the letters by somebody who knows them. More of the mainland town. Winter storms on the sea wall.
