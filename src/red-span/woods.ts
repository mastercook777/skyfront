import * as T from 'three';
import {Kit} from './kit';
import {seed,noise,ground,clamp,radar,hub,mill,wreck} from './land';
import {paved} from './crossings';
import {grove} from './landscape';

function fir(){
 const p:number[]=[],c:number[]=[];
 for(let l=0;l<3;l++){
  const r=.205-l*.041;
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3+l*1.7,b=a+Math.PI/3;
   const y=l*.218+.085,h=y+.48;
   p.push(r*Math.cos(a),y,r*Math.sin(a),.009,h,.012,r*Math.cos(b),y,r*Math.sin(b));
   const v=.40+.17*l;c.push(v,v,v,v+.38,v+.4,v+.36,v,v,v)
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();return g
}
const skip=(x:number,z:number)=>Math.abs(x+317)<31&&z>-321&&z<-162||paved(x,z)||(Math.abs(x)<250&&Math.abs(z)<22)||
 Math.abs(x+455)<16&&z<5&&z>-345||
 [[radar,65,56],[hub,108,83],[mill,119,92],[wreck,75,63]] .some(([pt,a,b])=>Math.abs(x-(pt as typeof hub).x)<+a&&Math.abs(z-(pt as typeof hub).z)<+b);
export function woods(scene:T.Scene){
 const random=seed(9055),tree=fir(),rock=new T.DodecahedronGeometry(1,0),bush=new T.IcosahedronGeometry(1,0);
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const greens=[0x264b41,0x346150,0x307062,0x5b8249,0x466949,0x365944],birch=[0xd88b24,0xfaca49,0xa5481b,0xe67b15,0xe8aa2b],stone=[0x817e70,0x8a8377,0xb9b098,0x817a68];
 const color=(a:number[])=>a[Math.floor(random()*a.length)];
 for(let i=-4;i<4;i++)for(let j=-4;j<4;j++){
  const k=new Kit(scene);
  for(let n=0;n<1750;n++){
   const x=(i+random())*240,z=(j+random())*240,h=ground(x,z);
   if(h<-.2||skip(x,z))continue;
   const dy=Math.max(Math.abs(h-ground(x+4,z)),Math.abs(h-ground(x,z+4)));
   if(dy>3.7||h<5){
    if(random()<(h<5?.39:dy<5?.095:0)){
     const r=1+random()**2*(h<5?3:6);
     k.add(rock,color(stone),x,h-r*.8,z,r*1.37,r*(dy>3?2.7:1.03),r,random()*6,.1,random()*.36)
    }
    continue;
   }
   if(random()>clamp(.22+.94*grove(x,z),.073,.94))continue;
   const a=noise(x*.005+12,z*.005),r=4.4+random()*7.15;
   if(a>.37&&h<146){
    const shade=color(birch),u=x*.91;
    k.box(0x685443,x,h+r*.22-1,z,.42,r*.62+2,.42,u);
    k.add(bush,shade,x,h+r*.87,z,r*.34,r*.49,r*.33,u);
    for(const side of [-1,1]){
     const offset=side*r*.204;
     k.add(bush,side===1?shade:color(birch),x+offset*Math.cos(u),h+r*(.64+.06*side),z+offset*Math.sin(u),r*.25,r*.32,r*.25,z*.37)
    }
   }else k.add(tree,color(greens),x,h-1.4,z,1.65*r,r*1.42,1.65*r,x*4)
  }
  const count=scene.children.length;k.bake();
  for(let v=count;v<scene.children.length;v++){
   const o=scene.children[v] as T.Mesh;if(o.geometry===tree)o.material=mat;
  }
 }
}
