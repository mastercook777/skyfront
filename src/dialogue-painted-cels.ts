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
// D06: move only the existing sublabial paint, never the mouth or jaw.
// Coordinates are in units of the approved mouth registration span.
export const lipShadowMotion={1:{dy:.025,width:1},2:{dy:.085,width:.91},3:{dy:.06,width:.78}} as const;
type PortraitPixels={width:number;height:number;data:Uint8ClampedArray};
const smooth=(v:number)=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t);};
export function operatorLipShadow(source:PortraitPixels,cel:1|2|3,x:number,y:number,span:number){
 const left=Math.floor(x-span*.34),right=Math.ceil(x+span*.46),top=Math.floor(y+span*.30),bottom=Math.ceil(y+span*.77);
 const w=right-left,h=bottom-top;
 if(w<4||h<4||left<0||top<0||right>source.width||bottom>source.height)return null;
 const data=new Uint8ClampedArray(w*h*4),ink=new Float32Array(w*h*3);
 const at=(px:number,py:number)=>(py*source.width+px)*4;
 for(let j=0;j<h;j++){
  const a=at(left,top+j),b=at(right-1,top+j);
  const skin=(k:number)=>source.data[k+3]>240&&source.data[k]>145&&source.data[k]-source.data[k+2]>20;
  // Never touch a row crossing hair, hardware or the transparent silhouette.
  const safe=skin(a)&&skin(b);
  for(let i=0;i<w;i++){
   const k=at(left+i,top+j),o=(j*w+i)*4;
   data.set(source.data.subarray(k,k+4),o);
   if(!safe||!skin(k))continue;
   const u=(left+i-x)/span,v=(top+j-y)/span;
   const radial=((u-.065)/.30)**2+((v-.48)/.19)**2;
   const mask=smooth((1-radial)*3);
   const t=i/(w-1),base=[0,1,2].map(c=>source.data[a+c]*(1-t)+source.data[b+c]*t);
   const loss=(base[0]-source.data[k])*.3+(base[1]-source.data[k+1])*.59+(base[2]-source.data[k+2])*.11;
   const weight=mask*smooth((loss-2)/9);
   for(let c=0;c<3;c++)ink[(j*w+i)*3+c]=(base[c]-source.data[k+c])*weight;
  }
 }
 const sample=(i:number,j:number,c:number)=>{
  const ix=Math.floor(i),iy=Math.floor(j),fx=i-ix,fy=j-iy;
  const get=(a:number,b:number)=>a>=0&&b>=0&&a<w&&b<h?ink[(b*w+a)*3+c]:0;
  return (get(ix,iy)*(1-fx)+get(ix+1,iy)*fx)*(1-fy)+(get(ix,iy+1)*(1-fx)+get(ix+1,iy+1)*fx)*fy;
 };
 const motion=lipShadowMotion[cel],cx=x+span*.065-left;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const o=(j*w+i)*4;if(data[o+3]<241||data[o]<145||data[o]-data[o+2]<20)continue;
  for(let c=0;c<3;c++)data[o+c]+=ink[(j*w+i)*3+c]-sample(cx+(i-cx)/motion.width,j-motion.dy*span,c);
 }
 return {left,top,width:w,height:h,data};
}

export function drawPaintedOperator(ctx:CanvasRenderingContext2D, patch:HTMLCanvasElement, pctx:CanvasRenderingContext2D, atlas:HTMLImageElement, neutral:ImageData, cel:1|2|3, x:number,y:number,span:number,angle:number){
 // Restore and reposition the tiny original painted shadow before drawing the unchanged D02 mouth.
 const sublabial=operatorLipShadow(neutral,cel,x,y,span);
 if(sublabial)ctx.putImageData(new ImageData(sublabial.data,sublabial.width,sublabial.height),sublabial.left,sublabial.top);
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
