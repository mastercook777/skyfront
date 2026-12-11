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
function path(p:number){
 const x=bez(-23,-3,12,29,p),z=bez(-7,-11,13,13,p);
 const dx=deriv(-23,-3,12,29,p),dz=deriv(-7,-11,13,13,p);
 return {x,z,y:bez(20,20,9,5.5,p),yaw:Math.atan2(dx,dz),bank:-.38*Math.sin(Math.PI*p),pitch:.12*Math.sin(Math.PI*p)};
}
export function raidPose(id:RaidShot,p:number){
 p=clamp(p);const e=ease(p);
 if(id==='descent'){const d=ease((p-.5)/.5);return {x:mix(-52,-23,d),y:mix(36,20,d),z:mix(0,-7,d),yaw:Math.atan2(20,-4),bank:-.10*Math.sin(Math.PI*d),pitch:.68*(1-d),form:0,melee:-1};}
 if(id==='approach')return {...path(p),form:0,melee:-1};
 if(id==='airlift')return {x:29+6*p,y:5.5-2.3*ease(p/.86),z:13,yaw:Math.PI/2,bank:.10*Math.sin(Math.PI*p),pitch:0,form:0,melee:-1};
 if(id==='ground'){const t=mix(RAID_GROUND_START,RAID_ASCENT_START,p),age=t-RAID_GROUND_START,form=ease(age/.50),slash=clamp((t-RAID_SWING_START)/.72);const x=t<=RAID_HIT?35+3.2*ease((age-.50)/(RAID_HIT-RAID_GROUND_START-.50)):mix(38.2,RAID_LIFT_X,ease((t-RAID_HIT)/.18));return {x,y:3.2*(1-ease(age/.58)),z:13,yaw:Math.PI/2,bank:0,pitch:0,form,melee:t>=RAID_SWING_START?slash:-1};}
 const t=mix(RAID_ASCENT_START,RAID_MISSILES_START,p),lift=ease(p/.16),rise=p<=0?0:p>=1?1:p*p*(2-p);return {x:RAID_LIFT_X+13*rise,y:48*rise,z:13,yaw:Math.PI/2,bank:0,pitch:-.65*ease(p/.65),form:1-ease((p-.06)/.46),melee:t<RAID_SWING_END?clamp((t-RAID_SWING_START)/.72):-1,thrust:lift};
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
  const x=mix(29+6*release-.55,landX,ease(fall))+dx*progress,z=mix(13-(i-1)*1.1,landZ,ease(fall))+dz*progress;
  const yaw=phase==='grounded'?Math.PI/2+Math.atan2(Math.sin(Math.atan2(dx,dz)-Math.PI/2),Math.cos(Math.atan2(dx,dz)-Math.PI/2))*ease(age/.20):Math.PI/2;
  const target=RAID_SUPPORT_TARGETS[i],fireAge=age-.12-i*.045,period=[.48,.22,.62][i],cycle=fireAge>=0?fireAge%period:0,fire=phase==='grounded'&&fireAge>=0;
  return {phase,fall,x,y:(raidPose('airlift',release).y-1.05)*(1-fall*fall),z,landX,landZ,dust:clamp(age/.22),age,travel:Math.hypot(dx,dz)*progress,yaw,target,fire,cycle,period};
 });
}
export function raidCamera(id:RaidShot,p:number){
 const hero=raidPose(id,p);
 const wide={x:-64,y:107,z:-86,tx:0,ty:0,tz:0,fov:49,fog:.004};
 const start={x:-52,y:68,z:-54,tx:-14,ty:5,tz:-3,fov:48,fog:.006};
 const end={x:6,y:32,z:-14,tx:30,ty:2,tz:13,fov:46,fog:.010};
 const local={x:12,y:20,z:-7,tx:38,ty:1.2,tz:13,fov:44,fog:.011};
 const finish={x:20,y:19,z:-4,tx:RAID_LIFT_X,ty:1.8,tz:13,fov:43,fog:.011};
 const climb={x:hero.x-20,y:hero.y+8,z:hero.z+13,tx:hero.x+3,ty:hero.y+2,tz:hero.z,fov:48,fog:.008};
 const blend=(a:typeof wide,b:typeof wide,q:number)=>({x:mix(a.x,b.x,q),y:mix(a.y,b.y,q),z:mix(a.z,b.z,q),tx:mix(a.tx,b.tx,q),ty:mix(a.ty,b.ty,q),tz:mix(a.tz,b.tz,q),fov:mix(a.fov,b.fov,q),fog:mix(a.fog,b.fog,q)});
 if(id==='descent')return blend(wide,start,ease((p-.5)/.5));
 if(id==='approach'){const r=blend(start,end,ease(p));const arc=p<=0||p>=1?0:Math.sin(Math.PI*p);return {...r,x:r.x+9*arc,tx:r.tx+9*arc,tz:r.tz-6*arc};}
 if(id==='airlift')return blend(end,local,ease(p));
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
