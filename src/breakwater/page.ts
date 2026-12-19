import {SceneScope} from '../scene-scope'
import {labRadio} from './lab-radio'
import {mountBreakwater} from './main'

const scope=new SceneScope()
void mountBreakwater(scope,new URL(location.href),labRadio)
window.addEventListener('pagehide',()=>scope.dispose())
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
