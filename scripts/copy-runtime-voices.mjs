import {runtimeComms} from './runtime-comms.mjs';
import {copyFile,mkdir} from 'node:fs/promises';
import {join,dirname} from 'node:path';
const dest=process.argv[2];if(!dest)throw Error('Missing destination');
for(const path of runtimeComms('dist')){
 await mkdir(dirname(join(dest,path)),{recursive:true});await copyFile(join('dist',path),join(dest,path));
}
console.log('Copied production catalog, 23 radio recordings and 3 portrait sheets');
