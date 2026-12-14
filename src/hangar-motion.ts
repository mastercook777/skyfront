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

// P31: track the nearest equivalent Z-X-Y Euler representation before
// applying display saturation. Never wrap the displacement from calibration.
const wrapDelta=(a:number,b:number)=>((a-b+180)%360+360)%360-180;
const near=(a:number,b:number)=>b+wrapDelta(a,b);
export function tiltResponse(x:number,y:number){
 const dead=(v:number)=>Math.sign(v)*Math.max(0,Math.abs(v)-1.2);
 const limit=(v:number,max:number)=>Math.max(-max,Math.min(max,v));
 return {x:limit(dead(x)*.24,5)||0,y:limit(dead(y)*.18,3)||0};
}
function screenDelta(beta:number,gamma:number,angle:number){
 const r=angle*Math.PI/180;
 return {x:gamma*Math.cos(r)+beta*Math.sin(r),y:-gamma*Math.sin(r)+beta*Math.cos(r)};
}
export function hubTilt(beta:number,gamma:number,baseBeta:number,baseGamma:number,angle:number,rotated:boolean){
 const p=screenDelta(wrapDelta(beta,baseBeta),wrapDelta(gamma,baseGamma),angle+(rotated?90:0));
 return tiltResponse(p.x,p.y);
}
export function continuousHubTilt(){
 let previous:{beta:number;gamma:number;angle:number}|null=null,x=0,y=0;
 const reset=()=>{previous=null;x=0;y=0;};
 return {reset,sample(beta:number,gamma:number,angle:number,rotated:boolean){
  const screen=((angle+(rotated?90:0))%360+360)%360;
  if(!Number.isFinite(beta)||!Number.isFinite(gamma))return tiltResponse(x,y);
  if(!previous){previous={beta,gamma,angle:screen};return tiltResponse(x,y);}
  // Alternate equivalent representation: alpha+180, 180-beta, gamma+180.
  // Select the branch closest to the previous pose, including beta wrap.
  const p=previous,a={beta:near(beta,p.beta),gamma:near(gamma,p.gamma)},b={beta:near(180-beta,p.beta),gamma:near(gamma+180,p.gamma)};
  const cost=(q:{beta:number;gamma:number})=>Math.hypot(q.beta-p.beta,q.gamma-p.gamma);
  const q=cost(b)<cost(a)?b:a;
  previous={...q,angle:screen};
  // A real display-axis change must not be mistaken for a sensor movement.
  // Keep current displacement and continue using the new screen basis.
  if(screen===p.angle){const d=screenDelta(q.beta-p.beta,q.gamma-p.gamma,screen);x+=d.x;y+=d.y;}
  return tiltResponse(x,y);
 }};
}

// Desktop pointer uses the same bounded optical pose as the calibrated sensor.
// A small central dead zone avoids motion when the cursor rests near center.
export function hubPointer(clientX:number,clientY:number,rect:{left:number;top:number;width:number;height:number}){
 if(!(rect.width>0&&rect.height>0)||!Number.isFinite(clientX)||!Number.isFinite(clientY))return {x:0,y:0};
 const axis=(v:number,max:number)=>Math.sign(v)*Math.min(1,Math.max(0,(Math.abs(v)-.04)/.96))*max||0;
 return {x:axis((clientX-rect.left)/rect.width*2-1,5),y:axis((clientY-rect.top)/rect.height*2-1,3)};
}
