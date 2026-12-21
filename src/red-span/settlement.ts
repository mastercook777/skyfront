import * as T from 'three';
import {Kit,cement,glass,iron,white,slate} from './kit';
import {ground} from './land';
import type {GroundShade} from './ground-detail';

// The railway cottages occupy the terrace behind the siding. The kiln hamlet
// and forestry huts sit off surveyed paths and below the flight envelope.
const plots=[
 [-487,49,.09],[-462,48,-.04],[-435,48,.04],[-410,49,-.1],[-459,77,-.4],
 [-315,49,.06],[-286,48,.03],[-261,49,-.05],[-280,86,.29],[-250,87,.21],
 [-363,-55,.04],[-337,-55,.04],
 [322,108,-.31],[350,113,-.28],[327,142,.21],[342,163,.14],
 [265,-400,.35],[276,310,-.12],[288,338,-.2],[263,348,-.17],[268,373,-.35]
];
export const inVillage=(x:number,z:number)=>plots.some(([a,b])=>Math.abs(a-x)<13&&Math.abs(b-z)<11);
const gable=new T.CylinderGeometry(1,1,1,3,1,false,Math.PI/2);
gable.rotateZ(Math.PI/2);
export function settlement(k:Kit,shade:GroundShade){
 const {box,beam}=k;
 // Connect the terraces to their own access road without rerouting vehicles.
 for(const path of [
  [[-494,59],[-436,59],[-396,56],[-367,39]], [[-461,59],[-475,71],[-463,86]],
  [[-365,36],[-332,55],[-291,59],[-253,59]], [[-339,98],[-304,94],[-250,97]],
  [[-379,-38],[-355,-46],[-332,-45]], [[317,119],[354,123],[415,131]],
  [[333,121],[315,149],[321,167],[347,173],[406,159]],
  [[267,-391],[279,-381],[319,-392]], [[330,345],[294,350],[262,357],[257,379],[280,386],[353,376]],
  [[291,350],[263,321],[277,319],[320,326]]
 ])shade.track(3.7,...path);
 for(const [i,[x,z,yaw]] of plots.entries()){
  const base=ground(x,z),paint=[0xd8c29a,0x98acaf,0xf1dec0,0xb9ae94][i%4];
  const tile=[0x813e32,0x445664,0xab5734,0x547274,0x864032][i%5];
  const w=i%3===0?18:15,h=i%4===1?9:6.5;
  shade.structure(x,z,w+3,14,h+4);
  shade.stamp(x,z,w*.78,11,.56,true,1);
  if(i%3===2){
   for(let n=0;n<4;n++){
    const u=x-6+n*4;
    shade.track(1.48,[u,z-15],[u,z-10]);
   }
  }
  k.group([x,base,z],yaw,()=>{
   box(0x605851,0,-3.3,0,w+1.1,9,12.5);
   box(paint,0,h*.5+.5,0,w,h-1,11.5);
   box(iron,0,h-.45,0,w+.3,.73,11.9);
   k.add(gable,paint,0,h+1,0,w,2.65,6.4);
   for(const side of [-1,1]){
    box(tile,0,h+1.49,side*3.18,w+2,.66,7.85,0,side*.52);
    box(0x483e36,0,h-.39,side*6.56,w+2,.49,.46);
    for(let n=0;n<3;n++){
     const a=(n-1)*w*.32;
     box(glass,a,h-2.47,side*5.8,2.65,2.22,.26);
     box(white,a,h-3.56,side*6,3.1,.28,.57);
     box(iron,a,h-2.47,side*6,.21,2.15,.14);
    }
    box(iron,side*(w*.5+.04),h-2.6,0,.23,2.34,2.81);
   }
   box(0x493e36,0,h+3.52,0,w+2,.54,.82);
   box(0x8f6956,-w*.29,h+2.6,-2.9,1.93,5.5,1.88);
   box(slate,-w*.29,h+5.23,-2.9,2.39,.57,2.32);
   box(iron,0,2.6,5.91,2.34,3.96,.36);
   box(tile,0,4.6,7,5.8,.48,3.24,0,.13);
   box(cement,0,.46,7.2,5.3,1.58,3.34);
   if(i%3===1){
    box(0x847661,4,1.1,-6.76,8,5.5,5.3);
    box(0x4f5c5d,4,4,-7,9,.58,5.3,0,-.16);
   }
   if(i%3!==1){
    for(const s of [-1,1]){
     box(0x78604a,s*8,1.26,8.35,.45,3.66,.46);
     box(0xa98964,s*6,1.53,8.35,5.8,.68,.29);
    }
   }
  });
 }
 // Crossarms and sagging service lines follow the west siding.
 for(const start of [-493,-323]){
  let y0=0;
  for(let i=0;i<4;i++){
   const x=start+i*24,y=ground(x,35);
   box(0x6c5444,x,y+6,35,.68,13,.68);box(iron,x,y+12,35,.65,.51,4.6);
   if(i)for(const s of [-1,1]){
    const z=35+s*1.6,mid=(y+y0)*.5+10.88;
    beam(iron,[x-24,y0+12,z],[x-12,mid,z],.095);
    beam(iron,[x-12,mid,z],[x,y+12,z],.095);
   }
   y0=y;
  }
 }
}
