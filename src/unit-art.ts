import * as T from 'three';
import {militaryMaterial} from './render-style';
import {fireSignatures,recoilAmount,type WeaponId,type FireSignature} from './weapons';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export type UnitKind='infantry'|'tank'|'artillery'|'aa'|'repair'|'helicopter'|'rocket'|'heavyTank';
const mat=(color:number,metalness=.18,roughness=.68)=>militaryMaterial(color,metalness,roughness);
const armor=mat(0xc4cbc5),slate=mat(0x788b8c),dark=mat(0x26343b),rubber=mat(0x202a2e),steel=mat(0x627480,.42),blue=mat(0x205dab),orange=mat(0xb45e32),gold=mat(0xd4a154),green=mat(0x35967b),lamp=new T.MeshBasicMaterial({color:0xa5efc9}),glass=mat(0x173b47,.4,.25);
const boxGeo=new T.BoxGeometry(1,1,1),cylGeo=new T.CylinderGeometry(1,1,1,10);
function group(p:T.Group,name='',x=0,y=0,z=0){const g=new T.Group();g.name=name;g.position.set(x,y,z);p.add(g);return g;}
function mesh(p:T.Group,geo:T.BufferGeometry,m:T.Material,x=0,y=0,z=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;}
function box(p:T.Group,w:number,h:number,d:number,m:T.Material,x=0,y=0,z=0){const o=mesh(p,boxGeo,m,x,y,z);o.scale.set(w,h,d);return o;}
function cyl(p:T.Group,r:number,h:number,m:T.Material,x=0,y=0,z=0){const o=mesh(p,cylGeo,m,x,y,z);o.scale.set(r,h,r);return o;}
// Closed eight-sided armor hull, distinct top/bottom chamfers; outward normals.
function hull(p:T.Group,w:number,h:number,d:number,m:T.Material,x=0,y=0,z=0,taper=.82){
 const ring=[[-.36,.5],[.36,.5],[.5,.31],[.5,-.35],[.34,-.5],[-.34,-.5],[-.5,-.35],[-.5,.31]];
 const pos:number[]=[],idx:number[]=[];
 for(const [yy,k] of [[-h/2,.92],[h/2,taper]])for(const [rx,rz] of ring)pos.push(rx*w*k,yy,rz*d*k);
 for(let i=0;i<8;i++){const j=(i+1)%8;idx.push(i,j,i+8,j,j+8,i+8);}
 for(let i=1;i<7;i++){idx.push(0,i+1,i,8,8+i,8+i+1);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);const flat=g.toNonIndexed();g.dispose();flat.computeVertexNormals();return mesh(p,flat,m,x,y,z);
}
function tube(p:T.Group,r:number,len:number,m:T.Material,x=0,y=0,z=0){const o=cyl(p,r,len,m,x,y,z);o.rotation.x=Math.PI/2;return o;}
function mark(p:T.Group,name:string,x:number,y:number,z:number,m:T.Material){const g=group(p,name,x,y,z);for(let i=0;i<3;i++)box(g,.06,.018,.19,m,(i-1)*.09,0,0);return g;}
function infantry(root:T.Group,team:T.Material,rockets=false){
 for(let i=0;i<2;i++){
  const p=group(root,'trooper'+i,(i-.5)*.88,0,(i-.5)*.26);
  for(let j=0;j<2;j++){const s=j?1:-1,l=group(p,'leg'+i+j,s*.105,.61,0);box(l,.15,.35,.18,slate,0,-.18,0);const k=group(l,'knee'+i+j,0,-.35,0);box(k,.135,.22,.16,dark,0,-.11,0);box(k,.17,.09,.28,rubber,0,-.215,.06);}
  const body=group(p,'aim'+i,0,.65,0);hull(body,rockets?.49:.43,.44,.27,armor,0,.23,0);
  hull(body,.39,.16,.29,team,0,.36,.015);box(body,.28,.34,.15,slate,0,.20,-.18);
  const head=group(body,'helmet',0,.56,0);hull(head,.29,.27,.29,armor,0,0,0,.92);box(head,.24,.09,.05,glass,0,-.02,.14);
  for(const s of [-1,1]){const a=group(body,'arm'+i+(s>0?1:0),s*.26,.33,0);hull(a,.15,.20,.18,team,0,-.04,0);box(a,.12,.24,.14,slate,0,-.18,.055);box(a,.11,.10,.14,dark,0,-.29,.09);}
  if(rockets){
   const launcher=group(body,'weapon'+i,.30,.50,.06);tube(launcher,.11,.72,slate,0,0,.10);tube(launcher,.14,.12,team,0,0,.44);tube(launcher,.14,.11,dark,0,0,-.24);tube(launcher,.085,.035,dark,0,0,.505);box(launcher,.12,.11,.17,glass,-.10,.12,.21);group(launcher,'muzzle'+i,0,0,.54);
   for(const x of [-.12,.12]){const spare=cyl(body,.075,.40,slate,x,.28,-.25);spare.rotation.z=.12;box(body,.13,.10,.15,team,x,.44,-.25);}
   const arm=body.getObjectByName('arm'+i+'1')!;arm.rotation.x=-.65;
   continue;
  }
  const hand=body.getObjectByName('arm'+i+'1') as T.Group;const gun=group(hand,'weapon'+i,-.065,-.25,.13);box(gun,.13,.14,.43,dark,0,0,.13);box(gun,.15,.10,.28,team,0,.06,.15);tube(gun,.035,.27,steel,0,0,.43);group(gun,'muzzle'+i,0,0,.59);
 }
}
function rocket(root:T.Group,team:T.Material){infantry(root,team,true);}
function tracks(root:T.Group,team:T.Material,width:number,length:number){
 for(const s of [-1,1]){
  const x=s*width*.42;hull(root,.43,.52,length,rubber,x,.29,0,.95);
  for(const z of [-length*.34,-length*.11,length*.12,length*.35]){
   const wheel=cyl(root,.205,.085,steel,x+s*.19,.28,z);wheel.rotation.z=Math.PI/2;const cap=cyl(root,.085,.095,dark,x+s*.215,.28,z);cap.rotation.z=Math.PI/2;
  }
  const belt=group(root,'track'+s,x,.555,0);
  for(let k=-3;k<=3;k++)box(belt,.40,.035,.07,steel,0,0,k*length*.117);
  hull(root,.48,.22,length*.94,team,x,.65,0,.88);
 }
 hull(root,width*.91,.43,length*.93,slate,0,.66,0,.85);hull(root,width*.83,.28,length*.82,armor,0,.96,0,.85);
 for(const s of [-1,1]){box(root,.16,.09,.07,glass,s*width*.28,.83,length*.43);box(root,.11,.05,.04,gold,s*width*.28,.84,length*.472);}
 mark(root,'serial',width*.28,1.106,-length*.23,dark);
}
function tankRig(root:T.Group,team:T.Material){
 tracks(root,team,2.15,2.9);
 cyl(root,.61,.13,dark,0,1.13,-.12);
 const turret=group(root,'aim0',0,1.17,-.12);hull(turret,1.37,.48,1.48,team,0,.25,0,.76);
 hull(turret,1.12,.17,.91,armor,0,.54,-.09);
 box(turret,.30,.13,.30,glass,-.34,.62,.14);mark(turret,'serial',.30,.64,-.14,armor);
 const barrel=group(turret,'weapon0',0,.32,.51);hull(barrel,.42,.32,.41,steel,0,0,.02);
 tube(barrel,.105,1.36,dark,0,0,.83);tube(barrel,.15,.36,armor,0,0,.57);tube(barrel,.15,.23,steel,0,0,1.49);group(barrel,'muzzle0',0,0,1.62);
}
function heavyTank(root:T.Group,team:T.Material){
 tracks(root,team,2.68,3.35);for(const s of [-1,1]){hull(root,.37,.36,2.65,armor,s*1.23,.90,0,.93);box(root,.32,.12,.30,team,s*1.23,1.10,.62);}
 hull(root,2.16,.32,1.35,armor,0,1.17,.74,.78);cyl(root,.82,.16,dark,0,1.26,-.18);
 const turret=group(root,'aim0',0,1.34,-.14);hull(turret,1.97,.63,1.80,team,0,.25,0,.78);hull(turret,1.70,.19,1.32,armor,0,.62,-.10);
 box(turret,.32,.14,.27,glass,-.48,.75,.25);mark(turret,'serial',.42,.73,-.24,dark);
 for(let i=0;i<2;i++){const s=i?1:-1,barrel=group(turret,'weapon'+i,s*.39,.34,.71);hull(barrel,.53,.39,.43,steel,0,0,.02);tube(barrel,.13,1.45,dark,0,0,.89);tube(barrel,.18,.45,armor,0,0,.59);tube(barrel,.18,.26,steel,0,0,1.59);group(barrel,'muzzle'+i,0,0,1.74);}
 const pod=group(root,'heavy-aa-pod',.72,1.46,-1.14);hull(pod,.71,.61,.85,slate,0,.22,0,.88);for(const x of [-.16,.16])for(const z of [-.18,.18]){cyl(pod,.105,.055,dark,x,.54,z);cyl(pod,.061,.05,gold,x,.575,z);}group(pod,'heavy-aa-muzzle',0,.63,0);
}
export function heavyAAMuzzle(root:T.Group){return root.getObjectByName('heavy-aa-muzzle')?.getWorldPosition(new T.Vector3())??root.position.clone().add(new T.Vector3(0,2,0));}
function artillery(root:T.Group,team:T.Material){
 tracks(root,team,2.03,3.05);hull(root,1.1,.33,.84,armor,0,1.24,-.80);
 const turret=group(root,'aim0',0,1.15,-.38);hull(turret,1.33,.40,1.16,team,0,.25,0,.82);
 for(const s of [-1,1]){hull(turret,.32,.36,.82,slate,s*.52,.38,0);box(turret,.19,.20,.58,dark,s*.53,.64,-.08);}
 const cradle=group(turret,'elevation0',0,.43,.18);cradle.rotation.x=-.30;
 const barrel=group(cradle,'weapon0');hull(barrel,.39,.34,.92,armor,0,0,.32);
 tube(barrel,.12,1.71,steel,0,0,1.35);tube(barrel,.19,.28,dark,0,0,2.17);
 group(barrel,'muzzle0',0,0,2.32);
 for(const s of [-1,1])box(root,.24,.24,.68,steel,s*.77,.46,-1.44);
}
function aa(root:T.Group,team:T.Material){
 tracks(root,team,2.02,2.54);const turret=group(root,'aim0',0,1.09,-.13);
 hull(turret,1.16,.26,.95,slate,0,.16,0);const elev=group(turret,'elevation0',0,.32,.03);elev.rotation.x=-.28;
 for(let i=0;i<2;i++){const s=i?1:-1,p=group(elev,'weapon'+i,s*.47,0,0);
  hull(p,.68,.56,1.50,team,0,0,0,.86);hull(p,.57,.43,.13,dark,0,0,.74,1);
  for(const x of [-.14,.14])for(const y of [-.12,.12])tube(p,.081,.12,steel,x,y,.81);
  box(p,.48,.055,.75,armor,0,.30,-.06);group(p,'muzzle'+i,0,.11,.89);
 }
 const radar=group(turret,'radar',0,.78,-.52);box(radar,.50,.12,.15,glass);box(radar,.12,.19,.10,steel,0,-.12,0);
}
function repair(root:T.Group,team:T.Material){
 tracks(root,team,1.98,2.76);hull(root,1.43,.57,1.20,armor,0,1.22,.25,.83);hull(root,1.28,.15,.93,team,0,1.56,.24);
 box(root,.87,.20,.05,glass,0,1.40,.79);
 for(const s of [-1,1]){hull(root,.39,.40,.82,slate,s*.61,1.12,-.71);box(root,.24,.045,.38,green,s*.61,1.35,-.71);box(root,.12,.045,.65,armor,s*.61,1.38,-.71);}
 const turret=group(root,'aim0',0,1.08,-.57);cyl(turret,.30,.23,steel,0,.17,0);
 const elev=group(turret,'elevation0',0,.34,0);elev.rotation.x=-.43;
 const arm=group(elev,'weapon0');box(arm,.24,.25,.94,team,0,0,.40);box(arm,.14,.13,.73,steel,0,.06,.91);
 hull(arm,.35,.27,.37,green,0,0,1.25);box(arm,.22,.08,.12,lamp,0,0,1.46);group(arm,'muzzle0',0,0,1.55);
}
// Original attack helicopter: narrow tandem cockpit, stub wings, tail boom and animated rotors.
function helicopter(root:T.Group,team:T.Material){
 root=group(root,'helicopter-airframe');root.scale.setScalar(1.16);
 hull(root,1.15,.76,2.55,armor,0,.02,.10,.78);
 hull(root,.76,.56,1.30,glass,0,.19,.97,.80);
 hull(root,1.08,.54,1.46,team,0,.38,-.44,.82);
 hull(root,.40,.38,2.32,slate,0,.03,-2.05,.66);
 hull(root,.13,.88,.65,team,0,.46,-3.06,.82);
 for(const s of [-1,1]){
  hull(root,1.02,.20,.75,team,s*.79,-.13,-.19,.92);
  hull(root,.46,.34,1.03,slate,s*.98,-.28,-.14,.87);
  for(const x of [-.08,.08])tube(root,.055,.83,steel,s*.98+x,-.29,.20);
  box(root,.09,.10,1.80,dark,s*.49,-.52,.07);
  box(root,.08,.37,.09,steel,s*.49,-.34,.48);
  box(root,.08,.37,.09,steel,s*.49,-.34,-.48);
  group(root,'muzzle'+(s===-1?0:1),s*.98,-.28,.65);
  box(root,.14,.09,.53,gold,s*.45,.27,-.45);
  box(root,.18,.065,.32,armor,s*.89,-.006,-.17);box(root,.13,.10,.16,lamp,s*1.25,-.09,.10);
 }
 cyl(root,.12,.45,steel,0,.62,-.33);
 const rotor=group(root,'rotor',0,.83,-.33);cyl(rotor,.23,.12,dark);
 for(let i=0;i<4;i++){const blade=group(rotor,'blade'+i);blade.rotation.y=i*Math.PI/2;box(blade,.23,.045,2.03,dark,0,0,1.14);box(blade,.23,.045,.34,armor,0,0,2.06);}
 const tail=group(root,'tailRotor',.10,.35,-3.05);tail.rotation.z=Math.PI/2;
 box(tail,.085,.03,1.05,dark);box(tail,1.05,.03,.085,dark);
}
 // Merge rigid direct children by material. Dynamic pivots remain separate.
