import {
  DEATH_WHISPERS,
  COUNTING_CHILD_DISCOVERY_STORY,
  ITEMS,
  MONSTERS,
  ROOMS,
  SECRET_TUNNEL_DISCOVERY_STORY,
  WHISPERS,
  itemById,
  monsterById,
  roomById,
  type Room,
} from "./content";
import { COMBAT_ATMOSPHERE, combatDialogue, weaknessBonus } from "./combat-lore";
import { availableLuckEvents, LUCK_ENCOUNTERS } from "./luck-events";
import {
  INVESTIGATIONS, investigationUnlockFlag, migrateInvestigationJournal, type JournalEntry,
} from "./investigations";
import { reconcileExpansionJournal } from "./expansion-journal";
import { DISCOVERY_ONLY_CLUES, INVESTIGATION_NOTE_CLUES } from "./memoranda-policy";
import { AUTHORED_INVESTIGATION_NOTES_BY_CLUE, getAuthoredFamilyFragmentMemoranda } from "./memoranda-content";
import { MYSTERIOUS_ROOM_COLLAPSE_ROOM_IDS, MYSTERIOUS_ROOM_GATE } from "./original-manor-content";
import { WINDING_EQUIPMENT, WINDING_MONSTERS } from "./encounters";
import { drawRandomPotion, isPotionItemId } from "./potion-drops";
import { reconcileLeads, type LeadProgress } from "./leads";
import {
  ONE_USE_KEY_ITEM_IDS, consumeItemUse, hasUsableItem, isArmorItem, isConsumableItem, isWeaponItem,
} from "./item-roles";

export type GamePhase = "playing" | "combat" | "dead" | "ending";
export type Ending = "bad" | "good" | "true";
export type CombatAction = "attack" | "luck" | "item" | "flee";
export type EnemyAttackKind = "standard" | "special" | "critical";
export type BlackthornTransformedAttack = "void-meteor" | "falling-star" | "solar-rupture";
export type KindredAttackPresentation = "standard" | "interred" | "remembered" | "critical-fear";
export type MysteriousVisionStage = "burning-sensation" | "blackout" | "burned-hallway" | "quarantine-room" | "barricaded-room";
export type OriginalManorCompletionStage = "chapter" | "score" | "leaderboard";

export type PendingDiscovery = {
  kind: "locked" | "discovery" | "item" | "fragment" | "review" | "examine" | "luck" | "luck-result" | "encounter";
  title: string;
  story: string;
  memoryCategory?: "family-fragment";
  itemId?: string;
  itemQuantity?: number;
  clueId?: string;
  usedItemId?: string;
  following?: PendingDiscovery[];
  rewardScore?: number;
  effects?: string[];
  investigationId?: string;
  discoveryId?: string;
  completesChoiceId?: string;
  journalKey?: string;
  journalEntry?: JournalEntry;
};

export type Combat = {
  monsterId: string;
  enemyStamina: number;
  enemyMaxStamina: number;
  enemySkill: number;
  enemyPhase: "human" | "demon";
  log: string[];
  luckyEdge: boolean;
  round: number;
  lastPlayerRoll?: number;
  lastEnemyRoll?: number;
  lastEnemyAttackType?: EnemyAttackKind;
  lastBlackthornTransformedAttack?: BlackthornTransformedAttack;
  lastKindredAttackPresentation?: KindredAttackPresentation;
  enemyAttackResolved?: boolean;
  enemyFearAttackResolved?: boolean;
  dialogue?: string;
  dialogueQueue?: string[];
  dialogueMilestones?: string[];
  pauseReason?: string;
  outcome?: { heading: string; detail: string; playerDamage: number; enemyDamage: number; critical?: boolean; luck?: string };
};

export type GameEvent = {
  type: "story" | "fear" | "luck" | "misfortune" | "damage" | "item" | "combat" | "ending" | "death";
  message: string;
  amount?: number;
  target?: "player" | "enemy";
};

export type GameState = {
  leadProgress?: LeadProgress;
  username: string;
  phase: GamePhase;
  skill: number;
  stamina: number;
  maxSkill?: number;
  maxStamina?: number;
  luck: number;
  fear: number;
  luckWard?: boolean;
  roomId: string;
  inventory: string[];
  equippedWeapon?: string | null;
  equippedArmor?: string | null;
  usedItems: string[];
  itemCharges: Record<string, number>;
  clues: string[];
  visitedRooms: string[];
  discoveries: string[];
  knownLockedChoices?: string[];
  investigationProgress?: Record<string, string[]>;
  collapsedRooms?: string[];
  roomEventFlags?: string[];
  windingPassagesSolved?: boolean;
  windingPuzzleStage?: 0 | 1 | 2;
  mysteriousRoomEntered?: boolean;
  mysteriousVisionStage?: MysteriousVisionStage | "door-confirmation";
  originalManorCompletionStage?: OriginalManorCompletionStage;
  originalManorCompletionSeen?: boolean;
  journalEntries?: Record<string, JournalEntry>;
  TornJournalPageICollected?: boolean;
  TornJournalPageIICollected?: boolean;
  TornJournalPageIIICollected?: boolean;
  memorandaUnread?: boolean;
  memorandaNewEntryIds?: string[];
  pocketsNewItemIds?: string[];
  pendingEncounter?: { choiceId: string; monsterId: string; stage: "intro" | "combat"; source?: "room" | "keeper" | "winding" };
  defeatedMonsters: string[];
  achievements: string[];
  endingsUnlocked: Ending[];
  score: number;
  luckSuccesses: number;
  startedAt: number;
  combat?: Combat;
  ending?: Ending;
  lastEvent?: GameEvent;
  whisper?: string;
  whisperCount: number;
  deathWhisper?: string;
  fearPulse?: number;
  pendingDiscovery?: PendingDiscovery;
  identifiedPotions: string[];
  luckEventsSeen: string[];
  pendingLuck?: { id: string; title: string; story: string };
  lastLuck?: { id: string; at: number; success: boolean; message: string };
  lastCombatDialogue?: string;
  combatVictoryCount?: number;
};

export type LeaderboardEntry = {
  username: string;
  score: number;
  ending: string;
  time: string;
  fear: number;
  monstersDefeated: number;
};

function migratePendingDiscoveryPresentation(
  reward: PendingDiscovery | undefined,
  hasPendingLuck: boolean,
): PendingDiscovery | undefined {
  if (!reward) return undefined;
  const following = reward.following?.flatMap(entry => {
    const migrated = migratePendingDiscoveryPresentation(entry, hasPendingLuck);
    return migrated ? [{ ...migrated, following: undefined }, ...(migrated.following ?? [])] : [];
  });
  // Older saves can contain the consumed offer again after its Luck result.
  // Remove only that obsolete offer; keep the result and any unclaimed rewards.
  if (reward.kind === "luck" && !hasPendingLuck) {
    const [first, ...rest] = following ?? [];
    return first ? { ...first, following: rest.length ? rest : undefined } : undefined;
  }
  if (reward.clueId === "secret-tunnel" || reward.title === "Secret Tunnel" || reward.title === "THE DARK BELOW") {
    return {
      ...reward,
      kind: "discovery",
      title: "Secret Tunnel",
      story: SECRET_TUNNEL_DISCOVERY_STORY,
      journalKey: undefined,
      journalEntry: undefined,
      following: following?.length ? following : undefined,
    };
  }
  if (reward.kind === "fragment" && reward.clueId === "counting-child") {
    const fragment = getAuthoredFamilyFragmentMemoranda("counting-child");
    return {
      ...reward,
      kind: "discovery",
      title: fragment?.title ?? "Counting Child",
      story: COUNTING_CHILD_DISCOVERY_STORY,
      journalKey: "clue:counting-child",
      journalEntry: fragment
        ? { ...fragment, category: "Family Fragments", clueId: "counting-child" }
        : undefined,
      following: following?.length ? following : undefined,
    };
  }
  const authoredNote = AUTHORED_INVESTIGATION_NOTES_BY_CLUE[reward.clueId ?? ""];
  if (reward.clueId === "keepers-records" && reward.kind === "fragment") {
    return { ...reward, title: "What Remains", following: following?.length ? following : undefined };
  }
  if (reward.clueId && INVESTIGATION_NOTE_CLUES.has(reward.clueId) && authoredNote) {
    return {
      ...reward,
      kind: "discovery",
      title: authoredNote.entry.title,
      story: reward.clueId === "an-older-architecture"
        ? "The architecture of the Ancient Entrance differs noticeably from that of the Blackthorn Wing."
        : reward.story,
      journalKey: authoredNote.journalKey,
      journalEntry: authoredNote.entry,
      following: following?.length ? following : undefined,
    };
  }
  if (reward.kind === "fragment"
    && (DISCOVERY_ONLY_CLUES.has(reward.clueId ?? "") || reward.title === "Secret Tunnel")) {
    const title = reward.clueId
      ? reward.clueId.split("-").map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(" ")
      : "Secret Tunnel";
    return {
      ...reward,
      kind: "discovery",
      title,
      journalKey: undefined,
      journalEntry: undefined,
      following: following?.length ? following : undefined,
    };
  }
  return { ...reward, following: following?.length ? following : undefined };
}

const SAVE_KEY = "blackthorn-manor-save-v1";
const LEADERBOARD_KEY = "blackthorn-manor-leaderboard-v1";
const META_KEY = "blackthorn-manor-progress-v1";
// The Mysterious Room is registered now, but its route is intentionally
// unreachable until later phases add the puzzle, Keeper, and True Eye content.
const ALL_ROOMS = ROOMS.filter(room => room.id !== "mysterious-room").map(room => room.id);

function readMeta(): { achievements: string[]; endingsUnlocked: Ending[]; identifiedPotions: string[] } {
  try {
    const value = JSON.parse(localStorage.getItem(META_KEY) || "{}") as { achievements?: string[]; endingsUnlocked?: Ending[]; identifiedPotions?: string[] };
    return {
      achievements: Array.isArray(value.achievements) ? value.achievements : [],
      endingsUnlocked: Array.isArray(value.endingsUnlocked) ? value.endingsUnlocked : [],
      identifiedPotions: Array.isArray(value.identifiedPotions) ? value.identifiedPotions : [],
    };
  } catch {
    return { achievements: [], endingsUnlocked: [], identifiedPotions: [] };
  }
}

const rollDie = () => Math.floor(Math.random() * 6) + 1;
const rollTwo = () => rollDie() + rollDie();
export function enemyAttackKindForRoll(roll: number): EnemyAttackKind {
  if (roll < 0.15) return "critical";
  if (roll < 0.45) return "special";
  return "standard";
}
const HIGH_CRITICAL_PRESENTATION_MONSTERS = new Set([
  "watcher",
  "wellspeaker",
  "bell-ringer",
  "keeper",
  "butler",
  "shadow-hound",
  "bat-swarm",
  "hanging-lady",
]);
export function enemyAttackKindForMonsterRoll(monsterId: string, roll: number): EnemyAttackKind {
  if (!HIGH_CRITICAL_PRESENTATION_MONSTERS.has(monsterId)) return enemyAttackKindForRoll(roll);
  if (roll < 0.5) return "standard";
  if (roll < 0.8) return "special";
  return "critical";
}
export function blackthornTransformedAttackForRoll(roll: number): BlackthornTransformedAttack {
  if (roll < 0.35) return "void-meteor";
  if (roll < 0.7) return "falling-star";
  return "solar-rupture";
}
export function kindredAttackPresentationForRoll(roll: number): KindredAttackPresentation {
  if (roll < 0.3) return "standard";
  if (roll < 0.6) return "interred";
  if (roll < 0.9) return "remembered";
  return "critical-fear";
}
const withEvent = (state: GameState, type: GameEvent["type"], message: string, amount?: number): GameState => ({
  ...state,
  lastEvent: { type, message, ...(amount === undefined ? {} : { amount }) },
});

