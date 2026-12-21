import {sample} from './red-span/survey';
import {decks as piers,octagon,places as stations,docks,cover} from './breakwater/geometry';
import {lessonSample} from './hangar-briefing';
import type {CourseId} from './simulator-courses';
import type {SceneScope} from './scene-scope';
import {decodeAssetImage} from './asset-network';
import {CHANNELS,LANES,HQ_X,sectors,FIELD_X,FIELD_Z} from './map';
import {citySites,structureHeight} from './city-layout';
import {roads} from './road-network';
import {HQ_HULL,POST_HULLS,type Outline} from './facility-layout';
import {defenseWalls,repairSites,repairStructures,woodlandGround} from './warfield-layout';
import type {HubTurntables} from './hangar-turntable';
import {blendProjection,targetMix,glassAppearance,type HubMode,type ProjectionMix} from './hangar-modes';
import {HOLO_W as W,HOLO_H as H,FIELD_WINDOW,EMITTER,PROJECTOR_MOUNT,projectorBands,FORCE_LABELS,projectHolo,drillSample,flightDemoPoint,FLIGHT_MODEL_RADIUS,opticalBeam,opticalTilt,opticalInterval,NEUTRAL_TILT,type OpticalTilt,type OpticalMode,type P} from './hangar-projection-layout';
type V=[number,number,number];
const CYAN='#7edee6',BLUE='#74d5ff',ORANGE='#ffb276',WHITE='#ddf8fc';
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(v:number)=>{v=clamp(v);return v*v*(3-2*v);};
const rgba=(color:string,a:number)=>color.startsWith('#')&&color.length===7?color+Math.round(clamp(a)*255).toString(16).padStart(2,'0'):color;
class Relief{
 briefing=false;
 valley=false;chinese=false;
 private terrain:HTMLCanvasElement|null=null;
 private terrainKey='';private terrainArt:Relief|null=null;
 private readonly lightFans=new Map<OpticalMode,{canvas:HTMLCanvasElement;key:string}>();
 tilt:OpticalTilt=NEUTRAL_TILT;
 harbor=false;
 selector=false;
 private get poseKey(){return (this.valley?'valley':this.harbor?'port':'field')+this.tilt.yaw+','+this.tilt.pitch;}
 private mode:OpticalMode='operation';
 private project(x:number,z:number,h=0):P{return projectHolo(x,z,h,this.mode,this.tilt);}
 private readonly model=document.createElement('canvas');
 private readonly mc:CanvasRenderingContext2D;
 constructor(readonly c:CanvasRenderingContext2D){this.model.width=this.model.height=360;this.mc=this.model.getContext('2d')!;}
 path(points:P[],stroke:string,fill?:string,width=1.5,close=false){
  if(!points.length)return;const c=this.c;c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);if(close)c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
 }
 line(a:V,b:V,color:string,width=1.5){this.path([this.project(...a),this.project(...b)],color,undefined,width);}
 rect(x:number,z:number,w:number,d:number,h=0):P[]{return [[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]].map(([a,b])=>this.project(a,b,h));}
 prism(outline:Outline,x:number,z:number,h:number,color:string,base=0,side=0){
  const toWorld=([a,b]:readonly[number,number],y:number):P=>side?this.project(x-side*b,z+side*a,y):this.project(x+a,z+b,y);
  const bottom=outline.map(p=>toWorld(p,base)),top=outline.map(p=>toWorld(p,h+base));
  const faces=outline.map((_,i)=>{const j=(i+1)%outline.length;return {i,j,depth:(bottom[i][1]+bottom[j][1])*.5};}).sort((a,b)=>a.depth-b.depth);
  for(const {i,j} of faces){const shade=bottom[j][0]>bottom[i][0]?.31:.15;this.path([bottom[i],bottom[j],top[j],top[i]],rgba(color,this.briefing ? .32 : .43),rgba(color,this.briefing?shade*1.74:shade),1.1,true);}
  this.path(top,rgba(color,.83),rgba(color,this.briefing ? .64 : .35),1.45,true);
 }
 box(x:number,z:number,w:number,d:number,h:number,color:string,base=0){this.prism([[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]],x,z,h,color,base);}
 ring(x:number,z:number,r:number,h:number,color:string,width=1.5,start=0,end=Math.PI*2){
  const p:P[]=[];for(let i=0;i<=48;i++){const a=start+(end-start)*i/48;p.push(this.project(x+Math.cos(a)*r,z+Math.sin(a)*r,h));}this.path(p,color,undefined,width);
 }
 text(s:string,x:number,y:number,size=18,color=CYAN,align:CanvasTextAlign='left',weight=600){
  const c=this.c;c.fillStyle=color;c.font=weight+' '+size+'px "Arial Narrow",Arial,sans-serif';c.textAlign=align;c.fillText(s,x,y);c.textAlign='left';
 }
 bloom(x:number,y:number,rx:number,ry:number,color:string,a=.28){
  const c=this.c;c.save();c.translate(x,y);c.scale(rx,ry);const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,rgba(color,a));g.addColorStop(.28,rgba(color,a*.48));g.addColorStop(1,rgba(color,0));c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
 }
 point(x:number,z:number,h:number,color:string,r=3){const p=this.project(x,z,h);this.bloom(p[0],p[1],r*3,r*3,color,.45);this.c.fillStyle=color;this.c.beginPath();this.c.arc(p[0],p[1],r,0,Math.PI*2);this.c.fill();}
 // Static industrial housing, aligned to the central console, independent
 // of projection opacity. Dark side faces, inset emitter lens and fasteners.
 housing(){
  const c=this.c,{x,y,lensY}=EMITTER;
  // Network fallback has the same shallow chassis and contact footprint.
  const top:P[]=[[x-55,y-16],[x+55,y-16],[x+73,y-9],[x+60,y-4],[x-60,y-4],[x-73,y-9]];
  this.path([top[5],top[4],[x-60,y],[x-73,y-5]],'#435a68','#192832',1,true);
  this.path([top[4],top[3],[x+60,y],[x-60,y]],'#536876','#263b48',1,true);
  this.path([top[3],top[2],[x+73,y-5],[x+60,y]],'#354c5c','#152632',1,true);
  this.path(top,'#637b89','#354a57',1,true);
  const oval=(yy:number,rx:number,ry:number,fill:string,stroke:string)=>{c.beginPath();c.ellipse(x,yy,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=1;c.stroke();};
  oval(lensY+8,44,8,'#263542','#546b7a');oval(lensY,41,10,'#314754','#8ca1ae');oval(lensY,31,6,'#195d74','#76c7d6');
 }
 // Cached optical scattering volume: low-opacity nested footprints feather
 // the fan's silhouette instead of outlining it with a solid polygon.
 private lightFan(mode:OpticalMode){
  const key=this.poseKey,cached=this.lightFans.get(mode);if(cached?.key===key)return cached.canvas;
  const a=cached?.canvas??document.createElement('canvas');if(!cached){a.width=836;a.height=471;}
  const c=a.getContext('2d')!;c.setTransform(a.width/W,0,0,a.height/H,0,0);c.clearRect(0,0,W,H);
  const b=opticalBeam(mode,this.tilt),col=mode==='simulator'?'#a8e9ff':'#66dfff';
  const cross=(p:P,q:P,r:P)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
  const hull=(points:P[])=>{
   const pts=[...points].sort((p,q)=>p[0]-q[0]||p[1]-q[1]);
   const half=(list:P[])=>{const h:P[]=[];for(const p of list){while(h.length>1&&cross(h[h.length-2],h[h.length-1],p)<=0)h.pop();h.push(p);}h.pop();return h;};
   return [...half(pts),...half([...pts].reverse())];
  };
  const {x,lensY}=EMITTER;
  for(let i=0;i<18;i++){
   const u=i/17,scale=1-u*.84;
   const footprint:P[]=b.footprint.map(p=>[b.center[0]+(p[0]-b.center[0])*scale,b.center[1]+(p[1]-b.center[1])*scale]);
   const w=18-u*9;
   const outline=hull([...footprint,[x-w,lensY],[x+w,lensY]]);
   const g=c.createLinearGradient(x,lensY,x,Math.min(...footprint.map(p=>p[1])));
   const weight=.012+.024*Math.sin(Math.PI*(.12+u*.76));
   g.addColorStop(0,rgba(col,weight*1.75));g.addColorStop(.13,rgba(col,weight*1.18));g.addColorStop(.48,rgba(col,weight*.67));g.addColorStop(.82,rgba(col,weight*.30));g.addColorStop(1,rgba(col,0));
   c.beginPath();c.moveTo(...outline[0]);for(const p of outline.slice(1))c.lineTo(...p);c.closePath();c.fillStyle=g;c.fill();
  }
  this.lightFans.set(mode,{canvas:a,key});return a;
 }
 // Movie-inspired optical hierarchy: contact bounce, lens aperture, diffuse
 // volume, fine depth rays and a restrained shifting energy density.
 emitter(t:number,vr=false){
  const c=this.c,{x,y,lensY}=EMITTER,col=vr?'#a8e9ff':'#66dfff',beam=opticalBeam(this.mode,this.tilt);
  const pulse=.94+.06*Math.sin(t*1.8);
  this.bloom(x,y-7,139,24,col,.17);
  this.bloom(x,y-1,74,9,col,.19);
  this.bloom(x,lensY+15,76,31,col,.10);
  c.save();
  c.globalAlpha*=pulse;c.drawImage(this.lightFan(this.mode),0,0,W,H);
  const [,,nearR,nearL]=beam.corners;
  // Uneven, softly feathered shafts; no hard frame rays or identical bars.
  for(let i=0;i<17;i++){
   const u=(i+.5)/17,jitter=Math.sin(i*3.17)*.012,v=clamp(u+jitter);
   const p:P=vr?beam.footprint[Math.round(24*v)]:[nearL[0]+(nearR[0]-nearL[0])*v,nearL[1]+(nearR[1]-nearL[1])*v];
   const sx=x+(v-.5)*32,sy=lensY+Math.sin(v*Math.PI)*1.8;
   const a=(.025+.033*(.5+.5*Math.sin(i*2.71+t*.65)))*pulse;
   const g=c.createLinearGradient(sx,sy,...p);
   g.addColorStop(0,rgba(col,a*1.9));g.addColorStop(.18,rgba(col,a));g.addColorStop(.73,rgba(col,a*.64));g.addColorStop(1,rgba(col,0));
   c.strokeStyle=g;c.lineCap='round';c.beginPath();c.moveTo(sx,sy);c.lineTo(...p);
   c.lineWidth=5.2;c.globalAlpha*=.45;c.stroke();c.globalAlpha/=.45;c.lineWidth=1.15;c.stroke();
  }
  c.restore();
  // The aperture is an ellipse in the same plane as the illustrated lens.
  // Keep the white core small; blue falloff lights the lip, not the whole device.
  this.bloom(x,lensY,60,24,col,.44*pulse);
  this.bloom(x,lensY-1,32,12,col,.66*pulse);
  this.bloom(x,lensY-1,15,5,WHITE,.79*pulse);
  c.save();
  const aperture=c.createRadialGradient(x,lensY,1,x,lensY,22);
  aperture.addColorStop(0,rgba(WHITE,.78));aperture.addColorStop(.38,rgba(col,.57));aperture.addColorStop(1,rgba(col,0));
  c.translate(x,lensY);c.scale(1,.28);c.translate(-x,-lensY);
  c.fillStyle=aperture;c.fillRect(x-22,lensY-22,44,44);c.restore();
  for(let i=0;i<14;i++){
   const u=(t*.34+i/14)%1,px=x+(beam.center[0]-x)*u+Math.sin(i*2.4+t*.23)*(7+36*u),py=lensY+(beam.center[1]-lensY)*u;
   this.bloom(px,py,2.2,2.8,col,.14*Math.sin(Math.PI*u));
  }
 }

 fieldClip(){const c=this.c;c.beginPath();c.rect(FIELD_WINDOW.left,FIELD_WINDOW.top,FIELD_WINDOW.right-FIELD_WINDOW.left,FIELD_WINDOW.bottom-FIELD_WINDOW.top);c.clip();}
 terrainLayer(){
  const c=this.c,r=FIELD_X-4,d=FIELD_Z-4;
  const hull:Outline=[[-r+5,-d], [r-5,-d],[r,-d+5],[r,d-5],[r-5,d],[-r+5,d],[-r,d-5],[-r,-d+5]];
  this.prism(hull,0,0,0,'#28778a',-3);
  const surface=hull.map(([x,z])=>this.project(x,z,0));
  const g=c.createLinearGradient(0,300,0,615);g.addColorStop(0,'rgba(18,58,77,.65)');g.addColorStop(.55,'rgba(29,84,103,.72)');g.addColorStop(1,'rgba(18,62,87,.60)');
  this.path(hull.map(([x,z])=>this.project(x,z,-3)),'rgba(106,220,250,.48)','rgba(25,109,151,.15)',1.6,true);
  this.path(surface,'#8de7fa',undefined,2.2,true);c.fillStyle=g;c.fill();c.stroke();
  c.save();this.path(surface,'',undefined,1,true);c.clip();
  // Faint geographical subdivisions instead of an all-dominant wire grid.
  for(let x=-r;x<r;x+=8)this.line([x,-d,0],[x,d,0],'rgba(118,210,222,.105)',.8);
  for(let z=-d;z<d;z+=8)this.line([-r,z,0],[r,z,0],'rgba(118,210,222,.105)',.8);
  for(let side of [-1,1]){
   this.path([this.project(side*17,19),this.project(side*44,19),this.project(side*47,38),this.project(side*18,39)],'rgba(91,183,175,.30)','rgba(60,146,135,.18)',1,true);
   for(let z=19;z<39;z+=2.8)for(let x=19;x<45;x+=3.6){
    const px=side*(x+Math.sin(z*7+x*3)*.8),pz=z+Math.cos(x*2+z)*.8;if(!woodlandGround(px,pz))continue;
    const b=this.project(px,pz),a=this.project(px,pz,2.6+Math.sin(x*6+z)*.55);
    this.path([[b[0]-3.8,b[1]],a,[b[0]+3.8,b[1]]],'rgba(115,209,185,.45)','rgba(55,129,121,.50)',.8,true);
   }
  }
  for(const x of CHANNELS){
   this.path(this.rect(x,0,5.5,d*2),'#62b9da','#17506b',1.5,true);
   for(let z=-d+2;z<d;z+=5)this.line([x-1.7,z,0],[x+1.1,z+1.6,0],'rgba(111,210,242,.26)',.8);
  }
  for(const road of roads){
   const points=road.points.map(([x,z])=>this.project(x,z,.15));
   this.path(points,'rgba(10,31,42,.75)',undefined,road.width*4.1);
   this.path(points,road.kind==='track'?'#527d80':'#719da7',undefined,road.width*2.5);
   if(road.kind==='arterial'){c.setLineDash([6,7]);this.path(points,'#a7d9db',undefined,1);c.setLineDash([]);}
  }
  // Only real crossing locations, actual road network and authoritative footprints.
  for(const x of CHANNELS)for(const z of LANES){this.box(x,z,6.7,3.6,.65,'#8cd0dc');this.line([x-3.4,z-1.8,.85],[x+3.4,z-1.8,.85],'#b4e0e8',1.2);}
  for(const s of [...citySites].sort((a,b)=>a.z-b.z)){
   const h=structureHeight(s);this.box(s.x,s.z,s.w,s.d,h,'#6eacbb');
   this.box(s.x,s.z,s.w*.65,s.d*.53,.55,'#83c2cc',h);
   if(s.floors>2)for(let i=1;i<s.floors;i++){const z=s.z+s.d/2;this.line([s.x-s.w*.41,z,i*.88],[s.x+s.w*.41,z,i*.88],'rgba(154,224,230,.47)',.9);}
  }
  for(const w of defenseWalls)this.box(w.x,w.z,w.w,w.d,w.h,'#79aab5');
  for(const w of repairStructures)this.box(w.x,w.z,w.w,w.d,w.h,'#70cdb3');
  for(const p of repairSites){this.ring(p.x,p.z,2.6,.2,'#7ed1b9',1.5);this.line([p.x-1.3,p.z,.4],[p.x+1.3,p.z,.4],'#b3efd7',2);this.line([p.x,p.z-1.3,.4],[p.x,p.z+1.3,.4],'#b3efd7',2);}
  c.restore();
  for(const side of [-1,1]){
   const x=side*HQ_X,col=side<0?BLUE:ORANGE;this.ring(x,0,7.2,.3,rgba(col,.80),2);
   this.prism(HQ_HULL,x,0,4.7,col,0,side);this.prism(HQ_HULL.map(([a,b])=>[a*.56,b*.56] as const),x,0,2.8,col,4.7,side);
  }
  for(let i=0;i<sectors.length;i++){const s=sectors[i];this.ring(0,s.z,5,.3,'#9de3e4',2.2);for(const hull of POST_HULLS[i])this.prism(hull,0,s.z,i===2?3.8:3.1,'#9ed7df');}
  // Bright receiving rim and translucent lower optical layer.
  c.save();c.shadowColor='#45ceff';c.shadowBlur=13;this.path(surface,'rgba(113,224,255,.82)',undefined,2.5,true);c.restore();
  for(const [x,z] of hull){this.line([x,z,-3],[x,z,0],'rgba(146,233,255,.52)',1.4);}
  // Calibrated ticks without covering terrain.
  for(let i=0;i<=16;i++){const x=-r+5+i*(2*r-10)/16;this.line([x,d,0],[x,d+1.7,-.1],'#89ccd9',1);}
 }
 cachedTerrain(){
  if(!this.terrain){this.terrain=document.createElement('canvas');this.terrain.width=1254;this.terrain.height=706;}
  if(this.terrainKey!==this.poseKey){const a=this.terrain,ctx=a.getContext('2d')!;ctx.setTransform(a.width/W,0,0,a.height/H,0,0);ctx.clearRect(0,0,W,H);
   // Reproject actual buildings/terrain at the same pose as animated units.
   const relief=this.terrainArt??(this.terrainArt=new Relief(ctx));relief.briefing=this.briefing;relief.tilt=this.tilt;if(this.valley)relief.redSpanTerrain();else if(this.harbor)relief.harborTerrain();else relief.terrainLayer();this.terrainKey=this.poseKey;}
  this.c.drawImage(this.terrain,0,0,W,H);
 }
 labelAt(s:string,p:P,col:string,sub?:string,dx=0,dy=-16){
  const [x,y]=p,tx=x+dx,ty=y+dy;
  this.path([[x,y],[x,y-6],[tx,ty+4]],rgba(col,.8),undefined,1.1);
  const c=this.c;c.save();c.shadowColor='#061b26';c.shadowBlur=6;this.text(s,tx,ty,23,col,'center',700);
  if(sub)this.text(sub,tx,ty+16,14,'#c1e5e8','center');c.restore();
 }
 formation(x:number,z:number,side:number,col:string){
  const p=this.project(x,z,1.4),q=this.project(x+side*2.1,z,1.4),b=this.project(x,z,0);
  if(this.briefing){
   const [x,y]=p,tip=x-side*6;
   this.path([[tip,y],[x,y-5],[q[0],q[1]-5],[q[0],q[1]+5],[x,y+5]],col,rgba(col,.83),1.2,true);
   this.path([[x-side*2,y-3],[tip,y],[x-side*2,y+3]],WHITE,undefined,1.2);
   return;
  }
  this.path([[p[0],p[1]-3.4],[q[0],q[1]-3.4],[q[0],q[1]+3.4],[p[0],p[1]+3.4]],col,rgba(col,.65),1.15,true);
  this.path([[p[0],p[1]+4],[b[0],b[1]]],rgba(col,.32),undefined,.8);
 }
 // Keep type on the image plane while the anchor follows the relief.
 objective(x:number,z:number,code:string,title:string,col:string,side=0){
  const [px,py]=this.project(x,z,side?7:3.6);
  const y=py-(side?29:19),cx=px+(side?0:36),w=side?35:18;
  this.path([[px,py+3],[cx,y+10]],rgba(col,.85),undefined,1.8);
  if(!side){
   const width=title==='MOTOR POOL'?153:134;
   this.path([[cx,y-14],[cx+width,y-14],[cx+width-8,y+14],[cx,y+14]],'', 'rgba(5,26,40,.88)',1,true);
   this.text(title,cx+23,y+6,17,WHITE);
  }
  const h=side?16:19;
  const outline:P[]=side?[[cx-w+9,y-h],[cx+w-9,y-h],[cx+w,y],[cx+w-9,y+h],[cx-w+9,y+h],[cx-w,y]]
   :[[cx,y-h],[cx+w,y],[cx,y+h],[cx-w,y]];
  this.path(outline,col,'#092738',2,true);
  this.text(code,cx,y+7,side?21:22,col,'center',800);
 }
 forceKey(side:number,col:string){
  const x=side<0?514:1178,y=251;
  this.text(side<0?'BLUE FORCE':'RIVAL FORCE',x-side*24,y,21,col,side<0?'left':'right',800);
  for(let i=0;i<3;i++){
   const u=x-side*6*i;
   this.path([[u,y-14],[u-5,y]],col,undefined,3.3);
  }
  this.path([[x,y+9],[x-side*147,y+9],[x-side*167,y+4]],rgba(col,.64),undefined,1.5);
 }
 // Map units are scaled into the existing projection volume, including its tilt.
 harborTerrain(){
  const k=.655,sea='#5098ba',steel='#88cede';
  const hull=(points:number[][])=>points.map(([x,z])=>[x*k,z*k] as const);
  for(let z=-52;z<=52;z+=8)this.line([-58,z*k,-2],[58,z*k,-2],rgba(sea,.33),1);
  for(let x=-88;x<=88;x+=8)this.line([x*k,-34,-2],[x*k,34,-2],rgba(sea,.3),1);
  for(const p of piers)this.prism(hull(p),0,0,1.7,sea,-1.9);
  for(const s of [-1,1]){
   const col=s<0?BLUE:ORANGE;
   this.prism(HQ_HULL,s*81*k,0,4.6,col,0,s);
   this.box(s*81*k,0,4,4,4,col,4.6);
   for(const n of [-1,1]){
    this.line([s*72*k,0,0],[s*55*k,n*36*k,0],rgba(col,.75),2);
    this.line([s*55*k,n*36*k,0],[0,n*36*k,0],rgba(col,.54),2);
    for(let i=0;i<3;i++)this.box(s*(49+i*4)*k,n*15,2,5,2+i%2,steel);
   }
   // Gantry cranes on the rear quay.
   for(const x of [12,27]){
    const cx=s*x*k;
    for(const dx of [-2,2])this.box(cx+dx,-30,.7,1.5,7,steel);
    this.box(cx,-30,7,1,.7,WHITE,7);
    this.line([cx,-30,8],[cx-s*5,-24,9],WHITE,2);
    this.line([cx-s*5,-24,9],[cx-s*5,-24,5],CYAN);
   }
  }
  for(const {x,z} of cover)this.box(x*k,z*k,3.3,1.6,1.9,steel);
  for(const {x,z} of stations){
   this.box(x*k,z*k,6,5,1.5,CYAN);this.box(x*k,z*k,3,3,2.7,steel,1.5);
  }
  // Paired bridge pylons, deck hangers and two sagging suspension cables.
  for(const z of [30,42]){
   for(const s of [-1,1]){
    this.box(s*14,z*k,1.2,1.2,9,steel);
    this.line([s*14,z*k,9],[s*22,z*k,.5],WHITE);
    this.box(s*14,36*k,1,8,.7,steel,8.5);
   }
   const wire:P[]=[];
   for(let x=-14;x<=14;x++){
    const h=2.4+6.6*(x/14)**2;wire.push(this.project(x,z*k,h));
    if(!(x%2))this.line([x,z*k,0],[x,z*k,h],rgba(CYAN,.72),1);
   }
   this.path(wire,WHITE,undefined,1.6);
  }
  this.prism(hull(octagon),0,0,2.2,'#ffc870',-1.8);
 }
 harborActivity(t:number){
  const k=.655,gold='#ffd58b';
  for(const {x,z} of docks){
   this.c.setLineDash([5,6]);this.line([0,0,0],[x*k,z*k,0],rgba(gold,.55),1.8);this.c.setLineDash([]);
  }
  const dock=docks[Math.floor(t/4)%docks.length],u=smooth((t%4)/3.4);
  this.box(dock.x*k*u,dock.z*k*u,2.8,2,1.2,gold,1);
  for(const s of [-1,1]){
   const col=s<0?BLUE:ORANGE;
   this.objective(s*81*k,0,'HQ','',col,s);
   for(const z of [-36,36])for(let j=0;j<3;j++){
    const x=s*(32-((t*.13+j*.092+(s+z)*.5+50)%1)*29);
    this.formation(x,z*k,s,col);
   }
  }
  for(const {x,z} of stations){
   this.ring(x*k,z*k,4.1,1,WHITE,2);
   const p=this.project(x*k,z*k,4);
   this.labelAt((z<0?'N':'S')+(x<0?'W':'E'),p,WHITE,undefined,0,-15);
  }
  this.ring(0,0,6+1.8*(t%1),.7,gold,2);
  this.objective(0,0,'B','LEVIATHAN',gold);
  const scan=-55+(t*.12%1)*110;
  this.path(this.rect(scan,0,1.7,68,.4),'rgba(164,236,255,.45)','rgba(147,231,255,.14)',1,true);
 }
 // Same metre survey as the flown mission, scaled for the P33 optical table.
 private valleyRows?:number[][];
 private redSpanTerrain(){
  const bank='#64dcff',deck='#ff925f';
  const rows=this.valleyRows??=Array.from({length:33},(_,j)=>Array.from({length:41},(_,i)=>
   Math.max(0,sample((i-20)*33,(j-16)*33-110))*.041));
  const row=(j:number)=>rows[j].map((h,i)=>this.project((i-20)*3,(j-16)*3,h));
  let back=row(0);
  for(let j=1;j<rows.length;j++){
   const front=row(j);
   for(let i=1;i<front.length;i++){
    const h=rows[j][i],slope=h-rows[j-1][i-1];
    const value=Math.round(85+h*8+Math.min(19,slope*8));
    this.path([back[i-1],back[i],front[i],front[i-1]],h<.2?'#358bba55':'#81f6f84d',
     h<.2?'#0b4267':`rgb(19,${value},${value+18})`,.9,true);
   }
   back=front;
  }
  for(let i=0;i<40;i++){
   const a=back[i],b=back[i+1];
   this.path([a,b,[b[0],b[1]+14],[a[0],a[1]+14]],'#6cdeff66','#0c3b53b0',1,true);
  }
  for(const [x,z] of [[-40,-23],[30,7],[21,-36]]){
   for(let i=-1;i<=1;i++)this.box(x+i*3,z,2.4,4,2+Math.cos(i*2),bank,x<0?8:2.6);
  }
  // Suspended span, twin towers and lit cables over the river.
  this.box(0,10,76,3.6,1,deck,2.6);
  for(const z of [8.4,11.6]){
   for(const x of [-11,11])this.box(x,z,1.1,1,10,deck);
   const y=(x:number)=>4+6*(Math.abs(x)<11?(x/11)**2:(22-Math.abs(x))/11);
   for(let x=-22;x<22;x++){
    this.line([x,z,y(x)],[x+1,z,y(x+1)],'#ffbd85',2);
    if(x%2===0)this.line([x,z,3.5],[x,z,y(x)],deck,1);
   }
  }
 }
 private convoy(t:number){
  const c=this.c,col='#94ffda';
  for(let i=0;i<5;i++){
   const x=((t*7+72-i*3.2)%72)-38;
   this.box(x,10,2,1.6,.95,'#fff4cf',3.8);
   this.point(x+1,10,4.8,'#ffdf8e',2.6);
  }
  const zh=this.chinese;
  const sites:[number,number,number,string][]=[
   [-40,-23,9,zh?'雷达高地':'HIGHWATCH'],[21,-36,3,zh?'林谷坠机点':'FALLEN WING'],[30,7,4,zh?'东货站':'EAST FREIGHT']
  ];
  for(const [x,z,h,label] of sites){
   const target=this.project(x,z,h);
   this.ring(x,z,4+.45*Math.sin(3*t),h,col,2);this.point(x,z,h,col,4);
   const y=target[1]-(x===30?37:31);
   this.path([target,[target[0],y+6]],col,undefined,1.5);
   c.save();c.shadowColor='#01131b';c.shadowBlur=5;
   this.text(label,target[0],y,27,WHITE,'center',700);c.restore();
  }
  c.save();c.setLineDash([6,6]);c.lineDashOffset=-t*19;
  for(const [x,z,h] of sites.slice(0,2)){
   c.beginPath();c.moveTo(...this.project(x,z,h));
   c.quadraticCurveTo(...this.project((x+30)/2,z,13),...this.project(30,7,4));
   c.strokeStyle='#b3ffe4d6';c.lineWidth=2;c.stroke();
  }
  c.restore();
 }
 operation(t:number){
  this.mode='operation';const c=this.c;this.emitter(t);c.save();this.fieldClip();
  this.bloom(846,399,440,200,'#3ab8db',.13);
  if(this.valley){
   c.translate(0,88);c.scale(1,.84);
   this.cachedTerrain();this.convoy(t);c.restore();return;
  }
  // The existing bottom mission brief owns the title. Keep only local force identification.
  if(this.briefing){if(!this.selector){this.forceKey(-1,BLUE);this.forceKey(1,ORANGE);}}
  else{this.text('BLUE FORCE',FORCE_LABELS.blueX,FORCE_LABELS.y,FORCE_LABELS.size,BLUE);this.text('RIVAL FORCE',FORCE_LABELS.rivalX,FORCE_LABELS.y,FORCE_LABELS.size,ORANGE,'right');}
  this.cachedTerrain();
  if(this.harbor){this.harborActivity(t);c.restore();return;}
  const scan=-60+120*((t*.12)%1);
  this.path(this.rect(scan,0,1.6,78,.22),'rgba(133,236,248,.44)','rgba(120,223,238,.13)',1,true);
  for(let lane=0;lane<LANES.length;lane++)for(const side of [-1,1]){
   const z=LANES[lane],col=side<0?BLUE:ORANGE,p=(t*.13+lane*.24+(side>0?.14:0))%1,a=side*(48-p*34);
   c.setLineDash([5,8]);this.line([side*46,z,.75],[side*8,z,.75],rgba(col,.42),1.9);c.setLineDash([]);
   for(let i=0;i<3;i++)this.formation(a+side*i*2.9,z,side,col);
   const arrow=this.project(side*9,z,1.3);this.path([[arrow[0]+side*8,arrow[1]-4],[arrow[0],arrow[1]],[arrow[0]+side*8,arrow[1]+4]],rgba(col,.88),undefined,1.8);
   const u=(t*.31+lane*.31)%1,from=side*16,to=-side*5;
   if(u<.75){const p0=this.project(from+(to-from)*u,z,2+Math.sin(u*Math.PI)*7),p1=this.project(from+(to-from)*Math.max(0,u-.1),z,2+Math.sin(Math.max(0,u-.1)*Math.PI)*7);this.path([p1,p0],rgba(col,.78),undefined,1.7);}
   if(u>.74&&u<.95){const p=this.project(to,z,1);this.bloom(p[0],p[1],14,11,col,.5*(1-(u-.74)/.21));this.ring(to,z,1+(u-.74)*9,.2,rgba(col,.65),1.2);}
  }
  // Air support arc over the actual central lane, then optical contact flash.
  const air=(t*.17)%1,trail:P[]=[];
  for(let i=0;i<=22;i++){const u=Math.max(0,air-i*.018);trail.push(this.project(-45+90*u,-10+17*u,4+Math.sin(u*Math.PI)*15));}
  this.path(trail,'rgba(149,234,255,.58)',undefined,1.8);this.point(-45+90*air,-10+17*air,4+Math.sin(air*Math.PI)*15,WHITE,3);
  if(this.briefing){
   for(const side of [-1,1]){
    const col=side<0?BLUE:ORANGE;
    this.ring(side*HQ_X,0,7.5,.5,col,3);
    this.objective(side*HQ_X,0,'HQ','',col,side);
   }
   for(const s of sectors){
    this.ring(0,s.z,5.7,.35,WHITE,2);
    this.objective(0,s.z,s.name,s.title,WHITE);
   }
   c.restore();return;
  }
  for(const side of [-1,1])this.labelAt(side<0?'HQ':'HQ',this.project(side*HQ_X,0,8),side<0?BLUE:ORANGE,side<0?'FRIENDLY':'RIVAL',side*4,-18);
  for(let i=0;i<sectors.length;i++){const s=sectors[i],p=this.project(0,s.z,4);this.labelAt(s.name,p,WHITE,s.title,i===1?24:19,-12);this.ring(0,s.z,5.2+(t*.9%1)*1.8,.4,'rgba(146,232,237,.38)',1);}
  // No redundant captions on the physical sill. The bottom brief is always readable.
  c.restore();
 }
 modelAt(models:HubTurntables|null,index:number,angle:number,x:number,y:number,r:number,t:number){
  if(!models){this.ring(0,0,8,8,WHITE);this.text('FRAME DATA',x,y,15,WHITE,'center');return;}
  const c=this.c,m=this.mc;m.setTransform(1,0,0,1,0,0);m.clearRect(0,0,360,360);
  models.draw(m,index,angle+this.tilt.yaw,180,180,168,true,this.tilt.pitch);
  // Isolate the spectral lines to the actual silhouette; no scanning rectangle.
  m.globalCompositeOperation='source-atop';
  for(let y=0;y<360;y+=8){m.fillStyle='rgba(7,35,48,.25)';m.fillRect(0,y,360,1.6);}
  const sy=(t*65)%360,g=m.createLinearGradient(0,sy-25,0,sy+25);g.addColorStop(0,'rgba(185,250,255,0)');g.addColorStop(.5,'rgba(185,250,255,.45)');g.addColorStop(1,'rgba(185,250,255,0)');m.fillStyle=g;m.fillRect(0,sy-25,360,50);m.globalCompositeOperation='source-over';
  this.bloom(x,y,r*.92,r*.82,'#70d7f3',.12);c.save();c.globalAlpha*=.90;c.drawImage(this.model,x-r,y-r,r*2,r*2);c.restore();
 }
 pod(x:number,z:number,r:number,t:number){
  this.ring(x,z,r,.15,'rgba(159,225,247,.73)',2.2);this.ring(x,z,r+2,.1,'rgba(98,189,217,.37)',1);
  this.ring(x,z,r-2,.18,'rgba(128,205,231,.45)',1);
  for(let i=0;i<12;i++){const a=i*Math.PI/6;this.line([x+Math.cos(a)*(r+1),z+Math.sin(a)*(r+1),.2],[x+Math.cos(a)*(r+2.8),z+Math.sin(a)*(r+2.8),.2],'#8fcad9',1);}
  this.ring(x,z,r+.4,.4,'#d0f6ff',2.5,t*.8,t*.8+.55);
  const p=this.project(x,z);this.bloom(p[0],p[1],r*5,r*2.2,'#6cd9ed',.18);
 }
 target(x:number,z:number,h:number,lock:number){
  const p=this.project(x,z,h),b=this.project(x,z,0),col=lock>.75?'#ffe2aa':'#9bd9eb',r=11+(1-lock)*5;
  this.ring(x,z,3.8,0,'rgba(137,218,234,.57)',1.3);this.path([b,p],rgba(col,.48),undefined,1.2);
  this.path([[p[0],p[1]-r],[p[0]+r,p[1]],[p[0],p[1]+r],[p[0]-r,p[1]]],col,rgba(col,.11),1.8,true);
  if(lock>.75){for(const a of [-1,1])for(const b of [-1,1])this.path([[p[0]+a*20,p[1]+b*12],[p[0]+a*20,p[1]+b*20],[p[0]+a*12,p[1]+b*20]],col,undefined,1.8);}
 }
 // A program keeps its own demonstration after confirmation. Free training
 // cycles through all four on the same optical clock, including ground mode.
 lesson(t:number,models:HubTurntables|null,sample:ReturnType<typeof lessonSample>){
  const {course,kind,u,cycling,fade}=sample;
  this.mode='simulator';const c=this.c;
  this.emitter(t,true);c.save();this.fieldClip();
  const cx=846,ice='#91def3',mint='#84f0d1',gold='#ffbd77';
  this.bloom(cx,450,350,194,'#379fdc',.21);
  this.text((cycling?'SYSTEMS DEMO':'COURSE PREVIEW')+'   /   '+course.number,cx,226,16,ice,'center',700);
  this.text(course.title,cx,260,31,WHITE,'center',800);
  // The circular platform shares the optical footprint of the physical lens.
  this.pod(0,0,39,t*.64);
  for(let i=-4;i<=4;i++){
   const d=i*8,len=Math.sqrt(36*36-d*d);
   this.line([d,-len,0],[d,len,0],'rgba(112,215,255,.16)',1);
   this.line([-len,d,0],[len,d,0],'rgba(112,215,255,.16)',1);
  }
  this.ring(0,0,30,0,'rgba(133,225,248,.42)',1.6);
  for(const phase of [0,Math.PI]){
   const a=phase+t*.28;
   this.ring(0,0,34,.2,'#adf1ff',3,a,a+1.06);
   this.ring(0,0,39,1.4,'rgba(85,197,247,.5)',2,a+.2,a+1.28);
  }
  for(const side of [-1,1]){
   const x=cx+side*335;
   this.path([[x-side*36,315],[x,315],[x,344]],ice,undefined,2);
   this.path([[x-side*36,510],[x,510],[x,481]],ice,undefined,2);
   for(let i=-5;i<=5;i++)this.path([[x,413+10*i],[x-side*(i%5?7:17),413+10*i]],rgba(ice,.56),undefined,1.5);
  }
  c.save();c.globalAlpha*=.4+.6*fade;
  if(kind==='flight'){
   const q=.09+.82*smooth(u),at=(v:number)=>this.project(-44+88*v,6-16*Math.sin(v*Math.PI),12+3*Math.sin(v*Math.PI));
   const path=Array.from({length:49},(_,i)=>at(i/48));
   c.setLineDash([7,7]);this.path(path,rgba(ice,.64),undefined,1.8);c.setLineDash([]);
   for(const v of [.13,.5,.87]){
    const p=at(v),col=q>v?mint:ice;
    c.beginPath();c.ellipse(...p,21,54,-.21,0,Math.PI*2);
    c.strokeStyle=rgba(col,.7);c.lineWidth=2.4;c.stroke();
    this.path([[p[0],p[1]+59],[p[0],p[1]+75]],rgba(col,.7),undefined,2);
   }
   const p=at(q);
   this.path(path.slice(0,Math.floor(q*48)+1),mint,undefined,2.8);
   this.modelAt(models,0,.22+.17*Math.sin(u*Math.PI),...p,157,t);
  }else if(kind==='ground'){
   const p=this.project(-10,6);
   this.ring(-10,6,13,.3,ice,2);
   this.modelAt(models,1,.85+.44*Math.sin(u*Math.PI),p[0],p[1]-108,133,t);
   for(const [x,z] of [[23,-16],[32,8]]){
    this.box(x,z,7,8,4,'#ecab75');this.box(x,z,4,5,2,'#ffcd92',4);
    this.target(x,z,11,smooth(u*2));
   }
  }else if(kind==='lock'){
   const p=this.project(-20,3,15);
   this.modelAt(models,0,.47,p[0],p[1],147,t);
   const targets=[[23,-20,12],[39,0,16],[25,19,8]];
   targets.forEach(([x,z,h],i)=>{
    const lock=smooth((u-.08-i*.09)*4),b=this.project(x,z,h);
    this.target(x,z,h,lock);
    if(lock>0){
     c.setLineDash([5,6]);this.path([[p[0]+93,p[1]+28],b],rgba(lock>.75?gold:ice,lock*.66),undefined,1.6);c.setLineDash([]);
     this.bloom(...b,24,24,gold,lock*.28);
     const progress=clamp((u-.53-i*.065)*4);
     if(progress>0){
      const arc:P[]=[];
      for(let j=0;j<=12;j++){
       const f=Math.max(0,progress-j*.033);
       arc.push([p[0]+(b[0]-p[0])*f,p[1]+(b[1]-p[1])*f-32*Math.sin(Math.PI*f)]);
      }
      this.path(arc,rgba(WHITE,progress<1 ? .84 : 0),undefined,2.1);
      this.bloom(...arc[0],11,11,WHITE,.62);
     }
    }
   });
  }else{
   const q=smooth((u-.08)*1.7),drop=smooth((u-.48)*3.6);
   const p=this.project(-32+43*q,-4,17),b=this.project(11,7);
   this.ring(11,7,13,.4,drop>.9?mint:gold,2.5);
   this.text('B',b[0]+88,b[1]+5,24,drop>.9?mint:gold,'center',800);
   this.modelAt(models,0,.44,p[0],p[1],129,t);
   for(let i=-1;i<2;i++){
    const x=-32+43*q+i*6,z=7+i*2,h=(1-drop)*8;
    this.box(x,z,4.2,5,2.7,mint,h);
    if(drop<1)this.line([x,z,h+3],[x,z,12],rgba(mint,.66),1.6);
   }
  }
  c.restore();
  // Four indexed optical segments indicate the preview, never course completion.
  if(cycling)for(let i=0;i<4;i++){
   const x=cx-80+i*42,on=i+1===Number(course.number);
   this.path([[x,277],[x+34,277]],on?WHITE:rgba(ice,.32),undefined,on?3:1.5);
  }
  c.restore();
 }
 simulator(t:number,models:HubTurntables|null){
  this.mode='simulator';const c=this.c;this.emitter(t,true);c.save();this.fieldClip();
  const d=drillSample(t),u=d.u;this.bloom(846,500,290,170,'#6ad8ed',.14);
  const names=['FLIGHT','MISSILE LOCK','TACTICAL AIRLIFT'];
  this.text('SYSTEMS DEMO   /   0'+(d.index+1),846,229,15,'#9bd0dc','center');
  this.text(names[d.index],846,256,25,WHITE,'center',700);
  for(let i=0;i<3;i++)this.path([[798+i*34,268],[824+i*34,268]],i===d.index?'#c6f5ff':'rgba(110,181,199,.31)',undefined,i===d.index?2.8:1.1);
  // Persistent optical platform; only the demonstration content crossfades.
  this.pod(0,0,31,t);this.pod(0,0,39,t*.7);
  for(let j=-2;j<=2;j++)this.line([j*9,-17,0],[j*9,17,0],'rgba(121,199,220,.13)',1);
  for(let j=-2;j<=2;j++)this.line([-17,j*9,0],[17,j*9,0],'rgba(121,199,220,.13)',1);
  const alpha=.25+.75*d.fade;c.save();c.globalAlpha*=alpha;
  if(d.kind==='flight'){
   const points:P[]=[];for(let i=0;i<=48;i++){const q=i/48;points.push(flightDemoPoint(q,this.tilt));}
   c.setLineDash([6,7]);this.path(points,'#80cbdc',undefined,1.7);c.setLineDash([]);
   for(let i=0;i<4;i++){const q=.17+i*.21,at=flightDemoPoint(q,this.tilt),r=19+i*2;const pass=u>q;
    c.beginPath();c.ellipse(at[0],at[1],r*.62,r,-.20,0,Math.PI*2);c.strokeStyle=pass?'rgba(109,228,191,.72)':'rgba(147,217,240,.44)';c.lineWidth=2;c.stroke();
   }
   const q=.09+.82*smooth(u),p=flightDemoPoint(q,this.tilt);
   const tail:P[]=[];for(let i=0;i<=14;i++){const v=Math.max(0,q-i*.011);tail.push(flightDemoPoint(v,this.tilt));}this.path(tail,'rgba(151,239,255,.72)',undefined,3);
   this.modelAt(models,0,.62+.25*Math.sin(u*Math.PI),p[0],p[1],FLIGHT_MODEL_RADIUS,t);
  }else if(d.kind==='lock'){
   const p=this.project(-20,1,16);this.modelAt(models,0,.65,p[0],p[1],100,t);
   const targets=[[19,-17,12],[33,0,17],[20,16,8]] as const;
   targets.forEach(([x,z,h],i)=>{const lock=smooth((u-.08-i*.10)*4);this.target(x,z,h,lock);
    if(u>.56+i*.065){const v=clamp((u-.56-i*.065)*3.3),b=this.project(x,z,h),pts:P[]=[];for(let j=0;j<=18;j++){const q=Math.max(0,v-j*.034);pts.push([p[0]+(b[0]-p[0])*q,p[1]+(b[1]-p[1])*q-Math.sin(q*Math.PI)*36]);}this.path(pts,'rgba(159,236,255,.83)',undefined,2);const k=pts[0];this.bloom(k[0],k[1],9,9,'#d7faff',.58);if(v>.96)this.bloom(b[0],b[1],22,20,'#ffcc94',.42*(1-u));}
   });
   this.text(u<.56?'ACQUIRING':'SALVO',1000,592,14,'#bde7f2','center');
  }else{
   const land=this.project(3,2,0),p=this.project(-17+20*smooth(u),-6+8*smooth(u),21-10*smooth(u));
   const form=smooth((u-.50)*9);
   if(form<.99){c.save();c.globalAlpha*=1-form;this.modelAt(models,0,.6,p[0],p[1],88,t);c.restore();}
   if(form>.01){c.save();c.globalAlpha*=form;this.modelAt(models,1,.25+Math.sin(t*.6)*.18,land[0],land[1]-57,100,t);c.restore();}
   this.ring(3,2,9,.1,'#b9edff',2);
   for(let i=0;i<3;i++){const q=clamp((u-.28-i*.09)*2.9),x=4+(i-1)*8,z=5+i*3,h=(1-q)*18;if(q>0){this.box(x,z,3.4,4.6,2.3,'#91e5d9',h);if(q<1)this.line([x,z,h+2.5],[x,z,h+8],'rgba(168,233,245,.65)',1.3);}}
   this.path([[land[0]-28,land[1]+11],[land[0]+28,land[1]+11]],'#b7f4ef',undefined,2);
  }
  c.restore();
  c.restore();
 }
}
export class HubProjection{
 private readonly c:CanvasRenderingContext2D;private readonly art:Relief;
 private mode:HubMode='hangar';private from:ProjectionMix=targetMix('hangar');private since=0;
 private course:CourseId='free';
 setCourse(id:CourseId,now:number,reduced:boolean){
  if(this.course===id)return;
  this.course=id;
  if(this.mode==='simulator'){
   this.from=this.sample(now,reduced);this.since=now;this.lastTick=-Infinity;
   this.draw(now,reduced);
  }
 }
 private clear=false;private lastTick=-Infinity;private lastMix='';private tilt=NEUTRAL_TILT;private drawnTilt=NEUTRAL_TILT;
 setTilt(x:number,y:number){this.tilt=opticalTilt(x,y);}private models:HubTurntables|null=null;
 constructor(private canvas:HTMLCanvasElement,private shade:HTMLElement,private root:HTMLElement,scope?:SceneScope){
  canvas.width=1254;canvas.height=706;this.c=canvas.getContext('2d')!;this.art=new Relief(this.c);this.art.briefing=root.dataset.briefing==='c2';
  const hardware=document.getElementById('hub-projector') as HTMLCanvasElement;hardware.width=1254;hardware.height=706;const hc=hardware.getContext('2d',{willReadFrequently:true})!;hc.setTransform(hardware.width/W,0,0,hardware.height/H,0,0);new Relief(hc).housing();hardware.dataset.registration='console-p22-fallback';
  const device=new Image();scope?.image(device);const paintDevice=()=>{if(scope&&!scope.active)return;hc.clearRect(0,0,W,H);const {x,y,lensY}=EMITTER;
   // Soft ambient occlusion and a tight contact shadow seat the housing
   // against the console; preserve the original independent illustration.
   const contact=(yy:number,rx:number,ry:number,alpha:number)=>{hc.save();hc.translate(x,yy);hc.scale(rx,ry);const g=hc.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(3,9,16,'+alpha+')');g.addColorStop(.56,'rgba(3,9,16,'+alpha*.72+')');g.addColorStop(1,'rgba(3,9,16,0)');hc.fillStyle=g;hc.fillRect(-1,-1,2,2);hc.restore();};
   // Match the actual tabletop's narrow front/back span, with contact
   // occlusion confined to that plane. No shadow climbs the rear riser.
   hc.save();hc.beginPath();hc.rect(x-98,PROJECTOR_MOUNT.tableTop,196,PROJECTOR_MOUNT.tableFront-PROJECTOR_MOUNT.tableTop);hc.clip();
   contact(y-7,83,10,.42);contact(y-2,65,4,.78);hc.restore();
   const {width,height,lensOffset}=PROJECTOR_MOUNT;
   // Remap the approved texture by structural bands once at decode time.
   // The upper lens stays legible, the tall cylinder and front skirt
   // become a low-profile embedded fixture, not a leaned-up sprite.
   const mounted=document.createElement('canvas');mounted.width=176;mounted.height=48;
   const mc=mounted.getContext('2d')!;
   for(const band of projectorBands()){
    const sy=band.from*device.naturalHeight/86,sh=(band.to-band.from)*device.naturalHeight/86;
    mc.drawImage(device,0,sy,device.naturalWidth,sh,0,band.top,mounted.width,band.bottom-band.top);
   }
   hc.drawImage(mounted,x-width/2,lensY-lensOffset,width,height);
   // Keep stable registration for existing immutable mirror acceptance.
   hardware.dataset.registration='console-p22';hardware.dataset.mount='flush-tabletop';hardware.dataset.profile='p23-low-profile';

  };device.src=new URL('./hub/projector-p19.webp',document.baseURI).href;void decodeAssetImage(device).then(paintDevice).catch(()=>{hardware.dataset.registration='console-p22-fallback';});
 }
 setModels(models:HubTurntables|null){this.models=models;this.lastTick=-Infinity;}
 changeMap(now:number,reduced:boolean){
  this.lastTick=-Infinity;this.draw(now,reduced);
  if(!reduced)this.canvas.animate([{opacity:.32},{opacity:1}],{duration:290,easing:'ease-out'});
 }
 select(mode:HubMode,now:number,reduced:boolean){
  if(mode!==this.mode){this.from=this.sample(now,reduced);this.mode=mode;this.since=now;this.lastTick=-Infinity;}
  this.draw(now,reduced);
 }
 get drill(){return this.canvas.dataset.drill??'none';}
 sample(now:number,reduced:boolean){return blendProjection(this.from,this.mode,now-this.since,reduced);}
 draw(now:number,reduced:boolean){
  // With the projector fully retracted the glass stays clear. Avoid setting
  // inherited CSS variables on the entire bridge on every display tick.
  if(this.mode==='hangar'&&this.lastMix==='0.000,0.000'&&this.clear&&now-this.since>=640){
   this.drawnTilt=reduced?NEUTRAL_TILT:this.tilt;
   return;
  }
  const m=this.sample(now,reduced),c=this.c,t=reduced?2.8:Math.max(0,(now-this.since)/1000);
  this.clear=m.glass===0;
  // A settled projection still animates. Its glass and inherited light
  // values are constant, so avoid touching the whole HUD on each frame.
  const transition=now-this.since<640&&!reduced;
  const mix=m.operation.toFixed(3)+','+m.simulator.toFixed(3);
  if(!this.art.briefing||this.canvas.dataset.projection!==this.mode||this.canvas.dataset.mix!==mix||transition){
   const glass=glassAppearance(m.glass);
   this.shade.style.opacity=String(glass.shade);
   this.root.style.setProperty('--glass-reflection-opacity',String(glass.reflection));
   this.root.style.setProperty('--projection-light',String(Math.max(m.operation,m.simulator)));
   this.root.dataset.glass=m.glass>.995?'dark':m.glass<.005?'clear':'transition';
   this.canvas.dataset.projection=this.mode;this.canvas.dataset.opticalStage='console-p19';
   this.canvas.dataset.mix=mix;
  }
  const nextTilt=reduced?NEUTRAL_TILT:this.tilt;
  const mixKey=this.canvas.dataset.mix!,poseChanged=nextTilt.yaw!==this.drawnTilt.yaw||nextTilt.pitch!==this.drawnTilt.pitch;
  const empty=mixKey==='0.000,0.000'&&this.lastMix===mixKey;
  // Animated C2 previews stay at 30 Hz. Legacy optics idle at 15 Hz.
  if(empty){this.drawnTilt=nextTilt;return;}
  if(reduced&&mixKey===this.lastMix&&!poseChanged&&Number.isFinite(this.lastTick))return;
  // The editor dims and covers the moving preview. Restore full rate on close.
  const covered=this.root.dataset.deck==='open'||this.root.dataset.coursePanel==='open';
  const interval=transition?1000/30:this.art.briefing?1000/(covered?12:30):opticalInterval(nextTilt,this.drawnTilt);
  if(!reduced&&now-this.lastTick+1.5<interval)return;
  this.lastTick=now;this.lastMix=mixKey;this.drawnTilt=nextTilt;
  this.art.tilt=nextTilt;
  this.art.selector=!!this.root.dataset.battlefield;
  this.art.harbor=this.root.dataset.battlefield==='breakwater';
  this.art.valley=this.root.dataset.wayfarer==='true';this.art.chinese=this.root.lang==='zh';
  this.canvas.dataset.battlefield=this.art.valley?'lifeline':this.art.harbor?'breakwater':'frontline';
  this.canvas.dataset.opticalFrames=String(Number(this.canvas.dataset.opticalFrames??0)+1);
  this.canvas.dataset.opticalTilt=this.art.tilt.yaw.toFixed(4)+','+this.art.tilt.pitch.toFixed(4);
  const lesson=this.art.briefing&&m.simulator>0?lessonSample(this.course,t):null;
  this.canvas.dataset.drill=this.mode==='simulator'?(lesson?.kind??drillSample(t).kind):'none';
  c.setTransform(this.canvas.width/W,0,0,this.canvas.height/H,0,0);c.clearRect(0,0,W,H);
  // A central volumetric drawing, no opaque screen surface. UI planes remain above it.
  for(const mode of ['operation','simulator'] as const){
   const a=clamp(m[mode]);if(a<.002)continue;
   c.save();c.globalAlpha=a;
   if(mode==='operation')this.art.operation(t);else if(lesson)this.art.lesson(t,this.models,lesson);else this.art.simulator(t,this.models);
   c.restore();
  }
 }
}
