import type {SceneScope} from './scene-scope';
import {ease} from './departure-time';

const plates=['radio','ready','pilot','arm','panel'] as const;
type Plate=typeof plates[number];
type Images=Record<Plate,HTMLImageElement>;
type Pen=CanvasRenderingContext2D;

// Cue everything from launch so a fighter already on its pad gets the same dialogue.
export function boardAt(t:number,release:number){
 const run=t-release;
 // Snap only floating point noise at the edit boundaries.
 const d=Math.round(run*100000)/100000;
 const rose=d>=-4.07&&d< -2.88, ash=d>=-1.85&&d<-.60, grip=d>=-.60&&d<.06;
 const reveal=rose?ease(d,-4.07,-3.92)*(1-ease(d,-3.02,-2.88)):
  ease(d,-1.85,-1.69)*(1-ease(d,.01,.06));
 return {shot:rose?'rose':ash?'ash':grip?'grip':'clear',reveal,d,
  lifted:d>=-1.38,thrust:ease(d,-.21,0),green:d>=0} as const;
}
type Beat=ReturnType<typeof boardAt>;

function edge(c:Pen,path:Path2D,color:string){
 c.strokeStyle='#071125';c.lineWidth=10;c.stroke(path);
 c.strokeStyle=color;c.lineWidth=3;c.stroke(path);
}
function radiance(c:Pen,x:number,y:number,r:number,color:string){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(1,'transparent');
 c.save();c.globalCompositeOperation='screen';c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
}
// The native radio plate supplies the open exposure. The other keys replace
// the whole lower-lip shadow as well as the gap, in the same plate coordinates.
function radioMouth(c:Pen,age:number){
 const key=[0,0,1,2,2,1,1,0,1,2,2,1,1,0,0,0,0,0,0,0,0,0,0,1,2,2,1,0,1][Math.floor(age*24)]??0;
 if(key===2)return;
 const skin=c.createLinearGradient(749,730,838,733);
 skin.addColorStop(0,'#d6a19c');skin.addColorStop(.8,'#d49591');skin.addColorStop(1,'#d9aba0');
 c.fillStyle=skin;c.fill(new Path2D('M738 738 Q779 700 847 709 L816 766 L792 798 L768 786 L764 771Z'));
 c.fillStyle='#723e4d';c.fill(new Path2D(key?'M774 772Q791 765 809 765L794 782Z':'M775 760Q789 754 805 755L793 768Z'));
 c.fillStyle='#492136';
 c.fill(new Path2D(key?'M743 740Q788 718 837 716Q802 751 743 740':'M742 740Q785 723 837 718Q795 727 749 744Z'));
 if(key){c.fillStyle='#e4d6de';c.fill(new Path2D('M757 735Q797 722 826 720Q803 732 757 735'));}
 c.fillStyle='#ffd6c9';c.fill(new Path2D(key?'M785 747L816 741Q801 750 785 747':'M783 736L809 731Q799 738 783 736'));
}
function drawRose(c:Pen,w:number,a:Images,b:Beat){
 const age=b.d+4.07,progress=ease(age,0,1.19);
 const p=new Path2D();
 p.moveTo(.618*w,-8);p.lineTo(.743*w,525);p.lineTo(w+8,446);p.lineTo(w+8,-8);
 c.save();c.translate(w*.395*(1-b.reveal),0);
 c.save();c.clip(p);
 const scale=Math.max(w*.428,495)/1086*(1+.065*progress);
 // Reverse screen direction for the answering shot. The headset and face share one transform.
 c.translate(.652*w,Math.min(234,scale*486)-8*progress);
 c.rotate(-Math.atan(.085*w/525));
 c.scale(-scale,scale);c.translate(-1086,-520);
 c.drawImage(a.radio,0,0,1086,1448);radioMouth(c,age);
 radiance(c,396,518,135,'#5ff8ff42');radiance(c,580,68,540,'#ff292826');
 c.restore();edge(c,p,'#d4f6ff');c.restore();
}

