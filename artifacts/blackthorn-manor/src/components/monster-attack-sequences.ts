import type { BlackthornTransformedAttack, EnemyAttackKind, KindredAttackPresentation } from '@/game/engine';

export type MonsterAttackEffectPhase =
  | 'keeper-charge'
  | 'keeper-build'
  | 'keeper-peak'
  | 'keeper-release'
  | 'keeper-reset'
  | 'bell-wind-up'
  | 'bell-anticipation'
  | 'bell-impact'
  | 'bell-shockwave'
  | 'bell-aftershock'
  | 'bell-recovery'
  | 'hound-idle'
  | 'hound-anticipation'
  | 'hound-dash'
  | 'hound-main-slash'
  | 'hound-follow-through'
  | 'hound-impact'
  | 'hound-recovery'
  | 'hanging-charge'
  | 'hanging-release'
  | 'hanging-release-delay'
  | 'hanging-strike-one'
  | 'hanging-strike-two'
  | 'hanging-strike-three'
  | 'hanging-strike-delay'
  | 'hanging-recovery'
  | 'butler-idle'
  | 'butler-preparation'
  | 'butler-main-strike'
  | 'butler-follow-through'
  | 'butler-second-follow-through'
  | 'butler-impact'
  | 'butler-recovery'
  | 'well-charge'
  | 'well-build'
  | 'well-peak'
  | 'well-whip-one'
  | 'well-whip-two'
  | 'well-reset'
  | 'blackthorn-idle'
  | 'blackthorn-preparation'
  | 'blackthorn-target-selection'
  | 'blackthorn-curse-formation'
  | 'blackthorn-eye-revelation'
  | 'blackthorn-chained-sphere'
  | 'blackthorn-curse-activation'
  | 'blackthorn-damage-moment'
  | 'blackthorn-recovery'
  | 'blackthorn-transformed-preparation'
  | 'blackthorn-transformed-warning'
  | 'blackthorn-transformed-descent'
  | 'blackthorn-transformed-impact'
  | 'blackthorn-transformed-aftermath'
  | 'blackthorn-transformed-recovery'
  | 'kindred-interred-compression'
  | 'kindred-interred-pressure'
  | 'kindred-interred-core-strike'
  | 'kindred-interred-rupture'
  | 'kindred-interred-grave-burst'
  | 'kindred-interred-impact'
  | 'kindred-interred-recovery'
  | 'kindred-remembered-recognition'
  | 'kindred-remembered-formation'
  | 'kindred-remembered-expansion'
  | 'kindred-remembered-manifestation'
  | 'kindred-remembered-release'
  | 'kindred-remembered-pulse'
  | 'kindred-remembered-recovery'
  | 'kindred-critical-fear'
  | null;

export type MonsterAttackSequenceStep = { phase: Exclude<MonsterAttackEffectPhase, null>; duration: number };

const KEEPER_SEQUENCE: readonly MonsterAttackSequenceStep[] = [
  { phase: 'keeper-charge', duration: 330 },
  { phase: 'keeper-build', duration: 650 },
  { phase: 'keeper-peak', duration: 160 },
  { phase: 'keeper-release', duration: 430 },
  { phase: 'keeper-reset', duration: 200 },
];

const BELL_RINGER_SEQUENCE: readonly MonsterAttackSequenceStep[] = [
  { phase: 'bell-wind-up', duration: 300 },
  { phase: 'bell-anticipation', duration: 150 },
  { phase: 'bell-impact', duration: 250 },
  { phase: 'bell-shockwave', duration: 250 },
  { phase: 'bell-aftershock', duration: 120 },
  { phase: 'bell-recovery', duration: 280 },
];

const SHADOW_HOUND_SEQUENCE: readonly MonsterAttackSequenceStep[] = [
  { phase: 'hound-idle', duration: 200 },
  { phase: 'hound-anticipation', duration: 100 },
  { phase: 'hound-dash', duration: 120 },
  { phase: 'hound-main-slash', duration: 80 },
  { phase: 'hound-follow-through', duration: 120 },
  { phase: 'hound-impact', duration: 80 },
  { phase: 'hound-recovery', duration: 16 },
];

