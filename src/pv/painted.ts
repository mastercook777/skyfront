import {rand} from './stage';
import {smooth} from './edit';
import {line,type C} from './atlas';

function glow(c:C,x:number,y:number,r:number,color:string,opacity:number){
 c.save();c.globalAlpha=opacity;
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(1,color+'00');
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
}

function dust(c:C,p:number,wind:number){
 for(let i=1;i<=90;i++){
  const x=(rand(i)*1800+wind*p+1800)%1800-100;
  const y=rand(i+301)*880+p*36+Math.sin(i+p*8)*6;
  c.fillStyle='rgba(255,238,200,'+(.21+.18*Math.sin(i+11*p))+')';
  c.beginPath();c.arc(x,y,.55+rand(i+65)*1.85,0,7);c.fill();
 }
}

function sea(c:C,p:number,x:number,y:number,w:number,h:number,ink:string){
 for(let i=0;i<230;i++){
  const f=rand(i+20),k=Math.max(0,Math.sin(27*p+rand(i+71)*73));
  c.globalAlpha=.59*k**5;
  c.fillStyle=ink;
  c.fillRect(x+w*rand(i+138)+8*Math.sin(i+6*p),y+h*f,3+f*14,1+f);
 }
 c.globalAlpha=1;
}
function windowSeat(c:C,img:HTMLImageElement,p:number){
 // Hold the cabin moulding on a fixed registration. Move only the view through the opening.
 c.drawImage(img,0,0,1600,900);
 c.save();
 c.beginPath();c.moveTo(310,-10);c.lineTo(1265,-10);
 c.bezierCurveTo(1535,76,1538,780,1191,856);c.lineTo(334,867);
 c.bezierCurveTo(51,804,56,105,310,-10);c.clip();
 c.drawImage(img,-8,-6,1616,912);
 c.save();
 c.beginPath();c.moveTo(118,476);c.lineTo(296,429);c.lineTo(1060,693);
 c.lineTo(998,895);c.lineTo(95,903);c.closePath();c.clip();
 const veil=c.createLinearGradient(0,478,0,851);
 veil.addColorStop(0,'#ffffef00');veil.addColorStop(1,'#fff7df6b');
 c.fillStyle=veil;
 for(let i=0;i<36;i++){
  const x=(rand(i)*1640+440*p)%1640-290,y=664+rand(i+401)*219;
  c.beginPath();c.ellipse(x,y,72+rand(i+5)*62,53+rand(i+20)*58,0,0,7);c.fill();
 }
 c.restore();
 // A separate rigid insert of the wing pivots about the root.
 c.save();
 c.beginPath();c.moveTo(226,313);c.lineTo(304,318);c.lineTo(395,386);
 c.lineTo(1510,520);c.lineTo(1510,920);c.lineTo(980,920);c.lineTo(1052,687);
 c.lineTo(301,421);c.closePath();c.clip();
 c.translate(1420,636);c.rotate(.0017*Math.sin(44*p)+.0008*Math.sin(97*p));c.translate(-1420,-636);
 c.drawImage(img,-8,-6,1616,912);c.restore();
 for(let i=0;i<6;i++)glow(c,1800-340*p-274*i,780+58*Math.sin(i+3*p),240,'#fffcdf',.12);
 for(let i=0;i<3;i++)line(c,108+74*i+120*p,0,615+74*i+120*p,900,'#fbf6cc0e',i?19:92);
 glow(c,1130-189*p,506,142,'#fff2b9',.55*Math.sin(Math.PI*p));
 c.restore();
}
// The light leads the location recording. The camera is bolted to the house,
// so it does not move until the pressure front actually reaches the street.
export function impactAt(t:number){
 const elapsed=Math.max(0,t-93.51),v=Math.exp(-4.65*elapsed);
 return {dx:v*(13*Math.sin(65*elapsed)-6*Math.sin(97*elapsed)),
  dy:v*(-24*Math.sin(48*elapsed)-7*Math.sin(117*elapsed)),
  roll:v*.011*Math.sin(43*elapsed),front:smooth(t,91.48,93.52)};
}
function horizon(c:C,img:HTMLImageElement,p:number,fire?:HTMLImageElement){
 const t=90+5*p,dt=t-91.4;
 const {dx,dy,roll,front}=impactAt(t);
 c.save();c.translate(800+dx,450+dy);c.rotate(roll);c.scale(1.077,1.077);c.translate(-800,-450);
 c.drawImage(img,0,0,1600,900);
 const x=909,y=453;
 if(dt<0){c.restore();return}
 if(fire){
  c.globalAlpha=smooth(dt,0,.19);c.drawImage(fire,0,0,1600,900);c.globalAlpha=1;
 }
 const flash=Math.exp(-dt*7.8),residual=Math.exp(-dt*1.56);
 c.save();c.globalCompositeOperation='screen';
 glow(c,x,y,1230,'#ffefe0',.93*flash+.22*residual);
 glow(c,x,395,653,'#ff7839',.61*residual);
 // A low rolling bank of smoke lit from within. No view of the firing side.
 c.save();c.beginPath();c.rect(0,0,1600,y+1);c.clip();
 const grow=.18+.82*(1-Math.exp(-dt*2.39));
 for(let i=0;i<65;i++){
  const offset=(rand(52+i)-.5)*2,r=(18+rand(i+713)*38)*grow;
  const u=x+offset*212*grow,v=y-(1-offset*offset)*(16+rand(i+317)*61)*grow-8*dt;
  glow(c,u,v,r,'#ff923e',(.28+rand(i+27)*.4)*residual);
 }
 glow(c,x,y-12,205*grow,'#ffe8ac',Math.min(1,.22+residual));
 glow(c,x,y,92*grow,'#fffde9',Math.min(1,residual*2.1));
 c.restore();
 c.save();c.translate(x,y);c.scale(1,.062);
 glow(c,0,0,910,'#fff5db',.88*flash+.33*residual);c.restore();
 for(let i=0;i<330;i++){
  const f=rand(i+76),w=36+f*224;
  c.fillStyle='#ffc479';c.globalAlpha=(.41*flash+.55*residual)*(1-f);
  c.fillRect(x+w*(rand(i+441)-.5)+5*Math.sin(i+34*p),y+f*213,3+rand(i+200)*30,1.5);
 }
 // The near side of the pressure ring races across the bay.
 const u=front*front,r=12+u*1124;
 if(front>0&&t<93.65){
  c.save();c.beginPath();c.moveTo(345,508);c.lineTo(617,508);c.lineTo(617,453);c.lineTo(1600,453);c.lineTo(1600,600);c.lineTo(836,688);c.lineTo(345,571);c.closePath();c.clip();
  c.globalAlpha=.44*smooth(dt,0,.27)*(1-smooth(t,93.35,93.61));
  for(let i=0;i<12;i++){
   c.strokeStyle=i===0?'#fff6cd':'#ffd9b51b';c.lineWidth=i===0?2.5:6;
   c.beginPath();c.ellipse(x,y,r*(1-.014*i),r*(.198-.004*i),0,0,Math.PI);c.stroke();
  }
  c.restore();
 }
 for(const [u,v,w,h] of [[89,102,51,87],[175,140,26,88],[74,278,59,89],[174,278,23,78],[69,534,71,134],[174,520,23,87],[235,457,23,55]]){
  c.fillStyle='#ffd699';c.globalAlpha=.53*flash+.18*residual;c.fillRect(u,v,w,h);
 }
 c.restore();c.restore();
 if(t>=93.51){
  const d=t-93.51;
  glow(c,680,535,1180,'#e0d9bb',.23*Math.exp(-5*d));
  for(let i=0;i<87;i++){
   const a=rand(i+129);c.fillStyle='#0b1522';c.globalAlpha=.8*(1-smooth(d,.33,1.31));
   c.fillRect(194+rand(i+382)*1299+d*222*(a-.3),657+rand(i)*269-527*a*d+366*d*d,1+a*6,2+a*3);
  }
  c.globalAlpha=1;
 }
 c.fillStyle='#020611';c.globalAlpha=smooth(t,94.67,95);c.fillRect(0,0,1600,900);c.globalAlpha=1;
}
export function painted(c:C,img:HTMLImageElement,n:number,p:number,fire?:HTMLImageElement){
 c.save();
 const lens=(z:number,x=.5,y=.5)=>c.drawImage(img,(1-z)*1600*x,(1-z)*900*y,1600*z,900*z);
 if(n===4)windowSeat(c,img,p);
 if(n===5)lens(1.054,p,.315);
 if(n===6){lens(1);dust(c,p,64)}
 if(n===8){
  const up=smooth(p,.14,.73);
  lens(1.37+.23*up,.41+.17*up,1-up);
  glow(c,250,42,540,'#fff0c3',.27+.11*Math.sin(p*7));
 }
 if(n===10){
  lens(1+.115*smooth(p,.3,1),.73,.46);
  sea(c,p,256,401,112,120,'#ffffea');
  glow(c,1130,275,209,'#f4fcff',.35*Math.sin(p*Math.PI));
 }
 if(n===11){
  lens(1.18,smooth(p,.25,1),.72);
  const x=1595-360*smooth(p,.25,1);
  line(c,x,0,x-200,900,'#ffedbb11',110);
  dust(c,p,45);
 }
 if(n===15){
  lens(1.1,p,.56);
  sea(c,p,342,592,1250,277,'#bdd8e2');
  for(let i=0;i<440;i++){
   const x=rand(i)*1810-210*p,y=(rand(i+800)*990+3100*p)%990;
   line(c,x,y,x-4,y+16,'#e9ffff36',.9);
  }
 }
 if(n===17)horizon(c,img,p,fire);
 if(n===19){
  lens(1+.08*smooth(p,.38,1),.69,.56);
  dust(c,p,178);glow(c,213,135,455,'#ffcf72',.43);
 }
 if(n===20||n===21){
  // Cross the quay on the pull-back. Follow the formation down after the cut.
  if(n===20)lens(1.39-.18*p,.22+.29*p,.67);
  else lens(1.26-.26*smooth(p,.21,.82),.39+.24*p,0);
  c.fillStyle='#0b183442';c.fillRect(0,0,1600,900);
  for(let i=0;i<58;i++){
   const u=(rand(i+508)+p*.71)%1;
   c.globalAlpha=.14+.53*Math.sin(Math.PI*u);
   c.fillStyle='#ffbc66';c.fillRect(rand(i+113)*1820-150+75*u,888-385*u,2,3);
  }
  c.globalAlpha=1;
  if(n===21)for(let i=0;i<15;i++){
   const f=(p-rand(i+810)*.74)*6;
   if(f<0||f>1)continue;
   const x=1900*rand(i+67)-160,y=960-1150*f;
   line(c,x+360*f,y,x+360*f+17,y-54,'#ffda87cc',2);
  }
 }
 if(n===28&&p<.25){
  lens(1.075-.075*smooth(p,.03,.25),.68,.52);
  glow(c,920,599,480,'#77deff',.33*smooth(p,.09,.23));
 }
 c.restore();
}

