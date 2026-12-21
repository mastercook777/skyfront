import {campaignRelease} from '../campaign-release';
// Explicit director's cut. The old Studio, game defaults, lab and R1 keep
// their own edit. The same query travels from Studio into the PV sandbox.
export function directorRoute(url:Pick<Location,'pathname'|'search'>){
 const q=new URLSearchParams(url.search);
 return ['p13','p14','p15','p16'].includes(q.get('edition')??'')&&q.get('plates')==='1'&&q.get('cut')!=='165'&&
  q.get('lab')!=='grounded'&&q.get('ash')==='r23'&&
  (url.pathname.endsWith('/campaign-pv-studio.html')||q.get('preview')==='lifeline-pv');
}
export const director=campaignRelease||typeof location!=='undefined'&&directorRoute(location);

export const finalCut=campaignRelease||director&&new URLSearchParams(location.search).get('edition')==='p16';
export const breathing=finalCut||director&&new URLSearchParams(location.search).get('edition')==='p15';
export const extended=breathing||director&&new URLSearchParams(location.search).get('edition')==='p14';

// P13 picture clock → P14 presentation clock. The impact and landing stay
// at natural speed. Only the board, blockade, escort, titles and rescue expand.
// P15 adds three outgoing handles. The shock, blink and return to
// the cabin are already underway before the extra time is spent.
const timing:Knot[]=[[75,75],[80.66,82],[84.35,86.75],[90,93]];
if(breathing)timing.push([93.95,96.95],[95,99.5],[100,106+5/6],[106,114.5],
 [118.18,126.68],[119,129.25],[150.95,161.2],[153,165]);
else timing.push([95,98],[100,105+1/3],[106,113]);
function mapClock(t:number,from:0|1){
 if(t<=75)return t;
 for(let i=1;i<timing.length;i++){
  const a=timing[i-1],b=timing[i];
  if(t<=b[from])return a[1-from]+(b[1-from]-a[1-from])*((t-a[from])/(b[from]-a[from]));
 }
 const last=timing[timing.length-1];
 return t+(last[1-from]-last[from]);
}
export const presentationTime=(t:number)=>extended?mapClock(t,0):t;
export const pictureTime=(t:number)=>extended?mapClock(t,1):t;

// Picture cut points only. Sound handles extend across the picture cuts.
export const changes:Record<string,number>={
 '10':48.08,'11':53.74,'12':60.15,'13':67.37,
 '15':80.66,'16':84.35,'22':115.54,'24':125.75,'28':163.68
};

