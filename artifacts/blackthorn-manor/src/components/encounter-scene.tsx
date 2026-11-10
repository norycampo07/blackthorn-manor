import { useEffect, useRef } from 'react';
import { ArrowRight, Undo2 } from 'lucide-react';
import { getMonster, type GameState } from '@/game/engine';
import { artForEncounter } from '@/game/artwork';
import { getEncounterContent } from '@/game/encounters';
import './encounter-scene.css';

type Props = { game: GameState; onBegin: () => void; onLeave: () => void };

export function EncounterScene({ game, onBegin, onLeave }: Props) {
  const beginButton = useRef<HTMLButtonElement>(null);
  const leaveButton = useRef<HTMLButtonElement>(null);
  const id = game.pendingEncounter?.monsterId;
  useEffect(() => {
    if (!id) return;
    document.body.classList.add('encounter-active');
    beginButton.current?.focus({ preventScroll: true });
    return () => document.body.classList.remove('encounter-active');
  }, [id]);
  if (!id) return null;
  const monster = getMonster(id);
  const content = getEncounterContent(id);
  const art = artForEncounter(id);
  const name = monster?.name ?? 'Someone';

  return (
    <div className="es-root" data-testid="encounter-scene">
      <div className="es-scrim" aria-hidden="true" />
      <figure className="es-stage" aria-hidden={!art}>
        {art ? <img className="es-art" src={art} alt={name} draggable={false} /> : <div className="es-noart" />}
      </figure>

      <section className="es-copy" role="dialog" aria-modal="true" aria-labelledby="es-name"
        onKeyDown={event => {
          if (event.key !== 'Tab') return;
          const first = beginButton.current;
          const last = leaveButton.current;
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
          }
        }}>
        <span className="eyebrow">Monster Encounter</span>
        <h1 id="es-name" data-testid="text-encounter-name">{name}</h1>
        <p className="es-desc">{content.description}</p>
        <div className="es-rule" aria-hidden="true" />
        <p className="es-narr">{content.narrative}</p>
        <div className="es-actions">
          <button ref={beginButton} className="es-begin" onClick={onBegin} data-testid="button-begin-combat">Begin Combat <ArrowRight size={16} /></button>
          <button ref={leaveButton} className="es-leave" onClick={onLeave} data-testid="button-leave-encounter"><Undo2 size={14} /> Leave</button>
        </div>
      </section>
    </div>
  );
}
