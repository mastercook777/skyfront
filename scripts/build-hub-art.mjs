import sharp from 'sharp';
import {readFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const source='art/hub/candidates/service-bay-p3.png',out='public/hub';
const bytes=await readFile(source);
const digest=createHash('sha256').update(bytes).digest('hex');
if(digest!=='fca3e4cb3eeb3110162423a0d29ff214874281ac6d3ce963b656d038cfcc2a83')throw Error('Unexpected P3 painted bay master');
const {width,height}=await sharp(bytes).metadata();
if(width!==1672||height!==941)throw Error('Unexpected P3 painted bay framing');
await mkdir(out,{recursive:true});await sharp(bytes).webp({quality:91}).toFile(out+'/service-bay-p3.webp');
console.log('Command Hub P3: registered 1672×941 painted candidate, original hash verified');

// P5 art trials: verified original bay and a separate illustrated near-side frame.
async function verified(file,hash){const data=await readFile(file);if(createHash('sha256').update(data).digest('hex')!==hash)throw Error('Unexpected P5 art master '+file);const meta=await sharp(data).metadata();if(meta.width!==1672||meta.height!==941)throw Error('Unexpected P5 art framing '+file);return data;}
const p5=await verified('art/hub/candidates/service-bay-p5.png','4fab32e8a4b93831a1e6921bb559f020890020f1aa0960f7c4309db18e4437f9');
const room=await verified('art/hub/candidates/bridge-interior-p5.png','07d1391de6accdcc7fad86f70758928cdd0d0ee1e9b74174f674328da4b8a752');
await sharp(p5).webp({quality:87}).toFile(out+'/service-bay-p5.webp');
// Keep only the genuinely near-side beams; do not composite the second painting's bay or rail gaps.
const mask=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1672" height="941" viewBox="0 0 1672 941"><path fill="white" d="M0 0H1672V145L1635 283 1560 545 1490 630 1422 652 1415 622 1490 548 1564 233 1536 139 1350 119 1100 89 870 66 650 44 410 23 204 5 0 233Z"/><path fill="white" d="M0 156L29 268 52 412 85 546 117 657 135 687 0 687Z"/></svg>');
await sharp(room).ensureAlpha().composite([{input:mask,blend:'dest-in'}]).webp({quality:87}).toFile(out+'/bridge-interior-p5.webp');
console.log('Command Hub P5: isolated original art, registered bay and alpha near-side beams');
