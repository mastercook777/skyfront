import {calls,radioCel} from './battle-radio';
import {radioFrames} from './radio-face';

const el=(id:string)=>document.getElementById(id)!;
const play=el('play') as HTMLButtonElement;
const seek=el('seek') as HTMLInputElement;
const screen=document.querySelector('canvas')!;
const audio=new Audio();
const ctx=screen.getContext('2d')!;
let call=calls[0],frame=-1,raf=0;
async function init(){
  const faces=await radioFrames();
  function paint(){
    const cel=audio.ended?0:radioCel(call,audio.currentTime);
    if(cel!==frame){
      ctx.drawImage(faces[call.role][call.mood][cel],0,0);
      screen.dataset.cel=String(frame=cel);
    }
    seek.value=String(audio.currentTime);
    el('state').textContent='P02 R7  /  '+audio.currentTime.toFixed(2)+' s  ·  '+['闭口','微张','半开','张开','圆口'][cel];
  }
  function animate(){
    paint();
    if(!audio.paused)raf=requestAnimationFrame(animate);
  }
  const start=()=>audio.play().catch(error=>{
    if(error.name!=='AbortError')el('state').textContent='播放失败，请重试';
  });
  function choose(i:number){
    audio.pause();
    call=calls[i];frame=-1;
    audio.src=import.meta.env.BASE_URL+call.url;
    audio.playbackRate=audio.defaultPlaybackRate;
    el('who').textContent=(call.role==='operator'?'ROSE':'ASH')+'  /  '+call.label;
    el('text').textContent=call.text;
    document.querySelectorAll('nav button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    paint();
  }
  calls.forEach((item,i)=>{
    const b=document.createElement('button'),name=document.createElement('b');
    name.textContent=item.role==='pilot'?'ASH':'ROSE';
    b.append(name,item.label);
    b.onclick=()=>{choose(i);void start();};
    document.querySelector('nav')!.append(b);
  });
  audio.onloadedmetadata=()=>{seek.max=String(audio.duration);};
  audio.onplay=()=>{play.textContent='暂停';cancelAnimationFrame(raf);animate();};
  audio.onpause=()=>{play.textContent=audio.ended?'重播':'播放';cancelAnimationFrame(raf);paint();};
  audio.onended=()=>{paint();play.textContent='重播';};
  seek.oninput=()=>{if(Number.isFinite(audio.duration)){audio.currentTime=seek.valueAsNumber;paint();}};
  play.onclick=()=>{if(audio.paused)void start();else audio.pause();};
  el('repeat').onclick=()=>{audio.loop=!audio.loop;el('repeat').setAttribute('aria-pressed',String(audio.loop));};
  el('slow').onclick=()=>{
    audio.defaultPlaybackRate=audio.playbackRate=audio.playbackRate===1?.5:1;
    el('slow').setAttribute('aria-pressed',String(audio.playbackRate!==1));
  };
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){audio.pause();audio.currentTime=0;paint();}
  });
  choose(0);play.disabled=false;
}
init().catch(e=>{console.error(e);el('text').textContent='通讯画面载入失败，请刷新重试';});
