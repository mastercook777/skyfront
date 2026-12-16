// D10. Hand-timed exposures in 40ms units against the approved R12 radio files.
// Each track has its own syllable accents and rests. Keep the audio clock authoritative.
export const tracks = [
  {clip:0,keys:[[0,0],[3,1],[5,3],[8,2],[10,1],[12,3],[15,2],[17,1],[18,0],
    [26,1],[27,4],[30,1],[31,0],[33,1],[35,2],[38,1],[40,0],[41,4],[44,2],[45,3],[49,2],[51,1],[55,0]]},
  {clip:2,keys:[[0,0],[7,1],[8,2],[11,1],[14,0],[15,1],[16,4],[19,1],[22,2],
    [24,1],[25,2],[27,1],[29,2],[32,1],[34,0],[44,1],[46,4],[48,2],[52,1],[54,4],[56,0],[57,3],[60,2],[62,1],[64,0]]},
  {clip:3,keys:[[0,0],[3,1],[5,2],[8,1],[10,4],[12,1],[14,2],[16,0],[18,1],
    [19,2],[22,1],[25,0],[33,1],[35,4],[37,2],[39,1],[41,0],[42,1],[43,2],[45,1],[46,2],[49,1],[50,0]]}
] as const;

export function voiceCel(track:number,time:number){
  let cel=0;
  for(const [tick,next] of tracks[track].keys){
    if(time<tick*.04)break;
    cel=next;
  }
  return cel;
}
