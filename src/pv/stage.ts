import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {alloy} from './alloy';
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
 private paint=alloy('hardware');
 private skin=alloy('shell');
 private foil=alloy('wing');
 private vapor=new T.MeshBasicMaterial({color:0xf2f9ff,transparent:true,opacity:.34,depthWrite:false});
 private glow=new T.MeshBasicMaterial();
 private parts=new Map<Node,Map<T.BufferGeometry,{m:T.Matrix4,color:number}[]>>();
 private billboards:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>[]=[];
 deck(image:HTMLImageElement,width:number){
  const map=new T.Texture(image);
  map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;
  const mesh=new T.Mesh(new T.PlaneGeometry(width,width*image.height/image.width),
   new T.MeshBasicMaterial({map,transparent:true,alphaTest:.035,fog:false}));
  this.billboards.push(mesh);this.world.add(mesh);return mesh;
 }
 onRelease?:()=>void;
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
  for(const [i,[z,w,h,y,x=0]] of sections.entries())for(let j=0;j<facets;j++){
   const a=2*pi*(j+.5)/facets;verts.push(x+Math.sin(a)*w,y+h*Math.cos(a),z);
   if(i){const u=i*facets+j,v=i*facets+(j+1)%facets;idx.push(u-facets,u,v,v,v-facets,u-facets)}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(idx);geo.computeVertexNormals();
  this.all.add(geo);this.piece(o,geo,col,0,0,0,1,1,1);
 }
 wakeOpacity(alpha:number){this.vapor.opacity=alpha}
 bake(){
  for(const [node,geos] of this.parts)for(const [geo,parts] of geos)for(const glow of [false,true]){
   const ps=parts.filter(p=>(p.color<0)===glow);if(!ps.length)continue;
   const material=ps[0].color===mist?this.vapor:glow?this.glow:
     node.name==='transport-wing'?this.foil:node.name==='transport-shell'?this.skin:this.paint;
   const mesh=new T.InstancedMesh(geo,material,ps.length);
   ps.forEach(({m,color},i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(Math.abs(color)))});
   node.add(mesh);this.batches.push(mesh);
  }
  this.parts.clear();return this;
 }
 dispose(){
  this.onRelease?.();
  for(const m of this.billboards){m.material.map?.dispose();m.material.dispose();m.geometry.dispose()}
  for(const b of this.batches)b.dispose();
  for(const g of this.all)g.dispose();
  this.skin.dispose();this.foil.dispose();this.vapor.dispose();this.paint.dispose();this.glow.dispose();this.scene.clear();
 }
}
const mist=0xf6fbff;
const pearl=0xeeeae0,teal=0x244d99,glass=0x20354c,dark=0x34455a;
// Loft the fuselage, swept airfoils and nacelles separately. Engine rings
// are open at the intake, with the fan and spinner recessed inside the lip.
export function air(s:Stage,parent=s.world,distant=false){
 const g=group(parent),{box,plate,orb,tube,beam}=s;
 g.name='transport-shell';
 const silver=0xb6c8cd,ink=0x203964,trim=0xf3a134;
 s.hull(g,pearl,[[-11.68,.02,.03,.89],[-11,.28,.25,.87],[-9,.62,.58,.73],[-7,1.02,1,.44],[-5.3,1.27,1.27,.21],[-3.6,1.43,1.46,.04],[-2.3,1.47,1.51,0],[5.65,1.47,1.51,0],[6.86,1.43,1.46,0],[7.68,1.36,1.33,-.04],[8.54,1.21,1.04,-.15],[9.23,.94,.73,-.24],[9.8,.56,.47,-.27],[10,.31,.28,-.28],[10.09,.03,.03,-.28]],40);
 // Raised dorsal fin with an inset rudder and two livery stripes.
 const tail=group(g,0,.85,-8.87);tail.rotation.x=-pi/2;tail.name='transport-fin';
 s.hull(tail,teal,[[0,.23,2.52,-.56],[.67,.19,1.99,-.21],[3.4,.103,.91,1.56],[3.88,.08,.76,1.84],[3.94,.01,.72,1.86]],14);
 s.hull(g,0x375584,[[-4.41,.03,.03,-1.09],[-2.66,.76,.27,-1.32],[1.82,.87,.34,-1.36],[3.16,.61,.23,-1.34],[4.23,.015,.026,-1.33]],24);
 plate(g,glass,0,-1.698,.1,.034,.021,3.32);
 for(const z of [-1.06,1.44])plate(g,ink,0,-1.675,z,1.01,.047,.042);
 orb(g,-0xf45139,0,-1.723,-1.68,.072,.035,.084);
 for(const z of [-4.89,3.81,4.71,5.6]){
  plate(g,silver,0,z>0?-1.507:-1.08,z,.31,.028,.471);
 }
 for(const k of sides){
  const w=group(g);w.scale.x=k;
  for(const [x,y,z,ry,rz,len] of [[.31,.648,8.66,.46,-.05,.57],[.854,.638,8.31,.85,-.1,.68],[1.217,.56,7.72,1.32,-.14,.59]]){
   plate(w,glass,x,y,z,len,.414,.126,-.52,ry,rz);
  }
  if(!distant)for(let i=0;i<20;i++){
   const z=5.83-i*.433;
   if(i===10||i===11)continue;
   plate(w,ink,1.459,.204,z,.054,.236,.165);
   plate(w,0x518196,1.489,.254,z,.009,.094,.123);
  }
  for(const [y,h,col] of [[-.17,.31,teal],[-.401,.054,trim]]){
   const pts=[[.94,-7.17,.42],[1.29,-5.1,.17],[1.434,-3.57,.03],[1.48,-2.28,0],[1.48,5.67,0],[1.42,7,-.01],[1.21,8.48,-.084]];
   for(let j=1;j<pts.length;j++){
    const [x,z,v]=pts[j-1],[a,b,d]=pts[j],r=y<-.33?.05:0;
    box(w,col,(x+a)/2-r,y+(v+d)/2,(z+b)/2,.038,h,Math.hypot(a-x,b-z)+.023,(v-d)/(b-z),Math.atan2(a-x,b-z));
   }
  }
  for(const [x,z,ry] of [[1.45,6.4,-.03],[1.469,1.29,0],[1.43,-3.42,.073]]){
   plate(w,silver,x,.02,z,.074,1.032,.52,0,ry);
   plate(w,pearl,x+.035,.02,z,.041,.96,.462,0,ry);
   plate(w,ink,x+.056,.244,z,.045,.182,.149);
   box(w,trim,x+.077,-.096,z,.02,.038,.157);
  }
  const wing=group(w,0,-.38,0);wing.name="transport-wing";wing.rotation.set(0,pi/2,.083,'ZXY');
  s.hull(wing,0xd5dddc,[[.78,2.47,.405,-.11,-.11],[3.95,2.08,.313,-.08,.98],[7.2,1.49,.197,0,2.153],[11.53,.77,.097,.09,3.63],[11.9,.67,.069,.13,3.79]],20);
  // Sweep is set by section centres along the chord, in wing space.
  const tip=group(w,11.8,.68,-3.79);tip.rotation.x=-pi/2;
  s.hull(tip,teal,[[-.14,.12,.79,0],[.22,.092,.69,-.068],[1.21,.052,.38,.53],[1.27,.014,.34,.58]]);
  for(const sign of sides)plate(tip,trim,sign*.084,.172,.621,.021,1.034,.153,0,0,sign*.02);
  orb(w,-(k>0?0xf84c32:0x7bffda),11.81,.79,-3.16,.085,.093,.14);
  beam(w,0x8397a2,1.29,-.24,2.26,11.84,.765,-3.12,.048);
  beam(w,teal,1.04,-.37,-2.24,11.83,.763,-4.39,.067);
  for(const x of [2.45,4.75,6.06,8.55,10.03]){
   const y=-.749+x*.115,z=-1.94-.204*x;
   orb(w,silver,x,y,z,.104,.141,.916);
   beam(w,0x869aa8,x,y,z+.15,x,y+.065,z+.91,.021);
  }
  // Flap divisions, belly gear doors and servicing strips.
  for(const x of [2.65,4.93,6.26,8.75,10.21]){
   const y=-.76+.118*x,z=-1.82-.209*x;
   beam(w,0x637987,x,y+.111,z,x,y+.018,z+.77,.012);
  }
  beam(w,ink,1.19,-.688,-1.61,10.29,.453,-3.63,.025);
  beam(w,silver,1.22,-.65,-1.78,10.29,.49,-3.78,.027);
  if(!distant)for(const z of [-2.06,-1.83,1.69,2.06]){
   for(let j=0;j<8;j++)box(w,glass,.136+j*.069,-1.647+Math.pow(j,2)*.0019,z,.031,.023,.12,0,0,.026*j);
  }
  plate(w,ink,.46,-1.622,.08,.473,.048,2.28,0,0,.21);
  plate(w,0x98acb1,.46,-1.636,.08,.415,.046,2.19,0,0,.21);
  for(const [y,z,r,d] of [[2.8,-9.48,.212,2.37],[3.09,-9.72,.051,2.24]]){
   box(w,r>.06?trim:pearl,.149,y,z,.064,r,d,0);
  }
  // APU, aft pressure bulkhead fairing, rear service hatches and stripe.
  if(!distant){
   if(k===1){
    tube(g,silver,0,.887,-11.425,.146,.235,pi/2);
    tube(g,0x212733,0,.887,-11.553,.106,.031,pi/2);
    s.hull(tail,trim,[[2.38,.159,1.194,.905],[2.61,.148,1.126,1.053]],18);
   }
   beam(w,0x6a8199,.331,.516,-9.15,.61,.083,-7.16,.021);
   for(let i=0;i<4;i++){
    const z=-2.82+.92*i;
    plate(w,0x314664,.579,-1.423,z,.23,.027,.72,0,0,.29);
    plate(w,0x738795,.582,-1.439,z,.164,.016,.639,0,0,.29);
   }
  }
  const stab=group(w,0,.87,-8.71);stab.rotation.set(0,1.57,.108,'ZXY');
  s.hull(stab,pearl,[[0,1.37,.17,0],[3.85,.63,.089,.02,1.24],[4.74,.439,.028,.04,1.53]]);
  for(const x of [3.61,7.31]){
   const z=3.52-x*.49,y=-1.37+.099*x;
   const pod=group(w,x,y,z);pod.name='transport-shell';
   plate(pod,silver,0,.75,-.59,.23,.953,2.39,.173);
   s.hull(pod,0x81929b,[[-2.44,.05,.06,1.02],[-2.12,.18,.31,.964],[-1.53,.215,.46,.89],[-.51,.174,.37,.91],[.35,.08,.11,.78]],12);
   s.hull(pod,pearl,[[-1.59,.58,.58,0],[-.88,.745,.745,0],[.48,.805,.805,0],[1.12,.78,.78,0]],28);
   s.hull(pod,teal,[[.94,.792,.792,0],[1.32,.782,.782,0],[1.43,.741,.741,0]],28);
   s.hull(pod,silver,[[1.35,.782,.782,0],[1.46,.744,.744,0],[1.48,.667,.667,0],[1.33,.636,.636,0]],28);
   for(const [d,r,h,col] of [[-1.58,.598,.24,dark],[-1.74,.53,.16,0x232e42],[-1.84,.48,.042,0x090f19],[-1.907,.272,.197,0x736963],[1.267,.68,.133,0x142234],[.872,.804,.042,trim]])tube(pod,col,0,0,d,r,h,pi/2);
   if(distant)continue;
   for(const a of [-1.07,-.24,.19,.67]){
    const r=a<-.9?.718:.789;
    for(let j=0;j<18;j++){
     const b=j*pi/9;
     box(pod,0x809097,r*Math.sin(b),r*Math.cos(b),a,.26,.029,.019,0,0,-b);
    }
   }
   plate(pod,0x54617a,0,-.782,-.09,.226,.043,.76);
   for(let j=0;j<7;j++)box(pod,0x1b3143,0,-.807,-.36+.081*j,.168,.021,.029);
   plate(pod,0xd89c31,.758,-.193,.25,.014,.146,.286,0,0,-.24);
   s.hull(pod,0x8394a2,[[-1.96,.518,.518,0],[-1.86,.552,.552,0],[-1.67,.59,.59,0]],32);
   tube(pod,0x101e2f,0,0,-1.965,.461,.024,pi/2);
   for(let i=0;i<24;i++){
    const a=pi*i/12;
    box(pod,i%3?0x474f59:0x696d73,.358*Math.sin(a),.358*Math.cos(a),-1.985,.056,.189,.032,0,0,-a+.2);
   }
   s.hull(pod,dark,[[-2.23,.061,.061,0],[-2,.255,.255,0],[-1.94,.27,.27,0]],24);
   for(let j=0;j<24;j++){
    const a=j*pi/12;
    box(pod,0x63707a,-.578*Math.sin(a),.578*Math.cos(a),-1.681,.044,.046,.238,0,0,a);
   }
   for(let j=0;j<21;j++){
    const a=j*2*pi/21;
    box(pod,0x586673,-.386*Math.sin(a),.386*Math.cos(a),1.354,.052,.48,.045,0,0,a-.28);
   }
   orb(pod,silver,0,0,1.336,.194,.194,.258);
   beam(pod,0x8999a0,0,-.801,.8,0,-.604,-1.48,.022);
   if(x<4)orb(pod,-0xfff7d9,0,.89,.422,.114,.081,.062);
  }
 }
 return g;
}

