import {mountBattle} from './main';
import {battleVisualForFrame} from './battle-frames';
import {SceneScope} from './scene-scope';
import {f0Options} from './campaign-f0';
import './campaign-f0.css';
const route=new URL(location.href),options=f0Options(route.searchParams);
// Strip untrusted mode/debug flags: the standalone lab owns its launch profile.
route.search='';route.searchParams.set('frame',options.frame);
const scope=new SceneScope();
mountBattle(scope,route,battleVisualForFrame(options.frame),options).catch(error=>{
 console.error('Campaign F0 startup',error);scope.dispose();const app=document.querySelector('#app')!;app.replaceChildren();const p=document.createElement('p');p.textContent='Campaign F0 could not start. Reload to retry or return to the development record.';const a=document.createElement('a');a.href='./campaign-development.html';a.textContent='Campaign development record';app.append(p,a);
});
