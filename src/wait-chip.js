// wait-chip.js — THE SMALL CARD THAT COUNTS (23 Dec 2026).
//
// A presence asked to come back in five minutes has set a wait (src/wait.mjs).
// This shows it to the person: a ring that empties, how long is left, what it
// means to do then, and a way to let it go. It makes no sound and asks for no
// attention: the time is a role="timer", which a screen reader reads when it
// is asked to, and never as it ticks.
import { clock } from './home-run.js';

// letGo: the person pressed ✕ · name: () → the presence's name · doc: the page
export function createWaitChip({ letGo, name = () => 'Your presence', doc = document }) {
  let card = null;   // made the first time there is something to count

  function make() {
    const el = (tag, cls) => { const n = doc.createElement(tag); n.className = cls; return n; };
    const box = el('div', 'wait-chip'), ring = el('span', 'wc-ring'), time = el('span', 'wc-time'), why = el('span', 'wc-why'), x = el('button', 'wc-x');
    box.setAttribute('role', 'group');
    ring.setAttribute('aria-hidden', 'true');
    time.setAttribute('role', 'timer');
    x.type = 'button'; x.textContent = '✕'; x.title = 'Let this wait go';
    x.setAttribute('aria-label', 'Let this wait go');
    x.addEventListener('click', () => letGo());
    why.addEventListener('click', () => { if ('whole' in box.dataset) delete box.dataset.whole; else box.dataset.whole = ''; });   // a long reason is cut short: a press shows the whole of it
    box.append(ring, time, why, x);
    doc.body.append(box);
    return { box, ring, time, why };
  }

  // view: src/wait.mjs's, once a second while one is under way, or null when
  // there is nothing to count. The reason is the presence's own words: it goes
  // in as text and never as markup, and the whole of it is the card's title.
  function draw(view) {
    if (!view) { if (card) { card.box.hidden = true; delete card.box.dataset.whole; } return; }
    card ||= make();
    const due = view.state === 'due';
    const back = `${name()} comes back by itself`;
    card.box.hidden = false;
    card.box.dataset.state = view.state;
    card.box.title = view.why ? `${back}: ${view.why}` : back;
    card.box.setAttribute('aria-label', back);
    card.ring.style.setProperty('--left', String(due ? 0 : Math.min(1, view.left / view.ms)));
    card.time.textContent = due ? '' : clock(Math.ceil(view.left / 1000) * 1000);
    card.why.textContent = due ? 'back as soon as it can' : view.why || `until ${name()} is back`;
  }
  return { draw };
}
