import { useCallback, useEffect, useRef, useState } from 'react';
import { Droplets, Heart, RotateCcw, Sparkles, Swords, Waves } from 'lucide-react';
import './WellSpeakerWhipAttack.css';

type Phase = 'idle' | 'charge' | 'build' | 'peak' | 'whip-one' | 'whip-two' | 'reset';

type Step = {
  id: Phase;
  title: string;
  label: string;
  description: string;
  caption: string;
};

const STEPS: Step[] = [
  { id: 'idle', title: 'Idle', label: 'REST', description: 'The basin is still. The Well Speaker holds beneath the surface.', caption: 'The water waits.' },
  { id: 'charge', title: 'Charge · bubbling', label: 'SPECIAL · CHARGE', description: 'A tight pocket of bubbles gathers at the center of her body.', caption: 'Bubbles gather in the dark.' },
  { id: 'build', title: 'Build', label: 'SPECIAL · BUILD', description: 'A single water burst detonates around the Speaker.', caption: 'The surface erupts.' },
  { id: 'peak', title: 'Peak', label: 'SPECIAL · PEAK', description: 'A crest of water breaks around the Speaker at full force.', caption: 'The basin surges.' },
  { id: 'whip-one', title: 'Whip I', label: 'CRITICAL · FIRST LASH', description: 'The first lash sweeps across the chamber.', caption: 'A water-whip snaps through the air.' },
  { id: 'whip-two', title: 'Whip II', label: 'CRITICAL · FOLLOW-THROUGH', description: 'A second, stronger lash follows the first.', caption: 'The second lash drives home.' },
  { id: 'reset', title: 'Reset', label: 'RETURN TO STILLNESS', description: 'The water effects withdraw; the encounter art remains unchanged.', caption: 'The surface closes again.' },
];

const PHASE_DURATION: Record<Exclude<Phase, 'idle' | 'reset'>, number> = {
  charge: 900,
  build: 150,
  peak: 210,
  'whip-one': 210,
  'whip-two': 252,
};

const EFFECTS: Partial<Record<Phase, { src: string; className: string; alt: string }>> = {
  charge: { src: '/__mockup/images/well-speaker-whip-splash1.png', className: 'well-effect-charge', alt: 'A round cluster of blue bubbles' },
  build: { src: '/__mockup/images/well-speaker-whip-splash2.png', className: 'well-effect-build', alt: 'A coil of gathering blue water' },
  peak: { src: '/__mockup/images/well-speaker-whip-splash3.png', className: 'well-effect-peak', alt: 'A rising crest of blue water' },
  'whip-one': { src: '/__mockup/images/well-speaker-whip-splash4.png', className: 'well-effect-whip-one', alt: 'The first curved water-whip lash' },
  'whip-two': { src: '/__mockup/images/well-speaker-whip-splash5.png', className: 'well-effect-whip-two', alt: 'The second rising water-whip lash' },
};

const SPECIAL_PHASES: Phase[] = ['charge', 'build', 'peak'];
const CRITICAL_PHASES: Phase[] = ['whip-one', 'whip-two'];

