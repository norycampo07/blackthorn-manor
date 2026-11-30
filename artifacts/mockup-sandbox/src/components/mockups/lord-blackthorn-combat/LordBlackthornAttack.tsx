import { useCallback, useEffect, useRef, useState } from 'react';
import './LordBlackthornAttack.css';
export { LordBlackthornAttackRevision as LordBlackthornAttack } from './LordBlackthornAttackRevision';

type Variant = 'standard' | 'ultimate';
type Effect = 'target' | 'formation' | 'eye' | 'detonation' | 'sphere';
type Beat = {
  id: string;
  title: string;
  duration: number;
  cue: string;
  effects?: Effect[];
};

const EFFECTS: Record<Effect, string> = {
  target: '/__mockup/images/blackthorn-curse3.png',
  formation: '/__mockup/images/blackthorn-curse4.png',
  eye: '/__mockup/images/lord-blackthorn-attack-curse2-eye.png',
  detonation: '/__mockup/images/blackthorn-curse5.png',
  sphere: '/__mockup/images/blackthorn-curse1.png',
};

const STANDARD_BEATS: Beat[] = [
  { id: 'idle', title: 'Idle', duration: 400, cue: 'Calm. Composed. Absolute control.' },
  { id: 'target-selection', title: 'Target Selection', duration: 300, cue: 'You have been marked.', effects: ['target'] },
  { id: 'curse-formation', title: 'Curse Formation', duration: 300, cue: 'The curse is taking shape.', effects: ['formation'] },
  { id: 'eye-revelation', title: 'Eye Revelation', duration: 300, cue: 'The Manor sees you.', effects: ['formation', 'eye'] },
  { id: 'curse-activation', title: 'Curse Activation', duration: 150, cue: 'The curse detonates.', effects: ['detonation'] },
  { id: 'damage-moment', title: 'Damage Moment', duration: 150, cue: 'The sentence was already decided.' },
  { id: 'recovery', title: 'Recovery', duration: 300, cue: 'The attack happened. He never needed to move.' },
];

const ULTIMATE_BEATS: Beat[] = [
  ...STANDARD_BEATS.slice(0, 4),
  { id: 'chained-sphere', title: 'Chained Sphere', duration: 300, cue: 'The chained sphere holds its shape before the detonation.', effects: ['formation', 'sphere'] },
  ...STANDARD_BEATS.slice(4),
];

const SEQUENCES: Record<Variant, Beat[]> = {
  standard: STANDARD_BEATS,
  ultimate: ULTIMATE_BEATS,
};
const HUMAN_ART = '/__mockup/images/lord-blackthorn-human.webp';

