import assert from "node:assert/strict";
import test from "node:test";
import { ROOMS } from "./content";
import {
  createGame,
  enterRoom,
  getChoicePrimaryOutcome,
  getChoiceReward,
  interact,
  isExitAvailable,
  loadGame,
  saveGame,
  type GameState,
} from "./engine";
import { getMapRoomGroups, getProgressiveMapDrawer } from "./map-navigation";
import { ORIGINAL_MANOR_ROOMS } from "./original-manor-content";
import { artForRoom } from "./artwork";

const store = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => store.set(key, value),
  removeItem: (key: string) => store.delete(key),
} });

function fresh(roomId: string): GameState {
  store.clear();
  return { ...createGame("Original Manor Tester"), roomId };
}

test("the Original Manor registers ten new rooms and revises existing routes without removing Observatory", () => {
  const ids = ORIGINAL_MANOR_ROOMS.map(room => room.id);
  assert.equal(ids.length, 10);
  assert.equal(new Set(ROOMS.map(room => room.id)).size, ROOMS.length);
  for (const id of ids) assert.ok(ROOMS.some(room => room.id === id), `${id} is registered`);

  const room = (id: string) => ROOMS.find(entry => entry.id === id)!;
  assert.deepEqual(room("secret-tunnel").exits, ["cellar", "front-gate", "ancient-entrance"]);
  assert.ok(room("ancient-entrance").exits.includes("secret-tunnel"));
  assert.deepEqual(room("chapel").exits, ["library", "master-bedroom"]);
  assert.deepEqual(room("ritual-chamber").exits, ["sanctuary", "winding-passages"]);
  assert.deepEqual(room("tower-observatory").exits, ["master-bedroom", "nursery", "secret-tunnel"]);
  assert.deepEqual(room("mysterious-room").exits, []);

  for (const source of ORIGINAL_MANOR_ROOMS) {
    for (const targetId of source.exits) {
      if (targetId === "mysterious-room") continue;
      assert.ok(room(targetId)?.exits.includes(source.id), `${source.id} <-> ${targetId}`);
    }
  }
});

test("Original Manor rooms are grouped in both maps and region names remain progressive", () => {
  const localGroups = getMapRoomGroups();
  const localIds = localGroups.flatMap(group => group.rooms.map(room => room.id));
  assert.ok(ORIGINAL_MANOR_ROOMS.every(room => localIds.includes(room.id)));
  assert.equal(localGroups.find(group => group.id === "original-manor")?.title, "Original Manor");

  let state = fresh("front-gate");
  assert.ok(!getProgressiveMapDrawer(state).regions.some(region => region.id === "original-manor"));
  state = { ...state, roomId: "ancient-entrance", visitedRooms: ["front-gate", "ancient-entrance"] };
  const drawer = getProgressiveMapDrawer(state);
  assert.ok(drawer.regions.some(region => region.id === "original-manor"));
  assert.ok(!drawer.regions.flatMap(region => region.rooms).some(room => room.id === "stone-halls"));
  assert.ok(drawer.unmappedExits.some(room => room.id === "stone-halls"));
});

test("each Original Manor room resolves to its corresponding illustration", () => {
  const roomArt: Record<string, string> = {
    "ancient-entrance": "/images/ancient-entrance.webp",
    "stone-halls": "/images/stone-halls.webp",
    foundations: "/images/foundations.webp",
    "ancient-well": "/images/ancient-well.webp",
    "crypts-and-catacombs": "/images/crypts-and-catacombs.webp",
    "keepers-chamber": "/images/keepers-chamber.webp",
    "keepers-enclave": "/images/keepers-enclave.webp",
    sanctuary: "/images/sanctuary.webp",
    "winding-passages": "/images/winding-passages.webp",
    "mysterious-room": "/images/mysterious-room.webp",
  };
  for (const [roomId, path] of Object.entries(roomArt)) {
    assert.equal(artForRoom(roomId), path);
  }
});

test("The Mysterious Room gate requires the puzzle, Keeper defeat, and True Eye", () => {
  let state = fresh("winding-passages");
  assert.equal(isExitAvailable(state, "mysterious-room"), false);

  state = { ...state, windingPassagesSolved: true };
  assert.equal(isExitAvailable(state, "mysterious-room"), false);
  state = { ...state, defeatedMonsters: ["keeper"] };
  assert.equal(isExitAvailable(state, "mysterious-room"), false);
  state = { ...state, inventory: ["true-eye"] };
  assert.equal(isExitAvailable(state, "mysterious-room"), true);
});

