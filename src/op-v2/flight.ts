import * as T from 'three';
import type {FlightRig} from '../vehicle';
import {fireControl,releaseControl} from '../sortie-salvo-cutin';
import {salvoCue} from '../sortie-salvo';

// Close passes only. Inherit the actual moving nacelles and folding wing pivots,
// and let depth testing hide the ink on the far side of the aircraft.
export function detail(plane:T.Group){
 const rig=plane.userData.flightRig as FlightRig;
 const ink=new T.LineBasicMaterial({color:0x07122a,transparent:true,opacity:.44,depthWrite:false});
 for(const part of [...rig.pods,...rig.wings,...rig.fins,rig.nose,rig.canopy]){
  for(const mesh of [...part.children]){
   if(!(mesh instanceof T.Mesh)||mesh.material.transparent||mesh.geometry.attributes.position.count<30)continue;
   const edges=new T.LineSegments(new T.EdgesGeometry(mesh.geometry,32),ink);
   edges.name='A2 contour';
   mesh.add(edges);
  }
 }
 const points:number[]=[],colors:number[]=[];
 const vertex=(radius:number,phi:number,z:number,color:number)=>{
  points.push(Math.cos(phi)*radius,Math.sin(phi)*radius,z);
  colors.push(...new T.Color(color).toArray());
 };
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12,b=a+.246;
  const rim=i%2?0x788698:0xb7c3cc;
  for(const v of [[.459,a,-2.16,rim],[.459,b,-2.16,0x425063],[.367,a,-2.18,0x1c2636],
   [.367,a,-2.18,0x1c2636],[.459,b,-2.16,0x425063],[.367,b,-2.18,0xad642c]]){
   vertex(v[0],v[1],v[2],v[3]);
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 for(const pod of rig.pods)pod.add(new T.Mesh(geo,mat));
}

// Let the two original instrument readings share the edges of the frame.
// Open towards the flight path and clear both windows before the chase.
export function salvo(c:CanvasRenderingContext2D,t:number,consoleArt:HTMLImageElement,ready:HTMLImageElement,pressed:HTMLImageElement){
 const q=salvoCue(t);
 if(!q.active)return;
 function inset(right:boolean,u:number,draw:()=>void){
  if(u<.001)return;
  c.save();c.translate(right?1280-420*u:420*(u-1),right?466:0);
  const edge=new Path2D(right?'M67 0H422V256H0Z':'M0 0H393L356 224H0Z');
  c.save();c.clip(edge);c.fillStyle='#081629';c.fillRect(-1,-1,425,260);
  if(right){c.translate(0,-6);c.scale(1.23,1.23)}
  else {c.translate(-32,-12);c.scale(1.22,1.22)}
  draw();c.restore();
  c.strokeStyle='#0b1425';c.lineWidth=7;c.stroke(edge);
  c.strokeStyle='#dfefff';c.lineWidth=1.5;c.stroke(edge);c.restore();
 }
 inset(false,q.left,()=>fireControl(c,t,consoleArt));
 inset(true,q.right,()=>releaseControl(c,t,ready,pressed));
}
