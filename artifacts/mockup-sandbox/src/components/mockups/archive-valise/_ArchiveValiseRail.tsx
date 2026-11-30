import './_archive-valise.css';

const leads = [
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

const possessions = [
  { name: "Keeper's Key", src: 'icon-keepers-key.webp' },
  { name: 'Butler Key', src: 'icon-butler-key.webp' },
  { name: 'Family Seal Ring', src: 'icon-family-seal-ring.webp' },
  { name: "Keeper's Tome", src: 'icon-keepers-tome.webp' },
  { name: 'Blackthorn Journal', src: 'icon-blackthorn-journal.webp' },
  { name: 'Red Gem', src: 'icon-red-gem.webp' },
];

function InteractiveMap() {
  return (
    <section aria-label="Interactive Map">
      <h2 className="archive-valise-map-heading">INTERACTIVE MAP</h2>
      <div
        className="archive-valise-map"
        role="img"
        aria-label="Entrance Hall active, Front Gate visited, and three unknown routes"
      >
        <svg className="archive-valise-connectors" viewBox="0 0 200 116" preserveAspectRatio="none" aria-hidden="true">
          <line x1="100" y1="58" x2="34" y2="27" />
          <line className="unknown-route" x1="100" y1="58" x2="168" y2="27" />
          <line className="unknown-route" x1="100" y1="58" x2="34" y2="93" />
          <line className="unknown-route" x1="100" y1="58" x2="168" y2="93" />
        </svg>
        <span className="archive-valise-room archive-valise-room-main is-active">ENTRANCE HALL</span>
        <span className="archive-valise-room archive-valise-room-gate is-visited">FRONT GATE</span>
        <span className="archive-valise-room archive-valise-room-east">UNKNOWN</span>
        <span className="archive-valise-room archive-valise-room-west">UNKNOWN</span>
        <span className="archive-valise-room archive-valise-room-south">UNKNOWN</span>
      </div>
      <p className="archive-valise-map-link">Open Full Map →</p>
    </section>
  );
}

function TravelValise() {
  return (
    <section className="archive-valise-luggage" aria-label="Travel Valise inventory">
      <div className="archive-valise-case">
        <img
          className="archive-valise-case-art"
          src="/__mockup/images/travel-valise-inventory.png"
          alt="Open leather travel valise with a document pocket, equipment compartments, and six possession compartments"
        />
        <span className="archive-valise-equipment-item weapon" role="img" aria-label="Blackthorn Dagger">
          <img src="/__mockup/images/archive-valise/icon-blackthorn-dagger.webp" alt="" />
        </span>
        <span className="archive-valise-equipment-item armor" role="img" aria-label="Chainmail">
          <img src="/__mockup/images/archive-valise/icon-chainmail.webp" alt="" />
        </span>
        <div className="archive-valise-possession-grid" aria-label="Stored possessions">
          {possessions.map((item) => (
            <span className="archive-valise-possession-item" key={item.name} role="img" aria-label={item.name}>
              <img src={`/__mockup/images/archive-valise/${item.src}`} alt="" />
            </span>
          ))}
        </div>
      </div>
      <p className="archive-valise-inventory-link">View Full Inventory →</p>
    </section>
  );
}

export function ArchiveValiseRail({ noLeads = false }: { noLeads?: boolean }) {
  return (
    <main className="archive-valise-preview" aria-label="Blackthorn Manor archive and travel valise">
      <section className={`archive-valise-folio${noLeads ? ' is-compact' : ''}`} aria-label="Estate Archive Folio">
        <div className="archive-valise-folio-content">
          <InteractiveMap />
          <section className="archive-valise-leads" aria-label="Current Leads">
            <h2 className="archive-valise-section-title">CURRENT LEADS</h2>
            {noLeads ? (
              <p className="archive-valise-empty-note">No current leads</p>
            ) : (
              <div className="archive-valise-lead-list">
                {leads.map((lead) => (
                  <article className="archive-valise-lead" key={lead.title}>
                    <span className="archive-valise-lead-title">{lead.title}</span>
                    <span className="archive-valise-lead-description">{lead.description}</span>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </section>
      <TravelValise />
    </main>
  );
}