function addFear(state: GameState, amount: number, cause: string): GameState {
  if (amount <= 0 || state.phase === "dead" || state.phase === "ending") return state;
  if (state.luckWard) {
    return { ...state, luckWard: false, lastEvent: { type: "luck", message: "LUCK IS ON YOUR SIDE — a sudden calm keeps the fear at bay." } };
  }
  const fear = Math.min(10, state.fear + amount);
  const next = { ...state, fear, fearPulse: Date.now() };
  if (fear >= 10) {
    return {
      ...next,
      phase: "dead",
      combat: undefined,
      deathWhisper: DEATH_WHISPERS[Math.floor(Math.random() * DEATH_WHISPERS.length)],
      lastEvent: { type: "death", message: `THE TERROR BECOMES UNBEARABLE. ${cause}`, amount },
    };
  }
  return withEvent(next, "fear", `${cause} +${amount} FEAR`, amount);
}

export function raiseFear(state: GameState, amount: number, cause: string): GameState {
  return addFear(state, amount, cause);
}

function maybeWhisper(state: GameState, force = false): GameState {
  if (state.phase !== "playing" && state.phase !== "combat") return state;
  const chance = Math.min(0.52, 0.07 + state.fear * 0.035 + (state.inventory.includes("family-seal-ring") ? 0.09 : 0));
  if (!force && Math.random() > chance) return state;
  const heir = state.inventory.includes("family-seal-ring");
  const lines = heir
    ? ["At last.", "You have returned.", "This room was yours.", "He wears your blood.", ...WHISPERS]
    : WHISPERS;
  return { ...state, whisper: lines[Math.floor(Math.random() * lines.length)], whisperCount: state.whisperCount + 1 };
}

function updateAchievements(state: GameState): GameState {
  const earned = new Set(state.achievements);
  if (ALL_ROOMS.every((id) => state.visitedRooms.includes(id))) earned.add("manor-explorer");
  if (state.defeatedMonsters.includes("hanging-lady")) earned.add("ghost-hunter");
  if (state.luckSuccesses >= 10) earned.add("fortunes-favorite");
  if (state.defeatedMonsters.includes("lord-blackthorn")) earned.add("blackthorn-slayer");
  if (state.ending === "true") earned.add("true-heir");
  if ((state.ending || state.phase === "ending") && state.fear <= 2) earned.add("fearless");
  return { ...state, achievements: [...earned] };
}

export function createGame(username: string): GameState {
  const meta = readMeta();
  return {
    username: username.trim().slice(0, 24) || "Unknown Guest",
    phase: "playing",
    skill: 8,
    stamina: 25,
    maxSkill: 10,
    maxStamina: 25,
    luck: 10,
    fear: 0,
    luckWard: false,
    roomId: "front-gate",
    inventory: [],
    usedItems: [],
    itemCharges: { matchbox: 7, "rusty-revolver": 1 },
    clues: [],
    visitedRooms: ["front-gate"],
    discoveries: [],
    memorandaNewEntryIds: [],
    pocketsNewItemIds: [],
    collapsedRooms: [],
    roomEventFlags: [],
    windingPassagesSolved: false,
    defeatedMonsters: [],
    achievements: meta.achievements,
    endingsUnlocked: meta.endingsUnlocked,
    score: 25,
    luckSuccesses: 0,
    startedAt: Date.now(),
    whisperCount: 0,
    identifiedPotions: meta.identifiedPotions,
    luckEventsSeen: [],
  };
}

export function restartGame(username: string) {
  return createGame(username);
}

export function setEquippedItem(state: GameState, slot: "weapon" | "armor", itemId: string | null): GameState {
  if (itemId && (!state.inventory.includes(itemId)
    || (slot === "weapon" ? !isWeaponItem(itemId) : !isArmorItem(itemId)))) return state;
  return slot === "weapon"
    ? { ...state, equippedWeapon: itemId }
    : { ...state, equippedArmor: itemId };
}

function autoEquipNewItem(state: GameState, itemId: string): GameState {
  if (isWeaponItem(itemId) && !state.equippedWeapon) return { ...state, equippedWeapon: itemId };
  if (isArmorItem(itemId) && !state.equippedArmor) return { ...state, equippedArmor: itemId };
  return state;
}

export function ensureEquipmentDefaults(state: GameState): GameState {
  const equippedWeapon = state.equippedWeapon === undefined
    ? state.inventory.find(isWeaponItem)
    : state.equippedWeapon && state.inventory.includes(state.equippedWeapon) && isWeaponItem(state.equippedWeapon)
      ? state.equippedWeapon : null;
  const equippedArmor = state.equippedArmor === undefined
    ? state.inventory.find(isArmorItem)
    : state.equippedArmor && state.inventory.includes(state.equippedArmor) && isArmorItem(state.equippedArmor)
      ? state.equippedArmor : null;
  return equippedWeapon === state.equippedWeapon && equippedArmor === state.equippedArmor
    ? state
    : { ...state, equippedWeapon, equippedArmor };
}

export function getRoom(roomId: string): Room | undefined {
  return roomById(roomId);
}

/** Persistent Keeper's Chamber collapse plus the temporary Mysterious Room lock. */
export function isRoomCollapsed(state: GameState, roomId: string): boolean {
  return (state.collapsedRooms ?? []).includes(roomId)
    || (state.roomId === "mysterious-room"
      && (MYSTERIOUS_ROOM_COLLAPSE_ROOM_IDS as readonly string[]).includes(roomId));
}

function hasSecretTunnelLight(state: GameState): boolean {
  return state.inventory.includes("lantern")
    || hasUsableItem(state.inventory, state.itemCharges, "matchbox");
}

export function isExitAvailable(state: GameState, roomId: string): boolean {
  const current = roomById(state.roomId);
  if (!current?.exits.includes(roomId)) return false;
  if (state.roomId === "mysterious-room"
    && (MYSTERIOUS_ROOM_COLLAPSE_ROOM_IDS as readonly string[]).includes(roomId)) return false;
  if (roomId === "keepers-chamber" && state.roomId !== "keepers-chamber"
    && !state.visitedRooms.includes("keepers-chamber")
    && !state.discoveries.includes("keeper-chamber-opened")) return false;
  if (roomId === "keepers-chamber" && (state.collapsedRooms ?? []).includes(roomId)) return false;
  if (roomId === "ritual-chamber" && state.roomId === "sanctuary"
    && !state.discoveries.includes("sanctuary-stone-slab")) return false;
  if (roomId === "ritual-chamber" && state.roomId === "winding-passages"
    && !state.windingPassagesSolved) return false;
  if (roomId === "mysterious-room"
    && (state.roomId !== "winding-passages"
      || !state.windingPassagesSolved
      || !state.defeatedMonsters.includes(MYSTERIOUS_ROOM_GATE.keeperMonsterId)
      || !state.inventory.includes(MYSTERIOUS_ROOM_GATE.trueEyeItemId))) return false;
  if (roomId === "hidden-passage" && state.roomId === "trophy-room" && !state.discoveries.includes("hidden-passage-unlocked")) return false;
  if (roomId === "secret-tunnel" && state.roomId === "library" && !state.clues.includes("hollow-library-wall")) return false;
  if (roomId === "secret-tunnel" && state.roomId === "tower-observatory" && !state.clues.includes("star-door")) return false;
  return true;
}

function consumesOnSuccessfulUse(itemId: string | undefined): itemId is string {
  return Boolean(itemId && (isConsumableItem(itemId)
    || (ONE_USE_KEY_ITEM_IDS as readonly string[]).includes(itemId)));
}

function consumeRequiredItem(state: GameState, itemId: string | undefined): GameState {
  return consumesOnSuccessfulUse(itemId) ? consumeItemUse(state, itemId) : state;
}

export function enterRoom(state: GameState, roomId: string): GameState {
  if (state.pendingEncounter || state.pendingDiscovery) return state;
  if (state.phase !== "playing") {
    return withEvent(state, "story", "The passage will not yield. The house keeps this way for another time.");
  }
  const firstVisit = !state.visitedRooms.includes(roomId);
  const canReachTunnel = roomId === "secret-tunnel" && firstVisit && isExitAvailable(state, roomId);
  if (canReachTunnel && !hasSecretTunnelLight(state)) {
    return {
      ...state,
      pendingDiscovery: {
        kind: "discovery",
        title: "Secret Tunnel",
        story: SECRET_TUNNEL_DISCOVERY_STORY,
      },
    };
  }
  if (!isExitAvailable(state, roomId)) {
    return withEvent(state, "story", "The passage will not yield. The house keeps this way for another time.");
  }
  const entersMysteriousRoom = roomId === "mysterious-room";
  const lightsTunnelWithMatchbox = canReachTunnel
    && !state.inventory.includes("lantern")
    && hasUsableItem(state.inventory, state.itemCharges, "matchbox");
  const completesOriginalManor = roomId === "barricaded-hall"
    && state.roomId === "hidden-passage"
    && Boolean(state.mysteriousRoomEntered)
    && Boolean(state.roomEventFlags?.includes("mysterious-vision-complete"))
    && state.discoveries.includes("hidden-passage-unlocked")
    && !state.originalManorCompletionSeen
    && !state.originalManorCompletionStage;
  const collapsesKeeperChamber = state.roomId === "keepers-chamber" && roomId === "stone-halls"
    && state.inventory.includes("unknown-key")
    && !(state.collapsedRooms ?? []).includes("keepers-chamber");
  let next: GameState = {
    ...state,
    roomId,
    collapsedRooms: collapsesKeeperChamber
      ? [...new Set([...(state.collapsedRooms ?? []), "keepers-chamber"])]
      : state.collapsedRooms ?? [],
    roomEventFlags: collapsesKeeperChamber
      ? [...new Set([...(state.roomEventFlags ?? []), "keepers-chamber-collapsed"])]
      : state.roomEventFlags ?? [],
    mysteriousRoomEntered: state.mysteriousRoomEntered || entersMysteriousRoom,
    originalManorCompletionStage: completesOriginalManor
      ? "chapter" : state.originalManorCompletionStage,
    windingPuzzleStage: state.roomId === "winding-passages" && roomId !== "winding-passages" && !state.windingPassagesSolved
      ? undefined : state.windingPuzzleStage,
    visitedRooms: firstVisit ? [...state.visitedRooms, roomId] : state.visitedRooms,
    score: state.score + (firstVisit ? 25 : -10),
    lastEvent: {
      type: "story",
      message: collapsesKeeperChamber
        ? "The chamber collapses behind you."
        : firstVisit && roomId === "secret-tunnel"
          ? "You light the hanging lanterns along the walls. Their glow will guide you through on future visits."
        : firstVisit ? "The house takes note of your arrival. +25 ROOM DISCOVERY" : "The room seems smaller the second time. −10 for returning.",
      amount: firstVisit ? 25 : -10,
    },
  };
  if (lightsTunnelWithMatchbox) next = consumeItemUse(next, "matchbox");
  if (collapsesKeeperChamber) next = consumeItemUse(next, "unknown-key");
  next = updateAchievements(next);
  if (roomId === "winding-passages" && next.windingPassagesSolved && !next.defeatedMonsters.includes("keeper")) {
    return offerEncounter(next, "keeper", "winding-passages-approach-archways", "keeper");
  }
  if (Math.random() < 0.14 && next.phase === "playing") next = queueLuckEncounter(next);
  return maybeWhisper(next);
}

export function advanceOriginalManorCompletion(state: GameState): GameState {
  switch (state.originalManorCompletionStage) {
    case "chapter":
      return { ...state, originalManorCompletionStage: "score" };
    case "score":
      return { ...state, originalManorCompletionStage: "leaderboard" };
    case "leaderboard":
      return {
        ...state,
        originalManorCompletionStage: undefined,
        originalManorCompletionSeen: true,
      };
    default:
      return state;
  }
}

