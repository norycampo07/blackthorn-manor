import assert from 'node:assert/strict';
import test from 'node:test';
import { collectResourceSpotlights, formatResourceDelta } from './resource-spotlights.ts';

const snapshot = {
  stamina: 25,
  maxStamina: 25,
  fear: 4,
  skill: 8,
  maxSkill: 10,
  luck: 10,
};

test('resource changes are emitted once in the approved event order with accurate deltas', () => {
  const result = collectResourceSpotlights(
    snapshot,
    { ...snapshot, stamina: 23, fear: 6, skill: 7, luck: 9 },
    resource => resource === 'fear' ? 'The Kindred Draws Close' : 'Misfortune',
    'event-1',
  );

  assert.deepEqual(result.map(({ resource }) => resource), ['stamina', 'fear', 'skill', 'luck']);
  assert.deepEqual(result.map(({ before, after, max, cause }) => ({ before, after, max, cause })), [
    { before: 25, after: 23, max: 25, cause: 'Misfortune' },
    { before: 4, after: 6, max: 10, cause: 'The Kindred Draws Close' },
    { before: 8, after: 7, max: 10, cause: 'Misfortune' },
    { before: 10, after: 9, max: 10, cause: 'Misfortune' },
  ]);
  assert.deepEqual(result.map(({ id }) => id), ['event-1-0', 'event-1-1', 'event-1-2', 'event-1-3']);
});

test('luck display accommodates values above ten without changing the game value', () => {
  const [result] = collectResourceSpotlights(
    { ...snapshot, luck: 10 },
    { ...snapshot, luck: 11 },
    () => 'A Potion',
    'event-2',
  );
  assert.equal(result?.resource, 'luck');
  assert.equal(result?.before, 10);
  assert.equal(result?.after, 11);
  assert.equal(result?.max, 11);
});

test('unchanged resources do not create spotlights and deltas keep signed display values', () => {
  assert.deepEqual(collectResourceSpotlights(snapshot, { ...snapshot }, () => 'No change', 'event-3'), []);
  assert.equal(formatResourceDelta(-2), '−2');
  assert.equal(formatResourceDelta(2), '+2');
});
