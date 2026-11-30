import { useCallback, useEffect, useRef, useState } from 'react';
import { Activity, Crosshair, RotateCcw, Skull, Swords, Zap } from 'lucide-react';
import './ShadowHoundAttack.css';

type Phase = 'idle' | 'anticipation' | 'dash' | 'main-slash' | 'follow-through' | 'impact' | 'recovery';

type Step = {
  id: Phase;
  name: string;
  duration: string;
  note: string;
};

const STEPS: Step[] = [
  { id: 'idle', name: 'Idle', duration: '200 ms', note: 'The corridor is still. The Hound watches from the dark.' },
  { id: 'anticipation', name: 'Anticipation', duration: '100 ms', note: 'A near-imperceptible lean. Weight gathers under the shadow.' },
  { id: 'dash', name: 'Dash', duration: '120 ms', note: 'The Hound crosses the gap before the eye can follow.' },
  { id: 'main-slash', name: 'Main Slash', duration: '80 ms', note: 'Three claws rake across its target in one violent pass.' },
  { id: 'follow-through', name: 'Follow-through', duration: '120 ms', note: 'A second tear lands just off the first, then vanishes.' },
  { id: 'impact', name: 'Impact', duration: '80 ms', note: 'A third claw blooms at the center as the hit lands.' },
  { id: 'recovery', name: 'Recovery', duration: 'INSTANT', note: 'No pause. The Hound is already back in the hall.' },
];

const ART = {
  scene: '/__mockup/images/shadow-hound.webp',
  claw1: '/__mockup/images/shadow-hound-claw1.png',
  claw2: '/__mockup/images/shadow-hound-claw2.png',
  claw3: '/__mockup/images/shadow-hound-attack-claw3.png',
};

const BOUNDARIES: { phase: Phase; at: number }[] = [
  { phase: 'anticipation', at: 200 },
  { phase: 'dash', at: 300 },
  { phase: 'main-slash', at: 420 },
  { phase: 'follow-through', at: 500 },
  { phase: 'impact', at: 620 },
  { phase: 'recovery', at: 700 },
  { phase: 'idle', at: 716 },
];

