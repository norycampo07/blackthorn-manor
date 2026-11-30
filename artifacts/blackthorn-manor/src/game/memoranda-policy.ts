import type { JournalEntry } from "./investigations";

export const RETIRED_MEMORANDA_TITLES = new Set([
  "Library Key",
  "Dining Room Key",
  "Kitchen Key",
  "Master Bedroom Key",
  "Nursery Key",
  "Cellar Key",
  "Music Room Key",
  "Grand Ballroom Key",
  "Winter Garden Key",
  "Guest Suite Key",
  "Archives Key",
  "Staff Access Record",
  "Room Access Record",
  "Maintenance Schedule",
  "Inventory Ledger",
  "Heating System Report",
  "Blackthorn Tree Crest",
  "Fireplace",
  "Left Stag",
  "Right Stag",
  "Hidden Panel",
  "Portrait Impression",
  "Missing Nameplate",
  "Hanging Hardware",
  "A London Commission",
  "An Empty Place in Velvet",
  "Secret Tunnel",
]);

export const RETIRED_MEMORANDA_CLUES = new Set(["red-bottle", "narrow-way", "secret-tunnel", "tunnel-map"]);
export const DISCOVERY_ONLY_CLUES = new Set(RETIRED_MEMORANDA_CLUES);
export const INVESTIGATION_NOTE_CLUES = new Set([
  "returning-footprints",
  "hollow-library-wall",
  "crimson-eye-opened",
  "an-older-architecture",
  "defaced-figure",
  "stone-channels",
  "gathered-around-the-flame",
  "prayer-plaque",
  "forbidden-ritual",
  "effigy-inscription",
  "deliberate-confusion",
]);

export function cluePresentationKind(clueId: string): "discovery" | "fragment" {
  return DISCOVERY_ONLY_CLUES.has(clueId) || INVESTIGATION_NOTE_CLUES.has(clueId) ? "discovery" : "fragment";
}

export function isFamilyFragmentClue(clueId: string): boolean {
  return !RETIRED_MEMORANDA_CLUES.has(clueId) && !INVESTIGATION_NOTE_CLUES.has(clueId);
}

export function isRetiredMemorandaEntry(entry: Partial<Pick<JournalEntry, "title" | "clueId">>): boolean {
  return Boolean(entry.title && RETIRED_MEMORANDA_TITLES.has(entry.title))
    || Boolean(entry.clueId && RETIRED_MEMORANDA_CLUES.has(entry.clueId));
}
