import {mountOpening} from '../sortie';
import {SceneScope} from '../scene-scope';
import {OpeningV2} from './direction';
import {CALLBACK_START} from '../sortie-timeline';

import type {Reel} from './reel';
export function startLab(reel?:Reel){
const get=(id:string)=>document.getElementById(id)!;
const app=get('app'), stage=get('stage'), play=get('play') as HTMLButtonElement;
const watch=get('watch') as HTMLButtonElement;
const portrait=matchMedia('(orientation:portrait)');
function resize(){
 const html=document.documentElement;
 html.dataset.sortieRotation=portrait.matches?'clockwise':'native';
 html.style.setProperty('--op-view-w',(portrait.matches?innerHeight:innerWidth)+'px');
 html.style.setProperty('--op-view-h',(portrait.matches?innerWidth:innerHeight)+'px');
}
window.addEventListener('resize',resize);resize();
const controls=app.querySelector('.controls')!;
controls.insertAdjacentHTML('beforeend','<button id="finale">编队 → Title</button><a href="./workspace.html">工作台</a>');
if(!document.documentElement.requestFullscreen)get('full').hidden=true;
const inspect=()=>app.classList.toggle('inspect');
stage.addEventListener('click',e=>{
 if(!(e.target as Element).closest('button,a,dialog'))inspect();
});
let hide=0;
function dismiss(){
 clearTimeout(hide);
 hide=window.setTimeout(()=>app.classList.remove('inspect'),2600);
}
app.addEventListener('pointermove',dismiss);
app.addEventListener('click',dismiss);
const salvoStart=!!reel?.studio?.field&&new URLSearchParams(location.search).get('cue')==='salvo';
const salvoTime=26.84;
watch.onclick=()=>{if(salvoStart&&!play.disabled){jump(salvoTime);return}app.classList.remove('inspect');play.click()};
function jump(seconds:number){
 const seek=get('seek') as HTMLInputElement;
 seek.value=String(seconds);seek.dispatchEvent(new Event('input'));
 if(app.dataset.state!=='running')play.click();
 app.classList.remove('inspect');
}
get('finale').onclick=()=>jump(CALLBACK_START);
if(reel){
 get('finale').insertAdjacentHTML('beforebegin','<button id="sortie-cue">出击</button><button id="strike-cue">斩击</button>');
 get('sortie-cue').onclick=()=>jump(7.92);
 get('strike-cue').onclick=()=>jump(22.88);
 if(reel.studio?.field){
  get('strike-cue').insertAdjacentHTML('beforebegin','<button id="valley-cue">入场</button>');
  get('strike-cue').insertAdjacentHTML('afterend','<button id="salvo-cue">齐射</button>');
  get('valley-cue').onclick=()=>jump(18.36);
  get('salvo-cue').onclick=()=>jump(salvoTime);
 }
}
document.addEventListener('keydown',event=>{
 if((event.target as Element)?.closest('input,dialog,button,a'))return;
 if(event.code==='Space'){event.preventDefault();play.click()}
 if(event.key==='Escape'){inspect();dismiss()}
});
function transport(playing:boolean,failure:string,progress:string){
 const ready=!play.disabled;
 if(playing){
  if(app.dataset.state!=='running')app.dataset.state='running';
 }else if(app.dataset.state==='running')app.dataset.state='paused';
 if(app.dataset.state!=='loading')return;
 watch.disabled=!ready;
 watch.textContent=failure?'重新加载':ready?(salvoStart?'▶　从齐射开始':'▶　播放完整演出'):'准备演出中…';
 get('progress').textContent=failure||(ready?(stage.dataset.audio==='loaded'?'轻触画面显示控制栏　 /　空格暂停':'音乐加载失败 · 点击重试'):progress);
 if(failure||ready&&stage.dataset.audio!=='loaded'){
  watch.disabled=false;watch.onclick=()=>location.reload();
 }
}
const route=new URL(location.href);
route.searchParams.delete('mode');route.searchParams.delete('logo');
mountOpening(new SceneScope(),route,new OpeningV2(transport,reel));

}
