import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { ITEMS, ROOMS } from "./content";
import { EXPANSION_ROOMS } from "./expansion-content";
import { INVESTIGATIONS, investigate } from "./investigations";
import { advanceOriginalManorCompletion, createGame, enterRoom, interact, isExitAvailable, loadGame, saveGame, type GameState } from "./engine";
import { acceptDiscovery, stageDiscoveries } from "./discoveries";
import { TORN_PAGES } from "./expansion-journal";
import { isRetiredMemorandaEntry } from "./memoranda-policy";
import { artForItem, artForRoom, iconForItem } from "./artwork";

const store = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => store.set(key, value),
  removeItem: (key: string) => store.delete(key),
} });
function fresh(roomId: string): GameState {
  store.clear();
  return { ...createGame("Expansion Investigator"), roomId };
}
function reload(state: GameState): GameState { assert.ok(saveGame(state)); return loadGame()!; }
function acceptAll(state: GameState): GameState {
  let next = state;
  for (let n = 0; n < 8 && next.pendingDiscovery; n++) next = acceptDiscovery(next);
  assert.equal(next.pendingDiscovery, undefined);
  return next;
}
function page(state: GameState, index: number): GameState {
  const scene = INVESTIGATIONS.find(s => s.hotspots.some(h => h.clueId === TORN_PAGES[index][0]))!;
  let next = { ...state, roomId: scene.roomId, inventory: [...new Set([...state.inventory, "butler-key"])] };
  const chain = index === 0 ? ["lower-compartment"] : index === 1 ? ["cup", "rotate-cup"] : ["panel", "catch", "compartment"];
  for (const hotspot of chain) next = investigate(next, scene.id, hotspot);
  assert.equal(next.pendingDiscovery?.kind, "fragment");
  assert.equal(next.pendingDiscovery?.clueId, TORN_PAGES[index][0]);
  assert.equal(next.inventory.includes(TORN_PAGES[index][0]), false);
  assert.ok(!next[TORN_PAGES[index][1]]);
  return next;
}

test("new rooms have reciprocal routes, all are reachable, and the hall is a dead end", () => {
  assert.equal(EXPANSION_ROOMS.length, 12); // Eleven illustrated rooms plus the explicitly requested passage.
  assert.equal(new Set(ROOMS.map(r => r.id)).size, ROOMS.length);
  for (const room of EXPANSION_ROOMS) for (const exit of room.exits) {
    assert.ok(ROOMS.find(r => r.id === exit)?.exits.includes(room.id), `${room.id} <-> ${exit}`);
  }
  const reached = new Set(["entrance-hall"]);
  for (let n = 0; n < ROOMS.length; n++) for (const room of ROOMS) if (reached.has(room.id)) room.exits.forEach(id => reached.add(id));
  EXPANSION_ROOMS.forEach(room => assert.ok(reached.has(room.id), room.id));
  assert.deepEqual(ROOMS.find(r => r.id === "barricaded-hall")?.exits, ["hidden-passage"]);
  assert.equal(ROOMS.some(r => r.id === "decline-wing"), false);
});

test("Original Manor completion waits for the full vision route, saves its cards, and returns without ending the run", () => {
  const oldRandom = Math.random;
  Math.random = () => 0.99;
  try {
    const earlyHall = {
      ...fresh("hidden-passage"),
      discoveries: ["hidden-passage-unlocked"],
    };
    assert.equal(enterRoom(earlyHall, "barricaded-hall").originalManorCompletionStage, undefined);

    const visionDoneButNotAcknowledged = {
      ...fresh("hidden-passage"),
      mysteriousRoomEntered: true,
      roomEventFlags: ["mysterious-vision-complete"],
    };
    assert.equal(enterRoom(visionDoneButNotAcknowledged, "barricaded-hall").originalManorCompletionStage, undefined);

    const ready = {
      ...fresh("hidden-passage"),
      mysteriousRoomEntered: true,
      roomEventFlags: ["mysterious-vision-complete"],
      discoveries: ["hidden-passage-unlocked"],
    };
    const hall = enterRoom(ready, "barricaded-hall");
    assert.equal(hall.roomId, "barricaded-hall");
    assert.equal(hall.originalManorCompletionStage, "chapter");
    assert.equal(hall.phase, "playing");
    assert.equal(hall.ending, undefined);

    let resumed = reload(hall);
    assert.equal(resumed.originalManorCompletionStage, "chapter");
    resumed = advanceOriginalManorCompletion(resumed);
    assert.equal(resumed.originalManorCompletionStage, "score");
    resumed = advanceOriginalManorCompletion(resumed);
    assert.equal(resumed.originalManorCompletionStage, "leaderboard");
    resumed = advanceOriginalManorCompletion(resumed);
    assert.equal(resumed.originalManorCompletionStage, undefined);
    assert.equal(resumed.originalManorCompletionSeen, true);
    assert.equal(resumed.phase, "playing");
    resumed = reload(resumed);
    assert.equal(resumed.originalManorCompletionSeen, true);

    const returnedToPassage = enterRoom(resumed, "hidden-passage");
    const returnedToHall = enterRoom(returnedToPassage, "barricaded-hall");
    assert.equal(returnedToHall.originalManorCompletionStage, undefined);
  } finally {
    Math.random = oldRandom;
  }
});

