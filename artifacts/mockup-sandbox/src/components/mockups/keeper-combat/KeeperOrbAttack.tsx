import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Heart, RotateCcw, Sparkles, Swords } from 'lucide-react';
import './_group.css';
import './KeeperOrbAttack.css';

type Phase = 'idle' | 'charge' | 'build' | 'peak' | 'release' | 'reset';

const STEPS: { id: Phase; title: string; description: string }[] = [
  { id: 'idle', title: 'Idle', description: 'The Keeper holds position. No energy is visible.' },
  { id: 'charge', title: 'Charge', description: 'A violet orb gathers just above the open tome.' },
  { id: 'build', title: 'Build', description: 'A brief, softened swell gathers around the orb.' },
  { id: 'peak', title: 'Peak', description: 'The fully formed orb holds for a beat before the strike.' },
  { id: 'release', title: 'Release', description: 'A panel-filling burst collapses into the launched projectile.' },
  { id: 'reset', title: 'Reset', description: 'The overlays clear and the Keeper returns to idle.' },
];

const TIMING = {
  charge: 784,
  build: 1580,
  peak: 350,
  release: 980,
  reset: 520,
} as const;

const PHASE_MARKS = {
  build: TIMING.charge,
  peak: TIMING.charge + TIMING.build,
  release: TIMING.charge + TIMING.build + TIMING.peak,
  reset: TIMING.charge + TIMING.build + TIMING.peak + TIMING.release,
  idle: TIMING.charge + TIMING.build + TIMING.peak + TIMING.release + TIMING.reset,
} as const;

const ORB = {
  charge: '/__mockup/images/keeper-fire-charge.png',
  swirl: '/__mockup/images/keeper-fire-swirl.png',
  burst: '/__mockup/images/keeper-fire-burst.png',
};

