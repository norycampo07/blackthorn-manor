import { strict as assert } from "node:assert";
import { test } from "node:test";
import { acceptDiscovery, stageDiscoveries } from "./discoveries";
import { createGame, loadGame, saveGame, type PendingDiscovery } from "./engine";

const values = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  },
});

test("item confirmation claims the item and score only once, including reload", () => {
  const previous = createGame("Test Heir");
  const next = { ...previous, inventory: ["matchbox"], score: previous.score + 100 };
  const staged = stageDiscoveries(previous, next, { kind: "item", title: "ITEM FOUND", story: "A child's drawing.", itemId: "matchbox" });
  assert.deepEqual(staged.inventory, []);
  assert.equal(staged.score, previous.score);
  assert.equal(saveGame(staged), true);
  const accepted = acceptDiscovery(loadGame()!);
  assert.deepEqual(accepted.inventory, ["matchbox"]);
  assert.equal(accepted.itemCharges.matchbox, 7);
  assert.equal(accepted.score, next.score);
  assert.equal(accepted.pendingDiscovery, undefined);
  assert.deepEqual(acceptDiscovery(accepted), accepted);
});

test("multi-reward discoveries claim each item and fragment in order", () => {
  const previous = createGame("Test Heir");
  const next = { ...previous, inventory: ["rope", "blackthorn-dagger"], clues: ["tunnel-map"], score: previous.score + 250 };
  const dialog: PendingDiscovery = {
    kind: "item", title: "ITEM FOUND", itemId: "rope", story: "Beneath the roots.",
    following: [
      { kind: "item", title: "ITEM FOUND", itemId: "blackthorn-dagger", story: "A sleeping blade." },
      { kind: "discovery", title: "Tunnel Map", clueId: "tunnel-map", story: "A scratched map." },
    ],
  };
  const staged = stageDiscoveries(previous, next, dialog);
  assert.deepEqual(staged.inventory, []);
  assert.deepEqual(staged.clues, []);
  assert.equal(staged.score, previous.score);
  const rope = acceptDiscovery(staged);
  assert.deepEqual(rope.inventory, ["rope"]);
  assert.equal(rope.score, previous.score + 100);
  const dagger = acceptDiscovery(rope);
  assert.deepEqual(dagger.inventory, ["rope", "blackthorn-dagger"]);
  assert.equal(dagger.score, next.score);
  const discovery = acceptDiscovery(dagger);
  assert.deepEqual(discovery.clues, ["tunnel-map"]);
  assert.equal(discovery.pendingDiscovery, undefined);
  assert.equal(discovery.score, next.score);
  assert.deepEqual(discovery.journalEntries, {});
});

test("discovery-only clue acceptance preserves progression across reload without creating Memoranda", () => {
  const previous = createGame("Test Heir");
  const next = { ...previous, clues: ["red-bottle"], discoveries: ["cellar-rack"] };
  const staged = stageDiscoveries(previous, next, {
    kind: "discovery", title: "Red Bottle", clueId: "red-bottle",
    completesChoiceId: "cellar-rack", story: "The red light dims.",
  });
  assert.deepEqual(staged.clues, []);
  assert.deepEqual(staged.discoveries, []);
  assert.equal(staged.pendingDiscovery?.kind, "discovery");
  assert.equal(saveGame(staged), true);

  const loaded = loadGame()!;
  assert.equal(loaded.pendingDiscovery?.kind, "discovery");
  const accepted = acceptDiscovery(loaded);
  assert.deepEqual(accepted.clues, ["red-bottle"]);
  assert.deepEqual(accepted.discoveries, ["cellar-rack"]);
  assert.deepEqual(accepted.journalEntries, {});
});

test("Blackthorn Wing fragments without authored records still become unread, including saved older cards", () => {
  for (const clueId of ["returning-footprints", "mirror-memory", "ritual-memory", "counting-child", "warm-cradle", "music-box-tune"]) {
    const state = {
      ...createGame("Test Heir"),
      pendingDiscovery: {
        kind: "fragment" as const,
        title: "FAMILY FRAGMENT DISCOVERED",
        clueId,
        story: "A clue is preserved.",
      },
    };
    assert.equal(saveGame(state), true);
    const accepted = acceptDiscovery(loadGame()!);
    assert.deepEqual(accepted.clues, [clueId]);
    assert.equal(accepted.memorandaUnread, true);
    assert.deepEqual(accepted.memorandaNewEntryIds, [`clue:${clueId}`]);
    assert.deepEqual(accepted.journalEntries, {});
    assert.equal(saveGame(accepted), true);
    assert.deepEqual(loadGame()!.memorandaNewEntryIds, [`clue:${clueId}`]);
  }
});