type ChoiceEffect = {
  item?: string;
  randomPotionTable?: boolean;
  clue?: string;
  fear?: number;
  monster?: string;
  guard?: string;
  introduction?: string;
  score?: number;
  stamina?: number;
  unlock?: string;
  luckEvent?: string;
  title?: string;
  fearText?: string;
  text: string;
};

const choiceEffects: Record<string, ChoiceEffect> = {
  "stone-halls-weathered-reliefs": { monster: "watcher", text: "For a brief moment, a distant stone figure stands against an alcove.\nThen it moves." },
  "ancient-well-depths": { monster: "wellspeaker", text: "The water ripples.\nSomething moves far beneath the surface." },
  "crypts-listen": { monster: "kindred", text: "The catacombs are silent for a moment.\nThen a faint sound echoes somewhere beyond the surrounding chambers." },
  "ritual-chamber-confront": { monster: "lord-blackthorn", text: "The figure slowly turns." },
  "archives-key": { item: "butler-key", text: "A heavy brass key bearing the inventory mark of Blackthorn Manor's chief steward. The metal shows clear signs of frequent use." },
  "gate-footprints": { clue: "returning-footprints", fear: 1, text: "The departing tracks end at the gate. The approaching ones are yours." },
  "hall-portraits": { clue: "blackthorn-portrait", text: "The crest appears again and again,\n\nunchanged by the passing generations." },
  "hall-drawer": { item: "matchbox", text: "You find a matchbox wrapped in a child's drawing." },
  "library-diary": { item: "green-potion", text: "A sealed Green Potion rests inside the compartment." },
  "library-wall": { clue: "hollow-library-wall", unlock: "secret-tunnel", text: "Behind the atlas, a narrow seam runs down the wall. The masonry gives way." },
  "dining-under": { item: "kitchen-knife", text: "A table knife lies beneath the head of the table, wrapped in a napkin." },
  "dining-plate": { fear: 1, text: "The fruit collapses into a swarm of black flies. One spells your name." },
  "dining-seat": { monster: "butler", text: "A gloved hand settles on your shoulder. The Butler asks whether you are staying for supper." },
  "kitchen-cupboard": { luckEvent: "kitchen-cupboard", text: "The cupboard contains old supplies and spoiled preserves.\n\nNothing useful remains." },
  "kitchen-range": { item: "matchbox", text: "Beneath the ash, the matches are dry and warm." },
  "kitchen-pot": { fear: 1, text: "The reflection smiles a moment after you stop." },
  "corridor-panel": { item: "brass-key", text: "A brass key is hidden inside the polished panelling." },
  "corridor-door": { clue: "counting-child", text: COUNTING_CHILD_DISCOVERY_STORY },
  "corridor-shadow": { monster: "shadow-hound", text: "Your voice answers from the dark, then runs toward you on four long legs." },
  "chapel-altar": { item: "silver-crucifix", text: "A silver crucifix rests in the altar hollow. The metal is warm." },
  "chapel-kneel": { monster: "hanging-lady", text: "A rope creaks above the altar. No rope is there." },
  "chapel-wall": { clue: "chapel-burial", text: "The erased name is beside a sealed stair. Someone buried the family secret beneath the chapel." },
  "bedroom-wardrobe": { item: "family-seal-ring", text: "A ring sits in the coat lining. The mirror shows you wearing it already." },
  "bedroom-mirror": { fear: 1, clue: "mirror-memory", text: "Your reflection mouths a name: Blackthorn." },
  "bedroom-bed": { item: "rusty-revolver", text: "A rusty revolver lies beneath the bed. One chamber holds a bullet." },
  "nursery-cradle": { clue: "warm-cradle", fear: 1, text: "The blanket holds the shape of a sleeping child. The shape is warm." },
  "nursery-music": { clue: "music-box-tune", text: "The melody contains a name hidden between its notes." },
  "nursery-horse": { item: "red-gem", text: "Inside the horse, a red gem beats like a tiny heart." },
  "cellar-root": { item: "rope", text: "Beneath the roots you find a coil of rope and a child's map of the cellar." },
  "cellar-rack": { clue: "red-bottle", fear: 1, text: "The red light in the bottle dims when you look directly at it." },
  "cellar-stairs": { item: "blackthorn-dagger", text: "At the bottom, a silvered dagger rests in a stone niche. The blade is warm." },
  "tunnel-map": { clue: "tunnel-map", item: "rope", text: "The scratched map shows a way beneath the foundations. A coil of rope hangs nearby." },
  "tunnel-crack": { clue: "narrow-way", guard: "bat-swarm",
    introduction: "The passage widens into a hidden chamber.\n\nSomething stirs in the darkness above.\n\nThe sound of wings fills the air.",
    text: "The passage opens into a chamber that has no door above." },
  "tunnel-listen": { fear: 1, text: "The whisper on the other side says: 'At last.' Then the wall goes quiet." },
  "tower-telescope": { clue: "star-door", unlock: "secret-tunnel", text: "The stars mark a hidden passage beneath the west wall." },
  "tower-chart": { clue: "thirteen-year-cycle", text: "Every thirteenth year, the same child returns to the house." },
  "tower-window": { fear: 1, clue: "manor-shadow", text: "The manor's shadow raises one hand in greeting." },
  "garden-pedestal": { text: "The stone pedestal stands alone beneath the glass canopy.\n\nOnly a circular mark remains on its surface.\n\nSomething was displayed here once." },
  "garden-roses": { item: "lantern", text: "Several wild rose vines have climbed the pedestal.\n\nAmong the branches, something metallic catches the light." },
  "ballroom-floor": { fear: 1, text: "The scrape of shoes crosses the floor beside you. Dust stirs in an empty place, then settles." },
  "music-stand": { fear: 1, text: "A single note sounds behind you. The instrument remains still. You wait for another note. It does not come." },
  "ancient-entrance-upper-walkways": {
    title: "Distant Figure",
    text: "Your attention drifts toward the upper reaches of the hall.\n\nAmong the ruined walkways high above, a distant figure stands motionless. Too far away to make out clearly, the figure appears to be watching the hall below.\n\nFor several moments, the figure never moves.\nWhen you look again, it is gone.\nThe walkway stands empty.\n\nPerhaps it was never there at all.",
  },
  "ancient-entrance-broken-statue": {
    title: "Forgotten Monument",
    text: "Only portions of the statue remain intact.\n\nThe figure it once depicted can no longer be identified. The head and much of the upper body have been lost, leaving weathered fragments scattered around its base.\nWhoever stood here was important enough to be remembered in stone.",
  },
  "ancient-entrance-pillars": {
    luckEvent: "ancient-entrance-pillars", title: "An Older Architecture",
    text: "The architecture of the Ancient Entrance differs noticeably from that of the Blackthorn Wing.",
  },
  "stone-halls-wall-panel": {
    clue: "defaced-figure", title: "Defaced Figure",
    text: "The stonework surrounding the panel bears signs of deliberate force.\n\nChunks of carved stone have been removed, exposing layers hidden beneath the surface. Whatever once occupied this section of the wall was not lost to age alone.",
  },
  "stone-halls-upper-galleries": {
    title: "Empty Galleries",
    text: "Stone walkways circle the upper reaches of the chamber, disappearing into shadow between supporting arches.\nFrom below, they appear far too narrow for comfort.\n\nYou find yourself wondering who once stood there and what purpose the galleries served.",
  },
  "foundations-stone-channels": {
    clue: "stone-channels", title: "Hidden Purpose",
    text: "Shallow channels have been carved into the stone floor and walls throughout the chamber.\n\nThe channels connect sections of the room in ways that seem intentional, extending beyond visible portions of the foundations.",
  },
  "foundations-support-columns": {
    title: "Built to Endure",
    text: "The massive support columns show remarkably little damage despite the age of the chamber.\n\nDeep cracks mark portions of the surrounding walls, yet the columns themselves remain largely intact.",
  },
  "ancient-well-stones": {
    title: "Endless Depths",
    text: "Looking over the edge reveals nothing beyond darkness.\n\nNo matter how long you stare into the depths, it is impossible to judge how far the shaft descends.",
  },
  "ancient-well-offering-shelf": {
    randomPotionTable: true,
    title: "Forgotten Offerings",
    text: "A narrow shelf has been built into the stone beside the well.\n\nMost of the objects once left here have long since decayed.\nOne item, however, remains untouched.",
  },
  "crypts-burial-alcoves": {
    luckEvent: "crypt-burial-alcoves", title: "Forgotten Rest",
    text: "Rows of burial alcoves line the surrounding walls.\nMost now stand empty or collapsed.\nOthers remain sealed behind stone so weathered that even the names once carved upon them have disappeared.",
  },
  "keepers-chamber-shelves": {
    title: "Faded Records",
    text: "The shelves contain the remains of countless records and journals.\n\nMost have not survived the passage of time. Pages crumble at the slightest touch, while entire volumes have collapsed into little more than dust.",
  },
  "keepers-chamber-desk": {
    item: "purple-potion", title: "Forgotten Supplies",
    text: "The desk has been left untouched for centuries.\n\nOne item, however, remains intact.",
  },
  "keepers-chamber-hooded-figure": {
    item: "unknown-key", clue: "keepers-records", title: "The Last Keeper",
    text: "The solitary figure remains motionless before the chamber wall.\nAs your hand touches its shoulder, the cloak collapses at the slightest contact.\n\nBeneath the falling dust and fabric, something solid remains.\nA metal key and an old journal rest among the remains.",
    fearText: "As the remains collapse, a sudden wave of unease washes over you.",
  },
  "keepers-enclave-registry": {
    clue: "those-who-came-before", title: "Those Who Came Before",
    text: "Several names throughout the registry have been marked and underlined by a later reader.",
  },
  "keepers-enclave-brazier": {
    clue: "gathered-around-the-flame", title: "Gathered Around the Flame",
    text: "The entire chamber appears arranged around the massive brazier at its center.",
  },
  "keepers-enclave-workstations": {
    title: "Work Left Behind",
    text: "The surrounding workstations appear to have been abandoned in an orderly manner.\n\nWhatever interrupted the work carried out here, it did not happen suddenly.",
  },
  "sanctuary-dais": {
    clue: "prayer-plaque", title: "Prayer Plaque",
    text: "A weathered plaque attached to the stone chest bears an inscription whose meaning is no longer entirely clear.",
  },
  "sanctuary-stone-slab": {
    title: "Hidden Below",
    text: "Running your hand across the weathered stone, you notice a narrow seam hidden within its surface.\n\nA section appears capable of moving.\n\nBeyond the gap lies darkness.",
  },
  "sanctuary-candles": {
    fear: 1, title: "Still Burning",
    text: "Small candles flicker throughout the sanctuary.\nTheir flames burn steadily despite the age and isolation of the chamber.",
    fearText: "As you watch, one of the candles suddenly extinguishes itself.\nSeveral moments later, another follows.\nThen another.\nOne by one, the flames begin to die throughout the sanctuary.\n\nThe chamber grows noticeably darker.",
  },
  "ritual-chamber-approach-circle": {
    clue: "forbidden-ritual", fear: 1, title: "Forbidden Ritual",
    text: "The carved grooves forming the circle are filled with a dark substance resembling dried wax.\n\nAs you step inside, a faint warmth rises through the stone beneath your feet.\n\nFor a moment, it feels as though a second heartbeat answers your own.",
    fearText: "The warmth beneath your feet grows stronger.\nFor an instant, the chamber around you disappears.\nYou stand elsewhere.\n\nA crowd surrounds the circle.\nEvery face is turned toward you.\n\nThen the vision vanishes.\nThe chamber is empty once more.",
  },
  "ritual-chamber-red-eye": {
    clue: "crimson-eye-opened", luckEvent: "ritual-red-eye", title: "The Crimson Eye Opens",
    text: "The Red Gem settles into the hollow eye.\n\nA faint tremor passes through the chamber.\nSomewhere beneath the stone floor, a second heartbeat suddenly stops.",
  },
  "mysterious-room-door": {
    title: "An Ordinary Door",
    text: "The door appears entirely unremarkable.\n\nNo lock.\nNo inscription.\nNo symbol.\n\nNothing about it suggests why it waits here at the end of the journey that brought you to this place.",
  },
};