// The last landing throws dust through the lens. One clock and the
// same seeded turbulence continue into the wrecked terminal.
export function curtain(t:number){
 return smooth(t,115.09,115.94)*(1-smooth(t,116.04,116.75));
}
export function wake(){
 const sheet=document.createElement('canvas');
 sheet.width=512;sheet.height=288;
 const c=sheet.getContext('2d')!,pixels=c.createImageData(512,288);
 const grid=Float32Array.from({length:65536},(_,i)=>rand(i+347));
 function sample(x:number,y:number){
  const a=Math.floor(x),b=Math.floor(y);
  const u=smooth(x-a),v=smooth(y-b);
  const i=(a&255),j=(a+1)&255,k=(b&255)*256,l=((b+1)&255)*256;
  return (grid[k+i]*(1-u)+grid[k+j]*u)*(1-v)+(grid[l+i]*(1-u)+grid[l+j]*u)*v;
 }
 for(let y=0;y<288;y++)for(let x=0;x<512;x++){
  let density=0;
  for(let j=0;j<7;j++){
   const f=2**j;
   density+=sample(x*f/95,y*f/74)*.43/f**.77;
  }
  const i=4*(y*512+x);
  pixels.data.set([29+123*density,47+119*density,64+111*density,255],i);
 }
 c.putImageData(pixels,0,0);
 return (ctx:C,t:number)=>{
  const f=t-116,alpha=curtain(t);
  ctx.save();
  ctx.globalAlpha=alpha;
  ctx.drawImage(sheet,-320-298*f,-285-255*f,2280,1470);
  ctx.globalAlpha=alpha*.54;
  ctx.drawImage(sheet,-180+156*f,-360-290*f,2310,1590);
  const warm=ctx.createLinearGradient(0,0,0,900);
  warm.addColorStop(0,'#8c574500');warm.addColorStop(1,'#f49c5bb3');
  ctx.globalAlpha=alpha*(1-smooth(t,115.54,116.24));
  ctx.fillStyle=warm;ctx.fillRect(0,0,1600,900);
  for(let i=0;i<64;i++){
   const u=f+1;
   ctx.globalAlpha=alpha*(.2+.65*rand(i+20));
   const x=rand(i+56)*1950-319*u,y=1080-rand(i+113)*900*u;
   line(ctx,x,y,x+4,y+6,f<0?'#ffd393':'#ede8dd',1.6);
  }
  ctx.restore();
 };
}
