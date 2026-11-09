import { useEffect, useRef } from "react";
import type { MysteriousVisionStage } from "@/game/engine";
import { ARTWORK } from "@/game/artwork";
import "./special-event-overlay.css";

const VISION_FRAMES: Record<Extract<MysteriousVisionStage, "burned-hallway" | "quarantine-room" | "barricaded-room">, {
  art: string;
  alt: string;
}> = {
  "burned-hallway": { art: ARTWORK.events["burned-hallway"], alt: "A fire-scarred manor hallway" },
  "quarantine-room": { art: ARTWORK.events["quarantine-room"], alt: "A dark corridor of sealed rooms" },
  "barricaded-room": { art: ARTWORK.events["barricaded-room"], alt: "A room barricaded from within" },
};

const AUTOMATIC_STAGES = new Set<MysteriousVisionStage>([
  "blackout", "burned-hallway", "quarantine-room", "barricaded-room",
]);

export function SpecialEventOverlay({ stage, onContinue }: {
  stage: MysteriousVisionStage;
  onContinue: () => void;
}) {
  const continueButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (stage === "burning-sensation") continueButton.current?.focus({ preventScroll: true });
    if (!AUTOMATIC_STAGES.has(stage)) return;
    const duration = stage === "blackout" ? 1050 : 1650;
    const timer = window.setTimeout(onContinue, duration);
    return () => window.clearTimeout(timer);
  }, [stage, onContinue]);

  return (
    <section className={`special-event special-event-${stage}`} role="dialog" aria-modal="true"
      aria-label={stage === "burning-sensation" ? "A burning vision begins" : "A vision of the Manor"}>
      {stage === "burning-sensation" ? (
        <div className="special-event-prose">
          <span className="special-event-kicker">THE MARK BURNS</span>
          <p>As your hand closes around the handle, a sudden burning sensation erupts beneath the mark upon your palm.</p>
          <p>The pain intensifies instantly.</p>
          <p>Before you can pull away, the room around you begins to fade.</p>
          <p>Darkness rushes forward.</p>
          <button ref={continueButton} className="special-event-continue" onClick={onContinue}>Continue <span aria-hidden="true">→</span></button>
        </div>
      ) : stage === "blackout" ? (
        <div className="special-event-blackout" aria-label="The vision fades to black" />
      ) : (
        <div className="special-event-frame" key={stage}>
          <img src={`${import.meta.env.BASE_URL}${VISION_FRAMES[stage].art.replace(/^\//, "")}`}
            alt={VISION_FRAMES[stage].alt} draggable={false} />
          <div className="special-event-frame-shade" aria-hidden="true" />
          <div className="special-event-distortion" aria-hidden="true" />
          <span className="sr-only" aria-live="polite">A flash of a remembered place.</span>
        </div>
      )}
    </section>
  );
}
