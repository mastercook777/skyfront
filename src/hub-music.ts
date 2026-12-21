import {audioContext,retireMusic} from './runtime-audio';
import {SceneScope} from './scene-scope';
import {fetchHubMusic} from './asset-network';
import {transitionTo} from './scene-transit';
import {HUB_MUSIC_GAIN,prepareHubLoop} from './hub-music-loop';
const KEY='skyfront.hub.muted',OPENING_KEY='skyfront.opening.muted';
export function initialMute(){try{return (localStorage.getItem(KEY)??localStorage.getItem(OPENING_KEY))==='1';}catch{return false;}}
type State='loading'|'blocked'|'playing'|'muted'|'paused'|'unavailable';
let serial=0;
// The document owns one Ready Room source. Hub/VR UI bindings are scene-scoped.
class ReadyRoom {
 ctx:AudioContext|null=null;gain:GainNode|null=null;buffer:AudioBuffer|null=null;source:AudioBufferSourceNode|null=null;
 loop:{start:number;end:number}|null=null;loading:Promise<void>|null=null;failed=false;muted=initialMute();closed=false;starts=0;sourceId=0;startedAt=0;
 listeners=new Set<()=>void>();
 get state():State{return this.muted?'muted':this.failed?'unavailable':document.hidden||this.closed?'paused':this.source&&this.ctx?.state==='running'?'playing':this.buffer?'blocked':'loading';}
 sync=()=>{for(const fn of this.listeners)fn();};
 private ducked=false;
 duck(active:boolean){
  this.ducked=active;
  this.setGain(this.muted?0:HUB_MUSIC_GAIN,active?1.12:.48);
 }
 setGain(value:number,seconds=.1){
  if(!this.ctx||!this.gain)return;const p=this.gain.gain,now=this.ctx.currentTime;
  if(typeof p.cancelAndHoldAtTime==='function')p.cancelAndHoldAtTime(now);else{const held=p.value;p.cancelScheduledValues(now);p.setValueAtTime(held,now);}
  p.linearRampToValueAtTime(this.ducked?0:value,now+seconds);
 }
 start(){
  if(this.closed||document.hidden||this.muted||this.source||!this.ctx||this.ctx.state!=='running'||!this.buffer||!this.loop)return;
  const node=this.ctx.createBufferSource(),g=this.ctx.createGain();node.buffer=this.buffer;node.loop=true;node.loopStart=this.loop.start;node.loopEnd=this.loop.end;g.gain.value=0;
  node.connect(g);g.connect(this.ctx.destination);this.source=node;this.gain=g;this.startedAt=this.ctx.currentTime;node.start();this.starts++;this.sourceId=++serial;
  this.setGain(HUB_MUSIC_GAIN,.35);this.sync();
 }
 private stateChanged=()=>{this.start();this.sync();};
 context(){if(this.ctx)return this.ctx;const c=this.ctx=audioContext();c.addEventListener('statechange',this.stateChanged);return c;}
 resume(){
  if(this.closed||document.hidden||this.muted||this.failed)return;
  try{const c=this.context();if(c.state==='running'){this.start();this.sync();}else void c.resume().then(()=>{this.start();this.sync();},()=>this.sync());}
  catch{this.failed=true;this.sync();}
 }
 load(){
  if(this.closed||this.muted||this.loading||this.buffer||this.failed)return;
  this.loading=(async()=>{try{
   const c=this.context(),blob=await fetchHubMusic();if(this.closed)return;
   const b=await c.decodeAudioData(await blob.arrayBuffer());if(this.closed)return;
   this.loop=prepareHubLoop(b);this.buffer=b;if(!document.hidden){this.resume();this.start();}
  }catch{if(!this.closed)this.failed=true;}finally{this.loading=null;this.sync();}})();
 }
 unlock=()=>{if(!this.closed&&!this.muted&&!this.failed){this.resume();this.load();}};
 toggle(){
  if(this.failed){this.failed=false;this.muted=false;try{localStorage.setItem(KEY,'0');}catch{}this.unlock();this.sync();return;}
  if(!this.muted&&!this.source&&(this.loading||this.buffer&&this.ctx?.state!=='running')){this.unlock();return;}
  this.muted=!this.muted;try{localStorage.setItem(KEY,this.muted?'1':'0');}catch{}
  if(this.muted)this.setGain(0);else{this.unlock();this.setGain(HUB_MUSIC_GAIN);}this.sync();
 }
 pause(){if(this.ctx?.state==='running')void this.ctx.suspend().catch(()=>{});this.sync();}
 close(defer=false,seconds=1.25){
  if(this.closed)return;this.closed=true;this.ctx?.removeEventListener('statechange',this.stateChanged);
  if(this.ctx&&this.source&&this.gain)retireMusic(this.ctx,[this.gain],[this.source],defer,seconds);
  this.source=null;this.gain=null;this.buffer=null;this.sync();this.listeners.clear();
 }
}
let shared:ReadyRoom|null=null;
export function stopReadyRoom(defer=false,seconds=1.25){const old=shared;shared=null;old?.close(defer,seconds);}
export function bindReadyRoom(root:HTMLElement,button:HTMLButtonElement,scope:SceneScope,initiallyActive=true){
 let active=false,room:ReadyRoom|null=null;
 const sync=()=>{
  const state=room?.state??'paused';root.dataset.hubMusic=state;root.dataset.hubMusicStarts=String(room?.starts??0);
  root.dataset.hubMusicSource=String(room?.sourceId??0);root.dataset.hubMusicStartedAt=String(room?.startedAt??0);
  if(room?.loop)root.dataset.hubMusicLoop=room.loop.start.toFixed(3)+':'+room.loop.end.toFixed(3);else delete root.dataset.hubMusicLoop;
  button.dataset.state=state;button.setAttribute('aria-pressed',String(state==='playing'));
  const label=state==='playing'||state==='loading'?'Mute Hub music':state==='unavailable'?'Retry Hub music':'Enable Hub music';
  button.setAttribute('aria-label',label);button.title=label;
 };
 function setActive(next:boolean){
  if(next===active)return;active=next;
  if(next){room=shared??(shared=new ReadyRoom());room.listeners.add(sync);sync();scope.later(()=>{if(active&&!document.hidden)room?.unlock();},200);}
  else{room?.listeners.delete(sync);if(room===shared)stopReadyRoom(false,.35);room=null;sync();}
 }
 const unlock=()=>{if(active)room?.unlock();};
 const gesture=(e:Event)=>{if(e.target instanceof Node&&button.contains(e.target))return;unlock();};
 for(const type of ['pointerup','click','keydown'])scope.events(document).addEventListener(type,gesture,{capture:true});
 scope.events(button).addEventListener('click',()=>{if(active)room?.toggle();});
 const depart=(defer=false)=>{if(!active||scope.keepReadyRoom)return;if(scope.runtime){if(room===shared)stopReadyRoom(defer);}else room?.setGain(0,.55);};
 scope.onDeparture(depart);
 scope.events(document).addEventListener('visibilitychange',()=>{if(!active)return;if(document.hidden)room?.pause();else unlock();sync();});
 scope.events(window).addEventListener('pagehide',e=>{if(!active)return;if(e.persisted)room?.pause();else if(room===shared)stopReadyRoom(false,.05);});
 scope.events(window).addEventListener('pageshow',e=>{if(e.persisted&&active){if(room)room.setGain(room.muted?0:HUB_MUSIC_GAIN,.2);unlock();sync();}});
 scope.own(()=>{room?.listeners.delete(sync);if(!scope.keepReadyRoom&&room===shared)stopReadyRoom(false,.05);room=null;active=false;});
 if(initiallyActive)setActive(true);else sync();
 return {setActive,depart,get room(){return room;}};
}
export function installHubMusic(root:HTMLElement,button:HTMLButtonElement,scope=new SceneScope()){
 const binding=bindReadyRoom(root,button,scope);
 scope.events(root).addEventListener('click',e=>{
  if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const a=e.target instanceof Element?e.target.closest<HTMLAnchorElement>('a#sortie,a.back,#hub-recovery a'):null;
  if(!a||!a.href||a.inert||a.getAttribute('aria-disabled')==='true')return;
  if(document.documentElement.dataset.sceneTransit==='leaving'){e.preventDefault();return;}e.preventDefault();
  if(a.id==='sortie'&&new URL(a.href).searchParams.get('deploy')==='hub'){
   root.dataset.sortieCommand='confirmed';document.documentElement.dataset.sortieCommand='confirmed';a.setAttribute('aria-disabled','true');
   const sub=a.querySelector<HTMLElement>('#hub-action-sub');if(sub)sub.textContent='LAUNCH CONFIRMED';
   const room=binding.room,c=room?.ctx;
   if(room&&!room.muted&&c?.state==='running'){
    const t=c.currentTime,g=c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.035,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+.145);g.connect(c.destination);
    const o=c.createOscillator();o.type='triangle';o.frequency.setValueAtTime(440,t);o.frequency.setValueAtTime(660,t+.047);o.connect(g);o.onended=()=>{o.disconnect();g.disconnect();};o.start(t);o.stop(t+.16);
   }
  }
  transitionTo(a.href,()=>binding.depart());
 });
 return (active:boolean)=>binding.room?.duck(active);
}
