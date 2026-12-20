import * as T from 'three';
import {Rescue,post,sites,distance,deckY,type Stage} from './mission';
import {battleAudio} from '../audio';
import {fieldArt} from './fort';
import {clamp,step} from './land';
import {type Ship} from './flight';
import './mission.css';

const el=(id:string)=>document.getElementById(id)!;
const V=T.Vector3;
const lang=new URLSearchParams(location.search).get('lang')||navigator.language;
const cn=lang.startsWith('zh');
const say=(zh:string,en:string)=>cn?zh:en;
const tasks:Record<Stage,[string,string]>={
 convoy:[say('清除桥头封锁','Clear the bridge'),say('车队被堵在西岸。飞近红色目标，锁定后发射导弹。','Convoy pinned on the west bank. Close in and fire on lock.')],
 radar:[say('接应雷达站守军','Rescue Highwatch'),say('高架桥断了。沿瀑布爬升，接回橙烟旁的三组守军。','The viaduct is gone. Fly up the falls to the orange smoke.')],
 return1:[say('送守军到东岸货场','Reinforce East Freight'),say('三组人员已登机。飞向红桥东端，在货场标记处投放。','Three teams aboard. Drop them at the east end of the bridge.')],
 bridgehead:[say('建立桥头防线','Fortify the bridge'),say('守军已落地。掩护他们在桥头架设工事。','The squad is on the ground. Cover them while they dig in.')],
 wreck:[say('击破林谷路障','Break the roadblock'),say('桥头交给我们。林谷发现坠机，先打掉山路上的装甲。','We have the bridge. Clear the roadblock by the downed transport.')],
 survivors:[say('救出坠机幸存者','Recover the survivors'),say('山路安全了。接回残骸旁的幸存者。','Road clear. Pick up the crew by the wreck.')],
 return2:[say('增援货场南侧','Reinforce the south'),say('机组已登机。返回货场，准备封锁南侧入口。','Crew aboard. Take them home to cover the south gate.')],
 defend:[say('守住运输通道','Hold the corridor'),say('南路来敌。守住货场，在停机坪附近可以维修。','Armor from the south. Hover by the pad for repairs.')],
 won:[say('运输线恢复','Route reopened'),say('车队正在过桥。所有车辆，继续前进。','Convoy rolling. All trucks, move out.')],
 lost:[say('任务失败','Mission failed'),'']
};
const alerts=[
 say('接近目标','Approach'),say('红桥来敌','Bridge inbound'),say('南侧山路','South road'),
 say('桥头与南路夹击','Two fronts'),say('重甲总攻','Heavy assault')
];

