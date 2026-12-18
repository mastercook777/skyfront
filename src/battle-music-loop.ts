// The original audio files are never rewritten. All times refer to decoded PCM.
export interface LoopPoint { start:number; end:number; fade:number; overlap?:'equal-power'; level?:{boostDb:number; releaseSeconds:number} }
export interface BattleMusicTrack { id:string; title:string; path:string; bpm:number; choices:readonly [LoopPoint,LoopPoint,LoopPoint] }
// A+ uses the exact A boundaries, a 2 dB lift and four-bar smooth release.
function levelBalanced(point:LoopPoint,bpm:number):LoopPoint{
 return {...point,level:{boostDb:2,releaseSeconds:16*60/bpm}};
}
const throughA={start:5.9085,end:170.8496,fade:.41};
const breakwaterA={start:16.6935,end:182.094,fade:.405};
export const BATTLE_MUSIC_TRACKS:readonly BattleMusicTrack[]=[
 {id:'break-through',title:'Break Through',path:'op/audio/break-through-r2-take1.mp3',bpm:147,choices:[
  throughA,levelBalanced(throughA,147),{start:30.5572,end:148.1166,fade:.41}]},
 {id:'breakwater',title:'Operation Breakwater',path:'audio/breakwater/operation-breakwater-a1.mp3',bpm:148,choices:[
  breakwaterA,{...levelBalanced(breakwaterA,148),overlap:'equal-power'},{start:13.4509,end:185.3389,fade:.405}]}
];
interface PCM { sampleRate:number; length:number; numberOfChannels:number; getChannelData(channel:number):Float32Array }
export function loopFrames(source:PCM,point:LoopPoint){
 const start=Math.round(point.start*source.sampleRate),end=Math.round(point.end*source.sampleRate),fade=Math.round(point.fade*source.sampleRate);
 if(!Number.isFinite(start)||!Number.isFinite(end)||!Number.isFinite(fade)||fade<2||start<fade||end>source.length||end-start<=fade)throw Error('Invalid loop points for decoded music');
 const boostDb=point.level?.boostDb??0,release=point.level?Math.round(point.level.releaseSeconds*source.sampleRate):0;
 if(point.level&&(!Number.isFinite(release)||!Number.isFinite(boostDb)||release<2||boostDb<0||start+release>end-fade))throw Error('Invalid loop gain envelope');
 return {start,end,fade,release,boostDb,equalPower:point.overlap==='equal-power'};
}
type LoopFrames=ReturnType<typeof loopFrames>;
const smooth=(x:number)=>x*x*(3-2*x);
// The lead-in reaches precisely the same gain at the last pre-start frame
// and the first start frame. Fade back to unity over four bars.
function levelGain(frame:number,f:LoopFrames){
 if(!f.boostDb||frame<f.start-f.fade||frame>=f.start+f.release)return 1;
 const amount=frame<f.start?smooth((frame-(f.start-f.fade))/(f.fade-1)):1-smooth((frame-f.start)/(f.release-1));
 return 10**(f.boostDb*amount/20);
}
// Round here, matching a real Float32 AudioBuffer mutation in prepareBattleLoop.
function leveled(data:Float32Array,frame:number,f:LoopFrames){
 return Math.fround(data[frame]*levelGain(frame,f));
}
// Blend on the outgoing side against the natural lead-in to the loop start.
// Last frame equals the (optionally leveled) preceding frame, for each channel.
function blend(outgoing:number,incoming:number,index:number,fade:number,equalPower:boolean){
 const w=smooth(index/(fade-1)),out=1-w;
 // Normalize the two weights in quadrature: uncorrelated sounds otherwise
 // dip by about 3 dB at the center. Endpoints and their slopes stay intact.
 const value=outgoing*out+incoming*w;
 return equalPower?value/Math.hypot(out,w):value;
}
export function prepareBattleLoop(source:PCM,point:LoopPoint){
 const f=loopFrames(source,point),{start,end,fade,release,boostDb}=f;
 for(let ch=0;ch<source.numberOfChannels;ch++){
  const data=source.getChannelData(ch);
  if(boostDb)for(let i=start-fade;i<start+release;i++)data[i]=leveled(data,i,f);
  for(let i=0;i<fade;i++)data[end-fade+i]=blend(data[end-fade+i],data[start-fade+i],i,fade,f.equalPower);
 }
 return {loopStart:start/source.sampleRate,loopEnd:end/source.sampleRate};
}
// Render the exact same seam as a looping buffer, without modifying the source.
export function buildLoopAudition(source:PCM,point:LoopPoint|null,seconds=8){
 const f=point?loopFrames(source,point):{start:0,end:source.length,fade:0,release:0,boostDb:0,equalPower:false};
 const before=Math.min(Math.round(seconds*source.sampleRate),f.end);
 const after=Math.min(Math.round(seconds*source.sampleRate),point?f.end-f.start:source.length);
 const channels=Array.from({length:source.numberOfChannels},(_,ch)=>{
  const data=source.getChannelData(ch),output=new Float32Array(before+after);
  for(let i=0;i<before;i++){
   const frame=f.end-before+i,j=frame-(f.end-f.fade);
   output[i]=point&&j>=0?blend(data[frame],leveled(data,f.start-f.fade+j,f),j,f.fade,f.equalPower):leveled(data,frame,f);
  }
  for(let i=0;i<after;i++)output[before+i]=leveled(data,f.start+i,f);
  return output;
 });
 return {channels,sampleRate:source.sampleRate,seamTime:before/source.sampleRate};
}
