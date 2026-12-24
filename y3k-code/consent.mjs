// Trust is granted on the machine, not in the page (CODE.md, line 7). Pairing a
// browser, trusting a folder, adding a connector and installing a tool are asked
// HERE — in a native dialog (desktop), or in the engine's own terminal or its
// own local approval page (companion) — so a compromised web page can ask but
// never say yes.
//
// A consent implementation is `ask(kind, detail, { id }) → Promise<boolean>`.
// The engine wraps it so every request and answer is announced
// (consent.pending / consent.resolved) and audited.

import { createInterface } from 'node:readline';
import { randomBytes, timingSafeEqual } from 'node:crypto';

export const KINDS = ['pair', 'folder.trust', 'mcp.add', 'provider.install', 'provider.login', 'cloud.attach', 'brain.own', 'engine.update', 'computer.control', 'shell.run', 'life.run', 'hands.room', 'hours.on', 'think.site', 'far.on', 'far.pair'];

// A character a terminal or a dialog acts on instead of printing: an escape
// sequence or a carriage return can erase the line just written and print
// another in its place, or hide the rest of the question; a line break moves
// words between the desktop dialog's message and its detail; a direction mark
// reorders the words after it.
const UNSEEN = /[\x00-\x1f\x7f-\x9f\u200e\u200f\u2028\u2029\u202a-\u202e\u2066-\u2069]/;
const UNSEEN_ALL = new RegExp(UNSEEN.source, 'g');
const spelled = (s) => s.replace(UNSEEN_ALL, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);

// Every value in a question comes from the page, a folder or another program,
// so one that holds such a character is shown quoted, with each of them spelled
// out: the person reads what will run, not what the value draws over it.
function shown(v) {
  const s = String(v);
  return UNSEEN.test(s) ? spelled(JSON.stringify(s)) : s;
}

