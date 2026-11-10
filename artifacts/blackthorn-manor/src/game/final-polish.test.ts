import assert from 'node:assert/strict';
import { test } from 'node:test';
import { combatTurn, createGame, getChoiceDiscoveryText, queueLuckEncounter, testLuck, type GameState } from './engine';
import { acceptDiscovery, stageDiscoveries } from './discoveries';
import { luckResult, LUCK_FAILURE_TITLES, LUCK_SUCCESS_TITLES } from './luck-presentation';
import { HIDDEN_HEIR_PAGE_POPUP_TEXT, LUCK_ENCOUNTERS } from './luck-events';
import { buildSurvivalRecord } from './survival-record';

Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: () => null, setItem: () => {},
} });
function random<T>(value: number, fn: () => T): T {
  const previous = Math.random; Math.random = () => value;
  try { return fn(); } finally { Math.random = previous; }
}
function combat(id: string, hp: number, phase: 'human' | 'demon' = 'human'): GameState {
  return { ...createGame('Polish Test'), phase: 'combat', inventory: ['rusty-revolver', 'blackthorn-dagger'],
    itemCharges: { 'rusty-revolver': 1 }, combat: { monsterId: id, enemyStamina: hp, enemyMaxStamina: 10,
      enemySkill: 7, enemyPhase: phase, round: 0, luckyEdge: false, log: [], dialogueMilestones: [] } };
}
test('a fast victory exposes only defeat dialogue, never missed thresholds', () => {
  const next = random(.99, () => combatTurn(combat('butler', 4), 'item', 'rusty-revolver'));
  assert.equal(next.phase, 'playing');
  assert.equal(next.lastCombatDialogue, 'I have failed this house.');
  assert.ok(!next.lastCombatDialogue.includes('Master must not wake'));
});
test('dying human and demon forms do not queue their missed threshold dialogue', () => {
  const demon = random(.99, () => combatTurn(combat('lord-blackthorn', 2), 'item', 'blackthorn-dagger'));
  assert.equal(demon.combat?.enemyPhase, 'demon');
  assert.deepEqual(demon.combat?.dialogueMilestones, []);
  assert.ok(demon.combat?.dialogue?.includes('"Please..."'));
  const defeated = random(.99, () => combatTurn(combat('lord-blackthorn', 2, 'demon'), 'item', 'blackthorn-dagger'));
  assert.equal(defeated.phase, 'playing');
  assert.equal(defeated.ending, undefined);
  assert.equal(defeated.pendingDiscovery?.kind, 'fragment');
  assert.equal(defeated.pendingDiscovery?.clueId, 'blackthorn-fall');
  assert.equal(defeated.pendingDiscovery?.following?.[0]?.kind, 'item');
  assert.equal(defeated.pendingDiscovery?.following?.[0]?.itemId, 'true-eye');
  assert.equal(defeated.lastCombatDialogue, 'I was too late...');
});
test('offering a Luck encounter changes no stats before the player tests fate', () => {
  const before = { ...createGame('Polish Test'), roomId: 'tower-observatory' };
  const offered = queueLuckEncounter(before);
  assert.equal(offered.pendingLuck?.id, 'tower-star');
  assert.equal(offered.luck, before.luck);
  assert.equal(offered.score, before.score);
  assert.deepEqual(offered.luckEventsSeen, []);
});
test('Luck failure separates narrative, stamina, fear, and Luck consequences', () => {
  const before = { ...createGame('Polish Test'), roomId: 'tower-observatory', luck: 2, fear: 3,
    pendingLuck: { id: 'tower-star', title: 'Chart', story: 'A trunk shifts.' } };
  const next = random(.99, () => testLuck(before));
  const result = luckResult(before, next);
  assert.ok(LUCK_FAILURE_TITLES.includes(result.title));
  assert.ok(result.story.includes('The stair gives beneath your foot.'));
  assert.ok(!result.story.includes('STAMINA'));
  assert.deepEqual(result.effects, ['−1 STAMINA', '+1 FEAR', '−1 LUCK']);
});
test('Luck reward result precedes saved item confirmation and credits exactly once', () => {
  const before = { ...createGame('Polish Test'), roomId: 'master-bedroom', luck: 12,
    pendingLuck: { id: 'bedroom-key', title: 'Floorboard', story: 'A board moves.' } };
  const next = random(.01, () => testLuck(before));
  const result = luckResult(before, next, { kind: 'item', itemId: 'brass-key', title: 'ITEM FOUND', story: '' });
  assert.ok(LUCK_SUCCESS_TITLES.includes(result.title));
  assert.ok(result.effects?.includes('+25 HOUSE SCORE'));
  const staged = stageDiscoveries(before, next, result);
  assert.equal(staged.pendingDiscovery?.kind, 'luck-result');
  assert.ok(!staged.inventory.includes('brass-key'));
  assert.equal(staged.score - before.score, 25);
  const confirmation = acceptDiscovery(staged);
  assert.equal(confirmation.pendingDiscovery?.kind, 'item');
  const taken = acceptDiscovery(confirmation);
  assert.ok(taken.inventory.includes('brass-key'));
  assert.equal(taken.score - before.score, 125);
  assert.equal(acceptDiscovery(taken).score, taken.score);
});
test('resolving an offered Luck card does not queue that same card again', () => {
  const before: GameState = {
    ...createGame('Polish Test'),
    roomId: 'master-bedroom',
    luck: 12,
    pendingLuck: { id: 'bedroom-key', title: 'Floorboard', story: 'A board moves.' },
    pendingDiscovery: {
      kind: 'luck', title: 'Floorboard', story: 'A board moves.',
      following: [{ kind: 'discovery', title: 'Queued clue', clueId: 'queued-clue', story: 'A clue already in the queue.' }],
    },
  };
  const next = random(.01, () => testLuck(before));
  const item = next.inventory.find(id => !before.inventory.includes(id));
  const itemReward = item
    ? { kind: 'item' as const, itemId: item, title: 'ITEM FOUND', story: '' }
    : undefined;
  const result = luckResult(before, next, itemReward, before.pendingDiscovery!.following);

  assert.equal(result.kind, 'luck-result');
  assert.equal(result.following?.some(entry => entry.kind === 'luck'), false);
  assert.equal(result.following?.[0]?.kind, 'item');
  assert.equal(result.following?.[1]?.clueId, 'queued-clue');

  const staged = stageDiscoveries(before, next, result);
  const acceptedResult = acceptDiscovery(staged);
  assert.equal(acceptedResult.pendingDiscovery?.kind, 'item');
  const acceptedItem = acceptDiscovery(acceptedResult);
  assert.equal(acceptedItem.pendingDiscovery?.clueId, 'queued-clue');
});
test('survival records have consistent fields and accomplishment counts, without totals', () => {
  const state = { ...createGame('Long Named Heir'), phase: 'ending' as const, ending: 'true' as const,
    visitedRooms: ['front-gate', 'library', 'library'], clues: ['a', 'b', 'crimson-eye-opened', 'red-bottle'],
    defeatedMonsters: ['butler'], achievements: ['true-heir'] };
  const record = buildSurvivalRecord(state);
  assert.equal(record.outcome, 'True Ending');
  assert.equal(record.areasExplored, 2);
  assert.equal(record.fragmentsRecovered, 2);
  assert.equal(record.monstersDefeated, 1);
  assert.equal(record.judgment, 'Worthy');
  const dead = buildSurvivalRecord({ ...state, phase: 'dead', fear: 10 });
  assert.equal(dead.outcome, 'The Terror Becomes Unbearable');
  assert.equal(dead.judgment, 'Claimed');
});

