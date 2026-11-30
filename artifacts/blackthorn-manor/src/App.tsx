import { type CSSProperties, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  advanceMysteriousVision, advanceOriginalManorCompletion, chooseWindingPassage, combatTurn, createGame, enterRoom, getChoiceDiscoveryText, getChoiceDiscoveryTitle, getChoiceReward, getItem, getLeaderboard, getMonster, getWindingPassageInscription,
  getRoom, interact, isExitAvailable, isRoomCollapsed, loadGame, getChoiceFearText, raiseFear, restartGame, saveGame, submitScore, testLuck, getDisplayItem, usePotion, setEquippedItem, ensureEquipmentDefaults,
  beginPendingEncounter, leavePendingEncounter, continueCombatDialogue, getChoiceEncounterMonster, queueLuckEncounter, startWindingPuzzle,
  type BlackthornTransformedAttack, type CombatAction, type EnemyAttackKind, type GameState, type KindredAttackPresentation, type WindingPassageDirection,
} from '@/game/engine';
import { ITEM_LOCK_MESSAGES, ROOMS, type StoryChoice } from '@/game/content';
import { artForEnding, artForHome, artForRoom } from '@/game/artwork';
import { MAP_DRAWER_REGIONS } from '@/game/map-regions';
import { advanceGuidance, readGuidance, saveGuidance, type GuidanceState } from '@/game/guidance';
import { acceptDiscovery, stageDiscoveries } from '@/game/discoveries';
import { DiscoveryOverlay, type DiscoveryModal } from '@/components/discovery-overlay';
import { FearCinematic } from '@/components/fear-cinematic';
import { ItemArt } from '@/components/item-art';
import { CombatControls } from '@/components/combat-controls';
import { BattleScene } from '@/components/battle-scene';
import { EncounterArtwork, EncounterScene } from '@/components/encounter-scene';
import { PlayerStatusRail } from '@/components/player-status-rail';
import { defeatNarrative } from '@/game/combat-lore';
import { luckResult } from '@/game/luck-presentation';
import { LuckCinematic } from '@/components/luck-cinematic';
import { CurrentLeads } from '@/components/current-leads';
import { getCurrentLeads, getLeadMemorandaIds, reconcileLeads } from '@/game/leads';
import { SurvivalRecord } from '@/components/survival-record';
import { InvestigationLayer } from '@/components/investigation-layer';
import { SpecialEventOverlay } from '@/components/special-event-overlay';
import { OriginalManorCompletion } from '@/components/original-manor-completion';
import { Memoranda } from '@/components/memoranda';
import {
  INVESTIGATIONS, investigate, investigationsForRoom,
  investigationUnlockFlag, isInvestigationComplete, markInvestigationCompleteIfReady, type InvestigationHotspot,
} from '@/game/investigations';
import { cluePresentationKind, isFamilyFragmentClue, isRetiredMemorandaEntry } from '@/game/memoranda-policy';
import { AUTHORED_INVESTIGATION_NOTES_BY_CLUE, getAuthoredFamilyFragmentMemoranda, getFamilyFragmentMemorandaId } from '@/game/memoranda-content';
import { HIDDEN_HEIR_PAGE_POPUP_TEXT } from '@/game/luck-events';
import { isPotionItemId } from '@/game/potion-drops';
import { HoverTooltips } from '@/components/hover-tooltips';
import { TOOLTIPS, tooltip } from '@/game/tooltips';
import { knownLocks } from '@/game/map-state';
import { getLocalMapExits, getProgressiveMapDrawer, isMapDrawerRoomDiscovered } from '@/game/map-navigation';
import { DEFEAT_TRANSITION_MS, defeatSnapshot, isFinalEnemyDefeat } from '@/game/encounter-transitions';
import { attackEffectKind, getMonsterAttackSequenceDuration } from '@/components/monster-attack-sequences';
import { collectResourceSpotlights, type ResourceSpotlightBatch, type SpotlightResource } from '@/game/resource-spotlights';
import {
  CONSUMABLE_ITEM_IDS, equipmentEffectText, isArmorItem, isConsumableItem, isWeaponItem,
  hasUsableItem,
} from '@/game/item-roles';
import {
  ArrowLeft, ArrowRight, BadgeCheck, Ban, BookOpen, ChevronDown, Compass, Eye, EyeOff, Heart, KeyRound, Map, Moon, Save,
  Shield, Skull, Sparkles, Swords, Volume2, VolumeX, Wind, X,
} from 'lucide-react';
import './manor.css';
import './refinements.css';
import './final-polish.css';
import './enemy-defeat.css';
import './components/current-leads.css';

type Panel = 'map' | 'inventory' | 'clues' | 'achievements' | null;
type Entry = { username?: string; ending?: string; score?: number; time?: string; fear?: number; monstersDefeated?: number };
type MapConnector = { id: string; x1: number; y1: number; x2: number; y2: number; visited: boolean };
type MapConnectorLayout = { width: number; height: number; lines: MapConnector[] };
const MINI_MAP_HEIGHT = 143;
const OVERFLOW_ROOM_COLUMNS = 3;
const OVERFLOW_ROOM_ROW_HEIGHT = 36;
const MAX_MAP_OVERFLOW_ROWS = Math.ceil(Math.max(0, ...ROOMS.map(room => room.exits.length - 4)) / OVERFLOW_ROOM_COLUMNS);
const MAP_FRAME_HEIGHT = `${MINI_MAP_HEIGHT + MAX_MAP_OVERFLOW_ROWS * OVERFLOW_ROOM_ROW_HEIGHT}px`;
const INVENTORY_SNAPSHOT_SLOT_COUNT = 6;
const INVENTORY_SNAPSHOT_CLICK_DELAY_MS = 450;
const INVENTORY_EQUIPMENT_DOUBLE_CLICK_DELAY_MS = 650;
const HIDDEN_ROOM_IDS = new Set(['hidden-passage', 'ritual-chamber', 'keepers-chamber']);
const miniMapTooltip = (targetRoomId: string, currentRoomId: string, discovered: boolean) =>
  targetRoomId === currentRoomId ? 'You are here' : discovered ? undefined : 'Unexplored passage';
const pretty = (id: string) => id.split('-').map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');

function resourceSpotlightCause(previous: GameState, next: GameState, fallback: string, resource: SpotlightResource): string {
  if (next.lastLuck && next.lastLuck !== previous.lastLuck) {
    return next.lastLuck.success ? 'Luck Is on Your Side' : 'Misfortune';
  }
  if (resource === 'stamina' && previous.combat && next.stamina < previous.stamina) {
    return `${getMonster(previous.combat.monsterId)?.name ?? 'The Enemy'} Strike`;
  }
  if (resource === 'fear' && next.fear > previous.fear
    && (next.lastEvent?.type === 'fear' || next.lastEvent?.type === 'death')) {
    const cause = (next.lastEvent.message ?? '')
      .replace(/^THE TERROR BECOMES UNBEARABLE[.:]?\s*/i, '')
      .replace(/\s+\+\d+\s+FEAR.*$/i, '')
      .replace(/\s+−?\d+\s+STAMINA.*$/i, '')
      .split(/[\n.!?]/, 1)[0]
      ?.trim();
    if (cause) return cause.length > 50 ? `${cause.slice(0, 47).trimEnd()}…` : cause;
  }
  const source = fallback || next.lastEvent?.message || 'The Manor Moves';
  const concise = source.split(/[\n.!?]/, 1)[0]?.trim() || 'The Manor Moves';
  return concise.length > 50 ? `${concise.slice(0, 47).trimEnd()}…` : concise;
}

export default function App() {
  return <><Game /><HoverTooltips /></>;
}

