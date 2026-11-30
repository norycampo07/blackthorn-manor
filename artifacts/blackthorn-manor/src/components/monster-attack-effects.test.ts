import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import type { BlackthornTransformedAttack, KindredAttackPresentation } from '../game/engine';
import { attackEffectKind, getMonsterAttackSequence, getMonsterAttackSequenceDuration } from './monster-attack-sequences';

const phases = (
  monsterId: string,
  attackType: 'standard' | 'special' | 'critical',
  enemyPhase?: 'human' | 'demon',
  blackthornTransformedAttack?: BlackthornTransformedAttack,
  kindredAttackPresentation?: KindredAttackPresentation,
) => getMonsterAttackSequence(monsterId, attackType, enemyPhase, blackthornTransformedAttack, kindredAttackPresentation)?.map(step => step.phase);

const duration = (
  monsterId: string,
  attackType: 'standard' | 'special' | 'critical',
  enemyPhase?: 'human' | 'demon',
  blackthornTransformedAttack?: BlackthornTransformedAttack,
  kindredAttackPresentation?: KindredAttackPresentation,
) => getMonsterAttackSequenceDuration(monsterId, attackType, enemyPhase, blackthornTransformedAttack, kindredAttackPresentation);

test('Keeper special and critical cues fit the existing combat feedback window', () => {
  assert.deepEqual(phases('keeper', 'special'), [
    'keeper-charge', 'keeper-build', 'keeper-peak', 'keeper-release', 'keeper-reset',
  ]);
  assert.deepEqual(phases('keeper', 'critical'), phases('keeper', 'special'));
  assert.equal(duration('keeper', 'special'), 1770);
});

test('Well Speaker special uses its charge, build, and peak phases', () => {
  assert.deepEqual(phases('wellspeaker', 'special'), [
    'well-charge', 'well-build', 'well-peak', 'well-reset',
  ]);
  assert.equal(duration('wellspeaker', 'special'), 1500);
});

test('Well Speaker critical cues use both whips and fit the feedback window', () => {
  assert.deepEqual(phases('wellspeaker', 'critical'), [
    'well-whip-one', 'well-whip-two', 'well-reset',
  ]);
  assert.equal(duration('wellspeaker', 'critical'), 702);
});

test('Bell Ringer special and critical cues use the resonant strike sequence', () => {
  assert.deepEqual(phases('bell-ringer', 'special'), [
    'bell-wind-up', 'bell-anticipation', 'bell-impact', 'bell-shockwave', 'bell-aftershock', 'bell-recovery',
  ]);
  assert.deepEqual(phases('bell-ringer', 'critical'), phases('bell-ringer', 'special'));
  assert.equal(duration('bell-ringer', 'special'), 1350);
});

test('Shadow Hound special and critical cues use the fast predatory sequence', () => {
  assert.deepEqual(phases('shadow-hound', 'special'), [
    'hound-idle', 'hound-anticipation', 'hound-dash', 'hound-main-slash',
    'hound-follow-through', 'hound-impact', 'hound-recovery',
  ]);
  assert.deepEqual(phases('shadow-hound', 'critical'), phases('shadow-hound', 'special'));
  assert.equal(duration('shadow-hound', 'special'), 716);
});

test('Bell Ringer and Shadow Hound attack effects use assets shipped with the game', () => {
  for (const asset of [
    'bell-ringer-attack-smash1.png',
    'bell-ringer-attack-smash2.png',
    'bell-ringer-attack-smash3.png',
    'shadow-hound-claw1.png',
    'shadow-hound-claw2.png',
    'shadow-hound-attack-claw3.png',
  ]) {
    assert.ok(existsSync(new URL(`../../public/images/${asset}`, import.meta.url)), asset);
  }
});

test('Hanging Lady special and critical cues surround the battlefield with lightning', () => {
  assert.deepEqual(phases('hanging-lady', 'special'), [
    'hanging-charge', 'hanging-release', 'hanging-release-delay',
    'hanging-strike-one', 'hanging-strike-two', 'hanging-strike-three',
    'hanging-strike-delay', 'hanging-recovery',
  ]);
  assert.deepEqual(phases('hanging-lady', 'critical'), phases('hanging-lady', 'special'));
  assert.equal(duration('hanging-lady', 'special'), 2200);
  assert.equal(getMonsterAttackSequenceDuration('hanging-lady', attackEffectKind('standard', true)), 2200);
});

