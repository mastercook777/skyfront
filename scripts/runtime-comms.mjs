import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';

// One allowlist for the build hashes and the runtime mirror. Verify the
// approved radio bytes before either process can publish an updated take.
export function runtimeComms(root){
  const json=path=>JSON.parse(readFileSync(join(root,path),'utf8'));
  const report='voice-lab/rehearsal-r12/report.json';
  const rows=json(report);
  const pack='voice-review/p02-r7/';
  const selected=new Map(json(pack+'playlist.json').tracks.map(t=>[t.runtimeId,t]));
  const recordings=rows.map(row=>{
    if(row.phase!=='battle'){
      const path=row.files.radio;
      if(!/^(?:p01-r\d+|rehearsal-r12)\/[a-zA-Z0-9._-]+-radio\.mp3$/.test(path))throw Error('Invalid voice path');
      return 'voice-lab/'+path;
    }
    const {path,sha256}=selected.get(row.id).files.radio;
    if(!/^radio\/\d{2}-(op|pilot)\.[a-z0-9.]+\.mp3$/.test(path))throw Error('Invalid battle take');
    const hash=createHash('sha256').update(readFileSync(join(root,pack,path))).digest('hex');
    if(hash!==sha256)throw Error('Mismatched recording '+row.id);
    return pack+path;
  });
  if(rows.length!==23||new Set(recordings).size!==23||rows.filter(r=>r.phase==='battle').length!==15)
    throw Error('Unexpected production voice count');
  return [report,...recordings,'comms/front-c01.webp','comms/win-c02.webp','comms/danger-c02.webp'];
}
