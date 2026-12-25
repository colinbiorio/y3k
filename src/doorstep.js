// THE DOORSTEP: the entrance's own few files, before the house (24 Dec 2026).
//
// Someone new on a phone looked at black until every module of the site had arrived, three.js included, because the card
// was lifted by main.js, which waits for all of them. The card needs the liquid (mercury-mount.js, mercury-buttons.js,
// pace.js) and one answer from the site. So those come first, and while they stand the card up the rest comes in behind.
//
// WHAT IT DOES, AND FOR WHOM. The site says nobody is signed in here, and the house is still on its way: the curtain
// goes, the wordmark pours, and the fields can be filled in. For someone signed in, for no answer, and for a shared
// hologram's link, it does nothing and main.js opens the door as it always did (its entrance, and src/door.js). Where
// the house is only a moment behind (NEAR_MS), it waits for it, so a quick page has one entrance and no hitch in the pour.
//
// A PRESS BEFORE THERE IS ANYONE TO ANSWER IT IS KEPT, NOT LOST: the door's line says so, and the press is made again
// when main.js has wired its buttons (open, below). Only the last one. What was typed stays in the fields; nothing is
// sent from here.
import { mountAppMercury } from './mercury-mount.js';

export const NEAR_MS = 300;
export const COMING_LINE = 'One moment, the rest is still on its way.';
export const LOST_LINE = 'The rest of the site did not arrive. Reload the page to try again.';
export const SLOW_MS = 700, SOON_MS = 1200;
export const CARD_MS = 2500;   // the longest the house waits for the card's picture

const $ = (id) => document.getElementById(id);

// The buttons are liquid mercury. Preferred: the SDF particle system — each
// glyph is its own body of liquid (the cursor slices into it and it heals; a
// click clumps, pops into droplets, reforms). Without WebGL2, the older
// SVG-filter look + whole-glyph transforms take over instead (main.js).
export let sdfMercury = false;
try { sdfMercury = mountAppMercury(); } catch (err) { console.warn('[mercury]', err); }
if (sdfMercury) document.body.classList.add('merc-sdf');

const loginForm = $('login-form'), loginErr = $('login-error');
export function showLoginError(msg) { if (loginErr) { loginErr.textContent = msg || ''; loginErr.hidden = !msg; } }

// Creating an account, signing in, or coming back with a recovery code (mode 'back': auth.mjs recover).
export function setAuthMode(mode) {
  if (!loginForm) return;
  loginForm.dataset.mode = mode;
  const back = mode === 'back', signin = mode === 'signin' || back;
  $('login-tag').textContent = back ? 'come back in' : 'who are you?'; // fits both — identify yourself, or become someone
  const email = $('login-email');
  email.type = signin ? 'text' : 'email';
  email.placeholder = signin ? 'email or username' : 'email';
  email.setAttribute('aria-label', email.placeholder);   // its name is what it asks for (test/field-names.test.mjs)
  email.autocomplete = signin ? 'username' : 'email';
  const pass = $('login-pass');
  pass.autocomplete = signin && !back ? 'current-password' : 'new-password';
  pass.placeholder = back ? 'new password' : 'password';
  pass.setAttribute('aria-label', pass.placeholder);
  if (back) pass.value = '';
  const code = $('login-code-field'), forgot = $('login-forgot');
  if (code) code.hidden = !back;
  if (forgot) forgot.hidden = mode !== 'signin';
  $('login-toggle').textContent = back ? 'back to sign in' : signin ? 'new here? create an account' : 'have an account? sign in';
  // the age and terms are asked only of someone making a new account
  const agree = $('login-agree');
  if (agree) agree.hidden = signin;
  showLoginError('');
}
// WHICH WAY THE CARD OPENS (2026-10-08; it was sign-in for everyone, so a
// first-timer had to find "new here? create an account" in 12px muted type).
// Someone who has never signed in on this browser meets "create an account"
// first, with the age and terms questions in view; anyone who has meets
// sign-in. The switch between them is one tap either way, so a returning
// person on a new device (or with cleared storage) is not stuck. The mark is
// written by enterApp, the one door every account comes through: a password,
// a remembered session, Google or Apple, and the terms card.
const BEEN = 'y3k.been';
export function hasBeen() { try { return localStorage.getItem(BEEN) === '1'; } catch { return false; } }
export function markBeen() { try { localStorage.setItem(BEEN, '1'); } catch { /* private mode: the card opens on create, one tap from sign in */ } }
setAuthMode(hasBeen() ? 'signin' : 'signup');
$('login-toggle')?.addEventListener('click', () =>
  setAuthMode(loginForm.dataset.mode === 'signin' ? 'signup' : 'signin'));
