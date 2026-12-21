// The bridge projection samples this same relief without baking the field.
export * from './survey';
import {sample,clamp,mix,step,radar,hub,mill,wreck} from './survey';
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
