import {campaignRelease} from '../campaign-release';
import {director,changes,extended,presentationTime} from './director';
import cut from './cut.json';
import {finalWindows} from './voice-edit';
// R1 is a duration-only projection of the same approved text and shot IDs.
const added:Record<string,number>={'07':1,'08':2,'11':1,'12':2,'13':1,'18':1,'28':2};
export const legacy=!campaignRelease&&typeof location!=='undefined'&&new URLSearchParams(location.search).get('cut')==='165';
export function project(r1:boolean){
 if(!r1)return cut;
 let cursor=0;
 return cut.map(a=>({...a,shots:a.shots.map(s=>{
  const start=cursor;cursor+=s.end-s.start-(added[s.id]??0);
  return {...s,start,end:cursor};
 })}));
}
// P4 uses the selected Ash take only on the painted review branch.
// The airways insert belongs to 05. Keep both act handles intact.
export const memoryStart=.08;
const memoryEnglish=[[0,3.62],[3.85,5.22],[5.74,7.91],[8.08,10.34],[10.58,12.29],[12.46,14.22],[14.71,19.11],[19.96,21.29],[21.49,24.12]];
const lead=(line:number)=>Math.round((cut[1].shots[0].start+memoryStart+memoryEnglish[line][0]-.16)*24)/24;
export const railIn=lead(2);
export function pictureCut(){
 const boundaries=[lead(3),lead(6),lead(7)];
 return cut.map(a=>a.id!=='02'?a:{...a,shots:a.shots.map((s,i)=>({
  ...s,name:i===0?'航线与东方矿区':s.name,start:boundaries[i-1]??s.start,end:boundaries[i]??s.end
 }))});
}
export const paintedCut=campaignRelease||!legacy&&typeof location!=='undefined'&&new URLSearchParams(location.search).get('plates')==='1';
export function directorCut(){
 return pictureCut().map(a=>({...a,shots:a.shots.map((s,i)=>({...s,
  start:presentationTime(changes[s.id]??s.start),end:presentationTime(changes[a.shots[i+1]?.id]??s.end),
  ids:s.id==='26'?[...new Set([...s.ids,'AIR','SKY'])]:s.ids
 }))}));
}
export const acts=director?directorCut():paintedCut?pictureCut():project(legacy);
export const shots=acts.flatMap(a=>a.shots.map(s=>({...s,act:a.id})));
export type Shot=typeof shots[number];
export const end=shots.at(-1)!.end;
export const at=(time:number)=>shots.find(s=>s.end>time)??shots.at(-1)!;
export const byId=(id:string)=>shots.find(s=>s.id===id);
export const smooth=(t:number,a=0,b=1)=>{const f=Math.max(0,Math.min(1,(t-a)/(b-a)));return f*f*(3-2*f)};
export function clock(t:number){
 const f=Math.floor(t*24+1e-7);
 return [Math.floor(f/1440),Math.floor(f/24)%60,f%24].map(n=>String(n).padStart(2,'0')).join(':');
}
// Relative phrase starts plus end of last line. The edit follows the act handles.
const marks=[
 [4.15,7.2,10.1,13.5,17.6],
 [.15,2.55,6.1,9.45,14.1,17.1,21.95],
 [1.4,5.04,10.42,12.99,16.88,19.67,23,25.18,27.96],
 [.18,3.9,6.7,11.55,15.4,19.76],
 legacy?[.08,1.9,4.85,6.45,9.6,12.4,16.1,19,22.94]:[.08,1.57,3.72,5.01,8.65,10.56,19.02,20.8,23.95],
 [.42,4.12,9.92,13.55,17,20.8,25.4,28.9,32.7],
 [.12,3.23,6.75,10.18,12.46,14.61,16.55,17.85,19.96]
];
export type Line={id:string,start:number,end:number,text:string,track:number};
const english=[
 [4.08,6.14,9.78,12.93,14.62,17.96],
 [.08,4.13,5.66,7.89,10.41,12.74,14.88,18.67,19.94,21.99],
 [1.1,4.07,10.42,13.13,16.72,19.44,21.11,22.98,25.12,26.31,27.99],
 [.12,3.72,5.91,7.49,10.72,13.19,15.42,17.77,19.97],
 [.05,2.23,4.39,5.96,9.03,11.07,13.01,14.77,17.98,19.45,22.98],
 [.38,2.97,6.03,9.95,13.53,17.52,20.97,23.18,26.12,29.61,33.49],
 [.11,3.04,6.05,7.59,10.12,12.13,14.86,16.69,18.05,19.99]
];
function track(language:'lines'|'en',marks:number[][]):Line[]{
 return acts.flatMap((a,i)=>{
 const start=a.shots[0].start,len=a.shots.at(-1)!.end-start,m=marks[i];
 if(m.length!==a[language].length+1)throw Error('Recue act '+a.id);
 const timing=(j:number)=>start+len*m[j]/Math.ceil(m.at(-1)!);
 return a[language].map((line,j)=>({...line,id:language+'.'+a.id+'.'+(j+1),start:timing(j),end:timing(j+1)-.07}));
});
}
// Relative in/out points leave real gaps for the change of speaker and the engine.
const windows=[
 [[4.08,5.88],[5.95,9.01],[9.08,12.23],[12.3,14.23],[14.3,17.73]],
 [[0.08,4.03],[4.1,5.48],[5.55,7.79],[7.86,10.58],[10.65,12.98],[13.05,15.06],[15.13,19.43],[19.5,21.08],[21.15,24.84]],
 [[1.28,4.25],[4.32,9.29],[9.36,12.37],[12.44,16.91],[16.98,20.25],[20.32,22.79],[22.86,24.57],[24.92,27.81],[27.88,29.26],[29.33,31.92]],
 [[0.15,3.91],[3.98,6.13],[6.2,7.6],[7.67,10.53],[10.6,13.23],[13.3,15.45],[15.52,17.68],[17.75,19.86]],
 [[0.1,1.75],[1.82,3.44],[3.51,4.94],[5.01,7.24],[7.31,8.58],[8.65,10.4],[10.56,12.48],[12.55,16.92],[19.02,20.28],[20.8,23.88]],
 [[0.4,2.24],[2.31,4.88],[4.95,8.76],[8.83,11.34],[11.41,15.1],[15.17,19.85],[20.7,22.88],[22.95,25.83],[25.9,29.55],[29.62,33.16]],
 [[0.1,2.46],[2.53,5.43],[5.5,6.58],[6.65,7.85],[9.0,10.96],[11.03,13.88],[13.95,15.76],[16.0,17.43],[17.5,19.58]]
];
export const zh=track('lines',marks);
export const en=legacy?track('en',english):acts.flatMap((a,i)=>{
 const offset=a.shots[0].start;
 if(windows[i].length!==a.en.length)throw Error('Recue English act '+a.id);
 return a.en.map((l,j)=>{
  const [start,end]=windows[i][j];
  return {...l,id:'en.'+a.id+'.'+(j+1),start:offset+start,end:offset+end};
 });
});
// Studio uses the selected English recording with either subtitle language.
// Keep the unvoiced story cut and the 165 s reference on their original guides.
export const ashStart=4.08;
// Keep the map reveal clear, then bring in Aurora on shot 10.
export const visionsStart=5.36;
// Act IV is an opt-in picture review. The silence inside R13 spans the flash.
export const horizonStart=.24;
const horizonEnglish=extended?
 [[.31,3.5],[4.3,5.93],[7.01,8.35],[9.47,12.07],[12.82,14.67],[15.96,17.12],[17.17,18.91],[19.42,21.13]]:
 [[0,3.1],[3.48,5.02],[5.66,6.82],[7.11,9.60],[9.92,11.71],[12.96,14.12],[14.17,15.87],[16.42,18.04]];
