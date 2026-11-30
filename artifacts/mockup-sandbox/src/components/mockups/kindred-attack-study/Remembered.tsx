import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Activity, BookOpen, RotateCcw, Sparkles, Zap } from 'lucide-react';
import './Remembered.css';

type Phase = 'idle' | 'recognition' | 'formation' | 'expansion' | 'manifestation' | 'release' | 'pulse' | 'recovery';
type Step = { id: Phase; name: string; duration: string; note: string; cue: string };

const STEPS: Step[] = [
  { id: 'idle', name: 'Idle', duration: '300 ms', note: 'A held breath. The lantern waits in the dark.', cue: 'Stillness' },
  { id: 'recognition', name: 'Recognition', duration: '250 ms', note: 'The room quiets. Something knows it has been seen.', cue: 'The battlefield falls quiet' },
  { id: 'formation', name: 'Soul Formation', duration: '300 ms', note: 'A small, contained memory gathers and radiates from the lantern.', cue: 'A memory gathers' },
  { id: 'expansion', name: 'Expansion', duration: '150 ms', note: 'The remembered shape grows outward, never leaving its source.', cue: 'The soul takes shape' },
  { id: 'manifestation', name: 'Manifestation', duration: '200 ms', note: 'A spectral sphere holds in the air long enough to be read.', cue: 'It is here again' },
  { id: 'release', name: 'Release', duration: '120 ms', note: 'A clean flash passes from the lantern with a brief camera pulse.', cue: 'A memory returns' },
  { id: 'pulse', name: 'Reality Pulse', duration: '200 ms', note: 'The room dims and pales, as if reality has briefly forgotten itself.', cue: 'The room remembers' },
  { id: 'recovery', name: 'Recovery', duration: '300 ms', note: 'The light withdraws. The lantern remains where it was.', cue: 'The silence settles' },
];

const ART = {
  scene: '/__mockup/images/kindred-attack-art.webp',
  formation: '/__mockup/images/kindred-remembered-attack1.png',
  expansion: '/__mockup/images/kindred-remembered-attack2.png',
  manifestation: '/__mockup/images/kindred-remembered-attack3.png',
  release: '/__mockup/images/kindred-remembered-attack4.png',
};

const BOUNDARIES: { phase: Phase; at: number }[] = [
  { phase: 'recognition', at: 300 },
  { phase: 'formation', at: 550 },
  { phase: 'expansion', at: 850 },
  { phase: 'manifestation', at: 1000 },
  { phase: 'release', at: 1200 },
  { phase: 'pulse', at: 1320 },
  { phase: 'recovery', at: 1520 },
  { phase: 'idle', at: 1820 },
];

const EFFECT_FOR_PHASE: Partial<Record<Phase, keyof typeof ART>> = {
  formation: 'formation',
  expansion: 'expansion',
  manifestation: 'manifestation',
  release: 'release',
};

const PHASE_COPY: Record<Phase, string> = {
  idle: 'The stillness is shared.',
  recognition: 'The lantern notices you noticing.',
  formation: 'Something gathers where the light remembers.',
  expansion: 'The old outline returns, quietly.',
  manifestation: 'It remembered me.',
  release: 'A clean breath of light leaves the lantern.',
  pulse: 'For a moment, the room cannot place itself.',
  recovery: 'The light recedes. The memory does not.',
};

const lanternStyle: CSSProperties = {
  left: '45%',
  top: '20%',
};