export function LordBlackthornAttackLegacy() {
  const [variant, setVariant] = useState<Variant>('standard');
  const [activeBeat, setActiveBeat] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const timers = useRef<number[]>([]);
  const sequence = SEQUENCES[variant];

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
    let elapsed = 0;
    timers.current = sequence.map((beat, index) => {
      elapsed += beat.duration;
      return window.setTimeout(() => {
        if (index < sequence.length - 1) setActiveBeat(index + 1);
        else setPlaying(false);
      }, elapsed);
    });
  };

  useEffect(() => clearTimers, [clearTimers]);

  const selected = activeBeat >= 0 ? sequence[activeBeat] : null;
  const elapsed = activeBeat < 0 ? '—' : `${sequence.slice(0, activeBeat).reduce((sum, beat) => sum + beat.duration, 0)} ms`;
  const total = sequence.reduce((sum, beat) => sum + beat.duration, 0);

  return (
    <main className="blackthorn-study">
      <header className="bt-header">
        <div className="bt-heading">
          <div className="bt-overline"><span className="bt-mark" /> BLACKTHORN MANOR <i> / </i> ATTACK MOTION STUDY</div>
          <h1>Lord Blackthorn <em>— the human phase</em></h1>
        </div>
        <div className={`bt-status ${playing ? 'is-playing' : ''}`} role="status" aria-live="polite">
          <span /> {playing ? 'SEQUENCE IN MOTION' : selected ? 'BEAT HELD FOR REVIEW' : 'COMPOSED'}
        </div>
      </header>

      <div className="bt-layout">
        <section className={`bt-stage ${selected ? `is-${selected.id}` : 'is-still'}`} aria-label="Lord Blackthorn attack centered on the orange target mark">
          <div className="bt-stage-topline">
            <span>HUMAN PHASE <b>·</b> FULL COMPOSITION</span>
            <span>{selected ? `BEAT ${String(activeBeat + 1).padStart(2, '0')} / ${String(sequence.length).padStart(2, '0')}` : 'STILL FRAME'}</span>
          </div>
          <div className={`bt-art-window ${selected ? `beat-${selected.id}` : 'beat-idle'}`}>
            <img className="bt-human-art" src={HUMAN_ART} alt="Lord Blackthorn standing in the candlelit manor, shown in his human phase" />
            <span className="bt-target-mark" aria-label="Orange attack anchor" />
            <div className="bt-vfx-layer" aria-hidden="true">
              {selected?.effects?.map((effect, index) => (
                <img
                  key={`${selected.id}-${effect}-${index}`}
                  className={`bt-vfx bt-vfx--${effect} ${selected.id === 'eye-revelation' || effect === 'formation' && selected.id === 'chained-sphere' ? 'is-held' : ''}`}
                  src={EFFECTS[effect]}
                  alt=""
                />
              ))}
            </div>
            <div className="bt-vignette" aria-hidden="true" />
            <div className="bt-desaturation" aria-hidden="true" />
            <div className="bt-screen-flash" aria-hidden="true" />
            <div className="bt-scene-caption">
              <span className="bt-caption-rule" />
              <p>{selected?.cue ?? 'A measured stillness. Choose a beat to inspect the motion.'}</p>
              <span className="bt-caption-rule" />
            </div>
          </div>
          <div className="bt-stage-footer">
            <span>VFX CENTER <i /> ORANGE MARK · 51.5 / 46.2</span>
            <span className="bt-art-index">HUMAN ART · CONTAIN-FIT</span>
          </div>
        </section>

        <aside className="bt-inspector">
          <div className="bt-inspector-title"><span>SEQUENCE INSPECTOR</span><i /></div>
          <div className="bt-sequence-name">
            <span className="bt-seal">B</span>
            <div><small>ATTACK IDENTITY</small><strong>Judgment · Authority · Condemnation</strong></div>
          </div>
          <div className="bt-variant-switch" role="group" aria-label="Choose attack variant">
            <button type="button" className={variant === 'standard' ? 'is-selected' : ''} aria-pressed={variant === 'standard'} onClick={() => selectVariant('standard')}>STANDARD CURSE</button>
            <button type="button" className={variant === 'ultimate' ? 'is-selected' : ''} aria-pressed={variant === 'ultimate'} onClick={() => selectVariant('ultimate')}>ULTIMATE VARIANT</button>
          </div>
          <div className="bt-current-readout">
            <div className="bt-beat-number">{activeBeat < 0 ? '—' : String(activeBeat + 1).padStart(2, '0')}<small> / {String(sequence.length).padStart(2, '0')}</small></div>
            <div>
              <div className="bt-readout-label">{selected?.title ?? 'Select a beat'}</div>
              <div className="bt-time-readout">{selected ? `${selected.duration} ms · PROPOSED` : 'ALL TIMINGS ARE PROPOSED'}</div>
            </div>
          </div>
          <div className="bt-phase-list" aria-label="Inspect attack beats">
            {sequence.map((beat, index) => (
              <button
                type="button"
                key={beat.id}
                className={`bt-phase ${index === activeBeat ? 'is-selected' : ''} ${index < activeBeat ? 'is-passed' : ''}`}
                onClick={() => selectBeat(index)}
                aria-current={activeBeat === index ? 'step' : undefined}
              >
                <span className="bt-phase-count">{String(index + 1).padStart(2, '0')}</span>
                <span className="bt-phase-copy">
                  <span className="bt-phase-label">{beat.title}</span>
                  <small className="bt-phase-effect">{beat.effects?.map(effect => effect === 'eye' ? 'ATTACHED EYE' : effect.toUpperCase()).join(' + ') ?? (beat.id === 'damage-moment' ? 'VIGNETTE · DESAT · SHAKE' : 'NO VFX')}</small>
                </span>
                <span className="bt-phase-duration">{beat.duration} ms</span>
                <i />
              </button>
            ))}
          </div>
          <div className="bt-transport">
            <button type="button" className="bt-play" onClick={playSequence}>
              <span className="bt-play-symbol">{playing ? '↻' : '▶'}</span>
              {playing ? 'REPLAY SEQUENCE' : 'PLAY SEQUENCE'}
            </button>
            <button type="button" className="bt-reset" onClick={() => selectBeat(-1)}>RESET</button>
          </div>
          <div className="bt-time-note"><span>Σ</span><p>PROPOSED TIMINGS · TOTAL {total.toLocaleString()} MS</p></div>
          <div className="bt-vfx-note"><span>VFX ALPHA</span><b>50%</b><i /> <span>ANCHOR</span><b>ORANGE MARK</b></div>
          <div className="bt-current-time"><span>CURRENT BEAT BEGINS</span><b>{elapsed}</b></div>
        </aside>
      </div>

      <footer className="bt-footer">
        <span>VISUAL REVIEW ONLY <i /> NO COMBAT VALUES IMPLIED</span>
        <span className="bt-footer-rune">SELECTED <b>—</b> MARKED <b>—</b> SENTENCE DECIDED</span>
      </footer>
    </main>
  );
}
