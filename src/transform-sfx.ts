import {band as cascadeResonance} from './beam-saber';
// Original compact mechanical Foley. No downloaded samples or franchise audio.
// Each sound is an independently triggered one-shot, with quiet, bounded peaks.
export const mechanicalKinds=['latchRelease','gearDrive','hingeShift','latchSeat'] as const;
export type MechanicalKind=typeof mechanicalKinds[number];
export const mechanicalDuration:Record<MechanicalKind,number>={latchRelease:.105,gearDrive:.24,hingeShift:.19,latchSeat:.145};
export function synthTransform(kind:MechanicalKind,rate:number){
 const duration=mechanicalDuration[kind],out=new Float32Array(Math.ceil(rate*duration));
 let seed=0x84729+mechanicalKinds.indexOf(kind)*193,lo=0,mid=0,hi=0,phase=0,peak=0;
 const a=1-Math.exp(-2*Math.PI*170/rate),b=1-Math.exp(-2*Math.PI*1100/rate),c=1-Math.exp(-2*Math.PI*5200/rate);
 const clack=(t:number,at:number,weight:number,frequency:number)=>{
  const d=t-at;if(d<=0)return 0;
  const env=Math.min(1,d/.0018);
  return weight*env*((mid-lo)*2.1*Math.exp(-d*68)+(hi-mid)*1.15*Math.exp(-d*125)+.43*Math.sin(2*Math.PI*frequency*d)*Math.exp(-d*44)+.13*Math.sin(2*Math.PI*frequency*3.21*d)*Math.exp(-d*92));
 };
 for(let i=0;i<out.length;i++){
  const t=i/rate,u=t/duration;seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const noise=seed/2147483648-1;lo+=(noise-lo)*a;mid+=(noise-mid)*b;hi+=(noise-hi)*c;
  let x=0;
  if(kind==='latchRelease')x=clack(t,.004,.72,315)+clack(t,.037,.42,490);
  else if(kind==='latchSeat')x=clack(t,.003,1,218)+clack(t,.034,.42,360)+.15*lo*Math.exp(-t*28);
  else{
   const drive=kind==='gearDrive',env=Math.min(1,t/.019,(duration-t)/.037),hz=drive?94+115*Math.sin(Math.PI*u):130-55*u;
   phase+=2*Math.PI*hz/rate;
   const teeth=.42+.58*Math.pow(Math.max(0,Math.cos(phase)),3);
   // Broad metallic motor texture with rapid teeth, not a continuous sci-fi tone.
   x=env*(teeth*((mid-lo)*1.55+(hi-mid)*.64)+.13*Math.sin(phase)+.075*Math.sin(phase*2+.4*Math.sin(phase*3)));
   if(drive)x+=clack(t,.022,.32,415)+clack(t,.135,.24,470);
   else x+=clack(t,.009,.44,370)+clack(t,.102,.55,275);
  }
  out[i]=Math.tanh(x)*Math.max(0,Math.min(1,t/.002,(out.length-1-i)/(rate*.016)));peak=Math.max(peak,Math.abs(out[i]));
 }
 if(peak>0){const gain=Math.min(3,.78/peak);for(let i=0;i<out.length;i++)out[i]*=gain;}
 return out;
}

