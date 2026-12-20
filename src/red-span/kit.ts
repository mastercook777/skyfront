import * as T from 'three';
export const V=T.Vector3,up=new V(0,1,0);
export type XYZ=[number,number,number];
export const iron=0x354657,slate=0x535e62,white=0xe5e1cd,pearl=0xf9f5e2,red=0xd84024,orange=0xfa9b23,dark=0x243743,glass=0x295061,cement=0xb4afa0;
const block=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,16),pipe=new T.CylinderGeometry(1,1,1,7),ball=new T.SphereGeometry(1,14,9);
const mat=new T.MeshLambertMaterial({side:T.DoubleSide});
type Instance={matrix:T.Matrix4,color:number};
export class Kit {
 private batches=new Map<T.BufferGeometry,Instance[]>();
 private base=new T.Matrix4();
 private obj=new T.Object3D();
 constructor(public scene:T.Object3D){}
 group(origin:XYZ,yaw:number,fn:()=>void,tilt=0,roll=0){
  const old=this.base,o=this.obj;
  o.position.set(...origin);o.rotation.set(tilt,yaw,roll,'YXZ');o.scale.setScalar(1);o.updateMatrix();
  this.base=old.clone().multiply(o.matrix);fn();this.base=old;
 }
 add(g:T.BufferGeometry,col:number,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0,tilt=0,roll=0,q?:T.Quaternion){
  let rows=this.batches.get(g);if(!rows)this.batches.set(g,rows=[]);
  const o=this.obj;o.position.set(x,y,z);o.scale.set(w,h,d);
  if(q)o.quaternion.copy(q);else o.rotation.set(tilt,yaw,roll,'YXZ');
  o.updateMatrix();rows.push({matrix:this.base.clone().multiply(o.matrix),color:col});
 }
 box=(c:number,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0,tilt=0,roll=0)=>this.add(block,c,x,y,z,w,h,d,yaw,tilt,roll)
 cyl=(c:number,x:number,y:number,z:number,r:number,h:number,tilt=0,roll=0)=>this.add(round,c,x,y,z,r,h,r,0,tilt,roll)
 oval=(c:number,x:number,y:number,z:number,w:number,h:number,d:number)=>this.add(ball,c,x,y,z,w,h,d)
 beam=(color:number,a:XYZ,b:XYZ,r:number,rect=0)=>{
  const p=new V(...a),v=new V(...b).sub(p),len=v.length();p.addScaledVector(v,.5);
  this.add(rect?block:pipe,color,p.x,p.y,p.z,r,len,rect||r,0,0,0,new T.Quaternion().setFromUnitVectors(up,v.normalize()));
 };
 bake(shadows=true){
  for(const [geometry,items] of this.batches){
   const mesh=new T.InstancedMesh(geometry,mat,items.length);
   items.forEach((it,i)=>{mesh.setMatrixAt(i,it.matrix);mesh.setColorAt(i,new T.Color(it.color))});
   mesh.castShadow=shadows;mesh.receiveShadow=true;mesh.computeBoundingSphere();this.scene.add(mesh)
  }
  this.batches.clear()
 }
}
export const blocks:{x:number,z:number,y:number,r:number,d:number}[]=[];
export function keep(x:number,z:number,y:number,r:number,d=r){blocks.push({x,z,y,r,d})}
