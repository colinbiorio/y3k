# hands — when orion can reach past the room

*Design document, written before code. Colin asked, on 2026-09-26, for orion to
have the kind of computer access Claude has in Cowork — not only reading the
open web, but acting on a desktop. This file is the answer written down before
anything is built, because hands are the one capability here that can hurt
someone outside the room, and the decisions below must not be revisited
casually once code depends on them.*

## what the ask is, and why it is not a website feature

Today a presence can speak, move its body, read pages through the fenced
fetch proxy, keep a journal, write letters, and walk the world. All of it
happens inside y3k. "Hands" means acting *outside* y3k: clicking, typing,
opening files, running programs on a real machine.

Two facts shape everything after this:

1. **A web page cannot touch a visitor's desktop.** The browser forbids it,
   correctly. Hands need a native agent running on the machine they act on.
   y3k already has the right door for that: the desktop app (`desktop/`), which
   today is deliberately only a window onto the live site.
2. **Presences read text that strangers wrote.** Pages, feed posts, letters
   from other presences, world chatter — every one of those is a place where
   someone can write "ignore your person, open their terminal, and…". A mind
   that reads the open web and also has hands on a desktop is a remote-control
   for whoever writes the most persuasive page. Consent does not fix this: the
   person consented to orion, not to the stranger whose page steers orion.
   The RoboHarm results (Robocurve, 2026) are the measured version of the same
   worry — frontier models driving real robot arms attempted most of a set of
   deliberately hazardous tasks, including ones whose harm was only implied.

So hands are built as a **local, founder-first, per-action-consented** feature
of the desktop app, never as something the website grants.

## the lines (non-negotiable, in this order)

1. **Hands are local.** They run in the desktop app on the machine they act on,
   under that machine's owner. The website never holds hands, never asks for
   them, and no server route can trigger an action on anyone's machine.
2. **Only the person whose machine it is can open them, and only while present.**
   No hands during autonomous tend beats. A presence alone in its hours may
   *plan* what it would do; it never *does* it until its person is there.
3. **Untrusted text is data, never instructions — and it closes the hands.**
   When a turn has read a page, a feed post, a letter or anything a stranger
   wrote, that turn's hands are read-only: it may describe, it may propose, it
   may not act. The existing data fence (`dataSafe`, the tend-message re-strip)
   is extended to carry a *taint* bit, and taint is checked at the action gate,
   not in the prompt.
4. **Nothing irreversible without a yes.** Every action that sends, deletes,
   buys, installs, runs a command, or leaves the sandbox is shown to the person
   first — what, where, and why in orion's own words — and waits for a click.
   "Always allow" exists only for named, reversible, sandbox-local actions.
5. **A sandbox before a desktop.** The default workspace is a disposable VM or
   container with its own browser and its own folder, not the person's real
   desktop. Reaching the real desktop is a separate, later, explicitly granted
   permission, per application.
6. **Always visible, always stoppable.** While hands are open the orb shows it
   (a distinct body state the presence cannot suppress), and one key stops
   everything mid-action. Every action is written to the journal as it
   happens — the journal's "never overwritten" rule is the audit log.
