import { PortraitCast } from './op-v2/portrait-cast';
import { TITLE_ANCHOR } from './sortie-timeline';
import { clips, draftCommit, recommended, hashes } from './voice-rose-data';

type Voice = 'R12'|'B1'|'B2'|'Mix';
const names={R12:'原版',Mix:'B1 精选',B1:'B1',B2:'B2'};
type Signal = 'radio'|'clean';
type Play = {index:number; voice:Voice};
const el = (id:string) => document.getElementById(id)!;
const canvas = el('rose') as HTMLCanvasElement;
const lip = el('lip') as HTMLCanvasElement;
const ctx = lip.getContext('2d')!;
const cast = new PortraitCast(canvas,true);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let ready = false;
cast.prepare().then(()=>{
  ready=true;
  canvas.parentElement!.classList.add('live');
}).catch(()=>{canvas.hidden=true}); // Retain the same static plate if animation fails.

const query = new URL(location.href).searchParams;
let take:Voice = query.get('take')==='B2'?'B2':query.get('take')==='B1'?'B1':recommended;
let candidate:Voice = take;
let index=0, signal:Signal='radio';
let context: AudioContext | undefined;
let source: AudioBufferSourceNode | undefined;
let sequence=0, started=0, duration=0;
let current:Play | undefined;
let pending:AbortController | undefined;
let timer=0;
const cache = new Map<string,AudioBuffer>();
const stopButton=el('stop') as HTMLButtonElement;
const voices=Array.from(document.querySelectorAll<HTMLButtonElement>('[data-voice]'));
const signals=Array.from(document.querySelectorAll<HTMLButtonElement>('[data-mode]'));
const list=clips.map((clip,i)=>{
  const b=document.createElement('button');
  b.className='cue';
  b.innerHTML='<b>0'+(i+1)+'</b><span></span><em></em>';
  b.querySelector('span')!.textContent=clip.label;
  b.onclick=()=>{index=i; play([{index,voice:take}])};
  el('cues').appendChild(b);
  return b;
});
function display(label:string){
  const shown=current?.voice??take;
  const item=current?.index??index;
  el('status').textContent=(names[shown])+'  /  '+label;
  el('subtitle').textContent=clips[item].text;
  el('compare').textContent='原版 → '+(candidate==='Mix'?'精选':candidate);
  for(const b of voices)b.setAttribute('aria-pressed',String(b.dataset.voice===shown));
  for(const b of signals)b.setAttribute('aria-pressed',String(b.dataset.mode===signal));
  list.forEach((b,i)=>{
    b.setAttribute('aria-pressed',String(i===item));
    const v=clips[i][shown];
    b.querySelector('em')!.textContent=v.seconds.toFixed(2)+' s'+(v.fits?'':' · 超时');
  });
  stopButton.disabled=!current;
}
function cancel(){
  sequence++;
  pending?.abort();
  clearTimeout(timer);
  if(source){source.onended=null;source.stop();source.disconnect();source=undefined}
  current=undefined;
  document.body.dataset.state='idle';
  el('progress').style.width='0';
  el('error').textContent='';
  display('待机');
}
async function decode(clip:Play, audio:AudioContext, controller:AbortController){
  const row=clips[clip.index][clip.voice];
  const file=row[signal];
  if(controller.signal.aborted)throw Error('cancelled');
  const hit=cache.get(file);
  if(hit)return hit;
  const paths=clip.voice==='R12' ? ['./voice-lab/'] : [
    'https://raw.githubusercontent.com/mastercook777/skyfront/'+draftCommit+'/public/voice-lab/',
    'https://cdn.jsdelivr.net/gh/mastercook777/skyfront@'+draftCommit+'/public/voice-lab/'
  ];
  for(const path of paths){
    if(controller.signal.aborted)break;
    const attempt=new AbortController();
    const abort=()=>attempt.abort();
    controller.signal.addEventListener('abort',abort);
    const timeout=setTimeout(abort,7000);
    try{
      const r=await fetch(path+file,{signal:attempt.signal});
      if(!r.ok)continue;
      const bytes=await r.arrayBuffer();
      if(crypto.subtle){
        const hash=await crypto.subtle.digest('SHA-256',bytes);
        const hex=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
        if(hex!==hashes[file])continue;
      }
      const buffer=await audio.decodeAudioData(bytes);
      if(Math.abs(buffer.duration-row.seconds)>.15)continue;
      cache.set(file,buffer);
      return buffer;
    }catch{if(controller.signal.aborted)break}
    finally{clearTimeout(timeout);controller.signal.removeEventListener('abort',abort)}
  }
  throw Error('audio unavailable');
}
function play(queue:Play[]){
  cancel();
  const token=sequence;
  const controller=pending=new AbortController();
  let upcoming:Promise<AudioBuffer|null>|undefined;
  async function next(){
    const item=queue.shift();
    if(token!==sequence)return;
    if(!item){cancel();return}
    index=item.index;
    current=item;
    document.body.dataset.state='loading';
    el('progress').style.width='0';
    display('载入中');
    try{
      const audio=context??=new AudioContext();
      await audio.resume();
      if(token!==sequence)return;
      const buffer=(await upcoming)??await decode(item,audio,controller);
      if(token!==sequence)return;
      upcoming=queue.length?decode(queue[0],audio,controller).catch(()=>null):undefined;
      const node=audio.createBufferSource();
      source=node;
      node.buffer=buffer;
      node.connect(audio.destination);
      duration=buffer.duration;
      started=audio.currentTime;
      node.onended=()=>{
        node.disconnect();
        if(token!==sequence)return;
        source=undefined;
        if(!queue.length){cancel();return}
        document.body.dataset.state='gap';
        timer=window.setTimeout(next,400);
      };
      node.start();
      document.body.dataset.state='playing';
      display(signal==='radio'?'无线电':'干声');
    }catch{
      if(token!==sequence)return;
      cancel();
      el('error').textContent='音频暂时无法播放，请点台词重试。';
    }
  }
  void next();
}
for(const b of voices)b.onclick=()=>{
  take=b.dataset.voice as Voice;
  if(take!=='R12')candidate=take;
  play([{index,voice:take}]);
};
for(const b of signals)b.onclick=()=>{
  signal=b.dataset.mode as Signal;
  play([{index,voice:take}]);
};
el('compare').onclick=()=>play([{index,voice:'R12'},{index,voice:candidate}]);
el('all').onclick=()=>play(clips.map((_,i)=>({index:i,voice:take})));
stopButton.onclick=cancel;
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()});
window.addEventListener('pagehide',e=>{cancel();if(!e.persisted)cast.dispose()});
window.addEventListener('keydown',e=>{if(e.key==='Escape')cancel()});

