// The original audio files are never rewritten. All times refer to decoded PCM.
export interface LoopPoint { start:number; end:number; fade:number }
export interface BattleMusicTrack { id:string; title:string; path:string; bpm:number; choices:readonly [LoopPoint,LoopPoint] }
export const BATTLE_MUSIC_TRACKS:readonly BattleMusicTrack[]=[
 {id:'break-through',title:'Break Through',path:'op/audio/break-through-r2-take1.mp3',bpm:147,choices:[
  {start:5.9085,end:170.8496,fade:.41},{start:30.5572,end:148.1166,fade:.41}]},
 {id:'breakwater',title:'Operation Breakwater',path:'audio/breakwater/operation-breakwater-a1.mp3',bpm:148,choices:[
  {start:16.6935,end:182.094,fade:.405},{start:13.4509,end:185.3389,fade:.405}]}
];
interface PCM { sampleRate:number; length:number; numberOfChannels:number; getChannelData(channel:number):Float32Array }
export function loopFrames(source:PCM,point:LoopPoint){
 const start=Math.round(point.start*source.sampleRate),end=Math.round(point.end*source.sampleRate),fade=Math.round(point.fade*source.sampleRate);
 if(!Number.isFinite(start)||!Number.isFinite(end)||!Number.isFinite(fade)||fade<2||start<fade||end>source.length||end-start<=fade)throw Error('Invalid loop points for decoded music');
 return {start,end,fade};
}
// Blend on the outgoing side against the natural lead-in to the loop start.
// Last frame equals the actual preceding frame, including both stereo channels.
function blend(outgoing:number,incoming:number,index:number,fade:number){
 const x=index/(fade-1),w=x*x*(3-2*x);
 return outgoing*(1-w)+incoming*w;
}
export function prepareBattleLoop(source:PCM,point:LoopPoint){
 const {start,end,fade}=loopFrames(source,point);
 for(let ch=0;ch<source.numberOfChannels;ch++){
  const data=source.getChannelData(ch);
  for(let i=0;i<fade;i++)data[end-fade+i]=blend(data[end-fade+i],data[start-fade+i],i,fade);
 }
 return {loopStart:start/source.sampleRate,loopEnd:end/source.sampleRate};
}
// Render the exact same seam as a looping buffer, without modifying the source.
export function buildLoopAudition(source:PCM,point:LoopPoint|null,seconds=8){
 const f=point?loopFrames(source,point):{start:0,end:source.length,fade:0};
 const before=Math.min(Math.round(seconds*source.sampleRate),f.end);
 const after=Math.min(Math.round(seconds*source.sampleRate),point?f.end-f.start:source.length);
 const channels=Array.from({length:source.numberOfChannels},(_,ch)=>{
  const data=source.getChannelData(ch),output=new Float32Array(before+after);
  for(let i=0;i<before;i++){
   const frame=f.end-before+i,j=frame-(f.end-f.fade);
   output[i]=point&&j>=0?blend(data[frame],data[f.start-f.fade+j],j,f.fade):data[frame];
  }
  output.set(data.subarray(f.start,f.start+after),before);
  return output;
 });
 return {channels,sampleRate:source.sampleRate,seamTime:before/source.sampleRate};
}
