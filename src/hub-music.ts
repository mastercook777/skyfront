import {audioContext,retireMusic} from './runtime-audio';
import {SceneScope} from './scene-scope';
import {fetchHubMusic} from './asset-network';
import {transitionTo} from './scene-transit';
import {HUB_MUSIC_GAIN,prepareHubLoop} from './hub-music-loop';
const KEY='skyfront.hub.muted',OPENING_KEY='skyfront.opening.muted';
function initialMute(){try{return (localStorage.getItem(KEY)??localStorage.getItem(OPENING_KEY))==='1';}catch{return false;}}
type State='loading'|'blocked'|'playing'|'muted'|'paused'|'unavailable';
// One source for the whole Hub, independent of scene renderer and mode changes.
export function installHubMusic(root:HTMLElement,button:HTMLButtonElement,scope=new SceneScope()){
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
  const c=ctx=audioContext();
  scope.events(c).addEventListener('statechange',()=>{start();sync();});return c;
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
 scope.events(document).addEventListener('pointerup',gesture,{capture:true});
 scope.events(document).addEventListener('click',gesture,{capture:true});
 scope.events(document).addEventListener('keydown',gesture,{capture:true});
 button.addEventListener('click',()=>{
  if(failed){failed=false;muted=false;try{localStorage.setItem(KEY,'0');}catch{}unlock();sync();return;}
  if(!muted&&!source&&buffer&&ctx?.state!=='running'){unlock();return;}
  if(!muted&&!source&&loading){unlock();return;}
  muted=!muted;try{localStorage.setItem(KEY,muted?'1':'0');}catch{}
  if(muted)setGain(0);else{unlock();setGain(HUB_MUSIC_GAIN);}
  sync();
 });
 const depart=(defer=false)=>{if(leaving)return;leaving=true;if(scope.runtime&&ctx&&source&&gain){retireMusic(ctx,[gain],[source],defer);source=null;gain=null;}else setGain(0,.55);sync();};
 scope.onDeparture(depart);
 root.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const a=e.target instanceof Element?e.target.closest<HTMLAnchorElement>('a#sortie,a.back,#hub-recovery a'):null;
  if(!a||!a.href||a.inert||a.getAttribute('aria-disabled')==='true')return;
  if(leaving||document.documentElement.dataset.sceneTransit==='leaving'){e.preventDefault();return;}
  e.preventDefault();
  if(a.id==='sortie'&&new URL(a.href).searchParams.get('deploy')==='hub'){
   // No network or model initialization may precede the confirmation.
   root.dataset.sortieCommand='confirmed';document.documentElement.dataset.sortieCommand='confirmed';a.setAttribute('aria-disabled','true');
   const sub=a.querySelector<HTMLElement>('#hub-action-sub');if(sub)sub.textContent='LAUNCH CONFIRMED';
   if(!muted&&ctx?.state==='running'){
    const c=ctx,t=c.currentTime,g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.035,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+.145);g.connect(c.destination);
    const o=c.createOscillator();o.type='triangle';o.frequency.setValueAtTime(440,t);o.frequency.setValueAtTime(660,t+.047);o.connect(g);o.onended=()=>{o.disconnect();g.disconnect();};o.start(t);o.stop(t+.16);
   }
  }
  transitionTo(a.href,depart);
 });
 function pause(){if(ctx&&ctx.state==='running')void ctx.suspend().catch(()=>{});sync();}
 scope.events(document).addEventListener('visibilitychange',()=>{if(document.hidden)pause();else{unlock();sync();}});
 scope.events(window).addEventListener('pagehide',e=>{
  leaving=true;pause();
  if(!e.persisted){disposed=true;try{source?.stop();}catch{}source?.disconnect();gain?.disconnect();buffer=null;source=null;gain=null;/* Shared context belongs to the document. */}
 });
 scope.events(window).addEventListener('pageshow',e=>{if(e.persisted&&!disposed){leaving=false;setGain(muted?0:HUB_MUSIC_GAIN,.2);unlock();sync();}});
 scope.own(()=>{disposed=true;leaving=true;try{source?.stop();}catch{}source?.disconnect();gain?.disconnect();buffer=null;source=null;gain=null;});
 root.dataset.hubMusicStarts='0';sync();
 // Cosmetic audio must not gate scene initialization or the sortie action.
 scope.later(()=>{if(!document.hidden)unlock();},200);
}
