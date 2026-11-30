import { useCallback, useEffect, useRef, useState } from 'react';
import './LordBlackthornAttackRevision.css';

type Variant = 'standard' | 'ultimate';
type Sprite = 'curse1' | 'curse3' | 'curse4' | 'curse5' | 'curse6' | 'eye';
type EffectRole =
  | 'target-core'
  | 'target-radiance'
  | 'target-linger-core'
  | 'target-linger-radiance'
  | 'build-core'
  | 'build-sigil'
  | 'eye-ring'
  | 'eye-flash'
  | 'sphere-core'
  | 'sphere-ring'
  | 'activation-ring'
  | 'activation-burst'
  | 'damage-sign';
type Effect = { sprite: Sprite; role: EffectRole };
type Beat = {
  id: string;
  title: string;
  duration: number;
  cue: string;
  effects?: Effect[];
};

const ART: Record<Sprite, string> = {
  curse1: '/__mockup/images/blackthorn-curse1.png',
  curse3: '/__mockup/images/blackthorn-curse3.png',
  curse4: '/__mockup/images/blackthorn-curse4.png',
  curse5: '/__mockup/images/blackthorn-curse5.png',
  curse6: '/__mockup/images/blackthorn-curse6.png',
  eye: '/__mockup/images/lord-blackthorn-attack-curse2-eye.png',
};

const STANDARD: Beat[] = [
  { id: 'idle', title: 'Idle', duration: 400, cue: 'Calm. Composed. Absolute control.' },
  { id: 'preparation', title: 'Preparation', duration: 600, cue: 'THUMP. Pause. THUMP. The room holds its breath.' },
  {
    id: 'target-selection',
    title: 'Target Selection',
    duration: 200,
    cue: 'You have been marked.',
    effects: [
      { sprite: 'curse6', role: 'target-core' },
      { sprite: 'curse3', role: 'target-radiance' },
    ],
  },
  {
    id: 'eye-revelation',
    title: 'Eye Revelation',
    duration: 150,
    cue: 'The Manor sees you.',
    effects: [{ sprite: 'eye', role: 'eye-flash' }],
  },
  {
    id: 'curse-activation',
    title: 'Curse Activation',
    duration: 250,
    cue: 'The curse detonates.',
    effects: [
      { sprite: 'curse4', role: 'activation-ring' },
      { sprite: 'curse5', role: 'activation-burst' },
    ],
  },
  {
    id: 'damage-moment',
    title: 'Damage Moment',
    duration: 200,
    cue: 'The sentence was already decided.',
    effects: [{ sprite: 'curse6', role: 'damage-sign' }],
  },
  { id: 'recovery', title: 'Recovery', duration: 300, cue: 'The attack happened. He never needed to move.' },
];

const CURSE_FORMATION: Beat = {
  id: 'curse-formation',
  title: 'Curse Formation',
  duration: 550,
  cue: 'The curse is taking shape.',
  effects: [
    { sprite: 'curse6', role: 'target-linger-core' },
    { sprite: 'curse3', role: 'target-linger-radiance' },
    { sprite: 'curse1', role: 'build-core' },
    { sprite: 'curse3', role: 'build-sigil' },
  ],
};

const ULTIMATE: Beat[] = [
  ...STANDARD.slice(0, 3),
  CURSE_FORMATION,
  {
    id: 'chained-sphere',
    title: 'Chained Sphere',
    duration: 300,
    cue: 'The chained sphere holds its shape before the detonation.',
    effects: [
      { sprite: 'curse1', role: 'sphere-core' },
      { sprite: 'curse3', role: 'sphere-ring' },
    ],
  },
  ...STANDARD.slice(3),
];

const SEQUENCES: Record<Variant, Beat[]> = { standard: STANDARD, ultimate: ULTIMATE };
const PRESENTATION_ROUTES = [
  { id: 'standard', context: 'Standard attack', variant: 'Standard Curse', weight: '55%' },
  { id: 'special', context: 'Special attack', variant: 'Ultimate Variant', weight: '30%' },
  { id: 'critical', context: 'Critical attack', variant: 'Ultimate Variant', weight: '15%' },
] as const;
const HUMAN_ART = '/__mockup/images/lord-blackthorn-human.webp';

