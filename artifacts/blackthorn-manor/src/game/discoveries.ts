import { getItem, getRoom, getChoicePrimaryOutcome, type GameState, type PendingDiscovery } from "./engine";
import { reconcileExpansionJournal } from "./expansion-journal";
import { cluePresentationKind, isRetiredMemorandaEntry } from "./memoranda-policy";
import { getFamilyFragmentMemorandaId } from "./memoranda-content";
import { isConsumableItem } from "./item-roles";

/** Add a visible Memoranda entry to the unread state without changing its content. */
export function markMemorandaEntryUnread(state: GameState, entryId: string): GameState {
  return {
    ...state,
    memorandaUnread: true,
    memorandaNewEntryIds: [...new Set([...(state.memorandaNewEntryIds ?? []), entryId])],
  };
}

/** Keep discovered rewards in the saved confirmation queue, not in pockets. */
export function stageDiscoveries(previous: GameState, next: GameState, dialog?: PendingDiscovery): GameState {
  if (!dialog) return { ...next, pendingDiscovery: undefined };
  const deferredItems = new Set<string>();
  const deferredClues = new Set<string>();
  const deferredJournal = new Set<string>();
  const deferredConsumableCharges = new Map<string, number>();
  let deferredScore = 0;
  const queue = [dialog, ...(dialog.following ?? [])].map(entry => {
    const reward = { ...entry, following: undefined };
    if (entry.kind === "item" && entry.itemId && next.inventory.includes(entry.itemId)
      && !previous.inventory.includes(entry.itemId)) {
      deferredItems.add(entry.itemId);
      reward.rewardScore = entry.rewardScore ?? (entry.itemId === "blackthorn-dagger" ? 150 : 100);
      deferredScore += reward.rewardScore;
    }
    if (entry.kind === "item" && entry.itemId && isConsumableItem(entry.itemId)) {
      const previousQuantity = previous.inventory.includes(entry.itemId)
        ? previous.itemCharges[entry.itemId] ?? (entry.itemId === "matchbox" ? 7 : 1)
        : 0;
      const nextQuantity = next.inventory.includes(entry.itemId)
        ? next.itemCharges[entry.itemId] ?? (entry.itemId === "matchbox" ? 7 : 1)
        : 0;
      if (nextQuantity > previousQuantity) {
        deferredConsumableCharges.set(entry.itemId, previousQuantity);
        reward.itemQuantity ??= nextQuantity - previousQuantity;
        if (previous.inventory.includes(entry.itemId)) reward.rewardScore = 0;
      }
    }
    if ((entry.kind === "fragment" || entry.kind === "discovery") && entry.clueId && !previous.clues.includes(entry.clueId)) {
      deferredClues.add(entry.clueId);
      if (entry.journalKey && !previous.journalEntries?.[entry.journalKey]) deferredJournal.add(entry.journalKey);
    }
    return reward;
  });
  // Ordinary room actions use the same acceptance boundary as investigations.
  // Encounter actions are complete when combat starts, not when optional loot is taken.
  const deferredChoices = new Set<string>();
  for (const choiceId of next.discoveries.filter(id => !previous.discoveries.includes(id))) {
    if (!getRoom(next.roomId)?.choices.some(choice => choice.id === choiceId)) continue;
    const primary = getChoicePrimaryOutcome(choiceId);
    if (primary.kind === "encounter") continue;
    const reward = queue.find(entry =>
      (entry.kind === primary.kind || primary.kind === "fragment" && entry.kind === "discovery")
      && (primary.kind === "item" ? !primary.id || entry.itemId === primary.id
        : primary.kind === "fragment" ? entry.clueId === primary.id : true));
    if (reward) {
      reward.completesChoiceId = choiceId;
      deferredChoices.add(choiceId);
    }
  }
  for (const reward of queue) {
    if (reward.completesChoiceId && !previous.discoveries.includes(reward.completesChoiceId)) deferredChoices.add(reward.completesChoiceId);
  }
  const itemCharges = { ...next.itemCharges };
  for (const [itemId, quantity] of deferredConsumableCharges) itemCharges[itemId] = quantity;
  const [first, ...following] = queue;
  return {
    ...next,
    itemCharges,
    inventory: next.inventory.filter(id => !deferredItems.has(id)),
    clues: next.clues.filter(id => !deferredClues.has(id)),
    score: next.score - deferredScore,
    discoveries: next.discoveries.filter(id => !deferredChoices.has(id)),
    journalEntries: Object.fromEntries(Object.entries(next.journalEntries ?? {}).filter(([key]) => !deferredJournal.has(key))),
    lastEvent: deferredScore > 0 && next.lastEvent?.type === "item"
      ? { type: "story", message: `${getItem(dialog.itemId ?? "")?.name ?? "An item"} discovered.` }
      : next.lastEvent,
    pendingDiscovery: { ...first!, following: following.length ? following : undefined },
  };
}

