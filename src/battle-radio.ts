import {tracks} from './rose-mouth-track';
import playlist from '../public/voice-review/p02-r7/playlist.json?raw';

// C01. Ticks start at decoded radio sample zero (40 ms each).
// Rest / small / mid / open / rounded. Holds include leading radio noise.
export type RadioLine={
  take:string; label:string; keys:readonly (readonly [number,number])[];
};
export const lines:RadioLine[]=[
  {take:tracks[1].take,label:'总部危急 A',keys:tracks[1].keys},
  {take:'pilot.shotdown.b.r6p2',label:'坠机 A',
    keys:[[0,0],[1,1],[2,3],[6,2],[7,0],[8,2],[10,1],[12,0],[16,2],[18,0],[19,1],[20,4],[23,2],[25,1],[27,3],[30,4],[32,1],[34,0]]},
  {take:'op.capture.original.r5e',label:'占领 A',
    keys:[[0,0],[1,2],[2,3],[5,4],[6,0],[7,4],[10,2],[12,1],[15,2],[17,1],[19,4],[22,2],[25,1],[27,0]]},
  {take:'op.capture.alt.r6f3',label:'占领 B',
    keys:[[0,0],[1,4],[3,2],[5,1],[7,2],[10,1],[12,2],[14,3],[17,4],[19,0],[21,4],[24,2],[26,1],[30,0]]},
  {take:'op.post.lost.original.r5g',label:'丢失据点 A',
    keys:[[0,0],[1,4],[3,2],[5,1],[6,3],[9,2],[11,1],[13,2],[15,3],[18,4],[20,0],[21,4],[24,2],[26,1],[29,0]]},
  {take:'op.post.lost.alt.r5h',label:'丢失据点 B',
    keys:[[0,0],[1,2],[4,1],[6,2],[9,1],[10,0],[11,2],[14,3],[17,1],[19,0],[20,2],[24,1],[26,3],[30,2],[32,4],[34,0],[35,4],[38,2],[40,1],[44,0]]},
  {take:'op.hq.attack.original.r5i',label:'总部遇袭 A',
    keys:[[0,0],[1,3],[4,4],[6,1],[7,2],[10,1],[14,4],[18,2],[21,1],[23,2],[26,1],[28,2],[30,1],[33,3],[37,2],[39,1],[42,0]]},
  {take:'op.hq.attack.alt.r5j',label:'总部遇袭 B',
    keys:[[0,0],[1,2],[4,1],[5,0],[6,2],[9,1],[11,4],[14,2],[16,1],[19,2],[21,1],[22,2],[25,1],[27,3],[30,4],[32,1],[34,2],[38,1],[40,4],[45,1],[47,0]]},
  {take:'op.hq.critical.alt.r5k',label:'总部危急 B',
    keys:[[0,0],[1,3],[4,4],[6,1],[7,2],[11,1],[14,4],[18,1],[20,4],[23,1],[25,4],[28,2],[30,0],[31,3],[34,1],[37,3],[41,2],[45,1],[48,0]]},
  {take:'op.hero.critical.original.r5l',label:'机体警报 A',
    keys:[[0,0],[1,4],[3,3],[6,1],[8,3],[12,4],[14,1],[16,0],[23,4],[26,1],[28,2],[31,1],[33,4],[36,0],[37,3],[40,1],[42,3],[45,0],[46,2],[50,1],[54,0]]},
  {take:'op.hero.critical.alt.r5m',label:'机体警报 B',
    keys:[[0,0],[1,1],[3,3],[7,2],[9,1],[10,3],[13,2],[15,1],[17,0],[25,4],[29,2],[32,1],[35,2],[38,1],[40,2],[43,1],[46,3],[49,0],[51,2],[54,1],[57,0]]},
  {take:'pilot.takedown.a',label:'击落 A',
    keys:[[0,0],[16,1],[17,3],[20,4],[23,1],[26,2],[28,3],[32,2],[34,1],[37,0]]},
  {take:'pilot.takedown.b',label:'击落 B',
    keys:[[0,0],[3,1],[4,3],[7,1],[9,0],[10,2],[13,1],[16,3],[20,2],[22,1],[23,0]]},
  {take:'pilot.takedown.c1',label:'击落 C',
    keys:[[0,0],[12,1],[13,3],[15,4],[17,1],[18,3],[21,1],[23,2],[25,1],[27,3],[30,2],[32,1],[34,0]]},
  {take:'pilot.shotdown.alt.r6p4',label:'坠机 B',
    keys:[[0,0],[2,1],[3,3],[7,2],[9,0],[10,2],[13,1],[15,3],[18,2],[19,0],[20,2],[23,1],[25,0]]},
];

export function radioCel(line:RadioLine,seconds:number){
  let cel=0;
  for(const [tick,next] of line.keys){
    if(seconds<tick*.04)break;
    cel=next;
  }
  return cel;
}

type Selection={runtimeId:string;take:string;text:string;files:{radio:{path:string}}};
export const selected:Selection[]=JSON.parse(playlist).tracks;
function resolveCall(line:RadioLine){
  const row=selected.find(t=>t.take===line.take);
  if(!row)throw Error('Missing P02 take: '+line.take);
  const id=row.runtimeId;
  const role=id.startsWith('pilot.')?'pilot' as const:'operator' as const;
  const mood=id.startsWith('op.capture.')||id==='pilot.takedown.a'||id==='pilot.takedown.c1'?'win':
    id.includes('.critical.')||id.startsWith('pilot.shotdown.')?'danger':'focus';
  return {...line,id,role,mood,text:row.text,url:'voice-review/p02-r7/'+row.files.radio.path} as const;
}
export const calls=lines.map(resolveCall);
export type Call=typeof calls[number];
// P02-R7 arrival, 40 ms ticks. Close on the consonants and between
// “outposts” and “push”. Reuse the focus portrait and shaded mouth cels.
export const arrivalCall=resolveCall({take:'op.arrival.c2',label:'任务简报',
 keys:[[0,0],[2,1],[5,2],[7,1],[8,4],[11,2],[12,1],[15,3],[18,2],[20,0],
  [22,4],[25,2],[26,1],[31,0],[39,1],[40,4],[43,1],[46,4],[49,2],
  [51,1],[52,2],[54,1],[55,0],[56,1],[58,2],[60,1],[61,3],[63,1],[67,0],
  [68,1],[69,4],[72,1],[74,0]]});
