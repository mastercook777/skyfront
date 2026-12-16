import {HullScan,scanHull} from './hangar-scan';
import * as T from 'three';
import {poseAircraft,type FlightRig} from './vehicle';
import {createVanguardAircraft} from './vanguard-production';

// The diagnostic display is derived from actual Vanguard meshes, not an alternate chassis.
// Capture the larger complete mesh surfaces once, omitting decals and tiny hardware.
// A bounded CPU orthographic painter avoids a second WebGL context or GPU readback.
type V=[number,number,number];
type Face={a:V;b:V;c:V;area:number};
type Surface={faces:Face[];weight:number};
function capture(root:T.Object3D,budget=1800){
 root.updateMatrixWorld(true);
 const surfaces:Surface[]=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3();
 const read=(p:T.Vector3,attr:T.BufferAttribute|T.InterleavedBufferAttribute,i:number,m:T.Matrix4)=>p.set(attr.getX(i),attr.getY(i),attr.getZ(i)).applyMatrix4(m);
 root.traverseVisible(o=>{
  if(!(o instanceof T.Mesh)||!o.geometry?.isBufferGeometry)return;
  const g=o.geometry as T.BufferGeometry,pos=g.getAttribute('position');if(!pos)return;
  const idx=g.getIndex(),count=idx?idx.count:pos.count;
  g.computeBoundingBox();const bounds=g.boundingBox!.clone().applyMatrix4(o.matrixWorld),size=bounds.getSize(new T.Vector3());
  const weight=Math.max(size.x*size.y,size.x*size.z,size.y*size.z);
  if(weight<.018||count>9000)return;
  const faces:Face[]=[];
  for(let i=0;i+2<count;i+=3){
   read(a,pos,idx?idx.getX(i):i,o.matrixWorld);read(b,pos,idx?idx.getX(i+1):i+1,o.matrixWorld);read(c,pos,idx?idx.getX(i+2):i+2,o.matrixWorld);
   const area=u.subVectors(b,a).cross(v.subVectors(c,a)).length()*.5;
   if(area<.00006)continue;
   faces.push({a:[a.x,a.y,a.z],b:[b.x,b.y,b.z],c:[c.x,c.y,c.z],area});
  }
  if(faces.length)surfaces.push({faces,weight});
 });
 surfaces.sort((a,b)=>b.weight-a.weight);
 const faces:Face[]=[];
 for(const surface of surfaces)if(faces.length+surface.faces.length<=budget)faces.push(...surface.faces);
 const bounds=new T.Box3();for(const face of faces)for(const p of [face.a,face.b,face.c])bounds.expandByPoint(a.set(...p));
 if(!faces.length||bounds.isEmpty())throw Error('Empty diagnostic model');
 const center=bounds.getCenter(a),radius=Math.max(...faces.map(f=>Math.max(...[f.a,f.b,f.c].map(p=>Math.hypot(p[0]-center.x,p[1]-center.y,p[2]-center.z)))));
 for(const f of faces)for(const p of [f.a,f.b,f.c]){p[0]=(p[0]-center.x)/radius;p[1]=(p[1]-center.y)/radius;p[2]=(p[2]-center.z)/radius;}
 return faces;
}
export class HubTurntables{
 private readonly fighter:Face[];
 private readonly mech:Face[];
 private readonly largeFighter:Face[];
 private readonly largeMech:Face[];
 private readonly scans?:ReturnType<typeof scanHull>[];
 private scanner?:HullScan;
 constructor(root:T.Object3D,briefing=false){
  const aircraft=createVanguardAircraft();poseAircraft(aircraft,0,0,0);
  const rig=aircraft.userData.flightRig as FlightRig;rig.plumes.forEach(p=>p.visible=false);
  this.fighter=capture(aircraft);this.mech=capture(root);
  if(briefing){
   this.scans=[scanHull(aircraft),scanHull(root)];
   this.largeFighter=this.fighter;this.largeMech=this.mech;
  }else{
   this.largeFighter=capture(aircraft,6500);this.largeMech=capture(root,6500);
  }
 }
 get counts(){return [this.fighter.length,this.mech.length];}
 get projectionCounts(){return this.scans?.map(h=>h.data.length/10)??[this.largeFighter.length,this.largeMech.length];}
 draw(ctx:CanvasRenderingContext2D,index:number,angle:number,cx:number,cy:number,r:number,large=false,pitchOffset=0){
  const faces=large?(index===0?this.largeFighter:this.largeMech):(index===0?this.fighter:this.mech);
  const yaw=angle+(index===0?.55:-.60),co=Math.cos(yaw),si=Math.sin(yaw);
  const pitch=(index===0?.62:large?.36:.20)+pitchOffset,cp=Math.cos(pitch),sp=Math.sin(pitch);
  if(large&&this.scans){
   (this.scanner??=new HullScan()).draw(ctx,this.scans[index],yaw,pitch);
   return;
  }
  const project=(p:V):V=>{const x=p[0]*co+p[2]*si,z=-p[0]*si+p[2]*co;return [x,p[1]*cp-z*sp,p[1]*sp+z*cp];};
  const visible:{a:V;b:V;c:V;depth:number;shade:number}[]=[];
  for(const f of faces){
   const a=project(f.a),b=project(f.b),c=project(f.c);
   const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
   const nz=ux*vy-uy*vx;if(nz<=.000012)continue;
   const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,len=Math.hypot(nx,ny,nz);
   const shade=Math.max(0,Math.min(1,(nx*-.27+ny*.47+nz*.84)/len));
   visible.push({a,b,c,depth:(a[2]+b[2]+c[2])/3,shade});
  }
  visible.sort((a,b)=>a.depth-b.depth);
  for(const f of visible){
   const q=f.shade;
   ctx.fillStyle=large?'rgb('+Math.round(12+155*q)+','+Math.round(55+165*q)+','+Math.round(78+176*q)+')':'rgb('+Math.round(30+86*q)+','+Math.round(75+113*q)+','+Math.round(91+124*q)+')';
   ctx.beginPath();ctx.moveTo(cx+f.a[0]*r,cy-f.a[1]*r);ctx.lineTo(cx+f.b[0]*r,cy-f.b[1]*r);ctx.lineTo(cx+f.c[0]*r,cy-f.c[1]*r);ctx.closePath();ctx.fill();
   // A matching subpixel stroke closes raster cracks without adding noisy wireframe.
   ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=large?.46:.30;ctx.stroke();
  }
 }
}