const HANGING_LADY_SEQUENCE: readonly MonsterAttackSequenceStep[] = [
  { phase: 'hanging-charge', duration: 500 },
  { phase: 'hanging-release', duration: 250 },
  { phase: 'hanging-release-delay', duration: 350 },
  { phase: 'hanging-strike-one', duration: 150 },
  { phase: 'hanging-strike-two', duration: 150 },
  { phase: 'hanging-strike-three', duration: 200 },
  { phase: 'hanging-strike-delay', duration: 250 },
  { phase: 'hanging-recovery', duration: 350 },
];

const BUTLER_SEQUENCE: readonly MonsterAttackSequenceStep[] = [
  { phase: 'butler-idle', duration: 300 },
  { phase: 'butler-preparation', duration: 150 },
  { phase: 'butler-main-strike', duration: 100 },
  { phase: 'butler-follow-through', duration: 120 },
  { phase: 'butler-second-follow-through', duration: 100 },
  { phase: 'butler-impact', duration: 120 },
  { phase: 'butler-recovery', duration: 150 },
];

const WELL_SPECIAL_SEQUENCE: readonly MonsterAttackSequenceStep[] = [
  { phase: 'well-charge', duration: 900 },
  { phase: 'well-build', duration: 150 },
  { phase: 'well-peak', duration: 210 },
  { phase: 'well-reset', duration: 240 },
];

const WELL_CRITICAL_SEQUENCE: readonly MonsterAttackSequenceStep[] = [
  { phase: 'well-whip-one', duration: 210 },
  { phase: 'well-whip-two', duration: 252 },
  { phase: 'well-reset', duration: 240 },
];

const BLACKTHORN_STANDARD_SEQUENCE: readonly MonsterAttackSequenceStep[] = [
  { phase: 'blackthorn-idle', duration: 400 },
  { phase: 'blackthorn-preparation', duration: 600 },
  { phase: 'blackthorn-target-selection', duration: 200 },
  { phase: 'blackthorn-eye-revelation', duration: 150 },
  { phase: 'blackthorn-curse-activation', duration: 250 },
  { phase: 'blackthorn-damage-moment', duration: 200 },
  { phase: 'blackthorn-recovery', duration: 300 },
];

const BLACKTHORN_ULTIMATE_SEQUENCE: readonly MonsterAttackSequenceStep[] = [
  ...BLACKTHORN_STANDARD_SEQUENCE.slice(0, 3),
  { phase: 'blackthorn-curse-formation', duration: 550 },
  { phase: 'blackthorn-chained-sphere', duration: 300 },
  ...BLACKTHORN_STANDARD_SEQUENCE.slice(3),
];

const BLACKTHORN_TRANSFORMED_PREPARATION: readonly MonsterAttackSequenceStep[] = [
  { phase: 'blackthorn-transformed-preparation', duration: 400 },
  { phase: 'blackthorn-transformed-warning', duration: 250 },
];
const BLACKTHORN_TRANSFORMED_SEQUENCES: Record<BlackthornTransformedAttack, readonly MonsterAttackSequenceStep[]> = {
  'void-meteor': [
    ...BLACKTHORN_TRANSFORMED_PREPARATION,
    { phase: 'blackthorn-transformed-descent', duration: 250 },
    { phase: 'blackthorn-transformed-impact', duration: 200 },
    { phase: 'blackthorn-transformed-aftermath', duration: 250 },
    { phase: 'blackthorn-transformed-recovery', duration: 300 },
  ],
  'falling-star': [
    ...BLACKTHORN_TRANSFORMED_PREPARATION,
    { phase: 'blackthorn-transformed-descent', duration: 250 },
    { phase: 'blackthorn-transformed-impact', duration: 200 },
    { phase: 'blackthorn-transformed-aftermath', duration: 350 },
  ],
  'solar-rupture': [
    ...BLACKTHORN_TRANSFORMED_PREPARATION,
    { phase: 'blackthorn-transformed-descent', duration: 250 },
    { phase: 'blackthorn-transformed-impact', duration: 200 },
    { phase: 'blackthorn-transformed-aftermath', duration: 350 },
    { phase: 'blackthorn-transformed-recovery', duration: 300 },
  ],
};

