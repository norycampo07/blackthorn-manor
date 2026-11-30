import { useEffect, useRef, useState } from 'react';
import { ArrowRight, BadgeCheck, Heart, RotateCcw, Sparkles, Swords } from 'lucide-react';
import './ResourceSpotlightStudy.css';

type Resource = 'STAMINA' | 'FEAR' | 'SKILL' | 'LUCK';
type EventSample = { resource: Resource; cause: string; before: number; delta: number; max: number };
type SpotlightPhase = 'enter' | 'delta' | 'emphasis' | 'gauge' | 'settle' | 'retract';
type ActiveSpotlight = { id: number; event: EventSample; phase: SpotlightPhase; progressed: boolean; cascade: boolean };

const EVENTS: Record<Resource, EventSample> = {
  STAMINA: { resource: 'STAMINA', cause: 'Shadow Hound Strike', before: 25, delta: -2, max: 25 },
  FEAR: { resource: 'FEAR', cause: 'The Kindred Draws Close', before: 4, delta: 2, max: 10 },
  SKILL: { resource: 'SKILL', cause: 'Forced Entry', before: 8, delta: -1, max: 10 },
  LUCK: { resource: 'LUCK', cause: 'Misfortune', before: 10, delta: -1, max: 10 },
};
const KINDRED_STAMINA_EVENT: EventSample = { ...EVENTS.STAMINA, cause: 'The Kindred Draws Close' };
const DEFAULT_STAMINA_SEGMENT_PREVIEW: EventSample = { ...EVENTS.STAMINA, delta: -4 };
const CASCADE_EVENTS: EventSample[] = [
  KINDRED_STAMINA_EVENT,
  EVENTS.FEAR,
  { ...EVENTS.SKILL, cause: 'The Kindred Draws Close' },
  { ...EVENTS.LUCK, cause: 'The Kindred Draws Close' },
];
const CASCADE_STAGGER_MS = 130;
const SINGLE_EVENT_TIMING = { enter: 320, delta: 280, emphasis: 540, gauge: 900, settle: 720, retract: 460 };
const CASCADE_EVENT_TIMING = { enter: 180, delta: 90, emphasis: 150, gauge: 330, settle: 120, retract: 180 };
const RESOURCE_ORDER: Resource[] = ['STAMINA', 'SKILL', 'LUCK', 'FEAR'];
const ROW_TOP: Record<Resource, number> = { STAMINA: 178, SKILL: 243, LUCK: 307, FEAR: 422 };
const finalValue = (event: EventSample) => Math.max(0, Math.min(event.max, event.before + event.delta));
const deltaText = (delta: number) => `${delta > 0 ? '+' : '−'}${Math.abs(delta)}`;

function StaminaSegments({ value, large = false, rapid = false }: { value: number; large?: boolean; rapid?: boolean }) {
  const segmentCapacity = 25 / 10;
  const segments = Array.from({ length: 10 }, (_, index) => {
    const remaining = Math.max(0, Math.min(segmentCapacity, value - index * segmentCapacity));
    const fill = remaining / segmentCapacity;
    const state = fill <= 0 ? 'is-empty' : fill >= 0.999 ? 'is-full' : fill <= 0.4 ? 'is-near-empty' : 'is-minor';
    return { index, fill, state };
  });

  return <div
    className={large ? 'rs-large-pips' : 'rs-pips'}
    role="img"
    aria-label={`${value} of 25 stamina`}
  >
    {segments.map(({ index, fill, state }) =>
      <i key={index} className={`rs-segment ${state}`}>
          <span style={{ transform: `scaleX(${fill})`, transitionDuration: rapid ? '0.34s' : undefined }} />
      </i>
    )}
  </div>;
}

function FearMarks({ level }: { level: number }) {
  return <div className="rs-fear-marks" aria-hidden="true">
    {Array.from({ length: 10 }, (_, i) => i < level
      ? <span key={i} className="rs-eye"><svg viewBox="0 0 32 28"><ellipse cx="16" cy="14" rx="13" ry="12" /><path d="M4 10l5 2-1-5m1 5 3 2M27 8l-4 4 3 2m-3-2-3 1M6 21l5-3 1 4m-1-4 3-1M26 21l-4-3 1 5" /><circle cx="16" cy="14" r="6.4" /><ellipse cx="16" cy="14" rx="1.4" ry="5.6" /></svg></span>
      : <span key={i} className="rs-flame"><svg viewBox="0 0 16 26"><path d="M8 1C11 7 14 10 13 16c-.6 5-3 8-5 8s-5-3-5-7C3 12 6 10 8 1Z" /><ellipse cx="8" cy="18" rx="2" ry="3.4" /></svg></span>)}
  </div>;
}

