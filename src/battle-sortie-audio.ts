import {BATTLE_GO,BATTLE_END} from './battle-sortie-timeline';
// Original carrier alarm: two slightly detuned electromechanical horns, rounded
// attacks, falling tails and a filtered low machinery bed. Not a sampled anime cue.
const smooth=(x:number)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export function alertSample(t:number){
 if(t<0||t>=BATTLE_GO)return 0;
 const fade=smooth(t/.22)*(1-smooth((t-(BATTLE_GO-.24))/.24));
 const bed=.025*(Math.sin(t*2*Math.PI*57)+.35*Math.sin(t*2*Math.PI*113));
 const u=t-.22,cycle=((u% .78)+.78)% .78;
 const horn=u<0?0:smooth(cycle/.13)*(1-smooth((cycle-.38)/.27));
 const phase=2*Math.PI*(420*u-15*Math.cos(2*Math.PI*1.2*u)/(2*Math.PI*1.2));
 const a=Math.sin(phase)+.30*Math.sin(2*phase)+.10*Math.sin(3*phase)+.45*Math.sin(phase*1.33);
 return fade*(bed+.115*horn*a);
}
export class BattlePreviewAudio{
 private ctx:AudioContext|null=null;
 private track:AudioBuffer|null=null;
 private alarm:AudioBuffer|null=null;
 private nodes:AudioBufferSourceNode[]=[];
 private startTime=0;private position=0;private active=false;
 private context(){if(this.ctx)return this.ctx;const C=window.AudioContext??(window as Window&{webkitAudioContext?:typeof AudioContext}).webkitAudioContext;if(!C)throw Error('Web Audio unavailable');return this.ctx=new C();}
 async decode(blob:Blob,validate:(d:number)=>boolean){const b=await this.context().decodeAudioData(await blob.arrayBuffer());if(!validate(b.duration))throw Error('Unexpected track duration');return b;}
 use(b:AudioBuffer|null){this.stop();this.track=b;}
 async resume(){const c=this.context();if(c.state!=='running')await c.resume();if(c.state!=='running')throw Error('Audio blocked');}
 private source(b:AudioBuffer,at:number,offset:number){const c=this.context(),n=c.createBufferSource();n.buffer=b;n.connect(c.destination);n.start(at,offset);this.nodes.push(n);}
 playAt(time:number){
  this.stop();const c=this.context();const offset=Math.max(0,Math.min(BATTLE_END,time));this.position=offset;this.startTime=c.currentTime;this.active=true;
  if(offset<BATTLE_GO){
   if(!this.alarm){const rate=22050,b=c.createBuffer(1,Math.ceil(BATTLE_GO*rate),rate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=alertSample(i/rate);this.alarm=b;}
   this.source(this.alarm,this.startTime,offset);
  }
  if(this.track&&Math.max(0,offset-BATTLE_GO)<this.track.duration)this.source(this.track,this.startTime+Math.max(0,BATTLE_GO-offset),Math.max(0,offset-BATTLE_GO));
 }
 get time(){return Math.min(BATTLE_END,this.position+(this.active&&this.ctx?Math.max(0,this.ctx.currentTime-this.startTime):0));}
 get running(){return this.ctx?.state==='running';}
 stop(){this.position=this.time;this.active=false;for(const n of this.nodes){try{n.stop();}catch{}n.disconnect();}this.nodes=[];}
}