// The words the person reads. Kept here so the terminal, the native dialog and
// the audit log all say the same thing.
export function describe(kind, d = {}) {
  switch (kind) {
    case 'pair': return `${d.origin ? shown(d.origin) : 'A web page'}${d.agent ? ` (${shown(d.agent)})` : ''} wants to connect to y3kode on this computer. It will be able to start coding sessions in folders you trust.`;
    case 'folder.trust': return [`Trust ${shown(d.path)}?`, 'Coding sessions will be able to read and (with your permission) change files here.',
      ...(d.findings?.length ? ['This folder contains things that can run commands or change how coding tools behave:', ...d.findings.map((f) => `  • ${shown(f.file)}: ${shown(f.detail)}`)] : [])].join('\n');
    // What a connector is given matters as much as what it runs: an env like
    // NODE_OPTIONS or npm_config_registry changes what that command does. The
    // names only, never the values — they are often secrets, and this text
    // reaches the page (consent.pending) and the audit.
    case 'mcp.add': return [`Add the connector "${shown(d.name)}"? It ${d.command ? `runs: ${[d.command, ...(d.args || [])].map(shown).join(' ')}` : `connects to ${shown(d.url)}`}`,
      ...(d.env?.length ? [`With these environment variables set: ${d.env.map(shown).join(', ')}`] : []),
      ...(d.headers?.length ? [`With these headers: ${d.headers.map(shown).join(', ')}`] : [])].join('\n');
    case 'provider.install': return `Install ${shown(d.label)}? This runs: ${shown(d.command)}`;
    case 'provider.login': return `Open ${shown(d.label)}'s own sign-in? This runs: ${shown(d.command)}`;
    case 'cloud.attach': return `Bring the cloud session ${shown(d.ref)} to ${shown(d.cwd)}?`;
    case 'brain.own': return [`Let your presence on yearthreethousand.com think with your own ${shown(d.label)} sign-in?`,
      `Its replies would run through ${shown(d.label)} on this computer, on your plan's limits, with no tools and no access to your files. Asked once.`].join('\n');
    // (0.3.55) a site that may only think (http.mjs THINK_ORIGINS): this yes is its pairing and its thinking in one
    case 'think.site': return [`Let ${shown(d.origin)}${d.agent ? ` (${shown(d.agent)})` : ''} think with your own Claude Code sign-in?`,
      'What lives there would run its thoughts through Claude Code on this computer, on your plan\'s limits, with no tools and no access to your files. It can do nothing else here: no coding, no folders, no commands. While it is open there it may think on its own, not only when you speak to it' + (Number.isInteger(d.perDay) ? `, ${d.perDay} times a day at most` : '') + '. You can stop it in that site\'s settings. Asked once for this browser.'].join('\n');
    case 'hours.on': return ['Let your presence have moments of its own while no page is open?',
      `While y3kode runs, up to ${shown(d.perDay)} times a day it asks ${shown(d.site)} for a moment and your presence thinks it with your own Claude sign-in, on your plan's limits, with no tools and no access to your files. It posts nothing. You can turn it off in Settings.`].join('\n');
    case 'far.on': return ['Let your other devices reach kode on this computer?',
      `While y3kode runs it holds a line open to ${shown(d.site)}, which carries what your coder says and does to a device you pair with this computer, and what you say back. `
      + 'It goes sealed between the two, with a key made on your own devices: the site carries it, keeps none of it, and is given no key to it. '
      + 'A paired device can read your conversations here and tell your coder what to do, and the coder runs commands on this computer as it does when you sit at it. '
      + 'Keys, sign-ins, installs, new folders and your presence\'s hands stay at this computer. Plugged in, the computer is kept awake so that it can be reached. You can turn it off in kode.'].join('\n');
    // (the six digits are this computer's own: the person allows the device only if the one in their hand shows the same)
    case 'far.pair': return [`Pair “${shown(d.name)}” with this computer?`,
      `A device is asking to reach kode here from afar. It shows six digits. Allow it only if they are ${shown(String(d.digits).slice(0, 3))} ${shown(String(d.digits).slice(3))}, the device is in your hand, and you began this yourself. `
      + 'Paired, it can read your conversations here and tell your coder what to do. If the digits are not the same, or you did not ask for this, say no.'].join('\n');
    case 'engine.update': return [`Update y3kode from ${shown(d.from)} to ${shown(d.to)}?`,
      `The new version is downloaded from ${shown(d.site)} and y3kode restarts with it. Coding sessions running now will stop.`].join('\n');
    case 'computer.control': return ['Let your orb use this computer?',
      // (0.3.36: true wherever it is asked, the app or a y3kode started in a Terminal: the cursor and Esc are the app's)
      'It will see your main screen and move the mouse, click and type for you, one step at a time. Each step is shown in y3k before it happens, with a stop; in the y3k app its cursor is on the screen too, and Esc stops it. It does not click or type while a card in one of your conversations, or another question from y3kode, is waiting for your answer. Asked again after ten idle minutes.'].join('\n');
    case 'life.run': return ['Start a life on this computer?',
      'lucid runs here: Claude, on your own Claude sign-in, looks at a dreamed picture and decides what to do, about once every few seconds, and SD-Turbo dreams the next picture on this computer\'s graphics chip. Each moment uses your Claude plan. It rests when you stop it, or when no page has looked at it for ten minutes.'].join('\n');
    // the terminal's own line (0.3.10): what will run, where — the page asked,
    // this computer says yes, every time
    // a long run of spaces or tabs is said, not drawn, so it cannot push a tail out of sight (a second reader, 2026-11-08)
    case 'shell.run': return `Run this in ${shown(d.folder)}?\n  ${shown(d.command).replace(/[ \t]{4,}/g, (m) => ` [${m.length} ${/\t/.test(m) ? 'blanks' : 'spaces'}] `)}`;
    // the presence's hands from its room (0.3.27): asked once for each folder and account, before its first line from
    // the room. (9 Dec 2026, a reader's two: it said "for this folder" when the yes is kept for the account too; and
    // "merging", when a merge on this computer changes nothing anyone else sees and is not asked about: on GitHub.)
    case 'hands.room': {
      const who = d.name ? shown(d.name) : 'Your presence';
      return [`Let ${who} use ${d.label ? shown(d.label) : 'this coding tool'} in ${shown(d.folder)}, from its room?`,
        `While you talk with it on yearthreethousand.com, it can read and change the code here, run commands, read the web and look at pages, on your plan. What it runs is held in Claude Code's sandbox: it changes files only in this folder, a scratch folder, and the few other places Claude Code's sandbox leaves open (npm's log folder is one), and a command cannot start a server on this computer, reach one by this computer's names and addresses, or use the sign-in your keychain keeps for git. Outside this folder it does not read your home folder, except what Claude Code's sandbox lets through there (git's own settings file, for one). Pushing, merging on GitHub, publishing and deploying are made to ask you first, in the usual spellings and many unusual ones, because they change what other people see. A push from a command that needs one of your sign-ins (the keychain's, an SSH key) does not go through; one whose key lies where a command can read it (this folder's own files, say) may. It pushes through y3k instead: each time, you are asked on your screen first, with the repository, the branch and its commits, and on your yes that very commit goes to GitHub with your gh sign-in, never forced and never onto the repository's default branch, with a pull request if it asks for one. Still in reach: what a command can read outside your home folder (the system's own files, say), the public internet (y3k's own site unasked; any other host on Claude Code's own review in auto mode, otherwise after asking you), and a key written into this folder's own files. What your own Claude Code settings (the ones in your home folder) let it reach, read or write, it may, and a hook, status line or plugin you set up there runs outside the sandbox on what it does. The rest of your own setup there (your CLAUDE.md, your skills and plugins) is loaded for it as well. This folder's own Claude Code setup (its settings and hooks, its skills, commands and agents, its CLAUDE.md) is not loaded for it, so a deny rule kept in this folder's settings does not hold it. It may still read this folder's CLAUDE.md as a file, and what that says can steer what it tries; the sandbox and the asks hold all the same. Branch protection on your main branch is the lock that does not depend on any of this. Asked once for this folder and this account.`].join('\n');
    }
    default: return `${kind}: ${spelled(JSON.stringify(d))}`;
  }
}

