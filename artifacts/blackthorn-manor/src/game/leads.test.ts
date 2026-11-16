import assert from "node:assert/strict";
import test from "node:test";
import { createGame, loadGame, saveGame, type GameState } from "./engine";
import { acceptDiscovery } from "./discoveries";
import { INVESTIGATIONS } from "./investigations";
import { LEADS, LEAD_CHAPTERS } from "./lead-catalog";
import { getCurrentLeads, getLeadMemorandaIds, getLeads, reconcileLeads } from "./leads";
import { allocateLeadLines } from "./lead-layout";

const store = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => store.set(key, value),
  removeItem: (key: string) => store.delete(key),
} });
const fresh = (patch: Partial<GameState> = {}) => ({ ...createGame("Lead tests"), ...patch });
const lead = (id: string) => LEADS.find(entry => entry.id === id)!;
const status = (game: GameState, id: string) => getLeads(game).find(entry => entry.id === id)!.state;

test("the catalog has unique stable IDs and ten narrative chapters", () => {
  assert.equal(LEAD_CHAPTERS.length, 10);
  assert.equal(LEADS.length, new Set(LEADS.map(lead => lead.id)).size);
  assert.equal(getCurrentLeads(fresh()).length, 0);
  assert.equal(status(fresh(), "fathers-love"), "inactive");
});

test("every linked investigation key corresponds to registered content", () => {
  const keys = new Set(INVESTIGATIONS.flatMap(scene => scene.hotspots.filter(h => h.journal).map(h => `${scene.id}:${h.id}`)));
  for (const lead of LEADS) for (const id of lead.entries.filter(id => !id.startsWith("clue:"))) assert.ok(keys.has(id), `${lead.id}: ${id}`);
});

test("any one linked entry activates a Lead, without acquisition order", () => {
  for (const id of ["hidden-heir-page", "first-heir-name"]) {
    assert.equal(status(fresh({ clues: [id] }), "unnamed-heir"), "current");
  }
  const note = { title: "A Name Worn Away", text: "", category: "Investigation Notes" as const };
  assert.equal(status(fresh({ journalEntries: { "nursery-wooden-horse:nameplate": note } }), "unnamed-heir"), "current");
});

test("approved Lead description revisions are present", () => {
  assert.equal(lead("children-of-the-manor").description,
    "Investigate the signs left in the Manor and what they suggest about the children who lived there.");
  assert.equal(lead("journal-in-pieces").description,
    "Recover the missing pages and follow the trail left behind by their author.");
  assert.equal(lead("family-record").description,
    "Determine why parts of the Blackthorn family history refuse to align.");
  assert.equal(lead("interred-and-remembered").description,
    "Piece together the story preserved among the dead.");
});

test("Blackthorn bridge activates after three unique wing rooms only when no other Lead is current", () => {
  assert.equal(status(fresh({ roomId: "entrance-hall", visitedRooms: ["front-gate", "entrance-hall"] }), "blackthorn-family-bridge"), "inactive");
  assert.equal(status(fresh({ roomId: "library", visitedRooms: ["front-gate", "entrance-hall", "library"] }), "blackthorn-family-bridge"), "current");
  assert.equal(status(fresh({
    roomId: "library", visitedRooms: ["front-gate", "entrance-hall", "library"], clues: ["warm-cradle"],
  }), "blackthorn-family-bridge"), "inactive");
  assert.equal(status(fresh({
    roomId: "trophy-room", visitedRooms: ["front-gate", "master-bedroom", "trophy-room"], clues: ["returning-footprints"],
  }), "blackthorn-family-bridge"), "inactive");
});

test("Blackthorn bridge waits through a meaningful Lead, then completes on its activation", () => {
  let state = reconcileLeads(fresh({
    roomId: "library", visitedRooms: ["front-gate", "entrance-hall", "library"], clues: ["warm-cradle"],
  }));
  assert.equal(status(state, "children-of-the-manor"), "current");
  assert.equal(status(state, "blackthorn-family-bridge"), "inactive");

  state = reconcileLeads({ ...state, inventory: ["red-gem"] });
  assert.equal(status(state, "children-of-the-manor"), "completed");
  assert.equal(status(state, "blackthorn-family-bridge"), "current");

  state = reconcileLeads({ ...state, clues: [...state.clues, "hidden-heir-page"] });
  assert.equal(status(state, "unnamed-heir"), "current");
  assert.equal(status(state, "blackthorn-family-bridge"), "completed");
});

