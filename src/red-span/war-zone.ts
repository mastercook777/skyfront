import * as T from 'three';
import type {Director} from '../lifeline-director';
import {type Point} from '../map';
import {Kit,iron,white,orange,dark,slate,cement,glass} from './kit';
import {aftermath,dressing} from './aftermath';
import {dial} from './signals';
import {seed,clamp} from './land';

const blue=0x157696,cyan=0x62fff3,khaki=0x95875c,olive=0x50563e,ash=0x342d29,coal=0x26262a;
function bastion(parent:T.Scene,south:boolean){
 const group=new T.Group();parent.add(group);
 const k=new Kit(group),{box,cyl,beam}=k;
 // Blast revetments flank the two lanes. Leave the firing line and centre pad open.
 const panel=(x:number,z:number,yaw:number)=>k.group([x,0,z],yaw,()=>{
  box(iron,0,.12,0,2.54,.24,.94);
  box(olive,0,.63,0,2.33,1.09,.55);
  box(khaki,0,1.19,0,2.4,.13,.6);
  for(const a of [-1,1]){
   box(iron,1.12*a,.7,0,.16,1.44,.76);
   box(orange,1.12*a,1.32,0,.18,.18,.78);
   box(blue,.56*a,.77,.295,.95,.65,.08);
   box(white,.56*a,.97,.34,.87,.08,.04);
  }
  for(let j=-3;j<=3;j++)box(j%2?orange:dark,j*.27,.34,.32,.23,.23,.07,0,0,-.32);
 });
 if(!south){
  panel(-5.45,-2.98,-1.05);panel(-5.5,3.01,-2.13);
  panel(-3.4,4.34,-.33);
  // Communications station on the freight office. A folded awning, aerial
  // array, map tables, guy lines and a beacon give the post its own silhouette.
  const y=2.32;
  box(dark,.85,y,-6.45,6.7,.48,3.88);
  box(blue,.9,y+.8,-6.2,4.7,1.5,2.6);
  box(glass,.9,y+1,-4.85,4.55,.59,.18);
  for(let i=-1;i<=2;i++)box(cyan,i+.35,y+1,-4.73,.78,.15,.07);
  for(const s of [-1,1]){
   box(olive,.9+s*1.31,y+1.85,-6.25,2.75,.18,3.38,0,0,-s*.29);
   box(white,.9+s*1.31,y+1.97,-6.1,2.75,.05,.29,0,0,-s*.29);
   box(iron,.9+s*2.4,y+.85,-4.66,.14,1.7,.14);
   beam(white,[-1.97,y+4.9,-6.3],[-1.97,y,-6.3+s*1.72],.035);
  }
  cyl(iron,-1.97,y+2.8,-6.3,.11,5.6);
  for(let j=0;j<4;j++){
   box(j%2?white:orange,-1.97,y+2.2+j*.72,-6.3,.19,.7,.19);
   box(slate,-1.97,y+4.6+j*.25,-6.3,1.95-j*.35,.07,.1);
  }
  box(blue,-1,y+3.59,-6.31,1.95,1,.085);
  box(orange,-1.64,y+3.59,-6.24,.22,1,.05);
  box(white,-.76,y+3.75,-6.24,1.31,.17,.05);
 }else{
  panel(-1,5.7,0);panel(5.22,1.93,-1.09);panel(6,-1.96,-1.56);
  // Supply and casualty station, generator, ammunition racks and lit landing chevrons.
  box(dark,3.96,.12,-3.14,3.2,.24,1.69);
  box(olive,3.96,.77,-3.14,3.08,1.35,1.55);
  for(const s of [-1,1])box(white,3.96,1.61,-3.14+s*.46,3.24,.12,1.04,0,s*.38);
  box(orange,3.96,.96,-2.35,.93,.21,.08);box(orange,3.96,.96,-2.35,.23,.88,.08);
  for(let i=0;i<4;i++){
   const x=-3.53+i*.72;
   box(olive,x,.52,3.47,.65,1.04,.93);
   for(const s of [-1,1])box(khaki,x+s*.21,.54,3.47,.065,1.09,.96);
  }
  for(let i=0;i<2;i++)for(const s of [-1,1])box(cyan,.47*s,.135,-1.42+i*.87,1.02,.08,.16,-s*.57);
 }
 for(const [x,z] of south?[[5,3.3],[-2.6,5.3]]:[[-5.3,2.1],[-5.3,-2.1]]){
  cyl(iron,x,1.66,z,.085,3.32);
  box(dark,x,3.21,z,1.12,.45,.38);
  for(const s of [-1,1])box(0xffefb9,x+.26*s,3.24,z+.2,.43,.33,.16);
 }
 k.bake(false);return group;
}

