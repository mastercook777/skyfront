import {readFile,copyFile,mkdir} from 'node:fs/promises';
import {join,dirname} from 'node:path';
const dest=process.argv[2];if(!dest)throw Error('Missing destination');
const report='voice-lab/rehearsal-r12/report.json';
const rows=JSON.parse(await readFile(join('dist',report),'utf8'));
if(rows.length!==23)throw Error('Unexpected production voice count');
for(const path of [report,...new Set(rows.map(row=>'voice-lab/'+row.files.radio))]){
 if(!/^voice-lab\/(?:rehearsal-r12\/report\.json|(?:p01-r\d+|rehearsal-r12)\/[a-zA-Z0-9._-]+-radio\.mp3)$/.test(path))throw Error('Invalid voice path');
 await mkdir(dirname(join(dest,path)),{recursive:true});await copyFile(join('dist',path),join(dest,path));
}
console.log('Copied production catalog and 23 radio recordings');
