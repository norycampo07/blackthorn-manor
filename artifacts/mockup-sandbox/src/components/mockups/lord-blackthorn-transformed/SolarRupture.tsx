import { useCallback, useEffect, useRef, useState } from 'react';
import './SolarRupture.css';

type Phase = {
  id: string;
  title: string;
  duration: number | null;
  note: string;
  detail: string;
};

const PHASES: Phase[] = [
  { id: 'idle', title: 'Idle', duration: null, note: 'The wings hold their terrible stillness.', detail: 'FULL ART · REST' },
  { id: 'preparation', title: 'Preparation', duration: 400, note: 'The manor’s edges close in around the coming strike.', detail: '400 MS · 108% ZOOM · 70% INNER-EDGE SHADE' },
  { id: 'warning', title: 'Warning', duration: 250, note: 'A solar glyph burns into the stone; the room contracts around it.', detail: 'MAGIC 01 · AMBER-TINTED · 80% TRANSPARENT' },
  { id: 'descent', title: 'Meteor Descent', duration: 250, note: 'A solar shard drops on the centerline from directly overhead.', detail: 'SOLAR DESCENT · CENTER TOP → GROUND · SHAKE 2–4 PX' },
  { id: 'impact', title: 'Impact', duration: 200, note: 'The solar shard ruptures against the stone in a white-hot burst.', detail: 'SOLAR IMPACT · PEAK 0.8 · END 0.752 · 110 MS FLASH' },
  { id: 'aftermath', title: 'Aftermath', duration: 350, note: 'The rupture holds at full force, then fades into a molten seam.', detail: '90% OPACITY · HOLD 200 MS · FADE 150 MS' },
  { id: 'recovery', title: 'Recovery', duration: 300, note: 'The camera settles; the last light drains from the floor.', detail: '10 PX SHAKE · NO FLASH' },
];

const ART = '/__mockup/images/lord-blackthorn-transformed.webp';
const EFFECTS: Record<string, string> = {
  warning: '/__mockup/images/blackthorn-magic1.png',
  descent: '/__mockup/images/solar-rupture-descent.png',
  impact: '/__mockup/images/solar-rupture-impact.png',
  aftermath: '/__mockup/images/solar-rupture-aftermath.png',
};
const TOTAL = PHASES.reduce((sum, phase) => sum + (phase.duration ?? 0), 0);

