// Independent synthesis guided by aggregate footfall reference bands.
// No source PCM, spectral phase or recordings included.
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
function band(input:Float32Array,rate:number,hz:number,q:number){
 const w=2*Math.PI*hz/rate,alpha=Math.sin(w)/(2*q),d=1+alpha,b=alpha/d,a1=-2*Math.cos(w)/d,a2=(1-alpha)/d;
 let x1=0,x2=0,y1=0,y2=0,z1=0,z2=0,sum=0;const out=new Float32Array(input.length);
 for(let i=0;i<input.length;i++){const x=input[i],y=b*(x-x2)-a1*y1-a2*y2,z=b*(y-y2)-a1*z1-a2*z2;x2=x1;x1=x;y2=y1;y1=y;z2=z1;z1=z;out[i]=z;sum+=z*z;}
 const gain=1/Math.max(.00001,Math.sqrt(sum/out.length));for(let i=0;i<out.length;i++)out[i]*=gain;return out;
}
export function synthMechStep(rate:number,hard=false){
 const duration=hard?.68:.62,n=new Float32Array(Math.ceil(rate*duration)),n2=new Float32Array(n.length);let seed=hard?0x8a739:0x72c19;
 for(let i=0;i<n.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;n[i]=seed/2147483648-1;seed=(Math.imul(seed,1664525)+1013904223)>>>0;n2[i]=seed/2147483648-1;}
 const bass=band(n,rate,110,1.6),body=band(n2,rate,175,2),knock=band(n,rate,390,2),mid=band(n2,rate,1770,2.6),metal=band(n,rate,2130,3.2),ring=band(n2,rate,3260,4),grit=band(n,rate,66,1.1);
 const out=new Float32Array(n.length);let phase=0,peak=0;
 for(let i=0;i<out.length;i++){
  const t=i/rate,attack=clamp(t/.006),tail=clamp((duration-t)/.075);
  const hit=Math.exp(-t/.043),weight=clamp(t/.035)*Math.exp(-Math.max(0,t-.035)/.12),settle=clamp((t-.025)/.08)*Math.exp(-Math.max(0,t-.12)/.105);
  const tremor=.80+.20*Math.tanh(grit[i]);phase+=2*Math.PI*(85+65*Math.exp(-t/.085))/rate;
  const low=(bass[i]*.41+body[i]*.34+.23*Math.sin(phase))*weight+knock[i]*.17*hit;
  const chassis=(mid[i]*.25+metal[i]*.28+ring[i]*(hard?.24:.18))*settle*tremor;
  const transient=(knock[i]*.17+metal[i]*(hard?.15:.09))*hit;
  const residual=body[i]*.065*Math.exp(-t/.23)+ring[i]*(hard?.052:.035)*clamp(t/.08)*Math.exp(-t/.20);
  const v=Math.tanh((low+chassis+transient+residual)*1.15)*attack*tail;out[i]=v;peak=Math.max(peak,Math.abs(v));
 }
 const gain=.82/Math.max(peak,.001);for(let i=0;i<out.length;i++)out[i]*=gain;out[0]=out[out.length-1]=0;return out;
}
