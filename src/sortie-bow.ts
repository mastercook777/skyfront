import {ease,clamp} from './sortie-timeline';
const W=824,H=464;
type Point=[number,number];
const wide:Point[]=[[508,201],[644,201],[670,223],[670,272],[647,298],[508,298],[485,273],[485,224]];
const close:Point[]=[[369,217],[635,217],[680,247],[680,310],[640,344],[354,344],[324,310],[324,244]];
export function bowGateOpen(progress:number){return ease((clamp(progress)-.13)/.72);}
export function bowCamera(shot:'fortress'|'gate',progress:number){
 const p=clamp(progress),e=ease(p);
 return shot==='fortress'?{zoom:1.012+.105*e,cx:412+75*e,cy:232+7*e}:{zoom:1.018+.21*ease((p-.45)/.55),cx:412+68*e,cy:232+25*e};
}
function path(c:CanvasRenderingContext2D,points:Point[]){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();}
function crop(c:CanvasRenderingContext2D,img:HTMLImageElement,sx:number,sy:number,sw:number,sh:number,x:number,y:number,w:number,h:number){c.drawImage(img,sx*img.naturalWidth/W,sy*img.naturalHeight/H,sw*img.naturalWidth/W,sh*img.naturalHeight/H,x,y,w,h);}
function gates(c:CanvasRenderingContext2D,texture:HTMLImageElement,poly:Point[],open:number){
 const xs=poly.map(q=>q[0]),ys=poly.map(q=>q[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y,half=h/2;
 c.save();path(c,poly);c.clip();
 const displacement=(half+6)*open;
 for(const upper of [true,false]){
  const ly=upper?y-displacement:y+half+displacement;
  c.save();c.beginPath();c.rect(x-1,ly-1,w+2,half+2);c.clip();
  c.fillStyle='#48576d';c.fillRect(x-1,ly-1,w+2,half+2);
  if(upper)crop(c,texture,383,164,233,48,x-1,ly-1,w+2,half+2);
  else crop(c,texture,380,349,240,44,x-1,ly-1,w+2,half+2);
  const shade=c.createLinearGradient(0,ly,0,ly+half);shade.addColorStop(0,'rgba(8,16,31,.20)');shade.addColorStop(.6,'rgba(10,20,36,0)');shade.addColorStop(1,'rgba(3,9,17,.42)');
  c.fillStyle=shade;c.fillRect(x,ly,w,half);
  c.strokeStyle='#1c2634';c.lineWidth=Math.max(1,w*.007);c.beginPath();c.moveTo(x,upper?ly+half:ly);c.lineTo(x+w,upper?ly+half:ly);c.stroke();
  c.strokeStyle='#a3aab1';c.lineWidth=Math.max(.5,w*.003);c.beginPath();c.moveTo(x,upper?ly+half-2:ly+2);c.lineTo(x+w,upper?ly+half-2:ly+2);c.stroke();c.restore();
 }c.restore();
}
function glow(c:CanvasRenderingContext2D,x:number,y:number,r:number,color:string){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}
export function renderBow(c:CanvasRenderingContext2D,fortress:HTMLImageElement,gate:HTMLImageElement,shot:'fortress'|'gate',progress:number){
 const p=clamp(progress),cam=bowCamera(shot,p),open=shot==='gate'?bowGateOpen(p):0,poly=shot==='gate'?close:wide;
 c.save();c.setTransform(c.canvas.width/W,0,0,c.canvas.height/H,0,0);c.clearRect(0,0,W,H);c.fillStyle='#1c518c';c.fillRect(0,0,W,H);
 const dx=Math.max(W-W*cam.zoom,Math.min(0,W/2-cam.cx*cam.zoom)),dy=Math.max(H-H*cam.zoom,Math.min(0,H/2-cam.cy*cam.zoom));
 c.save();c.translate(dx,dy);c.scale(cam.zoom,cam.zoom);
 c.drawImage(shot==='gate'?gate:fortress,0,0,W,H);gates(c,gate,poly,open);
 c.save();c.globalCompositeOperation='screen';
 if(shot==='fortress'){
 const nozzles:Point[]=[[139,337],[226,373],[370,380],[487,410],[609,378]];
 nozzles.forEach((q,i)=>glow(c,q[0],q[1],29,'rgba(65,166,255,'+(.10+.035*Math.sin(p*7+i*1.7))+')'));
 }else{
 const v=.07+.05*Math.sin(p*12);for(const q of [[305,266],[695,266]] as Point[])glow(c,q[0],q[1],24,'rgba(255,166,83,'+v+')');
 const steam=ease((p-.15)/.17)*(1-ease((p-.48)/.26));
 if(steam>0){for(const side of [-1,1])for(let i=0;i<5;i++){const q=(p*2.5+i*.17)%1,x=side<0?338-q*30:665+q*30,y=341+q*8;glow(c,x,y,8+q*15,'rgba(205,225,235,'+(steam*(1-q)*.14)+')');}}
 }c.restore();c.restore();
 if(shot==='gate'){const fade=ease((p-.91)/.09)*.65;c.fillStyle='rgba(4,9,18,'+fade+')';c.fillRect(0,0,W,H);}
 c.restore();return {open,zoom:cam.zoom};
}
