import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, Skull, Zap } from 'lucide-react';
import './Interred.css';

type Phase =
  | 'idle'
  | 'compression'
  | 'pressure-crack'
  | 'core-strike'
  | 'rupture'
  | 'grave-burst'
  | 'impact'
  | 'recovery'
  | 'critical-fear';

type Step = {
  id: Phase;
  name: string;
  duration: number;
  note: string;
};

const STEPS: Step[] = [
  { id: 'idle', name: 'Idle', duration: 300, note: 'The room holds its breath. Something waits beneath the flagstones.' },
  { id: 'compression', name: 'Compression', duration: 250, note: 'The image draws inward as pressure gathers below the buried figure.' },
  { id: 'pressure-crack', name: 'Pressure Crack', duration: 150, note: 'Pressure gathers along the flagstones without a visible fissure.' },
  { id: 'core-strike', name: 'Core Strike', duration: 250, note: 'A buried shard drives forward, bright and forceful along the floor.' },
  { id: 'rupture', name: 'Rupture', duration: 120, note: 'The floor breaks upward. Ash, stone, and an old memory come through.' },
  { id: 'grave-burst', name: 'Grave Burst', duration: 180, note: 'The eruption widens, then collapses into dust and cold light.' },
  { id: 'impact', name: 'Impact', duration: 150, note: 'The last blow lands at ground level; the whole room answers.' },
  { id: 'recovery', name: 'Recovery', duration: 300, note: 'Dust settles. The room returns to its familiar, sorrowful quiet.' },
  { id: 'critical-fear', name: 'Critical + FEAR', duration: 300, note: 'Both attacks land in one beat: the Remembered erupts from the lantern as the Interred breaks through the ground.' },
];

const ART = {
  scene: '/__mockup/images/kindred-attack-art.webp',
  coreStrike: '/__mockup/images/kindred-attack-study-interred-core-strike.png',
  smash2: '/__mockup/images/interred-smash2.png',
  smash3: '/__mockup/images/interred-smash3.png',
  smash4: '/__mockup/images/interred-smash4.png',
};

const CAPTIONS: Record<Phase, string> = {
  idle: 'The grave remembers being opened.',
  compression: 'The floor draws a breath inward.',
  'pressure-crack': 'Pressure reaches the flagstones.',
  'core-strike': 'A buried force drives forward.',
  rupture: 'The room breaks around the memory.',
  'grave-burst': 'Ash rises where the dead were pressed.',
  impact: 'The blow returns through the floor.',
  recovery: 'Only dust remains in the old room.',
  'critical-fear': 'One critical beat. Two origins. The lantern answers as the grave opens.',
};

const TOTAL_DURATION = STEPS.reduce((sum, step) => sum + step.duration, 0);

