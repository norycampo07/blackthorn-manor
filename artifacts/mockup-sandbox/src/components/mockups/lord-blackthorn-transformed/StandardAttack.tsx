import { useCallback, useEffect, useRef, useState } from "react";
import "./StandardAttack.css";

type PhaseId = "idle" | "preparation" | "warning" | "void" | "star" | "solar" | "aftermath" | "recovery";

type Phase = {
  id: PhaseId;
  title: string;
  duration: number | null;
  note: string;
  detail: string;
};

const PHASES: Phase[] = [
  { id: "idle", title: "Idle", duration: null, note: "The transformed lord waits beneath the manor’s broken firmament.", detail: "FULL ART · REST" },
  { id: "preparation", title: "Preparation", duration: 400, note: "The edges of the scene close in; the heavens begin to fracture.", detail: "400 MS · 108% ZOOM · 70% INNER-EDGE SHADE" },
  { id: "warning", title: "Warning", duration: 250, note: "A cold glyph gathers on the stone before the first falling star.", detail: "MAGIC 01 · PURPLE-TINTED · 80% TRANSPARENT" },
  { id: "void", title: "Void Descent", duration: 250, note: "The blue meteor tears down from the western dark.", detail: "MAGIC 02 · LEFT DESCENT · NO IMPACT EFFECT" },
  { id: "star", title: "Star Descent", duration: 250, note: "A violet star follows from the upper right and fades into the dark.", detail: "STAR DESCENT · UPPER RIGHT · NO IMPACT EFFECT" },
  { id: "solar", title: "Solar Descent", duration: 250, note: "The final shard falls on the centerline from directly overhead.", detail: "SOLAR DESCENT · CENTER TOP · NO IMPACT EFFECT" },
  { id: "aftermath", title: "Aftermath", duration: 650, note: "Light breaks across the hall; Blackthorn’s thorns claim the frame.", detail: "150 MS FULL FLASH · 500 MS VINES + EDGE VIGNETTE" },
  { id: "recovery", title: "Recovery", duration: 300, note: "The last briars fade as the camera settles into the dark.", detail: "300 MS VINE FADE · 10 PX SETTLING SHAKE" },
];

type DescentId = "void" | "star" | "solar";

const ART = "/__mockup/images/lord-blackthorn-transformed.webp";
const THORNS = "/__mockup/images/standard-attack-black-thorns.png";
const DESCENTS: Record<DescentId, { asset: string; impact: string | null; label: string }> = {
  void: {
    asset: "/__mockup/images/standard-attack-void-descent.png",
    impact: null,
    label: "Blue void meteor",
  },
  star: {
    asset: "/__mockup/images/standard-attack-star-descent.png",
    impact: null,
    label: "Violet falling star",
  },
  solar: {
    asset: "/__mockup/images/standard-attack-solar-descent.png",
    impact: null,
    label: "Gold solar shard",
  },
};
const TOTAL = PHASES.reduce((sum, phase) => sum + (phase.duration ?? 0), 0);