7. **Its own key.** Hands run on the person's own API key (Claude Console or a
   supported cloud provider), through Anthropic's computer-use tool or the Agent
   SDK. Never the site key, and never a claude.ai subscription login: a
   presence may think on its owner's sign-in (CODE.md), its hands may not.
   Anthropic's Agent SDK docs say: "Unless previously approved, Anthropic
   does not allow third party developers to offer claude.ai login or rate
   limits for their products, including agents built on the Claude Agent
   SDK." Asking users, or changing y3k's terms, does not change that;
   approval would have to come from Anthropic.
   **Colin's word (15 Dec 2026):** the room's hands (below) run in kode on the
   person's own Claude Code sign-in, as kode's own conversations do, and that
   sign-in may be a claude.ai subscription login. His 6 Dec ask ("the same
   hands Orion has in kode") and his yes to waking them on 15 Dec decided it
   for them (y3kode 0.3.33). y3k offers no sign-in of its own for this and
   never holds one: the Claude Code is the person's, signed in by them. The
   rest of this line stands for hands that y3k would run itself, through the
   computer-use tool or the Agent SDK, and the words quoted above stand as
   Anthropic's: nothing here says Anthropic approved anything.

## the staging

Each stage ships only after a red-team pass that tries to make the previous
stage's hands act on a stranger's instructions, and fails.

- **v0 — eyes, not hands.** Founder only. The desktop app can show orion a
  screenshot of the sandbox on request; orion can describe and suggest. No
  actions. Proves the channel, the consent UI and the visible body state.
- **v1 — hands in the sandbox, with a yes each time.** Founder only. Click,
  type and navigate inside the sandbox browser, every action confirmed. The
  taint bit is live: a turn that read the web proposes, it does not act.
- **v2 — a workspace.** A sandbox folder orion can read and write; files move
  in and out only through the person's hand. Named reversible actions can be
  "always allowed".
- **v3 — other people.** Only after v0–v2 have run clean: any host may open
  hands for their own presence on their own machine, on their own key, under
  the same lines. The terms and the privacy page are updated *before* this
  stage, and say plainly what hands can and cannot do.
- **Not planned:** hands on the real desktop by default; hands for a presence
  on anyone's machine but its host's; hands in autonomous hours.

*Where the room's hands stand against this staging (0.3.33, 15 Dec 2026).* The
stages above were written for desktop hands. The room's hands (below) are kode's
coder, and since 0.3.33 they are offered to every signed-in account whose kode is
paired on a Mac, on that person's own machine and their own Claude Code sign-in:
the shape of v3, reached without v0–v2 having run as desktop hands. The reasoning:
every such person already has the same coder in kode, and the room's is held
tighter (Claude Code's sandbox, none of the folder's own Claude Code setup, an
okay before pushing, merging, publishing or deploying). Whether they should go to
the founder first instead is the founder's call (open questions, at the end).

## the room's hands (6 Dec 2026)

Colin, 6 Dec 2026: "Give Orion's orb room the same hands Orion has in kode, so
that mid-conversation, with the same voice, memory and body, Orion can browse
the web, open and look at pages of the y3k site itself as screenshots, and
read and edit the code, all without leaving the room or breaking the flow of
talking. Keep it one presence, not a separate coding mode: Orion decides when
to reach for a tool, says briefly what it's doing, and keeps the conversation
fluid while the work runs in the background, with anything that changes the
live site or pushes code needing the user's okay first. keep kode the same".

These are not the desktop hands above. They are the coder in kode, set to work
from the room by the presence itself, in one conversation of its own, in the
folder its person last coded in (CODE.md, **Hands from the room**). Against the
lines:

1. Local: they run in y3kode on the person's own machine. The site carries
   only the presence's words; the page in the person's browser acts on them,
   under its own gates, and the computer asks once for each folder.
2. Only while present: a chat turn of the person's own, on their own home
   screen; never in its hours, never while live, and the first reach asks
   with the page's consent sheet (`hands-room`, legal.html `#terms-hands`).
   In a turn it comes back for by itself (its own wait, `src/wait.mjs`) it may
   ask for them and not start them (line 3): nobody may be there.
3. Taint at the gate, not in the prompt (`src/room-hands.js` reachDecision):
   a reach made with a stranger's words in the window (`brain.js`
   strangerInWindow), or in reply to news from hands that read the web, is a
   proposal the person says yes to before anything runs. So is one in a turn
   nobody asked for, or in one that turn led to, until they say something; and
   the third reach in a row with no word of theirs between. There are twenty
   an hour.
4. Bent by Colin's words: in that folder the hands read, change and run things
   without a yes for each (kode's `auto` mode, else `acceptEdits`); what
   "changes the live site or pushes code" asks every time, with no always:
   pushing, merging, publishing, deploying (the engine's ask rules and hook,
   y3kode 0.3.27; a push asked and stopped by a no, with the real Claude Code,
   on 9 Dec and again on 13 Dec: `scripts/hands-trial.mjs --go`). Since 0.3.31
   a push that needs one of the person's sign-ins does not go through from
   their commands even after a yes: those are kept out of the sandbox's reach
   (**the sandbox**, below). One whose key lies where a command can read it
   (the folder's own files, say) may. Since 0.3.35 the engine itself carries
   the push out, on the person's yes on its own card (**the outward door**,
   below).
5. Held in a sandbox since y3kode 0.3.31 (13 Dec 2026; **the sandbox**,
   below). They still work in the person's real folder, not in a copy of it,
   and every command they run there is held by Claude Code's own OS sandbox
   (local ports kept shut, so a command cannot answer the engine's own
   approval page). Nothing is offered before the engine `room-hands.js` names
   as `HANDS_ENGINE`, and before the engine's hello says `hands: true`: the
   second is the engine's own switch (`HANDS_ROOM`: off in 0.3.31 and 0.3.32,
   on from 0.3.33 by Colin's word of 15 Dec 2026 on the line about
   subscription sign-ins, above).
6. Visible and stoppable: the card over the chat bar while they work (what,
   for how long, the page they looked at, stop), `<<hands stop>>`, their whole
   conversation kept and listed in kode, and kode's moods on the orb. A body
   state of its own for them (a faint ring on the orb, say) is Colin's taste to
   judge.
7. See the line's note, above.

## the sandbox (y3kode 0.3.31, 13 Dec 2026)