export function warZone(scene:T.Scene,sites:Point[],groundY:(x:number,z:number)=>number){
 const k=new Kit(scene),{box,oval,cyl,beam}=k,rand=seed(72018);
 const pits:{x:number;y:number;z:number;scale:number}[]=[];
 function crater(x:number,z:number,y:number,r:number){
  oval(0x614b39,x,y+.035,z,r,.075,r*.85);
  oval(ash,x-.05,y+.071,z,r*.84,.062,r*.67);
  oval(coal,x,y+.096,z,r*.53,.062,r*.53);
  for(let i=0;i<17;i++){
   const a=i*2.4,d=r*(.66+rand()*.77),s=.08+rand()*.18;
   box(i%3?ash:0x88735a,x+d*Math.cos(a),y+.085,z+.85*d*Math.sin(a),s*1.7,s,s,rand()*5,rand()*.72);
  }
 }
 function hulk(x:number,z:number,y:number,yaw:number,r:number){
  crater(x,z,y,2.3*r);
  k.group([x,y,z],yaw,()=>{
   box(ash,0,.44,0,3.7,.73,1.86,.05,.1,.03);
   box(coal,1.07,1.04,.13,1.31,1.22,1.85,.08,.16);
   box(iron,1.4,1.29,.13,1.14,.43,1.92,.08,.16);
   box(0x95644b,-.65,.96,0,1.95,.44,1.96,0,.3);
   for(const s of [-1,1])for(const a of [-1.17,-.49,1.13])cyl(coal,a,.38,s*.89,.41,.32,Math.PI/2);
   for(let i=0;i<7;i++)box(i%2?ash:iron,-1.55+i*.37,1.17,0,.12,.36,1.77,.18,rand(),.33);
  });
  pits.push({x,y:y+1,z,scale:r});
 }
 // A shell walked across the halted line, tore up the rail siding and knocked
 // out the lead escort. The road centre remains clear for the final convoy.
 hulk(-98.1,2.5,-.03,-.57,1.1);hulk(-119,-1.73,0,.26,.88);
 hulk(-11.9,4.9,0,-.25,.87);hulk(-138,-59,13.49,.5,.64);
 hulk(-13,-89,-4.6,.5,.88);hulk(7,52,-4,1.41,.83);
 for(const [x,z,r] of [[-126,2.5,1.24],[-113,2.46,1.25],[-109,-1.7,1.1],[-101,-1.68,1.4],[-16,-2.7,1.4],[-11,-1.2,.91],[8,4,1.3],[-126,-58,1.4],[-138,-64,1.15],[-21,-75,1.6],[-18,-92,1.05]])
  crater(x,z,groundY(x,z),r);
 for(let j=0;j<16;j++){
  const x=-126+j*1.7;
  box(j%3?olive:khaki,x,.36,2.13,1.48,.7,.64,.14*rand());
  box(white,x,.61,2.13,.13,.27,.68);
 }
 // Fire trenches and a collapsed antenna at the two extraction sites.
 for(const [i,p] of sites.entries()){
  const y=groundY(p.x,p.z);
  for(let n=-3;n<=3;n++)for(let row=0;row<2;row++)
   oval(row?khaki:olive,p.x+n*.86+.18*row,y+.18+row*.28,p.z-2.2,.49,.23,.39);
  for(const s of [-1,1]){
   const x=p.x+3.2*s;
   cyl(iron,x,y+1,p.z-.77,.08,2);box(orange,x,y+1.8,p.z-.77,.5,.36,.5);
   box(olive,x,y+.41,p.z-1.75,.86,.82,.77);
  }
  // The firing step is between the rescuable team and the eastern patrol.
  for(let j=-2;j<=2;j++)for(let row=0;row<3;row++)
   oval(row===2?khaki:olive,p.x+2.35-.1*row,y+.145+row*.247,p.z+j*.71+.13*(row%2),.37,.18,.43);
  for(let n=0;n<3;n++){
   box(olive,p.x-2.2+n*.76,y+.31,p.z+1.18,.71,.6,.54);
   box(khaki,p.x-2.2+n*.76,y+.34,p.z+1.18,.074,.65,.55);
  }
  if(i)for(const s of [-1,1])beam(iron,[p.x-1,y+.26,p.z+4+s*.3],[p.x+5,y+.6,p.z+2+s*.19],.1);
 }
 dressing(k,sites,groundY);
 k.bake(false);
 const debris=aftermath(scene,groundY);
 const walls=[bastion(scene,false),bastion(scene,true)];
 const fires=smokePlumes(scene,pits);
 const signal=smokePlumes(scene,[{x:0,y:0,z:0,scale:.62}],true);
 const glow=new T.MeshBasicMaterial({color:0x83ffff});
 const beacons=sites.map(p=>{
  const flare=new T.Mesh(new T.SphereGeometry(.28,10,6),glow);
  flare.position.set(p.x-3.2,groundY(p.x,p.z)+2.17,p.z-.77);scene.add(flare);return flare;
 });
 const warning=dial(scene);
 const slug=new T.Mesh(new T.SphereGeometry(.36,8,6),new T.MeshBasicMaterial({color:0xffdf72}));scene.add(slug);
 const trail=new T.Mesh(new T.CylinderGeometry(.045,.18,1,7),new T.MeshBasicMaterial({color:0xff9954,transparent:true,opacity:.79}));
 scene.add(trail);
 const before=new T.Vector3(),up=new T.Vector3(0,1,0);
 const built=[0,0];
 return (t:number,dt:number,d?:Director)=>{
  const rescued=d?.rescued??0;
  fires(t);debris(d);
  // Launch smoke from the left beacon, clear the centre of the pad.
  const pad=d?.pad;
  signal(t,d&&pad&&d.phase!=='arrival'&&d.phase!=='intervention'&&d.waiting.length>0&&d.battle?.beat!=='guns'
   ?{x:pad.x-3.2,y:groundY(pad.x-3.2,pad.z-.77)+1.88,z:pad.z-.77}:undefined);
  walls.forEach((o,i)=>{
   const goal=clamp((rescued-i*3)/3);
   built[i]=Math.min(goal,built[i]+dt*.52);
   o.visible=!!built[i];o.scale.y=Math.max(.01,1-(1-built[i])**3);
   const b=beacons[i];b.visible=i===(rescued<3?0:1)&&rescued<6&&d?.phase==='airlift';
   b.scale.setScalar(.64+.22*Math.sin(t*7));
  });
  const r=d?.battle?.round;
  slug.visible=trail.visible=!!r;
  if(!r)warning.hide();
  if(r){
   const u=r.age/2.25;
   warning.show(r.to.x,r.to.z,3.8,0xff491c,t,u,2);
   const arc=(v:T.Vector3,q:number)=>{v.lerpVectors(r.from,r.to,q);v.y+=56*q*(1-q);};
   arc(slug.position,u);arc(before,Math.max(0,u-.065));
   trail.scale.y=before.distanceTo(slug.position);
   trail.position.lerpVectors(before,slug.position,.5);
   trail.quaternion.setFromUnitVectors(up,before.sub(slug.position).normalize());
  }
 };
}

