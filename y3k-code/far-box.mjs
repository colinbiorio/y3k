// FAR-BOX — what a far device and y3kode say to each other, sealed (0.3.53).
//
// Colin, 23 Dec 2026: "i can leave my laptop running from home ... from mobile,
// opening the kode screen serves as a remote ... basically everything that i
// could do from my laptop, except the work is still just running on my laptop
// and my phone is just showing the work."
//
// The site carries the frames between the two (far.mjs, in the site's root),
// and it must not be able to read them or to write one: whoever can write a
// frame can speak to a coder on the person's computer. So the two ends share a
// key the site never has, and everything is sealed with it.
//
// THE KEY IS MADE ONCE, WITH THE PERSON AT THE COMPUTER (pairing). Each end
// makes a key pair; the far device first commits to its half (a hash), the
// computer answers with its half, and only then does the device show what it
// committed to. Both now hold the same secret, and the same six digits made
// from everything that was said, the device's name for itself among it. The
// device shows the digits; y3kode on the computer shows its own, in its own
// question (never in the page, which the site serves), and the person says
// whether they are the same. Someone in the middle would have had to choose
// their halves before seeing the other side's, so the digits differ for them,
// but for one chance in a million; and one device may ask for each pressing
// of "pair a device", so that chance is taken once.
//
// EVERY FRAME after that is AES-256-GCM under that key, says which way it is
// going (a frame cannot be turned round), names the connection the other end
// made up, and counts up: one kept by whoever carries them cannot be played
// again, in this connection or a later one, and one held back or dropped is
// missed at the next: the line ends there, and is begun again.
//
// ONE FILE, THE SAME IN TWO PLACES: y3k-code/far-box.mjs for y3kode and
// src/code/far-box.mjs for the page (test/far.test.mjs holds them equal). It
// uses only what a browser and Node both have (WebCrypto).

const te = new TextEncoder(), td = new TextDecoder();
const subtle = () => globalThis.crypto.subtle;
const CURVE = { name: 'ECDH', namedCurve: 'P-256' };
const tag = (s) => te.encode(`y3k-far-1 ${s}`);

export const random = (n) => globalThis.crypto.getRandomValues(new Uint8Array(n));
export function b64(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
// → bytes, or null for what is not base64url (or is longer than `max` bytes)
export function unb64(str, max = 1 << 20) {
  if (typeof str !== 'string' || !/^[A-Za-z0-9_-]*$/.test(str) || str.length > Math.ceil(max * 4 / 3) + 4) return null;
  try {
    const s = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
    const out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  } catch { return null; }
}
const cat = (...parts) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
};
const sha = async (...parts) => new Uint8Array(await subtle().digest('SHA-256', cat(...parts)));
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; };

// --- pairing -------------------------------------------------------------------------------------------------------
export const PUB_BYTES = 65, NONCE_BYTES = 16, KEY_BYTES = 32;
// One end's half: { priv, pub (65 bytes, to send), nonce (16 bytes, to send) }
export async function half() {
  const k = await subtle().generateKey(CURVE, true, ['deriveBits']);
  return { priv: k.privateKey, pub: new Uint8Array(await subtle().exportKey('raw', k.publicKey)), nonce: random(NONCE_BYTES) };
}
// Who is asking: the device's name for itself on this door, and the name it gave for the person to read. Both are
// part of what is committed to, of the key and of the digits, so neither can be changed on the way.
export const whoOf = (dev, name) => te.encode(JSON.stringify([String(dev), String(name)]));
// What the far device says first: it holds itself to its half, and to who it says it is, without showing the half.
export const commitOf = async (pub, nonce, who) => b64(await sha(tag('commit'), pub, nonce, who));
export const keptTo = async (commit, pub, nonce, who) => { const c = unb64(commit, 64); return !!c && same(c, await sha(tag('commit'), pub, nonce, who)); };
// Both ends, once each has the other's half: → { key (32 bytes), digits ('483921') } or null for a half that is not one.
// `dev` and `eng` are { pub, nonce } of the far device and of the computer; `priv` is this end's own; `who`: whoOf.
export async function agree(priv, theirPub, dev, eng, who) {
  try {
    if (dev.pub.length !== PUB_BYTES || eng.pub.length !== PUB_BYTES || dev.nonce.length !== NONCE_BYTES || eng.nonce.length !== NONCE_BYTES || !(who instanceof Uint8Array) || !who.length) return null;
    const their = await subtle().importKey('raw', theirPub, CURVE, false, []);   // (refuses a point that is not on the curve)
    const shared = new Uint8Array(await subtle().deriveBits({ name: 'ECDH', public: their }, priv, 256));
    const ikm = await subtle().importKey('raw', shared, 'HKDF', false, ['deriveBits']);
    const key = new Uint8Array(await subtle().deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: cat(dev.nonce, eng.nonce), info: cat(tag('key'), dev.pub, eng.pub, who) }, ikm, 256));
    const h = await sha(tag('digits'), dev.pub, eng.pub, dev.nonce, eng.nonce, who);
    const n = (((h[0] << 24) | (h[1] << 16) | (h[2] << 8) | h[3]) >>> 0) % 1_000_000;
    return { key, digits: String(n).padStart(6, '0') };
  } catch { return null; }
}
// six digits as a person reads them: '483 921'
export const spaced = (digits) => `${String(digits).slice(0, 3)} ${String(digits).slice(3)}`;

