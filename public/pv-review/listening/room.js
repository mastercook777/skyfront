// The listening edits were mixed to the P4 picture. Only this room's
// audition track owns the clock. Import the renderer without Studio audio.
const room=new URL(location.href);
room.searchParams.set('plates','1');room.searchParams.delete('cut');
history.replaceState(null,'',room);
const {Picture,PlateReview,at,en,validate,studioLines}=await import('../../pv-archive/listening.js');
const $=s=>document.querySelector(s),canvas=$('canvas'),seek=$('#seek'),play=$('#play'),overlay=$('#overlay'),msg=$('#msg');
const args=new URLSearchParams(location.search),choices=[...document.querySelectorAll('[data-k]')];
const tail=canvas.dataset.mix!=='a';
let key=choices.some(b=>b.dataset.k===args.get('mix'))?args.get('mix'):canvas.dataset.mix;
const label=k=>tail?(k==='b'?'原 B':k.toUpperCase()):(k==='d'?'无配乐':k.toUpperCase()+' 版');
const clamp=t=>Math.max(0,Math.min(Number(t)||0,175));
let t=clamp(args.get('t')??(tail?110:0)),ctx,active,playing=false,serial=0,frame=0,ready='';
const tasks=new Map(),cache=new Map();
const lines=validate(studioLines(en));
canvas.width=matchMedia('(pointer:coarse)').matches?960:1280;
canvas.height=canvas.width*9/16;
const picture=new Picture(canvas.getContext('2d',{alpha:false}));
picture.review=new PlateReview(id=>{msg.textContent=id+' 未载入，使用原剪辑'});
function update(){
 for(const b of choices)b.setAttribute('aria-pressed',b.dataset.k===key);
 play.textContent=playing?'暂停':'播放';
 overlay.classList.toggle('live',!!active);
 overlay.firstElementChild.textContent=(playing?'正在载入 ':'▶　播放 ')+label(key);
}
function stop(fade=.018){
 if(!active)return;
 const {src,g}=active,now=ctx.currentTime;
 g.gain.cancelScheduledValues(now);g.gain.setTargetAtTime(0,now,fade/4);src.stop(now+fade+.01);active=null;
}
function sound(){
 const src=ctx.createBufferSource(),g=ctx.createGain(),now=ctx.currentTime;
 const fade=active&&active.key!==key ? .12 : .018;
 stop(fade);
 src.buffer=cache.get(key);src.connect(g).connect(ctx.destination);
 g.gain.setValueAtTime(0,now);g.gain.setTargetAtTime(1,now,fade/4);
 src.onended=()=>{src.disconnect();g.disconnect()};
 src.start(now,t);active={src,g,key,origin:now-t};
}
async function prepare(k){
 if(cache.has(k))return;
 if(!tasks.has(k))tasks.set(k,(async()=>{
  const r=await fetch(new URL(k+'.mp3',location.href));if(!r.ok)throw Error(r.status);
  const buf=await ctx.decodeAudioData(await r.arrayBuffer());
  if(!tail||k==='b'){
   if(buf.duration<175)throw Error('incomplete');
   cache.set(k,buf);return;
  }
  await prepare('b');
  const b=cache.get('b'),rate=b.sampleRate;
  if(Math.abs(buf.duration-38)>.06||buf.numberOfChannels!==b.numberOfChannels)throw Error('invalid cut');
  const mix=ctx.createBuffer(b.numberOfChannels,b.length,rate);
  for(let c=0;c<b.numberOfChannels;c++){
   const dst=mix.getChannelData(c),clip=buf.getChannelData(c);
   dst.set(b.getChannelData(c));
   const offset=117*rate,lo=2*rate,hi=Math.round(36.4*rate),edge=Math.round(.1*rate);
   for(let i=lo;i<hi;i++){
    const w=Math.min(1,(i-lo)/edge,(hi-1-i)/edge);
    dst[offset+i]+=w*(clip[i]-dst[offset+i]);
   }
  }
  cache.set(k,mix);
 })().finally(()=>tasks.delete(k)));
 return tasks.get(k)
}

function draw(){
 const shot=at(t);
 picture.draw(+shot.id,(t-shot.start)/(shot.end-shot.start),t,lines.find(l=>l.start<=t&&t<l.end));
 canvas.dataset.shot=shot.id;canvas.dataset.time=String(t);
 seek.value=t;$('time').textContent=Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+' / 2:55';
}
const warmed=new Set();
function preload(id){
 if(+id<28)picture.warm(+id+1).then(()=>warmed.add(+id+1)).catch(()=>{});
}
function tick(){
 if(!playing||!active)return;
 t=clamp(ctx.currentTime-active.origin);
 const id=at(t).id;
 if(id!==ready){
  if(!warmed.has(+id)){cue(t,true);return}
  ready=id;preload(id);
 }
 draw();
 if(t===175){pause();return}
 frame=requestAnimationFrame(tick);
}
function pause(){
 serial++;cancelAnimationFrame(frame);
 if(active)t=clamp(ctx.currentTime-active.origin);
 playing=false;stop();update();
}
async function cue(target,resume){
 const ticket=++serial;
 cancelAnimationFrame(frame);
 const swapping=resume&&active&&active.key!==key&&cache.has(key);
 if(!swapping)stop();
 t=clamp(target);playing=resume;msg.textContent='';update();
 const id=at(t).id;
 try{
  const soundReady=resume?Promise.all([ctx.resume(),prepare(key)]):null;
  await Promise.all([ready===id?null:picture.warm(+id),soundReady]);
  if(ticket!==serial)return;
  ready=id;draw();
  warmed.add(+id);preload(id);
  if(playing){sound();frame=requestAnimationFrame(tick)}
  update();
 }catch(e){
  if(ticket!==serial)return;
  pause();msg.textContent='载入失败，请重新播放或换版。';
 }
}
function start(target=t){
 ctx??=new (window.AudioContext||window.webkitAudioContext)({sampleRate:32000});
 cue(target>=175?0:target,true);
}
function toggle(){if(playing)pause();else start()}
play.onclick=overlay.onclick=toggle;
for(const b of choices)b.onclick=()=>{
 if(key===b.dataset.k)return;
 key=b.dataset.k;
 if(playing)cue(active?ctx.currentTime-active.origin:t,true);
 else update();
};
$('#back').onclick=()=>cue(t-10,playing);
for(const b of document.querySelectorAll('[data-t]'))b.onclick=()=>start(+b.dataset.t);
seek.oninput=()=>cue(+seek.value,playing);
document.onvisibilitychange=()=>{if(document.hidden)pause()};
window.addEventListener('pagehide',e=>{
 pause();
 if(!e.persisted){picture.dispose();cache.clear();ctx?.close()}
});
document.onkeydown=e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.code==='Space'&&e.target===document.body){e.preventDefault();toggle()}
 if(tail)choices[Number(e.key)-1]?.click();
 else choices.find(b=>b.dataset.k===e.key.toLowerCase())?.click();
};
cue(t,false);
