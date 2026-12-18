import type {Army} from './army';
import {SQUAD_SECONDS} from './squad';

// Keep the existing slot count, per-slot indicators and the normal DROP input.
export function squadHud(cargo:HTMLElement,drop:HTMLButtonElement,details:HTMLElement){
 const title=cargo.querySelector('small')!;
 const pips=cargo.querySelector<HTMLElement>('.cl-pips')!;
 const timer=document.createElement('span');
 timer.className='squadTimer';
 cargo.prepend(timer);
 let previous='';
 return (army:Pick<Army,'squad'|'squadPreview'|'spentSlots'|'cargo'|'capacity'>,live:boolean,canDrop=!drop.disabled)=>{
  const active=live?army.squad.active:null;
  const time=Math.ceil(army.squad.seconds);
  const preview=live&&!active?army.squadPreview:null;
  const eligible=preview&&canDrop;
  const spent=live&&army.cargo.length?army.spentSlots:[];
  const state=active?'active':preview?'ready':spent.length?'used':'';
  const plan=active??preview;
  const duration=active?(time?time+'s':'LANDING'):SQUAD_SECONDS+'s';
  const info=plan?plan.name+' · '+plan.detail+' · '+duration:'';
  const key=[state,info,army.cargo.map(c=>c.id).join(),preview?.slots.join(),spent.join(),army.cargo.length,army.capacity,canDrop].join('|');
  if(key===previous)return;
  previous=key;
  timer.textContent=active?(time?time+'s':'↓'):'';
  title.textContent=plan?.name??(spent.length?'USED':'CARGO');
  cargo.dataset.squad=state;
  const hint=info||(spent.length?'Used units can only take a normal drop':'');
  cargo.title=hint;
  const action=eligible?'Squad drop · '+info:active&&army.cargo.length?'Regular drop · Squad active':'Deploy cargo';
  drop.setAttribute('aria-label',action);
  drop.title=action;
  drop.dataset.squad=eligible?'ready':'';
  drop.querySelector('small')!.textContent=eligible?'SQUAD DROP':'DROP';
  Array.from(pips.children).forEach((pip,i)=>{
   pip.classList.toggle('squadMember',!!preview?.slots.includes(i));
   pip.classList.toggle('spent',spent.includes(i));
   pip.setAttribute('title',[army.cargo[i]?.name,spent.includes(i)?'Used':preview?.slots.includes(i)?'Squad':''].filter(Boolean).join(' · '));
  });
  details.textContent=active&&army.cargo.length?'Regular drop · '+active.name+' active':
   plan?plan.detail+' · '+duration:hint||(army.cargo.length===army.capacity?'FULL':army.cargo.length?'READY TO DROP':'EMPTY');
 };
}
