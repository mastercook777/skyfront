import type {Director} from '../lifeline-director';
import type {Combat} from '../combat';
import {valleyChinese as zh} from '../lifeline-save';
import {serviceTime} from './dispatch';
import type {Camera} from 'three';
import type {SceneScope} from '../scene-scope';
import type {Point} from '../map';
import {dist} from '../lifeline-map';
import {beacon,type Order} from './bearing';
import {chart} from './chart';
import './flight-hud.css';

const tr=(en:string,cn:string)=>zh?cn:en;
export function flightHud(game:HTMLElement,scope:SceneScope,target:HTMLElement,hud:HTMLElement){
 game.dataset.valley='true';
 const strip=document.createElement('section');
 strip.id='flight-strip';
 strip.innerHTML=`
 <div class="rig-panel">
  <span class="rig-icon"></span>
  <section>

   <div class="numbers"><i>HP</i> <strong></strong><span></span></div>
   <div role="meter" aria-label="Vanguard HP" aria-valuemin="0" class="integrity"><i></i><b></b></div>
  </section>
 </div>
 <div class="flight-state"><span></span><span></span></div>
 <div class="post-state"></div>
 <aside class="field-call"><b></b><span></span></aside>`;
 game.appendChild(strip);
 const get=(s:string)=>strip.querySelector<HTMLElement>(s)!;
 const meter=get('.integrity'),current=get('.numbers strong'),max=get('.numbers span'),portrait=get('.rig-icon');
 const status=get('.flight-state span'),seats=get('.flight-state span+span'),bay=get('.post-state');
 const voice=get('aside'),source=get('aside b'),line=get('aside span');
 const text=(node:HTMLElement,value:string)=>{if(node.textContent!==value)node.textContent=value;};
 const nav=beacon(game,target),brief=chart(game,strip,scope);
 const load=game.querySelector<HTMLButtonElement>('#load')!,drop=game.querySelector<HTMLButtonElement>('#drop')!;
 const badges=[load,drop].map(button=>{
  const label=document.createElement('span');label.className='air-cue';button.parentElement!.appendChild(label);return label;
 });
 let last='',speech='',recent='',lesson='',until=0;
 let rescued=-1,confirm=0;
 const seen=new Set<string>();
 return (d:Director,c:Combat,form:number,cargo:number,capacity:number,call:string,repair:boolean,o:Order,p:Point,camera:Camera)=>{
  const hp=Math.ceil(c.hp),fraction=c.hp/c.maxHp;
  const state=hp<=0?'down':repair?'repair':fraction<=.3?'critical':fraction<=.55?'warning':'normal';
  const grounded=form>.5;
  if(rescued!==d.rescued){
   if(rescued>=0)confirm=d.elapsed+3.4;
   rescued=d.rescued;
  }
  const linking=d.garrison&&!d.linked&&d.phase==='airlift';
  const power=d.post.owner==='blue'?Math.min(100,Math.floor(d.post.supplyTime/12*100))+'%':'';
  const garage=d.battle!.escort?'':d.rolling>0?tr('ARMOR DEPLOYING','坦克出库'):linking?(power?tr('POWER  ','供电  ')+power:tr('SECURING','占领中')):!d.powered?tr('BAY OFFLINE','车库离线'):
   d.armor.length>=d.bays?tr('ARMOR READY','坦克就位'):tr('TANK  ','坦克  ')+Math.ceil(serviceTime-d.service)+' s';
  const b=d.battle!,gap=dist(p,o.goal),near=o.mark==='rescue'||o.mark==='home';
  const pickup=o.mark==='rescue'&&!b.locked,ready=pickup?!load.disabled:o.mark==='home'&&!drop.disabled;
  const cue=ready&&near&&hp>0&&game.dataset.layout==='touch'&&game.dataset.gamepad!=='true';
  const show=!!cargo||pickup&&gap<16;
  const escort=o.mark==='escort';
  const info=escort?(b.moving?tr('IN COVER','护送中'):tr('STOPPED','已停车'))+'   '+Math.round(gap)+' / 17 m':
   d.elapsed<confirm?tr('RESCUED  ','获救  ')+rescued+' / 6':
   d.bays&&!b.escort&&(!near||!d.powered||d.rolling>0)&&!(linking&&o.mark==='defend')?garage:'';
  const key=[hp,c.maxHp,info,show,grounded,state,cargo,capacity,d.rescued,garage].join();
  if(last!==key){
   last=key;strip.dataset.state=state;
   portrait.dataset.form=grounded?'mech':'jet';
   text(current,String(hp));text(max,'/ '+c.maxHp);
   meter.setAttribute('aria-valuemax',String(c.maxHp));meter.setAttribute('aria-valuenow',String(hp));
   meter.style.setProperty('--hp',Math.max(0,fraction)*100+'%');
   text(status,state==='down'?tr('DOWN','受损'):repair?tr('+ REPAIR','维修中'):state==='critical'?tr('LOW HP','低耐久'):grounded?tr('MECH','机甲'):tr('FLIGHT','飞行'));
   text(seats,show?tr('LIFT  ','载员  ')+cargo+' / '+capacity:'');
   text(bay,info);
  }
  if(call!==speech){
   speech=call;
   const i=call.indexOf('/');
   text(source,i<0?'072':call.slice(0,i).trim());text(line,call.slice(i+1).trim());
  }
  if(call)recent=call;
  voice.hidden=!call;
  nav(o,p,camera,!!call,hp<=0);
  brief(d,p,o,garage,recent,cargo);
  if(cue){
   const button=pickup?load:drop,label=badges[pickup?0:1];
   text(label,pickup?load.getAttribute('aria-pressed')==='true'?tr('LOADING','登机中'):tr('HOLD','长按'):tr('DROP','投放'));
   label.style.left=button.offsetLeft-4+'px';label.style.top=button.offsetTop+button.offsetHeight/2+'px';
  }
  badges[0].hidden=!cue||!pickup;badges[1].hidden=!cue||pickup;
  // Keep relearning available on the chart, without a permanent tutorial.
  const step=[game.dataset.layout,game.dataset.gamepad,o.mark,grounded,b.locked].join();
  if(step!==lesson){
   lesson=step;until=seen.has(step)?0:d.elapsed+5;seen.add(step);
  }
  const incoming=b.beat==='guns'&&b.round&&dist(p,b.round.to)<7;
  const urgent=!!incoming||hp<=0||d.lost>0||b.delay>0||near&&grounded||ready&&!cue;
  hud.dataset.help=String(!!o.hint&&(urgent||!cue&&d.elapsed<until));
  hud.dataset.danger=String(!!incoming||d.lost>0);
  hud.dataset.split=String(b.beat==='stand'&&d.wave>=3&&o.mark==='attack');
  hud.dataset.wave=String(d.phase==='hold'&&!b.escort);
 };
}
