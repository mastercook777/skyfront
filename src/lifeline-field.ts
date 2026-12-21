import {styleSkip} from './sortie-skip';
import * as T from 'three';
import {useScenario,walkable,groundY,type Point} from './map';
import {corridor,rally,hub,contact,dist} from './lifeline-map';
import {Director,type Valley,retakeWindow,showRepair} from './lifeline-director';
import {valleyChinese as zh,radioCut,TITLE,HUB,FIELD,current,persist,victory,checkpoint,type Save} from './lifeline-save';
import {buildCorridor} from './lifeline-world';
import {report} from './lifeline-story';
import {menuPad} from './lifeline-pad';
import {transitionTo} from './scene-transit';
import type {Army} from './army';
import type {Combat} from './combat';
import type {Territory} from './territory';
import type {SceneScope} from './scene-scope';
import {battleAudio} from './audio';
import './lifeline.css';

export const calls={
 arrival:'Ash, reach the west approach. Look for the red towers.',
 intervention:'Break their armor before it reaches the trucks.',
 airlift:'Get infantry across Red Span. Secure the freight terminal.',
 hold:'They’re coming down the valley. Keep the road open!'
};
// A replay has no durable checkpoint. Carry only its own phase tally
// across a retry, never the first clear's full mission report.
let replayRetry:Save['safe']|undefined;
export class LifelineField{
 readonly save:Save;
 readonly replay:boolean;
 private stage:ReturnType<typeof checkpoint>;
 director!:Director;
 readonly radio?:InstanceType<Valley['ValleyComms']>;
 readonly feed?:InstanceType<Valley["RescueFeed"]>;
 readonly focus?:InstanceType<Valley["FlightFocus"]>;
 private instruments?:ReturnType<Valley['flightHud']>;
 private hud=document.createElement('section');
 private target=document.createElement('div');
 private end=document.createElement('div');
 private finalTime=0;
 private approach?:ReturnType<Valley['approach']>;
 private called='';
 private until=0;
 private lastHint='';
 private tracked?:Point;
 private ring=new T.Mesh(new T.RingGeometry(4.22,4.4,80),new T.MeshBasicMaterial({color:0x7cfcf5,transparent:true,opacity:.87,side:T.DoubleSide}));
 readonly animate:ReturnType<typeof buildCorridor>;
 constructor(private scope:SceneScope,scene:T.Scene,private game:HTMLElement,route:URL,readonly valley?:Valley){
  const s=current();if(!s||!['launch','field','home'].includes(s.step))throw Error('No active deployment');
  this.save=s;this.replay=s.step==='home';
  this.stage=this.replay?(route.searchParams.has('retry')&&replayRetry?replayRetry:checkpoint()):s.safe;
  replayRetry=undefined;
  if(valley){
   this.instruments=valley.flightHud(game,scope,this.target,this.hud,scene);
   this.focus=new valley.FlightFocus();
   const map=valley.build(scene);
   if(radioCut){game.dataset.radioCut='P05-R5';this.radio=new valley.ValleyComms(game,scope);}
   this.feed=new valley.RescueFeed(scope,scene,game,this.radio);
   scope.own(useScenario(map.field));
   this.animate=(dt,travel=0)=>map.update(dt,travel,this.director);
  }else{scope.own(useScenario(corridor));this.animate=buildCorridor(scene);}
  this.ring.rotation.x=-Math.PI/2;scene.add(this.ring);
  this.hud.id='life-hud';this.target.id='life-pin';this.end.id='life-end';this.end.hidden=true;
  this.hud.innerHTML='<b></b><strong></strong><small></small><div></div>';
  game.append(this.hud,this.target,this.end);game.dataset.lifeline='true';
  game.querySelector('#missionConfirm p')!.textContent=this.replay
   ?(zh?'结束回放并返回远行者号？':'End replay and return to Wayfarer?')
   :(zh?'返回标题画面？下次从最近的检查点继续。':'Return to Title? You can resume from the last checkpoint.');
  scope.own(()=>{this.ring.geometry.dispose();this.ring.material.dispose();});
 }
 start(army:Army,combat:Combat,territory:Territory,pilot:Point){
  // Decode the first-clear artwork while the convoy is still in the field.
  for(const file of ['cast-v2/pilot-ink.png','sortie/sky-hd.webp']){
   const picture=this.scope.image(new Image());picture.fetchPriority='low';
   picture.src=import.meta.env.BASE_URL+'op/'+file;
   void picture.decode().catch(()=>{});
  }
  this.radio?.reset();this.focus?.reset();this.tracked=undefined;
  this.director=new Director(army,combat,territory,this.stage,p=>{
   this.stage=p;if(!this.replay)persist({...this.save,step:'field',safe:p});
  },this.valley);
  if(!this.replay)persist({...this.save,step:'field',safe:this.stage});
  if(this.valley)Object.assign(pilot,this.stage.phase==='arrival'?this.valley.west:this.stage.phase==='hold'||this.director.second?hub:this.valley.contact);
  else Object.assign(pilot,{x:this.stage.phase==='arrival'?-54:this.stage.phase==='intervention'?-32:this.stage.phase==='airlift'?-34:-5,z:0});
  this.game.querySelector('#returnTitle')!.textContent=this.replay?(zh?'结束回放 ›':'END REPLAY ›'):(zh?'撤出并返回标题 ›':'WITHDRAW TO TITLE ›');
 }
 exit(){transitionTo(this.replay?HUB:TITLE);}
 canLoad(p:Point){if(this.valley)return !this.director.battle?.locked&&this.director.waiting.some(u=>dist(p,u.root.position)<=3.1);return dist(p,rally)<=3.1&&['airlift','hold'].includes(this.director.phase);}
 canDrop(p:Point){return dist(p,hub)<=4.4&&walkable(p.x,p.z);}
 get frozen(){return !this.end.hidden;}
 get half(){return this.director?.phase==='arrival'?27:this.director?.phase==='intervention'?21:24;}
 update(p:Point&{vx?:number;vz?:number},form:number,army:Army,combat:Combat,camera:T.Camera,clear:()=>void,plane?:T.Group){
  const d=this.director;
  if(this.frozen)return;
  const linking=this.radio?.holdWreck(d,p,combat.hp);
  if(combat.hp>0&&!linking&&this.feed?.begin(d)){
   this.ring.visible=false;this.instruments?.hide();clear();return;
  }
  if(d.outcome!=='playing'){
   this.radio?.stop();
   clear();battleAudio.flight(0,false,0);this.ring.visible=false;this.instruments?.hide();
   this.hud.textContent='';this.game.dataset.final=d.outcome;this.end.hidden=false;
   for(const child of this.game.children)if(child instanceof HTMLElement&&child!==this.end)child.inert=true;
   menuPad(this.scope,this.end);
   if(d.outcome==='lost'){
    this.end.innerHTML='<article><small>01 / SIGNAL LOST</small><h1>Hub overrun</h1><p>The hub was overrun or cut off without infantry for '+retakeWindow+' seconds. Fly in fresh infantry to retake the terminal.</p><button>RETRY PHASE</button> <button>RESTART MISSION</button> <button data-back>WITHDRAW</button></article>';
    if(zh)this.end.innerHTML='<article><small>01 / 通信中断</small><h1>货站失守</h1><p>接应西岸后卫班，在货站圈内恢复驻防。</p><button>重试此阶段</button> <button>重新开始</button> <button data-back>撤出</button></article>';
    const [retry,restart,quit]=this.end.querySelectorAll('button');
    retry.closest('article')!.classList.add('signal-lost');
    retry.classList.add('mission-action');
    battleAudio.play('capture',p,.33,.65);
    retry.focus();retry.onclick=()=>{
     if(this.replay)replayRetry=this.stage;
     transitionTo(FIELD+(this.replay?'&retry=hold':''));
    };
    restart.onclick=()=>{if(!this.replay)persist({...this.save,step:'field',safe:checkpoint()});transitionTo(FIELD);};quit.onclick=()=>this.exit();
   }else{
    const result=this.replay?this.save:victory({...this.save,step:'field',safe:this.stage},d.stats);
    if(!this.replay)persist(result);
    if(this.valley){
     if(plane)this.approach=this.valley.approach(camera,plane,form,p.vx,p.vz);
     this.end.dataset.crossing=this.approach?'follow':'cut';
     for(const u of army.units)if(u.bar.parent)u.bar.parent.visible=false;
    }
    this.end.innerHTML='<aside><b>ROSE &nbsp; / &nbsp; 072</b><p>First convoy across Red Span. They’re waving at you, Ash.</p></aside><button data-back>SKIP ›</button>';
    if(zh)this.end.innerHTML='<aside><b>罗丝 &nbsp; / &nbsp; 072</b><p>头车已经过桥了。阿什，他们在向你挥手。</p></aside><button data-back>跳过 ›</button>';
    const skip=this.end.querySelector('button')!;
    styleSkip(skip,zh,'Skip crossing');skip.disabled=true;
    this.scope.later(()=>{skip.disabled=false;skip.focus();},750);
    skip.onclick=()=>{this.radio?.stop();battleAudio.play('capture',p,.56,1.15);report(this.end,result,this.replay,d.stats);};
   }
   return;
  }
  const cargo=army.cargo.length,foes=d.threats.sort((a,b)=>dist(a.root.position,p)-dist(b.root.position,p));
  const phase=d.phase,hold=phase==='hold',touch=this.game.dataset.layout==='touch',pad=this.game.dataset.gamepad==='true';
  const [move,transform,salvo,load,drop]=pad?['LS','LB','RT','B','A']:touch?['Stick','Transform','Missile','Load','Drop']:['WASD','Space','F','C','E'];
  const lift=phase==='airlift'||hold&&!d.garrison&&(!foes.length||cargo>0||!d.post.threatened&&d.post.owner!=='blue');
  let goal:Point=hub,title='',hint='',danger=false;
  const order=this.valley?.orders(d,p,form,cargo,zh&&touch&&!pad?['摇杆','变形','导弹','装载','投放']:[move,transform,salvo,load,drop],this.canDrop(p),this.tracked);
  if(order){
   // Keep the aircraft and controls live during the check-in. Reveal
   // the new objective with its distress signal, not ahead of the insert.
   if(linking)Object.assign(order,{goal:hub,mark:'defend',cue:'online',radio:'',
    title:zh?'东货站已上线':'East Freight online',hint:'',danger:false});
   ({goal,title,hint,danger}=order);
   this.tracked=order.mark==='attack'?goal:undefined;
  }else if(phase==='arrival'){
   goal=contact;title='Reach the west approach';hint=move+'  /  Fly east to Red Span';
  }else if(lift){
   const near=dist(p,hub)<=4.4&&walkable(p.x,p.z);
   if(d.garrison){
    title=d.post.owner==='blue'?'Linking the terminal  ·  '+Math.floor(d.post.supplyTime/12*100)+'%':'Securing the terminal  ·  '+Math.max(0,Math.floor(d.post.progress*100))+'%';
    hint='Keep infantry inside the ring';
   }else if(cargo){
    title=near?'Drop infantry now':'Deliver infantry to the hub';
    hint=form>.05?transform+'  /  Take off':drop+'  /  Drop inside the cyan ring  ·  '+cargo+' aboard';
   }else{
    goal=rally;title='Collect infantry at the west pad';
    hint=form>.05?transform+'  /  Take off':load+'  /  Hold over infantry to load';
   }
  }else{
   goal=foes[0]?.root.position??hub;danger=!!foes.length;
   title=foes.length?(hold?'Defend the terminal':'Clear the bridgehead')+'  ·  '+foes.length+' hostile'+(foes.length>1?'s':''):'Restoring supply  ·  '+Math.floor(d.post.supplyTime/12*100)+'%';
   hint=form<.5?transform+'  /  Land for auto fire     '+salvo+'  /  Salvo':'Auto fire  ·  Hold '+salvo+' to lock, release to fire';
  }
  if(combat.hp<=0)hint=zh?'机体受损  ·  正在重新出击':'Downed  ·  Redeploying '+(this.valley&&d.linked?'at the hub':'west')+' in '+(this.game.querySelector('#respawnHud b')?.textContent||'7')+' s';else if(!d.battle&&showRepair(hold,d.linked,this.valley?!!cargo||!!d.waiting.length:lift,combat.hp))hint='Repair at the hub  ·  '+salvo+' / Missiles';
  if(d.lost>0&&!cargo){
   title=zh?'夺回货站  ·  '+Math.ceil(retakeWindow-d.lost)+' 秒  /  '+(d.waiting.length?'接应后卫班':'清除敌军'):'RETAKE HUB  ·  '+Math.ceil(retakeWindow-d.lost)+' s   /   '+(this.valley?d.waiting.length?'West reserve':d.garrison?'Clear hostiles':'Secure yard':lift?'Collect infantry':'Clear hostiles');
  }
  const cue=order?.cue??phase,call=order?.radio??('ROSE   /   '+calls[phase]);
  if(cue!==this.called){this.called=cue;this.until=d.elapsed+5;battleAudio.play('capture',p,.32,order?.danger ? .78 : 1);}
  this.game.dataset.phase=phase;
  if(!order){
  const range=dist(goal,p),q=new T.Vector3(goal.x,groundY(goal.x,goal.z)+1.4,goal.z).project(camera);
  const label=(range<3?'◆ ':['→','↘','↓','↙','←','↖','↑','↗'][(Math.round(Math.atan2(goal.z-p.z,goal.x-p.x)*4/Math.PI)+8)%8]+' ')+Math.round(range)+' m';
  this.target.style.left=T.MathUtils.clamp(50+q.x*50,14,85)+'%';
  this.target.style.top=T.MathUtils.clamp(50-q.y*50,30,72)+'%';
  this.target.style.visibility=range<4&&(danger||!!this.valley&&!cargo&&!d.waiting.length)?'hidden':'visible';this.target.textContent=label;this.target.dataset.danger=String(danger);
  }
  this.ring.visible=!this.valley&&!danger;
  this.ring.position.set(goal.x,groundY(goal.x,goal.z)+.16,goal.z);
  const phaseTitle=d.battle?.escort?(zh?'车队护航':'CONVOY'):zh?({arrival:'驰援',intervention:'解围',airlift:'空运救援',hold:'守住防线'})[phase]:phase.replace('hold','hold the line');
  const next=[phaseTitle+(hold&&!d.battle?.escort?'  /  '+d.wave+(zh?' / ':' OF ')+d.waves:'')+(this.instruments?'':'    ·    '+Math.ceil(combat.hp)+' HP'),title,hint,
   d.lost?zh?'罗丝  /  据点失联！恢复驻防，打通补给。':this.valley&&!d.garrison?'ROSE   /   Bring reserves from the convoy!':'ROSE   /   The line is down! Get infantry back in.':d.elapsed<this.until?call:''];
  if(this.instruments&&order){
   if(this.radio){
    // The voiced scenes replace the old parallel text exchange. Keep
    // live tactical warnings, but never repeat a stale caption afterwards.
    const spoken=this.radio.field(d,p,cargo,army.capacity,combat.hp);
    if(!d.lost&&['convoy','guns','ridge','wreck','evac','home','stand1','exit'].includes(cue))next[3]='';
    if(spoken){next[3]=spoken;this.until=0;}
   }
   if(!next[3]&&d.rolling>0)next[3]=zh?'东货站  /  坦克出库，侧翼交给我们。':'EAST FREIGHT  /  Tank rolling out. We’ve got your flank.';
   this.instruments.update(d,combat,form,cargo,army.capacity,next[3],combat.hp>0&&combat.hp<combat.maxHp&&dist(p,hub)<7&&(d.linked||d.battle?.beat==='relay'&&d.garrison),
    {...order,title:next[1],hint:next[2]},p,camera);
   next[3]='';
  }
  if(next.join()!==this.lastHint){this.lastHint=next.join();next.forEach((v,i)=>this.hud.children[i].textContent=v);this.hud.dataset.alert=String(d.lost>0);}
 }
 finale(dt:number,camera:T.PerspectiveCamera,fly?:(shot:ReturnType<Valley['crossingShot']>)=>void){
  if(this.director.outcome!=='won'||this.end.querySelector('article'))return false;
  this.finalTime+=dt;this.radio?.finale(this.finalTime);
  if(this.valley){
   const shot=this.valley.crossingShot(this.finalTime,camera.aspect,this.approach);
   this.end.style.setProperty('--close',String(shot.fade));
   if(shot.hold)return false;
   this.animate(dt,shot.travel);
   camera.near=4;camera.fov=shot.fov;camera.updateProjectionMatrix();
   camera.position.set(...shot.eye);camera.lookAt(...shot.target);
   fly?.(shot);
   if(this.finalTime>=this.valley.crossingDuration)this.end.querySelector('button')?.click();
   return true;
  }
  const x=Math.min(50,this.finalTime*5.68),cx=x*.73-21;
  this.animate(dt,x);
  camera.position.set(cx+12,18,31);camera.lookAt(cx,0,0);
  if(this.finalTime>=8.8)this.end.querySelector('button')?.click();
  return true;
 }
}