function consolidate(g:T.Group){
 for(const c of [...g.children])if(c instanceof T.Group)consolidate(c);
 const batches=new Map<T.Material,T.Mesh[]>();
 for(const c of [...g.children])if(c instanceof T.Mesh&&!Array.isArray(c.material)){const a=batches.get(c.material)??[];a.push(c);batches.set(c.material,a);}
 for(const [m,meshes] of batches){
  const geos=meshes.map(o=>{o.updateMatrix();const src=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();src.applyMatrix4(o.matrix);src.deleteAttribute('uv');return src;});
  const merged=mergeGeometries(geos,false);for(const q of geos)q.dispose();
  if(!merged)throw Error('Unit mesh merge failed');
  merged.userData.sharedArmy=true;const o=mesh(g,merged,m);
  for(const old of meshes){g.remove(old);if(old.geometry!==boxGeo&&old.geometry!==cylGeo)old.geometry.dispose();}
 }
}
type Rig={kind:UnitKind;aim:T.Group[];weapon:T.Group[];weaponZ:number[];muzzle:T.Group[];elev:T.Group|null;tracks:T.Group[];legs:T.Group[];knees:T.Group[];arms:T.Group[];troopers:T.Group[];radar:T.Group|null;lastX:number;lastZ:number;phase:number;motion:number;shots:{age:number;fresh:boolean;profile:FireSignature}[];serial:number;initialized:boolean;aimed:boolean};
const rotorBlurGeo=new T.RingGeometry(.35,2.18,40),rotorBlurMat=new T.MeshBasicMaterial({color:0x364852,transparent:true,opacity:.15,side:T.DoubleSide,depthWrite:false});rotorBlurGeo.userData.sharedArmy=true;
const templates=new Map<string,T.Group>(),rigs=new WeakMap<T.Group,Rig>();
export function createUnitModel(kind:UnitKind,enemy=false){
 const key=kind+String(enemy);let template=templates.get(key);
 if(!template){template=new T.Group();const team=enemy?orange:blue;({infantry,tank:tankRig,artillery,aa,repair,helicopter,rocket,heavyTank}[kind])(template,team);consolidate(template);templates.set(key,template);}
 const root=template.clone(true);
 if(kind==='helicopter'){const rotor=root.getObjectByName('rotor')!;const disk=new T.Mesh(rotorBlurGeo,rotorBlurMat);disk.rotation.x=-Math.PI/2;disk.position.y=.018;disk.name='rotor-motion';disk.castShadow=false;disk.receiveShadow=false;rotor.add(disk);}
 const get=(n:string)=>root.getObjectByName(n) as T.Group|undefined;
 const many=(names:string[])=>names.map(get).filter((x):x is T.Group=>!!x);
 rigs.set(root,{kind,aim:many(['aim0','aim1']),weapon:many(['weapon0','weapon1']),weaponZ:many(['weapon0','weapon1']).map(w=>w.position.z),muzzle:many(['muzzle0','muzzle1']),elev:get('elevation0')??null,tracks:many(['track-1','track1']),legs:many(['leg00','leg01','leg10','leg11']),knees:many(['knee00','knee01','knee10','knee11']),arms:many(['arm00','arm01','arm10','arm11']),troopers:many(['trooper0','trooper1']),radar:get('radar')??null,lastX:0,lastZ:0,phase:0,motion:0,shots:[],serial:0,initialized:false,aimed:false});
 return root;
}
// Template geometries/materials live for the game session; dispose instance-only attachments.
export function disposeUnit(root:T.Group,keep?:T.BufferGeometry){root.traverse(o=>{if(o instanceof T.Mesh&&o.geometry!==keep&&!o.geometry.userData.sharedArmy)o.geometry.dispose();});}
const aimLocal=new T.Vector3();
export function aimUnit(root:T.Group,target:T.Vector3){
 const r=rigs.get(root);if(!r)return;
 root.updateWorldMatrix(true,false);root.worldToLocal(aimLocal.copy(target));
 for(const a of r.aim){const p=a.getWorldPosition(new T.Vector3());root.worldToLocal(p);a.rotation.y=Math.atan2(aimLocal.x-p.x,aimLocal.z-p.z);}
 if(r.elev){const p=r.elev.getWorldPosition(new T.Vector3());root.worldToLocal(p);const elev=Math.atan2(aimLocal.y-p.y,Math.hypot(aimLocal.x-p.x,aimLocal.z-p.z));r.elev.rotation.x=-Math.max(r.kind==='artillery'?.25:0,Math.min(.95,elev));}
 if(r.kind==='rocket')for(const w of r.weapon){const p=w.getWorldPosition(new T.Vector3());w.rotation.x=-Math.max(-.12,Math.min(.85,Math.atan2(target.y-p.y,Math.hypot(target.x-p.x,target.z-p.z))));}
 r.aimed=true;
}
const defaultWeapon:Record<UnitKind,WeaponId>={infantry:'serviceRifle',tank:'battleCannon',artillery:'howitzer',aa:'rapidAACannon',repair:'repairEmitter',helicopter:'battleCannon',rocket:'infantryRocket',heavyTank:'battleCannon'};
export function unitMuzzle(root:T.Group,target:T.Vector3,id?:WeaponId){const r=rigs.get(root);if(!r||!r.muzzle.length)return root.position.clone().add(new T.Vector3(0,1.2,0));
 aimUnit(root,target);const slot=r.serial++%r.muzzle.length;const origin=r.muzzle[slot].getWorldPosition(new T.Vector3());r.shots[slot]={age:0,fresh:true,profile:fireSignatures[id??defaultWeapon[r.kind]]};return origin;
}
export function updateUnitVisual(root:T.Group,dt:number,grounded=true){
 const r=rigs.get(root);if(!r)return;
 if(r.kind==='helicopter'){const rotor=root.getObjectByName('rotor'),tail=root.getObjectByName('tailRotor');if(rotor)rotor.rotation.y+=dt*27;if(tail)tail.rotation.y+=dt*40;return;}
 const d=r.initialized&&grounded?Math.hypot(root.position.x-r.lastX,root.position.z-r.lastZ):0;r.lastX=root.position.x;r.lastZ=root.position.z;r.initialized=true;
 const moving=Math.min(1,d/Math.max(.001,dt)/2.5);r.motion=T.MathUtils.lerp(r.motion,moving,1-Math.exp(-12*dt));r.phase+=d*((r.kind==='infantry'||r.kind==='rocket')?6:4);for(const shot of r.shots){if(!shot)continue;if(shot.fresh)shot.fresh=false;else shot.age+=dt;}
 const kick=(i:number)=>r.shots[i]?recoilAmount(r.shots[i].profile,r.shots[i].age):0;
 if(r.kind==='infantry'||r.kind==='rocket'){for(let i=0;i<2;i++){const ph=r.phase+i*.65;
  for(let j=0;j<2;j++){const k=i*2+j,a=ph+j*Math.PI,swing=Math.sin(a)*r.motion;r.legs[k].rotation.x=.62*swing;r.knees[k].rotation.x=-.50*Math.max(0,-swing);r.arms[k].rotation.x=r.kind==='rocket'?(j===1?-.65:-.38)-.12*swing:-.35*swing;}
  r.troopers[i].position.y=.035*Math.abs(Math.sin(ph))*r.motion;r.weapon[i].position.z=r.weaponZ[i]-kick(i);if(r.shots[i])r.arms[i*2+1].rotation.x-=r.shots[i].profile.pitch*kick(i)/Math.max(.001,r.shots[i].profile.kick);
 }}else{
  for(const t of r.tracks)t.position.z=((r.phase*.075)% .15)-.075;
  for(const [i,w] of r.weapon.entries())w.position.z=r.weaponZ[i]-kick(i);
  if(r.radar)r.radar.rotation.y+=dt*1.8;
 }
 if(!r.aimed&&moving>.03){for(const a of r.aim)a.rotation.y*=Math.exp(-8*dt);if(r.elev)r.elev.rotation.x=T.MathUtils.lerp(r.elev.rotation.x,r.kind==='artillery'?-.30:r.kind==='aa'?-.28:-.43,1-Math.exp(-8*dt));}
 r.aimed=false;
}
export function unitBarHeight(kind:UnitKind){return kind==='helicopter'?1.86:kind==='heavyTank'?2.72:kind==='rocket'?1.78:kind==='infantry'?1.65:kind==='artillery'?2.6:kind==='aa'?2.35:2.05;}
