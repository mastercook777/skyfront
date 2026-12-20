// Read-only source inventory. The build writes only the public review ledger.
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import sharp from 'sharp';
const {assets,acts}=JSON.parse(readFileSync('public/campaign-pv-data.json','utf8'));
const audio=JSON.parse(readFileSync('public/pv-review/r2/credits.json','utf8'));
const score=JSON.parse(readFileSync('public/pv-review/r3/credits.json','utf8'));
const plates=JSON.parse(readFileSync('public/pv-review/r2/art.json','utf8'));
const list={
 SKY:['op/sortie/sky-hd.webp','op/sortie/cloud-sea-v1.webp'],
 CG13:['op/cast-v2/pilot.webp','comms/vf02/helmet.png'],
 CG14:['hub/operator-duty-c2.webp','op/cast-v2/operator.webp'],
 CG15:['op/cast-v2/pilot.webp','op/cast-v2/pilot-helmet.webp'],
 COCKPIT:['op/cockpit-frame.webp','op/direction/pilot.webp'],
 SFX:[...['lift','carriage','fold'].map(k=>'op/audio/deck-'+k+'-331.wav'),...Object.keys(audio.files).map(k=>'pv-review/r2/'+k),...Object.keys(score.files).map(k=>'pv-review/r3/'+k)],
 EMBLEM:['src/faction-insignia.ts'],R7:['src/astra/wingman.ts'],
 REDSPAN:['src/lifeline-map.ts','src/pv/atlas.ts'],MAP:['src/pv/atlas.ts'],
 RIG:['src/vanguard-production.ts','src/transformation.ts','src/pv/service.ts'],
 TYPE:['src/pv/edit.ts'],AIR:['src/pv/stage.ts'],ESCORT:['src/pv/stage.ts']
};
for(const plate of plates){
 const file='pv-review/r2/'+plate.id+'.webp';
 const digest=createHash('sha256').update(readFileSync('public/'+file)).digest('hex');
 if(digest!==plate.reviewSha256)throw Error('PV review plate changed: '+file);
 list[plate.id]=[file,'src/pv/plate-review.ts','src/pv/stage.ts',plate.id==='CG12'?'src/pv/service.ts':'src/pv/civil.ts'];
}
const records=[];
for(const a of assets){
 const shots=acts.flatMap(act=>act.shots).filter(s=>s.ids.includes(a.id));
 const paths=list[a.id]??[/^CG0[1-9]|CG10/.test(a.id)?'src/pv/civil.ts':'src/pv/service.ts'];
 const files=[];
 for(const path of new Set([...paths,...(a.id.startsWith('CG')?['src/pv/picture.ts']:[])])){
  const code=path.startsWith('src/');
  const data=readFileSync(code?path:'public/'+path);
  if(path.endsWith('.mp3')&&createHash('sha256').update(data).digest('hex')!==(path.startsWith('pv-review/r3/')?score:audio).files[path.split('/').pop()])throw Error('PV audio changed: '+path);
  let metrics={};
  if(/webp|png/.test(path)){
   const {width,height}=await sharp(data).metadata();metrics={width,height};
  }else if(path.endsWith('.wav'))metrics={seconds:(data.length-44)/data.readUInt32LE(28)};
  files.push({path,...metrics,sha256:createHash('sha256').update(code?data.toString().replaceAll('\r\n','\n'):data).digest('hex')});
 }
 records.push({...a,owner:'Skyfront / Campaign',shots:shots.map(s=>s.id),version:a.id==='SFX'?'R2 Foley / R3 score':'PV-R1',state:'Composite for review only',files});
}
writeFileSync('public/campaign-pv-intake.json',JSON.stringify({plates,scoreCredits:'pv-review/r3/credits.json',audioCredits:'pv-review/r2/credits.json',sources:'Skyfront runtime and original procedural work. See art/README.md and docs/modules/campaign-pv.md.',records},null,2)+'\n');
