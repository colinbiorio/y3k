// Voice in and out.
//   - In:  Web Speech API (SpeechRecognition) transcribes the mic; a parallel
//          mic analyser feeds live energy to the body while it listens.
//   - Out: two paths. speakAudio() streams real (human or designed) audio from
//          the ElevenLabs proxy and drives the body from the actual waveform via
//          an AnalyserNode. speak() is the free browser-TTS fallback.

import { dominantHz } from './plate.mjs';   // what the sand plate hears: the voice's dominant frequency (2026-10-22)
import { pickVoice } from './voice-pick.mjs';   // which of the device's voices is the free one (2026-11-18)
import { endsOf, tellingOf, endingNotice, endedNotice } from './voice-ends.mjs';   // a service that is closing
import { toneOf, paceOf } from './tone.mjs';   // how it says something
import { kokoro, kokoroVoiceOf } from './kokoro.js';   // a free voice that lives on this device (2026-11-18)

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

// A visitor's voice keys live only in this browser, one per service, sent as a
// header with each request to that service. ElevenLabs' stays where it always was.
const VOICE_KEY = 'y3k.voicekey';
const keyName = (provider) => (!provider || provider === 'elevenlabs' ? VOICE_KEY : `${VOICE_KEY}.${provider}`);
export function getVoiceKey(provider) { try { return localStorage.getItem(keyName(provider)) || ''; } catch { return ''; } }
export function setVoiceKey(k, provider) {
  try { if (k) localStorage.setItem(keyName(provider), k); else localStorage.removeItem(keyName(provider)); } catch { /* private window */ }
}
export function voiceKeyHeader(provider) { const k = getVoiceKey(provider); return k ? { 'x-voice-key': k } : {}; }

// A SERVICE SPEAKS ONLY ON THE PERSON'S OWN KEY (Colin, 2026-10-12: "let's
// remove the site key entirely"). ElevenLabs used to speak on the site's own
// account for anyone signed in without a key of theirs; that account is gone,
// so a voice chosen from it, or any service's voice whose key was cleared, is
// heard in the browser's voice instead of being asked of a service that can
// only refuse every sentence of every reply.
export const browserVoice = ({ voiceId, provider } = {}) => !voiceId || voiceId === 'browser' || (!kokoroVoiceOf(voiceId) && (!getVoiceKey(provider) || closed.has(provider)));
const closed = new Set();     // services that said their voices are gone, in this tab: not asked again before every reply
const TELLING = 'y3k.voice.ending';   // which telling this account has had (voice-ends.mjs)

// WHY THE VOICE CHANGED (2026-10-08). Any other refused sentence went to the
// browser's voice with a console.warn and nothing more, so someone whose own
// ElevenLabs credits ran out heard their presence turn robotic on every reply
// and was never told why. The route now says why, in one of six reasons
// (voice-providers.mjs refusalOf): key, credits, voice, rate, down, ended. Each is
// told once per service and reason in this tab, through createVoice's
// onNotice. 'rate' and 'down' pass by themselves, so they are told only once
// three sentences in a row have been refused. The last refusal is kept, with
// its time, for Settings → Voice, until a sentence speaks again.
const REASONS = ['key', 'credits', 'voice', 'rate', 'down', 'ended'];
// The names voice-providers.mjs gives the services, and what each account
// spends (a test keeps both equal to the server's).
export const VOICE_NAMES = { elevenlabs: 'ElevenLabs', openai: 'OpenAI', cartesia: 'Cartesia' };
export const VOICE_SPENT = { elevenlabs: 'characters', openai: 'credits', cartesia: 'credits' };
const SPENT = VOICE_SPENT;
const serviceOf = (p) => (Object.hasOwn(VOICE_NAMES, p || '') ? p : 'elevenlabs'); // as the route reads it
const told = new Set();       // 'provider:reason', once told in this tab
const inARow = {};            // provider → sentences refused since one last spoke
let lastNo = null;            // { provider, reason, upstream, at }
const watchers = new Set();

// A failed /api/voice/tts, read once (a body can be read only once):
//   no      the service's refusal as the route gave it, or null. (The
//           per-minute limiter's 429 says only 'rate limited', is over within
//           the minute, and is not a service's refusal.)
export async function readRefusal(r) {
  let said = null;
  try { said = await r.json(); } catch { /* no body */ }
  const no = REASONS.includes(said?.reason) && Object.hasOwn(VOICE_NAMES, said?.provider || '')
    ? { provider: said.provider, reason: said.reason, upstream: Number(said.upstream) || 0 }
    : null;
  return { no };
}

export function lastRefusal() { return lastNo; }
export function watchRefusal(fn) { watchers.add(fn); return () => watchers.delete(fn); }
// Keep a refusal for Settings (null clears it). Settings' ▶ notes its own here
// too, without a toast: the person is looking at the answer already.
export function noteRefusal(no) {
  lastNo = no ? { ...no, at: Date.now() } : null;
  for (const fn of watchers) { try { fn(lastNo); } catch { /* a watcher must not stop the voice */ } }
}
// A sentence spoke on `provider`: its count starts again, and its kept refusal
// goes. Another service's stays: it is still that service's last answer.
export function voiceSpoke(provider) {
  const p = serviceOf(provider);
  inARow[p] = 0; closed.delete(p);
  if (lastNo?.provider === p) noteRefusal(null);
}

