import sharp from 'sharp';
import {readFile,mkdir,rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const source='art/hub/candidates/service-bay-p3.png',out='public/hub';
const bytes=await readFile(source);
const digest=createHash('sha256').update(bytes).digest('hex');
if(digest!=='fca3e4cb3eeb3110162423a0d29ff214874281ac6d3ce963b656d038cfcc2a83')throw Error('Unexpected P3 painted bay master');
const {width,height}=await sharp(bytes).metadata();
if(width!==1672||height!==941)throw Error('Unexpected P3 painted bay framing');
await mkdir(out,{recursive:true});await sharp(bytes).webp({quality:91}).toFile(out+'/service-bay-p3.webp');
console.log('Command Hub P3: registered 1672×941 painted candidate, original hash verified');

// P5 bay trial retained; rejected second interior candidate is not a runtime asset.
async function verified(file,hash){const data=await readFile(file);if(createHash('sha256').update(data).digest('hex')!==hash)throw Error('Unexpected P5 art master '+file);const meta=await sharp(data).metadata();if(meta.width!==1672||meta.height!==941)throw Error('Unexpected P5 art framing '+file);return data;}
const p5=await verified('art/hub/candidates/service-bay-p5.png','4fab32e8a4b93831a1e6921bb559f020890020f1aa0960f7c4309db18e4437f9');
await sharp(p5).webp({quality:87}).toFile(out+'/service-bay-p5.webp');
// Also remove any stale derivative in a reused local build directory.
await rm(out+'/bridge-interior-p5.webp',{force:true});
console.log('Command Hub: registered P5 bay; rejected interior derivative excluded');

// P10: independent foreground, no baked bay, subjects or UI. Chroma-key only the vivid green.
// The full-size source is retained separately; a single alpha WebP is the runtime layer.
const p10=await verified('art/hub/candidates/bridge-foreground-p10.png','6979214193ac3eb472d10e6e0ea52b89e604f1b623280da36fa6012d74badbbe');
const {data:rgb,info}=await sharp(p10).removeAlpha().toColourspace('srgb').raw().toBuffer({resolveWithObject:true});
if(info.channels!==3)throw Error('Unexpected P10 chroma source channels');
const rgba=Buffer.alloc(info.width*info.height*4);let open=0;
for(let i=0,j=0;i<rgb.length;i+=3,j+=4){
 const r=rgb[i],g=rgb[i+1],b=rgb[i+2],other=Math.max(r,b);
 const key=Math.max(0,Math.min(1,(g-other-25)/130));
 rgba[j]=r;rgba[j+1]=Math.min(g,other+25+130*(1-key));rgba[j+2]=b;rgba[j+3]=Math.round(255*(1-key));
 if(rgba[j+3]===0)open++;
}
const alphaAt=(x,y)=>rgba[(y*info.width+x)*4+3];
if(open/(info.width*info.height)<.23||open/(info.width*info.height)>.32||alphaAt(600,300)!==0||alphaAt(300,300)!==0||alphaAt(100,100)!==255)throw Error('P10 aperture mask validation failed');
await sharp(rgba,{raw:{width:info.width,height:info.height,channels:4}}).webp({quality:90,alphaQuality:100}).toFile(out+'/bridge-foreground-p10.webp');
console.log('Command Hub P10: original hash, two transparent panes and opaque cabin verified');
