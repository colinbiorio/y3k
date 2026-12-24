// THE FIRST MINUTE, WITH NO MIND IN IT (24 Dec 2026). Someone new met an orb that could not answer and a card about an
// account elsewhere. The body needs no mind to be shown: it becomes what they say (wardrobe.mjs), it can be named
// (naming.mjs), and it can play a film. Three steps on one card, then the card that offers a mind.
//
// NOTHING HERE MAY PASS FOR A MIND. The lines speak about the presence and never as it (no "I", no "me"), the first says
// it has no mind and cannot talk, and the film says it was written ahead. Nothing is sent anywhere and nothing is spent.
//
// Pure: the card, the body, the player and the clock come in (main.js), and test/first.test.mjs runs it on made-up ones.
import { nameSpoken } from './naming.mjs';
import { checkPresenceName } from './presence-name.mjs';

export const LINES = Object.freeze({
  thing: "Your presence has a body, and no mind yet, so it can't talk. Say a thing, and it becomes it.",
  guest: "There is a body here, and no mind yet, so it can't talk. Say a thing, or your name, and it becomes it.",
  name: 'It can have a name already. Type one.',
  film: 'This was written ahead of time, to show what the body can do. With a mind, it makes its own.',
});
export const THINGS_FIRST = 2;                 // how many things it becomes before the next step is offered
export const LOOK_MS = 4500, NAMED_MS = 7500;  // long enough to see the thing, and the name written in its points

export const FIRST_FILM = Object.freeze({ id: 'first', by: 'written ahead', title: 'What it can be', once: true, text: `hologram: What it can be

scene 8s:
  sound sea quiet
  sound pad D3 A3 E4 | B2 F#3 D4 soft
  sound pluck A4 - - D5 - E5 - - every .5 quiet from 2
  make sea: math "x=20*u/tau-10, z=12*v/tau-7, y=-3.4, hue=.55+.04*sin(u*3)" | hull: ball 0 -2.7 0 2.7 .75 1 #a8703c | mast: cone 0 -2.6 0 0 3.6 0 .1 .1 #d9b98a | sail: cone 1.2 -1.5 0 .1 3.4 0 1.4 .05 white | moon: ball 5 6 -4 1.1 gold
  room deep space
  arrive 2.2s
  y += .55*sin(x0*.7 - t*1.5)*cos(z0*.5 + t*.7) if part == sea
  glow = .8 + .5*sin(x0*.7 - t*1.5) if part == sea
  turn z .1*sin(t*1.3) about 0 -4 0 if part == hull
  y += .3*sin(t*1.3 + 1) if part == hull
  turn z .1*sin(t*1.3) about 0 -4 0 if part == mast
  y += .3*sin(t*1.3 + 1) if part == mast
  turn z .1*sin(t*1.3) about 0 -4 0 if part == sail
  y += .3*sin(t*1.3 + 1) if part == sail
  glow = 1.6 if part == moon
  glow = 1.2 if part == sail

scene 8s:
  sound wind quiet
  sound strings G3 B3 D4 | A3 C#4 E4 soft
  sound flute B4 | D5 | E5 | C#5 quiet
  make body: ball 0 0 0 .75 .7 2 #8fb4ff | head: ball 0 .3 2.3 .6 white | tail: cone 0 0 -1.4 0 .1 -4 .3 1 #6f8fe0 | right: cone .3 .2 0 6.4 .5 -1.2 1.3 .12 #b9ccff | left: cone -.3 .2 0 -6.4 .5 -1.2 1.3 .12 #b9ccff
  arrive 1.8s
  a = .1 + .65*sin(t*3.4)
  turn z a about .4 .2 0 if part == right
  turn z -a about -.4 .2 0 if part == left
  turn x .55 about 0 0 0
  turn y .9*sin(t*.5) about 0 0 0
  turn z .25*sin(t*.5) about 0 0 0
  y += .5*sin(t*3.4 + 2.6) + 2*s - 1
  x += 1.2*sin(t*.5)
  glow = 1.1

scene 8s:
  sound choir D3 A3 D4 F#4 soft swell
  sound bell D5 F#5 A5 - E6 - D6 - every .6 soft from 1
  stand cloud
  e = smooth(0, .5, s)
  rad = (.6 + 8*pow(i, .6))*e
  a = floor(q*3)*tau/3 + rad*.55 - t*.35 + .5*(r - .5)
  x = rad*cos(a)
  z = rad*sin(a)
  y = (w - .5)*1.6*(1 - i*.7)
  turn x .95 about 0 0 0
  turn z .3 about 0 0 0
  hue = .1 + .55*i
  sat = .75*smooth(0, .25, i)
  glow = 1.7 - i
  size = (.7 + .6*r)*(1 + beat*step(.7, w))` });

// a line typed when a name is asked for: "your name is Nova", or the name alone. Not a thing for it to become.
export function nameFrom(text) {
  const said = nameSpoken(text); if (said) return said;
  const t = String(text || '').trim();
  if (!t || /[?/]/.test(t) || t.split(/\s+/).length > 3 || /^(?:an?|the|some|no|not|skip|later|hi|hey|hello)\b/i.test(t)) return null;
  const c = checkPresenceName(t); return c.error || c.reset ? null : c.name;
}

// card: { show(line, button, step), hide() } · thing(): the body becomes the next one · name(n) -> true when kept
// film(FIRST_FILM) -> true once it plays · mind(): is there one by now · can: { name(), film() } · over(): the card for a mind
export function createFirst({ card, thing, name, film, mind, can, over, offer, later = setTimeout, drop = clearTimeout }) {
  let step = null, things = 0, timer = 0;
  const wait = (ms, go) => { drop(timer); timer = later(go, ms); };
  function stop() { drop(timer); if (!step) return; step = null; card.hide(); }
  function end() { if (!step) return; stop(); if (!mind()) over(); }
  function to(next) {
    drop(timer);
    if (mind()) { stop(); return; }              // one came meanwhile: it speaks for itself
    if (next === 'name' && !can.name()) next = 'film';
    if (next === 'film' && !can.film()) { end(); return; }
    step = next; card.show(LINES[next], next === 'film' ? 'play it' : null, next);
  }
  return {
    get on() { return step !== null; }, get step() { return step; },
    begin({ guest = false } = {}) { if (step || mind()) return false; things = 0; step = 'thing'; card.show(guest ? LINES.guest : LINES.thing, offer(), 'thing'); return true; },
    /** the card's own button */
    press() { if (step === 'thing') { thing(); if (step === 'thing') card.show(null, offer(), 'thing'); } else if (step === 'film') { step = 'showing'; card.hide(); Promise.resolve(film(FIRST_FILM)).then((ok) => { if (!ok && step === 'showing') end(); }, () => end()); } },
    /** the body has become something they said */
    became() { if (step !== 'thing') return; things += 1; if (things >= THINGS_FIRST) wait(LOOK_MS, () => { if (step === 'thing') to('name'); }); },
    /** a line typed; true when it was the name asked for */
    typed(text) {
      if (step !== 'name') return false;
      const n = nameFrom(text); if (!n) return false;
      Promise.resolve(name(n)).then((ok) => { if (ok && step === 'name') { card.hide(); wait(NAMED_MS, () => { if (step === 'name') to('film'); }); } }, () => {});
      return true;
    },
    filmOver() { if (step === 'showing') end(); },
    skip: end, stop,
  };
}
