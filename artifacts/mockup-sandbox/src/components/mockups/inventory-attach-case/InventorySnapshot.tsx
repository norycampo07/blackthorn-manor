import { useState } from 'react';
import './inventory.css';
import './InventorySnapshot.css';

type ItemKind = 'weapon' | 'armor' | 'consumable' | 'relic';

interface InventoryItem {
  id: string;
  name: string;
  image: string;
  quantity: number;
  detail: string;
  kind: ItemKind;
}

const base = '/__mockup/images/inventory/';
const weaponFrame = `${base}inventory-snapshot-weapon-slot-border.png`;
const armorFrame = `${base}inventory-snapshot-armor-slot-border.png`;
const equipmentBanner = `${base}inventory-snapshot-equipment-slot-backdrop.png`;
const itemFrame = `${base}inventory-snapshot-slot-backdrop-border.png`;
const initialInventory: InventoryItem[] = [
  { id: 'blackthorn-dagger', name: 'Blackthorn Dagger', image: 'inventory-snapshot-blackthorn-dagger-icon.png', quantity: 1, detail: 'A silvered blade bearing the Blackthorn name.', kind: 'weapon' },
  { id: 'keepers-tome', name: 'Keeper’s Tome', image: 'inventory-snapshot-keepers-tome-icon.png', quantity: 1, detail: 'The Keeper’s records, bound in dark leather.', kind: 'relic' },
  { id: 'green-potion', name: 'Green Potion', image: 'green-potion.webp', quantity: 3, detail: 'Three doses of alchemical restoration.', kind: 'consumable' },
];

export function InventorySnapshot() {
  const [inventory, setInventory] = useState(initialInventory);
  const [equippedWeapon, setEquippedWeapon] = useState<InventoryItem | null>(null);
  const [equippedArmor, setEquippedArmor] = useState<InventoryItem | null>(null);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(initialInventory[0]);
  const [full, setFull] = useState(false);

  const inventorySlots = [...inventory, ...Array.from({ length: Math.max(0, 6 - inventory.length) }, () => null)];

  const equipItem = (item: InventoryItem) => {
    if (item.kind === 'weapon') {
      setInventory((current) => [
        ...current.filter((currentItem) => currentItem.id !== item.id),
        ...(equippedWeapon ? [equippedWeapon] : []),
      ]);
      setEquippedWeapon(item);
      setSelectedItem(item);
    } else if (item.kind === 'armor') {
      setInventory((current) => [
        ...current.filter((currentItem) => currentItem.id !== item.id),
        ...(equippedArmor ? [equippedArmor] : []),
      ]);
      setEquippedArmor(item);
      setSelectedItem(item);
    }
  };

  const unequipWeapon = () => {
    if (!equippedWeapon) return;
    setInventory((current) => [...current, equippedWeapon]);
    setSelectedItem(equippedWeapon);
    setEquippedWeapon(null);
  };

  const unequipArmor = () => {
    if (!equippedArmor) return;
    setInventory((current) => [...current, equippedArmor]);
    setSelectedItem(equippedArmor);
    setEquippedArmor(null);
  };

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

          <div className="isnap-column-heads" aria-hidden="true">
            <span>Prepared Equipment</span>
            <span>Stored Possessions</span>
          </div>

          <div className="isnap-whole-block" aria-label="Prepared equipment and stored possessions">
            <div className="isnap-equipment-area" aria-label="Prepared equipment">
              <img className="isnap-equipment-banner" src={equipmentBanner} alt="" aria-hidden="true" />
              <div className="isnap-gear-layer">
                <button
                  className={`isnap-gear-slot isnap-weapon-slot ${equippedWeapon ? 'is-equipped' : ''}`}
                  type="button"
                  aria-label={equippedWeapon ? `Weapon slot, equipped ${equippedWeapon.name}; double-click to unequip` : 'Empty weapon slot'}
                  onDoubleClick={unequipWeapon}
                >
                  <img className="isnap-gear-frame" src={weaponFrame} alt="" aria-hidden="true" />
                  {equippedWeapon && <img className="isnap-gear-item" src={`${base}${equippedWeapon.image}`} alt="" />}
                </button>
                <button
                  className={`isnap-gear-slot isnap-armor-slot ${equippedArmor ? 'is-equipped' : ''}`}
                  type="button"
                  aria-label={equippedArmor ? `Armor slot, equipped ${equippedArmor.name}; double-click to unequip` : 'Empty armor slot'}
                  onDoubleClick={unequipArmor}
                >
                  <img className="isnap-gear-frame" src={armorFrame} alt="" aria-hidden="true" />
                  {equippedArmor && <img className="isnap-gear-item" src={`${base}${equippedArmor.image}`} alt="" />}
                </button>
              </div>
            </div>

            <div className="isnap-board" aria-label="Stored possessions">
              {inventorySlots.map((item, index) => (
                <button
                  className={`isnap-slot ${item ? 'has-item' : 'is-empty'} ${selectedItem?.id === item?.id ? 'is-selected' : ''}`}
                  key={item?.id ?? `empty-${index}`}
                  type="button"
                  disabled={!item}
                  aria-label={item ? `${item.name}, quantity ${item.quantity}; double-click to equip if applicable` : 'Empty inventory slot'}
                  aria-pressed={item ? selectedItem?.id === item.id : undefined}
                  title={item?.name}
                  onMouseEnter={() => item && setSelectedItem(item)}
                  onFocus={() => item && setSelectedItem(item)}
                  onClick={() => item && setSelectedItem(item)}
                  onDoubleClick={() => item && equipItem(item)}
                >
                  <img className="isnap-slot-frame" src={itemFrame} alt="" aria-hidden="true" />
                  {item && (
                    <img className="isnap-item-art" src={`${base}${item.image}`} alt="" />
                  )}
                  {item && item.quantity > 1 && <span className="isnap-quantity">×{item.quantity}</span>}
                </button>
              ))}
            </div>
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
              Double-click a weapon or armor item to equip it. Double-click the equipment slot to return it to the grid.
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
