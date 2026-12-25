// events-worker.js: looks ahead in the sky of one place (events.mjs) away from the page's own thread, so nothing drawn waits for it.
import { ahead } from './events.mjs';
self.onmessage = ({ data: { key, body, lat, lon, ms } }) => { try { self.postMessage({ key, list: ahead(body, lat, lon, ms) }); } catch (e) { self.postMessage({ key, list: [], failed: String(e?.message || e) }); } };
