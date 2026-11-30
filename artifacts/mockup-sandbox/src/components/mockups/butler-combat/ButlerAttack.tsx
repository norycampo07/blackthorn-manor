import { useCallback, useEffect, useRef, useState } from 'react';
import { Crosshair, RotateCcw, Shield, Swords, Timer, Zap } from 'lucide-react';
import './ButlerAttack.css';

type Phase = 'idle' | 'preparation' | 'main-strike' | 'follow-through' | 'impact' | 'recovery';
type Step = { id: Phase; name: string; duration: string; note: string };

const STEPS: Step[] = [
  { id: 'idle', name: 'Idle', duration: '300 ms', note: 'The Butler remains composed and motionless.' },
  { id: 'preparation', name: 'Preparation', duration: '150 ms', note: 'A restrained forward shift. The figure scales from 100% to 108%.' },
  { id: 'main-strike', name: 'Main Strike', duration: '100 ms', note: 'Slash 1 cuts diagonally across the shoulders, torso, and dagger hand.' },
  { id: 'follow-through', name: 'Follow-through', duration: '120 ms', note: 'Slash 2 crosses the first line in one precise return.' },
  { id: 'impact', name: 'Impact', duration: '100 ms', note: 'A sharp damage flash lands with only a 1–2 px shake.' },
  { id: 'recovery', name: 'Recovery', duration: '150 ms', note: 'The illustration returns to its original scale and idle state.' },
];

const ART = {
  scene: '/__mockup/images/butler-encounter.webp',
  slash1: '/__mockup/images/butler-attack-slash1.png',
  slash2: '/__mockup/images/butler-attack-slash2.png',
};

const BOUNDARIES: { phase: Phase; at: number }[] = [
  { phase: 'preparation', at: 300 },
  { phase: 'main-strike', at: 450 },
  { phase: 'follow-through', at: 550 },
  { phase: 'impact', at: 670 },
  { phase: 'recovery', at: 770 },
  { phase: 'idle', at: 920 },
];

