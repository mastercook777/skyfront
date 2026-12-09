// Procedural original battle audio. Lazy Web Audio unlock; safe in headless simulation.
export type Sound='bullet'|'pierce'|'shell'|'artillery'|'aa'|'repair'|'impact'|'explosion'|'slash'|'saber'|'missile'|'transform'|'deploy'|'capture';
type Point={x:number;z:number};
const profiles:Record<Sound,[number,number,number,number,number]> = {
 bullet:[.15,170,62,.82,.38],pierce:[.21,245,75,.68,.45],shell:[.48,105,34,.72,.62],
 artillery:[.78,76,25,.78,.72],aa:[.27,490,100,.55,.35],repair:[.22,780,1050,.04,.13],
 impact:[.12,230,60,.82,.16],explosion:[1.05,82,22,.78,.8],
 slash:[.27,730,140,.36,.32],saber:[.19,960,180,.55,.36],missile:[.48,410,90,.82,.45],
 transform:[.54,110,310,.38,.38],deploy:[.39,145,54,.46,.28],capture:[.48,440,880,.03,.28]
};
export class BattleAudio {
 private ctx:AudioContext|null=null;private master:GainNode|null=null;private engine:OscillatorNode|null=null;private engineGain:GainNode|null=null;private engineFilter:BiquadFilterNode|null=null;
 private samples=new Map<Sound,AudioBuffer>();private active=0;private last=new Map<string,number>();
 private x=0;private z=0;private enabled=true;private volume=.85;private error='';private primed=false;
 get status(){if(!this.enabled)return 'Muted';if(this.error)return this.error;if(!this.ctx)return 'Tap to enable audio';return String(this.ctx.state)==='running'?'Audio running':`Audio ${this.ctx.state} · tap Test sound`;}
 get running(){return this.enabled&&this.ctx?.state==='running';}
 unlock():Promise<boolean>{
  if(typeof window==='undefined'||!this.enabled)return Promise.resolve(false);
  if(this.running)return Promise.resolve(true);
  // A trusted touchend/pointerup/click is essential for WebKit. Do not
  // await anything before resume/start, which would lose user activation.
  try{
   try{const session=(navigator as Navigator&{audioSession?:{type:string}}).audioSession;if(session)session.type='playback';}catch{/* optional Safari API */}
   if(!this.ctx||this.ctx.state==='closed'){
    const C=window.AudioContext??(window as unknown as {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
    if(!C){this.error='Web Audio unavailable';return Promise.resolve(false);}
    const ctx=this.ctx=new C();const master=this.master=ctx.createGain();master.gain.value=this.volume;
    const comp=ctx.createDynamicsCompressor();comp.threshold.value=-15;comp.ratio.value=4;master.connect(comp);comp.connect(ctx.destination);
    const osc=this.engine=ctx.createOscillator(),filter=this.engineFilter=ctx.createBiquadFilter(),gain=this.engineGain=ctx.createGain();osc.type='sawtooth';osc.frequency.value=90;filter.type='lowpass';filter.frequency.value=650;gain.gain.value=0;osc.connect(filter);filter.connect(gain);gain.connect(master);osc.start();this.primed=false;this.samples.clear();this.last.clear();this.active=0;
   }
   const ctx=this.ctx;this.error='';
   // A silent one-sample source primes older iOS Web Audio implementations.
   if(!this.primed){const prime=ctx.createBufferSource();prime.buffer=ctx.createBuffer(1,1,ctx.sampleRate);prime.connect(ctx.destination);prime.onended=()=>prime.disconnect();prime.start(0);this.primed=true;}
   // Retry resume on every trusted gesture even when an earlier request is
   // pending: WebKit may leave an unauthorized resume promise unresolved.
   const p=ctx.resume().then(()=>{this.error='';return ctx.state==='running';}).catch(()=>{this.error='Audio blocked · tap Test sound';return false;});
   return p;
  }catch{this.error='Audio initialization failed · retry';return Promise.resolve(false);}
 }
 async test(){
  if(!this.enabled)this.enabled=true;
  const ok=await this.unlock();
  if(!ok||!this.ctx||!this.master)return false;
  const ctx=this.ctx,t=ctx.currentTime;
  // Midrange reference chirp, intentionally independent of distance and battle voice cap.
  for(let i=0;i<2;i++){const osc=ctx.createOscillator(),gain=ctx.createGain(),at=t+i*.18;osc.type='sine';osc.frequency.setValueAtTime(i?880:660,at);gain.gain.setValueAtTime(.001,at);gain.gain.exponentialRampToValueAtTime(.35,at+.018);gain.gain.exponentialRampToValueAtTime(.001,at+.15);osc.connect(gain);gain.connect(this.master);osc.onended=()=>{osc.disconnect();gain.disconnect();};osc.start(at);osc.stop(at+.16);}
  return true;
 }
 setEnabled(enabled:boolean){this.enabled=enabled;if(enabled)void this.unlock();this.master?.gain.setTargetAtTime(enabled?this.volume:0,this.ctx!.currentTime,.035);}
 setVolume(volume:number){this.volume=Math.max(0,Math.min(1,volume));this.master?.gain.setTargetAtTime(this.enabled?this.volume:0,this.ctx!.currentTime,.035);}
 listener(x:number,z:number){this.x=x;this.z=z;}
 flight(speed:number,active:boolean){if(!this.ctx||!this.engine||!this.engineGain||!this.engineFilter)return;const t=this.ctx.currentTime,s=Math.max(0,Math.min(1,speed/28));this.engine.frequency.setTargetAtTime(90+s*85,t,.10);this.engineFilter.frequency.setTargetAtTime(450+s*900,t,.10);this.engineGain.gain.setTargetAtTime(active?.055+s*.09:0,t,.10);}
 private sample(kind:Sound,ctx:AudioContext){
  const cached=this.samples.get(kind);if(cached)return cached;
  const [duration,start,end,noise,level]=profiles[kind],rate=ctx.sampleRate,b=ctx.createBuffer(1,Math.ceil(rate*duration),rate),data=b.getChannelData(0);let phase=0,low=0,seed=1779033703;
  for(let i=0;i<data.length;i++){const t=i/rate,u=t/duration;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const n=seed/2147483648-1;low+= (n-low)*(.07+.16*(1-u));phase+=2*Math.PI*(start*Math.pow(end/start,u))/rate;
   const metallic=Math.sin(phase)*.70+Math.sin(phase*2.17)*.18;const air=low*.32+n*.68;const attack=Math.min(1,t/.008);const envelope=attack*Math.pow(1-u,2.2)*(kind==='explosion'||kind==='artillery'?1:Math.exp(-u*2));data[i]=Math.max(-1,Math.min(1,2.15*level*envelope*(metallic*(1-noise)+air*noise)));
  }this.samples.set(kind,b);return b;
 }
 play(kind:Sound,p:Point,strength=1){
  const ctx=this.ctx,master=this.master;if(!this.enabled||!ctx||!master||ctx.state!=='running'||this.active>=24)return;
  const dx=p.x-this.x,dz=p.z-this.z,d=Math.hypot(dx,dz);if(d>100)return;
  const now=ctx.currentTime,key=kind+':'+Math.round(p.x/5)+':'+Math.round(p.z/5);if(now-(this.last.get(key)??-10)<(kind==='bullet'?.055:.09))return;
  if(this.last.size>256)for(const [k,t] of this.last)if(now-t>2)this.last.delete(k);
  if(this.last.size>512)this.last.clear();this.last.set(key,now);
  const source=ctx.createBufferSource();source.buffer=this.sample(kind,ctx);source.playbackRate.value=.93+Math.random()*.14;
  const gain=ctx.createGain();gain.gain.value=Math.min(1.5,1.35*strength/(1+(d/25)**1.35));
  const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=1500+10500/(1+d/19);source.connect(filter).connect(gain);
  const pan=typeof ctx.createStereoPanner==='function'?ctx.createStereoPanner():null;if(pan){pan.pan.value=Math.max(-.85,Math.min(.85,dx/22));gain.connect(pan).connect(master);}else gain.connect(master);
  this.active++;source.onended=()=>{this.active--;source.disconnect();filter.disconnect();gain.disconnect();pan?.disconnect();};source.start();
 }
}
export const battleAudio=new BattleAudio();
