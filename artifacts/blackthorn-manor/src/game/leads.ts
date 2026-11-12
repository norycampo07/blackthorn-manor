import type { GameState } from "./engine";
import { getFamilyFragmentMemorandaId } from "./memoranda-content";
import { isFamilyFragmentClue, isRetiredMemorandaEntry } from "./memoranda-policy";
import { LEADS, type LeadCondition, type LeadDefinition, type LeadState } from "./lead-catalog";

export type LeadProgress = {
  version: 1;
  acquiredItemIds: string[];
  activatedIds: string[];
  completedIds: string[];
  revealedIds: string[];
};
export type EvaluatedLead = LeadDefinition & { state: LeadState };
const pageFlags = {
  "torn-journal-page-i": "TornJournalPageICollected",
  "torn-journal-page-ii": "TornJournalPageIICollected",
  "torn-journal-page-iii": "TornJournalPageIIICollected",
} as const;
const strings = (value: unknown): string[] => Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];

function hasEntry(game: GameState, id: string): boolean {
  if (game.journalEntries?.[id]) return true;
  if (!id.startsWith("clue:")) return false;
  const clue = id.slice(5);
  if (game.clues.includes(clue)) return true;
  if (clue in pageFlags && (game[pageFlags[clue as keyof typeof pageFlags]] || game.clues.includes("adrian-blackthorn-journal"))) return true;
  return Object.values(game.journalEntries ?? {}).some(entry => entry.clueId === clue);
}

function conditionMatches(game: GameState, condition: LeadCondition, acquired: Set<string>): boolean {
  if ("all" in condition) return condition.all.every(entry => conditionMatches(game, entry, acquired));
  if ("any" in condition) return condition.any.some(entry => conditionMatches(game, entry, acquired));
  if ("entry" in condition) return hasEntry(game, condition.entry);
  if ("item" in condition) return acquired.has(condition.item);
  if ("room" in condition) return game.visitedRooms.includes(condition.room);
  if ("monster" in condition) return game.defeatedMonsters.includes(condition.monster);
  if ("puzzle" in condition) return game.windingPassagesSolved === true;
  if (condition.event === "wellspeaker-encounter") {
    return game.pendingEncounter?.monsterId === "wellspeaker"
      || game.combat?.monsterId === "wellspeaker" || game.defeatedMonsters.includes("wellspeaker");
  }
  return (game.roomEventFlags ?? []).includes(condition.event) || game.discoveries.includes(condition.event);
}

/** Only accepted rewards contribute. Pending discovery cards are not evidence. */
export function reconcileLeads(game: GameState, previous?: GameState): GameState {
  const acquired = new Set([
    ...strings(previous?.leadProgress?.acquiredItemIds), ...strings(game.leadProgress?.acquiredItemIds),
    ...game.inventory, ...game.usedItems,
  ]);
  for (const [id, flag] of Object.entries(pageFlags)) {
    if (game[flag] || game.clues.includes(id) || game.clues.includes("adrian-blackthorn-journal")) acquired.add(id);
  }
  const active = new Set([...strings(previous?.leadProgress?.activatedIds), ...strings(game.leadProgress?.activatedIds)]);
  const completed = new Set([...strings(previous?.leadProgress?.completedIds), ...strings(game.leadProgress?.completedIds)]);
  for (const lead of LEADS) {
    if (lead.placeholder) continue;
    if (lead.activation ? conditionMatches(game, lead.activation, acquired) : lead.entries.some(id => hasEntry(game, id))) active.add(lead.id);
    // Latch even if supporting evidence is acquired later; never resurrect a solved mystery.
    if (lead.completion && conditionMatches(game, lead.completion, acquired)) completed.add(lead.id);
  }
  return { ...game, leadProgress: {
    version: 1, acquiredItemIds: [...acquired], activatedIds: [...active], completedIds: [...completed],
    revealedIds: [...new Set([...strings(previous?.leadProgress?.revealedIds), ...strings(game.leadProgress?.revealedIds)])],
  } };
}

export function getLeads(game: GameState): EvaluatedLead[] {
  const progress = reconcileLeads(game).leadProgress!;
  const active = LEADS.filter(lead => !lead.placeholder && progress.activatedIds.includes(lead.id) && !progress.completedIds.includes(lead.id));
  const priority = (a: LeadDefinition, b: LeadDefinition) => b.chapter - a.chapter || a.order - b.order;
  const primary = active.filter(lead => lead.type === "primary").sort(priority)[0];
  const supporting = active.filter(lead => lead.type === "supporting").sort(priority).slice(0, primary ? 2 : 3);
  const current = new Set([...(primary ? [primary.id] : []), ...supporting.map(lead => lead.id)]);
  return LEADS.map(lead => ({ ...lead, state: lead.placeholder ? "inactive"
    : progress.completedIds.includes(lead.id) ? "completed"
    : current.has(lead.id) ? "current" : progress.activatedIds.includes(lead.id) ? "hidden" : "inactive" }));
}

export function getCurrentLeads(game: GameState): EvaluatedLead[] {
  return getLeads(game).filter(lead => lead.state === "current").sort((a, b) =>
    Number(b.type === "primary") - Number(a.type === "primary") || b.chapter - a.chapter || a.order - b.order);
}

/** Resolve many-to-many references to real acquired drawer IDs, never fabricate records. */
export function getLeadMemorandaIds(game: GameState, lead: LeadDefinition): string[] {
  return [...new Set(lead.entries.flatMap(id => {
    if (!hasEntry(game, id)) return [];
    if (!id.startsWith("clue:")) return game.journalEntries?.[id] && !isRetiredMemorandaEntry(game.journalEntries[id]) ? [id] : [];
    const clue = id.slice(5);
    if (clue in pageFlags && game.clues.includes("adrian-blackthorn-journal")) return ["adrian-blackthorn-journal"];
    if (game.clues.includes(clue) && isFamilyFragmentClue(clue)) return [getFamilyFragmentMemorandaId(clue, game.journalEntries ?? {})];
    return Object.entries(game.journalEntries ?? {}).filter(([, entry]) => entry.clueId === clue && !isRetiredMemorandaEntry(entry)).map(([key]) => key);
  }))];
}
