import * as T from 'three';
import {CHANNELS,HQ_X,LANES,LIMIT_X,LIMIT_Z} from './map';
import {HQ_HULL,POST_HULLS,type Outline} from './facility-layout';
import {defenseWalls,repairStructures} from './warfield-layout';
import {citySites,structureHeight} from './city-layout';
import {flightGates,flightLanding,airliftPad,airliftDrop,courseTargets,type CourseId} from './simulator-courses';

export const SIM_BUILD_SECONDS=2.25;
const ease=(a:number,b:number,t:number)=>{const u=T.MathUtils.clamp((t-a)/(b-a),0,1);return u*u*(3-2*u);};
export function simulatorBuild(t:number){
 const time=T.MathUtils.clamp(t,0,SIM_BUILD_SECONDS);
 return {scan:ease(.18,.92,time),wall:ease(.62,1.26,time),wire:ease(.78,1.48,time),solid:ease(1.23,1.76,time),marks:ease(1.12,1.65,time),frame:time>=1.68,targets:time>=1.87,hud:ease(1.92,SIM_BUILD_SECONDS,time),phase:time<.18?'link':time<.78?'grid':time<1.23?'structure':time<1.87?'materialize':time<SIM_BUILD_SECONDS?'sync':'ready'};
}
export function trainingCameraHalf(form:number,classic:boolean){return T.MathUtils.lerp(classic?15:25,classic?11:18,form);}

