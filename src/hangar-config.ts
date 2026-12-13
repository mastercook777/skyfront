import {unitCatalog,type Card} from './army';
import {PRESETS,deckNames,readBattleSetup,saveBattleSetup,replaceDeckSlot,hubLaunchHref,isOpponentMode,deckWarnings,ids,type BattleSetup,type Preset} from './decks';
import type {HubMode} from './hangar-modes';
import './hangar-config.css';

// The editor is a temporary optical terminal inside Operation, not a new
// page or mode. Closed state leaves the accepted P33 composition intact.
export function installHubConfig(root:HTMLElement){
 let setup=readBattleSetup(),mode:HubMode='hangar',selected=-1,open=false,saved=true;
 const panel=document.createElement('section');panel.id='hub-deck';panel.hidden=true;panel.setAttribute('aria-label','Army deck configuration');
 panel.innerHTML='<header class="hub-deck-head"><div><small>OPERATION / LOADOUT</small><h2>ARMY DECK <em>5 / 5</em></h2></div><button type="button" id="hub-deck-done">DONE ›</button></header><div class="hub-deck-group"><span class="hub-deck-label">DEPLOYED LINEUP</span><div id="hub-deck-slots"></div></div><div class="hub-deck-group"><span class="hub-deck-label">RESERVE UNITS</span><div id="hub-deck-reserve"></div></div><div class="hub-deck-options"><label>PRESET<select id="hub-deck-preset" aria-label="Army preset"><option value="">Custom</option></select></label><label>RIVAL<select id="hub-deck-rival" aria-label="Rival army"><option value="varied">Varied AI</option><option value="mirror">Mirror my deck</option></select></label></div><div id="hub-deck-status" role="status"></div>';
 root.append(panel);
 const el=(id:string)=>panel.querySelector<HTMLElement>('#'+id)!;
 const preset=el('hub-deck-preset') as HTMLSelectElement,rival=el('hub-deck-rival') as HTMLSelectElement;
 for(const [id,name] of Object.entries(deckNames)){preset.add(new Option(name,id));rival.add(new Option(name,id));}
 const launch=root.querySelector<HTMLAnchorElement>('#sortie')!;
 const detail=root.querySelector<HTMLElement>('#info-detail')!;
 const updateHref=()=>{if(mode!=='simulator')launch.setAttribute('href',hubLaunchHref(setup));};
 const save=()=>{saved=saveBattleSetup(setup);updateHref();};
 const card=(c:Card,slot:number|null)=>{
  const i=unitCatalog.findIndex(u=>u.id===c.id),pos=(i%4)*100/3+'% '+Math.floor(i/4)*100+'%';
  const choice=slot!==null;
  return '<button type="button" class="hub-deck-card" '+(choice?'data-slot="'+slot+'" aria-pressed="'+(selected===slot)+'"':'data-reserve="'+c.id+'" '+(selected<0?'disabled':''))+' data-unit="'+c.id+'" aria-label="'+(choice?'Select slot '+(slot+1)+': ':'Replace with ')+c.name+', '+c.cost+' credits" title="'+c.desc+' · HP '+c.hp+' · RNG '+c.range+'"><span class="hub-deck-art" style="background-position:'+pos+'"></span><span class="hub-deck-card-line"><b>'+c.icon+'</b><small>'+c.cost+'</small></span>'+(choice?'<span class="hub-deck-slot-number">'+(slot+1)+'</span>':'<span class="hub-deck-plus">+</span>')+'</button>';
 };
 function render(){
  el('hub-deck-slots').innerHTML=setup.cards.map((c,i)=>card(c,i)).join('');
  el('hub-deck-reserve').innerHTML=unitCatalog.filter(c=>!setup.cards.some(u=>u.id===c.id)).map(c=>card(c,null)).join('');
  preset.value=Object.keys(PRESETS).find(k=>ids(PRESETS[k as Preset]).join(',')===ids(setup.cards).join(','))??'';
  rival.value=setup.opponent;
  const warning=deckWarnings(setup.cards);const hint=selected>=0?'Choose a reserve to replace '+setup.cards[selected].name+'.':'Select a lineup slot, then a reserve.';
  el('hub-deck-status').textContent=hint+(warning.length?' '+warning.join(' '):'')+(saved?'':' Saved for this launch only.');
  el('hub-deck-status').classList.toggle('warning',warning.length>0);
  updateHref();
 }
 function close(focus=false){open=false;selected=-1;panel.hidden=true;root.dataset.deck='closed';const button=detail.querySelector<HTMLButtonElement>('#hub-deck-edit');button?.setAttribute('aria-expanded','false');if(focus)button?.focus({preventScroll:true});}
 function show(){if(mode!=='operation')return;open=true;panel.hidden=false;root.dataset.deck='open';detail.querySelector('#hub-deck-edit')?.setAttribute('aria-expanded','true');render();el('hub-deck-done').focus({preventScroll:true});}
 panel.addEventListener('click',event=>{
  const b=(event.target as Element).closest<HTMLButtonElement>('button');if(!b||b.disabled)return;
  if(b.id==='hub-deck-done'){close(true);return;}
  if(b.dataset.slot!==undefined){selected=Number(b.dataset.slot);render();panel.querySelector<HTMLElement>('[data-slot="'+selected+'"]')?.focus({preventScroll:true});return;}
  if(b.dataset.reserve&&selected>=0){const cards=replaceDeckSlot(setup.cards,selected,b.dataset.reserve);if(cards){const slot=selected;setup={...setup,cards};selected=-1;save();render();panel.querySelector<HTMLElement>('[data-slot="'+slot+'"]')?.focus({preventScroll:true});}}
 });
 preset.addEventListener('change',()=>{if(Object.prototype.hasOwnProperty.call(PRESETS,preset.value)){setup={...setup,cards:[...PRESETS[preset.value as Preset]]};selected=-1;save();render();}});
 rival.addEventListener('change',()=>{if(isOpponentMode(rival.value)){setup={...setup,opponent:rival.value};save();render();}});
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close(true);}});
 window.addEventListener('pageshow',e=>{if(e.persisted){setup=readBattleSetup();selected=-1;render();}});
 return {mode(next:HubMode){mode=next;close();
  if(mode==='operation'){
   detail.innerHTML='<button id="hub-deck-edit" type="button" aria-expanded="false" aria-controls="hub-deck"><span>ARMY DECK</span><strong>5 / 5 ›</strong></button>';
   detail.querySelector<HTMLButtonElement>('#hub-deck-edit')!.onclick=()=>{if(open)close(true);else show();};
  }
  updateHref();
 }};
}