test("Blackthorn bridge may coexist with Manor Welcomes You and ignores it for completion", () => {
  let state = reconcileLeads(fresh({
    roomId: "trophy-room", visitedRooms: ["front-gate", "master-bedroom", "trophy-room"],
  }));
  state = reconcileLeads({ ...state, clues: ["returning-footprints"] });
  assert.equal(status(state, "manor-welcomes-you"), "current");
  assert.equal(status(state, "blackthorn-family-bridge"), "current");
  assert.notEqual(status(state, "blackthorn-family-bridge"), "completed");
});

test("Original Manor bridge waits for a real regional Lead and then completes", () => {
  let state = reconcileLeads(fresh({ roomId: "ancient-entrance", visitedRooms: ["front-gate", "ancient-entrance"] }));
  assert.equal(status(state, "original-manor-bridge"), "current");
  state = reconcileLeads({ ...state, clues: ["stone-channels"] });
  assert.equal(status(state, "seal-beneath-manor"), "current");
  assert.equal(status(state, "original-manor-bridge"), "completed");
});

test("pending, unaccepted rewards do not activate or complete Leads", () => {
  const state = fresh({ pendingDiscovery: { kind: "fragment", title: "Found", story: "", clueId: "warm-cradle" } });
  assert.equal(status(state, "children-of-the-manor"), "inactive");
  const accepted = acceptDiscovery({ ...state, inventory: ["red-gem"] });
  assert.equal(status(accepted, "children-of-the-manor"), "completed");
  assert.ok(!getCurrentLeads(accepted).some(entry => entry.id === "children-of-the-manor"));
  assert.ok(!accepted.leadProgress?.revealedIds.includes("children-of-the-manor"));
  const pendingItem = fresh({ clues: ["warm-cradle"], pendingDiscovery: { kind: "item", title: "Found", story: "", itemId: "red-gem" } });
  assert.equal(status(pendingItem, "children-of-the-manor"), "current");
  assert.equal(status(acceptDiscovery(pendingItem), "children-of-the-manor"), "completed");
});

test("later Primary wins; only one Primary is visible, then ordered Supporting Leads", () => {
  const state = fresh({ clues: ["returning-footprints", "warm-cradle", "hidden-heir-page", "oath-under-stone", "stone-channels", "chapel-burial"] });
  assert.deepEqual(getCurrentLeads(state).map(l => l.id), ["seal-beneath-manor", "interred-and-remembered", "witness-bound-below"]);
  assert.equal(status(state, "manor-welcomes-you"), "hidden");
  assert.equal(status(state, "unnamed-heir"), "hidden");
});

test("Chapter II prioritizes Witness, Staff Records, Unnamed Heir, then Children", () => {
  const chapterLeads = LEADS.filter(entry => entry.chapter === 2 && !entry.bridge)
    .sort((a, b) => a.order - b.order)
    .map(entry => entry.id);
  assert.deepEqual(chapterLeads, [
    "unrecorded-room", "witness-bound-below", "staff-missing-records", "unnamed-heir", "children-of-the-manor",
  ]);
  const note = (title: string) => ({ title, text: "", category: "Investigation Notes" as const });
  const state = fresh({
    clues: ["hollow-library-wall", "oath-under-stone", "hidden-heir-page", "warm-cradle"],
    journalEntries: {
      "butlers-office-key-panel:empty-hook": note("Empty Key Hook"),
      "butlers-office-key-panel:missing-card": note("Missing Record Card"),
    },
  });
  assert.deepEqual(getCurrentLeads(state).map(entry => entry.id), [
    "unrecorded-room", "witness-bound-below", "staff-missing-records",
  ]);
  assert.deepEqual(lead("witness-bound-below").completion, { item: "blackthorn-dagger" });
  assert.equal(status(state, "unnamed-heir"), "hidden");
  assert.equal(status(state, "children-of-the-manor"), "hidden");
});

test("three Supporting Leads can fill the block without a Primary", () => {
  const state = fresh({ clues: ["warm-cradle", "hidden-heir-page", "oath-under-stone"] });
  assert.deepEqual(getCurrentLeads(state).map(l => l.id), ["witness-bound-below", "unnamed-heir", "children-of-the-manor"]);
});

