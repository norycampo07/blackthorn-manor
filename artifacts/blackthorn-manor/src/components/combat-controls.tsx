import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Backpack, Pause, Play, Swords, Wind, X } from 'lucide-react';
import { canUseCombatItem, getDisplayItem, getMonster, type GameState } from '@/game/engine';
import './combat-controls.css';

type Props = {
  game: GameState;
  running: boolean;
  guided: boolean;
  feedback?: { enemy: number; player: number; id: number } | null;
  onAttack: () => void;
  onPause: () => void;
  onItem: (id: string) => void;
  onFlee: () => void;
  onContinueDialogue: () => void;
};

export function CombatControls({ game, running, guided, onAttack, onPause, onItem, onFlee, onContinueDialogue }: Props) {
  const [itemsOpen, setItemsOpen] = useState(false);
  const combat = game.combat;
  if (!combat) return null;
  const monster = getMonster(combat.monsterId);
  const queue = combat.dialogueQueue ?? [];
  const speaking = queue.length > 0;
  const out = combat.outcome;
  const started = combat.round > 0;
  const openItems = () => {
    if (running) onPause();
    setItemsOpen(true);
  };
  const speaker = (monster?.name ?? 'It').toUpperCase();

  return (
    <div className="cc-root">
      <div className="eyebrow">{speaking ? speaker : 'Your next breath'}</div>
      <h2>{speaking ? 'It speaks.' : combat.enemyStamina === 0 ? 'It falls still.' : running ? 'The fight is on.' : 'What will you do?'}</h2>

      {speaking ? (
        <div className="cc-speech" aria-live="polite" data-testid="text-combat-dialogue">
          <p key={`${queue.length}-${queue[0]}`}>{queue[0]}</p>
          <button className="cc-continue" onClick={onContinueDialogue} aria-label="Continue dialogue" data-testid="button-continue-dialogue" autoFocus><ArrowRight size={22} /></button>
        </div>
      ) : (
        <>
          {out && (
            <div key={combat.round} className="cc-outcome" aria-live="polite">
              <h3>{out.heading}</h3>
              <p>{out.detail}</p>
            </div>
          )}
          {combat.pauseReason && !running && <p className="cc-pause-reason">{combat.pauseReason}</p>}
          <div className="cc-actions">
            {running ? (
              <>
                <div className="cc-active" role="status"><span className="cc-pulse" /> The exchange continues</div>
                <button className="cc-primary" onClick={onPause} data-testid="button-pause"><Pause size={20} /><span>Pause</span></button>
              </>
            ) : (
              <button className={`cc-primary ${guided && !started ? 'guidance-combat' : ''}`} onClick={onAttack} data-testid="button-attack">
                {started ? <Play size={20} /> : <Swords size={20} />}<span>{started ? 'Continue' : 'Attack'}</span>
              </button>
            )}
            <div className="cc-secondary">
              <button onClick={openItems} aria-haspopup="dialog" aria-expanded={itemsOpen} data-testid="button-use-item"><Backpack size={15} /> Item</button>
              <button onClick={onFlee} data-testid="button-flee"><Wind size={15} /> Flee</button>
            </div>
          </div>
        </>
      )}

      {itemsOpen && <CombatItemDialog onClose={() => setItemsOpen(false)}>
        <div className="cc-items">
          <div className="cc-items-head"><span>OBJECTS IN HAND</span><button onClick={() => setItemsOpen(false)} aria-label="Close objects"><X size={16} /></button></div>
          {game.inventory.length === 0 && <p className="cc-empty">Nothing in hand but the dark.</p>}
          <div className="cc-item-grid">
            {game.inventory.map(id => {
              const info = getDisplayItem(game, id);
              if (!info) return null;
              const usable = canUseCombatItem(game, id);
              const charges = game.itemCharges[id];
              const spent = charges !== undefined && charges <= 0;
              return (
                <button key={id} className="cc-item" disabled={!usable || spent} data-testid={`button-item-${id}`} title={spent ? 'No charges remain' : usable ? `Use ${info.name}` : 'This cannot be used in combat'}
                  onClick={() => { setItemsOpen(false); onItem(id); }}>
                  <b>{info.name}</b>
                  {charges !== undefined && <em>{spent ? 'EMPTY' : `${charges} LEFT`}</em>}
                </button>
              );
            })}
          </div>
        </div>
      </CombatItemDialog>}
    </div>
  );
}

function CombatItemDialog({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  const dialog = useRef<HTMLElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    const background = document.querySelector<HTMLElement>('.combat-screen');
    const wasInert = background?.inert ?? false;
    if (background) background.inert = true;
    document.body.style.overflow = 'hidden';
    dialog.current?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); close.current(); }
      if (event.key !== 'Tab') return;
      const buttons = Array.from(dialog.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []);
      const first = buttons[0], last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', key);
    return () => {
      document.body.style.overflow = overflow;
      if (background) background.inert = wasInert;
      document.removeEventListener('keydown', key);
      previous?.focus({ preventScroll: true });
    };
  }, []);
  return createPortal(
    <div className="cc-item-backdrop" onClick={onClose}>
      <section ref={dialog} role="dialog" aria-modal="true" aria-label="Use an item or potion" onClick={event => event.stopPropagation()}>
        {children}
      </section>
    </div>, document.body);
}