export function FallingStar() {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timers = useRef<number[]>([]);
  const phase = PHASES[active];

  const clearTimers = useCallback(() => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const selectPhase = (index: number) => {
    clearTimers();
    setPlaying(false);
    setActive(index);
  };

  const reset = () => selectPhase(0);

  const play = () => {
    clearTimers();
    setPlaying(true);
    setActive(1);
    let elapsed = 0;
    timers.current = [];
    for (let index = 2; index < PHASES.length; index += 1) {
      elapsed += PHASES[index - 1].duration ?? 0;
      timers.current.push(window.setTimeout(() => setActive(index), elapsed));
    }
    elapsed += PHASES[PHASES.length - 1].duration ?? 0;
    timers.current.push(window.setTimeout(() => setPlaying(false), elapsed));
  };

  const elapsed = PHASES.slice(0, active).reduce((sum, beat) => sum + (beat.duration ?? 0), 0);

  return (
    <main className="fs-study solar-rupture">
      <header className="fs-header">
        <div>
          <div className="fs-kicker"><i /> BLACKTHORN MANOR <span>/</span> ATTACK MOTION STUDY</div>
          <h1>Solar Rupture <em>— transformed Lord Blackthorn</em></h1>
        </div>
        <div className={`fs-status ${playing ? 'is-playing' : ''}`} role="status" aria-live="polite">
          <i /> {playing ? 'SEQUENCE IN MOTION' : active === 0 ? 'STILL FRAME' : 'PHASE HELD FOR REVIEW'}
        </div>
      </header>

      <div className="fs-layout">
        <section className="fs-stage" aria-label="Solar Rupture attack visual study">
          <div className="fs-stage-top">
            <span>TRANSFORMED PHASE <b>·</b> FULL COMPOSITION</span>
            <span>{active === 0 ? 'IDLE FRAME' : `PHASE ${String(active).padStart(2, '0')} / ${String(PHASES.length - 1).padStart(2, '0')}`}</span>
          </div>
          <div className={`fs-window is-${phase.id}`} key={phase.id}>
            <div className="fs-scene">
              <img className="fs-art" src={ART} alt="Lord Blackthorn transformed, with his full celestial wings spread across the manor" />
              <div className="fs-vfx" aria-hidden="true">
                {phase.id === 'warning' && <span className="fs-warning-shadow" />}
                {phase.id === 'warning' && <span className="fs-warning-bloom" />}
                {phase.id === 'warning' && <span className="fs-warning-glow" />}
                {phase.id === 'descent' && <span className="fs-motion-line" />}
                {EFFECTS[phase.id] && <img className={`fs-effect fs-effect--${phase.id}`} src={EFFECTS[phase.id]} alt="" />}
                {phase.id === 'impact' && <span className="fs-impact-ring" />}
              </div>
              {phase.id === 'impact' && <span className="fs-impact-flash" aria-hidden="true" />}
              <div className="fs-vignette" aria-hidden="true" />
            </div>
            <div className="fs-caption"><i /> <p>{phase.note}</p> <i /></div>
          </div>
          <div className="fs-stage-bottom">
            <span>DESCENT PATH <b>CENTER TOP → CENTER GROUND</b></span>
            <span>ILLUSTRATION <b>CONTAIN-FIT · NO CROP</b></span>
          </div>
          <div className="fs-understage">
            <span><i /> SPECIAL ATTACK</span>
            <span>SOLAR RUPTURE <b>03</b></span>
          </div>
        </section>

        <aside className="fs-inspector">
          <div className="fs-panel-heading"><span>SEQUENCE INSPECTOR</span><i /></div>
          <div className="fs-attack">
            <span className="fs-seal">03</span>
            <div><small>ATTACK 03 · SPECIAL ATTACK</small><strong>SOLAR RUPTURE <em>(GOLD)</em></strong></div>
          </div>
          <div className="fs-readout">
            <div className="fs-index">{active === 0 ? '—' : String(active).padStart(2, '0')}<small> / {String(PHASES.length - 1).padStart(2, '0')}</small></div>
            <div><strong>{phase.title}</strong><small>{phase.duration ? `${phase.duration} ms · PROPOSED` : 'UNTIMED · REST FRAME'}</small></div>
          </div>
          <div className="fs-phase-list" role="group" aria-label="Select a sequence phase">
            {PHASES.map((item, index) => (
              <button
                type="button"
                key={item.id}
                className={`fs-phase ${index === active ? 'is-selected' : ''} ${index < active ? 'is-passed' : ''}`}
                aria-pressed={index === active}
                onClick={() => selectPhase(index)}
              >
                <span className="fs-phase-index">{index === 0 ? '—' : String(index).padStart(2, '0')}</span>
                <span className="fs-phase-text"><span>{item.title}</span><small>{item.detail}</small></span>
                <span className="fs-duration">{item.duration ? `${item.duration} ms` : 'REST'}</span>
                <i />
              </button>
            ))}
          </div>
          <div className="fs-transport">
            <button type="button" className="fs-play" onClick={play} aria-label="Play full Solar Rupture sequence">
              <span>{playing ? '↻' : '▶'}</span>{playing ? 'REPLAY SEQUENCE' : 'PLAY SEQUENCE'}
            </button>
            <button type="button" className="fs-reset" onClick={reset}>RESET</button>
          </div>
          <div className="fs-total"><span>Σ</span><p>SEQUENCE TOTAL <b>{(TOTAL / 1000).toFixed(2)} SEC</b><small>UNTIMED IDLE EXCLUDED</small></p></div>
          <div className="fs-timing">
            <div><span>PHASE BEGINS</span><b>{active === 0 ? '—' : `${elapsed} ms`}</b></div>
            <div><span>DESCENT SHAKE</span><b>2–4 px</b></div>
            <div><span>IMPACT SHAKE · SHORT BURST</span><b>10–15 px</b></div>
          </div>
          <p className="fs-note">PREPARATION 400 · WARNING 250 · DESCENT 250 · AFTERMATH 350 · RECOVERY 300 MS</p>
        </aside>
      </div>

      <footer className="fs-footer">
        <span>VISUAL REVIEW ONLY <i /> NO GAMEPLAY INTEGRATION</span>
        <span>PREPARATION → WARNING → DESCENT → IMPACT → AFTERMATH → RECOVERY</span>
      </footer>
    </main>
  );
}
