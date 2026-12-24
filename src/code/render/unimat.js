// kode IN UNIMAT (Colin, 29 Nov 2026: "the y3k kode chat bar still has some non-unimat features -- the model logo, the
// file clip, the mic button, and the send button are all traditional buttons, but the minimalism of y3k relies on that
// uniformity, so let's give them all a unimat upgrade. similarly, the top info window of kode has non-unimat features
// like the ask/plan/accept/auto slider -- i like the colors, but lets make the buttons unimat, the same style as the
// red/yellow/green exit/minimize/expand buttons when you open a thought tab ... same for the purple personality slider
// -- except for that one, let's make it a gradient instead, so purple can stay on the orion end, and off can be red").
//
// What is poured here, and how. Each piece is a host element marked data-pour="<recipe>", holding the drawing the pour
// is made from; code-view.js pourIn hands each to the house's own mount (window.Y3K.liquid.pour, mercury-mount.js: the
// mount every glyph on the rails, in the chat bar and in the world's bar is poured by). Until the pour lands, and
// wherever there is no WebGL2, the drawing itself stands in. No page and no WebGL here: the suite reads it.

import { s, h } from '../dom.js';
import { AI_LOGOS } from '../../ai-logos.js';

// THE DRAWINGS, on a 24-unit square: strokes 2.2 wide with round ends, as the world's glyphs are drawn
// (src/game/glyphs.js), so that at the chat bar's size the pour has body enough to shine. The microphone is the
// presence's own (index.html #chat-voice), so one bar has one microphone.
const DRAW = {
  clip: { d: 'M20.5 11.5l-8.4 8.4a5.2 5.2 0 0 1-7.4-7.4l8.6-8.6a3.4 3.4 0 0 1 4.8 4.8l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4l7.9-7.9' },
  mic: { d: 'M12 14a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2Z', fill: true },
  send: { d: 'M12 19.5V5.2M5.6 11.4 12 5l6.4 6.4' },
  stop: { d: 'M8.7 6.6h6.6a2.1 2.1 0 0 1 2.1 2.1v6.6a2.1 2.1 0 0 1-2.1 2.1H8.7a2.1 2.1 0 0 1-2.1-2.1V8.7a2.1 2.1 0 0 1 2.1-2.1z', fill: true },
  // follow up (slice 5): what is said while the coder works goes after its turn, an arrow that waits its turn and goes on
  follow: { d: 'M5.5 5.2v6.4a4.4 4.4 0 0 0 4.4 4.4h8.6M14.7 12.1l3.9 3.9-3.9 3.9' },
  // the toolbar's switches and drawers (Orion, 30 Nov 2026: "the top box's row of round icon buttons ... are still
  // traditional round beads"), drawn as the room's own icons are (code/dom.js), in the glyphs' weight
  flame: { d: 'M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 0 2 1 3 2 3.5C11.5 9 11 6 12 3z' },
  loop: { d: 'M4 12a8 8 0 0 1 13.7-5.7L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.7L4 15.5M4 20v-4.5h4.5' },
  plan: { d: 'M3.6 5.8l1.9 1.9 3.3-3.8M12.6 6h7.8M3.6 12.4l1.9 1.9 3.3-3.8M12.6 12.6h7.8M5.8 19.2h.02M12.6 19.2h7.8' },
  agents: { d: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 19c0-3.3 2.7-5 6-5s6 1.7 6 5M16 5.5a3 3 0 0 1 0 5.6M18 14.4c1.8.6 3 2 3 4.6' },
  plug: { d: 'M9 3v5M15 3v5M6.5 8h11v3a5.5 5.5 0 0 1-11 0zM12 16.5V21' },
  activity: { d: 'M3 12h4l3-7 4 14 3-7h4' },
  // kode from another device (y3kode 0.3.53): a phone, and the line it reaches by
  far: { d: 'M9 6.5h7a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5H9A1.5 1.5 0 0 1 7.5 20V8A1.5 1.5 0 0 1 9 6.5zM11.2 18.6h2.6M3.5 6.5a7 7 0 0 1 4.2-4M3.5 10.2a3.6 3.6 0 0 1 1-2.4' },
  key: { d: 'M7.5 10a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM10.7 11.3 20 2M16.5 5.5l2.5 2.5M14 8l2 2' },
  // RAPID and ULTRACODE (slice 4, 1 Dec 2026): Claude Code's own mark for fast mode is ↯, drawn here as a bolt; ultracode
  // is one task fanned out to many agents at once, drawn as one point branching to three (a cross of four read as close)
  bolt: { d: 'M13.2 2.8 5.6 13.1h5.6l-1.3 8.1 7.6-10.3h-5.6z' },
  ultra: { d: 'M5 9.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4zM7.2 12c4.2 0 4.6-7 9.4-7M7.2 12h9.4M7.2 12c4.2 0 4.6 7 9.4 7M18.6 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM18.6 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM18.6 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4z' },
};

// The red the thought tab's close light wears (windows.js LIGHTS): what stops, stops in it.
export const RED = [1.00, 0.54, 0.49];
// THE COLOURS THE ROOM'S MARKS ALREADY HAD, kept as tints (Orion, 30 Nov 2026: tint the maker's mark "in the maker's own
// colour, the way the thought tab's lights are tinted unimat"; "with their colours kept where they have one"):
// Claude's terracotta (#d97757, its spark's colour in render/maker.js), Gemini's star along its own blue, violet and
// rose (the material's ramp), the presence's pink (the tell-it dot, .or-dot), burn's ember while it burns, and keep
// going's green while it goes on. OpenAI's mark and OpenCode's block are drawn in no colour of their own: silver.
export const TERRACOTTA = [0.96, 0.52, 0.38];
export const GEMINI = [[0.45, 0.68, 0.94], [0.67, 0.52, 0.85], [0.92, 0.52, 0.57]];
export const PINK = [1.00, 0.66, 0.84];
export const EMBER = [1.00, 0.70, 0.40];
export const GREEN = [0.53, 0.92, 0.61];
// rapid's charge while it is on (an electric sky, the bolt's own), and ultracode's violet (Orion's end of the
// personality's rainbow: many minds at once); rapid cooling down wears a steel grey
export const ELECTRIC = [0.56, 0.86, 1.00];
export const VIOLET = [0.74, 0.60, 1.00];
export const STEEL = [0.62, 0.67, 0.76];

// What each piece is poured as. svg recipes pour the host's own drawing; a shape recipe is the material itself in that
// shape, the size of its host. trans 0.6 is the presence's microphone and camera's own, in the same bar.
export const POUR = {
  clip: { size: 28, trans: 0.6, seed: 61.7 },
  mic: { size: 27, trans: 0.6, seed: 63.1 },
  send: { size: 29, thicken: 1.3, trans: 0.6, seed: 64.9 },
  stop: { size: 27, trans: 0.6, tint: RED, seed: 66.3 },
  follow: { size: 27, trans: 0.6, seed: 65.6 },
  mark: { size: 24, thicken: 1.1, trans: 0.6, seed: 67.7 },
  // the toolbar's glyphs, a size down from the chat bar's; the tell-it dot is a bead of the presence's pink
  flame: { size: 24, trans: 0.6, seed: 83.3 },
  loop: { size: 24, trans: 0.6, seed: 84.7 },
  plan: { size: 24, trans: 0.6, seed: 86.3 },
  agents: { size: 24, trans: 0.6, seed: 86.1 },
  plug: { size: 24, trans: 0.6, seed: 87.5 },
  activity: { size: 24, trans: 0.6, seed: 88.9 },
  far: { size: 24, trans: 0.6, seed: 89.6 },
  key: { size: 24, trans: 0.6, seed: 90.3 },
  bolt: { size: 24, trans: 0.6, seed: 92.9 },
  ultra: { size: 24, trans: 0.6, seed: 94.3 },
  tell: { shape: 'disc', size: 20, tint: PINK, trans: 0, envFloor: 0.45, seed: 91.7 },
  // the personality: a track poured in the rainbow (the material's ramp, mercury-buttons.js uRamp), the size of its host,
  // held still as the house's borders are; and a bead that wears the colour where it sits (its host's data-tint)
  rainbow: { shape: 'line', track: true, interactive: false, framePx: 7, still: true, viscosity: 1.7, envFloor: 0.62, seed: 79.3 },
  bead: { shape: 'disc', size: 22, interactive: false, viscosity: 1.6, seed: 81.1 },
};

// A glyph's host: the drawing, ready to pour.
export function glyph(name) {
  const g = DRAW[name];
  const art = s('svg', { viewBox: '0 0 24 24', width: 22, height: 22, 'aria-hidden': 'true', focusable: 'false' },
    s('path', g.fill ? { d: g.d, fill: 'currentColor' } : { d: g.d, fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  return h('span.cv-g.g-' + name, { 'aria-hidden': 'true', dataset: { pour: name } }, art);
}

// THE MODEL'S MAKER, poured as its own published mark (ai-logos.js: the marks the house already pours under its name,
// model-mark.js), so the chat bar names who is answering the way the house does. OpenCode, which runs other makers'
// models, has no mark of its own there: its block (render/maker.js) is poured instead.
const LOGO = { anthropic: 'claude', openai: 'openai', google: 'gemini' };
export function markGlyph(maker) {
  const logo = AI_LOGOS[LOGO[maker]];
  const art = logo
    ? s('svg.mk-svg.mk-' + maker, { viewBox: '0 0 24 24', width: 22, height: 22, 'aria-hidden': 'true', focusable: 'false', 'fill-rule': 'evenodd' },
      ...logo.d.map((d) => s('path', { d, fill: 'currentColor' })))
    : s('svg.mk-svg.mk-' + maker, { viewBox: '0 0 24 24', width: 22, height: 22, 'aria-hidden': 'true', focusable: 'false' },
      s('rect', { x: 3.5, y: 3.5, width: 17, height: 17, rx: 4, fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2 }),
      s('rect', { x: 8.5, y: 8, width: 7, height: 8, rx: 1.2, fill: 'currentColor' }));
  return h('span.cv-whomark.cv-g', { 'aria-hidden': 'true', dataset: { pour: 'mark', maker } }, art);
}
// the maker's colour on its mark: a tint, or Gemini's own gradient along it
// (opaque, on the bright floor the personality's bead stands on, so the colour reads rather than darkens)
const MARK_COLOUR = { anthropic: { tint: TERRACOTTA, trans: 0, envFloor: 0.45 }, google: { ramp: GEMINI, trans: 0, envFloor: 0.45 } };

// The tell-it dot's host: the presence's pink dot stands in until the bead pours.
export function tellGlyph(dot) {
  return h('span.cv-g.g-tell', { 'aria-hidden': 'true', dataset: { pour: 'tell' } }, dot);
}

// WHAT A HOST IS POURED AS (code-view.js pourIn): its recipe, its own colour where it has one now (data-tint: the
// personality's bead, a switch that is on), and for a drawing, the drawing.
export function recipeFor(g) {
  const kind = g?.dataset?.pour;
  let cfg = kind === 'mode' ? modeRecipe(g.dataset.mode) : POUR[kind] ? { ...POUR[kind] } : null;
  if (!cfg) return null;
  if (kind === 'mark') Object.assign(cfg, MARK_COLOUR[g.dataset.maker] || {});
  if (g.dataset.tint) cfg.tint = g.dataset.tint.split(',').map(Number);
  if (!cfg.shape) { cfg.svgEl = g.querySelector('svg'); if (!cfg.svgEl) return null; }
  return cfg;
}

// THE MODES, each a pill of the material in its colour: the colours the toolbar always gave them (styles.css
// .cv-mode.on.m-*), each as a tint, the way the thought tab's lights are a tint (windows.js LIGHTS) rather than paint.
// Ask is the material as it stands; auto is the amber of the minimize light.
export const MODE_TINT = {
  ask: [1, 1, 1],
  plan: [0.56, 0.72, 1.00],
  acceptEdits: [0.79, 0.64, 1.00],
  auto: [1.00, 0.81, 0.44],
  // (a mode the room may meet one day, with no colour of its own: the material untinted)
};
// a mode's light: a disc of the material in its tint, before its word, as the thought tab's three lights are discs
export function modePour(mode) {
  return h('span.cv-modelight', { 'aria-hidden': 'true', dataset: { pour: 'mode', mode } });
}
const MODE_SEED = { ask: 71.9, plan: 73.3, acceptEdits: 74.7, auto: 76.1 };
// a mode's light: the thought tab's own recipe (windows.js pourLights: a disc, interactive, rim 0.05), a size up, opaque
// and on the bright floor the personality's bead stands on, so its colour reads at once (a pill the width of the word
// was tried first: mostly body, it went muddy; the disc on the dark floor came out a dark bead)
export function modeRecipe(mode) {
  return { shape: 'disc', size: 20, interactive: true, rim: 0.05, trans: 0, envFloor: 0.45, tint: MODE_TINT[mode] || [1, 1, 1], seed: MODE_SEED[mode] || 77.5 };
}

// THE PERSONALITY, from Off to Orion, along the rainbow (Colin: "purple can stay on the orion end, and off can be red --
// follow the rainbow, adding more stops if you wish"): red, orange, yellow, green, blue, indigo, and Orion's violet. Each
// is pulled toward white as the lights' are, so the track reads as tinted material, not paint.
export const RAINBOW = [
  [1.00, 0.47, 0.44],   // red: off
  [1.00, 0.66, 0.38],   // orange
  [1.00, 0.87, 0.42],   // yellow
  [0.53, 0.92, 0.61],   // green: the full-screen light's
  [0.50, 0.71, 1.00],   // blue
  [0.56, 0.54, 1.00],   // indigo
  [0.78, 0.58, 1.00],   // Orion's violet
];
// the colour at t (0 at off, 1 at Orion): the stops spread evenly, mixed between
export function rainbowAt(t) {
  const x = Math.min(1, Math.max(0, Number(t) || 0)) * (RAINBOW.length - 1);
  const i = Math.min(RAINBOW.length - 2, Math.floor(x)), f = x - i;
  return RAINBOW[i].map((c, k) => +(c + (RAINBOW[i + 1][k] - c) * f).toFixed(3));
}
// the same colours as CSS, for the track and bead drawn where nothing pours
export const rgb = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(', ')})`;
POUR.rainbow.ramp = RAINBOW;
export const RAINBOW_CSS = `linear-gradient(90deg, ${RAINBOW.map((c, i) => `${rgb(c)} ${Math.round((i / (RAINBOW.length - 1)) * 100)}%`).join(', ')})`;