function drawEyes(c:Pen,w:number,a:Images,b:Beat){
 const raised=b.lifted;
 const age=b.d+1.38;
 const zoom=1+.08*ease(age,0,.18)+.055*ease(age,.14,.78);
 const s=Math.max(w/1040,1.14)*zoom;
 const settle=raised?Math.exp(-age*17)*Math.sin(age*41)*10:0;
 c.save();c.translate(w*.556-19*ease(age,.03,.78),117+settle+(raised?0:16));
 c.scale(s,s);c.translate(-994,raised?-409:-510);
 c.drawImage(raised?a.pilot:a.ready,0,0,1672,941);
 if(raised){
  c.save();
  c.clip(new Path2D('M680 354L720 310Q1085 453 1234 215Q1216 470 1107 590L972 620L870 567L706 455Z'));
  c.globalCompositeOperation='screen';
  c.transform(1,-.22,-.38,1,1170-445*age,261);
  c.fillStyle='#a6f4ff2a';c.fillRect(0,0,28,440);c.fillRect(38,0,3,440);
  c.fillStyle='#ff50264d';
  for(let i=-5;i<6;i++)c.fillRect(i*68,248,34,7);
  c.restore();
  radiance(c,850,420,114,'rgba(109,241,255,'+(.26*(1-ease(age,0,.21)))+')');
 }
 c.restore();
}

function drawGrip(c:Pen,w:number,a:Images,b:Beat){
 const q=b.thrust,takeup=ease(b.d,-.57,-.42);
 const s=w/1580;
 c.save();c.translate(w*.5,113);c.scale(s,s);c.translate(-836,-446);
 c.drawImage(a.panel,0,0,1672,941);
 const light=b.green?'#5fffb7':'#ff7353';
 c.save();c.transform(.97,.18,-.27,.97,197,272);
 c.fillStyle=light;c.font='italic 900 72px Arial';
 c.fillText(b.green?'LAUNCH':'STANDBY',34,148);
 for(let i=0;i<19;i++){
  c.globalAlpha=b.green||i<3+15*q?1:.24;
  c.fillRect(35+i*24,176,18,16);
 }
 c.restore();
 // Pivot below the crop. The foreground wrist and grip stay registered through the stroke.
 const angle=.22+.045*takeup-.52*q;
 c.save();c.translate(1040-95*q,886-50*q);c.rotate(angle);
 c.scale(.94,.94);c.translate(-399,-842);c.drawImage(a.arm,0,0,1774,887);c.restore();
 radiance(c,601,486,552,b.green?'#34ffada6':'#ff452735');
 c.restore();
}

function drawBand(c:Pen,w:number,a:Images,b:Beat){
 const p=new Path2D();
 p.moveTo(-8,264);p.lineTo(w+8,175);p.lineTo(w+8,-8);p.lineTo(-8,-8);
 c.save();c.translate(0,-301*(1-b.reveal));
 c.save();c.clip(p);
 if(b.shot==='ash')drawEyes(c,w,a,b);else drawGrip(c,w,a,b);
 c.restore();edge(c,p,b.green?'#71ffbd':'#dcf6ff');c.restore();
}

export function departureBoard(scope:SceneScope,reel:HTMLElement,refresh:()=>void){
 const canvas=document.createElement('canvas');
 canvas.className='dep-board';canvas.hidden=true;reel.prepend(canvas);
 const ctx=canvas.getContext('2d');
 const art:Partial<Images>={};
 void Promise.all(plates.map(async id=>{
  const img=scope.image(new Image());
  img.src=import.meta.env.BASE_URL+'op/direction/'+id+'.webp';
  await img.decode();
  art[id]=img;
 })).then(()=>{if(scope.active){canvas.dataset.ready='true';refresh();}})
 .catch(()=>{canvas.dataset.ready='failed';});
 let width=0;
 function draw(t:number,release:number,on:boolean){
  const beat=boardAt(t,release);
  canvas.dataset.shot=on?beat.shot:'clear';
  canvas.hidden=!on||beat.shot==='clear'||canvas.dataset.ready!=='true'||!ctx;
  if(canvas.hidden||!ctx)return;
  const w=Math.round(720*reel.clientWidth/Math.max(reel.clientHeight,1));
  if(w!==width){
   width=w;canvas.width=w;canvas.height=720;
  }
  ctx.clearRect(0,0,w,720);
  if(beat.shot==='rose')drawRose(ctx,w,art as Images,beat);
  else drawBand(ctx,w,art as Images,beat);
 }
 return {draw};
}