export function getChoiceDiscoveryText(choiceId: string) {
  const choice = ROOMS.flatMap(room => room.choices).find(entry => entry.id === choiceId);
  return choice?.discoveryCard && choice.oneTimeEvent?.text
    ? choice.oneTimeEvent.text
    : choiceEffects[choiceId]?.text;
}

export function getChoiceDiscoveryTitle(choiceId: string) {
  return choiceEffects[choiceId]?.title;
}

export function getChoiceFearText(choiceId: string) {
  return choiceEffects[choiceId]?.fearText ?? choiceEffects[choiceId]?.text ?? "";
}

export function getChoiceReward(choiceId: string) {
  const choice = ROOMS.flatMap(room => room.choices).find(entry => entry.id === choiceId);
  if (choice?.placeholder) return { itemId: undefined, clueId: undefined };
  const effect = choiceEffects[choiceId];
  return { itemId: effect?.item, clueId: effect?.clue };
}

/** One meaningful outcome per room action; optional rewards never complete it. */
export function getChoicePrimaryOutcome(choiceId: string): { kind: "item" | "fragment" | "discovery" | "encounter"; id?: string } {
  const choice = ROOMS.flatMap(room => room.choices).find(entry => entry.id === choiceId);
  if (choice?.placeholder) return { kind: "discovery" };
  const effect = choiceEffects[choiceId];
  if (effect?.guard) return { kind: "fragment", id: effect.clue };
  if (effect?.monster) return { kind: "encounter", id: effect.monster };
  if (effect?.unlock) return { kind: "fragment", id: effect.unlock };
  if (effect?.item) return { kind: "item", id: effect.item };
  if (effect?.randomPotionTable) return { kind: "item" };
  if (effect?.clue) return { kind: "fragment", id: effect.clue };
  return { kind: "discovery" };
}

export function interact(state: GameState, choiceId: string): GameState {
  if (state.phase !== "playing" || state.pendingEncounter || state.pendingDiscovery) return state;
  const room = roomById(state.roomId);
  const choice = room?.choices.find((entry) => entry.id === choiceId);
  if (!choice) return withEvent(state, "story", "The house does not answer that gesture.");
  if (choice.requiresDefeatedMonster && !state.defeatedMonsters.includes(choice.requiresDefeatedMonster)) {
    return withEvent(state, "story", "There is nothing new to examine here.");
  }
  const investigation = INVESTIGATIONS.find(scene => scene.roomId === state.roomId && scene.replaceChoiceId === choiceId);
  const investigationAlreadyUnlocked = Boolean(investigation && state.roomEventFlags?.includes(investigationUnlockFlag(investigation.id)));
  const hasRequiredItem = choice.requires
    ? state.discoveries.includes(choiceId) || investigationAlreadyUnlocked
      || hasUsableItem(state.inventory, state.itemCharges, choice.requires)
    : true;
  if (!hasRequiredItem) {
    return withEvent({ ...state, knownLockedChoices: [...new Set([...(state.knownLockedChoices ?? []), choiceId])] }, "story", `Something is missing. You need the ${itemById(choice.requires || "")?.name ?? choice.requires}.`);
  }
  const encounterMonster = getChoiceEncounterMonster(choiceId);
  if (choiceId === "winding-passages-approach-archways" && state.windingPassagesSolved
    && !state.defeatedMonsters.includes("keeper")) {
    return offerEncounter(state, "keeper", choiceId, "keeper");
  }
  if (encounterMonster && !state.defeatedMonsters.includes(encounterMonster)
    && (choiceEffects[choiceId]?.monster || state.discoveries.includes(choiceId))) {
    return offerEncounter(state, encounterMonster, choiceId);
  }
  if (choiceId === "mysterious-room-door") {
    return withEvent({
      ...state,
      discoveries: [...new Set([...state.discoveries, choiceId])],
      roomEventFlags: [...new Set([...(state.roomEventFlags ?? []), "mysterious-room-door-gripped"])],
      mysteriousVisionStage: "door-confirmation",
    }, "story", choiceEffects[choiceId].text);
  }
  if (choice.oneTimeEvent) {
    const flags = state.roomEventFlags ?? [];
    if (flags.includes(choice.oneTimeEvent.id)) {
      return withEvent(state, "story", choice.oneTimeEvent.repeatText ?? choice.description);
    }
    let next: GameState = {
      ...state,
      roomEventFlags: [...flags, choice.oneTimeEvent.id],
      discoveries: choice.discoveryCard
        ? [...new Set([...state.discoveries, choice.id])]
        : state.discoveries,
      windingPuzzleStage: choice.id === "winding-passages-approach-archways" ? 0 : state.windingPuzzleStage,
      usedItems: choice.requires ? [...new Set([...state.usedItems, choice.requires])] : state.usedItems,
    };
    next = consumeRequiredItem(next, choice.requires);
    return withEvent(next, "story", choice.oneTimeEvent.text);
  }
  if (choice.placeholder) return withEvent(state, "story", choice.description);
  if (investigation) {
    let next: GameState = {
      ...state,
      usedItems: choice.requires ? [...new Set([...state.usedItems, choice.requires])] : state.usedItems,
      roomEventFlags: choice.requires
        ? [...new Set([...(state.roomEventFlags ?? []), investigationUnlockFlag(investigation.id)])]
        : state.roomEventFlags ?? [],
    };
    next = consumeRequiredItem(next, choice.requires);
    return withEvent(next, "story", investigation.description);
  }
  const effect = choiceEffects[choiceId];
  if (!effect) {
    let next: GameState = {
      ...state,
      discoveries: [...new Set([...state.discoveries, choiceId])],
      usedItems: choice.requires ? [...new Set([...state.usedItems, choice.requires])] : state.usedItems,
    };
    next = consumeRequiredItem(next, choice.requires);
    return withEvent(next, "story", choice.description);
  }
  if (effect.luckEvent) {
    const event = LUCK_ENCOUNTERS.find(entry => entry.id === effect.luckEvent && entry.room === state.roomId);
    if (!event || (state.luckEventsSeen ?? []).includes(effect.luckEvent)) {
      return withEvent(state, "story", effect.text);
    }
    const discoveries = event.choiceId
      ? [...new Set([...state.discoveries, event.choiceId])]
      : state.discoveries;
    const usedItems = event.choiceId && choice.requires
      ? [...new Set([...state.usedItems, choice.requires])]
      : state.usedItems;
    return maybeWhisper(consumeRequiredItem({
      ...state,
      discoveries,
      usedItems,
      pendingLuck: { id: event.id, title: event.title, story: event.story },
      lastEvent: { type: "luck", message: event.story },
    }, choice.requires));
  }
  if (state.discoveries.includes(choiceId)) {
    return withEvent(state, "story", "There is nothing more here. The house has already shown you this.");
  }
  if (effect.guard && !state.defeatedMonsters.includes(effect.guard)) {
    return maybeWhisper(withEvent({
      ...state, pendingEncounter: { choiceId, monsterId: effect.guard, stage: "intro" },
    }, "story", effect.introduction ?? "Something stirs beyond the passage."));
  }
  let next: GameState = {
    ...state,
    discoveries: [...state.discoveries, choiceId],
    usedItems: choice.requires ? [...new Set([...state.usedItems, choice.requires])] : state.usedItems,
    clues: effect.clue && !state.clues.includes(effect.clue) ? [...state.clues, effect.clue] : state.clues,
    score: state.score + (effect.score ?? 0),
    lastEvent: { type: "story", message: effect.text, ...(effect.score ? { amount: effect.score } : {}) },
  };
  next = consumeRequiredItem(next, choice.requires);
  const rewardItem = effect.item && (isConsumableItem(effect.item) || !next.inventory.includes(effect.item))
    ? effect.item
    : effect.randomPotionTable
      ? drawRandomPotion()
      : undefined;
  if (rewardItem) {
    const isNewItem = !next.inventory.includes(rewardItem);
    const bonus = isNewItem ? rewardItem === "blackthorn-dagger" ? 150 : 100 : 0;
    const addedCharges = rewardItem === "matchbox" ? 7 : isConsumableItem(rewardItem) ? 1 : 0;
    const currentCharges = isNewItem ? 0 : next.itemCharges[rewardItem] ?? (rewardItem === "matchbox" ? 7 : 1);
    next = {
      ...next,
      inventory: isNewItem ? [...next.inventory, rewardItem] : next.inventory,
      itemCharges: addedCharges
        ? { ...next.itemCharges, [rewardItem]: currentCharges + addedCharges }
        : next.itemCharges,
      score: next.score + bonus,
      lastEvent: {
        type: "item",
        message: `Found ${itemById(rewardItem)?.name ?? rewardItem}.${bonus ? ` +${bonus} SECRET ITEM` :
          isPotionItemId(rewardItem) && !isNewItem ? " Another dose added." :
            rewardItem === "brass-key" && !isNewItem ? " Another key added." :
              rewardItem === "matchbox" && !isNewItem ? " Seven more matches added." : ""}`,
        ...(bonus ? { amount: bonus } : {}),
      },
    };
    if (isNewItem) next = autoEquipNewItem(next, rewardItem);
  }
  if (effect.unlock) next = { ...next, clues: [...new Set([...next.clues, effect.unlock])] };
  if (effect.stamina) next = { ...next, stamina: Math.min(next.maxStamina ?? 25, next.stamina + effect.stamina) };
  if (effect.fear) next = addFear(next, effect.fear, effect.fearText ?? effect.text);
  if (encounterMonster && next.phase !== "dead" && !next.defeatedMonsters.includes(encounterMonster)) {
    next = offerEncounter(next, encounterMonster, choiceId);
  }
  next = updateAchievements(next);
  if (Math.random() < 0.08 && next.phase === "playing") next = queueLuckEncounter(next);
  return maybeWhisper(next);
}

export type WindingPassageDirection = "left" | "center" | "right";

export function startWindingPuzzle(state: GameState): GameState {
  if (state.phase !== "playing" || state.roomId !== "winding-passages" || state.windingPassagesSolved
    || state.windingPuzzleStage !== undefined || state.pendingDiscovery) return state;
  return { ...state, windingPuzzleStage: 0, lastEvent: { type: "story", message: "The three archways wait beneath their inscriptions." } };
}

const WINDING_INSCRIPTIONS: readonly (readonly string[])[] = [
  ["PROMISED", "NOTHING", "UNBOUND"],
  ["UNBOUND", "NOTHING", "PROMISED"],
  ["NOTHING", "PROMISED", "UNBOUND"],
];
const WINDING_DIRECTIONS: readonly WindingPassageDirection[] = ["left", "center", "right"];

export function getWindingPassageInscription(stage: 0 | 1 | 2, direction: WindingPassageDirection): string {
  return WINDING_INSCRIPTIONS[stage][WINDING_DIRECTIONS.indexOf(direction)];
}

