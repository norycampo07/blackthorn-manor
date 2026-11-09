import type { GameState } from './engine';

export const DEFEAT_TRANSITION_MS = 2500;

export function isFinalEnemyDefeat(previous: GameState, next: GameState): boolean {
  const combat = previous.combat;
  return previous.phase === 'combat' && Boolean(combat)
    && !(combat!.monsterId === 'lord-blackthorn' && combat!.enemyPhase === 'human')
    && !next.combat
    && (next.phase !== 'dead' || !previous.defeatedMonsters.includes(combat!.monsterId))
    && (!previous.defeatedMonsters.includes(combat!.monsterId)
      || (next.combatVictoryCount ?? 0) > (previous.combatVictoryCount ?? 0))
    && next.defeatedMonsters.includes(combat!.monsterId);
}

/** Display the existing encounter at zero HP without mutating the saved outcome. */
export function defeatSnapshot(previous: GameState, next: GameState): GameState {
  if (!previous.combat) return previous;
  return {
    ...previous, stamina: next.stamina,
    combat: {
      ...previous.combat, enemyStamina: 0, round: previous.combat.round + 1,
      dialogue: undefined, dialogueQueue: [], outcome: undefined, pauseReason: 'The enemy falls.',
    },
  };
}