test('approved popup copy preserves First Heir failure and removes player-scar references', () => {
  const hiddenHeir = LUCK_ENCOUNTERS.find(event => event.id === 'bedroom-page')!;
  const firstHeir = LUCK_ENCOUNTERS.find(event => event.id === 'tunnel-name')!;
  assert.equal(hiddenHeir.success, HIDDEN_HEIR_PAGE_POPUP_TEXT);
  assert.equal(hiddenHeir.failure, 'The paper turns to ash. You hear someone reading your name.');
  assert.equal(firstHeir.success, 'First Heir Name\n\nThe name survived.\n\nWhatever accompanied it did not.');
  assert.equal(firstHeir.failure, 'The stone slides shut. The name is spoken from inside the wall.');
  assert.doesNotMatch(firstHeir.success, /scar/i);
  assert.equal(getChoiceDiscoveryText('hall-portraits'), 'The crest appears again and again,\n\nunchanged by the passing generations.');
});
test('death records omit final NPC words and mechanical Luck banners', () => {
  const state = { ...createGame('Polish Test'), phase: 'dead' as const,
    lastEvent: { type: 'death' as const, message: 'Your strength fails.\nThank... you.' } };
  assert.equal(buildSurvivalRecord(state).outcome, 'Your strength fails.');
  const before = { ...createGame('Polish Test'), roomId: 'tower-observatory', stamina: 1, luck: 2,
    pendingLuck: { id: 'tower-star', title: 'Chart', story: 'A trunk shifts.' } };
  const fatal = random(.99, () => testLuck(before));
  assert.equal(fatal.phase, 'dead');
  assert.equal(buildSurvivalRecord(fatal).outcome, 'The stair gives beneath your foot.');
});
