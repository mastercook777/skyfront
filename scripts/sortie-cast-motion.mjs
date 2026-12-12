import sharp from 'sharp';
import {writeFile} from 'node:fs/promises';
// P3.9: render the complete local painted neighborhood, never extract a
// polygon from a connected hair mass. Compact smooth supports leave the
// stationary roots and all pixels outside the selected free locks untouched.
const N=887,S=600,C=7;
const regions=[
 [[535,302,40,43,10,-4],[735,267,78,95,11,-5],[160,327,83,102,-10,-10],[389,224,55,42,8,-5]],
 [[592,292,35,46,10,-4],[685,571,86,118,18,-6],[778,322,76,107,13,-6],[404,224,65,46,9,-5],[402,547,31,43,8,-3]]
];
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const eyeBounds=[[[410,250,504,298],[568,300,624,346]],[[460,270,565,331],[617,306,675,364]]];
function strength(index,j,x,y){
 const [cx,cy,rx,ry]=regions[index][j],r=((x-cx)/rx)**2+((y-cy)/ry)**2;
 if(r>=1||y<=151)return 0;
 let g=smooth(1-r)*smooth((y-151)/20);
 if(index===0){
  if(j===0)g*=smooth((x-504)/14)*smooth((565-x)/12);
  if(j===1)g*=smooth((x-655)/22);
  if(j===2)g*=smooth((257-x)/20);
  if(j===3)g*=smooth((250-y)/12);
 }else{
  if(j===0)g*=smooth((x-563)/12)*smooth((616-x)/10);
  if(j===1)g*=smooth((x-606)/22)*smooth((y-445)/30);
  if(j===2)g*=smooth((x-703)/18);
  if(j===3)g*=smooth((250-y)/12)*smooth((x-333)/16);
  if(j===4)g*=smooth((y-502)/15)*smooth((438-x)/12);
 }
 for(const [l,t,r,b] of eyeBounds[index]){
  const d=Math.hypot(Math.max(l-x,0,x-r),Math.max(t-y,0,y-b));
  g*=smooth(d/7);
 }
 return g;
}
function sample(src,x,y,out){
 const x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0;out.fill(0);
 for(let j=0;j<2;j++)for(let i=0;i<2;i++){
  const xx=x0+i,yy=y0+j;if(xx<0||xx>=N||yy<0||yy>=N)continue;
  const k=(yy*N+xx)*4,w=(i?fx:1-fx)*(j?fy:1-fy)*src[k+3]/255;
  for(let c=0;c<3;c++)out[c]+=src[k+c]*w;out[3]+=w;
 }
}
const raw=(buf,n)=>sharp(buf,{raw:{width:n,height:n,channels:4}});
const resize=buf=>raw(buf,N).resize(S,S).raw().toBuffer();
function diff(a,b,k){if(a[k+3]===0&&b[k+3]===0)return 0;return Math.max(Math.abs(a[k]-b[k]),Math.abs(a[k+1]-b[k+1]),Math.abs(a[k+2]-b[k+2]),Math.abs(a[k+3]-b[k+3]));}
// Opaque interior invariant: a transparent pixel farther than the
// maximum tip travel from original transparency is never legal.
function opaqueCore(base){
 const stride=S+1,integral=new Uint32Array(stride*stride),core=new Uint8Array(S*S);
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){const k=(y+1)*stride+x+1;integral[k]=integral[k-1]+integral[k-stride]-integral[k-stride-1]+(base[(y*S+x)*4+3]<250?1:0);}
 for(let y=18;y<S-18;y++)for(let x=18;x<S-18;x++){
  const a=x-18,b=y-18,c=x+19,d=y+19;
  if(integral[d*stride+c]-integral[d*stride+a]-integral[b*stride+c]+integral[b*stride+a]===0)core[y*S+x]=1;
 }
 return core;
}
function bounds(frames,base){
 let l=S,t=S,r=-1,b=-1;
 for(const f of frames)for(let y=0;y<S;y++)for(let x=0;x<S;x++){const k=(y*S+x)*4;if(!diff(f,base,k))continue;l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);}
 if(r<l)throw Error('Empty motion region');
 const x=Math.max(0,l-5),y=Math.max(0,t-5),w=Math.min(S,r+6)-x,h=Math.min(S,b+6)-y;
 return {x,y,w,h};
}
async function pack(frames,base,output,owner,ownerId,core,protectedPixels){
 const {x,y,w,h}=bounds(frames,base),n=frames.length,images=[],used=new Uint8Array(S*S);let peak=0;
 for(const [frame,f] of frames.entries()){
  const patch=Buffer.alloc(w*h*4),erase=Buffer.alloc(w*h*4);let count=0;
  // Check ALL original frame pixels, not only the crop.
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){
   const pixel=j*S+i,k=pixel*4,d=diff(f,base,k);if(!d)continue;
   if(i<x||i>=x+w||j<y||j>=y+h)throw Error('Lost motion pixel '+output);
   if(core[pixel]&&f[k+3]<245)throw Error('New interior alpha hole '+output);
   if(protectedPixels?.[pixel])throw Error('Moved protected pixel '+output);
   if(owner[pixel]&&owner[pixel]!==ownerId)throw Error('Overlapping lock masks '+output);
   used[pixel]=1;if(d>12)count++;
   const dst=((j-y)*w+i-x)*4;f.copy(patch,dst,k,k+4);erase[dst]=erase[dst+1]=erase[dst+2]=erase[dst+3]=255;
  }
  peak=Math.max(peak,count);
  // Verify encode input exactly reconstructs the full uncropped frame.
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const k=((j+y)*S+i+x)*4,d=(j*w+i)*4;
   const recovered=erase[d+3]?patch:base,offset=erase[d+3]?d:k;
   if(f[k+3]===0&&recovered[offset+3]===0)continue;
   for(let c=0;c<4;c++)if(f[k+c]!==recovered[offset+c])throw Error('Incomplete patch '+output);
  }
  images.push({input:await sharp(patch,{raw:{width:w,height:h,channels:4}}).png().toBuffer(),left:frame*w,top:0});
  images.push({input:await sharp(erase,{raw:{width:w,height:h,channels:4}}).png().toBuffer(),left:frame*w,top:h});
 }
 if(peak<12)throw Error('Inactive motion '+output);
 for(let i=0;i<used.length;i++)if(used[i])owner[i]=ownerId;
 await sharp({create:{width:w*n,height:h*2,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(images).webp({lossless:true}).toFile(output);
 // Decode the exported atlas and check every replacement alpha/mask;
 // transparent RGB is intentionally undefined in WebP.
 const atlas=await sharp(output).ensureAlpha().raw().toBuffer();
 for(let frame=0;frame<n;frame++)for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const k=((y+j)*S+x+i)*4,a=(j*w*n+frame*w+i)*4,m=a+h*w*n*4;
  const changed=diff(frames[frame],base,k)>0;
  if(atlas[m+3]!== (changed?255:0)||atlas[a+3]!== (changed?frames[frame][k+3]:0))throw Error('Atlas alpha/mask roundtrip '+output);
 }
 console.log('P3.9 QA',output,'bounds',x,y,w,h,'peak pixels',peak,'frames',n);
 return {x,y,w,h,frames:n,peak};
}
export async function buildHairLayers(cel,closed,index,titleOut,name){
 const original=await sharp(cel).ensureAlpha().raw().toBuffer(),base=await resize(original);
 const closed600=await resize(await sharp(closed).ensureAlpha().raw().toBuffer());
 await raw(base,S).webp({lossless:true}).toFile(titleOut+'/'+name+'-p3.9-open.webp');
 const owner=new Uint8Array(S*S),core=opaqueCore(base),protectedPixels=new Uint8Array(S*S),manifest={version:'p3.9',size:S,locks:[],blink:null};
 // Crown and exact closed-eye artwork are reserved before any lock generation.
 for(let p=0;p<S*S;p++)if(Math.floor(p/S)<100||diff(base,closed600,p*4))protectedPixels[p]=1;
 // Include a small protection halo around blink art to avoid seam overlap.
 const eyePixels=protectedPixels.slice();
 for(let p=100*S;p<S*S;p++)if(eyePixels[p]){const x=p%S,y=Math.floor(p/S);for(let j=Math.max(0,y-3);j<=Math.min(S-1,y+3);j++)for(let i=Math.max(0,x-3);i<=Math.min(S-1,x+3);i++)protectedPixels[j*S+i]=1;}
 for(const [id,[cx,cy,rx,ry,dx,dy]] of regions[index].entries()){
  const active=[];
  for(let y=Math.max(0,Math.floor(cy-ry));y<=Math.min(N-1,Math.ceil(cy+ry));y++)for(let x=Math.max(0,Math.floor(cx-rx));x<=Math.min(N-1,Math.ceil(cx+rx));x++){
   const g=strength(index,id,x,y);if(g>0)active.push([x,y,g]);
  }
  const frames=[],tmp=[0,0,0,0];
  for(let frame=0;frame<C;frame++){
   if(frame===3){frames.push(base);continue;}
   const full=Buffer.from(original),phase=(frame-3)/3;
   for(const [x,y,g] of active){const k=(y*N+x)*4;sample(original,x-dx*phase*g,y-dy*phase*g,tmp);
    if(tmp[3]>.0001){for(let c=0;c<3;c++)full[k+c]=Math.round(tmp[c]/tmp[3]);full[k+3]=Math.round(tmp[3]*255);}
    else full.fill(0,k,k+4);
   }
   const pixels=await resize(full);
   // Fixed eye/crown pixels are exact; negligible quantization noise outside
   // the local region is removed. This is not a rectangular erase.
   for(let p=0;p<S*S;p++){const k=p*4;if(protectedPixels[p]||diff(pixels,base,k)<=1)base.copy(pixels,k,k,k+4);}
   frames.push(pixels);
  }
  const file=name+'-lock'+id+'-p3.9.webp';
  manifest.locks.push({file,...await pack(frames,base,titleOut+'/'+file,owner,id+1,core,protectedPixels)});
 }
 // Keep the already validated hair protection map intact. Limit only the
 // final blink output to the actual eye neighborhoods, eliminating tiny
 // off-eye compositing differences without changing any hair exposure.
 const blinkOnly=Buffer.from(base);
 for(const [l,t,r,b] of eyeBounds[index]){
  for(let y=Math.max(100,Math.floor((t-5)*S/N));y<=Math.min(S-1,Math.ceil((b+5)*S/N));y++){
   for(let x=Math.max(0,Math.floor((l-5)*S/N));x<=Math.min(S-1,Math.ceil((r+5)*S/N));x++){
    const k=(y*S+x)*4;
    // The hair union owns these pixels, including antialiasing margins.
    if(!owner[y*S+x]&&diff(closed600,base,k)>1)closed600.copy(blinkOnly,k,k+4);
   }
  }
 }
 const file=name+'-blink-p3.9.webp';
 manifest.blink={file,...await pack([blinkOnly],base,titleOut+'/'+file,owner,regions[index].length+1,core,null)};
 await writeFile(titleOut+'/'+name+'-motion-p3.9.json',JSON.stringify(manifest));
 console.log('P3.9 full cast audit: all independent poses, exact crop bounds, no mask overlaps, protected crown/eyes, atlas roundtrip',name);
}