type Knot=[number,number];
export function envelope(t:number,points:Knot[]){
 for(let i=1;i<points.length;i++){
  const [b,y]=points[i];
  if(t>b)continue;
  const [a,x]=points[i-1],u=Math.max(0,(t-a)/(b-a));
  return x+(y-x)*u*u*(3-2*u);
 }
 return points[points.length-1][1];
}
// Fader moves in dB, on the picture clock. B3 already has space cut
// for parts of II and III. Stay off the music fader there unless the
// handover from the children to the map needs it.
const music:Knot[]=[
 [0,0],[17.56,0],[18.1,-2.4],[21.8,-2.4],[23.5,-2.5],[31.9,-2.1],
 [36.9,-1.6],[38,-3.8],[39.5,-4.8],[41.84,-6],[42.95,.8],[46.75,1.3],[48.29,-.6],
 [53.36,-.5],[55.5,0],[59.23,-.8],[60.32,-4.4],[61.9,-2],[63.6,0],
 [67.15,.7],[68,-1.5],[71.3,0],[73.7,0],
 // The blockade tightens. Let the escort pass before the horizon goes quiet.
 [75.26,-5.2],[79,-5.7],[81.6,-4.6],[83,-6.7],[85.05,-5.9],[86.99,-5.4],
 [87.61,-2.9],[88.15,-7.4],[90.3,-6.4],
 // No additional bed in the flash, the date card or the rescue. Open the
 // war cue into the flyby, then pull it out under the first-person pivot.
 [105.9,-3.3],[106.42,-4.8],[108,-8.4],[109.95,-8.4],[110.94,.2],[113.68,-.3],
 [114.68,-5],[115.26,-18],[116.11,-40],[118.94,-40],
 // A warm start on Voyager. Keep a single phrase through the exchange
 // instead of pumping between each line. Make room for knuckles and latch.
 [119.2,-6],[120.95,-4.9],[123.35,-7.3],[126.73,-6.8],[128.73,-5.2],
 [129.62,-4.1],[130.24,-6.3],[132.15,-5.7],[132.47,-7],[133.45,-2],
 [134.71,-3.6],[135.86,-6.7],[137.93,-6],[139.03,-2.7],[140.22,-6.4],
 [142.92,-6.1],[143.85,-7],[144.54,-8.3],[145.64,-5.4],[148.01,-5.8],
 [148.83,-3.5],[149.48,-7.5],[150.21,-7.2],[151.39,-5.3],[151.9,-5.9],[152.42,-10.4],[152.91,-24],[153,-36]
];
// Protect the quiet admission from the glass ringing at 116.4 s.
const fx:Knot[]=[
 [0,0],[8.67,0],[9.5,-5],[11.39,-7.4],[12.35,-7],[14,-4],[15.01,0],
 [23,0],[23.85,-5.9],[25.83,-5.6],[26.8,-1],[30,-2],[32,0],
 [74.8,0],[76.18,-2],[79.6,-.8],[82.1,-2],[84.54,-1.8],[85.24,-5.1],
 [86.78,-5.8],[87.45,-3],[88.18,-8.7],[90,-4],[91,0],[94.24,0],[95.15,-3.4],
 [97.35,0],[104.84,0],[106.15,-3.3],[108.2,-7.1],[109.12,-7.2],[109.54,-5.9],[110.31,-7.2],
 [111.13,-1.2],[113.88,-.6],[114.85,-3],[115.24,-12],[116.06,-10],[116.15,-31],[116.95,-31],[117.23,-.4],
 [119.55,0],[128.6,1],[131.45,2],[132.47,2.1],[133,1],[134.46,.95],[136.1,1.2],
 [139.46,.5],[142.72,2],[144.57,.7],[145.42,-1],[150.11,-1.4],[150.91,-18],[152.84,-20],[153,0],[154,0],[159.1,-3],
 [161.62,1],[162.1,-2],[166.5,-1.4],[167.71,1],[168.68,1.4],[169.5,-2],[172.25,-1],[172.8,0]
];
// Tuck the short whistling gull under the end of “new age”.
const air:Knot[]=[
 [0,-1],[6,-.8],[13,0],[17,1],[22,0],[33,.6],[38,-1],[40.93,-1.4],[41.33,-10.7],[41.97,-11],[42.47,-1.6],[43,.3],[52.65,.65],[53.11,-5.2],[53.79,-5.2],[54.15,.6],
 [69,1.7],[75,0],[82,-1],[89,-2],[95,0],[114,0],[116.4,1.7],[118.95,.5],
 [121.2,-2.6],[122.6,-4],[125.71,-2],[130,.8],[140,1.4],[145.65,-1],[149.5,-4.3],[150.18,-4.5],[150.86,-15],
 [151.9,-18],[153.05,-.4],[159.66,1.6],[162.1,.2],[168.82,-.4],[172.35,0],[175,1]
];
const voice:Knot[]=[
 [0,.6],[14,.6],[18,.9],[36.9,.9],[37.97,2.2],[39.61,1.1],[43,1.1],[48,0],
 [65,0],[67.6,.8],[70.5,0],[88,-.1],[91.68,-.7],[93.47,-.7],[95,1.1],[106,.7],[108.14,1.8],
 [110,1.9],[115.17,1.4],[118.9,1.4],[119.38,2],[123.4,2.7],[127.38,1.7],[130.27,2.6],
 [137.56,2.1],[141.2,1.9],[149.48,2.7],[153.46,2.1],[157.61,2.6],[158.42,3.6]
];
const radio:Knot[]=[[161,1.35],[165,1.35],[167.7,1.9],[169.39,.5],[171.38,1.1]];
// Keep the chain and jet clear of the short lines. Return to full
// level in the gaps and before the first muzzle flash (presentation seconds).
const warDialogue:Knot[]=[
 [81.71,0],[82.24,-2.7],[83.28,-2.7],[83.97,-.6],[84.67,-1.8],[87.12,-1.8],
 [87.61,0],[88.07,-1.6],[89.6,-1.6],[90.26,0],[113,0],[113.5,-1.35],[116.64,-1.35],[117.21,0]
];
const curves={music,fx,air,voice,radio};
// B3 final pass, written on the P15 clock. Ride whole phrases. The first
// appearance of a theme and its final decay belong to the same gesture.
const finalScore:Knot[]=[
 [0,0],[15.8,-2.2],[17.21,-.45],[18.6,.25],[21.1,-.35],[22.12,-1.55],[22.97,-1.55],
 [23.8,.45],[25.63,-.65],[27.07,-.75],[30.52,-.97],[32.06,-.8],[33.7,.37],[39.4,.3],[41.9,.85],
 [43.75,1.7],[46.37,1.45],[48.1,-.48],[52.9,-.52],[53.79,.3],[59.6,.25],
 [62.08,-.34],[65.85,.21],[67.48,1.03],[69.3,.58],[73.02,-.63],[75,0],
 [78,.1],[81.19,1.38],[82.36,-.53],[85.33,.39],[87.55,1.15],[88.34,-.62],
 [89.59,-.9],[90.62,.92],[91.27,-1],[93,0],
 [114,0],[115.43,-.6],[117.93,-.6],[119.29,.74],[121.37,.65],[122.32,-.93],
 [123.12,-7],[123.76,-31],[128.99,-31],[129.25,-3.7],[130.91,-1.18],
 [133.21,-.81],[136.35,-.68],[138.95,.29],[141.35,.74],[142.6,.3],[143.48,1.57],
 [145.55,1.26],[146.14,-.41],[147.91,-.46],[149.52,1.05],[151.43,-.95],[153.11,-.88],
 [153.84,.93],[155.67,.62],[156.68,-.46],[159.42,-.2],[160.99,-.9],
 [162.04,-2.76],[162.74,-9],[163.33,-38],[164,-60]
];
const finalFoley:Knot[]=[
 [0,0],[20.92,0],[21.78,-1.8],[22.88,-2],[23.61,.2],[25.78,-1.85],[27.62,-1.3],
 [29.2,0],[96.52,0],[98.68,-1],[99.62,-2.25],[103.39,0],
 [123.58,0],[124.6,-1],[126.11,-1.25],[127.38,0],
 [142.8,0],[144.6,.5],[145.73,1.45],[146.16,0],[153.1,0],[154.21,1.23],[155.4,.91],[156,0]
];
const finalRoom:Knot[]=[
 [0,0],[19.8,0],[21.9,-1],[22.7,-1.4],[23.9,0],[41.7,0],[43.39,-1.47],[47.95,-1.21],[50,0],
 [124.57,0],[126.6,.45],[127.98,1.39],[129.17,-2.55],[129.85,-.45],[131.03,0],
 [160.18,0],[161.15,-3],[163,-8],[164.98,0]
];
// Pull the two distant gull whistles off the final consonants. Keep the
// wind present in the opening and let it rise between the two phrases.
const perspective:Knot[]=[
 [0,0],[3.52,0],[4,-2.2],[7.86,-1.7],[8.95,-.6],[12.9,-.6],[13.35,-1.7],[15.7,0],
 [41.06,0],[41.38,-7],[42.18,-7],[42.74,0],[52.65,0],[53.14,-8],[53.77,-8],[54.14,0]
];
const finalMix={music:finalScore,fx:finalFoley,air:finalRoom};
export function directorGain(bus:keyof typeof curves,t:number){
 const relief=extended&&(bus==='fx'||bus==='music')?envelope(breathing&&t>99?t-1.5:t,warDialogue):0;
 const ride=breathing&&bus!=='radio'&&bus!=='voice'?envelope(t,finalMix[bus]):0;
 return Math.pow(10,(2.3+relief+ride+(finalCut&&bus==='air'?envelope(t,perspective):0)+envelope(pictureTime(t),curves[bus]))/20);
}

// Start the first act's cabin air 14 seconds into that recording. The
// offset is from the top of Act VI. The return belongs to the picture,
// so Foley-only playback still carries it.
export const cabinOffset=17;
const returnAir:Knot[]=[[149.87,0],[150.89,.71],[152.26,1.08],[152.76,.58],[153,0]];
// Let the cabin outlast the music, then leave space before the radio.
const airTail:Knot[]=[[161.2,.74],[162.67,1.04],[163.55,.86],[164.44,0]];
export const cabinGain=(t:number)=>breathing&&t>=161.2?envelope(t,airTail):envelope(pictureTime(t),returnAir);
