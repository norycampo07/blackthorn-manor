import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Activity, Crosshair, RotateCcw, Sparkles, Waves, Zap } from 'lucide-react';
import './KindredAttack.css';

type Phase = 'idle' | 'disturbance' | 'sweep' | 'fade';
type Step = { id: Phase; name: string; duration: string; note: string };

const STEPS: Step[] = [
  { id: 'idle', name: 'Idle', duration: '300 ms', note: 'The Kindred holds still. A faint green trace gathers above.' },
  { id: 'disturbance', name: 'Disturbance', duration: '220 ms', note: 'Two spirits form at opposing points over the silhouette.' },
  { id: 'sweep', name: 'Twin Descent', duration: '1,200 ms', note: 'Two spectral paths descend diagonally through the Kindred.' },
  { id: 'fade', name: 'Fade Out', duration: '320 ms', note: 'The passing forms dissolve into the crypt shadows.' },
];

const ART = {
  scene: '/__mockup/images/kindred-attack-art.webp',
  soulThree: '/__mockup/images/kindred-attack-soul3.png',
  soulFour: '/__mockup/images/kindred-attack-soul4.png',
};

type SmokeForm = 'soul-three' | 'soul-four';
type SmokeWisp = {
  form: SmokeForm;
  x: string;
  y: string;
  width: string;
  delay: string;
  travelX: string;
  travelY: string;
  turn: string;
  scale: number;
  opacity: number;
};

const DISTURBANCE_WISPS: SmokeWisp[] = [
  { form: 'soul-three', x: '31%', y: '12%', width: '20%', delay: '0ms', travelX: '38%', travelY: '70%', turn: '32deg', scale: 0.58, opacity: 0.6 },
  { form: 'soul-four', x: '69%', y: '12%', width: '20%', delay: '35ms', travelX: '-38%', travelY: '70%', turn: '-32deg', scale: 0.58, opacity: 0.6 },
];

const SWEEP_WISPS: SmokeWisp[] = [
  { form: 'soul-three', x: '31%', y: '12%', width: '27%', delay: '0ms', travelX: '38%', travelY: '70%', turn: '32deg', scale: 1, opacity: 0.9 },
  { form: 'soul-four', x: '69%', y: '12%', width: '27%', delay: '0ms', travelX: '-38%', travelY: '70%', turn: '-32deg', scale: 1, opacity: 0.9 },
  { form: 'soul-four', x: '31%', y: '12%', width: '22%', delay: '140ms', travelX: '38%', travelY: '70%', turn: '30deg', scale: 0.94, opacity: 0.72 },
  { form: 'soul-three', x: '69%', y: '12%', width: '22%', delay: '140ms', travelX: '-38%', travelY: '70%', turn: '-30deg', scale: 0.94, opacity: 0.72 },
  { form: 'soul-three', x: '31%', y: '12%', width: '17%', delay: '280ms', travelX: '38%', travelY: '70%', turn: '28deg', scale: 0.88, opacity: 0.52 },
  { form: 'soul-four', x: '69%', y: '12%', width: '17%', delay: '280ms', travelX: '-38%', travelY: '70%', turn: '-28deg', scale: 0.88, opacity: 0.52 },
];

const PHASE_BOUNDARIES: { phase: Phase; at: number }[] = [
  { phase: 'disturbance', at: 300 },
  { phase: 'sweep', at: 520 },
  { phase: 'fade', at: 1720 },
  { phase: 'idle', at: 2040 },
];

const CAPTIONS: Record<Phase, string> = {
  idle: 'The stillness is shared.',
  disturbance: 'Two green traces appear above the Kindred.',
  sweep: 'Two spirits descend on opposing diagonals.',
  fade: 'The ghosts pass through and vanish.',
};

const smokeStyle = (wisp: SmokeWisp): CSSProperties => ({
  '--smoke-x': wisp.x,
  '--smoke-y': wisp.y,
  '--smoke-width': wisp.width,
  '--smoke-travel-x': wisp.travelX,
  '--smoke-travel-y': wisp.travelY,
  '--smoke-scale': wisp.scale,
  '--smoke-opacity': wisp.opacity,
  animationDelay: wisp.delay,
  '--smoke-turn': wisp.turn,
} as CSSProperties);