export function KeeperOrbAttack() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [playing, setPlaying] = useState(false);
  const [runId, setRunId] = useState(0);
  const [projectileVisible, setProjectileVisible] = useState(false);
  const timers = useRef<number[]>([]);
  const userStarted = useRef(false);

  const clearTimers = useCallback(() => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
  }, []);

  const playSequence = useCallback(() => {
    userStarted.current = true;
    clearTimers();
    setRunId(id => id + 1);
    setPlaying(true);
    setPhase('charge');
    timers.current = [
      window.setTimeout(() => setPhase('build'), PHASE_MARKS.build),
      window.setTimeout(() => setPhase('peak'), PHASE_MARKS.peak),
      window.setTimeout(() => setPhase('release'), PHASE_MARKS.release),
      window.setTimeout(() => setPhase('reset'), PHASE_MARKS.reset),
      window.setTimeout(() => {
        setPhase('idle');
        setPlaying(false);
      }, PHASE_MARKS.idle),
    ];
  }, [clearTimers]);

  const resetSequence = () => {
    userStarted.current = true;
    clearTimers();
    setPhase('idle');
    setPlaying(false);
  };

  useEffect(() => {
    const autoplay = window.setTimeout(() => {
      if (!userStarted.current) playSequence();
    }, 650);
    return () => {
      window.clearTimeout(autoplay);
      clearTimers();
    };
  }, [clearTimers, playSequence]);

  useEffect(() => {
    if (phase !== 'release') {
      setProjectileVisible(false);
      return;
    }
    setProjectileVisible(false);
    const launch = window.setTimeout(() => setProjectileVisible(true), 140);
    return () => window.clearTimeout(launch);
  }, [phase, runId]);

  const stepIndex = STEPS.findIndex(step => step.id === phase);
  const currentStep = STEPS[stepIndex];

  return (
    <main className="keeper-orb-prototype">
      <header className="keeper-proto-header">
        <div>
          <span className="keeper-proto-kicker">BLACKTHORN MANOR · BATTLE SCENE 2.0</span>
          <h1>The Keeper <span>— Orb Attack Test</span></h1>
        </div>
        <div className={`keeper-phase-chip is-${phase}`} role="status" aria-live="polite">
          <i /> {phase.toUpperCase()}
        </div>
      </header>

      <div className="keeper-battle-layout">
        <aside className="keeper-player-rail" aria-label="Player status preview">
          <div className="keeper-rail-heading"><span>THE HEIR</span><i /></div>
          <div className="keeper-heir-mark">H</div>
          <h2>The Heir</h2>
          <p className="keeper-rail-subtitle">RETURNED BLOODLINE</p>

          <div className="keeper-stat">
            <div><span><Heart size={13} /> STAMINA</span><b>18 / 25</b></div>
            <div className="keeper-stat-track"><i style={{ width: '72%' }} /></div>
          </div>
          <div className="keeper-stat">
            <div><span><Swords size={13} /> SKILL</span><b>7 / 10</b></div>
            <div className="keeper-stat-track"><i style={{ width: '70%' }} /></div>
          </div>
          <div className="keeper-fear-card">
            <div><span>FEAR</span><b>4 / 10</b></div>
            <div className="keeper-fear-pips" aria-label="Fear level four of ten">
              {Array.from({ length: 10 }, (_, i) => <i key={i} className={i < 4 ? 'filled' : ''} />)}
            </div>
            <p>The candle holds.</p>
          </div>
        </aside>

        <section className={`keeper-stage phase-${phase}`} aria-label="Keeper combat stage">
          <div className="keeper-art-layer">
            <div className="keeper-art-canvas">
              <img
                className="keeper-existing-art"
                src="/__mockup/images/keeper-orb-attack-figure.webp"
                alt="The Keeper stands in the ruined sanctuary, staff raised and open tome in hand"
              />
              <div className="keeper-energy-layer" aria-hidden="true">
                <div className={`keeper-palm-effect charge-effect ${phase === 'charge' || phase === 'build' ? 'is-visible' : ''}`}>
                  <img src={ORB.charge} alt="" />
                </div>
                <div className={`keeper-palm-effect swirl-effect ${phase === 'build' || phase === 'peak' ? 'is-visible' : ''}`}>
                  <img src={ORB.swirl} alt="" />
                </div>
                <div className={`keeper-palm-effect burst-effect ${phase === 'release' ? 'is-visible' : ''}`}>
                  <img src={ORB.burst} alt="" />
                </div>
                {projectileVisible && <span key={`projectile-${runId}`} className="keeper-projectile" />}
              </div>
            </div>
          </div>

          <div className="keeper-stage-vignette" aria-hidden="true" />
          <div className="keeper-stage-label">
            <span>THE WARDEN'S SANCTUM</span>
            <span className="keeper-active-tag"><i /> EXISTING IN-GAME ART</span>
          </div>
          <div className="keeper-monster-title">
            <span>THE KEEPER</span>
            <div className="keeper-hp"><i style={{ width: '100%' }} /></div>
            <b>20 <small>/ 20</small></b>
          </div>
          <div className="keeper-combat-caption" key={`${phase}-${runId}`}>
            {phase === 'idle' && 'The Keeper’s hand is still.'}
            {phase === 'charge' && 'Violet light gathers just above the tome.'}
            {phase === 'build' && 'A softened glow gathers around the orb.'}
            {phase === 'peak' && 'A dangerous light fills the Keeper’s reach.'}
            {phase === 'release' && 'The burst collapses into a streak of violet.'}
            {phase === 'reset' && 'The light vanishes.'}
          </div>
        </section>

        <aside className="keeper-sequence-panel">
          <div className="keeper-rail-heading"><span>ATTACK SEQUENCE</span><i /></div>
          <h2>{currentStep.title}</h2>
          <p className="keeper-step-description">{currentStep.description}</p>

          <ol className="keeper-step-list" aria-label="Sequence phases">
            {STEPS.map((step, i) => (
              <li key={step.id} className={`${i === stepIndex ? 'active' : ''} ${i < stepIndex ? 'complete' : ''}`}>
                <span>{String(i + 1).padStart(2, '0')}</span>
                <b>{step.title}</b>
                {i === stepIndex && <i aria-hidden="true" />}
              </li>
            ))}
          </ol>

          <button className="keeper-play-button" type="button" onClick={playSequence} disabled={playing}>
            <Sparkles size={16} /> {playing ? 'SEQUENCE RUNNING' : 'REPLAY ATTACK'}
          </button>
          <button className="keeper-reset-button" type="button" onClick={resetSequence}>
            <RotateCcw size={13} /> Reset to idle
          </button>

          <div className="keeper-comparison">
            <div className="keeper-comparison-heading">
              <span>UNCHANGED GAME ART</span>
              <span>BASELINE</span>
            </div>
            <div className="keeper-comparison-body">
              <div className="keeper-comparison-image">
                <img src="/__mockup/images/keeper-orb-attack-figure.webp" alt="The same Keeper illustration, without spell effects" />
              </div>
              <p>Same still image<br /><b>No spell overlay</b></p>
            </div>
            <div className="keeper-comparison-note"><ArrowRight size={12} /> Same art, spell fixed above the tome.</div>
          </div>
        </aside>
      </div>
      <footer className="keeper-proto-footer">
        <span>KEEPER ILLUSTRATION REMAINS STATIC</span>
        <span>Orb center fixed just above the tome</span>
      </footer>
    </main>
  );
}