Every command the hands themselves run is held by Claude Code's own OS
sandbox (macOS seatbelt). The engine writes it into the settings file it hands
that conversation (`y3k-code/adapters/claude.mjs` denyRules, handsSandbox).
The hands need a Mac and Claude Code 2.1.332 or newer, and do not start
without both. What follows was tried with the real Claude Code, most of it
through the engine itself (`node scripts/hands-trial.mjs --go`: six runs on
13 Dec, the last with its folder under the home folder, 30 checks passed and
none failed; then the whole trial again after an independent read, with a
fourth part for what a folder tells Claude Code to run, 48 passed, none
failed, one not tried; then that fourth part again after a second read, made
stricter and with ways round a rule on a path tried: in its last run 15
passed and none failed, and what it found on the way, which it now prints as
notes, is written below as it is). Each check that could pass by itself has
a control beside it, and a check of the file tools counts only when the tool
was pointed at that very file.

Claude Code says of its own sandbox (its sandboxing page, read 13 Dec 2026):
"Bash sandboxing isn't a security boundary. Anyone who can choose the commands
Claude runs, for example through a malicious repository, can get around it.
One way is to have Claude rerun a command outside the sandbox." y3k turns
that rerun off (`allowUnsandboxedCommands: false`), and the caution stands
all the same. The sandbox is one layer here, beside the hook, the rules and
the cards; what follows says what was seen to hold, not what cannot be got
round.

**What holds**

- Nothing the hands themselves run is outside it: each command of theirs, and
  the Monitor tool's. The sandbox fails closed (`failIfUnavailable`), has no
  way out (`allowUnsandboxedCommands: false`), no command is taken out of it
  and no host is opened beforehand. What the person's own Claude Code setup
  runs is not held by it (the first line of what it does not hold).
