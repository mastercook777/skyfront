import {audioContext} from './runtime-audio';
// Combat audio: licensed local one-shots and original procedural mecha/flight cues.
// No network request to third-party sites at runtime. See docs/audio-credits.md.
import {synthBeam,beamProfiles} from './beam-saber';
import {synthMechStep} from './mech-step';
import {mechanicalKinds,synthTransform,type MechanicalKind,resonantTransformKinds,synthResonantTransform,type ResonantTransformKind,type TransformSlot} from './transform-sfx';
export type {TransformSlot} from './transform-sfx';
import {transformStages,reverseTransformStages} from './transform-timing';
export {transformStages} from './transform-timing';
export type Sound='salvoGatling'|'gatling'|'bullet'|'pierce'|'shell'|'artillery'|'aa'|'repair'|'impact'|'explosion'|'slash'|'saber'|'missile'|'transform'|'deploy'|'capture'|'land'|'heavyAutocannon'|'armorPiercingAutocannon'|'transformRelease'|'transformDrive'|'transformShift'|'transformLock'|'pulseLaser'|'missileScan'|'missileLock'|'missileFull'|'mechStep'|'mechStepHard'|'transformOriginal'|'transformOriginalRelease'|'transformOriginalDrive'|'transformOriginalShift'|'transformOriginalLock'|'transformEnhanced'|'transformEnhancedRelease'|'transformEnhancedDrive'|'transformEnhancedShift'|'transformEnhancedLock'|ResonantTransformKind;
type Point={x:number;z:number};
export type BladeSlot='A'|'B'|'C';
export type BladeEvent='slash'|'saber';
// Approved resonant blade family: reduce both overlapping swing and contact peaks.
export const bladePlaybackGain=(event:BladeEvent)=>event==='saber'?.16:.30;
type BladeCandidate={name:string;buffer:AudioBuffer};
export class BladeCandidates<T>{
 selected:BladeSlot|'baseline'='baseline';
 private slots=new Map<string,T>();
 set(slot:BladeSlot,event:BladeEvent,value:T){this.slots.set(slot+':'+event,value);}
 get(slot:BladeSlot,event:BladeEvent){return this.slots.get(slot+':'+event);}
 clear(slot:BladeSlot){for(const event of ['slash','saber'] as const)this.slots.delete(slot+':'+event);}
 resolve(event:Sound){return this.selected!=='baseline'&&(event==='slash'||event==='saber')?this.get(this.selected,event):undefined;}
}
// Prepare an isolated mono one-shot. Silence trim, bounded peak and click-free edges;
// no arbitrary time stretch or pitch change. Candidates remain local to this session.
export function prepareBladeSample(input:Float32Array,rate:number){
 let peak=0;for(const v of input){if(!Number.isFinite(v))throw Error('Invalid audio');peak=Math.max(peak,Math.abs(v));}
 if(peak<.001)throw Error('Audio is silent');
 let start=0,end=input.length;while(start<end&&Math.abs(input[start])<peak*.025)start++;
 while(end>start&&Math.abs(input[end-1])<peak*.025)end--;
 start=Math.max(0,start-Math.round(rate*.008));end=Math.min(input.length,end+Math.round(rate*.025),start+Math.round(rate*.85));
 const out=new Float32Array(end-start),gain=Math.min(8,.82/peak);
 for(let i=0;i<out.length;i++)out[i]=input[start+i]*gain*Math.min(1,i/Math.max(1,rate*.003),(out.length-1-i)/Math.max(1,rate*.025));
 if(out.length<rate*.025)throw Error('Audio is too short');return out;
}
type Sample='rifle'|'tank'|'cannon'|'servo'|'clank'|'sweep'|'rocket'|'boom'|'impact'|'click'|'air'|'crack'|'heavy'|'slide'|'jetLoop'|'pulse'|'hudBeep'|'energySwing'|'energyContact'|'stepBody'|'stepHardBody'|MechanicalKind|ResonantTransformKind;
type LayerEQ={type:'lowshelf'|'peaking'|'highshelf';hz:number;db:number;q?:number};
type Layer={id:Sample;gain:number;rate:number;delay?:number;duration?:number;fade?:number;cutoff?:number;eq?:readonly LayerEQ[]};
export const soundDesign:Record<Sound,readonly Layer[]>={
 // GunShotGverb is a complete recorded report, with body and natural reflection.
 salvoGatling:[{id:'heavy',gain:.23,rate:1.08,duration:.14,fade:.045,cutoff:5200},{id:'rifle',gain:.085,rate:1.10,duration:.09,fade:.025},{id:'crack',gain:.035,rate:.87,duration:.09,fade:.04}],
 gatling:[{id:'heavy',gain:.19,rate:1.22,duration:.105,fade:.035},{id:'rifle',gain:.065,rate:1.12,duration:.085,fade:.025}],
 bullet:[{id:'heavy',gain:0.2,rate:1.19,duration:.74,fade:.16},{id:'rifle',gain:0.055,rate:1.04,duration:.14}],
 heavyAutocannon:[{id:'heavy',gain:0.34,rate:.94,duration:1.12,fade:.20},{id:'tank',gain:0.075,rate:1.16,duration:.22,fade:.06},{id:'clank',gain:0.035,rate:1.38,delay:.075,duration:.10,fade:.04}],
 armorPiercingAutocannon:[{id:'heavy',gain:0.36,rate:.86,duration:1.24,fade:.22},{id:'tank',gain:0.095,rate:1.05,duration:.30,fade:.08},{id:'clank',gain:0.04,rate:1.28,delay:.085,duration:.12,fade:.04}],
 pierce:[{id:'heavy',gain:0.28,rate:1.02,duration:.94,fade:.18},{id:'tank',gain:0.065,rate:1.22,duration:.22}],
 shell:[{id:'cannon',gain:0.39,rate:.83,duration:1.28,fade:.24,cutoff:3200},{id:'tank',gain:0.12,rate:.83,duration:.42,fade:.11,cutoff:2200},{id:'boom',gain:0.12,rate:1.12,delay:.027,duration:.8,fade:.23,cutoff:1800},{id:'clank',gain:0.055,rate:.93,delay:.15,duration:.18,fade:.07}],
 artillery:[{id:'cannon',gain:0.45,rate:.92,duration:1.3},{id:'boom',gain:0.075,rate:1.3,delay:.07,duration:.65},{id:'clank',gain:0.055,rate:.78,delay:.22,duration:.22,fade:.08}],
 aa:[{id:'heavy',gain:0.16,rate:1.34,duration:.52,fade:.12},{id:'rifle',gain:0.065,rate:1.18,duration:.15}],
 missile:[{id:'rocket',gain:.7,rate:1.05,duration:.65},{id:'air',gain:.35,rate:1.0,duration:.55}],
 impact:[{id:'impact',gain:0.15,rate:1.45,duration:.24}],
 explosion:[{id:'boom',gain:.93,rate:1,duration:1.8},{id:'impact',gain:.40,rate:.95,delay:.018,duration:.65}],
 // Short anime-style plasma discharge, with a real air-cutting transient under it.
 slash:[{id:'energySwing',gain:.46,rate:1,duration:.22,fade:.025},{id:'sweep',gain:.14,rate:1.22,duration:.17,fade:.05,cutoff:4800}],
 saber:[{id:'energyContact',gain:.48,rate:1,duration:.21,fade:.04}],
 mechStep:[{id:'stepBody',gain:.24,rate:1,fade:.065,cutoff:6500}],
 mechStepHard:[{id:'stepHardBody',gain:.26,rate:1,fade:.065,cutoff:7500}],
 // The live transition is driven by form progress. The composite is for Lab audition.
 transformRelease:[{id:'latchRelease',gain:.24,rate:1,fade:.018}],
 transformDrive:[{id:'gearDrive',gain:.27,rate:1,fade:.038}],
 transformShift:[{id:'hingeShift',gain:.25,rate:1,fade:.035}],
 transformLock:[{id:'latchSeat',gain:.29,rate:1,fade:.035}],
 transform:[],
 transformOriginal:[],
 transformOriginalRelease:[{id:'clank',gain:.20,rate:.85,duration:.16},{id:'impact',gain:.12,rate:1.20,duration:.20}],
 transformOriginalDrive:[{id:'servo',gain:.31,rate:.77,duration:.42,fade:.10},{id:'slide',gain:.39,rate:.68,duration:.38,fade:.08}],
 transformOriginalShift:[{id:'slide',gain:.44,rate:.83,duration:.35,fade:.08},{id:'air',gain:.12,rate:.87,duration:.27}],
 transformOriginalLock:[{id:'clank',gain:.43,rate:.72,duration:.26,fade:.06},{id:'impact',gain:.17,rate:.92,duration:.32,fade:.10}],
 // v0.2.0 sample family: polish the mix, preserve the recognizable mechanics.
 transformEnhanced:[],
 transformEnhancedRelease:[{id:'clank',gain:.21,rate:.85,duration:.16,cutoff:7200,eq:[{type:'peaking',hz:1350,db:1.5,q:.9}]},{id:'impact',gain:.095,rate:1.20,duration:.18,fade:.06,cutoff:2900}],
 transformEnhancedDrive:[{id:'servo',gain:.34,rate:.77,duration:.42,fade:.10,cutoff:6200,eq:[{type:'peaking',hz:650,db:1.8,q:1},{type:'highshelf',hz:3400,db:-2}]},{id:'slide',gain:.29,rate:.68,duration:.34,fade:.09,cutoff:5100,eq:[{type:'peaking',hz:1800,db:-2.5,q:1.15}]}],
 transformEnhancedShift:[{id:'slide',gain:.35,rate:.83,duration:.32,fade:.085,cutoff:6400,eq:[{type:'peaking',hz:1900,db:-1.8,q:1.1}]},{id:'air',gain:.065,rate:.87,duration:.23,fade:.06,cutoff:3300}],
 transformEnhancedLock:[{id:'clank',gain:.39,rate:.72,duration:.26,fade:.06,cutoff:7800,eq:[{type:'peaking',hz:1150,db:1.8,q:1}]},{id:'impact',gain:.18,rate:.92,duration:.32,fade:.10,cutoff:1900,eq:[{type:'peaking',hz:240,db:2.5,q:1.0}]}],
 transformA:[{id:'transformA',gain:.32,rate:1,fade:.04,cutoff:6500}],
 transformB:[{id:'transformB',gain:.32,rate:1,fade:.04,cutoff:6500}],
 transformC:[{id:'transformC',gain:.32,rate:1,fade:.04,cutoff:6500}],
 transformD:[{id:'transformD',gain:.37,rate:1,fade:.04,cutoff:4800}],
 transformE:[{id:'transformE',gain:.37,rate:1,fade:.04,cutoff:4800}],
 transformF:[{id:'transformF',gain:.35,rate:1,fade:.04,cutoff:5700}],
 transformG:[{id:'transformG',gain:.35,rate:1,fade:.04,cutoff:5700}],
 transformH:[{id:'transformH',gain:.35,rate:1,fade:.045,cutoff:5200}],
 transformI:[{id:'transformI',gain:.35,rate:1,fade:.045,cutoff:5200}],
 transformJ:[{id:'transformJ',gain:.35,rate:1,fade:.065,cutoff:5200}],
 transformK:[{id:'transformK',gain:.35,rate:1,fade:.055,cutoff:5200}],
 land:[{id:'clank',gain:.45,rate:.82,duration:.27},{id:'impact',gain:.28,rate:.9,duration:.28}],
 deploy:[{id:'clank',gain:.38,rate:1.05,duration:.25},{id:'air',gain:.25,rate:1.1,duration:.24}],
 pulseLaser:[{id:'pulse',gain:.60,rate:1,duration:.44,fade:.10}],
 missileScan:[{id:'hudBeep',gain:.15,rate:.85,duration:.055}],missileLock:[{id:'hudBeep',gain:.21,rate:1.15,duration:.075}],missileFull:[{id:'hudBeep',gain:.21,rate:1.15,duration:.060},{id:'hudBeep',gain:.23,rate:1.48,delay:.095,duration:.085}],
 repair:[{id:'click',gain:.09,rate:1.3}],capture:[{id:'click',gain:.22,rate:1},{id:'click',gain:.16,rate:1.5,delay:.15}]
};
soundDesign.transform=transformStages.flatMap(stage=>soundDesign[stage.kind].map(layer=>({...layer,delay:stage.at*.65+(layer.delay??0)})));
// Restore the exact v0.2.0 recorded-sample recipes and progress thresholds.
export const originalTransformStages=[{at:0,kind:'transformOriginalRelease'},{at:.18,kind:'transformOriginalDrive'},{at:.46,kind:'transformOriginalShift'},{at:.88,kind:'transformOriginalLock'}] as const;
soundDesign.transformOriginal=originalTransformStages.flatMap(stage=>soundDesign[stage.kind].map(layer=>({...layer,delay:stage.at*.65+(layer.delay??0)})));
export const enhancedTransformStages=[{at:0,kind:'transformEnhancedRelease'},{at:.18,kind:'transformEnhancedDrive'},{at:.46,kind:'transformEnhancedShift'},{at:.88,kind:'transformEnhancedLock'}] as const;
soundDesign.transformEnhanced=enhancedTransformStages.flatMap(stage=>soundDesign[stage.kind].map(layer=>({...layer,delay:stage.at*.65+(layer.delay??0)})));
export function originalTransformationCues(previous:number,next:number):Sound[]{
 if(previous===next)return [];
 const a=next>previous?previous:1-previous,b=next>previous?next:1-next;
 return originalTransformStages.filter(s=>s.at===0?a<=.001&&b>a:a<s.at&&b>=s.at).map(s=>s.kind);
}
export function transformationCues(previous:number,next:number){
 if(previous===next)return [];
 const a=next>previous?previous:1-previous,b=next>previous?next:1-next;
 return (next>previous?transformStages:reverseTransformStages).filter(s=>s.at===0?a<=.001&&b>a:a<s.at&&b>=s.at).map(s=>s.kind);
}
// Continuous alternatives trigger exactly once at the start of a direction.
export function liveTransformationCues(previous:number,next:number,slot:TransformSlot):Sound[]{
 if(slot==='original')return originalTransformationCues(previous,next);
 if(slot==='enhanced'){if(previous===next)return [];const a=next>previous?previous:1-previous,b=next>previous?next:1-next;return enhancedTransformStages.filter(s=>s.at===0?a<=.001&&b>a:a<s.at&&b>=s.at).map(s=>s.kind);}
 if(slot==='legacy')return transformationCues(previous,next);
 if(previous===next)return [];
 return (next>previous?previous<=.001:previous>=.999)?[('transform'+slot) as ResonantTransformKind]:[];
}
export function spatialMix(distance:number){return {gain:1/(1+(distance/23)**1.6),cutoff:Math.min(18000,1300+15500/(1+distance/13))};}
function makeNoise(ctx:AudioContext,seconds:number,kind:'air'|'click'|'crack'){
 const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*seconds),ctx.sampleRate),a=b.getChannelData(0);let seed=0x8ade3f1,low=0,mid=0;
 for(let i=0;i<a.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const n=seed/2147483648-1,t=i/ctx.sampleRate,u=t/seconds;low+=(n-low)*.037;mid+=(n-mid)*.19;
  const envelope=Math.min(1,t/(kind==='air'?.045:.0015))*Math.exp(-t/(kind==='air'?.16:kind==='crack'?.022:.013))*Math.min(1,(1-u)*15);
  a[i]=envelope*(kind==='air'?(mid-low)*1.8+low*.8:kind==='crack'?n*.85+mid*.7:Math.sin(t*2*Math.PI*1200)*.22+(n-mid)*.45);
 }return b;
}
// Original short anime-mecha one-shots. Avoid pitched motor sweeps or long humming.
// The resonant bands are excited by noise, with an asymmetrical rapid discharge.
export function synthCue(kind:'hudBeep'|'energySwing'|'energyContact'|'stepBody',rate:number){
 if(kind==='stepBody')return synthMechStep(rate);
 const duration=kind==='hudBeep'?.11:kind==='energySwing'?.22:.21;
 const data=new Float32Array(Math.ceil(rate*duration));let seed=0x7413,lo=0,mid=0,hi=0,p=0,p2=0;
 for(let i=0;i<data.length;i++){
  const t=i/rate,u=t/duration;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const n=seed/2147483648-1;
  lo+=(n-lo)*(1-Math.exp(-2*Math.PI*110/rate));mid+=(n-mid)*(1-Math.exp(-2*Math.PI*670/rate));hi+=(n-hi)*(1-Math.exp(-2*Math.PI*3700/rate));
  if(kind==='hudBeep'){const env=Math.min(1,t/.004,(duration-t)/.012);data[i]=env*(.70*Math.sin(t*Math.PI*2*980)+.07*Math.sin(t*Math.PI*2*1960));continue;}
  const tail=Math.min(1,(duration-t)/.035);
  const swing=kind==='energySwing';
  // Rapid, sharp front edge; broad sizzling energy body with short descending formant.
  const hz=(swing?440:300)+(swing?570:680)*Math.exp(-t*(swing?12:23));
  p+=2*Math.PI*hz/rate;p2+=2*Math.PI*(hz*.61+94)/rate;
  const attack=Math.min(1,t/(swing?.014:.0025)),env=attack*Math.exp(-t*(swing?10:13))*tail;
  const fizz=(hi-mid)*1.7+(n-hi)*.30,body=(mid-lo)*2.1;
  const pulse=.72+.28*Math.sin(p+.9*Math.sin(p2)),texture=fizz*pulse+body*.55;
  const plasma=(.22*Math.sin(p+2.1*Math.sin(p2))+.13*Math.sin(p2))*Math.exp(-t*19);
  const snap=swing?0:(n-hi)*.55*Math.exp(-t*95)+.16*Math.sin(p2*.34)*Math.exp(-t*25);
  data[i]=Math.tanh((texture+plasma+snap)*1.65)*env;
 }
 return data;
}
// Stationary non-tonal turbine/airflow bed, not a repeated flyby. Circular warmup
// makes the low-pass states continuous across the loop seam at all sample rates.
export function jetBed(rate:number){
 const length=Math.round(rate*5),raw=new Float32Array(length),out=new Float32Array(length);let seed=0x4ac31,lo=0,mid=0,hi=0;
 const a=1-Math.exp(-2*Math.PI*95/rate),b=1-Math.exp(-2*Math.PI*620/rate),c=1-Math.exp(-2*Math.PI*2400/rate);
 for(let i=0;i<length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;raw[i]=seed/2147483648-1;}
 for(let j=0;j<length+Math.min(length,Math.ceil(rate*.15));j++){const i=(j+length-Math.min(length,Math.ceil(rate*.15)))%length,n=raw[i];lo+=(n-lo)*a;mid+=(n-mid)*b;hi+=(n-hi)*c;if(j>=Math.min(length,Math.ceil(rate*.15))){const t=i/rate,rumble=.036*Math.sin(2*Math.PI*86*t)+.022*Math.sin(2*Math.PI*132*t);out[i]=Math.tanh(lo*2.6+(mid-lo)*1.5+(hi-mid)*.55+rumble);}}
 return out;
}
export function flightMix(speed:number,active:boolean,blend=1){
 const s=Math.max(0,Math.min(1,speed/28)),b=Math.max(0,Math.min(1,blend));
 return {gain:active?(.055+.105*s)*b:0,cutoff:850+1550*s,rate:.92+.16*s};
}
export function footstepCue(surface:string,stride:number){
 if(surface==='water'||stride<.025)return null;
 return {kind:surface==='road'?'mechStepHard' as const:'mechStep' as const,strength:.55+.45*Math.max(0,Math.min(1,stride))};
}
export const isCockpitCue=(kind:Sound)=>kind==='missileScan'||kind==='missileLock'||kind==='missileFull';
const gunSounds=new Set<Sound>(['salvoGatling','gatling','bullet','pierce','heavyAutocannon','armorPiercingAutocannon','shell','artillery','aa','impact']);
export function gunMix(kind:Sound,voices:number){return gunSounds.has(kind)?1/(1+Math.max(0,voices-5)*.065):1;}
export class BattleAudio {
 private ctx:AudioContext|null=null;private master:GainNode|null=null;private engineGain:GainNode|null=null;private engineCore:GainNode|null=null;private engineFilter:BiquadFilterNode|null=null;private engineSource:AudioBufferSourceNode|null=null;
 readonly bladeCandidates=new BladeCandidates<BladeCandidate>();
 private readonly builtInBlades=new BladeCandidates<BladeCandidate>();
 transformSlot:TransformSlot='enhanced';
 constructor(){this.bladeCandidates.selected='B';}
 private activeBlade(kind:Sound){this.builtInBlades.selected=this.bladeCandidates.selected;return this.bladeCandidates.resolve(kind)??this.builtInBlades.resolve(kind);}
 bladeLabel(slot:BladeSlot,event:BladeEvent){return this.bladeCandidates.get(slot,event)?.name??beamProfiles[slot].label+' · built-in';}
 private samples=new Map<Sample,AudioBuffer>();private active=0;private last=new Map<string,number>();private bank:Promise<void>|null=null;private bankReady=false;private previewUntil=0;private auditionUntil=0;
 private x=0;private z=0;private enabled=true;private volume=.85;private error='';private primed=false;
 get status(){if(!this.enabled)return 'Muted';if(this.error)return this.error;if(!this.ctx)return 'Tap to enable audio';if(!this.running)return 'Audio '+this.ctx.state+' · tap Test sound';return this.bankReady?'Audio running · sample bank ready':'Audio running · loading samples';}
 get running(){return this.enabled&&this.ctx?.state==='running';}
 private load(ctx:AudioContext){
  if(this.bank)return this.bank;
  this.samples.set('air',makeNoise(ctx,.65,'air'));this.samples.set('crack',makeNoise(ctx,.14,'crack'));this.samples.set('click',makeNoise(ctx,.08,'click'));const pulse=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.46),ctx.sampleRate),wave=pulse.getChannelData(0);let phase=0;for(let i=0;i<wave.length;i++){const t=i/ctx.sampleRate;phase+=2*Math.PI*(1550*Math.exp(-t*6)+180)/ctx.sampleRate;wave[i]=Math.min(1,t/.012)*Math.exp(-t*11)*(.62*Math.sin(phase)+.22*Math.sin(phase*1.51));}this.samples.set('pulse',pulse);for(const kind of ['hudBeep','energySwing','energyContact','stepBody'] as const){const data=synthCue(kind,ctx.sampleRate),b=ctx.createBuffer(1,data.length,ctx.sampleRate);b.getChannelData(0).set(data);this.samples.set(kind,b);}
  for(const kind of mechanicalKinds){const data=synthTransform(kind,ctx.sampleRate),buffer=ctx.createBuffer(1,data.length,ctx.sampleRate);buffer.getChannelData(0).set(data);this.samples.set(kind,buffer);}
  for(const kind of resonantTransformKinds){const data=synthResonantTransform(kind,ctx.sampleRate),buffer=ctx.createBuffer(1,data.length,ctx.sampleRate);buffer.getChannelData(0).set(data);this.samples.set(kind,buffer);}
  const hardStep=synthMechStep(ctx.sampleRate,true),hardBuffer=ctx.createBuffer(1,hardStep.length,ctx.sampleRate);hardBuffer.getChannelData(0).set(hardStep);this.samples.set('stepHardBody',hardBuffer);
  for(const slot of ['A','B','C'] as const)for(const event of ['slash','saber'] as const){const data=synthBeam(slot,event,ctx.sampleRate),buffer=ctx.createBuffer(1,data.length,ctx.sampleRate);buffer.getChannelData(0).set(data);this.builtInBlades.set(slot,event,{name:beamProfiles[slot].label,buffer});}
  const jet=jetBed(ctx.sampleRate),jetBuffer=ctx.createBuffer(1,jet.length,ctx.sampleRate);jetBuffer.getChannelData(0).set(jet);this.startJet(ctx,jetBuffer);
  this.bank=(async()=>{try{
   const sources=await Promise.all(['battle-bank.json','weight-bank.json?v=0129'].map(async path=>{const response=await fetch(import.meta.env.BASE_URL+'audio/'+path);if(!response.ok)throw Error('bank HTTP '+response.status);return await response.json() as Record<string,string>;}));
   const data=Object.assign({},...sources) as Record<string,string>;
   await Promise.all(Object.entries(data).map(async([id,b64])=>{const raw=atob(b64),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
    const decoded=await ctx.decodeAudioData(bytes.buffer);if(id==='jetLoop')return;const sample=decoded.getChannelData(0);let first=0,peak=0;for(let i=0;i<sample.length;i++)peak=Math.max(peak,Math.abs(sample[i]));
    if(peak>.001){while(first<sample.length-1&&Math.abs(sample[first])<peak*.035)first++;first=Math.max(0,first-Math.floor(ctx.sampleRate*.002));}
    const length=decoded.length-first,trim=ctx.createBuffer(1,length,decoded.sampleRate),dst=trim.getChannelData(0);let max=0;
    for(let i=0;i<length;i++){let val=0;for(let c=0;c<decoded.numberOfChannels;c++)val+=decoded.getChannelData(c)[i+first];dst[i]=val/decoded.numberOfChannels;max=Math.max(max,Math.abs(dst[i]));}
    const gain=Math.min(4,.88/Math.max(max,.001));for(let i=0;i<length;i++)dst[i]*=gain*Math.min(1,i/Math.max(1,ctx.sampleRate*.001),(length-1-i)/Math.max(1,ctx.sampleRate*.012));
    if(this.ctx===ctx)this.samples.set(id as Sample,trim);
   }));if(this.ctx===ctx)this.bankReady=true;
  }catch{if(this.ctx===ctx){this.error='Some audio samples failed to load · reload';this.bank=null;}}})();
  return this.bank;
 }
 private initEngine(ctx:AudioContext,master:GainNode){
  const total=this.engineGain=ctx.createGain();total.gain.value=0;total.connect(master);
  const body=this.engineFilter=ctx.createBiquadFilter();body.type='lowpass';body.frequency.value=850;body.Q.value=.55;body.connect(total);
  const core=this.engineCore=ctx.createGain();core.gain.value=1;core.connect(body);
 }
 private startJet(ctx:AudioContext,buffer:AudioBuffer){
  if(this.ctx!==ctx||!this.engineCore||this.engineSource)return;
  const source=this.engineSource=ctx.createBufferSource();source.buffer=buffer;source.loop=true;source.playbackRate.value=.94;
  source.connect(this.engineCore);source.start();
 }
 // Build the bank and graph before the first gameplay action. Do not resume
 // a suspended context here: trusted input still owns audio activation.
 prepare(){if(typeof window==='undefined'||!this.enabled)return;
  try{if(!this.ctx||this.ctx.state==='closed'){
    const ctx=this.ctx=audioContext(),master=this.master=ctx.createGain();master.gain.value=this.volume;
    const comp=ctx.createDynamicsCompressor();comp.threshold.value=-12;comp.knee.value=14;comp.ratio.value=5;comp.attack.value=.003;comp.release.value=.18;master.connect(comp);comp.connect(ctx.destination);
    this.samples.clear();this.last.clear();this.active=0;this.bank=null;this.bankReady=false;this.engineSource=null;this.initEngine(ctx,master);this.primed=false;void this.load(ctx);
   }
  }catch{this.error='Audio initialization failed · retry';}
 }
 unlock():Promise<boolean>{
  if(typeof window==='undefined'||!this.enabled)return Promise.resolve(false);
  if(this.running){if(this.ctx&&!this.bankReady&&!this.bank)void this.load(this.ctx);return Promise.resolve(true);}
  try{
   try{const session=(navigator as Navigator&{audioSession?:{type:string}}).audioSession;if(session)session.type='playback';}catch{}
   this.prepare();
   if(!this.ctx)return Promise.resolve(false);
   const ctx=this.ctx;this.error='';
   if(!this.primed){const prime=ctx.createBufferSource();prime.buffer=ctx.createBuffer(1,1,ctx.sampleRate);prime.connect(ctx.destination);prime.onended=()=>prime.disconnect();prime.start(0);this.primed=true;}
   return ctx.resume().then(()=>ctx.state==='running').catch(()=>{this.error='Audio blocked · tap Test sound';return false;});
  }catch{this.error='Audio initialization failed · retry';return Promise.resolve(false);}
 }
 async test(){if(!this.enabled)this.enabled=true;const ok=await this.unlock();if(!ok||!this.ctx||!this.master)return false;const ctx=this.ctx,t=ctx.currentTime;
  for(let i=0;i<2;i++){const osc=ctx.createOscillator(),gain=ctx.createGain(),at=t+i*.18;osc.type='sine';osc.frequency.setValueAtTime(i?880:660,at);gain.gain.setValueAtTime(.001,at);gain.gain.exponentialRampToValueAtTime(.35,at+.018);gain.gain.exponentialRampToValueAtTime(.001,at+.15);osc.connect(gain);gain.connect(this.master);osc.onended=()=>{osc.disconnect();gain.disconnect();};osc.start(at);osc.stop(at+.16);}return true;
 }
 async importBlade(slot:BladeSlot,event:BladeEvent,file:File){
  if(file.size>8*1024*1024)throw Error('Choose an audio file under 8 MB');
  if(!await this.unlock()||!this.ctx)throw Error('Enable audio first');
  const ctx=this.ctx,decoded=await ctx.decodeAudioData(await file.arrayBuffer());
  if(decoded.duration>15)throw Error('Choose an isolated sound shorter than 15 seconds');
  const mono=new Float32Array(decoded.length);
  for(let c=0;c<decoded.numberOfChannels;c++){const data=decoded.getChannelData(c);for(let i=0;i<mono.length;i++)mono[i]+=data[i]/decoded.numberOfChannels;}
  const data=prepareBladeSample(mono,decoded.sampleRate),buffer=ctx.createBuffer(1,data.length,decoded.sampleRate);buffer.getChannelData(0).set(data);
  this.bladeCandidates.set(slot,event,{name:file.name,buffer});
 }
 async preview(kind:Sound|'flight'){
  if(!await this.unlock()||!this.ctx)return false;const ctx=this.ctx;await this.load(ctx);
  if(kind==='flight'){if(!this.engineSource)return false;this.previewUntil=ctx.currentTime+3.2;this.flight(22,true);return true;}
  this.previewUntil=0;this.auditionUntil=ctx.currentTime+(kind==='transform'&&(this.transformSlot==='J'||this.transformSlot==='K')?2.3:1.7);const actual=kind==='transform'?(this.transformSlot==='original'?'transformOriginal':this.transformSlot==='enhanced'?'transformEnhanced':this.transformSlot==='legacy'?'transform':('transform'+this.transformSlot) as ResonantTransformKind):kind;this.emit(actual,0,0,1,true);return !!this.activeBlade(actual)||this.bankReady||resonantTransformKinds.includes(actual as ResonantTransformKind);
 }
 setEnabled(enabled:boolean){this.enabled=enabled;if(enabled)void this.unlock();this.master?.gain.setTargetAtTime(enabled?this.volume:0,this.ctx!.currentTime,.035);}
 setVolume(volume:number){this.volume=Math.max(0,Math.min(1,volume));this.master?.gain.setTargetAtTime(this.enabled?this.volume:0,this.ctx!.currentTime,.035);}
 listener(x:number,z:number){this.x=x;this.z=z;}
 get settings(){return {enabled:this.enabled,volume:this.volume};}
 enterScene(){this.prepare();if(this.ctx&&this.master)this.master.gain.setTargetAtTime(this.enabled?this.volume:0,this.ctx.currentTime,.035);}
 leaveScene(){this.stopPreview();if(this.ctx&&this.master)this.master.gain.setTargetAtTime(0,this.ctx.currentTime,.02);}
 stopPreview(){this.previewUntil=0;this.auditionUntil=0;this.flight(0,false);}
 flight(speed:number,active:boolean,blend=1){
  if(!this.ctx||!this.engineGain||!this.engineCore||!this.engineFilter)return;const t=this.ctx.currentTime;if(t<this.previewUntil){speed=22;active=true;blend=1;}if(t<this.auditionUntil&&t>=this.previewUntil)active=false;
  const mix=flightMix(speed,active,blend);
  this.engineGain.gain.setTargetAtTime(mix.gain,t,.28);this.engineSource?.playbackRate.setTargetAtTime(mix.rate,t,.5);this.engineFilter.frequency.setTargetAtTime(mix.cutoff,t,.35);
 }
 private emit(kind:Sound,d:number,dx:number,strength:number,preview=false,playback=1){
  const ctx=this.ctx,master=this.master;if(!ctx||!master||!this.running)return;
  const priority=kind==='explosion'||kind.startsWith('transform')||kind==='land'||kind==='shell'||kind==='artillery'||(kind==='heavyAutocannon'||kind==='armorPiercingAutocannon');
  const cockpit=isCockpitCue(kind),cap=cockpit?40:preview||kind==='explosion'?36:kind==='slash'||kind==='saber'?32:kind.startsWith('transform')||kind==='land'?33:priority?30:24;if(this.active>=cap)return;
  const mix=spatialMix(cockpit?0:d),pitch=.95+Math.random()*.10,bus=preview?1:gunMix(kind,this.active);
  const candidate=this.activeBlade(kind);
  const layers:readonly Layer[]=candidate?[{id:'energySwing',gain:bladePlaybackGain(kind==='saber'?'saber':'slash'),rate:1,fade:.035}]:soundDesign[kind];
  for(const layer of layers){
   if(this.active>=cap)break;if(!preview&&layer.id==='clank'&&['heavyAutocannon','armorPiercingAutocannon','shell','artillery'].includes(kind)&&this.active>=18)continue;const buffer=candidate?.buffer??this.samples.get(layer.id);if(!buffer)continue;
   const source=ctx.createBufferSource(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();source.buffer=buffer;const rate=layer.rate*(candidate||kind.startsWith('transform')||preview||cockpit?1:pitch)*(kind.startsWith('transform')?Math.max(.75,Math.min(1.7,playback)):1);source.playbackRate.value=rate;
   const start=ctx.currentTime+(layer.delay??0),duration=Math.min(buffer.duration,layer.duration??buffer.duration)/rate;
   const amplitude=layer.gain*strength*mix.gain*bus;gain.gain.setValueAtTime(amplitude,start);gain.gain.setValueAtTime(amplitude,start+Math.max(0,duration-(layer.fade??.025)));gain.gain.linearRampToValueAtTime(0,start+duration);
   filter.type='lowpass';filter.frequency.value=Math.min(mix.cutoff,layer.cutoff??18000);source.connect(filter);
   const equalizers=(layer.eq??[]).map(spec=>{const node=ctx.createBiquadFilter();node.type=spec.type;node.frequency.value=Math.min(ctx.sampleRate*.45,spec.hz);node.gain.value=spec.db;if(spec.q!==undefined)node.Q.value=spec.q;return node;});
   let output:AudioNode=filter;for(const eq of equalizers){output.connect(eq);output=eq;}output.connect(gain);
   const pan=typeof ctx.createStereoPanner==='function'?ctx.createStereoPanner():null;if(pan){pan.pan.value=Math.max(-.8,Math.min(.8,dx/25));gain.connect(pan);pan.connect(master);}else gain.connect(master);
   this.active++;source.onended=()=>{this.active=Math.max(0,this.active-1);source.disconnect();filter.disconnect();for(const eq of equalizers)eq.disconnect();gain.disconnect();pan?.disconnect();};source.start(start,0,Math.min(buffer.duration,layer.duration??buffer.duration));
  }
 }
 playTransformation(previous:number,next:number,p:Point,strength=1,playback=1,originalStrength=strength){const original=this.transformSlot==='original'||this.transformSlot==='enhanced';for(const cue of liveTransformationCues(previous,next,this.transformSlot))this.play(cue,p,original?originalStrength:strength,original?1:playback);}
 play(kind:Sound,p:Point,strength=1,playback=1){
  if(!this.running||!this.ctx)return;const dx=p.x-this.x,d=Math.hypot(dx,p.z-this.z);if(d>100)return;
  if(isCockpitCue(kind)){this.emit(kind,0,0,strength);return;}
  const now=this.ctx.currentTime,key=kind+':'+Math.round(p.x/5)+':'+Math.round(p.z/5),gap=kind==='salvoGatling'?.047:kind==='gatling'?.045:kind==='bullet'?.065:kind.startsWith('mechStep')?.12:kind==='impact'?.14:kind==='explosion'?.16:.08;
  if(now-(this.last.get(key)??-10)<gap)return;
  if(this.last.size>256)for(const [k,t] of this.last)if(now-t>2)this.last.delete(k);
  if(this.last.size>512)this.last.clear();this.last.set(key,now);this.emit(kind,d,dx,strength,false,playback);
 }
}
export const battleAudio=new BattleAudio();
