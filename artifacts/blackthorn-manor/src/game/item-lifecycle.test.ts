import assert from "node:assert/strict";
import test from "node:test";
import { combatTurn, createGame, enterRoom, isExitAvailable, loadGame, saveGame, startCombat, type GameState } from "./engine";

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
