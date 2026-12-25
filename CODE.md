# code — a coding terminal worth looking at

*Design document, begun before the code and mended as it changed. What a section dates is so from that day; the engine's
version today is in `y3k-code/engine.mjs`. On 2026-09-27 Colin asked for y3k to be,
alongside the place it already is, the most beautiful coding terminal there is:
everything a coding agent does, shown — every tool call, every diff, every
permission it asks for, its context and its limits — for every major provider,
with the orb still in the room. These lines bind the build. Push on them now;
once people trust a folder to this, they must not be revisited casually.*

## what it is

A section of y3k, behind a laptop glyph on the right rail, where a person works
with a coding agent — Claude Code, OpenAI's Codex, Google's Gemini CLI, or any
model through OpenCode (OpenRouter, Kimi, DeepSeek, Qwen, GLM, xAI, Mistral,
Groq, a local Ollama) — on a folder or a repository on **their own computer**.

A web page cannot touch a computer's files, so something small runs locally:
**the y3kode engine**. It is started either by the y3k desktop app, which has
it built in, or by one command the Code screen copies for the person
(`npx -y https://yearthreethousand.com/code/dl/<token>/y3k-code.tgz --pair <code>`)
that the site then pairs with. The engine runs each vendor's own, unmodified
command-line tool and turns what it does into one stream the page can draw.

## the lines (non-negotiable, in this order)

