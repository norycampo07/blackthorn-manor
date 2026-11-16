import { useState } from 'react';
import { ArrowRight, Backpack, Pause, Play, Swords, Wind, X } from 'lucide-react';
import { canUseCombatItem, getDisplayItem, getMonster, type GameState } from '@/game/engine';
import { ItemArt } from '@/components/item-art';
import { isConsumableItem, isWeaponItem } from '@/game/item-roles';
import './combat-controls.css';

type Props = {
  game: GameState;
  running: boolean;
  guided: boolean;
  feedback?: { enemy: number; player: number; id: number } | null;
  onAttack: () => void;
  onPause: () => void;
  onItem: (id: string) => void;
  onEquip: (slot: 'weapon' | 'armor', id: string | null) => void;
  onFlee: () => void;
  onContinueDialogue: () => void;
};

export function CombatControls({ game, running, guided, onAttack, onPause, onItem, onEquip, onFlee, onContinueDialogue }: Props) {
  const [itemsOpen, setItemsOpen] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const combat = game.combat;
  if (!combat) return null;
  const monster = getMonster(combat.monsterId);
  const queue = combat.dialogueQueue ?? [];
  const speaking = queue.length > 0;
  const started = combat.round > 0;
  const caseItems = game.inventory.filter(id => {
    if (isWeaponItem(id)) return true;
    if (isConsumableItem(id)) return canUseCombatItem(game, id);
    return false;
  });
  const selectedId = selectedItemId && caseItems.includes(selectedItemId) ? selectedItemId : caseItems[0];
  const selectedItem = selectedId ? getDisplayItem(game, selectedId) : undefined;
  const selectedIsWeapon = Boolean(selectedId && isWeaponItem(selectedId));
  const selectedIsEquipped = selectedId === game.equippedWeapon;
  const selectedSpent = selectedId === 'rusty-revolver' && (game.itemCharges[selectedId] ?? 0) <= 0;
  const itemActionLabel = selectedIsWeapon ? selectedIsEquipped ? 'EQUIPPED' : 'EQUIP' : 'USE';
  const openItems = () => {
    if (running) onPause();
    setSelectedItemId(game.equippedWeapon && caseItems.includes(game.equippedWeapon)
      ? game.equippedWeapon
      : caseItems[0] ?? null);
    setItemsOpen(true);
  };
  const activateSelectedItem = () => {
    if (!selectedId || !selectedItem) return;
    if (selectedIsWeapon) {
      onEquip('weapon', selectedIsEquipped ? null : selectedId);
      return;
    }
    setItemsOpen(false);
    onItem(selectedId);
  };
  const speaker = (monster?.name ?? 'It').toUpperCase();

  return (
    <div className="cc-root">
      <div className="eyebrow">{speaking ? speaker : 'Your next breath'}</div>
      <h2>{speaking ? 'It speaks.' : combat.enemyStamina === 0 ? 'It falls still.' : 'What will you do?'}</h2>

      {speaking ? (
        <div className="cc-speech" aria-live="polite" data-testid="text-combat-dialogue">
          <p key={`${queue.length}-${queue[0]}`}>{queue[0]}</p>
          <button className="cc-continue" onClick={onContinueDialogue} aria-label="Continue dialogue" data-testid="button-continue-dialogue" autoFocus><ArrowRight size={22} /></button>
        </div>
      ) : (
        <>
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

      {itemsOpen && <section className="cc-items" aria-label="Attaché Case">
        <div className="cc-items-head">
          <span>ATTACHÉ CASE</span>
          <button onClick={() => setItemsOpen(false)} aria-label="Close Attaché Case"><X size={16} /></button>
        </div>
        {caseItems.length === 0 ? <p className="cc-empty">No combat items are available.</p> : <>
          <div className="cc-item-grid" aria-label="Items available in combat">
            {caseItems.map(id => {
              const info = getDisplayItem(game, id);
              if (!info) return null;
              const weapon = isWeaponItem(id);
              const equipped = weapon && game.equippedWeapon === id;
              const charges = isConsumableItem(id) ? game.itemCharges[id] ?? (id === 'matchbox' ? 7 : 1) : undefined;
              const spent = charges !== undefined && charges <= 0;
              const actionLabel = weapon ? equipped ? 'EQUIPPED' : 'EQUIP' : 'USE';
              return (
                <button key={id} type="button" className={`cc-item ${selectedId === id ? 'is-selected' : ''}`}
                  disabled={!weapon && spent} aria-pressed={selectedId === id}
                  data-testid={`button-item-${id}`} title={spent ? 'No charges remain' : `${actionLabel} ${info.name}`}
                  onClick={() => setSelectedItemId(id)}
                  onDoubleClick={() => {
                    setSelectedItemId(id);
                    if (weapon) {
                      onEquip('weapon', equipped ? null : id);
                      setItemsOpen(false);
                    } else {
                      setItemsOpen(false);
                      onItem(id);
                    }
                  }}>
                  <span className="cc-item-art-frame">
                    <ItemArt id={id} className="cc-item-art" variant="icon" />
                    {charges !== undefined && charges > 1 && <small className="cc-item-count">×{charges}</small>}
                  </span>
                  <span className="cc-item-name">{info.name}</span>
                  {equipped && <small className="cc-item-equipped">EQUIPPED</small>}
                </button>
              );
            })}
          </div>
          <div className="cc-selected-item" aria-live="polite">
            {selectedItem && <><b>{selectedItem.name}</b><span>{selectedIsWeapon ? 'Choose this weapon as your active combat weapon.' : selectedItem.description}</span></>}
          </div>
          <div className="cc-item-footer">
            <button className="cc-item-action" type="button" disabled={!selectedId || (selectedSpent && !selectedIsWeapon)}
              onClick={activateSelectedItem} data-testid="button-item-action">
              {itemActionLabel}
            </button>
          </div>
        </>}
      </section>}
    </div>
  );
}
