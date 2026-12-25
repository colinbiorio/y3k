// A room whose code comes when it is first opened (24 Dec 2026). Chess, twenty questions, the frequencies and life were on
// every first visit, for the few who open them. `get` imports the module and makes the room, once; until it is there,
// closing it closes nothing, and someone who has left while it came is not given it. If it does not come, the page says so
// and asks again (not-here.mjs).
import { notHere } from './not-here.mjs';
export function later(get, { sorry = notHere } = {}) {
  let room = null, coming = null, wanted = null, times = 0;
  const have = () => (coming ||= Promise.resolve().then(get).then((r) => (room = r), (err) => { coming = null; throw err; }));
  function open(grid) {
    wanted = grid;
    if (room) { room.open(grid); return; }
    grid.innerHTML = '';
    have().then(() => { if (wanted === grid) room.open(grid); }, () => { times += 1; if (wanted === grid) sorry(grid, () => { if (wanted === grid) open(grid); }, { times }); });
  }
  return {
    open,
    close() { wanted = null; room?.close(); },
    /** a line said to it. While it is still coming nothing has been asked, so nothing is taken. */
    hear: (text) => (room?.hear ? room.hear(text) : false),
    /** the room itself, for what is asked of it from elsewhere */
    get: have,
  };
}
