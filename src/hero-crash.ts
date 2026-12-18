import * as T from 'three';
import type {BattleFX} from './fx';
import {surfaceY} from './vegetation';
import {isWater} from './map';
import {disabledPose,type LossRig} from './hero-disable';

type Effects=Pick<BattleFX,'heroSmoke'|'jointSparks'|'lossPulse'|'burst'>;
type Panel={mesh:T.Mesh;box:T.Box3;weight:number};
type Section={group:T.Group;offset:T.Vector3;axis:T.Vector3;half:T.Vector3;speed:number;lift:number;spin:number};
const up=new T.Vector3(0,1,0);
const smooth=(t:number,a:number,b:number)=>T.MathUtils.smoothstep(t,a,b);
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);

function snapshot(roots:T.Object3D[],origin:T.Vector3,heading:number){
 const local=new T.Matrix4().makeRotationY(-heading);
 local.multiply(new T.Matrix4().makeTranslation(-origin.x,-origin.y,-origin.z));
 const bounds=new T.Box3(),parts:{mesh:T.Mesh;box:T.Box3;source:T.Mesh}[]=[];
 for(const source of roots){
  source.updateWorldMatrix(true,true);
  source.traverseVisible(node=>{
   if(!(node instanceof T.Mesh)||node instanceof T.InstancedMesh)return;
   const mat=node.material;
   if(!Array.isArray(mat)&&(!mat.visible||mat.transparent&&!mat.depthWrite))return;
   const geo=node.geometry;
   if(!geo.boundingBox)geo.computeBoundingBox();
   for(let o:T.Object3D|null=node;o&&o!==source;o=o.parent)if(o.userData.carriedUnit)return;
   const mesh=new T.Mesh(geo,mat);
   mesh.matrixAutoUpdate=false;mesh.matrix.multiplyMatrices(local,node.matrixWorld);
   const box=geo.boundingBox.clone().applyMatrix4(mesh.matrix);
   if(box.isEmpty())return;
   parts.push({mesh,box,source:node});bounds.union(box);
  });
 }
 return {parts,bounds};
}

export class HeroCrash{
 readonly root=new T.Group();
 private sections:Section[]=[];
 private pose?:ReturnType<typeof disabledPose>;
 private age=0;
 private nextSmoke=0;
 private origin=v();
 private drift=v();
 private yaw=new T.Quaternion();
 private roll=1;
 private airborne=false;
 private broken=false;
 private duration=0;
 private point=v();
 private impact=v();
 private burnt=new Map<T.Material,T.Material>();
 private chip(m:T.Material){
  if(!('color' in m)||!(m.color instanceof T.Color))return m;
  let worn=this.burnt.get(m);
  if(!worn){
   worn=m.clone();
   const paint=worn as T.MeshStandardMaterial;
   paint.color.multiplyScalar(.47).lerp(new T.Color(0x463738),.17);
   paint.emissive?.multiplyScalar(.09);
   this.burnt.set(m,worn);
  }
  return worn;
 }
 private matrix=new T.Matrix4();
 get active(){return this.root.parent!==null;}
 get phase(){return !this.active?'clear':this.broken?'debris':this.airborne?'fall':'disable';}
 constructor(private scene:T.Scene,private fx:Effects,private terrain:{isWater:typeof isWater;surfaceY:(x:number,z:number)=>number}={isWater,surfaceY}){this.root.name='hero-crash';}
 clear(){this.root.removeFromParent();this.root.clear();this.sections=[];this.pose=undefined;for(const mat of this.burnt.values())mat.dispose();this.burnt.clear();}
 dispose(){this.clear();}

