import { useEffect, useLayoutEffect, useRef, useState } from 'react';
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
  const [reservedHeight, setReservedHeight] = useState<number>();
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
      const entries = Array.from(probe.querySelectorAll('.lead-journal-entry'));
      entries.forEach(entry => entry.classList.remove('is-expanded'));
      wrapper.append(probe);
      document.body.append(wrapper);
      let height = probe.getBoundingClientRect().height;
      entries.forEach(entry => {
        entry.classList.add('is-expanded');
        height = Math.max(height, probe.getBoundingClientRect().height);
        entry.classList.remove('is-expanded');
      });
      wrapper.remove();
      setReservedHeight(Math.ceil(height));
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

  return (
    <main className="lead-ui-root lead-journal-preview">
      <h2 className="lead-journal-heading">CURRENT LEADS</h2>
      <section ref={listRef} style={{ height: reservedHeight }} className={`lead-journal-list ${activeLead !== null ? 'has-expanded-lead' : ''}`} aria-label="Current investigations">
        {leads.map((lead, index) => (
          <article
            className={`lead-journal-entry ${activeLead === index ? 'is-expanded' : ''}`}
            key={lead.title}
            tabIndex={0}
            aria-label={`${lead.title}. ${lead.description}`}
            aria-expanded={activeLead === index}
            onPointerEnter={event => {
              if (event.pointerType === 'mouse') setActiveLead(index);
            }}
            onPointerLeave={event => {
              if (event.pointerType === 'mouse') setActiveLead(null);
            }}
            onFocus={() => setActiveLead(index)}
            onBlur={() => setActiveLead(null)}
            onPointerDown={event => {
              if (event.pointerType !== 'touch') return;
              clearHold();
              holdTimer.current = setTimeout(() => setActiveLead(index), 450);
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
            <div className="lead-journal-description-line">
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
