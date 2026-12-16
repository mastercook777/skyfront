import {activateAudio,audioContext} from './runtime-audio';
import {fetchOpeningAudio} from './asset-network';
import type {departureAt} from './departure-time';

// Align the first audible attack, preserving the approved audio master.
export function attackOffset(samples:Float32Array,rate:number){
 for(let i=0;i<Math.min(samples.length,rate*.6);i++)if(Math.abs(samples[i])>.02)return i/rate;
 return 0;
}
export function departureCues(release:number,finish:number,lead:number){
 return [
  {at:0,duration:Math.min(3.7,release-4.1),level:.49},
  {at:release-4.07,duration:2.15,level:.87},
  {at:release-1.79,duration:1.73,level:.87},
  {at:release-lead,duration:finish-release+lead,level:.54}
 ];
}

export function departureSound(){
 const files=['op/audio/sortie-alert-b-bs05.wav','voice-review/p02-r7/radio/01-op.launch.mp3','voice-review/p02-r7/radio/02-pilot.launch.mp3','op/audio/break-through-r2-take1.mp3'];
 const clips=files.map(async(path,i)=>{
  try{
   const url=new URL(import.meta.env.BASE_URL+path,location.href).href;
   const file=i===3?await fetchOpeningAudio(url):await fetch(url);
   const clip=await audioContext().decodeAudioData(await file.arrayBuffer());
   const lead=i===3?attackOffset(clip.getChannelData(0),clip.sampleRate):0;
   return {clip,lead};
  }catch{return null;}
 });
 let session=0,wind:AudioBuffer|undefined;
 const nodes:AudioScheduledSourceNode[]=[];
 function stop(){
  session++;
  for(const node of nodes.splice(0)){node.stop();node.disconnect();}
 }
 function play(t:number,{lock,release,finish}:ReturnType<typeof departureAt>){
  stop();activateAudio();
  try{
   const ctx=audioContext(),start=ctx.currentTime-t,id=session;
   function route(node:AudioScheduledSourceNode){
    const gain=ctx.createGain();node.connect(gain);gain.connect(ctx.destination);
    node.onended=()=>{gain.disconnect();node.disconnect();};nodes.push(node);return gain.gain;
   }
   clips.forEach(async(p,i)=>{
    const loaded=await p;
    if(!loaded||session!==id)return;
    const {clip,lead}=loaded;
    const cue=departureCues(release,finish,lead)[i];
    const at=start+cue.at,now=ctx.currentTime;
    const offset=Math.max(0,now-at),duration=Math.min(clip.duration,cue.duration);
    if(offset>=duration)return;
    const src=ctx.createBufferSource();src.buffer=clip;
    const gain=route(src);
    const out=i===3?.5:i===0?.28:.055;
    const when=Math.max(now,at),end=at+duration;
    const peak=Math.min(end,Math.max(at+duration-out,when));
    gain.setValueAtTime(0,when);
    gain.linearRampToValueAtTime(cue.level*Math.min(1,(end-when)/out),Math.min(peak,when+.014));
    gain.setValueAtTime(cue.level*Math.min(1,(end-when)/out),peak);
    gain.linearRampToValueAtTime(0,end);
    src.start(when,offset,duration-offset);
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
   rush(lock-2.33,2.44,.24);rush(release-.45,2.86,.47);
   motor(.04,.21,630,490,.064);motor(.68,.46,158,33,.33);
   motor(lock-2.35,2.75,76,139,.21);motor(lock,.79,135,29,.49);motor(lock+.074,.19,310,80,.14);
   if(release-lock>3){
    motor(lock+.47,.068,1350,245,.058);motor(lock+.49,.15,360,64,.095);
   }
   motor(release-.57,1.64,95,660,.12);motor(release,1.22,188,35,.24);
  }catch{/* A silent review remains usable. */}
 }
 return {play,stop};
}
