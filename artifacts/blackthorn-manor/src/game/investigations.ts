import type { GameState } from "./engine";
import { markMemorandaEntryUnread, stageDiscoveries } from "./discoveries";
import { roomById } from "./content";
import { RELIC_INVESTIGATIONS } from "./relic-investigations";
import { EXPANSION_INVESTIGATIONS } from "./expansion-investigations";
import { ITEM_LOCK_MESSAGES } from "./content";
import { isRetiredMemorandaEntry } from "./memoranda-policy";
import { AUTHORED_INVESTIGATION_NOTES_BY_CLUE } from "./memoranda-content";
import {
  ONE_USE_KEY_ITEM_IDS, consumeItemUse, hasUsableItem, isConsumableItem,
} from "./item-roles";

export type JournalEntry = {
  title: string;
  subtitle?: string;
  text: string;
  category: "Investigation Notes" | "Family Fragments";
  clueId?: string;
};

export type InvestigationHotspot = {
  id: string;
  tooltip: string;
  /** Percentages relative to the full, uncropped image: x, y, width, height. */
  bounds: [number, number, number, number];
  requires?: string[];
  itemId?: string;
  itemQuantity?: number;
  requiredItem?: string;
  itemScore?: number;
  completesChoiceId?: string;
  journal?: JournalEntry;
  clueId?: string;
  message?: string;
  discoveryTitle?: string;
  discoveryId?: string;
  itemStory?: string;
  reading?: { title: string; text: string };
  /** Visible interactions may need an earlier puzzle step, without hiding the object. */
  interactionRequires?: string[];
  blockedText?: string;
};

export type InvestigationScene = {
  id: string;
  roomId: string;
  actionLabel: string;
  replaceChoiceId?: string;
  description: string;
  asset: string;
  idleText?: string;
  hotspots: InvestigationHotspot[];
  completionRewards?: InvestigationCompletionReward[];
};

export type InvestigationCompletionReward = {
  id: string;
  requiresHotspots: string[];
  title: string;
  story: string;
  clueId?: string;
  discoveryId?: string;
  journalKey?: string;
  journalEntry?: JournalEntry;
};

