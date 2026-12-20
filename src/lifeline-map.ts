import {heightOverRoof,type Point,type ScenarioGround} from './map';

export const rally={x:-34,z:0},bridge={x:-15,z:0},contact={x:-25,z:0},hub={x:0,z:0};
export const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
export const channel=(z:number)=>bridge.x+Math.sign(z)*Math.max(0,Math.abs(z)-7)*(.21+.13*Math.cos(z*.19));
export const buildings=[
 // transit exchange and maintenance sheds
 [0,-6.6,7.8,3.4,4],[-32,-10,10,4,3.4],[-43,-10,8,4,2.6],
 [-53,12,8,5,3],[-35,15,9,4,2.6],[11,10,7,3,2.4],
 [18,10,5,3,1.8],[34,-13,12,5,3],[44,-12,6,3,2],
 [5,-24,8,5,3.3],[-44,-27,8,4,2],[30,27,12,5,2.5],
 // stacked freight
 [-26,8,5,2,1.4],[-26,10.6,5,2,2.8],[-40,9,5,2,1.4],
 [0,8,5,2,1.4],[6,8,5,2,1.4],[9,-9,5,2,2.8],[9,-12,5,2,1.4],
 [35,-7,5,2,1.4],[41,-7,5,2,1.4],[34,21,5,2,2.8],[29,21,4,2,1.4]
] as const;
const river=(x:number,z:number)=>Math.abs(x-channel(z))<4.65&&Math.abs(z)>2.65;
export const corridor:ScenarioGround={
 water:river,
 clear:(x,z)=>!(x>-43&&x<-24&&Math.abs(z-4.6)<1.4)&&!river(x,z)&&!buildings.some(([a,b,w,d])=>Math.abs(x-a)<w/2+.85&&Math.abs(z-b)<d/2+.85),
 altitude(x,z,base){
  let y=base;
  for(const [a,b,w,d,h] of buildings)y=Math.max(y,heightOverRoof(Math.abs(x-a)-w/2,Math.abs(z-b)-d/2,h+.65,base));
  for(const a of [-19,-11])y=Math.max(y,heightOverRoof(Math.abs(x-a),Math.abs(z+3.25),6.4,base));
  return y;
 }
};