 start(roots:T.Object3D[],position:T.Vector3,heading:number,form:number,heavy:boolean,speed:number,rig?:LossRig){
  this.clear();
  const {parts,bounds}=snapshot(roots,position,heading);
  if(!parts.length){this.fx.burst(position,true);return;}
  this.age=this.nextSmoke=0;this.broken=false;
  this.yaw.setFromAxisAngle(up,heading);
  this.airborne=form<.75&&position.y>1;
  const center=bounds.getCenter(v());
  this.origin.copy(center).applyQuaternion(this.yaw).add(position);
  this.duration=this.airborne?T.MathUtils.clamp(Math.sqrt(this.origin.y/6),.7,1.35):heavy?1.53:1.28;
  this.roll=Math.sin(heading)>=0?1:-1;
  this.drift.set(-this.roll*1.15,0,Math.min(8,3.6+speed*.25)).applyQuaternion(this.yaw);
  const assembly=new T.Group();this.root.add(assembly);
  this.root.quaternion.copy(this.yaw);
  if(!this.airborne&&rig?.root.visible&&rig.legs.length===2){
   rig.root.getWorldPosition(this.origin);rig.root.getWorldQuaternion(this.yaw);
   this.root.quaternion.copy(this.yaw);rig.root.getWorldScale(assembly.scale);
   this.pose=disabledPose(rig,assembly);
   for(const p of parts)this.pose.mount(p.source,p.mesh);
  }else{
   // Retain the visible conversion pose when the mech is still stowed.
   const offset=new T.Matrix4().makeTranslation(-center.x,-center.y,-center.z);
   for(const p of parts){p.mesh.matrix.premultiply(offset);assembly.add(p.mesh);}
  }
  this.root.position.copy(this.origin);this.scene.add(this.root);
  // Seat the hit on the outer shoulder or upper wing, clear of the hull.
  const side=Math.sin(heading)>=0?-1:1;
  const outward=v(side,0,.36).applyQuaternion(this.yaw).normalize();
  const hit=this.pose?this.pose.shoulders[side<0?0:1].getWorldPosition(v()).addScaledVector(outward,.29):
   this.origin.clone().addScaledVector(outward,1.13);
  hit.y+=this.airborne?.68:.29;
  this.fx.burst(hit,false);
  this.fx.lossPulse(hit,false,outward);
 }

 // Rebase each panel at the instant of separation, keeping the paint, trim
 // and mechanical relief on the largest assemblies. Never modify the rig.
 private separate(){
  this.root.updateWorldMatrix(true,true);
  const buckets=new Map<number,Panel[]>();
  const inv=this.yaw.clone().invert();
  this.root.traverse(o=>{
   if(!(o instanceof T.Mesh))return;
   o.matrix.copy(o.matrixWorld);
   const box=o.geometry.boundingBox.clone().applyMatrix4(o.matrix) as T.Box3;
   const p=box.getCenter(v()).sub(this.impact).applyQuaternion(inv);
   const size=box.getSize(v());
   const side=Math.abs(p.x)<.51?0:Math.sign(p.x)*(Math.abs(p.x)>1.58?2:1);
   const band=this.airborne?p.z:p.y;
   const k=side+(band<-.83?-10:band>.85?10:0);
   const panels=buckets.get(k)??[];
   panels.push({mesh:o,box,weight:size.x*size.y+size.z*(size.x+size.y)});
   buckets.set(k,panels);
  });
  this.pose=undefined;this.root.clear();this.root.quaternion.identity();this.root.position.copy(this.impact);
  let i=0;
  for(const panels of buckets.values()){
   const group=new T.Group(),box=new T.Box3();
   const kept=panels.sort((a,b)=>b.weight-a.weight).slice(0,10);
   for(const p of kept)box.union(p.box);
   const center=box.getCenter(v()),half=box.getSize(v()).multiplyScalar(.5);
   const local=new T.Matrix4().makeTranslation(-center.x,-center.y,-center.z);
   for(const [index,p] of kept.entries()){
    // Keep the smaller edge trims intact against heat-darkened shell panels.
    const m=p.mesh.material;
    if(index<4)p.mesh.material=Array.isArray(m)?m.map(x=>this.chip(x)):this.chip(m);
    p.mesh.matrix.premultiply(local);p.mesh.castShadow=true;p.mesh.receiveShadow=true;
    group.add(p.mesh);
   }
   const offset=center.sub(this.impact),bulk=Math.min(1,half.length()*.56);
   const axis=v(Math.cos(i*2.4),.33*Math.sin(i*5),Math.sin(i*2.4)).normalize();
   const speed=(9.4-5.4*bulk)*(.79+.12*(i%4));
   this.sections.push({group,offset,axis,half,speed,lift:3.3+(i*7%5)*.91,spin:(i%2?-1:1)*(10-6*bulk)});
   group.position.copy(offset);this.root.add(group);i++;
  }
 }