// Original continuous anime-mechanical alternatives, guided by broad traits
// of a producer-supplied reference: a low resonant body, a second movement
// pulse, a brief upward metallic/electronic flourish and compact decay.
// No reference recording, sampled waveform or extracted assets are used.
export const resonantTransformKinds=['transformA','transformB','transformC','transformD','transformE','transformF','transformG','transformH','transformI','transformJ','transformK'] as const;
export type ResonantTransformKind=typeof resonantTransformKinds[number];
export type TransformSlot='original'|'enhanced'|'legacy'|'A'|'B'|'C'|'D'|'E'|'F'|'G'|'H'|'I'|'J'|'K';
export const resonantTransformProfiles={
 transformA:{duration:.80,body:1.15,texture:1.0,rise:.55,base:154,brightness:.88,seed:0x19837},
 transformB:{duration:.82,body:1.00,texture:1.04,rise:1.0,base:178,brightness:1.0,seed:0x29643},
 transformC:{duration:.72,body:.80,texture:.90,rise:1.18,base:197,brightness:1.10,seed:0x39751},
 transformD:{duration:1.02,body:1,texture:1,rise:1,base:178,brightness:1,seed:0x67ab1},
 transformE:{duration:1.36,body:1,texture:1,rise:1,base:178,brightness:1,seed:0x67ab1},
 transformF:{duration:.94,body:.72,texture:1,rise:.22,base:178,brightness:1,seed:0x39ea1},
 transformG:{duration:1.12,body:.83,texture:1,rise:.12,base:178,brightness:1,seed:0x39ea1},
 transformH:{duration:.94,body:1,texture:.20,rise:0,base:286,brightness:1,seed:0xa5813},
 transformI:{duration:1.32,body:1,texture:.20,rise:0,base:286,brightness:1,seed:0xa5813},
 transformJ:{duration:2.20,body:1,texture:1,rise:0,base:280,brightness:1,seed:0x319a27},
 transformK:{duration:2.20,body:1,texture:.24,rise:0,base:140,brightness:1,seed:0x581fa2}
} as const;
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const ease=(x:number)=>{x=clamp(x);return x*x*(3-2*x);};
function envelope(t:number,points:readonly (readonly [number,number])[]){for(let i=1;i<points.length;i++)if(t<=points[i][0]){const [a,x]=points[i-1],[b,y]=points[i];return x+(y-x)*ease((t-a)/(b-a));}return points[points.length-1][1];}
export function synthResonantTransform(kind:ResonantTransformKind,rate:number){
 if(kind==='transformK')return synthCoupledMechanism(rate);
 if(kind==='transformJ')return synthCascadeChassis(rate);
 if(kind==='transformH'||kind==='transformI')return synthResonantChassis(kind,rate);
 if(kind==='transformF'||kind==='transformG')return synthArticulatedMotion(kind,rate);
 if(kind==='transformD'||kind==='transformE')return synthMechanicalMotion(kind,rate);
 const p=resonantTransformProfiles[kind],out=new Float32Array(Math.ceil(rate*p.duration));
 let seed:number=p.seed,lo=0,mid=0,hi=0,phase=0,phase2=0,peak=0;
 let r1=0,r2=0,r3=0,r4=0;
 const a=1-Math.exp(-2*Math.PI*150/rate),b=1-Math.exp(-2*Math.PI*720/rate),c=1-Math.exp(-2*Math.PI*3900/rate);
 for(let i=0;i<out.length;i++){
  const t=i/rate,u=t/p.duration;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=seed/2147483648-1;
  lo+=(noise-lo)*a;mid+=(noise-mid)*b;hi+=(noise-hi)*c;
  const drive=envelope(u,[[0,0],[.065,.55],[.19,.72],[.29,.24],[.40,.68],[.58,.86],[.75,1],[.86,.64],[1,0]]);
  const speed=p.base*(.84+.25*ease(u/.42)+.15*ease((u-.4)/.4));
  phase+=2*Math.PI*speed/rate;phase2+=2*Math.PI*(speed*.69+31)/rate;
  const teeth=.70+.30*Math.sin(phase2*.44+.6*Math.sin(phase*.18));
  const body=p.body*(.20*Math.sin(phase+.6*Math.sin(phase2))+.10*Math.sin(phase*1.55)+.065*Math.sin(phase2)+(mid-lo)*1.30+lo*.95);
  const grain=((hi-mid)*.91+(noise-hi)*.12)*teeth*p.texture;
  const rise=ease((u-.66)/.18),sweepEnv=envelope(u,[[0,0],[.59,0],[.70,.15],[.84,1],[.92,.37],[1,0]]);
  // Two overlapping moving resonant bands excite a short electronic flourish.
  // Second-order damped resonators stay bounded across browser sample rates.
  const f1=(930+1350*rise)*p.brightness,f2=(1460+1870*rise)*p.brightness;
  const d1=Math.exp(-Math.PI*220/rate),d2=Math.exp(-Math.PI*340/rate);
  const x1=(hi-mid)*(1-d1)+2*d1*Math.cos(2*Math.PI*f1/rate)*r1-d1*d1*r2;r2=r1;r1=x1;
  const x2=(hi-mid)*(1-d2)+2*d2*Math.cos(2*Math.PI*f2/rate)*r3-d2*d2*r4;r4=r3;r3=x2;
  const electric=(x1*.55+x2*.42)*p.rise*sweepEnv;
  const settle=t-p.duration*.82,seat=settle>0?.14*Math.sin(2*Math.PI*155*settle)*Math.exp(-settle*40)*Math.min(1,settle/.006):0;
  const edge=Math.max(0,Math.min(1,t/.012,(out.length-1-i)/(rate*.045)));
  out[i]=Math.tanh((drive*(body+grain)+electric+seat)*1.25)*edge;peak=Math.max(peak,Math.abs(out[i]));
 }
 if(peak>0){const gain=Math.min(4,.78/peak);for(let i=0;i<out.length;i++)out[i]*=gain;}
 return out;
}


