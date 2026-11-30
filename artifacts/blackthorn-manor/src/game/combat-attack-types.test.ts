import assert from "node:assert/strict";
import test from "node:test";
import { attackEffectKind } from "../components/monster-attack-sequences";
import {
  blackthornTransformedAttackForRoll, combatTurn, createGame, enemyAttackKindForMonsterRoll, enemyAttackKindForRoll,
  kindredAttackPresentationForRoll, startCombat,
} from "./engine";

function withRandomValues<T>(values: number[], callback: () => T): T {
  const original = Math.random;
  let index = 0;
  Math.random = () => values[index++] ?? 0.99;
  try {
    return callback();
  } finally {
    Math.random = original;
  }
}

test("default enemy attack rolls use mutually exclusive 55/30/15 outcome bands", () => {
  assert.equal(enemyAttackKindForRoll(0), "critical");
  assert.equal(enemyAttackKindForRoll(0.14999), "critical");
  assert.equal(enemyAttackKindForRoll(0.15), "special");
  assert.equal(enemyAttackKindForRoll(0.44999), "special");
  assert.equal(enemyAttackKindForRoll(0.45), "standard");
  assert.equal(enemyAttackKindForRoll(0.99999), "standard");
});

test("the named monsters use 50/30/20 presentation bands without changing other monsters", () => {
  const updatedMonsters = [
    "watcher", "wellspeaker", "bell-ringer", "keeper",
    "butler", "shadow-hound", "bat-swarm", "hanging-lady",
  ];
  for (const monsterId of updatedMonsters) {
    assert.equal(enemyAttackKindForMonsterRoll(monsterId, 0.49999), "standard", `${monsterId} standard boundary`);
    assert.equal(enemyAttackKindForMonsterRoll(monsterId, 0.5), "special", `${monsterId} special boundary`);
    assert.equal(enemyAttackKindForMonsterRoll(monsterId, 0.79999), "special", `${monsterId} special upper boundary`);
    assert.equal(enemyAttackKindForMonsterRoll(monsterId, 0.8), "critical", `${monsterId} critical boundary`);
  }
  assert.equal(enemyAttackKindForMonsterRoll("lord-blackthorn", 0.14999), "critical");
  assert.equal(enemyAttackKindForMonsterRoll("lord-blackthorn", 0.15), "special");
  assert.equal(enemyAttackKindForMonsterRoll("lord-blackthorn", 0.45), "standard");
});

test("transformed Blackthorn attack variants use the approved 35/35/30 bands", () => {
  assert.equal(blackthornTransformedAttackForRoll(0), "void-meteor");
  assert.equal(blackthornTransformedAttackForRoll(0.34999), "void-meteor");
  assert.equal(blackthornTransformedAttackForRoll(0.35), "falling-star");
  assert.equal(blackthornTransformedAttackForRoll(0.69999), "falling-star");
  assert.equal(blackthornTransformedAttackForRoll(0.7), "solar-rupture");
  assert.equal(blackthornTransformedAttackForRoll(0.99999), "solar-rupture");
});

test("Kindred presentation uses the approved 30/30/30/10 bands", () => {
  assert.equal(kindredAttackPresentationForRoll(0), "standard");
  assert.equal(kindredAttackPresentationForRoll(0.29999), "standard");
  assert.equal(kindredAttackPresentationForRoll(0.3), "interred");
  assert.equal(kindredAttackPresentationForRoll(0.59999), "interred");
  assert.equal(kindredAttackPresentationForRoll(0.6), "remembered");
  assert.equal(kindredAttackPresentationForRoll(0.89999), "remembered");
  assert.equal(kindredAttackPresentationForRoll(0.9), "critical-fear");
  assert.equal(kindredAttackPresentationForRoll(0.99999), "critical-fear");
});

test("Kindred attack presentation leaves damage unchanged across all outcomes", () => {
  const initial = startCombat({ ...createGame("Kindred Heir"), skill: 0, luck: 0 }, "kindred");
  const outcomes = [0.1, 0.4, 0.7, 0.95].map((presentationRoll) => withRandomValues(
    [...Array(7).fill(0.99), presentationRoll],
    () => combatTurn(initial, "attack"),
  ));

  assert.deepEqual(outcomes.map((state) => state.combat?.lastKindredAttackPresentation), [
    "standard", "interred", "remembered", "critical-fear",
  ]);
  assert.deepEqual(outcomes.map((state) => state.combat?.lastEnemyAttackType), [
    "standard", "special", "special", "critical",
  ]);
  assert.ok(outcomes.every((state) => state.stamina === outcomes[0]!.stamina));
  assert.ok(outcomes.every((state) => state.combat?.enemyStamina === outcomes[0]!.combat?.enemyStamina));
  assert.ok(outcomes[3]!.combat?.log.at(-1)?.includes("strike together"));
});

