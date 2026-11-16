import { useState } from 'react';
import './inventory.css';

const base = '/__mockup/images/inventory/';

const combatItems = [
  { id: 'matchbox', name: 'Matchbox', image: 'matchbox.webp', kind: 'use', note: 'Combat action against Bat Swarm.' },
  { id: 'silver-crucifix', name: 'Silver Crucifix', image: 'silver-crucifix.webp', kind: 'weapon', note: 'Effective against the Hanging Lady.' },
  { id: 'lantern', name: 'Lantern', image: 'lantern.webp', kind: 'weapon', note: 'Effective against Shadow Hound and Bat Swarm.' },
  { id: 'rusty-revolver', name: 'Rusty Revolver', image: 'rusty-revolver.webp', kind: 'weapon', note: 'A combat weapon.' },
  { id: 'blackthorn-dagger', name: 'Blackthorn Dagger', image: 'blackthorn-dagger.webp', kind: 'weapon', note: 'A combat weapon.' },
  { id: 'green-potion', name: 'Green Potion', image: 'green-potion.webp', kind: 'use', note: 'Consumable.' },
  { id: 'clear-potion', name: 'Clear Potion', image: 'clear-potion.webp', kind: 'use', note: 'Consumable.' },
  { id: 'purple-potion', name: 'Purple Potion', image: 'purple-potion.webp', kind: 'use', note: 'Consumable.' },
];

export function AttachCasePanel() {
  const [caseOpen, setCaseOpen] = useState(true);
  const [selectedId, setSelectedId] = useState('matchbox');
  const [equippedWeapon, setEquippedWeapon] = useState<string | null>('silver-crucifix');
  const [message, setMessage] = useState('ITEM selected · the Attaché Case is open in the side panel.');

  const selected = combatItems.find(item => item.id === selectedId) ?? combatItems[0];
  const actionLabel = selected.kind === 'weapon'
    ? equippedWeapon === selected.id ? 'EQUIPPED' : 'EQUIP'
    : 'USE';

  function action(closeAfter: boolean, item = selected) {
    if (item.kind === 'weapon') {
      if (equippedWeapon === item.id) {
        setEquippedWeapon(null);
        setMessage(`${item.name} unequipped.`);
      } else {
        setEquippedWeapon(item.id);
        setMessage(`${item.name} equipped.`);
      }
    } else {
      setMessage(`${item.name} used · the case closes and battle resumes.`);
    }
    if (closeAfter) setCaseOpen(false);
  }

  return (
    <main className="bt-mock bt-frame" style={{ width: '100%', minHeight: 760, padding: 20 }}>
      <div style={{ maxWidth: 1240, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <div className="bt-kicker">Blackthorn Manor · Battle Scene</div>
            <h1 className="bt-heading">Winding Passages</h1>
          </div>
          <span className="bt-stamp">Combat view</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.3fr) minmax(410px,.9fr)', gap: 16, alignItems: 'stretch' }}>
          <section>
            <div className="bt-scene" style={{ minHeight: 482, backgroundImage: "linear-gradient(180deg,rgba(8,8,8,.1),rgba(8,8,8,.8)),url('/__mockup/images/inventory/encounter-bat-swarm.webp')", backgroundPosition: 'center 38%' }}>
              <div className="bt-scene-head">
                <div className="bt-monster"><span>Encounter</span><strong>Bat Swarm</strong></div>
                <div className="bt-status">THE ROOM REMAINS IN VIEW</div>
              </div>
              <div className="bt-scene-bottom">
                <div className="bt-status">A storm of wings darkens the passage.</div>
                <div className="bt-stamp">Battle in progress</div>
              </div>
            </div>
            <div className="bt-tabs" aria-label="Battle actions" style={{ marginTop: 12 }}>
              <button className="bt-tab" onClick={() => { setCaseOpen(false); setMessage('Attack selected · battle continues.'); }}>Attack</button>
              <button className="bt-tab" aria-pressed={caseOpen} onClick={() => { setCaseOpen(!caseOpen); setMessage(caseOpen ? 'Choose a battle action.' : 'ITEM selected · the Attaché Case is open in the side panel.'); }}>Item</button>
              <button className="bt-tab" onClick={() => { setCaseOpen(false); setMessage('Flee selected · battle continues.'); }}>Flee</button>
              <span className="bt-small-cap" style={{ marginLeft: 'auto', alignSelf: 'center' }}>{message}</span>
            </div>
          </section>

          <aside className="bt-case" aria-label="Battle action panel" style={{ minHeight: 548 }}>
            {caseOpen ? (
              <div className="bt-inner" style={{ padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                  <div>
                    <div className="bt-kicker">Battle · Item</div>
                    <h2 className="bt-heading" style={{ fontSize: 23 }}>Attaché Case</h2>
                  </div>
                  <button className="bt-stamp" onClick={() => setCaseOpen(false)}>Close</button>
                </div>
                <p className="bt-subtitle">Combat-item selection. The monster artwork stays in its own lane.</p>
                <div className="bt-rule" />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span className="bt-label">Available actions</span>
                  <span className="bt-small-cap">Newest first</span>
                </div>
                <div className="bt-tray-grid" style={{ maxHeight: 260 }} aria-label="Combat items, newest acquired first">
                  <div className="bt-grid">
                    {combatItems.map(item => {
                      const equipped = item.kind === 'weapon' && equippedWeapon === item.id;
                      return (
                        <button key={item.id} className={`bt-item ${selectedId === item.id ? 'is-selected' : ''}`} aria-label={`${item.name}. ${item.note}${equipped ? ' Equipped.' : ''}`} aria-pressed={selectedId === item.id} onClick={() => setSelectedId(item.id)} onDoubleClick={() => { setSelectedId(item.id); action(true, item); }}>
                          <img src={`${base}${item.image}`} alt="" />
                          <span className="bt-item-name">{item.name}</span>
                          {equipped && <span className="bt-item-count">EQUIPPED</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="bt-inspect" aria-live="polite" style={{ marginTop: 10, minHeight: 66 }}>
                  <strong>{selected.name}</strong>{selected.note}
                  {selected.kind === 'weapon' && <span style={{ display: 'block', marginTop: 3 }}>Weapon weakness is specific to its intended monster.</span>}
                </div>
                <button className="bt-action" style={{ marginTop: 12 }} onClick={() => action(selected.kind === 'use')}>
                  <span>{actionLabel}</span><span aria-hidden="true">→</span>
                </button>
                <div className="bt-note">Double-click a card to apply its action and close the case. Or select a card, then use the action button.</div>
                <div className="bt-rule" />
                <div className="bt-small-cap">Not shown here: passive relics, armor, and ordinary key items.</div>
              </div>
            ) : (
              <div className="bt-inner" style={{ padding: 18 }}>
                <div className="bt-kicker">Battle · Action panel</div>
                <h2 className="bt-heading" style={{ fontSize: 23 }}>Choose an action</h2>
                <p className="bt-subtitle" style={{ marginTop: 10 }}>{message}</p>
                <div className="bt-rule" />
                <div className="bt-note">The Battle Scene remains visible. Select ITEM to reopen the Attaché Case in this panel.</div>
                <button className="bt-action" style={{ marginTop: 16 }} onClick={() => { setCaseOpen(true); setMessage('ITEM selected · the Attaché Case is open in the side panel.'); }}>
                  <span>Open Attaché Case</span><span aria-hidden="true">→</span>
                </button>
              </div>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}
