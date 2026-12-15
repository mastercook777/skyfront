import {entryFlight,raidCargo,RAID_HIT} from '../sortie-raid';
import {ease,RAID_DROP_START,RAID_GROUND_START} from '../sortie-timeline';

const duration=RAID_GROUND_START-RAID_DROP_START;
const routes=[[30.55,9.8,-10,-6],[31.65,13,-9,3.9],[32.52,16.15,-8,10]];
// Local +X faces world -Z on the drop run. Assign each bay to its own lane.
export const bay=(i:number)=>(1-i)*1.1;
export function deploy(cargo:ReturnType<typeof raidCargo>,t:number){
 return cargo.map((q,i)=>{
  const [landX,landZ,dx,dz]=routes[i];
  const release=RAID_DROP_START+(.035+i*.105)*duration;
  const carrier=entryFlight(release),f=q.fall,a=q.age;
  const c=Math.cos(carrier.pitch),s=Math.sin(carrier.pitch);
  const x0=carrier.x-.55*c-1.05*s,y0=carrier.y-1.05*c+.55*s;
  // Inherit the carrier's velocity at release. Lose forward momentum as
  // the suspension opens. Feet and treads then settle before moving out.
  const vx=carrier.vx+(.55*s-1.05*c)*(-.065*Math.PI/duration)*Math.cos(Math.PI*(release-RAID_DROP_START)/duration);
  const coast=vx*(.455*duration)*f*(1-f)**2;
  const progress=1-Math.exp(-.72*(a-.23*(1-Math.exp(-a/.23))));
  const heading=Math.atan2(dx,dz)-Math.PI/2;
  const turn=Math.atan2(Math.sin(heading),Math.cos(heading));
  const yaw=Math.PI/2+turn*ease((f*.455*duration+a-.12)/.66);
  const cushion=Math.sin(Math.PI*Math.min(1,a/.19));
  const roll=(i-1)*.119*Math.sin(Math.PI*f);
  const pitch=.12*Math.sin(Math.PI*f)-.056*cushion;
  return {...q,landX,landZ,yaw,pitch,roll,cushion,
   x:x0+(landX-x0)*ease(f)+coast+dx*progress,
   z:13-bay(i)+(landZ-13+bay(i))*ease(f)+dz*progress,
   y:y0*(1-f*f*(1.65-.65*f)),
   travel:Math.hypot(dx,dz)*progress};
 });
}

export function swing(t:number){
 const age=t-RAID_HIT,contact=.23/.72;
 if(age<-.13)return .17*ease((age+.76)/.63);
 // Nonzero velocity at the contact frame. Let the blade continue through.
 if(age<.145){
  const u=(age+.13)/.275;
  const bias=(contact-.17)/.285-ease(.13/.275);
  return .17+.285*(ease(u)+bias*Math.sin(Math.PI*u)**2/Math.sin(Math.PI*.13/.275)**2);
 }
 return .455+.545*ease((age-.145)/.345);
}
