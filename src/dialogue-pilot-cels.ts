// D07: independently generated Pilot mouth art, registered to approved helmet portrait.
// Preserve all pixels outside the mouth and its tiny original sublabial shadow.
export const pilotMouthUrl=new URL('../art/op/candidates/pilot-mouth-d07.webp',import.meta.url).href;
export const pilotShadowMotion={1:.018,2:.058,3:.045} as const;
const smooth=(v:number)=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t);};
type Pixels={width:number;height:number;data:Uint8ClampedArray};
export function pilotNeutralPatch(source:Pixels,cel:1|2|3,x:number,y:number,span:number){
 const left=Math.floor(x-span*.67),right=Math.ceil(x+span*.67),top=Math.floor(y-span*.24),bottom=Math.ceil(y+span*.57);
 if(left<0||top<0||right>source.width||bottom>source.height||span<8)return null;
 const w=right-left,h=bottom-top,data=new Uint8ClampedArray(w*h*4);
 const at=(px:number,py:number,c:number)=>source.data[(Math.round(py)*source.width+Math.round(px))*4+c];
 const skin=(px:number,py:number,c:number)=>{
  const a=y-span*.23,b=y+span*.20,t=Math.max(0,Math.min(1,(py-a)/(b-a)));
  return at(px,a,c)*(1-t)+at(px,b,c)*t;
 };
 const shadowBase=(px:number,py:number,c:number)=>{
  const a=x-span*.19,b=x+span*.44,t=Math.max(0,Math.min(1,(px-a)/(b-a)));
  return at(a,py,c)*(1-t)+at(b,py,c)*t;
 };
 const ink=(px:number,py:number,c:number)=>{
  const u=(px-x)/span,v=(py-y)/span;
  const m=smooth((1-((u-.13)/.27)**2-((v-.32)/.105)**2)*3);
  if(!m)return 0;
  const loss=shadowBase(px,py,0)-at(px,py,0);
  return (shadowBase(px,py,c)-at(px,py,c))*m*smooth((loss-4)/12);
 };
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const px=left+i,py=top+j,u=(px-x)/span,v=(py-y)/span,o=(j*w+i)*4,k=(py*source.width+px)*4;
  data.set(source.data.subarray(k,k+4),o);
  // Clear only the original closed mouth line, not the visor or facial outline.
  const m=smooth((.60-Math.abs(u))/.075)*smooth((.18-Math.abs(v-.05*u))/.055);
  for(let c=0;c<3;c++){
   const original=data[o+c];
   data[o+c]=original+(skin(px,py,c)-original)*m+ink(px,py,c)-ink(px,py-span*pilotShadowMotion[cel],c);
  }
 }
 return {left,top,width:w,height:h,data};
}
export function drawPaintedPilot(ctx:CanvasRenderingContext2D,patch:HTMLCanvasElement,pctx:CanvasRenderingContext2D,atlas:HTMLImageElement,neutral:ImageData,cel:1|2|3,x:number,y:number,span:number,angle:number){
 const cleared=pilotNeutralPatch(neutral,cel,x,y,span);
 if(!cleared)return;
 ctx.putImageData(new ImageData(cleared.data,cleared.width,cleared.height),cleared.left,cleared.top);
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
 pctx.putImageData(pixels,0,0);
 const scale=span/96;
 ctx.save();ctx.globalCompositeOperation='source-atop';ctx.translate(x,y-span*.06);ctx.rotate(angle);ctx.drawImage(patch,-W*scale/2,-16*scale,W*scale,H*scale);ctx.restore();
}
