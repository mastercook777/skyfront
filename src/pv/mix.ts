import {finalCut,director} from './director';
import {audioContext} from '../runtime-audio';
import {ReviewStems,type Score} from './stems';
import {legacy,byId,smooth,type Shot} from './edit';
export const buses=['voice','radio','music','air','fx'] as const;
export type Bus=typeof buses[number];
export type Cue={id:string,start:number,clip:string,bus:Bus,level:number};
const when=(n:number)=>byId(String(n).padStart(2,'0'))!.start;
// Use production mechanical foley. Events span picture cuts, particularly the grip.
export const cues:Cue[]=[
 [5,0,'carriage'],[6,.44,'lift'],[6,3.4,'click'],[7,2,'horn'],[12,3.6,'horn'],
 [14,1.2,'ping'],[15,1,'carriage'],[17,3.55,'thunder'],[19,.74,'lift'],[19,4.66,'fold'],
 [20,.9,'click'],[20,3.55,'thunder'],[21,.9,'thunder'],[21,2.27,'fold'],[21,4.25,'thunder'],
 [24,.66,'carriage'],[25,2,'ping'],[26,4,'click'],[26,8,'lift'],[26,10,'ping'],[27,1.8,'ping'],[28,.04,'ping'],[28,4.62,'click'],[28,6.1,'ping']
].map(([n,offset,clip],i)=>({id:'sound.'+n+'.'+i,start:when(+n)+(+offset),clip:String(clip),level:.48,bus:'fx'}));
// Keep headroom for simultaneous speech, music and foreground Foley.
// Use one trim on the master so mute/unmute cannot change the mix.
const masterTrim=finalCut?10**(-2.3/20):director?1:.82;
export class Mix{
 private stems?:ReviewStems;
 get launchAir(){return this.stems?.launchAir}
 private ctx=audioContext();
 private master=this.ctx.createGain();
 private gains=new Map<Bus,GainNode>();
 private sources=new Map<string,AudioBufferSourceNode>();
 private clips=new Map<string,AudioBuffer>();
 private files=new Map<Bus,AudioBuffer>();
 private controller=new AbortController();
 private active=false;
 private last=-1;
 private engine=this.ctx.createOscillator();
 private thrust=this.ctx.createGain();
 private wind=this.ctx.createBufferSource();
 private breeze=this.ctx.createGain();
 private filter=this.ctx.createBiquadFilter();
 constructor(mute:boolean,private error:(s:string)=>void,ash=false,plates=false){
  const c=this.ctx;
  this.master.gain.value=mute?0:masterTrim;this.master.connect(c.destination);
  for(const key of buses){const g=c.createGain();g.connect(this.master);this.gains.set(key,g)}
  if(!legacy){this.stems=new ReviewStems(c,this.gains,this.error,ash,plates);return}
  const synth=(id:string,len:number,fn:(x:number,noise:number)=>number)=>{
   const b=c.createBuffer(1,Math.ceil(24000*len),24000),d=b.getChannelData(0);
   let seed=2789,l=0;
   for(let i=0;i<d.length;i++){seed=seed*16807%2147483647;l=.83*l+.17*(seed/1073741824-1);d[i]=fn(i/24000,l)}
   this.clips.set(id,b);
  };
  synth('wind',6,(_,a)=>a);
  synth('ping',.74,x=>.17*Math.sin(5560*x)*Math.exp(-6*x));
  synth('horn',2.7,x=>.13*(Math.sin(700*x)+.62*Math.sin(1051*x))*smooth(x,0,.28)*(1-smooth(x,1,2.7)));
  synth('thunder',3,(x,a)=>(a*1.9+.57*Math.sin(241*x+20*Math.log(1+x*9)))*Math.exp(-1.86*x));
  synth('click',.31,(x,a)=>a*Math.exp(-21*(x%.135)));
  this.engine.type='triangle';this.thrust.gain.value=this.breeze.gain.value=0;
  this.wind.buffer=this.clips.get('wind')!;this.wind.loop=true;this.filter.type='lowpass';
  this.wind.connect(this.filter).connect(this.breeze).connect(this.gains.get('air')!);
  this.engine.connect(this.thrust).connect(this.gains.get('fx')!);
  this.engine.start();this.wind.start();
 }
 primed(s:Shot){return this.stems?.primed(s)}
 ready(s:Shot){return this.stems?.ready(s)}
 select(score:Score,s:Shot){this.stems?.select(score,s)}
 warm(s:Shot){
  if(this.stems)return this.stems.warm(s);
  for(const e of cues)if(e.start>=s.start-3&&e.start<s.end+6&&!this.clips.has(e.clip)){
   const id=e.clip;
   this.clips.set(id,this.clips.get('click')!);
   void fetch('./op/audio/deck-'+id+'-331.wav',{signal:this.controller.signal}).then(r=>{if(!r.ok)throw Error(id);return r.arrayBuffer()}).then(b=>this.ctx.decodeAudioData(b)).then(b=>{if(!this.controller.signal.aborted)this.clips.set(id,b)}).catch(()=>{if(!this.controller.signal.aborted)this.error('Foley '+id)});
  }
 }
 set(bus:Bus,value:number,instant=false){
  const gain=this.gains.get(bus)!.gain,now=this.ctx.currentTime;
  gain.cancelScheduledValues(now);
  if(instant)gain.setValueAtTime(value,now);
  else gain.setTargetAtTime(value,now,.01);
 }
 mute(value:boolean){this.master.gain.setTargetAtTime(value?0:masterTrim,this.ctx.currentTime,.01)}
 async swap(bus:Bus,file:File){
  const b=await this.ctx.decodeAudioData(await file.arrayBuffer());
  if(!this.controller.signal.aborted)this.files.set(bus,b);
 }
 private start(id:string,buffer:AudioBuffer,bus:Bus,offset:number,level:number){
  if(offset<0||offset>=buffer.duration||this.sources.has(id))return;
  const c=this.ctx,o=c.createBufferSource(),g=c.createGain();
  o.buffer=buffer;g.gain.value=level;o.connect(g).connect(this.gains.get(bus)!);
  o.onended=()=>{o.disconnect();g.disconnect();if(this.sources.get(id)===o)this.sources.delete(id)};
  this.sources.set(id,o);o.start(0,offset);
 }
 update(s:Shot,t:number,p:number){
  if(this.stems)return this.stems.update(s,t,this.files);
  const c=this.ctx,n=+s.id,over=n===3||n===16;
  const power=over?.16-.12*p:n===1?.034*p:n===2?.04+.048*p:n===4?.033:n===23?.067:n===9?.062*(1-p):n===21?.077:0;
  const wing=n===16?.085*smooth(p,.28,.59):0;
  this.thrust.gain.setTargetAtTime(power+wing,c.currentTime,.055);
  this.engine.frequency.setTargetAtTime((over?112-56*p:54)+wing*830,c.currentTime,.07);
  this.filter.frequency.setTargetAtTime(n===4?320:n===21?4200:1100+500*Math.sin(t*.69),c.currentTime,.1);
  this.breeze.gain.setTargetAtTime(n===18||n===17||n===26&&p>.86?0:n===1?.32*p:n>22?.12:.24,c.currentTime,.08);
  if(!this.active)for(const [bus,b] of this.files)this.start(bus,b,bus,t,1);
  for(const e of cues)if(e.start<=t&&(!this.active||e.start>this.last)){
   const b=this.clips.get(e.clip);if(b)this.start(e.id,b,e.bus,t-e.start,e.level);
  }
  this.active=true;this.last=t;
 }
 pause(){
  if(this.stems)return this.stems.pause();
  for(const n of [this.breeze,this.thrust]){n.gain.cancelScheduledValues(this.ctx.currentTime);n.gain.value=0}
  for(const o of this.sources.values()){o.stop();o.disconnect()}this.sources.clear();this.active=false;
 }
 dispose(){
  this.controller.abort();this.pause();if(this.stems)this.stems.dispose();else{this.wind.stop();this.engine.stop()}this.master.disconnect();
  this.files.clear();this.clips.clear();
 }
}
