#!/usr/bin/env node
// ship.mjs — PUSH, WAIT FOR IT TO BE LIVE, RELOAD.
//
// Colin, 2026-10-24: "give yourself the ability to push changes to the website
// and reload lmao -- frictionless is the goal -- obviously only give that
// ability to me tho lmao".
//
//   npm run ship              push main (what is committed here) and wait for it
//   npm run ship -- 39        merge PR #39 into main (gh pr merge) and wait for it
//   npm run ship -- --watch   wait for whatever origin/main is now; push nothing
//
// Every push to main is a Render deploy (render.yaml, autoDeploy): the site
// answers 502 for a minute or three, then comes back on the new commit, which
// /api/health says (`commit`, server.mjs). This waits for that commit, twice
// in a row so a flapping deploy does not count, then reloads every tab of the
// site open in Safari or Chrome on this Mac (osascript; nothing if neither is
// running). The founder's page reloads itself as well, on any device
// (src/ship.js). ONLY HERE: the push needs this machine's git and gh sign-in,
// the reload is of this machine's browsers, and nothing is added to the site
// that anyone could call. Nothing is read from .env.
//
// (21 Dec 2026) NEVER A WAIT NOBODY CAN SEE. In one evening this script hung
// three times, saying nothing, for as long as it was left: its first git (a
// fetch) sat reading its clone's pack file and no answer came. On the machine
// it ran on, that clone was in a Desktop folder kept in iCloud and the disk
// was nearly full, so macOS had most likely moved the pack off the Mac, and
// git waited for it to come back. So now:
//   - --watch asks GitHub itself where main is (ls-remote), which reads
//     nothing of this clone's objects;
//   - every other command here that only asks or fetches has a time limit
//     that holds whether or not the command listens (run), and says which
//     command it was;
//   - a line is said before each wait (the wait for the site says its first
//     line with the site's first answer, 8 s in at most), and again each
//     minute the site's answer stays the same;
//   - bringing the local main up to date, a courtesy, comes last: after the
//     wait for the site and the tabs' reload, live or not, and it says how it
//     went.
// The push, the merge (gh pr merge), the fast-forward and the tabs' reload
// keep no time limit (cutting one short would leave something half done or
// unknown, or take a question of macOS's away from the person); each is said
// first, and the fast-forward says once more if it is still going after the
// limit an asking git has. A merge or a push that something else cut short
// (a signal, or Node at the megabyte it keeps of what a command says) is
// said as that: whether it was taken is then not known, and the line says
// what to do.
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

// THE REPO IS THE ONE THIS SCRIPT LIVES IN, wherever it is called from. It
// used to be whatever git repo the shell stood in: called by its full path
// from another project's folder it would have merged and pushed THERE. That
// matters because the one way to run it without a hand on every merge is by
// its full path, from anywhere (a permission rule names the command, not the
// folder; Colin, 2026-10-25: "please ensure that in the future, you are able
// to merge yourself").
export const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');

export const SITE = process.env.Y3K_SITE || 'https://yearthreethousand.com';
const sh = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opts }).trim();
export const fmt = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
/** A length of time in plain words: 45 s, 1.5 s, 300 ms. */
const span = (ms) => (ms >= 1000 ? `${Math.round(ms / 100) / 10} s` : `${ms} ms`);

// How long a git here may take to answer before this stops waiting for it (a fetch of main takes a few seconds).
// Y3K_GIT_LIMIT_MS says another, up to ten minutes, for a slow line (and for this script's own test).
export const gitLimit = (said) => { const n = Math.round(Number(said)); return n >= 1 && n <= 600_000 ? n : 45_000; };
export const GIT_LIMIT_MS = gitLimit(process.env.Y3K_GIT_LIMIT_MS);
// How long the site may take to answer on the new commit before this says it is not live (a deploy takes a minute or
// three). Y3K_LIVE_LIMIT_MS says another, up to an hour, for a slow deploy (and for this script's own test).
export const liveLimit = (said) => { const n = Math.round(Number(said)); return n >= 1 && n <= 3_600_000 ? n : 12 * 60 * 1000; };
export const LIVE_LIMIT_MS = liveLimit(process.env.Y3K_LIVE_LIMIT_MS);
// What a git that gives no answer most likely means on this Mac (21 Dec 2026, above)
export const GIT_HINT = 'It may be the network. Or this folder\'s files may not all be on this Mac: when the disk is nearly full, iCloud keeps a Desktop or Documents folder\'s files in the cloud, and git waits for them to come back. Free some space or have Finder keep this folder downloaded, then try again.';
// What to run when gh took a merge and there is no commit to wait for yet
const LATER = 'Once it is merged, to wait for the site: npm run ship -- --watch';
/** How a command that ran and did not end by itself is said: ended by a signal (someone's, the system's, or Node's own
 *  when the command said more than the megabyte Node keeps of what a command says). How it went is then not known,
 *  and what it had said by then is no reason for anything. At the megabyte it is said so whatever exit followed: Node
 *  stops listening there and asks the command to end, and one that then ends with a code, 0 included, may have caught
 *  that signal or may have just ended by itself. This cannot tell which, so it claims neither. */
