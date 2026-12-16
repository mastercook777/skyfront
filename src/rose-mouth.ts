import {roseInk} from './rose-mouth-d11';
import {tracks,voiceCel} from './rose-mouth-track';

declare const __SKYFRONT_VERSION__:string;
const el=(id:string)=>document.getElementById(id)!;
const button=(id:string)=>el(id) as HTMLButtonElement;
const canvas=(id:string)=>el(id) as HTMLCanvasElement;
const progress=document.querySelector('progress')!;
const labels=['闭口','微张','半开','张开','圆口'];
const poses:HTMLButtonElement[]=[],lines:HTMLButtonElement[]=[];
const loop=button('loop'),slow=button('slow'),stop=button('stop'),play=button('play');
const pressed=(b:HTMLButtonElement,on:boolean)=>b.setAttribute('aria-pressed',String(on));
const status=(s:string)=>el('status').textContent=s;
let classic=new URLSearchParams(location.search).get('version')==='d10';
el('build').textContent='v'+__SKYFRONT_VERSION__;

async function image(url:string){
  const art=new Image();
  art.src=url;
  await art.decode();
  return art;
}

// Native coordinates on the unpadded 820 x 960 ink plate. The whole cel, including
// highlight and cast shadow, moves as one drawing. No mouth stretching.
const anchors=[
  {x:316,y:291,scale:.127,top:342.5, gap:5.5, seam:346},
  {x:943,y:288,scale:.127,top:342, gap:3, seam:363},
  {x:315,y:897,scale:.125,top:343, gap:0, seam:1047},
  {x:945,y:914,scale:.139,top:343, gap:2, seam:1009}
];
const area={x:539,y:329,w:62,h:46};
const density=4;
function compose(base:HTMLImageElement,sheet:HTMLImageElement,cel:number){
  const patch=document.createElement('canvas');
  const {x,y,w,h}=area;
  patch.width=w*density;patch.height=h*density;
  const c=patch.getContext('2d',{willReadFrequently:true})!;
  c.scale(density,density);
  c.drawImage(base,-x,-y);
  if(!cel)return patch;
  const skin=c.getImageData(0,0,patch.width,patch.height);
  const a=anchors[cel-1];
  c.imageSmoothingQuality='high';
  c.translate(569.5-x,a.top-y);
  c.rotate(cel===4?.07:.035);
  c.scale(a.scale,a.scale);
  // Match the closed portrait's skin spacing once per exposure. Insert clear
  // skin between the glint and painted shadow, never move ink during playback.
  const gap=a.gap/a.scale;
  const y0=a.seam-a.y;
  c.drawImage(sheet,0,0,sheet.width,a.seam,-a.x,-a.y,sheet.width,a.seam);
  if(gap){
    c.fillStyle='#f9c8b2';
    c.fillRect(-a.x,y0-.5,sheet.width,gap+1);
  }
  c.drawImage(sheet,0,a.seam,sheet.width,sheet.height-a.seam,-a.x,y0+gap,sheet.width,sheet.height-a.seam);
  const ink=c.getImageData(0,0,patch.width,patch.height).data;
  // Rebuild only the small skin island between the microphone and jaw.
  // The matte fully covers both the closed line and the original shadow.
  for(let v=0;v<patch.height;v++){
    for(let u=0;u<patch.width;u++){
      const px=x+u/density,py=y+v/density;
      const r=Math.hypot((px-570)/(py<351?31:24),(py-350)/23);
      const mix=Math.min(1,Math.max(0,(1-r)*8));
      if(!mix)continue;
      const k=(v*patch.width+u)*4;
      for(let ch=0;ch<3;ch++){
        const left=skin.data[(v*patch.width+4)*4+ch];
        const right=skin.data[((Math.min(v,30*density)+1)*patch.width-5)*4+ch];
        const tone=left+(right-left)*u/patch.width;
        const seamY=py-a.top-(px-569.5)*(cel===4?.07:.035)-(a.seam-a.y)*a.scale;
        const fade=a.gap?Math.min(1,Math.max(0,-seamY/2,(seamY-a.gap)/.65)):1;
        const dye=(ink[k+ch]-[249,200,178][ch])*fade*(seamY>a.gap?1.22:1);
        skin.data[k+ch]+=mix*(tone+dye-skin.data[k+ch]);
      }
    }
  }
  c.putImageData(skin,0,0);
  return patch;
}