export function Interred() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [playing, setPlaying] = useState(false);
  const [runId, setRunId] = useState(0);
  const timers = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
  }, []);

  const playSequence = useCallback(() => {
    clearTimers();
    setRunId((id) => id + 1);
    setPlaying(true);
    setPhase('idle');
    let elapsed = 0;
    timers.current = STEPS.map((step, index) => {
      elapsed += step.duration;
      const phaseToSet = STEPS[index + 1]?.id ?? 'idle';
      return window.setTimeout(() => {
        setPhase(phaseToSet);
        if (index === STEPS.length - 1) setPlaying(false);
      }, elapsed);
    });
  }, [clearTimers]);

  const selectPhase = (selected: Phase) => {
    clearTimers();
    setRunId((id) => id + 1);
    setPlaying(false);
    setPhase(selected);
  };

  useEffect(() => clearTimers, [clearTimers]);

  const currentIndex = STEPS.findIndex((step) => step.id === phase);
  const currentStep = STEPS[currentIndex];

  return (
    <main className="interred">
      <header className="interred-header">
        <div>
          <div className="interred-overline">Blackthorn Manor <span>/</span> Combat motion study</div>
          <h1 className="interred-title">The Kindred <em>— Interred</em></h1>
        </div>
        <div className="interred-state" role="status" aria-live="polite">
          <i /> {playing ? 'SEQUENCE RETURNING' : phase === 'idle' ? 'STILLNESS' : phase.replace('-', ' ').toUpperCase()}
        </div>
      </header>

      <div className="interred-layout">
        <section className={`interred-stage phase-${phase}`} aria-label="The Kindred grave rupture study">
          <div className="interred-stage-bar">
            <span><i /> THE CRYPTS / BURIED MEMORY</span>
            <span className="interred-stage-live">{phase === 'critical-fear' ? 'DUAL ORIGIN / CRITICAL FEAR' : playing ? 'PLAYBACK IN PROGRESS' : 'GROUND-PLANE STUDY'}</span>
          </div>
          <div className="interred-art-wrap">
            <img className="interred-art" src={ART.scene} alt="The Kindred in a ruined cathedral, a buried figure in the foreground and a spectral presence beyond" />
            <div className="interred-inkveil" aria-hidden="true" />
            <div className="interred-ground-shadow" aria-hidden="true" />
            <div className="interred-pressure-vignette" aria-hidden="true" />
            <div className="interred-vfx" aria-hidden="true">
              <img key={`crack-${runId}`} className="interred-impact-art smash-4" src={ART.smash4} alt="" />
              <div className="interred-ground-impact" />
              <img key={`strike-${runId}`} className="interred-impact-art core-strike" src={ART.coreStrike} alt="" />
              <img key={`rupture-${runId}`} className="interred-impact-art smash-2" src={ART.smash2} alt="" />
              <img key={`burst-${runId}`} className="interred-impact-art smash-3" src={ART.smash3} alt="" />
              {phase === 'critical-fear' && (
                <>
                  <div className="interred-critical-ground" />
                  <div className="interred-critical-lantern">
                    <i className="interred-critical-origin" />
                    <img src="/__mockup/images/kindred-remembered-attack4.png" alt="" />
                  </div>
                  <div className="interred-critical-label">REMEMBERED <span>+</span> INTERRED</div>
                </>
              )}
              <div className="interred-damage-flash" />
            </div>
            <div className="interred-ground-label">FOOTING / FRACTURE PATH</div>
          </div>
          <div className="interred-scene-note">{CAPTIONS[phase]}</div>
        </section>

        <aside className="interred-side" aria-label="Attack sequence controls">
          <div className="interred-panel-kicker">Attack sequence</div>
          <div className="interred-profile"><span><Skull size={14} /> &nbsp; THE INTERRED</span><b>{(TOTAL_DURATION / 1000).toFixed(2)} SEC</b></div>
          <div className="interred-current-meta">
            <span>{String(currentIndex + 1).padStart(2, '0')} / 09 PHASES</span>
            <span>{currentStep.duration} ms</span>
          </div>
          <h2 className="interred-current-title">{currentStep.name}</h2>
          <p className="interred-description">{currentStep.note}</p>

          <div className="interred-odds" aria-label="The Kindred attack presentation odds">
            <div className="interred-odds-heading"><span>THE KINDRED / PRESENTATION ROLL</span><i /></div>
            <div className="interred-odds-row"><span>Standard</span><b>30%</b></div>
            <div className="interred-odds-row"><span>Interred</span><b>30%</b></div>
            <div className="interred-odds-row"><span>Remembered</span><b>30%</b></div>
            <div className="interred-odds-row critical"><span>Critical + FEAR <small>simultaneous</small></span><b>10%</b></div>
          </div>

          <div className="interred-timeline" aria-label="Select an attack phase">
            {STEPS.map((step, index) => (
              <button
                type="button"
                key={step.id}
                className={`interred-step ${phase === step.id ? 'selected' : ''}`}
                onClick={() => selectPhase(step.id)}
                aria-current={phase === step.id ? 'step' : undefined}
              >
                <span className="interred-step-no">{String(index + 1).padStart(2, '0')}</span>
                <span className="interred-step-name">{step.name}</span>
                <span className="interred-step-duration">{step.duration} ms</span>
                <i className="interred-step-mark" />
              </button>
            ))}
          </div>

          <div className="interred-actions">
            <button type="button" className="interred-play" onClick={playSequence}>
              <Zap size={14} /> {playing ? 'REPLAY SEQUENCE' : 'PLAY SEQUENCE'}
            </button>
            <button type="button" className="interred-reset" onClick={() => selectPhase('idle')}>
              <RotateCcw size={13} /> RESET TO IDLE
            </button>
          </div>
          <div className="interred-total"><span>COMPLETE RETURN</span><b>{(TOTAL_DURATION / 1000).toFixed(2)} SEC</b></div>
        </aside>
      </div>

      <footer className="interred-footer">
        <span>EXISTING KINDRED ILLUSTRATION · VFX GROUNDED AT FOREGROUND</span>
        <span>{phase === 'critical-fear' ? 'LANTERN PEAK +75 MS · GROUND AND LANTERN STAY DISTINCT' : 'PRESSURE → ERUPTION → IMPACT'}</span>
      </footer>
    </main>
  );
}
