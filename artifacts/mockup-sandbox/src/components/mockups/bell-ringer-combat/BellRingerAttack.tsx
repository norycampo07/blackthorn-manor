import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, Heart, RotateCcw, Sparkles, Swords, Waves } from 'lucide-react';
import './BellRingerAttack.css';

type Phase = 'idle' | 'wind-up' | 'anticipation' | 'impact' | 'shockwave' | 'aftershock' | 'recovery';

type Step = {
  id: Phase;
  name: string;
  duration: string;
  description: string;
  caption: string;
};

const STEPS: Step[] = [
  { id: 'idle', name: 'Idle', duration: 'READY', description: 'The bells hang silent. No attack effects are visible.', caption: 'The tower holds its breath.' },
  { id: 'wind-up', name: 'Wind-Up', duration: '300 ms', description: 'The Bell Ringer draws the bell back; the whole figure tightens by a fraction.', caption: 'A weight shifts against the chain.' },
  { id: 'anticipation', name: 'Anticipation', duration: '150 ms', description: 'A brief held beat lets the strike register before impact.', caption: 'For one suspended moment, nothing moves.' },
  { id: 'impact', name: 'Impact', duration: '250 ms', description: 'A bright burst detonates at the center of the ground beneath the Bell Ringer.', caption: 'The ground answers the strike.' },
  { id: 'shockwave', name: 'Shockwave', duration: '250 ms', description: 'A broad ring erupts from the ground center and rolls through the chamber.', caption: 'The sound breaks outward.' },
  { id: 'aftershock', name: 'Aftershock', duration: '120 ms', description: 'A final wide vibration catches the light, then quickly disappears.', caption: 'The last vibration thins away.' },
  { id: 'recovery', name: 'Recovery', duration: '280 ms', description: 'The overlays clear and the scene settles back into its encounter art.', caption: 'The chain falls still.' },
];

const PHASE_BOUNDARIES: { phase: Phase; at: number }[] = [
  { phase: 'anticipation', at: 300 },
  { phase: 'impact', at: 450 },
  { phase: 'shockwave', at: 700 },
  { phase: 'aftershock', at: 950 },
  { phase: 'recovery', at: 1070 },
  { phase: 'idle', at: 1350 },
];

const ART = {
  figure: '/__mockup/images/bell-ringer-attack-art.webp',
  impact: '/__mockup/images/bell-ringer-attack-smash1.png',
  shockwave: '/__mockup/images/bell-ringer-attack-smash2.png',
  aftershock: '/__mockup/images/bell-ringer-attack-smash3.png',
};