export function ButlerAttack() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [playing, setPlaying] = useState(false);
  const [runId, setRunId] = useState(0);
  const timers = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
  }, []);

  const play = useCallback(() => {
    clearTimers();
    setRunId(id => id + 1);
    setPlaying(true);
    setPhase('idle');
    timers.current = BOUNDARIES.map(({ phase: next, at }) => window.setTimeout(() => {
      setPhase(next);
      if (next === 'idle') setPlaying(false);
    }, at));
  }, [clearTimers]);

  const selectPhase = (next: Phase) => {
    clearTimers();
    setRunId(id => id + 1);
    setPlaying(false);
    setPhase(next);
  };

  useEffect(() => clearTimers, [clearTimers]);
  const currentIndex = STEPS.findIndex(step => step.id === phase);
  const currentStep = STEPS[currentIndex];

  return (
    <main className="butler-prototype">
      <header className="butler-header">
        <div>
          <span className="butler-kicker"><i /> BLACKTHORN MANOR <b> / </b> COMBAT MOTION STUDY</span>
          <h1>The Butler <em>— Precision &amp; Discipline</em></h1>
        </div>
        <div className={`butler-state state-${phase}`} role="status" aria-live="polite">
          <span /> {phase === 'idle' ? 'AT REST' : phase.replace('-', ' ').toUpperCase()}
        </div>
      </header>

      <div className="butler-layout">
        <aside className="butler-rail">
          <div className="butler-rail-title">THE HEIR <i /></div>
          <div className="butler-signet">H</div>
          <h2>Within reach</h2>
          <p className="butler-rail-copy">A courtesy with an edge.</p>
          <div className="butler-readout">
            <span><Shield size={12} /> VITALITY</span><b>18 / 25</b>
            <div className="butler-meter"><i style={{ width: '72%' }} /></div>
          </div>
          <div className="butler-readout">
            <span><Crosshair size={12} /> DISTANCE</span><b>{['main-strike', 'follow-through', 'impact'].includes(phase) ? 'CLOSE' : '1.8 m'}</b>
            <div className="butler-meter"><i style={{ width: ['main-strike', 'follow-through', 'impact'].includes(phase) ? '18%' : '56%' }} /></div>
          </div>
          <div className="butler-warning"><Swords size={13} /><span>A BRIEF LEAN<br /><b>NO SECOND CHANCE</b></span></div>
        </aside>

        <section
          key={`${phase}-${runId}`}
          className={`butler-stage phase-${phase} ${playing ? 'is-playing' : ''} ${phase === 'impact' ? 'contact-shake' : ''}`}
          aria-label="The Butler attack scene"
        >
          <div className="butler-stage-bar">
            <span>WEST GALLERY <i /> BUTLER ART</span>
            <span className="butler-live">{playing ? 'SEQUENCE RUNNING' : 'SCENE PRESERVED'}</span>
          </div>
          <div className="butler-figure-label">THE BUTLER <i /> <span>SERVES IN SILENCE</span></div>
          <div className="butler-scene">
            <img className="butler-scene-art" src={ART.scene} alt="The Butler stands with a silver serving tray" />
            <div className="butler-slash-wrap" aria-hidden="true">
              {phase === 'main-strike' && <img key={`slash1-${runId}`} className="butler-slash butler-slash-one" src={ART.slash1} alt="" />}
              {phase === 'follow-through' && <img key={`slash2-${runId}`} className="butler-slash butler-slash-two" src={ART.slash2} alt="" />}
              {phase === 'impact' && <div className="butler-impact-flash" />}
            </div>
          </div>
          <div className="butler-scene-caption">
            <span />
            <p>{phase === 'preparation' ? 'His weight shifts by a breath.' : phase === 'main-strike' ? 'A diagonal line, already past.' : phase === 'follow-through' ? 'The second cut closes the angle.' : phase === 'impact' ? 'A precise hit. Then stillness.' : 'The corridor keeps its counsel.'}</p>
            <span />
          </div>
        </section>

        <aside className="butler-sequence">
          <div className="butler-rail-title">ATTACK PROFILE <i /></div>
          <div className="butler-profile"><Zap size={14} /><span>TWO-PART CUT</span><b>0.92 SEC</b></div>
          <div className="butler-phase-heading"><span>{String(currentIndex + 1).padStart(2, '0')} / 06</span><span>{currentStep.duration}</span></div>
          <h2>{currentStep.name}</h2>
          <p className="butler-description">{currentStep.note}</p>
          <div className="butler-timeline" aria-label="Attack phase selection">
            {STEPS.map((step, index) => (
              <button
                type="button"
                key={step.id}
                className={`butler-phase-button ${phase === step.id ? 'selected' : ''} ${index < currentIndex ? 'passed' : ''}`}
                onClick={() => selectPhase(step.id)}
                aria-current={phase === step.id ? 'step' : undefined}
              >
                <span className="butler-phase-index">{String(index + 1).padStart(2, '0')}</span>
                <span className="butler-phase-name">{step.name}</span>
                <span className="butler-phase-duration">{step.duration}</span>
                <i />
              </button>
            ))}
          </div>
          <div className="butler-actions">
            <button type="button" className="butler-run" onClick={play}><Zap size={15} />{playing ? 'REPLAY SEQUENCE' : 'PLAY SEQUENCE'}</button>
            <button type="button" className="butler-reset" onClick={() => selectPhase('idle')}><RotateCcw size={13} /> RESET TO IDLE</button>
          </div>
          <p className="butler-note"><Timer size={12} /> FIXED 920 MS · 1–2 PX CONTACT SHAKE · NO NEW POSE</p>
        </aside>
      </div>
      <footer className="butler-footer"><span>EXISTING ENCOUNTER ART · MOTION WITHOUT A NEW POSE</span><span>SLASH 01 <i /> SLASH 02</span></footer>
    </main>
  );
}