// Second study: actual reference has broad turbulent energy below 350 Hz,
// a second friction burst and staggered ascending resonances, not a periodic
// motor buzz. Construct independent stochastic carriers, with broad hand-
// authored envelopes and fresh noise; do not embed the reference waveform,
// spectrogram bins, phase, or samples. Two durations for actual playtesting.
type BP={z1:number;z2:number;b0:number;a1:number;a2:number};
function bp(rate:number,hz:number,q:number):BP{
 const w=2*Math.PI*hz/rate,alpha=Math.sin(w)/(2*q),a0=1+alpha;
 return {z1:0,z2:0,b0:alpha/a0,a1:-2*Math.cos(w)/a0,a2:(1-alpha)/a0};
}
function tune(s:BP,rate:number,hz:number,q:number){
 const w=2*Math.PI*hz/rate,alpha=Math.sin(w)/(2*q),a0=1+alpha;
 s.b0=alpha/a0;s.a1=-2*Math.cos(w)/a0;s.a2=(1-alpha)/a0;
}
function band(s:BP,x:number){
 const y=s.b0*x+s.z1;s.z1=s.z2-s.a1*y;s.z2=-s.b0*x-s.a2*y;
 // Constant peak-gain bandpass; compensate bandwidth for comparable noise RMS.
 return y*Math.sqrt(3/Math.max(.00001,s.b0));
}
type Env=readonly (readonly [number,number])[];
const motionBands:readonly {hz:number;q:number;env:Env}[]=[
 {hz:115,q:1.05,env:[[0,0],[.09,.12],[.17,.44],[.25,.43],[.30,.19],[.34,.26],[.48,.53],[.62,.64],[.74,.38],[.84,.28],[.95,.09],[1,0]]},
 {hz:235,q:1.0,env:[[0,0],[.08,.12],[.17,.43],[.24,.40],[.29,.13],[.34,.18],[.49,.42],[.61,.49],[.72,.32],[.83,.14],[1,0]]},
 {hz:530,q:.85,env:[[0,0],[.10,.12],[.20,.09],[.29,.05],[.34,.20],[.51,.24],[.64,.22],[.76,.10],[.90,.03],[1,0]]},
 {hz:1070,q:1.3,env:[[0,0],[.09,.065],[.19,.09],[.29,.045],[.34,.22],[.48,.25],[.64,.26],[.78,.16],[.88,.03],[1,0]]},
 {hz:1740,q:1.65,env:[[0,0],[.095,.13],[.18,.22],[.26,.11],[.30,.055],[.34,.36],[.46,.22],[.60,.31],[.69,.37],[.78,.42],[.86,.14],[.96,.015],[1,0]]},
 {hz:3000,q:2.3,env:[[0,0],[.10,.09],[.18,.15],[.28,.035],[.40,.035],[.63,.045],[.76,.11],[.84,.13],[.94,.02],[1,0]]}
];
export function synthMechanicalMotion(kind:'transformD'|'transformE',rate:number){
 const p=resonantTransformProfiles[kind],out=new Float32Array(Math.ceil(rate*p.duration));
 const bands=motionBands.map(x=>bp(rate,x.hz,x.q)),sweeps=Array.from({length:4},()=>bp(rate,900,12));
 const phases=[0,1.1,2.3,3.2];let seed:number=p.seed,peak=0,flutter=0;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;};
 for(let i=0;i<out.length;i++){
  const t=i/rate,u=t/p.duration;
  flutter+=(random()-flutter)*(1-Math.exp(-2*Math.PI*31/rate));
  let body=0;
  for(let k=0;k<bands.length;k++){
   const def=motionBands[k];
   body+=band(bands[k],random())*envelope(u,def.env);
  }
  let sweep=0;
  // Short stacked resonances with staggered starts and unequal slopes.
  // Noise-excited bands give a metallic slide instead of a musical note.
  for(let j=0;j<4;j++){
   const start=.64+j*.027,span=.15+j*.009,w=(u-start)/span;
   if(w<0||w>1)continue;
   const hz=(j%2===0?860:1140)+j*150+(1850+j*160)*Math.pow(w,1.52);
   tune(sweeps[j],rate,hz,9+j*1.5);
   phases[j]+=2*Math.PI*hz/rate;
   const env=Math.sin(Math.PI*w)**1.5;
   sweep+=env*(band(sweeps[j],random())*.15+Math.sin(phases[j]+flutter*2.1)*.105);
  }
  // A brief initial friction transient and a stronger second engagement
  // emerge from the same filtered texture, not a separate metal impact.
  const grit=(1+.18*flutter)*body+sweep;
  const edge=Math.max(0,Math.min(1,t/.009,(out.length-1-i)/(rate*.035)));
  out[i]=Math.tanh(grit*.89)*edge;peak=Math.max(peak,Math.abs(out[i]));
 }
 if(peak>0){const gain=.78/peak;for(let i=0;i<out.length;i++)out[i]*=gain;}
 return out;
}


