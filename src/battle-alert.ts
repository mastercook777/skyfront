type StandCard={id:string;name:string;icon:string};
type StandState={holding:boolean;launch:number};
type Warning={text:string;kind:string;hq:boolean}|null;
export function battleAlertState(warning:Warning,stand:StandState,ready:readonly StandCard[]){
 const phase=stand.holding?'rally':stand.launch>0?'charge':'';
 const kind=phase?'stand':warning?.kind??'';
 const title=phase==='rally'?'LAST STAND':phase==='charge'?'COUNTERATTACK!':warning?.text??'';
 const detail=phase==='rally'?'DEFENDERS RALLYING':phase==='charge'?'DEFENDERS DEPLOYED':'';
 const cards=phase==='rally'?ready.slice(0,3):[];
 const count=phase==='rally'?ready.length:0;
 return {phase,kind,title,detail,cards,count,hidden:!warning&&!phase,hq:!!phase||!!warning?.hq,key:[phase,kind,title,count,...cards.map(c=>c.id)].join('|')};
}
// Display actual completed paid troops, not a fake timer or promised wave.
export function renderBattleAlert(alert:HTMLElement,warning:Warning,stand:StandState,ready:readonly StandCard[]){
 const view=battleAlertState(warning,stand,ready);
 alert.hidden=view.hidden;
 if(alert.dataset.line===view.key)return view.hq;
 alert.dataset.line=view.key;alert.dataset.kind=view.kind;alert.dataset.phase=view.phase;
 if(!view.phase){alert.textContent=view.title;return view.hq;}
 const mark=document.createElement('span');mark.className='standMark';mark.setAttribute('aria-hidden','true');mark.textContent=view.phase==='rally'?'!':'»';
 const copy=document.createElement('span');copy.className='standCopy';
 const title=document.createElement('strong');title.textContent=view.title;
 const detail=document.createElement('small');detail.textContent=view.detail;copy.append(title,detail);
 alert.replaceChildren(mark,copy);
 if(view.phase==='rally'){
  const group=document.createElement('span');group.className='standGroup';
  const slots=document.createElement('span');slots.className='standSlots';
  for(let i=0;i<3;i++){
   const slot=document.createElement('span');slot.className='standSlot';const card=view.cards[i];
   if(card){
    const icon=document.createElement('span');icon.className='hudIcon icon-'+card.id;icon.title=card.name;icon.setAttribute('aria-label',card.name);icon.setAttribute('role','img');slot.append(icon);slot.dataset.filled='true';
   }else{slot.setAttribute('aria-hidden','true');slot.textContent='·';}
   slots.append(slot);
  }
  const count=document.createElement('b');count.className='standCount';count.textContent=view.count+'/3';
  group.append(slots,count);alert.append(group);
 }
 return view.hq;
}
