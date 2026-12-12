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
