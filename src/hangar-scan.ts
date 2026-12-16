import * as T from 'three';

// The small diagnostic displays can discard whole surfaces. At course-preview
// scale that loses limbs. Pack the actual posed triangles before the lift moves.
// A fixed-size depth buffer keeps occlusion independent of submission order
// without creating a second WebGL context or reading back the hangar.
export function scanHull(root:T.Object3D){
 root.updateWorldMatrix(true,true);
 const meshes:T.Mesh[]=[];
 let count=0;
 const bounds=new T.Box3();
 root.traverseVisible(o=>{
  if(!(o instanceof T.Mesh)||o.material.visible===false||o.material.opacity<.15)return;
  const g=o.geometry as T.BufferGeometry;
  const p=g.getAttribute('position');if(!p)return;
  g.computeBoundingBox();bounds.union(g.boundingBox!.clone().applyMatrix4(o.matrixWorld));
  count+=g.index?.count??p.count;meshes.push(o);
 });
 const center=bounds.getCenter(new T.Vector3()),v=new T.Vector3();
 const data=new Float32Array(Math.floor(count/3)*10);
 let radiusSq=0,offset=0;
 for(const mesh of meshes){
  const g=mesh.geometry as T.BufferGeometry,pos=g.getAttribute('position'),idx=g.index;
  const color='color' in mesh.material?mesh.material.color as T.Color:undefined;
  // Retain the high/low values of the livery under the cyan emission.
  const value=color?.isColor?Math.sqrt(color.r*.3+color.g*.5+color.b*.2):.6;
  for(let i=0;i+2<(idx?.count??pos.count);i+=3){
   for(let j=i;j<i+3;j++){
    v.fromBufferAttribute(pos,idx?idx.getX(j):j).applyMatrix4(mesh.matrixWorld).sub(center);
    radiusSq=Math.max(radiusSq,v.lengthSq());
    v.toArray(data,offset);offset+=3;
   }
   data[offset++]=value;
  }
 }
 return {data,radius:Math.sqrt(radiusSq)||1};
}

export class HullScan{
 private depth=new Float32Array(360*360);
 private image?:ImageData;
 private view=new T.Matrix4();
 private yaw=new T.Matrix4();
 private a=new T.Vector3();private b=new T.Vector3();private c=new T.Vector3();
 draw(ctx:CanvasRenderingContext2D,hull:ReturnType<typeof scanHull>,yaw:number,pitch:number){
  const {data,radius}=hull,{a,b,c,depth,view}=this;
  const image=this.image??(this.image=ctx.createImageData(360,360)),pixels=image.data;
  depth.fill(-Infinity);pixels.fill(0);
  const scale=170/radius;
  view.makeRotationX(pitch).multiply(this.yaw.makeRotationY(yaw)).scale(new T.Vector3(scale,scale,scale));
  view.setPosition(180,180,0);
  for(let i=0;i<data.length;i+=10){
   a.fromArray(data,i).applyMatrix4(view);
   b.fromArray(data,i+3).applyMatrix4(view);
   c.fromArray(data,i+6).applyMatrix4(view);
   const ux=b.x-a.x,uy=b.y-a.y,uz=b.z-a.z,vx=c.x-a.x,vy=c.y-a.y,vz=c.z-a.z;
   const nz=ux*vy-uy*vx;if(nz<.001)continue;
   const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz;
   const length=Math.sqrt(nx*nx+ny*ny+nz*nz);
   const key=Math.max(0,(-.38*nx+.68*ny+.62*nz)/length);
   const tone=.095+.19*(1-nz/length)+(.37+.63*data[i+9])*(.25+.61*key);
   const left=Math.ceil(Math.min(a.x,b.x,c.x)),right=Math.floor(Math.max(a.x,b.x,c.x));
   const low=Math.ceil(Math.min(a.y,b.y,c.y)),high=Math.floor(Math.max(a.y,b.y,c.y));
   for(let y=low;y<=high;y++){
    const dy=y-a.y;
    let u=(left-a.x)*vy-dy*vx,v=dy*ux-(left-a.x)*uy;
    for(let x=left;x<=right;x++,u+=vy,v-=uy){
     if(u<0||v<0||u+v>nz)continue;
     const z=a.z+(u*uz+v*vz)/nz,k=(359-y)*360+x;
     if(z<=depth[k])continue;
     depth[k]=z;
     const p=k*4;
     pixels[p]=12+172*tone;pixels[p+1]=55+195*tone;pixels[p+2]=83+196*tone;pixels[p+3]=255;
    }
   }
  }
  ctx.putImageData(image,0,0);
 }
}
