import {Take} from './take-base';
import {PortraitCast} from './portrait-cast';
import {createField} from './field';

// Keep the approved cut identical in the mounted game and the review player.
// Each visit owns fresh animation state, including after returning from the Hub.
export class U4 extends Take{
 override readonly castId='v2-breeze-u4';
 override readonly field=createField();
 constructor(override readonly visorFocus=true){super()}
 override cast(a:HTMLCanvasElement,b:HTMLCanvasElement){
  return [new PortraitCast(a,false,true),new PortraitCast(b,true,true)]
 }
}
