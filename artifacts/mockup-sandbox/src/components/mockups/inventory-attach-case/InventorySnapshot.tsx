import { useState } from 'react';
import './inventory.css';

const base = '/__mockup/images/inventory/';
const things = [
  { name: 'Matchbox', image: 'matchbox.webp', detail: 'Seven dry matches remain. A small source of light.', glow: true },
  { name: 'Silver Crucifix', image: 'silver-crucifix.webp', detail: 'A combat weapon effective against the Hanging Lady.' },
  { name: 'Lantern', image: 'lantern.webp', detail: 'A greenish flame burns without oil.' },
  { name: 'Rusty Revolver', image: 'rusty-revolver.webp', detail: 'One chamber is loaded. The others are sealed with rust.' },
  { name: 'Blackthorn Dagger', image: 'blackthorn-dagger.webp', detail: 'The silvered blade remembers every name it has taken.' },
  { name: 'Keeper’s Tome', image: 'keepers-tome.webp', detail: 'A weathered volume bound in dark leather.' },
  { name: 'Chainmail', image: 'chainmail.webp', detail: 'Old interlocking rings of metal.' },
  { name: 'Brass Key', image: 'brass-key.webp', detail: 'Warm to the touch, though it has lain in the dark.' },
];

export function InventorySnapshot() {
  const [selected, setSelected] = useState<number | null>(0);
  const [viewed, setViewed] = useState(false);
  const [full, setFull] = useState(false);
  return <main className="bt-mock bt-frame" style={{width:'100%', minHeight:800}}>
    <section className="bt-case" style={{maxWidth:440, margin:'0 auto'}}>
      <div className="bt-inner" style={{padding:'20px 18px 16px'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'start'}}>
          <div><div className="bt-kicker">Blackthorn Manor · Field kit</div><h1 className="bt-heading">Inventory</h1></div>
          <span className="bt-stamp">Possessions</span>
        </div>
        <p className="bt-subtitle">What you carry through the house.</p>
        <div className="bt-rule"/>
        <div className="bt-label" style={{marginBottom:8}}>Selected equipment</div>
        <div className="bt-equipment">
          <div className="bt-equip"><img src={base+'silver-crucifix.webp'} alt="Silver Crucifix"/><div><small>Weapon · sample selection</small><strong>Silver Crucifix</strong></div></div>
          <div className="bt-equip"><span className="bt-empty-slot" aria-hidden="true">◇</span><div><small>Armor</small><strong>Unequipped</strong></div></div>
        </div>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',margin:'17px 0 8px'}}>
          <div className="bt-label">In the satchel</div><span className="bt-small-cap">2 rows shown</span>
        </div>
        <div className="bt-grid" aria-label="Possessions">
          {things.map((item,index)=><button key={item.name} className={`bt-item ${item.glow&&!viewed?'bt-item-glow':''} ${selected===index?'is-selected':''}`} aria-label={`${item.name}. ${item.detail}`} aria-pressed={selected===index} onMouseEnter={()=>setSelected(index)} onFocus={()=>setSelected(index)} onClick={()=>{setSelected(index);if(item.glow)setViewed(true);}}>
            <img src={base+item.image} alt=""/><span className="bt-item-name">{item.name}</span>
            {item.glow&&!viewed&&<span className="bt-item-count" aria-label="Newly acquired">NEW</span>}
          </button>)}
        </div>
        <div className="bt-note">Four columns · additional possessions scroll in the full inventory.</div>
        {selected!==null&&<div className="bt-inspect" aria-live="polite" style={{marginTop:11}}><strong>{things[selected].name}</strong>{things[selected].detail}</div>}
        <button className="bt-action" style={{marginTop:13}} onClick={()=>setFull(!full)} aria-expanded={full}>
          <span>{full?'Close full inventory preview':'View Full Inventory'}</span><span aria-hidden="true">→</span>
        </button>
        {full&&<div className="bt-inspect" style={{marginTop:8}}><strong>Field notes</strong>Inventory holds possessions, including keys, story items, relics, armor, weapons and consumables. The combat case is a separate quick-action view.</div>}
      </div>
    </section>
  </main>;
}
