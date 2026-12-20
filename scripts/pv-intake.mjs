// Read-only source inventory. The build writes only the public review ledger.
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import sharp from 'sharp';
const {assets,acts}=JSON.parse(readFileSync('public/campaign-pv-data.json','utf8'));
const audio=JSON.parse(readFileSync('public/pv-review/r2/credits.json','utf8'));
const score=JSON.parse(readFileSync('public/pv-review/r3/credits.json','utf8'));
const counterpoint=JSON.parse(readFileSync('public/pv-review/r4/credits.json','utf8'));
const plates=JSON.parse(readFileSync('public/pv-review/r2/art.json','utf8'));
const additions=JSON.parse(readFileSync('public/pv-review/plates/art.json','utf8'));
const acting=JSON.parse(readFileSync('public/pv-review/acting/art.json','utf8'));
const spots=JSON.parse(readFileSync('public/pv-review/plates/spots.json','utf8'));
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
for(const plate of additions){
 const file='pv-review/plates/'+plate.id+'.webp',id=plate.id==='FIELD'?'FIELD':plate.id.slice(0,4);
 if(createHash('sha256').update(readFileSync('public/'+file)).digest('hex')!==plate.reviewSha256)throw Error('PV candidate changed: '+file);
 list[id]??=[['CG11','FIELD'].includes(plate.id)?'src/pv/service.ts':'src/pv/civil.ts'];
 list[id].push(file,'src/pv/painted.ts','src/pv/plate-ids.ts');
 if(['CG02','CG03','CG05'].includes(id))list[id].push('src/pv/industry.ts');
}
for(const plate of acting){
 const file='pv-review/acting/'+plate.id+'.webp';
 if(createHash('sha256').update(readFileSync('public/'+file)).digest('hex')!==plate.reviewSha256)throw Error('PV cel changed: '+file);
 list[{22:'CG12',24:'CG13',25:'CG14',26:'CG15'}[plate.shot]].push(file);
 if(plate.id==='bayClean')list.CG15.push(file);
}
for(const id of ['CG12','CG13','CG14','CG15'])list[id].push('src/pv/acting.ts');
list.RESCUE=['src/pv/grip.ts','src/pv/stage.ts'];
list.RIG.push('src/pv/grip.ts');
list.SFX.push(...Object.keys(counterpoint.files).map(k=>'pv-review/r4/'+k));
list.SFX.push(...Object.keys(spots.files).map(k=>'pv-review/plates/'+k));
const records=[];
for(const a of assets){
 const shots=acts.flatMap(act=>act.shots).filter(s=>s.ids.includes(a.id));
 const paths=list[a.id]??[/^CG0[1-9]|CG10/.test(a.id)?'src/pv/civil.ts':'src/pv/service.ts'];
 const files=[];
 for(const path of new Set([...paths,...(a.id.startsWith('CG')?['src/pv/picture.ts']:[])])){
  const code=path.startsWith('src/');
  const data=readFileSync(code?path:'public/'+path);
  if(path.endsWith('.mp3')&&createHash('sha256').update(data).digest('hex')!==(path.startsWith('pv-review/plates/')?spots:path.startsWith('pv-review/r4/')?counterpoint:path.startsWith('pv-review/r3/')?score:audio).files[path.split('/').pop()])throw Error('PV audio changed: '+path);
  let metrics={};
  if(/webp|png/.test(path)){
   const {width,height}=await sharp(data).metadata();metrics={width,height};
  }else if(path.endsWith('.wav'))metrics={seconds:(data.length-44)/data.readUInt32LE(28)};
  files.push({path,...metrics,sha256:createHash('sha256').update(code?data.toString().replaceAll('\r\n','\n'):data).digest('hex')});
 }
 records.push({...a,owner:'Skyfront / Campaign',shots:shots.map(s=>s.id),version:a.id==='SFX'?'R2 + P1 Foley / R3 + R4 score':a.id.startsWith('CG')?'Review plates':'PV-R1',state:'Composite for review only',files});
}
writeFileSync('public/campaign-pv-intake.json',JSON.stringify({plates,acting,additionalPlates:additions,spotCredits:'pv-review/plates/spots.json',scoreCredits:'pv-review/r3/credits.json',score4Credits:'pv-review/r4/credits.json',audioCredits:'pv-review/r2/credits.json',sources:'Skyfront runtime and original procedural work. See art/README.md and docs/modules/campaign-pv.md.',records},null,2)+'\n');