// Third study: clear, large aviation-mechanical articulation. Avoid bass beds,
// saturated sums, multi-chirp electronic flourishes and repeating gear buzz.
// Two correlated strokes: release/slide, then a larger travel-and-seat motion.
// The nonharmonic, rapidly damped steel modes are excited by short mechanical
// contacts; they are not sustained oscillators or electronic beeps.
export function synthArticulatedMotion(kind:'transformF'|'transformG',rate:number){
 const p=resonantTransformProfiles[kind],out=new Float32Array(Math.ceil(rate*p.duration)),heavy=kind==='transformG';
 const filters=[bp(rate,180,1.3),bp(rate,360,1.1),bp(rate,810,.82),bp(rate,1460,1.05),bp(rate,2600,1.25)];
 const edgeFilter=bp(rate,2400,2.0);
 const modes=[472,791,1379,2137,3061].map((hz,i)=>({hz,d:Math.exp(-(35+i*19)/rate),a:0,b:0}));
 const coeff=modes.map(m=>2*m.d*Math.cos(2*Math.PI*m.hz/rate));
 let seed:number=p.seed,peak=0,prev=0,pressure=0;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;};
 const envA:Env=[[0,0],[.035,.03],[.07,.42],[.12,.83],[.19,.66],[.25,.21],[.30,.035],[.34,0],[1,0]];
 const envB:Env=[[0,0],[.26,0],[.32,.09],[.38,.75],[.48,.88],[.57,1],[.65,.87],[.72,.45],[.78,.10],[.87,.025],[1,0]];
 const lowA:Env=[[0,0],[.05,.08],[.12,.56],[.21,.35],[.29,.02],[1,0]];
 const lowB:Env=[[0,0],[.32,0],[.40,.24],[.55,.43],[.65,.22],[.75,.04],[1,0]];
 for(let i=0;i<out.length;i++){
  const t=i/rate,u=t/p.duration,n=random();
  pressure+=(random()-pressure)*(1-Math.exp(-2*Math.PI*43/rate));
  const a=envelope(u,envA),b=envelope(u,envB),low=envelope(u,lowA)+envelope(u,lowB);
  const x=filters.map(f=>band(f,n));
  // A single shared noise carrier preserves the contact/friction character
  // instead of a stack of unrelated constant noise beds.
  const friction=(a*.83+b)*(x[2]*.23+x[3]*.28+x[4]*(heavy?.13:.18))*(1+.23*pressure);
  const body=low*(x[0]*.29+x[1]*.18)*p.body;
  const contact=(at:number,duration:number)=>{
   const d=t-at*p.duration;
   return d>0?Math.min(1,d/.0025)*Math.exp(-d/duration):0;
  };
  const unlock=contact(.053,.012),join=contact(.365,.017),seat=contact(.72,heavy?.028:.020);
  const exc=n*(unlock*.18+join*.12+seat*(heavy?.22:.16));
  let steel=0;
  for(let j=0;j<modes.length;j++){
   const m=modes[j],y=exc*(1-m.d)+coeff[j]*m.a-m.d*m.d*m.b;
   m.b=m.a;m.a=y;steel+=y*(j===0?.32:j===1?.24:.11);
  }
  // A broad, brief change in friction color near the last travel, rather
  // than four simultaneous pitched sweeps. F is brighter; G more physical.
  const w=clamp((u-.57)/.17),slideEnv=envelope(u,[[0,0],[.54,0],[.60,.18],[.66,1],[.72,.28],[.79,0],[1,0]]);
  tune(edgeFilter,rate,1550+1050*ease(w),2.1);
  const slide=band(edgeFilter,n)*slideEnv*(heavy?.09:.15);
  const snap=(unlock*.045+join*.035+seat*.10)*(x[2]+x[3])*.5;
  const y=body+friction+slide+snap+steel;
  // Gentle DC/subsonic rejection, no hard saturation/compression.
  const highpassed=y-prev;prev+=.014*y-.014*prev;
  const edge=Math.max(0,Math.min(1,t/.008,(out.length-1-i)/(rate*.040)));
  out[i]=highpassed*edge;peak=Math.max(peak,Math.abs(out[i]));
 }
 if(peak>0){const gain=.78/peak;for(let i=0;i<out.length;i++)out[i]*=gain;}
 return out;
}