export function ShadowHoundAttack() {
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
    if (next === 'recovery') {
      timers.current = [window.setTimeout(() => setPhase('idle'), 16)];
    }
  };

  useEffect(() => clearTimers, [clearTimers]);

  const currentIndex = STEPS.findIndex(step => step.id === phase);
  const currentStep = STEPS[currentIndex];

  return (
    <main className="hound-prototype">
      <header className="hound-header">
        <div>
          <span className="hound-kicker"><i /> BLACKTHORN MANOR <b> / </b> COMBAT MOTION STUDY</span>
          <h1>Shadow Hound <em>— Predation</em></h1>
        </div>
        <div className={`hound-state state-${phase}`} role="status" aria-live="polite">
          <span /> {phase === 'idle' ? 'WAITING IN SHADOW' : phase.replace('-', ' ').toUpperCase()}
        </div>
      </header>

      <div className="hound-layout">
        <aside className="hound-left-rail">
          <div className="hound-rail-title">THE HEIR <i /></div>
          <div className="hound-player-symbol">H</div>
          <h2>Blood in the hall</h2>
          <p className="hound-rail-copy">You heard it behind you.</p>
          <div className="hound-readout">
            <span><Activity size={13} /> VITALITY</span><b>18 <small>/ 25</small></b>
            <i><u style={{ width: '72%' }} /></i>
          </div>
          <div className="hound-readout">
            <span><Crosshair size={13} /> DISTANCE</span><b>{phase === 'dash' || phase === 'main-slash' || phase === 'impact' ? 'CLOSE' : '4.2 m'}</b>
            <i><u className="distance-track" style={{ width: phase === 'dash' || phase === 'main-slash' || phase === 'impact' ? '18%' : '62%' }} /></i>
          </div>
          <div className="hound-warning"><Skull size={13} /><span>NO WARNING<br /><b>ONLY MOVEMENT</b></span></div>
        </aside>

        <section
          key={`${phase}-${runId}`}
          className={`hound-stage phase-${phase} ${phase === 'impact' ? 'contact-shake' : ''}`}
          aria-label="Shadow Hound attack scene"
        >
          <div className="hound-stage-bar">
            <span>WEST GALLERY <i /> ENCOUNTER ART</span>
            <span className="hound-live-dot">{playing ? 'SEQUENCE RUNNING' : 'SCENE PRESERVED'}</span>
          </div>
          <div className="hound-scene">
            <img className="hound-scene-art" src={ART.scene} alt="The Shadow Hound crouches in a ruined manor corridor" />
            <div className="hound-motion-trail" aria-hidden="true" />
            <div className="hound-slash-wrap" aria-hidden="true">
              {phase === 'main-slash' && <img key={`claw1-${runId}`} className="hound-slash hound-slash-one" src={ART.claw1} alt="" />}
              {phase === 'follow-through' && <img key={`claw2-${runId}`} className="hound-slash hound-slash-two" src={ART.claw2} alt="" />}
              {phase === 'impact' && <img key={`claw3-${runId}`} className="hound-slash hound-slash-three" src={ART.claw3} alt="" />}
              {phase === 'impact' && <div className="hound-hit-flash" />}
            </div>
          </div>
          <div className="hound-scene-caption">
            <span />
            <p>{phase === 'dash' ? 'A black shape in the space between heartbeats.' : phase === 'impact' ? 'A third claw lands at the center.' : phase === 'main-slash' ? 'It is already inside your guard.' : phase === 'follow-through' ? 'One more cut. No time to turn.' : 'The corridor gives no warning.'}</p>
            <span />
          </div>
          <div className="hound-monster-label"><b>SHADOW HOUND</b><span><i /></span><small>HOSTILE</small></div>
        </section>

        <aside className="hound-sequence">
          <div className="hound-rail-title">ATTACK PROFILE <i /></div>
          <div className="hound-profile"><Zap size={14} /><span>BURST ATTACK</span><b>0.72 SEC</b></div>
          <div className="hound-phase-heading"><span>{String(currentIndex + 1).padStart(2, '0')} / 07</span><span>{currentStep.duration}</span></div>
          <h2>{currentStep.name}</h2>
          <p className="hound-description">{currentStep.note}</p>
          <div className="hound-timeline" aria-label="Attack phase selection">
            {STEPS.map((step, index) => (
              <button type="button" key={step.id} className={`hound-phase-button ${phase === step.id ? 'selected' : ''} ${index < currentIndex ? 'passed' : ''}`} onClick={() => selectPhase(step.id)} aria-current={phase === step.id ? 'step' : undefined}>
                <span className="hound-phase-index">{String(index + 1).padStart(2, '0')}</span>
                <span className="hound-phase-name">{step.name}</span>
                <span className="hound-phase-duration">{step.duration}</span>
                <i />
              </button>
            ))}
          </div>
          <div className="hound-actions">
            <button type="button" className="hound-run" onClick={play}><Zap size={15} />{playing ? 'RUN AGAIN' : 'RUN ATTACK'}</button>
            <button type="button" className="hound-reset" onClick={() => selectPhase('idle')}><RotateCcw size={13} /> RESET TO IDLE</button>
          </div>
          <p className="hound-note"><Swords size={12} /> CONTACT EFFECTS LIVE ONLY FOR THE HIT. NO IMPACT PAUSE.</p>
        </aside>
      </div>
      <footer className="hound-footer"><span>FULL SCENE ILLUSTRATION · UNALTERED EXCEPT ATTACK MOTION</span><span>CLAW 1 <i /> CLAW 2 <i /> CLAW 3 <i /> 3 PX CONTACT SHAKE</span></footer>
    </main>
  );
}
