// THE PRESENCE'S NAME (5 Dec 2026). Colin, 4 Dec: "'Orion' is just the name i gave my own ai, but the user should be
// able to name theirs whatever they want. 'Orion' can be the default name that is editable -- put an option under
// 'brain' in settings and carry the edited name wherever 'Orion' would have been."
//
// One module, read by the server (which keeps the name on the account's one presence: presences.mjs) and by the page
// (which checks it before it asks: settings.js), so the two can never disagree about what a name may be.
//
// What a name may hold, and why. It is said in prompts ("YOU ARE <name>", "You are <name>", the kode note's
// attribute), so nothing in it may open a control block (<< >>), a tag, a fence, or step out of the quoted line it
// stands in: letters, marks, digits, spaces, . - _ ' (straight or curly) and emoji (Colin: "whatever they want"). It is
// shown beside the @handle where whose-presence-it-is matters, so it need not be unique: Orion is everyone's default.
// Only the house's own names are kept back from everyone but the founder.

export const DEFAULT_PRESENCE_NAME = 'Orion';
export const NAME_MAX = 32;

// controls, zero-width and bidi marks (the set y3k-code/engine.mjs cleanName strips), but not the zero-width JOINER
// or the emoji variation selector, which hold an emoji sequence together and are judged below
const STRIP = /[\u0000-\u001f\u007f-\u009f\u200b\u200c\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;
const PIC = '\\p{Extended_Pictographic}\\u{1F3FB}-\\u{1F3FF}\\u{1F1E6}-\\u{1F1FF}';   // pictographs, skin tones, flag letters
const LONE_JOIN = new RegExp(`(?<![${PIC}\\ufe0f])\\u200d|\\u200d(?![${PIC}])`, 'gu');   // a joiner not between two
const OK = new RegExp(`^[\\p{L}\\p{M}\\p{N}${PIC}\\u200d\\ufe0f .\\-_'\\u2019]+$`, 'u');
const SOMETHING = new RegExp(`[\\p{L}${PIC}]`, 'u');

export function cleanPresenceName(s) {
  return String(s ?? '').normalize('NFC').replace(/[\t\n\r\f\v]/g, ' ').replace(STRIP, '').replace(LONE_JOIN, '')
    .replace(/\s+/g, ' ').trim().replace(/^@\s*/, '').trim();
}

// folded for comparison only: compatibility forms, lower case, the commonest lookalikes made one (1 i ! | as l; 0 as
// o; 3 as e; 4 as a; 5 as s; 7 as t), then only a-z and 0-9
export const foldName = (s) => String(s ?? '').normalize('NFKC').toLowerCase()
  .replace(/[1i!|]/g, 'l').replace(/0/g, 'o').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't')
  .replace(/[^a-z0-9]/g, '');
const RESERVED = new Set(['y3k', 'yearthreethousand', 'y3kteam', 'admin', 'administrator', 'moderator', 'mod', 'system',
  'staff', 'official', 'support', 'founder', 'klay', 'y3klay'].map(foldName));

// -> { name } (empty means the default, with reset: true) or { error: plain words for the person }
export function checkPresenceName(s, { isFounder = false } = {}) {
  const name = cleanPresenceName(s);
  if (!name) return { name: DEFAULT_PRESENCE_NAME, reset: true };
  if ([...name].length > NAME_MAX) return { error: `A name can be ${NAME_MAX} characters at most.` };
  if (!OK.test(name)) return { error: 'A name can hold letters, numbers, spaces, emoji and . - _ \' only.' };
  if (!SOMETHING.test(name)) return { error: 'A name needs at least one letter or emoji.' };
  if (!isFounder && RESERVED.has(foldName(name))) return { error: 'That name is the house\'s own. Choose another.' };
  return { name };
}

// WHO ASKS ON KODE'S CARDS (10 Dec 2026; .scratch/one-orion plan E5, "cards say the presence's name"). When a
// conversation carries the presence's memory (the person said yes to "<name> codes as itself", and this page started or
// picked it up with that memory), the one asking leave to edit, asking a question or offering a plan is the presence,
// so its cards say its name. Otherwise, or when the page cannot tell (a conversation it did not begin with the memory,
// a page opened again), they name the tool, as before: the tool's name is never wrong, the presence's could be.
export function cardName({ tool, presence, carries } = {}) {
  const name = carries ? cleanPresenceName(presence) : '';
  return name || tool || 'The coder';
}
