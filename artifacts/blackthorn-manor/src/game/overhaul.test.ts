import { strict as assert } from "node:assert";
import { test } from "node:test";
import { MONSTERS } from "./content";
import { canUseCombatItem, combatTurn, continueCombatDialogue, createGame, getDisplayItem, loadGame, saveGame, startCombat, submitScore, testLuck, usePotion, type GameState } from "./engine";
import { LUCK_ENCOUNTERS, availableLuckEvents } from "./luck-events";
import { combatDialogue, weaknessBonus } from "./combat-lore";
import { acceptDiscovery, stageDiscoveries } from "./discoveries";

const store = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
  getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => store.set(key, value),
} });
function random<T>(value: number | number[], work: () => T): T {
  const old = Math.random; let index = 0;
  Math.random = () => Array.isArray(value) ? value[index++] ?? 0.99 : value;
  try { return work(); } finally { Math.random = old; }
}
function potionState(id: string): GameState {
  return { ...createGame("Test Heir"), identifiedPotions: [], inventory: [id], itemCharges: { [id]: 1 }, fear: 3, stamina: 20 };
}
function acknowledged(state: GameState): GameState {
  while (state.combat?.dialogueQueue?.length) state = continueCombatDialogue(state);
  return state;
}
test("monster stamina matches the current combat tuning", () => {
  assert.deepEqual(Object.fromEntries(MONSTERS.map(({ id, stamina }) => [id, stamina])), {
    watcher: 15,
    wellspeaker: 18,
    kindred: 16,
    "bell-ringer": 15,
    keeper: 20,
    butler: 12,
    "shadow-hound": 12,
    "bat-swarm": 10,
    "hanging-lady": 12,
    "lord-blackthorn": 18,
  });
});
test("fixed potions identify on first use, apply exact effects, and cannot repeat", () => {
  for (const [id, field, delta] of [["clear-potion", "fear", -1], ["blue-potion", "skill", 1], ["green-potion", "stamina", 4]] as const) {
    const state = potionState(id);
    assert.ok(getDisplayItem(state, id)!.name.endsWith("Potion"));
    const next = usePotion(state, id);
    assert.equal(next[field], state[field] + delta);
    assert.equal(next.inventory.includes(id), false);
    assert.equal(next.itemCharges[id], undefined);
    assert.equal(next.identifiedPotions.includes(id), true);
    assert.notEqual(getDisplayItem(next, id)!.name, getDisplayItem(state, id)!.name);
    assert.equal(usePotion(next, id)[field], next[field]);
  }
});
test("all eight Chaos effects are possible and reported accurately", () => {
  const effects = [["stamina", 4], ["skill", 2], ["luck", 1], ["fear", -1], ["stamina", -1], ["skill", -1], ["luck", -1], ["fear", 1]] as const;
  effects.forEach(([field, delta], index) => {
    const state = potionState("purple-potion");
    const next = random((index + 0.1) / 8, () => usePotion(state, "purple-potion"));
    assert.equal(next[field], state[field] + delta);
    assert.equal(next.identifiedPotions.includes("purple-potion"), true);
  });
});
test("identification survives save/load, leaderboard submission and new histories", () => {
  store.clear();
  const state = usePotion(potionState("blue-potion"), "blue-potion");
  assert.equal(saveGame(state), true);
  assert.ok(loadGame()!.identifiedPotions.includes("blue-potion"));
  submitScore(state, "bad");
  assert.ok(createGame("Another Heir").identifiedPotions.includes("blue-potion"));
});
test("Chaos can cause death by fear or stamina without forgetting its identity", () => {
  const fear = random(0.99, () => usePotion({ ...potionState("purple-potion"), fear: 9 }, "purple-potion"));
  assert.equal(fear.phase, "dead"); assert.equal(fear.fear, 10);
  const stamina = random(4.1 / 8, () => usePotion({ ...potionState("purple-potion"), stamina: 1 }, "purple-potion"));
  assert.equal(stamina.phase, "dead"); assert.equal(stamina.stamina, 0);
  assert.ok(stamina.identifiedPotions.includes("purple-potion"));
});
test("Luck outcomes remain room-specific, one-time and save-compatible", () => {
  for (const event of LUCK_ENCOUNTERS) {
    assert.equal(availableLuckEvents(event.room, [], [], []).includes(event), !event.actionOnly);
    assert.ok(!availableLuckEvents(event.room, [event.id], [], []).includes(event));
  }
  const before = { ...createGame("Test Heir"), roomId: "library", pendingLuck: { id: "library-latch", title: "", story: "" } };
  const won = random(0, () => testLuck(before));
  assert.ok(won.clues.includes("hollow-library-wall")); assert.equal(won.score, before.score + 26);
  const staged = stageDiscoveries(before, won, { kind: "fragment", clueId: "hollow-library-wall", title: "", story: "" });
  assert.equal(staged.clues.includes("hollow-library-wall"), false);
  assert.ok(acceptDiscovery(staged).clues.includes("hollow-library-wall"));
  assert.equal(saveGame(won), true); assert.ok(loadGame()!.luckEventsSeen.includes("library-latch"));
});
test("chandelier and boulder failures hurt; high Fear strengthens hazards", () => {
  for (const [roomId, id] of [["dining-room", "dining-chain"], ["secret-tunnel", "tunnel-boulder"]]) {
    const state = { ...createGame("Test Heir"), roomId, pendingLuck: { id: id!, title: "", story: "" } };
    const next = random(0.99, () => testLuck(state));
    assert.equal(next.stamina, 23); assert.equal(next.fear, 1);
    const tense = random(0.99, () => testLuck({ ...state, fear: 7 }));
    assert.equal(tense.stamina, 22); assert.equal(tense.fear, 9);
  }
});
test("enemy dialogue thresholds fire once and human/demon thresholds stay distinct", () => {
  const initial = startCombat(createGame("Test Heir"), "butler");
  assert.equal(initial.combat!.dialogue, "You should have left when the gate was still open.");
  let next = random(0.99, () => combatTurn({ ...initial, combat: { ...initial.combat!, enemyStamina: 6 } }, "attack"));
  assert.equal(next.combat!.dialogue, "You have persisted longer than most.");
  assert.ok(next.combat!.pauseReason);
  next = random(0.99, () => combatTurn(acknowledged(next), "attack"));
  assert.equal(next.combat!.dialogue, "The Master must not wake.");
  assert.deepEqual(next.combat!.dialogueMilestones, ["human:half", "human:quarter"]);
  next = random(0.99, () => combatTurn(acknowledged(next), "attack"));
  assert.ok(next.lastCombatDialogue?.includes("I have failed this house."));
});
test("weapon matchup damage bonuses and matchbox charges are preserved", () => {
  assert.equal(weaknessBonus("shadow-hound", "lantern"), 3);
  assert.equal(weaknessBonus("bat-swarm", "lantern"), 3);
  assert.equal(weaknessBonus("bat-swarm", "matchbox"), 1);
  assert.equal(weaknessBonus("hanging-lady", "silver-crucifix"), 2);
  assert.equal(weaknessBonus("butler", "rusty-revolver"), 2);
  assert.equal(weaknessBonus("hanging-lady", "lantern"), 0);
  assert.equal(weaknessBonus("lord-blackthorn", "silver-crucifix"), 0);
  assert.equal(weaknessBonus("lord-blackthorn", "blackthorn-dagger"), 1);
  assert.equal(weaknessBonus("lord-blackthorn", "family-seal-ring"), 0);
  const state = startCombat({ ...createGame("Test Heir"), inventory: ["rusty-revolver"] }, "butler");
  const next = random(0.99, () => combatTurn(state, "item", "rusty-revolver"));
  assert.equal(next.combat!.enemyStamina, state.combat!.enemyStamina - 7);
  const bats = startCombat({ ...createGame("Test Heir"), inventory: ["matchbox"] }, "bat-swarm");
  const burned = random(0.99, () => combatTurn(bats, "item", "matchbox"));
  assert.equal(burned.itemCharges.matchbox, 6);
});
test("Family Seal Ring is a carried passive that reduces Lord Blackthorn's damage and FEAR", () => {
  const encounter = (ring: boolean) => startCombat({
    ...createGame("Test Heir"),
    skill: 0,
    stamina: 20,
    fear: 0,
    inventory: ["blackthorn-dagger", ...(ring ? ["family-seal-ring"] : [])],
  }, "lord-blackthorn");
  const withRing = encounter(true);
  assert.equal(canUseCombatItem(withRing, "family-seal-ring"), false);
  assert.equal(canUseCombatItem(startCombat({
    ...createGame("Kitchen Heir"),
    inventory: ["kitchen-knife"],
  }, "watcher"), "kitchen-knife"), true);
  const roll = [0.99, 0.99, 0.99, 0.99, 0.99, 0];
  const protectedHit = random(roll, () => combatTurn(withRing, "attack"));
  const unprotectedHit = random(roll, () => combatTurn(encounter(false), "attack"));
  assert.equal(withRing.stamina - protectedHit.stamina, 1);
  assert.equal(protectedHit.fear, 1);
  assert.equal(encounter(false).stamina - unprotectedHit.stamina, 2);
  assert.equal(unprotectedHit.fear, 2);
});
test("passive dodge avoids damage without spending Luck or extra clicks", () => {
  const state = startCombat(createGame("Test Heir"), "butler");
  const next = random([0, 0, 0.99, 0.99, 0.99, 0, 0, 0], () => combatTurn(state, "attack"));
  assert.equal(next.stamina, state.stamina);
  assert.equal(next.luck, state.luck);
  assert.ok(next.lastLuck?.message.includes("DODGE"));
  assert.equal(next.combat!.outcome!.heading, "LUCKY DODGE");
});
test("boss phases and item weaknesses remain while defeat returns to exploration", () => {
  const state = startCombat({ ...createGame("Test Heir"), inventory: ["blackthorn-dagger", "clear-potion", "ancient-diary", "family-seal-ring", "red-gem"], itemCharges: { "clear-potion": 1 }, fear: 2 }, "lord-blackthorn");
  assert.equal(state.combat!.enemyStamina, 18);
  assert.equal(state.combat!.enemyMaxStamina, 18);
  const holy = combatTurn(state, "item", "clear-potion");
  assert.equal(holy.combat!.enemyStamina, 17); assert.equal(holy.fear, 1);
  let demon = holy;
  for (let i = 0; i < 5 && demon.combat?.enemyPhase === "human"; i++) {
    demon = random(0.99, () => combatTurn(acknowledged(demon), "item", "blackthorn-dagger"));
  }
  assert.equal(demon.combat!.enemyPhase, "demon"); assert.equal(demon.combat!.enemyMaxStamina, 20);
  assert.ok(demon.combat!.dialogue?.includes("Please..."));
  let beforeDefeat = demon;
  while (beforeDefeat.combat!.enemyStamina > 5) {
    beforeDefeat = random(0.99, () => combatTurn(acknowledged(beforeDefeat), "item", "blackthorn-dagger"));
  }
  beforeDefeat = acknowledged(beforeDefeat);
  const defeated = random(0.99, () => combatTurn(beforeDefeat, "item", "blackthorn-dagger"));
  assert.equal(defeated.phase, "playing");
  assert.equal(defeated.ending, undefined);
  assert.deepEqual(defeated.endingsUnlocked, beforeDefeat.endingsUnlocked);
  assert.equal(defeated.score, beforeDefeat.score);
  assert.ok(defeated.defeatedMonsters.includes("lord-blackthorn"));
  assert.equal(defeated.pendingDiscovery?.clueId, "blackthorn-fall");
  assert.equal(defeated.lastCombatDialogue, "I was too late...");
  assert.ok(!combatDialogue("shadow-hound", "human", "start").includes('"'));
});
test("loading an older human-phase fight preserves its health instead of refilling it", () => {
  const old = startCombat(createGame("Existing Heir"), "lord-blackthorn");
  old.combat = { ...old.combat!, enemyStamina: 3, enemyMaxStamina: 6 };
  saveGame(old);
  assert.equal(loadGame()!.combat!.enemyStamina, 3);
  assert.equal(loadGame()!.combat!.enemyMaxStamina, 6);
  // Very old saves did not store their maximum; six was the old human-phase cap.
  Reflect.deleteProperty(old.combat, "enemyMaxStamina");
  saveGame(old);
  assert.equal(loadGame()!.combat!.enemyStamina, 3);
  assert.equal(loadGame()!.combat!.enemyMaxStamina, 6);
});
test("a fatal victory still preserves the enemy's final words before death", () => {
  const state = startCombat({ ...createGame("Test Heir"), inventory: ["blackthorn-dagger"], fear: 9 }, "hanging-lady");
  const next = random(0.99, () => combatTurn({ ...state, combat: { ...state.combat!, enemyStamina: 2 } }, "item", "blackthorn-dagger"));
  assert.equal(next.phase, "dead");
  assert.ok(next.lastEvent?.message.includes("Thank... you."));
});
test("preparing a potion does not count as the first combat attack", () => {
  const state = startCombat(potionState("blue-potion"), "butler");
  const next = combatTurn(state, "item", "blue-potion");
  assert.equal(next.combat!.round, 0);
  assert.equal(next.combat!.enemyStamina, state.combat!.enemyStamina);
  assert.equal(next.skill, state.skill + 1);
});
test("confusion reports the effective roll and pauses the exchange", () => {
  const state = startCombat(createGame("Test Heir"), "butler");
  const next = random([0.99, 0.99, 0.99, 0.99, 0, 0.99], () => combatTurn(state, "attack"));
  assert.equal(next.combat!.lastPlayerRoll, 17);
  assert.equal(next.combat!.outcome!.playerDamage, 2);
  assert.ok(next.combat!.pauseReason);
  assert.ok(next.combat!.log.some(line => line.includes("Confusion")));
});
