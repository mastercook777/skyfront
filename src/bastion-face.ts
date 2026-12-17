import {decodeAssetImage} from './asset-network';
import type {RadioFrames} from './radio-face';

type Mood=keyof RadioFrames['pilot'];
type Pen=CanvasRenderingContext2D;
let portrait:Promise<HTMLImageElement>|undefined;
export function bastionPortrait(){
 if(!portrait){
  const img=new Image();
  img.src=import.meta.env.BASE_URL+'comms/vf02/helmet.png';
  portrait=decodeAssetImage(img).then(()=>img).catch(error=>{portrait=undefined;throw error;});
 }
 return portrait;
}

// Native 1254px artwork 05. Keep the visor, mic, stubble and the two lip
// corners fixed. The lip highlight and short shadow travel with the jaw.
function mouth(c:Pen,art:HTMLImageElement,id:number,mood:Mood){
 if(!id&&mood!=='danger')return;
 c.save();c.translate(630,665);
 const skin=c.createLinearGradient(-94,0,94,0);
 skin.addColorStop(0,'#e8aa85');skin.addColorStop(.49,'#efb18b');skin.addColorStop(1,'#eaae87');
 c.fillStyle=skin;
 const mask=new Path2D('M-94 -5 Q-89 -16 0 -11 Q91 -16 94 -5 L94 7 Q52 8 43 44 L-43 44 Q-49 10 -94 8Z');
 c.fill(mask);
 const corner=mood==='danger'?6:mood==='win'?-5:-2;
 const depth=[0,9,20,36,27][id];
 const w=id===4?49:mood==='win'?89:84;
 const lip=new Path2D('M'+(-w)+' '+corner+' Q-51 1 -18 -2 L-2 0 L14 -2 Q48 0 '+w+' '+(corner-1));
 if(id){
  lip.bezierCurveTo(w*.62,depth*.37, w*.63,depth,-3,depth);
  lip.bezierCurveTo(-w*.6,depth,-w*.68,depth*.35,-w,corner);
  lip.closePath();c.fillStyle='#562329';c.fill(lip);
  c.save();c.clip(lip);
  if(id!==4){
   c.fillStyle='#f6d5bd';
   c.beginPath();c.ellipse(0,0,w*.9,id===1?2.6:6.8,0,0,Math.PI*2);c.fill();
  }
  if(id>=2){
   c.fillStyle='#b56055';c.beginPath();c.ellipse(-4,depth+4,w*.57,depth*.4,0,0,Math.PI*2);c.fill();
  }
  c.restore();
 }
 c.lineWidth=3.4;c.lineJoin='round';c.lineCap='round';c.strokeStyle='#52281e';c.stroke(lip);
 const drop=Math.round(depth*.9);
 c.drawImage(art,594,673,32,8,-36,8+drop,32,8);
 c.drawImage(art,592,691,79,17,-38,26+drop,79,17);
 c.restore();
}
export function drawBastionFace(c:Pen,art:HTMLImageElement,id:number,mood:Mood,report=false){
 const {width:w,height:h}=c.canvas;
 c.save();c.setTransform(1,0,0,1,0,0);
 const warm=mood==='danger',lit=mood==='win';
 const sky=c.createLinearGradient(0,0,w,h);
 sky.addColorStop(0,warm?'#8c4234':lit?'#466c78':'#334964');sky.addColorStop(.55,'#101b2b');sky.addColorStop(1,'#090f15');
 c.fillStyle=sky;c.fillRect(0,0,w,h);
 for(const side of [0,1]){
  c.save();c.translate(side*w,0);c.scale(side?-1:1,1);
  c.fillStyle='#081522';c.fill(new Path2D('M0 0 L'+w*.28+' 0 L'+w*.17+' '+h+' H0Z'));
  c.transform(1,0,-.12,1,w*.16,0);
  c.fillStyle=warm?'#ed7753':'#73b4da';c.fillRect(0,0,w*.012,h*.83);
  c.fillStyle='#30465a';c.fillRect(w*.024,0,w*.035,h);
  c.restore();
 }
 const span=report?1110:780;
 c.scale(w/span,w/span);c.translate(span/2-628,report?18:-327);
 c.drawImage(art,0,0);mouth(c,art,id,mood);
 c.restore();
 c.save();c.setTransform(1,0,0,1,0,0);
 const light=c.createLinearGradient(0,0,w,0);
 light.addColorStop(0,warm?'#ff4f2e66':lit?'#ffc25b50':'#528aff4a');light.addColorStop(.53,'transparent');light.addColorStop(1,warm?'#d9342030':'#54ceff30');
 c.globalCompositeOperation='screen';c.fillStyle=light;c.fillRect(0,0,w,h);c.restore();
}
export async function bastionFaces(){
 const art=await bastionPortrait();
 const frames:RadioFrames['pilot']={focus:[],win:[],danger:[]};
 for(const mood of ['focus','win','danger'] as const){
  for(let id=0;id<5;id++){
   const canvas=document.createElement('canvas');canvas.width=480;canvas.height=288;
   const c=canvas.getContext('2d')!;c.imageSmoothingQuality='high';
   drawBastionFace(c,art,id,mood);
   frames[mood].push(canvas);
  }
 }
 return frames;
}
