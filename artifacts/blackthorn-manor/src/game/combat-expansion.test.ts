import assert from "node:assert/strict";
import test from "node:test";
import { existsSync } from "node:fs";
import {
  beginPendingEncounter, canUseCombatItem, chooseWindingPassage, combatTurn, continueCombatDialogue,
  createGame, enterRoom, getRoom, interact, isExitAvailable, leavePendingEncounter, loadGame,
  saveGame, startCombat, type GameState,
} from "./engine";
import { acceptDiscovery, stageDiscoveries } from "./discoveries";
import { combatDialogue, defeatNarrative } from "./combat-lore";
import { artForEncounter, artForItem, artForMonster } from "./artwork";
import { isFinalEnemyDefeat } from "./encounter-transitions";

const store = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => store.set(key, value),
} });
function fixed<T>(value: number | number[], work: () => T): T {
  const old = Math.random;
  let i = 0;
  Math.random = () => Array.isArray(value) ? value[i++] ?? .99 : value;
  try { return work(); } finally { Math.random = old; }
}
function fresh(roomId: string): GameState {
  store.clear();
  return { ...createGame("Combat Expansion Heir"), roomId, skill: 100, fear: 0, luck: 0, inventory: [] };
}
function acknowledge(state: GameState): GameState {
  while (state.combat?.dialogueQueue?.length) state = continueCombatDialogue(state);
  return state;
}
function finish(state: GameState, rng = .99) {
  return fixed(rng, () => combatTurn({
    ...state, combat: { ...state.combat!, enemyStamina: 1, dialogueQueue: [] },
  }, "attack"));
}

test("each new monster has separate existing battle and encounter artwork", () => {
  for (const id of ["watcher", "wellspeaker", "kindred", "bell-ringer", "keeper", "bat-swarm"]) {
    const battle = artForMonster(id)!;
    const encounter = artForEncounter(id)!;
    assert.notEqual(battle, encounter);
    for (const path of [battle, encounter]) {
      assert.ok(existsSync(new URL(`../../public${path}`, import.meta.url)), path);
    }
  }
});

test("Bat Swarm battle art uses the supplied illustration and keeps its encounter art separate", () => {
  assert.equal(artForMonster("bat-swarm"), "/images/bat-swarm.webp");
  assert.equal(artForEncounter("bat-swarm"), "/images/encounter-bat-swarm.webp");
  for (const path of [artForMonster("bat-swarm"), artForEncounter("bat-swarm")]) {
    assert.ok(existsSync(new URL(`../../public${path}`, import.meta.url)), path);
  }
});

test("updated Lord Blackthorn and Bell Ringer artwork uses the supplied assets", () => {
  const expected = [
    [artForMonster("lord-blackthorn"), "/images/lord-blackthorn.webp"],
    [artForMonster("lord-blackthorn", true), "/images/lord-blackthorn-phase2.webp"],
    [artForMonster("bell-ringer"), "/images/the-bell-ringer.webp"],
    [artForEncounter("bell-ringer"), "/images/encounter-the-bell-ringer.webp"],
  ] as const;
  for (const [actual, path] of expected) {
    assert.equal(actual, path);
    assert.ok(existsSync(new URL(`../../public${path}`, import.meta.url)), path);
  }
});

test("replacement Family Seal Ring and monster artwork uses the supplied assets", () => {
  const expected = [
    [artForItem("family-seal-ring"), "/images/family-seal-ring.webp"],
    [artForMonster("butler"), "/images/butler.webp"],
    [artForMonster("hanging-lady"), "/images/hanging-lady.webp"],
    [artForEncounter("hanging-lady"), "/images/encounter-the-hanging-lady.webp"],
    [artForMonster("shadow-hound"), "/images/shadow-hound-gallery.webp"],
  ] as const;
  for (const [actual, path] of expected) {
    assert.equal(actual, path);
    assert.ok(existsSync(new URL(`../../public${path}`, import.meta.url)), path);
  }
});

