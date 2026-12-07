// LOOKING AT A PAGE (0.3.27). Colin, 6 Dec 2026: "Give Orion's orb room the same hands Orion has in kode, so that
// mid-conversation ... Orion can browse the web, open and look at pages of the y3k site itself as screenshots".
//
// What this file is: which web addresses the engine will open for a presence at all (checkLookUrl), used by every
// door that opens one — a page in the person's own browser (browser.mjs, and computer use's `open`) and a page
// looked at as a picture.
//
// THE LINES IT KEEPS.
//  - Only public pages: http or https, no name or password in the address, at most 2048 characters. Never this
//    computer or its own network: localhost and its names (*.localhost, *.local, *.internal, *.home.arpa, *.lan, a
//    name with no dot in it), and no private, loopback, link-local or metadata address written as a number (the guards
//    are a copy of fetchproxy.mjs's: the engine ships alone, apart from the site's code).
//  - Never the engine's own ports, whatever the host is called: y3kode's door listens on one of them, and a page
//    opened there could reach its approval page.

import { PORTS } from './http.mjs';

export const URL_MAX = 2048;
export const ENGINE_PORTS = PORTS;   // 47821-47830 (http.mjs): wherever the companion's door may listen

export function isPrivateV4(ip) {
  const p = String(ip).split('.').map(Number);
  if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true; // malformed → treat as unsafe
  return p[0] === 0 || p[0] === 10 || p[0] === 127
    || (p[0] === 100 && p[1] >= 64 && p[1] <= 127)       // CGNAT
    || (p[0] === 169 && p[1] === 254)                     // link-local + cloud metadata
    || (p[0] === 172 && p[1] >= 16 && p[1] <= 31)
    || (p[0] === 192 && p[1] === 168)
    || p[0] >= 224;                                       // multicast/reserved
}
export function isPrivateAddr(addr, family) {
  const a = String(addr).toLowerCase().replace(/^\[|\]$/g, '');
  if (family === 4 || /^\d+\.\d+\.\d+\.\d+$/.test(a)) return isPrivateV4(a);
  if (a === '::' || a === '::1') return true;
  if (/^f[cd]/.test(a)) return true;     // fc00::/7 unique-local
  if (/^fe[89a-f]/.test(a)) return true; // fe80::/10 link-local, and the old site-local fec0::/10
  if (/^ff/.test(a)) return true;        // ff00::/8 multicast
  // An IPv6 that embeds an IPv4 (v4-mapped, v4-compatible, NAT64) is only as safe as that inner v4.
  const embedded = embeddedV4(a);
  if (embedded) return isPrivateV4(embedded);
  return false;
}
// The IPv4 inside an IPv6 address, dotted or as a hex tail, for ::/96, ::ffff:/96 and the NAT64 prefixes 64:ff9b::/96
// and 64:ff9b:1::/48.
export function embeddedV4(a) {
  const dotted = a.match(/(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/);
  if (dotted && /^(::ffff:|::|64:ff9b:)/.test(a)) return dotted[1];
  const hexTail = a.match(/^(?:::ffff:|::|64:ff9b::|64:ff9b:1:[0-9a-f:]*:)(?:0:)?([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (hexTail) {
    const hi = parseInt(hexTail[1], 16), lo = parseInt(hexTail[2], 16);
    if (Number.isFinite(hi) && Number.isFinite(lo)) return `${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`;
  }
  return null;
}

// Names that are this computer or the network it sits on, never somewhere public.
const NEARBY = /(^|\.)(localhost|local|internal|lan|home\.arpa)$/;

// → { href, host, hostname, port } | { error } — each error a plain sentence the presence can say.
// refusePorts: more ports to refuse beside ENGINE_PORTS (the one the door really listens on, the desktop's orb door).
export function checkLookUrl(raw, { refusePorts = [] } = {}) {
  const s = typeof raw === 'string' ? raw.trim() : '';
  if (!s) return { error: 'Say which page: a web address.' };
  if (s.length > URL_MAX) return { error: `A web address of at most ${URL_MAX} characters.` };
  let u;
  try { u = new URL(s); } catch { return { error: 'That is not a web address.' }; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return { error: 'Only http and https pages are opened.' };
  if (u.username || u.password) return { error: 'An address with a name or password in it is not opened.' };
  if (u.href.length > URL_MAX) return { error: `A web address of at most ${URL_MAX} characters.` };
  const hostname = u.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  const literal = /^\d+\.\d+\.\d+\.\d+$/.test(hostname) || hostname.includes(':');
  if (literal ? isPrivateAddr(hostname) : (!hostname.includes('.') || NEARBY.test(hostname))) {
    return { error: 'Only public pages: that address is this computer or its own network.' };
  }
  const port = u.port ? Number(u.port) : (u.protocol === 'https:' ? 443 : 80);
  if (ENGINE_PORTS.includes(port) || (Array.isArray(refusePorts) && refusePorts.includes(port))) {
    return { error: 'That port is y3kode\'s own, and it is never opened.' };
  }
  return { href: u.href, host: u.host, hostname, port };
}
