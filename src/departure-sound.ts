import {activateAudio,audioContext} from './runtime-audio';
import {fetchDepartureAsset} from './asset-network';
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
// Only the full departure rehearsal loads the deck stems. Named fold
// studies keep the same radio and alarm bed as their original listening test.
export const deckScore = {
 bay:{anchor:'start',ms:0,length:3250,gain:0.39},
 trolley:{anchor:'start',ms:620,length:2820,gain:0.56},
 lift:{anchor:'lock',ms:-2350,length:2760,gain:0.45},
 spin:{anchor:'release',ms:-1930,length:1810,gain:0.39},
 kick:{anchor:'release',ms:0,length:1430,gain:0.69},
 tunnel:{anchor:'release',ms:285,length:1435,gain:0.5},
 sky:{anchor:'release',ms:1350,length:2820,gain:0.45},
} as const;
type DeckSound=keyof typeof deckScore;
export const deckLiftSound='sfx-lab/r4/lift.wav';
type Sound=DeckSound|'fold'|'alarm'|'operator'|'pilot'|'music';
type Cue={at:number;duration:number;level:number;offset?:number;fade?:number};

export function deckCue(id:DeckSound,{lock,release}:Pick<Clock,'lock'|'release'>):Cue|null{
 if(id==='trolley'&&release-lock<3)return null;
 const {anchor,ms,length,gain}=deckScore[id];
 return {at:{start:0,lock,release}[anchor]+ms/1000,duration:length/1000,level:gain};
}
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
const voices=(veteran:boolean)=>veteran?
 {operator:'bastion-departure/rose.bastion.launch.r7-radio.mp3',pilot:'bastion-departure/bastion.ready.r5-radio.mp3'}:
 {operator:'voice-review/p02-r7/radio/01-op.launch.mp3',pilot:'voice-review/p02-r7/radio/02-pilot.launch.mp3'};
async function decodeClip(ctx:BaseAudioContext,path:string,wanted=()=>true){
 try{
  const blob=await fetchDepartureAsset(scoreURL(path));
  if(!wanted())return null;
  return await ctx.decodeAudioData(await blob.arrayBuffer());
 }catch{return null;}
}
const trackPath='op/audio/break-through-r2-take1.mp3';
export function loadScore(ctx:BaseAudioContext,study:string|null=null,veteran=false,withTrack=true,
 clips=new Map<Sound,Promise<AudioBuffer|null>>()){
 const sources:Partial<Record<Sound,string>>={
  fold:foldPath(study??'W2'),alarm:'op/audio/sortie-alert-b-bs05.wav',...voices(veteran)
 };
 if(withTrack)sources.music=trackPath;
 if(study===null){
  for(const id of Object.keys(deckScore) as DeckSound[]){
   sources[id]=id==='kick'?'sfx-lab/r5/K2.wav':id==='lift'?deckLiftSound:'sfx-lab/r4/'+id+'.wav';
  }
 }
 for(const id of Object.keys(sources) as Sound[]){
  const path=sources[id];
  if(!path)continue;
  // On the trusted launch gesture keep decoded clips and retry only failed ones.
  const warm=clips.get(id);
  clips.set(id,warm?warm.then(clip=>clip??decodeClip(ctx,path)):decodeClip(ctx,path));
 }
 return clips;
}

