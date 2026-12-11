import sharp from 'sharp';
// Only the Operator's free right-side lock below the jaw is eligible.
// Source coordinates 887x887: crown, face, bun, headset and shoulder are immutable.
const N=600, BOX={x:414,y:330,w:92,h:127};
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
function displacement(x,y){
 // Tail rooted above y=500; increasing bend toward the tip, then taper in empty air.
 const root=smooth((y-500)/135);
 const edge=smooth((x-615)/30)*smooth((748-x)/26)*smooth((676-y)/25);
 const w=root*edge;
 return [w*5.0,w*1.2]; // source pixels, never a head translation
}
export async function buildHairAtlas(cel,output){
 const src=await sharp(cel).resize(N,N).ensureAlpha().raw().toBuffer();
 const {x:bx,y:by,w,h}=BOX,atlas=Buffer.alloc(w*h*9*4);
 for(let frame=0;frame<9;frame++){
  const phase=(frame-4)/4,ox=frame%3*w,oy=Math.floor(frame/3)*h;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const px=bx+x,py=by+y,i=(py*N+px)*4,d=((oy+y)*w*3+ox+x)*4;
   const [dx,dy]=displacement(px*887/N,py*887/N);
   const sx=px-phase*dx*N/887,sy=py-phase*dy*N/887;
   if(Math.abs(sx-px)+Math.abs(sy-py)<.001){src.copy(atlas,d,i,i+4);continue;}
   const x0=Math.floor(sx),y0=Math.floor(sy),fx=sx-x0,fy=sy-y0;
   let a=0,r=0,g=0,b=0;
   for(let j=0;j<2;j++)for(let k=0;k<2;k++){
    const xx=x0+k,yy=y0+j;if(xx<0||xx>=N||yy<0||yy>=N)continue;
    const at=(yy*N+xx)*4,q=(k?fx:1-fx)*(j?fy:1-fy)*src[at+3]/255;
    a+=q;r+=src[at]*q;g+=src[at+1]*q;b+=src[at+2]*q;
   }
   if(a>.001){atlas[d]=Math.round(r/a);atlas[d+1]=Math.round(g/a);atlas[d+2]=Math.round(b/a);atlas[d+3]=Math.round(a*255);}
  }
 }
 // Lossless patch avoids frame-dependent compression of stationary pixels.
 await sharp(atlas,{raw:{width:w*3,height:h*3,channels:4}}).webp({lossless:true}).toFile(output);
}