// New reference study: a strong, predominantly low-frequency chassis response
// to two short mechanical excitations, then a downward relaxation. This is
// an independent authored sound, not a reconstruction of recorded samples,
// phase, spectral bins, or a franchise-identical waveform.
export function synthResonantChassis(kind:'transformH'|'transformI',rate:number){
 const p=resonantTransformProfiles[kind],out=new Float32Array(Math.ceil(rate*p.duration));
 const startBand=bp(rate,1530,1.8),edgeBand=bp(rate,2920,1.2),bodyBand=bp(rate,280,5),tailBand=bp(rate,185,2.1);
 let seed:number=p.seed,peak=0,ph=0,ph2=0,ph3=0,irregular=0;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;};
 const attack:Env=[[0,0],[.025,.25],[.055,1],[.10,.63],[.15,.12],[.21,0],[1,0]];
 const engagement:Env=[[0,0],[.22,0],[.28,.15],[.31,1],[.355,.34],[.40,0],[1,0]];
 const weight:Env=[[0,0],[.065,0],[.12,.30],[.19,.64],[.27,.65],[.31,.46],[.39,1],[.48,.93],[.56,.66],[.65,.38],[.76,.16],[.87,.055],[1,0]];
 const relaxation:Env=[[0,0],[.31,0],[.39,.14],[.49,.54],[.60,.48],[.72,.27],[.86,.08],[1,0]];
 for(let i=0;i<out.length;i++){
  const t=i/rate,u=t/p.duration,n=random();
  irregular+=(random()-irregular)*(1-Math.exp(-2*Math.PI*43/rate));
  const lift=ease((u-.075)/.25),fall=ease((u-.43)/.28);
  const hz=(250+36*lift-101*fall)*(1+.014*irregular);
  const secondary=hz*.81+9+28*ease((u-.36)/.13)-25*ease((u-.51)/.2);
  ph+=2*Math.PI*hz/rate;ph2+=2*Math.PI*secondary/rate;ph3+=2*Math.PI*(hz*.49+4)/rate;
  const e= envelope(u,weight),r=envelope(u,relaxation);
  tune(bodyBand,rate,hz,4.8);
  const lowRes=band(bodyBand,n);
  // Main moving modes are coherent but not a static electric motor chord.
  // Mild nonlinear excitation produces a narrow, weighted mechanical timbre.
  const mass=e*(.51*Math.sin(ph+.12*Math.sin(ph2))+.075*Math.sin(ph*2+.45)+.10*Math.sin(ph3)+.13*lowRes);
  const release=r*(.26*Math.sin(ph2+.14*Math.sin(ph))+.075*band(tailBand,random()));
  const a=envelope(u,attack),b=envelope(u,engagement);
  const mechanism=(a*.31+b*.23)*band(startBand,n)+(a*.08+b*.12)*band(edgeBand,random());
  const snap=(at:number,decay:number)=>{const d=t-at*p.duration;return d>0?Math.min(1,d/.0025)*Math.exp(-d/decay):0;};
  const latch=snap(.034,.019)*.065*Math.sin(2*Math.PI*790*t)+snap(.34,.025)*.09*Math.sin(2*Math.PI*510*t);
  const edge=Math.max(0,Math.min(1,t/.007,(out.length-1-i)/(rate*.045)));
  out[i]=Math.tanh((mass+release+mechanism+latch)*.93)*edge;peak=Math.max(peak,Math.abs(out[i]));
 }
 if(peak>0){const gain=.78/peak;for(let i=0;i<out.length;i++)out[i]*=gain;}
 return out;
}


