import { useState } from 'react';
import './inventory.css';

const base='/__mockup/images/inventory/';
const inventory=[
 {name:'Matchbox',image:'matchbox.webp',info:'Key item · also usable against Bat Swarm.'},
 {name:'Silver Crucifix',image:'silver-crucifix.webp',info:'Weapon · effective against Hanging Lady.'},
 {name:'Lantern',image:'lantern.webp',info:'Effective against Shadow Hound and Bat Swarm.'},
 {name:'Rusty Revolver',image:'rusty-revolver.webp',info:'One chamber is loaded.'},
 {name:'Blackthorn Dagger',image:'blackthorn-dagger.webp',info:'Silvered blade.'},
 {name:'Keeper’s Tome',image:'keepers-tome.webp',info:'Story possession.'},
 {name:'Chainmail',image:'chainmail.webp',info:'Armor possession.'},
 {name:'Brass Key',image:'brass-key.webp',info:'A small brass key.'},
];
const combat=inventory.slice(0,5);
export function MobileAdaptation(){
 const [view,setView]=useState<'inventory'|'combat'>('inventory');
 const [chosen,setChosen]=useState(0);
 const items=view==='inventory'?inventory:combat;
 return <main className="bt-mock bt-frame" style={{width:'100%',minHeight:844,padding:12}}>
  <div className="bt-case" style={{maxWidth:366,margin:'0 auto'}}>
   <div className="bt-inner" style={{padding:15}}>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
     <div><div className="bt-kicker">Blackthorn Manor</div><h1 className="bt-heading" style={{fontSize:22}}>Field kit</h1></div>
     <span className="bt-stamp">Mobile</span>
    </div>
    <div className="bt-tabs" role="tablist" aria-label="Field kit view" style={{marginTop:13}}>
     <button className="bt-tab" role="tab" aria-selected={view==='inventory'} aria-pressed={view==='inventory'} onClick={()=>{setView('inventory');setChosen(0)}}>Inventory</button>
     <button className="bt-tab" role="tab" aria-selected={view==='combat'} aria-pressed={view==='combat'} onClick={()=>{setView('combat');setChosen(0)}}>Combat case</button>
    </div>
    {view==='combat'&&<div className="bt-scene" style={{minHeight:116,marginTop:12,padding:10,backgroundImage:"linear-gradient(180deg,rgba(13,12,10,.1),rgba(13,12,10,.78)),url('/__mockup/images/inventory/encounter-bat-swarm.webp')"}}>
      <div className="bt-scene-head"><div className="bt-monster"><span>Encounter</span><strong style={{fontSize:16}}>Bat Swarm</strong></div><div className="bt-status">08 / 10</div></div>
      <div className="bt-small-cap">Battle remains in view</div>
     </div>}
    {view==='inventory'&&<div style={{marginTop:13}}>
      <div className="bt-label" style={{marginBottom:7}}>Selected equipment · sample state</div>
      <div className="bt-equipment">
       <div className="bt-equip"><img src={base+'silver-crucifix.webp'} alt=""/><div><small>Weapon</small><strong>Silver Crucifix</strong></div></div>
       <div className="bt-equip"><span className="bt-empty-slot">◇</span><div><small>Armor</small><strong>Unequipped</strong></div></div>
      </div>
    </div>}
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',margin:'14px 0 8px'}}>
      <span className="bt-label">{view==='inventory'?'Possessions':'Available now'}</span><span className="bt-small-cap">Tap to inspect</span>
    </div>
    <div className="bt-grid" style={{gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:8,maxHeight:204,overflowY:'auto'}} aria-label={view==='inventory'?'Inventory possessions':'Combat actions'}>
     {items.map((item,index)=><button key={item.name} className={`bt-item ${chosen===index?'is-selected':''}`} aria-label={`${item.name}. ${item.info}`} aria-pressed={chosen===index} onClick={()=>setChosen(index)}>
      <img src={base+item.image} alt=""/><span className="bt-item-name">{item.name}</span>
     </button>)}
    </div>
    <div className="bt-inspect" aria-live="polite" style={{marginTop:10,minHeight:62}}><strong>{items[chosen].name}</strong>{items[chosen].info}</div>
    {view==='inventory'?<><div className="bt-note">Grid scrolls for further possessions.</div><button className="bt-action" style={{marginTop:10}} onClick={()=>setView('inventory')}><span>View full inventory</span><span>→</span></button></>:<><div className="bt-note">Newest acquired first · passive relics, armor and ordinary keys are excluded.</div><button className="bt-action" style={{marginTop:10}} onClick={()=>setChosen(chosen)}><span>Use selected</span><span>↗</span></button></>}
   </div>
  </div>
 </main>
}
