// Local x/z outlines are the authoritative solid lower hulls, not rectangular tiles.
// HQ local +z faces the enemy. Posts remain symmetric across world x for fair routing.
export type Outline=readonly (readonly [number,number])[];
export const HQ_HULL:Outline=[[-1.45,-4.65],[1.45,-4.65],[2.45,-3.75],[2.45,-2.10],[3.80,-1.90],[4.35,-.75],[4.35,1.25],[3.55,2.35],[2.05,2.35],[1.40,4.60],[-1.40,4.60],[-2.05,2.35],[-3.55,2.35],[-4.35,1.25],[-4.35,-.75],[-3.80,-1.90],[-2.45,-2.10],[-2.45,-3.75]];
export const BARRACKS_HULL:Outline=[[-1.00,-2.65],[1.00,-2.65],[1.25,-1.55],[2.25,-1.55],[2.55,-.95],[2.55,1.65],[1.94,2.50],[.96,2.50],[.60,1.45],[-.60,1.45],[-.96,2.50],[-1.94,2.50],[-2.55,1.65],[-2.55,-.95],[-2.25,-1.55],[-1.25,-1.55]];
export const FACTORY_HULL:Outline=[[-2.55,-2.0],[-1.85,-2.65],[1.85,-2.65],[2.55,-2.0],[2.55,1.9],[1.90,2.40],[1.10,2.40],[1.10,.15],[-1.10,.15],[-1.10,2.40],[-1.90,2.40],[-2.55,1.9]];
export const SILO_CELLS=[{x:0,z:-1.65,r:1.00,h:3.38},{x:-1.60,z:.72,r:.90,h:2.68},{x:1.60,z:.72,r:.90,h:2.68}] as const;
export const ARSENAL_HUB:Outline=[[-.72,-1.2],[.72,-1.2],[1.24,-.08],[.78,.85],[-.78,.85],[-1.24,-.08]];
export const circleOutline=(x:number,z:number,r:number,n=12):Outline=>Array.from({length:n},(_,i)=>[x+Math.sin(i*2*Math.PI/n)*r,z+Math.cos(i*2*Math.PI/n)*r] as const);
export const ARSENAL_HULLS:readonly Outline[]=[ARSENAL_HUB,...SILO_CELLS.map(s=>circleOutline(s.x,s.z,s.r))];
export const POST_HULLS:readonly (readonly Outline[])[]=[[BARRACKS_HULL],[FACTORY_HULL],ARSENAL_HULLS];
export function outlineContains(p:Outline,x:number,z:number,padding=0){
 let inside=false;
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [ax,az]=p[j],[bx,bz]=p[i],dx=bx-ax,dz=bz-az,len=dx*dx+dz*dz,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/Math.max(1e-9,len)));
  if((x-ax-t*dx)**2+(z-az-t*dz)**2<=padding*padding+1e-10)return true;
  if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside;
 }
 return inside;
}
export function facilityBlocked(x:number,z:number,hqX:number,lanes:readonly number[],padding=.20){
 if(Math.abs(Math.abs(x)-hqX)<5.5&&Math.abs(z)<5.1){
  const side=x<0?-1:1,localX=side*z,localZ=-side*(x-side*hqX);
  if(outlineContains(HQ_HULL,localX,localZ,padding))return true;
 }
 if(Math.abs(x)<3.0)for(let i=0;i<lanes.length;i++){const localZ=z-lanes[i];if(Math.abs(localZ)<3.1&&POST_HULLS[i].some(p=>outlineContains(p,x,localZ,padding)))return true;}
 return false;
}