test("all eleven panel keys and five record cards remain examinable without creating Memoranda entries", () => {
  const scene = INVESTIGATIONS.find(s => s.id === "butlers-office-key-panel")!;
  assert.equal(scene.hotspots.filter(h => h.id.startsWith("key-")).length, 11);
  assert.equal(scene.hotspots.filter(h => h.id.startsWith("card-")).length, 5);
  let state = fresh(scene.roomId);
  for (const hotspot of scene.hotspots.filter(h => h.id.startsWith("key-") || h.id.startsWith("card-"))) {
    state = investigate(state, scene.id, hotspot.id);
    assert.equal(state.pendingDiscovery, undefined);
    assert.equal(state.phase, "playing");
  }
  assert.equal(Object.keys(state.journalEntries ?? {}).length, 0);
  assert.equal(state.investigationProgress?.[scene.id]?.length, 16);
  assert.ok(scene.hotspots.some(h => h.tooltip === "Library Key" && h.journal?.text === "A brass key assigned to the Library."));
  assert.deepEqual(state.clues, []);
  assert.deepEqual(state.inventory, []);
});

test("legacy retired records remain in older saves but are identifiable for presentation filtering", () => {
  const state = fresh("portrait-gallery");
  state.investigationProgress = { "portrait-gallery-empty-frame": ["panel"] };
  state.journalEntries = {
    "portrait-gallery-empty-frame:panel": {
      title: "Hidden Panel",
      text: "Legacy record retained in the saved state.",
      category: "Investigation Notes",
    },
  };
  const loaded = reload(state);
  assert.equal(loaded.journalEntries?.["portrait-gallery-empty-frame:panel"]?.text, "Legacy record retained in the saved state.");
  assert.ok(loaded.investigationProgress?.["portrait-gallery-empty-frame"]?.includes("panel"));
  assert.equal(isRetiredMemorandaEntry(loaded.journalEntries!["portrait-gallery-empty-frame:panel"]), true);
});

test("Hidden Passage resolves to its new room illustration", () => {
  assert.equal(artForRoom("hidden-passage"), "/images/hidden-passage.webp");
});

test("replacement room illustrations and item icons resolve to their assets", () => {
  assert.equal(artForRoom("entrance-hall"), "/images/entrance-hall.webp");
  assert.equal(artForRoom("cellar"), "/images/cellar.webp");
  assert.equal(artForRoom("servant-corridor"), "/images/servant-corridor.webp");
  assert.equal(artForItem("red-gem"), "/images/red-gem.webp");
  assert.equal(iconForItem("red-gem"), "/images/icon-red-gem.webp");
  assert.equal(iconForItem("blackthorn-dagger"), "/images/icon-blackthorn-dagger.webp");
  assert.equal(iconForItem("unknown-key"), "/images/icon-keepers-key.webp");
  assert.equal(iconForItem("chainmail"), "/images/icon-chainmail.webp");
  assert.equal(iconForItem("skull-ring"), "/images/icon-skull-ring.webp");
  assert.equal(iconForItem("family-seal-ring"), "/images/icon-family-seal-ring.webp");
  assert.equal(iconForItem("butler-key"), "/images/icon-butler-key.webp");
  assert.equal(iconForItem("blackthorn-journal"), "/images/icon-blackthorn-journal.webp");
  for (const [itemId, path] of [
    ["kitchen-knife", "/images/icon-table-knife.png"],
    ["heavy-coat", "/images/icon-heavy-coat.png"],
    ["silver-crucifix", "/images/icon-silver-crucifix.png"],
    ["clear-potion", "/images/icon-clear-potion.png"],
    ["blue-potion", "/images/icon-blue-potion.png"],
    ["green-potion", "/images/icon-green-potion.png"],
    ["purple-potion", "/images/icon-purple-potion.png"],
  ] as const) {
    assert.equal(iconForItem(itemId), path);
    assert.ok(existsSync(new URL(`../../public${path}`, import.meta.url)), path);
  }
});

