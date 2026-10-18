import assert from "node:assert/strict";
import test from "node:test";
import { ROOMS } from "./content";
import { createGame, type GameState } from "./engine";
import { getLocalMapExits, getMapRoomGroups, prioritizeMapExits } from "./map-navigation";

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

test("Map Drawer grouping is complete, unique, and stable", () => {
  const groups = getMapRoomGroups();
  const groupedIds = groups.flatMap(group => group.rooms.map(room => room.id));
  assert.equal(groupedIds.length, ROOMS.length);
  assert.equal(new Set(groupedIds).size, ROOMS.length);
  assert.equal(groups.find(group => group.id === "household-records")?.rooms[3]?.id, "butlers-office");
  assert.ok(groups.find(group => group.id === "estate-grounds")?.rooms.some(room => room.id === "winter-garden"));
});

test("Entrance Hall prioritizes Grand Staircase and moves Front Gate to overflow", () => {
  const state = stateAt("entrance-hall");
  const { visible, additional } = getLocalMapExits(state, ROOMS.find(room => room.id === state.roomId)!);
  assert.equal(visible.length, 4);
  assert.ok(visible.some(room => room.id === "grand-staircase"));
  assert.ok(!visible.some(room => room.id === "front-gate"));
  assert.deepEqual(additional.map(room => room.id), ["front-gate"]);
});

test("Servant Corridor prioritizes Butler's Office over the Entrance Hall return route", () => {
  const state = stateAt("servant-corridor");
  const ranked = prioritizeMapExits(state, ROOMS.find(room => room.id === state.roomId)!);
  assert.equal(ranked[0]?.id, "butlers-office");
  assert.ok(ranked.slice(0, 4).some(room => room.id === "butlers-office"));
  assert.ok(!ranked.slice(0, 4).some(room => room.id === "entrance-hall"));
  assert.deepEqual(ranked.slice(4).map(room => room.id), ["entrance-hall"]);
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

