import { type CSSProperties, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  advanceMysteriousVision, chooseWindingPassage, combatTurn, createGame, enterRoom, getChoiceDiscoveryText, getChoiceDiscoveryTitle, getChoiceReward, getItem, getLeaderboard, getMonster, getRandomWhisper, getWindingPassageInscription,
  getRoom, interact, isExitAvailable, loadGame, getChoiceFearText, raiseFear, restartGame, saveGame, submitScore, testLuck, getDisplayItem, usePotion,
  beginPendingEncounter, queueLuckEncounter, startWindingPuzzle, type CombatAction, type GameState, type WindingPassageDirection,
} from '@/game/engine';
import { ITEM_LOCK_MESSAGES, ROOMS, type StoryChoice } from '@/game/content';
import { artForEnding, artForMonster, artForRoom } from '@/game/artwork';
import { advanceGuidance, readGuidance, saveGuidance, type GuidanceState } from '@/game/guidance';
import { acceptDiscovery, stageDiscoveries } from '@/game/discoveries';
import { DiscoveryOverlay, type DiscoveryModal } from '@/components/discovery-overlay';
import { FearCinematic } from '@/components/fear-cinematic';
import { ItemArt } from '@/components/item-art';
import { CombatControls } from '@/components/combat-controls';
import { combatDialogue, defeatNarrative } from '@/game/combat-lore';
import { luckResult } from '@/game/luck-presentation';
import { LuckCinematic } from '@/components/luck-cinematic';
import { Relics } from '@/components/relics';
import { SurvivalRecord } from '@/components/survival-record';
import { InvestigationLayer } from '@/components/investigation-layer';
import { SpecialEventOverlay } from '@/components/special-event-overlay';
import { Memoranda } from '@/components/memoranda';
import {
  INVESTIGATIONS, investigate, investigationsForRoom,
  isInvestigationComplete, markInvestigationCompleteIfReady, type InvestigationHotspot,
} from '@/game/investigations';
import { cluePresentationKind, isFamilyFragmentClue, isRetiredMemorandaEntry } from '@/game/memoranda-policy';
import { AUTHORED_INVESTIGATION_NOTES_BY_CLUE, getAuthoredFamilyFragmentMemoranda } from '@/game/memoranda-content';
import { HIDDEN_HEIR_PAGE_POPUP_TEXT } from '@/game/luck-events';
import { HoverTooltips } from '@/components/hover-tooltips';
import { TOOLTIPS, tooltip } from '@/game/tooltips';
import { knownLocks } from '@/game/map-state';
import { getLocalMapExits, getProgressiveMapDrawer, isMapDrawerRoomDiscovered } from '@/game/map-navigation';
import { DEFEAT_TRANSITION_MS, defeatSnapshot, isFinalEnemyDefeat } from '@/game/encounter-transitions';
import {
  ArrowLeft, ArrowRight, BadgeCheck, Ban, BookOpen, ChevronDown, Compass, Eye, EyeOff, Heart, KeyRound, Map, Moon, Save,
  Shield, Skull, Sparkles, Swords, Volume2, VolumeX, Wind, X,
} from 'lucide-react';
import './manor.css';
import './refinements.css';
import './final-polish.css';
import './enemy-defeat.css';

type Panel = 'map' | 'inventory' | 'clues' | 'achievements' | null;
type Entry = { username?: string; ending?: string; score?: number; time?: string; fear?: number; monstersDefeated?: number };
type MapConnector = { id: string; x1: number; y1: number; x2: number; y2: number; visited: boolean };
type MapConnectorLayout = { width: number; height: number; lines: MapConnector[] };
const MINI_MAP_HEIGHT = 143;
const OVERFLOW_ROOM_COLUMNS = 3;
const OVERFLOW_ROOM_ROW_HEIGHT = 36;
const MAX_MAP_OVERFLOW_ROWS = Math.ceil(Math.max(0, ...ROOMS.map(room => room.exits.length - 4)) / OVERFLOW_ROOM_COLUMNS);
const MAP_FRAME_HEIGHT = `${MINI_MAP_HEIGHT + MAX_MAP_OVERFLOW_ROWS * OVERFLOW_ROOM_ROW_HEIGHT}px`;
const HIDDEN_ROOM_IDS = new Set(['hidden-passage', 'ritual-chamber', 'keepers-chamber']);
const miniMapTooltip = (targetRoomId: string, currentRoomId: string, discovered: boolean) =>
  targetRoomId === currentRoomId ? 'You are here' : discovered ? undefined : 'Unexplored passage';
