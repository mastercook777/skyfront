import * as T from 'three';
import {isWater} from './map';
import {surfaceY} from './vegetation';

const smooth=(t:number,a:number,b:number)=>T.MathUtils.smoothstep(t,a,b);
const seed=(i:number)=>T.MathUtils.euclideanModulo(Math.sin(i*49.17+6.12)*23957.31,1);
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);

// One small turbulence field shared by the entire burst. R shapes the billows,
// G breaks up the lit edge and B lights their tops. No per-frame noise loop.
function turbulence(){
 const n=128,data=new Uint8Array(n*n*4);
 function noise(x:number,y:number){
  const ix=Math.floor(x),iy=Math.floor(y),s=smooth(x-ix,0,1),t=smooth(y-iy,0,1);
  const k=ix+iy*433;
  return T.MathUtils.lerp(T.MathUtils.lerp(seed(k),seed(k+1),s),T.MathUtils.lerp(seed(k+433),seed(k+434),s),t);
 }
 const fbm=(x:number,y:number)=>.51*noise(x,y)+.27*noise(x*2.23,y*2.23)+.15*noise(x*4.59,y*4.59)+.07*noise(x*10.7,y*10.7);
 for(let i=0;i<n*n;i++){
  const x=i%n/n*5,y=Math.floor(i/n)/n*5;
  const f=fbm(x,y);
  data[i*4]=f*255;data[i*4+1]=fbm(y+7.2,x+f)*255;
  data[i*4+2]=T.MathUtils.clamp(.53+(f-fbm(x-.15,y+.25))*1.9,0,1)*255;
  data[i*4+3]=255;
 }
 const map=new T.DataTexture(data,n,n);
 map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;return map;
}
const vertexShader=`
attribute vec3 endPoint;
attribute vec4 shape;
attribute vec4 ink;
varying vec2 q;
varying vec4 tint;
varying float kind;
void main(){
 vec4 a=modelViewMatrix*vec4(position,1.);
 vec4 b=modelViewMatrix*vec4(endPoint,1.);
 tint=ink;q=uv*2.-1.;kind=shape.w;
 if(kind>2.5){
  vec2 d=b.xy-a.xy;
  vec2 normal=vec2(-d.y,d.x)/max(length(d),.0001);
  a=mix(a,b,uv.x);
  a.xy+=normal*q.y*shape.x*mix(1.,shape.y,uv.x);
 }else{
  float c=cos(shape.z),s=sin(shape.z);
  a.xy+=mat2(c,s,-s,c)*(q*shape.xy);
 }
 a.z+=kind>1.5?.68:.24;
 gl_Position=projectionMatrix*a;
}`;
const fragmentShader=`
uniform sampler2D noiseMap;
varying vec2 q;
varying vec4 tint;
varying float kind;
void main(){
 float r=length(q);
 float alpha=tint.a;
 vec3 rgb=tint.rgb;
 if(kind<1.5){
  vec3 f=texture2D(noiseMap,q*.5+.5).rgb;
  float dist=r+(f.r-.5)*.64+(f.g-.5)*.23;
  if(kind<.5){
   alpha*=1.-smoothstep(.34,.91,dist);
   rgb*=.30+f.b*.78+f.g*.36+q.y*.17;
  }else{
   float hot=1.-smoothstep(.08,.88,dist);
   rgb=mix(vec3(.35,.022,.004),rgb,smoothstep(.05,.52,hot));
   rgb=mix(rgb,vec3(1.,.95,.62),smoothstep(.56,.94,hot+f.g*.17));
   alpha*=smoothstep(.0,.35,hot);
  }
 }else if(kind<2.5){
  alpha*=pow(max(0.,1.-r),2.5);
 }else{
  alpha*=1.-smoothstep(.26,1.,abs(q.y));
 }
 gl_FragColor=vec4(rgb,alpha);
 #include <colorspace_fragment>
}`;