/** New scenes need only their artwork and an entry in this registry. */
export const INVESTIGATIONS: InvestigationScene[] = [{
  id: "library-desk",
  roomId: "library",
  actionLabel: "Inspect the desk",
  replaceChoiceId: "library-diary",
  description: "Lean closer to the papers and objects on the writing desk.",
  asset: "images/investigate-library-desk.png",
  hotspots: [
    {
      id: "ledger", tooltip: "Family Ledger", bounds: [33, 24, 38, 33],
      journal: {
        title: "Family Ledger", category: "Investigation Notes",
        text: "A surviving ledger records births, deaths, inheritances, and transfers across generations of the Blackthorn family.\n\nSeveral entries appear amended or overwritten, while a number of names cannot be found elsewhere in surviving family records.",
      },
    },
    {
      id: "atlas", tooltip: "Blackthorn Estate Atlas", bounds: [7, 15, 24, 32],
      journal: {
        title: "Estate Atlas", category: "Investigation Notes",
        text: "A collection of estate maps preserved across multiple generations.\n\nMarginal notes reference old structures, collapsed passages, and locations that no longer appear on modern plans of the Manor.",
      },
    },
    {
      id: "letter", tooltip: "Letter to a Brother", bounds: [72, 32, 15, 12],
      journal: {
        title: "Letter to a Brother", category: "Investigation Notes",
        text: "My dear brother,\n\nSome discoveries are better left forgotten.\nI increasingly fear Adrian's investigations beneath the Estate.",
      },
    },
    {
      id: "key", tooltip: "Brass Key", bounds: [72, 43, 9, 7],
      itemId: "brass-key", itemScore: 100,
    },
    {
      id: "drawer", tooltip: "Partially Open Drawer", bounds: [33, 68, 39, 17],
      reading: { title: "Partially Open Drawer", text: "The drawer shifts beneath your fingers. Something seems unusual here." },
    },
    {
      id: "compartment", tooltip: "Something seems unusual here.",
      bounds: [48, 77, 8, 7], requires: ["drawer"],
      itemId: "green-potion", itemQuantity: 1, completesChoiceId: "library-diary",
      itemStory: "A sealed Green Potion rests inside the compartment.",
      clueId: "family-fragment-i",
      journal: {
        title: "Family Fragment I", category: "Family Fragments",
        text: 'The first missing page appears to have been removed intentionally.\n\nA note in the margin reads:\n\n"There are older foundations beneath the Estate than those recorded in any Blackthorn archive."',
      },
    },
  ],
}, {
  id: "library-bookshelf",
  roomId: "library",
  actionLabel: "Browse the bookshelves",
  replaceChoiceId: "library-bookshelves",
  description: "Lean closer to the volumes gathered over generations of Blackthorn history.",
  asset: "images/investigate-library-bookshelf.png",
  idleText: "Pass your eyes over the shelves. Some histories were never meant to be read.",
  hotspots: [
    {
      id: "genealogy", tooltip: "Blackthorn Genealogy", bounds: [20, 5, 16, 24],
      journal: {
        title: "Blackthorn Genealogy", category: "Investigation Notes",
        text: "A genealogical record tracing the lineage of the Blackthorn family.\n\nSeveral branches end unexpectedly, while a small number of names appear to have been deliberately removed from later copies.",
      },
    },
    {
      id: "missing-volume", tooltip: "Missing Volume", bounds: [64, 8, 11, 21],
      journal: {
        title: "Missing Volume", category: "Investigation Notes",
        text: "An obvious gap remains between surrounding books.\n\nThe dust suggests a single volume was removed recently.",
      },
    },
    {
      id: "burned-journal", tooltip: "Burned Journal", bounds: [37, 34, 15, 18],
      clueId: "burned-journal",
      journal: {
        title: "Burned Journal", category: "Family Fragments",
        text: "A partially charred journal appears to have survived an intentional fire.\n\nOnly fragments remain readable.",
      },
    },
    {
      id: "correspondence", tooltip: "Sealed Correspondence", bounds: [20, 69, 16, 6],
      journal: {
        title: "Sealed Correspondence", category: "Investigation Notes",
        text: "A bundle of private correspondence exchanged between members of the Blackthorn family.\n\nSeveral letters discuss ongoing investigations beneath the Manor, though many references remain frustratingly incomplete.",
      },
    },
    {
      id: "lever", tooltip: "An unusual fitting", bounds: [84, 63, 5, 10],
      discoveryTitle: "Distant Note", discoveryId: "library-distant-note",
      completesChoiceId: "library-bookshelves",
      journal: {
        title: "An Unusual Fitting", category: "Investigation Notes",
        text: "A small fitting concealed among the shelves responded when pressed.\n\nMoments later, a single piano note echoed from somewhere else within the Manor.\n\nNo source could be identified.",
      },
      message: "You ease the concealed lever forward.\n\nFor a moment, nothing happens.\n\nThen, somewhere beyond the Library walls, a single piano note rings out.\n\nOne key.\n\nOne note.\n\nSilence follows.",
    },
  ],
}, ...RELIC_INVESTIGATIONS, ...EXPANSION_INVESTIGATIONS];

export function investigationsForRoom(roomId: string): InvestigationScene[] {
  return INVESTIGATIONS.filter(scene => scene.roomId === roomId);
}

export function investigationUnlockFlag(sceneId: string): string {
  return `investigation-opened:${sceneId}`;
}

export function hotspotAvailable(state: GameState, scene: InvestigationScene, hotspot: InvestigationHotspot): boolean {
  const discovered = state.investigationProgress?.[scene.id] ?? [];
  const requiredItem = roomById(scene.roomId)?.choices.find(choice => choice.id === scene.replaceChoiceId)?.requires;
  const unlockedWithItem = !requiredItem
    || state.inventory.includes(requiredItem)
    || Boolean(state.roomEventFlags?.includes(investigationUnlockFlag(scene.id)));
  return state.phase === "playing" && state.roomId === scene.roomId
    && unlockedWithItem
    && (hotspot.requires ?? []).every(id => discovered.includes(id));
}

