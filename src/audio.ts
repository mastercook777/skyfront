// Sample-based combat audio. Local licensed sample bank, recorded jet loop.
// No network request to third-party sites at runtime. See docs/audio-credits.md.
export type Sound='bullet'|'pierce'|'shell'|'artillery'|'aa'|'repair'|'impact'|'explosion'|'slash'|'saber'|'missile'|'transform'|'deploy'|'capture'|'land'|'heavyAutocannon'|'armorPiercingAutocannon'|'transformRelease'|'transformDrive'|'transformShift'|'transformLock'|'pulseLaser'|'missileScan'|'missileLock'|'missileFull';
type Point={x:number;z:number};
type Sample='rifle'|'tank'|'cannon'|'servo'|'clank'|'sweep'|'rocket'|'boom'|'impact'|'click'|'air'|'crack'|'heavy'|'slide'|'jetLoop'|'pulse'|'hudBeep'|'energySwing'|'energyContact';
type Layer={id:Sample;gain:number;rate:number;delay?:number;duration?:number;fade?:number;cutoff?:number};
export const soundDesign:Record<Sound,readonly Layer[]>={
 // GunShotGverb is a complete recorded report, with body and natural reflection.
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
 slash:[{id:'energySwing',gain:.55,rate:1,duration:.34,fade:.06}],
 saber:[{id:'energyContact',gain:.58,rate:1,duration:.27,fade:.055}],
 // The live transition is driven by form progress. The composite is for Lab audition.
 transformRelease:[{id:'clank',gain:.20,rate:.85,duration:.16},{id:'impact',gain:.12,rate:1.20,duration:.20}],
 transformDrive:[{id:'servo',gain:.31,rate:.77,duration:.42,fade:.10},{id:'slide',gain:.39,rate:.68,duration:.38,fade:.08}],
 transformShift:[{id:'slide',gain:.44,rate:.83,duration:.35,fade:.08},{id:'air',gain:.12,rate:.87,duration:.27}],
 transformLock:[{id:'clank',gain:.43,rate:.72,duration:.26,fade:.06},{id:'impact',gain:.17,rate:.92,duration:.32,fade:.10}],
 transform:[],
 land:[{id:'clank',gain:.45,rate:.82,duration:.27},{id:'impact',gain:.28,rate:.9,duration:.28}],
 deploy:[{id:'clank',gain:.38,rate:1.05,duration:.25},{id:'air',gain:.25,rate:1.1,duration:.24}],
 pulseLaser:[{id:'pulse',gain:.60,rate:1,duration:.44,fade:.10}],
 missileScan:[{id:'hudBeep',gain:.15,rate:.85,duration:.055}],missileLock:[{id:'hudBeep',gain:.21,rate:1.15,duration:.075}],missileFull:[{id:'hudBeep',gain:.21,rate:1.15,duration:.060},{id:'hudBeep',gain:.23,rate:1.48,delay:.095,duration:.085}],
 repair:[{id:'click',gain:.09,rate:1.3}],capture:[{id:'click',gain:.22,rate:1},{id:'click',gain:.16,rate:1.5,delay:.15}]
};
export const transformStages=[{at:0,kind:'transformRelease'},{at:.18,kind:'transformDrive'},{at:.46,kind:'transformShift'},{at:.88,kind:'transformLock'}] as const;
soundDesign.transform=transformStages.flatMap(stage=>soundDesign[stage.kind].map(layer=>({...layer,delay:stage.at*.65+(layer.delay??0)})));
export function transformationCues(previous:number,next:number){
 if(previous===next)return [];
 const a=next>previous?previous:1-previous,b=next>previous?next:1-next;
 return transformStages.filter(s=>s.at===0?a<=.001&&b>a:a<s.at&&b>=s.at).map(s=>s.kind);
}
export function spatialMix(distance:number){return {gain:1/(1+(distance/23)**1.6),cutoff:Math.min(18000,1300+15500/(1+distance/13))};}
function makeNoise(ctx:AudioContext,seconds:number,kind:'air'|'click'|'crack'){
 const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*seconds),ctx.sampleRate),a=b.getChannelData(0);let seed=0x8ade3f1,low=0,mid=0;
 for(let i=0;i<a.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const n=seed/2147483648-1,t=i/ctx.sampleRate,u=t/seconds;low+=(n-low)*.037;mid+=(n-mid)*.19;
  const envelope=Math.min(1,t/(kind==='air'?.045:.0015))*Math.exp(-t/(kind==='air'?.16:kind==='crack'?.022:.013))*Math.min(1,(1-u)*15);
  a[i]=envelope*(kind==='air'?(mid-low)*1.8+low*.8:kind==='crack'?n*.85+mid*.7:Math.sin(t*2*Math.PI*1200)*.22+(n-mid)*.45);
 }return b;
}
// Original cockpit and energy-blade cues, generated once at audio unlock.
// Constant pitch cockpit tone, short attack/release; no weapon chirp or metal sample.
export function synthCue(kind:'hudBeep'|'energySwing'|'energyContact',rate:number){
 const duration=kind==='hudBeep'?.11:kind==='energySwing'?.34:.27;
 const data=new Float32Array(Math.ceil(rate*duration));let phase=0,phase2=0,seed=0x7413,low=0,mid=0;
 for(let i=0;i<data.length;i++){
  const t=i/rate,u=t/duration;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=seed/2147483648-1;low+=(noise-low)*.14;
  if(kind==='hudBeep'){const env=Math.min(1,t/.004,(duration-t)/.012);data[i]=env*(.70*Math.sin(t*Math.PI*2*980)+.07*Math.sin(t*Math.PI*2*1960));continue;}
  // Motor-like harmonic buzz plus irregular electrical texture, not a rising sine chirp.
  // Doppler-style pass: approach, fast crossing, lower receding pitch.
  const swing=kind==='energySwing',shift=swing?1-.32*Math.tanh((u-.44)*7):1+.16*Math.exp(-t*24);
  phase+=2*Math.PI*116*shift/rate;phase2+=2*Math.PI*173*shift/rate;mid+=(noise-mid)*.065;
  const buzz=.30*Math.sin(phase)+.23*Math.sin(2*phase)+.13*Math.sin(3*phase)+.095*Math.sin(5*phase)+.055*Math.sin(7*phase);
  const motor=buzz+.16*Math.sin(phase2+.32*Math.sin(phase))+.085*Math.sin(phase2*3);
  const grain=(low-mid)*2.4,flutter=.84+.16*Math.sin(2*Math.PI*37*t+.4*Math.sin(phase));
  const env=swing?Math.min(1,t/.018)*Math.pow(Math.sin(Math.PI*u),.78)*Math.min(1,(1-u)*9):Math.min(1,t/.0025)*Math.exp(-t*10)*Math.min(1,(1-u)*9);
  const arc=swing?grain*.14:grain*.68+(noise-low)*.28*Math.exp(-t*38);
  const strike=swing?0:.18*Math.sin(phase*9+.7*Math.sin(phase2))*Math.exp(-t*24);
  data[i]=Math.tanh((motor*flutter+arc+strike)*1.45)*env;
 }
 return data;
}
export const isCockpitCue=(kind:Sound)=>kind==='missileScan'||kind==='missileLock'||kind==='missileFull';
const gunSounds=new Set<Sound>(['bullet','pierce','heavyAutocannon','armorPiercingAutocannon','shell','artillery','aa','impact']);
export function gunMix(kind:Sound,voices:number){return gunSounds.has(kind)?1/(1+Math.max(0,voices-5)*.065):1;}
export class BattleAudio {
 private ctx:AudioContext|null=null;private master:GainNode|null=null;private engineGain:GainNode|null=null;private engineCore:GainNode|null=null;private engineFilter:BiquadFilterNode|null=null;private engineSource:AudioBufferSourceNode|null=null;
 private samples=new Map<Sample,AudioBuffer>();private active=0;private last=new Map<string,number>();private bank:Promise<void>|null=null;private bankReady=false;private previewUntil=0;private auditionUntil=0;
 private x=0;private z=0;private enabled=true;private volume=.85;private error='';private primed=false;
 get status(){if(!this.enabled)return 'Muted';if(this.error)return this.error;if(!this.ctx)return 'Tap to enable audio';if(!this.running)return 'Audio '+this.ctx.state+' · tap Test sound';return this.bankReady?'Audio running · sample bank ready':'Audio running · loading samples';}
 get running(){return this.enabled&&this.ctx?.state==='running';}
 private load(ctx:AudioContext){
  if(this.bank)return this.bank;
  this.samples.set('air',makeNoise(ctx,.65,'air'));this.samples.set('crack',makeNoise(ctx,.14,'crack'));this.samples.set('click',makeNoise(ctx,.08,'click'));const pulse=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.46),ctx.sampleRate),wave=pulse.getChannelData(0);let phase=0;for(let i=0;i<wave.length;i++){const t=i/ctx.sampleRate;phase+=2*Math.PI*(1550*Math.exp(-t*6)+180)/ctx.sampleRate;wave[i]=Math.min(1,t/.012)*Math.exp(-t*11)*(.62*Math.sin(phase)+.22*Math.sin(phase*1.51));}this.samples.set('pulse',pulse);for(const kind of ['hudBeep','energySwing','energyContact'] as const){const data=synthCue(kind,ctx.sampleRate),b=ctx.createBuffer(1,data.length,ctx.sampleRate);b.getChannelData(0).set(data);this.samples.set(kind,b);}
  this.bank=(async()=>{try{
   const sources=await Promise.all(['battle-bank.json','weight-bank.json?v=0129','jet-bank.json?v=0130'].map(async path=>{const response=await fetch(import.meta.env.BASE_URL+'audio/'+path);if(!response.ok)throw Error('bank HTTP '+response.status);return await response.json() as Record<string,string>;}));
   const data=Object.assign({},...sources) as Record<string,string>;
   await Promise.all(Object.entries(data).map(async([id,b64])=>{const raw=atob(b64),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
    const decoded=await ctx.decodeAudioData(bytes.buffer);if(id==='jetLoop'){if(this.ctx===ctx){this.samples.set('jetLoop',decoded);this.startJet(ctx,decoded);}return;}const sample=decoded.getChannelData(0);let first=0,peak=0;for(let i=0;i<sample.length;i++)peak=Math.max(peak,Math.abs(sample[i]));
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
  const body=this.engineFilter=ctx.createBiquadFilter();body.type='lowpass';body.frequency.value=2800;body.Q.value=.55;body.connect(total);
  const core=this.engineCore=ctx.createGain();core.gain.value=1;core.connect(body);
 }
 private startJet(ctx:AudioContext,buffer:AudioBuffer){
  if(this.ctx!==ctx||!this.engineCore||this.engineSource)return;
  const source=this.engineSource=ctx.createBufferSource();source.buffer=buffer;source.loop=true;source.playbackRate.value=.94;
  source.connect(this.engineCore);source.start();
 }
 unlock():Promise<boolean>{
  if(typeof window==='undefined'||!this.enabled)return Promise.resolve(false);
  if(this.running){if(this.ctx&&!this.bankReady&&!this.bank)void this.load(this.ctx);return Promise.resolve(true);}
  try{
   try{const session=(navigator as Navigator&{audioSession?:{type:string}}).audioSession;if(session)session.type='playback';}catch{}
   if(!this.ctx||this.ctx.state==='closed'){
    const C=window.AudioContext??(window as unknown as {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;if(!C){this.error='Web Audio unavailable';return Promise.resolve(false);}
    const ctx=this.ctx=new C(),master=this.master=ctx.createGain();master.gain.value=this.volume;
    const comp=ctx.createDynamicsCompressor();comp.threshold.value=-12;comp.knee.value=14;comp.ratio.value=5;comp.attack.value=.003;comp.release.value=.18;master.connect(comp);comp.connect(ctx.destination);
    this.samples.clear();this.last.clear();this.active=0;this.bank=null;this.bankReady=false;this.engineSource=null;this.initEngine(ctx,master);this.primed=false;void this.load(ctx);
   }
   const ctx=this.ctx;this.error='';
   if(!this.primed){const prime=ctx.createBufferSource();prime.buffer=ctx.createBuffer(1,1,ctx.sampleRate);prime.connect(ctx.destination);prime.onended=()=>prime.disconnect();prime.start(0);this.primed=true;}
   return ctx.resume().then(()=>ctx.state==='running').catch(()=>{this.error='Audio blocked · tap Test sound';return false;});
  }catch{this.error='Audio initialization failed · retry';return Promise.resolve(false);}
 }
 async test(){if(!this.enabled)this.enabled=true;const ok=await this.unlock();if(!ok||!this.ctx||!this.master)return false;const ctx=this.ctx,t=ctx.currentTime;
  for(let i=0;i<2;i++){const osc=ctx.createOscillator(),gain=ctx.createGain(),at=t+i*.18;osc.type='sine';osc.frequency.setValueAtTime(i?880:660,at);gain.gain.setValueAtTime(.001,at);gain.gain.exponentialRampToValueAtTime(.35,at+.018);gain.gain.exponentialRampToValueAtTime(.001,at+.15);osc.connect(gain);gain.connect(this.master);osc.onended=()=>{osc.disconnect();gain.disconnect();};osc.start(at);osc.stop(at+.16);}return true;
 }
 async preview(kind:Sound|'flight'){
  if(!await this.unlock()||!this.ctx)return false;const ctx=this.ctx;await this.load(ctx);
  if(kind==='flight'){if(!this.engineSource)return false;this.previewUntil=ctx.currentTime+3.2;this.flight(22,true);return true;}
  this.previewUntil=0;this.auditionUntil=ctx.currentTime+1.7;this.emit(kind,0,0,1,true);return this.bankReady;
 }
 setEnabled(enabled:boolean){this.enabled=enabled;if(enabled)void this.unlock();this.master?.gain.setTargetAtTime(enabled?this.volume:0,this.ctx!.currentTime,.035);}
 setVolume(volume:number){this.volume=Math.max(0,Math.min(1,volume));this.master?.gain.setTargetAtTime(this.enabled?this.volume:0,this.ctx!.currentTime,.035);}
 listener(x:number,z:number){this.x=x;this.z=z;}
 stopPreview(){this.previewUntil=0;this.auditionUntil=0;this.flight(0,false);}
 flight(speed:number,active:boolean,blend=1){
  if(!this.ctx||!this.engineGain||!this.engineCore||!this.engineFilter)return;const t=this.ctx.currentTime;if(t<this.previewUntil){speed=22;active=true;blend=1;}if(t<this.auditionUntil&&t>=this.previewUntil)active=false;const s=Math.max(0,Math.min(1,speed/28));
  // Recorded jet loop; subtle pitch variation and larger changes in airflow/level.
  this.engineGain.gain.setTargetAtTime(active?(.10+s*.19)*Math.max(0,Math.min(1,blend)):0,t,.22);this.engineSource?.playbackRate.setTargetAtTime(.91+s*.10,t,.45);this.engineFilter.frequency.setTargetAtTime(2000+s*1500,t,.32);
 }
 private emit(kind:Sound,d:number,dx:number,strength:number,preview=false){
  const ctx=this.ctx,master=this.master;if(!ctx||!master||!this.running)return;
  const priority=kind==='explosion'||kind.startsWith('transform')||kind==='land'||kind==='shell'||kind==='artillery'||(kind==='heavyAutocannon'||kind==='armorPiercingAutocannon');
  const cockpit=isCockpitCue(kind),cap=cockpit?40:preview||kind==='explosion'?36:kind.startsWith('transform')||kind==='land'?33:priority?30:24;if(this.active>=cap)return;
  const mix=spatialMix(cockpit?0:d),pitch=.95+Math.random()*.10,bus=preview?1:gunMix(kind,this.active);
  for(const layer of soundDesign[kind]){
   if(this.active>=cap)break;if(!preview&&layer.id==='clank'&&['heavyAutocannon','armorPiercingAutocannon','shell','artillery'].includes(kind)&&this.active>=18)continue;const buffer=this.samples.get(layer.id);if(!buffer)continue;
   const source=ctx.createBufferSource(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();source.buffer=buffer;const rate=layer.rate*(kind.startsWith('transform')||preview||cockpit?1:pitch);source.playbackRate.value=rate;
   const start=ctx.currentTime+(layer.delay??0),duration=Math.min(buffer.duration,layer.duration??buffer.duration)/rate;
   const amplitude=layer.gain*strength*mix.gain*bus;gain.gain.setValueAtTime(amplitude,start);gain.gain.setValueAtTime(amplitude,start+Math.max(0,duration-(layer.fade??.025)));gain.gain.linearRampToValueAtTime(0,start+duration);
   filter.type='lowpass';filter.frequency.value=Math.min(mix.cutoff,layer.cutoff??18000);source.connect(filter);filter.connect(gain);
   const pan=typeof ctx.createStereoPanner==='function'?ctx.createStereoPanner():null;if(pan){pan.pan.value=Math.max(-.8,Math.min(.8,dx/25));gain.connect(pan);pan.connect(master);}else gain.connect(master);
   this.active++;source.onended=()=>{this.active=Math.max(0,this.active-1);source.disconnect();filter.disconnect();gain.disconnect();pan?.disconnect();};source.start(start,0,Math.min(buffer.duration,layer.duration??buffer.duration));
  }
 }
 play(kind:Sound,p:Point,strength=1){
  if(!this.running||!this.ctx)return;const dx=p.x-this.x,d=Math.hypot(dx,p.z-this.z);if(d>100)return;
  if(isCockpitCue(kind)){this.emit(kind,0,0,strength);return;}
  const now=this.ctx.currentTime,key=kind+':'+Math.round(p.x/5)+':'+Math.round(p.z/5),gap=kind==='bullet'?.065:kind.startsWith('mech')?.075:kind==='impact'?.14:kind==='explosion'?.16:.08;
  if(now-(this.last.get(key)??-10)<gap)return;
  if(this.last.size>256)for(const [k,t] of this.last)if(now-t>2)this.last.delete(k);
  if(this.last.size>512)this.last.clear();this.last.set(key,now);this.emit(kind,d,dx,strength);
 }
}
export const battleAudio=new BattleAudio();
