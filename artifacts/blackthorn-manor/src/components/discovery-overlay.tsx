import { useEffect, useRef } from 'react';
import { ArrowRight, BookOpen } from 'lucide-react';
import { getDisplayItem, getItem, type GameState, type PendingDiscovery } from '@/game/engine';
import { SECRET_TUNNEL_DISCOVERY_STORY } from '@/game/content';
import { getAuthoredFamilyFragmentMemoranda } from '@/game/memoranda-content';
import { DISCOVERY_ONLY_CLUES, INVESTIGATION_NOTE_CLUES } from '@/game/memoranda-policy';
import { ItemArt } from './item-art';

export type DiscoveryModal = PendingDiscovery;

const pretty = (id: string) => id.split('-').map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');
const itemWhispers: Record<string, string> = {
  'blackthorn-dagger': 'The blade remembers.',
  'red-gem': 'The crimson eye still waits.',
  'family-seal-ring': 'At last.',
  'blackthorn-journal': 'You have walked these halls before.',
};

export function DiscoveryOverlay({ dialog, onClose, guided = false, game, fading = false }: {
  dialog: DiscoveryModal;
  onClose: () => void;
  guided?: boolean;
  game?: GameState;
  fading?: boolean;
}) {
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => closeButton.current?.focus({ preventScroll: true }), [dialog]);
  const item = dialog.itemId ? game ? getDisplayItem(game, dialog.itemId) : getItem(dialog.itemId) : undefined;
  const legendary = dialog.kind === 'item' && Boolean(itemWhispers[dialog.itemId ?? '']);
  const keeperKeyItem = dialog.kind === 'item' && dialog.itemId === 'unknown-key';
  const legacyTunnelFragment = dialog.kind === 'fragment'
    && (DISCOVERY_ONLY_CLUES.has(dialog.clueId ?? '') || dialog.clueId === 'secret-tunnel' || dialog.title === 'Secret Tunnel');
  const secretTunnelDiscovery = dialog.clueId === 'secret-tunnel'
    || dialog.title === 'Secret Tunnel'
    || dialog.title === 'THE DARK BELOW';
  const displayedDialog = secretTunnelDiscovery
    ? {
      ...dialog,
      kind: 'discovery' as const,
      title: 'Secret Tunnel',
      story: SECRET_TUNNEL_DISCOVERY_STORY,
      journalKey: undefined,
      journalEntry: undefined,
    }
    : legacyTunnelFragment
    ? {
      ...dialog,
      kind: 'discovery' as const,
      title: dialog.clueId
        ? pretty(dialog.clueId)
        : dialog.journalEntry?.title ?? 'Secret Tunnel',
      journalKey: undefined,
      journalEntry: undefined,
    }
    : dialog;
  const investigationNote = Boolean(displayedDialog.clueId && INVESTIGATION_NOTE_CLUES.has(displayedDialog.clueId));
  const buttonText = investigationNote ? 'Record Note' : displayedDialog.kind === 'encounter' ? 'Enter the chamber' : displayedDialog.kind === 'luck' ? 'Test Your Luck' : displayedDialog.kind === 'locked' ? 'Close'
    : displayedDialog.kind === 'item' ? 'Take Item'
      : displayedDialog.kind === 'fragment' ? 'Take Family Fragment'
        : displayedDialog.kind === 'review' ? 'Close Discovery'
          : displayedDialog.kind === 'examine' ? 'Return to Inventory' : 'Continue';
  return (
    <div className={`discovery-backdrop ${legendary ? 'legendary-reveal' : ''} ${fading ? 'luck-fading' : ''} ${displayedDialog.kind === 'review' && displayedDialog.memoryCategory === 'family-fragment' ? 'family-fragment-memory' : ''}`} role="presentation">
      <section className="discovery-modal" role="dialog" aria-modal="true" aria-labelledby="discovery-title" onKeyDown={event => {
        if (event.key === 'Tab') { event.preventDefault(); closeButton.current?.focus(); }
      }}>
        <span className="eyebrow">{displayedDialog.kind === 'locked' ? 'THE HOUSE WITHHOLDS' : displayedDialog.kind === 'review' ? displayedDialog.memoryCategory === 'family-fragment' ? 'FAMILY FRAGMENT · OPTION MEMORY' : 'OPTION MEMORY' : displayedDialog.kind === 'fragment' ? 'FAMILY FRAGMENT DISCOVERED' : legendary ? 'THE HOUSE WHISPERS' : investigationNote ? 'INVESTIGATION NOTE' : displayedDialog.kind === 'discovery' ? 'DISCOVERY' : displayedDialog.kind === 'luck' ? 'LUCK EVENT' : displayedDialog.title}</span>
        {legendary && <p className="discovery-whisper">“{itemWhispers[dialog.itemId!]}”</p>}
        {displayedDialog.itemId && <ItemArt id={displayedDialog.itemId} className="discovery-art" />}
        <h2 id="discovery-title">{displayedDialog.kind === 'item' || displayedDialog.kind === 'examine' ? item?.name ?? displayedDialog.title : displayedDialog.kind === 'fragment' ? displayedDialog.title !== 'FAMILY FRAGMENT DISCOVERED' ? displayedDialog.title : getAuthoredFamilyFragmentMemoranda(displayedDialog.clueId ?? '')?.title ?? displayedDialog.journalEntry?.title ?? pretty(displayedDialog.clueId ?? 'family-fragment') : displayedDialog.title}</h2>
        {displayedDialog.kind === 'item' && item && <p className="discovery-description">{item.description}</p>}
        {!keeperKeyItem && <p className="discovery-story">{displayedDialog.story}</p>}
        {displayedDialog.effects?.length ? <ul className="discovery-effects">{displayedDialog.effects.map(effect => <li key={effect}>{effect}</li>)}</ul> : null}
        {displayedDialog.usedItemId && <div className="discovery-used-item"><span>IN YOUR HAND<br /><b>{getItem(displayedDialog.usedItemId)?.name}</b></span></div>}
        {displayedDialog.clueId && displayedDialog.kind === 'item' && <div className="discovery-side-fragment"><BookOpen size={15} /> Also recovered: {pretty(displayedDialog.clueId)}</div>}
        <button ref={closeButton} className={`primary-button ${guided ? 'guidance-glow' : ''}`} onClick={onClose}>{buttonText}<ArrowRight size={16} /></button>
      </section>
    </div>
  );
}
