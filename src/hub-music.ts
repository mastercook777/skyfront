import {fetchHubMusic} from './asset-network';
import {HUB_MUSIC_GAIN,HUB_EXIT_FADE,prepareHubLoop} from './hub-music-loop';
const KEY='skyfront.hub.muted',OPENING_KEY='skyfront.opening.muted';
function initialMute(){try{return (localStorage.getItem(KEY)??localStorage.getItem(OPENING_KEY))==='1';}catch{return false;}}
type State='loading'|'blocked'|'playing'|'muted'|'paused'|'unavailable';
// One source for the whole Hub, independent of scene renderer and mode changes.
export function installHubMusic(root:HTMLElement,button:HTMLButtonElement){
 let ctx:AudioContext|null=null,gain:GainNode|null=null,buffer:AudioBuffer|null=null,source:AudioBufferSourceNode|null=null;
 let loop:{start:number;end:number}|null=null,loading:Promise<void>|null=null,failed=false,muted=initialMute(),leaving=false,disposed=false,starts=0;
 function sync(){
  const state:State=muted?'muted':failed?'unavailable':document.hidden||leaving?'paused':source&&ctx?.state==='running'?'playing':buffer?'blocked':'loading';
  root.dataset.hubMusic=state;button.dataset.state=state;button.setAttribute('aria-pressed',String(!muted&&state==='playing'));
  const label=state==='playing'||state==='loading'?'Mute Hub music':state==='unavailable'?'Retry Hub music':'Enable Hub music';
  button.setAttribute('aria-label',label);button.title=label;
 }
 function setGain(value:number,seconds=.1){
  if(!ctx||!gain)return;
  const param=gain.gain,now=ctx.currentTime;
  if(typeof param.cancelAndHoldAtTime==='function')param.cancelAndHoldAtTime(now);
  else{const held=param.value;param.cancelScheduledValues(now);param.setValueAtTime(held,now);}
  param.linearRampToValueAtTime(value,now+seconds);
 }
 function start(){
  if(disposed||leaving||document.hidden||muted||source||!ctx||ctx.state!=='running'||!buffer||!loop)return;
  const node=ctx.createBufferSource(),g=ctx.createGain();
  node.buffer=buffer;node.loop=true;node.loopStart=loop.start;node.loopEnd=loop.end;g.gain.value=0;
  node.connect(g);g.connect(ctx.destination);source=node;gain=g;
  node.start();root.dataset.hubMusicStarts=String(++starts);root.dataset.hubMusicLoop=loop.start.toFixed(3)+':'+loop.end.toFixed(3);
  setGain(HUB_MUSIC_GAIN,.35);sync();
 }
 function context(){
  if(ctx)return ctx;
  const C=window.AudioContext??(window as Window&{webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
  if(!C)throw Error('Web Audio unavailable');
  const c=ctx=new C();
  c.addEventListener('statechange',()=>{start();sync();});return c;
 }
 function resume(){
  if(disposed||leaving||document.hidden||muted||failed)return;
  try{const c=context();if(c.state==='running'){start();sync();}else void c.resume().then(()=>{start();sync();},()=>sync());}
  catch{failed=true;sync();}
 }
 function load(){
  if(disposed||leaving||muted||loading||buffer||failed)return;
  loading=(async()=>{
   try{
    const c=context(),blob=await fetchHubMusic();
    if(disposed)return;
    const b=await c.decodeAudioData(await blob.arrayBuffer());if(disposed)return;
    loop=prepareHubLoop(b);buffer=b;
    if(!document.hidden&&!leaving){resume();start();}
   }catch{if(!disposed)failed=true;}
   finally{loading=null;sync();}
  })();
 }
 function unlock(){if(!muted&&!failed){resume();load();}}
 function gesture(e:Event){if(e.target instanceof Node&&button.contains(e.target))return;unlock();}
 // Re-attempt resume synchronously during trusted gestures; never await network
 // or a blocked autoplay promise before giving controls back to the player.
 document.addEventListener('pointerup',gesture,{capture:true});
 document.addEventListener('click',gesture,{capture:true});
 document.addEventListener('keydown',gesture,{capture:true});
 button.addEventListener('click',()=>{
  if(failed){failed=false;muted=false;try{localStorage.setItem(KEY,'0');}catch{}unlock();sync();return;}
  if(!muted&&!source&&buffer&&ctx?.state!=='running'){unlock();return;}
  if(!muted&&!source&&loading){unlock();return;}
  muted=!muted;try{localStorage.setItem(KEY,muted?'1':'0');}catch{}
  if(muted)setGain(0);else{unlock();setGain(HUB_MUSIC_GAIN);}
  sync();
 });
 root.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const a=e.target instanceof Element?e.target.closest<HTMLAnchorElement>('a#sortie,a.back,#hub-recovery a'):null;
  if(!a||!a.href||a.inert||a.getAttribute('aria-disabled')==='true')return;
  if(leaving){e.preventDefault();return;}
  if(!source||muted||ctx?.state!=='running')return;
  e.preventDefault();leaving=true;setGain(0,HUB_EXIT_FADE);sync();
  window.setTimeout(()=>location.assign(a.href),Math.round(HUB_EXIT_FADE*1000)+20);
 });
 function pause(){if(ctx&&ctx.state==='running')void ctx.suspend().catch(()=>{});sync();}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else{unlock();sync();}});
 window.addEventListener('pagehide',e=>{
  leaving=true;pause();
  if(!e.persisted){disposed=true;try{source?.stop();}catch{}source?.disconnect();gain?.disconnect();buffer=null;source=null;gain=null;if(ctx)void ctx.close().catch(()=>{});}
 });
 window.addEventListener('pageshow',e=>{if(e.persisted&&!disposed){leaving=false;setGain(muted?0:HUB_MUSIC_GAIN,.2);unlock();sync();}});
 root.dataset.hubMusicStarts='0';sync();
 // Cosmetic audio must not gate scene initialization or the sortie action.
 window.setTimeout(()=>{if(!document.hidden)unlock();},200);
}