const pretty = (id: string) => id.split('-').map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');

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
  const [damageFeedback, setDamageFeedback] = useState<{ enemy: number; player: number; id: number } | null>(null);
  const fearCommit = useRef<(() => void) | null>(null);
  const transitionLocked = useRef(false);
  const [whisperHighlighted, setWhisperHighlighted] = useState(false);
  const [victory, setVictory] = useState('');
  const victoryButton = useRef<HTMLButtonElement>(null);
  const [itemImpact, setItemImpact] = useState('');
  const [transformation, setTransformation] = useState(false);
  const [endingStage, setEndingStage] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [investigation, setInvestigation] = useState<string | null>(null);
  const [mapOverflowPreviewOpen, setMapOverflowPreviewOpen] = useState(false);
  const [collapsedMapGroups, setCollapsedMapGroups] = useState<Set<string>>(() => new Set());
  const [mapConnectorLayout, setMapConnectorLayout] = useState<MapConnectorLayout | null>(null);
  const miniMapRef = useRef<HTMLDivElement>(null);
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
  const mapDrawer = useMemo(
    () => game ? getProgressiveMapDrawer(game) : { regions: [], unmappedExits: [], unmappedCurrentRoom: false },
    [game],
  );
  const mapRoomsKey = mapRooms.map(entry => entry.id).join('|');
  const collapsedRoomsKey = (game?.collapsedRooms ?? []).join('|');
  const visitedRoomsKey = (game?.visitedRooms ?? []).join('|');
  const monster = game?.combat ? getMonster(game.combat.monsterId) : undefined;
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
  useEffect(() => setMapOverflowPreviewOpen(false), [game?.roomId]);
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
    if (!battleRunning || screen !== 'play' || game?.phase !== 'combat' || fearTransition || luckTransition || defeatStage || discoveryDialog || transformation || panel || document.hidden) return;
    const timer = window.setTimeout(() => autoExchange.current?.(), 1800);
    return () => window.clearTimeout(timer);
  }, [battleRunning, game, screen, fearTransition, luckTransition, defeatStage, discoveryDialog, transformation, panel]);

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
    const timer = window.setTimeout(() => setDamageFeedback(null), 900);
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
  const openInvestigation = (sceneId: string, launcher?: HTMLElement) => {
    if (!game || transitionLocked.current || investigation || discoveryDialog || game.phase !== 'playing') return;
    const completed = markInvestigationCompleteIfReady(game, sceneId);
    if (completed !== game) {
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
    const next = investigate(game, investigation, hotspot.id);
    if (next === game) return true;
    setGame(next);
    setDiscoveryDialog(next.pendingDiscovery ?? null);
    return saveGame(next);
  };
  const closeInvestigation = () => {
    setInvestigation(null);
  };
  const persist = (next: GameState) => {
    setGame(next);
    const ok = saveGame(next);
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
  const markGuidance = (patch: Partial<GuidanceState>) => {
    setGuidance(current => ({ ...current, ...patch }));
  };
  const openPanel = (next: Panel) => {
    if (transitionLocked.current || (next === 'map' && game?.roomId === 'mysterious-room')) return;
    if (next === 'map') markGuidance({ mapOpened: true });
    if (panel === 'inventory' && next !== 'inventory' && game?.pocketsNewItemIds?.length) {
      persist({ ...game, pocketsNewItemIds: [] });
    }
    if (panel === 'clues' && next !== 'clues' && memorandaUnreadIdsRef.current.length) {
      markMemorandaEntriesRead(memorandaUnreadIdsRef.current);
    }
    setPanel(next);
    setBattleRunning(false);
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
    after?: () => void, action: { choiceId?: string; combatAction?: CombatAction } = {},
  ) => {
    if (transitionLocked.current) return;
    setGuidance(current => advanceGuidance(current, previous, next, action));
    const result = stageDiscoveries(previous, next, dialog);
    const commit = () => {
      persist(result);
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
    if (discoveryDialog.kind === 'luck') { useLuck(); return; }
    if (discoveryDialog.kind === 'item') markGuidance({ itemTaken: true });
    if (discoveryDialog.kind === 'fragment') markGuidance({ fragmentAdded: true });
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
        persist(result);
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
    : discoveryDialog?.kind === 'fragment' ? !guidance.fragmentAdded : false;
  const itemUseVisual = itemImpact ? <div className="item-use-label" role="status">{getDisplayItem(game!, itemImpact)?.name ?? 'Item'} used</div> : null;
  const begin = (resume = false) => {
    setBattleRunning(false);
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
    const next = restartGame(game?.username || name || 'Unknown Guest');
    if (guidance.combat === 'active') markGuidance({ combat: 'done' });
    persist(next);
    setPanel(null);
    setDiscoveryDialog(null);
    setTransformation(false);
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
    const next = enterRoom(game, roomId);
    const passageItem = next.roomId !== game.roomId
      ? game.roomId === 'cellar' && roomId === 'secret-tunnel' ? 'lantern'
        : undefined
      : undefined;
    if (passageItem) next.usedItems = [...new Set([...next.usedItems, passageItem])];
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
      if (passageItem) showItemUse(passageItem);
    });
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
      && game.discoveries.includes(choice.id) && !game.windingPassagesSolved) {
      const next = startWindingPuzzle(game);
      if (next !== game) persist(next);
      return;
    }
    const scene = investigationsForRoom(game.roomId).find(entry => entry.replaceChoiceId === choice.id);
    setGuidance(current => advanceGuidance(current, game, game, { choiceId: choice.id }));
    if (choice.requires && (!game.inventory.includes(choice.requires) || (choice.requires === 'matchbox' && (game.itemCharges.matchbox ?? 0) <= 0))) {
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
    if (scene) { openInvestigation(scene.id, launcher); return; }
    if (game.discoveries.includes(choice.id) && choice.id !== 'kitchen-cupboard') {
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
    if (next.pendingEncounter?.stage === 'intro') {
      dialog = newReward(game, next, next.lastEvent?.message || choice.description, choice.id);
    } else if (next.pendingLuck && choice.discoveryBeforeLuck) {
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
    }, { choiceId: choice.id });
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
    const reward = newReward(game, next, '');
    const dialog = luckResult(game, next, reward);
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
    if (next.pendingEncounter?.stage === 'intro') return {
      kind: 'encounter', title: 'BEYOND THE NARROW CRACK', story: next.lastEvent?.message ?? story,
    };
    const itemRewards: DiscoveryModal[] = next.inventory.filter(id => !previous.inventory.includes(id)).map(itemId => ({
        kind: 'item' as const, title: 'ITEM FOUND', story, itemId,
      }));
    const clueRewards: DiscoveryModal[] = next.clues.filter(id => !previous.clues.includes(id)).map(clueId => {
         const note = AUTHORED_INVESTIGATION_NOTES_BY_CLUE[clueId];
         const fragment = getAuthoredFamilyFragmentMemoranda(clueId);
         const journalEntry = note?.entry ?? (fragment ? {
           title: fragment.title, text: fragment.text, category: 'Family Fragments' as const, clueId,
         } : undefined);
         return {
           kind: cluePresentationKind(clueId),
           title: clueId === 'keepers-records' ? 'What Remains'
             : cluePresentationKind(clueId) === 'fragment' ? 'FAMILY FRAGMENT DISCOVERED' : note?.entry.title ?? pretty(clueId),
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
      if (enemy || player) setDamageFeedback({ enemy, player, id: Date.now() });
      if (action === 'item' && itemId) {
        showItemUse(itemId);
      }
      const defeated = next.defeatedMonsters.find(id => !game.defeatedMonsters.includes(id));
      if (defeated && next.phase === 'playing') setVictory(`${defeatNarrative(defeated)}\n\n+100 HOUSE SCORE`);
      if (game.combat?.enemyPhase === 'human' && next.combat?.enemyPhase === 'demon') setTransformation(true);
      if (next.phase === 'ending') setEndingStage(0);
    }, { combatAction: action });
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
    if (transitionLocked.current || discoveryDialog || transformation) return;
    setBattleRunning(true);
    takeCombatAction('attack');
  };
  const drinkPotion = (id: string) => {
    if (!game || transitionLocked.current) return;
    setBattleRunning(false);
    const next = usePotion(game, id);
    applyResult(game, next, next.phase === 'dead' ? undefined : {
      kind: 'examine', title: 'THE VIAL REVEALS ITSELF', itemId: id, story: next.lastEvent?.message ?? '',
    }, () => showItemUse(id));
  };
  const listen = () => {
    if (!game || transitionLocked.current) return;
    const next = {
      ...game,
      whisper: getRandomWhisper(game) || 'The walls have nothing to say.',
      whisperCount: game.whisperCount + 1,
    };
    persist(next);
    setWhisperHighlighted(true);
    window.setTimeout(() => setWhisperHighlighted(false), 1300);
  };
  const advanceVision = () => {
    if (!game) return;
    const next = advanceMysteriousVision(game);
    if (next === game) return;
    persist(next);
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
            <div className="eyebrow"><span className="red-dot" /> A story that remembers you</div>
            <h1>The house<br />is <em>awake.</em></h1>
            <p className="title-deck">The storm has sealed every door but one.<br />Your family name is already inside.</p>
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
            <img className="title-manor-image" src={artForRoom('front-gate')} alt="Blackthorn Manor beyond the iron gate" />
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
          <p className="ending-copy">{trueEnding ? 'The diary ink fades. The family portraits lower their eyes, and the manor waits for you to speak.' : 'The Blackthorn blade finds its mark. You escape before dawn as the clouds part over the hill.'}</p>
          {game.lastCombatDialogue && <p className="ending-copy defeat-narrative">{defeatNarrative('lord-blackthorn')}</p>}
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
          <button className="primary-button" onClick={() => { const next = restartGame(game.username); setGame(next); saveGame(next); setEndingStage(0); setScreen('play'); }}>Begin another history <ArrowRight size={17} /></button>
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
        <button className="primary-button" onClick={() => { const next = restartGame(game.username); setGame(next); saveGame(next); setPanel(null); }}>Begin another history <ArrowRight size={17} /></button>
        <button className="text-action centered" onClick={() => { setScreen('title'); setLeaderboard(getLeaderboard()); }}>Return to the threshold</button>
      </main>
    );
  }

  if (game.phase === 'combat' && game.combat && monster) {
    return (
        <main aria-busy={Boolean(fearTransition || defeatStage)} data-defeat-stage={defeatStage ?? undefined} className={`combat-screen fear-level-${game.fear} ${defeatStage ? `enemy-defeat-${defeatStage}` : ''} ${itemImpact ? `impact-${itemImpact}` : ''}`}>
        <header className="game-top">
          <button className="wordmark" onClick={() => !transitionLocked.current && setScreen('title')}><span className="brand-mark small">B</span> BLACKTHORN <i>MANOR</i></button>
          <span className="top-status"><span className="red-dot" /> THE HOUSE TURNS HOSTILE</span>
          <div className="top-actions"><button onClick={() => setSoundEnabled(value => !value)} aria-label={soundEnabled ? 'Mute audio cues' : 'Enable audio cues'}>{soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}<span>Sound</span></button><button onClick={save} aria-label="Save game"><Save size={16} /><span>Save</span></button><button onClick={load} aria-label="Load save"><BookOpen size={16} /><span>Load</span></button><button onClick={restart} aria-label="Restart"><ArrowLeft size={16} /><span>Restart</span></button></div>
        </header>
        <div className="combat-layout">
          <section className="combat-art">
            <div className={`combat-portrait ${damageFeedback?.enemy ? 'enemy-damage-shudder' : ''}`}><MonsterArt id={monster.id} name={monster.name} demonPhase={game.combat.enemyPhase === 'demon'} /></div>
            <div className="combat-art-shade" />
            <div className="monster-title"><span>YOU ARE NOT ALONE · ROUND {game.combat.round + 1}</span><h1>{monster.name}</h1><p>{monster.description}</p></div>
            <div className="combat-art-footer"><span>CONFRONTATION / {room.title.toUpperCase()}</span><span>{game.combat.enemyPhase === 'demon' ? 'THE SECOND FORM' : 'DO NOT LOOK AWAY'}</span></div>
          </section>
          <section className="combat-controls" inert={Boolean(defeatStage)}>
            <CombatControls game={game} running={battleRunning} guided={guidance.combat === 'active'} feedback={damageFeedback} onAttack={startBattle}
              onPause={() => setBattleRunning(false)} onItem={id => takeCombatAction('item', id)} onFlee={() => takeCombatAction('flee')} />
          </section>
        </div>
        {victory && <div className="victory-backdrop"><section className="victory-card" role="dialog" aria-modal="true" aria-label="Enemy defeated" onKeyDown={event => { if (event.key === 'Tab') { event.preventDefault(); victoryButton.current?.focus(); } }}><span className="eyebrow">THE ROOM HOLDS ITS BREATH</span><h2>It is over.</h2><p>{victory}</p><button ref={victoryButton} className="primary-button" onClick={() => setVictory('')}>Return to the room <ArrowRight size={16} /></button></section></div>}
        {transformation && <div className="transformation-backdrop"><section className="transformation-card"><img src={artForMonster('lord-blackthorn', true)} alt="Lord Blackthorn transformed into his demon form" /><div><span className="eyebrow">THE HUMAN SHAPE BREAKS</span><h2>The eye at his throat opens.</h2><p>{combatDialogue('lord-blackthorn', 'demon', 'start')}</p><button className="primary-button" onClick={() => { setTransformation(false); setBattleRunning(true); }}>Continue Battle <ArrowRight size={16} /></button></div></section></div>}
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

  const items = game.inventory.map(id => getDisplayItem(game, id)).filter((item): item is NonNullable<typeof item> => Boolean(item));
  const locks = knownLocks(game);
  const activeScene = investigation && game.phase === 'playing' ? INVESTIGATIONS.find(scene => scene.id === investigation && scene.roomId === game.roomId) : undefined;
  const roomScenes = investigationsForRoom(room.id).filter(scene => !scene.replaceChoiceId);
  const journal = Object.entries(game.journalEntries ?? {});
  const familyClues = game.clues.filter(isFamilyFragmentClue);
  const fragmentDetails = (id: string) => getAuthoredFamilyFragmentMemoranda(id)
    ?? journal.find(([, entry]) => entry.category === 'Family Fragments' && (entry.clueId === id || entry.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') === id))?.[1];
  return (<>
    <main inert={Boolean(activeScene)} aria-hidden={activeScene ? true : undefined} aria-busy={Boolean(fearTransition || luckTransition)} className={`game-screen fear-level-${game.fear}`}>
      <header className="game-top">
        <button className="wordmark" onClick={() => !transitionLocked.current && setScreen('title')}><span className="brand-mark small">B</span> BLACKTHORN <i>MANOR</i></button>
        <div className="chapter-mark"><span>THE INHERITANCE</span><b>·</b><span>{room.title.toUpperCase()}</span></div>
        <div className="top-actions"><button onClick={() => setSoundEnabled(value => !value)} aria-label={soundEnabled ? 'Mute audio cues' : 'Enable audio cues'}>{soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}<span>Sound</span></button><button onClick={save} aria-label="Save progress"><Save size={16} /><span>Save</span></button><button onClick={load} aria-label="Load saved game"><BookOpen size={16} /><span>Load</span></button><button onClick={restart} aria-label="Restart story"><ArrowLeft size={16} /><span>Restart</span></button></div>
      </header>
      <div className="game-grid">
        <aside className="character-rail">
          <div className="rail-heading"><span>THE HEIR</span><span className="tiny-rule" /></div>
          <div className="heir-initial">{game.username.slice(0, 1).toUpperCase()}</div><h2>{game.username}</h2><p className="heir-kicker">RETURNED BLOODLINE</p>
          <div className="stat-block" {...tooltip(TOOLTIPS.stamina)} tabIndex={0}><div className="stat-label"><span><Heart size={14} /> STAMINA</span><b>{game.stamina} / {game.maxStamina ?? 25}</b></div><div className="pip-row">{Array.from({ length: Math.ceil((game.maxStamina ?? 25) / 2.5) }, (_, index) => <i className={index < Math.ceil(game.stamina / ((game.maxStamina ?? 25) / Math.ceil((game.maxStamina ?? 25) / 2.5))) ? 'pip filled' : 'pip'} key={index} />)}</div></div>
          <div className="stat-block" {...tooltip(TOOLTIPS.skill)} tabIndex={0}><div className="stat-label"><span><Swords size={14} /> SKILL</span><b>{game.skill} / {game.maxSkill ?? 10}</b></div><div className="strength-dash"><i style={{ width: `${Math.min(100, (game.skill / (game.maxSkill ?? 10)) * 100)}%` }} /></div></div>
          <div className="stat-block" {...tooltip(TOOLTIPS.luck)} tabIndex={0}><div className="stat-label"><span><Sparkles size={14} /> LUCK</span><b>{game.luck}</b></div><div className="strength-dash luck-track"><i style={{ width: `${Math.min(100, game.luck * 10)}%` }} /></div></div>
          <div className="stat-block score-stat" {...tooltip(TOOLTIPS.score)} tabIndex={0}><div className="stat-label"><span>HOUSE SCORE</span><b>{game.score.toLocaleString()}</b></div></div>
           <FearCandles fear={game.fear} />
          <div className="rail-counts">{room.id !== 'mysterious-room' && <button onClick={() => openPanel('map')}><Compass size={15} /><span>AREAS EXPLORED</span><b>{new Set(game.visitedRooms).size}</b></button>}<div className="rail-info"><Swords size={15} /><span>ENEMIES DEFEATED</span><b>{game.defeatedMonsters.length}</b></div><button onClick={() => setPanel('achievements')}><BadgeCheck size={15} /><span>Achievements</span><b>{game.achievements.length}</b></button><button {...tooltip(TOOLTIPS.testLuck)} onClick={useLuck}><Sparkles size={15} /><span>Test luck</span><b>{game.luck}</b></button></div>
        </aside>

        <section className="story-column">
          <div className="room-image"><RoomArt key={room.id} id={room.id} /><div className="room-image-overlay" /><div className="room-image-label"><span>BLACKTHORN ESTATE</span><span>—</span><span>{room.atmosphere.toUpperCase()}</span></div>{room.id !== 'mysterious-room' && <button className={`map-trigger ${!guidance.mapOpened ? 'guidance-glow' : ''}`} title={!guidance.mapOpened ? 'Interactive Map' : undefined} onClick={() => openPanel('map')}><Map size={15} /> Manor map</button>}</div>
          <article className="story-card">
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
            <div className="story-actions">{room.id !== 'mysterious-room' && <button {...tooltip(TOOLTIPS.rooms)} onClick={() => openPanel('map')}><Compass size={15} /> Find another room</button>}<button {...tooltip(TOOLTIPS.listen)} onClick={listen}><Volume2 size={15} /> Listen to the walls</button><button {...tooltip(TOOLTIPS.testLuck)} onClick={useLuck}><Sparkles size={15} /> Test your luck</button><button onClick={() => setSoundEnabled(value => !value)}>{soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />} Sound {soundEnabled ? 'on' : 'off'}</button></div>
          </article>
        </section>

        <aside className="right-rail">
          <Relics inventory={game.inventory} />
          <div className="map-card map-zoom-anchor"><div className={`map-zoom-surface ${mapOverflowPreviewOpen ? 'overflow-active' : ''}`}><div className="rail-heading"><span>INTERACTIVE MAP</span><span className="tiny-rule" /></div><div className="map-frame" style={{ height: MAP_FRAME_HEIGHT }}><div className="mini-map" ref={miniMapRef}>
            {mapConnectorLayout && <svg className="map-connectors" aria-hidden="true" viewBox={`0 0 ${mapConnectorLayout.width} ${mapConnectorLayout.height}`} preserveAspectRatio="none">
              {mapConnectorLayout.lines.map(line => <line key={line.id} x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} className={line.visited ? 'visited' : 'unexplored'} />)}
            </svg>}
            <div className="map-room map-room-main active" title={miniMapTooltip(room.id, room.id, true)}><span>{room.title.toUpperCase()}</span>{locks.some(lock => lock.roomId === room.id) && <KeyRound className="map-lock" size={10} aria-label="Known locked interaction" />}</div>
            {mapRooms.map((target, index) => {
              const discovered = game.visitedRooms.includes(target.id);
              const known = isMapDrawerRoomDiscovered(game, target.id);
              const concealed = HIDDEN_ROOM_IDS.has(target.id) && !known;
              const collapsed = (game.collapsedRooms ?? []).includes(target.id);
              return <button key={target.id} data-room-id={target.id} disabled={!isExitAvailable(game, target.id)} aria-label={collapsed ? `${target.title}, collapsed` : concealed ? 'Hidden room' : undefined} className={`map-room map-node node-${index} ${discovered ? 'visited' : 'unexplored'} ${known && !discovered ? 'revealed' : ''} ${concealed ? 'hidden-room' : ''} ${collapsed ? 'collapsed' : ''}`} onClick={() => moveTo(target.id)} title={miniMapTooltip(target.id, room.id, known)}>{known ? target.title.toUpperCase() : 'UNKNOWN'}{concealed && <EyeOff className="map-hidden-icon" size={10} aria-label="Hidden room" />}{collapsed && <Ban className="map-collapsed-icon" size={11} aria-label="Collapsed room" />}{locks.some(lock => lock.roomId === target.id) && <KeyRound className="map-lock" size={10} aria-label="Known locked interaction" />}</button>;
            })}
          </div>
          {additionalMapRooms.length > 0 && <div className="map-exit-preview" role="group" tabIndex={0} aria-label={`${additionalMapRooms.length} additional exits`} aria-live="polite"
            onMouseEnter={() => setMapOverflowPreviewOpen(true)}
            onMouseLeave={() => setMapOverflowPreviewOpen(false)}
            onClick={event => {
              if (window.matchMedia('(hover: none)').matches && (event.target as HTMLElement).closest('.map-more-label')) {
                setMapOverflowPreviewOpen(true);
              }
            }}
            onFocus={() => setMapOverflowPreviewOpen(true)}
            onBlur={event => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setMapOverflowPreviewOpen(false);
            }}>
            <span className="map-more-label" aria-hidden="true"><span>+{additionalMapRooms.length} More</span></span>
            {mapOverflowPreviewOpen && <div className="map-overflow-list" aria-label="Additional connected rooms" style={{ gridTemplateColumns: `repeat(${Math.min(OVERFLOW_ROOM_COLUMNS, additionalMapRooms.length)}, 56px)` }}>
              {additionalMapRooms.map(target => {
                const visited = game.visitedRooms.includes(target.id);
                const known = isMapDrawerRoomDiscovered(game, target.id);
                const concealed = HIDDEN_ROOM_IDS.has(target.id) && !known;
                const collapsed = (game.collapsedRooms ?? []).includes(target.id);
                return <button key={target.id} disabled={!isExitAvailable(game, target.id)} aria-label={collapsed ? `${target.title}, collapsed` : concealed ? 'Hidden room' : undefined} className={`map-room map-node map-overflow-room ${visited ? 'visited' : 'unexplored'} ${known && !visited ? 'revealed' : ''} ${concealed ? 'hidden-room' : ''} ${collapsed ? 'collapsed' : ''}`} onClick={() => moveTo(target.id)} title={miniMapTooltip(target.id, room.id, known)}>
                  {known ? target.title.toUpperCase() : 'UNKNOWN'}{concealed && <EyeOff className="map-hidden-icon" size={10} aria-label="Hidden room" />}{collapsed && <Ban className="map-collapsed-icon" size={11} aria-label="Collapsed room" />}{locks.some(lock => lock.roomId === target.id) && <KeyRound className="map-lock" size={10} aria-label="Known locked interaction" />}
                </button>;
              })}
            </div>}
          </div>}</div>
          {room.id !== 'mysterious-room' && <button className="map-open" onClick={() => openPanel('map')}><span className="map-open-label">Open full map</span><ArrowRight size={14} /></button>}</div></div>
          <div className="side-section"><div className="side-heading"><span>POCKETS ({items.length})</span><button className={game.pocketsNewItemIds?.length ? 'pockets-unread' : ''} aria-label="Open Items" onClick={() => openPanel('inventory')}>ITEMS</button></div>{items.length ? <ul className="pocket-list">{items.slice(0, 4).map(item => <li key={item.id}>{item.name}</li>)}</ul> : <p className="side-empty">Nothing but the name you came with.</p>}</div>
          <div className="side-section"><div className="side-heading"><span>FRAGMENTS ({familyClues.length})</span><button className={game.memorandaUnread && Boolean(game.memorandaNewEntryIds?.length) ? 'memoranda-unread' : ''} aria-label={game.memorandaUnread && Boolean(game.memorandaNewEntryIds?.length) ? 'Open Memoranda — unread journal' : 'Open Memoranda'} onClick={() => openPanel('clues')}>MEMORANDA</button></div>{familyClues.length ? familyClues.slice(0, 2).map(clue => <div className="clue-row" key={clue}><span className="clue-mark" /><span>{fragmentDetails(clue)?.title ?? pretty(clue)}</span></div>) : <p className="side-empty">The family story is still obscured.</p>}</div>
          <div className={`whisper-note ${whisperHighlighted ? 'whisper-note-highlighted' : ''}`} aria-live="polite"><span>THE HOUSE WHISPERS</span><p>“{game.whisper || 'The house is listening.'}”</p><span className="whisper-byline">— THE HOUSE</span></div>
        </aside>
      </div>

      <nav className="mobile-tools" aria-label="Game tools">{room.id !== 'mysterious-room' && <button className={!guidance.mapOpened ? 'guidance-glow' : ''} title={!guidance.mapOpened ? 'Interactive Map' : undefined} onClick={() => openPanel('map')}><Map /><span>Map</span></button>}<button className={game.pocketsNewItemIds?.length ? 'pockets-unread' : ''} aria-label={game.pocketsNewItemIds?.length ? 'Open Pockets — new item' : 'Open Pockets'} onClick={() => openPanel('inventory')}><KeyRound /><span>Items</span></button><button className={game.memorandaUnread && Boolean(game.memorandaNewEntryIds?.length) ? 'memoranda-unread' : ''} aria-label={game.memorandaUnread && Boolean(game.memorandaNewEntryIds?.length) ? 'Open Memoranda — unread journal' : 'Open Memoranda'} onClick={() => openPanel('clues')}><BookOpen /><span>Clues</span></button><button onClick={() => setPanel('achievements')}><BadgeCheck /><span>Deeds</span></button><button onClick={useLuck}><Sparkles /><span>Luck</span></button></nav>
       {panel && <div className="panel-backdrop" onClick={closePanel}><section className="side-panel" role="dialog" aria-modal="true" aria-label={panel === 'map' ? 'The manor map' : panel === 'inventory' ? 'Inventory' : panel === 'clues' ? 'Memoranda' : 'Achievements'} onClick={event => event.stopPropagation()}><header><span>{panel === 'map' ? 'THE MANOR MAP' : panel === 'inventory' ? 'WHAT YOU CARRY' : panel === 'clues' ? 'MEMORANDA' : 'DEEDS THE HOUSE REMEMBERS'}</span><button onClick={closePanel} aria-label="Close panel"><X /></button></header>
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
                  const collapsed = (game.collapsedRooms ?? []).includes(entry.id);
                  return <button key={entry.id} disabled={!available && !current} className={`full-map-room ${visited ? 'visited' : ''} ${current ? 'here' : ''} ${collapsed ? 'collapsed' : ''}`} onClick={() => current ? closePanel() : moveTo(entry.id)}><b>{entry.title}{collapsed ? <Ban size={13} aria-label="Collapsed" style={{ marginLeft: 8 }} /> : locks.some(lock => lock.roomId === entry.id) && <KeyRound size={13} aria-label="Known locked interaction" style={{ marginLeft: 8 }} />}</b><small>{current ? 'YOU ARE HERE' : collapsed ? 'COLLAPSED' : available ? 'PASSAGE OPEN' : visited ? 'NO OPEN PASSAGE' : discovered ? 'PASSAGE FOUND' : 'UNREVEALED'}</small></button>;
                })}
              </div>
            </section>;
          })}{(mapDrawer.unmappedExits.length > 0 || mapDrawer.unmappedCurrentRoom) && <section className="full-map-group full-map-unmapped" aria-labelledby="map-unmapped-title">
            <h2 id="map-unmapped-title" className="full-map-group-title">Unmapped passages</h2>
            {mapDrawer.unmappedCurrentRoom && <div className="full-map-room here"><b>Unmapped location</b><small>YOU ARE HERE</small></div>}
            {mapDrawer.unmappedExits.map((exit, index) => <button key={exit.id} className="full-map-room" aria-label={`Enter unmapped passage ${index + 1}`} onClick={() => moveTo(exit.id)}><b>Unmapped passage</b><small>PASSAGE OPEN</small></button>)}
          </section>}</div> : panel === 'inventory' ? <div className="panel-items inventory-items">{items.length ? items.map(item => {
           const legendary = ['blackthorn-dagger', 'red-gem', 'family-seal-ring', 'ancient-diary'].includes(item.id);
           const charges = game.itemCharges[item.id];
           const used = !legendary && (item.id === 'matchbox' || item.id === 'rusty-revolver'
             ? (charges ?? (item.id === 'matchbox' ? 7 : 1)) <= 0
             : game.usedItems.includes(item.id));
           const chargeText = item.id.endsWith('-potion') ? (charges === 0 ? 'Empty vial' : 'One sealed dose') : item.id === 'matchbox' ? `${charges ?? 7} matches remain` : item.id === 'rusty-revolver' ? `${charges ?? 1} round${charges === 1 ? '' : 's'} remain` : '';
           const description = item.id === 'matchbox' ? `${charges ?? 7} dry matches remain.` : item.id === 'rusty-revolver' && used ? 'The single chamber is empty.' : item.description;
            const isNew = game.pocketsNewItemIds?.includes(item.id) ?? false;
            return <article key={item.id} className={`inventory-item ${used ? 'used' : ''} ${legendary ? 'legendary-item' : ''} ${isNew ? 'inventory-item-new' : ''}`}><div className="inventory-art"><ItemArt id={item.id} /></div><div><b>{item.name}</b>{isNew && <small className="new-item-stamp">NEW</small>}<p>{description}</p>{chargeText && <small className="item-charge">{chargeText}</small>}{used && <small className="used-stamp">USED</small>}{legendary && <small className="legendary-stamp">LEGENDARY</small>}<button className="inventory-examine" aria-label={`Examine ${item.name}`} onClick={() => setDiscoveryDialog({ kind: 'examine', title: 'WHAT YOU CARRY', story: description, itemId: item.id })}>Examine <Eye size={12} /></button>{item.id.endsWith('-potion') && <button className="inventory-examine" disabled={charges === 0} onClick={() => drinkPotion(item.id)}>Use potion</button>}</div></article>;
          }) : <div className="panel-empty">Your pockets are empty.<br />The house has not offered anything yet.</div>}</div> : panel === 'clues' ? <Memoranda
           fragments={game.clues.filter(isFamilyFragmentClue).map(id => ({ id, title: fragmentDetails(id)?.title ?? pretty(id), subtitle: fragmentDetails(id)?.subtitle, text: fragmentDetails(id)?.text ?? (game.discoveries.length ? 'A fragment preserved from this visit to Blackthorn Manor.' : 'A trace in the family history.') }))}
            notes={journal.filter(([, entry]) => entry.category === 'Investigation Notes' && !isRetiredMemorandaEntry(entry)).map(([id, entry]) => ({ id, title: entry.title, subtitle: entry.subtitle, text: entry.text }))}
            unreadEntryIds={game.memorandaNewEntryIds ?? []}
            onReadEntries={markMemorandaEntriesRead}
        /> : <div className="panel-items">{['manor-explorer', 'ghost-hunter', 'fortunes-favorite', 'fearless', 'true-heir', 'blackthorn-slayer'].map(id => <article key={id} className={game.achievements.includes(id) ? 'earned-achievement' : 'locked-achievement'}><BadgeCheck /><div><b>{pretty(id)}</b><p>{game.achievements.includes(id) ? 'The House has marked this deed.' : 'The House has not yet been forced to remember this.'}</p></div></article>)}</div>}
      </section></div>}
      {victory && <div className="victory-backdrop"><section className="victory-card" role="dialog" aria-modal="true" aria-label="Enemy defeated" onKeyDown={event => { if (event.key === 'Tab') { event.preventDefault(); victoryButton.current?.focus(); } }}><span className="eyebrow">THE ROOM HOLDS ITS BREATH</span><h2>It is over.</h2><p>{victory}</p><button ref={victoryButton} className="primary-button" onClick={() => setVictory('')}>Return to the room <ArrowRight size={16} /></button></section></div>}
      {itemUseVisual}
    </main>
    {activeScene && <InvestigationLayer key={activeScene.id} game={game} scene={activeScene} onInvestigate={investigateHotspot} onExited={closeInvestigation} blocked={Boolean(discoveryDialog || fearTransition || luckTransition)} />}
    {discoveryDialog && !victory && <DiscoveryOverlay game={game} dialog={discoveryDialog} guided={discoveryGuided} onClose={closeDiscovery} fading={luckTransition} />}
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

