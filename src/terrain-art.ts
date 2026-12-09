import * as T from 'three';
import {FIELD_X,FIELD_Z,HQ_X,LANES,CHANNELS} from './map';
import {connectorRoads,woodlandGround,onConnector,defenseBlocked,repairSites} from './warfield-layout';
import {citySites} from './city-layout';
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const smooth=(a:number,b:number,v:number)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
function hash(x:number,z:number){let n=Math.imul(x,374761393)+Math.imul(z,668265263)|0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
export function terrainNoise(x:number,z:number){const a=Math.floor(x),b=Math.floor(z),u=smooth(0,1,x-a),v=smooth(0,1,z-b);return mix(mix(hash(a,b),hash(a+1,b),u),mix(hash(a,b+1),hash(a+1,b+1),u),v);}
function rectDistance(x:number,z:number,r:{x:number;z:number;w:number;d:number}){return Math.hypot(Math.max(0,Math.abs(x-r.x)-r.w/2),Math.max(0,Math.abs(z-r.z)-r.d/2));}
const paving=[...connectorRoads,...[-1,1].flatMap(side=>[{x:side*(HQ_X-5),z:0,w:3.4,d:58},{x:side*(HQ_X-3.8),z:0,w:14.8,d:6.8},{x:side*(HQ_X-6),z:0,w:3.8,d:17.4},...[-6.9,6.9].map(z=>({x:side*(HQ_X-3.4),z,w:9.6,d:3.5}))]),...LANES.map(z=>({x:0,z,w:HQ_X*2,d:4.41}))];
export function pavingDistance(x:number,z:number){let d=Infinity;for(const r of paving)d=Math.min(d,rectDistance(x,z,r));return d;}
export function bankDistance(x:number){return Math.min(...CHANNELS.map(c=>Math.abs(x-c)));}
export function forestWeight(x:number,z:number){const a=Math.abs(x),n=terrainNoise(a*.11,z*.11);return smooth(16,22,a)*(1-smooth(40,46,a))*smooth(15,23,z)*(1-smooth(39,44,z))*(.62+.38*n);}
export function vegetationClear(x:number,z:number,margin=.7){
 return Math.abs(x)<FIELD_X-1&&Math.abs(z)<FIELD_Z-1&&bankDistance(x)>3.05+margin&&pavingDistance(x,z)>margin&&!defenseBlocked(x,z,margin)&&!repairSites.some(p=>Math.hypot(x-p.x,z-p.z)<5.6+margin)&&!LANES.some(l=>Math.hypot(x,z-l)<4.3+margin)&&!citySites.some(p=>rectDistance(x,z,p)<margin+1)&&!(Math.abs(x)>HQ_X-9&&Math.abs(z)<10+margin);
}
type RGB=readonly [number,number,number];
const meadow:RGB=[133,153,107],dry:RGB=[166,159,119],green:RGB=[112,139,94],soil:RGB=[153,137,108],wood:RGB=[94,116,78],leafLitter:RGB=[112,112,81],gravel:RGB=[167,158,134],wet:RGB=[103,113,91];
function blend(a:RGB,b:RGB,t:number):RGB{return [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];}
// World-space palette, no repeating islands or separate raised ground decals.
// Macro moisture, middle-scale broken soil, small grain, road shoulder and river bank are baked into one texture.
export function terrainColor(x:number,z:number):RGB{
 const a=Math.abs(x),macro=terrainNoise(a*.065+7,z*.075-3),mid=terrainNoise(a*.23+16,z*.22+8),detail=terrainNoise(a*.83,z*.87),grain=hash(Math.floor(a*12),Math.floor(z*12))-.5;
 let c=blend(meadow,green,smooth(.30,.72,macro));c=blend(c,dry,smooth(.45,.80,1-macro)*.66);
 const bare=smooth(.53,.80,mid*.73+detail*.27)*(.48+.38*(1-macro));c=blend(c,soil,bare);
 const forest=forestWeight(x,z);c=blend(c,blend(wood,leafLitter,mid*.55),forest*.95);
 const road=pavingDistance(x,z);c=blend(c,gravel,(1-smooth(.20,2.25+mid*.85,road))*(.62+.22*detail));
 const bank=bankDistance(x);c=blend(c,gravel,(1-smooth(3.05,5.2+mid*.6,bank))*.83);c=blend(c,wet,1-smooth(2.25,3.32,bank));
 const variation=(detail-.5)*10+grain*9;return c.map(v=>Math.round(Math.max(0,Math.min(255,v+variation)))) as unknown as RGB;
}
export function terrainTexture(width=512,height=352){
 const bytes=new Uint8Array(width*height*4);
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){const x=(i/(width-1)*2-1)*FIELD_X,z=(j/(height-1)*2-1)*FIELD_Z,c=terrainColor(x,z),k=(j*width+i)*4;bytes[k]=c[0];bytes[k+1]=c[1];bytes[k+2]=c[2];bytes[k+3]=255;}
 const t=new T.DataTexture(bytes,width,height,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
export type TreeStamp={x:number;z:number;h:number;yaw:number;kind:'broadleaf'|'conifer'|'scrub'|'reed';shade:number};
export function environmentStamps(){
 let seed=81921;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const list:TreeStamp[]=[];
 const add=(x:number,z:number,kind:TreeStamp['kind'],h:number)=>{
  const gap=kind==='reed'?.14:kind==='scrub'?.62:1.7;
  if(!vegetationClear(x,z,kind==='reed'?.12:kind==='scrub'?.65:1.5)||list.some(t=>Math.hypot(t.x-x,t.z-z)<gap+(t.kind==='reed'?0:t.kind==='scrub'?.25:.6)))return;
  list.push({x,z,kind,h,yaw:rand()*Math.PI*2,shade:rand()});
 };
 // Explicit grove masses and a sparse transitional understory, rather than a uniform scatter.
 for(const side of [-1,1])for(const [cx,cz,rx,rz] of [[25,21,7,5],[35,23,8,5],[23,35,5,5],[40,34,5,5]])for(let i=0;i<48;i++){const ang=rand()*Math.PI*2,r=Math.sqrt(rand()),x=side*(cx+Math.cos(ang)*r*rx),z=cz+Math.sin(ang)*r*rz;if(!woodlandGround(x,z))continue;add(x,z,rand()<.28?'conifer':'broadleaf',2.1+rand()*2.1);}
 // Sparse middle-ground windbreaks, low shrubs in the open northern/middle area.
 for(const side of [-1,1])for(const [cx,cz] of [[27,10],[31,-10],[57,19]])for(let i=0;i<9;i++){const x=side*(cx+(rand()-.5)*7),z=cz+(rand()-.5)*6;add(x,z,i<3?'broadleaf':'scrub',i<3?1.8+rand()*1.2:.42+rand()*.38);}
 for(let i=0;i<140;i++){const x=(rand()-.5)*124,z=(rand()-.5)*84;if(terrainNoise(x*.16,z*.16)>.54)add(x,z,'scrub',.28+rand()*.42);}
 // Thin irregular riparian clusters on dry banks only. Bridges and road edges are excluded.
 for(const c of CHANNELS)for(const side of [-1,1])for(let z=-41;z<42;z+=2.3){if(rand()<.39)continue;for(let i=0;i<4;i++)add(c+side*(3.38+rand()*.85),z+(rand()-.5)*1.4,'reed',.32+rand()*.43);}
 return list;
}
