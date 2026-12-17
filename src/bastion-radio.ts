import type {RadioLine,Call} from './battle-radio';

// P02-R7's alternate health warning addresses Vanguard by name.
export function sharedRoseLine(line:{id:string;role:string;text:string}){
 return line.role==='operator'&&line.id!=='op.launch'&&!/\b(Vanguard|Ash)\b/i.test(line.text);
}

// P03-R9 choices. Each exposure is measured from decoded sample zero at 25 Hz.
// 0 rest, 1 narrow, 2 mid, 3 open, 4 rounded. Preserve breaths between clauses.
function pilot(id:string,take:string,text:string,mood:Call['mood'],keys:RadioLine['keys']){
 const path='comms/vf02/'+take+'-radio.mp3';
 return {id,take,label:text,text,mood,keys,path,url:path,role:'pilot' as const};
}
export const bastionRadio=[
 pilot('pilot.takedown.a','bastion.takedown.a.r9',"That'll do.",'win',[
  [0,1],[1,3],[4,2],[6,1],[8,4],[13,1],[15,0]]),
 pilot('pilot.takedown.b','bastion.takedown.b.r8',"Should've stayed back.",'focus',[
  [0,0],[4,1],[5,4],[8,1],[11,0],[13,1],[14,2],[16,1],[17,0],[19,3],[22,2],[24,1],[25,0]]),
 pilot('pilot.takedown.c1','bastion.takedown.c1.r7','Ha! Still got it.','win',[
  [0,0],[2,1],[5,3],[7,1],[9,2],[11,1],[13,0],[30,1],[32,2],[35,1],[38,3],[40,1],[41,2],[43,1],[45,0]]),
 pilot('pilot.shotdown.b','bastion.shotdown.r5a','Bastion down.','danger',[
  [0,0],[1,3],[4,2],[6,1],[9,4],[12,2],[15,1],[17,3],[20,2],[22,4],[24,1],[26,0]])
] satisfies Call[];
export const bastionResults=[
 pilot('pilot.victory','bastion.victory.r7',"Good work, everyone. Let's head home.",'win',[
  [0,1],[1,4],[4,1],[5,4],[7,2],[10,1],[12,2],[14,1],[16,2],[18,4],[21,2],[23,1],[25,0],
  [39,1],[40,2],[42,1],[44,3],[46,1],[47,4],[50,0]]),
 pilot('pilot.defeat','bastion.defeat.r7',"That's on me. Let's regroup.",'danger',[
  [0,0],[1,1],[5,3],[8,1],[10,4],[13,2],[15,0],[16,1],[18,2],[20,0],
  [32,1],[33,2],[35,1],[37,2],[40,1],[42,4],[45,1],[46,0]])
];