test("Dining Room rewards the Table Knife and Chapel altar rewards the Silver Crucifix", () => {
  const dining = interact(fresh("dining-room"), "dining-under");
  assert.ok(dining.inventory.includes("kitchen-knife"));
  assert.equal(ITEMS.find(item => item.id === "kitchen-knife")?.name, "Table Knife");
  assert.ok(!dining.inventory.includes("silver-crucifix"));

  const chapel = interact(fresh("chapel"), "chapel-altar");
  assert.ok(chapel.inventory.includes("silver-crucifix"));
});

test("legacy diary and Blackthorn Journal remain distinct items with separate artwork", () => {
  assert.equal(ITEMS.find(item => item.id === "unknown-key")?.name, "Keeper's Key");
  assert.equal(artForItem("unknown-key"), "/images/keepers-key.webp");
  assert.equal(ITEMS.find(item => item.id === "keepers-tome")?.name, "Keeper's Tome");
  assert.equal(artForItem("keepers-tome"), "/images/keepers-tome.webp");
  assert.equal(ITEMS.find(item => item.id === "ancient-diary")?.name, "Ancient Diary");
  assert.equal(artForItem("ancient-diary"), "/images/ancient-diary.webp");
  assert.equal(ITEMS.find(item => item.id === "blackthorn-journal")?.name, "Blackthorn Journal");
  assert.equal(artForItem("blackthorn-journal"), "/images/blackthorn-journal.webp");
  assert.equal(iconForItem("keepers-tome"), "/images/icon-keepers-tome.webp");
  assert.equal(iconForItem("blackthorn-journal"), "/images/icon-blackthorn-journal.webp");
});

test("the lower compartment consumes its Butler Key after unlocking", () => {
  let state = fresh("butlers-office");
  state = investigate(state, "butlers-office-key-panel", "lower-compartment");
  assert.equal(state.pendingDiscovery?.kind, "locked");
  assert.deepEqual(state.investigationProgress?.["butlers-office-key-panel"], undefined);
  state = acceptAll(reload(state));
  state = { ...state, roomId: "archives" };
  const next = interact(state, "archives-key");
  state = stageDiscoveries(state, next, { kind: "item", title: "ITEM FOUND", story: "", itemId: "butler-key" });
  assert.equal(state.inventory.includes("butler-key"), false);
  state = { ...state, roomId: "butlers-office" };
  assert.equal(investigate(state, "butlers-office-key-panel", "lower-compartment"), state);
  assert.equal(investigate({ ...state, pendingDiscovery: undefined }, "butlers-office-key-panel", "lower-compartment").pendingDiscovery?.kind, "locked");
  state = acceptAll(state);
  state = investigate(state, "butlers-office-key-panel", "lower-compartment");
  assert.equal(state.pendingDiscovery?.clueId, "torn-journal-page-i");
  state = acceptAll(reload(state));
  assert.equal(state.TornJournalPageICollected, true);
  assert.equal(state.inventory.includes("butler-key"), false);
  assert.ok(state.usedItems.includes("butler-key"));
  assert.ok(state.discoveries.includes("office-key-panel"));
});

test("the frame needs both fittings; optional observations remain available after its page", () => {
  let state = fresh("portrait-gallery");
  assert.equal(investigate(state, "portrait-gallery-empty-frame", "compartment"), state);
  state = investigate(state, "portrait-gallery-empty-frame", "panel");
  assert.equal(investigate(state, "portrait-gallery-empty-frame", "compartment"), state);
  state = investigate(state, "portrait-gallery-empty-frame", "catch");
  state = investigate(state, "portrait-gallery-empty-frame", "compartment");
  assert.ok(!state.discoveries.includes("gallery-frame"));
  state = acceptAll(state);
  assert.ok(state.discoveries.includes("gallery-frame"));
  state = investigate(state, "portrait-gallery-empty-frame", "nameplate");
  assert.equal(state.journalEntries?.["portrait-gallery-empty-frame:nameplate"], undefined);
  assert.ok(state.investigationProgress?.["portrait-gallery-empty-frame"]?.includes("nameplate"));
  assert.equal(INVESTIGATIONS.find(scene => scene.id === "portrait-gallery-empty-frame")?.hotspots.find(h => h.id === "nameplate")?.journal?.text.includes("The identification plaque has been removed"), true);
  assert.ok(state.investigationProgress?.["portrait-gallery-empty-frame"]?.includes("panel"));
  assert.equal(state.journalEntries?.["portrait-gallery-empty-frame:panel"], undefined);
});

