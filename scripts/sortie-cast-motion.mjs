import sharp from 'sharp';
// Hand-registered soft supports in the normalized 887px candidate cels.
// Hair only: crown, outside spikes, bun, and free side tendril. No face warp.
const regions=[
 [[.46,.10,.43,.17,1,.22],[.17,.28,.15,.19,.95,-.18],[.80,.20,.15,.18,1,.25],[.78,.40,.08,.12,.8,.15]],
 [[.48,.11,.43,.16,.80,.18],[.82,.24,.13,.18,1,.24],[.79,.58,.085,.18,1.1,.24],[.19,.57,.15,.14,.72,-.12]]
];
const N=600;
function displacement(x,y,index){
 let dx=0,dy=0;
 for(const [cx,cy,rx,ry,ax,ay] of regions[index]){
  const r=((x-cx)/rx)**2+((y-cy)/ry)**2;
  if(r>=1)continue;
  const w=(1-r)**2;
  dx+=w*ax;dy+=w*ay;
 }
 return [dx*11,dy*9];
}
export async function buildHairAtlas(cel,index,output){
 const src=await sharp(cel).resize(N,N).ensureAlpha().raw().toBuffer();
 const atlas=Buffer.alloc(N*N*9*4);
 const field=new Float32Array(N*N*2);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const [dx,dy]=displacement(x/N,y/N,index);const at=(y*N+x)*2;field[at]=dx;field[at+1]=dy;}
 for(let frame=0;frame<9;frame++){
  const wave=(frame-4)/4,ox=frame%3*N,oy=Math.floor(frame/3)*N;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const i=y*N+x,d=((oy+y)*N*3+ox+x)*4;
   const sx=x-wave*field[i*2],sy=y-wave*field[i*2+1];
   if(Math.abs(sx-x)+Math.abs(sy-y)<.001){src.copy(atlas,d,i*4,i*4+4);continue;}
   const x0=Math.floor(sx),y0=Math.floor(sy),fx=sx-x0,fy=sy-y0;
   let a=0,r=0,g=0,b=0;
   for(let j=0;j<2;j++)for(let k=0;k<2;k++){
    const xx=x0+k,yy=y0+j;if(xx<0||xx>=N||yy<0||yy>=N)continue;
    const at=(yy*N+xx)*4,w=(k?fx:1-fx)*(j?fy:1-fy)*src[at+3]/255;
    a+=w;r+=src[at]*w;g+=src[at+1]*w;b+=src[at+2]*w;
   }
   if(a>.001){atlas[d]=Math.round(r/a);atlas[d+1]=Math.round(g/a);atlas[d+2]=Math.round(b/a);atlas[d+3]=Math.round(a*255);}
  }
 }
 await sharp(atlas,{raw:{width:N*3,height:N*3,channels:4}}).webp({quality:94,alphaQuality:100}).toFile(output);
}