function Game() {
  const [screen, setScreen] = useState<'title' | 'play'>('title');
  const [game, setGame] = useState<GameState | null>(null);
  const memorandaUnreadIdsRef = useRef<string[]>([]);
  const [name, setName] = useState(() => localStorage.getItem('blackthorn.username') || '');
  const [nameError, setNameError] = useState('');
  const [leaderboard, setLeaderboard] = useState<Entry[]>([]);
  const [panel, setPanel] = useState<Panel>(null);
  const [inventorySelectionId, setInventorySelectionId] = useState<string | null>(null);
  const [leadNavigation, setLeadNavigation] = useState({ ids: [] as string[], token: 0 });
  const [toast, setToast] = useState('');
  const [lucky, setLucky] = useState(false);
  const [battleRunning, setBattleRunning] = useState(false);
  const autoExchange = useRef<(() => void) | null>(null);
  const [discoveryDialog, setDiscoveryDialog] = useState<DiscoveryModal | null>(null);
  const [guidance, setGuidance] = useState(() => readGuidance(loadGame()));
  const [fearTransition, setFearTransition] = useState<{ fromFear: number; toFear: number; eventId: number } | null>(null);
  const [luckTransition, setLuckTransition] = useState(false);
  const [defeatStage, setDefeatStage] = useState<'fading' | 'waiting' | null>(null);
  const defeatCommit = useRef<(() => void) | null>(null);
  const luckCommit = useRef<(() => void) | null>(null);
  const [damageFeedback, setDamageFeedback] = useState<{
    enemy: number; player: number; id: number; enemyAttackType?: EnemyAttackKind; monsterId?: string;
    enemyPhase?: 'human' | 'demon'; fearAttack?: boolean; blackthornTransformedAttack?: BlackthornTransformedAttack;
    kindredAttackPresentation?: KindredAttackPresentation;
  } | null>(null);
  const [resourceSpotlightQueue, setResourceSpotlightQueue] = useState<ResourceSpotlightBatch[]>([]);
  const resourceSpotlightBatchId = useRef(0);
  const queueResourceSpotlights = useCallback((previous: GameState, next: GameState, fallback = '') => {
    if (next.phase === 'dead' || next.phase === 'ending') return;
    const id = String(++resourceSpotlightBatchId.current);
    const events = collectResourceSpotlights(previous, next, resource => resourceSpotlightCause(previous, next, fallback, resource), id);
    if (events.length) setResourceSpotlightQueue(current => [...current, { id, events }]);
  }, []);
  const finishResourceSpotlights = useCallback((id: string) => {
    setResourceSpotlightQueue(current => current.filter(batch => batch.id !== id));
  }, []);
  const fearCommit = useRef<(() => void) | null>(null);
  const transitionLocked = useRef(false);
  const battleLeadSnapshot = useRef<ReturnType<typeof getCurrentLeads> | undefined>(undefined);
  const consumeBattleLeadSnapshot = useCallback(() => { battleLeadSnapshot.current = undefined; }, []);
  const [victory, setVictory] = useState('');
  const victoryButton = useRef<HTMLButtonElement>(null);
  const [itemImpact, setItemImpact] = useState('');
  const [endingStage, setEndingStage] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [investigation, setInvestigation] = useState<string | null>(null);
  const [mapOverflowPreviewOpen, setMapOverflowPreviewOpen] = useState(false);
  const [mapZoomActive, setMapZoomActive] = useState(false);
  const inventorySnapshotClickTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (inventorySnapshotClickTimer.current) clearTimeout(inventorySnapshotClickTimer.current);
  }, []);
  const [collapsedMapGroups, setCollapsedMapGroups] = useState<Set<string>>(() => new Set());
  const [mapConnectorLayout, setMapConnectorLayout] = useState<MapConnectorLayout | null>(null);
  const miniMapRef = useRef<HTMLDivElement>(null);
  const mapZoomAnchorRef = useRef<HTMLDivElement>(null);
  const mapZoomExitTimer = useRef<number | null>(null);
  const investigationReturn = useRef<HTMLElement | null>(null);
  const investigationSceneReturn = useRef<string | null>(null);
  const submittedRun = useRef<number | null>(null);
  const audioContext = useRef<AudioContext | null>(null);
  const lastSoundEvent = useRef('');
  const room = useMemo(() => game ? getRoom(game.roomId) : undefined, [game?.roomId]);
  const localMapExits = useMemo(
    () => game && room ? getLocalMapExits(game, room) : { visible: [], additional: [] },
    [game, room],
  );
  const mapRooms = localMapExits.visible;
  const additionalMapRooms = localMapExits.additional;
  const mapRegionTheme = room
    ? MAP_DRAWER_REGIONS.find(region => region.roomIds.includes(room.id))?.id
      ?? (room.id === 'moor-gate' ? 'moor-gate' : undefined)
    : undefined;
  const mapDrawer = useMemo(
    () => game ? getProgressiveMapDrawer(game) : { regions: [], unmappedExits: [], unmappedCurrentRoom: false },
    [game],
  );
  const mapRoomsKey = mapRooms.map(entry => entry.id).join('|');
  const collapsedRoomsKey = (game?.collapsedRooms ?? []).join('|');
  const visitedRoomsKey = (game?.visitedRooms ?? []).join('|');
  const monster = game?.combat ? getMonster(game.combat.monsterId) : undefined;
  const clearMapZoomExitTimer = () => {
    if (mapZoomExitTimer.current !== null) window.clearTimeout(mapZoomExitTimer.current);
    mapZoomExitTimer.current = null;
  };
  const scheduleMapZoomExit = () => {
    clearMapZoomExitTimer();
    mapZoomExitTimer.current = window.setTimeout(() => {
      mapZoomExitTimer.current = null;
      const anchor = mapZoomAnchorRef.current;
      if (anchor?.matches(':hover') || anchor?.querySelector(':focus-visible')) return;
      setMapZoomActive(false);
    }, 250);
  };
  const currentChoices: StoryChoice[] = room?.id === 'winding-passages' && game?.windingPuzzleStage !== undefined && !game.windingPassagesSolved
    ? (['left', 'center', 'right'] as const).map(direction => {
      const inscription = getWindingPassageInscription(game.windingPuzzleStage!, direction);
      return {
        id: `winding-passages-archway-${direction}`,
        label: `Go to the ${direction[0].toUpperCase()}${direction.slice(1)} Archway`,
        description: `The inscription above this arch reads ${inscription}.`,
      };
    })
    : (room?.choices || []).filter(choice =>
      !choice.requiresDefeatedMonster || Boolean(game?.defeatedMonsters.includes(choice.requiresDefeatedMonster)));

  useLayoutEffect(() => {
    const map = miniMapRef.current;
    if (!map) return;
    const update = () => {
      const bounds = map.getBoundingClientRect();
      const current = map.querySelector<HTMLElement>('.map-room-main');
      if (!bounds.width || !bounds.height || !current) return;
      const currentBounds = current.getBoundingClientRect();
      const lines = Array.from(map.querySelectorAll<HTMLButtonElement>('.map-node:not(.collapsed)')).map(node => {
        const target = node.getBoundingClientRect();
        return {
          id: node.dataset.roomId ?? '',
          x1: currentBounds.left - bounds.left + currentBounds.width / 2,
          y1: currentBounds.top - bounds.top + currentBounds.height / 2,
          x2: target.left - bounds.left + target.width / 2,
          y2: target.top - bounds.top + target.height / 2,
          visited: node.classList.contains('visited'),
        };
      });
      setMapConnectorLayout({ width: bounds.width, height: bounds.height, lines });
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(map);
    return () => observer.disconnect();
  }, [mapRoomsKey, collapsedRoomsKey, visitedRoomsKey, room?.id]);

  useEffect(() => {
    setLeaderboard(getLeaderboard());
  }, []);

  useEffect(() => saveGuidance(guidance), [guidance]);
  useEffect(() => { memorandaUnreadIdsRef.current = game?.memorandaNewEntryIds ?? []; }, [game?.memorandaNewEntryIds]);
  useEffect(() => {
    setMapOverflowPreviewOpen(false);
  }, [game?.roomId]);
  useEffect(() => () => {
    clearMapZoomExitTimer();
  }, []);
  useEffect(() => {
    if (panel === 'clues' && game?.memorandaUnread) {
      const next = { ...game, memorandaUnread: false };
      setGame(next);
      saveGame(next);
    }
  }, [panel, game?.memorandaUnread]);
  useEffect(() => {
    if (investigation) {
      investigationSceneReturn.current = investigation;
      return;
    }
    const sceneId = investigationSceneReturn.current;
    investigationSceneReturn.current = null;
    const launcher = investigationReturn.current ?? (sceneId
      ? document.querySelector<HTMLElement>(`[data-investigation-id="${CSS.escape(sceneId)}"]`) : null);
    investigationReturn.current = null;
    // Run after React removes inert from the gameplay surface.
    if (launcher?.isConnected) launcher.focus({ preventScroll: true });
  }, [investigation]);
  useEffect(() => {
    const pause = () => { if (document.hidden) setBattleRunning(false); };
    document.addEventListener('visibilitychange', pause);
    return () => document.removeEventListener('visibilitychange', pause);
  }, []);
  useEffect(() => {
    if (!battleRunning || screen !== 'play' || game?.phase !== 'combat' || game.combat?.dialogueQueue?.length || fearTransition || luckTransition || defeatStage || discoveryDialog || panel || document.hidden) return;
    const attackType = attackEffectKind(game.combat?.lastEnemyAttackType, Boolean(game.combat?.enemyFearAttackResolved));
    const sequenceDuration = game.combat
      ? getMonsterAttackSequenceDuration(
        game.combat.monsterId, attackType, game.combat.enemyPhase, game.combat.lastBlackthornTransformedAttack,
        game.combat.lastKindredAttackPresentation,
      )
      : 0;
    const timer = window.setTimeout(() => autoExchange.current?.(), Math.max(1800, sequenceDuration));
    return () => window.clearTimeout(timer);
  }, [battleRunning, game, screen, fearTransition, luckTransition, defeatStage, discoveryDialog, panel]);

  useEffect(() => {
    if (defeatStage !== 'fading') return;
    const timer = window.setTimeout(() => {
      const commit = defeatCommit.current;
      defeatCommit.current = null;
      transitionLocked.current = false;
      setDefeatStage('waiting');
      commit?.();
    }, DEFEAT_TRANSITION_MS);
    return () => window.clearTimeout(timer);
  }, [defeatStage]);

  useEffect(() => {
    if (!damageFeedback) return;
    const attackType = attackEffectKind(damageFeedback.enemyAttackType, Boolean(damageFeedback.fearAttack));
    const fullAttack = attackType === 'special' || attackType === 'critical';
    const sequenceDuration = damageFeedback.monsterId
      ? getMonsterAttackSequenceDuration(
        damageFeedback.monsterId, attackType, damageFeedback.enemyPhase, damageFeedback.blackthornTransformedAttack,
        damageFeedback.kindredAttackPresentation,
      )
      : 0;
    const feedbackDuration = damageFeedback.monsterId === 'butler' && sequenceDuration > 0
      ? sequenceDuration
      : Math.max(fullAttack ? 1800 : 900, sequenceDuration);
    const timer = window.setTimeout(() => setDamageFeedback(null), feedbackDuration);
    return () => window.clearTimeout(timer);
  }, [damageFeedback]);

  useEffect(() => {
    if (victory) victoryButton.current?.focus({ preventScroll: true });
  }, [victory]);

  useEffect(() => {
    if (!game || defeatStage || investigation) return;
    if (game.lastEvent?.message && game.pendingDiscovery?.kind !== 'luck-result') {
      setToast(game.lastEvent.message);
      window.setTimeout(() => setToast(current => current === game.lastEvent?.message ? '' : current), 3000);
    }
    const eventKey = game.lastLuck?.success ? `${game.lastLuck.id}:${game.lastLuck.at}`
      : game.lastEvent?.type === 'luck' ? `${game.lastEvent.message}:${game.luckSuccesses}` : '';
    if (eventKey && lastSoundEvent.current !== eventKey) {
      lastSoundEvent.current = eventKey;
      setLucky(true);
      window.setTimeout(() => setLucky(false), 1400);
      if (soundEnabled) {
        playTone([784, 988, 1175], 0.1, 0.045);
      }
    }
  }, [game, soundEnabled, defeatStage, investigation]);

  useEffect(() => {
    if (game?.phase === 'ending') setEndingStage(0);
  }, [game?.phase, game?.ending]);

  useEffect(() => {
    if (!game || game.fear < 7 || (game.phase !== 'playing' && game.phase !== 'combat') || !soundEnabled) return;
    const pulse = () => playTone([54, 42], 0.13, 0.07, 0.12, true);
    pulse();
    const timer = window.setInterval(pulse, game.fear >= 9 ? 760 : 1120);
    return () => window.clearInterval(timer);
  }, [game?.fear, game?.phase, soundEnabled]);

  useEffect(() => {
    if (!game || (game.phase !== 'dead' && game.phase !== 'ending') || submittedRun.current === game.startedAt) return;
    submittedRun.current = game.startedAt;
    setLeaderboard(submitScore(game, game.phase === 'ending' ? game.ending : 'bad'));
  }, [game]);

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(current => current === message ? '' : current), 2800);
  };
  const getAudioContext = () => {
    try {
      if (!audioContext.current) audioContext.current = new window.AudioContext();
      if (audioContext.current.state === 'suspended') void audioContext.current.resume();
      return audioContext.current;
    } catch {
      return null;
    }
  };
  const playTone = (frequencies: number[], duration: number, volume: number, gap = 0.08, low = false) => {
    const context = getAudioContext();
    if (!context) return;
    const start = context.currentTime;
    frequencies.forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const at = start + index * gap;
      oscillator.type = low ? 'sine' : 'triangle';
      oscillator.frequency.setValueAtTime(frequency, at);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(volume, at + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(at);
      oscillator.stop(at + duration + 0.02);
    });
  };
  const openInvestigation = (sceneId: string, launcher?: HTMLElement, sourceGame: GameState | null = game) => {
    if (!sourceGame || transitionLocked.current || investigation || discoveryDialog || sourceGame.phase !== 'playing') return;
    const completed = reconcileLeads(markInvestigationCompleteIfReady(sourceGame, sceneId), sourceGame);
    if (completed !== sourceGame) {
      queueResourceSpotlights(sourceGame, completed, 'The Investigation');
      setGame(completed);
      saveGame(completed);
    }
    // Pointer activation need not focus a button, especially on mobile.
    investigationReturn.current = launcher ?? document.activeElement as HTMLElement | null;
    setBattleRunning(false);
    setPanel(null);
    setToast('');
    setInvestigation(sceneId);
  };
  const investigateHotspot = (hotspot: InvestigationHotspot) => {
    if (!game || !investigation) return true;
    const result = investigate(game, investigation, hotspot.id);
    const next = result === game ? game : reconcileLeads(ensureEquipmentDefaults(result), game);
    if (next === game) return true;
    queueResourceSpotlights(game, next, hotspot.tooltip);
    setGame(next);
    setDiscoveryDialog(next.pendingDiscovery ?? null);
    return saveGame(next);
  };
  const closeInvestigation = () => {
    setInvestigation(null);
  };
  const persist = (next: GameState, spotlightCause?: string, previousOverride?: GameState, showSpotlights = true) => {
    const previous = previousOverride ?? game ?? undefined;
    const reconciled = reconcileLeads(ensureEquipmentDefaults(next), game ?? undefined);
    if (showSpotlights && previous) queueResourceSpotlights(previous, reconciled, spotlightCause ?? '');
    setGame(reconciled);
    const ok = saveGame(reconciled);
    if (!ok) notify('This browser could not keep a save file.');
  };
  const closePanel = () => {
    if (panel === 'inventory' && game?.pocketsNewItemIds?.length) {
      persist({ ...game, pocketsNewItemIds: [] });
    }
    if (panel === 'clues' && memorandaUnreadIdsRef.current.length) {
      markMemorandaEntriesRead(memorandaUnreadIdsRef.current);
    }
    setPanel(null);
  };
  const markMemorandaEntriesRead = (ids: string[]) => {
    if (!game) return;
    const read = new Set(ids);
    const unreadIds = memorandaUnreadIdsRef.current.filter(entryId => !read.has(entryId));
    if (unreadIds.length === memorandaUnreadIdsRef.current.length) return;
    memorandaUnreadIdsRef.current = unreadIds;
    persist({ ...game, memorandaNewEntryIds: unreadIds });
  };
  const equipInventoryItem = (slot: 'weapon' | 'armor', itemId: string | null) => {
    if (!game) return;
    const itemName = itemId
      ? `${getItem(itemId)?.name ?? pretty(itemId)} equipped`
      : `${slot === 'weapon' ? 'Weapon' : 'Armor'} unequipped`;
    persist(setEquippedItem(game, slot, itemId), itemName);
  };
  const performInventoryAction = (itemId: string) => {
    if (isPotionItemId(itemId)) {
      drinkPotion(itemId);
      return true;
    }
    if (isWeaponItem(itemId)) {
      equipInventoryItem('weapon', game?.equippedWeapon === itemId ? null : itemId);
      return true;
    }
    if (isArmorItem(itemId)) {
      equipInventoryItem('armor', game?.equippedArmor === itemId ? null : itemId);
      return true;
    }
    return false;
  };
  const scheduleInventorySnapshotOpen = (itemId?: string, delay = INVENTORY_SNAPSHOT_CLICK_DELAY_MS) => {
    if (itemId) setInventorySelectionId(itemId);
    if (inventorySnapshotClickTimer.current) clearTimeout(inventorySnapshotClickTimer.current);
    inventorySnapshotClickTimer.current = setTimeout(() => {
      inventorySnapshotClickTimer.current = null;
      openPanel('inventory');
    }, delay);
  };
  const performInventorySnapshotAction = (itemId: string) => {
    if (inventorySnapshotClickTimer.current) clearTimeout(inventorySnapshotClickTimer.current);
    inventorySnapshotClickTimer.current = null;
    setInventorySelectionId(itemId);
    if (!performInventoryAction(itemId)) openPanel('inventory');
  };
  const markGuidance = (patch: Partial<GuidanceState>) => {
    setGuidance(current => ({ ...current, ...patch }));
  };
  const openPanel = (next: Panel, linkedEntryIds: string[] = []) => {
    if (inventorySnapshotClickTimer.current) clearTimeout(inventorySnapshotClickTimer.current);
    inventorySnapshotClickTimer.current = null;
    if (transitionLocked.current || (next === 'map' && game?.roomId === 'mysterious-room')) return;
    if (next === 'map') markGuidance({ mapOpened: true });
    if (panel === 'inventory' && next !== 'inventory' && game?.pocketsNewItemIds?.length) {
      persist({ ...game, pocketsNewItemIds: [] });
    }
    if (panel === 'clues' && next !== 'clues' && memorandaUnreadIdsRef.current.length) {
      markMemorandaEntriesRead(memorandaUnreadIdsRef.current);
    }
    setPanel(next);
    setLeadNavigation(current => ({ ids: next === 'clues' ? linkedEntryIds : [], token: current.token + 1 }));
    setBattleRunning(false);
  };
  const acknowledgeLeads = (ids: string[]) => {
    setGame(current => {
      if (!current) return current;
      const next = reconcileLeads(current);
      next.leadProgress = { ...next.leadProgress!, revealedIds: [...new Set([...next.leadProgress!.revealedIds, ...ids])] };
      saveGame(next);
      return next;
    });
  };
  const toggleMapGroup = (id: string) => setCollapsedMapGroups(current => {
    const next = new Set(current);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });
  const showItemUse = (id: string) => {
    setItemImpact(id);
    window.setTimeout(() => setItemImpact(''), 850);
  };
  // Compare actual stats rather than lastEvent: combat and passive Luck can
  // overwrite the fear event. Save immediately, but reveal the result only
  // after the candle sequence, including fatal fear and combat outcomes.
  const applyResult = (
    previous: GameState, next: GameState, dialog?: DiscoveryModal,
    after?: () => void, action: { choiceId?: string; combatAction?: CombatAction; spotlightCause?: string } = {},
  ) => {
    if (transitionLocked.current) return;
    setGuidance(current => advanceGuidance(current, previous, next, action));
    const result = stageDiscoveries(previous, next, dialog ?? next.pendingDiscovery);
    const commit = () => {
      persist(result, action.spotlightCause ?? '', previous);
      setDiscoveryDialog(result.pendingDiscovery ?? null);
      after?.();
    };
    if (next.fear > previous.fear) {
      transitionLocked.current = true;
      if (!saveGame(result)) notify('This browser could not keep a save file.');
      setToast('');
      setLucky(false);
      setPanel(null);
      setDiscoveryDialog(null);
      fearCommit.current = commit;
      setFearTransition({ fromFear: previous.fear, toFear: next.fear, eventId: Date.now() });
      if (soundEnabled) playTone([54, 42], 0.13, 0.06, 0.12, true);
    } else commit();
  };
  const finishFear = () => {
    const commit = fearCommit.current;
    fearCommit.current = null;
    transitionLocked.current = false;
    setFearTransition(null);
    commit?.();
  };
  const closeDiscovery = () => {
    if (!game || !discoveryDialog || transitionLocked.current) return;
    if (discoveryDialog.kind === 'encounter') {
      setBattleRunning(false);
      applyResult(game, beginPendingEncounter(game));
      return;
    }
    if (discoveryDialog.kind === 'luck' && game.pendingLuck) { useLuck(); return; }
    if (discoveryDialog.kind === 'item') markGuidance({ itemTaken: true });
    if (discoveryDialog.kind === 'fragment'
      && cluePresentationKind(discoveryDialog.clueId ?? '') === 'fragment') markGuidance({ fragmentAdded: true });
    let next = acceptDiscovery(game);
    if (discoveryDialog.kind === 'fragment' && discoveryDialog.clueId === 'keepers-records'
      && next.pendingDiscovery?.kind === 'item' && next.pendingDiscovery.itemId === 'unknown-key') {
      next = raiseFear(next, 1, getChoiceFearText('keepers-chamber-hooded-figure'));
      if (next.phase === 'dead') next = { ...next, pendingDiscovery: undefined };
      const result = next;
      if (result.fear <= game.fear) {
        persist(result);
        setDiscoveryDialog(result.pendingDiscovery ?? null);
        return;
      }
      transitionLocked.current = true;
      if (!saveGame(result)) notify('This browser could not keep a save file.');
      setToast('');
      setLucky(false);
      setPanel(null);
      setDiscoveryDialog(null);
      fearCommit.current = () => {
        persist(result, 'The Hooded Figure', game);
        setDiscoveryDialog(result.pendingDiscovery ?? null);
      };
      setFearTransition({ fromFear: game.fear, toFear: result.fear, eventId: Date.now() });
      if (soundEnabled) playTone([54, 42], 0.13, 0.06, 0.12, true);
      return;
    }
    if (investigation) next = markInvestigationCompleteIfReady(next, investigation);
    if (game.mysteriousVisionStage === 'door-confirmation') {
      next = { ...next, mysteriousVisionStage: 'burning-sensation' };
    }
    persist(next);
    setDiscoveryDialog(next.pendingDiscovery ?? null);
    if (investigation && next.lastEvent?.message) notify(next.lastEvent.message);
  };
  const discoveryGuided = discoveryDialog?.kind === 'item' ? !guidance.itemTaken
    : discoveryDialog?.kind === 'fragment' && cluePresentationKind(discoveryDialog.clueId ?? '') === 'fragment'
      ? !guidance.fragmentAdded : false;
  const itemUseVisual = itemImpact ? <div className="item-use-label" role="status">{getDisplayItem(game!, itemImpact)?.name ?? 'Item'} used</div> : null;
  const begin = (resume = false) => {
    setBattleRunning(false);
    setResourceSpotlightQueue([]);
    battleLeadSnapshot.current = undefined;
    const saved = resume ? loadGame() : null;
    if (!saved && !name.trim()) {
      setNameError('Enter a name before crossing the threshold.');
      return;
    }
    setNameError('');
    const next = saved || createGame(name.trim() || 'Unknown Guest');
    if (!saved && guidance.combat === 'active') markGuidance({ combat: 'done' });
    setGame(next);
    if (!saved) saveGame(next);
    setName(next.username);
    localStorage.setItem('blackthorn.username', next.username);
    setScreen('play');
    setPanel(null);
    setDiscoveryDialog(next.pendingDiscovery ?? null);
    setInvestigation(next.pendingDiscovery?.investigationId ?? null);
    setEndingStage(0);
    notify(resume && saved ? 'Your last visit returns to you.' : 'The manor has been waiting.');
  };
  const restart = () => {
    if (transitionLocked.current) return;
    if (!window.confirm('Leave this history and begin again? Your saved page will be replaced.')) return;
    setBattleRunning(false);
    setResourceSpotlightQueue([]);
    battleLeadSnapshot.current = undefined;
    const next = restartGame(game?.username || name || 'Unknown Guest');
    if (guidance.combat === 'active') markGuidance({ combat: 'done' });
    persist(next, undefined, game ?? undefined, false);
    setPanel(null);
    setDiscoveryDialog(null);
    setEndingStage(0);
    setScreen('play');
  };
  const save = () => {
    if (!game || transitionLocked.current) return;
    setBattleRunning(false);
    notify(saveGame(game) ? 'Progress sealed in the ledger.' : 'The ledger would not hold your story.');
  };
  const load = () => {
    if (transitionLocked.current) return;
    setBattleRunning(false);
    const saved = loadGame();
    if (!saved) { notify('No saved story is waiting.'); return; }
    battleLeadSnapshot.current = undefined;
    setResourceSpotlightQueue([]);
    setGame(saved);
    setName(saved.username);
    setScreen('play');
    setDiscoveryDialog(saved.pendingDiscovery ?? null);
    setInvestigation(saved.pendingDiscovery?.investigationId ?? null);
    setEndingStage(0);
    notify('The last page returns.');
  };
  const moveTo = (roomId: string) => {
    if (!game || transitionLocked.current) return;
    const leavingKeeperChamber = game.roomId === 'keepers-chamber' && roomId === 'stone-halls'
      && game.inventory.includes('unknown-key') && !(game.collapsedRooms ?? []).includes('keepers-chamber');
    const lightsTunnelWithMatchbox = roomId === 'secret-tunnel'
      && !game.visitedRooms.includes('secret-tunnel')
      && !game.inventory.includes('lantern')
      && game.inventory.includes('matchbox')
      && (game.itemCharges.matchbox ?? 7) > 0;
    const next = enterRoom(game, roomId);
    const rewardDialog = newReward(game, next, next.lastEvent?.message || '');
    const collapseDialog: DiscoveryModal | undefined = leavingKeeperChamber ? {
      kind: 'discovery',
      title: 'THE CHAMBER COLLAPSES',
      story: `As you step back into the Stone Halls, a deep rumble echoes behind you.

Stone groans under impossible strain.

By the time you turn around, dust and debris pour from the chamber entrance.

Moments later, the passage collapses entirely, burying the Keeper's Chamber beneath tons of fallen stone.

Whatever secrets remain within are lost forever.`,
      following: rewardDialog ? [rewardDialog] : undefined,
    } : undefined;
    applyResult(game, next, collapseDialog ?? rewardDialog, () => {
      if (lightsTunnelWithMatchbox && next.roomId === 'secret-tunnel') showItemUse('matchbox');
    }, { spotlightCause: getRoom(roomId)?.title ?? 'The Passage' });
    setPanel(null);
  };
  const makeChoice = (choice: StoryChoice, launcher?: HTMLElement) => {
    if (!game || transitionLocked.current) return;
    if (choice.id.startsWith('winding-passages-archway-')) {
      const direction = choice.id.replace('winding-passages-archway-', '') as WindingPassageDirection;
      const next = chooseWindingPassage(game, direction);
      if (next !== game) applyResult(game, next, next.pendingDiscovery);
      return;
    }
    if (choice.id === 'winding-passages-approach-archways'
      && game.windingPassagesSolved && !game.defeatedMonsters.includes('keeper')) {
      applyResult(game, interact(game, choice.id));
      return;
    }
    if (choice.id === 'winding-passages-approach-archways'
      && game.discoveries.includes(choice.id) && !game.windingPassagesSolved) {
      const next = startWindingPuzzle(game);
      if (next !== game) persist(next);
      return;
    }
    const scene = investigationsForRoom(game.roomId).find(entry => entry.replaceChoiceId === choice.id);
    setGuidance(current => advanceGuidance(current, game, game, { choiceId: choice.id }));
    const sceneAlreadyUnlocked = scene && game.roomEventFlags?.includes(investigationUnlockFlag(scene.id));
    if (choice.requires && !game.discoveries.includes(choice.id) && !sceneAlreadyUnlocked
      && !hasUsableItem(game.inventory, game.itemCharges, choice.requires)) {
      setGame(current => current ? { ...current, knownLockedChoices: [...new Set([...(current.knownLockedChoices ?? []), choice.id])] } : current);
      setDiscoveryDialog({
        kind: 'locked',
        title: `THE ${pretty(choice.requires).toUpperCase()} IS NEEDED`,
        story: choice.requires === 'matchbox' && game.inventory.includes('matchbox')
          ? 'The matchbox is empty. Not even a spark remains.'
          : ITEM_LOCK_MESSAGES[choice.requires] || 'Something is missing. The house waits for you to discover what.',
      });
      return;
    }
    if (scene) {
      const entered = interact(game, choice.id);
      const committed = reconcileLeads(ensureEquipmentDefaults(entered), game);
      if (committed !== game) {
        queueResourceSpotlights(game, committed, choice.label);
        setGame(committed);
        saveGame(committed);
      }
      openInvestigation(scene.id, launcher, committed);
      return;
    }
    const encounterMonster = getChoiceEncounterMonster(choice.id);
    if (game.discoveries.includes(choice.id) && choice.id !== 'kitchen-cupboard'
      && !(encounterMonster && !game.defeatedMonsters.includes(encounterMonster))) {
      const reward = getChoiceReward(choice.id);
      const keeperFragment = choice.id === 'keepers-chamber-hooded-figure'
        ? getAuthoredFamilyFragmentMemoranda('keepers-records')
        : undefined;
      setDiscoveryDialog({
        kind: 'review',
        title: keeperFragment ? 'What Remains' : choice.label,
        story: keeperFragment?.text ?? getChoiceDiscoveryText(choice.id) ?? choice.description,
        ...(keeperFragment ? { memoryCategory: 'family-fragment' as const } : {}),
        itemId: keeperFragment ? undefined : reward.itemId,
        usedItemId: choice.requires,
      });
      return;
    }
    const next = interact(game, choice.id);
    let dialog: DiscoveryModal | undefined;
    if (next.pendingLuck && choice.discoveryBeforeLuck) {
      dialog = {
        kind: 'discovery',
        title: getChoiceDiscoveryTitle(choice.id) || choice.label,
        story: getChoiceDiscoveryText(choice.id) || choice.description,
        discoveryId: choice.id,
        completesChoiceId: choice.id,
        following: [{ kind: 'luck', title: next.pendingLuck.title, story: next.pendingLuck.story }],
      };
    } else if (next.pendingLuck) {
      dialog = newReward(game, next, next.pendingLuck.story, choice.id);
    } else if (choice.id === 'kitchen-cupboard') {
      dialog = { kind: 'discovery', title: choice.label, story: next.lastEvent?.message || choice.description };
    } else if (next.phase !== 'dead' && next.discoveries.includes(choice.id)) {
      const story = choice.id === 'keepers-chamber-hooded-figure'
        ? getChoiceDiscoveryText(choice.id) || choice.description
        : getChoiceDiscoveryText(choice.id) || next.lastEvent?.message || choice.description;
      dialog = { ...(newReward(game, next, story, choice.id) ?? {
        kind: 'discovery', title: getChoiceDiscoveryTitle(choice.id) || choice.label, story,
        discoveryId: choice.id, completesChoiceId: choice.id,
      }), usedItemId: choice.requires };
    }
    applyResult(game, next, dialog, () => {
      if (choice.requires && next.discoveries.includes(choice.id)) showItemUse(choice.requires);
    }, { choiceId: choice.id, spotlightCause: choice.label });
  };
  const useLuck = () => {
    if (!game || transitionLocked.current) return;
    if (!game.pendingLuck) {
      const offered = queueLuckEncounter(game);
      if (!offered.pendingLuck) { notify('Nothing here tempts fate again.'); return; }
      applyResult(game, offered, { kind: 'luck', title: offered.pendingLuck.title, story: offered.pendingLuck.story });
      return;
    }
    const next = testLuck(game);
    if (next.lastLuck === game.lastLuck) { notify(next.lastEvent?.message ?? 'Fate is silent.'); return; }
    const queuedAfterLuck = game.pendingDiscovery?.kind === 'luck'
      ? game.pendingDiscovery.following ?? []
      : [];
    // testLuck clears pendingLuck, but the active Luck card remains in
    // pendingDiscovery until its result is staged. Exclude that stale card
    // while deriving any new item/clue rewards from the Luck outcome.
    const reward = newReward(game, { ...next, pendingDiscovery: undefined }, '');
    const dialog = luckResult(game, next, reward, queuedAfterLuck);
    if (dialog.following) dialog.following = dialog.following.map(entry => ({
      ...entry,
      story: entry.clueId === 'hidden-heir-page' ? HIDDEN_HEIR_PAGE_POPUP_TEXT
        : entry.clueId === 'an-older-architecture'
          ? 'The architecture of the Ancient Entrance differs noticeably from that of the Blackthorn Wing.'
          : dialog.story,
    }));
    setBattleRunning(false);
    setToast('');
    setLucky(false);
    setPanel(null);
    transitionLocked.current = true;
    luckCommit.current = () => applyResult(game, next, dialog);
    setLuckTransition(true);
  };
  const finishLuck = () => {
    const commit = luckCommit.current;
    luckCommit.current = null;
    setLuckTransition(false);
    setDiscoveryDialog(null);
    transitionLocked.current = false;
    commit?.();
  };
  const newReward = (previous: GameState, next: GameState, story: string, choiceId?: string): DiscoveryModal | undefined => {
    if (next.phase === 'dead' || next.phase === 'ending') return undefined;
    if (next.pendingDiscovery) return next.pendingDiscovery;
    const itemRewards: DiscoveryModal[] = [
      ...next.inventory.filter(id => !previous.inventory.includes(id) && !isConsumableItem(id)).map(itemId => ({
        kind: 'item' as const, title: 'ITEM FOUND', story, itemId,
      })),
      ...(CONSUMABLE_ITEM_IDS as readonly string[]).flatMap(itemId => {
        const fallbackQuantity = itemId === 'matchbox' ? 7 : 1;
        const previousQuantity = previous.inventory.includes(itemId) ? previous.itemCharges[itemId] ?? fallbackQuantity : 0;
        const nextQuantity = next.inventory.includes(itemId) ? next.itemCharges[itemId] ?? fallbackQuantity : 0;
        const itemQuantity = nextQuantity - previousQuantity;
        return itemQuantity > 0 ? [{
          kind: 'item' as const,
          title: 'ITEM FOUND',
          story,
          itemId,
          itemQuantity,
          ...(previous.inventory.includes(itemId) ? { rewardScore: 0 } : {}),
        }] : [];
      }),
    ];
    const clueRewards: DiscoveryModal[] = next.clues.filter(id => !previous.clues.includes(id)).map(clueId => {
         const note = AUTHORED_INVESTIGATION_NOTES_BY_CLUE[clueId];
         const fragment = getAuthoredFamilyFragmentMemoranda(clueId);
         const countingChildDiscovery = choiceId === 'corridor-door' && clueId === 'counting-child';
         const kind = countingChildDiscovery ? 'discovery' : cluePresentationKind(clueId);
         const journalEntry = note?.entry ?? (fragment ? {
           title: fragment.title, text: fragment.text, category: 'Family Fragments' as const, clueId,
         } : undefined);
         return {
           kind,
           title: clueId === 'keepers-records' ? 'What Remains'
             : countingChildDiscovery ? fragment?.title ?? pretty(clueId)
               : kind === 'fragment' ? 'FAMILY FRAGMENT DISCOVERED' : note?.entry.title ?? pretty(clueId),
           story, clueId,
           ...(journalEntry ? {
             journalKey: note?.journalKey ?? `clue:${clueId}`,
             journalEntry,
           } : {}),
         };
       });
    const rewards: DiscoveryModal[] = [
      ...(choiceId === 'keepers-chamber-hooded-figure' ? [...clueRewards, ...itemRewards] : [...itemRewards, ...clueRewards]),
      ...(next.pendingLuck ? [{ kind: 'luck' as const, title: next.pendingLuck.title, story: next.pendingLuck.story }] : []),
    ];
    const [first, ...following] = rewards;
    return first ? { ...first, following: following.length ? following : undefined } : undefined;
  };
  const takeCombatAction = (action: CombatAction, itemId?: string) => {
    if (!game || transitionLocked.current) return;
    if (action !== 'attack') setBattleRunning(false);
    const next = combatTurn(game, action, itemId);
    if (next.phase !== 'combat' || next.combat?.pauseReason || next.fear > game.fear) setBattleRunning(false);
    const dialog = newReward(game, next, next.lastEvent?.message || '');
    const reveal = () => applyResult(game, next, dialog, () => {
      setDefeatStage(null);
      const enemy = game.combat ? Math.max(0, game.combat.enemyStamina -
        (next.combat?.enemyPhase !== game.combat.enemyPhase ? 0 : next.combat?.enemyStamina ?? 0)) : 0;
      const player = Math.max(0, game.stamina - next.stamina);
      const enemyAttackType = next.combat?.lastEnemyAttackType;
      if (enemy || player || enemyAttackType) setDamageFeedback({
        enemy, player, id: Date.now(),
        ...(enemyAttackType && next.combat ? {
          enemyAttackType,
          monsterId: next.combat.monsterId,
          enemyPhase: game.combat?.enemyPhase ?? next.combat.enemyPhase,
          ...(next.combat.lastBlackthornTransformedAttack
            ? { blackthornTransformedAttack: next.combat.lastBlackthornTransformedAttack }
            : {}),
          ...(next.combat.lastKindredAttackPresentation
            ? { kindredAttackPresentation: next.combat.lastKindredAttackPresentation }
            : {}),
        } : {}),
        ...(next.combat?.enemyFearAttackResolved ? { fearAttack: true } : {}),
      });
      else setDamageFeedback(null);
      if (action === 'item' && itemId) {
        showItemUse(itemId);
      }
      const defeated = isFinalEnemyDefeat(game, next) ? game.combat?.monsterId : undefined;
      if (defeated && next.phase === 'playing') setVictory(
        `${defeatNarrative(defeated, next.lastCombatDialogue)}${defeated === 'lord-blackthorn' ? '' : '\n\n+100 HOUSE SCORE'}`,
      );
      if (next.phase === 'ending') setEndingStage(0);
    }, {
      combatAction: action,
      spotlightCause: action === 'item' && itemId
        ? `${getDisplayItem(game, itemId)?.name ?? pretty(itemId)} used`
        : 'Combat Exchange',
    });
    if (isFinalEnemyDefeat(game, next)) {
      setBattleRunning(false);
      setToast('');
      setLucky(false);
      setPanel(null);
      setDiscoveryDialog(null);
      setDamageFeedback(null);
      // Persist the actual victory and reward queue before the transient portrait
      // snapshot, so closing the browser cannot lose or duplicate the final blow.
      if (!saveGame(stageDiscoveries(game, next, dialog))) notify('This browser could not keep a save file.');
      transitionLocked.current = true;
      defeatCommit.current = reveal;
      setGame(defeatSnapshot(game, next));
      setDefeatStage('fading');
    } else reveal();
  };
  autoExchange.current = () => takeCombatAction('attack');
  const startBattle = () => {
    if (transitionLocked.current || discoveryDialog) return;
    setBattleRunning(true);
    takeCombatAction('attack');
  };
  const continueDialogue = () => {
    if (!game || transitionLocked.current) return;
    const next = continueCombatDialogue(game);
    persist(next);
    if (!next.combat?.dialogueQueue?.length) setBattleRunning(true);
  };
  const drinkPotion = (id: string) => {
    if (!game || transitionLocked.current) return;
    setBattleRunning(false);
    const next = usePotion(game, id);
    applyResult(game, next, next.phase === 'dead' ? undefined : {
      kind: 'examine', title: 'THE VIAL REVEALS ITSELF', itemId: id, story: next.lastEvent?.message ?? '',
    }, () => showItemUse(id), { spotlightCause: `${getDisplayItem(game, id)?.name ?? pretty(id)} used` });
  };
  const advanceVision = () => {
    if (!game) return;
    const next = advanceMysteriousVision(game);
    if (next === game) return;
    persist(next, 'The Vision Ends');
    setPanel(null);
    setDiscoveryDialog(next.pendingDiscovery ?? null);
  };

  if (screen === 'title') {
    return (
      <main className="title-screen">
        <div className="title-grain" />
        <header className="title-brand"><span className="brand-mark">B</span><span>BLACKTHORN <i>MANOR</i></span><span className="brand-rule" /></header>
        <div className="title-content">
          <section className="title-copy">
            <div className="eyebrow"><span className="red-dot" /> A story of secrets, legacy, and loss</div>
            <h1>The<br />manor<br /><em>remembers</em></h1>
            <p className="title-deck">A forgotten inheritance draws you back to Blackthorn Manor.<br /><br />What remains of the family waits to be found.</p>
            <label className="name-label" htmlFor="heir-name">ENTER THE NAME OF THE HEIR</label>
            <div className="name-entry">
             <input id="heir-name" value={name} onChange={event => { setName(event.target.value); setNameError(''); }} onKeyDown={event => event.key === 'Enter' && begin()} placeholder="Your name…" maxLength={24} aria-invalid={Boolean(nameError)} aria-describedby={nameError ? 'name-error' : undefined} />
              <button className="enter-button" onClick={() => begin()} aria-label="Enter the manor"><ArrowRight size={19} /></button>
            </div>
           {nameError && <p id="name-error" className="name-error" role="alert">{nameError}</p>}
            <div className="start-links">
              {loadGame() && <button className="text-action" onClick={() => begin(true)}><BookOpen size={15} /> Continue last visit</button>}
              <button className="text-action" onClick={() => document.getElementById('survivors')?.scrollIntoView({ behavior: 'smooth' })}>Hall of Survivors <ArrowRight size={13} /></button>
            </div>
            <p className="title-meta"><span>ONE HOUSE</span><b>·</b><span>ENDLESS HISTORIES</span></p>
          </section>
          <div className="manor-portrait" aria-label="A dark manor beneath a storm">
            <img className="title-manor-image" src={artForHome()} alt="Blackthorn Manor beyond the open estate gates" />
            <div className="moon-disc" /><div className="portrait-fog fog-one" /><div className="portrait-fog fog-two" />
            <div className="mansion"><div className="roof roof-main" /><div className="roof roof-left" /><div className="roof roof-tower" /><div className="tower"><i /><i /><i /></div><div className="mansion-body"><span className="window win-a" /><span className="window win-b" /><span className="window win-c" /><span className="window win-d" /><span className="door" /></div><div className="wing wing-left"><span className="window" /><span className="window" /></div><div className="wing wing-right"><span className="window" /><span className="window" /></div></div>
            <div className="foreground-branch" /><div className="portrait-caption"><span>01 / THE BLACKTHORN ESTATE</span><span>EST. 1847 — STILL OCCUPIED</span></div><div className="art-frame" />
          </div>
        </div>
        <section className="survivors-section" id="survivors">
          <div><div className="eyebrow">THE NAMES THE HOUSE KEPT</div><h2>Hall of Survivors</h2><p>Some left. Some were let go.</p></div>
          <div className="survivor-list">{leaderboard.length ? leaderboard.slice(0, 10).map((entry, index) => <div className="survivor-row" key={`${entry.username}-${index}`}><span className="survivor-rank">{String(index + 1).padStart(2, '0')}</span><span>{entry.username || 'Unknown heir'}</span><span className="survivor-ending">{entry.ending || 'A night endured'} · {Number(entry.score || 0).toLocaleString()}</span></div>) : <div className="survivor-empty">No names yet. The first story is yours to leave behind.</div>}</div>
        </section>
        <footer className="title-footer"><span>BLACKTHORN MANOR</span><span>THE WHISPERS ARE NOT ALWAYS YOURS.</span><span>AN ENDLESS GAMEBOOK</span></footer>
      </main>
    );
  }

  if (!game || !room) return <main className="empty-recovery"><p>The story has slipped out of reach.</p><button className="primary-button" onClick={() => setScreen('title')}>Return to the threshold</button></main>;
  if (game.originalManorCompletionStage) {
    return <OriginalManorCompletion
      stage={game.originalManorCompletionStage}
      stats={{
        playerName: game.username,
        score: game.score,
        areasExplored: new Set(game.visitedRooms).size,
        fragmentsRecovered: game.clues.filter(isFamilyFragmentClue).length,
        fearRemaining: game.fear,
        monstersDefeated: new Set(game.defeatedMonsters).size,
      }}
      leaderboard={leaderboard}
      onAdvance={() => persist(advanceOriginalManorCompletion(game))}
      onReturn={() => persist(advanceOriginalManorCompletion(game))}
    />;
  }
  if (game.mysteriousVisionStage && game.mysteriousVisionStage !== 'door-confirmation') {
    return <SpecialEventOverlay stage={game.mysteriousVisionStage} onContinue={advanceVision} />;
  }
  if (game.phase === 'ending') {
    const ending = game.ending || 'good';
    const trueEnding = ending === 'true';
    const endingArt = artForEnding(ending);
    const survivors = leaderboard.slice(0, 10);
    return (
      <main className="ending-screen ending-sequence">
        {itemUseVisual}
        <div className="ending-progress"><span className={endingStage >= 0 ? 'current' : ''}>THE STORY</span><i /><span className={endingStage >= 1 ? 'current' : ''}>THE WHISPER</span><i /><span className={endingStage >= 2 ? 'current' : ''}>THE REVEAL</span><i /><span className={endingStage >= 3 ? 'current' : ''}>THE ACCOUNT</span><i /><span className={endingStage >= 4 ? 'current' : ''}>SURVIVORS</span></div>
        {endingStage === 0 && <>
          <div className="ending-seal"><Moon /></div><p className="eyebrow">ENDING NARRATIVE</p>
          <h1>{trueEnding ? 'The final page turns.' : 'The storm has passed.'}</h1>
          <p className="ending-copy">{trueEnding ? 'The journal ink fades. The family portraits lower their eyes, and the manor waits for you to speak.' : 'The Blackthorn blade finds its mark. You escape before dawn as the clouds part over the hill.'}</p>
          {game.lastCombatDialogue && <p className="ending-copy defeat-narrative">{defeatNarrative('lord-blackthorn', game.lastCombatDialogue)}</p>}
          <button className="primary-button" onClick={() => setEndingStage(1)}>Continue <ArrowRight size={17} /></button>
        </>}
        {endingStage === 1 && <>
          <div className="ending-seal whisper-seal"><Volume2 /></div><p className="eyebrow">THE HOUSE SPEAKS</p>
          <h1 className="final-whisper">“{trueEnding ? 'Welcome home.' : 'The storm remembers.'}”</h1>
          <p className="ending-copy">{trueEnding ? 'For the first and only time, the House speaks clearly. The manor finally sleeps.' : 'The rain falls beyond the gate. The House keeps its silence.'}</p>
          <button className="primary-button" onClick={() => setEndingStage(2)}>See what remains <ArrowRight size={17} /></button>
        </>}
        {endingStage === 2 && <>
          {endingArt && <img className="ending-art" src={endingArt} alt="The Blackthorn Manor curse broken at dawn" />}
          <div className="ending-seal"><Moon /></div><p className="eyebrow">{trueEnding ? 'THE TRUE ENDING' : 'A BLACKTHORN STORY'}</p>
          <h1>{trueEnding ? 'The House remembers its heir.' : 'You escaped before dawn.'}</h1>
          <p className="ending-copy">{trueEnding ? 'You are the heir to Blackthorn Manor. The curse is broken, and the House has finally let you go.' : 'The Blackthorn blade has ended the curse for tonight. The manor remains behind you.'}</p>
          <button className="primary-button" onClick={() => setEndingStage(3)}>Open the Manor’s Account <ArrowRight size={17} /></button>
        </>}
        {endingStage === 3 && <>
          <SurvivalRecord game={game} />
          <button className="primary-button" onClick={() => setEndingStage(4)}>Read the Hall of Survivors <ArrowRight size={17} /></button>
        </>}
        {endingStage === 4 && <>
          <p className="eyebrow">THE NAMES THE HOUSE KEPT</p><h1>Hall of Survivors</h1>
          <div className="ending-leaderboard">{survivors.length ? survivors.map((entry, index) => <div className="survivor-row" key={`${entry.username}-${entry.time}-${index}`}><span className="survivor-rank">{String(index + 1).padStart(2, '0')}</span><span>{entry.username}</span><span className="survivor-ending">{entry.ending} · {Number(entry.score || 0).toLocaleString()}</span></div>) : <p className="panel-empty">No names yet. The first story is yours to leave behind.</p>}</div>
          <button className="primary-button" onClick={() => { const next = restartGame(game.username); setResourceSpotlightQueue([]); setGame(next); saveGame(next); setEndingStage(0); setScreen('play'); }}>Begin another history <ArrowRight size={17} /></button>
          <button className="text-action centered" onClick={() => { setScreen('title'); setLeaderboard(getLeaderboard()); }}>Return to the threshold</button>
        </>}
        {endingStage !== 3 && <SurvivalRecord game={game} compact />}
      </main>
    );
  }
  if (game.phase === 'dead') {
    const title = game.deathWhisper || 'The house keeps what it is owed.';
    const terrorComplete = game.fear >= 10;
    return (
      <main className={`ending-screen death ${terrorComplete ? 'fear-ten-death' : ''}`}>
        {itemUseVisual}
        <div className="ending-seal"><Skull /></div>
        <p className="eyebrow">{terrorComplete ? 'THE TERROR BECOMES UNBEARABLE' : game.ending === 'bad' ? 'BAD ENDING · YOU WERE NOT READY' : 'THE HOUSE HAS CLAIMED YOU'}</p>
        <h1>GAME OVER</h1>
        <div className="death-candles" aria-label={terrorComplete ? 'All ten candle flames extinguished' : `${game.fear} fear candles lit`}>{Array.from({ length: 10 }, (_, index) => <span key={index} className={terrorComplete ? 'extinguished' : index < game.fear ? 'lit' : ''} />)}</div>
        <p className="ending-copy">{game.lastEvent?.message || 'The candle gutters. Somewhere beyond the dark, the house begins to tell your story without you.'}</p>
        <blockquote className="death-whisper"><span>THE HOUSE WHISPERS</span>“{title}”</blockquote>
        <SurvivalRecord game={game} />
        {discoveryDialog && <DiscoveryOverlay game={game} dialog={discoveryDialog} onClose={closeDiscovery} />}
        <button className="primary-button" onClick={() => { const next = restartGame(game.username); setResourceSpotlightQueue([]); setGame(next); saveGame(next); setPanel(null); }}>Begin another history <ArrowRight size={17} /></button>
        <button className="text-action centered" onClick={() => { setScreen('title'); setLeaderboard(getLeaderboard()); }}>Return to the threshold</button>
      </main>
    );
  }

  if (game.phase === 'combat' && game.combat && monster) {
    const combatSpotlightBatch = !discoveryDialog && !fearTransition && !luckTransition && !defeatStage && !victory
      ? resourceSpotlightQueue[0] : undefined;
    return (
        <main aria-busy={Boolean(fearTransition || defeatStage)} data-defeat-stage={defeatStage ?? undefined} className={`combat-screen fear-level-${game.fear} ${defeatStage ? `enemy-defeat-${defeatStage}` : ''} ${itemImpact ? `impact-${itemImpact}` : ''}`}>
        <header className="game-top">
          <button className="wordmark" onClick={() => !transitionLocked.current && setScreen('title')}><span className="brand-mark small">B</span> BLACKTHORN <i>MANOR</i></button>
          <span className="top-status"><span className="red-dot" /> THE HOUSE TURNS HOSTILE</span>
          <div className="top-actions"><button onClick={() => setSoundEnabled(value => !value)} aria-label={soundEnabled ? 'Mute audio cues' : 'Enable audio cues'}>{soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}<span>Sound</span></button><button onClick={save} aria-label="Save game"><Save size={16} /><span>Save</span></button><button onClick={load} aria-label="Load save"><BookOpen size={16} /><span>Load</span></button><button onClick={restart} aria-label="Restart"><ArrowLeft size={16} /><span>Restart</span></button></div>
        </header>
        <BattleScene game={game} feedback={damageFeedback} spotlightBatch={combatSpotlightBatch} onSpotlightComplete={finishResourceSpotlights}>
          <section inert={Boolean(defeatStage)}>
            <CombatControls game={game} running={battleRunning} guided={guidance.combat === 'active'} feedback={damageFeedback} onAttack={startBattle}
              onPause={() => setBattleRunning(false)} onItem={id => takeCombatAction('item', id)}
              onEquip={(slot, id) => equipInventoryItem(slot, id)}
              onFlee={() => takeCombatAction('flee')} onContinueDialogue={continueDialogue} />
          </section>
        </BattleScene>
        {victory && <div className="victory-backdrop"><section className="victory-card" role="dialog" aria-modal="true" aria-label="Enemy defeated" onKeyDown={event => { if (event.key === 'Tab') { event.preventDefault(); victoryButton.current?.focus(); } }}><span className="eyebrow">THE ROOM HOLDS ITS BREATH</span><h2>It is over.</h2><p>{victory}</p><button ref={victoryButton} className="primary-button" onClick={() => setVictory('')}>Return to the room <ArrowRight size={16} /></button></section></div>}
        {defeatStage && <span className="sr-only" role="status">{monster.name} is defeated.</span>}
        {discoveryDialog && !victory && <DiscoveryOverlay game={game} dialog={discoveryDialog} guided={discoveryGuided} onClose={closeDiscovery} fading={luckTransition} />}
        {itemUseVisual}
        {luckTransition && <LuckCinematic onComplete={finishLuck} />}
        {fearTransition && <FearCinematic key={fearTransition.eventId} {...fearTransition} onComplete={finishFear} />}
        {lucky && <LuckyEffect />}
        {toast && <div className={`game-toast ${lucky ? 'lucky' : ''}`} role="status">{toast}</div>}
      </main>
    );
  }

  const encounterIntro = game.pendingEncounter?.stage === 'intro'
    && (!game.pendingDiscovery || game.pendingDiscovery.kind === 'encounter');

  const explorationSpotlightBatch = game.phase === 'playing' && !encounterIntro && !discoveryDialog && !fearTransition && !luckTransition
    ? resourceSpotlightQueue[0] : undefined;
  const items = game.inventory.map(id => getDisplayItem(game, id)).filter((item): item is NonNullable<typeof item> => Boolean(item));
  const inventoryGridItems = items.filter(item => item.id !== game.equippedWeapon && item.id !== game.equippedArmor);
  const inventorySnapshotItems = [...inventoryGridItems].reverse().slice(0, INVENTORY_SNAPSHOT_SLOT_COUNT);
  const selectedInventoryItem = items.find(item => item.id === inventorySelectionId)
    ?? items.find(item => item.id === game.pocketsNewItemIds?.[game.pocketsNewItemIds.length - 1])
    ?? items[items.length - 1];
  const locks = knownLocks(game);
  const activeScene = investigation && game.phase === 'playing' && !encounterIntro ? INVESTIGATIONS.find(scene => scene.id === investigation && scene.roomId === game.roomId) : undefined;
  const roomScenes = investigationsForRoom(room.id).filter(scene => !scene.replaceChoiceId);
  const journal = Object.entries(game.journalEntries ?? {});
  const fragmentDetails = (id: string) => getAuthoredFamilyFragmentMemoranda(id)
    ?? journal.find(([, entry]) => entry.category === 'Family Fragments' && (entry.clueId === id || entry.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') === id))?.[1];
  return (<>
    <main inert={Boolean(activeScene)} aria-hidden={activeScene ? true : undefined} aria-busy={Boolean(fearTransition || luckTransition)} className={`game-screen fear-level-${game.fear}`}>
      <header className="game-top" inert={encounterIntro} aria-hidden={encounterIntro || undefined}>
        <button className="wordmark" onClick={() => !transitionLocked.current && setScreen('title')}><span className="brand-mark small">B</span> BLACKTHORN <i>MANOR</i></button>
        <div className="chapter-mark"><span>THE INHERITANCE</span><b>·</b><span>{room.title.toUpperCase()}</span></div>
        <div className="top-actions"><button onClick={() => setSoundEnabled(value => !value)} aria-label={soundEnabled ? 'Mute audio cues' : 'Enable audio cues'}>{soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}<span>Sound</span></button><button onClick={save} aria-label="Save progress"><Save size={16} /><span>Save</span></button><button onClick={load} aria-label="Load saved game"><BookOpen size={16} /><span>Load</span></button><button onClick={restart} aria-label="Restart story"><ArrowLeft size={16} /><span>Restart</span></button></div>
      </header>
      <div className={`game-grid ${encounterIntro ? 'encounter-layout' : ''}`}>
        <PlayerStatusRail game={game} inactive={encounterIntro} onMap={() => openPanel('map')} onAchievements={() => setPanel('achievements')} onTestLuck={useLuck}
          spotlightBatch={explorationSpotlightBatch} onSpotlightComplete={finishResourceSpotlights} />

        <section className="story-column">
          <div className="room-image"><RoomArt key={room.id} id={room.id} /><div className="room-image-overlay" /><div className="room-image-label"><span>BLACKTHORN ESTATE</span><span>—</span><span>{room.atmosphere.toUpperCase()}</span></div>{room.id !== 'mysterious-room' && <button inert={encounterIntro} className={`map-trigger ${!guidance.mapOpened ? 'guidance-glow' : ''}`} title={!guidance.mapOpened ? 'Interactive Map' : undefined} onClick={() => openPanel('map')}><Map size={15} /> Manor map</button>}{encounterIntro && game.pendingEncounter && <EncounterArtwork monsterId={game.pendingEncounter.monsterId} />}</div>
          <article className="story-card" inert={encounterIntro} aria-hidden={encounterIntro || undefined}>
            <div className="story-meta"><span>{room.subtitle.toUpperCase()}</span><span className="story-line" /><span>VISIT {String(game.visitedRooms.filter(id => id === room.id).length).padStart(2, '0')}</span></div>
            <h1>{room.title}</h1><p className="story-copy">{room.description}</p>
            <div className="choice-list"><div className="choice-prompt">CHOOSE YOUR WAY</div>{currentChoices.map((choice: StoryChoice, index) => {
              const missing = choice.requires ? !game.inventory.includes(choice.requires) || (choice.requires === 'matchbox' && (game.itemCharges.matchbox ?? 0) <= 0) : false;
              const scene = investigationsForRoom(room.id).find(entry => entry.replaceChoiceId === choice.id);
              const repeated = scene
                ? isInvestigationComplete(game, scene.id)
                : game.discoveries.includes(choice.id);
              const guided = !repeated && ((guidance.investigation === 'gate' && room.id === 'front-gate' && choice.id === 'gate-footprints')
                || (guidance.investigation === 'hall' && room.id === 'entrance-hall' && choice.id === 'hall-portraits'));
              const changed = Boolean(choice.highlightWhenAvailable
                && choice.oneTimeEvent
                && !game.roomEventFlags?.includes(choice.oneTimeEvent.id));
              return <button className={`story-choice ${guided ? 'guidance-glow' : ''} ${missing ? 'choice-locked' : ''} ${repeated ? 'choice-muted' : ''} ${changed ? 'choice-changed' : ''}`} key={choice.id} data-investigation-id={scene?.id} onClick={event => makeChoice(choice, event.currentTarget)}><span className="choice-index">0{index + 1}</span><span className="choice-body"><span className="choice-label">{choice.label}</span><small>{choice.description}{missing ? ' · The house keeps this from you' : repeated ? ' · Already explored – view discovery' : ''}</small></span>{missing ? <KeyRound size={16} /> : repeated ? <Eye size={16} /> : <ArrowRight size={17} />}</button>;
            })}{roomScenes.map((scene, index) => {
              const found = game.investigationProgress?.[scene.id]?.length ?? 0;
              const visible = scene.hotspots.filter(h => !h.requires?.length || (h.requires ?? []).every(id => game.investigationProgress?.[scene.id]?.includes(id))).length;
              const completed = isInvestigationComplete(game, scene.id);
              return <button className={`story-choice investigation-choice ${completed ? 'choice-muted' : ''}`} key={`inv-${scene.id}`} data-investigation-id={scene.id} onClick={event => openInvestigation(scene.id, event.currentTarget)} data-testid={`button-investigate-${scene.id}`}><span className="choice-index">{String(currentChoices.length + index + 1).padStart(2, '0')}</span><span className="choice-body"><span className="choice-label">{scene.actionLabel}</span><small>{scene.description}{completed ? ' · Already explored – view discovery' : found ? ` · ${found} of ${Math.max(visible, found)} examined` : ''}</small></span>{completed ? <Eye size={16} /> : <ArrowRight size={17} />}</button>;
            })}</div>
            <div className="story-actions">{room.id !== 'mysterious-room' && <button {...tooltip(TOOLTIPS.rooms)} onClick={() => openPanel('map')}><Compass size={15} /> Find another room</button>}<button onClick={() => setSoundEnabled(value => !value)}>{soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />} Sound {soundEnabled ? 'on' : 'off'}</button></div>
          </article>
        </section>

        <aside className="right-rail">
          {encounterIntro ? <EncounterScene key={game.pendingEncounter?.monsterId} game={game}
            onBegin={() => {
              setBattleRunning(false);
              battleLeadSnapshot.current = getCurrentLeads(game);
              applyResult(game, beginPendingEncounter(game));
            }}
            onLeave={() => { setDiscoveryDialog(null); persist(leavePendingEncounter(game)); }} /> : <>
          <div className="right-rail-folio">
          <div className="right-rail-folio-content">
          <div
            ref={mapZoomAnchorRef}
            className={`map-card map-zoom-anchor ${mapZoomActive ? 'zoom-active' : ''}`}
            onPointerEnter={event => {
              if (event.pointerType !== 'mouse' || window.matchMedia('(hover: none)').matches) return;
              clearMapZoomExitTimer();
              setMapZoomActive(true);
            }}
            onPointerLeave={event => {
              if (event.pointerType !== 'mouse') return;
              if (mapZoomActive) scheduleMapZoomExit();
            }}
            onFocusCapture={event => {
              if (!event.target.matches(':focus-visible')) return;
              clearMapZoomExitTimer();
              setMapZoomActive(true);
            }}
            onBlurCapture={event => {
              if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
              if (event.currentTarget.matches(':hover')) return;
              scheduleMapZoomExit();
            }}>
            <div className={`map-zoom-surface ${mapOverflowPreviewOpen ? 'overflow-active' : ''}`}><div className="rail-heading"><span>INTERACTIVE MAP</span><span className="tiny-rule" /></div><div className="map-frame" style={{ height: MAP_FRAME_HEIGHT }}><div className="mini-map" data-region-theme={mapRegionTheme} ref={miniMapRef}>
            {mapConnectorLayout && <svg className="map-connectors" aria-hidden="true" viewBox={`0 0 ${mapConnectorLayout.width} ${mapConnectorLayout.height}`} preserveAspectRatio="none">
              {mapConnectorLayout.lines.map(line => <line key={line.id} x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} className={line.visited ? 'visited' : 'unexplored'} />)}
            </svg>}
            <div className="map-room map-room-main active" title={miniMapTooltip(room.id, room.id, true)}><span>{room.title.toUpperCase()}</span>{locks.some(lock => lock.roomId === room.id) && <KeyRound className="map-lock" size={10} aria-label="Known locked interaction" />}</div>
            {mapRooms.map((target, index) => {
              const discovered = game.visitedRooms.includes(target.id);
              const known = isMapDrawerRoomDiscovered(game, target.id);
              const concealed = HIDDEN_ROOM_IDS.has(target.id) && !known;
              const collapsed = isRoomCollapsed(game, target.id);
              return <button key={target.id} data-room-id={target.id} disabled={!isExitAvailable(game, target.id)} aria-label={collapsed ? `${target.title}, collapsed` : concealed ? 'Hidden room' : undefined} className={`map-room map-node node-${index} ${discovered ? 'visited' : 'unexplored'} ${known && !discovered ? 'revealed' : ''} ${concealed ? 'hidden-room' : ''} ${collapsed ? 'collapsed' : ''}`} onClick={() => moveTo(target.id)} title={miniMapTooltip(target.id, room.id, known)}>{known ? target.title.toUpperCase() : 'UNKNOWN'}{concealed && <EyeOff className="map-hidden-icon" size={10} aria-label="Hidden room" />}{collapsed && <Ban className="map-collapsed-icon" size={11} aria-label="Collapsed room" />}{locks.some(lock => lock.roomId === target.id) && <KeyRound className="map-lock" size={10} aria-label="Known locked interaction" />}</button>;
            })}
          </div>
          {additionalMapRooms.length > 0 && <div className="map-exit-preview" role="group" aria-label={`${additionalMapRooms.length} additional exits`} aria-live="polite"
            onMouseEnter={() => setMapOverflowPreviewOpen(true)}
            onMouseLeave={() => setMapOverflowPreviewOpen(false)}
            onFocus={() => setMapOverflowPreviewOpen(true)}
            onBlur={event => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setMapOverflowPreviewOpen(false);
            }}>
            <button type="button" className="map-more-label" aria-expanded={mapOverflowPreviewOpen}
              aria-label={`Show ${additionalMapRooms.length} additional connected ${additionalMapRooms.length === 1 ? 'room' : 'rooms'}`}
              onClick={() => setMapOverflowPreviewOpen(true)}>
              <span aria-hidden="true">+{additionalMapRooms.length} More</span>
            </button>
            {mapOverflowPreviewOpen && <div className="map-overflow-list" aria-label="Additional connected rooms" style={{ gridTemplateColumns: `repeat(${Math.min(OVERFLOW_ROOM_COLUMNS, additionalMapRooms.length)}, 56px)` }}>
              {additionalMapRooms.map(target => {
                const visited = game.visitedRooms.includes(target.id);
                const known = isMapDrawerRoomDiscovered(game, target.id);
                const concealed = HIDDEN_ROOM_IDS.has(target.id) && !known;
                const collapsed = isRoomCollapsed(game, target.id);
                return <button key={target.id} type="button" data-testid={`map-overflow-room-${target.id}`}
                  disabled={!isExitAvailable(game, target.id)}
                  aria-label={collapsed ? `${target.title}, collapsed` : concealed ? 'Hidden room' : undefined}
                  className={`map-room map-node map-overflow-room ${visited ? 'visited' : 'unexplored'} ${known && !visited ? 'revealed' : ''} ${concealed ? 'hidden-room' : ''} ${collapsed ? 'collapsed' : ''}`}
                  onClick={() => { setMapOverflowPreviewOpen(false); moveTo(target.id); }}
                  title={miniMapTooltip(target.id, room.id, known)}>
                  {known ? target.title.toUpperCase() : 'UNKNOWN'}{concealed && <EyeOff className="map-hidden-icon" size={10} aria-label="Hidden room" />}{collapsed && <Ban className="map-collapsed-icon" size={11} aria-label="Collapsed room" />}{locks.some(lock => lock.roomId === target.id) && <KeyRound className="map-lock" size={10} aria-label="Known locked interaction" />}
                </button>;
              })}
            </div>}
          </div>}</div>
          {room.id !== 'mysterious-room' && <button type="button" className="rail-navigation-link map-open" onClick={() => openPanel('map')}>Open Full Map →</button>}</div></div>
          <CurrentLeads key={game.startedAt} presentation="folio" leads={getCurrentLeads(game)}
            initialLeads={battleLeadSnapshot.current}
            onInitialLeadsConsumed={consumeBattleLeadSnapshot}
            suspended={Boolean(panel || investigation || activeScene || discoveryDialog || game.pendingDiscovery || game.pendingEncounter?.stage === 'intro' || victory || fearTransition || luckTransition || game.phase !== 'playing')}
            revealedIds={game.leadProgress?.revealedIds ?? []}
            onReveal={acknowledgeLeads}
            onOpen={lead => openPanel('clues', getLeadMemorandaIds(game, lead))}
            onReviewMemoranda={() => openPanel('clues')}
            reviewMemorandaUnread={game.memorandaUnread && Boolean(game.memorandaNewEntryIds?.length)} />
          </div>
          </div>
          <section className="inventory-summary travel-valise" aria-label={`Travel Valise inventory, ${items.length} items`}>
            <div className="travel-valise-case">
              <img className="travel-valise-case-art" src="/images/estate-archive-travel-valise.png" alt="" aria-hidden="true" />
              <div className="travel-valise-equipment-layer" aria-label="Prepared equipment">
                <button type="button" className="inventory-snapshot-gear-slot inventory-snapshot-weapon-slot travel-valise-equipment-slot weapon"
                  data-tooltip={game.equippedWeapon
                    ? `${getItem(game.equippedWeapon)?.name ?? pretty(game.equippedWeapon)} · ${equipmentEffectText(game.equippedWeapon, game.itemCharges[game.equippedWeapon])}`
                    : 'No weapon is currently equipped.'}
                  data-testid="inventory-equipped-weapon"
                  onClick={() => {
                    if (game.equippedWeapon) scheduleInventorySnapshotOpen(game.equippedWeapon, INVENTORY_EQUIPMENT_DOUBLE_CLICK_DELAY_MS);
                    else openPanel('inventory');
                  }}
                  onDoubleClick={() => {
                    if (inventorySnapshotClickTimer.current) clearTimeout(inventorySnapshotClickTimer.current);
                    inventorySnapshotClickTimer.current = null;
                    if (game.equippedWeapon) equipInventoryItem('weapon', null);
                  }}
                  aria-label={`Equipped weapon: ${game.equippedWeapon ? getItem(game.equippedWeapon)?.name ?? pretty(game.equippedWeapon) : 'Unarmed'}`}>
                  {game.equippedWeapon && <ItemArt className="inventory-snapshot-gear-art" id={game.equippedWeapon} variant="icon" />}
                </button>
                <button type="button" className="inventory-snapshot-gear-slot inventory-snapshot-armor-slot travel-valise-equipment-slot armor"
                  data-tooltip={game.equippedArmor
                    ? `${getItem(game.equippedArmor)?.name ?? pretty(game.equippedArmor)} · ${equipmentEffectText(game.equippedArmor)}`
                    : 'No armor is currently equipped.'}
                  data-testid="inventory-equipped-armor"
                  onClick={() => {
                    if (game.equippedArmor) scheduleInventorySnapshotOpen(game.equippedArmor, INVENTORY_EQUIPMENT_DOUBLE_CLICK_DELAY_MS);
                    else openPanel('inventory');
                  }}
                  onDoubleClick={() => {
                    if (inventorySnapshotClickTimer.current) clearTimeout(inventorySnapshotClickTimer.current);
                    inventorySnapshotClickTimer.current = null;
                    if (game.equippedArmor) equipInventoryItem('armor', null);
                  }}
                  aria-label={`Equipped armor: ${game.equippedArmor ? getItem(game.equippedArmor)?.name ?? pretty(game.equippedArmor) : 'None'}`}>
                  {game.equippedArmor && <ItemArt className="inventory-snapshot-gear-art" id={game.equippedArmor} variant="icon" />}
                </button>
              </div>
              <div className="inventory-snapshot-grid travel-valise-possession-grid" aria-label="Stored possessions" data-testid="inventory-snapshot-grid">
                {Array.from({ length: INVENTORY_SNAPSHOT_SLOT_COUNT }, (_, index) => {
                const item = inventorySnapshotItems[index];
                if (!item) return <span key={`empty-${index}`} className={`travel-valise-possession-item inventory-snapshot-empty-slot slot-${index}`}
                  role="img" aria-label={`Empty inventory slot ${index + 1}`} data-testid={`inventory-snapshot-empty-${index + 1}`} />;
                const charges = isConsumableItem(item.id)
                  ? game.itemCharges[item.id] ?? (item.id === 'matchbox' ? 7 : 1) : undefined;
                const isNew = game.pocketsNewItemIds?.includes(item.id) ?? false;
                return <button type="button" key={item.id} className={`travel-valise-possession-item inventory-snapshot-tile slot-${index} ${selectedInventoryItem?.id === item.id ? 'is-selected' : ''}`}
                  title={item.name}
                  onClick={() => scheduleInventorySnapshotOpen(item.id)}
                  onDoubleClick={() => performInventorySnapshotAction(item.id)}
                  aria-label={`${item.name}${charges !== undefined ? `, ${charges} charges` : ''}${isNew ? ', new item' : ''}`}
                  aria-pressed={selectedInventoryItem?.id === item.id}
                  data-testid={`inventory-snapshot-item-${item.id}`}>
                  <span className="inventory-snapshot-item-frame"><ItemArt className="inventory-snapshot-item-art" id={item.id} variant="icon" /></span>
                  {charges !== undefined && charges > 1 && <small className="inventory-snapshot-quantity">×{charges}</small>}
                </button>;
              })}
              </div>
            </div>
            <button type="button" className={`rail-navigation-link inventory-full-link ${game.pocketsNewItemIds?.length ? 'rail-navigation-link-unread' : ''}`}
              aria-label={game.pocketsNewItemIds?.length ? 'View Full Inventory — new items' : 'View Full Inventory'}
              data-testid="button-view-full-inventory"
              onClick={() => openPanel('inventory')}>View Full Inventory →</button>
          </section>
          </>}
        </aside>
      </div>

      <nav className="mobile-tools" inert={encounterIntro} aria-hidden={encounterIntro || undefined} aria-label="Game tools">{room.id !== 'mysterious-room' && <button className={!guidance.mapOpened ? 'guidance-glow' : ''} title={!guidance.mapOpened ? 'Interactive Map' : undefined} onClick={() => openPanel('map')}><Map /><span>Map</span></button>}<button className={game.pocketsNewItemIds?.length ? 'pockets-unread' : ''} aria-label={game.pocketsNewItemIds?.length ? 'Open Inventory — new item' : 'Open Inventory'} onClick={() => openPanel('inventory')}><KeyRound /><span>Items</span></button><button className={game.memorandaUnread && Boolean(game.memorandaNewEntryIds?.length) ? 'memoranda-unread' : ''} aria-label={game.memorandaUnread && Boolean(game.memorandaNewEntryIds?.length) ? 'Open Memoranda — unread journal' : 'Open Memoranda'} onClick={() => openPanel('clues')}><BookOpen /><span>Clues</span></button><button onClick={() => setPanel('achievements')}><BadgeCheck /><span>Deeds</span></button><button onClick={useLuck}><Sparkles /><span>Luck</span></button></nav>
        {panel && <div className="panel-backdrop" inert={encounterIntro} aria-hidden={encounterIntro || undefined} onClick={closePanel}><section className="side-panel" role="dialog" aria-modal="true" aria-label={panel === 'map' ? 'The manor map' : panel === 'inventory' ? 'Inventory' : panel === 'clues' ? 'Memoranda' : 'Achievements'} onClick={event => event.stopPropagation()}><header><span>{panel === 'map' ? 'THE MANOR MAP' : panel === 'inventory' ? 'INVENTORY' : panel === 'clues' ? 'MEMORANDA' : 'DEEDS THE HOUSE REMEMBERS'}</span><button onClick={closePanel} aria-label="Close panel"><X /></button></header>
          {panel === 'map' ? <div className="full-map">{mapDrawer.regions.map(group => {
            const collapsedGroup = collapsedMapGroups.has(group.id);
            return <section className={`full-map-group ${collapsedGroup ? 'is-collapsed' : ''}`} key={group.id} aria-labelledby={`map-group-${group.id}`}>
              <h2 id={`map-group-${group.id}`} className="full-map-group-heading">
                <button type="button" className="full-map-group-title" aria-expanded={!collapsedGroup} aria-controls={`map-group-rooms-${group.id}`} onClick={() => toggleMapGroup(group.id)}>
                  <ChevronDown aria-hidden="true" /><span>{group.title}</span>
                </button>
              </h2>
              <div id={`map-group-rooms-${group.id}`} className="full-map-group-rooms" hidden={collapsedGroup}>
                {group.rooms.map(entry => {
                  const available = isExitAvailable(game, entry.id);
                  const visited = game.visitedRooms.includes(entry.id);
                  const current = game.roomId === entry.id;
                  const discovered = isMapDrawerRoomDiscovered(game, entry.id);
                  const collapsed = isRoomCollapsed(game, entry.id);
                  return <button key={entry.id} disabled={!available && !current} className={`full-map-room ${visited ? 'visited' : ''} ${current ? 'here' : ''} ${collapsed ? 'collapsed' : ''}`} onClick={() => current ? closePanel() : moveTo(entry.id)}><b>{entry.title}{collapsed ? <Ban size={13} aria-label="Collapsed" style={{ marginLeft: 8 }} /> : locks.some(lock => lock.roomId === entry.id) && <KeyRound size={13} aria-label="Known locked interaction" style={{ marginLeft: 8 }} />}</b><small>{current ? 'YOU ARE HERE' : collapsed ? 'COLLAPSED' : available ? 'PASSAGE OPEN' : visited ? 'NO OPEN PASSAGE' : discovered ? 'PASSAGE FOUND' : 'UNREVEALED'}</small></button>;
                })}
              </div>
            </section>;
          })}{(mapDrawer.unmappedExits.length > 0 || mapDrawer.unmappedCurrentRoom) && <section className="full-map-group full-map-unmapped" aria-labelledby="map-unmapped-title">
            <h2 id="map-unmapped-title" className="full-map-group-title">Unmapped passages</h2>
            {mapDrawer.unmappedCurrentRoom && <div className="full-map-room here"><b>Unmapped location</b><small>YOU ARE HERE</small></div>}
            {mapDrawer.unmappedExits.map((exit, index) => <button key={exit.id} className="full-map-room" aria-label={`Enter unmapped passage ${index + 1}`} onClick={() => moveTo(exit.id)}><b>Unmapped passage</b><small>PASSAGE OPEN</small></button>)}
          </section>}</div> : panel === 'inventory' ? <div className="inventory-drawer">
            <section className="inventory-equipment" aria-label="Equipped items">
              <button type="button" disabled={!game.equippedWeapon}
                className={`inventory-equipment-slot ${game.equippedWeapon ? '' : 'is-empty'}`}
                data-tooltip={game.equippedWeapon ? equipmentEffectText(game.equippedWeapon, game.itemCharges[game.equippedWeapon]) : 'No weapon is currently equipped.'}
                onClick={() => game.equippedWeapon && setInventorySelectionId(game.equippedWeapon)}
                onDoubleClick={() => game.equippedWeapon && equipInventoryItem('weapon', null)}>
                {game.equippedWeapon ? <ItemArt id={game.equippedWeapon} variant="icon" /> : <span className="inventory-empty-art" aria-hidden="true">◇</span>}
                <span><small className="inventory-slot-label">EQUIPPED WEAPON</small>
                  <b>{game.equippedWeapon ? getItem(game.equippedWeapon)?.name ?? pretty(game.equippedWeapon) : 'Unarmed'}</b></span>
              </button>
              <button type="button" disabled={!game.equippedArmor}
                className={`inventory-equipment-slot ${game.equippedArmor ? '' : 'is-empty'}`}
                data-tooltip={game.equippedArmor ? equipmentEffectText(game.equippedArmor) : 'No armor is currently equipped.'}
                onClick={() => game.equippedArmor && setInventorySelectionId(game.equippedArmor)}
                onDoubleClick={() => game.equippedArmor && equipInventoryItem('armor', null)}>
                {game.equippedArmor ? <ItemArt id={game.equippedArmor} variant="icon" /> : <span className="inventory-empty-art" aria-hidden="true">◇</span>}
                <span><small className="inventory-slot-label">EQUIPPED ARMOR</small>
                  <b>{game.equippedArmor ? getItem(game.equippedArmor)?.name ?? pretty(game.equippedArmor) : 'Unequipped'}</b></span>
              </button>
            </section>
            {inventoryGridItems.length ? <div className="inventory-grid" aria-label="Inventory items">
                {inventoryGridItems.map(item => {
                  const charges = isConsumableItem(item.id)
                    ? game.itemCharges[item.id] ?? (item.id === 'matchbox' ? 7 : 1) : undefined;
                  const isNew = game.pocketsNewItemIds?.includes(item.id) ?? false;
                  return <button type="button" key={item.id}
                    className={`inventory-tile ${selectedInventoryItem?.id === item.id ? 'is-selected' : ''} ${isNew ? 'inventory-tile-new' : ''}`}
                    aria-pressed={selectedInventoryItem?.id === item.id}
                    aria-label={`${item.name}${charges !== undefined ? `, ${charges} charges` : ''}${isNew ? ', new item' : ''}`}
                    title={item.name}
                    data-testid={`inventory-item-${item.id}`}
                    onFocus={() => setInventorySelectionId(item.id)}
                    onClick={() => setInventorySelectionId(item.id)}
                    onDoubleClick={() => performInventoryAction(item.id)}>
                    <span className="inventory-art-frame">
                      <ItemArt id={item.id} variant="icon" />
                      {charges !== undefined && charges > 1 && <small className="inventory-charge-badge">×{charges}</small>}
                    </span>
                    <span className="inventory-tile-name">{item.name}</span>
                    {isNew && <small className="inventory-new-badge">NEW</small>}
                  </button>;
                })}
              </div> : <p className="panel-empty">{items.length ? 'Every carried item is in an equipment slot.' : 'Your inventory is empty. The house has not offered anything yet.'}</p>}
            {selectedInventoryItem && selectedInventoryItem.id !== game.equippedWeapon
              && selectedInventoryItem.id !== game.equippedArmor && (() => {
                const item = selectedInventoryItem;
                const legendary = ['blackthorn-dagger', 'red-gem', 'family-seal-ring', 'blackthorn-journal'].includes(item.id);
                const charges = isConsumableItem(item.id)
                  ? game.itemCharges[item.id] ?? (item.id === 'matchbox' ? 7 : 1) : game.itemCharges[item.id];
                const used = item.id === 'rusty-revolver' && (charges ?? 1) <= 0;
                const description = item.id === 'matchbox'
                  ? `${charges ?? 7} dry matches remain.`
                  : item.id === 'brass-key' ? `${charges ?? 1} key${charges === 1 ? '' : 's'} remain.`
                    : item.id === 'rusty-revolver' ? used ? 'The single chamber is empty.' : 'One chamber holds a bullet.'
                      : item.description;
                const weapon = isWeaponItem(item.id);
                const armor = isArmorItem(item.id);
                const equipped = weapon ? game.equippedWeapon === item.id : armor && game.equippedArmor === item.id;
                const passiveEffect = ['keepers-tome', 'family-seal-ring'].includes(item.id) ? equipmentEffectText(item.id) : undefined;
                const chargeText = item.id.endsWith('-potion')
                  ? charges === 0 ? 'Empty vial' : `${charges ?? 1} sealed dose${(charges ?? 1) === 1 ? '' : 's'}`
                  : item.id === 'matchbox' ? `${charges ?? 7} matches remain`
                    : item.id === 'brass-key' ? `${charges ?? 1} key${charges === 1 ? '' : 's'} remain` : '';
                return <section className="inventory-inspect" aria-live="polite">
                  <ItemArt id={item.id} className="inventory-inspect-art" />
                  <div className="inventory-inspect-copy">
                    <b>{item.name}</b>
                    <p>{description}</p>
                    {passiveEffect && <small className="equipment-effect-tag">PASSIVE RELIC · {passiveEffect}</small>}
                    {chargeText && <small className="item-charge">{chargeText}</small>}
                    {used && <small className="used-stamp">USED</small>}
                    {legendary && <small className="legendary-stamp">LEGENDARY</small>}
                    <div className="inventory-inspect-actions">
                      <button className="inventory-examine" aria-label={`Examine ${item.name}`}
                        onClick={() => setDiscoveryDialog({ kind: 'examine', title: 'WHAT YOU CARRY', story: description, itemId: item.id })}>Examine <Eye size={12} /></button>
                      {(weapon || armor) && <button className="equipment-toggle" type="button" aria-pressed={Boolean(equipped)}
                        onClick={() => equipInventoryItem(weapon ? 'weapon' : 'armor', equipped ? null : item.id)}>{equipped ? 'UNEQUIP' : 'EQUIP'}</button>}
                      {item.id.endsWith('-potion') && <button className="inventory-examine" disabled={charges === 0} onClick={() => drinkPotion(item.id)}>Use potion</button>}
                    </div>
                  </div>
                </section>;
              })()}
          </div> : panel === 'clues' ? <Memoranda
            fragments={game.clues.filter(isFamilyFragmentClue).map(id => ({ id: getFamilyFragmentMemorandaId(id, game.journalEntries ?? {}), title: fragmentDetails(id)?.title ?? pretty(id), subtitle: fragmentDetails(id)?.subtitle, text: fragmentDetails(id)?.text ?? (game.discoveries.length ? 'A fragment preserved from this visit to Blackthorn Manor.' : 'A trace in the family history.') }))}
            notes={journal.filter(([, entry]) => entry.category === 'Investigation Notes' && !isRetiredMemorandaEntry(entry)).map(([id, entry]) => ({ id, title: entry.title, subtitle: entry.subtitle, text: entry.text }))}
            unreadEntryIds={game.memorandaNewEntryIds ?? []}
            onReadEntries={markMemorandaEntriesRead}
            linkedEntryIds={leadNavigation.ids}
            navigationToken={leadNavigation.token}
        /> : <div className="panel-items">{['manor-explorer', 'ghost-hunter', 'fortunes-favorite', 'fearless', 'true-heir', 'blackthorn-slayer'].map(id => <article key={id} className={game.achievements.includes(id) ? 'earned-achievement' : 'locked-achievement'}><BadgeCheck /><div><b>{pretty(id)}</b><p>{game.achievements.includes(id) ? 'The House has marked this deed.' : 'The House has not yet been forced to remember this.'}</p></div></article>)}</div>}
      </section></div>}
      {victory && <div className="victory-backdrop"><section className="victory-card" role="dialog" aria-modal="true" aria-label="Enemy defeated" onKeyDown={event => { if (event.key === 'Tab') { event.preventDefault(); victoryButton.current?.focus(); } }}><span className="eyebrow">THE ROOM HOLDS ITS BREATH</span><h2>It is over.</h2><p>{victory}</p><button ref={victoryButton} className="primary-button" onClick={() => setVictory('')}>Return to the room <ArrowRight size={16} /></button></section></div>}
      {itemUseVisual}
    </main>
    {activeScene && <InvestigationLayer key={activeScene.id} game={game} scene={activeScene} onInvestigate={investigateHotspot} onExited={closeInvestigation} blocked={Boolean(discoveryDialog || fearTransition || luckTransition)} />}
    {discoveryDialog && !victory && !encounterIntro && <DiscoveryOverlay game={game} dialog={discoveryDialog} guided={discoveryGuided} onClose={closeDiscovery} fading={luckTransition} />}
    {fearTransition && <FearCinematic key={fearTransition.eventId} {...fearTransition} onComplete={finishFear} />}
    {luckTransition && <LuckCinematic onComplete={finishLuck} />}
    {lucky && <LuckyEffect />}
    {toast && <div className={`game-toast ${lucky ? 'lucky' : ''}`} role="status">{toast}</div>}
  </>);
}

function LuckyEffect() {
  return <div className="lucky-flash" aria-hidden="true">{Array.from({ length: 12 }, (_, index) => <i key={index} style={{ '--particle': index } as CSSProperties & { '--particle': number }} />)}</div>;
}

function RoomArt({ id }: { id: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [id]);
  const src = artForRoom(id);
  if (src && !failed) return <img className="room-art-img" src={src} onError={() => setFailed(true)} alt="" />;
  return <div className="room-placeholder"><div className="placeholder-arch"><span /><i /><i /><i /></div><span className="placeholder-caption">THE ROOM HAS NO FACE YET</span></div>;
}
