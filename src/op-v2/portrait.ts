import {decodeAssetImage,releaseAssetImage} from '../asset-network';
import {TITLE_ANCHOR} from '../sortie-timeline';
import {blink,catchlight,glow} from './cast';

type C=CanvasRenderingContext2D;
const path=(d:string)=>new Path2D(d);
const neck=[
 path('M0 0H581V250L395 279L366 300L323 294L276 268L256 248L219 271H0Z'),
 path('M0 0H649V266L491 284L453 321L412 305L368 279L338 300L260 266L199 209H0Z')
];
const body=[
 path('M0 272L239 272L254 243L294 271L373 287L481 315L581 319V760H0Z'),
 path('M93 760L113 531Q198 351 245 269L282 209L485 207L538 250L602 327L649 441V760Z')
];
const fall=path('M269 160L310 215L315 323L241 390L212 436L203 756H0V203Z');
const side=path('M220 229L308 177L302 323L184 474L141 685L-41 760L-42 294Z');
const forelocks=[
 [path('M210 40L271 31L375 52Q337 138 279 156L242 175L128 180L119 42Z'),path('M359 59Q397 109 372 160L330 214L351 160L346 120Z')],
 [path('M330 10L437 0L465 73Q358 139 299 130L277 81Z'),path('M478 56Q514 144 437 208L466 147L458 99Z')]
];
function pivot(c:C,x:number,y:number,z:number){
 c.translate(x,y);c.rotate(z);c.translate(-x,-y);
}
// Wind reaches the locks in sequence. Tips integrate a slower wave than roots.
// Evaluate the travelling wave at absolute time for repeatable review seeks.
function gust(t:number,i:number){
 const phase=t-.172*i;
 return .44*Math.sin(phase*2.52)+.21*Math.sin(phase*4.75+.6)+
   .88*Math.pow(Math.max(0,Math.cos(phase*1.31-.54)),4);
}
function strand(c:C,rose:boolean,x:number,y:number,dx:number,dy:number,width:number,t:number,i:number){
 const a=gust(t,i),b=gust(t-.36,i),s=rose?(x>490?.38:1):.38;
 const u=x+.45*dx-19*s*a,v=y+dy*.21-18*s*a;
 const m=x+dx*.61-30*s*b,n=y+dy*1.12-32*s*b;
 const ex=x+dx-41*s*b,ey=y+dy-46*s*gust(t-.6,i);
 c.beginPath();c.moveTo(x,y);c.bezierCurveTo(u,v,m,n,ex,ey);
 c.bezierCurveTo(m+width*.85,n-width,u+width,v+width,x,y);
 const g=c.createLinearGradient(x,y,ex,ey);
 g.addColorStop(0,rose?'#734356':'#42323b');g.addColorStop(.38,rose?'#9f6a7d':'#674e50');g.addColorStop(1,rose?'#492738':'#241b23');
 c.fillStyle=g;c.fill();c.lineWidth=1;c.strokeStyle=rose?'#452333':'#271e28';c.stroke();
 c.beginPath();c.moveTo(x,y);c.bezierCurveTo(u,v,m,n,ex,ey);
 c.strokeStyle=rose?'#ffced78a':'#f2c4ae80';c.stroke();
}
export class LivingPortrait{
 private art=new Image();
 private c:C;
 private key=-100;
 private op:number;
 constructor(private canvas:HTMLCanvasElement,operator:boolean){
  this.op=Number(operator);this.c=canvas.getContext('2d')!;
  this.art.src=import.meta.env.BASE_URL+'op/cast-v2/'+(operator?'operator':'pilot')+'.webp';
 }
 async prepare(){
  await decodeAssetImage(this.art);
  this.canvas.height=960;this.canvas.width=Math.round(960*this.art.naturalWidth/this.art.naturalHeight);
 }
 draw(time:number,reduced:boolean){
  const frame=reduced?0:Math.floor((time-TITLE_ANCHOR)*30);
  if(this.key===frame)return;this.key=frame;
  const t=frame/30,i=this.op,rose=!!i,c=this.c;
  const breath=reduced?0:Math.sin(t*(rose?1.89:1.58)+i),look=reduced?0:Math.sin(t*1.18+i)+.46*Math.sin(t*2.43);
  const wind=(k:number)=>reduced?0:gust(t,k);
  const W=760*this.art.naturalWidth/this.art.naturalHeight;
  const draw=(mask:Path2D)=>{
   c.save();c.clip(mask);c.drawImage(this.art,0,0,W,760);c.restore();
  };
  c.clearRect(0,0,this.canvas.width,this.canvas.height);
  c.save();c.scale(960/760,960/760);c.translate(0,5);
  // Long hair is behind the headset and shoulders, with an independently
  // weighted outside lock. The root is buried beneath the headset.
  if(rose){
   c.save();c.translate(-3*look,3*breath);
   pivot(c,307,170,.022+.06*wind(2));draw(fall);
   pivot(c,260,248,.058+.091*wind(4));draw(side);c.restore();
   strand(c,true,285,157,-361,350,32,t,2);
   strand(c,true,244,254,-335,325,13,t,4);
   strand(c,true,254,242,-271,401,26,t,6);
   strand(c,true,310,141,-354,275,4,t,8);

  }
  c.save();c.translate(0,-5.9*breath);pivot(c,318,760,.007*breath);
  draw(body[i]);
  c.save();
  c.globalCompositeOperation='source-atop';
  const wash=c.createLinearGradient(0,347,0,760);
  wash.addColorStop(0,'#4783be00');wash.addColorStop(1,'#091f4091');
  c.fillStyle=wash;c.fillRect(-156,347,960,440);c.restore();
  // The head follows the thorax late, counter-rotating at the base of the skull.
  c.translate(0,2*breath);pivot(c,rose?405:318,rose?293:266,.023*look-.006*breath);
  draw(neck[i]);
  const age=t%(rose?10.85:12.4),delays=rose?[2.8,7.24]:[4.45,9.63];
  if(!reduced){
   for(const a of delays)blink(c,rose,age-a);
   if(!delays.some(a=>age>=a&&age<=a+.16)){
    const shine=.23+.43*Math.pow(Math.max(0,Math.cos(t*2+i)),8);
    if(rose){catchlight(c,412,185,shine);catchlight(c,499,202,shine)}
    else{catchlight(c,318,177,shine);catchlight(c,395,188,shine)}
   }
   if(rose)glow(c,332,197,14,22,'#78efff',.45+.27*Math.sin(t*2.4));
  }
  for(const [k,mask] of forelocks[i].entries()){
   c.save();pivot(c,rose?451:357,rose?65:60,.069*wind(k+1));draw(mask);c.restore();
  }
  if(rose){
   strand(c,true,513,88,17,235,7,t,0);
   strand(c,true,546,107,13,148,5,t,1);
   strand(c,true,495,60,-51,130,5,t,1);
   strand(c,true,352,56,-141,186,4,t,3);
  }else{
   strand(c,false,309,41,-157,52,13,t,0);
   strand(c,false,270,71,-134,89,9,t,2);
   strand(c,false,250,111,-114,86,5,t,4);
   strand(c,false,371,74,-36,127,5,t,1);
  }
  glow(c,rose?483:384,52,197,186,'#ffe3bf',.105+.036*breath);
  c.restore();c.restore();
 }
 dispose(){releaseAssetImage(this.art)}
}