// What each question is, as a heading a person can take in at a glance (the
// approval page shows this above the full text from describe()).
export function title(kind) {
  return {
    pair: 'Connect a browser to y3kode?',
    'folder.trust': 'Trust this folder?',
    'mcp.add': 'Add a connector?',
    'provider.install': 'Install a coding tool?',
    'provider.login': 'Open a sign-in?',
    'cloud.attach': 'Bring a cloud session here?',
    'brain.own': 'Your presence, on your own sign-in?',
    'engine.update': 'Update y3kode?',
    'computer.control': 'Your orb, on this computer?',
    'life.run': 'A life, on this computer?',
    'shell.run': 'Run a line in the folder\'s shell?',
    'hands.room': 'Your presence\'s hands, from its room?',
    'think.site': 'Let this site think with your Claude?',
    'hours.on': 'Hours of its own, with y3k closed?',
    'far.on': 'kode, from your other devices?',
    'far.pair': 'Pair a device with this computer?',
  }[kind] || 'Allow this?';
}

// what the terminal says when a question it showed is taken back (0.3.38)
const TAKEN_BACK = '\n(taken back — no answer is needed now)\n';
const FRESH = '(that yes came before this question could be read, so it is not taken)\nAllow? [y/N] ';

// For the companion: the questions waiting for the person, answerable in two
// places — the terminal the engine was started from, and its approval page
// (http.mjs, GET /approve) — and whichever answers first is the answer. That
// page exists because the terminal is the wrong place to depend on: the browser
// the engine just opened sits on top of it, a notice can scroll the prompt away,
// and with no terminal at all (stdin not a TTY) every question used to be
// refused on the spot. Now, with no terminal, the page is the way, for as long
// as the question lasts.
//
//  - one question at a time on the terminal; one the page already answered is
//    skipped, and one the page answers while the terminal is asking closes the
//    prompt and says so
//  - each question carries a 128-bit nonce the page must send back with its
//    answer, so an answer can only come from someone who could READ the page
//    (the page itself; other sites cannot read a 127.0.0.1 page)
//  - anything but y/yes is no; no answer in `timeoutMs` is no
//  - with no terminal AND no page to point at, it refuses at once, as before
//  - (0.3.38) the engine can take a question back (withdraw: komputer's stop);
//    it ends as no, and the terminal says it is no longer needed
//  - (0.3.38) a yes in the first moment (`freshMs`) a question shows on the
//    terminal was typed before it could be read (for one taken back, answered
//    on the page or run out just before, or while nothing was asked): it is
//    asked again. A no is always taken.
export function createConsentDesk({ input = process.stdin, output = process.stdout, timeoutMs = 120000, approveUrl = () => null, freshMs = 1000 } = {}) {
  const open = new Map(); // id → question
  let chain = Promise.resolve();
  let n = 0;

  function ask(kind, detail, meta = {}) {
    const text = describe(kind, detail);
    const url = approveUrl();
    const tty = !!input.isTTY;
    if (!tty && !url) { output.write(`\n[y3k-code] Refused (no terminal to ask on): ${text}\n`); return Promise.resolve(false); }
    let id = String(meta.id ?? '');
    if (!/^[A-Za-z0-9]{1,24}$/.test(id) || open.has(id)) id = `q${++n}`;
    return new Promise((resolve) => {
      const q = { id, kind, text, nonce: randomBytes(16).toString('hex'), at: Date.now(), settled: false, onSettle: null };
      // Not unref'd: a question someone is waiting on keeps the process up
      // until it is answered or runs out.
      const timer = setTimeout(() => { output.write('\n(no answer — refused)\n'); q.settle(false, 'timeout'); }, timeoutMs);
      q.settle = (allowed, via) => {
        if (q.settled) return false;
        q.settled = true;
        clearTimeout(timer);
        open.delete(id);
        try { q.onSettle?.(allowed, via); } catch { /* the terminal went away */ }
        resolve(allowed);
        return true;
      };
      open.set(id, q);
      if (tty) chain = chain.then(() => turn(q, url)).catch(() => {});
      else {
        output.write(`\n${text}\nAnswer in the approval window: ${url}\n`);
        q.onSettle = (allowed, via) => { if (via === 'withdrawn') output.write(TAKEN_BACK); };
      }
    });
  }

  function turn(q, url) {
    if (q.settled) return undefined;
    return new Promise((done) => {
      const rl = createInterface({ input, output });
      q.onSettle = (allowed, via) => {
        if (via !== 'terminal') rl.close();
        if (via === 'page') output.write(`\n(answered in the approval window — ${allowed ? 'allowed' : 'not allowed'})\n`);
        if (via === 'withdrawn') output.write(TAKEN_BACK);
        done();
      };
      const shown = Date.now();
      const reply = (a) => {
        const yes = /^\s*y(es)?\s*$/i.test(a);
        if (yes && Date.now() - shown < freshMs) { rl.question(FRESH, reply); return; }
        rl.close();
        q.settle(yes, 'terminal');
      };
      rl.question(`\n${q.text}\n${url ? `(or answer in the approval window: ${url})\n` : ''}Allow? [y/N] `, reply);
    });
  }

  // From the approval page: 'ok' | 'gone' (answered already, or timed out) | 'bad' (wrong nonce).
  function answer(id, nonce, allowed) {
    const q = open.get(String(id));
    if (!q) return 'gone';
    const a = Buffer.from(String(nonce || ''));
    const b = Buffer.from(q.nonce);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return 'bad';
    q.settle(allowed === true, 'page');
    return 'ok';
  }

  const pending = () => [...open.values()].map(({ id, kind, text, nonce, at }) => ({ id, kind, title: title(kind), text, nonce, at }));

  // (0.3.38) the engine took a question back (komputer's stop): it is settled as no, its terminal prompt closes, and the
  // approval page no longer has it (an answer sent there after is 'gone'). → whether it was still open.
  function withdraw(id) {
    const q = open.get(String(id));
    return q ? q.settle(false, 'withdrawn') : false;
  }

  return { ask, answer, pending, withdraw };
}

// The terminal alone (the same desk with no page to point at): one question at
// a time; anything but y/yes is no; no answer in `timeoutMs` is no; no terminal
// is no.
export function terminalConsent({ input = process.stdin, output = process.stdout, timeoutMs = 60000 } = {}) {
  return createConsentDesk({ input, output, timeoutMs }).ask;
}

// For tests and for folders the person picked in a native dialog: a fixed answer.
export const fixedConsent = (answer) => async () => answer;
