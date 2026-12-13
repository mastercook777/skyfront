// One hardware clock for the lifetime of a document. Scene buses own
// sources and gains, not the AudioContext. No scene may close it.
let shared:AudioContext|null=null;
let primed=false;
export function audioContext(){
 if(shared&&shared.state!=='closed')return shared;
 const C=window.AudioContext??(window as Window&{webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
 if(!C)throw Error('Web Audio unavailable');
 shared=new C();primed=false;return shared;
}
export function activateAudio(){
 try{
  const c=audioContext();
  if(!primed){const n=c.createBufferSource();n.buffer=c.createBuffer(1,1,c.sampleRate);n.connect(c.destination);n.onended=()=>n.disconnect();n.start();primed=true;}
  if(c.state!=='running')void c.resume().catch(()=>{});
 }catch{/* audio never gates play */}
}
export function audioState(){return shared?.state??'uninitialized';}
export function suspendAudio(){if(shared?.state==='running')void shared.suspend().catch(()=>{});}

// Retirement belongs to the persistent audio clock, not the departing DOM.
// Detach ownership first, ramp on the audio timeline, and only then disconnect.
export function retireMusic(ctx:AudioContext,gains:GainNode[],nodes:AudioBufferSourceNode[],defer=false,seconds=1.25){
 const cleanup=()=>{for(const node of nodes)try{node.disconnect();}catch{}for(const gain of gains)try{gain.disconnect();}catch{}};
 if(!nodes.length){cleanup();return;}
 let started=false,observer:MutationObserver|null=null,timer=0;
 const start=()=>{
  if(started)return;started=true;observer?.disconnect();clearTimeout(timer);
  if(ctx.state==='closed'){cleanup();return;}
  const t=ctx.currentTime,end=t+seconds;
  for(const gain of gains){const p=gain.gain,level=Math.max(0,p.value);p.cancelScheduledValues(t);p.setValueAtTime(level,t);p.linearRampToValueAtTime(level*.72,t+seconds*.3);p.linearRampToValueAtTime(level*.22,t+seconds*.72);p.linearRampToValueAtTime(0,end);}
  for(const node of nodes)try{node.stop(end+.02);}catch{/* already ended */}
  const marker=ctx.createBufferSource();marker.buffer=ctx.createBuffer(1,1,ctx.sampleRate);marker.connect(ctx.destination);marker.onended=()=>{marker.disconnect();cleanup();};marker.start(end+.035);
 };
 if(defer&&document.documentElement.dataset.sceneTransit!=='revealed'){
  observer=new MutationObserver(()=>{if(document.documentElement.dataset.sceneTransit==='revealed')start();});
  observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-scene-transit']});timer=window.setTimeout(start,12000);
 }else start();
}
