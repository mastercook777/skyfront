// Warfield 2.0 shared spatial data. Geometry and rules mirror across X=0.
export const defenseWalls=[-1,1].flatMap(side=>[
 {x:side*35,z:-7,w:1.15,d:8,h:1.35},
 {x:side*35,z:7,w:1.15,d:8,h:1.35},
 {x:side*39,z:0,w:1.15,d:4.6,h:1.45}
]);
export const connectorRoads=[-1,1].flatMap(side=>[
 {x:side*19.5,z:0,w:2.7,d:58},
 {x:side*44.5,z:0,w:3.0,d:58},
 {x:side*40.5,z:-3.8,w:8,d:2.6},
 {x:side*40.5,z:3.8,w:8,d:2.6}
]).concat([-5,5].map(x=>({x,z:0,w:2.1,d:57})));
export const repairSites=[{x:0,z:-14},{x:0,z:14}] as const;
// Service apron stays traversable; the compact workshop is offset from it.
export const repairStructures=repairSites.map(p=>({x:p.x,z:p.z+Math.sign(p.z)*3.1,w:3.2,d:2.2,h:2.25}));
export const repairBlocked=(x:number,z:number,padding=.55)=>repairStructures.some(w=>Math.abs(x-w.x)<w.w/2+padding&&Math.abs(z-w.z)<w.d/2+padding);
export const inRect=(x:number,z:number,r:{x:number;z:number;w:number;d:number},margin=0)=>Math.abs(x-r.x)<r.w/2+margin&&Math.abs(z-r.z)<r.d/2+margin;
export const defenseBlocked=(x:number,z:number,padding=.55)=>defenseWalls.some(w=>inRect(x,z,w,padding));
export const onConnector=(x:number,z:number,margin=0)=>connectorRoads.some(r=>inRect(x,z,r,margin));
export const woodlandGround=(x:number,z:number)=>Math.abs(x)>17&&Math.abs(x)<45&&z>18&&z<39&&Math.abs(z-28)>2.5&&!onConnector(x,z,.2);
// Direct fire needs to penetrate the marked HQ armored perimeter. Howitzers
// can bombard at reduced effectiveness beyond it; normal range still applies.
export const HQ_ASSAULT_RADIUS=13;
export function hqFireFactor(distance:number,range:number,artillery=false){
 if(distance>=range+3)return 0;
 return distance<=HQ_ASSAULT_RADIUS?1:artillery?.35:0;
}
export function terrainSpeed(x:number,z:number,role:string){return woodlandGround(x,z)&&role!=='infantry'?.76:1;}
