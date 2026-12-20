import * as T from 'three';
import {Kit,iron,white,orange,dark,slate,cement} from './kit';
import type {Point} from '../map';
const signal=0x5ff4fa;
export function emplacement(scene:T.Scene,index:number,slots:Point[]){
 const group=new T.Group();
 scene.add(group);
 const k=new Kit(group),{box,beam,cyl}=k;
 const sand=new T.SphereGeometry(1,8,5);
 const yaw=index?Math.PI+.39:Math.PI*.5;
 group.position.y=64.12;
 for(const [i,p] of slots.entries()){
  k.group([p.x,0,p.z],yaw,()=>{
   // Sandbags face the incoming lane. Gaps leave the weapons exposed.
   for(let row=0;row<3;row++)for(let j=-1;j<=1;j++){
    k.add(sand,(j+row)%2?0xbca577:0x9c845d,j*1.57+.23*(row%2),.35+row*.46,-2.1,.94,.36,.59,j*.065)
   }
   for(let side of [-1,1]){
    box(iron,side*2.34,.8,-2.1,.27,1.7,1.2);
    box(orange,side*2.34,1.54,-2.1,.28,.32,1.22);
    box(0x516548,side*2.14,.53,.25,1.1,1.1,1.62);
    box(cement,side*2.14,.63,.25,1.15,.28,1.67)
   }
   for(const x of [-.94,0,.94])box(signal,x,1.12,-2.77,.65,.26,.14);
   if(i===0){
    cyl(dark,-2.1,4,2, .17,8);
    box(0x12758e,-.21,6.85,2,3.85,2.04,.1);
    box(white,-.21,7.55,1.91,3.85,.26,.16);
    box(orange,-1.58,6.86,1.94,.5,2.05,.2);
    cyl(signal,-2.1,8.25,2,.38,.6)
   }
   if(i!==1)for(const a of [-1,1]){
    const x=a*1.28;
    beam(iron,[x-1.1,.08,-6],[x+1.1,2.25,-6],.37,.36);
    beam(slate,[x+1.1,.08,-6],[x-1.1,2.25,-6],.37,.36);
    box(dark,x,1.08,-6,.36,.38,3.2)
   }
  })
 }
 k.bake(false);return group
}