export function KindredAttack() {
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
    setRunId(id => id + 1);
    setPlaying(true);
    setPhase('idle');
    timers.current = PHASE_BOUNDARIES.map(({ phase: nextPhase, at }) =>
      window.setTimeout(() => {
        setPhase(nextPhase);
        if (nextPhase === 'idle') setPlaying(false);
      }, at),
    );
  }, [clearTimers]);

  const selectPhase = (selected: Phase) => {
    clearTimers();
    setRunId(id => id + 1);
    setPlaying(false);
    setPhase(selected);
  };

  useEffect(() => clearTimers, [clearTimers]);

  const currentIndex = STEPS.findIndex(step => step.id === phase);
  const currentStep = STEPS[currentIndex];

  return (
    <main className="kindred-prototype">
      <header className="kindred-header">
        <div>
          <span className="kindred-kicker"><i /> BLACKTHORN MANOR <b>/</b> COMBAT MOTION STUDY</span>
          <h1>The Kindred <em>— Twin Descent</em></h1>
        </div>
        <div className={`kindred-state state-${phase}`} role="status" aria-live="polite">
          <span /> {phase === 'idle' ? 'SHARED STILLNESS' : phase === 'fade' ? 'DISSIPATING' : phase.toUpperCase()}
        </div>
      </header>

      <div className="kindred-layout">
        <aside className="kindred-rail" aria-label="Encounter readout">
          <div className="kindred-rail-title">THE HEIR <i /></div>
          <div className="kindred-signet">H</div>
          <h2>In the room</h2>
          <p className="kindred-rail-copy">No blow lands. Two ghosts pass through.</p>

          <div className="kindred-readout">
            <span><Activity size={12} /> VITALITY</span>
            <b>18 / 25</b>
            <div className="kindred-meter"><i style={{ width: '72%' }} /></div>
          </div>
          <div className="kindred-readout">
            <span><Crosshair size={12} /> PRESENCE</span>
            <b>{phase === 'sweep' ? 'DESCENDING' : phase === 'fade' ? 'FADING' : 'GATHERING'}</b>
            <div className="kindred-meter kindred-meter-spirit"><i style={{ width: phase === 'idle' ? '18%' : phase === 'disturbance' ? '38%' : phase === 'sweep' ? '92%' : '26%' }} /></div>
          </div>

          <div className="kindred-warning">
            <Waves size={13} />
            <span>NO IMPACT<br /><b>ONLY PASSAGE</b></span>
          </div>
        </aside>

        <section className={`kindred-stage phase-${phase} ${playing ? 'is-playing' : ''}`} aria-label="The Kindred manifestation scene">
          <div className="kindred-stage-bar">
            <span>THE CRYPTS <i /> TWO SPIRIT PATHS</span>
            <span className="kindred-stage-live">{playing ? 'SEQUENCE RUNNING' : 'SCENE PRESERVED'}</span>
          </div>
          <div className="kindred-art-canvas">
            <img className="kindred-scene-art" src={ART.scene} alt="The Kindred gather in a ruined cathedral" />
            <div className="kindred-soul-overlay" aria-hidden="true">
              {phase === 'disturbance' && (
                <div key={`disturbance-${runId}`} className="kindred-disturbance-cloud">
                  {DISTURBANCE_WISPS.map((wisp, index) => (
                    <img
                      key={`disturbance-${index}-${runId}`}
                      className={`kindred-smoke-wisp ${wisp.form}`}
                      src={wisp.form === 'soul-three' ? ART.soulThree : ART.soulFour}
                      alt=""
                      style={smokeStyle(wisp)}
                    />
                  ))}
                </div>
              )}
              {(phase === 'sweep' || phase === 'fade') && (
                <div key={`sweep-${runId}`} className={`kindred-smoke-field ${phase === 'fade' ? 'is-fading' : ''}`}>
                  {SWEEP_WISPS.map((wisp, index) => (
                    <div
                      key={`sweep-${index}-${runId}`}
                      className="kindred-smoke-lane"
                      style={smokeStyle(wisp)}
                    >
                      <img
                        className={`kindred-smoke-wisp ${wisp.form}`}
                        src={wisp.form === 'soul-three' ? ART.soulThree : ART.soulFour}
                        alt=""
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="kindred-image-grain" aria-hidden="true" />
            <div className="kindred-coordinate-mark" aria-hidden="true"><i /> WITHIN THE SILHOUETTE</div>
          </div>
          <div className="kindred-scene-caption">
            <span />
            <p>{CAPTIONS[phase]}</p>
            <span />
          </div>
        </section>

        <aside className="kindred-sequence" aria-label="Attack sequence controls">
          <div className="kindred-rail-title">ATTACK SEQUENCE <i /></div>
          <div className="kindred-profile"><Sparkles size={14} /><span>TWIN GHOST DESCENT</span><b>2.04 SEC</b></div>
          <div className="kindred-phase-heading">
            <span>{String(currentIndex + 1).padStart(2, '0')} / 04</span>
            <span>{currentStep.duration}</span>
          </div>
          <h2>{currentStep.name}</h2>
          <p className="kindred-description">{currentStep.note}</p>

          <div className="kindred-timeline" aria-label="Attack phase selection">
            {STEPS.map((step, index) => (
              <button
                type="button"
                key={step.id}
                className={`kindred-phase-button ${phase === step.id ? 'selected' : ''} ${index < currentIndex ? 'passed' : ''}`}
                onClick={() => selectPhase(step.id)}
                aria-current={phase === step.id ? 'step' : undefined}
              >
                <span className="kindred-phase-index">{String(index + 1).padStart(2, '0')}</span>
                <span className="kindred-phase-name">{step.name}</span>
                <span className="kindred-phase-duration">{step.duration}</span>
                <i />
              </button>
            ))}
          </div>

          <div className="kindred-actions">
            <button type="button" className="kindred-run" onClick={playSequence}>
              <Zap size={14} /> {playing ? 'REPLAY SEQUENCE' : 'PLAY SEQUENCE'}
            </button>
            <button type="button" className="kindred-reset" onClick={() => selectPhase('idle')}>
              <RotateCcw size={13} /> RESET TO IDLE
            </button>
          </div>
          <p className="kindred-note">TWO ANGLED DESCENTS <i /> SOUL 03 + 04</p>
        </aside>
      </div>

      <footer className="kindred-footer">
        <span>EXISTING KINDRED ILLUSTRATION · NO NEW POSE</span>
        <span>TOP LEFT <i /> TOP RIGHT <i /> DESCENDING</span>
      </footer>
    </main>
  );
}
