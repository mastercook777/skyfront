import * as T from 'three';
import {Kit,cement,dark,glass,iron,orange,pearl,red,slate,white,keep,V} from './kit';
import {ground,seed} from './land';
import {roof} from './works';
const rust=0xa65033,cyan=0x2a8088,yellow=0xf7b735,navy=0x2b5b75;

function hall(k:Kit,x:number,z:number,w:number,d:number,h:number,paint:number,base=63){
 const {box}=k;
 keep(x,z,base+h+2,w*.51,d*.51);
 k.group([x,base,z],0,()=>{
  box(slate,0,0,0,w+2,2,d+2);box(white,0,h*.77,0,w,h*.43,d);box(paint,0,h*.32,0,w+.4,h*.55,d+.4);
  box(iron,0,h*.81,0,w+.46,1.87,d+.46);box(paint,0,h,0,w+1.66,1.5,d+1.86);
  roof(k,x,z,w,d,h,paint);
  for(let s of [-1,1]){
   for(let a=-w/2+2;a<w/2;a+=5.6)box(cement,a,h*.5,s*(d/2+.27),.64,h,.61);
   for(let a=-w*.34;a<w*.42;a+=10){
    box(dark,a,3,s*(d/2+.47),6,6,.55);box(orange,a,6.5,s*(d/2+.8),7,.55,1.4)
   }
  }
 });
}
function crane(k:Kit,x:number,y:number,z:number,yaw:number){
 const {box,beam,cyl}=k;keep(x,z,y+43,9);
 k.group([x,y,z],yaw,()=>{
  for(const s of [-1,1]){
   box(iron,s*6,1,0,3,3,19);
   for(const t of [-1,1])beam(yellow,[s*6,2,t*7],[s*3,17,t*3],2.5,2.5)
  }
  cyl(iron,0,17,0,6,4);
  box(yellow,-1,21,0,15,6,10);box(dark,-7,21,0,5,5.6,11);box(glass,5,23,2,5,4,6);
  for(const s of [-1,1]){
   beam(orange,[-3,22,s*3],[-7,42,s*1.6],1.7,1.7);
   beam(dark,[-7,42,s*1.6],[36,32,s*1.6],.23);
   beam(yellow,[3,22,s*3],[36,32,s*1.45],1.6,1.5);
   beam(slate,[35,32,s],[35,13,s],.19);
  }
  box(slate,35,13,0,2,2,4);box(white,-7,42,0,3,2,5)
 })
}
function tractor(k:Kit,x:number,z:number,col:number){
 const {box,cyl}=k;
 k.group([x,64.36,z],0,()=>{
  box(iron,0,.91,0,11.5,.79,3);box(col,-1.5,2.65,0,8,2.95,3.18);
  box(white,4,2.31,0,3.25,2.78,3);box(glass,4.62,2.94,0,2.25,.97,3.1);
  box(dark,5.57,2.93,0,.28,.98,2.84);box(slate,5.68,1.34,0,.38,.63,3.21);
  box(iron,-1.6,4.16,0,7.76,.26,3.22);
  for(const s of [-1,1]){
   box(iron,3.36,2.97,s*1.54,.23,1.33,.2);
   box(orange,4.23,1.77,s*1.54,1.97,.24,.14);
   box(iron,5.33,3.12,s*1.76,.42,.78,.35);
   box(cement,-5.24,2.57,s*1.58,.48,3.04,.17);
   box(0xffefae,5.68,2.04,s*1.05,.25,.44,.54);
  }
  for(let a of [-4,-2,4])cyl(dark,a,.76,0,.78,3.35,Math.PI/2);
  for(let i=-5;i<=2;i+=1.2)box(0x655f55,i,2.7,0,.08,2.6,3.22)
 })
}
export function freight(k:Kit,column=k,surfaced=false){
 const {box,cyl,beam}=k,random=seed(451);
 // Tactical paving owns the top face. Only the exposed rim needs a backing.
 if(surfaced){
  for(const s of [-1,1]){
   box(slate,322,62.93,-38+77.65*s,210,1.04,.7);
   box(slate,322+104.65*s,62.93,-38,.7,1.04,155);
  }
 }else box(0x787f79,322,63,-38,210,1,156);
 for(let z of [-101,-57,-14,35])box(white,324,63.66,z,200,.12,.46);
 for(let x of [253,321,390])hall(k,x,-88,51,26,14,x===253?cyan:navy);
 hall(k,351,-37,44,26,21,0xaf6036);hall(k,395,-37,25,27,11,navy);
 hall(k,246,23,38,23,12,cyan);
 for(let a=0;a<6;a++)for(let b=0;b<5;b++){
  const x=238+a*14,z=-64+b*7;
  for(let s=0;s<(random()>.6?1:2);s++){
   const c=[rust,cyan,cement,iron,orange][Math.floor(random()*5)];
   box(c,x,65.6+4.2*s,z,13,4,5.65);box(slate,x+6.52,65.5+4.2*s,z,.18,3.69,4.9);
   for(let t=-5;t<6;t+=2)box(c,x+t,65.61+s*4.2,z,.34,3.82,6)
  }
 }
 for(const z of [-71,-24])box(iron,274,64,z,106,.42,1.8);
 for(const x of [275,311]){
  for(const z of [-71,-24])box(yellow,x,74,z,3,22,3);
  box(orange,x,86,-47,5,4,60);box(white,x+2,83,-43,4,4,8);box(dark,x+3,83,-43,4,2,8.1)
 }
 keep(275,-47,89,50,27);
 // Trackside dispatch tower: twin orange shoulders, ribbon glass and cantilevered roof.
 box(cement,290,79,21,14,32,14);box(navy,290,91,21,15,37,10);
 for(let y of [93,98,103]){
  box(orange,290,y,21,23,1.2,21);box(glass,290,y+2.36,21,21,3.6,19);
  for(let s=-8;s<=8;s+=4)box(white,290+s,y+2.3,21,.4,4,19.5)
 }
 box(white,290,108,21,25,2,23);cyl(dark,290,119,21,.6,24);
 box(red,290,129,21,5,.81,.81);keep(290,21,130,13);
 for(let s of [0,1])crane(k,222,63,-48+s*68,Math.PI+.37*s);
 for(let i=0;i<13;i++)tractor(column,-237-i*14,4.4,[cyan,rust,navy,0x988057][i%4]);
 for(let x of [-274,-323,-372])hall(k,x,-26,35,21,11,0x537780);
 for(let i=0;i<11;i++){
  const x=-414+i*16;if(Math.abs(x+366)<17)continue;box(iron,x,64,25,15,1.5,4);box(i%3?rust:navy,x,67,25,15,4.8,4.2)
 }
 for(let z of [23,27])for(const [x,w] of [[-401,46],[-309,90]])box(dark,x,63.52,z,w,.48,.48);
 for(let x of [-234,-273,-309]){
  for(let z of [-11,10])box(white,x,70,z,.69,13,.69);
  box(slate,x,76,0,.79,.63,22);box(cyan,x,75,0,1.2,3,10)
 }
}
export function industry(k:Kit,surfaced=false){
 const {box,cyl,beam}=k;
 if(surfaced){
  for(const s of [-1,1]){
   box(0x8d8270,461,23.55,362+84.15*s,235,1.15,.7);
   box(0x8d8270,461+117.15*s,23.55,362,.7,1.15,168);
  }
 }else box(0x8d8270,461,23.66,362,235,1.1,169);
 for(const x of [401,445])for(const z of [302,339]){
  cyl(white,x,35,z,15,22);cyl(orange,x,39,z,15.14,3);cyl(slate,x,46,z,15.23,1.22);
  cyl(cement,x,47,z,14,.56);cyl(dark,x,48,z,5,.95);
  keep(x,z,49,15)
 }
 for(const x of [388,432,477])hall(k,x,413,37,28,16,0x9d4029,24);
 for(let i=0;i<3;i++){
  const x=511+24*i,z=307;
  const height=i===1?98:73;
  k.add(new T.CylinderGeometry(.63,1,1,20),rust,x,24+height/2,z,6,height,6);
  for(let j=0;j<5;j++)cyl(j%2?white:red,x,24+height-j*6,z,4+j*.18,6.2);
  cyl(dark,x,27.2+height,z,3.9,.5);keep(x,z,28+height,7);
  box(dark,x,41,345,12,33,19);box(orange,x,58,345,14,2,21);
  for(let a of [-1,1]){
   beam(iron,[x+a*3,46,306],[x+a*3,54,340],1.6);
   beam(cement,[x+a*3,49,345],[x+a*3,31,356],1.67)
  }
 }
 for(let y of [31,34])for(let z of [362,387])beam(y===31?white:orange,[383,y,z],[566,y,z],1.21);
 for(let x=390;x<570;x+=16)for(let z of [362,387])box(slate,x,29.5,z,1.5,11,4);
 const profile=[new T.Vector2(19,0),new T.Vector2(16,12),new T.Vector2(13,24),new T.Vector2(12,38),new T.Vector2(13.5,47)];
 const chimney=new T.LatheGeometry(profile,30);
 for(let z of [398,441]){
  const x=554;
  k.add(chimney,cement,x,25,z,1,1,1);cyl(iron,x,70,z,13.4,1);cyl(dark,x,61,z,11.82,1);
  for(let i=0;i<20;i++){
   const t=i*.314;
   beam(slate,[x+19*Math.cos(t),24,z+19*Math.sin(t)],[x+17*Math.cos(t+.22),34,z+17*Math.sin(t+.22)],.55)
  }
  keep(x,z,73,19)
 }
 crane(k,360,24,317,2.4);
}
export function highwatch(k:Kit,scene:T.Scene){
 const {cyl,box,beam,oval}=k;
 const dish=new T.Group();scene.add(dish);dish.position.set(-445,229,-370);
 const d=new Kit(dish);
 d.group([0,0,0],0,()=>{
  const points=Array.from({length:14},(_,i)=>new T.Vector2(i*2.24,i*i*.068));
  const panel=new T.LatheGeometry(points,48);
  d.add(panel,pearl,0,0,0,1,1,1);
  for(let i=0;i<24;i++){
   const a=i*Math.PI/12,x=Math.cos(a),z=Math.sin(a);
   for(let j=1;j<=5;j++)d.beam(slate,[x*(j-1)*5.83,(j-1)**2*.46-.43,z*(j-1)*5.83],[x*j*5.83,j*j*.46-.43,z*j*5.83],.36);
   if(i%6===0)d.beam(iron,[x*26,9.78,z*26],[0,23,0],.58)
  }
  d.cyl(orange,0,23,0,2,3);d.oval(dark,0,1,0,4,2,4)
 },.91);
 d.bake(false);
 cyl(cement,-445,208,-370,17,19);cyl(orange,-445,217,-370,17.8,2);
 for(let j of [-1,1])box(iron,-445+j*8,224,-370,5,16,9);
 keep(-445,-370,267,33);
 hall(k,-476,-334,32,14,11,navy,199);hall(k,-407,-336,28,21,10,navy,199);
 for(let s of [-1,1]){
  const x=-448+s*45;
  cyl(slate,x,207,-397,9,16);oval(white,x,218,-397,12,12,12);keep(x,-397,230,12)
 }
 for(let j=0;j<8;j++){
  const y=199+j*9;
  for(const a of [-1,1]){box(j%2?red:white,-392+a*2,y+4.5,-373,1,9.2,1);beam(iron,[-392+a*2,y,-373],[-392-a*2,y+9,-373],.37)}
  if(j>4)box(red,-392,y,-373,12,1.25,3)
 }
 keep(-392,-373,272,6);
 const rotors:T.Group[]=[];
 for(let i=0;i<6;i++){
  const x=-600+i*52,z=382+Math.sin(i*1.32)*44,y=ground(x,z);
  cyl(white,x,y+28,z,1.65,58);oval(cement,x,y+58,z,3.7,3.7,5.1);keep(x,z,y+85,25,8);
  const g=new T.Group();g.position.set(x,y+58,z+5.3);scene.add(g);rotors.push(g);
  const blade=new Kit(g);blade.oval(orange,0,0,0,2.6,2.6,2.5);
  for(let j=0;j<3;j++)blade.group([0,0,0],0,()=>{
   blade.add(new T.CylinderGeometry(.23,1.66,23,5),pearl,0,13,0,1,1,.47);
   blade.box(red,0,22,0,1.1,1.8,.66)
  },0,j*2*Math.PI/3);
  blade.bake(false)
 }
 return (t:number)=>{dish.rotation.y=.7+Math.sin(t*.26)*1.23;rotors.forEach((g,i)=>g.rotation.z=i*.6+t*(.44+i*.03))}
}
