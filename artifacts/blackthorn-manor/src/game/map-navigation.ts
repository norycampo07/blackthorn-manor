import { ROOMS, type Room } from "./content";
import {
  getChoicePrimaryOutcome,
  getChoiceReward,
  isExitAvailable,
  type GameState,
} from "./engine";
import { investigationsForRoom } from "./investigations";

export type MapRoomGroup = {
  id: string;
  title: string;
  rooms: Room[];
};

export type ProgressiveMapDrawer = {
  regions: MapRoomGroup[];
  unmappedExits: Room[];
  unmappedCurrentRoom: boolean;
};

// Preserve the existing room order used to break ties on the local Interactive Map.
const MAP_ROOM_GROUPS: { id: string; title: string; roomIds: string[] }[] = [
  {
    id: "entry-halls",
    title: "Entry & Halls",
    roomIds: ["front-gate", "entrance-hall", "grand-staircase", "barricaded-hall"],
  },
  {
    id: "public-rooms",
    title: "Public & Performance",
    roomIds: ["dining-room", "grand-ballroom", "music-room"],
  },
  {
    id: "household-records",
    title: "Household & Records",
    roomIds: ["library", "kitchen", "servant-corridor", "butlers-office", "archives"],
  },
  {
    id: "family-rooms",
    title: "Family Rooms & Collections",
    roomIds: ["master-bedroom", "nursery", "guest-suite", "portrait-gallery", "trophy-room", "tower-observatory"],
  },
  {
    id: "estate-grounds",
    title: "Estate Grounds",
    roomIds: ["winter-garden", "boathouse"],
  },
  {
    id: "sacred-depths",
    title: "Sacred & Below",
    roomIds: ["chapel", "cellar", "secret-tunnel", "hidden-passage", "ritual-chamber"],
  },
  {
    id: "original-manor",
    title: "Original Manor",
    roomIds: [
      "ancient-entrance", "stone-halls", "keepers-chamber", "foundations", "ancient-well",
      "crypts-and-catacombs", "keepers-enclave", "sanctuary", "winding-passages", "mysterious-room",
    ],
  },
];

const MAP_DRAWER_REGIONS: { id: string; title: string; roomIds: string[] }[] = [
  {
    id: "blackthorn-wing",
    title: "Blackthorn Wing",
    roomIds: [
      "front-gate", "entrance-hall", "grand-staircase", "dining-room", "grand-ballroom", "music-room",
      "library", "kitchen", "servant-corridor", "butlers-office", "archives", "master-bedroom",
      "nursery", "guest-suite", "portrait-gallery", "chapel",
    ],
  },
  {
    id: "original-manor",
    title: "Original Manor",
    roomIds: [
      "ancient-entrance", "stone-halls", "keepers-chamber", "foundations", "ancient-well",
      "crypts-and-catacombs", "keepers-enclave", "sanctuary", "winding-passages", "mysterious-room",
    ],
  },
  {
    id: "decline-wing",
    title: "Decline Wing",
    roomIds: ["trophy-room", "hidden-passage", "barricaded-hall"],
  },
  {
    id: "estate-grounds",
    title: "Estate Grounds",
    roomIds: ["winter-garden", "boathouse"],
  },
  {
    id: "below-the-manor",
    title: "Below the Manor",
    roomIds: ["cellar", "secret-tunnel", "ritual-chamber"],
  },
];

// Keep future-only rooms out of the full drawer even if older saves visited them.
const MAP_DRAWER_EXCLUDED_ROOMS = new Set(["tower-observatory"]);

