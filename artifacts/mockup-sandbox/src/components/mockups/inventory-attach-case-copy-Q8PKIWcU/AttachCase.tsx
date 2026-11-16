import { useState } from 'react';
import './inventory.css';

const base='/__mockup/images/inventory/';
const actions=[
 {name:'Rusty Revolver',image:'rusty-revolver.webp',note:'Combat weapon. One chamber is loaded.'},
 {name:'Blackthorn Dagger',image:'blackthorn-dagger.webp',note:'Combat weapon. Target-specific effects are not implied.'},
 {name:'Silver Crucifix',image:'silver-crucifix.webp',note:'Effective against the Hanging Lady.'},
 {name:'Lantern',image:'lantern.webp',note:'Effective against Shadow Hound and Bat Swarm.'},
 {name:'Matchbox',image:'matchbox.webp',note:'Combat-use exception: available against Bat Swarm.'},
];
export function AttachCase(){
 const [selected,setSelected]=useState<number|null>(4);
 const [used,setUsed]=useState<string|null>(null);
 return <main className="bt-mock bt-frame" style={{width:'100%',minHeight:720,padding:16}}>
  <div style={{maxWidth:868,margin:'0 auto'}}>
   <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:10}}>
    <div><div className="bt-kicker">Blackthorn Manor · Encounter</div><h1 className="bt-heading" style={{fontSize:24}}>The house has stirred.</h1></div>
    <span className="bt-stamp">Battle scene</span>
   </div>
   <div className="bt-scene">
    <div className="bt-scene-head"><div className="bt-monster"><span>Encounter</span><strong>Bat Swarm</strong></div><div className="bt-status">STAMINA&nbsp; 08 / 10</div></div>
    <div className="bt-scene-bottom"><div className="bt-status">A storm of wings, each one whispering a different name.</div><div className="bt-stamp">Round 02</div></div>
   </div>
   <section className="bt-case bt-tray" style={{marginTop:10}}>
    <div className="bt-inner">
     <div className="bt-tray-head"><div><div className="bt-kicker">Quick actions</div><h2 className="bt-heading" style={{fontSize:21}}>Attaché Case</h2></div><div className="bt-small-cap">Choose an action</div></div>
     <div className="bt-tray-grid">
      <div className="bt-grid" aria-label="Combat-usable items, newest acquired first">
       {actions.map((item,i)=><button key={item.name} className={`bt-item ${selected===i?'is-selected':''}`} aria-label={`${item.name}: ${item.note}`} aria-pressed={selected===i} onMouseEnter={()=>setSelected(i)} onFocus={()=>setSelected(i)} onClick={()=>{setSelected(i);setUsed(item.name);}}>
         <img src={base+item.image} alt=""/><span className="bt-item-name">{item.name}</span>
       </button>)}
      </div>
     </div>
     <div className="bt-note">Newest acquired first · scroll for more combat actions. Passive relics, armor and ordinary keys stay in Inventory.</div>
     {selected!==null&&<div className="bt-inspect" style={{marginTop:10}} aria-live="polite"><strong>{actions[selected].name}</strong>{actions[selected].note}</div>}
     <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,marginTop:11}}>
      <span className="bt-small-cap">{used?`${used} selected · illustrative action`:'No action taken'}</span>
      <button className="bt-action" style={{width:'auto',minWidth:150}} onClick={()=>selected!==null&&setUsed(actions[selected].name)}><span>Use selected</span><span>↗</span></button>
     </div>
    </div>
   </section>
  </div>
 </main>
}
