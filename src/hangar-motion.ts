// Deterministic stop-and-go motion, independent of render cadence.
// A quarter of each traversal ramps velocity at either end. The integrated
// profile preserves exact endpoints and is continuous in position and speed.
export function transitProfile(t:number){
 const p=Math.max(0,Math.min(1,t)),r=.25,n=1-r;
 const integral=(u:number)=>u*u*u-.5*u*u*u*u;
 const ease=(u:number)=>u*u*(3-2*u);
 if(p<r){const u=p/r;return {progress:r*integral(u)/n,velocity:ease(u)};}
 if(p>1-r){const u=(1-p)/r;return {progress:1-r*integral(u)/n,velocity:ease(u)};}
 return {progress:(p-r*.5)/n,velocity:1};
}
export function transitSample(length:number,speed:number,hold:number,phase:number,time:number){
 // speed is the cruise speed, not an average which would over-speed the actors.
 const travel=length/(speed*.75),half=travel+hold,period=2*half;
 const q=((time+phase)%period+period)%period,reverse=q>=half,u=reverse?q-half:q;
 const active=u<travel,profile=transitProfile(u/travel);
 return {...profile,reverse,active,distance:length*(reverse?1-profile.progress:profile.progress),
  stride:profile.progress*length/.64*Math.PI*2};
}
// Crew are authored facing +Z; the service trolley is authored along +X.
export function trolleyYaw(dx:number,dz:number){return Math.atan2(dx,dz)-Math.PI/2;}
