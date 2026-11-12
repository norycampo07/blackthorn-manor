import assert from "node:assert/strict";
import test from "node:test";
import { ROOMS } from "./content";
import {
  createGame,
  enterRoom,
  getChoiceFearText,
  getChoicePrimaryOutcome,
  getChoiceReward,
  getItem,
  interact,
  isExitAvailable,
  isRoomCollapsed,
  loadGame,
  raiseFear,
  saveGame,
  type GameState,
} from "./engine";
import { acceptDiscovery, stageDiscoveries } from "./discoveries";
import { getProgressiveMapDrawer, isMapDrawerRoomDiscovered } from "./map-navigation";
import { getMapRoomGroups, getProgressiveMapDrawer } from "./map-navigation";
import { ORIGINAL_MANOR_ROOMS } from "./original-manor-content";
import { artForHome, artForRoom } from "./artwork";
import { getAuthoredFamilyFragmentMemoranda } from "./memoranda-content";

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
  assert.deepEqual(room("front-gate").exits, ["entrance-hall"]);
  assert.ok(!room("ancient-entrance").exits.includes("front-gate"));
  assert.deepEqual(room("secret-tunnel").exits, ["cellar", "front-gate", "ancient-entrance"]);
  assert.ok(room("ancient-entrance").exits.includes("secret-tunnel"));
  assert.deepEqual(room("chapel").exits, ["library", "master-bedroom"]);
  assert.deepEqual(room("ritual-chamber").exits, ["sanctuary", "winding-passages"]);
  assert.deepEqual(room("tower-observatory").exits, ["master-bedroom", "nursery", "secret-tunnel"]);
  assert.deepEqual(room("mysterious-room").exits, ["winding-passages"]);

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
    "front-gate": "/images/front-gate.webp",
    "entrance-hall": "/images/entrance-hall.webp",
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
  assert.equal(artForHome(), "/images/home.webp");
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

test("Keeper's Chamber collapses on return only after its key is recovered", () => {
  let state = {
    ...fresh("stone-halls"),
    discoveries: ["keeper-chamber-opened"],
  };
  state = enterRoom(state, "keepers-chamber");
  assert.equal(state.roomId, "keepers-chamber");
  assert.equal(isExitAvailable(state, "stone-halls"), true);
  assert.equal(isExitAvailable(state, "keepers-chamber"), false);

  state = enterRoom(state, "stone-halls");
  assert.equal(state.roomId, "stone-halls");
  assert.ok(!state.collapsedRooms?.includes("keepers-chamber"));
  state = enterRoom(state, "keepers-chamber");
  state = { ...state, inventory: [...state.inventory, "unknown-key"] };
  state = enterRoom(state, "stone-halls");
  assert.equal(state.roomId, "stone-halls");
  assert.ok(state.collapsedRooms?.includes("keepers-chamber"));
  assert.equal(isExitAvailable(state, "keepers-chamber"), false);
  assert.equal(saveGame(state), true);
  assert.ok(loadGame()?.collapsedRooms?.includes("keepers-chamber"));
});

test("the Upper Walkways discovery preserves its one-time figure event", () => {
  let state = interact(fresh("ancient-entrance"), "ancient-entrance-upper-walkways");
  assert.match(state.lastEvent?.message ?? "", /distant figure stands motionless/);
  assert.ok(state.roomEventFlags?.includes("caretaker-sighting-1"));
  assert.ok(state.discoveries.includes("ancient-entrance-upper-walkways"));
  assert.deepEqual(state.clues, []);

  state = interact(state, "ancient-entrance-upper-walkways");
  assert.equal(state.lastEvent?.message, "The upper walkway stands empty.");
  assert.equal(state.roomEventFlags?.filter(flag => flag === "caretaker-sighting-1").length, 1);
  assert.equal(state.discoveries.filter(id => id === "ancient-entrance-upper-walkways").length, 1);
});

test("Phase 3A Winding Passages actions remain outside combat and use the inscription puzzle", () => {
  const winding = ROOMS.find(room => room.id === "winding-passages")!;
  let state = fresh("winding-passages");
  state = interact(state, "winding-passages-left-archway");
  assert.equal(state.phase, "playing");
  assert.equal(state.combat, undefined);
  assert.ok(!state.discoveries.includes("winding-passages-left-archway"));
  assert.deepEqual(state.clues, []);
  assert.deepEqual(state.inventory, []);
  assert.deepEqual(getChoiceReward("winding-passages-left-archway"), { itemId: undefined, clueId: undefined });
  assert.deepEqual(getChoicePrimaryOutcome("winding-passages-left-archway"), { kind: "discovery" });
  assert.equal(winding.choices.length, 3);
  assert.ok(winding.choices.some(choice => choice.id === "winding-passages-approach-archways"));
  assert.ok(winding.choices.every(choice => !choice.placeholder));
});

