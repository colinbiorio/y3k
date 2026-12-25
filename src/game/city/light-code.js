// light-code.js — how a light's strength is kept in one byte: 0 is none, 1 to 255 are 2^-13 to 2^3 (maps.js reads it,
// scripts/city/light.mjs writes it; no three.js here, so Node can have it too).
export const LOG = { span: 16, top: 3 };
export const unlog = (() => { const t = new Float32Array(256); for (let i = 1; i < 256; i++) t[i] = Math.pow(2, LOG.top - LOG.span * (1 - i / 255)); return t; })();
export const enlog = (x) => (x <= Math.pow(2, LOG.top - LOG.span) ? 0 : Math.max(1, Math.min(255, Math.round((1 + (Math.log2(x) - LOG.top) / LOG.span) * 255))));
