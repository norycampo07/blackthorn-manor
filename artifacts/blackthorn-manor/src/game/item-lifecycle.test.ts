import assert from "node:assert/strict";
import test from "node:test";
import {
  combatTurn, createGame, enterRoom, getChoiceDiscoveryText, getChoicePrimaryOutcome,
  isExitAvailable, loadGame, saveGame, startCombat, type GameState,
} from "./engine";
import { COUNTING_CHILD_DISCOVERY_STORY, roomById, SECRET_TUNNEL_DISCOVERY_STORY } from "./content";

const store = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
  },
});

function fixed<T>(work: () => T): T {
  const original = Math.random;
  Math.random = () => 0.99;
  try { return work(); } finally { Math.random = original; }
}

test("spending the final Matchbox charge removes the item and its counter", () => {
  const battle = startCombat({
    ...createGame("Match Heir"),
    inventory: ["matchbox"],
    itemCharges: { matchbox: 1 },
  }, "bat-swarm");
  const spent = fixed(() => combatTurn(battle, "item", "matchbox"));
  assert.equal(spent.inventory.includes("matchbox"), false);
  assert.equal(spent.itemCharges.matchbox, undefined);
});

test("consumable counts at zero are removed when an older save is loaded", () => {
  store.clear();
  const oldSave: GameState = {
    ...createGame("Returning Heir"),
    inventory: ["green-potion", "brass-key", "matchbox"],
    itemCharges: { "green-potion": 0, "brass-key": 0, matchbox: 0, "rusty-revolver": 1 },
  };
  assert.equal(saveGame(oldSave), true);
  const restored = loadGame()!;
  assert.deepEqual(restored.inventory, []);
  assert.equal(restored.itemCharges["green-potion"], undefined);
  assert.equal(restored.itemCharges["brass-key"], undefined);
  assert.equal(restored.itemCharges.matchbox, undefined);
});

test("Keeper's Key is consumed when it collapses the chamber and the lock stays closed after reload", () => {
  store.clear();
  const chamber: GameState = {
    ...createGame("Keeper Heir"),
    roomId: "keepers-chamber",
    inventory: ["unknown-key"],
    visitedRooms: ["front-gate", "keepers-chamber"],
  };
  const exited = enterRoom(chamber, "stone-halls");
  assert.equal(exited.inventory.includes("unknown-key"), false);
  assert.ok(exited.collapsedRooms?.includes("keepers-chamber"));
  assert.equal(saveGame(exited), true);
  const restored = loadGame()!;
  assert.ok(restored.collapsedRooms?.includes("keepers-chamber"));
  assert.equal(isExitAvailable(restored, "keepers-chamber"), false);
});

test("a first Secret Tunnel entry without usable light shows the updated Discovery card", () => {
  const state: GameState = {
    ...createGame("Tunnel Heir"),
    roomId: "cellar",
    visitedRooms: ["front-gate", "cellar"],
    inventory: ["matchbox"],
    itemCharges: { matchbox: 0 },
  };

  assert.equal(isExitAvailable(state, "secret-tunnel"), true);
  const blocked = enterRoom(state, "secret-tunnel");
  assert.equal(blocked.roomId, "cellar");
  assert.deepEqual(blocked.visitedRooms, state.visitedRooms);
  assert.equal(blocked.pendingDiscovery?.kind, "discovery");
  assert.equal(blocked.pendingDiscovery?.title, "Secret Tunnel");
  assert.equal(blocked.pendingDiscovery?.story, SECRET_TUNNEL_DISCOVERY_STORY);
});

test("Lantern lights the Secret Tunnel once, then later entries need no light", () => {
  const state: GameState = {
    ...createGame("Lantern Heir"),
    roomId: "cellar",
    visitedRooms: ["front-gate", "cellar"],
    inventory: ["lantern"],
  };
  const entered = fixed(() => enterRoom(state, "secret-tunnel"));
  assert.equal(entered.roomId, "secret-tunnel");
  assert.ok(entered.visitedRooms.includes("secret-tunnel"));
  assert.deepEqual(entered.inventory, ["lantern"]);
  assert.match(entered.lastEvent?.message ?? "", /light the hanging lanterns/i);

  const returning = { ...entered, roomId: "cellar", inventory: [] };
  assert.equal(fixed(() => enterRoom(returning, "secret-tunnel")).roomId, "secret-tunnel");
});

test("a charged Matchbox lights the Secret Tunnel and consumes one charge", () => {
  const state: GameState = {
    ...createGame("Match Heir"),
    roomId: "cellar",
    visitedRooms: ["front-gate", "cellar"],
    inventory: ["matchbox"],
    itemCharges: { matchbox: 1 },
  };
  const entered = fixed(() => enterRoom(state, "secret-tunnel"));
  assert.equal(entered.roomId, "secret-tunnel");
  assert.deepEqual(entered.inventory, []);
  assert.equal(entered.itemCharges.matchbox, undefined);

  const returning = { ...entered, roomId: "cellar" };
  assert.equal(fixed(() => enterRoom(returning, "secret-tunnel")).roomId, "secret-tunnel");
});

test("the Library discovery gate remains in place before the tunnel light requirement", () => {
  const state: GameState = {
    ...createGame("Library Heir"),
    roomId: "library",
    visitedRooms: ["front-gate", "library"],
  };
  assert.equal(isExitAvailable(state, "secret-tunnel"), false);
  const revealed = { ...state, clues: ["hollow-library-wall"] };
  assert.equal(isExitAvailable(revealed, "secret-tunnel"), true);
  assert.equal(enterRoom(revealed, "secret-tunnel").pendingDiscovery?.title, "Secret Tunnel");
});

test("Servant Corridor copy changes while the key and Shadow Hound outcomes stay intact", () => {
  const corridor = roomById("servant-corridor")!;
  assert.equal(corridor.description,
    "The corridor runs the length of the Manor's service wing. Signs point toward the kitchen, butler's office, cellar and a nursery, while carts and supplies remain where they were last left.\nEverything suggests a place once bustling with routine and purpose. Yet the corridor now stands silent, disturbed only by the occasional creak of settling timber.\n\nBehind one of the doors, a child is counting backward from thirteen.\n\nA dark shape moves at the far end, keeping pace with you whenever you try to follow it.");
  assert.equal(corridor.choices.find(choice => choice.id === "corridor-panel")?.label, "Feel along the paneling");
  assert.equal(corridor.choices.find(choice => choice.id === "corridor-door")?.description,
    "Unlike the other service doors, this one is built at an unusual height and size, easily overlooked beside the paneling.");
  assert.equal(corridor.choices.find(choice => choice.id === "corridor-shadow")?.label, "Call into the corridor");
  assert.equal(getChoicePrimaryOutcome("corridor-panel").kind, "item");
  assert.equal(getChoicePrimaryOutcome("corridor-panel").id, "brass-key");
  assert.equal(getChoicePrimaryOutcome("corridor-shadow").kind, "encounter");
  assert.equal(getChoicePrimaryOutcome("corridor-shadow").id, "shadow-hound");
  assert.equal(getChoiceDiscoveryText("corridor-door"), COUNTING_CHILD_DISCOVERY_STORY);
});
