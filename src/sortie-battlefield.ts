import * as T from 'three';
import {createUnitModel,type UnitKind} from './unit-art';
import {CivilianDistrict} from './city';
import {clamp,ease} from './sortie-timeline';
import {sortieBankDistance,sortieRaidReserve} from './sortie-landscape';
import {citySites} from './city-layout';
import {defenseWalls,repairStructures} from './warfield-layout';
import {facilityBlocked} from './facility-layout';

const lerp=(a:number,b:number,p:number)=>a+(b-a)*p;
const fract=(x:number)=>x-Math.floor(x);
const random=(i:number,s=0)=>fract(Math.sin(i*127.1+s*71.9)*43758.5453);
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
type Role={kind:UnitKind;enemy:boolean;lane:number;slot:number};
const kinds:UnitKind[]=['tank','infantry','infantry','heavyTank','rocket','artillery','aa','tank','infantry','tank'];
// Three actual lanes, two opposing armies; the hero's 12 existing local
// soldiers and three cargo units remain separate. This is OP-only staging.
export const panoramaRoles:Role[]=Array.from({length:60},(_,i)=>({kind:kinds[i%10],enemy:Math.floor(i/10)%2===1,lane:Math.floor(i/20),slot:i%10}));
// Allocate all background actors once against swept hull/barrel envelopes.
export function panoramaEnvelope(role:Role){
 const foot=role.kind==='infantry'||role.kind==='rocket';
 return {hx:foot?.65:role.kind==='heavyTank'?3.05:2.65,hz:foot?.55:role.kind==='heavyTank'?1.42:1.16,travel:role.kind==='artillery'||role.kind==='aa'?.25:1.1};
}
type Station={x:number;z:number;hx:number;hz:number};
export function panoramaStationClear(x:number,z:number,hx:number,hz:number){
 if(sortieRaidReserve(x,z,Math.max(hx,hz)))return false;
 for(const dx of [-hx,0,hx])for(const dz of [-hz,0,hz])if(sortieBankDistance(x+dx,z+dz)<3.4||facilityBlocked(x+dx,z+dz,54,[-28,0,28],.3))return false;
 return ![...citySites,...defenseWalls,...repairStructures].some(r=>Math.abs(x-r.x)<r.w/2+hx+.25&&Math.abs(z-r.z)<r.d/2+hz+.25);
}
const stations=new Map<Role,{x:number;z:number}>(),occupied:Station[]=[];
for(const role of [...panoramaRoles].sort((a,b)=>panoramaEnvelope(b).hx-panoramaEnvelope(a).hx)){
 const side=role.enemy?1:-1,lane=[-28,0,28][role.lane],e=panoramaEnvelope(role);
 const prefX=17+Math.floor(role.slot/3)*7.5+random(role.slot,role.lane)*2.6,prefZ=lane+(role.slot%3-1)*2.35;
 const candidates:{x:number;z:number;score:number}[]=[];
 for(let x=18;x<=61;x+=1.25)for(let z=Math.max(-33,lane-8);z<=Math.min(33,lane+8);z+=1.25){
  const center=side*(x-e.travel/2),hx=e.hx+e.travel/2+.15,hz=e.hz+.15;
  if(!panoramaStationClear(center,z,hx,hz)||occupied.some(o=>Math.abs(center-o.x)<hx+o.hx+.18&&Math.abs(z-o.z)<hz+o.hz+.18))continue;
  candidates.push({x:side*x,z,score:(x-prefX)**2+(z-prefZ)**2*1.3});
 }
 candidates.sort((a,b)=>a.score-b.score);const q=candidates[0];
 if(!q)throw Error('No clear cinematic station for '+role.kind+' lane '+role.lane);
 stations.set(role,q);occupied.push({x:q.x-side*e.travel/2,z:q.z,hx:e.hx+e.travel/2+.15,hz:e.hz+.15});
}
export function panoramaSceneryClear(x:number,z:number,r:number){return !occupied.some(o=>Math.abs(x-o.x)<o.hx+r+.35&&Math.abs(z-o.z)<o.hz+r+.35);}
export function panoramaUnit(role:Role,t:number){
 const q=stations.get(role)!;const side=role.enemy?1:-1,move=panoramaEnvelope(role).travel*clamp((t-19.3)/3.1);
 return {x:q.x-side*move,z:q.z,yaw:role.enemy?-Math.PI/2:Math.PI/2};
}
export function battlefieldCamera(id:'descent'|'airlift',p:number){
 const e=id==='descent'?ease((p-.5)/.5):ease(p/.63);
 // At the reveal, show both HQs and all three fronts from above. The
 // end of shot 08 is exactly the beginning of 09, then close on the drop.
 const wide={x:-64,y:107,z:-86,tx:0,ty:0,tz:0,fov:49};
 const approach={x:-58,y:58,z:-49,tx:-10,ty:2,tz:0,fov:47};
 const local={x:-24+12*p-17,y:24,z:-20,tx:-24+12*p,ty:1.1,tz:0,fov:46};
 const a=id==='descent'?wide:approach,b=id==='descent'?approach:local;
 return {x:lerp(a.x,b.x,e),y:lerp(a.y,b.y,e),z:lerp(a.z,b.z,e),tx:lerp(a.tx,b.tx,e),ty:lerp(a.ty,b.ty,e),tz:lerp(a.tz,b.tz,e),fov:lerp(a.fov,b.fov,e),fog:lerp(id==='descent'?.004:.007,id==='descent'?.007:.019,e)};
}
// Instance the exact existing unit meshes by role and livery. No invented
// distant silhouettes, no 60 independent rig update loops.
type Batch={mesh:T.InstancedMesh;local:T.Matrix4;roles:Role[]};
export class BattlePanorama{
 readonly root=new T.Group();
 private readonly batches:Batch[]=[];
 private readonly smoke:T.Sprite[]=[];
 private readonly fire:T.Sprite[]=[];
 private readonly sparks:T.InstancedMesh;
 private readonly shadow:T.InstancedMesh;
 private readonly city:CivilianDistrict;
 private readonly dummy=new T.Object3D();
 private readonly matrix=new T.Matrix4();
 private readonly poses=new Map<Role,ReturnType<typeof panoramaUnit>>();
 private previousTravel=-1;
 private readonly sites=Array.from({length:21},(_,i)=>({x:(i%7-3)*12+(random(i,4)-.5)*7,z:(Math.floor(i/7)-1)*28+(random(i,9)-.5)*9}));
 constructor(scene:T.Scene,cloud:T.Texture,battle=false){
  scene.add(this.root);this.root.name='sortie-battle-panorama';
  this.city=new CivilianDistrict(scene,citySites,battle);
  // Keep a handful of already damaged structures in the establishing shot.
  this.city.impact(-31,-36,240,2.0);this.city.impact(36,-22,150,2.0);
  for(const enemy of [false,true])for(const kind of new Set(kinds)){
   const roles=panoramaRoles.filter(r=>r.kind===kind&&r.enemy===enemy),model=createUnitModel(kind,enemy,battle);
   model.updateMatrixWorld(true);model.traverse(o=>{
    if(!(o instanceof T.Mesh)||!o.visible)return;
    const mesh=new T.InstancedMesh(o.geometry,o.material,roles.length);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;this.root.add(mesh);this.batches.push({mesh,local:o.matrixWorld.clone(),roles});
   });
  }
  const shadowMat=new T.MeshBasicMaterial({color:0x232b26,map:cloud,transparent:true,opacity:.26,depthWrite:false});
  this.shadow=new T.InstancedMesh(new T.PlaneGeometry(3.7,2.6),shadowMat,panoramaRoles.length);this.shadow.frustumCulled=false;this.root.add(this.shadow);
  const sprite=(color:number,add=false)=>{const mat=new T.SpriteMaterial({map:cloud,color,transparent:true,depthWrite:false,opacity:0,blending:add?T.AdditiveBlending:T.NormalBlending});const s=new T.Sprite(mat);this.root.add(s);return s;};
  for(let i=0;i<84;i++)this.smoke.push(sprite(i%3===0?0x5d5c59:0x787471));
  for(let i=0;i<21;i++)this.fire.push(sprite(0xff9947,true));
  this.sparks=new T.InstancedMesh(new T.BoxGeometry(.12,.12,2.2),new T.MeshBasicMaterial({color:0xffdb9d}),72);this.sparks.frustumCulled=false;this.root.add(this.sparks);
 }
 update(t:number,visible:boolean){
  this.root.visible=visible;for(const b of this.city.buildings)b.root.visible=visible;
  if(!visible)return;
  const d=this.dummy;
  const travel=clamp((t-19.3)/3.1);
  if(travel!==this.previousTravel){this.previousTravel=travel;for(const role of panoramaRoles)this.poses.set(role,panoramaUnit(role,t));
  for(const batch of this.batches){
   batch.roles.forEach((r,i)=>{const q=this.poses.get(r)!;d.position.set(q.x,0,q.z);d.rotation.set(0,q.yaw,0);d.scale.setScalar(1);d.updateMatrix();batch.mesh.setMatrixAt(i,this.matrix.multiplyMatrices(d.matrix,batch.local));});
   batch.mesh.instanceMatrix.needsUpdate=true;
  }
  panoramaRoles.forEach((r,i)=>{const q=this.poses.get(r)!;d.position.set(q.x,.10,q.z);d.rotation.set(-Math.PI/2,0,0);d.scale.setScalar(r.kind==='infantry'||r.kind==='rocket'?.48:1);d.updateMatrix();this.shadow.setMatrixAt(i,d.matrix);});this.shadow.instanceMatrix.needsUpdate=true;}
  this.smoke.forEach((s,i)=>{const site=this.sites[Math.floor(i/4)],layer=i%4,p=fract(t*.24+layer*.25+random(Math.floor(i/4),12));s.position.set(site.x+p*4,1.4+p*13,site.z+p*2.1);s.scale.set(3.6+p*8,3.8+p*10,1);s.material.opacity=(.47+.11*random(i,4))*Math.sin(Math.PI*p);});
  this.fire.forEach((s,i)=>{const site=this.sites[i],p=fract(t*(.72+random(i,2)*.32)+random(i,3));s.position.set(site.x,.65+p*1.3,site.z);s.scale.setScalar(1.5+p*7);s.material.opacity=p<.30?.88*(1-p/.30):0;});
  // Alternating fire in both directions at each front; intermittent salvos
  // with actual displacement rather than a screen-space particle wallpaper.
  for(let i=0;i<72;i++){
   const lane=Math.floor(i/24),side=i%2?1:-1,p=fract(t*(1.4+random(i,7)*.8)+random(i,11));
   d.position.set(side*(19-38*p),.9+random(i,5)*1.5,[-28,0,28][lane]+(random(i,8)-.5)*9);
   d.rotation.set(0,side*Math.PI/2,0);d.scale.setScalar(p<.72?1:0);d.updateMatrix();this.sparks.setMatrixAt(i,d.matrix);
  }this.sparks.instanceMatrix.needsUpdate=true;
 }
}
