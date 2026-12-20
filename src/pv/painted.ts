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
function horizon(c:C,p:number){
 const flash=Math.exp(-Math.abs(p-.28)*33),tail=p<.28?0:Math.exp(-8*(p-.28));
 const x=916,y=451;
 c.save();c.globalCompositeOperation='screen';
 glow(c,x,y,580,'#ff884c',.68*flash+.21*tail);
 glow(c,x,y,168,'#ffae50',.94*flash+.28*tail);
 c.save();c.translate(x,y);c.scale(1,.078);
 glow(c,0,0,469,'#fff5db',flash);c.restore();
 for(let i=0;i<220;i++){
  const f=rand(i+76),w=7+f*114;
  c.fillStyle='#ffc479';c.globalAlpha=(.6*flash+.21*tail)*(1-f);
  c.fillRect(x+w*(rand(i+441)-.5)+5*Math.sin(i+34*p),y+f*239,3+rand(i+200)*24,1.1);
 }
 for(const [u,v,w,h] of [[89,102,51,87],[175,140,26,88],[74,278,59,89],[174,278,23,78],[69,534,71,134],[174,520,23,87],[235,457,23,55]]){
  c.globalAlpha=.35*flash+.09*tail;c.fillRect(u,v,w,h);
 }
 c.restore();
}

export function painted(c:C,img:HTMLImageElement,n:number,p:number){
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
 if(n===17){lens(1);horizon(c,p)}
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
