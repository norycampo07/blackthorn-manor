import { useEffect, useRef } from "react";
import type { MysteriousVisionStage } from "@/game/engine";
import { ARTWORK } from "@/game/artwork";
import "./special-event-overlay.css";

const VISION_STAGES = ["burned-hallway", "quarantine-room", "barricaded-room"] as const;
type VisionStage = typeof VISION_STAGES[number];

const VISION_FRAMES: Record<VisionStage, { art: string; alt: string }> = {
  "burned-hallway": {
    art: ARTWORK.events["burned-hallway"],
    alt: "A fire-scarred manor hallway",
  },
  "quarantine-room": {
    art: ARTWORK.events["quarantine-room"],
    alt: "A dark corridor of sealed rooms",
  },
  "barricaded-room": {
    art: ARTWORK.events["barricaded-room"],
    alt: "A room barricaded from within",
  },
};

const AUTOMATIC_STAGES = new Set<MysteriousVisionStage>([
  "blackout",
  "burned-hallway",
  "quarantine-room",
  "barricaded-room",
]);

export function SpecialEventOverlay({ stage, onContinue }: {
  stage: MysteriousVisionStage;
  onContinue: () => void;
}) {
  const continueButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (stage === "burning-sensation") continueButton.current?.focus({ preventScroll: true });
    if (!AUTOMATIC_STAGES.has(stage)) return;
    // Each fragment has room to settle; the following scene dissolves over it.
    const duration = stage === "blackout" ? 1450 : 5850;
    const timer = window.setTimeout(onContinue, duration);
    return () => window.clearTimeout(timer);
  }, [stage, onContinue]);

  const activeVision = VISION_STAGES.includes(stage as VisionStage) ? stage as VisionStage : null;

  return (
    <section
      className={`special-event special-event-${stage}`}
      role="dialog"
      aria-modal="true"
      aria-label={stage === "burning-sensation" ? "A burning vision begins" : "A vision of the Manor"}
      data-testid="overlay-special-event"
    >
      {stage === "burning-sensation" ? (
        <div className="special-event-prose" data-testid="content-burning-sensation">
          <span className="special-event-kicker">THE MARK BURNS</span>
          <p>As your hand closes around the handle, a sudden burning sensation erupts beneath the mark upon your palm.</p>
          <p>The pain intensifies instantly.</p>
          <p>Before you can pull away, the room around you begins to fade.</p>
          <p>Darkness rushes forward.</p>
          <button
            ref={continueButton}
            type="button"
            className="special-event-continue"
            onClick={onContinue}
            data-testid="button-continue-vision"
          >
            Continue <span aria-hidden="true">→</span>
          </button>
        </div>
      ) : stage === "blackout" ? (
        <div className="special-event-blackout" aria-label="The vision fades to black" />
      ) : (
        <div className="special-event-memory" data-testid="content-manor-memory">
          {VISION_STAGES.map((visionStage, index) => (
            <div
              className={`special-event-frame${activeVision === visionStage ? " is-current" : ""}`}
              key={visionStage}
              aria-hidden="true"
              data-testid={`image-memory-fragment-${index + 1}`}
            >
              <img
                src={`${import.meta.env.BASE_URL}${VISION_FRAMES[visionStage].art.replace(/^\//, "")}`}
                alt=""
                draggable={false}
              />
            </div>
          ))}
          <div className="special-event-frame-shade" aria-hidden="true" />
          <div className="special-event-distortion" aria-hidden="true" />
          <div className="special-event-smoke" aria-hidden="true" />
          <div className="special-event-embers" aria-hidden="true" />
          <span className="sr-only" aria-live="polite">
            {activeVision ? VISION_FRAMES[activeVision].alt : "A flash of a remembered place."}
          </span>
        </div>
      )}
    </section>
  );
}
