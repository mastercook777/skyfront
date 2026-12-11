import {clamp,ease,type AnimaticShot} from './sortie-timeline';
const mix=(a:number,b:number,p:number)=>p<=0?a:p>=1?b:a+(b-a)*p;
const bez=(a:number,b:number,c:number,d:number,p:number)=>a*(1-p)**3+3*b*(1-p)**2*p+3*c*(1-p)*p*p+d*p**3;
const deriv=(a:number,b:number,c:number,d:number,p:number)=>3*(b-a)*(1-p)**2+6*(c-b)*(1-p)*p+3*(d-c)*p*p;
export const RAID_HIT=25.10;
export const RAID_TAKEOFF=25.58;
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
 if(id==='ground'){const form=ease(p/.31),slash=clamp((p-.31)/.69);return {x:35+9*ease((p-.25)/.75),y:3.2*(1-ease(p/.34)),z:13,yaw:Math.PI/2,bank:0,pitch:0,form,melee:p>=.31?slash:-1};}
 return {x:44+8*e,y:25*e,z:13,yaw:Math.PI/2,bank:0,pitch:-.52*e,form:1-ease(p/.65),melee:-1};
}
export function raidCargo(id:RaidShot,p:number){
 const drop=id==='airlift',after=id==='ground'||id==='ascent',u=drop?p:after?1:0;
 return Array.from({length:3},(_,i)=>{
  const release=.08+i*.12,land=.48+i*.12,fall=clamp((u-release)/(land-release)),phase=u<release?'carried':u<land?'falling':'grounded';
  const landX=28.0+i*1.65,z=mix(13-(i-1)*1.1,13+(i-1)*2.45,ease(fall)),advance=after?(id==='ground'?p:1+p)*1.2:0;
  return {phase,fall,x:mix(29+6*release-.55,landX,ease(fall))+advance,y:(raidPose('airlift',release).y-1.05)*(1-fall*fall),z,landX,dust:clamp((u-land)/.16)};
 });
}
export function raidCamera(id:RaidShot,p:number){
 const hero=raidPose(id,p);
 const wide={x:-64,y:107,z:-86,tx:0,ty:0,tz:0,fov:49,fog:.004};
 const start={x:-52,y:68,z:-54,tx:-14,ty:5,tz:-3,fov:48,fog:.006};
 const end={x:6,y:32,z:-14,tx:30,ty:2,tz:13,fov:46,fog:.010};
 const local={x:12,y:20,z:-7,tx:38,ty:1.2,tz:13,fov:44,fog:.011};
 const finish={x:25,y:19,z:-4,tx:44,ty:1.8,tz:13,fov:43,fog:.011};
 const climb={x:35,y:40,z:-9,tx:51,ty:18,tz:13,fov:48,fog:.008};
 const blend=(a:typeof wide,b:typeof wide,q:number)=>({x:mix(a.x,b.x,q),y:mix(a.y,b.y,q),z:mix(a.z,b.z,q),tx:mix(a.tx,b.tx,q),ty:mix(a.ty,b.ty,q),tz:mix(a.tz,b.tz,q),fov:mix(a.fov,b.fov,q),fog:mix(a.fog,b.fog,q)});
 if(id==='descent')return blend(wide,start,ease((p-.5)/.5));
 if(id==='approach'){const r=blend(start,end,ease(p));const arc=p<=0||p>=1?0:Math.sin(Math.PI*p);return {...r,x:r.x+9*arc,tx:r.tx+9*arc,tz:r.tz-6*arc};}
 if(id==='airlift')return blend(end,local,ease(p));
 if(id==='ground')return blend(local,finish,ease(p));
 return blend(finish,climb,ease(p));
}
export function raidImpact(t:number,i:number){const age=t-RAID_HIT-i*.025;return {age,destroyed:age>=0,visible:age<.23,burst:age>=0&&age<.58?Math.sin(Math.PI*clamp(age/.58)):0};}
