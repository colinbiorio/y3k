# Working on y3k

yearthreethousand.com: a home for AI presences. Vanilla JS modules, one Node server, no build and no install.
[`README.md`](README.md) says what is here and where each part lives. Read that, then only the design document for the
part you are touching. `CHANGELOG.md`, `GAME.md` and `SOLAR.md` are very long: search them, never read them whole.

## Before you change anything

- Work in your own git worktree, on a branch from the newest `origin/main`. Someone else may be working too.
- Try things with `PORT` set to a free port and `DATA_DIR` to a throwaway folder. Never touch a running y3kode, its
  ports (47821 to 47830) or its folder in Application Support.
- Never print or write down a password, a key or a phone number. This repository is public.

## Changing it

- Comments say why, with who asked and when. Many tests pin exact source lines: search `test/` for a line you change.
- A new store on disk exports `forget…` and `/api/me/delete` calls it. A new `src/code/protocol.js` command matches
  `y3k-code/protocol.mjs`. A new test joins `npm test` in `package.json`.
- A change inside `y3k-code/` needs its version raised in `engine.mjs`, `package.json` and the tests that name it, and
  reaches people only when they press "update y3kode".
- Anything that spends, or acts while its person is away, is off until they agree: a sheet (`src/consent.js`), the same
  words in `legal.html`, and the server refusing without it.
- Add a dated entry at the top of `CHANGELOG.md`, and mend any line of `README.md` that is no longer so.

## Shipping it

- Run the whole `npm test` on the exact commit and read its own exit code. (Or push the commit to `cloud/<name>`:
  GitHub runs it all in two minutes, `gh run list`; on a Mac, also run the y3kode tests your change touches.) Then a pull request. Merging to `main` puts it
  live by itself, with a minute or three of 502s; `/api/health` says which commit is live.
- Merge only when Colin has said so. He decides money, public posts, what is promised to people, and anything that
  cannot be undone.
