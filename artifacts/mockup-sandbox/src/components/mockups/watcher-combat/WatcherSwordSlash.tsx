import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Heart, RotateCcw, Sparkles, Swords } from 'lucide-react';
import './WatcherSwordSlash.css';

type Phase = 'idle' | 'lunge' | 'hold' | 'slash' | 'impact' | 'recover';

const WATCHER_TIMING = {
  idle: 400,
  lunge: 300,
  hold: 150,
  slash: 700,
  impact: 200,
  recover: 250,
} as const;

const WATCHER_TOTAL_MS = Object.values(WATCHER_TIMING).reduce((total, duration) => total + duration, 0);

const PHASES: { id: Phase; name: string; detail: string }[] = [
  { id: 'idle', name: 'Idle', detail: `${WATCHER_TIMING.idle} ms · The Watcher waits in the hush before striking.` },
  { id: 'lunge', name: 'Forward lunge', detail: `${WATCHER_TIMING.lunge} ms · One large slash sweeps across the scene.` },
  { id: 'hold', name: 'Anticipation hold', detail: `${WATCHER_TIMING.hold} ms · The second strike hangs for a beat.` },
  { id: 'slash', name: 'Void slash', detail: `${WATCHER_TIMING.slash.toLocaleString()} ms · The void cut radiates, then dissipates.` },
  { id: 'impact', name: 'Impact', detail: `${WATCHER_TIMING.impact} ms · A 6–7 px shake and damage flash mark the hit.` },
  { id: 'recover', name: 'Recover', detail: `${WATCHER_TIMING.recover} ms · The Watcher settles back to idle.` },
];

