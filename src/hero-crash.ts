import * as T from 'three';
import type {BattleFX} from './fx';
import {surfaceY} from './vegetation';
import {isWater} from './map';

type Effects=Pick<BattleFX,'heroSmoke'|'heroImpact'|'burst'>;
type Section={root:T.Group;bounds:T.Box3;offset:T.Vector3;radius:number};
const up=new T.Vector3(0,1,0);
const smooth=(t:number,a:number,b:number)=>T.MathUtils.smoothstep(t,a,b);

// Freeze the visible assembly in its heading frame. The pose may be halfway
// between flight and ground. Only the matrices belong to this effect.
function snapshot(roots:T.Object3D[],origin:T.Vector3,heading:number){
 const local=new T.Matrix4().makeRotationY(-heading);
 local.multiply(new T.Matrix4().makeTranslation(-origin.x,-origin.y,-origin.z));
 const bounds=new T.Box3(),parts:{mesh:T.Mesh;box:T.Box3}[]=[];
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
   mesh.userData.extent=box.getSize(new T.Vector3()).lengthSq();
   parts.push({mesh,box});bounds.union(box);
  });
 }
 return {parts,bounds};
}

// Transient faceted fire and smoke, one instanced draw per downed hero.
// Each puff retains its world position while the airframe moves away.
class Plume{
 private geo=new T.IcosahedronGeometry(1,1);
 private mat=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
 private mesh=new T.InstancedMesh(this.geo,this.mat,32);
 private pose=new T.Object3D();
 private color=new T.Color();
 private trail:T.Vector3[]=[];
 constructor(){
  const p=this.geo.getAttribute('position'),rgb=[];
  for(let i=0;i<p.count;i++){
   const k=.73+.23*p.getY(i)+.08*Math.sin(Math.floor(i/3)*2.4);
   rgb.push(k,k,k);
  }
  this.geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  this.mesh.name='hero-crash-plume';this.mesh.frustumCulled=false;this.mesh.count=0;
 }
 sample(point:T.Vector3){this.trail.unshift(point.clone());if(this.trail.length>9)this.trail.pop();}
 draw(scene:T.Scene,impact:T.Vector3,age:number){
  const mesh=this.mesh;mesh.count=0;
  const puff=(p:T.Vector3,x:number,y:number,z:number,r:number,h:number,c:number)=>{
   if(r<=.01)return;
   const o=this.pose;
   o.position.set(p.x+x,p.y+y,p.z+z);o.scale.set(r,h,r*.88);o.rotation.y=mesh.count*2.4;o.updateMatrix();
   mesh.setMatrixAt(mesh.count,o.matrix);mesh.setColorAt(mesh.count++,this.color.setHex(c));
  };
  this.trail.forEach((p,i)=>{
   const t=i*.078+Math.max(0,age),r=(.36+.57*t)*(1-smooth(t,.38,.95));
   puff(p,.45*t,.24+1.9*t,.2*Math.sin(i*3),r,r*1.2,t<.09?0xffd05b:t<.18?0xff661d:t<.43?0x433e42:0x66605c);
  });
  if(age>=0){
   const wet=isWater(impact.x,impact.z),fade=1-smooth(age,.39,1.53);
   for(let i=0;i<7;i++){
    const a=i*2.4,d=.3+Math.min(1,age*2)*(1.35+i%3*.37);
    const x=Math.sin(a)*d,z=Math.cos(a)*d,delay=.04*(i%3);
    const u=Math.max(0,age-delay),r=(.32+.86*smooth(u,0,.25))*(1-smooth(u,.38,1.26+i%3*.17));
    puff(impact,x+.7*u,.6+u*(1.25+i%3*.69),z,r,r*1.2,wet?0xaacddc:u<.16?0xff9324:u<.33?0xca5623:u<.68?0x40393c:0x625e5d);
    const flame=(.8+i%3*.23)*(1-smooth(u,.12,.6));
    puff(impact,x*.62,.6+u*1.4,z*.62,flame,flame*(1.3+i%2*.65),u<.18?0xffee99:0xff7515);
   }
   puff(impact,.45*age,1.2+age*2.1,0,1.35*fade,1.7*fade,age<.21?0xfff3ae:age<.45?0xff8626:0x3c383b);
  }
  if(!mesh.parent)scene.add(mesh);
  mesh.visible=mesh.count>0;mesh.instanceMatrix.needsUpdate=true;
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
 }
 clear(){this.mesh.removeFromParent();this.trail=[];}
 dispose(){this.clear();this.mesh.dispose();this.mat.dispose();this.geo.dispose();}
}