$('login-forgot')?.addEventListener('click', () => { setAuthMode('back'); $('login-code')?.focus({ preventScroll: true }); });

// THE CURTAIN GOES, ONCE. The wordmark pours itself into being out of a droplet, and
// the rest of the card surfaces behind it a beat later — late enough that the
// mark is legible first, early enough that it reads as one movement.
let up = false;
export function lift() {
  if (up) return; up = true;
  const curtain = $('curtain');
  document.body.classList.remove('entering');   // curtain lifts on black + the poured wordmark, nothing else yet
  const wrap = document.querySelector('.login-logo-wrap');
  if (wrap && wrap.__merc && wrap.__merc.pour
      && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    wrap.__merc.pour({ delay: 260 });                 // after the curtain is off
    setTimeout(() => document.body.classList.add('surfacing'), 900);
  } else {
    document.body.classList.add('surfacing');
  }
  setTimeout(() => { document.body.classList.add('entered'); if (curtain) curtain.remove(); }, 2400);
}

// --- while the house is on its way ---------------------------------------------
let house = false, early = false, held = null;
const card = $('login');
const wired = (t) => t?.closest?.('button')?.id === 'login-toggle';   // (it works from here)
const hold = (e) => {
  const b = e.type === 'submit' ? loginForm : e.target?.closest?.('button');
  if (!b || wired(e.target) || (e.type === 'click' && b.type === 'submit')) return;   // (a submit button's press comes as the form's own)
  e.preventDefault(); e.stopImmediatePropagation();
  held = b; if ($('login-wait')) $('login-wait').textContent = COMING_LINE;
};
card?.addEventListener('click', hold, true); card?.addEventListener('submit', hold, true);

/** main.js has begun: from now on the door is its own to open. → was the card already up? */
export function arrived() { house = true; return early; }
/** …and its buttons answer: a press kept is made now */
export function open() {
  card?.removeEventListener('click', hold, true); card?.removeEventListener('submit', hold, true);
  if (!held) return;
  const b = held; held = null; if ($('login-wait')) $('login-wait').textContent = '';
  if (b === loginForm) loginForm.requestSubmit(); else b.click();
}

// THE HOUSE IS CALLED FOR ONCE THE CARD HAS ITS FILES. Asked for together, 129 files share the line and the card's four
// come in with the last of them (delivery.mjs, injectPreloads). The styles are here already: a module waits for them.
// The feel engine (motion.dev, pinned) is a plain script, and the card does not use it: it comes in beside the house's
// own files, and is there before the first of them runs. If it never comes, src/motion.js goes without.
const feel = () => new Promise((res) => {
  const s = document.createElement('script'); s.src = 'src/vendor/motion-13.1.1.js'; s.onload = s.onerror = res; document.head.append(s);
});
async function callHouse() {
  const mark = document.querySelector('#login .login-logo');
  await Promise.race([mark?.decode?.().catch(() => {}), new Promise((res) => setTimeout(res, CARD_MS))]);
  for (const l of document.querySelectorAll('link[rel="y3k-later"]')) l.rel = 'modulepreload';
  await feel();
  // On a second visit the house is here at once, and building it holds a slow phone for a second or more: there the card is
  // up first. Whoever is signed in waits only for the answer that they are, and nobody longer than SOON_MS.
  if (performance.now() > SLOW_MS) await Promise.race([answered.then(() => early && new Promise((res) => requestAnimationFrame(() => setTimeout(res)))), new Promise((res) => setTimeout(res, SOON_MS))]);
  try { await import('./main.js'); } catch (err) { console.error('[house]', err); if (!house) { held = null; if ($('login-wait')) $('login-wait').textContent = LOST_LINE; } }
}
const answered = (async () => {
  if (/^\?h=/.test(location.search)) return;   // a shared hologram opens the guest's door itself (main.js)
  let nobody = false;
  try { const r = await fetch('/api/auth/me', { cache: 'no-store' }); nobody = r.status === 200 && (await r.json())?.user === null; } catch { /* no answer: door.js knows what to do with that */ }
  if (!nobody || house) return;
  await new Promise((res) => setTimeout(res, NEAR_MS));
  if (house) return;
  early = true; document.body.classList.add('early'); lift();
})();
callHouse();
