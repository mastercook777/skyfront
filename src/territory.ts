import {isAir} from './air';
import {squadCapture} from './squad';
import {capturePower,captureRole,OUTPOST_CAPTURE_RADIUS} from './capture';
import * as T from 'three';
import {RepairNetwork} from './repair-sites';
import {OUTPOST_BEACON_Y,OUTPOST_BEACON_POS} from './facilities';
import type {Soldier} from './army';
import type {Combat} from './combat';
export type Owner='neutral'|'blue'|'orange';
import {LANES as lanes,nearestLane,POST_X,sectors} from './map';
export {nearestLane} from './map';
export const SUPPLY_LINK_SECONDS=12;
const colors={neutral:0xe5d7a8,blue:0x62d6f5,orange:0xff9865};
export type Post={name:string;title:string;z:number;owner:Owner;progress:number;contested:boolean;threatened:boolean;orangeThreatened:boolean;supplyTime:number;ring:T.Mesh<T.RingGeometry,T.MeshBasicMaterial>;flag:T.Mesh<T.BoxGeometry,T.MeshStandardMaterial>;meter:T.Mesh<T.BoxGeometry,T.MeshBasicMaterial>};
export class Territory{
 readonly repairs:RepairNetwork;
 posts:Post[]=[];captures=0;enemyCaptures=0;message='Capture outposts with infantry or rocket infantry.';
 constructor(scene:T.Scene,hub?:string){
  this.repairs=new RepairNetwork(scene,!hub);
  for(const [i,z] of lanes.entries()){
   if(hub&&z!==0)continue;
   const ring=new T.Mesh(new T.RingGeometry(5.45,5.72,64),new T.MeshBasicMaterial({color:colors.neutral,side:T.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.set(POST_X,.19,z);ring.name='debug-range';ring.visible=false;
   const flag=new T.Mesh(new T.BoxGeometry(1.16,.24,1.16),new T.MeshStandardMaterial({color:colors.neutral,emissive:colors.neutral,emissiveIntensity:.25}));flag.position.set(POST_X+OUTPOST_BEACON_POS[i][0],OUTPOST_BEACON_Y[i],z+OUTPOST_BEACON_POS[i][1]);
   const bg=new T.Mesh(new T.BoxGeometry(5,.09,.36),new T.MeshBasicMaterial({color:0x263839}));bg.position.set(POST_X, .21,z+6.1);bg.name='debug-range';bg.visible=false;
   const meter=new T.Mesh(new T.BoxGeometry(1,.1,.28),new T.MeshBasicMaterial({color:colors.neutral}));meter.position.set(POST_X,.28,z+6.1);meter.name='debug-range';meter.visible=false;
   if(hub){flag.position.set(0,4.3,-6.6);ring.visible=true;}
   scene.add(ring,flag,bg,meter);this.posts.push({name:sectors[i].name,title:hub??sectors[i].title,z,owner:'neutral',progress:0,contested:false,threatened:false,orangeThreatened:false,supplyTime:0,ring,flag,meter});
  }
 }
 get blue(){return this.posts.filter(p=>p.owner==='blue').length;}
 get orange(){return this.posts.filter(p=>p.owner==='orange').length;}
 owner(z:number){return this.posts.find(p=>p.z===nearestLane(z))?.owner??'neutral' as Owner;}
 reset(){this.repairs.reset();this.captures=this.enemyCaptures=0;this.message='Capture outposts with infantry or rocket infantry.';for(const p of this.posts){p.owner='neutral';p.progress=0;p.contested=false;p.threatened=false;p.orangeThreatened=false;p.supplyTime=0;this.paint(p);}}
 supplyReady(name:string,side:'blue'|'orange'='blue'){const p=this.posts.find(q=>q.name===name);return !!p&&p.owner===side&&!(side==='blue'?p.threatened:p.orangeThreatened)&&p.supplyTime>=SUPPLY_LINK_SECONDS;}
 private paint(p:Post){const c=colors[p.owner];p.ring.material.color.setHex(p.contested?0xffffff:c);p.flag.material.color.setHex(c);p.flag.material.emissive.setHex(c);p.flag.material.emissiveIntensity=p.contested?.65:this.supplyReady(p.name,p.owner==='orange'?'orange':'blue')?.48:.20;p.meter.material.color.setHex(p.progress>0?colors.blue:p.progress<0?colors.orange:colors.neutral);p.meter.scale.x=Math.max(.02,Math.abs(p.progress)*4.8);}
 update(dt:number,units:Soldier[],combat:Combat){
  for(const p of this.posts){
   const inZone=(x:number,z:number)=>Math.hypot(x-POST_X,z-p.z)<OUTPOST_CAPTURE_RADIUS;
   const friends=units.filter(u=>u.hp>0&&u.fall===0&&!u.carried&&!isAir(u.card.id)&&inZone(u.root.position.x,u.root.position.z));
   const infantry=capturePower(friends);
   const enemies=combat.enemies.filter(e=>e.hp>0&&e.fall===0&&!e.carried&&!isAir(e.card.id)&&inZone(e.root.position.x,e.root.position.z));const foes=enemies.length;const enemyInfantry=capturePower(enemies);
   p.contested=friends.length>0&&foes>0;p.threatened=foes>0;p.orangeThreatened=friends.length>0;
   if(!p.contested){
    if(infantry){p.progress=Math.min(1,p.progress+dt*squadCapture(friends,infantry)/5);}
    else if(enemyInfantry){p.progress=Math.max(-1,p.progress-dt*squadCapture(enemies,enemyInfantry)/5);}
    else if(p.owner==='neutral'){p.progress*=Math.exp(-dt*.2);}
    else {const target=p.owner==='blue'?1:-1;p.progress+=(target-p.progress)*Math.min(1,dt*.6);}
    if(p.owner==='orange'&&p.progress>=0){p.owner='neutral';p.supplyTime=0;}
    if(p.owner==='blue'&&p.progress<=0){p.owner='neutral';p.supplyTime=0;}
    if(p.progress>=1&&p.owner!=='blue'){p.owner='blue';this.captures++;combat.report.add('blue',captureRole(friends),'captures');this.message='Outpost '+p.name+' captured! Income and forward supply increased.';}
    if(p.progress<=-1&&p.owner!=='orange'){p.owner='orange';this.enemyCaptures++;combat.report.add('orange',captureRole(enemies),'captures');this.message='Enemy captured outpost '+p.name+'.';}
   }
   if(p.owner==='neutral'||(p.owner==='blue'?p.threatened:p.orangeThreatened))p.supplyTime=0;else p.supplyTime=Math.min(SUPPLY_LINK_SECONDS,p.supplyTime+dt);
   this.paint(p);
  }
 }
}
