// Original synthesis based on broad acoustic observations of producer-supplied references.
// No reference waveform, fingerprint, FFT phase, extracted impulse or original recording is used.
// Two cascaded resonant filters per noise band, independent envelopes and restrained saturation.
export type BeamProfile='A'|'B'|'C';
export type BeamEvent='slash'|'saber';
export const beamProfiles={
 A:{label:'Electric edge',duration:.48},
 B:{label:'Resonant slash',duration:.96},
 C:{label:'Compact resonant slash',duration:.68}
} as const;
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
export function band(input:Float32Array,rate:number,hz:number,q:number){
 // Constant-peak-gain RBJ bandpass, cascaded for controlled out-of-band energy.
 const w=2*Math.PI*Math.min(hz,rate*.43)/rate,alpha=Math.sin(w)/(2*q),d=1+alpha,b=alpha/d,a1=-2*Math.cos(w)/d,a2=(1-alpha)/d;
 let x1=0,x2=0,y1=0,y2=0,z1=0,z2=0,sum=0;
 const out=new Float32Array(input.length);
 for(let i=0;i<input.length;i++){const x=input[i],y=b*(x-x2)-a1*y1-a2*y2,z=b*(y-y2)-a1*z1-a2*z2;x2=x1;x1=x;y2=y1;y1=y;z2=z1;z1=z;out[i]=z;sum+=z*z;}
 const gain=1/Math.max(.00001,Math.sqrt(sum/out.length));for(let i=0;i<out.length;i++)out[i]*=gain;return out;
}
// Brief low transient, moving narrowband FM arc, and independently controlled bright noise.
// Original oscillators and seeded noise only; no reference recordings or extracted waveform.
function electricEdge(event:BeamEvent,rate:number){
 const profile='A',contact=event==='saber',sharp=false,duration=contact?.24:.48,n=new Float32Array(Math.ceil(rate*duration));let seed=(0x8b46c+profile.charCodeAt(0)*7919+(contact?1013:0))>>>0;
 for(let i=0;i<n.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;n[i]=seed/2147483648-1;}
 const low=band(n,rate,170,1.3),mid=band(n,rate,1900,3.1),edge=band(n,rate,3450,2.8),top=band(n,rate,5700,2),mod=band(n,rate,38,1.2);
 const out=new Float32Array(n.length);let phase=0,carrier=0,peak=0;
 for(let i=0;i<n.length;i++){
  const t=i/rate,u=t/duration,tail=clamp((duration-t)/(contact?.045:.085));
  const open=clamp((t-.012)/.043),attack=clamp(t/.006),lift=clamp((u-.14)/.52);
  const hz=(sharp?1960:1780)+(sharp?1380:1150)*lift+95*clamp(mod[i]/3+.5)-85;
  phase+=2*Math.PI*hz/rate;carrier+=2*Math.PI*(hz*.52+105)/rate;
  const flutter=.76+.24*Math.sin(2*Math.PI*(contact?91:61)*t+.45*mod[i]);
  const arc=(Math.sin(phase+1.45*Math.sin(carrier)+.31*mod[i])+.26*Math.sin(phase*2+.42*Math.sin(carrier)))*flutter;
  const body=low[i]*.22*Math.exp(-t/.046);
  const discharge=open*(contact?Math.exp(-t*8):(.85+.15*Math.sin(Math.PI*u))*Math.exp(-u*.8));
  const bright=mid[i]*.19*(1-.48*lift)+edge[i]*(.12+.19*lift)+top[i]*(sharp?.105:.07)+arc*(sharp?.40:.34);
  const spark=contact?top[i]*.21*Math.exp(-t*75):top[i]*.10*Math.exp(-Math.pow((t-.045)/.022,2));
  const v=Math.tanh((body+discharge*bright+spark)*.72)*attack*tail;out[i]=v;peak=Math.max(peak,Math.abs(v));
 }
 const gain=.82/Math.max(peak,.001);for(let i=0;i<out.length;i++)out[i]*=gain;out[0]=out[out.length-1]=0;return out;
}

