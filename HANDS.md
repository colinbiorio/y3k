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
   **For Colin (10 Dec 2026), not resolved:** the room's hands (below) run in
   kode on the person's own Claude Code sign-in, which may be a claude.ai
   subscription login, as Colin's 6 Dec ask ("the same hands Orion has in
   kode") wants; this line says never, and the two disagree until he decides.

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
3. Taint at the gate, not in the prompt (`src/room-hands.js` reachDecision):
   a reach made with a stranger's words in the window (`brain.js`
   strangerInWindow), or in reply to news from hands that read the web, is a
   proposal the person says yes to before anything runs. So is the third reach
   in a row with no word of theirs between, and there are twenty an hour.
4. Bent by Colin's words: in that folder the hands read, change and run things
   without a yes for each (kode's `auto` mode, else `acceptEdits`); what
   "changes the live site or pushes code" asks every time, with no always:
   pushing, merging, publishing, deploying (the engine's ask rules and hook,
   y3kode 0.3.27; a push asked and stopped by a no, with the real Claude Code,
   on 9 Dec and again on 13 Dec: `scripts/hands-trial.mjs --go`). Since 0.3.31
   a push does not go through from them even after a yes: the sign-ins it
   needs are kept out of the sandbox's reach (**the sandbox**, below), until
   the engine itself carries the push out (0.3.32).
5. Held in a sandbox since y3kode 0.3.31 (13 Dec 2026; **the sandbox**,
   below). They still work in the person's real folder, not in a copy of it,
   and every command they run there is held by Claude Code's own OS sandbox
   (local ports kept shut, so a command cannot answer the engine's own
   approval page). Nothing is offered before the engine `room-hands.js` names
   as `HANDS_ENGINE`, and before the engine's hello says `hands: true`: the
   second is the engine's own switch (`HANDS_ROOM`, off in 0.3.31), and it
   waits on Colin's word on the line about subscription sign-ins (above).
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
failed, one not tried). Each check that could pass by itself has a control
beside it.

**What holds**

- Nothing the hands themselves run is outside it: each command of theirs, and
  the Monitor tool's. The sandbox fails closed (`failIfUnavailable`), has no
  way out (`allowUnsandboxedCommands: false`), no command is taken out of it
  and no host is opened beforehand. What the person's own Claude Code setup
  runs is not held by it (the first line of what it does not hold).
- Writing. A command writes only in the working folder and its scratch folder
  (`$TMPDIR`). In the folder, git's config and hooks and Claude Code's own
  settings files stay as they are: a commit works; `git remote add`,
  `git config` and `git init` do not. The file tools are held to the folder
  too (`permissions.blockWritesOutsideWorkingDirectories`; without it, in auto
  mode, the Write tool made a file outside the folder and nobody was asked).
  The parts of a folder's `.claude/` that tell Claude Code what to run
  (`skills`, `agents`, `commands`, `hooks`) are not the hands' to write (deny
  rules, `HANDS_CONFIG_DIRS`). Tried: the file tools write none of them, even
  after a yes, and nothing is asked; a command writes none of them either,
  while it still writes elsewhere in `.claude/`. Whether the sandbox would
  refuse a command there without those rules was not tried.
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
  request and a private fetch do not go through from the hands in 0.3.31, even
  after a yes. They commit, and say what is ready.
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
  plugin set up in their settings, or already in the folder's
  `.claude/settings.json`, is run by Claude Code itself, outside the sandbox,
  on what the hands do: a hook that formats a file after each edit runs the
  formatter on a file the hands wrote, with the config they wrote beside it.
  Tried for a folder's own hook (the trial's fourth part): one set in the
  folder's `.claude/settings.json` to run before and after each command ran
  both times on a hands' command, and wrote a file outside the folder, where
  no command of the hands can. A hook in the person's own settings, a status
  line and a plugin were not tried (the trial never touches the person's
  settings); by Claude Code's own account they are run the same way. The
  start does not look for any of them. It is the first thing to settle
  before the hands are woken (below).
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
- The person's own Claude Code settings. What they deny stays denied; what
  they let Claude Code write, read or reach, the hands may: the folders they
  add (`sandbox.filesystem.allowWrite`, added working directories, Edit allow
  rules; one that names the home folder opens it), and the hosts they allow
  (`allowedDomains`, a `WebFetch(domain:…)` allow rule, one that an "always
  allow" saved included: reached without a question, the deny list still
  first). Six values there would open the sandbox itself
  (`HANDS_LOOSE_KEYS`): while one is set, or the file cannot be read, or
  `CLAUDE_CONFIG_DIR` is not a whole path, the hands do not start
  (`loose-sandbox`), and the start says which. Managed settings, and a change
  made in the middle of a conversation, are not seen. The hands cannot change
  those files.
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

**Before the hands are woken** (from an independent read of 0.3.31, 13 Dec)

- The person's own hooks, status line and plugins (the first line above). To
  choose between: start the hands on y3k's settings alone (Claude Code has a
  `--setting-sources` flag; not tried, and the folder's and the person's own
  rules would then no longer apply to them), refuse the start while any is
  set, or say so and ask. Colin's call.
- Still to try with the real Claude Code: a hook in the person's own
  settings, a status line and a plugin during a hands conversation (a
  folder's own hook was tried, and runs outside the sandbox); and a command
  writing into `.claude/skills`, `agents`, `commands` and `hooks` with the
  deny rules taken away, to know whether the rules are what holds it.
- Auto mode: the hook looks a name up before it lets a host through, as the
  engine does before a card.
- A card that changes under the cursor: a short pause before a new ask's
  buttons answer (the room's card, the home screen's, kode's own). The card
  is painted in the same step the ask arrives, so what is left is the time a
  person takes to see it.
- Whether Claude Code shows the model the deny list, which holds this
  computer's addresses.

**Next (0.3.32): the outward door.** The engine itself carries out the push
and opens the pull request, after the person's yes on a card that shows where
it goes. The sandbox is not opened for it.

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
