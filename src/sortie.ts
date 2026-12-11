import {SORTIE_END,sortieShot,ease,clamp,lampLevel,sortieAudioOffset} from './sortie-timeline';
import {renderLayeredLaunch} from './sortie-launch';
import {tunnel,throttle} from './sortie-art';
import {renderBow,highAirMotion} from './sortie-bow';
import {PreviewAudio} from './op-audio-clock';
import {readTrack,writeTrack} from './op-local-audio';
const $=<E extends HTMLElement>(id:string)=>document.getElementById(id) as E;
const stage=$('stage'),scene=$('scene'),portrait=$('portrait'),flash=$('flash'),launch=$<HTMLCanvasElement>('launch'),pilot=$<HTMLImageElement>('pilot'),operator=$<HTMLImageElement>('operator');
const play=$<HTMLButtonElement>('play'),replay=$<HTMLButtonElement>('replay'),seek=$<HTMLInputElement>('seek'),file=$<HTMLInputElement>('file'),clear=$<HTMLButtonElement>('clear'),status=$('status');
const fortressLayer=new Image(),gateLayer=new Image();fortressLayer.src=import.meta.env.BASE_URL+'op/sortie/fortress-bow.webp';gateLayer.src=import.meta.env.BASE_URL+'op/sortie/gate-bow.webp';
const planeLayer=new Image(),skyLayer=new Image(),tunnelLayer=new Image();tunnelLayer.src=import.meta.env.BASE_URL+'op/sortie/tunnel-painted.webp';planeLayer.src=import.meta.env.BASE_URL+'op/sortie/plane-layer.webp';skyLayer.src=import.meta.env.BASE_URL+'op/sortie/sky-hd.webp';pilot.src=import.meta.env.BASE_URL+'op/pilot-overlay.webp';operator.src=import.meta.env.BASE_URL+'op/operator-overlay.webp';
const ctx=launch.getContext('2d')!;
const audio=new PreviewAudio(SORTIE_END,sortieAudioOffset);
const AUDIO_KEY='sortie-take1';
let last='',local=0,anchor=0,playing=false,starting=false,loaded=false,loading=false,ready=false,epoch=0,ticket=0;
const transform=(id:string,value:string)=>scene.querySelector('#'+id)?.setAttribute('transform',value);
const attr=(id:string,key:string,value:string)=>scene.querySelector('#'+id)?.setAttribute(key,value);
function view(time:number){const {shot,progress:p,elapsed}=sortieShot(time);const id=shot.id,e=ease(p);stage.dataset.shot=id;stage.dataset.time=time.toFixed(3);$('shotname').textContent=shot.name;
 if(last!==id){scene.innerHTML=id==='tunnel'?tunnel:id==='throttle'?throttle:'';last=id;}
 const paintedBow=id==='fortress'||id==='gate';portrait.hidden=id!=='pilot';launch.hidden=id!=='launch'&&!paintedBow;scene.hidden=id==='pilot'||id==='launch'||paintedBow;flash.style.opacity='0';
 if(id==='fortress'||id==='gate'){const bow=renderBow(ctx,fortressLayer,gateLayer,id,p,skyLayer);stage.dataset.bowQuality='painted';stage.dataset.airLayers=id==='fortress'?'3':'0';stage.dataset.airDrift=id==='fortress'?highAirMotion(p).nearX.toFixed(2):'0';stage.dataset.bowWidth=String(fortressLayer.naturalWidth);stage.dataset.gateOpen=bow.open.toFixed(3);stage.dataset.bowZoom=bow.zoom.toFixed(3);stage.dataset.bowPressure=bow.pressure.toFixed(3);stage.dataset.bowThrust=bow.thrust.toFixed(3);stage.dataset.cabinLight=bow.cabinLight.toFixed(3);stage.dataset.guideState='standby';}
 if(id==='tunnel'){stage.dataset.guideState='red';for(const node of scene.querySelectorAll('.guide')){const n=Number(node.getAttribute('data-index'));node.setAttribute('opacity',String(.06+.94*lampLevel(n,p)));}attr('tunneldark','opacity',String(.76-.62*ease(p/.82)));stage.dataset.lamps=String(Array.from({length:11},(_,i)=>lampLevel(i,p)).filter(x=>x>.8).length);}
 if(id==='pilot'){pilot.style.transform='translateX('+(-1.5*e)+'%) scale('+(1+.055*e)+')';operator.style.transform='scale('+(1+.025*e)+')';}
 if(id==='throttle'){const q=ease((p-.12)/.58);transform('lever','rotate('+(12-26*q)+' 495 420)');attr('statuslamp','fill',p>.72?'#7cf2ac':'#ff4b36');stage.dataset.clearance=p>.72?'green':'red';stage.dataset.guideState=stage.dataset.clearance;}
 if(id==='launch'){stage.dataset.guideState='green';const pose=renderLayeredLaunch(ctx,planeLayer,skyLayer,tunnelLayer,p,elapsed);stage.dataset.launchMode='layers';stage.dataset.launchQuality='painted';stage.dataset.skyWidth=String(skyLayer.naturalWidth);stage.dataset.attitude=pose.attitude.toFixed(5);stage.dataset.contactSmoke=pose.contactSmoke.toFixed(3);stage.dataset.planeX=pose.x.toFixed(3);stage.dataset.planeWidth=pose.width.toFixed(3);stage.dataset.thrust=pose.thrust.toFixed(3);stage.dataset.exit=pose.exit.toFixed(3);flash.style.opacity=String(.13*Math.max(0,1-Math.abs(p-.81)/.045));}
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
async function init(){try{await Promise.all([fortressLayer.decode(),gateLayer.decode(),planeLayer.decode(),skyLayer.decode(),tunnelLayer.decode(),pilot.decode(),operator.decode()]);}catch{status.textContent='Opening art failed to load. Refresh and retry.';return;}ready=true;controls();view(0);status.textContent='SILENT PREVIEW · Import full Take 1 for music from song zero.';const gen=epoch;try{const saved=await readTrack(AUDIO_KEY)??await readTrack();if(saved&&gen===epoch&&!playing&&!starting)void load(saved,false);}catch{/* local picker usable */}}
function loop(){requestAnimationFrame(loop);if(!playing)return;if(loaded&&!audio.running){stop();status.textContent='Audio interrupted. Tap PLAY to resume.';return;}local=Math.min(SORTIE_END,loaded?audio.time:(performance.now()-anchor)/1000);view(local);if(local>=SORTIE_END-.008){stop();seekTo(SORTIE_END);status.textContent='SORTIE 01 complete · next: ground battle / missile barrage / title at 33.044s.';}}
void init();requestAnimationFrame(loop);
