import * as T from 'three';
import {Kit,iron,white,orange,dark,slate,cement} from './kit';
import {sites,cover,type Rescue} from './mission';
import {updateUnitHealth} from '../unit-health';

const signal=0x5ff4fa;
function emplacement(scene:T.Scene,index:number){
 const group=new T.Group();
 scene.add(group);
 const k=new Kit(group),{box,beam,cyl}=k;
 const sand=new T.SphereGeometry(1,8,5);
 const yaw=index?-.78:Math.PI*.5;
 group.position.y=64.12;
 for(const [i,p] of cover[index].entries()){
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
export function fieldArt(scene:T.Scene,op:Rescue){
 const forts=[0,1].map(i=>emplacement(scene,i));
 const pads=new Kit(scene);
 for(const [i,p] of sites.entries()){
  pads.group([p.x,p.y+.13,p.z],0,()=>{
   for(let j=0;j<20;j++){
    const a=j*Math.PI*.1;
    pads.box(i===2?orange:white,8*Math.sin(a),0,8*Math.cos(a),1.89,.14,.49,a)
   }
   for(const side of [-1,1]){
    pads.box(white,side*2.35,.01,0,1,.16,6.9);
    if(i!==2){
     pads.box(0x536458,side*9,.65,-4,2.6,1.3,2);
     pads.box(white,side*9,.86,-4,2.68,.22,2.07)
    }
   }
   pads.box(white,0,.02,0,4.5,.16,1);
   for(const side of [-1,1])for(const z of [-6,6]){
    pads.cyl(iron,side*6,.5,z,.33,.96);pads.cyl(signal,side*6,1.13,z,.28,.44)
   }
  })
 }
 pads.bake(false);
 const ring=new T.Mesh(new T.RingGeometry(9.8,10.15,72),new T.MeshBasicMaterial({color:signal,transparent:true,side:T.DoubleSide,depthWrite:false}));
 ring.rotation.x=-Math.PI/2;scene.add(ring);
 const cable=new T.Mesh(new T.CylinderGeometry(.065,.065,1,5),new T.MeshBasicMaterial({color:0xf6ce73}));
 scene.add(cable);
 const smoke=new T.Group();scene.add(smoke);
 const fog=new T.SphereGeometry(1,7,5);
 for(let i=0;i<11;i++)smoke.add(new T.Mesh(fog,new T.MeshBasicMaterial({color:0xff9743,transparent:true,depthWrite:false})));
 const marker=new T.Vector3();
 return (camera:T.PerspectiveCamera,h:number)=>{
  for(const [i,s] of op.squads.entries()){
   forts[i].visible=s.built>0;
   forts[i].scale.y=Math.max(.01,s.built);
  }
  const t=op.elapsed;
  const p=sites[op.atBase?2:op.team];
  smoke.visible=op.operation&&!op.atBase&&!op.servicing;
  smoke.position.set(p.x+10,p.y+1,p.z-4);
  smoke.children.forEach((o,i)=>{
   const q=(t*.46+i/11)%1;
   o.position.set(q*q*6,19*q,Math.sin(q*8)*q*1.8);
   o.scale.setScalar(.6+q*3.5);
   ((o as T.Mesh).material as T.MeshBasicMaterial).opacity=(1-q)*.55
  });
  ring.visible=op.operation;ring.position.set(p.x,p.y+.37,p.z);
  ring.scale.setScalar(1+.25*(t%1));ring.material.opacity=.94-.6*(t%1);
  cable.visible=op.servicing&&op.clock>0;
  cable.position.set(p.x,p.y+8,p.z);cable.scale.y=15;
  for(const u of [...op.army.units,...op.enemies]){
   const q=u.root.position;
   marker.copy(q).project(camera);
   const d=camera.position.distanceTo(q);
   if(d>255||marker.z>1){u.bar.parent!.visible=false;continue}
   updateUnitHealth(u.bar,u.root,camera,d*1.01/h/u.root.scale.x,u.hp,u.card.hp,u.shield,true,u.fall)
  }
 }
}
