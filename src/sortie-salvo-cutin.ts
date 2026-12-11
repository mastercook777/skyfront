import {salvoCue,salvoTarget} from './sortie-salvo';
import {ease} from './sortie-timeline';
type Pt=[number,number];
function poly(c:CanvasRenderingContext2D,pts:Pt[],fill:string,stroke?:string){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1.5;c.stroke();}}
function panel(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,alpha:number,side:number,draw:()=>void){
 if(alpha<=.001)return;c.save();c.globalAlpha=alpha;c.translate(x+side*(1-alpha)*36,y);const pts:Pt[]=[[0,10],[18,0],[w,0],[w,h-12],[w-18,h],[0,h]];
 c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();c.fillStyle='#101b28';c.fillRect(0,0,w,h);draw();c.strokeStyle='#b9d7e4';c.lineWidth=3;c.strokeRect(0,0,w,h);c.restore();
}
function reticle(c:CanvasRenderingContext2D,x:number,y:number,q:number,i:number){
 const size=24-9*q,a=(1-q)*Math.PI/4;c.save();c.translate(x,y);c.rotate(a);c.strokeStyle=q>=.999?'#ffce87':'#9ae6db';c.lineWidth=1.8;
 for(const sx of [-1,1])for(const sy of [-1,1]){c.beginPath();c.moveTo(sx*size,sy*(size-8));c.lineTo(sx*size,sy*size);c.lineTo(sx*(size-8),sy*size);c.stroke();}
 c.restore();c.fillStyle=q>=.999?'#ffd197':'#b1eddf';c.font='bold 11px monospace';c.fillText('0'+(i+1),x+size+4,y-3);
}
export function drawSalvoCutins(c:CanvasRenderingContext2D,t:number,consoleArt:HTMLImageElement){
 const q=salvoCue(t);if(!q.active)return;
 // Left: perspective cockpit instrumentation, real four-target choreography.
 panel(c,38,70,340,208,q.left,-1,()=>{
  c.save();c.filter='brightness(.48) saturate(.65)';c.drawImage(consoleArt,-25,-70,395,450);c.restore();
  poly(c,[[16,19],[323,12],[313,189],[21,195]],'#0b282e','#718e96');
  c.save();c.beginPath();c.rect(23,24,291,158);c.clip();
  c.strokeStyle='#2f6261';c.lineWidth=1;for(let i=0;i<6;i++){c.beginPath();c.moveTo(23,28+i*27);c.lineTo(314,28+i*27);c.stroke();}
  for(let i=0;i<9;i++){c.beginPath();c.moveTo(24+i*36,24);c.lineTo(24+i*36,182);c.stroke();}
  c.strokeStyle='#478380';for(let i=1;i<=2;i++){c.beginPath();c.ellipse(169,106,55*i,32*i,0,0,Math.PI*2);c.stroke();}
  for(let i=0;i<4;i++){const e=salvoTarget(i,t),x=169+e.x*5.9,y=155-(e.z-31)*2.8;poly(c,[[x,y-5],[x-6,y+4],[x,y+1],[x+6,y+4]],'#c3e7e4');reticle(c,x,y,q.lock[i],i);}
  c.restore();c.fillStyle='#a8d9d8';c.font='bold 13px monospace';c.fillText('MULTI TRACK / FCS',29,42);c.fillStyle=q.locked===4?'#ffda95':'#a3d6d1';c.font='bold 15px monospace';c.fillText(q.locked===4?'LOCKED  04/04':'ACQUIRE  '+q.locked+'/04',29,175);
 });
 // Right: independent authored cel-painted glove + mechanical thumb switch.
 panel(c,899,426,343,220,q.right,1,()=>{
  const bg=c.createLinearGradient(0,0,343,220);bg.addColorStop(0,'#536474');bg.addColorStop(.45,'#252f40');bg.addColorStop(1,'#111b28');c.fillStyle=bg;c.fillRect(0,0,343,220);
  poly(c,[[0,0],[343,0],[343,48],[111,70],[0,54]],'#82909a','#202b38');
  poly(c,[[0,55],[113,70],[343,48],[343,220],[0,220]],'#263544','#131b26');
  for(let i=0;i<3;i++)poly(c,[[15+i*38,18],[43+i*38,18],[47+i*38,28],[18+i*38,28]],i===1?'#d6be7c':'#404e59','#202833');
  // Grip cross-section and recessed switch. Button top moves down while thumb contacts it.
  poly(c,[[122,221],[107,101],[133,61],[212,53],[254,91],[255,222]],'#18232e','#0c141e');
  poly(c,[[122,221],[113,105],[138,68],[166,64],[151,107],[158,221]],'#3d4e5c','#111b26');
  poly(c,[[154,84],[200,68],[225,88],[215,119],[163,120]],'#0c1821','#52616d');
  const y=11*q.press;poly(c,[[164,91+y],[197,80+y],[214,91+y],[209,102+y],[170,108+y]],q.fire?'#fff1c5':'#c85d46','#71382d');
  poly(c,[[170,108+y],[209,102+y],[209,113+y],[171,120+y]],'#713529','#19202a');
  // Gloved palm and moving thumb, opaque graphic cel shading (not a new AI master).
  poly(c,[[343,220],[221,220],[188,172],[196,130],[220,104],[277,100],[343,136]],'#a9b6c1','#101a24');
  poly(c,[[343,220],[247,220],[221,181],[231,147],[272,136],[343,159]],'#6d8292','#293946');
  poly(c,[[272,103],[227,102],[208,123],[227,142],[275,128]],'#d1d9dc','#34414e');
  c.save();c.translate(-9*q.press,10*q.press);
  poly(c,[[281,112],[259,81],[228,65],[202,66],[188,78],[194,91],[217,94],[239,110],[255,133]],'#b9c7d0','#182532');
  poly(c,[[259,81],[228,65],[202,66],[188,78],[205,79],[229,83],[248,105]],'#e1e4e3','#526371');
  poly(c,[[194,91],[217,94],[239,110],[255,133],[264,119],[244,99],[216,85],[199,85]],'#788c9a','#293948');c.restore();
  c.fillStyle='#b4c7d3';c.font='bold 13px monospace';c.fillText('WEAPON RELEASE',18,195);c.fillStyle=q.fire?'#ffe7a4':'#c2d4dd';c.font='bold 18px monospace';c.fillText(q.fire?'FIRE':'ARMED',18,177);
 });
}