export const cutShort = (signal, code) => `was cut short (${code === 'ENOBUFS' ? 'it said more than the megabyte kept of what a command says' : `ended by ${signal || 'a signal'}`})`;

const ending = new Set();   // the commands this stopped waiting for and asked to stop, each until it has ended or been sent SIGKILL
/** Every command this stopped waiting for has ended, or has been sent the end it cannot refuse (SIGKILL, `grace` ms
 *  after it was asked to stop). Awaited before each end by process.exit that can follow a command stopped at its
 *  limit (the end that is not live, and any error); where the script simply runs out, the timer that would send
 *  SIGKILL keeps it here until then just the same. */
export const ended = () => Promise.all([...ending]).then(() => {});

/** A command with an end: its answer (stdout, trimmed), or an error carrying its stderr. With a `limit` (ms), the wait
 *  is over at the limit WHETHER OR NOT THE COMMAND LISTENS: the answer is then an error with code 'ETIMEDOUT' whose
 *  message names the command, at once, and the command is asked to stop (SIGTERM) and made to (SIGKILL) `grace` ms
 *  later if it is still there. It is not a synchronous wait (execFileSync) on purpose: that one ends only when the
 *  command AND everything holding its pipes has ended, which is the wait this is here to end. A command that ended
 *  while something it started still holds its output is no answer either (what it said may not all be here), and is
 *  said as that. */
export function run(cmd, args, { limit = 0, grace = 2000, spawnFn = spawn, ...opts } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawnFn(cmd, args, { ...opts, stdio: ['ignore', 'pipe', 'pipe'] });
    const what = `${cmd} ${args.join(' ')}`;
    let out = '', err = '', over = false, timer = null;
    const end = (fn) => { if (over) return; over = true; clearTimeout(timer); fn(); };
    // (heard first, and the streams asked for gently: a command that could not be started at all may have none, and
    // its own error is the one to say)
    child.on('error', (e) => end(() => reject(e)));
    child.stdout?.setEncoding('utf8'); child.stdout?.on('data', (d) => { out += d; });
    child.stderr?.setEncoding('utf8'); child.stderr?.on('data', (d) => { err += d; });
    child.once('close', (code, signal) => end(() => (code === 0 ? resolve(out.trim())
      : reject(Object.assign(new Error(`Command failed: ${what}`), { status: code, signal, stdout: out, stderr: err })))));
    if (!(limit > 0)) return;
    timer = setTimeout(() => end(() => {
      const there = child.exitCode === null && child.signalCode === null;
      if (there) {   // still there: asked to stop, then made to
        const gone = new Promise((done) => {
          const hard = setTimeout(() => { try { child.kill('SIGKILL'); } catch { /* gone */ } done(); }, grace);
          child.once('exit', () => { clearTimeout(hard); done(); });
        });
        ending.add(gone); gone.then(() => ending.delete(gone));
        try { child.kill('SIGTERM'); } catch { /* gone */ }
      }
      // nothing of it holds this script any longer: not its pipes (something it started may still hold them), not itself
      child.stdout?.destroy(); child.stderr?.destroy(); child.unref();
      const took = span(limit);
      reject(Object.assign(new Error(there
        ? `${what} gave no answer in ${took}, so this stopped waiting for it.${cmd === 'git' ? ` ${GIT_HINT}` : ''}`
        : `${what} ended, but something it started still held its output after ${took}, so this stopped waiting for it.`),
      { code: 'ETIMEDOUT', pid: child.pid }));
    }), limit);
  });
}

/** Where origin's main is, asked of GitHub itself (ls-remote): nothing of this clone's object store is read, so it
 *  answers when a fetch here cannot. → the commit's full name. */
