import assert from "node:assert/strict";
import test from "node:test";
import { ROOMS } from "./content";
import { createGame, loadGame, saveGame, type GameState } from "./engine";
import {
  getLocalMapExits,
  getMapRoomGroups,
  getProgressiveMapDrawer,
  prioritizeMapExits,
} from "./map-navigation";

const store = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => store.set(key, value),
  removeItem: (key: string) => store.delete(key),
} });

function stateAt(roomId: string, patch: Partial<GameState> = {}): GameState {
  store.clear();
  const state = createGame("Map Tester");
  return {
    ...state,
    roomId,
    visitedRooms: ["front-gate", "entrance-hall", "servant-corridor", ...(patch.visitedRooms ?? [])],
    ...patch,
  };
}

test("local-map room ordering is complete, unique, and stable", () => {
  const groups = getMapRoomGroups();
  const groupedIds = groups.flatMap(group => group.rooms.map(room => room.id));
  assert.equal(groupedIds.length, ROOMS.length);
  assert.equal(new Set(groupedIds).size, ROOMS.length);
  assert.equal(groups.find(group => group.id === "household-records")?.rooms[3]?.id, "butlers-office");
  assert.ok(groups.find(group => group.id === "estate-grounds")?.rooms.some(room => room.id === "winter-garden"));
});

test("the progressive drawer starts with only the known region and keeps a reachable exit navigable", () => {
  const state = createGame("Map Tester");
  const drawer = getProgressiveMapDrawer(state);

  assert.deepEqual(drawer.regions.map(region => region.title), ["Blackthorn Wing"]);
  assert.deepEqual(drawer.regions[0]?.rooms.map(room => room.id), ["front-gate"]);
  assert.deepEqual(drawer.unmappedExits.map(room => room.id), ["entrance-hall"]);
});

test("undiscovered room and region names stay hidden while each available exit remains usable", () => {
  const state = stateAt("entrance-hall", { visitedRooms: ["front-gate", "entrance-hall"] });
  const drawer = getProgressiveMapDrawer(state);

  assert.deepEqual(drawer.regions.map(region => region.title), ["Blackthorn Wing"]);
  assert.deepEqual(drawer.regions[0]?.rooms.map(room => room.id), ["front-gate", "entrance-hall"]);
  assert.deepEqual(drawer.unmappedExits.map(room => room.id), ["library", "dining-room", "servant-corridor", "grand-staircase"]);
});

test("known secret routes reveal by their existing clue or unlock without exposing other destinations", () => {
  const library = stateAt("library", {
    visitedRooms: ["front-gate", "library"],
    clues: ["hollow-library-wall"],
  });
  const libraryDrawer = getProgressiveMapDrawer(library);
  assert.ok(libraryDrawer.regions.find(region => region.id === "blackthorn-wing")?.rooms.some(room => room.id === "secret-tunnel"));
  assert.ok(!libraryDrawer.regions.flatMap(region => region.rooms).some(room => room.id === "ritual-chamber"));

  const trophy = stateAt("trophy-room", {
    visitedRooms: ["front-gate", "trophy-room"],
    discoveries: ["hidden-passage-unlocked"],
  });
  const trophyDrawer = getProgressiveMapDrawer(trophy);
  const knownIds = trophyDrawer.regions.flatMap(region => region.rooms.map(room => room.id));
  assert.ok(trophyDrawer.regions.find(region => region.id === "blackthorn-wing")?.rooms.some(room => room.id === "trophy-room"));
  assert.ok(trophyDrawer.regions.find(region => region.id === "blackthorn-wing")?.rooms.some(room => room.id === "hidden-passage"));
  assert.equal(trophyDrawer.regions.some(region => region.id === "decline-wing"), false);
  assert.ok(knownIds.includes("hidden-passage"));
  assert.ok(!knownIds.includes("barricaded-hall"));
  assert.ok(!knownIds.includes("tower-observatory"));
});

test("Tower Observatory stays out of the Map Drawer, even in saves that visited it", () => {
  const state = stateAt("master-bedroom", {
    visitedRooms: ["front-gate", "master-bedroom", "tower-observatory"],
  });
  const drawer = getProgressiveMapDrawer(state);
  const allIds = [...drawer.regions.flatMap(region => region.rooms.map(room => room.id)), ...drawer.unmappedExits.map(room => room.id)];

  assert.ok(!allIds.includes("tower-observatory"));

  const oldSaveInTower = stateAt("tower-observatory", {
    visitedRooms: ["front-gate", "tower-observatory"],
  });
  const towerDrawer = getProgressiveMapDrawer(oldSaveInTower);
  assert.equal(towerDrawer.unmappedCurrentRoom, true);
  assert.deepEqual(towerDrawer.unmappedExits.map(room => room.id), ["master-bedroom", "nursery"]);
});

