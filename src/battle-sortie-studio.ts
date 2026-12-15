import {bounded,decodeAssetImage,fetchOpeningAudio} from './asset-network';
import {BattlePreviewAudio,WARNING_VARIANTS,APPROVED_WARNING,warningDurationValid,type WarningVariant} from './battle-sortie-audio';
import {renderHubExit,renderLaunchVeil} from './battle-sortie-optics';
import {readTrack,writeTrack} from './op-local-audio';
import {renderGuide,renderThrottle} from './sortie-clearance';
import {prepareLaunch,renderLayeredLaunch} from './sortie-launch';
import {SortieAnimatic} from './sortie-animatic';
import {BATTLE_SHOTS,BATTLE_END,BATTLE_GO,battleShot,battleOptics} from './battle-sortie-timeline';
const $=<E extends HTMLElement>(id:string)=>document.getElementById(id) as E;
const stage=$('stage'),paint=$<HTMLCanvasElement>('launch'),ctx=paint.getContext('2d')!;
const air=$<HTMLCanvasElement>('airlift'),back=$<HTMLCanvasElement>('flight-back'),veil=$<HTMLCanvasElement>('animatic-veil'),plate=$<HTMLImageElement>('animatic-plate');
const seek=$<HTMLInputElement>('seek'),play=$<HTMLButtonElement>('play'),replay=$<HTMLButtonElement>('replay'),file=$<HTMLInputElement>('file'),clear=$<HTMLButtonElement>('clear');
const warning=$<HTMLSelectElement>('warning-choice'),warningStatus=$('warning-status');
const warningBuffers=new Map<WarningVariant,AudioBuffer>();let warningReady=false,selectedWarning:WarningVariant=APPROVED_WARNING;
const status=$('status'),audioState=$('audio-state'),clock=$('clock'),label=$('cue-label'),shotname=$('shotname');
const compact=matchMedia('(pointer: coarse)').matches;
const base=import.meta.env.BASE_URL;
const staticCast=new URLSearchParams(location.search).get('cast')==='new';stage.dataset.castReview=staticCast?'new-static':'legacy';
function image(path:string){const img=new Image();img.src=base+path;return img;}
const guide=image('op/sortie/guide-painted.webp'),cockpit=image('op/cockpit-frame.webp'),grip=image('op/sortie/throttle-grip.webp'),consoleArt=image('op/sortie/throttle-console.webp'),plane=image('op/sortie/plane-layer.webp'),sky=image('op/sortie/sky-hd.webp'),tunnel=image('op/sortie/tunnel-painted.webp');
const hubBay=image('hub/service-bay-p5.webp'),hubRoom=image('hub/bridge-foreground-p10.webp'),hubOperator=image(staticCast?'op/cast-v2/operator.webp':'op/title/operator-p3.10-open.webp');
const blendCanvas=$<HTMLCanvasElement>('launch-veil'),blendCtx=blendCanvas.getContext('2d')!;
const releaseReady=image('op/sortie/release-ready.webp'),releasePressed=image('op/sortie/release-pressed.webp');
const AUDIO_KEY='battle-sortie-r2-take1',OFFICIAL_KEY='battle-sortie-official-5d2c337c268ff4d846d340e72d04025b0932c9fb',OFFICIAL_BYTES=4034603,OFFICIAL_URL=base+'op/audio/break-through-r2-take1.mp3',audio=new BattlePreviewAudio();
let animatic:SortieAnimatic|null=null,ready=false,loaded=false,loading=false,playing=false,starting=false,startedMusic=false,audioClock=false,t=0,anchor=0,raf=0,epoch=0,audioEpoch=0;
seek.max=String(BATTLE_END);
const cues=BATTLE_SHOTS.map(s=>{const b=document.createElement('button');b.type='button';b.textContent=s.at.toFixed(2)+' · '+s.name;b.onclick=()=>jump(s.at);$('battle-cues').append(b);return b;});
function show(time:number){
 const {shot,progress,index}=battleShot(time),id=shot.id,opt=battleOptics(time),live=id==='flight'||id==='dive'||id==='entry';
 const overlap=id==='flight'&&opt.blend<.999;
 stage.dataset.shot=id;stage.dataset.time=time.toFixed(3);stage.dataset.music=startedMusic?'playing':loaded?'ready':'silent';
 stage.dataset.alarm=String(audioClock&&playing&&warningBuffers.has(selectedWarning)&&opt.alarm);stage.dataset.warning=selectedWarning;stage.dataset.red=opt.red.toFixed(3);stage.dataset.guideCamera=opt.guideCamera.toFixed(5);stage.dataset.blend=opt.blend.toFixed(3);
 paint.hidden=live&&!overlap;paint.style.opacity=overlap?String(1-opt.blend):'1';
 air.hidden=!live;veil.hidden=!live;if(!live){back.hidden=true;plate.hidden=true;}
 blendCanvas.hidden=opt.cloud<=.001;
 if(id==='menu'||id==='standby'){
  renderGuide(ctx,guide,opt.red,false,opt.guideCamera);
  if(opt.red<.2){ctx.fillStyle='rgba(3,9,16,'+(.19*(1-opt.red/.2))+')';ctx.fillRect(0,0,1280,720);}
  if(opt.menu>.001)renderHubExit(ctx,hubBay,hubRoom,hubOperator,opt.menu);
 }else if(id==='clearance')renderGuide(ctx,guide,1,true,opt.guideCamera);
 else if(id==='throttle')renderThrottle(ctx,guide,cockpit,consoleArt,grip,progress,true);
 else if(id==='launch')renderLayeredLaunch(ctx,plane,sky,tunnel,opt.launch,time,compact);
 else if(id==='flight'){
  const q=.35+.65*progress;animatic?.render('formation',q,16.07306+(18.61817-16.07306)*q);
  if(overlap)renderLayeredLaunch(ctx,plane,sky,tunnel,opt.launch,time,compact);
  if(opt.cloud>.001)renderLaunchVeil(blendCtx,progress,opt.cloud);
 }else if(id==='dive')animatic?.render('descent',progress,18.61817+(20.31690-18.61817)*progress);
 else animatic?.render('approach',progress,20.31690+(22.01625-20.31690)*progress);
 shotname.textContent=shot.name;label.textContent=id==='menu'?'':id==='standby'?'VANGUARD / STANDBY':id==='entry'?'COMBAT ENTRY / PREVIEW':shot.name;
 label.hidden=id==='menu';label.dataset.go=String(time>=BATTLE_GO);clock.textContent=time.toFixed(2)+' / '+BATTLE_END.toFixed(2);seek.value=String(time);cues.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
}
function controls(){play.disabled=!ready||loading||!warningReady;replay.disabled=!ready||loading||!warningReady;warning.disabled=!warningReady||loading||warningBuffers.size===0;cues.forEach(b=>b.disabled=!ready);clear.hidden=!loaded;}
function halt(){epoch++;if(raf)cancelAnimationFrame(raf);raf=0;playing=false;starting=false;startedMusic=false;audioClock=false;audio.stop();stage.dataset.alarm='false';play.textContent='▶ PLAY';stage.dataset.music=loaded?'ready':'silent';}
function jump(value:number){halt();t=Math.max(0,Math.min(BATTLE_END,value));if(ready)show(t);}
function tick(){raf=0;if(!playing)return;
 const next=audioClock&&audio.running?audio.time:(performance.now()-anchor)/1000;
 t=Math.min(BATTLE_END,next);startedMusic=loaded&&audioClock&&audio.running&&t>=BATTLE_GO;show(t);
 if(t>=BATTLE_END){halt();status.textContent='Preview complete · replay or inspect a cue.';return;}
 raf=requestAnimationFrame(tick);
}
async function start(){if(!ready||loading||!warningReady||playing||starting)return;if(t>=BATTLE_END-.005)jump(0);const ticket=++epoch;starting=true;
 try{await bounded(audio.resume(),900);if(ticket!==epoch)return;audio.playAt(t);audioClock=true;}catch{if(ticket!==epoch)return;audioClock=false;status.textContent='Audio blocked · silent preview';}
 if(ticket!==epoch)return;starting=false;playing=true;anchor=performance.now()-t*1000;
 play.textContent='Ⅱ PAUSE';raf=requestAnimationFrame(tick);
}
function chooseWarning(choice:WarningVariant){if(!warningBuffers.has(choice))return;selectedWarning=choice;warning.value=choice;audio.setAlarm(warningBuffers.get(choice)!);warningStatus.textContent=choice==='a'?'A · Kinoton / Red Alert Klaxon #3':'B · qubodup / Factory Warning Buzzer · APPROVED';jump(0);}
warning.onchange=()=>chooseWarning(warning.value as WarningVariant);
async function prepareWarnings(){
 await Promise.all(WARNING_VARIANTS.map(async id=>{try{const blob=await fetchOpeningAudio(base+'op/audio/sortie-alert-'+id+'-bs05.wav');const decoded=await bounded(audio.decode(blob,warningDurationValid),15000);warningBuffers.set(id,decoded);}catch{const option=warning.querySelector('option[value="'+id+'"]') as HTMLOptionElement|null;if(option)option.disabled=true;}}));
 warningReady=true;
 if(warningBuffers.has(APPROVED_WARNING))chooseWarning(APPROVED_WARNING);else {warning.value=APPROVED_WARNING;warningStatus.textContent='Approved B unavailable · no automatic substitution';}
 controls();
}
play.onclick=()=>{if(playing||starting)halt();else void start();};
replay.onclick=()=>{jump(0);void start();};seek.oninput=()=>jump(Number(seek.value));
$('full').onclick=()=>{if(document.fullscreenElement)void document.exitFullscreen();else if(stage.requestFullscreen)void stage.requestFullscreen().catch(()=>{status.textContent='Rotate for larger preview.';});};
async function load(blob:Blob,save:boolean,official=false){const ticket=++audioEpoch;halt();loading=true;controls();audioState.textContent='Decoding battle BGM…';
 try{const decoded=await bounded(audio.decode(blob,d=>official?Math.abs(d-178.8)<.35:d>=BATTLE_END-BATTLE_GO),20000);if(ticket!==audioEpoch)return;audio.use(decoded);loaded=true;stage.dataset.audioSource=official?'bundled':'local';audioState.textContent=(official?'Official R2 Take 1':'Local battle BGM')+' ready · '+decoded.duration.toFixed(1)+'s · starts at green light';if(save)void writeTrack(blob,AUDIO_KEY).catch(()=>{audioState.textContent='Battle BGM ready · local cache unavailable';});}
 catch{if(ticket!==audioEpoch)return;loaded=false;delete stage.dataset.audioSource;audio.use(null);audioState.textContent='Audio could not be decoded · select the approved MP3';}
 finally{if(ticket===audioEpoch){loading=false;controls();if(ready)show(t);}}
}
file.onchange=()=>{const f=file.files?.[0];if(f)void load(f,true);};
clear.onclick=()=>{audioEpoch++;halt();loaded=false;loading=false;delete stage.dataset.audioSource;audio.use(null);file.value='';audioState.textContent='BGM removed · battle warning remains available';void writeTrack(null,AUDIO_KEY).catch(()=>{});controls();if(ready)show(t);};
document.addEventListener('visibilitychange',()=>{if(document.hidden)halt();});window.addEventListener('pagehide',halt);
async function init(){
 const warnings=prepareWarnings();
 try{await bounded(Promise.all([guide,cockpit,grip,consoleArt,plane,sky,tunnel,releaseReady,releasePressed,hubBay,hubRoom,hubOperator].map(decodeAssetImage)),22000);
 animatic=new SortieAnimatic(air,sky,plate,veil,back,consoleArt,releaseReady,releasePressed,true);prepareLaunch(compact);ready=true;loading=true;controls();show(0);await warnings;status.textContent='Ready · preparing official battle BGM…';
 const ticket=audioEpoch;
 try{
  let cached:Blob|null=null;try{cached=await bounded(readTrack(OFFICIAL_KEY),1500);}catch{/* optional */}
  if(ticket!==audioEpoch)return;
  if(cached?.size===OFFICIAL_BYTES){await load(cached,false,true);if(loaded||ticket+1!==audioEpoch)return;}
  const gen=audioEpoch;
  try{const blob=await fetchOpeningAudio(OFFICIAL_URL);if(gen!==audioEpoch)return;if(blob.size!==OFFICIAL_BYTES)throw Error('Unexpected soundtrack size');await load(blob,false,true);if(loaded){void writeTrack(blob,OFFICIAL_KEY).catch(()=>{});return;}}catch{/* local fallback */}
  const fallbackGen=audioEpoch;let saved:Blob|null=null;try{saved=await bounded(readTrack(AUDIO_KEY),1500);}catch{/* optional */}
  if(fallbackGen!==audioEpoch)return;if(saved?.size)await load(saved,false);
  if(!loaded)audioState.textContent='Official BGM unavailable · import approved MP3; warning-only preview available.';
 }finally{if(!loaded&&!starting&&!playing){loading=false;controls();}if(ready)status.textContent='Ready · isolated preview, live match integration pending.';}
 }catch{status.textContent='Shared OP assets or WebGL unavailable · refresh and retry.';}
}
controls();void init();