test("Keeper's Chamber collapses on return to Stone Halls and stays unavailable after save/load", () => {
  let state = fresh("stone-halls");
  state = enterRoom(state, "keepers-chamber");
  assert.equal(state.roomId, "keepers-chamber");
  assert.equal(isExitAvailable(state, "stone-halls"), true);
  assert.equal(isExitAvailable(state, "keepers-chamber"), false);

  state = enterRoom(state, "stone-halls");
  assert.equal(state.roomId, "stone-halls");
  assert.ok(state.collapsedRooms?.includes("keepers-chamber"));
  assert.equal(isExitAvailable(state, "keepers-chamber"), false);
  assert.equal(saveGame(state), true);
  assert.ok(loadGame()?.collapsedRooms?.includes("keepers-chamber"));
});

test("the Caretaker sighting is saved once without creating a discovery or Memoranda clue", () => {
  let state = interact(fresh("ancient-entrance"), "ancient-entrance-upper-walkways");
  assert.match(state.lastEvent?.message ?? "", /distant figure stands motionless/);
  assert.ok(state.roomEventFlags?.includes("caretaker-sighting-1"));
  assert.deepEqual(state.discoveries, []);
  assert.deepEqual(state.clues, []);

  state = interact(state, "ancient-entrance-upper-walkways");
  assert.equal(state.lastEvent?.message, "The upper walkway stands empty.");
  assert.equal(state.roomEventFlags?.filter(flag => flag === "caretaker-sighting-1").length, 1);
});

test("Phase 1 placeholder actions do not activate deferred effects or register as discoveries", () => {
  const ritual = ROOMS.find(room => room.id === "ritual-chamber")!;
  let state = fresh("ritual-chamber");
  state = interact(state, "ritual-chamber-approach-circle");
  assert.equal(state.phase, "playing");
  assert.equal(state.combat, undefined);
  assert.ok(!state.discoveries.includes("ritual-chamber-approach-circle"));
  assert.deepEqual(state.clues, []);
  assert.deepEqual(state.inventory, []);
  assert.deepEqual(getChoiceReward("ritual-chamber-approach-circle"), { itemId: undefined, clueId: undefined });
  assert.deepEqual(getChoicePrimaryOutcome("ritual-chamber-approach-circle"), { kind: "discovery" });
  assert.equal(ritual.choices.length, 1);
  assert.ok(ritual.choices.every(choice => choice.placeholder));
});

test("the Sanctuary chest appears after Lord Blackthorn and has a one-time non-reward placeholder", () => {
  let state = fresh("sanctuary");
  assert.equal(isExitAvailable(state, "ritual-chamber"), true);
  const before = interact(state, "sanctuary-broken-chest");
  assert.deepEqual(before.roomEventFlags, []);

  state = { ...state, defeatedMonsters: ["lord-blackthorn"] };
  state = interact(state, "sanctuary-broken-chest");
  assert.ok(state.roomEventFlags?.includes("sanctuary-broken-chest-examined"));
  assert.deepEqual(state.clues, []);
  assert.deepEqual(state.inventory, []);
  assert.ok(!state.discoveries.includes("sanctuary-broken-chest"));
});

test("legacy saves receive safe defaults and Explorer excludes the currently unreachable room", () => {
  let legacy = fresh("stone-halls");
  legacy = {
    ...legacy,
    collapsedRooms: undefined,
    roomEventFlags: undefined,
    windingPassagesSolved: undefined,
  };
  assert.equal(saveGame(legacy), true);
  const loaded = loadGame();
  assert.deepEqual(loaded?.collapsedRooms, []);
  assert.deepEqual(loaded?.roomEventFlags, []);
  assert.equal(loaded?.windingPassagesSolved, false);

  const allReachableRooms = ROOMS.filter(room => room.id !== "mysterious-room").map(room => room.id);
  let explorer = fresh("stone-halls");
  explorer = { ...explorer, visitedRooms: allReachableRooms.filter(id => id !== "ancient-entrance") };
  explorer = enterRoom(explorer, "ancient-entrance");
  assert.ok(explorer.achievements.includes("manor-explorer"));
});
