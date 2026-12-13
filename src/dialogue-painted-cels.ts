// D04 independently painted lower-face cels. Each 92×82 tile includes
// both lips, mouth corners, lip shadow and surrounding skin. No repeated rows or warping.
export const paintedOperatorUrl=new URL('../art/op/candidates/operator-mouth-d04.webp',import.meta.url).href;
export const paintedCelWidth=92,paintedCelHeight=82;
const W=paintedCelWidth,H=paintedCelHeight,ANCHOR_Y=20;
const smooth=(v:number)=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t);};
export function paintedCelAlpha(px:number,py:number){
 // Taper toward the lower right to protect the three-quarter jaw and hair.
 const right=W-Math.max(0,py-35)*.65;
 return Math.round(255*smooth(Math.min((px+.5)/10,(right-px-.5)/10,(py+.5)/7,(H-py-.5)/10)));
}
export function drawPaintedOperator(ctx:CanvasRenderingContext2D,patch:HTMLCanvasElement,pctx:CanvasRenderingContext2D,atlas:HTMLImageElement,neutral:ImageData,cel:1|2|3,x:number,y:number,span:number,angle:number){
 patch.width=W;patch.height=H;pctx.setTransform(1,0,0,1,0,0);
 pctx.drawImage(atlas,(cel-1)*W,0,W,H,0,0,W,H);
 const pixels=pctx.getImageData(0,0,W,H),d=pixels.data,scale=span/66,rotation=angle-5*Math.PI/180,cs=Math.cos(rotation),sn=Math.sin(rotation);
 const targetAt=(px:number,py:number)=>{const dx=(px-W/2)*scale,dy=(py-ANCHOR_Y)*scale,tx=Math.round(x+dx*cs-dy*sn),ty=Math.round(y+dx*sn+dy*cs);return tx>=0&&ty>=0&&tx<neutral.width&&ty<neutral.height?(ty*neutral.width+tx)*4:-1;};
 const skin=[0,0,0],target=[0,0,0];let n=0;
 for(const [sx,sy] of [[12,3],[25,3],[46,3],[66,3],[78,3],[12,38],[18,68]]){
  const k=(sy*W+sx)*4,t=targetAt(sx,sy);
  if(t<0||neutral.data[t+3]<240||neutral.data[t]<130||neutral.data[t]-neutral.data[t+2]<15)continue;
  for(let c=0;c<3;c++){skin[c]+=d[k+c];target[c]+=neutral.data[t+c];}n++;
 }
 const delta=skin.map((v,c)=>n?Math.max(-45,Math.min(45,(target[c]-v)/n)):0);
 for(let py=0;py<H;py++)for(let px=0;px<W;px++){
  const k=(py*W+px)*4,t=targetAt(px,py);
  // Protect the original silhouette and hardware at the periphery; allow
  // complete replacement of the old mouth and sublabial shadow in the core.
  const core=px>=13&&px<=78&&py>=8&&py<=73;
  const safe=t>=0&&neutral.data[t+3]>240&&(core||neutral.data[t]>125&&neutral.data[t]-neutral.data[t+2]>12);
  const weight=smooth((d[k]-85)/100)*smooth((d[k]-d[k+2])/35);
  for(let c=0;c<3;c++)d[k+c]+=delta[c]*weight;
  d[k+3]=safe?paintedCelAlpha(px,py):0;
 }
 pctx.putImageData(pixels,0,0);
 ctx.save();ctx.globalCompositeOperation='source-atop';ctx.translate(x,y);ctx.rotate(rotation);ctx.drawImage(patch,-W*scale/2,-ANCHOR_Y*scale,W*scale,H*scale);ctx.restore();
}