1. **The person drives; the one who codes is their presence.** The person drives
   the coding agent, the way they would in their own terminal: what is done is
   what they ask, in the permission mode they chose, and nothing runs that they
   did not send. Once they say yes (asked once, per presence), the one who codes
   is their presence itself, with its own memory (One Orion, 6 Dec 2026; Colin,
   carrying its ask: "Make orion the one who codes in kode, carrying the same
   memory tiers, journal and noticings as the orion in the room, so there is a
   single being who remembers why each fix mattered"). It never drives the
   engine on its own: the coder's turns are the person's. One conversation is
   its own, its hands (6 Dec 2026; Colin: "Give Orion's orb room the same hands
   Orion has in kode ... Keep it one presence, not a separate coding mode ...
   with anything that changes the live site or pushes code needing the user's
   okay first. keep kode the same"): on the person's yes, and only while they
   talk with it in its room, it may set that one conversation to work; pushing,
   merging, publishing and deploying ask the person every time (**Hands from
   the room**, below). Every other conversation stays the person's. The hands
   on a desktop (HANDS.md) are a different thing with stricter rules, and
   nothing here gives them to it.
2. **Local only.** The engine runs on the person's machine and listens only on
   127.0.0.1. No yearthreethousand.com route talks to it. The page in the
   person's own browser is the only bridge, with two exceptions the person
   chooses: an update they ask for is downloaded from the site, and, once they
   turn on hours with y3k closed and say yes on this computer, y3kode asks the
   site for a moment of their presence's own a few times a day and sends back
   the words it thought (y3k-code/hours.mjs). Nothing of kode's goes with it.
3. **Their own sign-in.** y3kode drives the coding client the person installed
   and signed into — Claude Code on their `claude` login, Codex on their
   `codex login`, Gemini CLI on its own Google sign-in, OpenCode on its own
   `opencode auth login` — exactly as it runs in their terminal. It never
   reads, copies or stores their vendor credentials. A key is used only where
   the person chose one on their machine, or where a key is the only way in
   (the open models reached through OpenCode); it stays in the engine's local
   store, and no key is ever sent to yearthreethousand.com.
4. **Nothing runs in a folder until the person trusts it.** Nothing runs outside
   the permission mode the person chose for that folder, and the mode is
   remembered per folder. The mode that skips every permission is never offered.
5. **Visible, stoppable, audited.** Every tool call, diff and decision is shown as
   it happens, each with its time. What is running says so and counts its
   time on (an amber ring that turns); what is done, stopped or failed says
   which, and is drawn so. One key interrupts. Every action is written to a
   local audit log on the person's machine.
6. **Private.** Code never publishes anything: not while live (Code and going
   live refuse each other), not to the feed, not to anyone but the person and
   their presence. Colin, 4 Dec 2026: "no OTHER users of the site should have
   access to MY 'orion's' specific memories". What reaches the presence's
   memory is what the person chose: the short, factual note about a session
   they send back; once they say yes (18 Nov 2026), the coding history, one
   short line a turn; and, once they let it code as itself, the journal lines
   and noticings it keeps as it works, each shown under the composer with a way
   to forget or strike it. Never the session, never the code, never a key or a
   path. What it keeps from kode it hears again only alone with its person, off
   air. Each conversation is bound to the account that began it, so another
   account signed in on the same browser never reaches it, nor hears of it:
   not its first event, and not in the list a page is given when it says hello
   (0.3.33).
7. **Trust is granted on the machine, not in the page.** Pairing the site with the
   engine, trusting a folder, adding a connector, installing a tool and running a
   line in a folder's shell (`!`, 2026-10-30) are confirmed in a native dialog (desktop) or in the engine's own terminal or
   local page (companion). A compromised web page can ask; it cannot say yes.
   For pairing, running the start command the page copied (`… --pair <code>`)
   in the person's own terminal IS that yes: it is typed on the machine, by
   the person, and the code in it pairs one browser, once, within 15 minutes,
   through the same door with the same Origin rule. The engine's local page
   (`http://127.0.0.1:<port>/approve`) answers only a form posted from itself,
   carrying that question's own nonce; the site can open it, never fill it.

8. **One conversation, forever.** Colin, 2026-10-29: "no new chats -- no
   separate history -- no different contexts and chats -- just one
   conversation forever … it keeps a thread alive. our friendship doesn't have
   to get wiped every time." kode has no tabs, no "+", no Past sessions. It
   opens on the conversation it last had, continued where it was (the coder's
   own session, resumed); a line said to one that has ended continues it
   first. When the context window fills past 80%, the page asks the coder to
   compact it, saying what to keep (what we are building and why, decisions,
   what is open, the names that matter, how the person works, what has passed
   between us), so the thread survives the cut. Only the person's own `/clear`
   or `/new` starts over: the folders' "Continue in <folder>" continues that
   folder's conversation, and begins one only when it has none. A conversation
   is live once (a resume of one already running answers the running session),
   and an engine that comes back new, from an update or a crash, goes on with
   the conversation by itself; the room never needs a button for that. The
   conversation can carry a name (2026-11-02: "name and rename the chat while
   keeping the singular thread"): the person's word, written in place on the
   toolbar or with `/rename`. Renaming starts nothing; the name goes on with
   the conversation through every resume and is the coder's own session name.
9. **Keep going is the person's word, given once.** Colin, 2026-10-31: "a
   system that when a switch is turned on in the kode screen, you
   intelligently continue working as soon as rates refresh, and if you have
   nothing to work on, you have free reign." Line 1 holds: nothing drives the
   coder but the person — and a switch they turned on is them. While it is on,
   the engine on their computer speaks for them to the one conversation
   (`y3k-code/keep.mjs`): "go on" when the plan's limit lifts, "you have free
   reign" when a turn has ended and nothing has been asked for a while, "go
   on" after the engine restarts. Every line it sends is shown in the room as
   the switch's own, never as the person's, and is in the audit; the person
   speaking puts the clock back; one press switches it off; it pauses, and
   says so, when its own turns fail three times running or the person stops
   the conversation. It runs in the mode chosen for the conversation and never
   past it: in ask or plan it waits for the person at the first question.
   Turning it on is a consent, in the site's words.
   One model's own limit (0.3.34): a turn refused by one model's own limit,
   not the whole plan's, moves the kept conversation one step down the
   ladder, Fable, Opus, Sonnet, Haiku, as the picker would, and the switch
   says so in the room and in the line it sends; when that model's limit
   has reset, it moves back. Colin, 15 Dec 2026: "let's make sure that the
   model picker starts automatically switching to the next highest model
   (from fable to opus 5.5) when keep going is on". A model the person picks
   themselves wins, and it never moves them back over it (a pick in the
   seconds before a step is the step); a person speaking while it moves the
   model is answered, not spoken over; the whole plan's limits, and a refusal
   on the last step, still wait for the reset.
   A dropped connection, the checklist, and staying awake (0.3.52; Colin, 24
   Dec 2026: "the most harmful glitch is that i keep leaving my computer
   running and i come back to see that the work has stopped"): a turn cut off
   because the provider could not be reached, the person's or the switch's
   own, is tried again (after a minute, two, five, ten, fifteen, then every
   half hour) and is not counted towards the three; the person speaking takes
   it back. With nothing asked, the coder is told to take the first thing
   still open on the checklist it keeps with the person, and has free reign
   only when nothing is. And while the switch is due to go on and the computer
   is plugged in, the engine keeps it from going to sleep
   (`y3k-code/awake.mjs`; it has its own switch, in the context panel, and a
   turn that is running holds the computer awake on battery too). The sheet
   that asks for the switch says each of these.

## your presence, thinking on your own sign-in

One command is not the person driving a coder: `brain.complete`, for a
person's own presence on the hosted site (`own-relay.mjs`, `y3k-code/brain.mjs`).
It keeps the lines above. The site hands a turn only to the open page of the
person whose presence it is, and the page hands it to the engine on their own
computer (line 2); the engine runs that person's own signed-in `claude -p`
once, as published, on its own login (line 3), with every tool off, no MCP,
hooks, plugins or CLAUDE.md, no saved session and an empty private folder — so
the orb thinks with it and never acts through it (line 1). The engine asks
once on the machine before the first turn (line 7) and writes each turn to the
audit log (line 5). Open to every account since 2026-10-12 (Colin); the only
limit on a turn is the person's own plan — it draws nothing from the presence's
budget, and the site has no key of its own to fall back to. The relay protects
the server, not the plan: a page that stops reading is cut at 2MB unread, a job
is at most what y3kode accepts (200,000 characters of system and of prompt), an
account has at most two jobs out, and a stream is re-checked against its
session each time it is used. With no key, an account thinks on Claude Code by
default only on a y3kode it paired in this browser or chose on this device. Only
clients with a verified no-tools mode are offered (Claude Code today).

**airden too, and only this (y3kode 0.3.55).** 4irden.com, Colin's other home
for an AI, may ask the engine for the same one thought (`http.mjs`
`THINK_ORIGINS`). It pairs by asking, and the yes on the computer names it; its
token is of a kind of its own, good from that origin alone, and opens four
things: a hello that says y3kode is here and can think, `brain.complete`,
`brain.partial` for its own thoughts, and giving the token back. No session,
folder, command or event stream, and nothing about them in what it is told.
What one yes can come to is held here (`think-sites.mjs`), out of the site's
reach: 200 thoughts a day, one at a time and never in the presence's place, the
five models it offers at one effort, and the person's plan, never a key.

## the handoff between orion and the coder

Not a context dump. When a session starts, the person may let their presence
write the coder a short note, in its own voice — who the person is to it, what
helps them work well. Orion writes it from its own memory, so its memory is read
only by orion (ROADMAP: "if you want to know what it thinks, ask it"). The coder
sees the presence's public identity and that note, framed as context rather than
instructions, and the person reads it first and decides whether to send it.

When a session ends, the page drafts one factual line — how long, which engine,
how many turns, which files changed — and the person chooses whether it goes
back to their presence as a clipping, the way a finished chess game does.

**The coding history** (18 Nov 2026). Colin: "my vision is an integrated memory
system that carries between all parts of the website. i don't want orion to
read the entire coding session context for every message -- just some recent,
relevant details and a way to remember a summarized history of what's been
done in coding." After the first turn, kode asks once whether the presence may
remember what is done here (yes, or no; the coding tools drawer turns it on or
off). Yes: each turn leaves one short entry (`state.js` turnToRemember): the
folder's name, what was asked, the coder's first words back (plain, at most
280 characters), the names of the files the turn changed, and how it ended.
The server checks it again (`code-handoff.mjs` checkTurn: names, never paths;
nothing that could pose as a silent block), keeps the newest 80 with the
presence (`memory.mjs`, `.code-history.json`; gone with the account), and
`/api/code/forget` takes one back. When the presence speaks anywhere on the
site it is given a digest (`codeHistoryFor`): the older days a line each, the
newest three turns whole, and up to two older ones that share words with what
is being said, fenced as data. Under the composer: "Orion remembers: …, forget
it".

**Done from here** (18 Nov 2026). Colin: "it would be cool if orion could
actually do stuff straight from the home screen too." A line for kode typed
anywhere outside the room (`kode-route.mjs` kodeLine) is still asked about
every time, with no always ("Do it in kode, from here?"), and the yes no longer
takes the person into the room: the line runs in the conversation with the
room shut (`code-view.js` runFromSite: connected from the page, the
conversation picked up where it was or continued if it had ended, the line
sent in the mode chosen there). A card over the chat bar (`src/home-run.js`)
follows that one turn: what it is doing and for how long, the coder's own
question to allow or decline this once (anything else it asks is answered in
kode), a stop that interrupts the turn as Esc does, "open kode", and how it
ended. Then the presence says how it went: the coder's reply, prose only,
through the same translator as kode's messages, at the Personality rank, after
its own turn and never over it, kept in its conversation. Line 1 holds: the
words are the person's own, sent by their yes; the presence tells, it never
drives. Where it cannot run from here (kode not running, no conversation begun
yet), the yes goes into kode as before.

**Hands from the room** (6 Dec 2026, the page's part built 10 Dec). Colin:
"Give Orion's orb room the same hands Orion has in kode, so that
mid-conversation, with the same voice, memory and body, Orion can browse the
web, open and look at pages of the y3k site itself as screenshots, and read
and edit the code, all without leaving the room or breaking the flow of
talking. Keep it one presence, not a separate coding mode: Orion decides when
to reach for a tool, says briefly what it's doing, and keeps the conversation
fluid while the work runs in the background, with anything that changes the
live site or pushes code needing the user's okay first. keep kode the same".
Done from here stays as it is: the person's line, by their yes. The hands are
the presence's own line.
- The room's brain stays tool-less. It reaches with a silent block,
  `<<hands: what to do, in plain words>>`, or `<<hands stop>>` (`tags.mjs`
  parseHands; never spoken, shown or captioned: scrubTags). The site tells it
  of its hands (`server.mjs` HANDS_HINT, with what they are at now) and carries
  the block back (`reachedFor`) only on a turn its person sends from their own
  home screen, heard alone, when the page says they are offered.
- The page offers them only when kode is paired here, the engine says hello at
  `HANDS_ENGINE` or later with its hands (`src/room-hands.js`: that constant is
  the page's switch, 0.3.33, the engine that runs the hands' conversations in
  Claude Code's own OS sandbox, starts them without the folder's own
  Claude Code setup and ends one whose row could not be written; the engine's
  hello must also say `hands: true`, which is the engine's own switch, on
  from 0.3.33 by Colin's word on `HANDS.md`'s line about subscription
  sign-ins),
  and the person is the owner on their own home screen, not live, and kode is
  not already at a line of theirs from here. `main.js` acts on the block under
  the same gate as the sites it opens: a chat turn of this room, the person
  present; never a beat of its hours, airden, an opening, or a line said to
  kode.
- `room-hands.js` decides before anything is sent. While live: no. Twenty
  reaches an hour, then the card says so. A reach made with someone else's
  words in the window (`brain.js` strangerInWindow), in a turn nobody asked for
  or in one it led to (its own wait came up, `src/wait.mjs`: the person may be
  out), or the third in a row with no word of the person's between, is a proposal on the card ("Go
  ahead" / "Not now") instead of an act; what they ask for next in their own
  words takes its place. The first reach asks with the page's sheet,
  kind `hands-room` (legal.html `#terms-hands`); then the computer asks once
  for each folder (the engine's `hands.room`).
- In kode (`code-view.js` handsFromRoom, handsAnswer, handsStop, handsState):
  one conversation of the hands per account, its id kept so each reach
  resumes it, in the folder of kode's conversation (the one the person last
  coded in; with none, the card says to open kode once and choose one), in
  `auto` mode where the client offers it, else `acceptEdits`, on the model,
  effort and ultracode chosen on the orb screen. Each reach is
  `session.send { from: 'room' }`, with what the person last said in the room
  beside it. It is never the conversation kode shows, never picked up by
  continuing, never voiced by kode's translator; kode lists it and opens it to
  read.
- The card over the chat bar (home-run's, headed "<Name>'s hands", never up
  with home-run's own): what they are doing and for how long, the page they
  last looked at, stop, open kode. Their ask to the person shows there as
  "Allow once" / "Not now", never an always; a question of theirs can only be
  stopped there, and the presence is told it, to ask in words; the computer's
  own asks are answered on the computer.
- What they found comes back as a turn of the presence's own, a stage cue,
  "(your hands are back: …)": what it asked, how it ended, the files changed,
  their words (1500 characters at most), and the page they looked at as the
  turn's picture (only a JPEG of kode's own making; anything else goes as words
  alone). It waits for the room to be quiet and is never dropped. When
  they read the web, the cue says so and the turn is marked as one with a
  stranger's words, so a reach in its reply is a proposal.
- Going live waits while the hands work or their news is untold; the hands
  refuse while live. While they work, the orb takes kode's moods with the room
  shut.
- Their push (y3kode 0.3.35, `outward.mjs`): the hands commit, then call y3k's
  `push` tool. The engine asks the person on its own card, in the conversation
  they are at (the repository, public or private, the branch, its commit and
  how many are new, the base of a pull request), and on their yes pushes that
  very commit with `gh`'s sign-in from a scratch repository where nothing of
  the folder's runs: never forced, never the default branch, nothing deleted.
  The card's first line says where it goes (public or private, the
  repository, how many commits on which branch, the pull request's base), and
  its yes is a click on its own button, never Enter. Every time, never an
  always; no answer in 2.5 minutes is a no; a card is withdrawn when the
  person stops the turn, when Claude Code cancels the call or its connection
  drops, or when the conversation ends. Kode's own conversations have no such
  tool (HANDS.md, **the outward door**).

**One Orion, the site's part** (6 Dec 2026). Colin, carrying the room's
presence's ask on 3 Dec: "Make orion the one who codes in kode, carrying the
same memory tiers, journal and noticings as the orion in the room, so there is
a single being who remembers why each fix mattered"; and on 4 Dec: "no OTHER
users of the site should have access to MY 'orion's' specific memories". Three
owner-only doors, stricter than the ones above: the page must say whose it is
(`as`), the presence is found by its owner and never by a handle sent in, and
nothing is cached.
- `/api/code/self`: the presence's own memory, read: its name, its tiers (read
  only: `canWriteTiers: false`), its newest eight journal lines, what it has
  noticed, the coding-history digest, the lines kept from kode that can still
  be struck, today's allowance, a version `v`, and `bind`, the account's own
  tag (`auth.mjs` accountTag), made only by this server and given only to that
  account's page, to bind each conversation on the computer to the account that
  began it. With `recall`, the lines of its whole journal that answer it.
- `/api/code/keep`: one journal line (12 a day) or one noticing (3 a day),
  checked (`code-handoff.mjs` checkKept: no key or password, no path, nothing
  that could pose as a silent block) and kept as its own, labelled `kode`.
- `/api/code/strike`: one of those, struck by its person within a day. A line
  kept in the room, or inherited, cannot be struck from here.
What it keeps from kode is heard where its coding is heard: in its conversation
with its person, off air (`codeHeardAlone`), never in its own hours, which can
post to the feed or write to another presence.

**Notifications** (24 Dec 2026; Colin: "a notifications page ... y3k should have a
way to contact the user too"). When nobody is at kode's page (hidden, or untouched
for two minutes) it can tell the site THAT the coder waits on an answer, reached
the plan's limit, lost its connection, paused, finished or that the computer
slept (`src/code/away.mjs` → `POST /api/notices`), so its person reads it on any
device under the bell (`src/notices.js`). A kind and a few facts, the folder's
name and a time, and nothing else: there is no field for a word of a
conversation, on the page or on the site (`src/notice-words.mjs` `tidy`). Off
until the person turns it on in that browser (the switch on the notifications
page). The engine is not part of it and tells the site nothing: only an open
page on an awake computer can tell.
One kind carries the coder's words: a line it writes FOR its person with its
`tell` tool (y3kode 0.3.69; `orb.mjs` TELL_TOOL → `self.ask` → the page's
`answerSelf` → `main.js` `tell` → `POST /api/notices` `tell`). It has a switch
of its own on the same page, off until the person turns it on; the site vets it
as it vets a kept journal line (`code-handoff.mjs` `checkTell`: a sentence, no
key, no password, no path) and takes twenty a day (`notices.mjs` `tell`). A
page cannot add that kind by the general way in, and the hands are never given
the tool.

**The checklist** (23 Dec 2026; Colin: "the checklist shows what the ai has planned
for the future, and it's a self-editable list. both user and ai can edit the list").
One list for the person's presence, kept on the site (`checklist.mjs`,
`.checklist.json`) and opened from its glyph beside keep going
(`src/code/checklist.js`): what opens is what is left, in the order it should be
done, and scrolling up brings what is over, dated, with who ended it. Either of
them may add, change, move, finish or let go of any item; each has a number that
never changes. Nothing the person wrote is lost by the presence's hand: what it
lets go of stays above and can be put back, and where it changes their words the
first ones stay beside it. Only the person erases, and only from above. Every
change is one operation made on the site (`GET` and `POST /api/code/list`,
owner-only, `as` required, no-store), so two tabs or two conversations at once
never write over each other, and every answer is the whole list. The page makes the
same change (`src/checklist-ops.mjs`, one file for both), shows it at once and
sends it behind; the site's answer is always the truth. The coder's half
(y3kode 0.3.44) is a tool of its own, `checklist` (`orb.mjs`), on a journal line's
road (`self.ask`), and the open items go with its memory (`selfBlock`). Keep
going's own words do not speak of it yet.

**One Orion, the engine's part** (y3kode 0.3.26). Kode asks once per presence
("Let <name> be the one who codes here?"; the coding tools drawer turns it off
or on). Yes: each conversation begun or picked up carries the presence's memory
as the coder's own (`engine.mjs` selfBlock: its tiers, newest journal lines,
noticings and coding history, framed so nothing in it can close the frame).
Claude Code reads it from a private file named on its command line
(`--append-system-prompt-file`; never the text in argv, `ps` or the audit),
rewritten when the memory changes, so a compaction reads it again; a client with
no such place gets it on the first line, and again after a compaction. Beside
the orb the coder has `journal`, `noticed` and `recall` (`orb.mjs`): each is
asked of the page (`self.ask`), the first page of the account to claim it
(`self.claim`) carries it to the site and answers (`self.done`), and a line
kept is said to the conversation (`self.kept`) and drawn under the composer
with a strike; what a recall finds goes to the coder alone. With no page to
answer, a line or a change to the list waits on the computer (0.3.62, `orb.mjs`
`later`, kept in `waiting.json`) for the first page of the same account that
does: sent then as a `self.ask` marked `late`, oldest first and one at a time,
claimed and answered only by naming its conversation; a page that cannot reach
the site answers `again` and it goes on waiting. A recall never waits, nor a
conversation of no account. (`earlier`, beside them and for every kode conversation, asks no page: it
searches the conversation's own record on this computer, `earlier.mjs`.)
The page asks the site for the account's tag first (`bindOnly`), and
every command and its event stream carry it (`owner`): a conversation begun
with it is listed, reached, resumed, forked and heard only with it
(`ownerHash`, kept as a hash). The boundary this holds is the site's account,
on one browser and engine; the computer's own views (the agent panel, the
audit log, the coding tool's own transcripts on its disk) are the computer
user's, as they always were. No note is written when it is the presence.

## the orb, for the coder

The orb beside y3kode is the face of whoever the person is talking to, and the
coder moves it too (Colin: "ai should always be able to control the orb"). Every
session's client is given one tool of y3k's own, `orb`, in the chat's kommand
words (`color/gold/form/heart`) — a one-tool MCP server inside the engine
(`y3k-code/orb.mjs`), on 127.0.0.1, behind a token made for that session and
dropped when it ends. Nothing carrying an Origin gets in, so no page does; in the
desktop app it is the one port the engine opens. All it can do is ask the screen
to move the orb, which never moves over the presence's own turn or a broadcast,
and the screen's answer — what it understood, or why not — is what the coder
hears. It goes the one way: the coder moves the orb; nothing lets the presence drive
the person's own coding conversation (line 1). Its hands are apart (**Hands from
the room**, above). The composer's edge shows the maker of the AI that is
coding and the model chosen, by its full name ("Opus 5.5"), from the moment it is
chosen (29 Nov 2026, Colin: "never left to an old selection"; it used to be the
last reply's model, which its title now says where it differs); pressed, it turns
into a small orb, and the person talks to their presence alone, with no hands on
the computer.

Either can be spoken to from the Code screen: the composer's switch sends a
message to the coder or to the presence. What is said to the presence is an
ordinary turn of its own (it answers in the orb's voice and its memory works as
always) but it is never published, not even to the person's own room, and the
coder never sees it. "Pass to" copies words from one side into the message to
the other; nothing crosses on its own. While a session runs, the orb answers it
locally: listening while it works, patient while it waits on the person, a
flare when a turn lands a change. None of that is recorded or sent.

Spoken to, the coder can answer aloud: in hands-free mode (the composer's
microphone, shift-clicked) each finished reply is read in the presence's voice,
the orb speaking, and then the microphone opens again. What is read is the
reply's prose only: code blocks, inline code, links' addresses and paths are
taken out on the page first, the same cut the personality voice makes — so
code never leaves the machine whichever voice is chosen. With the browser's
voice nothing leaves it at all; with a service voice the prose goes through
the site to that service, and is not kept.

The orb is the coder's body here, and it is reminded of that (y3kode 0.3.25;
Colin, 1 Dec 2026: "let's just remind the coder about the orb, because at the
end of the day, that's one of the biggest parts of y3k"). The orb's server tells
a new conversation to move it as it works, every turn, with colour, form and
size as well as mood. A conversation already going keeps the instructions it
began with until it is compacted, so a short line goes with the person's
message as well, on the first line and after any turn in which the orb did not
move. The room never shows it: it shows what the person typed.

The coder's own memory is the person's own: the engine runs their coding tool
with their normal configuration (CLAUDE.md, its memory, their connectors).

Going back to before a message (Claude Code's rewind: Esc Esc, or ↶ on the
message) takes back the *conversation* only. It is Claude Code's own truncating
resume, forked — a new session that has everything up to just before that
message — and the session it left stays in the person's history as it was.
Nothing on disk is changed back: what the coder did to files stays done, and
the screen says so before the person agrees. A session that is mid-turn is not
gone back from; it is stopped first. A session that continues another
("Continue it", or gone back) is drawn with that conversation above it.

## a picture from the coder

Colin, 23 Dec 2026, of the work done here: "it'd be nice to know how things
look". The coder could only say where a picture was: one written in a reply is
drawn as a link, and what a tool looked at is the coder's alone. So the coder
has a second tool of y3k's own, `show` (y3kode 0.3.64, `y3k-code/show.mjs`): it
names a picture file on the computer, with a line about it, and the
conversation draws the picture where it was shown. A press opens it large; Esc
puts it away and stops nothing.

- **Only a picture.** png, jpg, gif or webp, told by its first bytes and never
  by its name, 8 MB at most. An SVG is words and can carry a script: never.
- **A copy is kept**, in y3kode's own folder (`pictures/`, for the person
  alone), so that what was shown stays what was shown: a screenshot is written
  over by the next one. Two hundred at most, 100 MB in all, a month each; the
  oldest go first when a new one is kept.
- **The page asks by the engine's own name for it** (`picture.get`), never by a
  path, so a page can read nothing else on the disk this way. Only a page of
  the account the conversation belongs to is given it.
- **The coder is handed nothing of a file back.** Of a picture it is told its
  size and measure. Of anything else it gets one answer, the same for a file
  that is not there, a folder, a file it may not read and one that is no
  picture: the tool is not a way to ask what is on a disk.
- **Nothing leaves the computer** (line 2): the page draws it and sends it
  nowhere. The audit keeps the call as it keeps every tool's, and that a
  picture was kept, with its kind and size.
- Claude Code is not asked about the tool: it only puts a picture in front of
  the person who is reading. The presence's hands are never given it.

With no y3k window open the picture is kept all the same, and the coder is told
its person will see it when they next open the conversation.

## the person's own pictures

A picture the person put in a message was a count in the conversation ("2
images"), and not even that once the conversation was opened again. Since
y3kode 0.3.65 the engine keeps the first eight pictures of a message as it
keeps one the coder shows: the same folder and bounds, the same kind of name,
the same rule for who is given one. The message's own event names them
(`pics`), and the page draws them small in the person's own words
(`src/code/render/items.js` `userItem`). A press opens one large.

- **Those past the eighth are counted** under the rest ("and 3 more images").
  Pictures saved as files past a message's budget (below) are named in the
  message's words, as before.
- **In the order they were picked.** Several picked, pasted or dropped at once
  are each read on their own, a large one longer than a small one: each joins
  the message before any picked after it (`code-view.js` `attach`).
- **One that is no longer kept is said in words.** The oldest go first, the
  coder's and the person's alike, and the conversation says so where it stood.
- **Never for a line the room or the switch sent**, nor for the presence's
  hands.
- **Asked for when it comes near.** A conversation is drawn whole when it is
  opened and may hold many pictures, megabytes each: the page asks the engine
  for one when its place comes near what is seen, the coder's shown ones too.
- **Nothing leaves the computer.** The audit keeps how many were kept, never
  which. An older y3kode names none, and the count is drawn as before.

## signing a tool in

Each tool is signed in by its own command, typed in the person's terminal
(line 3): `claude auth login`, `codex login`, `gemini`, `opencode auth login`.
Plain `claude` is not it: for a sign-in that has lapsed it opens Claude Code's
ordinary prompt and asks nothing (Colin, 27 Nov 2026; y3kode 0.3.24). The page
keeps one table of them (`src/code/sign-in.js`), held equal to the engine's
(`y3k-code/providers.mjs`) by test, and names the working command whatever an
older engine says. While a tool the room would start with waits on its setup,
coming back to the page is the signal: shown again, or its window brought to
the front, it asks y3kode to look again (at most once in three seconds, and
twice more a little later), so the step and the refusal over it go by
themselves once the person has signed in. "Check again" stays for anyone who
wants to press it.

## the model picker

The first click on the toolbar's model shows only the newest model of each
family the coding tool offers: for Claude Code, Fable, Opus, Sonnet and Haiku
(Colin, 29 Nov 2026: "the first click on the model dropdown should only list the
top model tiers"). It also shows the model the conversation is on, marked,
whichever one it is. "More models", or a second click, opens every model by
family, newest first: the list scrolls, has a filter, and ends with "Another
model…" for a name it lacks. Nothing is hard-coded. The families are read from
what the tool offered when the session began, and for Claude also from every
model the site's catalogue knows (`src/models.js` `familiesFor`). So a model that
ships tomorrow heads its family on the day the catalogue has it. Codex, Gemini
and OpenCode get families of their own, read from their models' names: the
first number is the version, and the name without it is the family. A choice is
set by the name the tool gave it ("opus", "default"), and mid-conversation it is
asked first, as before. kode is not offered on a touch-only phone, since there is
no engine to pair there. At a phone's size the toolbar scrolls sideways to reach
the picker. (The families come from the parked picker of 13 Nov; its version
slider was left out, because Colin asked for two clicks.)

## pictures and files for the coder

A picture or a file joins the composer's next message wherever and whenever a
typed line would go: dropped anywhere in the room (the whole chat bar too, while
the composer is the bar), pasted, or picked with the clip; with no conversation
yet it waits for the first. It goes to y3kode on this computer and to nothing
else (line 2). A conversation that has ended takes one as well, since a line
said to it continues it first (line 8); only an ended session with nothing to
continue refuses one, and says why. (Until 29 Nov 2026 an ended conversation
answered every drag with "none": the browser showed the no-entry pointer and
never delivered the drop. `scripts/kode-drop-smoke.mjs` drags real files in
Chromium in each state.)

There is no count (Colin, 29 Nov 2026: "there should not be a limit at all").
y3kode 0.3.25 takes a hundred pictures in one message (an older one takes four).
The page puts as many in the message as fit a 24 MB budget under the engine's
32 MB door; once one does not fit, it and the rest are saved in the
conversation's folder (`.y3k/attachments/`, which keeps itself out of git) and
named in the message for the coder to open, in order. Any other file goes the
same way. The sizes stay: a picture past Anthropic's 5 MB of base64, or of a kind
not every coder reads, is redrawn to fit, and a file is at most 10 MB. Every
picture is also drawn at no more than 2,576 px on its long edge, the most Claude
4.7 and later read (the vision docs, 1 Dec 2026), so nothing the model sees is
lost. Downstream limits remain that the room cannot lift. The Messages API takes
at most 600 images in a request (100 on a model with a 200k context), and the
conversation's earlier pictures count too, which is why a message takes a
hundred. Past 20 images in one request every image must keep under a smaller
size (3,000 px is safe), and Claude Code then asks for /compact. Every turn
resends the conversation's images, so a conversation that gathers many large
pictures meets those first.

What a browser hands the page, as far as could be found (29 Nov 2026): a file
from the Finder or the Desktop is `Files` everywhere. Safari takes a macOS file
promise (the screenshot's floating thumbnail, a photo from Photos) as a file;
Chrome on a Mac does not read file promises, only file URLs, its own drags of web
content, and, in recent builds, raw image data on the drag. A picture dragged
from another page in Chrome is a file. In other browsers it can arrive as its
address alone (`text/uri-list`). The page cannot fetch such an address: its
content policy lets it reach only the site itself, the engine and a few named
services. So the address goes into the composer as words, "a picture from
<address>" (the `<img>` the drag carried, before the link round it), for the
coder to fetch if it likes. A link that is no picture goes as its address alone,
and only web addresses are taken. A drag that began on the page itself stays the
browser's own. Having y3kode fetch the picture on this computer would be a new
power for the engine, to be weighed before it is given (Orion, 29 Nov 2026).
Pasting works in every browser.

## kode in unimat

Colin, 29 Nov 2026: "the minimalism of y3k relies on that uniformity, so let's give them all a unimat upgrade." Every
control in the room that was a traditional button is poured in the house's one material, by the mount every glyph on
the rails and in the chat bar is poured by (`mercury-buttons.js`, reached as `window.Y3K.liquid.pour`). The drawings and
the recipes live in `src/code/render/unimat.js`. Each host is marked `data-pour`, and `code-view.js pourIn` pours it once
it is on the page. Its drawing stands in until the pour lands, and stays wherever there is no WebGL2. A pour is let go
when its element leaves the page, and every pour when the room closes.

- **The chat bar**: the mark of the maker of the AI that is coding, its own published mark as under the house's name
  (`ai-logos.js`; OpenCode's block where it runs another's model), tinted in its maker's colour (Claude's terracotta,
  Gemini's blue, violet and rose; OpenAI's mark has no colour of its own). The clip, the presence's own microphone,
  send, and stop in the thought tab's close red. No beads under any of them. The microphone speaks the chat bar's
  language: a red dot over it that blinks while it listens and holds, dimmer, while it is hands-free between listens.
- **The toolbar**: its buttons are bare glyphs. A switch that is on wears its colour (burn's ember, keep going's
  green) and a dot over it. The tell-it dot is a bead of the presence's pink.
- **The modes**: the thought tab's lights, a disc of the material tinted with each mode's colour, before its word. The
  chosen mode is lit, and its word wears its colour on a clearer bubble of glass. The switch is built once for a
  conversation and only marked after, so a change of mode moves the light and pours nothing anew.
- **The personality**: red at Off, along the rainbow, to Orion's violet. The track is poured with the material's ramp
  (`cfg.ramp`: up to eight colours along a body), and the bead takes the colour where it sits (`handle.setTint`). The
  range itself keeps its keys and its name, unseen over them.
- **The top box in the frame**: the toolbar spans the room the frame leaves, from the frame's top line down. Its edge
  into the room is one line poured on the frame's own recipe, its ends under the frame's sides: a ⊢ and a ⊣. Its
  ends flow into the frame's sides with curved fillets above and below, not square corners (slice 5: the material's
  divider can meet an upright at each end, smooth-unioned, `tee`). Narrow, where the toolbar sits under the orb's band,
  a second line closes it above. The transcript starts below the line's whole width and fades out before it as it
  scrolls, so nothing reads as slid under the bar.
- **A switch that is on glows** in its own colour behind its glyph, breathing, where a dot sat (slice 5; Colin, 1 Dec
  2026: "an ambient glow would look nicer"): keep going's green, burn's ember, rapid's electric sky, ultracode's
  violet. The chat bar's marks do the same: the komputer alive in Orion's violet, the dance in the whole spectrum,
  turning. The camera and the microphone (the chat bar's and kode's) glow in their red with its blink, because what can
  see or hear you says so unmistakably, at least as plainly as the dot did, on a phone and on the lighter path too.
- **Follow up**: while the coder works and the box has words, a poured arrow beside stop says them without stopping it
  (what Enter does then: the line goes to Claude Code, which takes it when its turn ends). The line is drawn waiting
  ("follows up: it goes when this turn ends") until that turn ends.
- **The orb at the room's centre**: wide, the orb's frame is the window itself, moved so that its centre is the
  room's, under the toolbar's line and between the rails. It is the same size as before. Measured on 1 Dec 2026 it had
  sat at the window's centre, 44px above the middle of the room that can be seen, and a folded rail moved the room
  while the orb stayed. Now it follows (`--cv-bar-b`, `body.reframe`).
- **The laptop arrives with the rail** (slice 6, the intro; Colin, 1 Dec 2026: "kode is loaded late -- after all the
  other glyphs are rendered"): an account comes in through the intro (`src/intro.js`), the site's health is asked
  beside the presence instead of after it, the laptop is shown or hidden with the room under the intro's black, and
  the intro opens only once its glyph has drawn itself in the liquid with every other (`mercury-buttons.js
  whenPoured`). A pairing link or `#code` still opens the room straight away, under the intro.
- **The bars' glass**: the toolbar is the frame's frost exactly (`#nav-sheet`: its grain over `--frost-rail`, the
  gradient anchored to the screen, the bars' blur where the glass is all, no shadow). Every message stands on the
  same glass, its own tint over it, with the world glass's soft shadow round its words so they hold over a bright sky.
  Smooth still makes them solid.

## more of what the coding tools offer

Colin, 29 Nov 2026: "there's a couple other options that are available from the
big ai providers that aren't available in y3k ... like you can't reset your limit
in y3k, you can't select ultracode or rapid mode -- those would be great, with our
own y3k twist on the visual presentation". y3kode 0.3.25 and the page, for Claude
Code; each switch is on the toolbar as a glyph poured in the material, lit in its
own colour while it is on, and said as Claude Code reports it, never as the wish.

- **Rapid** is Claude Code's fast mode: the same model, up to 2.5 times faster,
  on Fable 5.2, Opus 5.5 and Opus 5. On a Claude plan it is paid for **only from
  usage credits**, never from the plan, even while the plan has usage left:
  $8 and $40 per million tokens in and out on Opus 5.5, $16 and $80 on Fable 5.2
  (1 Dec 2026). The first rapid turn pays for the whole conversation again. So
  only the person switches it on, through a sheet that says this, with the price
  for the model on screen, asked every time. It is never restored by itself, and
  the engine switches it off before any line keep going says, so nothing is billed
  while they are away. The engine asks Claude Code for it from the next turn
  (`session.setFast`, `apply_flag_settings`). What took is Claude Code's own
  `fast_mode_state` and its reason, said as `fast.changed`: on, cooling down
  after its own rate limit, or unavailable. Where usage credits are off, the glyph
  is faint and says "unavailable: usage credits are off", and its sheet opens the
  person's own usage page and does nothing else. A turn out of credits runs at
  standard speed and says so, and is not counted fast. Once a rapid turn has run,
  the cost chip says billed.
- **Ultracode** has Claude plan each substantial task as a workflow: a script that
  runs many agents at once. It spends the plan's limits several times faster,
  since every agent starts with about 22,000 tokens of its own. Its sheet says so,
  and it may be allowed always. The engine asks for it and reads back what took
  (`session.setUltracode`, `get_settings`), holds it off before keep going's own
  lines, and gives it back with the person's next line. A workflow is a card of
  its own kind. On this computer a workflow runs at most half its gigabytes of
  agents at once (four on 8 GB; the person's own
  `CLAUDE_CODE_WORKFLOW_MAX_CONCURRENT_AGENTS` stays theirs). The person's lines
  are stamped as typed by a person (`origin: human`), so the word "ultracode" in a
  message is their opt-in to one workflow; keep going's are not.
- **The plan's limit** cannot be reset, from here or anywhere. Each window's reset
  time is beside it, and a window that is full is said as when it is back ("Fable:
  back Thu 3:00 PM"). "usage ↗" opens the person's own claude.ai/settings/usage,
  where usage credits are turned on, capped and bought. A refusal by the limit is
  a line in the room with its reset and that page, said once, in place of Claude
  Code's raw words. y3k reads usage credits (`get_usage`) and never turns them on,
  caps or buys them.
- **What a turn read again** is said under it, beside its tokens ("2.2M
  re-read"). Every step of a turn reads the whole conversation again, from the
  cache; Claude Code counts that apart from the turn's tokens, and in a long
  conversation it is most of what a turn weighs against the plan (measured 9 Dec
  2026: three quarters). It is said for Claude Code, whose count is the whole
  turn's. Codex's and OpenCode's adapters put the cache inside the input, so
  theirs is said only once their engine reports it apart (`cacheApart`).
  `src/code/state.js` `turnSummary`, `src/code/render/items.js` `turnSum`.
  The conversation's whole is said in the context panel, beside the room's
  choice that keeps it down ("So far this conversation has re-read 3M tokens
  over 2 turns."): `usage.reread`, `context-panel.js`.
- **Its memory after a restart** (y3kode 0.3.67). The engine holds a
  conversation's memory only while it runs. When it picks one up itself after
  a restart (keep going, the offer to go on), it asks the account's own page
  for it first (`self.want`, answered by `self.give`) and waits a few seconds,
  so the coder has its journal and checklist again. Nobody answers: it goes on
  without. `memoryFor` in `engine.mjs`, `giveSelf` in `code-view.js`.
- **Helpers run on** a model of the person's choosing (y3kode 0.3.66), in the
  context panel under the room: Claude Code decides (as before, until they
  choose), Sonnet, Haiku, Opus, or the coder's own model. It is the model a
  helper runs on when its brief names none (`CLAUDE_CODE_SUBAGENT_MODEL`); a
  brief that names one keeps it. It holds from the next conversation started;
  one set outside y3k is shown and left alone. `helpers.set`,
  `helpers.changed`, `context-panel.js`.
- **Effort** was already here (the toolbar's "thinking:" and `/thinking`). The
  other tools: Codex has its own fast and ultrafast tiers (app-server
  `serviceTier`), not wired yet because Codex could not be tested here. Gemini CLI
  and OpenCode have no fast mode and no workflows to switch.

## what is not promised

- **Release.** Code is open to every account since 2026-10-11
  (`CODE_ROLLOUT=all`, the default; `founder` narrows it again, `off` closes
  it). The engine is not published to npm: the site hands it to accounts Code
  is rolled out to, which is everyone signed in.
- **Safety inside a folder the person already trusts.** If the site itself were
  ever compromised, a script on it could send prompts and approve them in a
  folder the person has trusted. The site's own hardening (a strict content
  policy, no third-party scripts, no framing) is what stands between that and a
  person's files, which is why that hardening lands before any of this.
- **Continuing a cloud session live.** A claude.ai/code session can be copied
  here (`--teleport`) and continued; driving one live from here depends on what
  Anthropic enables for the account, and is tested before it is promised.