// The toast for a refusal. What happens next is what speaker() does: each
// reply asks the service first and falls to the browser's voice when it is
// refused, so the browser's voice is heard until the service speaks again.
export function refusalNotice({ provider, reason }) {
  const name = VOICE_NAMES[provider] || 'The voice service';
  const using = "Your presence is using the browser's voice";
  if (reason === 'key') return `${name} did not accept your key. ${using} until you paste one that works or choose another voice in Settings → Voice.`;
  if (reason === 'credits') return `${name} says your account is out of ${SPENT[provider]}. ${using} until you top up or choose another in Settings → Voice.`;
  if (reason === 'voice') return `${name} could not find the voice you chose. ${using} until you choose another in Settings → Voice.`;
  if (reason === 'rate') return `${name} says too many requests are being made at once. ${using} until it accepts them again.`;
  if (reason === 'ended' && endsOf(provider)) return endedNotice(provider, name);
  return `${name} could not speak the last three sentences. ${using} until it answers again.`;
}

// The line Settings → Voice shows: 'Last answer from ElevenLabs, 14:02: out
// of characters.' The status code is said here only, for an answer that
// refusalOf did not recognise.
export function refusalLine(no) {
  if (!no) return '';
  const name = VOICE_NAMES[no.provider] || 'the voice service';
  const d = new Date(no.at);
  const at = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const what = no.reason === 'key' ? 'key not accepted'
    : no.reason === 'credits' ? `out of ${SPENT[no.provider]}`
    : no.reason === 'voice' ? 'voice not found'
    : no.reason === 'rate' ? 'too many requests'
    : no.reason === 'ended' ? 'its voices are closed'
    : no.upstream ? `error ${no.upstream}` : '';
  if (!what) return `Last try with ${name}, ${at}: no answer.`;
  return `Last answer from ${name}, ${at}: ${what}.`;
}

// how long the mic waits after the last word before it lets go (startListening, below)
export const END_SILENCE_MS = 3000;

// WHY THE MICROPHONE CANNOT LISTEN, when the recogniser says so (2026-11-27).
// Its `onerror` was treated as silence whatever it carried, and the room
// listens again after a silence: so a microphone the browser had blocked, or
// a recogniser with no service behind it (the desktop app's), was started
// again three times a second for ever, the dot flickering over a mic that
// heard nothing, and nothing said why. These are the errors that listening
// again cannot mend; the rest ('no-speech', 'aborted', a 'network' blip) are
// the silences they always were.
export const MIC_FATAL = new Set(['not-allowed', 'service-not-allowed', 'audio-capture', 'language-not-supported']);
export const MIC_WHY = {
  'not-allowed': 'The microphone is blocked for this page. Allow it from the address bar (or the system\'s privacy settings), then press the microphone again.',
  'service-not-allowed': 'This browser will not run speech recognition here. Chrome or Edge will; you can type to me meanwhile.',
  'audio-capture': 'No microphone answered. If another app or page is using it, close that, then press the microphone again.',
  'language-not-supported': 'This browser\'s speech recognition does not have English here. You can type to me instead.',
};

// THE SOUND KEPT ON THIS DEVICE (24 Dec 2026). A browser may send what the
// microphone hears to its maker's servers to be turned into words. Some can do
// it on the device instead, once they have a speech pack (about 60 MB). When
// the person has asked for that it is asked for on every listen, and where it
// cannot be had the microphone stays shut and says why: it NEVER goes back to
// the servers by itself. A browser that does not know `processLocally` would
// take it as any other property and send the sound anyway, so it is looked for
// on the prototype first. The choice is this device's, not the account's: it
// says nothing about anyone, and signing out must not undo it.
const HERE = 'y3k.hearing.here';
const HERE_LANG = 'en-US';
const HERE_ASK = { langs: [HERE_LANG], processLocally: true };
export const hearsHere = () => { try { return localStorage.getItem(HERE) === 'on'; } catch { return false; } };
export const canHearHere = (R = SpeechRecognition) => Boolean(R && typeof R.available === 'function' && typeof R.install === 'function' && R.prototype && 'processLocally' in R.prototype);
const HERE_OFF = 'You can turn that off in Settings → Voice → Hearing, or type to me instead.';
export const HERE_WHY = {
  'cannot': `You asked for the sound to stay on this device, and this browser cannot do that, so the microphone stayed off. ${HERE_OFF}`,
  'language-not-supported': `You asked for the sound to stay on this device, and its speech pack is missing, so the microphone stayed off. ${HERE_OFF}`,
  'service-not-allowed': `You asked for the sound to stay on this device, and this browser would not do that here, so the microphone stayed off. ${HERE_OFF}`,
  'wordless': 'This browser hears you speaking but is giving me no words. That can happen when the sound is kept on this device. You can turn that off in Settings → Voice → Hearing, or type to me instead.',
};
// Turn it on or off: resolves true once it is as asked. On means the pack is
// here and the browser says so; until then nothing is changed. Some browsers
// never answer install(), so the wait has an end.
export async function setHearsHere(on, { R = SpeechRecognition, waitMs = 300000 } = {}) {
  try {
    if (!on) { localStorage.removeItem(HERE); return true; }
    if (!canHearHere(R)) return false;
    let timer = 0;
    const late = new Promise((r) => { timer = setTimeout(() => r(false), waitMs); });
    const got = (async () => (await R.available(HERE_ASK)) === 'available'
      || ((await R.install(HERE_ASK)) && (await R.available(HERE_ASK)) === 'available'))();
    const ready = await Promise.race([got, late]).finally(() => clearTimeout(timer));
    if (!ready) return false;
    localStorage.setItem(HERE, 'on');
    return localStorage.getItem(HERE) === 'on';
  } catch { return false; }
}

