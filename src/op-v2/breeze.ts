import {startLab} from './transport';
import {Reel} from './reel';
import {Take} from './take-base';
import {WindCast} from './wind-cast';
import {PortraitCast} from './portrait-cast';

const cut=new URLSearchParams(location.search).get('cut');
const legacy=cut==='u1'||cut==='u2';
class Breeze extends Take{
 override readonly castId=legacy?'v2-breeze':'v2-breeze-u3';
 override cast(a:HTMLCanvasElement,b:HTMLCanvasElement){
  if(legacy)return [new WindCast(a,false,cut==='u1'),new WindCast(b,true,cut==='u1')];
  return [new PortraitCast(a,false),new PortraitCast(b,true)]
 }
}
startLab(new Reel(new Breeze()));