/** Keep the Map Drawer tied to what this save has learned, not the full room registry. */
export function isMapDrawerRoomDiscovered(state: GameState, roomId: string): boolean {
  if (MAP_DRAWER_EXCLUDED_ROOMS.has(roomId)) return false;
  if (state.roomId === roomId || (state.visitedRooms ?? []).includes(roomId)) return true;

  // These existing progression records already mark when a concealed route is found.
  if (roomId === "secret-tunnel" && (state.clues ?? []).includes("hollow-library-wall")) return true;
  if (roomId === "keepers-chamber" && (state.discoveries ?? []).includes("keeper-chamber-opened")) return true;
  if (roomId === "hidden-passage" && (state.discoveries ?? []).includes("hidden-passage-unlocked")) return true;
  if (roomId === "ritual-chamber" && (state.discoveries ?? []).includes("sanctuary-stone-slab")) return true;
  if (roomId === "ritual-chamber" && state.windingPassagesSolved) return true;
  if (roomId === "mysterious-room" && state.windingPassagesSolved
    && state.defeatedMonsters.includes("keeper") && state.inventory.includes("true-eye")) return true;
  return false;
}

export function getProgressiveMapDrawer(state: GameState, rooms: readonly Room[] = ROOMS): ProgressiveMapDrawer {
  const byId = new Map(rooms.map(room => [room.id, room]));
  const assigned = new Set(MAP_DRAWER_REGIONS.flatMap(region => region.roomIds));
  const regions = MAP_DRAWER_REGIONS.flatMap(region => {
    const knownRooms = region.roomIds.flatMap(id => {
      const room = byId.get(id);
      return room && isMapDrawerRoomDiscovered(state, id) ? [room] : [];
    });
    return knownRooms.length ? [{ id: region.id, title: region.title, rooms: knownRooms }] : [];
  });

  // Newly added, visited rooms remain findable while their permanent region is being assigned.
  const otherKnownRooms = rooms.filter(room => !assigned.has(room.id) && isMapDrawerRoomDiscovered(state, room.id));
  if (otherKnownRooms.length) {
    regions.push({ id: "discovered-places", title: "Discovered Places", rooms: otherKnownRooms });
  }

  const current = byId.get(state.roomId);
  const unmappedExits = (current?.exits ?? [])
    .map(id => byId.get(id))
    .filter((room): room is Room => Boolean(room)
      && !MAP_DRAWER_EXCLUDED_ROOMS.has(room!.id)
      && !isMapDrawerRoomDiscovered(state, room!.id)
      && isExitAvailable(state, room!.id));

  return {
    regions,
    unmappedExits,
    unmappedCurrentRoom: MAP_DRAWER_EXCLUDED_ROOMS.has(state.roomId),
  };
}

/** Stable architectural order for local-map exit prioritization, independent of registry order. */
export function getMapRoomGroups(rooms: readonly Room[] = ROOMS): MapRoomGroup[] {
  const byId = new Map(rooms.map(room => [room.id, room]));
  const used = new Set<string>();
  const groups = MAP_ROOM_GROUPS.flatMap(group => {
    const groupedRooms = group.roomIds.flatMap(id => {
      const room = byId.get(id);
      if (!room) return [];
      used.add(id);
      return [room];
    });
    return groupedRooms.length ? [{ id: group.id, title: group.title, rooms: groupedRooms }] : [];
  });
  const ungrouped = rooms.filter(room => !used.has(room.id));
  if (ungrouped.length) groups.push({ id: "other-rooms", title: "Other Rooms", rooms: [...ungrouped] });
  return groups;
}

const PROGRESSION_ROUTES: Record<string, string[]> = {
  "entrance-hall": ["grand-staircase"],
  "servant-corridor": ["butlers-office"],
  archives: ["trophy-room"],
  library: ["secret-tunnel"],
  cellar: ["secret-tunnel"],
  "trophy-room": ["hidden-passage"],
  "winding-passages": ["mysterious-room"],
};

// These connections primarily lead back through an already explored area.
// They remain available in overflow and are promoted automatically if no other
// eligible exit exists.
const RETURN_ROUTES: Record<string, string[]> = {
  "entrance-hall": ["front-gate"],
  "servant-corridor": ["entrance-hall"],
};

const HUB_ROOMS = new Set(["archives"]);

