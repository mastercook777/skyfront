import {director,extended} from './director';
// In- and out-points are in the approved Voice Lab files. Only pauses
// change. Decode the original once and copy native samples into the act.
type Range=[number,number];
type Cut=[number,number,number]; // source in, source out, destination within act
const admission:Cut[]=director?[[17.7,20.31,18.62],[20.65,23.28,21.15]]:[[17.7,23.28,17.84]];
export const reel:Record<string,Cut[]>={
 'ash-05-r19b':[
  [0,2.14,.12],[2.4,4.02,2.26],[4.37,5.54,3.88],[5.91,8.65,5.05],
  [9.14,10.53,7.79],[10.84,12.48,9.18],[13.02,17.7,10.82],
  // Wait for touchdown before the admission. Trim only the silence
  // between "And I" and the rest of the line.
  ...admission
 ],
 'ash-06-r21':[
  [0,7.3,.45],[7.3,9.5,8.07],[9.5,12.03,11.02],[12.03,14.38,16.59],
  [14.38,17.49,20.96],[17.49,20.76,25.86],[20.76,23.54,29.90]
 ]
};
if(extended){
 // IV has a 240 ms head in stemPaths. The pauses separate escalating
 // decisions. Keep the last two sentences intact through the flash.
 reel['ash-04-r14']=[
  [0,3.17,.35],[3.17,5.24,4.02],[5.24,6.86,6.59],[6.86,9.73,9.26],[9.73,17.95,12.73]
 ];
 reel['ash-05-r19b']=[
  [0,2.14,.29],[2.4,4.02,3.05],[4.37,5.54,5.11],[5.91,8.65,7.45],
  [9.14,10.53,10.75],[10.84,12.48,12.68],[13.02,17.7,14.82],
  [17.7,20.31,22.62],[20.65,23.28,25.15]
 ];
}
export const calls=[
 {bus:'voice',file:'ash-07-r23',start:.44},
 {bus:'radio',file:'rose-07-r22',start:9.06},
 {bus:'radio',file:'young-07-r22',start:16.54}
] as const;
export function conformVoice(ctx:AudioContext,decoded:AudioBuffer,path:string){
 const key=extended&&path.endsWith('/voice/ash-04-r14.mp3')?'ash-04-r14':path.match(/\/r23\/(.+)\.mp3$/)?.[1];
 const cuts=key&&reel[key];
 if(!cuts)return decoded;
 const rate=decoded.sampleRate,frame=(s:number)=>Math.round(s*rate);
 const length=Math.max(...cuts.map(([a,b,t])=>frame(t)+frame(b)-frame(a)));
 const out=ctx.createBuffer(decoded.numberOfChannels,length,rate);
 for(let ch=0;ch<decoded.numberOfChannels;ch++){
  const src=decoded.getChannelData(ch),dst=out.getChannelData(ch);
  for(const [a,b,t] of cuts){
   const lo=frame(a),end=Math.min(src.length,frame(b)),at=frame(t),fade=frame(.006);
   dst.set(src.subarray(lo,end),at);
   // Feather only the internal edits, well inside the measured pauses.
   for(let i=0;i<fade;i++){
    if(a>0)dst[at+i]*=i/fade;
    if(b!==cuts.at(-1)![1])dst[at+end-lo-1-i]*=i/fade;
   }
  }
 }
 return out;
}
// Seconds from each act head. Windows include short reading handles.
const war:Range[]=extended?[
 [.3,2.67],[3.2,4.82],[5.13,6.62],[7.43,10.38],[10.77,12.35],[12.72,14.32],
 [15.4,17.03],[17.1,19.16],[24.28,25.31],[25.36,27.86]
]:[[.1,2.28],[2.41,3.85],[3.94,5],[5.08,7.65],[7.79,9.13],[9.23,10.79],[11.4,13.03],[13.1,15.16],director?[20.28,21.31]:[19.45,20.39],director?[21.36,23.86]:[21.03,23.53]];
const wings:Range[]=[[.39,1.98],[2.36,4.59],[4.67,7.51],[8.36,10.12],[11.21,13.33],[16.82,18.93],[21.29,22.25],[22.31,24.01],[26.83,29.08],[30.5,32.87]];
const lifeline:Range[]=[[.35,2.05],[2.54,4.53],[4.86,5.46],[5.52,6.7],[8.95,10.65],[10.94,13.09],[13.22,14.69],[16.46,17.63],[17.82,19.43]];
export function finalWindows(english:boolean):Range[][]{
 if(english)return [war,wings,lifeline];
 const combine=(source:Range[],groups:Range[])=>groups.map(([a,b]):Range=>[source[a][0],source[b][1]]);
 return [
  combine(war,[[0,0],[1,1],[2,2],[3,4],[5,5],[6,7],[8,8],[9,9]]),
  combine(wings,[[0,0],[1,2],[3,3],[4,4],[5,5],[6,7],[8,8],[9,9]]),
  combine(lifeline,[[0,0],[1,1],[2,3],[4,4],[5,5],[6,6],[7,7],[8,8]])
 ];
}
export function crewGain(t:number){
 // B3 breathes in the spaces between performances, including the bump.
 let amount=0;
 for(const [a,b] of wings)amount=Math.max(amount,Math.min(1,(t-a+.33)/.31,(b+.42-t)/.43));
 return 1-.48*amount;
}
