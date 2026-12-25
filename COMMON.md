# Common ground: what must hold before people share one universe

*25 December 2026. What is built, how to use it, and what the part that opens the door still owes. Tests:
`test/common.test.mjs`.*

## The rules

1. **Closed until read.** A kind of thing can be left only once `server.mjs` gives `common.kinds` the function that reads
   it and returns what is kept, or null: `common.kinds.thing = ...`. Never keep or send on what the page sent as it came.
2. **Everything a stranger sees passes `onCommon(viewerUid)`** (server.mjs). It leaves out who they blocked, who is set
   aside and what they reported. `common.near` and `told.deeds` refuse to answer without it.
3. **Every name passes `moderateName`** (moderation.mjs) before it is kept: things, places, ships, anything named.
4. **An account id never reaches a page.** Send rows through `leftHere`.
5. **Beside anything a stranger made: report and block**, with `sayNo({ kind: 'left', ref: id, handle, who })`
   (src/say-no.js). It must be reachable by touch and by keyboard, in the game too.
6. **Limits** are in `common.mjs` LIMITS: 16 kB a thing, 40 a day, 200 a person, 12 of one person's and 40 in all within
   40 m, 400 kB each, 6 MB together, and twelve tries a minute. Pass `clear` to `leave` for arrivals, gates and doors, or somebody will be walled in.
   A kind's reader may be slow, so it is asked last. Only the day a thing was left is kept, never the hour.
7. **Three reports from three people hide a thing** from all but its maker until the keeper has looked (`safety.waits`).
   Somebody set aside can leave nothing new, and can always take back what is theirs.
8. **The keeper can stop it.** Closed, nothing new can be left. What stands goes on standing.

## The gods

- What a person says to one is between the two of them: `told.keep(god, uid, line)`. It is given back only when speaking
  to that person, and they can read and clear it (`/api/told`).
- What others may hear of is what was done in the open: `told.did(god, uid, 'built', id)`, from a short list (`DEEDS`),
  never their words.
- Build its prompt with `godKnows(god, uid)`, or `godKnows(god, uid, { aloud: true })` when others can hear it. Aloud it
  is given nothing anybody told it. It cannot repeat what it was never given; asking it to keep a secret is not enough.
- One conversation, one person: never put two people's words in the same history.
- **A god that others hear must think on the server, on a key the site holds.** On a visitor's own key, or in their page,
  the visitor chooses what it says, and it would be their words in its mouth. Such an answer is for that visitor alone and
  is not kept as the god's own.
- What it says aloud passes `moderateText` first, and has a daily ceiling on what it may spend.

## People meeting

- Use `safety.apart(a, b)`, `{ uid, pids }` each: blocked either way, neither sees, hears or can find the other.
- Where somebody is, is theirs to share: off until they say so, and never a stored trail.
- Another person's thing is solid but not theirs to move, break or build into. Only its maker takes it away.

## Still owed when it opens

- The game's own report and block buttons, and hiding a thing the moment it is reported.
- What a thing looks like cannot be filtered by words. The keeper sees it drawn from in front and above; a person decides.
- The privacy page and the terms: that things left there are public under your name, what the gods keep, how to clear it.
- More room than 6 MB means one file for each region, and copies of those (`safekeep.mjs`).
