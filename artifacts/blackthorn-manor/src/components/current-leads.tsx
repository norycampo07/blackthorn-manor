import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { EvaluatedLead } from '@/game/leads';
import { allocateLeadLines } from '@/game/lead-layout';

type Props = {
  leads: EvaluatedLead[];
  initialLeads?: EvaluatedLead[];
  onInitialLeadsConsumed?: () => void;
  revealedIds: string[];
  onReveal: (ids: string[]) => void;
  onOpen: (lead: EvaluatedLead) => void;
  onReviewMemoranda: () => void;
  reviewMemorandaUnread?: boolean;
  suspended?: boolean;
  presentation?: 'paper' | 'folio';
};

type OutgoingLead = { lead: EvaluatedLead; top: number; height: number };

/** Graduated from the approved journal mockup; no game state or reward mutation. */
export function CurrentLeads({ leads, initialLeads, onInitialLeadsConsumed, revealedIds, onReveal, onOpen, onReviewMemoranda, reviewMemorandaUnread = false, suspended = false, presentation = 'paper' }: Props) {
  const [displayed, setDisplayed] = useState(() => initialLeads ?? leads);
  const [leaving, setLeaving] = useState<string[]>([]);
  const [fading, setFading] = useState<string[]>([]);
  const [outgoing, setOutgoing] = useState<OutgoingLead[]>([]);
  const [arriving, setArriving] = useState<string[]>([]);
  const [glowingIds, setGlowingIds] = useState<string[]>([]);
  const [active, setActive] = useState<number | null>(null);
  const [lineCounts, setLineCounts] = useState<number[]>([]);
  const listRef = useRef<HTMLDivElement>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);
  const latest = useRef({ leads, revealedIds, onReveal });
  latest.current = { leads, revealedIds, onReveal };
  const currentKey = leads.map(lead => lead.id).join('|');
  const displayedKey = displayed.map(lead => lead.id).join('|');

  useEffect(() => {
    if (initialLeads !== undefined) onInitialLeadsConsumed?.();
  }, [initialLeads, onInitialLeadsConsumed]);

  useEffect(() => {
    if (suspended) {
      // Keep the transition state so an overlay can pause it and replay it on return.
      setFading([]);
      return;
    }
    const nextIds = new Set(leads.map(lead => lead.id));
    const removed = displayed.flatMap((lead, index) => nextIds.has(lead.id) ? [] : [{ lead, index }]);
    setActive(null);
    if (!removed.length) {
      const arrivingNow = leads.filter(lead => !displayed.some(previous => previous.id === lead.id)).map(lead => lead.id);
      setDisplayed(leads);
      setLeaving([]);
      setFading([]);
      if (!outgoing.length) setArriving(arrivingNow);
      return;
    }
    const removedIds = removed.map(({ lead }) => lead.id);
    setLeaving(removedIds);
    setFading(removedIds);
    setArriving([]);
    setOutgoing([]);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setDisplayed(latest.current.leads);
      setLeaving([]);
      setFading([]);
      return;
    }
    const midpointTimer = window.setTimeout(() => {
      const next = latest.current.leads;
      const list = listRef.current;
      const nodes = list ? Array.from(list.querySelectorAll<HTMLElement>(':scope > .current-lead:not(.lead-crossfade-out)')) : [];
      setOutgoing(removed.map(({ lead, index }) => {
        const node = nodes[index];
        const listTop = list?.getBoundingClientRect().top ?? 0;
        return {
          lead,
          top: node ? node.getBoundingClientRect().top - listTop : index * 56,
          height: node?.getBoundingClientRect().height ?? 54,
        };
      }));
      setDisplayed(next);
      setLineCounts([]);
      setLeaving([]);
      setFading([]);
      setArriving(next.filter(lead => !displayed.some(previous => previous.id === lead.id)).map(lead => lead.id));
    }, 1750);
    return () => window.clearTimeout(midpointTimer);
    // Defer a whole priority change while gameplay is obscured. The replacement
    // begins halfway through the departing Lead's fade.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentKey, suspended]);

  useEffect(() => {
    if (suspended || !outgoing.length) return;
    const timer = window.setTimeout(() => setOutgoing([]), 1750);
    return () => window.clearTimeout(timer);
  }, [outgoing, suspended]);

  useEffect(() => {
    if (suspended) {
      setGlowingIds([]);
      return;
    }
    const fresh = displayed.filter(lead => !latest.current.revealedIds.includes(lead.id)).map(lead => lead.id);
    const displayedIds = new Set(displayed.map(lead => lead.id));
    const entering = arriving.filter(id => displayedIds.has(id));
    const animationIds = [...new Set([...fresh, ...entering])];
    setArriving(animationIds);
    if (!fresh.length) {
      if (!animationIds.length) return;
      const revealTimer = window.setTimeout(() => setArriving([]), 650);
      return () => window.clearTimeout(revealTimer);
    }
    setGlowingIds(fresh);
    latest.current.onReveal(fresh);
    const glowTimer = window.setTimeout(() => setGlowingIds([]), 4300);
    const revealTimer = window.setTimeout(() => setArriving([]), 650);
    return () => { window.clearTimeout(glowTimer); window.clearTimeout(revealTimer); };
    // Persisted reveal acknowledgement must not cancel the current animation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displayedKey, suspended]);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list || !displayed.length) return;
    let alive = true;
    const measure = () => {
      if (!alive) return;
       const counts = Array.from(list.querySelectorAll<HTMLElement>(':scope > .current-lead:not(.lead-crossfade-out) .current-lead-description')).map(description => {
        const probe = description.cloneNode(true) as HTMLElement;
        Object.assign(probe.style, {
          position: 'absolute', visibility: 'hidden', pointerEvents: 'none',
          width: `${description.getBoundingClientRect().width}px`, display: 'block',
          height: 'auto', overflow: 'visible', webkitLineClamp: 'unset',
        });
        description.parentElement!.append(probe);
        const count = Math.max(1, Math.round(probe.getBoundingClientRect().height / parseFloat(getComputedStyle(probe).lineHeight)));
        probe.remove();
        return count;
      });
      setLineCounts(previous => previous.length === counts.length && previous.every((count, index) => count === counts[index]) ? previous : counts);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    void document.fonts.ready.then(measure);
    measure();
    return () => { alive = false; observer.disconnect(); };
  }, [displayedKey]);

  useEffect(() => () => { if (holdTimer.current) clearTimeout(holdTimer.current); }, []);
  const stopHold = () => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
  };
  const expand = (index: number) => {
    if ((lineCounts[index] ?? 2) > 2) setActive(index);
  };
  const allocations = allocateLeadLines(lineCounts, active, displayed.length);

  const fadeGlow = () => setGlowingIds([]);
  return <section className={`current-leads${presentation === 'folio' ? ' current-leads-in-folio' : ''}`} data-suspended={suspended || undefined}
    data-empty={!displayed.length && !outgoing.length || undefined}
    aria-label="Current Leads" data-testid="current-leads"
    onPointerEnter={event => { if (event.pointerType === 'mouse') fadeGlow(); }}
    onClick={fadeGlow}
    onFocusCapture={fadeGlow}>
    <h2 className="side-heading">CURRENT LEADS</h2>
    <div className="current-lead-backdrop">
      <div className="current-lead-paper-cap current-lead-paper-cap-top" aria-hidden="true" />
      <div className="current-lead-paper-middle">
        <div className="current-lead-paper-edge current-lead-paper-edge-left" aria-hidden="true" />
        <div className="current-lead-paper-edge current-lead-paper-edge-right" aria-hidden="true" />
        <div className="current-lead-paper-content">
          <div ref={listRef} className="current-lead-list"
            style={outgoing.length
              ? { minHeight: `${Math.max(...outgoing.map(entry => entry.top + entry.height))}px` }
              : undefined}>
            {!displayed.length && <p className="current-lead-empty"><span aria-hidden="true">└</span><span>No current leads</span></p>}
            {displayed.map((lead, index) => <button type="button" key={lead.id}
              className={`current-lead ${leaving.includes(lead.id) ? 'lead-leaving' : ''} ${fading.includes(lead.id) ? 'lead-completion-fading' : ''} ${arriving.includes(lead.id) ? 'lead-arriving' : ''}`}
              data-glowing={glowingIds.includes(lead.id) || undefined}
              style={{ '--lead-lines': allocations[index] } as CSSProperties}
              data-testid={`current-lead-${lead.id}`}
              aria-label={`${lead.title}. ${lead.description}. Open linked Memoranda`}
              aria-expanded={(lineCounts[index] ?? 2) > 2 ? active === index : undefined}
              disabled={leaving.includes(lead.id)}
              onPointerEnter={event => { if (event.pointerType === 'mouse') expand(index); }}
              onPointerLeave={event => { if (event.pointerType === 'mouse') setActive(null); }}
              onFocus={event => { if (event.currentTarget.matches(':focus-visible')) expand(index); }}
              onBlur={() => setActive(null)}
              onKeyDown={() => { held.current = false; }}
              onPointerDown={event => {
                held.current = false;
                fadeGlow();
                if (event.pointerType !== 'touch') return;
                event.currentTarget.setPointerCapture(event.pointerId);
                stopHold();
                // Even a non-truncated long press must not become an unintended navigation.
                holdTimer.current = setTimeout(() => { held.current = true; expand(index); }, 450);
              }}
              onPointerUp={() => { stopHold(); if (held.current) setActive(null); }}
              onPointerCancel={() => { stopHold(); held.current = true; setActive(null); }}
              onContextMenu={event => event.preventDefault()}
              onClick={() => {
                fadeGlow();
                if (held.current) { held.current = false; return; }
                onOpen(lead);
              }}>
              <span className="current-lead-title"><span aria-hidden="true">•</span><span>{lead.title}</span></span>
              <span className="current-lead-description-row" aria-hidden={allocations[index] === 0 || undefined}>
                <span aria-hidden="true">└</span>
                <span className="current-lead-description">{lead.description}</span>
              </span>
            </button>)}
            {outgoing.map(entry => <div key={`outgoing-${entry.lead.id}`} aria-hidden="true"
              className="current-lead lead-crossfade-out"
              style={{ '--lead-top': `${entry.top}px`, '--lead-height': `${entry.height}px`, '--lead-lines': 2 } as CSSProperties}>
              <span className="current-lead-title"><span aria-hidden="true">•</span><span>{entry.lead.title}</span></span>
              <span className="current-lead-description-row">
                <span aria-hidden="true">└</span>
                <span className="current-lead-description">{entry.lead.description}</span>
              </span>
            </div>)}
          </div>
        </div>
      </div>
      <div className="current-lead-paper-cap current-lead-paper-cap-bottom">
        <button type="button" className={`rail-navigation-link current-lead-review ${reviewMemorandaUnread ? 'rail-navigation-link-unread' : ''}`} onClick={onReviewMemoranda}>Review Memoranda →</button>
      </div>
    </div>
  </section>;
}
