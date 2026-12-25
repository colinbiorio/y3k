// clock.js — THE WORLD'S CLOCK. One instant, read by everything that needs the time: where the Sun stands, how the
// air is lit, and (later) a journey's two ends. No page and no three in it.
//
// It is the real UTC clock, THREE THOUSAND YEARS BACK (Colin, 24 December 2026: "let's set the time of y3k as ... 3,000 years
// before 2027"): the year the calendar calls 2027 is 974 BC here (-973 as astronomers count, who have a year 0). The day of the
// year and the hour are today's; the Sun, the Moon, the planets and the stars stand where they stood then. ERA is the one place
// that says so. Two more things may move the clock, and only these:
//   · an OFFSET in milliseconds (a later creative-mode dial sets one; survival never does), and
//   · a PIN, for tests and pictures only: `?at=2026-11-21T07:10:00Z` in the page's address holds the clock at that
//     instant, so the same picture can be taken twice. A pinned clock does not run.
// `when()` is what every reader calls: milliseconds of UTC, the same number ephemeris.js takes.
export const ERA = 1095728 * 86400000;                  // 3,000 years of the Gregorian calendar, in whole days, as ms
const ISO = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?)?(Z|[+-]\d{2}:?\d{2})?$/;

// the instant an address asks for, or null: an ISO date and time. One with no zone is read as UTC, never as the
// reader's own zone: the same address must mean the same sky on every machine.
export function pinOf(search) {
  if (!search) return null;
  let at = null;
  try { at = new URLSearchParams(search).get('at'); } catch { return null; }
  if (!at) return null;
  at = at.trim().replace(' ', '+');                   // a '+' in a query arrives as a space
  if (!ISO.test(at)) return null;
  if (!/(Z|[+-]\d{2}:?\d{2})$/.test(at)) at += at.includes('T') ? 'Z' : 'T00:00:00Z';
  const ms = Date.parse(at);
  return Number.isFinite(ms) ? ms : null;
}

// Whether the true sky is asked for (`?sky=true`) is not asked here: view.js asks it in its own lines, so that a page
// without the switch reads no file of the sky's, this one included. sky.js reads the clock when it is fetched.

export function createClock({ now = () => Date.now(), search = '' } = {}) {
  let offset = 0, pin = pinOf(search);
  return {
    when: () => (pin === null ? now() + offset : pin + offset),
    get offset() { return offset; },
    get pinned() { return pin; },
    // the dial (a later stage): the clock reads `ms` now and runs on from there; back() gives the real time again
    set(ms) { if (Number.isFinite(+ms)) offset = +ms - (pin === null ? now() : pin); },
    shift(ms) { if (Number.isFinite(+ms)) offset += +ms; },
    back() { offset = 0; },
    pin(ms) { pin = ms === null || !Number.isFinite(+ms) ? null : +ms; },
  };
}

// the page's own clock: pinned if the address says so
export const clock = createClock({ now: () => Date.now() - ERA, search: typeof location === 'undefined' ? '' : location.search });
export const when = () => clock.when();
/** the year as people say it: '974 BC' */
export const yearWords = (ms) => { const y = new Date(ms).getUTCFullYear(); return y > 0 ? String(y) : `${1 - y} BC`; };