export function Remembered() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [playing, setPlaying] = useState(false);
  const [runId, setRunId] = useState(0);
  const [artState, setArtState] = useState<'loading' | 'ready' | 'error'>('loading');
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

  const currentIndex = STEPS.findIndex(step => step.id === phase);
  const currentStep = STEPS[currentIndex];
  const effect = EFFECT_FOR_PHASE[phase];

  return (
    <main className="remembered-study">
      <header className="remembered-header">
        <div className="remembered-brand">
          <span className="remembered-kicker"><i /> BLACKTHORN MANOR <b>/</b> COMBAT MOTION STUDY</span>
          <h1>The Kindred <em>— Remembered</em></h1>
        </div>
        <div className={`remembered-status status-${phase}`} role="status" aria-live="polite">
          <span /> {playing ? 'MEMORY IN MOTION' : phase === 'idle' ? 'SHARED STILLNESS' : phase.toUpperCase()}
        </div>
      </header>

      <div className="remembered-layout">
        <aside className="remembered-lore" aria-label="Encounter readout">
          <div className="remembered-section-label">THE HEIR <i /></div>
          <div className="remembered-seal">H</div>
          <h2>In the room</h2>
          <p className="remembered-lore-copy">A presence returns through recognition.</p>
          <div className="remembered-reading">
            <span><Activity size={12} /> VITALITY</span><b>18 / 25</b>
            <div className="remembered-meter"><i style={{ width: '72%' }} /></div>
          </div>
          <div className="remembered-reading">
            <span><Sparkles size={12} /> PRESENCE</span><b>{phase === 'manifestation' ? 'REMEMBERED' : phase === 'idle' ? 'DORMANT' : 'GATHERING'}</b>
            <div className="remembered-meter remembered-meter-spirit"><i style={{ width: phase === 'idle' ? '15%' : phase === 'manifestation' ? '88%' : phase === 'recovery' ? '26%' : '56%' }} /></div>
          </div>
          <div className="remembered-annotation">
            <BookOpen size={14} />
            <span>NO VIOLENCE<br /><b>ONLY RECOGNITION</b></span>
          </div>
        </aside>

        <section className={`remembered-stage phase-${phase}`} aria-label="The Kindred remembered manifestation scene">
          <div className="remembered-stage-top">
            <span><i /> THE CRYPTS <b>/</b> LANTERN ORIGIN</span>
            <span className="remembered-live">{playing ? 'SEQUENCE RUNNING' : 'PHASE INSPECTION'}</span>
          </div>
          <div className={`remembered-art-window ${artState === 'error' ? 'art-error' : ''}`}>
            <img
              className="remembered-scene"
              src={ART.scene}
              alt="The Kindred apparition suspended in a ruined cathedral, holding a lantern"
              onLoad={() => setArtState('ready')}
              onError={() => setArtState('error')}
            />
            {artState === 'loading' && <div className="remembered-art-message">Opening the old illustration…</div>}
            {artState === 'error' && (
              <div className="remembered-art-message">
                The illustration could not be opened.
                <button type="button" onClick={() => { setArtState('loading'); setRunId(id => id + 1); }}>Try again</button>
              </div>
            )}
            <div className={`remembered-world ${phase === 'pulse' ? 'is-pulsing' : ''} ${phase === 'recovery' ? 'is-recovering' : ''}`} key={runId}>
              <div className="remembered-vignette" />
              <div className="remembered-desaturate" />
              <div className={`remembered-lantern-origin ${effect ? 'has-memory' : ''}`} style={lanternStyle}>
                <i className="origin-ring" />
                <i className="origin-pin" />
                {effect && (
                  <>
                    {phase === 'formation' && <div className="remembered-charge-radiance"><i /><b /></div>}
                    {phase === 'expansion' && <i className="remembered-expansion-burst" />}
                    {phase === 'release' && <i className="remembered-impact-core" />}
                    <div className={`remembered-memory memory-${phase}`}>
                      <img className="remembered-vfx" src={ART[effect]} alt="" />
                      {phase === 'release' && <div className="remembered-impact-lines" />}
                    </div>
                  </>
                )}
                {(phase === 'recognition' || phase === 'manifestation' || phase === 'release') && <i className="lantern-thread" />}
              </div>
              {phase === 'manifestation' && <div className="remembered-manifestation-dim" />}
              {phase === 'expansion' && <div className="remembered-art-flash" />}
              {phase === 'release' && <div className="remembered-edge-impact" />}
              {phase === 'recovery' && <div className="remembered-fade" />}
            </div>
            <div className="remembered-image-grain" />
            <div className="remembered-origin-label"><i /> POINT OF REMEMBRANCE</div>
            <div className="remembered-caption"><span /><p>{PHASE_COPY[phase]}</p><span /></div>
          </div>
        </section>

        <aside className="remembered-sequence" aria-label="Attack sequence controls">
          <div className="remembered-section-label">ATTACK SEQUENCE <i /></div>
          <div className="remembered-profile"><Sparkles size={14} /><span>THE REMEMBERED</span><b>1.82 SEC</b></div>
          <div className="remembered-phase-heading"><span>{String(currentIndex + 1).padStart(2, '0')} / 08</span><span>{currentStep.duration}</span></div>
          <h2>{currentStep.name}</h2>
          <p className="remembered-description">{currentStep.note}</p>
          <div className="remembered-cue"><i /> {currentStep.cue}</div>
          <div className="remembered-timeline" aria-label="Attack phase selection">
            {STEPS.map((step, index) => (
              <button
                type="button"
                key={step.id}
                className={`remembered-phase-button ${phase === step.id ? 'selected' : ''} ${index < currentIndex ? 'passed' : ''}`}
                onClick={() => selectPhase(step.id)}
                aria-current={phase === step.id ? 'step' : undefined}
              >
                <span className="phase-index">{String(index + 1).padStart(2, '0')}</span>
                <span className="phase-name">{step.name}</span>
                <span className="phase-duration">{step.duration}</span><i />
              </button>
            ))}
          </div>
          <div className="remembered-actions">
            <button type="button" className="remembered-play" onClick={playSequence}>
              <Zap size={14} /> {playing ? 'REPLAY SEQUENCE' : 'PLAY SEQUENCE'}
            </button>
            <button type="button" className="remembered-reset" onClick={() => selectPhase('idle')}>
              <RotateCcw size={13} /> RESET TO IDLE
            </button>
          </div>
          <p className="remembered-sequence-note">LANTERN-ANCHORED <i /> NO BROAD SHAKE</p>
        </aside>
      </div>

      <footer className="remembered-footer">
        <span>EXISTING KINDRED ILLUSTRATION · VFX ONLY</span>
        <span>ORIGIN FIXED <i /> MEMORY MADE REAL <i /> 1.82 SECONDS</span>
      </footer>
    </main>
  );
}
