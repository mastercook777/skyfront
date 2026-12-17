import {lineupSummary} from './hangar-briefing';
import {SceneScope} from './scene-scope';
import {unitCatalog,type Card} from './army';
import {PRESETS,deckNames,readBattleSetup,saveBattleSetup,replaceDeckSlot,hubLaunchHref,isOpponentMode,deckWarnings,ids,type Preset,type BattleSetup} from './decks';
import type {HubMode} from './hangar-modes';
import {slashes} from './hud-clite';

const roles:Record<Card['id'],string>={infantry:'CAPTURE / LIGHT SQUAD',tank:'FRONTLINE / ARMOR',artillery:'FIRE SUPPORT / RANGE',aa:'AIR DEFENSE',repair:'FIELD SUPPORT / REPAIR',helicopter:'AIRBORNE / ANTI-ARMOR',rocket:'ANTI-ARMOR / AUX AA',heavyTank:'HEAVY ARMOR / AUX AA'};
const namedPresets=Object.entries(deckNames);
const rivalNames=[['varied','Varied AI'],['mirror','Mirror my deck'],...namedPresets];
export function installHubConfig(root:HTMLElement,scope=new SceneScope(),initial?:BattleSetup){
 let committed=initial??readBattleSetup(),draft=committed,mode:HubMode='hangar',slot=-1,inspect:Card=committed.cards[0],open=false,stored=true,chooser:'preset'|'rival'|null=null;
 const launch=root.querySelector<HTMLAnchorElement>('#sortie')!,foot=root.querySelector<HTMLElement>('.hangar-foot')!,nav=root.querySelector<HTMLElement>('.hangar-nav')!,operator=root.querySelector<HTMLElement>('.operator')!;
 const entry=document.createElement('button');entry.id='hub-deck-edit';entry.type='button';entry.hidden=true;entry.setAttribute('aria-expanded','false');entry.setAttribute('aria-controls','hub-deck');
 entry.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 7H23V25H7ZM11 3H27V21M11 12H19M11 16H19M11 20H16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg><span><b>LOADOUT</b><small>ARMY DECK / 5 OF 5</small></span>'+slashes();
 const panel=document.createElement('section');panel.id='hub-deck';panel.className='cl-scope';panel.hidden=true;panel.setAttribute('aria-label','Army loadout');
 panel.innerHTML='<header class="hub-deck-head"><div><small>OPERATION / TACTICAL CONFIGURATION</small><h2>ARMY <i>LOADOUT</i></h2></div><span class="hub-deck-ready"><b>05 / 05</b><small>DEPLOYMENT READY</small></span><button type="button" id="hub-deck-cancel" class="hub-deck-close" aria-label="Cancel configuration">×</button></header><div class="hub-deck-group lineup"><div class="hub-deck-label">01 / DEPLOYMENT LINEUP <span>SELECT SLOT</span></div><div id="hub-deck-slots"></div></div><div class="hub-deck-lower"><div class="hub-deck-group reserve"><div class="hub-deck-label">02 / RESERVE <span>SWAP UNIT</span></div><div id="hub-deck-reserve"></div></div><section id="hub-deck-inspect" aria-label="Unit intelligence"></section></div><div class="hub-deck-footer"><div class="hub-deck-options"><button type="button" id="hub-deck-preset" aria-expanded="false"><small>PRESET</small><b></b><i>▾</i></button><button type="button" id="hub-deck-rival" aria-expanded="false"><small>RIVAL</small><b></b><i>▾</i></button></div><button type="button" id="hub-deck-done"><span>CONFIRM</span><small>APPLY LOADOUT ›</small></button></div><div id="hub-deck-status" role="status"></div><div id="hub-deck-choices" hidden></div>';
 root.append(entry,panel);
 const el=(id:string)=>panel.querySelector<HTMLElement>('#'+id)!;
 const preset=el('hub-deck-preset'),rival=el('hub-deck-rival'),choices=el('hub-deck-choices');
 const syncRail=()=>{const H=root.clientHeight,top=(foot.closest<HTMLElement>('.mr-strip')??foot).offsetTop,space=top-(nav.offsetTop+nav.offsetHeight);
  root.style.setProperty('--loadout-rail-top',H-top+'px');
  root.style.setProperty('--loadout-action-height',Math.max(27,Math.min(H*.098,62,space-H*.025))+'px');
 };
 if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(syncRail);observer.observe(root);observer.observe(foot);observer.observe(nav);scope.own(()=>observer.disconnect());}else scope.events(window).addEventListener('resize',syncRail);syncRail();
 const updateHref=()=>{
  if(mode!=='simulator')launch.setAttribute('href',hubLaunchHref(committed,root.dataset.dockFrame==='bastion'?'bastion':'vanguard'));
  if(mode==='operation'&&root.dataset.briefing==='c2'){
   const key=namedPresets.find(([id])=>ids(PRESETS[id as Preset]).join(',')===ids(committed.cards).join(','));
   lineupSummary(root,committed.cards,key?.[1]??'Custom deck');
  }
 };
 const card=(c:Card,index:number|null)=>{
  const active=index!==null,selected=active?slot===index:inspect.id===c.id;
  return '<button type="button" class="cl-card hub-deck-card '+(active?'deployed':'reserve-unit')+'" '+(active?'data-slot="'+index+'"':'data-reserve="'+c.id+'"')+' data-unit="'+c.id+'" aria-pressed="'+selected+'" aria-label="'+(active?'Select slot '+(index+1)+': ':'Reserve: ')+c.name+', '+c.cost+' credits"><span class="cl-card-inner"></span><span class="cl-card-title">'+c.icon+'</span><span class="hub-card-cost">'+c.cost+'<small> CR</small></span><span class="hub-deck-art icon-'+c.id+'"></span><span class="hub-card-name">'+c.name+'</span><span class="hub-card-marker">'+(active?'0'+(index+1):'＋')+'</span><span class="cl-card-mark">'+slashes()+'</span></button>';
 };
 function render(){
  el('hub-deck-slots').innerHTML=draft.cards.map((c,i)=>card(c,i)).join('');
  el('hub-deck-reserve').innerHTML=unitCatalog.filter(c=>!draft.cards.some(u=>u.id===c.id)).map(c=>card(c,null)).join('');
  const key=Object.keys(PRESETS).find(k=>ids(PRESETS[k as Preset]).join(',')===ids(draft.cards).join(','));
  preset.dataset.value=key??'';preset.querySelector('b')!.textContent=key?deckNames[key as Preset]:'Custom';
  rival.dataset.value=draft.opponent;rival.querySelector('b')!.textContent=rivalNames.find(([k])=>k===draft.opponent)![1];
  const c=inspect;
  el('hub-deck-inspect').innerHTML='<div class="hub-intel-label">UNIT INTELLIGENCE <span>'+c.icon+'</span></div><div class="hub-intel-name">'+c.name+'</div><div class="hub-intel-role">'+roles[c.id]+'</div><div class="hub-intel-stats"><span>HP <b>'+c.hp+'</b></span><span>RNG <b>'+c.range+'</b></span><span>BUILD <b>'+c.time+'s</b></span></div><p>'+c.desc+'</p>';
  const warnings=deckWarnings(draft.cards),hint=slot>=0?'Replace slot '+(slot+1)+' · '+draft.cards[slot].name:'Select a slot, then choose a reserve.';
  el('hub-deck-status').textContent=(warnings.length?warnings.join(' '):hint)+(!stored?' · Storage unavailable; launch snapshot retained.':'');
  el('hub-deck-status').classList.toggle('warning',warnings.length>0);
 }
 function dismissChoices(){chooser=null;choices.hidden=true;preset.setAttribute('aria-expanded','false');rival.setAttribute('aria-expanded','false');}
 function showChoices(kind:'preset'|'rival'){if(chooser===kind){dismissChoices();return;}dismissChoices();chooser=kind;
  const source=kind==='preset'?namedPresets:rivalNames,control=kind==='preset'?preset:rival;
  control.setAttribute('aria-expanded','true');choices.hidden=false;
  choices.innerHTML='<header><b>'+ (kind==='preset'?'ARMY PRESET':'RIVAL ARMY')+'</b><button type="button" data-close-choices aria-label="Close options">×</button></header><div class="hub-choice-grid">'+source.map(([id,name])=>'<button type="button" data-choice="'+id+'" aria-pressed="'+(control.dataset.value===id)+'">'+name+'</button>').join('')+'</div>';
  choices.querySelector<HTMLElement>('[aria-pressed=true], [data-choice]')?.focus({preventScroll:true});
 }
 function close(focus=false){open=false;slot=-1;dismissChoices();panel.hidden=true;root.dataset.deck='closed';entry.setAttribute('aria-expanded','false');launch.inert=false;launch.removeAttribute('aria-disabled');operator.inert=false;if(focus&&!entry.hidden)entry.focus({preventScroll:true});}
 function show(){if(mode!=='operation')return;if(open){close(true);return;}draft={...committed,cards:[...committed.cards]};slot=-1;inspect=draft.cards[0];open=true;panel.hidden=false;root.dataset.deck='open';entry.setAttribute('aria-expanded','true');launch.inert=true;launch.setAttribute('aria-disabled','true');operator.inert=true;render();el('hub-deck-done').focus({preventScroll:true});}
 entry.onclick=show;
 panel.addEventListener('click',event=>{
  const b=(event.target as Element).closest<HTMLButtonElement>('button');if(!b||b.disabled)return;
  if(b.id==='hub-deck-cancel'){close(true);return;}
  if(b.id==='hub-deck-done'){committed={...draft,cards:[...draft.cards]};stored=saveBattleSetup(committed);updateHref();close(true);return;}
  if(b.id==='hub-deck-preset'||b.id==='hub-deck-rival'){showChoices(b.id==='hub-deck-preset'?'preset':'rival');return;}
  if(b.hasAttribute('data-close-choices')){const control=chooser==='preset'?preset:rival;dismissChoices();control.focus({preventScroll:true});return;}
  if(b.dataset.choice&&chooser){const kind=chooser,control=kind==='preset'?preset:rival;
   if(kind==='preset'&&Object.prototype.hasOwnProperty.call(PRESETS,b.dataset.choice)){draft={...draft,cards:[...PRESETS[b.dataset.choice as Preset]]};slot=-1;inspect=draft.cards[0];}
   else if(kind==='rival'&&isOpponentMode(b.dataset.choice))draft={...draft,opponent:b.dataset.choice};
   dismissChoices();render();control.focus({preventScroll:true});return;
  }
  if(b.dataset.slot!==undefined){slot=Number(b.dataset.slot);inspect=draft.cards[slot];render();panel.querySelector<HTMLElement>('[data-slot="'+slot+'"]')?.focus({preventScroll:true});return;}
  if(b.dataset.reserve){const c=unitCatalog.find(c=>c.id===b.dataset.reserve);if(!c)return;inspect=c;
   if(slot>=0){const cards=replaceDeckSlot(draft.cards,slot,c.id);if(cards){const changed=slot;draft={...draft,cards};slot=-1;render();panel.querySelector<HTMLElement>('[data-slot="'+changed+'"]')?.focus({preventScroll:true});return;}}
   render();panel.querySelector<HTMLElement>('[data-reserve="'+c.id+'"]')?.focus({preventScroll:true});
  }
 });
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();if(chooser){const control=chooser==='preset'?preset:rival;dismissChoices();control.focus({preventScroll:true});}else close(true);}});
 scope.events(window).addEventListener('pageshow',e=>{if(e.persisted){committed=readBattleSetup();close();updateHref();}});
 return {open:show,updateHref,mode(next:HubMode){mode=next;close();entry.hidden=mode!=='operation';syncRail();updateHref();}};
}
