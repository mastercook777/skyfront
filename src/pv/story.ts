import {SceneScope} from '../scene-scope';
import {menuPad} from '../lifeline-pad';
import {standby,holdRail} from './rail';
import {prewarmBattle} from '../asset-network';
import {persist,screening,type Save} from '../lifeline-save';
import {PlateReview} from './plate-review';
import {once,byId,en,legacy,studioLines} from './edit';
import {Player} from './player';
export function intro(owner:SceneScope,root:HTMLElement,save:Save,launch:(cut?:'catapult'|'skip')=>void,fallback:()=>void){
 const scope=new SceneScope(true);owner.own(()=>scope.dispose());
 root.innerHTML='<canvas style="object-fit:contain;background:black"></canvas><button data-back style="top:5%;bottom:auto">SKIP ›</button>';
 const skip=root.querySelector('button')!,canvas=root.querySelector('canvas')!;
 let settled=false,frame:HTMLCanvasElement|undefined;
 const painted=!legacy&&new URL(location.href).searchParams.get('plates')==='1';
 const settle=(success:boolean,skipped=false)=>{
  if(settled||!scope.active)return;settled=true;
  skip.disabled=true;scope.dispose();
  if(success)launch(painted?(skipped?'skip':'catapult'):undefined);
  else{root.replaceChildren();fallback()}
 };
 const finish=once(()=>settle(true,true));
 skip.onclick=finish;skip.focus();menuPad(scope,root);
 scope.events(window).addEventListener('keydown',e=>{
  if(!e.repeat&&['Escape','Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();finish()}
 });
 try{
  let last='',warming=false;
  const play=new Player(scope,canvas,s=>{
   if(!scope.active||last===s.id||canvas.dataset.shot!==s.id)return;
   if(painted&&!warming&&+s.id>=23){
    warming=true;
    void standby().then(c=>{if(scope.active)frame=c}).catch(()=>{});
    void prewarmBattle(undefined,()=>scope.active).catch(()=>{});
   }
   last=s.id;persist({...save,pv:{version:1,shot:last}});
  },()=>{
   if(scope.active&&frame)owner.pvRail=holdRail(frame,play.muted?undefined:play.mix?.launchAir);
   settle(true);
  },()=>settle(false));
  if(new URL(location.href).searchParams.get('lang')==='en')play.subtitles=en;
  if(painted){
   play.subtitles=studioLines(play.subtitles);
   play.picture.review=new PlateReview(id=>play.errors.push(id+' unavailable'));
  }
  play.seek(save.pv?.version===1?byId(save.pv.shot)?.start??0:screening?byId('27')!.start:0);
  play.play();
 }catch{settle(false)}
}
