import * as T from 'three';

// One floor decal in bay coordinates. The painted service lane recedes towards
// screen right. Keep the shadows in each object's own frame within the decal.
function paintLift(ctx:CanvasRenderingContext2D){
 ctx.save();
 ctx.rotate(.33);
 const line=(points:number[][],width:number,color:string)=>{
  ctx.beginPath();
  for(const [x,z] of points)ctx.lineTo(x,z);
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
 };
 const steel='#1c2233',edge='#93939e',paint='#d0c9b8',ochre='#d49548';
 const lift=new Path2D();
 for(const [x,z] of [[-2.9,-1.56],[-2.32,-2.14],[2.32,-2.14],[2.9,-1.56],[2.9,1.56],[2.32,2.14],[-2.32,2.14],[-2.9,1.56]])lift.lineTo(x,z);
 lift.closePath();
 ctx.strokeStyle=edge;ctx.lineWidth=.105;ctx.stroke(lift);
 ctx.strokeStyle=steel;ctx.lineWidth=.073;ctx.stroke(lift);
 ctx.clip(lift);
 const deck=ctx.createLinearGradient(-2,-2,1.5,2);
 deck.addColorStop(0,'rgba(43,50,69,.56)');deck.addColorStop(.53,'rgba(96,107,126,.74)');deck.addColorStop(1,'rgba(48,58,77,.68)');
 ctx.fillStyle=deck;ctx.fill(lift);
 for(const s of [-1,1]){
  ctx.save();ctx.scale(s,1);
  for(const x of [.02,1.8,2.57]){
   line([[x,-2.15],[x,2.15]],.026,'#292e43');
   line([[x+.026,-2.15],[x+.026,2.15]],.016,'#9e9dab');
  }
  // Recessed side rails, tie-downs and paired inset work lights.
  ctx.fillStyle=steel;ctx.fillRect(2.62,-1.27,.18,2.54);
  for(let i=-9;i<=9;i++){
   ctx.fillStyle='#53586a';ctx.fillRect(2.64,i*.13-.031,.14,.062);
  }
  for(const end of [-1,1]){
   ctx.save();ctx.scale(1,end);
   line([[1.54,1.95],[2.22,1.95],[2.71,1.46]],.086,ochre);
   line([[.34,1.89],[1.23,1.89]],.04,paint);
   line([[2.02,.88],[2.02,1.32],[1.63,1.32]],.061,paint);
   line([[1.42,1.79],[1.42,2.14]],.028,steel);
   ctx.fillStyle=steel;ctx.fillRect(2.28,.33,.2,.72);
   ctx.fillStyle='#c5e2ea';ctx.fillRect(2.335,.4,.09,.57);
   for(const x of [.21,1.62,2.37]){
    ctx.fillStyle=steel;ctx.beginPath();ctx.arc(x,1.56,.067,0,2*Math.PI);ctx.fill();
    ctx.fillStyle=edge;ctx.fillRect(x-.042,1.55,.084,.022);
   }
   ctx.restore();
  }
  ctx.restore();
 }
 ctx.fillStyle=paint;ctx.save();ctx.scale(1/64,1/64);
 ctx.font='900 36px Arial';ctx.textAlign='center';ctx.fillText('01',0,111);
 ctx.restore();
 ctx.restore();
}
function pool(ctx:CanvasRenderingContext2D,x:number,z:number,rx:number,rz:number,yaw:number,opacity:number){
 ctx.save();ctx.translate(x,z);ctx.rotate(-yaw);ctx.scale(rx,rz);
 const g=ctx.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,'#0e1224');g.addColorStop(.43,'rgba(14,18,36,.69)');g.addColorStop(1,'rgba(14,18,36,0)');
 ctx.globalAlpha=opacity;ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
}
export function installServiceDeck(scene:T.Scene,feet:readonly T.Object3D[],escorts:readonly T.Object3D[]){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
 const ctx=canvas.getContext('2d');if(!ctx)return;
 ctx.setTransform(64,0,0,64,9*64,11*64);
 paintLift(ctx);
 pool(ctx,0,0,3,2.1,-.33,.34);
 for(const foot of feet){
  const p=new T.Box3().setFromObject(foot).getCenter(new T.Vector3());
  const yaw=new T.Euler().setFromQuaternion(foot.getWorldQuaternion(new T.Quaternion()),'YXZ').y;
  pool(ctx,p.x,p.z,.91,1.27,yaw,.53);
  pool(ctx,p.x,p.z,.61,.94,yaw,.97);
 }
 for(const plane of escorts){
  const slot=plane.parent!;
  pool(ctx,slot.position.x,slot.position.z,2.16,2.75,slot.rotation.y,.45);
  for(const wheel of slot.children){
   if(wheel.name!=='parking-wheel')continue;
   const p=wheel.getWorldPosition(new T.Vector3());
   pool(ctx,p.x,p.z,.23,.31,slot.rotation.y,.88);
  }
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
 const surface=new T.Mesh(new T.PlaneGeometry(16,16),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
 surface.name='service-lift-01';surface.rotation.x=-Math.PI/2;surface.position.set(-1,.002,-3);
 // Draw below the existing transparent directional-shadow receiver.
 surface.renderOrder=-2;scene.add(surface);
 return ()=>{surface.removeFromParent();surface.geometry.dispose();surface.material.dispose();map.dispose();};
}
