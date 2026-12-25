# the game — the world, opened

*The working memory of the open world: what Colin asked for, in his words;
what was decided; where it stands; what is next; what was learned on the way.
He asked for this file on 13 November 2026: "always keeping note of the
original asks, progress, and any notes you have along the way in order to keep
a strong working memory". It changes with the code. With ten minutes, read
"Where it stands" and "What is next".*

## The ask

Colin, 13 November 2026, whole:

> ok so my vision for today is actually working on the world -- i want to turn this into a full-fledged open-world video game inspired by Star Wars Jedi Fallen Order / Outlaws. So you can keep or reimagine any of what we already have, but everything should be updated or completely redesigned to reach an ultra-high quality open-world game. Don't directly copy any stars wars features, but the key features should be: you can traverse the entire planet of Earth, there should be at least 5 different types of spaceships of varying size and design, with ability to traverse the entire solar system, just our solar system for now, as accurately modeled to reality as possible. Also create 5 different types of buildings that can be constructed of alternating design and size which can be entered and explored, inside furnished minimally. There should be 5 different types of customizable characters -- 5 is our magic number for now. One character type should be humanoid, one should be robotic, one should be mantis/insectoid, one should be octopus/alienoid, and the 5th can be your choosing, but all should have 5 different types of customization, with 5 subset levels -- for example, for the human -- 5 hair types, 5 body types, 5 clothing types, and two others with 5 options. For movement and weaponry, i don't want you to directly copy Star Wars, but it should be inspired -- for example, there should be some type of 'force'. Note on game controls -- should be options for both controller and keyboard/mouse, with a dedicated 'controls' menu option from inside 'world' tab. Optimize for web, but also offer a download option if preferable. I should optimally be able to run this smoothly on my mac. (but don't let that constrain you). on weaponry -- don't steal the lightsaber, but i do like plasma weapons -- make up 5 different plasma weapons of your choice. every theme and style of this game should be a mix between ancient/natural, current, and futuristic. movement -- characters should be able to fly, but only in 'creative' mode, in 'survival' , there should just be tap to jump or hold to jump higher -- allowing the character to defy gravity by 2x, but still be affected. there should be omnidirectional dash options. in space, allow a light speed fast travel option and simulate the actual speed of light to travel the distance required. lightspeed travel should make freeze all motion of the universe and add an ethereal glow to the screen with minimal prismatic light refraction. Everything to be created should be rendered with a combination of Higgsfield plugin and whatever 3d rendering system works best for you -- whatever is going to give us the best results. prioritize high quality, smooth graphics with the least pixelation. i connected the Higgsfield plugin to my claude code desktop app, but i'm not sure if you have access -- so first, check that you have a way to connect to Higgsfield, and before you get started, ask any questions you might have and i'll be more than happy to clarify

### What he answered, the same day

Four things were asked of him before anything was built. His answers:

1. **Higgsfield and money.**
   > i ask that you don't spend any real money [...] the goal should be to figure out how that works and take advantage. don't spend real money.
2. **Light speed.**
   > we want realism, so for now, if a player is traveling far, they'll have to actually wait the time it takes for light to travel. they can log off, they can play in a 'creative mode' sandbox, while waiting, and the timer should continue in real time, synced with global clocks, but no skipping. If they want, they can turn around or reroute to another destination, but all timing still applies.
3. **Earth.**
   > real continents, mountains and coasts from Nasa data, with the ground drawn in whatever style feels right.
4. **The look.**
   > stylized realism is a good way to put it. remember, ancient, current, and futuristic all at ones. For example, assume a generally clean Earth -- not the industrial one with cities and roads -- the only structures that should be present on Earth for now are like pyramids and shi, stuff that was there thousands of years ago.

### Two updates that set the order

> Also, yes, this is a huge game -- just get started where it feels right, and we'll work in increments. You don't have to get it all done in one shot, but do your best to get a working product first, always keeping note of the original asks, progress, and any notes you have along the way in order to keep a strong working memory

> one update to make the current goal a bit lighter -- instead of generating a whole solar system, let's just start with an endless void -- think assassin's creed, but with 1 inch of still water -- we'll save the traversable physical universe for later, as that's a larger task

### The round of 17 November

He came back to the brief above ("the world is looking really cool so far! can
we work on the next parts of the prompt?") and set this round's order:

> for this round, let's prioritize getting a plasma weapon generated with several ways to attack with it, getting a bot enemy that we can spawn in at varying difficulty, and a third feature -- wall run, as well as generating just a small environment, the first of our map -- let's pick a random small island on earth, generate the entire environment for it, and then we'll expand from there later (because eventually we are planning to have an entire solar system lol) -- but yeah, for now, just the general shape and size and expected fauna of a small island of your choice -- then add this island under the world settings as a new tap called 'map

> ignore anything about higgsfield, unless you want to use the 10 credits left on my free plan, but don't charge my card anything

So the buildings wait (the workshop is designed, not built) while the round
goes: the first weapon and the bots (done, below), wall running, then the
island, Lord Howe Island, under a **map** tab.

So the first working product is the void: an endless still water to stand in,
and a body that moves the way he asked. Everything else arrives in it, one
stage at a time, each stage playable when it lands. The planet and the solar
system come last.

## What was decided

Said to Colin before starting, and standing until he says otherwise.

- **The world's lines stay** ([`WORLD.md`](WORLD.md): "No kill button. Ever.").
  Nothing a player does can harm a presence's people. The plasma weapons and
  the binding act on machines, hazards and the land.
- **The societies stay reachable** until they have a home in the new world.
  The world tab opens on the void; one button goes to the societies, one comes
  back, and the tab remembers which was last.
- **The force is the binding.** It comes from Colin's own theory, love as what
  binds: it pulls, holds, joins and lets go. The name and the thing are ours.
- **The fifth kind of body is the orb's kin**, a body of light. The five:
  human, robotic, mantis, octopus, light.
- **A person's presence travels with them**, as their companion.
- **Alone and on the web first.** Sharing the world, and a download, later.
- **Nothing has pixels that can be a function.** The sky, the water, its rings
  and the five bodies are arithmetic: as sharp as the screen. (Since 17 Nov the
  human has been partly a mesh, and since 25 Dec wholly: MakeHuman's base,
  released CC0, kept as numbers in `src/game/figures/flesh.js`; still no picture.) The only files
  fetched are six small grey tiles that give a surface its weave or its
  grain, and five cards in the body sheet. ("prioritize high quality, smooth
  graphics with the least pixelation".)
- **A life and the game are one world** (24 December 2026): the places a life has lived in are places of the game's map.
- **The void keeps its own measure of how fine it is drawn** (Colin, 15 Nov:
  "is the pixelation necessary?" It was not). It had taken the room's tier,
  which begins in the middle and only steps down. Now it is the screen's own
  pixels, two a point at the most, edges always smoothed; it turns itself down
  only when trying fewer pixels makes its frames clearly shorter, and gives
  them back when it does not (`src/game/fine.js`).
- **Light speed is real time.** A trip will be a record of two clock times,
  not a countdown that runs while the page is open. Logging off does not stop
  it and nothing skips it.
- **Small on disk.** What is generated is kept few and small.

## The asks, one by one

| asked | where it stands |
|---|---|
| "traverse the entire planet of Earth" | stage 7. Its first place is on the map now: Lord Howe Island (17 Nov), from elevation data. |
| "at least 5 different types of spaceships of varying size and design" | stage 4, **done** (17-18 November): the skiff, the dart, the dhow, the ark and the carrier, called down from the bar's **ships** list, boarded with R, flown in the void and over the island. |
| "the entire solar system ... as accurately modeled to reality as possible" | stage 7. |
| "5 different types of buildings that can be constructed ... entered and explored, inside furnished minimally" | stage 3, **done** (17 November): the shelter, the house, the workshop, the tower and the hall, built from the bar's list (or the key), entered and explored, furnished; the house's loft reached by its ladder, the workshop's wall of glass sliding open as you come, the tower's stair climbed round its wall to a glass dome, the hall's terraces climbed to its door, with a hangar under them. |
| "5 different types of customizable characters ... 5 different types of customization, with 5 subset levels" | **done** (stage 2). Human, robot, mantis, octopus, light: five choices each, five options a choice, chosen in the **body** sheet. |
| "some type of 'force'" | **begun** (stage 5, 18 November): **the binding**, a power of its own: it pulls a bot to you, holds it, lets it go where you look, and joins it to another it is thrown at. The ring is held by it too. |
| "options for both controller and keyboard/mouse, with a dedicated 'controls' menu option from inside 'world' tab" | **done.** Every action has two keys and a controller button, and each can be changed. A phone gets a thumb stick and buttons. |
| "Optimize for web, but also offer a download option" | the web: so far, yes (measured below). A download: stage 6; the desktop window in `desktop/` already exists. |
| "run this smoothly on my mac" | **measured** on an M2 MacBook Air: 16.7 ms a frame. |
| "make up 5 different plasma weapons" | **done: all five** (17-18 Nov): **the ring**, five ways to use it (cast, charged cast, whirl, slam, guard and parry); **the bow**, four (loose, drawn through three, a volley, drawn in the air); **the bell**, four (strike, toll that stuns, peal, rung from below); **the thread**, four (lash, snare, circle, a line in the air); **the torch**, four (an ember that sets the ground alight, a flame, a wall of fire, a jet in the air), and what it heats all the way flares. T, or the bar's **weapons** list, changes the one in hand. |
| "a plasma weapon generated with several ways to attack with it" (17 Nov) | **done**: the ring, above. |
| "a bot enemy that we can spawn in at varying difficulty" (17 Nov) | **done**: five levels (drifter, scout, sentinel, hunter, warden), called from the bar's **bots** list or N. |
| "wall run" (17 Nov) | **done**: along any wall that stands (the house's, for now); the island's cliffs next. |
| "a small island ... under the world settings as a new tap called 'map'" (17 Nov) | **done**: Lord Howe Island, chosen from the controls sheet's **map** tab, with its palms, woodhens, terns, tropicbirds and turtles. |
| "a mix between ancient/natural, current, and futuristic" | each of the five bodies wears all three (below). Every building and ship must. |
| "characters should be able to fly, but only in 'creative' mode" | **done.** |
| "tap to jump or hold to jump higher -- allowing the character to defy gravity by 2x, but still be affected" | **done.** A tap rises 1.5 m; held, 3.0 m. The pull is halved while rising with the key down, and whole on the way down. |
| "omnidirectional dash options" | **done.** 6.24 m any way the hands point; once more in the air. |
| "a light speed fast travel option and simulate the actual speed of light" | **a ship's top gear, for now** (20 Nov): aboard, the throttle's top (0) goes faster and faster to exactly c, counting the true way gone in real time; out of it the ship flies on, and on the island's small map the island is ahead (a globe laid flat). The true journey at c: stage 7, with the frozen universe and the glow. |
| "rendered with a combination of Higgsfield plugin and whatever 3d rendering system works best" | three.js draws everything. Higgsfield made the pictures the five bodies were drawn from and the surfaces they wear (see Higgsfield, below). |

## Where it stands

**Stages 1 and 2 are built**: the void (13 November 2026) and the five bodies
(14 November). Open the world tab and you are standing in it. Press **body**
and choose who you are there. **Stage 3 is begun** (17 November): press
**build** (or B) and a shelter goes up in front of you; all five (the shelter,
the house, the workshop, the tower, the hall) are in the bar's build list. **The first weapon and
something to fight** came forward at Colin's word the same day: press **bots**,
call one up, and throw the ring at it.

### The town it lives in (24 December 2026)

Colin, that day: "the game and the life have plenty of room to grow into themselves. they're just baby starts." The game
had an island, bodies, ships and weapons, and nobody in it. A life in lucid (`src/life.js`) had streets and people, and
nowhere for anyone else to stand. They are one world now, by a first step: under **controls, map**, where a life has lived
on the person's own computer, there is a third place, **the town it lives in**
([`src/game/town.js`](src/game/town.js), [`town-art.js`](src/game/town-art.js); `test/town.test.mjs`).

- **What stands there.** Each place the life has lived in is a pane of light 4.6 m tall in the still water, with the
  picture it kept of that place, mirrored under it. It turns slowly to whoever comes.
- **The streets are the ones it took** (y3kode's `life.walk`), and are laid as they are walked: one comes within 6 m of a
  place and the ways on from it rise, a line of small lights to each (bright from the place one is at, faint elsewhere), clear of every other place by 12 m. A place stays
  where it first stood.
- **What was said there** is read within 11 m, a thing at a time. Nobody's weapon is carried there and no bot comes up:
  "not here: people live in these streets".
- **It only reads**, from y3kode on that computer. Nothing is kept, sent on, thought of or said aloud, and the life is not
  woken. Where there is no life, or y3kode is older than 0.3.54, the map has the two places it had.
- **Measured** on the M2 Air at 1440 x 900: 16.7 ms a frame, median and 95th, with sixteen places standing. A phone was
  looked at only at a phone's size on the same Mac. Pictures are held for the nearest twenty.
- **The people it met stand there** ([`folk.js`](src/game/folk.js), [`folk-art.js`](src/game/folk-art.js), y3kode 0.3.54),
  each by the place they were last spoken with, in a body cut from the life's own few words about them: "silver hair pinned
  loosely" is a bun, "sleeves rolled" bares the arms, "stooped" bends the back. What is not said is left plain. They turn to
  whoever comes, their eyes first, and whoever said what is being read lifts a hand; one who said it and stands elsewhere
  walks over. They say what they said and no more: nobody there thinks. Four bodies at once at the most, made one at a time.
- **What it wants to become**: a way to leave something for the life to find when it wakes, on the person's yes and its own.

### It performs in the sky (25 December 2026)

`/flow`, or a line like "dance in the sky" or "drone show", said in the game, and the companion's body comes apart into motes, goes
up, and performs in the air ahead: 24,000 of them (13,000 on a small device), 126 m wide, 190 m off
([`drones.js`](src/game/drones.js), the numbers; [`drones-art.js`](src/game/drones-art.js), the drawing; `test/drones.test.mjs`).

- **It is the flow** (`src/holo-flow.js`, `flow.mjs`), with the same mind, sheet and terms, and its own stage (`src/holo-stage.js`)
  run on the game's renderer: the game's picture reads where each mote is. The mind is told the place and the light, in the game's own words.
- **Once more.** When it is over it can be played again up there, or saved as a video with the land in it (`src/holo-again.js`).
- **It adds no lamp.** A light put into the scene makes every material be built again. The sky's own fill light is tinted for the
  picture and put back after it, so the ground, the trees and the person take its colour. The sea has a second draw of the same motes,
  glittering at the water line.
- **Brightest, not sum.** At night the motes are drawn with the brighter of two kept: added up, a whale of them was a white blot. By day they are paint.
- **Where it stands.** Where they look, unless a hill hides it: then to one side, then higher. Its AI writes without seeing the land and
  writes high, so the whole of it is carried, slowly, until its middle is where one looks.
- **Slow light.** What falls on the ground is eased twice, so that it cannot rise and fall more than three times a second.

### It walks with you (24 December 2026)

"A person's presence travels with them, as their companion" was decided on 14 November. The person's own AI could be talked
to in the game, by the same bar as everywhere, and answered from nowhere. Now it has a body there
([`beside.js`](src/game/beside.js), the numbers; [`beside-art.js`](src/game/beside-art.js), the drawing;
`test/beside.test.mjs`): the fifth kind, the orb's kin, hooded, in the orb's own two colours (worn deeper where the world is
pale, or it could not be seen).

- **Where it is.** At their right and a little ahead, in the void, on the island and in the town. It walks, runs and flies
  as they do, and stands on the sea; left 45 m behind, it is simply there again. In a fight it stands back to back with them (below). It is not drawn
  aboard a ship, at the speed of light, or while the body sheet is open. In the town it stays on their side of a picture.
- **What it feels** is what the orb feels (`body.js` `heart()`): the mood goes over slowly, its core swells with its voice.
  It turns to the person when either of them speaks, to one of the town's people who speaks, and to the person after five
  quiet seconds.
- **It is light:** walls do not hold it, nothing strikes it, it carries nothing. Walking beside you asks nothing of a mind.
- **Together or alone** is under controls, company; together at first, and kept.
- **Measured** on the M2 Air at 1440 x 900: 16.7 ms a frame, median, in the void, the town and on the island. The Mac was busy
  with other work: on the island the slowest frames came to 33 ms and the game sometimes lowered its own sharpness, with it
  and without it alike. It throws no shadow, which also spares the island's shadow maps. A phone was looked at only at a
  phone's size on the same Mac.
- **It knows where the two of you are** ([`src/there.mjs`](src/there.mjs), `test/there.test.mjs`). A line said in the game
  carries the place, the light, the person's body and what it is doing, how high, what buildings and ships stand within
  30 and 60 m, how many bots are on them, and on the island which way the four peaks lie and how far. Words from fixed
  lists and a few numbers, which the server checks again; of the town, only that it is the town and how many people stand near.
  It is told to describe nothing else as if it saw it.
- **It moves its own body** by a silent word in its answer: `<<walk: ahead>>` (9 m on, and it waits looking back), `close`,
  `wait`, `round`, `up`, `look Mount Gower`, `beside`. A fight, or 32 m between you, brings it back.
- **Tried** with a real Claude through the real page: "go on ahead, see what is there and wait for me" and it went; "which
  mountain is that?" and it named both and turned to one. Once it spoke of dunes nobody had told it of.
- **It sees with its own eyes** (`eyes` in [`src/game/view.js`](src/game/view.js)). A line that asks what it sees
  (`asksToSee`) carries one picture, 640 wide at most, from its own head: the way the person looks, toward a peak the line
  names, or at the person ("can you see me from there?"; `looksTo`). It is drawn and the person's own view put back in the
  same breath. Not in the town, whose pictures are of a life kept on that computer; not on a turn nobody spoke; and a
  picture the person gave, or the camera they opened, comes first. A spoken line that brings such a picture goes without its
  sound. A mind that cannot see pictures answers from the words alone.
- **Tried** with a real Claude: sent up the beach and asked what it saw, it told of the rippled sand, the first stars, the
  palms on its left and the one sharp spire, all in the picture; asked if it could see the person, it found a small figure in
  a red robe under the palms.
- **It is at your back in a fight** (`WARD` and `comingAt` in [`src/game/combat.js`](src/game/combat.js)). Your guard covers
  72 degrees to each side of where you look; what comes from outside that is its to turn. Half a second before such a bolt
  arrives it is there, 0.95 m out on that side, and sends it up and away. Then its light gathers for eight seconds. It
  strikes no bot and sends nothing back, so the fight is still yours to win; walking alone, or until
  it is back from wherever it had gone, nobody is at your back. No mind is asked for any of it; said a line there, its mind is told how many it has turned.
- **What it wants to become**: it calls you to something it found.

### From the pilot's seat (25 December 2026)

- **In and out**: aboard, the closer key (at its nearest) or `#game-seat` sits one in the seat; the further key or the
  button again is outside. Kept under `y3k.game.seat`. One seat for all five ships, on the island, in the void and in space.
- `ships/seat.js` is the numbers (no page, no three): `SEATS` has, for each ship, where the eye is, where the pane stands
  and where the companion is, all in the ship's own frame. The eye rides the ship's `body`, so it banks and tilts with it.
- `ships/pane.js` is the pane of glass: throttle, speed, place, height, and a light in the companion's colour that swells
  as it speaks. One plane and one canvas, drawn again five times a second at most and only when what it says has changed.
- **V held** (the walk key) turns the head and not the ship; let go, it comes back.
- **The companion** is `beside-art.js`, the same body of light that walks beside one: in the ship's frame here (`mateOf`).
- In the seat the ship's glass is nearly clear (`within`, hull.js), what is in hand is put by, and the fight's buttons go.
- In space the eye is `frame(inp, { seat })` (space/space.js). `node scripts/void-smoke.mjs seat gpu` looks at all of it
  (`seat small gpu` at a phone's size). Not tried on a real phone.

### The five ships made again, and the shipyard (25 December 2026)

Colin, with a picture of a low faceted ship under a grey sky:

> let's upgrade those 5 ships we've got so far, and also add a customization menu -- that'd be fun

The picture was for "a level of detail to strive for", not a design to follow. What it has is real depth, so the ships
are made that way.

- **The kit** (`src/game/ships/forge.js`): a surface is cut into quads, and each becomes a plate over a dark frame (its
  own gap, thickness, bevel, worn edge), a window set down in its wall, a louvred vent, bare machinery or a fin. How much
  sky each corner sees is worked out once, as the ship is made. One material (`hull.js`) paints a whole hull from what
  each corner says it is, so a hull is one drawing, and a new paint is a few numbers.
- **The ships** (`skiff.js`, `dart.js`, `dhow.js`, `ark.js`, `carrier.js`) keep every number they had in `ships.js`:
  size, seat, engines, gear, what of them is solid. Each takes `{ lite, look }` and answers `{ group, wear(look),
  look(), update(s, ...), dispose() }`. About 12,000 triangles for the skiff, 75,000 for the carrier; half when `lite`.
- **How one looks** (`looks.js`, pure): paint, trim, marks, finish, fins, drive. Only `fins` makes a ship again
  (`reshapes`). Kept for each ship on the device, under `y3k.game.ships`.
- **The shipyard** (`shipyard.js`, `#game-yard`): the ships list's last button. The game waits, and its own renderer
  draws the hangar (`hangar.js`) in what the sheet leaves of the room; a drag turns the ship, the wheel or two fingers
  bring it nearer.
- `node scripts/void-smoke.mjs yard gpu` looks at all of it (`yard small gpu` at a phone's size). Not tried on a real
  phone.

### It is heard (24 December 2026)

The world had been silent since it began. [`src/game/sound.js`](src/game/sound.js), `test/game-sound.test.mjs`.

- **The weather**: the sea in two slow swells, one to each side, louder the nearer the water is (looked for in eight
  directions out to 90 m, about twice a second); wind, with height and with speed; crickets on the island at night, away
  from the shore. The void's water is an inch deep, and only just heard. With height the air thins, and past it nothing is.
- **The body**: a step sounds of sand, of a floor or of water; so do a jump, a landing by how hard it is, a dash.
- **The fight**: every event of `combat.js` has its sound in `FIGHT` or is silent on purpose, and a test holds the two lists
  together. A shot is heard from the side it is fired on, and duller from behind. What walks with you rings three notes
  when it turns one.
- **Made in the browser**: a few waves and one stretch of noise; nothing is downloaded. At most 24 parts at once.
- **It gives way**: down to under a third while the person or their AI speaks; none while a sheet is open over the game,
  the page is out of sight, or the game is closed. On and off are under the controls (M), and it is one switch with
  the sound of the places an AI lives in (`src/heard.mjs`; Settings, Room, "The world can be heard").
- **Measured, not listened to**: each sound was rendered alone and its loudness, side and pitch read (the beach about
  -30 dBFS, a step's peak -18, the loudest blast -11). Nobody has yet heard it with their ears; that is for Colin.
- Not yet: the birds; ships' engines; the voice of a place's own light; echoes indoors; tried beside an open microphone.

### The first journey (25 December 2026)

The world was beautiful and called nobody anywhere. Now there is somewhere to go from the first minute, and it takes both.

- **Four lights** (`src/game/journey.js`, rules only; `journey-art.js` draws them). `first`, in the void, 46 m ahead of a
  newcomer: a ring each, a thread through the light, and it opens onto the island. `strand` goes along the beach while both
  keep by it. `watch` is guarded by two machines. `between` has one ring on the sand and one on the water, where only light
  can stand, and holds while the person keeps the other in sight.
- **It takes two, and asks no mind.** The one beside them goes to its place by itself (`beside.js` `stand`), so it works for a
  body with no mind behind it. A mind is told of the next light with a line said there (`src/there.mjs` LAMPS).
- **Nobody can fail it.** Half done comes gently back down and waits; machines left alone lie down. Someone walking alone is
  told that this light takes two. What is awake stays awake (`state.js` `lit`), and the controls can begin it again.
- **Heard:** each light calls softly, louder when near, and has its own note as it wakes; all four make a chord (`sound.js`).
- **How to look:** `test/journey.test.mjs` walks it. Played through in the page on 25 December, all four, at 17 to 24 ms a frame
  on the M2 Air. No person has played it yet.

### It builds what you ask for (25 December 2026)

Colin: "i'd like to be able to build... anything ... i want you to be able to generate things to add to the world with your
own ai. but i want them to be realistic though -- like it should have to follow real physical laws, be natural".

- **Asked for in words.** There is no list of things. Its AI designs one in lines, a piece to a line: what it is made of,
  its shape (pole, beam, box, wedge, ball), where, how big, in metres (`src/build.mjs`, whose BUILD_HINT is all it is told).
  A design is data, checked against lists and limits on the server and again in the page. Nothing in it is ever run.
- **The world decides** (`things/physics.js`, `hull.js`, our own, no library). Mass is volume times density. Sequential impulses at
  120 steps a second, friction and spring by what meets what, buoyancy and drag from the water each piece is under. Pieces
  that touch are joined, and twenty times a second it is worked out what every joint bears; more than its stuff can hold, in
  pull, bending or shear, and it opens. Weight on many feet is shared among them as soft ground would share it.
- **It is there** (`things/things.js`). Stood on, walked into, shoved (320 N), hauled aboard from the water, paddled (the board
  key). It is set down in the nearest free place ahead, or on the nearest water deep enough, and a small thing asked for at
  a table goes on the table. Its mind is told how each thing stands now, so it can mend what fell.
- **It is kept**, broken as it is, under an address: star/body/latitude,longitude (`things/kept.js`), with gravity, air and
  water as arguments, so the same thing can stand on another world. Only this browser keeps it so far. Taken down under build.
- **It looks like what it is** (`things/things-art.js`): bark, end rings, brick courses, rust, by arithmetic; wet is darker.
- **Not yet:** an open hull is not kept dry (a closed hollow piece is). Strengths are round figures for sound stuff, not an
  engineer's.
- **How to look:** `test/build.test.mjs` for the laws. `Y3K.game.make({ build })` in a page stands one up without a mind.

#### Changed, not built again (25 December 2026)

A thing that stands can be asked to be otherwise. Building it anew lost its place, its water and whatever its maker had not
thought to repeat, so a change is a small answer of its own.

- **Its AI is shown the design** (`there.mjs` plans): the thing they stand on, the last one built or changed, the nearest; two
  at most, within 60 m, 72 pieces between them. It is the design as it is now, legs cut to the slope and snapped pieces and all,
  written as a maker writes it (`writeBuild`), a number before each line and a row of the same piece in one line.
- **It writes only what is different**: `<<change: its name`, then "11: a new line", "8-10: gone", and lines with no number to
  add. `readChange` reads it, `buildFrom` believes only what the lists allow, `changed` makes the new design.
- **`T.alter` sets it up where it was**, at its heading, whole and upright. A boat keeps its way. A piece that was not touched
  keeps its fire. New legs reach the ground on a slope. What is fixed only to a turning part turns with it, though nobody said
  so (six new sails on a mill). Where a new piece would go into something else that stands there, nothing is changed.
- **Tried** with a real Claude, eight asks: all eight changed what stood there, and stood or floated after.
- `test/build-change.test.mjs`; `Y3K.game.make({ change })` in a page does it without a mind.
- **Left:** a change is not undone by a word yet, and people or animals aboard are not asked to step aside.

### A boat goes where it is pointed (25 December 2026)

Until now a sail only pushed a raft downwind. Two things make a boat of it, and both are asked of the shape that was built, not
of its name (`things/sail.js`).

- **The hull.** Seen from the side it is cut in eight, and each cut under the water pushes back by its depth when the boat slides
  sideways. A long hull holds, a round tub does not, and a board let down under the middle holds most. End on, a slim hull
  slips where a raft shoves.
- **The sail** is pressed square to its face by how squarely the wind meets it. Drawn fixed, it is hung as a sail is: it turns
  about its mast with its yards (`rigged`), the mast stands in a block, and a foot that would foul a rail is cut short.
- **The helm** is the paddle's key, aboard a boat that has a sail. The person steers; the sail is set for the best drive ahead
  (`trim`), let out as she leans, and less of it is up in a hard wind. They lean out to the side that lifts. Pressed back, the
  sail flies loose, as it does with nobody at the helm. Straight into the wind nothing drives it, and the line says so.
- **Truer besides:** a thing "on water" is set down where the water bears it (`afloatAt`), and canvas, drawn no thinner than two
  centimetres, weighs what a sailcloth weighs. It weighed as much as planks before.
- **Tried:** a real Claude asked for a boat four ways made two sloops, a catamaran and a two-masted ship of 7.5 tonnes. All four
  sail with the wind (0.9 to 1.3 m/s in a wind of 6 m/s) and across it, and 50 degrees off it. `test/sail.test.mjs`.
- **Left:** a mooring rope; waves do not lift a hull yet; no real phone tried.

### What is tied (25 December 2026)

A cord (`things/rope.js`, the `cord` line of a design in `build.mjs`) holds two places no further apart than it is long. It pulls
and never pushes, and is solved with the touches, so whatever it is made fast to bears it and can break under it.

- **From one place to another**: a swing, a wrecking ball. The board key sits a person on what hangs; they weigh on it, are
  carried by it and face across its cords. Ahead leans with the swing and adds a little each way, up to a height that is wise.
- **To the ground**: in water a stake under the boat, so it rides downwind of it; on land a stake that stands out from the
  thing, as a tent's guy does.
- **To the hand**: a kite. Its cloth is pressed by the wind at the slant it is slung at, so it climbs as well as pulls, and its
  line runs out as it does. The wind is stronger higher up. It wants about 5 m/s, and falls when the line is let go. One thing
  is simpler than life: what its bridle and tail do to steady it is given as a turn toward the slant, not worked out strand by strand.

`rope-art.js` draws them: slack hangs, a kite has its tail. A cloth laid on a slope lies along it.

### What turns raises water (25 December 2026)

A pump (`things/stream.js`, the `pump` line of a design) is worked by whatever turns nearest it in the same thing: a mill, a
water wheel, a wheel a person turns.

- **Nothing for nothing.** A turn brings up so many litres, and is as hard to make as lifting them is work, with a third of it
  lost on the way. The lift is from where water stands: the sea, or in the ground, lower than the ground and higher than the sea.
- Whoever set the pump up fits its stroke to what drives it, so a light wind works it slowly and does not stand still before it.
- **What it falls into fills**, by the litre, as rain fills it (`rain.js`), shows its water, weighs more, and is kept.
- **What it falls on is watered**: within five metres, land too dry to grow on is wet enough when something is sown.
- **By hand.** The board key takes a wheel that works a pump and is in reach; ahead and back turn it, as hard as a person can
  push at its rim. The same key sits a person on a swing from beside it.
- What is put up is braced to bear twice its own weight at its joints where it only just bore it (`physics.js`), so that a hand laid
  on it, or a slope under it, does not bring it down later.

### Water on the ground, and farms (25 December 2026)

What a pump, a stream or a full tank lets go runs down over the land (`things/field.js`), and the ground drinks it as it goes.

- **A ditch** (the `ditch` line of a design) leads it, from place to place or to what bears a name: "to the barley". It finds its own
  way round what is high and what stands there, may cut 0.7 m into rising ground, and stops where it would have to run uphill.
  Along the way little is lost; at its end the water floods the field it was dug for, and what is left runs on.
- **The ground drinks by the litre**: about 150 square metres can be kept wet by one litre a second, and dry out in a quarter of
  an hour without. Days are minutes here for the soil, as they are for what grows in it. Rain wets all of it.
- **What is sown in dry land waits.** A seed whose ground is too dry for its kind does not come up until water reaches it; then it
  grows up to 1.8 times as fast as on rain alone, each plant as the water comes to it. Left dry it hangs its head, and stands up
  again when it drinks. It does not die of that alone. What likes it dry needs none.
- **It goes on while nobody looks.** When a page opens again, what was doing well has grown on, a pump that ran has filled its tank
  and its field is still wet. Nothing withers or dies behind anyone's back. It is worked out as the page opens; nothing runs meanwhile.
- `things/field-art.js` draws the dark earth, the banks and the water. The land itself is not cut: the banks stand on it.

### Building big (25 December 2026)

A street, a village, a harbour, a castle: asked for in one sentence, and put up as separate buildings, one after another.

- **How it is said** (`src/build.mjs`): one answer holds up to six kinds of building, each with a line "stand x z degrees" for every place one
  of it stands (24 of a kind, up to 120 m off). "toward the water" makes "ahead" the way to the nearest water for all of them. A real Claude,
  before this, put a whole street into one design of 72 pieces on one flat plate.
- **How it is laid** (`things.js` `lay`): the whole plan is moved on or turned a little to where the ground suits it (slope, sea, trees, what
  stands there), keeping its shape. Then each building stands on the ground it finds. A pier (posts drawn below 0) is set with its near end
  on the sand, its posts cut to the bed. A boat takes the nearest water it can float in; in water too shallow it lies aground. The AI is told which
  way the water is, how far and how deep.
- **How much stands**: 120 things, and 2400 pieces (1200 on a light device); it was 480 pieces, eleven houses. What only stands
  there costs almost nothing: it sleeps, and fire, rain and drawing pass over it. 48 houses at phone size, with the processor slowed three times, went
  from about 330 ms a picture to 50.
- **How it is kept**: written down when something has changed and when the page is put away. A browser with no room says so and keeps the last
  copy. All that was kept comes back, at rest; what cannot be read is laid aside under `y3k.game.things.unread`.
- **"Take down all the cottages"** takes down all that bear the name.
- **Left:** a change is made to one building at a time; roads are slabs that step with the ground; no real phone tried.

### Machines that do a job (25 December 2026)

Gears, pulleys, a windlass, a gate on a rope, a catapult, a clock: each works from its parts, by the same physics as the rest. Nothing is played back.

- **How it is said** (`src/build.mjs`, the part of BUILD_HINT that begins "A MACHINE does its work"): a part that turns may have a name
  ("turning about z at 0 1.8 0 called drum"). A cog wheel is a piece ("oak gear ... teeth 24"). A cord goes "over" pulleys and "winds" on a drum,
  or runs "to hand". Then a line for each thing that holds or drives: `ratchet`, `pin`, `stop`, `train A to B 60`, `escapement`.
- **How it works** (`things/gear.js`): gears whose rims meet turn one another, and all that are joined are solved as one body of motion with one
  shared speed; solved pair by pair, a clock's train of sixty to one never settled. A cord over pulleys (`things/rope.js`) has one length: what is
  wound at one end is lifted at the other, and a pulley on the load halves the pull. The hand's own pull is bounded, so a small gear or a second pulley
  is what lifts a heavy stone, as it is outside.
- **A clock** is a weight, a drum, a train, an escapement and a pendulum. The pendulum's length keeps the time and the weight keeps the
  pendulum going; a longer pendulum makes a slower clock. Its hands are balanced behind the dial and its bearings are finer than a gate's. It is set to the
  sun's hour as it goes up (`T.clock`, `hourAt` in `src/there.mjs`), on the Earth only, and it is right from then on by its own swing.
  It runs while the game does: closed and opened again, it goes on from where it stopped.
- **What a person does** is the use key: take the bars and walk to turn them (back lets the load down), pull a pin, take a rope and walk off with it.
- **What bit**: a named part first hung itself on whatever axle was nearest, so the frame holds it before anything else that turns does; a gate's one free
  post was pulled over by its own rope, so the AI is told to join the two by a beam; a windlass went on past the top and tore at its cord, so a cord
  stops a hand short of its pulley.

### A home (25 December 2026)

None of this is a kind of thing the design names. A door, a seat or a dark room is found in the shape of what was built (`things/home.js`).

- **A door** is a tall thin panel hung on an upright line near one edge. The board key opens it away from the person, and shuts it;
  walking into it opens it too. It is swung with a hand's strength, stops at what stands in its way, and is held where it was left,
  so the wind does not swing it.
- **A seat or a bed** is what is level, at a seat's height, with room over it: the same key sits down or lies down, and a step gets up.
  What is light has to be called a chair, a stool or a bed; what is heavy need not be.
- **What is carried is set down** on the table, shelf or floor looked at, by the same key.
- **The light in a room** (`things/room-light.js`) comes in by its real openings: the house is cut into cells of 25 cm, and how much of the
  sky each one sees, straight and off the walls, is worked out in a few milliseconds a frame when something in it moves. A shut room
  with no window is dark, glass lets light in, and the sun itself falls through as before. One house at a time, the nearest.
- **Lamps**: the three flames nearest the person are lights of their own (one on a light device). A candle burns with a candle's flame. A hearth
  and a lamp that the house was built with do not set it on fire.
- **Its AI's own place**: a design's `nook` line. While its person is at home its body goes there and stays, and comes along when they leave.
- **On a slope** stone steps are laid up to a door that would stand too high to walk in by.
- **Left:** nobody sleeps the night through yet; a cupboard's contents are loose things; no real phone tried.

### What turns, bends and burns (25 December 2026)

- **What turns** (`things/hinge.js`): a wheel about its own line; a door, a seesaw, a mill's sails about a line its AI names
  ("turning about y at x y z"). A greased bearing drags a little. A cart rolls down a slope and slows on the flat.
- **The wind** presses on what is broad and thin and free to go with it, square to its face: sails set at an angle go round,
  and a mill is set down facing it. It is 4.9 m/s everywhere for now, and in still air the same mill stands still.
- **What bends** (`things/bend.js`): what is long and thin, by its stiffness and its thickness, and the foot on it sinks with it.
  An oak plank 5 cm thick over 4 m gives about 4 cm under a person; one of balsa snaps in two.
- **What burns** (`things/fire.js`, drawn in `fire-art.js`): heat passes to what is near, and more to what is above. Each stuff
  catches by how much heat it takes and is eaten at its own pace, weighing less and bearing less as it goes. A log alone goes
  out; laid with tinder and touching logs it burns some 35 minutes. Stone and metal do not burn. Water, or being put out,
  leaves it wet for a while. The torch lights things too. A fire is lit only when it is asked for: in words, by the build
  list's "light", or by the torch. The one light the buildings' hearths use is lent to it, so no material is made again.
- **What may be taken hold of** (the board key, away from ships): up to 32 kg is carried, more is pulled, by 420 N at most.
- **The ground:** a thing looks for level ground near, does not stand round a tree, and its legs are lengthened to reach
  uneven ground, set 6 cm in. Seen on the wild Earth in a wood, a desert, on a shore, and on an Alp: past
  about 50 degrees a house does not hold.
- **How to look:** `test/build-more.test.mjs`. Twenty times a real Claude was asked for a thing while it was made (carts, fires,
  mills, a catapult, a seesaw); a wheelbarrow of thick steel on pine handles broke, as it would.

#### Fifty things asked for (25 December 2026)

Fifty asks, in a newcomer's words, were put to real Claudes ("make me a chair", "a pirate ship", "something weird"),
and what they drew was stood up and looked at. What that mended:

- **Who bears what** (`physics.js` `bears`): before a joint is said to be too weak, the weight on each foot is worked out
  again with the ground and the joints giving together, since each foot was set down bearing its own. A bridge between two stone
  ramps, and Stonehenge, stand without a joint opening.
- **Stone drawn into the same stone** is one carved block, and holds as the stone does. **Rope and cloth** pull and do not bend
  what holds them.
- **Braced as it goes up:** a joint less than 3.5 times too weak for the thing's own weight, in its first seconds, is made as
  strong as it needs, and the line under the picture says so. Later loads get no such help.
- **Drawn a hand off** (`straighten`): a piece hanging in the air within 0.35 m of the rest is moved up to it. Loose pieces are not.
- **Slides and trampolines:** what is smooth (metal, glass, ice, plastic) and steep is slid down; a sheet of cloth, leather or
  rubber 0.9 m across or more, with nothing close under it, throws back 0.88 of the speed one lands with.
- A wheel on the same line as a part that turns belongs to it. A pole may be as short as 2 cm, a thing as high as 40 m.

#### Building on the Moon and Mars (25 December 2026)

What is built is under that world's own pull and air (`space/site.mjs` `siteOf`), so the same beam spans further, and what is
thrown down falls slowly. Nothing burns on either: the Moon has no air and Mars's is carbon dioxide, so "lit" does nothing, the
torch sets nothing alight, the build list has no "light", and the line under the picture says why. No wind turns a sail on
the Moon; Mars's (7 m/s in air a hundredth as thick) is too weak to. There is no water to float on, and nothing built is heard on the
Moon. The line that names a new thing says what it weighs there, as on the Earth. `test/build-else.test.mjs`.

#### Water that runs, and things that sound (25 December 2026)

- **A stream** (`things/stream.js`, drawn in `stream-art.js`): a line in the design, "stream", from, to, litres a second. It is led
  there from higher ground, so there has to be some within 450 m; where there is none, or on the Moon or Mars, it does not run and the line
  under the picture says so. It speeds up down its trough, falls as anything falls, and pushes what it lands on by the speed it
  loses there. So a wheel under it turns, and never faster than the water. It puts out what burns under it. It is heard.
- **What is struck sounds** (`things/voice.js`): a bar by its length, thickness and stuff (a bar half as long sounds four times as high),
  a skin of leather by its width; metal rings on, wood does not. Nothing has a note written down for it. The attack is what
  strikes: the nearest thing before you, or what hangs above and would sound.
- **The wind comes in gusts** for what is light and hangs, so wind chimes ring by themselves.
- **A flame a thing was built with keeps to itself**: a lantern does not light the post it hangs on, only what is loose there. Lit
  on purpose, or by a torch, it all burns. A candle burns slowly and by itself.
- **A tall thin post drawn standing alone is given a foot**, two beams across, since nobody digs it in.
- **While its AI is at an answer** the line under the picture says so, and what it is building as soon as that has a name.
`test/build-sound.test.mjs`.

### What it grows (25 December 2026, `src/live.mjs`, `src/game/living/`)

Colin's first ask was to build anything, realistic and natural. This is the living part of it. Its AI writes `<<grow: ...>>`,
a few lines of true measures in metres, as it writes `<<build: ...>>`, and may write both in one reply.

- **The laws are in `src/live.mjs`** and are checked again by the page: how thick a stem of a height must be (Greenhill),
  how high water climbs in it, what a body weighs by its size, what legs hold it, how much wing lifts it in the air there is,
  how fast legs of a length walk and run at a pull (Froude), how long a life lasts here (a flower minutes, an oak hours).
  Legs or a stem too thin are made as thick as they must be; wings up to twice as broad, and past that it stays on the ground.
- **Plants** (`plant.js`, `plant-shape.js`): sown where the ground suits them best near you. Shade, dry ground, cold, a roof
  too low and other trees all tell; they flower, seed, and die of age. The void has no soil, so a bed of earth comes with them.
- **Animals** (`beast.js`, `beast-shape.js`, `beast-art.js`): one skin over the bones its AI drew, on legs that step where the
  foot falls. They eat, drink nothing yet, rest, sleep at night, wander, run from somebody who runs at them, get used to
  somebody who keeps still, and keep their own width off a wall. None fights, and none can be hurt.
- **No air that can be breathed, no life.** On the Moon, Mars and every world of another star it dies in under a minute in the
  open. In a closed house (`W.shut`: something solid whichever way you look) it lives, and `W.indoors` finds that house first.
- **Kept** as built things are, per place, in the browser (`y3k.game.living`). `<<unbuild: its name>>`, or "let it go" in the
  build list, takes it away. Not on worlds shared with others, not in the town, the city or space.
- **Measured** on the M2 Air, 1280 by 800: 16.7 ms a frame with nothing, with six trees, and with two trees, a meadow and
  twelve animals. The same with the phone setting; no real phone was tried. A wood shares its leaves out among its trees.
- **Asked of real Claudes**: thirty-one living things and one boat, Opus and Haiku; every one grew, and the boat was built.
- **Together** (`together.js`): a few times a second each learns who of its own kind, who hunts it and what it could hunt is near.
  From that they keep together, move on to greener ground (what they crop is bare for some minutes), start up when one does, and
  hunt: a slow walk, a rush of six seconds, and mostly nothing. What is caught lies down as if asleep and goes back to the earth.
- **The balance**: the last few of a kind are never caught; hunters have young only while there is enough to hunt; the hungry have
  none; the next ones are there before the old go. Three runs of eight hours with rabbits, deer, terns and foxes: rabbits 3 to 9,
  foxes 2 to 7. One animal alone lives its life and is gone.
- **Voices** (`voice.js`): weight gives the pitch, the length of the throat its colour, and what it is made like the way of it: a
  whistle, a hoot, a bark, a rasp. Its own tune comes out of its measures. Fish are silent, and so is any place without air. What
  is sung swells and falls (`sung` in `../sound.js`); looked at as pictures, never yet judged by an ear.
- **With what is built** (`built.js`): nothing in it knows what a fence, a roof or a bridge is. An animal is as wide as it is and
  goes through a gap or does not; it steps up as high as its knees and leaps as high as its legs lift it by the pull there (a fox
  0.9 m, a deer 1.4, an elephant nothing). So a high fence holds, a low one does not, a bridge is crossed, straw is lain on. What
  is high and level is somewhere for birds to settle, and their weight comes on it. A roof is where the others sleep and run to.
  A fire is kept away from by its heat; the calm and the bold lie down where it is only warm. What is sown is grazed and comes up.
- **Around** (`../../build.mjs`): a line "around the tulips" in a design sets it round them, not before the person.
- **In the trees and in the rain**: birds settle in the crowns of palms, pines and broad trees as they do on a rail. In more than
  5 mm an hour an animal with legs goes under the nearest roof it can reach and stays till it is over.
- **Left**: cold does nothing to them yet; snakes and fins are plain; young do not follow their mother; a real ear, a real phone.

### The weather (25 December 2026, `src/game/weather.js`, `things/rain.js`, `weather-art.js`)

Something worth building a roof for. On the island and the open Earth it comes and goes by the clock, the same for everyone in
that place and whether or not anyone is there: cloud first, then wind, then rain. It rains about a sixth of the time and is clear
nearly half of it; a dry country has less, and under about half a degree it snows. The void has weather only when it is asked for;
the Moon, Mars, the made worlds, the town and the ancient city have none. The true sky (`sky.js`) keeps its own dome.

- **Asked for**: its AI writes `<<weather: rain>>`, or clear, cloudy, wind, drizzle, downpour, storm. It gathers over about a
  minute and lasts ten. **A storm never comes by itself**, since it can throw down what somebody built. Lightning is in storms
  only, soft, and there is none with reduced motion; its thunder comes as much later as it is far off.
- **On a fire**: rain cools what burns in the open. A wood fire boils away about 2 grams a square metre a second; what falls
  beyond that wets it, and at 90 grams it is out: 72 seconds in 12 mm an hour, 8 in a downpour, never under a roof. Wet wood does
  not catch until it has dried.
- **Where it runs** (`drains`): what is built is looked at from above in squares, and each square's rain is followed down to the
  edge it leaves by or the hollow it stays in. So a tub fills by the litre, faster under the low side of a roof, holds what it can
  hold and no more, is as much heavier, and keeps its water. A solid block holds nothing.
- **The storm leans** on what is built by the side it shows: a wall in the lee of another feels less, what already goes with the
  wind feels less. Tried at 24 m/s: a lone board wall came down; a hut, a pen and a stone wall stood. 12 m/s moved nothing.
- **Weights are loads now** (`bears` in `physics.js`): water and wind push all through a step. Given once a frame they kept a full
  tub from ever coming to rest.
- **Clouds go before the stars** (`createVeil`): what truly stands in the sky (`space/heavens.js`) is hung over the painted sky, so the
  clouds are drawn once more after it. What an eclipse leaves of the light is taken from them as well.
- **Seen and heard**: one cloud shader in every sky, the light under it greyer, the far land gone into it; streaks that stop at
  whatever is above them, drops that break, strings of water off the eaves, water standing in what holds it; rain that is
  quieter under a roof.
- **Measured** on the M2 Air, 1280 by 800, on a busy machine: 16.7 to 19 ms a frame with a clear sky and with a downpour alike.
  No real phone was tried, and no ear has judged the rain or the thunder.
- **Asked of a real Claude**: five asks. Rain, a storm and a clear sky came; its rain catcher took 5 litres a minute in a
  downpour and stood in the storm; its hearth burned on under its roof.
- **Left**: water in a tub is only looked at and weighed; nothing drinks it, floats in it or pours it. No puddles, no wet ground.
`test/weather.test.mjs`.

### The island's rocks, and what the sea leaves on its beaches (28 November 2026)

The last of the four parts the island is being brought to standard in (the ground and its light; the sea and the
lagoon; the island's own plants; the rocks and the beach's life). The island had no rock on it but its ground's own
textures: the feet of its walls were bare slopes, the shores under its mountains sand
([`src/game/island/rocks.js`](src/game/island/rocks.js), [`stones.js`](src/game/island/stones.js) and `rocks/`, new;
`terrain.js`, `water.js`, `island.js`, `view.js`; `scripts/island/rocks-build.mjs`, `rock-textures.py`;
`test/rocks.test.mjs`).

- **What a rock is.** A scanned model from Poly Haven (polyhaven.com, CC0: no rights reserved; credited all the same,
  by asset and by who made it, as Poly Haven lists them). Nine of them: a great angular block
  (`namaqualand_boulder_03`, Jenelle van Heerden and Dario Barresi), a blocky fragment (`rock_07`, Jenelle van Heerden)
  and a flat-faced splinter (`rock_09`, Jenelle van Heerden) for what falls from the walls; a rounded boulder
  (`namaqualand_boulder_06`, Greg Zaal and Jenelle van Heerden) and a flatter one (`namaqualand_boulder_05`, Jenelle
  van Heerden and Dario Barresi) for what the surf has rounded; a bleached forked branch (`dead_quiver_branch_01`, Greg
  Zaal and Jenelle van Heerden), a drift log (`dead_tree_trunk`, Rob Tuytel), a spider conch (`lambis_shell`, Kuutti
  Siitonen) and a pitted lump for dead coral (`stone_01`, Dario Barresi and Rico Cilliers). Each is cut to three levels
  of about 3,000, 600 and 120 triangles (the beach's things to two) by meshoptimizer's simplifier (MIT; a tool of the
  build, not of the page), and its fine shape is kept in a normal map in the model's own space, baked from the scan's,
  so every level is lit as the whole scan: a level's triangles are only its outline. Their colours are graded to the
  island's: the angular basalt 0.08 to 0.09, the sea-rounded 0.12 to 0.13 (weathered grey), the wood bleached, the coral pale
  (`src/game/island/rocks/rocks.json` says what each came from and was graded to). A rock's shape has no size of its own:
  the talus's blocks are the fragment and the block at 0.3 to 5.6 m, and within 7 to 15 m of the eye the grain of the
  land's own scanned basalt is read over them. A rounded boulder's has: it is drawn at no more than 1.5 times its scan,
  and the long one lies on a side or on its back, never on its end.
- **Where they lie, and by what rule** (rocks.js, no page and no GPU: the suite runs it). From the island's own 16 m
  heights, once: a WALL is a point steeper than 45 degrees with two such beside it, higher than 10 m (7,418 points, 6,832
  of them the southern mountains'); TALUS lies within 125 m below a wall and 5 m or more under it, thickest at the
  wall's foot, its blocks greater under a greater wall (11,499 points); a ROCKY SHORE is where the land behind the
  water's edge is steep or a wall stands within a few hundred metres, on the open sea's side, and in the lagoon only at
  its steepest points (9,187 points). Neither is a sprinkling. A fallen block breaks and brings smaller ones with it: each
  is laid as a FAMILY, a great one with its smaller ones touching it, more of them down the slope than up, scree between
  the families where the talus is thickest. A boulder shore's great boulders (0.7 to 2.4 m) each hold a nest of smaller
  ones, with cobbles between, thickest at the water's edge, thinning up to the storm ridge at 3.3 m and out to 1.3 m of
  water, an angular block from the wall among them and now and then a ledge the swash runs over. 1,769,860 rocks on the
  island (240,961 talus blocks, 52,606 pieces of scree, 1,090,496 boulders, 384,053 cobbles, 1,744 ledges), 72,757 of
  them 1.2 m and over; each by its cell's own number, so the same block lies in the same place every time.
- **The beaches** are clean coral sand, so what the sea leaves is sparse: along the top of the swash, a hand over its
  reach and wandering, a WRACK LINE of lumps of dead coral, a shell, a bleached stick (one thing to two metres of
  beach), and once in some hundred and fifty metres a drift log; and where the lagoon's beaches meet the water, coral
  rubble in patches a few metres across. 9,772 things on the lines, 33 of them logs, and 32,371 pieces of rubble. A
  boulder shore keeps its own: no wrack line there, its ground the shore's pebbles to the storm ridge, the floor under
  its water rubble.
- **How a rock stands in the island.** On the ground's own height, its upright the ground's own normal with a lean of
  its own, a fifth to three fifths of its height sunk along that (more on a slope: a block on a slope is dug in, not
  perched). The ground's colour climbs its foot, higher on its uphill side, and its foot sees less sky; moss on what
  faces up in the forest's shade and Gower's mist; its colour takes the land's own shape as the ground's does (a gully
  is darker than a ridge). It is lit as everything on the island is (either sky, the land's own shadow, the shadow maps,
  the sky's share at its place) and casts into the shadow maps. No rock is drawn where a building stands.
- **At the water.** A rock is WET where the sea reaches: soaked as high as the swash runs there and, above that, as high
  as the sea throws its water (a hand in the lagoon's shelter, a rock's own height on a shore open to the swell), drying
  upward along a wandering line; it keeps 0.45 of its dry colour, as wet sand does, and its film is glossy, most where
  the swash is on it now. On an open shore, where the swash's film or the sea's own sheet stands round its foot, a thin
  collar of lace laps its sides. Two things of the sea's own were mended with it, both there before the rocks (main
  draws them at the same view and instant). **The swash's front** on the land carried a lace a few centimetres of water
  deep: forty centimetres of beach on the lagoon's gentle slope, but a hand's width on steep ground, a white wire ruled
  along the shore through the rocks; it now fades from a slope of 0.15 and is gone from 0.45 (terrain.js FRONT). **The
  white water near the eye** was the share of foam under each pixel, which on a steep open shore is a flat white band
  three metres wide with a ruled edge; where a pixel is finer than 1.6 m it is now foam (terrain.js FOAM): its thickest
  is lace with holes in it, it lies in rafts with dark water between them and drains to a web as it ages, the oldest
  lets the water show through, it thins toward the break's outer edge so that edge is torn, and on a steep shore it thins
  to nothing where the water does. From afar it is the band it was.
- **The walls' lava flows** (owed from the ground's part: from 200 to 400 m a wall showed its scan's strata in rows 13 m
  apart). Lord Howe's walls are stacked basalt flows of uneven thickness. A flow's foot is every 11 m with each moved by
  up to 0.4 of that either way, so a flow is 2.2 to 19.8 m thick, and lies nearly level, wandering a few metres along the
  wall; each has its own shade and its own stretch of the scan, a dark seam at its foot where the one below has weathered
  back (some with the red of baked soil), a paler rubbly ledge at its top with the island's dark green on it in patches,
  and columns down the thick ones where a pixel is finer than they are (terrain.js FLOWS). Under a wall, where its talus
  lies, the pale band of weathered rock at its foot is broken up by litter and soil.
- **How many, how fine.** The rocks are planted a 64 m square at a time round the eye, nearest first, 3 ms a frame at
  most, and a square far off is asked only for the rocks long enough to be drawn from there. A rock is drawn by its size
  on the screen, a pebble's levels as a great block's. Each scan is cut to five levels, each about half the one before
  (2,400 triangles, 1,050, 480, 220, 110): the first within 4.4 of the rock's own lengths (450 pixels high and over at
  the most pixels the page draws), the second within 6.5 (300), the third within 13 (150), the fourth within 26 (75),
  the last within 80 (25: with the scan's shape in its light to 40 lengths, then by its triangles' own normals); and
  from there to 250 lengths (8 pixels) it is a SPECK: twenty triangles in its scan's box for a sea-rounded scan, a
  block of twelve flat ones for an angular one, in the scan's mean colour. Under eight pixels it is not drawn: the
  ground's own texture carries the far field (a pebble goes sooner still). The land's grain is read over a rock only
  within 15 m; past that it is drawn by a smaller shader, and its last level and its speck by smaller ones still (no
  shape map, no mirrored sky, wet by height alone). Each scan's each way of being drawn is one instanced drawing, 48 at
  most. The lighter path (a phone, fine.js's plain) plants to 480 m, draws no rock at its first two levels, reads no
  grain and takes maps of a quarter the texels. `rocks.bin` 302 KB and two KTX2 arrays: 3.28 MB in all, a phone's 1.13 MB.
- **What a rock costs, and why** (measured: below). Not its shader, mostly, and not its pixels: its triangles. The same
  rocks through the same shader with a quarter of the triangles cost a third (why, not found: the screen's edge
  smoothing shades a pixel once for every triangle that touches it, but that alone is a fifth more, not three times).
  The first build drew a pebble whole (2,400 triangles) out to thirteen of its lengths and every rock's last level (a
  hundred triangles) down to four pixels: a boulder shore's far stones, each triangle smaller than a pixel, cost more
  than all the land under them. Specks, levels by size on the screen, two more levels of each scan between the three
  it had, the eight-pixel cut and the smaller shaders took the rocks from 6.7 ms a frame to about 2.2 at the boulder
  shore and from 3.5 to about 1.0 at the talus.

**What changed in the look** (before and after sheets and the reference photographs: the scratch folder
`island-real/pr4`): under Lidgbird's and Gower's walls, fallen blocks half buried in the leaf litter, the greatest
nearest the wall; under the mountains, shores of grey sea-rounded boulders and pebbles, black and glossy where the sea
wets them, the white water torn among them; on the lagoon's sand a wrack line to walk along; and walls that are flows,
ledges and seams from 300 m.

**What is rough:**

- ~~A body walks through a rock.~~ **Done 2 December 2026:** a body meets the rocks it sees. `blockCells` keeps each
  4 m cell's blocks (the rocks of 0.9 m and over, not ledges, and none where stones.js draws none: a great talus block
  in a palm, a rock under a building), found once (0.4 ms where the shore is densest; a step then reads its cell in a
  tenth of a microsecond); `solveBlocks` stands the body on a block whose top it comes down onto, or within a step of,
  and otherwise puts it out of the block the short way, as `solids.js` does a building's walls (world.js, after the
  palms' trunks). Walked at the greatest block of the densest shore (2,516, 841: 0.69 m round, 0.71 m tall) from 3.5 m
  for three seconds: on main the body passed through it (0.03 m from its middle); now it keeps 0.994 m off, its radius
  and the body's, and slides round it. A block is an upright cylinder of a third of its length, not its scan's shape;
  a body is never under one.
- **A rock under water is not seen.** The sea's sheet draws its own floor, so what of a rock is under the sheet is gone
  and the rock ends at the water; and the swash's film on the land runs through a rock, not round it: no splash, no
  wake.
- **The white water** near the eye has soft blobs for holes, not fine threads; it does not know where the rocks are;
  and from afar it is still the plain band.
- **The ground between the boulders is not as wet as they are**: the land's own rule darkens its pebbles to 0.62 at
  the water, fading over two metres of height, where a rock goes to 0.45 with an edge.
- **The cost** (below): at the pixel cap the frame is 3.5 ms longer standing in the densest of a boulder shore, 2.1 at
  the talus and 2.0 where walls fill the view; the brief asked for the rocks well under one. The rocks themselves are
  about 2.2 ms at that shore and 1.0 at the talus (their triangles, above, even at five levels of each scan); the walls'
  lava flows cost the land's drawing about 1.8 ms where walls fill the view (baking them into tables was tried, and was
  slower). On the beach as played it is 0.5 and on the slopes from 300 m 0.65 (the land's shader is larger everywhere:
  T-II). At those places this gives back more than the speed pass won, and fine.js steps the pixels down there. The way
  on: a rock's far levels as one picture facing the eye, the flows made once for a wall rather than in every pixel, and
  the land's level triangles drawn without the rocky field's lines where no field is.
- A speck is a blob or a block: from 300 m up the talus under the forest is dark dots. No shore platform as such: a
  ledge is a flat block. A rock under fifty pixels casts no shadow. The levels hand over at once, without a fade.
- The talus is laid by the 16 m grid's walls: a fall has no chute or fan of its own, and nothing grows on or between the
  blocks but moss. The wrack is four things; no weed, no pumice.
- The scans' feet stand within three centimetres of their own ground and their middles within an eighth of their length
  of it: a rock rolled onto its end is sunk a little more or less than its numbers say.

**Measured** (28 and 29 November 2026, the M2 MacBook Air on mains power, headless Chromium on the Mac's own chip, 2,940 x 1,912, the true sky, noon; the frame's own GPU time, hitches dropped, this branch and main alternated three times at each view): the boulder shore under Lidgbird at the water's edge 24.2, 24.0 and 24.2 ms against main's 20.6, 20.8 and 20.6 (3.5 more); the talus at Lidgbird's foot 24.7, 24.4 and 24.6 against 22.4, 22.5 and 22.7 (2.1); the walls from 300 m 24.1, 24.2 and 24.0 against 22.1, 22.1 and 22.0 (2.0); the beach as played 19.5, 19.3 and 19.5 against 19.1, 19.0 and 18.9 (0.5); the slopes from 300 m 29.8, 29.9 and 29.9 against 29.2, 29.2 and 29.3 (0.65). By parts (a part hidden and shown, three cycles, the last such run before that table): the rocks 2.2 ms at the boulder shore and 1.0 at the talus; the walls' flows 1.8 where walls fill the view; the white water's lace 0.2 to 0.3 at the shore; the rocky field in the ground 0.3. At a phone's size, the lighter path, the shore and the talus draw as they should (looked at; its cliffs are read from above only, as on main); neither the lighter path nor a phone's size was timed in this part: owed. What is fetched: 3.2 MB for the rocks when the island is first come to (the meshes 0.3, two KTX2 arrays 3.0), a phone's set 1.1. `npm test`: 2,549 checks, all pass (`test/rocks.test.mjs` 7 new). The GPU smokes: island 15, build 39, light 23, ship 39, fight 35 checks, all pass, no errors (the fight smoke first timed out twice while the Mac dozed between runs, as it then did on main too; kept awake, it passes).

### The island's frame time: where it goes, and what was won back (25 November 2026)

The ground, the sea and the plants made the island look real, and each added to the GPU's time a frame: at the pixel
cap (2,940 x 1,912, a full 1,470 x 956 window at two pixels a point) on the M2 Air the forest edge had taken about 24 ms
and the slopes from 300 m about 33 (the plants' figures, on battery). This pass measured where the time goes, part by
part, at the five views the island's parts were measured at; kept what won time back without changing the picture; and
wrote down what was tried and did not pay ([`island.js`](src/game/island/island.js), [`terrain.js`](src/game/island/terrain.js);
the true sky's [`sky.js`](src/game/sky.js)).

- **How a part's cost was measured.** A timer round each render call is no measure on this GPU: the M2 works on
  several passes at once, and the calls' times summed to 51 ms in a frame of 21. So a part's cost is the frame's own
  time with it, less the time without it: one GPU timer from one animation tick to the next, the mean of the frames
  without hitches (a frame past 1.3 times the middle one is not the drawing), each part switched off and on three or
  four times at the same view and the median of the differences kept. With nothing changing, that mean wanders by 0.05
  to 0.2 ms; 3 ms of the page's own work in the middle of a frame does not move it (the timer counts the GPU's work, not
  its waiting). Mains power; the branch and main alternated at each view. (One pass was spoilt by another program
  drawing on the same GPU, its frames twice as long as they are: it was run again.)
- **Where the time goes** (ms of the GPU's time a frame saved by switching the part off; ?sky=true, noon; the frame in
  all 21 to 31 ms):

  | | the beach as played | the lagoon shore | the forest edge | Lidgbird's foot | the slopes from 300 m |
  |---|---|---|---|---|---|
  | the frame, main | 21.8, 20.9 | 24.8, 24.8 | 22.7, 22.7 | 23.5, 23.5 | 31.1, 31.3 |
  | the sea's drawing | 1.5 | 3.8 | 0.3 | 0 | 10.7 |
  | (of it: the floor, its splat, caustics and refraction) | 0.8 | 2.3 | | | 6.0 |
  | the far forest's crowns | 2.2 | 2.6 | 2.8 | 2.0 | 5.0 |
  | the true sky's dome | 1.5 | 0.6 | 1.5 | 0.6 | 0 |
  | the shadow maps, drawn and read | 1.3 | 1.1 | 1.1 | 1.5 | 0.8 |
  | (of it: drawing all three, palms and all) | 0.2 | 0.2 | 0.55 | 0.55 | 0.45 |
  | the whole palms | 1.1 | 0.2 | 1.1 | 2.4 | 0 |
  | the cards, fine and coarse | 0.5 | 0.8 | 2.8 | 1.6 | 0 |
  | the wind's sea's bands | 0.9 | 1.0 | 0.8 | 0.5 | 0.6 |
  | the land: its second surface, large face, coarse scale, sides (each) | 0.7-1.1 | 0.9-1.2 | 0.5-1.1 | 1.0-1.8 | 0.2-1.0 |
  | the sky's tables | 0.3 | 0.3 | 0.2 | 0 | 0.4 |

  The GPU's time goes to pixels, not triangles: the shadow maps draw 0.5 to 1 million triangles each and all three
  together cost under 0.6 ms; what they cost is their reading, in every lit pixel within 220 m.
- **What was won back:**
  1. **The land drawn in two parts.** A triangle of the land whose three corners all face within 34 degrees of straight
     up can never be steep rock or cliff, nor be read from its sides (the sides start at 35 degrees, rock at 40, cliffs
     at 45, each with its edge's jitter). So the land is two meshes of the same points: those triangles, drawn with the
     land's material built without its sides and its large face (ISLE_NO_STEEP and ISLE_NO_FACE), and the rest, drawn as
     before. Each pixel of it is worked out by the same numbers, but the shader that draws most of the land is smaller,
     and the GPU keeps more of its pixels in hand at once (the land's parts cost about a millisecond each mostly by being
     in the shader at all, as the ground's own measure found). It saves 1.0, 1.0, 0.55, 0.8 and 0.6 ms at the five views.
     The lighter path, which reads neither, keeps one mesh.
  2. **The true sky's point veils** (behind ?sky=true). sky.js draws each veil out to where it falls under a
     two-hundredth of the sky's brightness as shown; a point whose veil was under that even at its own place (0.1
     degree) was still sent, and the dome's loop over the eight brightest points ran for every pixel of the sky. By day
     every point is so (a planet's veil at its own place at noon is about a ten-thousandth of the sky's light: worked
     out, T-II), and now none is sent by day; the night's are as they were. 1.1 to 1.2 ms looking at the horizon. It is
     the true sky's own cost (SOLAR.md has it too).
  3. **Probe switches**, for whoever measures next: the sea's floor in parts (SEA_NO_BED its splat, SEA_NO_CAUSTIC,
     SEA_NO_REFRACT the floor straight below) beside the sea's own SEA_NO_* switches, and ISLE_FAR (every distance's
     choice at its far side). Nothing in the game sets them.
- **Measured, and not built** (each switched on in the same page against itself, four cycles; the ms a frame it would
  save, at the five views):
  - the whole palms cast as their cards into the second and third shadow maps: 0.05, 0.09, 0, 0.2, 0.1 (noise);
  - each palm's vertices left at once where its instance is out of its band (a vertex early-out): 0, -0.1, 0.1, 0.05, 0.3
    (noise), and the crowds' counts cut to their bands' reach: -0.1, -0.2, 0.4, 0.2, -0.6 (noise);
  - the far crowns' squares discarded where no sample is leaf: -0.1, -0.3, 0.1, -0.2, 0.2, and cut to what their three
    pictures can show (each picture's content box seen along the eye's line, widened by how far its smaller levels
    spread it there): 0.1, -0.2, 0.5, -0.2, 0.2. Widened enough to hold the picture, the squares are nearly whole again;
  - the far crowns drawn before the land (so the land under them is not shaded): -0.9, -0.8, -0.4, -2.9, -0.2 (slower:
    crowns behind the hills are shaded instead);
  - the maps past the first not drawn again for what moves (birds, the body, bots): 0.25, 0.2, 0.4, -0.1, 0.2, and it
    would freeze the shadows of what moves past 15 m;
  - the wind's sea's bands made only every fourth frame while no sea is seen, by a query round the sea's drawing: up to
    13 ms slower (the query used, ANY_SAMPLES_PASSED_CONSERVATIVE, round the largest draw of the picture; why, not
    found). The sky's own seven marks round the key light use the plain query and cost nothing measurable (0.04 ms at
    golden hour, facing the Sun, all seven asking); a gate with that query might pay, but only where no sea at all is in
    sight (about 0.5 ms; of the five views, only Lidgbird's foot);
  - the land also split by distance (tiles wholly past 150 m drawn with every distance's choice at its far side): at
    most 0.75, 0.8 and 0.5 ms at the beach, the shore and the slopes on top of the split above (ISLE_FAR on all the
    land, the bound), and a tile split would win only part of that; at the forest edge and Lidgbird's foot the bound
    was lost in another program's use of the GPU;
  - the sea split into deep and shallow water: Lord Howe's water is clear enough that its floor shows everywhere (at
    22 m, where the floor's splat already gives way to its mean, the brightest floor still gives back 3 to 5 times the
    water's own light; at 48 m, the shelf, half of it), so no term of the floor can be left out by depth; over the
    lagoon the floor is the picture.
- **The picture is the same.** The same instant on both (each page's game clock driven to one time and held, the Sun
  pinned; the body, the animals and the ring in hand put out of sight, their own motions not the island's), per pixel:
  under the true sky at ten views (noon and golden hour, among the palms, the lagoon from 50 m) the largest difference
  is 8 of 255, on one pixel at the far shore, and no view has more than 3 pixels over 2; under the present sky at four,
  8 of 255 and at most 10 pixels over 2. Main against itself: 13 of 255, up to 36 pixels over 2.

**Measured** (25 November 2026, the M2 MacBook Air on mains power, headless Chromium on the Mac's own chip, the GPU's own
timer from one animation tick to the next, the mean without hitches; this branch against main at the same view,
alternated two or three times; main in brackets). Under the true sky at noon, at 2,940 x 1,912: the beach as played
21.6, 21.3 and 22.1 ms (23.0, 23.1, 23.3); the lagoon shore 26.1 and 26.4 (27.4, 27.5, 27.3); the forest edge 22.0 and
21.9 (23.6, 23.8); Lidgbird's foot 22.9 and 23.0 (23.8, 23.8); the slopes from 300 m 29.7 and 30.4 (31.0, 31.3); toward
the Sun under the beach's palms 17.2 and 17.4 (18.5, 18.5); the open sea off the east reef 20.7 and 20.7 (21.2, 21.5).
So 0.65 to 1.75 ms a frame back. Under the present sky (the land's split alone): 17.9 and 17.7 (18.4, 18.1), 22.3 and
21.7 (22.8, 22.5), 19.1 and 18.8 (19.7, 19.5), 20.7 and 20.6 (20.9, 20.6), 27.8 and 27.8 (28.0, 28.3): 0.1 to 0.6 ms (that
build of the land holds no air, and fewer of the GPU's registers to begin with: T-II). fine.js's own choice, a fresh
page at each view on a screen of sixty a second, after 90 s: at the forest edge the full 2,940 x 1,912 (main steps down
to 2,205 x 1,434); at the beach the full pixels on both; at the shore and Lidgbird's foot 2,205 x 1,434 on both; at the
slopes 1,837 x 1,195 on both. The lighter path (?gfx=low, 1,837 x 1,195): the beach 6.9 and 6.8 ms (7.1, 7.1), the shore
8.6 and 8.6 (8.7, 8.8), the forest edge 8.0 and 7.9 (8.2, 8.3), a steady sixty; the slopes from 300 m swing between 12 and
31 ms from one window to the next on both (the GPU's own clock at so light a load: T-II). A phone's size, 780 x 1,688
(touch, the lighter path, on this Mac's GPU): 5.7 and 5.9 (5.9, 5.9), 6.5 and 6.5 (6.5, 6.5), 6.4 and 6.6 (6.7, 6.6), and
the slopes 8.0 and 7.8 (8.1, 8.3): a steady sixty. `npm test`: 2,516 checks, all pass (`test/ground.test.mjs` 1 new: the
level triangles against terrain.js's own thresholds). The GPU smokes: island 15, build 39, light 23, ship 39, fight 35
checks, all pass, no errors or warnings. The harness, its tables and the contact sheets are in the scratch folder
`island-real/perf`.

### The island's own plants: the Kentia palm, near and far (24 November 2026)

The third of the four parts the island is being brought to standard in (the ground and its light; the sea and the
lagoon; the island's own plants; the rocks and the beach's life). The palms had been eight-sided trunks under nine flat
green fronds, drawn within 170 m of the body, and past them the forest was a colour on the ground
([`src/game/island/kentia.js`](src/game/island/kentia.js), [`plants.js`](src/game/island/plants.js) and
[`far.js`](src/game/island/far.js), new; `life.js`, `creatures.js`, `terrain.js`, `island.js`; `test/plants.test.mjs`).

- **The palm is built from its numbers** (no free model of the island's own palm exists; this one is wholly the game's).
  Howea forsteriana as the botanists give it (Flora of Australia, as the Royal Botanic Gardens Victoria's horticultural
  flora and LLIFLE's palm encyclopedia quote it; the island's photographs on Wikimedia Commons looked at, never shipped):
  one slender trunk swollen at its foot, grey, its ring scars oblique, raised and wavering, green for its last metre;
  no crownshaft, each frond's base a fibrous sheath wrapped round the trunk's top at its own height, so the bases spiral
  up its top 0.6 m; 12 to 18 fronds of 2.5 to 4.2 m, the youngest rising steeply and the spear straight up, each rachis
  one continuous arch whose outer third bends below level, the old ones hanging and one or two dead and browning; 46
  leaflets a side, the longest (about 0.8 m) a third of the way out, 2.9 cm wide, drawn out to a point, folded down
  along a yellow midrib, dark and glossy above and paler below, leaving the rachis down and outward and hanging: from the
  side or below a frond is a curtain from both sides of its arch (the Kentia's leaflets hang; the curly palm's rise).
  Palms of every height, 2.5 to 14 m of trunk (life.js: many short, a few emergent), six crowns, each palm its own turn,
  lean, bow, spread and sag.
- **How fine, by each palm's distance from the eye** (each hand-over shared out between the two ways over a few metres
  by a fixed pattern on the screen, so nothing jumps): within 22 m WHOLE, every leaflet a blade (11,100 to 15,700
  triangles a crown; the palms round the eye, chosen again every 4 m it moves); to 50 m the fronds as CARDS: a picture of
  a frond's leaflets drawn once on the GPU, leaflet by leaflet from the same numbers, laid on a surface ruled by the
  leaflets' own hanging curves, its petiole as two strips (about 1,100 triangles a crown); to 120 m the same coarser
  (210 to 290); past 120 m the FAR FOREST: every palm on the island, 192,034 of them, each a square turned to the eye
  showing the three nearest of 64 pictures of its crown taken over the upper half-sphere (R. Brucks's octahedral
  impostors), blended, with its trunk as a strip to 650 m; past 2.3 km the ground's canopy colour takes over by 3 km. A
  card's and a far crown's edges are the GPU's own coverage (alpha to coverage, sharpened to the pixel only where the
  picture is magnified, after B. Golus), so leaflets neither shimmer nor thin away in the distance.
- **Its light.** Every part is lit as everything else on the island is (the true sky's light and air, the land's own
  shadow, the shadow maps); a leaf lets light through: lit from behind it glows yellow-green (its transmittance,
  0.034, 0.078, 0.009, and more of it straight toward the eye), after the key light's own shadowing, and the sky's light
  reaches its far side; the crown's inside sees less sky. The palms near the eye cast into the shadow maps through twins
  of their own, swaying as they do, so a crown shades itself, the ground and the body; a leaf lit from behind is tested
  for shadow on its own lit side. Far crowns (past the maps) are thinned in the key light as it goes low, the more the
  less open to the sky: the shade the crowns round them would cast.
- **The wind** (sea.js's day: 6.5 m/s from the south-east): the trunk's top swings with slow gusts rolling over the island
  and carries its crown, each frond lifts, falls and is pushed along the wind more toward its tip, its leaflets flutter
  each its own; the shadows sway with them.
- **Under the far crowns** the floor is their shade and their seedlings (a dark green); the ground's canopy colour is
  only past 2.3 km.
- **The lighter path** (fine.js's plain, a person's own lighter page, a phone): no whole palms, cards to 40 and 100 m,
  far pictures of 64 texels, the far forest to 1.8 km.
- **Nothing is fetched.** The frond's picture (1,024 x 256) and the crowns' pictures (2,048 x 1,024, twice) are made on the
  GPU when the island is first come to, in 12 ms; the far forest is planted a 640 m square at a time, nearest first, at
  most 4 ms a frame (92 ms in all).

**What changed in the look** (before and after sheets: the scratch folder `island-real/pr3`): palms that read as the
island's own (their arch, their hanging leaflets, their grey ringed trunks, their dead fronds), of every height;
backlit fronds that glow at golden hour; palm shadows that sway; and from 300 m up, or from across the lagoon, slopes
that are palm forest crown by crown instead of a green colour.

**What is rough:**

- **The cost** (below; part by part in "The island's frame time", above): about 8 ms of the GPU's time a frame at the
  pixel cap at the forest edge, 5 ms from 300 m up. It is in the pixels: the cards 2.8 ms at the forest edge, the far
  crowns 2 to 5 ms, the whole palms up to 2.4. The shadow maps draw 0.8 to 1.2 million triangles each, but all three
  together cost under 0.6 ms: the whole crowns' cards in the second and third maps, fewer whole palms by their
  instances' bands, and the far crowns' squares cut to what their pictures show were each tried there, and none pays.
- **The forest is a park near the eye**: one palm to each 68 m^2 (life.js's 7 m cells) and nothing under them; the
  island's own forest is denser, with seedlings and ferns everywhere. No banyan, no screw pine, no ground cover yet.
- The far crowns' coverage is taken as layers, 1 - (1 - c)^4 (a crown far off is many fronds overlapping): chosen by
  eye, not measured; the far forest has no shadows of its own beyond the thinning of its key light; two crowns pictured.
- The hand-over patterns at 22, 50 and 120 m can be seen as a fine speckle on a palm passing through them.
- The contact sheet's after column was drawn before the second look's fixes (the arch, the curtains, the sheaths, the
  glow); `island-real/pr3/second-look.jpg` has two views after them.

**Measured** (24 November 2026, the M2 MacBook Air on BATTERY, headless Chromium on the Mac's own chip, the GPU's own
timer round each frame, this branch against main at the same view, two alternations each; on mains power the Air runs
faster and these want measuring again there): at 2,940 x 1,912, the pixel cap, the forest edge at noon 23.9 and 24.0 ms
(main 16.0 and 16.0); the slopes from 300 m up 33.2 and 32.4 (27.7 and 28.4). One frame among the palms draws 1.61
million triangles in 88 calls; 779 palms stand within 170 m of the body there, 40 of them whole. `npm test`: 2,515
checks, all pass (`test/plants.test.mjs` 6 new: the palm's numbers against the botanists', its leaflets hang, the far
forest plants the near forest's palms, the shaders' numbers are the modules'). The GPU smokes were not run on battery.
On mains power the next day (the speed pass, "The island's frame time", above, alternated in one run): main at the
forest edge 23.6 and 23.8 ms, at the slopes from 300 m 31.0 and 31.3; with that pass's land split, 22.0 and 21.9, 29.7 and
30.4.

### The island's sea and lagoon, to standard (23 November 2026)

The second of the four parts the island is being brought to standard in (the ground and its light; the sea and the
lagoon; the island's own plants; the rocks and the beach's life). The sea had been one flat sheet coloured by the depth
under it, with white bands painted along the depth's contours, its edge the 16 m triangles' straight line; under the true
sky in civil twilight it came out an electric cyan ([`src/game/island/sea.js`](src/game/island/sea.js) and
[`water.js`](src/game/island/water.js), new; `terrain.js`, `island.js`, `ground.js`, `sky.js`).

- **What the water is.** Clear oceanic water, at the sky's own three wavelengths: pure water's absorption (R. M. Pope and
  E. S. Fry, 1997) and scattering (A. Morel, 1974, as R. C. Smith and K. S. Baker tabulate it), with what 0.1 mg of
  chlorophyll a cubic metre brings (the algae, after Prieur and Sathyendranath; dissolved matter; particles after Gordon
  and Morel, backscattering after Morel 1988). The light it gives back is Z. Lee et al.'s fit to radiative transfer
  (Appl. Opt. 38, 3831, 1999): the water's own light and the floor's, each as far as it carries down and back up, and
  what the surface lets out. Deep, it gives back 0.70% of the blue light falling on it (per steradian), 0.16% of the
  green, 0.03% of the red: navy. Over the lagoon's coral sand two metres down, 6.0% of the green and 5.5% of the blue,
  2.5% of the red: turquoise, bluer as the floor falls away, the deep blue past the reef's drop. Sand under a film of
  water gives back 0.49 of what it does dry, where the ground's wet beach (Lekner and Dorf) is 0.45: the two drawings
  meet at the water's edge.
- **Its light is what falls on level water**: the Sun's and the sky's by day, the twilight's blue, the Moon's (sky.js
  hands it on under the true sky; with the switch off, the present sky's named lights). A twilight sea is lit by the
  twilight, and its colours are the twilight's.
- **The surface.** Fresnel's equations for seawater (2.1% straight down). The sky in it is the wrapped sky along each
  reflection, blurred as much as the slopes under the pixel spread it: the Earth's shadow, the afterglow, the Moon's sky.
  The facets an eye sees most of lean toward it (a Gaussian sea's facets weighted by the area each turns to the eye: by
  1.25 times the slopes' spread at a graze; B. G. Smith's shadowing, taken as E. Bruneton, F. Neyret and N. Holzschuch's
  ocean lighting takes it, 2010), so from a beach the sea a few hundred metres out reflects the sky from well above the
  horizon, and less of it, and shows the water's own blue. The key light's glitter is C. Cox and W. Munk's (1954): every
  facet a mirror, their slopes spread about the surface's own by what the pixel cannot hold (their mean square slope for
  the day's wind, less what the bands draw), so the Sun's glitter path and the Moon's path come out of the slopes; the
  land, a palm or a ship shades them.
- **The waves.** The wind's sea: 6.5 m/s from the south-east (the trades) over 50 km of open ocean, JONSWAP's spectrum
  (K. Hasselmann et al., 1973; 1.0 m significant, 4.3 s), spread about the wind by M. Donelan, J. Hamilton and W. Hui's
  law with Banner's tail (as C. J. Horvath gathers them, 2015), drawn as J. Tessendorf's random sea (2001): each wave at
  its own speed (short ones feel the surface's tension), in three bands (squares of 250, 37 and 5.3 m, 128 waves a
  side), summed on the GPU each frame; the surface's lean sharpens the crests, and where it folds (the Jacobian) the
  wind's sea whitens. The swell: 1.5 m at 11.5 s from the south-west, nine long waves of nearby periods and ways (sets
  come out of their beats), the same on the CPU (`swellAt`) and the GPU. In the lagoon the swell is gone and the wind's
  sea is what a kilometre or so of fetch raises, calmer near the land the wind leaves. Toward the reef the swell turns to
  come in square to it (its crests follow the distance to the crest, their phase the integral of the wavenumber the depth
  gives them), stands higher as the water shoals (J. D. Fenton and W. D. McKee's dispersion, the root of the group
  speeds), and breaks where it would stand higher than 0.78 of the depth: white water behind each broken crest, a churn
  just inside the crest, thinning on into the lagoon, uneven along the reef, harder in the sets. The west reef faces the
  swell and takes it whole; the east reef faces the wind's sea and takes that.
- **The reef's map** (`seaMap`, made once as the island opens, 0.1 s): the lagoon is the island's own, by
  lordhowe-build.mjs's rule (the water inside the island's hull, within 1.4 km of the shore, north of its south end:
  10.98 km², the shape says 11.03), its edge the reef's crest; for every point, how far outside the crest, the swell's
  phase there, how far from dry land, how square it faces the waves.
- **The floor seen through it.** The eye's line, bent at the surface by its larger waves (the finest only blur the
  floor), meets the floor (two steps over the grid's heights); the floor there is drawn plainer than the land, since it
  is seen through water: coral sand, its patches of rubble and coral heads, the reef's crest and face in rubble, steep
  floors in rock, the water in its pores; lit as the land is (the land's own shadow, the shadow maps) and through the
  caustics: where the light that falls on the floor came into the water, the short waves' curvature gathers it or
  spreads it, 1 / (1 + (1 - 1/n) H div s), strongest a metre or two down.
- **Where the water meets the beach.** The swash runs up the beach and back (the swell's bores where the reef lets them
  through, the lagoon's small waves elsewhere), each stretch of beach out of step with the next and no two alike: the
  land under it is drawn as under a film of water, the sand's own ripples in its edge, lace at its front as it runs up;
  above it the sand is wet as high as the swash reaches. The waterline is drawn per pixel, not along the 16 m triangles.
- **What stands in the water** (a body wading, a ship's hull) shows its part under the water through the water's own
  light; the sea is not drawn over it (a stencil mark).
- **How it is drawn.** One drawing for the sea: the sheet round the eye (38,400 points, a sixteenth of the distance
  apart near the eye) moved by the swell, the swell at the reef and the largest band, drawn with its own material, the
  seabed and the surface in one shader and the surface worked out after the light (a first version held the land's whole
  splat and the surface at once and took 122 ms a frame over the lagoon from 50 m up); the land's cells only where they
  stand above the water or meet it (to 1.5 m down), drawn before it, so the GPU skips the sea under the land. The bands'
  inverse transforms in two passes, each a whole direction at once (fourteen radix-2 stages took 4.4 ms a frame on the
  M2: a tile-based GPU pays for every pass; the two take 1.3).
- **The lighter path** (a phone; fine.js's plain): one band of the wind's sea made once on the CPU and slid two ways
  across itself; no caustics; the same water, swell, reef and swash.
- **Nothing is fetched.** The sea is numbers and shaders.

**What changed in the look, and why** (the before and after sheets are in the scratch folder `island-real/pr2`;
luminance below is the picture's own, linear, from the screen's colours):

1. **The lagoon is turquoise over its sand, blue over the reef's drop, navy offshore**, out of the water's optics, not
   painted: from 300 m up at noon the lagoon went from sRGB 132, 226, 224 (painted aqua) to 93, 174, 173, the open sea
   from 115, 155, 195 to 84, 101, 140.
2. **Civil twilight reads as twilight.** The electric cyan's cause: the old sea's colours were painted bright (its deep
   blue gave back, as a radiance, ten times what deep water does, its shallows four to five times) and lit by the
   twilight's blue light, shown to an eye adapted to the dim scene. From 150 m up with the Sun 3.7 degrees down, the
   lagoon in the foreground was 72% of the luminance of the sky 10 to 25 degrees up (sRGB 101, 176, 232) and is 39%
   (82, 132, 177); the deep sea at the horizon 93% of that sky and now 69%. Off the east coast at moonrise (Sun 3.1
   degrees down), the sea under the eye went from 44% of the sky 10 to 30 degrees up (93, 120, 168) to 23% (74, 83, 118).
   (The lagoon stays brighter than deep water would: its floor is white sand two metres down, which gives back a
   twentieth of the light even through the water.)
3. **The open sea from a beach is darker than the sky over it.** From the east beach at noon, the sea past the reef was
   107% of the luminance of the sky just over the horizon (136, 175, 201) and is 55% (90, 127, 165), a deep blue band.
4. **The water meets the sand**: a clear film, the sand through it, a line of lace that runs up and back, wet sand above.
5. **The Sun's glitter and the Moon's path** are the slopes' own: a broad path at golden hour from 50 m up, the Moon's
   broken into the wavelets that carry it.

**What is rough, seen in the pictures:**

- **The surf is the swell's own model**, its crests following the distance to the crest: white water where it would
  break, behind each crest and into the lagoon, but no curling lip or plunging face. From 300 m up it reads as a reef's
  surf; from a beach 250 m off it is a thin white line.
- **What the sheet carries**: the swell, the swell at the reef and the largest band of the wind's sea; the two smaller
  bands only shade it (a program has sixteen texture units in all, and the sea's drawing uses fifteen). A body, a ship
  does not heave with the swell: their sea is still the flat one (nothing else changed).
- **The water reflects the sky, not the island**: no mountain in the lagoon's mirror yet.
- The wind's sea repeats every 250, 37 and 5.3 m: from 300 m up its pattern can be found in the open sea if looked for.
- The caustics come from the finest band only (the net a metre or two down); the larger chop's deeper focus is not in
  them. The floor under the water takes the 16 m triangles' own normals.
- The twilight lagoon stays a fairly saturated blue: its white floor two metres down under the blue light (Colin's eye).
- With the switch off the sea is the same physics under the painted light: from the beach the lagoon is paler, a grey
  turquoise, than the old painted aqua.
- The algae's spectral shape at the three wavelengths is chosen from their mean curve (T-II); at 549 and 611 nm pure water
  dominates either way.

**Measured** (23 November 2026, the M2 MacBook Air on mains power, headless Chromium on the Mac's own chip, the GPU's own
timer round each frame; this branch against main at the same views, two alternations each, because a fanless Air under a
long run warms by 2 to 5 ms; main is in brackets). At 2940 x 1912, the pixel cap: the beach as played 17.5 and 17.2 ms
(15.9, 15.7); the lagoon's shore 22.8 and 23.1 (19.3, 19.6); the forest edge 16.1 and 17.2 (14.0, 19.7); Lidgbird's cliffs
from 300 m up 27.3 and 30.2 (23.3, 27.3); the lagoon from 50 m up 31.9 and 30.9 (31.1, 27.1); the lagoon and its reef from
300 m up 35.1 and 34.0 (30.3, 31.0); the open sea off the east reef 6 m up, the screen half sea, 24.3 and 32.6 (20.2,
25.5). So the sea costs 1.5 to 4 ms a frame at the cap where it is part of the view and about 5 ms where it is half of it;
fine.js does what it is for where the frames are long. Its parts, measured in one page against themselves: the bands'
transforms 1.3 ms (fourteen radix-2 passes had taken 4.4); the surface over a screen of open sea about 7 ms, the seabed
under it about 5 (the old sheet took about 7 for both); the swash on the land nothing measurable. The lighter path at 1470
x 956: the beach 5.4 and 3.9 ms (3.9, 3.7), the lagoon's shore 5.3 and 5.3 (4.4, 4.6), the lagoon from 50 m up 14.2 and 7.6
(7.5, 6.9), the open sea 5.5 and 5.7 (4.2, 4.3): a steady sixty. A phone's size, 780 x 1688 (touch, the lighter path, on
this Mac's GPU): 4.4 and 4.2 ms (4.0, 4.3), 5.4 and 5.8 (5.0, 4.9), 6.6 and 5.9 (6.0, 5.8), 5.1 and 5.3 (4.4, 4.6). Made once
as the island opens: the reef's map 0.1 s, the starting sea 15 ms. `npm test`: 2,509 checks, all pass (`test/sea.test.mjs`
13 new: the water's optics against what clear ocean water gives back, the lagoon's colours, the film and the wet beach,
Fresnel, the transforms against a plain sum, the spectrum, the swell, the shoaling, the reef's map against the island's
lagoon, the shaders' numbers; on main the suite had stopped at the Moon's checks, which pinned the README's latest line,
and so never reached the ground's: fixed here). The GPU smokes: island 15, build 39, ship 39, light 23, fight 35 checks,
all pass, no warnings.

### The island's ground, to standard: what it is made of, and its light (23 November 2026)

Colin, 22 November: "the ultimate goal is the most realistic game ever made", Jedi: Fallen Order's detail the floor,
"i would FAR prefer quality over quantity", and the island brought to a general standard before the world goes further
out. This is the first of the four parts of that (the ground and its light; the sea and the lagoon; the island's own
plants; the rocks and the beach's life). The ground had been flat colour: three colours and a noise
([`src/game/island/terrain.js`](src/game/island/terrain.js), new; `island.js`).

- **What it is made of.** Seven scanned surfaces from Poly Haven (polyhaven.com, CC0: no rights reserved; credited all
  the same): coral sand (`aerial_beach_01`), the lowland grass (`leafy_grass`), the palm forest's leaf litter
  (`forest_leaves_03`), weathered pitted rock (`rock_3`), the cliffs' fractured basalt (`dark_rock_02`), the shore's
  pebbles and rubble (`low_tide_rocks`), and a 50 m aerial scan of a rock face with plants on its ledges for the
  cliffs seen from far off (`aerial_rocks_02`). Each is graded, channel by channel in linear light, to what the
  island's own ground reflects (coral sand 0.53, its basalt 0.09, weathered rock 0.13, grass 0.11 with its green
  twice its red, litter 0.08); their scanned shape, height, roughness and occlusion are kept
  (`scripts/island/ground-textures.py`; `src/game/island/ground/ground.json` says what each came from).
- **Which one, where.** life.js's `cover()`, the rule the palms grow by, with its own noise made once on the GPU from
  the same hash: so a palm stands on forest floor and the grass flats are where they were. Beach under 2.9 m; forest
  floor up the slopes to 42 degrees (the mountains are forested to the foot of their walls), weathered rock to 46, the
  basalt walls past that; the mist forest's moss over 640 m; under the lagoon the same sand with patches of rubble.
  The two a pixel is most made of are blended by their scanned heights (sand fills between pebbles, rock stands out
  of the litter), not faded into each other.
- **Near and far.** Each scan is read at its own size near the eye (a 2 m scan over 2 m: a leaf is a leaf at the
  feet) and five to eight times larger past 45 m; walls and steep rock are read from the two sides they face; past
  40 m (cliffs) and 60 m (rock) the large aerial scan gives the walls its ledges, cracks and plants (the plants as the
  island's own dark green, the rock keeping the basalt's colour), with vertical streaks; every large-scale read is
  drawn slowly aside by the island's own noise, and the land's sky share darkens its gullies, so nothing lines up into
  a grid from 300 m; past a kilometre the large scan gives way to its mean.
- **The forest past the palms** (life.js draws them within 170 m of the body) is a field of the canopy's colour
  (dapples, clumps, regions) until the plants' part brings the trees themselves.
- **Wet at the water.** A strip at the waterline is darker by how porous each surface is (sand to 0.45 of its dry
  albedo: Lekner and Dorf's water film), smooth and glossy where the swash reaches, held close to the sea on the
  nearly level lagoon beach; spray darkens the low rock to 2.6 m.
- **The light.** Under either sky the key light is shadowed three ways:
  - **the land's own shadow**: for every 16 m point of the grid, how high over the ground the land toward the light
    cuts off the Sun's disc's lower limb and its upper limb (a march on the GPU over the same triangles the land is
    drawn with, made again a band at a time as the Sun moves). A mountain's shadow has the penumbra the Sun's half
    degree gives it at that distance (9 m a kilometre off), and anything at any height, a body, a palm's crown, a
    ship, is in it or out of it by its own height;
  - **shadow maps round the eye** for what stands on the land (to 15, 60 and 220 m): depth maps read with the GPU's
    own comparison, the nearest round the view and the others round the eye (drawn again only when it has moved four
    of their texels, the light has moved, or every second and sixth frame for what moves), the palms planted nearest
    first so a map draws only those whose shadows can reach it. The land casts into none of them: its shadow is its
    lines, sharp to the metre at golden hour without the acne a map of a 16 m grid draws;
  - **the sky's share**: how much of the sky each point sees past the land round it (GTAO's integral over the
    heightfield, sixteen ways, out to a kilometre), made once, with each scan's own occlusion, on what the sky and the
    wrapped sky give, not on the Sun. Baked from the heightfield rather than drawn from the screen each frame: one
    read a pixel.
- **Under the true sky** the ground takes its light as everything else does (sky.js: the Sun through the air, the
  sky's fill, the air between the eye and the land), and now the whole of the wrapped sky's (it took 0.35 of it).
  **Under the present sky** (the switch off) it is the same ground, its colours raised by 0.15 because that light was
  painted for brighter ones, and its named lights cast the same shadows.
- **The lighter path** (a phone, a coarse pointer on a small screen; or fine.js's plain): the 512 maps, one scale read
  from above, two shadow maps.
- **What is fetched.** 12.3 MB for the island's ground (two KTX2 arrays of seven layers: ETC1S colour and height, UASTC
  normal, roughness and occlusion), only when the island is first come to, transcoded off the page's thread to what
  the GPU reads (BC7 and ASTC on the M2), kept for the page; a phone's set 3.1 MB. Until they come, each surface's
  mean colour. three r160's KTX2Loader with three r187's Basis transcoder (Binomial's, Apache 2.0), in a worker loaded
  from a file of the site's own ([`basis-worker.js`](src/game/island/basis-worker.js), made by
  `scripts/island/basis-worker.mjs`): a worker made from a Blob keeps the page's content policy, which allows
  WebAssembly but no evaluated strings, and the transcoder's bindings evaluate strings. The page's policy is
  unchanged.

**What changed in the look, and why** (the before and after sheets are in the scratch folder `island-real/pr1`):

1. **The ground has the grain of what it is at every distance**: leaves underfoot in the forest, ripples in the
   sand, pebbles at the shore; from 300 m up the cliffs are walls with ledges and plants and the forest a canopy.
2. **Things cast shadows**: the palms on the sand and the litter, the body under itself, a building on the ground,
   the mountains on the land at golden hour.
3. **The cliffs are dark grey-brown basalt**, not beige: measured in the pictures, the wall at 50 m in the afternoon
   Sun went from sRGB 163, 154, 125 (saturation 0.17) to 126, 130, 109 (0.08), and from 300 m up from 188, 167, 142
   (0.26) to 148, 142, 129 (0.08).
4. **The sand is coral sand's warm white**: dry, at noon under the true sky, 233, 223, 202 where it was 213, 207,
   170; it had mirrored the sky at its scan's 0.61 roughness and read grey (each surface now has a roughness floor).
5. **The mountains are forested up to their walls**: the old rule made everything past 38 degrees bare rock.
6. **With the switch off the island keeps its brightness**: the same ground under the painted light.

**What is rough, seen in the pictures:**

- **The frame time at the pixel cap** (below): the ground costs about 2.5 ms of the GPU's time a frame at 2940 x 1912
  over main; main itself takes 13.6 ms at the beach as played and more at some places. (25 November: the land's level
  triangles are now drawn with a smaller build of its material, 0.55 to 1 ms of it back: "The island's frame time".)
- Steep rock at 200 to 400 m shows the basalt scan's strata repeating every 13 m in rows (read as lava flows, but
  regular); the canopy past the palms is colour, not crowns; the large aerial scan's plants are one green.
- (The wet strip's swash and the waterline drawn per pixel came with the sea, below.) The palms' sway is not in their
  shadows (the plants' part).
- Ball's Pyramid has no land shadow of its own (its grid is not marched); on the lighter path the cliffs are read
  from above only and have no large-scale face.

**Measured** (23 November 2026, the M2 MacBook Air on mains power, headless Chromium on the Mac's own chip, the GPU's
own timer round each frame; numbers from runs alternating main and this branch at the same view, because a
fanless Air under a long run warms by 2 to 5 ms): at 2940 x 1912, the pixel cap of a full 1470 x 956 window, the GPU's time per frame (two alternations each, branch against main): the beach as played 16.5 and 16.5 ms against 13.6 and 13.5; the lagoon's shore, half of it sea, 20.0 and 20.1 against 17.2 and 16.9; the forest edge 15.0 and 16.7 against 12.6 and 13.1; the foot of Lidgbird's cliffs from 50 m 18.8 and 17.3 against 13.8 and 13.9; the cliffs from 300 m up 19.9 and 20.8 against 15.1 and 15.9. So the ground costs about 3 ms a frame on the level and 4 to 5 ms where the land is steep, and at the cap it does not hold 60 a second on this machine (main itself does not at the shore). Its parts, measured in one page against themselves: the shadow maps 1.3 ms (the passes' fixed price and the lookups: drawing all three at 1024 cost the same; with the palms culled to those whose shadows can reach it the nearest map draws 72,500 triangles in 39 calls), the second surface at a blend line 1 to 1.5 ms (most of it the shader's size, not its one read), the large face 0.6 ms at the beach, the canopy nothing measurable; anisotropy 1, 2, 4 or 8 the same. fine.js does what it is for: where the frames are long it steps the pixels down (a step of 0.875 is a quarter fewer pixels). The lighter path at 1837 x 1195: 4.6 to 6.3 ms, a steady 60; a phone's size, 780 x 1688 (the lighter path, on this Mac's GPU): 3.5 to 4.4 ms. Made once when the island opens: the sky's share, the control texture and the land's lines, each about 3 ms of the page's own thread (then the lines a band of an eighth a frame as the Sun moves); the maps arrive in 0.5 to 0.8 s, and on coming back to the island they are already there. `npm test`: 2,496 checks, all pass (`test/ground.test.mjs` 7 new). The GPU smokes: island 15, build 39, light 23, ship 39 checks, all pass; fight 35 of 35 (a first run missed one, its torch's wall finding no bot, in the void this does not touch). To the island and back to the void and back: no draw fails, the body drawn.

### The true sky over the island, its third part: the Moon (22 November 2026)

The third of the true sky's four parts ([`SOLAR.md`](SOLAR.md) "Step 2, third part" has the method and the numbers).
**Behind the same switch** (`?sky=true`), and nothing changes without it.

- **The Moon is a sphere with its face**: NASA's CGI Moon Kit (NASA's Scientific Visualization Studio, CGI Moon Kit,
  svs.gsfc.nasa.gov/4720: LRO LROC WAC and LOLA data, NASA/GSFC/Arizona State University), the albedo on the Moon's own
  measured scale and LOLA's relief, turned by the IAU's rotation from the clockwork: its librations and tilt are the real
  ones, and from Lord Howe it is "upside down" to a northern eye (Tycho at the top of the full Moon at midnight).
- **Lit as the Moon is**: the lunar light law (a full Moon as bright at its limb as at its middle), its whole light the
  clockwork's magnitude law (within 0.002 mag at full; the waxing Moon a little brighter than the waning, as it is), its
  craters' floors in long shadow at the terminator and peaks lit past it, the Earth's light on its dark part (the ashen
  light beside a crescent), dimmed, reddened and flattened low down.
- **Seen as an eye sees it**: the face, not a white blob; its brightness against the night grows as the cube root of its
  light (Stevens' law), its face in proportion, its glow a soft ring the disc stands clear of.

**Rough, seen in the pictures**: from 150 m up in civil twilight the island and the sea came out an electric blue (on
main too: not this part's; the sea's part found the cause and fixed it, above); the face through a telescope forty times narrower is a little soft (the relief is 10.7 km a
texel); the ashen light at the first quarter shows faintly through a telescope where the eye's glare hides it as played.

### The true sky over the island, its second part: the night (22 November 2026)

Colin, 22 November, as the first part was looked at:

> the ultimate goal is the most realistic game ever made

with Jedi: Fallen Order's detail as the floor, and "i would FAR prefer quality over quantity". The night is the
second of the true sky's four parts ([`SOLAR.md`](SOLAR.md) "Step 2, second part" has the method, the sources and
the numbers); this is what it is in the game.

**It is behind the same switch, and off.** `?sky=true` as before; without it nothing has changed for anyone, and the
page fetches none of the night's files either (the catalogue, the Milky Way's texture, the numbers): they come with
the sky's own file, and only when the island is come to with the switch on. `&stars=light` beside it draws the stars
as a camera would record them, for comparing.

- **The stars**: all 9,096 of the Yale Bright Star Catalogue (D. Hoffleit and W. H. Warren Jr., 1991), every star
  the eye can see, where they stand over Lord Howe Island at the world's clock's instant (within 0.05 arcsec of the
  IAU's own library, ERFA, before the screen's pixel of two arcminutes), as bright and as coloured as they are,
  dimmed and reddened toward the horizon by the same air as the Sun, twinkling more the lower they are. Crux, the
  Pointers, Canopus and Achernar are where they are; the planets too, where the clockwork has them, steady.
- **How they are shown**: by the eye. A star is drawn by how far above the eye's own threshold it stands against the
  sky behind it (Schaefer's fit to Blackwell's measurements), so in twilight they come out one by one in the order
  an eye finds them, the brightest first (on 15 April 2026 Sirius with the Sun 0.4 degrees up, Canopus as it sets,
  then Rigel, Procyon, Betelgeuse); a bright Moon or a lit torch puts the faint ones out; faint stars are white and
  only the bright ones show their colour. Each is laid over the pixels round its true place so that it neither
  swims nor flickers as the eye turns.
- **The Milky Way and what the eye cannot resolve**: NASA's Deep Star Maps 2020 (NASA/Goddard Space Flight Center
  Scientific Visualization Studio; Gaia DR2: ESA/Gaia/DPAC), put on the catalogue's own scale, so its clouds, its
  dark lanes, the Coalsack and both Magellanic Clouds stand as bright against the sky as they do.
- **The night's own glow**: the zodiacal light (Leinert's measured table; the Gegenschein opposite the Sun), the
  airglow (its brightness and its faint green worked out from the lines the upper air gives), and the air's
  scattering of both, which brightens the sky toward the horizon. A moonless sky is never black: 2.2e-4 cd/m2 at the
  zenith at midnight on 15 December 2026 (21.8 mag/arcsec2, a natural dark sky), and a thousandth of a lux on the
  ground, enough for silhouettes.
- **The Moon's light**: from its phase and magnitude (the clockwork's), on the land (it is the key light whenever it
  is up and the Sun is not), in the air (the moonlit sky, by the Sun's own method with the Moon as the light, its
  aureole round it), on the sea (its glitter), with the eye's glare round it. Its disc is plain for now: its true size,
  place and phase, lit as a sphere; its face and earthshine are the next part.
- **The eye at night**: as it darkens, rod vision: colour goes and a blue stays (the Purkinje shift, Jensen et al.'s
  method). It adapts to the night in a few seconds, as the first part's eye does (the real eye takes twenty minutes,
  which a game cannot ask), and not completely: rods never adapt all the way (Hunt's model), so a moonless night is
  drawn darker than a moonlit one, its level at 0.9% of white where a full Moon's is at 3.5%.

**What changed in the look under the switch, and why**:

1. **After twilight there is a night**: where the first part went black, the sky is now a dark grey leaning blue with
   the stars and the Milky Way in it, the land a silhouette against it.
2. **Everything under the switch passes through the Purkinje shift** as it darkens: by day it does nothing; at dusk
   the colours fade toward blue-grey (the twilight arch keeps some of its orange, the land loses its green).
3. **Under the Moon** the island is lit from where the Moon is (the rooms' patches of light too), bluish-grey, and the
   sky is a lighter blue; the Moon wears a glare.
4. **The key light can be a planet** on a moonless night (Venus or Jupiter): faint, a few percent of the sky's.
5. **Venus can be found by day**, as it can in life: at noon on 21 November 2026 it stands just over the eye's
   daylight threshold, a faint point 51 degrees up, where the first part's noon had nothing.

**What is rough, seen in the pictures:**

- **A moonless night is dark**: the sky at about 1% of white, a dark grey leaning blue-violet (the rods' colour, the
  mean of Jensen et al.'s ten paintings), the white sand under starlight half that, the forest and the rock nearly
  black. `&ev=1` shows one stop brighter, for judging. The sand's painted colour gives back 65% of the light, a little
  more than coral sand's 50 to 60%.
- **The Milky Way is as bright as it is**: its brightest cloud four times the darkest sky (4.5 in the light, 3.97 drawn,
  the rods seeing its yellow light a tenth less). There, but not the long-exposure photograph people remember: the
  sky away from it holds the airglow and the zodiacal light, which a photograph of it usually takes out.
- **The faintest stars are a few steps over the sky** on a dark screen: chosen so (the screen's threshold for a point,
  SOLAR.md), and lost on a bright screen in a lit room.
- **The Moon's disc is a plain lit shape** (the next part makes its face); no earthshine on its dark part.
- **The ring and the body stand in front of the sky**: the eye comes no closer than 2 m behind the body.
- **Nothing casts a shadow**, under the Moon as under the Sun.

**Measured** (22 November 2026, the M2 MacBook Air, headless Chromium on the Mac's own chip): the pixels hold what the chain says to within 2%; on 15 July at 22:12 the Sagittarius cloud by the galactic centre is 4.5 times the darkest sky 25 to 45 degrees from it and is drawn 3.97 times (sRGB 46 against 20); a moonless sky on the beach at 1.0% of white, the white sand at 0.45%, the same place under the full Moon 2.1% and 6.1%; toward the south celestial pole 573 stars stand 8 or more sRGB steps over the sky; frames 16.7 ms at the pixel cap with the switch on and off (33 ms at the 95th percentile at dusk under a gibbous Moon), the lighter path and a phone's size 16.7 ms; with the switch off no file of the sky's is fetched. SOLAR.md has the rest.

### The true sky over the island, its first part: the air and the Sun (22 November 2026)

Colin, 20 November:

> model the solar system as accurately as possible and make it explorable

and 21 November:

> ultra-high quality experience rather than quantity of output

The clockwork ([`SOLAR.md`](SOLAR.md)) says where the Sun is; this is the
first thing in the world tab drawn from it: the sky over Lord Howe Island at
the world's clock's instant, in real units, and the island lit by it. SOLAR.md
"Step 2, first part" has the method, the sources and the numbers; this is what
it is in the game.

**It is behind a switch, and off.** Add `?sky=true` to the page's address and
the island stands under the true sky; without it nothing has changed for
anyone, and the void is not touched either way. It stays behind the switch
until the night (the stars, the Milky Way, the planets) and the Moon are made
and looked at: as this part first shipped, after the end of twilight there
was nothing in the sky and the picture went black (the night is the second
part, above). Three more words for whoever is looking:
`&at=2026-11-21T07:10:00Z` holds the world's clock at an instant, `&ev=1`
adds stops to the exposure, and `&curve=none` (or `agx`, `aces`) draws the
picture with another curve than the one chosen. A page without the switch
fetches none of the true sky's files.

- **The clock** (`solar/clock.js`): the island runs on the real UTC clock, so in
  an American evening it is day there. One clock, read by everything; a later
  creative-mode dial will set it, survival never.
- **The air** (`solar/air.js`, `sky.js`): S. Hillaire's method (EGSR 2020),
  ported from the paper and his reference implementation, with the real air's
  numbers: the clear air to its measured depth and the standard atmosphere's
  thinning, a clean sea haze, the ozone layer. The Sun is 136,572 lux above
  the air on 21 November; on the beach at noon 113,000 lux arrive from the Sun
  and 14,800 from the sky; at the end of civil twilight, 2.8.
- **The Sun**: a disc of its true size (half a degree: about 17 pixels across
  in a full window at two pixels a point) where the clockwork sees it, darker toward its limb, dimmed
  and reddened by the air it is seen through, and flattened on the horizon (27
  arcminutes high and 32 wide when it stands a fifth of a degree up; measured
  in the picture through a telescope view, its height over its width is within
  0.002 of what the refraction predicts from 20 degrees up to 0.2). Round it,
  the eye's own veil, by how much of the disc is in sight: a palm's trunk or
  the body takes the glare away as it takes the disc.
- **The island lit by it** (`island/island.js`, asked with `sky: true`): the
  key light is the Sun through the air, the fill is the sky's own light on
  level ground, the haze is the air between the eye and each thing (every
  material that took fog takes it instead), and the sea shows the sky that is
  over it. The rooms' patches of sunlight, the ships' lit ports and the bodies
  take the same light (`view.js` hands it on). Torches and plasma keep their
  own.
- **The eye** (`solar/air.js`, `solar/daylight.js`), in two steps, both from
  Krawczyk, Myszkowski and Seidel's "Perceptual effects in real-time tone
  mapping" (2005). The eye is adapted to the brightness of what it looks at
  (a meter reads the scene: fifteen looks across the view, the middle counting
  most; it follows a brighter scene half-way in a third of a second and a
  darker one in under two), and a bright scene is drawn bright and a dark one
  dark, as vision takes them. Then one curve (Reinhard's, on the brightness,
  the hue kept) brings the world's range to the screen's: white sand in the
  noon Sun is held under white with its detail, and the sky, a sixth as
  bright, is still a luminous blue.

**What changed in the look under the switch, and why** (the pictures are in
the scratch folder's contact sheets; the painted sky is beside the true one,
in the same framing, at noon and with the Sun 20 and 5 degrees high):

1. **The picture has a curve now, under the switch.** The game drew what was
   past the screen's white as white, and painted its sky far above the land's
   own brightness. The true sky's light spans more than a screen holds: drawn
   with no curve and the land exposed as it was, noon came out a dark slate
   sky over a bright beach, as a camera with no film curve records it (the
   first pictures were made so; `&curve=none` still shows it). Three curves
   were drawn side by side from noon to dusk (three.js's AgX and ACES beside
   Reinhard's): AgX was flat and grey, ACES dark and hard, Reinhard's bright
   and clear. Reinhard's was chosen, by those pictures.
2. **The noon sky is the measured blue**, paler toward the horizon and
   whitish round a Sun that stands almost overhead: as played on the beach,
   facing south, the sky twenty degrees up is sRGB 118, 138, 177 in the
   picture (the model's own number for that look, to the unit), where the
   painted sky was 168, 198, 234; three degrees up the model gives 155, 170,
   191. A little deeper than the painted one, and it changes with the hour.
3. **The land is brighter than it was, and its shade deeper beside its
   light.** The lawn in the noon Sun is shown about twice as bright as under
   the painted light, because the eye's key draws a bright scene bright. The
   sky's real light is an eighth of the Sun's where the old fill was about
   half of it: a palm's trunk has a dark side now.
4. **The haze is the air's own.** Mount Gower from the lagoon's beach is a
   little bluer; Ball's Pyramid, 28 km off, keeps 18% of its contrast.
5. **The hour is the island's hour.** Dusk comes when it comes there, the Sun
   sets where it sets (west-south-west in November, over the lagoon), the
   twilight arch is orange under a deepening blue, and opposite the Sun, for
   the first quarter of an hour after it sets, the Earth's shadow stands
   blue-grey on the horizon with the pink band over it. Facing a low Sun the
   land goes dark against the sky, as it does.
6. **The three named lights (pale, dusk, night) do nothing on the island under
   the switch.** The sheet still shows them; the void still uses them.
7. **The sea is the colour of the sky over it**, gold toward a setting Sun.

**What is rough, seen in the pictures:**

- **Nothing casts a shadow.** The island never had cast shadows; under a low
  Sun their absence shows. Owed, as its own piece of work.
- **One curve for the whole picture.** With the Sun low and the eye on the
  land, the sky is pale: the land is then a tenth as bright as the sky, and
  the eye, which adapts place by place, is drawn here with one exposure.
- **The land's colours were painted for the old light.** Its grass gives back
  42% of what falls on it and its sand 65% (real grass 20 to 25%, coral sand
  about 40%), so in full Sun the lawn stands near the top of the curve and
  higher against the sky than a real island's does. Repainting it is a piece
  of work of its own.
- **The Sun's heart is white** well beyond its disc when it is high (the eye's
  veil): light, not a sprite, but the disc itself is only seen near the
  horizon, or through the probe's dark glass.
- **Things drawn in the screen's own terms keep their brightness** whatever
  the hour: the ring's glow at dusk lies on the sand like a lamp's.
- **After twilight, black** (as this part shipped): the night is the second part, above.

**Measured** (22 November 2026, the M2 MacBook Air, headless Chromium on the
Mac's own chip): at 2940 x 1912 (a full window at two pixels a point) a frame
takes 16.7 ms with the true sky, standing, walking, turning, facing a low Sun
and at dusk (two runs, the 99th percentile 16.8 ms), and the same without it;
on the lighter path and at a phone's size the same. The sky's own share is
about a tenth of a millisecond of the page's thread a frame and less of the
GPU's, and 0.6 to 0.8 ms more when the Sun has moved (every two seconds or
so); the two tables it reads are made once, in a third of a second, as the
island opens. Walked under it (the beach, inside a house, a ship's deck,
flying, the night) and back to the void: no console error, and nothing of the
sky remains in the void. **With the switch off nothing changed**: twenty
moments of the void, the controls, the island in its three lights, a house
and a ship, drawn by main and by this with the page's frames, clock and dice
held the same, are the same pictures (the only pixels that differ are the
page's own glass and arrows, which differ as much between two runs of main),
and the page fetches no file of the sky's. No phone's own chip has drawn it
yet. The contact sheets (day, twilight, rooms, phone, the Sun's disc, the
three curves) are in the scratch folder `solar/sky1`, with a note of what each
picture is.

### Colin's round of 19 November 2026

Having played it, in his words (the parts given to this session): "it'd be
nice if the character actually held the weapon in its hand instead of just
rendering it close to their hand. ... a prettier menu for all the controls --
dedicated unimat icons for each. when building, preview a blueprint/holograph
of where the item will be placed with an option to confirm placement -- always
prioritize the intersection of visual appeal and usability. if the ground is
not flat, instead of telling the user they can't build there, give them an
option to level the ground around it or build a flat platform to place the
building on top of." With two pictures: the torch floating beside the hand,
and the hint pill over the bottom bar.

- **The weapon in the hand** (done, 19 Nov, #162): each body has a fist
  (`bodies/common.js` bodyOf `grip`, a node in the right hand's own frame:
  fingers -y, thumb +z, palm +x; the octopus's is the tip of its right arm,
  pinned where a hand would be, `shape.js` pin) and takes a `hold` from the
  view (`view.js` holding: carry, reach along an aim, lift, closed; eased at
  12/s), laid over the stride's arm by `holdArm` (CARRY: the shoulder 0.42
  forward and 0.16 out, the elbow 1.08). `fight.js` IN_HAND says each weapon's
  axes in the fist's and the point of it that is held (checked right-handed by
  the suite); `combat.js` handOf answers the fist once the view has said it
  (`body.grip`), so arrows, embers, the flame, the lash and the ring's throw
  leave from it. The human's closed hand is `kin.js` HAND_GRIP
  (`mh_build.py` GRIP curls; the rest of kin.js regenerates byte for byte).
  Looked at: all five kinds with all five weapons, standing, walking and in
  use (the in-fist point within a millimetre of the fist every frame).
- **The controls sheet** (done, 19 Nov, #157): the controls in cards (moving,
  flying, building, ships, weapons, the eye and the sheet: `glyphs.js`
  GROUPS; an action added to `input.js`'s ACTIONS later may name its `group`,
  else it goes under "more", drawn as a key), each with its own glyph
  (`glyphs.js` GLYPHS, 24-unit drawings) poured in unimat by
  `mercury-buttons.js`'s `mount` when the sheet opens, kept across its
  redraws and let go when it closes. On a phone a control is two lines.
- **The hint** (done, 19 Nov, #157): measured, not guessed (`view.js` seatHint): 8 px
  clear of the chat bar, the grips, the air mark and the thumbs' buttons, or
  under the bar's rows on a phone.
- **The blueprint** (done, 19 Nov, #160): `blueprint.js` draws the kind's own
  drawing as light (one shader: a half-metre grid in the building's own frame,
  bright edges, a band climbing it) with its pad on the ground, where `view.js`
  plan puts it: out along the eye's way from the body (`PLAN`: nearest, as
  before, with the eye at rest; up to 26 m further as it looks up), its door to
  the body, turned an eighth at a time. `world.site` says what it would be:
  'up' (blue), 'steep' (amber, with what levelling and a platform would make
  of it), 'blocked' (red). Its hands are others': the cast places it, the
  board key turns it, the menu key leaves it, the whirl changes the choice;
  Enter, 1 and 2 too; the panel for a finger.
- **Uneven ground** (done, 19 Nov, #160): `plinth.js` (pure): each kind's PAD; a
  levelling (`levelFor`, `levelled`: the pad brought to the door's level, eased
  back to the ground over at most 0.55 rise to a metre of run, at most 12 m of
  earth moved) lives in `ground.flats`, so all that stands on the ground stands
  on it; a platform (`platformFor`, `platformBoxes`: a slab 0.12 m over the
  highest ground under the pad, its foot 0.4 m past the lowest, steps of about
  0.2 m down to the ground before the door, at most 12 m tall) is solid to the
  body, the eye and what flies, and dry. Either grows over GROW (1.4 s) before
  the building is begun (its clock starts that far back) and goes back as it
  comes down. Drawn: `island.js` lets the land's own triangles go where they
  stand above levelled ground (FLATS_CUT) and draws a mesh of its own over the
  pad and its edge; `buildings/plinth.js` the dressed stone in courses and
  flags.
  Rough, known: palms in a footprint show through the blueprint until it is
  built (they are cleared then, as before); two levellings whose eased edges
  overlap are each drawn from the tiles' ground, so where they meet the
  drawing is near, not exact; the sea's colour does not know of ground filled
  over shallow water; with the pointer held, the first Escape is the
  browser's (it lets the pointer go) and the second leaves the blueprint (the
  build key leaves it at once).

### The same round: ships, light speed, solid decks, keys

The rest of what he said that day:

> let's work on the world -- one thing i definitely noticed was that the larger the ship gets, the harder it is to move. i also have this idea that when holding spacebar, the speed should get exponentially faster until you reach the speed of light. obviously not really gonna work in our tiny simulated environment, but just give us a handy way to enter lightspeed travel for now -- like you can go as far as you want in any direction but once you release spacebar you'll just end up back at the island. also, the water levels definitely have a visual glitch. ships are able to be flown through and not stood on. ... double spacebar to drop down from flying would be nice. ... keyboard shortcuts for building, ships, and weapons. ... always prioritize the intersection of visual appeal and usability.

- **Every ship handles** (done). A bigger ship is weightier, never sluggish:
  faster across the water (it has its own length to cover), longer to its
  speed (1.0 s the skiff, 1.2 the dart, 1.6 the dhow, 2.0 the ark, 2.5 the
  carrier; the carrier took 10 s before), longer into a quarter turn (0.7 s
  to 2.7 s; it was 0.6 to 7.9), its turning coming on and going off at its
  `spin`, so it swings onto the way the eye looks and never past it; it slows
  harder than it speeds up, and let go at its speed every one is still within
  two seconds (1.6 s the carrier; it was 10). Speeds: skiff 24, dart 42, dhow
  30, ark 46, carrier 72 m/s (opened up 46, 96, 64, 110, 170).
- **The island's water** (done, with one thing not found). The sea was the
  last see-through thing drawn, so a flame, a glow or a pane of glass over the
  water was drawn under it (the torch's jet looked sunk); it is now the first.
  Its sheet was two triangles 120 km across; it is rings round the eye now
  (`ground.js` seaSheet: 96 round, 52 out, each 1.25 times the last, to 70 km;
  near the eye no triangle is wider than ten metres). His picture showed the
  lagoon's floor with no water over it at all (its coral heads, the dark
  blotches); that was not made again here (Chromium on Metal, on Apple's
  OpenGL and in software, at the arrival beach's shallows at dusk, standing
  and in the torch's jet). If it shows again: which browser, and where.
- **Lightspeed** (done; **changed the next day**: it is a ship's now, on its
  throttle, and it no longer comes home; see "Flight, done right" below. What
  follows is how it first was). Space still jumps, and held rises twice as high
  (3.0 m). Held on past the top (1.25 s from the press), the light gathers
  round the body for 0.4 s; let go then and nothing comes of it (it only hung
  a moment). Held on, the body goes the way the eye looks, steered by it (2.4
  rad/s; the eye's rest, a little down, flies it level), its speed from 40 m/s
  doubling every 0.31 s until seven seconds in it is the speed of light, and
  no faster. Deep space closes round the eye just beyond the body, the stars
  stream past in prismatic lines, and a line at the top says how fast (m/s,
  km/s, a share of c, the speed of light) and how far out (to light-years:
  past the Moon at 1.3 light-seconds, as far as the Sun at 8.3 light-minutes,
  Proxima Centauri at 4.24 light-years). Let go: home in 1.7 s along a line to
  where it set out, the streaks running back, the veil lifting. Flying, Space
  held climbs, and held on 0.8 s gathers the light too. The body itself goes
  no further than 2.4 km from where it set out (lifted 140 m as it goes, kept
  off the ground), so nothing is ever at a huge number; the rest is counted
  and drawn. Under a roof it does not gather. This is the handy way he asked
  for "for now"; the true light-speed journey (stage 7) waits for the solar
  system.
- **Two taps out of the air** (done). Flying, a second tap of Space within
  0.32 s of the first lets go of the air, and the body falls; slower taps keep
  it flying, and the tap that took off is never the first of a pair.
- **Ships are solid** (done). Each ship is boxes in its own frame
  (`ships.js` shipBoxes): the skiff's and the dart's hulls (its canopy and
  wings), the dhow's belly in 40 slices topped by its deck, its stern cabin
  (its roof holds the helm) and masts, the ark's spine (a walk along its
  crest), its dome's floor, its ring (a ring is the same turned, so it is
  solid standing still) and engines, the carrier's terraces narrowing in four
  steps to the prow, its masts, towers and engines. `world.js` solves a body
  against them in the ship's frame (a deck holds it up; a hull keeps it out,
  walking, falling or flying; the carrier's underside meets its head) and
  marks the ship it stands on (`s.on`); the view lets unflown ships drift
  before the body steps and carries one standing on a ship along, round and
  up with it (`carryOn`). Stepping off the dhow's, ark's or carrier's helm puts
  the body on its cabin roof, dome floor or top terrace. The eye keeps out of
  hulls too, except the one being flown. A ship's bob as it waits is its own
  (`s.bob`, `BOB`), so the drawn deck and the deck under the feet are one.
  Rough: the ark's ring is 16 boxes, so its rim is a little square to the
  feet; the hangar mouths are not yet ways in; arrows and the ring still pass
  through ships (only the body is kept out).
- **One key each** (done). The weapons on 1 to 5 (thread, bow, ring, bell,
  torch), the buildings on 6 to 0 (shelter, house, workshop, tower, hall:
  each shows its blueprint, and while one is shown that one instead, Enter
  puts it up), the ships on Y U I O P (skiff, dart, dhow, ark, carrier): the
  order of the bar's lists, which now show each item's key. Fifteen actions
  in `input.js`'s one table (`SHORT`; `DOES` says what each does), each in its
  card of the controls sheet with its own glyph, changeable like any other.
  While a blueprint is shown, only a building's key acts (its 1 and 2 are
  the blueprint's: level or platform).

### Flight, done right (19 November 2026, after he played #157-#164)

> remove necessity to be on the ground to call a ship, and for lightspeed travel i really only meant when you're in a ship -- and since spacebar moves the ship up, shift should be the speed button, not spacebar -- character flying spacebar means go up, shift means go faster. also, there shouldn't be any prevention 'walk to the ship's stern to board it' -- it should always just be about proximity to the ship -- as long as the character is close to the ship they should be able to board it. weapon holding looks pretty good. one note for exiting lightspeed -- instead of dragging the character back to a single location on the island, when you exit lightspeed, you should always continue going forward, and in front of you, there's the island. like, a globe. if you go too far in one direction you just end up on the other side of it. once our actual planets are built we won't really have to worry about that -- but it's helpful to have the correct animation and logic for smaller flat maps. ... also ships should be able to go straight up -- the angle of incline/decline seems quite limited, but it would be better if they could actually go up and down. and when they turn, the ship should rotate with it like a plane would. for speed -- let's actually do this right. when you hold down shift, speed should increase, and a throttle should show up which you can control with mouse -- but also, you should be able to hit digit to control speed -- 0 being lightspeed and 1 being just above the non-shift speed. also, make the thrusters point in the direction that the ship is moving, and for the giant carrier, perhaps add some to the bottom of the craft too. landing gear would be sick if you don't run out of limit

- **A ship is called from anywhere** (done, 19 Nov). On the ground, on the water, on
  a deck or in the air: in the air it comes to the body's height (its seat about
  level with the feet: `ships.js` placeShip) and waits there, hovering.
- **Boarding is nearness** (done, 19 Nov). `ships.js` shipGap: how far the body is
  from the nearest of the ship's solid boxes; within its `board` metres of any part
  of it (beside, over, under, on its deck), the board key takes the seat: the skiff
  3.2 m, the dart 3.6, the dhow 6, the ark 36, the carrier 260 (so each is still
  boarded from where it was called). Further off, the line says how far it is.
- **Space goes up, Shift goes faster** (done, 19 Nov). On foot a held jump only rises
  higher (3.0 m), and flying, a held Space only climbs: the light never gathers on
  foot any more (both of #159's ways in are gone). Shift is faster, on foot and in
  the air, as it was. Lightspeed is the ship's now (below).
- **Climb and dive, and the bank** (done, 19 Nov). Driven, a ship's nose comes up or
  down toward where the eye looks, 1.5 times as steep past the eye's rest (`ships.js`
  PITCH_GAIN), so the eye's furthest up or down is straight up or down; it comes
  round at its own turn a second (the skiff 2.6 rad/s, the carrier 0.7) and goes
  the way its nose points; let be, it comes level. Under way it banks into a turn as
  a plane does (tan of the bank = speed x turn / g) up to its own BANK (the dart
  1.3 rad, the skiff 1.1, the dhow 0.75, the ark 0.7, the carrier 0.55), never so far
  that its side would touch the water, and levels out of it. Its pilot is carried
  round with it (`posePoint`: the seat turned as the drawing is, three's YXZ; the
  figure turned the same about its feet: `view.js` tip). Nose up or down near the
  water, its stern or bow is what is kept clear. The drawings no longer damp the big
  ships' tilt and bank: what is drawn is what is flown.
  Rough: the decks a body stands on are level boxes (an unflown ship comes level, so
  they agree); a ship pointing straight up turns about the vertical where the eye
  turns (a rocket's roll).
- **The throttle** (done, 20 Nov). A ship has one (`ships.js` THROTTLE, `s.thr`):
  0 is its own speed, as forward drives it; 1 to 9 are each the same share
  faster than the last (1 is 1.32 times its own speed, 9 is 12 times: the skiff
  288 m/s, the dart 504, the dhow 360, the ark 552, the carrier 864); 10 is the
  light. **Shift held** opens it three notches a second (slower past 9, so the
  light is not come to by accident) and its gauge shows: a slim rail at the
  right of the room, its fill the throttle, `c` at its top. Let go, it stays
  where it is, and the ship flies on where its nose points with no hand on
  forward. **The digits set it**: 1 to 9, and 0 is lightspeed (aboard only: on
  foot the same keys are the weapons and the buildings, as before). **The
  mouse**: the wheel, a notch a click (a stroke stops at 9; one begun there goes
  on to the light), and a drag on the gauge with the pointer free. **Back**
  brakes: the throttle (and the light) to nothing. A ship comes to any
  throttle's speed as quickly as to its own, and slows from it as quickly. On a
  phone the gauge shows whenever aboard, under a finger. A controller's L3 opens
  it only while it is pressed.
  It is all in the one table (`input.js` ACTIONS): the throttle, its settings,
  lightspeed and the brake are rows said `as` other actions' keys (one key
  still does one thing at a time: `ABOARD`), shown in the sheet's ships card
  with those keys as they are now, each with its glyph.
- **Lightspeed is a ship's** (done, 20 Nov). At the throttle's top the light
  gathers about the ship (0.4 s), then it goes where its nose points, steered
  as ever, its speed doubling and doubling from the throttle's top until, seven
  seconds in, it is **the speed of light: 299,792,458 m/s exactly, in real
  seconds, and no faster**. His rule of 13 November stands ("they'll have to
  actually wait the time it takes for light to travel ... no skipping"): what
  the line at the top counts is the true way gone at that speed in real time
  (as far as the Sun takes 8.3 minutes), and nothing shortens it. On foot there
  is no light at all (`body.js` has none; aboard, `body.light` is the ship's,
  for the eye, the line and `light.js`, which draws the veil and the glow at
  the ship's size).
- **Out of the light, on forward; the map a globe** (done, 20 Nov). Any other
  throttle, or the brake, brings a ship out: it is not taken home. It flies on
  along its heading, level, its speed falling over 2.4 s to the throttle's, the
  streaks running on ahead and thinning as the veil lifts on what is in front.
  On the island, what is in front is the island: its flat map is a globe laid
  flat about its middle (`wrap.js`, pure). A ship that has flown at least half
  the way round (48 km, counted) has gone round, and comes out with the
  island's middle straight ahead on its own heading, 9 km off, between 250 and
  900 m up, closing at 1,500 m/s as the veil lifts and settling about 6 km out
  (seen: Mount Gower and Lidgbird ahead over the sea). A shorter hop is where
  it is. Flown or walked the slow way, 48 km from the middle is the far side:
  the body (and its ship) comes back in from the opposite edge going the way it
  was going, the island ahead; that far out nothing of the island is in sight,
  so the turn over is not seen. In the void there is nothing to come to: the
  ship only comes out no higher than 900 m.
  Numbers: in the light the ship itself goes no faster than 1,500 m/s and no
  higher than 60 km, and on the island nothing is ever further than 48 km from
  the middle; the rest of the way is counted and drawn, not travelled.
  **To take the globe out** when a place is a real one (the solar system):
  `view.js` calls `wrap.js` in two places only, `globe()` and `outOfLight()`;
  with those gone, the distance a ship counts in the light is simply how far it
  has gone. `ships.js` LIGHT.c is the one constant.
  Rough: a ship pointed up in the light and brought out is put back down under
  the veil (there is no space to be in yet); Ball's Pyramid, 28 km out, can
  drop out of sight behind a ship as it goes round; the eye's wheel does not
  zoom aboard (the keys do).
- **The thrusters point the way the ship is driven** (done, 21 Nov). What
  drives a ship is what holds it up and what sends it the way asked: `ships.js`
  `s.jet` is the way its exhaust goes for that, in its own frame: straight down
  as it hangs still, back and a little down under way (18 degrees at its own
  speed), astern at its throttle's top and in the light, down and aside as it
  rises or slides, astern in its own frame as it climbs nose up, never upward.
  Its nozzles turn no further from astern than its SWIVEL (the skiff's right
  down, the dart 1.2 rad, the dhow 1.0, the ark 0.75, the carrier 0.6) and
  swing there at 3.5 rad/s, not at once. Drawn (`ships/jets.js`): each engine's
  mount stays where it was, and a smaller ring gimballed in it carries the
  plasma, its glow and its streak (the dhow's eight pods turn together on a
  ring of their own).
  **Under the carrier**, eight thrusters let into its lowest terrace's
  underside hold it up (`s.lift`): at work as it hangs still, their hardest as
  it rises, eased as its speed carries it, least as it sinks.
  Rough: braking or backing, the nozzles do not turn forward (they stay astern,
  dim); the eye, looking up from under the carrier, stands close under its hull.
- **Landing gear** (done, 21 Nov). Every ship has legs (`ships.js` GEAR: three
  under the skiff and the dart, four under the dhow and the ark, eight under
  the carrier; `ships/gear.js` draws a strut, a brace and a foot for each,
  hinged under the hull). `s.gear`: they come down in 1.2 s when it is slow
  (under six tenths of its own speed) and its keel is within a few leg-lengths
  of the water or the ground, and fold back and are put away as it flies off.
  Down, it rides no lower than its feet: sunk onto the ground, it stands on
  them (the skiff's keel 0.45 m up, the carrier's 6 m).
  Rough: the feet do not find uneven ground one by one (the ship stands level
  over what is under its middle); the ark's legs are long stilts from its spine.

### The same day, later: the bar in glyphs, the world in liquid glass

> this bar still needs to be turned into glyphs, and any black/grey background or really background at all should always be liquid glass, transparent material.

(With two pictures: the bar of words on a near-black pill, and the hint "R
boards the carrier" on dark grey.)

- **The bar in glyphs** (done, 21 Nov). Each of its eight words is a glyph
  (`glyphs.js` BAR: survival a heart and creative a spark, drawn as the mode
  it is; the body a bust; build, bots, ships and controls as the sheet draws
  them; the weapons as the one in hand, `take_ring` and the rest; the
  societies as their stars, joined), poured in unimat by the rail's own
  `mount` (`view.js` pourBar: a bright floor and less of the glass let
  through than the sheet's glyphs, so it is silver on a pale sky as on the
  night; poured again only when the glyph changes, let go when the world
  closes). The word stays the button's name (aria-label, with what it does
  as its description) and is said by one tip (`.game-tip`, outside the bar: a
  glass inside a glass can only blur the glass): on hover, on keyboard focus,
  and to a finger, held (the long press says it and does nothing else) or
  tapped (it acts and says it a moment). The tip stands between the bar and
  the bright edge where the page's top band meets its hole, or just inside
  the hole when a list is open; a line it would stand on (a phone's hint is
  under the bar too) gives way for its moment. The bar is 42 px tall, so its
  open list ends above that edge; on a phone the eight stand in one row.
  **Never blank** (`view.js` lookBar): each glyph is looked at (a 12 px copy
  of its canvas; all of them 2, 4 and 6 s after the pour, then one a second),
  and one whose pour shows nothing twice running wears its own drawing until
  the pour is seen again. Why: under software drawing, starved, the whole
  page's metal was once lost and the bar stood empty of words and glyphs.
- **Liquid glass** (begun, 21 Nov): `styles.css` THE WORLD IN LIQUID GLASS,
  one recipe (`--wg-*`): clear, the picture through it blurred, its colour
  lifted and a shade deeper (deeper where a pane carries words, `--wg-see-ink`,
  than where it carries glyphs, `--wg-see`: so a white word reads over a pale
  sky or sand), a rim of light, a lip, a sheen, a soft shadow under it and
  round each word and glyph; where nothing can be blurred (Settings' glass
  off, no backdrop-filter) a smoke of its own (`--wg-fill`). On the bar (the
  void's and the societies'), its lists, the tip, the hint and the foes
  line. Looked at on the machine's own chip over the pale void, dusk, night,
  the island's sky, trunks and grass, with the glass off, and on a phone.
  Rough: how deep the glass is (`--wg-see` 0.8, `--wg-see-ink` 0.56) is a
  matter of taste; the glyphs are quietest over the pale void's mid-blue.
- **The rest in glass** (done, 21 Nov): the same recipe on the lightspeed
  line and the throttle's rail (their rim in the prism's colour), the
  blueprint's panel (its rim blue, amber or red), the thumbs' buttons, the
  health track, a toast in the world tab, and the societies' panes (who is
  near, a voice, a way, the hands, a name tag). The controls sheet is a
  deeper glass (`--wg-see-xl`) behind a thin unblurred veil, its cards glass
  on glass; the picture waits while it is open, so its blur is made once.
  The body sheet stands over a moving picture: it is the real glass only with
  Settings' glass fully on and on a wide screen (measured on the machine's
  own chip: 16.7 ms a frame with it and without), and as it was elsewhere.
  Rough: a phone's body sheet and the map's drawn sea are not glass; the
  societies' panes were changed by rule and looked at only as far as a
  guest's empty world shows them (the bar); the page's own frame and chat bar
  are not the world's and were left.

### The first place on the map: Lord Howe Island (17 November 2026)

Colin: "let's pick a random small island on earth, generate the entire
environment for it ... just the general shape and size and expected fauna of a
small island of your choice -- then add this island under the world settings
as a new tap called 'map". The island chosen is **Lord Howe**, 31.55 S
159.08 E in the Tasman Sea: a crescent, two sheer mountains at its south end,
a coral lagoon in its hollow, found empty in 1788 (so nothing on it needs
taking away to be the clean Earth the brief asks for).

- **Its ground is measured** (`scripts/island/`, `src/game/island/`): the AWS
  Terrain Tiles at zoom 13 (here SRTM, about 30 m apart), read without a
  library and laid on a 16 m grid in the game's frame (x east, z south). It
  comes out a crescent 11.7 km long. Mount Gower reads 851 m (it is 875),
  Mount Lidgbird 689 (777), Malabar Hill 183 (209), Mount Eliza 166 (147): the
  data trims summits. Its land comes to 18.9 km² where the island's own figure
  is 14.55: the data blurs the shore outward.
- **Its sea floor is made by rule**, because the tiles' sea is far too coarse
  to show a lagoon. The lagoon lies inside the island's convex hull, north of
  Mount Lidgbird's foot and within 1.4 km of the shore, shallow sand closed
  by a reef crest. Outside it the floor falls from the land and the reef to the
  shelf, about 45 m down. Mount Gower's cliffs drop into deep water. A low
  shore is drawn smooth (a blurred mask), and cliffs keep their drop.
- **Ball's Pyramid** is not in the tiles (they read 30 m where it stands
  551 m), so it is modelled from its published size, 28 km south-east, faint
  in the haze.
- **The body there**: it stands on the same triangles the ground is drawn
  with, walks up anything gentler than 50 degrees and is held at the foot of
  anything steeper, wades the shallows (rings on the water), and swims in deep
  water with its head out (2.2 m/s, a small kick for a jump). Cliffs are walls
  to run along. The eye keeps out of the hills; bolts stop in the ground.
- **Drawn** (`island/island.js`): the land coloured by what it is (palm
  forest's canopy, grass on the low flats, basalt where it is too steep, moss
  on Gower's top, a beach worked out per pixel from the true height); one sea
  whose colour is its depth (the lagoon's turquoise over its sand, blue to ink
  offshore), surf in thin lines along the reef and the shore, the sky and the
  sun's glitter in it; a sky with a real sun for the three lights; haze over
  the distance.
- **The map tab** (`island/map.js`, `menu.js`): the controls sheet now has
  two tabs, **controls** and **map**. The map offers the void or the island
  and draws Lord Howe from its own coast: its shallows, its peaks named, where
  a body arrives, where the body is now and which way it faces, 2 km to
  measure by, and an arrow toward Ball's Pyramid. Each place keeps its own
  buildings and where the body last stood.
- **What grows and lives there** (`island/life.js`, the numbers; `creatures.js`,
  drawn; each kind one instanced shape):
  - **kentia palms** grow on forest ground round the body, within 170 m. A
    7 m cell's own number decides whether a palm stands in it, so the same
    palm is in the same place every time. A few stand on the grass flats.
    Their crowns sway and their trunks are in a body's way.
  - **sooty terns** wheel in flocks over the sea off the north end, over the
    lagoon and off the south, and a band of them keeps over the body
    wherever it goes.
  - **red-tailed tropicbirds**, white with two red streamers, glide high
    along Gower's and Lidgbird's cliffs, never into them.
  - **woodhens**, found nowhere else, walk the forest floor round the body.
    A body standing still draws them to a few steps off, where they peck;
    a dash scatters them.
  - **green turtles** cruise the lagoon under its surface and come up to
    breathe, ringing the water.
- **Building and fighting there** (`world.js`, the two buildings' drawings,
  `combat.js`): a building put up on the island stands with its way in at the
  ground's height, on stone foundations carried down 1.6 m where the ground
  falls away under it. Where the ground rises behind it more than it can take
  (the house's piers lift it 0.45 m clear; the half-sunk shelter takes 0.55)
  or falls away more than its foundations reach, it is not built, and the game
  says which. Each building keeps its own height. The world takes every point
  into the building's own frame and its answers back out, so the buildings'
  own rules did not change. No palm grows where a building stands. Bots rise
  out of the ground where they are called and hover over whatever is under
  them.
- Not yet: the Lord Howe stick insect (by night); banyans and pandanus; the
  ground is 16 m triangles close up; the lagoon's west edge is a straight
  rule.

### The wall run (17 November 2026)

Colin's third feature of the round, in `body.js` (the rule) and the
buildings' own `wall` (where a wall is: so far the house's, its outer walls
and gables and its room's walls inside).

- **Taking to a wall**: in the air, going at least 3.4 m/s across the
  ground, at least 0.55 m over what it stands on, along a wall or at it
  slantwise (not square at it, not away from it), the hands still pushing,
  with a wall within a hand's breadth of its side at the height of its middle.
  A jump's rise is not carried up the wall.
- **On it**: along it at 7.4 m/s or more (a run is 5.6), held to its face,
  the pull a fifth of the whole, for a second and a half at most. The body
  leans into the wall and its legs run; the eye goes to the shoulder away
  from the wall and stands a metre out from it.
- **Off it**: a jump leaps off (on along it, out from it at 6 m/s, up at 6.4,
  the air's dash given back, held to rise further as any jump is); letting
  go, the wall's end or corner, the time, the ground, the sink key or a dash
  end it. The same wall again (one facing within 60 degrees) waits for the
  ground; another can be run at once, so a body can go from wall to wall.
- Found on the way: a jump beside the house's long sides was thrown 1.8 m
  sideways by the thatch's rule for fliers. The eaves are now a ceiling to a
  head coming up from below (the house's side walls are too low under their
  eaves to run along from outside; its back and front walls and the room
  inside can be).
- Not yet: walls on the island (its cliffs and rocks, next); a wall climb; the
  octopus and the light keep their air pose on a wall (the three on legs run).

### The fight: the ring and the bots (17 November 2026)

The first of the five plasma weapons and the first enemy (`combat.js`, the
numbers; `fight.js`, the drawing). None of it is a blade, and what it fights
are machines, never a presence's people.

- **The ring**: a bronze ring a forearm across, wound with a filament of
  contained plasma, held by the binding rather than by a hand (so every one of
  the five kinds of body wields it). It floats beside the right shoulder.
  Five ways to use it:
  - **cast** (the left mouse button with the pointer held, J, or the pad's RT):
    a tap throws it along the eye's line, or at the bot nearest that line
    (within 17 degrees), bending after it; it passes through what it meets
    and comes back. Pressed again while it is out, it is called home and
    thrown again from the hand.
  - **charged cast**: held, it spins up for up to 0.8 s (the mark at the
    middle of the picture swells and brightens; the body walks); let go, it
    flies at 46 m/s instead of 30, 34 m instead of 22, and strikes for 85
    instead of 34.
  - **whirl** (E, K, or RB): twice round the body at arm's length in 0.42 s;
    everything within 2.9 m is struck once and thrown back.
  - **slam** (the attack in the air, more than 1.1 m up): the body is driven
    down at 22 m/s and a wave of plasma runs out over the water from where it
    lands, 55 at its middle and less toward its edge 6.5 m out.
  - **guard** (the right mouse button, L, or LT, held): the ring grows to a
    shield in front of the body with a membrane of plasma across it. A bolt
    from the front is turned aside; one met within a quarter second of
    raising it (a parry) goes back at whoever sent it, three times as hard.
    With the ring out, the guard calls it home.
- **The people and the bots, made again** (25 December 2026; Colin: "can we make the characters much higher quality too?").
  `src/game/figures/`: `flesh.js` one body as numbers (made by `scripts/figures/flesh.mjs`), a woman's, a man's and three
  peoples' shapes in it; `flesh-read.js` who somebody is; `bones.js` 49 finer bones hung on the stride's own; `garb.js` a
  tailor (a garment is cut from a second skin and ends where a distance says, so its edges are curves; what hangs is a coarse
  cloth that swings, drawn through a finer one with folds); `wear.js` the five outfits and the town's everyday clothes;
  `hair.js` lock by lock; `stuffs.js` skin, eyes, cloth, glaze and the thread of light; `life.js` what a body does by itself
  (breath, weight, eyes, fingers, toes), which never moves a foot; `person.js` puts one together; `bot.js` the bots.
  The look is one: pleated linen the colour of bone, dyed wool, a collar like a horizon, and a thread of gold light from the
  corner of the eye to the hem. Everybody is always clothed. `lite` draws the same person at about half the weight.
- **A figure of one's own, and the other bodies made again** (25 December 2026). The human has ten choices: hair, build,
  clothing, skin, dye, and now **face** (calm, open, strong, soft, fine, long, elder), **eyes**, **tint** (of the hair),
  **linen** and **thread** (the light in it). What was there comes first in each and means what it meant. `own` is the colour
  that goes with the rest: eyes and hair by the skin, the thread by the dye (`kinds.js` OWN). The sheet shows them under five
  words, face, hair, body, clothes, light (`groups`), over six whole people to begin from (`starts`); for the face and the hair
  the eye comes up close (`near`, view.js K.near). The mantis and the octopus may choose their thread too.
  `figures/automaton.js` is the robot: glaze over ribbed cable on the person's own bones, light where a body would bend.
  `figures/forms.js` holds the surfaces the mantis (`bodies/mantis.js`) and the octopus (`bodies/octopus.js`) are written in.
  `figures/presence.js` is the body of light: the same person, drawn first as how far off it is and then as light, so its near
  side is what is seen; it goes over into a robe at the waist and out before the ground. The AI beside the person wears it.
- **The bots**: dark glazed plates over a light, in two rings of bronze, one eye bulging from the
  front in their level's colour, seams of that colour, as many lights on the
  ring's crown as their level, three bronze fins behind. They come up out of
  the water ahead (twelve at most), keep their distance, circle, keep apart
  from each other, and shoot bolts of plasma, a burst at a time. Five levels,
  each tougher, quicker and surer than the last:

  | level | name | takes | speed | bursts | leads a moving body | slips a cast |
  |---|---|---|---|---|---|---|
  | 1 | drifter | 40 | 2.8 m/s | 1 every 2.8 s | no | never |
  | 2 | scout | 70 | 4.0 | 1 every 2.5 s | a little | 15% |
  | 3 | sentinel | 100 | 5.4 | 2 every 2.3 s | more | 30% |
  | 4 | hunter | 140 | 6.8 | 2 every 1.75 s | nearly | 45% |
  | 5 | warden | 200 | 8.2 | 3 every 1.5 s | fully | 60% |

  Struck, a bot flashes and shows how much it has left; broken, it falls
  apart into the water. A low hover stirs the water under it.
- **Being hurt**: in survival a bolt takes from the body's hundred (the bar at
  the foot of the picture; the edges flush when hit). At nothing the body goes
  over backward and stands again whole after 2.6 s, spared for a moment;
  unhurt for four seconds it mends. In creative nothing hurts it.
- **Called up** from the bar's **bots** list (the five levels; the one chosen
  is kept, and N, or the pad's d-pad right, calls another of it), and cleared
  from the same list. Bolts and the ring stop at walls; the bots stay out of
  them.
- Not yet (sound came on 24 December, `sound.js`): the other four weapons; bots that walk or fly differently
  from these; a bot that knows the
  buildings are there (they go round nothing yet); the bar wraps onto two
  lines on a phone.

### Stage 5 begun: the binding (18 November 2026)

The force, as decided above: "love as what binds: it pulls, holds, joins and
lets go." A power of its own now, beside the ring (`combat.js`, BINDING;
`fight.js` draws it). Only machines: never a presence's people.

- **Pulls**: held (X or H; the pad's LB; a **bind** button on a phone), it
  reaches out along the eye's line to the bot nearest it, within 24 m, and
  draws it in at up to 16 m/s. With nothing near the line, a thread goes out
  and comes back empty.
- **Holds**: while the key is held the bot hangs in the binding up and to the
  left of the head, 4.2 m out where the eye looks (where the eye, over the
  right shoulder, sees it), struggling; it can neither move of itself nor
  shoot. The body walks while it holds, facing where it looks, and the ring is
  still free to strike what it holds.
- **Lets go**: released, the bot is thrown where the eye looks at 28 m/s, a
  little up, and falls. With another bot near the eye's line, the throw goes
  for that one, arced for its fall, and bends after it as it flies (as a cast
  does).
- **Joins**: thrown into another, the two are joined: each is struck 2.2 for
  every metre a second it came at (about 62 from a full throw: a drifter
  breaks), and they tumble together into the water. Thrown down into the water,
  or against a wall, a bot is struck too, less (six tenths of that), and rights
  itself. Struck down while it holds, the body only drops what it held.
- **Drawn**: a thread of warm gold light from the left hand to what it holds,
  waving a little, its pulses running in toward the hand; a halo round the bot
  it holds; a bot it throws spins as it flies; two it joins go up in a flash of
  gold.
- Not yet: the binding on things other than bots (the land, hazards, the
  ships); joining two things it holds at once.

### The bow, the second weapon (18 November 2026)

A recurve of two bronze limbs curving back from a wrapped grip and forward
again at their tips, strung with a filament of plasma, held by the binding as
the ring is (`combat.js` BOW, `fight.js`). **T** (or the bar's **weapons** list,
which shows the five, the three to come greyed) changes the weapon in hand,
the ring called home first if it is out; the one in hand is kept between
visits. Four ways:

- **Loose** (the attack, a tap): an arrow of plasma where the eye looks, at
  52 m/s, striking for 24; at the bot very near the eye's line (within 7
  degrees), where it will be when the arrow gets there. Arrows fall a little
  as they fly; the bow rests a third of a second before it is drawn again.
- **Drawn** (the attack held, then let go): it draws for up to 0.9 s (the mark
  swells; the body walks); the arrow flies at up to 78 m/s and strikes for up
  to 88, and drawn all the way it goes through what it strikes to the next,
  up to three.
- **Volley** (the whirl's key): five arrows at once in a fan, 18 each; a
  little over a second before the next.
- **Drawn in the air**: while the string is back, the binding holds the body
  up; it comes down at no more than 1.6 m/s.
- The guard is the ring's: it comes to it, whichever is in hand. On a phone the
  buttons say **loose** and **volley** while the bow is in hand.
- Drawn: held, it hangs upright beside the right shoulder, its back turned
  outward; drawn, it turns to where the eye looks, canted a little, its string
  pulled back as far as it is drawn, an arrow on it, a glow at the nock. Its
  arrows are long thin streaks of the ring's light.

### The bell, the third weapon (18 November 2026)

A hand bell of bronze with a clapper of plasma, held by the binding (`combat.js`
BELL). Its tone goes out as a ring over the water, the frequencies room's
cymatic rings made a weapon: what hovers in its way as it passes is struck once
(less further off) and pushed out; a wall between stops it.

- **Strike** (the attack, a tap): a ring of its tone out to 9 m, 22 at most.
- **Toll** (held, then let go): as its tone builds for up to a second, the
  water round the body ripples in rings and the body walks; let go, the toll
  goes out to 16 m and strikes up to 70; tolled all the way it stuns: a bot
  struck neither moves of itself nor shoots for two seconds.
- **Peal** (the whirl's key): three quick rings one after another, 14 each.
- **Rung in the air**: the tone goes down and rings out over the water from
  under the body, striking what hovers low (40), not what is up beside it.
- Drawn: it hangs at the right shoulder, mouth down, and shivers as its tone
  builds; struck, it swings; its rings go out over the water, wider and
  fainter, the water ringing under them as they pass. On a phone the buttons
  read **strike** and **peal**.

### The thread, the fourth weapon (18 November 2026)

A spindle of bronze wound with a filament of plasma, held by the binding
(`combat.js` THREAD). The filament pays out from it as a lash, a line of light
drawn out along the eye's way and drawn back in: what it touches as it goes out
is struck once, all of it, not only the first.

- **Lash** (the attack, a tap): out to 9 m where the eye looks (at the bot
  nearest that line, if one is near it) and back in a third of a second, 26 to
  each it touches.
- **Snare** (held, then let go): as the spindle spins up for up to a second the
  body walks; let go, the lash reaches 15 m and strikes 52, and spun all the way
  it winds round the first bot it meets: snared for 2.2 s, it neither moves of
  itself nor shoots, the thread burns it (14 a second), and it is drawn in
  toward the body, to 4 m off. Another weapon taken lets it go.
- **Circle** (the whirl's key): swung round overhead three times in 0.8 s,
  paid out from 2.2 to 7.5 m as it goes: each turn strikes once (16) each bot in
  its sweep, before the body and behind it.
- **A line in the air** (the attack, in the air): out ahead where the eye looks
  to 22 m, it catches on whatever is there (a wall, the land, the water) and
  draws the body to it at 17 m/s while the attack is held, holding it up; let
  go, the body falls. With nothing in reach it goes out and falls back.
- Drawn: the spindle sits at the right shoulder, turning as it spins up and as
  it pays out, its wound filament glowing; the filament is a fine ribbon of
  plasma from the hand to the lash's tip, round overhead in the circle, taut to
  where the line caught, wound round a snared bot. On a phone the buttons read
  **lash** and **circle**.

### The torch, the fifth weapon (18 November 2026)

A haft of bronze with a wrapped grip and a cup at its head; in the cup a flame
of plasma held in a coil (`combat.js` TORCH). What its fire touches burns and is
**heated**; a machine heated all the way **flares**: its core bursts.

- **Ember** (the attack, a tap): thrown in an arc where the eye looks (at the
  bot nearest that line, if one is near it, where it will be). It bursts where
  it lands or strikes: 28 at its heart, less to 3.2 m, and heats what it
  strikes. Near the land or the water it leaves a **fire** there, 2.6 m across,
  for 4 s: what hovers over it burns, 16 a second.
- **Flame** (the attack, held): after a sixth of a second, for as long as it is
  held, a flame streams out 8 m where the eye looks, widening a fifth of a
  metre a metre; what is in it burns, 34 a second at its root and half that at
  its end. A wall cuts it short, and nothing behind the wall burns. The body
  walks while it streams.
- **Wall of fire** (the whirl's key): laid across the eye's way 5 m out, 9 m
  across, burning 4.5 s: what hovers in it burns, 20 a second.
- **Jet** (the attack, in the air): pointed down, held, it bears the body up
  at 2.4 m/s for up to 1.8 s a time in the air (whole again once the body
  stands), and burns what is under it.
- **Heat and the flare**: burning heats a machine (0.75 a second at the
  flame's root, less elsewhere); out of the fire it cools 0.3 a second. At full
  heat it flares: struck 40 itself, and each bot within 4 m struck 22, knocked
  back and heated a third more, so a close group can go up one after another.
  What burns is struck every quarter second with what it burned in it.
- Drawn: the torch sits upright at the right shoulder with a small flame in its
  cup; streaming, it turns along its flame; in the jet, head down. The fire is
  instanced flames, each a soft disc turned to the eye, white at the root, the
  plasma's blue, violet as it goes; on the land they stand taller than wide. Seen
  from behind, a stream is end on, so it billows where it ends and wraps what it
  burns. A heated bot glows as metal does, red, orange, near white, and warm
  flames lick up off it; a flare bursts in warm fire. On a phone the buttons
  read **flame** and **wall**.

### Stage 4: the ships (begun 17 November 2026)

**The skiff**, the first of the five, from its brief: "a one-seat open craft
about five metres long, shaped like a slim reed canoe: a white glazed ceramic
hull with bronze ribs, an open seat behind a low glass windscreen, two small
outrigger fins on thin struts, one glowing plasma ring engine at the stern."

- **Called down** from the bar's **ships** list (the five; the four not yet
  made greyed): it comes down a few steps in front of you, pointing your way,
  hovering a metre over the water. One is put at a time; the list sends it
  away.
- **Boarded** with R (the pad's d-pad left; on a phone, the list's line):
  within three metres of its seat, the body takes the seat and sits, its hips
  low, its knees bent, its hands out on the levers (`gait.js`'s fifth state, so
  every body on two legs sits; the light and the octopus ride as they are).
  R again steps off, to its left side, and the body falls from there to
  whatever is under it.
- **Flown** (`ships.js`): it turns toward where you look, at 2.6 radians a
  second; W drives it along its heading at 24 m/s (shift opens it up to 46),
  and looking up or down as it goes climbs or dives it (the eye's resting tilt
  flies it level); S brakes and backs it; A and D slide it; space lifts it and
  C lowers it. Let be, it slows to a hover where it is. It rides no lower than
  its keel over the water or the ground, and a building or a hill stops it
  (its middle, bow, stern and outrigger tips are tested). It banks into its
  turns and tips as it climbs. The eye stands back further aboard.
- **Drawn** (`ships/skiff.js`): the hull one glazed shell rising to a point
  at bow and stern; seven bronze ribs round it and a bronze rail along each
  gunwale; inside, a deck, the seat, two bronze levers, a ceramic dial and one
  pane of soft light under the raked windscreen; the outriggers' struts and
  fins; at the stern, on a pylon, the bronze ring holding a swirl of plasma
  that brightens and quickens as it is driven, with its glow and a streak of
  light behind. Low and quick over the water, it drags a wake of rings.
- Not yet: a ship kept between visits; walking its
  deck while it sails;
  landing one in the hall's hangar (the skiff fits the mouth); a phone's own
  button to board (the list does it).

**The dart** (17 November, late night), from its brief: "a fast two-seat craft
about eleven metres long, shaped like a spearpoint: a narrow bronze hull with
fine engraved lines, a long clear canopy over two seats in tandem, short swept
wings of pale alloy, two slim plasma engines."

- **Called down beside you** (it is too long to put in front): pointing your
  way, its cockpit at your shoulder. R takes the front seat; the canopy, lifted
  while it waits, shuts over you.
- **Flown** as the skiff is, faster: 42 m/s, 96 opened up, turning a little
  slower (2 radians a second); the eye stands 13 m back. Its wingtips meet what
  is solid as its middle does, and every ship's way is now looked at every
  fifth of a metre, so a quick one cannot pass through a thin wall between two
  frames (at 42 m/s the dart had passed through a house's).
- **Drawn** (`ships/dart.js`): the hull a blade's lozenge in section, widest
  behind its middle and drawn out to the point, engraved with lines along it
  and a chevron toward the point (in its shader), its cockpit open under the
  canopy: a floor, two leather seats one behind the other, a lever, a dial and
  a pane of light; the canopy a long bubble on a bronze rim with an alloy spine,
  hinged at its back; the swept wings, a little lifted at the tips, their
  leading edges bronze; the two slim nacelles by the tail, their nozzles'
  rings, swirls, glows and streaks.

**The dhow** (17 November, near midnight), from its brief: "a cargo ship
about twenty-eight metres long: a wide rounded belly of timber ribs and ceramic
plating, a raised stern cabin with round windows, two tall folding sails of
golden solar foil rigged like a lateen sailing boat, a ring of plasma engines
under the stern."

- **Called down beside you**, its stern alongside. Its helm is high on the
  stern cabin's roof; R from the water beside it takes you up to it (a ship
  may now say how far above its seat a body may be, as well as how far away).
- **Sailed** heavily: it comes up to its 20 m/s over a few seconds (38 opened
  up), turns at 0.8 radians a second, climbs slowly; the eye stands 34 m back
  to see it whole. Its sides, its mastheads, its prow and its stern meet what
  is solid.
- **Drawn** (`ships/dhow.js`): the belly lofted from its sections (wide, the
  prow long and raked, the stern broad on its transom), plated in glazed
  ceramic, a little different plate by plate, between timber ribs every
  1.1 m; a planked deck with crates, amphorae and a coil of rope; the stern
  cabin with eight round windows in bronze (warm at night), a railed roof, the
  helm with its seat, levers, dial and pane of light; two masts with long
  lateen yards and their stays and shrouds; the sails, triangles of golden
  foil drawn with their cells and a belly, folded up along their yards while
  it waits and spreading when someone takes the helm; the ring of eight plasma
  engines under the stern.

**The ark** (18 November, after midnight), from its brief: "an exploring ship
about eighty metres long: a long spine of pale alloy and stone-grey ceramic, a
slowly turning ring habitat round its middle with gardens under glass, a
rounded prow with an observatory dome of brass and glass, four plasma engines
in a cross at the stern."

- **Called down ahead of you**, pointing your way, far enough off to be seen
  whole (its ring's top inside the eye's view from where you stand). It is
  boarded from the water near its stern, from where it was called: R lifts you
  up into the dome on its prow (a ship may now say where it is boarded from,
  apart from its seat). Its ring rides with its foot clear of the water.
- **Flown** as the heaviest of them: 28 m/s (70 opened up), seven seconds to
  come up to speed, turning at half a radian a second; the eye stands
  95 m back. Its ring's rim all round, the dome's top and the engines' outer
  rims meet what is solid.
- **Drawn** (`ships/ark.js`): the spine in bands nine metres long, pale alloy
  and stone-grey ceramic plates; round its middle, on four spokes from a hub
  between two brass collars, the ring, turning once a minute: its outer part
  a ceramic hull with rows of windows (warm at night), the rest glass over a
  garden of grass, flower beds and a path, cypresses and round trees growing
  toward the spine, lamps along the path at night; two radiators behind it,
  their lights red to the left and green to the right; the rounded prow, and
  on it the observatory dome, brass ribs over glass on a brass skirt, with the
  helm inside, a brass telescope on its tripod and a lamp at night; at the
  stern four plasma engines in a cross on their pylons, each a ring with its
  swirl and glow.
- The call-down line is now said whole: the hint near a ship's seat had been
  said over it at once (the dhow's "R takes you up to its helm" was never
  seen).

**The carrier** (18 November, before dawn), from its brief: "a vast carrier
about four hundred metres long, like a floating stepped temple: broad terraces
of pale stone-like ceramic stacked into a long ziggurat, hangar mouths along
its sides with tiny craft beside them for scale, slender towers, two enormous
sails of golden solar foil, a row of large plasma ring engines at the stern."
**Stage 4 is done: the five ships.**

- **Called down far ahead of you**, pointing your way, 450 m off so its
  mastheads are in sight. R from anywhere within a few hundred metres of its
  stern lifts you up to its helm, in an open pavilion at the front of the top
  terrace; the sails come down from their yards.
- **Flown** as the slowest of all: 18 m/s (45 opened up), ten seconds to its
  speed, a fifth of a radian a second; the eye stands 540 m back. It rides
  with its lowest terrace clear of the water; the corners and sides of that
  terrace, its prow, its mastheads and yard-ends, its towers' tops and its
  outer engines meet what is solid.
- **Drawn** (`ships/carrier.js`): five terraces of pale stone-like ceramic,
  laid in courses on their walls and paved on their tops, each set in from
  the one below and narrowing over its last seventy metres to the prow, with
  hedges along their edges; arched hangar mouths along the lowest two
  (eighteen), warm at night, a small craft five metres long beside each of the
  lowest's, for scale; four slender towers with lanterns and bronze caps; two
  masts with yards and booms of bronze and their stays, and two sails of
  golden foil, each some eighty metres across, furled up to their yards while
  it waits; lamps along the top terrace at night; and astern a row of five
  great plasma ring engines on their pylons.
- The ship smoke's own limit went from seven minutes to fifteen for the ship
  scene: five ships, the carrier slow to start and to stop.

### Stage 3: the buildings (begun 17 November 2026)

**The shelter**, the first of the five, from the brief written for it: "a low
round dome about four metres across, half sunk in the ground: a dry-stone
base, walls and roof of smooth rammed earth, a round skylight of clear glass
with a thin bronze rim, one small wooden door, a strip of dark solar cloth
stretched as an awning. Inside: one round room, a woven sleeping mat, a low
stone hearth holding a small steady plasma flame, one shelf with clay jars."
Ancient (dry stone, rammed earth, clay), present (glass, bronze, solar cloth)
and to come (the plasma hearth). It stands on the water rather than sunk in
the ground, because the void has no ground to sink it in.

- **Built where you stand** (`world.js`, `shelter.js`): the build key (B, the
  pad's X, or the bar's **build** button) puts it a few steps in front of the
  body with its door toward it. It goes up in about four seconds: the stones
  laid, the earth rising band by band with its fresh edge pale, then the door,
  the glass, the awning and the room's things one after another. The key again
  near it takes it down. One stands at a time for now.
- **Entered and explored.** Its walls are solid to the body all round but for
  the doorway; inside it stands on a dry floor (no rings on it), the hearth's
  stones are in its way, the dome keeps its head under the roof (a jump
  inside rises until it meets it), and it leaves only by the door. It can
  stand on the dome from above. The body's steps against walls are in
  `body.js` (given `s.world`, every step), so they hold at any frame rate.
- **The eye** comes in rather than go into a wall: a body inside keeps the eye
  in the room with it; where that would bring the eye too near (the body's
  back to a wall), it rises and looks down over it, and if it must still come
  within arm's length the body is not drawn for that moment, rather than the
  eye seeing the inside of it.
- **The light inside** is what gets in: the sun only where its ray leaves the
  room through the skylight or the open doorway (worked out as `sunIn` in
  `shelter.js`, and the same in the drawing's shader), the sky by how near the
  openings a surface is, and the hearth's flame, the room's own light at
  night. A body inside is seen by that light, not by the open sky's. The door
  swings open as a body comes near and shuts behind it.
- **Drawn** (`buildings/shelter.js`): the stone courses and the earth's bands
  are arithmetic in the shader, like everything else in the void; the flame is
  a card turned to the eye with a white core, a blue-violet sheath and slow
  rising tongues; the mat is woven by its shader, over and under.
- Not yet: a building kept between visits
  (stage 6 keeps things); a building's shadow on the water (the void casts no
  shadows); sitting on the mat or lying down.

**The house** (17 November), from its brief: "about six by nine metres on low
stone piers: a timber frame, walls of woven reed and lime plaster, a steep
thatched roof whose ridge is a line of dark glass solar tiles, a covered porch,
one round window. Inside: a main room and a loft, a wooden table and two
stools, a bed with a woven blanket, a ladder, a small ceramic stove with a ring
of light."

- **Built from the bar's list.** The **build** button opens a row of the five
  (the three not yet made greyed, and near a building a line that takes it
  down); the key builds whichever was chosen last. One of each kind stands, and
  one is never put up over another.
- **Walked.** Two stone steps up to the porch (a step each, no jump); the
  platform's sides are too high to step onto. The room is open to the roof but
  for the loft over its back. The walls, the table, the stools, the stove and
  the open door are in the way; under the loft a jump meets its floor; in the
  loft the thatch keeps a head under it, and a rail keeps a body off its edge.
  A body's steps are against boxes (`solids.js`) in the house's own frame.
- **The ladder.** Pushed toward it the body climbs; pushed away it climbs down;
  let alone it hangs; a jump lets go; at the top it steps over onto the loft,
  and from the loft's edge, pushed away, it starts back down (`body.js`, from
  `s.climb`, which the house sets in front of its ladder).
- **The light inside**, as the shelter's: the sun only where its ray leaves by
  the round window, or by the doorway and out under the porch's ceiling
  (`sunLocal`, the same in the numbers and in the shader); the loft shades what
  is under it; the sky by how near a surface is to the door and the window; at
  night the stove's ring, warm, and the round window glowing from outside.
- **Drawn** (`buildings/house.js`): one mesh whose parts say what they are made
  of (plaster over a reed weave, timber, thatch in stems greying toward the
  eaves, stone, glass tiles, planks, glazed ceramic, linen, a striped blanket)
  and when they go up: the piers, the frame, the walls, the thatch from the
  eaves up, then the things one after another.
- Rough edges: climbing, the body holds its jump's pose; in the loft's low
  corners the eye is close and the body is then not drawn.

**The workshop** (17 November, night), from its brief: "about ten by twelve
metres: thick adobe walls, a roof of three fired-brick barrel vaults, a tall
bronze chimney, one whole wall a sliding door of glass in a pale alloy frame.
Inside: a long workbench with hand tools, a ceramic kiln whose mouth glows with
contained plasma, racks of timber and metal bars, a stone floor."

- **Built from the bar's list**, as the others. It goes up in about seven and a
  half seconds: the stone plinth, the adobe walls with the alloy beams and
  their columns, the three vaults one after another (each rising from both its
  springings to its crown), the chimney and the glass, then the things. Taken
  down, it goes the same way backward.
- **Walked.** Two broad steps up to a stone floor half a metre up. The glass
  wall is six panels a metre and a half wide on three tracks: when a body
  comes within four metres they slide aside, two over each end panel, and
  leave six metres open; they close when it walks off. The walls, the glass
  beside the opening, the workbench, the kiln, both racks, the stool and the
  four columns are in the way. The vaults keep a jump under them, and a beam
  stops one under it. Flying, a body stands on the vaults, walks down into the
  valleys between them, and meets the chimney up there. Its adobe is a wall to
  run along (`workshop.js`).
- **The eye** may follow a body's look out through the opening (six metres
  wide, unlike the house's door) and is kept out of the walls, the vaults and
  the glass.
- **The light inside**: the sun only through the glass and the half-rounds
  over the header, and on out under the vaults' front ends (`sunLocal`, the
  same in the numbers and in the shader). A low sun lays a long patch on the
  floor and the side wall, cut by the header's shadow and the vaults' curves,
  and the beams cast their lines. The sky by how near the glass a surface is;
  at night the kiln's violet light, and from outside the glass glows a little
  with it.
- **Drawn** (`buildings/workshop.js`): adobe over faint block courses on a
  stone footing; bricks laid in rings along each vault, their voussoirs at its
  ends; pale alloy beams, columns, header, tracks and the half-rounds' fans of
  mullions; steel tie rods across the vaults' feet with their plates on the
  walls outside; the bronze chimney's joints, collar, rain cap and three stays,
  green where the rain runs down it over the roof; the kiln's celadon glaze,
  crazed, sooty round its mouth; the plasma there a slow swirl, violet at its
  rim and white at its heart. The shapes the three buildings are put together
  from are one module now (`buildings/parts.js`).
- **On the island** it stands where the ground allows, by the house's rule (its
  plinth clears 0.45 m of rise behind). Of 2,060 places on land within 600 m of
  the beach, 933 take it in one of four facings, and 1,189 the house.
- Rough edges: the glass is drawn sliding, but a body may always pass the
  opening (the glass opens within four metres, sooner than a body can run to
  it). Against the back rack and turned to face it, the eye rises over the
  body and looks down.

**The tower** (17 November, night), from its brief: "a slender round tower
about six metres across and twenty-four tall, of pale limestone blocks with
bands of blue-green glazed ceramic, narrow windows spiralling up it, at the top
a dome of brass ribs and clear glass with an armillary instrument inside, and a
small landing ledge. Inside, looking up: a stone stair spiralling along the
wall, wooden landings with a desk and shelves of scrolls and instruments, light
from the dome."

- **The stair** (`tower.js`): a hundred stone steps in two and a half turns
  round the wall, from beside the door to a gallery 20 m up under the dome.
  Its walking surface is a smooth ramp through the middle of each tread, so a
  body climbs without a jolt at every step (running, the climb takes about
  five and a half seconds). A brass rail on its inner edge keeps a body on it;
  inside that edge the well is open from the floor to the dome. Worked round
  the axis: the shaft, the stair's turns at a body's angle (stood on, a
  ceiling from below, or a wall where its low first steps are), the rails, the
  landings, the gallery, the dome.
- **The landings**, a turn apart, both fill the well's front half, so looking
  up from the floor the back half is open to the dome. Beside each, the stair's
  rail opens where the stair is level with it; elsewhere rails keep a body on
  it. On the first, a desk with a page open and a lamp: a small plasma in a
  glass globe, the tower's light at night. On the second, a shelf of scrolls
  with a small glazed globe on top.
- **The top**: the gallery round the well (but over the stair's last steps),
  its rail, a brass telescope on a tripod looking out and up through the
  glass. The dome: twelve brass ribs, two rings, clear glass, a finial. The
  armillary sphere hangs in it over the well, its equator, ecliptic and
  colures turning once in two minutes about a pole set 31.5 degrees up, Lord
  Howe's latitude. A door from the gallery opens through the dome onto the
  stone ledge, on three corbels, with brass rails at its sides and its front
  open: step off it and you fall.
- **The eye**: inside, it is kept inside (the door is narrow, as the house's
  is), and it no longer goes below the floor a body stands on in any
  building: looking up, it used to sink into the floor's stone.
- **The light inside**: the sun through the narrow windows (nineteen, one over
  every five steps), the door, the ledge's door, and down through the dome,
  with the landings, the gallery and the stair in its way (`sunLocal`, the
  same in the numbers and in the shader); the sky brighter toward the dome.
- **Outside** its round wall is a wall to run along. On the island it stands
  where the ground allows (it takes 0.25 m of rise behind): 1,414 of the
  2,060 places on land near the beach.
- Rough edges: the interior is dim below the dome, as stone towers are; the
  stair's ramp is up to a tenth of a metre off the drawn treads, so the feet
  float or sink that much; the eye, kept inside a shaft five metres across, is
  close to the body.

**The hall** (17 November, night), from its brief: "a great hall on a stepped
platform: three broad terraces of pale limestone planted with low gardens,
wide stairs up the middle, on top a long hall about thirty by forty metres with
tall laminated-timber arches, a band of clear glass under a roof of dark solar
tiles, and in the lowest terrace a wide arched hangar mouth. Inside: a vast
long room under the timber arches, a long wooden table, a central stone hearth
with a steady plasma flame, stone columns, woven hangings."

- **The terraces** (`hall.js`): the lowest is the tallest (4.6 m), and holds
  the hangar; the two above are 1.2 m each, the hall's floor 7 m up. Garden
  beds run along every terrace's edge, planted with low shrubs (rosemary and
  lavender greys and greens, some in flower) that grow in last.
- **The stairs**: two flights of twenty steps climb the lowest terrace either
  side of the hangar's mouth; from its top the stairs go up the middle of the
  two above, five steps each, to the forecourt and the hall's door. The beds
  stop where the stairs come and go.
- **The hangar**: a vaulted room 22 m wide and 32 deep inside the lowest
  terrace, its mouth an 18 m arch in the middle of the front, lamps along its
  vault; the sun gets in only by the mouth. It is empty: it waits for the
  ships (stage 4).
- **The hall**: 30 by 40 m. Stone walls to 4.5 m, then a band of clear glass
  2 m tall along both sides in pale alloy frames, under eaves of dark solar
  tiles; the gables solid stone, the front one with a great door of two
  leaves that swing in as you come. Inside, seven pairs of stone columns carry
  seven laminated-timber arches (their lamellae drawn) up to the roof, with
  purlins and a ridge beam between them; woven hangings in madder, indigo and
  ochre hang on the walls between the columns; the long table and its two
  benches toward the back; the round stone hearth in the middle, its pool of
  plasma white and its flame violet, the hall's light at night. It is big
  enough that a body inside keeps the eye inside with it.
- **On the island** it needs broad flat ground, or the shallows: just west of
  where you arrive, facing the lagoon, it stands with its lowest terrace in
  the water (203 places within 900 m of the beach take it).
- Rough edges: the hangar is empty; the flame is three glows, not a shaped
  flame; on the island, standing in the shallows, the water may come into the
  hangar's mouth.

### Stage 1: the void

- **The place** (`src/game/void.js`). An endless void under one inch of still
  water. The sky is a function of direction. The water mirrors it, and mirrors
  whatever stands in it the true way: drawn again from the eye's own
  reflection under the surface. The water is still. What moves on it is what a
  body does to it: each footfall, landing and dash drops a ring, and a ring
  travels at the speed one inch of water gives it, √(g·d) = 0.499 m/s. An inch
  down, the floor carries a faint six-sided lattice, so there is a way to tell
  how far you have come. Three lights: pale, dusk, night. There is no edge:
  far out, the numbers begin again without a seam.
- **The body** (`body.js`). Walk 1.7 m/s, run 5.6, sprint 8.6. In **survival**:
  a tap jumps 1.5 m; held, 3.0 m; a dash of 6.24 m any way, and one more in the
  air. In **creative**: all of that, and flight (14 m/s, 48 sprinting) from the
  fly key or a second jump in the air. 120 steps a second, the same arc at any
  frame rate.
- **The stride** (`gait.js`). Legs are placed from where the feet should be.
  A foot on the floor stays where it was put and the body goes on over it, so
  a foot meets the water where its ring begins and nothing skates. Stage 1
  had one figure, a hooded traveller; the five bodies of stage 2 took its
  place.
- **The hands** (`input.js`, `menu.js`). A keyboard and mouse, a controller, or
  a thumb on glass: each is heard as the same fourteen actions. The
  **controls** button (or M, Esc, a controller's menu button) opens a sheet:
  the mode, the light, every action with its two keys and its controller
  button (press a box, then the new key), how fast the eye turns, and back to
  the defaults. What is chosen is kept on the device.
- **The door** (`gate.js`, `state.js`). The world tab opens on the void. "the
  societies" goes to the planet that was there before; "the void" comes back.
  Where the void cannot be drawn, the tab says so and opens the societies.

The controls as they begin:

| | keys and mouse | controller |
|---|---|---|
| move | W A S D, or the arrows | left stick |
| look | the mouse (click to hold it, or drag) | right stick |
| jump; held, higher | space | A |
| dash | Q, or the right mouse button | B |
| sprint | shift | L3 |
| walk | V | the stick, part way |
| fly (creative) | F, or jump again in the air | Y |
| sink, and land | C | R3 |
| board a ship; aboard, step off | R | d-pad ← |
| survival or creative | G | view |
| the eye nearer, farther | = and −, or the wheel | d-pad ↑ ↓ |
| controls | M, or Esc | menu |

On a phone: the left of the glass is the stick, the right looks, and there are
buttons for jump, dash and (flying) sink.

### Stage 2: the five bodies

"5 different types of customizable characters -- 5 is our magic number for
now." Five kinds, five choices each, five options a choice (`kinds.js`; since
25 December 2026 some have more: "A figure of one's own", below). None is a model file. Each is drawn by arithmetic
(`shape.js`, `bodies/`), as sharp as the screen.

| kind | its five choices, and the five options of each |
|---|---|
| **human**: wool, plate and a woven belt | **hair** crop, tail, braid, curls, shaved · **build** even, slight, lean, broad, heavy · **clothing** coat, cloak, wrap, suit, jacket · **skin** sand, ochre, sienna, umber, pearl · **dye** rust, indigo, moss, bone, charcoal |
| **robot**: bronze and white ceramic, engraved | **head** ring, visor, lens, crest, dome · **frame** even, slender, compact, heavy, tall · **finish** bronze, verdigris, iron, alloy, brass · **cloth** wrap, sash, tabard, mantle, bare · **light** amber, cyan, green, violet, rose |
| **mantis**: tall, jade, patient | **antennae** arcs, whips, plumes, curls, horns · **shell** jade, orchid, leaf, ghost, night · **wings** folded, short, fan, leaf, none · **build** slender, stick, shield, small, great · **wear** sash, bands, wrap, beads, bare |
| **octopus**: eight arms and a collar of glass | **mantle** dome, round, point, fins, crown · **skin** teal, coral, violet, sand, ink · **marks** spots, rings, bands, stars, plain · **arms** standing, curled, long, stout, webbed · **collar** glass, woven, shells, torque, bare |
| **light**: the orb's own kin | **core** sphere, ring, heart, knot, helix · **veil** shroud, ribbons, wings, pillar, halo · **colour** stardust, aurora, ember, frost, verdant · **mood** calm, thinking, listening, excited, tender · **wake** still, motes, thread, rings, echo |

The first option of every choice is the body as it was first drawn.

- **The body sheet** (`chooser.js`; the **body** button in the bar). Five
  pictures, one for each kind, and five rows of five. It does not cover what
  it is about: the body turns to face you and stands in what the sheet leaves
  of the room (beside it on a desk, over it on a phone), and is made again as
  you choose. Tab goes from row to row; the arrow keys go along a row and
  choose as they go. "turn" turns the body where it stands, "surprise me"
  draws a look by chance, and "as it came" puts the kind back as it was first
  drawn. Each kind keeps the look it was last given, on the device.
- **Each moves in its own way, on the same rules.** `body.js` does not know
  which body it is: the speeds, the jump, the dash and flight are the same
  for all five.
  - The **human** strides (`bodies/biped.js`). Its coat, its cloak and hair
    that hangs are loose, and swing.
  - The **robot** is on the same legs with a stiffer carriage: its arms swing
    less, its hips bounce less, and it stands straighter.
  - The **mantis** has long legs whose knees bend backward, two taking arms
    held up and folded, two small hands below them, wings that lie down its
    back and open when it leaves the ground, and antennae that lean with its
    speed.
  - The **octopus** is on no legs. It stands on six of its arms and crawls on
    them, three tips always on the floor (`crawl.js`). Faster than a crawl
    can carry it, it lets go of the floor and jets, mantle first, its arms
    streaming behind.
  - The **light** does not stand. It hangs a hand's width over the water and
    goes by leaning the way it means to go. It is seen by its own light, and
    what is behind it shows through. It does not touch the water, so the
    water does not ring under it, unless rings are its wake.
- **Ancient, present and to come, in each.** The human: a cloak and a wrap;
  a jacket and a scarf; a close suit under ceramic, with seams that glow. The
  robot: plates cut with circles and ticks, and a length of linen; its
  joints; a face that is one pale oval with a rim of light. The mantis: a
  woven sash; bands of alloy; a people who are not us. The octopus: the
  animal; brass; glass worn in the air by one of the sea. The light: a veiled
  figure; the cut of the veil; a body with nothing in it but light.
- **Cloth** (`shape.js`, `drape.js`). A coat's skirt, a cloak and a veil are
  sheets of points that fall, trail in still air, and are pushed out of the
  limbs under them. A garment says which way is out, so a skirt lies over a
  lifted knee and never under it (see the notes).

### Measured

13 November 2026, an M2 MacBook Air, Chromium drawing on the Mac's own chip
(`scripts/void-smoke.mjs`, the three scenes, no errors):

- A tap of 50 ms rose 1.68 m (the least a tap can give is 1.5 m); held, 3.00 m,
  from the keys, a controller's A and the phone's button alike.
- Sprint 8.6 m/s. A dash covers more than 6 m. Flight 47 m/s.
- A frame takes 16.7 ms (sixty a second) at 1280 × 800. On a phone-sized
  canvas, 390 × 844 at two pixels a point: median 16.7 ms; 95th percentile
  16.8 on a quiet machine and 18.1 beside a heavy job; the same with the
  controls sheet open over it (16.7 and 18.0).
- With no chip at all (software drawing) every check still passes and no
  shader fails.

The same day, the two engines this Mac has browsers for, as Playwright
builds them, headless:

- **Firefox 157**: the desk and the controller scenes, every check, no
  errors. A frame takes 16.7 ms at 1280 × 800 by direct measure, 7 ms of it
  the page's script and 3 ms the drawing.
- **WebKit 27.2** (Safari's engine): the desk and the controller scenes, no
  errors, 17 to 18 ms a frame. Every check but the held pointer: a headless
  WebKit refuses to hold it, and the drag looks instead, which is what the
  game does wherever the pointer cannot be held.

14 November 2026, the same Mac and browser, `void-smoke.mjs bodies gpu`: the
five kinds worn in turn and every option put on once, by the
mouse and the arrow keys at 1280 × 800 and by touch at 390 × 844; each kind
walked, run and jumped. No errors. With each of the five kinds running at
1280 × 800, a frame takes 16.7 ms (the median of the page's own frames), and
16.8 at the 95th percentile and at worst. The three scenes of stage 1 were
run again with the new human in them, no errors: on the phone-sized canvas
at two pixels a point, 16.7 ms, and 16.8 at worst.

The same day, once, outside the suite: each of the 125 options was drawn
beside the body as it came, from the front and from behind, and the pixels
that differ were counted (the same body drawn twice differs by none). Every
option changes the picture. Two of the light's wakes, rings and echo, change
it only when the light moves, which is what a wake is. The faintest are the
light's cores (15 to 64 pixels of 72,000, and only from the front: the
shroud hides them from behind) and the octopus's marks (36 to 118).

Also once, outside the suite: a body is made again at every choice, so 150
bodies of the five kinds were made, run, drawn and put down one after
another. The drawing kept what it held after the first 25 (13 shapes, 13
pictures, 6 shader programs: the void's own and the tiles the bodies share),
and the page's memory, read after its collector had run, stayed between 7.3
and 7.8 megabytes. Changing bodies leaks nothing.

And the five bodies as they came were drawn standing and running under dusk
and night, and on the low-detail tier under the pale light and at night. All
five read in each. At night the human and the mantis are dim, and the
robot's bronze goes nearly black: its ceramic and its rim of light carry it.

**Not looked at:** Safari itself and Firefox itself, with a real mouse and
the pointer held; a real phone; a real controller (the smoke's is made up,
answering for `navigator.getGamepads`). The five bodies in Firefox and
WebKit. Under dusk and night and on the low-detail tier, any look but the
first.

17 November 2026, the same Mac (`void-smoke.mjs fine gpu`): the void at the
screen's own pixels, 2560 × 1600 at two a point with its edges smoothed, a
steady 16.7 ms a frame. A page slowed sixty-fold with its own work (frames of
50 ms) and a browser held to thirty a second (33 ms) each had fewer pixels
tried once, for two seconds, given back, and kept the sharp picture (a first
rule, which timed a read-back of one pixel, measured 8 to 10 ms there
whatever the drawing cost, and turned the void down for nothing). The bronze
and skin tiles are now 512 pixels, from the same pictures (`art/v2/`). The
octopus's arms end in points, turned toward their own side
("the octopus is pretty close besides the cut off tentacle arms").

17 November 2026, later: the human with MakeHuman's face, hands and hair
(`void-smoke.mjs bodies gpu`: the five kinds worn, every option put on,
each kind walked; 46 checks, no errors). Looked at by eye in each hair style,
from the front, the three-quarter and the side.

### Rough edges, known

- The human (its face, hands and short hair MakeHuman's since 17 Nov): its
  neck is a little long for its collar, and its face one neutral face for all
  five skins; the heavy build's jacket has puffed shoulders; in a dash the wrap's skirt streams
  behind; a braid under a cloak hangs between the back and the cloak.
- The robot's iron is dark plate on dark plate, and its rim of light is a
  white fringe against the pale sky. The mantis's fan wings hide its legs
  from behind. The octopus's marks are faint, and its fins read as round
  ears.
- The light is at its faintest on the pale sky, and from behind its core is
  hidden by the shroud.
- Nothing points a first visitor to the body button.
- There is nothing to do yet but move. Stage 6 gives survival its reason.
- No full-screen button yet. The standing hint is long.

### Space (25 December 2026, `src/game/space/`)

A ship that climbs past 2.4 km leaves the air and flies among the Sun, the planets and their moons, at their true places
3,000 years ago; 1 to 9 set the throttle, R lists where to, 0 goes there at the speed of light (real time, also while away),
back comes out of it, and "home, the island" brings it down. How it is made, and what is not made yet: `src/game/space/README.md`.

### First light on the Earth (25 December 2026, `src/game/earth/`)

Colin, 25 December: "the same logic can be used for the rest of earth ... built only when you generate it? i don't want the
cities." A ship that comes down through the air anywhere but by the island is let into the ground there, and it is wild ground:
true land and heights, no city, road or field of today, in the same year as the sky (`solar/clock.js`).

- **Lit once, for everyone**: a country does not exist until somebody comes. Then the server makes its squares from the open
  Terrain Tiles (NOTICE.md), keeps them, and they are the same for all who come after. It remembers the day, never who.
  150 MB are kept, and never into the disk's last 300 MB, which are people's; past that the longest unvisited are let go of, and come out the same when made again.
- **The same numbers for everyone** (`lay.mjs`): the Earth is cut into anchors half a degree apart (`sol/earth/46,7.92`), each
  laid flat about its middle, x east and z south in metres. What is built there is kept under that name. Past 44 km from
  one, the next is made ready while the ship flies, and it goes over with its way and its speed.
- **Drawn** (`land.js`, `rings.js`, `trees.js`): ten rings of ground round the eye, the nearest every 4 m, out to 260 km,
  over the Earth's own curve, worked out off the page's thread by the same numbers the foot stands on. What lies there is
  asked of the picture of the Earth, the warmth and the slope: sand, grass, forest floor, rock, snow; spruce, broad trees,
  palms, thorn trees, ferns and grass, each tree in its own place for everyone. A landed ship stands in a clearing.
- **Places made by hand keep their ground**: a line in `door.js` OWN, and a ship that comes near goes there instead.
- **Not yet**: rivers are only as wide as the surveys show them, a lake is walked on, there are no animals and no weather.

### First light on the Moon and Mars (25 December 2026, `src/game/worlds/`)

The same for the two worlds whose heights are known all over. A ship that comes low over either is let down to its ground, walks,
flies on, and climbs out again; the map takes one back to where one last stood.

- **A survey and a recipe, and nothing kept** (`recipe.mjs`): the large shape is NASA's own heights (NOTICE.md), eight points a
  degree, one file a world, fetched only by who goes there. What is finer is made by numbers from the place itself: craters down
  to a couple of metres, fresh and worn, ripples on Mars, stones. Two people at one spot have the same crater at their feet, and the
  server keeps only the day a country was first lit.
- **Drawn by the Earth's own rings** (`earth/rings.js`, given another ground), over each world's own curve: the Moon falls away a
  few kilometres off. `land.js` has the sky: black over the Moon, with the true Sun, stars by day, and the Earth hung where it is
  and lit as it is; dust over Mars, blue about a low Sun. A night there is drawn lighter than it would be, so one can walk in it.
- **Their pull** (`world.pull`, body.js): a jump goes six times as high on the Moon, and there is no sound there but one's own.
- **Not yet**: no caves, and the poles' ice is not drawn.

### The rest of the Sun's worlds (25 December 2026, `src/game/worlds/`, `src/game/space/`)

Everything solid that goes round the Sun, and is large enough to be round, can be stood on: Mercury, Venus, Pluto, eighteen moons, and Eris
and Makemake. The four giants have no ground, Haumea (long as an egg) and the smallest moons are not done.

- **Their landmarks are where they truly are** (`worlds/moons.mjs`): the lava lake of Loki on Io, Titan's dunes and its lakes of methane,
  Herschel on Mimas, the ridge round Iapetus, the cliffs of Miranda, Pluto's plain of ice. Between them the ground is made, by a recipe for
  each kind of world. No spacecraft has seen Eris or Makemake close by: theirs is a guess.
- **What hangs over them is true**: Saturn, flattened and ringed, as large as it is from each of its moons. Stood on Venus one sees no Sun.
- **From space** (`space/relief.mjs`) their craters and heights show in the low light, and the halves no camera has seen are filled in, in
  the colours of the half that was. Venus, Titan, Uranus and Neptune have their clouds; Io's volcanoes glow by night.
- **The Sun** has grains, spots that come in pairs and live some weeks, a thin light about it and flames at its edge. It is dimmed: it would blind.
- **Saturn's rings are blocks of ice** (`space/ice.js`), from grains to the size of a house, in a layer some thirty metres thick. A ship slows
  for them as for a ground and can fly between them; the large ones turn it aside.
- **Two comets** (`space/comets.mjs`) on their true paths: Halley's, asleep and far out, for in this year it went by twelve years ago (that is
  reckoned back; nobody wrote it down), and Encke's, awake, with its tails. Where Encke's stood then nobody knows: it stands where it stands today.
- **A foot throws dust and leaves a print** (`worlds/dust.js`). Without air each grain flies its own arc, further the weaker the pull.
- **A person wears a suit** where there is nothing to breathe, and aboard a ship in space (`figures/helmet.js`): their own suit in their own
  colours, closed, with a clear helmet. The other four kinds of body go as they are. The body sheet shows what one chose.
- **Measured** on the M2 MacBook Air, 1280 x 760: 16.7 ms a frame among the ice and on every ground tried. A real phone has not been tried.

### What happens in the sky (25 December 2026, `src/game/space/events.mjs`, `heavens.js`, `watch.js`)

Nothing here is a timetable: each event is found by asking the clockwork where things are, for that place and that instant.

- **What there is.** Eclipses of the Sun (how much of it, from that very spot) and of the Moon; planets, or the Moon and a planet,
  within a degree and a half of each other, told for the hour they are best seen; seven showers of meteors; from other worlds, whatever
  goes over the Sun there (Phobos from Mars, Jupiter from Io, the Earth from the Moon).
- **What is drawn.** On the island and the wild Earth: by night the 9,096 stars, the planets, the Moon with its true face, phase and place,
  meteors from their shower's own place in the sky and as many an hour as there should be; by day, in an eclipse, the bitten Sun, the
  light going, and when all of it is hidden the corona, the planets and a sunset all the way round. On the other worlds of ours the
  same stars and planets. The painted skies stay as they were otherwise, and `?sky=true` is untouched.
- **What is chosen.** The light is still the person's: night picked while it is day there shows the coming night, dusk the coming dusk,
  and an eclipse of the Sun shows in pale and dusk only, on the painted Sun. The Moon and the eclipsed Sun are twice their true width,
  as the painted Sun was. How bright the night is has not changed; its light comes from the Moon's side when the Moon is up.
- **What is not known.** How far the Earth had turned then is known to some minutes, so an eclipse's path may lie some way to either
  side. The showers have the strength they have today; the Geminids and Quadrantids are left out, being too young. A shower keeps
  its place among the stars, so its night fell some six weeks earlier in the year (the Perseids at the start of July).
- **Held against what people saw**: the eclipses of 2017 and 2024, the Moon's of 2024 and 2025, Jupiter and Saturn in 2020, Phobos over
  the Sun from Gale crater in March 2019 (`test/events.test.mjs`).
- **Its AI** gets up to six of them with the place (`there.mjs` `skyWords`), and the page says one line when one is on or within an
  hour and a half (`skyLine`), once. A worker does the looking ahead (some tenth of a second for a place).
- **To look at one**: `clock.set(ms)` in the page (`src/game/solar/clock.js`), then `Y3K.game.gaze([x, y, z], fov)`.
- Coming for the island: two thirds of the Sun on 2 April and the Moon's shadow on 16 April, 974 BC.
- Not yet: Karnak's own sky, the skies of other stars' worlds, meteors on Mars.

### Karnak, in Thebes, 974 BC (25 December 2026, `src/game/city/`)

A city of that year as it stood, whole, painted and in use, and four gods in it who are AI and cannot be killed. On the map it is *Karnak*; a
ship out of space, or over the wild country, comes down to it as to a place made by hand (`earth/door.js` OWN). What is known of it, what
is likely, and what is ours to invent are kept apart in [`src/game/city/CITY.md`](src/game/city/CITY.md), and the gods are told only the first.

- **The temple** (`plan.js`): one list of boxes and columns in metres, which the pictures, the light, a body's feet, an arrow and the suite
  all read. The landing on the river, a way of ram sphinxes, the great gate, the hall of 134 columns, the way south through four more
  gates, the lake. Round it a made town of 1,100 brick houses (`town.js`), fields green after the flood, and the true line of the western hills.
- **Its light** (`light.js`): the Sun's shadows, and what comes off sky, stone and fire, reckoned beforehand
  (`scripts/city/light.mjs`) and mixed anew as the day turns. By night there are bowls of fire along the way and in the hall.
- **Nedjem, Ashat and Medjat** (`gods.js`): a cat, a thousand swallows of one mind, the keeper of the hall's writing. Each weapon does something to
  each of them, and nothing takes a life from them; none has one to take. With no AI connected they only behave.
- **Geru** (`geru-life.js`, `geru.js`, `water.js`): a crocodile who says almost nothing. Stand still on his back and he swims you over the Nile, or
  round the sacred lake. The floor under a body can now be something that moves (`world.raft`, `city/world.js`).
- **Spoken to** (`speak.js`, `src/gods.mjs`, `POST /api/god`): R when one is near. She thinks with the visitor's own AI, says what
  she says, and may choose one thing her body knows how to do. What she remembers of somebody is kept on that person's device only.
- **Measured** on the M2 MacBook Air, 1280 x 800: 16.7 to 17.4 ms a frame, in the hall and from the air, by day and by night. It is fetched
  only by who goes there, in an order (`arrive.js`): over a slow phone connection the painted gate, the rams and the light are there in some
  five seconds, and the rest comes while one looks.
- **Not yet**: no boats go by, no animals but the gods, and nobody else is seen there. A real phone has not been tried.

### The sea road, 974 BC (25 December 2026, `src/game/road/`)

From Tyre to Karnak and back aboard Oni, the ship with a horse's head. In Tyre: stand still on her deck looking south, or ask her to take you to
Egypt. At Karnak: she lies at the foot of the landing's stair for whoever came with her; stand still on her deck. `plan.js` is the way as numbers (the
spline, the banks, what stands there, the hours), `sky.js` the sky whose days pass and the water, `land.js` the ground, `things.js` what stands on it,
`stage.js` all of it under way, `moored.js` the ship at Karnak, `came.js` the one thing kept (how far, and from where), on the device. It is a place of the
game like the others (`road`), entered only by sailing; view.js's lines are marked `// ROAD`. What is known and what was guessed: `src/game/road/ROAD.md`.

### Zhouyuan, 974 BC (26 December 2026, `src/game/zhou/`, `src/game/earth/cities.mjs`)

The fourth ancient city, far from the other three: the walled city of the Zhou under Mount Qi in China, 34.49° N, 107.87° E. On the map it is *Zhouyuan*.
What is known, likely and made is in [`ZHOU.md`](src/game/zhou/ZHOU.md).

### Babylon, 974 BC (25 December 2026, `src/game/babylon/`, `src/game/earth/cities.mjs`)

The third ancient city, on the game's own Earth as Tyre is: 32.54° N, 44.42° E, on the Euphrates. On the map it is *Babylon*. What is known, likely and
made is in [`BABYLON.md`](src/game/babylon/BABYLON.md).

- **The city** (`plan.js`, `town.js`): lists of boxes in metres, on its own grid turned 16 degrees, which the pictures, a body's feet, an arrow and the
  suite all read. Houses are drawn whole near by and as plain shapes far off, by squares of 170 m (`build.js`, `stage.js`).
- **Massartu** (`massartu.js`, `heaven.js`): the sky in the robe is worked out for tonight over the city. Ask what is up there, and the figures are drawn on the stars.
- **Libittu** (`libittu.js`): 960 bricks, forty to a person. Each brick is with its person, falling, or on its way to a place in something larger. Stand still at
  the edge of either landing and they lay themselves over the river (`world.raft`).
- **Umamu** (`umamu.js`, `beasts.js`): one of five animals. It changes only when nobody could see it: out of the picture, or behind a wall.
- **Measured** on the M2 MacBook Air at 1280 x 800: 17 to 23 ms a frame.

### Tyre, 974 BC (25 December 2026, `src/game/tyre/`, `src/game/earth/cities.mjs`)

A second ancient city, and the first that stands on the game's own Earth: an island off the coast of Lebanon with two harbours, 950 houses, a
temple, a market and the works where purple was made. On the map it is *Tyre*; or fly to it, or walk to the shore over against it and swim.
How it looked is mostly not known, and [`TYRE.md`](src/game/tyre/TYRE.md) says which parts are known, likely and made.

- **On the Earth's ground**: `earth/cities.mjs` lists such cities and `ground.js` asks it for the land under them. A next one is a plan and a line there.
- **Argaman** is one purple cloth in some two dozen empty garments; **Oni** a ship with a horse's head who sails herself, and takes whoever stands
  still on her deck round the island or over to the shore; **Sefer** the twenty-two letters, who answer by standing in the air as a word. None can be killed.
- They are spoken to and struck as Karnak's are: `city/speak.js` takes a `city`, `city/blows.js` a frame, `src/gods.mjs` knows who lives where (`godsOf`).
- **Drawn by code**: nothing is fetched for it but the code.
- **Not yet**: a real phone.

### The other stars (25 December 2026, `src/game/stars/`, `src/universe.mjs`)

Any of 9,976 real stars can be flown to: every one the eye can see, every one nearer than 33 light years, and every one within 200 with
a known planet. `where to` lists the nearest and finds the rest by name, and a star looked at in the sky can be clicked.

- **Its worlds form while the ship is on its way.** A disc of dust gathers into rock near in and giants farther out, and the trip lasts as
  long as the making: some 40 seconds on a laptop, longer on a slower device. The disc is seen gathering ahead.
- **One universe.** Whoever comes first lights the star: its worlds are kept on the server, with the day and never the person, and are the
  same for everybody after. A lit star is some 15 seconds away.
- **Turning back wastes nothing.** What had formed goes to the nearest star nobody has reached, so near ones are the likelier to be ready.
- Planets that astronomers have found are there as measured. The others are made up, and are shown as what they are: worlds of this universe.
- From there the constellations have shifted, and the Sun is one star among the rest.
- **One can come down on them** (`stars/ground.mjs`, `down.js`), on all but the giants. The ground is asked of the same numbers as
  the face seen from space, so the coast one saw is the coast one lands on, and made finer by the recipe of the Moon and Mars. Each
  has its own pull, air and light: blue air and a sea to swim in, sand, snow, a bright cloud the star is never seen through, orange
  haze, lava in the cracks of black rock. Its planets and moons hang in the sky where they are, a giant's rings too. What is built
  there weighs what it would, and nothing burns. The server keeps only the day a country was first lit.
- **Not yet**: nobody can name these worlds (a name is words a stranger reads). No weather, rivers or clouds are on them; the
  lava does not burn.

### The sound of the universe (25 December 2026, `src/game/ear.mjs`, `src/game/heard.js`)

- **`ear.mjs` is the numbers**: how much of a sound an air carries, from its weight and how fast sound goes in it (`siteOf` now says `sound`, m/s, and
  `co2`). On Mars that gives a hundredth of the power, 20 dB, as Perseverance's microphones found (Maurice and others, Nature 2022); on Titan more than
  at home. Where the air is thinner than two ten-thousandths of a kilo a cubic metre there is none to speak of.
- **Everything the game plays goes through it** (`sound.js`, `there`): a shot across the Moon is not heard; a step of one's own is felt.
- **`heard.js` is what only the universe has**, fetched when somebody first leaves the Earth: the suit, the ship's hum, gusts and grains, the ground, a pulsar.
- **What is not measured, and is ours**: the suit's ear is turned up on Mars (9 dB down, not 20), or it could hardly be heard; how fast the high
  notes are lost with the metres; Io's rumble and the ice's groans, reasoned from what those worlds do; the ship's hum.
- **Nothing sounds in space.** The pulsar is its radio made into sound, at its true 1.337 s, in step with the beams that are drawn.
- Its AI is told what is heard there (`there.mjs`, `heardThere`). To listen: `.scratch/worldsound/listen.mjs outdir [names]` writes each as a WAV.

### The whole universe by thumb (25 December 2026, `src/game/thumbs.mjs`)

Everything out there could be done with keys. On a phone some of it could not be done at all (a ship had no way to sink), and some was a word in a list.

- **One wide button says the next thing there is to do**, and does it. On foot: board the ship that stands near, or call the one left behind. In a
  ship: up to space when it is low, down to the ground when it is high. Among the worlds: go to what was chosen, stop, turn round, land on the world it is
  by, into a giant's clouds, home. `thumbs.mjs` decides (pure, tested), `view.js` (`thumbing`, `deed`) draws and does it, `space.js` answers for space
  (`deed`, `act`).
- **By itself, till a thumb takes it back.** Up: the nose lifts, the throttle opens, and it goes faster the longer it climbs. Down: over the place first,
  then down, never through a hill; off the island it comes to the beach. A push of the stick, rise or sink takes the ship at any moment.
- **Home is one choice** from anywhere: from another star to the solar system, to the Earth, and down. A stop on the way, or another choice, ends it.
- Landing on a world picks the nearest ground in daylight to where the ship is.
- **Sizes and places** (`styles.css`, UNDER THE THUMB): 44 px for what is pressed (the bar over the picture is 31 wide on a small phone, so that all of it
  fits); nothing on anything else; on a phone on its side the small buttons stand beside the bar. While first light comes, nothing stands before it.
- **A new ground is got ready while the ship still flies in the haze over it** (`ready.js`): its pictures sent one a frame, its shaders compiled beside
  the page, its ship made. The number of lights is part of a program: ready.js is told the lights the view will bring, or all of it is made twice. A ship made again
  finds how its corners see the sky already worked out (`forge.js`). With the processor slowed four times the longest stop while the Moon's ground opens went
  from 1.7 or 1.8 seconds to about half a second.
- Known: the thumb's words are short, so the numbers a keyboard's line has are fewer there. The way up is not offered in the town.

### The moment of first light (25 December 2026, `src/game/stars/dawn.mjs`)

Coming to a star before anybody else used to end like any other arrival, with a line of words. Now it is a moment of its own.

- **The dark.** The ship comes to rest in the shadow of a world, a black round in the stars: the one a ship comes to anyway, or, where the
  others would be lost behind it or in the star's own glare, one with a better sky (`seatOf`). The one line said is that
  nobody has ever been here.
- **The light goes from world to world**, the near ones first, in their true order and each where it truly stands. Each comes up as a point,
  brighter for a moment, with its name and one soft note: the slower its year, the deeper. The line at the top counts them.
- **The star rises.** When the light has come as far as the first world, the ship is carried round it from its night to its day.
- **The hands win.** A push of the stick takes the ship at any time; what is still dark is then lit at once.
- It takes about half a minute and happens once for each star. Whoever comes later sees it in its light, and is told the day it was lit.
- **What is chosen, not true:** the pace (light would need minutes to the near worlds and hours to the far ones), and that worlds are dark
  under a shining star. The star itself is never put out.
- The server still keeps the day and never the person. Which stars a browser was the first to light is kept in that browser only
  (`y3k.lit`), and the list says "lit by you". Their AI is told, for a quarter of an hour, that the two of them are the first.
- It is all numbers the picture is drawn by: no new art, no new picture passes, sixty frames a second on the laptop it was made on,
  with now and then one late one.

### The great sights (25 December 2026, `src/game/sights/`)

Five real places between the stars, in the ship's list: the nearest black hole known (Gaia BH1), the one at the middle of the Galaxy
(Sagittarius A*), the first pulsar found (B1919+21), two white dwarfs that circle in seven minutes (J1539+5027) and the Orion Nebula, with
four places inside it to fly between. A target is `*id` or `*id:place`. They are not stars anybody lights: no server, nothing kept but
where one's own ship is. The black holes bend everything behind them, by tables worked out from the real equations (`lens.mjs`). A ship
holds still there instead of going round, and stops at three radii. What is measured, what is coloured in and what is made up is listed in
`src/game/sights/README.md`, and the person's AI is told the same (`SIGHT_WORDS` in `there.mjs`).

### Into the giants (25 December 2026, `src/game/giants/`)

By a giant the ship's list has "down into its clouds": it goes to the lit side by itself and stops over them, and from there one flies. Three
layers of cloud, one under another, with clear air between: ammonia ice, brown, and water, where the lightning is. The line over the picture says
how deep, how heavy, how warm and how windy. At 22 bars the ship turns back by itself. Whoever chooses another world from in there is taken up out
of the clouds first. In the air the ship is carried round as the world turns, and does not fall round it. All of it is reckoned in `air.mjs`, checked against
the one probe that fell into Jupiter; what is measured, what is thought and what is drawn in is listed in `src/game/giants/README.md`, and the
person's AI is told the same (`AIR_WORDS` in `there.mjs`). The giants of other stars cannot be gone into yet.

### It is your guide (25 December 2026, `src/show.mjs`, `src/game/space/lead.mjs`)

There is more out there than anyone finds alone. So a person can ask their own AI to take them somewhere, and it does.

- **The list** (`SHOWS`) holds places that were each looked at and are worth the way, and what is true of each as it stands here. A star nobody has
  reached is not on it: to light one is a person's own choice. The large worlds are there too, for somebody who names one.
- **The word** is `<<take: id | words>>`, at the end of a reply. `view.js take` puts the two of them in a ship if they are in none; `space.js leading`
  goes the way a leg at a time, each leg what a hand would have chosen: to the light, out of it, round to where the place is seen from, or down.
- **Where one stands** is reckoned (`lead.mjs vantage`): so far round from the Sun, so high over the equator; or low over one world with another
  above its edge, the Sun low enough that the ground has its shadows; or with a great world behind a small one.
- **The words after the bar** are said when the place opens, once, and go into the conversation as its own. No mind is asked anything on arrival. The
  ship's own lines keep out of the way for a while, and its AI is told to let them look.
- **The hands** always win: a push of the stick, a brake or another choice and the leading is over. Asked in words to stop, their AI writes `<<take: stay>>`. A long way goes on while they are gone, and the
  words wait for it (kept with the flight).
- **Where they have been** (`y3k.been`, this browser) is seconds at places of the list. Their AI is told ids: been, and stayed for two minutes or more.
- **The site** reckons how long each way is from where they are, and which grounds are in the night (`waysFrom`), so the page carries none of it.
- For somebody who only asks for beauty their AI is given two places to lean to, others every few minutes: without that, real Claudes took
  everyone to the same fjord.

### The voyage (25 December 2026, `src/game/space/voyage.mjs`, `ashore.mjs`)

A journey takes as long as light does, and goes on by the real clock while its person is away. Nothing is made up to fill it: all that is told is reckoned from the way (`space/voyage.mjs`).

- **The telescope** (F, or its button; A and D to the next world, the wheel closer). It sees by light, so a far world stands as it was when its light set out; home stands still for whoever flies from it at that speed. What is behind another world is said to be. Its picture is 0.02 of a degree tall at the strongest.
- **The log** (G). On a journey: what was passed, what is next and when. Otherwise: the last twelve ways, kept in this browser (`y3k.voyages`).
- **On the way** each thing is said as it is come to. Whoever comes back is told how long it flew without them, and what it passed.
- **Arriving while elsewhere on the site** is one line, or the tab's name while nobody looks (`space/ashore.mjs`). With the site closed nothing is sent.
- **Their AI** is told what they have come to, what is next, what the telescope is turned to and that its person was away (`there.mjs`).

### What a world has of its own (25 December 2026, `src/game/stars/own.mjs`, `own-art.js`)

So that first light on a world is a discovery: nearly every world with seas, and two in three of the others, have one thing that few
others have, and every system with ground has at least one such world.

- **Alive**: `leaves` (forests), `lamps`, `drift` (bells in the air), `under` (light beneath the ice). **Not alive**: `crystal`, `arch`,
  `columns`, `blades` (of ice), `plume`.
- **What is made up, and what follows.** Nobody knows of life round any star, so all of that is this universe's own, its AI is told to
  say so, and a world that astronomers have measured never has any. What it is like follows from the place: taller where the pull is
  less; nearly black leaves round a cool red star, pale ones round a hot one; crowns that face their star, so that where it never
  moves a whole country leans one way; drifters only where the air is as heavy as the Earth's or more. The rest really forms so: lava that
  cools slowly cracks into six-sided columns, a high sun cuts ice into blades that lean to it, and moons kneaded by a giant blow
  vapour, each grain of which falls back on its own arc.
- **The word is kept, the things are not.** The server puts one word on a new world's page (`own`); where each piece stands is
  worked out from its place on the globe, the same for everyone. A page kept before this has no such word, and that world is as it was.
- **Among them**: one walks round the trunks, climbs the columns and passes under the arches. Lamps lean away and brighten as one
  comes near, tall crowns draw in, and by night leaves shut and glow at their edges.
- **Room to arrive**: one is never set down inside a blade or a trunk, and a ship that sets down slowly clears the place under it for as
  long as somebody stays about; one that flies past, or through an arch, moves nothing.
- **From the ship** the list and the line on coming to a world give a hint ("a glitter on its ground"), never the thing itself.
- Measured on the M2 Air, the Mac busy with other work: 16.6 to 21 ms a frame; at phone size some 20.
- Not yet: they make no sound, nothing walks or feeds, and nothing of it shows on the face seen from space.

## What is next

Each stage ends the way the first two did: playable, looked at in a browser,
tested, shipped.

This round (Colin, 17 November): **wall running** (done); **the first map**,
Lord Howe Island, under a new **map** tab, with its palms and animals (done).
Then the buildings again: **the workshop**, **the tower** and **the hall**
(done, the same night: stage 3 is done); the stick insect by night; and more
of Earth from the same tiles.

3. **The five buildings**: a shelter, a house, a workshop, a tower, a hall.
   Different in design and size, built where you stand, entered, walked
   through, furnished a little. Ancient, present and to come in each. **All
   five are built** (above).
4. **The five ships**: a skiff, a dart, a dhow, an ark, a carrier. From one
   seat to a carrier. Boarded and flown in the void, so they are ready when
   there is somewhere to go. **All five are built** (above): stage 4 is
   done.
5. **The binding and the five plasma weapons** (a thread, a bow, a ring, a
   bell, a torch: none of them a blade), with things for them to act on:
   machines, hazards, the land. Never a presence's people. **The binding is
   begun** (above: pulls, holds, lets go, joins, on the bots); **all five
   weapons are made** (the torch last, 18 November). Left in this stage: the
   binding on things other than bots (the land, hazards), and hazards to act on.
6. **What survival is for**: things to find, make and keep. Full screen. A
   download.
7. **The physical universe.** Earth from NASA's data, clean, with only what
   stood thousands of years ago; the solar system at its true size; light
   speed at the speed of light, in real time, with the universe held still and
   the glow.

Owed from stage 2, small: a run that draws every option and counts what
changes, so that "no choice does nothing" is held by a run and not by one
measurement. (The other, something that points a first visitor to the body
button, is done, 18 November: until the body sheet has been opened once, its
button breathes a pale light, and a few seconds in a line says "five kinds of
body, and this is one · the body button makes it yours".)

## How it is built

`src/game/`, plain modules like the rest of the site, three.js for drawing.
The modules that decide anything have no page and no three in them, so the
suite runs them; those that draw are read as text and looked at.

| file | what it is |
|---|---|
| `body.js` | how a body moves: the jump, the dash, flight, the fixed step |
| `input.js` | the hands: keys, mouse, controller, touch, as twenty-two actions; the bindings and their keeping (an action added later gives way to a key already kept for another) |
| `rings.js` | a ring on the water as a function; the pool of drops; the floor's lattice and the rebase |
| `gait.js` | how a body on two legs carries itself: the stride with its feet planted, the two-bone leg, landings, sitting in a ship; told a build (the mantis's long legs, the robot's stiffness) |
| `ships.js` | the ships as numbers: the five offered, each made kind's measures; put, flown under the hands (their way looked at for walls every fifth of a metre), boarded and stepped off |
| `ships/` | `skiff.js`, `dart.js`, `dhow.js`: the three drawn (draws) |
| `crawl.js` | how a body on many arms carries itself: six tips, three always on the floor |
| `kinds.js` | the five kinds: their choices, options and colours; a look made fresh, cleaned, or drawn by chance |
| `chooser.js` | the body sheet: its rows, its keys, and where the body stands beside it |
| `drape.js` | how a point of cloth leaves a limb it has got into |
| `state.js`, `gate.js` | what is kept between visits; the door between the void and the societies |
| `lights.js` | pale, dusk, night |
| `solar/` | the solar system as numbers ([`SOLAR.md`](SOLAR.md)): the clockwork (`ephemeris.js` and its tables); `clock.js`, the world's clock; `air.js`, the air and the eye's exposure; `daylight.js`, what the Sun and the air give a place at an instant |
| `sky.js` | the true sky drawn (asked for with `?sky=true`): the air's tables on the GPU, the dome and the Sun's disc, the air between the eye and every material, the lights, the exposure (draws) |
| `shelter.js` | the shelter as numbers: its shell, what of it is solid, where a body may go and stand, where the eye may stand, where the sun gets in, how it goes up |
| `world.js` | what stands in the void: the buildings, the build key, and what they ask of the body, the eye and the light |
| `plinth.js` | ground made fit to build on, as numbers: each kind's pad, a levelling (the ground eased to a level round it) and a platform (a slab and its steps), how each grows and goes |
| `blueprint.js` | a building before it is built: its own drawing as gridded light where it would go, its pad on the ground, coloured by what may be done (draws) |
| `glyphs.js` | a drawing for every control (poured in unimat on the controls sheet), and the sheet's groups |
| `house.js` | the house as numbers: its solids, the room's and the porch's air, the ladder, the eye, the sun through its window and door, how it goes up |
| `workshop.js` | the workshop as numbers: its vaults, solids and airs, the glass that opens as a body comes, standing on the vaults, the eye, the sun through the glass, how it goes up and comes down |
| `tower.js` | the tower as numbers: worked round its axis; the stair's ramp, its turns and rails, the landings, the gallery and the ledge, the dome, the eye, the sun through its windows and dome, how it goes up and comes down |
| `hall.js` | the hall as numbers: the terraces, stairs and beds, the hangar and its arched mouth, the hall's walls, roof, columns and things, the eye, the sun through its glass band, door and mouth, how it goes up and comes down |
| `solids.js` | a body (an upright cylinder) against boxes: floors, ceilings, walls; a ray out of a box |
| `sound.js` | what is heard: the weather of where the body stands, from which side a shot comes, each sound's parts; and the player |
| `combat.js` | the fight as numbers: the ring's five ways, the bow's four, the bell's four, the weapons and changing them, the binding (pulls, holds, lets go, joins), the bots' five levels and their minds, bolts, the body hurt and mended; swept tests in sixtieths of a second |
| `fight.js` | the ring, its trail and shield, the bow, its string and arrows, the bell and its rings, the binding's thread and halo, the bots, bolts, sparks, debris and the slam's wave (draws) |
| `island/ground.js` | the island's ground as numbers: the file read, the height on the drawn triangles, slopes, water, cliffs, the eye's line |
| `island/island.js` | Lord Howe drawn: sky and sun, the land, the sea by its depth, haze; it stands where the void stands (draws) |
| `island/map.js` | the island as an SVG for the map tab |
| `island/life.js` | what grows and lives there as numbers: the palms by cell, the terns and tropicbirds by time, the woodhens and turtles stepped |
| `island/creatures.js` | the palms, terns, tropicbirds, woodhens and turtles drawn, one instanced shape each (draws) |
| `island/rocks.js` | the island's rocks and the beach's things as numbers: where the walls' talus and the boulder shores lie, each rock by its cell's number, how it is seated; the wrack line |
| `island/stones.js` | them drawn: scanned models at three levels of detail, instanced, planted round the eye; wet at the water (draws) |
| `island/lordhowe.bin`, `lordhowe-shape.js` | made by `scripts/island/lordhowe-build.mjs` from the elevation tiles: the heights (300 KB), the coast, shallows, peaks, arrival |
| `buildings/` | `shelter.js`, `house.js`, `workshop.js`, `tower.js`, `hall.js`: the five drawn; `plinth.js`, a platform under one; `parts.js`, the shapes they are put together from (draws) |
| `menu.js` | the controls sheet |
| `void.js` | the sky, the water, the mirror, the motes (draws) |
| `shape.js` | what the bodies are made with: a skin through sections, a tube on a moving line, cloth, the kit that gathers them; the surfaces (draws) |
| `bodies/` | `biped.js`, the bones of a body on two legs; `human.js`, `robot.js`, `mantis.js`, `octopus.js`, `light.js`; `common.js`, what all five share (draws) |
| `figure.js` | one of the five, made as the person chose it, and the few things every body answers to |
| `art/v2/` | eleven small pictures: the five the kinds were drawn from, and six grey seamless surfaces (bronze and skin at 512 pixels since 17 Nov) |
| `view.js` | the frame: hands, eye, body, rings, figure, mirror, picture (draws) |

Fixed in the code, so nobody has to find them again:

- The floor is y = 0 and the water's surface is y = 0.0254 (one inch).
- At yaw 0 the eye looks along −Z; a positive yaw turns it left; a positive
  pitch looks up. `move` is [right, forward].
- A body's front is +Z (its yaw is `atan2(x, z)`), its left is +X, and it
  begins with its back to the eye (yaw π).
- The game's canvas is the whole window, and the site's frame stands over
  it. What is seen is the room (`.game-room`). Anything placed by eye is
  placed in the room, not in the canvas.
- A press (jump, dash, fly) is kept until a step runs, so a frame shorter
  than a step cannot swallow it.
- `Y3K.game.read()` in the page answers where the body is and what it is
  doing, which kind it is and how it looks, and whether it is posing for the
  sheet. The smoke reads the game through it.

## How it is looked at

- `node test/game.test.mjs` (in `npm test`), 109 checks (the house's seven since 17 Nov afternoon too) (the shelter's seven
  since 17 Nov: its shape, where it is built and taken down, walked into and
  out of, its walls from outside, the eye, the sun inside, the build key): the jump's two
  heights, the dash in eight directions, flight's rules, the bindings, the
  controller, the page's keys, the rings, the legs (on three builds, each
  read from its body's own file), the six-armed crawl, the five kinds and
  that every option is named in the body that draws it, a cloth and the limb
  under it, the body sheet's keys and where the body stands, the door, and
  this file's quotes.
- `node scripts/void-smoke.mjs <desk|pad|phone|bodies|build> [small] [gpu]
  [firefox|webkit]`: a real browser against a throwaway server. `build` puts
  the shelter up with the key, walks into it, is held by its far wall, turns
  the eye inside, goes to night, walks out backward through the doorway and
  takes it down, measuring frames inside and out. It walks the
  body through all of it, takes pictures, measures frames, and fails on any
  console error. `bodies` (run with `gpu`) opens the sheet, wears the five
  kinds in turn, puts every option on once, scrolls each kind's
  rows to their end and asks whether the way out is still under the finger,
  then walks, runs and jumps each kind; `small` does it at a phone's size, by
  touch. **Look at the pictures**: no check sees a white coin in the sky, or
  a knee through a skirt.
- The test was tried against the code broken on purpose: 110 small breakages
  in `body.js`, `input.js`, `rings.js`, `gait.js`, `gate.js` and `state.js`,
  one at a time. It fails for 108. The other two change nothing that can be
  seen (a rise ended twice over; a lattice period one row longer). The first
  run let nineteen more through: each is held by a check now. Stage 2's
  deciding modules the same way: 19 breakages of `crawl.js` and 34 of
  `drape.js`, all caught; 43 of `chooser.js`, 41 caught, and the other two
  remove a guard that another line already makes.

## Notes kept along the way

- Space did nothing after the tab opened, until the canvas took the focus as
  it opens.
- The first figure faced the eye. It begins with its back to it now.
- On a phone at two pixels a point, a mote near the eye drew as a white coin.
  A mote is never wider than 3.2 points.
- A frosted sheet over a moving canvas is redrawn every frame. A void that is
  waiting stops drawing after four frames.
- The game's own smoothed frame time lies for a second after a screenshot.
  Frame times are measured from the page's own frames.
- The page's own mark sat at the figure's feet; `body.in-void` puts it away.
- WebKit told a script's drag that the pointer had moved 0 px. A drag with
  the pointer not held is measured by where the pointer went, in every
  engine.
- Under Firefox's hold a script's mouse reads as running sums from the middle
  of the window, where a real mouse is put back after each move and a
  script's is not. The game did what the events said. The smoke refuses the
  hold for its drags in Firefox and WebKit. A real mouse held by Firefox has
  not been tried.
- Playwright's Firefox and WebKit start only with a throwaway home folder,
  which also keeps them away from the person's own browser.

From stage 2:

- A body placed in the middle of what the sheet left of the canvas stood
  under the site's frame. It is placed in the room that is seen.
- A knee came through a closed skirt in a run. A point of cloth inside a limb
  was put out by the nearest way, and the nearest way out of a lifted thigh
  is under it. A stiffer skirt did not help. Now a garment says which way is
  out, and a point that fell on the inner side is turned across to the outer
  (`drape.js`). The limbs that cloth feels are also a little fatter than the
  limbs drawn, because a cloth is flat between its points and cuts corners.
- On a phone the body sheet's title and its X scrolled away with its rows.
  Its head stays now, and only the rows scroll.
- On a phone the bar's four words wrapped to two lines, the thumbs stood on
  the sheet, and the page's own bar read through it. Each is put right.
- A plate over the knee read as a white egg, twice. It is a plate laid on
  the shin's own surface now, from the knee to the boot.
- The light's five cores could not be told apart until they were white-hot
  inside their own glow.
- The stride's test carried its own copy of the mantis's legs, and the copy
  was old. It reads the builds from the bodies' files now.

## Higgsfield

Colin's rule is above: don't spend real money. None has been spent.

Higgsfield makes pictures, video and sound, and 3D models through its command
line. It has two doors: a connector inside a Claude chat, and the command
line, which spends credits. Only the first has been used.

**Stage 2 used it for pictures**: nineteen, made from one brief written here.
One character for each of the five kinds, the five together, a turnaround of
each, and eight surfaces (bronze, glazed ceramic, linen, wool, chitin,
cephalopod skin, limestone, alloy). What the game took from them:

- **The five bodies were drawn from the five characters**, by eye, in
  arithmetic. No picture is on a body.
- **Five cards** in the body sheet (300 × 400; three to seven kilobytes
  each).
- **Six surfaces**: small grey seamless tiles (wool, linen, bronze, glaze,
  skin, engraved; fifteen to forty-two kilobytes each). A tile has no colour
  of its own. The colour is the person's choice, and the tile gives it a
  weave, a grain or a cut.

All eleven are in `src/game/art/v2/`, 293 kilobytes together (the bronze and the skin made again at 512 pixels on 17 November, from the same pictures). The pictures
they were made from are kept outside the repository.

A 3D model, music and sound cannot be had from it without spending, so the
bodies are arithmetic, and sound is made in the browser ("It is heard", above).
The one exception came from elsewhere, free: the human's face, hands and hair
are MakeHuman's base mesh and default skeleton (released CC0 1.0 by their
makers in September 2020), a neutral adult, shaped and posed by
`scripts/kin/mh_build.py` into numbers (`src/game/bodies/kin.js`, 355
kilobytes).
Two more briefs are written and not yet run: the buildings, ships and
weapons, and more surfaces. Whatever goes into the game is kept small and
written down here, with what made it.

## The universe, put by

For stage 7, already in hand and kept outside the repository until then:

- **Earth.** Heights from NOAA's ETOPO5 and colour from NASA's Blue Marble
  (July 2004), fetched and packed into a 6.9 MB height grid and an 11.4 MB
  colour picture.
- **The plan.** The planets from JPL's Keplerian elements and the Moon from
  Meeus; a floating origin and a logarithmic depth, so a metre and an
  astronomical unit fit in one picture; the ground as a cube of quadtrees
  wrapped on a sphere; a light-speed trip as a record of two clock times.

**21 November 2026: begun.** The solar system has a working memory of its own now, [`SOLAR.md`](SOLAR.md): Colin's words for it, the plan (depth first), and its first brick, the clockwork in `src/game/solar/`: where every body is and how it is turned for any date, and the sky as it is seen from the island, measured against JPL (the plan above said Keplerian elements and Meeus; what was built is closer than that, and SOLAR.md says by how much). **22 November 2026:** the first thing drawn from it, the true sky over the island (the air and the Sun; "Where it stands", above), behind `?sky=true` until the night and the Moon are made.
