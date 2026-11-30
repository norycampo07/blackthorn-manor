import assert from "node:assert/strict";
import test from "node:test";
import { createGame, getRoom, interact, loadGame, saveGame } from "./engine";
import {
  INVESTIGATIONS, hotspotAvailable, investigate, investigationsForRoom,
  isInvestigationComplete, markInvestigationCompleteIfReady,
} from "./investigations";
import { acceptDiscovery } from "./discoveries";
import { isFamilyFragmentClue, isRetiredMemorandaEntry } from "./memoranda-policy";
import { getFamilyFragmentMemorandaId } from "./memoranda-content";

function acceptAll(state: ReturnType<typeof createGame>) {
  const investigationId = state.pendingDiscovery?.investigationId;
  while (state.pendingDiscovery) state = acceptDiscovery(state);
  return investigationId ? markInvestigationCompleteIfReady(state, investigationId) : state;
}

const store = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
  },
});
function library() {
  store.clear();
  return { ...createGame("Investigator"), roomId: "library" };
}
const scene = INVESTIGATIONS[0];

test("only the Library receives the desk and bookshelf actions", () => {
  assert.equal(investigationsForRoom("library")[0].actionLabel, "Inspect the desk");
  assert.deepEqual(getRoom("library")!.choices.map(choice => choice.label), [
    "Inspect the desk", "Inspect the wall behind the atlas", "Browse the bookshelves",
  ]);
  assert.deepEqual(investigationsForRoom("kitchen"), []);
  assert.equal(investigationsForRoom("library").length, 2);
});
test("hidden compartment cannot be used before the drawer is inspected", () => {
  const state = library();
  const compartment = scene.hotspots.find(hotspot => hotspot.id === "compartment")!;
  assert.equal(hotspotAvailable(state, scene, compartment), false);
  assert.equal(investigate(state, scene.id, compartment.id), state);
  const inspected = investigate(state, scene.id, "drawer");
  assert.equal(hotspotAvailable(inspected, scene, compartment), true);
});
test("all lore has exact text and independent persistent discovery markers", () => {
  let state = library();
  for (const id of ["ledger", "atlas", "letter"]) state = investigate(state, scene.id, id);
  assert.deepEqual(state.investigationProgress?.[scene.id], ["ledger", "atlas", "letter"]);
  assert.equal(state.memorandaUnread, true);
  assert.deepEqual(state.memorandaNewEntryIds, [
    "library-desk:ledger", "library-desk:atlas", "library-desk:letter",
  ]);
  for (const hotspot of scene.hotspots.filter(entry => entry.journal && !entry.requires)) {
    assert.deepEqual(state.journalEntries?.[`${scene.id}:${hotspot.id}`], hotspot.journal);
  }
  assert.equal(investigate(state, scene.id, "ledger"), state);
});
test("every new investigation Memoranda entry keeps a visible unread ID across acceptance and reload", () => {
  const journalHotspots = INVESTIGATIONS.flatMap(scene => scene.hotspots
    .filter(hotspot => hotspot.journal && !isRetiredMemorandaEntry(hotspot.journal))
    .map(hotspot => ({ scene, hotspot })));
  assert.ok(journalHotspots.length > 0);

  for (const { scene, hotspot } of journalHotspots) {
    const base = createGame("Memoranda Heir");
    const roomRequirement = getRoom(scene.roomId)?.choices
      .find(choice => choice.id === scene.replaceChoiceId)?.requires;
    const inventory = [...new Set([roomRequirement, hotspot.requiredItem].filter((id): id is string => Boolean(id)))];
    const prerequisites = [...new Set([...(hotspot.requires ?? []), ...(hotspot.interactionRequires ?? [])])];
    const state = {
      ...base,
      roomId: scene.roomId,
      inventory,
      investigationProgress: { [scene.id]: prerequisites },
    };
    const found = acceptAll(investigate(state, scene.id, hotspot.id));
    const entryId = hotspot.journal!.category === "Family Fragments"
      ? getFamilyFragmentMemorandaId(hotspot.clueId!, found.journalEntries ?? {})
      : `${scene.id}:${hotspot.id}`;
    assert.notEqual(found, state, entryId);
    assert.equal(found.journalEntries?.[entryId]?.category, hotspot.journal!.category, entryId);
    assert.equal(found.memorandaUnread, true, entryId);
    assert.ok(found.memorandaNewEntryIds?.includes(entryId), entryId);
    assert.equal(saveGame(found), true);
    const restored = loadGame()!;
    assert.ok(restored.memorandaNewEntryIds?.includes(entryId), entryId);
    assert.equal(Object.values(restored.journalEntries ?? {}).filter(entry =>
      entry.category === hotspot.journal!.category && entry.title === hotspot.journal!.title).length, 1, entryId);
    const read = { ...restored, memorandaUnread: false, memorandaNewEntryIds: [] };
    assert.equal(investigate(read, scene.id, hotspot.id), read, entryId);
  }
});
test("investigation completion rewards mark their final Family Fragment or Investigation Note row unread", () => {
  for (const scene of INVESTIGATIONS) {
    for (const reward of scene.completionRewards ?? []) {
      if (!reward.journalEntry || !reward.journalKey || !reward.clueId) continue;
      const target = reward.requiresHotspots.at(-1)!;
      const state = {
        ...createGame("Memoranda Heir"),
        roomId: scene.roomId,
        investigationProgress: { [scene.id]: reward.requiresHotspots.filter(id => id !== target) },
      };
      const found = acceptAll(investigate(state, scene.id, target));
      const entryId = reward.journalEntry.category === "Family Fragments"
        ? getFamilyFragmentMemorandaId(reward.clueId, found.journalEntries ?? {})
        : reward.journalKey;
      assert.equal(found.memorandaUnread, true, entryId);
      assert.ok(found.memorandaNewEntryIds?.includes(entryId), entryId);
      assert.equal(saveGame(found), true);
      assert.ok(loadGame()!.memorandaNewEntryIds?.includes(entryId), entryId);
    }
  }
});
test("legacy duplicate note records retain one entry and preserve its unread marker", () => {
  const state = library();
  state.clues = ["effigy-inscription"];
  state.journalEntries = {
    "crypts-and-catacombs-effigy:skull": {
      title: "Effigy Inscription", category: "Investigation Notes", text: "The original investigation note.",
    },
    "clue:effigy-inscription": {
      title: "Effigy Inscription", category: "Investigation Notes", clueId: "effigy-inscription", text: "A migration duplicate.",
    },
  };
  state.memorandaUnread = true;
  state.memorandaNewEntryIds = ["clue:effigy-inscription"];
  assert.equal(saveGame(state), true);
  const restored = loadGame()!;
  assert.equal(Object.values(restored.journalEntries ?? {}).filter(entry => entry.clueId === "effigy-inscription").length, 1);
  assert.deepEqual(restored.memorandaNewEntryIds, ["crypts-and-catacombs-effigy:skull"]);
  assert.equal(restored.memorandaUnread, true);
});
test("retired and removed records do not leave invisible unread markers", () => {
  const state = library();
  state.clues = ["red-bottle", "family-ledger"];
  state.journalEntries = {
    "old-key": { title: "Library Key", category: "Investigation Notes", text: "A retired record." },
    "old-ledger": { title: "Family Ledger", category: "Family Fragments", clueId: "family-ledger", text: "An obsolete fragment." },
  };
  state.memorandaUnread = true;
  state.memorandaNewEntryIds = ["old-key", "clue:red-bottle", "old-ledger", "clue:family-ledger"];
  assert.equal(saveGame(state), true);
  const restored = loadGame()!;
  assert.deepEqual(restored.memorandaNewEntryIds, []);
  assert.equal(restored.memorandaUnread, false);
});
test("key is queued and only collected and scored on acceptance, including when acquired elsewhere", () => {
  const before = library();
  const found = investigate(before, scene.id, "key");
  assert.equal(found.inventory.includes("brass-key"), false);
  assert.equal(found.score, before.score);
  assert.equal(found.pendingDiscovery?.kind, "item");
  const after = acceptDiscovery(found);
  assert.equal(after.score, before.score + 100);
  assert.equal(after.inventory.filter(id => id === "brass-key").length, 1);
  assert.equal(after.itemCharges["brass-key"], 1);
  assert.equal(investigate(after, scene.id, "key"), after);
  const alreadyOwned = investigate({ ...before, inventory: ["brass-key"] }, scene.id, "key");
  assert.equal(alreadyOwned.inventory.length, 1);
  assert.ok(alreadyOwned.investigationProgress?.[scene.id].includes("key"));
  const stacked = acceptDiscovery(alreadyOwned);
  assert.equal(stacked.itemCharges["brass-key"], 2);
  assert.equal(stacked.score, before.score);
});
test("the Library and Servant Corridor keys stack, then each lock consumes one", () => {
  let state = acceptDiscovery(investigate(library(), scene.id, "key"));
  state = interact({ ...state, roomId: "servant-corridor" }, "corridor-panel");
  assert.equal(state.itemCharges["brass-key"], 2);
  state = interact({ ...state, roomId: "master-bedroom" }, "bedroom-wardrobe");
  assert.ok(state.inventory.includes("brass-key"));
  assert.equal(state.itemCharges["brass-key"], 1);
  state = interact({ ...state, roomId: "nursery", discoveries: [] }, "nursery-music");
  assert.equal(state.inventory.includes("brass-key"), false);
  assert.equal(state.itemCharges["brass-key"], undefined);
});
test("drawer and fragment persist through actual save/load without duplicate rewards", () => {
  let state = investigate(library(), scene.id, "drawer");
  assert.equal(saveGame(state), true);
  state = loadGame()!;
  assert.ok(hotspotAvailable(state, scene, scene.hotspots[5]));
  state = investigate(state, scene.id, "compartment");
  assert.equal(saveGame(state), true);
  const pending = loadGame()!;
  assert.equal(pending.inventory.includes("green-potion"), false);
  assert.equal(pending.inventory.includes("ancient-diary"), false);
  assert.equal(pending.clues.includes("family-fragment-i"), false);
  assert.equal(pending.journalEntries?.["library-desk:compartment"], undefined);
  assert.equal(pending.pendingDiscovery?.investigationId, scene.id);
  const taken = acceptDiscovery(pending);
  assert.ok(taken.inventory.includes("green-potion"));
  assert.equal(taken.itemCharges["green-potion"], 1);
  assert.equal(taken.clues.includes("family-fragment-i"), false);
  assert.equal(taken.pendingDiscovery?.kind, "fragment");
  assert.equal(saveGame(taken), true);
  const restored = acceptDiscovery(loadGame()!);
  assert.equal(restored.journalEntries?.["library-desk:compartment"].title, "Family Fragment I");
  assert.equal(restored.journalEntries?.["library-desk:compartment"].category, "Family Fragments");
  assert.ok(restored.clues.includes("family-fragment-i"));
  assert.ok(restored.inventory.includes("green-potion"));
  assert.equal(restored.itemCharges["green-potion"], 1);
  assert.ok(restored.discoveries.includes("library-diary"));
  assert.ok(isInvestigationComplete(restored, scene.id));
  assert.equal(investigate(restored, scene.id, "compartment"), restored);
});
test("the complete desk loop preserves gameplay stats, room, inventory ownership and journal on refresh", () => {
  const before = library();
  let state = before;
  for (const hotspot of scene.hotspots) state = acceptAll(investigate(state, scene.id, hotspot.id));
  assert.equal(saveGame(state), true);
  const restored = loadGame()!;
  assert.deepEqual(restored.investigationProgress?.[scene.id], scene.hotspots.map(hotspot => hotspot.id));
  assert.equal(Object.keys(restored.journalEntries ?? {}).length, 4);
  assert.ok(restored.inventory.includes("brass-key"));
  assert.ok(restored.discoveries.includes("library-diary"));
  assert.ok(isInvestigationComplete(restored, scene.id));
  assert.equal(restored.score, before.score + 100);
  for (const field of ["roomId", "phase", "fear", "skill", "stamina", "luck", "visitedRooms"] as const) {
    assert.deepEqual(restored[field], before[field]);
  }
});
test("the Library desk awards a Green Potion, not Ancient Diary, alongside its Family Fragment", () => {
  const state = library();
  const instant = interact(state, "library-diary");
  assert.equal(instant.inventory.includes("green-potion"), false);
  assert.equal(instant.inventory.includes("ancient-diary"), false);
  assert.equal(instant.discoveries.includes("library-diary"), false);
  const found = investigate(investigate(state, scene.id, "drawer"), scene.id, "compartment");
  assert.equal(found.inventory.includes("green-potion"), false);
  assert.equal(found.inventory.includes("ancient-diary"), false);
  const opened = acceptAll(found);
  assert.equal(opened.inventory.filter(id => id === "green-potion").length, 1);
  assert.equal(opened.itemCharges["green-potion"], 1);
  assert.equal(opened.inventory.includes("ancient-diary"), false);
  assert.equal(opened.score, state.score);
  assert.ok(opened.discoveries.includes("library-diary"));
  assert.equal(investigate(opened, scene.id, "compartment"), opened);
});

