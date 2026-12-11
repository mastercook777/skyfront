import {layeredLaunchPose,ease,clamp} from './sortie-timeline';
type Point=[number,number];
const W=640,H=360;
const ring:Point[]=[[-235,-190],[235,-190],[320,-108],[320,168],[255,215],[-255,215],[-320,168],[-320,-108]];
function polygon(c:CanvasRenderingContext2D,p:Point[],fill:string|CanvasGradient){c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();}
function line(c:CanvasRenderingContext2D,a:Point,b:Point,color:string,width:number){c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=color;c.lineWidth=width;c.stroke();}
function glow(c:CanvasRenderingContext2D,x:number,y:number,r:number,color:string){if(r<=0)return;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);}
function sky(c:CanvasRenderingContext2D,img:HTMLImageElement,p:number){
 const h=H,w=h*img.naturalWidth/img.naturalHeight;const x=(W-w)*(.63-.10*p);c.drawImage(img,x,0,w,h);
}
export function renderLayeredLaunch(c:CanvasRenderingContext2D,plane:HTMLImageElement,skyArt:HTMLImageElement,p:number,elapsed:number){
 const a=layeredLaunchPose(p),vx=480-150*a.exit,vy=170-6*a.exit;
 c.clearRect(0,0,W,H);c.save();
 const jitter=a.shake;c.translate(Math.sin(elapsed*52)*jitter,Math.sin(elapsed*63)*jitter);
 // Slight overscan prevents exposed borders during vibration.
 c.translate(W/2,H/2);c.scale(1.012,1.012);c.translate(-W/2,-H/2);
 sky(c,skyArt,p);
 const camera=21*a.travel,remaining=22-camera;
 // The near wall expands beyond the view while the exit aperture approaches.
 // After the threshold the tunnel is completely behind the camera.
 if(a.exit<.997){
  c.save();c.globalAlpha=1-ease((p-.76)/.12);
  const project=(z:number):Point[]=>{const s=5.6/(z+1.0);return ring.map(([x,y])=>[vx+x*s,vy+y*s]);};
  const depths=[remaining];for(let z=22-2.2;z>camera+.1;z-=2.2)depths.push(z-camera);depths.push(.05);
  const wall=['#384454','#293746','#172637','#253647','#334452','#43505c','#27394b','#354556'];
  for(let i=0;i<depths.length-1;i++){
   const far=project(depths[i]),near=project(depths[i+1]);const s=5.6/(depths[i]+1);
   for(let j=0;j<8;j++){
    const k=(j+1)%8;const g=c.createLinearGradient(far[j][0],far[j][1],near[j][0],near[j][1]);g.addColorStop(0,wall[j]);g.addColorStop(1,j===4||j===5?'#63717b':j===0?'#243342':'#1b2838');
    polygon(c,[far[j],far[k],near[k],near[j]],g);
    line(c,far[j],near[j],'#77818a66',Math.max(.4,s*1.5));
   }
   // Rail strips are projected onto the floor instead of sliding a flat texture.
   const floor=(q:number,t:number):Point=>[vx+q*t,vy+215*t];
   const ns=5.6/(depths[i+1]+1);
   for(const q of [-110,-87,58,81])line(c,floor(q,s),floor(q,ns),q===-87||q===81?'#a2a8a3':'#151f29',Math.max(.8,ns*1.8));
   for(const q of [-158,145])line(c,floor(q,s),floor(q,ns),'#b28a4e',Math.max(.6,ns*1.15));
   // Octagonal ring ribs and inset seams, drawn on top of wall panels.
   c.beginPath();far.forEach((v,j)=>j?c.lineTo(...v):c.moveTo(...v));c.closePath();c.lineWidth=Math.max(1,s*15);c.strokeStyle='#14202d';c.stroke();c.lineWidth=Math.max(.6,s*2);c.strokeStyle='#87939c';c.stroke();
   for(const side of [-1,1]){
    const x=vx+side*285*s,y=vy-67*s;
    const length=Math.max(2,39*s);const height=Math.max(1,7*s);
    glow(c,x,y,27*s,'rgba(79,236,142,.40)');
    c.fillStyle='#144d3d';c.fillRect(x-length/2-2*s,y-height/2-2*s,length+4*s,height+4*s);
    c.fillStyle='#8af8ad';c.fillRect(x-length/2,y-height/2,length,height);
    const gx=vx+side*176*s,gy=vy+210*s;
    glow(c,gx,gy,25*s,'rgba(71,220,127,.3)');c.fillStyle='#8cebaa';c.fillRect(gx-13*s,gy-2*s,26*s,4*s);
   }
  }
  c.restore();
 }
 const width=a.width,height=width*plane.naturalHeight/plane.naturalWidth,x=a.x-width/2,y=a.y-height/2;
 const anchor=(u:number,v:number):Point=>[x+width*u,y+height*v];
 // Detachable gear and contact shadow are independent of the body. The sprite
 // is never morphed; only its pose in the camera's perspective changes.
 if(a.gear>.001){
  c.save();c.globalAlpha=a.gear*(1-a.exit);const floorY=y+height+17*width/400;
  c.fillStyle='#07101c77';c.beginPath();c.ellipse(a.x-4,floorY+4,width*.40,7*width/400,0,0,Math.PI*2);c.fill();
  for(const u of [.35,.58]){const [gx,gy]=anchor(u,.86);const r=9*width/400*a.gear;line(c,[gx,gy],[gx+3,gy+24*width/400*a.gear],'#697783',Math.max(1,width*.012));c.fillStyle='#18212b';c.beginPath();c.ellipse(gx+3,gy+24*width/400*a.gear,r*.65,r,0,0,Math.PI*2);c.fill();}
  c.restore();
 }
 // Blue exhaust is anchored to the two actual nozzles of the illustration.
 const nozzles=[anchor(.258,.727),anchor(.463,.736)];
 const thrust=a.thrust,tail=width*(.07+.37*thrust),r=width*.053;
 c.save();c.globalCompositeOperation='screen';
 for(const [nx,ny] of nozzles){
  const flicker=.90+.10*Math.sin(elapsed*49+nx*.1);
  const g=c.createLinearGradient(nx,ny,nx-tail,ny+tail*.23);g.addColorStop(0,'rgba(205,250,255,'+(.8*thrust)+')');g.addColorStop(.25,'rgba(54,157,255,'+(.62*thrust)+')');g.addColorStop(1,'rgba(30,125,255,0)');
  polygon(c,[[nx+2,ny-r],[nx-tail*flicker,ny+tail*.27],[nx,ny+r]],g);
  glow(c,nx-4,ny,r*2.6,'rgba(55,157,255,'+(.43*thrust)+')');
 }
 c.restore();c.drawImage(plane,x,y,width,height);
 c.save();c.globalCompositeOperation='screen';
 for(const [nx,ny] of nozzles){glow(c,nx,ny,r*1.20,'rgba(57,154,255,'+(.68*thrust)+')');glow(c,nx,ny,r*.65,'rgba(207,248,255,'+(.91*thrust)+')');}
 // Sparse perspective edge streaks and vapour: continuous and seekable.
 const speed=ease((p-.22)/.33)*(1-ease((p-.72)/.20));
 for(let i=0;i<21;i++){const phase=(p*5.6+i*.618)%1,angle=i*2.39996,rx=Math.cos(angle)*390,ry=Math.sin(angle)*225;const px=vx+rx*(.60+phase),py=vy+ry*(.60+phase);if(px>x-4&&px<x+width+4&&py>y&&py<y+height)continue;const k=.035+.16*phase;line(c,[px,py],[px+rx*k,py+ry*k],'rgba(199,229,255,'+(speed*.24*Math.sin(Math.PI*phase))+')',.5+phase);}
 c.restore();c.restore();return a;
}