// Apply the exact cascaded, RMS-normalized resonant filter used by the
// approved beam sound, but with low chassis formants and independent envelopes.
// Original hand-authored gesture; no sampled reference data or oscillators.
// Full duration intentionally kept for timbre assessment, not final live timing.
export function synthCascadeChassis(rate:number){
 const duration=resonantTransformProfiles.transformJ.duration,length=Math.ceil(rate*duration);
 const noiseA=new Float32Array(length),noiseB=new Float32Array(length);
 let seed=0x319a27;
 for(let i=0;i<length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;noiseA[i]=seed/2147483648-1;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;noiseB[i]=seed/2147483648-1;
 }
 // Narrow, separately excited structural modes are traded off in time.
 // Broader secondary bands add size and mechanical action without a noise bed.
 const low=cascadeResonance(noiseA,rate,126,3.7),settle=cascadeResonance(noiseB,rate,184,6.0);
 const travel=cascadeResonance(noiseA,rate,247,6.8),drive=cascadeResonance(noiseB,rate,286,8.2);
 const lock=cascadeResonance(noiseA,rate,306,11.2),frame=cascadeResonance(noiseB,rate,413,5.0);
 const link=cascadeResonance(noiseA,rate,685,4.1),actuator=cascadeResonance(noiseB,rate,1160,5.5);
 const bright=cascadeResonance(noiseA,rate,1610,6.1),edge=cascadeResonance(noiseB,rate,2540,3.6);
 const motion=cascadeResonance(noiseA,rate,31,1.4);
 const onset:Env=[[0,0],[.024,.05],[.063,1],[.11,.43],[.17,.08],[.24,0],[1,0]];
 const step:Env=[[0,0],[.13,0],[.20,.48],[.25,.36],[.30,.18],[.34,.58],[.38,1],[.43,.12],[.49,0],[1,0]];
 const traveling:Env=[[0,0],[.05,0],[.12,.46],[.18,.88],[.26,1],[.33,.69],[.39,.51],[.44,.14],[.51,.08],[.57,.0],[1,0]];
 const driveEnv:Env=[[0,0],[.07,0],[.15,.36],[.24,.76],[.31,.57],[.38,.49],[.44,.88],[.53,.64],[.59,.21],[.66,0],[1,0]];
 const lockEnv:Env=[[0,0],[.31,0],[.39,.08],[.46,.82],[.51,1],[.57,.69],[.63,.06],[.68,0],[1,0]];
 const release:Env=[[0,0],[.38,0],[.46,.14],[.53,.58],[.61,.92],[.70,.52],[.81,.13],[.94,.025],[1,0]];
 const tail:Env=[[0,0],[.46,0],[.57,.07],[.66,.44],[.74,.33],[.83,.19],[.93,.06],[1,0]];
 const out=new Float32Array(length);let peak=0;
 for(let i=0;i<length;i++){
  const t=i/rate,u=t/duration,a=envelope(u,onset),b=envelope(u,step);
  const e1=envelope(u,traveling),e2=envelope(u,driveEnv),e3=envelope(u,lockEnv),e4=envelope(u,release),e5=envelope(u,tail);
  const opening=(actuator[i]*.23+bright[i]*.33+edge[i]*.055)*a;
  const coupling=(link[i]*.10+actuator[i]*.20+bright[i]*.25+edge[i]*.065)*b;
  const flutter=1+.09*Math.tanh(motion[i]);
  const core=(travel[i]*.28*e1+drive[i]*.37*e2+lock[i]*.55*e3)*flutter;
  const weight=(settle[i]*.32+frame[i]*.11)*e4+(low[i]*.24+frame[i]*.075)*e5;
  const support=(frame[i]*.075+link[i]*.047)*(e1+.45*e2);
  const fade=Math.max(0,Math.min(1,t/.009,(length-1-i)/(rate*.065)));
  out[i]=Math.tanh((opening+coupling+core+weight+support)*.75)*fade;
  peak=Math.max(peak,Math.abs(out[i]));
 }
 const gain=.78/Math.max(.001,peak);for(let i=0;i<length;i++)out[i]*=gain;
 out[0]=out[length-1]=0;return out;
}

