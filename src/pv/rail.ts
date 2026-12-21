import {audioContext} from '../runtime-audio';

// Only the last cockpit exposure survives scene teardown. No aircraft,
// launch art or second renderer behind the flight deck.
export function holdRail(frame:HTMLCanvasElement,air?:AudioBuffer){
 const cover=document.createElement('div');cover.id='runtime-departure';cover.dataset.source='pv';
 const still=document.createElement('canvas');
 still.width=frame.width;still.height=frame.height;
 still.getContext('2d')!.drawImage(frame,0,0);cover.append(still);
 let release=()=>{};
 // Carry the existing cockpit ambience through cold shader compilation.
 // No second score, alarm, launch impulse or narration is started here.
 if(air&&air.duration>18)try{
  const ctx=audioContext(),src=ctx.createBufferSource(),gain=ctx.createGain(),now=ctx.currentTime;
  src.buffer=air;src.connect(gain);gain.connect(ctx.destination);
  gain.gain.value=0;gain.gain.linearRampToValueAtTime(.43,now+.19);
  src.onended=()=>{src.disconnect();gain.disconnect()};
  src.start(now,air.duration-11);
  let stopped=false;
  release=()=>{
   if(stopped)return;stopped=true;
   const t=ctx.currentTime;gain.gain.cancelScheduledValues(t);
   gain.gain.setTargetAtTime(0,t,.058);src.stop(t+.32);
  };
 }catch{/* Silent mode must not prevent field entry. */}
 return {cover,release};
}