export async function mainOf(at = {}, runFn = run) {
  const said = await runFn('git', ['ls-remote', 'origin', 'refs/heads/main'], { ...at, limit: GIT_LIMIT_MS });
  const m = /^([0-9a-f]{40,64})\s+refs\/heads\/main$/m.exec(String(said));
  if (!m) throw new Error('GitHub did not say where main is');
  return m[1];
}

/** Why a command gave no answer, in its own words: the line about its limit, or its fatal or error line (not the
 *  advice git prints before one), or the first thing it said that is not advice. '' when it said nothing. */
const reasonOf = (e) => {
  if (e?.code === 'ETIMEDOUT') return e.message;
  const lines = String(e?.stderr || '').split('\n').map((l) => l.trim()).filter(Boolean);
  return lines.find((l) => /^(fatal|error):/.test(l)) || lines.find((l) => !/^hint:/.test(l)) || '';
};

/** What is said, once, when the fast-forward is still going after the limit an asking git has. */
export const STILL_AT_IT = (ms) => `  still at it after ${span(ms)}. What is left is this checkout's fast-forward, which has no limit here: one stopped part-way can leave a checkout half moved. Nothing of the site waits on it.`;

/** What is said when git gave up on the fast-forward itself. Never "left as it is": measured with real git (22 Dec
 *  2026), a fast-forward that cannot write one of its files, on a full disk say, has already written others, and
 *  leaves HEAD where it was and the checkout part-way. */
export const NOT_FOLLOWED = (why) => `local main's fast-forward did not go through (git status here says how it was left): ${why || 'git did not say why'}`;

/** The main checkout here follows origin's main, when it is main, clean, and has no commit of its own. A courtesy: it
 *  never throws (a merge is not this script's to force), and a checkout on another branch, or with changes of its own,
 *  is told so before anything is fetched into it (one with commits of its own is told after: the count needs the
 *  fetch). Each step that only asks or fetches has the limit. The fast-forward has none, because this script never
 *  cuts a checkout in half (a person's own Ctrl-C can): past the limit an asking git has, it says once that it is
 *  still at it. Git can still give up on one part-way, and that is said as what it is. → the line to say. */
export async function followMain(at = {}, runFn = run, { say = console.log, after = GIT_LIMIT_MS } = {}) {
  const lim = { ...at, limit: GIT_LIMIT_MS };
  try {
    const branch = await runFn('git', ['rev-parse', '--abbrev-ref', 'HEAD'], lim);
    if (branch !== 'main') return `local main left as it is: this checkout is on ${branch || 'no branch'}, not main`;
    // (no optional locks: a status that is cut short at its limit leaves no index.lock behind)
    if (await runFn('git', ['--no-optional-locks', 'status', '--porcelain'], lim)) return 'local main left as it is: this checkout has changes of its own';
    await runFn('git', ['fetch', '-q', 'origin', 'main'], lim);
    // how it stands against origin's main: the commits only here, the commits only there
    const apart = /^(\d+)\s+(\d+)$/.exec(String(await runFn('git', ['rev-list', '--left-right', '--count', 'HEAD...origin/main'], lim)));
    if (!apart) return 'local main left as it is: git did not say how it stands against origin\'s main';
    const mine = Number(apart[1]), theirs = Number(apart[2]);
    if (mine > 0) return `local main left as it is: it has ${mine} commit${mine > 1 ? 's' : ''} of its own that origin's main does not`;
    if (theirs === 0) return 'local main was already up to date';
    const tick = setTimeout(() => say(STILL_AT_IT(after)), after);
    try { await runFn('git', ['merge', '-q', '--ff-only', 'origin/main'], at); }
    catch (e) { return NOT_FOLLOWED(reasonOf(e)); }
    finally { clearTimeout(tick); }
    return 'local main brought up to date';
  } catch (e) {
    return `local main left as it is: ${reasonOf(e) || 'git could not bring it up to date'}`;
  }
}

/** What one health answer means while waiting for `want`. Pure, so it is tested. */
export function judge(want, res) {
  if (!res || res.ok !== true) return 'down';            // no answer, or not 200: the deploy is in flight
  if (typeof res.commit !== 'string' || !res.commit) return 'blind';   // a server from before this script cannot say
  return res.commit === want ? 'live' : 'old';
}

export const SAY = {
  down: 'no answer: deploying',
  old: 'up, still the version before',
  blind: 'up, but this version cannot say which commit it is',
  live: 'live on the new commit',
};

/** Wait until the site answers on `want`. Returns { ok, ms, how }: how is
 *  'commit' (health named it), 'blind' (it went down and came back, from a
 *  version that cannot name its commit), or the last state seen on a timeout.
 *  What the site answers is said when it changes, and again each `again` ms it
 *  stays the same: a long deploy is not a wait nobody can see either. */
