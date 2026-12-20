import {clamp,mix} from './land';

// Bake once at deployment. A slope-limited upper envelope anticipates obstacles
// in EVERY direction, including a sideways pass or reversal over a tower.
export function clearance(sample:(x:number,z:number)=>number){
 const left=-184,top=-120,w=514,h=482,n=w*h,grade=.34,diagonal=grade*Math.SQRT2;
 const a=new Float32Array(n),b=new Float32Array(n);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++)a[j*w+i]=sample(left+i*.5,top+j*.5);
 for(const s of [1,-1]){
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const k=s>0?j*w+i:n-1-j*w-i;
   if(i)a[k]=Math.max(a[k],a[k-s]-grade);
   if(j){
    const p=k-s*w;
    a[k]=Math.max(a[k],a[p]-grade,i?a[p-s]-diagonal:-Infinity,i<w-1?a[p+s]-diagonal:-Infinity);
   }
  }
 }
 // Round crests and valleys, with headroom for the filter and the wings.
 for(let pass=0;pass<3;pass++){
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   let sum=0;
   for(let r=-4;r<=4;r++)sum+=a[j*w+clamp(i+r,0,w-1)];
   b[j*w+i]=sum/9;
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   let sum=0;
   for(let r=-4;r<=4;r++)sum+=b[clamp(j+r,0,h-1)*w+i];
   a[j*w+i]=sum/9;
  }
 }
 return (x:number,z:number,base:number)=>{
  const u=clamp((x-left)*2,0,w-1.001),v=clamp((z-top)*2,0,h-1.001);
  const i=Math.floor(u),j=Math.floor(v),p=i+j*w;
  return mix(mix(a[p],a[p+1],u-i),mix(a[p+w],a[p+w+1],u-i),v-j)+base;
 };
}

// Follow the actual interpolated rig. The ground below can jump from the
// river to a bridge deck in one frame. Never apply that jump to the eye.
export class FlightFocus{
 private y=NaN;
 private v=0;
 reset(){this.y=NaN;this.v=0;}
 update(altitude:number,form:number,dt:number){
  const target=altitude-5*(1-form);
  if(!Number.isFinite(this.y)){this.y=target;return target;}
  const t=Math.min(.1,dt),omega=10,decay=Math.exp(-omega*t);
  const gap=this.y-target,delta=(this.v+omega*gap)*t;
  this.y=target+(gap+delta)*decay;
  this.v=(this.v-omega*delta)*decay;
  return this.y;
 }
}
