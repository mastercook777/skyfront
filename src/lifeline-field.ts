import * as T from 'three';
import {useScenario,walkable,groundY,type Point} from './map';
import {corridor,rally,hub,contact,dist} from './lifeline-map';
import {Director,type Valley,retakeWindow,showRepair} from './lifeline-director';
import {TITLE,HUB,FIELD,current,persist,victory,checkpoint,type Save} from './lifeline-save';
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
export class LifelineField{
 readonly save:Save;
 readonly replay:boolean;
 readonly launch:boolean;
 private stage:ReturnType<typeof checkpoint>;
 director!:Director;
 private hud=document.createElement('section');
 private target=document.createElement('div');
 private end=document.createElement('div');
 private finalTime=0;
 private called='';
 private until=0;
 private lastHint='';
 private ring=new T.Mesh(new T.RingGeometry(4.22,4.4,80),new T.MeshBasicMaterial({color:0x7cfcf5,transparent:true,opacity:.87,side:T.DoubleSide}));
 readonly animate:ReturnType<typeof buildCorridor>;
 constructor(private scope:SceneScope,scene:T.Scene,private game:HTMLElement,route:URL,readonly valley?:Valley){
  const s=current();if(!s||!['launch','field','home'].includes(s.step))throw Error('No active deployment');
  this.save=s;this.replay=s.step==='home';
  this.launch=s.step==='launch'||route.searchParams.has('replay');
  this.stage=this.replay?(route.searchParams.has('retry')?checkpoint('hold',s.report):checkpoint()):s.safe;
  if(valley){
   const map=valley.build(scene);
   scope.own(useScenario(map.field));
   this.animate=(dt,travel=0)=>map.update(dt,travel,this.director?.rescued??0);
  }else{scope.own(useScenario(corridor));this.animate=buildCorridor(scene);}
  this.ring.rotation.x=-Math.PI/2;scene.add(this.ring);
  this.hud.id='life-hud';this.target.id='life-pin';this.end.id='life-end';this.end.hidden=true;
  this.hud.innerHTML='<b></b><strong></strong><small></small><div></div>';
  game.append(this.hud,this.target,this.end);game.dataset.lifeline='true';
  game.querySelector('#missionConfirm p')!.textContent=this.replay?'End this historical flight?':'Withdraw? Continue from the start of this phase.';
  scope.own(()=>{this.ring.geometry.dispose();this.ring.material.dispose();});
 }
 start(army:Army,combat:Combat,territory:Territory,pilot:Point){
  this.director=new Director(army,combat,territory,this.stage,p=>{
   this.stage=p;if(!this.replay)persist({...this.save,step:'field',safe:p});
  },this.valley);
  if(!this.replay)persist({...this.save,step:'field',safe:this.stage});
  if(this.valley)Object.assign(pilot,this.stage.phase==='arrival'?this.valley.west:this.stage.phase==='hold'||this.director.second?hub:this.valley.contact);
  else Object.assign(pilot,{x:this.stage.phase==='arrival'?-54:this.stage.phase==='intervention'?-32:this.stage.phase==='airlift'?-34:-5,z:0});
  this.game.querySelector('#returnTitle')!.textContent=this.replay?'END REPLAY ›':'WITHDRAW TO TITLE ›';
 }
 exit(){transitionTo(this.replay?HUB:TITLE);}
 canLoad(p:Point){if(this.valley)return this.director.waiting.some(u=>dist(p,u.root.position)<=3.1);return dist(p,rally)<=3.1&&['airlift','hold'].includes(this.director.phase);}
 canDrop(p:Point){return dist(p,hub)<=4.4&&walkable(p.x,p.z);}
 get frozen(){return !this.end.hidden;}
 get half(){return this.director?.phase==='arrival'?27:this.director?.phase==='intervention'?21:24;}
 update(p:Point,form:number,army:Army,combat:Combat,camera:T.Camera,clear:()=>void){
  const d=this.director;
  if(this.frozen)return;
  if(d.outcome!=='playing'){
   clear();battleAudio.flight(0,false,0);this.ring.visible=false;
   this.hud.textContent='';this.game.dataset.final=d.outcome;this.end.hidden=false;
   for(const child of this.game.children)if(child instanceof HTMLElement&&child!==this.end)child.inert=true;
   menuPad(this.scope,this.end);
   if(d.outcome==='lost'){
    this.end.innerHTML='<article><small>01 / SIGNAL LOST</small><h1>Hub overrun</h1><p>The hub was overrun or cut off without infantry for '+retakeWindow+' seconds. Fly in fresh infantry to retake the terminal.</p><button>RETRY PHASE</button> <button>RESTART MISSION</button> <button data-back>WITHDRAW</button></article>';
    const [retry,restart,quit]=this.end.querySelectorAll('button');
    retry.focus();retry.onclick=()=>transitionTo(FIELD+(this.replay?'&retry=hold':''));
    restart.onclick=()=>{if(!this.replay)persist({...this.save,step:'field',safe:checkpoint()});transitionTo(FIELD);};quit.onclick=()=>this.exit();
   }else{
    const result=this.replay?this.save:victory({...this.save,step:'field',safe:this.stage},d.stats);
    if(!this.replay)persist(result);
    this.end.innerHTML='<aside><b>ROSE &nbsp; / &nbsp; 072</b><p>First convoy across Red Span. They’re waving at you, Ash.</p></aside><button data-back>SKIP ›</button>';
    const skip=this.end.querySelector('button')!;
    skip.disabled=true;
    this.scope.later(()=>{skip.disabled=false;skip.focus();},750);
    skip.onclick=()=>report(this.end,result,this.replay,d.stats);
   }
   return;
  }
  const cargo=army.cargo.length,foes=d.threats.sort((a,b)=>dist(a.root.position,p)-dist(b.root.position,p));
  const phase=d.phase,hold=phase==='hold',touch=this.game.dataset.layout==='touch',pad=this.game.dataset.gamepad==='true';
  const [move,transform,salvo,load,drop]=pad?['LS','LB','RT','B','A']:touch?['Stick','Transform','Missile','Load','Drop']:['WASD','Space','F','C','E'];
  const lift=phase==='airlift'||hold&&!d.garrison&&(!foes.length||cargo>0||!d.post.threatened&&d.post.owner!=='blue');
  let goal:Point=hub,title='',hint='',danger=false;
  if(this.valley){
   const takeoff=transform+'  /  Take off';
   const attack=form<.5?transform+'  /  Land for auto fire     '+salvo+'  /  Salvo':'Auto fire  ·  Hold '+salvo+' to lock, release to fire';
   if(phase==='arrival'){
    goal=this.valley.contact;title='Reach the west approach';hint=move+'  /  Fly east to Red Span';
   }else if(phase==='intervention'||phase==='airlift'&&foes.length||hold&&foes.length&&!cargo&&!d.waiting.length){
    danger=true;goal=foes[0]?.root.position??hub;
    title=(hold?['Red Span','Kiln road','Two fronts','Heavy armor'][d.wave-1]:phase==='airlift'?'Clear the crash site':'Protect the convoy')+'  ·  '+foes.length+' hostile'+(foes.length===1?'':'s');
    hint=form<.5&&!walkable(p.x,p.z)?'Find level ground  ·  '+salvo+'  /  Salvo':attack;
   }else if(d.waiting.length&&(!cargo||dist(p,d.pad)<4)){
    goal=d.waiting[0].root.position;
    title=(hold?'West reserve':d.second?'Fallen Wing':'Highwatch')+'  ·  '+d.waiting.length+' stranded';
    hint=form>.05?takeoff:load+'  /  Hold to load  ·  '+cargo+' aboard';
   }else if(cargo){
    title=this.canDrop(p)?'Drop infantry now':'Return to East Freight';
    hint=form>.05?takeoff:drop+'  /  Drop inside the cyan ring  ·  '+cargo+' aboard';
   }else{
    title=d.post.owner==='blue'?'Linking East Freight  ·  '+Math.floor(d.post.supplyTime/12*100)+'%':'Securing East Freight  ·  '+Math.max(0,Math.floor(d.post.progress*100))+'%';
    hint=d.rescued+' / 6 rescued  ·  Keep infantry in the ring';
   }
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
  if(combat.hp<=0)hint='Downed  ·  Redeploying '+(this.valley&&d.linked?'at the hub':'west')+' in '+(this.game.querySelector('#respawnHud b')?.textContent||'7')+' s';else if(showRepair(hold,d.linked,this.valley?!!cargo||!!d.waiting.length:lift,combat.hp))hint='Repair at the hub  ·  '+salvo+' / Missiles';
  if(d.lost>0&&!cargo){
   title='RETAKE HUB  ·  '+Math.ceil(retakeWindow-d.lost)+' s   /   '+(this.valley?d.waiting.length?'West reserve':d.garrison?'Clear hostiles':'Secure yard':lift?'Collect infantry':'Clear hostiles');
  }
  let cue=phase as string,call=calls[phase];
  if(this.valley){
   if(phase==='airlift'){
    cue+=foes.length?'ambush':cargo?'home'+d.second:d.waiting.length?'pickup'+d.second:'fort'+d.second;
    call=foes.length?'Fallen Wing is down. Clear the roadblock by the smoke.':
     cargo?'East Freight needs those rifles. Bring them back alive.':
     d.waiting.length?d.second?'The slide cut the road. Pick up the crew behind the wreck.':'The viaduct is out. Get our people off Highwatch.':
     d.second?'West barricades up. We have the bridge covered.':'Infantry deploying. Hold the yard.';
   }else if(hold){
    cue+=d.wave;
    call=['Column on Red Span. Hold the west barricade!','Armor coming up the mill road, south of the yard.','Both roads! Cover the infantry.','Heavy tanks on both approaches. Last push!'][d.wave-1];
   }
  }
  if(cue!==this.called){this.called=cue;this.until=d.elapsed+5;battleAudio.play('capture',p,.32);}
  this.game.dataset.phase=phase;
  const range=dist(goal,p),q=new T.Vector3(goal.x,groundY(goal.x,goal.z)+1.4,goal.z).project(camera);
  const label=(range<3?'◆ ':['→','↘','↓','↙','←','↖','↑','↗'][(Math.round(Math.atan2(goal.z-p.z,goal.x-p.x)*4/Math.PI)+8)%8]+' ')+Math.round(range)+' m';
  this.target.style.left=T.MathUtils.clamp(50+q.x*50,14,85)+'%';
  this.target.style.top=T.MathUtils.clamp(50-q.y*50,30,72)+'%';
  this.target.style.visibility=range<4&&danger?'hidden':'visible';this.target.textContent=label;this.target.dataset.danger=String(danger);
  this.ring.visible=!danger;this.ring.position.set(goal.x,groundY(goal.x,goal.z)+.16,goal.z);
  const next=[phase.replace('hold','hold the line')+(hold?'  /  '+d.wave+' OF '+d.waves:'')+'    ·    '+Math.ceil(combat.hp)+' HP',title,hint,
   d.lost?this.valley&&!d.garrison?'ROSE   /   Bring reserves from the convoy!':'ROSE   /   The line is down! Get infantry back in.':d.elapsed<this.until?'ROSE   /   '+call:''];
  if(next.join()!==this.lastHint){this.lastHint=next.join();next.forEach((v,i)=>this.hud.children[i].textContent=v);this.hud.dataset.alert=String(d.lost>0);}
 }
 finale(dt:number,camera:T.PerspectiveCamera){
  if(this.director.outcome!=='won'||this.end.querySelector('article'))return false;
  this.finalTime+=dt;const x=Math.min(50,this.finalTime*5.68);
  this.animate(dt,x);const cx=this.valley?(x*10.6-583)/6:x*.73-21;
  camera.position.set(cx+12,18,31);camera.lookAt(cx,0,0);
  if(this.finalTime>=8.8)this.end.querySelector('button')?.click();
  return true;
 }
}
