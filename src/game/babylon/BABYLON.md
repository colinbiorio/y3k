# Babylon, 974 BC

A great city of mud brick on the Euphrates, whole and in use, where it stood, on the game's own Earth. Three beings live in it who are AI, and gods. They can be
fought, refused or left alone. Nobody can kill them. Asked for on 25 December 2026, as the third of the ancient cities.

## What is known, what is likely, what is made

Most of what is dug up at Babylon is four hundred years younger than this: the levels of earlier times lie mostly under the ground water. The gods are given only
the first list (`KNOWN_BABYLON` in `src/gods.mjs`).

**Known**, or told by ancient writing and commonly followed.
- The king is Nabu-mukin-apli (about 978 to 943 BC). The years are lean. A chronicle of his time
  ([the Religious Chronicle, ABC 17](https://www.livius.org/sources/content/mesopotamian-chronicles-content/abc-17-religious-chronicle/)) says that in later
  years of his Aramaeans were hostile and the new year's feast was not held, and writes down wild animals seen in the city, a lion among them that nobody had seen come in.
- The city lay on both sides of the river. A text naming its quarters, gates and temples (Tintir) is older than this year; eight gates, two walls.
- Building was in sun-dried brick, burnt brick and bitumen where water comes. Streets in the quarter dug by Koldewey (the Merkes) keep one line through many centuries, some
  sixteen degrees west of north, and houses there stand round courts.
- Stars were listed three for each month. The figures here are named from such lists and from MUL.APIN.

**Likely.**
- A tower of steps, Etemenanki. That it stood by this year is argued, not proved; the size of an older one is not known. Ours is smaller than Nebuchadnezzar's.
- Palms, canals and fields inside the walls; reed boats, and round ones of hide and bitumen (shown on reliefs some centuries later).

**Made by us.**
- Where each house stands, its court, its door; the line of the canals; the plaster; the landings; how high the banks are.
- That someone watched the sky from the tower. Regular diaries of the sky are kept from about two centuries later.
- The three gods. Their names are plain words of the language, *watch*, *mud brick* and *beasts*, and not gods that anybody worshipped. They never speak for Marduk or
  Ishtar, whose temples stand here, nor for the king.

**Not here, on purpose.** The blue gate of Ishtar, the paved way with its lions, the great palaces, a bridge, and hanging gardens (if there ever were any here): all of these are Nebuchadnezzar's,
nearly four hundred years on, or told of him.

## How it is made

`plan.js` has the ground, river, canals, walls and great places as numbers; `town.js` everything that has walls, and the ways between; both can be read without a
picture, so `test/babylon.test.mjs` walks them. `u` runs along the city's own east and `v` its south; `xz(u, v)` turns them into metres from the tower. `stuff.js` is what
things are made of, `build.js` and `stage.js` draw, `things.js`, `scrub.js`, `herds.js` and `beasts.js` fill it. `gods.js` answers to the same calls as the other cities'.
Everything is drawn by code.
