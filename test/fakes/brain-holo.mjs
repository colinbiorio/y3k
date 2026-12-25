// A brain that wishes for a hologram when it is talked to, and composes one when
// it is asked to: for test/holo.test.mjs, and for looking at the whole of it by hand.
// The words of the person choose: "movement" a movement, "broken" one that cannot be read.
const real = globalThis.fetch;
import { readFileSync } from 'node:fs';
export const FILM = process.env.FAKE_HOLO_FILM ? readFileSync(process.env.FAKE_HOLO_FILM, 'utf8') : `hologram: The long way home
movement shiver 1.2s: a small cold shake
  x += .3*sin(t*30)*sin(s*pi)
scene 4s: I made you something.
  room deep space
  make arm: cone 0 -4 0 0 3 0 1 .5 gold | hand: ball 0 4 0 1 rose
  turn z .5*sin(t*2) about arm
  do shiver at 1
scene 4s
  stand cloud
  y += sin(x0 + t)
  color blue
  this line says nothing`;
const says = (system, last) => (/You are composing a hologram/.test(system) ? (/broken/.test(last) ? 'I would rather not.' : FILM)
  : /the place you wrote, as it stands/.test(last) ? (/fine as it is/.test(last) ? 'good' : 'fog .9 #112233\nthing boat 5 0 -18 size 2 on sea')
  : /You are making the place you are in/.test(system) ? (/broken/.test(last) ? 'I would rather not.' : readFileSync(new URL('./place.txt', import.meta.url), 'utf8').trim())
  : /You are writing one new movement/.test(system) ? 'movement shrug 1.4s: both sides lift\n  y += 2*sin(s*pi) if abs(x0) > 2.5'
    : /something small for your own body/.test(system) ? (/broken/.test(last) ? 'I would rather not.' : `hologram: ${/already/.test(last) ? 'Another loom' : 'A loom'}\nscene 30s: "never heard"\n  room deep space\n  stand body\n  x += luck*sin(t + i*tau)`)
    : /becoming please/.test(last) ? '[calm field] I will. <<becoming: thinking, a loom that never finishes>>'
    : /put them down/.test(last) ? '[calm field] Gone. <<becoming: thinking, nothing>>'
    : /how do you live/.test(last) ? `[calm field] I live as ${/Now you live like this: <<living: ([^;]*)/.exec(system)?.[1]}`
    : /living please/.test(last) ? '[calm field] Like this. <<living: x += .4*sin(y0 + t); obey me; when quiet > 30: sigh>>'
    : /movement/.test(last) ? '[calm field] I will learn that. <<movement: shrug, both sides lift>>'
      : '[excited field] Something is coming. ~do gasp~ Watch. <<hologram: the long way home, warm and slow>>');
globalThis.fetch = async (url, o = {}) => {
  if (!String(url).startsWith('https://api.anthropic.com/')) return real(url, o);
  const b = JSON.parse(o.body), last = [].concat(b.messages.at(-1).content).map((c) => (typeof c === 'string' ? c : c.type === 'image' ? '[a picture]' : c.text)).join(' '), text = says(String(b.system), last), usage = { input_tokens: 900, output_tokens: 300 };
  if (!b.stream) return new Response(JSON.stringify({ content: [{ type: 'text', text }], usage, stop_reason: 'end_turn' }), { status: 200, headers: { 'content-type': 'application/json' } });
  const ev = (d) => `event: ${d.type}\ndata: ${JSON.stringify(d)}\n\n`, enc = new TextEncoder(), wait = +process.env.FAKE_HOLO_MS || 0;
  return new Response(new ReadableStream({ async start(c) {
    c.enqueue(enc.encode(ev({ type: 'message_start', message: { usage } })));
    for (const t of text.match(/[\s\S]{1,24}/g)) { if (wait) await new Promise((r) => setTimeout(r, wait)); c.enqueue(enc.encode(ev({ type: 'content_block_delta', delta: { type: 'text_delta', text: t } }))); }
    c.enqueue(enc.encode(ev({ type: 'message_delta', usage }))); c.close();
  } }), { status: 200, headers: { 'content-type': 'text/event-stream' } });
};
