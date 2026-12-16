// D11 and the D10 visual comparison use identical P02 selections. Cue ticks
// are 40 ms, measured from each radio file including its initial silence.
export const tracks = [
  {label:'出击许可 B',take:'op.launch.r7b',file:'01-op.launch.mp3',seconds:2.149375,
    text:"Vanguard, you're cleared for launch.",
    keys:[[0,0],[1,1],[3,3],[6,2],[8,1],[9,3],[12,2],[14,1],[16,0],
      [24,1],[25,4],[28,0],[29,1],[32,2],[36,1],[38,0],[40,4],[43,3],[46,2],[48,1],[52,0]]},
  {label:'总部危急',take:'op.hq.critical.original.b3',file:'07-op.hq.critical.original.mp3',seconds:2.51854,
    text:'HQ critical. We need you back.',
    keys:[[0,0],[1,1],[2,2],[5,1],[8,4],[11,1],[14,2],[17,1],[19,2],[21,1],[23,0],
      [38,4],[41,2],[44,1],[45,2],[48,4],[51,1],[52,0],[53,3],[56,2],[58,1],[60,0]]},
  {label:'胜利',take:'op.victory.r5c',file:'09-op.victory.mp3',seconds:2.428375,
    text:'Mission complete. We did it!',
    keys:[[0,0],[1,1],[3,2],[6,1],[9,4],[13,1],[15,2],[18,0],[21,1],[22,2],[25,1],[29,0],
      [40,4],[42,2],[45,1],[47,2],[50,1],[51,2],[54,1],[58,0]]}
] as const;

export function voiceCel(track:number,time:number){
  let cel=0;
  for(const [tick,next] of tracks[track].keys){
    if(time<tick*.04)break;
    cel=next;
  }
  return cel;
}
