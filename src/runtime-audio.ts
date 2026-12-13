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