export function WellSpeakerWhipAttack() {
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

    const transitions: { phase: Phase; at: number }[] = [];
    let elapsed = 0;
    const attackPhases: Exclude<Phase, 'idle' | 'reset'>[] = ['charge', 'build', 'peak', 'whip-one', 'whip-two'];
    attackPhases.forEach((current, index) => {
      elapsed += PHASE_DURATION[current];
      if (index < attackPhases.length - 1) {
        transitions.push({ phase: attackPhases[index + 1], at: elapsed });
      }
    });
    transitions.push({ phase: 'reset', at: elapsed });
    transitions.push({ phase: 'idle', at: elapsed + 620 });

    timers.current = transitions.map(({ phase: nextPhase, at }) =>
      window.setTimeout(() => {
        setPhase(nextPhase);
        if (nextPhase === 'idle') setPlaying(false);
      }, at),
    );
  }, [clearTimers]);

  const selectPhase = (selected: Phase) => {
    clearTimers();
    setPlaying(false);
    setPhase(selected);
  };

  const resetSequence = () => {
    clearTimers();
    setPhase('idle');
    setPlaying(false);
  };

  useEffect(() => clearTimers, [clearTimers]);

  const stepIndex = STEPS.findIndex(step => step.id === phase);
  const currentStep = STEPS[stepIndex];
  const effect = EFFECTS[phase];

  return (
    <main className="well-speaker-prototype">
      <header className="well-proto-header">
        <div>
          <span className="well-proto-kicker">BLACKTHORN MANOR · BATTLE SCENE 2.0</span>
          <h1>The Well Speaker <span>— Water Whip Test</span></h1>
        </div>
        <div className={`well-phase-chip is-${phase}`} role="status" aria-live="polite">
          <i /> {phase === 'whip-one' || phase === 'whip-two' ? 'CRITICAL' : phase === 'idle' || phase === 'reset' ? 'IDLE' : 'SPECIAL'}
        </div>
      </header>

      <div className="well-battle-layout">
        <aside className="well-player-rail" aria-label="Player status preview">
          <div className="well-rail-heading"><span>THE HEIR</span><i /></div>
          <div className="well-heir-mark">H</div>
          <h2>The Heir</h2>
          <p className="well-rail-subtitle">RETURNED BLOODLINE</p>

          <div className="well-stat">
            <div><span><Heart size={13} /> STAMINA</span><b>18 / 25</b></div>
            <div className="well-stat-track"><i style={{ width: '72%' }} /></div>
          </div>
          <div className="well-stat">
            <div><span><Swords size={13} /> SKILL</span><b>7 / 10</b></div>
            <div className="well-stat-track"><i style={{ width: '70%' }} /></div>
          </div>
          <div className="well-fear-card">
            <div><span>FEAR</span><b>4 / 10</b></div>
            <div className="well-fear-pips" aria-label="Fear level four of ten">
              {Array.from({ length: 10 }, (_, i) => <i key={i} className={i < 4 ? 'filled' : ''} />)}
            </div>
            <p>The candle holds.</p>
          </div>
        </aside>

        <section className={`well-stage phase-${phase}`} aria-label="Well Speaker attack stage">
          <div className="well-stage-picture">
            <div className="well-art-canvas">
              <img
                className="well-existing-art"
                src="/__mockup/images/well-speaker-whip-art.webp"
                alt="The Well Speaker rises from an ancient stone basin in a ruined chamber"
              />
              <div className="well-energy-layer" aria-hidden="true">
                {effect && (
                  <div key={`${phase}-${runId}`} className={`well-effect-anchor ${effect.className} is-visible`}>
                    <img src={effect.src} alt={effect.alt} />
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="well-stage-vignette" aria-hidden="true" />
          <div className="well-stage-label">
            <span>THE SUNKEN COURT</span>
            <span className="well-active-tag"><i /> EXISTING IN-GAME ART</span>
          </div>
          <div className="well-monster-title">
            <span>THE WELL SPEAKER</span>
            <div className="well-monster-hp"><i style={{ width: '100%' }} /></div>
            <b>18 <small>/ 18</small></b>
          </div>
          <div className="well-combat-caption" key={`${phase}-caption-${runId}`}>
            {currentStep.caption}
          </div>
        </section>

        <aside className="well-sequence-panel">
          <div className="well-rail-heading"><span>ATTACK SEQUENCE</span><i /></div>
          <span className="well-sequence-kicker">{currentStep.label}</span>
          <h2>{currentStep.title}</h2>
          <p className="well-step-description">{currentStep.description}</p>

          <div className="well-sequence-divider"><span>SPECIAL ATTACK</span></div>
          <ol className="well-step-list" aria-label="Special attack phases">
            {STEPS.filter(step => step.id === 'idle' || SPECIAL_PHASES.includes(step.id)).map(step => {
              const index = STEPS.findIndex(item => item.id === step.id);
              return (
                <li key={step.id} className={`${phase === step.id ? 'active' : ''} ${index < stepIndex ? 'complete' : ''}`}>
                  <button className="well-step-button" type="button" onClick={() => selectPhase(step.id)} aria-current={phase === step.id ? 'step' : undefined}>
                    <span className="well-step-number">{String(index + 1).padStart(2, '0')}</span>
                    <span className="well-step-name">{step.title}</span>
                    <i className="well-step-status" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="well-sequence-divider"><span>CRITICAL FOLLOW-THROUGH</span></div>
          <ol className="well-step-list" aria-label="Critical follow-through phases">
            {STEPS.filter(step => CRITICAL_PHASES.includes(step.id) || step.id === 'reset').map(step => {
              const index = STEPS.findIndex(item => item.id === step.id);
              return (
                <li key={step.id} className={`${phase === step.id ? 'active' : ''} ${index < stepIndex ? 'complete' : ''}`}>
                  <button className="well-step-button" type="button" onClick={() => selectPhase(step.id)} aria-current={phase === step.id ? 'step' : undefined}>
                    <span className="well-step-number">{String(index + 1).padStart(2, '0')}</span>
                    <span className="well-step-name">{step.title}</span>
                    <i className="well-step-status" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="well-control-stack">
            <button className="well-play-button" type="button" onClick={playSequence} disabled={playing}>
              <Sparkles size={15} /> {playing ? 'SEQUENCE RUNNING' : 'REPLAY SEQUENCE'}
            </button>
            <button className="well-reset-button" type="button" onClick={resetSequence}>
              <RotateCcw size={13} /> Reset to idle
            </button>
          </div>

          <div className="well-visual-note">
            <b><Waves size={12} /> Visual effects study</b><br />
            The illustration stays fixed; only the supplied water effects move. No damage values are implied.
          </div>
        </aside>
      </div>

      <footer className="well-proto-footer">
        <span>ILLUSTRATION REMAINS STATIC</span>
        <span><Droplets size={10} /> Effects whip around the Speaker’s form</span>
      </footer>
    </main>
  );
}