test('Hanging Lady lightning sequence assets are present in the game', () => {
  for (const asset of [
    'hanging-lady-charge.png', 'hanging-lady-charge2.png',
    'hanging-lady-strike1.png', 'hanging-lady-strike2.png',
    'hanging-lady-strike3.png', 'hanging-lady-strike4.png',
  ]) {
    assert.ok(existsSync(new URL(`../../public/images/${asset}`, import.meta.url)), asset);
  }
});

test('Butler special and critical cues preserve the full four-part cut', () => {
  assert.deepEqual(phases('butler', 'special'), [
    'butler-idle', 'butler-preparation', 'butler-main-strike',
    'butler-follow-through', 'butler-second-follow-through',
    'butler-impact', 'butler-recovery',
  ]);
  assert.deepEqual(phases('butler', 'critical'), phases('butler', 'special'));
  assert.equal(duration('butler', 'special'), 1040);
  assert.equal(getMonsterAttackSequenceDuration('butler', attackEffectKind('standard', true)), 1040);
});

test('Butler slash sequence assets are present in the game', () => {
  for (const asset of [
    'butler-slash1.png', 'butler-slash2.png',
    'butler-precision-discipline-slash3.png', 'butler-precision-discipline-slash4.png',
  ]) {
    assert.ok(existsSync(new URL(`../../public/images/${asset}`, import.meta.url)), asset);
  }
});

test('ordinary attacks retain the generic presentation', () => {
  assert.equal(getMonsterAttackSequence('keeper', 'standard'), null);
  assert.equal(getMonsterAttackSequence('wellspeaker', 'standard'), null);
  assert.equal(getMonsterAttackSequence('bell-ringer', 'standard'), null);
  assert.equal(getMonsterAttackSequence('shadow-hound', 'standard'), null);
  assert.equal(getMonsterAttackSequence('hanging-lady', 'standard'), null);
  assert.equal(getMonsterAttackSequence('butler', 'standard'), null);
});

test('Lord Blackthorn human attacks route through Standard Curse and Ultimate', () => {
  assert.deepEqual(phases('lord-blackthorn', 'standard', 'human'), [
    'blackthorn-idle', 'blackthorn-preparation', 'blackthorn-target-selection',
    'blackthorn-eye-revelation', 'blackthorn-curse-activation',
    'blackthorn-damage-moment', 'blackthorn-recovery',
  ]);
  assert.equal(duration('lord-blackthorn', 'standard', 'human'), 2100);

  const ultimate = [
    'blackthorn-idle', 'blackthorn-preparation', 'blackthorn-target-selection',
    'blackthorn-curse-formation', 'blackthorn-chained-sphere',
    'blackthorn-eye-revelation', 'blackthorn-curse-activation',
    'blackthorn-damage-moment', 'blackthorn-recovery',
  ];
  assert.deepEqual(phases('lord-blackthorn', 'special', 'human'), ultimate);
  assert.deepEqual(phases('lord-blackthorn', 'critical', 'human'), ultimate);
  assert.equal(duration('lord-blackthorn', 'special', 'human'), 2950);
  assert.equal(duration('lord-blackthorn', 'critical', 'human'), 2950);
  assert.deepEqual(
    phases('lord-blackthorn', attackEffectKind('standard', true)!, 'human'),
    ultimate,
    'FEAR uses the Ultimate presentation through the existing critical-visual override',
  );
  assert.equal(getMonsterAttackSequence('lord-blackthorn', 'standard', 'demon'), null);
  assert.equal(getMonsterAttackSequence('lord-blackthorn', 'standard'), null);
});

