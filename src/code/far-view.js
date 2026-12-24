// KODE, FROM ANOTHER DEVICE: how it looks (y3kode 0.3.53). Two small things, both drawn by code-view.js:
//  - the drawer at the computer: turn it on, pair a device, take one off, turn it off;
//  - the card on a device with no y3kode of its own: its person's computers, and the way in.
// What it does is in far.js (the page), y3k-code/far.mjs (the computer) and far.mjs (the site).
import { h } from './dom.js';

// What the person agrees to by turning it on (the sheet, src/consent.js; the terms say the same: legal.html#terms-far;
// and the computer asks once more in its own words: y3k-code/consent.mjs far.on).
export const FAR_NOTE = 'While this is on, y3kode on this computer holds a line open to yearthreethousand.com, and the site carries what your coder says and does '
  + 'to a device you pair with this computer, and what you say back. It is sealed between the two with a key the site never has, made when you type in the six '
  + 'digits the device shows: the site cannot read it or write to it. A paired device, signed in as you, can read your conversations here, say a line in one, answer '
  + 'its questions, stop it and pick it up again. Keys, sign-ins, installs, new folders, a line in the shell and the orb\'s hands stay at this computer. Plugged in, '
  + 'the computer is kept awake so that it can be reached. Your computer asks you once more as you turn it on. One press turns it off, and a device can be taken '
  + 'off by itself.';
// why a pairing ended, for the device that asked
export const FAR_WHY = {
  closed: 'That computer is not expecting a device. In kode there, open "From another device", press "Pair a device", then try again here.',
  offline: 'That computer is not on the line: it is asleep, switched off, or y3kode is not running there.',
  wrong: 'Another number was typed there, so nothing was paired. Try again.',
  full: 'That computer keeps five devices at most. Take one off there first.',
  bad: 'The pairing did not go through. Try again.',
  gone: 'The line dropped before it was done. Try again.',
  stopped: '',
};
const spaced = (digits) => `${String(digits).slice(0, 3)} ${String(digits).slice(3)}`;

// THE DRAWER, AT THE COMPUTER. st: the engine's far.status (or null before it has said). draft: { name, digits }, kept
// by the caller between redraws, so a number half typed is still there. on: { turnOn(name), turnOff(), pairing(open),
// pair(digits), forget(id) }. → the drawer's nodes
export function farDrawer({ st, draft, busy = false, note = '', on }) {
  const out = [];
  const say = (text) => h('div.muted.cv-small', text);
  if (!st?.on) {
    const name = h('input.cv-keyin', { type: 'text', maxLength: 40, placeholder: 'A name for this computer', 'aria-label': 'A name for this computer', value: draft.name });
    name.addEventListener('input', () => { draft.name = name.value; });
    const go = h('button.btn', { type: 'button', disabled: busy }, busy ? 'Asking on this computer…' : 'Turn it on');
    go.addEventListener('click', () => on.turnOn(name.value.trim() || 'My computer'));
    out.push(say('Reach kode on this computer from your phone, or from any other device you are signed in on: read the conversation, say a line, answer its questions, stop it. '
      + 'It is off until you turn it on, and your computer asks you before it does.'),
    h('div.cv-prov', h('div.cv-provhead', h('b', 'This computer')), name, h('div.cv-acts', go)));
  } else {
    const off = h('button.cv-link', { type: 'button' }, 'turn off');
    off.addEventListener('click', () => on.turnOff());
    out.push(h('div.cv-prov', h('div.cv-provhead', h('b', `On, as “${st.name || 'this computer'}”`), h('span.cv-grow'), off),
      say(st.online ? 'On its line to the site: a paired device can reach it now.' : 'Not connected to the site right now. It keeps trying.')));
    const devices = Array.isArray(st.devices) ? st.devices : [];
    out.push(h('div.cv-prov', h('div.cv-provhead', h('b', devices.length === 1 ? 'One device' : `${devices.length || 'No'} devices`)),
      ...devices.map((d) => {
        const x = h('button.cv-link', { type: 'button', title: `Throw away the key kept for ${d.name}` }, 'take off');
        x.addEventListener('click', () => on.forget(d.id));
        return h('div.cv-histrow', h('span', h('i.cv-live.' + (d.here ? 'ok' : 'off')), ' ', h('b', d.name), d.here ? h('span.muted.cv-small', ' · here now') : null), h('span.cv-grow'), x);
      }),
      devices.length ? null : say('None yet. A device is paired once, with you here.')));
    const p = st.pairing;
    if (!p) {
      const go = h('button.btn', { type: 'button' }, 'Pair a device');
      go.addEventListener('click', () => on.pairing(true));
      out.push(h('div.cv-prov', h('div.cv-acts', go),
        say('Then, on the device: open yearthreethousand.com signed in as you, go to kode, and choose this computer. It will show six digits to type in here.')));
    } else {
      const stop = h('button.cv-link', { type: 'button' }, 'stop');
      stop.addEventListener('click', () => on.pairing(false));
      if (!p.asking) {
        out.push(h('div.cv-prov', h('div.cv-provhead', h('b', 'Waiting for a device'), h('span.cv-grow'), stop),
          say(`On the device: open yearthreethousand.com signed in as you, go to kode, and choose “${st.name || 'this computer'}”. It will show six digits to type in here.`)));
      } else {
        const digits = h('input.cv-keyin', { type: 'text', inputMode: 'numeric', autocomplete: 'off', maxLength: 9, placeholder: '000 000', 'aria-label': 'The six digits the device shows', value: draft.digits });
        digits.addEventListener('input', () => { draft.digits = digits.value; });
        const go = h('button.btn', { type: 'button' }, 'Pair');
        const send = () => { if (digits.value.replace(/\D/g, '').length === 6) on.pair(digits.value); };
        go.addEventListener('click', send);
        digits.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } });
        out.push(h('div.cv-prov', h('div.cv-provhead', h('b', `“${p.asking.name}” is asking`), h('span.cv-grow'), stop),
          say('Type the six digits it shows. One try: a wrong number ends this pairing.'), digits, h('div.cv-acts', go),
          say('If no device in your hand is showing digits, press stop.')));
      }
    }
  }
  if (note) out.push(h('div.cv-note.warn', note));
  out.push(say('Sealed between this computer and the device: the site carries it and cannot read it. Keys, sign-ins, installs, new folders and the orb\'s hands stay here.'));
  return out;
}

