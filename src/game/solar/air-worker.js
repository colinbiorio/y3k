// air-worker.js — THE AIR'S TWO TABLES, WORKED OUT OFF THE PAGE'S OWN THREAD: air.js's own functions, run in a worker while the rest of a
// place is on its way, and handed over whole (air.js giveTables). Whoever opens a true sky without them works them out there, as before.
import { transmittanceLUT, multiScatteringLUT } from './air.js';
const T = transmittanceLUT(), M = multiScatteringLUT();
postMessage({ T, M }, [T.data.buffer, M.data.buffer, M.f.buffer]);