function ResourceMark({ resource, value }: { resource: Resource; value: number }) {
  if (resource === 'FEAR') return <FearMarks level={value} />;
  if (resource === 'STAMINA') return <StaminaSegments value={value} />;
  return <div className={`rs-bar ${resource.toLowerCase()}`} aria-hidden="true"><i style={{ width: `${Math.min(100, value * 10)}%` }} /></div>;
}

function SpotlightGauge({ event, progressed, rapid }: { event: EventSample; progressed: boolean; rapid: boolean }) {
  const value = progressed ? finalValue(event) : event.before;
  if (event.resource === 'STAMINA') {
    return <StaminaSegments value={value} large rapid={rapid} />;
  }
  if (event.resource === 'FEAR') return <FearMarks level={value} />;
  return <div className={`rs-large-bar ${event.resource.toLowerCase()}`}><i style={{ transform: `scaleX(${value / event.max})`, transitionDuration: rapid ? '0.34s' : undefined }} /></div>;
}

export function ResourceSpotlightStudy() {
  const [activeSpotlights, setActiveSpotlights] = useState<ActiveSpotlight[]>([
    { id: 0, event: DEFAULT_STAMINA_SEGMENT_PREVIEW, phase: 'emphasis', progressed: true, cascade: false },
  ]);
  const [values, setValues] = useState<Record<Resource, number>>({ STAMINA: 21, FEAR: 4, SKILL: 8, LUCK: 10 });
  const timers = useRef<number[]>([]);
  const sequenceId = useRef(0);
  const nextSpotlightId = useRef(0);
  const [sequenceNote, setSequenceNote] = useState(false);

  const clearTimers = () => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
  };
  const updateSpotlight = (id: number, updates: Partial<ActiveSpotlight>) => {
    setActiveSpotlights(current => current.map(spotlight => spotlight.id === id ? { ...spotlight, ...updates } : spotlight));
  };
  const schedulePhase = (generation: number, delay: number, callback: () => void) => {
    timers.current.push(window.setTimeout(() => {
      if (sequenceId.current === generation) callback();
    }, delay));
  };
  const runEvent = (event: EventSample, generation: number, cascade = false) => {
    const id = ++nextSpotlightId.current;
    const timing = cascade ? CASCADE_EVENT_TIMING : SINGLE_EVENT_TIMING;
    setValues(current => ({ ...current, [event.resource]: event.before }));
    setActiveSpotlights(current => [
      ...current,
      { id, event, phase: 'enter', progressed: false, cascade },
    ]);
    schedulePhase(generation, timing.enter, () => {
      updateSpotlight(id, { phase: 'delta' });
      schedulePhase(generation, timing.delta, () => {
        updateSpotlight(id, { phase: 'emphasis' });
        schedulePhase(generation, timing.emphasis, () => {
          updateSpotlight(id, { phase: 'gauge', progressed: true });
          schedulePhase(generation, timing.gauge, () => {
            updateSpotlight(id, { phase: 'settle' });
            schedulePhase(generation, timing.settle, () => {
              updateSpotlight(id, { phase: 'retract' });
              schedulePhase(generation, timing.retract, () => {
                setValues(current => ({ ...current, [event.resource]: finalValue(event) }));
                setActiveSpotlights(current => current.filter(spotlight => spotlight.id !== id));
              });
            });
          });
        });
      });
    });
  };
  const replayEvent = (event: EventSample) => {
    clearTimers();
    const generation = ++sequenceId.current;
    setSequenceNote(false);
    setActiveSpotlights([]);
    runEvent(event, generation);
  };
  const replay = (resource: Resource) => replayEvent(EVENTS[resource]);
  const replayStamina = (delta: number) => replayEvent({ ...EVENTS.STAMINA, delta });
  const playCascade = () => {
    clearTimers();
    const generation = ++sequenceId.current;
    setActiveSpotlights([]);
    setValues({ STAMINA: 25, FEAR: 4, SKILL: 8, LUCK: 10 });
    setSequenceNote(true);
    CASCADE_EVENTS.forEach((event, index) => {
      timers.current.push(window.setTimeout(() => {
        if (sequenceId.current === generation) runEvent(event, generation, true);
      }, index * CASCADE_STAGGER_MS));
    });
  };
  const reset = () => {
    clearTimers();
    sequenceId.current += 1;
    setActiveSpotlights([]);
    setValues({ STAMINA: 25, FEAR: 4, SKILL: 8, LUCK: 10 });
    setSequenceNote(false);
  };
  useEffect(() => () => clearTimers(), []);

  return <main className="resource-study">
    <header className="rs-header">
      <div>
        <div className="rs-kicker"><span /> BLACKTHORN MANOR <i>/</i> BATTLE PRESENTATION STUDY</div>
        <h1>The resource <em>is the event.</em></h1>
      </div>
      <div className="rs-header-state"><span /> REVIEW ONLY <b>·</b> DESKTOP</div>
    </header>

    <div className="rs-workspace">
      <section className="rs-board" aria-label="Battle scene resource spotlight prototype">
        <aside className="rs-rail">
          <div className="rs-rail-heading">THE HEIR <i /></div>
          <div className="rs-initial">R</div>
          <h2>Ric</h2><p className="rs-kicker-small">RETURNED BLOODLINE</p>
          <div className="rs-stat-list">
          {(['STAMINA', 'SKILL', 'LUCK'] as Resource[]).map(resource => {
              const value = values[resource];
              return <div key={resource} className={`rs-stat ${resource === 'FEAR' ? 'fear-stat' : ''}`} data-resource={resource}>
                <div className="rs-stat-label">
                  <span>{resource === 'STAMINA' ? <Heart size={14} /> : resource === 'SKILL' ? <Swords size={14} /> : resource === 'LUCK' ? <Sparkles size={14} /> : null}{resource}</span>
                  <b>{resource === 'LUCK' ? value : `${value} / ${resource === 'STAMINA' ? 25 : 10}`}</b>
                </div>
                <ResourceMark resource={resource} value={value} />
              </div>;
            })}
          </div>
          <div className="rs-score"><span>HOUSE SCORE</span><b>435</b></div>
          {(() => {
            const resource: Resource = 'FEAR';
            const value = values[resource];
            return <div className="rs-stat fear-stat" data-resource={resource}>
              <div className="rs-stat-label"><span>FEAR</span><b>{value} / 10</b></div>
              <ResourceMark resource={resource} value={value} />
            </div>;
          })()}
          <div className="rs-rail-counts">
            <div><Swords size={13} /><span>ENEMIES DEFEATED</span><b>0</b></div>
            <div><BadgeCheck size={13} /><span>ACHIEVEMENTS</span><b>5</b></div>
          </div>
        </aside>

        <section className="rs-stage">
          <img className="rs-hound-art" src="/__mockup/images/resource-spotlight-shadow-hound.webp" alt="The Shadow Hound crouches in a ruined manor gallery" />
          <div className="rs-stage-shade" />
          <div className="rs-scene-top"><span>WEST GALLERY <i /> ENCOUNTER</span><span>THE HOUSE HOLDS ITS BREATH</span></div>
          <div className="rs-monster-title"><span>HOSTILE PRESENCE</span><h2>Shadow Hound</h2></div>
          <div className="rs-scene-caption">A dog-shaped absence with too many joints.</div>
        </section>

        <aside className="rs-actions">
          <div className="rs-rail-heading">YOUR NEXT BREATH <i /></div>
          <h2>What will you do?</h2>
          <div className="rs-attack-button"><Swords size={15} /> ATTACK <ArrowRight size={14} /></div>
          <div className="rs-secondary"><span>ITEM</span><span>FLEE</span></div>
          <div className="rs-log"><small>COMBAT LOG</small><p>The Hound moves without warning.</p><p>Its claws find the space beneath your guard.</p></div>
        </aside>

        {activeSpotlights.map(spotlight => {
          const { event, phase, progressed, cascade } = spotlight;
          const showDelta = phase === 'delta' || phase === 'emphasis' || phase === 'gauge';
          const settled = phase === 'settle';
          return <article
            key={spotlight.id}
            className={`rs-spotlight ${phase === 'settle' ? 'is-settled' : ''} ${phase === 'retract' ? 'is-retracting' : ''} ${cascade ? 'is-cascade' : ''} ${event.resource === 'FEAR' ? 'is-fear' : ''}`}
            style={{ top: ROW_TOP[event.resource] }}
            aria-live={cascade ? 'off' : 'polite'}
            aria-label={`${event.resource} changed: ${event.before} ${deltaText(event.delta)}, cause ${event.cause}`}
          >
            <div className="rs-spotlight-head">
              <span className="rs-cause"><i /> {event.cause}</span>
              <span className="rs-event-tag">{cascade ? 'CHAIN REACTION' : event.resource === 'FEAR' ? 'THE DARK DRAWS NEAR' : 'RESOURCE LOST'}</span>
            </div>
            <div className="rs-spotlight-main">
              <div className="rs-resource-name">{event.resource}</div>
              <div className="rs-readout">
                <b>{settled ? finalValue(event) : event.before}</b>
                {showDelta && <em className={phase === 'emphasis' ? 'is-focal' : ''}>({deltaText(event.delta)})</em>}
                <span>/ {event.max}</span>
              </div>
            </div>
            <SpotlightGauge event={event} progressed={progressed} rapid={cascade} />
            <div className="rs-gauge-foot">
              <span>{settled ? 'FINAL VALUE' : phase === 'gauge' ? 'GAUGE IN MOTION' : progressed ? 'AFTER THE EVENT' : 'BEFORE THE EVENT'}</span>
              <b>{progressed ? finalValue(event) : event.before} / {event.max}</b>
            </div>
          </article>;
        })}
      </section>

      <aside className="rs-inspector">
        <div className="rs-inspector-top"><div className="rs-kicker"><span /> PRESENTATION CONTROLS</div><h2>Resource spotlight</h2><p>Choose an event to interrupt the battle, then watch it return to the rail.</p></div>
        <div className="rs-example-list">
          {RESOURCE_ORDER.map((resource, i) => {
            const event = EVENTS[resource];
            const selected = activeSpotlights.some(spotlight => spotlight.event.resource === resource
              && (resource !== 'STAMINA' || spotlight.event.delta === EVENTS.STAMINA.delta));
            return <button key={resource} type="button" className={`rs-example ${selected ? 'is-selected' : ''}`} onClick={() => replay(resource)}>
              <span className="rs-example-index">0{i + 1}</span>
              <span className="rs-example-copy"><b>{resource}</b><small>{event.cause}</small></span>
              <span className={`rs-example-delta ${event.delta > 0 ? 'positive' : ''}`}>{deltaText(event.delta)}</span>
              <RotateCcw size={13} />
            </button>;
          })}
        </div>
        <section className="rs-stamina-tests" aria-label="Stamina segment loss examples">
          <div className="rs-stamina-tests-heading"><span>STAMINA LOSS</span><small>PARTIAL SEGMENTS</small></div>
          <div className="rs-stamina-test-buttons">
            <button type="button" className={activeSpotlights.some(spotlight => spotlight.event.resource === 'STAMINA' && spotlight.event.delta === -1) ? 'is-selected' : ''} onClick={() => replayStamina(-1)} aria-label="Preview one stamina lost, orange partial segment">
              <b>−1</b><small>ORANGE</small>
            </button>
            <button type="button" className={activeSpotlights.some(spotlight => spotlight.event.resource === 'STAMINA' && spotlight.event.delta === -2) ? 'is-selected' : ''} onClick={() => replayStamina(-2)} aria-label="Preview two stamina lost, red near-empty segment">
              <b>−2</b><small>RED</small>
            </button>
            <button type="button" className={activeSpotlights.some(spotlight => spotlight.event.resource === 'STAMINA' && spotlight.event.delta === -4) ? 'is-selected' : ''} onClick={() => replayStamina(-4)} aria-label="Preview four stamina lost, one segment removed">
              <b>−4</b><small>SEGMENT LOST</small>
            </button>
          </div>
          <p>Gold is full. Orange depletes; red is near empty. At zero, the segment disappears.</p>
        </section>
        <button className={`rs-sequence-button ${sequenceNote ? 'is-playing' : ''}`} type="button" onClick={playCascade}>
          <span className="rs-sequence-icon"><Swords size={16} /></span>
          <span><b>Play cascading event</b><small>Stamina → Fear → Skill → Luck · 130 ms apart</small></span>
          <ArrowRight size={15} />
        </button>
        {sequenceNote && <p className="rs-illustrative" aria-live="polite">Illustrative values; each spotlight begins before the previous one finishes.</p>}
        <button className="rs-reset" type="button" onClick={reset}><RotateCcw size={13} /> Reset all examples</button>
        <div className="rs-reading-note"><span>READING THE MOMENT</span><p>Old value and cause arrive first. The gauge resolves. The rail keeps the final value.</p></div>
      </aside>
    </div>
    <footer className="rs-footer"><span>RESOURCE SPOTLIGHT <i /> PROTOTYPE 01</span><span>STATIC PREVIEW · NO GAME STATE CONNECTED</span></footer>
  </main>;
}

export default ResourceSpotlightStudy;
