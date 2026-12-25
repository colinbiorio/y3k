// ============================================================================
// holo-video.mjs — A HOLOGRAM AS A VIDEO FILE.
//
// A link needs this site to be open. A file goes anywhere. The film is played
// once, and what is drawn is copied as it is drawn onto a picture of its own,
// with the words painted on it and the music beside it, and the browser's own
// recorder writes that down. The page's buttons are not in it. It is made on this
// device and handed to the person: it is not sent anywhere.
//
// Its spoken words are not in it. The voice a browser speaks with cannot be
// recorded, and a voice service would be paid for again, so they are written only.
// test/holo-video.test.mjs.
// ============================================================================
const KINDS = ['video/mp4;codecs=avc1.640033,mp4a.40.2', 'video/mp4;codecs=avc1.64002A,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
const SHORT = 1080, LONG = 1920, MARK = 'yearthreethousand.com';

/** What this browser can write, the kind that opens in most places first; null when it cannot. */
export function kindOf(Rec = globalThis.MediaRecorder) {
  if (typeof Rec !== 'function' || typeof Rec.isTypeSupported !== 'function') return null;
  return KINDS.find((k) => Rec.isTypeSupported(k)) || null;
}
/** The size of the picture: the shape of the stage, 1080 across its short side unless that makes the long one too long.
 *  Even numbers, which is all a video can have. */
export function sizeOf(w, h) {
  if (!(w > 0 && h > 0)) return null;
  const k = Math.min(SHORT / Math.min(w, h), LONG / Math.max(w, h)), even = (n) => Math.max(2, Math.round(n * k / 2) * 2);
  return { w: even(w), h: even(h) };
}
/** Words broken into lines that fit. `wide(text)`: how wide it is drawn. */
export function linesOf(text, width, wide) {
  const out = []; let line = '';
  for (const word of String(text || '').split(/\s+/).filter(Boolean)) { const more = line ? `${line} ${word}` : word; if (line && wide(more) > width) { out.push(line); line = word; } else line = more; }
  if (line) out.push(line);
  return out;
}
export const fileName = (title, kind) => `${String(title || '').normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 50).toLowerCase() || 'hologram'}.${/mp4/.test(kind) ? 'mp4' : 'webm'}`;

/** What was made, to give to them. held: on a phone, which saves to its photos through its own share sheet, and that opens only from a press (hand). */
export function giving(got, title, doc = document) {
  const name = fileName(title, got.kind), file = typeof File === 'function' ? new File([got.blob], name, { type: got.blob.type }) : null;
  const down = () => { const a = doc.createElement('a'), url = URL.createObjectURL(got.blob); a.href = url; a.download = name; doc.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); };
  return { name, down, held: matchMedia('(pointer: coarse)').matches,
    async hand() { if (file && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title }); return; } catch (e) { if (e?.name === 'AbortError') return; } } down(); } };
}

/** canvas: what the body is drawn on · sound: a MediaStream of the music, or null · font: the words' own
 *  → { drawn(words, sinceMs), pause(on), done() → { blob, kind } | null, cancel() }, or null when it cannot be done. */
export function createFilming({ canvas, sound = null, font = 'sans-serif', doc = document, Rec = globalThis.MediaRecorder }) {
  const kind = kindOf(Rec), size = sizeOf(canvas.width, canvas.height); if (!kind || !size) return null;
  const pic = doc.createElement('canvas'); pic.width = size.w; pic.height = size.h;
  const g = pic.getContext('2d', { alpha: false }); if (!g || typeof pic.captureStream !== 'function') return null;
  const stream = pic.captureStream(60); for (const t of sound?.getAudioTracks() || []) stream.addTrack(t);
  let rec; try { rec = new Rec(stream, { mimeType: kind, videoBitsPerSecond: 6e6, audioBitsPerSecond: 192e3 }); } catch { return null; }
  const parts = []; let frames = 0, broken = false;
  rec.ondataavailable = (e) => { if (e.data?.size) parts.push(e.data); }; rec.onerror = () => { broken = true; };
  const em = Math.round(Math.min(size.w * 0.047, size.h * 0.034)), small = Math.round(em * 0.55);
  const end = () => { for (const t of stream.getVideoTracks()) t.stop(); };      // the music's own track goes on being the player's
  return {
    size, kind,
    /** Straight after the body is drawn, in the same turn: a moment later the canvas is empty again. */
    drawn(words, since) {
      // the stage may be turned or made smaller meanwhile: it is fitted, whole, into the picture it began as
      const k = Math.min(size.w / canvas.width, size.h / canvas.height), w = canvas.width * k, h = canvas.height * k;
      if (w < size.w - 2 || h < size.h - 2) { g.fillStyle = '#000'; g.fillRect(0, 0, size.w, size.h); }
      g.drawImage(canvas, (size.w - w) / 2, (size.h - h) / 2, w, h);
      g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(0,0,0,0.85)'; g.shadowBlur = em * 0.6;
      if (words) {
        g.font = `${em}px ${font}`; g.globalAlpha = Math.max(0, Math.min(1, since / 900)); g.fillStyle = '#eef0f3';
        const L = linesOf(words, size.w * 0.84, (t) => g.measureText(t).width); L.forEach((l, i) => g.fillText(l, size.w / 2, size.h * 0.88 - (L.length - 1 - i) * em * 1.35));
      }
      g.font = `${small}px ${font}`; g.globalAlpha = 0.5; g.fillStyle = '#eef0f3'; g.fillText(MARK, size.w / 2, size.h * 0.955);
      g.globalAlpha = 1; g.shadowBlur = 0;
      if (!frames++) { try { rec.start(1000); } catch { broken = true; } }
    },
    pause(on) { try { if (on && rec.state === 'recording') rec.pause(); else if (!on && rec.state === 'paused') rec.resume(); } catch { broken = true; } },
    done: () => new Promise((yes) => {
      const out = () => { end(); yes(!broken && parts.length ? { blob: new Blob(parts, { type: kind.split(';')[0] }), kind } : null); };
      if (rec.state === 'inactive') return out();
      rec.onstop = out; try { rec.stop(); } catch { out(); }
    }),
    cancel() { rec.ondataavailable = null; try { if (rec.state !== 'inactive') rec.stop(); } catch { /* stopped */ } parts.length = 0; end(); },
  };
}
