import {releasedBattleFrame} from './frame-release';
import type {HeroFrame} from './hero';
import {canCapture} from './capture';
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
 const w:string[]=[];if(!cards.some(c=>canCapture(c.id)))w.push('No capture infantry: regular troops cannot capture outposts.');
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


// Shared pre-battle contract for the Command Hub and live game. Every
// committed lineup is valid; reserve swaps preserve the ordered five slots.
export type OpponentMode='varied'|'mirror'|Preset;
export type BattleSetup={cards:readonly Card[];opponent:OpponentMode};
export function isOpponentMode(value:unknown):value is OpponentMode{
 return typeof value==='string'&&(value==='varied'||value==='mirror'||Object.prototype.hasOwnProperty.call(PRESETS,value));
}
export function readBattleSetup(storage?:Pick<Storage,'getItem'>):BattleSetup{
 let cards:readonly Card[]=heavyDeck,opponent:OpponentMode='varied';
 try{const s=storage??localStorage;cards=parseDeck(JSON.parse(s.getItem('skyfront.armyDeck')??'null'))??heavyDeck;
 const value=s.getItem('skyfront.opponentMode');if(isOpponentMode(value))opponent=value;}catch{}
 return {cards,opponent};
}
export function saveBattleSetup(setup:BattleSetup,storage?:Pick<Storage,'setItem'>){
 if(!parseDeck(ids(setup.cards))||!isOpponentMode(setup.opponent))return false;
 try{const s=storage??localStorage;s.setItem('skyfront.armyDeck',JSON.stringify(ids(setup.cards)));s.setItem('skyfront.opponentMode',setup.opponent);return true;}catch{return false;}
}
export function replaceDeckSlot(cards:readonly Card[],slot:number,id:string):Card[]|null{
 if(!Number.isInteger(slot)||slot<0||slot>=5||!parseDeck(ids(cards)))return null;
 const card=unitCatalog.find(c=>c.id===id);if(!card||cards.some(c=>c.id===id))return null;
 const next=[...cards];next[slot]=card;return next;
}
export function hubLaunchHref(setup:BattleSetup,requestedFrame:HeroFrame='vanguard'){
 const query=new URLSearchParams({deploy:'hub',army:ids(setup.cards).join(','),rival:setup.opponent});
 const frame=releasedBattleFrame(requestedFrame);if(frame!=='vanguard')query.set('frame',frame);
 return './game.html?'+query.toString();
}
export function parseHubLaunch(query:URLSearchParams):BattleSetup|null{
 if(query.get('deploy')!=='hub')return null;
 const cards=parseDeck(query.get('army')?.split(',')),opponent=query.get('rival');
 return cards&&isOpponentMode(opponent)?{cards,opponent}:null;
}

// A rematch retains both actual ordered lineups, including the roll made by
// Varied AI. Keep the opponent preference for later, ordinary sorties.
export type RematchSetup={setup:BattleSetup;frame:HeroFrame;enemy:readonly Card[];rivalFrame:HeroFrame};
export function rematchHref({setup,frame,enemy,rivalFrame}:RematchSetup,destination:'hub'|'battle'='hub'){
 const query=new URLSearchParams(hubLaunchHref(setup,frame).split('?')[1]);
 query.set('rematch','1');query.set('enemyArmy',ids(enemy).join(','));query.set('rivalFrame',rivalFrame);
 return (destination==='hub'?'./hangar.html?':'./game.html?')+query.toString();
}
export function parseRematchLaunch(query:URLSearchParams):RematchSetup|null{
 if(query.get('rematch')!=='1')return null;
 const setup=parseHubLaunch(query),enemy=parseDeck(query.get('enemyArmy')?.split(','));
 const rivalFrame=query.get('rivalFrame');
 return setup&&enemy&&(rivalFrame==='vanguard'||rivalFrame==='bastion')?{setup,frame:releasedBattleFrame(query.get('frame')),enemy,rivalFrame}:null;
}