export function startSortie(scene:T.Scene,plane:T.Group,p:Ship,convoy:T.Group){
 const op=new Rescue(scene,plane,p),art=fieldArt(scene,op);
 const frame=el('frame'),hud=el('overlay');
 frame.classList.add('mission');
 document.title=say('生命线 · 红桥河谷','Lifeline · Red Span');
 el('badge').innerHTML='<i></i><div><small id="chapter"></small><b id="name"></b><div id="objective"></div></div>';
 hud.insertAdjacentHTML('beforeend',`
  <div id="vitals"><div>AF-01 <b id="hull"></b><meter id="armor" max="150"></meter></div>
  <div><span id="manifest"></span><b id="gate"></b><meter id="depot" max="240"></meter></div></div>
  <div id="reticles"></div><div id="beacon"><i></i><span></span></div>
  <div id="fronts" hidden><button id="west"></button><button id="south"></button></div><div id="orders"><button id="guide"></button><button id="action"></button></div>
  <div id="radio"><b>ROSE</b><span></span></div><div id="warning"></div>`);
 frame.insertAdjacentHTML('beforeend','<section hidden id="outcome"><article><small>UNIT 072　 /　 LIFELINE</small><h1></h1><p></p><div><button id="again"></button><a href="./red-span.html">'+say('自由飞行','Free flight')+'</a></div></article></section>');
 el('keys').innerHTML='W / S　'+say('前进 · 刹车','Thrust · Brake')+'　 A D　'+say('转向','Turn')+'　 Q E　'+say('升降','Altitude')+'　 Shift　'+say('加速','Boost');
 const guide=el('guide') as HTMLButtonElement,action=el('action') as HTMLButtonElement,beacon=el('beacon'),result=el('outcome'),radio=el('radio');
 const touch=()=>frame.classList.contains('touch');
 el('west').onclick=()=>op.priority=op.priority==='bridge'?null:'bridge';
 el('south').onclick=()=>op.priority=op.priority==='south'?null:'south';
 guide.onclick=()=>op.navigate();action.onclick=()=>op.action();
 el('sites').replaceChildren();
 el('chart').querySelector('small')!.textContent='LIFELINE　 /　 01';
 el('chart').querySelector('h1')!.textContent=say('战术航图','Tactical chart');
 el('back').textContent=say('继续飞行','Resume flight');
 const pause=document.createElement('p');pause.id='pauseHelp';el('sites').append(pause);
 pause.textContent=say('点击领航飞往任务点，推摇杆随时接管。靠近橙烟接人，返回蓝圈投放。敌军进入射程后点击齐射。','Guide flies toward your objective. Steer to take over. Lift at orange smoke, deploy at the cyan pad and fire when locked.');
 const restart=document.createElement('button');restart.textContent=say('重开本关','Restart sortie');restart.onclick=()=>location.reload();el('sites').append(restart);
 const marks=Array.from({length:12},()=>{
  const a=document.createElement('div');el('reticles').append(a);return a
 });
 let prev='',endTime=0,voice=0,camMix=0,overlayTime=0;
 const pos=new V(),eye=new V(),focus=new V(),shot=new T.PerspectiveCamera();
 el('again').onclick=()=>{
  if(op.stage!=='lost'||op.delivered<6){location.reload();return}
  op.retryDefense();endTime=camMix=0;prev='';result.hidden=true;hud.hidden=false
 };
 const paint=(ctx:CanvasRenderingContext2D,h:number,k:number)=>{
  const x=h+op.target.x*k,z=h+op.target.z*k;
  ctx.lineWidth=4;ctx.strokeStyle='#69fff5';ctx.setLineDash([10,9]);ctx.beginPath();
  ctx.moveTo(h+p.x*k,h+p.z*k);ctx.lineTo(x,z);ctx.stroke();ctx.setLineDash([]);
  ctx.beginPath();ctx.arc(x,z,31,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle='#ff7c51';
  for(const e of op.enemies){const q=e.root.position;ctx.fillRect(h+q.x*k-6,h+q.z*k-6,12,12)}
 };
 const chart=()=>{el('chart').querySelector('p')!.textContent=tasks[op.stage][0]+' · '+Math.round(op.range)+' m'};
 function vitals(){
  const hp=Math.ceil(op.combat.hp);
  el('hull').textContent=String(hp);(el('armor') as HTMLMeterElement).value=hp;
  el('manifest').textContent=op.lifted?say('机上组数 ','Aboard ')+op.lifted:op.delivered?say('驻防组数 ','Guard ')+op.squads.filter(s=>s.deployed).flatMap(s=>s.men).filter(u=>u.hp>0).length:say('货场','Freight');
  el('gate').textContent=Math.ceil(op.integrity/2.4)+'%';(el('depot') as HTMLMeterElement).value=op.integrity;
 }
 function readout(camera:T.PerspectiveCamera){
  const first=op.stage==='bridgehead',battle=op.stage==='defend'||first,locks=op.locks;
  const wave=Math.min(4,op.wave+(op.countdown>0?1:0));
  const audioKey=op.stage+'-'+(battle?wave:0);
  if(prev!==audioKey){
   prev=audioKey;voice=op.elapsed+6;
   radio.querySelector('span')!.textContent=battle&&wave>=3?(wave===3?
    say('两侧同时来敌！点选红桥或南路，优先打击一路。','Two fronts! Tap Bridge or South to prioritize a flank.'):
    say('重型装甲来了！挡住这一轮，掩护车队过桥。','Heavy armor inbound. Stop this last push and get our convoy across.')):tasks[op.stage][1]
  }
  radio.hidden=op.elapsed>voice||op.servicing;
  const phase=op.stage==='convoy'?1:first||op.team===0?2:battle?4:3;
  el('chapter').textContent='LIFELINE　 /　0'+phase+'　·　'+(battle?'WAVE '+wave+'/4':'RED SPAN');
  el('name').textContent=tasks[op.stage][0];
  const remaining=op.enemies.length;
  el('fronts').hidden=!battle||wave<3;
  if(!el('fronts').hidden)for(const id of ['west','south']){
   const key=id==='west'?'bridge':'south';
   const count=op.enemies.filter(e=>op.orders.get(e)?.front===key).length;
   el(id).textContent=(id==='west'?say('红桥','Bridge'):say('南路','South'))+'  '+count;
   el(id).dataset.active=String(op.priority===key)
  }
  const meters=Math.round(op.range)+' m';
  el('objective').textContent=op.atBase&&op.servicing&&op.clock>0?say('正在着陆','Landing'):battle?alerts[wave]+'　'+(op.countdown>0?Math.ceil(op.countdown)+' s':say('敌军 ','Hostiles ')+remaining):
   (op.servicing?say('悬停中','Hovering'):meters)+'　·　'+(op.operation?(op.atBase?say('机上 ','Aboard '):say('接应 ','Rescued '))+op.lifted+'/3':say('封锁部队 ','Blockade ')+op.enemies.filter(e=>op.orders.get(e)?.front==='ambush').length);
  guide.textContent=(touch()?'':'G　')+(op.pilot?say('接管','Manual'):battle?say('返航','Return'):say('领航','Guide'));
  guide.dataset.active=String(op.pilot);
  guide.disabled=op.servicing||battle&&op.range<22;
  const ready=op.canService||locks.length>0&&op.cooldown<=0;
  const label=op.servicing?(op.clock===0?say('靠近中','Approach'):op.atBase?say('投放中','Dropping'):say('登机中','Boarding')):
   op.canService?(op.atBase?say('投放','Deploy'):say('接人','Lift')):op.cooldown>0?(Math.ceil(op.cooldown*10)/10).toFixed(1)+' s':
   locks.length?say('齐射','Salvo')+' ×'+locks.length:op.operation?(op.atBase?say('投放','Deploy'):say('接人','Lift')):say('齐射','Salvo');
  action.textContent=(touch()?'':'F　')+label;
  action.disabled=!ready||op.servicing;action.dataset.rescue=String(op.canService);
  vitals();
  const t=op.target;
  beacon.hidden=battle&&op.range<116||op.servicing||!op.operation&&locks.length>0;
  if(!beacon.hidden){
   const y=op.operation?sites[op.atBase?2:op.team].y:deckY(t.x,t.z);
   pos.set(t.x,y+10,t.z).applyMatrix4(camera.matrixWorldInverse);
   if(pos.z>=-.1){pos.x=pos.x>=0?2:-2;pos.y=0}
   else pos.applyMatrix4(camera.projectionMatrix);
   const x=clamp(pos.x,-.83,.83),z=clamp(pos.y,-.32,.58);
   beacon.style.left=50+x*50+'%';beacon.style.top=50-z*50+'%';
   beacon.querySelector('span')!.textContent=meters;
   beacon.querySelector('i')!.style.transform='rotate('+(Math.abs(x-pos.x)>.05?Math.sign(pos.x)*90:z>pos.y?180:0)+'deg)'
  }
  let n=0;
  for(const e of op.enemies){
   const q=e.root.position;
   pos.copy(q);pos.y+=5;pos.project(camera);
   if(pos.z>1||pos.z< -1||Math.abs(pos.y)>.96||Math.abs(pos.x)>.99)continue;
   const a=marks[n++];
   a.hidden=false;a.style.left=50+pos.x*50+'%';a.style.top=50-pos.y*50+'%';
   a.className=locks.includes(e)?'locked':'hostile'
  }
  for(;n<marks.length;n++)marks[n].hidden=true
 }
 function finish(){
  const win=op.stage==='won';
  result.hidden=false;
  result.querySelector('h1')!.textContent=win?tasks.won[0]:op.integrity>0?say('先锋号被击落','Vanguard down'):say('货场失守','Terminal overrun');
  result.querySelector('p')!.textContent=say('接回小组 ','Teams rescued ')+op.delivered+'/6　·　'+say('击毁 ','Kills ')+op.combat.kills+'　·　'+say('货场 ','Freight ')+Math.ceil(op.integrity/2.4)+'%';
  el('again').textContent=!win&&op.delivered===6?say('重试防守','Retry defense'):say('重飞本关','Fly again')
 }
 function render(camera:T.PerspectiveCamera,dt:number,h:number,direct:boolean){
  const win=op.stage==='won';
  if(op.ended){
   if(endTime===0){hud.hidden=true;battleAudio.flight(0,false);battleAudio.play(win?'capture':'explosion',p)}
   endTime+=dt;
   if(win){
    convoy.position.x=Math.min(523,endTime*26);
    const x=clamp(-267+convoy.position.x,-223,110);
    camera.position.set(x+51,97+Math.min(endTime,24)*.32,61);
    camera.lookAt(x,66,0)
   }
   if(result.hidden&&endTime>(win?7:.55))finish()
  }else{
   // Direct the stock chase view during hover and lift. Steering and other views stay manual.
   const building=op.stage==='bridgehead'&&op.range<48;
   const hold=op.stage==='defend'&&op.range<95;
   const lift=op.servicing;
   const near=op.range<(op.operation?91:140)&&p.speed<24;
   const blend=direct&&(hold||building||near||lift)?1:0;
   if(blend){
    if(building||hold&&op.squads[1].built<1){
     const i=building?0:1;
     const m=op.squads[i].men[1].root.position;
     if(i===0){
      eye.set(m.x+19,77,7);focus.set(m.x-8,65,0)
     }else{
      eye.set(m.x-16,81,m.z+14);focus.set(m.x+4,66,m.z+2)
     }
    }else if(hold){
     eye.set(407,236,-78);focus.set(281,66,36)
    }else if(lift&&op.range<18&&p.y-deckY(p.x,p.z)<40){
     const s=sites[op.atBase?2:op.team];
     if(!op.atBase&&op.team===1)eye.set(s.x-18,s.y+18,s.z-24);
     else eye.set(s.x+(op.atBase?15:22),s.y+19,s.z+(op.atBase?28:23));focus.set(s.x,s.y+7,s.z)
    }else{
     const q=op.target;
     const base=op.operation?sites[op.atBase?2:op.team].y:deckY(q.x,q.z);
     const r=clamp(op.range*.56,29,72);
     eye.set(p.x-Math.sin(p.yaw)*r,p.y+r*.95,p.z+Math.cos(p.yaw)*r);
     eye.y=Math.max(eye.y,deckY(eye.x,eye.z)+23);
     focus.set(q.x*.63+p.x*.37,base*.66+p.y*.34,q.z*.63+p.z*.37)
    }
   }
   camMix+=(blend-camMix)*(1-Math.exp(-dt*(blend?3:6)));
   if(camMix>.002){
    shot.position.copy(eye);shot.lookAt(focus);
    camera.position.lerp(eye,camMix);camera.quaternion.slerp(shot.quaternion,camMix)
   }
  }
  camera.updateMatrixWorld();
  art(camera,h);
  if(!op.ended){
   el('warning').style.opacity=String(op.flash*2.5);
   overlayTime-=dt;
   if(overlayTime<=0){readout(camera);overlayTime=.045}
  }
 }
 function tick(dt:number){
  battleAudio.listener(p.x,p.z);
  for(let left=dt;left>0;left-=1/60)op.tick(Math.min(1/60,left))
 }
 return {op,render,tick,chart,paint}
}