export function chooseWindingPassage(state: GameState, direction: WindingPassageDirection): GameState {
  if (state.phase !== "playing" || state.roomId !== "winding-passages" || state.windingPassagesSolved
    || state.windingPuzzleStage === undefined || state.pendingDiscovery) return state;
  const stage = state.windingPuzzleStage;
  const inscription = getWindingPassageInscription(stage, direction);
  const expected = ["PROMISED", "NOTHING", "UNBOUND"][stage];
  if (inscription === expected) {
    if (stage === 2) {
      const entry = AUTHORED_INVESTIGATION_NOTES_BY_CLUE["deliberate-confusion"]!.entry;
      return {
        ...state,
        windingPassagesSolved: true,
        windingPuzzleStage: undefined,
        pendingEncounter: state.defeatedMonsters.includes("keeper") ? undefined : {
          monsterId: "keeper", choiceId: "winding-passages-approach-archways", source: "keeper", stage: "intro",
        },
        pendingDiscovery: {
          kind: "fragment",
          title: entry.title,
          story: "The names never changed.\nOnly their positions did.",
          clueId: "deliberate-confusion",
          journalKey: AUTHORED_INVESTIGATION_NOTES_BY_CLUE["deliberate-confusion"]!.journalKey,
          journalEntry: entry,
        },
        lastEvent: { type: "story", message: "The final passage stands open." },
      };
    }
    const nextStage = (stage + 1) as 1 | 2;
    const dialog: PendingDiscovery = nextStage === 1
      ? {
        kind: "discovery",
        title: "Shifting Paths",
        story: "The passages twist and turn through the darkness.\n\nWhen you arrive at the next junction, the inscriptions have changed position.\n\nUNBOUND\n\nNOTHING\n\nPROMISED",
        discoveryId: "winding-passages-stage-2",
      }
      : {
        kind: "discovery",
        title: "Another Junction",
        story: "The passages separate once more.\n\nThe inscriptions remain familiar.\nTheir positions do not.\n\nNOTHING\n\nPROMISED\n\nUNBOUND",
        discoveryId: "winding-passages-stage-3",
      };
    return {
      ...state,
      windingPuzzleStage: nextStage,
      pendingDiscovery: dialog,
      lastEvent: { type: "story", message: "The passages shift around you." },
    };
  }

  const monsterId = WINDING_MONSTERS[Math.floor(Math.random() * WINDING_MONSTERS.length)]!;
  return startCombat({
    ...state, windingPuzzleStage: undefined,
    pendingEncounter: { monsterId, choiceId: "winding-passages-wrong-turn", source: "winding", stage: "combat" },
  }, monsterId);
}

export function advanceMysteriousVision(state: GameState): GameState {
  if (!state.mysteriousVisionStage || state.mysteriousVisionStage === "door-confirmation"
    || state.phase !== "playing" || state.roomId !== "mysterious-room") return state;
  const nextStages: Record<Exclude<MysteriousVisionStage, "door-confirmation" | "barricaded-room">, MysteriousVisionStage> = {
    "burning-sensation": "blackout",
    blackout: "burned-hallway",
    "burned-hallway": "quarantine-room",
    "quarantine-room": "barricaded-room",
  };
  if (state.mysteriousVisionStage !== "barricaded-room") {
    return { ...state, mysteriousVisionStage: nextStages[state.mysteriousVisionStage] };
  }

  const firstVisit = !state.visitedRooms.includes("trophy-room");
  const maxStamina = (state.maxStamina ?? 25) + 5;
  const maxSkill = (state.maxSkill ?? Math.max(10, state.skill)) + 2;
  return {
    ...state,
    roomId: "trophy-room",
    visitedRooms: firstVisit ? [...state.visitedRooms, "trophy-room"] : state.visitedRooms,
    score: state.score + (firstVisit ? 25 : 0),
    maxStamina,
    stamina: maxStamina,
    maxSkill,
    skill: maxSkill,
    luck: 10,
    fear: 0,
    mysteriousVisionStage: undefined,
    roomEventFlags: [...new Set([...(state.roomEventFlags ?? []), "mysterious-vision-complete"])],
    pendingDiscovery: {
      kind: "discovery",
      title: "Awakening",
      story: "The vision is gone.\n\nYou find yourself lying upon the floor of the Trophy Room.\n\nThe mark upon your palm still aches.",
      discoveryId: "hidden-passage-unlocked",
    },
    lastEvent: { type: "story", message: "The vision is gone. You awaken in the Trophy Room." },
  };
}

export function getChoiceEncounterMonster(choiceId: string): string | undefined {
  return choiceEffects[choiceId]?.monster
    ?? (choiceId === "sanctuary-dais" ? "bell-ringer" : undefined);
}

export function offerEncounter(state: GameState, monsterId: string, choiceId: string, source: "room" | "keeper" = "room"): GameState {
  if (state.phase !== "playing" || !monsterById(monsterId) || state.pendingEncounter) return state;
  return { ...state, pendingEncounter: { monsterId, choiceId, source, stage: "intro" } };
}

export function leavePendingEncounter(state: GameState): GameState {
  if (state.pendingEncounter?.stage !== "intro" || state.pendingDiscovery && state.pendingDiscovery.kind !== "encounter") return state;
  return { ...state, pendingEncounter: undefined, pendingDiscovery: undefined };
}

export function continueCombatDialogue(state: GameState): GameState {
  if (!state.combat?.dialogueQueue?.length) return state;
  const dialogueQueue = state.combat.dialogueQueue.slice(1);
  return { ...state, combat: { ...state.combat, dialogueQueue, dialogue: dialogueQueue[0], pauseReason: dialogueQueue.length ? state.combat.pauseReason : undefined } };
}

/** An introduction is saved before combat; its reward remains guarded until victory. */
export function beginPendingEncounter(state: GameState): GameState {
  const encounter = state.pendingEncounter;
  if (state.phase !== "playing" || encounter?.stage !== "intro"
    || state.pendingDiscovery && state.pendingDiscovery.kind !== "encounter") return state;
  const valid = encounter.source === "keeper"
    ? state.roomId === "winding-passages" && state.windingPassagesSolved && !state.defeatedMonsters.includes("keeper")
    : roomById(state.roomId)?.choices.some(choice => choice.id === encounter.choiceId)
      && (getChoiceEncounterMonster(encounter.choiceId) === encounter.monsterId
        || choiceEffects[encounter.choiceId]?.guard === encounter.monsterId);
  if (!valid) return state;
  return startCombat({
    ...state, pendingDiscovery: undefined, pendingEncounter: { ...encounter, stage: "combat" },
    discoveries: encounter.source === "room" ? [...new Set([...state.discoveries, encounter.choiceId])] : state.discoveries,
  }, encounter.monsterId);
}

export function startCombat(state: GameState, monsterId: string): GameState {
  const monster = monsterById(monsterId);
  if (!monster || state.phase === "dead" || state.phase === "ending") return state;
  const combat: Combat = {
    monsterId,
    enemyStamina: monster.stamina,
    enemyMaxStamina: monster.stamina,
    enemySkill: monster.skill,
    enemyPhase: "human",
    log: [`${monster.name} blocks your way. ${monster.description}`],
    luckyEdge: false,
    round: 0,
    dialogue: combatDialogue(monsterId, "human", "start"),
    dialogueQueue: [],
    dialogueMilestones: [],
    pauseReason: "The encounter begins.",
  };
  return { ...state, phase: "combat", combat, lastEvent: { type: "combat", message: `${monster.name} attacks.` } };
}

const BLACKTHORN_FALL_CLUE_ID = "blackthorn-fall";
const BLACKTHORN_DEFEAT_STORY = "The Ritual Chamber falls quiet. The House does not.";

function blackthornPostBossRewards(state: GameState): PendingDiscovery | undefined {
  const queued = state.pendingDiscovery
    ? [state.pendingDiscovery, ...(state.pendingDiscovery.following ?? [])]
    : [];
  const queuedClues = new Set(queued.map(reward => reward.clueId).filter(Boolean));
  const queuedItems = new Set(queued.map(reward => reward.itemId).filter(Boolean));
  const rewards: PendingDiscovery[] = [...queued];
  const fragment = getAuthoredFamilyFragmentMemoranda(BLACKTHORN_FALL_CLUE_ID);

  if (!state.clues.includes(BLACKTHORN_FALL_CLUE_ID) && !queuedClues.has(BLACKTHORN_FALL_CLUE_ID) && fragment) {
    rewards.push({
      kind: "fragment",
      title: "FAMILY FRAGMENT DISCOVERED",
      story: BLACKTHORN_DEFEAT_STORY,
      clueId: BLACKTHORN_FALL_CLUE_ID,
      journalKey: `clue:${BLACKTHORN_FALL_CLUE_ID}`,
      journalEntry: {
        title: fragment.title,
        text: fragment.text,
        category: "Family Fragments",
        clueId: BLACKTHORN_FALL_CLUE_ID,
      },
    });
  }

  if (!state.inventory.includes("true-eye") && !queuedItems.has("true-eye")) {
    rewards.push({
      kind: "item",
      title: "ITEM FOUND",
      story: BLACKTHORN_DEFEAT_STORY,
      itemId: "true-eye",
      rewardScore: 0,
    });
  }

  const flattened = rewards.map(({ following: _following, ...reward }) => reward);
  const [first, ...following] = flattened;
  return first ? { ...first, following: following.length ? following : undefined } : undefined;
}

function finishLordBlackthornDefeat(state: GameState): GameState {
  return updateAchievements({
    ...state,
    phase: "playing",
    ending: undefined,
    defeatedMonsters: [...new Set([...state.defeatedMonsters, "lord-blackthorn"])],
    combat: undefined,
    pendingDiscovery: blackthornPostBossRewards(state),
    lastEvent: { type: "combat", message: BLACKTHORN_DEFEAT_STORY },
  });
}

function legacyLordBlackthornEndingScore(state: GameState): number {
  const endingBonus = state.ending === "true" ? 1000 : 500;
  const fearBonus = state.fear <= 2 ? 300 : state.fear <= 4 ? 200 : state.fear <= 6 ? 100 : 0;
  return endingBonus + Math.max(0, state.stamina) * 10 + fearBonus;
}

function migrateLegacyLordBlackthornEnding(state: GameState): GameState {
  if (state.phase !== "ending" || !Array.isArray(state.defeatedMonsters)
    || !state.defeatedMonsters.includes("lord-blackthorn")) return state;
  const { ending: _ending, ...continuingState } = state;
  return {
    ...continuingState,
    phase: "playing",
    score: Math.max(0, state.score - legacyLordBlackthornEndingScore(state)),
    combat: undefined,
    pendingDiscovery: blackthornPostBossRewards(state),
    lastEvent: { type: "combat", message: BLACKTHORN_DEFEAT_STORY },
    whisper: undefined,
  };
}