test("room encounters wait for Begin Combat; Leave has no rewards or completion and permits retry", () => {
  for (const [room, choice, monster] of [
    ["stone-halls", "stone-halls-weathered-reliefs", "watcher"],
    ["ancient-well", "ancient-well-depths", "wellspeaker"],
    ["crypts-and-catacombs", "crypts-listen", "kindred"],
    ["ritual-chamber", "ritual-chamber-confront", "lord-blackthorn"],
    ["dining-room", "dining-seat", "butler"],
  ]) {
    const before = fresh(room!);
    const intro = interact(before, choice!);
    assert.equal(intro.phase, "playing");
    assert.equal(intro.pendingEncounter?.monsterId, monster);
    assert.equal(intro.combat, undefined);
    assert.deepEqual(intro.inventory, before.inventory);
    assert.ok(!intro.discoveries.includes(choice!));
    assert.equal(enterRoom(intro, getRoom(room!)!.exits[0]!), intro);
    saveGame(intro);
    const left = leavePendingEncounter(loadGame()!);
    assert.equal(left.score, before.score);
    assert.ok(!left.discoveries.includes(choice!));
    const battle = beginPendingEncounter(interact(left, choice!));
    assert.equal(battle.phase, "combat");
    assert.equal(battle.combat?.monsterId, monster);
  }
});

test("the Sanctuary note is accepted before its encounter and is not lost on leaving", () => {
  const before = fresh("sanctuary");
  const next = fixed(.99, () => interact(before, "sanctuary-dais"));
  assert.equal(next.pendingEncounter?.monsterId, "bell-ringer");
  const note = stageDiscoveries(before, next, {
    kind: "discovery", title: "Prayer Plaque", clueId: "prayer-plaque", story: "The inscription.",
  });
  assert.equal(beginPendingEncounter(note), note);
  const accepted = acceptDiscovery(note);
  const left = leavePendingEncounter(accepted);
  assert.ok(left.clues.includes("prayer-plaque"));
  assert.equal(interact(left, "sanctuary-dais").pendingEncounter?.monsterId, "bell-ringer");
});

test("wrong-turn battles bypass introductions, reset the puzzle, and can repeat without false flee victories", () => {
  const initial = { ...fresh("winding-passages"), windingPuzzleStage: 0 as const };
  const battle = fixed(.01, () => chooseWindingPassage(initial, "center"));
  assert.equal(battle.pendingEncounter?.stage, "combat");
  assert.equal(battle.pendingDiscovery, undefined);
  assert.equal(battle.windingPuzzleStage, undefined);
  const won = finish(battle);
  assert.ok(won.pendingDiscovery?.itemId?.endsWith("-potion"));
  const claimed = acceptDiscovery(won);
  const repeat = fixed(.01, () => chooseWindingPassage({ ...claimed, windingPuzzleStage: 0 }, "center"));
  const fled = fixed(.99, () => combatTurn(repeat, "flee"));
  assert.equal(fled.pendingEncounter, undefined);
  assert.equal(fled.pendingDiscovery, undefined);
  assert.equal(isFinalEnemyDefeat(repeat, fled), false);
  const wonAgain = finish(repeat);
  assert.equal(wonAgain.score, repeat.score + 100);
  assert.equal(isFinalEnemyDefeat(repeat, wonAgain), true);
  assert.ok(wonAgain.pendingDiscovery?.itemId?.endsWith("-potion"));
});

test("Winding loot is acceptance-based, persists, stacks potion doses, and equipment drops only once", () => {
  let state = { ...fresh("winding-passages"), windingPuzzleStage: 0 as const };
  const earned = new Set<string>();
  for (let round = 0; round < 4; round++) {
    const battle = fixed(.01, () => chooseWindingPassage(state, "center"));
    let won = finish(battle, .01);
    assert.equal(won.inventory.includes("green-potion"), round > 0);
    assert.equal(won.pendingDiscovery?.itemId, "green-potion");
    saveGame(won);
    won = acceptDiscovery(loadGame()!);
    assert.equal(won.itemCharges["green-potion"], round + 1);
    if (round < 3) {
      const equipment = won.pendingDiscovery?.itemId!;
      assert.ok(equipment);
      assert.ok(!earned.has(equipment));
      earned.add(equipment);
      won = acceptDiscovery(won);
      assert.ok(won.pocketsNewItemIds?.includes(equipment));
    } else assert.equal(won.pendingDiscovery, undefined);
    assert.equal(acceptDiscovery(won).score, won.score);
    state = { ...won, windingPuzzleStage: 0 };
  }
  assert.deepEqual([...earned].sort(), ["chainmail", "keepers-tome", "skull-ring"]);
});