export const airwayStart=.14;
const airwayEnglish=[[0,2.15],[2.59,4.04],[4.43,5.57],[5.71,8.04],[8.11,9.44],[9.51,10.80],[11.09,13.74],[13.81,15.96],[19.34,20.1],[20.93,23.28]];
// Highest voiced act in the isolated review. Zero keeps the regular mix.
export type AshReview=0|4|5|7;
export function studioLines(lines:Line[],review:AshReview=0){
 if(legacy)return lines;
 const spans=lines===en?
  [[0,1.65],[1.94,4.38],[5,7.17],[7.29,8.73],[9.07,11.06]]:
  [[0,1.65],[1.94,4.38],[5,8.73],[9.07,11.06]];
 const memory=lines===en?
  memoryEnglish:
  [[0,1.45],[1.52,5.22],[5.74,7.91],[8.08,14.22],[14.71,19.11],[19.96,24.12]];
 const visions=lines===en?
  [[0,1.79],[1.86,5.22],[5.54,8.34],[8.57,11.61],[11.96,14.19],[14.26,16.32],[16.49,18.59],[19.16,21.89],[22.17,23.73],[23.86,25.84]]:
  [[0,1.79],[1.86,5.22],[5.54,8.34],[8.57,11.61],[11.96,14.19],[14.26,18.59],[19.16,21.89],[22.17,25.84]];
 // A.E. is two spoken letters. Carry "the Airway War" over the first
 // steel shot, borrowing from the old pause before "And I", never Ash's takes.
 const war=[[95.12,97.68],[97.87,99.71],[99.82,100.98],[101.06,103.36],
  [103.43,104.63],[104.7,105.98],[106.13,107.95],[108.04,112.38]];
 const groups=[spans,memory,visions];
 if(review>=4){
  // Chinese groups the sanctions and blockade, the operations and their
  // justification, and the first shot and its location into single lines.
  groups.push(lines===en?horizonEnglish:[[0,0],[1,2],[3,4],[5,6],[7,7]].map(([a,b])=>[horizonEnglish[a][0],horizonEnglish[b][1]]));
 }
 if(review===7)groups.push(...finalWindows(lines===en));
 else if(review===5){
  // The two civil tasks share one Chinese line, as do the two halves of the weapons line.
  groups.push(lines===en?airwayEnglish:[[0,0],[1,1],[2,2],[3,4],[5,5],[6,7],[8,8],[9,9]].map(([a,b])=>[airwayEnglish[a][0],airwayEnglish[b][1]]));
 }
 const cues=groups.flatMap((group,i)=>{
  const offset=acts[i].shots[0].start+[ashStart,memoryStart,visionsStart,horizonStart,review===7?0:airwayStart,0,0][i];
  return group.map(([start,end])=>({start:offset+start,end:offset+end}));
 });
 return lines.map((l,i)=>{
  if(cues[i]){
   const cue={...l,...cues[i]};
   if(director&&review===7){
    // Keep the first inhale open. A few very short entries need handles
    // for reading, especially the date and the change to live radio.
    const handles:Record<string,[number,number]>={
     'en.01.1':[4.04,5.46],'lines.01.1':[4.04,5.46],
     'en.01.5':[13.12,15.35],'lines.01.4':[13.12,15.35],
     'en.03.5':[60.22,62.54],'en.03.6':[62.57,64.79],
     'en.04.3':[80.78,82.24],'en.04.8':[91.62,93.43],
     'en.05.2':[97.31,98.86],'en.05.3':[98.87,100.04],
     'en.05.4':[100.06,102.72],'en.05.5':[102.76,104.16],
     'en.06.7':[140.14,141.35],'en.06.8':[141.37,143.27],
     'en.07.3':[157.59,158.52],'en.07.4':[158.54,160.15],
     'en.07.7':[166.16,167.87],'en.07.8':[169.42,170.79]
    };
    const window=handles[l.id];
    if(window&&!(extended&&/^en\.0[45]\./.test(l.id))){
     cue.start=presentationTime(window[0]);cue.end=presentationTime(window[1]);
    }
   }
   return cue;
  }
  if(l.id.startsWith('en.05.')){
   const span=war[Number(l.id.split('.')[2])-1];
   if(span)return {...l,start:span[0],end:span[1]};
  }
  return l;
 });
}
export function validate(lines:Line[]){
 if(!lines.length||lines.some((l,i)=>!Number.isFinite(l.start)||!Number.isFinite(l.end)||l.start<(lines[i-1]?.end??0)||l.end<=l.start||l.end>end||typeof l.text!=='string'||!l.text.trim()||![0,1,2].includes(l.track)))throw Error('字幕需按时序排列，且在片长内');
 return lines;
}
export const titles={war:'THE AIRWAY WAR',date:'A.E. 076',year:'A.E. 078',mission:'MISSION 01    /    LIFELINE'};
export function once(fn:()=>void){
 let done=false;
 return ()=>{if(!done){done=true;fn()}};
}