test("frame fittings keep separate touch targets after the compartment appears on narrow phones", () => {
  const scene = INVESTIGATIONS.find(s => s.id === "portrait-gallery-empty-frame")!;
  for (const width of [300, 370, 520]) {
    const height = width * 1.5;
    const boxes = scene.hotspots.filter(h => ["panel", "catch", "compartment"].includes(h.id)).map(h => {
      const [x, y, w, hgt] = h.bounds;
      return { id: h.id, x: width * x / 100, y: height * y / 100, w: Math.max(30, width * w / 100), h: Math.max(30, height * hgt / 100) };
    });
    for (const a of boxes) for (const b of boxes) if (a.id !== b.id) {
      assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y,
        `${a.id} and ${b.id} overlap at ${width}px`);
    }
  }
});

test("the trophy mechanism is the sole new route unlock and waits for reward acceptance", () => {
  let state = fresh("trophy-room");
  assert.equal(isExitAvailable(state, "hidden-passage"), false);
  assert.equal(investigate(state, "trophy-room-centerpiece", "rotate-cup"), state);
  state = page(state, 1);
  assert.equal(isExitAvailable(state, "hidden-passage"), false);
  state = acceptDiscovery(reload(state));
  assert.equal(isExitAvailable(state, "hidden-passage"), true);
  assert.equal(state.TornJournalPageIICollected, true);
  state = acceptAll(state);
  state = enterRoom(state, "hidden-passage");
  assert.equal(state.roomId, "hidden-passage");
  state = enterRoom(state, "barricaded-hall");
  assert.equal(state.roomId, "barricaded-hall");
  assert.equal(isExitAvailable(state, "decline-wing"), false);
  state = enterRoom(state, "hidden-passage");
  assert.equal(state.roomId, "hidden-passage");
});

for (const order of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) {
  test(`journal reconstruction is acceptance-based, saved, and idempotent in order ${order.join(",")}`, () => {
    let state = fresh("entrance-hall");
    for (let n = 0; n < 3; n++) {
      state = reload(page(state, order[n]));
      assert.equal(state.journalEntries?.["adrian-blackthorn-journal"], undefined);
      state = acceptDiscovery(state);
      if (n === 2) {
        assert.equal(state.pendingDiscovery?.kind, "fragment");
        assert.equal(state.pendingDiscovery?.clueId, "adrian-blackthorn-journal");
        assert.equal(state.pendingDiscovery?.journalEntry?.title, "Adrian Blackthorn's Journal");
        assert.equal(state.pendingDiscovery?.story, "Three damaged journal pages have been reconstructed into a recovered journal entry written by Adrian Blackthorn.");
        assert.equal(state.pendingDiscovery?.following?.[0]?.itemId, "blackthorn-journal");
        assert.ok(!(state.memorandaNewEntryIds ?? []).some(id => id.startsWith("torn-journal-page-")));
        state = reload(state);
        assert.equal(state.pendingDiscovery?.clueId, "adrian-blackthorn-journal");
      }
      state = acceptAll(state);
      if (n < 2) {
        assert.equal(state.journalEntries?.["adrian-blackthorn-journal"], undefined);
        assert.equal(state.memorandaUnread, true);
        assert.ok(state.memorandaNewEntryIds?.includes(TORN_PAGES[order[n]][0]));
        assert.equal(state.clues.filter(id => id.startsWith("torn-journal-page")).length, n + 1);
        assert.equal(state.inventory.filter(id => id.startsWith("torn-journal-page")).length, 0);
        assert.equal(Object.values(state.journalEntries ?? {}).filter(entry => entry.clueId?.startsWith("torn-journal-page")).length, n + 1);
      }
    }
    assert.equal(state.inventory.filter(id => id.startsWith("torn-journal-page")).length, 0);
    assert.equal(state.clues.filter(id => id.startsWith("torn-journal-page")).length, 0);
    assert.equal(Object.values(state.journalEntries ?? {}).filter(entry => entry.clueId?.startsWith("torn-journal-page")).length, 0);
    assert.equal(state.memorandaUnread, true);
    assert.ok(state.memorandaNewEntryIds?.includes("adrian-blackthorn-journal"));
    assert.equal(state.journalEntries?.["adrian-blackthorn-journal"]?.title, "Adrian Blackthorn's Journal");
    assert.equal(state.journalEntries?.["adrian-blackthorn-journal"]?.subtitle, "Reconstructed from recovered journal pages.");
    assert.equal(state.journalEntries?.["adrian-blackthorn-journal"]?.category, "Family Fragments");
    assert.equal(state.clues.filter(id => id === "adrian-blackthorn-journal").length, 1);
    assert.equal(state.inventory.filter(id => id === "blackthorn-journal").length, 1);
    assert.equal(state.inventory.includes("ancient-diary"), false);
    TORN_PAGES.forEach(([, flag]) => assert.equal(state[flag], true));
    const score = state.score;
    state = reload({ ...state, memorandaUnread: false });
    assert.equal(state.memorandaUnread, false);
    assert.equal(state.score, score);
    assert.equal(Object.keys(state.journalEntries ?? {}).filter(id => id === "adrian-blackthorn-journal").length, 1);
    assert.equal(investigate({ ...state, roomId: "portrait-gallery" }, "portrait-gallery-empty-frame", "compartment").pendingDiscovery, undefined);
  });
}

