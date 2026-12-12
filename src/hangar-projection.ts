import {CHANNELS,LANES,HQ_X,sectors,FIELD_X,FIELD_Z} from './map';
import {citySites,structureHeight} from './city-layout';
import type {HubTurntables} from './hangar-turntable';
import {blendProjection,targetMix,type HubMode,type ProjectionMix} from './hangar-modes';
type P=[number,number];
type V=[number,number,number];
const W=1672,H=941;
const CYAN='#8beaf0',BLUE='#67cbff',ORANGE='#ffad71',WHITE='#d8f5ff';
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
// Oblique, slightly convergent perspective in cabin reference coordinates. x/z
// are actual battlefield coordinates, height is independent of the map plane.
export function projectHolo(x:number,z:number,h=0):P{
 const depth=1+z*.0035;
 return [846+(x*5.15+z*1.55)/depth,467+(z*3.15+x*.36-h*6.3)/depth];
}
class Relief{
 constructor(readonly c:CanvasRenderingContext2D){}
 path(points:P[],stroke:string,fill?:string,width=1.5,close=false){
  if(!points.length)return;const c=this.c;c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);if(close)c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
 }
 line(a:V,b:V,color:string,width=1.5){this.path([projectHolo(...a),projectHolo(...b)],color,undefined,width);}
 rect(x:number,z:number,w:number,d:number,h=0):P[]{return [[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]].map(([a,b])=>projectHolo(a,b,h));}
 box(x:number,z:number,w:number,d:number,h:number,color:string,fill:string){
  const b=this.rect(x,z,w,d),t=this.rect(x,z,w,d,h);
  this.path([b[3],b[2],t[2],t[3]],color,fill,1.25,true);
  this.path([b[1],b[2],t[2],t[1]],color,'rgba(25,115,137,.29)',1.25,true);
  this.path(t,color,'rgba(106,216,233,.14)',1.45,true);
 }
 ring(x:number,z:number,r:number,h:number,color:string,width=1.5){
  const p:P[]=[];for(let i=0;i<=40;i++){const a=i/40*Math.PI*2;p.push(projectHolo(x+Math.cos(a)*r,z+Math.sin(a)*r,h));}this.path(p,color,undefined,width);
 }
 text(s:string,x:number,y:number,size=18,color=CYAN,align:CanvasTextAlign='left'){
  const c=this.c;c.fillStyle=color;c.font='600 '+size+'px "Arial Narrow",Arial,sans-serif';c.textAlign=align;c.fillText(s,x,y);c.textAlign='left';
 }
 point(x:number,z:number,h:number,color:string,r=3){
  const c=this.c,p=projectHolo(x,z,h);c.fillStyle=color;c.beginPath();c.arc(p[0],p[1],r,0,Math.PI*2);c.fill();
 }
 base(t:number,vr=false){
  const c=this.c,r=vr?59:FIELD_X-4,d=vr?35:FIELD_Z-4;
  // Layered floating slab, not a filled HUD rectangle.
  this.path(this.rect(0,0,r*2,d*2,-3),'rgba(69,184,211,.38)','rgba(15,66,91,.17)',2,true);
  for(const [x,z] of [[-r,-d],[r,-d],[r,d],[-r,d]])this.line([x,z,-3],[x,z,0],'rgba(114,231,243,.55)');
  this.path(this.rect(0,0,r*2,d*2),'rgba(147,241,247,.92)','rgba(24,106,129,.22)',2.4,true);
  for(let x=-r+4;x<r;x+=8)this.line([x,-d,0],[x,d,0],'rgba(109,209,228,.22)',1);
  for(let z=-d+4;z<d;z+=8)this.line([-r,z,0],[r,z,0],'rgba(109,209,228,.22)',1);
  const scan=-d+2*d*((t*.17)%1);this.path(this.rect(0,scan,r*2,2,0),'rgba(123,245,245,.38)','rgba(124,227,236,.13)',1,true);
  // Emission pools and a few light rays originate at the forward sill.
  for(const [x,z] of [[-42,33],[42,33]]){
   const p=projectHolo(x,z,-3),floor:P=[p[0],p[1]+63];
   c.save();c.translate(floor[0],floor[1]);c.scale(1,.28);const glow=c.createRadialGradient(0,0,0,0,0,64);glow.addColorStop(0,'rgba(103,229,253,.52)');glow.addColorStop(1,'rgba(103,229,253,0)');c.fillStyle=glow;c.fillRect(-64,-64,128,128);c.restore();
   this.path([[floor[0]-10,floor[1]],[p[0]-65,p[1]-65],[p[0]+65,p[1]-65],[floor[0]+10,floor[1]]],'rgba(116,222,239,.12)','rgba(75,190,223,.055)',1,true);
   this.path([[floor[0]-21,floor[1]],[floor[0]+21,floor[1]]],'rgba(153,245,255,.8)',undefined,2);
  }
 }
 operation(t:number){
  const c=this.c;this.base(t);
  this.text('TACTICAL RELIEF',574,240,25,WHITE);this.text('FRONTLINE  /  MISSION PREVIEW',574,264,16,'#9bc9db');
  this.path([[574,276],[739,276],[755,260]],'rgba(124,229,241,.6)',undefined,1.6);
  for(const x of CHANNELS){
   this.path(this.rect(x,0,5.5,78),'rgba(82,186,234,.52)','rgba(52,137,211,.32)',1.6,true);
  }
  for(const z of LANES){
   this.path(this.rect(0,z,120,3.3,.3),'rgba(127,229,240,.42)','rgba(137,220,231,.09)',1.2,true);
   for(const x of CHANNELS)this.box(x,z,6.4,3.7,.7,'#b1e9ed','rgba(58,123,145,.36)');
  }
  const cities=[...citySites].sort((a,b)=>a.z-b.z);
  for(const s of cities)this.box(s.x,s.z,s.w,s.d,structureHeight(s),'rgba(111,216,232,.68)','rgba(42,112,141,.46)');
  for(const z of [20,27,34])for(const side of [-1,1])for(let i=0;i<4;i++){
   const x=side*(20+i*7),p=projectHolo(x,z+Math.sin(i*2)*2,0),tip=projectHolo(x,z+Math.sin(i*2)*2,2.6);
   this.path([[p[0]-4,p[1]],tip,[p[0]+4,p[1]]],'rgba(96,197,187,.40)','rgba(52,132,133,.22)',1,true);
  }
  for(const side of [-1,1]){
   const x=side*HQ_X,col=side<0?BLUE:ORANGE;
   this.ring(x,0,6.5,.4,col,2.4);this.box(x,0,8,9,5.2,col,side<0?'rgba(48,155,230,.34)':'rgba(194,96,46,.32)');this.box(x,0,3.8,4.2,8,col,'rgba(121,190,215,.18)');
   const p=projectHolo(x,0,10);this.text(side<0?'BLUE HQ':'RIVAL HQ',p[0],p[1]-5,17,col,'center');
  }
  for(const s of sectors){
   this.ring(0,s.z,5.5,.4,CYAN,2.3);this.box(0,s.z,6,5.3,2.9,CYAN,'rgba(37,151,175,.38)');
   const p=projectHolo(0,s.z,6.6);this.text(s.name,p[0],p[1],24,WHITE,'center');this.text(s.title,p[0],p[1]+17,12,'#b0e8ec','center');
  }
  // Moving preview formations follow the actual crossing lanes. No simulated live stats.
  for(let lane=0;lane<LANES.length;lane++){
   const z=LANES[lane];for(const side of [-1,1]){
    const col=side<0?BLUE:ORANGE;
    const a=side*(47-(t*4+lane*7)%34);
    const b=side*9;
    c.setLineDash([7,9]);this.line([side*48,z,1.1],[b,z,1.1],side<0?'rgba(103,203,255,.52)':'rgba(255,173,113,.48)',1.9);c.setLineDash([]);
    for(let i=0;i<3;i++){const x=a+side*i*4;const q=projectHolo(x,z,1.8),back=projectHolo(x+side*2.7,z,1.8);
     this.path([[q[0],q[1]-4],[back[0],back[1]-4],[back[0],back[1]+4],[q[0],q[1]+4]],col,side<0?'rgba(67,180,241,.45)':'rgba(232,125,72,.45)',1.5,true);}
   }
  }
  for(let i=0;i<2;i++){
   const p=(t*.23+i*.5)%1,z=LANES[i],x=-25+50*p,y=3+Math.sin(p*Math.PI)*18;
   const trail:P[]=[];for(let j=0;j<14;j++){const q=Math.max(0,p-j*.014);trail.push(projectHolo(-25+50*q,z,3+Math.sin(q*Math.PI)*18));}this.path(trail,'rgba(180,239,255,.64)',undefined,2);this.point(x,z,y,WHITE,3.6);
  }
  const q=projectHolo(0,0,-1);this.text('A / B / C  ·  SECURE THE OUTPOSTS',q[0],649,16,'#9ddce8','center');
 }
 simulator(t:number,models:HubTurntables|null){
  const c=this.c;this.base(t,true);
  this.text('VIRTUAL TRAINING',574,240,25,WHITE);this.text('FREE PRACTICE  /  SYSTEMS PREVIEW',574,264,16,'#b8d6e7');
  this.path([[574,276],[739,276],[755,260]],'rgba(152,224,244,.65)',undefined,1.6);
  // Flight corridor on the left, ground weapons/airlift range on the right.
  for(let i=0;i<4;i++){
   const z=-25+i*15,x=-34+i*5,h=12+i%2*3,center=projectHolo(x,z,h),r=23+i*2;
   c.strokeStyle='rgba(174,238,255,.54)';c.lineWidth=2;c.beginPath();c.ellipse(center[0],center[1],r,r*1.1,-.20,0,Math.PI*2);c.stroke();
   c.strokeStyle='rgba(99,191,223,.35)';c.beginPath();c.ellipse(center[0],center[1],r+5,r*1.1+5,-.20,0,Math.PI*2);c.stroke();
  }
  const trail:P[]=[];for(let i=0;i<=48;i++){const u=i/48;trail.push(projectHolo(-36+16*u,-28+56*u,12+4*Math.sin(u*Math.PI)));}c.setLineDash([6,8]);this.path(trail,'#a7dce9',undefined,2);c.setLineDash([]);
  const u=(t*.14)%1;this.point(-36+16*u,-28+56*u,12+4*Math.sin(u*Math.PI),WHITE,4);
  this.ring(24,4,15,.2,'rgba(179,230,251,.68)',2);this.ring(24,4,11,.2,'rgba(105,194,222,.45)',1.5);
  this.line([24,-11,0],[24,19,0],'rgba(126,212,234,.42)');this.line([9,4,0],[39,4,0],'rgba(126,212,234,.42)');
  const fighter=projectHolo(-27,1,20),mech=projectHolo(23,5,16);
  if(models){models.draw(c,0,t*.26,fighter[0],fighter[1],91);models.draw(c,1,-t*.27,mech[0],mech[1],108);}
  else{this.ring(-27,1,10,3,WHITE);this.ring(23,5,10,3,WHITE);this.text('FRAME DATA',mech[0],mech[1],16,WHITE,'center');}
  // Scan slices and physical target volumes around the diagnostic models.
  for(const [x,z] of [[47,-18],[48,23],[5,-26]]){
   const p=projectHolo(x,z,8),b=projectHolo(x,z,0);this.line([x,z,0],[x,z,8],'rgba(146,223,242,.45)');
   this.path([[p[0],p[1]-13],[p[0]+13,p[1]],[p[0],p[1]+13],[p[0]-13,p[1]]],WHITE,'rgba(101,171,199,.18)',1.8,true);
   this.ring(x,z,4,0,'rgba(122,218,239,.7)');c.beginPath();c.arc(p[0],p[1],3+6*((t*.4)%1),0,Math.PI*2);c.strokeStyle='rgba(197,241,255,.52)';c.stroke();
   this.path([[b[0]-3,b[1]],[b[0]+3,b[1]]],CYAN);
  }
  const f=projectHolo(-27,13,0),m=projectHolo(23,15,0);this.text('FLIGHT / TRANSFORM',f[0],f[1]+24,16,WHITE,'center');this.text('COMBAT / AIRLIFT',m[0],m[1]+24,16,WHITE,'center');
  const scan=0.5+0.5*Math.sin(t*1.4);c.fillStyle='rgba(165,235,252,.13)';c.fillRect(mech[0]-71,mech[1]-73+scan*144,142,2);
  this.text('NO LIVE OPPOSITION  ·  ENTER SIM TO PRACTICE',846,649,16,'#b4dce8','center');
 }
}
export class HubProjection{
 private readonly c:CanvasRenderingContext2D;private readonly art:Relief;
 private mode:HubMode='hangar';private from:ProjectionMix=targetMix('hangar');private since=0;
 private lastTick=-1;private models:HubTurntables|null=null;
 constructor(private canvas:HTMLCanvasElement,private shade:HTMLElement,private root:HTMLElement){
  canvas.width=1254;canvas.height=706;this.c=canvas.getContext('2d')!;this.art=new Relief(this.c);
 }
 setModels(models:HubTurntables|null){this.models=models;this.lastTick=-1;}
 select(mode:HubMode,now:number,reduced:boolean){
  if(mode!==this.mode){this.from=this.sample(now,reduced);this.mode=mode;this.since=now;this.lastTick=-1;}
  this.draw(now,reduced);
 }
 sample(now:number,reduced:boolean){return blendProjection(this.from,this.mode,now-this.since,reduced);}
 draw(now:number,reduced:boolean){
  const m=this.sample(now,reduced),c=this.c,t=reduced?0:now/1000;
  this.shade.style.opacity=String(m.glass);
  this.root.style.setProperty('--projection-light',String(Math.max(m.operation,m.simulator)));
  this.root.dataset.glass=m.glass>.995?'dark':m.glass<.005?'clear':'transition';
  this.canvas.dataset.projection=this.mode;
  this.canvas.dataset.mix=m.operation.toFixed(3)+','+m.simulator.toFixed(3);
  const tick=reduced?0:Math.floor(now/66.7),transition=now-this.since<640&&!reduced;
  if(!transition&&tick===this.lastTick)return;this.lastTick=tick;
  c.setTransform(this.canvas.width/W,0,0,this.canvas.height/H,0,0);c.clearRect(0,0,W,H);
  // A central volumetric drawing, no opaque screen surface. UI planes remain above it.
  for(const mode of ['operation','simulator'] as const){
   const a=clamp(m[mode]);if(a<.002)continue;
   c.save();c.globalAlpha=a;c.translate(0,(1-a)*34);
   if(mode==='operation')this.art.operation(t);else this.art.simulator(t,this.models);
   c.restore();
  }
 }
}