test("a multi-card wall-panel investigation marks its action after the final reward is accepted", () => {
  const wallScene = INVESTIGATIONS.find(entry => entry.id === "stone-halls-wall-panel")!;
  let state = { ...createGame("Investigator"), roomId: "stone-halls" };
  for (const id of ["central-ring", "lower-socket", "damaged-figure"]) {
    state = acceptAll(investigate(state, wallScene.id, id));
  }
  assert.ok(state.discoveries.includes("stone-halls-wall-panel"));
  assert.ok(isInvestigationComplete(state, wallScene.id));
});
test("legacy Ancient Diary owners still receive the Library Green Potion", () => {
  const state = { ...library(), inventory: ["ancient-diary"], discoveries: ["library-diary"] };
  const found = investigate(investigate(state, scene.id, "drawer"), scene.id, "compartment");
  assert.equal(found.pendingDiscovery?.kind, "item");
  assert.equal(found.pendingDiscovery?.itemId, "green-potion");
  const opened = acceptAll(found);
  assert.deepEqual(opened.inventory, ["ancient-diary", "green-potion"]);
  assert.equal(opened.itemCharges["green-potion"], 1);
  assert.equal(opened.score, state.score);
  assert.equal(opened.journalEntries?.["library-desk:compartment"].title, "Family Fragment I");
});