test("the Keeper follows the solved puzzle once, survives leave/flee/reload, and keeps True Eye a separate gate", () => {
  let state: GameState = { ...fresh("winding-passages"), windingPuzzleStage: 0 };
  for (const direction of ["left", "center", "right"] as const) {
    state = chooseWindingPassage(state, direction);
    state = acceptDiscovery(state);
  }
  assert.equal(state.windingPassagesSolved, true);
  assert.equal(state.pendingEncounter?.monsterId, "keeper");
  saveGame(state);
  state = leavePendingEncounter(loadGame()!);
  assert.equal(state.windingPassagesSolved, true);
  state = beginPendingEncounter(interact(state, "winding-passages-approach-archways"));
  state = fixed(.99, () => combatTurn(state, "flee"));
  assert.equal(state.windingPassagesSolved, true);
  state = finish(beginPendingEncounter(interact(state, "winding-passages-approach-archways")));
  assert.ok(state.defeatedMonsters.includes("keeper"));
  assert.equal(state.pendingEncounter, undefined);
  assert.equal(isExitAvailable(state, "mysterious-room"), false);
  state = { ...state, inventory: ["true-eye"] };
  state = fixed(.99, () => enterRoom(enterRoom(state, "ancient-well"), "winding-passages"));
  assert.equal(state.pendingEncounter, undefined);
  assert.equal(isExitAvailable(state, "mysterious-room"), true);
  assert.equal(state.windingPassagesSolved, true);
});

test("Chainmail must be equipped to block one damage from the Watcher and Bell Ringer", () => {
  for (const id of ["watcher", "bell-ringer", "wellspeaker"]) {
    const state = startCombat({ ...fresh("stone-halls"), skill: 0, stamina: 20 }, id);
    const hit = fixed(.99, () => combatTurn({ ...state, inventory: ["chainmail"] }, "attack"));
    const armored = fixed(.99, () => combatTurn({ ...state, inventory: ["chainmail"], equippedArmor: "chainmail" }, "attack"));
    assert.equal(armored.stamina - hit.stamina, id === "wellspeaker" ? 0 : 1);
  }
});

test("equipped Heavy Coat has a 40% chance to reduce each incoming hit by one", () => {
  const state = startCombat({
    ...fresh("stone-halls"), skill: 0, stamina: 20, inventory: ["heavy-coat"],
  }, "watcher");
  const baseDamage = fixed([.99, .99, .99, .99, .99, .99, .99], () =>
    combatTurn({ ...state, equippedArmor: null }, "attack"));
  const reduced = fixed([.99, .99, .99, .99, .99, .39, .99, .99], () =>
    combatTurn({ ...state, equippedArmor: "heavy-coat" }, "attack"));
  const notReduced = fixed([.99, .99, .99, .99, .99, .4, .99, .99], () =>
    combatTurn({ ...state, equippedArmor: "heavy-coat" }, "attack"));
  assert.equal(reduced.stamina - baseDamage.stamina, 1);
  assert.equal(baseDamage.stamina, notReduced.stamina);
});

test("equipped weapons apply their existing damage and target weakness during Attack", () => {
  for (const [monsterId, weaponId, expected] of [
    ["shadow-hound", "lantern", 2],
    ["watcher", "lantern", -1],
  ] as const) {
    const state = startCombat({ ...fresh("stone-halls"), skill: 100, inventory: [weaponId] }, monsterId);
    const unarmed = fixed(.99, () => combatTurn(state, "attack"));
    const equipped = fixed(.99, () => combatTurn({ ...state, equippedWeapon: weaponId }, "attack"));
    assert.equal(unarmed.combat!.enemyStamina - equipped.combat!.enemyStamina, expected);
  }
});

