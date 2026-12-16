import * as T from 'three';
import {defenseWalls} from '../warfield-layout';
import {defenseBarrierGeometry} from '../warfield';

// A scenic extension for the opening only. Use the same distant cloud bank as
// the flight scenes, then three separate ranges and a working valley floor.
const hash=(x:number)=>{const n=Math.sin(x*57.38+8.7)*8145.37;return n-Math.floor(n)};
function canvas(w:number,h:number){
 const img=document.createElement('canvas');img.width=w;img.height=h;
 return img.getContext('2d')!;
}
function texture(c:CanvasRenderingContext2D){
 const map=new T.CanvasTexture(c.canvas);map.colorSpace=T.SRGBColorSpace;return map;
}
function skyDome(scene:T.Scene,sky:HTMLImageElement,wide:boolean){
 const c=canvas(1536,768);
 c.drawImage(sky,0,0,1536,768);
 const g=c.createLinearGradient(0,70,0,630);
 g.addColorStop(0,'#27527d22');g.addColorStop(.63,'#ffdea529');g.addColorStop(.91,'#fff1cdce');g.addColorStop(1,'#f2d9af');
 c.fillStyle=g;c.fillRect(0,0,1536,768);
 const map=texture(c);map.wrapS=T.MirroredRepeatWrapping;map.repeat.x=6;
 const dome=new T.Mesh(new T.CylinderGeometry(163,163,112,96,1,true),
  new T.MeshBasicMaterial({map,side:T.BackSide,depthWrite:false,fog:false,toneMapped:false}));
 dome.position.set(28,36,6);dome.rotation.y=.2;dome.renderOrder=-10;scene.add(dome);
 const firs=new T.InstancedMesh(new T.ConeGeometry(1,1,5),new T.MeshLambertMaterial(),3400);
 const tree=new T.Object3D();
 firs.count=0;
 for(let band=0;band<3;band++){
  const vertices:number[]=[],colors:number[]=[],idx:number[]=[];
  const radius=wide?154-band*17:138-band*28;
  const rings=9,segments=480;
  for(let j=0;j<=segments;j++){
   const n=j%segments,a=n*Math.PI*2/segments;
   const height=(16-band*4.15)*(1+.29*Math.sin(8*a+band*13)+.19*Math.sin(19*a)+.14*hash(n+band*33));
   for(let k=0;k<rings;k++){
    const u=k/(rings-1),v=hash(7*n+71*k);
    // The old inner skirt started only 48 units from (18,0). Keep
    // its entire footprint beyond the industrial lots and approach.
    const r=radius-(1-u)*(wide?21:34)+3*Math.cos(a*10)+v*3;
    const x=(wide?0:18)+r*Math.sin(a),z=r*Math.cos(a);
    const y=height*(.15*u+.85*u*u)+1.25*v-1.45+(wide?4*u:0);
    vertices.push(x,y,z);
    const light=wide?.26+.37*u+.09*v+.07*Math.cos(3*u+11*a):.29+.24*u+.16*v+.095*Math.cos(3*u+87*a);
    const tint=new T.Color(0x365769).lerp(new T.Color(0xd5dee6),light);
    tint.lerp(new T.Color(0xffe5ca),(.54-.23*band)*u*u);
    colors.push(...tint.toArray());
    if(j&&k){const b=j*rings+k;idx.push(b-rings-1,b-1,b-rings,b-rings,b-1,b)}
    if(band===2&&y>-.25&&k<8){
     for(let i=0;i<2&&firs.count<3400;i++){
      const seed=11*k+n*16+i;
      const h=.6+2.2*hash(seed);
      tree.position.set(x+1.4*hash(seed+24),y+.27*h,z-1.5*hash(seed+9));
      tree.scale.set(.3*h,h,.3*h);tree.updateMatrix();
      firs.setMatrixAt(firs.count,tree.matrix);
      firs.setColorAt(firs.count++,new T.Color(0x354e50).lerp(new T.Color(0x839577),hash(seed+1)));
     }
    }
   }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(idx);
  scene.add(new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide,toneMapped:false})));
 }
 firs.computeBoundingSphere();scene.add(firs);
}
function paving(scene:T.Scene){
 const c=canvas(1024,1024);
 c.fillStyle='#9a9685';c.fillRect(0,0,1024,1024);
 // Broken slab borders and chipped aggregate at the staging apron.
 for(let y=0;y<8;y++)for(let x=0;x<8;x++){
  const i=x+8*y;
  c.fillStyle='rgba(46,44,42,'+(.04+.15*hash(i))+')';c.fillRect(128*x,128*y,127,127);
  c.fillStyle='#2a292680';c.fillRect(x*128,y*128,128,1.5);c.fillRect(x*128,y*128,1.5,128);
  c.fillStyle='#dcd6c449';c.fillRect(x*128,y*128+2,128,1);
 }
 const pixels=c.getImageData(0,0,1024,1024);
 let state=849;
 for(let j=0;j<1024;j++)for(let i=0;i<1024;i++){
  state=(Math.imul(state,1664525)+1013904223)>>>0;
  const k=(i+j*1024)*4,val=((state>>>16)/65535-.5)*43+9*Math.sin(.049*i+.7*Math.cos(.25*j))*Math.sin(.053*j);
  for(let u=0;u<3;u++)pixels.data[k+u]+=val;
 }
 c.putImageData(pixels,0,0);
 for(const x of [294,729]){
  c.fillStyle='#efe1a58c';c.fillRect(x,0,4,1024);
  for(let y=0;y<1024;y+=32)c.fillRect(x+6,y,3,15);
 }
 for(let i=0;i<160;i++){
  const x=hash(22*i)*1024,y=hash(i*67)*1024,r=hash(i+17)*91+5;
  c.save();c.translate(x,y);c.scale(1,.7);
  const g=c.createRadialGradient(0,0,1,0,0,r);
  g.addColorStop(0,'#392d2161');g.addColorStop(1,'#49362700');
  c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore();
 }
 for(let j=0;j<5;j++){
  c.save();c.translate(210+j*138,510);c.rotate(-.24+.145*j);
  for(let i=0;i<184;i++)for(const side of [-1,1]){
   c.fillStyle='rgba(21,24,23,'+hash(j*59+i)*.27+')';c.fillRect(side*23+Math.cos(i*.037)*24,-520+i*6,13,4);
  }c.restore();
 }
 c.globalCompositeOperation='destination-in';
 for(const g of [c.createLinearGradient(0,0,1024,0),c.createLinearGradient(0,0,0,1024)]){
  g.addColorStop(0,'#0000');g.addColorStop(.18,'#000');g.addColorStop(.82,'#000');g.addColorStop(1,'#0000');
  c.fillStyle=g;c.fillRect(0,0,1024,1024);
 }
 const map=texture(c);map.anisotropy=4;
 const apron=new T.Mesh(new T.PlaneGeometry(21,22),new T.MeshStandardMaterial({map,roughness:.91,transparent:true,depthWrite:false}));
 apron.rotation.x=-Math.PI/2;apron.position.set(39,.026,13);apron.receiveShadow=true;apron.renderOrder=-3;scene.add(apron);
}
function industrial(scene:T.Scene){
 // Outside the established roads and approach path, in two instanced batches.
 const dummy=new T.Object3D(),tint=new T.Color();
 const mat=new T.MeshStandardMaterial({roughness:.79});
 const blocks=new T.InstancedMesh(new T.BoxGeometry(),mat,1100);
 const drums=new T.InstancedMesh(new T.CylinderGeometry(.5,.5,1,18),mat,320);
 blocks.count=drums.count=0;
 function part(x:number,y:number,z:number,w:number,h:number,d:number,color:number,tube=false){
  const mesh=tube?drums:blocks;
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();
  mesh.setMatrixAt(mesh.count,dummy.matrix);mesh.setColorAt(mesh.count++,tint.setHex(color));
 }
 for(const [x,z] of [[23,46],[5,56],[71,22],[68,-24],[-24,48],[-38,62]]){
  const dark=0x374653,steel=0x637481,cream=0xc3beaa;
  for(let i=0;i<4;i++){
   const px=x-9+i*4.7,h=2.7+hash(i+x)*4;
   part(px,h*.5,z,4.4,h,6.3,steel);
   part(px,h,z,4.55,.3,6.45,dark);
   part(px,h+.36,z,2.5,.64,2.9,cream);
   for(let j=0;j<5;j++){
    part(px-1.7+j*.85,h-.85,z-3.17,.71,.69,.05,j%3?dark:0xc18b46);
    part(px-1.7+j*.85,h*.5,z-3.22,.09,h,.16,cream);
   }
   part(px,1.45,z+6,4,3.6,4,cream,true);
   for(const y of [.95,2.65,3.27])part(px,y,z+6,4.07,.14,4.07,dark,true);
  }
  for(let k=0;k<2;k++){
   const h=8.7+k*2.9;
   part(x+k*2,h*.5,z-4,.94,h,.94,dark,true);
   for(let i=0;i<5;i++)part(x+k*2,h-.34-i*.75,z-4,1,.74,1,i%2?cream:0xad462b,true);
  }
  part(x,1.4,z-6,22,.25,.52,steel);
  for(let i=-4;i<=4;i++)part(x+i*2.5,.68,z-6,.13,1.54,.16,dark);
 }
 for(const m of [blocks,drums]){m.computeBoundingSphere();m.receiveShadow=true;scene.add(m)}
}
export function valley(ground:T.Scene,sky:HTMLImageElement,wide=false){
 // Leave room for the touchdown and keep the near barrier below the tracking shot.
 const wall=ground.getObjectByName('defense-barriers') as T.Mesh|undefined;
 if(wall){
  wall.geometry.dispose();
  wall.geometry=defenseBarrierGeometry(defenseWalls.map(w=>w.x===35&&w.z===7?{...w,z:5,d:4}:w));
 }
 const shadows=ground.getObjectByName('sortie-battle-panorama');
 shadows?.traverse(o=>{
  if(o instanceof T.InstancedMesh&&o.geometry instanceof T.PlaneGeometry){
   o.material.opacity=.72;o.scale.y=1.26;
   o.geometry=o.geometry.clone().scale(1.31,1.45,1);
  }
 });
 skyDome(ground,sky,wide);paving(ground);industrial(ground);
 const sun=ground.children.find(o=>o instanceof T.DirectionalLight) as T.DirectionalLight;
 const hemi=ground.children.find(o=>o instanceof T.HemisphereLight) as T.HemisphereLight;
 sun.color.setHex(0xffdfa6);sun.intensity=3.8;sun.position.set(56,32,45);
 hemi.intensity=1.58;hemi.color.setHex(0xb8d9ff);
 const bounce=new T.DirectionalLight(0xffeee0,1.35);bounce.position.set(25,13,-18);ground.add(bounce);
 (ground.fog as T.FogExp2).color.setHex(0xbac7cd);
}
