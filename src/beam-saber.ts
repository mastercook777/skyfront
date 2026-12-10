// Original synthesis based on broad acoustic observations of producer-supplied references.
// No reference waveform, fingerprint, FFT phase, extracted impulse or original recording is used.
// Two cascaded resonant filters per noise band, independent envelopes and restrained saturation.
export type BeamProfile='A'|'B'|'C';
export type BeamEvent='slash'|'saber';
export const beamProfiles={
 A:{label:'Electric edge',duration:.48},
 B:{label:'Previous balanced · v0.1.80',duration:.52},
 C:{label:'Sharp arc',duration:.43}
} as const;
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
function band(input:Float32Array,rate:number,hz:number,q:number){
 // Constant-peak-gain RBJ bandpass, cascaded for controlled out-of-band energy.
 const w=2*Math.PI*Math.min(hz,rate*.43)/rate,alpha=Math.sin(w)/(2*q),d=1+alpha,b=alpha/d,a1=-2*Math.cos(w)/d,a2=(1-alpha)/d;
 let x1=0,x2=0,y1=0,y2=0,z1=0,z2=0,sum=0;
 const out=new Float32Array(input.length);
 for(let i=0;i<input.length;i++){const x=input[i],y=b*(x-x2)-a1*y1-a2*y2,z=b*(y-y2)-a1*z1-a2*z2;x2=x1;x1=x;y2=y1;y1=y;z2=z1;z1=z;out[i]=z;sum+=z*z;}
 const gain=1/Math.max(.00001,Math.sqrt(sum/out.length));for(let i=0;i<out.length;i++)out[i]*=gain;return out;
}
// Preserve the previous A exactly for an in-game A/B comparison.
function previousBeam(event:BeamEvent,rate:number){
 const profile='A',p={duration:.52,body:1,bright:1,shift:1,tail:.11},contact=event==='saber',duration=contact?.24:p.duration;
 const n=new Float32Array(Math.ceil(rate*duration));let seed=(0x7ad3b1+profile.charCodeAt(0)*7919+(contact?1013:0))>>>0;
 for(let i=0;i<n.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;n[i]=seed/2147483648-1;}
 const lo=band(n,rate,145,1.1),lo2=band(n,rate,285,1.3),mid=band(n,rate,1730*p.shift,2.5),mid2=band(n,rate,2350*p.shift,3.5),high=band(n,rate,3500*p.shift,2.2),top=band(n,rate,5200*p.shift,1.5),res=band(n,rate,925*p.shift,6);
 const out=new Float32Array(n.length);let peak=0;
 for(let i=0;i<n.length;i++){
  const t=i/rate,u=t/duration,attack=clamp(t/(contact?.003:.009)),tail=clamp((duration-t)/(contact?.065:p.tail));
  const emerge=contact?clamp(t/.008):clamp((t-.012)/.065),rise=clamp((u-.16)/.53);
  const weight=(contact?(.25+.75*Math.exp(-t/.036)):(.48+.52*Math.exp(-t/.08)));
  const airEnv=contact?Math.exp(-t*10):(.82+.18*Math.sin(2*Math.PI*(u*2.1+.15)))*Math.exp(-u*.6);
  const bass=p.body*(lo[i]*(contact?.30:.20)+lo2[i]*(contact?.15:.13))*weight;
  const energy=p.bright*emerge*airEnv*((mid[i]*.37+mid2[i]*.30)*(1-.27*rise)+high[i]*(.08+.19*rise)+top[i]*(contact?.07:.025)+res[i]*.10*rise);
  const crack=contact?top[i]*.16*Math.exp(-t*48):0;
  const value=Math.tanh((bass+energy+crack)*.70)*attack*tail;out[i]=value;peak=Math.max(peak,Math.abs(value));
 }
 const gain=.82/Math.max(peak,.001);for(let i=0;i<out.length;i++)out[i]*=gain;out[0]=out[out.length-1]=0;return out;
}

// Brief low transient, moving narrowband FM arc, and independently controlled bright noise.
// Original oscillators and seeded noise only; no reference recordings or extracted waveform.
export function synthBeam(profile:BeamProfile,event:BeamEvent,rate:number){
 if(profile==='B')return previousBeam(event,rate);
 const contact=event==='saber',sharp=profile==='C',duration=contact?(sharp?.19:.24):beamProfiles[profile].duration,n=new Float32Array(Math.ceil(rate*duration));let seed=(0x8b46c+profile.charCodeAt(0)*7919+(contact?1013:0))>>>0;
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