export class HeroCrash{
 private plume=new Plume();
 readonly root=new T.Group();
 private sections:Section[]=[];
 private age=0;
 private nextSmoke=0;
 private origin=new T.Vector3();
 private drift=new T.Vector3();
 private yaw=new T.Quaternion();
 private halfHeight=0;
 private roll=1;
 private airborne=false;
 private broken=false;
 private duration=0;
 private point=new T.Vector3();
 private scorch=new T.MeshStandardMaterial({color:0x393947,roughness:.95});
 get active(){return this.root.parent!==null;}
 get phase(){return !this.active?'clear':this.broken?'debris':this.airborne?'fall':'collapse';}
 constructor(private scene:T.Scene,private fx:Effects){this.root.name='hero-crash';}
 clear(){this.plume.clear();this.root.removeFromParent();this.root.clear();this.sections=[];}
 dispose(){this.clear();this.plume.dispose();this.scorch.dispose();}

 start(roots:T.Object3D[],position:T.Vector3,heading:number,form:number,heavy:boolean,speed:number){
  this.clear();
  const {parts,bounds}=snapshot(roots,position,heading);
  if(!parts.length){this.fx.burst(position,true);return;}
  this.age=this.nextSmoke=0;this.broken=false;
  const center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
  this.yaw.setFromAxisAngle(up,heading);
  this.origin.copy(center).applyQuaternion(this.yaw).add(position);
  this.halfHeight=size.y*.5;
  this.airborne=form<.75&&position.y>1;
  this.duration=this.airborne?T.MathUtils.clamp(Math.sqrt(this.origin.y/6),.7,1.35):heavy?1.16:.91;
  this.roll=Math.sin(heading)>=0?1:-1;
  this.drift.set(-this.roll*(this.airborne?1.15:.45),0,this.airborne?Math.min(8,3.6+speed*.25):this.halfHeight*.84).applyQuaternion(this.yaw);
  const groups=new Map<number,Section>();
  for(const {mesh,box} of parts){
   const p=box.getCenter(new T.Vector3()).sub(center);
   const side=Math.abs(p.x)<size.x*.14?1:p.x<0?0:2;
   const band=this.airborne?p.z/size.z:p.y/size.y;
   const key=side+(band<-.16?0:band>.16?6:3);
   let section=groups.get(key);
   if(!section){
    section={root:new T.Group(),bounds:new T.Box3(),offset:new T.Vector3(),radius:0};
    groups.set(key,section);this.sections.push(section);this.root.add(section.root);
   }
   section.bounds.union(box);section.root.add(mesh);
  }
  for(const s of this.sections){
   const pivot=s.bounds.getCenter(new T.Vector3());
   s.root.position.copy(pivot).sub(center);s.offset.copy(s.root.position);
   for(const child of s.root.children)child.matrix.premultiply(new T.Matrix4().makeTranslation(-pivot.x,-pivot.y,-pivot.z));
   s.radius=Math.min(.65,s.bounds.getSize(new T.Vector3()).length()*.14);
  }
  this.root.position.copy(this.origin);this.root.quaternion.copy(this.yaw);
  this.scene.add(this.root);
  this.fx.burst(this.origin,false);
 }