// THE CARD, ON A DEVICE WITH NO y3kode OF ITS OWN. computers: [{ eid, name, online }] from the site; kept: this
// device's keys by eid; pairing: { eid, digits } | null. on: { open(eid), pair(eid), stopPair(), again() }. → the card,
// or null when the person has named no computer.
export function farCard({ computers, kept = {}, pairing = null, note = '', on }) {
  if (!Array.isArray(computers) || !computers.length) return note ? h('div.cv-card.cv-farcard', h('div.cv-note.warn', note)) : null;
  const rows = computers.map((c) => {
    const mine = !!kept[c.eid], asking = pairing?.eid === c.eid;
    const act = h('button.btn' + (mine ? '.btn-allow' : ''), { type: 'button', disabled: !!pairing && !asking }, mine ? 'Open' : asking ? 'Stop' : 'Pair this device');
    act.addEventListener('click', () => (mine ? on.open(c.eid) : asking ? on.stopPair() : on.pair(c.eid)));
    return h('div.cv-prov',
      h('div.cv-provhead', h('span', h('i.cv-live.' + (c.online ? 'ok' : 'off')), ' ', h('b', c.name)), h('span.cv-grow'), act),
      h('div.muted.cv-small', c.online ? 'On the line now.' : 'Not on the line: asleep, switched off, or y3kode is not running there.'),
      asking ? (pairing.digits
        ? h('div', h('div.cv-fardigits', { 'aria-live': 'polite', style: { fontSize: '30px', letterSpacing: '0.12em', fontVariantNumeric: 'tabular-nums', padding: '8px 0 4px' } }, spaced(pairing.digits)),
          h('div.muted.cv-small', `Type this number into kode on “${c.name}” (From another device). It is asked for once.`))
        : h('div.muted.cv-small', 'Asking that computer…')) : null);
  });
  const again = h('button.cv-link', { type: 'button' }, 'look again');
  again.addEventListener('click', () => on.again());
  return h('div.cv-card.cv-farcard',
    h('div.cv-cardhead', h('b', computers.length === 1 ? 'Your computer' : 'Your computers'), h('span.cv-grow'), again),
    h('div.muted.cv-small', 'kode is running there. From here you see it and steer it; the work stays on that computer.'),
    rows, note ? h('div.cv-note.warn', note) : null);
}

// The computer this device was on is not on the line.
export function farDown({ name, on }) {
  const leave = h('button.btn', { type: 'button' }, 'Back');
  leave.addEventListener('click', () => on.leave());
  return h('div.cv-center', h('div.cv-hero', h('h2.cv-title', `${name || 'Your computer'} is not on the line`),
    h('p.cv-sub', 'It is asleep, switched off, or y3kode is not running there. This page connects by itself when it is back.')),
  h('div.cv-card', h('div.cv-acts.ob-left', leave)));
}