test("the Library Green Potion reward adds a dose to an existing stack", () => {
  const state = {
    ...library(),
    inventory: ["green-potion"],
    itemCharges: { "green-potion": 2 },
  };
  const found = investigate(investigate(state, scene.id, "drawer"), scene.id, "compartment");
  assert.equal(found.pendingDiscovery?.itemId, "green-potion");
  assert.equal(found.inventory.filter(id => id === "green-potion").length, 1);
  assert.equal(found.itemCharges["green-potion"], 2);
  const opened = acceptAll(found);
  assert.equal(opened.inventory.filter(id => id === "green-potion").length, 1);
  assert.equal(opened.itemCharges["green-potion"], 3);
});
test("invalid scene/hotspot, another room and combat cannot grant investigation rewards", () => {
  const state = library();
  assert.equal(investigate(state, "unknown", "key"), state);
  assert.equal(investigate(state, scene.id, "unknown"), state);
  const otherRoom = { ...state, roomId: "kitchen" };
  assert.equal(investigate(otherRoom, scene.id, "key"), otherRoom);
  const combat = { ...state, phase: "combat" as const };
  assert.equal(investigate(combat, scene.id, "key"), combat);
});
test("old saves lacking investigation fields load safely; new runs do not inherit a previous run's items", () => {
  const old = library();
  assert.equal(saveGame(old), true);
  const restored = loadGame()!;
  assert.deepEqual(restored.investigationProgress, {});
  assert.deepEqual(restored.journalEntries, {});
  assert.equal(investigate(restored, scene.id, "ledger").journalEntries?.["library-desk:ledger"].title, "Family Ledger");
  const collected = investigate(restored, scene.id, "key");
  assert.equal(saveGame(collected), true);
  const fresh = createGame("Next Visitor");
  assert.equal(fresh.inventory.includes("brass-key"), false);
  assert.equal(fresh.investigationProgress?.[scene.id], undefined);
});

