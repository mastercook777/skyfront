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
 outline(c,pts);c.strokeStyle='#9eb0bd';c.lineWidth=2;c.stroke();c.restore();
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
function fireControl(c:CanvasRenderingContext2D,t:number,consoleArt:HTMLImageElement){
 const q=salvoCue(t),hot=q.locked===4;
 // Tight crop: glass occupies nearly all the insert. Keep painted cockpit
 // texture at the bezel, but remove the severe old perspective distortion.
 c.save();c.filter='brightness(.9) saturate(.8)';c.drawImage(consoleArt,0,65,420,320,0,0,W,H);c.restore();
 poly(c,[[8,18],[23,7],[325,7],[334,19],[334,184],[316,201],[8,201]],'#293e49','#748e99');
 poly(c,[[14,25],[27,14],[319,14],[327,25],[327,177],[310,193],[14,193]],'#071c24','#12272f');
 c.save();outline(c,[[20,28],[32,20],[315,20],[321,29],[321,171],[305,186],[20,186]]);c.clip();
 c.translate(6,24);
 const g=c.createLinearGradient(0,0,0,162);g.addColorStop(0,'#102c36');g.addColorStop(.62,'#082e33');g.addColorStop(1,'#092229');c.fillStyle=g;c.fillRect(0,0,W,168);
 // Range / bearing scope: readable arcs and centerline rather than dense UI text.
 c.strokeStyle='rgba(123,213,199,.28)';c.lineWidth=1;const ox=163,oy=163;
 for(const r of [50,97,145]){c.beginPath();c.arc(ox,oy,r,-Math.PI*.94,-Math.PI*.06);c.stroke();}
 for(const a of [-2.75,-2.35,-1.97,-1.57,-1.17,-.78,-.39]){c.beginPath();c.moveTo(ox,oy);c.lineTo(ox+155*Math.cos(a),oy+155*Math.sin(a));c.stroke();}
 c.strokeStyle='rgba(121,239,208,.64)';c.setLineDash([4,6]);c.beginPath();c.moveTo(163,18);c.lineTo(163,153);c.stroke();c.setLineDash([]);
 const scanX=30+((t-27.53)*146%276+276)%276,scan=c.createLinearGradient(scanX-43,0,scanX+3,0);scan.addColorStop(0,'rgba(82,224,175,0)');scan.addColorStop(1,'rgba(82,224,175,.22)');c.fillStyle=scan;c.fillRect(scanX-43,0,46,150);
 // Clear threat markers are the focal point, each visibly acquires and confirms.
 for(const [i,e] of fcsContacts(t).entries()){
  c.strokeStyle=e.locked?'rgba(255,172,76,.62)':'rgba(128,224,201,.4)';c.lineWidth=1;c.beginPath();c.moveTo(163,157);c.lineTo(e.x,e.y);c.stroke();
  reticle(c,e.x,e.y,e.lock,i);
 }
 c.fillStyle='#a9e7d6';c.font='700 11px monospace';c.fillText('FCS / AIR',23,12);
 c.textAlign='right';c.fillText('MULTI TARGET',307,12);c.textAlign='left';
 c.fillStyle='rgba(3,16,22,.88)';c.fillRect(12,142,300,22);
 c.fillStyle=hot?'#ffe0a1':'#9af5d6';c.shadowColor=hot?'#ff9b42':'#6be6ce';c.shadowBlur=4;c.font='bold 16px monospace';c.fillText(hot?'ALL LOCKED':'ACQUIRING',23,159);c.textAlign='right';c.fillText('0'+q.locked+'/04',300,159);c.textAlign='left';c.shadowBlur=0;
 c.fillStyle='rgba(0,0,0,.08)';for(let y=0;y<168;y+=4)c.fillRect(0,y,W,.65);c.restore();
 glow(c,170,112,148,hot?'255,170,72':'90,224,192',hot?.12:.06);
}
// Continuous inverse deformation of the entire painted hand/grip raster.
// No cropped thumb, replacement silhouette or separately translated cutout.
// Compact smooth displacement is zero at the patch edge and the wrist.
const PATCH={x:72,y:148,w:260,h:225};
const bump=(x:number,y:number,cx:number,cy:number,rx:number,ry:number)=>{const r=((x-cx)/rx)**2+((y-cy)/ry)**2;return r>=1?0:(1-r)**2;};
export function gloveSourcePoint(x:number,y:number,p:number){
 const q=clamp(p),thumb=bump(x,y,217,273,105,93),switchFace=bump(x,y,139,255,50,89);
 return {x:x+q*(23*thumb-4*switchFace),y:y+q*(7*thumb-3*switchFace)};
}
type GripCache={canvas:HTMLCanvasElement;ctx:CanvasRenderingContext2D;source:ImageData;patch:ImageData;step:number};
const grips=new WeakMap<HTMLImageElement,GripCache>();
function deformedGrip(grip:HTMLImageElement,p:number){
 const step=Math.round(clamp(p)*16);if(step===0)return grip;
 let cache=grips.get(grip);
 if(!cache){const canvas=document.createElement('canvas');canvas.width=695;canvas.height=504;const ctx=canvas.getContext('2d',{willReadFrequently:true})!;ctx.drawImage(grip,0,0,695,504);cache={canvas,ctx,source:ctx.getImageData(0,0,695,504),patch:ctx.createImageData(PATCH.w,PATCH.h),step:-1};grips.set(grip,cache);}
 if(cache.step===step)return cache.canvas;
 const src=cache.source.data,dst=cache.patch.data;
 for(let y=0;y<PATCH.h;y++)for(let x=0;x<PATCH.w;x++){
  const v=gloveSourcePoint(x+PATCH.x,y+PATCH.y,step/16),sx=Math.floor(v.x),sy=Math.floor(v.y),fx=v.x-sx,fy=v.y-sy;
  const a=(sy*695+sx)*4,b=a+4,c=a+695*4,d=c+4,j=(y*PATCH.w+x)*4;
  const wa=(1-fx)*(1-fy),wb=fx*(1-fy),wc=(1-fx)*fy,wd=fx*fy;
  const aa=src[a+3]*wa,ab=src[b+3]*wb,ac=src[c+3]*wc,ad=src[d+3]*wd,alpha=aa+ab+ac+ad;
  for(let k=0;k<3;k++)dst[j+k]=alpha>0?(src[a+k]*aa+src[b+k]*ab+src[c+k]*ac+src[d+k]*ad)/alpha:0;
  dst[j+3]=alpha;
 }
 cache.ctx.putImageData(cache.patch,PATCH.x,PATCH.y);cache.step=step;return cache.canvas;
}
function releaseControl(c:CanvasRenderingContext2D,t:number,consoleArt:HTMLImageElement,grip:HTMLImageElement){
 const q=salvoCue(t),pressed=q.press,hot=q.fire;
 c.save();c.filter='blur(3px) brightness(.62) saturate(.83)';c.drawImage(consoleArt,-45,-95,390,460);c.restore();
 c.save();c.translate(-8,-2);c.scale(.64,.64);
 // Full continuous image on every frame; the press flexes the original pixels.
 c.drawImage(deformedGrip(grip,pressed),0,0,695,504);
 if(hot){glow(c,145,245,95,'255,159,67',.32);glow(c,202,246,125,'255,190,112',.13);}
 else glow(c,145,245,74,'142,183,218',.12);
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
