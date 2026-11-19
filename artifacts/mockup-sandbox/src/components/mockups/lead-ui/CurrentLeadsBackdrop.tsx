import './_group.css';
import './CurrentLeadsBackdrop.css';

const leadExamples = [
  {
    title: 'The Unrecorded Room',
    description: 'Trace the concealed space revealed by the hidden passage.',
  },
  {
    title: 'Inherited, Not Built',
    description: 'Establish what the family inherited and what the records say about the estate.',
  },
  {
    title: 'The Family Record That Doesn’t Reconcile',
    description: 'Determine why parts of the Blackthorn family history refuse to align.',
  },
];

const states = [
  { label: 'NO ACTIVE LEADS', leads: [] },
  { label: 'ONE ACTIVE LEAD', leads: leadExamples.slice(0, 1) },
  { label: 'TWO ACTIVE LEADS', leads: leadExamples.slice(0, 2) },
  { label: 'THREE ACTIVE LEADS', leads: leadExamples },
];

function JournalBackdrop({ label, leads }: (typeof states)[number]) {
  return (
    <article className="leads-backdrop-state">
      <p className="leads-backdrop-state-label">{label}</p>
      <section className="leads-backdrop-panel" aria-label={`Current Leads: ${label.toLowerCase()}`}>
        <h2 className="leads-backdrop-heading">CURRENT LEADS</h2>
        <div className="leads-paper">
          <div className="leads-paper-cap leads-paper-cap-top" aria-hidden="true" />
          <div className="leads-paper-middle">
            <div className="leads-paper-edge leads-paper-edge-left" aria-hidden="true" />
            <div className="leads-paper-edge leads-paper-edge-right" aria-hidden="true" />
            <div className="leads-paper-content">
              {leads.length ? (
                <div className="leads-paper-list">
                  {leads.map((lead) => (
                    <div className="leads-paper-item" key={lead.title}>
                      <div className="leads-paper-title">
                        <span aria-hidden="true">•</span>
                        <span>{lead.title}</span>
                      </div>
                      <div className="leads-paper-description">
                        <span aria-hidden="true">└</span>
                        <span>{lead.description}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="leads-paper-empty">
                  <span aria-hidden="true">└</span>
                  <span>No current leads</span>
                </p>
              )}
              <div className="leads-paper-footer">Review Memoranda →</div>
            </div>
          </div>
          <div className="leads-paper-cap leads-paper-cap-bottom" aria-hidden="true" />
        </div>
      </section>
    </article>
  );
}

export function CurrentLeadsBackdrop() {
  return (
    <main className="leads-backdrop-study">
      <header className="leads-backdrop-intro">
        <span>JOURNAL PAGE STUDY</span>
        <h1>Current Leads</h1>
        <p>Fixed paper edges frame a textured center that grows with the active notes.</p>
      </header>
      <div className="leads-backdrop-grid">
        {states.map((state) => <JournalBackdrop key={state.label} {...state} />)}
      </div>
    </main>
  );
}