test("pending rewards block other hotspots without overwriting the acceptance queue", () => {
  const found = investigate(library(), scene.id, "key");
  assert.equal(investigate(found, scene.id, "ledger"), found);
  assert.equal(investigate(found, scene.id, "key"), found);
  const taken = acceptAll(found);
  assert.ok(investigate(taken, scene.id, "ledger").journalEntries?.["library-desk:ledger"]);
});

test("legacy Lore Fragments migrate to Family Fragments once without losing rewards or score", () => {
  const state = acceptAll(investigate(investigate(library(), scene.id, "drawer"), scene.id, "compartment"));
  const old = JSON.parse(JSON.stringify(state));
  old.clues = [];
  old.journalEntries["library-desk:compartment"].category = "Lore Fragments";
  assert.equal(saveGame(old), true);
  const restored = loadGame()!;
  assert.deepEqual(restored.clues, ["family-fragment-i"]);
  assert.equal(restored.journalEntries?.["library-desk:compartment"].category, "Family Fragments");
  assert.equal(restored.score, state.score);
  assert.deepEqual(restored.inventory, state.inventory);
  assert.equal(saveGame(restored), true);
  assert.deepEqual(loadGame()!.clues, ["family-fragment-i"]);
});

const bookshelf = INVESTIGATIONS.find(entry => entry.id === "library-bookshelf")!;

