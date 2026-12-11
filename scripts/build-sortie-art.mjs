import sharp from 'sharp';
import {mkdir} from 'node:fs/promises';
// Original candidate sheet retained in art/op; the two runtime images are
// exact half-frame crops, uniformly resized and encoded without stretching.
const source='art/op/sortie/release-key-poses-p2.29.png',out='public/op/sortie';
const {width,height}=await sharp(source).metadata();
if(width!==2172||height!==724)throw Error('Unexpected P2.29 cel sheet dimensions: '+width+'x'+height);
await mkdir(out,{recursive:true});
for(const [i,name] of ['release-ready','release-pressed'].entries()){
 await sharp(source).extract({left:i*1086,top:0,width:1086,height:724}).resize(720,480).webp({quality:93}).toFile(out+'/'+name+'.webp');
}
console.log('Sortie: generated two complete painted side-press cels (720×480)');
