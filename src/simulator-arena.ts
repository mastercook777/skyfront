import * as T from 'three';
import {CHANNELS,HQ_X,LANES,LIMIT_X,LIMIT_Z} from './map';
import {HQ_HULL,POST_HULLS,type Outline} from './facility-layout';
import {defenseWalls,repairStructures} from './warfield-layout';
import {citySites,structureHeight} from './city-layout';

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
 private readonly fog=new T.Fog(0x162633,78,170);
 private readonly originalBackground:T.Scene['background'];
 private readonly originalFog:T.Scene['fog'];
 constructor(private readonly scene:T.Scene){
  this.originalBackground=scene.background;this.originalFog=scene.fog;
  const r=this.root;r.name='vr-training-arena';r.visible=false;scene.add(r);
  const outside=plate(330,250,0x182b38,0,0,-.075);outside.name='vr-peripheral-floor';r.add(outside);
  const floor=plate(LIMIT_X*2,LIMIT_Z*2,0x344b5b,0,0,-.025);floor.name='vr-matte-floor';r.add(floor);
  r.add(lines('vr-minor-grid',grid(LIMIT_X,LIMIT_Z,2,.018,10),0x577b90,.40));
  r.add(lines('vr-major-grid',grid(LIMIT_X,LIMIT_Z,10,.020),0x8bb1c2,.66));
  const shell:number[]=[],wall:number[]=[],posts:number[]=[];
  for(const axis of ['x','z'] as const)for(const sign of [-1,1]){
   const ext=axis==='x'?LIMIT_Z:LIMIT_X,fixed=sign*(axis==='x'?LIMIT_X:LIMIT_Z);
   const point=(v:number,h:number)=>axis==='x'?[fixed,h,v]:[v,h,fixed];
   shell.push(...point(-ext,.04),...point(ext,.04),...point(-ext,5),...point(ext,5));
   for(let v=Math.ceil(-ext/5)*5;v<ext;v+=5)wall.push(...point(v,0),...point(v,5));
   for(const h of [1.5,3.25])wall.push(...point(-ext,h),...point(ext,h));
   for(const v of [-ext,ext])posts.push(...point(v,0),...point(v,6));
  }
  r.add(lines('vr-boundary-rail',shell,0x9bcee1,.86),lines('vr-boundary-wall',wall,0x527f98,.34),lines('vr-boundary-corners',posts,0xb1e2ee,.90));
  const body=new T.MeshStandardMaterial({color:0x405869,roughness:.83,metalness:.18,emissive:0x122634,emissiveIntensity:.36});
  const edge=new T.LineBasicMaterial({color:0x8cb6c9,transparent:true,opacity:.72,toneMapped:false});
  const obstacles=simulatorObstacles();obstacles.forEach((s,i)=>{const m=outlineMesh(s.outline,s.h,body,edge);m.name='vr-obstacle';r.add(m);if(i>=obstacles.length-citySites.length)this.buildings.push(m);});
  const hazards:number[]=[];
  for(const p of simulatorChannelSegments()){
   const o=plate(p.w,p.d,0x263a48,p.x,p.z,.003);o.name='vr-no-landing';r.add(o);
   for(const s of [-1,1])hazards.push(p.x+s*p.w/2,.035,p.z-p.d/2,p.x+s*p.w/2,.035,p.z+p.d/2);
   for(let z=p.z-p.d/2+.8;z<p.z+p.d/2-.5;z+=2.4)hazards.push(p.x-p.w/2+.25,.036,z,p.x-p.w/2+1.4,.036,z+.9,p.x+p.w/2-.25,.036,z,p.x+p.w/2-1.4,.036,z+.9);
  }
  r.add(lines('vr-hazard-markings',hazards,0xb3a887,.80));
  const pad=new T.Mesh(new T.RingGeometry(4.8,4.92,64),new T.MeshBasicMaterial({color:0x93bdcf,transparent:true,opacity:.72,side:T.DoubleSide,depthWrite:false,toneMapped:false}));
  pad.rotation.x=-Math.PI/2;pad.position.set(-41,.032,0);pad.name='vr-deployment-circle';r.add(pad);
  const ticks:number[]=[];for(let x=-50;x<=50;x+=5)ticks.push(x,.034,7,x,.034,7.7,x,.034,-7,x,.034,-7.7);
  r.add(lines('vr-range-ticks',ticks,0x99c0d1,.85));
  r.add(stamp('VR  /  01',12,3,-41,6),stamp('RANGE  /  02',14,3,25,7),stamp('TRAINING  SECTOR',20,5,-30,-11));
  for(const x of [-50,-40,-30,-20,0,20,30,40,50])r.add(stamp((x<0?'-':'+')+String(Math.abs(x)).padStart(2,'0')+' m',4.8,1.2,x,9));
 }
 setActive(active:boolean){this.root.visible=active;this.scene.background=active?this.bg:this.originalBackground;this.scene.fog=active?this.fog:this.originalFog;}
 syncCity(buildings:readonly {hp:number;max:number}[]){this.buildings.forEach((m,i)=>{const b=buildings[i];if(b)m.visible=b.hp>0;});}
 dispose(){const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>(),textures=new Set<T.Texture>();this.root.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.LineSegments){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){materials.add(m);if('map' in m&&m.map instanceof T.Texture)textures.add(m.map);}}});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());this.root.removeFromParent();}
}
