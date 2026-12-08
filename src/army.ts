import * as T from 'three';
import {tank} from './world';
import type {Combat} from './combat';
import type {Territory} from './territory';
import type {Match} from './match';
import {dispatchPoint,dispatchable,selectPost} from './logistics';
import {homePads,frontPads,isWater,POST_X,HQ_X,LANES,LIMIT_X,LIMIT_Z,walkable,safeStep,navigator,waypoint,type Navigator} from './map';

export const deck=[
 {id:'infantry',name:'Infantry',icon:'INF',cost:40,time:2,hp:35,speed:5,range:7,damage:5,interval:.65,slots:1,desc:'Fast light squad'},
 {id:'tank',name:'Tank',icon:'TNK',cost:80,time:3.5,hp:100,speed:3.4,range:11,damage:15,interval:1.1,slots:1,desc:'Armored frontline'},
 {id:'artillery',name:'Artillery',icon:'ART',cost:120,time:5,hp:55,speed:2.6,range:18,damage:25,interval:2.1,slots:1,desc:'Long-range fire'},
 {id:'aa',name:'Anti-air',icon:'AA',cost:100,time:4,hp:70,speed:3.6,range:10,damage:7,interval:.9,slots:1,desc:'Targets airborne rival as well'},
 {id:'repair',name:'Repair',icon:'REP',cost:60,time:3,hp:65,speed:3.5,range:8,damage:0,interval:.7,slots:1,desc:'Heals nearby allied troops'}
] as const;
export type Card=typeof deck[number];
export type Pad={id:string;card:Card;x:number;z:number;post:string|null;root:T.Group;display:T.Group;enemyDisplay:T.Group;ring:T.Mesh<T.RingGeometry,T.MeshBasicMaterial>;plate:T.Mesh<T.BoxGeometry,T.MeshStandardMaterial>;active:boolean;};
export type Soldier={card:Card;root:T.Group;hp:number;cd:number;lane:number;goalX:number;goalZ:number;heading:number;bar:T.Mesh;fall:number;nav:Navigator;shield:number;shieldTime:number};
const team=new T.MeshStandardMaterial({color:0x409ec9,roughness:.72}),dark=new T.MeshStandardMaterial({color:0x293b45}),white=new T.MeshStandardMaterial({color:0xe5e5db}),green=new T.MeshStandardMaterial({color:0x70cda1});
const orange=new T.MeshStandardMaterial({color:0xd77b45,roughness:.72});
const barGeo=new T.BoxGeometry(1,.06,.2),barBg=new T.MeshBasicMaterial({color:0x263638}),barFg=new T.MeshBasicMaterial({color:0x7fe6bf});
function box(g:T.Group,w:number,h:number,d:number,m:T.Material,x=0,y=0,z=0){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;}
export function model(card:Card,enemy=false){
 const g=new T.Group(),color=enemy?orange:team;
 if(card.id==='infantry'){for(const x of [-.55,.55]){box(g,.42,.85,.38,color,x,.64,0);box(g,.37,.35,.36,white,x,1.2,0);box(g,.15,.16,.65,dark,x+.22,.75,.26);for(const dx of [-.12,.12])box(g,.16,.35,.22,dark,x+dx,.18,0);}return g;}
 if(card.id==='tank')return tank(enemy);
 box(g,1.7,.65,2.5,dark,0,.35,0);box(g,1.45,.55,2.1,color,0,.82,0);
 if(card.id==='artillery'){box(g,.86,.55,1,white,0,1.29,-.25);const cannon=box(g,.32,.3,2.5,dark,0,1.52,.45);cannon.rotation.x=-.28;}
 else if(card.id==='aa'){box(g,1.1,.42,1.1,white,0,1.3,0);for(const x of [-.38,.38]){const launcher=box(g,.52,.48,1.8,color,x,1.58,0);launcher.rotation.x=-.35;}}
 else{box(g,1.15,.8,1.3,white,0,1.45,0);box(g,.85,.07,.27,green,0,1.88,0);box(g,.27,.07,.85,green,0,1.88,0);}
 return g;
}
function dispose(g:T.Group){g.traverse(o=>{if(o instanceof T.Mesh&&o.geometry!==barGeo)o.geometry.dispose();});}
const laneFor=(z:number)=>LANES.reduce((a,b)=>Math.abs(z-a)<=Math.abs(z-b)?a:b);
export class Army {
 credits=160;income=6;capacity=3;queue:{card:Card;remaining:number}[]=[];ready:Card[]=[];cargo:Card[]=[];units:Soldier[]=[];private cargoModels:T.Group[]=[];pads:Pad[]=[];auto=new Set<Card['id']>(['infantry','tank']);autoCursor=0;autoDeploy=new Set<Card['id']>(['infantry','tank']);reserve=true;dispatchClock=3;dispatchCursor=0;autoDeployed=0;unitCap=24;dispatchInterval=3;loadProgress=0;loadingPad:Pad|null=null;nearPad:Pad|null=null;message='Choose a unit card to manufacture.';loaded=0;deployed=0;
 constructor(private scene:T.Scene,private plane:T.Group){
  for(const spec of [...homePads.map(h=>({...h,post:null})),...frontPads]){
   const card=deck.find(c=>c.id===spec.card)!;
   const root=new T.Group();root.position.set(spec.x,.31,spec.z);
   box(root,4.85,.14,4.85,dark,0,.04,0);
   const plate=new T.Mesh(new T.BoxGeometry(4.5,.1,4.5),new T.MeshStandardMaterial({color:0x526a70,roughness:.8}));plate.position.y=.15;plate.receiveShadow=true;root.add(plate);
   for(const x of [-1.95,1.95])for(const z of [-1.95,1.95])box(root,.45,.14,.45,white,x,.23,z);
   const ring=new T.Mesh(new T.RingGeometry(2.05,2.2,40),new T.MeshBasicMaterial({color:0x829b97,side:T.DoubleSide,transparent:true,opacity:.85,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.23;root.add(ring);
   const display=model(card);display.position.y=.23;display.scale.setScalar(.85);root.add(display);display.visible=false;const enemyDisplay=model(card,true);enemyDisplay.position.y=.23;enemyDisplay.scale.setScalar(.85);enemyDisplay.visible=false;root.add(enemyDisplay);
   scene.add(root);this.pads.push({id:(spec.post??'HQ')+'-'+card.id,card,x:spec.x,z:spec.z,post:spec.post,root,display,enemyDisplay,ring,plate,active:spec.post===null});
  }
 }
 get total(){return this.units.length+this.cargo.length+this.ready.length+this.queue.length;}
 stock(card:Card){return this.ready.filter(c=>c.id===card.id).length;}
 pending(card:Card){return this.queue.filter(q=>q.card.id===card.id).length;}
 canOrder(card:Card){return this.credits>=card.cost&&this.total<this.unitCap&&this.queue.length+this.ready.length<10&&this.stock(card)+this.pending(card)<3;}
 order(card:Card,silent=false){if(!this.canOrder(card)){if(!silent)this.message='Not enough credits or inventory capacity.';return false;}this.credits-=card.cost;this.queue.push({card,remaining:card.time});if(!silent)this.message=card.name+' ordered.';return true;}
 toggleAuto(card:Card){if(this.auto.has(card.id))this.auto.delete(card.id);else this.auto.add(card.id);}
 toggleDeploy(card:Card){if(this.autoDeploy.has(card.id))this.autoDeploy.delete(card.id);else this.autoDeploy.add(card.id);}
 private dispatch(dt:number,territory:Territory,combat:Combat){
  this.dispatchClock=Math.max(0,this.dispatchClock-dt);if(this.dispatchClock>0)return;
  for(let i=0;i<deck.length;i++){const idx=(this.dispatchCursor+i)%deck.length,c=deck[idx];if(!this.autoDeploy.has(c.id)||!dispatchable(this.stock(c),this.reserve)||this.loadingPad?.card.id===c.id)continue;
   const post=selectPost(territory.posts,'blue',this.units,c),pos=dispatchPoint(c,'blue',territory,post.z);if(!pos)continue;
   const root=model(c);root.position.set(pos.x,0,pos.z);this.ready.splice(this.ready.findIndex(r=>r.id===c.id),1);this.addUnit(c,root,post.z,POST_X-3.8,0,false);this.autoDeployed++;this.dispatchCursor=(idx+1)%deck.length;this.dispatchClock=this.dispatchInterval;combat.fx.pulse(root.position,0x7dcfef,2.5);this.message=c.name+' dispatched toward '+post.name;return;
  }
 }
 private autoOrder(){
  if(this.queue.length||this.total>=this.unitCap||this.ready.length>=8)return;
  for(let i=0;i<deck.length;i++){const idx=(this.autoCursor+i)%deck.length,c=deck[idx];if(!this.auto.has(c.id)||this.stock(c)+this.pending(c)>=2)continue;
   if(this.order(c,true))this.autoCursor=(idx+1)%deck.length;
   return;
  }
 }
 padAt(x:number,z:number){return this.pads.filter(p=>Math.abs(x-p.x)<=2.6&&Math.abs(z-p.z)<=2.6).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0]??null;}
 dockTarget(x:number,z:number){const p=this.padAt(x,z);return p&&p.active&&this.stock(p.card)>0&&this.cargo.length<this.capacity?p:null;}
 nearestAvailable(x:number,z:number){return this.pads.filter(p=>p.active&&this.stock(p.card)>0).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0]??null;}
 loseCargo(){this.cargo=[];this.syncCargo();this.loadProgress=0;this.loadingPad=null;}
 private syncCargo(){for(const m of this.cargoModels){this.plane.remove(m);dispose(m);}this.cargoModels=this.cargo.map((card,i)=>{const m=model(card);m.scale.setScalar(.45);m.position.set((i-(this.cargo.length-1)/2)*1.1,-1.05,-.55);this.plane.add(m);return m;});}
 reset(){for(const u of this.units){this.scene.remove(u.root);dispose(u.root);}this.units=[];this.queue=[];this.ready=[];this.cargo=[];this.syncCargo();this.loadProgress=0;this.loadingPad=null;this.nearPad=null;this.auto=new Set<Card['id']>(['infantry','tank']);this.autoCursor=0;this.autoDeploy=new Set<Card['id']>(['infantry','tank']);this.reserve=true;this.dispatchClock=3;this.dispatchCursor=0;this.autoDeployed=0;this.unitCap=24;this.dispatchInterval=3;for(const p of this.pads){p.active=p.post===null;p.display.visible=false;p.enemyDisplay.visible=false;}this.capacity=3;this.income=6;this.credits=160;this.loaded=0;this.deployed=0;this.message='Choose a unit card to manufacture.';}
 canDrop(x:number,z:number,flight:boolean){return flight&&this.cargo.length>0&&walkable(x,z);}
 drop(x:number,z:number,flight:boolean,altitude:number,shield=false){
  if(!this.canDrop(x,z,flight)){this.message=!flight?'Switch to flight mode to deploy.':!this.cargo.length?'Cargo is empty.':'Cannot deploy into water.';return false;}
  const lane=laneFor(z), nearPost=Math.hypot(x-POST_X,z-lane)<9;
  for(const [i,card] of this.cargo.entries()){
   const root=model(card);const px=T.MathUtils.clamp(x+(i-(this.cargo.length-1)/2)*2,-LIMIT_X+1,LIMIT_X-1);
   const pz=T.MathUtils.clamp(z+(i%2)*1.2,-LIMIT_Z+1,LIMIT_Z-1);const valid=walkable(px,pz);root.position.set(valid?px:x,Math.max(.5,altitude-1),valid?pz:z);
   this.addUnit(card,root,lane,nearPost?4:HQ_X-7,Math.max(.5,altitude-1),shield);

  }
  this.deployed+=this.cargo.length;this.message='Squad deployed • '+(nearPost?'outpost support':'advance east');this.cargo=[];this.syncCargo();return true;
 }
 private addUnit(card:Card,root:T.Group,lane:number,goalX:number,fall:number,shield:boolean){
  const bg=new T.Mesh(barGeo,barBg),bar=new T.Mesh(barGeo,barFg);bg.position.y=2.05;bg.scale.x=1.9;bar.position.y=2.1;bar.scale.x=1.8;root.add(bg,bar);this.scene.add(root);
  this.units.push({card,root,hp:card.hp,cd:.4,lane,goalX,goalZ:lane,heading:Math.PI/2,bar,fall,nav:navigator(),shield:shield?25:0,shieldTime:shield?5:0});
 }
 reinforceAt(x:number,z:number){if(this.total>=this.unitCap||!walkable(x,z))return false;const root=model(deck[0]);root.position.set(x,0,z);this.addUnit(deck[0],root,laneFor(z),4,0,false);return true;}
 update(dt:number,x:number,z:number,flight:boolean,combat:Combat,territory:Territory,speed=0,input=0,aura=false,match?:Match){
  this.credits=Math.min(999,this.credits+this.income*dt);
  const job=this.queue[0];if(job){job.remaining-=dt;if(job.remaining<=0){this.ready.push(job.card);this.queue.shift();this.message=job.card.name+' ready in shared stock.';}}
  this.autoOrder();
  for(const p of this.pads){p.active=p.post===null||territory.supplyReady(p.post);const stock=this.stock(p.card);
   const enemyActive=!!p.post&&territory.supplyReady(p.post,'orange'),enemyStock=combat.rival?.stock(p.card)??0;p.display.visible=p.active&&stock>0;p.enemyDisplay.visible=enemyActive&&enemyStock>0;
   p.plate.material.color.setHex(enemyActive?0x935b41:!p.active?0x3f4748:stock?0x3b7c83:0x526a70);
   p.ring.material.color.setHex(enemyActive?0xffb78a:!p.active?0x7a7770:stock?0x8cebd1:0x72929a);
  }
  this.nearPad=this.padAt(x,z);
  const pad=this.nearPad;
  if(flight&&pad&&pad.active&&this.stock(pad.card)>0&&this.cargo.length<this.capacity&&speed<4.5&&input<.18){
   if(this.loadingPad!==pad){this.loadingPad=pad;this.loadProgress=0;}
   this.loadProgress=Math.min(1,this.loadProgress+dt/.65);pad.ring.material.color.setHex(0xe8fff0);
   if(this.loadProgress>=1){const idx=this.ready.findIndex(c=>c.id===pad.card.id);if(idx>=0){this.cargo.push(this.ready.splice(idx,1)[0]);this.loaded++;this.syncCargo();this.message=pad.card.name+' loaded.';}this.loadProgress=0;}
  }else{this.loadingPad=null;this.loadProgress=0;}
  this.dispatch(dt,territory,combat);
  for(const u of this.units){
   const p=u.root.position;u.shieldTime=Math.max(0,u.shieldTime-dt);if(!u.shieldTime)u.shield=0;const falling=u.fall>0;u.fall=Math.max(0,u.fall-dt*12);p.y=u.fall;if(falling&&u.fall===0)combat.fx.pulse(p,0xb5e9fa,3.5);if(u.fall>0)continue;
   u.cd=Math.max(0,u.cd-dt);u.bar.scale.x=1.8*Math.max(0,u.hp/u.card.hp);
   if(u.hp<=0)continue;
   const target=combat.nearest(p.x,p.z,u.card.range,u.card.id==='aa');
   let tx=u.goalX,tz=u.goalZ;
   if(territory.owner(u.lane)==='blue'){tx=HQ_X-6;tz=0;}else if(u.card.id==='infantry'){tx=POST_X-3.8;tz=u.lane;}
   if(u.card.id==='repair'){
    const ally=this.units.filter(a=>a!==u&&a.hp>0&&a.fall===0&&a.hp<a.card.hp&&Math.hypot(a.root.position.x-p.x,a.root.position.z-p.z)<u.card.range).sort((a,b)=>a.hp/a.card.hp-b.hp/b.card.hp)[0];
    if(ally&&u.cd===0){ally.hp=Math.min(ally.card.hp,ally.hp+8);u.cd=u.card.interval;combat.shot(p.clone().add(new T.Vector3(0,1.3,0)),ally.root.position.clone().add(new T.Vector3(0,1,0)),false,'repair');}if(ally)continue;
   }else if(target){
    const q=target.root.position;u.heading=Math.atan2(q.x-p.x,q.z-p.z);u.root.rotation.y=u.heading;
    if(u.cd===0){u.cd=u.card.interval/(aura&&Math.hypot(x-p.x,z-p.z)<12?1.15:1);combat.shot(p.clone().add(new T.Vector3(0,1.2,0)),q.clone().add(new T.Vector3(0,1,0)),false,u.card.id==='artillery'?'artillery':u.card.id==='tank'?'shell':'bullet');combat.damageEnemy(target,u.card.id==='aa'&&'hero' in target&&!target.ground?u.card.damage*2:u.card.damage);}
    continue;
   }
   if(match&&u.card.damage>0&&Math.hypot(p.x-HQ_X,p.z)<u.card.range+3){if(u.cd===0){u.cd=u.card.interval;combat.shot(p.clone().add(new T.Vector3(0,1.2,0)),new T.Vector3(HQ_X,2,0),false,u.card.id==='artillery'?'artillery':u.card.id==='tank'?'shell':'bullet');match.damage('orange',u.card.damage);}continue;}
   // Route west-bank units to a bridge before advancing east.
   const wp=waypoint(u.nav,p.x,p.z,tx,tz,dt);if(!wp)continue;tx=wp.x;tz=wp.z;
   // Local spacing prevents a stack of overlapping deployed units.
   let dx=tx-p.x,dz=tz-p.z,len=Math.hypot(dx,dz);if(len<.2)continue;
   for(const a of this.units){if(a===u||a.hp<=0)continue;const ax=p.x-a.root.position.x,az=p.z-a.root.position.z,d=Math.hypot(ax,az);if(d>.05&&d<1.5){dx+=ax/d*(1.5-d)*.45;dz+=az/d*(1.5-d)*.45;}}
   len=Math.hypot(dx,dz);if(len>.01){const v=Math.min(len,u.card.speed*dt);const next=safeStep(p.x,p.z,dx/len*v,dz/len*v);const mx=next.x-p.x,mz=next.z-p.z;p.x=next.x;p.z=next.z;if(Math.hypot(mx,mz)>.001){const heading=Math.atan2(mx,mz);u.heading+=Math.atan2(Math.sin(heading-u.heading),Math.cos(heading-u.heading))*(1-Math.exp(-10*dt));u.root.rotation.y=u.heading;}}
  }
  this.units=this.units.filter(u=>{if(u.hp>0)return true;combat.blast(u.root.position,true);this.scene.remove(u.root);dispose(u.root);return false;});
 }
}