function FearCandles({ fear }: { fear: number }) {
  return <div className={`fear-card fear-tension-${fear >= 7 ? 'high' : fear >= 4 ? 'rising' : 'low'}`} {...tooltip(TOOLTIPS.fear)} tabIndex={0} aria-label={`Fear ${fear} of 10`}>
    <div className="fear-caption"><span>FEAR</span><span>{fear} / 10</span></div>
    <div className="fear-candles" role="img" aria-label={`${10 - fear} of 10 candle flames remain`}>
      {Array.from({ length: 10 }, (_, index) => <span key={index} style={{ '--candle-index': index } as React.CSSProperties} className={`candle-slot ${index < 10 - fear ? 'lit' : 'extinguished'}`}><i /><b className="wax-drips" /></span>)}
    </div>
    <p>{fear >= 9 ? 'One fragile light remains.' : fear >= 7 ? 'A heartbeat answers yours.' : fear >= 4 ? 'The walls draw closer.' : 'Ten flames stand between you and the dark.'}</p>
  </div>;
}

function MonsterArt({ id, name, demonPhase = false }: { id: string; name: string; demonPhase?: boolean }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [id, demonPhase]);
  const src = artForMonster(id, demonPhase);
  if (src && !failed) return <img className="monster-art-img" src={src} onError={() => setFailed(true)} alt={name} />;
  return <div className="monster-placeholder"><div className="monster-silhouette"><i /><b /><span /></div><div className="placeholder-ornament">✦</div></div>;
}
