import {decodeDeparturePlate} from './asset-network';
import {bastionCall,drawVeteran,veteranBeat} from './bastion-departure';
import {radioAct,radioExpression} from './departure-radio';
import type {SceneScope} from './scene-scope';
import {ease} from './departure-time';
import {tracks,voiceCel} from './rose-mouth-track';

const plates=['radio','ready','pilot','arm','panel'] as const;
type Plate=typeof plates[number];
type Images=Record<Plate,HTMLImageElement>;
type Pen=CanvasRenderingContext2D;

// P02 R7B is the same recording used in Rose D11. Reuse its phoneme
// marks only. This portrait has a different camera and native registration.
const clearanceTrack=tracks.findIndex(t=>t.take==='op.launch.r7b');
export const roseReviewEnd=-1.85;
export function clearanceAt(d:number,flight:boolean){
 const age=Math.round((d+4.07)*100000)/100000;
 return {age,cel:voiceCel(clearanceTrack,age),scale:flight?.70:.78,
  lift:flight?60:0};
}

// Cue everything from launch so a fighter already on its pad gets the same dialogue.
export function boardAt(t:number,release:number){
 const run=t-release;
 // Snap only floating point noise at the edit boundaries.
 const d=Math.round(run*100000)/100000;
 const rose=d>=-4.18&&d<roseReviewEnd, ash=d>=-1.85&&d<-.60, grip=d>=-.60&&d<.06;
 const reveal=rose?ease(d,-4.18,-4.03)*(1-ease(d,-1.92,roseReviewEnd)):
  ease(d,-1.85,-1.69)*(1-ease(d,.01,.06));
 return {clearance:rose?clearanceAt(d,release<8):null,shot:rose?'rose':ash?'ash':grip?'grip':'clear',reveal,d,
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
// Native 1086 × 1448 radio cel. Keep the original wide vowel, including
// its ink and lip shadow. The remaining poses follow the same rising lip line.
const mouthKeys=[
 ['M743 740Q777 725 796 726Q812 722 838 717Q824 724 802 729Q776 731 748 743Z',
  'M771 761Q789 753 805 754Q802 761 791 766Z','M783 736L805 732Q798 737 783 736'],
 ['M743 740Q778 724 797 723Q818 719 837 717Q817 741 776 742Z',
  'M771 769Q789 760 807 761Q804 768 793 775Z','M783 747L809 741Q800 748 783 747'],
 ['M743 740Q775 721 798 720Q824 718 839 715Q819 760 743 740Z',
  'M772 777Q791 768 809 769Q805 779 793 785Z','M778 752L810 748Q801 755 778 752'],
 null,
 ['M762 738Q788 718 826 719Q824 750 795 750Q774 747 762 738Z',
  'M777 780Q793 773 808 773Q805 783 795 789Z','M786 755L806 752Q798 758 786 755']
];
function radioMouth(c:Pen,key:number){
 const pose=mouthKeys[key];if(!pose)return;
 const skin=c.createLinearGradient(749,730,838,733);
 skin.addColorStop(0,'#d6a19c');skin.addColorStop(.8,'#d49591');skin.addColorStop(1,'#d9aba0');
 c.fillStyle=skin;c.fill(new Path2D('M737 737 Q779 700 846 709 L815 765 L809 787 L791 796 L768 787 L763 765Z'));
 const [gap,shadow,shine]=pose;
 c.fillStyle='#783f50';c.fill(new Path2D(shadow));
 c.fillStyle='#492136';c.fill(new Path2D(gap));
 if(key===1||key===2){
  c.fillStyle='#e4d6de';c.fill(new Path2D(key===1?'M761 735Q798 723 827 720Q801 729 761 735':'M757 735Q793 719 830 719Q813 732 757 735'));
 }
 if(key===2||key===4){
  c.fillStyle='#ad5a6d';c.fill(new Path2D(key===2?'M761 740Q780 737 811 740Q786 747 761 740':'M777 743Q790 739 809 743Q795 751 777 743'));
 }
 c.fillStyle='#ffd6c9';c.fill(new Path2D(shine));
}
function drawRose(c:Pen,w:number,a:Images,b:Beat,veteran:boolean){
 const {age,cel,scale:frame,lift}=b.clearance!;
 const expressionTime=veteran?age*1.16:age;
 const {dip,focus,follow,lid,zoom}=radioAct(expressionTime);
 const p=new Path2D();
 p.moveTo(.618*w,-8);p.lineTo(.743*w,525);p.lineTo(w+8,446);p.lineTo(w+8,-8);
 c.save();c.translate(w*(1-frame)+w*.395*(1-b.reveal),-lift);c.scale(frame,frame);
 c.save();c.clip(p);
 // Pin the window to the deck, framing on the near eye. Carry the
 // camera past the entrance, then push in on the clearance, inside the matte.
 const s=Math.max(w*.487,514)/1086*zoom;
 c.fillStyle='#131425';c.fill(p);
 c.translate(w*(.819+.019*follow-.009*focus+lift*.00032),177+lift/frame-lift*.16+23*dip-13*focus-12*follow);
 c.rotate(-Math.atan(.085*w/525)-.044*dip+.029*focus);
 c.scale(-s,s);c.translate(-711,-518);
 c.drawImage(a.radio,0,0,1086,1448);
 radioExpression(c,expressionTime,lid);
 radioMouth(c,veteran?bastionCall(age):cel);
 // Reflection on the receiver answers the spoken call, then the deck
 // warning fades into cool console light on the second phrase.
 const receiverPulse=ease(age,1.54,1.76)*(1-ease(age,1.79,2.17));
 radiance(c,468,550,153,'rgba(82,244,255,'+(.17+.39*ease(age,-.03,.12)*(1-ease(age,.21,.64))+.21*receiverPulse)+')');
 radiance(c,428,106,597,'rgba(255,48,39,'+(.08+.28*(1-focus)*(1-.72*follow))+')');
 radiance(c,1020,848-465*focus,415,'rgba(42,212,255,'+(.07+.19*focus)+')');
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

function drawGrip(c:Pen,w:number,a:Images,b:Beat,veteran:boolean){
 const hand=veteran?veteranBeat(b.d):null;
 const q=hand?.throw??b.thrust,takeup=hand?.load??ease(b.d,-.57,-.42);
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
 const angle=veteran ? .20+.080*takeup-.57*q : .22+.045*takeup-.52*q;
 c.save();c.translate(1040-95*q,886-50*q);c.rotate(angle);
 c.scale(.94,.94);c.translate(-399,-842);c.drawImage(a.arm,0,0,1774,887);c.restore();
 radiance(c,601,486,552,b.green?'#34ffada6':'#ff452735');
 c.restore();
}

function drawBand(c:Pen,w:number,a:Images,b:Beat,veteran:boolean){
 const p=new Path2D();
 p.moveTo(-8,264);p.lineTo(w+8,175);p.lineTo(w+8,-8);p.lineTo(-8,-8);
 c.save();c.translate(0,-301*(1-b.reveal));
 c.save();c.clip(p);
 if(b.shot==='ash'){
  if(veteran)drawVeteran(c,w,a.pilot,b.d);
  else drawEyes(c,w,a,b);
 }else drawGrip(c,w,a,b,veteran);
 c.restore();
 // Extinguish the rim at release so the last sliver of the sliding
 // matte cannot leave a bright streak across the ceiling.
 if(!b.green)edge(c,p,'#dcf6ff');
 c.restore();
}

export function departureBoard(scope:SceneScope,reel:HTMLElement,refresh:()=>void,veteran=false){
 const canvas=document.createElement('canvas');
 canvas.className='dep-board';canvas.hidden=true;reel.prepend(canvas);
 const ctx=canvas.getContext('2d');
 // Share decoded plates within this Hub. Never paint a stale pilot or let
 // one unavailable image hide the remaining shots.
 const cache=new Map<string,Promise<HTMLImageElement>>();
 let art:Partial<Images>={},generation=0;
 function selectPilot(next:boolean){
  const run=++generation,images:Partial<Images>={};
  veteran=next;art=images;canvas.dataset.ready='loading';canvas.hidden=true;
  void Promise.all(plates.map(async id=>{
   if(next&&id==='ready')return true;
   const dir=next&&(id==='pilot'||id==='arm')?'bastion-departure/':'op/direction/';
   const url=import.meta.env.BASE_URL+dir+id+'.webp';
   let pending=cache.get(url);
   if(!pending){
    pending=decodeDeparturePlate(scope.image(new Image()),url);
    cache.set(url,pending);
   }
   try{
    const image=await pending;
    if(scope.active&&run===generation){images[id]=image;refresh();}
    return true;
   }catch{
    if(cache.get(url)===pending)cache.delete(url);
    return false;
   }
  })).then(results=>{
   if(scope.active&&run===generation)canvas.dataset.ready=results.every(Boolean)?'true':'partial';
  });
 }
 selectPilot(veteran);
 let width=0;
 function draw(t:number,release:number,on:boolean){
  const beat=boardAt(t,release);
  canvas.dataset.shot=on?(veteran&&beat.shot==='ash'?'bastion':beat.shot):'clear';
  const available=beat.shot==='rose'?art.radio:beat.shot==='ash'?
   (veteran||beat.lifted?art.pilot:art.ready):art.panel&&art.arm;
  canvas.hidden=!on||beat.shot==='clear'||!available||!ctx;
  if(canvas.hidden||!ctx)return;
  const w=Math.round(720*reel.clientWidth/Math.max(reel.clientHeight,1));
  if(w!==width){
   width=w;canvas.width=w;canvas.height=720;
  }
  ctx.clearRect(0,0,w,720);
  if(beat.shot==='rose')drawRose(ctx,w,art as Images,beat,veteran);
  else drawBand(ctx,w,art as Images,beat,veteran);
 }
 return {draw,selectPilot,retry(){if(canvas.dataset.ready==='partial')selectPilot(veteran);}};
}
