import { useRef, useState } from 'react';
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

  const clearHold = () => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
  };

  return (
    <main className="lead-ui-root lead-journal-preview">
      <h2 className="lead-journal-heading">CURRENT LEADS</h2>
      <section className="lead-journal-list" aria-label="Current investigations">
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
    </main>
  );
}