test("bookshelf notes persist separately from desk evidence with distinct titles", () => {
  let state = investigate(library(), scene.id, "letter");
  for (const id of ["genealogy", "missing-volume", "correspondence"]) {
    state = investigate(state, bookshelf.id, id);
  }
  assert.equal(state.journalEntries?.["library-desk:letter"].title, "Letter to a Brother");
  assert.equal(state.journalEntries?.["library-bookshelf:correspondence"].title, "Sealed Correspondence");
  assert.equal(new Set(Object.values(state.journalEntries!).map(entry => entry.title)).size, 4);
  assert.equal(state.pendingDiscovery, undefined);
  saveGame(state);
  assert.deepEqual(loadGame()!.journalEntries, state.journalEntries);
});

test("authored note migration updates only the five selected existing notes", () => {
  const state = library();
  const noteKeys = [
    "library-desk:ledger",
    "library-desk:atlas",
    "library-bookshelf:genealogy",
    "library-bookshelf:correspondence",
    "library-bookshelf:lever",
    "nursery-wooden-horse:saddle",
  ];
  state.journalEntries = Object.fromEntries(noteKeys.map(key => {
    const [sceneId, hotspotId] = key.split(":");
    const hotspot = INVESTIGATIONS.find(entry => entry.id === sceneId)?.hotspots.find(entry => entry.id === hotspotId);
    return [key, {
      title: hotspot?.journal?.title ?? key,
      text: "Previously saved note text.",
      category: "Investigation Notes" as const,
    }];
  }));
  state.journalEntries["library-bookshelf:missing-volume"] = {
    title: "Missing Volume", text: "Keep this unrelated note unchanged.", category: "Investigation Notes",
  };
  state.investigationProgress = {
    "library-desk": ["ledger", "atlas"],
    "library-bookshelf": ["genealogy", "correspondence", "lever"],
    "nursery-wooden-horse": ["saddle"],
  };
  state.clues = ["chapel-burial", "blackthorn-portrait"];
  state.discoveries = ["library-diary"];
  state.score = 417;
  assert.equal(saveGame(state), true);

  const restored = loadGame()!;
  for (const key of noteKeys) {
    const [sceneId, hotspotId] = key.split(":");
    const configured = INVESTIGATIONS.find(entry => entry.id === sceneId)?.hotspots.find(entry => entry.id === hotspotId)?.journal;
    assert.ok(configured, key);
    assert.equal(restored.journalEntries?.[key]?.text, configured.text, key);
    assert.equal(restored.journalEntries?.[key]?.category, "Investigation Notes", key);
  }
  assert.equal(restored.journalEntries?.["library-bookshelf:missing-volume"]?.text, "Keep this unrelated note unchanged.");
  assert.deepEqual(restored.investigationProgress, state.investigationProgress);
  assert.deepEqual(restored.clues, state.clues);
  assert.deepEqual(restored.discoveries, state.discoveries);
  assert.equal(restored.score, state.score);
  assert.equal(restored.pendingDiscovery, undefined);
});

test("existing saves with the Distant Note receive the separate fitting note", () => {
  const state = library();
  state.discoveries = ["library-distant-note"];
  state.investigationProgress = {};
  assert.equal(saveGame(state), true);

  const restored = loadGame()!;
  const note = restored.journalEntries?.["library-bookshelf:lever"];
  assert.equal(note?.title, "An Unusual Fitting");
  assert.equal(note?.category, "Investigation Notes");
  assert.match(note?.text ?? "", /No source could be identified/);
  assert.deepEqual(restored.discoveries, ["library-distant-note", "library-bookshelves"]);
  assert.deepEqual(restored.investigationProgress, {});
  assert.deepEqual(restored.clues, state.clues);
  assert.equal(restored.score, state.score);
});

