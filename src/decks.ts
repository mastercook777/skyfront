import {deck,airDeck,rocketDeck,combinedAirDeck,heavyDeck,heavyMixedDeck,unitCatalog,type Card} from './army';
export const PRESETS={classic:deck,air:airDeck,rocket:rocketDeck,combined:combinedAirDeck,heavy:heavyDeck,heavyMixed:heavyMixedDeck} as const;
export const deckNames={classic:'Classic artillery',air:'Air support',rocket:'Mobile support',combined:'Air defense',heavy:'Heavy support',heavyMixed:'Armor column'} as const;
export type Preset=keyof typeof PRESETS;
export function parseDeck(value:unknown):Card[]|null{
 if(!Array.isArray(value)||value.length!==5||new Set(value).size!==5)return null;
 const cards=value.map(id=>unitCatalog.find(c=>c.id===id));return cards.every((c):c is Card=>!!c)?cards:null;
}
export const ids=(cards:readonly Card[])=>cards.map(c=>c.id);
export function deckWarnings(cards:readonly Card[]){
 const w:string[]=[];if(!cards.some(c=>c.id==='infantry'))w.push('No infantry: cannot capture outposts with regular troops.');
 if(!cards.some(c=>['aa','rocket','heavyTank'].includes(c.id)))w.push('No ground anti-air: rely on your hero.');
 return w;
}
export function rivalDeck(own:readonly Card[],mode:string,random=Math.random):readonly Card[]{
 if(mode==='mirror')return [...own];
 if(Object.prototype.hasOwnProperty.call(PRESETS,mode))return [...PRESETS[mode as Preset]];
 const key=ids(own).slice().sort().join(',');
 const options=Object.values(PRESETS).filter(d=>ids(d).slice().sort().join(',')!==key);
 return [...options[Math.min(options.length-1,Math.max(0,Math.floor(random()*options.length)))]];
}