test("legacy torn-page unread markers follow the normalized page record after reload", () => {
  const state = {
    ...createGame("Returning Heir"),
    clues: ["torn-journal-page-i"],
    journalEntries: {
      "butlers-office-key-panel:lower-compartment": {
        title: "Torn Journal Page I", category: "Family Fragments" as const,
        clueId: "torn-journal-page-i", text: "A damaged journal page.",
      },
    },
    memorandaUnread: true,
    memorandaNewEntryIds: ["butlers-office-key-panel:lower-compartment"],
  };
  assert.equal(saveGame(state), true);
  const restored = loadGame()!;
  assert.deepEqual(restored.memorandaNewEntryIds, ["torn-journal-page-i"]);
  assert.equal(restored.memorandaUnread, true);
  assert.ok(restored.journalEntries?.["torn-journal-page-i"]);
});

test("legacy saved Family Fragment popups for converted clues migrate to Discovery", () => {
  const state = {
    ...createGame("Returning Heir"),
    pendingDiscovery: {
      kind: "fragment" as const, title: "FAMILY FRAGMENT DISCOVERED",
      clueId: "tunnel-map", story: "The map shows a passage.",
    },
  };
  assert.equal(saveGame(state), true);
  const restored = loadGame()!;
  assert.equal(restored.pendingDiscovery?.kind, "discovery");
  assert.equal(restored.pendingDiscovery?.title, "Tunnel Map");
  assert.deepEqual(acceptDiscovery(restored).clues, ["tunnel-map"]);
});

test("already-awarded legacy pending discoveries never duplicate score", () => {
  const state = {
    ...createGame("Returning Heir"), inventory: ["matchbox"], score: 125,
    pendingDiscovery: { kind: "item" as const, title: "ITEM FOUND", itemId: "matchbox", story: "A child's drawing." },
  };
  const accepted = acceptDiscovery(state);
  assert.equal(accepted.score, 125);
  assert.deepEqual(accepted.inventory, ["matchbox"]);
});

test("saved consumed Luck offers are removed without losing their result, rewards, or progress", () => {
  const obsoleteOffer: PendingDiscovery = { kind: "luck", title: "Old offer", story: "Already resolved." };
  const item: PendingDiscovery = { kind: "item", title: "ITEM FOUND", itemId: "rope", story: "Queued reward.", rewardScore: 100 };
  const state = {
    ...createGame("Returning Heir"), roomId: "master-bedroom",
    inventory: ["brass-key"], score: 125, luckEventsSeen: ["bedroom-key"],
    pendingDiscovery: {
      kind: "luck-result" as const, title: "FORTUNE FAVORS YOU", story: "Resolved result.",
      following: [obsoleteOffer, item],
    },
  };
  saveGame(state);
  const restored = loadGame()!;
  assert.equal(restored.pendingDiscovery?.kind, "luck-result");
  assert.equal(restored.pendingDiscovery?.following?.length, 1);
  assert.equal(restored.pendingDiscovery?.following?.[0]?.itemId, "rope");
  assert.deepEqual(restored.inventory, ["brass-key"]);
  assert.deepEqual(restored.luckEventsSeen, ["bedroom-key"]);
  assert.equal(restored.score, 125);
  const queuedItem = acceptDiscovery(restored);
  assert.equal(queuedItem.pendingDiscovery?.itemId, "rope");
  const taken = acceptDiscovery(queuedItem);
  assert.equal(taken.pendingDiscovery, undefined);
  assert.deepEqual(taken.inventory, ["brass-key", "rope"]);
  assert.equal(taken.score, 225);

  saveGame({ ...state, pendingDiscovery: obsoleteOffer });
  assert.equal(loadGame()?.pendingDiscovery, undefined);
  saveGame({ ...state, pendingDiscovery: { ...obsoleteOffer, following: [item] } });
  assert.equal(loadGame()?.pendingDiscovery?.itemId, "rope");
});

test("saved unresolved Luck offers remain available to test", () => {
  const state = {
    ...createGame("Returning Heir"),
    pendingLuck: { id: "gate-hedge", title: "BENEATH THE THORNS", story: "The gate moves." },
    pendingDiscovery: { kind: "luck" as const, title: "BENEATH THE THORNS", story: "The gate moves." },
  };
  saveGame(state);
  assert.equal(loadGame()?.pendingDiscovery?.kind, "luck");
  assert.equal(loadGame()?.pendingLuck?.id, "gate-hedge");
});