export function BellRingerAttack() {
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
    setPhase('wind-up');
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

  const resetSequence = () => selectPhase('idle');

  useEffect(() => clearTimers, [clearTimers]);

  const stepIndex = STEPS.findIndex(step => step.id === phase);
  const currentStep = STEPS[stepIndex];

  return (
    <main className="bell-ringer-prototype">
      <header className="bell-proto-header">
        <div>
          <span className="bell-proto-kicker">BLACKTHORN MANOR <i /> BATTLE SCENE 2.0</span>
          <h1>The Bell Ringer <span>— Resonant Strike</span></h1>
        </div>
        <div className={`bell-phase-chip is-${phase}`} role="status" aria-live="polite">
          <i /> {phase === 'idle' ? 'READY' : phase.replace('-', ' ').toUpperCase()}
        </div>
      </header>

      <div className="bell-battle-layout">
        <aside className="bell-player-rail" aria-label="Player status preview">
          <div className="bell-rail-heading"><span>THE HEIR</span><i /></div>
          <div className="bell-heir-mark">H</div>
          <h2>The Heir</h2>
          <p className="bell-rail-subtitle">RETURNED BLOODLINE</p>

          <div className="bell-stat">
            <div><span><Heart size={13} /> STAMINA</span><b>18 / 25</b></div>
            <div className="bell-stat-track"><i style={{ width: '72%' }} /></div>
          </div>
          <div className="bell-stat">
            <div><span><Swords size={13} /> SKILL</span><b>7 / 10</b></div>
            <div className="bell-stat-track"><i style={{ width: '70%' }} /></div>
          </div>
          <div className="bell-fear-card">
            <div><span>FEAR</span><b>4 / 10</b></div>
            <div className="bell-fear-pips" aria-label="Fear level four of ten">
              {Array.from({ length: 10 }, (_, index) => <i key={index} className={index < 4 ? 'filled' : ''} />)}
            </div>
            <p>The candle holds.</p>
          </div>
          <div className="bell-rail-note"><Bell size={12} /> SOUND CARRIES HERE</div>
        </aside>

        <section
          key={`${phase}-${runId}`}
          className={`bell-stage phase-${phase} ${phase === 'impact' || phase === 'shockwave' ? 'is-shaking' : ''}`}
          aria-label="Bell Ringer attack stage"
        >
          <div className="bell-stage-topline">
            <span>THE BELL TOWER</span>
            <span className="bell-art-tag"><i /> EXISTING IN-GAME ART</span>
          </div>

          <div className="bell-art-window">
            <div className="bell-art-canvas">
              <img
                className="bell-existing-art"
                src={ART.figure}
                alt="The Bell Ringer stands among hanging bells and chains in the ruined tower"
              />
               <div className="bell-effect-layer" aria-hidden="true">
                {phase === 'impact' && (
                  <div key={`impact-${runId}`} className="bell-effect bell-effect-impact">
                    <img src={ART.impact} alt="" />
                  </div>
                )}
                {phase === 'shockwave' && (
                  <div key={`shockwave-${runId}`} className="bell-effect bell-effect-shockwave">
                    <img src={ART.shockwave} alt="" />
                  </div>
                )}
                {phase === 'aftershock' && (
                  <div key={`aftershock-${runId}`} className="bell-effect bell-effect-aftershock">
                    <img src={ART.aftershock} alt="" />
                  </div>
                )}
                {(phase === 'impact' || phase === 'shockwave') && <div className="bell-damage-flash" />}
              </div>
            </div>
          </div>

          <div className="bell-stage-caption" key={`${phase}-caption-${runId}`}>
            <span className="bell-caption-rule" />
            <p>{currentStep.caption}</p>
            <span className="bell-caption-rule" />
          </div>
          <div className="bell-monster-title">
            <span>THE BELL RINGER</span>
            <div className="bell-monster-hp"><i style={{ width: '100%' }} /></div>
            <b>15 <small>/ 15</small></b>
          </div>
        </section>

        <aside className="bell-sequence-panel">
          <div className="bell-rail-heading"><span>ATTACK SEQUENCE</span><i /></div>
          <span className="bell-sequence-index">{String(stepIndex + 1).padStart(2, '0')} <i>/</i> {String(STEPS.length).padStart(2, '0')}</span>
          <h2>{currentStep.name}</h2>
          <p className="bell-step-description">{currentStep.description}</p>

          <div className="bell-timing-head"><span>STRIKE TIMING</span><span>1.35 SEC</span></div>
          <ol className="bell-step-list" aria-label="Bell Ringer strike phases">
            {STEPS.map((step, index) => (
              <li key={step.id} className={`${phase === step.id ? 'active' : ''} ${index < stepIndex ? 'complete' : ''}`}>
                <button
                  type="button"
                  className="bell-step-button"
                  onClick={() => selectPhase(step.id)}
                  aria-current={phase === step.id ? 'step' : undefined}
                >
                  <span className="bell-step-number">{String(index + 1).padStart(2, '0')}</span>
                  <span className="bell-step-name">{step.name}</span>
                  <span className="bell-step-time">{step.duration}</span>
                  <i className="bell-step-status" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ol>

          <div className="bell-control-stack">
            <button className="bell-play-button" type="button" onClick={playSequence}>
              <Sparkles size={15} /> {playing ? 'REPLAY ATTACK' : 'PLAY STRIKE'}
            </button>
            <button className="bell-reset-button" type="button" onClick={resetSequence}>
              <RotateCcw size={13} /> Reset to idle
            </button>
          </div>

          <div className="bell-visual-note">
            <b><Waves size={12} /> EFFECT STUDY</b>
            <p>The burst, shockwave, and aftershock share one ground-level anchor. Damage values are not implied.</p>
          </div>
        </aside>
      </div>

      <footer className="bell-proto-footer">
        <span>EXISTING ENCOUNTER ILLUSTRATION</span>
        <span>250 ms impact <i /> 10 px impact shake <i /> 3 ground-anchored effects</span>
      </footer>
    </main>
  );
}
