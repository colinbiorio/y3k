// ============================================================================
// model-mark.js — WHAT IS THINKING, under the house's name.
//
// Colin, 2026-10-08: "add the model name in unimat under the 'yearthreethousand'
// logo -- individually spinnable, with a real logo of the ai provider on its
// left, also individually spinnable." The maker's own mark (ai-logos.js) and the
// model's name, each its own pour of the metal with its own spin
// (mercury-mount.js, pourModelMark). Shown while something is thinking: your own
// Claude Code once its stream is up, or a key in use. The site has no key of its
// own (2026-10-12), so with neither nothing is shown.
// ============================================================================

import { AI_LOGOS, logoSvg } from './ai-logos.js';
import { makerOf, modelName } from './models.js';

// The name as white ink on clear, cropped to the ink: what the metal pours from.
export function nameImage(text, family) {
  const px = 160;
  // heavy, so the strokes carry the metal at half the line's height
  const font = `800 ${px}px ${family || 'system-ui, sans-serif'}`;
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  g.font = font;
  const m = g.measureText(text);
  const pad = Math.round(px * 0.08);
  const up = Math.ceil(m.actualBoundingBoxAscent || px * 0.75), down = Math.ceil(m.actualBoundingBoxDescent || px * 0.2);
  c.width = Math.ceil(m.width) + pad * 2;
  c.height = up + down + pad * 2;
  g.font = font;
  g.fillStyle = '#fff';
  g.textBaseline = 'alphabetic';
  g.fillText(text, pad, pad + up);
  return c.toDataURL('image/png');
}

// THE NAME OF WHAT YOUR OWN CLAUDE CODE THINKS ON (Colin, 6 Dec 2026: "making
// sure that the model name at the top is accurate (it says fable now, but i'm
// using opus 5.5)"). The model that answered the last turn asked of this choice,
// as Claude Code said it; before an answer, the model about to be asked, with an
// alias ("opus", "fable[1m]") or "default" named as the model Claude Code said
// it stands for (`heard`: what it offered this plan); else Claude Code itself.
export function ownName({ model = null, answered = null, heard = null } = {}) {
  if (answered) return modelName(answered);
  const asked = model || 'default';
  const said = (Array.isArray(heard) ? heard : []).find((m) => m?.id === asked)?.resolved;
  if (said) return modelName(/\[1m\]$/i.test(asked) && !/\[1m\]$/i.test(said) ? `${said}[1m]` : said);
  return asked === 'default' ? 'Claude Code' : modelName(asked);
}
// What a turn says answered it: the model y3kode names (0.3.27), else the one
// its speed line names; never the ledger's word for a turn on someone's own
// sign-in ('own:claude-code', own-relay.mjs LEDGER_MODEL), which is no model.
export function answeredBy(result) {
  for (const m of [result?.model, result?.speed?.model]) if (typeof m === 'string' && m && !m.startsWith('own:')) return m;
  return null;
}

// What is thinking now, as { maker, name }, or null when nothing is.
//   own     your own Claude Code, while this page thinks for the site: { model, answered, heard } | null (ownName)
//   key     the key in use: { provider, model } | null
export function thinking({ own = null, key = null } = {}) {
  if (own) return { maker: 'claude', name: ownName(own) };
  if (key?.provider) return { maker: makerOf(key.provider, key.model), name: key.model ? modelName(key.model) : (AI_LOGOS[makerOf(key.provider, '')]?.label || '') };
  return null;
}

export function createModelMark({ el = document.getElementById('home-model'), pour = () => {} } = {}) {
  if (!el) return { set() {} };
  const logoEl = el.querySelector('.home-model-logo'), nameEl = el.querySelector('.home-model-name');
  let shown = null;
  return {
    async set(m) {
      const key = m ? `${m.maker}|${m.name}` : '';
      if (key === shown) return;
      shown = key;
      if (!m) { el.hidden = true; el.removeAttribute('aria-label'); pour(null); return; }
      const img = new Image();
      img.alt = '';
      img.src = nameImage(m.name, getComputedStyle(document.body).fontFamily);
      try { await img.decode(); } catch { /* drawn from a data URL: it decodes */ }
      if (shown !== key) return;   // a newer model arrived while this one drew
      logoEl.replaceChildren(logoSvg(m.maker) || logoSvg('claude'));
      nameEl.replaceChildren(img);
      // the line keeps its width once the metal hides the sources
      el.style.setProperty('--model-aspect', (img.naturalWidth / img.naturalHeight).toFixed(3));
      // the maker once: "Claude Opus 5.5", not "Claude Claude Opus 5.5" (heard as a button's name since 6 Dec 2026)
      const maker = AI_LOGOS[m.maker]?.label || '';
      el.setAttribute('aria-label', (maker && !m.name.startsWith(maker) ? `${maker} ${m.name}` : m.name).trim());
      el.hidden = false;
      pour({ aspect: img.naturalWidth / img.naturalHeight });
    },
  };
}