test("Hidden Leads complete and automatically promote without a backlog display", () => {
  let state = reconcileLeads(fresh({
    clues: ["warm-cradle", "hidden-heir-page", "oath-under-stone", "chapel-burial", "passage-inscription"],
    discoveries: ["ancient-well-stones"],
  }));
  assert.equal(status(state, "witness-bound-below"), "current");
  state = reconcileLeads({ ...state, inventory: ["blackthorn-dagger"], windingPassagesSolved: true });
  assert.equal(status(state, "witness-bound-below"), "completed");
  assert.ok(getCurrentLeads(state).some(l => l.id === "unnamed-heir"));
});

test("completion and historical ownership latch after item consumption", () => {
  let state = reconcileLeads(fresh({ clues: ["warm-cradle"], inventory: ["red-gem"] }));
  state = reconcileLeads({ ...state, inventory: [], usedItems: [] });
  assert.equal(status(state, "children-of-the-manor"), "completed");
  assert.ok(state.leadProgress?.acquiredItemIds.includes("red-gem"));
});

test("all-of completions accept prerequisites acquired at different times", () => {
  let state = reconcileLeads(fresh({ clues: ["hollow-library-wall"], inventory: ["ancient-diary"] }));
  assert.equal(status(state, "unrecorded-room"), "current");
  state = reconcileLeads({ ...state, inventory: [], visitedRooms: ["front-gate", "cellar"] });
  assert.equal(status(state, "unrecorded-room"), "current");
  state = reconcileLeads({ ...state, inventory: ["blackthorn-journal"] });
  assert.equal(status(state, "unrecorded-room"), "completed");
});

test("merged pages preserve page-based completions and link to the reconstructed journal", () => {
  const state = fresh({ clues: ["adrian-blackthorn-journal", "hidden-heir-page"], TornJournalPageICollected: true });
  assert.equal(status(state, "unnamed-heir"), "completed");
  assert.equal(status(state, "staff-missing-records"), "completed");
  assert.equal(status(state, "journal-in-pieces"), "current");
  assert.deepEqual(getLeadMemorandaIds(state, lead("journal-in-pieces")), ["adrian-blackthorn-journal"]);
});

test("a journal is required along with visiting Ancient Entrance", () => {
  assert.notEqual(status(fresh({ visitedRooms: ["ancient-entrance"] }), "journal-in-pieces"), "completed");
  assert.equal(status(fresh({ visitedRooms: ["ancient-entrance"], clues: ["adrian-blackthorn-journal"] }), "journal-in-pieces"), "completed");
});

test("Adrian’s Investigation requires the reconstructed journal and either passage clue", () => {
  assert.equal(status(fresh({ clues: ["adrian-blackthorn-journal"] }), "adrians-investigation"), "inactive");
  assert.equal(status(fresh({ clues: ["passage-inscription"] }), "adrians-investigation"), "inactive");
  assert.equal(status(fresh({ clues: ["carved-writings"] }), "adrians-investigation"), "inactive");
  assert.equal(status(fresh({ clues: ["adrian-blackthorn-journal", "passage-inscription"] }), "adrians-investigation"), "current");
  assert.equal(status(fresh({ clues: ["adrian-blackthorn-journal", "carved-writings"] }), "adrians-investigation"), "current");
  assert.equal(status(fresh({
    clues: ["passage-inscription"], windingPassagesSolved: true,
  }), "adrians-investigation"), "inactive");
  assert.equal(status(fresh({
    clues: ["adrian-blackthorn-journal", "carved-writings"], windingPassagesSolved: true,
  }), "adrians-investigation"), "completed");
});

test("water events activate without creating fabricated Memoranda entries", () => {
  for (const event of ["ancient-well-stones", "ancient-well-offering-shelf"]) {
    const state = fresh({ discoveries: [event] });
    assert.equal(status(state, "water-remembers"), "current");
    assert.deepEqual(getLeadMemorandaIds(state, lead("water-remembers")), []);
    assert.deepEqual(state.journalEntries ?? {}, {});
  }
  const state = fresh({ pendingEncounter: { monsterId: "wellspeaker", choiceId: "ancient-well-depths", stage: "intro" } });
  assert.equal(status(state, "water-remembers"), "current");
  assert.equal(status({ ...state, defeatedMonsters: ["wellspeaker"] }, "water-remembers"), "completed");
});