let base:HTMLImageElement;
let patches:HTMLCanvasElement[]=[];
let legacy:HTMLCanvasElement[]=[],revised:HTMLCanvasElement[]=[];
function compare(old:boolean){
  classic=old;
  patches=old?legacy:revised;
  pressed(button('old'),old);
  pressed(button('new'),!old);
  poses.forEach((b,i)=>render(b.querySelector('canvas')!,i,534,326,72,44));
  const shown=Math.max(0,current);
  current=-1;
  display(shown);
}
function render(dst:HTMLCanvasElement,id:number,x:number,y:number,w:number,h:number){
  const c=dst.getContext('2d')!;
  c.clearRect(0,0,dst.width,dst.height);
  c.save();
  c.scale(dst.width/w,dst.height/h);
  c.translate(-x,-y);
  c.imageSmoothingQuality='high';
  c.drawImage(base,0,0);
  if(id)c.drawImage(patches[id],area.x,area.y,area.w,area.h);
  c.restore();
}
let current=-1;
function display(id:number){
  if(current===id)return;
  current=id;
  poses.forEach((b,i)=>pressed(b,id===i));
  el('mark').textContent='0'+(id+1)+' / '+labels[id];
  render(canvas('face'),id,161,1,650,747.5);
  render(canvas('detail'),id,454.6,324,226.8,48);
  render(canvas('radio'),id,312,106,435,300);
}

let selected=0,frame=0,generation=0,rate=1;
const audio=new Audio();
audio.preload='none';
function reset(){
  generation++;
  cancelAnimationFrame(frame);
  audio.pause();
  audio.onended=audio.onerror=null;
  pressed(loop,false);pressed(play,false);
  stop.disabled=true;progress.value=0;
  status('逐帧查看');
  display(0);
}
function choose(i:number){
  reset();
  selected=i;
  lines.forEach((b,j)=>pressed(b,j===i));
  el('subtitle').textContent=tracks[i].text;
}
function speak(){
  reset();
  const token=generation;
  stop.disabled=false;
  pressed(play,true);
  status('载入中…');
  audio.src='./voice-review/p02-r7/radio/'+tracks[selected].file;
  audio.playbackRate=rate;
  const fail=()=>{
    if(generation!==token)return;
    reset();status('请重试播放');
  };
  audio.onerror=fail;
  audio.onended=reset;
  const tick=()=>{
    if(token!==generation)return;
    display(voiceCel(selected,audio.currentTime));
    progress.value=audio.currentTime/audio.duration||0;
    frame=requestAnimationFrame(tick);
  };
  audio.play().then(()=>{
    if(token===generation){status('语音播放');tick()}
  },fail);
}
play.onclick=speak;
stop.onclick=reset;
slow.onclick=()=>{
  rate=rate===1?.5:1;
  audio.playbackRate=rate;
  pressed(slow,rate===.5);
};
loop.onclick=()=>{
  reset();
  pressed(loop,true);stop.disabled=false;
  status('循环演示');
  let t=0,last=performance.now();
  const order=[0,1,2,3,2,4,1,0];
  function tick(now:number){
    t+=(now-last)*rate;
    last=now;
    display(order[Math.floor(t/280)%order.length]);
    frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&patches.length)reset()});
window.addEventListener('pagehide',()=>{if(patches.length)reset()});
window.addEventListener('keydown',event=>{
  if(!patches.length)return;
  if(event.key==='Escape')reset();
  if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
    event.preventDefault();
    poses[(current+(event.key==='ArrowLeft'?4:1))%5].click();
  }
});

async function init(){
  const [art,sheet]=await Promise.all([
    image('./op/cast-v2/operator-ink.png'),
    image(new URL('../art/op/candidates/rose-v4-mouth-d10.png',import.meta.url).href)
  ]);
  if(art.naturalWidth!==820||art.naturalHeight!==960||sheet.naturalWidth!==1254||sheet.naturalHeight!==1254)throw Error('D10 art registration');
  base=art;
  legacy=labels.map((_,id)=>compose(art,sheet,id));
  revised=labels.map((_,id)=>roseInk(art,id,area));
  labels.forEach((label,i)=>{
    const b=document.createElement('button'),preview=document.createElement('canvas');
    preview.width=216;preview.height=132;

    b.append(preview,label);
    b.onclick=()=>{reset();display(i)};
    el('strip').append(b);
    poses.push(b);
  });
  tracks.forEach(({label},i)=>{
    const b=document.createElement('button');
    b.textContent=label;
    b.onclick=()=>choose(i);
    el('lines').append(b);
    lines.push(b);
  });
  compare(classic);
  for(const old of [true,false]){
    const b=button(old?'old':'new');
    b.disabled=false;
    b.onclick=()=>compare(old);
  }
  choose(0);
  play.disabled=loop.disabled=false;
}
init().catch(error=>{console.error(error);status('原画载入失败，请刷新')});