export function scheduleScore(ctx:BaseAudioContext,clips:ReturnType<typeof loadScore>,t:number,{lock,release,finish}:Clock,effectsOnly=false,linked=false){
 const start=ctx.currentTime-t;
 const nodes=new Map<AudioBufferSourceNode,GainNode>();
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
  nodes.set(src,gain);src.start(when,offset+skip);src.stop(when+left);
 }
 const scheduled=Promise.all([...clips].map(async([id,pending])=>{
  const clip=await pending;
  if(!clip||stopped)return;
  if(effectsOnly&&(id==='alarm'||id==='operator'||id==='pilot'||id==='music'))return;
  if(id==='alarm'){for(const cue of warnings(release))play(clip,cue);}
  else if(id==='music'||id==='operator'||id==='pilot'){
   const lead=id==='music'?attackOffset(clip.getChannelData(0),clip.sampleRate):0;
   const cue=departureCues(release,finish,lead)[id==='music'?2:id==='operator'?0:1];
   play(clip,{...cue,fade:id==='music'?.5:.055});
  }else if(id==='fold'){
   if(release-lock>3)play(clip,{at:lock,duration:clip.duration,level:.51});
  }else{
   const cue=deckCue(id,{lock,release});
   if(cue)play(clip,linked&&id==='sky'?{...cue,fade:1.47}:cue);
  }
 }));
 return {scheduled,stop(){
  stopped=true;
  for(const [node,gain] of nodes){node.onended=null;node.stop();node.disconnect();gain.disconnect();}
  nodes.clear();
 }};
}

export const kickTakes=['R4','K1','K2'] as const;
export type KickTake=typeof kickTakes[number];
export function kickReview(id:string|null):KickTake|null{
 return kickTakes.find(t=>t===id)??null;
}
export function departureSound(study:string|null=null,review:KickTake|null=null,linked=false,veteran=false,withTrack=true){
 let track:Promise<AudioBuffer|null>|undefined;
 let pending:Promise<AudioBuffer|null>|undefined;
 // Rapid map switches share one in-flight download and decode.
 function requestTrack(ctx:AudioContext){
  pending??=decodeClip(ctx,trackPath,()=>withTrack).finally(()=>{pending=undefined;});
  return pending;
 }
 const kicks=new Map<KickTake,Promise<AudioBuffer|null>>();
 function init(ctx:AudioContext){
  const clips=loadScore(ctx,study,veteran,!linked&&withTrack);
  if(linked&&withTrack)track=requestTrack(ctx);
  if(review&&!study){
   kicks.set('K2',clips.get('kick')!);
   for(const id of kickTakes){
    if(id==='K2')continue;
    const path=id==='R4'?'sfx-lab/r4/kick.wav':'sfx-lab/r5/K1.wav';
    const buffer=fetch(scoreURL(path)).then(r=>r.arrayBuffer())
     .then(bytes=>ctx.decodeAudioData(bytes)).catch(()=>null);
    kicks.set(id,buffer);
   }
  }
  return clips;
 }
 let score:ReturnType<typeof loadScore>|undefined,session:ReturnType<typeof scheduleScore>|undefined;
 try{score=init(audioContext());}catch{/* Allow a later trusted gesture. */}
 function stop(){session?.stop();session=undefined;}
 function play(t:number,clock:Clock,effectsOnly=false,kick:KickTake|null=review){
  stop();activateAudio();
  try{
   const ctx=audioContext();
   score??=init(ctx);
   if(linked)loadScore(ctx,study,veteran,false,score);
   if(kick&&kicks.has(kick))score.set('kick',kicks.get(kick)!);
   session=scheduleScore(ctx,score,t,clock,effectsOnly,linked);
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
 function selectPilot(next:boolean){
  veteran=next;
  if(!score)return;
  const files=voices(next);
  for(const id of ['operator','pilot'] as const){
   score.set(id,decodeClip(audioContext(),files[id]));
  }
 }
 function selectTrack(wanted:boolean){
  if(!linked||wanted===withTrack)return;
  withTrack=wanted;track=undefined;
  if(wanted)try{
   track=requestTrack(audioContext());
  }catch{/* a later gesture can resume audio */}
 }
 return {play,stop,switchFold,selectPilot,selectTrack,get track(){
  if(!linked||!withTrack)return;
  try{
   const ctx=audioContext();
   score??=init(ctx);
   return (track??requestTrack(ctx)).then(buffer=>buffer??requestTrack(ctx));
  }catch{return;}
 }};
}
