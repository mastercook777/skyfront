import {CHANNELS,LANES,HQ_X,sectors,FIELD_X,FIELD_Z} from './map';
import {citySites,structureHeight} from './city-layout';
import {roads} from './road-network';
import {HQ_HULL,POST_HULLS,type Outline} from './facility-layout';
import {defenseWalls,repairSites,repairStructures,woodlandGround} from './warfield-layout';
import type {HubTurntables} from './hangar-turntable';
import {blendProjection,targetMix,type HubMode,type ProjectionMix} from './hangar-modes';
import {HOLO_W as W,HOLO_H as H,FIELD_WINDOW,EMITTER,projectHolo,drillSample,flightDemoPoint,FLIGHT_MODEL_RADIUS,opticalBeam,type OpticalMode,type P} from './hangar-projection-layout';
type V=[number,number,number];
const CYAN='#7edee6',BLUE='#74d5ff',ORANGE='#ffb276',WHITE='#ddf8fc';
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(v:number)=>{v=clamp(v);return v*v*(3-2*v);};
const rgba=(color:string,a:number)=>color.startsWith('#')&&color.length===7?color+Math.round(clamp(a)*255).toString(16).padStart(2,'0'):color;
class Relief{
 private terrain:HTMLCanvasElement|null=null;
 private mode:OpticalMode='operation';
 private project(x:number,z:number,h=0):P{return projectHolo(x,z,h,this.mode);}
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
  for(const {i,j} of faces){const shade=bottom[j][0]>bottom[i][0]?.31:.15;this.path([bottom[i],bottom[j],top[j],top[i]],rgba(color,.43),rgba(color,shade),1.1,true);}
  this.path(top,rgba(color,.83),rgba(color,.35),1.45,true);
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
 title(kicker:string,title:string){
  this.text(kicker,525,223,14,'#9bd0dc');this.text(title,525,250,25,WHITE);
  this.path([[525,261],[715,261],[735,250]],'rgba(127,224,236,.56)',undefined,1.3);
  for(let i=0;i<3;i++)this.path([[1197-i*10,218],[1191-i*10,229]],'#80cbd8',undefined,1.4);
 }
 // This is the only effect allowed outside the optical field: a registered
 // projector on the blank central console surface, with localized spill.
 emitter(t:number,vr=false){
  const c=this.c,{x,y}=EMITTER,col=vr?'#b8eaff':'#71d7e5',beam=opticalBeam(this.mode);
  this.bloom(x,y,165,29,col,.25);
  const l=c.createLinearGradient(...beam.origin,...beam.center);l.addColorStop(0,rgba(col,.25));l.addColorStop(.48,rgba(col,.09));l.addColorStop(1,rgba(col,0));
  this.path([[x-27,y-10],beam.left,beam.right,[x+27,y-10]],'',undefined,1,true);
  c.fillStyle=l;c.fill();
  this.path([[x-22,y-10],beam.left],rgba(col,.16),undefined,1);
  this.path([[x+22,y-10],beam.right],rgba(col,.16),undefined,1);
  this.bloom(beam.center[0],beam.center[1],vr?102:155,19,col,.13);
  this.path([[x-75,y-4],[x-52,y-18],[x+51,y-18],[x+77,y-4],[x+53,y+11],[x-54,y+11]],'#567d87','#102633',1.4,true);
  this.path([[x-48,y-4],[x-34,y-11],[x+35,y-11],[x+49,y-4],[x+35,y+3],[x-35,y+3]],rgba(col,.90),'#24576a',1.6,true);
  this.bloom(x,y-5,87,17,col,.55+.08*Math.sin(t*2));
  this.path([[x-28,y-5],[x+28,y-5]],WHITE,undefined,2.5);
  for(let i=0;i<12;i++){const u=(t*.28+i/12)%1,px=x+(beam.center[0]-x)*u+Math.sin(i*2.4+t*.35)*(12+60*u),py=y-10+(beam.center[1]-y+10)*u;this.c.fillStyle=rgba(col,(1-u)*.38);this.c.fillRect(px,py,1.4,2.8);}
 }
 fieldClip(){const c=this.c;c.beginPath();c.rect(FIELD_WINDOW.left,FIELD_WINDOW.top,FIELD_WINDOW.right-FIELD_WINDOW.left,FIELD_WINDOW.bottom-FIELD_WINDOW.top);c.clip();}
 terrainLayer(){
  const c=this.c,r=FIELD_X-4,d=FIELD_Z-4;
  const hull:Outline=[[-r+5,-d], [r-5,-d],[r,-d+5],[r,d-5],[r-5,d],[-r+5,d],[-r,d-5],[-r,-d+5]];
  this.prism(hull,0,0,0,'#28778a',-3);
  const surface=hull.map(([x,z])=>this.project(x,z,0));
  const g=c.createLinearGradient(0,300,0,570);g.addColorStop(0,'#153b4a');g.addColorStop(.55,'#20505b');g.addColorStop(1,'#163b48');
  this.path(surface,'#89dfe7',undefined,2,true);c.fillStyle=g;c.fill();c.stroke();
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
  // Register the layered lip and small calibrated ticks without covering terrain.
  for(let i=0;i<=16;i++){const x=-r+5+i*(2*r-10)/16;this.line([x,d,0],[x,d+1.7,-.1],'#89ccd9',1);}
 }
 cachedTerrain(){
  if(!this.terrain){const a=document.createElement('canvas');a.width=1254;a.height=706;const ctx=a.getContext('2d')!;ctx.setTransform(a.width/W,0,0,a.height/H,0,0);new Relief(ctx).terrainLayer();this.terrain=a;}
  this.c.drawImage(this.terrain,0,0,W,H);
 }
 labelAt(s:string,p:P,col:string,sub?:string,dx=0,dy=-16){
  const [x,y]=p,tx=x+dx,ty=y+dy;
  this.path([[x,y],[x,y-6],[tx,ty+4]],rgba(col,.8),undefined,1.1);
  const c=this.c;c.save();c.shadowColor='#061b26';c.shadowBlur=6;this.text(s,tx,ty,20,col,'center',700);
  if(sub)this.text(sub,tx,ty+15,12,'#c1e5e8','center');c.restore();
 }
 formation(x:number,z:number,side:number,col:string){
  const p=this.project(x,z,1.4),q=this.project(x+side*2.1,z,1.4),b=this.project(x,z,0);
  this.path([[p[0],p[1]-3.4],[q[0],q[1]-3.4],[q[0],q[1]+3.4],[p[0],p[1]+3.4]],col,rgba(col,.65),1.15,true);
  this.path([[p[0],p[1]+4],[b[0],b[1]]],rgba(col,.32),undefined,.8);
 }
 operation(t:number){
  this.mode='operation';const c=this.c;this.emitter(t);c.save();this.fieldClip();
  this.bloom(850,430,360,190,'#3ab8db',.10);
  this.title('MISSION PREVIEW  /  01','FRONTLINE SKIRMISH');
  this.text('●  BLUE FORCE',1188,245,14,BLUE,'right');this.text('●  RIVAL FORCE',1188,264,14,ORANGE,'right');
  this.cachedTerrain();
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
  for(const side of [-1,1])this.labelAt(side<0?'HQ':'HQ',this.project(side*HQ_X,0,8),side<0?BLUE:ORANGE,side<0?'FRIENDLY':'RIVAL',side*4,-18);
  for(let i=0;i<sectors.length;i++){const s=sectors[i],p=this.project(0,s.z,4);this.labelAt(s.name,p,WHITE,s.title,i===1?24:19,-12);this.ring(0,s.z,5.2+(t*.9%1)*1.8,.4,'rgba(146,232,237,.38)',1);}
  this.text('N',1190,312,12,'#9fd4dc','center');this.path([[1190,317],[1190,338]],'#87bcc9',undefined,1.5);this.path([[1185,324],[1190,317],[1195,324]],'#b0e2e8',undefined,1.5);
  this.text('CAPTURE  A / B / C',535,598,15,'#a9e6ec');this.text('THEN ASSAULT ENEMY HQ',1190,598,15,'#b9dfe7','right');
  c.restore();
 }
 modelAt(models:HubTurntables|null,index:number,angle:number,x:number,y:number,r:number,t:number){
  if(!models){this.ring(0,0,8,8,WHITE);this.text('FRAME DATA',x,y,15,WHITE,'center');return;}
  const c=this.c,m=this.mc;m.setTransform(1,0,0,1,0,0);m.clearRect(0,0,360,360);
  models.draw(m,index,angle,180,180,168,true);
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
 simulator(t:number,models:HubTurntables|null){
  this.mode='simulator';const c=this.c;this.emitter(t,true);c.save();this.fieldClip();this.title('FREE PRACTICE  /  SYSTEMS DEMO','COMBAT SIMULATOR');
  const d=drillSample(t),u=d.u;this.bloom(865,435,350,185,'#6ad8ed',.09);
  const names=['FLIGHT','MISSILE LOCK','TACTICAL AIRLIFT'];for(let i=0;i<3;i++){const x=535+i*213,active=i===d.index;
   this.path([[x,282],[x+173,282]],active?'#c6f5ff':'rgba(110,181,199,.31)',undefined,active?2.8:1.1);
   this.text('0'+(i+1),x,300,12,active?WHITE:'#78a1b1');this.text(names[i],x+23,300,15,active?WHITE:'#78a1b1');
  }
  // Circular optical staging, distinct from the rectangular operation relief.
  const alpha=.25+.75*d.fade;c.save();c.globalAlpha*=alpha;
  this.pod(0,23,22,t);this.pod(0,23,29,t*.7);
  for(let j=-2;j<=2;j++)this.line([j*12,4,0],[j*12,39,0],'rgba(121,199,220,.17)',1);
  for(let j=0;j<4;j++)this.line([-26,6+j*10,0],[26,6+j*10,0],'rgba(121,199,220,.17)',1);
  if(d.kind==='flight'){
   const points:P[]=[];for(let i=0;i<=48;i++){const q=i/48;points.push(flightDemoPoint(q));}
   c.setLineDash([6,7]);this.path(points,'#80cbdc',undefined,1.7);c.setLineDash([]);
   for(let i=0;i<4;i++){const q=.17+i*.21,at=flightDemoPoint(q),r=19+i*2;const pass=u>q;
    c.beginPath();c.ellipse(at[0],at[1],r*.62,r,-.20,0,Math.PI*2);c.strokeStyle=pass?'rgba(109,228,191,.72)':'rgba(147,217,240,.44)';c.lineWidth=2;c.stroke();
   }
   const q=.09+.82*smooth(u),p=flightDemoPoint(q);
   const tail:P[]=[];for(let i=0;i<=14;i++){const v=Math.max(0,q-i*.011);tail.push(flightDemoPoint(v));}this.path(tail,'rgba(151,239,255,.72)',undefined,3);
   this.modelAt(models,0,.62+.25*Math.sin(u*Math.PI),p[0],p[1],FLIGHT_MODEL_RADIUS,t);this.text('FLIGHT PATH',535,563,16,WHITE);
  }else if(d.kind==='lock'){
   const p=this.project(-28,15,10);this.modelAt(models,0,.65,p[0],p[1],100,t);
   const targets=[[28,-16,10],[45,3,15],[26,23,7]] as const;
   targets.forEach(([x,z,h],i)=>{const lock=smooth((u-.08-i*.10)*4);this.target(x,z,h,lock);
    if(u>.56+i*.065){const v=clamp((u-.56-i*.065)*3.3),b=this.project(x,z,h),pts:P[]=[];for(let j=0;j<=18;j++){const q=Math.max(0,v-j*.034);pts.push([p[0]+(b[0]-p[0])*q,p[1]+(b[1]-p[1])*q-Math.sin(q*Math.PI)*36]);}this.path(pts,'rgba(159,236,255,.83)',undefined,2);const k=pts[0];this.bloom(k[0],k[1],9,9,'#d7faff',.58);if(v>.96)this.bloom(b[0],b[1],22,20,'#ffcc94',.42*(1-u));}
   });
   this.text(u<.56?'ACQUIRE TARGETS':'SALVO PREVIEW',535,563,16,WHITE);
  }else{
   const land=this.project(11,14,0),p=this.project(-17+28*smooth(u),12+4*smooth(u),12-5*smooth(u));
   const form=smooth((u-.50)*9);
   if(form<.99){c.save();c.globalAlpha*=1-form;this.modelAt(models,0,.6,p[0],p[1],88,t);c.restore();}
   if(form>.01){c.save();c.globalAlpha*=form;this.modelAt(models,1,.25+Math.sin(t*.6)*.18,land[0],land[1]-57,100,t);c.restore();}
   this.ring(11,14,9,.1,'#b9edff',2);
   for(let i=0;i<3;i++){const q=clamp((u-.28-i*.09)*2.9),x=8+(i-1)*8,z=15+i*3,h=(1-q)*18;if(q>0){this.box(x,z,3.4,4.6,2.3,'#91e5d9',h);if(q<1)this.line([x,z,h+2.5],[x,z,h+8],'rgba(168,233,245,.65)',1.3);}}
   this.path([[land[0]-28,land[1]+11],[land[0]+28,land[1]+11]],'#b7f4ef',undefined,2);this.text(u<.5?'CARGO RELEASE':'GROUND FORM',535,563,16,WHITE);
  }
  c.restore();
  this.text('DEMONSTRATION ONLY',1190,582,14,'#a6cdd8','right');this.text('ENTER SIM TO PRACTICE',535,582,14,'#a6cdd8');c.restore();
 }
}
export class HubProjection{
 private readonly c:CanvasRenderingContext2D;private readonly art:Relief;
 private mode:HubMode='hangar';private from:ProjectionMix=targetMix('hangar');private since=0;
 private lastTick=-1;private lastMix='';private models:HubTurntables|null=null;
 constructor(private canvas:HTMLCanvasElement,private shade:HTMLElement,private root:HTMLElement){
  canvas.width=1254;canvas.height=706;this.c=canvas.getContext('2d')!;this.art=new Relief(this.c);
 }
 setModels(models:HubTurntables|null){this.models=models;this.lastTick=-1;}
 select(mode:HubMode,now:number,reduced:boolean){
  if(mode!==this.mode){this.from=this.sample(now,reduced);this.mode=mode;this.since=now;this.lastTick=-1;}
  this.draw(now,reduced);
 }
 get drill(){return this.canvas.dataset.drill??'none';}
 sample(now:number,reduced:boolean){return blendProjection(this.from,this.mode,now-this.since,reduced);}
 draw(now:number,reduced:boolean){
  const m=this.sample(now,reduced),c=this.c,t=reduced?2.8:Math.max(0,(now-this.since)/1000);
  this.shade.style.opacity=String(m.glass);
  this.root.style.setProperty('--projection-light',String(Math.max(m.operation,m.simulator)));
  this.root.dataset.glass=m.glass>.995?'dark':m.glass<.005?'clear':'transition';
  this.canvas.dataset.projection=this.mode;
  this.canvas.dataset.mix=m.operation.toFixed(3)+','+m.simulator.toFixed(3);
  const tick=reduced?0:Math.floor(now/66.7),transition=now-this.since<640&&!reduced;
  const mixKey=this.canvas.dataset.mix!;if(!transition&&(tick===this.lastTick&&mixKey===this.lastMix||mixKey==='0.000,0.000'&&this.lastMix===mixKey))return;this.lastTick=tick;this.lastMix=mixKey;
  this.canvas.dataset.drill=this.mode==='simulator'?drillSample(t).kind:'none';
  c.setTransform(this.canvas.width/W,0,0,this.canvas.height/H,0,0);c.clearRect(0,0,W,H);
  // A central volumetric drawing, no opaque screen surface. UI planes remain above it.
  for(const mode of ['operation','simulator'] as const){
   const a=clamp(m[mode]);if(a<.002)continue;
   c.save();c.globalAlpha=a;
   if(mode==='operation')this.art.operation(t);else this.art.simulator(t,this.models);
   c.restore();
  }
 }
}
