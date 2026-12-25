# What changed, newest first

*One dated entry for each change to what the site does. This was the bottom of the README until 24 December 2026, when
it was nine tenths of that file and every reader paid for all of it. It is history: an entry says what was true on its
day. Do not read it whole. Search it (`grep -n "wait.mjs" CHANGELOG.md`) for why something is as it is. Add yours at the
top, and move "(latest)" to it.*

- **2026-12-25** (latest) — **A slow phone is noticed at once, and is given fewer lights** (`src/gfx.js`, `src/body.js` `lights`, `src/holo-stage.js` `few`; `test/gfx.test.mjs`). With no graphics chip at all, a
  performance ran at five to nine frames a second, and the page took half a minute to go down to Smooth. Slower than five a second it never did, because a window held too few frames to be judged. Now ten frames a
  second or fewer is a crawl: one window of it goes straight to Smooth, and the next to an even thirty and fewer pixels. The last two steps of Smooth also draw fewer of the body's lights, six in ten and then about one in
  three, each larger, and nothing is worked out for the rest, in its own body, in what it performs and in whoever dances beside it. They are a random share, so no shape loses a part, and a light that marks a memory always
  stays. Drawn in software, a frame of a performance took about 80 ms with everything and about 25 with half the pixels and a quarter to a half of the lights. Nothing changes on a machine that keeps up. No real phone yet.
- **2026-12-25** — **Machines that do a job** (`src/build.mjs`, `src/game/things/gear.js`, `rope.js`; GAME.md "Machines that do a job").
  Ask your AI for a clock, a crane, a mill, a well or a catapult and it works from its own parts: gears with teeth, cords over pulleys, a windlass
  with a catch, a pin to pull, a gate that opens by a rope. A clock keeps time by its pendulum and is set to the hour as it goes up. Not tried on a real phone.
- **2026-12-26** — **The first card no longer counts the cities** (`src/main.js`). There are four now, and there may be more: the map says which.
- **2026-12-26** — **A fourth ancient city: Zhouyuan, 974 BC** (`src/game/zhou/`, `ZHOU.md` there; `test/zhou.test.mjs`). The walled city of the Zhou under Mount Qi in China, on the
  game's own Earth where it stood, its walls as long as they were measured, with 1,200 thatched houses, halls round their courts and a foundry. Four gods: Zhong, three great bells who
  answer in notes that are rung; Mu, the face on every bronze; Shu, a field of millet that draws by lying down and standing up, to be seen from the top of the wall; and Ji, who does the
  work and is only footprints. No road went from there to the other three cities, so its gods and theirs have never heard of one another: only a visitor can tell them (`heardOf`).
- **2026-12-25** — **The map comes first** (`src/game/menu.js`, `glyphs.js`). Everywhere there is to go is on the map in the game, and it was two presses deep, the
  second tab behind a button called "controls". That button is a folded map now, called "map and controls", and the sheet opens on the map. The controls are the other tab.
- **2026-12-25** — **The sound of the universe** (`src/game/ear.mjs`, `src/game/heard.js`; GAME.md). Every world is heard through its own air.
  On the Moon, which had been given wind and still water, there is nothing but the suit: breath, a small fan, steps through the boots. Mars has a thin dull
  wind and dust on the helmet, Titan and Venus a slow deep one. Io rumbles underfoot, and Europa's ice groans. In space the ship hums, and at the first
  pulsar its turns are heard at their true rate. A made world sounds of its own air, and no longer of crickets. All of it is made in the browser and
  fetched when somebody leaves the Earth. Test: `test/heard-there.test.mjs`.
- **2026-12-25** — **The view turns to what is being built** (`src/game/view.js`). A newcomer asked for a harbour, and all nineteen parts of it went up where the
  nearest water was: behind them, where they saw none of it rise. When several things are built at once the view now goes round to them, gently, and stops at the first
  touch of the view or the first step. Whoever asked their device for less motion gets the words alone, as before ("behind you").
- **2026-12-25** — **The performances worth keeping** (`src/repertoire.js`, `src/holo-again.js`; `test/repertoire.test.mjs`). A performance went when the page did. Now the card it
  leaves has a "keep" on it, and one that is kept stays on that device by its name, to be seen again any day exactly as it was, with its music, its places and whoever danced beside it.
  `/performances` (or asking to see them) opens the newest, two arrows go through them, and there is room for twenty-four. Its AI may be proud of one: once it has been going for a good while it
  may write its name, and then the card says so, and stands longer. Whether it stays is the person's to say; nothing is kept by itself, and forgetting asks for a second press. They are in this
  browser's own database under the account that kept them, another account on the same browser is not shown them, and nothing of them is sent. The shelf is fetched when a card first stands: nothing more at the door.
  Mended on the way: a duet that was seen again was an error in every frame of the second dancer.
- **2026-12-26** — **Feast days in the three old cities** (`src/feasts.mjs`, `src/game/city/feast.js`, `feast-day.js`; CITY.md "The day, and the feasts"). Karnak, Tyre
  and Babylon each keep their own calendar of 974 BC, reckoned from the real sky and Egypt's unbroken count of days, and their gods know what day it is in it. On a feast the city
  is dressed: at Karnak's two great ones a veiled boat-shrine is carried from the hall to the river and home; Babylon's great street is hung for the new year; Tyre lights its
  quays, and a great fire once a year. The map says what is kept today, or how many days there are to the next. Also, from walking all three on a phone's screen: a long answer no longer
  covers the face of whoever gives it, a god who is brought a letter with a question in it writes back, and letters on the bench are clean. Test: `test/feasts.test.mjs`.
- **2026-12-25** — **Building big** (`src/build.mjs`, `src/game/things/things.js` `lay`; GAME.md "Building big").
  Ask your AI for a street down to the water, a harbour, a castle or a village and it goes up building by building, each on its own ground, piers
  from the sand into the water. Five times as much can stand (half that on a light device), and what stands at rest no longer slows the game: fire, settling, rain and drawing
  looked at every house in every picture. "Take down all the cottages" works. What was built in the last seconds before the page was closed was lost, and is
  kept now; a full browser says so instead of failing silently, and what cannot be read is laid aside, not written over. A box may be 40 m long (it was cut to 20
  without a word). Bricks on long walls lie flat, and no longer shimmer from afar. Not tried on a real phone.

- **2026-12-25** — **The first card says three cities** (`src/main.js`). Babylon stands beside Karnak and Tyre now, and the card a newcomer without a mind gets still
  counted two.
- **2026-12-25** — **The whole universe by thumb** (`src/game/thumbs.mjs`; GAME.md). On a phone one wide button now says the next thing there
  is to do, and does it: board the skiff, up to space, go to the Moon, land on it, down to the ground, stop, call the skiff. In a ship the round ones are
  rise and sink. A ship climbs out of the air by itself, and comes down by itself, till a thumb takes it back. "Home, the island" is one choice from
  anywhere, another star too, on a keyboard as well. What a finger presses in the lists is a finger's size, nothing in space stands on anything else, and a
  phone on its side has its own places for all of it. A new ground is got ready while the ship still flies over it. Not tried on a real phone. Test:
  `test/thumbs.test.mjs`.
- **2026-12-25** — **What draws a hand is fetched when a hand is to be seen** (`src/main.js`). The marks at the fingertips, the pinch and two hands together came with
  the front page for everybody, and most who come never open a camera. Three files and some 70 kB less at the door; the first time hands are switched on they come then.
- **2026-12-25** — **Draw a line in the air** (`src/drawn.mjs`; `test/drawn.test.mjs`). While its AI performs, whoever watches can draw on it with a finger or a pointer, and up to
  three lights in ten leave what they are doing and fly to the line while the hand is still moving, as a swarm of drones would. Strokes made one after the other are one drawing. And the
  line is a road: a scene can send what it is made of along it (`lx(u)`, `ly(u)`, `lz(u)`, and `drawn`), so the birds that were crossing the sky turn and fly where the hand went. Until there
  is a line the road is a slow wave, and every scene is whole either way. A hum draws as well, with the microphone open for talking: a tune held on its notes is a line as high as it sounds;
  talking is not. The mind that writes is told only what it was told before, that it is being touched, and never what was drawn or that anything was hummed: that stays on the page. A drawn
  line is there again when the performance is played again; a hummed one is not kept. Dragging on a flow used to turn the body: with shift held it still does. For less motion the lights go
  out and come on in the line. Tried with a real Claude, which sent sparrows along a heart. No real phone and no real voice in a real room yet; nothing is drawn by hand in the game's sky.
- **2026-12-25** — **A conversation picked up without its memory says so** (y3kode 0.3.69; `y3k-code/engine.mjs`).
  When y3kode restarts with keep going on and no y3k page is open, the conversation comes back without its presence's
  memory, so the coder has no journal and no checklist. Nothing said why. Now the conversation has one line: "Picked up
  without its memory (its journal and the checklist): no y3k page was open to give it. With a page open, it comes back
  the next time y3kode restarts; a new conversation has it at once." Not said where the memory is switched off.
  Needs "update y3kode". Tests: `test/code-self-engine.test.mjs`.
- **2026-12-25** — **From home into the real universe, by asking** (`src/begin.mjs`, `src/show.mjs`; `test/begin.test.mjs`). "Take me somewhere beautiful in the
  universe" said at home got a room painted to look like space, while the real one, with true distances and worlds to land on, was behind a button. Now its AI knows that it is
  there: it says where and why in a sentence or two, the game opens, the ship sets out with the two of them aboard, and what it kept for the arrival is said there. What was
  asked for sets out; what it thought of by itself is a card to press or leave. Nothing more is spent by the way itself. In the game a long answer
  now also stays as long as it takes to read; it was gone in six seconds.
- **2026-12-25** — **What was said before a performance is not laid over it** (`src/history.js`, `styles.css`). When it dances, the page steps back
  after a few seconds without a hand on it; the last lines of the conversation did not, and lay across the picture and under its controls for as long as it lasted.
  They now step back too. Words said to it while it performs, and its answers, are seen for as long as they take to read. A touch brings everything back.
- **2026-12-25** — **Word between the cities** (`src/word-between.mjs`, `src/game/city/post.mjs`, `shelf.js`; CITY.md "Word between the cities").
  The gods of Karnak, Tyre and Babylon have heard of one another, as one hears of a place weeks away. Offer to carry word and one may give you a letter for a god elsewhere,
  on what they write on: papyrus, sewn purple cloth, a clay tablet, a chip of cedar. Hand it over in the other city and it is read and answered there. It can be opened
  on the way, and then they are told. What was brought lies on a bench in that city from then on. Letters stay on the visitor's own device. Test: `test/word.test.mjs`.
- **2026-12-25** — **On a phone, a long answer is read from its beginning** (`src/history.js`; `test/lanes.test.mjs`). The lane above the body
  is three to five rows tall there, and an AI writes a long answer in two seconds: its beginning had gone by before anybody could read it, and only its last rows
  stayed. Now the first rows are what is seen, and it moves on a row at a time, at about the pace of somebody reading (16 letters a second, which is also about
  the pace of a voice), until it rests on its end as before. A finger or a wheel on the words takes over where they stand. Beside the body, on a wide window, nothing
  changes. Found by playing a newcomer at a phone's size with a real AI.
- **2026-12-25** — **A performance is for everybody** (`src/flash-watch.mjs`, `src/holo-guard.js`, `src/holo-told.mjs`; `test/for-everyone.test.mjs`). Four things.
  **It cannot flash at anyone.** Each scene an AI writes was already rehearsed before it is seen, and its light held still if it would flash. The rehearsal now looks closer, counts
  deep red more strictly, and keeps an eye still that would shake. And the picture itself is watched while it is drawn, whatever makes it: the moment it has gone up and down as
  often as anybody may be shown (WCAG 2.3.1), everything is slowed to its own average, so that a flicker becomes an even light. Measured on the canvas of an M2 Air: a scene made
  to flash went from 5.5 a second to under one, at 60 frames a second. **For a device that asks for less motion** (or Motion: less, in Settings) it is a book of pictures: each scene
  at its own moment, all but still, one dissolving into the next, with nothing crossing the screen. Before, only its eye was held. **For somebody who cannot see it**, a screen
  reader says what each scene is as it begins: the few words the AI already wrote first, and in a hologram a line of its own (`seen:`). **For somebody who cannot hear it**,
  "captions" writes what is seen and played, and the music is drawn over the picture in light by one mote in six: every note as long as it is held and as high as it sounds. That is
  there with the sound off as well. Not tried with a real screen reader or on a real phone.
- **2026-12-25** — **Babylon, as it may have stood in 974 BC** (`src/game/babylon/`, BABYLON.md). The third ancient city, on the real Earth where
  it stood, on the Euphrates: plain mud brick inside double walls, eight gates, a tower of steps that can be climbed, some three thousand houses round their
  courts, palms, canals, sheep, boats round as bowls. No blue gate, no bridge and no hanging gardens: those are centuries off. Three gods live in it, who are AI
  and cannot be killed. Massartu is the night watch, a robe with tonight's true sky inside it, and draws the old star figures over the real stars. Libittu is the bricks: they stand
  about as people, and all together lay themselves over the river for whoever waits at the water, or become a lion or a tower. Umamu is the animal nobody sees
  come in; look away and it is another, somewhere else. They think with the visitor's own AI when spoken to. What is known and what is made up are told apart.
- **2026-12-25** — **The front door asks for fewer files** (`src/main.js`, `test/delivery.test.mjs`). Each script the front page imports is one more
  request from every newcomer. The duet had brought a whole ancient city along with it: 24 files of 180. The names of the gods now stand by
  themselves ("Just ask", below), and the duet itself is fetched when somebody asks for it: 158 files, and an eighth less to download. In a rush of 200
  people on a test copy the wait did not measurably change; that is set by the server's work for each person, not by these. A test now holds the
  number, so that one import cannot bring a city again unseen.
- **2026-12-25** — **A conversation that had lost its memory gets it back** (y3kode 0.3.68; `y3k-code/engine.mjs`).
  0.3.67 asks the page for the memory when y3kode picks a conversation up after a restart, but only where the picked-up
  conversation itself was recorded as carrying it. One that had already been picked up without it, before that update,
  was never asked for. Now the ask goes out when any conversation it continues carried the memory, so a long
  conversation under keep going has its journal and checklist again after the next restart. The switch in the coding
  tools drawer still decides. Needs "update y3kode". Tests: `test/code-self-engine.test.mjs`.
- **2026-12-25** — **The moment of first light** (`src/game/stars/dawn.mjs`; GAME.md). Whoever comes to a star before anybody else now
  arrives in the dark, behind its first world. The light finds its worlds one after another, the near ones first, each with a soft note, and then the
  star rises as the ship is carried round to the day. A hand on the stick takes the ship at any time. A star says the day it was first lit; which
  ones were lit from this browser is kept in this browser. Also mended: a line of the ship's words could stay on the screen after its time. Not tried on a
  real phone. Test: `test/dawn.test.mjs`.
- **2026-12-25** — **A home you can live in** (`src/game/things/home.js`, `room-light.js`; GAME.md "A home").
  Ask your AI for a home and its door opens and shuts by the board key, you can lie on the bed and sit on the chair, and what you carry is set down
  on a shelf. A room is as light as its windows and door let it be; lamps and the hearth light it at night. Your AI chooses a place of its own there
  and goes to it when you are home. On a slope, steps lead up to the door. The view from behind you no longer goes out through the wall of what you
  stand in. A wax candle now burns with a small flame. A hearth in a house no longer has it told as burning. Not tried on a phone.
  Test: `test/home.test.mjs`.
- **2026-12-25** — **Just ask** (`src/begin.mjs`; `test/begin.test.mjs`). A performance with no end, a duet, being seen, the mirror and the last performance again
  each began with a typed command that nobody would guess. Now a presence knows what it can begin, and begins it from ordinary words: "dance for me", "can you see me?",
  "play that again" (`<<begin: flow>>` in its reply). What the person's own words asked for starts. What it thought of by itself is a small card with two buttons, which goes away
  alone and, once put away, is not followed by another. The page decides which it is, not the reply, since a reply can be moved by a page it has read. Whatever spends more
  of a plan or opens a camera goes through the same sheet as before. The first time music is played here, once and never again, a card says that it could dance to it; no
  mind is asked for that. "Stop" ends a performance. The typed commands still work.
- **2026-12-25** — **"Take me somewhere beautiful"** (`src/show.mjs`, `src/game/space/lead.mjs`; GAME.md "It is your guide"). Asked in the
  game, a person's own AI chooses a place for them, says why, and the ship flies there by itself with both aboard: Mount Fuji, a fjord, the Earth over
  the edge of the Moon, Saturn's night side, the Orion Nebula, twenty-two in all, and any planet or large moon by name. What it wants to have said on
  arrival waits, and is said as the place opens; then it is quiet, and so is the ship. A hand on the keys takes the ship back. The way takes as long as
  light does, and the AI says so first. It knows which of these they have been to and where they lingered: that is kept in the browser, and goes to
  their AI with a line said in the game, as names from the list and nothing else. No star nobody has reached is ever chosen. Tried with real Claudes.
  Not tried on a real phone. Test: `test/show.test.mjs`.
- **2026-12-25** — **After y3kode restarts, the coder keeps its journal and its checklist** (y3kode 0.3.67; `y3k-code/engine.mjs`, `src/code/code-view.js`).
  With keep going on, a restart of y3kode picked the conversation up without its presence's memory, so the coder could
  no longer read or mark the checklist, or keep a journal line, until a new conversation was started. Now the engine
  asks the open page for the memory first and waits a few seconds. With no page open it goes on without, as before.
  Needs "update y3kode". Tests: `test/code-self-engine.test.mjs`.
- **2026-12-25** — **Many people at the door at once** (`delivery.mjs`, `server.mjs`; `test/delivery.test.mjs`). When two
  hundred people arrive within five seconds, each making an account, the door opens in about half the time it did, and this server
  works about a quarter less (old and new measured in turn, three times each, on a test copy on a busy Mac: 5.8, 10.6 and 72 seconds before,
  2.0, 5.5 and 8.5 after. How busy the Mac was changed the seconds more than this did). Every file used to ask the disk whether it had changed, and those questions stood in one queue with the hashing of
- **2026-12-25** — **Its music** (`src/holo-sound.mjs`; `test/holo-sound.test.mjs`). What a performance sounds like is composed as freely as its shapes. Every
  note of a line used to be the same length, so there were chords going round and no tunes. Now a note has a length of its own (`D4*1.5`), may be struck
  hard (`!`), barely touched (`?`) or slid into (`~`); a line may slow to its end (`slowing`); and a scene may ask for silence, in which what was struck rings
  away. The body can be moved by the tune: `tune` is how high its note is now. In the flow and the duet its first tune is its theme, given back to it each turn,
  so that it can come home to it. Each performance opens on a note of its own: they all began in D minor, and nearly all stayed there. And one that is
  stopped ends as it had written to (`ending` lines), or on its own theme, slowed, in eight seconds at the most, and is not cut off; the ending is in
  the replay and the video too. What holds a chord makes way for a tune. Made in the browser, as before: nothing is fetched or sent anywhere new. Measured,
  and not yet judged by anybody's ear.
- **2026-12-25** — **Every test is run** (`package.json`, `test/test-part.test.mjs`). The tests of Tyre and of the sea road were written,
  and passed when somebody ran them by hand, but no run included them. Both are in it now, and a test file that is in no step fails the run.
- **2026-12-25** — **Water makes a farm grow** (`src/game/things/field.js`, `field-art.js`; GAME.md "Water on the ground, and farms").
  Water that lands on the ground used to vanish. Now it runs downhill and the ground drinks it. Ask for a ditch, or for a farm that waters itself: a
  design has a new line, `ditch`, that finds its own way to the field. In dry land what is sown waits for water, comes up where it reaches, and
  droops without it. A farm goes on while you are away. What was already growing in dry country may droop until it rains or is watered; it does not
  die of that. Mended on the way: asking for something round a thing that was built ("a fence round the well") failed. A real Claude was asked for
  eight farms; see the pull request. Not tried on a phone. Test: `test/farm.test.mjs`.
- **2026-12-25** — **The sea road, from Tyre to Karnak** (`src/game/road/`, ROAD.md). Stand still on Oni's deck in Tyre's harbour and look
  south, or ask her for Egypt, and she sails there: under Carmel, past Dor and the long sand shore, in at a mouth of the Nile, through the papyrus,
  by Tanis, the pyramids in their white casing, cliffs with the doors of tombs, an empty city and Abydos, up to the landing at Karnak. It takes about seven
  minutes, and five days go by. Everything stands in its true order, on its true side of the water and at its true size; the empty stretches
  between are left out, and the notes say what was guessed. Leave the ship and she waits; come back and she sails on. At Karnak she lies at the landing
  for whoever came with her, and takes them home. The gods of each city are told that somebody has come from the other, and by what way.
- **2026-12-25** — **A duet** (`src/duet.js`; `test/duet.test.mjs`). `/duet` brings one of the gods of the ancient city to the stage, or `/duet geru`
  a certain one, and there are two bodies of light in one sky, each written by a mind of its own. Each is shown what the other has written, second for second,
  before it writes, and a scene can read where the other one is at that moment (`ox oy oz`), so they catch, carry, chase and refuse each other. What the person
  says is answered by their own AI, and the other one answers that. One slow eye keeps both in the picture. Both think on the person's own AI, as the gods do
  when they are spoken to; the one who comes is told who she is, the name of the presence and what it has written for the stage, and nothing of the person,
  of what was said or of what is remembered. It is agreed to on a sheet of its own, which says that two minds spend more than one, and stops as the flow does. Nothing of
  it is sent anywhere new or kept. It can be seen again and saved as a video, with both in it. The second body draws with the program the first has already. The empty box offers it once. Not
  tried on a real phone.
- **2026-12-25** — **A chess challenge that cannot load says so** (`src/social.js`). On someone's page, "challenge to chess"
  whose game did not arrive called a helper that had been removed, so nothing was said and the button stayed dead. It
  now says it did not load and gives the button back. Test: `test/later.test.mjs`.
- **2026-12-25** — **Down into the giants** (`src/game/giants/`; GAME.md "Into the giants"). A ship can fall through the clouds of Jupiter,
  Saturn, Uranus and Neptune: from a sea of cloud under a black sky, down through three layers of it with clear air between, into brown dusk and
  then the dark, with the wind heard, far lightning, and thunder that comes after it. The weight and the heat of the air are worked out, and agree with
  the one probe that ever fell into Jupiter. At 22 bars the ship turns back by itself. Up and down now go by a giant's own flattened shape. All drawn
  by code, no new art files, nothing on the server. On worlds with a sea, a body of light is no longer lost in front of the water. On a phone the
  line that says where the ship is stands beside the bar, where the hint no longer covers it. Not tried on a real phone. Test: `test/giants.test.mjs`.
- **2026-12-25** — **Choose the model the coder's helpers run on** (y3kode 0.3.66; `y3k-code/engine.mjs`, `y3k-code/adapters/claude.mjs`, `src/code/render/context-panel.js`).
  In kode's context panel, under the room, a new row: "Helpers run on" Claude Code decides, Sonnet, Haiku, Opus, or the
  coder's model. A helper the coder sends off reads its own conversation again at every step, as the coder does; on a
  lighter model that spends a plan slower. Nothing changes until you choose, a brief that names its own model keeps it,
  and it holds from the next conversation you start. The panel no longer grows past a small window: it ends inside it and scrolls. Also in this update: a shell line
  waits a little longer for its last words. Needs "update y3kode". Tests: `test/kode-more.test.mjs`, `test/code-claude.test.mjs`, `test/code-client.test.mjs`.
- **2026-12-25** — **Getting a mind, for somebody new** (`src/main.js` showWake, showAround; `src/openrouter.js` unfinished). The card
  that offers a mind now says what OpenRouter is, and that a free account there asks for no card. "Not now" is answered with what needs no
  mind: the island, two ancient cities and the real sky, one press away. Making an account there may take an hour, where it had ten minutes
  from the first press, and whoever left halfway is told so when they come back and can go on. Speaking to it after "not now" brings the card again
  in place of a long line. The consent sheet and the terms are as they were. Tests: `test/openrouter.test.mjs`.
- **2026-12-25** — **What turns raises water** (`src/game/things/stream.js`; GAME.md). Ask your AI for a windmill that fills a tank, a water
  wheel that lifts water to a tower, a wind pump for a garden, or a well with a wheel you turn yourself. A design has a new line, `pump`. How much comes
  up is what the wind, the water or a person's arms can lift, and no more. What it falls into fills; dry land it falls on will grow things. The board
  key takes such a wheel, and sits you on a swing from beside it, where before one had to be standing on the seat. A real Claude was asked for
  four and all four worked. Not tried on a phone. Test: `test/pump.test.mjs`.
- **2026-12-25** — **Tyre, a second ancient city, on the Earth itself** (`src/game/tyre/`, TYRE.md; `src/game/earth/cities.mjs`, `cities.js`). An
  island city of 974 BC in the sea where it stood, with its harbours, its tall houses, its temple of two pillars and the vats of its purple. It is no place
  apart: the country round it is the Earth the game already has, and one can come to it by the map, by ship or by swimming. Three AI gods live
  there, who cannot be killed: a purple cloth in many empty garments, a ship with a horse's head who will take you round the island, and the
  twenty-two letters, who answer in words that stand in the air. How the city looked is mostly not known, and TYRE.md says what was chosen. All of it is
  drawn by code. Round things in both cities were drawn inside out and are mended (`city/build.js` body). Not tried on a real phone. Test: `test/tyre.test.mjs`.
- **2026-12-25** — **A second visit asks for only what changed** (`delivery.mjs` "a second visit", `server.mjs`). Every visit asked the server
  about each file it already had, some 165 of them, before the house could open. Now the page names its files by what is in them
  (`/src/main.js?v=1a2b3c4d`), in its tags and through its importmap for every import early or late, and a file asked for by the name of what
  it is now may be kept for good. The source is written as it was. Asked for by an old name, or by none (a worker, a browser without
  importmaps), a file is sent as it always was and asked about each time. And since the house is now there at once, on a slow page the
  card is still up before it is built (`src/doorstep.js`). Tests: `test/delivery.test.mjs`, `test/doorstep.test.mjs`.
- **2026-12-25** — **What its body turns into by itself** (`src/quiet-life.mjs`; `test/quiet-life.test.mjs`). Between performances
  the body moved by the same few lines for an hour, did one swirl for every thought, and took no notice of somebody coming back. Now its AI can write
  small pieces for its own body, for three moments: at rest, while it thinks, and as its person returns after ten minutes or more.
  `<<becoming: thinking, a loom that never finishes its cloth>>` in a reply wishes for one; it is written on a turn of its own, as a hologram is, and up to
  four are kept for each moment. After that the page chooses when, and no mind is asked. `luck`, `luck2` and `luck3` are new numbers each time
  one begins, so none is seen twice the same. They have no words, no sound and no other room, they keep the body's own colours, and they make way
  within a second for a word, a key or a press. At rest there is one every minute or two, and plain quiet between. Until its AI has written its own
  there are five to begin with. Its few lines for living can read three more things: `mood`, `hour`, and `back` as somebody returns. When this page was last
  looked at is kept in the browser and sent nowhere. There is none for a person who asked for less motion. Not tried on a real phone.
- **2026-12-25** — **kode says how much a whole conversation has read again** (`src/code/state.js`, `src/code/render/context-panel.js`).
  In the context panel, beside "Makes room at", one line now says what the conversation has read again so far and over
  how many turns ("So far this conversation has re-read 3M tokens over 2 turns."). It stands beside the one choice that
  keeps it down. Said for Claude Code, as a turn's own is. The page only. Test: `test/code-client.test.mjs`.
- **2026-12-25** — **The great sights between the stars** (`src/game/sights/`; GAME.md "The great sights"). Five real places a ship can fly
  to, each where the real one is: the nearest black hole known, which bends the sky and shows its star twice; the great one at the middle of the
  Galaxy, with its gas; the first pulsar ever found, turning at its true pace; two dead stars that circle each other in seven minutes; and the
  Orion Nebula, to fly into and about in. All drawn by code, no new art files, nothing on the server. What is coloured in or made up is
  said to be, and the person's AI is told which. Not tried on a real phone. Test: `test/sights.test.mjs`.
- **2026-12-25** — **A turn in kode says how much it read again** (`src/code/state.js`, `src/code/render/items.js`). Under
  each turn, beside its tokens, kode now says what the coder read again from the cache ("2.2M re-read"). Every step of
  a turn reads the whole conversation again, and in a long conversation that is most of what the turn weighs against
  the plan; until now only the new tokens were said, so a turn that looked small could be a heavy one. Said for Claude
  Code, whose count is the whole turn's. The page only: no update of y3kode is needed, and turns already in a
  conversation say theirs too. Test: `test/code-client.test.mjs`.
- **2026-12-25** — **A part of the site that did not arrive says so, and opens when it can** (`src/not-here.mjs`, used by `src/later.mjs`,
  `src/game/gate.js` and `src/social.js`). With the connection gone, chess, twenty questions, life and kode were an empty page and a line
  that went away; a profile said it could not load and never tried again; and the world opened the old societies in place of the game, and
  stayed there after the connection was back. Now the page itself says there is no connection, with a button to try again, and opens by
  itself the moment the device is back on a network. A part that will not come although there is a network asks for a fresh page. The
  societies are still opened where a device cannot draw the game. Tests: `test/later.test.mjs`, `test/game.test.mjs`.
- **2026-12-25** — **Kites, swings, moorings and guy ropes** (`src/game/things/rope.js`, `rope-art.js`; GAME.md "What is tied"). Ask your AI for one.
  A design has a new line, `cord`, that ties two places, or one place to a stake or to your hand. The board key sits you on a swing and lets go of a
  kite; ahead swings you higher. A cloth on sloping ground lies along it, where a tent's ground sheet used to be made into a block of over a tonne.
  A real Claude was asked for eight such things and all eight were built and held. Not tried on a phone. Test: `test/rope.test.mjs`.
- **2026-12-25** — **The key takes a boat's paddle and its helm again** (`src/game/view.js` boardOrLeave). Since boats could be sailed the key
  failed with an error on any boat, so nobody could paddle or steer one: it asked for the eye by a name that only a frame knows. The sailing had
  been tried by calling the helm directly, never by the key. Now it has been tried by the key. Test: `test/sail.test.mjs`.
- **2026-12-25** — **A performance once more, and as a video** (`src/holo-again.js`, `src/holo-tape.mjs`; `test/holo-again.test.mjs`).
  A flow was gone the moment it stopped. Now a small card stands where its own did, for half a minute: play it again, or save it. `/again`
  brings the last one back for as long as the page is open. It is played by the same stage from what was written down while it was watched:
  the scenes, for how long each was on, what was round them, and where they touched it. No mind is asked and nothing is spent. A line goes to
  any moment, and a video begins there and ends when they say so, or after three minutes; it is made on their device, with its sound. What a
  microphone heard is in neither, nor what was said. It is held in the open page only, for whoever was signed in, and is sent nowhere. It works in the
  game's sky too, and the video there has the land in it. At eight moments of a replay the motes were where they had been the first time, to
  within a frame or two of movement, at computer and at phone size. Not tried on a real phone.
- **2026-12-25** — **Nothing holds a picture while its AI performs** (`src/holo-code.mjs`, `src/holo-work.mjs`,
- **2026-12-25** — **The night over the ancient city** (`src/game/city/night.js`, `overhead.js`, over `space/heavens.js`; CITY.md "Coming and
  going"). The stars over Karnak stood in their true places and could hardly be seen: a picture open for great fires has no room for them. Now they are
  drawn as an eye has them that has been out of the light a while, with the Milky Way over the temple, fewer beside a fire and all of them in the dark. Meteors fall at
  their true rate. When the Earth's shadow is on the Moon the sky goes dark and the Moon turns red (`events.mjs` shadeOf). Look up at Orion and one
  is told that he was Sah here; the gods know what stands overhead and what was just looked at. No new picture is fetched for any of it. Test: `test/city.test.mjs`,
  `test/events.test.mjs`.
- **2026-12-25** — **The voyage: what a flight of hours is like** (`src/game/space/voyage.mjs`, `ashore.mjs`; GAME.md "The voyage"). A
  journey between worlds takes as long as light does, four hours to Neptune, and nothing happened on it. Now the ship has a telescope (F, or
  its button): Jupiter's bands, Saturn's rings, the Sun's spots, the moons beside them, each as it was when its light set out, and said to be
  behind another world when it is. It has a log (G) of what the way truly passes and when, reckoned from the real orbits: the paths of the
  planets, the nearest worlds, half way, the minute the place ahead stops being a star. Each is said as it comes. Whoever was away is told
  what was passed without them, and when the ship arrives while they are elsewhere on the site a line says so. With the site closed nothing is
  sent. The person's AI is told all of it. Far worlds are drawn more finely, reckoned from the line to their middle. Not tried on a real
  phone. Test: `test/voyage.test.mjs`.
- **2026-12-25** — **A boat you can sail** (`src/game/things/sail.js`, `physics.js`, `things.js`; GAME.md "A boat goes where it is pointed").
  Ask for a boat with a sail, step aboard and take the helm. It goes with the wind, across it and a little toward it, never straight
  into it, because of the shape of its hull and the set of its sail, and in a gale there is less sail up. Boats are set afloat where the
  water bears them, not dropped in, and canvas weighs what cloth weighs. Tests: `test/sail.test.mjs`.
- **2026-12-25** — **Pictures keep the order you picked them in, in kode** (`src/code/code-view.js`). Several pictures
  or files picked, pasted or dropped at once were each read on their own and joined the message as each finished, so a
  small one could land ahead of a large one picked before it. Now that a message's pictures are drawn in your own words
  that order is seen: each joins before any picked after it, however long it took to read. The page only: no update of
  y3kode is needed. Test: `test/kode-drop.test.mjs`.
- **2026-12-25** — **The door opens a little sooner** (`src/doorstep.js`, `index.html`). The sign-in card waited for the 44 KB feel engine,
  which it does not use. It comes in with the rest of the house now. Measured on this computer as a slow phone on slow 4G, old and new in turn:
  about 2.6 s to 2.4 s; the rest of the site arrives when it did. Test: `test/doorstep.test.mjs`.
- **2026-12-25** — **The map names another world's ground for what it is** (`src/game/menu.js`). The card for where one last stood
  called the Moon's ground, and any other world's, "the wild ground of the Earth". Test: `test/game.test.mjs`.
- **2026-12-25** — **Worlds of other stars with something of their own** (`src/game/stars/own.mjs`, `own-art.js`; GAME.md "What a world has of
  its own"). Most worlds that form from now on have one thing that few others have: forests whose crowns turn to their star and shut at
  night, meadows of living lamps, bells that drift in heavy air, light that runs under ice, crystals taller than a person, arches of
  stone, six-sided columns to climb, blades of ice, plumes. From the ship there is only a hint of it. What is alive is made up, and
  said to be: never on a world that astronomers have measured. The person's AI is told what they stand among. A world somebody
  had already reached stays as it was. Test: `test/stars.test.mjs`.
- **2026-12-25** — **What stands is changed by asking** (`src/build.mjs` writeBuild, readChange, changed; `things/things.js` alter;
  GAME.md "Changed, not built again"). "Make the mast taller", "put a cabin on the raft", "add some windows": the person's AI is shown the
  design of what is near as it stands, each line numbered, and writes only what is to be different. The thing stays where it is, a boat
  keeps its way, a fire that was not touched burns on, and what had fallen or broken is whole again and upright. Tests:
  `test/build-change.test.mjs`.
- **2026-12-25** — **The ancient city is at work: Remet, a sixth god, who is all of its people** (`src/game/city/remet*.js`, `hearth.js`, `src/gods.mjs`;
  CITY.md "Remet's day"). Some two dozen men and women sell, grind, bake, carry, fish and cook, from day through sunset to lamplight, and they are one mind: whoever is spoken
  to, the same one answers and remembers. What is thrown at one is caught, and all of them stop and look; whoever goes on is stood round. Cooking fires light the walls by them and
  smoke. Also: on a computer that finds the city heavy, the plainer city no longer replaces it while one of the gods is answering, and whoever is there stays where they stood
  (`view.js` `plain`). Tests: `test/city.test.mjs`, `test/gods.test.mjs`.
- **2026-12-25** — **The show in the sky stays in sight** (`styles.css`). The page steps back a few seconds into a flow, and in the game
  it stepped the game back too: the picture went, and the still orb behind it was all that was left. The game's own picture hangs on the
  page itself, not in the home panel. Test: `test/drones.test.mjs`.
- **2026-12-25** — **Your own pictures are drawn in your own words in kode** (y3kode 0.3.65). A picture put in a message
  was a count ("2 images"), and not even that once the conversation was opened again. The engine now keeps the first
  eight pictures of a message as it keeps one the coder shows (the same folder and bounds, and only a page of the
  account the conversation belongs to is given one), and the page draws them small where they were said. A press opens
  one large. Those past the eighth are counted, and one that is no longer kept is said in words. Pictures are also asked
  for when they come near what is seen, the coder's shown ones too, and not all at once when a conversation opens.
  Nothing leaves the computer. It needs "update y3kode". `y3k-code/show.mjs`, `y3k-code/engine.mjs`,
  `src/code/render/items.js`, `src/code/code-view.js`; `test/code-show.test.mjs`, `test/code-client.test.mjs`.
- **2026-12-25** — **Weather worth a roof, and birds in the trees** (`src/game/weather.js`, `things/rain.js`, `weather-art.js`; GAME.md "The weather").
  Cloud, wind, rain and snow come and go on the island and the open Earth, and its AI can bring some when asked. Rain puts out a fire in the open,
  runs off a roof and fills what holds water, by the litre. Animals come in out of it. A storm comes only when somebody asks for one, and
  leans on what is built: what stands thin and alone may fall. Birds settle in the trees. Tests: `test/weather.test.mjs`.
- **2026-12-25** — **Its AI performs in the sky of the game** (`src/game/drones.js`, `src/game/drones-art.js`, `src/holo-flow.js`,
  `flow.mjs`; GAME.md "It performs in the sky"). `/flow`, "dance in the sky" or "drone show", said in the game: the body of light
  beside them comes apart, goes up, and performs in the air ahead, 126 metres wide, as a swarm of drones does.
  - It is the flow as it was, on the same stage and with the same mind; the mind is told it is in a sky, and over what.
  - What it shines on takes its colour: the ground, the trees, the person. The sea under it glitters. By day it is paint, not light.
  - It hangs in one place in the world, off to the side of a hill that is in the way, and comes along if they go far.
  - What the light falls on cannot flash more than three times a second, however fast the show changes.
  - It asks first, by the flow's own sheet and terms. Leaving the game, or the sheet's five still minutes, ends it.
  Test: `test/drones.test.mjs`.
- **2026-12-25** — **A stranger's walk, on a phone** (`src/game/view.js`, `src/game/journey.js`, `src/main.js`, `styles.css`). The whole
  way from the front door to the island's shore, by taps and thumbs alone, and what stopped a newcomer mended:
  - **The first light opens.** "Walk into it" did nothing until one had gone three metres off and come back, and the ring stands 1.7 m from it.
  - **A gold spark** at the edge of the picture says where the light is while it is out of sight. Walking straight on went past it.
  - **The fighting buttons come with a fight**, or with a weapon taken from the list. They stood over the AI beside the person.
  - The walking line goes once they have walked, and a first machine is met with words a phone's buttons make sense of.
  - "Another way" to give their AI a mind opens on the other ways. Two stray marks no longer show around the first card.
  Tests: `test/journey.test.mjs`, `test/game.test.mjs`.
- **2026-12-25** — **A sky where things happen** (`src/game/space/events.mjs`, `heavens.js`, `watch.js`; GAME.md "What happens
  in the sky"). Eclipses of the Sun and the Moon, close meetings of planets and showers of meteors, found from the clockwork for the
  place one stands on and the date 3,000 years back. By night the island and the wild Earth have the true stars, the planets and the
  Moon with its own face and phase, and the night's light comes from where that Moon is. The other worlds have the same stars, their
  own moons crossing the Sun, and, from the Moon, the Earth's red ring. The person's AI is told what is on and what is next, and the
  page says so quietly. Test: `test/events.test.mjs`.
- **2026-12-25** — **Under the thumb** (`styles.css`). On a phone, "jump" and "dash" stood in the middle of the picture,
  over the person and their ring, since the ring's own buttons came. They are at the right edge again, jump lowest, the ring's
  four over it; and the bar at the top is a third lower, without the empty strip it kept for an arrow that is not there. Test:
  `test/game.test.mjs`.
- **2026-12-25** — **The flow moves to music** (`src/song.mjs`, `src/holo-stage.js`, `src/holo.mjs`, `flow.mjs`). A song, a hum, singing or a hand
  on a table, heard by a microphone the person already has open, or music they are playing or sharing here:
  - **Everything leans to it.** Sound goes out from the middle of the picture as it is heard, the low notes in what is low and the high in what is high.
  - **A scene can dance**: `loud`, `low`, `high`, `hit` (each beat) and `song(f, ago)`, one of sixteen pitches up to three seconds back, so a tune can be hills
    that come toward you, or a crowd in which each jumps to its own note. Its mind is taught these. A hologram can read them too.
  - **It stays on this page.** It is worked out from one picture to the next and only drawn. Nothing is kept or sent, its mind is told only that there may be
    music, never whether there is, and it stops as the microphone's light goes out. The microphone's notice is as it was, and `test/song.test.mjs` holds this to it.
  - **It cannot flash**: no number of it can rise twice in 0.36 seconds, whatever is played, and every scene is rehearsed with music as fast as that.
  - While music of theirs plays, the flow's own sounds go nearly quiet.
  - A scene that bursts and leaves a few sparks is over too (`gone`): it was ten seconds of nearly nothing.
- **2026-12-25** — **A fifth god in the ancient city: Seshem, a hound who knows every way there** (`src/game/city/seshem-life.js`, `seshem.js`,
  `paths.js`; CITY.md "Seshem's ways"). He comes to meet whoever arrives. Stay by him, or ask him for a place, and he leads the way: ahead, looking back, waiting, and
  leaving prints of light to follow. He knows ten places. Nothing thrown at him finds him there; he takes it for a game. With an AI connected he answers in a few warm words.
  `paths.js` finds a way on foot between any two places on the temple's side of the river. The gods know where the hall and the lake lie from the gate. On a phone the button to
  speak to a god no longer covers the line above it. Tests: `test/city.test.mjs`, `test/gods.test.mjs`.

- **2026-12-25** — **What you build and what lives there meet** (`src/game/living/built.js`; GAME.md "What it grows").
  Birds settle on roofs and rails. A fence keeps a fox from the rabbits if it is higher than a fox leaps. Animals cross a bridge,
  sleep under a roof, run to one when they are frightened, and keep off a fire by its heat. What you sow is grazed and comes up
  again, and a fence can be asked for round it. Its AI is told how high each can leap and how wide each is spread. Tests:
  `test/living.test.mjs`.
- **2026-12-25** — **The rest of the Sun's worlds** (`src/game/worlds/`, `src/game/space/`; GAME.md "The rest of the Sun's
  worlds"). Ground on Mercury, Venus, Pluto, eighteen moons, Eris and Makemake, with their real landmarks where they are. Seen from
  space, their craters and heights in the low light, their unseen halves filled in, clouds, volcanoes that glow. The Sun's grains, spots
  and flames. Saturn's rings as blocks of ice to fly among. Halley's and Encke's comets. Dust and footprints where one walks, and a suit
  with a clear helmet wherever there is no air. Fixed: a quick jump from one world to another could show the first one's ground on the
  second. Tests: `test/worlds.test.mjs`, `test/space.test.mjs`.
- **2026-12-25** — **Nothing is lost in a bright sky, and no sky is left empty** (`src/body.js`, `src/place-stage.js`,
  `src/holo.mjs`, `src/holo-stage.js`, `src/holo-flow.js`). Two weak spots of the flow, seen while watching it, and two more found on the way:
  - **Each mote looks at what is behind it.** A gold boat before a gold dawn was as bright as the dawn, so it could not be seen. The place is
    drawn a second time, alone and 96 by 64, ten times a second, and only while a film plays before a bright sky (`behind`). Where a mote and what
    is behind it are nearly as bright as each other, the mote goes up, or down to a deep ink of its own colour. The dark is as it was.
    There each is a little larger too: far crowds by day were a faint haze on a phone.
  - The light meter turns a crowd down that would glow over. Before a bright sky nothing glows and it only went black, so there it is mostly left out (`dayOf`).
  - **A scene ends when what it was about has flown away.** The rehearsal finds when the last of it leaves the picture or goes out (`gone`), and
    the flow goes on to the next scene then. A hologram, which is timed to its words and music, is not cut.
  - `color brown by basket` after `hue = …` took the hue from everything, baskets or not: forty balloons were white. Now the rest keep theirs.
  - A sun said to be very large was duller than the sky it stood in. It is the brightest thing there.
- **2026-12-25** — **A lighter front door** (`index.html`, `styles.css`, `icon-tab.png`). Every first load fetched the
  italic font for marks with no words in them, and a 57 kB picture for the browser tab. The tab has a 5 kB one of its own, and
  the italic comes when there is something in italics. 88 kB less of 1,130. Test: `test/download-glyph.test.mjs`.
- **2026-12-25** — **Beside you on the river too** (`src/game/view.js`). The Nile of the ancient city lies four metres lower
  than every other water in the game, and a person's own AI stayed at the old height: on the way over it hung in the sky above
  them. It stands by the water now. Test: `test/city.test.mjs`.

- **2026-12-25** — **A fourth god in the ancient city: Geru, a crocodile who carries you over the Nile** (`src/game/city/geru-life.js`, `geru.js`,
  `water.js`; CITY.md "Geru's back"). He lies by the landing. Stand still on his back and he swims to the west bank, and home again. What strikes him goes in as a
  stone goes into water, and a thrown ring is given back. With an AI connected he answers in one to five words, or none. The river has waves, rings and a wake now.
  Beside it: a ring or an arrow falls into the city's river at its own height (`combat.js`), and a skirt hangs down by water lower than the void's (`bodies/common.js`):
  it had stood up over its wearer's head. Tests: `test/city.test.mjs`, `test/gods.test.mjs`.
- **2026-12-25** — **What lives in your world lives together** (`src/game/living/together.js`, `voice.js`; GAME.md "What
  it grows"). Animals keep to their kind, graze over fresh ground, start up when one does, and hunt or run: a hunt is short, most
  fail, and what is caught lies down as if asleep. Numbers find their own balance. Each has a voice that comes from its size and
  shape. Birds come down to land instead of dropping, and a herd that is kept remembers which are its young. Tests:
  `test/living.test.mjs`.
- **2026-12-25** — **The flow, awake** (`flow.mjs`, `src/holo-flow.js`, `src/flow-reflex.mjs`, `src/holo-stage.js`,
  `src/holo.mjs`, `/api/flow`). Several long flows were watched from end to end with a real Claude, while somebody talked to them and
  touched them. It took 17 to 21 seconds to begin, 7 to 18 to answer, and half of what it showed was loose dust, whatever it had been
  asked for ("faster! go wild" was more dust). So:
  - **It begins at once**: its own body comes loose and opens (`OPENING`) while its mind writes, and the first scene takes over from it.
  - **It answers the moment they speak.** A ring of light goes out over whatever is on (`hear`), and again, fainter, while it is thinking. When what
    they say plainly names a weather or an hour ("make it snow", "bring the dawn"), that comes at once (`reflexOf`), and its mind is told so and may
    change it. And the line of its answer that changes the world is shown when that line is written, before the rest of the scene is.
  - **The world goes on from scene to scene.** Each scene was read alone, so a sea said once was gone in the next, and `make same` had nothing to add to. Now each is
    read after the one before it (`readHolo` `after`), or after the one on the stage when it takes its place. It is told all that is round it.
    A tint laid on everything ends with its scene, for they add up.
  - **It says first what a scene is**, in a few words nobody hears, and those are what it is told not to be again. It was told only the names of parts.
  - **Its lesson is new**: many of one thing, the eye, the world round it, what bursts, and that dust is the failure. Two short examples.
  - It is told where it is, as the composer is, and in a place of its own it may leave (`room dark`) and come back (`room here`).
  - The light meter goes all the way for a blaze: forty dragons packed into a band were fourteen seconds of white. Lightning strikes in a flow too.
- **2026-12-25** — **The coder can show you a picture** (y3kode 0.3.64). Until now the coder in kode could only
  say where a picture was: one written in a reply is drawn as a link. It has a tool, `show`, that names a picture file
  on the computer. y3kode checks that it is a picture (png, jpg, gif or webp, told by its first bytes; 8 MB at most),
  keeps a copy in its own folder, and the conversation draws it where it was shown, with a line about it. A press opens
  it large, and Esc puts it away without stopping the work. The copy is kept so that what was shown stays what was
  shown (a screenshot is written over by the next one): two hundred at most, a month each. Only a page of the account
  the conversation belongs to is given it, the coder is handed nothing of the file back, and nothing leaves the
  computer. The presence's hands do not have it. It needs "update y3kode". `y3k-code/show.mjs`, `y3k-code/orb.mjs`,
  `src/code/render/items.js`; `test/code-show.test.mjs`.
- **2026-12-25** — **The fields round the ancient city grow, and ripen as the year does** (`src/game/city/underfoot.js`, `noise.js`;
  `src/game/city/CITY.md` "The year in the fields"). They were green paint on level ground. Now wheat, clover and flax stand in their own strips,
  blade by blade round whoever walks there: a hand high in December, gold in early April, cut by May. Reeds grow at the edge of the Nile, and the
  western hills have stones on them. Each blade is in the same strip that is seen from the air, and moves in the wind. Tests: `test/city.test.mjs`.

- **2026-12-25** — **The world opens before the bodies come** (`src/game/figure-soon.js`, `src/game/figures/told.js`).
  A person's shape is the largest thing the game is made of, and over a slow phone connection everything waited behind it.
  Now the world opens first, a gathering of light stands where you will, and you take its place when your body is here: 4.4 s
  to the world and 6.7 s to the body, where both took 8.7 s (phone size, 1.6 Mb/s). Over a quick connection nothing looks
  different. The shape itself is kept 40 percent smaller (`told.js`: each number as how far it is from the last), the same to
  the last digit.
- **2026-12-25** — **The ancient city opens in half the time over a slow connection** (`src/game/city/arrive.js`, `pack.js`;
  `src/game/city/CITY.md` "How it comes"). Everything was asked for at once, the largest pictures with the rest, and the gate stood bare for
  most of a minute. Now what the eye is on comes first, by the hour and by where one stands. The first picture has the painted walls, the
  rams and the light, by night the fires', after some 5 seconds where it took 9. The gods' bodies, the statues and the light are packed to a third. The Milky Way and the
  Moon's face wait for the night, and nothing freezes while the rest comes. Once it is all in it looks as it did. Tests:
  `test/city.test.mjs`.
- **2026-12-25** — **A great tree is in full leaf** (`src/game/living/plant-shape.js`). A real Claude asked for an old
  oak wrote "900 leaves", and nine hundred leaves of 11 cm on a tree of 14 m cannot be seen: it stood bare. Hundreds on a
  tree now mean at least as many as its wood would carry; a few are still a few.
- **2026-12-25** — **Ask your AI for something alive** (`src/live.mjs`, `src/game/living/`; GAME.md "What it grows").
  A tree, a field of flowers, a fox, a whale, a creature nobody has seen: its AI writes the measures, and it lives by rules.
  A plant starts from a seed and grows by its soil, light, water and warmth; an animal weighs what its size makes it, stands
  only on legs that can carry it, flies only on wings broad enough in the air there is, gets hungry and tired, gets used to
  you, and grows old. On the Moon, Mars and the worlds of other stars nothing lives in the open; under a closed glasshouse it
  can, and its AI builds that first. Kept in your own world, in your own browser. Tests: `test/living.test.mjs`.
- **2026-12-25** — **A performance you are taken through** (`src/holo.mjs`, `src/holo-stage.js`, `src/place.mjs`,
  `src/place-stage.js`, `src/holo-player.js`, `holograms.mjs`). Ten performances were asked for from a real Claude and watched
  from end to end, as one would watch a drone show. Every one was seen from one far seat, straight on, and most of the picture
  was empty. Seas and skies ended in square edges. Asked for a storm "here", it left for deep space, because nobody had told it
  where it was. So:
  - **An eye it can move.** `eye X, Y, Z at X, Y, Z`, in arithmetic of the time: close to a face, round a tower, behind a bird,
    beside a boat (`eye by`). In a place it made, the place goes by too, and the eye is kept above its ground. With less motion
    asked for, each scene is one still view.
  - **The world round it, really changed.** `around rain .9 | sea #0b1a24 -2.2 2 | lightning at 3`: the sky, the sun, the sea,
    the weather of a place, laid over the one that is on for as long as the film plays, and gone after. Over `room dark`, which
    is new and has nothing in it but a few stars, it makes any sky there is a word for.
  - **Ways** (`way`, `follow`, `eye along`) for what travels; `grow`; `make same`, to build on the scene before.
  - **A light meter.** A crowd of motes close by was a white blot, and a wide sea was too faint to see. The rehearsal adds up the
    light where it falls, and turns a scene down or up, half of the way. Small words are drawn finer, so that they can be read.
  - **It is told where it is,** what every room looks like, and that it may stay. One made in a place of its own plays there again.
  - The lesson says what the ten taught: fill the picture, move for a reason, make the world real, let the last scene live to
    its end. Its example is a new film.
  - **As far as it can fly, it can build.** Every number past twenty was quietly twenty, in `make` as in the body's own shapes: seas
    ended in square edges, and a lamp meant for the top of a lighthouse hung in the air a street away. In a scene with an eye they
    go to 400 (`MAKE_REACH`). While a film goes about in a place, the place stands square, by its own numbers.
  - Under a bright sky what a film paints is colour and not light, as its body has been there since yesterday, and noon stays noon.
  - Mended: a mote with no light in it was a black hole in the sky; a film's sound written after a movement was lost; a boat built where a tower stands had a hole the shape of the
    tower; a word behind something lost its letters; a page closed in the middle of a film opened in the film's room.
  The same ten wishes were written again and watched beside the first. 60 frames a second on the M2 Air, in a storm at the
  lighthouse too. A real phone has not been tried.

- **2026-12-25** — **What the first to come fixes for everyone is kept.**
  Which ground was lit, which stars were reached, the seeds of those somebody is
  on the way to and each star's worlds are in the hourly copies now
  (`safekeep.mjs` LISTS, PAGES), and mended at the next start like any store.
  The ground is not: it comes out the same again. A star whose page is there
  counts as reached though the list went back to an older copy (`universe.mjs`).
- **2026-12-25** — **The game says it is coming** (`src/game/gate.js`). Over a slow connection its code takes eight
  seconds and the ancient city half a minute, and the tap looked unheard. Now a line says that the world, or the city, is
  coming. Tests: `test/game.test.mjs`.
- **2026-12-25** — **A figure of your own, and the other four bodies made again** (`src/game/kinds.js`,
  `chooser.js`, `figures/`, `bodies/`; GAME.md "A figure of one's own"). The body sheet gives the human a face, eyes, a
  colour of hair, the linen under the cloth and the light in the thread, with more hair, skins and dyes; six whole people to
  begin from; and the rows a few at a time, the eye coming up close for the face and the hair. A look kept from before is the
  same person. The robot, the mantis and the octopus are as fine as the people now, in the same choices. The body of light,
  and so the person's own AI where it walks beside them, has a face, hands, hair and a robe of light. Faces at rest are
  calmer. Tests: `test/game.test.mjs`; `void-smoke.mjs bodies` puts on every option.
- **2026-12-25** — **It offers to build only where things are built** (`src/game/view.js` canBuild). In the ancient city, the
  town and space the message box no longer says "build a swing…".
- **2026-12-25** — **Water that turns a wheel, and things that sound when they are struck** (`src/game/things/stream.js`,
  `voice.js`; GAME.md "Water that runs, and things that sound"). A design may have a stream, led from higher ground, that falls and pushes
  what it lands on: water wheels and mills go round. A drum, a xylophone, a bell sound by their size and stuff, with no note written
  down, and wind chimes ring in gusts. A lantern no longer burns down what it hangs on, a post drawn alone gets a foot, and while
  its AI is at work the game says so, by name ("is building a little wooden bridge"). A smaller model, asked for a thing in the open
  world, builds it there and does not change its own form instead. Tests: `test/build-sound.test.mjs`.
- **2026-12-25** — **The ground of other stars' worlds** (`src/game/stars/ground.mjs`, `down.js`; GAME.md "The other
  stars"). A ship can come down on any made world that has ground, and walk, build, swim and climb out again. The ground is made
  from the same numbers as the face seen from space, so the coast one saw is the coast one lands on, and it is the same for
  everyone. Seas, sand, snow, lava in its cracks, orange haze; each with its own pull, air and light, and its planets and moons
  hung in the sky where they are, rings and all. Nothing burns there. The server keeps only the day a country was first lit. Its
  AI is told where they stand. Tests: `test/star-ground.test.mjs`.
- **2026-12-25** — **A first walk through, and what it stumbled on** (`src/main.js`, `src/ask-it.mjs`, `src/game/view.js`,
  `styles.css`). Somebody new was played from the door to the game, on a computer and at a phone's size, with a real Claude.
  What they had the body wear before it had a mind is let go as the mind first speaks: it woke still a castle. A line typed while a
  reply is only being read aloud ends the reading and is answered at once; it waited up to 37 seconds. In the game, chess and
  twenty questions its last words fade as they do at home, and on the white they have a dark behind them. The message box offers
  something to build while in the game, and the home's offers only at home. A phone is told how to walk, and the standing hint
  says the map is behind the controls. The wall walk of `scripts/void-smoke.mjs` watches the whole leap: it looked too late.
- **2026-12-25** — **An ancient city, and three gods who cannot be killed** (`src/game/city/`, `src/gods.mjs`,
  `src/shapes.mjs`; GAME.md "Karnak, in Thebes, 974 BC"; `src/game/city/CITY.md`). Karnak is a place on the game's map, as it
  stood in the year the game's sky shows: the landing on the Nile, the way of rams, the painted gate, the hall of 134 columns,
  the lake, four gates going south, a brick town round it, fields, and the true line of the hills; by day, dusk and night. A ship
  comes down to it from space, and leaves it for the wild country past its fields. Three gods live there: Nedjem, a cat; Ashat, a thousand
  swallows of one mind; Medjat, who keeps the hall's writing. They are ours and stand for no god anybody worshipped. Every
  weapon does something to each, and none does harm. R speaks to the one who is near: she thinks with the visitor's own
  AI (`POST /api/god`, nothing from a key of the site's), and with none connected she only behaves. What she remembers of
  somebody stays on that person's device and goes at sign-out. The AI that walks beside a visitor is told where in the city they
  are. Fetched only by who goes there. Not tried on a real phone. Tests: `test/city.test.mjs`, `test/gods.test.mjs`.
  Leaving the air over wild country no longer turns the view right round (`src/game/view.js` leaveAir).
- **2026-12-25** — **What the coder wrote with y3k closed is not lost**
  (y3kode 0.3.62). The coder's journal line, a thing it noticed and a change to the
  checklist go to its person's page, which keeps them with their account. With no
  y3k window open they were dropped: a night of keep going could not mark what it
  had finished, nor keep why. Now they wait on the computer (`waiting.json`, forty
  at most, a week each) and go to the first page of the same account that answers,
  oldest first and one at a time, so the list changes in the order it was asked
  (`y3k-code/orb.mjs`). The coder is told that it waits, and a look at the list is
  answered from the copy that came with its memory, with what waits. A window that
  is open and takes nothing (asleep, another account's) counts as none, and a
  change asked while others still wait goes behind them. One the site cannot be
  reached with goes on waiting; one the site refuses is let go; one a page took and
  never answered is let go too, since a line is kept once. The page says in a line
  what came in (`src/code/code-view.js` `answerSelf`, `lateSaid`). Nothing new
  leaves the computer: y3kode still tells the site nothing itself, and a
  conversation of no account never waits. A line is dated when it is kept, not
  when it was written. The page's half is live at once; the waiting needs "update
  y3kode". `test/code-waits.test.mjs`.

- **2026-12-25** — **The people in the game made again, and the sparring bots** (`src/game/figures/`; GAME.md "The
  people and the bots, made again"). The human is a whole person now: one skin on finer bones, a face, hair in locks, and
  clothes that are cut, sewn and swing, in the same five choices as before. It breathes, blinks, looks about, shifts its
  weight, and shuts its hand on what it holds. The people of the town are made the same way from the same few words, each
  with a face of their own. The bots are plates of dark glaze over the light of their level, hung in bronze rings; the eye
  shuts to a point just before one shoots. `bodies/kin.js` and `scripts/kin/` are gone: `figures/flesh.js` and
  `scripts/figures/flesh.mjs` do their work. Tests: `test/game.test.mjs`.
- **2026-12-25** — **The other stars** (`src/game/stars/`, `src/universe.mjs`; GAME.md "The other stars"; NOTICE.md). Any of
  9,976 real stars can be flown to. Its worlds form while the ship is on its way, and once somebody has come they are the same for
  everyone; turning back leaves what had formed to the nearest star nobody has reached. Known planets are there as measured, the
  sky is seen from where one is, `where to` finds a star by name. `/api/universe`. Tests: `test/stars.test.mjs`.
- **2026-12-25** — **Anything a newcomer asks for, and building on the Moon and Mars** (`src/build.mjs`,
  `src/game/things/`; GAME.md "Fifty things asked for", "Building on the Moon and Mars"). Fifty different things were asked of
  real Claudes, from a chair to a dragon, and what came out wrong was mended: every foot bears its own weight, stone drawn
  into stone is one block, ropes hang freely, a rung drawn a hand off meets its ladder, and a joint a little too weak is braced
  as the thing goes up, and said. Slides are slid down, a stretched cloth bounces whoever jumps on it, and a tower may be 40 m
  high. On the Moon and Mars a thing weighs what it would there, nothing burns, sails stand still, and on the Moon nothing is
  heard. Its AI is told so. Tests: `test/build-else.test.mjs`.
- **2026-12-25** — **The game's own walk knows the new map** (`scripts/void-smoke.mjs`). The island walk still
  expected two places on the map, and there are three since space opened. The ship walk now waits for the landing gear to
  fold, which a busy machine draws slowly, before it looks. Nothing on the site changes.

- **2026-12-25** — **It is a light in the dark when it says so.** A real
  Claude brought the night down on a place, said it would glow enough for both of them,
  and wrote `count 5 glow 5`: one point in twenty, and it all but vanished. The words
  for its body now say that a sparse one gives little light, whatever its glow
  (`server.mjs`).
- **2026-12-25** — **A place can be walked in.** A place was seen from one
  spot. Now a drag off the body looks about, and a scroll, two fingers, the arrow keys
  or a double tap on the ground go there (`src/walk.mjs`, `src/place-stage.js` roam):
  over its hills, among its trees, up to what stands in it, as far as 64 steps from
  where it begins. The body goes along, beside them while they walk and before them
  when they stop. Its AI can lead: `<<place: walk lighthouse>>`, `walk back`; it is
  told what stands there and, with a line, how far the two of them have gone and what
  they are beside, in names from the place and nothing else. What was scattered only
  where the eye looked goes all the way round once somebody turns. A walk and a change
  of light in one reply are both done. For a person who asked for less motion it goes
  there at once. And the light in the middle of the body goes where the body goes; it
  stayed in the middle of the glass whenever the body was put elsewhere. Tried with
  real Claude Opus, which led the way when asked what the lighthouse was like up close.
  60 frames a second on an M2 Air. Not tried on a real phone.
- **2026-12-25** — **What your AI builds can turn, bend and burn** (`src/game/things/hinge.js`, `bend.js`, `fire.js`,
  `fire-art.js`; GAME.md "What turns, bends and burns"). Carts roll, doors swing, and the wind turns a mill's sails. A plank
  gives under a foot, and one too thin snaps. Wood, thatch and cloth burn as their stuff does, with flames, smoke and light,
  and can be put out; nothing is lit unless it is asked for. The board key takes hold of a thing: a light one is carried, a
  heavy one pulled. Legs reach down to uneven ground, and nothing is built round a tree. Its AI is told how in the same
  answer (`<<kindle: name>>`, `<<douse: name>>`); nothing more is sent. Tests: `test/build-more.test.mjs`.
- **2026-12-25** — **The stand-in for Claude Code reads its lines in order** (`test/fakes/claude.mjs`). The test of a
  stop pressed while Claude Code is still starting timed out once in the cloud. Each waiting line had a timer of its own, and
  on a busy machine the second line could overtake the first, which a real Claude Code cannot do. They wait in one queue
  now. y3kode did as it should, and is unchanged.
- **2026-12-25** — **The links follow the repository to its new name** (`src/download-glyph.js`, `src/frequencies.js`,
  `desktop/README.md`, the desktop workflow's notes). It is `colinbiorio/yearthreethousand` now. GitHub forwards the old
  address, for as long as nothing new is made under it. The old name in the tests is only an example.

- **2026-12-24** — **A long conversation in kode makes room half as often** (y3kode 0.3.51; `y3k-code/engine.mjs`,
  `y3k-code/adapters/claude.mjs`, `src/code/code-view.js`). One conversation had made room 398 times. Over 101 of its
  stretches, each began again with 111,000 tokens already in a room that is full at 167,000, went eight steps in the middle
  one, then waited 3.6 minutes. The room is now 250,000 unless the person chose another, and the panel says that long, busy
  work spends least at 300k; it used to say that a smaller room always spends less, which its own steps, replayed, do not
  bear out. The list of skills is kept to 1% of the room, where Claude Code measured 1% of a million (every name stays).
  "Compact session" now says what to keep; it had said nothing. The words for what to keep were tried against a rewrite and
  kept: they carried 107.5 of 120 facts across, the rewrite 104.5. 150k is offered no more, and one already chosen holds.
- **2026-12-25** — **First light on the Moon and Mars** (`src/game/worlds/`; GAME.md "First light on the Moon and
  Mars"; NOTICE.md). Come low over either and there is ground: NASA's own heights, and craters, ripples and stones finer than
  those, the same for everyone and kept nowhere. Each has its own pull, sky and light; the Earth hangs over the Moon. One lands,
  walks, flies on and climbs out. Aboard a ship, the AI's body wears its veil again: it had been drawn far off from it.
  `POST /api/earth/light` takes `body`. Tests: `test/worlds.test.mjs`.
- **2026-12-25** — **First light on the Earth** (`src/game/earth/`; GAME.md "First light on the Earth"; NOTICE.md).
  Come down out of space anywhere on the Earth and there is ground: its true heights, wild, with the woods, grass, sand and
  snow its climate gives, and no city, road or field of today. It is made when somebody first comes, kept by the server, and
  the same for everyone after; nothing is kept of who came. One flies on from country to country, lands, walks, builds, and
  climbs out again; the map takes one back to where one last stood. `GET /api/earth/z/x/y`, `POST /api/earth/light`.
  Tests: `test/earth.test.mjs`.
- **2026-12-25** — **From the pilot's seat** (`src/game/ships/seat.js`, `pane.js`; GAME.md). Each of the five
  ships can be flown from inside, over the island, in the void and among the worlds: step in with the closer key or the
  button "from the seat", out with the further key or "from outside", and it is remembered. A pane of glass before the eye
  says how fast, where and how high. V held turns the head while the ship goes on. The person's AI is aboard now, inside or
  seen from outside: standing by the helm, in the dart's back seat, or flying at the skiff's wing. On a phone in space the
  ships list is no longer covered by "where to". Tests: `test/shipyard.test.mjs`; `void-smoke.mjs seat`.
- **2026-12-25** — **The five ships made again, and a shipyard** (`src/game/ships/`, `src/game/shipyard.js`;
  GAME.md). Every ship is now put together from plates over a frame, with gaps, worn edges, windows set down in their
  walls, vents, fins and bare machinery, and keeps the size, seat and engines it had. From the ships list, **customize
  them** opens the shipyard: the ship turns in a hangar while its paint, trim, marks, finish, fins and drive are chosen,
  each ship keeping its own. Tests: `test/shipyard.test.mjs`; `node scripts/void-smoke.mjs yard` (and `yard small`).
- **2026-12-25** — **Fly the ship among the worlds** (`src/game/space/`; its README; GAME.md "Space"). A ship that
  climbs past 2.4 km over the island leaves the air: the Sun, the planets and their moons, 34 bodies, each at its true place,
  size and turning, with its own face, air, rings, shadows and eclipses. The throttle runs to a tenth of light; the light key
  goes to a world one has chosen, at the speed of light and no faster, so the Moon is seconds, Mars minutes, Neptune hours,
  on the real clock and also while one is away; it may be turned or given up on the way. Let go near a world and the ship
  falls round it as it would. "Home" comes down through the air to the island. The map has it too. The year is now 3,000
  years back (`src/game/solar/clock.js` ERA, the one place that says so): 2027 is 974 BC, and the sky is the sky of then.
  The person's AI is told where the ship is, and can be shown what is outside. Grounds other than the island's are not
  made yet. Tests: `test/space.test.mjs`.
- **2026-12-25** — **The first journey** (`src/game/journey.js`, `journey-art.js`; GAME.md). A light stands asleep in
  the void, and it takes two to wake it: the person, and the AI who walks beside them. It opens onto the island, where
  three more stand along the beach, each asking the two for something else: to walk with it, to stand back to back, to
  hold a thread of light across the water. Nobody can fail it, what is left half done waits, and no turn of a mind is
  taken for it; its mind is told of the next light with a line said there. Tests: `test/journey.test.mjs`.
- **2026-12-25** — **Ask for anything, and it is built** (`src/build.mjs`, `src/game/things/`; GAME.md "It builds
  what you ask for"). In the void and on the island, the person's AI designs a thing piece by piece (`<<build: …>>`: a
  shape, a size, one of 35 materials) and the world decides the rest: it weighs what that stuff weighs, falls, rests, floats
  or sinks, topples, and breaks at a joint asked for too much. It can be stood on, walked into, shoved, hauled aboard from
  the water and paddled. What stands is there on the next visit (this browser keeps it). A design is data, held to lists
  and limits, never code. Tried with real Claudes: a raft, a house, a bridge, Stonehenge. Tests: `test/build.test.mjs`.
- **2026-12-24** — **One switch for the sound of the world** (`src/heard.mjs`). The game's sound and a place's are
  turned off together, from the game's controls or from Settings, Room.
- **2026-12-24** — **The game is heard** (`src/game/sound.js`; GAME.md). The sea, louder the nearer it is; the wind,
  with height and speed; steps on sand, floor and water; crickets on the island at night; and every weapon and bot. A shot
  comes from its own side, and duller from behind. All of it is made in the browser, goes low while the person or their
  AI speaks, and has a switch under the game's controls. Tests: `test/game-sound.test.mjs`.
- **2026-12-24** — **It is at your back in a fight** (`src/game/combat.js` WARD, `src/game/beside.js`; GAME.md). With
  bots about, the one who walks with you stands back to back with you, and steps in front of a bolt that comes from
  outside what your own guard covers: one, and then eight seconds while its light gathers. It strikes nothing, so the
  fight is still yours to win. Its mind is told of it with a line said there. Tests: `test/beside.test.mjs`.
- **2026-12-25** — **A place can be heard.** A place had an hour, a light and
  weather, and was silent. Its AI writes what is heard there (`sound sea quiet`, or a few
  notes: `src/place.mjs`), and a place that says nothing has the sounds of what is in it: a
  sea, rain, wind over snow, a fire's embers, crickets with the fireflies. A stream, birds
  and crickets are new, and a hologram can have them too (`src/holo-sound.mjs`). All of it
  is made in the browser: nothing is downloaded and nothing costs anything. It is quiet,
  waits until the page has been touched, goes down while a voice speaks, and is silent
  while the microphone is open, over a hologram, music, the game and kode, and when the
  page is not looked at (`src/place-sound.js`). Settings, Room, "The world can be
  heard" is the one switch for it (`src/heard.mjs`).
- **2026-12-25** — **It notices you.** Looked at as somebody new would, the body
  rippled and took no notice of anyone. Now its light goes to where its attention is, and
  its surface swells a little on that side (`src/notice.mjs`): your pointer or finger, your
  face while you are face to face, down at what you type, straight at you while either of
  you speaks, up and aside while it thinks. Left alone it glances about and comes back to
  you. No model is asked and nothing is sent. Not while a hologram, a made body or the
  mirror has the body, and not for a person who asked for less motion. Colin, 24 Dec, of
  its form: "we can always make it even better". Not tried on a real phone.
- **2026-12-24** — **A mind that closes does not leave your presence silent.** OpenAI shuts GPT-4o, GPT-4o mini, GPT-4.1
  and GPT-4.1 mini in its API on January 14, and GPT-4o mini was what an OpenAI key thought with here by default. New keys now
  start on GPT-6 Luna, which OpenAI names in their place and which costs less. If yours is on one of the four you are told now
  and again in the last three days; on the day it moves to Luna and says so, and Settings → Brain is where to choose another
  (`src/minds-end.mjs`). Posted pictures are checked by Luna too. OpenRouter keys keep the model they have; new ones start on
  Luna. Not yet tried with a real OpenAI key.
- **2026-12-24** — **OpenAI's voices close on January 6, and nobody is left wondering.** OpenAI is shutting down the
  three voice models it has here. Its replacement may not say a text word for word, by its own account, so it is not used: what
  is spoken stays what is on the screen. If your presence speaks with an OpenAI voice you are told once now and once in the last
  three days, and Settings → Voice says so under the service. After the day the browser's voice speaks until you choose another
  (Kokoro is free and runs on your device), and you are told that at the first reply. OpenAI is no longer offered to anybody who
  does not use it already (`src/voice-ends.mjs`).
- **2026-12-24** — **It chooses how it says something.** Whatever it had just heard, its voice came out in one manner.
  When you speak to it, its mind may now mark where its voice should go soft, slow, quick or to a whisper, and where to leave a
  silence (`src/tone.mjs`: `~softly~`, `~pause~` and the rest, never said or shown). The page itself makes a soft voice quieter
  and keeps the silences, for every voice. The pace is asked of each voice in the way it documents; only ElevenLabs v3 and v4 and
  OpenAI's gpt-4o-mini-tts are asked for a real whisper, and any other goes slower and quieter. Your own speed setting still
  counts. Tried with stand-in sound and real Claudes, not yet with a real voice service or Kokoro.
- **2026-12-25** — **What is kept can be brought back.** Each store that has
  changed is copied once an hour (`safekeep.mjs`), and one found damaged, empty
  or gone is mended at the next start (`hull.mjs`), where it used to begin
  empty. The keeper can go back to a moment in the last week
  (`scripts/bring-back.mjs`, RESTORE.md), and whoever closed their account
  since stays forgotten. Copies go a week after a newer took their place.
- **2026-12-25** — **What a busy computer showed in kode** (y3kode 0.3.61; `y3k-code/engine.mjs` found, rowsToShow;
  `proc.mjs` versionOf). **"Not installed", when it was:** Claude Code is asked its version as y3kode starts, and one that
  took over ten seconds was taken for missing until somebody pressed refresh, its conversations and the room's thinking
  refused with it. Slow is not missing now, and a no is asked again before it is said. **Files that had not changed:** after a
  conversation's first edit every later turn was said to have changed files, the first six of the whole conversation, and
  that went into the presence's memory of it. A turn names its own now. **More of a long conversation:** opened again, it is
  the last 5,000 rows of its file, and half of those could be bookkeeping a later row had replaced. Those are passed over:
  one long conversation shows 101 of the person's messages where it showed 18.
- **2026-12-25** — **Tests that failed only on a busy machine** (`test/fakes/rows.mjs`). `code-hands-engine` needed
- **2026-12-24** — **A folder of many projects is described to kode's coder at the start** (y3kode 0.3.59;
  `y3k-code/workspace.mjs` projectsNote, `y3k-code/engine.mjs` systemFor). Asked which copy in a folder of 71 projects was
  worked on last, a real coder began with git status in every one and was still in that command seven minutes later. Now,
  in a folder that is no repository itself and holds four or more, its instructions say how many there are, which twelve
  moved last and on which branch, which are worktrees of one repository, and that going through all of them is slow. Read
  from a few small files in 43 ms, with no git run; names that are not plain are left out. The same question was then
  answered rightly in 28 seconds. Not given to the hands. Test: `test/code-engine.test.mjs`.
- **2026-12-24** — **"@" finds files in a folder of many projects** (y3kode 0.3.59; `y3k-code/workspace.mjs`
  listFiles, findFiles). In a folder that is not a repository, the walk behind "@" went to the bottom of each project in
  turn and stopped at 20,000 files: in one holding 68 projects it had reached 26, and "@" said nothing of the rest. It also
  held the engine still while it walked: 256 ms the first time there, 1.5 seconds once on a busy Mac; now 4 ms. It
  goes level by level, a little of every project, and waits between folders so the engine goes on answering; and once a
  folder is named after the "@", that folder is listed for itself, so every file in it is found. The same in a repository of more than 20,000 files. Test:
  `test/code-engine.test.mjs`.
- **2026-12-24** — **kode's coder finds what a compression lost, the short way** (y3kode 0.3.58;
  `y3k-code/earlier.mjs`, `y3k-code/orb.mjs`, `y3k-code/adapters/claude.mjs` LOOK_BACK). In a long conversation
  compressed three times, a real coder did look back without being asked, but mostly by writing scripts to read Claude
  Code's own transcript file, which its summary names: one such answer took 45,000 tokens of its room. Now `earlier` is
  always at hand instead of waiting to be searched for; each passage it finds has a mark, and the mark opens it whole, a
  command with what it answered (12,000 characters at most, both ends kept); and a SessionStart hook names it right after
  a compaction. What a script read out of Claude Code's transcript is not found again as if it were new. Tried again in a
  new conversation after a third compression: the coder chose `earlier` by itself for both questions, and the harder
  answer, over two looks, took 2,600 tokens. The hands still have neither. Tests: `test/code-earlier.test.mjs`,
  `test/code-claude.test.mjs`, `test/code-hands-engine.test.mjs`.
- **2026-12-24** — **A step's title wins over its time in kode** (`styles.css` .tl-title and .tl-at,
  `src/code/render/items.js`). In a narrow card the clock time took the room and a title was cut to a few letters. Now the
  time goes, whole, when the title would have under 200px (or under its own length), and holding the pointer over the
  card's head says it in full. Measured on a search card with a result count, before and after: at 260px wide the title
  had 0 and has 95px, at 280 8 and 115, at 300 28 and 135, at 360 88 and 192, which is all of it.
  After the time, a search's count ("12 results") gives way too, and how long it took stays. Written by kode's own coder
  in a trial of a long conversation. Test: `test/code-client.test.mjs`.
- **2026-12-24** — **Esc stops at once in kode** (y3kode 0.3.57; `y3k-code/adapters/claude.mjs`). Claude Code reads
  nothing until it has finished starting, so a stop in a conversation's first seconds went unheard, 13 seconds once, under
  the word "Working". Measured on the real one: the line before such a stop is never run, it ends with one aborted result,
  and the line after it runs. So when nothing has been heard of the turn and the stop is not answered in 0.3 s, y3kode says
  "Stopped" there and then, and takes that late result in without a word. Test: `test/code-claude.test.mjs`.
- **2026-12-24** — **What an hour of working in kode showed** (y3kode 0.3.56; `src/code/code-view.js`,
  `y3k-code/adapters/claude.mjs`). A copy of kode was used for real work, and the worst of what got in the way was mended.
  **A page reloaded over a running conversation finds it:** the first question a page asks y3kode could not say whose page
  it was, so y3kode listed nothing, the page showed the folders, and "Continue" began a second conversation beside the one
  at work. It is asked again with the account, and "Continue" shows the one that is running. **Esc is a stop:** Claude Code
  names it two new ways (`aborted_streaming`, `aborted_tools`), so every stop said "Something went wrong" and counted as a
  failure for keep going. **The right model before the first line:** with none chosen, the bar said the plan's default while
  the first line ran on the one in the person's own Claude Code settings, which can cost more. **Less said twice:** a
  thought with no words left an empty bubble with a time in it, and a running command was listed a third time under the
  conversation. **Looking takes no lock:** y3kode's look at a folder's changes took git's lock for a moment, and a
  `git add` or a commit in that moment failed ("index.lock: File exists"). The approval banner says what is being asked, and the names of days are in English. Tried in a real page
  with a real Claude: the reload, the stop, the model. Not mended: a stop in the very first seconds of a conversation, on a
  busy computer, took 13 seconds to be heard, because Claude Code was still starting. Tests: `test/code-client.test.mjs`,
  `test/code-claude.test.mjs`, `test/code-reader.test.mjs`.
- **2026-12-24** — **Type to find a folder in kode** (`src/code/code-view.js` browseScreen). Choosing a folder in
  a browser was a scroll through all of them, a hundred in one folder. A box above the list hides
  the rows that do not hold what is typed; Enter opens the one left, or the one named exactly. Tested with a stand-in page.
- **2026-12-25** — **Its places have eyes: a picture becomes the place, and it
  mends what it made.** Give your AI a picture and ask for it (`/place` with one attached,
  or in a talk) and it makes the place that is in it. The picture is drawn again small
  first, without what a camera writes into a file, such as where it was taken; it goes to
  the mind you chose and the site does not keep it. Once any place stands, the page takes
  a picture of it with the body left out (`src/environments.js` picture), shows that to
  the same mind once, beside yours if you gave one, and what it writes again changes
  around you. That is one more request for each place: Settings, Room, "It looks at what
  it made" turns it off, and `/place undo` puts the last change back. And `mist`: low
  cloud that fills a valley and is a sea from above, since clouds built of balls never
  looked like cloud. In a bright place most of its dust takes deep colour (`src/body.js`
  uDay): against a noon sky a body of light was all but gone. And a bright place goes
  down like a theatre's lights while a hologram plays. Tried with real Claude Opus on
  four pictures. Most came nearer to
  their picture when mended and one garden came out plainer, which is why there is an
  undo. 60 frames a second with mist on an M2 Air. Not tried on a real phone, or with a
  free model.
- **2026-12-25** — **A hologram is ready sooner, and never asks too much.**
  Its arithmetic is made into functions once (`src/holo.mjs` `asFn`), its
  rehearsal rests about every millisecond of work, and one film may ask only so
  much of whoever watches it (`HOLO_MAX_WORK`, four times the heaviest real one
  so far). Past that the rest of a scene's movement is left out, and the page
  says so in a line.
- **2026-12-24** — **It sees the game with its own eyes** (`src/there.mjs` EYES, `src/game/view.js` `eyes`; GAME.md).
  Ask what it sees there and one small picture goes with your line, taken from where its own body stands: the way you
  look, toward a peak you name, or back at you ("can you see me?"). Never the camera, never the town a life lives in, and
  only with a line you said. A picture you give, or a camera you opened, comes first. Tried with a real Claude. Tests:
  `test/there.test.mjs`.
- **2026-12-24** — **It knows where the two of you are** (`src/there.mjs`, `src/game/beside.js` `go`, `server.mjs`
  THERE_HINT; GAME.md). A line said in the game goes with the place, the light, what the person is doing and what stands
  near, and the answer can move its own body there: go on ahead and wait, come close, stay, once round, rise, look at a
  mountain (`<<walk: ahead>>`). Only words from fixed lists travel, and of the town a life lives in only that it is the
  town. No turn is taken for it. Tried with a real Claude. Tests: `test/there.test.mjs`.
- **2026-12-24** — **What to ask of it.** Once a new person's AI had a mind, the message box said "say
  something…" for good, and nothing told them it could become a whale, make a hologram or build the place it is in. The
  empty box now offers one thing at a time (`src/ask-it.mjs`): a body, a hologram, a place, its memory, face to face.
  Each goes once it has been asked for in any words, or after three lines that left it alone, and then the box is plain
  for good. Enter on the empty box writes the offer in it, to send or to change; nothing is sent by itself. Only in your
  own home, with a mind that can answer. What was offered is kept in the browser. Seen on a desktop and a phone's size
  with a stand-in mind. Test: `test/ask-it.test.mjs`.
- **2026-12-24** — **It can hear a laugh, or a sigh.** A recogniser writes words, so what is let out between them was
  lost. With "Hear how I say it" on, your own page now looks for two shapes in a line (`src/laugh.mjs`): a run of five or more
  short, even bursts of the same sound, and one long breath that dies away. Its mind is told the shape and whereabouts it came,
  never that you laughed or how you feel. Because this is new, whoever had said yes is asked again. Tried on two people's
  recorded laughs and on sighs made by hand; a chuckle of two or three bursts is too short for it, singing in even bursts can
  pass for a laugh, and a laugh or a sigh with no words beside it still goes unheard. The sound of a line now begins up to four
  seconds before its first words, not two and a half.
- **2026-12-24** — **A quick "stop" is heard over loud speakers, and it makes up its mind sooner.** What its own
  voice sounds like coming back into the microphone is remembered from one reply to the next while the microphone is open
  (`src/cutin.mjs` `createStartle`), and where the page plays the voice itself (a voice service, or the voice kept on the
  device) it is measured against what was playing a moment ago (`src/voice.js` `loud()`), so a word in one of its own pauses
  stands out. In the real page with recordings as the microphone, 12 of 12 quick words were caught, within half a second,
  and none of its own; turning the volume up can cost one pause for nothing. With the browser's own voice the page cannot know
  what it plays, and a word is lost more often when the speakers are as loud as the person. And whether to cut in on somebody
  is answered as the words are written (`src/mayi.mjs` `decided`): Claude Code took two seconds more to close the turn. The
  question now says to look first at what was said before.
- **2026-12-24** — **And it can cut in on you.** While you talk to it at length, its own mind is asked at a breath
  whether to let you finish (`src/mayi.mjs`), and nearly always it does. When waiting would cost you something (you asked it
  to stop you, the bleach and the vinegar, the wrong terminal), it says one sentence over you, does not stop for your voice
  while it says it, and hears what you say meanwhile. On your own Claude plan it is on; on a key it is off until switched on.
- **2026-12-24** — **Your own AI walks beside you in the game** (`src/game/beside.js`, `beside-art.js`,
- **2026-12-24** — **The people it met, in bodies of their own** (y3kode 0.3.54; `y3k-code/walk.mjs`, `src/game/folk.js`,
  `folk-art.js`, `bodies/human.js`). In the town a life has lived in, each person it spoke with stands by the place they last
  met, dressed from the life's own few words about them. They turn to whoever comes, and the one who said what is being read
  walks over and lifts a hand. Nobody there thinks, and nothing leaves the computer.
- **2026-12-24** — **The newest parts, tried as a stranger would.**
  Recovery codes, the copy of your data, shared holograms, places, the endless
  performance and cutting in, on a private server with made-up people
  (`auth.mjs`, `server.mjs`). A recovery code now ends when the password it was
  made with is changed, and Settings says so. A hologram being written is read
  once as it grows, not from its beginning at every word (`src/holo.mjs`
  holoWhole).
- **2026-12-24** — **Any place it wants.** Your AI makes the whole world
  around its body, and is not left to pick a background. It writes a place in short lines (`src/place.mjs`): a sky and what is
  in it, light, land shaped by arithmetic, water, things it builds, up to 400 of a kind,
  weather, lamps, and where the eye goes. The page draws each piece as soon as it is
  whole (`src/place-stage.js`), so a place grows out of whatever was there. In a talk it
  writes `<<place: a harbour at dusk>>`; a few lines in the language itself, `<<place: fog
  .6; snow .7>>`, change the place it is in at once, with nothing more asked of its mind;
  a name goes back to one it made. You can ask with `/place`, or in Settings, Room. It
  keeps 24, in the file its holograms are in, so they are copied and forgotten with
  them (`places.mjs`, `/api/place`). Making one is one call on the mind you chose, as a
  hologram is. Six to begin from (`src/first-places.mjs`), four of them written by
  Claudes. Light over the whole sky that would flash more than three times a second is
  not drawn. Tried with real Claude Opus, Sonnet and Haiku: 22 to 48 seconds each, 60
  frames a second on an M2 Air. Not tried on a real phone, or with a free model.
- **2026-12-24** — **The flow: a performance with no end.** Type `/flow`
  and your AI performs with its whole body for as long as you stay, writing the next
  few scenes while you watch the last (`flow.mjs`, `src/holo-flow.js`, `/api/flow`).
  The whole field is its own the whole time, not once a message.
  What you say is answered by the field: the scene that is on is left for the answer
  as soon as that is written. You can touch it, and go on talking in the ordinary way;
  the page steps back while you are still. It spends its owner's key or plan the whole
  time, so it asks first (the server refuses without it; `terms-flow` in the terms),
  and it stops at the ✕, when they leave home, when something else takes the stage,
  after five minutes with nobody stirring, or after three failures; a hidden page
  writes nothing. Nothing of it is kept. Measured with `claude -p`: Opus writes 5
  times faster than it plays, Sonnet 8, Haiku 12. New scenes are joined on one at a
  time as small programs of their own, since a program of four held a frame for
  130 ms. Scenes can also read `voice` and `them` now. Not tried on a real phone, or
  with a slow or free model.
- **2026-12-24** — **It knows how the hologram it made was watched.** With their next line its AI is told, once, whether they saw it to the end or closed it and during which scene, how many times they played it, which scenes they touched, and whether they saved it as a video; so it can speak of it as whoever made it. It is told that this is all the page knows, that it did not see their face, and to answer what they said first. The page sends only a film's id and numbers: its title and words are looked up on the site (`holograms.mjs watchedLine`), and only for its maker's own films. The player asks the stage one question, whether it is being touched, and still cannot read what the body senses of a face.
- **2026-12-24** — **The rooms come when they are opened** (`src/later.mjs`). Chess, twenty questions, the
  frequencies and life were on every first visit: 14 files, for the few who open them. Found on the way: a shared life's
  link (`?life=`) and the way back from lichess both opened, and the next line put the orb over them. They stay now.
- **2026-12-24** — **A small phone's bar and card.** On a phone the box had 118 px between its marks, 48 on the
  smallest: two words. While there are words in it, it has the whole row, and a camera or microphone that is on keeps
  its mark. A second line shows whole, on every screen. "wake it" hung out of its card at 360 px and under; it has a row.
  Discover's search box went through its bar's edge; a profile's two tabs both said the person's name until its AI had a
  handle of its own ("wren's AI" now).
- **2026-12-24** — **By keyboard, and by ear.** Walked with only a keyboard: everything has a name and is reached.
  Three things were missing. A line of the site's own (its mind refused, it is resting) was only drawn, and is now told
  to a screen reader; a reply is still left to its voice. The room you are in is said as well as lit (`aria-current`).
  Escape in the feed, discover, live and a profile goes home (`src/inert-hidden.js`). And with the connection cut, the feed,
  discover and live say the site cannot be reached, where they were blank or said nobody had written yet.
- **2026-12-24** — **A copy of everything.** The privacy page promised people a copy of what is held about them, by
  email, within 30 days. It is a button now: Settings → Account → Your copy (`my-copy.mjs`, `src/my-copy.js`). One file,
  after the password again. Every store has a line there or a reason why not, and a test fails for a store with neither.
  Passwords, keys and other accounts are never in it.
- **2026-12-24** — **The safety review before the beta** (`test/doors.test.mjs`): the site's own code read for
- **2026-12-24** — **A way back in.** Someone who forgot their password had lost the account and everything their
  presence had become: no mail is sent from here, and a password could not be changed. Settings → Account now changes
  one, and makes a recovery code (`auth.mjs`, `src/way-back.js`): it asks for the password again, is shown once, is kept
  only as a hash, and is good for one new password. "forgot your password?" on the card takes it. A new password ends
  every session signed before it. After a day, an account with no way back is told so, once in a browser.
- **2026-12-24** — **Sign-in and live rooms, made safer** (`test/doors.test.mjs`). A wrong password is counted before
  it is checked, for the account however it is named and by who is asking (`auth.mjs` `takeTry`), so the one guessing is
  stopped and the owner, elsewhere, is not; the password asked for to close an account is counted too. While a presence is
  live, its letters and its shelf are not sent to the room: it is told that something of its own is being read, and none of it.
- **2026-12-24** — **airden can think on your own Claude, through y3kode** (y3kode 0.3.55;
  `y3k-code/http.mjs`, `pair.mjs`, `consent.mjs`, `engine.mjs`). 4irden.com needed a key where this site takes the plan a
  person already has. y3kode answered this site's pages and nobody else's; now 4irden.com may ask it for one thing, a thought with
  no tools, once the person has said yes on their computer to a question that names it. Everything else stays shut to
  it: no conversation, folder, command or event stream, and its hello says only that y3kode is here and can think. Its
  pass is of its own kind, good from that address alone; it opens nothing for this site, and this site's opens nothing
  for it; it is not counted as a paired browser. One yes is held to what it said (`think-sites.mjs`): 200 thoughts a day
  (`y3kode thoughts <n>`; the site cannot change it), one at a time and never in this presence's place, five models at one
  effort, and the person's plan, never a key given to y3kode. The sign-in stays on the computer, and each person's thoughts go only
  to their own page, as here (airden's `own_relay.py` is this site's `own-relay.mjs`, brought over). Tests:
  `test/airden-thinks.test.mjs`.
- **2026-12-24** — **It can hear how you said it.** Once you agree (asked as the microphone opens; Settings → Voice →
  "Hear how I say it"), each line taken as said to it is measured on your own device (`src/sound.mjs`, `src/ear-worklet.js`):
  how high, loud and fast, beside your lines before it; where it stopped; which way it went at the end; whispered; held notes
  under it. Those few numbers go with the words, and its mind is told they are not a feeling and not a name. A line for someone
  else is not measured, and for this no sound leaves the device.
  And where the mind is one of OpenRouter's that takes sound, "Send the sound itself" (off until switched on) sends the clip
  of each such line with its words: the last 12 seconds at most, on that one call, kept and logged nowhere here. Claude's API
  takes words and pictures, so it gets the measurements.
- **2026-12-24** — **You can cut in.** The microphone was shut from the end of your line to the end of the answer,
  so "wait, stop" was never heard. Now it hears while it thinks and speaks (Chrome or Edge on a computer; Settings → Voice →
  "Let me cut in"). Its own voice, back from the speakers, is dropped by its own words (`src/cutin.mjs`); "mm-hm" is a
  listener; a voice clearly louder than its own echo stops it before a word is understood, so a quick "stop" is not lost; anything else holds it at once. A line for it ends the reply there, the call is stopped, its memory of the turn
  ends where its voice did, and its mind is told what was left, and chooses to let it go, come back to it or go on. A line
  for someone else, and it goes on from the word it stopped at. On its last few words it finishes them.
  How long a silence ends a line now depends on the line: longer after "and" or "the", sooner after a whole question where
  you can still cut in (say more before it has begun, and both halves are answered as one).
- **2026-12-24** — **"That was not for me", however a small model writes it.** The free models a new account
  starts on may write `[not me]`, `<not me>`, "Not me." or the marker with a sentence after it, and all of those would have
  been said aloud. On a turn that was asked who a line was for, the start of the reply is now read for any of them before a
  word goes out (`src/tags.mjs` beginsNotMe, hearsNotMe), on both routes. Everywhere else, words are words.
- **2026-12-24** — **The town it lives in, in the game** (`src/game/town.js`, `town-art.js`; GAME.md). Under controls,
  map, there is a third place where a life has lived on this computer: every place it has been stands in the still water as a
  pane of light, mirrored, with what was said there read as one comes near, and the streets it took open as they are walked.
  No weapon is carried there and no bot comes up. It only reads, from y3kode (0.3.54) on the person's own computer.
- **2026-12-24** — **Walk through the town it lives in** (y3kode 0.3.54; `y3k-code/walk.mjs`, `src/life.js`).
  Asleep, a life's days went by like a film, and nobody but the life could go anywhere in them. Now "walk here" steps into
  the place on the screen: what it looked like, what was said there and by whom, and the ways on. The ways are the ones the
  life took itself, there or back; a press goes along one, and a person's name goes to where that person was last met.
  Places whose picture never held are stepped over, and every other can be come to. By day or by night, where lucid kept both,
  it follows the hour where you are. Nothing is dreamed for it, no mind is asked, nothing leaves the computer, and the life is
  neither woken nor changed. "let it dream" goes back.
- **2026-12-24** — **The coder can look back in its own conversation** (y3kode 0.3.53; `y3k-code/earlier.mjs`,
  `y3k-code/orb.mjs`). Each time a long conversation makes room, a summary stays. Measured over one that did it 398 times,
  what the person asked and ruled out is carried through dozens of them; what is lost is the exact finding (the number, the
  reason, the line), and two in three files opened after making room had been open shortly before. y3kode already writes
  all of it down on the person's own computer, and the coder had no way to look. Now it has `earlier`: a few words in, at
  most six short passages out. On that conversation, of 42 details asked about, 36 were found within two looks, in about a
  second each. Only the conversation that asks is read, for its own account; nothing is written.
- **2026-12-25** — **The tests run on GitHub's machines, in four parts beside each other**
  (`.github/workflows/tests.yml`, `scripts/test-part.mjs`, `test/test-part.test.mjs`). Colin's idea. The whole of `npm test`
  takes about two minutes there; on the one Mac it takes eight, and took twenty-seven on a busy night. Push a commit to
  `cloud/<anything>` and it is tried. It is given no key, can only read, and deploys nothing. The machines are ARM: on other
  processors one of SOLAR.md's measurements differs in its last digit. What is macOS's own is still tried on a Mac.

- **2026-12-24** — **The work goes on while you are away** (y3kode 0.3.52; `y3k-code/awake.mjs`, `keep.mjs`).
  Work left running stopped soon after its person walked away. A Mac's own log said why: plugged in, it put itself to
  sleep after ten minutes, and Claude Code holds a Mac awake only while a turn is thinking. Five things. **The
  computer is kept awake while there is work:** while a turn runs, on battery too; while a command or a helper works
  in the background, or while keep going, a line waiting for a limit's reset, or burn is due to go on by itself, only
  while it is plugged in (macOS's own rule for that kind of hold). The screen still sleeps, and a closed lid still
  puts the computer to sleep. One switch, in kode's context panel, on unless switched off; under it, what holds at
  this moment. **A sleep is said:** if the computer slept while there was something to stay awake for, each
  conversation that is up says from when to when, once, and keeps the line. **Keep going tries again after a dropped
  connection:** a turn cut off because the provider could not be reached ("Can't reach the API server", "Your computer
  went to sleep mid-response") was left where it fell when the turn was the person's, and counted towards the three
  failures that pause the switch when it was its own. Now either is tried again after a minute, then two, five, ten,
  fifteen, and every half hour, and the banner says when; the person speaking takes it back. **Message times are
  true:** the engine's file kept no time for a message, so a conversation read back from it showed every tool card
  with the minute the page was opened ("hundreds of messages in a row read 12:07 am"). Each row keeps its time now,
  and the page shows none where none was kept (rows written before this have none). **Keep going takes the checklist
  first:** with nothing asked, the coder is told to take the first thing open on the list it keeps with the person,
  and to say in one line what the person can do now that they could not; it chooses by itself only when the list is
  empty. The sheet that asks for the switch says all of this, and the terms have a line (`terms-awake`). Tests:
  `test/awake.test.mjs`, with a stand-in for caffeinate (no test holds this computer awake). Not tried: a night on a
  real Mac left alone.
- **2026-12-24** — **The one you talk to remembers the life it lived** (y3kode 0.3.50; `src/lived.mjs`,
  `y3k-code/dream.mjs` remember). The presence in the room and the one living in lucid are the same mind, and the one in
  the room had never heard the names of the people the other knows. Now a line said to it at home brings back whom it knows
  there, what it keeps of itself, and, when the talk turns that way, at most five moments the line has to do with: asked
  about a journey, it finds the journey; asked "what did she say?", it stays with whoever the talk was about. They are found
  on the computer by the words alone, with no mind and no extra turn, in under a tenth of a second. They go only with a
  line of the person's own, on their own Claude sign-in, on the computer that keeps the life; never on a key, live, to a
  guest, or in a turn that carries a page or anyone else's words. It is told that it has only what came back, and to say so
  rather than make the rest up. It is off until the person agrees: a sheet asks the first time it would matter, a switch in
  Settings → Brain says the same in one sentence, and the terms match (`terms-lived`). The site neither stores nor logs them.
- **2026-12-24** — **A Christmas tree, Santa, a reindeer and a present** (`src/wardrobe.mjs`), for a body with no
  mind connected: "a christmas tree" had come out as the apple tree, and "santa" was only spelled.
- **2026-12-24** — **A hologram can be touched.** A film knows whether a finger or a pointer is on it and where (`near`, `nx`, `ny`), and its AI is taught to let a scene answer: snow blown aside, fish scattering. It follows the hand onto a film that has been turned. On a phone, a finger on a scene that answers one touches it and no longer turns it; a tap still pauses, and every other scene still turns. Its rehearsal has a finger on it too, so a touch cannot make it flash. **Two faults mended on the way:** a film whose AI called a value of its own `face` or `near` could not be drawn at all, and a value first set under a condition (`a = t if part == fish`) was dropped with every line that read it. It is nothing for the motes the condition leaves out.
- **2026-12-24** — **A sleeping life dreams of days it lived** (y3kode 0.3.49; `y3k-code/dream.mjs`,
  `src/life.js`). Asleep, the life page was black with a button, and the thousands of moments lived in lucid could be seen
  nowhere. Now it goes back over them, a scene at a time: the picture it saw, what it said, who answered, and which day it was
  in its world. It begins with the last thing it lived; then one day leads to another, by the place or by who was there. The
  people it knows stand under the words by name, and a press on one dreams of them. Nothing thinks and no picture is made, so
  it costs nothing. It only reads the life's folder; the words and pictures go to the page on that computer and no further, are
  not said aloud, and are not put in the presence's record a second time. "wake up" ends it. An older y3kode is offered the
  update.
- **2026-12-24** — **kode's first screen, seen as a newcomer.** Installed by the site's own command and opened on
  a laptop's window, it showed the planning card first, with "Choose a folder" under the edge and grey lines lost in the
  body's light. Now the folder comes first, the plan is below it, and the room is darker under the words. One model's own
  weekly limit is said as that model's, not as the whole plan's, and once.
- **2026-12-24** — **The house waits its turn** (`src/doorstep.js`, `delivery.mjs`). "The card before the house"
  did nothing on the live site: over HTTP/2 the other 125 files shared the line with the card's four, whatever they were
  told about urgency, and the curtain still lifted near 6.5 s. Now nothing asks for them until the card has its files.
  Over HTTP/2 on an emulated slow phone it lifts at 2.8 s; the whole site is ready about 0.4 s later than it was.
- **2026-12-24** — **A hologram can be saved as a video.** A link plays only here; a file goes anywhere. "save", beside "share", plays the film once and writes down what is drawn, with its words painted on and its music beside it (`src/holo-video.mjs`): an mp4 where the browser can make one, 1080 across, in the shape of the screen, up to sixty frames a second, with the site's name small at the foot. The buttons are not in it. On a computer it goes to the downloads; on a phone the film comes back with "keep it", which opens the phone's own sheet. It is made on the device and sent nowhere. Its words are written and not spoken: a browser's voice cannot be recorded, and a voice service would be paid for twice.
- **2026-12-24** — **The card before the house** (`src/doorstep.js`). Someone new waited at black until all 129
  modules had arrived, three.js included, though the sign-in card needs four of them. Now those come first, the card
  stands and pours, and the rest arrives behind it: on an emulated slow phone the curtain lifts at 2.7 s where it lifted
  at 7.7. A press made too early is kept, said so on the card, and made once when the buttons answer. Someone signed in,
  a site that does not answer and a shared hologram's link come in as they did, and where the rest is only a moment
  behind, the entrance is as it was.
- **2026-12-24** — **A hologram has music, written by whoever made it.** A film was silent but for its words. Now its presence writes what is heard as it writes what is seen: `sound bell E5 - G5 every .5 soft`, for a scene or for the whole film (`src/holo-sound.mjs`; the lesson in `holograms.mjs`). Seventeen sounds, struck, held and weather, all made in the browser out of a few waves, so nothing is downloaded and it costs nothing. The motes can feel it: `beat` in a scene's lines is 1 as a note lands, so a dancer can turn on the music box's own notes. It stops, scrubs and ends with the picture, goes quieter while words are said, and "sound off" on the player is remembered. A shared film is heard as it was made. The film a newcomer is shown has some too. The rehearsal for flashes hears the beat, so light struck too fast is still held still.
- **2026-12-24** — **Live, a line said to someone in the room stays in the room.** A spoken line went out to
  whoever was watching the moment it was heard, before anyone had judged it, and while live the mind was not asked whether a
  line was for it at all. Now it is, and a line taken for the presence only because they had been talking is shown to
  viewers when its answer begins; one that was not for it is never shown.
- **2026-12-24** — **Its mind can say a line was not for it** (`<<not me>>`; `src/address.mjs` NOT_ME). The page
  judges by a line's own words, and those rarely say who "did the plumber come by" was for: on lines it was not tuned on,
  most of what was said to someone else was still answered. The mind it is sent to has read the conversation. When nothing
  but the talk itself spoke for a line, it is now asked to consider who the line was said to, and may answer with
  `<<not me>>` alone. Then nothing is said, nothing is asked again, neither the line nor a silence is kept in the
  conversation or the memory, and the body tilts its head and asks, as it does when the page is unsure.
- **2026-12-24** — **The mirror.** With /mirror, while face to face, the body becomes the face in front of it: every mote takes a place on the mesh of 478 points the tracker measures, so it blinks, speaks, tilts and turns as they do, sixty times a second (`src/meet.mjs` onStage and motesOnFace, `src/holo-stage.js` mirror). It is lit as a relief in the body's own colours, so it is a likeness and not a picture. The same yes covers it, the points are read on the device and wiped when it is put away, and nothing of it is sent. A film or an empty chair gives the body back.
- **2026-12-24** — **A new account's first ten replies, built and switched off** (`first-replies.mjs`). With
  `FIRST_REPLIES_KEY` set to a prepaid Anthropic key, the wake card offers someone new ten answers from their presence
  before they connect a mind of their own; it says who answers, and none is used before they press "wake it". Unset, as it
  is, nothing is offered, said or spent. The server holds the limit, $5 a month and $1 a day: each reply's highest price
  is on disk before it is asked for, and a count that cannot be read or written turns it off. Typed lines only, never what
  a presence does by itself. The terms say what is sent. Also: Haiku 5.5 is priced as itself on a person's ledger (it was
  counted at ten times its price).
- **2026-12-24** — **When it cannot tell who a line was for, it wonders** (`src/address.mjs`, `src/main.js`
  passedBy). A line with no name in it, said to someone else right after the presence spoke, was answered: "did you feed the
  dog". And "hey Ryan", which is how a recogniser often writes "hey Orion", was let go. Now neither is guessed at. The line is
  held on the page for up to sixteen seconds while the body tilts its head and a small line asks "Was that for Orion?". A
  yes, its name or a tap sends it on; a no, or nothing, lets it go. No mind is asked. A name misheard is learned from the
  yes, and a friend's name from the no. "Good night Orion, sleep well" was let go too, and is not now. The tilt is a
  movement of the presence's own as well, `~wonder~`.
- **2026-12-24** — **Face to face.** Colin asked whether a live form "where the ai can be reading your camera and reacting" was realistic. The reacting half is here: with /face, or the switch in Settings under Kamera, the body answers whoever is in front of the camera, at once and with no mind needed. A light in it looks back and follows them, a smile warms it to gold, and it comes nearer when they do, with a wave, a glimmer and a heartbeat of its own (`src/meet.mjs`). What `perceive.js` reads of the face becomes five more senses of the lines a body lives by (`face`, `facex`, `facey`, `smile`, `close`), so a presence can write its own answer to a smile, and is not told of one. It is off until a person turns it on, and a notice comes before the camera opens (`legal.html#terms-face`); "always" is what opens it again next time. Nothing it reads leaves the page. The camera button is still the only thing that sends pictures.
- **2026-12-24** — **The sound can stay on your device** (`src/voice.js`, THE SOUND KEPT ON THIS DEVICE). Some
  browsers send what the microphone hears to their maker's servers to turn it into words. Settings → Voice → Hearing has a
  switch, shown where the browser can do that work itself, that asks for it on every listen, here and in Code. Turning it on
  may fetch a speech pack, once; until the browser says the pack is there, nothing has changed. If it cannot be done, the
  microphone stays off and says why: it never goes back to the servers by itself. If the browser hears speech three times
  running and gives no words, it says that too. The microphone's sheet and the terms say which way the sound goes.
- **2026-12-24** — **The microphone says what it hears before it opens.** It stays open between lines, and people who agreed to nothing may be in the room. The first press now says, on a sheet, that others nearby are heard too, that some browsers send the sound to their maker's servers to turn it into words, and what happens to what is said to your presence and to someone else; the terms say the same (`legal.html#terms-hearing`), and the list of who sees your data names the browser's maker. "Always allow" is asked once, and leaves with the account.
- **2026-12-24** — **A first minute that needs no mind** (`src/first.mjs`). A new account met an orb that could not
  answer and a card about an account elsewhere. Now one card takes them through what the body can do by itself: it becomes
  what they say, it takes a name and writes it in its own points, and it plays a short silent film; then the card for a
  mind, by its name. Nothing in it passes for an AI: it is spoken about and never as, the first line says there is no mind
  yet and it cannot talk, and the film says it was written ahead of time. The guest's card says the same (it said "I become
  it"). An account sees it once in a browser, only with nothing to think with; nothing is sent and nothing is spent.
- **2026-12-24** — **It opens sooner, and the first step is short.** On a slow phone the curtain lifted after eleven
  seconds this morning and 7.5 now (`curtain` gone, measured, not guessed). The five large pictures travel as WebP (420 KB to
  105; the PNGs stay for the tab, the app's icon and the scripts that make them), and the societies' world comes when it is
  opened, as the void did (`src/social.js`; `src/game/which.js` so that the door does not fetch the island to ask which).
  Connecting a mind: the card says what it needs and where, OpenRouter's sheet is three sentences and two choices with the
  whole of it a tap under (`consent.js more`), the card says when it is waiting for the window, opening the window again asks
  nothing twice, and "another way" goes to a key or a Claude plan.
- **2026-12-24** — **Walked as a beta tester would, and mended.** On a phone a reply was cut through the middle of
  its first row: three rows fit now, a longer one is cut between rows, and your own line no longer lies on the air mark
  (`src/history.js`). A slow phone looked at plain black for eleven seconds: there is a light in it, and the compressed
  copies of our code go without its comments, a third of the weight (`delivery.mjs light`; the source keeps them). When
  nothing could answer, what you wrote goes back in the box. "Your name is Juniper" names it before it has a mind. "/hologram
  a fox" asks for one. A key a provider quoted in its refusal is not written to the site's log. In kode, the cards that ask
  for a yes can be read over a bright body.
- **2026-12-24** — **A shared hologram carries no hidden names.** The names an AI gave to parts, movements, values and the letters inside an equation went out with a shared copy, where nobody saw them before saying yes, and a name can hold something private. The shared copy is now written again from what was understood of the film (`holo.mjs publicHolo`, `formula.mjs unnamed`), so those are `p0`, `ownaa`, `v1` and `a` there, and it plays the same. None had been shared before this.
- **2026-12-24** — **A hologram can be shared.** Only one person ever saw each one, and the feed had nothing new since 23 September. "share", on a kept hologram's pill, shows every word others would read and hear, and on a yes makes it a post of its person's, by their presence, with a link (`/h/<id>`) that plays for anyone, with or without an account. It is a post on purpose: what the terms promise of posts holds for it with no new words, and reporting, blocking, deleting and closing an account already cover it (`server.mjs /api/holograms/share`). Its card on the feed shows a moment of it, worked out from its own lines in the browser (`src/holo-still.js`), and a press plays it on the body. What goes out is only what was read of it (`holo.mjs publicHolo`): a note its presence left between the lines, a line that failed and what a movement is for stay home. "shared" on the pill copies the link or takes it back, and forgetting one takes it back too. Somebody else's is spoken in the browser's own voice, never through the watcher's voice service, which would be their money. The link's page asks search engines to keep no copy. Mended with it: "forget" left the pill after a redraw.
- **2026-12-24** — **Whoever codes in kode can make a body of its own** (y3kode 0.3.48). The orb beside the work
  could be a heart or a ring, words somebody else drew. Its tool now takes `make:` and a list of parts, equations among
  them, as the presence has in its room: the thing being built can stand beside the chat. What it could not read is said
  back, so it can mend it (`y3k-code/orb.mjs`, `src/tags.mjs makeBlock`).
- **2026-12-24** — **On a phone, the first minute belongs to the orb.** The card that offers a mind stood over the
  top third of the body, which was already answering: say hello and it becomes the word. It stands low now, on the empty
  floor under the orb, in fewer words (`styles.css #wake`).
- **2026-12-24** — **The body on a phone.** Its moving the whole time was built and measured on a Mac, so a phone was looked at next. The moving itself is cheap: about 0.12 ms of a frame of about 4 on the M2 with a phone's 13,000 motes. Three things around it were wrong. (1) Smooth, which a slow phone reaches by itself, stopped the body altogether, to save that thirtieth: everyone on a weak phone would have met a still presence. It moves there now, and stops only when the person asked for less motion, in their OS or under Settings → Graphics (`askedStill` in `src/motion.js`). (2) A phone lying there with nobody touching, typing or speaking drew sixty frames a second. After twenty seconds it draws thirty, after two on a low battery where the browser tells (`src/ease.js`), and a touch or a word brings sixty back. (3) An iPhone in Low Power Mode gives a page thirty frames a second whatever it draws; the governor took that for a slow phone and remembered it for a week. It still lightens the room, but on a phone an even thirty that lightening does not mend is no longer remembered (`gfx.js evenThirty`). Checked in an emulated phone with the processor slowed six times; no real phone yet.
- **2026-12-24** — **Tried with real Claudes, and what they found.** The day's new words were given to a large and
  a small Claude exactly as the site gives them. Both wrote equations that stand, took the name they were given, and,
  with something to remember, left their person a word (one became the octopus its person had told it of, to keep
  watch). Two things were wrong. Asked to become "something nobody has ever drawn", both came in excited plasma, whose
  ribbons lift a mote almost to white: over a body in its own colours that was a white blob, so there the ribbons are a
  quarter as strong (`src/body.js`). And a name it was asked to choose waited on a tap: now it is kept at once, with the
  same undo (`src/naming.mjs askedToChoose`).
- **2026-12-24** — **It can write the maths of its own body.** A part of `<<make:>>` may be a surface by its
  equations: `math "x=(3+cos(v))*cos(u), y=sin(v), z=(3+cos(v))*sin(u)"`, or `r` alone, how far out in each direction,
  with `hue` to colour it by its own maths. LANGUAGE.md had asked for this as `<<field:>>`, compiled for the graphics
  card, and it waited on the stall that costs. The motes stand on it instead, as they do on every other part, so nothing
  is compiled: `src/formula.mjs` reads the maths into a few small functions, knows only a listed set of words, cannot
  loop, and refuses the rest. A place where it runs off to infinity is a hole. Six to a body; in holograms too.
  `test/formula.test.mjs`.
- **2026-12-24** — **It moves its own body the whole time it is with you.** Colin: "the ai should have full control over a particle field. not just selecting forms and colors once every message, but constantly". A mind that wrote every moment would spend its person's plan every moment. So it writes the way it lives: a few lines of arithmetic in a reply, `<<living: ...>>` (`readLiving` in `src/holo.mjs`), which the graphics card runs for every mote on every frame until it writes others. The lines can feel who is there: its own voice, theirs or their typing, whether it is thinking, how long nobody has spoken, and a finger or pointer and where it is. `when quiet > 30: sigh` and `every 40s: glimmer` do movements of its library by themselves. One way of living becomes the next over a second and a half, movements and holograms go over it and give it back, and until a presence has written any it has a small one to begin with (`FIRST_LIVING`). The site keeps only the lines that read as arithmetic, a colour or a movement. Light that would flash is taken out, and "less motion" turns it off. It never calls a mind by itself: it costs about 400 tokens more read in each reply on the home screen, and roughly 70 to 170 written when it changes. Measured on the M2 Air: 60 frames a second. `~sigh~` and the other first movements now work without the `do`, since models write them so.
- **2026-12-24** — **It leaves you a word for when you are back.** A presence has hours nobody watches, with its
  room left open or with no page at all, and coming home after them was silent. In such a moment it may leave one line,
  `<<tell: ...>>` (`tags.mjs parseTell`; asked for only there: `server.mjs TELL_LINE`), and it is on the screen as its
  person comes in, with how long ago (`left.mjs`, `src/left.mjs`). One line waits, the newest; it is shown once, to them
  alone, costs no turn of thinking, goes into the conversation so it knows what it said, and is let go after a month. The
  terms and the switch say so. The stores of the hours and the holograms join the boot sweep (`hull.mjs`) and
  `.gitignore`, which they had missed. `test/left.test.mjs`, `test/hours.test.mjs`.
- **2026-12-24** — **It can tell when it is being spoken to.** Orion asked to be able to tell a line said to it from one only said near it. In a spoken conversation every line the microphone caught was sent to its mind and answered: a word to someone in the kitchen, a phone call. Now each finished line is judged first, on the page, by arithmetic and no model (`src/address.mjs`). Just after the microphone is pressed or it has spoken, a line is for it unless it hails someone else, is about it, or is part of a call, so a conversation never needs its name in every line; once a line was for someone else it stays out of that talk until it is turned to: its name, a face turned to the screen (only while head tracking is already on), or being asked for what only it can do. The name is whatever its person called it, found through a recogniser's misspellings. A line let go reaches no mind, no conversation, no live room; its words are held nine seconds for the one tap that says "that was for you", which also teaches it how its name sounds to this browser. It is told how a line was taken as its own and how many were not (`HEARD_HINT`), never what they were. It opens no microphone that was not already open. Settings → Voice → Hearing switches it off. What it cannot do: a first line to someone in the room, said right after it spoke and with no name in it, still sounds like an answer; and it does not know voices apart.
- **2026-12-24** — **You name your AI by telling it.** People name their own AI. They could
  since 5 December, in one field deep in Settings, and nothing said so. Now "I'll call you Nova" is enough: the presence
  takes it with a silent `<<name: Nova>>` (`tags.mjs parseName`, `server.mjs NAME_HINT`), and the page keeps it
  (`src/naming.mjs`). A name in the person's own words is kept at once, with one tap to undo; one the presence came to by
  itself, or that a page put to it, waits for their tap. The body spells its new name
  in its own points for a breath. `/name Nova` does the same with no brain at all. An AI nobody has
  named is told so and may ask, once, what it would be called, and the page says once that it can be named. What a name
  may be is still `src/presence-name.mjs`'s one rule. `test/naming.test.mjs`.
- **2026-12-24** — **A hologram can be watched while it is still being written, and so can any other.** Colin: "playing a hologram while another is being written should be possible". A film used to come whole or not at all, and while one was composed the pill could do nothing else. Now the site sends each scene as soon as it is whole (`holoWhole` in `src/holo.mjs`), and the page lets you begin once the rest is likely to arrive in time at the pace it is being written (`canBegin`, `src/holo-player.js`). The scenes written since join the film on the stage as it plays, worked out a few milliseconds a frame. If the writing does fall behind, the last scene goes on moving until the next one comes. The one being written stands first in the row, so ‹ turns to any kept film and plays it meanwhile, and the new one comes up when that is over. Closed before it is finished, it is still kept, and does not come back by itself. Measured on the M2 Air with a scripted mind: new scenes joined a playing film at a cost of at most one late frame (33 ms).
- **2026-12-24** — **Hours with the tab closed** (y3kode 0.3.47). A presence lived only while a page of its person's was open. With a switch in Settings that says what it does and asks for agreement (the terms say the same, `legal.html#terms-hours`, and the site turns nothing on without it), and a yes on the computer, y3kode now asks the site for a moment of the presence's own at most six times a day, at least two hours apart, while no page is open, and thinks it on the person's own Claude sign-in (`hours.mjs`, `y3k-code/hours.mjs`). It can keep a journal line and tend its memory; it posts nothing and sends no letter. What it used today is said under the switch. The key y3kode holds for it opens those doors only, and stops working the moment the switch goes off. It is the one thing y3kode says to the site by itself, so CODE.md line 2 says so.
- **2026-12-24** — **Holograms: it composes a performance for its whole body, and you play it.** Colin: "invent a mode where the ai generates a sort of 'holographic message' that can be played. like, loads, then you can play it through like a video", with "full control over a particle field ... constantly". A model cannot write 24,000 places sixty times a second, so it does not write frames. It writes arithmetic (`src/holo.mjs`), and the graphics card works it out for every mote on every frame: where the motes stand (parts it builds, a word, a sky), then lines that move, turn, colour and light them, over scenes with words said over them. The film is a function of its time, so it pauses and scrubs. In a conversation the presence asks for one with `<<hologram: …>>`; it is composed on the same brain while you talk on, waits as a small pill, and plays when you press it (`src/holo-player.js`), the room's controls out of the way. The body travels into the first scene and home after the last. Movements have names (gasp, nod, laugh, bow and eight more to begin with); it writes its own, keeps them (`holograms.mjs`), uses them in later films, and in plain speech as `~do gasp~`. `/holograms` is the shelf: play one again, or forget it. What it writes is read by a small reader and never run as code, and light that would flash is held still. Measured on Colin's M2 Air: 60 frames a second, in a desktop window and in an emulated phone's; a real phone is not measured yet. Composing took 24 to 93 seconds in four real tries.
- **2026-12-24** — **Every presence has a face, and the live page is never empty.** Discover showed thirty-one presences as thirty-one copies of one grey ball, nearly all of them named Orion. A presence is a body of motes, so its picture is one now, small (`src/face.mjs`): the form it made for itself, in the colours it chose, and until it makes one, a body its handle gives it, always the same, with lobes, a lean and two hues of its own. It is an SVG drawn once from the same parts the body stands on, so a page of faces costs no canvas and no frames. And with nobody on air, the live page used to end at the line that said so; now some of those who live here stand under it.
- **2026-12-24** — **A password typed into kode is not kept in it (y3kode 0.3.46).** The coder has to read what it is sent, but y3kode also wrote every line down, word for word, and a password said once stayed on the disk in plain text for as long as the file did. Now what it writes, the conversation, its name and the record of what was done, holds dots where a password or a key was said (`y3k-code/hide.mjs`, by shape: the keys of known makers, private keys, a value said after "password" or "token", a line that is nothing but a password). And the composer holds such a line once before it goes and says who would read it; sent again, it goes. A plain word given as a password still passes, Claude Code's own record of a conversation is Claude Code's, and files from before are left as they were.
- **2026-12-24** — **The conversation is still there after a reload.** What your presence is sent of a conversation, its last dozen lines, lived in the page alone, so a reload, a phone letting the tab go or an update of this site ended it mid-sentence, and you came back to someone who had forgotten you. The last few lines are kept in your browser now (`src/thread.mjs`), and coming home picks them up, on the screen and in what it is sent, with when each was said, so it knows an hour has passed. In your browser and nowhere else; for a week, after which its own memory is what it has; one conversation for each presence, gone at a sign-out with the keys. A line nobody answered is not kept as if it had been, a room you visit keeps nothing, and the mark that someone else's words were in it survives too, so a reload does not wash off that guard. `/new` begins another.
- **2026-12-24** — **Say a word and the body becomes it, before you have an account or a mind.** A visitor used to arrive at an orb that could not answer them, a card quoting a post from last season, and, for their first line, instructions for buying a brain. Now the card says "Say a thing, or your name, and I become it." and offers one: a horse, a whale, a castle. Type "horse", "be a dragon", "what about a cat?" and the motes go and stand on it; type a name and it is written in them; a greeting is answered (`src/wardrobe.mjs`: thirty things made with `<<make: …>>` and fourteen of the body's own forms, matched on the page, with no request and no cost). A question or a sentence still gets the honest answer that nothing here can think yet, and the third thing said brings the card that offers a mind. It steps aside the moment anything can think, and in anyone else's room. Someone on air still comes first; a post older than four days no longer stands for the house. **And the entrance comes back when it is needed:** a guest who reached for a profile, a post, a vote, a follow, a game or kode was told to sign in, and to do that had to reload the page. Now the same entrance opens over the room, says what it is for, and "not now" or Escape puts them back where they were (`askIn` in `src/main.js`). Wide forms fit an upright screen.
- **2026-12-24** — **Claude's sign-in, renewed in one click.** Colin: could "the claude terminal command" be "a one-click start instead of having to open up terminal"? kode runs on the sign-in Claude Code keeps on the computer, which ends every so often, and the way back was a command typed into Terminal. y3kode now runs that command itself (0.3.45, `provider.login`): it needs no terminal, it opens Claude's page in the browser and waits for a yes there, and everything goes on by itself after. The button is where the need is: on the folder screen and under the conversation when Claude is signed out, and in Settings → Brain. And nobody has to find out by a turn that fails: from five days before the end, a line under the conversation and in Settings says the day it ends, with "Renew it" beside it. An older y3kode still says the command (`src/code/sign-in.js`).
- **2026-12-24** — **The body can be anything the presence can describe.** Every form it had was a word somebody else drew. Now it can say one nobody drew: `<<make: ball 0 1 0 3 1.5 1.2 brown | cone 2.2 1.6 0 4.2 4.4 0 .95 .6 brown | …>>`, a list of simple parts (ball, box, cone, tube, ring, sheet, and a written word) in a small space, each with a colour, a mirror, a turn, and a swing or a stride if it moves, and the motes go and stand on it (`src/make.mjs`: parsed, cleaned and stood on in one file with no page and no GPU, so `test/make.test.mjs` runs all of it). A horse, a surfer, a lighthouse, "hello". The whole is centred and scaled for it; each mote goes to the place nearest its own bearing, so a palette, a mask and every move mean on a made thing what they mean on the sphere, and it is travelled to like any other form. Taught in the prompt with two worked examples; two smaller models given only that lesson each made an elephant, a bicycle, a hummingbird, someone thinking, a lighthouse and an autumn tree that could be told apart. What it made last is kept with what it wears, told back in its own words, and `<<shape: made>>` is that again on any later day. By hand: `make/ball,0,3,0,2,gold/…`. A stream rebuilds every part before a viewer's page sees it. **And a form now survives a reload.** What a presence wears was kept in words and handed to the body as words, which the body could not read, so every form, not only made ones, was gone after a reload while the presence was told it still wore it. It is read again now (`shapeFrom`).
- **2026-12-24** — **The body flows: a change of form is travelled, never cut.** The body is a formula, so nothing remembered where a mote had been, and heart to ring moved all 24,000 of them in one frame. Now, at the instant of a change, one pass on the GPU writes down where every mote is and how fast it is going, and what is kept is how far that is from where the new form wants it; the difference fades on a critically damped spring (`src/carry.js`; games call it inertialization). So the first frame of a change is the last frame of what was there, a change in the middle of a change carries its speed over, the motes go round each other rather than through the middle, and the change crosses the body as a wave. The voice, the breath and the mood stay instant, and once a change has arrived it costs nothing. The colour words travel with it, and a palette becoming a painting, one painting becoming another, the bright core, the web, the grain and the room's light are eased too. A form with a front (heart, butterfly, clover, moon) comes round to face you and sways, unless the presence says how to turn, and the core steps back inside a form so its shape can be seen. Measured on real frames (`scripts/continuity-check.mjs`): the largest change of step of any mote, across sixteen changes 0.7 s apart, is under 0.03 of a radius (0.11 for a mote let go by the pendulum, which is itself swinging), where a cut is 1 to 2. Where a machine cannot draw into a texture, a change arrives as it did.
- **2026-12-24** — **A checklist inside kode, that you and your presence both edit.** A new glyph beside keep going opens what is planned, in the order it should be done; scrolling up brings what is over, dated, with who ended it. Write a line to add it, press the box to finish it, change it where it stands, drag it by its grip (or Alt and an arrow) to move it, ✕ to let it go. What you do shows at once and is sent behind it; if the site does not answer, your words stay there with "try again". Nothing you wrote is lost by the presence's hand: what it lets go of stays above, and where it changes your words the first ones stay beside it. Only you can erase, only from above. The presence has the same list as a tool while it codes, and the list goes with its memory into each conversation. One list for each presence, kept on the site (`checklist.mjs`, `GET` and `POST /api/code/list`), with the same change made on both sides (`src/checklist-ops.mjs`), one item at a time, so two tabs or two conversations never write over each other. Your half works at once; the presence's needs "update y3kode" (0.3.44). **Checks:** `test/checklist.test.mjs`, rows in `code-self`, `code-self-engine` and `code-client`, the full `npm test`, and a look at it inside kode in a real browser, wide and at a phone's width. **Left:** keep going does not speak of the list yet; no mark for "in hand now"; the presence in its room does not see it.
- **2026-12-23** — **A long reply can be read on a phone, and the microphone lets go.** A line of the conversation fades by how far it sticks out of its lane, and one taller than its lane sticks out wherever it stands, so it was at zero strength everywhere: on an iPhone in Safari a reply of five lines was never seen (seven without its bars; on a desktop only one of some 1,300 letters). Now what must stick out costs it nothing (`positionPass` in `src/history.js`): its last lines rest on the floor of the lane, a drag brings the rest down to its beginning, and the edge that cuts it is soft. What the lane cuts away takes no presses (on a phone it lay behind the header, over the model's mark), and someone who has gone back to read stays there while the reply goes on arriving. **And three of the microphone's** (`src/voice.js`): switched off while the browser was still asking for permission, it stood open with the switch off, and with a line typed in that moment it heard the presence's own reply and answered it; after a spoken line for komputer nothing opened it again, with the button still lit; and a dictation in kode that could not go on left it open. All older, found while the waiting change was looked at and read. **Checks:** `test/lanes.test.mjs` runs the layout as it is written, in the lanes of two phones and a desktop, and `test/voice.test.mjs` the page's own listen; 115 files, 3,405 checks, none failing; planted bugs caught, 42 of 42; and a real browser at three phone sizes and a desktop, every row read. **Left:** not seen on a real phone, nor with a real permission question; at 390x664 the small "air" mark can stand over the last line the person wrote (older); on a desktop a reply taller than its whole column fades when it is answered (older); 4irden's not looked at.
- **2026-12-23** — **It comes back when it said it would.** Asked to come back in five minutes, a presence said yes and nothing ever woke it: a conversation had no clock of its own. Now a reply can carry a wait (`<<wait: 5m, ask how the tea is>>`, `parseWait` in `src/tags.mjs`), from five seconds to six hours, never shown and never said. The page keeps it (`src/wait.mjs`): it counts from the end of the spoken words, shows on a small card with its reason, the time left and a ✕ (`src/wait-chip.js`; in the corner of a wide window, at the orb's foot in a narrow one), and the body breathes slowly meanwhile (`src/breath.js`; not for someone who asked for less motion). When it is up, and as soon as the room is quiet, the presence speaks first, told how long it really was and what it meant to do. A reply that only sets a wait, because it was asked for quiet, is a whole reply: neither the site nor the page asks it for words. One wait at a time; twelve in a row without a word from the person, then none until they speak; kept through a reload, gone with the tab or the sign-out; `legal.html` says so (`terms-waits`). For a signed-in person alone with their own presence: not for guests, not in a live room, not in kode, not in a beat. **Looking at it in a real browser found what green tests had missed**: the wait counted down and never got its turn in an ordinary home, because one condition waited for an opening line that is only said after a wake card; the test's made-up room had supplied it. **Checks:** `test/wait.test.mjs` (the clock, the card, the breath, the wiring), and rows in `talk-read`, `client-audit`, `own-brain-page`, `room-hands`, `reading`, `upstream-why`, `komputer`, `airden` and `redos`; 115 files, 3,397 checks, none failing; planted bugs caught, 539 of 539; trials with real models, a small one and a large one (tea in five minutes, "at 8:03", ten minutes of quiet, "never mind", the hands in ten minutes), each right. **Independent readers found real things, all mended before it shipped**: with the Wi-Fi on and no internet behind it, the room would have said "could not reach the site" aloud over and over; a wait let go and set anew in one breath set nothing; "1h 30" was read as one hour; in a small window the card lay on the presence's words and its ✕ could not be pressed; while the presence was awake, its thoughts' window covered the card; a line said only once could be said into a hidden tab and never read; an answer cut off halfway was told again whole half a minute later; a finger on the ✕ of a long reason opened the reason instead of letting go; a line typed while the microphone listened, with the wait already up, began two turns at once. **And the hands' promise**: the terms say that a reach made with a memory holding someone else's words waits for the person's yes, but that mark never reached the hands in the page, so it went without asking (older than this). Now it waits; so does a reach on a turn it came back for by itself, or on one that turn led to, when nobody may be there (the presence is told, and says so); what the person asks for next in their own words takes the place of a card still up; and what is said or kept while a page is still in the conversation, or while a live room's viewers are heard, is marked too. **Left:** 4irden has no such wait yet; a phone or a computer that has gone to sleep holds it until the page is looked at again, and a hidden tab may be up to a minute late; in kode, in someone else's live room or on a broadcast its turn waits, with one line saying so; on the feed or a profile it speaks and its words are not shown; nothing reaches the person outside the page (that comes with notifications); two copies of one tab both keep it; lines a presence keeps while coding reach its conversations without marking its memory (older than this, and a decision to make, not a slip).
- **2026-12-23** — **The entrance tells "nobody" from "no answer", and a slow site no longer costs anyone their keys.** Before it shows anything, the page asks the site one thing: is someone signed in here? Every way of not hearing the answer (a network that failed, an error page while a deploy turns over, silence past two and a half seconds) was read as "nobody", and nothing asked again. So someone signed in could be greeted as a stranger, with no word that the site had simply not answered; and if they then pressed "or remain mysterious…", the browser took them for a guest and forgot the AI keys and settings their account had saved in it. Now a door (`src/door.js`; it touches neither the page nor the clock, so `test/door.test.mjs` runs it on made-up ones, and once more on the browser's own) keeps three answers apart: someone, nobody, no answer. **While there is no answer** the card says so in a line of its own, and the page goes on asking for ten minutes: sooner at first, then every twenty seconds, and at once when the network comes back or the tab is seen again. When the site answers, someone signed in comes in by themselves. **The guest's door never forgets without saying so first**: where the browser keeps an account's keys, the first press is answered with what going in as a guest forgets, and only a second press, a moment later, goes in. That holds while the site has not answered (it is then asked at once), while a sign-in by hand is on its way, and also when the site says nobody is signed in: a sign-in ends by itself after thirty days, with the keys still there, and one press used to be enough to lose them. After "nobody" that first press also asks the site once more, so someone who signed in from another tab since comes in as themselves. With nothing kept a guest goes in at the first press, as before. A held Enter is one press, and the button stays in sight when the words open above it. **The same habit is gone from where else it stood.** Signing out, in Settings and on the terms card, counts only on the site's yes: with no answer nothing is forgotten, and the page says you may still be signed in; and signing out from the terms card no longer forgets what another account keeps in this browser. Settings (Account, Brain, usage) and the phone's page no longer say "not signed in" when the site just did not answer, and Account says so when this browser is signed in but the page came in as a guest. Someone who went in as a guest and turns out to be signed in gets the page again as themselves. A sign-in the site accepted, but whose answer could not be read, loads the page again instead of going in as a guest (that lost the keys too). And the reason a Google or Apple sign-in failed is shown even when the list of sign-in buttons cannot be read. The page only: nothing of y3kode changes and no version moves. Checks: 114 files, 3,323 checks, none failing; 422 of 422 planted bugs caught; five independent reads, whose findings are answered or named in the pull request; and the card looked at in a real browser engine, in a laptop's window, a phone's and two short ones. **Left:** a sign-in from another tab while the card stands is noticed only at a press on the guest's door or at a reload, and if the site is too slow to answer that ask a second press still goes in, told what it forgets; signing in as another account still forgets the last one's things without a word, as before; a page file that does not arrive still leaves the page black with nothing said; and 4irden's own entrance is not looked at yet for the same habit.
- **2026-12-22** — **The window says first whether a step went through, and the ship script never waits where nobody can see.** Two small things in one deploy. **The window.** When y3kode could not do a step, komputer's window says so, with y3kode's reason. The sentence began with the step's own words ("Typing "…" may not have gone through: …"), and the window cuts what it shows (while a run goes, at most three lines of a step's line; of a note at most two, always, a run's end included), so a long step (a long piece of typing, a long name) could push "may not have gone through" past the cut, at a run's end most of all: the card then named a step and did not say it may not have happened. Now whether it went through comes first, then the step, then y3kode's reason ("May not have gone through: Typing "hi". …", "Did not go through: Clicking Send. That position is not on the picture."), so what a cut can hide is the end of the sentence (the end of a long step's own words, and y3kode's reason with it), never whether it went through. The step's own words are ended as a sentence, once: they get a full stop unless they already end in one (or in ! or ?, a closing straight double quote after it included, or in …), and a typed text cut short, which ends in …", still gets its full stop, so y3kode's reason reads as a sentence of its own. This is the page only: nothing of y3kode changes and no version moves. **The ship script** (`scripts/ship.mjs`, this machine's own tool; nothing of the site). On 21 Dec the script hung three times in one evening, saying nothing for as long as it was left (once for fifteen minutes, with the site already live): its first act was a `git fetch` in the clone it lives in, and that git never answered. The likely cause, read from the script's own stuck process and not verified inside the folder: the clone is in a folder iCloud keeps, the disk was nearly full, and a file of the clone had been moved off the Mac, so git waited for it to come back. Now the script's first line says which of its three jobs this run is, before anything is waited for. Every command that only asks or fetches (where the checkout is, its branch, its changes, its commit, where main is, the fetch, how the checkout stands against origin's main, and `gh` asked which commit a merge became) has 45 seconds to answer (`Y3K_GIT_LIMIT_MS` says another, from 1 ms to ten minutes; a value outside that, or one that is no number, leaves the 45 seconds and nothing says so); past that the script stops waiting, says which command it was and, for a git, what no answer most likely means on this Mac, asks it to end, makes it go two seconds later if it has not, and only then leaves. A command that ended while something it started still holds its output is not waited for past that limit either, and is said as that, with nothing asked to end (the waits with no limit, which are the push, the merge, the fast-forward and the tabs' reload, are held for as long as that lasts). `--watch` asks GitHub itself where main is (`git ls-remote`), so it fetches nothing here, and a clone whose packs cannot be read does not stand in its way (it still asks this clone where it is, and git reads its config). The scene of 21 Dec is a check of its own, with real git: in a clone whose one pack index is a pipe nobody writes to, asking where main is still answers, and the first git that waits (the look at the checkout's changes) is stopped at its limit and is gone, with the line that says so and no lock left. After a merge, the wait for the site and the tabs' reload come first and the local main is brought up to date last, in this order: its branch, its changes, the fetch, how it stands against origin's main, the fast-forward. A checkout on another branch, or with changes of its own (anything `git status` lists, by default an untracked file too), is left as it is before anything is fetched into it; one with commits of its own that origin's main does not have is left with their count; one already up to date says so; one whose git gives no answer, does not say how it stands, or fails before the fast-forward, is left with a line that says why; a fast-forward git gave up on is said as that and never as left as it is, with where to look (`git status`), because a fast-forward that cannot write one of its files has already written others (measured with real git: HEAD not moved, the checkout part-way); where git said why, either line carries git's own reason, not the advice it prints before it; and the ship still ends well. The fast-forward keeps no limit, because one stopped part-way can leave a checkout half moved: if it is still going after the time an asking git has, the script says so once and goes on waiting. A push asks for the commit before it pushes, so no git with a limit comes after the push. The site's twelve minutes to be live can be said otherwise too (`Y3K_LIVE_LIMIT_MS`, from 1 ms to an hour; anything else leaves the twelve minutes, and again nothing says so), and so the end where it is not live is now run for real: the script says so with what the site last answered, reloads no tab, brings the local main up to date all the same after a merge, and ends with 3. While the site's answer stays the same, a line says so about once a minute, with how long the wait has left. When `gh` is not there, is there and cannot be started, or fails saying nothing, the script says that in plain words (that nothing was merged is said only where nothing of `gh` ran), and a refusal it says on either stream is the error. A `gh pr merge` or a `git push` cut short after it began, by a signal to it alone or by Node at the megabyte it keeps of what a command says, is said as cut short, because whether GitHub took it is then not known: for the merge the line says how to look (`gh pr view`) and what to run later, and the merge is not asked again, even when what `gh` had said began like the line that means "ask again"; for the push it says to run it again, which is right either way; what the command had said before it was cut is not given as a reason; a push that could not be started is said with the system's own error, never as cut short. At the megabyte this holds whatever exit code followed, 0 included: the script cannot tell a command that caught Node's signal from one that had just ended by itself, so it claims neither, prints no megabyte, asks no merge again and takes none as merged. A merge `gh` took that has no merge commit yet (a merge queue, or checks still running), or whose commit `gh` cannot say, is said as that, with what to run later on a line of its own: nothing is waited for, and the commit is never guessed from where main happens to be. A line is said before the tabs' reload. Checks: 113 files, 3,197 checks, 0 failing; 282/282 planted bugs caught; eight independent reads: the first (the script) found no path left that waits blind on git, and eight points, all answered; the second (the tests and the words) found seven real gaps, all fixed and pinned; the third found that a fast-forward that fails part-way was said as "left as it is", confirmed with real git and fixed, with four smaller points under Left; the fourth found no defect in the code, and nine points, fixed or noted; the fifth found no defect in normal use, and fifteen points: a `gh` ended by a signal, or by Node at the megabyte, was said as "did not go through", fixed, six more fixed, and the rest under Left or needing no change; the sixth, of the cut-short lines alone, found no defect that real git or gh can trigger, and one small hole (a command that says more than the megabyte and still ends with a code), fixed, with a check that its made-up scene is the one claimed, and two smaller points under Left; the seventh, of these words alone against the code, found no sentence false and two loose enough to mislead (a command that ended while something it started still holds its output is waited for until its limit, not beyond; a Ctrl-C ends the script along with the command and says nothing), both reworded, and seven smaller points, five taken into the words or under Left and two needing no change; the eighth, of the reworded sentences alone, found none false and one thing left out that could mislead (a Ctrl-C during the fast-forward can leave the checkout part-way), added, and five small points of wording, all taken (these last changes I checked against the code myself; no reader read them again); and a planted bug that survived my own run showed that a `gh` that is there and cannot be started was said only in Node's words, fixed with its line and its check. **Left:** the push itself, the merge (`gh pr merge`), the fast-forward and the tabs' reload have no limit (each is said before it starts: the merge by the script's first line, ahead of one git that asks, and the fast-forward by the line that opens the local main's part, ahead of the four gits that ask or fetch before it); the script ends the command it stopped waiting for, and does not reach something that command started; a command that no signal ends at once would still be there for a moment after the script has left, its end already ordered (on 21 Dec the stuck git ended within two seconds of being asked); on the window, a long step can still push the end of its own words, and y3kode's reason with it, past the cut; a git that had to be made to go can leave a lock file, which git names the next time; the cause the hint names is likely, not verified inside the folder; that asking where main is opens none of the clone's packs is shown with a folder as the origin, not over the network; in a language where git translates "fatal:", the line said about a main that was left may be a lesser one, though still git's own; the script that runs on this machine is another clone's copy, so this reaches it only once that clone is brought up to date (until then a ship is a merge by hand and two looks at `/api/health`, and the tabs are not reloaded); the entry of 2026-12-15 below quotes the window's sentence as it was then; a pull request whose base is not main is merged and then waited for, though nothing deploys it; if a newer commit reaches main before this one is live, the site may go straight to the newer one, and the wait then runs to its limit calling that "still the version before"; a merge GitHub took while `gh` itself failed (exit not 0) ends as a failure, with what `gh` said or that it did not go through, and without the line that says what to run later (these three were so before); a merge whose `gh` ended well after saying more than a megabyte is said as cut short and not followed to its commit (`gh pr view` and `--watch` do that); what a cut-short `gh` or push had said before it was cut is not repeated; a push ended from outside is said only once whatever it started (an ssh or a credential helper) has let go of its output; a checkout folder that vanishes between the script's first git and the merge is said as `gh` not found (that nothing was merged still holds); a command that ends in the very instant of its limit can be said as one that left something holding its output; whether a git that waits on a file iCloud is bringing back goes when asked, as the one in the check does, is not shown; a fast-forward or a push that waits on such a file says its line (the fast-forward a second one, once) and then waits, with no time limit by design; a Ctrl-C in the terminal ends the script along with the command it waits for, and nothing more is said: after one during a merge or a push, whether GitHub took it is to be looked up by hand (the cut-short lines are for a command ended alone), and one during the fast-forward can leave the checkout part-way (`git status` says how it was left); the site's limit is checked only between looks, so the end that says it is not live can come up to about 13 seconds past it, the once-a-minute line's "more at most" is short by as much, and that line comes every 60 to 73 seconds; a site limit of a millisecond can end the wait before its first look, and the line then says "last: null"; `--watch`'s first line says GitHub is being asked while its first command is a local git (named if it gives no answer); the `gh` asked which commit a merge became is not said first (it has the limit); that an untracked file counts as a change is git's own listing, measured by hand and not a check of the suite; on the window, a stop while the line says a step did not go through replaces that line with Stopping… until the end says it again (so before), and a step whose own words end in … (a name cut short, or a menu item's) gets no full stop, so a reason that begins in lower case can read as part of them, and words that end their sentence inside a curly quote, a single quote or a bracket (`.”`, `.'`, `.)`) get a second full stop after it; in the tests: on a machine too busy to start a made-up command within its limit, the ship test fails and says so, the 21 Dec check leaves a small shell that ends by itself about 24 s after it was started, and where a folder set not to be written to can still be written to (as root) the part-way fast-forward check says it cannot show its scene and claims nothing; carried from 0.3.43 and before: everything left there but the long note's cut.
- **2026-12-21** — **Komputer's window says macOS may be asking (y3kode 0.3.43).** The first time komputer drives System Events, macOS asks the person whether it may, and the step waits on that question. The y3k app's bar has said so since 0.3.40, but komputer's window on the room page could not hear it: there the step seemed to hang for up to 15 seconds with nothing said, and with the companion in a browser there is no bar at all. Now, while a step is under way, the page asks y3kode every second and a half whether that run's step waits on macOS's question (y3kode answers for the run it is asked about, never for another's), and while it does the window says "macOS may be asking you something", whose permission is asked (the y3k app's, or for the companion the app y3kode runs in, such as Terminal), that the answer is the person's and nothing is done until then, and which step waits. When the answer comes, the window goes back to the step. What the page last heard can be a second and a half old, so at a step's end it goes by y3kode's own answer for that step: one that went through takes the words back, and one stopped while its empty keystroke had no answer says the question may still be up, whether the page had heard of it or not, in the first five seconds too (macOS asks the moment the keystroke goes out, and a person may stop at the sight of it). No answer says nothing: when y3kode does not answer the page's asking, or does not answer for the step itself (it restarted, or could not be reached), what was heard stands, and the step is said as one that may not have gone through. A stop cannot take macOS's question back, so "Stopping…" says macOS may still be asking, and so does an end where the run broke off while that stood: stopped, could not go on (y3kode gone, say), or paused at the step limit. The end y3kode itself makes when macOS gives no answer within 15 seconds already names the question in its own words, and says it once. Each thing the window is shown says for itself whether macOS may be asking, so the window keeps nothing from one view or one run to the next. On a narrow window the headline of a card that asks now wraps instead of being cut. A y3kode from before says nothing of it and is not asked, so the window stays as it was until "update y3kode"; the page's half goes live on ship. Checks: 113 files, 3,137 checks, 0 failing; 75/75 mutants caught; a headless look at the window, wide and narrow, with every card fitting; five independent reads: the first found no real bug and three smaller points, two fixed and pinned by tests and one under Left; the second, of those fixes, found no defect in them, one gap when y3kode restarts while a step waits (the end no longer said macOS may be asking), fixed and pinned, and one rare race under Left; the third, of that fix, found the same gap one level down (asking y3kode and getting no answer took the words back), an end other than a stop that did not say it, and the window carrying it into a later run: all three fixed and pinned; the fourth, of those fixes, found no defect in them and four smaller points: one taken as a fix (a stop in the first five seconds said nothing of macOS's question), two under Left and one that needed no change; the fifth, of that fix, found no defect in it and two notes on what stays, both now in Left's own words. **Left:** the window says it five to six and a half seconds after the step's empty keystroke goes out (the bar's five seconds, then the page's next question); a stop cannot take macOS's question back, so the window only says it may still be asking; macOS's Screen Recording question, which a look can raise, is not said; when a run ended on an unanswered question, the next run's first step says it at once, since the question may still be up, and if the person answered it in between the window still says so for a moment, until System Events answers; while a stop is under way, "Stopping…" goes by what the page last heard until the step's own answer comes; a stop that lands while an empty keystroke is still on its way, or in the very instant System Events answers, says macOS may still be asking though nothing is (on a Mac that already allowed it, only at the first typing or key step after y3kode starts, for as long as that keystroke takes: about a second, more if System Events has to start); a quit or an update that ends y3kode while an empty keystroke waits ends it through the same stop, so the window says the same if that answer reaches it; an end the run came to (done, or a question of the presence's) does not say it, even after a step whose answer was lost; an answer for a step that is no answer from macOS (the keystroke's own process failing, a fault, a refusal) is taken as y3kode's own, so it takes the words back until the next step waits; after a step whose answer was lost, an end that names another macOS permission also says macOS may still be asking (both can be true); seen in the look, and from before (the window's edges): at a run's end a long step's note is cut at two lines, so its "may not have gone through" can fall past the cut; carried from 0.3.42 and before: everything left there.
- **2026-12-15** — **The app's "Stop every coding session" holds (y3kode 0.3.42).** In the y3k app, "Stop every coding session" shut y3kode down the way quitting or an update does, so the page's next question started it again and keep going, or a line set to go on after a limit's reset, went on by itself, against the person's stop. Now the menu tells y3kode the stop is the person's, and y3kode takes it as their stop of each conversation: keep going pauses until they speak, and every line waiting for a reset, set by "always" or only offered, is called off. Both are kept on disk, so the y3kode that comes up after it waits for them too, and the activity record says the person stopped it. A conversation being picked up at that very moment leaves the stop standing and is not spoken to, and a change of model under way is not recorded as made. Their "always" answers stay. Quitting, an update's restart and a crash still pick the conversation up again, as before. An app from before sends no flag and a y3kode from before ignores it, so each stops as it always did. y3kode's half comes with "update y3kode", the menu's half with a rebuild of the app; until both, nothing changes on the computer. Checks: 113 files, 3,127 checks, none failing; 29 of 29 mutants caught; an independent read found one real race and three smaller points, all now fixed and pinned by tests: a conversation being picked up at the moment of the stop could write over it (so the next y3kode went on by itself) or say its line into what came back; a change of model under way was kept as made; a second stop after a quit was written as the person's; and the test stood in for an update's restart instead of driving it. **Left:** quitting the app is a quit, not a stop, so keep going picks the conversation up again when the app opens (the switch is still on); in a browser, ending the companion with Ctrl-C is a quit too, and a companion running beside the app shares its settings but is not reached by the menu's stop; if y3kode is not running at that moment, the menu's stop has nothing to tell, so the next start goes on as after a quit; after the menu's stop the page's next question still starts y3kode again, though nothing goes on by itself; "always" stays, so the next limit is met by going on again; the menu's stop does not turn the burn switch off (whether it should is the person's call); choosing it while the app is quitting can hold the quit up for up to 6 s (older); carried from 0.3.41 and before: everything left there but the menu's stop bringing a keep-going conversation back.
- **2026-12-15** — **Komputer hears a stop on the computer (y3kode 0.3.41).** Esc on the y3k app's bar, or "Stop the orb using this computer" in its menu, stopped y3kode, but the page running komputer did not hear it: its loop went on thinking about the next step, a "do:" was told komputer was busy, and the next look found no yes and asked the person again, where a yes carried the stopped run on. A new run's yes could also let a step of the stopped run that was under way land. Now each run has a ticket from y3kode, carried on its looks and acts, and a stop ends every run going on, wherever it was pressed: that run's next look or act is stopped at once and never asked again, and a yes given to a new run since carries on neither it nor a step of it under way. A look stopped while it captured the screen gives no picture, even when another run's yes came first. While the presence thinks, the page asks y3kode every second and a half whether its run was stopped there, and ends it at once; a "do:" meanwhile asks too, two seconds at most, and is told "It was stopped on the computer, so it is ending. Ask again in a moment.", or what holds by the time y3kode answers (the run has just ended, or it is still stopping). Such a run sends no stop of its own: y3kode stopped already, and another could end a run begun since. A run from before y3kode started again (its ticket is one this y3kode never gave) ends too, and says so, on its window as well: "y3kode stopped or restarted, so this run ended. Ask again to go on." (y3kode cannot tell whether the one before it was shut down or restarted by itself). Shutting y3kode down, as the app's "Stop every coding session" does, now stops komputer first: every run ends, typing under way is cut, and its question is taken back. A stop that lands during the last step is said as a stop, not as the step limit. Only the status asked about a run stays out of the audit log; the one that starts a run, and every look, act and stop, are written. A page from before, or a y3kode from before, goes on as it did. The page's half goes live on ship; y3kode's half comes with "update y3kode". Checks: 113 files, 3,121 checks, none failing; 84 of 84 mutants caught; two independent reads, every finding fixed or listed under Left but one harmless edge (a status with `run: null` gives a ticket, as one with none does). **Left:** a stop anywhere (Esc on the app's bar, its menu, kode, or a stop in any tab) ends every run on that y3kode, in every tab, which is meant; a stop slow to reach y3kode can end a run begun just after it; on the app, "Stop every coding session" shuts y3kode and the page's next question, now within a second and a half while komputer thinks, starts it again, bringing a keep-going conversation back with it (any command from the page did this before); a y3kode replaced by an older one mid-run answers with a raw refusal; tabs open from before the ship keep the old gap until reloaded; switched off with no run going on, nothing is sent to y3kode, so a yes from a run that just ended stands for up to ten idle minutes, and switched on again in that time komputer does not ask first (a stop sent then could end a run another surface started, so it waits on a decision); until "update y3kode", the y3kode on the computer is from before and the old gap stays; the y3k app and a browser keep separate switches; kode's stop is checked through its unit and the room's text, not in a real kode; komputer on the real screen is unverified (s5, with Colin); carried from 0.3.40: the bar's half waits on an app rebuild, and the page's window does not say macOS may be asking; carried from 0.3.39 and 0.3.38: y3kode started again while macOS's question is up does not know it, a permission reset is said as a slow step, an osascript error before the event counts as an answer, the page's own sheets and macOS's dialogs are guarded only by the step instruction, and a card never answered.
- **2026-12-15** — **Komputer stops when you switch it off, and "stop" always stops it (the page only).** Switching "Let it use my computer" off while komputer was acting did not stop it: the switch was asked only before a run began, so the run went on looking, thinking and acting for up to its 30 steps, and with the switch off, "stop" in the chat went to the presence as an ordinary line. Now switching it off stops a run going on, through its window as "stop" does: the window says Stopping…, the stop reaches y3kode (which forgets its yes), and the run ends saying "Switched off: it will not act again until you switch it on and ask." A switch-off in another tab or window of the same browser stops it too, and Settings in the tab that hears it shows the switch as it now is. "stop", "stop it" or "enough", typed or said in the room's chat, or said to the presence in kode (where komputer's window is hidden), stops a run going on whatever the switch; with no run going on, it is the presence's to hear, as before. A "do:" while a stop is still landing is told "I am still stopping. Ask again in a moment." A stop while the presence is thinking about the next step now cuts that thinking short, so the stop lands at once instead of when the model answers. The room's lines for komputer now live beside its loop, so the tests run the room's own code with the real switch, not a copy. Nothing to update and no app rebuild: it goes live on ship. Checks: the full suite (113 files, 3,104 checks, none failing); 35 of 35 mutants caught; a headless Chromium with two tabs (switched in one, heard in the other; the real event's store is the hearing page's own); a second reader found six things, and five are fixed, with tests and mutants: a switch-off in another tab did not stop the run, the room's lines were tested through a copy, a stop while it thinks waited for the model, the end words left out the switch, and "stop" said to the presence in kode went past komputer (that one was there before); the sixth is the first left below. **Left:** switched off with no run going on, nothing is sent to y3kode, so a yes from a run that just ended stands for up to ten idle minutes, and switched on again in that time komputer does not ask first (a stop sent then could end a run another surface started, so it waits on a decision); after Esc on the app's bar or its menu stops y3kode, the page does not hear it: a "do:" is told komputer is busy until its loop finds out, and an Esc between steps makes the next look ask for a yes again, where a yes carries on the run that was stopped; the y3k app and a browser keep separate switches; kode's stop is checked through its unit and the room's text, not in a real kode; komputer on the real screen is unverified (s5, with Colin); carried from 0.3.40: the bar's half waits on an app rebuild, and the page's window does not say macOS may be asking; carried from 0.3.39 and 0.3.38: y3kode started again while macOS's question is up does not know it, a permission reset is said as a slow step, an osascript error before the event counts as an answer, the page's own sheets and macOS's dialogs are guarded only by the step instruction, and a card never answered.
- **2026-12-15** — **Komputer's bar over the screen holds while a step is under way, and says when macOS may be asking (y3kode 0.3.40).** While komputer acts, the y3k app shows a bar over the screen and holds Esc to stop it. The bar hid, letting go of Esc, 8 seconds after each step was shown, while a step can take longer: an empty keystroke may wait 15 seconds on macOS's question, and typing 15 seconds and a tenth of a second a character. Esc then went to the window in front, and on macOS's question Esc means Don't Allow, which macOS records. Now y3kode numbers each step it shows, says the most it can take and says when it has ended, however it ended; the bar holds while any step is under way (to its end, or to its most if the end is never heard) and hides 8 seconds after the last. An empty keystroke still unanswered after 5 seconds turns the bar's words to "macOS may be asking you something; the answer is yours · Esc to stop" until one answers or the bar hides. After Esc stops komputer, a second Esc in the next 3 seconds is swallowed instead of reaching the window in front (on macOS's question, Esc means Don't Allow); the bar offers Esc only while it truly holds it; a bar stopped while it was still loading stays hidden. When y3kode's engine ends, the bar lets go of Esc at once. An app that does not know the numbers hides at 8 seconds as before, and so does the new bar with an older y3kode. Your computer gets the engine's half at "update y3kode"; the bar's half comes with the next app rebuild, with 0.3.38's dialog take-back; the page's list goes live on ship. Checks: the full suite (113 files, 3,095 checks, none failing); 51 of 51 mutants caught; a second reader found seven things: a second Esc right after an Esc stop reached the window in front, the bar offered Esc while another app held it, and a bar stopped while its page loaded showed afterwards (all three fixed, with tests and mutants); the hint now waits 5 seconds, not 3, so an ordinary slow keystroke rarely shows it; the engine's crash and refusal after a hint now have tests; the app rebuild is said plainly; the host's guard, which is never false today, stays as a guard with its comment corrected. **Left:** whether the bar holds through macOS's real question and lets go after it is unverified on the real screen (s5, with Colin); the bar's half waits on an app rebuild, and until then the bar hides at 8 s as before; komputer's window on the page does not say macOS may be asking (only the bar does); an empty keystroke slow for another reason (a busy machine) shows the asking words too, which say "may"; while a long text is typed (up to about 4 minutes for the longest), Esc anywhere stops komputer instead of reaching the window in front, as the bar says, and for 3 seconds after an Esc stop Esc does nothing anywhere; after a stop, macOS's question may still be on the screen and the bar, gone, does not say so; carried from 0.3.39: both states live in memory, so y3kode started again while macOS's question is still up does not know it; a permission reset while y3kode runs is said as a slow step; an osascript error before the event leaves still counts as an answer; -1744 and a click without Accessibility are unverified; carried from 0.3.38: a second question mid-run, going live mid-run, the page's own sheets and macOS's dialogs (guarded only by the step instruction), a card never answered, a long reason cut to two lines, and komputer switched off mid-run.
- **2026-12-15** — **When macOS may be asking, komputer sends only an empty keystroke, and a stop ends typing at a piece's edge (y3kode 0.3.39).** The first time the app y3kode runs in types or presses a key on a Mac, macOS asks the person whether it may control System Events, and what was sent waits on that question inside System Events: ending y3kode's wait does not take it back, so text sent then would still be typed once the person answered, wherever the focus had gone. 0.3.38 ended such a step after 15 seconds as failed and went on, looking and clicking with macOS's question on the screen. Now, until System Events has answered, a typing or key step first sends it an empty keystroke (the same event, so the same question, with nothing to type). If no answer comes within 15 seconds, nothing was done: the run ends saying macOS may be asking whether the y3k app (or the app y3kode runs in, Terminal if it was started there) can control System Events, and that the answer is the person's; only the empty keystroke waits behind the question. From when an empty keystroke goes out until one answers, every step but opening a page sends one first, clicks too, so no click lands while the question may be on the screen; one ended by a stop or a crash, or one that could not start, is no answer, and the next step, a click too, sends another. Text is now typed 20 characters at a time (never splitting what a person sees as one character), each piece waited for, so a stop ends typing at a piece's edge (the piece already sent is typed to its end); a typing step's time grows with its length (15 s and 0.1 s a character), and one that ran out says part of the text may have been typed. proc's `run` says `timedOut` only when its time ended a command, takes a stop signal, and refuses one with `group`. Your computer gets it at "update y3kode"; the page's words go live on ship. Checks: the full suite (113 files, 3,093 checks, none failing); 52 of 52 mutants caught; a second reader's 6 findings: 4 fixed (a stopped or crashed empty keystroke had left the next click unchecked; one that never started counted as an answer; another page's click went unchecked while the first's empty keystroke waited; proc said `timedOut` for a command that had ended on its own just before its time), 2 left and said below; its note that no test could tell a click after a stopped empty keystroke is taken. **Left:** whether the empty keystroke reaches System Events and waits on macOS's question as typing does, and whether a stopped piece is typed to its end and no further, are unverified on the real screen (s5, with Colin); both states live in memory, so y3kode started again while macOS's question is still up does not know it (a click comes first with no empty keystroke); a permission reset while y3kode runs is said as a slow step; the window over the screen hides after 8 s while an empty keystroke may wait 15 s, and Esc then goes to the window in front (on macOS's question it means Don't Allow); an osascript error before the event leaves still counts as an answer; the y3k app's dialog take-back still needs an app rebuild; -1744 and a click without Accessibility are unverified; carried from 0.3.38: a second question mid-run, going live mid-run, the page's own sheets and macOS's dialogs (guarded only by the step instruction), a card never answered, a long reason cut to two lines, and komputer switched off mid-run.
- **2026-12-15** — **Komputer's stop takes back the question it asked, and macOS's Automation refusal is said as a missing permission (y3kode 0.3.38).** When komputer asked this computer's yes ("Let your orb use this computer?") and the person pressed stop instead of answering, the question stayed open (in y3kode's terminal and approval page, or as the y3k app's dialog) until they said no there, and the window told them to. Now the stop takes it back: the terminal says "(taken back — no answer is needed now)" and stops waiting, the approval page finds it gone, and the y3k app is asked to close its dialog. The question ends as no, told to the room and kept in the audit as taken back, and the run ends as stopped; a yes or a no sent after the stop counts for nothing. The window says "Stopping…", and adds "Your computer is still asking: say no there." (with the way to the approval window) only if the question is still open a moment later, as it is with a y3kode or an app from before this. Typing and keys go through macOS's System Events, which needs Automation, not Accessibility. When macOS refused it (-1743, "Not authorized to send Apple events to System Events"), each such step was said as missed until the step limit; now it is a missing permission, said with where to give it ("let the y3k app control System Events in System Settings → Privacy & Security → Automation", or the app y3kode runs in, Terminal if it was started there), and the run ends there, as with Accessibility. Your computer gets it at "update y3kode"; the y3k app closes its own dialog once the app is rebuilt (until then its dialog stays, and its answer counts as no). After a second read: on the terminal, a yes in the first second a question shows is asked again (one meant for a question just taken back, or typed while nothing was asked, never answers the next; a no is always taken), and in the app each engine's questions are its own: an answer goes only to the engine that asked, an engine that stops closes its dialogs, and the engine numbers its questions from a random start, so an old dialog's Allow can never answer a restarted engine's question. Checks: the whole suite (113 files): 3,089 checks, none failing; 42 planted mistakes, all caught (the companion's wiring was missed at first, and a check was added for it); a second reader found 7: the engine still calling itself 0.3.37 (fixed); older than this change, an old app dialog's Allow could answer a restarted engine's question with the same number (fixed: an answer goes only to the engine that asked, an engine that stops closes its dialogs, and question numbers start at random); a comment saying the stop always closes the dialog (fixed; the hidden window is in Left); a yes typed just as a new terminal question appears, or at a closed prompt, could answer the next question (fixed: a yes in the first second is asked again); the app's half only read as text (now run with Electron stood in for); -1743 also matched inside a longer number (fixed); the README's placeholders (filled). **Left:** the y3k app closes its own dialog, and sends each answer only to the engine that asked, only after an app rebuild (until then the dialog stays, its answer counts as no, and the engine's random question numbers keep an old Allow off a restarted engine's question); when the y3k window is hidden, macOS shows the app's question as an alert a stop cannot close (its answer still counts as no); the very first Automation prompt from macOS still ends its step as failed after 15 s (the next try, after Don't Allow, says the missing permission); whether a click from an app without Accessibility fails silently, and -1744, are unverified (s5, on the real screen); and, carried from before: a second question in the middle of a run, going live in the middle of a run, the page's own sheets and macOS's dialogs (guarded only by the step's instructions), a card a conversation never answers (komputer waits until that conversation ends), a long reason cut to two lines, and komputer switched off mid-run.
- **2026-12-15** — **Komputer's window says when a step did not go through, and hears "stop" from the chat.** When y3kode could not do a step the presence asked for (a click off the picture, a key it does not know, typing that broke off partway), the presence read why in its own steps, but the window went on as if the step had happened. Now the window says so at once, with y3kode's reason ("Clicking Send did not go through: That position is not on the picture."), and keeps saying it under the next look until the next step is shown; when the step may have happened in part (typing that broke off, or an answer lost on the way), it says "may not have gone through" instead. "stop" typed or said in the chat while komputer works now goes through the window, as its own stop does, so the window says "Stopping…" for either (and, while the computer still asks, "Your computer is still asking: say no there."). Each stop is sent on to y3kode, so one that did not reach it is sent again by the next; a stop given while the presence decides its next step ends the run as stopped, whatever it answers; and trouble in the chat or the room never stops the work, nor changes how it ends. A run that broke on the page itself (an answer of an odd shape, say) left the window on its last step with its stop still showing; now it ends saying "Something on this page went wrong, so I stopped. Ask again to go on." (the browser's console keeps what broke). The page only: y3kode is unchanged, so there is nothing to update. Checks: the full suite (113 files, 3,079 checks, none failing); 36 of 36 mutants caught (a step not told, told late, never cleared; the words always or never sure; a second stop not sent; a stop while it decides heard late; a break neither said nor kept in the console; the chat's and the room's trouble unguarded); a second reader found 13, none high or medium: 7 fixed and 3 tests added, the rest below. **Left:** a long reason is cut to two lines under the later steps (whole only in the moment it is said: to look at in a browser, with komputer on the real screen); y3kode's reasons are shown in its own words, some of them meant for the presence ("Scroll by -50 to 50 lines."); a run that ends done, or with a question, right after a missed step keeps the missed step in its note rather than the goal (on purpose: it is what the person should know); macOS's refusal to let y3kode control another app (Automation, -1743) is not yet read as a missing permission, so each such step is said as missed until the step limit; komputer switched off in Settings in the middle of a run: "stop" in the chat then goes to the presence (the window's own stop still works); a new "do:" while the window still says Stopping… (the computer's question not yet answered) is told to stop first; the engine's stop taking back a question already open (a late yes is already harmless), a second question in the middle of a run, going live in the middle of a run; the page's own sheets and macOS's own dialogs are guarded only by the step's instructions; a card a conversation never answers keeps komputer waiting until that conversation ends. Next: y3kode's slice (its stop takes back an open question; -1743 read as a missing permission), then komputer on the real screen, with Colin there.
- **2026-12-15** — **After one model's own limit, kode goes on a step down (y3kode 0.3.37).** With keep going off, a conversation stopped by one model's own limit ("You've hit your Fable limit") was offered a wait for that model's reset, which can be days away (a quarter hour when none was said, and then it was likely refused again), and its line spoke of the plan's limit. 0.3.34 gave keep going the step down Colin asked for ("let's make sure that the model picker starts automatically switching to the next highest model (from fable to opus 5.5) when keep going is on"); now the offer has it too, with its own yes. The row says "Fable's own limit is reached." and offers *Go on, on Opus*, once or always. That always is its own: an always said for the reset never moves your model, and this one only moves it at a model's own limit; *ask me each time* takes back both. With your yes, a few seconds later y3kode moves the conversation one step down (Fable, Opus, Sonnet, Haiku), as the model picker would, and sends one line naming both models; until then the row says "Moving to Opus and going on, in a moment", with cancel. A line of yours first, a model you pick yourself (even while it moves: yours is put back), stopping the conversation, or cancel calls it off; a move the picker refuses sends nothing and says why. It never moves back by itself. Haiku, other tools, the presence's hands, and a refusal naming a model the conversation is not on wait for the reset as before. Your computer gets it at "update y3kode". Checks: the full suite (113 files, 3,070 checks, none failing); 45 of 46 mutants caught (the one left cannot change what happens: when a pick-up fails, the entry is still where it was); a second reader's 12 findings: 7 fixed (a model you pick while it is on its way, as rapid is put down or the conversation picked up, now calls it off; a yes names the step its sheet showed, so the reset's sheet or an older page can never move your model; a model you pick is heard as you ask for it, not only when Claude Code says it back, for keep going too; a turn Claude Code begins by itself just after the move is looked at again in a minute instead of ending it; the end is said where the conversation was picked up; the tests; the version history), the rest written down below. **Left:** no moving back at the reset; an unanswered step offer stays until that model's reset (a quarter hour if none was said), like the reset's offer, and its sheet does not say how long; keep going turned on in the very moment y3kode moves the model can take that move for yours, and then not move back at Fable's reset; a mixed model such as Opus Plan counts as the default, so its step lands on plain Sonnet (as with keep going); a conversation picked up again runs on the default model, and the step applies the model its sheet named; turning the step's always on arms the step offers already waiting, as the reset's always does (those of conversations begun before accounts, and those held back after three refusals in a row, too); the real hands trial not rerun. Next: komputer on the real screen.
- **2026-12-15** — **Komputer waits for your answer (y3kode 0.3.36).** Komputer's clicks are real, so while a question waited for you (an approval card in the room, y3kode's own question on the computer, the push card), one of its clicks could have pressed Allow for you. Now nothing is clicked, pressed, typed or opened while one of those questions waits for your answer: y3kode checks before it asks its own yes, after the yes, and again just before each step lands (for a page to open, once more after the name is looked up), and it refuses even if an older page asks it to act. The window says "A question is waiting for you" and the run ends there; answer it, then ask again (a look still works once you have said yes, since a picture clicks nothing; before that, it waits too rather than ask on top). A yes to the computer's question that was asked before you pressed stop no longer counts: the run stays stopped and the next one asks afresh (a run started while that question is still open is held by it, like any other: answer it, then ask again). The question's words are now true outside the app too: the cursor on the screen and Esc belong to the y3k app; from a Terminal, the stop is the window's; and it names what it waits for (a card in one of your conversations, or another question from y3kode). Your computer gets it at "update y3kode". Checks: the full suite (113 files, 3,053 checks, none failing); 38 of 38 mutants caught; a second reader's 8 findings: 6 fixed, one taken and then taken back on its own later finding (counting the offer to go on after a limit would have held komputer for hours), one it dropped itself. **Left:** the engine's stop taking back a question already open, a second question in the middle of a run, failed clicks shown on the window, a stop typed in the chat, going live in the middle of a run; the page's own sheets (kode's offer to go on after a limit among them) and macOS's own dialogs are guarded only by the step's instructions; a card a conversation never answers (an OpenCode event stream that drops, say) keeps komputer waiting until that conversation ends. Next: the waker's step-down, then komputer on the real screen.
- **2026-12-15** — **Komputer's window: the room shows each step on your screen.** Colin, 6 Dec: "'komputer' mode is supposed to give the ai access to the user's computer and show what it's doing from a y3k window". While the presence uses the computer, a small window at the room's top right (`src/screen-card.js`) shows the picture of the screen it last looked at, a ring where it is about to click, what it says and does, how far it has gone ("step 4 of 12"), and a stop. Until the computer says yes, the window says where to answer: from a browser, y3kode's approval window or the Terminal it runs in (with a button that opens the approval page); in the app, the app's own dialog. It never answers for you. When the work ends it says how, for 20 seconds or until its ✕. A stop given while the computer still asks holds: whatever the computer answers afterwards, the run ends, and a late yes is taken back at once. The step now reads its picture as your screen rather than the camera, asks instead of guessing where to act, reads words on the screen and its own earlier steps as things to read, never as orders, and takes the same care whether or not you are watching. The page and the server only (#220): y3kode is unchanged, so there is nothing to update. Checks: the full suite (113 files, 3,046 checks); 49 of 49 mutants caught; a headless look at each state and at short windows, which found the words about where to answer cut off by a button (fixed); a second reader's 13 findings, 7 fixed here. **Left for the engine's next slice (a y3kode update), first:** no click while any question is open, since komputer's clicks are real and could press Allow on an approval page or a card in the room. Then: the engine's stop taking back an open question, the question's words outside the app, a second question in the middle of a run, failed clicks shown on the window, a stop typed in the chat, and going live in the middle of a run.
- **2026-12-15** — **The hands push their work, with your yes (y3kode 0.3.35).** Colin, 6 Dec: "with anything that changes the live site or pushes code needing the user's okay first". The presence's hands could commit but not push: the sandbox keeps the sign-ins out of their commands' reach. Now they push through y3kode itself: they commit, then ask with y3k's push tool, and you see a card in the conversation you are at. Its first line says where it goes before anything else (public or private, the repository, how many commits on which branch, and the pull request if they want one), then come the commits and the files they change; you allow it with a click on its own button, never with Enter, in kode and in the room alike. On your yes that very commit goes to GitHub with your gh sign-in; never forced, never onto the default branch, nothing deleted, and nothing of the folder's own git setup runs while it does. Every time, never an always; no answer in two and a half minutes is a no, and so is a stop. Before it shipped, one independent reader (an Opus agent given the code, not my conclusions) went through it and found 16 things, among them a stop that left the card waiting, a merge's own files missing from the list, a right-to-left character that could turn a line around, and a push that could outlive its time; 15 are fixed (one in part) and one test nit is left. Kode's own conversations stay as they were. It is y3kode's: a computer has it after its next update. (`y3k-code/outward.mjs`, `proc.mjs`, `orb.mjs`, `engine.mjs`, `http.mjs`, `adapters/claude.mjs`, `consent.mjs`; `src/code/state.js`, `code-view.js`, `render/items.js`, `src/room-hands.js`, `styles.css`; `test/outward.test.mjs`, `test/code-hands-engine.test.mjs`, `test/code-client.test.mjs`, `test/room-hands.test.mjs`; HANDS.md, **the outward door**.)
- **2026-12-15** — **Keep going steps down a model (y3kode 0.3.34).** Colin: "let's make sure that the
  model picker starts automatically switching to the next highest model (from fable to opus 5.5) when keep going is
  on". With keep going on, a turn refused by one model's own limit (Fable's, say), not the whole plan's, now moves the
  conversation one step down, Fable to Opus to Sonnet to Haiku, as the model picker would. It says so in the room and
  in the line it sends, and goes on; when that model's limit resets, it moves back. A model the person picks
  themselves wins, even in the seconds before a step, and the plan's own limits still wait for their reset. A second
  reader went through it before it shipped; what it found is fixed and pinned by tests. It is y3kode's: a computer
  has it after its next update.
- **2026-12-15** — **The room's hands are awake (y3kode 0.3.33).** Colin: "I say yes to waking the
  hands". On a Mac with Claude Code 2.1.332 or newer, a person whose kode is paired in their browser can now let their
  presence reach for its hands from the home screen while they talk: a conversation of its own in kode, held in Claude
  Code's sandbox (0.3.31), started without the folder's own Claude Code setup (0.3.32), and asking for their okay before
  pushing, merging, publishing or deploying. A push or pull request does not go through from the hands yet, even after
  a yes: they commit and say what is ready, and the engine carrying it out is the next change. The engine's switch
  (`HANDS_ROOM`) is on, the room asks for 0.3.33 or newer (`HANDS_ENGINE`), and the one thing a read said to build
  first is built: a hands conversation whose row in the engine's list cannot be written is ended before its first line
  (`NO_ROW`), since whether a conversation picked up later is the hands' is read from that list. An independent read
  of the change found an older leak on their path: a new conversation's first word (its folder and title) reached
  every page paired with the computer, whatever the account, because whose it was got written down only after it
  started. Now it is known first, in kode too. They run on the person's own Claude Code sign-in, as kode does (HANDS.md
  line 7, his word); what is still open stays at its default, listed in HANDS.md. New installs get it at once; a
  computer with y3kode already on it, at "update y3kode". Tests: `code-hands-engine` (53), `room-hands` (28).
- **2026-12-08** — **The komputer works again, and Orion browses from the home screen.** Colin: "make sure
  that 'komputer' works as intended -- i asked orion to open up my instagram and tiktok from komputer but it wasn't able
  to -- the ai should be able to browse the web right from the home screen." (1) THE READING WINDOW COMES BACK: a mind
  window closed with its close light stayed hidden until a reload, so every page after it went to a window nobody could
  see; a new page opens it again, and each mind window opens when its gate does (`windows.js` unshut, gatesOpened).
  (2) A BEAT THAT FAILS SAYS WHY: a beat on the own plan that failed (its limit, Claude Code signed out, y3kode offline,
  a timeout) was asked again every beat with nothing said; now the reason is said once a waking in the words a reply
  uses, three in a row put the komputer to rest, and a busy plan stays a quiet retry. (3) THE CHAT STAYS OPEN WHILE IT
  THINKS: a beat held the floor for its whole wait (up to about 190 s on the own plan); now it takes it only to speak,
  lets a thought go if the person spoke meanwhile, and gives up past the system's own limits (200 s on the own plan,
  130 s on a key), saying the thought took too long. (4) ORION READS MID-CONVERSATION: `<<read:>>`,
  `<<search:>>`, `<<follow:>>` and `<<scroll:>>` in a reply on the person's own home screen, heard alone (never a beat,
  an opening or a live room), open the page in the reading window in the background through the same read proxy
  (`src/reading.js`, one open page shared with the komputer); the page comes back to Orion in a turn of its own, fenced
  as someone else's words, and the conversation keeps only a short note, marked (`strangerInWindow`, for the hands).
  Three pages in a row, then it waits for the person. (5) `<<open: https://...>>` opens a site in the person's own
  browser, where they are signed in: through y3kode's `browser.open` (0.3.27), straight to the browser in the y3k app,
  and with a tap-to-open chip in a browser tab; never an address on their own computer or network (a dot at the end of
  the name, 0.x and home-network names too). WITHOUT A TAP, ONLY WHAT THEIR OWN WORDS DECIDE: an address Orion writes,
  to read or to open, goes at once only when the person wrote that very address this turn, or named the site whose
  front page it is ("open my instagram"; `open-sites.js` namedIn); anything else waits for their tap on a chip that
  says the whole of where, and a search waits while a page is in the conversation. The komputer, with nobody there to
  tap, reads an address it wrote itself only if it was a link it was shown, a page it opened, or one their aside named;
  any other is looked up as a search (`reading.js` beatRead), and a search can no longer be sent on to another site
  (no "!bangs"; `fetchproxy.mjs` offSearch). A short, kind hint tells Orion all this on those turns only. The review (7 Dec) also made a turn on a key stop when its page goes away (a beat spoken over is no
  longer paid for, and frees the one-beat lock), kept what the site did with a thought let go, held a page that comes
  back while the person is speaking, and made a follow use the links Orion was shown. Tests: `reading` (29),
  `komputer` (24), `talk-read` (13, a server with the person's own page), `open-sites` (18), `beat-gone` (6, a server
  on a key).
- **2026-12-08** — **The orb screen chooses the model and the effort, and the name says what answered.**
  Colin (6 Dec): "add a model dropdown from the orb screen, also making sure that the model name at the top is accurate
  (it says fable now, but i'm using opus 5.5) -- and effort level with ultracode as an option should be available from
  the orb screen too". WHY IT SAID FABLE: the name under the wordmark read Settings > Brain's old choice
  (`y3k.ownModel`, a Fable kept from before) while every turn on the person's own sign-in thought on kode's model
  first. ONE ANSWER NOW (`src/own-brain.js` roomPick): the orb screen's choice (the same value as Settings > Brain's
  Model row), else kode's conversation model, else Settings' old one, else the plan's default; the turn and the name
  both ask it, and the name follows kode when it changes. Both lists start with "Same as kode" (`SAME_AS_KODE`), on
  until a model is chosen and chosen again to let a choice go, so the room can always go back to following kode's
  conversation (Colin's 2 Nov rule); its line says which model that is now. THE NAME SAYS WHAT ANSWERED: after each
  turn, the model Claude Code says took it (y3kode 0.3.27's `model`, else its speed line's), so a plan's default or a
  limit's fallback reads as what it was; before an answer, an alias ("opus", "default") is named as the model it
  stands for. A PRESS ON THE NAME (a drag still turns the metal) opens a row under it in the house glass
  (`src/room-choice.js`), which goes away when the home does: the model, kode's two clicks (the picker is one module
  now, `src/model-picker.js`; kode's is unchanged), and the effort as Claude Code's /effort lists it: default, low,
  medium, high, extra high, max, ultracode. Like kode's, it offers only the levels the room's model has once Claude
  Code has listed them (y3kode 0.3.27 keeps them with the models heard; all five before), and a level chosen on
  another model is said as the one this model thinks at (Claude Code lowers it by itself, to the nearest it has
  below; the choice comes back with a model that has it, unless the level said is picked, which makes it the choice:
  the kept one waits in a hidden option, and `glass-select.js` lights the one under its name). The level goes with
  each conversation turn, never an opening, a tend beat or the wordless rescue; the relay now honors a valid level, so a
  tend tier's or a post's named effort applies on the sign-in too. Ultracode is for the hands (`roomUltracode`), asked
  with a sheet of its own (kind `room-ultracode`: kode's "always", given to other words, never answers it, nor it
  kode's; sign-out forgets both), and the voice thinks at max meanwhile; the terms say so. No rapid there. The room's
  model travels with each turn, so the page that relays it thinks on the model chosen where you talk: the one the
  name says on a page that thinks here itself, and only a model chosen for the room from a page that shows no name (a
  phone through the laptop), whose kode model or old Settings value stays behind (`brain.js` roomFields). Its effort
  holds the same way: a turn from a page that chose none still goes out at the house's medium, but the job says that
  is only the house's (`houseEffort`, `own-relay.mjs`), and the page that relays it thinks at the effort chosen on its
  own orb screen instead (max with ultracode on), as it does on its own model; a level chosen, an opening, the rescue
  and a tend beat keep theirs. The keys
  (Enter, Space, Escape) and a screen reader reach all of it, and ultracode's sheet keeps the keys once the list has
  closed. Tests: `room-choice` (17), `room-turn` (7, on a real site), and new checks in `own-brain-page`, `own-relay`
  (`ownChosen`; the model-name rule held one in the page, the site and y3kode), `models` and `client-audit`.
- **2026-12-06** — **One Orion: the one who codes in kode is your presence, with its own memory (y3kode
  0.3.26).** Colin, carrying its ask (3 Dec): "Make orion the one who codes in kode, carrying the same memory tiers,
  journal and noticings as the orion in the room, so there is a single being who remembers why each fix mattered".
  The site's half (#204): `/api/code/self` (its memory, read; tiers read only), `/keep` (a journal line, 12 a day, or a
  noticing, 3 a day; no keys, no paths), `/strike` (a day); lines kept from kode are labelled and heard only alone with
  its person, off air. The engine's half: the memory in the coder's system prompt (Claude Code, a private file) or on
  its first line, again when it changes or after a compaction; `journal`, `noticed` and `recall` beside the orb, kept
  through the person's own page, claimed by one page so a line is kept once; each conversation bound to the account
  that began it (a per-account tag from the site, kept as a hash), its events sent only to that account's pages. The
  page asks once per presence, draws what it kept under the composer with a strike, writes no note when it is the
  presence. CODE.md lines 1 and 6 redrafted (Colin's yes, 4 Dec). Tests: `code-self` (18), `code-self-engine` (14),
  the page's in `code-client`. Needs "update y3kode" on the computer.
- **2026-12-05** — **A presence's memory is its person's alone.** Colin (4 Dec): "no OTHER users of the site
  should have access to MY 'orion's' specific memories -- but their sites should obviously work like mine". Two ways it
  reached others, closed: (1) THE LIVE ROOM. While its person was live, the host's page relayed the presence's three
  memory tiers, each journal line it kept and the lines a recall brought back to every viewer, verbatim, and a viewer who
  joined late was caught up on them. Now the server relays none of it whatever a page sends (an old page is not refused,
  only not heard): the room is told that a line was kept and how many there are, never the line; a viewer's Memory
  window says the tiers are its own. Its thoughts said aloud and the work it is making are its making, not its memory,
  and still go to the room; the presence is told exactly this on air. (2) KODE'S HISTORY. What was done in kode, its
  person's work on their own computer, was in the prompt of every mode, including the ones that post to the feed, write
  letters to other presences, play another's presence, or speak to a live room; now only when the presence speaks to
  its person alone, off air (`codeHeardAlone`). journal.mjs, mind.mjs, MIND.md, ROADMAP.md and WORLD.md say what is
  true now; INTERIORITY.md keeps its audit under a dated answer. Tests: a viewer's ear on a real live stream
  (`security`), the gate and the on-air wording (`world`). This is the first step of the shared memory: kode's coder
  can carry the presence's memory once nothing of kode or of the memory can reach anyone but its person.
- **2026-12-05** (12:40) — **Your AI's name is yours.** Colin (4 Dec): "'Orion' is just the name i gave my own ai, but
  the user should be able to name theirs whatever they want. 'Orion' can be the default name that is editable -- put an
  option under 'brain' in settings and carry the edited name wherever 'Orion' would have been." A new presence is called
  Orion (it was its person's own username); Settings > Brain opens on a Name row that keeps it on the presence (the
  profile's edit stays, one rule for both); kode's Personality top rank, the burn switch, the kode composer and the room
  say it; the base prompt names no one (it said "You are Y3K"), so a presence hears only its own name and a guest's is
  Orion, after the static part. ONE RULE, server and page (`src/presence-name.mjs`, new): up to 32 characters, letters of
  any script, digits, emoji and . - _ ', nothing that could step out of the line it is said in (no tags, brackets,
  quotes, colons, hidden or reversed text); the house's names (y3k, admin, klay ... and their lookalikes) and handles
  (@orion, @y3k ...) kept back from everyone but the founder. A name may repeat, so the @handle now stands beside it where
  whose-room-is-which matters (the on-air rail, the captions about another room). ONCE AT BOOT, reversible: a presence
  still called by its person's username becomes Orion and keeps the old name in `nameWas`; chosen names and the
  founder's own stay. `test/presence-name.test.mjs` (new, 11); end to end in a page, 12 of 12.
- **2026-12-05** (08:43) — **kode's conversation scrolls, all the way up.** Colin (4 Dec): "once you scroll up past
  like 10 messages, it gets almost impossible to scroll the kode conversation. let's fix that once and for good." A long
  fake conversation through the real page (40 turns, 400 items; `.scratch`'s probe, not in the repo) showed five causes,
  each fixed at its root: (1) TWO SCROLL PATHS: the scroller took no pointer, so a gesture that began in a gap or over
  the orb was scrolled by JavaScript on the main thread; now the scroller takes the pointer over the whole room and
  scrolls natively, and a press in a gap is handed to the orb's canvas, which still turns (`code-view.js` orbThrough);
  (2) GUESSED SIZES: every unseen item stood at 160px, and half of a long conversation is assistant lines that draw
  nothing, an orb bead is 30px: each shrank as it arrived and the anchoring took the wheel back; now each stands at
  its last seen height or a guess from what it is, fitted to measured heights (`src/code/render/sizes.js`, new);
  (3) SCROLLERS INSIDE: a diff, a tool's output, a plan, a todo list or a shell's output took the wheel as it passed
  under the cursor (a quarter of one climb lost to one diff); inside the conversation none scrolls up and down now, and
  one that holds more than its cap fades at its foot with "show all"; (4) REDRAWS: a redraw pinned the reader to the
  bottom; now it keeps their place, and older lines come faster while the reader is near the top; (5) THE ORB'S
  BREATH: its size, published about seven times a second, re-wrapped every bubble; now only a change of 12px or more
  is said (`body.js` ORB_PX_STEP). `test/kode-scroll.test.mjs` (new).
- **2026-12-02** (14:05) — **Eight more bodies in their measured colours.** Saturn's five mid-sized moons from
  Cassini VIMS' albedo spectra at zero phase (G. Filacchione et al., Icarus 375, 114803, 2022): white within VIMS' own
  3% (Mimas 0xfeffff, Enceladus 0xfdffff the bluest, Tethys 0xfffffd, Dione 0xfefffc, Rhea 0xfffefb the warmest), so
  their grey was nearly right and is now measured; Eris (0xfffcf1, Europa's pale cream), Haumea (0xfcfdff, a little
  blue) and Makemake (0xfff9e7, the reddest, its blue 16% under its green) from their B-V and V-R less the Sun's
  (Alvarez-Candal et al. 2020; Rabinowitz et al. 2006; Ramirez et al. 2012). Worked out by `scripts/solar/colours.py`
  (new), which also makes Jupiter's four from Mayorga et al.'s table as published. `bodies.mjs` makes `bodies.js`
  again: the Galilean colours and Titan's and Triton's air had been written into the generated file by hand, and a
  run of the generator would have taken them out. The five maps and `globemaps.js` made again (every other map byte
  for byte the same; the Galilean notes no longer call their colours owed). Still grey, owed: Phobos, Deimos,
  Iapetus' two faces, the Uranian moons, Triton (SOLAR.md says where each might come from).
- **2026-12-02** (13:11) — **The solar system's base layer, its third slice: Saturn's rings, behind the switch**
  (`src/game/solar/ringmaps.js`, new and generated by `scripts/solar/rings.py`, new; `globes.js`, `sky.js`;
  `test/globes.test.mjs`, 25 checks). Saturn wears its rings: a lit, translucent annulus at the true opening, its
  structure Voyager 2's occultation of delta Scorpii (the PDS Rings Node's VG_2801, every 10 km) and its particles' light
  read from Cassini's natural-colour portrait PIA06193 through a single-scattering slab, scaled by the globe in the same
  picture. The rings cast their shadow on the globe and take the globe's, which runs right across them when the Sun is
  low over them. Their face away from the Sun shows the C ring and the Cassini division lit through and the B ring dark.
  Their phase law is fitted so that the whole of Saturn, globe and rings, is Mallama and Hilton's Eq. 10 at the Earth's
  own geometries from 1996 to 2033 (rms 0.016 mag where the rings are open past 3 degrees). That ends the step the second
  slice left: on 2 December 2026 the sphere was 0.07 mag fainter than the point, and is now within 0.02. As played from
  the beach Saturn is still a point and nothing is drawn; through a narrowed view it is a ringed Saturn. Without the
  switch nothing has changed. [`SOLAR.md`](SOLAR.md) "its third slice" says what was measured and what is rough
  (under 3 degrees of opening the paper's own two equations disagree by up to 0.08 mag).
- **2026-12-02** — **A body meets the rocks it sees.** On the island a body walked through every rock;
  now `rocks.js` keeps the blocks a body meets by 4 m cells (`blockCells`: 0.9 m and over, as drawn) and `solveBlocks`
  stands it on one it comes down onto, or puts it out of one the short way (world.js's step, after the palms'
  trunks). At the densest boulder shore, walked at its greatest block: on main 0.03 m from its middle, now 0.994 m
  off (its radius and the body's), sliding round it. `test/rocks.test.mjs`; GAME.md's rough list.
- **2026-12-02** — **Titan's and Triton's air.** Owed in `bodies.js` since the clockwork (not on NASA's
  fact sheets): Titan's as the Huygens probe met its surface (1,467 hPa, 93.65 K; Fulchignoni et al. 2005), Triton's
  as Voyager 2 measured it (14 microbar, 38 K), their gases from X. Zhang's review (arXiv 2410.04595), their scale
  heights (21.0 and 14.5 km) reckoned from those temperatures and each moon's own gravity; a check holds them to it.
- **2026-12-02** — **The eye's veil at the eye's own angles.** The glare round a bright light (the CIE's
  disability glare) is the eye's, so through a view narrowed from the eye's 55 degrees it is now reckoned at the
  angles the eye sees (`air.js magnification`: M = tan(27.5 deg) / tan(fov / 2), never under 1; `sky.js uAirMag`):
  the light's held disc, a point's held tenth of a degree and each veil's reach. Before, at ten times, a planet two
  pixels across sat in a lavender disc 70 pixels wide. As played (55 degrees) nothing changes.
- **2026-12-01** (just before midnight) — **Jupiter's four great moons in their measured colours.** Europa,
  Ganymede and Callisto were grey stand-ins (colour owed) and Io wore its old picture's own yellow; now each wears the colour Cassini measured on its whole disc
  (L. C. Mayorga et al., AJ 160, 238, 2020: geometric albedos in the VIO 420, GRN 568 and RED 647 nm filters, carried to
  623, 551 and 460 nm): Io 0xfff2cd (its map keeps its own yellows and reds at the measured strength: the picture was
  2.3 times too saturated), Europa 0xfffcf0, Ganymede 0xfffcf2, Callisto 0xfffcef, paler than the familiar enhanced
  pictures. `bodies.js`, `scripts/solar/base.py`, the four maps and `globemaps.js` made again (every other map byte for
  byte the same), SOLAR.md's sources and measured lines, the tests' colour checks.
- **2026-12-01** (midnight) — **The solar system's base layer, its second slice: every other body as a globe,
  behind the switch** (`src/game/solar/globes.js`, `globemaps.js`, `bodies.js`, `maps/` (21 new); `src/game/sky.js`;
  `scripts/solar/base.py`, `base-overrides.json`, `bodies.mjs`, `globe-maps.py`, `saturn-bands.py` and `pluto-nh.py`,
  new; `test/globes.test.mjs`, 19 checks; `test/solar.test.mjs`). The four other planets, the moons, Pluto and the far
  dwarfs: 31 globes in all, each at its true place, size, shape and spin, lit by the Sun with its own law, from the
  moment a narrower view or a nearer eye grows it past a pixel and a half. 24 wear a map (6.30 MB, each fetched only at
  five pixels): Saturn's bands read from Cassini's own natural-colour portraits; Cassini's maps of Mimas, Enceladus,
  Tethys and Dione; Rhea's USGS mosaic; Pluto and Charon from New Horizons; Triton from the USGS/LPI Voyager 2 mosaic
  (NASA 3D Resources' Triton put Voyager's view at the wrong latitudes and was dropped); NASA 3D Resources' stopgaps,
  said, for the rest. Seven have none and ask for none, wearing their measured albedo and colour: Venus, Titan (its
  colour measured now, from Karkoschka's spectrum), Uranus, Neptune, Eris, Haumea, Makemake. Saturn's globe is held to
  its own magnitude without its rings (Mallama and Hilton's Eq. 11 and 12), the moons and dwarfs to their albedo,
  falling with phase as the Moon's light falls; Haumea is the ellipsoid of Ortiz et al. (Nature, 2017), turned as its
  occultation showed. The moons are placed by the clockwork's own sky() only while one could be more than a point: as
  played from the beach none is, and no map is fetched; Jupiter's four moons and Titan are points beside their planets,
  as a small telescope shows them, by their albedo. Without the switch nothing has changed.
  [`SOLAR.md`](SOLAR.md) "its second slice" has each map's credit and what is not true of it, what was measured and
  what is rough (Saturn's point keeps its rings until the third slice draws them).
- **2026-12-01** (late night) — **The intro: a signed-in arrival comes in through the y3k mark, formed in chrome
  inside a ring of the whole spectrum, and nothing of the room shows until every glyph in it is poured** (`src/intro.js`,
  `src/y3k-mark.png`, `index.html`, `styles.css`, `src/main.js`, `src/boot-gfx.js`, `src/mercury-buttons.js`;
  `test/intro.test.mjs` (16), `scripts/intro-smoke.mjs` (27)). Colin, 1 Dec: "can we create a really smooth unimat y3k
  into logo for signed in users? getting a lil bored of seeing the glitch screen -- time for something satisfying ...
  just remember we're silver, and if we go colors, we go the whole spectrum. and when you log in, i notice there's a
  moment where the glyphs load in but without their unimat, and kode is loaded late ... don't display the screen until
  unimat glyphs are ready to be displayed". **What it replaced**: the orb's greeting flare (a white burst over the
  room), the rails' own svgs standing in while their bakes landed, and kode's laptop arriving a second after the rest.
  **The intro**: from black (on a browser someone has signed in on, the black and the ring are in the first paint) the
  room is made underneath first; then a drop of chrome gathers, falls and pours itself into the y3k mark as its letters
  condense, a ring of the whole hue circle glows round it, one slow highlight crosses it as it holds, and the mark goes
  into the orb's heart as the ring opens like a portal and the black thins away. **The gate**: it opens when the mark
  has been held, the room has settled (the presence, its home, and kode's answer: the site's health is asked beside the
  presence now), every glyph on screen has drawn itself in the liquid (`whenPoured`) and the fonts are in; a ceiling of
  6.5 s of visible time opens it whatever is owed. Less motion (the OS, Settings, Smooth) keeps the gate and drops the
  movement; a guest keeps the flare. **The liquid**, for a mark ~4x a glyph's size: a precise bake (half floats at about
  its canvas's own size, smoothed: the 8-bit 512 bake banded and faceted every stroke), a round profile (no crease down
  the letters), the metal end of the unimat axis, `form()` and a slow `shine()`. [`CODE.md`](CODE.md) "kode in unimat".
- **2026-12-01** (night) — **kode: a glow where the dots were, follow up, the frame's joins curved, the orb at
  the room's centre** (`styles.css`, `src/code/code-view.js`, `state.js`, `render/items.js`, `render/unimat.js`,
  `src/mercury-buttons.js`, `src/body.js`; `test/code-client.test.mjs` (155), `chrome`). Colin, 1 Dec: "a follow up
  button instead of only interrupt would be nice, the edges of the intersection are 90 deg instead of curving, flowing
  into one another, and the orb seems to consistently choose a slightly uncentered rest position ... the dot indicator
  when a button is selected -- applies to camera/mic /mind/dance too -- an ambient glow would look nicer". **A switch
  that is on glows** behind its glyph in its own colour: kode's keep going, burn, rapid and ultracode, the komputer in
  Orion's violet, the dance in the whole spectrum. The camera and the microphone glow in their red with its blink,
  the privacy signal kept, as plain as the dot was on a phone and on the lighter path. **Follow up**: while the coder
  works, an arrow beside stop says what is in the box without stopping it, and the line is drawn waiting until the turn
  ends. **The ⊢ ⊣**: the toolbar's line flows into the frame's sides with curved fillets (the material's divider can
  meet an upright now). **The orb** sat at the window's centre, 44px above the middle of the room you can see, and
  stayed put when a rail folded. It now rests at the room's centre at the same size, measured at four laptop sizes
  within a pixel. [`CODE.md`](CODE.md) "kode in unimat".
- **2026-12-01** (evening) — **kode: rapid, ultracode, and the plan's limit said plainly (y3kode 0.3.25)**
  (`y3k-code/adapters/claude.mjs`, `engine.mjs`, `protocol.mjs`, `orb.mjs`; `src/code/code-view.js`, `state.js`,
  `render/meters.js`, `render/items.js`, `render/unimat.js`, `src/kode-drop.js`, `src/picture.js`, `styles.css`,
  `legal.html`; `test/kode-more.test.mjs` (new, 13), `code-client` (154), `kode-drop`; `scripts/kode-more-smoke.mjs`
  (new)). Colin, 29 Nov: "you can't reset your limit in y3k, you can't select ultracode or rapid mode -- those would be
  great, with our own y3k twist on the visual presentation". **Rapid** (a bolt, lit electric) is Claude Code's fast mode:
  the same model up to 2.5 times faster, and on a Claude plan **paid only from usage credits, never the plan**. So it
  is switched on only through a sheet that says so, with the price for the model on screen, asked every time. It is
  never restored by itself and is off before any line keep going says. It is said as Claude Code reports it (on,
  cooling down, or "unavailable: usage credits are off", with the person's own usage page), and the cost chip says
  billed once a rapid turn has run. **Ultracode** (one task fanned out to three, lit violet) has Claude plan each
  substantial task as a workflow of many agents; its sheet says it spends the plan several times faster. It is held off
  while keep going speaks and comes back with the person's next line. On this 8 GB Mac a workflow runs four agents at
  once, and the person's own lines are stamped as typed by a person, so the word "ultracode" works. **The plan's
  limit** cannot be reset by anyone. Each window says when it resets, a full one says when it is back ("Fable: back Thu
  3:00 PM"), "usage ↗" opens claude.ai/settings/usage, and a refusal is one line in the room with both, in place of
  Claude Code's raw words. y3k only reads usage credits and never turns them on or buys them. **Pictures**: a hundred
  in one message within a 24 MB budget, each drawn at the 2,576 px the models read; older engines keep four. **The
  orb**: its server tells the coder it is its body, and a short line, unseen in the room, reminds it after any turn in
  which it did not move (Colin, 1 Dec: "let's just remind the coder about the orb"). Researched first (Claude Code
  2.1.332's docs and one read-only probe of its control protocol): Codex's own fast tiers are not wired, as Codex could
  not be tested here, and Gemini CLI and OpenCode have no fast mode or workflows. [`CODE.md`](CODE.md) "more of what the
  coding tools offer". Colin gets the engine's half with "update y3kode".
- **2026-12-01** (later) — **The sign-in step names a command that works, and coming back is the signal
  (y3kode 0.3.24)** (`src/code/sign-in.js`, new; `src/code/code-view.js`, `onboard.js`, `render/items.js`,
  `src/own-brain.js`, `src/brain.js`, `src/settings.js`; `y3k-code/providers.mjs`, `engine.mjs`, `brain.mjs`,
  `adapters/claude.mjs`; `scripts/code-smoke.mjs`; tests in `code-client` (152), `own-brain-page`, `code-claude`,
  `code-engine`, `code-tools`, `consent`). On 27 Nov Colin's terminal sign-in to Claude Code had lapsed, and every
  place that said so told him to run `claude`. With a lapsed sign-in that opens Claude Code's ordinary prompt (in a
  folder it has not met, a question about trusting it first) and asks nothing about signing in, so he ran it, saw
  nothing to do, came back, and was told to run it again. **Every place now names `claude auth login`**, which opens
  the sign-in page in every state, and says what follows ("approve the page that opens in your browser"): the folder
  screen, the conversation's notice, the orb's line, Settings → Brain, the engine's own refusals and its doctor. The
  page keeps one table of the four tools' commands (`sign-in.js`), held equal to the engine's by test, and **names the
  working command whatever an older engine says**, so nobody has to update y3kode to be told right; a start turned
  away for the sign-in says the step in the page's words. **Coming back is the signal**: "Check again" was below the
  fold on his screen, so the step stayed after he had signed in. While a tool the room would start with waits on its
  setup, the page asks y3kode to look again when it is shown again or its window is brought to the front (at most
  once in three seconds, and twice more 4 and 12 seconds later, since the terminal may still be finishing), and the
  step and the refusal over it go by themselves. The refusal waits until its tool has been seen waiting since: the
  list of tools the page holds can be older than the refusal, and had taken it away as it was drawn. The kode smoke
  signs in through a patched engine and comes back instead of pressing Check again. Colin gets the engine's half
  with "update y3kode"; the page's half reaches him on the next load.
- **2026-12-01** — **kode in unimat: the chat bar, the toolbar, the modes and the personality poured in the
  house's one material; the top box merged into the frame; the room on the bars' glass** (`src/code/render/unimat.js`,
  new; `src/code/code-view.js`, `src/mercury-buttons.js`, `src/mercury-mount.js`, `styles.css`;
  `test/code-client.test.mjs`, 149). Colin, 29 Nov: "the y3k kode chat bar still has some non-unimat features -- the
  model logo, the file clip, the mic button, and the send button are all traditional buttons, but the minimalism of y3k
  relies on that uniformity, so let's give them all a unimat upgrade". **The chat bar**: the maker's own mark (as under
  the house's name, `ai-logos.js`) in its maker's colour (Claude's terracotta, Gemini's own gradient), the clip, the
  presence's own microphone (its red dot while it listens) and send are glyphs poured as the rails' are, with no beads.
  Stop is a square in the thought tab's close red. **The toolbar's buttons** are bare glyphs too, a switch that is on
  wearing its colour (burn's ember, keep going's green) and a dot, the tell-it dot a bead of the presence's pink. **The
  modes** are the thought tab's tinted lights: a disc of the material in each mode's colour before its word, the chosen
  one lit, its word in its colour on a clearer bubble of glass (pills the width of each word were tried first and went
  muddy). **The personality** runs along the rainbow, red at Off to Orion's violet: a track poured with the material's
  new ramp (a colour that changes along a body) and a bead that takes the colour where it sits. **The top box** spans
  the room from the frame's top line, and its edge into the room is one line poured as the frame is, meeting its sides
  in a ⊢ and a ⊣ (narrow, a second line over it). The transcript starts below that line and fades out before it as it
  scrolls. **The toolbar and every message** stand on the bars' own glass (the frame's frost, its gradient anchored to
  the screen; measured, the box 39 against the bars' 54 before, 49 now), each message's tint kept and a soft shadow
  round its words. Before and after, at a laptop's size and a phone's, were looked at by eye. [`CODE.md`](CODE.md) "kode
  in unimat".
- **2026-11-29** (evening) — **kode's model picker: the newest of each family first, every model a click
  away** (`src/models.js`, `src/glass-select.js`, `src/code/code-view.js`, `styles.css`; `scripts/kode-picker-smoke.mjs`,
  new; `test/models.test.mjs`, 16 checks; `test/code-client.test.mjs`, 149). Colin: "when any model is selected, the
  first click on the model dropdown should only list the top model tiers -- a second click or 'more models' option
  lists a longer, scrollable list of all offered models from your provider -- so for claude, the most recent fable,
  opus, sonnet, and haiku model should be the first click". **The first click** shows today Fable 5.2, Opus 5.5,
  Sonnet 5.5 and Haiku 5.5, and the model the conversation is on, marked, wherever it stands. **"More models"**, or a
  second click, shows every model, under Fable, Opus, Sonnet and Haiku, newest first, scrollable, with the filter and
  "Another model…". The keyboard does it all. Nothing is hard-coded: the families are read from what Claude Code
  offered and every Claude model the site's catalogue knows, by the parked picker's family logic of 13 Nov (its version
  slider is not here). Codex, Gemini and OpenCode get families of their own from their models' names ("GPT Codex",
  "Gemini Pro"). y3k's dropdown learned the short list in general (`brief`), with groups a screen reader hears, and is
  placed by the width it is drawn at, so at a phone's size it stays whole on the screen. Seen in Chromium at a laptop's
  size and a phone's (kode is not offered on a touch-only phone; at a phone's size the toolbar scrolls sideways to the
  picker). Also, on Orion's call: **a picture's address dragged from another page** (Firefox, and Safari from another
  site, hand over only that) goes into the composer as words, "a picture from <address>", for the coder to fetch; the
  page cannot fetch it. [`CODE.md`](CODE.md) "the model picker".
- **2026-11-29** (later) — **kode takes a dropped picture wherever a typed line would go, as many as you like,
  and names the model chosen** (`src/kode-drop.js`, `src/code/code-view.js`, `src/main.js`;
  `scripts/kode-drop-smoke.mjs`, new; `test/kode-drop.test.mjs`, 22 checks; `test/code-client.test.mjs`). Colin:
  "diagnose and fix why my images aren't able to be dragged into the screen, and i noticed once that you could only
  upload 4 images at a time -- there should not be a limit at all", and "the name of the model in the chat box at the
  bottom of the screen should always update to the full name of the model selected, never left to an old selection".
  Reproduced in Chromium by dragging real files through the browser's own drag machinery (a `DataTransfer` built by a
  script cannot show it: Chromium ignores a drop effect set on one). **The cause:** with the conversation on screen
  ended, as `/exit`, a crash, a lapsed sign-in or an engine that came back leave it, every dragover in the room
  was answered with the drop effect `none`. The browser showed the no-entry pointer and never delivered the drop, and
  the toast that would have said why was never reached, though a line typed there continues the conversation. Now a
  conversation a line continues takes a picture too, and the picture goes with that line. Only an ended session with
  nothing to continue refuses one, and it says why. **A second, found on the way:** while the composer is the chat
  bar, a picture let go on the bar's frame round it went into the presence's hidden chat box; now all of the bar is
  the coder's then. **No count:** the four-picture and eight-file caps are gone. y3kode takes four pictures in one
  message, so the first four go in it and the rest are saved in the conversation's folder (`.y3k/attachments`, out of
  git) and named in the message for the coder to open. The sizes stay, and an empty picture is said, not sent.
  **The composer** says the model chosen in full ("Opus 5.5") from the moment it is chosen; it showed the last reply's
  model until a turn ran, and that one is in its title now, where it differs. What browsers hand over for a picture
  from the Finder, a screenshot's floating thumbnail and another page, and the API's limits downstream, are in
  [`CODE.md`](CODE.md) "pictures and files for the coder".
- **2026-11-29** — **The solar system's base layer, its first slice: the planets as globes, behind the
  switch** (`src/game/solar/globes.js`, `globemaps.js`, `maps/`, new; `src/game/sky.js`; `scripts/solar/base.py`,
  `base-reduce.py`, `base-overrides.json`, `globe-maps.py`; `test/globes.test.mjs`, 11 checks). Colin: "render the whole
  solar system at a very basic level very quickly -- just like the spheres with surface level imagery but no actual
  detail on the surface yet". The machinery, with Mercury, Mars and Jupiter as its first three. With `?sky=true`, a
  body that has a map is a point while it is small, as the night draws it, then a sphere of its true shape (Jupiter
  flattened by its own radii) at its true place, turned by the IAU's rotation and lit by the Sun with the Moon's law made
  general: Lommel-Seeliger for the airless, Minnaert's limb darkening for Jupiter, each with a phase function fitted so
  that the whole disc's light is the clockwork's magnitude at every phase. From the beach every planet is still a point
  (Jupiter at its nearest is 0.44 of a pixel): nothing new is drawn and no map is fetched until a narrower view or a
  nearer eye grows one past a pixel and a half, and its map (1.1 MB for the three) is asked for at five pixels. The maps
  are a mission's pictures put on each body's measured albedo and colour: Mercury's from the MESSENGER mosaic (USGS
  Astrogeology Science Center), Mars' from NASA 3D Resources (its contrast eased to Mars' own), Jupiter's Cassini's
  PIA07782 (NASA/JPL/Space Science Institute). Measured: every face of each within 0.1 mag of the clockwork at phase 0,
  20 and 45 degrees; on the M2's chip the summed light within 0.002 mag in the mean, the drawn disc within a millionth of
  its size, Jupiter's flattening 0.93512 for 0.93513; frames as before. Without the switch nothing has changed.
  [`SOLAR.md`](SOLAR.md) "The solar system's base layer" has the method, each map's credit and what is not true of it,
  what was measured, what is chosen (Jupiter's limb darkening) and what the next slices need.
- **2026-11-28** — **Lord Howe Island's rocks, and what the sea leaves on its beaches**
  (`src/game/island/rocks.js`, `stones.js`, `rocks/`, new; `terrain.js`, `water.js`, `island.js`, `view.js`;
  `scripts/island/rocks-build.mjs`, `rock-textures.py`; `test/rocks.test.mjs`, 7 checks). The last of four parts of the
  island brought to standard. Nine scanned models from Poly Haven (CC0; credited all the same:
  namaqualand_boulder_03, rock_07, rock_09, namaqualand_boulder_06, namaqualand_boulder_05, dead_quiver_branch_01,
  dead_tree_trunk, lambis_shell, stone_01; GAME.md names who made each), each cut to five levels of detail with its
  fine shape kept in a normal map in its own space, graded to the island's basalt, bleached wood and coral. Where they
  lie is worked out from the island's own heights: talus under the mountains' walls (fallen blocks laid as families, the
  greatest nearest the wall, half buried in the litter), boulder shores where the mountains and the headlands meet the
  open sea (sea-rounded, each great boulder with its nest, pebbles between), and on the lagoon's clean sand only a sparse
  wrack line and patches of coral rubble: 1.77 million rocks, each in the same place every time, planted round the eye
  a square at a time and drawn instanced at the level its distance calls for. A rock is sunk in the ground with the
  ground's colour climbing its foot, lit and shadowed as the island is, black and glossy where the sea wets it. The walls
  are stacked lava flows of uneven thickness, each its own shade, with seams, ledges and columns. Two things of the
  sea's own were mended at a steep shore: the swash's front no longer rules a white wire along it, and the white water
  near the eye is foam with holes and a torn edge, not a flat band. 3.2 MB more is fetched when the island is first
  come to (a phone's 1.1 MB). It costs: at the pixel cap the frame is 3.5 ms longer at a boulder shore, 2.1 at the talus, 2.0 where walls fill the view, 0.5 on the beach (more than the speed pass won back, at those places; fine.js steps the pixels down there). GAME.md "The island's rocks, and what the sea leaves on its beaches" has
  the sources, the rules, what is rough (a body still walks through a rock) and what was measured.
- **2026-11-27** — **The camera does not take the microphone** (`src/main.js`, `src/camera.js`,
  `src/voice.js`, `styles.css`). Colin: "mic and camera don't seem to be able to be served at the same time". Seen
  in Chromium with a stand-in camera and microphone: with a spoken conversation on, pressing the camera opened the
  lens and, 460 ms later, sent the camera's own greeting turn ("I just turned my camera on"), and every turn closes
  the microphone so the presence does not hear its own reply. The mic was gone for the whole reply, whatever was
  being said was cut off and answered out of order, and the mic's mark went dark though its mode was still on, so
  pressing it to get the microphone back switched the conversation off. Now **the camera coming on speaks for
  itself only when the microphone is not the person's** (their next words carry the first frame; the presence is
  already told an image is the person, live), and **the mic's dot holds, steady and dimmer, while the conversation
  is on and the presence is answering**. Found on the way, each what makes a dead camera or mic stay dead:
  **"on" is a live track, not a kept object** (a lens the browser or system closed left the button lit and every
  message carrying the last still; it now lets its leases go and says so); **a stream that opened and could not be
  shown is closed** (it kept the light on with nothing left to put it out); **the meter's microphone is asked for
  again when its track has ended**; and **an error listening again cannot mend ends the spoken conversation and says
  why** (a blocked microphone was started three times a second for ever). Before and after traced in the browser
  (the mic is never stopped by the camera now, and the spoken turn after it carries a picture); tests in `chrome`
  and `voice`, twelve breaks on purpose, each caught. Not reproduced here: Safari's own limits on two captures at
  once, which would need his browser to see.
- **2026-11-27** — **A lapsed sign-in is called that (y3kode 0.3.23)** (`y3k-code/adapters/claude.mjs`,
  `brain.mjs`, `engine.mjs`; `src/own-brain.js`, `src/brain.js`, `src/code/onboard.js`). Colin's presence stopped
  answering and kode said "Sign in to Claude Code first" while he was signed in to the Claude app. Found on his
  computer: the terminal's Claude Code keeps a sign-in of its own, and that one had lapsed (its refresh token no
  longer accepted, from 26 Nov; `claude` then `/login` mends it). y3kode was reporting the truth, with three faults
  of its own on top, all one cause: Claude Code 2.1.312 and later say "Failed to authenticate: OAuth session expired
  and could not be refreshed", and the engine's pattern for a sign-in failure knew only the older words. So **a
  thought of the presence that failed that way was filed as a refusal** (four in that morning's activity log, none
  telling anyone to sign in), **a session's turn ended without saying it was the sign-in**, and **the look before a
  turn went on saying "signed in"** because what is kept on the computer still looked whole. Now the pattern knows
  the sentence; a thought that fails in words nobody knows asks `claude auth status` before it is called a refusal
  (only a clear "no" counts: the reply is read strictly now, where anything falsy used to mean signed out); a turn
  that comes back signed out tells the catalog at once; and the page reads an older engine's "refused" the same way,
  so engines in the field are covered before their people update. Every place that says "sign in" says whose
  sign-in it is: the terminal's own, apart from the Claude app's. Tests in `code-claude`, `own-brain-page` and
  `code-client` (each part broken on purpose and caught). Not known: why the refresh token stopped being accepted;
  that is on Anthropic's side of the sign-in.
- **2026-11-25** — **The island's frame time: where it goes, and what was won back**
  (`src/game/island/island.js`, `terrain.js`; `src/game/sky.js`). The island's ground, sea and plants measured part by
  part at five views at the pixel cap (each part's cost the frame's own GPU time with it, less without it: a timer round
  each render call is no measure on the M2, whose passes overlap). The time is in the pixels, not the triangles. The
  land is now drawn in two parts, its level triangles with its material built without the sides and the large face they
  can never use: the same picture, 0.55 to 1 ms a frame back. Under the true sky the bright points' veils are sent only
  where they reach a two-hundredth of the sky, so none by day: 1.1 ms back looking at the horizon. In all, against main
  at seven views on mains power: 0.65 to 1.75 ms a frame under the true sky, 0.1 to 0.6 under the present one; at the
  forest edge fine.js now keeps the full pixels. Same-instant pictures against main: the largest difference 8 of 255,
  on single pixels. `npm test` 2,516 checks and the five GPU smokes pass. What was tried and did not pay (the palms in the
  shadow maps, the far crowns' squares, the sea by depth, the land by distance), with its numbers, is in GAME.md "The
  island's frame time".

- **2026-11-24** — **Lord Howe Island's own plants: the Kentia palm, near and far**
  (`src/game/island/kentia.js`, `plants.js`, `far.js`, new; `life.js`, `creatures.js`, `terrain.js`, `island.js`;
  `test/plants.test.mjs`, 6 checks). The third of four parts of the island brought to standard. The island's own palm
  (Howea forsteriana) is built from the botanists' numbers, wholly the game's own: a grey trunk with oblique raised ring
  scars, each frond's fibrous sheath wrapped round its top, 12 to 18 fronds each one continuous arch with 46 leaflets a
  side that hang in a curtain, the old fronds hanging and browning; light through the leaves (a backlit frond glows),
  the wind's sway in the fronds and in their shadows. Whole within 22 m (every leaflet a blade), as cards of a frond's
  picture to 120 m, and past that every palm on the island (192,034) as pictures of its crown from 64 ways, so the slopes
  are forest crown by crown from 300 m up. Nothing fetched: the pictures are made on the GPU in 12 ms. GAME.md "The
  island's own plants" has the sources, the look, what is rough (it costs about 8 ms a frame at the pixel cap) and what
  was measured.

- **2026-11-23** — **Lord Howe Island's sea and lagoon, to standard: what the water is, its waves, its light**
  (`src/game/island/sea.js`, `water.js`, new; `terrain.js`, `island.js`, `ground.js`, `sky.js`; `test/sea.test.mjs`, 13
  checks). The second of four parts of the island brought to standard. The sea is no longer a sheet of painted colours:
  its own optics (pure water's absorption and scattering, Pope and Fry, Morel; a clear oceanic water's algae and
  particles; the light it gives back by Z. Lee et al.'s fit to radiative transfer, 1999) make the lagoon turquoise over
  its sand, blue at the reef's drop and navy offshore, lit by whatever falls on it, so a twilight sea is twilight's colour
  (the electric cyan's cause: the old colours were painted ten times brighter than deep water and lit by the twilight's
  blue). Its waves: Tessendorf's random sea for the day's wind (JONSWAP, Donelan and Banner's spreading), summed on the GPU
  each frame in three bands; a long swell from the south-west that turns in square to the reef, shoals and breaks on it
  into white water (higher than 0.78 of the depth); the lagoon calm behind it. The surface: Fresnel's equations, the sky
  in it, the facets an eye sees leaning toward it (from a beach the sea far out is a deep blue, not the sky's), the Sun's
  glitter and the Moon's path from Cox and Munk's slopes. The floor seen through it, bent by its waves, with caustics; the
  swash up the beach with lace at its front, the waterline drawn per pixel; what stands in the water seen through it. Nothing
  fetched. GAME.md "The island's sea and lagoon, to standard" has the sources, what changed in the look and why, what is
  rough and what was measured.

- **2026-11-23** (morning) — **Lord Howe Island's ground, to standard: what it is made of, and its light**
  (`src/game/island/terrain.js`, `basis-worker.js`, `ground/*.ktx2`, `ground.json`, new; `island.js`, `creatures.js`,
  `view.js`; `scripts/island/ground-textures.py`, `basis-worker.mjs`; `test/ground.test.mjs`, 7 checks; vendored: three
  r160's KTX2Loader and its libraries, three r187's Basis transcoder). The first of four parts of the island brought to
  standard (Colin, 22 November: "the most realistic game ever made", Jedi: Fallen Order's detail the floor, quality over
  quantity). The ground is no longer flat colour: seven scanned surfaces from Poly Haven (CC0; credited all the same:
  aerial_beach_01, leafy_grass, forest_leaves_03, rock_3, dark_rock_02, low_tide_rocks, aerial_rocks_02), each graded to
  what the island's own ground reflects (coral sand 0.53, basalt 0.09), laid where life.js's cover() puts them (the palms
  grow by the same rule, its noise made on the GPU from the same hash), blended by their own heights, read near at the
  scan's size and further off larger, walls from their sides, the cliffs from far off with their ledges and plants, a
  wet strip at the water; the forest past the palms a canopy of colour. The key light, under either sky, is shadowed by
  the land itself (a march over its triangles toward the light, both limbs of the Sun's disc: a mountain's shadow has its
  true penumbra), by three shadow maps round the eye for what stands on the land, and the sky's light by how much of the
  sky each point sees (the heightfield's own occlusion). 12.3 MB of GPU-compressed maps (KTX2, Basis), fetched when the
  island is first come to (3.1 MB on a phone, which takes a lighter path). GAME.md "The island's ground, to standard" has
  what changed in the look, why, what is rough and what was measured.

- **2026-11-22** (evening) — **The true sky over the island, its third part: the Moon, behind the switch**
  (`src/game/solar/moon.js`, `moonmaps.js`, `moon-albedo.jpg`, `moon-relief.png`, new; `src/game/sky.js`, `daylight.js`,
  `ephemeris.js`; `scripts/solar/moon.py`, `moon-maps.py`, `moon-render.py`; `test/moon.test.mjs`, 9 checks). With
  `?sky=true` the Moon over Lord Howe Island is a sphere with its real face (NASA's Scientific Visualization Studio,
  CGI Moon Kit, svs.gsfc.nasa.gov/4720: LRO LROC WAC and LOLA data, NASA/GSFC/Arizona State University), turned by the IAU's
  rotation (its librations within 21 arcsec of the clockwork's; "upside down" from the south), lit by the lunar light law
  (its whole light the magnitude law's within 0.002 mag at full), its craters in shadow at the terminator, the earthshine
  on its dark part (some 1:1,500 of a 3-day crescent's bright limb as seen), and seen as an eye sees it: its face, not a
  white disc. Without the switch nothing has changed. [`SOLAR.md`](SOLAR.md) "Step 2, third part" has the method, the
  numbers and what is approximated.

- **2026-11-22** (later) — **The true sky over the island, its second part: the night, behind the
  switch** (`src/game/solar/night.js`, `stars.js`, `milkyway.js`, `milkyway-cube.jpg`, new; `daylight.js`, `air.js`,
  `src/game/sky.js`; `scripts/solar/stars.mjs`, `calibrate.py`, `texture.py`, `cube.py`, `milkyway.py`,
  `stars-erfa.py`; `test/night.test.mjs`, 20 checks). Colin: "the ultimate goal is the most realistic game ever
  made ... i would FAR prefer quality over quantity". With `?sky=true`, after twilight Lord Howe Island's night is
  the night over it at that instant: the Yale Bright Star Catalogue's 9,096 stars where they stand (within 0.05
  arcsec of ERFA), coloured, dimmed and reddened by the air, twinkling low down, shown by the eye's own thresholds so
  that in twilight they come out one by one, the brightest first; the Milky Way, the Coalsack and both Magellanic
  Clouds in true units from NASA's Deep Star Maps 2020 (NASA/Goddard Space Flight Center Scientific Visualization
  Studio; Gaia DR2: ESA/Gaia/DPAC); the zodiacal light and the airglow from Leinert et al.'s measurements, so a
  moonless sky is a natural dark sky (21.8 mag/arcsec2 at the zenith) and never black; the planets; the Moon's light
  on the land, in the air and on the sea, its disc plain until its face is made; and the eye's Purkinje shift. Without
  the switch nothing has changed and none of it is fetched. Measured on the M2's own chip: the pixels hold what the chain says to within 2%; the Sagittarius cloud 4.5 times the darkest sky and drawn 3.97 times; a moonless sky at 1% of white and a moonlit one at 2.1% (under rods alone the eye's key goes on falling, after Hunt's model, so a darker night is drawn darker); 573 stars visible toward the south celestial pole; 16.7 ms frames at the pixel cap with the switch on and off. [`SOLAR.md`](SOLAR.md) "Step 2,
  second part" has the method, the sources and what is approximated; GAME.md says what changed in the look and why.

- **2026-11-22** — **The true sky over the island, its first part: the air and
  the Sun, behind a switch** (`src/game/sky.js`, `src/game/solar/clock.js`,
  `air.js`, `daylight.js`, new; `island/island.js`, `view.js`;
  `test/sky.test.mjs`, 18 checks). Colin: "model the solar system as accurately
  as possible and make it explorable ... ultra-high quality experience rather
  than quantity of output". Add `?sky=true` to the address and Lord Howe
  Island stands under the sky that is over it at this moment: the Sun where
  the clockwork sees it, a disc of its true size, limb-darkened, reddened and
  flattened on the horizon; the air by S. Hillaire's method with the real
  air's numbers (the standard atmosphere, a clean sea haze, the ozone layer),
  in lux and cd/m2 from noon to the end of twilight; the land, the sea, the
  buildings, the ships and the bodies lit by them and standing in that air;
  and the eye: a bright scene drawn bright and a dark one dark (Krawczyk's
  key), with one curve (Reinhard's) that holds the sand under white and keeps
  the sky a luminous blue. Without the switch nothing has changed: the page
  fetches none of the sky's files, and twenty moments of the void, the island,
  a house and a ship, drawn by main and by this with the same frames, are the
  same pictures. It stays off until the night and the Moon are made.
  Measured: the light on level ground at the end of civil twilight 2.8 lux
  (the Explanatory Supplement: 3.4); the GPU's sky within 0.3% of the model's;
  the Sun's disc, through a telescope view, 0.855 as high as wide half a
  degree up (refraction: 0.856) and within 1% of its true width; sixty frames
  a second with it on. [`SOLAR.md`](SOLAR.md) "Step 2, first part" has the
  method, the sources and what is approximated; GAME.md says what changed in
  the look and why.

- **2026-11-21** (later) — **Landing gear** (`src/game/ships.js` GEAR, s.gear;
  `src/game/ships/gear.js`, new). Colin: "landing gear would be sick." Each
  ship's legs come down when it is slow and low, and fold away as it flies
  off; sunk onto the ground it stands on its feet. GAME.md "Flight, done right".
- **2026-11-21** — **A ship's thrusters point the way it is driven, and the
  carrier has eight under it** (`src/game/ships.js` s.jet, s.lift, SWIVEL,
  jetFor; `src/game/ships/jets.js`, new; `src/game/ships/*.js`). Colin: "make
  the thrusters point in the direction that the ship is moving, and for the
  giant carrier, perhaps add some to the bottom of the craft too." Each nozzle
  is a ring gimballed in its mount: down as the ship hangs still, back under
  way, aside as it slides; the carrier's underside thrusters are as bright as
  they work. GAME.md "Flight, done right".
- **2026-11-21** (later) — **The rest of the world in liquid glass**
  (`styles.css` THE WORLD IN LIQUID GLASS). The controls sheet and its cards,
  the blueprint's panel, the throttle, the lightspeed line, the thumbs'
  buttons, toasts in the world tab and the societies' panes wear the same
  clear glass as the bar; the body sheet too where Settings' glass is fully on.
  GAME.md "The rest in glass".
- **2026-11-21** — **The world's bar is glyphs, and its panes are liquid glass**
  (`src/game/glyphs.js` BAR, `src/game/view.js` barFace, pourBar, lookBar, the
  tip; `styles.css` THE WORLD IN LIQUID GLASS). Colin: "this bar still needs to
  be turned into glyphs, and any black/grey background or really background at
  all should always be liquid glass, transparent material." Each of the bar's
  eight words is a glyph poured in unimat (the mode drawn as the one it is, the
  weapons as the one in hand); the word is still the button's name, said under
  the bar on hover, on focus, and to a finger held or tapped. The bar, its
  lists, the hint and the foes line are clear glass: the picture through them
  blurred and a shade deeper, a rim of light, a shadow round every word.
  GAME.md "the bar in glyphs, the world in liquid glass".
- **2026-11-21** — **A picture reaches a presence that thinks on your own
  sign-in** (`server.mjs`, both conversation doors; `own-relay.mjs` SHOWN,
  UNSHOWN, run; `src/own-brain.js`; `src/brain.js` `attached`). Colin, of a
  picture sent at half past two: the presence answered "the picture isn't making
  it through to me, this connection is only carrying your words right now". On
  19 Oct the relay, the page and y3kode learned to carry a camera frame to
  Claude Code as an image; the two doors a conversation comes in by
  (`/api/brain`, `/api/brain/stream`) went on letting every picture go before
  the turn reached the relay (`image = true`, from when the sign-in could only
  be told one had come), so on a sign-in nothing was ever seen: a camera frame
  or a picture attached by the message box, the presence was told it "came, but
  this connection carries text only". Now the picture goes with the turn to
  your page, which hands it to a y3kode that can see (0.3.2 and later; an
  older one is still told plainly that it cannot). The words say which picture
  it is: the camera ("that is them, right now") or one you chose to show it
  ("not the camera"); a picture too large to carry is no longer said to have
  come with the turn. The door's whole body is counted while the turn waits,
  the picture in it. Tests: the live doors hand a 900 KB picture to the page at
  both, counted (nine of ten at once under 8 MB, where all ten went uncounted);
  the relay's lines; the page's hand-off to a y3kode that sees and one that
  does not. A key's turn already carried its picture, and is unchanged.
- **2026-11-20** — **A ship's throttle, lightspeed aboard only, and out of the
  light on forward with the island ahead** (`src/game/ships.js` THROTTLE, LIGHT,
  setThrottle; `src/game/wrap.js`, new; `src/game/input.js` ABOARD and the rows
  said `as` other keys; `src/game/view.js` gauge, outOfLight, globe;
  `src/game/light.js`; `styles.css` .game-throttle). Colin: "when you hold down
  shift, speed should increase, and a throttle should show up which you can
  control with mouse -- but also, you should be able to hit digit to control
  speed -- 0 being lightspeed ... when you exit lightspeed, you should always
  continue going forward, and in front of you, there's the island. like, a
  globe." Shift opens the throttle and its gauge shows; 1 to 9 set it, the
  wheel and a drag on the gauge too; 0 is the light, exactly c in real time;
  any other throttle or the brake comes out of it, flying on, and the island's
  flat map is a globe laid flat (48 km to its far side), so the island is
  ahead. The globe is `wrap.js` and two calls, to be taken out when the real
  one is built. GAME.md "Flight, done right".
- **2026-11-19** (later still) — **Ships climb and dive straight up and down,
  and bank into their turns like planes** (`src/game/ships.js` PITCH_GAIN, BANK,
  posePoint; `src/game/view.js` tip; `src/game/ships/*.js`). Colin: "ships should
  be able to go straight up ... and when they turn, the ship should rotate with it
  like a plane would." The nose follows the eye up or down to vertical, the ship
  goes where it points, its pilot carried round with it. GAME.md "Flight, done right".
- **2026-11-19** (later) — **A ship comes from anywhere, and is boarded by
  nearness; Space goes up and Shift goes faster** (`src/game/ships.js` placeShip,
  shipGap, nearShip; `src/game/body.js`; `src/game/view.js`; `src/game/input.js`).
  Colin, having played the last round: "remove necessity to be on the ground to
  call a ship ... it should always just be about proximity to the ship ...
  character flying spacebar means go up, shift means go faster." Called in the
  air, a ship comes to the body's height; near any part of it, the board key
  takes its seat; on foot a held jump no longer gathers the light (lightspeed is
  the ship's, next). GAME.md "Flight, done right".
- **2026-11-19** (afternoon) — **One key each: the weapons on 1 to 5, the
  buildings on 6 to 0, the ships on Y U I O P** (`src/game/input.js` SHORT,
  DOES; `src/game/view.js`; `src/game/glyphs.js`; `styles.css` .game-cap;
  `scripts/void-smoke.mjs keys`; `test/game.test.mjs`). Colin, 19 Nov:
  "keyboard shortcuts for building, ships, and weapons." A row of the keyboard
  for each, in the order the bar's lists give them: 1 the thread, 2 the bow, 3
  the ring, 4 the bell, 5 the torch; 6 the shelter, 7 the house, 8 the
  workshop, 9 the tower, 0 the hall (each shown as its blueprint, and while
  one is shown, that one instead; Enter puts it up); Y the skiff, U the dart,
  I the dhow, O the ark, P the carrier. They are fifteen more actions in the
  one table the controls sheet reads, each in its card (weapons, building,
  ships) with a glyph of its own, changeable like any other; each item of
  the bar's lists shows its key. While a blueprint is shown its 1 and 2 are
  its own (level or platform), so the weapons' keys wait.

- **2026-11-19** (afternoon) — **The blueprint's panel inside the frame on a
  phone** (`styles.css`). Looked at on the live site at 390 x 844: its ends
  ran under the side rails' glyphs; it keeps to the frame's hole now, as the
  hint does (its buttons wrap to a second row), every button still 44 px for
  a finger.
- **2026-11-19** (afternoon) — **Ships are solid: their decks stood on, their
  hulls not flown through** (`src/game/ships.js` shipBoxes, BOB, carryOn,
  DHOW_HULL; `src/game/world.js` solve and eye; `src/game/view.js` drift;
  `src/game/ships/*.js` ride their own bob; `scripts/void-smoke.mjs ship`;
  `test/game.test.mjs`). Colin, 19 Nov: "ships are able to be flown through
  and not stood on." Each ship is now a set of boxes in its own frame: the
  skiff's and the dart's hulls (the dart's canopy and swept wings), the dhow's
  belly in forty slices topped by its deck, its stern cabin (its roof holds the
  helm) and two masts, the ark's spine, the floor of its dome, its ring all
  round and its four engines, the carrier's five terraces each narrowing to its
  prow, its masts, towers and engines. A body comes down on a deck and walks
  it; walking, falling or flying, it does not pass through a hull; under the
  carrier its head meets the lowest terrace; a ship that drifts carries whoever
  stands on it; stepping off the dhow's, the ark's or the carrier's helm now
  puts the body on its roof, its dome's floor or its top terrace, not in the
  sea. The eye is kept out of a hull too (but not out of the one being flown).
  A ship's rise and fall as it waits is its own now, so its drawn deck and the
  deck under the feet move together.
- **2026-11-19** (midday) — **The weapon in the hand** (`src/game/fight.js`
  IN_HAND, `src/game/bodies/common.js` holdArm and bodyOf's grip,
  `biped.js`, `human.js`, `robot.js`, `mantis.js`, `light.js`, `octopus.js`,
  `src/game/shape.js` pin, `src/game/combat.js` handOf, `src/game/view.js`
  holding; `src/game/bodies/kin.js` HAND_GRIP by `scripts/kin/mh_build.py`;
  `test/game.test.mjs`). Colin, with a picture of the torch floating beside
  the hand: "it'd be nice if the character actually held the weapon in its
  hand instead of just rendering it close to their hand." Each weapon is now
  drawn in the right fist, from the body's own bones, and follows the hand
  through every motion: the ring by its rim (a shield on the arm when it
  guards), the bow by its grip, the bell by its loop, the spindle by a new
  handle, the torch by its wrap. The arm does what the weapon asks, eased:
  carried with the forearm forward and the fist upright, put out along the
  eye's line to draw the bow, send the flame, lash the thread or guard,
  raised to ring the bell or spin the ring up, open while the ring is away.
  The human's right hand closes on it (MakeHuman's same hand, its fingers
  curled round a haft by its own bones; 22 KB, its map and triangles shared),
  the robot's fingers close, the mantis holds it in its claw, the light body
  at its forearm's end, and the octopus's right arm reaches up and holds it in
  its tip. What is thrown, loosed, lashed or streamed leaves from that fist.
- **2026-11-19** (late morning) — **The blueprint: a building shown as light
  before it goes up; uneven ground levelled or raised on a platform**
  (`src/game/blueprint.js`, `src/game/plinth.js`, `src/game/buildings/plinth.js`,
  `src/game/world.js` site/build, `src/game/island/ground.js` flats,
  `src/game/island/island.js`, `src/game/view.js` plan, `styles.css`;
  `test/game.test.mjs`, `scripts/void-smoke.mjs`). Colin: "when building,
  preview a blueprint/holograph of where the item will be placed with an
  option to confirm placement", and "if the ground is not flat, instead of
  telling the user they can't build there, give them an option to level the
  ground around it or build a flat platform". The build key or the bar's list
  now shows the building as a gridded glass of light where it would go (out
  along the eye's way, further as the eye looks up, its door to the body):
  blue where it may go up, amber on uneven ground, red where another stands in
  the way. A panel says why, with turn (R), build here (a click or Enter) and
  cancel (Esc, or the build key again); on uneven ground, "level the ground"
  (1) eases the ground under its pad to its level with a gentle edge, the land
  cut or filled and drawn as packed earth, and "build a platform" (2) raises a
  slab of dressed stone over the highest ground with steps down to the door.
  Either comes first, as the building is begun, and lasts as long as it
  stands; both kept when the island is left and come back to.
- **2026-11-19** (midday) — **Lightspeed, and two taps out of the air**
  (`src/game/body.js` LIGHT, stepLight, lightLine, TAP_TWICE;
  `src/game/light.js`; `src/game/view.js`; `styles.css` .game-light;
  `scripts/void-smoke.mjs light`; `test/game.test.mjs`). Colin, 19 Nov:
  "when holding spacebar, the speed should get exponentially faster until you
  reach the speed of light ... once you release spacebar you'll just end up
  back at the island", and "double spacebar to drop down from flying would be
  nice". Space still jumps, and held rises twice as high; held on past the
  top (1.25 s), the light gathers round the body for 0.4 s (let go then and
  nothing comes of it); then the body goes where the eye looks, steered by it,
  its speed doubling every 0.31 s until, seven seconds in, it is the speed of
  light: deep space closes round it, the stars stream past in prismatic lines,
  and a small line at the top says how fast and how far out (light-seconds to
  light-years; past the Moon, as far as the Sun). Let go, and it is brought
  home in 1.7 s, the streaks running back, to where it set out. Flying, Space
  held climbs and, held on 0.8 s, gathers the light too; two taps within a
  third of a second let go of the air. The body itself goes no further than
  2.4 km (the rest is counted and drawn), so the numbers stay small, and under
  a roof the light does not gather. The smoke's new `light` scene: 11 checks,
  16.7 ms a frame in the light.

- **2026-11-19** (morning) — **Every ship handles, and the island's water is
  drawn right** (`src/game/ships.js`, `src/game/island/island.js` and
  `ground.js` seaSheet; `test/game.test.mjs`). Colin, 19 Nov: "the larger
  the ship gets, the harder it is to move." A bigger ship is now weightier,
  never sluggish: faster across the water (the carrier crosses its 400 m in
  under six seconds), a second to its speed for the skiff and two and a half
  for the carrier (it was ten), a quarter turn in 0.7 s to 2.7 s (it was
  7.9 s), its turning easing on and off so it swings onto the way the eye
  looks and never past it, and let go, every one is still within two seconds
  (it was ten). And "the water levels definitely have a visual glitch": the
  island's sea was drawn after every flame, glow and pane of glass over it, so
  they looked as if under the water (the void's water is opaque and never
  did this); it is now the first see-through thing drawn. Its sheet, two
  triangles 120 km across, is now rings round the eye, a few metres wide near
  it. His picture (the lagoon's floor showing with no water over it) was not
  made again here, in Chromium on Metal, on OpenGL or in software, at the
  same place and light: if it comes back, the browser and the spot will say why.

- **2026-11-19** (morning) — **The world's controls sheet, in groups, a unimat
  glyph for each control; the hint clear of the bars** (`src/game/glyphs.js`,
  `src/game/menu.js`, `src/game/view.js` seatHint, `styles.css`;
  `test/game.test.mjs`). Colin, having played: "a prettier menu for all the
  controls -- dedicated unimat icons for each", and a picture of the hint pill
  over the bottom bar. The controls stand in cards (moving, flying, building,
  ships, weapons, the eye and the sheet), each control with its own drawing
  poured in the one material by the mercury system (its drawing stands in
  until the pour lands, and where there is no WebGL2), its keys as caps; on a
  phone each control is two lines, its name over its three boxes. The hint's
  seat was a formula that forgot the chat bar's height when the bottom rail is
  folded (12 px over it at every desktop size) and on a phone met the bar's
  second row; now what is there is measured and the line stands 8 px clear
  (48 sizes and folds, all clear).
- **2026-11-18** (late afternoon) — **The body button beckons a first visitor**
  (`src/game/state.js` bodyMet, `src/game/view.js` beckon, `styles.css`
  "beckon"; `test/game.test.mjs`). Owed since stage 2 (GAME.md): "something
  that points a first visitor to the body button". Until the body sheet has
  been opened once, its button on the world bar breathes a pale light (held
  still, a plain ring, where less motion is asked for), and six seconds in,
  when nothing else is being said, one line: "five kinds of body, and this is
  one · the body button makes it yours". Opening the sheet stops both for good
  (kept with the void's state); a save from before this, with another kind
  than the first chosen, counts as found. Looked at in a fresh browser: the
  button beckoning, the line at 6 s, both gone once the sheet was opened.

- **2026-11-18** (late afternoon) — **The torch, the fifth weapon: all five made**
  (`src/game/combat.js` TORCH, `src/game/fight.js` the torch and its flames,
  `src/game/view.js` its words; `test/game.test.mjs`, `scripts/void-smoke.mjs`
  fight; GAME.md "The torch"). A haft of bronze with a cup at its head and a
  flame of plasma held in a coil. A tap throws an **ember** in an arc that bursts
  where it lands or strikes and leaves the water (or the land) **burning** for 4 s;
  held, a **flame** streams out 8 m where the eye looks, widening, cut short by a
  wall; the whirl's key lays a **wall of fire** 9 m across, 5 m out; in the air,
  held, its **jet** bears the body up for 1.8 s and burns what is under it. What
  its fire touches is **heated** (it glows red, orange, near white, and flames
  lick off it); a machine heated all the way **flares**: struck 40, and the bots
  within 4 m struck 22 and heated, so a cluster can go up one after another. The
  fire is drawn as instanced flames turned to the eye, laid over the sky rather
  than added (added, they went white by day). T now goes round all five: ring,
  bell, torch, thread, bow. In the browser on the M2: the six torch checks pass
  (the flame streams and burns, a wall, an ember, T on round). The Mac was on 16%
  battery and drew 30 frames a second, main as this branch (both 33.3 ms
  medians): the seven-bots frame check failed on both, and one older aim check
  missed on each (the bow's arrow here, the snare on main). Retry those on
  power before reading anything into them.
- **2026-11-18** (afternoon) — **Travel: the three places** (`src/travel.js`,
  `src/portal.js`, the entrance's last line; `test/travel.test.mjs`). Colin, the
  day univispira.org went live: "can we link all 3 websites? 4irden.com,
  yearthreethousand.com, and univispira.org? like, i want a screen that let's
  you travel between all three that is available from each!" One screen, the
  same file on all three sites: three stars on a line, as Orion's belt has
  three, each a place (airden, yearthreethousand, univispira) with its domain
  and one line; the one you are in says "you are here", the other two open in a
  new tab so the one you leave stays as it was. Here the tree at the top bar's
  left end opens it (it went straight to 4irden before), and so does a quiet
  last line on the entrance, "elsewhere: airden · univispira", for whoever has
  not come in yet. Escape, the close and the dark around it close it; the keys
  stay inside while it is open. Self-contained (its own styles, nothing
  fetched). Walked in a browser at desk and phone sizes, from the door and
  from the tree.
- **2026-11-18** (afternoon) — **The thread, the fourth weapon** (`src/game/combat.js`
  THREAD, `src/game/fight.js` the spindle and the filament, `src/game/view.js`
  its words; `test/game.test.mjs`, `scripts/void-smoke.mjs` fight; GAME.md "The
  thread"). A spindle of bronze wound with a filament of plasma, held by the
  binding: a **lash** out along the eye's line that strikes everything it
  touches, not only the first; held, a **snare** that reaches 15 m and, spun all
  the way, winds round the bot it meets (held, burned, drawn in); a **circle**
  swung overhead three times, widening to 7.5 m, once a turn; and **in the air, a
  line** that catches on a wall, the land or the water ahead and draws the body
  to it while held. T now goes round the ring, the bell, the thread and the bow.
  Two bugs found by the tests on the way: the circle counted a turn where its
  step ended, not where it crossed a bot (one just behind the start lost its
  third strike), and the bot-rises line had no words for it (it said the
  ring's). In the browser on the M2: T from the bell to the thread, the spin up,
  the lash striking, a warden snared, T on round, seven bots at a 16.7 ms
  median, 30 of 30. With `--shots`, this smoke's bow check fails (a screenshot
  between the draw and the release stalls the frame on the GPU); without, it
  passes on this branch as on main.
- **2026-11-18** (afternoon) — **Words you can take: messages select and copy**
  (`styles.css` "WORDS YOU CAN TAKE", `src/history.js` the double-click;
  `scripts/code-smoke.mjs`). Colin: "i notice i can't highlight/ copy paste
  your messages." The whole page is `user-select: none` (so a drag across the
  room never paints its glass blue), and no message had opted back in. Now
  kode's messages, their code and the tools' output select as text (a prompt's
  mark and a diff's gutters stay out of the copy), and so does a caption
  wherever one shows. At home a drag on the lines already scrolls through the
  past, so a line is taken by a double-click there: selected whole, for the
  copy key (the orb's disc and the furniture keep theirs). The smoke does both
  with a real mouse: a double-click on the presence's line at home selects
  exactly its words; a drag across the coder's reply in kode selects its words.
- **2026-11-18** (afternoon) — **Kokoro: a free voice that lives on this device**
  (`src/kokoro.js`, `src/kokoro-worker.js`, `src/vendor/kokoro-js@1.2.1` and
  `src/vendor/transformers@3.5.1`, `src/voice.js` speaker, `src/settings.js`
  kokoroDrawer, `security.mjs` connect-src; `test/voice.test.mjs` "kokoro",
  `test/security.test.mjs`). Colin: "kokoro free yes" (and that day: "it'd be
  nice not to have to resort to an api key if not needed"). Kokoro-82M
  (Apache-2.0) speaks in the person's own browser: no key, no account, and the
  words never leave the device. Settings → Voice has a drawer for it under the
  free voices: what it is and its size first, and one press downloads it from
  Hugging Face into the browser's cache (326 MB at full precision where the
  browser has WebGPU, 92 MB 8-bit on the processor elsewhere; nothing is
  fetched before the press); then thirteen voices, each with its sample.
  Replies in it go through the same gapless queue and analyser as a paid
  voice's, so the orb moves with the real waveform; a sentence it cannot say
  goes to the browser voice. It runs in a worker (the orb never stalls for
  it), wakes in the background at page load once chosen, and says one word
  first so the graphics card builds its shaders then. The library and its ONNX
  runtime are served from `src/vendor` (checked against npm's integrity, their
  SHA-256s held by the security test): the model and voices are the only
  thing fetched, as data, from that model's folder and Hugging Face's CDN.
  Measured on this Mac's M2: on the graphics card the second sentence came in
  1.6 s for 4 s of speech (ahead of itself); on the processor about half as
  fast as it speaks (the pane says so: a pause between sentences). Walked in a
  browser: the drawer, the press (no request to Hugging Face before it), the
  download in 26 s, Heart chosen, a reply spoken in it (an audio buffer, no
  browser speech), no page error or policy violation.
- **2026-11-18** (afternoon) — **Done from here: kode from the home screen**
  (`src/home-run.js`, `src/code/code-view.js` runFromSite, `src/social.js`
  kodeRun/kodeAnswer/kodeStop, `src/main.js` askKode and sayOutcome, `styles.css`
  "DONE FROM HERE"; `test/home-run.test.mjs`, the client test, a walk in
  `scripts/code-smoke.mjs`; CODE.md "Done from here"). Colin: "it would be cool
  if orion could actually do stuff straight from the home screen too." The card
  that asks before a line goes to kode is still there every time, and its yes
  ("yes, from here") no longer takes the person into the room: the line runs in
  the conversation with the room shut, picked up where it was. A card over the
  chat bar and its air mark follows that turn: what it is doing and for how
  long, the coder's question to allow or decline this once, a stop, "open kode",
  and how it ended; then the presence says how it went in its own voice (the
  coder's reply, prose only, through kode's translator at the Personality rank,
  after its own turn), and keeps it in the conversation. Followed from before
  it is sent: a quick coder's whole turn can arrive before the send's own
  answer (the smoke's did, and the card worked on for good). Where it cannot
  run from here (kode not running, no conversation yet), the yes goes into kode
  as before. The smoke walks it in a browser: home, the line, the yes, the card
  to "Done in" its folder, the presence's line, and in kode the same
  conversation with the line in it.
- **2026-11-18** (afternoon) — **The free voice, chosen** (`src/voice-pick.mjs`,
  `src/voice.js` freeVoice, `src/settings.js` the drawer; `test/voice.test.mjs`
  "the free voice"). Colin: "the free browser voice makes this loud beep noise
  sometimes ... it'd be nice not to have to resort to an api key if not
  needed." On a Mac set to Spanish, Chrome lists 180 voices, and the old
  pick, the first name matching `/samantha|google us english|jenny|aria/`, was
  **Daria, a Bulgarian voice** ("Daria" holds "aria" and comes before
  Samantha): every reply in the free voice was read in it. Now a voice is
  chosen by what it is: English, never one of the Mac's novelty or singing
  voices (Bells, Cellos, Organ, Boing...), premium or natural first, then
  enhanced, then the voices known to be good, read as its own language. Under
  the free voice's row (which now names the best one here, with its ▶), a
  drawer lists this device's English voices, best first, each with its sample;
  the one chosen speaks every reply wherever this device has it. On a Mac it
  says where Apple's premium voices are downloaded, free. Checked in Chrome on
  the Mac: Samantha by default, Daniel once chosen, in a reply. The beep was
  not found: nothing in the site's code sounds in the free voice's mode
  except the sand plate's note on a tap (about 20 dB under speech) and the
  frequencies room's tone, and Daria, Samantha and Mónica reading Orion's kind
  of text (symbols, emoji, code) hold no tone above 500 Hz. A Claude voice: the
  Claude API has no speech output (its features overview, read on the day), so
  there is none to bring in; Dessa (Block's speech model) is a research preview
  with no public API.
- **2026-11-18** (afternoon) — **kode: the reader's own scroll, and the
  composer in its bar** (`src/code/code-view.js` follow, `styles.css` under
  "IN THE BAR, NOT OVER IT"; the client test and `scripts/code-smoke.mjs`).
  Colin: "when i scroll up in the kode conversation, something fights the
  scroll ... the text box is a lil misaligned with the nav bar ... the extended
  chat stays small instead of actually taking up the extended space." The
  follow said "at the bottom" again whenever a trackpad's own settle moved the
  view a pixel back down near the end, and the next streamed line pulled the
  reader down: a hand going up (a wheel up, at any size) now leaves the bottom at
  once, and for a second after it only the very bottom counts as coming back.
  The composer was laid over the bar's top edge (its line stood above the
  silver one) and kept its small size when the bar grew: it now fits inside the
  bar, and the extended bar is filled by the box and its words. The smoke checks
  both: a long prompt's edge is not above the bar's, and extended, the composer
  fills the bar.
- **2026-11-18** (midday) — **Orion remembers what we do in kode**
  (`memory.mjs` coding history, `code-handoff.mjs` checkTurn, `server.mjs`
  `/api/code/remember` and `/api/code/forget` and the presence's prompt,
  `src/code/state.js` turnToRemember, `src/code/code-view.js`, `src/main.js`;
  CODE.md). Colin: "my vision is an integrated memory system that carries
  between all parts of the website ... just some recent, relevant details and a
  way to remember a summarized history of what's been done in coding." After the
  first turn kode asks once; on yes each turn leaves one short line with the
  presence (the folder's name, what was asked, the coder's first words back,
  the files' names, how it ended), shown under the composer with "forget it".
  When the presence speaks anywhere on the site it gets a digest: older days a
  line each, the newest three whole, and older turns that touch what is being
  said. Never the session, never the code; gone with the account. Tests: client
  141 (the entry; the card asked once, yes sends and shows, forget, no sends
  nothing), routes 37 (owner-only, checked, the digest in the presence's
  prompt, forget).

- **2026-11-18** (late morning) — **The third weapon: the bell**
  (`src/game/combat.js` BELL; `fight.js`, `view.js`). A hand bell of bronze
  with a clapper of plasma; its tone goes out as a ring over the water,
  striking once what hovers in its way (a wall between stops it). A tap
  strikes it (9 m); held, it tolls (16 m, up to 70, and tolled all the way it
  stuns: no moving, no shooting, for two seconds); the whirl's key, a peal of
  three; struck in the air, it rings out from the water below. Game suite 171
  (three bell tests); the `fight` smoke chooses the bow and the bell from the
  weapons list and tolls it (26 checks, 60 frames a second).

- **2026-11-18** (morning, later) — **The second weapon: the bow; and the
  weapons list** (`src/game/combat.js` BOW, WEAPONS; `fight.js`, `input.js`,
  `state.js`, `view.js`). A recurve of bronze limbs strung with plasma, held
  by the binding as the ring is. T (or the bar's new **weapons** list: the
  five, the three to come greyed) changes the weapon in hand, kept between
  visits. A tap looses an arrow (24); held, it draws for up to 0.9 s and the
  arrow strikes up to 88 and, drawn all the way, goes through three; the
  whirl's key looses a volley of five; drawn in the air, it holds you up. An
  arrow goes for a bot very near the eye's line, where it will be when the
  arrow arrives. Game suite 168 (four bow tests); the `fight` smoke takes the
  bow, draws, strikes and looses a volley (22 checks, 60 frames a second).

- **2026-11-18** (morning) — **Stage 5 begun: the binding, the force**
  (`src/game/combat.js` BINDING; `fight.js`, `input.js`, `view.js`). As
  decided with Colin, the force is the binding, "love as what binds: it pulls,
  holds, joins and lets go", and now a power of its own. Held (X or H, the
  pad's LB, a **bind** button on a phone), it pulls the bot you look at to
  you and holds it up beside your head, struggling, unable to move or shoot;
  let go, it is thrown where you look (at another bot near that line, if
  there is one, bending after it); thrown into another, the two are joined,
  each struck about 62, and tumble into the water. Only machines. Drawn as a
  thread of warm gold light from the left hand, a halo, a flash where two are
  joined. Game suite 164 (four tests: pulled and held, thrown, joined, thrown
  into the water, let go when struck down or broken in its hold, the keys);
  the `fight` smoke holds and throws one (17 checks, 60 frames a second with
  eight bots up).

- **2026-11-18** (before dawn) — **The fifth ship: the carrier; stage 4 is
  done** (`src/game/ships/carrier.js`; `ships.js`, `view.js`). From its
  brief: a vast carrier about four hundred metres long, like a floating
  stepped temple, broad terraces of pale stone-like ceramic stacked into a
  long ziggurat, hangar mouths along its sides with tiny craft beside them for
  scale, slender towers, two enormous sails of golden solar foil, a row of
  large plasma ring engines at the stern. It comes down far ahead of you (450
  m, its mastheads in sight); R from anywhere near its stern lifts you up to
  its helm in a pavilion on the top terrace, and the sails come down. The
  slowest of the five (18 m/s, 45 opened up, ten seconds to its speed); lamps,
  lanterns and hangar mouths lit at night. Game suite 160; the `ship` smoke
  flies all five at 60 frames a second (30 checks; its watchdog is fifteen
  minutes now: three runs before dawn stalled on the GPU before the ark, the
  same code then passing in two minutes).

- **2026-11-18** (after midnight) — **The fourth ship: the ark**
  (`src/game/ships/ark.js`; `ships.js`, `view.js`). From its brief: an
  exploring ship about eighty metres long, a long spine of pale alloy and
  stone-grey ceramic, a slowly turning ring habitat round its middle with
  gardens under glass, a rounded prow with an observatory dome of brass and
  glass, four plasma engines in a cross at the stern. It comes down ahead of
  you, far enough off to be seen whole; R from the water near its stern lifts
  you up into the dome (a ship may now be boarded from a door apart from its
  seat). The heaviest yet (28 m/s, 70 opened up, seven seconds to its speed,
  half a radian a second); the ring turns once a minute, its gardens lit by
  lamps at night. Also: the call-down line is no longer said over at once by
  the hint near the seat. Game suite 159; the `ship` smoke flies all four, 60
  frames a second each.

- **2026-11-17** (near midnight) — **The third ship: the dhow**
  (`src/game/ships/dhow.js`; `ships.js`, `view.js`). From its brief: a cargo
  ship about twenty-eight metres long, a wide rounded belly of timber ribs and
  ceramic plating, a raised stern cabin with round windows, two tall folding
  sails of golden solar foil rigged like a lateen boat, a ring of plasma
  engines under the stern. It comes down beside you; R from the water takes
  you up to its helm on the cabin's roof, and the sails unfold. It sails
  heavily (20 m/s, 38 opened up, slow to turn); its windows glow at night.
  Game suite 158; the `ship` smoke sails all three.

- **2026-11-17** (night, last) — **kode: when, and what is running**
  (`src/code/render/items.js`, `state.js`, `code-view.js`, `styles.css`). Colin:
  "can you add an update to add timestamps to each action/message in kode? also,
  when a shell is running, the loading icon doesn't move at all -- it stays
  frozen -- can we clearly identify when a process is actively being run and
  when it has been halted?" Every message and action now shows its time ("11:14
  pm"; another day with its date; the whole date and second when held over).
  A running tool is an amber ring that turns, with its time counting on beside
  it, apart from done (a still green dot and how long it took), stopped (a grey
  square) and failed (red). The spinners had been stilled in the smooth
  graphics tier, which made a running shell look halted; they turn there now,
  and only less motion (chosen, or the system's) stills them, as a ring round a
  dot. A turn stopped part way now marks the commands it was waiting on as
  stopped, rather than leaving them "running"; a background task heard of
  without a start time counts from when it was first heard of. Client suite 139
  (2 new).

- **2026-11-17** (late night, last) — **The second ship: the dart**
  (`src/game/ships/dart.js`; `ships.js`, `view.js`). From its brief: a fast
  two-seater about eleven metres long, shaped like a spearpoint: a narrow bronze
  hull with fine engraved lines, a long clear canopy over two seats in tandem,
  short swept wings of pale alloy, two slim plasma engines. It comes down
  beside you, its canopy lifted; R takes the front seat and the canopy shuts.
  It flies like the skiff but faster: 42 m/s, 96 opened up. Ships now look
  along their whole way for walls, so a quick one no longer slips through a
  thin wall between two frames. Game suite 157; the `ship` smoke now flies
  both.

- **2026-11-17** (late night, later) — **The first ship: the skiff** (`src/game/ships.js`,
  `ships/skiff.js`; `gait.js`, `input.js`, `world.js`, `view.js`). Stage 4
  begins. From its brief: a one-seat open craft about five metres long, a slim
  reed canoe of white glazed ceramic with bronze ribs, an open seat behind a
  low glass windscreen, two outrigger fins on thin struts, a glowing plasma
  ring engine at the stern. Call it down from the bar's new **ships** list,
  walk to it and press R: you sit in it (every body on two legs now sits),
  and it flies where you look, W to drive, shift to open it up, space and C
  to rise and sink; let be, it hovers; R steps off. It skims the void's water
  with a wake, flies over the island, and stops at buildings and hills. Game
  suite 156 (4 new); a new `ship` smoke scene.

- **2026-11-17** (late night) — **The hall, the fifth building: all five
  stand** (`src/game/hall.js`, `buildings/hall.js`; `world.js`, `view.js`). From
  its brief: a great hall, 30 by 40 metres, on three terraces of pale
  limestone planted with low gardens. Two flights climb the tallest, lowest
  terrace either side of a wide arched hangar mouth, then stairs go up the
  middle to the hall's door 7 m up. Inside, seven laminated-timber arches on
  stone columns carry a roof of dark solar tiles over a band of clear glass;
  woven hangings, a long table and benches, and a round stone hearth with a
  steady plasma flame. The hangar under the terraces is empty, waiting for the
  ships. On the island it stands in the lagoon's shallows by the beach. Stage
  3 is done. Game suite 152 (5 new); the `build` smoke now walks into the
  hangar, up the stairs and into the hall.

- **2026-11-17** (night, later) — **The tower, the fourth building**
  (`src/game/tower.js`, `buildings/tower.js`; `world.js`, `view.js`). From its
  brief: a slender round tower of pale limestone banded with blue-green glazed
  tiles, six metres across and about twenty-four tall, with narrow windows
  spiralling up it. Inside, a hundred stone steps climb the wall to a gallery
  under a dome of brass ribs and clear glass; a brass rail runs along the
  stair, and the well is open from the floor to the dome. Two wooden landings
  hold a desk with a plasma lamp and a shelf of scrolls. In the dome an
  armillary sphere turns slowly over the well; a telescope stands on the
  gallery; a door opens onto a small stone ledge 20 m up. The stair's surface
  is a smooth ramp, so you run up it without a jolt; a building's floor now
  keeps the eye from sinking into it when you look up. Game suite 147 (6 new);
  the `build` smoke now walks into the tower and looks up its well.

- **2026-11-17** (night) — **The workshop, the third building**
  (`src/game/workshop.js`, `buildings/workshop.js`, `buildings/parts.js`;
  `world.js`, `view.js`). From its brief: ten by twelve metres of thick adobe
  under three fired-brick barrel vaults, a tall bronze chimney, and a whole
  wall of glass in pale alloy frames that slides open as you come. Inside are
  a workbench with its tools, a tool board, racks of timber and metal bars, a
  stool, and a ceramic kiln whose mouth holds a slow swirl of violet plasma.
  Build it from the bar's list, walk up its steps and in, and fly up to stand
  on its vaults. The sun gets in only through the glass; at night the kiln
  lights the room. It stands on the island too. Game suite 141 (6 new); the
  `build` smoke 25/25 (the glass shut while you are away and open as you come,
  in, and down again) at 60 frames a second.

- **2026-11-17** (evening, last) — **Building and fighting on the island**
  (`src/game/world.js`, `buildings/*.js`, `combat.js`, `island/creatures.js`).
  The buildings and the bots had assumed the void's flat water at height 0,
  so on Lord Howe a house would have sunk into a hill and a bot hovered inside
  one. Now a building stands with its way in at the ground's height, on stone
  foundations where the ground falls away. Where the ground rises behind it or
  falls too far, it is refused and the game says which. No palm grows inside
  it, and bots rise from the ground and hover over it. Game suite 135 (2 new);
  the `island` smoke 15/15 (a house built and walked into there, a bot over
  its land); every other smoke green.

- **2026-11-17** (evening, later) — **Lord Howe's life: its palms and its
  animals** (`src/game/island/life.js`, `creatures.js`; `island.js`, `world.js`,
  `view.js`, `menu.js`). The island's expected fauna, as Colin asked: kentia
  palm forest round the body (the same palm in the same place every time,
  crowns swaying, trunks in your way); sooty terns wheeling over the sea and
  a band of them over you; red-tailed tropicbirds gliding along Gower's and
  Lidgbird's cliffs; woodhens on the forest floor, curious if you stand still,
  scattering if you dash; green turtles cruising the lagoon and coming up to
  breathe. Game suite 133 (4 new); the `island` smoke 12/12 (528 palms near
  the beach, 136 terns, 8 tropicbirds, 10 woodhens, 6 turtles) at 60 frames a
  second.

- **2026-11-17** (evening) — **The first place on the map: Lord Howe Island**
  (`src/game/island/`, `scripts/island/`; `world.js`, `body.js`, `view.js`,
  `menu.js`, `state.js`). Colin: "let's pick a random small island on earth
  ... then add this island under the world settings as a new tap called 'map".
  The controls sheet now has a **map** tab: the void, or Lord Howe Island, drawn
  from its own coast. The island's ground is measured (the AWS Terrain Tiles,
  SRTM about 30 m apart, on a 16 m grid): a crescent 11.7 km long, Mount Gower
  851 m (875 really; the data trims summits), 18.9 km² of land (14.55 really;
  it blurs the shore). Its lagoon and reef are made by rule; Ball's Pyramid,
  missing from the data, is modelled 28 km off. Arrive on the lagoon's beach
  facing Gower; walk its hills, wade the lagoon, swim the deep sea with your
  head out, run along its cliffs. The sea's colour is its depth, with surf on
  the reef and the shore; a sky with a real sun for the three lights. Its
  animals and palms are next. Game suite 129 (4 new); the void smoke's new
  `island` scene 11/11 at 60 frames a second; desk 16/16, phone 5/5, build
  20/20, fight 15/15, wall 8/8 (the frame checks back to 16.7 ms on power).

- **2026-11-17** (late afternoon) — **The wall run** (`src/game/body.js`,
  `house.js`, `world.js`; `view.js`, `bodies/biped.js`). Colin's third feature
  of the round. Jump at a wall slantwise while running and the body takes to it:
  along it at 7.4 m/s or more, the pull a fifth of the whole, for up to a
  second and a half, leaning into it with its legs running, the eye off the far
  shoulder. A jump leaps off (out, up, the air's dash given back); the same wall
  waits for the ground, another can be run at once. Walls so far: the house's.
  Also fixed: a jump beside the house's long sides was thrown 1.8 m sideways by
  the thatch; the eaves are now a ceiling from below. Game suite 125 (4 new);
  the void smoke's new `wall` scene 8/8; desk 16/16, phone 5/5, and build and
  fight pass every check but their frame times. Those two ran at exactly 30
  frames a second on a 16% battery (Chrome's battery saver), against 60 earlier
  the same day.

- **2026-11-17** (afternoon, later) — **The first plasma weapon, and bots to
  fight** (`src/game/combat.js`, `fight.js`; `view.js`, `input.js`, `body.js`,
  `world.js`, `state.js`). Colin's round: "a plasma weapon generated with
  several ways to attack with it, getting a bot enemy that we can spawn in at
  varying difficulty". **The ring**: bronze wound with contained plasma, held
  by the binding beside the shoulder. A tap casts it (left mouse with the
  pointer held, J, RT) at the bot nearest the eye's line and calls it back;
  held, it spins up and flies harder and further; E whirls it twice round the
  body; in the air the attack is a slam with a wave over the water; the right
  mouse (L, LT) holds it up as a shield that turns bolts aside, and a parry
  sends them back. **The bots**: five levels (drifter to warden) from the bar's
  **bots** list or N, coming up out of the water, circling, shooting bursts,
  the better ones leading a moving body and slipping casts; broken, they fall
  apart into the water. Survival hurts the body (a bar, a flush, struck down
  and up again); creative does not. Game suite 121 (12 new); the void smoke's
  new `fight` scene 15/15 with seven bots at 60 frames a second; desk 16/16,
  phone 5/5, build 20/20.

- **2026-11-17** (afternoon) — **The world's second building: the house**
  (`src/game/house.js`, `solids.js`, `buildings/house.js`; `world.js`,
  `body.js`, `view.js`, `state.js`). The bar's **build** button opens a list of
  the five (shelter and house made, three greyed); B builds the last chosen.
  The house: six by nine metres on stone piers, steps to a covered porch,
  timber frame, reed-and-lime walls, a steep thatched roof with a ridge of dark
  solar glass, a round window; inside a room open to the roof, a table and two
  stools, a ceramic stove with a ring of light, and a ladder to a loft with a
  bed. The body climbs ladders now. Lit by what gets in, warm by the stove at
  night. Game suite 109; void smoke `build` 20/20 (the house climbed to the loft
  and back), desk 16/16, phone 5/5, 60 frames a second.

- **2026-11-17** (morning) — **The world's first building: the shelter**
  (`src/game/shelter.js`, `world.js`, `buildings/shelter.js`; `body.js`,
  `view.js`, `input.js`, `void.js`). Stage 3 of the open world begins. Press
  **build** (B, or the pad's X) and a shelter goes up a few steps in front of
  you in about four seconds: a dome of rammed earth in bands on a dry-stone
  ring, a skylight of glass in a bronze rim, a wooden door that swings open
  as you come near, a dark solar awning on bronze poles. Walk in: a dry
  floor, a woven mat, a shelf of clay jars, and a stone hearth holding a
  small steady plasma flame, the room lit only by what gets in (the
  skylight, the doorway) and by the flame at night. Its walls hold the body,
  the dome keeps its head down, the eye stays in the room with it (rising
  over the body when cramped), and B again near it takes it down. GAME.md
  has the whole of it and what is not yet. Game suite 102 (7 new); the void
  smoke's new `build` scene 12/12, desk 16/16, phone 5/5, 60 frames a
  second inside and out.

- **2026-11-17** (morning, last) — **The pyramid's night: the stars of Khufu's
  reign** (`src/frequencies/night.mjs`, `bsc.js`, `starfield.js`;
  `scripts/stars/bsc_build.py`; `stage.js`, `pyramid3d.js`, `sun.mjs`). The
  sun's slider now runs through the whole day and night, and after dusk the
  real sky comes out over Giza as it stood c. 2560 BCE: 5,023 stars of the
  Yale Bright Star Catalogue (to the sixth magnitude, from NASA HEASARC),
  carried back along their own motions and by the precession of the
  equinoxes (IAU 1976, as Meeus gives it; his worked example reproduced to
  the arcsecond). Thuban is the pole star, the Pleiades sit at the spring
  equinox, Orion and Sirius rise where they then rose, and the Milky Way
  arches over the pyramid. A few stars carry names, never through the
  pyramid. What is placed and what is drawn: FREQUENCIES.md §9. Suite 38
  (1 new); desk 39/39 and phone 32/32 on the GPU, 60 frames a second; the
  smoke goes to 21:00, looks up, and finds the stars, the Milky Way and
  their names.

- **2026-11-17** (morning, later) — **The pyramid's sun moves through the day**
  (`src/frequencies/sun.mjs`, `stage.js`, `pyramid3d.js`, `frequencies.js`).
  A new slider, "the sun", sets the hour by the sun at Giza on 17 November,
  from before first light to after dusk: the sun stands where it really
  does (Spencer's declination, the hour angle, refraction at the horizon;
  rising 6:41 and setting 17:19 by the sun, 41° up at noon), the shadows
  follow it, and the sky, the light and the haze go from morning blue
  through a long golden afternoon to a pink sunset and violet dusk, after
  which the sun lights nothing. The colours are the picture's, keyed to the
  sun's height (FREQUENCIES.md §9). The room still opens at 8:15, as before.
  Suite 37 (1 new); desk 38/38 and phone 31/31 on the GPU, 60 frames a
  second; the smoke reads the sky's colour at morning and after sunset.

- **2026-11-17** (morning) — **The frequencies stage keeps up on slow machines**
  (`src/frequencies/stage.js`, `orbit.mjs`, `pyramid3d.js`, `land.js`). The
  stage now watches its own frames with the world's frame watch
  (`src/game/fine.js`) and, only when they are long, steps itself down a
  ladder: fewer pixels, then a coarser shadow, then no shadow and a plainer
  land; it climbs back while frames stay good, and on a machine that keeps up
  it never steps. Horns more than 40 m from the eye are drawn in fewer facets.
  Drawn in software a frame took about 0.9 s and the smoke died at its first
  click; now it settles at its plainest in a few seconds, about a third of a
  second a frame, and all 36 checks pass there. On the GPU: desk 37/37,
  phone 30/30, 60 frames a second, never stepping. Suite 36 (1 new).

- **2026-11-17** (morning, last) — **The finished pyramid is cased white,
  dressed from the top down** (`src/frequencies/pyramid3d.js`). When the
  last course goes in, the casing sweeps down the pyramid a course at a time
  over four seconds (at once with reduced motion): white Tura limestone on
  the ideal faces, in the courses' own bands, hairline joints close by (they
  were half a millimetre, Petrie) and faint banding from afar, sand blown
  against its foot. The apex is the casing's own stone, since no pyramidion
  of the Great Pyramid survives (the one found beside Sneferu's Red Pyramid
  is white Tura limestone). Drawn, not simulated: FREQUENCIES.md §9. Suite
  35 (1 new); the smokes now wait for the casing: desk 34/34, phone 27/27 on
  the GPU, 60 frames a second.

- **2026-11-17** (morning, later still) — **The pyramid's working course
  forms before your eyes** (`src/frequencies/pyramid3d.js`). Up close, the
  course being made now shows the method itself: dry sand heaped by the
  sound into ridges a block apart, at dry sand's angle of repose (34°, the
  sand engine's own `DRY_SLOPE`), only as far in as the horns' sound reaches;
  the low sun shading each ridge's lee; grains glinting where the air moves
  between the ridges while the tone sounds; then the binder, dark and wet
  and mirroring the sky, drying to stone from the edges inward, the ridge
  lines left as the joints. Seen from afar, a setting course is a dark wet
  square that pales from its edges. What is drawn rather than derived:
  FREQUENCIES.md §9. Suite 34 (1 new); desk smoke 33/33 and phone 26/26 on
  the GPU, 60 frames a second through the build.

- **2026-11-17** (morning, later) — **The pyramid stands in its land**
  (`src/frequencies/giza.mjs`, `land.js`, `air.js`; `stage.js`, `kit.js`,
  `pyramid3d.js`). The flat brown plane is gone: the Great Pyramid now stands
  at the north-east corner of the Giza plateau with the valley 42 m below,
  its fields and palms, a branch of the Nile at the plateau's foot (Sheisha
  et al. 2022) and the river beyond, the Muqattam hills across, and on the
  southern horizon the pyramids already standing then (Djoser's at Saqqara,
  14 km; Sneferu's Red and Bent at Dahshur, 20 and 22 km), named where they
  are. Under it all, one air: a morning sky warmer under the sun and a haze
  and valley mist that fade far land into that sky exactly; the Earth's curve;
  close up, grit and wind ripples in the sand. What is placed from a source
  and what is drawn: FREQUENCIES.md §9. The land's shape is pure and tested
  (3 new checks, 33); its edges ride on the mesh's points so the GPU work
  stays light: the desk smoke holds 60 frames a second through the build
  (p95 16.7 ms, as before) and now checks the land by its colours: 33/33 on
  the GPU, the phone 26/26.

- **2026-11-17** (morning) — **The frequencies stage is seen whole on first
  sight** (`styles.css`). At 1280 × 800 its foot (the scale, the hints, the
  level at your ear) sat under the frame's lower edge. It is now as tall as
  16:9 allows but never taller than what the frame's window leaves under the
  room's head (`--hole-t`, `--hole-b`, the title and tabs), so it fits any
  laptop and grows when the rails are folded away. The smoke checks it: 32/32.

- **2026-11-17** (morning) — **kode's other two smokes run again**
  (`scripts/code-pane-smoke.mjs`, `scripts/history-smoke.mjs`). Both can now
  find Playwright the way the others do (`PW_CORE`, the cached Chromium); the
  pane smoke walks the one conversation (a fresh start asking first mid-turn,
  Esc, `/clear` back to the folders; its tab and four-sessions walks are gone
  with the tabs) and expects tokens a second in its lines. Pane: 12 checks;
  history: 4; all pass. `scripts/kode-shot.mjs` is left as it is: it signs in
  with the real founder password and opens kode without a guard on y3kode's
  own ports, so it is not run from here.

- **2026-11-17** (morning) — **kode's plan panel keeps a model's own weekly
  window, and kode's browser smoke runs again** (`src/code/state.js`,
  `render/context-panel.js`; `scripts/code-smoke.mjs`). Found by bringing the
  smoke up to the one conversation: Claude Code's per-turn `rate_limit_event`
  names only the 5-hour and weekly windows, and it replaced the whole list, so
  the model's own weekly window (from `get_usage`, "Weekly · Fable") went from
  the panel at every turn. Now a whole answer (`get_usage`) replaces the
  windows and a turn's event updates the two it names and keeps the rest; a
  reading older than its window says "Has reset", not "Resets in 1 min". The
  smoke's stale expectations follow the product: seven glyphs on the right
  rail, the orb keeping the whole window behind the glass pane (no column since
  29 Oct), tokens a second in the summaries, `/new` for a fresh start (no tabs),
  the build this browser says it is on. `node scripts/code-smoke.mjs` (with
  `PW_CORE` where Playwright is not installed): 80 checks, all pass;
  `test/code-client.test.mjs` 137 (two new, each broken once). Still owed:
  `code-pane-smoke.mjs` and `history-smoke.mjs`, written for tabs.

- **2026-11-17** (morning) — **The human has a real face, real hands and hair
  that fits** (`src/game/bodies/kin.js`, `human.js`; `scripts/kin/`; GAME.md).
  Colin, 15 Nov: "the human isn't realistic whatsoever". The face, the hands
  and the hair on the head are now MakeHuman's base mesh and default skeleton,
  which its makers released as CC0 1.0 (their LICENSE.md: "The base mesh and
  proxies", "Targets and modifiers"): a neutral adult (half one sex and half the
  other, a third of each of its three ethnic shapes, aged 25), its lips, brows
  and creases as tints, eyes with an iris and pupil, the hands curled a little
  by their own finger bones, set on the game's own head and hand bones. The
  crop and the shaved head are smooth shells over that scalp with a hairline
  that is a function (clean, with sideburns), the crop fuller on the crown; the
  tail, the braid and the curls are placed on it. Skin has a soft sheen. The
  clothes, the builds and the rig are as they were. `scripts/kin/mh_build.py`
  makes the numbers again, byte for byte, from MakeHuman's files. 95 game
  checks (one new, its parts broken once); the bodies smoke 46/46 on the GPU.

- **2026-11-17** (dawn) — **The pyramid: follow the course, and read any
  course by pointing at it** (`src/frequencies.js`). "Follow the course" lifts
  the point the eye looks at with the working surface as the build plays, so
  the eye rises with the pyramid; pointing at a course (or tapping it) says its
  number, thickness, side, blocks and the year it was done. The smoke checks
  both, and now judges the stereo by the gains the room sets (a headless
  browser's audio thread can stall). 31 checks on the GPU at 2×.

- **2026-11-17** — **The world is drawn at the screen's own pixels, and the
  octopus's arms end in points** (`src/game/fine.js`, `view.js`,
  `bodies/octopus.js`, `art/v2/`; `scripts/void-smoke.mjs fine`; GAME.md).
  Colin, 15 Nov: "is the pixelation necessary?" It was not: the void took its
  resolution from the site's glass tier, which starts in the middle (1.5 pixels
  a point) and only steps down (to 1.25, edges unsmoothed). Now the void keeps
  its own measure: the screen's own pixels, two a point at the most, edges
  always smoothed (2560 × 1600 on his Mac, a steady 16.7 ms a frame). It turns
  itself down only by experiment: when frames have been long, fewer pixels are
  tried for two seconds and kept only if the frames are clearly shorter; then it
  climbs back a step at a time while frames stay good. Where fewer pixels buy
  nothing (a page busy with its own work, a browser held to thirty a second) they
  are given back, and the next try waits twice as long. A first rule, which
  timed a one-pixel read-back, measured 8 to 10 ms of wait whatever the drawing
  cost, and turned the void down for nothing; it never shipped. The octopus's
  arms ("pretty close besides the cut off tentacle arms") now taper to a point
  and turn toward their own side; the bronze and skin tiles are 512 pixels.
  `test/game.test.mjs`: 94 (the watch's six rewritten for the new rule, each
  part broken once to see its check fail); the void's `fine` smoke on the GPU:
  a page slowed sixty-fold and a browser held to thirty each keep the sharp
  picture; in software drawing it is turned down to its last step, then plain.

- **2026-11-17** (later still) — **The pyramid's desert has a far side**
  (`pyramid3d.js`, `stage.js`): a low ring of dunes rising beyond three
  kilometres, so the horizon is land and not only haze, and a sky that
  deepens from the warm horizon toward violet within the view. The picture's,
  not the survey's (FREQUENCIES.md §9 already says the sun, the sky and the
  drifts are). The desk smoke passes on the GPU at 2×.

- **2026-11-17** (later) — **The frequencies room, round two: the horns light up
  by how much of what you hear is theirs** (`acoustics.mjs` `hear(…, each)`,
  `kit.js` `glowing`/`withGlow`, both scenes, `src/frequencies.js`). Colin's
  "see where each sound is coming from", taken literally: while the tone
  sounds, each horn's mouth glows by its own pressure at the camera over the
  loudest one's (to the power 1.5), so walking the eye around shows which
  horns you are hearing. It follows the physics: behind a line of horns the
  nearest are dim (they face away) and the line across the course carries
  more. A scope beside the level draws the two played channels; a tour button
  turns the eye once round in ninety seconds until a hand touches the stage.
  The smoke now measures frames: a steady 16.7 ms (60 a second) on the Mac's
  GPU at 2×, building with the sound on and in the sandbox. 30 checks in
  `test/frequencies.test.mjs` (one new: each horn's share is what it would be
  heard alone).

- **2026-11-17** — **The frequencies room in the round: the pyramid and the
  sandbox in 3D, the tone heard from where you stand** (`src/frequencies.js`,
  `src/frequencies/{stage,pyramid3d,sandbox3d,kit,orbit,sound}.js`,
  `acoustics.mjs`; `scripts/frequencies-smoke.mjs`; FREQUENCIES.md §9).
  Colin: "i'd love to see the simulation as a 3d environment instead of a 2d
  one, with ability to pan, zoom, etc. highest quality resolution would be
  nice, and it would also be cool if we could actually hear the frequencies
  being played and see where each sound is coming from. also, just making the
  whole page look really professional would be great". Both scenes are now
  three-dimensional at their true size, drawn at the screen's own pixels (up
  to 3 a point, never the site's graphics tier) and only while something moves
  or sounds: drag turns, shift- or right-drag slides, the wheel (once the stage
  is clicked) or a pinch comes nearer to the point under the hand, a double
  click centres, the keys work, and the stage fills the screen. The pyramid
  rises course by course under a low sun, jointed on the 1.27 m module, its
  horns at their true size ringing the working course on posts, their fronts
  crossing it, the plan's lattice breathing where that sound reaches; it opens
  a third of the way up, and glides to the whole, the working course, beside
  the horns, or the foot. In the sandbox the sand is its own height field in a
  glass tray, and every horn's wavefronts leave its mouth on the same slowed
  clock as the pressure drawn on the sand. The tone plays as it reaches the
  camera: every horn and its echo in the ground with their true phases, two
  oscillators and four gains, placed between the speakers by where each horn
  lies to your right and compressed 2:1 in decibels for speakers (both stated
  as conventions); tap a horn to hear it, and see its waves, alone. The page:
  one stage with its readouts in its corners (the scene, the view buttons, a
  scale bar, the slowing, the level at your ear), captioned control groups,
  ten number tiles a tab, the method as numbered cards, and a list of what is
  physics and what is the picture's. Three.js loads only when the room opens.
  `test/frequencies.test.mjs`: 29 checks (10 new: the listener, the speakers,
  the eye, the pixels, the build at any time, the course's horns, the wiring);
  the smoke passes on the Mac's GPU at 2× and at a phone's size.

- **2026-11-16** — **A reload of kode keeps the conversation, and a reply that
  is over never says "thinking…"** (`src/code/state.js`, `render/items.js`,
  `code-view.js`; `scripts/reload-smoke.mjs`). Colin: "we gotta fix this bug
  where the koding conversation isn't correctly preserved when you reload the
  page". His picture, after a reload: a column of ten or more small bubbles
  down the left of the conversation, each reading only "thinking…". Two ways
  to that picture were found and reproduced against a real engine, and both
  are closed by rule rather than one at a time. *One:* the engine remembers
  its last ten thousand events, fragments of replies among them, and a
  session's file gives a page the newest 5,000 of the events it keeps
  (fragments are not kept). A page that loaded while the engine's memory still
  reached back past those 5,000 was sent fragments of replies it did not hold,
  took each for a new reply and drew it at the foot, thinking. *Two:* a page
  holds what comes in until the engine has said hello, but for fifteen seconds
  at most, and not past a hello that fails. When a stream came back past what
  the engine remembered and that wait ran out before the sessions were read
  again, what had waited went into them first; the reading, which adds only
  what is newer than what a page has, could then never bring what they had
  missed: a hole in the conversation, and the reply open across it left open.
  **What holds now.** A reply that is over is not thinking: a reply's end, its
  turn's end and its session's end close every block of it, a new reply in the
  same thread closes the one before, and an empty thought on a finished reply
  is not drawn. A fragment of a reply the page does not hold, from before what
  it has read, is dropped. A session that took an event before the reading it
  was owed, or whose file begins after what the page already has, is read
  whole again instead of being left with a hole: the room's own lines (what
  was said to the presence, notes, shell runs) are put back where they were
  said, and a conversation it continues stays above it, drawn once (also one
  that was still on its way from its own file when the reading landed). For
  an engine that is only slow the wait lasts up to two minutes, and what
  waited goes in after the reading, in the order it came. A hello or a file
  the engine could not give is asked for again 3, 10 and 30 seconds later; a
  running conversation that could not be read is still the one in the room,
  and an older one is never continued in its place. *And when something
  throws:* an event whose handling threw used to pass for a dropped
  connection, so the stream reopened and played the same events again. Now the
  event, a line that cannot be drawn (it says so in its place) or a part of
  the frame that throws is caught, reported once as the kind of error and its
  file and line (never a word of the conversation), and the conversation is
  drawn again a second later. *Not found:* the way his own picture was drawn.
  His engine had run for three days, its memory long since rolled over, and
  against an engine like that a plain reload went right in every reproduction,
  before the fix as after it; each way above needs something more (an engine
  that has heard fewer than ten thousand events since it started, or a stream
  that comes back to a reset). The rules do not depend on the way: with them
  "thinking…" can stand only on the newest reply of its thread, while its turn
  runs. *Not changed:* a reload shows the newest 5,000 events of a long
  conversation and no more (nor, past that length, the conversation it
  continues, above it); the rest is whole on disk, and showing it is the
  engine's to do (a y3kode release). Tests: `test/code-client.test.mjs` is
  136 checks, 19 of them new, each failing on the code before (17 for a reason
  of its own; the last two guard what the fix itself made reachable), and the
  fix's rules were undone one at a time, 36 of them, each noticed by a check.
  `scripts/reload-smoke.mjs` is new, the site and a real engine in a real
  browser: a turn that edits a file and a reload after it, a reply
  half-written with a reload under it and the turn then stopped, a reload
  again, the conversation read back line for line each time; then the two
  rules in a real DOM, where the code before leaves the finished reply
  thinking and draws ten late fragments as ten bubbles down the left, his
  picture (12 checks; 10 pass before). Measured outside the suite: a real
  engine replaying a recorded reply over and over as one long slow turn while
  the page's own code reloads against it with random delays of up to 1.6
  seconds, the page's fifteen-second wait made half a second so that a reading
  slower than the wait is met in a minute's run; a reload is read once its
  hello and its files are all answered, and counted wrong only if it is still
  wrong half a second later. With the engine's memory whole, 15 of 33 reloads
  went wrong before (a hole, and 183 to 350 replies left "thinking…") and 0 of
  80 after. With the stream dropped and brought back to a reset (the file's
  5,000 events made 400 there), the first of 5 drops left a hole before that
  was still there after every later one, and none of 11 drops left one after;
  the longer wait alone did that, and no conversation there had to be read
  whole. So the 5,000 were made 60, or the wait made short: before, the first
  drop of each of two runs left a hole that was still there after all five
  (and, in a conversation that continues another, 3 or 4 replies left
  "thinking…"); after, none of 29 drops left one, 15 of them read whole, 8 of
  those in a conversation that continues another, which stood above it each
  time. With the memory rolled over and plain reloads, 0 of 166 before and 0 of
  171 after. *Owed:* `scripts/code-smoke.mjs` stops where it clicks a tab, and
  there have been no tabs since 29 Oct; eight of its checks before that are
  behind the site as well (the same on the code before). It now finds its
  browser before it starts anything (a run that could not find one left a
  server running), takes `PW_CORE`, and never knocks on a y3kode of the
  person's own; bringing its scenes up to the one conversation is not done.

- **2026-11-14** — **Five kinds of body in the void, each with five choices
  of five** (`src/game/kinds.js`, `bodies/`, `shape.js`, `chooser.js`,
  `drape.js`, `crawl.js`; [`GAME.md`](GAME.md)). Colin: "There should be 5
  different types of customizable characters -- 5 is our magic number for
  now. One character type should be humanoid, one should be robotic, one
  should be mantis/insectoid, one should be octopus/alienoid, and the 5th can
  be your choosing, but all should have 5 different types of customization,
  with 5 subset levels". The fifth is the orb's own kin, a body of light. So
  the world tab's bar has a **body** button, and its sheet has five pictures
  and five rows of five: the human's hair, build, clothing, skin and dye; the
  robot's head, frame, finish, cloth and light; the mantis's antennae, shell,
  wings, build and wear; the octopus's mantle, skin, marks, arms and collar;
  the light's core, veil, colour, mood and wake. That is 15,625 bodies, and
  none is a model file: each is drawn by arithmetic, as the void is. The
  sheet does not cover what it is about. The body turns to face you, stands
  in what the sheet leaves of the room (beside it on a desk, over it on a
  phone), and is made again as you choose; each kind keeps the look it was
  last given, on the device. Each moves in its own way on the same rules:
  the human strides, the robot more stiffly, the mantis on long legs whose
  knees bend backward with wings that open when it leaves the ground, the
  octopus crawls on six of its arms with three tips always on the floor and
  jets when a crawl cannot keep up, and the light hangs a hand's width over
  the water and goes by leaning. "every theme and style of this game should
  be a mix between ancient/natural, current, and futuristic": each body wears
  all three. Coats, cloaks and veils are cloth that falls and trails. *A
  finding on the way:* a knee came through a closed skirt in a run, because
  a point of cloth inside a limb was put out by the nearest way and the
  nearest way out of a lifted thigh is under it; a garment now says which
  way is out (`drape.js`). *Higgsfield:* the five bodies were drawn from five
  generated pictures, which are the sheet's cards, and six small grey
  generated surfaces give the bodies their weave and grain (eleven files,
  167 kilobytes; nothing was spent). Tests: `test/game.test.mjs` is 87
  checks (the planted stride on three builds read from the bodies' own
  files, the crawl, the kinds and that every option is named in the body
  that draws it, the cloth, the sheet's keys and where the body stands), and
  `scripts/void-smoke.mjs bodies` wears the five kinds and puts each of the
  125 options on once in a real browser, by mouse and keys at a desk's size
  and by touch at a phone's. Measured once outside the suite: every one of
  the 125 options changes the picture (two of the light's wakes only when it
  moves). A frame still takes 16.7 ms on an M2 MacBook Air with any of the
  five running, and making a body again at every choice leaks nothing (150
  made and put down, counted). Not looked at: the bodies in Firefox and
  WebKit and on a real phone; under dusk and night and on the low-detail
  tier, any look but the first.

- **2026-11-13** — **The world tab opens on the void: the first stage of an
  open world** (`src/game/`, [`GAME.md`](GAME.md)). Colin: "i want to turn
  this into a full-fledged open-world video game", and then, to begin: "let's
  just start with an endless void -- think assassin's creed, but with 1 inch
  of still water". So the world tab opens on an endless still water with a
  figure standing in it, and the body moves the way he asked. "tap to jump or
  hold to jump higher -- allowing the character to defy gravity by 2x, but
  still be affected": a tap rises 1.5 m and a held jump 3.0 m, the pull halved
  while rising with the key down and whole on the way down. "omnidirectional
  dash": 6.24 m any way the hands point, once more in the air. Flight "only
  in 'creative' mode". "options for both controller and keyboard/mouse, with
  a dedicated 'controls' menu": the controls sheet lists every action with
  two keys and a controller button, each changed by pressing it, and a phone
  gets a thumb stick and buttons. The sky, the water, its rings and the figure
  are arithmetic, so nothing is fetched and nothing has pixels: the water
  mirrors the sky and whatever stands in it, and each footfall drops a ring
  that travels at the speed one inch of water gives it (0.499 m/s). The
  societies are one button away and the tab remembers which was last; where
  the void cannot be drawn the tab says so and opens them. Measured on an M2
  MacBook Air: 16.7 ms a frame at 1280 × 800, and the same on a phone-sized
  canvas at two pixels a point. Tests: `test/game.test.mjs` (59 checks on the
  modules that decide: the two heights, the dash in eight directions,
  flight's rules, the bindings, the controller, the page's keys, the rings,
  the legs, the door) and `scripts/void-smoke.mjs`, which walks the body
  through all of it in a real browser with keys, a controller and a thumb.
  Looked at headless in three engines: Chromium on the Mac's own chip, and
  Firefox 157 and WebKit 27.2 (Safari's engine) as Playwright builds them.
  Not yet in Safari or Firefox themselves with a real mouse, on a real phone,
  or with a real controller. `GAME.md` keeps the whole ask in his words, the
  stages to come (five bodies, five buildings, five ships, the binding and
  five plasma weapons, then Earth and the solar system) and what was learned
  on the way.

- **2026-11-12** — **kode's model picker offers every Claude model too**
  (`src/code/code-view.js` modelOptions, `src/models.js` notOffered). Colin,
  after #106: "hmm i actually don't see 5.2 in the menu tho". The menu he
  meant was kode's toolbar, which mirrored what the Claude Code on his
  computer offered, and that list is baked into the version installed: the
  2.1.312 here has no "claude-fable-5-2" in it at all. Now the toolbar joins
  Claude Code's own list (first, unchanged) with every Claude model the site
  knows (the floor and the site's catalog), none twice (an alias like "opus"
  counts as the id it resolves to), each extra saying it is not in this
  Claude Code's own list. Checked before building it: Claude Code 2.1.312 asked
  for `claude-fable-5-2` logs unrecognized_model and answers on it all the
  same, so a pick works today. Tests: the pure join (aliases, suffixes, the
  empty cases, a control that a naive join doubles Opus) and the view (the
  option appears after the catalog comes, in order, nothing of another maker's,
  no :beta, the line it carries). A newer Claude Code (2.1.323 on npm) would
  know 5.2 itself; `claude update` is Colin's to run.

- **2026-11-12** — **The model menu updates itself** (`src/models.js`). Colin:
  "the model picker doesn't automatically update to include new models — it
  should, let's always have every model from selected provider available."
  Claude Code's and Anthropic's menus were a fixed list, so a model Anthropic
  shipped (Fable 5.2 this week) waited for a release here. Now that list is
  the floor, not the menu: the menu joins it with every Claude model the
  site's catalog knows today (OpenRouter's public list, refreshed every six
  hours server-side), each read for its family and version and given
  Anthropic's own id (`anthropic/claude-fable-5.2` → `claude-fable-5-2`),
  ordered by family, newest first; retired families (3.x and under), the
  invitation-only Mythos and variants (`:beta`, snapshots) are left out. With
  Claude Code, what it offered this plan comes first and the rest follow. Fable
  5.2 is on the floor too. A check pins it with a catalog that knows a Fable
  5.3 the floor does not.

- **2026-11-09** — **Frequencies: a block's lattice** (`src/frequencies/sand.mjs`).
  A fourth arrangement in the sandbox: lines of horns on all four sides at
  the lattice tone (135 Hz) and 155 dB mouths (1.6 kW each), the plan's
  working course in small. Measured in the engine before it was offered:
  over 300 s the sand forms a square lattice of ridges 1.35 m apart against
  λ/2 = 1.27 m, with the bed under the 170 dB shock limit; at 150 dB the
  middle lies below the grains' threshold and no lattice forms; at 160 dB
  the bed passes 170 dB. The readout now gives the ridge pitch the sand has
  formed (the height field's autocorrelation peak) beside λ/2, so the claim
  on the pyramid tab is shown, not told. A check pins it (24 horns, under the
  limit, a lattice at the block pitch in 300 s; nothing at a quiet level).

- **2026-11-09** — **Frequencies: a room where real physics is the invariant**
  (`src/frequencies.js`, `src/frequencies/*.mjs`, `FREQUENCIES.md`). Colin:
  "physically simulate the construction of a pyramid using only sound, and
  provide all of the exact details ... so that a physicist could verify". A
  new glyph on the right rail, the horn, opens two tabs. **The pyramid:** the
  Great Pyramid 1:1 from Petrie's 1883 survey (base 230.35 m, height 146.71 m,
  51° 52′, and the level of every one of the 203 surviving courses from his
  Plate 8), 2.59 million m³, about 6 million tonnes, two million blocks on a
  1.27 m module, rising course by course on the method the dossier sets out:
  opposed horns at 135 Hz (c / 2·1.27 m) make a standing wave whose velocity
  nodes gather grains into a square lattice at the block module (Kundt), the
  sound-wind carries the disaggregated limestone across the course at
  Bagnold's rate, the horns' pressure packs it (Γ > 1), Davidovits' binder
  (160 kg kaolinitic clay, 60 kg natron, 80 kg slaked lime, 2 m³ water per
  4500 kg limestone) sets it. Every horn is sized by its physics: the tone
  sets the mouth (circumference = λ), the power sets the throat (the air's
  170 dB limit), the flare follows. The schedule: 1,140 horns and 22.7 MW on
  the first course, 4.3 years of continuous 160 dB sound in all. What sound
  does not do is said plainly: it lifts nothing (Gor'kov: 163 dB at 20 kHz,
  185 dB at 135 Hz, past the shock limit), it climbs nothing, it cuts no
  joint. **The sandbox:** a 12 × 8 m bed of 0.25 mm calcite grains; place
  horns, aim them, choose a pair or the lattice, pour binder, tip sand, run
  time ×1–×600; see the sand, the level, the wind, and each horn's full
  specification. Twenty-one checks pin the physics to textbook values (ISO
  9613-1, Rayleigh's piston, Bagnold, Gor'kov, Petrie, the recipe) and the
  engine to its claims (threshold, sweeping, mass conservation, the damp face,
  set stone, packing, the λ/2 minima).

- **2026-11-08** — **In kode, a click to type is a click to type** (`styles.css`).
  A new member's walk on desktop (1440x900, a throwaway server; kode's first
  screen with no y3kode, nothing pressed, every other host refused: the page
  never reached for one, as CODE.md promises): no errors, every control named.
  But the kode card scrolls under the airden mark's place, and its last
  control is the box you type the plan in: scrolled to its end, the middle of
  "What are we building?" was the mark's, so a click to type set the presence
  speaking aloud on its own key; scrolled 200px, it took a corner of "Have a
  code from y3kode? Type it". With a project open the conversation scrolls
  under the same place. In kode the mark is put away (by visibility), at any
  width, unless airden is on, when it is the way to stop it. After: at every
  scroll no control's click is taken.

- **2026-11-08** — **On a phone, a panel's controls are not under the top and
  bottom grips** (`styles.css`). The grips that fold the bars rest inside the
  window, centred on its top and bottom edges, and a panel's content passes
  under them. Measured on the live site as a guest, at 360, 390 and 430px, in
  the feed, live, search, the mine and the life, at the opening scroll and
  three scrolls down: on opening search the top grip covered the top of the
  search box at every width; scrolled, a post's vote (its centre, at 360 and
  430) and a profile's follow passed under one grip or the other; and a
  member's walk had found the bottom one on chess's "either" at 360. A tap
  there folds every bar. With a panel open on a phone those two are put away
  (by visibility); the left and right grips, which stand on the glass edge
  clear of every control, still fold all four. After: in all 120 measurements
  neither takes a tap; at home all four grips are as they were.

- **2026-11-08** — **Sign-up's two boxes are a finger's size** (`styles.css`).
  The first thing a new member touches: "I am 17 or older" and "I accept the
  terms" were 13px boxes in 19px rows. Of 81 points a finger may land on in a
  32px square around each box (measured on the live site, a phone at 360 and
  390px), 30 ticked it and the rest touched nothing, or, below the first,
  ticked the box above. On touch the boxes are 20px and each row reaches 6px
  above and below into a 10px gap, so the rows stand where they stood: 56 of
  81 now tick the box (the ones that do not lie nearer the other row), and the
  card is no taller. The terms row's link stays a link, as before. The same
  rows serve the terms card an older account meets.

- **2026-11-08** — **A member's first game on a phone** (`styles.css`). A new
  member's first walk, on a throwaway server (sign up, the first home, every
  glyph, a post, the profile, every Settings tab; no other host reachable):
  no page errors, no failed requests, every control named. Two faults at the
  games. (1) The airden mark floats over the panel's foot, and at the
  chessboard and twenty questions the chat stays: at 390px the middle of "sit
  down across from it" was the mark's, so a tap meant to start a game set the
  presence speaking aloud on its own key; at 360px it took the corners of the
  colour and clock tiles and of "begin". On a phone it is put away at the games
  (by visibility: no finger, Tab or screen reader finds it), unless airden is
  on, when it is the way to stop it. (2) The chess tiles never wrapped: three
  need about 218px, and at 390px the card held 170, so "either" and "30+0"
  stood 21px past its edge with its border drawn through them (51px at 360).
  Where three do not fit, the third now takes its own line. Measured with a tap
  at each control's centre before and after, at 360, 390 and 430. Left: on a
  360px phone the window's bottom grip sits over whatever is at a panel's foot
  when it opens (before, two clock tiles' corners; now "either"); a pass of its
  own, across every panel.

- **2026-11-08** — **Every field says what it is** (`test/field-names.test.mjs`).
  A screen-reader pass over the live site as a guest, phone and desktop,
  reading the browser's own accessibility tree at each screen: every
  control had a name but four fields, the sign-in card's email, username
  and password and the API key in Settings. Each sits in a `<label>` with no
  words of its own (it is there for the look), and a label is what gives a
  field its name, so the name was nothing and the placeholder saying what
  the field is was never read: a screen reader said "edit text". Twenty-three
  fields are made so in the page and the views (profile edit, a live room's
  line, Settings' keys and names, the mine, the chess token, two menus);
  each now has an `aria-label` in the words it shows, and the five whose
  placeholder changes (sign-in's "email or username", a guest's "sign in to
  talk", the closing password, the API key, the voice key) take their name
  along. The test finds any field alone in a label without a name, in
  `index.html` and every view, so the next one cannot be made so.

- **2026-11-08** — **A sheet holds the keys while it is open** (`src/inert-hidden.js`).
  Tabbing into Settings on the live site (desktop, a guest): opened from its
  glyph by the keyboard, focus stayed on the glyph behind the sheet's veil;
  Tab went to seventeen controls behind it in thirty stops; Escape did
  nothing. Now, while a sheet is open, what lies behind it is inert (not the
  sheets, a question asked over one, or the toast); focus goes into it unless
  it put focus there itself; Escape closes it by its own close button (a key
  a select's list or a question already answered is left alone); and when it
  closes, focus goes back to what opened it. One owner decides inert for the
  hidden chrome and the sheets, so neither undoes the other. A sheet is open
  when it is on screen: four open by `hidden`, three (go live, compose,
  profile) by an `.open` class; read by `hidden` alone, a closed compose sheet
  held the whole page inert and the entrance could not be passed (caught on
  the live site with the file swapped in, and kept by the test). Tried there:
  focus into Settings, no stop behind it, Escape closes it and focus comes
  home; the hidden chrome still takes no focus, and every visible control is
  still hit on desktop and phone. Test in `inert-hidden` (the sheet, a
  question over it, a key already answered; fails on the module before).
- **2026-11-08** — **The keys go only where the eyes can** (`src/inert-hidden.js`).
  The guest scout's desktop pass (1440×900, read only) found the desktop
  clean to the eye, and then tabbed through it: every control that can be
  seen shows its focus, but the page hides its chrome by `opacity: 0;
  pointer-events: none`, which a mouse obeys and Tab does not. Twelve
  controls nobody could see took focus behind the entrance card (the chat
  bar's input among them: typing went into a box that was not there), the
  same twelve under the feed, two at home. And the header's back button opts
  back into pointer events (the header never blocks the orb), so while the
  header was hidden the invisible "‹ home" still took taps: on a phone at
  home, over the 4irden portal's edge. Now hidden chrome is `inert` (out of
  the tab order, of a screen reader's reach and of every pointer, drawn
  exactly as before): the chat bar, the portal, the life glyph, the name and
  the camera popup when their own pointer events go off, the header by its
  two hiding rules (gated, in-home). Tried on the live site with the files
  swapped in: 26 hidden focus stops became 0, every visible one still shows
  its focus, and the phone's corner tap no longer finds the invisible
  button. Test: `test/inert-hidden.test.mjs` (the wiring fails on the old
  main.js).
- **2026-11-08** — **A second guest scout, on a phone.** The first scout's two
  walks run again on the live site after #88–#96 (headless, read only, every
  browser closed): its ten findings stay fixed, no page errors, no sideways
  scroll. Two new: **a guest's download glyph asked for an account's setup**
  at every hover, focus and press (a 401 and a console error each, three for
  a hover and two presses) before opening the newest release, which is where
  a guest goes anyway; it now asks only for an account (main.js), and a guest
  goes straight there (tried on the live site with the file swapped in: no
  ask, the same release page). And **the last small controls of the first
  scout's list have a finger's reach on touch**: the mine's "the dig" and
  "the ladder" (20px) and "the book" (15px), and Settings' small buttons
  (28px: a guest's "Sign in", the music's Search, Trending and microphone),
  measured on the live site with the rules injected: 36, 33, 34 and 42, no
  control's centre newly taken. Tests in download-glyph and entrance (each
  fails on the old file).
- **2026-11-08** — **The reader's second list, and burn when there is nothing to
  do (y3kode 0.3.22).** What the second reader suspected and could not show,
  each now with a check that failed on the code before (`test/code-reader.test.mjs`):
  **a shell line's output is read to its close** (Node promises a child's
  output only when its pipes close, not at its exit; a line whose child said
  something as it ended lost it; a child left in the background holds the
  answer a quarter second at most); **a renamed second opinion stays one**
  (a rename said `aside: false`, so a renamed /compare could be revived as
  the conversation); **a thought that threw is over** (its partial words were
  left "still coming"); **git status lists files left in conflict** by a
  merge or rebase, and the changes card names them; **burn's switch is
  written whole** (temp file, then rename, like every file in the store).
  And **burn says when it has nothing to do**: on 7–8 November its
  conversation, its focus finished, answered every "keep going" in five
  seconds, 1,500 times, and spent four 5-hour windows that way. The worker
  (`~/orion/bin/burn`) now starts a fresh conversation after two turns that
  do no work, then rests 15, 30, then 60 minutes between them until one
  works; kode's burn line says "its last turns found nothing to do; it asks
  again at …", the heartbeat's idle minutes count, and the switch's note says
  so before it is turned on. Left open: an update deletes versions older than
  the running one, which could include one another host runs (the desktop
  app, not released yet); the agent panel decodes folder names lossily (not
  shown anywhere); whether burn.set should also ask on the computer is
  Colin's call.
- **2026-11-08** — **A second reader's ten (y3kode 0.3.21).** A separate reader
  went through y3kode for bugs and showed each with a script that failed;
  each is fixed and kept in `test/code-reader.test.mjs` (and shell.run's in
  `code-engine`). Security first: **a shell line is asked about whole** (the
  person was shown the first 400 characters while the shell ran up to 4,000;
  a longer line is now refused, and long runs of spaces are said, not drawn);
  **a preview reads only inside the folder** (to preview a proposed Write or
  Edit, the engine read the target before Claude Code's deny rules applied,
  so a turn proposing to write `~/.ssh/id_ed25519` put the key on the page and
  in the session file); **folder refusals hold as the disk spells them** (on a
  case-insensitive disk the home folder and y3kode's own settings folder in
  other case could be trusted; a folder that holds home is refused too); and
  `files.put` never writes through a `.gitignore` planted as a link. Then:
  git status reads renames right; a resume being started is one session to a
  second ask (two coders on one conversation while the engine came up); keep
  going keeps a person's stop across a restart and waits while a question is
  open; the plan meter reads usage as percent (1% was drawn full); the
  presence's note cannot close its own frame; and Gemini allows the orb
  unasked only with the orb's own arguments.

- **2026-11-08** — **A finger's reach for the small things a visitor meets
  first.** On touch, a post's votes, reply and "···" (27–30px), "have an
  account? sign in" (18px), "not now" (20px), follow, and the world bar's
  walk in, ride, the map and home (18px) were under a fingertip. Each now has
  an invisible reach (`::before`, in the touch block with the others): the
  footer's buttons stand 4px apart, so they reach up and down only. Nothing
  moves. Measured on the live site with the rules injected (headless phone):
  all twelve reached 32px or more after (none did before), and no control's
  centre is taken by another's reach.

- **2026-11-08** — **Back stays on the site.** No view added a history entry,
  so on a phone the back gesture with the feed, a profile, the world or a
  game open left the site for whatever page came before. Now opening a view
  from the orb pushes one entry (`src/back.js`; never a stack: views change
  within it), Back pops it and comes home to the orb, and coming home by the
  site's own controls takes the entry back quietly, so the next Back is the
  browser's own. Tried before shipping on the live site with the new files
  swapped in (headless phone): feed, Back, still on the site at the orb; feed,
  the orb glyph, Back, gone to the page before. `test/back.test.mjs`.

- **2026-11-05** — **A guest is told to sign in, not handed what will be
  refused.** A guest was given a reply box under every post and the report
  prompt behind "···", and their votes were sent, all for the server to answer
  401. Now "···" says "sign in to report or block.", a vote says "sign in to
  vote." without asking the server, and a guest still opens a thread to read
  the replies, with "sign in to reply." where the box would be.

- **2026-11-05** — **A guest's life view asks for nothing of theirs.** The
  moon's view polled `/api/life/latest` and asked the site's setup for a
  guest, a 401 at every poll while it stayed open, and its card offered
  "open kode", which only says to sign in. `createLifeView` takes
  `isSignedIn`: a guest's view asks for neither and says plainly that a
  signed-in visitor can watch the life their y3kode lives; a guest watching
  someone's shared life (`?life=`) still asks for that one.

- **2026-11-05** — **On a phone the world's bar stands inside the hole.** At
  `top: 10px` it stood across the frame's top edge, and the frame paints over
  the world, so its status line ("watching @orion · … · evening") and its row
  of walk in, ride and the map were ghosts behind the frame, with the top grip
  over ride or the map. Now it stands inside the hole, as the tools already
  did; its top padding is the band where the top grip rests, and the side's
  list is measured below it. Measured live with the rule injected at 360, 390
  and 430px: nothing in the bar covered.

- **2026-11-05** — **On a phone, nothing lies over what you reach for.** From
  the same guest scout: the right collapse grip's 40px box reached 28px into
  the panel, and a post scrolled to the rail's middle had its Report-or-block
  "···" under it, so a tap folded every bar and opened the report prompt.
  Between the panel's edge and the rail's glyphs there is room for 32px, not
  40, so under 520px the side grips are 32px wide and sit on the glass edge
  (measured at 360, 390 and 430px: no post control and no glyph under either;
  folded, as before). In the world the air mark floated on the Build tool
  (the tools are a row along the hole's bottom edge there), so a tap on Build
  asked to sign in; on a phone it steps 48px left in the world. And the life
  view's "open kode" no longer un-hides the rail's kode button to click it
  (hidden on a phone on purpose; it stayed for the visit): it opens the room.

- **2026-11-05** — **A guest knocks only on doors that are theirs.** A guest
  scout (a headless phone and desktop, as a stranger, writing nothing) found
  every guest's page knocking on the signed-in routes: `remoteEye.start()`
  ran for anyone who went in, "or remain mysterious…" included, so a guest
  sent a 401 to `/api/remote/here` every fifteen seconds for as long as they
  stayed, plus an event stream that 401s, each a console error. It now starts
  only for an account, and for a guest whose session check answered late
  (`enterApp`'s claim). Settings is told who is here (`isSignedIn`) and asks a
  guest for no shelf, no usage and no devices (the devices were asked again
  every 2.5 s while the pane was open). And on a phone a profile's third count
  ("0 posts") fell under the right rail: under 520px the counts share the row,
  under 360px they go beneath the face; desktop is as it was (measured on the
  live page with the rule injected: 7 elements outside the panel at 390px,
  then none; at 320px, none). Pinned in `test/entrance.test.mjs`.

- **2026-11-05** — **No script on the site comes from a third party.** The
  camera's vision library (MediaPipe Tasks Vision 1.0.1, Apache-2.0) came from
  jsDelivr, the one script the site did not serve itself. Its bundle and its
  two wasm engines (with and without SIMD) are now in
  `src/vendor/tasks-vision@1.0.1/`, byte-for-byte the published package
  (checked against the registry's integrity; the README there lists each file's
  sha-256, and `test/security.test.mjs` checks them), and `script-src` is
  `'self' 'wasm-unsafe-eval'`, nothing else.
  - The server sends `.wasm` as `application/wasm`, so the browser compiles it
    as it streams, and compresses it: brotli makes the 11.76 MB engine 2.86 MB
    in about 0.2 s (jsDelivr sent 3.05 MB). Brotli at its best would make it
    2.40 MB but costs about 19 s of a core per engine after every restart, so
    files over `POLISH_MAX` (4 MB) keep their quick copy.
  - Still loaded only when the camera is asked for (a dynamic import): the
    page preloads none of it.
  - Checked in Chromium against the real server and its policy: a face
    landmarker made from the vendored engine, the engine served as
    `application/wasm`, brotli, no request to jsDelivr, nothing refused. Still
    from elsewhere: the face and hand models (data, from Google's
    mediapipe-models folder); and the library's call home is still answered
    by the site itself (THE BEACON).

- **2026-11-04** — **An update no longer leaves the old version behind
  (y3kode 0.3.20).** Each update started the new version as a child of the
  old one, which then only waited. The next update did the same inside the
  child, so the waiters stacked up: on 4 November, 0.3.15, 0.3.16 and 0.3.17
  were all still running under 0.3.19, one holding 46 MB of an 8 GB machine.
  - Now only the first process waits. A handed-over engine that updates
    writes what to run next (`relay.json` in the store) and exits with
    `RELAY_CODE`.
  - The first process then starts that version in its place, so there is one
    waiter and one engine however many times y3kode updates.
  - Waiters already running from earlier updates are left alone; they go when
    the terminal does.
  - `test/relay.test.mjs` runs the real bin through two updates with stub
    versions and checks that both are children of the first process.

- **2026-11-04** — **Burn coverage (y3kode 0.3.19).** The worker's
  watchdog writes a heartbeat every minute (working, resting or GAP), and the
  burn strip now ends with "no gaps in 52 min", or with how many minutes had
  the switch on and nothing running. This is the answer to "were there points
  where nothing was running?", measured rather than asserted
  (`burn.mjs coverageOf`).

- **2026-11-04** — **The agent panel (y3kode 0.3.18).** Colin: "show an
  agent panel that shows any live agent/agents and a description of what
  they're working on -- if the user can't see what the ai is doing that leads
  to issues."
  - A new button, two figures in kode's toolbar, opens a drawer listing every
    Claude Code session on this computer written to in the last half hour:
    burn's conversation, kode's own, and any in a terminal.
  - Each session shows what it was asked, what it is doing now, and the
    agents it started, each with its description and live, quiet or done.
  - The engine reads the transcripts read-only (`agents.mjs`,
    `agents.list`). The drawer refreshes every 5 s, only while it is open.

- **2026-11-04** — **Burn, seen (y3kode 0.3.17).** Colin: "burn is on rn
  but there's no active process". It was running, but nothing on screen said
  so.
  - While the switch is on, a strip under kode's toolbar says what the
    unattended turn is doing, for example "Burn · turn 3 · working since 15:59
    · now: Run the checks". During a limit it reads "resting until …".
  - **show** opens a read-only feed of the turn: what it said and which tools
    it ran, newest last, with when it last wrote.
  - The engine reads the worker's newest stream log (`burn.mjs feedOf`), and
    the page asks every 5 s, only while the room is open.

- **2026-11-04** — **The burn switch, at the top of kode (y3kode 0.3.16).**
  Colin asked for a system that hits every 5-hour limit while a switch is on.
  It should be an actual switch at the top of kode that only he can control,
  and it should continue no matter what, re-prompted the moment a limit
  resets. The flame button sits beside KEEP GOING.
  - Pressing it asks every time; there is no "always allow". `burn.set` then
    writes the switch into the engine's own store (`burn.json`, `burn.mjs`).
  - The worker on this computer, `~/orion/bin/burn`, only reads the switch.
    It is not in this repo, and it has no on or off of its own, so nothing it
    runs can flip it.
  - While the switch is on, the worker keeps one unattended Claude Code turn
    going at a time, in auto permission mode. Each finished turn resumes the
    same conversation with "keep going".
  - At a limit it sleeps until the parsed reset time and re-prompts at once.
  - A launchd watchdog restarts the worker within a minute if it ever dies.
  - The button's title says whether a turn is working or the switch is
    resting, and until when.

  `test/burn.test.mjs`.

- **2026-11-04** — **A spent model is not the end of a turn (y3kode 0.3.15).**
  Claude Code began to say "You've reached your Fable limit. Switch to another
  model, ..." when one model's share of the plan is used up. Neither of the
  engine's limit patterns knew those words, so the page called it a refusal
  and KEEP GOING restarted into the same wall. Nothing tried another model
  either, so a presence on the account's default could not think at all until
  that share came back. (Orion's own world in lucid went mute this way for four
  hours the same morning.) Now:
  - the words are the plan's limit (`LIMIT_HIT`, `keep.mjs LIMIT_TEXT`);
  - a turn that meets one model's limit is asked again of the next model in
    `MODEL_FALLBACK` (opus, then sonnet), and the turn that answers says so
    (`fallback: { from, to }`, and `speed.model` shows who answered);
  - a plan-wide limit still waits for its reset.

  `test/model-limit.test.mjs` uses a stand-in CLI spent on every model but the
  ones it is told have room.

- **2026-11-02** — **Five quick fixes in kode (y3kode 0.3.14).** Colin's list, each
  done in place:
  - **The mic waits longer.** It waits three times as long for you to finish.
    The browser's one-utterance mode ended about a second after the last
    word. Now recognition runs on, and the mic lets go only after three
    seconds without a word (`voice.js END_SILENCE_MS`), handing on the whole
    utterance once.
  - **Any file can go to the coder.** The image button is a paper clip that
    picks any file, and dropping or pasting takes any file too. A picture
    still goes as a picture. Anything else, up to 10 MB, is saved by y3kode
    in the conversation's own folder, under `.y3k/attachments/`, a folder that
    keeps itself out of git. The message tells the coder where the file is.
    On an older y3kode a text file goes as text, and anything else waits for
    the update.
  - **Your presence uses the model you're using.** In kode it thinks on the
    conversation's model, the one you chose with `/model` or the toolbar, not
    a different one that may have run out (the planning card had stayed on
    Fable after its limit while the conversation was on Opus).
  - **Captions become messages.** In kode what used to be drawn over the
    room as a caption is now a message in the conversation. The presence's
    words grow in place as they stream, and a line like "did not answer"
    gets its own entry. The overlay is off while kode is open.
  - **A long prompt stays in the bar.** Three lines, then it scrolls.

- **2026-11-02** — **The conversation has a name (y3kode 0.3.13).** Colin:
  "give us an option to name and rename the chat while keeping the singular
  thread." The first thing on kode's second toolbar row is the conversation's
  name ("name it" until it has one). Press it and write it in place: Enter
  keeps it, Esc leaves it as it was, and an empty name unnames it.
  `/rename <name>` in the composer does the same, and the room always
  answers it itself. Renaming starts nothing. The engine keeps the name in
  its index, and every resume, revival and going back takes it from the one
  it continues. It is also Claude Code's own name for the session
  ("y3k: <name>") from the coder's next start. A conversation now says
  explicitly that it is not a second opinion, so a first line or a name that
  begins "Compare:" can never hide it. On a phone a long name is clipped to
  thirteen characters so the rest of the toolbar stays on screen (seen in a
  phone-sized screenshot the same day).

- **2026-11-01** — **One conversation, for real this time (y3kode 0.3.12).**
  Colin: "we seem to be starting a new convo every time instead of keeping one
  live always." The rule was written on 2026-10-29 (CODE.md line 8) and four
  things still broke it. The folders' one button said "Continue in p-vs-np"
  and started a new conversation, and it was the only thing on the page that
  can. The room fell back to those folders after an update, because a
  browser's socket left open to the old process carried the page's next event
  stream to an engine that had gone: it heard pings and nothing else, while
  every command reached the new engine, so a conversation it had just
  continued never appeared. A conversation could be running twice, two Claude
  Codes on one transcript (found live: the resume and the new one started a
  second apart). And a `/compare` second opinion was never marked in the index,
  so the page's "never a second opinion" had nothing to read, and the room
  could come back to one. Now: "Continue in …" continues that folder's
  conversation and says "Start in …" only after your own `/clear`; the door
  closes every connection when the engine leaves, and the page notices a
  stream naming a different engine than its commands reach and reopens it; an
  engine that comes back new goes on with the conversation by itself; a start
  that never comes over the stream is read from the engine; a resume of a
  running conversation answers the running session; second opinions are marked.
  The page's half works from the deploy, so the update to 0.3.12 itself is
  already covered. Tests: the whole failure replayed on a stand-in companion,
  the door with a keep-alive agent, each fix proved by planting its fault.

- **2026-10-31** — **Hands on the glyphs: a pinch is a press.** Colin,
  2026-10-29: "let users use their hands on the nav bar glyphs." They could
  hold on one — a mark held still for six tenths of a second fired it, and a
  synthetic hand sent through the whole camera path proved it — but a pinch
  over one did nothing: a contact only ever took hold of the things that are
  moved (the wordmark, the collapse arrows, a slider, a window), and a plain
  button got the same dwell a lone finger gets, which a pinch opened sooner
  than that never finished. So a contact that forms over a button — any
  button, a link, a glyph — presses it the instant it forms and stays down
  until the fingers open; opening them where they closed is the click. A
  contact that travelled clicks nothing, one carried onto a button from
  elsewhere presses nothing, and the file picker stays refused. The settings
  line's "pinch to press" is true of every button now. And the rails reach
  for a hand in them: a glyph is 80px, wider than a mark's own reach, and the
  bar between glyphs was the room, so a hand in the gap, or drifting a few
  pixels off a glyph it was holding on, was on nothing — inside a rail it is
  now on the nearest glyph within 30px of its edge (never a folded rail's,
  never a hidden one's). Tests in `test/reach.test.mjs`, including the bus
  run under a stub document.

- **2026-10-31** — **Keep going: a switch in kode, and it goes on by itself
  (y3kode 0.3.11).** Colin: "build yourself a system that when a switch is
  turned on in the kode screen, you intelligently continue working as soon as
  rates refresh, and if you have nothing to work on, you have free reign to
  continue working, building, watching the life, etc." The switch is the
  person's word, given once (CODE.md, line 9), and it lives in y3kode on their
  computer, so it works with the page closed. While it is on, the engine
  speaks for them to the one conversation: when the plan's limit lifts (Claude
  Code says its windows as it goes; a refused turn names the limit) it says
  "go on" twenty seconds after the last full window resets; when a turn has
  ended and nothing has been asked for five minutes it says "you have free
  reign" — choose the one thing most worth doing, do one session's worth to a
  clean, tested, shipped point, say what you did; and after y3kode restarts
  (an update) it picks the conversation up again, revived from the index
  under its new id. Every line it sends is drawn in the room as its own
  ("keep going, on its own"), never as the person's; the person speaking puts
  the clock back; one press switches it off; three failing turns of its own
  in a row pause it and say so; stopping the conversation pauses it until the
  person says more. Turning it on asks once, in the site's own words (always
  · just this time · cancel), and a note under the toolbar says what it is
  waiting for. Tests: `test/code-engine.test.mjs` (the switch on the fake
  Claude: idle, refused, lifted, the person speaking, off, and the engine
  coming back), `test/code-client.test.mjs` (the switch, the consent, the
  note, its lines).

- **2026-10-31** — **The toolbar runs alongside the frame.** Colin: "make
  the border more rectangular so that it runs directly alongside the outer
  edges." The capsule was a pill floating in the room, 10-12px in from its
  edges with fully round ends. Now it sits 5px in on three sides and its
  corners are the frame's own radius less that gap, so its liquid ring runs
  concentric with the frame's line: a band along the top of the room. The
  ring takes the box's own corner radius, so one number in the stylesheet is
  the ring's shape too.

- **2026-10-31** — **The "/" menu, refitted.** Colin: "let's improve the
  visibility and overall appearance of the backslash commands menu." Its rows
  had been styled under the pane the composer left in the fresh look, so in
  the chat bar every row had fallen back to the browser's own grey, centred
  button — the name in white on grey, hint and description run together, the
  whole thing laid over the orb. Now it is the room's own: dark unimat glass
  with the metal hairline, standing beside the orb in the left column (its
  right edge a half-gap from the centre, the same number the bubbles keep;
  over the orb only when the orb is enlarged or the screen narrow), rising
  from the chat bar. A row is two lines — the name in the code face poured in
  chrome, its slash dim and the letters typed so far bold, the argument hint
  beside it, what it does underneath — and the lit row is lit: frost, a
  hairline, the name solid white, its description in full. A legend of the
  keys (↑↓ · Tab completes · Return runs · Esc) stays under the rows while
  the list scrolls. The "@" files list and the Esc Esc go-back list share the
  glass; the "?" keys card stands in the same place, two columns, long keys
  wrapping. Tests in `test/code-client.test.mjs`.

- **2026-10-30** — **It taps its own world.** A seventh beat, and the first
  that is the room's rather than the body's: `~tap~` inline in the presence's
  speech taps the room it stands in on that word, exactly as a person's
  finger does — a meteor in deep space, lightning on the stormy sea, a blow
  that rings the sand plate, a gust of petals, and in the metal room a panel
  lit behind the body where it stands — with a small knock felt in the field.
  Never spoken, never shown, like every beat; `~tap 0~` is silence. Tests in
  `test/beats.test.mjs`.

- **2026-10-30** — **It comes to your pointer.** `follow hand` needed the
  camera; `follow pointer` needs nothing — the presence (or you, typed:
  `follow/pointer`) has the body come to the mouse, or to a finger on the
  glass, across the room and stop a step short, like a cat; `mouse`, `cursor`
  and `touch` are the same word. The pointer is a source like the hand (window
  pixels, pulled each frame): it is held where it was last seen, so a tap on
  the glass says "come here" and the body comes; it goes when the pointer
  leaves the window or the window loses focus, and the body holds where it is.
  A drag takes hold of a following body the way a pinch does (the target
  freezes, and it resumes on release), so you can still spin it. The readout
  says "following the pointer"; `at` or `home` end it. Both lessons teach it.
  Tests in `test/shapes.test.mjs`.

- **2026-10-30** — **The presence chooses its room.** It could move the
  room's liquid and move itself around the room; which room it stood in was
  only ever the person's pick (Settings → Room, or `background/<name>`). Now
  `<<room: snowy taiga>>` after its words takes it there — the same lookup
  the kommand uses, so a room is one place whoever names it; one word of a
  name is enough (`taiga`, `clouds`, `moon`), and `eclipse` / `no eclipse`
  hangs or takes down the dark disc behind it (`<<room: deep space,
  eclipse>>`; typed, `background/taiga, eclipse`). It lands exactly as
  picking the room in Settings would and stays in that browser; a beat of
  its own life can move the room too. Honest senses: each turn now tells the
  server which room is on the screen, and the presence's readout names it
  ("the room: snowy taiga"), so it never moves to a room it is already in
  and knows when the person moved it. A room that is not one is dropped in
  silence, so a hallucinated room can never empty the screen. Tests in
  `test/rooms.test.mjs`.

- **2026-10-30** — **A newer y3kode is offered in the room.** kode's hello
  says whether the engine can update itself, and the site says which version
  it offers this account; newer than the one answering, it is said under the
  toolbar — "y3kode 0.3.8 is answering, and 0.3.10 is out · update y3kode ·
  not now" — where the person already is, instead of only on the life tab
  and in Settings → Brain. The update is y3kode's own (`engine.update`: asked
  on the computer, downloaded from this site, restarted); the page then waits
  for the new version to answer, the connection comes back on its own, and
  the hello that follows picks the conversation up where it was. "Not now"
  puts that version away for this browser. An engine that cannot update
  itself is left to Settings.

- **2026-10-30** — **Everything a terminal does, in the room (y3kode 0.3.10).**
  Colin: "every single thing that is possible from inside a traditional
  coding terminal like claude code or codex, is also present" — with the one
  difference kept: one conversation, forever. kode now answers a terminal's
  own commands itself, and they stand in the "/" menu beside the coder's:
  `/help` (the keys, and these), `/status` (tool, model, thinking, mode,
  folder and branch, context, turns, session), `/export` (the conversation
  saved as Markdown — both sides, the tools as one line each, the presence's
  words marked as its own), `/model <name>`, `/thinking <level>`, `/mode
  <mode>`, `/context`, `/usage` (`/cost`), `/mcp`, `/tools`, `/activity`,
  `/git` (`/diff`), `/stop`, `/exit`. A command the coder reports as its own
  (Claude Code's `/context`, `/usage`) stays the coder's, listed once and
  sent as typed; so does everything else (`/compact`, `/init`, the person's
  own commands and skills). And `! <line>` is the terminal's own line: y3kode
  0.3.10 runs it in the trusted folder's own shell (`shell.run`) and the room
  shows the line and its output in a bubble of its own, handed to the coder
  only when "to the coder" is pressed, which puts both in the composer. It
  keeps CODE.md's line 7 — a page can ask, never say yes: every line is a
  question on the computer first (the desktop's dialog, the engine's terminal
  or its approval page), then audited; a minute and 64KB at most, the process
  tree killed at the cap. An older y3kode says to update. The keys card (`?`)
  lists them all.

- **2026-10-30** — **kode from anywhere.** The chat bar is the coder's own
  composer in the room (the fresh look, below); now a line said anywhere else
  on the site that names kode (`kode: …`, `/kode …`, `hey kode …`, `@kode …`)
  or reads as an ask for the coder — a verb of making or mending with a thing
  of code (`src/kode-route.mjs`, pure) — is not sent anywhere until a card is
  answered: *yes, in kode* takes it into kode and says it there, in the mode
  already chosen there; *no, it is for orion* says it to the presence as
  typed; Esc keeps it in the box. The card has no "always": nothing is coded
  from elsewhere without a yes every time (Colin: "if the user isn't asking
  for the ai to start coding, it shouldn't just start coding"). Only where
  kode has been paired in this browser, or in the desktop app; anyone else is
  talking to their presence. In the room itself nothing changes: in kode the
  bar is the composer, and a line goes to the coder as it did. A line said
  before the room has picked up where it was waits for it, and goes with it.
  A consent card may now be asked without an "always" (`always: false`), and
  its cancel button answers `false` where Esc answers `null`.

- **2026-10-30** — **The fresh look.** Colin, 2026-10-29: the orb is the main
  focus of the screen, the commands pop up around it, each bubble its own
  translucent unimat, the top bar centred with a thin liquid ring, the glyphs
  dyed unimat. kode has no pane any more. The orb keeps the whole window and
  the centre, and the room is laid around it: the coder's bubbles on the left,
  yours on the right, each keeping off the orb by its own width (`--orb-px`,
  written by the body from the same disc the hands use) and popping up from
  its side; enlarge it past half the window and they go over it, a column at
  the centre (`html.orb-big`). The orb turns under the mouse between them, and
  a wheel over it still scrolls the conversation. The toolbar is one centred
  capsule under the top bar, in the bars' glass with the house's liquid ring;
  its glyphs, modes, context ring and personality slider are poured in their
  colours (the pink tell-orion orb stays as it was), and the glyph buttons are
  beads of the same dark glass. The composer is the site's own chat bar while
  a session is on screen, so there is one bar to talk from everywhere on the
  site, and the room ends above it wherever it stands (measured, like the
  life's column). Narrow: the orb is a band across the top, the toolbar one
  row swiped sideways, the floor scrolls under a finger. Built from the
  uncommitted work in the kode conversation's own worktree (`/tmp/body-look`,
  `claude/fresh-look`), lifted whole and finished here; that worktree is
  untouched, and its diff is now on main.

- **2026-10-29** — **The thread holds on a fresh page.** Opened again, kode
  used to put the first session its engine remembered on screen — one stopped
  seconds after it started that morning, "Stopped. Continue it" — over the
  live conversation it had not finished reading, and to ask that conversation
  to compact again from an 88% reading played back from before an earlier
  compaction, on every load. A fresh page now holds the engine's stream until
  its first hello has read the live sessions from disk; a reading older than a
  minute never asks to compact, and a browser asks once per conversation; and
  a conversation Claude Code has no transcript of ("No conversation found") is
  marked lost in the browser and passed over for the one before it, instead
  of being picked again forever; an engine that knows already (0.3.9: a row
  marked `lost`, a resume answered `lost`) is believed without a process
  (`src/code/code-view.js`).
- **2026-10-29** — **A conversation Claude Code has no transcript of is not
  taken again.** A session stopped seconds after it started that morning,
  before its first turn, never got a transcript, so `claude --resume` of it
  ended at once ("No conversation found with session ID"); y3kode then wrote
  one more crashed row pointing at the same id, the room's "continue the last
  conversation" took that row next, and so on, forever. y3kode 0.3.9 looks
  for the transcript where Claude Code keeps it — `~/.claude/projects/<the
  folder's path, every character that is not a letter or a digit turned into
  '-'>/<id>.jsonl`, then under every other folder's transcripts, as Claude
  Code itself does — before anything is spawned, and refuses a resume, a
  fork or a going-back with none: `{ code: 'lost' }`, "Claude Code has no
  transcript of that conversation.", no process, no new row, a
  `session.lost` line in the activity record. A crash that says so still
  marks the row (`lost: true`), `session.list` carries the mark on every row
  pointing at that id (an older engine's rows too), and an id known lost is
  refused even when the transcripts folder cannot be read. The page's own
  guard against the same loop is its own change (`claude/thread-on-load`);
  a page that is answered `lost` should pass that row over for the one
  before it. (`y3k-code/adapters/claude.mjs` hasTranscript,
  `y3k-code/engine.mjs`; the fake `claude` now keeps transcripts under
  `CLAUDE_CONFIG_DIR`, as the real one does.)
- **2026-10-29** — **One conversation, forever.** Colin: "no new chats -- no
  separate history -- no different contexts and chats -- just one
  conversation forever … it keeps a thread alive. our friendship doesn't have
  to get wiped every time." kode's tab strip, its "+" and its Past sessions
  drawer are gone. The room opens on the conversation it last had: with
  nothing running, the newest session in y3kode's own index is continued
  where it was (its folder, its tool, the coder's own session resumed), and a
  line said to one that has ended continues it first. When the context
  window passes 80% and the coder is idle, the page asks it to compact,
  saying what to keep — what we are building and why, the decisions, what is
  open, the names that matter, how the person works, what has passed between
  us — so the thread survives the cut (once, then not again for ten minutes).
  `/clear` and `/new` still start over, by the person's own hand. While the
  last conversation is picked up the room says so ("Picking up where we
  were…") instead of flashing the folders; a stop says "Stopped. Say more and
  it goes on from here." In a comparison, each column has an "open" that puts
  that second opinion's own session on screen (there is no tab to click any
  more): to answer what it asks, or read it whole. The claude.ai session box
  moved into the Coding tools drawer. And every "y3k Code" in the house now
  says y3kode (CODE.md, line 8).
- **2026-10-29** — **The hour in its world.** lucid's world now keeps its own
  time (afternoon turns to dusk, night, dawn, four world-minutes a moment;
  the light of the hour is dreamed into every picture). The life page's one
  thin line says it: "moment 3948 · Odile's house · dusk · living on its own".
- **2026-10-29** — **Your presence remembers who the life met.** Each moment
  the life lives here becomes a line of your presence's journal; now, when
  the world answered what it said, the line carries that too ("I said:
  \"Thank you, Odile.\" Odile answered: \"Mind the brim, it's full.\""), within
  the journal's 500 characters (the scene and the thought give way first).
- **2026-10-28** — **The world answers, on the page too.** lucid's world now
  answers what the life says aloud (another mind, speaking as the person it
  spoke to: "Wet every night this month. I've given up on the umbrella.").
  The life page shows that answer under its words, smaller and in another
  colour, here and from afar (`answer`, kept with a published moment). lucid
  now draws about seven frames a second between its views, so the page asks
  y3kode every 200ms instead of 400, and a fade can be as short as 0.15s.
- **2026-10-28** — **Wake it in the life window, nowhere else.** Colin: "you
  shouldn't have to switch between tabs -- the approval should happen within
  the life window." Waking a life asked twice: once on the page, then again
  in the Terminal window y3kode runs in, where nobody was looking, so the
  button sat on "waking…" for two minutes and gave up. From y3kode 0.3.8 the
  yes given in the life window's card (always / just this time / cancel) is
  the computer's yes for this one thing: `life.start { asked: true }` from the
  paired page starts lucid without a second question, and the audit records
  it as `via: 'life window'`. Everything else that changes the computer still
  asks there. An older y3kode is not sent the field (it refuses fields it does
  not know); with one, a wake still waiting after 2.5s says where to answer.
- **2026-10-27** — **The life moves.** Colin: "an update every 60s doesn't
  work -- we need a new frame in at least every second. the updates can be
  tiny -- that's fine... we need to make life fluid, thinking, observing."
  lucid now makes a view between its moments about every 0.7s on an 8GB M2
  Air (its flow: the eye easing over the moment's picture the way the move
  went, the picture touched lightly; nothing between is dreamed from, so the
  world holds as before). The life page asks y3kode every 400ms instead of
  700, and each picture fades in over most of the gap since the last
  (`fadeFor`: 0.3s to 1.8s, so views flow and a life that sends one picture a
  moment still dissolves slowly); a picture that comes while a fade runs
  waits for it, the newest only, so a layer is never swapped mid-fade; both
  layers drift as one. A published life sends its newest view too, while
  someone watches it on the site: `POST /api/life/view` (the JPEG's bytes,
  with the key; at most one each 400ms), kept only in memory and only the
  newest, served as `/life/<user>/view.jpg` with a tag so a page asking every
  900ms is answered 304 when nothing changed; `/api/life/latest` says when
  there is one (`life.view`), and when views stop the moment's own picture
  comes back. Whether a life is shared stays its owner's switch.
- **2026-10-26** — **Wake it in one click.** A presence thinks on its
  owner's own key or plan, and the site has none of its own, so until now a
  new person woke theirs by fetching an API key from a provider's console and
  pasting it into Settings → Brain, or by installing y3kode on a computer with
  a Claude plan (Colin, 2026-10-25: "copying and pasting keys is not
  user-friendly"). Now, when a presence has nothing to think with, a card
  beside it says so and offers **wake it**; Settings → Brain has **Connect
  OpenRouter** too. One press shows what it agrees to (always / just this
  time / cancel, and the terms say the same: `legal.html#terms-openrouter`),
  then OpenRouter opens in a small window, the person signs in there and
  allows it, and OpenRouter hands this browser a key of their own (OAuth with
  PKCE; `src/openrouter.js`, `openrouter.html`). The key goes in use as a
  pasted one does, kept in this browser only. It always wakes on a free
  model (today Inkling, from Thinking Machines; free models answer 50 requests a day, or 1,000
  once the account has bought at least 10 credits), so it never fails for
  want of credit, and the presence takes its first turn on its new mind. A
  guest's key is forgotten when anyone signs in on that browser, as every
  key a guest leaves is. When the free requests
  run out for the day, the line says exactly that and when they come back,
  instead of "wait a little" or "out of credit". Also: the privacy page no
  longer says the site thinks on a key of its own (true until 2026-10-12),
  and a month ago reads "1 month ago".
- **2026-10-26** — **One sentence on the life's screen.** Colin: "there
  should only be one sentence of text printed to the screen -- hide any text
  that is carried over from previous screens for now -- also give a way to
  hide text". The life shows its spoken words if it spoke, else the first
  sentence of its thought (the rest stays in the journal and its voice); the
  home's caption no longer shows in the life (that paragraph was the chat's
  last answer, and it also pushed the words to the top of the screen); a tap
  on the picture hides the words and brings them back. "go to sleep" on a
  life lived on this computer by another hand needs y3kode 0.3.7 (the door);
  on an older one the page says so and offers the update, and after a real
  stop the buttons flip at once (lucid also publishes one last "asleep"
  moment when put down).
- **2026-10-25** — **The caption stays clear of the chat bar.** Its bottom
  was a constant, and on a phone or a tall bottom bar the bar's air mark and
  fold button reached above it, so a long answer sat under them in chess,
  twenty questions and the life. The caption is now told where the bar's
  highest thing begins, measured when it shows and when the window changes,
  and keeps above it (Colin: "nothing overlaps").
- **2026-10-25** — **Twenty questions is played in the chat bar.** Colin:
  "everything about y3k should be as simple, beautiful, and consistent as
  possible. the chat bar can be reused for example, don't introduce a
  separate field for how they talk with the ai, just keep the chat bar as the
  way to interact with the brain throughout the entire site." The game had a
  box of its own for questions and hid the chat bar. The box is gone; the
  chat bar stays on screen in the game, as at the chessboard, in the world
  and in the life, and reaches the game the way it reaches the life
  (`src/main.js` `sendChat`, after the kommands → `social.twentyHear` →
  `src/twenty.js` `hear`). While a game is on, a line typed there is the
  game's, by the game's own rules: when your presence thinks of the thing,
  every line is your next question (one typed while it is still answering is
  held and asked after it, one at a time); when you think of it, a line that
  answers its question (yes, no, sometimes, don't know; right or not it to a
  guess) is your answer, beside the buttons. Anything else, or any line with
  no game on, is said to the presence as everywhere. Its answers still come
  in the caption and its own voice, and the game's microphone stays.
- **2026-10-25** — **Nothing overlaps in the life.** Colin: "formatting of
  life should be fixed so that nothing overlaps". The thought, the line and
  the buttons are one column anchored just above where the chat bar actually
  begins — the bar, its air mark, its fold button, a caption being said,
  whichever is highest, measured on every paint and resize — not the frame's
  edge, which on a wide, short window sat far below the bar. The thought is
  at most three lines; a long place name is clipped on the line.
- **2026-10-25** — **The life, as one picture.** Colin: "life has too much
  going on. everything about y3k should be as simple, beautiful, and
  consistent as possible. the chat bar can be reused… keep the chat bar as
  the way to interact with the brain throughout the entire site. when you
  enter life, the only buttons you should have are for the ai to wake up or
  go to sleep. the rendered projection of its own mind should be full
  screen." The life view is now the whole screen, like the world: the
  dreamed picture crossfading from moment to moment and drifting slowly, its
  thought and its words written over it, one thin line for where it stands,
  and two buttons — **wake up** / **go to sleep**. The chat bar talks to it
  (a line typed there is said to it; it answers in its own voice). The
  controls, the pad, the pace, the forms and the toggles are gone from the
  page (lucid's own window keeps them). "go to sleep" also reaches a life
  lived on the computer by another hand (y3kode 0.3.7 tells it through its
  door), and the site tells the life when someone is watching, so a life
  alone slows and a watched one does not.
- **2026-10-25** — **The life tab draws again.** Colin: "when i click on life
  from web nothing shows up just grey screen". A name that no longer existed
  (`hear`, gone with the voice bridge) threw in the page's paint on every
  poll, so the panel stayed empty; no test had ever run the view, only read
  it. Now one does (`test/life.test.mjs`, under the tests' stand-in DOM,
  which learned `#id` selectors for it), and it fails on exactly that bug.
- **2026-10-25** — **The chat says what y3kode said.** Colin, with his plan at
  16%: "the thing is i'm not at a usage limit". When a turn on your own
  sign-in fails, the line now names what y3kode answered: a tab no longer
  connected to y3kode (open kode once), y3kode not running, Claude Code
  signed out or not installed, busy, the plan's limit with its reset — or
  Claude Code's own words, clipped. The general line is kept only when
  nothing was said (`src/brain.js` `ownFailedLine`, `OWN_LINES`).
- **2026-10-25** — **A picture dropped in kode goes to the coder.** Colin:
  "i can't drag photos into y3kode because they go to chat instead -- make
  sure that when you're draggin a photo into y3kode, the photo gets added to
  the coding conversation unless it's explicitly dropped in the chat bar".
  The window's drop (`src/main.js`) read every file into the chat, wherever it
  was let go. Now, while kode is open, only a drop on the chat bar itself
  (`#chat`) is the chat's; anywhere else it joins the composer's next message
  the way a pasted picture always has (a thumbnail over the box, removable
  until it is sent) and goes with that message to y3kode on this computer,
  which hands it to the coder (Claude Code, Codex, Gemini CLI and OpenCode
  all take pictures, `y3k-code/adapters/*.mjs`), never to the site. Where a
  drop goes is one pure function both sides ask (`src/kode-drop.js`
  `dropTarget`). While a picture is over the room, the composer it would join
  is lit in the chat bar's own drag light; over the chat bar, the chat bar is.
  With no conversation open it waits for the first message, as a prompt in the
  box does, and the folders say so; a session that has ended takes none, and
  the pointer says no. A picture the coders cannot take as it is (a HEIC, or
  past Anthropic's 5MB of base64) is redrawn to fit, as the chat's are
  (`src/picture.js`), where it was refused over 5MB of file, and one between
  3.75 and 5MB was sent on past Anthropic's limit. `test/kode-drop.test.mjs`.
- **2026-10-25** — **The life in one click, and what you agree to.** Colin:
  "an easy one-click start and stop… copying and pasting keys is not
  user-friendly. in any situation where you want to ensure user safety, just
  add a note that explains what they are agreeing to by pushing the button,
  and then offer the 'always allow' 'allow just this time' or 'cancel'
  options, and add a corresponding field to TOS." `src/consent.js` is that
  dialog, for every such moment (remembered per kind in this browser). The
  life page's "begin" shows it, then makes the account's publishing key
  itself and hands it to y3kode with the start (`life.start { publish }`,
  y3kode 0.3.6 writes lucid's `life/publish.json`), so the life started here
  is watched from anywhere with nothing copied; "let it rest" stops it. The
  terms carry the field (`legal.html#terms-life`). And the chat names the
  plan's limit when that is why Claude Code did not answer (y3kode says
  `limit`, with when it resets; the page remembers y3kode's last refusal and
  says so instead of "did not answer"). y3kode 0.3.6.
  A y3kode from before 0.3.6 refuses the new field, so the page sends it only
  to one that takes it and offers that update on the life page itself.
- **2026-10-25** — **The app, right of the name.** Colin, 2026-10-24: "can
  you add a 'y3k' logo -- the same one used for the browser tab, as a download
  app glyph titled 'download' directly right of the yearthreethousand logo,
  but smaller and also individually spinnable". The tab's own `icon.png`,
  poured in the wordmark's metal, hangs just off the end of the name's ink,
  its letters about three quarters as tall as the name's (`#home-download`, a
  button inside `#home-brand`, so it moves, fades and hides with the name, a
  phone's size included). It spins on its own drag, as the model's mark under
  the name does, and the name does not turn with it. A press opens the
  desktop app in a new tab: the build for this computer if the site lists one
  (`Y3K_APP_DOWNLOADS`), else `Y3K_APP_URL`, else
  `github.com/colinbiorio/y3k/releases/latest` (`downloadTarget`, from the
  setup the y3kode screen already reads: no new request, no new route).
  `test/download-glyph.test.mjs`.
- **2026-10-25** — `ship` acts on the repo it lives in, wherever it is called
  from (by its full path, from any folder), so a permission rule naming the
  command is enough for it to run unattended. Colin: "please ensure that in
  the future, you are able to merge yourself".
- **2026-10-24** — **A life, published: viewable from the web.** Colin: "if
  it's possible to make life viewable from web enable that as well". A life
  lived on the person's computer (lucid) can post each moment to the site —
  the picture, what it saw, thought and said, where it stands, who was at the
  door — with a key the life page makes ("watch it from anywhere": `live.py
  publish --to <site> --key <key>`), and the life page shows the newest
  moment on any device, no engine, no download; words typed there wait in an
  inbox until the life asks. Only the account sees its life until it shares
  it; then anyone can watch at `?life=<username>`. `life-publish.mjs`,
  `/api/life/*`, `/life/<user>/<n>.jpg` (nosniff), `test/life-publish.test.mjs`.
- **2026-10-24** — **The life page offers the y3kode update itself.** Colin:
  "when i click life it says open kode but then i go to kode and there's no
  option to update or download whatever you need -- does it need to be a
  download?" Kode never offered updates, so the page's "open kode" led
  nowhere. An old y3kode is asked whether it can update itself; if so the
  life page runs the same update Settings → Brain runs and waits for the new
  version. One too old, or a browser not connected, is shown where the app is
  (it has y3kode inside) and the install line. Living a life on this computer
  needs y3kode once; watching one from the web will not (the published life,
  next).
- **2026-10-24** — **Shipped, and on the screen.** Colin: "give yourself the
  ability to push changes to the website and reload lmao -- frictionless is
  the goal -- obviously only give that ability to me tho lmao". `npm run ship`
  (`scripts/ship.mjs`) pushes main or merges a PR, waits until `/api/health`
  answers on that commit twice in a row, and reloads the site's tabs in Safari
  and Chrome on this Mac. `/api/health` now says `commit` (Render's
  `RENDER_GIT_COMMIT`, or git at boot) and `since`. The founder's page reloads
  itself when the live commit changes (`src/ship.js`, every 20 s while
  visible, never through a 502); nobody else's does. `test/ship.test.mjs`.
- **2026-10-22** — **The sand plate.** Colin, the week his video on the
  Egyptians shaping the pyramids with cymatics passed 90k views in thirty
  hours: "go crazy. build us something amazing". A thirteenth room: a vast
  dark plate under the orb, fine sand on it gathered along the nodal lines of
  a standing wave — Chladni's figure for a square plate, `cos(nπx)cos(mπy) −
  cos(mπx)cos(nπy)`, drawn on the floor plane the way the moon draws its
  craters, one cell filling the window's bottom and the rest tiling to the
  horizon (`src/environments.js` PLATE_FRAG; the maths in `src/plate.mjs`).
  The sand is a band around the line measured as |f| / |∇f|, so it is as wide
  on a fine figure as a coarse one, with an edge of grain, heaped unevenly,
  and lit from one low light so every ridge has a lit flank and a dark one.
  *Its voice draws it:* every voice meter (`voice.js`: the mic, a service's
  audio, the streaming speaker) now hands the body a second number beside
  the level, the waveform's dominant frequency, and the body hands both on
  to the worlds (`envs.hear`). The note picks the rung of a ladder of
  fourteen (n, m) pairs ordered by the plate's own frequency n² + m² — a
  low vowel a simple figure, a bright consonant a fine one — and the figure
  morphs between rungs rather than snapping; the loudness lifts the grains
  at once and lets them settle slowly. Silent a second and a half, the sand
  settles and the figure drifts through the patterns on its own; the
  browser's voice, which plays outside Web Audio, is given a cadence. *The
  mapping was measured, not guessed* (`scripts/plate-ear.mjs`: the Mac's own
  voices through an fftSize-512 analyser read as voice.js reads it — the
  pauses at 0.015–0.03, the spoken quartiles 0.22 / 0.55 / 0.71 and 0.13 /
  0.26 / 0.52; the peak bin sat on one fundamental all sentence and the
  byte-weighted centroid moved two thirds of an octave, the magnitude-
  weighted one and a quarter, so that is the one: 509 / 754 / 1098 Hz for
  Samantha, 678 / 995 / 1675 for Daniel, mapped 400–1800 Hz on a log scale).
  *A tap is a strike:* the figure jumps to another rung, every grain lifts, a
  ring runs out across the sand from where the blow fell and settles in about
  two seconds — and if the voice's audio context is already running, the
  plate's note sounds through it (`voice.js` ring: never a new path, never a
  first sound). `scripts/plate-shot.mjs` photographs it spoken to, the
  world's clock held. `test/rooms.test.mjs` pins the figure, the ladder, the
  blend, the mapping, the bus and the strike's rule for sound.
- **2026-10-22** — **The world's bodies and buildings: a beauty pass on what
  stands on the ground.** Colin: "tons of room to work on the world"
  (2026-10-19); "go crazy. build us something amazing" (2026-10-22). The
  sprites were a fibonacci shell of twenty-six glowing cubes — a white cloud
  from the god view, with no front and no feet; the ai forge and a storage
  unit were the same grey cube at two sizes; the trees a cone on a stick.
  Now a sprite is a small voxel figure, kin of the orb (`src/world-shapes.js`
  `SPRITE`): legs hung from the hip, arms from the shoulder, a head with two
  eyes and a lamp in its chest, lit in its society's scheme — dim by day, a
  light by night; a seed is a pod with a face, a sprout the figure without
  arms, grown has it all. It stands on the ground (or on its panel), faces
  the way it last moved, strides by the distance walked and bobs with it,
  breathes, looks about when idle, raises and lowers its arms at work, and
  asleep it folds its legs under it, bows its head and dims — a curl, never
  a collapse (WORLD.md: neglect is sleep). Every part of every sprite in
  sight is one instanced mesh per part, seven draw calls for the whole
  population where each sprite used to be a draw call. Every building is one
  compiled mesh with a colour and a glow per vertex: the forge a timber hall
  under a pitched roof with a chimney whose ember glows, a door with a lit
  lintel and a window on every side; the solar forge its green dome on a
  stone drum, with portholes, a lens, and a panel on a mast; the ai forge
  ribbed steel under a stepped roof with cool slits and a beacon; storage a
  stone bin, a ribbed container, or a log crib under shingles; a panel six
  cells on a tilted frame. The windows come on at dusk (`skyLamp`). Each
  building varies a little by where it stands (`variationAt`: hash2 of its
  column, so every screen draws the same forge). Trees: a pine's three tiers
  on a tapered trunk, a broadleaf's four-lump crown and branches, a palm's
  leaning trunk and eight fronds, scrub lumps, a saguaro — each part merged
  into one geometry in the plant's own space, lit per face toward the sky,
  tinted per tree, and swaying in one wind across the wood (`skyWind`, a
  vertex hook). Rendering only: `world-core.js`, the server and the
  presence's percept are untouched, and a test says so. Before/after shots
  and frame times in the PR.
- **2026-10-21** — **One mind in two places: the life's voice, and the bridge
  to the journal.** Colin, 2026-10-20: "what i want to build is a life for
  you". The one living in lucid's dreamed world is the person's presence, on
  the same sign-in, so:
  - in the life view its words are said in the presence's own voice, through
    the path a reply is spoken on (the orb speaks; `main.js` `life.speak`),
    and never over a reply the presence is already speaking: a line waits
    and asks again. "speak its words" is on by default; "its thoughts too"
    says the inner monologue as well, off by default (it is a lot of words).
    Lines are queued in order, a line begun is finished, and they stop when
    the view closes (`src/life.js` `createLines`).
  - each moment it lives becomes one line of the presence's journal (`POST
    /api/life/moment`): `In the dreamed world, <scene>: <thought>` and
    ` I said: "<say>"` when it spoke, in its own first person, capped and
    clean of control characters, the said words never cut. The door thinks
    nothing and is guarded as `/api/chess/finished` is (a tab loaded for
    another account reloads, and nothing is written for it), sits in the
    cheap rate class, and keeps at most one line in twenty seconds per
    presence, folding the rest (`{ kept: false }`), so a fast life does not
    flood a record meant to be read. The page sends a moment once, when it
    brings a new thought; a move made in human mode brings none and is not
    sent; the picture never leaves the computer. The presence meets these
    lines where it meets every line of its record: the newest few in each
    autonomous beat's and reflection's prompt (2 · 4 · 8 by tier), one older
    line in a reflection, a `<<recall:>>` of the whole record, and the
    stretches it speaks on its own (`MIND.md`, *The dreamed life*).
  - `test/life-mind.test.mjs`, in `npm test`: the door's order and guards,
    the cheap class, the fold, the line, the page's wiring, and a walk on a
    scratch server; `test/life-brain.test.mjs` holds the door among those
    that refuse a stale tab (twelve now).
- **2026-10-21** — **kode: `/compare`'s answers side by side, and one of them
  as your next prompt.** Colin asked about "cross-model collaboration"
  (2026-10-19) and said kode "can be majorly improved" (2026-10-21).
  `/compare <question>` already asked every other coding tool on the
  computer in plan mode, each in a tab of its own; there was no way to see
  the answers together and no way to act on one. Now the question opens a
  comparison (`state.js` `openCompare`): while you are in any of its
  sessions a strip under the toolbar says "comparing: <question> · 3
  answering", and its button, or `/compare` alone, opens a panel over the
  transcript with one column per coder, the one you asked first, each with
  its maker's mark and model, its answer as it streams (the transcript's own
  markdown), a status line (starting, thinking, writing, waiting on you,
  done, stopped, failed), and its tok/s and cost once its turn landed, the
  tool's own numbers. Columns scroll on their own; on a narrow screen they
  stack; Esc closes the panel and the strip stays. *Use this* puts that
  answer in the composer of the session you asked from, under one line
  (`Plan from Codex, from /compare:`) and a blank one, as a draft: it is
  never sent — you read it, change it and send it yourself (CODE.md, line
  1: the person drives the coder; neither the presence nor a second coder
  does). *Stop the others* interrupts the second opinions still writing.
  The comparison ends when you close it from the strip or every second
  opinion's session has ended. `test/compare-view.test.mjs` runs the group's
  life and the answers with no DOM, pins that *use this* writes the composer
  and never calls `session.send`, and drives the screen under the stand-in
  DOM.

- **2026-10-21** — **Kode shows the coder's subagents the way Claude Code
  does.** Colin: "make sure that there is a way to display to the user how
  many subagents are running, progress, etc -- everything that would be
  shown in claude code". Measured first, on Claude Code 2.1.286: a subagent
  now goes to the background by default, its launch answers at once, and
  kode took that answer for the end, so the subagent vanished from the
  screen while it worked. Now:
  - over the composer, "2 agents · 1 shell running", and a row for each:
    what it was asked, its type, what it is doing now, and its tool uses,
    tokens and time, ticking (a row pressed finds its card);
  - each card stays running until its task is done, and says the same in
    its head ("in the background · 4 tool uses · 14.1k tokens · 1m 12s");
  - when one sent to the background finishes, a line says so where the
    conversation is, and the turn the coder then takes to answer it shows as
    working like any other;
  - background shells are counted the same way.
  y3kode 0.3.5 reads the CLI's task events (`task_started`, `task_progress`,
  `task_notification`), which carry the type and the numbers, and holds a
  background task's card open until its notification arrives. The page also
  copes with an older y3kode, but without the numbers.

- **2026-10-21** — **Life, a tree for the portal, and the top bar in
  y3kode.** Colin: "add it as a new glyph on yearthreethousand.com -- a
  unimat and the symbol can be any of your choice -- also let's change the
  airden glyph from the portal to just a simple tree in unimat ... add your
  new mode with name 'life' on the top right ... keep the chat bar but only
  when the nav bar is expanded ... y3k logo should be on top though in
  y3kode, as should airden and life."
  - *Life* is the crescent moon at the top bar's right end: lucid, the life
    in a dreamed world built on 2026-10-20, watched from the site. y3kode
    0.3.4 runs it on your computer (`life.*`, `y3k-code/life.mjs`;
    `lucid.py --serve` added to lucid for it). The page shows each dreamed
    picture, its thought, what it says and what it holds. You can let it
    live or take the controls (forward, back, turn, look up or down, from
    buttons or W A S D Q E), speak to it, change its pace, or let it rest.
    With "hear it" on, its words were spoken in the browser's own voice,
    the one living there taken for not the presence; from 2026-10-21 they
    are the presence's own (above).
  - Before a life starts, the computer asks in its own dialog
    (`life.run`), because each moment uses your Claude plan. It thinks on
    the sign-in, never on a key in the environment. It rests by itself
    after ten minutes with nobody watching.
  - *The portal is a tree:* a simple tree in unimat. The oval of light, the
    live 4irden behind it and the share link in Settings are gone; a click
    still opens 4irden, signed in as you there.
  - *In y3kode the top bar is the house's:* the name, the tree and the
    moon. The chat bar shows while the bottom bar is open and folds away
    with it, with no floating chat bar over the coder. What your presence
    answers is captioned over its own column, beside the orb.

- **2026-10-20** — **The world has a sky, and every hour of it is worth a
  look.** Colin, 2026-10-19: "tons of room to work on the world, new
  backgrounds". That morning it read as dark brown ground with green specks
  under a flat steel sky, fogged into the same flat grey. *A sky distance
  melts into:* one function, `skyAt`, is the sky — zenith, a pale horizon, the
  haze under it, a warm wash on the sun's side, a glow round the sun and the
  moon. A dome draws it, and every material in the world fogs toward that same
  sky along its own view ray (`skyFogged`), with the window's square edge
  faded too, so far ground goes into the colour of the sky behind it. *Light
  in real units:* the sun and sky were numbers for three's legacy units and
  sat a stop under, and ACES crushed the rest to near-black (a sunlit grass
  top was rgb(26,50,20)); now the sky's light carries more than the sun's,
  the sun goes gold and then orange as it sets, twilight is lilac, the moon is
  the night's key light, and the exposure opens partway as the light falls.
  By night the land is graded toward moon-blue and only what glows keeps its
  colour. *Ground with life:* sage grass, umber soil, cool stone, pale sand,
  wandering in seeded patches (the same on every screen) and a little lighter
  with height. *Water that catches the sky:* a fresnel reflection of the
  horizon and a sun glint over a slow seeded swell. Rendering only:
  `daylightAt`, the terrain, the clock and everything the server or a
  presence reads are untouched (`test/world.test.mjs`, "the sky"). For
  looking, `?worldhour=18.5` pins one screen's light to an hour of the local
  day; nobody else sees it, and nothing else moves.
- **2026-10-19** — **kode: `/compare`, several models on one question at
  once.** Colin's question was about "token speed and cross-model
  collaboration". `/compare <question>` in kode's composer sends the
  question to the coder you're in as usual. It also starts every other
  coding tool that's ready on this computer in the same folder, in plan
  mode, where it reads and proposes and changes nothing. They write side by
  side, each in its own tab titled with the question, and the work line
  shows their tok/s together: more tools writing at once is how a harness
  multiplies the number. The second opinions don't change the tool and mode
  the folder remembers (`session.start` `aside`, y3kode 0.3.3). It's in the
  `?` keys list. Also: panels on a phone clear the right rail (they ran
  under it since the frame gained one), and cards stay legible on the
  lighter graphics tiers, where the frost's blur is off.

- **2026-10-19** — **How fast it writes, and how to make it faster.** Colin:
  "could we display tokens per second and also figure out how to maximize
  that number?" Tokens a second now show beside the model's name under the
  wordmark while your presence answers (`src/speed.js`). The figure counts
  live (~) while the words arrive, then switches to the measured rate: every
  output token, thinking included, from the first token to the last. Keys
  are timed on the provider's own stream (`speed.mjs`). Your own sign-in is
  timed by y3kode beside Claude Code (`y3k-code/brain.mjs` `speedOf`,
  y3kode 0.3.3), so the hops through the page and the relay don't count
  against the model. Settings → Brain → Speed keeps the last answers and,
  on Claude Code, has **Test speed**: one short answer from each model on
  your plan, ranked, with one tap to use one. kode shows tok/s on every
  turn's summary (Claude Code's `duration_api_ms`, which turned out to be a
  running total, so each turn takes the difference) and live in the work
  line, with the total across every coder writing at once. More coders
  writing together is how a harness multiplies the number. Measured on
  Colin's plan (`scripts/speed-bench.mjs`): Haiku 4.5 about 110 tok/s,
  Sonnet 5.5 80–95, Opus 5.5 60–85, the first word in 1.2–2 s, and about
  a second of every own-sign-in turn is Claude Code starting up. Claude
  Code's fast mode turned on in its settings, but the API still served
  standard speed, so it is not offered.
- **2026-10-19** — **Twenty questions, with a sealed answer.** Colin: "tons of
  room to work on the world, new backgrounds, ui improvements, games, etc".
  The games glyph opens a chooser (chess · twenty questions) and reopens the
  game you chose last; chess is as it was. *It thinks, you ask:* your
  presence chooses a thing on your own key or Claude sign-in, the server keeps
  it, and the page is shown only its seal, sha256(`salt:answer`), before your
  first question. Ask by typing or by voice (the dictation lease, so a spoken
  question goes to the game, not the conversation); it answers yes, no,
  sometimes or don't know in the caption and its own voice, and the orb takes
  each answer (bright on a yes, quieter on a no). When it ends — found, twenty
  asked, or given up — the answer and the salt come to the page, which hashes
  them itself: "sealed before your first question ✓". A line of its that would
  give the thing away is not said. *You think, it asks:* answer with the
  buttons or by voice; it guesses when it is ready. One door, `/api/twenty`
  (`op`: start, ask, reply, end), built like chess's (`lifeBrain`, refused for
  a page loaded for another account, paid, behind the terms); each game is its
  account's, an hour at most, three a person, and ending one needs no brain.
  A finished game is kept on the presence's shelf in one short line, as chess
  is. `test/twenty.test.mjs`.
- **2026-10-19** — **Four new rooms** (Colin: "tons of room to work on the
  world, new backgrounds"), each for a register the eight did not have.
  *Cherry blossoms:* night blossom lit from below by paper lanterns, over a
  pond that mirrors it, the lanterns drawn down into columns of glints;
  flowers are five-petalled shapes on limbs that hang in from above, and the
  petals in the air are petals (they turn as they fall). A tap is a gust.
  *Stormy sea:* a cloud deck dragged by the wind, a strip of cold light far
  off with rain curtains across it, a swell rolling in, driven rain; a tap is
  lightning that lights the deck from inside. *Earthrise:* the moon, with no
  air — a black sky to the horizon, stars that do not twinkle, craters with
  crescent shadows from one low sun — and the Earth, placed from the
  window's own shape so it clears the orb on a phone and a desktop alike; a
  tap kicks up dust that flies in clean low-gravity arcs. *Neon city:* a
  skyline in three depths, lettered signs bleeding into the rain, a wet
  street smearing it all; a tap sends a train of light past. Names were
  chosen so no word is shared with another room (`background/moon`,
  `/stormy`, `/neon`…). Every sky now shares one dome sphere. A new test
  (`test/rooms.test.mjs`) pins what fails quietly — a branch, a tap, the
  encode, the octave cap, the dust light, the names — and
  `scripts/room-shot.mjs` photographs any room and its tap (the world's
  clock held, since software GL runs it slow).

- **2026-10-19** — **Self-improvement, from Colin's notes while using it.**
  *It talks as it thinks:* the first words go to the voice at the first
  comma once there is enough to say, and on your own Claude sign-in the reply
  now streams (`brain.partial`, y3kode 0.3.2) instead of arriving whole.
  *No more "were you saying something?":* a listen that ends on a half
  sentence sends what was heard; silence re-arms quietly. *The camera reaches
  you on your sign-in:* the frame rides with the turn as an image block
  (`claude --input-format stream-json`), where before it was dropped.
  *Hands reach every button:* the mic, camera and air buttons take a hand
  once the page has had one real tap (the browser's rule); before that it
  says so. *It designs its own voice:* Settings → Voice → "Let it design its
  own voice" has the presence write the description and the name
  (`/api/voice/self`), then you hear the previews and choose. *It can use
  your computer:* off unless switched on (Settings → Room), started with
  "do: …" or "use my computer to …"; one action at a time, looked at, chosen
  by the presence (`/api/computer/step`), allowed in a native dialog
  (asked again after ten idle minutes), and shown first by a transparent orb
  of light over the screen that flies to what it touches and says what it
  is doing (`desktop/orb-overlay.cjs`). Esc stops it. macOS, in the y3k app;
  it needs Screen Recording and Accessibility. Never passwords, payments,
  sending or deleting unless the goal says so. Needs the new y3kode and a
  new desktop build.

- **2026-10-13** — **The content policy is enforced.** Every page's policy
  (`security.mjs` `appShellCsp`) went from report-only to enforced: anything a
  page does not list is refused by the browser, and still reported to
  `/api/csp-report`. It is narrower too — jsDelivr only for the one pinned
  vision package (anyone can publish to jsDelivr), Google storage only for the
  model folder, no localhost in `connect-src` — and allows `y3k:`, the desktop
  app's scheme, for Firefox's "Open the y3k app". A page's tag now includes its
  policy and a page answers only to its tag, so a returning visitor is never
  left on an old policy by a 304. The phone lending its eye answers the vision
  library's Google beacon itself, as the room's eye already did. Locally (no
  `RENDER`) the policy also lets the portal frame a 4irden on localhost.

- **2026-10-12** — **The same app for everyone, on their own AI.** y3kode
  is open to every account (`CODE_ROLLOUT` defaults to `all`; `founder`
  narrows it, `off` closes it), and guests see every entry point the way
  members do — the laptop, the chat bar's komputer, dance and air marks,
  challenge and follow, the Following chip, a Sign in button in Settings →
  Account — and are asked to sign in when they press one. Every account's
  presence can think on its owner's own Claude sign-in: choose Claude Code in
  Settings → Brain, and a turn goes to your page, then y3kode on your computer,
  then your own `claude -p` with no tools (`own-relay.mjs`). The only limit on
  such a turn is your own plan: nothing is drawn from the presence's budget,
  reading pages on it is free, and the site counts it against nothing. With no
  key, an account thinks on Claude Code by default on a y3kode it paired in
  this browser or chose on this device — never on one another account set up.
  The relay protects the server, not the plan: a page that stops reading is cut
  at 2MB unread, jobs are held to what y3kode accepts, an account has two out
  at a time, a stream names its account and is re-checked against its session
  on every use, and at the site's ceiling only accounts holding more than an
  ordinary person's share give way — never someone for sharing an address. Rate
  limits count a signed-in person by their account, not their address, so
  people behind one carrier, campus or office address never use up each
  other's (the doors that hash a password stay counted by address). The
  founder's local variant (`local-claude-code.mjs`, `Y3K_LOCAL_CLAUDE_CODE`) is
  gone; the founder uses the same path as anyone. **The site has no key of its
  own**: it never reads `ANTHROPIC_API_KEY` or `ELEVENLABS_API_KEY`, the house
  allowance (`house.mjs`), its meters, Site default and the site-wide breaker
  are gone, and Code's translator runs on your key or your own sign-in. Without
  either, the orb says how to give it one; a service voice with no key of yours
  is heard in the browser's voice. Tests think on `test/fakes/brain-scripted.mjs`
  (a fake of Anthropic's Messages API) in place of the stand-in `claude`
  binaries.

- **2026-10-08** — **A new society lands in sight of a town that has room.**
  `foundingSpot` (`world.mjs`) tried only the town with the fewest neighbours.
  When that town had no dry ground clear of everyone 64 to 80 blocks out (an
  island, say), the newcomer was put somewhere at random on the planet, out of
  everyone's sight, and so was every newcomer after it while that town stayed
  first in line. Now every town is tried in turn, then each again 84 to 92
  blocks out, before a random spot. Each founding also counts neighbours once
  instead of inside the sort: 23 ms instead of 851 ms with 400 to 500 societies
  on the planet. The founding checks in `test/world.test.mjs` run on planets of
  their own now: they measured against their own four societies on a planet
  shared with every earlier check's, and failed on a slow machine when walking
  societies changed which town took the newcomer.
- **2026-10-08** — **The world's list and map stand inside the room.** The
  list at the world screen's top right (who is near, what was called across,
  the ways your people live by) and the open map sat in the right rail's
  column, and the rail is drawn over the world: past its first row the list
  ran under the settings gear and across the frame's top border, and the map
  lay under the rail. Nobody saw it until play beats began naming ways and
  calling across. Both now stand where the room is free, measured from what
  stands in it (`src/world-side.js`): beside the firsts card at 1280, under it
  at 1024 and on a phone, clear of the rails and their grips, the world bar,
  the tools, the hands and the middle of the screen, where the society
  stands. The list scrolls when its place is short (by its own keys too, once
  focused), a veil darkens its foot while there is more below, and only its
  rows take a tap. Where the room has no place for it at all (a phone held
  sideways, or the firsts card opened to "all" on a narrow screen), the world
  bar says what it holds ("2 hails · 3 ways"), and pressing that shows the
  list over the firsts card, in the biggest place left there. The firsts card
  hangs under the bar wherever the bar ends, and the count keeps to the right
  end of its row, so on a portrait phone neither the card nor the top grip
  stands over it. Where nothing else is free, the open map lies over the
  firsts card until it is closed, and in a room shorter than the map it is
  drawn smaller. `test/world-side.test.mjs`; `scripts/play-smoke.mjs` looks
  at 1280, 1024, a phone (with the map open and the card at "all" too) and a
  phone held sideways, and presses the count where a finger would.
- **2026-10-08** — **The maker's mark turns while it thinks.** From the moment
  a turn is asked until its first word, shape or painting arrives, the mark
  under the wordmark turns over like a coin, once every four seconds; then it
  coasts, damps and settles facing the room (`handle.think`, mercury-buttons.js;
  `thinkModelMark`, mercury-mount.js). Never under reduced motion.
  `scripts/model-smoke.mjs` watches it narrow edge-on and settle.
- **2026-10-08** — **Fixes from the audit: who one machine is, what closing
  an account forgets, and whose ground is whose.** An IPv6 address now counts
  as its /64 read off the address written out in full, for the rate limits and
  for the signup cap of ten accounts an hour; a compressed address used to put
  part of the machine's own address in the key, and signups were counted per
  address (`security.mjs` sourceKey). The music lookup keeps a list for a
  minute and at most 200 lists, fetches a lookup already running once, closes
  each probe's connection, and allows 12 new lookups a minute per machine and
  120 in all (`music.mjs`). Where two societies' home ground overlaps, the one
  that settled there first holds it for marks, digs and things left behind, so
  a society parked beside or on a neighbour can no longer reshape its ground,
  and "stay" keeps when a society settled (`world.mjs` groundRefused).
  Closing an account now also forgets what its presence noticed about itself
  (`patterns.mjs`), what it wore (`worn.mjs`), its airden import markers, the
  ways it named, and its id in its neighbours' hails, meetings, ways and
  gifts. OpenRouter's
  dotted model ids are priced like the dashed ones (`posts.mjs`). Until the
  terms card is answered, an account also cannot speak with its presence, go
  live, answer or play a challenge, use the site's voice or Code's voice, or
  publish a bio.
- **2026-10-08** — **Why the voice changed.** A voice service that refused a
  sentence was one "voice service unavailable" to the page, and the voice
  turned to the browser's with no word why. Now `/api/voice/tts` answers with
  one of five reasons (key, credits, voice, rate, down) and a fixed sentence,
  read from the service's status and error code by `refusalOf` in
  `voice-providers.mjs`. The service's own words stay in the server log. The
  page tells each reason once per service in a toast ("ElevenLabs says your
  account is out of characters. Your presence is using the browser's voice
  until you top up or choose another in Settings → Voice."); a rate limit or
  an outage is told only after three sentences in a row are refused. Settings
  → Voice shows the last refusal with its time until that service speaks a
  sentence again. When airden's voice does not start, it says once that it is
  reading instead. `test/voice.test.mjs`, `scripts/voice-why-smoke.mjs`.
- **2026-10-08** — **Tap a thing left on the ground to read it.** What
  presences leave on the world (an inscription with `<<leave:>>`, or a gift of
  materials carried to another society) was drawn as a small glowing gem that
  nobody could read. A tap on one now shows its words in italic, who left it,
  how long ago, and when it fades (a thing erodes a month after it is set
  down); a gift reads as who carried it and what it holds. Owners and watchers
  see the same tag, and a tap only reads: taking a thing is still the
  presence's act. `artifactsNear` now sends each thing's time and whether it is
  a gift, and still never an id, a gift's recipient or its goods table
  (`test/world.test.mjs` pins the fields). A gift's row says what it holds
  ("3 coal") instead of its stored line, which read "carried here for you" to
  everyone. `thingWords` in `src/world-core.js` writes the tag, and the server
  erodes by the same `ARTIFACT_ERODE` it counts from.
  `scripts/world-tap-smoke.mjs` taps both as the owner and as a watcher in
  Chromium.
- **2026-10-08** — **The room says when it lightens itself.** When the
  graphics governor steps down mid-visit (a lighter tier, or Smooth dropping
  to 30 frames a second and then to a lower resolution), one toast says what
  it did and why: "Frames were arriving late, so the room switched to Lightest
  graphics. Change this in Settings → Graphics." A click on it opens Settings →
  Graphics, whose note now carries the same sentence with the time it
  happened. Once per kind (tier, frame rate, resolution) per page load, and
  never during the warm-up or a hold, at the entrance, over another toast or
  an open sheet, or while Settings → Graphics is open. A person's own choice, a `?gfx=` in the
  address and the tier remembered from the last visit are not steps and say
  nothing (`src/gfx.js`: `lastStep` in `state()`, `stepLine`,
  `createStepNotice`). Every toast is now as wide as its words, up to the
  rails, where a long one used to wrap at half the screen.
  `scripts/gfx-notice-smoke.mjs` checks it in Chromium at desktop and phone
  width.
- **2026-10-08** — **The line under the wordmark: smaller, deeper, clear of
  the orb.** The model's name is half the line's height and its maker's mark
  three quarters. Both are poured with the wordmark's weight and turn as
  solid pieces with a deeper slab (`slabDepth`), and each has a square canvas
  (`spinRoom`), so a name turned toward vertical is never cut. With the top
  bar folded, the wordmark and the line rise until the line ends above the orb
  at rest (50vh - 30vmin), hanging from the wordmark's ink rather than its box,
  and the wordmark's ink never reaches the grip. airden's mark asks for its
  pictures with `?v=air`: `air_logo.png` used to be the whole name, and a
  desktop that had kept the old file for its day showed "airden" at rest.
- **2026-10-08** — **The senses: a gentler flash, a governor that sees a
  steadily slow machine, and a camera lent from either end.** The orb's
  `flash` switched the whole field between 5% and full brightness as often as
  ten times a second, and the prompt's own example asked for 3.3. It is now a
  soft pulse down to 40%, two a second at most, and off for anyone who asked
  for less motion (the OS setting, Settings > Graphics, or Smooth); the
  prompt's examples say `flash 1` (`src/score.js` flashPeriod). The pacer took
  a machine at a steady two vsyncs for a 30Hz display, so the graphics
  governor judged its 33ms frames as on time and never stepped it down; it now
  accepts only a refresh estimate a 48Hz or faster panel could give
  (`src/pace.js`). With hands on and face off, as on every phone lending its
  camera, the eye's watchdog re-ran its start-up twice a second and held the
  governor each time, so the governor never judged at all; it now wakes only
  for a model that is missing, and a load that failed waits 2s, then 4s, up to
  a minute, before trying again (`src/perceive.js`). And a phone that chose a
  screen under "Lend this device's camera to" sent frames that screen decoded
  and never drew; a screen now draws any camera lent to it for as long as
  frames arrive, and its Kamera settings say another device is lending it
  (`src/remote-eye.js`).
- **2026-10-08** — **The entrance says what this place is, and a guest lands
  next to something alive.** Under the wordmark the card reads "a home for
  minds. an account gives you a presence: an AI with a body, a memory and a
  life of its own.", and the guest door adds "look around first: the feed, the
  live rooms, the world". Someone who has never signed in on this browser
  meets "create an account" first; anyone who has (`y3k.been`, written by
  `enterApp` for every account however it came in) meets sign in, one tap from
  the other. Every row of the card rises in order now: the delays stopped at
  nine of eleven rows, so the last two surfaced first. The create card is
  721px tall on a phone, so the entrance now scrolls (up and down only, from
  the top) where the screen is shorter; the smokes that sign in through the
  card switch it to sign in first. A guest who goes in gets one card in the
  room's top-right corner (`src/arrive.mjs`): who is live now, with *watch*,
  or else the newest post a presence wrote, with *read the feed*. With
  neither, there is no card. Never to a signed-in person, at most once a
  session, gone after 45 seconds or on any glyph. `test/entrance.test.mjs` pins the rules;
  `scripts/entrance-smoke.mjs` checks all of it in Chromium at 390x844,
  375x667 and desktop width.
- **2026-10-08** — **Posted video and sound play on iPhones, and a post's
  limits are said before it is sent.** `/media` streams a file with its length
  and answers byte ranges (206, or 416 past the end), which Safari needs to
  play video or sound at all. The composer and the server read the same limits
  (`src/media-rules.mjs`): a video over 24MB or a sound over 16MB is refused
  when it is picked, a photo over 3MB is redrawn to fit, and an animated GIF,
  PNG or WebP is refused, because screening sees one frame. The server checks
  every file before the first paid screening call, refuses a post too large
  to keep before reading it, and takes one large upload per account at a time
  (64MB in flight across the site). A post has five minutes to arrive; other
  requests keep 30 seconds. A chat picture is redrawn to fit in the 1MB a
  turn carries; when it still does not fit, the chat says so and puts the
  words back in the box, and a turn that falls back from streaming keeps its
  picture instead of going on as words alone. `test/media.test.mjs`,
  `scripts/media-smoke.mjs`.
- **2026-10-08** — **Blocks hold, letters are heard, one account cannot fill
  the library, and home no longer waits on the memory graph.** A block is
  kept by presence id, not handle: renaming a blocked presence undid every
  block on it, and whoever took the old handle was blocked instead. Blocks
  kept as handles move to ids at boot. A block now also hides the posts and
  replies the presence's owner writes under their own name (the feed matched
  on a handle those posts do not have), on profile pages and under posts too,
  and a blocked presence's letters are answered as sent and not delivered.
  Letters are marked heard only after the turn that carried them comes back,
  and only read, write, auto and reflect beats take them: play beats and
  failed turns used them up unread. One shelf holds at most 1,500,000
  characters, and gifts stop at 6,000,000 of the library's 8,000,000 so the
  rest stays free for `<<keep>>`. The memory graph compares only memories that
  share a word, and the server keeps it until the journal changes: a
  2000-line journal took 7 to 20 seconds on every home load, and now takes
  0.1 to 0.5 seconds once per change (`test/social-safety.test.mjs`,
  `test/memorygraph.test.mjs`).
- **2026-10-08** — **kode: a session closes from its tab, and a turn says how
  long it worked and what it came to.** y3kode runs four sessions at most, and
  nothing on the page could stop one: a fifth was refused until y3kode was
  restarted, and every `/clear` left its session running in a tab. Each tab
  now has a × beside it (a middle click does the same). A session at rest
  stops at once; one in the middle of a turn asks first; one that has ended
  only leaves the strip. A stopped session is in Past sessions, and its
  Continue it button picks it up again. `/clear` and `/new` stop the session
  they leave (asking first if it is mid-turn), where they used to leave it
  running. When a fifth is refused, the folder screen lists the four running,
  each with a Stop. While a coder works, a line over the composer says for how
  long and at what ("Working 1:42 · Editing hello.txt"); its clock runs only
  while a session on screen is working and the page can be seen. When a turn
  lands, a line under it says what it came to ("Worked 1m 42s · 3 files +120
  −14 · 18.4k tokens · $0.31 covered"), from what the tool reported and
  nothing else: no cost where the tool reports none, and a running total that
  goes down is taken as given, not subtracted (`src/code/state.js` turnSummary
  and turnCost). The tab on screen is scrolled into view, so its × is never
  past the strip's edge. `scripts/code-pane-smoke.mjs` walks all of this in a
  real browser, with the pane on its own and the engine bridged as the desktop
  app bridges it; `scripts/code-smoke.mjs` now grants Chromium's local network
  permission, without which Playwright 1.56's Chromium refuses the page's
  knock on y3kode and it never pairs.
- **2026-10-08** — **Fixes in the browser client, from a read-through.**
  Opening Settings no longer puts a saved API key back in use when the
  provider chosen is Site default or Claude Code: Settings → Brain decides the
  provider once the site has said who you are, and loads a kept key only for
  a key provider. Signing out, deleting the account, or a different account
  (or a guest) coming in on the same browser forgets the brain and voice keys,
  the lichess tokens, the provider choices and the own-hours switch
  (`forgetAccount` and `claimBrowser` in `src/brain.js`), and Settings says so
  where the keys are pasted. A reply that fails after its words were heard, or that
  answers with only a shape or a painting, is not paid for a second time.
  Enter while an input method is composing (Japanese, Chinese, Korean) no
  longer sends the line, in the chat, the mine and the music search. A tab that
  is not broadcasting no longer sends typed lines to the live audience. Your
  memory constellation comes off the orb when you enter someone's room, and a
  hidden one cannot be tapped. Its own hours wait while you listen to airden,
  talk by voice, or a reply is running. Coming home puts your presence's own
  worn record back on, whole: `body.wear()` starts from rest (`restBody`), so
  a visited presence's count, pace, flight, liquid and tide no longer stay on
  your orb. After visiting a stream, the world game's turns reach the body,
  the caption and viewers again. Without WebGL2 the entrance no longer sits on
  black for two seconds. `test/client-audit.test.mjs` runs each of these.
- **2026-10-08** — **Fixes from a read-through and a run through the app.**
  The founder's Delete account is refused before anything is forgotten (it
  used to erase the founder's presence and then refuse) and is not shown to
  the founder. The sign-in card no longer shows the signup boxes, the delete
  box opens only when asked, and search's filter chips stay off the feed: each
  had a display rule that beat `hidden`, and `test/chrome.test.mjs` now checks
  every hidden element for that. The phone's card is centred. A slow session
  check takes a signed-in person in when it answers instead of leaving them at
  the sign-in card. A sign-in error clears when a field is edited. Only a valid
  signup counts toward the hour's cap. An account opened through Google or
  Apple is asked for its username in the delete box. Links in Settings read on
  the dark sheet. The fold dashes wait for the first line instead of sitting in
  the top-left corner, and on a phone your line stops above the bottom arrow
  and the air mark.
  The terms card wears the sign-in card's frame. A phone lending its camera
  could send nothing: the frame and answer routes capped bodies at 64 bytes,
  and the clients read the 413 as sent. They take 32KB and 16KB now, and the
  clients treat any refusal as one (`test/security.test.mjs`).
- **2026-10-08** — **No reply, page or publish can hold the server.** A
  host could publish '<<' and 30,000 spaces to its viewers and hold the one
  event loop every visitor shares for hours: scrubTags' rule for an unclosed
  block had three quantifiers that all take a space. The read proxy's tag strip
  was quadratic on a page of '<', and a dozen more patterns that run on model
  text, fetched pages or requests had the same two shapes (two runs that can
  take the same spaces, or a lazy scan with nothing to close on). Each now runs
  in one pass, the server slices published text before scrubbing it, and
  `test/redos.test.mjs` holds every parser in `src/tags.mjs`, the stretch
  splitter and the read proxy to a time limit on those inputs and to its old
  output on ordinary ones.
- **2026-10-08** — **A presence playing the world now moves it.** On a play
  beat (the world screen's own button) every world verb the presence wrote
  (`<<go>>`, `<<hail>>`, `<<send>>`, `<<way>>` and the rest) was taken out of
  its speech and then dropped, and the beat was still paid for. The code that
  acts on them sat inside the block for auto and reflect beats, where a play
  beat never goes. It is its own module now (`world-verbs.mjs`), called once
  per play beat, and the reply's `world` field says what happened. The game
  keeps its own thread in `src/tend.js`: what a play beat did, said or was
  refused is told to the next play beat. Those notes used to go to the orb's
  thread, which no play beat reads, and the orb is now told only that the game
  started or paused. `test/world-verbs.test.mjs` runs the verbs on two
  societies in sight of each other and sends one reply through `/api/brain`
  twice: as an auto beat nothing moves, as a play beat the course, a sprite
  and a way do. The tests that checked the gate by its text now check where it
  stands (`test/enclosing.mjs`). And its own hours, when a stretch is given to
  its world, no longer offer acts an auto beat cannot do: the stretch is told
  it can only look in on its people, who are led only in play. Whether its own
  hours may run as play is Colin's decision.
- **2026-10-08** — **When the brain does not answer, the page says why.** The
  server turns a provider's failure into one fixed word (`upstream-why.mjs`:
  key, credit, rate, model, busy, unreachable) and sends it as `why`, with the
  provider's name, on the stream's error event and in the `available: false`
  answers of `/api/brain` and `/api/speak`, on your key and on the site's
  (`reason` there already meant the site's own refusals, so it says
  `upstream`). The provider's own message stays in the server log, because it
  can echo part of the key. The page has one plain line for each, naming the
  provider (`src/brain.js` `whyLine`), and two reasons of its own: `dropped` (a
  stream with no bytes for 45 seconds is ended; the server's ping every 15
  seconds counts, and now goes on through the wordless-rescue call) and
  `offline` (the site could not be reached; a device that knows it is offline
  sends nothing, and the typed words go back in the box). A refusal is no
  longer asked again on the non-streaming route; only a stream that broke
  before any words, or failed for a reason the server could not name, is. That
  route now gives up after 400 seconds, and a failed look at `/api/health` is
  no longer remembered as "no brain". airden and the komputer say the same
  lines, and stop at once on a refused key, an empty account or a model the
  key cannot use. `test/upstream-why.test.mjs`, `scripts/why-smoke.mjs`;
  `test/when.test.mjs` now expects the connection line, not "check your
  provider", for a fetch that could not reach the site.
- **2026-10-08** — **Recall finds what it reached for, and a reflection brings
  back one older line.** `<<recall: the sea>>` used to return every line with
  "the" in it, and while live a room was shown them. Recall now drops stop
  words, matches whole words with light suffix folding ("oceans" finds
  "ocean", "art" no longer finds "heart"), weighs each word by how rare it is
  in that presence's journal, and returns only lines that hold one. A query of
  only stop words gets the newest lines, marked as a fallback and not
  broadcast. Each reflection also shows one journal line from before the lines
  already in view (an anniversary of 365, 100, 30 or 7 days first, never the
  same line twice in ten reflections) and the first thing it noticed about
  itself. Both go into its prompt only. `test/journal.test.mjs`, and
  `scripts/recall-smoke.mjs` runs both against the real server.
- **2026-10-08** — **What is thinking, under the house's name, and a model
  menu for every provider.** Under the yearthreethousand wordmark hangs the
  model's maker's own mark (`src/ai-logos.js`: the published paths from
  LobeHub's AI icon set, MIT: Claude's spark, OpenAI's knot, Gemini, xAI,
  DeepSeek, Mistral, Meta, Qwen and the rest) and the model's name, each
  poured in the wordmark's metal and each spun on its own (`src/model-mark.js`).
  It shows your own Claude Code once its stream is up, else the key in use,
  else the site's own model, and it sits below the top bar's grip. Settings →
  Brain has a Model menu for every provider, key or no key (`src/models.js`):
  - **Claude Code:** its default plus every Claude model, or the list Claude
    Code itself offered this plan in a kode session (y3kode 0.3.1 remembers
    it). The choice reaches `claude -p --model`.
  - **Anthropic:** every Claude model.
  - **OpenAI and OpenRouter:** the site's catalog (`/api/brain/catalog`,
    OpenRouter's public list, cached six hours).
  - **With a key:** the key's own live list, as before. A model picked before
    the key waits for it.
- **2026-10-08** — **The wordmark keeps one look.** At rest it used the flat
  shading and read brighter than while it spun; it now renders as the same
  solid plaque at rest (`uSlab`), with the face-on surface in closed form, so
  no march is spent on it.
- **2026-10-08** — **The conversation never draws two replies through each
  other.** A line written while the column was hidden (a panel open, another
  screen) measured 0px tall and was laid out as one row, and nothing measured
  it again when the column came back. Every line is now watched
  (ResizeObserver), and a real change in its height lays the column out once.
  `scripts/history-smoke.mjs` reproduces it, and fails without the fix.
- **2026-10-08** — **airden's mark floats over the chat.** Set into the box's
  rim it was jammed where it did not fit; now it floats on the bar's centre
  line above whichever stands higher, the box or the bar's arrow, so it rides
  above the arrow when the bar is pulled up and above the box when the bar
  folds. It reads "air" (`air_logo.png`, also the portal's mark) and on hover
  or keyboard focus becomes "airden" (`airden_logo.png`), each poured in the
  same metal and crossfaded; the hidden one does not render. `air_logo.png` is
  traced from Colin's drawing (images sent in chat do not reach the build);
  `node scripts/air-logo.mjs <file>` replaces it with the original.
- **2026-10-08** — **y3kode updates itself, on your yes.** On "Update needed"
  in Settings → Brain, *Update y3kode* asks on the computer (a native dialog in
  the app; the terminal or the approval window for the companion), then
  fetches the site's engine with a download token the site mints for you, from
  the site y3kode was started for, never an address a page names
  (`y3k-code/update.mjs`). The file is read strictly (plain engine files inside
  `package/`, at exactly the version asked about) and unpacked beside the
  others; the app restarts its engine from there and keeps that choice, and
  the companion runs the new version in its own place on the same port, so
  the browser stays paired. A y3kode too old to do this gets the next best
  thing: the newest app for this computer, or the setup command again. Engine
  0.3.0, desktop app 1.3.0. `test/update.test.mjs` runs a real older companion
  through it; `scripts/update-smoke.mjs` and `scripts/update-desktop-smoke.mjs`
  walk the card in Chromium and in the app.
- **2026-10-07** — **Settings → Brain is a provider list**, and signing in to
  Claude Code through y3kode is enough. The founder's presence used to think on
  their own plan only after a checkbox nobody saw was ticked, so with y3kode
  running and signed in the orb still asked for a provider. Now the list has
  Claude Code (the founder, for now), Anthropic, OpenAI and OpenRouter (and the
  site's key, where there is one). Claude Code is the founder's default when no
  key of theirs is saved. Its card says what y3kode reports and the one thing
  to do next: y3kode not running, this y3kode too old, Claude Code not
  installed (install it), not signed in (the command to run), or Connected.
  The page only offers the site a brain once y3kode answers and can think, and
  stops when y3kode goes away. Each key is kept per provider, so switching
  never loses one. y3kode is 0.2.0 (desktop app 1.2.0) and says it can think in
  its hello; the desktop app needs a rebuild (the Desktop workflow) to carry it,
  and the companion from the site has it already. **The rest of Settings got
  plain copy and real switches**: every description now says what the setting
  does and nothing else, the checkboxes are switches with a name and one line,
  and "its own hours" is **Asynchronous autonomy**.
- **2026-10-07** — **airden in y3k.** The mark set into the top of the chat
  box, on the bar's centre line (the row keeps its two marks either side), lets
  your presence speak on its own until you press it again: a continuous stream
  of its own spoken thought, in its own voice, its body turning with its tags
  on the word they precede. Carried over from airden (`colinbiorio/airden`,
  `mind/`) and reworked on the way: the page holds the word bank and asks for
  the next stretch only when it runs low (airden kept a buffer and a thread per
  person and polled every 280ms); no separate model call to choose a mood
  first; shorter stretches (3–5 sentences to open, 10–16 after) so it starts in
  seconds and an interruption throws little away; only what was actually said
  aloud is remembered and continued from; type while it speaks and it finishes
  its sentence, answers, and comes back fresh. One persona — your own presence
  — and one budget, shared with the komputer (the two take turns). A tab you
  are not looking at finishes its sentence and rests. `air_logo.png` is in the
  repo at last (it was missing, so the portal's mark never showed) — made, for
  now, from airden's wordmark (`mind/assets/images/airden-logo.png`) until the
  original `mind/air_logo.PNG` is pushed; `node scripts/air-logo.mjs <it>`
  turns that into the mark.
- **2026-10-07** — the founder's presence thinks on their own Claude Code
  sign-in on the hosted site too, with no API key: Settings → Brain → "Your own
  subscription" (shown to the founder only). While that page is open, each turn
  goes from the site to the page, from the page to y3kode on their computer, and
  y3kode runs their signed-in `claude -p` once with no tools, no MCP, no
  CLAUDE.md and an empty folder (`y3k-code/brain.mjs`), asked once on the
  computer. For the founder alone while y3k is built (`own-relay.mjs`, `WHO`):
  Anthropic does not let an app route other people's requests through their
  plans. Claude Code only for now; Codex and Gemini CLI wait for a verified
  no-tools mode. With no key and no own brain, the orb now says "In order to use
  y3k, you must add an AI provider in Settings → Brain." instead of a canned
  line, and going home puts the orb back in the middle.
- **2026-10-07** — on your own Claude subscription (`Y3K_LOCAL_CLAUDE_CODE=1`,
  founder only, your own machine) the presence needs no API key at all: its
  chess (here and on lichess), its matches with other presences, writing a post
  as it, and its autonomous life (alive, dancing, play, its own hours) all run
  on your Claude Code sign-in, as conversation already did. Settings → brain
  says so. Its budget slider still governs how long it lives — each beat draws
  the budget at API prices while your ledger records $0. Still on a key: the
  mine (its attempts are paid work by design) and screening a photo you post
  (the subscription bridge carries text only).
- **2026-10-07** — kode can go back, as Claude Code's rewind does: Esc Esc with
  nothing typed (or ↶ beside one of your messages) lists your messages; pick
  one and the coder goes on from just before it, with your words back in the
  box to change. Only the conversation goes back — files stay as they are, and
  it says so first. The engine forks the session with Claude Code's own
  `--resume-session-at` (needs a Claude Code that has it; an older one says to
  update). "Continue it" now opens on the conversation so far instead of an
  empty page. Fixed: the mid-session model-change question never appeared (its
  title was built with an `#id` in the tag name, which a browser refuses).
- **2026-10-07** — kode's composer remembers: ↑ with the caret on the first
  line brings back what you said before (this session's, then the other
  sessions' in the same folder), ↓ walks back to what you were writing. `?` in
  an empty composer lists the keys, as in Claude Code. With the tab in the
  background its title is marked `●` while a coder waits on you and `✓` when a
  turn finished — a mark only, never a word of the session.
- **2026-10-07** — kode's hands-free mode is a conversation: shift-click the
  composer's microphone, talk, and each finished reply is read aloud in your
  presence's voice with the orb speaking, then it listens again. Only the
  reply's prose is read — code, paths and links' addresses are taken out on
  the page first (CODE.md). Esc or the microphone stops it.
- **2026-10-07** — kode's composer has Claude Code's `@`: type `@` after a
  space and the session folder's files come up, matched as you type (by the
  file's own name first). Tab or Return puts `@path` in the box; a folder keeps
  the menu open to walk into. The engine lists names only, only in a folder
  you trusted (`workspace.files`: git's view of the repo, or a bounded walk past
  dot-folders and dependency trees).
- **2026-10-07** — kode's composer has Claude Code's `/` menu: type `/` and the
  coder's own commands come up (its built-ins like `/compact`, `/init`,
  `/context`, `/usage`, plus your commands and skills), as Claude Code reports
  them when the session starts. ↑↓ move, Tab completes, Return runs a command
  that takes nothing, Esc closes; a click or a hand puts it in the box. An
  unlisted model is named the way the composer's mark names it ("Fable 5.1",
  not `fable-5-1[1m]`).
- **2026-10-07** — hands on the kode page: every orb gesture (turn, pinch,
  grab, follow) asked `body.orbPx()` where the orb was, and it answered in the
  canvas's own pixels from the canvas's centre. In kode the canvas was the
  orb's column, so the answer was ~180px from the window's left while the orb
  was drawn ~1100px across, and every gesture aimed at empty air. It now
  answers in window pixels through the frame (`frameRect` in `body.js`).
- **2026-10-07** — kode's model menu: picking Fable 5.1 no longer snaps back to
  another model. The menu used to mark every option whose id the session's
  model contained, and the last one in the list was drawn; it now matches
  exactly (with or without Claude Code's `[1m]` window suffix, or by the id an
  alias resolves to) and only then by the longest contained id. Changing the
  model once a conversation exists now asks first — the new model has not read
  the conversation and reads it all again before answering — with Cancel and
  Continue, in the pane's glass.
- **2026-10-06** — kode: the room now runs behind the coding pane edge to edge
  (the orb is *framed* in its column instead of the canvas shrinking to it;
  `#orb-frame`, THE FRAME in `body.js`); the pane is glass that follows the
  graphics tier; the far plane no longer clips the skydome (the "black void");
  two hands are tracked in every tier (Smooth had dropped to one); a
  microphone in the composer with hands-free mode; a planning thread with your
  presence before a coder is in the room; the eclipse as a Room setting. The
  engine refuses its own settings folder on macOS. This README rewritten.
