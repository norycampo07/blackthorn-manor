import { useState } from 'react';
import './inventory.css';
import './InventoryGridBackdrop.css';

const base = '/__mockup/images/inventory/';

const items = [
  { name: 'Matchbox', image: 'matchbox.webp', quantity: 7, description: 'A few dry matches remain.' },
  { name: 'Silver Crucifix', image: 'silver-crucifix.webp', quantity: 1, description: 'A weapon carried against the dark.' },
  { name: 'Lantern', image: 'lantern.webp', quantity: 1, description: 'Its green flame gives no warmth.' },
  { name: 'Rusty Revolver', image: 'rusty-revolver.webp', quantity: 1, description: 'One chamber still holds a round.' },
  { name: 'Blackthorn Dagger', image: 'blackthorn-dagger.webp', quantity: 1, description: 'A blade bearing the family name.' },
  { name: 'Keeper’s Tome', image: 'keepers-tome.webp', quantity: 1, description: 'A sealed volume of the Keeper’s records.' },
  { name: 'Chainmail', image: 'chainmail.webp', quantity: 1, description: 'Old rings, still strong enough to protect.' },
  { name: 'Brass Key', image: 'brass-key.webp', quantity: 2, description: 'A key cut for one of the Manor’s old locks.' },
];

export function InventoryGridBackdrop() {
  const [selected, setSelected] = useState(0);
  const [newItemSeen, setNewItemSeen] = useState(false);

  return (
    <main className="bt-mock igs-page">
      <section className="igs-snapshot" aria-label="Inventory snapshot">
        <header className="igs-heading">
          <div>
            <div className="bt-kicker">Blackthorn Manor · Field kit</div>
            <h1 className="bt-heading">Inventory</h1>
          </div>
          <span className="igs-count">08 CARRIED</span>
        </header>

        <div className="igs-equipment" aria-label="Equipped items">
          <div className="igs-equipment-slot">
            <span className="igs-slot-label">EQUIPPED WEAPON</span>
            <img src={`${base}silver-crucifix.webp`} alt="" />
            <span className="igs-equipment-name">Silver Crucifix</span>
          </div>
          <div className="igs-equipment-slot">
            <span className="igs-slot-label">EQUIPPED ARMOR</span>
            <img src={`${base}chainmail.webp`} alt="" />
            <span className="igs-equipment-name">Chainmail</span>
          </div>
        </div>

        <div className="igs-grid-frame">
          <img
            className="igs-frame-art"
            src={`${base}item-slot-border.png`}
            alt=""
            aria-hidden="true"
          />
          <div className="igs-grid" aria-label="Carried items">
            {items.map((item, index) => (
              <button
                className={`igs-item ${selected === index ? 'is-selected' : ''}`}
                key={item.name}
                type="button"
                aria-label={`${item.name}, quantity ${item.quantity}. ${item.description}`}
                aria-pressed={selected === index}
                onMouseEnter={() => setSelected(index)}
                onFocus={() => setSelected(index)}
                onClick={() => {
                  setSelected(index);
                  if (index === 0) setNewItemSeen(true);
                }}
              >
                <img className="igs-item-art" src={`${base}${item.image}`} alt="" />
                <span className="igs-item-name">{item.name}</span>
                {item.quantity > 1 && <span className="igs-quantity">×{item.quantity}</span>}
                {index === 0 && !newItemSeen && <span className="igs-new">NEW</span>}
              </button>
            ))}
          </div>
        </div>

        <div className="igs-footer">
          <div className="igs-inspection" aria-live="polite">
            <span>{items[selected].name}</span>
            <p>{items[selected].description}</p>
          </div>
          <button className="igs-full-link" type="button" onClick={() => setNewItemSeen(true)}>
            View Full Inventory <span aria-hidden="true">→</span>
          </button>
        </div>
      </section>
    </main>
  );
}
