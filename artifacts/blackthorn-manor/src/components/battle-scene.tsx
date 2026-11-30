import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Shield } from 'lucide-react';
import { getMonster, getRoom, type BlackthornTransformedAttack, type EnemyAttackKind, type GameState, type KindredAttackPresentation } from '@/game/engine';
import type { ResourceSpotlightBatch } from '@/game/resource-spotlights';
import { artForMonster } from '@/game/artwork';
import { MonsterAttackEffects } from './monster-attack-effects';
import { attackEffectKind, getMonsterAttackSequence, type MonsterAttackEffectPhase } from './monster-attack-sequences';
import { PlayerStatusRail } from './player-status-rail';
import './battle-scene.css';
import './monster-attack-effects.css';

type Props = {
  game: GameState;
  feedback?: {
    enemy: number;
    player: number;
    id: number;
    enemyAttackType?: EnemyAttackKind;
    monsterId?: string;
    enemyPhase?: 'human' | 'demon';
    fearAttack?: boolean;
    blackthornTransformedAttack?: BlackthornTransformedAttack;
    kindredAttackPresentation?: KindredAttackPresentation;
  } | null;
  spotlightBatch?: ResourceSpotlightBatch;
  onSpotlightComplete?: (id: string) => void;
  children: ReactNode;
};

