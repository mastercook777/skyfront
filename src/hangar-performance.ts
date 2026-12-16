import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// A parked rig can move as a whole on the lift. Preserve the source hierarchy
// for animation, optical sockets, decals, glass sorting and the diagnostic feed.
export function batchParkedRig(root:T.Group){
 root.updateWorldMatrix(true,true);
 const inverse=root.matrixWorld.clone().invert();
 const groups=new Map<string,T.Mesh[]>();
 root.traverseVisible(o=>{
  if(!(o instanceof T.Mesh)||o instanceof T.SkinnedMesh||o instanceof T.InstancedMesh)return;
  const g=o.geometry as T.BufferGeometry,m=o.material;
  if(Array.isArray(m)||m.transparent||!m.visible||o.layers.mask!==1||o.morphTargetInfluences||
     g.drawRange.start!==0||Number.isFinite(g.drawRange.count)||o.matrixWorld.determinant()<=0)return;
  const key=[m.id,o.castShadow,o.receiveShadow,o.renderOrder,!!g.index,...Object.keys(g.attributes).sort()].join('/');
  const list=groups.get(key)??[];list.push(o);groups.set(key,list);
 });
 const sources:T.Mesh[]=[],batches:T.Mesh[]=[];
 for(const list of groups.values()){
  if(list.length<2)continue;
  const copies=list.map(mesh=>mesh.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld)));
  const geometry=mergeGeometries(copies);
  for(const copy of copies)copy.dispose();
  if(!geometry)continue;
  const first=list[0],batch=new T.Mesh(geometry,first.material);
  batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;
  batch.renderOrder=first.renderOrder;batch.name='parked-surfaces';
  batches.push(batch);sources.push(...list);root.add(batch);
 }
 let active=false;
 function enable(on:boolean){
  if(active===on)return;
  active=on;
  // Mask only the merged draws. Hidden mesh parents would hide their unmerged children.
  for(const source of sources)source.layers.mask=on?0:1;
  for(const batch of batches)batch.visible=on;
 }
 enable(true);
 return {enable,dispose(){
  enable(false);
  for(const mesh of batches){mesh.removeFromParent();mesh.geometry.dispose();}
 }};
}

// Painted P10 alpha openings in the 1672 x 941 source, with a generous guard
// for filtering and the independent 3px tilt. Three's scissor origin is bottom left.
export function glassScissor(width:number,height:number){
 const cover=Math.max(width/1672,height/941);
 const x0=width*(.5-.07),y0=height*(.5+.01);
 const left=Math.max(0,Math.floor(x0+(178-836)*cover-6));
 const right=Math.min(width,Math.ceil(x0+(1327-836)*cover+6));
 const top=Math.max(0,Math.floor(y0+(112-470.5)*cover-6));
 const bottom=Math.min(height,Math.ceil(y0+(666-470.5)*cover+6));
 return {x:left,y:height-bottom,width:right-left,height:bottom-top};
}

// Keep the deadline anchored to the display clock. Recover from a stalled
// frame without emitting a burst of catch-up renders.
export function nextBayFrame(now:number,deadline:number,hz:number){
 const interval=1000/hz;
 return deadline&&now-deadline<interval?deadline+interval:now+interval;
}

// All crew and shuttle box parts share geometry. Keep the joint hierarchy
// animated and copy the final world transforms once, before both passes.
// The bay scene is the world origin and the actors have no hidden parts.
export function instanceServiceParts(scene:T.Scene,actors:T.Group[],box:T.BufferGeometry){
 const groups=new Map<T.Material,T.Mesh[]>();
 for(const actor of actors)actor.traverseVisible(part=>{
  if(!(part instanceof T.Mesh)||part.geometry!==box||!part.castShadow||!part.receiveShadow)return;
  const list=groups.get(part.material)??[];
  list.push(part);groups.set(part.material,list);
 });
 const batches:Array<{mesh:T.InstancedMesh,parts:T.Mesh[]}>=[];
 for(const [material,parts] of groups){
  if(parts.length<2)continue;
  const mesh=new T.InstancedMesh(box,material,parts.length);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.castShadow=mesh.receiveShadow=true;
  mesh.frustumCulled=false; // Moving workers can leave the bounds of their initial poses.
  for(const part of parts)part.visible=false;
  scene.add(mesh);batches.push({mesh,parts});
 }
 const before=scene.onBeforeRender;
 scene.onBeforeRender=function(...args){
  before.apply(this,args);
  for(const {mesh,parts} of batches){
   for(let i=0;i<parts.length;i++)mesh.setMatrixAt(i,parts[i].matrixWorld);
   mesh.instanceMatrix.needsUpdate=true;
  }
 };
 return ()=>{
  scene.onBeforeRender=before;
  for(const {mesh,parts} of batches){
   for(const part of parts)part.visible=true;
   mesh.removeFromParent();mesh.dispose();
  }
 };
}

// The deck light is fixed. Refresh small moving crew shadows at 30 Hz
// while parked, and every rendered frame throughout lift or form travel.
export function dockShadowClock(){
 let last=-Infinity,wasMoving=false;
 return (seconds:number,moving:boolean,force=false)=>{
  const refresh=force||moving||wasMoving||seconds-last>=1/30-.001;
  if(refresh)last=seconds;
  wasMoving=moving;
  return refresh;
 };
}
