import {layeredLaunchPose,ease,clamp,catapultImpact,prelitLaunchThrust} from './sortie-timeline';
// All distances are in the original 640×360 shot coordinate system. The output
// canvas may be higher resolution; the painted scene and effects stay registered.
type Point=[number,number];
const W=640,H=360;
export function launchRenderProfile(compact:boolean){return compact?{scale:1.5,heatStep:12}:{scale:2,heatStep:3};}
const PORTAL:Point=[501,211]; // traced aperture center in tunnel-painted.webp
let plate:HTMLCanvasElement|undefined;
let redPlate:HTMLCanvasElement|undefined,redSource:HTMLImageElement|undefined;
const c07LightCache=new WeakMap<HTMLImageElement,{red:HTMLCanvasElement;green:HTMLCanvasElement}>();
const c08LightCache=new WeakMap<HTMLImageElement,{red:HTMLCanvasElement;green:HTMLCanvasElement}>();
// Register light changes to the painted emitters, including their floor reflections.
// Preserve the original neutral structure, yellow markings and transparent aperture.
function c07LightArt(img:HTMLImageElement,red:boolean,unified=false){
 const cache=unified?c08LightCache:c07LightCache;let pair=cache.get(img);if(!pair){
 const w=img.naturalWidth,h=img.naturalHeight,make=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
 const original=make(),o=original.getContext('2d',{willReadFrequently:true})!;o.drawImage(img,0,0);const src=o.getImageData(0,0,w,h);
 const mask=make(),mc=mask.getContext('2d')!;const m=mc.createImageData(w,h);
 const redArt=make(),greenArt=make(),rc=redArt.getContext('2d')!,gc=greenArt.getContext('2d')!;
 const redPixels=rc.createImageData(w,h),greenPixels=gc.createImageData(w,h);
 redPixels.data.set(src.data);greenPixels.data.set(src.data);
 for(let i=0;i<src.data.length;i+=4){const r=src.data[i],g=src.data[i+1],b=src.data[i+2],a=src.data[i+3];if(!a)continue;
 const excess=Math.max(0,Math.min(g-r,g-b));const k=ease(clamp((excess-(unified?2:3))/(unified?15:22))),bright=ease(clamp((g-80)/140));
 // Saturated warm housing and almost-white warm light core. Lower luminance spill stays red.
 // C08 uses the approved guide shot lens (#f54628), warm-white core (#fff0c6),
 // and spill (250,47,22) instead of independent orange/pink toning.
 const core=ease(clamp((g-165)/80)),level=clamp(g/180);
 const rr=unified?(245+10*core)*level:Math.min(255,g*1.19+27*bright),rg=unified?(70+170*core)*level:g*(.22+.37*bright),rb=unified?(40+158*core)*level:g*(.12+.20*bright);
 redPixels.data[i]=r+(rr-r)*k;redPixels.data[i+1]=g+(rg-g)*k;redPixels.data[i+2]=b+(rb-b)*k;
 greenPixels.data[i]=r+(Math.min(255,r+16*bright)-r)*k;greenPixels.data[i+1]=g+(Math.min(255,g+28*bright)-g)*k;greenPixels.data[i+2]=b+(Math.min(255,b+13*bright)-b)*k;
 m.data[i]=255;m.data[i+1]=255;m.data[i+2]=255;m.data[i+3]=Math.round(a*k*bright*.88);
 }
 mc.putImageData(m,0,0);rc.putImageData(redPixels,0,0);gc.putImageData(greenPixels,0,0);
 for(const [c,color,level] of [[rc,unified?'#fa2f16':'#ff492a',unified?.68:.72],[gc,'#4bff9b',.53]] as const){const glow=make(),g=glow.getContext('2d')!;g.drawImage(mask,0,0);g.globalCompositeOperation='source-in';g.fillStyle=color;g.fillRect(0,0,w,h);c.save();c.globalCompositeOperation='screen';c.globalAlpha=level;c.filter='blur(16px)';c.drawImage(glow,0,0);c.filter='blur(5px)';c.globalAlpha=level*.55;c.drawImage(glow,0,0);c.restore();c.globalCompositeOperation='destination-in';c.drawImage(original,0,0);c.globalCompositeOperation='source-over';glow.width=1;glow.height=1;}
 pair={red:redArt,green:greenArt};cache.set(img,pair);original.width=mask.width=1;original.height=mask.height=1;
 }return red?pair.red:pair.green;
}
let vapor:HTMLCanvasElement|undefined;
let tireVapor:HTMLCanvasElement|undefined;
const rgba=(r:number,g:number,b:number,a:number)=>`rgba(${r},${g},${b},${clamp(a)})`;
function poly(c:CanvasRenderingContext2D,points:Point[]){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();}
function glow(c:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,color:string,alpha=1,angle=0){
 if(rx<.1||ry<.1||alpha<=0)return;c.save();c.translate(x,y);c.rotate(angle);c.scale(rx,ry);c.globalAlpha*=alpha;
 const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,color);g.addColorStop(.35,color.replace(/[^,]+\)$/,'0.15)'));g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function makeVapor(){const a=document.createElement('canvas');a.width=128;a.height=64;const c=a.getContext('2d')!;for(let i=0;i<10;i++){const x=18+i*9.8,y=34+Math.sin(i*2.3)*9,r=12+(i%3)*5;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(205,223,235,.36)');g.addColorStop(.5,'rgba(168,190,208,.15)');g.addColorStop(1,'rgba(152,174,194,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}return a;}
function makeTireVapor(){
 const a=document.createElement('canvas');a.width=192;a.height=96;const c=a.getContext('2d')!;
 for(let i=0;i<18;i++){const x=24+i*8.3,y=54+Math.sin(i*2.41)*13,r=13+(i%4)*5;
 const g=c.createRadialGradient(x-3,y-4,1,x,y,r);g.addColorStop(0,'rgba(226,234,240,.62)');g.addColorStop(.38,'rgba(185,199,214,.37)');g.addColorStop(.75,'rgba(109,131,153,.16)');g.addColorStop(1,'rgba(100,125,150,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}
 return a;
}
export function launchCamera(progress:number){
 const a=layeredLaunchPose(progress),t=a.travel;
 // Move the camera into the actual masked aperture. No fading wall layer.
 const zoom=1.035+12.5*Math.pow(t,1.22),cx=PORTAL[0]-181*ease(t),cy=PORTAL[1]-33*ease(t);
 return {zoom,cx,cy};
}
function cover(c:CanvasRenderingContext2D,img:HTMLImageElement,drift:number){const s=Math.max(W/img.naturalWidth,H/img.naturalHeight)*1.035;const w=img.naturalWidth*s,h=img.naturalHeight*s;c.drawImage(img,(W-w)*(.56+drift),(H-h)*.5,w,h);}
export function prepareLaunch(compact=false){
 const {scale}=launchRenderProfile(compact);
 if(!plate){plate=document.createElement('canvas');}
 if(plate.width!==W*scale||plate.height!==H*scale){plate.width=W*scale;plate.height=H*scale;}
 if(!vapor)vapor=makeVapor();if(!tireVapor)tireVapor=makeTireVapor();
}
export function launchVisibleCrop(p:number){
 const a=launchCamera(p),x=a.cx-PORTAL[0]*a.zoom,y=a.cy-PORTAL[1]*a.zoom,w=W*a.zoom,h=H*a.zoom;
 const dx=Math.max(0,x),dy=Math.max(0,y),dw=Math.min(W,x+w)-dx,dh=Math.min(H,y+h)-dy;
 return {dx,dy,dw,dh,sx:(dx-x)/w,sy:(dy-y)/h,sw:dw/w,sh:dh/h};
}
function makePlate(sky:HTMLImageElement,tunnel:HTMLImageElement,p:number,compact:boolean,standby=false,polish=false,unified=false){
 prepareLaunch(compact);const out=plate!,scale=out.width/W;
 if(!polish&&standby&&redPlate&&redSource===tunnel&&redPlate.width===out.width&&redPlate.height===out.height)return redPlate;
 const c=out.getContext('2d')!;c.setTransform(scale,0,0,scale,0,0);c.fillStyle='#7da8d5';c.fillRect(0,0,W,H);cover(c,sky,.10*p);
 const a=launchCamera(p),art=polish?c07LightArt(tunnel,standby,unified):tunnel;
 if(compact){const q=launchVisibleCrop(p);if(q.dw>0&&q.dh>0)c.drawImage(art,q.sx*tunnel.naturalWidth,q.sy*tunnel.naturalHeight,q.sw*tunnel.naturalWidth,q.sh*tunnel.naturalHeight,q.dx,q.dy,q.dw,q.dh);}
 else c.drawImage(art,a.cx-PORTAL[0]*a.zoom,a.cy-PORTAL[1]*a.zoom,W*a.zoom,H*a.zoom);
 if(standby&&!polish){
  // Change only green emissive pixels and reflected green spill; preserve the original tunnel painting.
  const red=document.createElement('canvas');red.width=out.width;red.height=out.height;const rc=red.getContext('2d',{willReadFrequently:true})!;rc.drawImage(out,0,0);const pixels=rc.getImageData(0,0,red.width,red.height),d=pixels.data;
  for(let i=0;i<d.length;i+=4){const g=d[i+1],r=d[i],b=d[i+2],excess=Math.max(0,g-Math.max(r,b));if(excess>3){const w=Math.min(1,(excess-3)/18);d[i]=Math.min(255,r+1.75*excess*w);d[i+1]=Math.max(0,g-.75*excess*w);d[i+2]=Math.max(0,b-.35*excess*w);}}
  rc.putImageData(pixels,0,0);redPlate=red;redSource=tunnel;return red;
 }
 // A cool interior, natural daylight through the hole; illumination is additive,
 // never a global white veil. Source art supplies the stationary light fixtures.
 return out;
}
function heat(c:CanvasRenderingContext2D,bg:HTMLCanvasElement,x:number,y:number,length:number,r:number,elapsed:number,strength:number,angle:number,step:number){
 if(strength<.02||length<8)return;
 const ca=Math.cos(angle),sa=Math.sin(angle);
 const pts:Point[]=[[2,-r],[-length,-r*1.3],[-length,r*1.6],[0,r]].map(([u,v])=>[x+u*ca-v*sa,y+u*sa+v*ca]);
 c.save();poly(c,pts);c.clip();
 const left=Math.max(0,Math.floor(Math.min(...pts.map(v=>v[0])))),right=Math.min(W,Math.ceil(Math.max(...pts.map(v=>v[0]))));const top=Math.max(0,Math.floor(Math.min(...pts.map(v=>v[1])))),bottom=Math.min(H,Math.ceil(Math.max(...pts.map(v=>v[1]))));
 if(right>left&&bottom>top){const scale=bg.width/W;for(let yy=top;yy<bottom;yy+=step){const hh=Math.min(step,bottom-yy);const shift=Math.sin(yy*.24+elapsed*42)*2.6*strength+Math.sin(yy*.11-elapsed*31)*1.1*strength;c.drawImage(bg,left*scale,yy*scale,(right-left)*scale,hh*scale,left+shift,yy,right-left,hh+.15);}}
 c.restore();
}
export function jet(c:CanvasRenderingContext2D,nx:number,ny:number,r:number,length:number,thrust:number,elapsed:number,index:number,angle=-.235){
 c.save();c.translate(nx,ny);c.rotate(angle); // local jet runs along -X
 const flicker=.95+.035*Math.sin(elapsed*43+index*2.4)+.015*Math.sin(elapsed*71+index),len=length*flicker;
 c.globalCompositeOperation='screen';
 // Two independently moving shear boundaries; tapered core and feathered plume.
 const shape=(l:number,w:number,stops:[number,string][],ripple:number)=>{
  const g=c.createLinearGradient(0,0,-l,0);for(const [at,col] of stops)g.addColorStop(at,col);c.fillStyle=g;c.beginPath();
  const edge=(q:number,side:number)=>{const taper=Math.pow(1-q,.88),bulge=.90+.10*Math.sin(Math.PI*q);return side*w*taper*bulge*(1+ripple*Math.sin(q*22-elapsed*36+index*2.4+side*.9));};
  c.moveTo(r*.12,edge(0,-1));for(let i=1;i<=24;i++){const q=i/24;c.lineTo(-l*q,edge(q,-1));}for(let i=23;i>=0;i--){const q=i/24;c.lineTo(-l*q,edge(q,1));}c.closePath();c.fill();
 };
 shape(len*1.34,r*1.58,[[0,rgba(128,74,238,.30*thrust)],[.24,rgba(139,87,243,.19*thrust)],[.72,rgba(133,115,238,.06*thrust)],[1,rgba(125,100,239,0)]],.12);
 shape(len*1.09,r*1.06,[[0,rgba(255,149,57,.82*thrust)],[.22,rgba(216,86,54,.72*thrust)],[.58,rgba(153,107,238,.26*thrust)],[1,rgba(133,115,238,0)]],.10);
 shape(len*.78,r*.68,[[0,rgba(255,221,178,.98*thrust)],[.24,rgba(255,183,94,.91*thrust)],[.53,rgba(231,115,70,.49*thrust)],[1,rgba(133,115,238,0)]],.06);
 shape(len*.46,r*.31,[[0,rgba(255,255,255,.96*thrust)],[.42,rgba(255,211,138,.82*thrust)],[1,rgba(133,115,238,0)]],.04);
 // Shock-cell diamonds fade down the plume; stationary spacing with flowing highlights.
 for(let i=0;i<4;i++){const q=.14+i*.16,d=q*len,rr=r*(1-q)*.65,pulse=.82+.18*Math.sin(elapsed*24-i*1.9+index);
  const g=c.createLinearGradient(-d-rr*1.7,0,-d+rr*1.7,0);g.addColorStop(0,'rgba(166,124,239,0)');g.addColorStop(.5,rgba(255,197,120,.43*thrust*(1-q)*pulse));g.addColorStop(1,'rgba(166,124,239,0)');c.fillStyle=g;poly(c,[[-d-rr*1.7,0],[-d,-rr*.61],[-d+rr*1.7,0],[-d,rr*.61]]);c.fill();}
 c.restore();
}
function nozzle(c:CanvasRenderingContext2D,nx:number,ny:number,rx:number,ry:number,thrust:number,elapsed:number,i:number){
 c.save();c.translate(nx,ny);c.rotate(-.08);c.scale(rx,ry);c.beginPath();c.ellipse(0,0,1,1,0,0,2*Math.PI);c.clip();
 const flicker=.93+.07*Math.sin(elapsed*54+i*2.1);const g=c.createRadialGradient(-.12,.03,0,0,0,1);g.addColorStop(0,rgba(255,242,167,thrust*flicker));g.addColorStop(.40,rgba(255,196,114,thrust));g.addColorStop(.67,rgba(255,157,67,thrust*.96));g.addColorStop(.88,rgba(171,67,45,thrust*.85));g.addColorStop(1,rgba(40,7,19,thrust*.65));c.globalCompositeOperation='screen';c.fillStyle=g;c.fillRect(-1,-1,2,2);c.strokeStyle=rgba(255,186,111,.65*thrust);c.lineWidth=.075;c.beginPath();c.ellipse(0,0,.73,.73,0,0,Math.PI*2);c.stroke();
 c.strokeStyle=rgba(237,105,39,.48*thrust);c.lineWidth=.045;c.beginPath();c.ellipse(0,0,.88,.88,0,0,2*Math.PI);c.stroke();
 for(let j=0;j<8;j++){const q=j*Math.PI/4+elapsed*.25;c.strokeStyle=rgba(255,210,147,.28*thrust);c.beginPath();c.moveTo(Math.cos(q)*.84,Math.sin(q)*.84);c.lineTo(Math.cos(q)*.96,Math.sin(q)*.96);c.stroke();}c.restore();
}
export function renderLayeredLaunch(c:CanvasRenderingContext2D,plane:HTMLImageElement,sky:HTMLImageElement,tunnel:HTMLImageElement,p:number,elapsed:number,compact=false,standby=false,polish=false,unified=false,impact?:{elapsed:number;motion:boolean},prelit=false){
 const a=layeredLaunchPose(p),cam=launchCamera(p),w=a.width,h=w*plane.naturalHeight/plane.naturalWidth,x=a.x-w/2,y=a.y-h/2;
 const anchor=(u:number,v:number):Point=>[x+w*u,y+h*v];
 const ns=[anchor(.252,.725),anchor(.459,.729)],r=w*.047,ry=h*.127,thrust=prelit?prelitLaunchThrust(p,standby):standby?.035:a.thrust,len=w*(.055+.49*thrust),inside=1-a.exit;
 const rotatePoint=([px,py]:Point):Point=>{const dx=px-a.x,dy=py-a.y,co=Math.cos(a.attitude),si=Math.sin(a.attitude);return [a.x+dx*co-dy*si,a.y+dx*si+dy*co];};
 const bg=makePlate(sky,tunnel,p,compact,standby,polish,unified),profile=launchRenderProfile(compact),sx=c.canvas.width/W,sy=c.canvas.height/H;
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,c.canvas.width,c.canvas.height);c.save();c.scale(sx,sy);
 const hit=impact&&!standby?catapultImpact(impact.elapsed):{x:0,y:0,dust:0};
 const jitter=impact&&!impact.motion?0:a.shake*.55;c.translate(Math.sin(elapsed*52)*jitter+(impact?.motion?hit.x:0),Math.sin(elapsed*63)*jitter+(impact?.motion?hit.y:0));c.translate(W/2,H/2);c.scale(1.015,1.015);c.translate(-W/2,-H/2);
 c.drawImage(bg,0,0,W,H);
 // Thermal refraction: sample the actual painted background only behind nozzles.
 for(const [nx,ny] of ns.map(rotatePoint))heat(c,bg,nx,ny,len*1.22,r*1.6,elapsed,thrust*(.3+.7*inside),-.235+a.attitude,profile.heatStep);
 // The plane interacts with the floor: soft contact shadow, wheel contact and
 // elongated amber and violet reflected energy. These fade with the takeoff, not the tunnel.
 const floorY=y+h+19*w/400;
 if(inside>.001){
  c.save();c.globalAlpha=inside;glow(c,a.x-3,floorY+4,w*.43,Math.max(2,w*.038),'rgba(5,11,20,.72)',a.gear);
  c.globalCompositeOperation='screen';for(const [nx] of ns){glow(c,nx-22*w/400,floorY+13*w/400,w*.20,w*.038,'rgba(223,91,42,.63)',thrust,.16);glow(c,nx-13*w/400,floorY+5*w/400,w*.09,w*.016,'rgba(255,181,94,.75)',thrust,.16);glow(c,nx-48*w/400,floorY+15*w/400,w*.25,w*.018,'rgba(165,104,236,.70)',thrust*.65,-.19);}glow(c,a.x-52*w/400,a.y+5,w*.62,w*.38,'rgba(146,59,54,.35)',thrust);c.restore();
 }
 if(!vapor)vapor=makeVapor();if(!tireVapor)tireVapor=makeTireVapor();
 // Ground vapour drifts backward as thrust builds. Deterministic exposure,
 // never a timer-driven emitter: scrubbing and replay give identical frames.
 const smoke=ease((p-.07)/.25)*(1-ease((p-.70)/.17));
 if(smoke>.001){c.save();for(let i=0;i<13;i++){const q=(elapsed*.85+i*.381966)%1,spread=(i%2?1:-1),vx=a.x-w*.27-q*(w*.68+28),vy=floorY-2+spread*(3+q*9)-q*10;const size=w*(.19+.28*q);c.globalAlpha=smoke*(1-q)*(.32+.09*(i%3));c.drawImage(vapor,vx-size/2,vy-size*.19,size,size*.38);}c.restore();}
 // First-beat mechanical pressure burst. Reuse the OP tire-vapour texture;
 // the emission stays at the catapult's initial wheel contact instead of
 // chasing the aircraft. Floor-only, no white screen or new particle loop.
 if(hit.dust>.001){const start=layeredLaunchPose(0),w0=start.width,h0=w0*plane.naturalHeight/plane.naturalWidth,x0=start.x-w0/2,y0=start.y-h0/2,age=clamp(impact!.elapsed/.52);
  c.save();
  for(let wheel=0;wheel<2;wheel++){const gx=x0+w0*(wheel===0?.35:.58),gy=y0+h0*.86+24*w0/400;
   for(let i=0;i<5;i++){const offset=(i-2)*8,spread=age*(16+i*5),size=48+age*(60+i*7);c.globalAlpha=hit.dust*(.40-i*.035);c.drawImage(tireVapor,gx-15-age*54+offset-spread-size*.5,gy-5-age*9+(i%2?4:-2)-size*.24,size,size*.43);}
  }
  c.restore();
 }
 if(a.gear>.001){c.save();c.globalAlpha=a.gear;for(const u of [.35,.58]){const [gx,gy]=anchor(u,.86),s=w/400;const gy2=gy+24*s*a.gear;c.strokeStyle='#87939c';c.lineWidth=Math.max(.6,4*s);c.beginPath();c.moveTo(gx,gy);c.lineTo(gx+3*s,gy2);c.stroke();c.strokeStyle='#17212b';c.lineWidth=Math.max(.4,1.3*s);c.beginPath();c.moveTo(gx-2*s,gy);c.lineTo(gx+1*s,gy2);c.stroke();c.fillStyle='#141c27';c.beginPath();c.ellipse(gx+3*s,gy2,Math.max(.2,5.3*s*a.gear),Math.max(.2,9*s*a.gear),0,0,2*Math.PI);c.fill();c.fillStyle='#53626f';c.beginPath();c.ellipse(gx+3*s,gy2,Math.max(.15,2.4*s*a.gear),Math.max(.15,4*s*a.gear),0,0,2*Math.PI);c.fill();}c.restore();}
 // Rigid attitude correction: body, plume, nozzle and wing anchors rotate together.
 c.save();c.translate(a.x,a.y);c.rotate(a.attitude);c.translate(-a.x,-a.y);
 c.drawImage(plane,x,y,w,h);
 for(let i=0;i<ns.length;i++){const [nx,ny]=ns[i];jet(c,nx,ny,r,len,thrust,elapsed,i);nozzle(c,nx,ny,r,ry,thrust,elapsed,i);}
 c.save();c.globalCompositeOperation='screen';for(const [nx,ny] of ns){glow(c,nx,ny,r*2.3,ry*1.65,'rgba(255,132,60,.42)',thrust);glow(c,nx,ny,r*.8,ry*.65,'rgba(255,221,166,.55)',thrust);}
 // Short, thin condensation trails appear only after reaching open air.
 if(a.exit>.01){for(const u of [.055,.945]){const [tx,ty]=anchor(u,.71);const l=35+74*a.exit,gg=c.createLinearGradient(tx,ty,tx-l,ty+l*.38);gg.addColorStop(0,rgba(226,245,255,.40*a.exit));gg.addColorStop(1,'rgba(222,242,255,0)');c.fillStyle=gg;poly(c,[[tx,ty-1.2],[tx-l,ty+l*.38+1.5],[tx-l,ty+l*.38-2.4],[tx,ty+1.2]]);c.fill();}}
 c.restore(); // screen blend
 c.restore(); // rigid body transform
 // Contact puffs in front of the wheels, released only at catapult pickup.
 // Each packet is born at a fixed timeline moment and advects aft/sideways.
 if(a.contactSmoke>.001){c.save();for(let wheel=0;wheel<2;wheel++){const [gx,gy]=anchor(wheel===0?.35:.58,.86),s=w/400;
  for(let i=0;i<7;i++){const age=clamp((p-.155-i*.012)/.31);if(p<.155+i*.012)continue;const size=w*(.12+.23*age),dx=(i%2?1:-1)*age*w*.065-w*.22*age,dy=gy+24*s-3*s-age*w*.025;
   c.globalAlpha=a.contactSmoke*(1-age*.62)*(.62-i*.036);c.drawImage(tireVapor,gx+dx-size/2,dy-size*.34,size,size*.50);}
 }c.restore();}
 // Low, near-camera mist rolls away from the portal and fades before the end.
 const mist=Math.sin(Math.PI*ease((p-.69)/.26));if(mist>.001){c.save();for(let i=0;i<5;i++){const q=ease((p-.69)/.26),size=160+i*32;c.globalAlpha=mist*(.12+i*.025);c.drawImage(vapor,(i%2?640:-40)+(i%2?-1:1)*(90-180*q)-size/2,225+i*18,size,size*.36);}c.restore();}
 c.save();c.globalCompositeOperation='screen';
 const speed=ease((p-.23)/.34)*(1-ease((p-.75)/.19));
 for(let i=0;i<22;i++){const q=(p*5.7+i*.618)%1,ang=i*2.39996,dx=Math.cos(ang)*405,dy=Math.sin(ang)*225,px=cam.cx+dx*(.58+q),py=cam.cy+dy*(.58+q);if(px>x-8&&px<x+w+8&&py>y-4&&py<y+h+7)continue;const k=.03+.14*q;c.strokeStyle=rgba(200,230,255,speed*.21*Math.sin(Math.PI*q));c.lineWidth=.55+q*.8;c.beginPath();c.moveTo(px,py);c.lineTo(px+dx*k,py+dy*k);c.stroke();}
 // Localized daylight bloom peaks as the aperture fills the image, then clears.
 const exposure=Math.sin(Math.PI*ease((p-.70)/.23));glow(c,cam.cx,cam.cy,240,145,'rgba(214,239,255,.44)',exposure*.66);c.restore();c.restore();return a;
}