export function BattleScene({ game, feedback, spotlightBatch, onSpotlightComplete, children }: Props) {
  const log = useRef<HTMLDivElement>(null);
  const [attackImpact, setAttackImpact] = useState(false);
  const [sequencePhase, setSequencePhase] = useState<MonsterAttackEffectPhase>(null);
  const onSequencePhaseChange = useCallback((phase: MonsterAttackEffectPhase) => setSequencePhase(phase), []);
  const combat = game.combat;
  const attackerId = feedback?.monsterId;
  const hasBlackthornTransformedVariant = attackerId === 'lord-blackthorn'
    && feedback?.enemyPhase === 'demon'
    && Boolean(feedback.blackthornTransformedAttack);
  const kindredPresentation = attackerId === 'kindred' ? feedback?.kindredAttackPresentation : undefined;
  const hasKindredVariant = Boolean(kindredPresentation && kindredPresentation !== 'standard');
  const rolledAttackType = attackEffectKind(feedback?.enemyAttackType, Boolean(feedback?.fearAttack));
  const attackType = hasBlackthornTransformedVariant
    ? feedback?.fearAttack ? 'critical' : 'special'
    : kindredPresentation
      ? kindredPresentation === 'critical-fear' || feedback?.fearAttack ? 'critical'
        : kindredPresentation === 'standard' ? 'standard' : 'special'
      : rolledAttackType;
  const fullAttack = hasBlackthornTransformedVariant || hasKindredVariant || attackType === 'special' || attackType === 'critical';
  const hasSequence = Boolean(
    attackerId && attackType && getMonsterAttackSequence(
      attackerId, attackType, feedback?.enemyPhase, feedback?.blackthornTransformedAttack, kindredPresentation,
    ),
  );
  const isLordBlackthornAttack = hasSequence && attackerId === 'lord-blackthorn';

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [combat?.log]);
  useEffect(() => {
    setAttackImpact(false);
    if (!fullAttack || hasSequence) return;
    const impact = window.setTimeout(() => setAttackImpact(true), 1150);
    const settle = window.setTimeout(() => setAttackImpact(false), 1350);
    return () => {
      window.clearTimeout(impact);
      window.clearTimeout(settle);
    };
  }, [feedback?.id, fullAttack, hasSequence]);

  if (!combat) return null;
  const monster = getMonster(combat.monsterId);
  const room = getRoom(game.roomId);
  const art = artForMonster(combat.monsterId, combat.enemyPhase === 'demon');
  const max = Math.max(1, combat.enemyMaxStamina);
  const enemyPct = Math.max(0, Math.min(1, combat.enemyStamina / max));
  const name = monster?.name ?? 'Something';
  const phaseShakeClass = sequencePhase && [
    'keeper-release', 'well-peak', 'well-whip-one', 'well-whip-two',
    'bell-impact', 'bell-shockwave', 'hound-impact', 'butler-impact',
    'hanging-strike-one', 'hanging-strike-two', 'hanging-strike-three',
  ].includes(sequencePhase) ? `is-sequence-impact-${sequencePhase}` : '';

  return (
    <div className="bs-root" data-testid="battle-scene">
      <PlayerStatusRail game={game} damaged={Boolean(feedback?.player)} spotlightBatch={spotlightBatch} onSpotlightComplete={onSpotlightComplete} />
      <section className="bs-monster-panel" aria-label="Monster">
        <section className={`bs-stage ${fullAttack ? 'is-full-attack' : ''} ${fullAttack && attackerId === 'hanging-lady' ? 'is-hanging-lady-attack' : ''} ${fullAttack && attackerId === 'butler' ? 'is-butler-attack' : ''} ${isLordBlackthornAttack ? 'is-lord-blackthorn-attack' : ''} ${hasBlackthornTransformedVariant ? 'is-lord-blackthorn-transformed-attack' : ''} ${sequencePhase ? `is-sequence-${sequencePhase}` : ''} ${attackImpact ? 'is-attack-impact' : ''} ${attackType === 'critical' ? 'is-critical-attack' : ''} ${phaseShakeClass}`}>
        <div className={`bs-art combat-portrait ${feedback?.enemy ? 'enemy-damage-shudder' : ''}`} key={feedback?.enemy ? `e${feedback.id}` : 'art'}>
          {art ? <img className="bs-img" src={art} alt={name} /> : <div className="bs-noart" aria-hidden="true" />}
        </div>
        <div className="bs-vignette" aria-hidden="true" />
        {attackType && (
          <div
            key={feedback?.id}
            className={`bs-attack-cue is-${attackType} ${fullAttack && attackerId === 'watcher' ? 'is-watcher' : ''}`}
            aria-hidden="true"
          >
            {hasSequence && feedback?.id !== undefined && attackType ? (
              <>
                <MonsterAttackEffects
                  key={feedback.id}
                  monsterId={attackerId!}
                  attackType={attackType}
                  enemyPhase={feedback.enemyPhase}
                  blackthornTransformedAttack={feedback.blackthornTransformedAttack}
                  kindredAttackPresentation={feedback.kindredAttackPresentation}
                  eventId={feedback.id}
                  onPhaseChange={onSequencePhaseChange}
                />
                {attackType !== 'standard' && <span className="bs-attack-label">
                  {kindredPresentation === 'critical-fear' ? 'CRITICAL + FEAR'
                    : feedback?.fearAttack ? 'FEAR ATTACK'
                      : kindredPresentation === 'interred' ? 'INTERRED ATTACK'
                        : kindredPresentation === 'remembered' ? 'REMEMBERED ATTACK'
                          : attackType === 'critical' ? 'CRITICAL ATTACK' : 'SPECIAL ATTACK'}
                </span>}
              </>
            ) : attackType === 'standard' ? (
              <div className="bs-standard-attack-flash" />
            ) : (
              <>
                {attackerId === 'watcher' ? (
                  <>
                    <img className="bs-watcher-slash bs-watcher-slash-one" src="/images/watcher-sword-slash1.png" alt="" />
                    <img className="bs-watcher-slash bs-watcher-slash-two" src="/images/watcher-sword-slash2.png" alt="" />
                    <div className="bs-watcher-void-radiance" />
                    <img className="bs-watcher-slash bs-watcher-slash-three" src="/images/watcher-sword-slash3.png" alt="" />
                  </>
                ) : (
                  <>
                    <div className="bs-generic-attack-aura" />
                    <div className="bs-generic-attack-sweep" />
                  </>
                )}
                <div className={`bs-attack-impact-flash is-${attackType}`} />
                <span className="bs-attack-label">{feedback?.fearAttack ? 'FEAR ATTACK' : attackType === 'critical' ? 'CRITICAL ATTACK' : 'SPECIAL ATTACK'}</span>
              </>
            )}
          </div>
        )}
        <header className="bs-title">
          <span>{room?.title ?? 'The manor'}</span>
          <h1 data-testid="text-monster-name">{name}</h1>
        </header>
        <div ref={log} className="bs-log combat-log" tabIndex={0} role="log" aria-label="Combat log" aria-live="polite" data-testid="text-combat-log">
          {combat.log.map((line, i) => <p key={`${i}-${line}`}>{line}</p>)}
          {combat.outcome && !combat.log.includes(combat.outcome.detail) && (
            <p className="bs-outcome"><strong>{combat.outcome.heading}</strong> {combat.outcome.detail}</p>
          )}
        </div>
      </section>
      <div className="bs-vitals">
        <div className="bs-bar enemy" data-testid="bar-enemy" style={{ width: `${Math.min(100, max * 5)}%` }}>
          <div className="bs-bar-head"><span><Shield size={13} /> {name}</span><b>{combat.enemyStamina} / {max}</b></div>
          <div className="bs-track" role="progressbar" aria-label={`${name} HP`} aria-valuemin={0} aria-valuemax={max} aria-valuenow={combat.enemyStamina}>
            <i style={{ transform: `scaleX(${enemyPct})` }} />
          </div>
          {feedback?.enemy ? <span key={feedback.id} className="combat-hp-float">&minus;{feedback.enemy}</span> : null}
        </div>
      </div>
      </section>
      <section className="bs-actions" aria-label="Battle interaction">{children}</section>
    </div>
  );
}