// VR geometry uses the same collision footprints as the original warfield.
export function simulatorObstacles(){
 const box=(x:number,z:number,w:number,d:number,h:number)=>({outline:[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]] as Outline,h});
 return [
  ...[-1,1].map(s=>({outline:HQ_HULL.map(([x,z])=>[s*(HQ_X-z),s*x] as const),h:4.4})),
  ...LANES.flatMap((z,i)=>POST_HULLS[i].map(p=>({outline:p.map(([x,y])=>[x,z+y] as const),h:i===2?3.4:2.9}))),
  ...[...defenseWalls,...repairStructures].map(w=>box(w.x,w.z,w.w,w.d,w.h)),
  ...citySites.map(s=>box(s.x,s.z,s.w,s.d,structureHeight(s)))
 ];
}
export function simulatorChannelSegments(){
 const cuts=[-LIMIT_Z,...LANES.flatMap(z=>[z-1.25,z+1.25]),LIMIT_Z];
 return CHANNELS.flatMap(x=>cuts.slice(0,-1).flatMap((a,i)=>i%2===0?[{x,z:(a+cuts[i+1])/2,d:cuts[i+1]-a,w:6.3}]:[]));
}
function lines(name:string,points:number[],color:number,opacity=1){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));
 const m=new T.LineBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:false,toneMapped:false});
 const o=new T.LineSegments(g,m);o.name=name;return o;
}
function grid(x:number,z:number,spacing:number,y:number,omit=0){
 const p:number[]=[];for(let a=Math.ceil(-x/spacing)*spacing;a<=x;a+=spacing){if(omit&&a%omit===0)continue;p.push(a,y,-z,a,y,z);}
 for(let a=Math.ceil(-z/spacing)*spacing;a<=z;a+=spacing){if(omit&&a%omit===0)continue;p.push(-x,y,a,x,y,a);}return p;
}
function plate(w:number,d:number,color:number,x=0,z=0,y=0){
 const o=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshStandardMaterial({color,roughness:.91,metalness:.06}));
 o.rotation.x=-Math.PI/2;o.position.set(x,y,z);o.receiveShadow=true;return o;
}
function outlineMesh(outline:Outline,h:number,body:T.MeshStandardMaterial,edge:T.LineBasicMaterial){
 const shape=new T.Shape();outline.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
 const geo=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false});geo.rotateX(-Math.PI/2);
 const mesh=new T.Mesh(geo,body);mesh.castShadow=mesh.receiveShadow=true;
 mesh.add(new T.LineSegments(new T.EdgesGeometry(geo,25),edge));return mesh;
}
function stamp(text:string,w:number,d:number,x:number,z:number){
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=192;
 const ctx=canvas.getContext('2d')!;ctx.font='700 92px Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#8eafbf';ctx.fillText(text,384,96,736);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const o=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:tex,transparent:true,opacity:.72,depthWrite:false,toneMapped:false}));
 o.rotation.x=-Math.PI/2;o.position.set(x,.028,z);return o;
}
export class SimulatorArena{
 readonly root=new T.Group();
 private readonly buildings:T.Mesh[]=[];
 private readonly bg=new T.Color(0x162633);
 private readonly fog=new T.Fog(0x162633,145,260);
 private readonly scanPlane=new T.Plane(new T.Vector3(-1,0,0),-LIMIT_X);
 private readonly floorParts:T.Object3D[]=[];
 private readonly walls:T.Object3D[]=[];
 private readonly obstacles:T.Mesh[]=[];
 private readonly marks:T.Object3D[]=[];
 private readonly scan:T.LineSegments;
 private readonly arrival:T.Group;
 private readonly courseArt=new T.Group();
 private gates:T.Mesh<T.RingGeometry,T.MeshBasicMaterial>[]=[];
 private landing:T.Mesh<T.RingGeometry,T.MeshBasicMaterial>|null=null;
 private airliftRings:T.Mesh<T.RingGeometry,T.MeshBasicMaterial>[]=[];
 private guide:T.LineSegments|null=null;
 private readonly body:T.MeshStandardMaterial;
 private readonly edge:T.LineBasicMaterial;
 private readonly originalBackground:T.Scene['background'];
 private readonly originalFog:T.Scene['fog'];
 constructor(private readonly scene:T.Scene){
  this.originalBackground=scene.background;this.originalFog=scene.fog;
  const r=this.root;r.name='vr-training-arena';r.visible=false;scene.add(r);
  const outside=plate(330,250,0x182b38,0,0,-.075);outside.name='vr-peripheral-floor';r.add(outside);
  const floor=plate(LIMIT_X*2,LIMIT_Z*2,0x344b5b,0,0,-.025);floor.name='vr-matte-floor';r.add(floor);
  const minor=lines('vr-minor-grid',grid(LIMIT_X,LIMIT_Z,2,.018,10),0x577b90,.40),major=lines('vr-major-grid',grid(LIMIT_X,LIMIT_Z,10,.020),0x8bb1c2,.66);
  r.add(minor,major);this.floorParts.push(floor,minor,major);
  for(const o of [floor,minor,major])o.material.clippingPlanes=[this.scanPlane];
  this.scan=lines('vr-construction-scan',[0,.052,-LIMIT_Z,0,.052,LIMIT_Z,0,.25,-LIMIT_Z,0,.25,LIMIT_Z],0xb9e9f7,.92);this.scan.visible=false;r.add(this.scan);
  const shell:number[]=[],wall:number[]=[],posts:number[]=[];
  for(const axis of ['x','z'] as const)for(const sign of [-1,1]){
   const ext=axis==='x'?LIMIT_Z:LIMIT_X,fixed=sign*(axis==='x'?LIMIT_X:LIMIT_Z);
   const point=(v:number,h:number)=>axis==='x'?[fixed,h,v]:[v,h,fixed];
   shell.push(...point(-ext,.04),...point(ext,.04),...point(-ext,5),...point(ext,5));
   for(let v=Math.ceil(-ext/5)*5;v<ext;v+=5)wall.push(...point(v,0),...point(v,5));
   for(const h of [1.5,3.25])wall.push(...point(-ext,h),...point(ext,h));
   for(const v of [-ext,ext])posts.push(...point(v,0),...point(v,6));
  }
  this.walls.push(lines('vr-boundary-rail',shell,0x9bcee1,.86),lines('vr-boundary-wall',wall,0x527f98,.34),lines('vr-boundary-corners',posts,0xb1e2ee,.90));r.add(...this.walls);
  const body=this.body=new T.MeshStandardMaterial({color:0x405869,roughness:.83,metalness:.18,emissive:0x122634,emissiveIntensity:.36});
  const edge=this.edge=new T.LineBasicMaterial({color:0x8cb6c9,transparent:true,opacity:.72,toneMapped:false});
  const obstacles=simulatorObstacles();obstacles.forEach((s,i)=>{const m=outlineMesh(s.outline,s.h,body,edge);m.name='vr-obstacle';this.obstacles.push(m);r.add(m);if(i>=obstacles.length-citySites.length)this.buildings.push(m);});
  const hazards:number[]=[];
  for(const p of simulatorChannelSegments()){
   const o=plate(p.w,p.d,0x263a48,p.x,p.z,.003);o.name='vr-no-landing';this.marks.push(o);r.add(o);
   for(const s of [-1,1])hazards.push(p.x+s*p.w/2,.035,p.z-p.d/2,p.x+s*p.w/2,.035,p.z+p.d/2);
   for(let z=p.z-p.d/2+.8;z<p.z+p.d/2-.5;z+=2.4)hazards.push(p.x-p.w/2+.25,.036,z,p.x-p.w/2+1.4,.036,z+.9,p.x+p.w/2-.25,.036,z,p.x+p.w/2-1.4,.036,z+.9);
  }
  const hazardMarks=lines('vr-hazard-markings',hazards,0xb3a887,.80);this.marks.push(hazardMarks);r.add(hazardMarks);
  const pad=new T.Mesh(new T.RingGeometry(4.8,4.92,64),new T.MeshBasicMaterial({color:0x93bdcf,transparent:true,opacity:.72,side:T.DoubleSide,depthWrite:false,toneMapped:false}));
  pad.rotation.x=-Math.PI/2;pad.position.set(-41,.032,0);pad.name='vr-deployment-circle';this.marks.push(pad);r.add(pad);
  const ticks:number[]=[];for(let x=-50;x<=50;x+=5)ticks.push(x,.034,7,x,.034,7.7,x,.034,-7,x,.034,-7.7);
  this.marks.push(lines('vr-range-ticks',ticks,0x99c0d1,.85),stamp('VR  /  01',12,3,-41,6),stamp('RANGE  /  02',14,3,25,7),stamp('TRAINING  SECTOR',20,5,-30,-11));
  for(const x of [-50,-40,-30,-20,0,20,30,40,50])this.marks.push(stamp((x<0?'-':'+')+String(Math.abs(x)).padStart(2,'0')+' m',4.8,1.2,x,9));
  r.add(...this.marks);
  this.arrival=new T.Group();this.arrival.name='vr-frame-registration';this.arrival.position.set(-41,0,0);
  const pts:number[]=[];for(let i=0;i<64;i++){const a=i*Math.PI/32,b=(i+1)*Math.PI/32;pts.push(Math.cos(a)*4.2,0,Math.sin(a)*4.2,Math.cos(b)*4.2,0,Math.sin(b)*4.2);}
  this.arrival.add(lines('vr-materialization-ring',pts,0xc5f2ff,.88));this.arrival.visible=false;r.add(this.arrival,this.courseArt);
 }
 setCourse(id:CourseId){
  for(const o of [...this.courseArt.children]){this.courseArt.remove(o);o.traverse(n=>{if(n instanceof T.Mesh||n instanceof T.LineSegments){n.geometry.dispose();for(const m of Array.isArray(n.material)?n.material:[n.material]){if('map' in m&&m.map instanceof T.Texture)m.map.dispose();m.dispose();}}});}this.gates=[];this.landing=null;this.airliftRings=[];this.guide=null;
  const ring=(x:number,z:number,radius:number,color:number,vertical=false)=>{const m=new T.Mesh(new T.RingGeometry(radius-.10,radius,64),new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity:.85,depthWrite:false,toneMapped:false}));m.position.set(x,vertical?5:.048,z);m.rotation.set(vertical?0:-Math.PI/2,vertical?Math.PI/2:0,0);this.courseArt.add(m);return m;};
  if(id==='flight'){let prev={x:-41,z:0};flightGates.forEach(p=>{const g=ring(p.x,p.z,3.1,0x8ad5ec,true);g.rotation.y=Math.atan2(p.x-prev.x,p.z-prev.z);this.gates.push(g);prev=p;});this.landing=ring(flightLanding.x,flightLanding.z,3,0x8ad5ec);this.setGate(0);for(const [i,p] of flightGates.entries())this.courseArt.add(stamp('GATE '+(i+1),7,1.75,p.x,p.z+3.8));this.courseArt.add(stamp('LAND / TAKEOFF',11,2.75,flightLanding.x,flightLanding.z+5));}
  else if(id==='airlift'){this.airliftRings=[ring(airliftPad.x,airliftPad.z,6.9,0x9be1ff),ring(airliftDrop.x,airliftDrop.z,2.8,0xb8e9cf),ring(0,0,5.7,0x8bd3ee)];this.courseArt.add(stamp('01 / LOAD',9,2.25,airliftPad.x,8),stamp('02 / DROP',9,2.25,airliftDrop.x,6),stamp('B / CAPTURE',10,2.5,0,-7));this.setAirliftStage(0,0);}
  else if(id!=='free'){for(const p of courseTargets(id))ring(p.x,p.z,2.25,0xd6a58a);}
  if(id==='flight'||id==='airlift'){const g=lines('vr-course-navigation',[0,.06,0,1,.06,0,0,.06,0,1,.06,0,0,.06,0,1,.06,0],0xc5edff,.86);g.frustumCulled=false;g.visible=false;this.guide=g;this.courseArt.add(g);}
 }
 setGate(index:number){this.gates.forEach((g,i)=>{g.material.color.setHex(i<index?0x75e0b3:i===index?0xb8efff:0x57798d);g.material.opacity=i<index?.20:i===index?.98:.35;});if(this.landing){this.landing.material.opacity=index>=this.gates.length?.96:.24;this.landing.material.color.setHex(index>=this.gates.length?0xb8efff:0x57798d);}}
 setAirliftStage(stage:number,progress:number){const active=stage===0?0:stage<=2?1:2;this.airliftRings.forEach((g,i)=>{g.material.color.setHex(stage<0||i<active?0x78c9aa:i===active?0xb9f1ff:0x55798d);g.material.opacity=stage<0?.55:i===active?1:i<active?.3:.25;});const capture=this.airliftRings[2];if(capture&&stage===3){capture.material.color.setHex(0x8be7bf);capture.material.opacity=.48+.52*Math.max(0,Math.min(1,progress));}}
 guideTo(from:{x:number;z:number},to:{x:number;z:number}|null){if(!this.guide)return;this.guide.visible=!!to;if(!to)return;const dx=to.x-from.x,dz=to.z-from.z,d=Math.hypot(dx,dz);if(d<.9){this.guide.visible=false;return;}const ux=dx/d,uz=dz/d,len=Math.min(6,d),x=from.x+ux*len,z=from.z+uz*len,ax=x-ux*1.5,az=z-uz*1.5;const arr=this.guide.geometry.getAttribute('position') as T.BufferAttribute;arr.setXYZ(0,from.x+ux*1.4,.075,from.z+uz*1.4);arr.setXYZ(1,x,.075,z);arr.setXYZ(2,ax-uz*.7,.075,az+ux*.7);arr.setXYZ(3,x,.075,z);arr.setXYZ(4,ax+uz*.7,.075,az-ux*.7);arr.setXYZ(5,x,.075,z);arr.needsUpdate=true;}
 build(t:number,altitude=5){
  const f=simulatorBuild(t),done=t>=SIM_BUILD_SECONDS;
  const x=-LIMIT_X+LIMIT_X*2*f.scan;this.scanPlane.constant=x+.02;
  for(const o of this.floorParts)o.visible=f.scan>0;
  this.scan.visible=f.scan>0&&f.scan<1;this.scan.position.x=x;
  for(const o of this.walls){o.visible=f.wall>0;o.scale.y=Math.max(.001,f.wall);}
  const wireOnly=f.solid<.999;
  if(this.body.transparent!==wireOnly){this.body.transparent=wireOnly;this.body.depthWrite=!wireOnly;this.body.needsUpdate=true;}
  this.body.opacity=f.solid;this.edge.opacity=.72+(1-f.solid)*.22;
  for(const o of this.obstacles){o.visible=f.wire>0;o.scale.y=Math.max(.001,f.wire);o.castShadow=f.solid>.8;}
  for(const o of this.marks)o.visible=f.marks>.45;this.courseArt.visible=f.marks>.45;
  this.arrival.visible=t>=1.35&&t<2.06;this.arrival.position.y=altitude*ease(1.35,1.83,t)+.08;
  this.arrival.scale.setScalar(1+.16*(1-ease(1.35,2.06,t)));
  if(done){this.scanPlane.constant=LIMIT_X+1;this.scan.visible=this.arrival.visible=false;}
  return f;
 }
 setActive(active:boolean){this.root.visible=active;if(active)this.build(SIM_BUILD_SECONDS);this.scene.background=active?this.bg:this.originalBackground;this.scene.fog=active?this.fog:this.originalFog;}
 syncCity(buildings:readonly {hp:number;max:number}[]){this.buildings.forEach((m,i)=>{const b=buildings[i];if(b)m.visible=b.hp>0;});}
 dispose(){const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>(),textures=new Set<T.Texture>();this.root.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.LineSegments){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){materials.add(m);if('map' in m&&m.map instanceof T.Texture)textures.add(m.map);}}});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());this.root.removeFromParent();}
}