export function airways(){
 const s=new Stage();
 s.fill.color.set(0xb7d8ff);s.fill.groundColor.set(0xd0a3a1);
 s.key.position.set(28,16,-18);s.key.intensity=3.28;
 s.scene.fog=new T.FogExp2(0xadbfe2,.009);
 const routes=[[1,.45,8,-6],[-1,.28,15,-24],[1,.25,4,-46],[-1,.23,9,-58]];
 const fleet=routes.map(([dir,k])=>{
  const a=air(s,s.world,k<.4);a.scale.setScalar(k);
  const vapor=group(s.world);
  for(const x of [-3.61,3.61]){
   const trail=group(vapor,x,-1,-2);
   s.hull(trail,mist,[[-460,.53,.53,0],[-37,.143,.143,0],[-7,.074,.074,0],[-1.81,.005,.005,0]],8);
  }
  vapor.scale.setScalar(k);return {a,vapor,dir};
 });

 s.animate=p=>{
  s.look(-4+8*p,14,30,0,5,-14,40);
  fleet.forEach(({a,vapor,dir},i)=>{
   const [,,y,z]=routes[i],slope=i%2?-.52:.38,yaw=dir*1.57+Math.atan(slope);
   const x=dir*(p-.5)*(i?82:67)+[0,15,19,-24][i];
   a.position.set(x,y,z-x*slope);a.rotation.set(-.046,yaw,(.13-.22*smooth(p,.25,.88))*dir,'YXZ');
   vapor.position.copy(a.position);vapor.rotation.copy(a.rotation);
  });
 };
 return s;
}
// Twin-engine patrol craft. Viewed from astern, their planforms and
// paired variable nozzles have to resolve against the transport's wings.
function jet(s:Stage,k:number){
 const g=group(s.world),{box,tube}=s;
 s.hull(g,0x6a8095,[[-4,.29,.13,.13],[-2.22,1.04,.51,0],[.45,.91,.59,0],[2,.54,.53,.03],[3.72,.29,.24,.01],[5,.015,.02,-.04]],20);
 s.hull(g,glass,[[.21,.16,.04,.51],[1.21,.42,.38,.49],[2.1,.39,.31,.44],[2.96,.19,.06,.36]],16);
 for(const a of sides){
  const side=group(g);side.scale.x=a;
  const foil=group(side);foil.rotation.y=pi/2;
  s.hull(foil,0x63798e,[[.5,2.28,.17,.04,.24],[1.31,1.8,.138,.06,.65],[3.19,.97,.083,.018,1.47],[4.56,.55,.033,.012,2.12]],12);
  s.hull(foil,0x455268,[[.64,1.12,.097,.032,3.07],[1.8,.89,.063,.045,3.44],[2.7,.4,.03,.053,3.96]]);
  const fin=group(side,.77,.23,-2.66);
  fin.rotation.set(-pi/2,0,-.28,'ZXY');
  s.hull(fin,0x516778,[[0,.15,1.31,-.35],[.66,.107,.91,0],[1.77,.058,.54,.62],[1.82,.02,.51,.67]]);
  s.hull(fin,0xc39450,[[1.52,.074,.64,.49],[1.62,.072,.59,.55]]);
  s.beam(side,0x9fbdca,1.14,.105,1.27,4.56,.022,-1.56,.037);
  s.beam(side,0x293f59,1.21,.07,-2.44,4.53,.009,-2.67,.034);
  s.plate(side,0x354259,4.54,.008,-2.18,.12,.116,1.55);
  s.orb(side,a>0?-0xff5947:-0x6dfdd9,4.54,0,-2.88,.05,.054,.093);
  const pod=group(side,.54,-.07,0);
  s.hull(pod,0x374758,[[-4.12,.384,.384,0],[-3.62,.49,.49,0],[-1.4,.55,.53,0],[1.43,.44,.32,-.12],[1.82,.34,.25,-.18]],20);
  for(let i=0;i<4;i++)tube(pod,i%2?0x202938:0x8392a0,0,0,-4.17+i*.114,.396+i*.026,.077,pi/2);
  for(let j=0;j<16;j++){
   const b=j*pi/8;
   box(pod,0x89969c,.376*Math.sin(b),.376*Math.cos(b),-4.15,.103,.041,.23,0,0,-b);
  }
  tube(pod,0x1b2530,0,0,-4.185,.351,.109,pi/2);
  tube(pod,-0xfaa466,0,0,-4.245,.281,.032,pi/2);
  s.orb(pod,-0xffedc9,0,0,-4.375,.16,.16,.26);
 }
 g.name=k<0?'escort-port':'escort-starboard';
 g.scale.setScalar(.73);g.rotation.y=pi;return g;
}
export function flyover(n:number){
 const s=new Stage(n===16),a=air(s),escorts=n===16?sides.map(k=>jet(s,k)):[];
 a.rotation.y=pi;
 const trails=group(a);
 for(const k of sides)for(const x of [3.61,7.31]){
  const plume=group(trails,k*x,-1.37+.099*x,0);
  s.hull(plume,mist,[[-128,.37,.37,0],[-36,.174,.174,0],[-13,.046,.046,0],[-6,.001,.001,0]],10);
 }
 if(n===16){
  s.key.position.set(-8,11,2);s.key.intensity=3.17;
  const rim=new T.DirectionalLight(0x9cbeda,1.47);
  rim.position.set(8,-2,-9);s.scene.add(rim);
  s.scene.fog=new T.FogExp2(0x6784a8,.008);
  s.wakeOpacity(.156);
 }
 s.fill.groundColor.set(n===16?0x758ca7:0xabbec8);
 s.animate=p=>{
  const turn=n===16?smooth(p,.51,1):0,z=n===16?7-41*p:-19+32*p+38*p*p;
  if(n===3){
   // Fade in the wakes as the aircraft clears the camera.
   s.wakeOpacity(.12*smooth(p,.62,.96));
   const x=-5.5+31*p;
   a.position.set(x,6.8+3*p,z);
   a.rotation.set(-.095,.47+.21*p,-.18+.28*smooth(p,.25,.87),'YXZ');
   s.look(-1,0,1.5,x*.93,6.81+p*2,z,55-18*p);
   return;
  }
  a.position.set(-2+6*p+turn*9,5+.8*p,z);a.rotation.set(.035,pi-.14-turn*.55,.085-turn*.49);
  s.look(-3*p,0,0,a.position.x*.76,4.4-.6*p,z-3,62-21*p);
  escorts.forEach((g,i)=>{const k=sides[i];const join=smooth(p,.09+i*.08,.71+i*.12);
   g.position.set(k*(25-13.33*join)+a.position.x+(i?.9:-3.9)*turn,1.47+2.04*i+.58*join-1.74*i*turn,z+6.5-6*p+i*1.47);
   g.rotation.set(.018,pi-.14-.42*turn+k*.22*(1-join),k*.26*(1-join)-.38*turn,'YXZ')});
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
