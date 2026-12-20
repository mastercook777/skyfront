import * as T from 'three';
import {Kit,iron,white,orange,dark,slate} from './kit';
import {emplacement} from './emplacement';
import {sites,cover,type Rescue} from './mission';
import {updateUnitHealth} from '../unit-health';

const signal=0x5ff4fa;
export function fieldArt(scene:T.Scene,op:Rescue){
 const forts=[0,1].map(i=>emplacement(scene,i,cover[i]));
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