export function StandardAttack() {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timers = useRef<number[]>([]);
  const phase = PHASES[active];
  const descent = phase.id === "void" || phase.id === "star" || phase.id === "solar"
    ? DESCENTS[phase.id]
    : null;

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
    <main className="sa-study">
      <header className="sa-header">
        <div>
          <div className="sa-kicker"><i /> BLACKTHORN MANOR <span>/</span> ATTACK MOTION STUDY</div>
          <h1>Meteor Shower <em>— transformed Lord Blackthorn</em></h1>
        </div>
        <div className={`sa-status ${playing ? "is-playing" : ""}`} role="status" aria-live="polite">
          <i /> {playing ? "SEQUENCE IN MOTION" : active === 0 ? "STILL FRAME" : "PHASE HELD FOR REVIEW"}
        </div>
      </header>

      <div className="sa-layout">
        <section className="sa-stage" aria-label="Lord Blackthorn standard attack visual study">
          <div className="sa-stage-top">
            <span>TRANSFORMED PHASE <b>·</b> FULL COMPOSITION</span>
            <span>{active === 0 ? "IDLE FRAME" : `PHASE ${String(active).padStart(2, "0")} / ${String(PHASES.length - 1).padStart(2, "0")}`}</span>
          </div>

          <div className={`sa-window is-${phase.id}`} key={phase.id}>
            <div className="sa-scene">
              <img className="sa-art" src={ART} alt="Lord Blackthorn transformed, wings spread in the ruined manor" />

              <div className="sa-vfx" aria-hidden="true">
                {phase.id === "warning" && <span className="sa-warning-shadow" />}
                {phase.id === "warning" && <span className="sa-warning-bloom" />}
                {phase.id === "warning" && <span className="sa-warning-glow" />}
                {phase.id === "warning" && (
                  <img className="sa-effect sa-effect--warning" src="/__mockup/images/blackthorn-magic1.png" alt="" />
                )}
                {descent && (
                  <>
                    {descent.impact && <span className="sa-descent-glint" />}
                    <img
                      className={`sa-effect sa-comet sa-comet--${phase.id}`}
                      src={descent.asset}
                      alt=""
                    />
                    {descent.impact && (
                      <img
                        className={`sa-effect sa-impact sa-impact--${phase.id}`}
                        src={descent.impact}
                        alt=""
                      />
                    )}
                  </>
                )}
              </div>

              {phase.id === "preparation" && <div className="sa-prep-vignette" aria-hidden="true" />}
              {(phase.id === "aftermath" || phase.id === "recovery") && (
                <>
                  <div className={`sa-edge-vignette ${phase.id === "recovery" ? "is-resting" : ""}`} aria-hidden="true" />
                  <img
                    className={`sa-thorns ${phase.id === "recovery" ? "is-resting" : ""}`}
                    src={THORNS}
                    alt=""
                    aria-hidden="true"
                  />
                </>
              )}
              {phase.id === "aftermath" && <div className="sa-full-flash" aria-hidden="true" />}
            </div>
            <div className="sa-caption"><i /><p>{phase.note}</p><i /></div>
          </div>

          <div className="sa-stage-bottom">
            <span>THREE-BEAT SHOWER <b>VOID → STAR → SOLAR</b></span>
            <span>ART <b>CONTAIN-FIT · NO CROP</b></span>
          </div>
          <div className="sa-understage">
            <span><i /> STANDARD ATTACK VARIANT</span>
            <span>METEOR SHOWER <b>04</b></span>
          </div>
        </section>

        <aside className="sa-inspector">
          <div className="sa-panel-heading"><span>SEQUENCE INSPECTOR</span><i /></div>
          <div className="sa-attack">
            <span className="sa-seal">04</span>
            <div><small>ATTACK 04 · STANDARD VARIANT</small><strong>METEOR SHOWER <em>(TRIPLE DESCENT)</em></strong></div>
          </div>
          <div className="sa-readout">
            <div className="sa-index">{active === 0 ? "—" : String(active).padStart(2, "0")}<small> / {String(PHASES.length - 1).padStart(2, "0")}</small></div>
            <div><strong>{phase.title}</strong><small>{phase.duration ? `${phase.duration} ms · PROPOSED` : "UNTIMED · REST FRAME"}</small></div>
          </div>

          <div className="sa-phase-list" role="group" aria-label="Select a meteor shower phase">
            {PHASES.map((item, index) => (
              <button
                type="button"
                key={item.id}
                className={`sa-phase ${index === active ? "is-selected" : ""} ${index < active ? "is-passed" : ""}`}
                aria-pressed={index === active}
                onClick={() => selectPhase(index)}
              >
                <span className="sa-phase-index">{index === 0 ? "—" : String(index).padStart(2, "0")}</span>
                <span className="sa-phase-text"><span>{item.title}</span><small>{item.detail}</small></span>
                <span className="sa-duration">{item.duration ? `${item.duration} ms` : "REST"}</span>
                <i />
              </button>
            ))}
          </div>

          <div className="sa-transport">
            <button type="button" className="sa-play" onClick={play} aria-label="Play the full Meteor Shower sequence">
              <span>{playing ? "↻" : "▶"}</span>{playing ? "REPLAY SEQUENCE" : "PLAY SEQUENCE"}
            </button>
            <button type="button" className="sa-reset" onClick={reset}>RESET</button>
          </div>
          <div className="sa-total"><span>Σ</span><p>SEQUENCE TOTAL <b>{(TOTAL / 1000).toFixed(2)} SEC</b><small>UNTIMED IDLE EXCLUDED</small></p></div>
          <div className="sa-timing">
            <div><span>PHASE BEGINS</span><b>{active === 0 ? "—" : `${elapsed} ms`}</b></div>
            <div><span>IMPACT BEATS</span><b>VOID · STAR · SOLAR</b></div>
            <div><span>AFTERMATH REVEAL</span><b>150 + 500 ms</b></div>
          </div>
          <p className="sa-note">PREPARATION 400 · WARNING 250 · EACH DESCENT 250 · AFTERMATH 650 · RECOVERY 300 MS</p>
        </aside>
      </div>

      <footer className="sa-footer">
        <span>VISUAL REVIEW ONLY <i /> NO GAMEPLAY INTEGRATION</span>
        <span>PREPARATION → WARNING → VOID → STAR → SOLAR → AFTERMATH → RECOVERY</span>
      </footer>
    </main>
  );
}