/** Accept exactly one saved reward. Older already-credited saves stay valid. */
export function acceptDiscovery(state: GameState): GameState {
  const dialog = state.pendingDiscovery;
  if (!dialog) return state;
  const newItem = dialog.kind === "item" && dialog.itemId && !state.inventory.includes(dialog.itemId)
    ? dialog.itemId : undefined;
  const newClue = (dialog.kind === "fragment" || dialog.kind === "discovery") && dialog.clueId && !state.clues.includes(dialog.clueId)
    ? dialog.clueId : undefined;
  const [following, ...rest] = dialog.following ?? [];
  const pendingDiscovery: PendingDiscovery | undefined = following
    ? { ...following, following: rest.length ? rest : undefined }
    : dialog.kind === "item" && dialog.clueId
      ? {
        kind: cluePresentationKind(dialog.clueId),
        title: cluePresentationKind(dialog.clueId) === "fragment"
          ? "FAMILY FRAGMENT DISCOVERED"
          : dialog.clueId.split("-").map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(" "),
        clueId: dialog.clueId, story: dialog.story,
      }
      : undefined;
  const requiredItem = dialog.completesChoiceId
    ? getRoom(state.roomId)?.choices.find(choice => choice.id === dialog.completesChoiceId)?.requires : undefined;
  const itemChargeAward = dialog.itemId && isConsumableItem(dialog.itemId)
    ? dialog.itemQuantity ?? (dialog.itemId === "matchbox" ? 7 : 1) : dialog.itemQuantity;
  const retainedJournalEntries = Object.fromEntries(Object.entries(state.journalEntries ?? {})
    .filter(([, entry]) => entry.title !== "Secret Tunnel" && entry.clueId !== "secret-tunnel"));
  const journalEntries = newClue && dialog.journalKey && dialog.journalEntry
    && !isRetiredMemorandaEntry(dialog.journalEntry)
    ? { ...retainedJournalEntries, [dialog.journalKey]: dialog.journalEntry }
    : retainedJournalEntries;
  const accepted = reconcileExpansionJournal({
    ...state,
    inventory: newItem ? [...state.inventory, newItem] : state.inventory,
    itemCharges: dialog.kind === "item" && dialog.itemId && itemChargeAward
      ? { ...state.itemCharges, [dialog.itemId]: (state.inventory.includes(dialog.itemId)
        ? state.itemCharges[dialog.itemId] ?? (dialog.itemId === "matchbox" ? 7 : 1) : 0) + itemChargeAward }
      : state.itemCharges,
    clues: newClue ? [...state.clues, newClue] : state.clues,
    journalEntries,
    memorandaUnread: state.memorandaUnread,
    memorandaNewEntryIds: state.memorandaNewEntryIds ?? [],
    pocketsNewItemIds: newItem || dialog.kind === "item" && dialog.itemId && dialog.itemQuantity
      ? [...new Set([...(state.pocketsNewItemIds ?? []), (newItem || dialog.itemId)!])]
      : state.pocketsNewItemIds ?? [],
    score: state.score + (newItem ? dialog.rewardScore ?? 0 : 0),
    lastEvent: newItem
      ? { type: "item", message: `Taken ${getItem(newItem)?.name ?? newItem}.${dialog.rewardScore ? ` +${dialog.rewardScore} SECRET ITEM` : ""}`, amount: dialog.rewardScore }
      : newClue
        ? { type: "story", message: dialog.kind === "fragment" ? "A family fragment is preserved." : "The discovery is recorded." }
        : state.lastEvent,
    pendingDiscovery,
    discoveries: [...new Set([
      ...state.discoveries, ...(dialog.discoveryId ? [dialog.discoveryId] : []),
      ...(dialog.completesChoiceId ? [dialog.completesChoiceId] : []),
    ])],
    usedItems: requiredItem || dialog.usedItemId ? [...new Set([...state.usedItems, ...[requiredItem, dialog.usedItemId].filter((id): id is string => Boolean(id))])] : state.usedItems,
  });
  // A Family Fragment is already a visible drawer entry through its clue, even
  // when it has no separately authored journal record (including older saved cards).
  const visibleMemorandaEntry = dialog.journalEntry
    ? !isRetiredMemorandaEntry(dialog.journalEntry)
    : Boolean(newClue && cluePresentationKind(newClue) === "fragment");
  const memorandaEntryId = newClue && accepted.clues.includes(newClue) && visibleMemorandaEntry
    ? cluePresentationKind(newClue) === "fragment"
      ? getFamilyFragmentMemorandaId(newClue, accepted.journalEntries ?? {})
      : dialog.journalKey
    : undefined;
  return memorandaEntryId ? markMemorandaEntryUnread(accepted, memorandaEntryId) : accepted;
}
