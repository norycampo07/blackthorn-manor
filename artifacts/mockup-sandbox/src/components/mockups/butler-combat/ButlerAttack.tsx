import { useCallback, useEffect, useRef, useState } from 'react';
import { Crosshair, RotateCcw, Shield, Swords, Timer, Zap } from 'lucide-react';
import './ButlerAttack.css';

type Phase = 'idle' | 'preparation' | 'main-strike' | 'follow-through' | 'second-follow-through' | 'impact' | 'recovery';
type Step = { id: Phase; name: string; duration: string; note: string };

const STEPS: Step[] = [
  { id: 'idle', name: 'Idle', duration: '300 ms', note: 'Perfectly still. The tray never trembles; neither does he.' },
  { id: 'preparation', name: 'Preparation', duration: '150 ms', note: 'A fractional lean forward. The distance is already measured.' },
  { id: 'main-strike', name: 'Main Strike', duration: '100 ms', note: 'One compact cut crosses the chest before the eye can settle.' },
  { id: 'follow-through', name: 'Follow Through', duration: '120 ms', note: 'A second line closes the angle. No wasted movement.' },
  { id: 'second-follow-through', name: 'Follow-up II', duration: '100 ms', note: 'A third, quicker cut slips through before the Butler resets.' },
  { id: 'impact', name: 'Impact', duration: '120 ms', note: 'The fourth slash lands; the room barely acknowledges it.' },
  { id: 'recovery', name: 'Recovery', duration: '150 ms', note: 'The posture is restored. He is already composed again.' },
];

const ART = {
  scene: '/__mockup/images/butler-combat-art.webp',
  slash1: '/__mockup/images/butler-slash1.png',
  slash2: '/__mockup/images/butler-slash2.png',
  slash3: '/__mockup/images/butler-precision-discipline-slash3.png',
  slash4: '/__mockup/images/butler-precision-discipline-slash4.png',
};

const BOUNDARIES: { phase: Phase; at: number }[] = [
  { phase: 'preparation', at: 300 },
  { phase: 'main-strike', at: 450 },
  { phase: 'follow-through', at: 550 },
  { phase: 'second-follow-through', at: 670 },
  { phase: 'impact', at: 770 },
  { phase: 'recovery', at: 890 },
  { phase: 'idle', at: 1040 },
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
          <span /> {phase === 'idle' ? 'AT REST' : phase.replaceAll('-', ' ').toUpperCase()}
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
            <span><Crosshair size={12} /> DISTANCE</span><b>{['main-strike', 'follow-through', 'second-follow-through', 'impact'].includes(phase) ? 'CLOSE' : '1.8 m'}</b>
            <div className="butler-meter"><i style={{ width: ['main-strike', 'follow-through', 'second-follow-through', 'impact'].includes(phase) ? '18%' : '56%' }} /></div>
          </div>
          <div className="butler-warning"><Swords size={13} /><span>NO WINDUP<br /><b>NO SECOND CHANCE</b></span></div>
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
            <img className="butler-scene-art" src={ART.scene} alt="The Butler lunges through a candlelit portrait gallery, knife extended" />
            <div className="butler-slash-wrap" aria-hidden="true">
              {phase === 'main-strike' && <img key={`slash1-${runId}`} className="butler-slash butler-slash-one" src={ART.slash1} alt="" />}
              {phase === 'follow-through' && <>
                <img key={`slash2-${runId}`} className="butler-slash butler-slash-two" src={ART.slash2} alt="" />
                <div className="butler-follow-impact" />
              </>}
              {phase === 'second-follow-through' && <img key={`slash3-${runId}`} className="butler-slash butler-slash-three" src={ART.slash3} alt="" />}
              {phase === 'impact' && <>
                <img key={`slash4-${runId}`} className="butler-slash butler-slash-four" src={ART.slash4} alt="" />
                <div className="butler-impact-flash" />
              </>}
            </div>
          </div>
          <div className="butler-scene-caption">
            <span />
            <p>{phase === 'preparation' ? 'His weight shifts by a breath.' : phase === 'main-strike' ? 'A line of silver, already past.' : phase === 'follow-through' ? 'The return is faster than the first.' : phase === 'second-follow-through' ? 'A third cut follows without pause.' : phase === 'impact' ? 'Four clean lines. Then stillness.' : 'The corridor keeps its counsel.'}</p>
            <span />
          </div>
        </section>

        <aside className="butler-sequence">
          <div className="butler-rail-title">ATTACK PROFILE <i /></div>
          <div className="butler-profile"><Zap size={14} /><span>FOUR-PART CUT</span><b>1.04 SEC</b></div>
          <div className="butler-phase-heading"><span>{String(currentIndex + 1).padStart(2, '0')} / 07</span><span>{currentStep.duration}</span></div>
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
          <p className="butler-note"><Timer size={12} /> FIXED 1,040 MS · 1 PX CONTACT SHAKE · NO PAUSE</p>
        </aside>
      </div>
      <footer className="butler-footer"><span>BUTLER ART ILLUSTRATION · STATIC ART WITH CONTROLLED MOTION</span><span>SLASH 01 <i /> SLASH 02 <i /> SLASH 03 <i /> SLASH 04</span></footer>
    </main>
  );
}
