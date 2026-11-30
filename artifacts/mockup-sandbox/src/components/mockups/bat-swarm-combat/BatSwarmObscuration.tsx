import { useCallback, useEffect, useRef, useState } from 'react';
import { EyeOff, Play, RotateCcw } from 'lucide-react';
import './BatSwarmObscuration.css';

type Phase = 'idle' | 'formation' | 'movement' | 'encroachment' | 'occupation' | 'damage' | 'recovery';
type Step = {
  id: Phase;
  name: string;
  duration: string;
  description: string;
  caption: string;
  overlays: string[];
  provisional?: boolean;
};

const STEPS: Step[] = [
  { id: 'idle', name: 'Idle', duration: 'READY', description: 'The heir holds the room. The swarm has not yet taken the light.', caption: 'The manor is still visible.', overlays: [] },
  { id: 'formation', name: 'Swarm Formation', duration: '200 ms', description: 'A first mass gathers at the edge of the scene as the camera presses inward.', caption: 'A black weather gathers in the rafters.', overlays: ['SURGE 04'] },
  { id: 'movement', name: 'Swarm Movement', duration: '300 ms', description: 'The swarm crosses the battlefield in one fast, uneven rush.', caption: 'The room disappears behind moving wings.', overlays: ['SURGE 03'] },
  { id: 'encroachment', name: 'Encroachment', duration: '250 ms', description: 'Winged silhouettes crowd the corners while the crossing mass remains in motion.', caption: 'There is less room to look.', overlays: ['SURGE 02', 'SURGE 03'] },
  { id: 'occupation', name: 'Occupation', duration: '300 ms', description: 'The swarm occupies the frame; familiar shapes survive only in narrow gaps.', caption: 'Sight is reduced to fragments.', overlays: ['SURGE 01', 'SURGE 02', 'SURGE 04'] },
  { id: 'damage', name: 'Damage Moment', duration: 'Provisional · 180 ms', description: 'A brief darkness pulse, impact trace and fleeting apparition interrupt the near-total occlusion.', caption: 'Something strikes from inside the cloud.', overlays: ['DARK PULSE', 'LADY REVEAL', 'IMPACT'], provisional: true },
  { id: 'recovery', name: 'Recovery', duration: 'Provisional · 420 ms', description: 'The swarm disperses and the scene becomes readable again. Suggested settling window only.', caption: 'The room returns in pieces.', overlays: ['DISPERSAL'] , provisional: true },
];

const ART = {
  scene: '/__mockup/images/bat-swarm-combat-art.webp',
  surge1: '/__mockup/images/bat-swarm-surge1.png',
  surge2: '/__mockup/images/bat-swarm-surge2.png',
  surge3: '/__mockup/images/bat-swarm-surge3.png',
  surge4: '/__mockup/images/bat-swarm-surge4.png',
  lady: '/__mockup/images/bat-swarm-lady.png',
};

const BOUNDARIES: { phase: Phase; at: number }[] = [
  { phase: 'movement', at: 200 },
  { phase: 'encroachment', at: 500 },
  { phase: 'occupation', at: 750 },
  { phase: 'damage', at: 1050 },
  { phase: 'recovery', at: 1230 },
  { phase: 'idle', at: 1650 },
];

const CAPTIONS: Record<Phase, string> = {
  idle: STEPS[0].caption,
  formation: STEPS[1].caption,
  movement: STEPS[2].caption,
  encroachment: STEPS[3].caption,
  occupation: STEPS[4].caption,
  damage: STEPS[5].caption,
  recovery: STEPS[6].caption,
};

