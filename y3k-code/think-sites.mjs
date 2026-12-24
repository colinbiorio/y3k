// WHAT A SITE THAT MAY ONLY THINK IS HELD TO (0.3.55; http.mjs THINK_ORIGINS, engine.mjs think).
//
// One yes connects such a site, and after it nobody is asked again: so what that yes can come to is settled here, on the
// person's own computer, and nothing the site sends can change it (a safety reading, 24 Dec 2026, had thirty of the
// dearest thoughts there are accepted in a row).
//   - THOUGHTS_PER_DAY in a day for each site, counted before the thought runs and kept in the store, so neither a
//     restart nor connecting again starts it over. The person can set another number in a terminal (`y3kode thoughts
//     <n>`); no command a page can send does.
//   - One thought at a time for all such sites together, in a slot that is not the presence's: a busy site never makes
//     the presence on y3k wait, and it waits itself while the presence has both of its own going.
//   - The five models it offers, by their short names, and one effort. What else it asks for is not run.
//   - The person's Claude plan, which is what the question said. Where y3kode was set to an API key, that key is not
//     spent for a site, and where Claude Code itself is billed another way (a key of its own, a cloud) it says no.
export const THOUGHTS_PER_DAY = 200;
export const THOUGHTS_MAX = 5000;
export const SITE_MODELS = ['', 'fable', 'opus', 'sonnet', 'haiku'];
export const SITE_EFFORT = 'medium';

// the person's own day, and one count for a site with and without its www
const dayOf = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const siteOf = (origin) => { try { return new URL(origin).hostname.replace(/^www\./, ''); } catch { return String(origin); } };

export function thoughtsPerDay(config = {}) {
  const n = config.thinkPerDay;
  return Number.isInteger(n) && n >= 0 && n <= THOUGHTS_MAX ? n : THOUGHTS_PER_DAY;
}
export function thoughtsToday(config, origin, at) {
  const c = config.thinkSites;
  return c?.day === dayOf(at) && Number.isInteger(c.n?.[siteOf(origin)]) ? c.n[siteOf(origin)] : 0;
}
// One more, if there is room: counted, and true; or false, and nothing written.
export function countThought(store, origin, at) {
  const config = store.config(), n = thoughtsToday(config, origin, at), day = dayOf(at);
  if (n >= thoughtsPerDay(config)) return false;
  store.setConfig({ thinkSites: { day, n: { ...(config.thinkSites?.day === day ? config.thinkSites.n : {}), [siteOf(origin)]: n + 1 } } });
  return true;
}

// Is Claude Code here signed in with a plan? `account` is what `claude auth status` said (adapters/claude.mjs). A key in
// this terminal's environment is left out of the run (claudeEnv), so a sign-in that only names that key is not judged by it.
export function onPlan(account, env = {}) {
  const j = account?.raw || {};
  if (j.apiProvider && j.apiProvider !== 'firstParty') return false;
  return !(/api.?key|console/i.test(String(account?.method || '')) && !env.ANTHROPIC_API_KEY);
}
// the environment of a site's thought: never one of the switches that send Claude Code to a cloud's own billing
export function planEnv(env) {
  return Object.fromEntries(Object.entries(env).filter(([k]) => !/^CLAUDE_CODE_USE_/.test(k)));
}