// --- sealing -------------------------------------------------------------------------------------------------------
// The two ways a frame goes. A frame sealed for one cannot be opened as the other.
export const UP = 'device>computer', DOWN = 'computer>device';
export const FRAME_MAX = 200_000;   // the most one frame's words may be, in bytes (the site carries a little more: far.mjs)
// A key as it is kept on a far device: one the page can use and cannot take out again (it is put away in the
// browser's own store, IndexedDB, as it is; far.js). The bytes it was made from are let go after this.
export const kept = (keyBytes) => subtle().importKey('raw', keyBytes, 'AES-GCM', false, ['encrypt', 'decrypt']);
// → { seal(way, obj) → { n, c }, open(way, frame) → obj | null }, of the key's 32 bytes or of a key kept as above
export async function box(k) {
  const key = k instanceof Uint8Array ? (k.length === KEY_BYTES ? await kept(k) : null) : (k && k.type === 'secret' && k.algorithm?.name === 'AES-GCM' ? k : null);
  if (!key) throw new Error('not a key');
  return {
    async seal(way, obj) {
      const n = random(12);
      const c = new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv: n, additionalData: tag(way) }, key, te.encode(JSON.stringify(obj))));
      return { n: b64(n), c: b64(c) };
    },
    async open(way, frame) {
      try {
        const n = unb64(frame?.n, 12), c = unb64(frame?.c, FRAME_MAX * 2);
        if (!n || n.length !== 12 || !c) return null;
        const o = JSON.parse(td.decode(await subtle().decrypt({ name: 'AES-GCM', iv: n, additionalData: tag(way) }, key, c)));
        return o && typeof o === 'object' && !Array.isArray(o) ? o : null;
      } catch { return null; }
    },
  };
}

// One connection, from one end. `out` and `back` are the ways this end sends and hears (UP and DOWN for the far
// device, DOWN and UP for the computer). Every frame it sends names the other end's connection (`s`) and counts up
// (`i`); every frame it opens must name its own, and be the next in count. The far device speaks first, before
// it can know the computer's name for this connection: its first frame (`first`) names none, and is the only one that
// may. What the first frame is answered with is sealed to the name it gave, so playing an old one again gets nothing
// a listener could use, and nothing after it is taken.
// open() → the frame's words; null for what is not a frame of this line (another key, another way, another line,
// one played again); and false for a true frame of this line that came too soon: one before it was held back or
// dropped by whoever carries them, and the line is ended there by the end that sees it.
export function line(bx, out, back) {
  const mine = b64(random(16));
  let theirs = null, sent = 0, got = -1;
  return {
    mine,
    get theirs() { return theirs; },
    meet(name) { if (typeof name === 'string' && /^[A-Za-z0-9_-]{22}$/.test(name)) { theirs = name; return true; } return false; },
    seal: (obj) => bx.seal(out, { ...obj, s: theirs, i: sent++ }),
    async open(frame, { first = false } = {}) {
      const o = await bx.open(back, frame);
      if (!o || !Number.isInteger(o.i) || o.i <= got) return null;
      if (first ? o.s !== null : o.s !== mine) return null;
      if (o.i !== got + 1) return false;
      got = o.i;
      return o;
    },
  };
}

// --- what is too long for one frame ---------------------------------------------------------------------------------
// A conversation read from its file is megabytes; a frame is not. What is too long goes as numbered pieces of its
// own JSON, each sealed like any frame, and the other end puts them together. → the objects to seal, in order
export const PIECE = 120_000;
let pieceNo = 0;
export function pieces(obj, max = PIECE) {
  const whole = JSON.stringify(obj);
  if (whole.length <= max) return [obj];
  const id = `${Date.now().toString(36)}-${(pieceNo = (pieceNo + 1) % 1e9).toString(36)}`, of = Math.ceil(whole.length / max);
  return Array.from({ length: of }, (_, k) => ({ t: 'piece', id, k, of, data: whole.slice(k * max, (k + 1) * max) }));
}
// take(o) → the whole object once its last piece is in, the object itself when it is not a piece, null while one is
// still coming, and false for pieces that do not fit together or are more than `most` characters in all (then they
// are dropped). Pieces of one thing come in order, one thing at a time: the line they came on is in order.
export function joiner(most = 48_000_000) {
  let cur = null;
  return {
    take(o) {
      if (!o || o.t !== 'piece') return o;
      const fits = typeof o.id === 'string' && Number.isInteger(o.k) && Number.isInteger(o.of) && typeof o.data === 'string' && o.of > 1 && o.of <= 4096 && o.k >= 0 && o.k < o.of;
      if (!fits || (o.k === 0 ? false : !cur || cur.id !== o.id || cur.next !== o.k || cur.of !== o.of)) { cur = null; return false; }
      if (o.k === 0) cur = { id: o.id, of: o.of, next: 0, parts: [], size: 0 };
      cur.parts.push(o.data); cur.size += o.data.length; cur.next += 1;
      if (cur.size > most) { cur = null; return false; }
      if (cur.next < cur.of) return null;
      const whole = cur.parts.join('');
      cur = null;
      try { const v = JSON.parse(whole); return v && typeof v === 'object' && !Array.isArray(v) && v.t !== 'piece' ? v : false; } catch { return false; }
    },
  };
}
