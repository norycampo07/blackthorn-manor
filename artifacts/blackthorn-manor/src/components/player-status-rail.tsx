import { BadgeCheck, Compass, Heart, Sparkles, Swords } from 'lucide-react';
import type { GameState } from '@/game/engine';
import type { ResourceSpotlightBatch } from '@/game/resource-spotlights';
import { TOOLTIPS, tooltip } from '@/game/tooltips';
import { FearDisplay } from './fear-display';
import { ResourceSpotlightSequence } from './resource-spotlight';

type Props = {
  game: GameState;
  inactive?: boolean;
  damaged?: boolean;
  onMap?: () => void;
  onAchievements?: () => void;
  onTestLuck?: () => void;
  spotlightBatch?: ResourceSpotlightBatch;
  onSpotlightComplete?: (id: string) => void;
};

/** The same player information is used in exploration and battle. */
export function PlayerStatusRail({ game, inactive, damaged, onMap, onAchievements, onTestLuck, spotlightBatch, onSpotlightComplete }: Props) {
  const maxStamina = game.maxStamina ?? 25;
  const pips = Math.ceil(maxStamina / 2.5);
  return (
    <aside className={`character-rail ${damaged ? 'player-damage-pulse' : ''} ${spotlightBatch ? 'is-resource-spotlit' : ''}`} inert={inactive} aria-hidden={inactive || undefined} aria-label="Player information">
      <div className="rail-heading"><span>THE HEIR</span><span className="tiny-rule" /></div>
      <div className="heir-initial">{game.username.slice(0, 1).toUpperCase()}</div>
      <h2>{game.username}</h2><p className="heir-kicker">RETURNED BLOODLINE</p>
      <div className="stat-block" data-resource-anchor="stamina" {...tooltip(TOOLTIPS.stamina)} tabIndex={0}>
        <div className="stat-label"><span><Heart size={14} /> STAMINA</span><b>{game.stamina} / {maxStamina}</b></div>
        <div className="pip-row">{Array.from({ length: pips }, (_, i) => <i key={i} className={i < Math.ceil(game.stamina / (maxStamina / pips)) ? 'pip filled' : 'pip'} />)}</div>
      </div>
      <div className="stat-block" data-resource-anchor="skill" {...tooltip(TOOLTIPS.skill)} tabIndex={0}>
        <div className="stat-label"><span><Swords size={14} /> SKILL</span><b>{game.skill} / {game.maxSkill ?? 10}</b></div>
        <div className="strength-dash"><i style={{ width: `${Math.min(100, (game.skill / (game.maxSkill ?? 10)) * 100)}%` }} /></div>
      </div>
      <div className="stat-block" data-resource-anchor="luck" {...tooltip(TOOLTIPS.luck)} tabIndex={0}>
        <div className="stat-label"><span><Sparkles size={14} /> LUCK</span><b>{game.luck}</b></div>
        <div className="strength-dash luck-track"><i style={{ width: `${Math.min(100, game.luck * 10)}%` }} /></div>
      </div>
      <div className="stat-block score-stat" {...tooltip(TOOLTIPS.score)} tabIndex={0}>
        <div className="stat-label"><span>HOUSE SCORE</span><b>{game.score.toLocaleString()}</b></div>
      </div>
      <FearDisplay fear={game.fear} />
      <div className="rail-counts">
        {onMap && game.roomId !== 'mysterious-room' && <button onClick={onMap}><Compass size={15} /><span>AREAS EXPLORED</span><b>{new Set(game.visitedRooms).size}</b></button>}
        <div className="rail-info"><Swords size={15} /><span>ENEMIES DEFEATED</span><b>{game.defeatedMonsters.length}</b></div>
        {onAchievements
          ? <button onClick={onAchievements}><BadgeCheck size={15} /><span>Achievements</span><b>{game.achievements.length}</b></button>
          : <div className="rail-info"><BadgeCheck size={15} /><span>Achievements</span><b>{game.achievements.length}</b></div>}
        {onTestLuck && <button {...tooltip(TOOLTIPS.testLuck)} onClick={onTestLuck}><Sparkles size={15} /><span>Test luck</span><b>{game.luck}</b></button>}
      </div>
      {spotlightBatch && onSpotlightComplete && <ResourceSpotlightSequence
        key={spotlightBatch.id}
        batchId={spotlightBatch.id}
        events={spotlightBatch.events}
        onComplete={onSpotlightComplete}
      />}
    </aside>
  );
}