export function interactionReady(state: GameState, scene: InvestigationScene, hotspot: InvestigationHotspot): boolean {
  return (hotspot.interactionRequires ?? []).every(id => state.investigationProgress?.[scene.id]?.includes(id));
}

function hotspotAwardsProgress(hotspot: InvestigationHotspot): boolean {
  return Boolean(
    hotspot.itemId || hotspot.clueId || hotspot.discoveryId || hotspot.message
    || hotspot.journal || hotspot.completesChoiceId,
  );
}

/** An asset action is complete once its reward-bearing hotspots and rewards are resolved. */
export function isInvestigationComplete(state: GameState, sceneId: string): boolean {
  const scene = INVESTIGATIONS.find(entry => entry.id === sceneId);
  if (!scene) return false;
  // Existing scenes may intentionally complete at a primary reward while optional evidence remains.
  if (state.discoveries.includes(scene.replaceChoiceId ?? scene.id)) return true;
  if (state.pendingDiscovery?.investigationId === scene.id) return false;
  const progress = new Set(state.investigationProgress?.[scene.id] ?? []);
  const required = new Set(scene.hotspots.filter(hotspotAwardsProgress).map(hotspot => hotspot.id));
  for (const reward of scene.completionRewards ?? []) {
    reward.requiresHotspots.forEach(id => required.add(id));
  }
  if (!required.size) scene.hotspots.forEach(hotspot => required.add(hotspot.id));
  if (![...required].every(id => progress.has(id))) return false;

  return (scene.completionRewards ?? []).every(reward => {
    if (reward.discoveryId) return state.discoveries.includes(reward.discoveryId);
    if (reward.clueId) return state.clues.includes(reward.clueId)
      || Boolean(reward.journalKey && state.journalEntries?.[reward.journalKey]);
    if (reward.journalKey) return Boolean(state.journalEntries?.[reward.journalKey]);
    return true;
  });
}

/** Persist the existing eye/“already explored” marker after the rewards are accepted. */
export function markInvestigationCompleteIfReady(state: GameState, sceneId: string): GameState {
  const scene = INVESTIGATIONS.find(entry => entry.id === sceneId);
  if (!scene || !isInvestigationComplete(state, sceneId)) return state;
  const marker = scene.replaceChoiceId ?? scene.id;
  return state.discoveries.includes(marker)
    ? state
    : { ...state, discoveries: [...state.discoveries, marker] };
}

