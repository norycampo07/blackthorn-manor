import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ResourceSpotlightEvent, SpotlightResource } from '@/game/resource-spotlights';
import { formatResourceDelta } from '@/game/resource-spotlights';
import './resource-spotlight.css';

type Phase = 'enter' | 'delta' | 'emphasis' | 'gauge' | 'retract';
type ActiveSpotlight = { event: ResourceSpotlightEvent; phase: Phase };
type Position = { top: number; left: number; width: number };

const resourceLabel: Record<SpotlightResource, string> = {
  stamina: 'STAMINA',
  fear: 'FEAR',
  skill: 'SKILL',
  luck: 'LUCK',
};

function StaminaGauge({ value, max }: { value: number; max: number }) {
  const capacity = max / 10;
  return <div className="live-rs-pips" aria-hidden="true">
    {Array.from({ length: 10 }, (_, index) => {
      const fill = Math.max(0, Math.min(1, (value - index * capacity) / capacity));
      const state = fill === 0 ? 'empty' : fill < .4 ? 'near-empty' : fill < .999 ? 'partial' : 'full';
      return <i key={index} className={`live-rs-pip is-${state}`}><b style={{ transform: `scaleX(${fill})` }} /></i>;
    })}
  </div>;
}

function FearGauge({ value }: { value: number }) {
  return <div className="live-rs-fear" aria-hidden="true">
    {Array.from({ length: 10 }, (_, index) => <i key={index} className={index < value ? 'is-awake' : 'is-dim'}>
      {index < value ? <svg viewBox="0 0 32 28"><ellipse cx="16" cy="14" rx="13" ry="12" /><circle cx="16" cy="14" r="6" /><ellipse cx="16" cy="14" rx="1.4" ry="5.4" /></svg>
        : <svg viewBox="0 0 16 26"><path d="M8 1C11 7 14 10 13 16c-.6 5-3 8-5 8s-5-3-5-7C3 12 6 10 8 1Z" /><ellipse cx="8" cy="18" rx="2" ry="3" /></svg>}
    </i>)}
  </div>;
}

function ResourceGauge({ event, progressed }: { event: ResourceSpotlightEvent; progressed: boolean }) {
  const value = progressed ? event.after : event.before;
  if (event.resource === 'stamina') return <StaminaGauge value={value} max={event.max} />;
  if (event.resource === 'fear') return <FearGauge value={value} />;
  return <div className={`live-rs-bar is-${event.resource}`} aria-hidden="true">
    <i style={{ transform: `scaleX(${Math.min(1, Math.max(0, value / event.max))})` }} />
  </div>;
}

function useAnchorPosition(resource: SpotlightResource): Position | null {
  const [position, setPosition] = useState<Position | null>(null);

  useLayoutEffect(() => {
    const update = () => {
      const anchor = document.querySelector<HTMLElement>(`[data-resource-anchor="${resource}"]`);
      const rail = document.querySelector<HTMLElement>('.character-rail');
      let rect = anchor?.getBoundingClientRect();
      if (!rect || !rect.width || !rect.height) rect = rail?.getBoundingClientRect();
      if (!rect || !rect.width || !rect.height) return;

      const maxWidth = resource === 'skill' ? 342 : resource === 'luck' ? 323 : 380;
      const width = Math.min(maxWidth, Math.max(0, window.innerWidth - 24));
      const left = Math.min(Math.max(12, rect.left), Math.max(12, window.innerWidth - width - 12));
      const rawTop = anchor?.getClientRects().length ? rect.top - 5 : rect.top + Math.min(65, rect.height * .32);
      const top = Math.min(Math.max(8, rawTop), Math.max(8, window.innerHeight - 112));
      setPosition({ top, left, width });
    };

    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    const anchor = document.querySelector<HTMLElement>(`[data-resource-anchor="${resource}"]`);
    const rail = document.querySelector<HTMLElement>('.character-rail');
    if (anchor) observer?.observe(anchor);
    if (rail && rail !== anchor) observer?.observe(rail);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
      observer?.disconnect();
    };
  }, [resource]);

  return position;
}

