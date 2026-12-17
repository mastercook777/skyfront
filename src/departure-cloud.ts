import * as T from 'three';
import {apronZ} from './hangar-transfer';
import {cloudEntry,diveAt,skyCut} from './departure-dive';
import {ease,rise} from './departure-time';
import {flightCloudSheet} from './sortie-flight';

// A distant sea below the flight, with a different parallax rate from
// the broken banks in the flight path and the wisps beside the lens.
export function cloudView(run:number,aspect:number){
 const track=T.MathUtils.clamp((run-skyCut)/2.58,0,1);
 const down=ease(run,2.7,4.55);
 const size=.64-.13*down;
 const width=size*Math.min(1.36,aspect*9/16);
 return {width,size,x:(1-width)*(.04+.92*track),y:(1-size)*(.14+.64*track-.15*down)};
}
export function cloudCrossing(scene:T.Scene){
 const sea=new T.TextureLoader().load(import.meta.env.BASE_URL+'op/sortie/cloud-sea-v1.webp');
 sea.colorSpace=T.SRGBColorSpace;
 const map=new T.CanvasTexture(flightCloudSheet(83,384,128));map.colorSpace=T.SRGBColorSpace;
 const group=new T.Group(),quad=new T.PlaneGeometry();
 group.visible=false;scene.add(group);
 const entry=diveAt(cloudEntry),h=rise+1.45;
 const banks:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>[]=[];
 function bank(x:number,y:number,z:number,w:number,d:number,angle:number,alpha:number){
  const mat=new T.MeshBasicMaterial({map,opacity:alpha,transparent:true,depthWrite:false,toneMapped:false,fog:false});
  const cloud=new T.Mesh(quad,mat);
  cloud.rotation.set(-Math.PI/2,angle,0,'YXZ');
  cloud.position.set(x,h+y,apronZ+z);cloud.scale.set(w,d,1);
  cloud.renderOrder=20+banks.length;
  banks.push(cloud);group.add(cloud);
 }
 // Echelons of mist at separate world heights. The aircraft crosses
 // nose first. Its exhaust remains above each surface a little longer.
 for(let i=0;i<8;i++){
  const v=entry.altitude-7+i*1.65;
  bank(entry.lateral+Math.sin(i*7)*6,v,entry.distance+Math.cos(i*4)*3,
   58+i*3,36+i*1.7,.45+i*1.88,.92);
 }
 bank(-26,73,216,43,17,.3,.68);
 bank(14,72,225,50,20,-.7,.55);
 bank(-6,78,238,40,17,1.6,.43);
 bank(-7,87,213,32,8,.8,.54);
 bank(-8,89,226,31,9,.47,.54);
 bank(-5,82,249,57,25,1.7,.57);
 bank(-12,86,257,52,22,-.7,.8);
 return {
  update(run:number,sky:T.Texture,cam:T.PerspectiveCamera){
   group.visible=run>=skyCut;
   if(!group.visible)return sky;
   const {width,size,x,y}=cloudView(run,cam.aspect);
   // Use the original cloud tops on a slow connection until the plate arrives.
   const plate=sea.image?sea:sky;
   plate.repeat.set(width,sea.image?size:.27);plate.offset.set(x,sea.image?y:.02);
   return plate;
  },
  dispose(){
   group.removeFromParent();quad.dispose();sea.dispose();map.dispose();
   for(const cloud of banks)cloud.material.dispose();
  }
 };
}
