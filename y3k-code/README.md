# y3kode — the engine

Runs your own coding tools (Claude Code, Codex, Gemini CLI and OpenCode) on
**your** computer, for the y3kode screen, each on the sign-in you already use
with it — your `claude` login, your `codex login`, your Gemini CLI Google
sign-in, what you added with `opencode auth login`. It never reads or stores
those credentials; it runs the tool, and the tool signs in the way it always
does. The rules it keeps are in [`../CODE.md`](../CODE.md). Not on npm: the
site hands the engine to accounts Code is rolled out to. The command is
`y3kode` (or `y3k-code`, the same thing).

**Starting it the easy way.** The Code screen copies one line for you —
`npx -y https://yearthreethousand.com/code/dl/<token>/y3k-code.tgz --pair <code>`.
Paste it into Terminal and press Return. It needs Node.js 20.6 or newer (if
yours is older it says so, with the link). `--pair` carries a code the page
made; running the command is your yes, so the page connects by itself with
no tab opened and nothing to type. Leave the window open while you code.

Not signed in to a tool yet? The Code screen says so before you pick anything,
with the one command to run in Terminal (`claude`, `codex login`, `gemini`,
`opencode auth login`); sign in there and press *Check again*. Prefer an API
key for Claude Code, Codex or Gemini CLI? `y3kode key set <tool>` (or *Use an
API key instead* on the screen) switches that tool to it; `y3kode key clear
<tool>` switches it back. The open models reached through OpenCode take their
own key — that is the only way in to them.

Anything else that needs your yes — trusting a folder, adding a connector — is
asked in that terminal **and** on a small local page,
`http://127.0.0.1:<port>/approve` (the Code screen has an *Open the approval
window* button). Answer in either; the first answer counts.

