import type { GameState, PendingDiscovery } from "./engine";
import type { JournalEntry } from "./investigations";
import { AUTHORED_INVESTIGATION_NOTES_BY_CLUE } from "./memoranda-content";

export const TORN_PAGES = [
  ["torn-journal-page-i", "TornJournalPageICollected"],
  ["torn-journal-page-ii", "TornJournalPageIICollected"],
  ["torn-journal-page-iii", "TornJournalPageIIICollected"],
] as const;

export const TORN_PAGE_DETAILS: Record<string, JournalEntry> = {
  "torn-journal-page-i": {
    title: "Torn Journal Page I", category: "Family Fragments", clueId: "torn-journal-page-i",
    text: "A damaged fragment of a journal page.\n\nMost of the writing has been lost to age, moisture, and tearing.\n\nOnly scattered marks and incomplete lines remain visible.",
  },
  "torn-journal-page-ii": {
    title: "Torn Journal Page II", category: "Family Fragments", clueId: "torn-journal-page-ii",
    text: "A torn section of handwritten notes.\n\nLarge portions of the page are missing.\n\nWhat remains is fragmented and difficult to interpret.",
  },
  "torn-journal-page-iii": {
    title: "Torn Journal Page III", category: "Family Fragments", clueId: "torn-journal-page-iii",
    text: "A heavily damaged journal fragment.\n\nThe surviving text is incomplete and largely unreadable.\n\nOnly traces of the original writing remain.",
  },
};
const pageIds = new Set<string>(TORN_PAGES.map(([id]) => id));
const sources = [
  ["butlers-office-key-panel", "lower-compartment", "office-key-panel"],
  ["trophy-room-centerpiece", "rotate-cup", "trophy-cup"],
  ["portrait-gallery-empty-frame", "compartment", "gallery-frame"],
] as const;

/** Ownership and reconstruction are acceptance-based and survive the merge. */
export function reconcileExpansionJournal(state: GameState): GameState {
  const next = { ...state };
  const collected = new Set<string>();
  const discoveries = new Set(state.discoveries);
  next.investigationProgress = { ...state.investigationProgress };
  for (const [index, [id, flag]] of TORN_PAGES.entries()) {
    next[flag] = Boolean(state[flag] || state.inventory.includes(id) || state.clues.includes(id)
      || state.clues.includes("adrian-blackthorn-journal"));
    if (!next[flag]) continue;
    collected.add(id);
    const [scene, hotspot, choice] = sources[index];
    next.investigationProgress[scene] = [...new Set([...(state.investigationProgress?.[scene] ?? []), hotspot])];
    discoveries.add(choice);
  }
  if (next.TornJournalPageIICollected) {
    discoveries.add("hidden-passage-unlocked");
  }
  next.discoveries = [...discoveries];
  next.inventory = state.inventory.filter(id => !pageIds.has(id));
  next.itemCharges = Object.fromEntries(Object.entries(state.itemCharges).filter(([id]) => !pageIds.has(id)));
  const complete = TORN_PAGES.every(([, flag]) => next[flag]);
  // Older acquisitions used the investigation hotspot key before pages were
  // normalized into their standalone journal records. Keep unread IDs aligned.
  next.memorandaNewEntryIds = [...new Set((state.memorandaNewEntryIds ?? []).flatMap(entryId => {
    const pageIndex = TORN_PAGES.findIndex(([id], index) =>
      entryId === id || entryId === `clue:${id}` || entryId === `${sources[index][0]}:${sources[index][1]}`
      || state.journalEntries?.[entryId]?.clueId === id
      || state.journalEntries?.[entryId]?.title === TORN_PAGE_DETAILS[id].title);
    if (pageIndex < 0) return [entryId];
    const pageId = TORN_PAGES[pageIndex][0];
    return collected.has(pageId) ? [complete ? "adrian-blackthorn-journal" : pageId] : [];
  }))];
  next.clues = [...new Set([
    ...state.clues.filter(id => !pageIds.has(id)),
    ...(complete ? ["adrian-blackthorn-journal"] : [...collected]),
  ])];
  next.journalEntries = Object.fromEntries(Object.entries(state.journalEntries ?? {}).filter(([key, entry]) =>
    !pageIds.has(key) && !pageIds.has(entry.clueId ?? "")
    && !Object.values(TORN_PAGE_DETAILS).some(page => page.title === entry.title)));
  for (const [clueId, authored] of Object.entries(AUTHORED_INVESTIGATION_NOTES_BY_CLUE)) {
    for (const [key, entry] of Object.entries(next.journalEntries)) {
      if (entry.category === "Investigation Notes" && (entry.clueId === clueId || key === authored.journalKey)) {
        next.journalEntries[key] = { ...entry, ...authored.entry };
      }
    }
  }
  if (!complete) for (const id of collected) next.journalEntries[id] = TORN_PAGE_DETAILS[id];

  // Convert in-flight legacy item cards without accepting or duplicating them.
  const queued: PendingDiscovery[] = [];
  for (const reward of state.pendingDiscovery ? [state.pendingDiscovery, ...(state.pendingDiscovery.following ?? [])] : []) {
    const id = pageIds.has(reward.itemId ?? "") ? reward.itemId
      : pageIds.has(reward.clueId ?? "") ? reward.clueId : undefined;
    if (id && collected.has(id)) continue;
    queued.push(id ? {
      ...reward, kind: "fragment", title: "FAMILY FRAGMENT DISCOVERED",
      itemId: undefined, rewardScore: undefined, clueId: id,
      journalKey: id, journalEntry: TORN_PAGE_DETAILS[id],
      story: TORN_PAGE_DETAILS[id].text, following: undefined,
    } : { ...reward, following: undefined });
  }
  if (complete) {
    next.journalEntries["adrian-blackthorn-journal"] = {
      title: "Adrian Blackthorn's Journal",
      subtitle: "Reconstructed from recovered journal pages.",
      category: "Family Fragments",
      clueId: "adrian-blackthorn-journal",
      text: '"It\'s not even a door.\n\nWhy do I even call it a door?"\n\n— Adrian Blackthorn',
    };
    if (!state.journalEntries?.["adrian-blackthorn-journal"] && !state.clues.includes("adrian-blackthorn-journal")) {
      next.memorandaUnread = true;
      next.memorandaNewEntryIds = [...new Set([...(next.memorandaNewEntryIds ?? []), "adrian-blackthorn-journal"])];
      queued.unshift({
        kind: "fragment", title: "FAMILY FRAGMENT DISCOVERED", clueId: "adrian-blackthorn-journal",
        journalKey: "adrian-blackthorn-journal", journalEntry: next.journalEntries["adrian-blackthorn-journal"],
        story: "Three damaged journal pages have been reconstructed into a recovered journal entry written by Adrian Blackthorn.",
      });
    }
    if (!state.inventory.includes("blackthorn-journal")
      && !queued.some(reward => reward.kind === "item" && reward.itemId === "blackthorn-journal")) {
      const fragmentIndex = queued.findIndex(reward =>
        reward.kind === "fragment" && reward.clueId === "adrian-blackthorn-journal");
      const journalReward = {
        kind: "item",
        title: "ITEM FOUND",
        itemId: "blackthorn-journal",
        rewardScore: 0,
        story: "The three recovered pages are restored to a journal bearing the Blackthorn name.",
      } as const;
      queued.splice(fragmentIndex >= 0 ? fragmentIndex + 1 : queued.length, 0, journalReward);
    }
  }
  const [first, ...following] = queued;
  next.pendingDiscovery = first ? { ...first, following: following.length ? following : undefined } : undefined;
  return next;
}