 private debris(age:number){
  this.sections.forEach(({group,offset,axis,half,speed,lift,spin},i)=>{
   const a=Math.atan2(offset.x,offset.z)+.41*Math.sin(i*11);
   const travel=speed*(1-Math.exp(-2.3*age))*.72;
   const p=group.position.copy(offset);
   p.x+=Math.sin(a)*travel;p.z+=Math.cos(a)*travel;
   const x=this.impact.x+p.x,z=this.impact.z+p.z;
   const floor=this.terrain.surfaceY(x,z)-this.impact.y;
   const hit=(lift+Math.sqrt(lift*lift+40*Math.max(0,offset.y-floor-half.y)))/20;
   const bounce=Math.max(0,age-hit);
   group.quaternion.setFromAxisAngle(axis,spin*(Math.min(age,hit)+.105*(1-Math.exp(-6*bounce))));
   // Project the rotating bounds on the ground normal for a soft landing.
   const e=this.matrix.makeRotationFromQuaternion(group.quaternion).elements;
   const support=.64*(Math.abs(e[1])*half.x+Math.abs(e[5])*half.y+Math.abs(e[9])*half.z);
   const wet=this.terrain.isWater(x,z),sink=smooth(age,wet?.6:1.96+i%4*.07,wet?1.32:2.89);
   const ballistic=offset.y+lift*age-10*age*age;
   const rebound=wet?0:Math.max(0,2.55*bounce-10*bounce*bounce);
   p.y=Math.max(floor+support+rebound,ballistic)-sink*(support+.57);
   group.scale.setScalar(1-smooth(sink,.44,1));
  });
 }
 update(dt:number){
  if(!this.active||dt<=0)return;
  this.age+=dt;
  const t=Math.min(1,this.age/this.duration),air=this.airborne;
  if(!this.broken){
   if(air){
    const kick=Math.sin(Math.PI*Math.min(1,t/.35));
    const pitch=.58*t*t-.12*kick,bank=this.roll*(2.42*t*t+.32*t);
    this.root.quaternion.copy(this.yaw).multiply(new T.Quaternion().setFromEuler(new T.Euler(pitch,0,bank,'YXZ')));
    this.root.position.copy(this.origin).addScaledVector(this.drift,t*(1.25-.25*t));
    const floor=this.terrain.surfaceY(this.root.position.x,this.root.position.z);
    this.root.position.y=T.MathUtils.lerp(this.origin.y,floor+.72,t*t);
    if(this.age>=this.nextSmoke){
     this.point.set(-1.04*this.roll,.64,-1.65).applyQuaternion(this.root.quaternion).add(this.root.position);
     this.fx.heroSmoke(this.point,t);this.nextSmoke=this.age+.09;
    }
    this.impact.copy(this.root.position);
   }else{
    this.pose?.pose(t);
    // A single contact cue when the knee locks. Hold still until separation.
    if(this.pose&&t>=.51&&this.age-dt<this.duration*.51){
     this.fx.jointSparks(this.pose.knee.getWorldPosition(this.point));
    }
    this.impact.copy(this.origin);
    if(this.pose)this.impact.y+=(4.08-1.63*smooth(t,.08,.51))*this.root.children[0].scale.y;
   }
   if(t>=1){
    this.broken=true;
    this.fx.burst(this.impact,true);
    this.fx.lossPulse(this.impact,true,v(0,0,1).applyQuaternion(this.yaw));
    this.separate();
   }
  }
  const age=this.age-this.duration;
  if(age>=2.9){this.clear();return;}
  if(this.broken)this.debris(age);
 }
}
