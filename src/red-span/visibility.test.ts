import {expect,it} from 'vitest';
import * as T from 'three';
import {installVisibility,surface} from './visibility';
import {postDetail} from './post-detail';

it('switches survey cells with the current camera and restores colors and terrain on return',()=>{
 const scene=new T.Scene(),world=new T.Scene();
 scene.add(world);world.position.x=-10;world.scale.set(.25,.1,.25);
 const geo=new T.PlaneGeometry(480,480,48,48).rotateX(-Math.PI/2);
 const land=surface(world,geo,new T.MeshBasicMaterial(),false,48,new Float32Array(49*49));
 const box=new T.BoxGeometry(),mat=new T.MeshLambertMaterial();
 for(const side of [-1,1]){
  const part=new T.InstancedMesh(box,mat,1);
  part.setMatrixAt(0,new T.Matrix4().makeTranslation(side*120,0,-120));
  part.setColorAt(0,new T.Color(side<0?0xff0000:0x00ff00));
  world.add(part);
 }
 installVisibility(scene,world,[land]);
 const batch=world.children.find(o=>o instanceof T.InstancedMesh) as T.InstancedMesh;
 const view=(x:number,r=5)=>{
  const cam=new T.OrthographicCamera(-r,r,r,-r,.1,200);
  cam.position.set(x,70,-30);cam.up.set(0,0,-1);cam.lookAt(x,0,-30);
  scene.updateMatrixWorld();cam.updateMatrixWorld();
  Reflect.apply(scene.onBeforeRender,scene,[null,scene,cam,null]);
  const color=new T.Color();batch.getColorAt(0,color);
  return [batch.count,color.getHex(),geo.drawRange.count];
 };
 expect(view(-40)).toEqual([1,0xff0000,24*24*6]);
 const v=batch.instanceMatrix.version;
 view(-39);
 expect(batch.instanceMatrix.version).toBe(v);
 expect(view(20)).toEqual([1,0x00ff00,24*24*6]);
 expect(view(0,100)).toEqual([2,0xff0000,48*48*6]);
 expect(view(200)[0]).toBe(0);
 expect(batch.visible).toBe(false);
 expect(view(-40)).toEqual([1,0xff0000,24*24*6]);
 expect(batch.visible).toBe(true);
});

it('copies individual movements and returns original meshes when a defender leaves',()=>{
 const scene=new T.Scene(),posts=postDetail(scene),geo=new T.BoxGeometry();
 geo.userData.sharedArmy=true;
 const a=new T.Mesh(geo,new T.MeshLambertMaterial());
 a.castShadow=a.receiveShadow=true;
 const b=a.clone(),hidden=a.clone();hidden.visible=false;
 const left=new T.Group(),right=new T.Group();
 left.add(a,hidden);right.add(b);scene.add(left,right);
 posts.set(0,left);posts.set(1,right);
 scene.updateMatrixWorld();posts.sync();
 const batch=scene.children.find(o=>o instanceof T.InstancedMesh) as T.InstancedMesh;
 expect(batch.count).toBe(2);
 expect(a.visible||b.visible).toBe(false);
 right.position.x=3;b.rotation.y=.9;
 scene.updateMatrixWorld();posts.sync();
 const m=new T.Matrix4();batch.getMatrixAt(1,m);
 expect(m.elements[12]).toBe(3);expect(m.elements[0]).toBeCloseTo(Math.cos(.9));
 posts.set(0);posts.sync();
 expect(batch.parent).toBeNull();expect(a.visible&&b.visible).toBe(true);
 expect(hidden.visible).toBe(false);
});
