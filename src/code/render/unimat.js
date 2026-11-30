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
};

// The red the thought tab's close light wears (windows.js LIGHTS): what stops, stops in it.
export const RED = [1.00, 0.54, 0.49];

// What each piece is poured as. svg recipes pour the host's own drawing; a shape recipe is the material itself in that
// shape, the size of its host. trans 0.6 is the presence's microphone and camera's own, in the same bar.
export const POUR = {
  clip: { size: 26, thicken: 1.25, trans: 0.6, seed: 61.7 },
  mic: { size: 27, trans: 0.6, seed: 63.1 },
  send: { size: 29, thicken: 1.3, trans: 0.6, seed: 64.9 },
  stop: { size: 27, trans: 0.6, tint: RED, seed: 66.3 },
  mark: { size: 24, thicken: 1.1, trans: 0.6, seed: 67.7 },
  // the personality: a track poured in the rainbow (the material's ramp, mercury-buttons.js uRamp), the size of its host,
  // held still as the house's borders are; and a bead that wears the colour where it sits (its host's data-tint)
  rainbow: { shape: 'line', track: true, interactive: false, framePx: 6, still: true, viscosity: 1.7, seed: 79.3 },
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
  return h('span.cv-whomark.cv-g', { 'aria-hidden': 'true', dataset: { pour: 'mark' } }, art);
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
export function modePour(mode) {
  return h('span.cv-modepour', { 'aria-hidden': 'true', dataset: { pour: 'mode', mode } });
}
const MODE_SEED = { ask: 71.9, plan: 73.3, acceptEdits: 74.7, auto: 76.1 };
// a mode's pill: the material the size of its button (track), poured in its tint, pressed as a light is
export function modeRecipe(mode) {
  return { shape: 'pill', track: true, interactive: true, viscosity: 2.2, rim: 0.05, tint: MODE_TINT[mode] || [1, 1, 1], seed: MODE_SEED[mode] || 77.5 };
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
