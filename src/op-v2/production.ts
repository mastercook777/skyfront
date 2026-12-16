import type {SceneScope} from '../scene-scope';
import {mountOpening} from '../sortie';
import {OpeningV2} from './direction';
import {Reel} from './reel';
import {U4} from './current';

export function mountProductionOpening(scope:SceneScope,route:URL){
 // The game owns playback controls. Review query parameters stay in the lab.
 mountOpening(scope,route,new OpeningV2(()=>{},new Reel(new U4())));
}