export function createVoice({ onTranscript, onListeningChange, onLevel, onNotice, onMicError, endSilenceMs = END_SILENCE_MS, silenceOf = null, keepsSound = null }) {
  const sttSupported = Boolean(SpeechRecognition);
  let recog = null;
  let listening = false;
  let wordless = 0;   // listens in a row, kept on this device, that heard speech and gave no words

  let audioCtx = null;        // shared between the mic meter and audio playback
  let micStream = null;
  let meterAnalyser = null;
  let meterSrc = null;
  let rafId = 0;

  function getCtx() {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    return audioCtx;
  }

  // --- Mic meter (drives the body while listening) ---------------------------
  // Acquire the mic ONCE and keep it for the session: continuous voice re-arms
  // many times, and re-getUserMedia every utterance flickers the OS mic
  // indicator. releaseMic() frees it when voice mode ends.
  // LET GO WHILE IT WAS OPENING (23 Dec 2026). The first time, the browser asks
  // the person, and that can take a while. A listen let go of meanwhile (a line
  // typed) went on when the microphone opened, over the reply: it heard it, and
  // answered it. And one switched off meanwhile stood open with the switch off.
  // So each listen has a number, and so has each letting go of the microphone.
  let listenNo = 0, letGo = 0;
  async function ensureMic() {
    // kept for the session, but only while it is still a microphone: a track
    // the browser or the system ended is let go and asked for again, where it
    // used to be "already open" for ever, with a meter reading nothing
    if (micStream && micStream.getAudioTracks().some((t) => t.readyState === 'live')) return true;
    if (micStream) releaseMic();
    const since = letGo;
    let stream;
    // (a browser's noise filter takes out music, breath and a sigh, which are part of how something was said)
    const how = !!keepsSound?.();
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: how ? { noiseSuppression: false } : true }); }
    catch { return false; }
    // let go of since, or another listen opened one first: this one is closed at once
    if (since !== letGo || micStream) { stream.getTracks().forEach((t) => t.stop()); return !!micStream; }
    micStream = stream;
    const ctx = getCtx();
    meterSrc = ctx.createMediaStreamSource(micStream);
    meterAnalyser = ctx.createAnalyser();
    meterAnalyser.fftSize = 512;
    meterSrc.connect(meterAnalyser); // read-only: never connected to destination
    if (how) keepSound(ctx, meterSrc);
    return true;
  }
  // THE SOUND OF THE LINE BEING SAID (sound.mjs), held in this page's memory only while the person has agreed to it: the
  // last half minute at most, let go as each line is taken, and when the microphone closes.
  let ear = null, heardSound = [];
  async function keepSound(ctx, src) {
    try {
      await ctx.audioWorklet.addModule(new URL('./ear-worklet.js', import.meta.url));
      if (meterSrc !== src) return;                      // closed while that was loading
      ear = new AudioWorkletNode(ctx, 'y3k-ear', { numberOfInputs: 1, numberOfOutputs: 0 });
      ear.port.onmessage = (e) => { if (!keepsSound?.()) { heardSound = []; return; } heardSound.push(e.data); if (heardSound.length > 300) heardSound.shift(); };
      src.connect(ear);
    } catch { ear = null; }                              // no worklets here: the words alone, as before
  }
  /** the samples since the last time (16,000 a second), or null; they are gone from here once taken */
  function takeSound() {
    const parts = heardSound; heardSound = [];
    if (!parts.length) return null;
    const all = new Float32Array(parts.length * 1600); parts.forEach((p, i) => all.set(p, i * 1600));
    return all;
  }
  // EVERY METER HANDS TWO NUMBERS ON (2026-10-22): the level it always did,
  // and the voice's dominant frequency from the same analyser's spectrum
  // (plate.mjs dominantHz), so the sand plate can follow the note as well as
  // the loudness. The level is untouched — the body's feel is calibrated on it.
  function startMeter() {
    if (rafId || !meterAnalyser) return;
    const buf = new Uint8Array(meterAnalyser.frequencyBinCount);
    const spec = new Uint8Array(meterAnalyser.frequencyBinCount);
    const binHz = getCtx().sampleRate / meterAnalyser.fftSize;
    const tick = () => {
      meterAnalyser.getByteTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v; }
      meterAnalyser.getByteFrequencyData(spec);
      onLevel?.(Math.min(Math.sqrt(sum / buf.length) * 3.2, 1), dominantHz(spec, binHz));
      rafId = requestAnimationFrame(tick);
    };
    tick();
  }
  // WHAT THE FLOW MOVES TO (25 December 2026, song.mjs): the spectrum of what the microphone hears, for as long as the person has it open
  // and its light is on, and not a moment longer. It is looked at and let go: nothing of it leaves this page.
  let tune = null, tuneBuf = null, tuneOf = null;
  // …and the last twentieth of a second of it, for a hum to be followed (drawn.mjs): the same light, the same moment, let go the same way
  let shape = null, shapeBuf = null, shapeOf = null;
  function moment() {
    if (!rafId || !meterSrc) return null;
    if (shapeOf !== meterSrc) { shapeOf = meterSrc; shape = getCtx().createAnalyser(); shape.fftSize = 2048; shapeBuf = new Float32Array(2048); meterSrc.connect(shape); }
    shape.getFloatTimeDomainData(shapeBuf); return { data: shapeBuf, rate: getCtx().sampleRate };
  }
  function spectrum() {
    if (!rafId || !meterSrc) return null;
    if (tuneOf !== meterSrc) { tuneOf = meterSrc; tune = getCtx().createAnalyser(); tune.fftSize = 1024; tune.smoothingTimeConstant = 0; tuneBuf = new Uint8Array(tune.frequencyBinCount); meterSrc.connect(tune); }
    tune.getByteFrequencyData(tuneBuf);
    return { spec: tuneBuf, hz: getCtx().sampleRate / tune.fftSize, wave: moment };
  }
  function stopMeter() { cancelAnimationFrame(rafId); rafId = 0; onLevel?.(0); } // keeps the stream alive
  function releaseMic() {
    letGo += 1;
    stopMeter();
    try { meterSrc?.disconnect(); meterAnalyser?.disconnect(); } catch { /* ignore */ }
    meterSrc = null; meterAnalyser = null; tune = null; tuneOf = null; shape = null; shapeOf = null; if (ear) ear.port.onmessage = null; ear = null; heardSound = [];
    micStream?.getTracks().forEach((t) => t.stop());
    micStream = null;
  }

  // THE PAUSE BEFORE THE MIC LETS GO (2026-11-02, Colin: "the mic turns off too quickly --
  // let's triple the required period of silence before we cut off the user"). The browser's
  // one-utterance mode (continuous = false) ends about a second after the last word. Now the
  // recognition runs on and this module ends it itself, once no word has come for
  // END_SILENCE_MS: three times as long. Until then everything heard is one utterance, shown as
  // it grows (final: false), and it is handed on as final only once, when it is over.
  async function startListening() {
    if (listening || !sttSupported) return;
    const here = hearsHere();
    if (here && !canHearHere()) { try { onMicError?.('service-not-allowed', HERE_WHY.cannot); } catch { /* the room's reaction is its own */ } return; }
    listening = true;
    const listen = ++listenNo;
    onListeningChange?.(true);

    await ensureMic(); // best-effort meter; recognition works even if this fails
    if (!listening || listen !== listenNo) return;   // let go of while the microphone was opening
    startMeter();

    recog = new SpeechRecognition();
    recog.lang = HERE_LANG;
    if (here) recog.processLocally = true;
    recog.interimResults = true;
    recog.continuous = true;
    let finalText = '';
    let interim = '';
    let done = false;
    let quiet = 0;
    let spoke = false, worded = false;
    const mine = recog;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(quiet);
      const text = (finalText + interim).trim();
      if (text) wordless = 0;
      else if (here && spoke && ++wordless === 3) onNotice?.(HERE_WHY.wordless);
      if (text && taken !== mine) onTranscript?.({ text, final: true });
      if (recog === mine) stopListening();
    };
    // no word for END_SILENCE_MS: the person has finished; the browser hands over what it
    // still holds, and onend finishes
    const hush = () => {
      clearTimeout(quiet);
      quiet = setTimeout(() => { try { mine.stop(); } catch { finish(); } }, silenceOf?.((finalText + interim).trim()) || endSilenceMs);
    };

    recog.onspeechstart = () => { spoke = true; };
    recog.onresult = (e) => {
      if (taken === mine) return;
      if (!worded) { worded = true; heardSound = heardSound.slice(-40); }   // the sound of the line begins about here, or with the laugh before it, and not with the door that shut a minute ago
      interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalText += t;
        else interim += t;
      }
      hush();
      onTranscript?.({ text: (finalText + interim).trim(), final: false });
    };
    // an error that listening again cannot mend is said, once, before the
    // listen ends; whoever holds the mode decides what to do with it
    recog.onerror = (e) => {
      const code = String(e?.error || '');
      if (!done && MIC_FATAL.has(code)) { try { onMicError?.(code, (here && HERE_WHY[code]) || MIC_WHY[code] || ''); } catch { /* the room's reaction is its own */ } }
      finish();
    };
    recog.onend = () => finish();
    recog.start();
  }

  // taken: what it has heard of this line is in hand already (main.js mayCut), so its end hands nothing over again
  let taken = null;
  function stopListening({ taken: has = false } = {}) {
    if (!listening) return;
    if (has) taken = recog;
    listening = false;
    try { recog?.stop(); } catch { /* already stopped */ }
    recog = null;
    stopMeter();
    onListeningChange?.(false);
  }

  // HEARD THROUGH ITS OWN VOICE (24 Dec 2026, cutin.mjs). A listen with no light, no meter and no mood, open while a
  // reply is thought of and spoken; it opens itself again until it is stopped, or until a real listen begins.
  // onPart(text) → false when none of it was theirs: what is settled of it is let go, so a long reply does not pile up.
  // onLine(text): a silence came after it.
  function overhear({ onPart, onLine, onLevel: onDb = null, silence = 1400 }) {
    const here = hearsHere();
    let off = !sttSupported || (here && !canHearHere()), rec = null, settled = '', interim = '', quiet = 0, again = 0;
    const over = () => { clearTimeout(quiet); const line = `${settled} ${interim}`.trim(); settled = interim = ''; if (line && !off) onLine(line); };
    function open() {
      if (off || listening) return;
      const mine = rec = new SpeechRecognition();
      mine.lang = HERE_LANG; mine.interimResults = true; mine.continuous = true;
      if (here) mine.processLocally = true;
      mine.onresult = (e) => {
        if (off || rec !== mine) return;
        interim = ''; let ended = false;
        for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) { settled = `${settled} ${t}`.trim(); ended = true; } else interim += t; }
        const theirs = onPart(`${settled} ${interim}`.trim());
        if (off) return;
        if (theirs === false && ended) settled = '';
        clearTimeout(quiet); quiet = setTimeout(over, silence);
      };
      mine.onerror = (e) => { if (MIC_FATAL.has(String(e?.error || ''))) off = true; };   // (the next real listen says why)
      mine.onend = () => { if (rec !== mine) return; rec = null; if (off) return; clearTimeout(again); again = setTimeout(open, 250); };
      try { mine.start(); } catch { rec = null; }
    }
    // its level, for a voice over its own (cutin.mjs createStartle): the meter the listen before it opened, read and not shown
    let ears = null;   // (its own, a whole tick long: the meter's looks at a hundredth of a second)
    const buf = new Float32Array(2048);
    const feel = onDb && !off ? setInterval(() => {
      if (!meterSrc || off) return;
      if (!ears) { ears = getCtx().createAnalyser(); ears.fftSize = 2048; meterSrc.connect(ears); return; }
      ears.getFloatTimeDomainData(buf);
      let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
      onDb(20 * Math.log10(Math.max(1e-6, Math.sqrt(s / buf.length))));
    }, 40) : 0;
    again = setTimeout(open, 120);   // (once the listen before it has let go of the microphone)
    return { stop() { off = true; clearInterval(feel); if (ears) { try { meterSrc?.disconnect(ears); } catch { /* already let go */ } } clearTimeout(quiet); clearTimeout(again); const r = rec; rec = null; try { r?.abort ? r.abort() : r?.stop(); } catch { /* already over */ } } };
  }

  // A voice that is closing, told while it still speaks: once, and once more in the last days
  function tellEnding(provider) {
    if (!endsOf(provider)) return;
    try {
      const due = tellingOf(provider, localStorage.getItem(TELLING)); if (!due) return;
      localStorage.setItem(TELLING, due); onNotice?.(endingNotice(provider, VOICE_NAMES[provider]));
    } catch { /* a private window: Settings says it */ }
  }
  // A failed /api/voice/tts. When the service said no, the reason is kept for
  // Settings and told once (see WHY THE VOICE CHANGED above).
  async function refused(r) {
    const { no } = await readRefusal(r);
    if (!no) return;
    const n = (inARow[no.provider] = (inARow[no.provider] || 0) + 1);
    noteRefusal(no);
    if (no.reason === 'ended') closed.add(no.provider);
    if ((no.reason === 'rate' || no.reason === 'down') && n < 3) return;
    const k = `${no.provider}:${no.reason}`;
    if (told.has(k)) return;
    told.add(k);
    onNotice?.(refusalNotice(no));
  }

  // --- Out: a voice service's audio, body driven by the real waveform --------
  async function speakAudio(text, voiceId, settings, { onStart, onLevel: onLvl, onEnd, provider, model } = {}) {
    if (browserVoice({ voiceId, provider })) return false; // no key of theirs: the caller's browser voice speaks instead
    if (kokoroVoiceOf(voiceId)) return false; // Kokoro speaks on this device, through speaker(), never through a service
    try {
      const resp = await fetch('/api/voice/tts', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...voiceKeyHeader(provider) },
        body: JSON.stringify({ text, voiceId, settings, provider, model }),
      });
      if (!resp.ok) { await refused(resp); throw new Error('tts ' + resp.status); }
      const bytes = await resp.arrayBuffer();

      const ctx = getCtx();
      if (ctx.state === 'suspended') await ctx.resume();
      const audioBuf = await ctx.decodeAudioData(bytes);

      const src = ctx.createBufferSource();
      src.buffer = audioBuf;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      src.connect(analyser);
      analyser.connect(ctx.destination);

      const arr = new Uint8Array(analyser.frequencyBinCount);
      const spec = new Uint8Array(analyser.frequencyBinCount);
      const binHz = ctx.sampleRate / analyser.fftSize;
      let raf = 0;
      const tick = () => {
        analyser.getByteTimeDomainData(arr);
        let sum = 0;
        for (let i = 0; i < arr.length; i++) { const v = (arr[i] - 128) / 128; sum += v * v; }
        analyser.getByteFrequencyData(spec);
        onLvl?.(Math.min(Math.sqrt(sum / arr.length) * 3.4, 1), dominantHz(spec, binHz));
        raf = requestAnimationFrame(tick);
      };

      onStart?.();
      src.start();
      voiceSpoke(provider);
      tick();
      src.onended = () => { cancelAnimationFrame(raf); try { analyser.disconnect(); } catch { /* ignore */ } onLvl?.(0); onEnd?.(); };
      return true;
    } catch (e) {
      console.warn('[voice] ElevenLabs playback failed, falling back to browser TTS', e);
      return false;
    }
  }

  // --- Out: browser TTS fallback ---------------------------------------------
  // THE FREE VOICE (voice-pick.mjs says why): the one the person chose in
  // Settings → Voice while this device has it, else the best English voice
  // here, read as its own language. Chrome fills the list a moment after the
  // first ask, so it is asked for now, long before the first reply.
  try { window.speechSynthesis?.getVoices(); } catch { /* no speech here */ }
  function freeVoice(u, deviceVoice) {
    let pick = null;
    try { pick = pickVoice(window.speechSynthesis.getVoices(), { prefer: deviceVoice }); } catch { /* the browser's default speaks */ }
    if (pick) { u.voice = pick; u.lang = pick.lang; }
  }
  function speak(text, { onStart, onEnd, deviceVoice } = {}) {
    if (!('speechSynthesis' in window) || !text) { onEnd?.(); return; }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1.0;
    u.pitch = 1.0;
    freeVoice(u, deviceVoice);
    u.onstart = () => onStart?.();
    u.onend = () => onEnd?.();
    u.onerror = () => onEnd?.();
    window.speechSynthesis.speak(u);
  }

  // --- Out: streaming speaker — speak sentences as they arrive, gaplessly ------
  // push(sentence) repeatedly while the reply streams; end() when no more coming.
  // ElevenLabs chunks are scheduled back-to-back on one analyser (body follows the
  // real waveform); browser TTS just queues utterances. Falls back to browser if
  // the first ElevenLabs chunk fails.
  // onChunk(text, 'start' | 'end', ms) — each pushed chunk as it is actually
  // heard: 'start' when its sound begins (ms = how long it lasts, when known)
  // and 'end' when it stops. airden.js shows each sentence as it is said and
  // keeps the next one queued behind it, so a long run of speech is gapless.
  function speaker({ voiceId, provider, model, settings, deviceVoice, onLevel: onLvl, onStart, onEnd, onChunk } = {}) {
    // KOKORO (kokoro.js): spoken on this device, through the same queue and the same
    // analyser as a service's sentences; one it cannot say goes to the browser voice
    const kv = kokoroVoiceOf(voiceId);
    const browser = browserVoice({ voiceId, provider });   // the browser's, or a service on the person's own key
    let ended = false;        // end() called — no more chunks coming
    let active = 0;           // scheduled/playing chunks or utterances
    let started = false;
    let browserFallback = false;

    const ctx = getCtx();
    let analyser = null;
    let raf = 0;
    let nextStart = 0;        // gapless scheduling clock
    const queue = [];
    let working = false;
    let cancelled = false;    // stop() called — abandon everything in flight
    let notified = false;     // onEnd fired once (from finish OR stop, never both)
    let ownWave = null; const ownBuf = new Float32Array(2048);   // (loud(): its own, since the meter's is a hundredth of a second)
    let paused = false;       // hold() called: it waits, in the middle of a word, for carry() or stop()
    const kept = [];          // pushed while it waited: [text, how]
    const said = [];          // { text, at, long, upTo, tone, gap }: every piece, in order; `at` once its sound began
    const line = [];          // the browser's pieces behind a silence
    let hush = 0;             // the timer of that silence
    const sources = [];       // live ElevenLabs buffer nodes, so stop() can kill them

    const fireEnd = () => { if (notified) return; notified = true; onEnd?.(); };

    function meterLoop() {
      const arr = new Uint8Array(analyser.frequencyBinCount);
      const spec = new Uint8Array(analyser.frequencyBinCount);
      const binHz = ctx.sampleRate / analyser.fftSize;
      const tick = () => {
        analyser.getByteTimeDomainData(arr);
        let s = 0;
        for (let i = 0; i < arr.length; i++) { const v = (arr[i] - 128) / 128; s += v * v; }
        analyser.getByteFrequencyData(spec);
        onLvl?.(Math.min(Math.sqrt(s / arr.length) * 3.4, 1), dominantHz(spec, binHz));
        raf = requestAnimationFrame(tick);
      };
      tick();
    }
    function maybeFinish() {
      if (ended && active === 0 && queue.length === 0 && !working && !kept.length) {
        if (raf) { cancelAnimationFrame(raf); raf = 0; onLvl?.(0); }
        // Detach the analyser from the shared AudioContext so it can be GC'd — a
        // fresh speaker is built per reply, so an un-disconnected node would leak
        // one per turn for the tab's life.
        if (analyser) { try { analyser.disconnect(); } catch { /* ignore */ } analyser = null; }
        fireEnd();
      }
    }
    // the browser has no silence to ask for: a piece with one before it waits for the last to end, and what follows it waits too
    let sounding = 0;
    function pushBrowser(piece) {
      if (!('speechSynthesis' in window)) return;
      active += 1;
      if (line.length || hush || (piece.gap && started)) { line.push(piece); if (!sounding) nextLine(); } else sayBrowser(piece);
    }
    function nextLine() {
      if (hush || cancelled || !line.length) return;
      const go = () => { hush = 0; if (cancelled) return; sayBrowser(line.shift()); while (line.length && !line[0].gap) sayBrowser(line.shift()); };
      if (line[0].gap) hush = setTimeout(go, line[0].gap * 1000); else go();
    }
    function sayBrowser(piece) {
      const { text } = piece, way = toneOf(piece.tone);
      sounding += 1;
      const u = new SpeechSynthesisUtterance(text);
      u.rate = way?.pace ?? 1.0; u.pitch = 1.0; if (way) u.volume = way.gain;
      freeVoice(u, deviceVoice);
      if (!started) { started = true; onStart?.(); }
      const done = () => { active -= 1; sounding -= 1; if (!cancelled) { piece.upTo = text.length; onChunk?.(text, 'end'); if (!sounding) nextLine(); } maybeFinish(); };
      u.onboundary = (e) => { if (Number(e?.charIndex) >= 0) piece.upTo = e.charIndex + (e.charLength || 0); };
      u.onstart = () => { piece.at = 0; if (!cancelled) onChunk?.(text, 'start', 0); };
      u.onend = done; u.onerror = done;
      window.speechSynthesis.speak(u);
    }
    async function worker() {
      if (working) return;
      working = true;
      while (queue.length) {
        if (cancelled) break; // stop() emptied the intent — abandon the rest
        const piece = queue.shift(), { text, tone } = piece, way = toneOf(tone);
        if (browserFallback) { pushBrowser(piece); continue; }
        try {
          let audioBuf;
          if (kv) {
            const k = kokoro();
            if (!k.downloaded() && !k.ready()) throw new Error('kokoro not downloaded');   // only ever on the person's own press (settings.js)
            const { audio, rate } = await k.say(text, kv, paceOf(settings?.speed, tone));
            if (!audio?.length) throw new Error('kokoro said nothing');
            audioBuf = ctx.createBuffer(1, audio.length, rate);
            audioBuf.copyToChannel(audio, 0);
          } else {
            const r = await fetch('/api/voice/tts', {
              method: 'POST', headers: { 'content-type': 'application/json', ...voiceKeyHeader(provider) },
              body: JSON.stringify({ text, voiceId, settings, provider, model, ...(tone ? { tone } : {}) }),
            });
            if (!r.ok) { await refused(r); throw new Error('tts ' + r.status); }
            audioBuf = await ctx.decodeAudioData(await r.arrayBuffer());
          }
          if (cancelled) break; // stopped while the chunk was in flight — don't schedule it
          if (ctx.state === 'suspended' && !paused) await ctx.resume();
          if (!analyser) { analyser = ctx.createAnalyser(); analyser.fftSize = 512; analyser.connect(ctx.destination); meterLoop(); ownWave = ctx.createAnalyser(); ownWave.fftSize = 2048; analyser.connect(ownWave); }
          const src = ctx.createBufferSource();
          src.buffer = audioBuf;
          if (way && way.gain !== 1) { const g = ctx.createGain(); g.gain.value = way.gain; src.connect(g); g.connect(analyser); } else src.connect(analyser);
          const at = Math.max(ctx.currentTime + 0.02, nextStart + (started ? piece.gap : 0));
          src.start(at);
          if (!kv) { voiceSpoke(provider); tellEnding(provider); }   // the service answered with sound: the kept refusal goes
          nextStart = at + audioBuf.duration;
          piece.at = at; piece.long = audioBuf.duration;
          if (!started) { started = true; onStart?.(); }
          active += 1;
          sources.push(src);
          if (onChunk) setTimeout(() => { if (!cancelled) onChunk(text, 'start', audioBuf.duration * 1000); }, Math.max(0, (at - ctx.currentTime) * 1000));
          src.onended = () => { active -= 1; const i = sources.indexOf(src); if (i >= 0) sources.splice(i, 1); if (!cancelled) onChunk?.(text, 'end'); maybeFinish(); };
        } catch (e) {
          // Speak any failed sentence via the browser voice so none is lost; the
          // first failure also switches the rest of the reply to the browser voice.
          if (!started) browserFallback = true;
          console.warn('[voice] tts chunk failed → browser voice', e);
          pushBrowser(piece);
        }
      }
      working = false;
      maybeFinish();
    }

    return {
      /** how: { tone, gap }, its manner and the seconds of silence before it (tone.mjs) */
      push(text, how = {}) {
        const t = (text || '').trim(); if (!t || cancelled) return;
        if (paused) { kept.push([t, how]); return; }
        const piece = { text: t, at: null, long: 0, upTo: 0, tone: how.tone || null, gap: how.gap || 0 };
        said.push(piece);
        if (browser) pushBrowser(piece); else { queue.push(piece); worker(); }
      },
      // CUTTING IN (cutin.mjs): hold() stops where it is, carry() goes on from there
      hold() {
        if (cancelled || paused) return;
        paused = true;
        try { if (sources.length) ctx.suspend(); window.speechSynthesis?.pause(); } catch { /* it speaks on */ }
        onLvl?.(0);
      },
      carry() {
        if (cancelled || !paused) return;
        paused = false;
        try { if (ctx.state === 'suspended') ctx.resume(); window.speechSynthesis?.resume(); } catch { /* ignore */ }
        for (const [t, how] of kept.splice(0)) this.push(t, how);
        maybeFinish();
      },
      /** its voice is sounding now */
      aloud: () => !paused && !cancelled && said.some((p) => p.at !== null && (p.long ? ctx.currentTime >= p.at && ctx.currentTime < p.at + p.long : p.upTo < p.text.length)),
      /** how loud it is this moment, in dB, where the page plays it itself; undefined when the browser speaks */
      loud() {
        if (!ownWave || window.speechSynthesis?.speaking) return undefined;
        ownWave.getFloatTimeDomainData(ownBuf);
        let s = 0; for (const v of ownBuf) s += v * v;
        return 20 * Math.log10(Math.max(1e-6, Math.sqrt(s / ownBuf.length)));
      },
      /** everything given to it to say, spoken yet or not: what may come back from the speakers */
      saying: () => said.map((p) => p.text).join(' '),
      /** what it has not said aloud yet, of all it was given */
      left() { return [...said.map((p) => p.text), ...kept.map(([t]) => t)].join(' ').slice(this.heard().length).trim(); },
      /** what has been heard of it, to the word where that can be known */
      heard() {
        const now = ctx.currentTime;
        return said.filter((p) => p.at !== null && p.at <= now).map((p) => {
          const n = p.long ? Math.round(p.text.length * Math.min(1, (now - p.at) / p.long)) : p.upTo || p.text.length;
          return n >= p.text.length - 1 ? p.text : p.text.slice(0, n + (/^\S*/.exec(p.text.slice(n))?.[0].length || 0));
        }).filter(Boolean).join(' ');
      },
      end() { ended = true; maybeFinish(); },
      // Cut speech off now: drop the queue, silence every scheduled/playing buffer
      // and any browser utterance, tear down the meter, and fire onEnd exactly once.
      stop() {
        if (cancelled) return;
        cancelled = true; ended = true;
        queue.length = 0; line.length = 0; clearTimeout(hush);
        for (const s of sources) { try { s.onended = null; s.stop(); } catch { /* already stopped */ } }
        sources.length = 0;
        active = 0;
        kept.length = 0;
        try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch { /* ignore */ }
        if (paused) { paused = false; try { window.speechSynthesis?.resume(); if (ctx.state === 'suspended') ctx.resume(); } catch { /* ignore */ } }   // or the next reply would wait for ever
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        if (analyser) { try { analyser.disconnect(); } catch { /* ignore */ } analyser = null; }
        onLvl?.(0);
        fireEnd();
      },
    };
  }

  // THE PLATE'S NOTE (2026-10-22). A strike on the sand plate (environments.js
  // makeStrike) rings through the voice's own context — the one path the
  // person has already heard the presence on — and only while that context
  // is running: a context never unlocked by a gesture, or never made because
  // nothing has spoken, stays silent. Never a second path, never a first
  // sound: no audio the person did not switch on. A plate's partials are not
  // harmonic, so the second rings near 2.76 times the first and dies sooner.
  function ring({ hz = 440, seconds = 1.5, gain = 0.10 } = {}) {
    if (!audioCtx || audioCtx.state !== 'running') return false;
    const ctx = audioCtx, t0 = ctx.currentTime;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t0);
    out.gain.exponentialRampToValueAtTime(gain, t0 + 0.006);
    out.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    out.connect(ctx.destination);
    for (const [k, g, life] of [[1, 1, seconds], [2.76, 0.35, seconds * 0.45], [5.4, 0.12, seconds * 0.25]]) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = Math.max(40, Math.min(8000, hz * k));
      const og = ctx.createGain();
      og.gain.setValueAtTime(g, t0);
      og.gain.exponentialRampToValueAtTime(0.0001, t0 + life);
      o.connect(og).connect(out);
      o.start(t0);
      o.stop(t0 + seconds + 0.05);
    }
    setTimeout(() => { try { out.disconnect(); } catch { /* gone already */ } }, (seconds + 0.2) * 1000);
    return true;
  }

  return {
    sttSupported,
    ttsSupported: 'speechSynthesis' in window,
    isListening: () => listening,
    startListening,
    stopListening,
    overhear,
    takeSound,
    spectrum,
    releaseMic, // free the persistent mic when a voice session fully ends
    toggle() { listening ? stopListening() : startListening(); },
    speak,
    speakAudio,
    speaker,
    ring,   // a world's sound through the voice's own path, when that is open
  };
}
