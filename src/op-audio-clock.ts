import {audioContext,retireMusic} from './runtime-audio';
import {OP_DURATION,audioOffsetForDuration} from './op-timeline';
/** Decode once from a local Blob. Only the configured preview region is retained in memory.
 * AudioContext's hardware clock drives the animation; never stream/seek an MP3
 * during playback. A new one-shot source is created for every seek or replay. */
export class PreviewAudio{
 constructor(private readonly duration=OP_DURATION,private readonly offsetForDuration:(duration:number)=>number|null=audioOffsetForDuration,private readonly preserveTail=false){}
 private ctx:AudioContext|null=null;
 private buffer:AudioBuffer|null=null;
 private source:AudioBufferSourceNode|null=null;
 private gain:GainNode|null=null;
 private muted=false;
 setMuted(value:boolean){this.muted=value;if(this.gain&&this.ctx){const now=this.ctx.currentTime,param=this.gain.gain;param.cancelScheduledValues(now);param.setTargetAtTime(value?0:1,now,.012);}}
 private startTime=0;
 private position=0;
 private getContext(){if(this.ctx)return this.ctx;return this.ctx=audioContext();}
 async decode(blob:Blob,validateDuration?:(duration:number)=>boolean):Promise<AudioBuffer>{const ctx=this.getContext();const full=await ctx.decodeAudioData(await blob.arrayBuffer());if(validateDuration&&!validateDuration(full.duration))throw new Error('Unexpected official soundtrack duration.');const offset=this.offsetForDuration(full.duration);if(offset===null)throw new Error('Expected the full Take 1 or the matching preview cut.');if(this.preserveTail&&offset===0&&full.duration>=this.duration)return full;const start=Math.round(offset*full.sampleRate),length=Math.round(this.duration*full.sampleRate);const trimmed=ctx.createBuffer(full.numberOfChannels,length,full.sampleRate);for(let i=0;i<full.numberOfChannels;i++){const samples=full.getChannelData(i).subarray(start,Math.min(full.length,start+length));trimmed.copyToChannel(samples,i);}return trimmed;}
 use(buffer:AudioBuffer|null){this.stop();this.buffer=buffer;this.position=0;}
 async resume(){const ctx=this.getContext();if(ctx.state!=='running')await ctx.resume();if(ctx.state!=='running')throw new Error('Audio not running');}
 playAt(offset:number,fadeIn=0){if(fadeIn>0&&this.source&&this.gain&&this.ctx){const source=this.source,gain=this.gain,t=this.ctx.currentTime;this.fadeOut(fadeIn);source.onended=()=>{source.disconnect();gain.disconnect();};try{source.stop(t+fadeIn);}catch{}this.source=null;this.gain=null;}else this.stop();if(!this.buffer||!this.ctx)throw new Error('No decoded audio');const at=Math.max(0,Math.min(this.end,offset));this.position=at;if(at>=this.end-.001)return;const node=this.ctx.createBufferSource();node.buffer=this.buffer;{const gain=this.ctx.createGain(),level=this.muted?0:1;gain.gain.setValueAtTime(fadeIn>0?0:level,this.ctx.currentTime);if(fadeIn>0)gain.gain.linearRampToValueAtTime(level,this.ctx.currentTime+Math.min(.2,fadeIn));node.connect(gain);gain.connect(this.ctx.destination);this.gain=gain;}this.startTime=this.ctx.currentTime;this.source=node;node.start(0,at);}
 depart(){if(this.ctx&&this.source&&this.gain){this.position=this.time;retireMusic(this.ctx,[this.gain],[this.source]);this.source=null;this.gain=null;}}
 fadeOut(seconds=.22){if(this.gain&&this.ctx){const p=this.gain.gain,t=this.ctx.currentTime;if(typeof p.cancelAndHoldAtTime==='function')p.cancelAndHoldAtTime(t);else{const held=p.value;p.cancelScheduledValues(t);p.setValueAtTime(held,t);}p.linearRampToValueAtTime(0,t+seconds);}}
 get end(){return this.buffer?.duration??this.duration;}
 get time(){return Math.min(this.end,this.position+(this.source&&this.ctx?Math.max(0,this.ctx.currentTime-this.startTime):0));}
 get running(){return this.ctx?.state==='running';}
 stop(){this.position=this.time;if(this.source){try{this.source.stop();}catch{/* stopped */}this.source.disconnect();this.source=null;}if(this.gain){this.gain.disconnect();this.gain=null;}}
}
