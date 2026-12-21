import {Kit,iron,dark,orange,white,slate,cement,glass} from './kit';
import type {GroundShade} from './ground-detail';
import {ground,seed} from './land';

// Keep every roof inside the original clearance. Skylights face north.
export function roof(k:Kit,x:number,z:number,w:number,d:number,h:number,paint:number){
 const {box,cyl}=k;
 const ridge=z<-200,kiln=z>200,freight=z<-70&&!ridge,west=x<0&&!ridge;
 const skin=ridge?0x8a9996:kiln?0x895746:west?0x627979:0x657887;
 const color=west&&x===-323?0x444443:skin;
 box(color,0,h+.85,0,w-.7,.5,d-.7);
 for(const s of [-1,1]){
  box(dark,0,h+.59,s*d*.5,w+.98,.36,.68);
  box(cement,s*w*.49,h+.93,0,.6,.8,d+.4);
  // Clerestory windows, downspouts, door rollers and dock bumpers.
  for(let j=-w/2+3;j<w*.5-1;j+=5.6){
   box(0x4d8797,j,h*.81,s*(d/2+.26),4.24,1.3,.11);
  }
  for(let a=-w*.34;a<w*.42;a+=10){
   box(iron,a,.48,s*(d/2+1),6.8,.76,2.1);
   box(x===-323||a>0?slate:0x283038,a,4.3,s*(d/2+.81),5.45,3.45,.18);
   for(const side of [-1,1])box(0xebc378,a+side*3,1.55,s*(d/2+.9),.49,2.41,.55);
  }
  for(const j of [-1,1])box(iron,s*(w/2+.31),h/2,j*d*.39,.49,h,.8);
 }
 // Leave the existing folding command post and working tank lift clear.
 if(x===351||x===395)return;
 if(freight||kiln){
  const n=kiln?3:4,bay=(w-5)/n;
  for(let i=0;i<n;i++){
   const u=-w*.5+2.5+bay*(i+.5);
   box(iron,u,h+1.41,-.5,bay-.3,1.04,d-4);
   box(i%2?skin:kiln?0x9e6751:0x899b9d,u,h+1.93,.7,bay-.56,.5,d-6.3,0,.077);
   box(0x365361,u,h+1.82,-d/2+2,bay-.7,1.51,1.46);
   box(0x9bc6cb,u,h+2.64,-d/2+3.3,bay-1,.25,2.5,0,-.28);
   for(const s of [-1,1])box(0xb4b3a0,u+s*bay*.26,h+2.28,.7,.25,.21,d-6.45,0,.077);
  }
  box(dark,-w*.5+3,h+1.62,0,1,1,d-3);
  if(x===321||kiln)for(const a of [-.34,.28]){
   cyl(iron,w*a,h+2,2,2.4,2.5);cyl(cement,w*a,h+3.34,2,2.03,.56);
   cyl(dark,w*a,h+3.69,2,1.43,.24);
  }
 }else if(west){
  box(iron,0,h+1.34,0,w-2,.61,7.2);
  for(let i=0;i<5;i++){
   box(x===-323&&i<3?dark:0x86abb5,(i-2)*5.9,h+1.86,0,5.35,.68,5.87);
  }
  for(const s of [-1,1])for(let a=-15;a<=15;a+=3)
   box(0x94a399,a,h+1.27,s*7,.38,.28,6.5);
  if(x===-323){
   // Part of the roof has folded in next to the disabled escort.
   for(let i=0;i<7;i++)box(i%2?0x4d4640:0x302e2d,-8+i*1.2,h+2,2+i*.67,2.1,.49,6.4,.14*i,.11*i,.31);
   box(0x9f7555,-5,h+2.45,2,10,.43,.63,.71);
  }
 }else{
  for(const s of [-1,1]){
   box(iron,w*.22,h+1.64,s*d*.23,8.7,1,d*.35);
   box(cement,w*.22,h+2.27,s*d*.23,8,.65,d*.3);
   for(const j of [-1,1]){
    cyl(dark,w*.22+2*j,h+2.7,s*d*.23,1.57,.54);
    cyl(slate,w*.22+2*j,h+3,s*d*.23,.59,.18);
   }
  }
  box(dark,-w*.23,h+1.43,0,w*.31,.65,d*.68);
  for(let j=0;j<4;j++)box(ridge?0x355373:glass,-w*.23,h+1.95,(j-1.5)*d*.16,w*.28,.36,d*.14,0,.2);
  box(paint,0,h+1.54,-d*.36,1.4,1.2,d*.2);
 }
}
export function yards(k:Kit,shade:GroundShade){
 const {box,beam,cyl}=k;
 // Exposed trusses and deck fragments trace the missing span into the cut.
 for(const s of [-1,1]){
  const tip=-160+s*34,y=s>0?60:68;
  for(const side of [-1,1]){
   const x=-455+side*6;
   beam(0x743f30,[x,y,tip],[x+side*3,y-29,tip-s*19],1.1,1.35);
   beam(iron,[x,y-6,tip+s*4],[x+side*3,y-29,tip-s*19],.81,.93);
   beam(slate,[x,y-2,tip],[x,y-38,tip-s*9],.34);
  }
  box(0x584844,-455,y-29,tip-s*19,18,1.4,1.42);
  box(slate,-455+3*s,1.5,-160+s*10,15,3.6,19,.17*s,.48*s,.17);
  for(let n=-1;n<=1;n++)box(0xb2a384,-456+3*s+n*5,3.42,-160+s*10,3.56,1.3,12,.17*s,.48*s,.17);
  // Fractured rock at the spring lip anchors the falling water.
  for(let n=0;n<6;n++){
   const x=-317+s*(19+n*.75),z=-250-n*7;
   box(n%2?0x73695a:0x524f44,x,ground(x,z)-1.1,z,8+n,7,13,.34*n,.21,.1*s);
  }
 }
 // Highwatch has a concrete instrument court and two service walks.
 shade.slab(k.scene,-441,199.16,-367,111,77,0x858581);
 for(const s of [-1,1]){
  box(iron,-445+s*32,199.35,-373,29,.26,2.11);
  box(cement,-445+s*32,199.55,-373,29,.24,.66);
  for(let i=0;i<7;i++)box(white,-445+s*31,199.31,-361+3*i,.49,.18,1.68);
  for(const x of [-489,-402]){
   box(orange,x,199.39,-382+s*4,8,.32,.8);
   box(cement,x,199.39,-364+s*6,7,.33,.68);
  }
 }
 for(let i=0;i<28;i++){
  const a=i*Math.PI/14;
  box(i%4?cement:orange,-445+20*Math.sin(a),199.48,-370+20*Math.cos(a),3.78,.31,1.2,a);
 }
 // Rail ballast, open crossing, sleepers and platform edging.
 for(let x=-420;x<-240;x+=3.2)if(Math.abs(x+366)>9){
  box(0x665649,x,63.24,25,1.2,.42,7.2);
 }
 for(const x of [-383,-350]){
  box(iron,x,66,18,.7,6,.72);
  for(const sign of [-1,1])box(white,x,69,18,5,.71,.63,0,0,sign*.61);
  box(orange,x,67.3,18,2.56,.86,.85);
 }
 for(const x of [-372,-323,-274]){
  for(let n=-1;n<=1;n++)box(0xe1c598,x+n*10,63.24,-12,.51,.26,4);
 }
 // Yard drains, keep-clear chevrons, power cabinets and crane bogies.
 for(const x of [252,320,390]){
  for(let n=0;n<6;n++)box(0xecc678,x-22+8*n,63.68,-69,.53,.13,5.57,-.28);
  for(const a of [-1,1])box(dark,x+a*18,63.7,-54,9,.18,1.08);
 }
 for(const x of [275,311])for(const z of [-71,-24]){
  box(slate,x,66,z,9,3.9,3.41);
  box(orange,x,68,z,8.4,1.26,3.85);
  for(const s of [-1,1])beam(iron,[x+s*4,68,z],[x,78,z],.65);
 }
 for(const x of [231,269,305,324,371,415]){
  box(iron,x,65.2,-108,9,3.41,4.62);box(cement,x,67.22,-108,9.4,.72,4.98);
  box(orange,x-1,66,-105.61,3,1,.16);
 }
 // Keep the road centre clear. Tie the tower to a service core.
 for(const s of [-1,1]){
  box(slate,290+s*5,77,28.32,1.2,27,1.1);
  if(s>0)for(let i=0;i<3;i++)box(glass,290,70+7*i,28.2,8.5,2.9,.32);
  box(orange,290+s*7.21,78,21,1.36,28,3.77);
 }
 for(const x of [401,445])for(const z of [302,339]){
  cyl(0x504943,x,24.78,z,16.6,1);
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6;
   box(iron,x+14*Math.sin(a),47.64,z+14*Math.cos(a),.29,2,.28);
   box(cement,x+13.52*Math.sin(a+.262),48.6,z+13.52*Math.cos(a+.262),7.28,.41,.49,a+.262);
  }
  box(iron,x+8,47.6,z,11,.44,2.25);box(orange,x+8,47.89,z,11,.28,.43);
 }
 // Retaining curbs are broken at each access road.
 for(const [x,z,w,y] of [[296,39,155,63.6],[312,-114,184,63.6],[441,445,175,24.32],[477,279,186,24.32]]){
  for(let i=0;i<w;i+=8)box(i%32?cement:slate,x-w/2+i,y,z,7.78,1.42,1.76);
 }
 const rand=seed(7421);
 // Splintered trunks continue the actual fuselage skid onto the treeline.
 for(let i=0;i<19;i++){
  const x=156+rand()*34,z=-463+rand()*25,y=ground(x,z);
  if(Math.abs(y-18)>6)continue;
  const h=1.3+rand()*5;
  beam(0x554439,[x,y-1,z],[x+.71,y+h,z],.82);
  beam(0xbd965e,[x+.71,y+h,z],[x+.85,y+h+.93,z-.2],.55);
  box(0x554136,x+4,y+.47,z-4,10,.89,1.31,.71+rand()*.36);
  shade.stamp(x,z,4,3,.6);
 }
}
