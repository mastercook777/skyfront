import {salvoCue,salvoTarget} from './sortie-salvo';
import {clamp,ease} from './sortie-timeline';
type Pt=[number,number];
const W=340,H=208;
function outline(c:CanvasRenderingContext2D,pts:Pt[]){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();}
function poly(c:CanvasRenderingContext2D,pts:Pt[],fill:string,stroke?:string){outline(c,pts);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1.1;c.stroke();}}
function glow(c:CanvasRenderingContext2D,x:number,y:number,r:number,color:string,alpha:number){c.save();c.globalCompositeOperation='screen';const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba('+color+','+alpha+')');g.addColorStop(1,'rgba('+color+',0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();}
function panel(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,alpha:number,side:number,draw:()=>void){
 if(alpha<=.001)return;c.save();c.globalAlpha=alpha;c.translate(x+side*(1-alpha)*36,y);
 const pts:Pt[]=[[0,13],[19,0],[w,0],[w,h-13],[w-19,h],[0,h]];
 // Opaque cinematic crop with restrained metal edge, no game HUD container.
 c.save();outline(c,pts);c.shadowColor='#071019';c.shadowBlur=15;c.fillStyle='#101824';c.fill();c.restore();
 outline(c,pts);c.clip();draw();
 const v=c.createRadialGradient(w*.53,h*.46,h*.25,w*.53,h*.46,w*.63);v.addColorStop(0,'rgba(5,12,20,0)');v.addColorStop(1,'rgba(5,12,20,.28)');c.fillStyle=v;c.fillRect(0,0,w,h);
 outline(c,pts);c.strokeStyle='rgba(158,176,189,.42)';c.lineWidth=1.2;c.stroke();c.restore();
}
// Original near-frontal multi-target FCS: angular scan field and prominent
// individual acquisition rings. Inspired by the readability of mecha anime,
// not a replica of any external franchise's screen.
export function fcsContacts(t:number){
 const q=salvoCue(t);
 return Array.from({length:4},(_,i)=>{
  const e=salvoTarget(i,t),base=[[82,83],[225,65],[146,43],[272,114]][i];
  return {x:base[0]+clamp((e.x-[-14,8,-5,18][i])/8)*6,y:base[1]+Math.sin(t*2+i)*2.5,lock:q.lock[i],locked:q.lock[i]>=.999};
 });
}
function reticle(c:CanvasRenderingContext2D,x:number,y:number,q:number,i:number){
 const locked=q>=.999,r=24-7*q,a=(1-q)*Math.PI/4,col=locked?'#ffb04f':'#82efcb';
 c.save();c.translate(x,y);c.strokeStyle=col;c.shadowColor=col;c.shadowBlur=locked?5:2;c.lineWidth=locked?2.5:1.65;
 c.beginPath();c.arc(0,0,r*.71,0,Math.PI*2);c.stroke();
 c.save();c.rotate(a);for(const sx of [-1,1])for(const sy of [-1,1]){c.beginPath();c.moveTo(sx*r,sy*(r-8));c.lineTo(sx*r,sy*r);c.lineTo(sx*(r-8),sy*r);c.stroke();}c.restore();
 if(locked){c.beginPath();c.moveTo(-r-4,0);c.lineTo(-r+1,0);c.moveTo(r-1,0);c.lineTo(r+4,0);c.stroke();}
 c.fillStyle=locked?'#fff4c4':'#dbfff4';c.beginPath();c.arc(0,0,3,0,Math.PI*2);c.fill();c.shadowBlur=0;
 c.font='700 10px monospace';c.textAlign='center';c.fillStyle=col;c.fillText(locked?'LOCK '+(i+1):'T0'+(i+1),0,r+12);c.restore();
}
// Physical screen registration in the approved 420x504 painted console.
// The camera crops the existing bezel and looks at the glass obliquely.
// It never draws a replacement flat HUD frame over the painting.
const GLASS:Pt[]=[[146,155],[419,221],[419,345],[96,281]];
type ScopeCache={canvas:HTMLCanvasElement;ctx:CanvasRenderingContext2D};
let scope:ScopeCache|undefined;
function scopeImage(t:number){
 if(!scope){const canvas=document.createElement('canvas');canvas.width=340;canvas.height=168;scope={canvas,ctx:canvas.getContext('2d')!};}
 const c=scope.ctx,q=salvoCue(t),hot=q.locked===4;c.clearRect(0,0,340,168);
 const g=c.createLinearGradient(0,0,0,168);g.addColorStop(0,'#10282c');g.addColorStop(.5,'#18433e');g.addColorStop(1,'#102529');c.fillStyle=g;c.fillRect(0,0,340,168);
 // Sparse range/bearing scale and one sweep; contacts dominate.
 const ox=170,oy=166;c.strokeStyle='rgba(138,216,182,.30)';c.lineWidth=1.2;
 for(const r of [67,124,182]){c.beginPath();c.arc(ox,oy,r,-Math.PI*.92,-Math.PI*.08);c.stroke();}
 for(const a of [-2.55,-2.06,-1.57,-1.08,-.59]){c.beginPath();c.moveTo(ox,oy);c.lineTo(ox+185*Math.cos(a),oy+185*Math.sin(a));c.stroke();}
 const scanX=30+((t-27.53)*146%276+276)%276,scan=c.createLinearGradient(scanX-42,0,scanX+2,0);scan.addColorStop(0,'rgba(100,240,183,0)');scan.addColorStop(1,'rgba(100,240,183,.22)');c.fillStyle=scan;c.fillRect(scanX-42,0,44,154);
 for(const [i,e] of fcsContacts(t).entries()){
  c.strokeStyle=e.locked?'rgba(255,172,76,.28)':'rgba(128,224,201,.17)';c.lineWidth=1;c.beginPath();c.moveTo(170,158);c.lineTo(e.x,e.y);c.stroke();
  reticle(c,e.x,e.y,e.lock,i);
 }
 c.font='700 13px monospace';c.fillStyle='#bcebd2';c.fillText('AIR  /  TRACK',12,15);
 c.fillStyle=hot?'#ffdf96':'#a9efce';c.shadowColor=hot?'#ff9b42':'#6be6ce';c.shadowBlur=4;c.font='bold 17px monospace';c.fillText(hot?'ALL LOCKED':'ACQUIRE',12,158);c.textAlign='right';c.fillText('0'+q.locked+'/04',327,158);c.textAlign='left';c.shadowBlur=0;
 // Emissive raster and optical falloff belong to the screen, not the overlay.
 c.fillStyle='rgba(0,0,0,.085)';for(let y=0;y<168;y+=4)c.fillRect(0,y,340,.7);
 const v=c.createRadialGradient(170,77,38,170,77,195);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(3,13,20,.38)');c.fillStyle=v;c.fillRect(0,0,340,168);return scope.canvas;
}
// Bilinear glass projection, sampled as thin horizontal strips. Only the
// display is projected; the painted console itself stays rigid.
function projectGlass(c:CanvasRenderingContext2D,src:HTMLCanvasElement){
 for(let y=0;y<168;y+=2){
  const u=y/168,v=(y+2)/168;
  const lx=146+(96-146)*u,ly=155+(281-155)*u,rx=419,ry=221+(345-221)*u;
  const nx=146+(96-146)*v,ny=155+(281-155)*v;
  c.save();c.transform((rx-lx)/340,(ry-ly)/340,(nx-lx)/2,(ny-ly)/2,lx,ly);
  c.drawImage(src,0,y,340,2,0,0,340,2.12);c.restore();
 }
}
function fireControl(c:CanvasRenderingContext2D,t:number,consoleArt:HTMLImageElement){
 const q=salvoCue(t),hot=q.locked===4,color=hot?'255,170,84':'103,231,180';
 const shake=Math.sin(t*31)*.45;
 c.save();c.translate(-5+shake,-78);c.scale(.85,.85);c.transform(1,-.095,0,1,0,0);
 // Keep the original painted housing, red recess, seams and worn metal.
 c.save();c.filter='brightness(1.25) saturate(.92)';c.drawImage(consoleArt,0,0,420,504);c.restore();
 c.save();outline(c,GLASS);c.clip();c.fillStyle='#0d272a';c.fillRect(90,150,330,200);projectGlass(c,scopeImage(t));
 const reflection=c.createLinearGradient(110,160,320,340);reflection.addColorStop(0,'rgba(186,219,226,.18)');reflection.addColorStop(.24,'rgba(186,219,226,.035)');reflection.addColorStop(.48,'rgba(186,219,226,0)');reflection.addColorStop(.73,'rgba(212,231,234,.055)');reflection.addColorStop(1,'rgba(212,231,234,.015)');c.fillStyle=reflection;c.fillRect(90,150,330,200);
 // Uneven reflected cockpit light across the real glass.
 c.fillStyle='rgba(213,230,234,.055)';outline(c,[[127,160],[172,168],[324,340],[277,332]]);c.fill();c.restore();
 c.save();outline(c,GLASS);c.strokeStyle='rgba(182,220,204,.25)';c.lineWidth=1.5;c.stroke();c.restore();
 // Spill crosses the original physical housing; top instrument is a real
 // painted lamp rather than an extra screen overlay.
 glow(c,225,250,154,color,hot?.19:.13);
 c.save();c.globalCompositeOperation='screen';poly(c,[[34,4],[169,39],[165,56],[32,22]],hot?'#dca56a':'#91c3b4');c.restore();
 c.restore();
}
// Complete glove silhouette (all connected fingers, palm and cuff). This
// mask follows the existing exterior contour; never divide the thumb.
function handOutline(c:CanvasRenderingContext2D){
 c.beginPath();c.moveTo(57,194);c.bezierCurveTo(64,161,75,130,106,106);c.lineTo(141,79);c.bezierCurveTo(159,70,186,49,229,34);c.bezierCurveTo(264,18,283,39,315,48);c.lineTo(346,64);c.bezierCurveTo(384,64,398,49,429,62);c.lineTo(485,85);c.bezierCurveTo(519,63,548,44,581,37);c.lineTo(642,24);c.lineTo(695,18);c.lineTo(695,365);c.bezierCurveTo(642,369,583,364,535,346);c.lineTo(515,334);c.bezierCurveTo(491,351,475,372,441,382);c.bezierCurveTo(392,385,349,375,313,374);c.bezierCurveTo(260,386,219,384,181,368);c.lineTo(184,339);c.bezierCurveTo(193,346,212,351,228,343);c.bezierCurveTo(201,351,189,334,195,310);c.bezierCurveTo(204,286,221,267,222,252);c.bezierCurveTo(219,234,201,211,180,195);c.bezierCurveTo(159,184,131,179,107,182);c.bezierCurveTo(88,183,70,188,57,194);c.closePath();
}
// Only the rigid red control cap is separated from the stationary shaft.
// Its painted edge geometry is never rescaled or warped.
const CAP:Pt[]=[[97,184],[141,185],[159,195],[174,226],[185,266],[177,337],[131,341],[135,267],[119,220]];
type GripLayers={base:HTMLCanvasElement;hand:HTMLCanvasElement;cap:HTMLCanvasElement};
const grips=new WeakMap<HTMLImageElement,GripLayers>();
function layer(){const c=document.createElement('canvas');c.width=695;c.height=504;return c;}
function gripLayers(grip:HTMLImageElement){
 let cached=grips.get(grip);if(cached)return cached;
 const base=layer(),hand=layer(),cap=layer(),b=base.getContext('2d')!,h=hand.getContext('2d')!,k=cap.getContext('2d')!;
 h.save();handOutline(h);h.clip();h.drawImage(grip,0,0,695,504);h.restore();
 k.save();outline(k,CAP);k.clip();k.drawImage(grip,0,0,695,504);k.restore();
 b.drawImage(grip,0,0,695,504);
 // Remove the moving assemblies once. Underpaint the small area that can
 // be uncovered by their short travel using matching dark cockpit/shaft colors.
 b.save();b.globalCompositeOperation='destination-out';handOutline(b);b.fill();outline(b,CAP);b.fill();b.restore();
 cached={base,hand,cap};grips.set(grip,cached);return cached;
}
export function rigidReleasePose(p:number){
 const q=clamp(p);return {handX:-1.8*q,handY:2.8*q,handAngle:-.006*q,capX:-1.8*q,capY:7*q};
}
export function rigidPoint(x:number,y:number,dx:number,dy:number,angle:number,pivotX=0,pivotY=0){
 const a=x-pivotX,b=y-pivotY,cs=Math.cos(angle),sn=Math.sin(angle);return {x:pivotX+dx+a*cs-b*sn,y:pivotY+dy+a*sn+b*cs};
}
function releaseControl(c:CanvasRenderingContext2D,t:number,consoleArt:HTMLImageElement,grip:HTMLImageElement){
 const q=salvoCue(t),hot=q.fire,m=rigidReleasePose(q.press),parts=gripLayers(grip);
 c.save();c.filter='blur(3px) brightness(.62) saturate(.83)';c.drawImage(consoleArt,-45,-95,390,460);c.restore();
 c.save();c.translate(-8,-2);c.scale(.64,.64);
 // Underpaint is limited to the vacated edges, not an artificial hand or
 // a duplicate button. Draw the original stationary plate on top of it.
 c.save();handOutline(c);c.clip();c.fillStyle='#222331';c.fillRect(0,0,695,504);poly(c,[[90,195],[174,193],[229,254],[194,382],[160,504],[46,504]],'#171c28');c.restore();
 c.save();outline(c,CAP);c.clip();c.fillStyle='#321e24';c.fillRect(86,176,108,176);c.restore();
 if(q.press<=.0001)c.drawImage(grip,0,0);else{
 c.drawImage(parts.base,0,0);
 // Rigid cap slides into its socket; fixed shaft does not move.
 c.save();c.translate(m.capX,m.capY);c.drawImage(parts.cap,0,0);c.restore();
 // Entire hand rotates a fraction about the cuff, with all anatomy intact.
 c.save();c.translate(530+m.handX,222+m.handY);c.rotate(m.handAngle);c.translate(-530,-222);c.drawImage(parts.hand,0,0);c.restore();}
 if(hot){glow(c,145+m.capX,245+m.capY,95,'255,159,67',.28);glow(c,202+m.handX,246+m.handY,125,'255,190,112',.12);}
 else glow(c,145,245,74,'142,183,218',.10);
 c.restore();
 // Tiny optical confirmation strip, not a full-size interface laid over art.
 const fade=c.createLinearGradient(0,174,0,220);fade.addColorStop(0,'rgba(6,13,22,0)');fade.addColorStop(1,'rgba(6,13,22,.78)');c.fillStyle=fade;c.fillRect(0,174,343,46);
 c.font='600 10px monospace';c.fillStyle='#b7c5d0';c.fillText('WEAPON RELEASE',16,190);
 c.font='bold 16px monospace';c.fillStyle=hot?'#ffdfa1':'#c5d9e0';c.shadowColor=hot?'#ffaa56':'#8db7cb';c.shadowBlur=hot?5:1;c.fillText(hot?'FIRE':'ARMED',16,208);c.shadowBlur=0;
}
export function drawSalvoCutins(c:CanvasRenderingContext2D,t:number,consoleArt:HTMLImageElement,gripArt:HTMLImageElement){
 const q=salvoCue(t);if(!q.active)return;
 panel(c,38,70,W,H,q.left,-1,()=>fireControl(c,t,consoleArt));
 panel(c,899,426,343,220,q.right,1,()=>releaseControl(c,t,consoleArt,gripArt));
}
