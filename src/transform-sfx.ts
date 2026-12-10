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
