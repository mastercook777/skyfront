import cut from './cut.json';
export const acts=cut;
export const shots=cut.flatMap(a=>a.shots.map(s=>({...s,act:a.id})));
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
 [.08,1.9,4.85,6.45,9.6,12.4,16.1,19,22.94],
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
export const zh=track('lines',marks),en=track('en',english);
export function validate(lines:Line[]){
 if(!lines.length||lines.some((l,i)=>!Number.isFinite(l.start)||!Number.isFinite(l.end)||l.start<(lines[i-1]?.end??0)||l.end<=l.start||l.end>end||typeof l.text!=='string'||!l.text.trim()||![0,1,2].includes(l.track)))throw Error('字幕需按时序排列，且在片长内');
 return lines;
}
export const titles={war:'THE AIRWAY WAR',date:'A.E. 076',year:'A.E. 078',mission:'MISSION 01    /    LIFELINE'};
export function once(fn:()=>void){
 let done=false;
 return ()=>{if(!done){done=true;fn()}};
}
