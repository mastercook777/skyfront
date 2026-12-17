import * as T from 'three';
import {clamp,ease,animaticPose,TITLE_ANCHOR,type AnimaticShot} from './sortie-timeline';
const W=1280,H=720,fract=(x:number)=>x-Math.floor(x);
const mix=(a:number,b:number,p:number)=>a+(b-a)*p;
// Recycle only at zero opacity. Smoothstep gives zero slope at both ends,
// independent of frame rate and seek history. Phase decreases for 3D travel.
export function cloudCycle(raw:number,fadeIn=.19,fadeOut=.16){
 const phase=fract(raw);
 return {phase,opacity:ease(phase/fadeIn)*ease((1-phase)/fadeOut)};
}
export function flightCloudMotion(index:number,time:number){
 const q=cloudCycle(index*.381-time*.085,.22,.24);
 return {z:q.phase*124-62,opacity:q.opacity};
}
function hash(x:number,y:number,seed:number){return fract(Math.sin(x*127.1+y*311.7+seed*71.9)*43758.5453123);}
function noise(x:number,y:number,seed:number){const a=Math.floor(x),b=Math.floor(y),u=ease(fract(x)),v=ease(fract(y));return mix(mix(hash(a,b,seed),hash(a+1,b,seed),u),mix(hash(a,b+1,seed),hash(a+1,b+1,seed),u),v);}
function fbm(x:number,y:number,seed:number){return .52*noise(x,y,seed)+.25*noise(x*2.04,y*2.04,seed+1)+.15*noise(x*4.11,y*4.11,seed+2)+.08*noise(x*8.2,y*8.2,seed+3);}
// Independent, cached painted-density sheets: asymmetric lobes, multi-scale
// edges, warm illuminated upper rim and cool self-shadow, no circular stamps.
export function flightCloudSheet(seed:number,w=768,h=256){
 const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d')!,d=ctx.createImageData(w,h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/w,v=y/h,warp=fbm(u*5.2,v*3.1,seed+19),n=fbm(u*8.8+warp*1.6,v*4.9+warp,seed);
  const edge=Math.pow(Math.max(0,Math.sin(Math.PI*u)),.56)*Math.pow(Math.max(0,Math.sin(Math.PI*v)),.75);
  const envelope=Math.exp(-Math.pow((v-.51-.14*Math.sin(u*8.4+seed)-.06*Math.sin(u*19+seed))/.29,2));
  const alpha=clamp((n-.31)*2.6)*edge*envelope;
  const shade=clamp(.29+.64*(1-v)+.20*(n-.45));
  const i=(y*w+x)*4;d.data[i]=mix(119,255,shade);d.data[i+1]=mix(151,245,shade);d.data[i+2]=mix(187,234,shade);d.data[i+3]=Math.round(alpha*235);
 }
 ctx.putImageData(d,0,0);return c;
}
export function polishedFlight(id:AnimaticShot){return id==='formation'||id==='descent'||id==='ascent'||id==='missiles'||id==='callback'||id==='title';}
export function flightComposition(id:AnimaticShot,p:number){
 const q=animaticPose(id,p),settle=id==='callback'?ease(p):id==='title'?1:0;
 const establish=id==='formation'?ease(p):id==='descent'?1:0;
 // Callback endpoint and Title start are identical. Only after the handoff,
 // truck the camera and look target together to make room for the grouped cast.
 // Aircraft world positions, formation lanes and all previous shots stay fixed.
 const titleTruck=id==='title'?ease(p/.58):0;
 return {distance:mix(38,49,settle)-3*establish+4*titleTruck,side:mix(-17,-8,settle)+3*establish+13.2*titleTruck,lookX:13.2*titleTruck,height:mix(12,13.5,settle),lookY:mix(5,1.6,settle)-9.2*titleTruck,fov:mix(43,41,settle),settle,wind:.23+.65*q.surge+.42*q.dive+(id==='ascent'?.30*Math.sin(Math.PI*p):0),join:q.join};
}
// Title-only station keeping. All offsets ramp from zero after the approved
// callback; aircraft do not fly in synchronized loops or change formation lanes.
export function titleFlightMotion(t:number,index:number){
 const age=Math.max(0,t-TITLE_ANCHOR),phase=index*2.13;
 // Looking along +Z: screen-right is -X, positive Z roll lowers the
 // screen-right wing, negative pitch raises the nose. Lead, then wingmen.
 const u=clamp((age-index*.10)/1.90),travel=ease(u),turn=Math.sin(Math.PI*u)**2;
 const a=ease((age-1.25)/1.35);
 const s=(f:number,shift=0)=>Math.sin(age*f+phase+shift);
 return {x:-1.85*travel+a*(.23*s(.43)+.12*s(.91,1.4)),y:.78*travel+a*(.28*s(.66)+.11*s(1.18,1.9)),z:.32*travel+a*.36*s(.48,2),
  pitch:-.085*turn+a*(.025*s(.69,1)+.010*s(1.37)),yaw:-.095*turn+a*.027*s(.47,2),
  roll:(.25-index*.026)*turn+a*(.115*s(.47)+.035*s(.93,1.2))};
}
export class FlightAtmosphere{
 private readonly far=flightCloudSheet(19);
 private readonly middle=flightCloudSheet(83);
 private readonly near=flightCloudSheet(137);
 private readonly ctx:CanvasRenderingContext2D;
 private readonly front:CanvasRenderingContext2D;
 private readonly skyGrade:CanvasGradient;
 private readonly warmGlow:CanvasGradient;
 readonly clouds:T.CanvasTexture[];
 constructor(private readonly canvas:HTMLCanvasElement,front:HTMLCanvasElement,private readonly sky:HTMLImageElement){
  this.ctx=canvas.getContext('2d')!;this.front=front.getContext('2d')!;
  this.skyGrade=this.ctx.createLinearGradient(0,0,0,H);this.skyGrade.addColorStop(0,'rgba(12,44,92,.19)');this.skyGrade.addColorStop(.48,'rgba(65,99,139,.025)');this.skyGrade.addColorStop(1,'rgba(242,209,163,.18)');
  this.warmGlow=this.front.createRadialGradient(1040,180,0,1040,180,700);this.warmGlow.addColorStop(0,'rgba(255,226,178,.14)');this.warmGlow.addColorStop(.40,'rgba(255,221,181,.06)');this.warmGlow.addColorStop(1,'rgba(255,221,181,0)');
  this.clouds=[this.far,this.middle,this.near].map(c=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;});
 }
 background(t:number,id:AnimaticShot,p:number){
  const c=this.ctx,q=flightComposition(id,p),w=W*1.14,h=H*1.14;
  c.globalAlpha=1;c.globalCompositeOperation='source-over';c.clearRect(0,0,W,H);
  c.drawImage(this.sky,-(w-W)/2+20*Math.sin(t*.09),-(h-H)/2+9*Math.sin(t*.13)+q.settle*16,w,h);
  c.fillStyle=this.skyGrade;c.fillRect(0,0,W,H);
  // Painted horizon and cloud banks move at distinct apparent distances.
  for(let i=0;i<3;i++){const q=cloudCycle(i*.41+t*.008);const x=q.phase*1900-630;c.globalAlpha=.23*q.opacity;c.drawImage(this.far,x,384+i%2*34,1000,218);}
  for(let i=0;i<4;i++){const q=cloudCycle(i*.29+t*.029);const x=q.phase*2450-900;c.globalAlpha=.61*q.opacity;c.drawImage(i%2?this.middle:this.near,x,487+(i*29%88),1000+i%3*100,245);}
  c.globalAlpha=1;
 }
 // Deep cloud bank sweeps down the lens as the aircraft climbs through it.
 crossing(t:number,p:number,amount:number){
  const c=this.front;c.save();c.globalCompositeOperation='source-over';
  c.globalAlpha=amount;
  const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#bacddd');g.addColorStop(.43,'#dce7ea');g.addColorStop(1,'#f2f0e8');c.fillStyle=g;c.fillRect(0,0,W,H);
  for(let i=0;i<5;i++){const q=cloudCycle(i*.213+t*.087,.16,.20),y=-240+p*900+(i*169%620)-200;c.globalAlpha=amount*(.48+.32*q.opacity);c.drawImage(i%2?this.middle:this.near,q.phase*1850-810,y,1340,420);}
  c.restore();
 }
 foreground(t:number,id:AnimaticShot,p:number,visibility=1){
  const c=this.front,q=flightComposition(id,p);
  c.save();c.globalCompositeOperation='source-over';
  // Soft warm optical spill and a cool top grade; no baked sun disc or lens-flare chain.
  c.globalAlpha=visibility;c.fillStyle=this.warmGlow;c.fillRect(0,0,W,H);
  for(let i=0;i<3;i++){const cycle=cloudCycle(i*.37+t*.067,.22,.18);const x=cycle.phase*2650-1150;const y=570+(i*43%118);c.globalAlpha=(.28+q.wind*.12)*cycle.opacity*visibility;c.drawImage(i===1?this.middle:this.near,x,y,1120,240);}
  // Radially departing, non-uniform air filaments. Sparse at cruise/title.
  const cx=680,cy=326;c.globalAlpha=visibility;c.lineCap='round';
  for(let i=0;i<22;i++){
   const angle=hash(i,2,17)*Math.PI*2,phase=fract(t*(.32+q.wind*.28)+hash(i,3,12)),radius=240+phase*620;
   const length=(14+hash(i,9,9)*40)*(1+q.wind*1.7),opacity=(.025+.085*q.wind)*Math.sin(Math.PI*phase);
   const x=cx+Math.cos(angle)*radius,y=cy+Math.sin(angle)*radius*.55;
   const grad=c.createLinearGradient(x,y,x+Math.cos(angle)*length,y+Math.sin(angle)*length*.55);grad.addColorStop(0,'rgba(228,244,255,0)');grad.addColorStop(.66,'rgba(228,244,255,'+opacity+')');grad.addColorStop(1,'rgba(228,244,255,0)');
   c.strokeStyle=grad;c.lineWidth=.6+hash(i,7,4);c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(angle)*length,y+Math.sin(angle)*length*.55);c.stroke();
  }
  c.restore();
 }
}
// Camera-facing segmented ribbons: each strip fades along its own length,
// starts at the actual nacelle and curves gently rather than a rigid cylinder.
export class FlightWake{
 readonly mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>;
 private readonly attr=new T.BufferAttribute(new Float32Array(25*2*3),3);
 private readonly uv=new T.BufferAttribute(new Float32Array(25*2*2),2);
 private readonly start=new T.Vector3();private readonly direction=new T.Vector3();private readonly right=new T.Vector3();private readonly center=new T.Vector3();private readonly view=new T.Vector3();private readonly across=new T.Vector3();private readonly leftPoint=new T.Vector3();private readonly rightPoint=new T.Vector3();
 constructor(scene:T.Scene){
  const geo=new T.BufferGeometry(),indices:number[]=[];
  for(let i=0;i<25;i++){this.uv.setXY(i*2,0,i/24);this.uv.setXY(i*2+1,1,i/24);if(i<24){const j=i*2;indices.push(j,j+1,j+2,j+1,j+3,j+2);}}
  this.attr.setUsage(T.DynamicDrawUsage);geo.setAttribute('position',this.attr);geo.setAttribute('uv',this.uv);geo.setIndex(indices);
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{strength:{value:.6}},vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 vUv; uniform float strength; void main(){float edge=pow(max(0.,1.-abs(vUv.x*2.-1.)),1.8);float fade=pow(1.-vUv.y,1.65);vec3 c=mix(vec3(.71,.83,.94),vec3(.94,.98,1.),1.-vUv.y);gl_FragColor=vec4(c,edge*fade*strength);}'});
  this.mesh=new T.Mesh(geo,material);this.mesh.frustumCulled=false;scene.add(this.mesh);
 }
 update(plane:T.Group,side:number,camera:T.Camera,t:number,wind:number,visible:boolean){
  this.mesh.visible=visible;if(!visible)return;
  plane.updateWorldMatrix(true,false);
  const start=plane.localToWorld(this.start.set(side*1.03,-.09,-3.7)),direction=this.direction.set(0,0,-1).applyQuaternion(plane.quaternion),right=this.right.set(1,0,0).applyQuaternion(plane.quaternion);
  const length=15+12*wind;this.mesh.material.uniforms.strength.value=.54+.19*wind;
  for(let i=0;i<25;i++){
   const f=i/24,center=this.center.copy(start).addScaledVector(direction,length*f).addScaledVector(right,Math.sin(f*3.4+t*.7+side)*f*f*.85);center.y+=f*f*.65;
   const view=this.view.copy(camera.position).sub(center).normalize(),across=this.across.copy(direction).cross(view).normalize(),width=.06+.54*f;
   const l=this.leftPoint.copy(center).addScaledVector(across,-width),r=this.rightPoint.copy(center).addScaledVector(across,width);this.attr.setXYZ(i*2,l.x,l.y,l.z);this.attr.setXYZ(i*2+1,r.x,r.y,r.z);
  }
  this.attr.needsUpdate=true;
 }
}