test("existing Crimson Eye owners migrate to Investigation Notes without changing the clue", () => {
  const state = library();
  state.clues = ["crimson-eye-opened", "chapel-burial"];
  state.discoveries = ["ritual-eye"];
  state.journalEntries = {
    "old-crimson-eye": {
      title: "Crimson Eye Opened", text: "Old fragment copy.",
      category: "Family Fragments", clueId: "crimson-eye-opened",
    },
  };
  state.score = 425;
  state.memorandaUnread = true;
  state.memorandaNewEntryIds = ["old-crimson-eye"];
  assert.equal(saveGame(state), true);

  const restored = loadGame()!;
  const note = restored.journalEntries?.["clue:crimson-eye-opened"];
  assert.equal(note?.title, "Crimson Eye Opened");
  assert.equal(note?.category, "Investigation Notes");
  assert.equal(note?.clueId, "crimson-eye-opened");
  assert.match(note?.text ?? "", /could not be reproduced/);
  assert.equal(restored.journalEntries?.["old-crimson-eye"], undefined);
  assert.deepEqual(restored.memorandaNewEntryIds, ["clue:crimson-eye-opened"]);
  assert.equal(restored.memorandaUnread, true);
  assert.deepEqual(restored.clues, state.clues);
  assert.deepEqual(restored.discoveries, state.discoveries);
  assert.equal(restored.score, state.score);
  assert.equal(isFamilyFragmentClue("crimson-eye-opened"), false);
});

test("saved Hollow Library Wall and Returning Footprints fragments migrate into authored notes", () => {
  const state = library();
  state.clues = ["hollow-library-wall", "returning-footprints"];
  state.journalEntries = {
    "old-hollow-wall": {
      title: "Hollow Library Wall", text: "A fragment preserved from this visit to Blackthorn Manor.",
      category: "Family Fragments", clueId: "hollow-library-wall",
    },
    "old-returning-tracks": {
      title: "Returning Footprints", text: "A fragment preserved from this visit to Blackthorn Manor.",
      category: "Family Fragments", clueId: "returning-footprints",
    },
  };
  state.memorandaUnread = true;
  state.memorandaNewEntryIds = ["old-hollow-wall", "old-returning-tracks"];
  assert.equal(saveGame(state), true);

  const restored = loadGame()!;
  assert.equal(restored.journalEntries?.["old-hollow-wall"], undefined);
  assert.equal(restored.journalEntries?.["old-returning-tracks"], undefined);
  assert.deepEqual(restored.clues, state.clues);
  assert.deepEqual(restored.memorandaNewEntryIds, ["clue:hollow-library-wall", "clue:returning-footprints"]);
  assert.equal(restored.memorandaUnread, true);
  for (const [clueId, title, text] of [
    ["hollow-library-wall", "Hollow Library Wall", "A narrow seam runs down the wall behind the atlas. A secret tunnel leads into the darkness beneath the Manor."],
    ["returning-footprints", "Returning Footprints", "Departing tracks end at the gate. The approaching ones are yours."],
  ]) {
    const note = restored.journalEntries?.[`clue:${clueId}`];
    assert.equal(note?.title, title);
    assert.equal(note?.text, text);
    assert.equal(note?.category, "Investigation Notes");
    assert.equal(note?.clueId, clueId);
    assert.equal(isFamilyFragmentClue(clueId), false);
  }
});

test("a saved pending Crimson Eye fragment becomes a note-recording discovery on load", () => {
  const state = library();
  state.score = 325;
  state.pendingDiscovery = {
    kind: "fragment", title: "FAMILY FRAGMENT DISCOVERED",
    clueId: "crimson-eye-opened", story: "Old popup text.",
  };
  assert.equal(saveGame(state), true);

  const restored = loadGame()!;
  assert.equal(restored.pendingDiscovery?.kind, "discovery");
  assert.equal(restored.pendingDiscovery?.title, "Crimson Eye Opened");
  assert.equal(restored.pendingDiscovery?.journalKey, "clue:crimson-eye-opened");
  assert.deepEqual(restored.clues, []);
  const accepted = acceptDiscovery(restored);
  assert.deepEqual(accepted.clues, ["crimson-eye-opened"]);
  assert.equal(accepted.journalEntries?.["clue:crimson-eye-opened"]?.category, "Investigation Notes");
  assert.equal(accepted.score, state.score);
});

