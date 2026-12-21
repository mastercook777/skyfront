import {BATTLE_BEAT,BATTLE_GO,BATTLE_END} from './battle-sortie-timeline';
import {FIELD_X,FIELD_Z} from './map';
import type {Pilot} from './sim';
export const DIVE_START=BATTLE_GO+10*BATTLE_BEAT;
export const LIVE_REVEAL=DIVE_START+2*BATTLE_BEAT;
export const LIVE_END=BATTLE_END+1.55;
export const SCENERY_X=250,SCENERY_Z=220;
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const smooth=(n:number)=>{const u=clamp(n);return u*u*(3-2*u);};
const mix=(a:number,b:number,u:number)=>a+(b-a)*u;
export function gameplayView(x:number,z:number,half:number,aspect:number,perspective:boolean){
 const cx=Math.max(-Math.max(0,FIELD_X-half*aspect*.78),Math.min(Math.max(0,FIELD_X-half*aspect*.78),x));
 const cz=Math.max(-Math.max(0,FIELD_Z-half*1.12),Math.min(Math.max(0,FIELD_Z-half*1.12),z));
 const d=half/Math.tan(11*Math.PI/180),pitch=50*Math.PI/180;
 return {cx,cz,x:cx,y:perspective?d*Math.sin(pitch):65,z:cz+(perspective?d*Math.cos(pitch):48)};
}
// Wide oblique tracking shot, then exact native camera convergence.
export function entryCloudOpacity(t:number){return t<LIVE_REVEAL?smooth((t-(LIVE_REVEAL-.54))/.54):1-smooth((t-LIVE_REVEAL)/1.05);}
// Keep the last submitted sky frame visible until the real battlefield is already underneath it.
export function entrySkyOpacity(t:number){return 1-smooth((t-LIVE_REVEAL)/.55);}
export function entryFlightPose(t:number,spawn:Pilot,altitude:number){
 const duration=LIVE_END-LIVE_REVEAL,p=clamp((t-LIVE_REVEAL)/duration),r=1-p;
 if(p===1)return {p,x:spawn.x,y:altitude,z:spawn.z,heading:spawn.heading,pitch:0,bank:0,speed:0};
 // A shallow lateral arc carries real horizontal curvature; analytic tangent drives yaw/pitch.
 const x=spawn.x-64*r**1.85,y=altitude+47*r**2.65,z=spawn.z-13*r**2.25+15*Math.sin(Math.PI*p)**2*r;
 const vx=64*1.85*r**.85/duration,vy=-47*2.65*r**1.65/duration,vz=(13*2.25*r**1.25+15*(Math.PI*Math.sin(2*Math.PI*p)*r-Math.sin(Math.PI*p)**2))/duration;
 const yaw=Math.atan2(vx,vz),pathPitch=Math.atan2(-vy,Math.hypot(vx,vz)),settle=smooth((p-.62)/.38);
 // Cinematic airframe attitude is intentionally shallower than the steep travel
 // path: powered descent, not a nose-first plunge. Bank follows yaw curvature.
 const ax=-64*1.85*.85*r**(-.15)/duration**2;
 const az=(-13*2.25*1.25*r**.25+15*(2*Math.PI**2*Math.cos(2*Math.PI*p)*r-2*Math.PI*Math.sin(2*Math.PI*p)))/duration**2;
 const turn=(vz*ax-vx*az)/Math.max(1,vx*vx+vz*vz);
 const bank=Math.max(-.115,Math.min(.115,-turn*.38))*smooth(p/.12)*(1-settle);
 const pitch=Math.min(.40,pathPitch*.57)*(1-settle)-.035*Math.sin(Math.PI*settle);
 const delta=Math.atan2(Math.sin(spawn.heading-yaw),Math.cos(spawn.heading-yaw));
 return {p,x,y,z,heading:yaw+delta*settle,pitch,bank,speed:Math.hypot(vx,vy,vz)};
}
export function liveEntryPose(t:number,spawn:Pilot,altitude:number,half:number,aspect:number,perspective:boolean,centered=false){
 const flight=entryFlightPose(t,spawn,altitude),p=flight.p,end=gameplayView(spawn.x,spawn.z,half,aspect,perspective);
 if(centered){end.x+=spawn.x-end.cx;end.z+=spawn.z-end.cz;end.cx=spawn.x;end.cz=spawn.z;}
 if(p===1)return {...flight,half,fov:22,camera:{...end,ty:0},cloud:0,hud:1};
 const u=smooth((p-.24)/.76),earlyHalf=Math.max(half,Math.min(36,70/Math.max(.5,aspect)));
 const early={cx:flight.x+19,cz:flight.z+3,x:flight.x-24,y:flight.y+49,z:flight.z+43,ty:flight.y*.23};
 const camera={cx:mix(early.cx,end.cx,u),cz:mix(early.cz,end.cz,u),x:mix(early.x,end.x,u),y:mix(early.y,end.y,u),z:mix(early.z,end.z,u),ty:mix(early.ty,0,u)};
 return {...flight,half:mix(earlyHalf,half,u),fov:mix(43,22,u),camera,cloud:entryCloudOpacity(t),hud:smooth((p-.82)/.18)};
}

// Red Span starts on the western shelf. Track the aircraft in its own
// coordinate system, then settle on the same optical axis as flight.
export function valleyFlight(t:number,spawn:Pilot,altitude:number){
 const f=entryFlightPose(t,spawn,altitude),scale=.48;
 return {...f,x:mix(spawn.x,f.x,scale),y:mix(altitude,f.y,scale),z:mix(spawn.z,f.z,scale),speed:f.speed*scale};
}
export function valleyEntry(t:number,spawn:Pilot,altitude:number,half:number,view:{x:number;y:number;z:number}){
 const f=valleyFlight(t,spawn,altitude),u=smooth((f.p-.08)/.92);
 const d=half/Math.tan(11*Math.PI/180),pitch=50*Math.PI/180;
 const cx=mix(f.x+7,view.x,u),cz=mix(f.z+1,view.z,u),ty=mix(f.y-7,view.y,u);
 const camera={cx,cz,ty,x:cx-19*(1-u),y:ty+mix(43,d*Math.sin(pitch),u),z:cz+mix(32,d*Math.cos(pitch),u)};
 return {...f,half,fov:mix(38,22,u),camera,hud:smooth((f.p-.82)/.18)};
}

// The cloud cut hides the change of world axes. Keep the same upper-left
// silhouette, then separate into the two real spawn lanes before leveling.
export function wingEntryPose(t:number,lead:Pilot,wing:Pilot,altitude:number){
 const f=entryFlightPose(t,wing,altitude),p=f.p
 if(p===1)return f
 const u=smooth((p-.07)/.62),settle=smooth((p-.39)/.61)
 const x=f.x-12*(1-settle)
 const z=f.z+(lead.z-wing.z-7)*(1-u)
 const y=f.y+4.5*(1-u)
 return {...f,x,y,z,bank:f.bank+.065*Math.sin(u*Math.PI)}
}
