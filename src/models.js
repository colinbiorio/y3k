// ============================================================================
// models.js — WHICH MODELS EACH PROVIDER HAS, and whose mark goes with each.
//
// Colin, 2026-10-08: "there should be a dropdown in brain to select model, even
// if not on api … make sure every model from each provider is listed". The
// lists, by what is known about each:
//   Claude Code   what y3kode heard Claude Code offer this plan (models.list),
//                 else every Claude model below; plus Claude Code's own default
//   Anthropic     the key's live list (/api/brain/models), else every model below
//   OpenAI        the key's live list, else the site's catalog (OpenRouter's
//                 public list, server-side), else the long-standing models below
//   OpenRouter    the key's live list, else the site's catalog
// The marks (ai-logos.js) follow the MODEL's maker: a Claude model shows
// Claude's mark whichever door it came through.
// ============================================================================

// Every Claude model Anthropic serves to everyone, newest first in each line
// (Anthropic's model table, 2026-11-12). Mythos is by invitation only and
// retired models are gone. THIS LIST IS THE FLOOR, NOT THE MENU (Colin, 12 Nov
// 2026: "the model picker doesn't automatically update to include new models —
// it should"): the menu is this list joined with whatever Claude models the
// site's catalog knows today (claudeFromCatalog), so a model Anthropic ships
// tomorrow is on the menu without a release here.
export const CLAUDE_MODELS = [
  { id: 'claude-fable-5-2', label: 'Claude Fable 5.2' },
  { id: 'claude-fable-5-1', label: 'Claude Fable 5.1' },
  { id: 'claude-fable-5', label: 'Claude Fable 5' },
  { id: 'claude-opus-5-5', label: 'Claude Opus 5.5' },
  { id: 'claude-opus-5', label: 'Claude Opus 5' },
  { id: 'claude-opus-4-8', label: 'Claude Opus 4.8' },
  { id: 'claude-opus-4-7', label: 'Claude Opus 4.7' },
  { id: 'claude-opus-4-6', label: 'Claude Opus 4.6' },
  { id: 'claude-opus-4-5', label: 'Claude Opus 4.5' },
  { id: 'claude-opus-4-0', label: 'Claude Opus 4' },
  { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5' },
  { id: 'claude-sonnet-5', label: 'Claude Sonnet 5' },
  { id: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6' },
  { id: 'claude-sonnet-4-5', label: 'Claude Sonnet 4.5' },
  { id: 'claude-sonnet-4-0', label: 'Claude Sonnet 4' },
  { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5' },
  { id: 'claude-haiku-4-5', label: 'Claude Haiku 4.5' },
];
export const CLAUDE_CODE_DEFAULT = { id: 'default', label: 'Default', desc: 'The model Claude Code uses for your plan.' };

// OpenAI's long-standing API models, for when neither a key nor the site's
// catalog can say more. The catalog and a key both replace this.
export const OPENAI_MODELS = [
  { id: 'gpt-5', label: 'GPT-5' }, { id: 'gpt-5-mini', label: 'GPT-5 mini' }, { id: 'gpt-5-nano', label: 'GPT-5 nano' },
  { id: 'gpt-4.1', label: 'GPT-4.1' }, { id: 'gpt-4.1-mini', label: 'GPT-4.1 mini' }, { id: 'gpt-4.1-nano', label: 'GPT-4.1 nano' },
  { id: 'gpt-4o', label: 'GPT-4o' }, { id: 'gpt-4o-mini', label: 'GPT-4o mini' },
  { id: 'o3', label: 'o3' }, { id: 'o4-mini', label: 'o4-mini' },
];

// The providers a key can be for, by name: for a line that says which one did
// not answer (brain.js whyLine).
export const PROVIDER_NAMES = { anthropic: 'Anthropic', openai: 'OpenAI', openrouter: 'OpenRouter' };

// The site's catalog: OpenRouter's public model list, grouped (server.mjs
// /api/brain/catalog). Asked once per page; [] when the site could not reach it.
let catalog = null;
export function siteCatalog({ fetchFn = globalThis.fetch } = {}) {
  if (!catalog) {
    catalog = Promise.resolve().then(() => fetchFn('/api/brain/catalog', { cache: 'no-store' }))
      .then((r) => (r.ok ? r.json() : null)).then((d) => (Array.isArray(d?.models) ? d.models : []))
      .catch(() => []);
  }
  return catalog;
}
export const _resetCatalog = () => { catalog = null; };

// OpenRouter's names carry their maker ("OpenAI: GPT-5"); the menu says who
// already, in the mark beside it.
const bare = (name) => String(name || '').replace(/^[^:]{1,40}:\s*/, '');

// THE CLAUDE MODELS THE CATALOG KNOWS. OpenRouter lists Anthropic's models as
// "anthropic/claude-opus-4.5", "anthropic/claude-fable-5.2" (and the old order,
// "anthropic/claude-3.7-sonnet"); Anthropic's own ids are "claude-opus-4-5",
// "claude-fable-5-2". Each catalog entry is read for its family and version and
// given Anthropic's id; a family or version Anthropic has retired (Claude 3.x,
// 2.x, 1.x) and the invitation-only Mythos are left out, as are variants
// (":beta", ":thinking", dated snapshots). A model the floor already names
// keeps the floor's id and label.
const FAMILIES = ['fable', 'opus', 'sonnet', 'haiku'];
export function claudeFromCatalog(all) {
  const out = [];
  for (const m of all || []) {
    const id = String(m?.id || '');
    if (!id.startsWith('anthropic/claude-') || id.includes(':')) continue;
    const rest = id.slice('anthropic/claude-'.length);
    const a = /^([a-z]+)-(\d+)(?:\.(\d+))?$/.exec(rest) || null;          // family-major.minor
    const b = a ? null : /^(\d+)(?:\.(\d+))?-([a-z]+)$/.exec(rest);        // major.minor-family (the old order)
    const family = a ? a[1] : b ? b[3] : null, major = a ? +a[2] : b ? +b[1] : NaN, minor = a ? a[3] : b ? b[2] : undefined;
    if (!FAMILIES.includes(family) || !(major >= 4)) continue;
    const label = `Claude ${family[0].toUpperCase()}${family.slice(1)} ${major}${minor !== undefined ? '.' + minor : ''}`;
    const known = CLAUDE_MODELS.find((k) => k.label === label);
    out.push(known || { id: `claude-${family}-${major}${minor !== undefined ? '-' + minor : ''}`, label, family, major, minor: minor === undefined ? -1 : +minor });
  }
  return out;
}
// The floor joined with the catalog's Claude models: by family (Fable, Opus,
// Sonnet, Haiku), newest first within each, no id twice.
export function claudeMenu(all) {
  const seen = new Set(), rows = [];
  const parse = (m) => { const r = /^claude-([a-z]+)-(\d+)(?:-(\d+))?$/.exec(m.id) || []; return { family: r[1] || 'zzz', major: +r[2] || 0, minor: r[3] === undefined ? -1 : +r[3] }; };
  for (const m of [...CLAUDE_MODELS, ...claudeFromCatalog(all)]) {
    if (seen.has(m.id)) continue;
    seen.add(m.id); rows.push({ id: m.id, label: m.label, ...parse(m) });
  }
  rows.sort((x, y) => (FAMILIES.indexOf(x.family) - FAMILIES.indexOf(y.family)) || (y.major - x.major) || (y.minor - x.minor));
  return rows.map(({ id, label }) => ({ id, label }));
}

// A CLAUDE MODEL'S FAMILY AND VERSION, read from its id: "claude-fable-5-2" is
// fable 5.2, "claude-opus-5" is opus 5.0, "claude-haiku-4-5-20251001" is haiku
// 4.5; the context suffix ("[1m]") is set aside. null for anything else: an
// alias ("opus"), a gateway's own name, a family this site does not know.
// (From the parked picker of 13 Nov, claude/families-and-slider 9fb0110.)
export function claudeVersion(id) {
  const core = String(id || '').replace(/\[[^\]]*\]$/, '').toLowerCase();
  const r = /^claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?:-\d{8})?$/.exec(core);
  if (!r || !FAMILIES.includes(r[1])) return null;
  return { family: r[1], major: +r[2], minor: r[3] === undefined ? 0 : +r[3] };
}

// THE MENU BY FAMILY. Colin, 12 Nov 2026: "i kind of like how anthropic has a
// minimal dropdown menu first just 'fable', 'opus' 'sonnet' and 'haiku'
// defaulting to the latest model -- let's keep that"; and 29 Nov: "the first
// click on the model dropdown should only list the top model tiers -- a second
// click or 'more models' option lists a longer, scrollable list of all offered
// models from your provider". Every option a tool offered is placed — by the
// version in its own id; else, for a family's alias ("opus", "fable[1m]") or
// the tool's "default", by the version of the model it says it resolves to. A
// family's stops run NEWEST FIRST, one per version; a version offered both
// plain and with the long context window ("claude-opus-4-6" and
// "claude-opus-4-6[1m]") keeps both, the plain one first. An alias that does
// not say its version is the family's "latest". "default" joins the stop of
// the version it resolves to and never makes a second one. What fits no
// family (a plan-mode alias, a default that does not say what it is, a
// gateway's name) comes back in `rest`, in the order given: NOTHING A TOOL
// OFFERED IS DROPPED.
//   → { families: [{ family, label, stops: [{ id, ids, text, label, description, efforts, major, minor, wide }] }], rest }
// A stop's `id` is the name to set; `ids` are all the options that mean it.
export function claudeFamilies(options) {
  const bareId = (x) => String(x || '').replace(/\[[^\]]*\]$/, '');
  const isWide = (x) => /\[1m\]$/i.test(String(x || ''));
  const placed = new Map(FAMILIES.map((f) => [f, []])), rest = [];
  for (const o of options || []) {
    const id = String(o?.id || '');
    if (!id) continue;
    const own = claudeVersion(id), said = o.resolved ? claudeVersion(o.resolved) : null;
    const alias = FAMILIES.includes(bareId(id).toLowerCase()) ? bareId(id).toLowerCase() : null;
    if (own) placed.get(own.family).push({ o, ver: own, wide: isWide(id), dflt: false });
    else if (alias && (!said || said.family === alias)) placed.get(alias).push({ o, ver: said, wide: isWide(id), dflt: false });
    else if (id === 'default' && said) placed.get(said.family).push({ o, ver: said, wide: false, dflt: true });
    else rest.push(o);
  }
  const families = [];
  for (const family of FAMILIES) {
    const Name = family[0].toUpperCase() + family.slice(1);
    const groups = new Map();   // "5.2" | "latest" → what was offered at that version
    for (const e of placed.get(family)) {
      const key = e.ver ? `${e.ver.major}.${e.ver.minor}` : 'latest';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(e);
    }
    const stops = [];
    for (const [, es] of groups) {
      const ver = es[0].ver;
      const text = ver ? `${ver.major}${ver.minor ? '.' + ver.minor : ''}` : 'latest';
      const plain = es.filter((e) => !e.dflt && !e.wide), wide = es.filter((e) => !e.dflt && e.wide), dflt = es.filter((e) => e.dflt);
      const stop = (list, tag, isW) => ({
        id: list[0].o.id, ids: list.map((e) => e.o.id), text: text + tag,
        label: ver ? `${Name} ${text}${tag}` : `${Name}${tag} (latest)`,
        description: list.map((e) => e.o.description).find(Boolean) || '', efforts: list.map((e) => e.o.efforts).find((x) => x?.length) || [],
        major: ver ? ver.major : Infinity, minor: ver ? ver.minor : 0, wide: isW,
      });
      if (plain.length && wide.length) stops.push(stop([...plain, ...dflt], '', false), stop(wide, ' 1M', true));
      else stops.push(stop([...plain, ...wide, ...dflt], '', !plain.length && wide.length > 0));
    }
    stops.sort((x, y) => (y.major - x.major) || (y.minor - x.minor) || (x.wide - y.wide));
    if (stops.length) families.push({ family, label: Name, stops });
  }
  return { families, rest };
}

