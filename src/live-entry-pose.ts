import {BATTLE_BEAT,BATTLE_GO,BATTLE_END} from './battle-sortie-timeline';
import {FIELD_X,FIELD_Z} from './map';
import type {Pilot} from './sim';
export const DIVE_START=BATTLE_GO+10*BATTLE_BEAT;
export const LIVE_REVEAL=DIVE_START+2*BATTLE_BEAT;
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
// In-world staging is presentation only. End position/heading/camera exactly
// match normal gameplay; no pilot simulation, troop production or AI here.
export function liveEntryPose(t:number,spawn:Pilot,altitude:number,half:number,aspect:number,perspective:boolean){
 const p=clamp((t-LIVE_REVEAL)/(BATTLE_END-LIVE_REVEAL)),u=smooth(p),move=1-(1-p)**2.6;
 const end=gameplayView(spawn.x,spawn.z,half,aspect,perspective);
 if(p===1)return {p,half,camera:end,x:spawn.x,y:altitude,z:spawn.z,heading:spawn.heading,pitch:0,speed:0,cloud:0,hud:1};
 const startHalf=Math.max(half,Math.min(34,66/Math.max(.5,aspect)));
 const cameraHalf=mix(startHalf,half,u),d=startHalf/Math.tan(11*Math.PI/180),angle=67*Math.PI/180;
 const sx=spawn.x-16,sy=altitude+21,sz=spawn.z-5;
 const cx=mix(Math.max(-42,Math.min(-18,spawn.x+10)),end.cx,u),cz=mix(spawn.z-2,end.cz,u);
 const camera={cx,cz,x:mix(Math.max(-42,Math.min(-18,spawn.x+10)),end.x,u),y:mix(perspective?d*Math.sin(angle):92,end.y,u),z:mix(spawn.z-2+(perspective?d*Math.cos(angle):39),end.z,u)};
 return {p,half:cameraHalf,camera,x:mix(sx,spawn.x,move),y:mix(sy,altitude,move),z:mix(sz,spawn.z,move),heading:spawn.heading,pitch:.34*(1-u),speed:30*(1-p)**2,cloud:1-smooth((t-LIVE_REVEAL)/.76),hud:smooth((p-.76)/.24)};
}
