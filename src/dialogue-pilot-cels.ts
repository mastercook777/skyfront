// D08: preserve original Pilot mouth cels and move original sublabial ink
// according to measured lower mouth edge, not a fixed tiny displacement.
export const pilotMouthUrl=new URL('../art/op/candidates/pilot-mouth-d07.webp',import.meta.url).href;
const smooth=(v:number)=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t);};
type Pixels={width:number;height:number;data:Uint8ClampedArray};
// Measured on the D07 120x63 tiles, after the actual 7 degree registration.
// Lower edge is relative to the neutral mouth anchor, in units of span.
// Neutral lower edge is ~.085; preserve its separation from the original shadow.
export const pilotLowerEdge={1:.150,2:.303,3:.231} as const;
export const pilotShadowWidth={1:1,2:.91,3:.76} as const;
export function pilotShadowOffset(cel:1|2|3,span:number,lowerEdge:number=pilotLowerEdge[cel]){
 return Math.max(0,lowerEdge-.085)*span;
}
export function measurePilotLowerEdge(pixels:Pixels,angle:number){
 let edge=-Infinity;
 for(let j=0;j<pixels.height;j++)for(let i=0;i<pixels.width;i++){
  if(pixels.data[(j*pixels.width+i)*4+3]<200)continue;
  edge=Math.max(edge,((j-16)*Math.cos(angle)+(i-60)*Math.sin(angle))/96-.06);
 }
 return Number.isFinite(edge)?edge:0;
}
export function pilotNeutralPatch(source:Pixels,cel:1|2|3,x:number,y:number,span:number,lowerEdge:number=pilotLowerEdge[cel]){
 const shift=pilotShadowOffset(cel,span),widthScale=pilotShadowWidth[cel];
 const left=Math.floor(x-span*.67),right=Math.ceil(x+span*.67),top=Math.floor(y-span*.24),bottom=Math.ceil(y+span*.46+shift+2);
 if(left<0||top<0||right>source.width||bottom>source.height||span<8)return null;
 const w=right-left,h=bottom-top,data=new Uint8ClampedArray(w*h*4);
 const at=(px:number,py:number,c:number)=>source.data[(Math.round(py)*source.width+Math.round(px))*4+c];
 const skin=(px:number,py:number,c:number)=>{
  const a=y-span*.23,b=y+span*.20,t=Math.max(0,Math.min(1,(py-a)/(b-a)));
  return at(px,a,c)*(1-t)+at(px,b,c)*t;
 };
 const shadowBase=(px:number,py:number,c:number)=>{
  const a=x-span*.22,b=x+span*.47,t=Math.max(0,Math.min(1,(px-a)/(b-a)));
  return at(a,py,c)*(1-t)+at(b,py,c)*t;
 };
 const inkAt=(px:number,py:number,c:number)=>{
  const u=(px-x)/span,v=(py-y)/span;
  // Full original mark, including its tapered perimeter. Only fade on surrounding skin.
  const m=smooth((u+.20)/.045)*smooth((.43-u)/.045)*smooth((v-.205)/.035)*smooth((.455-v)/.035);
  if(!m)return 0;
  return (shadowBase(px,py,c)-at(px,py,c))*m;
 };
 const ink=(px:number,py:number,c:number)=>{
  const ix=Math.floor(px),iy=Math.floor(py),fx=px-ix,fy=py-iy;
  return (inkAt(ix,iy,c)*(1-fx)+inkAt(ix+1,iy,c)*fx)*(1-fy)+(inkAt(ix,iy+1,c)*(1-fx)+inkAt(ix+1,iy+1,c)*fx)*fy;
 };
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const px=left+i,py=top+j,u=(px-x)/span,v=(py-y)/span,o=(j*w+i)*4,k=(py*source.width+px)*4;
  data.set(source.data.subarray(k,k+4),o);
  const m=smooth((.60-Math.abs(u))/.075)*smooth((.18-Math.abs(v-.05*u))/.055);
  const center=x+span*.13,fromX=center+(px-center)/widthScale;
  const oldInk=ink(px,py,0);
  // Outside the mouth: protect dark visor/hardware while allowing the original
  // shadow itself to be erased, including its darkest pixels.
  const isSkin=source.data[k+3]>240&&source.data[k]>115&&source.data[k]-source.data[k+2]>22;
  const oldMark=oldInk>5&&v>.205&&v<.455&&u>-.20&&u<.43;
  for(let c=0;c<3;c++){
   const original=data[o+c];
   data[o+c]=original+(skin(px,py,c)-original)*m+(isSkin||oldMark?ink(px,py,c)-ink(fromX,py-shift,c):0);
  }
 }
 return {left,top,width:w,height:h,data};
}
export function drawPaintedPilot(ctx:CanvasRenderingContext2D,patch:HTMLCanvasElement,pctx:CanvasRenderingContext2D,atlas:HTMLImageElement,neutral:ImageData,cel:1|2|3,x:number,y:number,span:number,angle:number){
 const W=120,H=63;patch.width=W;patch.height=H;
 pctx.setTransform(1,0,0,1,0,0);pctx.drawImage(atlas,(cel-1)*W,0,W,H,0,0,W,H);
 const pixels=pctx.getImageData(0,0,W,H),d=pixels.data;
 const bg=[0,1,2].map(c=>(d[c]+d[(W-1)*4+c]+d[((H-1)*W)*4+c]+d[(W*H-1)*4+c])/4);
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const k=(j*W+i)*4,dist=Math.max(...bg.map((v,c)=>Math.abs(d[k+c]-v)));
  const a=smooth((dist-13)/24)*smooth(Math.min(i,W-1-i,j,H-1-j)/4);
  for(let c=0;c<3;c++)d[k+c]=a>.01?(d[k+c]-bg[c]*(1-a))/a:0;
  d[k+3]=Math.round(255*a);
 }
 const lowerEdge=measurePilotLowerEdge(pixels,angle);
 const cleared=pilotNeutralPatch(neutral,cel,x,y,span,lowerEdge||pilotLowerEdge[cel]);
 if(!cleared)return;
 ctx.putImageData(new ImageData(cleared.data,cleared.width,cleared.height),cleared.left,cleared.top);
 pctx.putImageData(pixels,0,0);
 const scale=span/96;
 ctx.save();ctx.globalCompositeOperation='source-atop';ctx.translate(x,y-span*.06);ctx.rotate(angle);ctx.drawImage(patch,-W*scale/2,-16*scale,W*scale,H*scale);ctx.restore();
}
