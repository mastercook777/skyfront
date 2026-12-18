import {LIMIT_X,LIMIT_Z,HQ_X} from './map';
export type Vec = {x:number;z:number};
export const defaults = {speed:18, acceleration:8, altitude:5, zoom:1, mechSpeed:12, damage:10, range:14};
export type Config = typeof defaults;
export type Pilot = Vec & {vx:number;vz:number;heading:number};
export const start = ():Pilot => ({x:-HQ_X+13,z:0,vx:0,vz:0,heading:Math.PI/2});
export function step(p:Pilot,input:Vec,c:Config,dt:number,facing?:number,limitX=LIMIT_X,limitZ=LIMIT_Z){
  const magnitude=Math.max(1,Math.hypot(input.x,input.z));
  const a=1-Math.exp(-c.acceleration*dt);
  p.vx+=(input.x/magnitude*c.speed-p.vx)*a;
  p.vz+=(input.z/magnitude*c.speed-p.vz)*a;
  p.x=Math.max(-limitX,Math.min(limitX,p.x+p.vx*dt));
  p.z=Math.max(-limitZ,Math.min(limitZ,p.z+p.vz*dt));
  if(Math.hypot(p.vx,p.vz)>.12){
    const target=facing??Math.atan2(p.vx,p.vz);
    const delta=Math.atan2(Math.sin(target-p.heading),Math.cos(target-p.heading));
    p.heading+=delta*(1-Math.exp(-12*dt));
  }
}

export const PILOT_TICK=1/60;
// Render the interval between completed simulation states; never extrapolate.
export class PilotPresentation{
 private previous:Pilot;readonly visual:Pilot;
 constructor(p:Pilot){this.previous={...p};this.visual={...p};}
 reset(p:Pilot){Object.assign(this.previous,p);Object.assign(this.visual,p);}
 beforeStep(p:Pilot){Object.assign(this.previous,p);}
 sample(p:Pilot,remainder:number){const t=Math.max(0,Math.min(1,remainder/PILOT_TICK)),a=this.previous,v=this.visual;
 v.x=a.x+(p.x-a.x)*t;v.z=a.z+(p.z-a.z)*t;v.vx=a.vx+(p.vx-a.vx)*t;v.vz=a.vz+(p.vz-a.vz)*t;
 v.heading=a.heading+Math.atan2(Math.sin(p.heading-a.heading),Math.cos(p.heading-a.heading))*t;return v;}
}