test("puzzle, Keeper, Kindred, and boss rewards use their actual durable state", () => {
  const state = fresh({
    windingPassagesSolved: true, defeatedMonsters: ["keeper", "kindred"],
    clues: ["blackthorn-fall", "adrian-blackthorn-journal", "passage-inscription"], inventory: ["true-eye"],
  });
  for (const id of ["adrians-investigation", "seal-beneath-manor", "interred-and-remembered", "ritual-and-crimson-eye"]) assert.equal(status(state, id), "completed");
  assert.notEqual(status({ ...state, inventory: [] }, "ritual-and-crimson-eye"), "completed");
});

test("Awakening completes after the Original Manor sequence and unlocks The Last Days bridge", () => {
  assert.equal(status(fresh({ mysteriousRoomEntered: true }), "awakening"), "inactive");
  const vision = fresh({ roomEventFlags: ["mysterious-vision-complete"] });
  assert.equal(status(vision, "awakening"), "current");
  assert.equal(status(vision, "last-days-bridge"), "inactive");
  const viewed = reconcileLeads({ ...vision, originalManorCompletionSeen: true });
  assert.equal(status(viewed, "awakening"), "completed");
  assert.equal(status(viewed, "last-days-bridge"), "current");
  for (const id of ["fathers-love", "music-to-remember", "grounds-beyond-house", "edge-of-estate", "moor-gate"]) assert.equal(status(viewed, id), "inactive");
});

test("many-to-many linking highlights only acquired real entry IDs", () => {
  const state = fresh({ journalEntries: { "library-desk:letter": { title: "Letter to a Brother", text: "", category: "Investigation Notes" } } });
  for (const id of ["inherited-not-built", "name-in-fragments"]) assert.deepEqual(getLeadMemorandaIds(state, lead(id)), ["library-desk:letter"]);
  assert.deepEqual(getLeadMemorandaIds(fresh({ clues: ["warm-cradle"] }), lead("children-of-the-manor")), ["clue:warm-cradle"]);
});

test("legacy saves migrate additively without changing progression, queues, or unread state", () => {
  store.clear();
  const old = fresh({
    clues: ["warm-cradle"], inventory: ["red-gem"], roomId: "library",
    memorandaNewEntryIds: ["clue:warm-cradle"],
    pendingDiscovery: { kind: "item", title: "Item Found", story: "Pending", itemId: "true-eye" },
  });
  store.set("blackthorn-manor-save-v1", JSON.stringify(old));
  const loaded = loadGame()!;
  assert.equal(status(loaded, "children-of-the-manor"), "completed");
  for (const key of ["inventory", "roomId", "score", "memorandaNewEntryIds", "pendingDiscovery", "defeatedMonsters", "visitedRooms"] as const) assert.equal(JSON.stringify(loaded[key]), JSON.stringify(old[key]), key);
  assert.ok(!loaded.leadProgress?.acquiredItemIds.includes("true-eye"));
  loaded.leadProgress!.revealedIds = ["unnamed-heir"];
  saveGame(loaded);
  assert.ok(loadGame()!.leadProgress!.revealedIds.includes("unnamed-heir"));
});

test("completion remains latched after save/load and a new run starts without old Leads", () => {
  store.clear();
  const state = reconcileLeads(fresh({ clues: ["warm-cradle"], inventory: ["red-gem"] }));
  saveGame({ ...state, inventory: [] });
  assert.equal(status(loadGame()!, "children-of-the-manor"), "completed");
  assert.deepEqual(getCurrentLeads(createGame("New run")), []);
});

test("only truncated descriptions expand and second/third borrow from each other", () => {
  assert.deepEqual(allocateLeadLines([2, 4, 3], 0, 3), [2, 2, 2]);
  assert.deepEqual(allocateLeadLines([2, 4, 3], 1, 3), [2, 4, 0]);
  assert.deepEqual(allocateLeadLines([2, 4, 3], 2, 3), [2, 1, 3]);
  assert.deepEqual(allocateLeadLines([2, 4, 3], null, 3), [2, 2, 2]);
});

test("top expansion shortens third first, then second, never hides titles", () => {
  assert.deepEqual(allocateLeadLines([3, 4, 3], 0, 3), [3, 2, 1]);
  assert.deepEqual(allocateLeadLines([6, 4, 3], 0, 3), [6, 0, 0]);
  assert.deepEqual(allocateLeadLines([8, 4, 3], 0, 3), [6, 0, 0]);
});