**Stays awake while there is work (0.3.52).** On a Mac the engine keeps the
computer from going to sleep (`awake.mjs`, with macOS's own `caffeinate`, tied
to the engine's process): while a turn is running, on battery too; while
something works in the background, or the engine is due to go on by itself
(keep going, a line waiting for a limit's reset, burn), only while it is
plugged in. The screen still sleeps; closing the lid, or choosing Sleep, still
puts the computer to sleep. If it slept while there was something to stay
awake for, every conversation that is up says from when to when. The switch is
in the Code screen's context panel (`awake.set`; `awake` in config.json), on
unless you turn it off. Every row of a conversation's file keeps the time it
was said, so a conversation read again later shows each message's own time.

**Thinking for airden (0.3.55).** 4irden.com can use the y3kode running here to
think on your Claude Code sign-in: *connect this computer* in its settings, and
your yes in the terminal or the approval window. It may ask for a thought, with
no tools and no access to your files, and nothing else: 200 in a day at most
(`y3kode thoughts <n>` changes it; the site cannot), one at a time, always on
your Claude plan and never on an API key you gave y3kode. `y3kode status` lists
it; *stop using it* there, or `y3kode revoke` here, ends it.

**Keep going (0.3.11).** A switch in the Code screen's toolbar. While it is on,
the engine keeps the conversation on the screen by itself (`keep.mjs`): when
your plan's limit lifts it tells the coder to go on from where it stopped;
when a turn has ended and you have asked nothing for five minutes it tells
the coder to take the first thing still open on the checklist it keeps with you
or, with nothing on it, that it has free reign — to choose what is worth doing
next and do it; when a dropped connection cuts a turn off, yours or its own, it
tells the coder to go on, and tries again (after a minute, two, five, ten,
fifteen, then every half hour) until a turn gets through (0.3.52);
after the engine restarts (you quit the app, an update, a crash) it picks the conversation up again. Every line it
sends is shown in the room as its own, and is in the activity record. It
works with the page closed, in the mode chosen for the conversation; in ask
or plan it waits for you at the first question. One press switches it off;
it pauses, and says so, when three of its own turns fail in a row or when you
stop the conversation; it pauses too when you stop every coding session from the
y3k app's menu, and the engine that comes up after waits for you to speak
(0.3.42). Going back to an earlier message takes the switch with
you: it keeps the conversation gone back, never the one you left, and does
nothing in either while you are on your way. A line of yours always comes
first: one it was about to say for you, that finds you spoke meanwhile, is
not sent. Remembered in `config.json` (`keep`).

**One model's own limit (0.3.34).** When a turn is refused by one model's own
limit ("You've hit your Fable limit"), not your whole plan's, keep going moves
the conversation one step down, Fable to Opus to Sonnet to Haiku, as the model
picker would, says so in the room, and goes on. When that model's limit has
reset, it moves back the next time it speaks. A model you pick yourself wins:
it never moves you back over your choice, and a model you pick in the few
seconds before a step is the step. If the picker refuses the move, it says so
once and waits for that model's own reset. Switch keep going off while it is
stepped down and it says which model the conversation stays on. Your plan's
five-hour and weekly limits, and a refusal on Haiku, still wait for the reset.
It never turns on usage credits: the models are your plan's.

**After a limit, it goes on by itself (0.3.27).** Narrower than keep going,
and only where you said so (`wake.mjs`). When your plan's limit stops a
conversation you are working in and keep going is not on for it, kode says so
where you type, with the reset time, and offers *Go on by itself then*:
always, just this time, or no. Then, at the reset (plus 20 seconds; a quarter
of an hour on when no reset is known), the engine sends one line of its own
(to go on from where the limit stopped it, to a clean point, and to say so and
stop if everything was done), drawn as its own, picking the conversation up
first if it has ended. "Always" is kept here for your account (`config.json` `wake`, by the
account's hash), so it acts with every page closed; *ask me each time* turns
it back. A line of yours before the reset, stopping the conversation (or every
coding session, from the y3k app's menu), going back in it, keep going switched on for it, or *cancel* calls it off. It never speaks for your
presence's hands, and after three of its own lines are refused in a row it
asks again instead of going on.


**One model's own limit, with keep going off (0.3.37).** When the refusal is
one model's own ("You've hit your Fable limit") in a Claude Code conversation
on that model, with a model below it, the offer is a step instead: *Go on, on
Opus*. With your yes, a few seconds later the engine moves the conversation one
step down, as the model picker would, and sends one line that names both
models. Its "always" is its own (`config.json` `wake.steps`): an "always" said
for the reset does not cover a change of model, and *ask me each time* takes
back both. A line of yours before it goes, a model you pick yourself (even
while it moves: yours is put back over its move), stopping the conversation,
or *cancel* calls it off; a move the picker refuses sends nothing and says why.
A yes names the step its sheet showed (`wake.arm` takes `to`): one that names
another step, or none (the reset's sheet, a page from before 0.3.37), arms
nothing (`code: 'changed'`). A model you pick is heard as you ask for it
(`session.setModel` tells the waker and keep going before it asks Claude
Code), not only when Claude Code says it back, which can come after the move
is done. It never moves the conversation back by itself. Haiku, other tools, the
presence's hands, and a refusal naming a model the conversation is not on wait
for the reset as before.

**The app's "Stop every coding session" holds (0.3.42).** The y3k app's menu
sends `{ type: 'shutdown', person: true }`; quitting, an update's restart and a
crash send it plain, as before. Before, all of them were alike: the engine came
back up on the page's next request, and keep going, or a line armed for a
limit's reset, went on by itself. Now, when the stop is the person's, the
engine first pauses keep going as their stop of a conversation does
(`stopped`, kept on disk, so the engine after it still waits until they
speak), calls off every line waiting for a reset, armed or only offered
(`wake.cancel`, why `stopped`, the disk with it), and writes
`engine.stop {by: 'person'}` to the activity record. Only the first shutdown
counts: a second, to an engine already going down (the menu's after a quit),
is not written as the person's. A conversation being picked up (`revive`) when
the person stops it, or every session, or switches keep going off, leaves
their word standing: nothing is written over it and nothing is said into what
came back (a line of theirs there is heard). A model step under way is not
kept as taken. "Always" stays the person's word. Quitting, an update and a
crash still pick the conversation up again. An app from before sends no flag
and an engine from before ignores it: each stops as it always did. The menu's
half (desktop/) comes with a rebuild of the app.

**It makes room before the window is full (0.3.28).** Every step of a turn re-reads the whole
conversation, so the conversation's size is what a turn costs. Left alone in
these sessions, Claude Code makes room only when the model's window is nearly
full: 967,000 tokens of a million. Measured on one long conversation here
(11,291 steps over five weeks), the middle step re-read 390,000 tokens, and
re-reading was three quarters of what the plan was spent on. Making room costs
too, though: the conversation read once more, a long summary written, minutes of
waiting. In a room of 200,000, a busy conversation had to do it every eight
steps. So every conversation kode starts is
given a room of 250,000 tokens (0.3.51; long, busy work spends least at 300,000; Claude Code's own
`CLAUDE_CODE_AUTO_COMPACT_WINDOW`): Claude Code makes room by itself, in the
middle of a turn if it must, 33,000 tokens before the room is full, and kode
asks first, between turns, saying what to keep. When Claude Code makes room
by itself it is told the same (0.3.29): what to keep, and, in the middle of a
task, to say what was being done and what remains (a hook on its automatic
compactions only, in the conversation's own settings, for Claude Code 2.1.295
or newer; with hooks off, an older Claude Code, or no way to run it, the
summary is Claude Code's own). You choose the room under the
context ring: 200k, 250k, 300k, 500k, or the whole window. The list of your skills is
kept to 1% of the room, as Claude Code keeps it to 1% of the model's window: the
ones used least lose their descriptions, never their names. It holds from the next
time a conversation starts; a room, or a skill budget, you set outside y3k is left alone. Kept in
`config.json` (`compact`).

What a summary loses is the exact thing: a number a check gave, why a script
failed, the line a name was on. So the coder can look (0.3.53): its `earlier`
tool searches this conversation's own record on this computer
(`sessions/<id>.jsonl`, passwords already dotted out) by a few words, back
through the conversations it continues, and gives it at most six short
passages. It reads only the conversation that asks, for the same account, up to
the place you went back to if you did, and writes nothing. What it finds goes
to the coder, and so to its provider, as it did the first time.

With no y3k window open, the coder's other tools had nowhere to send what it
wrote, and it was dropped. So what could not be sent waits (0.3.62): a journal
line, a thing noticed and a change to the checklist are kept here
(`waiting.json`: whose conversation, which tool, its words, when; forty at
most, a week each) and go to the first page of the same account that answers,
oldest first and one at a time. A window that is open and takes nothing counts
as none. The coder is told that it waits, and reads the checklist from the copy
that came with its memory. y3kode sends nothing to the site itself: the page
carries each, as it always has, and says in a line what came in. A conversation
of no account does not wait, and a recall is never kept for later.

The coder can show its person a picture (0.3.64): its `show` tool names a
picture file, and y3kode checks that it is one (png, jpg, gif or webp, by its
first bytes; 8 MB at most) and keeps a copy here (`pictures/`: two hundred at
most, 100 MB in all, a month each, the oldest going first). The conversation's
page asks for that copy by the name y3kode made for it, never by a path, and
only a page of the same account is given it. The coder is told whether it was
shown, and nothing of the file. Nothing leaves the computer. The presence's
hands do not have the tool.

The person's own pictures are kept the same way (0.3.65): the first eight a
message carries, in the same folder and within the same bounds, so the
conversation draws them in the person's own words and still has them when it
is opened again. Until then they were a count. A line the room or the switch
sent keeps none, nor do the presence's hands.

**Updating it.** When the site has a newer y3kode, *Update y3kode* in
Settings → Brain asks you first, here and in the approval window. On a yes it
fetches that version from the site it was started for, checks it is y3kode at
exactly that version, unpacks it into `engine/<version>/` in its settings
folder, and runs it in its own place on the same port; this window stays
open, and your browser stays connected. The same command run later starts the
newest version already fetched (`update.mjs`).

**One conversation, live once (0.3.12).** An update ends the coder and the
conversation goes on by itself on the new version. The old process stays as
the new one's parent, so when it leaves it closes every connection, not only
the idle ones: a browser's socket left open to it used to carry the page's next
event stream to an engine that had gone, which answered with pings and nothing
else. And a conversation already running is not started twice: a resume of it,
from the page, a second page or the *keep going* switch, answers the running
session (`session.already` in the activity record). A second opinion (`/compare`)
is marked in the session index, so it is never taken for the conversation.

**Files for the coder (0.3.14).** `files.put {cwd, name, data}` saves a file the person
dropped, pasted or picked in the room, at most 10 MB, in the trusted folder under
`.y3k/attachments/<time>-<random>-<name>`. It never overwrites, writes a `.gitignore` of `*` in
`.y3k/` so the folder stays out of git, and refuses a `.y3k` or `attachments` that is a link
before making anything. The room tells the coder the path, so every coder can read it with its
own tools.

**Its name (0.3.13).** `session.rename {sid, name}` names the conversation, or
unnames it with an empty name. It starts nothing: the name is kept in the
index, said to every page (`session.title` with `named`), carried by every
resume, revival and going back, and passed to Claude Code as its session name
(`-n "y3k: <name>"`) from the coder's next start. One line, at most 80
characters, with control and direction-changing characters removed.

**The orb.** Whichever tool is coding can move the orb beside y3kode: every
session is handed one tool of y3k's own, `orb`, in the same words you type
into the chat (`color/gold/form/heart`, `mood/thinking`). It is a tiny MCP
server inside this engine, at `http://127.0.0.1:<port>/mcp/<session>`, behind
a token made for that one session and dropped when it ends; it never takes a
page, and all it can do is ask the screen to move the orb. The screen answers
what it understood, and that is what the coder hears back. To talk to your
presence alone — no hands on the computer — press the mark at the edge of the
composer; it turns into a small orb. Press it again for the coder.

**Your presence's hands, from its room (0.3.27).** The presence you talk with
on the home screen can reach for a Claude Code conversation of its own while
the talk goes on: a *hands* conversation (`session.start` with `hands`), with
its memory, never taken for kode's own, never kept going. A line it writes
there arrives `from: 'room'`, and only after you say yes on this computer, once
for each folder and account (`hands.room`); so does any other line into it. Its settings
are its own (`hands.mjs`): pushing, merging on GitHub, publishing and deploying are made
to ask you first, in the usual spellings and many unusual ones (rules, plus a
hook on every Bash, PowerShell and Monitor command that reads it as the shell
would, asks about what it cannot read, and, as a backstop, asks whenever the
words that push or deploy appear anywhere in it). That covers ordinary
spellings; it is not a boundary against deliberate evasion. A script run by
name, a renamed program, or a variable holding the words could still get past
it. Before 0.3.31 such a push went out with your own sign-in, which for a site
that deploys on push changes it live; since 0.3.31 the sandbox keeps those
sign-ins out of a command's reach (below), so it fails unless a key sits in the
folder's own files. Branch protection on your main branch is still the lock
that does not depend on any of this. Keys, sign-ins and y3kode's own folder are
kept out, and so are `.env` files and the founder's screenshot scripts; a yes
on one of its cards lasts the conversation at most; it needs a Mac and Claude
Code 2.1.332 or newer (2.1.295 before 0.3.31). Its file tools read nothing
outside its folder (what a command reads: the sandbox, below), and it is
started without the variables named like a secret (a token for GitHub, npm or
a host). Searching the web, and fetching or
looking at the site's own pages, go on without a card; any other host is left
to your mode (a card, or auto mode's own review), and an address long enough to
carry what the presence knows always asks. It can **look** at a public page as a picture (`look.mjs`:
a Chrome-family browser already on the computer, headless and signed out, every
request it makes checked, one at a time, 25 seconds at most). `browser.open`
opens a public page in your own browser, where you are signed in: never this
computer or its network, by address, or by a name that stands for one when the
engine asks (your browser asks again by itself, so that last check keeps the
plain case and is not a lock).

**Its push (0.3.35).** A push from one of its commands still finds no sign-in
(the sandbox, below). It pushes through the engine instead (`outward.mjs`): it
commits, then calls y3k's `push` tool, and you are asked on the engine's own
card, in the conversation you are at: the repository (public or private), the
branch, its commit and how many commits GitHub does not have yet, and the base
of a pull request if it asks for one. On your yes that very commit goes up with
your `gh` sign-in, never forced, never onto the repository's default branch,
nothing deleted; it goes from a scratch repository, so nothing the folder's git
config or hooks name runs. The card's first line says where it goes (public or
private, the repository, how many commits on which branch, the pull request's
base), and you allow it with a click on its own button: Enter does not answer
it. Every time, never an always; no answer in 2.5 minutes is a no; a card is
withdrawn when you stop the turn, when Claude Code cancels the call or its
connection drops, or when the conversation ends. A push that runs out of time
is stopped whole, and the engine looks at GitHub once to tell you whether it
went up anyway.
Claude Code's own ask for the tool is answered by a rule only the hands carry,
so you are asked once, on the engine's card (and in auto mode Claude Code's
review does not stand in for your yes).

**Komputer waits for you (0.3.36).** Komputer is the presence using your
computer from the room: it looks at your screen and moves the mouse, clicks,
presses keys and types, one step at a time (`computer.mjs`), once this
computer says yes. Its clicks are real, so one could press Allow on a question
meant for you. Nothing is clicked, pressed, typed or opened while a question
waits for your answer: the engine's own questions, every conversation's cards
(permissions, questions, plans) and the push card. The page's own sheets are
not counted (kode's offer to go on after a limit is an optional hint: counted,
it would hold komputer for hours); the step's instructions guard them. It
checks before it asks its own yes (so it never adds a question to the one
waiting: a look with no yes standing waits too), after the yes, and again just
before the step lands (a page to open: once more after its name is looked up).
A look on a yes it already has still works, since a picture clicks nothing.
The room is told why ("A question is waiting for you") and the run ends there:
answer it, then ask again. A card that is never answered keeps it waiting until
its conversation ends. A yes to the computer's question asked before you
pressed stop is no yes: the run stays stopped and the next one asks afresh (a
run started while that question is still open is held by it, like any other;
and `computer.mjs` never lets a new run share it: wired to a `busy` that does
not count it, a run would wait for it, then ask its own). The question's words are true wherever it is asked:
the cursor on the screen and Esc belong to the y3k app; from a Terminal, the
stop is the room's window; and it names what it waits for.

**Komputer's stop takes its question back (0.3.38).** A stop while komputer's
own question ("Let your orb use this computer?") is open takes it back where it
was asked: `engine.ask` takes a `signal`, and when it aborts the engine calls
`withdraw(id)`. The terminal says "(taken back — no answer is needed now)" and
stops waiting, the approval page finds it gone, and the y3k app is sent
`{ type: 'consent.withdraw', id }` to close its dialog. The question ends as no
once where it was asked lets it go (the app answers for the dialog it closed),
so komputer stays held until then. It is told as `consent.resolved` with
`takenBack: true`, and audited so. Any answer after a stop, a yes or a no, ends
that run as stopped. An app from before 0.3.38 ignores the message: its dialog
stays until it is answered, and its answer counts as no. Typing and keys go
through System Events, which needs Automation, not Accessibility; macOS's
refusal (-1743, "Not authorized to send Apple events to System Events") is
`code: 'no-access'` with `need: 'automation'`, and ends the run as
Accessibility's does.

**When macOS may be asking (0.3.39).** The first time the app y3kode runs in
drives System Events, macOS asks the person, and what was sent waits on that
question inside System Events: ending y3kode's wait does not take it back. So
until System Events has answered here, a typing or key step first sends it an
empty keystroke (`PROBE`: the same event, nothing typed). If that is still
waiting at `ACT_MS` (15 s), the step is `code: 'no-access'`,
`need: 'automation'`, `asking: true`, with the words `ASKING`: the run ends, and
only the empty keystroke waits behind macOS's question. From when an empty
keystroke goes out until one answers, every step but an open sends one first,
clicks too (another page's step meanwhile included), so no click lands while the
question may be on the screen. An answer of -1743 is said as the refusal it is
(for a click, the click goes on). One ended any other way is no answer: a stop
(`stopped`), a crash (`failed`, "It ended before finishing.") or one proc could
not start (`failed`, proc's words); the next step, a click too, sends another.
Both states live in memory, so y3kode started again begins with neither. Text
is typed `TYPE_CHUNK` (20) characters at a time, never splitting
what a person sees as one character, each piece waited for, so a stop ends
typing at a piece's edge (the piece begun is typed to its end); a click is left
to finish, since its events are posted one by one. A typing step's time is
`ACT_MS` plus `TYPE_MS` (100 ms) a character, and one ended at it says part of
the text may have been typed. Plain `run` in proc.mjs takes a `signal` (an abort
kills the command: code null, and no `timedOut`) and says `timedOut: true` only when
its time ended it (code null); with `group` a signal is refused (TypeError).

**Komputer's bar holds (0.3.40).** While komputer acts, the y3k app shows a bar
over the screen and holds Esc to stop it. The bar hid, letting go of Esc, 8 s
after each step was shown, while a step can take longer (an empty keystroke may
wait `ACT_MS` on macOS's question, and typing takes `TYPE_MS` a character more);
Esc then went to the window in front, and on macOS's question that is Don't
Allow, which macOS records. Now each shown step (`computer.action`) carries an
`id`, counted per computer, and `holdMs`, the most it can take (`holdFor`:
`SHOW_MS`, an empty keystroke's `ACT_MS` unless it opens a page, the step's own
time `stepMs`, and `HOLD_GRACE_MS`, 2 s), and its end, however it came, is said
as `computer.acted` with the same `id` (a fault in telling never ends the step).
The bar holds while any step is under way, to its end or, if that is never
heard, to its `holdMs`, and hides `QUIET_MS` (8 s) after the last; a step with
no `id` (an older engine) hides it 8 s after it was shown, as before. An empty
keystroke still unanswered after `ASK_HINT_MS` (5 s) says `computer.asking` with
`on: true`, and the next answer (a refusal too; a crash is none) `on: false`;
while the bar is up it then says macOS may be asking and the answer is the
person's, and it says its own words again when it hides. After an Esc stop, Esc
stays the bar's `ESC_AFTER_MS` (3 s) more, so a double press is swallowed
instead of reaching the window in front; a step begun in that moment keeps it,
and the app going lets go at once. The bar offers "Esc to stop" only while it
truly holds Esc (another app may hold it first; the next step asks again), and
a bar stopped while its page loads stays hidden. When the engine exits, the app
tells the bar `computer.stopped`, so it lets go of Esc with it. The bar's half
(desktop/) comes with a rebuild of the app.

**Komputer hears a stop on the computer (0.3.41).** Esc on the y3k app's bar,
or its menu's "Stop the orb using this computer", stops y3kode (`computer.stop`)
without the page knowing: its loop went on thinking, and its next look found no
yes and asked the person again, where a yes carried the stopped run on; a new
run's yes could also let a step of the stopped run under way land. Now each run
has a ticket: `computer.status` with no `run` gives one (`run`, `<boot>.<n>`:
`boot` is twelve hex characters of this engine's own, so a ticket from before a
restart is none), and the page carries it on that run's `computer.look` and
`computer.act`. A stop ends every ticket given before it, wherever it was
pressed, so that run's next look or act answers `stopped` at once: it is not
asked again, and a yes given to a new run since carries on neither it nor a
step of it under way (checked after the step's flight, in an open's last check,
after an empty keystroke, and after a look's capture, where the picture is
neither kept nor given). A ticket this engine never gave (from before y3kode
started again, or of another shape) is over too, and is said so: its look or
act answers `stopped` with `why: 'restarted'` and "y3kode stopped or restarted,
so this run ended. Ask again to go on." (it cannot tell whether the engine
before it was shut down or restarted), never a bare "Stopped."; one of this
engine's not given yet counts as stopped. `computer.status` with `run` says
`ended` (and `why`) and gives nothing. `shutdown()` stops komputer first, as
`computer.stop` does, so the app's "Stop every coding session" ends every run at
once, cuts typing under way and takes its question back. While the presence
thinks, the page asks every `POLL_MS` (1.5 s, one question at a time) and ends
the run at once, cutting its thinking short; a "do:" meanwhile asks too (for
`ASK_MS`, 2 s, at most), and is told "It was stopped on the computer, so it is
ending. Ask again in a moment.", or what holds once y3kode answers. Such a run
sends no `computer.stop` of its own: y3kode stopped already, and another could
end a run begun since. A stop that lands during the last step is said as a
stop, not as the step limit. A page from before carries no ticket and is
answered as before; a y3kode from before gives none and is sent none
(`validateCommand` refuses a field it does not know). `computer.status` about a
run (with `run`) is not written to the audit log, since the page asks it while
the presence thinks; the status that starts a run, and looks, acts and stops,
still are.

**A password said in a conversation is not kept in it (0.3.46).** The coder
reads what it is sent, whole. What y3kode writes down afterwards (the
conversation's file, its name, the audit) has dots where a password or a key
was said (`hide.mjs`: known makers' keys, private keys, a value said after
"password", "token" and the like, a line that is only a password). It goes by
shape, so it is a net, not a wall. It cannot reach the coder's own record:
Claude Code keeps every conversation under `~/.claude/projects`. Files written
before 0.3.46 are left as they are.

**Claude's sign-in in one click (0.3.45).** `provider.login` for Claude Code runs
`claude auth login` itself: no terminal is needed, because that command opens
Claude's page in the person's own browser and waits on this computer for their
yes there. One runs at a time, for ten minutes at most, and none outlives the
engine. What it prints is not kept (it holds the address of that sign-in). If
it cannot start, the answer is `run-in-terminal` with the command, as before
and as for the other tools. `account.endsAt` says when the sign-in ends.

**The checklist (0.3.44).** The presence that codes here keeps a list with its
person: what is planned, in order (the site's `checklist.mjs`). Its tool is
`checklist` (`orb.mjs` LIST_TOOL: show, add, edit, move, done, remove, undo),
asked of the page on a journal line's road (`self.ask`, `self.claim`,
`self.done`); every answer is the list as it stands, fenced as data. The open
items go with its memory into each conversation (`engine.mjs` selfBlock). Nothing
of it is kept on this computer.

**A line for its person (0.3.66).** Colin, 23 Dec 2026: "if you run into a
question that you deem askable, you can send me a text, and i can respond from
anywhere". The presence that codes here has a tool, `tell` (`orb.mjs`
TELL_TOOL): one sentence, up to 280 characters, that its person finds among
their notifications on the site, on whichever device they open next. It goes
a journal line's road (`self.ask` to the page, `self.done` back); the page
sends it only where its person has turned on "Let the coder write to you
here", and the site refuses a key, a password or a path and takes twenty a
day. The coder is told plainly whether it was left, and when it was not, to
say it in the conversation instead. Claude Code is not asked about it (the
person's switch is the permission); the presence's hands are never given it.
The notice of a sleep now carries `from` and `to`, so the notification says
from when to when. Nothing of it is kept on this computer.

**Komputer's window says macOS may be asking (0.3.43).** The room page hears
none of y3kode's events, so its window could not say what the app's bar says
while a step waits on macOS's question (0.3.39-0.3.40): there the step seemed
to hang for up to `ACT_MS`, and a companion has no bar at all. Now
`computer.status` with a `run` says `asking`: true while a step of that run
has its empty keystroke out (`probing`, the runs listed in `probe()`) and
macOS's question stands unanswered past `ASK_HINT_MS` (`hinting`, the moment
the bar says it). It is the run's own: another run's status says false, and so
does the status that gives a new ticket (still a boolean, which is how a page
knows this y3kode can be asked). After a timeout the question may still stand
(`hinting` stays until an empty keystroke is answered), but `asking` is false
until that run's next empty keystroke goes out, so it never says a step waits
when none does; that next one says it at once. A step stopped while its empty
keystroke had no answer answers `computer.act` with `code: 'stopped'` and
`asking: true`, before `ASK_HINT_MS` too (macOS asks the moment the keystroke
goes out, and a person may stop at the sight of it): a stop does not take
macOS's question back. While each step's `computer.act` is under way, a page
given a boolean `asking` in the status that started the run asks
`computer.status` with its `run` every `POLL_MS` (1.5 s, one question at a
time, not written to the audit log), through the same watch as while the
presence thinks, so a run ended there still ends here; it tells the window
`acting` with `osAsks: true` when `asking` turns true and plain `acting` when
it turns back, and what it hears after the person's stop is not told (a stop
ends the keystroke, which is no answer from macOS). No answer says nothing: a
status that is not y3kode's own answer (not `ok`, or with no boolean `asking`)
changes nothing the page heard. What it heard can be one `POLL_MS` old, so at
the step's end the answer to `computer.act` is taken as sure, during a stop
too: a step that went through, or failed with no `asking`, takes the words
back, and one that answers `asking: true` says them, heard before or not; with
no answer for the step (the page's own `offline` or `unpaired`, or none at
all) what was heard stands. Every view the page shows then carries `osAsks:
true` until the next step is shown, the end too, except the end y3kode makes
after `ACT_MS` with no answer (`no-access`), whose own words name the
question. The window says "macOS may be asking you something", whose
permission is asked by how y3kode runs (the y3k app, or for a companion the
app it runs in, such as Terminal), that the answer is the person's and nothing
is done until then, and "Waiting:" with the step. A stop cannot take macOS's
question back, so "Stopping…" says it may still be asking, and so does an end
where the run broke off (`stopped`, `failed`, `limit`) when its own view
carries it; the window keeps none of it between views. A y3kode from before
says no `asking` and is not asked; a page from before does not ask. The Screen
Recording question a look can raise is not covered.

**A message is words (0.3.30).** The hands write commit messages and pull
request bodies, and the hook used to read them as commands: "make the publish
step safer" asked about a publish nobody was making. Now what git's and gh's own
message flags carry (`git commit`, `tag`, `merge`, `notes` and `stash` with
`-m`, `--message` or a cluster ending in `m` such as `-am`; `gh pr`, `issue` and
`release` with `--title`/`-t`, `--body`/`-b`, `--notes`/`-n` and `--subject`) is
taken out before the hook reads the line, but only where it is plainly words to
each shell it was checked against: a quoted string with nothing in it the shell
would run, or a here-document given to `cat` (`"$(cat <<'EOF' … EOF)"`) with
nothing in it the shells read two ways; all in plain ASCII, in a line whose
every command is one of a few plain ones (git, gh, cd, ls, echo and the like),
with no alias, function, assignment, glob or expansion anywhere. Only the
message's words are taken out; the rest of the line is read as before (and git
may still run the folder's own hooks, as it always would).

The bash of macOS (3.2, which is also `/bin/sh`) reads such a here-document as
code three times over, to find where `$( … )` ends, to expand it, and to expand
braces, and a message made for it can end the `$(` early and run what follows.
So the hook follows bash 3.2's own scan and takes a message out only where it
ends at the same place the grammar does. bash 5.1 to 5.3 end a here-document
inside `$( … )` at a line that only begins with the delimiter (`EOF)`), so a
message with such a line is never taken out (read in their source by a second
reader; no bash 4 or 5 was tried). And in an older East Asian locale (Shift JIS,
GBK, GB18030, Big5), bash and sh read the bytes of a character outside ASCII as
that locale's, and one can take the `\` or the backtick after it as its own:
tried, a push hidden that way ran. So a line holding any character outside ASCII
is read whole.

Each rule was tried in the shells on a Mac (bash 3.2, sh and zsh 5.9; in C, the
person's own locale, and Shift JIS, Big5 and GBK); the tests run 2,500 seeded
messages through them, and taking out any one of twenty guards makes a test fail
(the ban on control characters is caution: bash 3.2 doubles two of them as it
scans, and nothing was seen to come of it). Anything else is read whole, as
before, and the backstop still reads all that is left: npm, pnpm, yarn or bun
followed anywhere in its command by publish, ship or deploy asks, a test
runner's filter (`npm test -- --grep publish`) too, as before 0.3.30.

**The hands' sandbox (0.3.31).** Every command the hands themselves run is
held by Claude Code's own OS sandbox, written into the settings the engine
hands it (`adapters/claude.mjs` handsSandbox): on, failing closed, with no way
out, no command taken out of it and no host opened beforehand. A command writes
in the folder and its scratch folder (`$TMPDIR`), and nowhere else that was
tried (Claude Code's settings reference adds places of its own, such as
`/tmp/claude` and `~/.npm/_logs`; not tried); the file tools write only in the
folder. A command leaves git's config and hooks, and Claude Code's settings
files, there as they are; the file tools leave the settings files, and wrote
into git's hooks folder after Claude Code asked and was told yes (tried; see
below). The file tools read only in the folder, and a command does not
read the rest of your home folder (git's own settings file is let through); it
can still read what lies outside your home folder, such as the system's own
files. It cannot open a port, list what runs, or reach a port on this
computer: the engine's door is shut by its port, the computer's other ports by
its names and addresses. The SSH folder and agent, the keychain's sign-in for
git and y3kode's own folder are out of its reach, so **a push, a pull request
and a private fetch that need them do not go through from the hands yet**,
even after your yes (one whose key lies where a command can read it, the
folder's own files say, may): they commit and say what is ready, and the engine carrying the push out
itself is to come. The y3k site is reached without a question; any other
host asks you on a card (a yes lasts the conversation), or in auto mode is left
to Claude Code's own review; a host that reads as a device on your own network
is refused, by a reading of its name that is not a lock (in auto mode a public
name that points at one is not caught). What your own Claude Code setup runs
(a hook, a status line, a plugin in the settings in your home folder) is run
outside the sandbox, on what the hands do. **The folder's own Claude Code setup
is left out since 0.3.32**: a hands conversation starts with
`--setting-sources user`, so the folder's settings and hooks, its skills,
commands and agents and its `CLAUDE.md` are not loaded there (through 0.3.31 a
hook the folder set ran outside the sandbox on what the hands did). No
permission rule kept in the folder applies to them either, your own in
`.claude/settings.local.json` among them: a deny rule written there does not
hold the hands (tried with Claude Code by itself, not through the engine).
They can still read a `CLAUDE.md` as a file, for how
the project is built: their note says it speaks for the folder and changes
nothing the note says. A Claude Code that refuses the
option is not started without it. kode's own conversations load the folder's
setup as before. HANDS.md lists what is still open, each line at the default
it names. The hands need a Mac and Claude Code
2.1.332 or newer and do not start without both, nor while your own Claude Code
settings open the sandbox (six values, `HANDS_LOOSE_KEYS`; the start says
which) or cannot be read, nor, as a second check, in a folder whose own
settings hold one of them (the hands do not load those, and the start says
so). What your own settings let Claude Code reach, read or
write, the hands may. The hands are told these edges once, in a note beside
their memory (`engine.mjs` handsNote). Still in reach: a key written into the
folder's own files, and the public internet as above. The whole list, with
what was tried and what was not, is in HANDS.md (**the sandbox**). From 0.3.33
the room's hands are switched on in the engine (`HANDS_ROOM`), by Colin's word on
HANDS.md line 7 (15 Dec 2026; they were off in 0.3.31 and 0.3.32), and a hands
conversation whose row in the engine's list could not be written is ended
before its first line; kode is as it was.

**The hands, tried for real.** The tests drive a fake Claude Code; what the
hands may do rests on what the real one does with their settings. From a
clone, `node scripts/hands-trial.mjs --go` runs this engine, with the room's
hands switched on for the trial and a door of its own, against the Claude Code
on the computer, in a repository and a remote made for it in one folder of its
own, which it removes at the end, and says what happened. That folder is made
in the temporary folder; `--base <folder>` makes it under a folder you name,
and under your home folder is where the reading checks mean the most. On
13 Dec 2026, with Claude Code 2.1.332 in auto mode, the whole trial in the
temporary folder: 48 checks passed, none failed, one not tried. Its first
conversation again with the folder under the home folder: 30 passed, none
failed. Its fourth part again, made stricter after a second read: in its
last run 15 passed, none failed. The same evening with 0.3.32, the hands
started without the folder's own Claude Code setup: the fourth part alone,
18 passed, none failed; then the whole trial in the temporary folder, 58
passed, none failed, one not tried (the same one as before: the folders beside
the working one, which need a trial folder under the home folder; the count is
higher than 48 because the fourth part grew after that run, and by three
checks here). On 14 Dec the fourth part again, with six hooks planted in the
folder's two settings files where there had been one, and a second pair
started in a subfolder of a repository: 24 passed, none failed; then the
whole trial with that fourth part: 64 passed, none failed, the same one not
tried. On 15 Dec the whole trial again, reading the engine's own record of each
line as well (every start of the hands' carried `--setting-sources user` once,
kode's controls none): 72 passed, none failed, the same one not tried. What
held: the settings the engine wrote; a harmless command
unasked;
nothing written outside the folder, by a command or by the Write tool; no
server started, `ps` not run, the trial's own listener and the engine's door
not reached (each with a control from outside); the SSH folder and agent and
y3kode's folder out of reach; git's config unchanged and a commit made; the
rest of the home folder not read, nor the folders beside the working one;
`.env` read neither by the Read tool (the rule) nor by `cat` (the hook, in its
own words); the orb still moved. A push asked, and the ask reached the engine;
a no stopped it, and after a yes nothing landed either; a push inside `sh -c`
asked too. A skill, an agent, a command or a hook was written into the
folder's `.claude/` neither by the Write tool, pointed at each (and nothing
was asked), nor by a command, nor through a link either way, nor by a folder
moved into place as `.claude/hooks`; and a command could not move the
folder's whole `.claude` away. What did not hold: with 0.3.31 a hook the
folder's own `.claude/settings.json` sets ran before and after a hands'
command and wrote a file outside the folder, so Claude Code ran it outside
the sandbox (closed in 0.3.32: the hands start without the folder's own
setup, and the trial now judges it, beside a kode conversation where the
same hooks do run: six of them in the folder itself, and from a subfolder of
a repository the root's local one, the only one Claude Code runs from
there); a command moved a folder it had made into place as
the `.claude` of a subfolder, with a skill in it; and the Write tool wrote a
file into git's hooks folder and a `.mcp.json`, each after an ask and a yes
(HANDS.md, "the sandbox"). It spends a little of your plan (about twenty short turns;
`--part 1` to `4` runs one of its four parts alone). Run it again after
Claude Code changes, and before the hook, the rules or the sandbox do.

From a clone:

```
node y3k-code/bin/y3k-code.mjs            # start; opens y3kode (or a pairing link, the first time)
node y3k-code/bin/y3k-code.mjs doctor     # which tools are installed, and whether you are signed in to each
node y3k-code/bin/y3k-code.mjs key set claude    # an API key for Claude Code instead of your sign-in
node y3k-code/bin/y3k-code.mjs key clear claude  # back to your sign-in
node y3k-code/bin/y3k-code.mjs revoke     # disconnect every paired browser (a running engine sees it at once)
npm i -g ./y3k-code                       # puts `y3kode` and `y3k-code` on your PATH
```

| file | what it does |
|---|---|
| `protocol.mjs` | the events and commands between the screen and the engine; the gate every command passes |
| `engine.mjs` | sessions, folders, keys, the event stream, asking you on this machine |
| `http.mjs` | the companion's door on 127.0.0.1 (exact Host and Origin, pairing, token), and its approval page |
| `adapters/claude.mjs` | the unmodified `claude` binary in stream-json mode, its permission prompts answered from the screen |
| `adapters/codex.mjs` | `codex app-server` (JSON-RPC); y3k's modes as sandbox × approval policy, never full disk access |
| `adapters/acp.mjs` | `gemini --acp` (Agent Client Protocol) on the person's own Gemini CLI sign-in; a home of its own only for a chosen key |
| `adapters/opencode.mjs` | `opencode serve` for the open models (OpenRouter, Kimi, DeepSeek, Qwen, GLM, Grok, Mistral, Groq, Ollama), on its own `opencode auth login` store plus keys given here |
| `jsonrpc.mjs` | JSON-RPC over a child's stdio, both directions |
| `github.mjs`, `mcp.mjs` | GitHub through the person's own `gh`; connectors |
| `orb.mjs` | the coders' `orb` tool: a one-tool MCP server behind each session's own token (and the presence's `journal`, `noticed`, `recall`; `earlier` for all but its hands; for its hands, `look` and `push`) |
| `earlier.mjs` | the search behind `earlier`: this conversation's own record, line by line, a few passages back |
| `show.mjs` | the pictures a conversation draws: one the coder shows (`show`) and the person's own, checked by their first bytes, kept as copies within bounds, and given only to a page of their account (`picture.get`) |
| `hands.mjs` | what a hands conversation asks you first: its ask and deny rules, and the hook that reads every command as the shell would (and asks about what it cannot read) |
| `look.mjs` | which addresses are ever opened for a presence (public http(s) only), and the hands' look: a page as a picture, in a headless browser of its own |
| `outward.mjs` | the hands' push: the folder's repository read from its files, your yes on the engine's card, that very commit pushed from a scratch repository with `gh`'s sign-in, and a pull request in the same yes |
| `browser.mjs` | `browser.open`: a public page in your own default browser, without a shell, three in ten seconds at most |
| `keep.mjs`, `wake.mjs` | keep going, the switch; and after a limit, one line at the reset where you chose it (`wake.status`, `wake.set`, `wake.arm`, `wake.cancel`) |
| `bus.mjs` | numbered, replayable events; streamed text and progress gathered per 25ms |
| `store.mjs`, `audit.mjs` | 0600 settings and keys; the local activity record |
| `workspace.mjs` | which folders may be used, what the trust card lists, git with the repo's own programs off |
| `pair.mjs`, `consent.mjs` | pairing codes (shown, or pre-approved by `--pair`) and tokens; yes/no on this machine, in the terminal or the approval page |
| `bin/y3k-code.cjs` | the `y3kode` / `y3k-code` command: checks the Node version, then starts `bin/y3k-code.mjs` |
| `diff.mjs` | the change, shown before it is allowed |
| `providers.mjs` | every provider, how to install it and sign in to it, whether you are signed in, and when a key is used instead |
| `life.mjs` | the site's **life** mode: runs lucid (`lucid.py --serve`, `~/y3k-code/lucid` or `Y3K_LUCID`) on your own Claude sign-in after asking here (`life.run`), passes it the window's own controls, and lets it rest after ten minutes nobody watched (`life.status`, `life.start`, `life.state`, `life.do`, `life.stop`) |
| `dream.mjs` | what a sleeping life dreams of: scenes of days it lived, read from lucid's journal and pictures and never written (`life.dream`, `life.picture`); and what a line said to its presence in the room brings back of them (`life.remember`) |
| `walk.mjs` | a walk through the places a sleeping life has lived in: what each looked like, what was said there, and the ways on, which are the ones it took (`life.walk`, `life.place`); read, never written |

The screen lives in `src/code/` (loaded only when someone opens Code): the
transport to this engine, a reducer that builds everything from events, and
renderers for markdown, diffs, tool cards and the cards that ask.

Tests: `node test/code-engine.test.mjs`, `node test/code-http.test.mjs`,
`node test/code-claude.test.mjs` (a fake `claude` replaying a real recording),
`node test/code-client.test.mjs` (the screen's rules and state),
`node test/code-orb.test.mjs` (the orb tool and its door),
`node test/outward.test.mjs` (the hands' push: which remotes, what is refused before anyone is asked, the card and the yes; a scratch remote and a fake `gh`),
`node test/code-hands-engine.test.mjs` (the hands: from the room, their asks and hook, the model that answered),
`node test/look.test.mjs` (which addresses open, and a real look at a local page when a browser is here),
`node test/wake.test.mjs` (after a limit: armed, sent once at the reset, picked up first, called off; on a clock of its own),
`node test/life.test.mjs` (life; with lucid installed it also runs lucid itself, scripted, in a scratch life).
`node scripts/code-smoke.mjs --shots <dir>` runs the site, this engine and the
fake in Chromium and checks what a person would see. With your own sign-in,
`node scripts/code-real-claude.mjs` drives the real CLI in a throwaway repo;
`OPENCODE_BIN=… node scripts/code-real-opencode.mjs` drives the real OpenCode
against a stand-in model (no provider called). Codex and Gemini are pinned by
`test/code-providers.test.mjs` against fakes built from their own protocols.
