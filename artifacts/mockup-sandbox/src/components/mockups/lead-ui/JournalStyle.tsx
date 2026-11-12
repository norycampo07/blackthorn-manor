import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import './_group.css';
import './JournalStyle.css';

const leads = [
  {
    title: 'The Unrecorded Room',
    description: 'Trace the concealed space revealed by the hidden passage.',
  },
  {
    title: 'The Children of the Manor',
    description: 'Compare the signs left in the Nursery and what they suggest about the child who lived there.',
  },
  {
    title: 'The Unnamed Heir',
    description: 'Trace the missing heir through the name and family records that survived.',
  },
];

export function JournalStyle() {
  const [activeLead, setActiveLead] = useState<number | null>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const listRef = useRef<HTMLElement>(null);
  const [fullLineCounts, setFullLineCounts] = useState<number[]>(leads.map(() => 2));
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const wrapper = document.createElement('div');
      wrapper.className = 'lead-ui-root lead-journal-preview';
      Object.assign(wrapper.style, {
        position: 'absolute', visibility: 'hidden', pointerEvents: 'none',
        left: '-10000px', width: `${list.clientWidth}px`, padding: '0', minHeight: '0',
      });
      wrapper.setAttribute('aria-hidden', 'true');
      const probe = list.cloneNode(true) as HTMLElement;
      probe.removeAttribute('style');
      probe.className = 'lead-journal-list is-measuring';
      wrapper.append(probe);
      document.body.append(wrapper);
      const counts = Array.from(probe.querySelectorAll<HTMLElement>('.lead-journal-description')).map(description => {
        description.style.display = 'block';
        description.style.webkitLineClamp = 'unset';
        const lineHeight = parseFloat(getComputedStyle(description).lineHeight);
        return Math.max(1, Math.round(description.scrollHeight / lineHeight));
      });
      wrapper.remove();
      setFullLineCounts(previous => previous.every((count, index) => count === counts[index]) ? previous : counts);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    void document.fonts.ready.then(() => { if (list.isConnected) measure(); });
    measure();
    return () => observer.disconnect();
  }, []);
  useEffect(() => () => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
  }, []);

  const clearHold = () => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
  };

  const expand = (index: number) => {
    if (fullLineCounts[index] > 2) setActiveLead(index);
  };
  const allocatedLines = leads.map(() => 2);
  if (activeLead !== null) {
    let extraLines = Math.max(0, fullLineCounts[activeLead] - 2);
    // Second borrows from third; third borrows from second. Never shorten first.
    const donors = activeLead === 2 ? [1] : activeLead === 1 ? [2] : [2, 1];
    for (const donor of donors.filter(index => index < leads.length)) {
      const borrowed = Math.min(allocatedLines[donor], extraLines);
      allocatedLines[donor] -= borrowed;
      extraLines -= borrowed;
    }
    allocatedLines[activeLead] += fullLineCounts[activeLead] - 2 - extraLines;
  }

  return (
    <main className="lead-ui-root lead-journal-preview">
      <h2 className="lead-journal-heading">CURRENT LEADS</h2>
      <section ref={listRef} className="lead-journal-list" aria-label="Current investigations">
        {leads.map((lead, index) => (
          <article
            className={`lead-journal-entry ${activeLead === index ? 'is-expanded' : ''}`}
            style={{ '--description-lines': allocatedLines[index] } as CSSProperties}
            key={lead.title}
            tabIndex={0}
            aria-label={`${lead.title}. ${lead.description}`}
            aria-expanded={fullLineCounts[index] > 2 ? activeLead === index : undefined}
            onPointerEnter={event => {
              if (event.pointerType === 'mouse') expand(index);
            }}
            onPointerLeave={event => {
              if (event.pointerType === 'mouse') setActiveLead(null);
            }}
            onFocus={() => expand(index)}
            onBlur={() => setActiveLead(null)}
            onPointerDown={event => {
              if (event.pointerType !== 'touch') return;
              clearHold();
              if (fullLineCounts[index] > 2) holdTimer.current = setTimeout(() => expand(index), 450);
            }}
            onContextMenu={event => event.preventDefault()}
            onPointerUp={() => {
              clearHold();
              if (activeLead === index) setActiveLead(null);
            }}
            onPointerCancel={() => {
              clearHold();
              setActiveLead(null);
            }}
          >
            <div className="lead-journal-title-line">
              <span className="lead-journal-bullet" aria-hidden="true">•</span>
              <span className="lead-journal-title">{lead.title}</span>
            </div>
            <div className="lead-journal-description-line" aria-hidden={allocatedLines[index] === 0 || undefined}>
              <span className="lead-journal-branch" aria-hidden="true">└</span>
              <span className="lead-journal-description">{lead.description}</span>
            </div>
          </article>
        ))}
      </section>
      <section className="lead-map-position-reference" aria-label="Fixed map position reference">
        <h2 className="lead-journal-heading">INTERACTIVE MAP</h2>
        <p>Map position stays fixed</p>
        <small>Position reference only — gameplay map unchanged.</small>
      </section>
    </main>
  );
}
