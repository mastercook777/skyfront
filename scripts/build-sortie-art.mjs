import sharp from 'sharp';
import {mkdir,copyFile,readFile,writeFile} from 'node:fs/promises';
import {inkMatte} from './ink-matte.mjs';
import {buildHairLayers} from './sortie-cast-motion.mjs';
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

// Isolated Title review candidates, not replacements for the locked OP inserts.
const titleOut='public/op/title';await mkdir(titleOut,{recursive:true});
const operatorSource='art/op/candidates/title-operator-p3.1.png';const info=await sharp(operatorSource).metadata();if(!info.hasAlpha)throw Error('Title operator must have alpha');
await sharp(operatorSource).trim({background:'#00000000',threshold:4}).resize({width:800,height:900,fit:'inside',withoutEnlargement:true}).webp({quality:93,alphaQuality:100}).toFile(titleOut+'/operator-p3.1.webp');
await copyFile('art/op/candidates/skyfront-p3.1.svg',titleOut+'/skyfront-p3.1.svg');
for(const n of ['a','c']){const file='skyfront-logo-'+n+'-r2.svg';await copyFile('art/op/candidates/'+file,titleOut+'/'+file);}
// R3: audit the real SVG raster at a small phone-sized width; preserve R2 and C.
const logoR2='art/op/candidates/skyfront-logo-a-r2.svg',logoR3='art/op/candidates/skyfront-logo-a-r3.svg';
const [r2svg,r3svg]=await Promise.all([readFile(logoR2,'utf8'),readFile(logoR3,'utf8')]);
const glyphPaths=s=>Array.from(s.matchAll(/<path id="letter-[^"]+" d="([^"]+)"/g),m=>m[1]);
if(glyphPaths(r3svg).length!==8||JSON.stringify(glyphPaths(r2svg))!==JSON.stringify(glyphPaths(r3svg)))throw Error('R3 changed approved A wordmark geometry');
if(/<(image|text|script)\b/.test(r3svg)||!r3svg.includes('id="fighter-canopy"')||!r3svg.includes('id="fighter-engines"'))throw Error('R3 vector audit failed');
async function phoneLogoAudit(path){
 const {data,info}=await sharp(path).resize({width:240}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 let dark=0,clear=0,clipped=0;for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){
  const i=(y*info.width+x)*4,a=data[i+3],l=.2126*data[i]+.7152*data[i+1]+.0722*data[i+2];
  if(a>=220&&l<85)dark++;if(a===0)clear++;if((x===0||y===0||x===info.width-1||y===info.height-1)&&a>80)clipped++;
 }
 if(clear<info.width*info.height*.35||clipped)throw Error('Logo transparency or edge clipping '+path);
 return dark;
}
const oldDark=await phoneLogoAudit(logoR2),newDark=await phoneLogoAudit(logoR3);
if(newDark<=oldDark)throw Error('R3 must increase opaque dark separation at phone width');
await copyFile(logoR3,titleOut+'/skyfront-logo-a-r3.svg');
console.log('Sortie A R3: eight unchanged glyphs, transparent 240px raster and increased dark separation '+oldDark+' -> '+newDark);
// R4 changes the aircraft group only, keeping all accepted R3 lettering and contrast.
const logoR4='art/op/candidates/skyfront-logo-a-r4.svg',r4svg=await readFile(logoR4,'utf8');
const stableLogo=s=>s.replace(/<title id="title">[^<]*<\/title>/,'').replace(/<desc id="desc">[^<]*<\/desc>/,'').replace(/<g id="aircraft-and-contrails">[\s\S]*?(?=<g id="speed-marks">)/,'');
if(stableLogo(r3svg)!==stableLogo(r4svg))throw Error('R4 modified protected R3 logo art');
if(!r4svg.includes('data-view="front-quarter"')||!r4svg.includes('id="fighter-side"')||!r4svg.includes('id="near-wing"')||!r4svg.includes('id="far-wing"'))throw Error('R4 quarter-view vector audit failed');
const r4Dark=await phoneLogoAudit(logoR4);
if(r4Dark<newDark*.9)throw Error('R4 degraded R3 contrast proxy');
await copyFile(logoR4,titleOut+'/skyfront-logo-a-r4.svg');
console.log('Sortie A R4: protected R3 logo geometry and contrast, front-quarter fighter; 240px dark pixels '+r4Dark);
// R5 restores R3 airframe exactly, correcting only the two engine trails.
const logoR5='art/op/candidates/skyfront-logo-a-r5.svg',r5svg=await readFile(logoR5,'utf8');
const protectedR3=s=>s.replace(/<title id="title">[^<]*<\/title>/,'').replace(/<desc id="desc">[^<]*<\/desc>/,'').replace(/<!--[\s\S]*?-->/g,'').replace(/<path id="(?:cool|warm)-contrail"[^>]*\/>/g,'');
if(protectedR3(r3svg)!==protectedR3(r5svg))throw Error('R5 must preserve every R3 path except the two trails');
for(const [id,expectedY] of [['cool',-16],['warm',16]]){
 const path=r5svg.match(new RegExp('<path id="'+id+'-contrail"[^>]*\\/>'))?.[0];
 const coords=path?.match(/d="M(-?\d+) (-?\d+) L(-?\d+) (-?\d+) L(-?\d+) (-?\d+) Z"/)?.slice(1).map(Number);
 if(!path?.includes('transform="translate(1140 376) rotate(-17)"')||!coords)throw Error('R5 missing registered trail '+id);
 const [tipX,tipY,rootX,rootY1,rootX2,rootY2]=coords;
 if(tipX>=-113||tipY!==expectedY||rootX!==-109||rootX2!==rootX||(rootY1+rootY2)/2!==expectedY||Math.abs(rootY2-rootY1)!==10)throw Error('R5 trail not centered on the engine axis '+id);
}
const r5Dark=await phoneLogoAudit(logoR5);
if(r5Dark<newDark*.9)throw Error('R5 degraded R3 contrast proxy');
await copyFile(logoR5,titleOut+'/skyfront-logo-a-r5.svg');
console.log('Sortie A R5: exact R3 aircraft, twin nozzle-aligned aft trails; 240px dark pixels '+r5Dark);
// R6: producer accepted R5 airframe and exhaust; only move their common group.
const logoR6='art/op/candidates/skyfront-logo-a-r6.svg',r6svg=await readFile(logoR6,'utf8');
if(r6svg.replace('SKYFRONT — A R6','SKYFRONT — A R5').replace('<g id="aircraft-and-contrails" transform="translate(0 -32)">','<g id="aircraft-and-contrails">')!==r5svg||!r6svg.includes('id="aircraft-and-contrails" transform="translate(0 -32)"'))throw Error('R6 must only translate the accepted R5 aircraft/exhaust group');
const r6Dark=await phoneLogoAudit(logoR6);
if(r6Dark<r5Dark*.95)throw Error('R6 degraded R5 contrast proxy');
await copyFile(logoR6,titleOut+'/skyfront-logo-a-r6.svg');
console.log('Sortie A R6: exact R5 group shifted upward 32 SVG units; 240px dark pixels '+r6Dark);
// P3.16: exact producer-approved R6 master; separate optical effect only.
const approvedLogo='art/op/title/skyfront.svg',approvedSvg=await readFile(approvedLogo,'utf8');
if(approvedSvg!==r6svg)throw Error('Approved R6 master changed');
const approvedPaths=glyphPaths(approvedSvg);
if(approvedPaths.length!==8||!approvedPaths[7].includes('1386,471'))throw Error('R6 wordmark or T glint anchor changed');
const maskSvg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 263 1408 490">'+approvedPaths.map(d=>'<path d="'+d+'" fill="white" fill-rule="evenodd"/>').join('')+'</svg>';
await writeFile(titleOut+'/skyfront-r6-wordmark-mask.svg',maskSvg);
// Verify the mask is actually letter-only, transparent outside and nonempty at phone scale.
const wordmarkMask=await sharp(Buffer.from(maskSvg)).resize({width:240}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
const logoAlphaAt=(x,y)=>wordmarkMask.data[(Math.floor(y*wordmarkMask.info.height)*wordmarkMask.info.width+Math.floor(x*wordmarkMask.info.width))*4+3];
if(logoAlphaAt(.81,.17)!==0||logoAlphaAt(.50,.05)!==0||logoAlphaAt(.20,.40)<180)throw Error('R6 letter mask registration failed');
const titleHtml=await readFile('sortie.html','utf8');
const inlineClip=titleHtml.match(/<clipPath id="title-fx-wordmark"[\s\S]*?<\/clipPath>/)?.[0];
const masterClip=approvedSvg.match(/<clipPath id="wordmark-clip"[\s\S]*?<\/clipPath>/)?.[0];
if(!inlineClip||inlineClip.replace('title-fx-wordmark','wordmark-clip')!==masterClip||!titleHtml.includes('transform="translate(1386 471)"'))throw Error('Inline Title optics not registered to approved R6');
console.log('Sortie: approved R6 unchanged; exact eight-glyph optical mask and inline clip registered');
console.log('Sortie: generated isolated Title candidate assets');

 // P3.3: two independent, non-overlapping transparent portrait cels in one
 // production sheet (not a concept board). Retain the exact original source.
 const castSource='art/op/candidates/title-cast-p3.3.png';
 const castMeta=await sharp(castSource).metadata();
 if(castMeta.width!==1774||castMeta.height!==887||!castMeta.hasAlpha)throw Error('Unexpected P3.3 cast sheet');
 // Hand-registered closed-eye cels. Preserve eyebrows, facial silhouette,
 // mouth, headset, and every other pixel; never squash the eyes or face.
 const eyelids=[
 `<path fill="#dbab80" d="M417 266 Q451 251 481 259 Q492 261 504 271 L500 284 Q497 294 490 298 Q453 294 429 281Z"/><path fill="none" stroke="#38261d" stroke-width="2.6" stroke-linecap="round" d="M418 266 Q454 291 483 289 Q494 287 501 276"/><path fill="#d7a67a" d="M568 310 Q579 297 595 300 Q611 303 616 320 L612 333 Q606 343 595 338 Q577 331 568 310Z"/><path fill="none" stroke="#38261d" stroke-width="2.3" stroke-linecap="round" d="M570 311 Q584 331 599 332 Q608 332 613 322"/>`,
 `<g transform="translate(-887 0)"><path fill="#ebba97" d="M1354 288 Q1386 273 1417 278 Q1435 281 1447 293 Q1444 305 1433 323 Q1394 326 1363 310Z"/><path fill="none" stroke="#372921" stroke-width="2.8" stroke-linecap="round" d="M1356 288 Q1393 317 1425 316 Q1436 313 1443 300"/><path fill="#e8b590" d="M1510 321 Q1526 312 1540 318 Q1556 321 1558 338 L1551 354 Q1538 361 1527 353 Q1515 346 1510 321Z"/><path fill="none" stroke="#372921" stroke-width="2.4" stroke-linecap="round" d="M1512 322 Q1526 346 1541 349 Q1550 347 1556 338"/></g>`
 ];
 for(const [i,name] of ['pilot','operator'].entries()){
  const cel=await sharp(castSource).extract({left:i*887,top:0,width:887,height:887}).png().toBuffer();
  const closed=await sharp(cel).composite([{input:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="887" height="887">'+eyelids[i]+'</svg>')}]).png().toBuffer();
  for(const [suffix,art] of [['open',cel],['closed',closed]])await sharp(art).resize(720,720).webp({quality:94,alphaQuality:100}).toFile(titleOut+'/'+name+'-p3.3-'+suffix+'.webp');
  for(const [suffix,art] of [['open',cel],['closed',closed]])await sharp(art).resize(600,600).webp({lossless:true}).toFile(titleOut+'/'+name+'-p3.5-'+suffix+'.webp');
  await buildHairLayers(cel,closed,i,titleOut,name);
 }
 // Preserve the accepted operator cut-in registration, exact face and bridge
 // lighting; only repaint the visible cream uniform panels to dusty rose.
 // The lossless derivative keeps all unmasked decoded source pixels intact.
 const original=await sharp('public/op/operator.jpg').removeAlpha().raw().toBuffer({resolveWithObject:true});
 const ow=original.info.width,oh=original.info.height;
 const mask=await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+ow+'" height="'+oh+'" viewBox="0 0 960 540"><path d="M141 540 L154 515 Q186 504 211 501 Q242 495 268 488 L284 471 Q299 478 316 492 L346 510 L368 540Z M291 453 Q303 455 316 465 L351 494 L390 521 L408 540 L371 540 L338 518 L308 486Z M401 502 L429 513 L459 520 L486 540 L411 540Z M480 505 L510 515 L542 522 L564 540 L503 540Z" fill="white"/></svg>')).ensureAlpha().raw().toBuffer();
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 for(let i=0;i<ow*oh;i++){
  const o=i*3,r=original.data[o],g=original.data[o+1],b=original.data[o+2],l=.25*r+.6*g+.15*b;
  const gold=1-smooth((r-g-15)/28)*smooth((g-b-10)/20);
  const weight=mask[i*4+3]/255*smooth((l-26)/42)*gold*.96;
  // Restore a visible rose body even on shaded blue cloth, retaining painted luminance.
  const target=[Math.min(255,l*1.19+27),Math.min(255,l*.78+12),Math.min(255,l*.83+14)];
  for(let c=0;c<3;c++)original.data[o+c]=Math.round(original.data[o+c]*(1-weight)+target[c]*weight);
 }
 await sharp(original.data,{raw:{width:ow,height:oh,channels:3}}).webp({lossless:true}).toFile(out+'/operator-rose-p3.4.webp');
 console.log('Sortie P3.10: complete local art, measured patch bounds, protected blink and full-frame audit; locked cut-in');

// Isolated new cast review; preserve transparent master PNGs.
const castV2Out='public/op/cast-v2';await mkdir(castV2Out,{recursive:true});
for(const name of ['pilot','pilot-helmet','operator']){
 if(name!=='pilot-helmet')await inkMatte(name);
 const input='art/op/portraits/'+name+'-v2.png';
 const meta=await sharp(input).metadata();if(!meta.hasAlpha)throw Error('Missing cast v2 alpha: '+name);
 await sharp(input).trim({background:'#00000000',threshold:4}).resize({width:960,height:960,fit:'inside',withoutEnlargement:true}).webp({quality:93,alphaQuality:100}).toFile(castV2Out+'/'+name+'.webp');
}
