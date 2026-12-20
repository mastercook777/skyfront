import {FogExp2} from 'three';
import {Stage,group,air,city,sea,vessel,rand,sides} from './stage';
import {smooth} from './edit';

const dark=0x26384b,orange=0xc8682e,silver=0xc1ccd2,light=0xfff1d3;
const pi=Math.PI;
export function pedestrian(s:Stage,x:number,y:number,z:number,i:number){
 const g=group(s.world,x,y,z),jacket=[0x36586d,0x354054,0xc8975e,0x695055,0x86a7ac][i%5];
 const head=group(g,0,1.47,0);
 s.orb(head,0xb98463,0,.13,0,.128,.183,.14);
 s.orb(head,dark,0,.19,.043,.147,.155,.153);
 s.orb(g,jacket,0,1.14,0,.276,.4,.179);
 s.box(g,jacket,0,.96,0,.447,.35,.31);
 for(const k of sides){
  s.tube(g,dark,k*.12,.41,0,.096,.82,0,.04*k);
  s.tube(g,jacket,k*.263,1.1,0,.071,.59,-.18,.08*k);
  s.orb(g,dark,k*.12,.062,-.045,.102,.065,.165);
 }
 if(i%4===0){g.scale.setScalar(.69);s.box(g,orange,0,1.17,.19,.42,.42,.18)}
 return head;
}
export function civilian(n:number){
 const s=new Stage(n>=14),g=s.world,{box,tube,beam}=s;
 if(n===4||n===8||n===9){
  const a=air(s);
  if(n===4){s.animate=p=>{a.rotation.z=.015*Math.sin(p*34);s.look(2,1.39,4.25,10,.66,-1.9,49)}}
  if(n===9){
   a.rotation.y=pi/2;
   for(const k of sides)beam(a,-0xfcffff,k*3.6,0,-3,k*3.6,0,-240,.055);
   s.animate=p=>{a.position.x=-4+32*p;s.look(0,31+315*p*p,.02,0,0,0,39)};
  }
  if(n===8){
   for(const k of sides)for(let j=0;j<12;j++){
    const h=10+12*rand(j+7*k),x=k*10,z=-j*9;
    box(g,k>0?0xf8deac:0xb8c8ce,x,h/2,z,8,h,8.8);
    for(let i=2;i<h;i+=2.4)for(let v=0;v<3;v++){
     box(g,0x274253,k*5.94,i,z+v*2.55-2.6,.24,1.52,1.68);
     box(g,0x87aaba,k*5.77,i-.83,z+v*2.55-2.6,.48,.14,1.97);
    }
    box(g,j%2?orange:0x15807f,k*5,3.1,z,2.5,.17,8,0,0,k*.21);
   }
   box(g,0x837468,0,-.2,-37,30,.4,94);
   const heads=Array.from({length:18},(_,i)=>pedestrian(s,rand(i+2)*8-4,0,-i*.72,i));
   s.animate=p=>{
    const u=smooth(p,.08,.8);heads.forEach(h=>h.rotation.x=.71*smooth(p,.02,.34));
    a.position.set(-30+65*p,29,-18+23*p);a.rotation.y=1.3;
    s.look(.25,1.03,3.4,0,1.84+10*u,-5+9.8*u,65);
   };
  }
 }else if(n===5){
  for(let i=0;i<55;i++){
   const x=i*4-110;box(g,0x836751,x,1,-47,10,14+rand(i)*25,15,0,.3,rand(i+3)-.45);
  }
  for(let j=0;j<8;j++)box(g,j%2?0x996744:0xbf9169,0,j*.95-4,-17-j*3,170,2,5);
  box(g,0x665450,0,-.75,0,170,1.45,18);
  for(const k of sides)box(g,dark,0,.16,k*1.05,142,.14,.13);
  const train=group(g);
  for(let i=0;i<10;i++){
   const x=-i*7;
   box(train,i?0xa65836:orange,x,1.9,0,6.64,2.02,2.9);
   box(train,i?0x423431:dark,x,2.95,0,6.5,.26,2.78);
   if(!i){box(train,silver,1,3,0,2.9,1.61,2.91);box(train,dark,1.54,3.24,0,1.68,.63,2.97)}
   for(const k of sides)for(let j=0;j<2;j++)tube(train,dark,x+k*(1.6+j),.64,0,.46,2.45,pi/2);
   for(let j=-3;j<=3;j++)box(train,0x73453a,x+j,1.9,1.5,.13,2,.12);
  }
  const digger=group(g,9,2,-28);
  for(const k of sides){
   beam(digger,dark,k*2,0,0,k,5,0,.79);beam(digger,orange,k*1.8,6,0,k*4,4,0,.65);beam(digger,dark,k*4,4,0,k*5,1,0,.54);
  }
  box(digger,orange,0,6,0,4,3,3);box(digger,dark,0,7.3,1.5,3,.73,.31);
  for(let i=0;i<8;i++)box(g,0x3a3030,-14+rand(i)*11,-2,11,6,4+rand(i+1)*6,4,.3,0,.6);
  s.animate=p=>{train.position.x=-9+32*p;s.look(-7+15*p,5.1,17,3+12*p,3,-4,48);digger.rotation.y=.42*p};
 }else if(n===6){
  for(let i=-6;i<=6;i++){
   box(g,0x223344,i*5,5,-9,.7,17,1);
   box(g,0x415263,i*5,11,-1,.52,.8,26);
   box(g,-0xffe5b8,i*5,10.53,-3,.22,.14,12);
   for(let j=0;j<4;j++)box(g,0x597b89,i*5,1.5+j*2.76,-10,5,2.65,.6);
  }
  box(g,0x344555,0,-.2,0,80,.4,32);
  const motor=group(g),elbow=group(g,-5,2.6,0);
  tube(g,dark,-5,1.25,0,.94,2.5);
  beam(elbow,orange,0,0,0,2.1,2.42,0,.61);tube(elbow,dark,2.1,2.42,0,.77,1.58,pi/2);
  beam(elbow,orange,2.1,2.42,0,4.9,1.6,0,.5);
  for(let j=0;j<10;j++)tube(motor,[silver,dark,0x667784][j%3],0,0,-j*.56,1.52+(j%2)*.07,.56,pi/2);
  tube(motor,dark,0,0,.31,1.34,.14,pi/2);
  for(let i=0;i<19;i++)box(motor,0x617582,0,0,.43,2.57,.058,.06,0,0,i*pi/19);
  tube(motor,0x9da6a5,0,0,.49,.43,.39,pi/2);
  for(const k of sides){beam(g,orange,k*1.5,6.4,-2,k*1.5,11,-2,.18);box(g,dark,k*1.5,6.3,-2,.9,.35,2)}
  s.animate=p=>{
   elbow.rotation.z=.2*smooth(p,.12,.79);
   motor.position.set(-5+4.9*Math.cos(elbow.rotation.z)-1.6*Math.sin(elbow.rotation.z)+1.23,2.6+4.9*Math.sin(elbow.rotation.z)+1.6*Math.cos(elbow.rotation.z),.22);
   s.look(-3+p*7,4,11,0,5,-1,43);
  };
 }else if(n===10||n===11){
  const west=n===10;
  sea(s);city(s,-43,west?[0xf4f4e9,0x9dbacb,0xdfe7ec]:[0x987265,0x626776,0xc38e62]);
  box(g,west?0xd2d9d6:0x6e605b,0,.46,-10,75,.92,33);
  if(west){
   for(let j=0;j<5;j++)box(g,light,0,1.1+j*.39,-7,30-j,.49,20-j);
   for(let i=-6;i<=6;i++)tube(g,light,i*1.87,6.2,-1,.43,6.8);
   box(g,silver,0,9.8,-6,26,.94,14);
   s.orb(g,0x719ba6,0,10,-7,7.9,5,6);
   for(let i=0;i<30;i++)pedestrian(s,rand(i)*25-12,1,4+rand(i+9)*2,i);
   s.animate=p=>s.look(-10+5*p,5,35-p*9,0,6.5,-3);
  }else{
   for(let i=0;i<9;i++){
    const x=rand(i)*60-30;box(g,0x735449,x,7,-46,22,39,13,.3,0,.45+rand(i+9)*.65);
    tube(g,0x995034,x,9,-23,1.2,17+i);tube(g,silver,x,16+i*.5,-23,1.23,.81);
   }
   for(let j=-3;j<=3;j++)box(g,dark,j*6,6,2,.42,20,.57);
   box(g,0x643f31,0,1.82,4,21,.84,2);
   for(let i=0;i<9;i++)pedestrian(s,i*2-8,1,5.4,i+1);
   s.animate=p=>s.look(3-6*p,2.47,11,0,7,-10,47);
  }
 }else if(n===15||n===17){
  sea(s);
  if(n===15){
   const ships=Array.from({length:13},(_,i)=>vessel(s,i>9));
   s.scene.fog=new FogExp2(0x97a4b0,.014);
   s.animate=p=>{ships.forEach((v,i)=>{v.position.set((i%3-1)*27+rand(i)*7,Math.sin(p*9+i)*.16,-i*8);v.rotation.y=.6+i*.07});s.look(-17+4*p,8,28,4,3,-25,33)};
  }else{
   city(s,-103,[dark,0x142c46]);s.fill.intensity=.31;s.key.intensity=.15;s.scene.fog=null;
   for(const x of [-16,14]){box(g,dark,x,4,3,13,17,9);for(let j=0;j<6;j++)for(let i=0;i<4;i++)box(g,0x607380,x-4+i*3,1+j*2,7.53,1.4,1.3,.08)}
   box(g,dark,0,3,7,40,5,1);
   s.animate=p=>{s.look(.52*p,8,26,0,5,-36);s.key.intensity=.1+6*Math.exp(-Math.abs(p-.28)*36)};
  }
 }
 return s;
}
export function airport(after:boolean){
 const s=new Stage(after),g=s.world,{box,tube}=s;
 box(g,after?0x676364:0x89938c,0,-.27,-16,200,.5,140);
 box(g,0x485463,0,.02,-11,150,.1,7);
 for(let i=-12;i<13;i++)box(g,light,i*6,.1,-11,3,.02,.27);
 const tower=group(g,18,0,-38);tube(tower,0xadb6bb,0,6.4,0,1.8,13);
 tube(tower,dark,0,13,0,3.55,2.62);tube(tower,light,0,14.4,0,3.72,.21);
 if(!after)tube(tower,dark,0,16,0,.09,4);
 for(let j=-6;j<=6;j++)box(g,dark,j*4,4,5,.17,12,.21);
 for(let j=0;j<3;j++)box(g,dark,0,1+j*4,5,55,.14,.22);
 box(g,0x384959,0,0,12,36,.16,14);
 if(!after)for(let j=0;j<13;j++)pedestrian(s,rand(j)*16-8,0,6+rand(j+2)*2.6,j);
 else for(let i=0;i<50;i++)box(g,0x3c3e44,rand(i)*24-12,.16,rand(i+13)*7+2,.22+rand(i+19),.26,.32,0,i,i*.15);
 s.animate=()=>s.look(0,2.12,16,0,2.93,-9,40);
 return s;
}
