import { useState } from 'react';
import './inventory.css';

const base='/__mockup/images/inventory/';
const examples=[
 {name:'Alchemy Potion', image:'green-potion.webp', type:'CONSUMABLE · BRIEF EXAMPLE', effect:'+1 Stamina', detail:'Drink to restore 1 Stamina.'},
 {name:'Silver Crucifix', image:'silver-crucifix.webp', type:'WEAPON', effect:'Combat weapon', detail:'Effective against the Hanging Lady.'},
 {name:'Matchbox', image:'matchbox.webp', type:'KEY ITEM · COMBAT EXCEPTION', effect:'Use', detail:'Seven dry matches remain. Combat action available against Bat Swarm.'},
];
export function ItemInspection(){
 const [active,setActive]=useState(0);
 return <main className="bt-mock bt-frame" style={{width:'100%',minHeight:540,display:'flex',alignItems:'center',justifyContent:'center'}}>
  <section className="bt-case" style={{width:'100%',maxWidth:440}}>
   <div className="bt-inner" style={{padding:'20px 18px'}}>
    <div className="bt-kicker">Field kit · item study</div><h1 className="bt-heading">Inspection</h1>
    <p className="bt-subtitle">Hover, focus, or tap an item. Details remain available without hover.</p>
    <div className="bt-rule"/>
    <div className="bt-grid" style={{gridTemplateColumns:'repeat(3,minmax(0,1fr))'}}>
     {examples.map((item,index)=><button key={item.name} className={`bt-item ${active===index?'is-selected':''}`} aria-label={`${item.name}. ${item.effect}. ${item.detail}`} aria-pressed={active===index} onMouseEnter={()=>setActive(index)} onFocus={()=>setActive(index)} onClick={()=>setActive(index)}>
      <img src={base+item.image} alt=""/><span className="bt-item-name">{item.name}</span>
     </button>)}
    </div>
    <div className="bt-inspect" style={{marginTop:14,minHeight:86}} aria-live="polite">
     <span className="bt-small-cap">{examples[active].type}</span>
     <strong style={{marginTop:4}}>{examples[active].name}</strong>{examples[active].detail}
    </div>
    <div className="bt-note" style={{lineHeight:1.6}}>Keyboard: Tab to an item to inspect; Enter selects. Touch: tap to pin details. Silver Crucifix’s weakness is target-specific.</div>
   </div>
  </section>
 </main>
}
