import { useEffect, useRef, type ReactNode } from 'react';
import { Shield } from 'lucide-react';
import { getMonster, getRoom, type GameState } from '@/game/engine';
import { artForMonster } from '@/game/artwork';
import { PlayerStatusRail } from './player-status-rail';
import './battle-scene.css';

type Props = { game: GameState; feedback?: { enemy: number; player: number; id: number } | null; children: ReactNode };

export function BattleScene({ game, feedback, children }: Props) {
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [game.combat?.log]);
  const combat = game.combat;
  if (!combat) return null;
  const monster = getMonster(combat.monsterId);
  const room = getRoom(game.roomId);
  const art = artForMonster(combat.monsterId, combat.enemyPhase === 'demon');
  const max = Math.max(1, combat.enemyMaxStamina);
  const enemyPct = Math.max(0, Math.min(1, combat.enemyStamina / max));
  const name = monster?.name ?? 'Something';

  return (
    <div className="bs-root" data-testid="battle-scene">
      <PlayerStatusRail game={game} damaged={Boolean(feedback?.player)} />
      <section className="bs-monster-panel" aria-label="Monster">
      <section className="bs-stage">
        <div className={`bs-art combat-portrait ${feedback?.enemy ? 'enemy-damage-shudder' : ''}`} key={feedback?.enemy ? `e${feedback.id}` : 'art'}>
          {art ? <img className="bs-img" src={art} alt={name} /> : <div className="bs-noart" aria-hidden="true" />}
        </div>
        <div className="bs-vignette" aria-hidden="true" />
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