test("transformed Blackthorn strikes always present a named special without changing damage", () => {
  const human = startCombat({
    ...createGame("Transformed Heir"),
    inventory: ["blackthorn-dagger"],
    skill: 0,
    luck: 0,
  }, "lord-blackthorn");
  const transformed = {
    ...human,
    combat: { ...human.combat!, enemyPhase: "demon" as const, enemySkill: 20 },
  };
  const rolls = [0.34999, 0.35, 0.69999, 0.7].map((variantRoll) => withRandomValues(
    [...Array(7).fill(0.99), variantRoll],
    () => combatTurn(transformed, "attack"),
  ));

  assert.deepEqual(rolls.map((state) => state.combat?.lastBlackthornTransformedAttack), [
    "void-meteor", "falling-star", "falling-star", "solar-rupture",
  ]);
  assert.ok(rolls.every((state) => state.combat?.lastEnemyAttackType === "special"));
  assert.ok(rolls.every((state) => state.stamina === transformed.stamina - 2));
  assert.ok(rolls.every((state) => state.combat?.enemyStamina === transformed.combat?.enemyStamina));
  assert.ok(rolls.every((state) => state.combat?.log.at(-1)?.includes("unleashes")));
});

test("successful enemy strikes receive an outcome label without changing damage", () => {
  const initial = startCombat({ ...createGame("Combat Heir"), skill: 0, luck: 0 }, "watcher");
  const outcomes = [0.1, 0.65, 0.9].map((typeRoll) => withRandomValues(
    [0.99, 0.99, 0.99, 0.99, 0.99, 0.99, 0.99, typeRoll],
    () => combatTurn(initial, "attack"),
  ));

  assert.deepEqual(outcomes.map((state) => state.combat?.lastEnemyAttackType), [
    "standard", "special", "critical",
  ]);
  assert.deepEqual(outcomes.map((state) => initial.stamina - state.stamina), [2, 2, 2]);
  assert.ok(outcomes[0]!.combat?.log.every((line) => !line.includes("critical") && !line.includes("special")));
  assert.ok(outcomes[1]!.combat?.log.some((line) => line.includes("unleashes a special attack")));
  assert.ok(outcomes[2]!.combat?.log.some((line) => line.includes("critical attack")));
});

test("Bell Ringer and Shadow Hound attack presentation does not change damage", () => {
  for (const { monsterId, drawsBeforePresentation } of [
    { monsterId: "bell-ringer", drawsBeforePresentation: 7 },
    { monsterId: "shadow-hound", drawsBeforePresentation: 8 },
  ]) {
    const initial = startCombat({ ...createGame(`${monsterId} Heir`), skill: 0, luck: 0 }, monsterId);
    const outcomes = [0.25, 0.65, 0.9].map((typeRoll) => withRandomValues(
      [...Array(drawsBeforePresentation).fill(0.99), typeRoll],
      () => combatTurn(initial, "attack"),
    ));

    assert.deepEqual(outcomes.map((state) => state.combat?.lastEnemyAttackType), [
      "standard", "special", "critical",
    ], `${monsterId} presentation labels`);
    assert.ok(outcomes.every((state) => state.stamina === outcomes[0]!.stamina), `${monsterId} player damage`);
    assert.ok(outcomes.every((state) => state.combat?.enemyStamina === outcomes[0]!.combat?.enemyStamina),
      `${monsterId} enemy damage`);
  }
});

test("Bell Ringer and Shadow Hound choose a presentation for each enemy strike", () => {
  for (const { monsterId, drawsBeforePresentation } of [
    { monsterId: "bell-ringer", drawsBeforePresentation: 7 },
    { monsterId: "shadow-hound", drawsBeforePresentation: 8 },
  ]) {
    const initial = startCombat({ ...createGame(`${monsterId} Heir`), skill: 0, luck: 0 }, monsterId);
    const resolveStrike = (state: ReturnType<typeof startCombat>, typeRoll: number) => withRandomValues(
      [...Array(drawsBeforePresentation).fill(0.99), typeRoll],
      () => combatTurn(state, "attack"),
    );
    const firstStrike = resolveStrike(initial, 0.25);
    const secondStrike = resolveStrike(firstStrike, 0.9);

    assert.equal(firstStrike.combat?.lastEnemyAttackType, "standard", `${monsterId} first strike`);
    assert.equal(secondStrike.combat?.lastEnemyAttackType, "critical", `${monsterId} second strike`);
  }
});

test("enemy FEAR attacks retain their roll while using critical presentation", () => {
  const initial = startCombat({ ...createGame("Fear Heir"), skill: 0, luck: 0 }, "hanging-lady");
  const next = withRandomValues(
    [0.99, 0.99, 0.99, 0.99, 0.99, 0, 0.99, 0.2],
    () => combatTurn(initial, "attack"),
  );

  assert.equal(next.combat?.enemyFearAttackResolved, true);
  assert.equal(next.combat?.lastEnemyAttackType, "standard");
  assert.equal(attackEffectKind(next.combat?.lastEnemyAttackType, true), "critical");
  assert.ok(next.fear > initial.fear);
});