const KINDRED_INTERRED_SEQUENCE: readonly MonsterAttackSequenceStep[] = [
  { phase: 'kindred-interred-compression', duration: 250 },
  { phase: 'kindred-interred-pressure', duration: 150 },
  { phase: 'kindred-interred-core-strike', duration: 250 },
  { phase: 'kindred-interred-rupture', duration: 120 },
  { phase: 'kindred-interred-grave-burst', duration: 180 },
  { phase: 'kindred-interred-impact', duration: 150 },
  { phase: 'kindred-interred-recovery', duration: 300 },
];
const KINDRED_REMEMBERED_SEQUENCE: readonly MonsterAttackSequenceStep[] = [
  { phase: 'kindred-remembered-recognition', duration: 250 },
  { phase: 'kindred-remembered-formation', duration: 300 },
  { phase: 'kindred-remembered-expansion', duration: 150 },
  { phase: 'kindred-remembered-manifestation', duration: 200 },
  { phase: 'kindred-remembered-release', duration: 120 },
  { phase: 'kindred-remembered-pulse', duration: 200 },
  { phase: 'kindred-remembered-recovery', duration: 300 },
];
const KINDRED_CRITICAL_FEAR_SEQUENCE: readonly MonsterAttackSequenceStep[] = [
  { phase: 'kindred-critical-fear', duration: 2000 },
];

export function getMonsterAttackSequence(
  monsterId: string,
  attackType: EnemyAttackKind,
  enemyPhase?: 'human' | 'demon',
  blackthornTransformedAttack?: BlackthornTransformedAttack,
  kindredAttackPresentation?: KindredAttackPresentation,
): readonly MonsterAttackSequenceStep[] | null {
  if (monsterId === 'kindred') {
    if (kindredAttackPresentation === 'interred') return KINDRED_INTERRED_SEQUENCE;
    if (kindredAttackPresentation === 'remembered') return KINDRED_REMEMBERED_SEQUENCE;
    if (kindredAttackPresentation === 'critical-fear') return KINDRED_CRITICAL_FEAR_SEQUENCE;
    return null;
  }
  if (monsterId === 'lord-blackthorn') {
    if (enemyPhase === 'demon') {
      return blackthornTransformedAttack ? BLACKTHORN_TRANSFORMED_SEQUENCES[blackthornTransformedAttack] : null;
    }
    if (enemyPhase !== 'human') return null;
    return attackType === 'standard' ? BLACKTHORN_STANDARD_SEQUENCE : BLACKTHORN_ULTIMATE_SEQUENCE;
  }
  if (monsterId === 'keeper') return attackType === 'special' || attackType === 'critical' ? KEEPER_SEQUENCE : null;
  if (monsterId === 'bell-ringer' || monsterId === 'shadow-hound') {
    return attackType === 'special' || attackType === 'critical'
      ? monsterId === 'bell-ringer' ? BELL_RINGER_SEQUENCE : SHADOW_HOUND_SEQUENCE
      : null;
  }
  if (monsterId === 'hanging-lady') {
    return attackType === 'special' || attackType === 'critical' ? HANGING_LADY_SEQUENCE : null;
  }
  if (monsterId === 'butler') {
    return attackType === 'special' || attackType === 'critical' ? BUTLER_SEQUENCE : null;
  }
  if (monsterId === 'wellspeaker') {
    if (attackType === 'special') return WELL_SPECIAL_SEQUENCE;
    if (attackType === 'critical') return WELL_CRITICAL_SEQUENCE;
  }
  return null;
}

export function getMonsterAttackSequenceDuration(
  monsterId: string,
  attackType: EnemyAttackKind | undefined,
  enemyPhase?: 'human' | 'demon',
  blackthornTransformedAttack?: BlackthornTransformedAttack,
  kindredAttackPresentation?: KindredAttackPresentation,
): number {
  if (!attackType) return 0;
  return getMonsterAttackSequence(monsterId, attackType, enemyPhase, blackthornTransformedAttack, kindredAttackPresentation)
    ?.reduce((total, step) => total + step.duration, 0) ?? 0;
}

export function attackEffectKind(attackType: EnemyAttackKind | undefined, fearAttack: boolean): EnemyAttackKind | undefined {
  return fearAttack ? 'critical' : attackType;
}