// Separate production mechanisms rather than imposing a previous sound's DSP.
// Reference study indicates a harmonic first stroke, a more periodic second
// engagement, and overlapping lower structural modes after engagement.
// Original independently authored frequency/envelope choices and seeded noise;
// no source samples, FFT bins, phase, extracted impulse or waveform included.
export function synthCoupledMechanism(rate:number){
 const duration=resonantTransformProfiles.transformK.duration,length=Math.ceil(rate*duration);
 const out=new Float32Array(length);
 const actuator=bp(rate,1480,1.8),metal=bp(rate,2320,2.1),under=bp(rate,185,1.5),ruffle=bp(rate,480,2.8);
 let seed=0x581fa2,phase=0,engagePhase=0,releasePhase=0,lowerPhase=0,peak=0,jitter=0,slow=0;
 const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;};
 const start:Env=[[0,0],[.024,.16],[.065,1],[.105,.48],[.15,.13],[.21,0],[1,0]];
 const joint:Env=[[0,0],[.17,0],[.23,.10],[.275,.94],[.315,.54],[.35,.12],[.38,0],[1,0]];
 const stroke:Env=[[0,0],[.05,0],[.10,.20],[.145,.72],[.20,.90],[.24,.60],[.28,.32],[.33,.07],[.38,0],[1,0]];
 const engage:Env=[[0,0],[.23,0],[.28,.18],[.325,.68],[.36,1],[.415,.84],[.46,.41],[.53,.10],[.60,0],[1,0]];
 const unload:Env=[[0,0],[.34,0],[.39,.10],[.44,.70],[.49,.63],[.55,.39],[.63,.12],[.74,0],[1,0]];
 const relax:Env=[[0,0],[.40,0],[.47,.18],[.52,.62],[.59,.46],[.66,.25],[.76,.095],[.88,.035],[1,0]];
 const residual:Env=[[0,0],[.52,0],[.61,.12],[.72,.09],[.83,.045],[.92,.025],[1,0]];
 const fastCoef=1-Math.exp(-2*Math.PI*37/rate),slowCoef=1-Math.exp(-2*Math.PI*9/rate);
 for(let i=0;i<length;i++){
  const t=i/rate,u=t/duration,n=rng();
  jitter+=(rng()-jitter)*fastCoef;slow+=(rng()-slow)*slowCoef;
  // One shared phase for the first actuator: 2f dominates, with weaker f and
  // 3f. Mechanical jitter and coherent partials produce a vibrating body,
  // not unrelated noise resonances or a pure sweeping electronic tone.
  const f=132+9*ease((u-.08)/.12)+2.7*Math.sin(2*Math.PI*7.1*t)+24*jitter;
  phase+=2*Math.PI*f/rate;
  const first=(.24*Math.sin(phase+.28)+.53*Math.sin(2*phase)+.13*Math.sin(3*phase+.81)+.038*Math.sin(4*phase+.24));
  // A separate engagement has a near-stable dominant mode. Keep it present
  // while the unloading modes emerge instead of gliding it down in pitch.
  const ef=288+12*ease((u-.27)/.10)+3*Math.sin(2*Math.PI*5.7*t)+18*jitter;
  engagePhase+=2*Math.PI*ef/rate;
  const second=.73*Math.sin(engagePhase+.26*Math.sin(phase))+.048*Math.sin(2*engagePhase+.4);
  releasePhase+=2*Math.PI*(225+12*ease((u-.4)/.10)+4*Math.sin(2*Math.PI*4.5*t)+18*jitter)/rate;
  lowerPhase+=2*Math.PI*(188+9*ease((u-.47)/.13)+3*Math.sin(2*Math.PI*4*t)+20*slow)/rate;
  const e1=envelope(u,stroke),e2=envelope(u,engage),e3=envelope(u,unload),e4=envelope(u,relax),e5=envelope(u,residual);
  const motor=(first*e1*(.86+.12*Math.sin(2*Math.PI*15.3*t)+.16*jitter)+second*e2*(.92+.09*Math.sin(2*Math.PI*11.1*t)+.12*jitter));
  const unloading=.37*Math.sin(releasePhase+.4*Math.sin(lowerPhase))*e3;
  const settling=(.36*Math.sin(lowerPhase)+.09*Math.sin(2*lowerPhase+.9))*e4;
  // Midband transients are deliberately local to each operation, with very
  // little broadband energy during the dominant periodic motion.
  const bright=band(actuator,n),edge=band(metal,rng()),body=band(under,n),grain=band(ruffle,rng());
  const a=envelope(u,start),b=envelope(u,joint);
  const mechanical=(bright*.26+edge*.12)*(a+.85*b)+body*(.12*a+.09*b);
  const texture=(body*.07+grain*.045)*(e1+.6*e2)+body*.24*e5;
  const fade=Math.max(0,Math.min(1,t/.007,(length-1-i)/(rate*.055)));
  out[i]=Math.tanh((motor+unloading+settling+mechanical+texture)*.92)*fade;
  peak=Math.max(peak,Math.abs(out[i]));
 }
 const gain=.78/Math.max(.001,peak);for(let i=0;i<length;i++)out[i]*=gain;
 out[0]=out[length-1]=0;return out;
}
