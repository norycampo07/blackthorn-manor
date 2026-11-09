import { ArrowRight, Undo2 } from 'lucide-react';
import { getMonster, getRoom, type GameState } from '@/game/engine';
import { artForEncounter, artForRoom } from '@/game/artwork';
import { getEncounterContent } from '@/game/encounters';
import { FearDisplay } from './fear-display';
import './encounter-scene.css';

type Props = { game: GameState; onBegin: () => void; onLeave: () => void };

export function EncounterScene({ game, onBegin, onLeave }: Props) {
  const id = game.pendingEncounter?.monsterId;
  if (!id) return null;
  const monster = getMonster(id);
  const room = getRoom(game.roomId);
  const content = getEncounterContent(id);
  const art = artForEncounter(id);
  const bg = artForRoom(game.roomId);
  const name = monster?.name ?? 'Someone';

  return (
    <div className="es-root" data-testid="encounter-scene">
      <aside className="es-status" inert aria-hidden="true">
        <span className="eyebrow">The heir</span>
        <h2>{game.username}</h2>
        <p>{room?.title ?? 'The manor'}</p>
        <dl>
          <div><dt>Stamina</dt><dd>{game.stamina} / {game.maxStamina ?? 25}</dd></div>
          <div><dt>Skill</dt><dd>{game.skill} / {game.maxSkill ?? 10}</dd></div>
          <div><dt>Luck</dt><dd>{game.luck}</dd></div>
          <div><dt>House Score</dt><dd>{game.score.toLocaleString()}</dd></div>
          <div><dt>Objects</dt><dd>{game.inventory.length}</dd></div>
        </dl>
        <FearDisplay fear={game.fear} />
      </aside>

      <figure className="es-stage">
        {bg && <img className="es-bg" src={bg} alt="" aria-hidden="true" />}
        <div className="es-bg-shade" aria-hidden="true" />
        {art ? <img className="es-art" src={art} alt={name} /> : <div className="es-noart" aria-hidden="true" />}
      </figure>

      <section className="es-copy" aria-labelledby="es-name">
        <span className="eyebrow">Something waits</span>
        <h1 id="es-name" data-testid="text-encounter-name">{name}</h1>
        <p className="es-desc">{content.description}</p>
        <div className="es-rule" aria-hidden="true" />
        <p className="es-narr">{content.narrative}</p>
        <div className="es-actions">
          <button className="es-begin" onClick={onBegin} data-testid="button-begin-combat" autoFocus>Begin Combat <ArrowRight size={16} /></button>
          <button className="es-leave" onClick={onLeave} data-testid="button-leave-encounter"><Undo2 size={14} /> Leave</button>
        </div>
      </section>
    </div>
  );
}
