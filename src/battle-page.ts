import {mountBattle} from './main';
import {SceneScope} from './scene-scope';
mountBattle(new SceneScope()).catch(error=>console.error('Battle startup',error));
