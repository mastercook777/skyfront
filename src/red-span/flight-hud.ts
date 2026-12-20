import type {Director} from '../lifeline-director';
import type {Combat} from '../combat';
import {valleyChinese as zh} from '../lifeline-save';
import {serviceTime} from './dispatch';
import './flight-hud.css';

const tr=(en:string,cn:string)=>zh?cn:en;
export function flightHud(game:HTMLElement){
 game.dataset.valley='true';
 const strip=document.createElement('section');
 strip.id='flight-strip';
 strip.innerHTML=`
 <div class="rig-panel">
  <span class="rig-icon"></span>
  <section>
   <header>VANGUARD <em>AF-01</em></header>
   <div class="numbers"><i>HP</i> <strong></strong><span></span></div>
   <div role="meter" aria-label="Vanguard HP" aria-valuemin="0" class="integrity"><i></i><b></b></div>
  </section>
 </div>
 <div class="flight-state"><span></span><span></span></div>
 <div class="post-state"><b></b><span></span></div>
 <aside class="field-call"><b></b><span></span></aside>`;
 game.appendChild(strip);
 const get=(s:string)=>strip.querySelector<HTMLElement>(s)!;
 const meter=get('.integrity'),current=get('.numbers strong'),max=get('.numbers span'),portrait=get('.rig-icon');
 const status=get('.flight-state span'),seats=get('.flight-state span+span'),rescue=get('.post-state b'),bay=get('.post-state span');
 const voice=get('aside'),source=get('aside b'),line=get('aside span');
 const text=(node:HTMLElement,value:string)=>{if(node.textContent!==value)node.textContent=value;};
 let last='',speech='';
 return (d:Director,c:Combat,form:number,cargo:number,capacity:number,call:string,repair:boolean)=>{
  const hp=Math.ceil(c.hp),fraction=c.hp/c.maxHp;
  const state=hp<=0?'down':repair?'repair':fraction<=.3?'critical':fraction<=.55?'warning':'normal';
  const grounded=form>.5;
  const garage=d.battle!.escort?'':d.rolling>0?tr('ARMOR DEPLOYING','坦克出库'):!d.powered?tr('BAY OFFLINE','车库离线'):
   d.armor.length>=d.bays?tr('ARMOR READY','坦克就位'):tr('TANK  ','坦克  ')+Math.ceil(serviceTime-d.service)+' s';
  const key=[hp,c.maxHp,grounded,state,cargo,capacity,d.rescued,garage].join();
  if(last!==key){
   last=key;strip.dataset.state=state;
   portrait.dataset.form=grounded?'mech':'jet';
   text(current,String(hp));text(max,'/ '+c.maxHp);
   meter.setAttribute('aria-valuemax',String(c.maxHp));meter.setAttribute('aria-valuenow',String(hp));
   meter.style.setProperty('--hp',Math.max(0,fraction)*100+'%');
   text(status,state==='down'?tr('DOWN','受损'):repair?tr('+ REPAIR','维修中'):state==='critical'?tr('LOW HP','低耐久'):grounded?tr('MECH','机甲'):tr('FLIGHT','飞行'));
   text(seats,tr('LIFT  ','载员  ')+cargo+' / '+capacity);
   text(rescue,tr('RESCUED   ','获救  ')+d.rescued+' / 6');
   text(bay,d.bays?garage:game.querySelector('#version')?.textContent??'');
  }
  if(call!==speech){
   speech=call;
   const i=call.indexOf('/');
   text(source,i<0?'072':call.slice(0,i).trim());text(line,call.slice(i+1).trim());
  }
  voice.hidden=!call;
 };
}
