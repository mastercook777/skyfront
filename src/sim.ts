export type Vec = {x:number;z:number};
export const defaults = {speed:18, acceleration:8, altitude:5, zoom:1, mechSpeed:8, damage:10, range:14};
export type Config = typeof defaults;
export type Pilot = Vec & {vx:number;vz:number;heading:number};
export const start = ():Pilot => ({x:-28,z:0,vx:0,vz:0,heading:Math.PI/2});
export function step(p:Pilot,input:Vec,c:Config,dt:number){
  const magnitude=Math.max(1,Math.hypot(input.x,input.z));
  const a=1-Math.exp(-c.acceleration*dt);
  p.vx+=(input.x/magnitude*c.speed-p.vx)*a;
  p.vz+=(input.z/magnitude*c.speed-p.vz)*a;
  p.x=Math.max(-47,Math.min(47,p.x+p.vx*dt));
  p.z=Math.max(-33,Math.min(33,p.z+p.vz*dt));
  if(Math.hypot(p.vx,p.vz)>.12){
    const target=Math.atan2(p.vx,p.vz);
    const delta=Math.atan2(Math.sin(target-p.heading),Math.cos(target-p.heading));
    p.heading+=delta*(1-Math.exp(-12*dt));
  }
}