// The face stays registered in Rose's native 820 × 960 frame with a 10px top inset.
// Use a short RMS window around the playback clock, never a looping mouth cycle.
let aperture=0;
function mouth(buffer:AudioBuffer|null,t:number){
  ctx.clearRect(539,338,62,45);
  if(!buffer||reduced.matches){aperture=0;return}
  const samples=buffer.getChannelData(0), rate=buffer.sampleRate;
  const lo=Math.max(0,Math.floor((t-.018)*rate));
  const hi=Math.min(samples.length,Math.ceil((t+.034)*rate));
  let sum=0;
  for(let i=lo;i<hi;i++)sum+=samples[i]*samples[i];
  const rms=Math.sqrt(sum/Math.max(1,hi-lo));
  const open=Math.min(1,Math.max(0,(rms-.011)*6));
  aperture+= (open-aperture)*(open>aperture?.85:.63);
  if(aperture<.09)return;
  const h=aperture*12;
  ctx.save();
  ctx.translate(569,351);
  ctx.rotate(.082);
  ctx.beginPath();
  ctx.moveTo(-18,0);ctx.bezierCurveTo(-7,-2,7,-2,18,1);
  ctx.bezierCurveTo(8,1+h,-8,2+h,-18,0);
  ctx.fillStyle='#702e3a';ctx.fill();
  ctx.strokeStyle='#562533';ctx.lineWidth=1.35;ctx.stroke();ctx.clip();
  ctx.fillStyle='#d37978';ctx.beginPath();ctx.ellipse(0,h*.84,12,h*.32,0,0,7);ctx.fill();
  ctx.fillStyle='#fff1e6';ctx.fillRect(-14,-3,28,Math.min(5,2+h*.25));
  ctx.restore();
}
let last=-100;
function tick(ms:number){
  requestAnimationFrame(tick);
  if(document.hidden||ms-last<32)return;
  last=ms;
  if(ready){
    cast.draw(TITLE_ANCHOR+ms/1000,reduced.matches);
    for(const prop of ['translate','rotate','scale','transform-origin']){
      lip.style.setProperty(prop,canvas.style.getPropertyValue(prop));
    }
  }
  const t=context?Math.max(0,context.currentTime-started):0;
  if(source)el('progress').style.width=Math.min(100,100*t/duration)+'%';
  mouth(ready?source?.buffer??null:null,t);
}
cancel();
requestAnimationFrame(tick);