test("equipped weapons add two to the attack roll; using one as an item adds four", () => {
  const state = startCombat({
    ...fresh("servant-corridor"), skill: 8, stamina: 25, inventory: ["kitchen-knife"],
  }, "butler");
  const rolls = [0, 0, 0, .67, .99, .99, .99];
  const equipped = fixed(rolls, () => combatTurn({ ...state, equippedWeapon: "kitchen-knife" }, "attack"));
  const used = fixed(rolls, () => combatTurn(state, "item", "kitchen-knife"));
  assert.equal(equipped.stamina, state.stamina - 2);
  assert.equal(used.stamina, state.stamina);
});

test("weapon attacks deal the requested damage, including the Table Knife chance", () => {
  const damage = (weaponId: string, monsterId: string) => {
    const state = startCombat({ ...fresh("stone-halls"), skill: 100, inventory: [weaponId] }, monsterId);
    const next = fixed(.99, () => combatTurn(state, "item", weaponId));
    return state.combat!.enemyStamina - next.combat!.enemyStamina;
  };
  assert.equal(damage("silver-crucifix", "watcher"), 2);
  assert.equal(damage("silver-crucifix", "hanging-lady"), 4);
  assert.equal(damage("lantern", "watcher"), 1);
  assert.equal(damage("lantern", "shadow-hound"), 4);
  assert.equal(damage("lantern", "bat-swarm"), 4);
  assert.equal(damage("rusty-revolver", "watcher"), 5);
  assert.equal(damage("rusty-revolver", "butler"), 7);
  assert.equal(damage("blackthorn-dagger", "watcher"), 3);
  assert.equal(damage("blackthorn-dagger", "lord-blackthorn"), 4);

  const knifeAttack = (procRoll: number) => {
    const state = startCombat({ ...fresh("stone-halls"), skill: 100, inventory: ["kitchen-knife"] }, "watcher");
    const rolls = [.99, .99, .99, .99, .99, procRoll];
    const next = fixed(rolls, () => combatTurn(state, "item", "kitchen-knife"));
    return state.combat!.enemyStamina - next.combat!.enemyStamina;
  };
  assert.equal(knifeAttack(.49), 3);
  assert.equal(knifeAttack(.5), 1);
});

test("Skull Ring blocks all Kindred attack Fear, without consuming the ring or blocking unrelated Fear", () => {
  const before = startCombat({ ...fresh("crypts-and-catacombs"), skill: 0 }, "kindred");
  const rolls = [0, 0, .99, .99, .99, .05];
  const hit = fixed(rolls, () => combatTurn(before, "attack"));
  assert.equal(hit.fear, 2);
  const protectedState = { ...before, inventory: ["skull-ring"] };
  const protectedHit = fixed(rolls, () => combatTurn(protectedState, "attack"));
  assert.equal(protectedHit.fear, 0);
  assert.ok(protectedHit.inventory.includes("skull-ring"));
  const fled = fixed(.99, () => combatTurn(protectedState, "flee"));
  assert.equal(fled.fear, 1);
});

test("Keeper's Tome is passive while carried and cannot be selected as a combat item", () => {
  const before = startCombat({ ...fresh("winding-passages"), inventory: ["keepers-tome"] }, "keeper");
  assert.equal(canUseCombatItem(before, "keepers-tome"), false);
  const normal = fixed(.99, () => combatTurn(before, "attack"));
  const withoutTome = fixed(.99, () => combatTurn({ ...before, inventory: [] }, "attack"));
  assert.equal(withoutTome.combat!.enemyStamina - normal.combat!.enemyStamina, 2);
  assert.ok(normal.inventory.includes("keepers-tome"));
  assert.equal(canUseCombatItem(startCombat(before, "watcher"), "keepers-tome"), false);
});

