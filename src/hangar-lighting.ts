import type {HubMode} from './hangar-modes';
type RGB=readonly[number,number,number];
export const roomLighting={
 hangar:{brightness:1,saturation:1,lamp:[0,0,0] as RGB},
 operation:{brightness:.72,saturation:.84,lamp:[104,172,187] as RGB},
 simulator:{brightness:.86,saturation:.90,lamp:[174,207,230] as RGB}
} as const;
const unit=(x:number)=>Math.max(0,Math.min(1,x));
const ramp=(x:number,a:number,b:number)=>unit((x-a)/(b-a));
// Amber emitter cores and warm reflections only. The neutral blue-gray
// metal and transparent window cannot qualify. Near-white cores inherit
// eligibility from a nearby saturated warm pixel.
export function warmLampWeight(r:number,g:number,b:number,a:number,near=0){
 if(a<245)return 0;
 const amber=ramp(r-b,26,92)*ramp(g-b,8,48)*ramp(r,105,210);
 const core=ramp(Math.min(r,g,b),174,238)*near;
 return unit(Math.max(amber,core));
}
export function lampColor(r:number,g:number,b:number,mode:Exclude<HubMode,'hangar'>):RGB{
 const p=roomLighting[mode],l=(.30*r+.59*g+.11*b)/255;
 const level=.22+.78*l;
 return p.lamp.map(v=>Math.round(v*level)) as unknown as RGB;
}
export function buildLampLayers(img:HTMLImageElement,operation:HTMLCanvasElement,simulator:HTMLCanvasElement){
 const w=836,h=471,source=document.createElement('canvas');source.width=w;source.height=h;
 const c=source.getContext('2d',{willReadFrequently:true})!;c.drawImage(img,0,0,w,h);
 const pixels=c.getImageData(0,0,w,h),data=pixels.data,mask=new Float32Array(w*h);
 for(let i=0;i<mask.length;i++){const j=i*4;mask[i]=warmLampWeight(data[j],data[j+1],data[j+2],data[j+3]);}
 for(const [mode,out] of [['operation',operation],['simulator',simulator]] as const){
  out.width=w;out.height=h;const ctx=out.getContext('2d')!,image=ctx.createImageData(w,h);
  let count=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x,j=i*4;if(data[j+3]<245)continue;
   let near=mask[i];for(const dy of [-3,0,3])for(const dx of [-3,0,3]){
    const xx=x+dx,yy=y+dy;if(xx>=0&&xx<w&&yy>=0&&yy<h)near=Math.max(near,mask[yy*w+xx]*.85);
   }
   const a=warmLampWeight(data[j],data[j+1],data[j+2],data[j+3],near);
   if(a<.035)continue;const rgb=lampColor(data[j],data[j+1],data[j+2],mode);
   image.data[j]=rgb[0];image.data[j+1]=rgb[1];image.data[j+2]=rgb[2];image.data[j+3]=Math.round(a*255);count++;
  }
  ctx.putImageData(image,0,0);out.dataset.lampPixels=String(count);
 }
}