function enemyHit(state: GameState, damage: number, monsterId: string, combat: Combat): GameState {
  const monster = monsterById(monsterId);
  const familySealProtection = monsterId === "lord-blackthorn" && state.inventory.includes("family-seal-ring");
  if (state.equippedArmor === "chainmail" && state.inventory.includes("chainmail")
    && (monsterId === "watcher" || monsterId === "bell-ringer")) {
    damage = Math.max(0, damage - 1);
    combat = { ...combat, log: [...combat.log, "The Chainmail turns part of the blow."] };
  }
  if (state.equippedArmor === "heavy-coat" && state.inventory.includes("heavy-coat")
    && Math.random() < 0.4) {
    damage = Math.max(0, damage - 1);
    combat = { ...combat, log: [...combat.log, "The Heavy Coat softens the blow."] };
  }
  if (familySealProtection) {
    damage = Math.max(0, damage - 1);
    combat = { ...combat, log: [...combat.log, "The Family Seal Ring lessens Lord Blackthorn's blow."] };
  }
  let next: GameState = {
    ...state,
    stamina: Math.max(0, state.stamina - damage),
    combat: {
      ...combat,
      enemyAttackResolved: true,
      log: [...combat.log, `${monster?.name ?? "The enemy"} strikes for ${damage} damage.`],
    },
    lastEvent: { type: "damage", message: `${monster?.name ?? "The enemy"} strikes for ${damage} damage.`, amount: damage, target: "player" },
  };
  if (monsterId === "hanging-lady" && Math.random() < 0.5) next = addFear(next, monster?.fearAttack ?? 2, "Her gaze finds the fear you buried.");
  else if (Math.random() < 0.16) {
    if (monsterId === "kindred" && state.inventory.includes("skull-ring")) {
      next = { ...next, combat: { ...next.combat!, log: [...next.combat!.log, "The Skull Ring holds the fear at bay."] } };
    } else {
      const fearDamage = Math.max(0, (monster?.fearAttack ?? 1) - (familySealProtection ? 1 : 0));
      if (fearDamage > 0) next = addFear(next, fearDamage, `${monster?.name ?? "The enemy"} draws close.`);
      else next = {
        ...next,
        combat: { ...next.combat!, log: [...next.combat!.log, "The Family Seal Ring turns aside Lord Blackthorn's fear."] },
      };
    }
  }
  if (next.combat?.enemyAttackResolved && next.lastEvent?.type === "fear") {
    next = { ...next, combat: { ...next.combat, enemyFearAttackResolved: true } };
  }
  if (next.stamina <= 0 && next.phase !== "dead") {
    return { ...next, phase: "dead", combat: undefined, deathWhisper: DEATH_WHISPERS[Math.floor(Math.random() * DEATH_WHISPERS.length)], lastEvent: { type: "death", message: "Your strength fails. The house closes around you." } };
  }
  return next;
}

function weaponDamageBonus(itemId: string, monsterId: string): number {
  const baseBonus: Record<string, number> = {
    "blackthorn-dagger": 1,
    "rusty-revolver": 3,
    "silver-crucifix": 0,
    lantern: -1,
    "kitchen-knife": 0,
    matchbox: 0,
  };
  return (baseBonus[itemId] ?? 0) + weaknessBonus(monsterId, itemId);
}

function resolveExchange(state: GameState, action: CombatAction, itemId?: string): GameState {
  if (state.phase !== "combat" || !state.combat) return state;
  const combat = state.combat;
  const monster = monsterById(combat.monsterId);
  if (!monster) return state;
  if (combat.monsterId === "lord-blackthorn" && !state.inventory.includes("blackthorn-dagger")) {
    return {
      ...state,
      phase: "dead",
      ending: "bad",
      endingsUnlocked: [...new Set([...state.endingsUnlocked, "bad" as const])],
      combat: undefined,
      deathWhisper: "The blade was closer than you believed.",
      lastEvent: { type: "death", message: "You were not ready. Lord Blackthorn cannot be harmed without the Blackthorn Dagger. The house closes around you." },
    };
  }
  if (action === "flee") {
    const escaped = { ...state, phase: "playing" as const, combat: undefined, pendingEncounter: undefined,
      windingPuzzleStage: state.roomId === "winding-passages" ? undefined : state.windingPuzzleStage };
    return addFear(escaped, 1, "You flee into the passage. Something follows.");
  }
  if (action === "luck") return testLuck(state);
  if (action === "item" && itemId?.endsWith("-potion")) return usePotion(state, itemId);
  let nextCombat: Combat = { ...combat, round: combat.round + 1 };
  let next = state;
  let damageBonus = 0;
  let variableKnifeDamage = false;
  let playerHits = false;
  let enemyHits = false;
  let playerRoll = state.skill + rollTwo();
  const enemyRoll = nextCombat.enemySkill + rollTwo();
  let attackMessage = "";
  if (monster.id === "butler" && action === "attack" && Math.random() < 0.22) {
    playerRoll -= 3;
    nextCombat.pauseReason = "His words leave you striking at a memory.";
    nextCombat.log = [...nextCombat.log, "Confusion: the Butler's voice reduces your attack strength by 3."];
  }
  nextCombat = {
    ...nextCombat,
    lastPlayerRoll: playerRoll,
    lastEnemyRoll: enemyRoll,
    luckyEdge: playerRoll < enemyRoll ? combat.luckyEdge : false,
  };

  if (action === "item") {
    if (!itemId || !state.inventory.includes(itemId)) return withEvent(state, "story", "You do not have that item.");
    const validWeapons = ["blackthorn-dagger", "rusty-revolver", "lantern", "silver-crucifix", "kitchen-knife", "matchbox"];
    if (!validWeapons.includes(itemId)) return withEvent(state, "story", "That item cannot harm this creature.");
    if (itemId === "rusty-revolver" && (state.itemCharges["rusty-revolver"] ?? 0) <= 0) {
      return withEvent(state, "combat", "The revolver clicks. Its single round is gone.");
    }
    if (!canUseCombatItem(state, itemId)) return withEvent(state, "story", "That object offers no opening here.");
    next = {
      ...state,
      usedItems: [...new Set([...state.usedItems, itemId])],
      itemCharges: itemId === "rusty-revolver"
        ? { ...state.itemCharges, [itemId]: Math.max(0, (state.itemCharges[itemId] ?? 0) - 1) }
        : state.itemCharges,
    };
    if (itemId === "matchbox") next = consumeItemUse(next, itemId);
    if (itemId === "rusty-revolver") next.usedItems = [...new Set([...next.usedItems, itemId])];
    damageBonus = weaponDamageBonus(itemId, monster.id);
    variableKnifeDamage = itemId === "kitchen-knife";
    attackMessage = itemId === "kitchen-knife" ? "The table knife finds its mark." : itemId === "blackthorn-dagger" ? "A silver slash throws sparks through the dark." :
      itemId === "rusty-revolver" ? "The revolver cracks. White flash, black smoke." :
        itemId === "lantern" ? "Holy fire bursts from the lantern." : itemId === "matchbox" ? "A sudden match flame scatters the wings." :
          "White light pours from the crucifix.";
    if (weaknessBonus(monster.id, itemId)) attackMessage += ` Its weakness is exposed. +${weaknessBonus(monster.id, itemId)} DAMAGE.`;
    playerRoll += 4;
  } else if (action === "attack" && state.equippedWeapon && state.inventory.includes(state.equippedWeapon)) {
    const weaponId = state.equippedWeapon;
    if (!(weaponId === "rusty-revolver" && (state.itemCharges[weaponId] ?? 0) <= 0)) {
      damageBonus = weaponDamageBonus(weaponId, monster.id);
      variableKnifeDamage = weaponId === "kitchen-knife";
      attackMessage = weaponId === "kitchen-knife" ? "The table knife finds its mark." : weaponId === "blackthorn-dagger" ? "A silver slash throws sparks through the dark." :
        weaponId === "rusty-revolver" ? "The revolver cracks. White flash, black smoke." :
          weaponId === "lantern" ? "Holy fire bursts from the lantern." : "White light pours from the crucifix.";
      if (weaknessBonus(monster.id, weaponId)) attackMessage += ` Its weakness is exposed. +${weaknessBonus(monster.id, weaponId)} DAMAGE.`;
      playerRoll += 2;
      if (weaponId === "rusty-revolver") {
        next = { ...state, itemCharges: { ...state.itemCharges, [weaponId]: Math.max(0, (state.itemCharges[weaponId] ?? 0) - 1) } };
      }
    }
  }
  if (monster.id === "keeper" && state.inventory.includes("keepers-tome")) {
    damageBonus += 2;
    attackMessage = attackMessage || "The Keeper’s Tome lends weight to your strike.";
  }

  const fortunate = Math.random() < 0.14 && rollTwo() <= Math.max(2, state.luck - Math.floor(state.fear / 3));
  let dodge = false;
  if (fortunate) {
    const opportunity = playerRoll >= enemyRoll && Math.random() < 0.2;
    const line = playerRoll < enemyRoll ? "LUCKY DODGE — the attack narrowly misses."
      : opportunity ? "LUCKY OPPORTUNITY — a weakness opens for your next strike." : "LUCKY STRIKE — a brief opening adds 1 damage.";
    next = updateAchievements({ ...next, luckSuccesses: next.luckSuccesses + 1, score: next.score + 25,
      lastLuck: { id: `combat-${monster.id}-${nextCombat.round}`, at: Date.now(), success: true, message: line } });
    nextCombat.pauseReason = line;
    if (playerRoll < enemyRoll) dodge = true;
    else if (opportunity) nextCombat.luckyEdge = true;
    else damageBonus += 1;
    nextCombat.log = [...nextCombat.log, line];
  }
  if (playerRoll >= enemyRoll) {
    playerHits = true;
    const baseDamage = variableKnifeDamage ? (Math.random() < 0.5 ? 3 : 1) : 2;
    const damage = baseDamage + damageBonus + (combat.luckyEdge ? 2 : 0);
    nextCombat.enemyStamina = Math.max(0, nextCombat.enemyStamina - damage);
    nextCombat.log = [...nextCombat.log, `${attackMessage ? `${attackMessage} ` : ""}You win the exchange. ${monster.name} loses ${damage} stamina.`];
    next = { ...next, score: next.score + (combat.luckyEdge ? 0 : 0) };
  } else {
    enemyHits = true;
    nextCombat.log = [...nextCombat.log, dodge ? "You slip beneath the attack. No stamina is lost." : `${monster.name} wins the exchange.`];
  }

  if (nextCombat.enemyStamina <= 0 && combat.monsterId === "lord-blackthorn" && nextCombat.enemyPhase === "human") {
    nextCombat.enemyPhase = "demon";
    nextCombat.enemySkill = monster.skill + 1;
    nextCombat.enemyStamina = 20;
    nextCombat.enemyMaxStamina = 20;
    nextCombat.log = [...nextCombat.log, "The human shape breaks open. The demon rises beneath it."];
    next = { ...next, combat: nextCombat, lastEvent: { type: "combat", message: "Lord Blackthorn reveals his demon form." } };
    if (!state.inventory.includes("blackthorn-dagger")) {
      return { ...next, phase: "dead", combat: undefined, deathWhisper: "The blade was closer than you believed.", lastEvent: { type: "death", message: "Your weapon cannot touch him. The manor takes its heir." } };
    }
  } else if (nextCombat.enemyStamina <= 0) {
    if (combat.monsterId === "lord-blackthorn") return finishLordBlackthornDefeat(next);
    const defeated = [...new Set([...state.defeatedMonsters, combat.monsterId])];
    const reward = 100;
    next = updateAchievements({ ...next, phase: "playing", combat: undefined, defeatedMonsters: defeated, score: next.score + reward });
    next = withEvent(next, "combat", `${monster.name} is defeated. +${reward} MONSTER DEFEAT`, reward);
    if (monsterIdNeedsFear(combat.monsterId)) next = addFear(next, 1, "The last of the creature's terror clings to you.");
    return maybeWhisper(next);
  }

  if (enemyHits && !dodge && next.phase !== "dead") {
    const damage = 2 + (monster.id === "shadow-hound" && Math.random() < 0.28 ? 2 : 0);
    next = enemyHit(next, damage, monster.id, nextCombat);
    nextCombat = next.combat ?? nextCombat;
    if (monster.id === "butler" && Math.random() < 0.24 && next.phase === "combat") {
      nextCombat.log = [...nextCombat.log, "The Butler's confusion turns the next strike into a question."];
    }
    if (monster.id === "bat-swarm" && Math.random() < 0.3 && next.phase === "combat") {
      next = enemyHit(next, 1, monster.id, nextCombat);
      nextCombat = next.combat ?? nextCombat;
    }
  } else if (playerHits && next.phase !== "dead") {
    next = { ...next, combat: nextCombat, lastEvent: { type: "damage", message: attackMessage || "Your strike lands.", amount: 2 + damageBonus, target: "enemy" } };
    return next;
  }
  if (next.phase === "dead") return next;
  next = { ...next, combat: nextCombat };
  return maybeWhisper(next);
}

