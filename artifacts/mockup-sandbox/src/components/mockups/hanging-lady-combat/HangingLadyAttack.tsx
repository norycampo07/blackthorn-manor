import { useCallback, useEffect, useRef, useState } from 'react';
import { Heart, RotateCcw, Sparkles, Zap } from 'lucide-react';
import './HangingLadyAttack.css';

type Phase = 'idle' | 'charge' | 'release' | 'release-delay' | 'strikes' | 'strike-delay' | 'recovery';

type Step = {
  id: Phase;
  name: string;
  time: string;
  description: string;
  caption: string;
};

const STEPS: Step[] = [
  { id: 'idle', name: 'Idle', time: 'READY', description: 'The room is still. No spectral charge is visible.', caption: 'She waits without breathing.' },
  { id: 'charge', name: 'Charge + Build', time: '500 ms', description: 'One restless charge radiates outward around her extended hand, building into the gallery.', caption: 'Her finger finds you through the dark.' },
  { id: 'release', name: 'Release', time: '250 ms', description: 'A 100 ms flash at her hand gives way to a 150 ms strike through the center of the scene.', caption: 'The air splits where she points.' },
  { id: 'release-delay', name: 'Release Delay', time: '350 ms', description: 'The torn gallery holds its shape for a longer suspended beat before the ground strikes begin.', caption: 'The silence is part of the wound.' },
  { id: 'strikes', name: 'Lightning Strikes', time: '500 ms', description: 'Three ground strikes land in quick succession: 150 ms, 150 ms, then 200 ms.', caption: 'One. Then another. Then the floor answers.' },
  { id: 'strike-delay', name: 'Strike Delay', time: '250 ms', description: 'The last flash fades while the gallery remains briefly enlarged and still.', caption: 'The room takes a moment to return.' },
  { id: 'recovery', name: 'Recovery', time: '350 ms', description: 'The apparitions vanish. The manor settles back into its original stillness.', caption: 'The room remembers its shape.' },
];

const BOUNDARIES: { phase: Phase; at: number }[] = [
  { phase: 'release', at: 500 },
  { phase: 'release-delay', at: 750 },
  { phase: 'strikes', at: 1100 },
  { phase: 'strike-delay', at: 1600 },
  { phase: 'recovery', at: 1850 },
  { phase: 'idle', at: 2200 },
];

const ART = {
  figure: '/__mockup/images/hanging-lady-art-illustration.webp',
  charge: '/__mockup/images/hanging-lady-charge.png',
  charge2: '/__mockup/images/hanging-lady-charge2.png',
  release: '/__mockup/images/hanging-lady-strike3.png',
  strike1: '/__mockup/images/hanging-lady-strike1.png',
  strike2: '/__mockup/images/hanging-lady-strike2.png',
  strike4: '/__mockup/images/hanging-lady-strike4.png',
};

