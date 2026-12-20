import * as T from 'three';
import {Army,unitCatalog,type Soldier,type Card} from '../army';
import {Combat,type Enemy} from '../combat';
import {aimUnit,updateUnitVisual} from '../unit-art';
import {battleAudio} from '../audio';
import {useScenario,walkable,type Point} from '../map';
import {ground,clamp,reach} from './land';
import {wrap,type Control,type Ship,advance} from './flight';

export const sites=[
 {x:-448,z:-319,y:199,name:'Highwatch'},
 {x:194,z:-533,y:18,name:'Fallen Wing'},
 {x:320,z:0,y:64.12,name:'East Freight'}
];
export const post=sites[2];
export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
export const deckY=(x:number,z:number)=>Math.abs(z)<10&&Math.abs(x)<419?64.12:Math.max(0,ground(x,z))+(x>215&&x<430&&z>=-110&&z<41?.56:0);
export const field={
 fieldBounds:{x:reach,z:reach},
 water:(x:number,z:number)=>deckY(x,z)<=0,
 clear:(x:number,z:number)=>Math.hypot(x,z)<reach&&deckY(x,z)>0&&
  (sites.some(s=>distance(s,{x,z})<12)||Math.abs(z)<9&&Math.abs(x)<422||
   (x>250&&x<332&&z>-500&&z<-442)||(x>=340&&x<=437&&z>=0&&z<=275)),
 altitude:(x:number,z:number,h:number)=>deckY(x,z)+h
};
type Role=Card['id'];
const card=(role:Role)=>unitCatalog.find(c=>c.id===role)!;
type Front='bridge'|'south'|'ambush';
type Order={front:Front;path:Point[];pace:number};
type Squad={men:Soldier[];deployed:boolean;built:number};
export type Stage='convoy'|'radar'|'return1'|'bridgehead'|'wreck'|'survivors'|'return2'|'defend'|'won'|'lost';
export const cover=[
 [{x:245,z:-5.7},{x:242,z:0},{x:245,z:5.7}],
 [{x:355,z:22},{x:361,z:18},{x:367,z:14}]
];
const assaults: {delay:number;bridge:Role[];south:Role[]}[]=[
 {delay:7,bridge:['tank','infantry','infantry'],south:[]},
 {delay:8,bridge:[],south:['tank','rocket','aa','tank','infantry']},
 {delay:9,bridge:['tank','aa','heavyTank','infantry'],south:['tank','rocket','tank','aa']},
 {delay:10,bridge:['heavyTank','tank','aa','heavyTank','rocket'],south:['tank','heavyTank','aa','rocket','tank']}
];
const face=(u:Enemy|Soldier,p:T.Vector3)=>{
 const q=u.root.position;
 u.heading=Math.atan2(p.x-q.x,p.z-q.z);u.root.rotation.y=u.heading;
 aimUnit(u.root,p)
};
const follow=(u:Soldier|Enemy,p:Point,speed:number,dt:number)=>{
 const q=u.root.position,d=distance(q,p);
 if(d<.18)return true;
 u.heading=Math.atan2(p.x-q.x,p.z-q.z);
 u.root.rotation.y=u.heading;
 const k=Math.min(1,dt*speed/d);
 q.x+=(p.x-q.x)*k;q.z+=(p.z-q.z)*k;
 q.y=deckY(q.x,q.z);
 return k===1
};
export class Rescue {
 readonly army:Army;
 readonly combat:Combat;
 readonly squads:Squad[]=[];
 readonly orders=new Map<Enemy,Order>();
 private release=useScenario(field);
 stage:Stage='convoy';
 elapsed=0;wave=0;countdown=0;cooldown=0;integrity=240;
 pilot=false;servicing=false;clock=0;
 private landed=0;
 private launched=false;
 private pad=0;
 private wait=0;
 private firstPatrol=false;
 private bridgeWatch=0;
 private flashTime=0;
 private loss='';
 private strength=0;
 priority:'bridge'|'south'|null=null;
 private lastHp=0;
 constructor(scene:T.Scene,readonly plane:T.Group,readonly ship:Ship){
  this.army=new Army(scene,plane);
  this.army.auto.clear();
  this.combat=new Combat(scene,this.army.report);
  this.combat.incomingScale=.62;
  this.lastHp=this.combat.hp;
  for(const s of sites.slice(0,2)){
   const men:Soldier[]=[];
   for(let i=0;i<3;i++){
    const x=s.x+(i-1)*2.65,z=s.z+(i===1?-1:1);
    if(!this.army.spawnFormationUnit(card(i===2?'rocket':'infantry'),x,z,0))throw Error('Rescue site blocked');
    const u=this.army.units.at(-1)!;
    u.root.position.y=s.y;u.root.scale.setScalar(1.88);
    u.root.rotation.y=Math.PI*.2;u.trainingWait=true;men.push(u)
   }
   this.squads.push({men,deployed:false,built:0})
  }
  this.spawn('tank',-192,-3,'ambush');this.spawn('infantry',-205,3,'ambush');this.spawn('aa',-178,3,'ambush')
 }
 dispose(){this.combat.clear();this.army.reset();this.release()}
 private spawn(role:Role,x:number,z:number,front:Front,path:Point[]=[]){
  if(!this.combat.spawnUnit(card(role),x,z,0))throw Error('Route blocked '+x+' '+z);
  const e=this.combat.enemies.at(-1)!;
  e.root.scale.setScalar(role==='infantry'||role==='rocket'?1.95:2.25);
  e.root.position.y=front==='south'?ground(x,z)+1:deckY(x,z);
  this.orders.set(e,{front,path,pace:role==='heavyTank'?8:role==='tank'?10:11});
  return e
 }
 private attack(i:number){
  const attack=assaults[i];
  attack.bridge.forEach((r,j)=>{
   const z=j%2?3:-3;
   this.spawn(r,(i===0?146:57)-j*24,z,'bridge',[{x:299,z}])
  });
  attack.south.forEach((r,j)=>{
   const z=139+j*20;
   const x=z<157?417:417-(z-157)*45/68;
   this.spawn(r,x,z,'south',[...(z>157?[{x:417,z:157}]:[]),{x:407,z:65},{x:374,z:34},{x:347,z:0},{x:333,z:0}])
  });
  this.wave=i+1;this.launched=true;this.countdown=0
 }
 retryDefense(){
  if(this.stage!=='lost'||this.landed!==6)return;
  this.combat.reset();this.orders.clear();
  this.combat.incomingScale=.62;
  this.squads.forEach((s,i)=>{
   s.built=1;
   s.men.forEach((u,j)=>{
    const p=cover[i][j];u.root.visible=true;u.root.position.set(p.x,deckY(p.x,p.z),p.z);
    u.hp=u.card.hp;u.fall=u.cd=u.shield=0
   })
  });
  Object.assign(this.ship,{x:post.x,y:95,z:post.z,speed:0,vy:0,turn:0,pitch:0,bank:0,yaw:-Math.PI*.5,edge:false});
  this.integrity=240;this.stage='defend';this.wave=1;this.countdown=assaults[1].delay;
  this.firstPatrol=true;this.launched=false;this.wait=this.flashTime=this.strength=this.cooldown=this.elapsed=0;
  this.loss='';this.priority=null;this.lastHp=this.combat.hp
 }
 get ended(){return this.stage==='lost'||this.stage==='won'}
 get message(){return this.loss}
 get delivered(){return this.landed}
 get fires(){return this.strength}
 get flash(){return this.flashTime}
 get enemies(){return this.combat.enemies}
 get lifted(){return this.army.passengers.length}
 get atBase(){return this.stage==='return1'||this.stage==='return2'}
 get operation(){return this.atBase||this.stage==='radar'||this.stage==='survivors'}
 get team(){return this.stage==='radar'||this.stage==='return1'?0:1}
 get target():Point{
  if(this.operation)return sites[this.atBase?2:this.team];
  if(this.stage==='defend'||this.stage==='bridgehead')return post;
  return this.enemies.find(e=>this.orders.get(e)?.front==='ambush')?.root.position??post
 }
 get range(){return distance(this.ship,this.target)}
 get canService(){return this.operation&&this.range<=76&&!this.servicing}
 get locks(){
  const p=this.ship;
  return this.enemies.filter(e=>{
   const q=e.root.position;
   if(distance(p,q)>175||Math.abs(q.y-p.y)>220)return false;
   for(let i=1;i<10;i++){
    const a=i/10;
    if(ground(p.x+(q.x-p.x)*a,p.z+(q.z-p.z)*a)>p.y+(q.y+4-p.y)*a+2)return false
   }
   return true
  }).sort((a,b)=>{
   const weight=(e:Enemy)=>distance(p,e.root.position)-(this.orders.get(e)?.front===this.priority?240:0);
   return weight(a)-weight(b)
  }).slice(0,3)
 }
 navigate(){if(!this.ended&&!this.servicing&&!(this.stage==='bridgehead'&&this.range<22))this.pilot=!this.pilot}
 action(){
  if(this.ended||this.servicing)return;
  if(this.canService){
   this.servicing=true;this.pad=this.atBase?2:this.team;this.clock=0;this.pilot=false;return
  }
  const targets=this.locks;
  if(this.cooldown>0||!targets.length)return;
  const origin=()=>this.plane.position.clone();
  this.combat.salvo(origin(),Math.PI-this.ship.yaw,targets,origin,{targets:3,perTarget:2,damage:27},
   side=>new T.Vector3(side*3.6,-.68,-.6).applyQuaternion(this.plane.quaternion));
  this.cooldown=2.65;
 }
 get status(){return this.servicing?(this.clock>0?(this.atBase?'Deploying':'Boarding'):'Approach'):''}
 steer(c:Control,dt:number){
  const p=this.ship;
  if(this.ended)return;
  if(this.servicing){
   const t=sites[this.pad],d=distance(p,t);
   const move=Math.min(1,dt*32/Math.max(d,.001));
   p.x+=(t.x-p.x)*move;p.z+=(t.z-p.z)*move;
   const y=t.y+16+Math.min(39,d*.87);
   p.y=Math.max(deckY(p.x,p.z)+14,p.y+clamp(y-p.y,-73*dt,66*dt));
   p.bank*=Math.exp(-dt*6);p.pitch*=Math.exp(-dt*6);p.speed=0;p.vy=p.turn=0;
   return
  }
  if(c.turn||c.forward||c.lift||c.boost)this.pilot=false;
  if(this.pilot){
   const q=this.target,d=distance(p,q);
   const stop=this.operation?28:this.stage==='defend'||this.stage==='bridgehead'?10:67;
   const angle=wrap(Math.atan2(q.x-p.x,p.z-q.z)-p.yaw);
   const height=this.operation?sites[this.atBase?2:this.team].y+32:this.stage==='defend'||this.stage==='bridgehead'?111:deckY(q.x,q.z)+57;
   const cruise=d>stop+155;
   const aim=cruise?Math.max(height+42,212):height;
   c={turn:clamp(angle*2.4,-1,1),forward:Math.abs(angle)>.8?-.1:clamp((d-stop)/50),boost:false,lift:clamp((aim-p.y)*.048,-1,1)};
   if(d<stop+4){this.pilot=false;c.forward=-1}
  }
  advance(p,c,dt)
 }
 private transfer(dt:number){
  const p=this.ship,t=sites[this.pad],s=this.squads[this.team];
  if(distance(p,t)>.2||Math.abs(p.y-t.y-16)>.5)return;
  this.clock+=dt;
  if(!this.atBase){
   const i=this.lifted,u=s.men[i];
   if(u){
    const k=clamp((this.clock-i*.85)/.85);
    u.root.position.y=t.y+k*14;
    if(k<1)return;
    if(!this.army.pickup(u.root.position.x,u.root.position.z,true))throw Error('Passenger out of reach');
    battleAudio.play('deploy',p);return
   }
   this.stage=this.team===0?'return1':'return2'
  }else{
   if(this.lifted){
    if(!walkable(t.x,t.z)||!this.army.drop(t.x,t.z,true,15))return;
    for(const u of s.men)if(u.fall>0)u.root.position.y=t.y+u.fall;
    battleAudio.play('deploy',p)
   }
   if(s.men.some(u=>u.fall>0||u.carried))return;
   s.deployed=true;this.landed+=s.men.length;
   if(this.team===0){
    this.stage='bridgehead';this.countdown=assaults[0].delay
   }else{
    this.stage='defend';this.countdown=assaults[1].delay;this.launched=false;
    this.combat.restoreFullHealth()
   }
   battleAudio.play('capture',p)
  }
  this.servicing=false;this.clock=0
 }
 private defenders(dt:number){
  this.squads.forEach((s,i)=>{
   let set=true;
   for(const [j,u] of s.men.entries()){
    if(u.carried||u.hp<=0)continue;
    const q=u.root.position;
    if(u.fall>0){
     u.fall=Math.max(0,u.fall-dt*9);
     q.y=post.y+u.fall;
     if(!u.fall)battleAudio.play('land',post,.55);
     continue
    }
    if(!s.deployed)continue;
    if(!follow(u,cover[i][j],10,dt)){set=false;continue}
    const target=this.enemies.filter(e=>distance(e.root.position,q)<(u.card.id==='rocket'?94:75))
     .sort((a,b)=>distance(a.root.position,q)-distance(b.root.position,q))[0];
    u.cd=Math.max(0,u.cd-dt);
    if(target){
     const aim=target.root.position.clone();aim.y+=2;
     face(u,aim);
     if(!u.cd){
      this.combat.fireArmyWeapon(u,aim,false);
      this.combat.damageEnemy(target,u.card.damage*(u.card.id==='rocket'?1.65:1),u.card.id);
      u.cd=u.card.interval;this.strength++
     }
    }else u.root.rotation.y=i===0?-Math.PI/2:.76
   }
   if(s.deployed&&set)s.built=clamp(s.built+dt*.6)
  })
 }
 private opposition(dt:number){
  const p=this.ship;
  for(const e of this.enemies){
   const o=this.orders.get(e)!,q=e.root.position;
   const near=distance(p,q);
   e.cd=Math.max(0,e.cd-dt);
   const air=(e.card.id==='aa'||e.card.id==='rocket')&&near<121&&Math.abs(p.y-q.y)<184;
   const guard=this.army.units.filter(u=>u.hp>0&&u.fall===0&&!u.trainingWait&&distance(u.root.position,q)<54)
    .sort((a,b)=>distance(a.root.position,q)-distance(b.root.position,q))[0];
   const breach=o.front!=='ambush'&&distance(q,post)<46;
   if(air||guard||breach){
    const aim=air?this.plane.position.clone():guard?guard.root.position.clone().add(new T.Vector3(0,2,0)):new T.Vector3(post.x,post.y+1,post.z);
    face(e,aim);
    if(!e.cd){
     this.combat.fireArmyWeapon(e,aim,true);
     e.cd=e.card.interval;
     if(air)this.combat.damagePlayer(e.card.damage,false,e.card.id);
     else if(guard){
      const team=this.squads.find(s=>s.men.includes(guard))!;
      this.combat.damageFriend(guard,e.card.damage*(team.built>=1?.24:.48),e.card.id);
      if(guard.hp<=0){guard.root.visible=false;this.combat.blast(guard.root.position)}
     }else{this.integrity=Math.max(0,this.integrity-e.card.damage);this.flashTime=.3}
    }
    if(!air||o.front==='ambush')continue
   }
   if(o.path.length){
    if(follow(e,o.path[0],o.pace,dt))o.path.shift();
    q.y=o.front==='south'?ground(q.x,q.z)+1.05:64.12
   }
  }
 }
 tick(dt:number){
  if(this.ended)return;
  const c=this.combat;
  this.elapsed+=dt;this.cooldown=Math.max(0,this.cooldown-dt);
  this.flashTime=Math.max(0,this.flashTime-dt);
  c.fx.update(dt);
  if(this.servicing)this.transfer(dt);
  this.defenders(dt);this.opposition(dt);
  if(this.lastHp>c.hp)this.flashTime=.28;
  this.lastHp=c.hp;
  if(c.hp<=0||!this.integrity){
   this.loss=c.hp<=0?'Vanguard down':'Terminal overrun';this.stage='lost';
   this.servicing=this.pilot=false;return
  }
  if(distance(this.ship,post)<76)c.hp=Math.min(c.maxHp,c.hp+dt*3.5);
  const ambush=this.enemies.some(e=>this.orders.get(e)?.front==='ambush');
  if(this.stage==='convoy'&&!ambush){this.stage='radar';this.pilot=false}
  if(this.stage==='wreck'&&!ambush){this.stage='survivors';this.pilot=false}
  if(this.landed>=3&&!this.firstPatrol){
   this.countdown=Math.max(0,this.countdown-dt);
   if(!this.countdown){this.attack(0);this.firstPatrol=true}
  }
  if(this.stage==='bridgehead'&&this.squads[0].built===1)this.bridgeWatch+=dt;
  if(this.stage==='bridgehead'&&this.firstPatrol&&this.bridgeWatch>3.6&&
     (this.strength>=4||!this.enemies.length)){
   this.stage='wreck';this.pilot=false;
   this.spawn('aa',278,-476,'ambush');this.spawn('tank',290,-466,'ambush');this.spawn('rocket',266,-482,'ambush')
  }
  if(this.stage==='defend'&&!this.enemies.length){
   if(this.wave===assaults.length){
    this.wait+=dt;
    if(this.wait>2){this.stage='won';this.pilot=false}
   }else if(this.launched){
    this.launched=false;this.countdown=assaults[this.wave].delay
   }else{
    this.countdown=Math.max(0,this.countdown-dt);
    if(!this.countdown)this.attack(this.wave)
   }
  }
  for(const u of [...this.army.units,...this.enemies])if(u.hp>0)updateUnitVisual(u.root,dt,u.fall<=0)
 }
}
