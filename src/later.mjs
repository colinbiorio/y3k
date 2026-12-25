// A room whose code comes when it is first opened (24 Dec 2026). Chess, twenty questions, the frequencies and life were on
// every first visit, for the few who open them. `get` imports the module and makes the room, once; until it is there,
// closing it closes nothing, and someone who has left while it came is not given it.
export function later(get, { sorry = () => {} } = {}) {
  let room = null, coming = null, wanted = null;
  const have = () => (coming ||= Promise.resolve().then(get).then((r) => (room = r), (err) => { coming = null; throw err; }));
  return {
    open(grid) {
      wanted = grid;
      if (room) { room.open(grid); return; }
      grid.innerHTML = '';
      have().then(() => { if (wanted === grid) room.open(grid); }, () => { if (wanted === grid) sorry(); });
    },
    close() { wanted = null; room?.close(); },
    /** a line said to it. While it is still coming nothing has been asked, so nothing is taken. */
    hear: (text) => (room?.hear ? room.hear(text) : false),
    /** the room itself, for what is asked of it from elsewhere */
    get: have,
  };
}
