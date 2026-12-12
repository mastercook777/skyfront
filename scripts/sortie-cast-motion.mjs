import sharp from 'sharp';
// Registered against the original P3.3 887px portrait cels. Multiple separate
// traced painted locks per lead; never deform the crown, eye, headset or body.
const N=887,S=600,C=7;
const layers=[[{"box":[488,281,94,65],"poly":"532,281 579,281 564,304 542,320 505,336 495,337 516,308","root":287,"tip":335,"skin":true,"dx":12,"dy":-4},{"box":[650,130,160,175],"poly":"666,140 703,132 753,150 793,210 805,300 755,303 756,279 747,249 735,224 719,206 697,191 664,173","root":169,"tip":282,"skin":false,"dx":14,"dy":-6},{"box":[100,206,151,194],"poly":"237,214 214,231 175,255 137,278 111,327 138,323 166,310 153,338 153,368 174,350 189,342 173,385 191,372 207,348 228,314 247,263","axis":"left","root":-223,"tip":-117,"skin":false,"dx":-9,"dy":-15},{"box":[359,155,123,112],"poly":"473,162 467,182 450,198 425,213 403,228 375,250 369,250 383,226 401,204 427,180 442,165","root":180,"tip":250,"skin":true,"dx":8,"dy":-8}],[{"box":[552,251,83,90],"poly":"608,253 627,253 620,280 607,305 588,325 565,337 555,337 579,317 594,293","root":264,"tip":335,"skin":true,"dx":11,"dy":-5},{"box":[600,420,168,280],"poly":"648,433 680,426 700,454 747,495 758,570 718,640 687,697 620,697 610,600 626,550 634,498","root":449,"tip":676,"skin":false,"dx":21,"dy":-7},{"box":[702,180,133,243],"poly":"733,184 770,197 797,222 822,263 833,296 830,338 810,375 809,340 804,305 790,284 780,330 774,360 754,393 733,415 747,377 756,341 756,303 745,262 723,221","root":206,"tip":410,"skin":false,"dx":15,"dy":-8},{"box":[314,164,149,115],"poly":"460,170 446,197 414,222 388,238 358,260 324,277 337,249 357,229 379,210 407,185 430,168","root":190,"tip":267,"skin":true,"dx":10,"dy":-7},{"box":[387,486,62,91],"poly":"422,489 432,502 417,522 409,538 404,552 408,574 398,563 394,545 398,525 409,504","root":499,"tip":573,"skin":true,"dx":9,"dy":-4}]];
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const svg=poly=>Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="887" height="887"><polygon points="'+poly+'" fill="white"/></svg>');
function skin(r,g,b,a){return a>245&&r>142&&r>g*1.10&&g>b*1.06;}
function sample(src,x,y,out){
 const x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0;out.fill(0);
 for(let j=0;j<2;j++)for(let i=0;i<2;i++){const xx=x0+i,yy=y0+j;if(xx<0||xx>=N||yy<0||yy>=N)continue;
  const k=(yy*N+xx)*4,w=(i?fx:1-fx)*(j?fy:1-fy)*src[k+3]/255;out[0]+=src[k]*w;out[1]+=src[k+1]*w;out[2]+=src[k+2]*w;out[3]+=w;}
}
export async function buildHairLayers(cel,index,titleOut,name){
 const original=await sharp(cel).ensureAlpha().raw().toBuffer();
 const base600=await sharp(cel).resize(S,S).ensureAlpha().raw().toBuffer();
 for(const [layerId,def] of layers[index].entries()){
  const mask=await sharp(svg(def.poly)).ensureAlpha().raw().toBuffer();
  const layer=Buffer.alloc(original.length),under=Buffer.from(original);
  const [bx,by,bw,bh]=def.box;
  // Preserve the painted strand's original detail. Reconstruct only skin
  // underneath the fringe; the external lock uncovers transparent sky.
  for(let y=by;y<by+bh;y++)for(let x=bx;x<bx+bw;x++){
   const k=(y*N+x)*4,r=original[k],g=original[k+1],b=original[k+2],alpha=original[k+3];
   const a=mask[k+3]/255*(1-smooth((r-74)/65));
   if(a<=0||alpha===0)continue;
   layer[k]=r;layer[k+1]=g;layer[k+2]=b;layer[k+3]=Math.round(alpha*a);
   if(def.skin){
    let color=[0,0,0],sum=0;
    for(let radius=2;radius<=32;radius+=2){
     for(const sign of [-1,1]){const xx=x+radius*sign;if(xx<0||xx>=N)continue;const q=(y*N+xx)*4;if(mask[q+3]>5||!skin(original[q],original[q+1],original[q+2],original[q+3]))continue;
      const w=1/radius;for(let c=0;c<3;c++)color[c]+=original[q+c]*w;sum+=w;}
     if(sum>.2)break;
    }
    if(sum>0)for(let c=0;c<3;c++)under[k+c]=Math.round(original[k+c]*(1-a)+color[c]/sum*a);
    else {layer[k+3]=0;continue;}
   }else under[k+3]=Math.round(alpha*(1-a));
  }
  // Whole-output-pixel registration and sufficient transparent swing margin.
  const x0=Math.max(0,Math.floor((bx-24)*S/N)),y0=Math.max(0,Math.floor((by-16)*S/N)),x1=Math.min(S,Math.ceil((bx+bw+24)*S/N)),y1=Math.min(S,Math.ceil((by+bh+16)*S/N)),w=x1-x0,h=y1-y0;
  const frames=[],masks=[],tmp=[0,0,0,0];let maximumChanged=0;
  for(let frame=0;frame<C;frame++){
   const phase=(frame-3)/3,full=Buffer.from(original);
   if(frame!==3)for(let y=Math.max(0,by-14);y<Math.min(N,by+bh+14);y++)for(let x=Math.max(0,bx-23);x<Math.min(N,bx+bw+23);x++){
    const coord=def.axis==='left'?-x:y,k=(y*N+x)*4,bend=smooth((coord-def.root)/(def.tip-def.root));
    if(bend<.001)continue;
    // Root stays fixed; only the isolated lock is posed along a tapered arc.
    sample(layer,x-def.dx*phase*bend,y-def.dy*phase*bend,tmp);
    const la=tmp[3];if(la<.0001&&layer[k+3]===0)continue;
    const ua=under[k+3]/255,oa=la+ua*(1-la);
    if(oa<.001){full[k]=full[k+1]=full[k+2]=full[k+3]=0;continue;}
    for(let c=0;c<3;c++)full[k+c]=Math.round((tmp[c]+under[k+c]*ua*(1-la))/oa);
    full[k+3]=Math.round(oa*255);
    const gain=smooth((coord-def.root)/14);for(let c=0;c<4;c++)full[k+c]=Math.round(original[k+c]*(1-gain)+full[k+c]*gain);
   }
   const pixels=frame===3?base600:await sharp(full,{raw:{width:N,height:N,channels:4}}).resize(S,S).raw().toBuffer();
   // A rectangular patch would restore neighboring locks to their still pose.
   // Pack a replacement pixel strip and a separate erase mask; only pixels
   // actually changed by this strand participate in compositing.
   const patch=Buffer.alloc(w*h*4),erase=Buffer.alloc(w*h*4);let changed=0;
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=((y0+j)*S+x0+i)*4,d=(j*w+i)*4;
    const delta=Math.max(...[0,1,2,3].map(c=>Math.abs(pixels[k+c]-base600[k+c])));
    if(delta===0||(pixels[k+3]===0&&base600[k+3]===0))continue;
    pixels.copy(patch,d,k,k+4);erase[d]=erase[d+1]=erase[d+2]=erase[d+3]=255;
    if(delta>12)changed++;
   }
   maximumChanged=Math.max(maximumChanged,changed);
   frames.push(await sharp(patch,{raw:{width:w,height:h,channels:4}}).png().toBuffer());
   masks.push(await sharp(erase,{raw:{width:w,height:h,channels:4}}).png().toBuffer());
  }
  if(maximumChanged<12)throw Error('Inactive portrait lock '+name+' '+layerId+' ('+maximumChanged+' pixels)');
  await sharp({create:{width:w*C,height:h*2,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite([...frames.map((input,i)=>({input,left:i*w,top:0})),...masks.map((input,i)=>({input,left:i*w,top:h}))]).webp({lossless:true}).toFile(titleOut+'/'+name+'-lock'+layerId+'-p3.8.webp');
  console.log('P3.8 registered layer',name,layerId,x0,y0,w,h,'visible changed pixels',maximumChanged);
 }
}
