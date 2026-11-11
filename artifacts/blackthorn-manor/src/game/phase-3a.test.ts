import assert from "node:assert/strict";
import test from "node:test";
import { advanceMysteriousVision, chooseWindingPassage, createGame, enterRoom, isExitAvailable, isRoomCollapsed, type GameState } from "./engine";
import { acceptDiscovery } from "./discoveries";
import { investigate, INVESTIGATIONS } from "./investigations";
import { isMapDrawerRoomDiscovered } from "./map-navigation";

const store = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => store.set(key, value),
  removeItem: (key: string) => store.delete(key),
} });

function fresh(roomId: string): GameState {
  store.clear();
  return { ...createGame("Phase 3A Tester"), roomId };
}

function acceptAll(state: GameState): GameState {
  while (state.pendingDiscovery) state = acceptDiscovery(state);
  return state;
}

test("the Winding Passages scene records its inscription as a Family Fragment", () => {
  const scene = INVESTIGATIONS.find(entry => entry.id === "winding-passages-arches")!;
  assert.ok(scene);
  assert.equal(scene.hotspots.length, 5);
  assert.equal(scene.asset, "images/investigate-winding-passages-arches.webp");
  assert.deepEqual(scene.hotspots.find(hotspot => hotspot.id === "inscription-promised")?.bounds, [16, 17, 19, 10]);
  assert.deepEqual(scene.hotspots.find(hotspot => hotspot.id === "inscription-nothing")?.bounds, [43, 17, 18, 10]);
  assert.deepEqual(scene.hotspots.find(hotspot => hotspot.id === "inscription-unbound")?.bounds, [70, 17, 18, 10]);

  let state = fresh("winding-passages");
  for (const hotspot of ["inscription-unbound", "inscription-promised", "inscription-nothing"]) {
    state = acceptAll(investigate(state, scene.id, hotspot));
  }

  assert.ok(state.clues.includes("passage-inscription"));
  assert.equal(state.journalEntries?.["winding-passages-arches:passage-inscription"].category, "Family Fragments");
  assert.match(state.journalEntries?.["winding-passages-arches:passage-inscription"].text ?? "", /what was promised/);
});

test("the inscription sequence solves only PROMISED, NOTHING, UNBOUND", () => {
  let state: GameState = { ...fresh("winding-passages"), windingPuzzleStage: 0 };
  state = chooseWindingPassage(state, "left");
  assert.equal(state.windingPuzzleStage, 1);
  state = acceptAll(state);
  state = chooseWindingPassage(state, "center");
  assert.equal(state.windingPuzzleStage, 2);
  state = acceptAll(state);
  state = chooseWindingPassage(state, "right");

  assert.equal(state.windingPassagesSolved, true);
  assert.equal(state.windingPuzzleStage, undefined);
  assert.equal(state.pendingDiscovery?.title, "Deliberate Confusion");
  state = acceptAll(state);
  assert.ok(state.clues.includes("deliberate-confusion"));
  assert.equal(state.journalEntries?.["clue:deliberate-confusion"].category, "Investigation Notes");
  assert.ok(isExitAvailable(state, "ritual-chamber"));
});

test("wrong Winding Passages choices reset the puzzle and bypass the encounter introduction", () => {
  const originalRandom = Math.random;
  Math.random = () => 0.95;
  try {
    const initial: GameState = { ...fresh("winding-passages"), windingPuzzleStage: 0 };
    const result = chooseWindingPassage(initial, "center");
    assert.equal(result.windingPuzzleStage, undefined);
    assert.equal(result.windingPassagesSolved, false);
    assert.equal(result.phase, "combat");
    assert.deepEqual(result.defeatedMonsters, initial.defeatedMonsters);
    assert.equal(result.pendingDiscovery, undefined);
    assert.equal(result.pendingEncounter?.source, "winding");
  } finally {
    Math.random = originalRandom;
  }
});

test("the Stone Halls panel awards its note and reveals the Keeper's Chamber after three key inspections", () => {
  const scene = INVESTIGATIONS.find(entry => entry.id === "stone-halls-wall-panel")!;
  let state = fresh("stone-halls");
  assert.equal(isExitAvailable(state, "keepers-chamber"), false);

  for (const hotspot of ["damaged-figure", "central-ring", "lower-socket"]) {
    state = acceptAll(investigate(state, scene.id, hotspot));
  }

  assert.ok(state.clues.includes("defaced-figure"));
  assert.equal(state.journalEntries?.["clue:defaced-figure"].text.startsWith("Whoever damaged the panel"), true);
  assert.ok(state.discoveries.includes("keeper-chamber-opened"));
  assert.equal(isExitAvailable(state, "keepers-chamber"), true);
  assert.equal(isMapDrawerRoomDiscovered(state, "keepers-chamber"), true);
});

test("Effigy rewards preserve the Family Fragment and Investigation Note categories", () => {
  const scene = INVESTIGATIONS.find(entry => entry.id === "crypts-and-catacombs-effigy")!;
  let state = fresh("crypts-and-catacombs");
  state = acceptAll(investigate(state, scene.id, "roots"));
  assert.ok(state.clues.includes("carved-writings"));
  assert.equal(state.journalEntries?.[`${scene.id}:roots`].category, "Family Fragments");
  state = acceptAll(investigate(state, scene.id, "skull"));
  assert.ok(state.clues.includes("effigy-inscription"));
  assert.equal(state.journalEntries?.[`${scene.id}:skull`].category, "Investigation Notes");
});

test("Mysterious Room collapse is temporary, includes Ritual Chamber, and ends on transfer", () => {
  let state: GameState = {
    ...fresh("winding-passages"),
    windingPassagesSolved: true,
    defeatedMonsters: ["keeper"],
    inventory: ["true-eye"],
  };
  assert.equal(isExitAvailable(state, "mysterious-room"), true);
  state = enterRoom(state, "mysterious-room");
  assert.equal(state.mysteriousRoomEntered, true);
  assert.deepEqual(state.collapsedRooms, []);
  assert.equal(isRoomCollapsed(state, "stone-halls"), true);
  assert.equal(isRoomCollapsed(state, "ritual-chamber"), true);
  assert.equal(isRoomCollapsed(state, "mysterious-room"), false);
  assert.equal(isExitAvailable(state, "winding-passages"), false);

  state = { ...state, mysteriousVisionStage: "burning-sensation" };
  for (let i = 0; i < 5; i++) {
    state = advanceMysteriousVision(state);
  }
  assert.equal(state.roomId, "trophy-room");
  assert.equal(state.stamina, state.maxStamina);
  assert.equal(state.skill, state.maxSkill);
  assert.equal(state.luck, 10);
  assert.equal(state.fear, 0);
  assert.equal(state.maxStamina, 30);
  assert.equal(state.maxSkill, 12);
  assert.equal(isRoomCollapsed(state, "stone-halls"), false);
  assert.equal(isRoomCollapsed(state, "ritual-chamber"), false);
  assert.equal(
    isExitAvailable({ ...state, roomId: "winding-passages", windingPassagesSolved: true }, "ritual-chamber"),
    true,
  );
  state = acceptAll(state);
  assert.ok(state.discoveries.includes("hidden-passage-unlocked"));
  assert.ok(isMapDrawerRoomDiscovered(state, "hidden-passage"));
});

