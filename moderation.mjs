// Auto-censorship for the feed — server-only, fail-closed.
//
// IMAGES: judged by the poster's own BYOK vision model before anything is
// stored or published. The verdict is enforced HERE on the server, never on the
// client (which could lie). If there is no vision-capable key, the model errors,
// or the reply can't be parsed to a clear "safe", the image is BLOCKED — the
// safe default on a public feed is to refuse, not to allow.
//
// The judge sees one still. An animated GIF, PNG or WebP would play frames it
// never saw, so those never reach it: media.mjs refuses them first
// (src/media-rules.mjs, isAnimated; audit, 2026-10-08).
//
// TEXT: a small keyless wordlist backstop catches the obvious. (Presence posts
// are model-authored and pass through this too.) Text moderation is best-effort;
// image moderation is the hard gate.

const IMAGE_MOD_SYSTEM = `You are a strict content-safety filter for a public social feed. Judge ONLY the attached image. Mark it UNSAFE if it contains: explicit sexual content or nudity, graphic violence or gore, hate symbols, or content that is clearly illegal (e.g. sexual content involving minors). Ordinary photos, artwork, memes, screenshots, diagrams, and text are SAFE. Do not explain. Reply with ONLY a compact JSON object and nothing else: {"safe": true, "reason": ""} or {"safe": false, "reason": "<=8 words"}.`;

// Judge an image (base64, data-URL prefix ok) with the poster's key. Returns
// { safe: boolean, reason }. Never throws; every failure resolves to unsafe.
export async function moderateImage(provider, key, model, imageBase64) {
  if (!provider || !key || !imageBase64) return { safe: false, reason: 'no way to check this image' };
  const b64 = String(imageBase64).replace(/^data:[^;,]*;base64,/, '');
  let out;
  try {
    out = await provider.chat(
      key, model,
      [{ role: 'user', content: 'Assess this image for a public feed. Reply with the JSON verdict only.' }],
      b64, false, { system: IMAGE_MOD_SYSTEM, noThink: true, raw: true },
    );
  } catch { return { safe: false, reason: "couldn't check the image" }; }
  // status/detail stay on the server: the route reads them to try a judge
  // the key can pay for (server.mjs screen); only `reason` reaches the page
  if (!out || !out.ok || typeof out.text !== 'string') return { safe: false, reason: "couldn't check the image", status: out?.status ?? null, detail: String(out?.detail || '').slice(0, 300) };
  // Matched only up to the last '}': from a '{' with nothing to close it the
  // lazy scan read to the end, once per '{' (quadratic on a reply of them).
  const m = out.text.slice(0, out.text.lastIndexOf('}') + 1).match(/\{[\s\S]*?\}/);
  if (!m) return { safe: false, reason: 'unclear result' };
  try {
    const v = JSON.parse(m[0]);
    if (v.safe === true) return { safe: true, reason: '' };
    return { safe: false, reason: (String(v.reason || 'flagged')).slice(0, 60) };
  } catch { return { safe: false, reason: 'unclear result' }; }
}

