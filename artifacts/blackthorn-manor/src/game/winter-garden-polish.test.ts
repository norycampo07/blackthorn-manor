import assert from "node:assert/strict";
import test from "node:test";
import { acceptDiscovery, stageDiscoveries } from "./discoveries";
import { ROOMS } from "./content";
import { createGame, getChoiceDiscoveryText, getChoiceReward, getItem, interact, type GameState, testLuck } from "./engine";
import { EXPANSION_ROOMS } from "./expansion-content";
import { availableLuckEvents, LUCK_ENCOUNTERS } from "./luck-events";

Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
  getItem: () => null, setItem: () => {},
} });

function withRandom<T>(value: number, run: () => T): T {
  const original = Math.random;
  Math.random = () => value;
  try { return run(); } finally { Math.random = original; }
}

function inRoom(roomId: string): GameState {
  return { ...createGame("Winter Garden Test"), roomId };
}

test("the Winter Garden pedestal creates only its requested discovery text", () => {
  const before = inRoom("winter-garden");
  const next = withRandom(0.99, () => interact(before, "garden-pedestal"));
  const expected = "The stone pedestal stands alone beneath the glass canopy.\n\nOnly a circular mark remains on its surface.\n\nSomething was displayed here once.";

  assert.equal(getChoiceDiscoveryText("garden-pedestal"), expected);
  assert.equal(next.lastEvent?.message, expected);
  assert.deepEqual(next.inventory, before.inventory);
  assert.deepEqual(next.clues, before.clues);
  assert.deepEqual(next.journalEntries ?? {}, {});
});

test("the wild roses award the Lantern through normal item confirmation", () => {
  const garden = EXPANSION_ROOMS.find(room => room.id === "winter-garden");
  assert.deepEqual(garden?.choices.map(choice => choice.label), [
    "Examine the glass",
    "Inspect the path",
    "Examine the Empty Pedestal",
    "Examine the Wild Roses",
  ]);
  assert.equal(getChoiceReward("garden-roses").itemId, "lantern");

  const before = inRoom("winter-garden");
  const found = withRandom(0.99, () => interact(before, "garden-roses"));
  const staged = stageDiscoveries(before, found, {
    kind: "item", title: "ITEM FOUND", story: found.lastEvent?.message ?? "", itemId: "lantern",
  });
  assert.ok(!staged.inventory.includes("lantern"));
  const taken = acceptDiscovery(staged);

  assert.ok(taken.inventory.includes("lantern"));
  assert.ok(taken.discoveries.includes("garden-roses"));
  assert.equal(getItem("lantern")?.name, "Lantern");
  assert.deepEqual(taken.clues, []);
  assert.deepEqual(taken.journalEntries ?? {}, {});
});

test("the Kitchen cupboard starts one action-only Luck event and never awards a Lantern", () => {
  const kitchen = ROOMS.find(room => room.id === "kitchen")!;
  const cupboard = kitchen.choices.find(choice => choice.id === "kitchen-cupboard")!;
  assert.equal(cupboard.label, "Open the dry-goods cupboard");
  assert.equal(cupboard.once, undefined);
  assert.equal(getChoiceReward("kitchen-cupboard").itemId, undefined);
  assert.ok(!availableLuckEvents("kitchen", [], [], []).some(event => event.id === "kitchen-cupboard"));
  assert.ok(!LUCK_ENCOUNTERS.some(event => event.item === "lantern" || event.randomItems?.includes("lantern")));

  const before = { ...inRoom("kitchen"), luck: 12 };
  const offered = withRandom(0.99, () => interact(before, "kitchen-cupboard"));
  assert.equal(offered.pendingLuck?.id, "kitchen-cupboard");
  assert.deepEqual(offered.inventory, []);

  const result = withRandom(0.99, () => testLuck(offered));
  assert.equal(result.lastLuck?.success, true);
  assert.ok(["clear-potion", "green-potion", "blue-potion", "purple-potion"].some(id => result.inventory.includes(id)));
  assert.equal(result.inventory.includes("lantern"), false);
  assert.equal(result.luckEventsSeen?.filter(id => id === "kitchen-cupboard").length, 1);

  const repeated = withRandom(0.99, () => interact(result, "kitchen-cupboard"));
  assert.equal(repeated.pendingLuck, undefined);
  assert.deepEqual(repeated.inventory, result.inventory);
  assert.equal(repeated.lastEvent?.message, "The cupboard contains old supplies and spoiled preserves.\n\nNothing useful remains.");
});

test("a failed cupboard Luck event awards no item and uses the specified failure text", () => {
  const before = { ...inRoom("kitchen"), luck: 2 };
  const offered = withRandom(0.99, () => interact(before, "kitchen-cupboard"));
  const result = withRandom(0.99, () => testLuck(offered));

  assert.equal(result.lastLuck?.success, false);
  assert.match(result.lastLuck?.message ?? "", /The cupboard contains old supplies and spoiled preserves\.\s+Nothing useful remains\./);
  assert.deepEqual(result.inventory, []);
});

test("the cupboard remains reusable in legacy saves and waits if all four potion types are carried", () => {
  const oldSave = { ...inRoom("kitchen"), discoveries: ["kitchen-cupboard"] };
  assert.equal(withRandom(0.99, () => interact(oldSave, "kitchen-cupboard")).pendingLuck?.id, "kitchen-cupboard");
  const full = { ...oldSave, inventory: ["clear-potion", "green-potion", "blue-potion", "purple-potion"] };
  const waiting = withRandom(0.99, () => interact(full, "kitchen-cupboard"));
  assert.equal(waiting.pendingLuck, undefined);
  assert.equal(waiting.luck, full.luck);
  assert.deepEqual(waiting.luckEventsSeen, full.luckEventsSeen);
  const space = { ...waiting, inventory: full.inventory.filter(id => id !== "blue-potion"), luck: 12 };
  const offered = withRandom(0.99, () => interact(space, "kitchen-cupboard"));
  const rewarded = withRandom(0.99, () => testLuck(offered));
  assert.equal(rewarded.inventory.length, 4);
  assert.ok(rewarded.inventory.includes("blue-potion"));
});

test("expansion Luck hazards are sparse, contextual, and use the existing one-time pool", () => {
  for (const [room, id] of [["grand-staircase", "staircase-runner"], ["boathouse", "boathouse-plank"]]) {
    assert.ok(availableLuckEvents(room, [], [], []).some(event => event.id === id));
    assert.ok(!availableLuckEvents(room, [id], [], []).some(event => event.id === id));
  }
  assert.equal(availableLuckEvents("guest-suite", [], [], []).length, 0);
  for (const [room, choice] of [["grand-ballroom", "ballroom-floor"], ["music-room", "music-stand"]]) {
    const before = inRoom(room);
    const next = withRandom(0.99, () => interact(before, choice));
    assert.equal(next.fear, before.fear + 1);
    const repeat = withRandom(0.99, () => interact(next, choice));
    assert.equal(repeat.fear, next.fear);
    assert.deepEqual(next.clues, []);
  }
});
