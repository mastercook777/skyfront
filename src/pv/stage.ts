import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {smooth} from './edit';

export const rand=(i:number)=>{const a=Math.sin(i*15.314+56)*7919;return a-Math.floor(a)};
export const sides=[-1,1];
const pi=Math.PI;
type Node=T.Object3D;
export function group(parent:Node,x=0,y=0,z=0){
 const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
}
// One small set of instanced primitive batches per articulated assembly.
export class Stage{
 scene=new T.Scene();
 eye=new T.PerspectiveCamera(42,16/9,.09,650);
 key=new T.DirectionalLight(0xffe0ba,2.35);
 fill=new T.HemisphereLight(0xd6eaff,0x948071,1.82);
 world=group(this.scene);
 private boxMesh=new T.BoxGeometry();
 private bevel?:RoundedBoxGeometry;
 plate=(o:Node,col:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0)=>{
  if(!this.bevel){this.bevel=new RoundedBoxGeometry(1,1,1,1,.14);this.all.add(this.bevel)}
  this.piece(o,this.bevel,col,x,y,z,w,h,d,rx,ry,rz);
 };
 private cylinder=new T.CylinderGeometry(1,1,1,24);
 private ball=new T.SphereGeometry(1,20,12);
 private all=new Set<T.BufferGeometry>([this.boxMesh,this.cylinder,this.ball]);
 private paint=new T.MeshStandardMaterial({metalness:.19,roughness:.61});
 private glow=new T.MeshBasicMaterial();
 private parts=new Map<Node,Map<T.BufferGeometry,{m:T.Matrix4,color:number}[]>>();
 private batches:T.InstancedMesh[]=[];
 animate=(p:number)=>{};
 constructor(cold=false){
  this.scene.add(this.key,this.fill);
  this.key.position.set(-39,28,12);
  this.scene.fog=new T.FogExp2(cold?0x81929f:0xffefdc,.0055);
  if(cold){this.key.color.set(0xc1defe);this.fill.groundColor.set(0x435477)}
 }
 look(x:number,y:number,z:number,a=0,b=0,c=0,fov=42){
  this.eye.position.set(x,y,z);this.eye.lookAt(a,b,c);
  this.eye.fov=fov;this.eye.updateProjectionMatrix();
 }
 private piece(o:Node,geo:T.BufferGeometry,col:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
  let map=this.parts.get(o);if(!map)this.parts.set(o,map=new Map());
  let list=map.get(geo);if(!list)map.set(geo,list=[]);
  const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).scale(new T.Vector3(w,h,d)).setPosition(x,y,z);
  list.push({m,color:col});
 }

 box=(o:Node,col:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0)=>this.piece(o,this.boxMesh,col,x,y,z,w,h,d,rx,ry,rz);
 orb=(o:Node,col:number,x:number,y:number,z:number,w:number,h:number,d:number)=>this.piece(o,this.ball,col,x,y,z,w,h,d);
 tube=(o:Node,col:number,x:number,y:number,z:number,r:number,h:number,angle=0,roll=0)=>this.piece(o,this.cylinder,col,x,y,z,r,h,r,angle,0,roll);
 beam=(o:Node,col:number,x:number,y:number,z:number,a:number,b:number,c:number,r:number)=>{
  const v=new T.Vector3(a-x,b-y,c-z);
  const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize()));
  this.piece(o,this.cylinder,col,(x+a)/2,(y+b)/2,(z+c)/2,r,v.length(),r,e.x,e.y,e.z);
 };
 // Sections run along the longitudinal axis. Each section has its own keel and crown.
 hull(o:Node,col:number,sections:number[][],facets=12){
  const verts:number[]=[],idx:number[]=[];
  for(const [i,[z,w,h,y]] of sections.entries())for(let j=0;j<facets;j++){
   const a=2*pi*(j+.5)/facets;verts.push(Math.sin(a)*w,y+h*Math.cos(a),z);
   if(i){const u=i*facets+j,v=i*facets+(j+1)%facets;idx.push(u-facets,u,v,v,v-facets,u-facets)}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(idx);geo.computeVertexNormals();
  this.all.add(geo);this.piece(o,geo,col,0,0,0,1,1,1);
 }
 bake(){
  for(const [node,geos] of this.parts)for(const [geo,parts] of geos)for(const glow of [false,true]){
   const ps=parts.filter(p=>(p.color<0)===glow);if(!ps.length)continue;
   const mesh=new T.InstancedMesh(geo,glow?this.glow:this.paint,ps.length);
   ps.forEach(({m,color},i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(Math.abs(color)))});
   node.add(mesh);this.batches.push(mesh);
  }
  this.parts.clear();return this;
 }
 dispose(){
  for(const b of this.batches)b.dispose();
  for(const g of this.all)g.dispose();
  this.paint.dispose();this.glow.dispose();this.scene.clear();
 }
}
const pearl=0xeeeae0,teal=0x137e90,glass=0x20354c,dark=0x34455a;
export function air(s:Stage,parent=s.world){
 const g=group(parent),{box,orb,tube}=s;
 s.hull(g,pearl,[[-11,.01,.01,.95],[-9,.65,.6,.82],[-6,1.34,1.33,.2],[-3,1.52,1.55,0],[6,1.52,1.55,0],[8,1.28,1.29,0],[9.4,.91,.76,-.26],[10,.05,.05,-.34]],24);
 orb(g,glass,0,.62,8.16,1.15,.48,1.09);
 box(g,teal,0,2.15,-8.6,.24,4.4,2.65,-.49);
 box(g,pearl,0,2.7,-8.15,.26,2.5,.29,-.5);
 for(const k of sides){
  const w=group(g);w.scale.x=k;
  box(w,teal,1.495,-.12,1,.04,.26,10);
  for(let i=0;i<23;i++)box(w,glass,1.49,.23,5.6-i*.43,.046,.21,.19);
  for(const z of [-3.5,5.3])box(w,0xb8c7ca,1.464,-.14,z,.071,1.14,.51);
  for(let j=0;j<3;j++)box(w,j===2?teal:pearl,6,.54,1-j*.99,11,.37-j*.06,1.25,0,.34,.055);
  box(w,dark,6,.53,1.65,11.1,.21,.2,0,.34,.055);
  box(w,teal,11.12,1.28,-1.72,.14,1.14,2.19,-.18,0,-.32);
  box(w,-(k>0?0xff5555:0xa4ffd2),11.32,1.85,-1.62,.16,.09,.64);
  box(w,pearl,2.1,1,-8.38,5,.16,1.67,0,.36,.09);
  for(const x of [3.6,7.36]){
   const z=3.65-x*.36;
   box(w,dark,x,.21,z-.6,.21,1.2,2.05);
   for(const [offset,r,h,col] of [[0,.77,2.8,pearl],[1.31,.79,.36,teal],[1.51,.65,.06,glass],[1.56,.17,.1,pearl],[-1.43,.63,.5,dark],[-1.73,.54,.12,glass],[-1.82,.27,.17,0x897468]])tube(w,col,x,-.58,z+offset,r,h,pi/2);
   for(let j=0;j<10;j++)box(w,0x5b6771,x,-.58,z+1.56,.047,1.22,.04,0,0,j*pi/10);
  }
 }
 return g;
}
function jet(s:Stage,k:number){
 const g=group(s.world);
 s.hull(g,0x687589,[[-4,.01,.01,0],[-3.95,.94,.53,0],[1,.67,.47,0],[5,0,0,0]]);
 s.orb(g,glass,0,.41,1,.43,.32,1.4);
 for(const a of sides){
  s.box(g,0x52657a,a*2,0,-1,4,.19,1.64,0,a*.58);
  s.box(g,0x434f5c,a*.88,.68,-3,.18,1.76,1.18,-.47,0,-a*.3);
  s.tube(g,-0xffbe83,a*.48,0,-4,.34,.2,pi/2);
  s.orb(g,-0xffedc9,a*.48,0,-4.9,.2,.18,1);
 }
 g.scale.setScalar(.83);g.rotation.y=pi;return g;
}
export function flyover(n:number){
 const s=new Stage(n===16),a=air(s),escorts=n===16?sides.map(k=>jet(s,k)):[];
 a.rotation.y=pi;
 for(const k of sides)for(const x of [3.6,7.36])s.beam(a,-0xfafafa,x*k,-.6,-6,x*k,-.6,-119,.033);
 for(let j=0;j<3;j++)s.beam(s.world,-0xffffff,-140,29+j*8,-101-j*17,140,32-j*6,-38,.09);
 s.animate=p=>{
  const turn=n===16?smooth(p,.51,1):0,z=7-41*p;
  a.position.set(-2+6*p+turn*9,5+.8*p,z);a.rotation.set(.035,pi-.14-turn*.55,.085-turn*.49);
  s.look(-3*p,0,0,a.position.x*.66,4.4-1.1*p,z-3,62-24*p);
  escorts.forEach((g,i)=>{const k=sides[i];g.position.set(k*(34-23*smooth(p,.06,.61))+a.position.x,3.6+2*i,z+11-15*p);g.rotation.z=-.3*turn});
 };
 return s;
}
export function sea(s:Stage){
 s.box(s.world,0x21758a,0,-.44,-55,460,.8,365);
 for(let i=0;i<640;i++)s.box(s.world,i%5?0x519ea6:-0xffedbe,rand(i)*190-95,.015,-rand(i+918)*104+23,.3+rand(i+59)*3,.016,.07);
}
export function city(s:Stage,z:number,palette:number[],base=0){
 for(let j=0;j<3;j++)for(let i=0;i<43;i++){
  const r=rand(i+j*88),x=i*5-105+j*1.7,y=4+rand(i+j*222)*20+j*3,w=2+2.4*r,d=z-7*j;
  const g=s.world;
  s.box(g,palette[(i+j)%palette.length],x,base+y/2,d,w,y,4);
  s.box(g,0x7b8a92,x,base+y+.38,d,w*.67,.76,2.6);
  if(r>.68)s.tube(g,glass,x,base+y+1.66,d,.054,3.4);
  for(let k=1;k<y-1;k+=1.28)s.box(g,i%5===0?-0xffdfa6:0x52758a,x,base+k,d+2.02,w*.83,.48,.045);
 }
}
export function vessel(s:Stage,war=false){
 const g=group(s.world),{box}=s;
 box(g,0x273947,0,.73,0,20,1.74,4.7);
 box(g,war?dark:0xb45035,0,.37,0,20.08,.56,4.8);
 box(g,pearl,-7,2.8,0,2.48,3.49,4);
 box(g,glass,-7,4,0,2.7,.49,4.14);
 s.tube(g,dark,-7,5.2,0,.085,2.5);
 if(!war)for(let i=0;i<7;i++)for(let j=0;j<3;j++)for(let k=0;k<1+rand(i)*2;k++)
 box(g,[0xbd4d2b,0x1c7285,0xd69f50,0x367885,0xabab99][(i+j+k)%5],i*2.18-4.55,2.08+k*.89,j*1.35-1.35,2.1,.85,1.29);
 else for(let i=0;i<3;i++)box(g,dark,i*3,2,0,2.2,1.2,2);
 return g;
}
export function harbor(n:number){
 const s=new Stage(),g=s.world,{box,beam}=s;
 sea(s);city(s,-69,[0x84a9b5,0xffedd4,0xdbe1da,0x7398af]);
 box(g,0x60747e,0,7,-34,210,1.1,4);box(g,pearl,0,7.56,-34,210,.19,4.1);
 for(const x of [-64,-21,22,65]){
  for(const k of sides){
   box(g,0xb46a45,x+k*1.33,12,-34,1,24,2,0,0,k*.064);
   for(let j=1;j<=8;j++)beam(g,pearl,x,23-j*.57,-32.9,x+k*j*2.52,7.52,-32.9,.076);
  }
 }
 for(const x of [-28,26,34]){
  for(const k of sides){
   box(g,0xdd7333,x+2*k,11,9,1,22,1,0,0,.115*k);
   beam(g,dark,x,22,9,x+k*13,15,9,.12);
  }
  for(let j=0;j<13;j++)box(g,0xc86327,x+.1,6+j*1.56,9,4.4-j*.28,.24,.81,0,0,(j%2?1:-1)*.43);
  box(g,0xeb8339,x,15,9,29,1.1,1.6);box(g,teal,x,13.4,9,3,2.1,2);
  box(g,dark,x-8,10,9,.12,10,.16);
  box(g,teal,x-8,4.74,9,3.7,1.7,1.7);
 }
 const boat=vessel(s),ferry=vessel(s),plane=air(s),bus=group(g);
 box(bus,0xff9d55,0,8.12,-33,4,1,1);
 plane.scale.setScalar(.53);plane.rotation.y=pi*.5;
 s.animate=p=>{
  plane.position.set(-37+68*p,26+6*p,-54);
  boat.position.set(-8+14*p,.12*Math.sin(8*p),-5);
  ferry.position.set(28-18*p,.1*Math.sin(9*p),-23);ferry.scale.setScalar(.67);
  bus.position.x=43*p-23;
  if(n===7)s.look(-24+24*p,12+3*p,24,-7+10*p,10,-20,55);
  else s.look(16-p*7,3.2,15,6,5,-18,36);
 };
 return s;
}
