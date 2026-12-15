import sharp from 'sharp';
import {mkdir} from 'node:fs/promises';

// Separate runtime derivatives for OP V2 T. Start with the lossless approved
// drawings, before a lossy encoder can put block colours in the transparent
// surround. Preserve the V2 crop and fractional coverage of the ink edge.
export async function inkMatte(name){
 const target='public/op/cast-v2';
 await mkdir(target,{recursive:true});
 const {data,info:{width,height}}=await sharp('art/op/portraits/'+name+'-v2.png')
  .trim({background:'#00000000',threshold:4})
  .resize({width:960,height:960,fit:'inside',withoutEnlargement:true})
  .ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const n=width*height,visit=new Uint8Array(n),queue=new Int32Array(n);
 const root=Math.floor(height*.59)*width+Math.floor(width*.49);
 if(data[root*4+3]<200)throw Error('Missing torso anchor: '+name);
 let end=1,discarded=0;
 visit[root]=1;queue[0]=root;
 for(let i=0;i<end;i++){
  const p=queue[i],x=p%width,y=Math.floor(p/width);
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   if(x+dx<0||x+dx>=width||y+dy<0||y+dy>=height)continue;
   const j=p+dx+dy*width;
   if(!visit[j]&&data[j*4+3]>16){visit[j]=1;queue[end++]=j}
  }
 }
 for(let j=0;j<n;j++){
  const i=j*4;
  if(!visit[j]){
   if(data[i+3])discarded++;
   data.fill(0,i,i+4);
  }else data[i+3]=Math.min(255,Math.round((data[i+3]-16)*255/224));
 }
 const path=target+'/'+name+'-ink.png';
 await sharp(data,{raw:{width,height,channels:4}}).png({compressionLevel:9}).toFile(path);
 const check=await sharp(path).raw().toBuffer();
 if(!check.equals(data))throw Error('Ink matte changed on decode: '+name);
 console.log('V2 T matte',name,width,height,discarded,'fringe samples removed');
}
