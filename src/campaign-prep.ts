import {MODULES,SYSTEMS,newReview,readReview,saveReview,research,equip,setLineup,prepareReviewLaunch,snapshot,type Profile,type System,type UnitId} from './campaign-progress';
import {heroDeckForFrame,type UpgradeId} from './hero';
import {unitCatalog} from './army';
import type {HubMode} from './hangar-modes';
import type {SceneScope} from './scene-scope';
import {transitionTo} from './scene-transit';
import './campaign-prep.css';

const titles:Record<System,string>={firecontrol:'Fire control',avionics:'Avionics',protection:'Protection / support',special:'Special ability'};
const names=(id:UpgradeId)=>heroDeckForFrame('vanguard').find(c=>c.id===id)!;
const unit=(id:UnitId)=>unitCatalog.find(c=>c.id===id)!;
export function installCampaignPrep(root:HTMLElement,scope:SceneScope){
 let profile=readReview(),mode:HubMode='operation',opened=false,stored=true;
 const $=(id:string)=>root.querySelector<HTMLElement>('#'+id)!;
 const launch=$('sortie') as HTMLAnchorElement,operator=root.querySelector<HTMLElement>('.operator')!;
 const entry=document.createElement('button');entry.id='hub-deck-edit';entry.type='button';entry.hidden=true;entry.setAttribute('aria-controls','hub-deck');entry.innerHTML='<span><b>PREPARATION</b><small></small></span>';
 const board=document.createElement('section');board.id='campaign-board';board.setAttribute('aria-label','Campaign mission state');
 board.innerHTML='<small>072 / WAYFARER</small><h2>OPERATION LIFELINE</h2><p>Arrival · Intervention · Airlift · Hold the line</p><div><span>CHAPTER 00</span><b>AWAITING FIELD RELEASE</b></div><small>Preparation review · no story progress</small>';
 const panel=document.createElement('section');panel.id='hub-deck';panel.className='cl-scope campaign-prep-panel';panel.hidden=true;panel.setAttribute('aria-label','Campaign preparation');
 root.append(board,entry,panel);root.dataset.campaignPrep='review';
 const back=root.querySelector<HTMLAnchorElement>('.back')!;back.href='./sortie.html?mode=game&preview=title&campaignPreview=1';
 const cards=()=>profile.lineup.map(id=>'<span class="cp-unit"><img alt="" src="./ui/clite/'+id+'.webp"><b>'+unit(id).name+'</b></span>').join('');
 function commit(next:Profile){profile=next;stored=saveReview(profile);sync();}
 function sync(){
  entry.querySelector('small')!.textContent=mode==='hangar'?profile.rp+' RP / '+Object.keys(profile.equipped).length+' EQUIPPED':'ARMY / '+profile.lineup.length+' ASSIGNED';
  if(mode==='operation'){
   $('info-kicker').textContent='PART I / CHAPTER 00';$('info-title').textContent='LIFELINE';$('info-copy').textContent='Mission in development · review preparation and test equipment.';
   $('info-detail').innerHTML='<span>UNIT 072</span><strong>ASH / VANGUARD</strong>';$('hub-system').textContent='CAMPAIGN / WAYFARER';
   $('hub-action').textContent='READY';$('hub-action-sub').textContent='SORTIE CONFIGURATION';
  }else if(mode==='hangar'){
   $('hub-action').textContent='READY';$('hub-action-sub').textContent='SORTIE CONFIGURATION';$('hub-system').textContent='CAMPAIGN / SERVICE BAY';
  }
  if(mode!=='simulator')launch.href='./game.html?sim=1&campaignPrep=1&returnView='+mode;
 }
 function close(focus=false){opened=false;panel.hidden=true;root.dataset.deck='closed';entry.setAttribute('aria-expanded','false');launch.inert=false;launch.removeAttribute('aria-disabled');operator.inert=false;if(focus)entry.focus({preventScroll:true});}
 function frame(title:string,body:string,footer:string){panel.innerHTML='<header class="cp-head"><div><small>CAMPAIGN / PREPARATION REVIEW</small><h2>'+title+'</h2></div><div class="cp-rp"><b>'+profile.rp+'</b> RP</div><button id="hub-deck-cancel" aria-label="Close preparation">×</button></header><div class="cp-body">'+body+'</div><footer class="cp-foot"><span role="status">'+(stored?'Review save · separate from story and Free Play':'Session only · storage unavailable')+'</span>'+footer+'</footer>';}
 function openPanel(kind:'operation'|'hangar'|'confirm'){
  opened=true;panel.hidden=false;root.dataset.deck='open';entry.setAttribute('aria-expanded','true');launch.inert=true;launch.setAttribute('aria-disabled','true');operator.inert=true;
  render(kind);panel.querySelector<HTMLElement>('#hub-deck-cancel')!.focus({preventScroll:true});
 }
 let page:'operation'|'hangar'|'confirm'='operation';
 function render(kind=page){
  page=kind;
  if(kind==='hangar'){
   const rows=SYSTEMS.map(system=>'<section class="cp-system"><h3>'+titles[system]+'</h3><div class="cp-modules">'+(system==='special'?'<p>Unlocked through future pilot qualifications.</p>':MODULES.filter(m=>m.system===system&&profile.available.includes(m.id)).map(m=>{
    const c=names(m.id),owned=profile.researched.includes(m.id),on=profile.equipped[system]===m.id;
    return '<article class="cp-module" data-equipped="'+on+'"><b>'+c.name+'</b><p>'+c.desc+'</p><button type="button" data-action="'+(owned?'equip':'research')+'" data-id="'+m.id+'" data-system="'+system+'" '+(!owned&&profile.rp<m.cost?'disabled':'')+'>'+ (on?'REMOVE':owned?'EQUIP':'RESEARCH · '+m.cost+' RP')+'</button></article>';
   }).join(''))+'</div></section>').join('');
   frame('VANGUARD / REFIT',rows,'<button data-action="close">DONE</button>');
  }else if(kind==='operation'){
   frame('OPERATION / LINEUP','<div class="cp-pilot"><b>ASH · ACE QUALIFIED</b><span>Chapter permissions earned through story milestones</span></div><h3>Deployment lineup · '+profile.lineup.length+' / 5</h3><div class="cp-lineup">'+cards()+'</div><h3>Available units</h3><div class="cp-units">'+profile.roster.map(id=>'<button data-action="unit" data-id="'+id+'" aria-pressed="'+profile.lineup.includes(id)+'" '+(id==='infantry'?'disabled':'')+'><img alt="" src="./ui/clite/'+id+'.webp">'+unit(id).name+'</button>').join('')+'</div><p>Select up to five units; infantry remains assigned. Review roster only.</p>','<button data-action="close">DONE</button>');
  }else{
   const s=snapshot(profile);
   frame('SORTIE / CONFIRM','<div class="cp-pilot"><b>CHAPTER 00 · LIFELINE</b><span>AF-01 VANGUARD / ASH</span></div><h3>Assigned modules</h3><p>'+ (s.modules.length?s.modules.map(id=>names(id).name).join(' · '):'Standard configuration')+'</p><h3>Army lineup</h3><div class="cp-lineup">'+cards()+'</div><div class="cp-notice"><b>Mission not released</b><p>Confirm five assigned units, then validate this immutable loadout in SIM. No campaign rewards or combat records are written; the authored battlefield and sortie will be enabled after review.</p></div>','<button data-action="launch" '+(profile.lineup.length!==5?'disabled':'')+'>TEST CONFIGURATION IN SIM ›</button>');
  }
 }
 entry.onclick=()=>openPanel(mode==='hangar'?'hangar':'operation');
 scope.events(root).addEventListener('click',event=>{
  const target=event.target instanceof Element?event.target.closest('#sortie'):null;if(!target||opened)return;
  event.preventDefault();event.stopImmediatePropagation();
  if(mode==='simulator'){
   if(profile.lineup.length!==5){openPanel('confirm');return;}
   prepareReviewLaunch(profile);const url=new URL(launch.href);url.searchParams.set('campaignPrep','1');url.searchParams.set('returnView','simulator');transitionTo(url.href);
  }else openPanel('confirm');
 },true);
 scope.events(panel).addEventListener('click',e=>{
  const b=(e.target as Element).closest<HTMLButtonElement>('button');if(!b)return;
  const action=b.dataset.action,id=b.dataset.id as UpgradeId,system=b.dataset.system as System;
  if(b.id==='hub-deck-cancel'||action==='close'){close(true);return;}
  if(action==='research')commit(research(profile,id));
  else if(action==='equip')commit(equip(profile,system,profile.equipped[system]===id?null:id));
  else if(action==='unit'){const u=b.dataset.id as UnitId,selected=profile.lineup.includes(u);commit(setLineup(profile,selected?profile.lineup.filter(x=>x!==u):[...profile.lineup,u]));}
  else if(action==='launch'){prepareReviewLaunch(profile);close();transitionTo('./game.html?sim=1&campaignPrep=1&returnView='+mode);return;}
  else return;
  render();panel.querySelector<HTMLElement>('[data-id="'+b.dataset.id+'"][data-action]')?.focus({preventScroll:true});
 });
 scope.events(panel).addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close(true);}});
 // Keep the preview reversible without ever touching the story profile.
 const reset=document.createElement('button');reset.id='campaign-reset';reset.textContent='RESET REVIEW';reset.onclick=()=>{commit(newReview());};board.append(reset);
 return {open:()=>openPanel(mode==='hangar'?'hangar':'operation'),updateHref:sync,mode(next:HubMode){close();mode=next;entry.hidden=next==='simulator';entry.querySelector('b')!.textContent=next==='hangar'?'REFIT / RESEARCH':'ARMY LINEUP';board.hidden=next!=='operation';sync();}};
}
