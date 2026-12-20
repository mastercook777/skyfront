import * as T from 'three';
import {peripheralRelief,waterTexture,advanceRiverFlow,woodland} from './world';
import type {TreeStamp} from './terrain-art';
import {channel,buildings,corridor} from './lifeline-map';

function batch(parent:T.Object3D){
 const stamps:{matrix:T.Matrix4;color:number}[]=[],stamp=new T.Object3D();
 function box(x:number,y:number,z:number,w:number,h:number,d:number,color:number,roll=0,yaw=0){
  stamp.position.set(x,y,z);stamp.scale.set(w,h,d);stamp.rotation.set(0,yaw,roll);stamp.updateMatrix();
  stamps.push({matrix:stamp.matrix.clone(),color});
 }
 function finish(){
  const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.74}),stamps.length);
  stamps.forEach(({matrix,color},i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,new T.Color(color));});
  m.castShadow=m.receiveShadow=true;parent.add(m);
 }
 return {box,finish};
}
const oxide=0xc35b33,ivory=0xe8dec3,steel=0x435360,ink=0x25333a,glass=0x225069,amber=0xffb345;
function carrier(scene:T.Scene,i:number){
 const body=new T.Group(),{box,finish}=batch(body);
 box(0,.41,0,3.32,.36,1.18,ink);
 box(1.18,.85,0,.95,.8,1.29,ivory);box(1.23,1.08,0,1,.33,1.33,glass);
 box(1.2,1.31,0,1,.13,1.36,ivory);box(.9,1.45,0,.19,.14,.39,amber);
 box(-.56,1.02,0,2.2,.98,1.35,i%2?0xad6147:0x487889);
 for(const s of [-1,1]){
  for(const x of [-1.24,-.61,1.16]){
   box(x,.32,.58*s,.56,.64,.31,ink);box(x,.32,.75*s,.27,.28,.055,steel);
  }
  box(1.69,.66,s*.42,.08,.15,.29,0xfffbd5);
  for(const x of [-1.47,.33])box(x,1.02,0,.095,1.02,1.42,ivory);
 }
 finish();body.position.set(-26-i*4.6,0,4.6);scene.add(body);return body;
}
export function buildCorridor(scene:T.Scene){
 peripheralRelief(scene,true);
 const {box,finish}=batch(scene);
 let seed=72011;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 // An orthographic ground atlas with a continuous road, yards and approach chevrons.
 const atlas=document.createElement('canvas');atlas.width=2112;atlas.height=1440;
 const ctx=atlas.getContext('2d')!;ctx.scale(16,16);ctx.translate(66,45);
 ctx.fillStyle='#89916b';ctx.fillRect(-66,-45,132,90);
 for(let i=0;i<19000;i++){
  const r=.1+random()**4*4;
  ctx.fillStyle=random()<.5?'#50613e16':'#d9c48d1e';ctx.beginPath();ctx.ellipse(random()*132-66,random()*90-45,r,r*.52,random()*.8,0,7);ctx.fill();
 }
 function path(points:number[][],w:number,color:string,dash:number[]=[]){
  ctx.strokeStyle=color;ctx.lineWidth=w;ctx.setLineDash(dash);ctx.beginPath();for(const [x,z] of points)ctx.lineTo(x,z);ctx.stroke();
 }
 for(const row of [[-43,0,39,14],[-35,-8,30,11],[-34,11,24,14],[4,0,20,22],[39,-10,21,15],[30,24,20,12],[4,-24,16,10],[-44,-27,15,9]]){
  const [x,z,w,d]=row;ctx.fillStyle='#9d9c88';ctx.fillRect(x-w/2,z-d/2,w,d);
  for(let a=0;a<w;a+=3)path([[x-w/2+a,z-d/2],[x-w/2+a,z+d/2]],.055,'#686e6a');
 }
 for(const road of [[[-66,0],[66,0]],[[4,-45],[4,-19],[19,-4],[19,3],[28,14],[28,45]],[[-48,-45],[-48,-18],[-41,-5],[-41,21],[-55,45]],[[23,0],[43,17],[66,17]]]){
  const w=road[0][0]===-66?6:3.7;
  path(road,w+.9,'#baae91');path(road,w,'#5e6664');path(road,w-.42,'#c9c6a9');path(road,w-.68,'#646b68');path(road,.14,'#e0c27a',[1.8,1]);
 }
 for(let i=0;i<98000;i++){ctx.fillStyle=i%2?'#fbeabd25':'#11283026';ctx.fillRect(random()*132-66,random()*90-45,.08+random()*.27,.08);}
 for(const x of [-53,-51,-49,-28,-26,7,9])path([[x,-2],[x+.94,-1.32],[x,-.65]],.26,'#f6df9d');
 const tex=new T.CanvasTexture(atlas);tex.colorSpace=T.SRGBColorSpace;tex.flipY=false;tex.anisotropy=4;
 const flow=waterTexture(),foam=waterTexture(true);
 function strip(start:number,end:number,material:T.Material,water=false){
  const verts:number[]=[],uv:number[]=[],indices:number[]=[];
  for(let i=0;i<=180;i++){
   const z=i*.5-45,c=channel(z);
   for(const d of [start,end]){
    const x=Math.abs(d)===66?d:c+d;
    verts.push(x,water?-.46:Math.abs(d)<4.1?-.63:0,z);
    uv.push(water?Number(d===end):x/132+.5,water?z/8:z/90+.5);
   }
   const j=i*2;if(i)indices.push(j-2,j,j-1,j-1,j,j+1);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
  const mesh=new T.Mesh(g,material);mesh.receiveShadow=true;scene.add(mesh);return mesh;
 }
 const field=new T.MeshStandardMaterial({map:tex,roughness:.97}),shore=new T.MeshStandardMaterial({color:0xad9875});
 strip(-66,-4.6,field);strip(4.6,66,field);strip(-4.6,-3.6,shore);strip(3.6,4.6,shore);
 strip(-4.4,4.4,new T.MeshStandardMaterial({map:flow,color:0x77bdca,roughness:.42}),true);
 strip(-4.2,4.2,new T.MeshBasicMaterial({map:foam,transparent:true,opacity:.34,depthWrite:false}),true).position.y=.035;
 // Twin vermilion pylons on the far side leave the entire deck visible.
 box(-15,-.19,0,10.6,.4,6.4,steel);
 for(const z of [-3.15,3.15]){
  box(-15,.13,z,10.6,.25,.22,ivory);
  for(let i=0;i<10;i++)box(-19.6+i,.28,z,.42,.085,.24,oxide);
 }
 for(const x of [-19,-11]){
  box(x,.25,-3.25,1.14,2.35,1.18,steel);box(x,3.65,-3.25,.72,5.4,.72,oxide);
  box(x,5.72,-3.25,.78,.39,.78,ivory);box(x,6.51,-3.25,.42,.34,.42,amber);
  for(const s of [-1,1])for(const k of [2,4])box(x+s*k/2,2.78,-3.22,Math.hypot(k,5),.12,.13,ivory,-s*Math.atan2(5,k));
 }
 // Maintenance ladders, cable stays, curbs, loading lanes and illuminated marshalling apron.
 for(const x of [-19,-11]){
  for(let i=0;i<11;i++)box(x,.72+i*.43,-2.86,.43,.07,.12,steel);
  for(const dz of [-1,1])box(x+dz*.29,3.08,-2.86,.07,5.1,.12,ivory);
  for(const dx of [-1,1])box(x+dx*1.28,1.76,-3.12,.09,3.4,.11,steel);
 }
 for(const x of [-42,-38,-34,-30,-26]){
  box(x,.027,5.6,3.25,.046,.13,ivory);
  box(x,.027,3.3,3.25,.046,.13,amber);
 }
 for(const x of [-36.9,-31.1]){
  box(x,.08,0,.19,.06,5,0x8bdade);
  for(const s of [-1,1])box(x,.09,s*2.45,.9,.06,.18,0xadfaff);
 }
 for(const x of [-44,-34,-4,4,14,20,28,48]){
  for(const s of [-1,1]){
   box(x+s*.28,.12,-3.5,.52,.24,.25,steel);
   box(x+s*.28,.26,-3.5,.43,.06,.23,amber);
  }
 }
 for(const x of [-2.9,2.9]){
  box(x,4.85,-6.6,.25,1.69,.25,steel);box(x,5.81,-6.6,.28,.25,.28,amber);
 }
 const trees:TreeStamp[]=[];
 for(let i=0;i<2600;i++){
  const z=random()*87-43.5,x=random()*130-65;
  if(Math.abs(x-channel(z))<5.2&&Math.abs(z)>5){trees.push({x:channel(z)+Math.sign(x-channel(z))*4.48,z,h:.52+random()*.49,kind:'reed',yaw:random()*6,shade:random()});continue;}
  if(!corridor.clear(x,z)||Math.abs(z)<8||Math.abs(x-channel(z))<6||Math.abs(x-4)<6||Math.abs(x+46)<6||Math.abs(x-28)<7||Math.sin(x*.23+z*.21)+Math.cos(z*.42)<.24)continue;
  trees.push({x,z,h:(.4+random())*(Math.abs(z)>37?3.1:.79),kind:Math.abs(z)<37?'scrub':random()>.54?'broadleaf':'conifer',yaw:random()*6,shade:random()});
 }
 woodland(scene,trees,undefined,false,true);
 buildings.forEach(([x,z,w,d,h],i)=>{
  const freight=i>=12,color=freight?[oxide,0x43707a,0x8c5436,0xb49a62][i%4]:i?0xb3ad92:0x628394;
  box(x,h/2,z,w,h,d,color);
  if(freight){
   for(let a=-w/2+.13;a<w/2;a+=.36)box(x+a,h*.5,z,.09,h*.92,d+.055,0x555947);
   for(const dy of [0,h])box(x,dy+.04,z,w,.09,d+.11,steel);return;
  }
  box(x,h,z,w+.36,.31,d+.34,steel);box(x,h+.18,z,w-.3,.12,d-.23,0x95a29c);
  box(x,h*.69,z,w+.07,h*.21,d+.08,glass);box(x,h*.51,z,w+.16,.16,d+.12,i?ivory:amber);
  for(let a=-w/2+.22;a<w/2;a+=1.55){
   box(x+a,h*.48,z,.17,h*.96,d+.14,ivory);
   box(x+a,h+.27,z,.075,.08,d,ivory);
  }
  box(x-w*.22,h+.4,z,1.4,.49,1.13,steel);
  for(let a=0;a<4;a++)box(x-w*.22-.5+a*.31,h+.67,z,.13,.05,.98,ink);
  for(const s of [-1,1])box(x+.5,h*.26,z+s*d/2,1.76,h*.52,.13,ink);
 });
 for(let i=0;i<5;i++)box(-18+i*1.5,.04,0,.86,.035,.15,amber);
 finish();
 const convoy =Array.from({length:4},(_,i)=>carrier(scene,i));
 return (dt:number,travel=0)=>{
  advanceRiverFlow(flow,foam,dt);
  convoy.forEach((truck,i)=>{
   const x=-26-i*4.6+travel;
   truck.position.set(x,0,4.6-3.04*T.MathUtils.smoothstep(x,-26,-20));
   truck.rotation.y=x>-26&&x<-20?.51*Math.sin((x+26)*Math.PI/6):0;
  });
 };
}
