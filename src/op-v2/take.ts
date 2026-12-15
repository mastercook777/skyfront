import './revision.css';
import {startLab} from './transport';
import {Reel} from './reel';
import {Studio} from './studio';
import {InkCast} from './ink-cast';
import {framing} from './exposures';
import {paintStrike} from './panorama-cut';

class Take extends Studio{
 override readonly castId='v2-cels';
 override cast(a:HTMLCanvasElement,b:HTMLCanvasElement){return [new InkCast(a,false),new InkCast(b,true)]}
 override readonly signal=paintStrike;
 override track(...args:Parameters<Studio['track']>){
  const q=super.track(...args),shift=framing(args[2]);
  if(!shift)return q;
  // Keep the right-hand stage in sight while the painted foreground holds.
  const x=q.tx-q.x,z=q.tz-q.z,length=Math.hypot(x,z);
  const dist=Math.hypot(length,q.ty-q.y);
  const move=shift*dist*Math.tan(q.fov*Math.PI/360)*16/9;
  q.tx+=z/length*move;q.tz-=x/length*move;
  return q;
 }
}
startLab(new Reel(new Take()));