/** Evidence is recorded immediately; collectible rewards use the saved acceptance queue. */
export function investigate(state: GameState, sceneId: string, hotspotId: string): GameState {
  const scene = INVESTIGATIONS.find(entry => entry.id === sceneId);
  const hotspot = scene?.hotspots.find(entry => entry.id === hotspotId);
  if (!scene || !hotspot || !hotspotAvailable(state, scene, hotspot) || !interactionReady(state, scene, hotspot) || state.pendingDiscovery) return state;
  const progress = state.investigationProgress?.[sceneId] ?? [];
  if (progress.includes(hotspotId)) return state;
  if (hotspot.requiredItem && !hasUsableItem(state.inventory, state.itemCharges, hotspot.requiredItem)) {
    return { ...state, pendingDiscovery: {
      kind: "locked", title: `THE ${hotspot.requiredItem.replace(/-/g, " ").toUpperCase()} IS NEEDED`,
      story: ITEM_LOCK_MESSAGES[hotspot.requiredItem] ?? "The fitting is locked. Something is missing.",
      investigationId: sceneId,
    } };
  }
  const nextProgress = [...progress, hotspotId];
  const journalKey = `${sceneId}:${hotspotId}`;
  const fragment = hotspot.journal?.category === "Family Fragments";
  const journalEntry = hotspot.journal
    ? { ...hotspot.journal, ...(hotspot.clueId ? { clueId: hotspot.clueId } : {}) }
    : undefined;
  // Retired evidence still appears in the live investigation reading; it is not saved as a permanent Memoranda entry.
  const savedJournalEntry = journalEntry && !isRetiredMemorandaEntry(journalEntry) ? journalEntry : undefined;
  const newItem = Boolean(hotspot.itemId && !state.inventory.includes(hotspot.itemId));
  const itemQuantity = hotspot.itemId && isConsumableItem(hotspot.itemId)
    ? hotspot.itemQuantity ?? (hotspot.itemId === "matchbox" ? 7 : 1) : 0;
  const hasItemReward = newItem || itemQuantity > 0;
  const newFragment = hotspot.clueId && !state.clues.includes(hotspot.clueId);
  const newJournalEntry = Boolean(
    savedJournalEntry && !state.journalEntries?.[journalKey] && !newFragment,
  );
  const requiredItem = roomById(scene.roomId)?.choices.find(choice => choice.id === scene.replaceChoiceId)?.requires;
  const completesChoiceId = hotspot.completesChoiceId;
  let next: GameState = {
    ...state,
    investigationProgress: {
      ...(state.investigationProgress ?? {}),
      [sceneId]: nextProgress,
    },
    inventory: newItem && hotspot.itemId ? [...state.inventory, hotspot.itemId] : state.inventory,
    itemCharges: itemQuantity && hotspot.itemId ? {
      ...state.itemCharges,
      [hotspot.itemId]: (state.inventory.includes(hotspot.itemId)
        ? state.itemCharges[hotspot.itemId] ?? (hotspot.itemId === "matchbox" ? 7 : 1)
        : 0) + itemQuantity,
    } : state.itemCharges,
    clues: newFragment ? [...state.clues, hotspot.clueId!] : state.clues,
    score: state.score + (hotspot.itemId && !state.inventory.includes(hotspot.itemId) ? hotspot.itemScore ?? 0 : 0),
    discoveries: completesChoiceId && hotspot.itemId && !hasItemReward
      ? [...new Set([...state.discoveries, completesChoiceId])] : state.discoveries,
    journalEntries: savedJournalEntry
      ? { ...(state.journalEntries ?? {}), [journalKey]: savedJournalEntry }
      : state.journalEntries,
    lastEvent: undefined,
  };
  const usedItem = hotspot.requiredItem;
  if (usedItem && (isConsumableItem(usedItem) || (ONE_USE_KEY_ITEM_IDS as readonly string[]).includes(usedItem))) {
    next = consumeItemUse(next, usedItem);
  }
  const rewards: NonNullable<GameState["pendingDiscovery"]>[] = [];
  if (hasItemReward && hotspot.itemId) rewards.push({
    kind: "item", title: "ITEM FOUND", itemId: hotspot.itemId,
    itemQuantity: itemQuantity || undefined,
    rewardScore: newItem ? hotspot.itemScore ?? 0 : 0,
    story: hotspot.itemStory ?? (fragment ? hotspot.journal!.text : `You discover the ${hotspot.tooltip}.`),
    investigationId: sceneId, completesChoiceId,
    usedItemId: hotspot.requiredItem ?? requiredItem,
  });
  if (newFragment) rewards.push({
    kind: "fragment", title: "FAMILY FRAGMENT DISCOVERED", clueId: hotspot.clueId,
    story: hotspot.journal?.text ?? "", journalKey, journalEntry: savedJournalEntry,
    investigationId: sceneId, completesChoiceId: !hotspot.itemId ? completesChoiceId : undefined,
    usedItemId: hotspot.requiredItem ?? requiredItem,
  });
  if (hotspot.message) rewards.push({
    kind: "discovery", title: hotspot.discoveryTitle ?? "DISCOVERY", story: hotspot.message,
    discoveryId: hotspot.discoveryId, investigationId: sceneId, completesChoiceId,
    usedItemId: hotspot.requiredItem ?? requiredItem,
  });
  for (const completion of scene.completionRewards ?? []) {
    const alreadyRecorded = completion.discoveryId
      ? state.discoveries.includes(completion.discoveryId)
      : completion.clueId
        ? state.clues.includes(completion.clueId) || Boolean(completion.journalKey && state.journalEntries?.[completion.journalKey])
        : false;
    if (alreadyRecorded || !completion.requiresHotspots.every(id => nextProgress.includes(id))) continue;
    const journalEntry = completion.journalEntry
      ? { ...completion.journalEntry, ...(completion.clueId ? { clueId: completion.clueId } : {}) }
      : undefined;
    rewards.push({
      kind: completion.clueId ? "fragment" : "discovery",
      title: completion.title,
      story: completion.story,
      clueId: completion.clueId,
      discoveryId: completion.discoveryId,
      journalKey: completion.journalKey,
      journalEntry,
      investigationId: sceneId,
    });
  }
  const recorded = newJournalEntry ? markMemorandaEntryUnread(next, journalKey) : next;
  const [first, ...following] = rewards;
  const result = first ? stageDiscoveries(state, recorded, { ...first, following }) : recorded;
  return markInvestigationCompleteIfReady(result, scene.id);
}

