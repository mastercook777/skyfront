import {activateAudio,audioContext} from './runtime-audio';
import {fetchOpeningAudio} from './asset-network';
import type {departureAt} from './departure-time';

export function attackOffset(samples:Float32Array,rate:number){
 for(let i=0;i<Math.min(samples.length,rate*.6);i++)if(Math.abs(samples[i])>.02)return i/rate;
 return 0;
}
export function departureCues(release:number,finish:number,lead:number){
 return [
  {at:release-4.07,duration:2.15,level:.87},
  {at:release-1.79,duration:1.68,level:.87},
  {at:release-lead,duration:finish-release+lead,level:.64}
 ];
}
// C08's isolated first BS05-B call and approximate 1.22 s cadence.
// Leave the last 120 ms clear of machinery and warning sound.
export function warnings(release:number){
 const first=.78,last=release-.99,intervals=Math.round((last-first)/1.22);
 return Array.from({length:intervals+1},(_,i)=>{
  const at=first+(last-first)*i/intervals;
  return {at,duration:.87,offset:.78,level:at+.87>release-4.12?.145:.45,fade:.105};
 });
}

type Clock=ReturnType<typeof departureAt>;
type Sound='fold'|'alarm'|'operator'|'pilot'|'music';
type Cue={at:number;duration:number;level:number;offset?:number;fade?:number};

export const layeredFolds = ['F1','F2','F3'];
export const heavyFolds = ['W1','W2'];
export const foldTakes = [...'ABCD'].flatMap(group=>[1,2,3].map(n=>group+n)).concat('M1',layeredFolds,heavyFolds);
export function foldPath(id:string|null){
 if(id&&heavyFolds.includes(id))return 'sfx-lab/r3/'+id+'.wav';
 if(id&&layeredFolds.includes(id))return 'sfx-lab/r2/'+id+'.wav';
 if(id==='M1')return 'sfx-lab/reference/M1.wav';
 if(id==='1')return 'op/audio/fold-study-332.wav';
 return id&&foldTakes.includes(id)?'sfx-lab/r1/'+id+'.wav':'';
}
function scoreURL(path:string){return new URL(import.meta.env.BASE_URL+path,location.href).href;}
export function loadScore(ctx:BaseAudioContext,study:string|null=null){
 const clips=new Map<Sound,Promise<AudioBuffer|null>>();
 const decode=async(bytes:Promise<ArrayBuffer>)=>{
  try{return await ctx.decodeAudioData(await bytes);}catch{return null;}
 };
 const sources={
  fold:foldPath(study),
  alarm:'op/audio/sortie-alert-b-bs05.wav',operator:'voice-review/p02-r7/radio/01-op.launch.mp3',
  pilot:'voice-review/p02-r7/radio/02-pilot.launch.mp3',music:'op/audio/break-through-r2-take1.mp3'
 };
 for(const id of Object.keys(sources) as (keyof typeof sources)[]){
  if(id==='fold'&&!sources.fold)continue;
  const path=scoreURL(sources[id]);
  clips.set(id,decode((id==='music'?fetchOpeningAudio(path):fetch(path)).then(r=>r.arrayBuffer())));
 }
 return clips;
}

export function scheduleScore(ctx:BaseAudioContext,clips:ReturnType<typeof loadScore>,t:number,{lock,release,finish}:Clock){
 const start=ctx.currentTime-t;
 const nodes=new Set<AudioBufferSourceNode>();
 let stopped=false;
 // Each layer uses the same clock, including late decodes and resume
 // midway through a stem. Skip elapsed transients.
 function play(clip:AudioBuffer,cue:Cue){
  const {at,level,offset=0,fade=.055}=cue;
  const duration=Math.min(cue.duration,clip.duration-offset);
  const when=Math.max(ctx.currentTime,start+at),skip=Math.max(0,when-start-at);
  if(stopped||skip>=duration)return;
  const src=ctx.createBufferSource(),gain=ctx.createGain();
  src.buffer=clip;src.connect(gain);gain.connect(ctx.destination);
  const left=duration-skip,up=Math.min(left*.5,.006);
  const peak=level*Math.min(1,(left-up)/fade);
  gain.gain.setValueAtTime(0,when);
  gain.gain.linearRampToValueAtTime(peak,when+up);
  gain.gain.setValueAtTime(peak,when+Math.max(up,left-fade));
  gain.gain.linearRampToValueAtTime(0,when+left);
  src.onended=()=>{nodes.delete(src);src.disconnect();gain.disconnect();};
  nodes.add(src);src.start(when,offset+skip);src.stop(when+left);
 }
 const scheduled=Promise.all([...clips].map(async([id,pending])=>{
  const clip=await pending;
  if(!clip||stopped)return;
  if(id==='alarm'){for(const cue of warnings(release))play(clip,cue);}
  else if(id==='music'||id==='operator'||id==='pilot'){
   const lead=id==='music'?attackOffset(clip.getChannelData(0),clip.sampleRate):0;
   const cue=departureCues(release,finish,lead)[id==='music'?2:id==='operator'?0:1];
   play(clip,{...cue,fade:id==='music'?.5:.055});
  }else if(release-lock>3){
   play(clip,{at:lock,duration:clip.duration,level:.51});
  }
 }));
 return {scheduled,stop(){
  stopped=true;
  for(const node of nodes){node.stop();node.disconnect();}
  nodes.clear();
 }};
}

export function departureSound(study:string|null=null){
 let score:ReturnType<typeof loadScore>|undefined,session:ReturnType<typeof scheduleScore>|undefined;
 try{score=loadScore(audioContext(),study);}catch{/* Allow a later trusted gesture. */}
 function stop(){session?.stop();session=undefined;}
 function play(t:number,clock:Clock){
  stop();activateAudio();
  try{
   const ctx=audioContext();
   session=scheduleScore(ctx,score??=loadScore(ctx,study),t,clock);
  }catch{/* A silent preview remains usable. */}
 }
 async function switchFold(id:string){
  if(!foldTakes.includes(id))return false;
  activateAudio();
  try{
   const ctx=audioContext();
   score??=loadScore(ctx,null);
   const clip=fetch(scoreURL(foldPath(id))).then(res=>res.arrayBuffer())
    .then(bytes=>ctx.decodeAudioData(bytes)).catch(()=>null);
   score.set('fold',clip);
   return !!(await clip);
  }catch{return false;}
 }
 return {play,stop,switchFold};
}
