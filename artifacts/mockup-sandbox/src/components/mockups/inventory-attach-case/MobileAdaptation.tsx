import { useState } from 'react';
import './inventory.css';

const base = '/__mockup/images/inventory/';

const possessions = [
  { id: 'matchbox', name: 'Matchbox', image: 'matchbox.webp', info: 'Seven dry matches remain. Combat action against Bat Swarm.' },
  { id: 'silver-crucifix', name: 'Silver Crucifix', image: 'silver-crucifix.webp', info: 'A weapon effective against the Hanging Lady.' },
  { id: 'lantern', name: 'Lantern', image: 'lantern.webp', info: 'A weapon against Shadow Hound and Bat Swarm.' },
  { id: 'rusty-revolver', name: 'Rusty Revolver', image: 'rusty-revolver.webp', info: 'One chamber is loaded. The others are sealed with rust.' },
  { id: 'blackthorn-dagger', name: 'Blackthorn Dagger', image: 'blackthorn-dagger.webp', info: 'The silvered blade remembers every name it has taken.' },
  { id: 'keepers-tome', name: 'Keeper’s Tome', image: 'keepers-tome.webp', info: 'A weathered volume bound in dark leather.' },
  { id: 'chainmail', name: 'Chainmail', image: 'chainmail.webp', info: 'Old interlocking rings of metal, still strong enough to turn a blow.' },
  { id: 'brass-key', name: 'Brass Key', image: 'brass-key.webp', info: 'Warm to the touch, though it has lain in the dark.' },
];

const combatItems = [
  { id: 'matchbox', name: 'Matchbox', image: 'matchbox.webp', kind: 'use', info: 'Combat action against Bat Swarm.' },
  { id: 'silver-crucifix', name: 'Silver Crucifix', image: 'silver-crucifix.webp', kind: 'weapon', info: 'Its weakness effect applies to the Hanging Lady.' },
  { id: 'lantern', name: 'Lantern', image: 'lantern.webp', kind: 'weapon', info: 'Effective against Shadow Hound and Bat Swarm.' },
  { id: 'rusty-revolver', name: 'Rusty Revolver', image: 'rusty-revolver.webp', kind: 'weapon', info: 'A combat weapon.' },
  { id: 'blackthorn-dagger', name: 'Blackthorn Dagger', image: 'blackthorn-dagger.webp', kind: 'weapon', info: 'A combat weapon.' },
  { id: 'green-potion', name: 'Green Potion', image: 'green-potion.webp', kind: 'use', info: 'Consumable.' },
  { id: 'clear-potion', name: 'Clear Potion', image: 'clear-potion.webp', kind: 'use', info: 'Consumable.' },
];