test("Burned Journal uses the shared acceptance queue and cannot duplicate on revisit or reload", () => {
  const before = library();
  const found = investigate(before, bookshelf.id, "burned-journal");
  assert.equal(found.pendingDiscovery?.kind, "fragment");
  assert.equal(found.clues.includes("burned-journal"), false);
  assert.equal(found.journalEntries?.["library-bookshelf:burned-journal"], undefined);
  saveGame(found);
  const accepted = acceptDiscovery(loadGame()!);
  assert.ok(accepted.clues.includes("burned-journal"));
  assert.equal(accepted.journalEntries?.["library-bookshelf:burned-journal"].category, "Family Fragments");
  assert.equal(accepted.journalEntries?.["library-bookshelf:burned-journal"].title, "Burned Journal");
  assert.equal(accepted.score, before.score);
  assert.equal(investigate(accepted, bookshelf.id, "burned-journal"), accepted);
  saveGame(accepted);
  assert.equal(loadGame()!.clues.filter(id => id === "burned-journal").length, 1);
});

test("Distant Note remains a saved discovery separate from the fitting note and path unlocks", () => {
  const before = library();
  const found = investigate(before, bookshelf.id, "lever");
  assert.equal(found.pendingDiscovery?.kind, "discovery");
  assert.equal(found.pendingDiscovery?.title, "Distant Note");
  assert.equal(found.pendingDiscovery?.investigationId, bookshelf.id);
  assert.equal(found.discoveries.includes("library-distant-note"), false);
  assert.equal(found.journalEntries?.["library-bookshelf:lever"]?.title, "An Unusual Fitting");
  assert.equal(found.journalEntries?.["library-bookshelf:lever"]?.category, "Investigation Notes");
  assert.doesNotMatch(found.pendingDiscovery!.story, /Music Room|Secret Tunnel/i);
  saveGame(found);
  const accepted = acceptDiscovery(loadGame()!);
  assert.ok(accepted.discoveries.includes("library-distant-note"));
  for (const field of ["unlockedRooms", "inventory", "clues", "score", "roomId", "fear", "luck"] as const) {
    assert.deepEqual(accepted[field], before[field]);
  }
  assert.equal(accepted.journalEntries?.["library-bookshelf:lever"]?.title, "An Unusual Fitting");
  assert.equal(investigate(accepted, bookshelf.id, "lever"), accepted);
  saveGame(accepted);
  assert.ok(loadGame()!.discoveries.includes("library-distant-note"));
});

test("obsolete Family Ledger fragments and pending rewards migrate away without losing desk notes or earned rewards", () => {
  const state = investigate(library(), scene.id, "ledger");
  state.clues = ["family-ledger", "family-fragment-i"];
  state.inventory = ["ancient-diary"];
  state.score = 525;
  state.journalEntries!["obsolete-ledger"] = {
    title: "Family Ledger", text: "Old fragment", category: "Family Fragments", clueId: "family-ledger",
  };
  state.journalEntries!["library-desk:letter"] = {
    title: "Sealed Correspondence", text: "Existing letter text", category: "Investigation Notes",
  };
  state.pendingDiscovery = { kind: "fragment", title: "FAMILY FRAGMENT DISCOVERED", clueId: "family-ledger", story: "Old fragment" };
  saveGame(state);
  const restored = loadGame()!;
  assert.deepEqual(restored.clues, ["family-fragment-i"]);
  assert.equal(restored.journalEntries?.["obsolete-ledger"], undefined);
  assert.equal(restored.journalEntries?.["library-desk:ledger"].title, "Family Ledger");
  assert.equal(restored.journalEntries?.["library-desk:letter"].title, "Letter to a Brother");
  assert.equal(restored.journalEntries?.["library-desk:letter"].text, "Existing letter text");
  assert.equal(restored.pendingDiscovery, undefined);
  assert.equal(restored.score, 525);
  assert.deepEqual(restored.inventory, ["ancient-diary"]);
});

test("bookshelf interactions are blocked outside the Library, in combat, or during another pending reward", () => {
  const before = library();
  const wrongRoom = { ...before, roomId: "chapel" };
  assert.equal(investigate(wrongRoom, bookshelf.id, "genealogy"), wrongRoom);
  const combat = { ...before, phase: "combat" as const };
  assert.equal(investigate(combat, bookshelf.id, "lever"), combat);
  const pending = investigate(before, bookshelf.id, "burned-journal");
  assert.equal(investigate(pending, bookshelf.id, "lever"), pending);
  assert.equal(interact(before, "library-bookshelves").pendingDiscovery, undefined);
});
