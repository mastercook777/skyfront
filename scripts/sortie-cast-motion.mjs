import sharp from 'sharp';
import {writeFile} from 'node:fs/promises';
// P3.10: clean the source matte and replace complete disjoint neighborhoods.
// No strand cutout, sparse erase mask or frozen alpha edge pixels.
const N=887,S=600,C=7;
const regions=[[[531,308,44,37,8,-5],[725,302,63,91,11,-9],[151,341,76,78,-10,-13],[384,269,31,36,6,-7]],[[596,300,40,41,8,-5],[674,619,65,86,16,-6],[777,365,64,88,7,-4],[425,258,41,37,8,-5],[407,545,25,37,6,-4]]];
const eyes=[[[413,251,505,303],[565,294,632,343]],[[465,272,555,329],[625,304,673,356]]];
const raw=(buf,n)=>sharp(buf,{raw:{width:n,height:n,channels:4}}),resize=buf=>raw(buf,N).resize(S,S).raw().toBuffer();
const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
function diff(a,b,k){if(a[k+3]===0&&b[k+3]===0)return 0;return Math.max(...[0,1,2,3].map(c=>Math.abs(a[k+c]-b[k+c])));}
// Suppress matte dust without eroding the connected hair silhouette.
function cleanMatte(src,n){
 const a=Buffer.from(src),seen=new Uint8Array(n*n),q=new Int32Array(n*n);let largest=[];
 for(let p=0;p<n*n;p++){
  if(seen[p]||a[p*4+3]<16)continue;let head=0,tail=0;seen[p]=1;q[tail++]=p;
  while(head<tail){const k=q[head++],x=k%n,y=(k/n)|0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy;if(xx<0||xx>=n||yy<0||yy>=n)continue;const j=yy*n+xx;if(seen[j]||a[j*4+3]<16)continue;seen[j]=1;q[tail++]=j;}}
  if(tail>largest.length)largest=Array.from(q.subarray(0,tail));
 }
 const keep=new Uint8Array(n*n);for(const p of largest)keep[p]=1;
 for(let p=0;p<n*n;p++){const k=p*4,v=a[k+3];if(!keep[p]){a.fill(0,k,k+4);continue;}a[k+3]=Math.round(255*Math.max(0,Math.min(1,(v-16)/224)));if(a[k+3]===0)a.fill(0,k,k+4);}
 return a;
}
function guard(x,y,index){let g=1;for(const [l,t,r,b] of eyes[index])g*=smooth(Math.hypot(Math.max(l-x,0,x-r),Math.max(t-y,0,y-b))/12);return g;}
function sample(src,x,y,out){const x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0;out.fill(0);for(let j=0;j<2;j++)for(let i=0;i<2;i++){const xx=x0+i,yy=y0+j;if(xx<0||xx>=N||yy<0||yy>=N)continue;const k=(yy*N+xx)*4,w=(i?fx:1-fx)*(j?fy:1-fy)*src[k+3]/255;for(let c=0;c<3;c++)out[c]+=src[k+c]*w;out[3]+=w;}}
function bounds(frames,base){let l=S,t=S,r=-1,b=-1,peak=0;for(const f of frames){let count=0;for(let y=0;y<S;y++)for(let x=0;x<S;x++){const d=diff(f,base,(y*S+x)*4);if(!d)continue;l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);if(d>12)count++;}peak=Math.max(peak,count);}if(r<l||peak<12)throw Error('Inactive motion '+peak);const x=Math.max(0,l-4),y=Math.max(0,t-4);return {x,y,w:Math.min(S,r+5)-x,h:Math.min(S,b+5)-y,frames:frames.length,peak};}
function noNewHole(frame,base,label){const seen=new Uint8Array(S*S),queue=new Int32Array(S*S);for(let p=0;p<S*S;p++){if(seen[p]||frame[p*4+3]>=16)continue;let head=0,tail=0,old=false,edge=false;seen[p]=1;queue[tail++]=p;while(head<tail){const q=queue[head++],x=q%S,y=(q/S)|0;old||=base[q*4+3]<16;edge||=x===0||x===S-1||y===0||y===S-1;for(const n of [x>0?q-1:-1,x<S-1?q+1:-1,y>0?q-S:-1,y<S-1?q+S:-1]){if(n<0||seen[n]||frame[n*4+3]>=16)continue;seen[n]=1;queue[tail++]=n;}}if(!old&&!edge&&tail>3)throw Error(label+' new alpha island '+tail);}}
function checkDust(frame,label){
 const seen=new Uint8Array(S*S),q=new Int32Array(S*S);let main=0,other=0,count=0;
 for(let p=0;p<S*S;p++){if(seen[p]||frame[p*4+3]<16)continue;let head=0,tail=0;seen[p]=1;q[tail++]=p;while(head<tail){const k=q[head++],x=k%S,y=(k/S)|0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy;if(xx<0||xx>=S||yy<0||yy>=S)continue;const j=yy*S+xx;if(seen[j]||frame[j*4+3]<16)continue;seen[j]=1;q[tail++]=j;}}if(tail>main){other+=main;main=tail;}else other+=tail;count++;}
 if(other>12)throw Error(label+' detached alpha pixels '+other+' ('+count+' components)');
}
async function pack(frames,base,rect,path){const {x,y,w,h}=rect;const pieces=[];for(const [i,p] of frames.entries())pieces.push({input:await raw(p,S).extract({left:x,top:y,width:w,height:h}).png().toBuffer(),left:i*w,top:0});await sharp({create:{width:w*frames.length,height:h,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(pieces).webp({lossless:true}).toFile(path);const a=await sharp(path).ensureAlpha().raw().toBuffer();for(const [i,p] of frames.entries())for(let j=0;j<h;j++)for(let k=0;k<w;k++){const q=(j*w*frames.length+i*w+k)*4,d=((y+j)*S+x+k)*4;if(a[q+3]!==p[d+3])throw Error('atlas alpha mismatch '+path);if(a[q+3]>0)for(let c=0;c<3;c++)if(Math.abs(a[q+c]-p[d+c])*a[q+3]/255>3)throw Error('atlas visible RGB mismatch '+path);}}
function overlap(a,b){return a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h;}
export async function buildHairLayers(cel,closed,index,titleOut,name){
const original=cleanMatte(await sharp(cel).ensureAlpha().raw().toBuffer(),N),base=await resize(original),closed600=await resize(cleanMatte(await sharp(closed).ensureAlpha().raw().toBuffer(),N));
for(let y=0;y<S;y++)for(let x=0;x<S;x++){const k=(y*S+x)*4,ox=x*N/S,oy=y*N/S;if(!eyes[index].some(([l,t,r,b])=>ox>=l-5&&ox<=r+5&&oy>=t-5&&oy<=b+5)||diff(closed600,base,k)<=1)base.copy(closed600,k,k,k+4);}
await raw(base,S).webp({lossless:true}).toFile(titleOut+'/'+name+'-p3.10-open.webp');const locks=[],all=[];
for(const [id,[cx,cy,rx,ry,dx,dy]] of regions[index].entries()){const frames=[];for(let n=0;n<C;n++){if(n===3){frames.push(base);continue;}const phase=(n-3)/3,full=Buffer.from(original),tmp=[0,0,0,0];for(let y=Math.floor(cy-ry);y<Math.ceil(cy+ry);y++)for(let x=Math.floor(cx-rx);x<Math.ceil(cx+rx);x++){const r=((x-cx)/rx)**2+((y-cy)/ry)**2;if(r>=1)continue;const g=(1-r)**2*guard(x,y,index);if(g===0)continue;sample(original,x-phase*dx*g,y-phase*dy*g,tmp);const k=(y*N+x)*4,a=tmp[3];full[k+3]=Math.round(a*255);for(let c=0;c<3;c++)full[k+c]=a>1e-7?Math.round(tmp[c]/a):0;}
const pixels=await resize(full);for(let p=0;p<S*S;p++){const k=p*4;if(diff(closed600,base,k))base.copy(pixels,k,k,k+4);if((p<100*S||p>=490*S)&&diff(pixels,base,k))throw Error('protected silhouette '+name+' '+id);}noNewHole(pixels,base,name+' '+id+' '+n);checkDust(pixels,name+' '+id+' '+n);frames.push(pixels);}
const rect=bounds(frames,base);if(locks.some(other=>overlap(other,rect)))throw Error('overlap '+name+' '+id);const file=name+'-lock'+id+'-p3.10.webp';await pack(frames,base,rect,titleOut+'/'+file);locks.push({...rect,file});all.push(frames);console.log('P3.10 QA',name,id,rect);}
const blink=bounds([closed600],base);if(blink.w>200||blink.h>100)throw Error('blink scope');const patch=Buffer.alloc(blink.w*blink.h*4);for(let j=0;j<blink.h;j++)for(let i=0;i<blink.w;i++){const k=((blink.y+j)*S+blink.x+i)*4,d=(j*blink.w+i)*4;if(diff(closed600,base,k))closed600.copy(patch,d,k,k+4);}const blinkFile=name+'-blink-p3.10.webp';await sharp(patch,{raw:{width:blink.w,height:blink.h,channels:4}}).webp({lossless:true}).toFile(titleOut+'/'+blinkFile);
for(let trial=0;trial<14;trial++){const full=Buffer.from(base);for(const [i,r] of locks.entries()){const p=all[i][trial<7?trial:(trial+i*2)%C];for(let j=0;j<r.h;j++){const k=((r.y+j)*S+r.x)*4;p.copy(full,k,k,k+r.w*4);}}if(trial%2)for(let k=0;k<base.length;k+=4)if(diff(closed600,base,k))closed600.copy(full,k,k,k+4);noNewHole(full,base,name+' combined '+trial);checkDust(full,name+' combined '+trial);for(let k=0;k<100*S*4;k+=4)if(diff(full,base,k))throw Error('combined crown drift');}
await writeFile(titleOut+'/'+name+'-motion-p3.10.json',JSON.stringify({version:'p3.10',size:S,locks,blink:{...blink,file:blinkFile}}));console.log('P3.10 QA',name,'blink',blink,'14 combined poses');}
