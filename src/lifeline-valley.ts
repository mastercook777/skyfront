import * as T from 'three';
import {heightOverRoof,type Point,type ScenarioGround} from './map';
import {Kit,blocks,white,orange,iron} from './red-span/kit';
import {ground,heights,clamp,cable} from './red-span/land';
import {buildRoads,roads,crossings,paved} from './red-span/crossings';
import {landscape} from './red-span/landscape';
import {woods} from './red-span/woods';
import {freight,industry,highwatch} from './red-span/stations';
import {incident} from './red-span/incident';
import {emplacement} from './red-span/emplacement';

// Local metres in the flight survey -> tactical coordinates around post B.
// Preserve the authored grades, compress vertical relief for the tactical camera.
const origin=346,scale=6,vertical=10,deck=64.12;
const local=(x:number,z:number)=>({x:(x-origin)/scale,z:z/scale});
const mapX=(x:number)=>origin+x*scale;
export const contact=local(-284,0),west=local(-437,0);
export const pickups=[local(-445,-320),local(196,-541)];
export const slots=[
 [{x:-3.6,z:-1.9},{x:-4,z:0},{x:-3.6,z:1.9}],
 [{x:0,z:3.7},{x:1.8,z:3.3},{x:3.3,z:2.1}]
];
const bounds={x:176,z:112};
const bridge=(x:number,z:number)=>Math.abs(x)<430&&Math.abs(z)<10;
const floor=(x:number,z:number)=>bridge(x,z)?deck:Math.max(0,ground(x,z))+
 (paved(x,z)?1.1:x>215&&x<430&&z>=-110&&z<41?.56:0);
export const elevation=(x:number,z:number)=>(floor(mapX(x),z*scale)-deck)/vertical;
const pristine=heights.slice();
export function build(scene:T.Scene){
 const world=new T.Scene(),column=new T.Group(),k=new Kit(world),trucks=new Kit(column);
 world.position.set(-origin/scale,-deck/vertical,0);world.scale.set(1/scale,1/vertical,1/scale);
 scene.add(world);world.add(column);
 heights.set(pristine);roads.fill(300);blocks.length=0;
 buildRoads(k);
 const animate=landscape(world,true);
 woods(world);crossings(k);freight(k,trucks);industry(k);trucks.bake(false);
 const towers=highwatch(k,world),smoke=incident(world,k);
 const sites=pickups.map(p=>{
  const group=new T.Group(),kit=new Kit(group);
  world.add(group);group.position.set(mapX(p.x),floor(mapX(p.x),p.z*scale)+.25,p.z*scale);
  for(const s of [-1,1]){
   kit.box(white,s*13,0,0,1,.25,17);
   kit.cyl(iron,s*13,1.4,-9,.6,3);kit.cyl(orange,s*13,3.5,-9,1.1,1.4);
   kit.box(orange,0,0,s*10,14,.3,1.4);
  }
  kit.bake(false);return group;
 });
 // The north road ends in a slide just below the wreck.
 for(let i=0;i<9;i++){
  const x=311+i*2,z=-408+Math.sin(i*8)*4;
  k.oval(i%2?0x675b4f:0x897463,x,ground(x,z),z,4,4+i%3,5);
 }
 k.bake(false);
 const forts=slots.map((row,i)=>{
  const group=emplacement(world,i,row.map(p=>({x:mapX(p.x)/2.5,z:p.z*scale/2.5})));
  group.scale.set(2.5,4,2.5);group.visible=false;return group;
 });
 world.traverse(o=>{o.castShadow=false});
 const obstacles=blocks.slice();
 const field:ScenarioGround={
  fieldBounds:bounds,navigationBounds:bounds,elevation,
  water:(x,z)=>floor(mapX(x),z*scale)<=0,
  clear(x,z){
   const a=mapX(x),b=z*scale;
   if(a>735||a< -705)return false;
   if(bridge(a,b)&&Math.abs(b)<8.8)return true;
   // Only surveyed clearings, hardstands and roads support ground formations.
   if(!(a>214&&a<428&&b> -112&&b<41||a< -222&&a> -458&&Math.abs(b)<46||
    Math.abs(a+440)<60&&Math.abs(b+360)<51||Math.abs(a-232)<70&&Math.abs(b+503)<59||
    a>344&&a<570&&b>277&&b<441||paved(a,b)))return false;
   if(ground(a,b)<1||a>300&&a<335&&Math.abs(b+408)<9)return false;
   return !obstacles.some(o=>Math.abs(a-o.x)<o.r+2&&Math.abs(b-o.z)<o.d+2);
  },
  altitude(x,z,base){
   const a=mapX(x),b=z*scale;
   // Sample the edges of the wings too, to climb before a gorge lip.
   let h=base+elevation(x,z);
   for(const dx of [-24,-12,0,12,24])for(const dz of [-24,-12,0,12,24])
    h=Math.max(h,base+(floor(a+dx,b+dz)-deck)/vertical-.085*Math.hypot(dx,dz));
   if(Math.abs(a)<230)h=heightOverRoof(0,(Math.abs(b)-13)/scale,(cable(a)-deck)/vertical,h);
   for(const side of [-1,1])h=heightOverRoof(Math.abs(a-side*120)/scale,(Math.abs(b)-15)/scale,10.4,h);
   for(const o of obstacles)h=heightOverRoof((Math.abs(a-o.x)-o.r)/scale,(Math.abs(b-o.z)-o.d)/scale,(o.y-deck)/vertical,h);
   return h;
  }
 };
 let t=0;
 const camera=new T.Camera();
 return {field,update(dt:number,travel:number,delivered:number){
  t+=dt;animate(camera,t);towers(t);smoke(t);
  column.position.x=travel*10.6;
  forts.forEach((fort,i)=>{
   fort.visible=delivered>i*3;
   fort.scale.y=Math.min(4,Math.max(.1,(delivered-i*3)*4/3));
   sites[i].visible=delivered<(i+1)*3;
  });
 }};
}
export function frame(cx:number,cz:number,half:number,aspect:number,overview:boolean){
 const x=overview?-origin/scale:clamp(cx,-210+half*aspect,95-half*aspect);
 const z=overview?0:clamp(cz,-150+half*1.5,152-half*1.25);
 return {x,z,y:overview?0:elevation(cx,cz)};
}
