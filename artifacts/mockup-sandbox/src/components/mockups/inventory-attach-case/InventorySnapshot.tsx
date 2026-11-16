import { useState } from 'react';
import './inventory.css';
import './InventorySnapshot.css';

const base = '/__mockup/images/inventory/';
const slotFrame = `${base}inventory-snapshot-slot-border.png`;
const items = [
  { name: 'Blackthorn Dagger', image: 'blackthorn-dagger.webp', quantity: 1, detail: 'A silvered blade bearing the Blackthorn name.' },
  { name: 'Keeper’s Tome', image: 'keepers-tome.webp', quantity: 1, detail: 'The Keeper’s records, bound in dark leather.' },
  { name: 'Green Potion', image: 'green-potion.webp', quantity: 3, detail: 'Three doses of alchemical restoration.' },
];
const slots = [...items, null, null, null, null, null];

export function InventorySnapshot() {
  const [selected, setSelected] = useState<number | null>(0);
  const [full, setFull] = useState(false);
  const selectedItem = selected === null ? null : slots[selected];

  return (
    <main className="bt-mock bt-frame isnap-page" style={{ width: '100%', minHeight: 800 }}>
      <section className="bt-case isnap-case">
        <div className="bt-inner isnap-inner">
          <header className="isnap-heading">
            <div>
              <div className="bt-kicker">Blackthorn Manor · Field kit</div>
              <h1 className="bt-heading">Inventory</h1>
            </div>
            <span className="bt-stamp">Possessions</span>
          </header>

          <p className="bt-subtitle">What you carry through the house.</p>
          <div className="bt-rule" />

          <div className="bt-label isnap-section-label">Equipped</div>
          <div className="isnap-equipment">
            {[
              { label: 'Weapon', detail: 'No weapon equipped' },
              { label: 'Armor', detail: 'No armor equipped' },
            ].map((slot) => (
              <div className="isnap-equipment-slot" key={slot.label}>
                <div className="isnap-empty-frame" aria-hidden="true">
                  <img src={slotFrame} alt="" />
                </div>
                <div>
                  <small>{slot.label}</small>
                  <strong>{slot.detail}</strong>
                </div>
              </div>
            ))}
          </div>

          <div className="isnap-grid-heading">
            <div className="bt-label">In the satchel</div>
            <span className="bt-small-cap">8 slots</span>
          </div>

          <div className="isnap-grid" aria-label="Inventory items">
            {slots.map((item, index) => (
              <button
                className={`isnap-slot ${item ? 'has-item' : 'is-empty'} ${selected === index ? 'is-selected' : ''}`}
                key={item?.name ?? `empty-${index}`}
                type="button"
                disabled={!item}
                aria-label={item ? `${item.name}, quantity ${item.quantity}` : 'Empty inventory slot'}
                aria-pressed={item ? selected === index : undefined}
                onMouseEnter={() => item && setSelected(index)}
                onFocus={() => item && setSelected(index)}
                onClick={() => item && setSelected(index)}
              >
                <img className="isnap-slot-frame" src={slotFrame} alt="" aria-hidden="true" />
                {item && (
                  <>
                    <img className="isnap-item-art" src={`${base}${item.image}`} alt="" />
                    <span className="isnap-item-name">{item.name}</span>
                    {item.quantity > 1 && <span className="isnap-quantity">×{item.quantity}</span>}
                  </>
                )}
              </button>
            ))}
          </div>

          <div className="isnap-inspection-row">
            <div className="bt-inspect" aria-live="polite">
              {selectedItem ? (
                <>
                  <strong>{selectedItem.name}</strong>
                  {selectedItem.detail}
                </>
              ) : (
                <>
                  <strong>Inventory</strong>
                  Select an item to examine it.
                </>
              )}
            </div>
            <button className="isnap-full-link" type="button" onClick={() => setFull(!full)} aria-expanded={full}>
              {full ? 'Close Inventory' : 'View Full Inventory'} <span aria-hidden="true">→</span>
            </button>
          </div>
          {full && (
            <div className="bt-inspect isnap-full-preview">
              <strong>Field notes</strong>
              Three carried items are shown. The remaining spaces are unfilled.
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