export function LordBlackthornAttackRevision() {
  const [variant, setVariant] = useState<Variant>('standard');
  const [activeBeat, setActiveBeat] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const timers = useRef<number[]>([]);
  const sequence = SEQUENCES[variant];
  const selected = activeBeat >= 0 ? sequence[activeBeat] : null;
  const total = sequence.reduce((sum, beat) => sum + beat.duration, 0);
  const elapsed = activeBeat < 0
    ? '—'
    : `${sequence.slice(0, activeBeat).reduce((sum, beat) => sum + beat.duration, 0)} ms`;

  const clearTimers = useCallback(() => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
  }, []);

  const selectBeat = (index: number) => {
    clearTimers();
    setPlaying(false);
    setActiveBeat(index);
  };

  const selectVariant = (next: Variant) => {
    clearTimers();
    setPlaying(false);
    setActiveBeat(-1);
    setVariant(next);
  };

  const playSequence = () => {
    clearTimers();
    setPlaying(true);
    setActiveBeat(0);
    let elapsedMs = 0;
    timers.current = sequence.map((beat, index) => {
      elapsedMs += beat.duration;
      return window.setTimeout(() => {
        if (index < sequence.length - 1) setActiveBeat(index + 1);
        else setPlaying(false);
      }, elapsedMs);
    });
  };

  useEffect(() => clearTimers, [clearTimers]);

  return (
    <main className="blackthorn-revision">
      <header className="lbr-header">
        <div>
          <div className="lbr-kicker"><i /> BLACKTHORN MANOR <b>/</b> ATTACK MOTION STUDY</div>
          <h1>Lord Blackthorn <em>— the human phase</em></h1>
        </div>
        <div className={`lbr-state ${playing ? 'is-playing' : ''}`} role="status" aria-live="polite">
          <i /> {playing ? 'SEQUENCE IN MOTION' : selected ? 'BEAT HELD FOR REVIEW' : 'COMPOSED'}
        </div>
      </header>

      <div className="lbr-layout">
        <section className={`lbr-stage ${selected ? `phase-${selected.id}` : 'phase-idle'}`} aria-label="Lord Blackthorn curse attack study">
          <div className="lbr-stage-head">
            <span>HUMAN PHASE <i /> FULL COMPOSITION</span>
            <span>{selected ? `BEAT ${String(activeBeat + 1).padStart(2, '0')} / ${String(sequence.length).padStart(2, '0')}` : 'STILL FRAME'}</span>
          </div>
          <div className="lbr-art-canvas">
            <img className="lbr-human-art" src={HUMAN_ART} alt="Lord Blackthorn standing in the candlelit manor, shown in his human phase" />
            <span className="lbr-anchor-mark" aria-hidden="true" />
            <div className="lbr-vfx-layer" aria-hidden="true">
              {selected && ['target-selection', 'eye-revelation', 'chained-sphere'].includes(selected.id) && (
                <span
                  className={`lbr-impact-burst-lines${selected.id === 'chained-sphere' ? ' lbr-impact-burst-lines--sphere' : selected.id === 'target-selection' ? ' lbr-impact-burst-lines--sun' : ''}`}
                />
              )}
              {selected?.id === 'eye-revelation' && (
                <>
                  <span className="lbr-eye-radiate" />
                  <span className="lbr-eye-shine" />
                </>
              )}
              {selected?.effects?.map((effect, index) => (
                <img
                  key={`${selected.id}-${effect.role}-${index}`}
                  className={`lbr-vfx lbr-vfx--${effect.sprite} lbr-role--${effect.role}`}
                  src={ART[effect.sprite]}
                  alt=""
                />
              ))}
              {selected?.id === 'curse-activation' && <span className="lbr-impact-wave" />}
              {selected?.id === 'damage-moment' && <span className="lbr-impact-wave lbr-impact-wave--damage" />}
            </div>
            <div className="lbr-vignette" aria-hidden="true" />
            <div className="lbr-edge-dimming" aria-hidden="true" />
            <div className="lbr-desaturation" aria-hidden="true" />
            {selected?.id === 'preparation' && <div className="lbr-preparation-dim" aria-hidden="true" />}
            <div className="lbr-activation-flash" aria-hidden="true" />
            {selected?.id === 'curse-formation' && <div className="lbr-formation-flash" aria-hidden="true" />}
            {selected?.id === 'curse-activation' && <div className="lbr-center-brighten" aria-hidden="true" />}
            {selected?.id === 'preparation' && (
              <div className="lbr-heartbeat" aria-hidden="true">
                <span className="lbr-heartbeat-lub" />
                <span className="lbr-heartbeat-dub" />
              </div>
            )}
            <div className="lbr-scene-caption">
              <span />
              <p>{selected?.cue ?? 'A measured stillness. Select a phase to inspect the curse.'}</p>
              <span />
            </div>
          </div>
          <div className="lbr-stage-foot">
            <span>ATTACK ANCHOR <i /> ORANGE MARK · 51.5 / 46.2</span>
            <span>HUMAN ART · CONTAIN-FIT</span>
          </div>
        </section>

        <aside className="lbr-inspector">
          <div className="lbr-rail-title"><span>SEQUENCE INSPECTOR</span><i /></div>
          <div className="lbr-identity">
            <span className="lbr-signet">B</span>
            <div><small>ATTACK IDENTITY</small><strong>Judgment · Authority · Condemnation</strong></div>
          </div>
          <div className="lbr-variants" role="group" aria-label="Attack variant">
            <button type="button" aria-pressed={variant === 'standard'} className={variant === 'standard' ? 'is-selected' : ''} onClick={() => selectVariant('standard')}>STANDARD CURSE</button>
            <button type="button" aria-pressed={variant === 'ultimate'} className={variant === 'ultimate' ? 'is-selected' : ''} onClick={() => selectVariant('ultimate')}>ULTIMATE VARIANT</button>
          </div>
          <section className="lbr-presentation-routing" aria-label="Lord Blackthorn attack presentation routing">
            <div className="lbr-routing-heading">
              <span>ATTACK PRESENTATION</span>
              <b>LORD BLACKTHORN ONLY</b>
            </div>
            {PRESENTATION_ROUTES.map((route) => (
              <div className="lbr-routing-row" key={route.id}>
                <span>{route.context}</span>
                <i>{route.variant}</i>
                <strong>{route.weight}</strong>
              </div>
            ))}
            <p>Global 55 / 30 / 15 roll · FEAR uses Ultimate visuals</p>
          </section>
          <div className="lbr-current">
            <b>{activeBeat < 0 ? '—' : String(activeBeat + 1).padStart(2, '0')}<small> / {String(sequence.length).padStart(2, '0')}</small></b>
            <div>
              <strong>{selected?.title ?? 'Select a phase'}</strong>
              <span>{selected ? `${selected.duration} ms · PROPOSED` : 'ALL TIMINGS ARE PROPOSED'}</span>
            </div>
          </div>
          <div className="lbr-phase-list" aria-label="Select attack phase">
            {sequence.map((beat, index) => (
              <button
                type="button"
                key={beat.id}
                className={`lbr-phase ${index === activeBeat ? 'is-selected' : ''} ${index < activeBeat ? 'is-passed' : ''}`}
                onClick={() => selectBeat(index)}
                aria-current={index === activeBeat ? 'step' : undefined}
              >
                <span className="lbr-phase-index">{String(index + 1).padStart(2, '0')}</span>
                <span className="lbr-phase-title">{beat.title}</span>
                <span className="lbr-phase-time">{beat.duration} ms</span>
                <i />
              </button>
            ))}
          </div>
          <div className="lbr-controls">
            <button type="button" className="lbr-play" onClick={playSequence}>
              <span>{playing ? '↻' : '▶'}</span> {playing ? 'REPLAY SEQUENCE' : 'PLAY SEQUENCE'}
            </button>
            <button type="button" className="lbr-reset" onClick={() => selectBeat(-1)}>RESET</button>
          </div>
          <div className="lbr-specs">
            <span>PROPOSED TOTAL <b>{total.toLocaleString()} MS</b></span>
            <span>PREP ART PULSE <b>100 → 107 → 104 → 112%</b></span>
            <span>PREP VIGNETTE <b>25% → 40% → 50%</b></span>
            <span>EFFECT SIZE <b>−50%</b></span>
           <span>ACTIVATION / SPHERE CORE <b>+116% / +116%</b></span>
           <span>SPHERE RING SIZE <b>+20%</b></span>
            <span>DAMAGE SIZE <b>+116%</b></span>
            <span>PREP DIM / CADENCE <b>18% / 80 · 120 · 100 · 300 MS</b></span>
            <span>VFX OPACITY <b>60%</b></span>
            <span>EYE OPACITY <b>30%</b></span>
            <span>CURSE ORIGIN <b>ORANGE MARK</b></span>
          </div>
          <div className="lbr-elapsed"><span>CURRENT PHASE BEGINS</span><b>{elapsed}</b></div>
        </aside>
      </div>

      <footer className="lbr-footer">
        <span>VISUAL REVIEW ONLY <i /> ROUTING DISPLAY · NO GAME LOGIC WIRED</span>
        <span>MARKED <b>—</b> FORMED <b>—</b> CONDEMNED</span>
      </footer>
    </main>
  );
}