function monsterIdNeedsFear(id: string) {
  return id === "hanging-lady";
}

export function testLuck(state: GameState): GameState {
  if (state.phase !== "playing") return withEvent(state, "story", "Fortune moves unseen between combat exchanges.");
  const candidates = availableLuckEvents(state.roomId, state.luckEventsSeen ?? [], state.inventory, state.clues);
  const event = state.pendingLuck
    ? LUCK_ENCOUNTERS.find(entry => entry.id === state.pendingLuck?.id && entry.room === state.roomId)
    : candidates[Math.floor(Math.random() * candidates.length)];
  if (!event || (!event.repeatable && (state.luckEventsSeen ?? []).includes(event.id))) return withEvent(state, "story", "Nothing here tempts fate again. The Manor keeps its remaining secrets.");
  const success = rollTwo() <= Math.max(2, state.luck - Math.floor(state.fear / 3));
  let next: GameState = { ...state, pendingLuck: undefined, luck: Math.max(0, state.luck - 1),
    luckEventsSeen: event.repeatable ? (state.luckEventsSeen ?? []) : [...(state.luckEventsSeen ?? []), event.id],
    lastLuck: { id: event.id, at: Date.now(), success, message: `${success ? "LUCK IS ON YOUR SIDE" : "MISFORTUNE FOLLOWS YOU"} — ${event.story} ${success ? event.success : event.failure}` } };
  if (success) {
    next.luckSuccesses += 1;
    next.score += 25 + (event.secret ? 1 : 0);
    const rewardItem = event.item ?? (event.randomPotionTable ? drawRandomPotion() : undefined);
    if (rewardItem && (isConsumableItem(rewardItem) || !next.inventory.includes(rewardItem))) {
      const isNewItem = !next.inventory.includes(rewardItem);
      next.inventory = isNewItem ? [...next.inventory, rewardItem] : next.inventory;
      if (isConsumableItem(rewardItem)) {
        const addedCharges = rewardItem === "matchbox" ? 7 : 1;
        const currentCharges = isNewItem ? 0 : next.itemCharges[rewardItem] ?? (rewardItem === "matchbox" ? 7 : 1);
        next.itemCharges = {
          ...next.itemCharges,
          [rewardItem]: currentCharges + addedCharges,
        };
      }
      if (isNewItem) next = autoEquipNewItem(next, rewardItem);
      if (isNewItem) next.score += 100;
    }
    if (event.clue) next.clues = [...new Set([...next.clues, event.clue])];
    return updateAchievements(withEvent(next, "luck", `${next.lastLuck!.message}${event.secret ? " +1 HOUSE SCORE" : ""}. +25 LUCK`, 25 + (event.secret ? 1 : 0)));
  }
  const damage = (event.damage ?? 0) + (state.fear >= 7 && event.damage ? 1 : 0);
  next.stamina = Math.max(0, next.stamina - damage);
  if (event.clueOnFailure) next.clues = [...new Set([...next.clues, event.clueOnFailure])];
  const cause = `${next.lastLuck!.message}${damage ? ` −${damage} STAMINA.` : ""}`;
  if (event.fear) next = addFear(next, event.fear + (state.fear >= 7 ? 1 : 0), cause);
  else next = withEvent(next, "misfortune", cause);
  if (next.stamina <= 0 && next.phase !== "dead") next = { ...next, phase: "dead", combat: undefined, deathWhisper: "The storm remembers.", lastEvent: { type: "death", message: cause } };
  return next;
}

export function queueLuckEncounter(state: GameState): GameState {
  if (state.pendingLuck || state.pendingDiscovery) return state;
  const candidates = availableLuckEvents(state.roomId, state.luckEventsSeen ?? [], state.inventory, state.clues);
  const event = candidates[Math.floor(Math.random() * candidates.length)];
  return event ? { ...state, pendingLuck: { id: event.id, title: event.title, story: event.story } } : state;
}

const POTIONS: Record<string, { name: string; description: string }> = {
  "clear-potion": { name: "Holy Water", description: "Reduces Fear by 1. Lord Blackthorn recoils from it while you carry the Dagger." },
  "blue-potion": { name: "Blessed Elixir", description: "Increases Skill by 1." },
  "green-potion": { name: "Alchemy Potion", description: "Restores 4 Stamina." },
  "purple-potion": { name: "Chaos Potion", description: "Unpredictable: +4 Stamina, +2 Skill, +1 Luck, −1 Fear, or −1 Stamina, −1 Skill, −1 Luck, +1 Fear." },
};
export function getDisplayItem(state: GameState, id: string): { id: string; name: string; description: string } | undefined {
  const item = getItem(id);
  return item && (state.identifiedPotions ?? []).includes(id) && POTIONS[id] ? { ...item, ...POTIONS[id] } : item;
}
export function canUseCombatItem(state: GameState, id: string): boolean {
  if (!hasUsableItem(state.inventory, state.itemCharges, id)) return false;
  if (POTIONS[id]) return (state.itemCharges[id] ?? 1) > 0;
  if (id === "matchbox") return state.combat?.monsterId === "bat-swarm" && (state.itemCharges[id] ?? 7) > 0;
  return ["blackthorn-dagger", "kitchen-knife", "lantern", "silver-crucifix"].includes(id)
    || id === "rusty-revolver" && (state.itemCharges[id] ?? 0) > 0;
}
export function usePotion(state: GameState, id: string): GameState {
  if (!POTIONS[id] || !state.inventory.includes(id) || (state.itemCharges[id] ?? 1) <= 0 || !["playing", "combat"].includes(state.phase)) return withEvent(state, "story", "The vial is empty.");
  let next: GameState = consumeItemUse({
    ...state,
    usedItems: [...new Set([...state.usedItems, id])],
    identifiedPotions: [...new Set([...(state.identifiedPotions ?? []), id])],
  }, id);
  let effect = id === "clear-potion" ? 3 : id === "blue-potion" ? 8 : id === "green-potion" ? 9 : Math.floor(Math.random() * 8);
  if (effect === 0) next.stamina = Math.min(next.maxStamina ?? 25, next.stamina + 4);
  if (effect === 1) next.skill = Math.min(next.maxSkill ?? 10, next.skill + 2);
  if (effect === 2) next.luck += 1;
  if (effect === 3) next.fear = Math.max(0, next.fear - 1);
  if (effect === 4) next.stamina = Math.max(0, next.stamina - 1);
  if (effect === 5) next.skill = Math.max(0, next.skill - 1);
  if (effect === 6) next.luck = Math.max(0, next.luck - 1);
  if (effect === 7) next = addFear(next, 1, "The draught tastes of a memory that is not yours.");
  if (effect === 8) next.skill = Math.min(next.maxSkill ?? 10, next.skill + 1);
  if (effect === 9) next.stamina = Math.min(next.maxStamina ?? 25, next.stamina + 4);
  const labels = ["+4 STAMINA", "+2 SKILL", "+1 LUCK", "−1 FEAR", "−1 STAMINA", "−1 SKILL", "−1 LUCK", "+1 FEAR", "+1 SKILL", "+4 STAMINA"];
  const actualEffect = effect === 3 && state.fear === 0 ? "Fear is already quiet" : labels[effect];
  const message = `You recognise ${POTIONS[id]!.name}. ${actualEffect}.`;
  if (next.combat) {
    const damage = id === "clear-potion" && next.combat.monsterId === "lord-blackthorn" && next.inventory.includes("blackthorn-dagger") ? 1 : 0;
    next.combat = { ...next.combat, round: next.combat.round + (damage ? 1 : 0), enemyStamina: Math.max(0, next.combat.enemyStamina - damage),
      pauseReason: message, outcome: { heading: POTIONS[id]!.name.toUpperCase(), detail: message, playerDamage: Math.max(0, state.stamina - next.stamina), enemyDamage: damage },
      log: [...next.combat.log, `${message}${damage ? " The demon's blood recoils. +1 DAMAGE." : ""}`] };
  }
  if (next.stamina <= 0) return { ...next, phase: "dead", combat: undefined, deathWhisper: "The crimson eye still waits.", lastEvent: { type: "death", message } };
  return next.phase === "dead" ? next : withEvent(next, "item", message);
}

