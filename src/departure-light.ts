import * as T from 'three';
import {cleared,ease,rise} from './departure-time';
import {trackStart} from './departure-gallery';
import {apronZ} from './hangar-transfer';

// Additive quads live on the fixtures and deck. Depth testing keeps the light
// behind the airframe, including during the cut to the chase camera.
export function deckLight(stage:T.Group,ceiling:T.Group,runway:T.Group){
 const quad=new T.PlaneGeometry();
 const part=new T.Object3D();
 const materials:T.ShaderMaterial[]=[];
 function glow(host:T.Group,count:number,order=3,mist=false){
  const material=new T.ShaderMaterial({
   defines:mist?{MIST:1}:{},
   transparent:true,blending:T.AdditiveBlending,depthWrite:false,
   uniforms:{strength:{value:1}},
   vertexShader:`
    varying vec2 p;varying vec3 tint;
    void main(){
     p=uv*2.-1.;tint=instanceColor;
     gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
    varying vec2 p;varying vec3 tint;
    uniform float strength;
    #ifdef MIST
    float noise(vec2 q){
     vec2 f=fract(q); f=f*f*(3.-2.*f);
     vec2 i=floor(q);
     vec4 n=dot(i,vec2(71.,139.))+vec4(0.,71.,139.,210.);
     vec4 v=fract(sin(n)*1731.);
     return mix(mix(v.x,v.y,f.x),mix(v.z,v.w,f.x),f.y);
    }
    #endif
    void main(){
     float k=max(0.,1.-dot(p,p));
     #ifdef MIST
     k*=.55+.45*noise(p*4.)+.22*noise(p*12.);
     #endif
     gl_FragColor=vec4(tint,strength*k*k*k);
    }`
  });
  materials.push(material);
  const mesh=new T.InstancedMesh(quad,material,count);mesh.renderOrder=order;
  mesh.frustumCulled=false;host.add(mesh);
  function set(i:number,x:number,y:number,z:number,w:number,h:number,color:number,yaw=0,pitch=0){
   part.position.set(x,y,z);part.rotation.set(pitch,yaw,0);part.scale.set(w,h,1);
   part.updateMatrix();mesh.setMatrixAt(i,part.matrix);mesh.setColorAt(i,new T.Color(color));
  }
  return {set,mesh,power:material.uniforms.strength};
 }
 const half=Math.PI/2;
 const house=glow(ceiling,10);
 let k=0;
 for(const s of [-1,1]){
  house.set(k++,s*4.16,11.6,-3.66,1.86,5.26,0x9e5116);
  house.set(k++,s*4.42,9.85,-4.13,10.4,3.37,0x195978);
  house.set(k++,s*6.9,9.69,-3.28,3.13,6.31,0x3989a2);
  house.set(k++,s*7.34,rise+4.1,8.75,5.4,3.6,0xb75f17,-s*half);
  house.set(k++,s*2.91,13.01,5.25,4.2,3.6,0x5389a5,0,half);
 }
 const lines=glow(runway,12*2*5);
 const hold=new T.Color(0xe8311d),go=new T.Color(0x20df76);
 const beacons:number[]=[];
 let green=false;
 lines.mesh.name='bore-reflections';
 k=0;
 for(let i=0;i<12;i++){
  const z=trackStart+(i+.5)*(77.7-trackStart)/12;
  for(const s of [-1,1]){
   lines.set(k++,s*5.67,.123,z-1.6,2.34,11,0x248067,0,-half);
   lines.set(k++,s*5.67,.13,z,1.48,3.5,0x43b789,0,-half);
   lines.set(k++,s*2.25,.041,z-1.9,1.25,10,0x295878,0,-half);
   beacons.push(k);
   lines.set(k++,s*6.43,3.25,z,3.3,3.64,0xe8311d,-s*half);
   lines.set(k++,s*5.42,5.55,z-.65,4.43,3.5,0x4c9685,Math.PI);
  }
 }
 const sky=glow(runway,3,4);
 sky.set(0,0,3.1,76.43,57,28,0xa3ccff,Math.PI);
 sky.set(1,0,3.1,76.31,25,13,0xfffcdd,Math.PI);
 sky.set(2,0,.17,68.5,16.5,32,0x9fd2f7,0,-half);
 const steam=glow(stage,18,5,true);
 const clearance=glow(ceiling,6);
 const reflected=glow(stage,4);
 const wash=glow(stage,4);
 for(const [i,s] of [-1,1].entries()){
  clearance.set(i,s*3.58,7.49,-4.1,1.87,5.6,0xe8311d);
  clearance.set(2+i,s*1.08,10.91,-4.08,5.72,1.28,0xe8311d);
  clearance.set(4+i,s*3.58,rise+.084,1,2.26,12.8,0xe8311d,0,-half);
  reflected.set(i,s*3.48,rise+.115,apronZ+.88,1.89,12.2,0x20db92,0,-half);
  reflected.set(i+2,s*3.49,rise+.122,apronZ-.63,.57,7.24,0x45ffa2,0,-half);
  wash.set(i,s*1.17,rise+.115,0,2.32,10.5,0xff7623,0,-half);
  wash.set(i+2,s*1.17,rise+.126,.26,.74,7.88,0xffcb75,0,-half);
 }
 steam.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 for(let i=0;i<18;i++)steam.set(i,0,0,0,0,0,0xabbfc8);
 const phase=new T.Vector3();
 function signal(on:boolean){
  if(green===on)return;
  green=on;
  for(let i=0;i<6;i++)clearance.mesh.setColorAt(i,on?go:hold);
  clearance.mesh.instanceColor!.needsUpdate=true;
  for(const i of beacons)lines.mesh.setColorAt(i,green?go:hold);
  lines.mesh.instanceColor!.needsUpdate=true;
 }
 function update(eye:T.Vector3,sinceLock:number,run:number,glare:number,open:number,distance:number){
  signal(cleared(run));
  clearance.mesh.visible=sinceLock>-.56&&run<.36;
  clearance.power.value=ease(sinceLock,-.56,.15)*(cleared(run)?.7:.23);
  reflected.mesh.visible=cleared(run)&&run<.74;
  reflected.power.value=.6*(1-ease(run,.16,.74));
  wash.mesh.visible=cleared(run)&&distance<72;
  wash.mesh.position.z=apronZ+distance-4.34;
  wash.power.value=(.42+.17*Math.sin(run*42)**2+.39*Math.exp(-run*10))*(1-ease(distance,53,72));
  sky.power.value=open*(.15+glare*.48);
  sky.mesh.visible=open>.001;lines.power.value=ease(run,.07,.3)*(1-ease(run,1.53,1.76));
  lines.mesh.visible=lines.power.value>0;
  // Two short curls spill outboard from the catches on seating and release.
  const dt=cleared(run)?run:sinceLock;
  steam.mesh.visible=dt>0&&dt<.87;
  if(steam.mesh.visible){
   steam.power.value=(cleared(run)?.235:.11)*(1-ease(dt,.19,.87));
   for(let i=0;i<18;i++){
    const side=i%2?1:-1,j=Math.floor(i/2);
    const local=Math.max(0,dt-j*.026);
    const radius=(1.05+.32*Math.sin(j*18)+local*2.63)*ease(local,0,cleared(run)?.08:.15);
    phase.set(side*(2.09+local*(2.55+Math.sin(j))),rise+.14+local*(.44+.3*Math.cos(j)),
     apronZ+1.42+local*(2.45*Math.cos(j*13.7)));
    part.position.copy(phase);part.lookAt(eye);part.scale.set(radius*1.69,radius*.91,1);
    part.updateMatrix();steam.mesh.setMatrixAt(i,part.matrix);
   }
   steam.mesh.instanceMatrix.needsUpdate=true;
  }
 }
 function reset(){signal(false);clearance.mesh.visible=reflected.mesh.visible=wash.mesh.visible=sky.mesh.visible=steam.mesh.visible=lines.mesh.visible=false;}
 reset();
 return {update,reset,dispose(){quad.dispose();for(const mat of materials)mat.dispose();}};
}
