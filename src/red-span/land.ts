// All coordinates in metres. North is -Z. Shared by rendering, flight and the chart.
export const clamp=(x:number,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x));
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export function step(a:number,b:number,x:number){const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export function seed(n:number){return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)}
const rand=seed(720817),values=Float32Array.from({length:65536},()=>rand()*2-1);
export function noise(x:number,y:number){
 const i=Math.floor(x),j=Math.floor(y),a=step(0,1,x-i),b=step(0,1,y-j);
 const r=(j&255)<<8,s=((j+1)&255)<<8,k=i&255,l=(i+1)&255;
 return mix(mix(values[r+k],values[r+l],a),mix(values[s+k],values[s+l],a),b)
}
export const hub={x:319,z:-36},radar={x:-440,z:-360},mill={x:461,z:362},wreck={x:232,z:-503};
export const reach=755;
export const river=(z:number)=>100*Math.sin(z*.0057)*step(25,420,Math.abs(z))+.045*z;
export const width=(z:number)=>73+43*Math.cos(z*.009)+98*step(220,610,z)+60*step(-135,-550,z);
const sq=(x:number)=>x*x;
function mesa(x:number,z:number,cx:number,cz:number,r:number,rz:number){
 return sq((x-cx)/r)+sq((z-cz)/rz)
}
export const viaductHeight=(z:number)=>63+34*clamp((-z-16)/297);
function sample(x:number,z:number){
 const n=noise(x*.009,z*.009),v=noise(22+x*.019,z*.019),f=noise(x*.048,z*.048),s=noise(.12*x,z*.12);
 const crag=n*15+v*7+f*3+s*1.2;
 const edge=Math.abs(x-river(z))-width(z)+n*12+v*6+f*2;
 const ridge=(cx:number,cz:number,w:number,d:number)=>1-step(.08,1,mesa(x+8*n,z+14*v,cx,cz,w,d)+.095*n);
 const gorge=1-step(85,205,Math.abs(z));
 let h=21+crag*.61+29*noise(x*.003+7,z*.003)+gorge*42+
    190*ridge(-459,-348,357,317)+135*ridge(-360,427,311,295)+
    124*ridge(225,-269,159,129)+172*ridge(583,-328,263,340)+
    117*ridge(627,528,226,306)+48*ridge(-622,35,120,210)+
    53*ridge(538,163,186,165)+46*ridge(-90,-674,124,193);
 const wall=step(8,95,edge);
 h=Math.max(11+crag*.58,h+crag*(h>85?1.25:.37));
 h=mix(-9+edge*.43,8+crag*.3,step(-32,23,edge))+wall*(h-8);
 h+=step(620,990,Math.hypot(x,z))*(128+90*noise(x*.006,z*.006)+crag);
 // Broken gorge shelves. Short, steep scarps between the approach and radar bench.
 h+=step(32,94,h)*step(155,110,h)*step(36,50,edge)*gorge*25;
 const bench=(cx:number,cz:number,w:number,d:number,target:number,feather:number)=>{
  const k=Math.max(Math.abs(x-cx)/w,Math.abs(z-cz)/d);
  h=mix(h,target,1-step(1,1+feather,k));
 };
 bench(322,-38,107,81,63,.46);
 bench(-345,2,121,49,63,.62);
 bench(mill.x,mill.z,119,87,24,.45);
 bench(radar.x,radar.z,63,53,199,.45);
 bench(wreck.x,wreck.z,73,61,18,.47);
 bench(-562,421,64,36,116,.57);
 // Freight road approaches. A rock cutting ends each bridge abutment.
 const ax=Math.abs(x);
 h=mix(h,63,(1-step(18,56,Math.abs(z)))*step(159,209,ax)*(1-step(427,499,ax)));
 // A drowned cross-cut separates the radar plateau from the access road.
 const cut=1-step(27,88,Math.abs(z+160+Math.sin(x*.023)*14+f*5+v*9));
 h=mix(h,-12+crag*.21,cut*step(-737,-555,x)*(1-step(-260,-93,x)));
 // Grade the northern and southern approaches to the collapsed viaduct.
 const grade=viaductHeight(z);
 h=mix(h,grade,(1-step(11,34,Math.abs(x+455)))*(1-step(0,40,z))*(1-step(263,304,-z))*step(44,90,Math.abs(z+160)));
 // Two spring-fed chutes enter the flooded cut beside the demolished crossing.
 const lip=1-step(35,75,Math.abs(x+317));
 const channel=step(-321,-279,z)*(1-step(-191,-156,z));
 h=mix(h,Math.min(h,208-222*step(-260,-209,z)),channel*lip);
 return h;
}
export const size=960,grid=480,stride=grid+1,dx=2*size/grid;
export const heights=new Float32Array(stride*stride);
for(let j=0;j<stride;j++)for(let i=0;i<stride;i++)heights[j*stride+i]=sample(i*dx-size,j*dx-size);
export function ground(x:number,z:number){
 const u=clamp((x+size)/dx,0,grid-.001),v=clamp((z+size)/dx,0,grid-.001);
 const a=u|0,b=v|0,i=b*stride+a,p=u-a,q=v-b;
 return mix(mix(heights[i],heights[i+1],p),mix(heights[i+stride],heights[i+stride+1],p),q)
}
export const cable=(x:number)=>Math.abs(x)<120?85+70*(x/120)**2:mix(155,66,step(0,1,(Math.abs(x)-120)/110)*.38+.62*(Math.abs(x)-120)/110);
export type Point=[number,number];
export const routes:Point[][]=[
 [[-442,0],[-350,0],[-212,0],[0,0],[212,0],[339,0],[416,0],[460,20],[505,92],[534,145],[582,170],[667,149],[760,169]],
 [[347,0],[374,34],[407,65],[417,157],[372,225],[363,315],[383,364],[507,374],[540,397],[548,434],[550,463]],
 [[-338,0],[-368,33],[-342,104],[-320,149],[-366,226],[-484,268],[-552,351],[-563,435],[-611,512],[-749,536]],
 [[-440,0],[-455,-28],[-455,-96]],
 [[420,-65],[420,-106],[384,-125],[353,-157],[342,-231],[351,-298],[326,-375],[292,-464],[226,-500]]
];
export const sites=[
 {name:'Red Span',code:'01',x:0,z:0,from:[-128,158,410] as const},
 {name:'Highwatch',code:'02',...radar,from:[-254,253,-237] as const},
 {name:'Fallen Wing',code:'03',...wreck,from:[21,87,-335] as const},
 {name:'East Freight',code:'04',...hub,from:[106,146,102] as const},
 {name:'Kiln Works',code:'05',...mill,from:[254,113,552] as const},
 {name:'Split Viaduct',code:'06',x:-460,z:-160,from:[-123,145,-114] as const},
 {name:'Windward Ridge',code:'07',x:-460,z:424,from:[-246,221,552] as const}
];
