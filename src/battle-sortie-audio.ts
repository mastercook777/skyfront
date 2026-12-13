import {BATTLE_GO,BATTLE_END} from './battle-sortie-timeline';
// BS03: single motor-driven, multi-port industrial warning. Two long
// pressure pulses, one continuous rotor phase, no second musical pitch,
// no vibrato or cartoon pitch resetting. Original synthesized audio.
const TAU=2*Math.PI;
const smooth=(x:number)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
function pulse(t:number,start:number,end:number){return smooth((t-start)/.095)*(1-smooth((t-end+.16)/.16));}
// Rotor accelerates only once, from 305 to 363 Hz; integral of an
// exponential spin-up keeps phase and angular velocity continuous.
function rotor(t:number){
 const age=Math.max(0,t-.15);
 const phase=TAU*(363*age-58*.16*(1-Math.exp(-age/.16)));
 // Port-opening pressure is non-sinusoidal. Fixed integer harmonics,
 // weighted for the 700–1500 Hz horn body, are audible on phone speakers.
 return .53*Math.sin(phase)+.42*Math.sin(2*phase-.42)+.28*Math.sin(3*phase-.88)+.13*Math.sin(4*phase-1.05)+.055*Math.sin(5*phase-1.15);
}
function direct(t:number){
 if(t<.15)return 0;
 const gate=pulse(t,.18,1.04)+pulse(t,1.22,2.10);
 return .255*gate*Math.tanh(1.42*rotor(t));
}
export function alertSample(t:number,channel=0){
 if(t<=0||t>=BATTLE_GO)return 0;
 const fade=smooth(t/.15)*(1-smooth((t-(BATTLE_GO-.14))/.14));
 // Motor and pressure bed: subtle rather than a competing tune.
 const age=Math.max(0,t-.12);
 const motor=.014*smooth(age/.25)*(Math.sin(TAU*91*t)+.33*Math.sin(TAU*182*t+.4));
 const vent=.008*(Math.sin(TAU*137*t+.4)+.34*Math.sin(TAU*211*t+1.2));
 // Nearby direct horn + asymmetrical short metallic-room reflections.
 // Direct path remains centered, compatible with a mono phone speaker.
 const a=channel===0?.027:.034,b=channel===0?.069:.061,d=channel===0?.117:.128,e=channel===0?.181:.166;
 const body=direct(t)*.88+direct(t-a)*.15+direct(t-b)*.105+direct(t-d)*.07+direct(t-e)*.045;
 return fade*Math.tanh(body+motor+vent);
}
export function renderAlert(rate=44100){
 const frames=Math.ceil(BATTLE_GO*rate),left=new Float32Array(frames),right=new Float32Array(frames);
 for(let i=0;i<frames;i++){left[i]=alertSample(i/rate,0);right[i]=alertSample(i/rate,1);}
 return [left,right] as const;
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
 private prepareAlarm(){if(this.alarm)return;const c=this.context(),rate=44100,[l,r]=renderAlert(rate),b=c.createBuffer(2,l.length,rate);b.getChannelData(0).set(l);b.getChannelData(1).set(r);this.alarm=b;}
 async resume(){const c=this.context();this.prepareAlarm();if(c.state!=='running')await c.resume();if(c.state!=='running')throw Error('Audio blocked');}
 private source(b:AudioBuffer,at:number,offset:number){const c=this.context(),n=c.createBufferSource();n.buffer=b;n.connect(c.destination);n.start(at,offset);this.nodes.push(n);}
 playAt(time:number){
  this.stop();const c=this.context();this.prepareAlarm();const offset=Math.max(0,Math.min(BATTLE_END,time));this.position=offset;this.startTime=c.currentTime;this.active=true;
  if(offset<BATTLE_GO){
   if(this.alarm)this.source(this.alarm,this.startTime,offset);
  }
  if(this.track&&Math.max(0,offset-BATTLE_GO)<this.track.duration)this.source(this.track,this.startTime+Math.max(0,BATTLE_GO-offset),Math.max(0,offset-BATTLE_GO));
 }
 get time(){return Math.min(BATTLE_END,this.position+(this.active&&this.ctx?Math.max(0,this.ctx.currentTime-this.startTime):0));}
 get running(){return this.ctx?.state==='running';}
 stop(){this.position=this.time;this.active=false;for(const n of this.nodes){try{n.stop();}catch{}n.disconnect();}this.nodes=[];}
}
