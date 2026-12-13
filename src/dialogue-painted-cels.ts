// D02 candidate: three independently AI-painted mouth drawings; no displaced source pixels.
// The 252×50 strip contains half, open, and round mouth cels cropped from the
// generated 2106×747 review sheet. Only a rigid registration and local matte are applied.
export const paintedOperatorUrl=new URL('../art/op/candidates/operator-mouth-d02.webp',import.meta.url).href;
const W=84,H=50,LOWER_PAD=6;
// D03: move the lower feather outside the painted lip; keep the original
// cel geometry and neutral jaw intact. Coordinates are atlas pixels.
export function paintedCelAlpha(px:number,py:number){
 const edge=Math.max(0,Math.min(1,(px+.5)/9,(W-px-.5)/9,(py+.5)/7,(H+LOWER_PAD-py-.5)/8));
 return Math.round(255*edge*edge*(3-2*edge));
}
export function drawPaintedOperator(ctx:CanvasRenderingContext2D, patch:HTMLCanvasElement, pctx:CanvasRenderingContext2D, atlas:HTMLImageElement, neutral:ImageData, cel:1|2|3, x:number,y:number,span:number,angle:number){
 patch.width=W;patch.height=H+LOWER_PAD;
 pctx.setTransform(1,0,0,1,0,0);
 pctx.drawImage(atlas,(cel-1)*W,0,W,H,0,0,W,H);
 // Extend only the existing bottom skin row for the feather; no mouth or jaw warp.
 pctx.drawImage(atlas,(cel-1)*W,H-1,W,1,0,H,W,LOWER_PAD);
 const pixels=pctx.getImageData(0,0,W,H+LOWER_PAD),d=pixels.data;
 // Match only the skin tone at the compositing seam, never generate or reshape lips.
 const skin=[0,0,0],target=[0,0,0];let n=0;
 for(const [sx,sy] of [[3,3],[W-4,3],[3,H-4],[W-4,H-4]]){const k=(sy*W+sx)*4;for(let c=0;c<3;c++)skin[c]+=d[k+c]/4;}
 for(const ox of [-.4,0,.4])for(const oy of [-.42,-.32]){
  const px=Math.round(x+span*ox),py=Math.round(y+span*oy);
  if(px<0||py<0||px>=neutral.width||py>=neutral.height)continue;
  const k=(py*neutral.width+px)*4;
  if(neutral.data[k+3]<240||neutral.data[k]<130||neutral.data[k]-neutral.data[k+2]<15)continue;
  for(let c=0;c<3;c++)target[c]+=neutral.data[k+c];n++;
 }
 const delta=skin.map((v,c)=>n?Math.max(-45,Math.min(45,target[c]/n-v)):0);
 for(let py=0;py<H+LOWER_PAD;py++)for(let px=0;px<W;px++){
  const k=(py*W+px)*4;
  const weight=Math.max(0,Math.min(1,(d[k]-100)/90))*Math.max(0,Math.min(1,(d[k]-d[k+2])/30));
  for(let c=0;c<3;c++)d[k+c]+=delta[c]*weight;
  d[k+3]=paintedCelAlpha(px,py);
 }
 pctx.putImageData(pixels,0,0);
 const scale=span/60,dw=W*scale,dh=H*scale;
 ctx.save();ctx.globalCompositeOperation='source-atop';ctx.translate(x,y);ctx.rotate(angle-5*Math.PI/180);ctx.drawImage(patch,-dw/2,-dh/2,dw,(H+LOWER_PAD)*scale);ctx.restore();
}
