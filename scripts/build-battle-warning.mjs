import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
// The originals stay untouched. Runtime candidates retain original rate and
// channel layout; only gain, timing, tail envelope and PCM24 -> PCM16 change.
const dir='art/audio/sortie/',out='public/op/audio/',rate=48000,seconds=6.5,n=rate*seconds;
async function master(name,hash,channels){
 const b=await readFile(dir+name);
 if(createHash('sha256').update(b).digest('hex')!==hash)throw Error('Master integrity: '+name);
 if(b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WAVE')throw Error('Not WAVE');
 let fmt,data;
 for(let p=12;p+8<=b.length;){const id=b.toString('ascii',p,p+4),len=b.readUInt32LE(p+4),start=p+8;if(id==='data'){const end=Math.min(start+len,b.length);data=b.subarray(start,end);if(end<start+len)console.log('Source declares a longer data chunk; retaining only actual complete PCM frames:',name,end-start,'of',len);if(fmt)break;}else{if(start+len>b.length)throw Error('Invalid WAV metadata chunk');if(id==='fmt ')fmt=b.subarray(start,start+len);}p=start+len+(len%2);}
 if(!fmt||!data||![1,65534].includes(fmt.readUInt16LE(0))||fmt.readUInt16LE(2)!==channels||fmt.readUInt32LE(4)!==rate||fmt.readUInt16LE(14)!==24)throw Error('Unexpected master format');
 return {frames:Math.floor(data.length/(3*channels)),channels,get:(i,c)=>data.readIntLE((i*channels+c)*3,3)/8388608};
}
function make(s,starts,gain){
 const channels=s.channels,buffer=Buffer.alloc(44+n*channels*2);
 buffer.write('RIFF',0);buffer.writeUInt32LE(buffer.length-8,4);buffer.write('WAVEfmt ',8);buffer.writeUInt32LE(16,16);buffer.writeUInt16LE(1,20);buffer.writeUInt16LE(channels,22);buffer.writeUInt32LE(rate,24);buffer.writeUInt32LE(rate*channels*2,28);buffer.writeUInt16LE(channels*2,32);buffer.writeUInt16LE(16,34);buffer.write('data',36);buffer.writeUInt32LE(n*channels*2,40);
 const offsets=starts.map(t=>Math.round(t*rate));let peak=0;
 for(let i=0;i<n;i++){const t=i/rate,fade=Math.max(0,Math.min(1,(seconds-t)/.32));for(let c=0;c<channels;c++){let x=0;for(const offset of offsets){const j=i-offset;if(j>=0&&j<s.frames)x+=s.get(j,c)*Math.min(1,j/(rate*.005));}x*=gain*fade;peak=Math.max(peak,Math.abs(x));buffer.writeInt16LE(Math.max(-32768,Math.min(32767,Math.round(x*32767))),44+(i*channels+c)*2);}}
 if(peak>.65||peak<.15)throw Error('Unexpected candidate peak '+peak);return buffer;
}
const a=await master('420650__kinoton__red-alert-klaxon-3.wav','390af5b14ee1175df38efd96ed31251e9357da2188a0daca83bb4f9a6cbf9418',2);
const b=await master('832414__qubodup__factory-warning-buzzer.wav','d69d06b9d0d5b6b1ee23ab6d4df3772e296c039884388aa861ae73c7e0a6de63',1);
await mkdir(out,{recursive:true});
for(const [name,s,starts,gain] of [['sortie-alert-a.wav',a,[0],.64],['sortie-alert-b.wav',b,[.32,2.52,4.72],.48]]){
 const wav=make(s,starts,gain);await writeFile(out+name,wav);console.log('BS04 candidate',name,wav.length,createHash('sha256').update(wav).digest('hex'));
}