test("updated Map Drawer regions place the five rooms in their chapter groups", () => {
  const state = stateAt("ritual-chamber", {
    visitedRooms: ["front-gate", "cellar", "secret-tunnel", "ritual-chamber", "trophy-room", "hidden-passage", "barricaded-hall"],
  });
  const drawer = getProgressiveMapDrawer(state);
  const roomsFor = (regionId: string) => drawer.regions.find(region => region.id === regionId)?.rooms.map(room => room.id) ?? [];

  assert.ok(roomsFor("blackthorn-wing").includes("cellar"));
  assert.ok(roomsFor("blackthorn-wing").includes("secret-tunnel"));
  assert.ok(roomsFor("blackthorn-wing").includes("trophy-room"));
  assert.ok(roomsFor("blackthorn-wing").includes("hidden-passage"));
  assert.ok(roomsFor("original-manor").includes("ritual-chamber"));
  assert.deepEqual(roomsFor("decline-wing"), ["barricaded-hall"]);
  assert.equal(drawer.regions.some(region => region.id === "below-the-manor"), false);
});

test("every current playable room except future Tower Observatory has a drawer region", () => {
  const allOtherRooms = ROOMS.filter(room => room.id !== "tower-observatory");
  const state = stateAt("front-gate", { visitedRooms: allOtherRooms.map(room => room.id) });
  const drawer = getProgressiveMapDrawer(state);
  const displayedIds = drawer.regions.flatMap(region => region.rooms.map(room => room.id));

  assert.deepEqual(new Set(displayedIds), new Set(allOtherRooms.map(room => room.id)));
});

test("legacy saves reveal regions from their saved visits and clues without a new map-state field", () => {
  const legacySave = stateAt("library", {
    visitedRooms: ["front-gate", "entrance-hall", "library"],
    clues: ["hollow-library-wall"],
  });
  assert.equal("discoveredMapRooms" in legacySave, false);
  assert.equal(saveGame(legacySave), true);

  const loaded = loadGame();
  assert.ok(loaded);
  const drawer = getProgressiveMapDrawer(loaded);
  assert.ok(drawer.regions.find(region => region.id === "blackthorn-wing")?.rooms.some(room => room.id === "library"));
  assert.ok(drawer.regions.find(region => region.id === "blackthorn-wing")?.rooms.some(room => room.id === "secret-tunnel"));
});

test("new visited rooms without a permanent region assignment appear only after discovery", () => {
  const futureRoom = {
    ...ROOMS.find(room => room.id === "guest-suite")!,
    id: "future-attic",
    title: "Future Attic",
    exits: [],
  };
  const state = stateAt("front-gate", { visitedRooms: ["front-gate"] });

  assert.ok(!getProgressiveMapDrawer(state, [...ROOMS, futureRoom]).regions
    .flatMap(region => region.rooms).some(room => room.id === "future-attic"));

  const discoveredState = { ...state, visitedRooms: ["front-gate", "future-attic"] };
  const drawer = getProgressiveMapDrawer(discoveredState, [...ROOMS, futureRoom]);
  assert.deepEqual(drawer.regions.find(region => region.id === "discovered-places")?.rooms.map(room => room.id), ["future-attic"]);
});

test("Entrance Hall overflows Front Gate", () => {
  const state = stateAt("entrance-hall");
  const { visible, additional } = getLocalMapExits(state, ROOMS.find(room => room.id === state.roomId)!);
  assert.equal(visible.length, 4);
  assert.ok(!visible.some(room => room.id === "front-gate"));
  assert.ok(visible.some(room => room.id === "grand-staircase"));
  assert.deepEqual(additional.map(room => room.id), ["front-gate"]);
});

test("Servant Corridor prioritizes Butler's Office over the Entrance Hall return route", () => {
  const state = stateAt("servant-corridor");
  const ranked = prioritizeMapExits(state, ROOMS.find(room => room.id === state.roomId)!);
  assert.equal(ranked[0]?.id, "butlers-office");
  assert.ok(ranked.slice(0, 4).some(room => room.id === "butlers-office"));
  assert.ok(!ranked.slice(0, 4).some(room => room.id === "entrance-hall"));
  assert.deepEqual(ranked.slice(4).map(room => room.id), ["entrance-hall"]);
  const { additional } = getLocalMapExits(state, ROOMS.find(room => room.id === state.roomId)!);
  assert.deepEqual(additional.map(room => room.id), ["entrance-hall"]);
});

test("an unfinished investigation outranks an ordinary unexplored destination", () => {
  const state = stateAt("grand-staircase", {
    visitedRooms: ["front-gate", "entrance-hall", "servant-corridor", "grand-staircase"],
    discoveries: ["hall-portraits", "hall-drawer"],
    inventory: ["matchbox"],
  });
  const ranked = prioritizeMapExits(state, ROOMS.find(room => room.id === state.roomId)!);
  assert.ok(ranked.findIndex(room => room.id === "portrait-gallery")
    < ranked.findIndex(room => room.id === "grand-ballroom"));
});

test("A newly unlocked Trophy Room passage is prioritized without increasing map capacity", () => {
  const state = stateAt("trophy-room", {
    visitedRooms: ["front-gate", "entrance-hall", "servant-corridor", "trophy-room"],
    discoveries: ["hidden-passage-unlocked"],
  });
  const { visible, additional } = getLocalMapExits(state, ROOMS.find(room => room.id === state.roomId)!);
  assert.equal(visible.length, 2);
  assert.equal(visible[0]?.id, "hidden-passage");
  assert.deepEqual(additional, []);
});

