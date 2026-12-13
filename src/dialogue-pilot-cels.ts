// D09: one independently painted lower-face cel per speaking state.
// The mouth and sublabial shadow are a single piece of artwork.
// No displacement, shadow reconstruction, or independent shadow transform.
export const pilotMouthUrl=new URL('../art/op/candidates/pilot-mouth-d09.webp',import.meta.url).href;
export const pilotCelWidth=144,pilotCelHeight=94;
const W=pilotCelWidth,H=pilotCelHeight,ANCHOR=28;
const smooth=(v:number)=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t);};
export function pilotCelAlpha(px:number,py:number){
 const right=W-Math.max(0,py-60)*.28;
 return Math.round(255*smooth(Math.min((px+.5)/10,(right-px-.5)/10,(py+.5)/9,(H-py-.5)/9)));
}
export function drawPaintedPilot(ctx:CanvasRenderingContext2D,patch:HTMLCanvasElement,pctx:CanvasRenderingContext2D,atlas:HTMLImageElement,neutral:ImageData,cel:1|2|3,x:number,y:number,span:number,angle:number){
 patch.width=W;patch.height=H;pctx.setTransform(1,0,0,1,0,0);
 pctx.drawImage(atlas,(cel-1)*W,0,W,H,0,0,W,H);
 const pixels=pctx.getImageData(0,0,W,H),d=pixels.data,scale=span/105,cs=Math.cos(angle),sn=Math.sin(angle);
 const targetAt=(px:number,py:number)=>{
  const dx=(px-W/2)*scale,dy=(py-ANCHOR)*scale,tx=Math.round(x+dx*cs-dy*sn),ty=Math.round(y+dx*sn+dy*cs);
  return tx>=0&&ty>=0&&tx<neutral.width&&ty<neutral.height?(ty*neutral.width+tx)*4:-1;
 };
 const isSkin=(t:number)=>t>=0&&neutral.data[t+3]>240&&neutral.data[t]>125&&neutral.data[t]-neutral.data[t+2]>22;
 const bg=[0,0,0],target=[0,0,0];let n=0;
 for(const [sx,sy] of [[16,5],[40,5],[72,5],[100,5],[124,5],[7,35],[7,67]]){
  const t=targetAt(sx,sy),k=(sy*W+sx)*4;if(!isSkin(t))continue;
  for(let c=0;c<3;c++){bg[c]+=d[k+c];target[c]+=neutral.data[t+c];}n++;
 }
 const delta=bg.map((v,c)=>n?Math.max(-32,Math.min(32,(target[c]-v)/n)):0);
 for(let py=0;py<H;py++)for(let px=0;px<W;px++){
  const k=(py*W+px)*4,t=targetAt(px,py);
  // The entire old mouth and sublabial mark lie inside the opaque core.
  // The matte fades only skin and cannot overwrite the peripheral visor.
  const core=px>=12&&px<=126&&py>=10&&py<=84;
  const safe=t>=0&&neutral.data[t+3]>240&&(core||isSkin(t));
  const dist=n?Math.max(...bg.map((v,c)=>Math.abs(d[k+c]-v/n))):0;
  const weight=1-smooth((dist-12)/38);
  for(let c=0;c<3;c++)d[k+c]+=delta[c]*weight;
  d[k+3]=safe?pilotCelAlpha(px,py):0;
 }
 pctx.putImageData(pixels,0,0);
 ctx.save();ctx.globalCompositeOperation='source-atop';ctx.translate(x,y);ctx.rotate(angle);
 ctx.drawImage(patch,-W*scale/2,-ANCHOR*scale,W*scale,H*scale);ctx.restore();
}