function hasUnfinishedInvestigation(state: GameState, room: Room): boolean {
  return investigationsForRoom(room.id).some(scene => {
    const progress = state.investigationProgress?.[scene.id] ?? [];
    return scene.hotspots.some(hotspot => {
      if (progress.includes(hotspot.id)) return false;
      if (hotspot.itemId && state.inventory.includes(hotspot.itemId)) return false;
      if (hotspot.clueId && state.clues.includes(hotspot.clueId)) return false;
      if (hotspot.discoveryId && state.discoveries.includes(hotspot.discoveryId)) return false;
      return !hotspot.journal || !state.journalEntries?.[`${scene.id}:${hotspot.id}`];
    });
  });
}

function hasUnfinishedImportantChoice(state: GameState, room: Room): boolean {
  return room.choices.some(choice => {
    if (state.discoveries.includes(choice.id)) return false;
    if (choice.requires && !state.inventory.includes(choice.requires)) return false;

    const reward = getChoiceReward(choice.id);
    if (reward.itemId && !state.inventory.includes(reward.itemId)) return true;
    if (reward.clueId && !state.clues.includes(reward.clueId)) return true;

    const outcome = getChoicePrimaryOutcome(choice.id);
    if (outcome.kind === "encounter" && outcome.id && !state.defeatedMonsters.includes(outcome.id)) return true;
    if (outcome.kind === "fragment" && outcome.id && !state.clues.includes(outcome.id)) return true;
    return choice.once === true;
  });
}

function isHubOrConnector(room: Room): boolean {
  return HUB_ROOMS.has(room.id) || room.exits.length >= 4;
}

function isProgressionRoute(from: string, to: string): boolean {
  return PROGRESSION_ROUTES[from]?.includes(to) ?? false;
}

function isReturnRoute(from: string, to: string): boolean {
  return RETURN_ROUTES[from]?.includes(to) ?? false;
}

function roomOrderIndex(): Map<string, number> {
  return new Map(getMapRoomGroups().flatMap(group => group.rooms).map((room, index) => [room.id, index]));
}

/** Sort eligible exits by gameplay value, then stable architectural order. */
export function prioritizeMapExits(state: GameState, currentRoom: Room): Room[] {
  const order = roomOrderIndex();
  return currentRoom.exits
    .map(id => ROOMS.find(room => room.id === id))
    .filter((room): room is Room => Boolean(room)
      && (isExitAvailable(state, room!.id) || state.visitedRooms.includes(room!.id)))
    .sort((a, b) => {
      const aVisited = state.visitedRooms.includes(a.id);
      const bVisited = state.visitedRooms.includes(b.id);
      const aReturn = isReturnRoute(currentRoom.id, a.id) && aVisited;
      const bReturn = isReturnRoute(currentRoom.id, b.id) && bVisited;
      const aUnfinished = hasUnfinishedInvestigation(state, a) || hasUnfinishedImportantChoice(state, a);
      const bUnfinished = hasUnfinishedInvestigation(state, b) || hasUnfinishedImportantChoice(state, b);
      const aPriority = aReturn ? 4
        : !aVisited && isProgressionRoute(currentRoom.id, a.id) ? 0
          : !aVisited && isHubOrConnector(a) ? 1
            : aUnfinished ? 2
              : aVisited ? 4 : 3;
      const bPriority = bReturn ? 4
        : !bVisited && isProgressionRoute(currentRoom.id, b.id) ? 0
          : !bVisited && isHubOrConnector(b) ? 1
            : bUnfinished ? 2
              : bVisited ? 4 : 3;
      return aPriority - bPriority
        || (order.get(a.id) ?? Number.MAX_SAFE_INTEGER) - (order.get(b.id) ?? Number.MAX_SAFE_INTEGER);
    });
}

export const LOCAL_MAP_EXIT_LIMIT = 4;

export function getLocalMapExits(state: GameState, currentRoom: Room) {
  const ranked = prioritizeMapExits(state, currentRoom);
  return {
    visible: ranked.slice(0, LOCAL_MAP_EXIT_LIMIT),
    additional: ranked.slice(LOCAL_MAP_EXIT_LIMIT),
  };
}
