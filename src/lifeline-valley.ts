import * as T from 'three';
import type {Director} from './lifeline-director';
import {logistics} from './red-span/logistics';
import {warZone} from './red-span/war-zone';
import {leadStart,escortEnd} from './red-span/operation';
import {clearance} from './red-span/clearance';
export {serviceTime,garage,touchdown} from './red-span/dispatch';
export {singleRifleman} from './unit-art';
export {ValleyComms} from './red-span/comms';
export {RescueFeed} from './red-span/rescue-feed';
export {Sentries} from './red-span/sentries';
export {flightHud} from './red-span/flight-hud';
export {orders} from './red-span/orders';
export {ValleyBattle} from './red-span/operation';
export {approach,crossingShot,crossingDuration} from './red-span/crossing-shot';
export {FlightFocus} from './red-span/clearance';
import {type Point,type ScenarioGround} from './map';
import {Kit,blocks,white,orange,iron} from './red-span/kit';
import {ground,heights,clamp,cable,viaductHeight} from './red-span/land';
import {buildRoads,roads,crossings,paved} from './red-span/crossings';
import {landscape} from './red-span/landscape';
import {postDetail} from './red-span/post-detail';
import {installVisibility,type Cull} from './red-span/visibility';
import {GroundShade} from './red-span/ground-detail';
import {settlement} from './red-span/settlement';
import {yards} from './red-span/works';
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
 const passes:Cull[]=[],shade=new GroundShade(),animate=landscape(world,true,shade,passes);
 woods(world,shade);settlement(k,shade);yards(k,shade);
 shade.slab(world,322,63.54,-38,210,156,0x81847f);
 shade.slab(world,461,24.28,362,235,169,0x94897b);
 shade.slab(world,-324,63.15,-27,154,30,0x928775);
 crossings(k);freight(k,trucks,true);industry(k,true);trucks.bake(false);
 const towers=highwatch(k,world),smoke=incident(world,k);
 for(const b of blocks)shade.structure(b.x,b.z,b.r*2,b.d*2,Math.max(0,b.y-ground(b.x,b.z)));
 for(const x of [245,277,308])shade.structure(x,-47,29,33,8);
 // Make the supply column readable below the player, with running lights
 // down both sides and a flashing amber beacon on the lead cab.
 const lamps=new Kit(column);
 for(let i=0;i<13;i++){
  const x=-237-i*14;
  for(const side of [-1,1]){
   lamps.box(0xfff1a5,x+5.72,66.03,4.4+side*1.14,.28,.75,.56);
   lamps.box(0xff4316,x-5.61,66,4.4+side*1.21,.31,.58,.49);
   lamps.box(white,x-1.7,68.67,4.4+side*1.23,7.7,.13,.26);
  }
  lamps.box(i%3===0?orange:white,x-1.8,68.71,4.4,1.35,.11,3.08);
 }
 lamps.bake(false);
 // Gloved hands come out of the passenger windows as the escort passes.
 const wave=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),12);
 const hand=new T.Object3D();
 wave.frustumCulled=false;wave.visible=false;column.add(wave);
 for(let i=0;i<12;i++)wave.setColorAt(i,new T.Color(i%2?0xfbf1cf:0xf2922e));
 // A brake wave ripples back from the cab when the road is cut.
 const brakes=new T.InstancedMesh(new T.BoxGeometry(.64,1.12,.83),new T.MeshBasicMaterial({color:0xff3412}),26);
 brakes.frustumCulled=false;column.add(brakes);
 // Road studs run from the halted convoy to the east bank. Switch
 // the whole warning line to amber as soon as the lead cab brakes.
 const studs=new T.InstancedMesh(new T.BoxGeometry(.77,.12,.18),new T.MeshBasicMaterial(),52);
 const stud=new T.Object3D(),lamp=new T.Color();
 for(let i=0;i<52;i++){
  stud.position.set(-95+Math.floor(i/2)*3.16,.29,i%2?1.47:-1.47);stud.updateMatrix();
  studs.setMatrixAt(i,stud.matrix);
 }
 scene.add(studs);
 const brakeLamp=new T.Object3D();
 const beacon=new T.Mesh(new T.SphereGeometry(1.25,8,6),new T.MeshBasicMaterial({color:0xffbf35}));
 beacon.position.set(-233,69,4.4);column.add(beacon);
 column.scale.set(1,1.57,1.51);column.position.y=-deck*.57;column.position.z=-2.24;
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
 const guards=postDetail(scene);
 passes.push(guards.sync);
 installVisibility(scene,world,passes);
 const forts=slots.map((row,i)=>{
  const group=emplacement(world,i,row.map(p=>({x:mapX(p.x)/2.5,z:p.z*scale/2.5})));
  group.scale.set(2.5,4,2.5);group.visible=false;return group;
 });
 world.traverse(o=>{o.castShadow=false});
 // Recessed lamps on the six individual firing steps. Live occupancy,
 // not the historical rescue count, controls which bays light up.
 const lampsAtPosts=new T.InstancedMesh(new T.BoxGeometry(1,.12,.21),new T.MeshBasicMaterial(),6);
 const transform=new T.Object3D();
 const ready=new T.Color(0x64fff2),dark=new T.Color(0x313b42),firing=new T.Color(0xffde8c);
 const posts=slots.flat();
 posts.forEach((p,i)=>{
  const yaw=i<3?-Math.PI/2:.39;
  transform.position.set(p.x+.86*Math.sin(yaw),.71,p.z+.86*Math.cos(yaw));
  transform.rotation.y=yaw;transform.updateMatrix();
  lampsAtPosts.setMatrixAt(i,transform.matrix);lampsAtPosts.setColorAt(i,dark);
 });
 lampsAtPosts.count=0;scene.add(lampsAtPosts);
 const dispatchView=logistics(scene,elevation);
 const updateZone=warZone(scene,pickups,elevation);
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
  altitude:clearance((x,z)=>{
   const a=mapX(x),b=z*scale;
   let h=elevation(x,z);
   if(Math.abs(x-8.15)<3.4&&Math.abs(z+4.9)<4)h=Math.max(h,3.7);
   if(Math.abs(x-3)<4&&Math.abs(z-50)<6)h+=4.3;
   // Tower cross-braces, suspension wires and both ends of the fallen viaduct.
   if(Math.abs(a)<231&&Math.abs(b)<22)h=Math.max(h,(cable(a)-deck)/vertical-.7);
   if(Math.abs(Math.abs(a)-120)<17&&Math.abs(b)<24)h=Math.max(h,10);
   if(Math.abs(a+455)<16&&b<0&&b> -311&&Math.abs(b+160)>29)
    h=Math.max(h,(viaductHeight(b)-deck)/vertical);
   for(const o of obstacles)if(Math.abs(a-o.x)<o.r+10&&Math.abs(b-o.z)<o.d+10)
    h=Math.max(h,(o.y-deck)/vertical-1.6);
   return h;
  })
 };
 let t=0;
 const camera=new T.Camera();
 return {field,update(dt:number,travel:number,d?:Director){
  const delivered=d?.rescued??0;updateZone(t,dt,d);dispatchView(t,d);
  t+=dt;animate(camera,t);towers(t);smoke(t);
  const lead=d?.battle?.lead??leadStart;
  const stop=d?.battle?.beat==='intercept',go=d?.battle?.beat==='exit';
  const age=d?.battle?.seconds??0;
  studs.visible=!!d?.battle?.escort&&d.outcome!=='won';
  if(studs.visible){
   for(let i=0;i<52;i++){
    const n=Math.floor(i/2);
    const active=stop?Math.sin(7*t+n*.16)>0:(n-Math.floor(t*5))%6===0;
    studs.setColorAt(i,lamp.setHex(stop?active?0xff7325:0x6f321e:active?0xadffff:0x31798c));
   }
   studs.instanceColor!.needsUpdate=true;
  }
  brakes.count=0;
  if(stop||go){
   for(let j=0;j<13;j++){
    if(stop?age<j*.093:age>j*.075)continue;
    for(const sign of [-1,1]){
     brakeLamp.position.set(-242.82-j*14,66.43,4.4+sign*1.08);
     brakeLamp.scale.setScalar(1.22+.31*Math.sin(age*12-j*.88));
     brakeLamp.updateMatrix();brakes.setMatrixAt(brakes.count++,brakeLamp.matrix);
    }
   }
   brakes.instanceMatrix.needsUpdate=true;
  }
  wave.visible=travel>19;
  if(wave.visible)for(let j=0;j<6;j++){
   const rise=T.MathUtils.smoothstep(travel,19+j*1.55,26+j*1.55),a=.68*Math.sin(1.49*travel-j*2.3);
   for(let i=0;i<2;i++){
    const length=i?1.89:.84;
    hand.position.set(-233-14*j-Math.sin(a)*length*rise,67.28+Math.cos(a)*length*rise,5.91+.55*rise);
    hand.scale.set(i?.69:.52,i?.75:1.78,.55).multiplyScalar(Math.max(.001,rise));
    hand.rotation.z=a;hand.updateMatrix();wave.setMatrixAt(j*2+i,hand.matrix);
   }
   wave.instanceMatrix.needsUpdate=true;
  }
  beacon.visible=d?.outcome!=='won';
  beacon.material.color.setHex(stop?0xff4412:go?0x60fff4:0xffbf35);
  beacon.scale.setScalar(.67+.48*(1+Math.sin(t*11)));
  column.position.x=(lead-leadStart)*scale+travel*((-8-escortEnd)*scale/50);
  lampsAtPosts.count=delivered>=6?6:delivered>=3?3:0;
  for(let j=0;j<posts.length;j++){
   const u=j<lampsAtPosts.count?d?.defender(posts[j]):undefined;
   guards.set(j,u?.root.visible?u.root:undefined);
   if(j>=lampsAtPosts.count)continue;
   lampsAtPosts.setColorAt(j,!u?dark:u.cd>u.card.interval-.13?firing:ready);
  }
  if(lampsAtPosts.count)lampsAtPosts.instanceColor!.needsUpdate=true;
  forts.forEach((fort,i)=>{
   fort.visible=delivered>i*3;
   fort.scale.y=Math.min(4,Math.max(.1,(delivered-i*3)*4/3));
   sites[i].visible=delivered<(i+1)*3;
  });
 }};
}
// At the standard 22 degree lens the focus plane is 5.14 half-heights
// away. Reserve over two thirds of that for relief, projectiles and flight.
export const flightNear=(half:number)=>Math.min(40,half*1.6);
export function frame(cx:number,cz:number,half:number,aspect:number,overview:boolean,focus:number){
 const x=overview?-origin/scale:clamp(cx,-210+half*aspect,95-half*aspect);
 const z=overview?0:clamp(cz,-150+half*1.5,152-half*1.25);
 return {x,z,y:overview?0:focus};
}
