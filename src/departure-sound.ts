import {activateAudio,audioContext} from './runtime-audio';
import type {departureAt} from './departure-time';

export function departureSound(){
 const files=['op/audio/sortie-alert-b-bs05.wav','voice-review/p02-r7/radio/01-op.launch.mp3','voice-review/p02-r7/radio/02-pilot.launch.mp3'];
 const clips=files.map(path=>fetch(import.meta.env.BASE_URL+path).then(r=>r.arrayBuffer()).then(data=>audioContext().decodeAudioData(data)).catch(()=>null));
 let session=0,wind:AudioBuffer|undefined;
 const nodes:AudioScheduledSourceNode[]=[];
 function stop(){
  session++;
  for(const node of nodes.splice(0)){node.stop();node.disconnect();}
 }
 function play(t:number,{lock,release}:ReturnType<typeof departureAt>){
  stop();activateAudio();
  try{
   const ctx=audioContext(),start=ctx.currentTime-t,id=session;
   function route(node:AudioScheduledSourceNode){
    const gain=ctx.createGain();node.connect(gain);gain.connect(ctx.destination);
    node.onended=()=>{gain.disconnect();node.disconnect();};nodes.push(node);return gain.gain;
   }
   clips.forEach(async(p,i)=>{
    const clip=await p;
    if(!clip||session!==id)return;
    const at=start+[.07,release-4.07,release-1.79][i];
    const offset=Math.max(0,ctx.currentTime-at),duration=Math.min(clip.duration,i===0?2.92:4);
    if(offset>=duration)return;
    const src=ctx.createBufferSource();src.buffer=clip;
    const gain=route(src);gain.value=i===0?.16:.87;
    gain.setTargetAtTime(0,at+duration-.06,.018);
    src.start(Math.max(ctx.currentTime,at),offset,duration-offset);
   });
   function motor(at:number,duration:number,a:number,b:number,volume:number){
    if(at<t)return;
    const osc=ctx.createOscillator(),gain=route(osc),when=start+at,end=when+duration;
    osc.type='triangle';osc.frequency.setValueAtTime(a,when);osc.frequency.exponentialRampToValueAtTime(b,end);
    gain.setValueAtTime(0,when);gain.linearRampToValueAtTime(volume,when+.025);gain.exponentialRampToValueAtTime(.0001,end);
    osc.start(when);osc.stop(end);
   }
   // A filtered air rush leads the carriage, then opens with the engine.
   if(!wind){
    wind=ctx.createBuffer(1,3*ctx.sampleRate,ctx.sampleRate);
    const data=wind.getChannelData(0);
    let noise=0;
    for(let i=0;i<data.length;i++){
     noise=.94*noise+.06*(2*Math.random()-1);
     data[i]=noise;
    }
   }
   function rush(at:number,duration:number,peak:number){
    const from=Math.max(0,t-at),end=start+at+duration;
    if(from>=duration)return;
    const src=ctx.createBufferSource();src.buffer=wind!;
    const gain=route(src),when=Math.max(start+at,ctx.currentTime);
    gain.setValueAtTime(0,when);
    gain.linearRampToValueAtTime(peak,when+(end-when)*.36);
    gain.linearRampToValueAtTime(0,end);src.start(when,from,duration-from);
   }
   rush(lock-2.33,2.44,.24);rush(release-.45,2.86,.79);
   motor(.04,.21,630,490,.064);motor(.68,.46,158,33,.33);
   motor(lock-2.35,2.75,76,139,.21);motor(lock,.79,135,29,.49);motor(lock+.074,.19,310,80,.14);
   motor(release-.57,1.64,95,660,.12);motor(release,1.64,188,35,.36);
  }catch{/* A silent review remains usable. */}
 }
 return {play,stop};
}
