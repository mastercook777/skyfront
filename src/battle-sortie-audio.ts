import {audioContext} from './runtime-audio';
import {BATTLE_GO,BATTLE_END} from './battle-sortie-timeline';
export const WARNING_VARIANTS=['a','b'] as const;
export type WarningVariant=typeof WARNING_VARIANTS[number];
// Producer-approved default; A remains an explicit Studio-only audition candidate.
export const APPROVED_WARNING:WarningVariant='b';
export const warningDurationValid=(d:number)=>Math.abs(d-BATTLE_GO)<.03;
export class BattlePreviewAudio{
 constructor(private readonly duration=BATTLE_END){}
 private ctx:AudioContext|null=null;private disposed=false;
 private track:AudioBuffer|null=null;
 private alarm:AudioBuffer|null=null;
 private nodes:AudioBufferSourceNode[]=[];
 private warningGain:GainNode|null=null;private musicGain:GainNode|null=null;
 private warningLevel=1;private musicLevel=1;
 private startTime=0;private position=0;private active=false;
 private context(){if(this.disposed)throw Error('Audio scene disposed');if(this.ctx)return this.ctx;const ctx=this.ctx=audioContext();this.warningGain=ctx.createGain();this.musicGain=ctx.createGain();this.warningGain.gain.value=this.warningLevel;this.musicGain.gain.value=this.musicLevel;this.warningGain.connect(ctx.destination);this.musicGain.connect(ctx.destination);return ctx;}
 async decode(blob:Blob,validate:(d:number)=>boolean){const b=await this.context().decodeAudioData(await blob.arrayBuffer());if(!validate(b.duration))throw Error('Unexpected track duration');return b;}
 use(b:AudioBuffer|null){this.stop();this.track=b;}
 setAlarm(buffer:AudioBuffer|null){this.stop();this.alarm=buffer;}
 async resume(){const c=this.context();if(c.state!=='running')await c.resume();if(c.state!=='running')throw Error('Audio blocked');}
 setMix(warning:number,music:number){this.warningLevel=warning;this.musicLevel=music;if(this.ctx){this.warningGain?.gain.setTargetAtTime(warning,this.ctx.currentTime,.035);this.musicGain?.gain.setTargetAtTime(music,this.ctx.currentTime,.035);}}
 async visibility(visible:boolean){if(!this.ctx)return;try{if(visible)await this.ctx.resume();else await this.ctx.suspend();}catch{/* gesture may be required */}}
 private source(b:AudioBuffer,at:number,offset:number,music=false,loop=false){const c=this.context(),n=c.createBufferSource();n.buffer=b;n.loop=loop;n.connect((music?this.musicGain:this.warningGain)??c.destination);n.start(at,offset);this.nodes.push(n);}
 playAt(time:number,loopMusic=false){
  this.stop();const c=this.context();const offset=Math.max(0,Math.min(this.duration,time));this.position=offset;this.startTime=c.currentTime;this.active=true;
  if(offset<BATTLE_GO){
   if(this.alarm)this.source(this.alarm,this.startTime,offset);
  }
  if(this.track&&Math.max(0,offset-BATTLE_GO)<this.track.duration)this.source(this.track,this.startTime+Math.max(0,BATTLE_GO-offset),Math.max(0,offset-BATTLE_GO),true,loopMusic);
 }
 get time(){return Math.min(this.duration,this.position+(this.active&&this.ctx?Math.max(0,this.ctx.currentTime-this.startTime):0));}
 dispose(){this.disposed=true;this.stop();this.warningGain?.disconnect();this.musicGain?.disconnect();this.warningGain=null;this.musicGain=null;this.track=null;this.alarm=null;this.ctx=null;}
 get running(){return this.ctx?.state==='running';}
 stop(){this.position=this.time;this.active=false;for(const n of this.nodes){try{n.stop();}catch{}n.disconnect();}this.nodes=[];}
}