export function BatSwarmObscuration() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [playing, setPlaying] = useState(false);
  const [runId, setRunId] = useState(0);
  const [imageReady, setImageReady] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const timers = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
  }, []);

  const playSequence = useCallback(() => {
    clearTimers();
    setRunId(id => id + 1);
    setPlaying(true);
    setPhase('formation');
    timers.current = BOUNDARIES.map(({ phase: nextPhase, at }) =>
      window.setTimeout(() => {
        setPhase(nextPhase);
        if (nextPhase === 'idle') setPlaying(false);
      }, at),
    );
  }, [clearTimers]);

  const selectPhase = useCallback((selected: Phase) => {
    clearTimers();
    setRunId(id => id + 1);
    setPlaying(false);
    setPhase(selected);
  }, [clearTimers]);

  useEffect(() => clearTimers, [clearTimers]);

  const currentIndex = STEPS.findIndex(step => step.id === phase);
  const currentStep = STEPS[currentIndex];
  const image = (src: string, className: string, alt = '') => (
    <img className={`bat-layer ${className}`} src={src} alt={alt} draggable={false} />
  );

  return (
    <main className="bat-study">
      <header className="bat-header">
        <div>
          <span className="bat-kicker"><i /> BLACKTHORN MANOR <span>/</span> ATTACK MOTION STUDY</span>
          <h1>Bat Swarm <em>— Obscuration</em></h1>
        </div>
        <div className="bat-status" role="status" aria-live="polite">
          <i className="bat-live-dot" /> {playing ? 'SEQUENCE RUNNING' : phase === 'idle' ? 'SCENE VISIBLE' : 'PHASE INSPECTION'}
        </div>
      </header>

      <div className="bat-layout">
        <section className="bat-stage-card" aria-label="Bat swarm battlefield preview">
          <div className="bat-stage-meta">
            <span>THE ESTATE · BATTLEFIELD VIEW</span>
            <span>VISIBILITY STUDY / 01</span>
          </div>
          <div key={`${phase}-${runId}`} className={`bat-viewport phase-${phase}`}>
            {!imageReady && !imageFailed && <div className="bat-skeleton" aria-hidden="true" />}
            {imageFailed && <div className="bat-load-error" role="alert"><strong>Scene art unavailable</strong><span>Check the local preview image path.</span></div>}
            <div className="bat-art-space">
              <img
                className="bat-scene-image"
                src={ART.scene}
                alt="The heir's battlefield inside Blackthorn Manor"
                onLoad={() => setImageReady(true)}
                onError={() => setImageFailed(true)}
              />
              <div className="bat-overlay" aria-hidden="true">
                {(phase === 'formation') && image(ART.surge4, 'bat-formation-layer')}
                {(phase === 'movement' || phase === 'encroachment') && image(ART.surge3, 'bat-movement-layer')}
                {(phase === 'encroachment' || phase === 'occupation') && image(ART.surge2, 'bat-corner-layer')}
                {phase === 'occupation' && (
                  <>
                    {image(ART.surge1, 'bat-occupation-layer')}
                    {image(ART.surge4, 'bat-formation-layer')}
                  </>
                )}
                {phase === 'damage' && (
                  <>
                    {image(ART.surge1, 'bat-occupation-layer')}
                    {image(ART.surge2, 'bat-corner-layer')}
                    {image(ART.surge4, 'bat-formation-layer')}
                    {image(ART.lady, 'bat-lady-layer', 'A fleeting pale figure appears within the swarm')}
                  </>
                )}
                {phase === 'recovery' && (
                  <>
                    {image(ART.surge1, 'bat-occupation-layer')}
                    {image(ART.surge2, 'bat-corner-layer')}
                    {image(ART.surge4, 'bat-formation-layer')}
                    {image(ART.surge3, 'bat-movement-layer')}
                  </>
                )}
                {phase === 'damage' && <><div className="bat-dark-pulse" /><div className="bat-impact-ring" /><div className="bat-hit-mark" /></>}
              </div>
            </div>
          </div>
          <div className="bat-caption"><span>{CAPTIONS[phase]}</span></div>
          <div className="bat-bottomline">
            <span>SCENE ART <strong>PRESERVED</strong></span>
            <span>OBSCURATION · NOT A STANDARD STRIKE</span>
          </div>
        </section>

        <aside className="bat-inspector" aria-label="Attack phase inspector">
          <div className="bat-inspector-label"><span>ATTACK SEQUENCE</span><i /></div>
          <div className="bat-phase-number">{String(currentIndex + 1).padStart(2, '0')} <span>/ 07</span></div>
          <h2>{currentStep.name}</h2>
          <p className="bat-description">{currentStep.description}</p>
          <div className="bat-inspector-label bat-timing-label">
            <span>PHASES</span>
            <span className="bat-timing-total">1.65 SEC TOTAL*</span>
          </div>
          <ol className="bat-phase-list" aria-label="Select a phase to inspect">
            {STEPS.map((step, index) => (
              <li className="bat-phase-row" key={step.id}>
                <button
                  type="button"
                  className="bat-phase-button"
                  onClick={() => selectPhase(step.id)}
                  aria-current={phase === step.id ? 'step' : undefined}
                >
                  <span className="bat-phase-index">{String(index + 1).padStart(2, '0')}</span>
                  <span className="bat-phase-name">{step.name}</span>
                  <span className={`bat-duration ${step.provisional ? 'bat-provisional' : ''}`}>{step.duration}</span>
                  <i className="bat-step-mark" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ol>
          <div className="bat-controls">
            <button type="button" className="bat-play" onClick={playSequence}>
              <Play size={13} fill="currentColor" /> {playing ? 'REPLAY SEQUENCE' : 'PLAY SEQUENCE'}
            </button>
            <button type="button" className="bat-reset" onClick={() => selectPhase('idle')} aria-label="Reset to idle" title="Reset to idle">
              <RotateCcw size={14} />
            </button>
          </div>
          <div className="bat-insight">
            <div className="bat-insight-card">
              <div className="bat-insight-title"><EyeOff size={13} /> OBSCURATION READOUT</div>
              <p>{currentStep.provisional
                ? <><span className="bat-provisional">PROVISIONAL TIMING.</span> This brief beat is a visual suggestion, not approved combat timing.</>
                : phase === 'occupation'
                  ? 'Target: bats cover roughly 50–70% of the battlefield; keep the remaining view fragmented.'
                  : 'Visibility collapses in layers. Overlay combinations below are shown for phase review.'}</p>
              <div className="bat-overlay-readout">
                {currentStep.overlays.length ? currentStep.overlays.map(layer => <span key={layer}>{layer}</span>) : <span>NO OVERLAYS</span>}
              </div>
            </div>
          </div>
        </aside>
      </div>

      <footer className="bat-footer">
        <span>VISUAL-ONLY MOCKUP · NO ATTACK LOGIC OR COMBAT BEHAVIOR CHANGED</span>
        <span><b>*</b> DAMAGE + RECOVERY TIMINGS ARE PROVISIONAL SUGGESTIONS</span>
      </footer>
    </main>
  );
}