test("legacy Chainmail is migrated into the armor slot and equipment persists", () => {
  const state = { ...fresh("stone-halls"), inventory: ["chainmail", "silver-crucifix"] };
  saveGame(state);
  assert.equal(loadGame()?.equippedArmor, "chainmail");
  assert.equal(loadGame()?.equippedWeapon, "silver-crucifix");
  saveGame({ ...state, equippedArmor: null, equippedWeapon: null });
  assert.equal(loadGame()?.equippedArmor, null);
  assert.equal(loadGame()?.equippedWeapon, null);
});

test("dialogue pauses actions, is queued once per threshold, and survives saves", () => {
  let state = startCombat(fresh("stone-halls"), "watcher");
  state = fixed(.99, () => combatTurn({ ...state, combat: { ...state.combat!, enemyStamina: 6 } }, "attack"));
  assert.deepEqual(state.combat?.dialogueQueue, ["You chose the wrong path."]);
  assert.equal(combatTurn(state, "attack"), state);
  assert.equal(combatTurn(state, "flee"), state);
  saveGame(state);
  state = acknowledge(loadGame()!);
  state = fixed(.99, () => combatTurn(state, "attack"));
  assert.deepEqual(state.combat?.dialogueQueue, ["Others stood where you stand now."]);
  assert.deepEqual(state.combat?.dialogueMilestones, ["human:half", "human:quarter"]);
  const won = finish(acknowledge(state));
  assert.equal(won.lastCombatDialogue, "You will too.");
});

test("Lord Blackthorn has a phase transition, three demon thresholds, and saved rare final words", () => {
  let state = startCombat({ ...fresh("ritual-chamber"), inventory: ["blackthorn-dagger"] }, "lord-blackthorn");
  state = fixed(.99, () => combatTurn({ ...state, combat: { ...state.combat!, enemyStamina: 1 } }, "attack"));
  assert.equal(state.combat?.enemyPhase, "demon");
  assert.ok(state.combat?.dialogueQueue?.[0]?.includes('"Please..."'));
  state = acknowledge(state);
  for (let i = 0; i < 9; i++) state = acknowledge(fixed(.99, () => combatTurn(state, "attack")));
  assert.deepEqual(state.combat?.dialogueMilestones, ["demon:three-quarter", "demon:half", "demon:quarter"]);
  const rare = finish(state, .01);
  assert.equal(rare.phase, "playing");
  assert.ok(rare.defeatedMonsters.includes("lord-blackthorn"));
  assert.equal(rare.pendingDiscovery?.clueId, "blackthorn-fall");
  assert.equal(rare.pendingDiscovery?.following?.[0]?.itemId, "true-eye");
  const staged = stageDiscoveries(state, rare, rare.pendingDiscovery);
  assert.equal(staged.pendingDiscovery?.kind, "fragment");
  assert.equal(saveGame(staged), true);
  const fragment = acceptDiscovery(loadGame()!);
  assert.ok(fragment.clues.includes("blackthorn-fall"));
  assert.equal(fragment.pendingDiscovery?.kind, "item");
  assert.equal(fragment.pendingDiscovery?.itemId, "true-eye");
  assert.equal(saveGame(fragment), true);
  const item = acceptDiscovery(loadGame()!);
  assert.ok(item.inventory.includes("true-eye"));
  assert.equal(item.pendingDiscovery, undefined);
  assert.ok(item.memorandaNewEntryIds?.includes("clue:blackthorn-fall"));
  assert.ok(item.pocketsNewItemIds?.includes("true-eye"));
  assert.equal(rare.lastCombatDialogue, "The Door...");
  saveGame(rare);
  assert.equal(loadGame()?.lastCombatDialogue, "The Door...");
  assert.ok(defeatNarrative("lord-blackthorn", rare.lastCombatDialogue).includes('"The Door..."'));
  assert.equal(combatDialogue("lord-blackthorn", "demon", "defeat"), "I was too late...");
});