// One billboard batch. Wind shear carries soot off the road. The base pulses
// yellow and spits embers, the upper layers cool and spread.
function smokePlumes(scene:T.Scene,pits:{x:number;y:number;z:number;scale:number}[],signal=false){
 const count=18;
 const plumes=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
  transparent:true,depthWrite:false,defines:signal?{EXTRACT:1}:{},
  vertexShader:`
   varying vec2 v; varying float life;
   void main(){
    v=uv*2.-1.; life=instanceMatrix[2][2];
    vec4 p=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
    p.xy+=position.xy*vec2(instanceMatrix[0][0],instanceMatrix[1][1]);
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`
   varying vec2 v; varying float life;
   void main(){
    vec2 p=v;
    float a=atan(p.y,p.x)+life*7.;
    float f=length(p)+.065*sin(a*5.)+.067*cos(8.*a+life*12.);
    float hot=1.-smoothstep(.035,.195,life);
    vec3 c=mix(vec3(.049,.046,.046)+life*.20,vec3(1.,.12,.003),hot);
    c+=vec3(.8,.59,.093)*hot*(1.-smoothstep(.05,.61,f));
    #ifdef EXTRACT
     c=mix(vec3(.02,.81,.49),vec3(.55,1.,.88),life);
    #endif
    gl_FragColor=vec4(c,(1.-smoothstep(.27,1.,f))*(1.-life)*(.56+.44*hot));
    #include <colorspace_fragment>
   }`
 }),pits.length*count);
 plumes.frustumCulled=false;plumes.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(plumes);
 const m=new T.Matrix4();
 return (t:number,source?:{x:number,y:number,z:number})=>{
  if(signal){
   plumes.visible=!!source;
   if(!source)return;
   plumes.position.set(source.x,source.y,source.z);
  }
  pits.forEach(({x,y,z,scale},i)=>{
   for(let j=0;j<count;j++){
    const q=(t*(.184+i*.004)+i*.31+1-j/count)%1;
    const w=(1.7+q*6+.5*Math.sin(t*6+j))*scale;
    m.makeScale(w,w*(q<.14?1.55:1.12),q);
    m.setPosition(x+((signal?-5:7)*q*q+Math.sin(j+i)*q*1.35)*scale,y+(q*12+.22)*scale,z-q*4+Math.cos(3*j)*q);
    plumes.setMatrixAt(i*count+j,m);
   }
  });
  plumes.instanceMatrix.needsUpdate=true;
 };
}
