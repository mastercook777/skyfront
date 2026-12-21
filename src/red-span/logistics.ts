import * as T from 'three';
import {createBattleUnitModel} from '../unit-art';
import type {Director} from '../lifeline-director';
import {type Arrival,garage,gate,serviceTime,touchdown} from './dispatch';
import {Kit,iron,slate,glass,dark,white,cement,orange} from './kit';

const rust=0xb73f22,paint=0xe55b20,light=0xffdb75,deep=0x1b212b;
const smooth=T.MathUtils.smoothstep;
type Height=(x:number,z:number)=>number;

// A short twin-boom sky crane. Four ducted fans straddle the open belly.
// The pilot pod is forward of the hoist, leaving the chassis visible below.
function airframe(){
 const rig=new T.Group(),k=new Kit(rig),{box,beam,oval,cyl}=k;
 box(deep,0,0,0,1.21,.68,4.56);
 box(rust,0,.31,0,1.36,.43,3.84);
 box(white,0,.54,.37,.66,.08,2.18);
 box(paint,0,.63,1.31,.68,.08,.48);
 oval(paint,0,-.04,2.03,.93,.76,1.15);
 oval(glass,0,.22,2.38,.81,.47,.86);
 box(iron,0,.61,2.66,.085,.09,1.02,0,.43);
 box(iron,0,-.44,2.68,1.14,.28,.68);
 box(light,0,-.48,3.03,.46,.1,.08);
 box(dark,0,.48,-1.31,.9,.38,1.41);
 for(let j=0;j<5;j++)box(slate,0,.7,-1.86+j*.22,.79,.11,.08,0,-.26);
 for(const side of [-1,1]){
  box(slate,side*.84,-.12,-.9,.36,.44,3.7);
  box(cement,side*1.06,.18,-2.36,.15,1.18,1.37,0,-.42);
  box(paint,side*1.06,.72,-2.58,.18,.37,1.32,0,-.42);
  box(white,side*1.02,.32,-2.54,1.61,.12,.75,side*.18);
  beam(iron,[side*.42,-.31,1.37],[side*.91,-.91,1.56],.09);
  box(deep,side*.91,-.94,1.44,.18,.15,.73);
  for(const z of [-1.24,1.26]){
   const x=1.73*side;
   box(white,side*1.03,.03,z,.98,.2,.95);
   cyl(dark,x,0,z,.96,.58);
   cyl(paint,x,.22,z,.98,.26);
   cyl(iron,x,.37,z,.83,.1);
   cyl(deep,x,.438,z,.71,.076);
   cyl(slate,x,.5,z,.25,.13);
   for(let j=0;j<6;j++)box(iron,x,.48,z,1.34,.047,.071,j*Math.PI/6);
   cyl(orange,x,-.33,z,.65,.17);
   cyl(light,x,-.44,z,.52,.12);
   box(light,x+side*.97,.14,z,.08,.11,.26);
  }
 }
 k.bake(false);
 rig.scale.set(.88,1,.93);return rig;
}
function sling(scene:T.Scene,h:Height){
 const root=new T.Group(),jet=airframe(),crate=new T.Group();
 scene.add(root);root.add(jet,crate);
 const k=new Kit(crate);
 k.box(iron,0,.01,0,3.85,.15,2.6);
 for(const s of [-1,1]){
  k.box(paint,0,.105,s*1.24,3.85,.16,.13);
  for(const j of [-1,1])k.box(light,j*1.55,.19,s*1.24,.48,.08,.13);
 }
 k.bake(false);
 const cables=new T.Group(),w=new Kit(cables);
 for(const a of [-1,1])for(const b of [-1,1])w.beam(iron,[a*1.64,0,b*1.21],[a*.46,1,b*.63],.036);
 w.bake(false);root.add(cables);
 const flash=new T.Mesh(new T.SphereGeometry(.16,7,5),new T.MeshBasicMaterial({color:0xff4e19}));
 flash.position.set(0,.88,-1.33);jet.add(flash);
 const shadow=new T.Mesh(new T.CircleGeometry(1,30),new T.MeshBasicMaterial({color:0x16141a,transparent:true,opacity:.34,depthWrite:false}));
 shadow.rotation.x=-Math.PI/2;shadow.scale.set(2.94,2.58,1);root.add(shadow);
 const zone=new T.Mesh(new T.RingGeometry(1.38,1.55,36,1,0,Math.PI*.72),new T.MeshBasicMaterial({color:0xff701c,transparent:true,depthWrite:false}));
 zone.rotation.x=-Math.PI/2;const opposite=zone.clone();opposite.rotation.set(0,0,Math.PI);zone.add(opposite);scene.add(zone);
 const grit=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshBasicMaterial({color:0xd6bb8a,transparent:true,opacity:.42,depthWrite:false}),18);
 grit.frustumCulled=false;root.add(grit);
 const bits=new T.Object3D();
 const models=new Map<Arrival['role'],T.Group>();
 let previous:Arrival|undefined;
 return (flight?:Arrival)=>{
  root.visible=!!flight;zone.visible=false;
  if(!flight)return;
  const {x,z,age:t,via,released,role}=flight;
  if(flight!==previous){
   previous=flight;
   let payload=models.get(role);
   if(!payload){
    payload=createBattleUnitModel(role,true);
    payload.rotation.y=-Math.PI/2;payload.position.y=.12;
    models.set(role,payload);crate.add(payload);
   }
   for(const obj of models.values())obj.visible=obj===payload;
  }
  const landing=h(x,z),approach=1-smooth(t,0,3.23),depart=smooth(t,touchdown+.24,touchdown+3.35);
  const run=depart*79-approach*93;
  const north=via==='north',a=x+(north?run:0),b=z+(north?0:run),floor=h(a,b);
  const hover=landing+6.1+14*approach+19*depart;
  const y=Math.max(floor+5.7,hover)+.057*Math.sin(t*7);
  root.position.set(a,0,b);
  jet.position.y=y;
  jet.rotation.set(.15*Math.sin(t*2)*approach-.18*Math.sin(depart*3),north?Math.PI/2:0,.07*Math.cos(t*3)*approach,'YXZ');
  flash.visible=Math.sin(14*t)>.25;
  const lower=smooth(t,2.93,touchdown);
  crate.position.y=T.MathUtils.lerp(y-3.8,landing+.025,lower);
  crate.visible=!released;
  const len=(y-crate.position.y-.43)*(1-smooth(t,touchdown,touchdown+.42));
  cables.visible=len>.06;cables.position.y=y-.43-len;cables.scale.y=len;
  shadow.position.y=floor+.15;
  zone.visible=t>1.15&&!released;
  zone.position.set(x,landing+.19,z);zone.rotation.z=t*2;
  zone.material.opacity=.7+.27*Math.sin(t*14);
  grit.visible=t>2.25&&t<5.52;
  if(grit.visible){
   for(let j=0;j<18;j++){
    const life=(t*1.33+j*.377)%1,r=1.1+life*3.4;
    bits.position.set(Math.cos(j*2.4)*r,floor+.21+life*.62,Math.sin(j*2.4)*r);
    bits.scale.set(.61,.28,.33).multiplyScalar(Math.sin(life*Math.PI)*smooth(t,2.25,3)*(1-smooth(t,4.68,5.52)));
    bits.updateMatrix();grit.setMatrixAt(j,bits.matrix);
   }
   grit.instanceMatrix.needsUpdate=true;
  }
 };
}

