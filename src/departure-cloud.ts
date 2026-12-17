import * as T from 'three';
import {apronZ} from './hangar-transfer';
import {cloudEntry,ease,flyout} from './departure-time';

// Track into the shaded part of the existing painted tower. Keep the right
// edge of the sky in the frame until the aircraft reaches the cloud.
export function cloudView(run:number){
 const turn=ease(run,1.75,4.08);
 const size=1-.72*turn-.115*ease(run,3.55,4.68);
 return {size,x:(1-size)*(1-.107*ease(run,3.54,4.42)),y:(1-size)*.356};
}

// Reproject that same sky on depth slices across the flight path. Opaque
// parts of the aircraft cross them nose first. The two near wakes stay
// in front and are clipped at the entry point in departure-exhaust.
export function cloudCrossing(scene:T.Scene){
 const group=new T.Group(),quad=new T.PlaneGeometry();
 group.visible=false;scene.add(group);
 const layers=[[-.115,.24],[-.067,.39],[-.015,.68],[.045,1]].map(([dt,opacity],i)=>{
  const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false,fog:false});
  const sheet=new T.Mesh(quad,mat);
  sheet.frustumCulled=false;sheet.renderOrder=10+i;
  const f=flyout(cloudEntry+dt);
  group.add(sheet);
  return {sheet,opacity,z:apronZ+f.distance};
 });
 return {
  update(run:number,sky:T.Texture,cam:T.PerspectiveCamera){
   const {size,x,y}=cloudView(run);
   sky.repeat.set(size,size);sky.offset.set(x,y);
   group.visible=!!sky.image&&run>3.1;
   if(!group.visible)return;
   for(const {sheet,z,opacity} of layers){
    // Only the opaque slice is needed once the engines have passed.
    sheet.visible=run<cloudEntry+.19||opacity===1;
    if(!sheet.visible)continue;
    const depth=z-cam.position.z;
    const height=2*depth*Math.tan(cam.fov*Math.PI/360);
    sheet.position.copy(cam.position);
    sheet.quaternion.copy(cam.quaternion);
    sheet.translateZ(-depth);
    sheet.scale.set(height*cam.aspect,height,1);
    sheet.material.map=sky;
    sheet.material.opacity=opacity*ease(run,3.1,3.36);
   }
  },
  dispose(){
   group.removeFromParent();quad.dispose();
   for(const {sheet} of layers)sheet.material.dispose();
  }
 };
}
