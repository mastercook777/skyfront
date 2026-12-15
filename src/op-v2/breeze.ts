import {startLab} from './transport';
import {Reel} from './reel';
import {Take} from './take-base';
import {WindCast} from './wind-cast';
const firstTake=new URLSearchParams(location.search).get('cut')==='u1';
class Breeze extends Take{
 override readonly castId='v2-breeze';
 override cast(a:HTMLCanvasElement,b:HTMLCanvasElement){return [new WindCast(a,false,firstTake),new WindCast(b,true,firstTake)]}
}
startLab(new Reel(new Breeze()));
