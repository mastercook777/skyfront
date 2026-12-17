import * as T from 'three';
import {riverSection} from './river-art';
import {FIELD_X,FIELD_Z,HQ_X,LANES,CHANNELS} from './map';
import {woodlandGround,defenseBlocked,repairSites} from './warfield-layout';
import {sampleRoad,roadDistance,type RoadSample} from './road-network';
import {citySites,cityLots,inCityLot} from './city-layout';
const laneOffset=(z:number)=>z-(z<LANES[0]/2?LANES[0]:z>LANES[2]/2?LANES[2]:LANES[1]);
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const smooth=(a:number,b:number,v:number)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
function hash(x:number,z:number){let n=Math.imul(x,374761393)+Math.imul(z,668265263)|0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
export function terrainNoise(x:number,z:number){const a=Math.floor(x),b=Math.floor(z),u=smooth(0,1,x-a),v=smooth(0,1,z-b);return mix(mix(hash(a,b),hash(a+1,b),u),mix(hash(a,b+1),hash(a+1,b+1),u),v);}
function rectDistance(x:number,z:number,r:{x:number;z:number;w:number;d:number}){return Math.hypot(Math.max(0,Math.abs(x-r.x)-r.w/2),Math.max(0,Math.abs(z-r.z)-r.d/2));}
const baseAprons=[-1,1].flatMap(side=>[{x:side*(HQ_X-2.2),z:0,w:9.8,d:5.9},...[-6.9,6.9].map(z=>({x:side*(HQ_X-2.5),z,w:7.2,d:3.1}))]);
export function pavingDistance(x:number,z:number){let d=roadDistance(x,z);for(const r of baseAprons)d=Math.min(d,rectDistance(x,z,r));return d;}
export function bankDistance(x:number){return Math.min(...CHANNELS.map(c=>Math.abs(x-c)));}
export function forestWeight(x:number,z:number){const a=Math.abs(x),n=terrainNoise(a*.11,z*.11);return smooth(16,22,a)*(1-smooth(40,46,a))*smooth(15,23,z)*(1-smooth(39,44,z))*(.62+.38*n);}
export function vegetationClear(x:number,z:number,margin=.7){
 return Math.abs(x)<FIELD_X-1&&Math.abs(z)<FIELD_Z-1&&bankDistance(x)>3.05+margin&&pavingDistance(x,z)>margin&&!defenseBlocked(x,z,margin)&&!repairSites.some(p=>Math.hypot(x-p.x,z-p.z)<5.6+margin)&&!LANES.some(l=>Math.hypot(x,z-l)<4.3+margin)&&!inCityLot(x,z,margin)&&!citySites.some(p=>rectDistance(x,z,p)<margin+1)&&!(Math.abs(x)>HQ_X-9&&Math.abs(z)<10+margin);
}
type RGB=readonly [number,number,number];
const meadow:RGB=[126,140,103],dry:RGB=[153,145,112],green:RGB=[104,125,91],soil:RGB=[141,126,101],wood:RGB=[83,102,73],leafLitter:RGB=[104,104,79],gravel:RGB=[153,147,130],wet:RGB=[90,104,88];
function blend(a:RGB,b:RGB,t:number):RGB{return [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];}
// World-space palette, no repeating islands or separate raised ground decals.
// Macro moisture, middle-scale broken soil, small grain, road shoulder and river bank are baked into one texture.
export function terrainColor(x:number,z:number,layout?:{road:RoadSample|null;bank:number},battle=false):RGB{
 const a=Math.abs(x),macro=terrainNoise(a*.065+7,z*.075-3),mid=terrainNoise(a*.23+16,z*.22+8),detail=terrainNoise(a*.83,z*.87),grain=hash(Math.floor(a*12),Math.floor(z*12))-.5;
 let c=blend(meadow,green,smooth(.30,.72,macro));c=blend(c,dry,smooth(.45,.80,1-macro)*.66);
 const bare=smooth(.53,.80,mid*.73+detail*.27)*(.48+.38*(1-macro));c=blend(c,soil,bare);
 const forest=forestWeight(x,z);c=blend(c,blend(wood,leafLitter,mid*.55),forest*.95);
 const r=layout?layout.road:sampleRoad(x,z),road=Math.max(0,r?.edge??Infinity);c=blend(c,gravel,(1-smooth(.05,1.25+mid*.7,road))*(.66+.16*detail));
 const bank=layout?layout.bank:bankDistance(x);c=blend(c,gravel,(1-smooth(3.05,5.2+mid*.6,bank))*.83);c=blend(c,wet,1-smooth(2.25,3.32,bank));
 if(battle){
  // Northern verge, open middle and cooler forest floor. Break up the
  // straight waterline with shelves of wet stone and patches of rushes.
  const mottling=terrainNoise(a*1.83+detail*1.4,z*1.7+mid);
  const damp=mid*.53+detail*.29+mottling*.18;
  c=blend(c,[79,105,87],.32*forest+.24*smooth(.39,.66,damp));
  c=blend(c,[145,136,114],.24*smooth(11,24,-z));
  // Different histories on the two flood plains. These worn field edges
  // taper out before asphalt and bridges, with no change to movement costs.
  if(a>14&&a<46&&road>.3){
   const u=x<0?a+.34*z:a-.58*z;
   const v=x<0?z-.22*a:z+.33*a;
   const patch=terrainNoise(u*.125,v*.072+8);
   const broken=terrainNoise(x*.64+1,z*.56-4);
   const envelope=smooth(14,19,a)*(1-smooth(36,46,a))*smooth(.3,2.1,road);
   const cover=smooth(.25,.74,patch+broken*.21-.08)*envelope;
   const edge=Math.sin(u*3.9+Math.cos(v*.23)+.35*broken);
   const hay=blend([139,137,96],[176,154,107],.48+.21*edge);
   const lowland=blend([63,98,73],[108,133,79],.32+.47*broken);
   const warmth=x<0?smooth(-7,11,-z):smooth(-8,18,z);
   c=blend(c,blend(lowland,hay,warmth),cover*.75);
  }
  if(bank<5.8){
   const center=x<0?CHANNELS[0]:CHANNELS[1],section=riverSection(center,z);
   const margin=Math.max(x-center-section.right,section.left-x+center);
   const rim=margin+.53*(detail-.5)+.32*(mottling-.5);
   const fringe=terrainNoise(x*.34+4,z*.24+6);
   c=blend(c,[95,117,74],(1-smooth(3.2,5.67,bank))*fringe*.63);
   const gravelBar=blend([84,97,87],[167,154,120],smooth(.18,.77,mottling));
   const rush=blend([69,99,69],[121,138,79],detail);
   c=blend(c,rush,(1-smooth(1.25,3.06,rim))*(.58+.35*mid));
   c=blend(c,gravelBar,1-smooth(.47,1.32,rim));
   c=blend(c,[54,86,80],(1-smooth(.06,.46,rim))*.84);
   // Keep the entire no-landing shelf visibly damp, including wide bends.
   c=blend(c,[67,94,80],.33*(1-smooth(2.5,3.1,bank)));

  }
  // Worn hardstands follow the functional openings, without drawing a
  // capture radius or changing the road mask used by movement.
  if(a<6){
   const dz=laneOffset(z),south=z>LANES[2]/2;
   // C dispatches toward the north. Its two bays fan out around the mast.
   const forward=south?-dz:dz;
   const pad=Math.max(a-3.23,forward-4.47,-forward-2.6,a+Math.abs(dz)-(south?7.12:6.04));
   const apronZ=Math.abs(Math.abs(z)-14.73);
   const bay=Math.max(a-4.53,apronZ-3.85,a+apronZ-5.67);
   const edge=Math.min(pad,bay)+(mottling-.5)*.44;
   const joint=Math.min(Math.abs(a%1.54-.77),Math.abs((Math.abs(z)+.42)%1.82-.91));
   const slab=blend([110,116,106],[150,145,125],damp);
   c=blend(c,blend(slab,[78,86,80],.43*(1-smooth(.018,.095,joint))),1-smooth(-.23,.45,edge));
  }
  if(a>34&&a<40.5&&Math.abs(z)<12){
   const dist=Math.min(Math.max(Math.abs(a-39)-.58,Math.abs(z)-2.3),Math.max(Math.abs(a-35)-.58,Math.abs(Math.abs(z)-7)-4));
   c=blend(c,[89,89,78],.55*(1-smooth(.01,.69,dist)));
  }
 }
 // Urban lots are painted, not new obstacles. Asymmetric court, parking and loading layouts.
 if(z< -12||z>32)for(const p of cityLots){if(Math.abs(x-p.x)>p.w/2+.22||Math.abs(z-p.z)>p.d/2+.22)continue;const dx=x-p.x,dz=z-p.z,edge=Math.max(Math.abs(dx)-p.w/2,Math.abs(dz)-p.d/2);let lot:RGB=p.kind==='court'?[161,157,142]:p.kind==='parking'?[108,117,114]:[139,138,124];if(p.kind==='court'){if(Math.abs(dx%1.45)<.055||Math.abs(dz%.9)<.055)lot=blend(lot,[112,117,110],.50);}else if(p.kind==='parking'){if(Math.abs((dx+p.w/2)%1.25)<.08&&Math.abs(dz)<p.d*.43)lot=[204,201,177];}else if(Math.abs(dz)>p.d*.36&&Math.abs(dx)<p.w*.45){lot=blend(lot,Math.floor((dx+dz)*3)%2===0?[191,165,102]:[94,98,89],.65);}c=blend(c,lot,1-smooth(-.12,.20,edge));}
 // All roads are painted into the same continuous ground: smooth joins, no coplanar overlaps.
 if(r&&bank>2.75){const kind=r.road.kind,asphalt:RGB=kind==='arterial'?[78,88,88]:kind==='street'?[93,103,101]:kind==='service'?[121,125,116]:[140,125,99];
  const alpha=1-smooth(-.16,.19,r.edge+(kind==='track'?(detail-.5)*.20:0));
  let surface=blend(asphalt,gravel,(detail*.06+mid*.08));
  if(kind==='track'){const rut=1-smooth(.12,.28,Math.abs(r.center-r.road.width*.25));surface=blend(surface,[117,108,86],rut*.56);surface=blend(surface,soil,(mid-.5)*.28+.14);}
  if(kind==='arterial'||kind==='street'){const dash=(r.along%4.5)<1.8,mark=(1-smooth(.045,.14,r.center))*(dash?1:0);surface=blend(surface,[208,208,187],mark*(kind==='arterial'?.91:.70));}
  if(battle&&alpha>0){
   const wear=terrainNoise(a*2.7+mid,z*2.7+detail);
   if(kind==='track'){
    const rut=1-smooth(.09,.30,Math.abs(r.center-r.road.width*.25+(wear-.5)*.19));
    surface=blend(surface,[90,79,64],rut*(.14+.30*wear));
    surface=blend(surface,[94,109,73],(1-smooth(.03,.27,r.center))*mid*.56);
    surface=blend(surface,c,smooth(-.52,.1,r.edge)*wear*.68);
   }else{
    const wheel=1-smooth(.07,.30,Math.abs(r.center-r.road.width*.275));
    surface=blend(surface,[43,51,54],wheel*(.13+.17*mid));
    // Interrupted edging gives way to junctions and bridge deck paint.
    if(kind==='arterial'||kind==='street'){
     const edge=1-smooth(.026,.124,Math.abs(r.edge+.22));
     const junction=kind==='arterial'?a>43||a<7:!(z< -26&&a>17&&a<41)||Math.abs(a-21)<1.1||Math.abs(a-32)<1.25;
     if(!junction)surface=blend(surface,[202,190,151],edge*(.42+.29*wear));
     const cross=Math.abs(laneOffset(z));
     if(bank>4.55&&bank<6.3&&Math.abs(cross-r.road.width*.36)<.175&&Math.abs(r.center-r.road.width*.36)<.175){
      const hatch=(bank+cross*.54)*1.84;
      if(hatch%1<.49)surface=blend(surface,[222,170,83],.86);
     }
    }
   }
   // Soften the cut from the two southern spans into the existing trail.
   // Only the raster changes. Retain the authored road radius and center.
   if(r.road.id==='south-crossing'){
    const rut=1-smooth(.09,.31,Math.abs(Math.abs(laneOffset(z))-.73));
    surface=blend(surface,blend([148,132,98],[103,91,70],rut*.75),.82-.12*wear+.12*smooth(15.7,17,a));
   }
   if(kind==='arterial'&&a<9){
    const seam=1-smooth(.025,.12,Math.abs((a+.4)%1.43-.715));
    surface=blend(surface,[112,115,108],.44+.1*mid);
    surface=blend(surface,[62,70,68],seam*.64);
   }
   surface=blend(surface,gravel,wear*.095);
  }
  c=blend(c,surface,alpha);
 }
 // Bake flat city pavement and contact shading into one depth surface.
 if(Math.abs(x)>19&&(z< -12||z>32))for(const p of citySites){const dx=x-p.x,dz=z-p.z,edge=Math.max(Math.abs(dx)-p.w/2,Math.abs(dz)-p.d/2);if(edge>1.05)continue;
 const paving=1-smooth(.58,.84,edge),concrete:RGB=[131,135,126];let pad=blend(concrete,[158,155,137],smooth(.44,.70,edge)*.55);
 if(Math.abs(Math.abs(dz)-p.d/2-.61)<.075&&Math.abs(dx)<p.w*.46)pad=blend(pad,[179,178,160],.66);
 c=blend(c,pad,paving);c=blend(c,[77,82,71],(1-smooth(.03,.52,edge))*.34);}
 const variation=(detail-.5)*9+grain*4;return c.map(v=>Math.round(Math.max(0,Math.min(255,v+variation)))) as unknown as RGB;
}
export function bakeField(width:number,height:number,battle:boolean){
 const bytes=new Uint8Array(width*height*4);
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){const x=(i/(width-1)*2-1)*FIELD_X,z=(j/(height-1)*2-1)*FIELD_Z,c=terrainColor(x,z,undefined,battle),k=(j*width+i)*4;bytes[k]=c[0];bytes[k+1]=c[1];bytes[k+2]=c[2];bytes[k+3]=255;}
 return bytes;
}
export function terrainTexture(width=1024,height=704,battle=false,pixels?:Uint8Array){
 const bytes=pixels??bakeField(width,height,battle);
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

// Same world-space palette/noise as the battlefield, continuous at its boundary.
export function peripheralForest(x:number,z:number){
 const d=Math.max(Math.abs(x)-FIELD_X,Math.abs(z)-FIELD_Z);
 const macro=terrainNoise(x*.055+21,z*.058-13),mid=terrainNoise(x*.14-4,z*.16+8);
 return smooth(1.2,9,d)*smooth(.40,.72,.68*macro+.32*mid)*(1-.8*(1-smooth(3.5,8,bankDistance(x))))*(1-.85*(1-smooth(4,12,Math.abs(z))));
}
export function peripheralColor(x:number,z:number,battle=false):RGB{
 const d=Math.max(0,Math.abs(x)-FIELD_X,Math.abs(z)-FIELD_Z),base=terrainColor(x,z,{road:d<5?sampleRoad(x,z):null,bank:bankDistance(x)},battle);
 const m=terrainNoise(x*.08+8,z*.076-17),n=terrainNoise(x*.34,z*.31),w=peripheralForest(x,z);
 let c=blend(base,[91,111,78],w*.76);
 const trackZ=4+6*Math.sin((Math.abs(x)-FIELD_X)*.052),track=Math.abs(z-trackZ),alpha=smooth(1,6,Math.abs(x)-FIELD_X)*(1-smooth(.72,1.7,track))*(1-smooth(116,130,Math.abs(x)));
 c=blend(c,[136,127,101],alpha*(.73+.18*n));c=blend(c,[104,117,87],smooth(2,12,d)*smooth(.52,.87,m)*.26);
 return c.map(v=>Math.round(v)) as unknown as RGB;
}
export function bakeHorizon(width:number,height:number,battle:boolean){
 const bytes=new Uint8Array(width*height*4);
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){const x=(i/(width-1)*2-1)*130,z=(j/(height-1)*2-1)*110,c=peripheralColor(x,z,battle),k=(j*width+i)*4;bytes[k]=c[0];bytes[k+1]=c[1];bytes[k+2]=c[2];bytes[k+3]=255;}
 return bytes;
}
export function peripheralTexture(width=768,height=650,battle=false,pixels?:Uint8Array){
 const bytes=pixels??bakeHorizon(width,height,battle);
 const t=new T.DataTexture(bytes,width,height,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
export function peripheralStamps(){
 let seed=49261;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),list:TreeStamp[]=[];
 for(let z=-106;z<=106;z+=4.3)for(let x=-126;x<=126;x+=4.3){
  const a=x+(rand()-.5)*2.7,b=z+(rand()-.5)*2.7,d=Math.max(Math.abs(a)-FIELD_X,Math.abs(b)-FIELD_Z);
  if(d<2||Math.abs(a)>129||Math.abs(b)>109||bankDistance(a)<5.5||Math.abs(b-(4+6*Math.sin((Math.abs(a)-FIELD_X)*.052)))<3&&Math.abs(a)>FIELD_X||rand()>peripheralForest(a,b)*.72)continue;
  list.push({x:a,z:b,h:1.7+rand()*2.7,yaw:rand()*Math.PI*2,kind:rand()<.36?'conifer':'broadleaf',shade:rand()});
 }
 return list;
}
