import {bastionResults} from './bastion-radio';
import {audioContext} from './runtime-audio';
import {fetchAssetBlob} from './asset-network';
import {selected,type RadioLine} from './battle-radio';
import type {Outcome} from './match';

export type Result=Exclude<Outcome,'playing'>;

// P02-R7 radio masters. Each exposure starts on a 40 ms tick from decoded sample zero.
const tracks:RadioLine[]=[
 {take:'op.victory.r5c',label:'Mission complete',keys:[
  [0,0],[2,2],[5,1],[8,2],[11,1],[14,4],[17,0],[21,2],[24,1],[26,0],
  [40,4],[42,2],[45,1],[47,2],[50,1],[51,2],[54,0]]},
 {take:'pilot.victory',label:'Nice work',keys:[
  [0,0],[9,3],[12,1],[16,4],[19,0],[21,2],[24,1],[26,4],[28,2],[31,0],
  [38,2],[41,1],[43,3],[46,1],[47,4],[50,1],[52,0]]},
 {take:'op.defeat.d3',label:'Mission lost',keys:[
  [0,0],[2,2],[5,1],[7,2],[9,1],[10,4],[13,2],[16,1],[19,0],
  [32,4],[35,2],[37,0],[38,3],[40,1],[42,0]]},
 {take:'pilot.defeat',label:'Understood',keys:[
  [0,0],[10,2],[12,1],[14,2],[16,1],[18,4],[21,1],[22,0],
  [33,4],[35,1],[37,2],[39,1],[40,2],[42,0],[43,2],[45,1],[48,3],[51,1],[53,0]]},
 {take:'op.draw.r5d',label:'Return to base',keys:[
  [0,0],[2,3],[5,2],[7,1],[9,0],[10,2],[13,1],[15,0],
  [23,1],[25,2],[27,4],[30,1],[32,4],[34,0],[35,2],[38,1],[41,0]]}
];
export const resultVoices=tracks.map(track=>{
 const row=selected.find(t=>t.take===track.take);
 if(!row)throw Error('Missing result take '+track.take);
 const role=row.runtimeId.startsWith('pilot.')?'pilot' as const:'operator' as const;
 return {...track,role,id:row.runtimeId,text:row.text,path:'voice-review/p02-r7/'+row.files.radio.path};
});
export function resultLines(result:Result,timed:boolean,bastion=false){
 // "Time's up" would be incorrect on simultaneous HQ loss.
 if(result==='draw'&&!timed)return [];
 const rows=resultVoices.filter(line=>line.id.endsWith('.'+result));
 return bastion?[...rows.filter(line=>line.role==='operator'),...bastionResults.filter(line=>line.id==='pilot.'+result)]:rows;
}

// The Hub prewarm and the report share decoded masters, including in-flight requests.
const buffers=new Map<string,Promise<AudioBuffer>>();
export function resultBuffer(line:typeof resultVoices[number]){
 const cached=buffers.get(line.take);
 if(cached)return cached;
 const job=fetchAssetBlob(import.meta.env.BASE_URL+line.path)
  .then(blob=>blob.arrayBuffer()).then(bytes=>audioContext().decodeAudioData(bytes));
 buffers.set(line.take,job);
 job.catch(()=>buffers.delete(line.take));
 return job;
}
