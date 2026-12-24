// A PASSWORD TYPED INTO A CONVERSATION IS NOT KEPT IN IT. The coder has to read
// what the person sends it, so a password or a key said to it reaches it whole.
// What y3kode writes down of the conversation afterwards does not need it, and
// used to hold it in plain text for as long as the file stood. This finds what
// looks like one, for the engine to write •••••••• in its place (engine.mjs) and
// for the page to say so as it is typed (src/code/hide.js, this same file: the
// two are kept identical by test/hide.test.mjs).
//
// It goes by shape, so it is a net and not a wall: a key of a known maker, a
// private key, a value said right after "password", "token" and the like that
// looks like one, and a line that is nothing but a password. A plain word given
// as a password ("the password is sunflower") reads as any sentence does, and
// passes. No imports, no document.
export const DOTS = '••••••••';

const SHAPES = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g,
  /\bsk-(?:ant-|or-v1-|proj-)?[A-Za-z0-9_-]{20,}/g,
  /\b(?:sk|rk|pk)_(?:live|test)_[A-Za-z0-9]{16,}/g,
  /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}|\bgithub_pat_[A-Za-z0-9_]{30,}/g,
  /\bxox[abeoprs]-[A-Za-z0-9-]{10,}/g,
  /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g,
  /\bAIza[A-Za-z0-9_-]{35}/g,
  /\b(?:hf|npm|rnd|glpat|dop_v1)[_-][A-Za-z0-9_-]{20,}/g,
  /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g,
];
const SAID = /((?:\b|_)(?:pass(?:word|code|phrase|wd)?|pwd|secret|api[ _-]?key|access[ _-]?key|auth[ _-]?token|token)["'`]?(?:\s*(?:=|:)\s*|\s+(?:is|was|to|for \S+ is)\s*:?\s+|\s+))(["'`]?)([^\s"'`<>]{6,200})/gi;
const QUICK = /pass|pwd|secret|key|token|sk-|_live_|_test_|gh[pousr]_|github_pat|xox|A[KS]IA|AIza|hf_|npm_|rnd_|glpat|dop_v1|eyJ/i;

// Does a value said after the word look like one, rather than the next word of a
// sentence, or a piece of a program?
function looksIt(v) {
  const x = v.replace(/[.,;:!?)\]}]+$/, '') || v;
  if (x.length < 6 || x.includes(DOTS[0]) || /[(){}[\]]|=>|\$|::|\/\/|^\W+$/.test(x)) return false;
  if (/^[A-Za-z_][\w-]*(?:\.[A-Za-z_][\w-]*)+$/.test(x) || /^(?:\.{0,2}\/|~\/)/.test(x)) return false;   // process.env.X, a file, a path
  return /\d/.test(x) && /[A-Za-z]/.test(x) ? !/^(?:utf-?8|sha-?\d+|md5|base-?64|v?\d+(?:\.\d+)*\w?|\d+(?:px|ms|s|k|m|gb|mb|st|nd|rd|th))$/i.test(x) : /[!@#%^&*+~]/.test(x) && /[A-Za-z]{3}/.test(x);
}

export function hide(text) {
  let s = String(text ?? '');
  if (!QUICK.test(s)) return s;
  for (const re of SHAPES) s = s.replace(re, DOTS);
  return s.replace(SAID, (all, before, q, v) => (looksIt(v) ? before + q + DOTS + (/[.,;:!?)]+$/.exec(v)?.[0].slice(0, 1) ?? '') : all));
}

// a line of the person's that is one word with everything a password has in it
const bare = (t) => t.length >= 8 && t.length <= 64 && !/\s/.test(t) && /[a-z]/.test(t) && /[A-Z]/.test(t) && /\d/.test(t) && /[!@#$%^&*+~?]/.test(t) && !/[/(){}<>=]|\.\w{1,5}$|^[@#]/.test(t);
export const hideSaid = (text) => (bare(String(text ?? '').trim()) ? DOTS : hide(text));
export const holdsSecret = (text) => hideSaid(text) !== String(text ?? '');

// Every piece of writing in a thing the engine is about to keep.
export function hideIn(v, depth = 0) {
  if (typeof v === 'string') return hide(v);
  if (!v || typeof v !== 'object' || depth > 12) return v;
  if (Array.isArray(v)) return v.map((x) => hideIn(x, depth + 1));
  const out = {};
  for (const [k, x] of Object.entries(v)) out[k] = hideIn(x, depth + 1);
  return out;
}
