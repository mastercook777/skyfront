import * as T from 'three';
import type {buildBay} from './hangar-stage';
import type {SceneScope} from './scene-scope';

// One surface and one rig. The bridge camera and the painted aperture
// never change registration when a service inspection closes.
export function refitCamera(app:HTMLElement,scope:SceneScope,bay:ReturnType<typeof buildBay>,
 renderer:T.WebGLRenderer,parked:{enable:(on:boolean)=>void},reduced:MediaQueryList){
 const m=bay.mech,canvas=renderer.domElement,host=canvas.parentElement!;
 const camera=new T.PerspectiveCamera(34,1,.12,80);
 const pose={yaw:-.38,range:10.5,y:2.6};
 const shots:Record<string,[number,number,number,T.Object3D[]]>={
  armor:[-.35,8.8,3,[m.body]],aura:[.34,7.6,3.45,[m.head]],
  engine:[-2.43,8.4,3.32,[...m.wings]],missileCycle:[-.95,8.6,3.1,[...m.arms]],
  twin:[.63,9.3,2.8,[m.gun]],pierce:[1.04,8.7,2.5,[m.gun]]
 };
 let selected='',last=0;
 const reset:Array<()=>void>=[];
 function restore(){for(const fn of reset.splice(0))fn();}
 function highlight(parts:T.Object3D[]){
  const visited=new Set<T.Object3D>();
  function visit(node:T.Object3D){
   if(visited.has(node)||!node.visible)return;
   visited.add(node);
   if(node instanceof T.Mesh){
    const material=node.material;
    const glow=(base:T.Material)=>{
     if(!(base instanceof T.MeshStandardMaterial||base instanceof T.MeshPhongMaterial))return base;
     const copy=base.clone();copy.emissive.setHex(0x087eac);copy.emissiveIntensity=1.02;
     reset.push(()=>copy.dispose());return copy;
    };
    node.material=Array.isArray(material)?material.map(glow):glow(material);
    reset.push(()=>{node.material=material;});
   }
   for(const child of node.children){
    if(node===m.body&&[m.head,...m.arms,...m.wings].some(p=>child===p))continue;
    visit(child);
   }
  }
  parts.forEach(visit);
 }
 function leave(){
  if(!selected)return;
  restore();selected='';host.append(canvas);parked.enable(true);
  renderer.setScissorTest(true);
 }
 scope.own(leave);
 return (aspect:number)=>{
  const id=app.dataset.inspect||'',slot=id&&app.querySelector<HTMLElement>('#inspection');
  if(!slot||!shots[id]){leave();return false}
  if(canvas.parentElement!==slot)slot.append(canvas);
  const [angle,range,height,parts]=shots[id];
  if(selected!==id){
   restore();parked.enable(false);highlight(parts);selected=id;
  }
  const now=performance.now(),k=reduced.matches?1:1-Math.exp(-Math.min(80,now-last)/200);
  last=now;
  pose.yaw+=Math.atan2(Math.sin(angle-pose.yaw),Math.cos(angle-pose.yaw))*k;
  pose.range+=(range*1.22-pose.range)*k;pose.y+=(height-pose.y)*k;
  // Clip foreground rails as the camera passes behind the service lift.
  camera.near=pose.range-2.65;camera.aspect=aspect;camera.updateProjectionMatrix();
  camera.position.set(Math.sin(pose.yaw)*pose.range,pose.y+1.15,Math.cos(pose.yaw)*pose.range);
  camera.lookAt(0,pose.y,0);
  camera.projectionMatrix.elements[8]=.068;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  renderer.setScissorTest(false);renderer.render(bay.scene,camera);return true;
 };
}
