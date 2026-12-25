// A PERFORMANCE, TOLD (25 December 2026): for somebody who cannot see it, and for somebody who cannot hear it.
//
// Its AI says what each scene is in a few words before it writes it, so that it writes toward something. Those words were
// thrown away. Now a screen reader says them as each scene begins, always; and "captions", on the little bar beside the
// sound, writes them under the performance for everybody, with what is being played. With captions on, or with its sound off,
// the music is in the picture too (holo-stage.js musicSeen): every note goes out over it as light, high ones above and low
// ones below.
import { HELD, STRUCK, WEATHER, tuneOf } from './holo-sound.mjs';

const KEY = 'y3k.holo.captions', NAMES = { pluck: 'plucked strings', keys: 'a piano', pad: 'long soft chords', strings: 'strings', choir: 'a choir', flute: 'a flute', bass: 'a bass', hum: 'a low hum', bell: 'bells', glass: 'glass bells',
  drum: 'a drum', tick: 'a ticking', heart: 'a heartbeat', wind: 'wind', sea: 'the sea', rain: 'rain', fire: 'a fire', stream: 'a stream', birds: 'birds', crickets: 'crickets' };
/** What is played, in words: "a slow tune on a flute, soft strings, the sea". '' when nothing is. */
export function musicWords(sounds) {
  const list = (sounds || []).filter((s) => s.inst !== 'silence' && NAMES[s.inst]), tune = tuneOf(list), out = [], how = (s) => (s.shape === 'swell' ? ', growing' : s.shape === 'fade' ? ', dying away' : '');
  if (tune) { const each = tune.every * (tune.lens ? tune.lens.reduce((n, v) => n + v, 0) / tune.lens.length : 1); out.push(`${each > 0.75 ? 'a slow tune' : each < 0.3 ? 'a quick tune' : 'a tune'} on ${NAMES[tune.inst]}${how(tune)}`); }
  for (const kind of [HELD, STRUCK, WEATHER]) for (const s of list) if (s !== tune && kind.includes(s.inst)) { const n = `${s.vol < 0.4 ? 'quiet ' : s.vol >= 1 && !/^long/.test(NAMES[s.inst]) ? 'loud ' : ''}${NAMES[s.inst]}`.replace(/^(quiet|loud) (an?|the) /, '$2 $1 '); if (!out.some((v) => v.startsWith(n))) out.push(n + how(s)); }
  return out.slice(0, 4).join(', ');
}

const kept = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
/** One for each little bar. change(on): captions were switched. */
export function createTold({ doc = document, change = () => {} } = {}) {
  let on = kept(), said = null, line = null, btn = null, heard = '', wait = 0, last = 0; const lines = new Map(), next = new Map();
  const el = (tag, cls) => { const n = doc.createElement(tag); n.className = cls; return n; };
  const show = () => { if (btn) btn.setAttribute('aria-pressed', String(on)); if (!line) return; line.hidden = !on || !lines.size; line.textContent = ''; line.append(...[...lines.values()].map((l) => { const p = el('span', 'holo-told-one'); p.textContent = l.seen + (l.seen && l.music ? ' ' : ''); if (l.music) { const m = el('i', ''); m.textContent = `♪ ${l.music}`; p.append(m); } return p; })); };
  // one thing at a time, and never faster than it can be said; what has been overtaken is not said at all
  const say = () => { wait = 0; if (!said || !next.size) return; said.textContent = [...next.values()].join(' '); next.clear(); last = Date.now(); };
  return {
    /** Its place in a bar: the line above it, and the switch, which is given back to be put where it belongs. */
    into(box) {
      said = el('p', 'unseen'); said.setAttribute('aria-live', 'polite'); line = el('p', 'holo-told'); line.setAttribute('aria-hidden', 'true'); box.append(said, line);
      btn = el('button', 'holo-forget holo-captions'); btn.type = 'button'; btn.textContent = 'captions'; btn.title = 'Say in words what is seen and played'; btn.setAttribute('aria-label', 'Captions: what is seen and played, in words');
      btn.addEventListener('click', () => { on = !on; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* private mode */ } show(); change(on); }); show(); return btn;
    },
    get on() { return on; }, look() { on = kept(); show(); },
    /** A scene has begun. seen: what it is · sounds: what is played with it · who: whose it is, when there are two. */
    scene({ seen = '', sounds = [], who = '' } = {}) {
      const music = musicWords(sounds), text = String(seen || '').trim().replace(/[.\s]+$/, ''); if (!text && !music) { lines.delete(who); show(); return; }
      const whole = (who ? `${who}: ` : '') + (text ? text[0].toUpperCase() + text.slice(1) + '.' : ''); lines.set(who, { seen: whole.trim(), music }); show();
      const fresh = music && music !== heard; if (fresh) heard = music; next.set(who, `${text ? whole : ''}${fresh ? ` Music: ${music}.` : ''}`.trim()); if (!next.get(who)) next.delete(who);
      if (!wait) wait = setTimeout(say, Math.max(60, last + 5000 - Date.now()));
    },
    /** It is over. */
    clear() { clearTimeout(wait); wait = 0; next.clear(); lines.clear(); heard = ''; if (said) said.textContent = ''; show(); },
  };
}
