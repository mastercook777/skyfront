import * as T from 'three';
import {expect,it} from 'vitest';
import {batchParkedRig,dockShadowClock,instanceServiceParts,glassScissor,nextBayFrame} from './hangar-performance';
import {bayCamera,buildBay} from './hangar-stage';

it('keeps a steady dock cadence across display rates and resets after a stall',()=>{
 for(const rate of [60,90,120,144]){
  let deadline=0,frames=0;
  for(let i=0;i<rate*3;i++){
   const now=Math.round(i*10000/rate)/10;
   if(now<deadline-1)continue;
   deadline=nextBayFrame(now,deadline,60);frames++;
  }
  expect(frames).toBe(180);
 }
 expect(nextBayFrame(900,100,60)).toBeCloseTo(900+1000/60);
});

it('clips only outside the shifted and tilted P10 glass',()=>{
 for(const [w,h] of [[1280,720],[844,390],[640,360],[390,844],[2560,1080]]){
  const r=glassScissor(w,h),k=Math.max(w/1672,h/941);
  expect(r.x).toBeGreaterThanOrEqual(0);expect(r.y).toBeGreaterThanOrEqual(0);
  expect(r.x+r.width).toBeLessThanOrEqual(w);expect(r.y+r.height).toBeLessThanOrEqual(h);
  for(const px of [184,1319])for(const py of [120,659])for(const tilt of [-3,3]){
   const x=T.MathUtils.clamp(w*.43+(px-836)*k+tilt,0,w);
   const y=T.MathUtils.clamp(h*.49-(py-470.5)*k+tilt,0,h);
   expect(x).toBeGreaterThanOrEqual(r.x);expect(x).toBeLessThanOrEqual(r.x+r.width);
   expect(y).toBeGreaterThanOrEqual(r.y);expect(y).toBeLessThanOrEqual(r.y+r.height);
  }
 }
});

it('bakes in rig space, keeps glass and different shadow passes independent and restores the rig',()=>{
 const root=new T.Group(),g=new T.BoxGeometry(),paint=new T.MeshStandardMaterial();
 root.position.set(4,1,-2);root.rotation.y=.65;root.scale.setScalar(1.04);
 const a=new T.Mesh(g,paint),b=a.clone(),c=a.clone();
 c.castShadow=true;
 const glass=new T.Mesh(g,new T.MeshBasicMaterial({transparent:true}));
 a.add(glass);root.add(a,b,c);a.position.x=1;b.position.x=3;
 const parked=batchParkedRig(root),batch=root.getObjectByName('parked-surfaces') as T.Mesh;
 batch.geometry.computeBoundingBox();
 expect(batch.geometry.boundingBox!.min.x).toBeCloseTo(.5);
 expect(batch.geometry.boundingBox!.max.x).toBeCloseTo(3.5);
 expect(a.visible).toBe(true);expect([a,b,c,glass].map(o=>o.layers.mask)).toEqual([0,0,1,1]);
 parked.enable(false);expect(batch.visible).toBe(false);expect(a.layers.mask).toBe(1);
 parked.enable(true);expect(batch.visible).toBe(true);parked.dispose();
 expect(root.children.length).toBe(3);expect(b.layers.mask).toBe(1);expect(b.geometry).toBe(g);
});

it('reuses the camera through transfer, resize and return without accumulating offsets',()=>{
 const camera=bayCamera(1,true);
 for(const slide of [0,.5,1,0]){
  const pose={slide,z:slide*4,deploy:slide},aspect=1.77+slide;
  const fresh=bayCamera(aspect,true,pose);
  expect(bayCamera(aspect,true,pose,camera)).toBe(camera);
  expect(camera.projectionMatrix.elements).toEqual(fresh.projectionMatrix.elements);
  expect(camera.matrixWorld.elements).toEqual(fresh.matrixWorld.elements);
 }
});

it('reuses shadows only between parked draws and forces both endpoints',()=>{
 const refresh=dockShadowClock();
 expect([0,1,2,3,4,5].map(i=>refresh(i/60,false))).toEqual([true,false,true,false,true,false]);
 expect(refresh(.1,true)).toBe(true);
 expect(refresh(.11,true)).toBe(true);
 expect(refresh(.12,false)).toBe(true);
 expect(refresh(.13,false)).toBe(false);
 expect(refresh(.13,false,true)).toBe(true);
 expect(refresh(.23,false)).toBe(true);
});

it('keeps service actors articulated and restores original pieces on disposal',()=>{
 const {scene,serviceActors,boxGeo,update}=buildBay(true);
 const parts:T.Mesh[]=[];
 for(const actor of serviceActors)actor.traverseVisible(o=>{
  if(o instanceof T.Mesh&&o.geometry===boxGeo)parts.push(o);
 });
 const original=scene.onBeforeRender,count=scene.children.length;
 const dispose=instanceServiceParts(scene,serviceActors,boxGeo);
 const meshes=scene.children.slice(count) as T.InstancedMesh[];
 expect(meshes.length).toBeGreaterThan(0);
 expect(parts.filter(p=>!p.visible).length).toBeGreaterThan(75);
 for(const t of [0,1.7,3.5]){
  update(t);scene.updateMatrixWorld(true);
  scene.onBeforeRender(...([] as unknown as Parameters<typeof scene.onBeforeRender>));
  for(const mesh of meshes){
   const same=parts.filter(p=>p.material===mesh.material);
   expect(mesh.count).toBe(same.length);
   expect(mesh.castShadow&&mesh.receiveShadow).toBe(true);
   same.forEach((part,i)=>{
    const matrix=new T.Matrix4();mesh.getMatrixAt(i,matrix);
    expect(matrix.elements).toEqual(part.matrixWorld.elements.map(Math.fround));
   });
  }
 }
 dispose();
 expect(scene.onBeforeRender).toBe(original);
 expect(scene.children).toHaveLength(count);
 expect(parts.every(p=>p.visible)).toBe(true);
});
