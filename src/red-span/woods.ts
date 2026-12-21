import * as T from 'three';
import {Kit} from './kit';
import {seed,noise,ground,clamp,radar,hub,mill,wreck} from './land';
import {paved} from './crossings';
import {grove} from './landscape';

import type {GroundShade} from './ground-detail';
import {inVillage} from './settlement';

function fir(){
 const p:number[]=[],c:number[]=[];
 for(let l=0;l<3;l++){
  const r=.216-l*.047;
  for(let i=0;i<10;i++){
   // Uneven whorls break the silhouette, with darker hanging tips.
   const a=i*Math.PI/5+l*1.7,b=a+Math.PI/5,u=i%2?r*.74:r,v=i%2?r:r*.74;
   const y=l*.213+.136,h=y+.446,w=.26+.18*l+.11*Math.cos(i*5);
   p.push(u*Math.cos(a),y+.048*(i%2),u*Math.sin(a),.024,h,.015,v*Math.cos(b),y+.048*(1-i%2),v*Math.sin(b));
   c.push(w,w,w*.83,w+.64,w+.72,w+.56,w,w,w*.88)
  }
 }
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2,b=a+Math.PI/2;
  p.push(.032*Math.cos(a),-.035,.032*Math.sin(a),0,.41,0,.032*Math.cos(b),-.035,.032*Math.sin(b));
  for(let j=0;j<3;j++)c.push(1.22,.35,.21);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();return g
}
const skip=(x:number,z:number)=>Math.abs(x+317)<31&&z>-321&&z<-162||paved(x,z)||(Math.abs(x)<250&&Math.abs(z)<22)||
 Math.abs(x+455)<16&&z<5&&z>-345||
 [[radar,65,56],[hub,108,83],[mill,119,92],[wreck,75,63]] .some(([pt,a,b])=>Math.abs(x-(pt as typeof hub).x)<+a&&Math.abs(z-(pt as typeof hub).z)<+b);
export function woods(scene:T.Scene,shade?:GroundShade){
 const random=seed(9055),tree=fir(),rock=new T.DodecahedronGeometry(1,0),bush=new T.IcosahedronGeometry(1,0);
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const understory=seed(1907);
 const greens=[0x2f5447,0x426d53,0x46796a,0x80954b,0x587844,0x41634b],birch=[0xbe702d,0xe7b444,0x974726,0xd48324,0xc89333],stone=[0x817e70,0x8a8377,0xb9b098,0x817a68];
 const color=(a:number[])=>a[Math.floor(random()*a.length)];
 for(let i=-4;i<4;i++)for(let j=-4;j<4;j++){
  const k=new Kit(scene);
  for(let n=0;n<1750;n++){
   const x=(i+random())*240,z=(j+random())*240,h=ground(x,z);
   if(h<-.2||skip(x,z)||shade&&(inVillage(x,z)||x> -429&&x< -215&&z> -46&&z<33))continue;
   const dy=Math.max(Math.abs(h-ground(x+4,z)),Math.abs(h-ground(x,z+4)));
   if(dy>3.7||h<5){
    if(shade&&dy>4.5&&h>6&&understory()<.19){
     const r=2.3+understory()*5.7;
     // Tilted, bedding-parallel rock ledges on steep faces.
     const yaw=Math.atan2(ground(x+3,z)-ground(x-3,z),ground(x,z+3)-ground(x,z-3));
     const tone=understory()>.5?0x817568:0x65605a;
     k.add(rock,tone,x,h-r*.57,z,1.48*r,r*1.25,r*.72,yaw,.18,.09);
     if(r>6)k.add(rock,0x928677,x,h+r*.08,z,1.17*r,r*.49,r*.63,yaw,.11,.09);
     shade.stamp(x,z,r*1.35,r*1.1,.38);
    }
    if(random()<(h<5?.62:dy<5?.095:0)){
     const r=1+random()**2*(h<5?3:6);
     shade?.stamp(x,z,r*1.51,r*1.24,.45);
     k.add(rock,color(stone),x,h-r*.61,z,r*1.37,r*(dy>3?2.7:1.03),r,random()*6,.1,random()*.36)
    }
    continue;
   }
   const density=grove(x,z);
   if(random()>clamp(.19+.98*density,.052,.92))continue;
   const a=noise(x*.005+12,z*.005),r=(4.4+random()*7.15)*clamp(1.1+density*.35,.83,1.36);
   if(shade){
    shade.stamp(x,z,r*.55,r*.47,.58);
    shade.stamp(x+.34*r,z+.28*r,.52*r,.41*r,.49);
    if(understory()<.42){
     for(let n=0;n<2;n++){
      const dx=x+understory()*9-4,dz=z+understory()*8-3,s=1+understory()*2.26;
      const y=ground(dx,dz);
      if(y<2||paved(dx,dz)||inVillage(dx,dz))continue;
      k.add(bush,a>.33?0x999042:n?0x718044:0x4b693c,dx,y+s*.19,dz,s*1.4,s*.85,s,dx);
      shade.stamp(dx,dz,s*1.52,s*1.14,.4);
     }
    }
   }
   if(a>.37&&h<146){
    const leaves=color(birch),u=x*.91;
    k.box(0x685443,x,h+r*.22-1,z,.42,r*.62+2,.42,u);
    k.add(bush,leaves,x,h+r*1.04,z,r*.38,r*.54,r*.41,u,.2,.18);
    for(const side of [-1,1]){
     const offset=side*r*.204;
     k.add(bush,side===1?0xa95525:leaves,x+offset*Math.cos(u),h+r*(.64+.06*side),z+offset*Math.sin(u),r*.34,r*.4,r*.32,z*.37)
    }
   }else k.add(tree,color(greens),x,h-.52,z,1.92*r,r*1.8,1.92*r,x*4)
  }
  const count=scene.children.length;k.bake();
  for(let v=count;v<scene.children.length;v++){
   const o=scene.children[v] as T.Mesh;if(o.geometry===tree)o.material=mat;
  }
 }
}