/** Preserve earned legacy lore, but expose one canonical collectible fragment list. */
export function migrateInvestigationJournal(state: GameState): GameState {
  const clues = new Set(state.clues.filter(id => id !== "family-ledger"));
  const journalEntries: Record<string, JournalEntry> = {};
  const convertedNoteKeys = new Map<string, string>();
  const unreadIdRemap = new Map<string, string>();
  const authoredNoteKeys = new Set([
    "library-desk:ledger",
    "library-desk:atlas",
    "library-bookshelf:genealogy",
    "library-bookshelf:correspondence",
    "library-bookshelf:lever",
    "nursery-wooden-horse:saddle",
  ]);
  const configuredNote = (key: string) => authoredNoteKeys.has(key)
    ? INVESTIGATIONS.flatMap(scene => scene.hotspots.map(hotspot => ({
      key: `${scene.id}:${hotspot.id}`,
      journal: hotspot.journal,
    }))).find(entry => entry.key === key)?.journal
    : undefined;
  for (const [key, entry] of Object.entries(state.journalEntries ?? {})) {
    if (entry.title === "Secret Tunnel" || entry.clueId === "secret-tunnel") continue;
    if (entry.category !== "Investigation Notes" && (entry.clueId === "family-ledger" || entry.title === "Family Ledger")) continue;
    const entryClueId = entry.clueId ?? entry.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (entry.category !== "Investigation Notes" && AUTHORED_INVESTIGATION_NOTES_BY_CLUE[entryClueId]) {
      clues.add(entryClueId);
      convertedNoteKeys.set(key, entryClueId);
      continue;
    }
    const category = (entry.category as string) === "Lore Fragments" ? "Family Fragments" : entry.category;
    const authored = entry.category === "Investigation Notes" ? configuredNote(key) : undefined;
    journalEntries[key] = {
      ...entry, category,
      title: key === "library-desk:letter" ? "Letter to a Brother" : entry.title,
      ...(authored ? { text: authored.text } : {}),
    };
    const configured = INVESTIGATIONS.flatMap(scene => scene.hotspots.map(h => ({ key: `${scene.id}:${h.id}`, clueId: h.clueId }))).find(h => h.key === key);
    if (category === "Family Fragments") {
      const clueId = entry.clueId ?? configured?.clueId ?? entry.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      clues.add(clueId);
      journalEntries[key].clueId = clueId;
    } else if (configured?.clueId) {
      journalEntries[key].clueId = entry.clueId ?? configured.clueId;
    }
  }
  const fittingKey = "library-bookshelf:lever";
  const fittingExamined = (state.investigationProgress?.["library-bookshelf"] ?? []).includes("lever")
    || state.discoveries.includes("library-distant-note");
  if (fittingExamined && !journalEntries[fittingKey]) {
    const journal = configuredNote(fittingKey);
    if (journal) journalEntries[fittingKey] = journal;
  }
  for (const [clueId, authored] of Object.entries(AUTHORED_INVESTIGATION_NOTES_BY_CLUE)) {
    if (!clues.has(clueId)) continue;
    const existingEntries = Object.entries(journalEntries).filter(([, entry]) =>
      entry.category === "Investigation Notes" && entry.clueId === clueId);
    const existingKey = existingEntries[0]?.[0] ?? authored.journalKey;
    journalEntries[existingKey] = authored.entry;
    for (const [key] of existingEntries) {
      if (key === existingKey) continue;
      delete journalEntries[key];
      unreadIdRemap.set(key, existingKey);
    }
    for (const [key, convertedClue] of convertedNoteKeys) {
      if (convertedClue === clueId) unreadIdRemap.set(key, existingKey);
    }
  }
  // A save may have paused on the obsolete room reward before acceptance.
  const removeObsoleteReward = (reward: NonNullable<GameState["pendingDiscovery"]>): GameState["pendingDiscovery"] => {
    const following = (reward.following ?? []).flatMap(entry => {
      const kept = removeObsoleteReward(entry);
      return kept ? [kept] : [];
    });
    if (reward.kind === "fragment" && reward.clueId === "family-ledger") {
      const [first, ...rest] = following;
      return first ? { ...first, following: rest.length ? rest : undefined } : undefined;
    }
    const primary = INVESTIGATIONS.flatMap(scene => scene.hotspots.map(hotspot => ({ scene, hotspot }))).find(({ scene, hotspot }) =>
      hotspot.completesChoiceId && (reward.kind === "item" ? Boolean(reward.itemId)
        && (hotspot.itemId === reward.itemId || (scene.id === "library-desk" && hotspot.id === "compartment" && reward.itemId === "ancient-diary"))
        : reward.kind === "discovery" ? Boolean(reward.discoveryId) && hotspot.discoveryId === reward.discoveryId : false));
    const completionId = reward.completesChoiceId ?? primary?.hotspot.completesChoiceId;
    return { ...reward, completesChoiceId: completionId, following: following.length ? following : undefined };
  };
  const discoveries = new Set(state.discoveries);
  for (const scene of INVESTIGATIONS) {
    for (const hotspot of scene.hotspots.filter(h => h.completesChoiceId)) {
      if ((hotspot.itemId && state.inventory.includes(hotspot.itemId))
        || (scene.id === "library-desk" && hotspot.id === "compartment" && state.inventory.includes("ancient-diary"))
        || (hotspot.discoveryId && discoveries.has(hotspot.discoveryId))) {
        discoveries.add(hotspot.completesChoiceId!);
      }
    }
  }
  const pendingDiscovery = state.pendingDiscovery ? removeObsoleteReward(state.pendingDiscovery) : undefined;
  for (const reward of pendingDiscovery ? [pendingDiscovery, ...(pendingDiscovery.following ?? [])] : []) {
    if (reward.completesChoiceId && reward.kind === "item" && reward.itemId && !state.inventory.includes(reward.itemId)) {
      discoveries.delete(reward.completesChoiceId);
    }
  }
  const memorandaNewEntryIds = [...new Set((state.memorandaNewEntryIds ?? []).map(id => unreadIdRemap.get(id) ?? id))]
    .filter(id => {
      const entry = journalEntries[id] ?? state.journalEntries?.[id];
      return id !== "clue:family-ledger"
        && !(entry?.title === "Family Ledger" && entry.category !== "Investigation Notes")
        && !isRetiredMemorandaEntry(entry ?? { clueId: id.replace(/^clue:/, "") });
    });
  let migrated: GameState = {
    ...state, clues: [...clues], journalEntries, discoveries: [...discoveries], pendingDiscovery,
    memorandaNewEntryIds,
    memorandaUnread: memorandaNewEntryIds.length ? state.memorandaUnread : false,
  };
  for (const scene of INVESTIGATIONS) {
    migrated = markInvestigationCompleteIfReady(migrated, scene.id);
  }
  return migrated;
}
