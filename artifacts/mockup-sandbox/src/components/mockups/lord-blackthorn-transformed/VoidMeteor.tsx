import { useCallback, useEffect, useRef, useState } from 'react';
import './VoidMeteor.css';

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
  { id: 'warning', title: 'Warning', duration: 250, note: 'A cold glow blooms at the strike point; a shadow crosses the stone.', detail: 'MAGIC 01 · 80% TRANSPARENT' },
  { id: 'descent', title: 'Meteor Descent', duration: 250, note: 'The meteor appears already in its final fall.', detail: 'MAGIC 02 · FINAL 20–30% · SHAKE 2–4 PX' },
  { id: 'impact', title: 'Impact', duration: 200, note: 'A white flash and hard impact rupture the scene.', detail: 'MAGIC 04 · PEAK 0.8 · END 0.752 · 110 MS FLASH' },
  { id: 'aftermath', title: 'Aftermath', duration: 250, note: 'A crater swells to 1.3225×, then fades back into the dark.', detail: 'MAGIC 03 · QUICK FADE · 250 MS · 1.3225× TOTAL' },
  { id: 'recovery', title: 'Recovery', duration: 300, note: 'The scene settles after one final jolt.', detail: '10 PX SHAKE · BRIEF FLASH' },
];

const ART = '/__mockup/images/lord-blackthorn-transformed.webp';
const EFFECTS: Record<string, string> = {
  warning: '/__mockup/images/blackthorn-magic1.png',
  descent: '/__mockup/images/blackthorn-magic2.png',
  impact: '/__mockup/images/blackthorn-magic4.png',
  aftermath: '/__mockup/images/blackthorn-magic3.png',
};
const TOTAL = PHASES.reduce((sum, phase) => sum + (phase.duration ?? 0), 0);

export function VoidMeteor() {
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
    <main className="vm-study">
      <header className="vm-header">
        <div>
          <div className="vm-kicker"><i /> BLACKTHORN MANOR <span>/</span> ATTACK MOTION STUDY</div>
          <h1>Void Meteor <em>— transformed Lord Blackthorn</em></h1>
        </div>
        <div className={`vm-status ${playing ? 'is-playing' : ''}`} role="status" aria-live="polite">
          <i /> {playing ? 'SEQUENCE IN MOTION' : active === 0 ? 'STILL FRAME' : 'PHASE HELD FOR REVIEW'}
        </div>
      </header>

      <div className="vm-layout">
        <section className="vm-stage" aria-label="Void Meteor attack visual study">
          <div className="vm-stage-top">
            <span>TRANSFORMED PHASE <b>·</b> FULL COMPOSITION</span>
            <span>{active === 0 ? 'IDLE FRAME' : `PHASE ${String(active).padStart(2, '0')} / ${String(PHASES.length - 1).padStart(2, '0')}`}</span>
          </div>
          <div className={`vm-window is-${phase.id}`} key={phase.id}>
            <div className="vm-scene">
              <img className="vm-art" src={ART} alt="Lord Blackthorn transformed, with his full celestial wings spread across the manor" />
              <div className="vm-vfx" aria-hidden="true">
                {phase.id === 'warning' && <span className="vm-warning-shadow" />}
                {phase.id === 'warning' && <span className="vm-warning-bloom" />}
                {phase.id === 'warning' && <span className="vm-warning-glow" />}
                {phase.id === 'descent' && <span className="vm-motion-line" />}
                {EFFECTS[phase.id] && <img className={`vm-effect vm-effect--${phase.id}`} src={EFFECTS[phase.id]} alt="" />}
                {phase.id === 'impact' && <span className="vm-impact-ring" />}
              </div>
              {phase.id === 'impact' && <span className="vm-impact-flash" aria-hidden="true" />}
              <div className="vm-vignette" aria-hidden="true" />
            </div>
            <div className="vm-caption"><i /> <p>{phase.note}</p> <i /></div>
          </div>
          <div className="vm-stage-bottom">
            <span>DESCENT PATH <b>FINAL 20–30% · CENTER GROUND</b></span>
            <span>ILLUSTRATION <b>CONTAIN-FIT · NO CROP</b></span>
          </div>
          <div className="vm-understage">
            <span><i /> SPECIAL ATTACK</span>
            <span>BLUE FORCE STUDY <b>01</b></span>
          </div>
        </section>

        <aside className="vm-inspector">
          <div className="vm-panel-heading"><span>SEQUENCE INSPECTOR</span><i /></div>
          <div className="vm-attack">
            <span className="vm-seal">01</span>
            <div><small>ATTACK 01 · SPECIAL ATTACK</small><strong>VOID METEOR <em>(BLUE)</em></strong></div>
          </div>
          <div className="vm-readout">
            <div className="vm-index">{active === 0 ? '—' : String(active).padStart(2, '0')}<small> / {String(PHASES.length - 1).padStart(2, '0')}</small></div>
            <div><strong>{phase.title}</strong><small>{phase.duration ? `${phase.duration} ms · ${active === PHASES.length - 1 ? 'CONFIRMED' : 'PROPOSED'}` : 'UNTIMED · REST FRAME'}</small></div>
          </div>
          <div className="vm-phase-list" role="group" aria-label="Select a sequence phase">
            {PHASES.map((item, index) => (
              <button
                type="button"
                key={item.id}
                className={`vm-phase ${index === active ? 'is-selected' : ''} ${index < active ? 'is-passed' : ''}`}
                aria-pressed={index === active}
                onClick={() => selectPhase(index)}
              >
                <span className="vm-phase-index">{index === 0 ? '—' : String(index).padStart(2, '0')}</span>
                <span className="vm-phase-text"><span>{item.title}</span><small>{item.detail}</small></span>
                <span className="vm-duration">{item.duration ? `${item.duration} ms` : 'REST'}</span>
                <i />
              </button>
            ))}
          </div>
          <div className="vm-transport">
            <button type="button" className="vm-play" onClick={play} aria-label="Play full Void Meteor sequence">
              <span>{playing ? '↻' : '▶'}</span>{playing ? 'REPLAY SEQUENCE' : 'PLAY SEQUENCE'}
            </button>
            <button type="button" className="vm-reset" onClick={reset}>RESET</button>
          </div>
          <div className="vm-total"><span>Σ</span><p>SEQUENCE TOTAL <b>{(TOTAL / 1000).toFixed(2)} SEC</b><small>UNTIMED IDLE EXCLUDED</small></p></div>
          <div className="vm-timing">
            <div><span>PHASE BEGINS</span><b>{active === 0 ? '—' : `${elapsed} ms`}</b></div>
            <div><span>DESCENT SHAKE</span><b>2–4 px</b></div>
            <div><span>IMPACT SHAKE · SHORT BURST</span><b>10–15 px</b></div>
            <div><span>RECOVERY SHAKE</span><b>10 px</b></div>
          </div>
          <p className="vm-provisional">Recovery duration: 300 ms, confirmed.</p>
        </aside>
      </div>

      <footer className="vm-footer">
        <span>VISUAL REVIEW ONLY <i /> NO GAMEPLAY INTEGRATION</span>
        <span>PREPARATION → WARNING → DESCENT → IMPACT → AFTERMATH → RECOVERY</span>
      </footer>
    </main>
  );
}