test("Sanctuary discovery locks the hidden Ritual Chamber route until its card is accepted", () => {
  const state = fresh("sanctuary");
  assert.equal(isExitAvailable(state, "ritual-chamber"), false);
  const next = interact(state, "sanctuary-stone-slab");
  const pending = stageDiscoveries(state, next, {
    kind: "discovery", title: "Hidden Below", story: "A seam opens in the slab.",
    discoveryId: "sanctuary-stone-slab", completesChoiceId: "sanctuary-stone-slab",
  });
  assert.equal(isExitAvailable(pending, "ritual-chamber"), false);
  const accepted = acceptDiscovery(pending);
  assert.equal(isExitAvailable(accepted, "ritual-chamber"), true);
  assert.ok(accepted.discoveries.includes("sanctuary-stone-slab"));
  assert.equal(isMapDrawerRoomDiscovered(accepted, "ritual-chamber"), true);
  assert.ok(getProgressiveMapDrawer(accepted).regions.some(region => region.rooms.some(room => room.id === "ritual-chamber")));
});

test("legacy saves with an early Keeper's Chamber collapse reopen it unless the key was recovered", () => {
  let state = fresh("stone-halls");
  state = {
    ...state,
    collapsedRooms: ["keepers-chamber"],
    roomEventFlags: ["caretaker-sighting-1"],
  };
  assert.equal(saveGame(state), true);
  const migrated = loadGame()!;
  assert.ok(!migrated.collapsedRooms?.includes("keepers-chamber"));
  assert.ok(migrated.roomEventFlags?.includes("caretaker-sighting-1"));
  assert.ok(migrated.discoveries.includes("ancient-entrance-upper-walkways"));
});

test("legacy Mysterious Room collapse is removed outside the room and preserves Keeper's Chamber state", () => {
  let state = fresh("trophy-room");
  state = {
    ...state,
    mysteriousRoomEntered: true,
    inventory: ["unknown-key"],
    collapsedRooms: ["stone-halls", "winding-passages", "ritual-chamber", "keepers-chamber"],
  };
  assert.equal(saveGame(state), true);

  const restored = loadGame()!;
  assert.deepEqual(restored.collapsedRooms, ["keepers-chamber"]);
  assert.equal(isRoomCollapsed(restored, "ritual-chamber"), false);
  assert.equal(saveGame({ ...restored, roomId: "mysterious-room" }), true);
  const resumedInside = loadGame()!;
  assert.equal(resumedInside.roomId, "mysterious-room");
  assert.deepEqual(resumedInside.collapsedRooms, ["keepers-chamber"]);
  assert.equal(isRoomCollapsed(resumedInside, "ritual-chamber"), true);
  assert.equal(isExitAvailable(resumedInside, "winding-passages"), false);
  assert.equal(isRoomCollapsed({ ...resumedInside, roomId: "trophy-room" }, "ritual-chamber"), false);
  assert.equal(
    isExitAvailable({ ...resumedInside, roomId: "winding-passages", windingPassagesSolved: true }, "ritual-chamber"),
    true,
  );
});

test("Phase 2 actions use the common Fear and Luck reward flows", () => {
  const fearState = fresh("sanctuary");
  const fearNext = interact(fearState, "sanctuary-candles");
  assert.equal(fearNext.fear, 1);
  assert.equal(fearNext.lastEvent?.type, "fear");

  const luckState = fresh("ancient-entrance");
  const luckNext = interact(luckState, "ancient-entrance-pillars");
  assert.equal(luckNext.pendingLuck?.id, "ancient-entrance-pillars");
  assert.ok(luckNext.discoveries.includes("ancient-entrance-pillars"));

  const cryptLuck = interact(fresh("crypts-and-catacombs"), "crypts-burial-alcoves");
  assert.equal(cryptLuck.pendingLuck?.id, "crypt-burial-alcoves");
  assert.ok(cryptLuck.discoveries.includes("crypts-burial-alcoves"));

  const ritualState = { ...fresh("ritual-chamber"), inventory: ["red-gem"] };
  const eyeLuck = interact(ritualState, "ritual-chamber-red-eye");
  assert.equal(eyeLuck.pendingLuck?.id, "ritual-red-eye");
  assert.ok(eyeLuck.discoveries.includes("ritual-chamber-red-eye"));
});