test('Lord Blackthorn transformed variants use their approved timed special sequences', () => {
  const setupAndImpact = [
    'blackthorn-transformed-preparation', 'blackthorn-transformed-warning',
    'blackthorn-transformed-descent', 'blackthorn-transformed-impact',
  ];
  assert.deepEqual(phases('lord-blackthorn', 'special', 'demon', 'void-meteor'), [
    ...setupAndImpact, 'blackthorn-transformed-aftermath', 'blackthorn-transformed-recovery',
  ]);
  assert.deepEqual(phases('lord-blackthorn', 'special', 'demon', 'falling-star'), [
    ...setupAndImpact, 'blackthorn-transformed-aftermath',
  ]);
  assert.deepEqual(phases('lord-blackthorn', 'special', 'demon', 'solar-rupture'), [
    ...setupAndImpact, 'blackthorn-transformed-aftermath', 'blackthorn-transformed-recovery',
  ]);
  assert.equal(duration('lord-blackthorn', 'special', 'demon', 'void-meteor'), 1650);
  assert.equal(duration('lord-blackthorn', 'special', 'demon', 'falling-star'), 1450);
  assert.equal(duration('lord-blackthorn', 'special', 'demon', 'solar-rupture'), 1750);

  assert.equal(getMonsterAttackSequence('lord-blackthorn', 'special', 'demon'), null);
  assert.equal(getMonsterAttackSequence('lord-blackthorn', 'standard', 'human', 'void-meteor')?.[0]?.phase, 'blackthorn-idle');
});

test('Kindred Interred and Remembered sequences retain their distinct origins', () => {
  assert.deepEqual(phases('kindred', 'special', undefined, undefined, 'interred'), [
    'kindred-interred-compression', 'kindred-interred-pressure', 'kindred-interred-core-strike',
    'kindred-interred-rupture', 'kindred-interred-grave-burst', 'kindred-interred-impact',
    'kindred-interred-recovery',
  ]);
  assert.deepEqual(phases('kindred', 'special', undefined, undefined, 'remembered'), [
    'kindred-remembered-recognition', 'kindred-remembered-formation', 'kindred-remembered-expansion',
    'kindred-remembered-manifestation', 'kindred-remembered-release', 'kindred-remembered-pulse',
    'kindred-remembered-recovery',
  ]);
  assert.deepEqual(phases('kindred', 'critical', undefined, undefined, 'critical-fear'), [
    'kindred-critical-fear',
  ]);
  assert.equal(duration('kindred', 'special', undefined, undefined, 'interred'), 1400);
  assert.equal(duration('kindred', 'special', undefined, undefined, 'remembered'), 1520);
  assert.equal(duration('kindred', 'critical', undefined, undefined, 'critical-fear'), 2000);
  assert.equal(getMonsterAttackSequence('kindred', 'standard', undefined, undefined, 'standard'), null);
});

test('Kindred attack VFX assets are shipped with the game', () => {
  for (const asset of [
    'kindred-interred-core-strike.png', 'kindred-interred-smash2.png',
    'kindred-interred-smash3.png', 'kindred-interred-smash4.png',
    'kindred-remembered-attack1.png', 'kindred-remembered-attack2.png',
    'kindred-remembered-attack3.png', 'kindred-remembered-attack4.png',
  ]) {
    assert.ok(existsSync(new URL(`../../public/images/${asset}`, import.meta.url)), asset);
  }
});

test('transformed Blackthorn VFX are shipped with the game', () => {
  for (const asset of [
    'blackthorn-magic1.png', 'blackthorn-magic2.png', 'blackthorn-magic3.png', 'blackthorn-magic4.png',
    'lord-blackthorn-falling-star-descent.png',
    'lord-blackthorn-falling-star-impact.png',
    'lord-blackthorn-falling-star-aftermath.png',
    'solar-rupture-descent.png', 'solar-rupture-impact.png', 'solar-rupture-aftermath.png',
  ]) {
    assert.ok(existsSync(new URL(`../../public/images/${asset}`, import.meta.url)), asset);
  }
});

test('Lord Blackthorn presentation assets are present in the game', () => {
  for (const asset of [
    'blackthorn-curse1.png',
    'blackthorn-curse3.png',
    'blackthorn-curse4.png',
    'blackthorn-curse5.png',
    'blackthorn-curse6.png',
    'lord-blackthorn-attack-curse2-eye.png',
  ]) {
    assert.ok(existsSync(new URL(`../../public/images/${asset}`, import.meta.url)), asset);
  }
});

test('FEAR attack presentation uses critical visuals without changing the rolled category', () => {
  assert.equal(attackEffectKind('standard', true), 'critical');
  assert.equal(attackEffectKind('special', true), 'critical');
  assert.equal(attackEffectKind('critical', false), 'critical');
  assert.equal(attackEffectKind('special', false), 'special');
});