// Fast transient and local pitch bend, followed by a rapidly decaying cut.
// A remains the exact v0.1.81 Electric Edge comparison.
function previousCut(profile:BeamProfile,event:BeamEvent,rate:number){
 if(profile==='A')return electricEdge(event,rate);
 const contact=event==='saber',snap=profile==='C',duration=contact?(snap?.16:.20):(snap?.32:.40);
 const n=new Float32Array(Math.ceil(rate*duration));let seed=(0x86c351+profile.charCodeAt(0)*7919+(contact?1013:0))>>>0;
 for(let i=0;i<n.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;n[i]=seed/2147483648-1;}
 const low=band(n,rate,190,1.4),mid=band(n,rate,2050,3.2),edge=band(n,rate,3380,2.6),top=band(n,rate,5800,1.8),mod=band(n,rate,84,1.4);
 const out=new Float32Array(n.length);let phase=0,phase2=0,fm=0,peak=0;
 for(let i=0;i<n.length;i++){
  const t=i/rate,attack=clamp(t/.0035),tail=clamp((duration-t)/.052);
  const strike=snap?.022:.037,decay=contact?.046:snap?.060:.085;
  const bodyEnv=clamp(t/strike)*Math.exp(-Math.max(0,t-strike)/decay);
  const bend=Math.exp(-Math.pow((t-strike)/(snap?.021:.030),2));
  const hz=(snap?2160:1920)+(snap?880:730)*bend+60*mod[i];
  phase+=2*Math.PI*hz/rate;phase2+=2*Math.PI*(hz*1.27+35*mod[i])/rate;fm+=2*Math.PI*(hz*.52+105)/rate;
  const arc=(Math.sin(phase+1.25*Math.sin(fm)+.25*mod[i])+.30*Math.sin(phase2+.55*Math.sin(fm)))*(.86+.14*Math.tanh(mod[i]));
  const transient=(edge[i]*.17+top[i]*(contact?.30:.22))*Math.exp(-t/.019);
  const weight=low[i]*(contact?.26:.15)*Math.exp(-t/.026);
  const cut=bodyEnv*(mid[i]*.16+edge[i]*.24+top[i]*.07+arc*(snap?.31:.38));
  const after=clamp((t-strike)/.018)*Math.exp(-Math.max(0,t-strike)/.11)*(mid[i]*.08+edge[i]*.08+top[i]*.05);
  const v=Math.tanh((transient+weight+cut+after)*.82)*attack*tail;out[i]=v;peak=Math.max(peak,Math.abs(v));
 }
 const gain=.82/Math.max(peak,.001);for(let i=0;i<out.length;i++)out[i]*=gain;out[0]=out[out.length-1]=0;return out;
}

// Third reference pass: broad low onset, layered asynchronous formants and a
// bright, decaying residual. Measured reference describes a roughly 1s gesture,
// with ~80% energy in 1–4kHz, rather than a single oscillator pitch sweep.
// Every excitation is independent seeded noise; no source waveform or phase.
export function synthBeam(profile:BeamProfile,event:BeamEvent,rate:number){
 if(profile==='A')return electricEdge(event,rate);
 if(event==='saber')return previousCut('B',event,rate);
 const compact=profile==='C',duration=beamProfiles[profile].duration,length=Math.ceil(rate*duration);
 const n=new Float32Array(length),n2=new Float32Array(length);let seed=0x6f1431+(compact?1139:0);
 for(let i=0;i<length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;n[i]=seed/2147483648-1;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;n2[i]=seed/2147483648-1;
 }
 // Inharmonic banks are independently excited, avoiding a single smooth FM glide.
 const bass=band(n,rate,120,1.5),thud=band(n2,rate,240,1.8),
 a=band(n,rate,1620,4.3),b=band(n2,rate,1920,6.1),
 c=band(n,rate,2320,5.2),d=band(n2,rate,2670,4.6),
 e=band(n,rate,3180,5.2),f=band(n2,rate,3780,5.6),
 edge=band(n,rate,4850,2.1),jitter=band(n2,rate,27,1.1),grit=band(n,rate,115,1.1);
 const out=new Float32Array(length);let peak=0,phase=0,phase2=0;
 for(let i=0;i<length;i++){
  const t=i/rate,u=t/duration,attack=clamp(t/.006),tail=clamp((duration-t)/.065);
  // Quick low-frequency start, a sustained but irregular body, then a brighter tail.
  const open=clamp((u-.015)/.065),late=clamp((u-.48)/.45);
  const hold=1-.23*clamp((u-.15)/.40),release=Math.exp(-Math.pow(clamp((u-.52)/.48),1.45)*3.0);
  const swell=.86+.14*Math.sin(2*Math.PI*(2.2*u+.08))+.075*Math.tanh(jitter[i]);
  const movement=.5+.5*Math.sin(2*Math.PI*(u*2.65+.09)+.48*Math.tanh(jitter[i]));
  const movement2=.5+.5*Math.sin(2*Math.PI*(u*3.3+.43)+.35*Math.tanh(grit[i]));
  const bassEnv=.33*Math.exp(-u/.045)+.16*(1-late)*release;
  const weight=(bass[i]*.77+thud[i]*.43)*bassEnv;
  const mid=(a[i]*(.26+.16*movement)+b[i]*(.35+.12*movement2))*(1-.71*late);
  const middle=c[i]*(.37+.15*(1-movement))+d[i]*(.20+.15*movement2);
  const high=e[i]*(.22+.27*late)+f[i]*(.23+.16*movement+.16*late);
  // Weak independent, irregular resonances add electric edge without a dominant musical chirp.
  phase+=2*Math.PI*(2010+120*Math.sin(2*Math.PI*u*3.1)+55*Math.tanh(jitter[i]))/rate;
  phase2+=2*Math.PI*(3460+180*Math.sin(2*Math.PI*(u*2.4+.35))+75*Math.tanh(grit[i]))/rate;
  const arc=.13*Math.sin(phase+.8*Math.tanh(grit[i]))*(1-late)+.105*Math.sin(phase2+1.1*Math.tanh(jitter[i]))*(.45+.55*late);
  const texture=(mid+middle+high+arc+edge[i]*.11)*open*hold*release*swell;
  const crack=edge[i]*.12*Math.exp(-t/.018);
  const v=Math.tanh((weight+texture+crack)*1.18)*attack*tail;out[i]=v;peak=Math.max(peak,Math.abs(v));
 }
 const gain=.82/Math.max(peak,.001);for(let i=0;i<length;i++)out[i]*=gain;out[0]=out[length-1]=0;return out;
}
