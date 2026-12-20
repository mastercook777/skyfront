import {isAir} from './air';
import {canCapture,capturePower,captureRole} from './capture';
import * as T from 'three';
import {repairSites,repairStructures} from './warfield-layout';
import {createRepairStation} from './facilities';
import {HQ_X,type Point} from './map';
import type {Owner} from './territory';

export const REPAIR_RADIUS=7,CAPTURE_RADIUS=4.8,HERO_REPAIR_RATE=12,ARMOR_REPAIR_RATE=.03;
export const REPAIR_HOLD_RADIUS=REPAIR_RADIUS-1.2,RECOVERY_TARGET_RATIO=.85;
type Side='blue'|'orange';
export type RepairUnit={hp:number;fall:number;lane:number;card:{id:string;hp:number};repairDrop?:boolean;carried?:boolean;root:{position:Point}};
export type RepairHero=Point&{hp:number;maxHp:number;ground:boolean};
type ProductionPost={z:number;owner:Owner;threatened?:boolean;orangeThreatened?:boolean};
export type RepairSite=Point&{id:string;owner:Owner;progress:number;contested:boolean;threatened:boolean;orangeThreatened:boolean;root:T.Group;ring:T.Mesh<T.RingGeometry,T.MeshBasicMaterial>;captureRing:T.Mesh<T.RingGeometry,T.MeshBasicMaterial>;beacon:T.Mesh<T.BoxGeometry,T.MeshStandardMaterial>;meter:T.Mesh<T.BoxGeometry,T.MeshBasicMaterial>};
const colors={neutral:0xe5d7a8,blue:0x62d6f5,orange:0xff9865};
const live=(u:RepairUnit)=>u.hp>0&&u.fall===0&&!u.carried&&!isAir(u.card.id);
const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
export const repairActive=(s:RepairSite,side:Side)=>s.owner===side&&!(side==='blue'?s.threatened:s.orangeThreatened);
const hostileGround=(hero:RepairHero|undefined,s:Point,r:number)=>!!hero&&hero.ground&&hero.hp>0&&dist(hero,s)<r;
export class RepairNetwork{
 readonly sites:RepairSite[]=[];
 readonly healed:Record<Side,number>={blue:0,orange:0};
 readonly captures:Record<Side,number>={blue:0,orange:0};
 readonly captureRoles={blue:{infantry:0,rocket:0},orange:{infantry:0,rocket:0}};
 private assigned:Record<Side,Map<string,RepairUnit>>={blue:new Map(),orange:new Map()};
 constructor(scene:T.Scene,enabled=true){
  if(!enabled)return;
  for(const [i,p] of repairSites.entries()){
   const building=repairStructures[i],root=createRepairStation(p.z<0?-1:1);root.position.set(p.x,0,p.z);scene.add(root);
   const ring=new T.Mesh(new T.RingGeometry(REPAIR_RADIUS-.12,REPAIR_RADIUS,64),new T.MeshBasicMaterial({color:colors.neutral,side:T.DoubleSide,transparent:true,opacity:.52,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.set(p.x,.15,p.z);ring.name='debug-range';ring.visible=false;
   const captureRing=new T.Mesh(new T.RingGeometry(CAPTURE_RADIUS-.07,CAPTURE_RADIUS,48),new T.MeshBasicMaterial({color:colors.neutral,side:T.DoubleSide,transparent:true,opacity:.48,depthWrite:false}));captureRing.rotation.x=-Math.PI/2;captureRing.position.set(p.x,.16,p.z);captureRing.name='debug-range';captureRing.visible=false;
   const beacon=new T.Mesh(new T.BoxGeometry(.84,.18,.84),new T.MeshStandardMaterial({color:colors.neutral,emissive:colors.neutral,emissiveIntensity:.25}));beacon.position.set(building.x,building.h+.14,building.z);
   const meter=new T.Mesh(new T.BoxGeometry(1,.055,.21),new T.MeshBasicMaterial({color:colors.neutral}));meter.position.set(p.x,.23,p.z+ (p.z<0?1:-1)*5.35);meter.name='debug-range';meter.visible=false;
   scene.add(ring,captureRing,beacon,meter);
   this.sites.push({...p,id:'R'+(i+1),owner:'neutral',progress:0,contested:false,threatened:false,orangeThreatened:false,root,ring,captureRing,beacon,meter});
  }
 }
 reset(){for(const side of ['blue','orange'] as const){this.captureRoles[side].infantry=0;this.captureRoles[side].rocket=0;}this.healed.blue=this.healed.orange=this.captures.blue=this.captures.orange=0;this.assigned.blue.clear();this.assigned.orange.clear();for(const s of this.sites){s.owner='neutral';s.progress=0;s.contested=s.threatened=s.orangeThreatened=false;this.paint(s);}}
 private paint(s:RepairSite){const c=colors[s.owner],active=s.owner!=='neutral'&&repairActive(s,s.owner);s.ring.material.color.setHex(s.contested?0xffffff:c);s.ring.material.opacity=active?.80:.30;s.captureRing.material.color.setHex(c);s.beacon.material.color.setHex(c);s.beacon.material.emissive.setHex(active?0x93e5b0:c);s.beacon.material.emissiveIntensity=active?.85:.2;s.meter.material.color.setHex(s.progress>0?colors.blue:s.progress<0?colors.orange:colors.neutral);s.meter.scale.x=Math.max(.02,Math.abs(s.progress)*3.5);}
 serviceAt(p:Point,side:Side){return this.sites.find(s=>repairActive(s,side)&&dist(s,p)<REPAIR_RADIUS);}
 // One committed infantry per site. An airlifted squad already in the zone
 // takes precedence; otherwise do not strip the only infantry from an unsecured lane.
 orders(own:readonly RepairUnit[],side:Side,posts:readonly ProductionPost[]):Map<RepairUnit,Point>{
  const result=new Map<RepairUnit,Point>(),used=new Set<RepairUnit>(),assign=this.assigned[side],inf=own.filter(u=>live(u)&&canCapture(u.card.id));
  for(const u of inf)if(u.repairDrop&&!this.sites.some(s=>s.owner!==side&&dist(u.root.position,s)<CAPTURE_RADIUS))u.repairDrop=false;
  for(const s of this.sites){
   if(s.owner===side){const previous=assign.get(s.id);if(previous)previous.repairDrop=false;assign.delete(s.id);continue;}
   // Ordinary infantry may divert only from an already secure main outpost.
   const allowed=(a:RepairUnit)=>!used.has(a)&&(!!a.repairDrop&&dist(a.root.position,s)<CAPTURE_RADIUS||posts.some(p=>p.z===a.lane&&p.owner===side&&!(side==='blue'?p.threatened:p.orangeThreatened))&&Math.abs(a.lane-s.z)<=14&&dist(a.root.position,s)<20);
   let u=assign.get(s.id);if(!u||!inf.includes(u)||!allowed(u)){
    u=inf.filter(allowed).sort((a,b)=>Number(!!b.repairDrop)-Number(!!a.repairDrop)||dist(a.root.position,s)-dist(b.root.position,s))[0];
   }
   if(!u){assign.delete(s.id);continue;}assign.set(s.id,u);used.add(u);
   result.set(u,{x:s.x,z:s.z});
  }
  return result;
 }
 // Compare recovery-and-return time including round-trip flight distance and the different heal rates.
 recoverySite(p:Point,hp:number,maxHp:number,side:Side){
  const dir=side==='blue'?1:-1,missing=Math.max(0,maxHp*RECOVERY_TARGET_RATIO-hp),home={x:-dir*(HQ_X-16),z:Math.max(-12,Math.min(12,p.z))};
  const homeTime=2*dist(p,home)/18+missing/18;
  return this.sites.filter(s=>repairActive(s,side)&&dist(p,s)<30).map(s=>({s,time:2*Math.max(0,dist(p,s)-REPAIR_HOLD_RADIUS)/18+missing/HERO_REPAIR_RATE})).sort((a,b)=>a.time-b.time).find(a=>a.time<homeTime)?.s;
 }
 update(dt:number,blue:readonly RepairUnit[],orange:readonly RepairUnit[],blueHero?:RepairHero,orangeHero?:RepairHero){
  const b=blue.filter(live),o=orange.filter(live);
  for(const s of this.sites){
   const bz=b.filter(u=>dist(u.root.position,s)<CAPTURE_RADIUS),oz=o.filter(u=>dist(u.root.position,s)<CAPTURE_RADIUS);
   const bHere=bz.length>0||hostileGround(blueHero,s,CAPTURE_RADIUS),oHere=oz.length>0||hostileGround(orangeHero,s,CAPTURE_RADIUS);
   s.contested=bHere&&oHere;s.threatened=o.some(u=>dist(u.root.position,s)<REPAIR_RADIUS)||hostileGround(orangeHero,s,REPAIR_RADIUS);s.orangeThreatened=b.some(u=>dist(u.root.position,s)<REPAIR_RADIUS)||hostileGround(blueHero,s,REPAIR_RADIUS);
   if(!s.contested){
    const bi=capturePower(bz),oi=capturePower(oz);
    if(bi&&!oHere)s.progress=Math.min(1,s.progress+dt*Math.min(2,bi)/5);
    else if(oi&&!bHere)s.progress=Math.max(-1,s.progress-dt*Math.min(2,oi)/5);
    else if(!bHere&&!oHere){const goal=s.owner==='blue'?1:s.owner==='orange'?-1:0;s.progress+=(goal-s.progress)*Math.min(1,dt*.4);}
    if(s.owner==='orange'&&s.progress>=0||s.owner==='blue'&&s.progress<=0)s.owner='neutral';
    if(s.progress>=1&&s.owner!=='blue'){s.owner='blue';this.captures.blue++;this.captureRoles.blue[captureRole(bz)]++;}
    if(s.progress<=-1&&s.owner!=='orange'){s.owner='orange';this.captures.orange++;this.captureRoles.orange[captureRole(oz)]++;}
   }
   if(s.owner!=='neutral'&&repairActive(s,s.owner)){
    const side=s.owner,hero=side==='blue'?blueHero:orangeHero,army=side==='blue'?b:o;
    if(hero&&hero.hp>0&&dist(hero,s)<REPAIR_RADIUS){const n=Math.max(0,Math.min(hero.maxHp-hero.hp,HERO_REPAIR_RATE*dt));hero.hp+=n;this.healed[side]+=n;}
    for(const u of army){if((u.card.id==='infantry'||u.card.id==='rocket')||dist(u.root.position,s)>=REPAIR_RADIUS)continue;const n=Math.max(0,Math.min(u.card.hp-u.hp,u.card.hp*ARMOR_REPAIR_RATE*dt));u.hp+=n;this.healed[side]+=n;}
   }
   this.paint(s);
  }
 }
}