// ANY OTHER MAKER'S MODELS, BY FAMILY (29 Nov 2026: "the same for the other
// providers kode drives"). Codex, Gemini and OpenCode name models their
// makers' own ways — "gpt-5.5-codex", "o4-mini", "gemini-2.5-flash",
// "anthropic/claude-opus-5-5", "openrouter/moonshotai/kimi-k2" — so a name is
// read plainly: its first number is its version, and the name with that number
// taken out is its family ("gpt-#-codex", "o#-mini", "gemini-#-flash"). A date
// stamp, "-preview", "-latest" or "-exp" names no family of its own. A route's
// prefix ("openrouter/…") is part of the family: one model reached two ways is
// two choices. A Claude name keeps Claude's own reading (claudeVersion).
//   → { key, version: [major, minor, …], wide } or null (no number: no version to place it by)
const STAMP = /(?:[-_@](?:\d{8}|\d{4}-\d{2}-\d{2}|\d{2}-\d{4}|\d{4}-\d{2}|\d{2}-\d{2}))+$/;   // 20251001, 2025-04-14, 09-2025, 2025-09, 05-20
const NOISE = /(?:-(?:preview|latest|exp|experimental))+$/i;
export function modelVersion(id) {
  const raw = String(id || '').trim();
  if (!raw || raw === 'default') return null;
  const wide = /\[1m\]$/i.test(raw);
  const parts = raw.replace(/\[[^\]]*\]$/, '').split('/');
  const name = parts.pop(), route = parts.length ? parts.join('/') + '/' : '';
  const c = claudeVersion(name);
  if (c) return { key: `${route}claude-${c.family}-#`, version: [c.major, c.minor], wide };
  let core = name;
  for (let k = 0; k < 3; k++) core = core.replace(STAMP, '').replace(NOISE, '');
  const m = /\d+(?:\.\d+)*/.exec(core);
  if (!m) return null;
  return { key: route + core.slice(0, m.index) + '#' + core.slice(m.index + m[0].length), version: m[0].split('.').map(Number), wide };
}
const newer = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (b[i] || 0) - (a[i] || 0); if (d) return d; } return 0; };
// A family's name, from its newest model's own label with the version taken out ("GPT-5.5-Codex" → "GPT Codex",
// "Anthropic · Claude Opus 5.5" → "Anthropic · Claude Opus"); else from the family's key.
function familyLabel(key, top) {
  const v = top.version.join('.');
  const from = String(top.o.label || '');
  const at = from.indexOf(v);
  // the version out, with a "v" written before it ("DeepSeek V3.1" → "DeepSeek")
  const cut = at >= 0 ? from.slice(0, at).replace(/(^|[\s·-])[vV]$/, '$1') + ' ' + from.slice(at + v.length) : '';
  const words = (cut || key.replace(/#/g, ' ').replace(/^.*\//, '')).replace(/[-_\s]+/g, ' ').replace(/\s+·\s+/g, ' · ').replace(/\s+:/g, ':').trim()
    .replace(/(\s(preview|latest|exp|experimental))+$/i, '');   // "Gemini 3 Pro Preview" is of the Gemini Pro family
  return words.replace(/\bgpt\b/gi, 'GPT').replace(/^([a-z])(?=[a-z]{2})/, (c) => c.toUpperCase());
}
//   → the same shape as claudeFamilies: { families: [{ family, label, stops: [{ id, ids, text, label, description, efforts, version, wide }] }], rest }
// Families in the order the tool listed them; each newest first; nothing dropped.
export function modelFamilies(options) {
  const byKey = new Map(), rest = [];
  for (const o of options || []) {
    const id = String(o?.id || '');
    if (!id) continue;
    const v = modelVersion(id);
    if (!v) { rest.push(o); continue; }
    if (!byKey.has(v.key)) byKey.set(v.key, []);
    byKey.get(v.key).push({ o, version: v.version, wide: v.wide });
  }
  const families = [];
  for (const [key, es] of byKey) {
    es.sort((x, y) => newer(x.version, y.version) || (x.wide - y.wide));
    families.push({
      family: key, label: familyLabel(key, es[0]),
      stops: es.map((e) => ({ id: e.o.id, ids: [e.o.id], text: e.version.join('.') + (e.wide ? ' 1M' : ''), label: e.o.label || e.o.id,
        description: e.o.description || '', efforts: e.o.efforts || [], version: e.version, wide: e.wide })),
    });
  }
  return { families, rest };
}
// The families for a provider's menu: Claude's own reading for Claude Code, the plain one for the rest.
export const familiesFor = (provider, options) => (provider === 'claude' ? claudeFamilies(options) : modelFamilies(options));

// THE MODELS CLAUDE CODE DID NOT NAME. Claude Code says its list once, when a
// session starts (the plan's list as Anthropic's servers give it that day: on
// 12 Nov 2026 it did name "claude-fable-5-2"), and kode keeps what it heard —
// so a conversation begun before a model shipped has no row for it, and a
// plan's list leaves older models out. `every` (the site's claudeMenu) less
// what `offered` already has — by id with the context suffix taken off, and by
// the id an option says it resolves to ("opus" → "claude-opus-5-5"). Checked
// 12 Nov 2026: Claude Code passes a name it does not know on to the API all
// the same (it logs unrecognized_model and answers).
export function notOffered(offered, every) {
  const bare = (x) => String(x || '').replace(/\[[^\]]*\]$/, '');
  const has = new Set();
  for (const m of offered || []) { has.add(bare(m.id)); if (m.resolved) has.add(bare(m.resolved)); }
  return (every || []).filter((m) => !has.has(m.id));
}

// The list a provider's menu offers before (or without) a key.
export async function modelsFor(provider, { live = null, fetchFn } = {}) {
  if (provider === 'claude') {
    const heard = Array.isArray(live) && live.length ? live : null;
    const every = claudeMenu(await siteCatalog({ fetchFn }));
    if (heard) {
      // what Claude Code offered this plan first, then every other Claude model the site knows (Colin, 12 Nov 2026)
      const rest = notOffered(heard, every);
      return [...(heard.some((m) => m.id === 'default') ? heard : [CLAUDE_CODE_DEFAULT, ...heard]), ...rest];
    }
    return [CLAUDE_CODE_DEFAULT, ...every];
  }
  if (provider === 'anthropic') return claudeMenu(await siteCatalog({ fetchFn }));
  if (provider === 'openai') {
    const all = await siteCatalog({ fetchFn });
    const mine = all.filter((m) => m.id.startsWith('openai/')).map((m) => ({ id: m.id.slice(7), label: bare(m.name) || m.id.slice(7) }));
    return mine.length ? mine : OPENAI_MODELS;
  }
  if (provider === 'openrouter') {
    const all = await siteCatalog({ fetchFn });
    return all.map((m) => ({ id: m.id, label: m.name || m.id }));
  }
  return [];
}

// WHOSE MARK. By the model's maker: an OpenRouter id names it before the slash.
const MAKERS = [
  [/^(anthropic\/|claude)/, 'claude'], [/^openai\/|^(gpt|o\d|chatgpt|codex)/, 'openai'], [/^google\/|^gemini|^gemma/, 'gemini'],
  [/^x-ai\/|^grok/, 'xai'], [/^deepseek/, 'deepseek'], [/^mistralai\/|^(mistral|mixtral|codestral|ministral|magistral|devstral)/, 'mistral'],
  [/^meta-llama\/|^llama/, 'meta'], [/^qwen/, 'qwen'], [/^cohere\//, 'cohere'], [/^moonshotai\/|^kimi/, 'kimi'],
  [/^(z-ai|thudm|zhipu)\/|^glm/, 'zhipu'], [/^minimax/, 'minimax'], [/^perplexity\//, 'perplexity'], [/^nvidia\//, 'nvidia'],
  [/^microsoft\/|^phi-/, 'microsoft'], [/^amazon\/|^nova/, 'aws'],
];
export function makerOf(provider, id) {
  const m = String(id || '').toLowerCase();
  if (provider === 'claude' || provider === 'anthropic') return 'claude';
  for (const [re, key] of MAKERS) if (re.test(m)) return key;
  if (provider === 'openai') return 'openai';
  if (provider === 'openrouter') return 'openrouter';
  return 'claude';   // a provider not named above: Claude's mark, the one y3k began with
}

// A model's name for people: the menu's label when there is one, else made
// from the id ("claude-opus-5-5" → "Claude Opus 5.5", "[1m]" → " 1M").
export function modelName(id, list = []) {
  const hit = list.find((m) => m.id === id);
  if (hit?.label) return hit.label;
  const s = String(id || '');
  const wide = /\[1m\]$/i.test(s) ? ' 1M' : '';
  const core = s.replace(/\[[^\]]*\]$/, '').replace(/^[a-z-]+\//, '');
  const known = CLAUDE_MODELS.find((m) => m.id === core);
  if (known) return known.label + wide;
  const claude = /^claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?:-\d{8})?$/.exec(core);
  if (claude) return `Claude ${claude[1][0].toUpperCase()}${claude[1].slice(1)} ${claude[2]}${claude[3] ? '.' + claude[3] : ''}${wide}`;
  return core + wide;
}
