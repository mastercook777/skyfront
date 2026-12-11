import {SORTIE_END,sortieShot,ease,clamp,lampLevel,launchFrame,launchMotion,sortieAudioOffset} from './sortie-timeline';
import {fortress,gate,tunnel,throttle} from './sortie-art';
import {PreviewAudio} from './op-audio-clock';
import {readTrack,writeTrack} from './op-local-audio';
const $=<E extends HTMLElement>(id:string)=>document.getElementById(id) as E;
const stage=$('stage'),scene=$('scene'),portrait=$('portrait'),flash=$('flash'),launch=$<HTMLCanvasElement>('launch'),pilot=$<HTMLImageElement>('pilot'),operator=$<HTMLImageElement>('operator');
const play=$<HTMLButtonElement>('play'),replay=$<HTMLButtonElement>('replay'),seek=$<HTMLInputElement>('seek'),file=$<HTMLInputElement>('file'),clear=$<HTMLButtonElement>('clear'),status=$('status');
const atlas=new Image();atlas.src=import.meta.env.BASE_URL+'op/sortie/launch-9.webp';pilot.src=import.meta.env.BASE_URL+'op/pilot-overlay.webp';operator.src=import.meta.env.BASE_URL+'op/operator-overlay.webp';
const ctx=launch.getContext('2d')!;
const audio=new PreviewAudio(SORTIE_END,sortieAudioOffset);
const AUDIO_KEY='sortie-take1';
let last='',local=0,anchor=0,playing=false,starting=false,loaded=false,loading=false,ready=false,epoch=0,ticket=0;
const transform=(id:string,value:string)=>scene.querySelector('#'+id)?.setAttribute('transform',value);
const attr=(id:string,key:string,value:string)=>scene.querySelector('#'+id)?.setAttribute(key,value);
function view(time:number){const {shot,progress:p,elapsed}=sortieShot(time);const id=shot.id,e=ease(p);stage.dataset.shot=id;stage.dataset.time=time.toFixed(3);$('shotname').textContent=shot.name;
 if(last!==id){scene.innerHTML=id==='fortress'?fortress:id==='gate'?gate:id==='tunnel'?tunnel:id==='throttle'?throttle:'';last=id;}
 portrait.hidden=id!=='pilot';launch.hidden=id!=='launch';scene.hidden=id==='pilot'||id==='launch';flash.style.opacity='0';
 if(id==='fortress'){transform('fortressbody','translate('+(-9*e)+' '+(-6*e)+') translate(480 270) scale('+(1+.11*e)+') translate(-480 -270)');transform('cloudfar','translate('+(-9*p)+' 0)');transform('cloudnear','translate('+(-38*p)+' '+(8*p)+')');}
 if(id==='gate'){const open=ease((p-.08)/.85);transform('doorleft','translate('+(-304*open)+' 0)');transform('doorright','translate('+(304*open)+' 0)');attr('steam','opacity',String(.82*Math.sin(Math.PI*open)));attr('gatebeacon','opacity',String(.68+.32*Math.abs(Math.sin(elapsed*5))));stage.dataset.gateOpen=open.toFixed(3);}
 if(id==='tunnel'){for(const node of scene.querySelectorAll('.guide')){const n=Number(node.getAttribute('data-index'));node.setAttribute('opacity',String(.06+.94*lampLevel(n,p)));}attr('tunneldark','opacity',String(.76-.62*ease(p/.82)));stage.dataset.lamps=String(Array.from({length:11},(_,i)=>lampLevel(i,p)).filter(x=>x>.8).length);}
 if(id==='pilot'){pilot.style.transform='translateX('+(-1.5*e)+'%) scale('+(1+.055*e)+')';operator.style.transform='scale('+(1+.025*e)+')';}
 if(id==='throttle'){const q=ease((p-.12)/.58);transform('lever','rotate('+(12-26*q)+' 495 420)');attr('statuslamp','fill',p>.72?'#7cf2ac':'#ff4b36');stage.dataset.clearance=p>.72?'green':'red';}
 if(id==='launch'){
  const frame=launchFrame(p),sx=(frame%3)*640,sy=Math.floor(frame/3)*360,motion=launchMotion(p);
  ctx.drawImage(atlas,sx,sy,640,360,0,0,640,360);
  // Edge-only speed streaks move continuously with the audio clock; don't crossfade
  // separate aircraft silhouettes or introduce morphing. All positions are seekable.
  if(motion.streak>.001){ctx.save();ctx.globalCompositeOperation='screen';ctx.lineCap='round';
   const vx=480,vy=235;for(let i=0;i<22;i++){const angle=(i*2.39996323)%(Math.PI*2),phase=(p*3.9+i*.61803399)%1,r=.55+phase*.76,rx=Math.cos(angle)*460,ry=Math.sin(angle)*260;
    const x=vx+rx*r,y=vy+ry*r;if(x>95&&x<550&&y>64&&y<307)continue;
    const len=.035+.12*phase,opacity=motion.streak*Math.sin(Math.PI*phase)*.55;ctx.strokeStyle='rgba(183,219,245,'+opacity+')';ctx.lineWidth=.6+phase*1.15;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rx*len,y+ry*len);ctx.stroke();
   }ctx.restore();}
  // A small deterministic camera vibration peaks only during catapult acceleration.
  const dx=motion.shake*Math.sin(elapsed*55)*100,dy=motion.shake*Math.sin(elapsed*71)*100;
  launch.style.transform='translate('+dx+'%,'+dy+'%) scale('+motion.zoom+')';stage.dataset.frame=String(frame);flash.style.opacity=String(motion.flash);
 }
 seek.value=String(time);$('clock').textContent=time.toFixed(2)+' / '+SORTIE_END.toFixed(2);
}
function controls(){play.disabled=!ready||loading;replay.disabled=!ready||loading;}
function stop(){if(playing&&loaded)local=audio.time;ticket++;playing=false;starting=false;audio.stop();play.textContent='▶ PLAY';}
function seekTo(t:number){local=Math.max(0,Math.min(SORTIE_END,t));anchor=performance.now()-local*1000;if(playing&&loaded)audio.playAt(local);if(ready)view(local);}
async function start(){if(!ready||loading||starting)return;if(local>=SORTIE_END-.02)seekTo(0);const gen=++ticket;starting=true;try{if(loaded){await audio.resume();if(gen!==ticket)return;audio.playAt(local);}}catch{if(gen===ticket){stop();status.textContent='Audio interrupted or blocked. Tap PLAY to retry.';}return;}if(gen!==ticket)return;starting=false;playing=true;anchor=performance.now()-local*1000;play.textContent='Ⅱ PAUSE';}
play.onclick=()=>{if(playing||starting)stop();else void start();};replay.onclick=()=>{stop();seekTo(0);void start();};seek.oninput=()=>seekTo(Number(seek.value));
$('full').onclick=()=>{if(document.fullscreenElement)void document.exitFullscreen();else if(stage.requestFullscreen)void stage.requestFullscreen().catch(()=>{status.textContent='Rotate to landscape for larger preview.';});else status.textContent='Rotate to landscape for larger preview.';};
function resetAudio(){stop();loaded=false;loading=false;epoch++;audio.use(null);stage.dataset.audio='silent';clear.hidden=true;file.value='';controls();}
async function load(blob:Blob,save:boolean){resetAudio();const gen=epoch;loading=true;clear.hidden=false;stage.dataset.audio='decoding';controls();status.textContent='Decoding full Take 1 locally…';try{const b=await audio.decode(blob);if(gen!==epoch)return;audio.use(b);loaded=true;loading=false;stage.dataset.audio='loaded';controls();seekTo(0);status.textContent='TAKE 1 READY · Decoded locally. Tap PLAY.';if(save){try{await writeTrack(blob,AUDIO_KEY);if(gen===epoch)status.textContent='TAKE 1 READY · Saved on this device. Tap PLAY.';}catch{/* session audio still valid */}}}catch{if(gen!==epoch)return;resetAudio();status.textContent='This opening needs the full 104.7s song or the 0–16.07s cut, not the old 20s Lab cut. Silent preview available.';}}
file.onchange=()=>{const f=file.files?.[0];if(f)void load(f,true);};clear.onclick=()=>{resetAudio();status.textContent='Local audio removed.';void writeTrack(null,AUDIO_KEY).catch(()=>{status.textContent='Audio removed for this session; browser storage could not be cleared.';});};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});window.addEventListener('pagehide',stop);
async function init(){try{await Promise.all([atlas.decode(),pilot.decode(),operator.decode()]);}catch{status.textContent='Opening art failed to load. Refresh and retry.';return;}ready=true;controls();view(0);status.textContent='SILENT PREVIEW · Import full Take 1 for music from song zero.';const gen=epoch;try{const saved=await readTrack(AUDIO_KEY)??await readTrack();if(saved&&gen===epoch&&!playing&&!starting)void load(saved,false);}catch{/* local picker usable */}}
function loop(){requestAnimationFrame(loop);if(!playing)return;if(loaded&&!audio.running){stop();status.textContent='Audio interrupted. Tap PLAY to resume.';return;}local=Math.min(SORTIE_END,loaded?audio.time:(performance.now()-anchor)/1000);view(local);if(local>=SORTIE_END-.008){stop();seekTo(SORTIE_END);status.textContent='SORTIE 01 complete · next: ground battle / missile barrage / title at 33.044s.';}}
void init();requestAnimationFrame(loop);