export function WatcherSwordSlash() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [playing, setPlaying] = useState(false);
  const [shakeVisible, setShakeVisible] = useState(false);
  const [damageVisible, setDamageVisible] = useState(false);
  const [runId, setRunId] = useState(0);
  const timers = useRef<number[]>([]);
  const userStarted = useRef(false);

  const clearTimers = useCallback(() => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
  }, []);

  const resetSequence = useCallback(() => {
    userStarted.current = true;
    clearTimers();
    setPhase('idle');
    setPlaying(false);
    setShakeVisible(false);
    setDamageVisible(false);
  }, [clearTimers]);

  const playSequence = useCallback(() => {
    userStarted.current = true;
    clearTimers();
    setRunId(id => id + 1);
    setPlaying(true);
    setPhase('idle');
    setShakeVisible(false);
    setDamageVisible(false);
    const lungeAt = WATCHER_TIMING.idle;
    const holdAt = lungeAt + WATCHER_TIMING.lunge;
    const slashAt = holdAt + WATCHER_TIMING.hold;
    const impactAt = slashAt + WATCHER_TIMING.slash;
    const recoverAt = impactAt + WATCHER_TIMING.impact;
    timers.current = [
      window.setTimeout(() => {
        setPhase('lunge');
      }, lungeAt),
      window.setTimeout(() => {
        setPhase('hold');
      }, holdAt),
      window.setTimeout(() => {
        setPhase('slash');
      }, slashAt),
      window.setTimeout(() => {
        setPhase('impact');
        setShakeVisible(true);
        setDamageVisible(true);
      }, impactAt),
      window.setTimeout(() => {
        setPhase('recover');
        setShakeVisible(false);
        setDamageVisible(false);
      }, recoverAt),
      window.setTimeout(() => {
        setPhase('idle');
        setPlaying(false);
      }, WATCHER_TOTAL_MS),
    ];
  }, [clearTimers]);

  useEffect(() => {
    const autoplay = window.setTimeout(() => {
      if (!userStarted.current) playSequence();
    }, 100);
    return () => {
      window.clearTimeout(autoplay);
      clearTimers();
    };
  }, [clearTimers, playSequence]);

  const stepIndex = PHASES.findIndex(item => item.id === phase);
  const currentPhase = PHASES[stepIndex];
  const lunging = ['lunge', 'hold', 'slash', 'impact'].includes(phase);

  return (
    <main className="watcher-proto">
      <header className="watcher-proto-header">
        <div>
          <span className="watcher-eyebrow">BLACKTHORN MANOR · BATTLE SCENE 2.0</span>
          <h1>The Watcher <span>— Sword Slash Test</span></h1>
        </div>
        <div className={`watcher-phase-chip is-${phase}`} role="status" aria-live="polite">
          <i /> {phase.replace('-', ' ').toUpperCase()}
        </div>
      </header>

      <div className="watcher-battle-layout">
        <aside className="watcher-player-rail" aria-label="Player status preview">
          <div className="watcher-section-heading"><span>THE HEIR</span><i /></div>
          <div className="watcher-heir-mark">H</div>
          <h2>The Heir</h2>
          <p className="watcher-rail-subtitle">RETURNED BLOODLINE</p>

          <div className="watcher-stat">
            <div><span><Heart size={13} /> STAMINA</span><b>18 / 25</b></div>
            <div className="watcher-stat-track"><i style={{ width: '72%' }} /></div>
          </div>
          <div className="watcher-stat">
            <div><span><Swords size={13} /> SKILL</span><b>7 / 10</b></div>
            <div className="watcher-stat-track watcher-skill-track"><i style={{ width: '70%' }} /></div>
          </div>
          <div className="watcher-fear">
            <div><span>FEAR</span><b>4 / 10</b></div>
            <div className="watcher-fear-pips" aria-label="Fear level four of ten">
              {Array.from({ length: 10 }, (_, index) => <i key={index} className={index < 4 ? 'filled' : ''} />)}
            </div>
            <p>The candle holds.</p>
          </div>
        </aside>

        <section className={`watcher-stage ${shakeVisible ? 'is-shaking' : ''}`} aria-label="Watcher combat stage">
          <div className={`watcher-art-layer ${lunging ? 'is-lunging' : ''} ${phase === 'recover' ? 'is-recovering' : ''}`}>
            <img
              className="watcher-existing-art"
              src="/__mockup/images/watcher-sword-slash-figure.webp"
              alt="The Watcher's existing in-game illustration, standing with a sword in the ruined hall"
            />
          </div>
          {phase === 'lunge' && (
            <img
              className="watcher-slash-effect watcher-slash-one"
              src="/__mockup/images/watcher-sword-slash1.png"
              alt=""
              aria-hidden="true"
            />
          )}
          {phase === 'hold' && (
            <img
              className="watcher-slash-effect watcher-slash-two"
              src="/__mockup/images/watcher-sword-slash2.png"
              alt=""
              aria-hidden="true"
            />
          )}
          {phase === 'slash' && (
            <>
              <div className="watcher-void-radiance" aria-hidden="true" />
              <img
                className="watcher-slash-effect watcher-slash-three"
                src="/__mockup/images/watcher-sword-slash3.png"
                alt=""
                aria-hidden="true"
              />
            </>
          )}
          {damageVisible && <div className="watcher-damage-flash" aria-hidden="true" />}
          <div className="watcher-vignette" aria-hidden="true" />

          <div className="watcher-stage-label">
            <span>THE ORIGINAL MANOR</span>
            <span><i /> EXISTING MONSTER ART</span>
          </div>
          <div className="watcher-title">
            <span>THE WATCHER</span>
            <div className="watcher-health-track"><i /></div>
            <b>15 <small>/ 15</small></b>
          </div>
          <div className="watcher-caption" key={`${phase}-${runId}`}>
            {phase === 'idle' && 'It waits with the blade lowered.'}
            {phase === 'lunge' && 'The Watcher surges forward, blade sweeping.'}
            {phase === 'hold' && 'The strike hangs—only for a beat.'}
            {phase === 'slash' && 'The void cut radiates, then thins into darkness.'}
            {phase === 'impact' && 'The blow lands.'}
            {phase === 'recover' && 'The Watcher draws back.'}
          </div>
        </section>

        <aside className="watcher-sequence-panel">
          <div className="watcher-section-heading"><span>ATTACK SEQUENCE</span><i /></div>
          <h2>{currentPhase.name}</h2>
          <p className="watcher-phase-description">{currentPhase.detail}</p>

          <ol className="watcher-phase-list" aria-label="Attack phases">
            {PHASES.map((item, index) => (
              <li key={item.id} className={`${index === stepIndex ? 'active' : ''} ${index < stepIndex ? 'complete' : ''}`}>
                <span>{String(index + 1).padStart(2, '0')}</span>
                <b>{item.name}</b>
                {index === stepIndex && <i aria-hidden="true" />}
              </li>
            ))}
          </ol>

          <button className="watcher-replay-button" type="button" onClick={playSequence} disabled={playing}>
            <Sparkles size={15} /> {playing ? 'SEQUENCE RUNNING' : 'REPLAY ATTACK'}
          </button>
          <button className="watcher-reset-button" type="button" onClick={resetSequence}>
            <RotateCcw size={13} /> Reset to idle
          </button>

          <div className="watcher-test-note">
            <div className="watcher-note-heading"><span>COMBAT TRIGGER ODDS</span><span>APPROVED</span></div>
            <p>One outcome per attack. Full sequence for special or critical; brief cue for standard.</p>
            <div className="watcher-trigger-rates" aria-label="Approved attack type chances per enemy attack">
              <div><span>Standard</span><b>75%</b></div>
              <div className="is-special"><span>Special</span><b>20%</b></div>
              <div className="is-critical"><span>Critical</span><b>5%</b></div>
            </div>
            <div className="watcher-note-footer"><ArrowRight size={12} /> Engine integration pending.</div>
          </div>
        </aside>
      </div>

      <footer className="watcher-proto-footer">
        <span>ATTACK MOTION APPLIED TO EXISTING IMAGE LAYER</span>
        <span>TOTAL {(WATCHER_TOTAL_MS / 1000).toFixed(1)} S · VOID SLASH {(WATCHER_TIMING.slash / 1000).toFixed(1)} S</span>
      </footer>
    </main>
  );
}
