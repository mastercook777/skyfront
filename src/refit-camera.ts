import * as T from 'three';
import type {buildBay} from './hangar-stage';
import type {SceneScope} from './scene-scope';

const {smoothstep,lerp:mix}=T.MathUtils;
// Keep one live canvas registered with the P33 pane for the entire move.
// Reverse on the same path, including when the player backs out mid-shot.
export function refitCamera(app:HTMLElement,scope:SceneScope,bay:ReturnType<typeof buildBay>,
 renderer:T.WebGLRenderer,parked:{enable:(on:boolean)=>void},reduced:MediaQueryList){
 const shell=bulkhead();bay.scene.add(shell);scope.own(()=>{shell.removeFromParent();shell.geometry.dispose();shell.material.dispose();shell.dispose()});
 const m=bay.mech,camera=new T.PerspectiveCamera(34,1,.12,100);
 const aim=new T.Vector3(),point=new T.Vector3();
 const pose={yaw:-.35,range:10.5,y:2.8};
 const shots:Record<string,[number,number,number,T.Object3D[]]>={
  armor:[-.35,10.45,2.87,[m.body]],aura:[.34,7.9,3.68,[m.head]],
  engine:[-2.65,9.3,3.08,[...m.wings]],missileCycle:[-.73,9.65,3.16,[...m.arms]],
  twin:[.53,10,2.62,[m.gun]],pierce:[1.04,9.4,2.57,[m.gun]]
 };
 let selected='',last=0,progress=0,selectionTime=0,scissor=false;
 type Lit=T.MeshStandardMaterial|T.MeshPhongMaterial;
 const lock=new T.Box3(),partBox=new T.Box3();
 const lamps=new Map<Lit,Lit>();
 const reset:Array<()=>void>=[];
 function restore(){
  for(const fn of reset.splice(0))fn();
  for(const material of lamps.values())material.dispose();
  lamps.clear();
 }
 function highlight(parts:T.Object3D[]){
  function glow(base:T.Material){
   if(!(base instanceof T.MeshStandardMaterial||base instanceof T.MeshPhongMaterial))return base;
   if(!lamps.has(base))lamps.set(base,base.clone());
   return lamps.get(base)!;
  }
  function visit(node:T.Object3D){
   if(!node.visible||m.elbows.some(joint=>joint===node))return;
   if(node instanceof T.Mesh){
    if(!node.geometry.boundingBox)node.geometry.computeBoundingBox();
    lock.union(partBox.copy(node.geometry.boundingBox!).applyMatrix4(node.matrixWorld));
    const material=node.material;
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
  shell.visible=false;restore();selected='';last=0;parked.enable(true);
  renderer.setScissorTest(scissor);delete app.dataset.refit;
 }
 scope.own(leave);
 function draw(bridge:T.PerspectiveCamera){
  const id=app.dataset.inspect||'';
  if(!id&&!selected)return false;
  const now=performance.now(),dt=last?Math.min(85,now-last):0;
  last=now;
  const [angle,range,height,parts]=shots[id||selected];
  if(id&&selected!==id){
   if(!selected){
    scissor=renderer.getScissorTest();renderer.setScissorTest(false);parked.enable(false);
    pose.yaw=angle;pose.range=range;pose.y=height;
   }
   restore();lock.makeEmpty();highlight(parts);selected=id;selectionTime=now;
  }
  progress=reduced.matches?(id?1:0):T.MathUtils.clamp(progress+dt/(id?1460:-950),0,1);
  if(!id&&!progress){leave();return false}
  const k=reduced.matches?1:1-Math.exp(-dt/185);
  pose.yaw+=Math.atan2(Math.sin(angle-pose.yaw),Math.cos(angle-pose.yaw))*k;
  pose.range+=(range-pose.range)*k;pose.y+=(height-pose.y)*k;

  // The glass clears first. Pass through the frame, then ease down to eye level.
  const u=smoothstep(progress,.12,1),pass=smoothstep(progress,.1,.64);
  shell.visible=progress>.16;
  const stage=progress===1?'bench':'transit';
  if(app.dataset.refit!==stage)app.dataset.refit=stage;
  const style=(key:string,value:number,unit='')=>app.style.setProperty('--refit-'+key,value+unit);
  if(stage==='transit'||!dt||app.style.getPropertyValue('--refit-panel')!=='1'){
   style('zoom',1+pass*2.4);style('room',1-smoothstep(progress,.34,.64));
   style('ui',1-smoothstep(progress,0,.26));style('seat',112*pass,'%');
   const shift=1-smoothstep(progress,.08,.41);
   style('cover',1+.15*shift*smoothstep(progress,.1,.24));
   style('x',7*shift,'%');style('y',-shift,'%');style('panel',smoothstep(progress,.72,1));
  }
  const pulse=reduced.matches?.5:.5+.5*Math.cos((now-selectionTime)*Math.PI/1080);
  const gain=smoothstep(progress,.66,1)*(reduced.matches?1:smoothstep(now-selectionTime,0,280));
  for(const [base,lit] of lamps){
   lit.emissive.copy(base.emissive).multiplyScalar(base.emissiveIntensity);
   const brightness=gain*(.2+.8*Math.sqrt(Math.max(base.color.r,base.color.g,base.color.b)));
   lit.emissive.g+=brightness*(.023+.145*pulse);lit.emissive.b+=brightness*(.05+.25*pulse);
   lit.emissiveIntensity=1;
  }
  // An engine inspection can be the first or the last selection. Orbit
  // around the lift instead of interpolating a chord through the pilot.
  const start=Math.atan2(bridge.position.x,bridge.position.z);
  const arc=Math.atan2(Math.sin(pose.yaw-start),Math.cos(pose.yaw-start));
  const yaw=start+arc*smoothstep(progress,.34,1);
  const radius=mix(Math.hypot(bridge.position.x,bridge.position.z),pose.range,u);
  camera.position.set(Math.sin(yaw)*radius,mix(bridge.position.y,pose.y+1.12,u),Math.cos(yaw)*radius);
  aim.set(0,mix(2.65,pose.y,u),0);camera.lookAt(aim);
  camera.near=mix(bridge.near,Math.max(.12,camera.position.distanceTo(aim)-3.15),smoothstep(progress,.37,.69));
  camera.aspect=bridge.aspect;camera.fov=mix(bridge.fov,34,u);camera.updateProjectionMatrix();
  camera.projectionMatrix.elements[8]=mix(bridge.projectionMatrix.elements[8],.068,u);
  camera.projectionMatrix.elements[9]=mix(bridge.projectionMatrix.elements[9],0,u);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  renderer.render(bay.scene,camera);
  const marker=app.querySelector<HTMLElement>('#inspection');
  if(marker&&!lock.isEmpty()){
   lock.getCenter(point);
   const [w,h]=selected==='armor'?[31,27]:selected==='aura'?[19,20]:selected==='engine'?[63,36]:selected==='missileCycle'?[55,27]:[24,45];
   marker.style.setProperty('--lock-width',w+'cqh');marker.style.setProperty('--lock-height',h+'cqh');
   point.project(camera);
   marker.style.setProperty('--target-x',(50+50*point.x)+'%');
   marker.style.setProperty('--target-y',(50-50*point.y)+'%');
  }
  return true;
 }
 return draw;
}

// Reverse angles see beyond the original one-sided P33 set. Complete the
// distant service gallery with a single unlit instanced draw, no shadow pass.
function bulkhead(){
 const colors=[0x111f30,0x233446,0x30465b,0x526479,0xf2ae5c,0x9bdcff];
 const wall=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({fog:false}),32*9);
 const panel=new T.Object3D();
 let i=0;
 for(let j=0;j<32;j++){
  const a=j*Math.PI/16;
  const slab=(x:number,y:number,z:number,w:number,h:number,d:number,c:number)=>{
   panel.position.set(0,y,0);panel.rotation.y=a;
   panel.translateZ(34+z);panel.translateX(x);panel.scale.set(w,h,d);panel.updateMatrix();
   wall.setMatrixAt(i,panel.matrix);wall.setColorAt(i++,new T.Color(colors[c]));
  };
  slab(0,5,0,6.88,38,1,0);
  slab(0,5,-.5,6.2,17,.2,1);
  slab(0,9,-.68,5.6,4,.25,2);
  slab(-3,5,-.8,.36,30,1,2);
  slab(0,5,-1,6.9,.6,1,2);
  slab(0,5.4,-1.1,6.9,.09,1,3);
  slab(0,4.3,-1,3.1,.17,.5,4);
  slab(0,11.5,-1,4.2,.2,.5,5);
  slab(0,12,-1,6.9,.5,1,2);
 }
 wall.visible=false;
 return wall;
}
