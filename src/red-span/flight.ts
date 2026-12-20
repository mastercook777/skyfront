import {ground,clamp,sites,cable,reach,step,viaductHeight} from './land';
import {blocks} from './kit';
export type Control={turn:number;forward:number;lift:number;boost:boolean};
export function departure(index=0){
 const site=sites[index], [x,y,z]=site.from;
 return {x:+x,y:+y,z:+z,yaw:Math.atan2(site.x-x,z-site.z),speed:0,bank:0,pitch:0,vy:0,turn:0,edge:false}
}
export type Ship=ReturnType<typeof departure>;
export const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
function floor(x:number,z:number,y:number){
 let h=Math.max(0,ground(x,z))+14;
 const ax=Math.abs(x),az=Math.abs(z);
 if(az<18&&ax<232){
  if(y>49||ax>105)h=Math.max(h,Math.abs(ax-120)<14?176:cable(ax)+10);
 }
 if(Math.abs(x+455)<15&&z<0&&z>-324&&Math.abs(z+160)>26)h=Math.max(h,viaductHeight(z)+19);
 for(const b of blocks)if(Math.abs(x-b.x)<b.r+7&&Math.abs(z-b.z)<b.d+6)h=Math.max(h,b.y+9);
 return h
}
export function advance(p:Ship,c:Control,dt:number){
 const range=Math.hypot(p.x,p.z),inside=Math.atan2(-p.x,p.z);
 const ease=(v:number,t:number,rate:number)=>v+(t-v)*(1-Math.exp(-dt*rate));
 const outward=-Math.cos(inside-p.yaw);
 if(range>reach-18-.72*p.speed&&outward>.04&&p.speed>6)p.edge=true;
 if(outward<-.82||range<reach-90)p.edge=false;
 const turn=p.edge?clamp(wrap(inside-p.yaw)*1.6,-1,1):c.turn;
 p.turn=ease(p.turn,turn,7);
 p.yaw=wrap(p.yaw+p.turn*dt*(1.68-.46*step(0,70,p.speed)));
 p.bank=ease(p.bank,p.turn*(.12+.68*step(0,47,p.speed)),5);
 const target=clamp(c.forward)*(c.boost?88:53);
 p.speed=ease(p.speed,p.edge?32:target,c.forward<0?5:target>p.speed?1.35:1.95);
 const sx=Math.sin(p.yaw),sz=-Math.cos(p.yaw),d=p.speed*dt;
 p.x+=sx*d;p.z+=sz*d;
 const moved=Math.hypot(p.x,p.z);
 if(moved>reach){const f=reach/moved;p.x*=f;p.z*=f}
 // Predict the climb, then ease back to level. Below the centre span keep
 // the underpass open instead of snapping every low pass to the cable.
 let ahead=floor(p.x,p.z,p.y),safe=ahead;
 for(let i=1;i<=22;i++){
  const offset=p.speed*i*.07;
  ahead=Math.max(ahead,floor(p.x+sx*offset,p.z+sz*offset,p.y)-offset*.24)
 }
 const need=Math.max(0,ahead-p.y);
 p.vy=ease(p.vy,Math.max(c.lift*44,need>0?Math.min(117,need*5.6):-52),6);
 const under=p.y<=49&&Math.abs(p.z)<23&&Math.abs(p.x)<=105;
 p.y=clamp(p.y+dt*p.vy,safe,under?49:418);
 if((p.y===safe&&p.vy<0)||p.y>=418||under&&p.y===49)p.vy=0;
 p.pitch=ease(p.pitch,clamp(p.vy*.006,-.25,.32),5);
}
