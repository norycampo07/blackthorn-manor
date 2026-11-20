import './ArchiveFolioPanel.css';

const inventoryBase = '/__mockup/images/inventory/';
const previewLeads = [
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

export function ArchiveFolioPanel() {
  return (
    <main className="archive-folio" aria-label="Blackthorn Manor right-side panel">
      <div className="folio-rail">
        <div className="folio-content">
          <section className="map-card map-zoom-anchor" aria-label="Interactive Map">
            <div className="map-zoom-surface">
              <div className="rail-heading"><span>INTERACTIVE MAP</span><span className="tiny-rule" /></div>
              <div className="map-frame">
                <div className="mini-map" role="img" aria-label="Entrance Hall, with the Front Gate visited and other passages unknown">
                  <svg className="map-connectors" viewBox="0 0 280 143" preserveAspectRatio="none" aria-hidden="true">
                    <line x1="140" y1="76" x2="63" y2="36" className="visited" />
                    <line x1="140" y1="76" x2="222" y2="36" className="unexplored" />
                    <line x1="140" y1="76" x2="64" y2="111" className="unexplored" />
                    <line x1="140" y1="76" x2="219" y2="111" className="unexplored" />
                  </svg>
                  <div className="map-room map-room-main active"><span>ENTRANCE HALL</span></div>
                  <div className="map-room map-room-a visited"><span>FRONT GATE</span></div>
                  <div className="map-room map-room-b unexplored"><span>UNKNOWN</span></div>
                  <div className="map-room map-room-c unexplored"><span>UNKNOWN</span></div>
                  <div className="map-room map-room-d unexplored"><span>UNKNOWN</span></div>
                </div>
              </div>
              <span className="rail-navigation-link map-open">Open Full Map →</span>
            </div>
          </section>

          <section className="current-leads" aria-label="Current Leads">
            <h2 className="side-heading">CURRENT LEADS</h2>
            <div className="current-lead-backdrop">
              <div className="current-lead-paper-cap current-lead-paper-cap-top" aria-hidden="true" />
              <div className="current-lead-paper-middle">
                <div className="current-lead-paper-edge current-lead-paper-edge-left" aria-hidden="true" />
                <div className="current-lead-paper-edge current-lead-paper-edge-right" aria-hidden="true" />
                <div className="current-lead-paper-content">
                  <div className="current-lead-list">
                    {previewLeads.map((lead) => (
                      <article className="current-lead" key={lead.title}>
                        <span className="current-lead-title">
                          <span aria-hidden="true">•</span>
                          <span>{lead.title}</span>
                        </span>
                        <span className="current-lead-description-row">
                          <span aria-hidden="true">└</span>
                          <span className="current-lead-description">{lead.description}</span>
                        </span>
                      </article>
                    ))}
                  </div>
                </div>
              </div>
              <div className="current-lead-paper-cap current-lead-paper-cap-bottom" aria-hidden="true">
                <span className="rail-navigation-link current-lead-review">Review Memoranda →</span>
              </div>
            </div>
          </section>

          <section className="side-section inventory-summary" aria-label="Inventory snapshot">
            <div className="side-heading"><span>INVENTORY (0)</span></div>
            <div className="inventory-snapshot-labels" aria-hidden="true">
              <span>PREPARED EQUIPMENT</span>
              <span>STORED POSSESSIONS</span>
            </div>
            <div className="inventory-snapshot-block" aria-label="Prepared equipment and stored possessions">
              <section className="inventory-snapshot-equipment" aria-label="Prepared equipment">
                <img className="inventory-snapshot-banner" src={`${inventoryBase}inventory-snapshot-equipment-slot-backdrop.png`} alt="" />
                <div className="inventory-snapshot-gear-layer">
                  <div className="inventory-snapshot-gear-slot inventory-snapshot-weapon-slot" aria-label="No weapon equipped">
                  <img className="inventory-snapshot-gear-frame" src={`${inventoryBase}inventory-snapshot-weapon-slot-border.png`} alt="" />
                  </div>
                  <div className="inventory-snapshot-gear-slot inventory-snapshot-armor-slot" aria-label="No armor equipped">
                    <img className="inventory-snapshot-gear-frame" src={`${inventoryBase}inventory-snapshot-armor-slot-border.png`} alt="" />
                  </div>
                </div>
              </section>
              <div className="inventory-snapshot-grid" aria-label="Six inventory slots">
                {Array.from({ length: 6 }, (_, index) => (
                  <div className="inventory-snapshot-tile inventory-snapshot-empty-slot" key={`empty-${index}`} role="img" aria-label={`Empty inventory slot ${index + 1}`}>
                    <img className="inventory-snapshot-tile-frame" src={`${inventoryBase}inventory-snapshot-slot-backdrop-border.png`} alt="" />
                  </div>
                ))}
              </div>
            </div>
            <span className="rail-navigation-link inventory-full-link">View Full Inventory →</span>
          </section>
        </div>
      </div>
    </main>
  );
}