// East Freight's existing office remains the radio post. Fit a drive-through
// service apron to the neighboring warehouse and a covered exit at Kiln Works.
function depots(scene:T.Scene,h:Height){
 const local=new T.Group(),k=new Kit(local),{box,cyl,beam}=k;
 const base=h(garage.x,garage.z);
 local.position.set(garage.x,base,garage.z);
 scene.add(local);
 const blue=0x235c8a;
 for(const s of [-1,1]){
  box(iron,s*2.02,1.45,-1.8,.33,3.1,4.75);
  box(blue,s*2.09,1.51,.66,.53,3.04,.49);
  box(white,s*2.09,2.42,.92,.55,.23,.05);
  for(let i=0;i<3;i++)box(orange,s*2.1,.35+i*.38,.935,.42,.18,.045,0,0,-.32);
  box(white,s*1.34,.109,1.43,.095,.055,2.14);
  for(let i=0;i<4;i++)box(iron,s*.99,.101,.9+i*.51,.45,.06,.21);
  beam(orange,[s*1.85,2.02,.25],[s*1.85,3.25,1.26],.074);
 }
 box(deep,0,1.48,-1.15,3.95,3,.18);
 box(iron,0,3.16,-1.56,4.83,.41,5.32);
 box(blue,0,3.41,-1.56,4.5,.13,5.07);
 box(white,0,3.51,-.35,4.47,.09,.23);
 for(let j=-2;j<=2;j++)box(slate,j*.68,3.6,-3,.56,.18,1.6);
 // White hull and turret recognition mark on the armored roof.
 box(white,0,3.6,-1.32,2.33,.08,.32);
 box(white,-.15,3.6,-1.76,1.24,.08,.54);
 box(white,.72,3.6,-1.79,.92,.08,.11);
 for(let j=-1;j<2;j++)cyl(blue,j*.63,3.65,-1.3,.089,.05);
 box(orange,0,2.96,1.07,3.86,.24,.13);
 box(slate,0,.049,1.18,3.83,.09,3.35);
 k.bake(false);
 // Segmented roof strip mirrors the actual service clock. Edge lamps
 // lead the replacement out through the open bay.
 const pit=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),14),m=new T.Object3D();
 const bulb=new T.Color();pit.frustumCulled=false;local.add(pit);
 for(let i=0;i<14;i++){
  if(i<8){m.position.set((i-3.5)*.46,3.7,-.23);m.scale.set(.34,.11,.27);}
  else {m.position.set(i%2?1.88:-1.88,.14,1.45+Math.floor((i-8)/2)*.82);m.scale.set(.19,.12,.54);}
  m.updateMatrix();pit.setMatrixAt(i,m.matrix);
 }
 const door=new T.Group(),d=new Kit(door);local.add(door);
 for(let i=0;i<9;i++)d.box(i===1?orange:slate,0,-.157-i*.303,0,3.81,.281,.17);
 d.bake(false);door.position.set(0,2.89,.58);
 const lamps=new T.Mesh(new T.BoxGeometry(2.48,.19,.22),new T.MeshBasicMaterial({color:0xff9b35}));
 lamps.position.set(0,2.89,1.12);local.add(lamps);
 const tunnel=new T.Group(),s=new Kit(tunnel);
 tunnel.position.set(gate.x,h(gate.x,gate.z),gate.z);scene.add(tunnel);
 s.box(deep,0,1.9,1.87,5.7,3.8,.5);
 s.box(iron,0,3.82,.74,6.12,.55,9);
 s.box(rust,0,4.1,.78,5.72,.14,8.9);
 for(const a of [-1,1]){
  s.box(iron,a*2.75,1.8,.74,.59,3.9,8.96);
  s.box(paint,a*2.75,2,-3.77,.45,3.94,.26);
  s.box(light,a*1.82,3.62,-3.78,.87,.16,.18);
 }
 for(const a of [-1,1]){
  s.box(iron,a*2.7,4.19,.78,.27,.2,8.95);
  for(let i=0;i<5;i++){
   s.box(slate,a*1.35,4.23,-2.7+i*1.68,2.42,.17,1.35);
   s.box(cement,a*2.75,4.34,-2.7+i*1.68,.29,.2,.62);
  }
 }
 s.box(iron,0,4.4,.85,.28,.2,8.23);
 s.box(paint,0,4.47,-2.95,5.77,.13,.39);
 s.bake(false);
 return (time:number,d?:Director)=>{
  const active=d?.powered&&!d.battle?.escort;
  const open=!!d&&(d.rolling>0||active&&d.service>serviceTime-2);
  const filled=!active?0:d!.armor.length>=d!.bays?8:Math.floor(8*d!.service/serviceTime);
  for(let i=0;i<14;i++){
   const lit=i<8?i<filled:open&&Math.floor(time*7)%3===Math.floor((i-8)/2);
   pit.setColorAt(i,bulb.setHex(lit?(i<8?0x69fff1:0xffcb5b):0x172b35));
  }
  pit.instanceColor!.needsUpdate=true;
  door.scale.y=1-.97*(open&&d?d.rolling>0?smooth(d.rolling,0,.8):smooth(d.service,serviceTime-2,serviceTime-.45):0);
  lamps.material.color.setHex(open?Math.sin(time*14)>0?0xff8221:0xffdf62:active?0x52ffee:0x593c30);
 };
}
export function logistics(scene:T.Scene,h:Height){
 const apron=depots(scene,h);
 const pool=Array.from({length:4},()=>sling(scene,h));
 for(const show of pool)show();
 return (time:number,d?:Director)=>{
  apron(time,d);
  const active=d?.battle?.dispatch.traffic.filter(a=>a.via!=='road'&&a.age>=0);
  for(let i=0;i<pool.length;i++)pool[i](active?.[i]);
 };
}
