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
   on 9 Dec: `scripts/hands-trial.mjs --go`).
5. Not yet: they work in the person's real folder, not a sandbox. Claude Code's
   own OS sandbox for their conversations was tried on 10 Dec 2026 and is to be
   switched on in y3kode 0.3.31 (local ports kept shut, so a command cannot
   answer the engine's own approval page). Nothing is offered before the engine
   `room-hands.js` names as `HANDS_ENGINE`, and before the engine's hello says
   `hands: true`: the second is the engine's own switch, and it waits on
   Colin's word on the line about subscription sign-ins (above).
6. Visible and stoppable: the card over the chat bar while they work (what,
   for how long, the page they looked at, stop), `<<hands stop>>`, their whole
   conversation kept and listed in kode, and kode's moods on the orb. A body
   state of its own for them (a faint ring on the orb, say) is Colin's taste to
   judge.
7. See the line's note, above.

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
