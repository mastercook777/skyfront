import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Metres, +Z down the flight lane. One batch per finish and moving assembly.
export const paint={void:0x0c1420,iron:0x223044,plate:0x455873,edge:0x8297ab,
 ivory:0xc9d3d8,gold:0xf4a431,oxide:0xb14328,ice:0xc1f4ff,amber:0xff8829};
export function shipyard(root:T.Group){
 const steel=new T.MeshStandardMaterial({metalness:.33,roughness:.48});
 const lit=new T.MeshBasicMaterial({toneMapped:false});
 const flat=new T.BoxGeometry(),cast=new RoundedBoxGeometry(1,1,1,1,.105);
 const pipe=new T.CylinderGeometry(.5,.5,1,10);
 const tools=[flat,cast,pipe,flat];
 const part=new T.Object3D();
 function batch(parent:T.Group){
  const bins=tools.map(()=>[] as {m:T.Matrix4;c:T.Color}[]);
  function put(k:number,x:number,y:number,z:number,w:number,h:number,d:number,color:number,roll=0,pitch=0,yaw=0){
   part.position.set(x,y,z);part.scale.set(w,h,d);part.rotation.set(pitch,yaw,roll);part.updateMatrix();
   bins[k].push({m:part.matrix.clone(),c:new T.Color(color)});
  }
  function finish(){
   bins.forEach((list,k)=>{
    if(!list.length)return;
    const mesh=new T.InstancedMesh(tools[k],k===3?lit:steel,list.length);
    list.forEach(({m,c},i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c);});
    mesh.receiveShadow=k!==3;parent.add(mesh);
   });
  }
  return {box:put.bind(null,0),armour:put.bind(null,1),tube:put.bind(null,2),light:put.bind(null,3),finish};
 }
 const plane=new T.PlaneGeometry();
 const maps:T.Texture[]=[];
 const materials:T.Material[]=[steel,lit];
 function skin(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void,glow=false){
  let map:T.Texture|null=null;
  if(typeof document!=='undefined'){
   const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
   const c=canvas.getContext('2d');
   if(c){
    draw(c);map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;maps.push(map);
   }
  }
  const material=glow?new T.MeshBasicMaterial({map,toneMapped:false}):
   new T.MeshStandardMaterial({map,roughness:.57,metalness:.19});
  materials.push(material);
  return (parent:T.Group,x:number,y:number,z:number,width:number,height:number,yaw=0,pitch=0)=>{
   const panel=new T.Mesh(plane,material);panel.position.set(x,y,z);panel.rotation.set(pitch,yaw,0);
   panel.scale.set(width,height,1);panel.receiveShadow=!glow;parent.add(panel);
   return panel;
  };
 }
 function dispose(){
  root.removeFromParent();root.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose();});
  for(const x of [plane,flat,cast,pipe,...maps,...materials])x.dispose();
 }
 return {batch,skin,dispose};
}
export type Yard=ReturnType<typeof shipyard>;
// The flight deck carries the markings on the metal itself, including seams,
// scuffed edges, fasteners and the darker tracks left by the carriage.
export function flightPaint(c:CanvasRenderingContext2D,run:boolean){
 let seed=316;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const fill=(x:number,y:number,w:number,h:number,col:string)=>{
  c.fillStyle=col;c.fillRect(x,y,w,h);
 };
 const yellow='#ffc049',white='#e5e5d6',ink='#16202e';
 fill(0,0,1024,1024,ink);
 for(let j=0;j<6;j++)for(let i=0;i<8;i++){
  const x=128*i,y=1024*j/6;
  const g=c.createLinearGradient(x,y,x+112,y+159);
  g.addColorStop(0,'#778999');g.addColorStop(.55,rand()>.5?'#536476':'#586879');g.addColorStop(1,'#39485d');
  c.fillStyle=g;c.fillRect(x+1,y+1,126,169);
  fill(x+3,y+2,121,1,'#9aa8ad');
  for(const a of [9,119])for(const b of [10,160]){
   fill(x+a-3,y+b-2,6,5,'#35435a');fill(x+a-2,y+b-2,4,1,'#94a1a8');
  }
  if((j+i)%4===2){
   fill(x+28,y+64,72,40,'#314052');fill(x+30,y+66,68,36,'#63707c');
   for(let k=0;k<7;k++)fill(x+39+k*8,y+72,4,24,ink);
  }
 }
 for(const s of [-1,1]){
  c.save();c.translate(512,0);c.scale(s,1);
  const seam=run?108:196;
  fill(seam-25,0,50,1024,'#0a1c2f66');
  fill(seam-9,0,18,1024,ink);
  fill(seam-8,0,2,1024,'#8592a4');
  fill(414,0,70,1024,ink);fill(406,0,4,1024,yellow);
  for(let j=0;j<32;j++){
   const y=j*32;
   fill(420,y+1,58,30,'#364454');
   for(let k=0;k<6;k++)fill(424,y+4+k*4,51,2,ink);
  }
  if(run){
   fill(299,0,6,1024,yellow);fill(310,0,2,1024,ink);
   for(let i=0;i<8;i++)fill(278,i*128,15,69,yellow);
   for(let i=0;i<12;i++)fill(151,i*86,19,4,white);
  }else{
   fill(269,0,5,1024,yellow);
   for(let j=0;j<6;j++){
    const y=j*171;
    fill(307,y+21,69,130,ink);
    c.save();c.beginPath();c.rect(310,y+23,63,126);c.clip();
    for(let k=0;k<5;k++){
     c.save();c.translate(341,y+26+k*36);c.rotate(-.72);
     fill(-60,0,120,15,yellow);c.restore();
    }
    c.restore();
    fill(220,y+8,32,5,white);fill(220,y+13,5,24,white);
   }
   for(let j=0;j<5;j++){
    c.save();c.translate(55,730+j*44);c.rotate(.45);fill(-64,-6,126,13,white);c.restore();
   }
  }
  c.restore();
 }
 if(!run){
  c.save();c.translate(275,238);c.rotate(-Math.PI/2);
  fill(-60,-19,120,35,ink);c.fillStyle=yellow;c.textAlign='center';c.font='bold 19px Arial';c.fillText('LIFT   01',0,5);c.restore();
 }
 for(let i=0;i<7400;i++)fill(rand()*1024,rand()*1024,.6+rand()*2,rand()*9,rand()>.5?'#10142125':'#cddddd1c');
 const shade=c.createLinearGradient(0,0,1024,0);
 for(const [x,a] of [[0,.74],[.12,.23],[.33,0],[.5,.18],[.67,0],[.88,.23],[1,.74]])shade.addColorStop(x,'rgba(7,13,28,'+a+')');
 c.fillStyle=shade;c.fillRect(0,0,1024,1024);
}

export function baySign(c:CanvasRenderingContext2D){
 c.fillStyle='#1d2a39';c.fillRect(0,0,512,384);
 c.fillStyle='#b44827';c.fillRect(0,10,512,364);
 c.fillStyle='#f9ddae';c.fillRect(0,19,512,5);c.fillRect(0,355,512,5);
 c.font='bold 38px Arial';c.textAlign='center';c.fillText('F L I G H T    D E C K',256,79);
 c.font='900 295px Arial';c.fillStyle='#fff8df';c.fillText('01',256,321);
 c.fillStyle='#6a2d24';c.fillRect(254,10,3,364);
 const glow=c.createLinearGradient(0,0,0,384);
 glow.addColorStop(0,'#ffcf785c');glow.addColorStop(.36,'#efbc8300');glow.addColorStop(1,'#0d132769');
 c.fillStyle=glow;c.fillRect(0,0,512,384);
}
