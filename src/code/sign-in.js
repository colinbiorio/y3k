// ============================================================================
// sign-in.js — WHAT SIGNS EACH CODING TOOL IN, typed in a terminal, and the
// sentence that says so. One place, because the step is said on the folder
// screen, in a conversation, on the orb screen and in Settings → Brain, and
// on 27 November 2026 it was said wrong in all of them.
//
// THAT DAY. The step for Claude Code read "run `claude`". For someone who has
// never signed in that works: Claude Code opens on its sign-in. For a sign-in
// that has LAPSED it does not. `claude` then opens its ordinary prompt (in a
// folder it has not been used in, a question about trusting the folder first)
// and says nothing about signing in until a message is sent. Colin ran it, saw
// nothing to do, came back, and was told to run it again. `claude auth login`
// opens the sign-in page in every one of those states and asks nothing else.
//
// AN ENGINE FROM BEFORE 0.3.24 still names the old command, in its catalog
// (`loginCommand`) and in the words of its refusals. The page says the working
// one whatever the engine says: nobody has to update y3kode to be told right.
//
// No imports and no document: the orb screen reads this too (own-brain.js),
// and so do the tests.
// ============================================================================

// The page's copy of the engine's table (y3k-code/providers.mjs, `login`);
// test/code-client.test.mjs keeps the two identical.
export const LOGIN = { claude: 'claude auth login', codex: 'codex login', gemini: 'gemini', opencode: 'opencode auth login' };

// What an engine before 0.3.24 named, and no longer the thing to run.
export const RETIRED_LOGIN = { claude: 'claude' };

// The command for this tool: the engine's word (`loginCommand`; `login` on the
// oldest), unless that word is the retired one. Then, and for an engine that
// names none, the page's own.
export function loginCommand(p) {
  const said = p?.loginCommand || p?.login || null;
  if (said && said !== RETIRED_LOGIN[p?.id]) return said;
  return LOGIN[p?.id] || said;
}

// Which tool a refusal is about, from the command it carries. A refusal names
// no tool, only `loginCommand`; this is how the page knows whose step to show.
export function toolOfLogin(command) {
  if (!command) return null;
  for (const id of Object.keys(LOGIN)) if (LOGIN[id] === command || RETIRED_LOGIN[id] === command) return id;
  return null;
}

// What comes after the command. Claude Code's sign-in opens a page in the
// browser to approve; the others ask in the terminal itself.
export const afterLogin = (id) => (id === 'claude' ? 'approve the page that opens in your browser' : 'sign in');

// The whole step as one sentence: what a start that was turned away for the
// sign-in says. The card with the copy button may be below the fold; this line
// is at the top, so it carries the command itself.
export function signInLine(p) {
  const name = p?.label || p?.id || 'the coding tool';
  const login = loginCommand(p);
  if (!login) return `Sign in to ${name} first, then come back.`;
  return `Sign in to ${name} first: run \`${login}\` in a terminal, ${afterLogin(p?.id)}, then come back.`;
}

// ONE CLICK (0.3.45, 24 Dec 2026). y3kode runs Claude Code's sign-in itself, so
// the button opens Claude's page and nobody opens a terminal. An older y3kode,
// or a tool whose sign-in is asked in the terminal, answers `run-in-terminal`:
// then the command is what there is to say. → { opened, say }
export const ONE_CLICK = new Set(['claude']);
export async function openSignIn(cmd, p) {
  const r = await cmd({ cmd: 'provider.login', provider: p.id });
  if (r?.ok && r.opened) return { opened: true, say: 'Claude\'s page is open in your browser. Approve it there, and this goes on by itself.' };
  if (r?.code === 'run-in-terminal') return { opened: false, say: `This y3kode cannot open it for you (0.3.45 and newer can). Run \`${loginCommand(p)}\` in a terminal, and ${afterLogin(p.id)}.` };
  return { opened: false, say: r?.error || 'y3kode did not answer.' };
}

// A SIGN-IN NEAR ITS END is offered to be renewed while everything still
// works, instead of being found out by a turn that fails. Null until the last
// five days, or when the tool does not say.
export const SOON_MS = 5 * 86400000;
export function signInEnds(p, now = Date.now()) {
  const at = p?.account?.endsAt;
  if (p?.id !== 'claude' || p.account?.state !== 'signed-in' || p.keyChosen || !Number.isFinite(at) || at - now > SOON_MS) return null;
  if (at <= now) return 'Your Claude sign-in on this computer has ended.';
  const day = (t) => new Date(t).toDateString();
  const when = day(at) === day(now) ? 'today' : day(at) === day(now + 86400000) ? 'tomorrow' : 'on ' + new Date(at).toLocaleDateString(undefined, { weekday: 'long' });
  return `Your Claude sign-in on this computer ends ${when}.`;
}