export async function waitLive(want, { fetchFn = (...a) => fetch(...a), every = 5000, limit = 12 * 60 * 1000, again = 60_000, now = Date.now,
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)), log = console.log } = {}) {
  const t0 = now();
  let last = null, saidAt = 0, seenDown = false, liveRuns = 0;
  while (now() - t0 < limit) {
    let res = null;
    try {
      const r = await fetchFn(`${SITE}/api/health`, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
      res = r.ok ? await r.json() : null;
    } catch { res = null; }
    const what = judge(want, res), t = now() - t0;
    if (what !== last) { log(`  ${fmt(t)}  ${SAY[what]}`); last = what; saidAt = t; }
    else if (t - saidAt >= again) { log(`  ${fmt(t)}  the same; this waits ${fmt(limit - t)} more at most`); saidAt = t; }
    if (what === 'down') seenDown = true;
    liveRuns = what === 'live' ? liveRuns + 1 : 0;
    if (liveRuns >= 2) return { ok: true, ms: now() - t0, how: 'commit' };
    if (what === 'blind' && seenDown) return { ok: true, ms: now() - t0, how: 'blind' };
    await sleep(every);
  }
  return { ok: false, ms: now() - t0, how: last };
}

// Safari reloads a tab by being given its own address again (no Develop-menu
// setting needed); Chrome has a reload verb.
export const RELOAD_SCRIPTS = (host) => ({
  Safari: `if application "Safari" is running then
  tell application "Safari"
    set n to 0
    repeat with w in windows
      repeat with t in tabs of w
        if URL of t contains "${host}" then
          set URL of t to (URL of t)
          set n to n + 1
        end if
      end repeat
    end repeat
    return n
  end tell
end if
return 0`,
  'Google Chrome': `if application "Google Chrome" is running then
  tell application "Google Chrome"
    set n to 0
    repeat with w in windows
      repeat with t in tabs of w
        if URL of t contains "${host}" then
          reload t
          set n to n + 1
        end if
      end repeat
    end repeat
    return n
  end tell
end if
return 0`,
});

/** Reload every tab of the site in Safari and Chrome on this Mac. Best effort: [{ app, tabs }]. */
export function reloadTabs(host = new URL(SITE).host, run = (args) => spawnSync('osascript', args, { encoding: 'utf8' }), platform = process.platform) {
  if (platform !== 'darwin') return [];
  const out = [];
  for (const [app, script] of Object.entries(RELOAD_SCRIPTS(host))) {
    const r = run(['-e', script]);
    const n = parseInt(String(r.stdout || '').trim(), 10);
    if (r.status === 0 && n > 0) out.push({ app, tabs: n });
  }
  return out;
}

/** What is said first, before anything here is waited for: which of the three this run is. null for an argument that
 *  is none of them. */
export function opening(arg) {
  if (arg === '--watch') return 'asking GitHub where main is…';
  if (/^\d+$/.test(arg || '')) return `merging #${arg}…`;
  return arg ? null : 'looking at this checkout…';
}

async function main(argv) {
  const arg = argv[0];
  const first = opening(arg);
  if (first === null) { console.error(`what is ${arg}? a PR number, --watch, or nothing (push main)`); process.exit(2); }
  console.log(first);
  const root = await run('git', ['rev-parse', '--show-toplevel'], { cwd: REPO, limit: GIT_LIMIT_MS });
  const at = { cwd: root }, lim = { ...at, limit: GIT_LIMIT_MS };
  let want, follow = false;
  if (arg === '--watch') {
    // GitHub's own word for where main is: no fetch here, nothing of this clone read or changed
    want = await mainOf(at);
    console.log(`waiting for main as it is (${want.slice(0, 7)})`);
  } else if (arg) {
    // GitHub answers "Base branch was modified" for a few seconds after a push
    // while it works out whether the branch still merges: that is a wait, not a no
    let r;
    for (let tries = 0; ; tries++) {
      r = spawnSync('gh', ['pr', 'merge', arg, '--merge'], { ...at, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      if (r.error?.code === 'ENOENT') { console.error('gh, GitHub\'s command line tool, was not found on this machine: nothing was merged'); process.exit(1); }
      // (found, and not to be started: a file that may not be run, say. No pid means nothing of it ever ran)
      if (r.error && !r.pid) { console.error(`gh could not be started here (${r.error.message}): nothing was merged`); process.exit(1); }
      // (it ran and did not end by itself, or said more than is kept of a command, whatever its exit then: whether
      // GitHub took the merge is not known, so it is not asked again, never said as refused and never taken as merged)
      if (r.status === null || r.error?.code === 'ENOBUFS') { console.error(`gh pr merge ${arg} ${cutShort(r.signal, r.error?.code)}: GitHub may or may not have taken the merge. gh pr view ${arg} says whether it is merged.\n${LATER}`); process.exit(1); }
      const said = (r.stderr || r.stdout || '').trim();
      if (r.status === 0 || tries >= 4 || !/Base branch was modified/i.test(said)) { if (r.status !== 0) { console.error(said || `gh pr merge ${arg} did not go through, and said nothing`); process.exit(1); } break; }
      console.log('  GitHub is still working out the merge; asking again in 8 s');
      spawnSync('sleep', ['8']);
    }
    // Which commit the merge became. gh only asks here, so it has the limit, and its answer is looked at: a pull
    // request in a merge queue, or waiting for checks, has no merge commit yet. Then there is nothing to wait for,
    // and the commit is never guessed from where main happens to be.
    let oid = '';
    try { oid = await run('gh', ['pr', 'view', arg, '--json', 'mergeCommit', '--jq', '.mergeCommit.oid'], lim); }
    catch (e) { throw new Error(`gh took the merge of #${arg}, but could not say which commit it became: ${reasonOf(e) || e?.message || 'it said nothing'}\n${LATER}`); }
    if (!/^[0-9a-f]{40,64}$/.test(oid)) throw new Error(`gh took the merge of #${arg}, but GitHub names no merge commit for it yet (it may be queued, or waiting for checks), so there is nothing to wait for here.\n${LATER}`);
    want = oid;
    console.log(`merged as ${want.slice(0, 7)}`);
    follow = true;   // the main checkout here follows LAST (below): a courtesy never stands between a merge and its wait
  } else {
    const branch = await run('git', ['rev-parse', '--abbrev-ref', 'HEAD'], lim);
    if (branch !== 'main') { console.error(`on ${branch}, not main: open a PR and ship its number, or ship --watch`); process.exit(2); }
    if (await run('git', ['--no-optional-locks', 'status', '--porcelain'], lim)) { console.error('uncommitted changes here: commit first'); process.exit(2); }
    want = await run('git', ['rev-parse', 'HEAD'], lim);   // asked BEFORE the push: no git with a limit comes after it
    console.log('pushing main…');
    try { sh('git', ['push', '-q', 'origin', 'main'], at); }
    catch (e) {
      // (it ran and did not end by itself, or said more than is kept of a command, whatever its exit then: whether
      // origin took it is not known. One that could not be started, or that git gave up on, is said in its own words)
      if (e?.pid && (e.status === null || e.code === 'ENOBUFS')) throw new Error(`git push ${cutShort(e.signal, e.code)}: origin may or may not have taken it. Run this again: what origin already has is not sent twice.`);
      throw e;
    }
    console.log(`pushed ${want.slice(0, 7)}`);
  }
  const got = await waitLive(want, { limit: LIVE_LIMIT_MS });
  if (got.ok) {
    console.log(`live in ${fmt(got.ms)}${got.how === 'blind' ? ' (it went down and came back; from now on the site says its commit)' : ''}`);
    // said first: macOS may ask whether this may control Safari or Chrome, and that answer is the person's to give
    if (process.platform === 'darwin') console.log('reloading the site\'s tabs on this Mac…');
    const tabs = reloadTabs();
    console.log(tabs.length
      ? `reloaded ${tabs.map((t) => `${t.tabs} tab${t.tabs > 1 ? 's' : ''} in ${t.app}`).join(', ')}`
      : 'no tab of the site open in Safari or Chrome here (the founder\'s page reloads itself anyway)');
  } else console.error(`not live after ${fmt(got.ms)} (last: ${got.how}); Render's dashboard has the log`);
  if (follow) {   // merged on GitHub either way, so the checkout here follows either way
    console.log('bringing local main up to date…');
    console.log(await followMain(at));
  }
  if (!got.ok) { await ended(); process.exit(3); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // (a command this stopped waiting for was asked to end, and is made to two seconds later if it is still there; the
  // script leaves only then, so a git that listens has its moment to take its lock file away)
  main(process.argv.slice(2)).catch(async (e) => { console.error(e.stderr?.trim?.() || e.message || e); await ended(); process.exit(1); });
}
