import * as T from 'three';
import {CHANNELS,LANES,HQ_X} from './map';
import {createHQ,createOutpost,repairMark} from './facilities';
import {bridgeDeckGeometry} from './bridge-art';
import {dressWarfield} from './warfield';
import {ease,clamp} from './sortie-timeline';
// A separate OP-only landscape, not the symmetric gameplay world.
// Existing bridge and local action coordinates are deliberately invariant.
const X=156,Z=132;
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const fract=(x:number)=>x-Math.floor(x);
const rand=(n:number,s=0)=>fract(Math.sin(n*127.1+s*71.9)*43758.5453);
export function sortieRiver(channel:number,z:number){
 const k=channel<0?0:1,span=Math.sin(z*Math.PI/28)**2;
 const far=ease((Math.abs(z)-31)/32);
 const offset=span*(k===0?3.6*Math.sin(z*.048+.7):4.2*Math.cos(z*.051-.8))+far*(k===0?7.2*Math.sin(z*.038+1):9*Math.sin(z*.044-1));
 return {x:channel+offset,half:2.30+span*(.36+.25*Math.sin(z*.10+k))+far*(.75+.35*Math.sin(z*.07+k))};
}
export function sortieRoad(lane:number,x:number){
 const points=[-X,-54,-12,0,12,54,X],i=Math.max(0,Math.min(points.length-2,points.findIndex(a=>a>=x)-1));
 const a=points[i],b=points[i+1],u=clamp((x-a)/(b-a));
 const sign=(i+lane/28)%2===0?1:-1,amp=i===0||i===5?13:i===1||i===4?6.0:1.1;
 return lane+sign*amp*Math.sin(Math.PI*u)**2*(.78+.22*Math.cos(u*Math.PI*2+lane*.04));
}
export function sortieGroundHeight(x:number,z:number){
 const outer=ease(Math.max((Math.abs(x)-65)/44,(Math.abs(z)-45)/42));
 const bank=Math.min(...CHANNELS.map(c=>Math.abs(x-sortieRiver(c,z).x)));
 return outer*ease((bank-4)/10)*(2.4+9*(.5+.5*Math.sin(x*.047+z*.025))*(.5+.5*Math.cos(z*.065-x*.019)));
}
function groundTexture(){
 const n=1152,c=document.createElement('canvas');c.width=c.height=n;const ctx=c.getContext('2d')!;
 const px=(x:number)=>(x+X)*n/(2*X),py=(z:number)=>(Z-z)*n/(2*Z);
 ctx.fillStyle='#78836a';ctx.fillRect(0,0,n,n);
 // Large broken fields, earth tones and hedged, irregular parcels.
 for(let i=0;i<290;i++){
  const x=rand(i,1)*2*X-X,z=rand(i,2)*2*Z-Z,w=4+rand(i,3)*15,d=3+rand(i,4)*12;
  ctx.save();ctx.translate(px(x),py(z));ctx.rotate((rand(i,5)-.5)*1.7);
  const colors=['#68795c','#8e916a','#959273','#7d875f','#a29b79','#63765f','#899179'];
  ctx.fillStyle=colors[Math.floor(rand(i,7)*colors.length)];ctx.globalAlpha=.36+rand(i,8)*.3;
  ctx.beginPath();ctx.moveTo(-w,-d*.62);ctx.lineTo(w*.72,-d);ctx.lineTo(w,d*.64);ctx.lineTo(-w*.78,d);ctx.closePath();ctx.fill();
  if(i%5===0){ctx.strokeStyle='#5c7055';ctx.lineWidth=1.4;ctx.stroke();}
  ctx.restore();
 }
 ctx.globalAlpha=1;
 // Broad soft patches of forest shadow, no repeating map tile.
 for(let i=0;i<90;i++){const x=rand(i,12)*n,z=rand(i,13)*n,r=12+rand(i,14)*55;const g=ctx.createRadialGradient(x,z,0,x,z,r);g.addColorStop(0,i%2?'#485e4348':'#b7a77a40');g.addColorStop(1,'#00000000');ctx.fillStyle=g;ctx.fillRect(x-r,z-r,r*2,r*2);}
 function stroke(points:readonly [number,number][],width:number,color:string){
  ctx.beginPath();points.forEach(([x,z],i)=>i?ctx.lineTo(px(x),py(z)):ctx.moveTo(px(x),py(z)));ctx.lineWidth=width*n/(2*X);ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=color;ctx.stroke();
 }
 for(const lane of LANES){
  const route:[number,number][]=Array.from({length:313},(_,i)=>[i-X,sortieRoad(lane,i-X)]);
  stroke(route,5.0,'#9c987e');stroke(route,3.7,'#68716c');
 }
 for(const side of [-1,1]){
  const track:[number,number][]=Array.from({length:201},(_,i)=>{const z=i-100;return [side*(39+5*Math.sin(z*.065+side)+2*Math.cos(z*.11)),z];});
  stroke(track,2.8,'#a69b7c');stroke(track,1.7,'#887f67');
  // Preserve a local flat staging apron at HQ.
  ctx.fillStyle='#777c72';ctx.fillRect(px(side*HQ_X-6),py(5),12*n/(2*X),10*n/(2*Z));
 }
 const image=ctx.getImageData(0,0,n,n);for(let i=0;i<image.data.length;i+=4){const q=rand(i/4,17)*8-4;for(let k=0;k<3;k++)image.data[i+k]=Math.max(0,Math.min(255,image.data[i+k]+q));}ctx.putImageData(image,0,0);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
function surface(rows:number[][][],material:T.Material,uvWorld=true){
 const p:number[]=[],uv:number[]=[],idx:number[]=[],cols=rows[0].length;
 for(const row of rows)for(const [x,y,z] of row){p.push(x,y,z);uv.push(uvWorld?(x+X)/(2*X):x/5,uvWorld?(z+Z)/(2*Z):z/10);}
 for(let j=0;j<rows.length-1;j++)for(let i=0;i<cols-1;i++){const a=j*cols+i,b=a+cols;idx.push(a,b,b+1,a,b+1,a+1);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();const m=new T.Mesh(geo,material);m.receiveShadow=true;return m;
}
export function createSortieLandscape(scene:T.Scene){
 const root=new T.Group();root.name='op-cinematic-landscape';scene.add(root);
 const mat=(color:number)=>new T.MeshStandardMaterial({color,roughness:.91});
 const ground=mat(0xffffff);ground.map=groundTexture();
 const rows:number[][][]=[],waterRows=[[] as number[][][],[] as number[][][]];
 // Each river's bank, bed and surface share exact coordinates for every row.
 for(let z=-Z;z<=Z;z+=1.5){
  const a=sortieRiver(CHANNELS[0],z),b=sortieRiver(CHANNELS[1],z);
  const row:number[][]=[];
  const dry=(l:number,r:number,n:number,skip=false)=>{for(let i=skip?1:0;i<=n;i++){const x=mix(l,r,i/n);row.push([x,sortieGroundHeight(x,z),z]);}};
  const cut=(q:{x:number;half:number},i:number)=>{
   row.push([q.x-q.half,-.44,z],[q.x+q.half,-.44,z],[q.x+q.half+.72,sortieGroundHeight(q.x+q.half+.72,z),z]);
   waterRows[i].push([[q.x-q.half-.40,-.19,z],[q.x+q.half+.40,-.19,z]]);
  };
  dry(-X,a.x-a.half-.72,47);cut(a,0);dry(a.x+a.half+.72,b.x-b.half-.72,10,true);cut(b,1);dry(b.x+b.half+.72,X,47,true);
  rows.push(row);
 }
 root.add(surface(rows,ground));
 const water=mat(0x3b686c);water.roughness=.52;
 for(const r of waterRows)root.add(surface(r,water,false));
 const bridgeMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.83}),rail=mat(0x7b8884);
 const colors=[0x888e84,0x59615e,0x394541,0xb9b193].map(c=>new T.Color(c));
 const deck=bridgeDeckGeometry(colors);
 for(const z of LANES)for(const x of CHANNELS){
  const m=new T.Mesh(deck,bridgeMat);m.position.set(x,0,z);root.add(m);
  for(const s of [-1,1]){const r=new T.Mesh(new T.BoxGeometry(7.5,.16,.18),rail);r.position.set(x,.87,z+s*2.2);root.add(r);
   for(const dx of [-3,0,3]){const post=new T.Mesh(new T.BoxGeometry(.19,.52,.22),rail);post.position.set(x+dx,.7,z+s*2.2);root.add(post);}
  }
 }
 root.add(createHQ(false),createHQ(true),repairMark(false),repairMark(true));for(let i=0;i<3;i++)root.add(createOutpost(i));
 // Keep established military props (including the raid area), but do not
 // instantiate the gameplay terrain atlas, rectangular relief or vegetation.
 dressWarfield(scene);
 const treeSites:{x:number;z:number;h:number}[]=[];
 for(let i=0;i<2100;i++){
  const x=rand(i,23)*2*X-X,z=rand(i,24)*2*Z-Z;
  const outside=Math.abs(x)>65||Math.abs(z)>45;
  const woodland=Math.sin(x*.10+Math.sin(z*.07)*1.6)+Math.cos(z*.12-x*.03);
  if(woodland<(outside?-.05:1.35))continue;
  if(!outside&&(Math.abs(x)<23||Math.abs(z)<18||Math.abs(x)>49))continue;
  if(CHANNELS.some(q=>{const r=sortieRiver(q,z);return Math.abs(x-r.x)<r.half+2.3;})||LANES.some(l=>Math.abs(z-sortieRoad(l,x))<4.5))continue;
  if(Math.abs(Math.abs(x)-(39+5*Math.sin(z*.065+Math.sign(x))+2*Math.cos(z*.11)))<3.4)continue;
  treeSites.push({x,z,h:1.6+rand(i,25)*2.5});
 }
 const crown=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),mat(0xffffff),treeSites.length);
 const trunks=new T.InstancedMesh(new T.CylinderGeometry(.09,.15,1,6),mat(0x635844),treeSites.length);
 const obj=new T.Object3D(),palette=[0x4b6546,0x59744e,0x647953,0x7b8659,0x3f6048];
 treeSites.forEach(({x,z,h},i)=>{const y=sortieGroundHeight(x,z);obj.position.set(x,y+h*.63,z);obj.scale.set(h*.53,h*.65,h*.45);obj.rotation.set(0,rand(i,26)*6.28,0);obj.updateMatrix();crown.setMatrixAt(i,obj.matrix);crown.setColorAt(i,new T.Color(palette[i%palette.length]));obj.position.set(x,y+h*.26,z);obj.scale.set(1,h*.52,1);obj.updateMatrix();trunks.setMatrixAt(i,obj.matrix);});
 crown.instanceMatrix.needsUpdate=true;trunks.instanceMatrix.needsUpdate=true;crown.computeBoundingSphere();trunks.computeBoundingSphere();root.add(crown,trunks);
 return root;
}