 update(dt:number){
  if(!this.active||dt<=0)return;
  this.age+=dt;
  const t=Math.min(1,this.age/this.duration),air=this.airborne;
  if(!this.broken){
   const kick=Math.sin(Math.PI*Math.min(1,t/.35));
   const pitch=air?.58*t*t-.12*kick:1.41*t*t-.20*kick;
   const bank=this.roll*(air?2.42*t*t+.32*t:.46*t*t+.09*kick);
   this.root.quaternion.copy(this.yaw).multiply(new T.Quaternion().setFromEuler(new T.Euler(pitch,0,bank,'YXZ')));
   this.root.position.copy(this.origin).addScaledVector(this.drift,air?t*(1.25-.25*t):t*t);
   const floor=surfaceY(this.root.position.x,this.root.position.z);
   this.root.position.y=air?T.MathUtils.lerp(this.origin.y,floor+.72,t*t):
    Math.max(floor+.58,this.origin.y-this.halfHeight*(1-Math.cos(pitch))-.26*smooth(t,.28,.58));
   // Knees give way first. The shoulders lag the torso before the impact.
   if(!air)for(const s of this.sections){
    const leg=s.offset.y<-.24*this.halfHeight;
    s.root.rotation.x=leg?-.68*smooth(t,.18,.64):-.19*Math.sin(Math.PI*t);
    if(leg)s.root.position.y=s.offset.y+.28*smooth(t,.18,.64);
   }
   if(this.age>=this.nextSmoke){
    this.point.set(1.04*this.roll,air?.64:.94,air?-1.65:.48).applyQuaternion(this.root.quaternion).add(this.root.position);
    this.plume.sample(this.point);this.fx.heroSmoke(this.point,t);this.nextSmoke=this.age+.075;
   }
   if(t<1){this.plume.draw(this.scene,this.root.position,-1);return;}
   this.broken=true;
   this.fx.heroImpact(this.root.position);
   // Rebase the separated panels in world axes for ballistic motion.
   for(const s of this.sections){
    s.offset.copy(s.root.position).applyQuaternion(this.root.quaternion);
    s.root.quaternion.premultiply(this.root.quaternion);
   }
   this.root.quaternion.identity();
  }
  const age=this.age-this.duration;
  if(age>=2.65){this.clear();return;}
  this.plume.draw(this.scene,this.root.position,age);
  this.sections.forEach((s,i)=>{
   const a=Math.atan2(s.offset.x,s.offset.z)+.25*Math.sin(i*11);
   const speed=2.4+(i*7%5)*.92,vy=3.4+i%4;
   const p=s.root.position;
   p.copy(s.offset);
   const travel=speed*Math.min(.95,age)*(.98-.34*Math.min(.95,age));
   p.x+=Math.sin(a)*travel;p.z+=Math.cos(a)*travel;
   const x=this.root.position.x+p.x,z=this.root.position.z+p.z;
   const base=surfaceY(x,z)+s.radius-this.root.position.y;
   const hit=(vy+Math.sqrt(vy*vy+36*Math.max(0,s.offset.y-base)))/18;
   const bounce=Math.max(0,age-hit);
   p.y=age<hit?Math.max(base,p.y+vy*age-9*age*age):base+Math.max(0,2.1*bounce-9*bounce*bounce);
   if(age<hit+.16){s.root.rotateX(dt*(2.5+i%3));s.root.rotateZ(dt*(i%2?4:-4));}
   if(age>=.24&&s.root.children.length>0){
    // Retain only the larger chunks once the flash clears.
    const debris=s.root.children as T.Mesh[];
    if(debris[0].material!==this.scorch){
     debris.sort((a,b)=>b.userData.extent-a.userData.extent);
     for(const mesh of debris.slice(3))s.root.remove(mesh);
     for(const mesh of s.root.children as T.Mesh[])mesh.material=this.scorch;
    }
   }
   const wet=isWater(x,z),sink=smooth(age,wet?.45:1.85,wet?1.1:2.65);
   p.y-=sink*(s.radius+1);s.root.scale.setScalar(1-sink);
  });
 }
}
