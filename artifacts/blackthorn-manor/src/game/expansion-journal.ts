import type { GameState } from "./engine";

export const TORN_PAGES = [
  ["torn-journal-page-i", "TornJournalPageICollected"],
  ["torn-journal-page-ii", "TornJournalPageIICollected"],
  ["torn-journal-page-iii", "TornJournalPageIIICollected"],
] as const;

/** Ownership and reconstruction are acceptance-based and survive the merge. */
export function reconcileExpansionJournal(state: GameState): GameState {
  const next = { ...state };
  for (const [item, flag] of TORN_PAGES) next[flag] = Boolean(state[flag] || state.inventory.includes(item));
  if (next.TornJournalPageIICollected) {
    next.discoveries = [...new Set([...state.discoveries, "trophy-cup", "hidden-passage-unlocked"])];
  }
  if (!TORN_PAGES.every(([, flag]) => next[flag])) return next;
  next.inventory = state.inventory.filter(item => !TORN_PAGES.some(([id]) => id === item));
  next.clues = [...new Set([...state.clues, "adrian-blackthorn-journal"])];
  // A recovered family journal belongs with collectible Family Fragments,
  // not the immediate observations filed as Investigation Notes.
  next.journalEntries = {
    ...state.journalEntries,
    "adrian-blackthorn-journal": {
      title: "Adrian Blackthorn's Journal",
      subtitle: "Reconstructed from recovered journal pages.",
      category: "Family Fragments",
      clueId: "adrian-blackthorn-journal",
      text: '"It\'s not even a door.\n\nWhy do I even call it a door?"\n\n— Adrian Blackthorn',
    },
  };
  if (!state.journalEntries?.["adrian-blackthorn-journal"]) {
    next.memorandaUnread = true;
  }
  return next;
}
