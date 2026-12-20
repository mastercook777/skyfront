import {SceneScope} from '../scene-scope';
import {menuPad} from '../lifeline-pad';
import {persist,type Save} from '../lifeline-save';
import {PlateReview} from './plate-review';
import {once,byId,en,legacy,studioLines} from './edit';
import {Player} from './player';
export function intro(owner:SceneScope,root:HTMLElement,save:Save,launch:()=>void,fallback:()=>void){
 const scope=new SceneScope(true);owner.own(()=>scope.dispose());
 root.innerHTML='<canvas style="object-fit:contain;background:black"></canvas><button data-back style="top:5%;bottom:auto">SKIP ›</button>';
 const skip=root.querySelector('button')!,canvas=root.querySelector('canvas')!;
 let settled=false;
 const settle=(success:boolean)=>{
  if(settled||!scope.active)return;settled=true;
  skip.disabled=true;scope.dispose();
  if(success)launch();
  else{root.replaceChildren();fallback()}
 };
 const finish=once(()=>settle(true));
 skip.onclick=finish;skip.focus();menuPad(scope,root);
 scope.events(window).addEventListener('keydown',e=>{
  if(!e.repeat&&['Escape','Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();finish()}
 });
 try{
  let last='';
  const play=new Player(scope,canvas,s=>{
   if(!scope.active||last===s.id||canvas.dataset.shot!==s.id)return;
   last=s.id;persist({...save,pv:{version:1,shot:last}});
  },finish,()=>settle(false));
  if(new URL(location.href).searchParams.get('lang')==='en')play.subtitles=en;
  if(!legacy&&new URL(location.href).searchParams.get('plates')==='1'){
   play.subtitles=studioLines(play.subtitles);
   play.picture.review=new PlateReview(id=>play.errors.push(id+' unavailable'));
  }
  play.seek(save.pv?.version===1?byId(save.pv.shot)?.start??0:0);
  play.play();
 }catch{settle(false)}
}