test("completed legacy page records grant Blackthorn Journal once without migrating Ancient Diary", () => {
  let state = fresh("entrance-hall");
  state.TornJournalPageICollected = true;
  state.TornJournalPageIICollected = true;
  state.TornJournalPageIIICollected = true;
  state.clues = ["adrian-blackthorn-journal"];
  state.journalEntries = {
    "adrian-blackthorn-journal": {
      title: "Adrian Blackthorn's Journal",
      subtitle: "Reconstructed from recovered journal pages.",
      category: "Family Fragments",
      clueId: "adrian-blackthorn-journal",
      text: '"It\'s not even a door.\n\nWhy do I even call it a door?"\n\n— Adrian Blackthorn',
    },
  };
  state.inventory = ["ancient-diary"];
  state = reload(state);
  assert.equal(state.pendingDiscovery?.itemId, "blackthorn-journal");
  assert.equal(Boolean(state.pendingDiscovery?.following?.some(reward => reward.itemId === "blackthorn-journal")), false);
  state = reload(state);
  assert.equal(state.pendingDiscovery?.itemId, "blackthorn-journal");
  state = acceptDiscovery(state);
  assert.ok(state.inventory.includes("ancient-diary"));
  assert.ok(state.inventory.includes("blackthorn-journal"));
  assert.equal(state.pendingDiscovery, undefined);
});

test("legacy page items and pending cards migrate to knowledge without premature acceptance", () => {
  assert.ok(!ITEMS.some(item => item.id.startsWith("torn-journal-page")));
  let state = fresh("butlers-office");
  state = reload({ ...state, inventory: ["torn-journal-page-i"] });
  assert.deepEqual(state.inventory, []);
  assert.ok(state.clues.includes("torn-journal-page-i"));
  assert.equal(state.journalEntries?.["torn-journal-page-i"]?.category, "Family Fragments");
  assert.ok(state.discoveries.includes("office-key-panel"));
  assert.equal(state.journalEntries?.["adrian-blackthorn-journal"], undefined);

  state = reload({
    ...state,
    pendingDiscovery: { kind: "item", itemId: "torn-journal-page-iii", title: "ITEM FOUND",
      story: "A torn page.", completesChoiceId: "gallery-frame" },
  });
  assert.equal(state.pendingDiscovery?.kind, "fragment");
  assert.equal(state.pendingDiscovery?.clueId, "torn-journal-page-iii");
  assert.ok(!state.clues.includes("torn-journal-page-iii"));
  assert.ok(!state.TornJournalPageIIICollected);
  state = acceptDiscovery(state);
  assert.ok(state.clues.includes("torn-journal-page-iii"));
  assert.equal(state.inventory.length, 0);
  assert.equal(state.TornJournalPageIIICollected, true);
});

test("guest interactions have no fragment, item, or progression rewards", () => {
  const room = ROOMS.find(r => r.id === "guest-suite")!;
  assert.equal(room.choices.length, 5);
  let state = fresh(room.id);
  for (const choice of room.choices) state = interact(state, choice.id);
  assert.deepEqual(state.inventory, []);
  assert.deepEqual(state.clues, []);
  assert.equal(state.pendingDiscovery, undefined);
  assert.equal(state.phase, "playing");
  assert.ok(!state.discoveries.includes("hidden-passage-unlocked"));
  assert.deepEqual(state.journalEntries ?? {}, {});
});
