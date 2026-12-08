export const POST_X=0;
export const LANES=[-23,0,23] as const;
export const nearestLane=(z:number)=>LANES.reduce((a,b)=>Math.abs(z-a)<=Math.abs(z-b)?a:b);
export const CHANNELS=[-9,9] as const;
export const isWater=(x:number,z:number)=>CHANNELS.some(c=>Math.abs(x-c)<2.75)&&Math.abs(z-nearestLane(z))>1.65;
export const homePads=[{card:'infantry',x:-30,z:0},{card:'tank',x:-24,z:0},{card:'artillery',x:-30,z:-7},{card:'aa',x:-24,z:-7},{card:'repair',x:-30,z:7}] as const;
export const sectors=[{name:'A',title:'BARRACKS',z:-23,cards:['infantry']},{name:'B',title:'MOTOR POOL',z:0,cards:['tank','repair']},{name:'C',title:'ARSENAL',z:23,cards:['artillery','aa']}] as const;
export const frontPads=sectors.flatMap(s=>s.cards.map((card,i)=>({card,x:s.cards.length===1?0:i===0?-3.1:3.1,z:s.z+(s.z===23?-8:8),post:s.name})));
export function route(x:number,z:number,tx:number,tz:number,lane:number){
 // Cross each water channel along the designated bridge.
 for(const c of CHANNELS){
  if(x<c+3.2&&tx>c+2.75){
   if(x<c-3.2&&Math.abs(z-lane)>.7)return {x:c-3.3,z:lane};
   return {x:c+3.6,z:lane};
  }
 }
 for(const c of [...CHANNELS].reverse()){
  if(x>c-3.2&&tx<c-2.75){
   if(x>c+3.2&&Math.abs(z-lane)>.7)return {x:c+3.3,z:lane};
   return {x:c-3.6,z:lane};
  }
 }
 return {x:tx,z:tz};
}