test("Keeper's Chamber reward order is fragment, Fear, then Keeper's Key", () => {
  const before = fresh("keepers-chamber");
  const found = interact(before, "keepers-chamber-hooded-figure");
  assert.equal(found.fear, before.fear);
  assert.ok(found.inventory.includes("unknown-key"));
  assert.ok(found.clues.includes("keepers-records"));
  assert.equal(getChoiceFearText("keepers-chamber-hooded-figure"), "As the remains collapse, a sudden wave of unease washes over you.");
  assert.equal(getItem("unknown-key")?.name, "Keeper's Key");
  assert.equal(getItem("unknown-key")?.description, "An old metal key from the Keeper’s remains.\n\nIts lock is not yet known");
  assert.equal(getAuthoredFamilyFragmentMemoranda("keepers-records")?.title, "Keeper's Records");

  const staged = stageDiscoveries(before, found, {
    kind: "fragment",
    title: "What Remains",
    clueId: "keepers-records",
    story: "The solitary figure collapses.",
    journalKey: "clue:keepers-records",
    journalEntry: {
      title: "Keeper's Records",
      text: "Existing Memoranda text remains unchanged.",
      category: "Family Fragments",
      clueId: "keepers-records",
    },
    following: [{ kind: "item", title: "ITEM FOUND", story: "The solitary figure collapses.", itemId: "unknown-key" }],
  });
  assert.equal(staged.pendingDiscovery?.title, "What Remains");
  const acceptedFragment = acceptDiscovery(staged);
  assert.ok(acceptedFragment.clues.includes("keepers-records"));
  assert.equal(acceptedFragment.pendingDiscovery?.kind, "item");
  assert.ok(!acceptedFragment.inventory.includes("unknown-key"));

  const fear = raiseFear(acceptedFragment, 1, getChoiceFearText("keepers-chamber-hooded-figure"));
  assert.equal(fear.fear, before.fear + 1);
  assert.equal(fear.pendingDiscovery?.kind, "item");
  const acceptedKey = acceptDiscovery(fear);
  assert.ok(acceptedKey.inventory.includes("unknown-key"));
  assert.ok(acceptedKey.discoveries.includes("keepers-chamber-hooded-figure"));
});

test("saved pending cards migrate to the new Keeper title and Ancient Entrance note copy", () => {
  let state = fresh("keepers-chamber");
  state = {
    ...state,
    pendingDiscovery: { kind: "fragment", title: "FAMILY FRAGMENT DISCOVERED", clueId: "keepers-records", story: "Old card copy" },
  };
  assert.equal(saveGame(state), true);
  assert.equal(loadGame()?.pendingDiscovery?.title, "What Remains");

  state = {
    ...fresh("ancient-entrance"),
    pendingDiscovery: { kind: "fragment", title: "FAMILY FRAGMENT DISCOVERED", clueId: "an-older-architecture", story: "Old card copy" },
  };
  assert.equal(saveGame(state), true);
  const migratedNote = loadGame()?.pendingDiscovery;
  assert.equal(migratedNote?.kind, "discovery");
  assert.equal(migratedNote?.title, "An Older Architecture");
  assert.equal(migratedNote?.story, "The architecture of the Ancient Entrance differs noticeably from that of the Blackthorn Wing.");
});

test("the Sanctuary chest appears after Lord Blackthorn and has a one-time non-reward placeholder", () => {
  let state = fresh("sanctuary");
  assert.equal(isExitAvailable(state, "ritual-chamber"), false);
  const before = interact(state, "sanctuary-broken-chest");
  assert.deepEqual(before.roomEventFlags, []);

  state = { ...state, defeatedMonsters: ["lord-blackthorn"] };
  state = interact(state, "sanctuary-broken-chest");
  assert.ok(state.roomEventFlags?.includes("sanctuary-broken-chest-examined"));
  assert.deepEqual(state.clues, []);
  assert.deepEqual(state.inventory, []);
  assert.ok(!state.discoveries.includes("sanctuary-broken-chest"));
});

test("legacy Lord Blackthorn ending saves resume exploration with the ordered post-boss rewards", () => {
  const previous = fresh("ritual-chamber");
  const oldEnding: GameState = {
    ...previous,
    phase: "ending",
    ending: "good",
    score: 1500,
    fear: 3,
    stamina: 20,
    defeatedMonsters: ["lord-blackthorn"],
    endingsUnlocked: ["good"],
  };
  assert.equal(saveGame(oldEnding), true);

  const resumed = loadGame()!;
  assert.equal(resumed.phase, "playing");
  assert.equal(resumed.ending, undefined);
  assert.equal(resumed.score, 600);
  assert.equal(resumed.pendingDiscovery?.kind, "fragment");
  assert.equal(resumed.pendingDiscovery?.clueId, "blackthorn-fall");
  assert.equal(resumed.pendingDiscovery?.following?.[0]?.itemId, "true-eye");

  const fragment = acceptDiscovery(resumed);
  assert.ok(fragment.clues.includes("blackthorn-fall"));
  assert.equal(fragment.pendingDiscovery?.itemId, "true-eye");
  const eye = acceptDiscovery(fragment);
  assert.ok(eye.inventory.includes("true-eye"));
  assert.equal(eye.phase, "playing");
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