export function HangingLadyAttack() {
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
    setPhase('charge');
    timers.current = BOUNDARIES.map(({ phase: nextPhase, at }) =>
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

  const stepIndex = STEPS.findIndex(step => step.id === phase);
  const currentStep = STEPS[stepIndex];

  return (
    <main className="hanging-prototype">
      <header className="hanging-header">
        <div>
          <span className="hanging-kicker">BLACKTHORN MANOR <i /> BATTLE SCENE 2.0</span>
          <h1>The Hanging Lady <span>— The Point of Ruin</span></h1>
        </div>
        <div className={`hanging-phase-chip is-${phase}`} role="status" aria-live="polite">
          <i /> {phase === 'idle' ? 'READY' : currentStep.name.toUpperCase()}
        </div>
      </header>

      <div className="hanging-layout">
        <aside className="hanging-player-rail" aria-label="Player status preview">
          <div className="hanging-rail-heading"><span>THE HEIR</span><i /></div>
          <div className="hanging-heir-mark">H</div>
          <h2>The Heir</h2>
          <p className="hanging-rail-subtitle">RETURNED BLOODLINE</p>
          <div className="hanging-stat">
            <div><span><Heart size={13} /> STAMINA</span><b>18 / 25</b></div>
            <div className="hanging-stat-track"><i style={{ width: '72%' }} /></div>
          </div>
          <div className="hanging-stat">
            <div><span><Zap size={13} /> WILL</span><b>6 / 10</b></div>
            <div className="hanging-stat-track will"><i style={{ width: '60%' }} /></div>
          </div>
          <div className="hanging-fear-card">
            <div><span>FEAR</span><b>7 / 10</b></div>
            <div className="hanging-fear-pips" aria-label="Fear level seven of ten">
              {Array.from({ length: 10 }, (_, index) => <i key={index} className={index < 7 ? 'filled' : ''} />)}
            </div>
            <p>The candle gutters.</p>
          </div>
          <div className="hanging-rail-note"><i /> SHE HAS FOUND YOU</div>
        </aside>

        <section className={`hanging-stage phase-${phase}`} aria-label="The Hanging Lady attack stage">
          <div className="hanging-stage-topline">
            <span>THE WEST GALLERY</span>
            <span className="hanging-art-tag"><i /> EXISTING ART ILLUSTRATION</span>
          </div>
          <div className="hanging-art-window">
            <div className={`hanging-art-canvas phase-${phase}`} key={`${phase}-${runId}`}>
              <img className="hanging-existing-art" src={ART.figure} alt="The Hanging Lady floats through a decayed manor gallery, her arm extended toward the viewer" />
              <div className="hanging-vignette" aria-hidden="true" />
              <div className="hanging-effect-layer" aria-hidden="true">
                {(phase === 'charge') && (
                  <div className="hanging-charge-cluster">
                    <span className="hanging-charge-orbit orbit-a"><img src={ART.charge} alt="" /></span>
                    <i className="hanging-hand-marker" />
                  </div>
                )}
                {phase === 'release' && (
                  <div className="hanging-release">
                    <img className="hanging-release-charge2" src={ART.charge2} alt="" />
                    <img className="hanging-release-strike3" src={ART.release} alt="" />
                    <i className="hanging-hand-marker" />
                  </div>
                )}
                {phase === 'strikes' && (
                  <div className="hanging-strike-field">
                    <span className="hanging-strike-beat strike-one">
                      <img className="hanging-strike" src={ART.strike1} alt="" />
                      <i className="hanging-impact-ring" />
                    </span>
                    <span className="hanging-strike-beat strike-two">
                      <img className="hanging-strike" src={ART.strike2} alt="" />
                      <i className="hanging-impact-ring" />
                    </span>
                    <span className="hanging-strike-beat strike-three">
                      <img className="hanging-strike" src={ART.strike4} alt="" />
                      <i className="hanging-impact-ring" />
                    </span>
                    <i className="hanging-hand-marker" />
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="hanging-stage-caption" key={`${phase}-caption-${runId}`}>
            <span className="hanging-caption-rule" />
            <p>{currentStep.caption}</p>
            <span className="hanging-caption-rule" />
          </div>
          <div className="hanging-monster-title">
            <span>THE HANGING LADY</span>
            <div className="hanging-monster-hp"><i style={{ width: '100%' }} /></div>
            <b>21 <small>/ 21</small></b>
          </div>
        </section>

        <aside className="hanging-sequence-panel">
          <div className="hanging-rail-heading"><span>ATTACK SEQUENCE</span><i /></div>
          <span className="hanging-sequence-index">{String(stepIndex + 1).padStart(2, '0')} <i>/</i> {String(STEPS.length).padStart(2, '0')}</span>
          <h2>{currentStep.name}</h2>
          <p className="hanging-step-description">{currentStep.description}</p>
          <div className="hanging-timing-head"><span>CHOREOGRAPHY</span><span>2.20 SEC</span></div>
          <ol className="hanging-step-list" aria-label="Hanging Lady attack phases">
            {STEPS.map((step, index) => (
              <li key={step.id} className={`${phase === step.id ? 'active' : ''} ${index < stepIndex ? 'complete' : ''}`}>
                <button type="button" className="hanging-step-button" onClick={() => selectPhase(step.id)} aria-current={phase === step.id ? 'step' : undefined} aria-label={`Review ${step.name} phase`}>
                  <span className="hanging-step-number">{String(index + 1).padStart(2, '0')}</span>
                  <span className="hanging-step-name">{step.name}</span>
                  <span className="hanging-step-time">{step.time}</span>
                  <i className="hanging-step-status" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ol>
          <div className="hanging-control-stack">
            <button className="hanging-play-button" type="button" onClick={playSequence} aria-label="Play the complete Hanging Lady attack sequence">
              <Sparkles size={15} /> {playing ? 'REPLAY ATTACK' : 'PLAY ATTACK'}
            </button>
            <button className="hanging-reset-button" type="button" onClick={() => selectPhase('idle')} aria-label="Reset attack preview to idle">
              <RotateCcw size={13} /> Reset to idle
            </button>
          </div>
          <div className="hanging-visual-note">
            <b><Zap size={12} /> EFFECT STUDY</b>
            <p>Charge begins at her pointing hand; the lightning blooms around the Heir, not on them.</p>
          </div>
        </aside>
      </div>
      <footer className="hanging-footer">
        <span>FULL ART ILLUSTRATION PRESERVED</span>
        <span>500 ms charge <i /> 250 ms release <i /> 350 ms pause <i /> 150 + 150 + 200 ms strikes <i /> 250 ms pause</span>
      </footer>
    </main>
  );
}
