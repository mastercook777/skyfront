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
function reticle(c:CanvasRenderingContext2D,x:number,y:number,q:number,i:number){
 const size=17-7*q,a=(1-q)*Math.PI/4;c.save();c.translate(x,y);c.rotate(a);
 c.strokeStyle=q>=.999?'#ffdfaa':'#a6e9db';c.shadowColor=c.strokeStyle;c.shadowBlur=2.6;c.lineWidth=1.5;
 for(const sx of [-1,1])for(const sy of [-1,1]){c.beginPath();c.moveTo(sx*size,sy*(size-5));c.lineTo(sx*size,sy*size);c.lineTo(sx*(size-5),sy*size);c.stroke();}
 c.restore();c.fillStyle=q>=.999?'#ffdfaa':'#b1eddf';c.font='bold 9px monospace';c.fillText('0'+(i+1),x+size+4,y-2);
}
// Re-register the approved throttle console in its native 420x504 raster
// coordinates. The glass is the same perspective recess used in renderThrottle.
function fireControl(c:CanvasRenderingContext2D,t:number,consoleArt:HTMLImageElement){
 const q=salvoCue(t),hot=q.locked===4,color=hot?'255,194,111':'96,241,205';
 c.save();c.scale(W/358,H/258);c.translate(-62,-99);c.drawImage(consoleArt,0,0,420,504);
 c.save();outline(c,[[146,155],[419,221],[419,345],[96,281]]);c.clip();c.transform(1,.242,-.397,1,146,155);
 const glass=c.createLinearGradient(0,0,0,132);glass.addColorStop(0,'#0a1e28');glass.addColorStop(.56,'#133b3d');glass.addColorStop(1,'#0a2129');c.fillStyle=glass;c.fillRect(0,0,350,136);
 c.strokeStyle='rgba(151,220,213,.28)';c.lineWidth=.65;
 for(let i=0;i<11;i++){c.beginPath();c.moveTo(10+i*30,19);c.lineTo(10+i*30,111);c.stroke();}
 for(let i=0;i<5;i++){c.beginPath();c.moveTo(6,20+i*23);c.lineTo(327,20+i*23);c.stroke();}
 c.strokeStyle='rgba(141,217,210,.39)';for(let i=1;i<=2;i++){c.beginPath();c.ellipse(164,64,51*i,19*i,0,0,Math.PI*2);c.stroke();}
 const sweep=24+((t*81)%300);const scan=c.createLinearGradient(sweep-40,0,sweep+2,0);scan.addColorStop(0,'rgba(126,244,207,0)');scan.addColorStop(1,'rgba(126,244,207,.19)');c.fillStyle=scan;c.fillRect(sweep-40,15,42,96);
 for(let i=0;i<4;i++){const e=salvoTarget(i,t),x=160+e.x*6.0,y=98-(e.z-31)*2.0;poly(c,[[x,y-4],[x-5,y+3],[x,y+1],[x+5,y+3]],'#d1eeec');reticle(c,x,y,q.lock[i],i);}
 c.fillStyle='#b9e5de';c.font='600 11px monospace';c.fillText('FCS   MULTI TRACK',12,14);
 c.shadowColor='rgb('+color+')';c.shadowBlur=3;c.fillStyle=hot?'#ffe3ae':'#b0f3df';c.font='bold 15px monospace';c.fillText(hot?'LOCKED  04/04':'ACQUIRE  '+q.locked+'/04',12,119);c.shadowBlur=0;
 // Glass sheen and subtle display raster are clipped to the actual instrument.
 c.fillStyle='rgba(0,0,0,.11)';for(let y=0;y<132;y+=3)c.fillRect(0,y,350,.6);
 const sheen=c.createLinearGradient(0,0,330,100);sheen.addColorStop(0,'rgba(230,248,255,.12)');sheen.addColorStop(.44,'rgba(230,248,255,.015)');sheen.addColorStop(1,'rgba(230,248,255,0)');c.fillStyle=sheen;c.fillRect(0,0,350,135);c.restore();
 // Re-light the painted bezel and its top status lamp as the locks resolve.
 c.save();poly(c,[[34,4],[169,39],[165,56],[32,22]],hot?'#ffe4ad':'#b2f3dc');c.restore();glow(c,250,240,132,color,hot?.30:.15);c.restore();
}
// Native 695x504 approved glove/grip illustration. Only the existing red
// control and small thumb region move. The rest of the painting is unchanged.
const thumb:Pt[]=[[201,238],[222,217],[246,211],[268,221],[283,242],[279,265],[256,285],[225,306],[207,316],[194,306],[193,288],[201,267]];
const cap:Pt[]=[[106,188],[147,198],[172,246],[163,327],[131,337],[135,256]];
function releaseControl(c:CanvasRenderingContext2D,t:number,consoleArt:HTMLImageElement,grip:HTMLImageElement){
 const q=salvoCue(t),pressed=q.press,hot=q.fire;
 c.save();c.filter='blur(3px) brightness(.62) saturate(.83)';c.drawImage(consoleArt,-45,-95,390,460);c.restore();
 c.save();c.translate(-8,-2);c.scale(.64,.64);
 c.drawImage(grip,0,0,695,504);
 // The switch is a real recessed part, moved into the grip by a small amount.
 // Sample the approved source painting, instead of drawing a new polygon hand.
 if(pressed>.001){
  c.save();outline(c,cap);c.clip();c.fillStyle='#321d24';c.fillRect(90,173,100,175);c.translate(-3*pressed,4*pressed);c.drawImage(grip,0,0,695,504);c.restore();
  // Fill the vacated part of the thumb with the existing grip's dark occlusion;
  // re-composite the original thumb pixels around its base joint.
  c.save();outline(c,thumb);c.clip();const sh=c.createLinearGradient(190,240,280,310);sh.addColorStop(0,'#211e2a');sh.addColorStop(1,'#554653');c.fillStyle=sh;c.globalAlpha=pressed*.88;c.fillRect(185,200,110,125);c.restore();
  c.save();c.translate(269,234);c.rotate(.055*pressed);c.translate(-269-24*pressed,-234-6*pressed);outline(c,thumb);c.clip();c.drawImage(grip,0,0,695,504);c.restore();
 }
 // A narrow reflected warm light on the existing red switch is registered
 // to its pressed pose, with a separate emissive highlight.
 if(hot){c.save();outline(c,cap.map(([x,y])=>[x-3*pressed,y+4*pressed] as Pt));c.clip();c.globalCompositeOperation='screen';const light=c.createLinearGradient(115,195,165,330);light.addColorStop(0,'rgba(255,220,152,.86)');light.addColorStop(.55,'rgba(255,107,43,.56)');light.addColorStop(1,'rgba(244,73,33,.12)');c.fillStyle=light;c.fillRect(90,178,100,170);c.restore();glow(c,151,243,112,'255,160,76',.25);}
 else glow(c,151,243,74,'142,183,218',.11);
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
