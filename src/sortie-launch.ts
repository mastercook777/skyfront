import {layeredLaunchPose,ease,clamp} from './sortie-timeline';
// All distances are in the original 640×360 shot coordinate system. The output
// canvas may be higher resolution; the painted scene and effects stay registered.
type Point=[number,number];
const W=640,H=360,DPR=2;
const PORTAL:Point=[501,211]; // traced aperture center in tunnel-painted.webp
let plate:HTMLCanvasElement|undefined;
let vapor:HTMLCanvasElement|undefined;
const rgba=(r:number,g:number,b:number,a:number)=>`rgba(${r},${g},${b},${clamp(a)})`;
function poly(c:CanvasRenderingContext2D,points:Point[]){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();}
function glow(c:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,color:string,alpha=1,angle=0){
 if(rx<.1||ry<.1||alpha<=0)return;c.save();c.translate(x,y);c.rotate(angle);c.scale(rx,ry);c.globalAlpha*=alpha;
 const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,color);g.addColorStop(.35,color.replace(/[^,]+\)$/,'0.15)'));g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function makeVapor(){const a=document.createElement('canvas');a.width=128;a.height=64;const c=a.getContext('2d')!;for(let i=0;i<10;i++){const x=18+i*9.8,y=34+Math.sin(i*2.3)*9,r=12+(i%3)*5;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(205,223,235,.36)');g.addColorStop(.5,'rgba(168,190,208,.15)');g.addColorStop(1,'rgba(152,174,194,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}return a;}
export function launchCamera(progress:number){
 const a=layeredLaunchPose(progress),t=a.travel;
 // Move the camera into the actual masked aperture. No fading wall layer.
 const zoom=1.035+12.5*Math.pow(t,1.22),cx=PORTAL[0]-181*ease(t),cy=PORTAL[1]-33*ease(t);
 return {zoom,cx,cy};
}
function cover(c:CanvasRenderingContext2D,img:HTMLImageElement,drift:number){const s=Math.max(W/img.naturalWidth,H/img.naturalHeight)*1.035;const w=img.naturalWidth*s,h=img.naturalHeight*s;c.drawImage(img,(W-w)*(.56+drift),(H-h)*.5,w,h);}
function makePlate(sky:HTMLImageElement,tunnel:HTMLImageElement,p:number){
 if(!plate){plate=document.createElement('canvas');plate.width=W*DPR;plate.height=H*DPR;}
 const c=plate.getContext('2d')!;c.setTransform(DPR,0,0,DPR,0,0);c.fillStyle='#7da8d5';c.fillRect(0,0,W,H);cover(c,sky,.06*p);
 const a=launchCamera(p);
 c.drawImage(tunnel,a.cx-PORTAL[0]*a.zoom,a.cy-PORTAL[1]*a.zoom,W*a.zoom,H*a.zoom);
 // A cool interior, natural daylight through the hole; illumination is additive,
 // never a global white veil. Source art supplies the stationary light fixtures.
 return plate;
}
function heat(c:CanvasRenderingContext2D,bg:HTMLCanvasElement,x:number,y:number,length:number,r:number,elapsed:number,strength:number){
 if(strength<.02||length<8)return;
 c.save();poly(c,[[x+2,y-r],[x-length,y+length*.24-r*1.3],[x-length,y+length*.24+r*1.6],[x,y+r]]);c.clip();
 const left=Math.max(0,Math.floor(x-length-3)),right=Math.min(W,Math.ceil(x+4));const top=Math.max(0,Math.floor(y-r*1.8)),bottom=Math.min(H,Math.ceil(y+length*.24+r*2));
 if(right>left&&bottom>top){for(let yy=top;yy<bottom;yy+=3){const hh=Math.min(3,bottom-yy);const shift=Math.sin(yy*.24+elapsed*42)*2.6*strength+Math.sin(yy*.11-elapsed*31)*1.1*strength;c.drawImage(bg,left*DPR,yy*DPR,(right-left)*DPR,hh*DPR,left+shift,yy,right-left,hh+.15);}}
 c.restore();
}
function jet(c:CanvasRenderingContext2D,nx:number,ny:number,r:number,length:number,thrust:number,elapsed:number,index:number){
 c.save();c.translate(nx,ny);c.rotate(-.235); // local jet runs along -X
 const flicker=.94+.06*Math.sin(elapsed*48+index*2.4),len=length*flicker;
 c.globalCompositeOperation='screen';
 // Smooth, tapered plume with independent outer blue and inner white-blue flow.
 const shape=(l:number,w:number,stops:[number,string][])=>{const g=c.createLinearGradient(0,0,-l,0);for(const [at,col] of stops)g.addColorStop(at,col);c.fillStyle=g;c.beginPath();c.moveTo(r*.25,-w*.65);c.bezierCurveTo(-l*.15,-w*1.0,-l*.62,-w*.46,-l,0);c.bezierCurveTo(-l*.62,w*.4,-l*.15,w*.92,r*.25,w*.65);c.closePath();c.fill();};
 shape(len*1.18,r*1.5,[[0,rgba(35,118,255,.42*thrust)],[.3,rgba(37,129,255,.24*thrust)],[1,rgba(35,120,255,0)]]);
 shape(len,r*.84,[[0,rgba(183,244,255,.93*thrust)],[.18,rgba(87,183,255,.85*thrust)],[.48,rgba(65,135,255,.47*thrust)],[1,rgba(70,154,255,0)]]);
 shape(len*.62,r*.40,[[0,rgba(245,254,255,.92*thrust)],[.27,rgba(174,239,255,.7*thrust)],[1,rgba(116,196,255,0)]]);
 // Moving, subtle shock cells, with a painted light falloff rather than hard cones.
 for(let i=0;i<3;i++){const q=(i*.25+elapsed*.9)%1,d=r*1.2+q*len*.65;glow(c,-d,0,r*(1.25-q*.65),r*(.33-q*.15),rgba(124,213,255,.50),thrust*(1-q)*.55);}
 c.restore();
}
function nozzle(c:CanvasRenderingContext2D,nx:number,ny:number,rx:number,ry:number,thrust:number,elapsed:number,i:number){
 c.save();c.translate(nx,ny);c.rotate(-.08);c.scale(rx,ry);c.beginPath();c.ellipse(0,0,1,1,0,0,2*Math.PI);c.clip();
 const flicker=.93+.07*Math.sin(elapsed*54+i*2.1);const g=c.createRadialGradient(-.12,.03,0,0,0,1);g.addColorStop(0,rgba(242,255,255,thrust*flicker));g.addColorStop(.40,rgba(198,242,255,thrust));g.addColorStop(.67,rgba(64,169,255,thrust*.96));g.addColorStop(.88,rgba(19,80,184,thrust*.85));g.addColorStop(1,rgba(9,35,87,thrust*.65));c.globalCompositeOperation='screen';c.fillStyle=g;c.fillRect(-1,-1,2,2);c.strokeStyle=rgba(144,221,255,.65*thrust);c.lineWidth=.075;c.beginPath();c.ellipse(0,0,.73,.73,0,0,Math.PI*2);c.stroke();c.restore();
}
export function renderLayeredLaunch(c:CanvasRenderingContext2D,plane:HTMLImageElement,sky:HTMLImageElement,tunnel:HTMLImageElement,p:number,elapsed:number){
 const a=layeredLaunchPose(p),cam=launchCamera(p),w=a.width,h=w*plane.naturalHeight/plane.naturalWidth,x=a.x-w/2,y=a.y-h/2;
 const anchor=(u:number,v:number):Point=>[x+w*u,y+h*v];
 const ns=[anchor(.252,.725),anchor(.459,.729)],r=w*.044,ry=h*.127,thrust=a.thrust,len=w*(.055+.43*thrust),inside=1-a.exit;
 const bg=makePlate(sky,tunnel,p),sx=c.canvas.width/W,sy=c.canvas.height/H;
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,c.canvas.width,c.canvas.height);c.save();c.scale(sx,sy);
 const jitter=a.shake*.55;c.translate(Math.sin(elapsed*52)*jitter,Math.sin(elapsed*63)*jitter);c.translate(W/2,H/2);c.scale(1.015,1.015);c.translate(-W/2,-H/2);
 c.drawImage(bg,0,0,W,H);
 // Thermal refraction: sample the actual painted background only behind nozzles.
 for(const [nx,ny] of ns)heat(c,bg,nx,ny,len*1.08,r*1.4,elapsed,thrust*(.3+.7*inside));
 // The plane interacts with the floor: soft contact shadow, wheel contact and
 // elongated blue reflected energy. These fade with the takeoff, not the tunnel.
 const floorY=y+h+19*w/400;
 if(inside>.001){
  c.save();c.globalAlpha=inside;glow(c,a.x-3,floorY+4,w*.43,Math.max(2,w*.038),'rgba(5,11,20,.72)',a.gear);
  c.globalCompositeOperation='screen';for(const [nx] of ns){glow(c,nx-22*w/400,floorY+13*w/400,w*.20,w*.038,'rgba(32,120,255,.63)',thrust,.16);glow(c,nx-13*w/400,floorY+5*w/400,w*.09,w*.016,'rgba(129,213,255,.75)',thrust,.16);glow(c,nx-48*w/400,floorY+15*w/400,w*.25,w*.018,'rgba(60,147,255,.70)',thrust*.65,-.19);}glow(c,a.x-52*w/400,a.y+5,w*.62,w*.38,'rgba(28,86,170,.35)',thrust);c.restore();
 }
 if(!vapor)vapor=makeVapor();
 // Ground vapour drifts backward as thrust builds. Deterministic exposure,
 // never a timer-driven emitter: scrubbing and replay give identical frames.
 const smoke=ease((p-.07)/.25)*(1-ease((p-.70)/.17));
 if(smoke>.001){c.save();for(let i=0;i<13;i++){const q=(elapsed*.85+i*.381966)%1,spread=(i%2?1:-1),vx=a.x-w*.27-q*(w*.68+28),vy=floorY-2+spread*(3+q*9)-q*10;const size=w*(.19+.28*q);c.globalAlpha=smoke*(1-q)*(.32+.09*(i%3));c.drawImage(vapor,vx-size/2,vy-size*.19,size,size*.38);}c.restore();}
 if(a.gear>.001){c.save();c.globalAlpha=a.gear;for(const u of [.35,.58]){const [gx,gy]=anchor(u,.86),s=w/400;const gy2=gy+24*s*a.gear;c.strokeStyle='#87939c';c.lineWidth=Math.max(.6,4*s);c.beginPath();c.moveTo(gx,gy);c.lineTo(gx+3*s,gy2);c.stroke();c.strokeStyle='#17212b';c.lineWidth=Math.max(.4,1.3*s);c.beginPath();c.moveTo(gx-2*s,gy);c.lineTo(gx+1*s,gy2);c.stroke();c.fillStyle='#141c27';c.beginPath();c.ellipse(gx+3*s,gy2,Math.max(.2,5.3*s*a.gear),Math.max(.2,9*s*a.gear),0,0,2*Math.PI);c.fill();c.fillStyle='#53626f';c.beginPath();c.ellipse(gx+3*s,gy2,Math.max(.15,2.4*s*a.gear),Math.max(.15,4*s*a.gear),0,0,2*Math.PI);c.fill();}c.restore();}
 // Stable aircraft illustration, then nozzle light and foreground plume.
 c.drawImage(plane,x,y,w,h);
 for(let i=0;i<ns.length;i++){const [nx,ny]=ns[i];jet(c,nx,ny,r,len,thrust,elapsed,i);nozzle(c,nx,ny,r,ry,thrust,elapsed,i);}
 c.save();c.globalCompositeOperation='screen';for(const [nx,ny] of ns){glow(c,nx,ny,r*2.3,ry*1.65,'rgba(50,151,255,.42)',thrust);glow(c,nx,ny,r*.8,ry*.65,'rgba(190,246,255,.55)',thrust);}
 const speed=ease((p-.23)/.34)*(1-ease((p-.75)/.19));
 for(let i=0;i<22;i++){const q=(p*5.7+i*.618)%1,ang=i*2.39996,dx=Math.cos(ang)*405,dy=Math.sin(ang)*225,px=cam.cx+dx*(.58+q),py=cam.cy+dy*(.58+q);if(px>x-8&&px<x+w+8&&py>y-4&&py<y+h+7)continue;const k=.03+.14*q;c.strokeStyle=rgba(200,230,255,speed*.21*Math.sin(Math.PI*q));c.lineWidth=.55+q*.8;c.beginPath();c.moveTo(px,py);c.lineTo(px+dx*k,py+dy*k);c.stroke();}
 // Short, thin condensation trails appear only after reaching open air.
 if(a.exit>.01){for(const u of [.055,.945]){const [tx,ty]=anchor(u,.71);const l=35+74*a.exit,gg=c.createLinearGradient(tx,ty,tx-l,ty+l*.38);gg.addColorStop(0,rgba(226,245,255,.40*a.exit));gg.addColorStop(1,'rgba(222,242,255,0)');c.fillStyle=gg;poly(c,[[tx,ty-1.2],[tx-l,ty+l*.38+1.5],[tx-l,ty+l*.38-2.4],[tx,ty+1.2]]);c.fill();}}
 // Localized daylight bloom peaks as the aperture fills the image, then clears.
 const exposure=Math.sin(Math.PI*ease((p-.70)/.23));glow(c,cam.cx,cam.cy,240,145,'rgba(214,239,255,.44)',exposure*.66);c.restore();c.restore();return a;
}
