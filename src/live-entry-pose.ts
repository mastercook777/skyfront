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
 const yaw=Math.atan2(vx,vz),pitch=Math.atan2(-vy,Math.hypot(vx,vz)),settle=smooth((p-.73)/.27);
 return {p,x,y,z,heading:mix(yaw,spawn.heading,settle),pitch:pitch*(1-settle)-.085*Math.sin(Math.PI*settle),bank:-.29*Math.sin(Math.PI*p)*Math.cos(Math.PI*p-.25),speed:Math.hypot(vx,vy,vz)};
}
export function liveEntryPose(t:number,spawn:Pilot,altitude:number,half:number,aspect:number,perspective:boolean){
 const flight=entryFlightPose(t,spawn,altitude),p=flight.p,end=gameplayView(spawn.x,spawn.z,half,aspect,perspective);
 if(p===1)return {...flight,half,fov:22,camera:{...end,ty:0},cloud:0,hud:1};
 const u=smooth((p-.24)/.76),earlyHalf=Math.max(half,Math.min(36,70/Math.max(.5,aspect)));
 const early={cx:flight.x+19,cz:flight.z+3,x:flight.x-24,y:flight.y+49,z:flight.z+43,ty:flight.y*.23};
 const camera={cx:mix(early.cx,end.cx,u),cz:mix(early.cz,end.cz,u),x:mix(early.x,end.x,u),y:mix(early.y,end.y,u),z:mix(early.z,end.z,u),ty:mix(early.ty,0,u)};
 return {...flight,half:mix(earlyHalf,half,u),fov:mix(43,22,u),camera,cloud:entryCloudOpacity(t),hud:smooth((p-.88)/.12)};
}
