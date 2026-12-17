import {mountBattle} from './main';
import {SceneScope} from './scene-scope';
const route=new URL(location.href);
const review=route.searchParams.get('resultReview');
if((review==='1'||review==='match')&&route.searchParams.get('sim')!=='1'){
 void import('./debrief').then(module=>mountBattle(new SceneScope(),route,undefined,module));
}else mountBattle(new SceneScope());