export function combatTurn(state: GameState, action: CombatAction, itemId?: string): GameState {
  const before = state.combat;
  if (!before || state.phase !== "combat") return state;
  if (before.dialogueQueue?.length) return state;
  // Start a fresh exchange record; milestones persist, pauses do not.
  let next = resolveExchange({ ...state, combat: {
    ...before, pauseReason: undefined, outcome: undefined, lastEnemyAttackType: undefined,
    lastBlackthornTransformedAttack: undefined, lastKindredAttackPresentation: undefined,
    enemyAttackResolved: undefined, enemyFearAttackResolved: undefined,
  } }, action, itemId);
  if (next.combat?.enemyStamina === 0) {
    if (before.monsterId === "lord-blackthorn" && before.enemyPhase === "human") next = {
      ...next, combat: { ...next.combat, enemyPhase: "demon", enemyMaxStamina: 20, enemyStamina: 20, enemySkill: getMonster(before.monsterId)!.skill + 1 } };
    else {
      if (before.monsterId === "lord-blackthorn") next = finishLordBlackthornDefeat(next);
      else next = updateAchievements({ ...next, phase: "playing", combat: undefined,
        defeatedMonsters: [...new Set([...next.defeatedMonsters, before.monsterId])], score: next.score + 100 });
      if (before.monsterId !== "lord-blackthorn") next = withEvent(next, "combat", `${getMonster(before.monsterId)?.name} is defeated. +100 MONSTER DEFEAT`);
    }
  }
  const phaseChanged = next.combat && next.combat.enemyPhase !== before.enemyPhase;
  const won = action !== "flee" && !next.combat && next.defeatedMonsters.includes(before.monsterId)
    && (next.phase === "playing" || next.phase === "ending" || next.phase === "dead" && !state.defeatedMonsters.includes(before.monsterId));
  const endingHp = phaseChanged || won ? 0 : next.combat?.enemyStamina ?? before.enemyStamina;
  const milestones = [...(before.dialogueMilestones ?? [])];
  const lines: string[] = [];
  const thresholds = before.monsterId === "lord-blackthorn" && before.enemyPhase === "demon"
    ? [["three-quarter", 0.75], ["half", 0.5], ["quarter", 0.25]] as const
    : [["half", 0.5], ["quarter", 0.25]] as const;
  for (const [stage, fraction] of thresholds) {
    const key = `${before.enemyPhase}:${stage}`;
    if (!won && !phaseChanged && next.phase === "combat" && endingHp > 0
      && endingHp <= (before.enemyMaxStamina ?? (before.enemyPhase === "demon" ? 20 : getMonster(before.monsterId)!.stamina)) * fraction && !milestones.includes(key)) {
      milestones.push(key);
      const line = combatDialogue(before.monsterId, before.enemyPhase, stage);
      if (line) lines.push(line);
    }
  }
  if (phaseChanged) lines.push(combatDialogue(before.monsterId, "demon", "start"));
  if (won) {
    next.combatVictoryCount = (state.combatVictoryCount ?? 0) + 1;
    next.lastCombatDialogue = before.monsterId === "lord-blackthorn"
      ? Math.random() < 0.1 ? "The Door..." : "I was too late..."
      : combatDialogue(before.monsterId, before.enemyPhase, "defeat");
    if (next.phase === "dead") next.lastEvent = { type: "death", message: `${next.lastEvent?.message ?? ""}\n${next.lastCombatDialogue}` };
    const encounter = state.pendingEncounter;
    if (next.phase === "playing" && encounter?.stage === "combat" && encounter.monsterId === before.monsterId) {
      next = { ...next, pendingEncounter: undefined };
      if (!encounter.source) next = interact(next, encounter.choiceId);
      else if (encounter.source === "room") next = { ...next, discoveries: [...new Set([...next.discoveries, encounter.choiceId])] };
      else if (encounter.source === "winding") {
        const potionId = drawRandomPotion();
        const available = WINDING_EQUIPMENT.filter(id => !next.inventory.includes(id));
        const equipment = available.length && Math.random() < 0.2 ? available[Math.floor(Math.random() * available.length)] : undefined;
        next = { ...next, windingPuzzleStage: undefined, pendingDiscovery: {
          kind: "item", title: "ITEM FOUND", itemId: potionId, itemQuantity: 1, rewardScore: 0,
          story: "Among what remains, an intact vial catches your eye.",
          following: equipment ? [{ kind: "item", title: "ITEM FOUND", itemId: equipment, rewardScore: 0, story: "Something else remains in the passage." }] : undefined,
        } };
      }
      const requiredItem = roomById(state.roomId)?.choices.find(choice => choice.id === encounter.choiceId)?.requires;
      next = consumeRequiredItem(next, requiredItem);
    }
  }
  if (next.combat) {
    const enemyDamage = Math.max(0, before.enemyStamina - endingHp);
    const playerDamage = Math.max(0, state.stamina - next.stamina);
    const fortunate = next.lastLuck !== state.lastLuck && next.lastLuck?.success;
    const heading = fortunate && next.lastLuck?.message.includes("DODGE") ? "LUCKY DODGE"
      : fortunate && next.lastLuck?.message.includes("STRIKE") ? "CRITICAL STRIKE"
        : enemyDamage > 0 ? "YOU WIN THE EXCHANGE" : playerDamage > 0 ? `${getMonster(before.monsterId)?.name.toUpperCase()} WINS THE EXCHANGE` : "THE EXCHANGE BREAKS";
    next.combat = { ...next.combat, dialogueMilestones: milestones,
      dialogueQueue: lines,
      dialogue: lines.length ? lines.join("\n") : before.dialogue,
      pauseReason: lines.length ? "The enemy's story interrupts the battle." : next.fear > state.fear ? "The Manor has noticed your fear." : next.combat.pauseReason,
      outcome: next.combat.outcome ?? { heading, detail: next.lastEvent?.message ?? "", enemyDamage, playerDamage, critical: Boolean(fortunate), luck: fortunate ? next.lastLuck?.message : undefined },
      log: [...next.combat.log, ...lines, ...(next.combat.round > before.round && next.combat.round % 3 === 0 ? [COMBAT_ATMOSPHERE[Math.floor(Math.random() * COMBAT_ATMOSPHERE.length)]!] : [])].slice(-35) };
  }
  if (next.combat?.enemyAttackResolved) {
    const transformedBlackthorn = next.combat.monsterId === "lord-blackthorn" && next.combat.enemyPhase === "demon";
    const kindred = next.combat.monsterId === "kindred";
    const transformedAttack = transformedBlackthorn ? blackthornTransformedAttackForRoll(Math.random()) : undefined;
    const kindredAttack = kindred ? kindredAttackPresentationForRoll(Math.random()) : undefined;
    const attackType: EnemyAttackKind = transformedBlackthorn ? "special"
      : kindredAttack === "critical-fear" ? "critical"
        : kindredAttack === "interred" || kindredAttack === "remembered" ? "special"
          : kindredAttack === "standard" ? "standard" : enemyAttackKindForMonsterRoll(next.combat.monsterId, Math.random());
    const { enemyAttackResolved: _enemyAttackResolved, ...combatWithoutMarker } = next.combat;
    const monsterName = getMonster(before.monsterId)?.name ?? "The enemy";
    const transformedAttackNames: Record<BlackthornTransformedAttack, string> = {
      "void-meteor": "Void Meteor",
      "falling-star": "Falling Star",
      "solar-rupture": "Solar Rupture",
    };
    const kindredAttackNames: Partial<Record<KindredAttackPresentation, string>> = {
      interred: "The Interred",
      remembered: "The Remembered",
      "critical-fear": "The Interred and the Remembered strike together.",
    };
    next.combat = {
      ...combatWithoutMarker,
      lastEnemyAttackType: attackType,
      ...(transformedAttack ? { lastBlackthornTransformedAttack: transformedAttack } : {}),
      ...(kindredAttack ? { lastKindredAttackPresentation: kindredAttack } : {}),
      log: transformedAttack
        ? [...combatWithoutMarker.log, `${monsterName} unleashes ${transformedAttackNames[transformedAttack]}.`]
        : kindredAttack && kindredAttackNames[kindredAttack]
          ? [...combatWithoutMarker.log, `${monsterName}: ${kindredAttackNames[kindredAttack]}`]
        : attackType === "standard" ? combatWithoutMarker.log : [
        ...combatWithoutMarker.log,
        attackType === "critical"
          ? `${monsterName} lands a critical attack!`
          : `${monsterName} unleashes a special attack.`,
      ],
    };
  }
  return next;
}

export function saveGame(state: GameState): boolean {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(reconcileLeads(state)));
    const meta = readMeta();
    localStorage.setItem(META_KEY, JSON.stringify({ achievements: [...new Set([...meta.achievements, ...state.achievements])],
      endingsUnlocked: [...new Set([...meta.endingsUnlocked, ...state.endingsUnlocked])],
      identifiedPotions: [...new Set([...meta.identifiedPotions, ...(state.identifiedPotions ?? [])])] }));
    return true;
  } catch {
    return false;
  }
}

export function loadGame(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || typeof parsed.username !== "string" || !roomById(parsed.roomId) || !Array.isArray(parsed.inventory)) return null;
    const itemCharges: Record<string, number> = { matchbox: 7, "rusty-revolver": 1, ...(parsed.itemCharges ?? {}) };
    const inventory = parsed.inventory.filter(id => {
      if (!isConsumableItem(id)) return true;
      itemCharges[id] ??= id === "matchbox" ? 7 : 1;
      if (itemCharges[id]! > 0) return true;
      delete itemCharges[id];
      return false;
    });
    const migrated = migrateLegacyLordBlackthornEnding(migrateInvestigationJournal({
      ...parsed,
      inventory,
      discoveries: [...new Set([
        ...(Array.isArray(parsed.discoveries) ? parsed.discoveries : []),
        ...((parsed.roomEventFlags ?? []).includes("caretaker-sighting-1") ? ["ancient-entrance-upper-walkways"] : []),
      ])],
      usedItems: Array.isArray(parsed.usedItems) ? parsed.usedItems : [],
      itemCharges,
      equippedWeapon: parsed.equippedWeapon === null ? null : parsed.equippedWeapon && inventory.includes(parsed.equippedWeapon)
        && isWeaponItem(parsed.equippedWeapon)
        ? parsed.equippedWeapon
        : inventory.find(isWeaponItem),
      equippedArmor: parsed.equippedArmor === null ? null : parsed.equippedArmor && inventory.includes(parsed.equippedArmor)
        && isArmorItem(parsed.equippedArmor)
        ? parsed.equippedArmor
        : inventory.find(isArmorItem),
      maxStamina: Number.isFinite(parsed.maxStamina) ? parsed.maxStamina : Math.max(25, parsed.stamina),
      maxSkill: Number.isFinite(parsed.maxSkill) ? parsed.maxSkill : Math.max(10, parsed.skill),
      whisperCount: Number.isFinite(parsed.whisperCount) ? parsed.whisperCount : 0,
      identifiedPotions: [...new Set([...readMeta().identifiedPotions, ...(parsed.identifiedPotions ?? [])])],
      luckEventsSeen: Array.isArray(parsed.luckEventsSeen) ? parsed.luckEventsSeen : [],
      knownLockedChoices: Array.isArray(parsed.knownLockedChoices) ? parsed.knownLockedChoices : [],
      collapsedRooms: Array.isArray(parsed.collapsedRooms)
        ? [...new Set(parsed.collapsedRooms.filter(id =>
          (id === "keepers-chamber" && (parsed.inventory.includes("unknown-key")
            || parsed.roomEventFlags?.includes("keepers-chamber-collapsed")))
          || !(MYSTERIOUS_ROOM_COLLAPSE_ROOM_IDS as readonly string[]).includes(id)))]
        : [],
      roomEventFlags: Array.isArray(parsed.roomEventFlags) ? parsed.roomEventFlags : [],
      windingPassagesSolved: parsed.windingPassagesSolved === true,
      windingPuzzleStage: parsed.windingPuzzleStage === 0 || parsed.windingPuzzleStage === 1 || parsed.windingPuzzleStage === 2
        ? parsed.windingPuzzleStage : undefined,
      mysteriousRoomEntered: parsed.mysteriousRoomEntered === true || parsed.roomId === "mysterious-room",
      memorandaNewEntryIds: Array.isArray(parsed.memorandaNewEntryIds) ? parsed.memorandaNewEntryIds : [],
      pocketsNewItemIds: Array.isArray(parsed.pocketsNewItemIds) ? parsed.pocketsNewItemIds : [],
      investigationProgress: parsed.investigationProgress ?? {},
      journalEntries: parsed.journalEntries ?? {},
      // Retain an ongoing fight's saved HP. Missing maxima belong to legacy fights,
      // whose human Blackthorn phase used six HP; new fights use the current definition.
      combat: parsed.combat ? { ...parsed.combat, enemyMaxStamina: parsed.combat.enemyMaxStamina ?? (parsed.combat.enemyPhase === "demon" ? 20 : parsed.combat.monsterId === "lord-blackthorn" ? 6 : getMonster(parsed.combat.monsterId)?.stamina ?? parsed.combat.enemyStamina),
        dialogueMilestones: parsed.combat.dialogueMilestones ?? [], dialogue: parsed.combat.dialogue ?? combatDialogue(parsed.combat.monsterId, parsed.combat.enemyPhase, "start") } : undefined,
    }));
    return reconcileLeads(reconcileExpansionJournal({
      ...migrated,
      pendingDiscovery: migratePendingDiscoveryPresentation(migrated.pendingDiscovery, Boolean(migrated.pendingLuck)),
    }));
  } catch {
    return null;
  }
}

export function getLeaderboard(): LeaderboardEntry[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(LEADERBOARD_KEY) || "[]");
    return Array.isArray(parsed) ? parsed.slice(0, 10) : [];
  } catch {
    return [];
  }
}

export function submitScore(state: GameState, ending: Ending = state.ending ?? "bad"): LeaderboardEntry[] {
  const duration = Math.max(1, Math.floor((Date.now() - state.startedAt) / 1000));
  const entry: LeaderboardEntry = {
    username: state.username,
    score: state.score,
    ending: ending === "true" ? "True Ending" : ending === "good" ? "Escaped" : "Lost to the House",
    time: `${Math.floor(duration / 60)}:${String(duration % 60).padStart(2, "0")}`,
    fear: state.fear,
    monstersDefeated: state.defeatedMonsters.length,
  };
  const result = [...getLeaderboard(), entry].sort((a, b) => b.score - a.score || a.fear - b.fear).slice(0, 10);
  try {
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(result));
    const meta = readMeta();
    localStorage.setItem(META_KEY, JSON.stringify({
      achievements: [...new Set([...meta.achievements, ...state.achievements])],
      endingsUnlocked: [...new Set([...meta.endingsUnlocked, ...state.endingsUnlocked])],
      identifiedPotions: [...new Set([...meta.identifiedPotions, ...(state.identifiedPotions ?? [])])],
    }));
  } catch {
    // A full browser store should not prevent the current ending from appearing.
  }
  return result;
}

export function getItem(itemId: string): { id: string; name: string; description: string } | undefined {
  return itemById(itemId) ?? ITEMS.find((item) => item.id === itemId);
}

export function getMonster(monsterId: string) {
  return monsterById(monsterId);
}