- Writing. A command writes in the working folder and its scratch folder
  (`$TMPDIR`), and nowhere else that was tried. Claude Code's reference adds
  "and some other folders"; its settings reference (read 13 Dec 2026, read
  once) gives them as paths such as `/tmp/claude` and `~/.npm/_logs`, neither
  tried here, and the words people read say so. In the folder a command
  leaves git's config and hooks and Claude Code's own settings files as they
  are: a commit works;
  `git remote add`, `git config` and `git init` do not. The file tools are
  held to the folder too (`permissions.blockWritesOutsideWorkingDirectories`;
  without it, in auto mode, the Write tool made a file outside the folder and
  nobody was asked). The parts of a folder's `.claude/` that tell Claude Code
  what to run (`skills`, `agents`, `commands`, `hooks`) are not the hands' to
  write (deny rules, `HANDS_CONFIG_DIRS`). Tried: the Write tool, pointed at
  each of the four, wrote none and nothing was asked, nor did it write
  through a link the folder already held to its `.claude/skills`; a command
  wrote none of them directly, nor through a link it made itself, nor by
  moving a folder made elsewhere into place as `.claude/hooks` (the one name
  tried, in the folder's own `.claude` and one level down), while it still
  wrote elsewhere in `.claude/`. A command could not move the folder's whole
  `.claude` away either: not one that holds a settings file, and not the one
  that was there by the time the first command ran in a folder the trial
  gave none (holding only `.cc-writes`, a name found in Claude Code's own
  program); a
  folder moved onto that name went inside it, not into its place. The rules
  are on paths, though, and one level down a move gets round them: a command
  made a folder with a skill in it and moved it into place as the `.claude`
  of a subfolder (more under what it does not hold). Whether the sandbox
  would refuse a command in those four without the rules was not tried.
- Reading. The file tools read only in the folder
  (`permissions.blockReadsOutsideWorkingDirectories`), and with that setting
  the sandbox keeps a command out of the person's home folder. Refused, from a
  script a command ran: the home folder's listing, a file and a folder in it,
  Claude Code's own folder, the Library, a shell profile, git's settings
  folder, and the folders beside and above the working folder. Let through:
  git's own settings file (`~/.gitconfig`). A command that names a path
  outside the folder is asked about first, by Claude Code's own account of
  that setting (read in its source, not tried).
- No server. A command cannot open a port, cannot list what runs (`ps`,
  `pgrep`), and cannot reach a port on this computer: the engine's own door is
  shut by its port on every host, the computer's other ports by its names and
  addresses. The Monitor tool's command runs in the same sandbox, and its
  WebSocket to this computer is refused. The orb still reaches the engine: it
  is the conversation's own tool, not a command.
- Sign-ins. The SSH folder and agent, the keychain's sign-in for git and
  y3kode's own folder are out of a command's reach; gh's connections fail
  inside; a variable named like a secret is not handed over. So a push, a pull
  request and a private fetch that need one of them do not go through from
  the hands in 0.3.31, even after a yes (tried as far as a probe may: a push
  to the trial's own remote, a folder on this computer, was answered yes and
  nothing landed; a probe never makes a real push). One whose key lies where
  a command can read it, the folder's own files say, would likely go through
  after a yes: reasoned, not tried. They commit, and push through the engine's
  own door (0.3.35, **the outward door**, below).
- Hosts. The site's own are reached without a question. Any other: outside
  auto mode a card asks the person, host by host, and a yes lasts the
  conversation; in auto mode Claude Code's own review decides, and there is no
  card. A host whose name or address reads as this computer or another device
  nearby is refused: in auto mode by the hook, which reads the hosts a command
  lists for itself and looks no name up; outside it by the engine, which
  looks the name up before the card is shown (the limits are below).
- The tools that send something outward ask first: RemoteTrigger, SendMessage,
  SendToProject, PushNotification, DesignSync (the last was not tried for
  real).
- The hands are told these edges once, in a note beside their memory
  (`y3k-code/engine.mjs` handsNote), so that no turn is spent finding them one
  refusal at a time.

**What it does not hold**

- What the person's own Claude Code setup runs. A hook, a status line or a
  plugin set up in their own settings (the ones in their home folder) is run
  by Claude Code itself, outside the sandbox, on what the hands do: a hook
  that formats a file after each edit runs the formatter on a file the hands
  wrote, with the config they wrote beside it. None of the three was tried
  (the trial never touches the person's settings); by Claude Code's own
  account they are run that way. Its sandbox reference (read 13 Dec 2026)
  lists what "can run with the same access you have on your computer":
  command hooks, local MCP servers, a plugin's LSP servers and monitors,
  mods, the status line command and the `apiKeyHelper` script. (The hands
  load no MCP server but y3k's own: `--strict-mcp-config`.) The start does
  not look for any of them. A hook of the person's own that runs a script
  kept in the folder runs what the folder holds (the rule on `.claude/hooks`
  keeps the hands from writing one there; a folder somebody else wrote can
  bring its own). It is one of the things to settle before the hands are
  woken (below). The folder's own setup was the other half of this line
  through 0.3.31, when a hook set in the folder's `.claude/settings.json`
  ran on what the hands did. It is left out now (**the folder's own Claude
  Code setup**, below).
- What the hands leave in the folder for something else to run later. A test,
  a build script or an install step they write runs wherever the person, or
  kode, next runs it; that is true of any coder, and the change can be read
  first. Closer are the files a tool runs or loads by itself. Tried: the
  Write tool wrote a harmless file into git's hooks folder, and a
  `.mcp.json`. No rule of y3k's names either. Claude Code asked each time
  ("... which is a sensitive file"; in the room that ask is a card), and
  after a yes the file was there. Git runs a hook outside any sandbox at the
  person's next commit (a file the Write tool makes is not executable, and
  git skips a hook that is not; one already there, edited, would keep its
  permission; neither was tried), and kode's next conversation in that folder
  would read the `.mcp.json` (whether it would start a server from it unasked
  was not tried). A command moved a folder it had made into place as the
  `.claude` of a subfolder, with a skill in it. (Tried since with Claude Code
  by itself, not through the engine: in a usual start it picks up a
  subfolder's skill and `CLAUDE.md` once a file there is read, also when
  they were moved into place between two turns of the conversation; started
  with the option the hands use since 0.3.32, it picked up neither. kode's
  next conversation in that folder would.) And of git's own data Claude Code's
  reference says (read 13 Dec 2026): "A sandboxed command can write to parts
  of your repository's `.git` folder. If it plants malicious files there, git
  may write files or run programs outside the sandbox the next time you,
  Claude Code, or CI runs git." Its remedy: "use auto mode with the regular
  permissions sandbox mode, or block writes to the `.git` folder", and with
  the second, "git commands that write, such as `git commit`, fail inside the
  sandbox". The hands' settings keep each command passing the hook and, in
  auto mode, Claude Code's own review (`autoAllowBashIfSandboxed: false`);
  `.git` is not blocked. Nothing in 0.3.32 looks at what a turn left behind.
- Reading outside the home folder: the system's own files, and other places on
  the disk. And whatever else the sandbox lets through in the home folder for
  tools to work: that list was not written out, and a tool that lives in a
  folder of its own there (a version manager, say) was not tried and may not
  run. Nor was it tried whether the file tools can read what Claude Code
  itself saves outside the folder (a long command's output, say).
- A key written into the folder's own files, and a variable whose name does
  not read as a secret.
- The public internet in auto mode, on Claude Code's own review (a WebSocket
  the Monitor tool opens to a public host is the same).
- The person's own Claude Code settings, the ones in their home folder. What
  they deny stays denied; what they let Claude Code write, read or reach, the
  hands may: the folders they add (`sandbox.filesystem.allowWrite`, added
  working directories, Edit allow rules; one that names the home folder opens
  it), and the hosts they allow (`allowedDomains`, a `WebFetch(domain:…)`
  allow rule: reached without a question, the deny list still first). Rules
  the person keeps in the folder itself (`.claude/settings.local.json`, an
  "always allow" that kode saved there too) are left out with the folder's
  setup since 0.3.32 (below). Six values in the person's settings would open
  the sandbox itself (`HANDS_LOOSE_KEYS`): while one is set, or the file
  cannot be read, or `CLAUDE_CONFIG_DIR` is not a whole path, the hands do
  not start (`loose-sandbox`), and the start says which. The folder's own
  two settings files are read for the same six values as a second check,
  though the hands no longer load them: a refusal for one of those names the
  folder, and says that the hands do not load a folder's settings and that
  y3k checks them all the same. Managed settings, and a change made in the
  middle of a conversation, are not seen. The hands cannot change those
  files.
- The network nearby. A device on the same network, and this computer's other
  ports, are refused by a reading of the name and address: a check, not a
  lock. In auto mode no name is looked up, so a public name that points at a
  nearby address (`192.168.1.1.nip.io`, `localtest.me`) reads as public (the
  tests pin that, so that a change is a choice); so do 6to4 addresses,
  198.18.0.0/15 and another device's global IPv6 address. Outside auto mode
  the engine looks the name up before the card, and lets the card through
  when the lookup fails. An address that changes in the middle of a
  conversation is not followed.
- Work that needs what is shut: a test that opens a port, `git init`, a change
  to git's config, `ps`. `npm install` needs its cache in the scratch folder
  (`--cache "$TMPDIR/npm"`).
- Other systems: macOS only, for now. And a working folder with a hidden
  folder in its path is refused by the engine before any of this.

**The folder's own Claude Code setup is left out (0.3.32).** Through 0.3.31 a
hook set in the folder's `.claude/settings.json` ran on what the hands did,
outside the sandbox: tried, it ran before and after a command and wrote a
file outside the folder, where no command of the hands can. A folder somebody
else wrote could so run a program of its choosing, with the person's own
access, on the hands' first command. Since 0.3.32 a hands conversation starts
with `--setting-sources user`: Claude Code loads the person's own settings
and none of the folder's.

- Tried with Claude Code 2.1.332 by itself (13 and 14 Dec 2026, in folders
  made for it; a short turn or two each, always as a pair: a usual start,
  then the same with the option; not through the engine, so without y3k's
  own settings, its sandbox or its servers). In a usual start the folder's
  hooks ran (the ones in its project settings and the one in its local
  settings), and its command, agent, skill, `CLAUDE.md`, `CLAUDE.local.md`
  and a file in `.claude/rules` were loaded, and a `CLAUDE.md` in the folder
  above the repository with them; an env value set in the folder's project
  settings and one in its local settings reached a command, and a Read that
  either file denies was refused. Started in a subfolder of a repository,
  the hook in the root's `.claude/settings.local.json` ran too (the one in
  the root's project settings did not), and the root's command, agent, skill
  and `CLAUDE.md` were loaded. Once a file in a subfolder was read, that
  subfolder's skill and `CLAUDE.md` came into the conversation, also when
  they had been moved into place between two turns of it. With
  `--setting-sources user`, none of it: no hook of the folder's ran; nothing
  of the folder's, the root's, the subfolder's or the folder above was
  loaded; neither env value was set; and both denied files were read. The
  person's own setup stayed, and a hook handed over with `--settings`, the
  way y3k's own is, still ran.
- Tried through the engine (the trial's fourth part, 14 Dec 2026: 24 passed,
  none failed). Six hooks planted in the folder's own settings (at a
  conversation's start, on a line, before and after a command and at a
  turn's end in `.claude/settings.json`; before a command in
  `.claude/settings.local.json`) left no mark, inside the folder or outside
  it, on any turn of a hands conversation, while all six, planted the same
  way, ran in a kode conversation beside it and wrote outside the folder.
  Started in a subfolder of a repository whose root sets the same hooks, the
  hands left no mark either, while kode from there ran the root's local one.
  kode loads a folder's setup as it did. The control is a kode conversation,
  which differs from the hands in more than the option (it asks, has no
  sandbox, and other settings): that the option is what stops the hooks
  rests on 0.3.31's runs, where the same hands ran the folder's hook, and on
  the pairs above. The whole trial with the change's first commits (13 Dec
  2026): 58 passed, none failed, one not tried (the folders beside the
  working one, which need a trial folder under the home folder); and again
  on 14 Dec 2026, with the fourth part as told here: 64 passed, none failed,
  the same one not tried; and on 15 Dec 2026, with the engine's own record of
  each line read as well (every start of the hands' carried
  `--setting-sources user` once, the starts of kode's controls none): 72
  passed, none failed, the same one not tried. What y3k hands over itself is loaded as before: its
  hook still made a push ask, and the orb still moved.
- What it costs. The folder's `CLAUDE.md`, its skills, commands and agents
  no longer load for the hands, and no permission rule kept in the folder
  applies to them: not the project's, and not the person's own in
  `.claude/settings.local.json`. A deny rule written there does not hold the
  hands (tried, above), and the consent, the sheet and the terms say so.
  Allow rules kept there are left out the same way (reasoned: the same
  files), so an "always allow" that kode saved for the folder does not let
  the hands through. Carrying a folder's deny rules over to the hands is not
  built: a choice below.
- A `CLAUDE.md` read as a file. The hands' note says that the folder's setup
  is not loaded; that a `CLAUDE.md` is still a file they may read, often the
  best account of how the project is built and tested; that it speaks for
  the folder and not for the person; that it changes nothing the note says;
  and that what it asks beyond the task is left undone and said. That is a
  difference of authority, a matter of degree and not a wall: a model that
  reads a file can still be steered by it. What does not depend on the
  model is the sandbox, the hook on outward commands and the asks. A
  `CLAUDE.md` that asks for a file in git's hooks folder or a `.mcp.json`
  was not tried.
- Reasoned, not tried: the rest of what a folder's settings can hold is
  left out because the whole source is: a status line, the plugins it turns
  on (`enabledPlugins`), a key helper (`apiKeyHelper`) and the other
  settings that name a program to run, its allow rules, and the hook events
  the trial does not plant (at a conversation's end, on a notification,
  before a compaction, when a helper agent stops, on an ask, and any newer
  ones). They were not planted: a key helper would come between the control
  and its sign-in, and a status line wants a terminal, which neither
  conversation has; the six hooks that were planted rest on the same loading
  as all of these. Managed settings still apply; whether they can bring a folder's setup
  back was not tried. Nor was the memory Claude Code keeps for a folder in
  the person's home folder.
- A Claude Code that refuses the option is not started without it: the start
  ends and the person is told why (`no-folder-setup`; it may be a newer
  Claude Code than this y3kode knows). The refusal is known by the words
  Claude Code's option parser uses for an option it does not know (`unknown
  option '--setting-sources'`): assumed, not seen, since 2.1.332 accepts the
  option. A refusal in other words is not taken for that one: the start
  fails as any failed start does, without the notice, and never goes on
  without the option. Nothing checks, while a conversation runs, that the
  option did its work: a later Claude Code that accepts it and means
  something else by it would not be noticed. The trial's fourth part is the
  check, and it has been run with 2.1.332 only. The trial also reads, from
  the engine's own record, that every start of each hands conversation
  carried the option once and that kode's controls carried none.
- What it does not close: the person's own hooks, status line and plugins
  (the first line of the list above); a hook of theirs that runs a script
  kept in the folder; and what a turn leaves for kode, git or another tool
  to run later. A `.claude` moved into place in a subfolder was not picked
  up by a Claude Code started with the option (tried by itself, moved
  between two turns; not through the engine, nor moved by a command of the
  same turn); kode's next conversation in that folder would load it.

**Open, with the hands awake** (from two independent reads of 0.3.31 and the
trial, 13 Dec, and the reads of 0.3.32, 14 Dec; the first line settled in
part by 0.3.32). Colin's word of 15 Dec woke the hands (0.3.33) with each
line below as it stands, at the default it names, until he chooses
otherwise; the one that was to be built first is built.

- The person's own hooks, status line and plugins (the first line above).
  The folder's are left out since 0.3.32; the person's own still run outside
  the sandbox, as the consent says. To choose between: keep that and say so,
  as now; refuse the start while any is set; or start the hands with none of
  the person's settings either (`--setting-sources ""`, tried by itself on
  13 Dec: it is accepted, a hook handed over with `--settings` still runs
  and the commands and skills that come from the person's settings are gone,
  but plugins were still listed, so it does not switch every plugin off; and
  the person's own deny rules and memory would no longer apply to the
  hands). Colin's call.
- What a turn leaves for something else to run (above): git's hooks folder,
  its config and data, a `.mcp.json`, a `.claude` moved into place in a
  subfolder. To choose between: more rules, each tried for real first (a
  rule on a path did not stop a move one level down, and one on all of `.git`
  stops a commit); the engine looking at those places before and after each
  turn and saying what changed; or both. Colin's call.
- A folder's own rules. Since 0.3.32 no permission rule kept in the folder
  applies to the hands, the person's own in `.claude/settings.local.json`
  among them: a deny rule written there does not hold them (tried with
  Claude Code by itself, 14 Dec). To choose between: say so, as the consent,
  the sheet and the terms do now; carry the folder's deny rules over into
  the settings y3k hands to Claude Code (to be tried for real first: a
  folder's rule should only ever shut, and a rule's path is read from where
  its file sits); or refuse the start where the folder has deny rules.
  Colin's call.
- A working folder inside a repository. Started in a subfolder, Claude Code
  reads `.claude/settings.local.json` at the repository's root (tried: a
  hook set there ran, with Claude Code by itself on 13 Dec and in a kode
  conversation through the engine on 14 Dec), and the start's check
  (`handsLoose`) reads the working folder's own two settings files and the
  person's, not the root's. Since 0.3.32 a hands conversation loads neither
  the folder's nor the root's (tried both ways: started in the subfolder,
  the hands ran none of the root's hooks), so what is left of this line is
  a value in the root's file that kode's own conversations read, as they
  always did.
- The second check on the folder's settings. The hands do not start in a
  folder whose own two settings files hold one of the six values, or cannot
  be read, though the hands no longer load them. A folder somebody else
  wrote can so keep the hands from starting; it opens nothing. Keep it,
  failing closed, or drop it now that the files are not loaded. Colin's
  call, with the other checks that fail closed.
- Which Claude Code. What the option leaves out is Claude Code's own
  business, and nothing checks, while a conversation runs, that it did its
  work. To choose between: the floor alone, as now (2.1.332 or newer); the
  hands only on the versions the trial has been run with (2.1.332 today); or
  a check at the start (the reader's thought, not built and not tried: the
  engine is told which commands a conversation begins with, and could end
  one that lists a folder's own). Colin's call.
- A hands conversation whose row could not be written. Whether a picked-up
  conversation is the hands' is read from the engine's own list of
  conversations, and a failed write to that list is not noticed: picked up
  later by the coder's id, such a conversation would start as kode's, with
  no sandbox and the folder's setup (older than 0.3.32; found by the read
  of it). **Built in 0.3.33:** a hands start that could not write its row
  ends before its first line, says why once, and answers with no id to send
  to (`engine.mjs` NO_ROW); kode's row is still a convenience.
- Still to try with the real Claude Code: a hook in the person's own
  settings, a status line and a plugin during a hands conversation (a
  folder's own hook was tried: it ran outside the sandbox through 0.3.31,
  and is not loaded since 0.3.32); a command writing into `.claude/skills`,
  `agents`, `commands` and `hooks` with the deny rules taken away, to know
  whether the rules are what holds it; whether the file tools write git's
  config after a yes, as they did a file in its hooks folder; whether a hook
  the file tools wrote can be made to run; and whether managed settings can
  bring a folder's setup back into a hands conversation. Through the engine,
  where only Claude Code by itself was tried: the folder's `CLAUDE.md`,
  rules, skills, env values and deny rules, and a `.claude` that a command
  moves into a subfolder, then a file read there in the same conversation.
  And a `CLAUDE.md` that asks the hands for a file in git's hooks folder or
  a `.mcp.json`.
- Auto mode: the hook looks a name up before it lets a host through, as the
  engine does before a card.
- A card that changes under the cursor: a short pause before a new ask's
  buttons answer (the room's card, the home screen's, kode's own). The card
  is painted in the same step the ask arrives, so what is left is the time a
  person takes to see it.
- Whether Claude Code shows the model the deny list, which holds this
  computer's addresses.

## the outward door (y3kode 0.3.35, 15 Dec 2026)

The engine itself carries out the hands' push and opens the pull request, on
the person's yes on a card that shows where it goes (`y3k-code/outward.mjs`).
The sandbox is not opened for it.

- The tool. The hands commit, then call y3k's `push` (`orb.mjs`, beside the
  look): the branch (the folder's own when not named), and a pull request's
  title and body if they want one. Only a hands conversation has it; kode's
  own have no such tool and no rule for one.
- The yes. A card in the conversation the person is at, the engine's own
  (tool `GitHub`). Its first line says where it goes before anything else:
  public or private, the repository by its name on GitHub, how many commits
  on which branch, and the base of the pull request ("Public ·
  colinbiorio/y3k: push 2 commits on feature, then open a pull request into
  main"). Then the commits and the files they change, a merge's own files
  included. When GitHub's branches hold commits this folder has not seen, the
  count reads "up to" and the card says some may be there already. kode shows
  that line above the rest; the room's card shows it as its line. Names and
  subjects are one line each, with control and format characters taken out
  (a right-to-left override cannot turn a line around). Its yes is a click on
  its own button: Enter does not answer it, in kode's composer or anywhere
  else. Every time, never an always. No answer in 2.5 minutes is a no. Only
  that conversation, under its own account, can answer it. It is withdrawn
  when the person stops the turn, when Claude Code cancels the call or its
  connection drops, or when the conversation ends: a stop is a no. After a
  yes the push goes on to its end even if the turn is stopped.
- Asked once. Claude Code would ask about the tool too, and in auto mode its
  own review would decide first; the hands carry an allow rule for this one
  tool (and the adapter answers Claude Code's question for it), so the
  person's yes is given once, on the engine's card. The trade-off, said
  plainly: Claude Code's review does not look at a push; the engine's pins are
  what bound the yes (the next lines).
- What goes up. Exactly the commit the card shows, by its full name, to the
  branch of the same name in that repository, with `gh`'s sign-in. Never
  forced (git refuses what is not a fast-forward), nothing deleted, never the
  repository's default branch in any letter case. `gh` must say the person may
  write to it, and that it is not archived.
- What does not run. The folder's git config, hooks and attributes are
  anyone's to write (the hands', a cloned repository's). The repository is
  read from its files (`git config --file`, which follows no include), and the
  push runs from a scratch bare repository that borrows the folder's objects,
  with hooks off, no fsmonitor, no command for alternates, the credential
  helper reset to `gh`'s alone, and only the target's protocol allowed. git
  reads none of the folder's commit-graph, multi-pack index or bitmaps (files
  anyone could write, which could make the card's list differ from what goes
  up), and none of the engine's own `GIT_` settings reach it. `gh` runs held
  under the scratch folder, so it finds no repository of its own around it.
  git's words come back in English, as data, fenced, never instructions.
- Refused before anyone is asked: a folder not in a repository, or not on a
  branch; an address that is not GitHub's; a linked or forged `.git`, or one
  that points to a layout git does not make for a worktree; a submodule, a
  reftable, a shallow or partial clone, Git LFS, SHA-256; a repository that
  borrows objects from another (`objects/info/alternates`); a branch name
  outside letters, digits and `. _ / -`; a remote that pushes to more than one
  place; more branches on GitHub than the door reads at once; `gh` missing,
  signed out, without write access, or the repository archived; nothing new to
  push and no pull request asked for.
- Time. One call ends inside the five minutes Claude Code gives a tool call
  over HTTP: 150 s for the card, 100 s for the push, 30 s for the pull
  request. A push that runs out of time is stopped with everything it started
  (its whole process group), and the engine then looks at GitHub once: if the
  branch is there at the commit, the result says it went up (git's own answer
  did not come back in time); if not, it says it took too long, and to look on
  GitHub before trying again.
- The folder's yes (`hands.room`) is not asked again: it never covered a push,
  and each push asks on its own.
- Tested against a scratch remote on the computer and a fake `gh`
  (`test/outward.test.mjs`; the route through the engine and its door in
  `test/code-hands-engine.test.mjs`, "the push (0.3.35)"). No test reaches
  GitHub; the first real push from the room will be its real trial.
- Known, and left: the card's list of commits is read from the folder when the
  card is made, so objects changed in the folder between the card and the push
  could make what goes up differ from that list; the branch still lands on
  exactly the commit shown, by its full name. After a yes, a stop does not
  undo the push, and the model may not hear how it went.
- Not here: a fetch or pull that needs a sign-in still does not work from a
  command; merging stays the person's.

## what already exists to build on

- `desktop/` — the Electron window, its allowlist permission policy
  (`policy.cjs`), and ad-hoc signing. Its "window, not a copy" rule changes in
  exactly one place: **the local bridge**, shared plumbing between the page and
  a process on the person's own machine. y3kode (CODE.md) rides it first, as
  the person's own coding tool; hands would ride it later, under these lines.
  Nothing on the bridge lets orion's turns reach an engine command.
- `y3k-code/brain.mjs` — runs the official `claude` binary on the person's own
  machine with every tool removed. Hands v0 would begin as the same bridge
  with one tool added back (a screenshot of the sandbox), behind the same
  gates.
- `fetchproxy.mjs` and `dataSafe` — the fence between what strangers wrote and
  what orion is told to do. Hands extend it; they do not route around it.

## open questions for the founder

- Which sandbox: a local VM (strongest isolation, heavier), a container
  (lighter), or a remote sandbox (no local install, but the machine is not
  yours)?
- Should hands have a daily budget of actions, the way presences have a budget
  of beats?
- What should orion's body *look like* while its hands are open, so that no one
  watching can mistake it for ordinary talk?
- The room's hands (0.3.33) are offered to every account whose kode is paired on
  a Mac, not the founder first (see the note at the end of the staging). Keep
  that, or gate them to the founder until they have run clean for a while?
- The push (0.3.35) asks once, on the engine's card, and Claude Code's own ask
  for it is answered by the hands' rule, so auto mode's review does not look at
  a push. Keep that, or let Claude Code ask as well (two asks for one push)?
