import {clamp,ease,RAID_DROP_START,RAID_GROUND_START,RAID_ASCENT_START,RAID_MISSILES_START,ASCENT_HANDOFF,type AnimaticShot} from './sortie-timeline';
const mix=(a:number,b:number,p:number)=>p<=0?a:p>=1?b:a+(b-a)*p;
const bez=(a:number,b:number,c:number,d:number,p:number)=>a*(1-p)**3+3*b*(1-p)**2*p+3*c*(1-p)*p*p+d*p**3;
const deriv=(a:number,b:number,c:number,d:number,p:number)=>3*(b-a)*(1-p)**2+6*(c-b)*(1-p)*p+3*(d-c)*p*p;
export const RAID_HIT=24.56352;
export const RAID_SWING_START=RAID_HIT-.23;
export const RAID_SWING_END=RAID_SWING_START+.72;
export const RAID_TAKEOFF=RAID_ASCENT_START;
export const RAID_LIFT_X=38.65;
export function raidGroundSpeed(t:number){return 4.8*ease((t-RAID_GROUND_START-.48)/.28)*(1-ease((t-RAID_HIT+.12)/.20));}
export const RAID_TARGETS=[{x:41.2,z:10.8},{x:42.0,z:13},{x:41.2,z:15.2}] as const;
type RaidShot='descent'|'approach'|'airlift'|'ground'|'ascent';
export const isRaidShot=(id:AnimaticShot):id is RaidShot=>['descent','approach','airlift','ground','ascent'].includes(id);
export const RAID_REVEAL_START=(18.61817+20.31690)/2;
export const RAID_APPROACH_START=20.31690;
const APPROACH_DURATION=RAID_DROP_START-RAID_APPROACH_START,DESCENT_DURATION=RAID_APPROACH_START-RAID_REVEAL_START,AIRLIFT_DURATION=RAID_GROUND_START-RAID_DROP_START;
type XYZ={x:number;y:number;z:number};
const vEnd=12/AIRLIFT_DURATION; // distance integral: 6 units, velocity falls to zero
const a0={x:-23,y:20,z:-7},a1={x:-3,y:17,z:-11},a2={x:29-vEnd*APPROACH_DURATION/3,y:5.5,z:13},a3={x:29,y:5.5,z:13};
const d0={x:-52,y:36,z:0},d1={x:-52+32*DESCENT_DURATION/3,y:36-27*DESCENT_DURATION/3,z:-4*DESCENT_DURATION/3},d3=a0;
const d2={x:d3.x-(a1.x-a0.x)*DESCENT_DURATION/APPROACH_DURATION,y:d3.y-(a1.y-a0.y)*DESCENT_DURATION/APPROACH_DURATION,z:d3.z-(a1.z-a0.z)*DESCENT_DURATION/APPROACH_DURATION};
function curve(a:XYZ,b:XYZ,c:XYZ,d:XYZ,p:number,dt:number){
 const x=bez(a.x,b.x,c.x,d.x,p),y=bez(a.y,b.y,c.y,d.y,p),z=bez(a.z,b.z,c.z,d.z,p);
 const vx=deriv(a.x,b.x,c.x,d.x,p)/dt,vy=deriv(a.y,b.y,c.y,d.y,p)/dt,vz=deriv(a.z,b.z,c.z,d.z,p)/dt;
 return {x,y,z,vx,vy,vz,speed:Math.hypot(vx,vy,vz),yaw:Math.atan2(vx,vz),pitch:Math.atan2(-vy,Math.hypot(vx,vz))};
}
export function entryFlight(t:number){
 if(t<RAID_REVEAL_START){const q=curve(d0,d1,d2,d3,0,DESCENT_DURATION),age=t-RAID_REVEAL_START;return {...q,x:q.x+q.vx*age,y:q.y+q.vy*age,z:q.z+q.vz*age,bank:0};}
 if(t<RAID_APPROACH_START){const p=clamp((t-RAID_REVEAL_START)/DESCENT_DURATION),q=curve(d0,d1,d2,d3,p,DESCENT_DURATION);return {...q,bank:-.20*ease(p)};}
 if(t<RAID_DROP_START){const p=clamp((t-RAID_APPROACH_START)/APPROACH_DURATION),q=curve(a0,a1,a2,a3,p,APPROACH_DURATION);return {...q,bank:-.20*(1-ease(p))-.28*Math.sin(Math.PI*p)};}
 const p=clamp((t-RAID_DROP_START)/AIRLIFT_DURATION),u=clamp((p-.26)/.74),vy=-2.3*6*u*(1-u)/(.74*AIRLIFT_DURATION),vx=vEnd*(1-p);
 // The carrier first levels and brakes during the actual releases. Vertical
 // settling later uses its lift authority, not a nose-down flight attitude.
 return {x:29+6*(2*p-p*p),y:5.5-2.3*ease(u),z:13,vx,vy,vz:0,speed:Math.hypot(vx,vy),yaw:Math.PI/2,pitch:-.065*Math.sin(Math.PI*p),bank:0};
}
// OP-only throttle: velocity-driven deceleration and a powered climb override,
// independently of the capped live aircraft plume formula.
export function raidThrottle(id:RaidShot,p:number){
 const t=id==='descent'?mix(18.61817,RAID_APPROACH_START,p):id==='approach'?mix(RAID_APPROACH_START,RAID_DROP_START,p):mix(RAID_DROP_START,RAID_GROUND_START,p);
 if(id==='descent'||id==='approach'||id==='airlift'){const speed=entryFlight(t).speed;return .12+.79*ease((speed-4)/36);}
 if(id==='ground')return .12*(1-ease(p/.20));
 return .12+.88*ease(p/.13)*(1-.14*ease((p-.48)/.20));
}
export function raidPose(id:RaidShot,p:number){
 p=clamp(p);const e=ease(p);
 if(id==='descent')return {...entryFlight(mix(RAID_REVEAL_START,RAID_APPROACH_START,clamp((p-.5)/.5))),form:0,melee:-1};
 if(id==='approach')return {...entryFlight(mix(RAID_APPROACH_START,RAID_DROP_START,p)),form:0,melee:-1};
 if(id==='airlift')return {...entryFlight(mix(RAID_DROP_START,RAID_GROUND_START,p)),form:0,melee:-1};
 if(id==='ground'){const t=mix(RAID_GROUND_START,RAID_ASCENT_START,p),age=t-RAID_GROUND_START,form=ease(age/.50),slash=clamp((t-RAID_SWING_START)/.72);const x=t<=RAID_HIT?35+3.2*ease((age-.50)/(RAID_HIT-RAID_GROUND_START-.50)):mix(38.2,RAID_LIFT_X,ease((t-RAID_HIT)/.18));return {x,y:3.2*(1-ease(age/.58)),z:13,yaw:Math.PI/2,bank:0,pitch:0,form,melee:t>=RAID_SWING_START?slash:-1};}
 const t=mix(RAID_ASCENT_START,RAID_MISSILES_START,p),lift=ease(p/.16),rise=p<=0?0:p>=1?1:p*p*(2-p);return {x:RAID_LIFT_X+42*rise,y:48*rise,z:13,yaw:Math.PI/2,bank:0,pitch:-.85*ease(p/.52),form:1-ease((p-.06)/.46),melee:t<RAID_SWING_END?clamp((t-RAID_SWING_START)/.72):-1,thrust:lift};
}
const DROP_DURATION=RAID_GROUND_START-RAID_DROP_START;
export const RAID_SUPPORT_TARGETS=[{x:18,z:0},{x:19,z:8},{x:21,z:28}] as const;
export function cargoClock(id:RaidShot,p:number){
 return id==='airlift'?mix(RAID_DROP_START,RAID_GROUND_START,p):id==='ground'?mix(RAID_GROUND_START,RAID_ASCENT_START,p):id==='ascent'?mix(RAID_ASCENT_START,RAID_MISSILES_START,p):RAID_DROP_START;
}
export function raidCargo(id:RaidShot,p:number){
 const t=cargoClock(id,clamp(p)),u=clamp((t-RAID_DROP_START)/DROP_DURATION);
 return Array.from({length:3},(_,i)=>{
  const release=.035+i*.105,land=.49+i*.105,fall=clamp((u-release)/(land-release)),phase=u<release?'carried':u<land?'falling':'grounded';
  const landX=28+i*1.65,landZ=13+(i-1)*2.45,age=Math.max(0,t-(RAID_DROP_START+land*DROP_DURATION));
  const progress=1-Math.exp(-age*.72),dx=[-9,-7,-6][i],dz=[-5.5,4.0,10][i];
  const carrier=raidPose('airlift',release),x=mix(carrier.x-.55*Math.cos(carrier.pitch)-1.05*Math.sin(carrier.pitch),landX,ease(fall))+dx*progress,z=mix(13-(i-1)*1.1,landZ,ease(fall))+dz*progress;
  const yaw=phase==='grounded'?Math.PI/2+Math.atan2(Math.sin(Math.atan2(dx,dz)-Math.PI/2),Math.cos(Math.atan2(dx,dz)-Math.PI/2))*ease(age/.20):Math.PI/2;
  const target=RAID_SUPPORT_TARGETS[i],fireAge=age-.12-i*.045,period=[.48,.22,.62][i],cycle=fireAge>=0?fireAge%period:0,fire=phase==='grounded'&&fireAge>=0;
  return {phase,fall,x,y:(carrier.y-1.05*Math.cos(carrier.pitch)+.55*Math.sin(carrier.pitch))*(1-fall*fall),z,landX,landZ,dust:clamp(age/.22),age,travel:Math.hypot(dx,dz)*progress,yaw,target,fire,cycle,period};
 });
}
export function raidCamera(id:RaidShot,p:number){
 const hero=raidPose(id,p);
 const wide={x:-64,y:107,z:-86,tx:0,ty:0,tz:0,fov:49,fog:.004};
 const start={x:-52,y:68,z:-54,tx:-14,ty:5,tz:-3,fov:48,fog:.006};
 const end={x:6,y:32,z:-14,tx:30,ty:2,tz:13,fov:46,fog:.010};
 const local={x:12,y:20,z:-7,tx:38,ty:1.2,tz:13,fov:44,fog:.011};
 const finish={x:20,y:19,z:-4,tx:RAID_LIFT_X,ty:1.8,tz:13,fov:43,fog:.011};
 const lag=1-ease(p/ASCENT_HANDOFF),climb={x:hero.x-20-7*lag,y:hero.y+8-3*lag,z:hero.z+13+5*lag,tx:hero.x+3,ty:hero.y+2,tz:hero.z,fov:48,fog:.008};
 const blend=(a:typeof wide,b:typeof wide,q:number)=>({x:mix(a.x,b.x,q),y:mix(a.y,b.y,q),z:mix(a.z,b.z,q),tx:mix(a.tx,b.tx,q),ty:mix(a.ty,b.ty,q),tz:mix(a.tz,b.tz,q),fov:mix(a.fov,b.fov,q),fog:mix(a.fog,b.fog,q)});
 // Shared nonzero tangents remove the camera's stop/start at the reveal,
 // approach and delivery boundaries. Preserve exact established endpoints.
 const keys=['x','y','z','tx','ty','tz','fov','fog'] as const;
 const tangent=(a:typeof wide,b:typeof wide,c:typeof wide,d1:number,d2:number,k:typeof keys[number])=>{const u=(b[k]-a[k])/d1,v=(c[k]-b[k])/d2;return u*v>0?2*u*v/(u+v):0;};
 const leg=(a:typeof wide,b:typeof wide,u:number,dt:number,m0:(k:typeof keys[number])=>number,m1:(k:typeof keys[number])=>number)=>{if(u<=0)return a;if(u>=1)return b;const out={...a};for(const k of keys)out[k]=bez(a[k],a[k]+m0(k)*dt/3,b[k]-m1(k)*dt/3,b[k],u);return out;};
 const m1=(k:typeof keys[number])=>tangent(wide,start,end,DESCENT_DURATION,APPROACH_DURATION,k);
 const m2=(k:typeof keys[number])=>tangent(start,end,local,APPROACH_DURATION,AIRLIFT_DURATION,k);
 if(id==='descent')return leg(wide,start,clamp((p-.5)/.5),DESCENT_DURATION,k=>(start[k]-wide[k])/DESCENT_DURATION,m1);
 if(id==='approach')return leg(start,end,p,APPROACH_DURATION,m1,m2);
 if(id==='airlift')return leg(end,local,p,AIRLIFT_DURATION,m2,()=>0);
 if(id==='ground')return blend(local,finish,ease(p));
 return blend(finish,climb,ease(p/.43));
}
export function raidImpact(t:number,i:number){const age=t-RAID_HIT-(2-i)*.025;return {age,destroyed:age>=0,visible:age<.23,burst:age>=0&&age<.58?Math.sin(Math.PI*clamp(age/.58)):0};}

// The ground flight direction (+X) maps into sky coordinates (+Z). At the
// cloud crossing copy the camera's exact hero-relative frame, not a new shot.
export function ascentSkyPose(p:number){
 const u=clamp((p-ASCENT_HANDOFF)/(1-ASCENT_HANDOFF)),s=ease(u),hero=raidPose('ascent',ASCENT_HANDOFF),camera=raidCamera('ascent',ASCENT_HANDOFF);
 const x=0,y=mix(2,5,u),z=mix(-8,0,u),pitch=mix(hero.pitch,-.08,s);
 return {x,y,z,pitch,bank:0,side:mix(-(camera.z-hero.z),-13,s),height:mix(camera.y-hero.y,5,s),back:mix(camera.x-hero.x,-20,s),lookX:mix(-(camera.tz-hero.z),0,s),lookY:mix(camera.ty-hero.y,0,s),lookZ:mix(camera.tx-hero.x,16,s),fov:mix(camera.fov,50,s)};
}