function SpotlightCard({ spotlight, live }: { spotlight: ActiveSpotlight; live: boolean }) {
  const position = useAnchorPosition(spotlight.event.resource);
  const { event, phase } = spotlight;
  const progressed = phase === 'gauge' || phase === 'retract';
  const delta = event.after - event.before;
  const resourceName = resourceLabel[event.resource];
  const classes = [
    'live-resource-spotlight',
    `is-${event.resource}`,
    `phase-${phase}`,
    phase === 'retract' ? 'is-retracting' : '',
    phase === 'emphasis' ? 'is-emphasized' : '',
  ].filter(Boolean).join(' ');

  return <article
    className={classes}
    style={position ? { top: position.top, left: position.left, width: position.width } : { visibility: 'hidden' }}
    role={live ? 'status' : undefined}
    aria-live={live ? 'polite' : 'off'}
    aria-label={`${resourceName} changed from ${event.before} by ${formatResourceDelta(delta)}. ${event.cause}.`}
  >
    <header className="live-rs-head">
      <span className="live-rs-cause"><i />{event.cause}</span>
      <span className="live-rs-tag">{event.resource === 'fear' ? 'THE DARK DRAWS NEAR' : 'RESOURCE CHANGE'}</span>
    </header>
    <div className="live-rs-main">
      <strong>{resourceName}</strong>
      <div className="live-rs-readout">
        <b>{event.before}</b>
        {phase !== 'enter' && <em className={phase === 'emphasis' ? 'is-focal' : ''}>{formatResourceDelta(delta)}</em>}
        <span>/ {event.max}</span>
      </div>
    </div>
    <ResourceGauge event={event} progressed={progressed} />
    <footer className="live-rs-foot">
      <span>{phase === 'gauge' ? 'GAUGE IN MOTION' : 'BEFORE THE EVENT'}</span>
      <b>{event.after} / {event.max}</b>
    </footer>
  </article>;
}

export function ResourceSpotlightSequence({
  batchId,
  events,
  onComplete,
}: {
  batchId: string;
  events: ResourceSpotlightEvent[];
  onComplete: (id: string) => void;
}) {
  const [active, setActive] = useState<ActiveSpotlight[]>([]);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const cascade = events.length > 1;
    const timings = cascade
      ? { enter: 170, delta: 100, emphasis: 140, gauge: 400, retract: 240 }
      : { enter: 260, delta: 180, emphasis: 240, gauge: 500, retract: 300 };
    const stagger = cascade ? 130 : 0;
    const phaseOffsets: [Phase, number][] = [
      ['enter', 0],
      ['delta', timings.enter],
      ['emphasis', timings.enter + timings.delta],
      ['gauge', timings.enter + timings.delta + timings.emphasis],
      ['retract', timings.enter + timings.delta + timings.emphasis + timings.gauge],
    ];
    const timers: number[] = [];
    const updatePhase = (event: ResourceSpotlightEvent, phase: Phase) => {
      setActive(current => {
        const exists = current.some(item => item.event.id === event.id);
        if (!exists) return phase === 'enter' ? [...current, { event, phase }] : current;
        return current.map(item => item.event.id === event.id ? { ...item, phase } : item);
      });
    };

    events.forEach((event, index) => {
      const startAt = index * stagger;
      phaseOffsets.forEach(([phase, offset]) => {
        timers.push(window.setTimeout(() => updatePhase(event, phase), startAt + offset));
      });
      const removeAt = startAt + Object.values(timings).reduce((total, duration) => total + duration, 0);
      timers.push(window.setTimeout(() => {
        setActive(current => current.filter(item => item.event.id !== event.id));
      }, removeAt));
    });
    const finalAt = (events.length - 1) * stagger + Object.values(timings).reduce((total, duration) => total + duration, 0) + 40;
    timers.push(window.setTimeout(() => onCompleteRef.current(batchId), finalAt));
    return () => timers.forEach(window.clearTimeout);
  }, [batchId, events]);

  return active.length ? createPortal(
    <div className="live-resource-spotlight-layer" aria-hidden="false">
      {active.map((spotlight, index) => <SpotlightCard key={spotlight.event.id} spotlight={spotlight} live={index === 0} />)}
    </div>,
    document.body,
  ) : null;
}
