// THE ROWS OF A STAND-IN'S LOG, WHOLE ONES ONLY. A test asks for them again and again while another process is still
// writing, and a line can be read half written: "Expected ',' or '}'", on a busy machine, in a test that was fine
// (25 Dec 2026: code-hands-engine, three times in one night). A row counts once its line has ended.
import { readFileSync, existsSync } from 'node:fs';
export const wholeRows = (text) => text.slice(0, text.lastIndexOf('\n') + 1).split('\n').filter(Boolean).map((l) => JSON.parse(l));
export const rowsOf = (file) => (existsSync(file) ? wholeRows(readFileSync(file, 'utf8')) : []);
