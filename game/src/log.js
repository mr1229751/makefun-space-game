// log.js — the captain's log: every jump, find and mishap, in order.
//
// The log is a first-class part of the game: it stays on screen beside the
// map, it is where discoveries land, and the end screen reads its best
// entries back as the story of the voyage.

export function createLog() {
  return { entries: [] };
}

// Append an entry. `kind` is one of: jump, find, beacon, trade, danger, note.
export function logSay(log, day, kind, text) {
  log.entries.push({ day, kind, text });
}

// The most recent entries, newest first, for the on-screen panel.
export function recentEntries(log, count) {
  return log.entries.slice(-count).reverse();
}

// Entries worth retelling on the end screen: beacons and finds first.
export function highlights(log) {
  const scored = log.entries
    .map((e, i) => ({ e, i, w: e.kind === 'beacon' ? 3 : e.kind === 'find' ? 2 : e.kind === 'danger' ? 1 : 0 }))
    .filter((x) => x.w > 0)
    .sort((a, b) => b.w - a.w || a.i - b.i);
  return scored.slice(0, 5).map((x) => x.e);
}
