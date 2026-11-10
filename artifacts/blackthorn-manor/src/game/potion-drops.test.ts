import assert from "node:assert/strict";
import test from "node:test";
import { acceptDiscovery, stageDiscoveries } from "./discoveries";
import { createGame, interact, testLuck } from "./engine";
import { availableLuckEvents } from "./luck-events";
import { drawRandomPotion, RANDOM_POTION_DROP_TABLE } from "./potion-drops";
import type { GameState } from "./engine";

function withRandom<T>(values: number | number[], run: () => T): T {
  const original = Math.random;
  let index = 0;
  Math.random = () => Array.isArray(values) ? values[index++] ?? values[values.length - 1]! : values;
  try {
    return run();
  } finally {
    Math.random = original;
  }
}

test("the shared potion table uses the approved 40/30/20/10 weights", () => {
  assert.deepEqual(RANDOM_POTION_DROP_TABLE, [
    { itemId: "green-potion", weight: 40 },
    { itemId: "clear-potion", weight: 30 },
    { itemId: "purple-potion", weight: 20 },
    { itemId: "blue-potion", weight: 10 },
  ]);
  assert.equal(RANDOM_POTION_DROP_TABLE.reduce((sum, entry) => sum + entry.weight, 0), 100);
  assert.deepEqual([
    drawRandomPotion(() => 0),
    drawRandomPotion(() => 0.3999),
    drawRandomPotion(() => 0.4),
    drawRandomPotion(() => 0.6999),
    drawRandomPotion(() => 0.7),
    drawRandomPotion(() => 0.8999),
    drawRandomPotion(() => 0.9),
    drawRandomPotion(() => 0.9999),
  ], [
    "green-potion", "green-potion",
    "clear-potion", "clear-potion",
    "purple-potion", "purple-potion",
    "blue-potion", "blue-potion",
  ]);
});

test("random room rewards can add a Green dose to an existing stack", () => {
  const previous: GameState = {
    ...createGame("Potion Tester"),
    roomId: "ancient-well",
    inventory: ["green-potion"],
    itemCharges: { matchbox: 7, "rusty-revolver": 1, "green-potion": 2 },
  };
  const next = withRandom([0.1, 0.99], () => interact(previous, "ancient-well-offering-shelf"));
  assert.equal(next.itemCharges["green-potion"], 3);
  assert.deepEqual(next.inventory, ["green-potion"]);

  const staged = stageDiscoveries(previous, next, {
    kind: "item",
    title: "ITEM FOUND",
    story: "An intact vial rests on the shelf.",
    itemId: "green-potion",
    itemQuantity: 1,
    rewardScore: 0,
  });
  assert.equal(staged.itemCharges["green-potion"], 2);
  const accepted = acceptDiscovery(staged);
  assert.equal(accepted.itemCharges["green-potion"], 3);
  assert.deepEqual(accepted.inventory, ["green-potion"]);
  assert.ok(accepted.pocketsNewItemIds?.includes("green-potion"));
});

test("fixed Green Potion Luck rewards can also stack rather than disappear", () => {
  const before: GameState = {
    ...createGame("Potion Tester"),
    roomId: "cellar",
    luck: 12,
    inventory: ["green-potion"],
    itemCharges: { matchbox: 7, "rusty-revolver": 1, "green-potion": 2 },
    pendingLuck: { id: "cellar-barrel", title: "The Rolling Barrel", story: "A barrel moves." },
  };
  assert.ok(availableLuckEvents("cellar", [], before.inventory, []).some(event => event.id === "cellar-barrel"));
  const next = withRandom([0, 0], () => testLuck(before));
  assert.equal(next.itemCharges["green-potion"], 3);
  assert.deepEqual(next.inventory, ["green-potion"]);
});