export function MobileAdaptation() {
  const [view, setView] = useState<'inventory' | 'combat'>('combat');
  const [caseOpen, setCaseOpen] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedInventory, setSelectedInventory] = useState('matchbox');
  const [selectedCombat, setSelectedCombat] = useState('matchbox');
  const [equippedWeapon, setEquippedWeapon] = useState<string | null>('silver-crucifix');
  const [message, setMessage] = useState('ITEM selected · combat case open in the action panel.');

  const selected = combatItems.find(item => item.id === selectedCombat) ?? combatItems[0];
  const itemAction = selected.kind === 'weapon'
    ? equippedWeapon === selected.id ? 'EQUIPPED' : 'EQUIP'
    : 'USE';

  function useOrEquipSelected(closeAfter = true, item = selected) {
    if (item.kind === 'weapon') {
      if (equippedWeapon === item.id) {
        setEquippedWeapon(null);
        setMessage(`${item.name} unequipped.`);
      } else {
        setEquippedWeapon(item.id);
        setMessage(`${item.name} equipped.`);
      }
    } else {
      setMessage(`${item.name} used · battle resumes.`);
    }
    if (closeAfter) setCaseOpen(false);
  }

  return (
    <main className="bt-mock bt-frame" style={{ width: '100%', minHeight: 844, padding: 12 }}>
      <div className="bt-case" style={{ maxWidth: 366, margin: '0 auto' }}>
        <div className="bt-inner" style={{ padding: 15 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div className="bt-kicker">Blackthorn Manor</div>
              <h1 className="bt-heading" style={{ fontSize: 22 }}>Field kit</h1>
            </div>
            <span className="bt-stamp">Mobile</span>
          </div>

          <div className="bt-tabs" role="tablist" aria-label="Field kit view" style={{ marginTop: 13 }}>
            <button className="bt-tab" role="tab" aria-selected={view === 'inventory'} aria-pressed={view === 'inventory'} onClick={() => setView('inventory')}>Inventory</button>
            <button className="bt-tab" role="tab" aria-selected={view === 'combat'} aria-pressed={view === 'combat'} onClick={() => { setView('combat'); setCaseOpen(true); }}>Combat case</button>
          </div>

          {view === 'inventory' ? (
            <>
              <div style={{ marginTop: 13 }}>
                <div className="bt-label" style={{ marginBottom: 7 }}>Selected equipment · sample state</div>
                <div className="bt-equipment">
                  <div className="bt-equip">
                    <img src={`${base}silver-crucifix.webp`} alt="" />
                    <div><small>Weapon</small><strong>Silver Crucifix</strong></div>
                  </div>
                  <div className="bt-equip">
                    <span className="bt-empty-slot" aria-hidden="true">◇</span>
                    <div><small>Armor</small><strong>Unequipped</strong></div>
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '14px 0 8px' }}>
                <span className="bt-label">Possessions</span>
                <span className="bt-small-cap">Tap to inspect</span>
              </div>
              <div className="bt-grid" style={{ gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 8, maxHeight: 204, overflowY: 'auto' }} aria-label="Inventory possessions">
                {possessions.map(item => (
                  <button key={item.id} className={`bt-item ${selectedInventory === item.id ? 'is-selected' : ''}`} aria-pressed={selectedInventory === item.id} onClick={() => setSelectedInventory(item.id)}>
                    <img src={`${base}${item.image}`} alt="" />
                    <span className="bt-item-name">{item.name}</span>
                  </button>
                ))}
              </div>
              <div className="bt-inspect" aria-live="polite" style={{ marginTop: 10, minHeight: 56 }}>
                <strong>{possessions.find(item => item.id === selectedInventory)?.name}</strong>
                {possessions.find(item => item.id === selectedInventory)?.info}
              </div>
              <button className="bt-action" style={{ marginTop: 10 }} onClick={() => setDrawerOpen(true)}>
                <span>View Full Inventory</span><span aria-hidden="true">→</span>
              </button>
            </>
          ) : (
            <>
              <div className="bt-scene" style={{ minHeight: 128, marginTop: 12, padding: 10, backgroundImage: "linear-gradient(180deg,rgba(13,12,10,.1),rgba(13,12,10,.8)),url('/__mockup/images/inventory/encounter-bat-swarm.webp')" }}>
                <div className="bt-scene-head">
                  <div className="bt-monster"><span>Encounter</span><strong style={{ fontSize: 16 }}>Bat Swarm</strong></div>
                  <div className="bt-status">BATTLE</div>
                </div>
                <div className="bt-small-cap">The monster remains visible.</div>
              </div>
              <div className="bt-tabs" aria-label="Battle actions" style={{ marginTop: 9 }}>
                <button className="bt-tab" onClick={() => { setCaseOpen(false); setMessage('Attack selected · battle continues.'); }}>Attack</button>
                <button className="bt-tab" aria-pressed={caseOpen} onClick={() => { setCaseOpen(!caseOpen); setMessage(caseOpen ? 'Choose an action.' : 'ITEM selected · combat case open in the action panel.'); }}>Item</button>
                <button className="bt-tab" onClick={() => { setCaseOpen(false); setMessage('Flee selected · battle continues.'); }}>Flee</button>
              </div>
              {caseOpen ? (
                <section className="bt-case" style={{ marginTop: 10 }}>
                  <div className="bt-inner" style={{ padding: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <div><div className="bt-kicker">Side / action panel</div><h2 className="bt-heading" style={{ fontSize: 19 }}>Attaché Case</h2></div>
                      <button className="bt-stamp" onClick={() => { setCaseOpen(false); setMessage('Choose an action.'); }}>Close</button>
                    </div>
                    <div className="bt-note">Double-tap an item to act and close the case.</div>
                    <div className="bt-grid" style={{ gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 7, maxHeight: 166, overflowY: 'auto', marginTop: 8 }} aria-label="Combat items">
                      {combatItems.map(item => {
                        const isEquipped = item.kind === 'weapon' && equippedWeapon === item.id;
                        return (
                          <button key={item.id} className={`bt-item ${selectedCombat === item.id ? 'is-selected' : ''}`} aria-pressed={selectedCombat === item.id} onClick={() => setSelectedCombat(item.id)} onDoubleClick={() => { setSelectedCombat(item.id); useOrEquipSelected(true, item); }}>
                            <img src={`${base}${item.image}`} alt="" />
                            <span className="bt-item-name">{item.name}</span>
                            {isEquipped && <span className="bt-item-count">EQUIPPED</span>}
                          </button>
                        );
                      })}
                    </div>
                    <div className="bt-inspect" aria-live="polite" style={{ marginTop: 8, minHeight: 52 }}>
                      <strong>{selected.name}</strong>{selected.info}
                    </div>
                    <button className="bt-action" style={{ marginTop: 8 }} onClick={() => useOrEquipSelected(true)}>
                      <span>{itemAction}</span><span aria-hidden="true">→</span>
                    </button>
                  </div>
                </section>
              ) : (
                <div className="bt-inspect" style={{ marginTop: 10 }} aria-live="polite">
                  <strong>Battle continues</strong>{message}
                </div>
              )}
            </>
          )}
        </div>
      </div>
      {drawerOpen && (
        <div role="presentation" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.76)', display: 'flex', alignItems: 'end', justifyContent: 'center', padding: 10, zIndex: 20 }} onClick={() => setDrawerOpen(false)}>
          <section role="dialog" aria-modal="true" aria-label="Item Drawer" className="bt-case" style={{ width: '100%', maxWidth: 366, maxHeight: '82vh', overflow: 'auto' }} onClick={event => event.stopPropagation()}>
            <div className="bt-inner" style={{ padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div><div className="bt-kicker">Possessions</div><h2 className="bt-heading" style={{ fontSize: 22 }}>Item Drawer</h2></div>
                <button className="bt-stamp" onClick={() => setDrawerOpen(false)}>Close</button>
              </div>
              <div className="bt-grid" style={{ gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 8, marginTop: 14 }}>
                {possessions.map(item => (
                  <button key={item.id} className={`bt-item ${selectedInventory === item.id ? 'is-selected' : ''}`} onClick={() => setSelectedInventory(item.id)} onDoubleClick={() => setDrawerOpen(false)}>
                    <img src={`${base}${item.image}`} alt="" /><span className="bt-item-name">{item.name}</span>
                  </button>
                ))}
              </div>
              <div className="bt-inspect" style={{ marginTop: 12 }}>
                <strong>{possessions.find(item => item.id === selectedInventory)?.name}</strong>
                {possessions.find(item => item.id === selectedInventory)?.info}
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
