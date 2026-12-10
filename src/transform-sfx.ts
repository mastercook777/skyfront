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
export const resonantTransformKinds=['transformA','transformB','transformC'] as const;
export type ResonantTransformKind=typeof resonantTransformKinds[number];
export type TransformSlot='legacy'|'A'|'B'|'C';
export const resonantTransformProfiles={
 transformA:{duration:.80,body:1.15,texture:1.0,rise:.55,base:154,brightness:.88,seed:0x19837},
 transformB:{duration:.82,body:1.00,texture:1.04,rise:1.0,base:178,brightness:1.0,seed:0x29643},
 transformC:{duration:.72,body:.80,texture:.90,rise:1.18,base:197,brightness:1.10,seed:0x39751}
} as const;
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const ease=(x:number)=>{x=clamp(x);return x*x*(3-2*x);};
function envelope(t:number,points:readonly (readonly [number,number])[]){for(let i=1;i<points.length;i++)if(t<=points[i][0]){const [a,x]=points[i-1],[b,y]=points[i];return x+(y-x)*ease((t-a)/(b-a));}return points[points.length-1][1];}
export function synthResonantTransform(kind:ResonantTransformKind,rate:number){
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