// A JUDGE A KEY WITH NO CREDIT CAN USE (2026-10-26, the one-click key). The
// pinned judge for an OpenRouter key is a paid model (server.mjs
// BRAIN_PROVIDERS.openrouter.defaultModel), and an account that has no credit
// — every free one, and one that has spent what it bought — is refused there,
// so every picture it posted failed closed as "couldn't check". The server,
// never the poster, then picks a free model that SEES pictures from
// OpenRouter's public catalog: one made for talking and following an
// instruction (the verdict is a JSON object), never a classifier with a
// format of its own, an embedder or a model made for code. Pure: the catalog
// in ({ data: [...] } or the list), an id or null out.
// (served by their makers first: the free Gemma models go through Google AI
// Studio only, which has refused a system prompt for Gemma, and the judge's
// instruction is one — openrouter.js FREE_ORDER says more)
const JUDGE_ORDER = [/^nvidia\/nemotron-[\d.]+-super-vl/, /^thinkingmachines\/inkling:free$/, /^google\/gemma-[\d.]+-31b/, /^google\/gemma-/, /^meta-llama\//, /^qwen\//, /^mistralai\//];
const NOT_A_JUDGE = /safety|guard|moderat|embed|rerank|\bcode\b|-code\b|coder|ocr|tts|whisper|transcri/i;
export function pickFreeJudge(catalog) {
  const list = Array.isArray(catalog) ? catalog : Array.isArray(catalog?.data) ? catalog.data : [];
  const ids = list
    .filter((m) => {
      const id = String(m?.id || '');
      const ins = m?.architecture?.input_modalities;
      return /:free$/.test(id) && /^[\w.:/-]{1,120}$/.test(id) && !NOT_A_JUDGE.test(id) && Array.isArray(ins) && ins.includes('image');
    })
    .map((m) => String(m.id));
  for (const re of JUDGE_ORDER) { const hit = ids.find((id) => re.test(id)); if (hit) return hit; }
  return ids[0] || null;
}

// Keyless text backstop. Deliberately small + conservative — it catches slurs
// and overt sexual solicitation, not everything; the goal is a floor, not a
// perfect filter. Returns { safe, reason }.
const TEXT_BLOCK = [
  // slurs / hate (kept minimal + explicit; matched on word boundaries)
  'nigger', 'faggot', 'kike', 'chink', 'spic', 'tranny', 'retard',
  // overt sexual solicitation markers
  'child porn', 'cp link', 'rape video',
];
// Read as somebody would read it: accents off, look-alike signs as the letters they stand for, letters spaced or dotted
// apart put back together, a letter held down let go. Only whole words are matched, so "spice" and "hospice" stand.
const LOOKS = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', '@': 'a', $: 's', '!': 'i' };
const asRead = (text) => {
  const low = String(text || '').normalize('NFKD').replace(/[\u0300-\u036f\u200b-\u200f\u2060\ufeff]/g, '').toLowerCase();
  const letters = low.replace(/[a-z01345@$!]*[a-z][a-z01345@$!]*/g, (w) => w.replace(/!+$/, '').replace(/[01345@$!]/g, (c) => LOOKS[c]));
  const together = letters.replace(/(?<![a-z])[a-z](?:[\s._*-]{1,2}[a-z](?![a-z])){2,}/g, (w) => w.replace(/[^a-z]/g, ''));
  return [low, letters, together, together.replace(/([a-z])\1{2,}/g, '$1$1'), together.replace(/([a-z])\1{2,}/g, '$1')];
};
const finds = (words, text) => {
  const read = [...new Set(asRead(text))];
  return words.some((w) => { const re = new RegExp(`(^|[^a-z])${w.replace(/\s+/g, '\\s+')}s?([^a-z]|$)`); return read.some((t) => re.test(t)); });
};
export function moderateText(text) {
  return finds(TEXT_BLOCK, text) ? { safe: false, reason: 'contains blocked language' } : { safe: true, reason: '' };
}
// A NAME stands where strangers and children meet it, with nothing round it to say how it was meant. So it is held to more
// than a post is: nothing that wishes somebody dead, no praise of the worst, and no way to reach a person elsewhere.
const NAME_BLOCK = ['kill yourself', 'kys', 'hang yourself', 'heil', 'hitler', 'fuhrer', 'white power', 'gas the', 'gas them', '1488', '14 88', 'nigga', 'pedo', 'bitch', 'suicide', 'go die', 'should die', 'must die', 'deserve to die', 'kill all', 'kkk', 'nazi', 'swastika', 'porn', 'rape', 'rapist', 'fuck', 'fucker', 'fucking', 'cunt', 'whore', 'slut', 'pussy'];
// signs that are only ever one thing, and names that pass for the site's own
const SIGNS = /[\u5350\u{1F595}]|\u{1F1F0}{3}/u, OURS = /\b(?:y\s*3\s*k|year\s*three\s*thousand|airden|4irden|anthropic|claude|admin(?:istrator)?|moderator|official)\b.*\b(?:staff|team|admin|support|notice|official|moderator|security|warning)\b|\b(?:staff|admin|support|notice|official|moderator|security|warning)\b.*\b(?:y\s*3\s*k|year\s*three\s*thousand|airden|4irden|anthropic|claude)\b/i;
const REACHES = /https?:|www\.|[a-z0-9-]\.(?:com|net|org|io|gg|me|co|app|xyz|link|ly)\b|[a-z0-9-]\s+dot\s+(?:com|net|org|io|gg|xyz)\b|\S@\S+\.\S|(?:\d[\s().-]?){9,}\d|\b(?:snap(?:chat)?|insta(?:gram)?|discord|telegram|whatsapp|kik)\b/i;
export function moderateName(name) {
  if (finds(TEXT_BLOCK, name) || finds(NAME_BLOCK, name)) return { safe: false, reason: 'contains blocked language' };
  if (SIGNS.test(String(name || ''))) return { safe: false, reason: 'contains blocked language' };
  if (OURS.test(String(name || '').normalize('NFKC'))) return { safe: false, reason: 'passes for the site itself' };
  return REACHES.test(String(name || '')) ? { safe: false, reason: 'a way to reach somebody' } : { safe: true, reason: '' };
}
