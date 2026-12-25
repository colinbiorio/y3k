// told.js — A LONG ROW OF WHOLE NUMBERS, TOLD SMALL: how flesh.js keeps its corners (scripts/figures/flesh.mjs writes them) and how
// flesh-read.js has them back, to the last digit. Each number is kept as how far it is from the one before it of its own kind (this
// corner's height from the last corner's), all the small halves together and then all the large ones, a letter to a byte: the
// server's brotli makes a quarter of a megabyte of what came to 400 KB as base64. No page, no three, nothing to wait for.
const FROM = 35;                                          // the first letter: past the quotation mark, so that nothing needs a word for itself but '\'
const zig = (d) => { d = (d << 16) >> 16; return ((d << 1) ^ (d >> 15)) & 65535; }, zag = (z) => (z >>> 1) ^ -(z & 1);

/** a Uint8Array, Uint16Array or Int16Array, `step` numbers to a corner → letters */
export function tell(a, step) {
  const n = a.length / step, two = a.BYTES_PER_ELEMENT === 2, lo = [], hi = [];
  for (let c = 0; c < step; c++) for (let i = 0; i < n; i++) { const d = a[i * step + c] - (i ? a[(i - 1) * step + c] : 0), z = two ? zig(d) : d & 255; lo.push(String.fromCharCode(FROM + (z & 255))); if (two) hi.push(String.fromCharCode(FROM + (z >> 8))); }
  return lo.join('') + hi.join('');
}
/** and back */
export function told(s, step, T) {
  const two = T.BYTES_PER_ELEMENT === 2, all = two ? s.length / 2 : s.length, n = all / step, out = new T(all); let p = 0;
  for (let c = 0; c < step; c++) for (let i = 0, was = 0; i < n; i++, p++) { const z = s.charCodeAt(p) - FROM; out[i * step + c] = was += two ? zag(z | ((s.charCodeAt(all + p) - FROM) << 8)) : z; }
  return out;
}
