import {startLab} from './transport';
import {Reel} from './reel';
import {Take} from './take-base';
import {WindCast} from './wind-cast';
class Breeze extends Take{
 override readonly castId='v2-breeze';
 override cast(a:HTMLCanvasElement,b:HTMLCanvasElement){return [new WindCast(a,false),new WindCast(b,true)]}
}
startLab(new Reel(new Breeze()));