// A single transparent batch for soft smoke, hot cores, glints and tapered
// world-space filaments. Emit back to front within each effect.
export class LossVfx{
 private field=turbulence();
 private geo=new T.BufferGeometry();
 private mat=new T.ShaderMaterial({uniforms:{noiseMap:{value:this.field}},vertexShader,fragmentShader,
  transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,forceSinglePass:true});
 private mesh=new T.Mesh(this.geo,this.mat);
 private n=0;
 private a=new T.BufferAttribute(new Float32Array(256*12),3);
 private b=new T.BufferAttribute(new Float32Array(256*12),3);
 private shape=new T.BufferAttribute(new Float32Array(256*16),4);
 private ink=new T.BufferAttribute(new Float32Array(256*16),4);
 private color=new T.Color();
 private trail:{point:T.Vector3;time:number}[]=[];
 constructor(){
  const idx:number[]=[],uv:number[]=[];
  for(let i=0;i<1024;i+=4){idx.push(i,i+1,i+2,i,i+2,i+3);uv.push(0,0,1,0,1,1,0,1);}
  this.geo.setIndex(idx);this.geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  for(const [name,attr] of Object.entries({position:this.a,endPoint:this.b,shape:this.shape,ink:this.ink}))
   this.geo.setAttribute(name,attr.setUsage(T.DynamicDrawUsage));
  this.mesh.frustumCulled=false;this.mesh.name='hero-loss-light';this.mesh.renderOrder=15;
 }
 private quad(p:T.Vector3,w:number,h:number,rot:number,kind:number,c:number,alpha:number,end=p){
  if(alpha<=.008||this.n>=256)return;
  const j=this.n++*4,rgb=this.color.setHex(c);
  for(let i=j;i<j+4;i++){
   this.a.setXYZ(i,p.x,p.y,p.z);this.b.setXYZ(i,end.x,end.y,end.z);
   this.shape.setXYZW(i,w,h,rot,kind);this.ink.setXYZW(i,rgb.r,rgb.g,rgb.b,alpha);
  }
 }
 private glow(p:T.Vector3,r:number,c:number,alpha:number){this.quad(p,r,r,0,2,c,alpha);}
 private streak(a:T.Vector3,b:T.Vector3,r:number,c:number,k:number,tip=.08){this.quad(a,r,tip,0,3,c,k,b);}
 sample(point:T.Vector3,time:number){this.trail.unshift({point:point.clone(),time});if(this.trail.length>16)this.trail.pop();}
 private smoke(time:number){
  for(let i=this.trail.length-1;i>=0;i--){
   const sample=this.trail[i],t=time-sample.time;
   const p=sample.point.clone().add(v(.83*t,1.9*t,.27*Math.sin(19*sample.time)*t));
   const r=.79+t*1.02;
   this.quad(p,r,r*1.15,sample.time*5+t*.7,0,t<.41?0x292937:0x545560,.95*(1-smooth(t,.42,1.36)));
   if(t<.28)this.quad(p,.58+t,.93-t,t*6,1,0xff6b12,1-smooth(t,.10,.28));
  }
 }
 private discharge(p:T.Vector3,t:number,yaw:T.Quaternion,heavy:boolean){
  const frame=Math.floor(t*38);
  const power=.85+.15*Math.sin(t*60);
  const at=(x:number,y:number,z:number)=>v(x,y,z).applyQuaternion(yaw).add(p);
  for(let i=0;i<4;i++){
   const s=i%2?1:-1,phase=i*12+frame*37;
   if(seed(phase)<.24)continue;
   const wing=heavy?2.53:2.08;
   const start=at(.25*s,.73,0),end=at(s*(wing+.6*seed(phase+1)),i<2?.72:-1.37,i<2?1.21:-.81);
   const k=power*(.65+.35*seed(phase+4));
   this.glow(end,.91,0x47adff,k*.78);
   let a=start;
   for(let j=1;j<=8;j++){
    const b=start.clone().lerp(end,j/8);
    if(j<8)b.add(v(seed(phase+j)-.5,seed(phase+j+9)-.5,seed(phase+j+32)-.5).multiplyScalar(.78));
    this.streak(a,b,.24,0x298aff,k*.65,.8);
    this.streak(a,b,.121,0xdaffff,k,.86);
    if(j===5)this.streak(b,b.clone().add(v(s*.46,.66,-.35)),.068,0x99eaff,k);
    a=b;
   }
   this.glow(end,.43,0xf0ffff,1);
  }
  for(let i=0;i<16;i++){
   const f=(t*3.2+seed(i))%1,s=i%2?1:-1;
   const a=at(s*(.88+seed(i+12)),.55,.25);
   const d=v(s*(.7+seed(i)*1.35),.75+seed(i+21)*1.37-3.3*f,seed(i+2)*2-1);
   a.addScaledVector(d,f);
   this.streak(a,a.clone().addScaledVector(d,-.2),.081,i%3?0xffda74:0xfcffff,1-f*f);
  }
 }
 private residue(p:T.Vector3,t:number,parts:T.Object3D[]){
  if(t<.2||t>2.69)return;
  for(let i=0;i<parts.length;i++){
   const q=parts[i].position.clone().add(p);
   if(isWater(q.x,q.z))continue;
   const floor=surfaceY(q.x,q.z);
   const k=smooth(t,.19,.63)*(1-smooth(t,1.47+seed(i)*.45,2.57));
   const contact=v(q.x,floor+.11,q.z);
   this.quad(contact,1.63,.64,0,0,0x1e171a,k*.83/(1+Math.max(0,q.y-floor)));
   if(i%3===1)continue;
   q.y+=.38;
   const size=.41+seed(i+3)*.27+.13*Math.cos(24*t+i);
   this.glow(q,1.58,0xff6013,k*.76);
   this.quad(q,size,size*1.43,t*.78+i,1,0xff6212,k);
   const wisp=q.clone().add(v(.38,t*.83,.08));
   this.quad(wisp,.63,1.18,i-.26*t,0,0x37313a,.58*k);
   const step=(t*1.47+seed(i))%1;
   const spark=q.clone().add(v(step*.65,step*1.61,.18*step));
   this.streak(spark,spark.clone().add(v(-.09,-.25,0)),.061,0xffca61,k);
  }
 }
 private detonate(p:T.Vector3,t:number){
  const wet=isWater(p.x,p.z),floor=surfaceY(p.x,p.z);
  const flash=1-smooth(t,.045,.31);
  // Dust shears out along the terrain while a separate column rises.
  for(let i=0;i<13;i++){
   const a=i*2.4,d=(1+seed(i)*.4)*4.24*(1-Math.exp(-4.4*t));
   const q=v(p.x+d*Math.cos(a),floor+.37+t*.54,p.z+d*Math.sin(a));
   this.quad(q,1.15+t, .68+t*.65,a*.07,0,wet?0xc6e1eb:0xb49c7a,.69*smooth(t,0,.13)*(1-smooth(t,.28,1.24)));
  }
  for(let i=0;i<13;i++){
   const a=i*2.4,u=t-seed(i+20)*.165;
   if(u<0)continue;
   const speed=seed(i+10),d=(.4+2.3*speed)*(1-Math.exp(-6.7*u));
   const q=p.clone().add(v(Math.sin(a)*d+u*.9,u*(1.4+seed(i+34)*2.13),Math.cos(a)*d));
   const r=(.99+seed(i))*(.5+smooth(u,0,.27)+u*.36);
   this.quad(q,r,r*1.07,u*(speed-.5)+a,0,wet?0x92b8cc:u<.36?0x4b3030:0x393845,
    .94*smooth(u,-.04,.23)*(1-smooth(u,.52,1.54+speed*.85)));
  }
  for(let i=0;i<11;i++){
   const a=i*2.4,u=t-seed(i)*.19;
   if(u<0||u>.79)continue;
   const d=(.34+seed(i+15)*1.83)*smooth(u,-.1,.33);
   const q=p.clone().add(v(d*Math.sin(a),.32+u*(1.75+seed(i)*1.71),d*Math.cos(a)));
   const k=1-smooth(u,.19,.67+seed(i)*.12),r=(.92+seed(i)*1.36)*(.56+.62*smooth(u,-.02,.14))*(.45+.55*k);
   this.quad(q,r,r*1.19,a+u*.76,1,u<.27?0xff8418:0xeb4408,k);
  }
  const core=p.clone();core.y+=.55;
  this.glow(core,6.6,0xff9417,.67*flash);
  this.glow(core,3.83,0xfffee5,flash);
  this.quad(core,7.95,.54,0,2,0xffefb6,flash);
  for(let i=0;i<56;i++){
   const a=i*2.4,u=t-.19*seed(i+3),life=.44+.87*seed(i);
   if(u<0||u>=life)continue;
   const speed=3.25+seed(i+33)*10.8;
   const dir=v(Math.sin(a)*speed,2+seed(i+52)*9.5,Math.cos(a)*speed);
   const point=(s:number)=>p.clone().addScaledVector(dir,(1-Math.exp(-1.7*s))*.59).add(v(0,-6.8*s*s,0));
   const q=point(u);if(q.y<floor)continue;
   const k=1-smooth(u,.12,life);
   this.streak(q,point(Math.max(0,u-.14)),.095,0xff6606,k);
   this.streak(q,point(Math.max(0,u-.076)),.053,0xfff2ad,k);
   if(i%3===0)this.glow(q,.36,0xffbf38,k);
  }
 }
 draw(scene:T.Scene,p:T.Vector3,time:number,duration:number,air:boolean,yaw:T.Quaternion,heavy:boolean,parts:T.Object3D[]){
  this.n=0;
  if(air)this.smoke(time);
  if(time>=duration){this.residue(p,time-duration,parts);this.detonate(p,time-duration);}
  else if(!air){
   this.discharge(p,time,yaw,heavy);
   const heat=smooth(time/duration,.74,.99);
   this.glow(p,3.55,0xff6e18,heat);this.glow(p,1.75,0xffefaf,heat);
  }
  if(!this.mesh.parent)scene.add(this.mesh);
  this.mesh.visible=this.n>0;this.geo.setDrawRange(0,this.n*6);
  for(const attr of [this.a,this.b,this.shape,this.ink])attr.needsUpdate=true;
 }
 clear(){this.mesh.removeFromParent();this.trail=[];}
 dispose(){this.clear();this.field.dispose();this.mat.dispose();this.geo.dispose();}
}
